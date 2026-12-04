/**
 * BALLIVE News Service
 *
 * MOCK IMPLEMENTATION: backed by src/constants/newsData.ts until the admin-managed
 * news backend exists (see Phase 1 investigation — no written-news or match-highlight
 * infrastructure currently exists anywhere in backend/app.py). The exported function
 * signatures below are the real contract: once a backend is ready, only the bodies of
 * `fetchFeaturedStory` / `fetchNewsFeed` need to change to call real endpoints — every
 * screen/hook consuming this service stays exactly the same.
 */
import { MOCK_NEWS, NewsArticle, NewsCategoryFilter } from '../constants/newsData';

export interface NewsFeedPage {
  data: NewsArticle[];
  nextCursor: string | null;
}

export interface FetchNewsFeedParams {
  category: NewsCategoryFilter;
  cursor?: string | null;
  limit?: number;
}

const PAGE_SIZE = 6;
const MOCK_NETWORK_DELAY_MS = 260;

function sortedByNewest(items: NewsArticle[]): NewsArticle[] {
  return [...items].sort((a, b) => b.publishedAt - a.publishedAt);
}

function delay<T>(value: T): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(value), MOCK_NETWORK_DELAY_MS));
}

/** Featured story: the most recent article flagged `isFeatured`, falling back to the latest published article. */
export async function fetchFeaturedStory(): Promise<NewsArticle | null> {
  const all = sortedByNewest(MOCK_NEWS);
  const featured = all.find(a => a.isFeatured);
  return delay(featured || all[0] || null);
}

export async function fetchNewsFeed({
  category,
  cursor = null,
  limit = PAGE_SIZE,
}: FetchNewsFeedParams): Promise<NewsFeedPage> {
  const filtered =
    category === 'all' ? MOCK_NEWS : MOCK_NEWS.filter(a => a.category === category);
  const sorted = sortedByNewest(filtered);

  const startIndex = cursor ? Math.max(0, parseInt(cursor, 10) || 0) : 0;
  const page = sorted.slice(startIndex, startIndex + limit);
  const nextIndex = startIndex + limit;
  const nextCursor = nextIndex < sorted.length ? String(nextIndex) : null;

  return delay({ data: page, nextCursor });
}
