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
  premier_league: require('../../assets/images/thumbnails/premier_league.jpg'),
  laliga: require('../../assets/images/thumbnails/laliga.png'),
  serie_a: require('../../assets/images/thumbnails/serie_a.png'),
  bundesliga: require('../../assets/images/thumbnails/bundesliga.png'),
  ligue1: require('../../assets/images/thumbnails/ligue1.jpg'),
  champions_league: require('../../assets/images/thumbnails/champions_league.jpg'),
  caf_champions_league: require('../../assets/images/thumbnails/caf_champions_league.jpg'),
  europa_league: require('../../assets/images/thumbnails/europa_league.jpg'),
  conference_league: require('../../assets/images/thumbnails/conference_league.jpg'),
  afc_champions_league: require('../../assets/images/thumbnails/afc_champions_league.jpg'),
  argentina_primera: require('../../assets/images/thumbnails/argentina_primera.jpg'),
  ukrainian_premier: require('../../assets/images/thumbnails/ukrainian_premier.jpg'),
  azerbaijan_premier: require('../../assets/images/thumbnails/azerbaijan_premier.jpg'),
  israeli_premier: require('../../assets/images/thumbnails/israeli_premier.png'),
  malaysia_super_league: require('../../assets/images/thumbnails/malaysia_super_league.png'),
  k_league: require('../../assets/images/thumbnails/k_league.jpg'),
  isl: require('../../assets/images/thumbnails/isl.jpg'),
  liga_mx: require('../../assets/images/thumbnails/liga_mx.jpg'),
  football_general: require('../../assets/images/thumbnails/football_general.jpg'),
  saudi_pro: require('../../assets/images/thumbnails/saudi_pro.webp'),
  efl: require('../../assets/images/thumbnails/efl.png'),
  efl_championship: require('../../assets/images/thumbnails/efl.png'),
  efl_league_one: require('../../assets/images/thumbnails/efl_league_one.jpg'),
  efl_league_two: require('../../assets/images/thumbnails/efl.png'),
  carabao_cup: require('../../assets/images/thumbnails/carabao_cup.jpg'),
  copa_del_rey: require('../../assets/images/thumbnails/copa_del_rey.jpg'),
  chl: require('../../assets/images/thumbnails/chl.jpg'),
  thai_league_1: require('../../assets/images/thumbnails/thai_league_1.jpg'),
  south_african_league: require('../../assets/images/thumbnails/south_african_league.jpg'),
  scottish_premiership: require('../../assets/images/thumbnails/scottish_premiership.jpg'),
  mls: require('../../assets/images/thumbnails/mls.jpg'),
  eredivisie: require('../../assets/images/thumbnails/eredivisie.jpg'),
  super_lig: require('../../assets/images/thumbnails/super_lig.jpg'),
  brasileirao: require('../../assets/images/thumbnails/brasileirao.jpg'),
  nba: require('../../assets/images/thumbnails/nba.webp'),
  euroleague: require('../../assets/images/thumbnails/euroleague.jpg'),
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
  top_14: require('../../assets/images/thumbnails/top_14.webp'),
  csl: require('../../assets/images/thumbnails/csl.jpg'),
  j1: require('../../assets/images/thumbnails/j1.jpg'),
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
  serie_b: require('../../assets/images/heroes/competitions/serie_b.jpg'),
  bundesliga2: require('../../assets/images/heroes/competitions/bundesliga2.jpg'),
  ligue2: require('../../assets/images/heroes/competitions/ligue2.jpg'),
  primeira_liga: require('../../assets/images/heroes/competitions/primeira_liga.jpg'),
  belgian_pro_league: require('../../assets/images/heroes/competitions/belgian_pro_league.jpg'),
  a_league: require('../../assets/images/heroes/competitions/a_league.jpg'),
  libertadores: require('../../assets/images/heroes/competitions/libertadores.jpg'),
  wnba: require('../../assets/images/heroes/competitions/wnba.jpg'),
  nbl: require('../../assets/images/heroes/competitions/nbl.jpg'),
  nhl: require('../../assets/images/heroes/competitions/nhl.jpg'),
  nfl: require('../../assets/images/heroes/competitions/nfl.jpg'),
  basketball_general: require('../../assets/images/heroes/competitions/wnba.jpg'),
} satisfies Record<string, ImageSourcePropType>;

export type MatchFallbackKey = keyof typeof matchFallbackArtwork;
export const MATCH_FALLBACK_ARTWORK = matchFallbackArtwork;
