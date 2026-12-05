import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, FlatList, ListRenderItem, RefreshControl, StyleSheet } from 'react-native';
import Colors from '../theme/colors';
import { useNews } from '../hooks/useNews';
import { NewsArticle } from '../constants/newsData';
import { NewsFeaturedHeader } from '../components/common/NewsFeaturedHeader';
import { NewsCategoryFilterRow } from '../components/common/NewsCategoryFilterRow';
import { NewsFeedRow } from '../components/common/NewsFeedRow';
import { NewsSkeleton } from '../components/common/SkeletonLoader';
import { AppEmptyState } from '../components/common/AppEmptyState';
import { useProfile } from '../hooks/useProfile';

interface NewsScreenProps {
  isFocused?: boolean;
}

export const NewsScreen: React.FC<NewsScreenProps> = React.memo(({ isFocused = true }) => {
  const {
    featured,
    featuredLoading,
    category,
    setCategory,
    items,
    isLoading,
    isLoadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
  } = useNews();

  const { profile } = useProfile();

  // Personalisation: surface stories that genuinely mention a followed team or
  // competition first, without hiding general sports news. Matches on real
  // article text only (headline/summary/source) — never invents associations.
  const followedNames = useMemo(() => {
    const teamNames = Object.values(profile.followedTeamsMeta || {}).map(t => t.name.toLowerCase());
    const leagueNames = Object.values(profile.followedLeaguesMeta || {}).map(l => l.name.toLowerCase());
    return [...teamNames, ...leagueNames].filter(Boolean);
  }, [profile.followedTeamsMeta, profile.followedLeaguesMeta]);

  const displayedItems = useMemo(() => {
    if (followedNames.length === 0) return items;

    const followed: NewsArticle[] = [];
    const rest: NewsArticle[] = [];
    items.forEach(article => {
      const haystack = `${article.headline} ${article.summary} ${article.contextLabel}`.toLowerCase();
      const isRelevant = followedNames.some(name => haystack.includes(name));
      (isRelevant ? followed : rest).push(article);
    });
    return [...followed, ...rest];
  }, [items, followedNames]);

  // Tapping a feed item previews it in the header above instead of navigating away.
  // Reset back to the default featured story when the category changes or on refresh.
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  useEffect(() => {
    setSelectedArticle(null);
  }, [category]);

  const handleSelectArticle = useCallback((article: NewsArticle) => {
    setSelectedArticle(prev => (prev?.id === article.id ? prev : article));
  }, []);

  const handleRefresh = useCallback(() => {
    setSelectedArticle(null);
    refresh();
  }, [refresh]);

  const displayedStory = selectedArticle || featured;

  const handleEndReached = useCallback(() => {
    if (hasMore && !isLoadingMore) {
      loadMore();
    }
  }, [hasMore, isLoadingMore, loadMore]);

  const renderItem: ListRenderItem<NewsArticle> = useCallback(
    ({ item, index }) => (
      <NewsFeedRow
        article={item}
        index={index}
        isSelected={selectedArticle?.id === item.id}
        onPress={handleSelectArticle}
      />
    ),
    [selectedArticle, handleSelectArticle]
  );

  const keyExtractor = useCallback((item: NewsArticle) => item.id, []);

  const listHeader = useMemo(
    () => (
      <>
        <NewsFeaturedHeader story={displayedStory} loading={featuredLoading} />
        <NewsCategoryFilterRow selected={category} onSelect={setCategory} />
      </>
    ),
    [displayedStory, featuredLoading, category, setCategory]
  );

  if (isLoading && items.length === 0 && !error) {
    return (
      <View style={styles.container}>
        <NewsSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={displayedItems}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.4}
        onEndReached={handleEndReached}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={handleRefresh}
            tintColor={Colors.textSecondary}
          />
        }
        ListEmptyComponent={
          <AppEmptyState
            variant={error ? 'offline' : 'news'}
            title={error ? 'Something went wrong' : 'No news yet'}
            subtitle={
              error
                ? error
                : category === 'all'
                ? 'There are no published stories right now. Check back soon.'
                : 'No stories in this sport right now. Try another category.'
            }
            actionLabel={error ? 'Retry' : undefined}
            onAction={error ? handleRefresh : undefined}
          />
        }
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    paddingBottom: 28,
  },
});

export default NewsScreen;
