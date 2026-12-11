/**
 * BALLIVE Notification Backend (Firebase Cloud Functions)
 *
 * Server-side half of Phase 3: detects match status transitions (kickoff
 * approaching, now live, finished) for users' followed teams/competitions and
 * sends real FCM push notifications + writes the in-app notification inbox.
 *
 * Reuses the same football-data.org key already shipped in the mobile app
 * (src/config/api.ts) — it's a public client key, not a secret, so centralizing
 * it here changes nothing about its exposure.
 *
 * DEPLOYMENT: see the top-level README section "Deploying the notification
 * backend" for the exact steps (Blaze plan, `firebase deploy --only functions`).
 * This file is complete, real code — but it has not been deployed or tested
 * against a live device yet. Do not treat it as operational until deployed.
 */
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');

admin.initializeApp();
const db = admin.database();

const FOOTBALL_DATA_API_KEY = 'db6d452d5dce48c88a43efdd50756687';
const FOOTBALL_DATA_BASE_URL = 'https://api.football-data.org/v4';

const LIVE_STATUSES = new Set(['IN_PLAY', 'PAUSED']);
const FINISHED_STATUSES = new Set(['FINISHED', 'AWARDED']);
const UPCOMING_WINDOW_MS = 45 * 60 * 1000; // notify within 45 minutes of kickoff

// ---------------------------------------------------------------------------
// Upstream match data
// ---------------------------------------------------------------------------
async function fetchTodayMatches() {
  const res = await fetch(`${FOOTBALL_DATA_BASE_URL}/matches`, {
    headers: { 'X-Auth-Token': FOOTBALL_DATA_API_KEY },
  });
  if (!res.ok) {
    throw new Error(`football-data.org request failed: ${res.status}`);
  }
  const json = await res.json();
  return json.matches || [];
}

/** Minimal client-navigable matchup JSON (kept small for the FCM 4KB data-payload limit). */
function buildMatchupPayload(match) {
  return {
    id: String(match.id),
    competition: match.competition?.name || 'Football',
    status: match.status,
    isLive: LIVE_STATUSES.has(match.status),
    kickoffDate: match.utcDate ? match.utcDate.slice(0, 10) : '',
    kickoffTime: match.utcDate || '',
    homeTeam: {
      id: `team-${(match.homeTeam?.name || 'home').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: match.homeTeam?.name || 'Home',
      crestUrl: match.homeTeam?.crest || '',
      score: match.score?.fullTime?.home ?? 0,
    },
    awayTeam: {
      id: `team-${(match.awayTeam?.name || 'away').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: match.awayTeam?.name || 'Away',
      crestUrl: match.awayTeam?.crest || '',
      score: match.score?.fullTime?.away ?? 0,
    },
    venue: match.venue || '',
  };
}

// ---------------------------------------------------------------------------
// Follow index: who follows which team/competition, by real name (not id,
// since this Node codebase doesn't share the mobile app's alias tables)
// ---------------------------------------------------------------------------
async function loadFollowIndex() {
  const snapshot = await db.ref('users').get();
  const users = snapshot.val() || {};

  /** @type {Map<string, Set<string>>} */
  const teamFollowers = new Map();
  /** @type {Map<string, Set<string>>} */
  const leagueFollowers = new Map();

  Object.entries(users).forEach(([uid, userData]) => {
    const follows = userData?.follows;
    if (!follows) return;

    (follows.teamNames || []).forEach(name => {
      const key = String(name).toLowerCase().trim();
      if (!key) return;
      if (!teamFollowers.has(key)) teamFollowers.set(key, new Set());
      teamFollowers.get(key).add(uid);
    });

    (follows.leagueNames || []).forEach(name => {
      const key = String(name).toLowerCase().trim();
      if (!key) return;
      if (!leagueFollowers.has(key)) leagueFollowers.set(key, new Set());
      leagueFollowers.get(key).add(uid);
    });
  });

  return { teamFollowers, leagueFollowers };
}

/** Finds uids whose followed team/competition name is a substring match (or vice versa) of the given name. */
function resolveFollowers(nameMap, candidateName) {
  const candidate = (candidateName || '').toLowerCase().trim();
  if (!candidate) return new Set();
  const result = new Set();
  for (const [followedName, uids] of nameMap.entries()) {
    if (candidate.includes(followedName) || followedName.includes(candidate)) {
      uids.forEach(uid => result.add(uid));
    }
  }
  return result;
}

function resolveRelevantUsers(match, index) {
  const result = new Set();
  resolveFollowers(index.teamFollowers, match.homeTeam?.name).forEach(uid => result.add(uid));
  resolveFollowers(index.teamFollowers, match.awayTeam?.name).forEach(uid => result.add(uid));
  resolveFollowers(index.leagueFollowers, match.competition?.name).forEach(uid => result.add(uid));
  return result;
}

// ---------------------------------------------------------------------------
// Sending: push + inbox write, with stale-token pruning
// ---------------------------------------------------------------------------
async function sendToUser(uid, { title, body, type, matchupJson, competitionId }) {
  const createdAt = Date.now();

  // Inbox entry always written, independent of push delivery success.
  await db.ref(`notifications/${uid}`).push({
    title,
    body,
    type,
    matchupJson: matchupJson || null,
    competitionId: competitionId || null,
    createdAt,
    read: false,
  });

  const tokensSnap = await db.ref(`deviceTokens/${uid}`).get();
  const tokensObj = tokensSnap.val() || {};
  const tokenEntries = Object.entries(tokensObj);
  if (tokenEntries.length === 0) return;

  const data = {};
  if (matchupJson) data.matchupJson = matchupJson;
  if (competitionId) data.competitionId = competitionId;

  await Promise.all(
    tokenEntries.map(async ([tokenKey, entry]) => {
      const token = entry?.token;
      if (!token) return;
      try {
        await admin.messaging().send({
          token,
          notification: { title, body },
          data,
          android: { priority: 'high' },
        });
      } catch (err) {
        const code = err?.errorInfo?.code || err?.code;
        if (code === 'messaging/registration-token-not-registered' || code === 'messaging/invalid-registration-token') {
          await db.ref(`deviceTokens/${uid}/${tokenKey}`).remove().catch(() => {});
        } else {
          logger.warn(`FCM send failed for ${uid}`, err);
        }
      }
    })
  );
}

// ---------------------------------------------------------------------------
// Scheduled evaluator: detects transitions and notifies, with dedup via
// /matchStatusCache so the same event never fires twice.
// ---------------------------------------------------------------------------
exports.evaluateMatches = onSchedule('every 5 minutes', async () => {
  let matches;
  try {
    matches = await fetchTodayMatches();
  } catch (err) {
    logger.error('Failed to fetch matches from football-data.org', err);
    return;
  }

  const index = await loadFollowIndex();
  const now = Date.now();

  for (const match of matches) {
    const matchId = String(match.id);
    const cacheRef = db.ref(`matchStatusCache/${matchId}`);
    const cacheSnap = await cacheRef.get();
    const cache = cacheSnap.val() || { status: null, notifiedUpcoming: false };

    const relevantUsers = resolveRelevantUsers(match, index);
    if (relevantUsers.size === 0) {
      // Still record status so a later transition isn't mis-detected if someone follows later.
      await cacheRef.update({ status: match.status, lastSeenAt: now });
      continue;
    }

    const matchupJson = JSON.stringify(buildMatchupPayload(match));
    const homeName = match.homeTeam?.name || 'Home';
    const awayName = match.awayTeam?.name || 'Away';
    const kickoffMs = match.utcDate ? new Date(match.utcDate).getTime() : 0;

    const wasLive = LIVE_STATUSES.has(cache.status);
    const isLive = LIVE_STATUSES.has(match.status);
    const wasFinished = FINISHED_STATUSES.has(cache.status);
    const isFinished = FINISHED_STATUSES.has(match.status);

    let event = null;
    if (!wasLive && isLive) {
      event = { type: 'match_live', title: `${homeName} vs ${awayName} is now LIVE`, body: match.competition?.name || 'Kickoff has happened.' };
    } else if (!wasFinished && isFinished) {
      const hs = match.score?.fullTime?.home;
      const as = match.score?.fullTime?.away;
      const scoreText = hs != null && as != null ? ` (${hs}-${as})` : '';
      event = { type: 'match_finished', title: `${homeName} vs ${awayName} has finished${scoreText}`, body: match.competition?.name || 'Full time.' };
    } else if (
      !cache.notifiedUpcoming &&
      kickoffMs > now &&
      kickoffMs - now <= UPCOMING_WINDOW_MS &&
      (match.status === 'SCHEDULED' || match.status === 'TIMED')
    ) {
      const minutesAway = Math.max(1, Math.round((kickoffMs - now) / 60000));
      event = { type: 'match_upcoming', title: `${homeName} vs ${awayName} starts in ${minutesAway} min`, body: match.competition?.name || 'Kickoff is approaching.' };
    }

    if (event) {
      await Promise.all(
        Array.from(relevantUsers).map(uid =>
          sendToUser(uid, { ...event, matchupJson }).catch(err =>
            logger.warn(`Failed notifying ${uid} for match ${matchId}`, err)
          )
        )
      );
    }

    await cacheRef.update({
      status: match.status,
      lastSeenAt: now,
      notifiedUpcoming: cache.notifiedUpcoming || event?.type === 'match_upcoming',
    });
  }
});

// ---------------------------------------------------------------------------
// Future Admin Panel hook: same send/inbox infrastructure, gated behind a
// custom auth claim that does not exist yet (see deployment README).
// NOT reachable from the mobile app today — nothing in the client calls this.
// ---------------------------------------------------------------------------
exports.sendCustomNotification = onCall(async request => {
  if (!request.auth?.token?.admin) {
    throw new HttpsError('permission-denied', 'Admin privileges required.');
  }

  const { title, body, audience } = request.data || {};
  if (!title || !body || !audience?.type) {
    throw new HttpsError('invalid-argument', 'title, body, and audience are required.');
  }

  let targetUids = [];

  if (audience.type === 'all') {
    const snap = await db.ref('users').get();
    targetUids = Object.keys(snap.val() || {});
  } else if (audience.type === 'user') {
    if (!audience.value) throw new HttpsError('invalid-argument', 'audience.value (uid) is required.');
    targetUids = [audience.value];
  } else if (audience.type === 'team' || audience.type === 'competition') {
    if (!audience.value) throw new HttpsError('invalid-argument', 'audience.value (name) is required.');
    const index = await loadFollowIndex();
    const map = audience.type === 'team' ? index.teamFollowers : index.leagueFollowers;
    targetUids = Array.from(resolveFollowers(map, audience.value));
  } else {
    throw new HttpsError('invalid-argument', `Unknown audience.type: ${audience.type}`);
  }

  await Promise.all(
    targetUids.map(uid =>
      sendToUser(uid, { title, body, type: 'announcement' }).catch(err =>
        logger.warn(`Failed sending announcement to ${uid}`, err)
      )
    )
  );

  return { sentTo: targetUids.length };
});

// ---------------------------------------------------------------------------
// TV device-pairing authentication (Netflix/YouTube-style "enter this code on
// your phone" flow). Everything lives under pairing/{code} in RTDB, locked to
// admin-only access in database.rules.json — clients never read/write it
// directly, only through these three callables.
// ---------------------------------------------------------------------------
const PAIRING_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I ambiguity
const PAIRING_TTL_MS = 10 * 60 * 1000;

function generatePairingCode() {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += PAIRING_CODE_CHARS[Math.floor(Math.random() * PAIRING_CODE_CHARS.length)];
  }
  return code;
}

exports.createPairingCode = onCall(async () => {
  let code = generatePairingCode();
  let ref = db.ref(`pairing/${code}`);

  // Collision chance is negligible (33^6) but check once anyway before writing.
  for (let attempt = 0; attempt < 3; attempt++) {
    const existing = await ref.get();
    if (!existing.exists()) break;
    code = generatePairingCode();
    ref = db.ref(`pairing/${code}`);
  }

  const expiresAt = Date.now() + PAIRING_TTL_MS;
  await ref.set({ status: 'pending', createdAt: Date.now(), expiresAt });

  return { code, expiresAt };
});

exports.getPairingStatus = onCall(async request => {
  const { code } = request.data || {};
  if (!code || typeof code !== 'string') {
    throw new HttpsError('invalid-argument', 'code is required.');
  }

  const ref = db.ref(`pairing/${code.toUpperCase()}`);
  const snap = await ref.get();
  const record = snap.val();

  if (!record || Date.now() > record.expiresAt) {
    return { status: 'expired' };
  }

  if (record.status === 'approved' && record.customToken) {
    // Single claim: the TV gets the token exactly once, then the record is gone.
    await ref.remove();
    return { status: 'approved', customToken: record.customToken };
  }

  return { status: 'pending' };
});

exports.approvePairing = onCall(async request => {
  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in before approving a TV pairing code.');
  }

  const { code } = request.data || {};
  if (!code || typeof code !== 'string') {
    throw new HttpsError('invalid-argument', 'code is required.');
  }

  const ref = db.ref(`pairing/${code.toUpperCase()}`);
  const snap = await ref.get();
  const record = snap.val();

  if (!record || Date.now() > record.expiresAt) {
    throw new HttpsError('not-found', 'This code has expired. Generate a new one on the TV.');
  }
  if (record.status === 'approved') {
    throw new HttpsError('failed-precondition', 'This code has already been used.');
  }

  const customToken = await admin.auth().createCustomToken(request.auth.uid);
  await ref.update({ status: 'approved', customToken, approvedAt: Date.now() });

  return { ok: true };
});

exports.cleanupExpiredPairingCodes = onSchedule('every 10 minutes', async () => {
  const snap = await db.ref('pairing').get();
  const all = snap.val() || {};
  const now = Date.now();
  const deletions = Object.entries(all)
    .filter(([, record]) => now > (record.expiresAt || 0))
    .map(([code]) => db.ref(`pairing/${code}`).remove());
  await Promise.all(deletions);
  if (deletions.length > 0) {
    logger.info(`Cleaned up ${deletions.length} expired TV pairing code(s).`);
  }
});
