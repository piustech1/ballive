import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NewsArticle, getNewsCategoryMeta } from '../../constants/newsData';
import { formatRelativeTime } from '../../utils/newsFormatters';
import { FrostedBottomFade } from './FrostedBottomFade';
import { SkeletonBox, SkeletonPulseGroup } from './SkeletonLoader';
import Colors from '../../theme/colors';

interface NewsFeaturedHeaderProps {
  story: NewsArticle | null;
  loading: boolean;
}

const FADE_FRACTION = 0.46;

/**
 * Full-bleed featured-story header: image extends from y=0 (behind the status bar),
 * sharp through its main area, dissolving into the page background via the same
 * FrostedBottomFade every other BALLIVE header uses. No separate rendering system.
 */
export const NewsFeaturedHeader: React.FC<NewsFeaturedHeaderProps> = React.memo(
  ({ story, loading }) => {
    const insets = useSafeAreaInsets();
    const { height: windowHeight } = useWindowDimensions();
    const headerHeight = Math.round(Math.min(Math.max(windowHeight * 0.42, 340), 460));

    const contentOpacity = useRef(new Animated.Value(0)).current;
    const contentTranslateY = useRef(new Animated.Value(14)).current;

    // Double-buffered so switching stories crossfades instead of popping: the
    // rendered story only updates once the fade-out completes.
    const [renderedStory, setRenderedStory] = useState<NewsArticle | null>(story);
    const hasMountedRef = useRef(false);

    useEffect(() => {
      if (loading) return;

      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        setRenderedStory(story);
        if (story) {
          Animated.parallel([
            Animated.timing(contentOpacity, {
              toValue: 1,
              duration: 360,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
            Animated.timing(contentTranslateY, {
              toValue: 0,
              duration: 360,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]).start();
        }
        return;
      }

      if (story?.id === renderedStory?.id) return;

      Animated.parallel([
        Animated.timing(contentOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(contentTranslateY, { toValue: 8, duration: 150, useNativeDriver: true }),
      ]).start(() => {
        setRenderedStory(story);
        contentTranslateY.setValue(14);
        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslateY, {
            toValue: 0,
            duration: 280,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading, story?.id]);

    if (loading) {
      return (
        <SkeletonPulseGroup>
          <View style={[styles.container, { height: headerHeight }]}>
            <SkeletonBox width="100%" height={headerHeight} borderRadius={0} />
          </View>
        </SkeletonPulseGroup>
      );
    }

    if (!renderedStory) {
      return null;
    }

    const categoryMeta = getNewsCategoryMeta(renderedStory.category);
    const topInset = Math.max(insets.top, 16);

    return (
      <View style={[styles.container, { height: headerHeight }]}>
        <Animated.View style={[StyleSheet.absoluteFillObject, { opacity: contentOpacity }]}>
          {renderedStory.image ? (
            <Image
              source={renderedStory.image}
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
              fadeDuration={0}
            />
          ) : (
            <View style={[StyleSheet.absoluteFillObject, { backgroundColor: categoryMeta.color }]} />
          )}

          {/* Subtle top safe-area feather keeping white status-bar icons legible */}
          <LinearGradient
            colors={['rgba(14, 13, 20, 0.4)', 'rgba(14, 13, 20, 0.1)', 'transparent']}
            locations={[0, 0.22, 0.46]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />

          {/* Bottom-weighted readability scrim so the headline reads cleanly over the photo */}
          <LinearGradient
            colors={['transparent', 'rgba(10, 9, 16, 0.32)', 'rgba(10, 9, 16, 0.86)']}
            locations={[0.3, 0.68, 1]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
        </Animated.View>

        <FrostedBottomFade fadeFraction={FADE_FRACTION} />

        <Animated.View
          style={[
            styles.content,
            {
              paddingTop: topInset,
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
            },
          ]}
        >
          <View style={[styles.topStoryPill, { backgroundColor: categoryMeta.color }]}>
            <Text style={styles.topStoryText}>TOP STORY</Text>
          </View>

          <Text style={styles.headline} numberOfLines={3}>
            {renderedStory.headline}
          </Text>
          <Text style={styles.summary} numberOfLines={2}>
            {renderedStory.summary}
          </Text>

          <Text style={styles.metaRow} numberOfLines={1}>
            {categoryMeta.label} · {renderedStory.contextLabel} · {formatRelativeTime(renderedStory.publishedAt)}
          </Text>
        </Animated.View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: Colors.background,
    position: 'relative',
    overflow: 'hidden',
  },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingBottom: 26,
    zIndex: 2,
  },
  topStoryPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 7,
    marginBottom: 12,
  },
  topStoryText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.8,
  },
  headline: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 27,
    marginBottom: 8,
  },
  summary: {
    fontSize: 13.5,
    fontWeight: '500',
    color: 'rgba(236, 233, 250, 0.84)',
    lineHeight: 19,
    marginBottom: 10,
  },
  metaRow: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(236, 233, 250, 0.68)',
  },
});

export default NewsFeaturedHeader;
