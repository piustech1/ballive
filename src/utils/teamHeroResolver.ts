/**
 * BALLIVE Team & Competition Extended Hero Photography Resolver
 *
 * Maps canonical team IDs and competition IDs to verified, open-license local landscape
 * photographs, and resolves + persistently caches dynamic club/stadium/competition photos
 * for other entities supported by BALLIVE.
 *
 * Strict Integrity Rules:
 * - Zero generic stadium stock photos.
 * - Zero cross-club mismatches.
 * - Returns null cleanly when no photo can be verified so the UI renders
 *   BALLIVE's dark hero surface (#1E1730) rather than wrong imagery.
 */

import { ImageSourcePropType } from 'react-native';
import { normalizeTeamId, normalizeLeagueId } from '../services/profileStorage';
import { competitionResolverService } from '../services/competitionResolverService';
import { imageCacheService, normalizeImageUrl } from '../services/imageCacheService';
import { resolveThumbnailBackground } from './thumbnailBackgroundResolver';

export const LOCAL_TEAM_HEROES: Record<string, ImageSourcePropType> = {
  'team-barcelona': require('../../assets/images/heroes/teams/barcelona.jpg'),
  'team-real-madrid': require('../../assets/images/heroes/teams/real_madrid.jpg'),
  'team-liverpool': require('../../assets/images/heroes/teams/liverpool.jpg'),
  'team-man-city': require('../../assets/images/heroes/teams/man_city.jpg'),
  'team-arsenal': require('../../assets/images/heroes/teams/arsenal.jpg'),
  'team-chelsea': require('../../assets/images/heroes/teams/chelsea.jpg'),
  'team-man-utd': require('../../assets/images/heroes/teams/man_utd.jpg'),
  'team-tottenham': require('../../assets/images/heroes/teams/tottenham.jpg'),
  'team-bayern': require('../../assets/images/heroes/teams/bayern.jpg'),
  'team-dortmund': require('../../assets/images/heroes/teams/dortmund.jpg'),
  'team-psg': require('../../assets/images/heroes/teams/psg.jpg'),
  'team-inter': require('../../assets/images/heroes/teams/inter.jpg'),
  'team-milan': require('../../assets/images/heroes/teams/milan.jpg'),
  'team-juventus': require('../../assets/images/heroes/teams/juventus.jpg'),
  'team-atletico-madrid': require('../../assets/images/heroes/teams/atletico_madrid.jpg'),
  'team-porto': require('../../assets/images/heroes/teams/porto.jpg'),
  'team-braga': require('../../assets/images/heroes/teams/braga.jpg'),
  'team-benfica': require('../../assets/images/heroes/teams/benfica.jpg'),
  'team-sporting-cp': require('../../assets/images/heroes/teams/sporting_cp.jpg'),
  'team-al-nassr': require('../../assets/images/heroes/teams/al_nassr.jpg'),
  'team-lakers': require('../../assets/images/heroes/teams/lakers.jpg'),
  'team-warriors': require('../../assets/images/heroes/teams/warriors.jpg'),
  'team-celtics': require('../../assets/images/heroes/teams/celtics.jpg'),
  'team-rangers-nhl': require('../../assets/images/heroes/teams/ny_rangers.jpg'),
  'team-pachuca': require('../../assets/images/heroes/teams/pachuca.jpg'),
  'team-dallas-stars': require('../../assets/images/heroes/teams/dallas_stars.jpg'),
  'team-orlando-pirates': require('../../assets/images/heroes/teams/orlando_pirates.jpg'),
  'team-hearts-of-midlothian': require('../../assets/images/heroes/teams/hearts_of_midlothian.jpg'),
};

export const LOCAL_COMPETITION_HEROES: Record<string, ImageSourcePropType> = {
  ucl: require('../../assets/competitions/covers/champions_league.webp'),
  uel: require('../../assets/competitions/covers/uel.jpg'),
  uecl: require('../../assets/competitions/covers/uecl.jpg'),
  pl: require('../../assets/competitions/covers/premier_league.jpg'),
  laliga: require('../../assets/competitions/covers/laliga.webp'),
  laliga2: require('../../assets/competitions/covers/laliga2.jpg'),
  bundesliga: require('../../assets/competitions/covers/bundesliga.jpg'),
  bundesliga2: require('../../assets/competitions/covers/bundesliga2.png'),
  austrian_bundesliga: require('../../assets/images/heroes/competitions/austrian_bundesliga.jpg'),
  seriea: require('../../assets/competitions/covers/seriea.jpg'),
  serie_b: require('../../assets/competitions/covers/serie_b.png'),
  ligue1: require('../../assets/competitions/covers/ligue1.webp'),
  ligue2: require('../../assets/competitions/covers/ligue2.jpg'),
  efl_championship: require('../../assets/competitions/covers/efl_championship.jpg'),
  efl: require('../../assets/competitions/covers/efl_championship.jpg'),
  efl_league_one: require('../../assets/competitions/covers/efl_league_one.jpg'),
  primeira_liga: require('../../assets/competitions/covers/primeira_liga.jpg'),
  scottish_premiership: require('../../assets/competitions/covers/scottish_premiership.jpg'),
  belgian_pro_league: require('../../assets/competitions/covers/belgian_pro_league.jpg'),
  a_league: require('../../assets/competitions/covers/a_league.jpg'),
  libertadores: require('../../assets/competitions/covers/libertadores.webp'),
  wc: require('../../assets/images/heroes/competitions/wc.jpg'),
  nba: require('../../assets/competitions/covers/nba.webp'),
  wnba: require('../../assets/competitions/covers/wnba.jpg'),
  nbl: require('../../assets/competitions/covers/nbl.jpg'),
  nhl: require('../../assets/competitions/covers/nhl.jpg'),
  nfl: require('../../assets/competitions/covers/nfl.jpg'),
  euroleague: require('../../assets/competitions/covers/euroleague.jpg'),
  fiba_world_cup: require('../../assets/competitions/covers/fiba_world_cup.jpg'),
  nz_basketball: require('../../assets/images/thumbnails/nz_basketball.jpg'),
  womens_rapid_league: require('../../assets/images/thumbnails/womens_rapid_league.jpg'),
  ncaaw: require('../../assets/images/thumbnails/ncaaw.jpg'),
  liga_femenina: require('../../assets/images/thumbnails/liga_femenina.jpg'),
  wnbl: require('../../assets/images/thumbnails/wnbl.jpg'),
  slovak_basketball: require('../../assets/images/thumbnails/slovak_basketball.png'),
  del: require('../../assets/images/thumbnails/del.jpg'),
  icehl: require('../../assets/images/thumbnails/austrian_ice_hockey.jpg'),
  hockey_allsvenskan: require('../../assets/images/thumbnails/hockey_allsvenskan.jpg'),
  norway_elitehockey: require('../../assets/images/thumbnails/norway_elitehockey.jpg'),
  top_14: require('../../assets/competitions/covers/top_14.jpg'),
  k_league: require('../../assets/images/thumbnails/k_league.jpg'),
  malaysia_super_league: require('../../assets/images/thumbnails/malaysia_super_league.png'),
  azerbaijan_premier: require('../../assets/images/thumbnails/azerbaijan_premier.jpg'),
  israeli_premier: require('../../assets/images/thumbnails/israeli_premier.png'),
  ukrainian_premier: require('../../assets/images/thumbnails/ukrainian_premier.jpg'),
  kenyan_premier: require('../../assets/images/heroes/competitions/kenyan_premier.jpg'),
  j1_league: require('../../assets/competitions/covers/j1_league.jpg'),
  csl: require('../../assets/competitions/covers/csl.jpg'),
  fifa_u17: require('../../assets/images/thumbnails/fifa_u17.jpg'),
  caf_champions_league: require('../../assets/competitions/covers/caf_champions_league.jpg'),
  isl: require('../../assets/competitions/covers/isl.jpg'),
  eredivisie: require('../../assets/competitions/covers/eredivisie.webp'),
  super_lig: require('../../assets/competitions/covers/super_lig.jpg'),
  egyptian_premier: require('../../assets/images/heroes/competitions/egyptian_premier.jpg'),
  saudi_first_division: require('../../assets/images/heroes/competitions/saudi_first_division.jpg'),
  copa_paraguay: require('../../assets/images/heroes/competitions/copa_paraguay.jpg'),
  russia_mhl: require('../../assets/images/heroes/competitions/russia_mhl.jpg'),
  aihl: require('../../assets/images/heroes/competitions/aihl.jpg'),
  premier_liga: require('../../assets/images/heroes/competitions/premier_liga.jpg'),
  brasileirao: require('../../assets/competitions/covers/brasileirao.webp'),
  ugandan_premier: require('../../assets/images/heroes/competitions/ugandan_premier.jpg'),
  champions_super_league: require('../../assets/images/heroes/competitions/champions_super_league.jpg'),
  liga_mx: require('../../assets/competitions/covers/liga_mx.jpg'),
  argentina_primera: require('../../assets/competitions/covers/argentina_primera.jpg'),
  afc_champions_league: require('../../assets/competitions/covers/afc_champions_league.jpg'),
  saudi_pro: require('../../assets/competitions/covers/saudi_pro.webp'),
  mls: require('../../assets/competitions/covers/mls.webp'),
};

const dynamicLookupCache = new Map<string, string | null>();
const inFlightHeroLookups = new Map<string, Promise<string | null>>();

function getCanonicalTeamHeroKey(teamId?: string, teamName?: string): string {
  if (teamId) {
    const norm = normalizeTeamId(teamId);
    if (LOCAL_TEAM_HEROES[norm]) return norm;
  }
  if (teamName) {
    const byName = normalizeTeamId(teamName);
    if (LOCAL_TEAM_HEROES[byName]) return byName;
  }
  return normalizeTeamId(teamName || teamId || '');
}

function getCanonicalCompHeroKey(compId?: string, compName?: string, sport?: string): string {
  if (compId) {
    const norm = normalizeLeagueId(compId);
    if (LOCAL_COMPETITION_HEROES[norm]) return norm;
  }
  const resolved = competitionResolverService.resolveCompetition({
    rawId: compId,
    competition: compName || compId,
    sport,
  });
  if (resolved.isIdentified) {
    const normResolved = normalizeLeagueId(resolved.id);
    if (LOCAL_COMPETITION_HEROES[normResolved]) return normResolved;
    if (LOCAL_COMPETITION_HEROES[resolved.id]) return resolved.id;
  }
  if (compName) {
    const byName = normalizeLeagueId(compName);
    if (LOCAL_COMPETITION_HEROES[byName]) return byName;
  }
  return normalizeLeagueId(compId || compName || '');
}

/**
 * Resolves a bundled local hero photograph synchronously for mapped flagship clubs.
 */
export function getLocalTeamHero(teamId?: string, teamName?: string): ImageSourcePropType | null {
  const key = getCanonicalTeamHeroKey(teamId, teamName);
  return (key && LOCAL_TEAM_HEROES[key]) || null;
}

/**
 * Synchronous hero fallback for any team screen before async club stadium lookup finishes.
 */
export function getTeamHeroImmediateFallback(params: {
  teamId?: string;
  teamName?: string;
  competitionId?: string;
  competitionName?: string;
  sport?: string;
}): ImageSourcePropType {
  return (
    getLocalTeamHero(params.teamId, params.teamName) ||
    getLocalCompetitionHero(params.competitionId, params.competitionName, params.sport) ||
    resolveThumbnailBackground(params.competitionName || params.competitionId, params.sport)
  );
}

/**
 * Resolves a bundled local hero photograph synchronously for any competition,
 * falling back to curated league/sport artwork so headers are never blank.
 */
export function getLocalCompetitionHero(
  compId?: string,
  compName?: string,
  sport?: string
): ImageSourcePropType {
  const key = getCanonicalCompHeroKey(compId, compName, sport);
  return (
    (key && LOCAL_COMPETITION_HEROES[key]) ||
    resolveThumbnailBackground(compName || compId, sport)
  );
}

async function queryWikimediaHeroUrl(query: string): Promise<string | null> {
  if (!query || query.trim().length < 4) return null;
  try {
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      query
    )}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1000&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'BALLIVE-Mobile/2.8 (contact@piustech.com)' },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const pages = Object.values((json as any)?.query?.pages || {}) as any[];
    const match = pages
      .map(p => {
        const info = p?.imageinfo?.[0] || {};
        return {
          title: p?.title || '',
          w: info.width || 0,
          h: info.height || 0,
          mime: info.mime || '',
          lic: info.extmetadata?.LicenseShortName?.value || '',
          url: info.thumburl || info.url || '',
        };
      })
      .find(
        x =>
          x.w >= 800 &&
          x.h > 0 &&
          x.w / x.h >= 1.25 &&
          x.w / x.h <= 2.5 &&
          x.mime === 'image/jpeg' &&
          x.lic &&
          !/fair use|non-free|copyrighted/i.test(x.lic) &&
          !/logo|crest|map|diagram|flag|icon|shirt|kit|jersey|metro|station|ticket|subway|participation|chart|chess|leichtathletik|trophy/i.test(x.title)
      );

    return match ? normalizeImageUrl(match.url) : null;
  } catch {
    return null;
  }
}

async function queryTheSportsDbStadiumOrTeamHero(
  teamName: string,
  sport?: string
): Promise<string | null> {
  if (!teamName || teamName.trim().length < 3) return null;
  try {
    const res = await fetch(
      `https://www.thesportsdb.com/api/v1/json/123/searchteams.php?t=${encodeURIComponent(teamName)}`
    );
    if (!res.ok) return null;
    const json = await res.json();
    const teams: any[] = json?.teams || [];
    const wantWomen = /women|femeni|femenino|wfc/i.test(teamName);
    const targetClean = teamName.toLowerCase().replace(/\b(fc|cf|sc|afc|ac|the)\b/g, '').trim();

    const matched = teams.find(t => {
      const tName = (t?.strTeam || '').toLowerCase();
      const isWomen = /women|femeni|femenino|\bw\b/i.test(tName);
      if (isWomen !== wantWomen) return false;
      const tSport = (t?.strSport || '').toLowerCase();
      if (sport) {
        const mapped = sport === 'soccer' ? 'soccer' : sport === 'american_football' ? 'american football' : sport;
        if (tSport && tSport !== mapped) return false;
      }
      const cleaned = tName.replace(/\b(fc|cf|sc|afc|ac|the)\b/g, '').trim();
      return cleaned === targetClean || cleaned.includes(targetClean) || targetClean.includes(cleaned);
    });

    if (!matched) return null;
    // Prefer real stadium photography first (`strStadiumThumb`) before fanart
    const candidate = normalizeImageUrl(matched.strStadiumThumb) || normalizeImageUrl(matched.strFanart1);
    return candidate;
  } catch {
    return null;
  }
}

/**
 * Resolves and persistently caches a context-aware hero image for ANY team:
 * 1. Bundled local verified hero asset (sync offline 0ms)
 * 2. Persisted disk-cached dynamic stadium/club photo
 * 3. Verified Wikimedia stadium photo / TheSportsDB stadium photo (cached for subsequent visits)
 * 4. Returns null cleanly if unverified (renders native BALLIVE dark curved hero)
 */
export async function resolveTeamHeroSource(params: {
  teamId?: string;
  teamName?: string;
  stadium?: string;
  sport?: string;
  competitionId?: string;
  competitionName?: string;
}): Promise<ImageSourcePropType> {
  const local = getLocalTeamHero(params.teamId, params.teamName);
  if (local) return local;

  const compFallback = getTeamHeroImmediateFallback(params);
  const canonKey = getCanonicalTeamHeroKey(params.teamId, params.teamName);
  if (!canonKey) return compFallback;
  const entityKey = `hero:team:${canonKey}`;

  // Check hydrated cache synchronously
  const cachedDisk = imageCacheService.getImmediateCachedUri('hero', [], entityKey);
  if (cachedDisk) {
    return { uri: cachedDisk };
  }

  if (dynamicLookupCache.has(entityKey)) {
    const cached = dynamicLookupCache.get(entityKey);
    return cached ? { uri: cached } : compFallback;
  }

  if (inFlightHeroLookups.has(entityKey)) {
    const pending = await inFlightHeroLookups.get(entityKey)!;
    return pending ? { uri: pending } : compFallback;
  }

  const lookupPromise = (async (): Promise<string | null> => {
    try {
      await imageCacheService.init();
      const postInitDisk = imageCacheService.getImmediateCachedUri('hero', [], entityKey);
      if (postInitDisk) {
        dynamicLookupCache.set(entityKey, postInitDisk);
        return postInitDisk;
      }

      const candidates: string[] = [];
      const venue = params.stadium?.trim();
      const venueLower = (venue || '').toLowerCase();
      if (
        venue &&
        venue.length >= 5 &&
        !['tbd', 'tba', 'unknown', 'stadium', 'arena'].includes(venueLower) &&
        !venueLower.startsWith((params.teamName || '').toLowerCase().slice(0, 5))
      ) {
        const wikiVenue = await queryWikimediaHeroUrl(`${venue} stadium`);
        if (wikiVenue) candidates.push(wikiVenue);
      }

      if (params.teamName && candidates.length === 0) {
        const tsdb = await queryTheSportsDbStadiumOrTeamHero(params.teamName, params.sport);
        if (tsdb) candidates.push(tsdb);
      }

      if (candidates.length === 0 && params.teamName) {
        const wikiClub = await queryWikimediaHeroUrl(`${params.teamName} stadium match`);
        if (wikiClub) candidates.push(wikiClub);
      }

      if (candidates.length === 0) {
        dynamicLookupCache.set(entityKey, null);
        return null;
      }

      const cachedLocal = await imageCacheService.resolveImage({
        entityKey,
        category: 'hero',
        candidates,
        priority: 0,
      });

      dynamicLookupCache.set(entityKey, cachedLocal || null);
      return cachedLocal || null;
    } catch {
      return null;
    } finally {
      inFlightHeroLookups.delete(entityKey);
    }
  })();

  inFlightHeroLookups.set(entityKey, lookupPromise);
  const resolved = await lookupPromise;
  return resolved ? { uri: resolved } : compFallback;
}

/**
 * Resolves and persistently caches a context-aware hero image for ANY competition.
 */
export async function resolveCompetitionHeroSource(params: {
  competitionId?: string;
  competitionName?: string;
  sport?: string;
}): Promise<ImageSourcePropType> {
  return getLocalCompetitionHero(params.competitionId, params.competitionName, params.sport);
}
