import { ImageSourcePropType } from 'react-native';

/**
 * BALLIVE Dedicated League & Sport Fallback Thumbnail Resolver
 *
 * Provides authentic, high-resolution background artwork for competitions and sports.
 * Specific competitions resolve strictly BEFORE broad sport fallbacks so Basketball/Hockey/Rugby/Regional PLs
 * never collapse to English Premier League, NBA, NHL, Bundesliga, or Football General artwork.
 */

export const LEAGUE_THUMBNAILS: Record<string, ImageSourcePropType> = {
  premier_league: require('../../assets/competitions/covers/premier_league.jpg'),
  laliga: require('../../assets/competitions/covers/laliga.webp'),
  laliga2: require('../../assets/competitions/covers/laliga2.jpg'),
  serie_a: require('../../assets/competitions/covers/seriea.jpg'),
  serie_b: require('../../assets/competitions/covers/serie_b.png'),
  bundesliga: require('../../assets/competitions/covers/bundesliga.jpg'),
  bundesliga2: require('../../assets/competitions/covers/bundesliga2.png'),
  champions_league: require('../../assets/competitions/covers/champions_league.webp'),
  caf_champions_league: require('../../assets/competitions/covers/caf_champions_league.jpg'),
  europa_league: require('../../assets/competitions/covers/uel.jpg'),
  conference_league: require('../../assets/competitions/covers/uecl.jpg'),
  afc_champions_league: require('../../assets/competitions/covers/afc_champions_league.jpg'),
  argentina_primera: require('../../assets/competitions/covers/argentina_primera.jpg'),
  ukrainian_premier: require('../../assets/images/thumbnails/ukrainian_premier.jpg'),
  ugandan_premier: require('../../assets/images/heroes/competitions/ugandan_premier.jpg'),
  egyptian_premier: require('../../assets/images/heroes/competitions/egyptian_premier.jpg'),
  azerbaijan_premier: require('../../assets/images/thumbnails/azerbaijan_premier.jpg'),
  israeli_premier: require('../../assets/images/thumbnails/israeli_premier.png'),
  malaysia_super_league: require('../../assets/images/thumbnails/malaysia_super_league.png'),
  k_league: require('../../assets/images/thumbnails/k_league.jpg'),
  isl: require('../../assets/competitions/covers/isl.jpg'),
  liga_mx: require('../../assets/competitions/covers/liga_mx.jpg'),
  football_general: require('../../assets/images/thumbnails/football_general.jpg'),
  ligue1: require('../../assets/competitions/covers/ligue1.webp'),
  ligue2: require('../../assets/competitions/covers/ligue2.jpg'),
  saudi_pro: require('../../assets/competitions/covers/saudi_pro.webp'),
  saudi_first_division: require('../../assets/images/heroes/competitions/saudi_first_division.jpg'),
  efl: require('../../assets/competitions/covers/efl_championship.jpg'),
  efl_league_one: require('../../assets/competitions/covers/efl_league_one.jpg'),
  primeira_liga: require('../../assets/competitions/covers/primeira_liga.jpg'),
  scottish_premiership: require('../../assets/competitions/covers/scottish_premiership.jpg'),
  belgian_pro_league: require('../../assets/competitions/covers/belgian_pro_league.jpg'),
  a_league: require('../../assets/competitions/covers/a_league.jpg'),
  libertadores: require('../../assets/competitions/covers/libertadores.webp'),
  mls: require('../../assets/competitions/covers/mls.webp'),
  eredivisie: require('../../assets/competitions/covers/eredivisie.webp'),
  super_lig: require('../../assets/competitions/covers/super_lig.jpg'),
  brasileirao: require('../../assets/competitions/covers/brasileirao.webp'),
  copa_paraguay: require('../../assets/images/heroes/competitions/copa_paraguay.jpg'),
  premier_liga: require('../../assets/images/heroes/competitions/premier_liga.jpg'),
  champions_super_league: require('../../assets/images/heroes/competitions/champions_super_league.jpg'),
  nba: require('../../assets/competitions/covers/nba.webp'),
  wnba: require('../../assets/competitions/covers/wnba.jpg'),
  nbl: require('../../assets/competitions/covers/nbl.jpg'),
  euroleague: require('../../assets/competitions/covers/euroleague.jpg'),
  fiba_world_cup: require('../../assets/competitions/covers/fiba_world_cup.jpg'),
  basketball_general: require('../../assets/images/heroes/competitions/wnba.jpg'),
  nz_basketball: require('../../assets/images/thumbnails/nz_basketball.jpg'),
  womens_rapid_league: require('../../assets/images/thumbnails/womens_rapid_league.jpg'),
  ncaaw: require('../../assets/images/thumbnails/ncaaw.jpg'),
  liga_femenina: require('../../assets/images/thumbnails/liga_femenina.jpg'),
  wnbl: require('../../assets/images/thumbnails/wnbl.jpg'),
  slovak_basketball: require('../../assets/images/thumbnails/slovak_basketball.png'),
  nhl: require('../../assets/competitions/covers/nhl.jpg'),
  nfl: require('../../assets/competitions/covers/nfl.jpg'),
  hockey: require('../../assets/images/thumbnails/hockey.jpg'),
  norway_elitehockey: require('../../assets/images/thumbnails/norway_elitehockey.jpg'),
  del: require('../../assets/images/thumbnails/del.jpg'),
  austrian_ice_hockey: require('../../assets/images/thumbnails/austrian_ice_hockey.jpg'),
  russia_mhl: require('../../assets/images/thumbnails/russia_mhl.jpg'),
  aihl: require('../../assets/images/heroes/competitions/aihl.jpg'),
  hockey_allsvenskan: require('../../assets/images/thumbnails/hockey_allsvenskan.jpg'),
  top_14: require('../../assets/competitions/covers/top_14.jpg'),
  csl: require('../../assets/competitions/covers/csl.jpg'),
  j1: require('../../assets/competitions/covers/j1_league.jpg'),
  fifa_u17: require('../../assets/images/thumbnails/fifa_u17.jpg'),
};

export type LeagueThumbnailKey = keyof typeof LEAGUE_THUMBNAILS;

const NON_ENGLISH_PREMIER_TERMS = [
  'ukrain', 'egypt', 'kenya', 'fkf', 'ugand', 'turk', 'israel', 'azerbaijan', 'misli',
  'indian', 'russian', 'russia', 'belarus', 'scottish', 'scotland', 'welsh',
  'wales', 'canadian', 'canada', 'kazakh', 'irish', 'northern irish',
  'cambodia', 'singapore', 'bahrain', 'kuwait', 'oman', 'ghana', 'nigeria',
  'tanzania', 'ethiopia', 'bosnia', 'malta', 'faroe', 'armen', 'georgia',
  'thailand', 'bangladesh', 'hong kong', 'south africa', 'premiership', 'malays',
];

function hasWordToken(haystack: string, token: string): boolean {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(haystack);
}

/**
 * Identifies the appropriate league-specific fallback background artwork key
 * based on stable competition IDs and normalized competition strings.
 */
export function getLeagueThumbnailKey(
  competition?: string | null,
  sport?: string | null
): LeagueThumbnailKey {
  const comp = (competition || '').toLowerCase().trim();
  const sp = (sport || '').toLowerCase().trim();

  // ── 0. RESCUE MIS-TAGGED FOOTBALL LEAGUES & CHECK AMERICAN FOOTBALL / RUGBY ──
  if (
    sp === 'american_football' ||
    hasWordToken(comp, 'nfl') ||
    comp.includes('national football league') ||
    comp.includes('american football')
  ) {
    return 'nfl';
  }
  if (
    comp.includes('malaysia super') ||
    comp.includes('malaysian super') ||
    comp.includes('liga super malaysia') ||
    comp.includes('malaysia_super_league') ||
    hasWordToken(comp, 'mfl')
  ) {
    return 'malaysia_super_league';
  }
  if (
    comp.includes('k league') ||
    comp.includes('k-league') ||
    comp.includes('k_league') ||
    comp.includes('kleague') ||
    comp.includes('hana 1q') ||
    comp.includes('south korea k') ||
    comp.includes('kor.1')
  ) {
    return 'k_league';
  }

  // ── 1. SPECIFIC BASKETBALL LEAGUES (Must precede LaLiga, World Cup & NBA checks!) ──
  if (comp.includes('euroleague') || comp.includes('euro league')) {
    return 'euroleague';
  }
  if (
    comp.includes('rapid league') ||
    comp.includes('rapid_league') ||
    comp.includes('tauihi')
  ) {
    return 'womens_rapid_league';
  }
  if (
    comp.includes('new zealand') ||
    comp.includes('nz nbl') ||
    comp.includes('nz_basketball') ||
    comp.includes('sals nbl')
  ) {
    return 'nz_basketball';
  }
  if (
    hasWordToken(comp, 'ncaaw') ||
    comp.includes('ncaa women') ||
    comp.includes("women's college basketball") ||
    comp.includes('womens college basketball')
  ) {
    return 'ncaaw';
  }
  if (
    comp.includes('liga femenina') ||
    comp.includes('liga_femenina') ||
    comp.includes('lf endesa')
  ) {
    return 'liga_femenina';
  }
  if (
    hasWordToken(comp, 'wnbl') ||
    comp.includes('womens national basketball league') ||
    comp.includes("women's national basketball league")
  ) {
    return 'wnbl';
  }
  if (
    hasWordToken(comp, 'wnba') ||
    comp.includes("women's national basketball association") ||
    comp.includes('womens national basketball association')
  ) {
    return 'wnba';
  }
  if (
    !comp.includes('nz nbl') &&
    !comp.includes('new zealand') &&
    !comp.includes('wnbl') &&
    (hasWordToken(comp, 'nbl') || comp.includes('nbl australia') || comp.includes('national basketball league'))
  ) {
    return 'nbl';
  }
  if (
    comp.includes('slovak') ||
    comp.includes('slovakia basketball') ||
    comp.includes('tipos sbl') ||
    comp.includes('nike sbl') ||
    comp.includes('niké sbl') ||
    comp.includes('sbl slovakia')
  ) {
    return 'slovak_basketball';
  }

  const isBasketball =
    sp === 'basketball' ||
    comp.includes('fiba') ||
    comp.includes('basketball') ||
    comp.includes('euroleague') ||
    comp.includes('euro league') ||
    comp.includes('new zealand') ||
    comp.includes('nz nbl') ||
    hasWordToken(comp, 'wnba') ||
    hasWordToken(comp, 'wnbl') ||
    hasWordToken(comp, 'ncaaw');

  if (comp.includes('fiba') || comp.includes('fiba_world_cup') || (isBasketball && (comp.includes('world cup') || comp.includes('qualif')))) {
    return 'fiba_world_cup';
  }
  if (hasWordToken(comp, 'nba') || comp.includes('national basketball association')) {
    return 'nba';
  }
  if (isBasketball) {
    return 'basketball_general';
  }

  // ── 2. SPECIFIC ICE HOCKEY LEAGUES (Must precede generic NHL / Hockey!) ──
  if (
    comp.includes('norway elite') ||
    comp.includes('norwegian elite') ||
    comp.includes('norway_elitehockey') ||
    comp.includes('elitehockey') ||
    comp.includes('elite hockey') ||
    comp.includes('fjordkraft') ||
    comp.includes('get-ligaen') ||
    (!comp.includes('euro') && hasWordToken(comp, 'ehl'))
  ) {
    return 'norway_elitehockey';
  }
  if (comp.includes('russia mhl') || comp.includes('russian mhl') || comp.includes('russia_mhl') || comp === 'mhl' || comp.includes('molodezhnaya')) {
    return 'russia_mhl';
  }
  if (comp.includes('australian ice') || comp === 'aihl') {
    return 'aihl';
  }
  if (
    comp === 'del' ||
    comp.includes('germany del') ||
    comp.includes('german del') ||
    comp.includes('penny del') ||
    comp.includes('deutsche eishockey')
  ) {
    return 'del';
  }
  if (
    comp.includes('ice hockey league') ||
    comp.includes('icehl') ||
    comp.includes('win2day') ||
    comp.includes('austria ice') ||
    comp.includes('austrian ice') ||
    comp.includes('austrian_ice_hockey')
  ) {
    return 'austrian_ice_hockey';
  }
  if (
    comp.includes('hockeyallsvenskan') ||
    comp.includes('hockey allsvenskan') ||
    comp.includes('hockey_allsvenskan') ||
    ((sp === 'hockey' || sp === 'ice_hockey') && comp.includes('allsvenskan'))
  ) {
    return 'hockey_allsvenskan';
  }
  if (hasWordToken(comp, 'nhl') || comp.includes('stanley cup') || comp.includes('national hockey league')) {
    return 'nhl';
  }
  if (sp === 'hockey' || sp === 'ice_hockey' || comp.includes('hockey') || comp.includes('khl') || comp.includes('shl')) {
    return 'hockey';
  }

  // ── 3. RUGBY UNION COMPETITIONS ──
  if (
    sp === 'rugby' ||
    comp.includes('top 14') ||
    comp.includes('top14') ||
    comp.includes('top_14') ||
    comp.includes('rugby') ||
    comp.includes('six nations') ||
    comp.includes('super rugby') ||
    comp.includes('svns')
  ) {
    return 'top_14';
  }

  // ── 4. SPECIFIC FOOTBALL COMPETITIONS ──
  if (comp.includes('u-17') || comp.includes('u17') || comp.includes('under-17') || comp.includes('under 17') || comp.includes('fifa_u17')) {
    return 'fifa_u17';
  }

  // CAF Champions League / Confederation Cup (strictly before UEFA Champions League)
  if (
    comp.includes('caf champions') ||
    comp.includes('caf confederation') ||
    comp.includes('caf_champions') ||
    comp.includes('african champions') ||
    comp.includes('totalenergies caf') ||
    hasWordToken(comp, 'caf cl')
  ) {
    return 'caf_champions_league';
  }

  // AFC Champions League (strictly before UEFA Champions League)
  if (
    comp.includes('afc champions') ||
    comp.includes('afc_champions') ||
    comp.includes('acl elite') ||
    comp.includes('asian champions') ||
    comp.includes('afc cup') ||
    comp.includes('afc.champions')
  ) {
    return 'afc_champions_league';
  }

  // Regional / National Premier & Super Leagues (Checked strictly BEFORE English PL!)
  if (comp.includes('azerbaijan') || comp.includes('misli premyer') || comp.includes('aze.1') || comp.includes('azerbaijan_premier')) {
    return 'azerbaijan_premier';
  }
  if (comp.includes('israel') || comp.includes('ligat ha') || comp.includes('isr.1') || comp.includes('israeli_premier')) {
    return 'israeli_premier';
  }
  if (comp.includes('indian super') || comp.includes('india super') || comp.includes('ind.1') || comp.includes('hero isl') || hasWordToken(comp, 'isl')) {
    return 'isl';
  }
  if (comp.includes('ukrain') || comp.includes('ukr.1') || comp === 'upl' || comp.includes('ukrainian_premier')) {
    return 'ukrainian_premier';
  }
  if (comp.includes('ugand') || comp.includes('uga.1') || comp.includes('ugandan_premier')) {
    return 'ugandan_premier';
  }
  if (comp.includes('egypt') || comp.includes('egy.1') || comp.includes('egyptian_premier')) {
    return 'egyptian_premier';
  }
  if (comp.includes('turk') || comp.includes('super lig') || comp.includes('süper lig') || comp.includes('tur.1') || comp.includes('super_lig')) {
    return 'super_lig';
  }
  if (comp.includes('russian premier') || comp.includes('rus.1') || comp === 'premier liga' || comp.includes('premier_liga')) {
    return 'premier_liga';
  }
  if (comp.includes('paraguay') || comp.includes('par.1') || comp.includes('copa_paraguay')) {
    return 'copa_paraguay';
  }
  if (comp.includes('eredivisie') || comp.includes('ned.1')) {
    return 'eredivisie';
  }
  if (comp.includes('brasileir') || comp.includes('bra.1')) {
    return 'brasileirao';
  }
  if (comp.includes('champions super') || comp.includes('champions_super_league')) {
    return 'champions_super_league';
  }

  // Argentina Football League (checked BEFORE LaLiga)
  if (
    comp.includes('argentin') ||
    comp.includes('liga profesional') ||
    comp.includes('primera división argentina') ||
    comp.includes('primera division argentina') ||
    comp.includes('arg.1') ||
    comp === 'lpf'
  ) {
    return 'argentina_primera';
  }

  // Liga MX
  if (comp.includes('liga mx') || comp.includes('bbva mx') || comp.includes('mex.1') || comp.includes('liga_mx')) {
    return 'liga_mx';
  }

  // J1 League
  if (
    comp.includes('j1') ||
    comp.includes('j-league') ||
    comp.includes('j.league') ||
    comp.includes('j league') ||
    comp.includes('meiji yasuda') ||
    comp.includes('jpn.1')
  ) {
    return 'j1';
  }

  // Chinese Super League
  if (hasWordToken(comp, 'csl') || comp.includes('chinese super') || comp.includes('china super') || comp.includes('chn.1')) {
    return 'csl';
  }

  // Saudi First Division strictly separate from Saudi Pro League
  if (
    comp.includes('first division') ||
    comp.includes('yelo') ||
    comp.includes('ksa.2') ||
    comp.includes('saudi 1st') ||
    comp.includes('saudi_first')
  ) {
    return 'saudi_first_division';
  }
  if (
    comp.includes('saudi pro') ||
    comp.includes('saudi_pro') ||
    comp.includes('ksa.1') ||
    comp.includes('roshn') ||
    hasWordToken(comp, 'spl') ||
    (comp.includes('saudi') && !comp.includes('king'))
  ) {
    return 'saudi_pro';
  }

  // UEFA Competitions
  if (comp.includes('conference') || comp.includes('uecl') || comp.includes('europa.conf') || comp.includes('europa conference')) {
    return 'conference_league';
  }
  const isNonUefa =
    comp.includes('afc') ||
    comp.includes('asian') ||
    comp.includes('arab') ||
    comp.includes('gulf') ||
    comp.includes('caf') ||
    comp.includes('concacaf') ||
    comp.includes('ehf') ||
    comp.includes('cev') ||
    comp.includes('handball') ||
    comp.includes('volley') ||
    comp.includes('champions super');
  if (
    !isNonUefa &&
    (comp.includes('champions league') || comp === 'champions_league' || comp.includes('ucl') || comp.includes('uefa.champions') || comp === 'champions')
  ) {
    return 'champions_league';
  }
  if (comp.includes('europa league') || comp === 'europa_league' || comp.includes('uel') || comp.includes('uefa.europa') || comp === 'europa') {
    return 'europa_league';
  }

  // Second divisions & regional leagues covered by downloaded official assets
  if (comp.includes('libertadores') || comp.includes('conmebol.libertadores')) {
    return 'libertadores';
  }
  if (comp.includes('primeira liga') || comp.includes('liga portugal') || comp.includes('por.1')) {
    return 'primeira_liga';
  }
  if (comp.includes('scottish') || comp.includes('spfl') || comp.includes('sco.1')) {
    return 'scottish_premiership';
  }
  if (comp.includes('belgian pro') || comp.includes('jupiler') || comp.includes('bel.1')) {
    return 'belgian_pro_league';
  }
  if (comp.includes('a-league') || comp.includes('a league') || comp.includes('aus.1')) {
    return 'a_league';
  }
  if (comp.includes('laliga 2') || comp.includes('la liga 2') || comp.includes('laliga2') || comp.includes('hypermotion') || comp.includes('segunda') || comp.includes('esp.2')) {
    return 'laliga2';
  }
  if (comp.includes('serie b') || comp.includes('serie_b') || comp.includes('ita.2')) {
    return 'serie_b';
  }
  if (comp.includes('2. bundesliga') || comp.includes('2 bundesliga') || comp.includes('bundesliga 2') || comp.includes('bundesliga2') || comp.includes('zweite') || comp.includes('ger.2')) {
    return 'bundesliga2';
  }
  if (comp.includes('ligue 2') || comp.includes('ligue2') || comp.includes('fra.2')) {
    return 'ligue2';
  }
  if (comp.includes('league one') || comp.includes('efl_league_one') || comp.includes('eng.3')) {
    return 'efl_league_one';
  }

  // English Premier League (Strictly guarded against non-English PLs)
  const hasForeignPremierMarker = NON_ENGLISH_PREMIER_TERMS.some(term => comp.includes(term));
  if (
    !hasForeignPremierMarker &&
    (comp === 'premier league' ||
      comp.includes('english premier') ||
      comp.includes('epl') ||
      comp.includes('eng.1') ||
      comp === 'premier-league' ||
      comp === 'premier_league' ||
      comp === 'pl')
  ) {
    return 'premier_league';
  }

  // Serie A (Italy — strictly exclude Serie B and Brasileirao)
  if (
    (comp === 'seriea' || comp === 'serie_a' || comp.includes('serie a') || comp.includes('ita.1')) &&
    !comp.includes('serie b') &&
    !comp.includes('ita.2') &&
    !comp.includes('brasileir')
  ) {
    return 'serie_a';
  }

  // LaLiga (Spain Tier 1 — strictly exclude LaLiga 2 / Hypermotion / Segunda)
  if (
    (comp.includes('laliga') ||
      comp.includes('la liga') ||
      comp.includes('esp.1') ||
      comp.includes('spain - la liga') ||
      (comp.includes('primera division') && !comp.includes('argentin') && !comp.includes('paraguay'))) &&
    !comp.includes('laliga 2') &&
    !comp.includes('la liga 2') &&
    !comp.includes('laliga2') &&
    !comp.includes('hypermotion') &&
    !comp.includes('segunda') &&
    !comp.includes('esp.2') &&
    !comp.includes('femenina')
  ) {
    return 'laliga';
  }

  // German Bundesliga (Tier 1 — strictly exclude 2. Bundesliga and Austrian Bundesliga)
  if (
    (comp.includes('bundesliga') || comp.includes('ger.1') || comp.includes('german bundesliga')) &&
    !comp.includes('2. bundesliga') &&
    !comp.includes('2 bundesliga') &&
    !comp.includes('bundesliga 2') &&
    !comp.includes('bundesliga2') &&
    !comp.includes('zweite') &&
    !comp.includes('ger.2') &&
    !comp.includes('austri') &&
    !comp.includes('aut.1')
  ) {
    return 'bundesliga';
  }

  // Ligue 1 (France Tier 1 — strictly exclude Ligue 2)
  if (
    (comp.includes('ligue 1') || comp.includes('ligue1') || comp.includes('fra.1') || comp.includes('french ligue 1')) &&
    !comp.includes('ligue 2') &&
    !comp.includes('ligue2') &&
    !comp.includes('fra.2')
  ) {
    return 'ligue1';
  }

  // EFL Championship (Tier 2 — strictly exclude League One/Two)
  if (
    (comp.includes('championship') || comp.includes('efl championship') || comp.includes('eng.2')) &&
    !comp.includes('league one') &&
    !comp.includes('league two')
  ) {
    return 'efl';
  }

  // MLS
  if (comp.includes('mls') || comp.includes('major league soccer') || comp.includes('usa.1')) {
    return 'mls';
  }

  // ── 5. GENERAL FOOTBALL FALLBACK ──
  return 'football_general';
}

/**
 * Returns the resolved ImageSourcePropType for the given competition/sport fallback background.
 */
export function resolveThumbnailBackground(
  competition?: string | null,
  sport?: string | null
): ImageSourcePropType {
  const key = getLeagueThumbnailKey(competition, sport);
  return LEAGUE_THUMBNAILS[key] || LEAGUE_THUMBNAILS.football_general;
}

export default resolveThumbnailBackground;
