import React, { useCallback, useMemo } from 'react';
import { View, FlatList, ListRenderItem, RefreshControl, StyleSheet } from 'react-native';
import Colors from '../theme/colors';
import { useNews } from '../hooks/useNews';
import { NewsArticle } from '../constants/newsData';
import { NewsFeaturedHeader } from '../components/common/NewsFeaturedHeader';
import { NewsCategoryFilterRow } from '../components/common/NewsCategoryFilterRow';
import { NewsFeedRow } from '../components/common/NewsFeedRow';
import { NewsSkeleton } from '../components/common/SkeletonLoader';
import { AppEmptyState } from '../components/common/AppEmptyState';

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

  const handleEndReached = useCallback(() => {
    if (hasMore && !isLoadingMore) {
      loadMore();
    }
  }, [hasMore, isLoadingMore, loadMore]);

  const renderItem: ListRenderItem<NewsArticle> = useCallback(
    ({ item, index }) => <NewsFeedRow article={item} index={index} />,
    []
  );

  const keyExtractor = useCallback((item: NewsArticle) => item.id, []);

  const listHeader = useMemo(
    () => (
      <>
        <NewsFeaturedHeader story={featured} loading={featuredLoading} />
        <NewsCategoryFilterRow selected={category} onSelect={setCategory} />
      </>
    ),
    [featured, featuredLoading, category, setCategory]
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
        data={items}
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
            onRefresh={refresh}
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
            onAction={error ? refresh : undefined}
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
