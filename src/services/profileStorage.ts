import * as FileSystem from 'expo-file-system';
import { ref, update as dbUpdate } from 'firebase/database';
import { firebaseDb, isFirebaseConfigured } from '../config/firebase';
import { getCurrentUser } from './authService';
import type { DiscoverCompetition, DiscoverMatchup, PopularLeague, PopularTeam } from '../constants/discoverData';
import type { LiveMatch, SportType } from '../constants/mockData';
import { formatMatchSchedule } from '../utils/matchStatus';

export interface UserProfileData {
  displayName: string;
  avatarId: string;
  avatarBg: string;
  membership: string;
  followedTeamIds: string[];
  followedLeagueIds: string[];
  followedTeamsMeta?: Record<string, PopularTeam>;
  followedLeaguesMeta?: Record<string, DiscoverCompetition>;
  matchReminderIds: string[];
  matchRemindersMeta?: Record<string, DiscoverMatchup>;
  timeFormat: '12h' | '24h';
  timeZone: string;
  language: string;
  legacyMockCleaned?: boolean;
  notifications: {
    matchKickoffs: boolean;
    liveGoals: boolean;
    breakingNews: boolean;
  };
}

const LEAGUE_ID_ALIASES: Record<string, string> = {
  pl: 'pl',
  epl: 'pl',
  'premier-league': 'pl',
  premier_league: 'pl',
  'english-premier-league': 'pl',
  'eng.1': 'pl',
  ucl: 'ucl',
  'champions-league': 'ucl',
  champions_league: 'ucl',
  'uefa-champions-league': 'ucl',
  'uefa.champions': 'ucl',
  uel: 'uel',
  'europa-league': 'uel',
  europa_league: 'uel',
  'uefa-europa-league': 'uel',
  'uefa.europa': 'uel',
  uecl: 'uecl',
  'conference-league': 'uecl',
  conference_league: 'uecl',
  'uefa-conference-league': 'uecl',
  'uefa.europa.conf': 'uecl',
  laliga: 'laliga',
  'la-liga': 'laliga',
  'laliga-ea-sports': 'laliga',
  'esp.1': 'laliga',
  seriea: 'seriea',
  'serie-a': 'seriea',
  serie_a: 'seriea',
  'serie-a-enilive': 'seriea',
  'ita.1': 'seriea',
  bundesliga: 'bundesliga',
  'ger.1': 'bundesliga',
  ligue1: 'ligue1',
  'ligue-1': 'ligue1',
  ligue_1: 'ligue1',
  'french-ligue-1': 'ligue1',
  'ligue-1-mcdonalds': 'ligue1',
  'fra.1': 'ligue1',
  nba: 'nba',
  'nba-basketball': 'nba',
  'national-basketball-association': 'nba',
  euroleague: 'euroleague',
  'euroleague-basketball': 'euroleague',
  fiba: 'fiba_world_cup',
  'fiba-world-cup': 'fiba_world_cup',
  'fiba-basketball-world-cup': 'fiba_world_cup',
  'basketball-world-cup': 'fiba_world_cup',
  fiba_world_cup: 'fiba_world_cup',
  'new-zealand-basketball-tournament': 'nz_basketball',
  'new-zealand-nbl': 'nz_basketball',
  nz_basketball: 'nz_basketball',
  nhl: 'nhl',
  'nhl-hockey': 'nhl',
  'national-hockey-league': 'nhl',
  nfl: 'nfl',
  'nfl-football': 'nfl',
  'national-football-league': 'nfl',
  'liga-mx': 'liga_mx',
  liga_mx: 'liga_mx',
  'mex.1': 'liga_mx',
  'argentina-primera': 'argentina_primera',
  argentina_primera: 'argentina_primera',
  'liga-profesional-argentina': 'argentina_primera',
  'arg.1': 'argentina_primera',
  'afc-champions-league': 'afc_champions_league',
  afc_champions_league: 'afc_champions_league',
  'afc-champions-league-elite': 'afc_champions_league',
  'afc.champions': 'afc_champions_league',
  'ukrainian-premier': 'ukrainian_premier',
  'ukrainian-premier-league': 'ukrainian_premier',
  ukrainian_premier: 'ukrainian_premier',
  'ukr.1': 'ukrainian_premier',
  'ugandan-premier': 'ugandan_premier',
  'ugandan-premier-league': 'ugandan_premier',
  'uganda-premier-league': 'ugandan_premier',
  ugandan_premier: 'ugandan_premier',
  'uga.1': 'ugandan_premier',
  'super-lig': 'super_lig',
  'turkish-super-lig': 'super_lig',
  'turkish-premier-league': 'super_lig',
  'trendyol-super-lig': 'super_lig',
  super_lig: 'super_lig',
  'tur.1': 'super_lig',
  eredivisie: 'eredivisie',
  'netherlands-eredivisie': 'eredivisie',
  'dutch-eredivisie': 'eredivisie',
  'ned.1': 'eredivisie',
  brasileirao: 'brasileirao',
  'brasileirao-serie-a': 'brasileirao',
  'bra.1': 'brasileirao',
  'copa-paraguay': 'copa_paraguay',
  copa_paraguay: 'copa_paraguay',
  'premier-liga': 'premier_liga',
  premier_liga: 'premier_liga',
  'russian-premier-league': 'premier_liga',
  'rus.1': 'premier_liga',
  del: 'del',
  'germany-del': 'del',
  icehl: 'icehl',
  'austrian-ice-hockey-league': 'icehl',
  aihl: 'aihl',
  'australian-ice-hockey-league': 'aihl',
  'hockey-allsvenskan': 'hockey_allsvenskan',
  hockey_allsvenskan: 'hockey_allsvenskan',
  'russia-mhl': 'russia_mhl',
  'russian-mhl': 'russia_mhl',
  russia_mhl: 'russia_mhl',
  'champions-super-league': 'champions_super_league',
  champions_super_league: 'champions_super_league',
  j1: 'j1_league',
  'j1-league': 'j1_league',
  j1_league: 'j1_league',
  'meiji-yasuda-j1-league': 'j1_league',
  'jpn.1': 'j1_league',
  'saudi-pro': 'saudi_pro',
  'saudi-pro-league': 'saudi_pro',
  saudi_pro: 'saudi_pro',
  'ksa.1': 'saudi_pro',
  'saudi-first': 'saudi_first_division',
  'saudi-first-division': 'saudi_first_division',
  'saudi-first-division-league': 'saudi_first_division',
  saudi_first_division: 'saudi_first_division',
  'ksa.2': 'saudi_first_division',
  'fifa-u17': 'fifa_u17',
  'fifa-u-17': 'fifa_u17',
  fifa_u17: 'fifa_u17',
  'fifa.world.u17': 'fifa_u17',
  csl: 'csl',
  'chinese-super-league': 'csl',
  'chn.1': 'csl',
  'egyptian-premier': 'egyptian_premier',
  'egyptian-premier-league': 'egyptian_premier',
  egyptian_premier: 'egyptian_premier',
  'egy.1': 'egyptian_premier',
  isl: 'isl',
  'indian-super-league': 'isl',
  'ind.1': 'isl',
  'kenyan-premier': 'kenyan_premier',
  'kenyan-premier-league': 'kenyan_premier',
  kenyan_premier: 'kenyan_premier',
  'ken.1': 'kenyan_premier',
  wc: 'wc',
  'world-cup': 'wc',
  'fifa-world-cup': 'wc',
  'fifa.world': 'wc',
  world_cup: 'wc',
  'k-league': 'k_league',
  'k-league-1': 'k_league',
  'south-korea-k-league': 'k_league',
  k_league: 'k_league',
  ncaaw: 'ncaaw',
  'ncaa-women': 'ncaaw',
  'norway-elitehockey': 'norway_elitehockey',
  'norway-elite-hockey-league': 'norway_elitehockey',
  'elitehockey-ligaen': 'norway_elitehockey',
  norway_elitehockey: 'norway_elitehockey',
  'azerbaijan-premier': 'azerbaijan_premier',
  'azerbaijan-premier-league': 'azerbaijan_premier',
  'misli-premyer-liqasi': 'azerbaijan_premier',
  azerbaijan_premier: 'azerbaijan_premier',
  'womens-rapid-league': 'womens_rapid_league',
  'women-s-rapid-league': 'womens_rapid_league',
  'rapid-league': 'womens_rapid_league',
  womens_rapid_league: 'womens_rapid_league',
  'liga-femenina': 'liga_femenina',
  'la-liga-femenina': 'liga_femenina',
  'lf-endesa': 'liga_femenina',
  liga_femenina: 'liga_femenina',
  wnbl: 'wnbl',
  'basketball-wnbl': 'wnbl',
  'malaysia-super-league': 'malaysia_super_league',
  'malaysian-super-league': 'malaysia_super_league',
  'liga-super-malaysia': 'malaysia_super_league',
  malaysia_super_league: 'malaysia_super_league',
  'caf-champions-league': 'caf_champions_league',
  caf_champions_league: 'caf_champions_league',
  'top-14': 'top_14',
  top14: 'top_14',
  top_14: 'top_14',
  'slovak-basketball': 'slovak_basketball',
  'slovak-basketball-league': 'slovak_basketball',
  'tipos-sbl': 'slovak_basketball',
  slovak_basketball: 'slovak_basketball',
  'israeli-premier': 'israeli_premier',
  'israeli-premier-league': 'israeli_premier',
  'ligat-haal': 'israeli_premier',
  israeli_premier: 'israeli_premier',
  efl: 'efl_championship',
  championship: 'efl_championship',
  'efl-championship': 'efl_championship',
  efl_championship: 'efl_championship',
  'eng.2': 'efl_championship',
  'efl-league-one': 'efl_league_one',
  efl_league_one: 'efl_league_one',
  'league-one': 'efl_league_one',
  'eng.3': 'efl_league_one',
  'efl-league-two': 'efl_league_two',
  efl_league_two: 'efl_league_two',
  'league-two': 'efl_league_two',
  'eng.4': 'efl_league_two',
  laliga2: 'laliga2',
  'laliga-2': 'laliga2',
  'laliga-hypermotion': 'laliga2',
  'esp.2': 'laliga2',
  bundesliga2: 'bundesliga2',
  '2-bundesliga': 'bundesliga2',
  'ger.2': 'bundesliga2',
  'serie-b': 'serie_b',
  serie_b: 'serie_b',
  'ita.2': 'serie_b',
  ligue2: 'ligue2',
  'ligue-2': 'ligue2',
  'fra.2': 'ligue2',
  'primeira-liga': 'primeira_liga',
  primeira_liga: 'primeira_liga',
  'por.1': 'primeira_liga',
  'scottish-premiership': 'scottish_premiership',
  scottish_premiership: 'scottish_premiership',
  'sco.1': 'scottish_premiership',
  'austrian-bundesliga': 'austrian_bundesliga',
  austrian_bundesliga: 'austrian_bundesliga',
  'aut.1': 'austrian_bundesliga',
  'belgian-pro-league': 'belgian_pro_league',
  belgian_pro_league: 'belgian_pro_league',
  'bel.1': 'belgian_pro_league',
  'a-league': 'a_league',
  a_league: 'a_league',
  'aus.1': 'a_league',
  libertadores: 'libertadores',
  'conmebol-libertadores': 'libertadores',
  'conmebol.libertadores': 'libertadores',
  wnba: 'wnba',
  nbl: 'nbl',
  mls: 'mls',
  'usa.1': 'mls',
  tennis: 'tennis',
  cricket: 'cricket',
};

const TEAM_ID_ALIASES: Record<string, string> = {
  'team-fc-barcelona': 'team-barcelona',
  'barcelona': 'team-barcelona',
  'fc-barcelona': 'team-barcelona',
  'team-manchester-city': 'team-man-city',
  'manchester-city': 'team-man-city',
  'man-city': 'team-man-city',
  'team-manchester-united': 'team-man-utd',
  'manchester-united': 'team-man-utd',
  'man-utd': 'team-man-utd',
  'team-real-madrid': 'team-real-madrid',
  'real-madrid': 'team-real-madrid',
  'team-arsenal': 'team-arsenal',
  'arsenal': 'team-arsenal',
  'team-liverpool': 'team-liverpool',
  'liverpool': 'team-liverpool',
  'team-chelsea': 'team-chelsea',
  'chelsea': 'team-chelsea',
  'team-tottenham-hotspur': 'team-tottenham',
  'tottenham-hotspur': 'team-tottenham',
  'tottenham': 'team-tottenham',
  'team-bayern-munich': 'team-bayern',
  'bayern-munich': 'team-bayern',
  'fc-bayern-munich': 'team-bayern',
  'bayern': 'team-bayern',
  'team-borussia-dortmund': 'team-dortmund',
  'borussia-dortmund': 'team-dortmund',
  'dortmund': 'team-dortmund',
  'team-paris-saint-germain': 'team-psg',
  'paris-saint-germain': 'team-psg',
  'psg': 'team-psg',
  'team-inter-milan': 'team-inter',
  'inter-milan': 'team-inter',
  'inter': 'team-inter',
  'team-ac-milan': 'team-milan',
  'ac-milan': 'team-milan',
  'milan': 'team-milan',
  'team-juventus': 'team-juventus',
  'juventus': 'team-juventus',
  'team-atletico-madrid': 'team-atletico-madrid',
  'atletico-madrid': 'team-atletico-madrid',
  'atletico-de-madrid': 'team-atletico-madrid',
  'team-fc-porto': 'team-porto',
  'fc-porto': 'team-porto',
  'porto': 'team-porto',
  'team-sc-braga': 'team-braga',
  'sc-braga': 'team-braga',
  'braga': 'team-braga',
  'sporting-de-braga': 'team-braga',
  'team-benfica': 'team-benfica',
  'sl-benfica': 'team-benfica',
  'benfica': 'team-benfica',
  'team-sporting-cp': 'team-sporting-cp',
  'sporting-cp': 'team-sporting-cp',
  'team-al-nassr': 'team-al-nassr',
  'al-nassr': 'team-al-nassr',
  'team-los-angeles-lakers': 'team-lakers',
  'los-angeles-lakers': 'team-lakers',
  'team-golden-state-warriors': 'team-warriors',
  'golden-state-warriors': 'team-warriors',
  'team-boston-celtics': 'team-celtics',
  'boston-celtics': 'team-celtics',
  'team-new-york-rangers': 'team-rangers-nhl',
  'new-york-rangers': 'team-rangers-nhl',
  'team-ny-rangers': 'team-rangers-nhl',
  'pachuca': 'team-pachuca',
  'cf-pachuca': 'team-pachuca',
  'team-cf-pachuca': 'team-pachuca',
  'dallas-stars': 'team-dallas-stars',
  'team-dallas-stars': 'team-dallas-stars',
  'orlando-pirates': 'team-orlando-pirates',
  'team-orlando-pirates': 'team-orlando-pirates',
  'heart-of-midlothian': 'team-hearts-of-midlothian',
  'hearts-of-midlothian': 'team-hearts-of-midlothian',
  'team-heart-of-midlothian': 'team-hearts-of-midlothian',
  'hearts': 'team-hearts-of-midlothian',
};

function stripDiacritics(str: string): string {
  try {
    return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  } catch {
    return str;
  }
}

export function normalizeLeagueId(rawId: string): string {
  const cleaned = stripDiacritics(rawId || '')
    .toLowerCase()
    .trim()
    .replace(/^(league-|comp-)/, '');
  if (!cleaned) return '';
  if (LEAGUE_ID_ALIASES[cleaned]) return LEAGUE_ID_ALIASES[cleaned];
  const dashed = cleaned.replace(/[\s_]+/g, '-');
  if (LEAGUE_ID_ALIASES[dashed]) return LEAGUE_ID_ALIASES[dashed];
  return cleaned;
}

export function normalizeTeamId(rawIdOrName: string): string {
  const trimmed = stripDiacritics(rawIdOrName || '').toLowerCase().trim();
  if (!trimmed) return '';
  if (TEAM_ID_ALIASES[trimmed]) return TEAM_ID_ALIASES[trimmed];
  const slug = trimmed.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (TEAM_ID_ALIASES[slug]) return TEAM_ID_ALIASES[slug];
  if (TEAM_ID_ALIASES[`team-${slug}`]) return TEAM_ID_ALIASES[`team-${slug}`];
  return trimmed;
}

function toCompetitionSnapshot(item: DiscoverCompetition | PopularLeague): DiscoverCompetition {
  const id = normalizeLeagueId(item.id) || item.id;
  if ('accentColor' in item && 'region' in item) {
    return {
      ...item,
      id,
    };
  }
  return {
    id,
    name: item.name,
    shortName: item.name.split(' ')[0] || item.name,
    country: item.country || 'International',
    region: item.country || 'International',
    logoUrl: item.logoUrl,
    accentColor: '#7952FC',
    sport: (item.sport as SportType) || 'soccer',
  };
}

function toMatchReminderSnapshot(match: DiscoverMatchup | LiveMatch): DiscoverMatchup {
  const isDiscoverShape =
    typeof (match as any).homeTeam === 'object' && (match as any).homeTeam !== null;
  if (isDiscoverShape) {
    const dm = match as DiscoverMatchup;
    return {
      ...dm,
      streams: undefined,
    };
  }
  const lm = match as LiveMatch;
  const homeName = typeof lm.homeTeam === 'string' ? lm.homeTeam : 'Home Team';
  const awayName = typeof lm.awayTeam === 'string' ? lm.awayTeam : 'Away Team';
  const sched = formatMatchSchedule(lm.rawDate || lm.kickoffTimestamp || lm.kickoffTime || lm.time);
  const derivedDate = (lm as any).kickoffDate || (sched.dateLabel !== 'Upcoming' ? sched.dateLabel : '');
  const derivedTime =
    lm.kickoffTime ||
    lm.time ||
    (sched.fullKickoff !== 'Upcoming' ? sched.fullKickoff : 'Upcoming');
  return {
    id: lm.id,
    competition: lm.competition || 'Sports Match',
    competitionLogo: lm.competitionLogo || '',
    sport: (lm.sport || 'soccer') as SportType,
    homeTeam: {
      id: `team-${homeName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: homeName,
      crestUrl: lm.homeBadge || '',
      score: lm.score?.home,
    },
    awayTeam: {
      id: `team-${awayName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: awayName,
      crestUrl: lm.awayBadge || '',
      score: lm.score?.away,
    },
    status: lm.status || 'UPCOMING',
    kickoffDate: derivedDate,
    kickoffTime: derivedTime,
    kickoffTimestamp: lm.kickoffTimestamp,
    rawDate: lm.rawDate,
    venue: lm.venue || '',
    hasLiveBroadcast: Boolean(lm.hasLiveStream),
    poster: (lm as any).poster || lm.imageUrl || null,
  };
}

export const DEFAULT_PROFILE: UserProfileData = {
  displayName: 'Football Fan',
  avatarId: 'ronaldo',
  avatarBg: '#F59E0B',
  membership: 'BALLIVE Member',
  followedTeamIds: [],
  followedLeagueIds: [],
  followedTeamsMeta: {},
  followedLeaguesMeta: {},
  matchReminderIds: [],
  matchRemindersMeta: {},
  timeFormat: '12h',
  timeZone: 'Automatic',
  language: 'English',
  legacyMockCleaned: true,
  notifications: {
    matchKickoffs: true,
    liveGoals: true,
    breakingNews: false,
  },
};

const STORAGE_FILE = `${FileSystem.documentDirectory || ''}ballive_profile_v1.json`;

type Listener = (profile: UserProfileData) => void;

class ProfileStorageService {
  private currentData: UserProfileData = { ...DEFAULT_PROFILE };
  private listeners: Set<Listener> = new Set();
  private isLoaded: boolean = false;
  private initPromise: Promise<void> | null = null;

  constructor() {
    this.init();
  }

  public async init(): Promise<void> {
    if (this.isLoaded) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      try {
        const fileInfo = await FileSystem.getInfoAsync(STORAGE_FILE);
        if (fileInfo.exists) {
          const raw = await FileSystem.readAsStringAsync(STORAGE_FILE);
          const parsed = JSON.parse(raw);

          let normTeams: string[] = Array.from(
            new Set((parsed.followedTeamIds || DEFAULT_PROFILE.followedTeamIds).map(normalizeTeamId).filter(Boolean))
          );
          let normLeagues: string[] = Array.from(
            new Set((parsed.followedLeagueIds || DEFAULT_PROFILE.followedLeagueIds).map(normalizeLeagueId).filter(Boolean))
          );

          const teamsMeta: Record<string, PopularTeam> = {};
          if (parsed.followedTeamsMeta && typeof parsed.followedTeamsMeta === 'object') {
            Object.entries(parsed.followedTeamsMeta).forEach(([k, v]) => {
              if (v && typeof v === 'object') {
                const nk = normalizeTeamId(k);
                teamsMeta[nk] = { ...(v as PopularTeam), id: nk };
              }
            });
          }

          const leaguesMeta: Record<string, DiscoverCompetition> = {};
          if (parsed.followedLeaguesMeta && typeof parsed.followedLeaguesMeta === 'object') {
            Object.entries(parsed.followedLeaguesMeta).forEach(([k, v]) => {
              if (v && typeof v === 'object') {
                const nk = normalizeLeagueId(k);
                leaguesMeta[nk] = { ...(v as DiscoverCompetition), id: nk };
              }
            });
          }

          // One-time cleanup of untouched v2.8.x pre-seeded mock follows
          let shouldPersistMigration = false;
          if (!parsed.legacyMockCleaned) {
            if (
              Object.keys(leaguesMeta).length === 0 &&
              normLeagues.length === 2 &&
              normLeagues.includes('pl') &&
              normLeagues.includes('laliga')
            ) {
              normLeagues = [];
            }
            if (
              Object.keys(teamsMeta).length === 0 &&
              normTeams.length === 3 &&
              normTeams.includes('team-arsenal') &&
              normTeams.includes('team-real-madrid') &&
              normTeams.includes('team-man-city')
            ) {
              normTeams = [];
            }
            shouldPersistMigration = true;
          }

          const remindersMeta: Record<string, DiscoverMatchup> = {};
          if (parsed.matchRemindersMeta && typeof parsed.matchRemindersMeta === 'object') {
            Object.entries(parsed.matchRemindersMeta).forEach(([k, v]) => {
              if (v && typeof v === 'object') {
                remindersMeta[k] = v as DiscoverMatchup;
              }
            });
          }

          this.currentData = {
            ...DEFAULT_PROFILE,
            ...parsed,
            legacyMockCleaned: true,
            followedTeamIds: normTeams,
            followedLeagueIds: normLeagues,
            followedTeamsMeta: teamsMeta,
            followedLeaguesMeta: leaguesMeta,
            matchRemindersMeta: remindersMeta,
          };

          if (shouldPersistMigration && FileSystem.documentDirectory) {
            FileSystem.writeAsStringAsync(STORAGE_FILE, JSON.stringify(this.currentData)).catch(() => {});
          }
        }
      } catch {
        // Fallback to defaults gracefully
      } finally {
        this.isLoaded = true;
        this.notifyListeners();
      }
    })();

    return this.initPromise;
  }

  public isReady(): boolean {
    return this.isLoaded;
  }

  public getProfile(): UserProfileData {
    return {
      ...this.currentData,
      followedTeamsMeta: { ...(this.currentData.followedTeamsMeta || {}) },
      followedLeaguesMeta: { ...(this.currentData.followedLeaguesMeta || {}) },
      matchRemindersMeta: { ...(this.currentData.matchRemindersMeta || {}) },
    };
  }

  public isTeamFollowed(teamOrId: string | PopularTeam): boolean {
    const rawId = typeof teamOrId === 'string' ? teamOrId : teamOrId.id;
    const norm = normalizeTeamId(rawId);
    const ids = this.currentData.followedTeamIds || [];
    if (ids.includes(norm) || ids.includes(rawId)) return true;
    if (typeof teamOrId !== 'string' && teamOrId.name) {
      const nameNorm = normalizeTeamId(`team-${teamOrId.name}`);
      if (ids.includes(nameNorm)) return true;
    }
    return false;
  }

  public isLeagueFollowed(leagueOrId: string | DiscoverCompetition | PopularLeague): boolean {
    const rawId = typeof leagueOrId === 'string' ? leagueOrId : leagueOrId.id;
    const norm = normalizeLeagueId(rawId);
    const ids = (this.currentData.followedLeagueIds || []).map(id => normalizeLeagueId(id) || id);
    if (ids.includes(norm) || (this.currentData.followedLeagueIds || []).includes(rawId)) return true;
    if (typeof leagueOrId !== 'string' && leagueOrId.name) {
      const nameNorm = normalizeLeagueId(leagueOrId.name);
      if (ids.includes(nameNorm)) return true;
    }
    return false;
  }

  public async updateProfile(partial: Partial<UserProfileData>): Promise<UserProfileData> {
    this.currentData = {
      ...this.currentData,
      ...partial,
      notifications: {
        ...this.currentData.notifications,
        ...(partial.notifications || {}),
      },
    };

    this.notifyListeners();

    try {
      if (FileSystem.documentDirectory) {
        await FileSystem.writeAsStringAsync(
          STORAGE_FILE,
          JSON.stringify(this.currentData)
        );
      }
    } catch {
      // Memory state persists even if filesystem writing fails
    }

    // Mirror follow state to Realtime Database so the notification backend
    // (Cloud Functions) can resolve which users follow a given team/competition.
    // Best-effort, fire-and-forget: never blocks the local-first UX.
    if (
      isFirebaseConfigured &&
      (partial.followedTeamIds !== undefined || partial.followedLeagueIds !== undefined)
    ) {
      const user = getCurrentUser();
      if (user) {
        // Names (not just normalized ids) are included so the notification backend —
        // a separate Node codebase that can't share this file's alias tables — can
        // match real team/competition names from the sports API directly.
        const teamsMeta = this.currentData.followedTeamsMeta || {};
        const leaguesMeta = this.currentData.followedLeaguesMeta || {};
        const teamNames = this.currentData.followedTeamIds
          .map(id => teamsMeta[id]?.name)
          .filter((n): n is string => Boolean(n));
        const leagueNames = this.currentData.followedLeagueIds
          .map(id => leaguesMeta[id]?.name)
          .filter((n): n is string => Boolean(n));

        dbUpdate(ref(firebaseDb, `users/${user.uid}/follows`), {
          teamIds: this.currentData.followedTeamIds,
          leagueIds: this.currentData.followedLeagueIds,
          teamNames,
          leagueNames,
          updatedAt: Date.now(),
        }).catch(() => {
          // non-fatal: local follow state remains the source of truth for the UI
        });
      }
    }

    return this.getProfile();
  }

  public async toggleFollowTeam(teamOrId: string | PopularTeam, meta?: PopularTeam): Promise<boolean> {
    const teamObj = typeof teamOrId === 'string' ? meta : teamOrId;
    const rawId = typeof teamOrId === 'string' ? teamOrId : teamOrId.id;
    const normId = normalizeTeamId(rawId);

    const list = Array.from(new Set(this.currentData.followedTeamIds.map(normalizeTeamId).filter(Boolean)));
    const nextMeta = { ...(this.currentData.followedTeamsMeta || {}) };

    // Also check if matched via team name slug alias
    const nameAliasId = teamObj?.name ? normalizeTeamId(`team-${teamObj.name}`) : '';
    let index = list.indexOf(normId);
    if (index < 0 && nameAliasId) {
      index = list.indexOf(nameAliasId);
    }

    let isFollowed = false;
    if (index >= 0) {
      const removedId = list[index];
      list.splice(index, 1);
      delete nextMeta[removedId];
      delete nextMeta[normId];
      delete nextMeta[rawId];
    } else {
      const storeId = normId || nameAliasId || rawId;
      list.push(storeId);
      if (teamObj) {
        nextMeta[storeId] = { ...teamObj, id: storeId };
      }
      isFollowed = true;
    }

    await this.updateProfile({ followedTeamIds: list, followedTeamsMeta: nextMeta });
    return isFollowed;
  }

  public async toggleFollowLeague(
    leagueOrId: string | DiscoverCompetition | PopularLeague,
    meta?: DiscoverCompetition | PopularLeague
  ): Promise<boolean> {
    const compObj = typeof leagueOrId === 'string' ? meta : leagueOrId;
    const rawId = typeof leagueOrId === 'string' ? leagueOrId : leagueOrId.id;
    const normId = normalizeLeagueId(rawId) || (compObj?.name ? normalizeLeagueId(compObj.name) : rawId);
    const nameNormId = compObj?.name ? normalizeLeagueId(compObj.name) : '';

    const list = Array.from(
      new Set(
        this.currentData.followedLeagueIds
          .map(id => normalizeLeagueId(id) || id)
          .filter(Boolean)
      )
    );
    const nextMeta = { ...(this.currentData.followedLeaguesMeta || {}) };

    const candidateKeys = new Set([normId, rawId, nameNormId].filter(Boolean));
    const existingMatches = list.filter(id => candidateKeys.has(id) || candidateKeys.has(normalizeLeagueId(id)));

    let isFollowed = false;
    if (existingMatches.length > 0) {
      const filteredList = list.filter(id => !candidateKeys.has(id) && !candidateKeys.has(normalizeLeagueId(id)));
      candidateKeys.forEach(k => delete nextMeta[k]);
      Object.keys(nextMeta).forEach(k => {
        if (candidateKeys.has(normalizeLeagueId(k))) {
          delete nextMeta[k];
        }
      });
      await this.updateProfile({ followedLeagueIds: filteredList, followedLeaguesMeta: nextMeta });
      return false;
    } else {
      list.push(normId);
      if (compObj) {
        nextMeta[normId] = toCompetitionSnapshot({ ...compObj, id: normId });
      }
      isFollowed = true;
    }

    await this.updateProfile({ followedLeagueIds: list, followedLeaguesMeta: nextMeta });
    return isFollowed;
  }

  public async toggleMatchReminder(
    matchOrId: string | DiscoverMatchup | LiveMatch
  ): Promise<boolean> {
    const matchId = typeof matchOrId === 'string' ? matchOrId : matchOrId?.id;
    if (!matchId) return false;

    const list = [...this.currentData.matchReminderIds];
    const nextMeta = { ...(this.currentData.matchRemindersMeta || {}) };
    const index = list.indexOf(matchId);
    let isSet = false;

    if (index >= 0) {
      list.splice(index, 1);
      delete nextMeta[matchId];
    } else {
      list.push(matchId);
      if (typeof matchOrId !== 'string') {
        nextMeta[matchId] = toMatchReminderSnapshot(matchOrId);
      }
      isSet = true;
    }

    await this.updateProfile({ matchReminderIds: list, matchRemindersMeta: nextMeta });
    return isSet;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getProfile());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners() {
    const data = this.getProfile();
    this.listeners.forEach(fn => {
      try {
        fn(data);
      } catch {}
    });
  }
}

export const ProfileStorage = new ProfileStorageService();
