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
 * Builds a canonical event identity string across diverse provider formats
 * (ESPN, Football-Data, DAG Sports, etc.).
 */
export function getCanonicalEventId(options: {
  id?: string;
  sport?: string;
  competition?: string;
  homeTeam?: string;
  awayTeam?: string;
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffDate?: string;
}): string {
  const {
    id,
    sport = 'soccer',
    homeTeam = '',
    awayTeam = '',
    kickoffTimestamp,
    rawDate,
    kickoffDate,
  } = options;

  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\b(fc|cf|sc|afc|club|united|city|women|ladies|men)\b/g, '')
      .trim();

  const cleanH = clean(homeTeam);
  const cleanA = clean(awayTeam);

  // Normalize date down to calendar day YYYY-MM-DD
  let dateKey = 'upcoming';
  if (kickoffTimestamp && kickoffTimestamp < Number.MAX_SAFE_INTEGER) {
    const d = new Date(kickoffTimestamp);
    if (!isNaN(d.getTime())) {
      dateKey = d.toISOString().split('T')[0];
    }
  } else if (rawDate) {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      dateKey = d.toISOString().split('T')[0];
    } else {
      dateKey = rawDate.replace(/\s+/g, '_');
    }
  } else if (kickoffDate) {
    dateKey = kickoffDate.replace(/\s+/g, '_');
  }

  // Canonical pair representation: sort team keys so reverse pairings and cross-provider entries match
  if (cleanH && cleanA) {
    const pairKey = [cleanH, cleanA].sort().join('_vs_');
    return `${sport}_${pairKey}_${dateKey}`;
  }

  // Fallback to provider id if teams are not available
  const cleanProviderId = (id || 'unknown').replace(/^(sched-espn-|espn-|sched-fd-|fd-)/, '');
  return `${sport}_${cleanProviderId}_${dateKey}`;
}

/**
 * Checks whether two match objects represent the exact same real-world fixture.
 */
export function isSameFixture(
  matchA: {
    id?: string;
    homeTeam?: any;
    awayTeam?: any;
    kickoffTimestamp?: number;
    rawDate?: string;
  },
  matchB: {
    id?: string;
    homeTeam?: any;
    awayTeam?: any;
    kickoffTimestamp?: number;
    rawDate?: string;
  }
): boolean {
  if (!matchA || !matchB) return false;
  if (matchA.id && matchB.id && matchA.id === matchB.id) return true;

  const hA = typeof matchA.homeTeam === 'string' ? matchA.homeTeam : matchA.homeTeam?.name || '';
  const aA = typeof matchA.awayTeam === 'string' ? matchA.awayTeam : matchA.awayTeam?.name || '';
  const hB = typeof matchB.homeTeam === 'string' ? matchB.homeTeam : matchB.homeTeam?.name || '';
  const aB = typeof matchB.awayTeam === 'string' ? matchB.awayTeam : matchB.awayTeam?.name || '';

  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ' ')
      .replace(/\b(fc|cf|sc|afc|club|united|city|women|ladies|men)\b/g, '')
      .trim();

  const chA = clean(hA);
  const caA = clean(aA);
  const chB = clean(hB);
  const caB = clean(aB);

  if (!chA || !caA || !chB || !caB) return false;

  const directMatch = chA === chB && caA === caB;
  const reverseMatch = chA === caB && caA === chB;

  if (!directMatch && !reverseMatch) return false;

  // If both have timestamps, verify they are within 18 hours of each other
  if (matchA.kickoffTimestamp && matchB.kickoffTimestamp) {
    const diffHours = Math.abs(matchA.kickoffTimestamp - matchB.kickoffTimestamp) / (1000 * 60 * 60);
    return diffHours < 18;
  }

  return true;
}

/**
 * Deduplicates fixture collections by canonical event identity and unique IDs.
 */
export function deduplicateMatchups<T extends {
  id?: string;
  sport?: string;
  competition?: string;
  homeTeam?: string | { name?: string; id?: string };
  awayTeam?: string | { name?: string; id?: string };
  kickoffTimestamp?: number;
  rawDate?: string;
  kickoffDate?: string;
  time?: string;
}>(matchups: T[]): T[] {
  if (!Array.isArray(matchups)) return [];
  const seenCanonical = new Set<string>();
  const seenIds = new Set<string>();
  const result: T[] = [];

  for (const m of matchups) {
    if (!m) continue;
    const homeName = typeof m.homeTeam === 'string' ? m.homeTeam : m.homeTeam?.name || '';
    const awayName = typeof m.awayTeam === 'string' ? m.awayTeam : m.awayTeam?.name || '';

    // If both teams are missing, skip
    if (!homeName && !awayName) continue;

    const canonicalKey = getCanonicalEventId({
      id: m.id,
      sport: m.sport,
      competition: m.competition,
      homeTeam: homeName,
      awayTeam: awayName,
      kickoffTimestamp: m.kickoffTimestamp,
      rawDate: m.rawDate,
      kickoffDate: m.kickoffDate || m.time,
    });

    if (m.id && seenIds.has(m.id)) continue;
    if (seenCanonical.has(canonicalKey)) continue;

    if (m.id) seenIds.add(m.id);
    seenCanonical.add(canonicalKey);
    result.push(m);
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
