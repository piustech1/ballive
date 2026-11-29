import { competitionResolverService } from '../services/competitionResolverService';
import { getCanonicalSport } from './sportClassifier';

const NON_ENGLISH_PL_PATTERN =
  /ugand|egypt|keny|ukrain|turk|russ|israel|azerbaij|saudi|south africa|ghana|nigeri|rwanda|tanzan|ethiop|malawi|zamb|zimbab|singap|malays|hong kong|thailand|taiwan|canada|armen|kazakh|belarus|bosni|bulgar|crimea|malta|northern ireland|wales|ind\.?1|indian/i;

export interface CategoryHeaderMeta {
  title: string;
  sport?: string;
}

export function getCategoryHeaderMeta(categoryId?: string | null, explicitTitle?: string): CategoryHeaderMeta {
  const id = (categoryId || 'all').toLowerCase().trim();
  const known: Record<string, CategoryHeaderMeta> = {
    all: { title: 'All Sports' },
    football: { title: 'Football', sport: 'soccer' },
    soccer: { title: 'Football', sport: 'soccer' },
    pl: { title: 'Premier League', sport: 'soccer' },
    ucl: { title: 'UEFA Champions League', sport: 'soccer' },
    nfl: { title: 'American Football & NFL', sport: 'american_football' },
    american_football: { title: 'American Football & NFL', sport: 'american_football' },
    nba: { title: 'Basketball & NBA', sport: 'basketball' },
    basketball: { title: 'Basketball & NBA', sport: 'basketball' },
    nhl: { title: 'Ice Hockey & NHL', sport: 'hockey' },
    hockey: { title: 'Ice Hockey & NHL', sport: 'hockey' },
  };

  if (known[id]) {
    return {
      title: explicitTitle || known[id].title,
      sport: known[id].sport,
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

/**
 * Matches any fixture (LiveMatch or DiscoverMatchup) strictly against a selected Homepage category or competition ID.
 */
export function matchesCategoryFilter(
  match: {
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

  const cat = categoryId.toLowerCase().trim();
  const canonical = getCanonicalSport(match.sport, match.competition, match.title);
  const compLower = (match.competition || '').toLowerCase().trim();

  if (cat === 'football' || cat === 'soccer') {
    return canonical === 'soccer';
  }
  if (cat === 'nba' || cat === 'basketball') {
    return canonical === 'basketball';
  }
  if (cat === 'nhl' || cat === 'hockey') {
    return canonical === 'hockey';
  }
  if (cat === 'nfl' || cat === 'american_football') {
    return canonical === 'american_football';
  }
  if (cat === 'pl' || cat === 'epl' || cat === 'premier_league') {
    return (
      (compLower === 'premier league' ||
        compLower === 'english premier league' ||
        compLower === 'epl' ||
        compLower === 'eng.1') &&
      !NON_ENGLISH_PL_PATTERN.test(compLower)
    );
  }
  if (cat === 'ucl' || cat === 'champions_league') {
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
      (compLower.includes('uefa champions') || compLower === 'champions league' || compLower === 'ucl')
    );
  }
  if (cat === 'laliga' || cat === 'la_liga') {
    return (compLower.includes('laliga') || compLower.includes('la liga')) && !compLower.includes('femenina');
  }
  if (cat === 'seriea' || cat === 'serie_a') {
    return compLower.includes('serie a') && !compLower.includes('brasileir');
  }
  if (cat === 'bundesliga') {
    return compLower.includes('bundesliga');
  }
  if (cat === 'j1' || cat === 'j1_league') {
    return compLower.includes('j1') || compLower.includes('j.league');
  }
  if (cat === 'saudi_pro') {
    return (compLower.includes('saudi pro') || compLower.includes('roshn')) && !compLower.includes('first') && !compLower.includes('yelo');
  }
  if (cat === 'saudi_first' || cat === 'saudi_first_division') {
    return compLower.includes('first division') || compLower.includes('yelo') || compLower.includes('saudi 1st');
  }
  if (cat === 'fifa_u17') {
    return compLower.includes('u-17') || compLower.includes('u17') || compLower.includes('under-17');
  }
  if (cat === 'csl') {
    return compLower.includes('chinese super') || compLower === 'csl';
  }
  if (cat === 'egyptian_premier') {
    return compLower.includes('egyptian') || compLower.includes('egypt premier');
  }
  if (cat === 'ugandan_premier') {
    return compLower.includes('ugand') || compLower === 'uga.1';
  }
  if (cat === 'isl') {
    return compLower.includes('indian super') || /\bisl\b/i.test(compLower);
  }
  if (cat === 'kenyan_premier') {
    return compLower.includes('kenyan premier') || compLower.includes('fkf') || compLower.includes('kenya premier');
  }

  // Generic canonical competition resolution fallback (handles k_league, top_14, norway_elitehockey, etc.)
  const homeName = typeof match.homeTeam === 'string' ? match.homeTeam : match.homeTeam?.name || '';
  const awayName = typeof match.awayTeam === 'string' ? match.awayTeam : match.awayTeam?.name || '';
  const targetComp = competitionResolverService.getCompetitionById(cat);
  const matchComp = competitionResolverService.resolveCompetition({
    competition: match.competition,
    rawName: match.title,
    homeTeam: homeName,
    awayTeam: awayName,
    sport: match.sport,
  });

  if (targetComp && matchComp.isIdentified) {
    return matchComp.id === targetComp.id;
  }

  return compLower.includes(cat.replace(/[_-]+/g, ' '));
}
