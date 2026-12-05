/**
 * BALLIVE Direct Cloud Network & API Configuration
 * Connects standalone mobile devices directly to high-availability cloud sports APIs.
 * Eliminates local machine / proxy dependencies.
 */

export const API_CONFIG = {
  // Upstream Sports Network Base & Anti-hotlink Referer
  DAG_SPORTS_BASE: 'https://dag.s-u.in',
  DAG_REFERER: 'https://s-u.in/',
  DAG_HEADERS: {
    'Referer': 'https://s-u.in/',
    'Origin': 'https://s-u.in',
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
  },

  // Official Football-Data.org API Token & Base URL
  FOOTBALL_DATA_API_KEY: 'db6d452d5dce48c88a43efdd50756687',
  FOOTBALL_DATA_BASE_URL: 'https://api.football-data.org/v4',

  // NewsAPI.org — real sports headlines for the News tab (Developer/free-tier key)
  NEWS_API_KEY: 'dd185634ad5049a9a623deec25d6d563',
  NEWS_API_BASE_URL: 'https://newsapi.org/v2',

  // CDN Live Events
  CDNLIVE_API: 'https://api.cdnlivetv.tv/api/v1/events/sports/?user=cdnlivetv&plan=free',

  // 24/7 Verified Football & Multi-Sport Broadcast Channels on DAG
  PRIORITY_CHANNELS: {
    PL: 'moviebay_sport_cdn_ch_xx_sky-sports-premier-league-fhd-uk',
    MAIN_EVENT: 'moviebay_sport_cdn_ch_xx_sky-sports-main-event-fhd-uk',
    FOOTBALL: 'moviebay_sport_cdn_ch_xx_sky-sports-football-fhd-uk',
    UCL: 'moviebay_sport_cdn_ch_xx_tnt-sports-1-fhd-uk',
    LALIGA: 'moviebay_sport_cdn_ch_xx_laliga-tv-fhd-uk',
    DAZN: 'moviebay_sport_cdn_ch_xx_dazn-la-liga-hd',
    SUPERSPORT: 'moviebay_sport_dlv_ch_414_supersport-premier-league',
    BEIN: 'moviebay_sport_cdn_ch_xx_bein-sports-hd-us',
    GOLAZO: 'moviebay_sport_cdn_ch_xx_cbs-sports-golazo-network-fhd-us',
    SKY_DE: 'moviebay_sport_cdn_ch_xx_sky-sport-premier-league-fhd-de',
    NBA: 'moviebay_sport_cdn_ch_xx_nba-tv-fhd-us',
    NBA_BACKUP: 'moviebay_sport_dlv_ch_404_nba-tv-usa',
    NHL: 'moviebay_sport_dami_247-nhl-network-29780',
    TENNIS: 'moviebay_sport_cdn_ch_xx_sky-sport-tennis-fhd-de',
  },

  // ESPN Open Real-time Public Sports APIs (Zero Auth, Free, Global)
  ESPN_BASE: 'https://site.api.espn.com/apis/site/v2/sports',
  ESPN_STANDINGS_BASE: 'https://site.api.espn.com/apis/v2/sports',

  // Request timeout
  REQUEST_TIMEOUT_MS: 8000,
};

/**
 * Resolves the optimal 24/7 high-availability broadcast channel ID for any competition or sport.
 */
export function getBroadcastChannelId(competition: string = '', sport: string = ''): string {
  const compLower = (competition || '').toLowerCase();
  const sportLower = (sport || '').toLowerCase();

  if (sportLower.includes('basketball') || compLower.includes('nba') || compLower.includes('nbl') || compLower.includes('fiba')) {
    return API_CONFIG.PRIORITY_CHANNELS.NBA;
  }
  if (sportLower.includes('hockey') || compLower.includes('nhl')) {
    return API_CONFIG.PRIORITY_CHANNELS.NHL;
  }
  if (sportLower.includes('tennis') || compLower.includes('atp') || compLower.includes('wta')) {
    return API_CONFIG.PRIORITY_CHANNELS.TENNIS;
  }

  // Soccer / Association Football
  // International Friendlies, FIFA, AFC, CAF, World Cup Qualifiers (e.g. Iran vs Palestine)
  if (
    compLower.includes('friendly') ||
    compLower.includes('fifa') ||
    compLower.includes('afc') ||
    compLower.includes('caf') ||
    compLower.includes('conmebol') ||
    compLower.includes('concacaf') ||
    compLower.includes('qualifier') ||
    compLower.includes('international')
  ) {
    return API_CONFIG.PRIORITY_CHANNELS.BEIN;
  }

  // English Football League (EFL Championship, League One, League Two, Carabao Cup)
  if (
    compLower.includes('efl') ||
    compLower.includes('championship') ||
    compLower.includes('league one') ||
    compLower.includes('league two') ||
    compLower.includes('carabao')
  ) {
    return API_CONFIG.PRIORITY_CHANNELS.FOOTBALL;
  }

  // Spain
  if (compLower.includes('laliga') || compLower.includes('spain') || compLower.includes('copa del rey')) {
    return API_CONFIG.PRIORITY_CHANNELS.LALIGA;
  }

  // UEFA European Tournaments
  if (compLower.includes('champions') || compLower.includes('ucl') || compLower.includes('europa') || compLower.includes('conference')) {
    return API_CONFIG.PRIORITY_CHANNELS.UCL;
  }

  // France (Ligue 1 & Ligue 2)
  if (compLower.includes('ligue 1') || compLower.includes('ligue 2')) {
    return API_CONFIG.PRIORITY_CHANNELS.BEIN;
  }

  // Italy
  if (compLower.includes('serie a') || compLower.includes('italy') || compLower.includes('coppa italia')) {
    return API_CONFIG.PRIORITY_CHANNELS.DAZN;
  }

  // English Premier League (Strictly exclude all non-English Premier Leagues)
  if (
    compLower.includes('epl') ||
    compLower.includes('eng.1') ||
    compLower.includes('english premier') ||
    compLower === 'premier league'
  ) {
    return API_CONFIG.PRIORITY_CHANNELS.PL;
  }

  // General Global Football (CBS Sports Golazo 24/7 Football Network)
  return API_CONFIG.PRIORITY_CHANNELS.GOLAZO;
}

/**
 * Detects competitions that have NO verified streaming broadcasts or are excluded from BALLIVE
 * (Formula 1, Motorsport, Combat Sports, unsupported regional women's cup feeds, etc.).
 */
export function isUnsupportedStreamingCompetition(competition?: string | null, title?: string | null): boolean {
  const comp = (competition || '').toLowerCase();
  const tit = (title || '').toLowerCase();
  const combined = `${comp} ${tit}`;

  // Formula 1 & Motorsport (completely removed from BALLIVE)
  if (
    /\b(f1|formula\s*1|formula\s*2|formula\s*3|motogp|moto2|moto3|nascar|indycar|motorsport|supercars|grand\s+prix)\b/i.test(
      combined
    ) ||
    comp === 'racing' ||
    combined.includes('lusail') ||
    combined.includes('abu dhabi grand prix') ||
    combined.includes('qatar grand prix')
  ) {
    return true;
  }

  // Combat Sports (Boxing, MMA, UFC, WWE, Bellator, PFL, BKFC - explicitly eliminated from BALLIVE)
  if (
    combined.includes('ufc') ||
    combined.includes('ultimate fighting') ||
    combined.includes('boxing') ||
    combined.includes('boxe') ||
    combined.includes('wbc') ||
    combined.includes('wba') ||
    combined.includes('ibf') ||
    combined.includes('wbo') ||
    combined.includes('wwe') ||
    combined.includes('mma') ||
    combined.includes('combat') ||
    combined.includes('bellator') ||
    combined.includes('pfl') ||
    combined.includes('bkfc') ||
    combined.includes('muay thai') ||
    combined.includes('kickboxing')
  ) {
    return true;
  }

  // Coupe de France (French Cup)
  if (
    combined.includes('coupe de france') ||
    combined.includes('french cup') ||
    combined.includes('fra.coupe_de_france') ||
    combined.includes('coupe_de_france')
  ) {
    return true;
  }

  // Première Ligue (France Women's First Division / D1 Arkema)
  if (
    combined.includes('première ligue') ||
    combined.includes('premiere ligue') ||
    combined.includes('arkema') ||
    combined.includes('fra.w.1')
  ) {
    return true;
  }

  // Liga F (Spain Women's First Division Football — preserve Liga Femenina Endesa basketball)
  if (
    (/\bliga f\b/i.test(combined) && !combined.includes('liga femenina')) ||
    combined.includes('esp.w.1') ||
    combined.includes('liga_f') ||
    combined.includes('primera división femenina') ||
    combined.includes('primera division femenina')
  ) {
    return true;
  }

  // NWSL (National Women's Soccer League - USA)
  if (
    combined.includes('nwsl') ||
    combined.includes('usa.nwsl') ||
    combined.includes('national women’s soccer') ||
    combined.includes("national women's soccer")
  ) {
    return true;
  }

  // Women's Super League (WSL - England)
  if (
    combined.includes("women's super league") ||
    combined.includes("womens super league") ||
    combined.includes('eng.w.1') ||
    (comp.includes('wsl') && !comp.includes('world surf'))
  ) {
    return true;
  }

  // Liga MX Femenil & generic Femenil (preserve Spanish Liga Femenina Endesa basketball!)
  if (
    combined.includes('liga mx femenil') ||
    combined.includes('mex.w.1') ||
    combined.includes('liga_mx_femenil') ||
    combined.includes('femenil') ||
    combined.includes('femenino') ||
    (/\bfemeni\b/i.test(combined) && !combined.includes('femenina'))
  ) {
    return true;
  }

  // Regional women's club football leagues with 0 broadcast presence on DAG
  if (
    combined.includes('w-league') ||
    combined.includes('fra.w') ||
    combined.includes('esp.w') ||
    combined.includes('eng.w') ||
    combined.includes('mex.w') ||
    (combined.includes("women's premier") && !combined.includes('rapid')) ||
    (combined.includes("womens premier") && !combined.includes('rapid')) ||
    combined.includes("women's championship") ||
    combined.includes("womens championship")
  ) {
    return true;
  }

  return false;
}

/**
 * Returns the primary cloud backend base URL.
 */
export async function getActiveBackendUrl(): Promise<string> {
  return API_CONFIG.DAG_SPORTS_BASE;
}
