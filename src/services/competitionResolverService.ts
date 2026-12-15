/**
 * BALLIVE Intelligent Competition Recognition & Categorization Service
 * 
 * Provides centralized resolution, disambiguation, and metadata caching
 * for football leagues and multi-sport tournaments across BALLIVE.
 * 
 * Resolves identifiable competitions from multiple provider signals:
 * - Provider league IDs / slugs (e.g., ESPN `jpn.1`, `ksa.1`, `fifa.world.u17`, `chn.1`, `ind.1`, `ken.1`)
 * - URL query parameters (`lg` and `lb` in DAG poster URLs)
 * - Raw descriptions and titles (`🏆 League: ...`, `genres`)
 * - Distinctive club signatures when competition name is missing or generic
 * 
 * Guarantees strict disambiguation (e.g., Saudi Pro League vs Saudi First Division,
 * FIFA U-17 World Cup vs Senior World Cup) and caches metadata in-memory.
 */

import { LEAGUE_EMBLEMS } from '../constants/crests';

export interface CanonicalCompetition {
  id: string;
  name: string;
  shortName: string;
  country: string;
  region: string;
  logoUrl: string;
  accentColor: string;
  sport: 'soccer' | 'basketball' | 'hockey' | 'american_football' | 'rugby' | 'tennis' | 'cricket' | 'other';
  providerAliases: string[];
  clubSignatures: string[];
}

export interface CompetitionResolutionInput {
  rawId?: string | null;
  rawName?: string | null;
  competition?: string | null;
  posterUrl?: string | null;
  description?: string | null;
  genres?: string[] | null;
  homeTeam?: string | null;
  awayTeam?: string | null;
  sport?: string | null;
  country?: string | null;
}

export interface ResolvedCompetition {
  id: string;
  name: string;
  shortName: string;
  country: string;
  region: string;
  logoUrl: string;
  accentColor: string;
  sport: string;
  isIdentified: boolean;
}

// ── CANONICAL COMPETITION DEFINITIONS (Ordered most-specific first) ──
export const CANONICAL_COMPETITIONS: Record<string, CanonicalCompetition> = {
  // ── 1. FIFA U-17 WORLD CUP (Checked before senior World Cup) ──
  fifa_u17: {
    id: 'fifa_u17',
    name: 'FIFA U-17 World Cup',
    shortName: 'FIFA U-17',
    country: 'International',
    region: 'Global',
    logoUrl: LEAGUE_EMBLEMS['fifa-u-17'],
    accentColor: '#0055A5',
    sport: 'soccer',
    providerAliases: [
      'fifa.world.u17',
      'fifa.u17',
      'u-17 world cup',
      'u17 world cup',
      'under-17 world cup',
      'under 17 world cup',
      'fifa u-17',
      'fifa u17',
      'fifa under-17 world cup',
    ],
    clubSignatures: [],
  },

  // ── 1B. FIBA BASKETBALL WORLD CUP & QUALIFIERS (Strictly checked before FIFA World Cup) ──
  fiba_world_cup: {
    id: 'fiba_world_cup',
    name: 'FIBA Basketball World Cup',
    shortName: 'FIBA World Cup',
    country: 'International',
    region: 'Global',
    logoUrl: LEAGUE_EMBLEMS['fiba'],
    accentColor: '#EA580C',
    sport: 'basketball',
    providerAliases: [
      'fiba',
      'fiba world cup',
      'fiba basketball world cup',
      'basketball world cup',
      'fiba basketball',
      'fiba wc',
      'fiba americup',
      'fiba eurobasket',
      'world cup basketball',
    ],
    clubSignatures: [],
  },

  // ── 2. AFC CHAMPIONS LEAGUE (Checked before UEFA Champions League) ──
  afc_champions_league: {
    id: 'afc_champions_league',
    name: 'AFC Champions League Elite',
    shortName: 'AFC Champions League',
    country: 'Asia',
    region: 'Asia',
    logoUrl: LEAGUE_EMBLEMS['afc-champions-league'],
    accentColor: '#E5A823',
    sport: 'soccer',
    providerAliases: [
      'afc champions league',
      'afc champions league elite',
      'afc champions league two',
      'afc champions',
      'acl elite',
      'asian champions league',
      'afc.champions',
      'afc champions league 2',
      'afc cup',
    ],
    clubSignatures: [
      'al hilal',
      'al nassr',
      'al ahli saudi',
      'al ain',
      'al sadd',
      'al rayyan',
      'persepolis',
      'esteghlal',
      'gamba osaka',
      'port fc',
      'kashima antlers',
      'jeonbuk hyundai',
      'vissel kobe',
      'kawasaki frontale',
      'yokohama f marinos',
      'pohang steelers',
      'ulsan hd',
      'gwangju fc',
      'shanghai port',
      'shanghai shenhua',
      'shandong taishan',
    ],
  },

  // ── 2B. CAF CHAMPIONS LEAGUE (Checked before UEFA Champions League) ──
  caf_champions_league: {
    id: 'caf_champions_league',
    name: 'CAF Champions League',
    shortName: 'CAF CL',
    country: 'Africa',
    region: 'Africa',
    logoUrl: LEAGUE_EMBLEMS['caf-champions-league'],
    accentColor: '#15803D',
    sport: 'soccer',
    providerAliases: [
      'caf champions league',
      'totalenergies caf champions league',
      'african champions league',
      'caf confederation cup',
      'caf cl',
    ],
    clubSignatures: [
      'mamelodi sundowns',
      'al ahly',
      'esperance de tunis',
      'wydad ac',
      'raja casablanca',
      'tp mazembe',
      'young africans',
      'simba sc',
    ],
  },

  // ── 2C. SOUTH KOREA K LEAGUE, MALAYSIA SUPER LEAGUE, AZERBAIJAN PL & ISRAELI PL ──
  k_league: {
    id: 'k_league',
    name: 'K League 1',
    shortName: 'K League',
    country: 'South Korea',
    region: 'East Asia',
    logoUrl: '',
    accentColor: '#1E3A8A',
    sport: 'soccer',
    providerAliases: [
      'kor.1',
      'k league',
      'k league 1',
      'k league 2',
      'k-league',
      'kleague',
      'south korea k league',
      'hana 1q k league',
    ],
    clubSignatures: [
      'ulsan hd',
      'jeonbuk hyundai',
      'pohang steelers',
      'fc seoul',
      'suwon samsung',
      'suwon fc',
      'daegu fc',
      'gangwon fc',
      'gwangju fc',
      'jeju united',
      'incheon united',
      'daejeon hana citizen',
      'gimcheon sangmu',
      'fc anyang',
    ],
  },
  malaysia_super_league: {
    id: 'malaysia_super_league',
    name: 'Malaysia Super League',
    shortName: 'Malaysia SL',
    country: 'Malaysia',
    region: 'Southeast Asia',
    logoUrl: '',
    accentColor: '#F59E0B',
    sport: 'soccer',
    providerAliases: [
      'malaysia super league',
      'malaysian super league',
      'liga super malaysia',
      'mfl',
    ],
    clubSignatures: [
      'johor darul tazim',
      'jdt',
      'selangor fc',
      'terengganu',
      'kuching city',
      'negeri sembilan',
      'penang fc',
      'kedah darul aman',
      'sri pahang',
      'perak fc',
      'kuala lumpur city',
      'pdrm fc',
      'kelantan darul naim',
    ],
  },
  azerbaijan_premier: {
    id: 'azerbaijan_premier',
    name: 'Azerbaijan Premier League',
    shortName: 'Azerbaijan PL',
    country: 'Azerbaijan',
    region: 'Europe',
    logoUrl: '',
    accentColor: '#0284C7',
    sport: 'soccer',
    providerAliases: [
      'aze.1',
      'az.1',
      'azerbaijan premier league',
      'azerbaijan premier',
      'misli premyer liqasi',
      'azerbaijani premier league',
    ],
    clubSignatures: [
      'qarabag',
      'neftchi baku',
      'sabah fc',
      'zira fk',
      'sumqayit',
      'turan tovuz',
      'araz nakhchivan',
      'shamaxi',
      'kapaz',
    ],
  },
  israeli_premier: {
    id: 'israeli_premier',
    name: 'Israeli Premier League',
    shortName: 'Israeli PL',
    country: 'Israel',
    region: 'Europe',
    logoUrl: '',
    accentColor: '#2563EB',
    sport: 'soccer',
    providerAliases: [
      'isr.1',
      'israeli premier league',
      'israel premier league',
      'israeli premier',
      'ligat haal',
      "ligat ha'al",
    ],
    clubSignatures: [
      'maccabi tel aviv',
      'maccabi haifa',
      'hapoel beer sheva',
      'beitar jerusalem',
      'maccabi netanya',
      'hapoel haifa',
      'bnei sakhnin',
      'maccabi bnei reineh',
      'hapoel jerusalem',
    ],
  },

  // ── 3. UKRAINIAN PREMIER LEAGUE (Checked before English Premier League) ──
  ukrainian_premier: {
    id: 'ukrainian_premier',
    name: 'Ukrainian Premier League',
    shortName: 'UPL',
    country: 'Ukraine',
    region: 'Eastern Europe',
    logoUrl: LEAGUE_EMBLEMS['ukrainian-premier'],
    accentColor: '#F59E0B',
    sport: 'soccer',
    providerAliases: [
      'ukr.1',
      'ukrainian premier league',
      'ukraine premier league',
      'ukrainian premier',
      'upl',
    ],
    clubSignatures: [
      'shakhtar donetsk',
      'dynamo kyiv',
      'kryvbas',
      'fc kharkiv',
      'metalist',
      'polissya',
      'rukh lviv',
      'zorya luhansk',
      'vorskla poltava',
      'oleksandriya',
      'kolos kovalivka',
      'obolon kyiv',
      'veres rivne',
      'lnz cherkasy',
      'karpaty lviv',
    ],
  },

  // ── 4. EGYPTIAN PREMIER LEAGUE ──
  egyptian_premier: {
    id: 'egyptian_premier',
    name: 'Egyptian Premier League',
    shortName: 'Egyptian Premier',
    country: 'Egypt',
    region: 'North Africa',
    logoUrl: LEAGUE_EMBLEMS['egyptian-premier'],
    accentColor: '#C8102E',
    sport: 'soccer',
    providerAliases: [
      'egy.1',
      'egyptian premier league',
      'egypt premier league',
      'egyptian league',
      'nile league',
      'egyptian premier',
    ],
    clubSignatures: [
      'al ahly',
      'al-ahly',
      'zamalek',
      'pyramids fc',
      'pyramids',
      'modern sport',
      'future fc',
      'al masry',
      'ceramica cleopatra',
      'smouha',
      'enppi',
      'el gouna',
      'el geish',
      'talaea el gaish',
      'pharco',
      'ismaily',
      'haras el hodoud',
      'petrojet',
      'ghazl el mahalla',
      'ghazl el mehalla',
    ],
  },

  // ── 5. KENYAN PREMIER LEAGUE ──
  kenyan_premier: {
    id: 'kenyan_premier',
    name: 'Kenyan Premier League',
    shortName: 'FKF Premier League',
    country: 'Kenya',
    region: 'East Africa',
    logoUrl: LEAGUE_EMBLEMS['kenyan-premier-league'],
    accentColor: '#008000',
    sport: 'soccer',
    providerAliases: [
      'ken.1',
      'kenyan premier league',
      'fkf premier league',
      'fkf',
      'kpl',
      'kenya premier league',
      'betika fkf',
    ],
    clubSignatures: [
      'gor mahia',
      'afc leopards',
      'tusker fc',
      'kenya police',
      'bandari',
      'ulinzi stars',
      'sofapaka',
      'kariobangi sharks',
      'kakamega homeboyz',
      'bidco united',
      'shabana',
      'muranga seal',
      "murang'a seal",
      'fc talanta',
      'nairobi city stars',
      'posta rangers',
    ],
  },

  // ── 5B. UGANDAN PREMIER LEAGUE ──
  ugandan_premier: {
    id: 'ugandan_premier',
    name: 'Ugandan Premier League',
    shortName: 'Ugandan Premier',
    country: 'Uganda',
    region: 'East Africa',
    logoUrl: '',
    accentColor: '#FACC15',
    sport: 'soccer',
    providerAliases: [
      'uga.1',
      'ugandan premier league',
      'uganda premier league',
      'ugandan premier',
      'star times uganda premier league',
      'startimes uganda premier league',
    ],
    clubSignatures: [
      'kcca fc',
      'kcca',
      'vipers sc',
      'sc villa',
      'express fc',
      'bul fc',
      'ura fc',
      'kitara fc',
      'maroons fc',
      'nec fc',
      'mbarara city',
      'updf fc',
      'lugazi fc',
      'entebbe uppc',
    ],
  },

  // ── 5C. SOUTH AFRICAN PREMIER SOCCER LEAGUE ──
  south_african_psl: {
    id: 'south_african_psl',
    name: 'South African Premiership',
    shortName: 'PSL South Africa',
    country: 'South Africa',
    region: 'Southern Africa',
    logoUrl: LEAGUE_EMBLEMS['south-african-psl'],
    accentColor: '#16A34A',
    sport: 'soccer',
    providerAliases: [
      'rsa.1',
      'south africa dstv premiership',
      'dstv premiership',
      'betway premiership',
      'south african premier division',
      'south african premiership',
      'psl south africa',
    ],
    clubSignatures: [
      'orlando pirates',
      'kaizer chiefs',
      'mamelodi sundowns',
      'stellenbosch',
      'ts galaxy',
      'supersport united',
      'sekhukhune united',
      'amazulu',
    ],
  },

  // ── 5D. RUSSIAN PREMIER LIGA ──
  premier_liga: {
    id: 'premier_liga',
    name: 'Premier Liga',
    shortName: 'Premier Liga',
    country: 'Russia',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['premier-liga'],
    accentColor: '#2563EB',
    sport: 'soccer',
    providerAliases: [
      'rus.1',
      'russian premier league',
      'russian premier liga',
      'russia premier league',
      'premier liga',
    ],
    clubSignatures: [
      'zenit',
      'cska moscow',
      'spartak moscow',
      'lokomotiv moscow',
      'dynamo moscow',
      'krasnodar',
      'rubin kazan',
      'rostov',
    ],
  },

  // ── 6. ARGENTINA LIGA PROFESIONAL ──
  argentina_primera: {
    id: 'argentina_primera',
    name: 'Argentina Liga Profesional',
    shortName: 'Argentina LPF',
    country: 'Argentina',
    region: 'South America',
    logoUrl: LEAGUE_EMBLEMS['argentina-primera'],
    accentColor: '#0EA5E9',
    sport: 'soccer',
    providerAliases: [
      'arg.1',
      'argentina primera division',
      'argentina primera',
      'liga profesional de futbol',
      'liga profesional argentina',
      'argentina league',
      'argentina football league',
      'argentine liga profesional',
      'torneo betano',
      'lpf argentina',
    ],
    clubSignatures: [
      'boca juniors',
      'river plate',
      'racing club',
      'independiente',
      'independiente rivadavia',
      'san lorenzo',
      'estudiantes de la plata',
      'velez sarsfield',
      'talleres cordoba',
      'rosario central',
      'newells old boys',
      'huracan',
      'argentinos juniors',
      'lanus',
      'banfield',
      'belgrano',
      'godoy cruz',
      'platense',
    ],
  },

  // ── 6B. COPA PARAGUAY & PARAGUAY PRIMERA ──
  copa_paraguay: {
    id: 'copa_paraguay',
    name: 'Copa Paraguay',
    shortName: 'Copa Paraguay',
    country: 'Paraguay',
    region: 'South America',
    logoUrl: LEAGUE_EMBLEMS['copa-paraguay'],
    accentColor: '#DC2626',
    sport: 'soccer',
    providerAliases: [
      'par.1',
      'copa paraguay',
      'paraguayan primera division',
      'primera division de paraguay',
      'paraguay copa',
    ],
    clubSignatures: [
      'cerro porteno',
      'olimpia asuncion',
      'club libertad',
      'guarani paraguay',
      'nacional asuncion',
      'sportivo luqueno',
    ],
  },

  // ── 7. LIGA MX ──
  liga_mx: {
    id: 'liga_mx',
    name: 'Liga MX',
    shortName: 'Liga MX',
    country: 'Mexico',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['liga-mx'],
    accentColor: '#16A34A',
    sport: 'soccer',
    providerAliases: [
      'mex.1',
      'liga mx',
      'liga bbva mx',
      'mexican liga mx',
      'mexico primera',
    ],
    clubSignatures: [
      'club america',
      'chivas guadalajara',
      'cruz azul',
      'tigres uanl',
      'monterrey',
      'pumas unam',
      'toluca',
      'pachuca',
      'santos laguna',
      'atlas',
      'tijuana',
      'necaxa',
      'queretaro',
      'mazatlan',
      'puebla',
      'juarez',
      'atletico san luis',
      'club leon',
    ],
  },

  // ── 8. MEIJI YASUDA J1 LEAGUE (JAPAN) ──
  j1_league: {
    id: 'j1_league',
    name: 'Meiji Yasuda J1 League',
    shortName: 'J1 League',
    country: 'Japan',
    region: 'East Asia',
    logoUrl: LEAGUE_EMBLEMS['j1-league'],
    accentColor: '#E60012',
    sport: 'soccer',
    providerAliases: [
      'jpn.1',
      'j-league',
      'j.league',
      'j league',
      'japan j league',
      'japan j1',
      'j1 league',
      'meiji yasuda',
      'japanese j.league',
      'japanese j1 league',
    ],
    clubSignatures: [
      'vissel kobe',
      'yokohama f. marinos',
      'yokohama f marinos',
      'kawasaki frontale',
      'urawa red diamonds',
      'urawa reds',
      'sanfrecce hiroshima',
      'gamba osaka',
      'cerezo osaka',
      'kashima antlers',
      'nagoya grampus',
      'machida zelvia',
      'tokyo verdy',
      'fc tokyo',
      'kashiwa reysol',
      'avispa fukuoka',
      'kyoto sanga',
      'shonan bellmare',
      'albirex niigata',
      'jubilo iwata',
      'sagan tosu',
      'consadole sapporo',
      'shimizu s pulse',
      'v varen nagasaki',
      'fagiano okayama',
    ],
  },

  // ── 9. SAUDI FIRST DIVISION LEAGUE (YELO LEAGUE, TIER 2) ──
  saudi_first_division: {
    id: 'saudi_first_division',
    name: 'Saudi First Division League',
    shortName: 'Saudi 1st Div',
    country: 'Saudi Arabia',
    region: 'Middle East',
    logoUrl: LEAGUE_EMBLEMS['saudi-first-division'],
    accentColor: '#1A472A',
    sport: 'soccer',
    providerAliases: [
      'ksa.2',
      'saudi first division',
      'saudi division 1',
      'saudi division one',
      'yelo league',
      'yelo',
      'saudi 1st division',
      'saudi first division league',
    ],
    clubSignatures: [
      'al batin',
      'al-batin',
      'ohod',
      'al faisaly',
      'al-faisaly',
      'al jabalain',
      'al adalah',
      'al-adalah',
      'al bukiryah',
      'al ain saudi',
      'al jandal',
      'al safa',
      'al zulfi',
      'jeddah club',
      'al arabi saudi',
    ],
  },

  // ── 10. SAUDI KING CUP & ARAB CLUB CUP ──
  saudi_king_cup: {
    id: 'saudi_king_cup',
    name: 'King Cup of Champions',
    shortName: 'King Cup',
    country: 'Saudi Arabia',
    region: 'Middle East',
    logoUrl: LEAGUE_EMBLEMS['saudi-king-cup'],
    accentColor: '#005A36',
    sport: 'soccer',
    providerAliases: [
      'king cup',
      'saudi king cup',
      'custodian of the two holy mosques cup',
      'king cup of champions',
      'saudi cup',
      'kings cup',
    ],
    clubSignatures: [],
  },
  arab_club_champions: {
    id: 'arab_club_champions',
    name: 'Arab Club Champions Cup',
    shortName: 'King Salman Cup',
    country: 'Arab World',
    region: 'Middle East',
    logoUrl: LEAGUE_EMBLEMS['arab-club-champions'],
    accentColor: '#1F3864',
    sport: 'soccer',
    providerAliases: [
      'arab club champions cup',
      'arab club championship',
      'king salman club cup',
      'arab champions league',
      'uafa club cup',
      'arab club cup',
    ],
    clubSignatures: [],
  },

  // ── 11. SAUDI PRO LEAGUE (TIER 1) ──
  saudi_pro: {
    id: 'saudi_pro',
    name: 'Saudi Pro League',
    shortName: 'Saudi Pro League',
    country: 'Saudi Arabia',
    region: 'Middle East',
    logoUrl: LEAGUE_EMBLEMS['saudi-pro-league'],
    accentColor: '#1E3A8A',
    sport: 'soccer',
    providerAliases: [
      'ksa.1',
      'saudi pro league',
      'saudi pro',
      'roshn saudi league',
      'roshn',
      'spl',
      'saudi professional league',
    ],
    clubSignatures: [
      'al hilal',
      'al-hilal',
      'al nassr',
      'al-nassr',
      'al ittihad',
      'al-ittihad',
      'al ahli saudi',
      'al-ahli saudi',
      'al shabab',
      'al-shabab',
      'al ettifaq',
      'al-ettifaq',
      'al taawoun',
      'al-taawoun',
      'al fateh',
      'al wehda',
      'al raed',
      'al fayha',
      'al khaleej',
      'al okhdood',
      'damac',
      'al riyadh',
      'al orobah',
      'al kholood',
      'al qadsiah',
      'al hazem',
      'neom sc',
    ],
  },

  // ── 12. CHINESE SUPER LEAGUE, INDIAN SUPER LEAGUE & CHAMPIONS SUPER LEAGUE ──
  champions_super_league: {
    id: 'champions_super_league',
    name: 'Champions Super League',
    shortName: 'Super League',
    country: 'International',
    region: 'Global',
    logoUrl: '',
    accentColor: '#7952FC',
    sport: 'soccer',
    providerAliases: ['champions super league'],
    clubSignatures: [],
  },
  csl: {
    id: 'csl',
    name: 'Chinese Super League',
    shortName: 'CSL',
    country: 'China',
    region: 'East Asia',
    logoUrl: LEAGUE_EMBLEMS['csl'],
    accentColor: '#D81E06',
    sport: 'soccer',
    providerAliases: [
      'chn.1',
      'csl',
      'chinese super league',
      'china super league',
      'ping an csl',
    ],
    clubSignatures: [
      'shanghai port',
      'shandong taishan',
      'shanghai shenhua',
      'beijing guoan',
      'chengdu rongcheng',
      'zhejiang professional',
      'wuhan three towns',
      'tianjin jinmen tiger',
      'changchun yatai',
      'henan fc',
      'qingdao hainiu',
      'shenzhen peng city',
      'meizhou hakka',
      'nantong zhiyun',
      'qingdao west coast',
    ],
  },
  isl: {
    id: 'isl',
    name: 'Indian Super League',
    shortName: 'ISL',
    country: 'India',
    region: 'South Asia',
    logoUrl: LEAGUE_EMBLEMS['isl'],
    accentColor: '#FF6F00',
    sport: 'soccer',
    providerAliases: [
      'ind.1',
      'isl',
      'indian super league',
      'india super league',
      'hero isl',
    ],
    clubSignatures: [
      'mohun bagan',
      'mohun bagan sg',
      'mumbai city',
      'mumbai city fc',
      'kerala blasters',
      'bengaluru fc',
      'fc goa',
      'east bengal',
      'odisha fc',
      'chennaiyin',
      'hyderabad fc',
      'jamshedpur fc',
      'northeast united',
      'punjab fc',
      'mohammedan sc',
    ],
  },

  // ── 13. UEFA CLUB & EUROPEAN COMPETITIONS ──
  conference_league: {
    id: 'conference_league',
    name: 'UEFA Conference League',
    shortName: 'UECL',
    country: 'Europe',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['conference-league'],
    accentColor: '#00E880',
    sport: 'soccer',
    providerAliases: ['uefa.europa.conf', 'uefa conference league', 'europa conference league', 'conference league', 'uecl'],
    clubSignatures: [],
  },
  europa_league: {
    id: 'europa_league',
    name: 'UEFA Europa League',
    shortName: 'UEL',
    country: 'Europe',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['europa-league'],
    accentColor: '#F68E1E',
    sport: 'soccer',
    providerAliases: ['uefa.europa', 'uefa europa league', 'europa league', 'uel'],
    clubSignatures: [],
  },
  champions_league: {
    id: 'champions_league',
    name: 'UEFA Champions League',
    shortName: 'UCL',
    country: 'Europe',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['ucl'],
    accentColor: '#0A1E5C',
    sport: 'soccer',
    providerAliases: ['uefa.champions', 'uefa champions league', 'ucl'],
    clubSignatures: [],
  },
  premier_league: {
    id: 'premier_league',
    name: 'Premier League',
    shortName: 'Premier League',
    country: 'England',
    region: 'United Kingdom',
    logoUrl: LEAGUE_EMBLEMS['premier-league'],
    accentColor: '#7952FC',
    sport: 'soccer',
    providerAliases: ['eng.1', 'premier league', 'english premier league', 'epl', 'premier-league'],
    clubSignatures: ['arsenal', 'chelsea', 'liverpool', 'manchester city', 'manchester united', 'tottenham hotspur', 'aston villa', 'newcastle united', 'nottingham forest', 'brighton'],
  },
  carabao_cup: {
    id: 'carabao_cup',
    name: 'Carabao Cup',
    shortName: 'Carabao Cup',
    country: 'England',
    region: 'United Kingdom',
    // Verified directly against ESPN's own API (site.api.espn.com .../eng.league_cup/scoreboard):
    // league id 41, "English Carabao Cup".
    logoUrl: 'https://a.espncdn.com/i/leaguelogos/soccer/500-dark/41.png',
    accentColor: '#002B49',
    sport: 'soccer',
    // Had no definition at all before this: Carabao Cup fixtures involving an EFL Championship
    // club (Leeds, Sheffield United, etc.) were falling through to efl_championship's own
    // clubSignatures rescue (Stage 2) with no competition entry of its own to claim them first.
    // No clubSignatures here deliberately — Premier League AND every EFL tier's clubs all play
    // in this competition, so team names can't safely disambiguate it; the branded name alone
    // (which a real data source should always carry for a sponsored cup competition) does.
    // No bare 'league cup' alias on purpose — Scotland (and others) also have a "League Cup",
    // and 'league cup' as a substring would match "Scottish League Cup" too (the exact mistake
    // just fixed above for 'championship'). "EFL Cup" is unambiguous since EFL only refers to
    // the English Football League.
    providerAliases: ['carabao cup', 'efl cup'],
    clubSignatures: [],
  },
  efl_championship: {
    id: 'efl_championship',
    name: 'EFL Championship',
    shortName: 'Championship',
    country: 'England',
    region: 'United Kingdom',
    logoUrl: LEAGUE_EMBLEMS['efl-championship'],
    accentColor: '#002B49',
    sport: 'soccer',
    // Deliberately no bare 'championship' alias: matchesAliasToken does word-boundary matching,
    // so that single generic word would match ANY competition anywhere in the world whose name
    // contains it as a standalone word (Scottish Championship, World Championship, European
    // Championship qualifiers, etc.) — not just England's second tier. A real EFL Championship
    // fixture always carries its actual team names, which the clubSignatures fallback below
    // (Stage 2 of resolution) already catches independently, so nothing genuine is lost.
    providerAliases: ['eng.2', 'efl championship', 'sky bet championship'],
    clubSignatures: ['leeds united', 'sheffield united', 'sunderland', 'burnley', 'west brom', 'norwich city', 'middlesbrough'],
  },
  efl_league_one: {
    id: 'efl_league_one',
    name: 'English League One',
    shortName: 'League One',
    country: 'England',
    region: 'United Kingdom',
    logoUrl: LEAGUE_EMBLEMS['efl-league-one'],
    accentColor: '#1E3A8A',
    sport: 'soccer',
    providerAliases: ['eng.3', 'efl league one', 'english league one', 'sky bet league one', 'league one'],
    clubSignatures: [],
  },
  efl_league_two: {
    id: 'efl_league_two',
    name: 'English League Two',
    shortName: 'League Two',
    country: 'England',
    region: 'United Kingdom',
    logoUrl: LEAGUE_EMBLEMS['efl-league-two'],
    accentColor: '#2563EB',
    sport: 'soccer',
    providerAliases: ['eng.4', 'efl league two', 'english league two', 'sky bet league two', 'league two'],
    clubSignatures: [],
  },
  laliga2: {
    id: 'laliga2',
    name: 'LaLiga Hypermotion',
    shortName: 'LaLiga 2',
    country: 'Spain',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['laliga2'],
    accentColor: '#EF4444',
    sport: 'soccer',
    providerAliases: ['esp.2', 'spanish laliga 2', 'laliga 2', 'la liga 2', 'laliga2', 'laliga hypermotion', 'segunda division'],
    clubSignatures: [],
  },
  la_liga: {
    id: 'la_liga',
    name: 'LaLiga EA Sports',
    shortName: 'LaLiga',
    country: 'Spain',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['laliga'],
    accentColor: '#EE1133',
    sport: 'soccer',
    providerAliases: ['esp.1', 'la liga', 'laliga', 'laliga ea sports', 'spain primera division'],
    clubSignatures: ['real madrid', 'fc barcelona', 'atletico madrid', 'athletic club', 'real sociedad', 'sevilla', 'villarreal', 'valencia'],
  },
  serie_b: {
    id: 'serie_b',
    name: 'Italian Serie B',
    shortName: 'Serie B',
    country: 'Italy',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['serie-b'],
    accentColor: '#16A34A',
    sport: 'soccer',
    providerAliases: ['ita.2', 'italian serie b', 'serie b', 'serie bkt'],
    clubSignatures: [],
  },
  serie_a: {
    id: 'serie_a',
    name: 'Serie A',
    shortName: 'Serie A',
    country: 'Italy',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['serie-a'],
    accentColor: '#008FD7',
    sport: 'soccer',
    providerAliases: ['ita.1', 'serie a', 'italian serie a', 'serie a enilive'],
    clubSignatures: ['inter milan', 'ac milan', 'juventus', 'as roma', 'napoli', 'lazio', 'atalanta', 'fiorentina', 'bologna', 'como'],
  },
  austrian_bundesliga: {
    id: 'austrian_bundesliga',
    name: 'Austrian Bundesliga',
    shortName: 'Austrian Bundesliga',
    country: 'Austria',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['austrian-bundesliga'],
    accentColor: '#DC2626',
    sport: 'soccer',
    providerAliases: ['aut.1', 'austrian bundesliga', 'austria bundesliga', 'admiral bundesliga'],
    clubSignatures: [],
  },
  bundesliga2: {
    id: 'bundesliga2',
    name: '2. Bundesliga',
    shortName: '2. Bundesliga',
    country: 'Germany',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['bundesliga2'],
    accentColor: '#B91C1C',
    sport: 'soccer',
    providerAliases: ['ger.2', 'german 2. bundesliga', '2. bundesliga', '2 bundesliga', 'zweite bundesliga', 'bundesliga 2', 'bundesliga2'],
    clubSignatures: [],
  },
  bundesliga: {
    id: 'bundesliga',
    name: 'Bundesliga',
    shortName: 'Bundesliga',
    country: 'Germany',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['bundesliga'],
    accentColor: '#D10214',
    sport: 'soccer',
    providerAliases: ['ger.1', 'bundesliga', 'german bundesliga'],
    clubSignatures: ['bayern munich', 'bayern munchen', 'borussia dortmund', 'bayer leverkusen', 'rb leipzig', 'eintracht frankfurt', 'vfb stuttgart'],
  },
  ligue2: {
    id: 'ligue2',
    name: 'Ligue 2',
    shortName: 'Ligue 2',
    country: 'France',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['ligue-2'],
    accentColor: '#1E40AF',
    sport: 'soccer',
    providerAliases: ['fra.2', 'french ligue 2', 'ligue 2', 'ligue2', 'ligue 2 bkt'],
    clubSignatures: [],
  },
  ligue_1: {
    id: 'ligue_1',
    name: 'Ligue 1 McDonald’s',
    shortName: 'Ligue 1',
    country: 'France',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['ligue-1'],
    accentColor: '#091C3E',
    sport: 'soccer',
    providerAliases: ['fra.1', 'ligue 1', 'french ligue 1', 'france ligue 1', 'ligue 1 mcdonalds', 'ligue 1 france'],
    clubSignatures: ['paris saint-germain', 'olympique marseille', 'as monaco', 'olympique lyonnais', 'lille osc', 'rc lens', 'ogc nice'],
  },
  belgian_pro_league: {
    id: 'belgian_pro_league',
    name: 'Belgian Pro League',
    shortName: 'Belgian Pro',
    country: 'Belgium',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['belgian-pro-league'],
    accentColor: '#F59E0B',
    sport: 'soccer',
    providerAliases: ['bel.1', 'belgian pro league', 'jupiler pro league', 'belgium first division a'],
    clubSignatures: ['club brugge', 'anderlecht', 'krc genk', 'royal antwerp', 'union saint-gilloise', 'standard liege'],
  },
  scottish_premiership: {
    id: 'scottish_premiership',
    name: 'Scottish Premiership',
    shortName: 'Scottish PL',
    country: 'Scotland',
    region: 'United Kingdom',
    logoUrl: LEAGUE_EMBLEMS['scottish-premiership'],
    accentColor: '#1D4ED8',
    sport: 'soccer',
    providerAliases: ['sco.1', 'scottish premiership', 'scottish premier league', 'william hill premiership'],
    clubSignatures: ['celtic', 'rangers', 'hearts', 'hibernian', 'aberdeen'],
  },
  a_league: {
    id: 'a_league',
    name: 'A-League Men',
    shortName: 'A-League',
    country: 'Australia',
    region: 'Oceania',
    logoUrl: LEAGUE_EMBLEMS['a-league'],
    accentColor: '#F97316',
    sport: 'soccer',
    providerAliases: ['aus.1', 'australian a-league men', 'a-league men', 'a-league', 'isuzu ute a-league'],
    clubSignatures: ['melbourne victory', 'melbourne city', 'sydney fc', 'adelaide united', 'auckland fc'],
  },
  mls: {
    id: 'mls',
    name: 'Major League Soccer',
    shortName: 'MLS',
    country: 'USA / Canada',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['mls'],
    accentColor: '#002B49',
    sport: 'soccer',
    providerAliases: ['usa.1', 'mls', 'major league soccer'],
    clubSignatures: ['inter miami', 'la galaxy', 'lafc', 'seattle sounders', 'columbus crew', 'sj earthquakes', 'houston dynamo'],
  },
  brasileirao: {
    id: 'brasileirao',
    name: 'Brasileirão Série A',
    shortName: 'Brasileirão',
    country: 'Brazil',
    region: 'South America',
    logoUrl: LEAGUE_EMBLEMS['brasileirao'],
    accentColor: '#15803D',
    sport: 'soccer',
    providerAliases: ['bra.1', 'brasileirao', 'brasileirao serie a', 'brazil serie a', 'brazil brasileirao'],
    clubSignatures: ['flamengo', 'palmeiras', 'atletico mineiro', 'corinthians', 'sao paulo', 'botafogo'],
  },
  eredivisie: {
    id: 'eredivisie',
    name: 'Netherlands Eredivisie',
    shortName: 'Eredivisie',
    country: 'Netherlands',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['eredivisie'],
    accentColor: '#1D4ED8',
    sport: 'soccer',
    providerAliases: ['ned.1', 'eredivisie', 'dutch eredivisie', 'netherlands eredivisie'],
    clubSignatures: ['ajax amsterdam', 'psv eindhoven', 'feyenoord', 'az alkmaar', 'fc twente'],
  },
  primeira_liga: {
    id: 'primeira_liga',
    name: 'Primeira Liga',
    shortName: 'Liga Portugal',
    country: 'Portugal',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['primeira-liga'],
    accentColor: '#DC2626',
    sport: 'soccer',
    providerAliases: ['por.1', 'primeira liga', 'liga portugal', 'portuguese primeira liga'],
    clubSignatures: ['benfica', 'fc porto', 'sporting cp', 'sc braga'],
  },
  super_lig: {
    id: 'super_lig',
    name: 'Turkish Süper Lig',
    shortName: 'Süper Lig',
    country: 'Turkey',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['super-lig'],
    accentColor: '#E11D48',
    sport: 'soccer',
    providerAliases: ['tur.1', 'super lig', 'turkish super lig', 'turkish premier league', 'trendyol super lig'],
    clubSignatures: ['galatasaray', 'fenerbahce', 'besiktas', 'trabzonspor', 'alanyaspor', 'konyaspor', 'rizespor', 'kasimpasa'],
  },
  libertadores: {
    id: 'libertadores',
    name: 'CONMEBOL Libertadores',
    shortName: 'Libertadores',
    country: 'South America',
    region: 'South America',
    logoUrl: LEAGUE_EMBLEMS['libertadores'],
    accentColor: '#D97706',
    sport: 'soccer',
    providerAliases: ['conmebol.libertadores', 'copa libertadores', 'conmebol libertadores'],
    clubSignatures: [],
  },
  world_cup: {
    id: 'world_cup',
    name: 'FIFA World Cup',
    shortName: 'FIFA World Cup',
    country: 'International',
    region: 'Global',
    logoUrl: LEAGUE_EMBLEMS['world-cup'],
    accentColor: '#F8BE38',
    sport: 'soccer',
    providerAliases: ['fifa.world', 'fifa world cup', 'world cup'],
    clubSignatures: [],
  },

  // ── 14. BASKETBALL LEAGUES (Specific before NBA) ──
  euroleague: {
    id: 'euroleague',
    name: 'EuroLeague Basketball',
    shortName: 'EuroLeague',
    country: 'Europe',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['euroleague'],
    accentColor: '#FF5500',
    sport: 'basketball',
    providerAliases: ['euroleague', 'euro league', 'euroleague basketball', 'euroleague women', 'eurocup women', 'eurocup'],
    clubSignatures: ['partizan', 'zalgiris', 'olympiakos', 'panathinaikos', 'fenerbahce beko', 'anadolu efes', 'baskonia', 'virtus bologna', 'crvena zvezda', 'hapoel tel aviv', 'monaco basket'],
  },
  womens_rapid_league: {
    id: 'womens_rapid_league',
    name: "Women's Rapid League",
    shortName: 'Rapid League',
    country: 'New Zealand',
    region: 'Oceania',
    logoUrl: '',
    accentColor: '#16A34A',
    sport: 'basketball',
    providerAliases: [
      'womens rapid league',
      'women s rapid league',
      'rapid league',
      'sky broadband rapid league',
      'tauihi',
    ],
    clubSignatures: [],
  },
  nz_basketball: {
    id: 'nz_basketball',
    name: 'New Zealand NBL',
    shortName: 'NZ NBL',
    country: 'New Zealand',
    region: 'Oceania',
    logoUrl: '',
    accentColor: '#111827',
    sport: 'basketball',
    providerAliases: ['new zealand nbl', 'nz nbl', 'new zealand basketball', 'new zealand basketball tournament', 'sals nbl'],
    clubSignatures: [],
  },
  ncaaw: {
    id: 'ncaaw',
    name: "NCAAW Women's Basketball",
    shortName: 'NCAAW',
    country: 'USA',
    region: 'North America',
    logoUrl: '',
    accentColor: '#0284C7',
    sport: 'basketball',
    providerAliases: ['ncaaw', 'ncaa women', 'ncaa womens basketball', 'ncaa women s basketball', 'womens college basketball'],
    clubSignatures: [],
  },
  liga_femenina: {
    id: 'liga_femenina',
    name: 'Liga Femenina Endesa',
    shortName: 'LF Endesa',
    country: 'Spain',
    region: 'Europe',
    logoUrl: '',
    accentColor: '#E11D48',
    sport: 'basketball',
    providerAliases: ['liga femenina', 'la liga femenina', 'liga femenina endesa', 'lf endesa'],
    clubSignatures: [
      'perfumerias avenida',
      'valencia basket women',
      'spar girona',
      'spar citylift girona',
      'casademont zaragoza',
      'gernika bizkaia',
      'lointek gernika',
      'araski',
      'cadi la seu',
    ],
  },
  wnbl: {
    id: 'wnbl',
    name: 'WNBL Basketball',
    shortName: 'WNBL',
    country: 'Australia',
    region: 'Oceania',
    logoUrl: '',
    accentColor: '#F97316',
    sport: 'basketball',
    providerAliases: ['wnbl', 'basketball wnbl', 'womens national basketball league', 'australian wnbl'],
    clubSignatures: [
      'southside flyers',
      'bendigo spirit',
      'townsville fire',
      'perth lynx',
      'sydney flames',
      'melbourne boomers',
      'canberra capitals',
      'adelaide lightning',
      'geelong united',
    ],
  },
  slovak_basketball: {
    id: 'slovak_basketball',
    name: 'Slovak Basketball League',
    shortName: 'Tipos SBL',
    country: 'Slovakia',
    region: 'Central Europe',
    // Verified directly against TheSportsDB (league id 5122, "Slovak Basketball League").
    logoUrl: 'https://r2.thesportsdb.com/images/media/league/badge/pm9zdg1745498765.png',
    accentColor: '#2563EB',
    sport: 'basketball',
    providerAliases: ['slovak basketball', 'slovak basketball league', 'slovakia basketball', 'tipos sbl', 'nike sbl', 'sbl slovakia'],
    clubSignatures: [
      'patrioti levice',
      'inter bratislava',
      'spisski rytieri',
      'handlova',
      'prievidza',
      'iskra svit',
      'lucenec',
      'komarno',
      'nitra blue wings',
    ],
  },
  wnba: {
    id: 'wnba',
    name: 'WNBA Basketball',
    shortName: 'WNBA',
    country: 'USA',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['wnba'],
    accentColor: '#EA580C',
    sport: 'basketball',
    providerAliases: ['wnba', 'wnba basketball', 'womens national basketball association'],
    clubSignatures: ['las vegas aces', 'new york liberty', 'minnesota lynx', 'connecticut sun', 'seattle storm', 'indiana fever'],
  },
  nbl: {
    id: 'nbl',
    name: 'National Basketball League',
    shortName: 'NBL',
    country: 'Australia',
    region: 'Oceania',
    logoUrl: LEAGUE_EMBLEMS['nbl'],
    accentColor: '#0284C7',
    sport: 'basketball',
    providerAliases: ['nbl', 'national basketball league', 'nbl australia', 'hungry jacks nbl'],
    clubSignatures: ['melbourne united', 'perth wildcats', 'sydney kings', 'illawarra hawks', 'tasmania jackjumpers', 'adelaide 36ers'],
  },
  nba: {
    id: 'nba',
    name: 'NBA Basketball',
    shortName: 'NBA',
    country: 'USA / Canada',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['nba'],
    accentColor: '#1D428A',
    sport: 'basketball',
    providerAliases: ['nba', 'nba basketball', 'national basketball association'],
    clubSignatures: ['boston celtics', 'los angeles lakers', 'golden state warriors', 'new york knicks', 'oklahoma city thunder', 'milwaukee bucks', 'miami heat'],
  },

  // ── 15. ICE HOCKEY LEAGUES (Specific before NHL) ──
  norway_elitehockey: {
    id: 'norway_elitehockey',
    name: 'Norway EliteHockey Ligaen',
    shortName: 'EliteHockey',
    country: 'Norway',
    region: 'Nordics',
    logoUrl: '',
    accentColor: '#DC2626',
    sport: 'hockey',
    providerAliases: [
      'norway elitehockey',
      'norway elitehockey ligaen',
      'norway elite hockey league',
      'norwegian elite hockey',
      'elitehockey ligaen',
      'elitehockey',
      'fjordkraft ligaen',
      'get ligaen',
      'ehl',
    ],
    clubSignatures: [
      'storhamar',
      'valerenga',
      'stavanger oilers',
      'frisk asker',
      'sparta sarpsborg',
      'lillehammer',
      'lorenskog',
      'stjernen',
      'narvik',
    ],
  },
  russia_mhl: {
    id: 'russia_mhl',
    name: 'Russian MHL',
    shortName: 'MHL',
    country: 'Russia',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['russia-mhl'],
    accentColor: '#1D4ED8',
    sport: 'hockey',
    providerAliases: ['russia mhl', 'russian mhl', 'mhl', 'molodezhnaya hokkeinaya liga'],
    clubSignatures: ['amurskie tigry', 'almaz cherepovets', 'ska-1946', 'krasnaya armiya', 'spartak u20'],
  },
  aihl: {
    id: 'aihl',
    name: 'Australian Ice Hockey League',
    shortName: 'AIHL',
    country: 'Australia',
    region: 'Oceania',
    logoUrl: '',
    accentColor: '#0284C7',
    sport: 'hockey',
    providerAliases: ['aihl', 'australian ice hockey league', 'australia ice hockey league'],
    clubSignatures: ['melbourne ice', 'melbourne mustangs', 'sydney bears', 'sydney ice dogs', 'perth thunder'],
  },
  del: {
    id: 'del',
    name: 'Germany DEL',
    shortName: 'DEL',
    country: 'Germany',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['del'],
    accentColor: '#DC2626',
    sport: 'hockey',
    providerAliases: ['germany del', 'german del', 'penny del', 'deutsche eishockey liga', 'del'],
    clubSignatures: ['eisbaren berlin', 'iserlohn roosters', 'schwenninger', 'adler mannheim', 'red bull munich', 'kolner haie', 'straubing tigers', 'nurnberg ice tigers', 'grizzlys wolfsburg'],
  },
  icehl: {
    id: 'icehl',
    name: 'Austrian ICE Hockey League',
    shortName: 'ICEHL',
    country: 'Austria',
    region: 'Central Europe',
    logoUrl: LEAGUE_EMBLEMS['icehl'],
    accentColor: '#0284C7',
    sport: 'hockey',
    providerAliases: ['austria ice hockey league', 'austrian ice hockey league', 'ice hockey league', 'win2day ice hockey league', 'icehl'],
    clubSignatures: ['red bull salzburg', 'graz 99ers', 'hk olimpija', 'pustertal', 'kac klagenfurt', 'vienna capitals', 'bolzano', 'linz black wings'],
  },
  hockey_allsvenskan: {
    id: 'hockey_allsvenskan',
    name: 'HockeyAllsvenskan',
    shortName: 'Allsvenskan',
    country: 'Sweden',
    region: 'Europe',
    logoUrl: LEAGUE_EMBLEMS['hockey-allsvenskan'],
    accentColor: '#0F172A',
    sport: 'hockey',
    providerAliases: ['hockeyallsvenskan', 'hockey allsvenskan', 'allsvenskan hockey'],
    clubSignatures: ['bik karlskoga', 'sodertalje', 'vimmerby', 'vasteras', 'almtuna', 'oskarshamn', 'djurgardens if', 'bjorkloven'],
  },
  khl: {
    id: 'khl',
    name: 'KHL Hockey',
    shortName: 'KHL',
    country: 'International',
    region: 'Eurasia',
    logoUrl: LEAGUE_EMBLEMS['khl'],
    accentColor: '#B91C1C',
    sport: 'hockey',
    providerAliases: ['russia khl', 'khl', 'kontinental hockey league'],
    clubSignatures: ['barys astana', 'ska st petersburg', 'lokomotiv yaroslavl', 'cska moscow', 'avangard omsk', 'ak bars kazan'],
  },
  nhl: {
    id: 'nhl',
    name: 'NHL Hockey',
    shortName: 'NHL',
    country: 'North America',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['nhl'],
    accentColor: '#111111',
    sport: 'hockey',
    providerAliases: ['nhl', 'nhl hockey', 'national hockey league'],
    clubSignatures: ['toronto maple leafs', 'edmonton oilers', 'boston bruins', 'new york rangers', 'florida panthers', 'colorado avalanche', 'dallas stars'],
  },

  // ── 16. RUGBY UNION, AMERICAN FOOTBALL, TENNIS & CRICKET ──
  top_14: {
    id: 'top_14',
    name: 'Top 14 Rugby',
    shortName: 'Top 14',
    country: 'France',
    region: 'Europe',
    logoUrl: '',
    accentColor: '#0F172A',
    sport: 'rugby',
    providerAliases: ['top 14', 'top14', 'france top 14', 'french top 14', 'rugby top 14', 'lnr top 14'],
    clubSignatures: [
      'stade toulousain',
      'stade francais',
      'racing 92',
      'union bordeaux begles',
      'stade rochelais',
      'rc toulon',
      'asm clermont',
      'castres olympique',
      'montpellier herault',
      'lyon ou',
      'section paloise',
      'aviron bayonnais',
      'usa perpignan',
      'rc vannes',
    ],
  },
  nfl: {
    id: 'nfl',
    name: 'NFL Football',
    shortName: 'NFL',
    country: 'USA',
    region: 'North America',
    logoUrl: LEAGUE_EMBLEMS['nfl'],
    accentColor: '#013369',
    sport: 'american_football',
    providerAliases: ['nfl', 'nfl football', 'national football league'],
    clubSignatures: ['kansas city chiefs', 'san francisco 49ers', 'philadelphia eagles', 'dallas cowboys'],
  },
  tennis: {
    id: 'tennis',
    name: 'ATP & WTA Tennis Tour',
    shortName: 'ATP & WTA',
    country: 'Global',
    region: 'International',
    logoUrl: LEAGUE_EMBLEMS['tennis'],
    accentColor: '#10B981',
    sport: 'tennis',
    providerAliases: ['atp', 'wta', 'atp tour', 'wta tour', 'atp & wta tennis tour', 'davis cup', 'wimbledon'],
    clubSignatures: [],
  },
  cricket: {
    id: 'cricket',
    name: 'ICC World Cricket Championship',
    shortName: 'Cricket',
    country: 'Global',
    region: 'International',
    logoUrl: LEAGUE_EMBLEMS['cricket'],
    accentColor: '#08B3E5',
    sport: 'cricket',
    providerAliases: ['cricket', 'icc', 'icc world cricket', 'big bash league', 'ipl', 'wbbl'],
    clubSignatures: [],
  },
};

function extractQueryParam(url: string | null | undefined, paramName: string): string | null {
  if (!url || !url.includes('?')) return null;
  try {
    const queryString = url.split('?')[1];
    const params = new URLSearchParams(queryString);
    const val = params.get(paramName);
    if (!val || val === 'null' || val === 'undefined' || val.trim() === '') return null;
    return val.trim();
  } catch {
    return null;
  }
}

function extractLeagueFromDescription(desc: string | null | undefined): string | null {
  if (!desc) return null;
  const match = desc.match(/(?:🏆\s*League:\s*|League:\s*)([^\n\r]+)/i);
  if (match && match[1] && match[1].trim()) {
    return match[1].trim();
  }
  return null;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Matches short aliases using word boundaries so e.g. 'del' doesn't match 'Copa del Rey',
 * and 'isl' doesn't match 'Islanders'.
 */
function matchesAliasToken(normCand: string, rawAlias: string): boolean {
  const alias = normalizeText(rawAlias);
  if (!alias) return false;
  if (normCand === alias) return true;
  const words = alias.split(' ').length;
  if (alias.length <= 5 || words === 1) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\s)${escaped}(\\s|$)`).test(normCand);
  }
  return normCand.includes(alias);
}

/**
 * Detects EHF Handball / CEV Volleyball / FIBA Basketball / Champions Hockey League fixtures
 * mis-labeled under football "Champions League" in upstream feeds — every sport with its own
 * "Champions League"-branded competition collides here unless explicitly excluded.
 */
function isNonFootballChampionsCup(candLower: string, teamsLower: string): boolean {
  const combined = `${candLower} ${teamsLower}`;
  return (
    combined.includes('ehf') ||
    combined.includes('cev') ||
    combined.includes('handball') ||
    combined.includes('volleyball') ||
    combined.includes('vero volley') ||
    combined.includes('vakifbank') ||
    combined.includes('budowlani') ||
    combined.includes('asterix avo') ||
    combined.includes('paris st-cloud') ||
    combined.includes('magdeburg') ||
    combined.includes('vive kielce') ||
    combined.includes('dinamo bucuresti') ||
    combined.includes('fiba') ||
    combined.includes('basketball') ||
    combined.includes('hockey') ||
    candLower === 'champions league women'
  );
}

const NON_ENGLISH_PREMIER_TERMS = [
  'ukrain', 'egypt', 'kenya', 'fkf', 'ugand', 'turk', 'israel', 'azerbaijan', 'misli',
  'indian', 'russian', 'russia', 'belarus', 'scottish', 'scotland', 'welsh',
  'wales', 'canadian', 'canada', 'kazakh', 'irish', 'northern irish',
  'cambodia', 'singapore', 'bahrain', 'kuwait', 'oman', 'ghana', 'nigeria',
  'tanzania', 'ethiopia', 'bosnia', 'malta', 'faroe', 'armen', 'georgia',
  'thailand', 'bangladesh', 'hong kong', 'south africa', 'premiership', 'malays',
  'ukr 1', 'egy 1', 'ken 1', 'uga 1', 'rus 1', 'tur 1', 'rsa 1', 'sco 1', 'aze 1', 'isr 1',
];

export class CompetitionResolverService {
  private resolutionCache = new Map<string, ResolvedCompetition>();

  public resolveCompetition(input: CompetitionResolutionInput): ResolvedCompetition {
    const cacheKey = this.buildCacheKey(input);
    const cached = this.resolutionCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const resolved = this.executeResolution(input);
    this.resolutionCache.set(cacheKey, resolved);
    return resolved;
  }

  private buildCacheKey(input: CompetitionResolutionInput): string {
    return `${input.rawId || ''}|${input.rawName || ''}|${input.competition || ''}|${input.homeTeam || ''}|${input.awayTeam || ''}|${input.sport || ''}|${(input.genres || []).join(',')}|${input.description ? input.description.slice(0, 30) : ''}`;
  }

  private executeResolution(input: CompetitionResolutionInput): ResolvedCompetition {
    const posterLg = extractQueryParam(input.posterUrl, 'lg');
    const descLeague = extractLeagueFromDescription(input.description);

    const candidates = [
      posterLg,
      descLeague,
      input.competition,
      input.rawName,
      input.rawId,
      ...(input.genres || []),
    ].filter(Boolean) as string[];

    const combinedTeams = `${normalizeText(input.homeTeam || '')} ${normalizeText(input.awayTeam || '')}`.trim();
    const genreLower = (input.genres || []).join(' ').toLowerCase();
    const inputSportLower = (input.sport || '').toLowerCase();
    const isBasketballContext =
      inputSportLower === 'basketball' ||
      genreLower.includes('basketball') ||
      candidates.some(c => /fiba|basketball|euroleague|nba|wnbl|ncaaw|liga femenina|lf endesa|rapid league|tauihi|tipos sbl/i.test(c));
    const isHockeyContext =
      inputSportLower === 'hockey' ||
      inputSportLower === 'ice_hockey' ||
      genreLower.includes('hockey') ||
      candidates.some(c => /elitehockey|elite hockey/i.test(c));
    const isRugbyContext =
      inputSportLower === 'rugby' ||
      genreLower.includes('rugby') ||
      candidates.some(c => /top 14|top14|rugby|svns|six nations/i.test(c));

    // ── STAGE 1: DIRECT CANONICAL / ALIAS MATCHING ──
    for (const candidate of candidates) {
      const normCand = normalizeText(candidate);
      if (
        !normCand ||
        ['football', 'soccer', 'sports', 'global football', 'live sports', 'other', 'basketball', 'hockey', 'rugby'].includes(normCand)
      ) {
        continue;
      }

      // Check every canonical competition (ordered most-specific first)
      for (const comp of Object.values(CANONICAL_COMPETITIONS)) {
        // Guard DEL against non-hockey matches (e.g. Copa del Rey)
        if (comp.id === 'del') {
          if (normCand.includes('copa del') || normCand.includes('sol')) continue;
          if (inputSportLower === 'soccer' || inputSportLower === 'football') continue;
        }

        // Guard Norway EliteHockey so 'ehl' doesn't false-match European Handball/Football cups
        if (comp.id === 'norway_elitehockey' && normCand === 'ehl' && !isHockeyContext && !normCand.includes('norway')) {
          continue;
        }

        // Strict FIBA Basketball World Cup separation vs FIFA World Cup
        if (comp.id === 'fiba_world_cup') {
          const isFiba =
            normCand === 'fiba' ||
            normCand.includes('fiba') ||
            normCand.includes('basketball world cup') ||
            (isBasketballContext && (normCand.includes('world cup') || normCand.includes('qualif')));
          if (isFiba) {
            return this.buildResolved(comp);
          }
          continue;
        }

        // Strict FIFA World Cup separation (must NEVER swallow FIBA / basketball / U-17 / women / ski / generic world cups)
        if (comp.id === 'world_cup') {
          if (
            isBasketballContext ||
            isHockeyContext ||
            normCand.includes('17') ||
            normCand.includes('u20') ||
            normCand.includes('fiba') ||
            normCand.includes('basket') ||
            normCand.includes('rugby') ||
            normCand.includes('cricket') ||
            normCand.includes('ski') ||
            normCand.includes('big air') ||
            normCand.includes('women')
          ) {
            continue;
          }
        }

        // Strict separation: Saudi First Division vs Saudi Pro vs King Cup
        if (comp.id === 'saudi_first_division') {
          const isExplicitFirstDiv =
            normCand.includes('first division') ||
            normCand.includes('yelo') ||
            normCand.includes('ksa 2') ||
            normCand.includes('division 1') ||
            normCand.includes('division one') ||
            normCand === 'saudi 1st div';
          if (isExplicitFirstDiv) {
            return this.buildResolved(comp);
          }
          continue;
        }
        if (comp.id === 'saudi_pro') {
          const isExplicitPro =
            (normCand.includes('saudi') || matchesAliasToken(normCand, 'spl') || normCand.includes('ksa 1') || normCand.includes('roshn')) &&
            !normCand.includes('first') &&
            !normCand.includes('yelo') &&
            !normCand.includes('division') &&
            !normCand.includes('king');
          if (isExplicitPro) {
            return this.buildResolved(comp);
          }
          continue;
        }

        // Strict separation: FIFA U-17 vs Senior World Cup
        if (comp.id === 'fifa_u17') {
          const isU17 =
            normCand.includes('u17') ||
            normCand.includes('u 17') ||
            normCand.includes('under 17') ||
            normCand.includes('fifa world u17');
          if (isU17) {
            return this.buildResolved(comp);
          }
          continue;
        }

        // Strict separation: Regional / Foreign Premier Leagues MUST NEVER hit English Premier League
        if (comp.id === 'premier_league') {
          const hasForeignMarker = NON_ENGLISH_PREMIER_TERMS.some(term => normCand.includes(term));
          if (hasForeignMarker) continue;
        }

        // Strict separation: Russian Premier Liga vs Spanish Primera / Premier League
        if (comp.id === 'premier_liga') {
          const isRusLiga =
            normCand === 'premier liga' ||
            normCand === 'rus 1' ||
            normCand.includes('russian premier') ||
            normCand.includes('russia premier');
          if (isRusLiga) {
            return this.buildResolved(comp);
          }
          continue;
        }

        // Strict separation: Argentina Primera, LaLiga 2 & LF Endesa must never resolve to LaLiga EA Sports
        if (
          comp.id === 'la_liga' &&
          (normCand.includes('argentin') ||
            normCand.includes('paraguay') ||
            normCand.includes('femenina') ||
            normCand.includes('lf endesa') ||
            normCand.includes('laliga 2') ||
            normCand.includes('la liga 2') ||
            normCand.includes('hypermotion') ||
            normCand.includes('segunda') ||
            normCand === 'esp 2')
        ) {
          continue;
        }
        if (comp.id === 'serie_a' && (normCand.includes('serie b') || normCand === 'ita 2' || normCand.includes('brasileir'))) {
          continue;
        }
        if (
          comp.id === 'bundesliga' &&
          (normCand.includes('2 bundesliga') ||
            normCand.includes('bundesliga 2') ||
            normCand.includes('zweite') ||
            normCand.includes('austri') ||
            normCand === 'ger 2' ||
            normCand === 'aut 1')
        ) {
          continue;
        }
        if (comp.id === 'ligue_1' && (normCand.includes('ligue 2') || normCand === 'fra 2')) {
          continue;
        }
        if (comp.id === 'efl_championship' && (normCand.includes('league one') || normCand.includes('league two'))) {
          continue;
        }

        // Carabao Cup is very commonly labeled just "League Cup" by data sources (its generic,
        // unsponsored name) rather than "Carabao Cup"/"EFL Cup" - confirmed on-device: that bare
        // label was falling through Stage 1 entirely and landing on Premier League via Stage 2's
        // club-signature rescue instead, since Carabao Cup deliberately has no club signatures of
        // its own (see above). Scotland's own "League Cup" has no competition entry in this app at
        // all right now, so this is safe, but still guarded against a "scot(tish)" mention in case
        // one is ever added.
        if (
          comp.id === 'carabao_cup' &&
          normCand.includes('league cup') &&
          !normCand.includes('scot')
        ) {
          return this.buildResolved(comp);
        }

        // Strict separation: Champions Super League vs UEFA Champions League / CSL
        if (comp.id === 'champions_super_league') {
          if (normCand.includes('champions super league')) {
            return this.buildResolved(comp);
          }
          continue;
        }
        if (comp.id === 'champions_league') {
          const isNonUefa =
            normCand.includes('afc') ||
            normCand.includes('asian') ||
            normCand.includes('arab') ||
            normCand.includes('gulf') ||
            normCand.includes('caf') ||
            normCand.includes('concacaf') ||
            normCand.includes('elite') ||
            normCand.includes('two') ||
            normCand.includes('asia') ||
            normCand.includes('champions super league') ||
            isNonFootballChampionsCup(normCand, combinedTeams);
          if (isNonUefa) {
            continue;
          }
        }

        // Guard NBA / NHL against specific non-NBA / non-NHL leagues
        if (
          comp.id === 'nba' &&
          (normCand.includes('euroleague') ||
            normCand.includes('euro cup') ||
            normCand.includes('eurocup') ||
            normCand.includes('wnba') ||
            matchesAliasToken(normCand, 'nbl') ||
            normCand.includes('wnbl') ||
            normCand.includes('ncaaw') ||
            normCand.includes('femenina') ||
            normCand.includes('slovak') ||
            normCand.includes('tipos sbl') ||
            normCand.includes('rapid league') ||
            normCand.includes('tauihi') ||
            normCand.includes('fiba') ||
            normCand.includes('new zealand') ||
            normCand.includes('nz nbl'))
        ) {
          continue;
        }
        if (
          comp.id === 'nhl' &&
          (normCand.includes('mhl') ||
            normCand.includes('aihl') ||
            normCand.includes('australian ice') ||
            normCand.includes('icehl') ||
            normCand.includes('ice hockey league') ||
            normCand.includes('allsvenskan') ||
            normCand.includes('elitehockey') ||
            normCand.includes('norway elite') ||
            normCand.includes('khl') ||
            matchesAliasToken(normCand, 'del'))
        ) {
          continue;
        }

        const matchesCanonical =
          normCand === normalizeText(comp.name) ||
          normCand === normalizeText(comp.shortName) ||
          normCand === normalizeText(comp.id) ||
          comp.providerAliases.some(alias => matchesAliasToken(normCand, alias));

        if (matchesCanonical) {
          return this.buildResolved(comp);
        }
      }
    }

    // ── STAGE 2: CLUB SIGNATURE ANALYSIS ──
    if (combinedTeams.length > 2) {
      const sportFilter = inputSportLower;
      for (const comp of Object.values(CANONICAL_COMPETITIONS)) {
        if (!comp.clubSignatures || comp.clubSignatures.length === 0) continue;
        // Allow Malaysia Super League rescue even when upstream genre erroneously tags RUGBY
        const allowRugbySoccerRescue = sportFilter === 'rugby' && comp.id === 'malaysia_super_league';
        if (
          !allowRugbySoccerRescue &&
          sportFilter &&
          sportFilter !== 'other' &&
          sportFilter !== 'soccer' &&
          comp.sport !== sportFilter
        ) {
          continue;
        }

        const matchedClub = comp.clubSignatures.some(club => {
          const normClub = normalizeText(club);
          return matchesAliasToken(combinedTeams, normClub);
        });

        if (matchedClub) {
          if (comp.id === 'saudi_first_division') {
            const hasProPowerhouse = CANONICAL_COMPETITIONS.saudi_pro.clubSignatures.some(c =>
              matchesAliasToken(combinedTeams, normalizeText(c))
            );
            if (!hasProPowerhouse) {
              return this.buildResolved(comp);
            }
          } else {
            return this.buildResolved(comp);
          }
        }
      }
    }

    // ── STAGE 3: PROVIDER LEAGUE TEXT PRESERVATION ──
    // Preserve authentic unmapped competition names cleanly with NO FIFA WC26 logo substitution
    const preservedName = posterLg || descLeague || (
      input.competition &&
      !['football', 'soccer', 'sports', 'global football', 'live sports', 'other', 'basketball', 'hockey', 'rugby'].includes(input.competition.trim().toLowerCase())
        ? input.competition.trim()
        : null
    );
    if (preservedName && preservedName.trim().length > 1) {
      const cleanPreserved = preservedName.trim();
      const normPreserved = cleanPreserved.toLowerCase();
      const inferredSport =
        normPreserved.includes('malaysia super') || normPreserved.includes('k league')
          ? 'soccer'
          : input.sport && input.sport !== 'other'
          ? input.sport
          : isBasketballContext || normPreserved.includes('euroleague') || normPreserved.includes('eurocup') || normPreserved.includes('basket')
          ? 'basketball'
          : isHockeyContext || normPreserved.includes('hockey') || (normPreserved.includes('liga') && input.genres?.includes('HOCKEY')) || normPreserved.includes('shl') || normPreserved.includes('khl')
          ? 'hockey'
          : isRugbyContext
          ? 'rugby'
          : 'soccer';

      return {
        id: `custom_${normalizeText(cleanPreserved).replace(/\s+/g, '_')}`,
        name: cleanPreserved,
        shortName: cleanPreserved,
        country: input.country || 'International',
        region: 'Global',
        logoUrl: '',
        accentColor: '#7952FC',
        sport: inferredSport,
        isIdentified: true,
      };
    }

    // ── STAGE 4: GENUINE SPORT FALLBACK ──
    const sportName = input.sport && input.sport !== 'other' ? input.sport : 'soccer';
    return {
      id: sportName,
      name: sportName === 'soccer' || sportName === 'football' ? 'Football' : sportName === 'hockey' ? 'Ice Hockey' : sportName.charAt(0).toUpperCase() + sportName.slice(1),
      shortName: sportName === 'soccer' || sportName === 'football' ? 'Football' : sportName === 'hockey' ? 'Hockey' : sportName.toUpperCase(),
      country: 'Global',
      region: 'Global',
      logoUrl: '',
      accentColor: '#7952FC',
      sport: sportName,
      isIdentified: false,
    };
  }

  private buildResolved(comp: CanonicalCompetition): ResolvedCompetition {
    return {
      id: comp.id,
      name: comp.name,
      shortName: comp.shortName,
      country: comp.country,
      region: comp.region,
      logoUrl: comp.logoUrl || '',
      accentColor: comp.accentColor,
      sport: comp.sport,
      isIdentified: true,
    };
  }

  /**
   * Retrieves a canonical competition by its internal ID, slug, or alias.
   */
  public getCompetitionById(idOrAlias: string): CanonicalCompetition | undefined {
    if (!idOrAlias) return undefined;
    const raw = idOrAlias.toLowerCase().replace(/^(comp-|league-)/, '').trim();
    if (CANONICAL_COMPETITIONS[raw]) return CANONICAL_COMPETITIONS[raw];

    const aliasMap: Record<string, string> = {
      pl: 'premier_league',
      epl: 'premier_league',
      'premier-league': 'premier_league',
      'eng.1': 'premier_league',
      efl: 'efl_championship',
      championship: 'efl_championship',
      'efl-championship': 'efl_championship',
      'eng.2': 'efl_championship',
      'efl-league-one': 'efl_league_one',
      'league-one': 'efl_league_one',
      'eng.3': 'efl_league_one',
      'efl-league-two': 'efl_league_two',
      'league-two': 'efl_league_two',
      'eng.4': 'efl_league_two',
      ucl: 'champions_league',
      'champions-league': 'champions_league',
      uel: 'europa_league',
      'europa-league': 'europa_league',
      uecl: 'conference_league',
      'conference-league': 'conference_league',
      laliga: 'la_liga',
      'la-liga': 'la_liga',
      'laliga-2': 'laliga2',
      'esp.2': 'laliga2',
      seriea: 'serie_a',
      'serie-a': 'serie_a',
      'serie-b': 'serie_b',
      'ita.2': 'serie_b',
      'ger.2': 'bundesliga2',
      '2-bundesliga': 'bundesliga2',
      'aut.1': 'austrian_bundesliga',
      'austrian-bundesliga': 'austrian_bundesliga',
      ligue1: 'ligue_1',
      'ligue-1': 'ligue_1',
      'french-ligue-1': 'ligue_1',
      'fra.2': 'ligue2',
      'ligue-2': 'ligue2',
      'primeira-liga': 'primeira_liga',
      'por.1': 'primeira_liga',
      'scottish-premiership': 'scottish_premiership',
      'sco.1': 'scottish_premiership',
      'belgian-pro-league': 'belgian_pro_league',
      'bel.1': 'belgian_pro_league',
      'a-league': 'a_league',
      'aus.1': 'a_league',
      'conmebol.libertadores': 'libertadores',
      saudi_first: 'saudi_first_division',
      'saudi-first': 'saudi_first_division',
      'saudi-pro-league': 'saudi_pro',
      wc: 'world_cup',
      'world-cup': 'world_cup',
      'fifa-world-cup': 'world_cup',
      fiba: 'fiba_world_cup',
      'fiba-world-cup': 'fiba_world_cup',
      'fiba-basketball-world-cup': 'fiba_world_cup',
      j1: 'j1_league',
      'afc-champions-league': 'afc_champions_league',
      'caf-champions-league': 'caf_champions_league',
      'argentina-primera': 'argentina_primera',
      'liga-mx': 'liga_mx',
      'ukrainian-premier': 'ukrainian_premier',
      'ugandan-premier': 'ugandan_premier',
      'azerbaijan-premier': 'azerbaijan_premier',
      'azerbaijan-premier-league': 'azerbaijan_premier',
      'israeli-premier': 'israeli_premier',
      'israeli-premier-league': 'israeli_premier',
      'k-league': 'k_league',
      'k-league-1': 'k_league',
      'south-korea-k-league': 'k_league',
      'malaysia-super-league': 'malaysia_super_league',
      'turkish-super-lig': 'super_lig',
      'turkish-premier-league': 'super_lig',
      'russia-mhl': 'russia_mhl',
      'russian-mhl': 'russia_mhl',
      'hockey-allsvenskan': 'hockey_allsvenskan',
      'norway-elitehockey': 'norway_elitehockey',
      'womens-rapid-league': 'womens_rapid_league',
      'liga-femenina': 'liga_femenina',
      'top-14': 'top_14',
      top14: 'top_14',
      'slovak-basketball': 'slovak_basketball',
      'copa-paraguay': 'copa_paraguay',
      'premier-liga': 'premier_liga',
      'australian-ice-hockey-league': 'aihl',
      'champions-super-league': 'champions_super_league',
    };
    if (aliasMap[raw] && CANONICAL_COMPETITIONS[aliasMap[raw]]) {
      return CANONICAL_COMPETITIONS[aliasMap[raw]];
    }

    const resolved = this.resolveCompetition({ competition: idOrAlias });
    if (resolved.isIdentified && CANONICAL_COMPETITIONS[resolved.id]) {
      return CANONICAL_COMPETITIONS[resolved.id];
    }
    return undefined;
  }

  /**
   * Returns all supported canonical competitions.
   */
  public getAllCompetitions(): CanonicalCompetition[] {
    return Object.values(CANONICAL_COMPETITIONS);
  }
}

export const competitionResolverService = new CompetitionResolverService();
export default competitionResolverService;
