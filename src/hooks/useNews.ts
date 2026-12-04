import { useCallback, useEffect, useRef, useState } from 'react';
import { NewsArticle, NewsCategoryFilter } from '../constants/newsData';
import { fetchFeaturedStory, fetchNewsFeed } from '../services/newsService';

interface CachedPage {
  items: NewsArticle[];
  nextCursor: string | null;
}

interface FeedState {
  items: NewsArticle[];
  nextCursor: string | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
}

const INITIAL_FEED_STATE: FeedState = {
  items: [],
  nextCursor: null,
  loading: true,
  loadingMore: false,
  error: null,
};

/**
 * Manages the News screen's featured story + category feed: per-category in-memory
 * caching (switching categories back and forth never re-fetches), stale-response
 * cancellation when the category changes mid-flight, and cursor-based pagination.
 */
export function useNews() {
  const [featured, setFeatured] = useState<NewsArticle | null>(null);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [category, setCategory] = useState<NewsCategoryFilter>('all');
  const [feedState, setFeedState] = useState<FeedState>(INITIAL_FEED_STATE);

  const cacheRef = useRef<Map<NewsCategoryFilter, CachedPage>>(new Map());
  const requestIdRef = useRef(0);

  const loadCategory = useCallback(async (cat: NewsCategoryFilter, opts?: { force?: boolean }) => {
    const cached = cacheRef.current.get(cat);
    if (cached && !opts?.force) {
      setFeedState({
        items: cached.items,
        nextCursor: cached.nextCursor,
        loading: false,
        loadingMore: false,
        error: null,
      });
      return;
    }

    const myRequestId = ++requestIdRef.current;
    setFeedState(prev => ({ ...prev, loading: true, error: null }));

    try {
      const page = await fetchNewsFeed({ category: cat, cursor: null });
      if (myRequestId !== requestIdRef.current) return; // a newer category selection superseded this
      cacheRef.current.set(cat, { items: page.data, nextCursor: page.nextCursor });
      setFeedState({
        items: page.data,
        nextCursor: page.nextCursor,
        loading: false,
        loadingMore: false,
        error: null,
      });
    } catch {
      if (myRequestId !== requestIdRef.current) return;
      setFeedState(prev => ({
        ...prev,
        loading: false,
        error: 'Unable to load news right now.',
      }));
    }
  }, []);

  useEffect(() => {
    loadCategory(category);
  }, [category, loadCategory]);

  useEffect(() => {
    let isMounted = true;
    setFeaturedLoading(true);
    fetchFeaturedStory()
      .then(story => {
        if (isMounted) setFeatured(story);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setFeaturedLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const loadMore = useCallback(async () => {
    const cached = cacheRef.current.get(category);
    if (!cached?.nextCursor || feedState.loadingMore || feedState.loading) return;

    const myRequestId = requestIdRef.current;
    setFeedState(prev => ({ ...prev, loadingMore: true }));

    try {
      const page = await fetchNewsFeed({ category, cursor: cached.nextCursor });
      if (myRequestId !== requestIdRef.current) return;
      const merged = [...cached.items, ...page.data];
      cacheRef.current.set(category, { items: merged, nextCursor: page.nextCursor });
      setFeedState({
        items: merged,
        nextCursor: page.nextCursor,
        loading: false,
        loadingMore: false,
        error: null,
      });
    } catch {
      if (myRequestId !== requestIdRef.current) return;
      setFeedState(prev => ({ ...prev, loadingMore: false }));
    }
  }, [category, feedState.loadingMore, feedState.loading]);

  const refresh = useCallback(() => {
    cacheRef.current.delete(category);
    return loadCategory(category, { force: true });
  }, [category, loadCategory]);

  return {
    featured,
    featuredLoading,
    category,
    setCategory,
    items: feedState.items,
    isLoading: feedState.loading,
    isLoadingMore: feedState.loadingMore,
    error: feedState.error,
    hasMore: feedState.nextCursor !== null,
    loadMore,
    refresh,
  };
}

export default useNews;
