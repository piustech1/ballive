import { ImageSourcePropType } from 'react-native';

/**
 * REGISTRY A — MATCH FALLBACK ARTWORK (`~/Desktop/Thumb/` collection)
 *
 * Strictly restricted to original league-specific and sport-specific match fallback thumbnails
 * bundled under `assets/images/thumbnails/` (and non-brand stadium/arena fallbacks under
 * `assets/images/heroes/competitions/`).
 *
 * ARCHITECTURAL BOUNDARY:
 * - Used ONLY when genuine unique match-specific artwork is unavailable or fails to load.
 * - NEVER import or reference `assets/competitions/covers/` (official League Assets) here.
 * - Home categories & competition headers belong strictly to Registry B (`competitionAssets.ts`).
 */
export const matchFallbackArtwork = {
  // ── ROOT THUMB COLLECTION (`assets/images/thumbnails/`) ──
  premier_league: require('../../assets/images/thumbnails/premier_league_16x9_logo.png'),
  laliga: require('../../assets/images/thumbnails/laliga_ea_sports_16x9.png'),
  serie_a: require('../../assets/images/thumbnails/serie_a_16x9.png'),
  bundesliga: require('../../assets/images/thumbnails/bundesliga_translucent_16x9.png'),
  ligue1: require('../../assets/images/thumbnails/ligue_1_16x9.png'),
  champions_league: require('../../assets/images/thumbnails/uefa_champions_league_16x9.png'),
  caf_champions_league: require('../../assets/images/thumbnails/caf_champions_league.jpg'),
  europa_league: require('../../assets/images/thumbnails/uefa_europa_league_16x9.png'),
  conference_league: require('../../assets/images/thumbnails/uefa_conference_league_wave_16x9.png'),
  afc_champions_league: require('../../assets/images/thumbnails/afc_champions_league.jpg'),
  argentina_primera: require('../../assets/images/thumbnails/argentina_primera_v2.jpg'),
  ukrainian_premier: require('../../assets/images/thumbnails/ukrainian_premier.jpg'),
  azerbaijan_premier: require('../../assets/images/thumbnails/azerbaijan_premier.jpg'),
  israeli_premier: require('../../assets/images/thumbnails/israeli_premier.png'),
  malaysia_super_league: require('../../assets/images/thumbnails/malaysia_super_league.png'),
  k_league: require('../../assets/images/thumbnails/k_league.jpg'),
  isl: require('../../assets/images/thumbnails/isl.jpg'),
  liga_mx: require('../../assets/images/thumbnails/liga_mx.jpg'),
  football_general: require('../../assets/images/thumbnails/universal_ballive_v2.jpg'),
  saudi_pro: require('../../assets/images/thumbnails/saudi_pro.webp'),
  efl: require('../../assets/images/thumbnails/efl_championship_16x9.png'),
  efl_championship: require('../../assets/images/thumbnails/efl_championship_16x9.png'),
  efl_league_one: require('../../assets/images/thumbnails/efl_league_one_v2.jpg'),
  efl_league_two: require('../../assets/images/thumbnails/efl.png'),
  carabao_cup: require('../../assets/images/thumbnails/carabao_cup_v2.jpg'),
  copa_del_rey: require('../../assets/images/thumbnails/copa_del_rey_v2.jpg'),
  chl: require('../../assets/images/thumbnails/chl_v2.jpg'),
  thai_league_1: require('../../assets/images/thumbnails/thai_league_1_v2.jpg'),
  south_african_league: require('../../assets/images/thumbnails/south_african_league_v2.jpg'),
  scottish_premiership: require('../../assets/images/thumbnails/scottish_premiership.jpg'),
  mls: require('../../assets/images/thumbnails/mls.jpg'),
  eredivisie: require('../../assets/images/thumbnails/eredivisie_16x9.png'),
  super_lig: require('../../assets/images/thumbnails/turkish_super_lig_16x9.png'),
  brasileirao: require('../../assets/images/thumbnails/brasileirao.jpg'),
  nba: require('../../assets/images/thumbnails/nba_16x9.png'),
  euroleague: require('../../assets/images/thumbnails/euroleague_16x9.png'),
  fiba_world_cup: require('../../assets/images/thumbnails/fiba_world_cup.jpg'),
  nz_basketball: require('../../assets/images/thumbnails/nz_basketball.jpg'),
  womens_rapid_league: require('../../assets/images/thumbnails/womens_rapid_league.jpg'),
  ncaaw: require('../../assets/images/thumbnails/ncaaw.jpg'),
  liga_femenina: require('../../assets/images/thumbnails/liga_femenina.jpg'),
  wnbl: require('../../assets/images/thumbnails/wnbl.jpg'),
  slovak_basketball: require('../../assets/images/thumbnails/slovak_basketball.png'),
  hockey: require('../../assets/images/thumbnails/hockey.jpg'),
  norway_elitehockey: require('../../assets/images/thumbnails/norway_elitehockey.jpg'),
  del: require('../../assets/images/thumbnails/del.jpg'),
  austrian_ice_hockey: require('../../assets/images/thumbnails/austrian_ice_hockey.jpg'),
  russia_mhl: require('../../assets/images/thumbnails/russia_mhl.jpg'),
  hockey_allsvenskan: require('../../assets/images/thumbnails/hockey_allsvenskan.jpg'),
  top_14: require('../../assets/images/thumbnails/top_14_rugby_16x9.png'),
  csl: require('../../assets/images/thumbnails/csl_v2.jpg'),
  j1: require('../../assets/images/thumbnails/j1_v2.jpg'),
  fifa_u17: require('../../assets/images/thumbnails/fifa_u17.jpg'),

  // ── ORIGINAL REGIONAL / STADIUM MATCH FALLBACKS (`assets/images/heroes/competitions/`) ──
  ugandan_premier: require('../../assets/images/heroes/competitions/ugandan_premier.jpg'),
  egyptian_premier: require('../../assets/images/heroes/competitions/egyptian_premier.jpg'),
  saudi_first_division: require('../../assets/images/heroes/competitions/saudi_first_division.jpg'),
  copa_paraguay: require('../../assets/images/heroes/competitions/copa_paraguay.jpg'),
  premier_liga: require('../../assets/images/heroes/competitions/premier_liga.jpg'),
  champions_super_league: require('../../assets/images/heroes/competitions/champions_super_league.jpg'),
  aihl: require('../../assets/images/heroes/competitions/aihl.jpg'),
  laliga2: require('../../assets/images/heroes/competitions/laliga2.jpg'),
  serie_b: require('../../assets/images/thumbnails/serie_b_v2.jpg'),
  bundesliga2: require('../../assets/images/thumbnails/bundesliga2_v2.jpg'),
  ligue2: require('../../assets/images/thumbnails/ligue2_v2.jpg'),
  primeira_liga: require('../../assets/images/thumbnails/liga_portugal_betclic_open_16x9.png'),
  belgian_pro_league: require('../../assets/images/heroes/competitions/belgian_pro_league.jpg'),
  a_league: require('../../assets/images/heroes/competitions/a_league.jpg'),
  libertadores: require('../../assets/images/heroes/competitions/libertadores.jpg'),
  wnba: require('../../assets/images/thumbnails/wnba_16x9.png'),
  nbl: require('../../assets/images/thumbnails/nbl_finals_translucent_16x9.png'),
  nhl: require('../../assets/images/thumbnails/nhl_translucent_16x9.png'),
  nfl: require('../../assets/images/heroes/competitions/nfl.jpg'),
  basketball_general: require('../../assets/images/thumbnails/wnba_16x9.png'),
} satisfies Record<string, ImageSourcePropType>;

export type MatchFallbackKey = keyof typeof matchFallbackArtwork;
export const MATCH_FALLBACK_ARTWORK = matchFallbackArtwork;
