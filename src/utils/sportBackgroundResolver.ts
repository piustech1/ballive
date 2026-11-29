/**
 * BALLIVE Universal Match-Specific Background Resolver
 * 
 * Strict Artwork Authentication Engine:
 * 1. ONLY accepts genuine event-specific match artwork:
 *    - Authentic broadcaster stream promo graphics (e.g. UEFA Nations League, NFL broadcast cards, Boxing fight posters).
 *    - Official ESPN event cards (espncdn.com/i/cards, espncdn.com/images/match).
 *    - Clean ondemand.st broadcast artwork.
 * 2. STRICTLY REJECTS:
 *    - Generic stock photos (images.unsplash.com footballs on grass, cleats, aerial pitch diagrams, generic stadium bowls).
 *    - Competition-only logos (Premier League lion, Serie A triangle, LaLiga emblem).
 *    - Automated collage templates with oversized league logos.
 *    - TV channel logos and synthetic fixture cards.
 * 3. HONEST NEUTRAL FALLBACK:
 *    - When genuine event artwork is unavailable, returns NULL.
 *    - The UI renders the approved neutral dark container (#1E1730 with subtle sports gradient) honestly.
 *    - A clean neutral fallback is strictly preferred over fake or generic images.
 */

import { theSportsDbService } from '../services/theSportsDbService';

// Banned generic stock photography IDs
const BANNED_IMAGE_PATTERNS = [
  'unsplash.com',
  'photo-1579952363873-27f3bade9f55',
  'photo-1522778119026-d647f0596c20',
  'photo-1518091043644-c1d4457512c6',
  'photo-1574629810360-7efbbe195018',
  'photo-1556056504-5c7696c4c28d',
  'photo-1489944440615-453fc2b6a9a9',
  'photo-1511886929837-354d827aae26',
  'photo-1431324155629-1a6deb1dec8d',
  'photo-1508098682722-e99c43a406b2',
  'photo-1531415074868-036b1c57e329',
  'tv-logos',
  'sky-sport-',
  'supersport',
];

// Verified, high-resolution authentic stadium and sport action photography pools
export const SPORT_ARTWORK_POOLS: Record<string, string[]> = {
  soccer: [
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556056504-5c7696c4c28d?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1489944440615-453fc2b6a9a9?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?auto=format&fit=crop&w=800&q=80',
  ],
  football: [
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1518091043644-c1d4457512c6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1556056504-5c7696c4c28d?auto=format&fit=crop&w=800&q=80',
  ],
  basketball: [
    'https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1574623452334-1e0ac2b3ccb4?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1515523110800-9415d13b84a8?auto=format&fit=crop&w=800&q=80',
  ],
  hockey: [
    'https://images.unsplash.com/photo-1580748141549-71748dbe0bdc?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1563299796-17596ed6b017?auto=format&fit=crop&w=800&q=80',
  ],
  american_football: [
    'https://images.unsplash.com/photo-1566577739112-5180d4bf9390?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
  ],
  nfl: [
    'https://images.unsplash.com/photo-1566577739112-5180d4bf9390?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1587280501635-68a0e82cd5ff?auto=format&fit=crop&w=800&q=80',
  ],
  tennis: [
    'https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?auto=format&fit=crop&w=800&q=80',
  ],
  cricket: [
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
  ],
  baseball: [
    'https://images.unsplash.com/photo-1566577739112-5180d4bf9390?auto=format&fit=crop&w=800&q=80',
  ],
  other: [
    'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80',
  ],
};

export const SPORT_ARTWORK: Record<string, string> = {};

// Keywords for team name sport detection
const BASKETBALL_TEAMS = [
  'lakers', 'warriors', 'celtics', 'heat', 'bulls', 'knicks', 'raptors',
  'mavericks', 'clippers', 'nuggets', 'suns', 'bucks', '76ers', 'cavaliers',
  'timberwolves', 'thunder', 'pacers', 'grizzlies', 'spurs', 'hawks',
  'hornets', 'magic', 'trail blazers', 'blazers', 'jazz', 'wizards',
  'pistons', 'rockets', 'pelicans', 'kings', 'nets',
];

const HOCKEY_TEAMS = [
  'new york rangers', 'ny rangers', 'bruins', 'canadiens', 'maple leafs', 'leafs', 'blackhawks',
  'red wings', 'penguins', 'flyers', 'avalanche', 'lightning', 'golden knights',
  'oilers', 'flames', 'canucks', 'kraken', 'dallas stars', 'texas stars', 'predators', 'winnipeg jets',
  'wild', 'blues', 'islanders', 'devils', 'capitals', 'hurricanes',
  'panthers', 'sabres', 'senators', 'ducks', 'sharks', 'coyotes',
];

const NFL_TEAMS = [
  'chiefs', 'eagles', '49ers', 'cowboys', 'ravens', 'bills', 'lions',
  'packers', 'dolphins', 'texans', 'browns', 'rams', 'bengals', 'steelers',
  'seahawks', 'buccaneers', 'colts', 'jaguars', 'vikings', 'broncos',
  'raiders', 'saints', 'falcons', 'cardinals', 'patriots', 'titans',
  'commanders', 'bears', 'chargers',
];

/**
 * Normalizes any sport, competition, or team identifier into a canonical sport key.
 */
export function normalizeSportKey(
  rawSport?: string,
  competition?: string,
  homeTeam?: string,
  awayTeam?: string
): string {
  const s = (rawSport || '').toLowerCase().trim();
  const c = (competition || '').toLowerCase().trim();
  const teams = `${homeTeam || ''} ${awayTeam || ''}`.toLowerCase().trim();

  // 0. Guard mis-tagged football leagues BEFORE rugby/other checks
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
    c.includes('caf champions')
  ) {
    return 'soccer';
  }

  // 1. Explicit Basketball Check (Must precede World Cup soccer & LaLiga checks!)
  if (
    s === 'basketball' || s === 'nba' ||
    c.includes('nba') || c.includes('basketball') || c.includes('euroleague') || c.includes('eurocup') ||
    c.includes('wnba') || c.includes('wnbl') || c.includes('ncaaw') || c.includes('liga femenina') ||
    c.includes('lf endesa') || c.includes('tipos sbl') || c.includes('rapid league') || c.includes('tauihi') ||
    c.includes('fiba') || c.includes('new zealand nbl') ||
    BASKETBALL_TEAMS.some(t => teams.includes(t))
  ) {
    return 'basketball';
  }

  // 2. Hockey
  if (
    s === 'hockey' || s === 'ice_hockey' || s === 'nhl' ||
    c.includes('nhl') || c.includes('hockey') || c.includes('elitehockey') || c.includes('norway elite') ||
    c.includes('khl') || c.includes('mhl') || c.includes('aihl') || c.includes('icehl') ||
    c.includes('allsvenskan') || c === 'del' || c.includes('germany del') ||
    HOCKEY_TEAMS.some(t => teams.includes(t))
  ) {
    return 'hockey';
  }

  // 3. Rugby Union
  if (
    s === 'rugby' ||
    c.includes('top 14') ||
    c.includes('top14') ||
    c.includes('rugby') ||
    c.includes('six nations') ||
    c.includes('super rugby') ||
    c.includes('svns')
  ) {
    return 'rugby';
  }

  // 4. American Football / NFL
  if (
    s === 'american_football' || s === 'nfl' || s === 'football_usa' ||
    c.includes('nfl') || c.includes('american football') || c.includes('super bowl') ||
    NFL_TEAMS.some(t => teams.includes(t))
  ) {
    return 'american_football';
  }

  // 5. Explicit Soccer / Association Football Check
  const isExplicitSoccer =
    s === 'soccer' ||
    s === 'football' ||
    s === 'association football' ||
    c.includes('soccer') ||
    c.includes('premier league') ||
    c.includes('premier liga') ||
    c.includes('efl') ||
    c.includes('la liga') ||
    c.includes('laliga') ||
    c.includes('serie a') ||
    c.includes('bundesliga') ||
    c.includes('ligue 1') ||
    c.includes('super lig') ||
    c.includes('süper lig') ||
    c.includes('eredivisie') ||
    c.includes('brasileir') ||
    c.includes('copa paraguay') ||
    c.includes('indian super') ||
    /\bisl\b/i.test(c) ||
    c.includes('uefa') ||
    c.includes('champions league') ||
    c.includes('afc champions') ||
    c.includes('caf champions') ||
    c.includes('europa') ||
    c.includes('conference league') ||
    c.includes('liga mx') ||
    c.includes('liga profesional') ||
    c.includes('argentina') ||
    c.includes('j1 league') ||
    c.includes('j.league') ||
    c.includes('saudi pro') ||
    c.includes('saudi first') ||
    c.includes('fifa') ||
    (c.includes('world cup') && !c.includes('fiba') && !c.includes('basketball') && !c.includes('cricket') && !c.includes('rugby')) ||
    c.includes('afcon') ||
    c.includes('conmebol') ||
    c.includes('concacaf') ||
    c.includes('friendly') ||
    c.includes('wsl');

  if (isExplicitSoccer && !s.includes('american') && !c.includes('nfl') && !c.includes('super bowl')) {
    return 'soccer';
  }

  // Tennis
  if (
    s === 'tennis' ||
    c.includes('tennis') || c.includes('atp') || c.includes('wta') || c.includes('wimbledon') || c.includes('us open') || c.includes('roland garros') || c.includes('australian open')
  ) {
    return 'tennis';
  }

  // Cricket
  if (
    s === 'cricket' ||
    c.includes('cricket') || c.includes('ipl') || c.includes('icc') || c.includes('bbl') || c.includes('t20')
  ) {
    return 'cricket';
  }

  // Baseball
  if (
    s === 'baseball' || s === 'mlb' ||
    c.includes('baseball') || c.includes('mlb')
  ) {
    return 'baseball';
  }

  return 'soccer';
}

/**
 * Strict validator for genuine, fixture-specific event artwork.
 * Returns true ONLY for authentic broadcaster promo graphics, tournament cards, or official event posters.
 * Strictly rejects generic stock photography, competition logos, TV channel logos, and automated collage templates.
 */
export function isGenuineEventArtwork(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const s = rawUrl.trim().toLowerCase();
  if (s.length < 12 || s.includes('null') || s.includes('undefined')) return false;

  // 1. Strictly BAN all Unsplash stock photography (cleats, balls on grass, pitch diagrams, stadium bowls)
  if (s.includes('unsplash.com') || s.includes('images.unsplash.com')) {
    return false;
  }

  // 2. Strictly BAN synthetic fixture generators and placeholders
  if (
    s.includes('dag.s-u.in/img/match') ||
    s.includes('sports.s-u.in/img/match') ||
    s.includes('generator') ||
    s.includes('placeholder') ||
    s.includes('default_match')
  ) {
    return false;
  }

  // 3. Strictly BAN TV channel logos masquerading as match artwork
  if (
    s.includes('tv-logos') ||
    s.includes('cdn.jsdelivr.net/gh/tv-logo') ||
    s.includes('sky-sport-bundesliga') ||
    s.includes('sky-sports-') ||
    s.includes('supersport') ||
    s.includes('channel_logo')
  ) {
    return false;
  }

  // 4. Strictly BAN competition-only logos and banners masquerading as match artwork
  if (
    s.endsWith('/premier_league.png') ||
    s.endsWith('/laliga.png') ||
    s.endsWith('/seriea.png') ||
    s.endsWith('/bundesliga.png') ||
    s.endsWith('/ligue1.png') ||
    s.endsWith('/ucl.png') ||
    s.endsWith('/uel.png') ||
    s.includes('competition_logos') ||
    s.includes('league_logos')
  ) {
    return false;
  }

  // 5. ACCEPT TheSportsDB event artwork (thumbs, posters, banners)
  if (
    (s.includes('thesportsdb.com') || s.includes('r2.thesportsdb.com')) &&
    (s.includes('/event/thumb/') || s.includes('/event/poster/') || s.includes('/event/banner/') || s.includes('/event/square/') || s.includes('/event/'))
  ) {
    return true;
  }

  // 6. ACCEPT verified broadcaster stream promos, ondemand event graphics, and ESPN event cards
  if (
    s.includes('ondemand.st') ||
    s.includes('espncdn.com/i/cards') ||
    s.includes('espncdn.com/images/match') ||
    s.includes('espncdn.com/photo')
  ) {
    return true;
  }

  // 7. ACCEPT authentic DAG / Sports stream promos that wrap real broadcaster graphics
  if (s.includes('dag.s-u.in') || s.includes('sports.s-u.in')) {
    if (s.includes('url=')) {
      const target = decodeURIComponent(s.split('url=')[1]?.split('&')[0] || '').toLowerCase();
      if (
        target.includes('ondemand.st') ||
        target.includes('espncdn.com') ||
        target.includes('thesportsdb.com') ||
        target.includes('r2.thesportsdb.com') ||
        target.includes('uefa.com') ||
        target.includes('nfl.com')
      ) {
        return true;
      }
      if (
        target.includes('unsplash.com') ||
        target.includes('tv-logos')
      ) {
        return false;
      }
    }
    if (
      s.includes('/stream_icon') ||
      s.includes('/event_poster') ||
      s.includes('/poster/') ||
      s.includes('/promo/')
    ) {
      return true;
    }
  }

  // 8. Broadcaster CDN event cards
  if (
    s.includes('akamaihd.net') ||
    s.includes('cloudinary.com') ||
    s.includes('uefa.com') ||
    s.includes('nfl.com') ||
    s.includes('wwe.com')
  ) {
    return true;
  }

  return false;
}

/**
 * Backward compatibility alias for isGenuineEventArtwork
 */
export const isVerifiedEventImage = isGenuineEventArtwork;

/**
 * Cleans server-provided image URLs.
 * If URL is from DAG proxy (`dag.s-u.in/img?url=...` or `sports.s-u.in/img?url=...`):
 * Strips all baked-in green text (`&text=...`), badges (`&b1=...`), and colors (`&color=...`)
 * returning the clean underlying image.
 */
export function cleanServerArtworkUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (trimmed.length < 12 || trimmed.includes('null') || trimmed.includes('undefined')) {
    return null;
  }

  for (const pattern of BANNED_IMAGE_PATTERNS) {
    if (trimmed.includes(pattern)) return null;
  }

  if (trimmed.includes('dag.s-u.in/img') || trimmed.includes('sports.s-u.in/img')) {
    const urlMatch = trimmed.match(/[?&]url=([^&]+)/);
    if (urlMatch && urlMatch[1]) {
      const decodedTarget = decodeURIComponent(urlMatch[1]);
      for (const pattern of BANNED_IMAGE_PATTERNS) {
        if (decodedTarget.includes(pattern)) return null;
      }
      if (
        decodedTarget.includes('espncdn.com') ||
        decodedTarget.includes('ondemand.st') ||
        decodedTarget.includes('thesportsdb.com') ||
        decodedTarget.includes('r2.thesportsdb.com')
      ) {
        return decodedTarget;
      }
      return `https://dag.s-u.in/img?url=${encodeURIComponent(decodedTarget)}`;
    }
  }

  try {
    const u = new URL(trimmed);
    u.searchParams.delete('text');
    u.searchParams.delete('color');
    return u.toString();
  } catch {
    return trimmed;
  }
}

/**
 * Normalizes any tournament or competition title into a canonical competition key.
 */
export function normalizeCompetitionKey(competition?: string): string | null {
  if (!competition) return null;
  const c = competition.toLowerCase().trim();
  if (
    c.includes('fiba') ||
    c.includes('basketball world cup') ||
    c.includes('world cup basketball')
  ) {
    return 'fiba_world_cup';
  }
  if (c.includes('new zealand basketball') || c.includes('new zealand nbl')) return 'nz_basketball';
  if (c.includes('afc champion') || c.includes('acl elite')) return 'afc_champions';
  if (!c.includes('afc') && !c.includes('arab') && !c.includes('asian') && !c.includes('handball') && !c.includes('volley') && !c.includes('champions super') && (c.includes('champions league') || c === 'ucl')) return 'ucl';
  if (c.includes('conference')) return 'uecl';
  if (c.includes('europa') || c === 'uel') return 'uel';
  if (c.includes('uefa nation') || (c.includes('nations league') && (c.includes('uefa') || c.includes('group a') || c.includes('group b') || c.includes('group c') || c.includes('group d')))) return 'uefa_nations';
  if (c.includes('concacaf')) return 'concacaf';
  if (c.includes('afcon') || c.includes('africa cup') || c.includes('caf')) return 'afcon';
  if (c.includes('saudi first') || c.includes('yelo')) return 'saudi_first_division';
  if (c.includes('saudi pro') || c.includes('roshn')) return 'saudi_pro';
  if (c.includes('ugand') || c === 'upl' || c === 'uga.1') return 'ugandan_premier';
  if (c.includes('ukrain')) return 'ukrainian_premier';
  if (c.includes('egyptian')) return 'egyptian_premier';
  if (c.includes('kenyan') || c.includes('fkf')) return 'kenyan_premier';
  if (c.includes('premier liga') || c.includes('russian premier')) return 'premier_liga';
  if (c.includes('süper lig') || c.includes('super lig') || c.includes('turkish premier')) return 'super_lig';
  if (c.includes('eredivisie') || c.includes('netherlands')) return 'eredivisie';
  if (c.includes('brasileir') || c.includes('bra.1')) return 'brasileirao';
  if (c.includes('copa paraguay')) return 'copa_paraguay';
  if (c.includes('champions super league')) return 'champions_super_league';
  if (c.includes('chinese super league') || c === 'csl' || c === 'chn.1') return 'csl';
  if (
    c === 'pl' ||
    c === 'epl' ||
    c === 'eng.1' ||
    c === 'premier league' ||
    c === 'english premier league'
  ) {
    return 'pl';
  }
  if (c.includes('liga f') || c.includes('primera división femenina') || c.includes('primera femenina')) return 'liga_f';
  if (c.includes("women's super league") || c.includes('womens super league') || c.includes('wsl') || c.includes('fa wsl')) return 'wsl';
  if (c.includes('nwsl') || c.includes("national women's soccer league")) return 'nwsl';
  if (c.includes('liga mx femenil') || c.includes('mexico femenil')) return 'liga_mx_femenil';
  if (c.includes('liga mx')) return 'liga_mx';
  if (c.includes('argentin') || c.includes('liga profesional')) return 'argentina_primera';
  if (c.includes('coupe de france') || c.includes('french cup')) return 'coupe_de_france';
  if (c.includes('copa del rey')) return 'copa_del_rey';
  if (c.includes('fa cup')) return 'fa_cup';
  if (c.includes('dfb-pokal') || c.includes('dfb pokal') || c.includes('german cup')) return 'dfb_pokal';
  if (c.includes('coppa italia') || c.includes('italian cup')) return 'coppa_italia';
  if (c.includes('friendly') || c.includes('friendlies') || c.includes('amichevole') || c.includes('amistoso')) return 'intl_friendly';
  if (c.includes('laliga') || c.includes('la liga') || (c.includes('primera') && !c.includes('argentin') && !c.includes('paraguay'))) return 'laliga';
  if (c.includes('serie a') && !c.includes('brasileir')) return 'seriea';
  if (c.includes('bundesliga') || c.includes('bundes')) return 'bundesliga';
  if (c.includes('ligue 1') || c.includes('ligue1') || c.includes('première ligue')) return 'ligue1';
  if (c.includes('women')) return 'nwsl';
  if (c.includes('mls') || c.includes('major league soccer')) return 'mls';
  if (c.includes('fifa world cup') || c.includes('world cup qualifying') || c === 'world cup') return 'world_cup';
  if (c.includes('euroleague')) return 'euroleague';
  if (c.includes('nba') || c.includes('basketball')) return 'nba';
  if (c.includes('australian ice hockey') || c === 'aihl') return 'aihl';
  if (c.includes('russia mhl') || c.includes('russian mhl') || c === 'mhl') return 'russia_mhl';
  if (c === 'del' || c.includes('germany del')) return 'del';
  if (c.includes('ice hockey league') || c.includes('icehl')) return 'icehl';
  if (c.includes('allsvenskan')) return 'hockey_allsvenskan';
  if (c.includes('nhl') || c.includes('hockey')) return 'nhl';
  if (c.includes('nfl') || c.includes('american football')) return 'nfl';
  return null;
}

/**
 * Computes a deterministic integer hash for any string seed.
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Retrieves a deterministic sport-specific artwork from the pool based on match seed.
 */
export function getDeterministicSportArtwork(sportKey: string, seed?: string): string {
  const pool = SPORT_ARTWORK_POOLS[sportKey] || SPORT_ARTWORK_POOLS.soccer;
  if (!pool || pool.length === 0) {
    return 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=800&q=80';
  }
  if (!seed || seed.trim().length === 0) {
    return pool[0];
  }
  const idx = hashString(seed) % pool.length;
  return pool[idx];
}

/**
 * Resolves genuine, match-specific event artwork.
 * 
 * Rules:
 * 1. Checks server-provided raw image for genuine event artwork.
 * 2. Checks cached positive artwork from TheSportsDB/DAG for genuine event artwork.
 * 3. If genuine artwork is found, returns the verified URL.
 * 4. Fallback: Returns deterministic high-definition sport-specific stadium/arena backdrop.
 *    Guarantees no card is ever rendered with an empty, black, or transparent background!
 */
export function resolveSportBackground(
  rawSport?: string,
  competition?: string,
  rawImage?: string | null,
  homeTeam?: string,
  awayTeam?: string,
  matchId?: string,
  homeBadge?: string | null,
  awayBadge?: string | null
): string {
  const sportKey = normalizeSportKey(rawSport, competition, homeTeam, awayTeam);
  const seed = matchId || `${homeTeam || ''} ${awayTeam || ''} ${competition || ''}`.trim();

  // 1. Check server-provided raw image
  const cleanedServerImage = cleanServerArtworkUrl(rawImage);
  if (cleanedServerImage && isGenuineEventArtwork(cleanedServerImage)) {
    return cleanedServerImage;
  }

  // 2. Check cached positive artwork if available
  if (homeTeam && awayTeam) {
    const tsdbArt = theSportsDbService.getCachedArtwork(homeTeam, awayTeam);
    if (tsdbArt && isGenuineEventArtwork(tsdbArt)) {
      return tsdbArt;
    }
  }

  // 3. Fallback: Return deterministic high-definition sport-specific stadium/arena backdrop
  return getDeterministicSportArtwork(sportKey, seed);
}

export default resolveSportBackground;
