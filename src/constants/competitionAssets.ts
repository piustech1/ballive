import { ImageSourcePropType } from 'react-native';

export interface CompetitionBrandAsset {
  id: string;
  label: string;
  name: string;
  sport?: 'soccer' | 'basketball' | 'hockey' | 'american_football' | 'rugby' | 'other';
  /** Official downloaded banner/cover artwork copied into assets/competitions/covers/ */
  cover?: ImageSourcePropType;
  /** Official emblem logo used ONLY when no cover artwork is available (e.g. Austrian Bundesliga) */
  logo?: ImageSourcePropType;
  /** Dark surface color rendered behind contained or transparent brand covers */
  surfaceColor?: string;
  /** Natural image aspect ratio (width / height) for distortion-free hero framing */
  aspectRatio?: number;
  /** Header presentation mode preserving full brand artwork without corner zoom or head cropping */
  headerResizeMode?: 'cover' | 'coverTop' | 'contain';
  /** Hints whether artwork has alpha transparency or taller portrait/square aspect */
  hasAlpha?: boolean;
}

/**
 * REGISTRY B — Centralized Official Competition Brand Asset Registry (`~/Desktop/Thumb/league assets/`)
 *
 * Maps every supported Home category & competition to its official brand image asset
 * under `assets/competitions/covers/` (with official logo fallback where no cover exists).
 * Strictly isolated from Registry A (`matchFallbackAssets.ts`): NEVER use these assets
 * as generic match-card fallback backgrounds.
 */
export const COMPETITION_BRAND_ASSETS: CompetitionBrandAsset[] = [
  {
    id: 'all',
    label: 'All',
    name: 'All Sports',
    cover: require('../../assets/competitions/covers/all.png'),
    aspectRatio: 2.4,
    headerResizeMode: 'cover',
  },

  // ── MAJOR FOOTBALL ──
  {
    id: 'pl',
    label: 'Premier League',
    name: 'Premier League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/premier_league.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'ucl',
    label: 'Champions League',
    name: 'UEFA Champions League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/champions_league.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'laliga',
    label: 'LaLiga',
    name: 'LaLiga EA Sports',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/laliga.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'seriea',
    label: 'Serie A',
    name: 'Serie A',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/seriea.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'bundesliga',
    label: 'Bundesliga',
    name: 'Bundesliga',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/bundesliga.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'ligue1',
    label: 'Ligue 1',
    name: 'Ligue 1',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/ligue1.webp'),
    surfaceColor: '#131D30',
    aspectRatio: 1.34,
    headerResizeMode: 'contain',
  },
  {
    id: 'uel',
    label: 'Europa League',
    name: 'UEFA Europa League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/uel.jpg'),
    surfaceColor: '#120400',
    aspectRatio: 1.33,
    headerResizeMode: 'contain',
  },
  {
    id: 'uecl',
    label: 'Conference League',
    name: 'UEFA Conference League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/uecl.jpg'),
    aspectRatio: 1.9,
    headerResizeMode: 'cover',
  },

  // ── OTHER FOOTBALL ──
  {
    id: 'efl_championship',
    label: 'Championship',
    name: 'EFL Championship',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/efl_championship.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'eredivisie',
    label: 'Eredivisie',
    name: 'Eredivisie',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/eredivisie.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'primeira_liga',
    label: 'Primeira Liga',
    name: 'Primeira Liga',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/primeira_liga.jpg'),
    aspectRatio: 1.33,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'super_lig',
    label: 'Süper Lig',
    name: 'Turkish Süper Lig',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/super_lig.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'scottish_premiership',
    label: 'Scottish PL',
    name: 'Scottish Premiership',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/scottish_premiership.jpg'),
    aspectRatio: 1.9,
    headerResizeMode: 'cover',
  },
  {
    id: 'belgian_pro_league',
    label: 'Belgian Pro',
    name: 'Belgian Pro League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/belgian_pro_league.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'austrian_bundesliga',
    label: 'Austrian BL',
    name: 'Austrian Bundesliga',
    sport: 'soccer',
    logo: require('../../assets/competitions/logos/austrian_bundesliga.png'),
  },
  {
    id: 'saudi_pro',
    label: 'Saudi Pro',
    name: 'Saudi Pro League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/saudi_pro.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'mls',
    label: 'MLS',
    name: 'Major League Soccer',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/mls.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'brasileirao',
    label: 'Brasileirão',
    name: 'Brasileirão Série A',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/brasileirao.webp'),
    aspectRatio: 1.08,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'argentina_primera',
    label: 'Argentina LPF',
    name: 'Argentina Liga Profesional',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/argentina_primera.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'liga_mx',
    label: 'Liga MX',
    name: 'Liga MX',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/liga_mx.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'j1_league',
    label: 'J1 League',
    name: 'Meiji Yasuda J1 League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/j1_league.jpg'),
    aspectRatio: 1.33,
    headerResizeMode: 'cover',
  },
  {
    id: 'csl',
    label: 'CSL',
    name: 'Chinese Super League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/csl.jpg'),
    aspectRatio: 1.76,
    headerResizeMode: 'cover',
  },
  {
    id: 'isl',
    label: 'ISL',
    name: 'Indian Super League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/isl.jpg'),
    surfaceColor: '#131336',
    aspectRatio: 2.15,
    headerResizeMode: 'contain',
  },
  {
    id: 'a_league',
    label: 'A-League',
    name: 'Australian A-League Men',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/a_league.jpg'),
    aspectRatio: 1.33,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'afc_champions_league',
    label: 'AFC CL',
    name: 'AFC Champions League Elite',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/afc_champions_league.jpg'),
    aspectRatio: 1.33,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'caf_champions_league',
    label: 'CAF CL',
    name: 'CAF Champions League',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/caf_champions_league.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'libertadores',
    label: 'Libertadores',
    name: 'CONMEBOL Libertadores',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/libertadores.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'laliga2',
    label: 'LaLiga 2',
    name: 'LaLiga Hypermotion',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/laliga2.jpg'),
    aspectRatio: 1.5,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'bundesliga2',
    label: '2. Bundesliga',
    name: '2. Bundesliga',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/bundesliga2.png'),
    aspectRatio: 1.25,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'serie_b',
    label: 'Serie B',
    name: 'Italian Serie B',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/serie_b.png'),
    surfaceColor: '#161224',
    aspectRatio: 1.76,
    headerResizeMode: 'cover',
    hasAlpha: true,
  },
  {
    id: 'ligue2',
    label: 'Ligue 2',
    name: 'French Ligue 2',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/ligue2.jpg'),
    aspectRatio: 1.5,
    headerResizeMode: 'coverTop',
  },
  {
    id: 'efl_league_one',
    label: 'League One',
    name: 'English League One',
    sport: 'soccer',
    cover: require('../../assets/competitions/covers/efl_league_one.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },

  // ── MAJOR BASKETBALL (Strictly separated leagues) ──
  {
    id: 'nba',
    label: 'NBA',
    name: 'NBA Basketball',
    sport: 'basketball',
    cover: require('../../assets/competitions/covers/nba.webp'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'euroleague',
    label: 'EuroLeague',
    name: 'EuroLeague Basketball',
    sport: 'basketball',
    cover: require('../../assets/competitions/covers/euroleague.jpg'),
    aspectRatio: 1.9,
    headerResizeMode: 'cover',
  },
  {
    id: 'fiba_world_cup',
    label: 'FIBA',
    name: 'FIBA Basketball World Cup',
    sport: 'basketball',
    cover: require('../../assets/competitions/covers/fiba_world_cup.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'wnba',
    label: 'WNBA',
    name: 'WNBA Basketball',
    sport: 'basketball',
    cover: require('../../assets/competitions/covers/wnba.jpg'),
    aspectRatio: 1.76,
    headerResizeMode: 'cover',
  },
  {
    id: 'nbl',
    label: 'NBL',
    name: 'NBL Australia Basketball',
    sport: 'basketball',
    cover: require('../../assets/competitions/covers/nbl.jpg'),
    aspectRatio: 1.5,
    headerResizeMode: 'coverTop',
  },

  // ── OTHER SPORTS ──
  {
    id: 'nhl',
    label: 'NHL',
    name: 'NHL Hockey',
    sport: 'hockey',
    cover: require('../../assets/competitions/covers/nhl.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'nfl',
    label: 'NFL',
    name: 'NFL Football',
    sport: 'american_football',
    cover: require('../../assets/competitions/covers/nfl.jpg'),
    aspectRatio: 1.78,
    headerResizeMode: 'cover',
  },
  {
    id: 'top_14',
    label: 'Top 14',
    name: 'Top 14 Rugby',
    sport: 'rugby',
    cover: require('../../assets/competitions/covers/top_14.jpg'),
    aspectRatio: 1.5,
    headerResizeMode: 'coverTop',
  },
];

const BRAND_ASSET_BY_ID: Record<string, CompetitionBrandAsset> = Object.fromEntries(
  COMPETITION_BRAND_ASSETS.map(item => [item.id, item])
);

const BRAND_ID_ALIASES: Record<string, string> = {
  all_sports: 'all',
  epl: 'pl',
  premier_league: 'pl',
  english_premier_league: 'pl',
  'eng.1': 'pl',
  champions_league: 'ucl',
  uefa_champions_league: 'ucl',
  'uefa.champions': 'ucl',
  europa_league: 'uel',
  uefa_europa_league: 'uel',
  'uefa.europa': 'uel',
  conference_league: 'uecl',
  uefa_conference_league: 'uecl',
  'uefa.europa.conf': 'uecl',
  la_liga: 'laliga',
  laliga_ea_sports: 'laliga',
  'esp.1': 'laliga',
  laliga_2: 'laliga2',
  la_liga_2: 'laliga2',
  laliga_hypermotion: 'laliga2',
  'esp.2': 'laliga2',
  serie_a: 'seriea',
  serie_a_enilive: 'seriea',
  'ita.1': 'seriea',
  'ita.2': 'serie_b',
  italian_serie_b: 'serie_b',
  'ger.1': 'bundesliga',
  german_bundesliga: 'bundesliga',
  '2_bundesliga': 'bundesliga2',
  '2._bundesliga': 'bundesliga2',
  'ger.2': 'bundesliga2',
  'aut.1': 'austrian_bundesliga',
  ligue_1: 'ligue1',
  french_ligue_1: 'ligue1',
  'fra.1': 'ligue1',
  ligue_2: 'ligue2',
  french_ligue_2: 'ligue2',
  'fra.2': 'ligue2',
  efl: 'efl_championship',
  championship: 'efl_championship',
  sky_bet_championship: 'efl_championship',
  'eng.2': 'efl_championship',
  league_one: 'efl_league_one',
  english_league_one: 'efl_league_one',
  'eng.3': 'efl_league_one',
  'ned.1': 'eredivisie',
  'por.1': 'primeira_liga',
  liga_portugal: 'primeira_liga',
  'tur.1': 'super_lig',
  turkish_super_lig: 'super_lig',
  'sco.1': 'scottish_premiership',
  scottish_pl: 'scottish_premiership',
  spfl: 'scottish_premiership',
  'bel.1': 'belgian_pro_league',
  'ksa.1': 'saudi_pro',
  saudi_pro_league: 'saudi_pro',
  roshn_saudi_league: 'saudi_pro',
  'usa.1': 'mls',
  major_league_soccer: 'mls',
  'bra.1': 'brasileirao',
  brasileirao_serie_a: 'brasileirao',
  'arg.1': 'argentina_primera',
  argentina_lpf: 'argentina_primera',
  liga_profesional_argentina: 'argentina_primera',
  'mex.1': 'liga_mx',
  j1: 'j1_league',
  'jpn.1': 'j1_league',
  meiji_yasuda_j1_league: 'j1_league',
  'chn.1': 'csl',
  chinese_super_league: 'csl',
  'ind.1': 'isl',
  indian_super_league: 'isl',
  'aus.1': 'a_league',
  australian_a_league_men: 'a_league',
  'afc.champions': 'afc_champions_league',
  afc_cl: 'afc_champions_league',
  'caf.champions': 'caf_champions_league',
  caf_cl: 'caf_champions_league',
  'conmebol.libertadores': 'libertadores',
  copa_libertadores: 'libertadores',
  conmebol_libertadores: 'libertadores',
  fiba: 'fiba_world_cup',
  fiba_basketball_world_cup: 'fiba_world_cup',
  nba_basketball: 'nba',
  euroleague_basketball: 'euroleague',
  euro_league: 'euroleague',
  wnba_basketball: 'wnba',
  nbl_australia: 'nbl',
  national_basketball_league: 'nbl',
  nhl_hockey: 'nhl',
  hockey: 'nhl',
  nfl_football: 'nfl',
  american_football: 'nfl',
  top14: 'top_14',
  top_14_rugby: 'top_14',
  rugby: 'top_14',
  football: 'all',
  soccer: 'all',
};

/**
 * Resolves the official brand asset entry for any competition/category ID or name.
 * Used identically by Home category cards and the Competition Matches header.
 */
export function getCompetitionBrandAsset(
  categoryIdOrName?: string | null,
  sport?: string | null
): CompetitionBrandAsset {
  const raw = (categoryIdOrName || 'all').toLowerCase().trim();
  const stripped = raw.replace(/^(comp-|league-)/, '');
  const snake = stripped.replace(/[\s-]+/g, '_');

  if (BRAND_ASSET_BY_ID[stripped]) return BRAND_ASSET_BY_ID[stripped];
  if (BRAND_ASSET_BY_ID[snake]) return BRAND_ASSET_BY_ID[snake];
  if (BRAND_ID_ALIASES[stripped] && BRAND_ASSET_BY_ID[BRAND_ID_ALIASES[stripped]]) {
    return BRAND_ASSET_BY_ID[BRAND_ID_ALIASES[stripped]];
  }
  if (BRAND_ID_ALIASES[snake] && BRAND_ASSET_BY_ID[BRAND_ID_ALIASES[snake]]) {
    return BRAND_ASSET_BY_ID[BRAND_ID_ALIASES[snake]];
  }

  // Fuzzy name checks with strict disambiguation
  if (raw.includes('2. bundesliga') || raw.includes('2 bundesliga') || raw.includes('bundesliga 2')) {
    return BRAND_ASSET_BY_ID.bundesliga2;
  }
  if (raw.includes('austrian') && raw.includes('bundesliga')) {
    return BRAND_ASSET_BY_ID.austrian_bundesliga;
  }
  if (raw.includes('bundesliga')) return BRAND_ASSET_BY_ID.bundesliga;
  if (raw.includes('laliga 2') || raw.includes('la liga 2') || raw.includes('hypermotion')) {
    return BRAND_ASSET_BY_ID.laliga2;
  }
  if (raw.includes('laliga') || raw.includes('la liga')) return BRAND_ASSET_BY_ID.laliga;
  if (raw.includes('serie b')) return BRAND_ASSET_BY_ID.serie_b;
  if (raw.includes('brasileir')) return BRAND_ASSET_BY_ID.brasileirao;
  if (raw.includes('serie a')) return BRAND_ASSET_BY_ID.seriea;
  if (raw.includes('ligue 2')) return BRAND_ASSET_BY_ID.ligue2;
  if (raw.includes('ligue 1')) return BRAND_ASSET_BY_ID.ligue1;
  if (raw.includes('league one')) return BRAND_ASSET_BY_ID.efl_league_one;
  if (raw.includes('scottish') || raw.includes('spfl')) return BRAND_ASSET_BY_ID.scottish_premiership;
  // Scottish/SPFL checked first on purpose: a bare 'championship' substring match (with no
  // further qualifier) isn't specific to England's second tier — Scotland, Wales and several
  // other countries' second divisions are also informally called "the Championship", and World/
  // European Championship qualifiers share the word too. Requiring an England-specific marker
  // keeps this from stealing those competitions' cover art.
  if (
    raw.includes('championship') &&
    !raw.includes('world') &&
    !raw.includes('european') &&
    !raw.includes('uefa') &&
    !raw.includes('fiba') &&
    !raw.includes('basketball') &&
    !raw.includes('hockey') &&
    !raw.includes('usl')
  ) {
    return BRAND_ASSET_BY_ID.efl_championship;
  }
  if (raw.includes('belgian') || raw.includes('jupiler')) return BRAND_ASSET_BY_ID.belgian_pro_league;
  if (raw.includes('primeira') || raw.includes('liga portugal')) return BRAND_ASSET_BY_ID.primeira_liga;
  if (raw.includes('super lig') || raw.includes('süper lig')) return BRAND_ASSET_BY_ID.super_lig;
  if (raw.includes('eredivisie')) return BRAND_ASSET_BY_ID.eredivisie;
  if (raw.includes('saudi pro') || raw.includes('roshn')) return BRAND_ASSET_BY_ID.saudi_pro;
  if (raw.includes('afc champions')) return BRAND_ASSET_BY_ID.afc_champions_league;
  if (raw.includes('caf champions')) return BRAND_ASSET_BY_ID.caf_champions_league;
  if (raw.includes('conference league')) return BRAND_ASSET_BY_ID.uecl;
  if (raw.includes('europa league')) return BRAND_ASSET_BY_ID.uel;
  if (raw.includes('champions league')) return BRAND_ASSET_BY_ID.ucl;
  if (raw.includes('premier league') && !/scottish|saudi|indian|egypt|kenya|ugand|ukrain|russian/i.test(raw)) {
    return BRAND_ASSET_BY_ID.pl;
  }
  if (raw.includes('libertadores')) return BRAND_ASSET_BY_ID.libertadores;
  if (raw.includes('argentina') || raw.includes('liga profesional')) return BRAND_ASSET_BY_ID.argentina_primera;
  if (raw.includes('liga mx')) return BRAND_ASSET_BY_ID.liga_mx;
  if (raw.includes('j1') || raw.includes('j.league')) return BRAND_ASSET_BY_ID.j1_league;
  if (raw.includes('chinese super') || raw === 'csl') return BRAND_ASSET_BY_ID.csl;
  if (raw.includes('indian super') || raw === 'isl') return BRAND_ASSET_BY_ID.isl;
  if (raw.includes('a-league') || raw.includes('a league')) return BRAND_ASSET_BY_ID.a_league;
  if (raw.includes('wnba')) return BRAND_ASSET_BY_ID.wnba;
  if (raw.includes('euroleague') || raw.includes('euro league')) return BRAND_ASSET_BY_ID.euroleague;
  if (raw.includes('fiba')) return BRAND_ASSET_BY_ID.fiba_world_cup;
  if (raw.includes('nbl') && !raw.includes('wnbl')) return BRAND_ASSET_BY_ID.nbl;
  if (raw.includes('nba')) return BRAND_ASSET_BY_ID.nba;
  if (raw.includes('nhl') || (sport || '').toLowerCase() === 'hockey') return BRAND_ASSET_BY_ID.nhl;
  if (raw.includes('nfl') || (sport || '').toLowerCase() === 'american_football') return BRAND_ASSET_BY_ID.nfl;
  if (raw.includes('top 14') || (sport || '').toLowerCase() === 'rugby') return BRAND_ASSET_BY_ID.top_14;

  return BRAND_ASSET_BY_ID.all;
}

export const COMPETITION_BRAND_ARTWORK = COMPETITION_BRAND_ASSETS;
export const getCompetitionBrandArtwork = getCompetitionBrandAsset;

