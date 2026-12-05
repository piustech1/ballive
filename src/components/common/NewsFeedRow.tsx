import React, { useEffect, useRef } from 'react';
import { View, Text, Image, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { NewsArticle, getNewsCategoryMeta } from '../../constants/newsData';
import { formatRelativeTime } from '../../utils/newsFormatters';
import Colors from '../../theme/colors';

interface NewsFeedRowProps {
  article: NewsArticle;
  /** Staggers the entrance fade/slide so the feed doesn't pop in all at once. */
  index?: number;
  /** Whether this article is currently previewed in the featured header above. */
  isSelected?: boolean;
  onPress?: (article: NewsArticle) => void;
}

/**
 * Compact quick-update row: square image, headline, short description, and a
 * sport/competition/time meta line — the complete update is readable directly
 * from the feed. Tapping it previews the article in the header above (no
 * detail-page navigation); the current selection is shown via a subtle accent
 * bar and background tint, not a new icon or badge.
 */
export const NewsFeedRow: React.FC<NewsFeedRowProps> = React.memo(
  ({ article, index = 0, isSelected = false, onPress }) => {
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(8)).current;

    useEffect(() => {
      const delay = Math.min(index, 8) * 35;
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 260, delay, useNativeDriver: true }),
        Animated.timing(translateY, { toValue: 0, duration: 260, delay, useNativeDriver: true }),
      ]).start();
    }, [index, opacity, translateY]);

    const categoryMeta = getNewsCategoryMeta(article.category);

    return (
      <Animated.View style={{ opacity, transform: [{ translateY }] }}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => onPress?.(article)}
          style={[styles.row, isSelected && styles.rowSelected]}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={`${article.headline}. Preview in top story`}
        >
          {isSelected && <View style={[styles.selectedBar, { backgroundColor: categoryMeta.color }]} />}

          {article.image ? (
            <Image source={article.image} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={[styles.thumb, { backgroundColor: categoryMeta.color }]} />
          )}

          <View style={styles.textColumn}>
            <Text style={styles.headline} numberOfLines={2}>
              {article.headline}
            </Text>
            <Text style={styles.summary} numberOfLines={2}>
              {article.summary}
            </Text>
            <Text style={styles.meta} numberOfLines={1}>
              {categoryMeta.label} · {article.contextLabel} · {formatRelativeTime(article.publishedAt)}
            </Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

const THUMB_SIZE = 64;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 12,
  },
  rowSelected: {
    backgroundColor: 'rgba(255, 255, 255, 0.045)',
  },
  selectedBar: {
    position: 'absolute',
    left: 0,
    top: 8,
    bottom: 8,
    width: 3,
    borderRadius: 2,
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 12,
  },
  textColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  headline: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 18.5,
    marginBottom: 3,
  },
  summary: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    lineHeight: 16.5,
    marginBottom: 5,
  },
  meta: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
  },
});

export default NewsFeedRow;
