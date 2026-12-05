/**
 * BALLIVE News Service
 *
 * Backed by NewsAPI.org (https://newsapi.org). Exported function signatures are
 * the stable contract every screen/hook depends on — `fetchFeaturedStory` /
 * `fetchNewsFeed` — so swapping providers later (e.g. to an admin-authored
 * backend) only means rewriting this file's internals.
 *
 * NewsAPI has no concept of per-sport categories beyond a generic "sports"
 * bucket, so specific categories (ufc, formula1, nfl, nhl, wwe, ...) are
 * resolved via their `/v2/everything` search endpoint with a tuned query per
 * category; the "All" tab and the featured story use the editorially-ranked
 * `/v2/top-headlines?category=sports` feed instead.
 */
import { API_CONFIG } from '../config/api';
import { NewsArticle, NewsCategoryFilter, NewsCategorySlug } from '../constants/newsData';

export interface NewsFeedPage {
  data: NewsArticle[];
  nextCursor: string | null;
}

export interface FetchNewsFeedParams {
  category: NewsCategoryFilter;
  cursor?: string | null;
  limit?: number;
}

const PAGE_SIZE = 10;
const REQUEST_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 5 * 60 * 1000; // free-tier daily quota is small — don't re-hit the API every tab visit

interface NewsApiArticle {
  source: { id: string | null; name: string };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

interface NewsApiResponse {
  status: string;
  totalResults: number;
  articles: NewsApiArticle[];
  code?: string;
  message?: string;
}

/** Search query tuned per category — NewsAPI's /v2/everything requires a non-empty `q`. */
const CATEGORY_QUERY: Record<NewsCategorySlug, string> = {
  football: 'football OR soccer OR "premier league" OR "champions league"',
  basketball: 'basketball OR NBA',
  tennis: 'tennis OR ATP OR WTA',
  ufc: 'UFC OR MMA',
  formula1: '"Formula 1" OR F1 OR "grand prix"',
  nfl: 'NFL OR "American football"',
  nhl: 'NHL OR "ice hockey"',
  wwe: 'WWE OR wrestling',
};

/** Best-effort classification of an undifferentiated top-headlines article into one of our 8 category tabs. */
function inferCategory(text: string): NewsCategorySlug {
  const lower = text.toLowerCase();
  const order: NewsCategorySlug[] = ['ufc', 'formula1', 'nfl', 'nhl', 'wwe', 'basketball', 'tennis', 'football'];
  for (const slug of order) {
    const terms = CATEGORY_QUERY[slug]
      .split(' OR ')
      .map(t => t.replace(/"/g, '').toLowerCase());
    if (terms.some(term => lower.includes(term))) {
      return slug;
    }
  }
  return 'football';
}

function stripSourceSuffix(title: string, sourceName: string): string {
  const suffix = ` - ${sourceName}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

function toNewsArticle(raw: NewsApiArticle, fallbackCategory?: NewsCategorySlug): NewsArticle {
  const category = fallbackCategory || inferCategory(`${raw.title} ${raw.description || ''}`);
  return {
    id: raw.url,
    headline: stripSourceSuffix(raw.title, raw.source?.name || ''),
    summary: raw.description || '',
    image: raw.urlToImage ? { uri: raw.urlToImage } : null,
    category,
    contextLabel: raw.source?.name || 'BALLIVE News',
    publishedAt: raw.publishedAt ? new Date(raw.publishedAt).getTime() : Date.now(),
  };
}

interface CacheEntry {
  expiresAt: number;
  articles: NewsApiArticle[];
  totalResults: number;
}

const requestCache = new Map<string, CacheEntry>();

async function fetchWithTimeout(url: string): Promise<NewsApiResponse> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const json: NewsApiResponse = await res.json();
    if (!res.ok || json.status !== 'ok') {
      throw new Error(json.message || `NewsAPI request failed (${res.status})`);
    }
    return json;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchPage(cacheKey: string, url: string): Promise<CacheEntry> {
  const cached = requestCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached;
  }
  const json = await fetchWithTimeout(url);
  const entry: CacheEntry = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    articles: json.articles || [],
    totalResults: json.totalResults || 0,
  };
  requestCache.set(cacheKey, entry);
  return entry;
}

function buildTopHeadlinesUrl(page: number): string {
  const params = new URLSearchParams({
    category: 'sports',
    language: 'en',
    pageSize: String(PAGE_SIZE),
    page: String(page),
    apiKey: API_CONFIG.NEWS_API_KEY,
  });
  return `${API_CONFIG.NEWS_API_BASE_URL}/top-headlines?${params.toString()}`;
}

function buildEverythingUrl(category: NewsCategorySlug, page: number): string {
  const params = new URLSearchParams({
    q: CATEGORY_QUERY[category],
    language: 'en',
    sortBy: 'publishedAt',
    pageSize: String(PAGE_SIZE),
    page: String(page),
    apiKey: API_CONFIG.NEWS_API_KEY,
  });
  return `${API_CONFIG.NEWS_API_BASE_URL}/everything?${params.toString()}`;
}

/** Featured story: the newest article from the editorially-ranked "All" sports feed. */
export async function fetchFeaturedStory(): Promise<NewsArticle | null> {
  const entry = await fetchPage('top-headlines:p1', buildTopHeadlinesUrl(1));
  if (entry.articles.length === 0) return null;
  return toNewsArticle(entry.articles[0]);
}

export async function fetchNewsFeed({
  category,
  cursor = null,
}: FetchNewsFeedParams): Promise<NewsFeedPage> {
  const page = cursor ? Math.max(1, parseInt(cursor, 10) || 1) : 1;

  if (category === 'all') {
    const cacheKey = `top-headlines:p${page}`;
    const entry = await fetchPage(cacheKey, buildTopHeadlinesUrl(page));
    const data = entry.articles.map(a => toNewsArticle(a));
    const fetchedSoFar = page * PAGE_SIZE;
    const nextCursor = fetchedSoFar < entry.totalResults ? String(page + 1) : null;
    return { data, nextCursor };
  }

  const cacheKey = `everything:${category}:p${page}`;
  const entry = await fetchPage(cacheKey, buildEverythingUrl(category, page));
  const data = entry.articles.map(a => toNewsArticle(a, category));
  const fetchedSoFar = page * PAGE_SIZE;
  const nextCursor = fetchedSoFar < entry.totalResults ? String(page + 1) : null;
  return { data, nextCursor };
}
