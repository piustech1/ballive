/**
 * BALLIVE Authoritative Match Status & Timezone Normalization
 * 
 * Provides unified, deterministic status classification and East Africa Time (EAT, UTC+3)
 * display formatting across all fixtures, scoreboards, and screens in BALLIVE.
 */

export type MatchStatus = 'UPCOMING' | 'LIVE' | 'FT';

export interface NormalizedStatusInfo {
  status: MatchStatus;
  isLive: boolean;
  isUpcoming: boolean;
  isFinished: boolean;
  minute: number;
  playTime?: string;
  displayStatus: string;
}

export interface MatchScheduleInfo {
  timeEAT: string;
  dateLabel: string;
  fullKickoff: string;
}

/**
 * Safely parses any date input (ISO string, unix epoch ms, seconds, or Date object)
 * into an absolute epoch millisecond timestamp for deterministic sorting.
 * If invalid or absent, returns Number.MAX_SAFE_INTEGER so that undetermined matches
 * sort after known upcoming fixtures rather than displacing the nearest matches.
 */
export function parseKickoffTimestamp(dateInput?: string | number | Date | null): number {
  if (!dateInput && dateInput !== 0) return Number.MAX_SAFE_INTEGER;

  if (typeof dateInput === 'number') {
    if (isNaN(dateInput) || dateInput <= 0) return Number.MAX_SAFE_INTEGER;
    // Handle seconds timestamp (< 1e11) vs milliseconds timestamp
    return dateInput < 1e11 ? dateInput * 1000 : dateInput;
  }

  if (dateInput instanceof Date) {
    const t = dateInput.getTime();
    return isNaN(t) ? Number.MAX_SAFE_INTEGER : t;
  }

  if (typeof dateInput === 'string') {
    const trimmed = dateInput.trim();
    if (!trimmed) return Number.MAX_SAFE_INTEGER;

    // Direct ISO / standard parse
    const directParse = Date.parse(trimmed);
    if (!isNaN(directParse)) return directParse;

    // Check if numeric string
    if (/^\d{9,13}$/.test(trimmed)) {
      const num = parseInt(trimmed, 10);
      return num < 1e11 ? num * 1000 : num;
    }

    // Try parsing ISO without Z or with space
    const normalizedIso = trimmed.replace(' ', 'T');
    const isoParse = Date.parse(normalizedIso);
    if (!isNaN(isoParse)) return isoParse;
  }

  return Number.MAX_SAFE_INTEGER;
}

let cachedTimeFormatterEAT: Intl.DateTimeFormat | null | undefined;
let cachedDateFormatterEAT: Intl.DateTimeFormat | null | undefined;
let cachedWeekdayFormatterEAT: Intl.DateTimeFormat | null | undefined;
let cachedStandardFormatterEAT: Intl.DateTimeFormat | null | undefined;

function getTimeFormatterEAT(): Intl.DateTimeFormat | null {
  if (cachedTimeFormatterEAT !== undefined) return cachedTimeFormatterEAT;
  try {
    cachedTimeFormatterEAT = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Africa/Nairobi',
    });
  } catch {
    cachedTimeFormatterEAT = null;
  }
  return cachedTimeFormatterEAT;
}

function getDateFormatterEAT(): Intl.DateTimeFormat | null {
  if (cachedDateFormatterEAT !== undefined) return cachedDateFormatterEAT;
  try {
    cachedDateFormatterEAT = new Intl.DateTimeFormat('en-GB', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'Africa/Nairobi',
    });
  } catch {
    cachedDateFormatterEAT = null;
  }
  return cachedDateFormatterEAT;
}

function getWeekdayFormatterEAT(): Intl.DateTimeFormat | null {
  if (cachedWeekdayFormatterEAT !== undefined) return cachedWeekdayFormatterEAT;
  try {
    cachedWeekdayFormatterEAT = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Africa/Nairobi',
    });
  } catch {
    cachedWeekdayFormatterEAT = null;
  }
  return cachedWeekdayFormatterEAT;
}

function getStandardFormatterEAT(): Intl.DateTimeFormat | null {
  if (cachedStandardFormatterEAT !== undefined) return cachedStandardFormatterEAT;
  try {
    cachedStandardFormatterEAT = new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'Africa/Nairobi',
    });
  } catch {
    cachedStandardFormatterEAT = null;
  }
  return cachedStandardFormatterEAT;
}

export function getEATDayDiff(d: Date, now: Date = new Date()): number {
  const dateFormatter = getDateFormatterEAT();
  if (dateFormatter && typeof dateFormatter.formatToParts === 'function') {
    const matchParts = dateFormatter.formatToParts(d);
    const nowParts = dateFormatter.formatToParts(now);
    const getPart = (parts: Intl.DateTimeFormatPart[], type: string) =>
      parseInt(parts.find(p => p.type === type)?.value || '0', 10);

    const matchMidnight = Date.UTC(
      getPart(matchParts, 'year'),
      getPart(matchParts, 'month') - 1,
      getPart(matchParts, 'day')
    );
    const nowMidnight = Date.UTC(
      getPart(nowParts, 'year'),
      getPart(nowParts, 'month') - 1,
      getPart(nowParts, 'day')
    );
    return Math.round((matchMidnight - nowMidnight) / (24 * 60 * 60 * 1000));
  }

  // Fallback UTC+3 offset calculation when Intl.formatToParts is unavailable
  const eatOffsetMs = 3 * 60 * 60 * 1000;
  const dEat = new Date(d.getTime() + eatOffsetMs);
  const nowEat = new Date(now.getTime() + eatOffsetMs);
  const matchMidnight = Date.UTC(dEat.getUTCFullYear(), dEat.getUTCMonth(), dEat.getUTCDate());
  const nowMidnight = Date.UTC(nowEat.getUTCFullYear(), nowEat.getUTCMonth(), nowEat.getUTCDate());
  return Math.round((matchMidnight - nowMidnight) / (24 * 60 * 60 * 1000));
}

const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Returns YYYYMMDD calendar string in Africa/Nairobi (EAT, UTC+3) for `dayOffset` (0 = Today, 1 = Tomorrow, ...).
 */
export function getEATYYYYMMDD(dayOffset = 0, baseDate: Date = new Date()): string {
  const eat = new Date(baseDate.getTime() + EAT_OFFSET_MS + dayOffset * 86400 * 1000);
  const y = eat.getUTCFullYear();
  const m = String(eat.getUTCMonth() + 1).padStart(2, '0');
  const d = String(eat.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/**
 * Returns crisp label for day selector pills ('Today', 'Tomorrow', 'Wed, 2 Dec').
 */
export function formatDayPillLabel(dayOffset: number, baseDate: Date = new Date()): string {
  if (dayOffset === 0) return 'Today';
  if (dayOffset === 1) return 'Tomorrow';
  const targetUtc = new Date(baseDate.getTime() + dayOffset * 86400 * 1000);
  const weekdayFmt = getWeekdayFormatterEAT();
  if (weekdayFmt) {
    return weekdayFmt.format(targetUtc);
  }
  const eat = new Date(targetUtc.getTime() + EAT_OFFSET_MS);
  return `${SHORT_DAYS[eat.getUTCDay()]}, ${eat.getUTCDate()} ${SHORT_MONTHS[eat.getUTCMonth()]}`;
}

/**
 * Determines if a fixture belongs to a specific EAT calendar day offset (0 = Today, 1 = Tomorrow, ...).
 * Active LIVE fixtures always belong to Day 0 (Today) even if they kicked off shortly before midnight EAT.
 */
export function isMatchOnEATDayOffset(
  match: {
    status?: string;
    isLive?: boolean;
    kickoffTimestamp?: number;
    rawDate?: string;
    kickoffDate?: string;
    kickoffTime?: string;
    time?: string;
  },
  dayOffset: number,
  now: Date = new Date()
): boolean {
  const isLive = match.status === 'LIVE' || Boolean(match.isLive);
  if (isLive) {
    return dayOffset === 0;
  }

  const ts =
    match.kickoffTimestamp && match.kickoffTimestamp < Number.MAX_SAFE_INTEGER
      ? match.kickoffTimestamp
      : parseKickoffTimestamp(match.rawDate || match.kickoffTime || match.time);

  if (ts !== Number.MAX_SAFE_INTEGER) {
    const diff = getEATDayDiff(new Date(ts), now);
    if (dayOffset === 0) {
      // Allow late-night fixtures from just before midnight that are in-window, exclude past finished or tomorrow+
      return diff === 0;
    }
    return diff === dayOffset;
  }

  const kDate = (match.kickoffDate || '').toLowerCase();
  if (dayOffset === 0 && kDate === 'today') return true;
  if (dayOffset === 1 && kDate === 'tomorrow') return true;
  // Without any verifiable timestamp, assign only to Day 0 when explicitly undated
  return dayOffset === 0;
}

/**
 * Deterministically checks whether a match has finished (FT/post/cancelled) or is far past regulation.
 */
export function hasMatchEnded(
  match: {
    status?: string;
    state?: string;
    completed?: boolean;
    isLive?: boolean;
    minute?: number;
    playTime?: string;
    kickoffTimestamp?: number;
    rawDate?: string;
    kickoffTime?: string;
    time?: string;
    sport?: string;
  },
  nowMs: number = Date.now()
): boolean {
  const statusUpper = (match.status || '').toUpperCase().trim();
  if (statusUpper === 'FT' || match.state === 'post' || match.completed === true) {
    return true;
  }

  const detailStr = `${match.playTime || ''} ${match.kickoffTime || ''}`.toUpperCase().trim();
  if (
    /^(FT|FINAL|FULL\s*TIME|AET|ENDED|FINISHED|POSTPONED|CANCELLED|CANCELED|SUSPENDED|ABANDONED)\b/.test(
      detailStr
    )
  ) {
    return true;
  }

  const ts =
    match.kickoffTimestamp && match.kickoffTimestamp < Number.MAX_SAFE_INTEGER
      ? match.kickoffTimestamp
      : parseKickoffTimestamp(match.rawDate || match.kickoffTime || match.time);

  if (ts !== Number.MAX_SAFE_INTEGER) {
    const elapsed = nowMs - ts;
    const sp = (match.sport || '').toLowerCase();
    const maxRegMs =
      sp.includes('basket') || sp.includes('hockey')
        ? 190 * 60 * 1000
        : sp.includes('american') || sp.includes('nfl')
        ? 245 * 60 * 1000
        : 150 * 60 * 1000;

    if (!match.isLive && statusUpper === 'UPCOMING' && elapsed > maxRegMs) {
      return true;
    }
    if (elapsed > maxRegMs + 75 * 60 * 1000) {
      return true;
    }
  }

  return false;
}

/**
 * Returns contextual, human-readable date & time representations strictly in
 * East Africa Time (EAT, UTC+3, Africa/Nairobi).
 * Examples:
 * - Today: "Today · 15:00 EAT"
 * - Tomorrow: "Tomorrow · 18:30 EAT"
 * - Within a week: "Sat, 22 Nov · 20:30 EAT"
 * - Beyond: "22 Nov · 20:30 EAT"
 */
export function formatMatchSchedule(dateInput?: string | number | Date | null): MatchScheduleInfo {
  if (!dateInput && dateInput !== 0) {
    return { timeEAT: 'Upcoming', dateLabel: 'Upcoming', fullKickoff: 'Upcoming' };
  }

  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) {
      if (typeof dateInput === 'string') {
        const clean = dateInput.replace(/^(⏱️|🔴|LIVE:|\s)+/g, '').trim();
        const display = clean.includes('EAT') ? clean : `${clean} EAT`;
        return { timeEAT: display, dateLabel: 'Upcoming', fullKickoff: display };
      }
      return { timeEAT: 'Upcoming', dateLabel: 'Upcoming', fullKickoff: 'Upcoming' };
    }

    const timeFormatter = getTimeFormatterEAT();
    let timeStr = '';
    if (timeFormatter) {
      timeStr = `${timeFormatter.format(d)} EAT`;
    } else {
      const eat = new Date(d.getTime() + 3 * 60 * 60 * 1000);
      timeStr = `${String(eat.getUTCHours()).padStart(2, '0')}:${String(eat.getUTCMinutes()).padStart(2, '0')} EAT`;
    }

    const dayDiff = getEATDayDiff(d, new Date());

    let dateLabel = '';
    if (dayDiff === 0) {
      dateLabel = 'Today';
    } else if (dayDiff === 1) {
      dateLabel = 'Tomorrow';
    } else if (dayDiff > 1 && dayDiff < 7) {
      const weekdayFormat = getWeekdayFormatterEAT();
      dateLabel = weekdayFormat ? weekdayFormat.format(d) : d.toDateString().slice(0, 10);
    } else {
      const standardFormat = getStandardFormatterEAT();
      dateLabel = standardFormat ? standardFormat.format(d) : d.toDateString().slice(4, 10);
    }

    const fullKickoff = `${dateLabel} · ${timeStr}`;

    return { timeEAT: timeStr, dateLabel, fullKickoff };
  } catch {
    const fallback = typeof dateInput === 'string' ? dateInput : 'Upcoming';
    return { timeEAT: fallback, dateLabel: 'Upcoming', fullKickoff: fallback };
  }
}

/**
 * Evaluates whether a match's scheduled kickoff date falls within Today or Tomorrow
 * strictly in Africa/Nairobi time (East Africa Time, EAT).
 * Discards any fixture scheduled 2 or more days in advance to keep the app ultra-lightweight.
 */
export function isWithinTodayOrTomorrow(dateInput?: string | number | Date | null): boolean {
  if (!dateInput && dateInput !== 0) return true;
  try {
    const d = new Date(typeof dateInput === 'number' && dateInput < 1e11 ? dateInput * 1000 : dateInput);
    if (isNaN(d.getTime())) {
      if (typeof dateInput === 'string') {
        const lower = dateInput.toLowerCase();
        if (lower.includes('today') || lower.includes('tomorrow') || lower.includes('live')) {
          return true;
        }
      }
      return true;
    }

    const dayDiff = getEATDayDiff(d, new Date());

    // Day diff <= 1: Today (0) or Tomorrow (1). Also include matches from earlier today (-1/0)
    return dayDiff <= 1;
  } catch {
    return true;
  }
}

/**
 * Formats any UTC/ISO date string or timestamp into East Africa Time (EAT, UTC+3).
 * Example: '2026-11-13T16:00:00Z' -> '19:00 EAT' or 'Fri 13 Nov, 19:00 EAT'.
 */
export function formatKickoffEAT(
  dateInput?: string | number | Date | null,
  includeDate = false
): string {
  if (!dateInput) return 'Upcoming';
  const sched = formatMatchSchedule(dateInput);
  if (includeDate) {
    return sched.fullKickoff;
  }
  return sched.timeEAT;
}

/**
 * Authoritatively resolves match status from server fields.
 * Strictly prevents upcoming or completed fixtures from being mislabeled as LIVE.
 */
export function normalizeMatchStatus(options: {
  rawStatus?: string | null;
  state?: string | null; // ESPN state: 'in' | 'pre' | 'post'
  shortDetail?: string | null;
  detail?: string | null;
  completed?: boolean;
  minute?: number;
  playTime?: string;
  kickoffDate?: string;
  sport?: string;
}): NormalizedStatusInfo {
  const {
    rawStatus,
    state,
    shortDetail,
    detail,
    completed,
    minute: rawMinute,
    playTime: rawPlayTime,
    kickoffDate,
    sport,
  } = options;

  const rawUpper = (rawStatus || '').toUpperCase().trim();
  const detailCombined = `${detail || ''} ${shortDetail || ''} ${rawPlayTime || ''}`.toUpperCase().trim();

  // Guard against matches scheduled strictly in the future or matches well past maximum match duration
  if (kickoffDate) {
    const kickoffTs = parseKickoffTimestamp(kickoffDate);
    if (kickoffTs !== Number.MAX_SAFE_INTEGER && state !== 'in') {
      if (kickoffTs > Date.now() + 5 * 60 * 1000) {
        return {
          status: 'UPCOMING',
          isLive: false,
          isUpcoming: true,
          isFinished: false,
          minute: 0,
          playTime: undefined,
          displayStatus: 'UPCOMING',
        };
      }

      // Elapsed time check: if scheduled kickoff was long ago and server state is not actively 'in', it is finished!
      const elapsed = Date.now() - kickoffTs;
      const s = (sport || '').toLowerCase();
      const maxDuration = s.includes('basket') || s.includes('hockey')
        ? 180 * 60 * 1000
        : s.includes('combat') || s.includes('mma') || s.includes('nfl') || s.includes('american')
        ? 240 * 60 * 1000
        : 140 * 60 * 1000; // soccer default

      if (elapsed > maxDuration) {
        return {
          status: 'FT',
          isLive: false,
          isUpcoming: false,
          isFinished: true,
          minute: 90,
          playTime: 'FT',
          displayStatus: 'FULL TIME',
        };
      }
    }
  }

  // 1. Authoritative Finished / Full Time State
  // Strictly requires authoritative server post-state or explicit completed indicators.
  // Never triggered solely by minute === 90 since stoppage time (90'+1', 90'+3') is actively in-play.
  const isPost =
    state === 'post' ||
    completed === true ||
    rawUpper === 'FT' ||
    rawUpper === 'FINAL' ||
    rawUpper === 'STATUS_FULL_TIME' ||
    rawUpper === 'AET' ||
    rawUpper === 'SUSPENDED' ||
    rawUpper === 'ABANDONED' ||
    (rawUpper === 'PEN' && detailCombined.includes('FINAL')) ||
    (detailCombined.includes('FINAL') && !detailCombined.includes('QUARTER') && !detailCombined.includes('Q')) ||
    detailCombined === 'FT' ||
    detailCombined.includes('FULL TIME') ||
    detailCombined.includes('POSTPONED') ||
    detailCombined.includes('CANCELED') ||
    detailCombined.includes('CANCELLED') ||
    detailCombined.includes('SUSPENDED') ||
    detailCombined.includes('ABANDONED');

  if (isPost) {
    let displayStatus = 'FULL TIME';
    if (detailCombined.includes('POSTPONED')) displayStatus = 'POSTPONED';
    else if (detailCombined.includes('CANCELED') || detailCombined.includes('CANCELLED')) displayStatus = 'CANCELLED';
    else if (detailCombined.includes('SUSPENDED') || rawUpper === 'SUSPENDED') displayStatus = 'SUSPENDED';
    else if (detailCombined.includes('ABANDONED') || rawUpper === 'ABANDONED') displayStatus = 'ABANDONED';
    else if (detailCombined.includes('FINAL/OT') || detailCombined.includes('FINAL/2OT')) displayStatus = shortDetail || 'FINAL/OT';

    return {
      status: 'FT',
      isLive: false,
      isUpcoming: false,
      isFinished: true,
      minute: 90,
      playTime: 'FT',
      displayStatus,
    };
  }

  // 2. Authoritative Live State
  // A match is LIVE if the authoritative server confirms in-progress state ('in'),
  // or explicit in-play status/period/minute tags (e.g. 1H, 2H, HT, Halftime, STATUS_IN_PROGRESS, Q1, Q2, P1, P2),
  // or active minute > 0.
  const isExplicitLive =
    state === 'in' ||
    rawUpper === 'LIVE' ||
    rawUpper === 'IN_PLAY' ||
    rawUpper === 'PAUSED' ||
    rawUpper === 'HT' ||
    rawUpper === 'HALFTIME' ||
    rawUpper === 'STATUS_HALFTIME' ||
    rawUpper === 'STATUS_FIRST_HALF' ||
    rawUpper === 'STATUS_SECOND_HALF' ||
    rawUpper === 'STATUS_IN_PROGRESS' ||
    (rawUpper.startsWith('STATUS_') && !rawUpper.includes('SCHEDULED') && !rawUpper.includes('FINAL') && !rawUpper.includes('POST') && !rawUpper.includes('FULL')) ||
    /^(1H|2H|HT|ET|Q1|Q2|Q3|Q4|P1|P2|P3|OT)\b/i.test(detailCombined) ||
    /halftime|half-time|\bht\b/i.test(detailCombined) ||
    (rawMinute !== undefined && rawMinute > 0);

  // Guard against pre-game or scheduled games tagged erroneously
  // Overridden if the match is actively confirmed in-play by state ('in'), minute > 0, or explicit live periods.
  const isPreScheduled =
    (state === 'pre' ||
      rawUpper === 'UPCOMING' ||
      rawUpper === 'SCHEDULED' ||
      rawUpper === 'NS' ||
      rawUpper === 'NOT_STARTED' ||
      detailCombined.includes('SCHEDULED') ||
      detailCombined.includes('DELAYED')) &&
    state !== 'in' &&
    !(rawMinute !== undefined && rawMinute > 0) &&
    !/^(1H|2H|HT|ET|Q1|Q2|Q3|Q4|P1|P2|P3|OT)\b/i.test(detailCombined) &&
    !/halftime|half-time|\bht\b/i.test(detailCombined) &&
    rawUpper !== 'STATUS_HALFTIME' &&
    rawUpper !== 'STATUS_FIRST_HALF' &&
    rawUpper !== 'STATUS_SECOND_HALF' &&
    rawUpper !== 'STATUS_IN_PROGRESS';

  if (isExplicitLive && !isPreScheduled) {
    let minute = rawMinute && rawMinute > 0 ? rawMinute : 1;
    let playTime = rawPlayTime;

    if (!playTime) {
      if (/half|ht/i.test(detailCombined) || rawUpper === 'HT' || rawUpper === 'HALFTIME' || rawUpper === 'STATUS_HALFTIME') {
        playTime = 'HT';
        minute = 45;
      } else if (shortDetail && shortDetail.length > 0) {
        playTime = shortDetail;
      } else if (minute > 0) {
        playTime = `${minute}'`;
      } else {
        playTime = 'LIVE';
      }
    } else if (/half|ht/i.test(playTime) || rawUpper === 'HT' || rawUpper === 'HALFTIME' || rawUpper === 'STATUS_HALFTIME') {
      playTime = 'HT';
      minute = 45;
    }

    return {
      status: 'LIVE',
      isLive: true,
      isUpcoming: false,
      isFinished: false,
      minute,
      playTime,
      displayStatus: playTime.includes('LIVE') ? playTime : `${playTime} LIVE`,
    };
  }

  // 3. Default to UPCOMING for not-started or scheduled games
  return {
    status: 'UPCOMING',
    isLive: false,
    isUpcoming: true,
    isFinished: false,
    minute: 0,
    playTime: undefined,
    displayStatus: 'UPCOMING',
  };
}

/**
 * Orders upcoming fixtures strictly by kickoff timestamp ascending (nearest first:
 * Today 15:00 -> Tomorrow 18:30 -> In 3 days -> In 7 days).
 * Stable secondary sorting by title/id when timestamps are equal.
 */
export function sortUpcomingChronologically<T extends {
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffTime?: string;
  time?: string;
  id?: string;
  title?: string;
}>(matches: T[]): T[] {
  return [...matches].sort((a, b) => {
    const tsA = a.kickoffTimestamp !== undefined && a.kickoffTimestamp !== null && a.kickoffTimestamp > 0
      ? a.kickoffTimestamp
      : parseKickoffTimestamp(a.rawDate || a.kickoffTime || a.time);

    const tsB = b.kickoffTimestamp !== undefined && b.kickoffTimestamp !== null && b.kickoffTimestamp > 0
      ? b.kickoffTimestamp
      : parseKickoffTimestamp(b.rawDate || b.kickoffTime || b.time);

    if (tsA !== tsB) {
      return tsA - tsB;
    }

    const nameA = (a.title || a.id || '').toLowerCase();
    const nameB = (b.title || b.id || '').toLowerCase();
    return nameA.localeCompare(nameB);
  });
}

/**
 * Universal match sorter ensuring:
 * 1. Live in-play matches appear at the top
 * 2. Upcoming matches are strictly ordered chronologically (nearest kickoff first)
 * 3. Finished / Full-Time matches appear at the bottom
 */
export function sortMatchesWithLiveFirst<T extends {
  status?: string;
  isLive?: boolean;
  minute?: number;
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffTime?: string;
  time?: string;
  id?: string;
  title?: string;
}>(matches: T[]): T[] {
  const liveMatches: T[] = [];
  const upcomingMatches: T[] = [];
  const finishedMatches: T[] = [];

  matches.forEach(m => {
    const isFinished =
      m.status === 'FT' ||
      (m.status !== 'LIVE' && !m.isLive && m.minute !== undefined && m.minute >= 90);
    const isLive =
      !isFinished &&
      (m.status === 'LIVE' || Boolean(m.isLive) || (m.minute !== undefined && m.minute > 0 && m.minute < 90));

    if (isLive) {
      liveMatches.push(m);
    } else if (isFinished) {
      finishedMatches.push(m);
    } else {
      upcomingMatches.push(m);
    }
  });

  // Sort upcoming chronologically ascending (nearest kickoff first)
  const sortedUpcoming = sortUpcomingChronologically(upcomingMatches);

  return [...liveMatches, ...sortedUpcoming, ...finishedMatches];
}

/**
 * Structural contract shared by LiveMatch, DiscoverMatchup and the temporary
 * records assembled inside the data services. Only identity / presentation
 * fields are described here so deduplication can work across provider shapes.
 */
export type FixtureTeamValue =
  | string
  | { name?: string; id?: string; crestUrl?: string }
  | null
  | undefined;

export interface FixtureIdentityLike {
  id?: string;
  sport?: string;
  competition?: string;
  competitionLogo?: string;
  status?: string;
  isLive?: boolean;
  minute?: number;
  playTime?: string;
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffDate?: string;
  kickoffTime?: string;
  time?: string;
  venue?: string;
  hasLiveStream?: boolean;
  hasLiveBroadcast?: boolean;
  streamUrl?: string;
  streams?: Array<{ id?: string; name?: string; url?: string }>;
  imageUrl?: string | null;
  poster?: string | null;
  matchBannerUrl?: string | null;
  homeBadge?: string | null;
  awayBadge?: string | null;
  homeTeam?: FixtureTeamValue;
  awayTeam?: FixtureTeamValue;
}

function extractTeamName(value: FixtureTeamValue): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && typeof value.name === 'string') return value.name;
  return '';
}

/**
 * Strips only genuinely generic club tokens. Meaningful words such as
 * "United", "City", "Women", and "Ladies" must stay because removing them
 * can collapse distinct fixtures (e.g. Manchester United vs Manchester City).
 */
function normalizeTeamToken(value: unknown): string {
  const raw = extractTeamName(value as FixtureTeamValue);

  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\b(fc|cf|sc|afc|ac|club)\b/g, '')
    .replace(/\bthe\b/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalises provider-specific sport labels so the same fixture coming from
 * ESPN, Football-Data and DAG collapses onto one identity.
 */
function normalizeSportToken(sport?: string | null): string {
  const raw = (sport || '').toLowerCase().replace(/[\s-]+/g, '_');
  if (!raw) return 'soccer';
  if (raw === 'football' || raw === 'americanfootball' || raw === 'nfl') {
    return 'american_football';
  }
  if (raw === 'soccer' || raw === 'association_football') return 'soccer';
  return raw;
}

function getTeamPairKey(sport: string | undefined, homeTeam: unknown, awayTeam: unknown): string {
  const cleanH = normalizeTeamToken(homeTeam);
  const cleanA = normalizeTeamToken(awayTeam);
  if (!cleanH || !cleanA) return '';
  return `${normalizeSportToken(sport)}_${[cleanH, cleanA].sort().join('_vs_')}`;
}

/**
 * Detects live records even when a provider omits the `status` field and only
 * exposes a play-time label such as "45' Live" or "Live In-Play".
 */
function isFixtureLiveRecord(match: FixtureIdentityLike): boolean {
  if ((match.status || '').toUpperCase() === 'LIVE' || match.isLive === true) return true;

  const hint = `${match.playTime || ''} ${match.kickoffTime || ''} ${match.time || ''}`
    .toLowerCase()
    .trim();
  if (!hint) return false;

  return (
    /\blive\b/.test(hint) ||
    /\bin[- ]play\b/.test(hint) ||
    /(^|\s)\d{1,3}'(\s|$)/.test(hint) ||
    /^(1h|2h|ht|et|q1|q2|q3|q4|ot|p1|p2|p3)\b/.test(hint)
  );
}

interface FixtureDateInput {
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffDate?: string;
  kickoffTime?: string;
  time?: string;
  status?: string;
  isLive?: boolean;
}

/**
 * Resolves a display label ("Today", "Tomorrow 19:00 EAT", ...) to the same
 * EAT calendar key used for exact timestamps. Returns null for vague labels.
 */
function normalizeDateLabel(value: string): string | null {
  const label = value.trim().toLowerCase();
  if (!label) return null;
  if (label.includes('today')) return getEATYYYYMMDD(0);
  if (label.includes('tomorrow')) return getEATYYYYMMDD(1);

  const normalized = label.replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  if (!normalized) return null;
  if (/^(upcoming|tbd|unknown|live|live_in_play)$/.test(normalized)) return null;
  return normalized;
}

/**
 * Resolves the EAT calendar day for a fixture. Live records with no kickoff
 * information are assumed to belong to today; non-live records without any
 * date hint are marked `*-undated` so an `isSameFixture` fallback can still
 * pair them with a dated provider record.
 */
function resolveFixtureDateKey(input: FixtureDateInput): string {
  const { kickoffTimestamp, rawDate, kickoffDate, kickoffTime, time, status } = input;

  if (
    typeof kickoffTimestamp === 'number' &&
    kickoffTimestamp > 0 &&
    kickoffTimestamp < Number.MAX_SAFE_INTEGER
  ) {
    const d = new Date(kickoffTimestamp);
    if (!isNaN(d.getTime())) return getEATYYYYMMDD(0, d);
  }

  if (rawDate) {
    const parsed = parseKickoffTimestamp(rawDate);
    if (parsed !== Number.MAX_SAFE_INTEGER) return getEATYYYYMMDD(0, new Date(parsed));
    const labelKey = normalizeDateLabel(rawDate);
    if (labelKey) return labelKey;
  }

  if (kickoffDate) {
    const labelKey = normalizeDateLabel(kickoffDate);
    if (labelKey) return labelKey;
  }

  // Live play-time labels ("45' Live", "2H", "HT") are not dates, so resolve
  // liveness before treating the time string as a calendar hint.
  if (isFixtureLiveRecord(input)) return getEATYYYYMMDD(0);

  const displayKey = normalizeDateLabel(`${kickoffTime || ''} ${time || ''}`.trim());
  if (displayKey) return displayKey;

  if ((status || '').toUpperCase() === 'FT') return 'finished-undated';
  return 'upcoming-undated';
}

/**
 * Builds a canonical event identity string across diverse provider formats
 * (ESPN, Football-Data, DAG Sports, etc.).
 *
 * Competition is intentionally not part of the key: providers spell the same
 * league differently, and cross-provider duplicate removal matters more than
 * the rare same-day rematch across two competitions.
 */
export function getCanonicalEventId(options: {
  id?: string;
  sport?: string;
  competition?: string;
  homeTeam?: FixtureTeamValue;
  awayTeam?: FixtureTeamValue;
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffDate?: string;
  kickoffTime?: string;
  time?: string;
  status?: string;
  isLive?: boolean;
}): string {
  const { id, sport = 'soccer', homeTeam = '', awayTeam = '' } = options;

  const cleanH = normalizeTeamToken(homeTeam);
  const cleanA = normalizeTeamToken(awayTeam);
  const dateKey = resolveFixtureDateKey(options);

  // Canonical pair representation: sort team keys so reverse pairings and cross-provider entries match
  if (cleanH && cleanA) {
    const pairKey = [cleanH, cleanA].sort().join('_vs_');
    return `${normalizeSportToken(sport)}_${pairKey}_${dateKey}`;
  }

  // Fallback to provider id if teams are not available
  const cleanProviderId = (id || 'unknown').replace(/^(sched-espn-|espn-|sched-fd-|fd-)/, '');
  return `${normalizeSportToken(sport)}_${cleanProviderId}_${dateKey}`;
}

/**
 * Checks whether two match objects represent the exact same real-world fixture.
 *
 * Exact normalized team names are required (no fuzzy abbreviation matching).
 * Timestamped records must fall within 18 hours of each other; date-labelled
 * records must share the same EAT calendar day so a next-day rematch is not
 * mistaken for a duplicate.
 */
export function isSameFixture(
  matchA: FixtureIdentityLike,
  matchB: FixtureIdentityLike
): boolean {
  if (!matchA || !matchB) return false;
  if (matchA.id && matchB.id && matchA.id === matchB.id) return true;

  const chA = normalizeTeamToken(matchA.homeTeam);
  const caA = normalizeTeamToken(matchA.awayTeam);
  const chB = normalizeTeamToken(matchB.homeTeam);
  const caB = normalizeTeamToken(matchB.awayTeam);

  if (!chA || !caA || !chB || !caB) return false;

  const directMatch = chA === chB && caA === caB;
  const reverseMatch = chA === caB && caA === chB;

  if (!directMatch && !reverseMatch) return false;

  const tsA =
    typeof matchA.kickoffTimestamp === 'number' &&
    matchA.kickoffTimestamp > 0 &&
    matchA.kickoffTimestamp < Number.MAX_SAFE_INTEGER
      ? matchA.kickoffTimestamp
      : 0;
  const tsB =
    typeof matchB.kickoffTimestamp === 'number' &&
    matchB.kickoffTimestamp > 0 &&
    matchB.kickoffTimestamp < Number.MAX_SAFE_INTEGER
      ? matchB.kickoffTimestamp
      : 0;

  if (tsA && tsB) {
    return Math.abs(tsA - tsB) < 18 * 60 * 60 * 1000;
  }

  const dateKeyA = resolveFixtureDateKey(matchA);
  const dateKeyB = resolveFixtureDateKey(matchB);
  if (dateKeyA === dateKeyB) return true;

  // Two live records for the same teams can straddle midnight EAT when one
  // provider supplies a kickoff timestamp and the other only a play-time
  // label. Treat them as the same in-play fixture if the timestamp is recent.
  if (isFixtureLiveRecord(matchA) && isFixtureLiveRecord(matchB)) {
    const liveTs = tsA || tsB;
    if (!liveTs) return true;
    return Math.abs(Date.now() - liveTs) < 18 * 60 * 60 * 1000;
  }

  // One side lacks any schedule information; allow the fallback to pair it.
  return dateKeyA.endsWith('-undated') || dateKeyB.endsWith('-undated');
}

const GENERIC_COMPETITION_LABELS = new Set([
  '',
  'football',
  'global football',
  'soccer',
  'sports',
  'other',
  'unknown',
  'live sports',
]);

function isGenericCompetition(value: string): boolean {
  return GENERIC_COMPETITION_LABELS.has(value.trim().toLowerCase());
}

/**
 * Rejects neutral shield placeholders and generated fallback artwork so a real
 * crest or verified image always wins the merge.
 */
function hasUsableArtwork(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !/default-team-logo|placeholder|no[-_]?image|fallback|dummy/i.test(trimmed);
}

function hasUsableStream(match: FixtureIdentityLike): boolean {
  if (typeof match.streamUrl === 'string' && match.streamUrl.trim()) return true;
  if (
    Array.isArray(match.streams) &&
    match.streams.some(s => s && typeof s.url === 'string' && s.url.trim())
  ) {
    return true;
  }
  return match.hasLiveStream === true || match.hasLiveBroadcast === true;
}

function hasFixtureArtwork(match: FixtureIdentityLike): boolean {
  if (
    hasUsableArtwork(match.imageUrl) ||
    hasUsableArtwork(match.poster) ||
    hasUsableArtwork(match.matchBannerUrl) ||
    hasUsableArtwork(match.homeBadge) ||
    hasUsableArtwork(match.awayBadge)
  ) {
    return true;
  }

  const home = match.homeTeam;
  const away = match.awayTeam;
  if (home && typeof home === 'object' && hasUsableArtwork(home.crestUrl)) return true;
  if (away && typeof away === 'object' && hasUsableArtwork(away.crestUrl)) return true;
  return false;
}

/**
 * Ranking used when the same fixture arrives more than once:
 * live > upcoming > finished, then stream-bearing > placeholder, then verified
 * artwork, then a known kickoff timestamp.
 */
function getFixturePreferenceScore(match: FixtureIdentityLike): number {
  const status = (match.status || '').toUpperCase();
  const live = isFixtureLiveRecord(match);

  let score = live ? 3000 : status === 'FT' ? 1000 : 2000;

  if (live) {
    const minute =
      typeof match.minute === 'number' && Number.isFinite(match.minute)
        ? Math.max(0, Math.min(match.minute, 130))
        : 0;
    score += minute;
  }

  if (hasUsableStream(match)) score += 300;
  if (hasFixtureArtwork(match)) score += 60;

  if (
    typeof match.kickoffTimestamp === 'number' &&
    match.kickoffTimestamp > 0 &&
    match.kickoffTimestamp < Number.MAX_SAFE_INTEGER
  ) {
    score += 10;
  }

  return score;
}

/**
 * Fills gaps on the preferred record without mutating either input. Provider
 * DTO shapes are preserved: nested team objects stay nested and flat string
 * team fields stay flat.
 */
function fillMissingFixtureFields<T extends FixtureIdentityLike>(
  primary: T,
  secondary: T
): T {
  const merged: Record<string, unknown> = { ...(primary as Record<string, unknown>) };
  const secondaryRecord = secondary as Record<string, unknown>;

  const copyStringIfMissing = (key: keyof FixtureIdentityLike) => {
    const current = merged[key as string];
    const incoming = secondaryRecord[key as string];
    if (typeof current === 'string' && current.trim()) return;
    if (typeof incoming === 'string' && incoming.trim()) merged[key as string] = incoming;
  };

  if (!hasUsableStream(primary) && hasUsableStream(secondary)) {
    copyStringIfMissing('streamUrl');
    if (Array.isArray(secondary.streams) && secondary.streams.length > 0) {
      merged.streams = secondary.streams;
    }
    if (typeof merged.hasLiveStream === 'boolean') merged.hasLiveStream = true;
    if (typeof merged.hasLiveBroadcast === 'boolean') merged.hasLiveBroadcast = true;
  }

  if (!hasUsableArtwork(merged.imageUrl) && hasUsableArtwork(secondary.imageUrl)) {
    merged.imageUrl = secondary.imageUrl;
  }
  if (!hasUsableArtwork(merged.poster) && hasUsableArtwork(secondary.poster)) {
    merged.poster = secondary.poster;
  }
  if (!hasUsableArtwork(merged.matchBannerUrl) && hasUsableArtwork(secondary.matchBannerUrl)) {
    merged.matchBannerUrl = secondary.matchBannerUrl;
  }
  if (!hasUsableArtwork(merged.homeBadge) && hasUsableArtwork(secondary.homeBadge)) {
    merged.homeBadge = secondary.homeBadge;
  }
  if (!hasUsableArtwork(merged.awayBadge) && hasUsableArtwork(secondary.awayBadge)) {
    merged.awayBadge = secondary.awayBadge;
  }

  const currentCompetition =
    typeof merged.competition === 'string' ? merged.competition.trim() : '';
  const secondaryCompetition =
    typeof secondary.competition === 'string' ? secondary.competition.trim() : '';
  if (
    (!currentCompetition || isGenericCompetition(currentCompetition)) &&
    secondaryCompetition &&
    !isGenericCompetition(secondaryCompetition)
  ) {
    merged.competition = secondary.competition;
  }

  if (
    !hasUsableArtwork(merged.competitionLogo) &&
    hasUsableArtwork(secondary.competitionLogo)
  ) {
    merged.competitionLogo = secondary.competitionLogo;
  }

  copyStringIfMissing('venue');
  copyStringIfMissing('kickoffDate');
  if (
    !merged.kickoffTime ||
    /^(upcoming|tbd)$/i.test(String(merged.kickoffTime).trim())
  ) {
    copyStringIfMissing('kickoffTime');
  }
  if (!merged.time || /^(upcoming|tbd)$/i.test(String(merged.time).trim())) {
    copyStringIfMissing('time');
  }

  const currentTs =
    typeof merged.kickoffTimestamp === 'number' ? merged.kickoffTimestamp : 0;
  const secondaryTs =
    typeof secondary.kickoffTimestamp === 'number' ? secondary.kickoffTimestamp : 0;
  if (
    (!currentTs || currentTs >= Number.MAX_SAFE_INTEGER) &&
    secondaryTs > 0 &&
    secondaryTs < Number.MAX_SAFE_INTEGER
  ) {
    merged.kickoffTimestamp = secondaryTs;
  }

  if (!merged.rawDate && typeof secondary.rawDate === 'string' && secondary.rawDate) {
    merged.rawDate = secondary.rawDate;
  }

  // Fill verified crests inside nested team objects only; never reshape a
  // flat-string team field into an object or vice versa.
  const fillNestedCrest = (key: 'homeTeam' | 'awayTeam') => {
    const currentTeam = merged[key];
    const incomingTeam = secondary[key];
    if (
      !currentTeam ||
      typeof currentTeam !== 'object' ||
      !incomingTeam ||
      typeof incomingTeam !== 'object'
    ) {
      return;
    }

    const currentRecord = currentTeam as Record<string, unknown>;
    const incomingRecord = incomingTeam as Record<string, unknown>;
    if (hasUsableArtwork(currentRecord.crestUrl)) return;
    if (hasUsableArtwork(incomingRecord.crestUrl)) {
      merged[key] = { ...currentRecord, crestUrl: incomingRecord.crestUrl };
    }
  };
  fillNestedCrest('homeTeam');
  fillNestedCrest('awayTeam');

  return merged as T;
}

function mergeFixturePair<T extends FixtureIdentityLike>(current: T, incoming: T): T {
  return getFixturePreferenceScore(incoming) > getFixturePreferenceScore(current)
    ? fillMissingFixtureFields(incoming, current)
    : fillMissingFixtureFields(current, incoming);
}

function hasTodayOrTomorrowHint(match: FixtureIdentityLike): boolean {
  const hint = `${match.kickoffDate || ''} ${match.kickoffTime || ''} ${match.time || ''}`
    .toLowerCase();
  return /\btoday\b|\btomorrow\b/.test(hint);
}

/**
 * Fallback for cross-provider records where one side carries no kickoff date at
 * all (common on live Football-Data / DAG payloads). Only exact team matches are
 * considered and a dated record is never collapsed into an undated one on a
 * different day unless the undated side is live or the dated side is today.
 */
function shouldMergeUndatedPair(
  first: FixtureIdentityLike,
  second: FixtureIdentityLike
): boolean {
  if (!isSameFixture(first, second)) return false;

  const firstKey = resolveFixtureDateKey(first);
  const secondKey = resolveFixtureDateKey(second);
  const firstUndated = firstKey.endsWith('-undated');
  const secondUndated = secondKey.endsWith('-undated');

  if (firstUndated && secondUndated) return true;
  if (!firstUndated && !secondUndated) return false;

  const datedKey = firstUndated ? secondKey : firstKey;
  const undatedRecord = firstUndated ? first : second;

  if (isFixtureLiveRecord(undatedRecord)) return true;
  if (datedKey === getEATYYYYMMDD(0)) return true;
  return hasTodayOrTomorrowHint(undatedRecord);
}

/**
 * Deduplicates fixture collections by canonical event identity, provider id and
 * an undated-pair fallback. Duplicate records are merged so live state, stream
 * sources, verified artwork and kickoff details survive the collapse.
 *
 * The first-seen position is preserved; the best record supplies the content.
 */
export function deduplicateMatchups<T extends FixtureIdentityLike>(matchups: T[]): T[] {
  if (!Array.isArray(matchups)) return [];

  const result: T[] = [];
  const indexByCanonical = new Map<string, number>();
  const indexById = new Map<string, number>();
  const indicesByTeamPair = new Map<string, number[]>();

  const register = (index: number, match: T) => {
    if (match.id) indexById.set(match.id, index);

    const pairKey = getTeamPairKey(match.sport, match.homeTeam, match.awayTeam);
    if (!pairKey) return;

    const existing = indicesByTeamPair.get(pairKey);
    if (existing) {
      existing.push(index);
    } else {
      indicesByTeamPair.set(pairKey, [index]);
    }
  };

  for (const match of matchups) {
    if (!match) continue;

    const homeName = extractTeamName(match.homeTeam);
    const awayName = extractTeamName(match.awayTeam);

    // If both teams are missing, skip
    if (!homeName && !awayName) continue;

    const canonicalKey = getCanonicalEventId({
      id: match.id,
      sport: match.sport,
      competition: match.competition,
      homeTeam: homeName,
      awayTeam: awayName,
      kickoffTimestamp: match.kickoffTimestamp,
      rawDate: match.rawDate,
      kickoffDate: match.kickoffDate,
      kickoffTime: match.kickoffTime,
      time: match.time,
      status: match.status,
      isLive: match.isLive,
    });

    let existingIndex = match.id ? indexById.get(match.id) : undefined;
    if (existingIndex === undefined) {
      existingIndex = indexByCanonical.get(canonicalKey);
    }

    if (existingIndex === undefined) {
      const pairKey = getTeamPairKey(match.sport, homeName, awayName);
      const candidates = pairKey ? indicesByTeamPair.get(pairKey) || [] : [];
      for (const candidateIndex of candidates) {
        if (shouldMergeUndatedPair(match, result[candidateIndex])) {
          existingIndex = candidateIndex;
          break;
        }
      }
    }

    if (existingIndex !== undefined) {
      result[existingIndex] = mergeFixturePair(result[existingIndex], match);
      if (match.id) indexById.set(match.id, existingIndex);
      indexByCanonical.set(canonicalKey, existingIndex);
      continue;
    }

    const nextIndex = result.length;
    result.push(match);
    register(nextIndex, match);
    indexByCanonical.set(canonicalKey, nextIndex);
  }

  return result;
}

export default {
  parseKickoffTimestamp,
  formatMatchSchedule,
  formatKickoffEAT,
  normalizeMatchStatus,
  sortUpcomingChronologically,
  sortMatchesWithLiveFirst,
  getCanonicalEventId,
  isSameFixture,
  deduplicateMatchups,
  isWithinTodayOrTomorrow,
  getEATDayDiff,
  getEATYYYYMMDD,
  formatDayPillLabel,
  isMatchOnEATDayOffset,
  hasMatchEnded,
};
