import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { TVGlassNav, NAV_ITEMS } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { useNews } from '../../hooks/useNews';
import { NEWS_CATEGORIES, getNewsCategoryMeta, NewsArticle } from '../../constants/newsData';
import { formatRelativeTime } from '../../utils/newsFormatters';
import { subscribeTVKey } from '../tvKeyBus';

interface TVNewsScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

type SectionId = 'nav' | 'pills' | 'articles';

export const TVNewsScreen: React.FC<TVNewsScreenProps> = ({ activeTab, onSelectTab }) => {
  const { featured, category, setCategory, items } = useNews();
  const [selected, setSelected] = useState<NewsArticle | null>(null);
  const displayed = selected || featured;
  const displayedMeta = displayed ? getNewsCategoryMeta(displayed.category) : null;
  const { width, height } = useWindowDimensions();
  const heroHeight = Math.round(height * 0.42);

  const visibleArticles = useMemo(() => items.slice(0, 10), [items]);

  // Same JS-driven virtual focus pattern as TVHomeScreen — core RN never reports native
  // Android focus changes back to JS, and MainActivity.kt now fully consumes D-pad/select
  // keys before native focus search ever runs, so every TV screen must own this itself.
  const sections = useMemo(
    () => [
      { id: 'nav' as SectionId, count: NAV_ITEMS.length },
      { id: 'pills' as SectionId, count: NEWS_CATEGORIES.length },
      { id: 'articles' as SectionId, count: visibleArticles.length },
    ],
    [visibleArticles.length]
  );

  const [sectionIdx, setSectionIdx] = useState(0);
  // Defaults to this screen's own nav icon, not always index 0 (Home): a stray repeat 'select'
  // event landing right after mount — observed on-device, selecting the News/Profile icon can
  // briefly process the same press twice — would otherwise replay as "select Home" and instantly
  // bounce the user back out of the tab they just opened. Starting on the active tab's own icon
  // makes that replay a harmless no-op (switchTab already ignores reselecting the active tab).
  const [itemIdx, setItemIdx] = useState(() => Math.max(0, NAV_ITEMS.findIndex(i => i.key === activeTab)));
  const sectionsRef = useRef(sections);
  const sectionIdxRef = useRef(sectionIdx);
  sectionIdxRef.current = sectionIdx;
  const itemIdxRef = useRef(itemIdx);
  itemIdxRef.current = itemIdx;

  const scrollViewRef = useRef<ScrollView>(null);
  const articlesYRef = useRef<number | null>(null);

  const performSelectRef = useRef<() => void>(() => {});
  performSelectRef.current = () => {
    const section = sectionsRef.current[sectionIdxRef.current];
    if (!section) return;
    const idx = itemIdxRef.current;
    if (section.id === 'nav') {
      onSelectTab(NAV_ITEMS[idx].key);
    } else if (section.id === 'pills') {
      const cat = NEWS_CATEGORIES[idx];
      if (cat) {
        setCategory(cat.slug);
        setSelected(null);
      }
    } else if (section.id === 'articles') {
      const article = visibleArticles[idx];
      if (article) setSelected(article);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeTVKey(e => {
      if (e.type === 'select') {
        performSelectRef.current();
        return;
      }
      const { direction } = e;
      if (direction === 'left' || direction === 'right') {
        const count = sectionsRef.current[sectionIdxRef.current]?.count ?? 1;
        setItemIdx(prev => Math.max(0, Math.min(count - 1, prev + (direction === 'right' ? 1 : -1))));
      } else {
        const next = Math.max(
          0,
          Math.min(sectionsRef.current.length - 1, sectionIdxRef.current + (direction === 'down' ? 1 : -1))
        );
        setSectionIdx(next);
        setItemIdx(0);
      }
    });
    return unsubscribe;
  }, []);

  // Re-anchor by section id if the list reshapes under the user (e.g. article count changes).
  useEffect(() => {
    const prevId = sectionsRef.current[sectionIdxRef.current]?.id;
    sectionsRef.current = sections;
    if (!prevId) return;
    const newIdx = sections.findIndex(s => s.id === prevId);
    if (newIdx === -1) {
      setSectionIdx(0);
      setItemIdx(0);
    } else if (newIdx !== sectionIdxRef.current) {
      setSectionIdx(newIdx);
      setItemIdx(prev => Math.max(0, Math.min(sections[newIdx].count - 1, prev)));
    }
  }, [sections]);

  useEffect(() => {
    const section = sections[sectionIdx];
    if (!section) return;
    if (section.id === 'nav' || section.id === 'pills') {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } else if (section.id === 'articles' && articlesYRef.current !== null) {
      scrollViewRef.current?.scrollTo({ y: Math.max(0, articlesYRef.current - 12), animated: true });
    }
  }, [sectionIdx, sections]);

  const navFocusedIndex = sections[sectionIdx]?.id === 'nav' ? itemIdx : null;
  const pillsFocused = sections[sectionIdx]?.id === 'pills';
  const articlesFocused = sections[sectionIdx]?.id === 'articles';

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
            <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} focusedIndex={navFocusedIndex} />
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
          <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} focusedIndex={navFocusedIndex} />
        </View>
      )}

      <ScrollView ref={scrollViewRef} contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillRow}>
          {NEWS_CATEGORIES.map((cat, index) => (
            <TVFocusable
              key={cat.slug}
              style={[styles.pill, category === cat.slug && { backgroundColor: cat.color }]}
              focused={pillsFocused && itemIdx === index}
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

        <View onLayout={e => { articlesYRef.current = e.nativeEvent.layout.y; }}>
          {visibleArticles.map((article, index) => {
            const meta = getNewsCategoryMeta(article.category);
            const isSelected = selected?.id === article.id;
            return (
              <TVFocusable
                key={article.id}
                style={[styles.row, isSelected && styles.rowSelected]}
                focusedStyle={styles.rowFocused}
                focused={articlesFocused && itemIdx === index}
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
        </View>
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
