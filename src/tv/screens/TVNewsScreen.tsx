import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TVGlassNav } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { useNews } from '../../hooks/useNews';
import { NEWS_CATEGORIES, getNewsCategoryMeta, NewsArticle } from '../../constants/newsData';
import { formatRelativeTime } from '../../utils/newsFormatters';

interface TVNewsScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

export const TVNewsScreen: React.FC<TVNewsScreenProps> = ({ activeTab, onSelectTab }) => {
  const { featured, category, setCategory, items } = useNews();
  const [selected, setSelected] = useState<NewsArticle | null>(null);
  const displayed = selected || featured;
  const displayedMeta = displayed ? getNewsCategoryMeta(displayed.category) : null;
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.round(height * 0.42);

  return (
    <View style={styles.container}>
      {displayed ? (
        <View style={[styles.hero, { height: heroHeight }]}>
          {displayed.image ? (
            <Image
              source={displayed.image}
              style={{ width, height: heroHeight }}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: displayedMeta?.color }]} />
          )}
          <LinearGradient
            colors={['transparent', 'rgba(14,13,20,0.55)', Colors.background]}
            locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={styles.navRow}>
            <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
          </View>
          <View style={styles.heroText}>
            <View style={[styles.topBadge, { backgroundColor: displayedMeta?.color }]}>
              <Text style={styles.topBadgeText}>{selected ? 'SELECTED' : 'TOP STORY'}</Text>
            </View>
            <Text style={styles.heroTitle} numberOfLines={2}>{displayed.headline}</Text>
            <Text style={styles.heroMeta}>
              {displayedMeta?.label} · {displayed.contextLabel} · {formatRelativeTime(displayed.publishedAt)}
            </Text>
          </View>
        </View>
      ) : (
        <View style={[styles.navRow, { position: 'relative' }]}>
          <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
        </View>
      )}

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
          {NEWS_CATEGORIES.map(cat => (
            <TVFocusable
              key={cat.slug}
              style={[styles.pill, category === cat.slug && { backgroundColor: cat.color }]}
              onPress={() => {
                setCategory(cat.slug);
                setSelected(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={cat.label}
            >
              <Text style={[styles.pillText, category === cat.slug && styles.pillTextActive]}>{cat.label}</Text>
            </TVFocusable>
          ))}
        </ScrollView>

        {items.slice(0, 10).map((article, index) => {
          const meta = getNewsCategoryMeta(article.category);
          const isSelected = selected?.id === article.id;
          return (
            <TVFocusable
              key={article.id}
              style={[styles.row, isSelected && styles.rowSelected]}
              focusedStyle={styles.rowFocused}
              onPress={() => setSelected(article)}
              accessibilityRole="button"
              accessibilityLabel={article.headline}
            >
              {article.image ? (
                <Image
                  source={article.image}
                  style={styles.thumb}
                  resizeMode="cover"
                  resizeMethod="resize"
                  fadeDuration={0}
                />
              ) : (
                <View style={[styles.thumb, { backgroundColor: meta.color }]} />
              )}
              <View style={styles.rowText}>
                <Text style={styles.headline} numberOfLines={2}>{article.headline}</Text>
                <Text style={styles.summary} numberOfLines={2}>{article.summary}</Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {meta.label} · {article.contextLabel} · {formatRelativeTime(article.publishedAt)}
                </Text>
              </View>
            </TVFocusable>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  hero: {
    height: '42%',
    position: 'relative',
    overflow: 'hidden',
  },
  navRow: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingTop: TV_SAFE_MARGIN * 0.6,
  },
  heroText: {
    position: 'absolute',
    left: TV_SAFE_MARGIN,
    right: TV_SAFE_MARGIN,
    bottom: 28,
  },
  topBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 7,
    marginBottom: 10,
  },
  topBadgeText: {
    fontSize: TVType.micro,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroTitle: {
    fontSize: TVType.title,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 8,
    maxWidth: '70%',
  },
  heroMeta: {
    fontSize: TVType.caption,
    color: '#C9BBFF',
  },
  body: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingTop: 20,
    paddingBottom: TV_SAFE_MARGIN,
  },
  pillRow: {
    gap: 10,
    paddingBottom: 20,
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  pillText: {
    fontSize: TVType.caption,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 6,
  },
  rowSelected: {
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  rowFocused: {
    borderRadius: 12,
  },
  thumb: {
    width: 100,
    height: 100,
    borderRadius: 10,
  },
  rowText: {
    flex: 1,
  },
  headline: {
    fontSize: TVType.bodySmall,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  summary: {
    fontSize: TVType.caption,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  meta: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: Colors.textMuted,
  },
});

export default TVNewsScreen;
