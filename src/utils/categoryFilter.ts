import { competitionResolverService } from '../services/competitionResolverService';
import { getCanonicalSport } from './sportClassifier';

const NON_ENGLISH_PL_PATTERN =
  /ugand|egypt|keny|fkf|ukrain|turk|russ|israel|azerbaij|misli|saudi|roshn|south africa|ghana|nigeri|rwanda|tanzan|ethiop|malawi|zamb|zimbab|singap|malays|hong kong|thailand|taiwan|canada|armen|kazakh|belarus|bosni|bulgar|crimea|malta|northern ireland|wales|ind\.?1|indian|scottish|premiership/i;

export interface CategoryHeaderMeta {
  title: string;
  sport?: string;
}

const KNOWN_CATEGORY_META: Record<string, CategoryHeaderMeta> = {
  all: { title: 'All Sports' },
  football: { title: 'Football', sport: 'soccer' },
  soccer: { title: 'Football', sport: 'soccer' },
  pl: { title: 'Premier League', sport: 'soccer' },
  ucl: { title: 'UEFA Champions League', sport: 'soccer' },
  uel: { title: 'UEFA Europa League', sport: 'soccer' },
  uecl: { title: 'UEFA Conference League', sport: 'soccer' },
  laliga: { title: 'LaLiga', sport: 'soccer' },
  laliga2: { title: 'LaLiga Hypermotion', sport: 'soccer' },
  seriea: { title: 'Serie A', sport: 'soccer' },
  serie_b: { title: 'Serie B', sport: 'soccer' },
  bundesliga: { title: 'Bundesliga', sport: 'soccer' },
  bundesliga2: { title: '2. Bundesliga', sport: 'soccer' },
  austrian_bundesliga: { title: 'Austrian Bundesliga', sport: 'soccer' },
  ligue1: { title: 'Ligue 1', sport: 'soccer' },
  ligue2: { title: 'Ligue 2', sport: 'soccer' },
  carabao_cup: { title: 'Carabao Cup', sport: 'soccer' },
  efl_championship: { title: 'EFL Championship', sport: 'soccer' },
  efl_league_one: { title: 'EFL League One', sport: 'soccer' },
  efl_league_two: { title: 'EFL League Two', sport: 'soccer' },
  eredivisie: { title: 'Eredivisie', sport: 'soccer' },
  primeira_liga: { title: 'Primeira Liga', sport: 'soccer' },
  super_lig: { title: 'Turkish Süper Lig', sport: 'soccer' },
  scottish_premiership: { title: 'Scottish Premiership', sport: 'soccer' },
  belgian_pro_league: { title: 'Belgian Pro League', sport: 'soccer' },
  saudi_pro: { title: 'Saudi Pro League', sport: 'soccer' },
  mls: { title: 'MLS', sport: 'soccer' },
  brasileirao: { title: 'Brasileirão Série A', sport: 'soccer' },
  argentina_primera: { title: 'Argentina LPF', sport: 'soccer' },
  liga_mx: { title: 'Liga MX', sport: 'soccer' },
  j1_league: { title: 'J1 League', sport: 'soccer' },
  csl: { title: 'Chinese Super League', sport: 'soccer' },
  isl: { title: 'Indian Super League', sport: 'soccer' },
  a_league: { title: 'A-League Men', sport: 'soccer' },
  afc_champions_league: { title: 'AFC Champions League Elite', sport: 'soccer' },
  caf_champions_league: { title: 'CAF Champions League', sport: 'soccer' },
  libertadores: { title: 'CONMEBOL Libertadores', sport: 'soccer' },
  nfl: { title: 'NFL Football', sport: 'american_football' },
  american_football: { title: 'NFL Football', sport: 'american_football' },
  nba: { title: 'NBA Basketball', sport: 'basketball' },
  euroleague: { title: 'EuroLeague Basketball', sport: 'basketball' },
  fiba_world_cup: { title: 'FIBA World Cup', sport: 'basketball' },
  wnba: { title: 'WNBA Basketball', sport: 'basketball' },
  nbl: { title: 'NBL Australia', sport: 'basketball' },
  basketball: { title: 'Basketball', sport: 'basketball' },
  nhl: { title: 'NHL Hockey', sport: 'hockey' },
  hockey: { title: 'Ice Hockey', sport: 'hockey' },
  top_14: { title: 'Top 14 Rugby', sport: 'rugby' },
};

export function getCategoryHeaderMeta(categoryId?: string | null, explicitTitle?: string): CategoryHeaderMeta {
  const id = (categoryId || 'all').toLowerCase().trim();
  if (KNOWN_CATEGORY_META[id]) {
    return {
      title: explicitTitle || KNOWN_CATEGORY_META[id].title,
      sport: KNOWN_CATEGORY_META[id].sport,
    };
  }

  const resolved = competitionResolverService.getCompetitionById(id);
  if (resolved) {
    return {
      title: explicitTitle || resolved.name,
      sport: resolved.sport,
    };
  }

  return {
    title: explicitTitle || 'Matches',
  };
}

function normalizeFilterId(categoryId: string): string {
  const c = categoryId.toLowerCase().trim().replace(/^(comp-|league-)/, '');
  const map: Record<string, string> = {
    epl: 'pl',
    premier_league: 'pl',
    'premier-league': 'pl',
    'eng.1': 'pl',
    champions_league: 'ucl',
    'champions-league': 'ucl',
    'uefa.champions': 'ucl',
    europa_league: 'uel',
    'europa-league': 'uel',
    'uefa.europa': 'uel',
    conference_league: 'uecl',
    'conference-league': 'uecl',
    'uefa.europa.conf': 'uecl',
    la_liga: 'laliga',
    'la-liga': 'laliga',
    'esp.1': 'laliga',
    'esp.2': 'laliga2',
    'laliga-2': 'laliga2',
    serie_a: 'seriea',
    'serie-a': 'seriea',
    'ita.1': 'seriea',
    'serie-b': 'serie_b',
    'ita.2': 'serie_b',
    'ger.1': 'bundesliga',
    'ger.2': 'bundesliga2',
    '2-bundesliga': 'bundesliga2',
    'aut.1': 'austrian_bundesliga',
    'austrian-bundesliga': 'austrian_bundesliga',
    ligue_1: 'ligue1',
    'ligue-1': 'ligue1',
    'fra.1': 'ligue1',
    'fra.2': 'ligue2',
    'ligue-2': 'ligue2',
    'carabao-cup': 'carabao_cup',
    'efl-cup': 'carabao_cup',
    championship: 'efl_championship',
    'efl-championship': 'efl_championship',
    'eng.2': 'efl_championship',
    'eng.3': 'efl_league_one',
    'efl-league-one': 'efl_league_one',
    'eng.4': 'efl_league_two',
    'efl-league-two': 'efl_league_two',
    'ned.1': 'eredivisie',
    'por.1': 'primeira_liga',
    'primeira-liga': 'primeira_liga',
    'tur.1': 'super_lig',
    'super-lig': 'super_lig',
    'sco.1': 'scottish_premiership',
    'scottish-premiership': 'scottish_premiership',
    'bel.1': 'belgian_pro_league',
    'belgian-pro-league': 'belgian_pro_league',
    'ksa.1': 'saudi_pro',
    'saudi-pro': 'saudi_pro',
    'usa.1': 'mls',
    'bra.1': 'brasileirao',
    'arg.1': 'argentina_primera',
    'mex.1': 'liga_mx',
    j1: 'j1_league',
    'jpn.1': 'j1_league',
    'chn.1': 'csl',
    'ind.1': 'isl',
    'aus.1': 'a_league',
    'a-league': 'a_league',
    'afc.champions': 'afc_champions_league',
    'caf.champions': 'caf_champions_league',
    'conmebol.libertadores': 'libertadores',
    fiba: 'fiba_world_cup',
    saudi_first: 'saudi_first_division',
  };
  return map[c] || c;
}

/**
 * Matches any fixture (LiveMatch or DiscoverMatchup) strictly against a selected Homepage category or competition ID.
 */
export function matchesCategoryFilter(
  match: {
    id?: string;
    sport?: string;
    competition?: string;
    title?: string;
    homeTeam?: any;
    awayTeam?: any;
  },
  categoryId?: string | null
): boolean {
  if (!categoryId || categoryId.toLowerCase() === 'all') {
    return true;
  }

  const cat = normalizeFilterId(categoryId);
  const canonical = getCanonicalSport(match.sport, match.competition, match.title);
  const compLower = (match.competition || '').toLowerCase().trim();
  const idLower = (match.id || '').toLowerCase();

  // Broad sport-only filters (used when explicitly filtering by sport type)
  if (cat === 'football' || cat === 'soccer') {
    return canonical === 'soccer';
  }
  if (cat === 'basketball') {
    return canonical === 'basketball';
  }
  if (cat === 'hockey') {
    return canonical === 'hockey';
  }
  if (cat === 'nfl' || cat === 'american_football') {
    return (
      canonical === 'american_football' &&
      !compLower.includes('ncaa') &&
      !compLower.includes('college')
    );
  }

  // Resolve canonical competition identity first
  const homeName = typeof match.homeTeam === 'string' ? match.homeTeam : match.homeTeam?.name || '';
  const awayName = typeof match.awayTeam === 'string' ? match.awayTeam : match.awayTeam?.name || '';
  const matchComp = competitionResolverService.resolveCompetition({
    rawId: match.id,
    competition: match.competition,
    rawName: match.title,
    homeTeam: homeName,
    awayTeam: awayName,
    sport: match.sport,
  });

  switch (cat) {
    case 'pl':
      return (
        !NON_ENGLISH_PL_PATTERN.test(compLower) &&
        !idLower.includes('ksa.1') &&
        !idLower.includes('sco.1') &&
        (matchComp.id === 'premier_league' ||
          compLower === 'premier league' ||
          compLower === 'english premier league' ||
          compLower === 'epl' ||
          compLower === 'eng.1')
      );

    case 'ucl': {
      const isOtherChampions =
        compLower.includes('afc') ||
        compLower.includes('caf') ||
        compLower.includes('asian') ||
        compLower.includes('african') ||
        compLower.includes('arab') ||
        compLower.includes('concacaf') ||
        compLower.includes('champions super');
      return (
        !isOtherChampions &&
        (matchComp.id === 'champions_league' ||
          compLower.includes('uefa champions') ||
          compLower === 'champions league' ||
          compLower === 'ucl' ||
          idLower.includes('uefa.champions'))
      );
    }

    case 'uel':
      return (
        matchComp.id === 'europa_league' ||
        compLower.includes('europa league') ||
        compLower === 'uel' ||
        idLower.includes('uefa.europa-') ||
        (idLower.includes('uefa.europa') && !idLower.includes('uefa.europa.conf'))
      );

    case 'uecl':
      return (
        matchComp.id === 'conference_league' ||
        compLower.includes('conference league') ||
        compLower === 'uecl' ||
        idLower.includes('uefa.europa.conf')
      );

    case 'laliga':
      return (
        canonical === 'soccer' &&
        !compLower.includes('laliga 2') &&
        !compLower.includes('la liga 2') &&
        !compLower.includes('hypermotion') &&
        !compLower.includes('segunda') &&
        !compLower.includes('femenina') &&
        !idLower.includes('esp.2') &&
        (matchComp.id === 'la_liga' ||
          compLower.includes('laliga') ||
          compLower.includes('la liga') ||
          compLower === 'primera division' ||
          idLower.includes('esp.1'))
      );

    case 'laliga2':
      return (
        matchComp.id === 'laliga2' ||
        compLower.includes('laliga 2') ||
        compLower.includes('la liga 2') ||
        compLower.includes('hypermotion') ||
        compLower.includes('segunda') ||
        idLower.includes('esp.2')
      );

    case 'seriea':
      return (
        canonical === 'soccer' &&
        !compLower.includes('serie b') &&
        !compLower.includes('brasileir') &&
        !idLower.includes('ita.2') &&
        (matchComp.id === 'serie_a' || compLower === 'serie a' || compLower.includes('serie a ') || idLower.includes('ita.1'))
      );

    case 'serie_b':
      return (
        matchComp.id === 'serie_b' ||
        compLower.includes('serie b') ||
        idLower.includes('ita.2')
      );

    case 'bundesliga':
      return (
        canonical === 'soccer' &&
        !compLower.includes('2. bundesliga') &&
        !compLower.includes('2 bundesliga') &&
        !compLower.includes('bundesliga 2') &&
        !compLower.includes('zweite') &&
        !compLower.includes('austri') &&
        !compLower.includes('frauen') &&
        !idLower.includes('ger.2') &&
        !idLower.includes('aut.1') &&
        (matchComp.id === 'bundesliga' ||
          compLower === 'bundesliga' ||
          compLower === 'german bundesliga' ||
          idLower.includes('ger.1'))
      );

    case 'bundesliga2':
      return (
        matchComp.id === 'bundesliga2' ||
        compLower.includes('2. bundesliga') ||
        compLower.includes('2 bundesliga') ||
        compLower.includes('bundesliga 2') ||
        compLower.includes('zweite bundesliga') ||
        idLower.includes('ger.2')
      );

    case 'austrian_bundesliga':
      return (
        matchComp.id === 'austrian_bundesliga' ||
        compLower.includes('austrian bundesliga') ||
        compLower.includes('austria bundesliga') ||
        compLower.includes('admiral bundesliga') ||
        idLower.includes('aut.1')
      );

    case 'ligue1':
      return (
        canonical === 'soccer' &&
        !compLower.includes('ligue 2') &&
        !idLower.includes('fra.2') &&
        (matchComp.id === 'ligue_1' ||
          compLower === 'ligue 1' ||
          compLower.includes('ligue 1 ') ||
          compLower.includes('french ligue 1') ||
          idLower.includes('fra.1'))
      );

    case 'ligue2':
      return (
        matchComp.id === 'ligue2' ||
        compLower.includes('ligue 2') ||
        idLower.includes('fra.2')
      );

    case 'carabao_cup':
      return (
        canonical === 'soccer' &&
        (matchComp.id === 'carabao_cup' ||
          compLower.includes('carabao cup') ||
          compLower.includes('efl cup') ||
          // Data sources very commonly label this fixture just "League Cup" (its generic,
          // unsponsored name) rather than "Carabao Cup"/"EFL Cup". Scotland's own "League Cup"
          // has no competition entry in this app, so this is safe for now.
          (compLower.includes('league cup') && !compLower.includes('scot')))
      );

    case 'efl_championship':
      // Deliberately no bare 'championship' match here either — it's not specific to England's
      // second tier (Scottish Championship, World Championship, European Championship qualifiers
      // etc. all share that single generic word) and was pulling unrelated matches into this
      // category. matchComp.id is already the properly-resolved competition identity by the
      // time it reaches here, so it alone is the authoritative signal.
      return (
        canonical === 'soccer' &&
        !compLower.includes('league one') &&
        !compLower.includes('league two') &&
        !idLower.includes('eng.1') &&
        (matchComp.id === 'efl_championship' ||
          compLower.includes('efl championship') ||
          compLower === 'sky bet championship' ||
          idLower.includes('eng.2'))
      );

    case 'efl_league_one':
      return (
        canonical === 'soccer' &&
        (matchComp.id === 'efl_league_one' ||
          compLower.includes('league one') ||
          idLower.includes('eng.3'))
      );

    case 'efl_league_two':
      return (
        canonical === 'soccer' &&
        (matchComp.id === 'efl_league_two' ||
          compLower.includes('league two') ||
          idLower.includes('eng.4'))
      );

    case 'nba':
      return (
        canonical === 'basketball' &&
        !compLower.includes('wnba') &&
        !compLower.includes('nbl') &&
        !compLower.includes('wnbl') &&
        !compLower.includes('euroleague') &&
        !compLower.includes('eurocup') &&
        !compLower.includes('fiba') &&
        !compLower.includes('ncaaw') &&
        !compLower.includes('femenina') &&
        !compLower.includes('rapid') &&
        !compLower.includes('slovak') &&
        !compLower.includes('new zealand') &&
        (matchComp.id === 'nba' ||
          compLower === 'nba' ||
          compLower.includes('nba ') ||
          compLower.includes('national basketball association') ||
          idLower.includes('-nba-'))
      );

    case 'euroleague':
      return (
        canonical === 'basketball' &&
        (matchComp.id === 'euroleague' ||
          compLower.includes('euroleague') ||
          compLower.includes('eurocup') ||
          idLower.includes('euroleague'))
      );

    case 'fiba_world_cup':
      return (
        canonical === 'basketball' &&
        (matchComp.id === 'fiba_world_cup' ||
          compLower.includes('fiba') ||
          compLower.includes('basketball world cup') ||
          idLower.includes('-fiba-'))
      );

    case 'wnba':
      return (
        canonical === 'basketball' &&
        (matchComp.id === 'wnba' ||
          compLower.includes('wnba') ||
          compLower.includes("women's national basketball") ||
          idLower.includes('-wnba-'))
      );

    case 'nbl':
      return (
        canonical === 'basketball' &&
        !compLower.includes('wnbl') &&
        !compLower.includes('new zealand') &&
        !compLower.includes('nz nbl') &&
        (matchComp.id === 'nbl' ||
          compLower === 'nbl' ||
          compLower === 'national basketball league' ||
          idLower.includes('-nbl-'))
      );

    case 'nhl':
      return (
        canonical === 'hockey' &&
        !compLower.includes('khl') &&
        !compLower.includes('mhl') &&
        !compLower.includes('del') &&
        !compLower.includes('icehl') &&
        !compLower.includes('allsvenskan') &&
        !compLower.includes('elitehockey') &&
        !compLower.includes('aihl') &&
        (matchComp.id === 'nhl' ||
          compLower === 'nhl' ||
          compLower.includes('nhl ') ||
          compLower.includes('national hockey league') ||
          idLower.includes('-nhl-'))
      );

    case 'saudi_pro':
      return (
        !compLower.includes('first') &&
        !compLower.includes('yelo') &&
        !compLower.includes('king cup') &&
        (matchComp.id === 'saudi_pro' ||
          compLower.includes('saudi pro') ||
          compLower.includes('roshn') ||
          idLower.includes('ksa.1'))
      );

    case 'saudi_first_division':
      return (
        matchComp.id === 'saudi_first_division' ||
        compLower.includes('first division') ||
        compLower.includes('yelo') ||
        compLower.includes('saudi 1st') ||
        idLower.includes('ksa.2')
      );

    case 'fifa_u17':
      return (
        matchComp.id === 'fifa_u17' ||
        compLower.includes('u-17') ||
        compLower.includes('u17') ||
        compLower.includes('under-17')
      );

    case 'j1_league':
      return matchComp.id === 'j1_league' || compLower.includes('j1') || compLower.includes('j.league') || idLower.includes('jpn.1');

    case 'csl':
      return matchComp.id === 'csl' || compLower.includes('chinese super') || compLower === 'csl' || idLower.includes('chn.1');

    case 'isl':
      return matchComp.id === 'isl' || compLower.includes('indian super') || /\bisl\b/i.test(compLower) || idLower.includes('ind.1');

    case 'egyptian_premier':
      return matchComp.id === 'egyptian_premier' || compLower.includes('egyptian') || compLower.includes('egypt premier');

    case 'ugandan_premier':
      return matchComp.id === 'ugandan_premier' || compLower.includes('ugand') || compLower === 'uga.1';

    case 'kenyan_premier':
      return matchComp.id === 'kenyan_premier' || compLower.includes('kenyan premier') || compLower.includes('fkf') || compLower.includes('kenya premier');

    default: {
      const targetComp = competitionResolverService.getCompetitionById(cat);
      if (targetComp && matchComp.isIdentified) {
        return matchComp.id === targetComp.id;
      }
      return compLower.includes(cat.replace(/[_-]+/g, ' '));
    }
  }
}
