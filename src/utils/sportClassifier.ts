/**
 * BALLIVE Sport Classification & Naming Authority
 *
 * Centralized source of truth for sport categorization, user-facing display names,
 * and layout differentiation (team score sports vs combat vs racing/motorsports).
 *
 * Rules:
 * - Association Football (soccer) is strictly displayed as: "Football"
 * - American Football (NFL / NCAA gridiron) is strictly displayed as: "American Football"
 * - Malaysia Super League / Liga Super Malaysia stays strictly Football ('soccer') even if upstream tags it 'RUGBY'.
 * - Top 14 / Rugby Union classifies cleanly as 'rugby'.
 */

export type CanonicalSport =
  | 'soccer'
  | 'american_football'
  | 'basketball'
  | 'hockey'
  | 'rugby'
  | 'tennis'
  | 'cricket'
  | 'other';

/**
 * Normalizes any sport string or competition name into a canonical sport identifier.
 */
export function getCanonicalSport(
  sport?: string | null,
  competition?: string | null,
  eventName?: string | null
): CanonicalSport {
  const s = (sport || '').toLowerCase().trim();
  const c = (competition || '').toLowerCase().trim();
  const e = (eventName || '').toLowerCase().trim();
  const combined = `${s} ${c} ${e}`;

  // 0. Guard mis-tagged football leagues BEFORE rugby / other rules
  if (
    c.includes('malaysia super') ||
    c.includes('malaysian super') ||
    c.includes('liga super malaysia') ||
    /\bmfl\b/i.test(c) ||
    c.includes('k league') ||
    c.includes('k-league') ||
    c.includes('kleague') ||
    c.includes('azerbaijan premier') ||
    c.includes('misli premyer') ||
    c.includes('israeli premier') ||
    c.includes('ligat ha') ||
    c.includes('caf champions') ||
    c.includes('caf confederation')
  ) {
    return 'soccer';
  }

  // 1. Explicit check for American Football (NFL, NCAAF, Super Bowl)
  if (
    s === 'american_football' ||
    s === 'americanfootball' ||
    s === 'nfl' ||
    c.includes('nfl') ||
    c.includes('american football') ||
    c.includes('super bowl') ||
    c.includes('ncaa football') ||
    c.includes('cfl') ||
    combined.includes('nfl')
  ) {
    return 'american_football';
  }

  // 2. Basketball (checked strictly BEFORE generic World Cup soccer rule so FIBA World Cup stays basketball!)
  if (
    s === 'basketball' ||
    s === 'nba' ||
    c.includes('nba') ||
    c.includes('basketball') ||
    c.includes('euroleague') ||
    c.includes('euro league') ||
    c.includes('eurocup') ||
    c.includes('wnba') ||
    c.includes('wnbl') ||
    c.includes('ncaaw') ||
    c.includes('liga femenina') ||
    c.includes('lf endesa') ||
    c.includes('tipos sbl') ||
    c.includes('rapid league') ||
    c.includes('tauihi') ||
    c.includes('fiba') ||
    c === 'nbl' ||
    c.includes('new zealand nbl')
  ) {
    return 'basketball';
  }

  // 3. Hockey (NHL, KHL, DEL, MHL, ICEHL, AIHL, Norway EliteHockey, HockeyAllsvenskan)
  if (
    s === 'hockey' ||
    s === 'ice_hockey' ||
    s === 'nhl' ||
    c.includes('nhl') ||
    c.includes('hockey') ||
    c.includes('elitehockey') ||
    c.includes('norway elite') ||
    c.includes('stanley cup') ||
    c.includes('icehl') ||
    c.includes('aihl') ||
    c.includes('allsvenskan') ||
    c.includes('russia mhl') ||
    c.includes('russian mhl') ||
    c === 'del' ||
    c.includes('germany del') ||
    c.includes('khl')
  ) {
    return 'hockey';
  }

  // 4. Rugby (Top 14, Six Nations, Rugby SVNS, Super Rugby)
  if (
    s === 'rugby' ||
    c.includes('rugby') ||
    c.includes('top 14') ||
    c.includes('top14') ||
    c.includes('six nations') ||
    c.includes('super rugby') ||
    c.includes('premiership rugby') ||
    c.includes('united rugby') ||
    c.includes('svns')
  ) {
    return 'rugby';
  }

  // 5. Cricket (ICC, IPL, BBL, WBBL)
  if (
    s === 'cricket' ||
    c.includes('cricket') ||
    c.includes('icc') ||
    c.includes('ipl') ||
    c.includes('bbl') ||
    c.includes('wbbl')
  ) {
    return 'cricket';
  }

  // 6. Tennis (ATP, WTA, Grand Slam)
  if (
    s === 'tennis' ||
    c.includes('tennis') ||
    c.includes('atp') ||
    c.includes('wta') ||
    c.includes('wimbledon') ||
    c.includes('us open') ||
    c.includes('roland garros') ||
    c.includes('australian open')
  ) {
    return 'tennis';
  }

  // 7. Association Football (Soccer)
  if (
    s === 'soccer' ||
    s === 'football' ||
    c.includes('premier league') ||
    c.includes('premier liga') ||
    c.includes('la liga') ||
    c.includes('laliga') ||
    c.includes('serie a') ||
    c.includes('bundesliga') ||
    c.includes('ligue 1') ||
    c.includes('champions league') ||
    c.includes('europa league') ||
    c.includes('conference league') ||
    c.includes('indian super') ||
    /\bisl\b/i.test(c) ||
    c.includes('fifa world cup') ||
    (c.includes('world cup') &&
      !c.includes('fiba') &&
      !c.includes('basketball') &&
      !c.includes('cricket') &&
      !c.includes('rugby')) ||
    c.includes('liga mx') ||
    c.includes('liga profesional') ||
    c.includes('j1') ||
    c.includes('j.league') ||
    c.includes('saudi pro') ||
    c.includes('saudi first') ||
    c.includes('copa') ||
    c.includes('mls') ||
    c.includes('eredivisie') ||
    c.includes('super lig') ||
    c.includes('süper lig') ||
    c.includes('fc') ||
    c.includes('fa cup')
  ) {
    return 'soccer';
  }

  return 'other';
}

/**
 * Returns the authoritative user-facing display name for a sport.
 */
export function getSportDisplayName(sport?: string | null, competition?: string | null): string {
  const canonical = getCanonicalSport(sport, competition);
  switch (canonical) {
    case 'soccer':
      return 'Football';
    case 'american_football':
      return 'American Football';
    case 'basketball':
      return 'Basketball';
    case 'hockey':
      return 'Ice Hockey';
    case 'rugby':
      return 'Rugby';
    case 'tennis':
      return 'Tennis';
    case 'cricket':
      return 'Cricket';
    default:
      return 'Sports';
  }
}

export function isCombatSport(_sport?: string | null, _competition?: string | null, _eventName?: string | null): boolean {
  return false;
}

export function isNonScoreSport(_sport?: string | null, _competition?: string | null, _eventName?: string | null): boolean {
  return false;
}

export function isTeamScoreSport(sport?: string | null, competition?: string | null, eventName?: string | null): boolean {
  const canonical = getCanonicalSport(sport, competition, eventName);
  return (
    canonical === 'soccer' ||
    canonical === 'american_football' ||
    canonical === 'basketball' ||
    canonical === 'hockey' ||
    canonical === 'rugby'
  );
}

/**
 * Shortens and formats long competition or event titles by removing sponsor boilerplate.
 */
export function cleanEventTitle(title: string, _sport?: string): string {
  if (!title) return '';
  const cleaned = title
    .trim()
    .replace(/\s+presented\s+by\s+.*$/gi, '')
    .replace(/\s+sponsored\s+by\s+.*$/gi, '')
    .trim();

  return cleaned || title;
}
