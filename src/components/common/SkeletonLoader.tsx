import React, { createContext, useContext, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  ViewStyle,
  StyleProp,
} from 'react-native';

const SkeletonPulseContext = createContext<Animated.Value | null>(null);

/**
 * Shared single-driver pulse container: drives an entire skeleton layout with ONE
 * Animated.loop instead of allocating dozens of concurrent timers per screen.
 */
export const SkeletonPulseGroup: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pulseAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.78,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  return (
    <SkeletonPulseContext.Provider value={pulseAnim}>
      {children}
    </SkeletonPulseContext.Provider>
  );
};

interface SkeletonProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonBox: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius = 10,
  style,
}) => {
  const sharedPulse = useContext(SkeletonPulseContext);
  const localPulse = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    if (sharedPulse) return;
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(localPulse, {
          toValue: 0.78,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(localPulse, {
          toValue: 0.35,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [sharedPulse, localPulse]);

  const opacity = sharedPulse || localPulse;

  return (
    <Animated.View
      style={[
        styles.skeletonBase,
        {
          width: width as any,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};

export const SkeletonCircle: React.FC<{ size?: number; style?: StyleProp<ViewStyle> }> = ({
  size = 40,
  style,
}) => (
  <SkeletonBox
    width={size}
    height={size}
    borderRadius={size / 2}
    style={style}
  />
);

/**
 * Restrained outer-container silhouette for horizontal/grid/full match cards.
 * Avoids visual noise (no scattered circles, mini score boxes, or nested dividers).
 */
export const MatchCardSkeleton: React.FC<{
  variant?: 'carousel' | 'grid' | 'full';
  style?: StyleProp<ViewStyle>;
}> = ({ variant = 'full', style }) => {
  const containerStyle =
    variant === 'carousel'
      ? styles.matchCarouselShell
      : variant === 'grid'
      ? styles.matchGridShell
      : styles.matchFullShell;

  return (
    <View style={[styles.outerCardShell, containerStyle, style]}>
      <SkeletonBox
        width="100%"
        height={variant === 'grid' ? 165 : 160}
        borderRadius={18}
        style={styles.outerSurfaceFill}
      />
      {/* Single restrained bottom bar hint mimicking match card bottom metadata */}
      <View style={styles.subtleBottomHintWrap}>
        <SkeletonBox width="42%" height={10} borderRadius={5} style={styles.subtleHintBar} />
      </View>
    </View>
  );
};

export const CategoryTileSkeleton: React.FC<{
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ width = 128, height = 80, style }) => (
  <View style={[styles.outerCardShell, { width, height, borderRadius: 12 }, style]}>
    <SkeletonBox width="100%" height={height} borderRadius={12} style={styles.outerSurfaceFill} />
  </View>
);

export const MatchDetailsSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <View style={styles.detailsContainer}>
      <SkeletonBox width="100%" height={224} borderRadius={0} style={styles.outerSurfaceFill} />
      <SkeletonBox
        width="100%"
        height={54}
        borderRadius={999}
        style={styles.detailsCapsuleShell}
      />
      <SkeletonBox
        width="100%"
        height={146}
        borderRadius={14}
        style={styles.detailsOverviewShell}
      />
    </View>
  </SkeletonPulseGroup>
);

export const DiscoverSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <View style={styles.discoverContainer}>
      {/* 1. Explore Competitions row silhouette */}
      <View style={styles.sectionHeaderRow}>
        <SkeletonBox width={152} height={16} borderRadius={8} />
        <SkeletonBox width={44} height={12} borderRadius={6} />
      </View>
      <View style={styles.horizontalRow}>
        {[0, 1, 2].map(idx => (
          <View key={idx} style={styles.exploreOuterShell}>
            <SkeletonBox width="100%" height={120} borderRadius={18} style={styles.outerSurfaceFill} />
            <View style={styles.subtleBottomHintCompactWrap}>
              <SkeletonBox width="58%" height={10} borderRadius={5} style={styles.subtleHintBar} />
            </View>
          </View>
        ))}
      </View>

      {/* 2. Sports Schedule section silhouette */}
      <View style={[styles.sectionHeaderRow, { marginTop: 26 }]}>
        <SkeletonBox width={136} height={16} borderRadius={8} />
        <SkeletonBox width={74} height={14} borderRadius={7} />
      </View>
      <View style={styles.scheduleTopShell}>
        <SkeletonBox width="100%" height={132} borderRadius={18} style={styles.outerSurfaceFill} />
      </View>
      <View style={styles.scheduleTwoUpRow}>
        <SkeletonBox width="48.5%" height={134} borderRadius={16} style={styles.outerSurfaceFill} />
        <SkeletonBox width="48.5%" height={134} borderRadius={16} style={styles.outerSurfaceFill} />
      </View>

      {/* 3. Popular Teams row silhouette */}
      <View style={[styles.sectionHeaderRow, { marginTop: 26 }]}>
        <SkeletonBox width={130} height={16} borderRadius={8} />
        <SkeletonBox width={46} height={12} borderRadius={6} />
      </View>
      <View style={styles.horizontalRow}>
        {[0, 1, 2].map(idx => (
          <View key={idx} style={styles.popularTeamOuterShell}>
            <SkeletonBox width="100%" height={136} borderRadius={20} style={styles.outerSurfaceFill} />
            <View style={styles.subtleBottomHintCompactWrap}>
              <SkeletonBox width="64%" height={10} borderRadius={5} style={styles.subtleHintBar} />
            </View>
          </View>
        ))}
      </View>
    </View>
  </SkeletonPulseGroup>
);

export const ScheduleSectionSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <View style={styles.scheduleSectionContainer}>
      <View style={styles.sectionHeaderRow}>
        <SkeletonBox width={136} height={16} borderRadius={8} />
        <SkeletonBox width={74} height={14} borderRadius={7} />
      </View>
      <SkeletonBox width="100%" height={132} borderRadius={18} style={styles.outerSurfaceFill} />
      <View style={styles.scheduleTwoUpRow}>
        <SkeletonBox width="48.5%" height={134} borderRadius={16} style={styles.outerSurfaceFill} />
        <SkeletonBox width="48.5%" height={134} borderRadius={16} style={styles.outerSurfaceFill} />
      </View>
      <SkeletonBox
        width="100%"
        height={110}
        borderRadius={16}
        style={[styles.outerSurfaceFill, { marginTop: 10 }]}
      />
    </View>
  </SkeletonPulseGroup>
);

/**
 * News screen skeleton: a large outer featured-image shell, compact category-pill
 * shells, and a handful of square-thumb + two-line rows — outer structure only,
 * no per-word text placeholders.
 */
export const NewsSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <View>
      <SkeletonBox width="100%" height={380} borderRadius={0} />

      <View style={styles.newsCategoryRow}>
        {[72, 92, 84, 68, 78].map((w, idx) => (
          <SkeletonBox key={idx} width={w} height={32} borderRadius={10} />
        ))}
      </View>

      <View style={styles.newsFeedList}>
        {[0, 1, 2, 3, 4].map(idx => (
          <View key={idx} style={styles.newsRowShell}>
            <SkeletonBox width={64} height={64} borderRadius={12} />
            <View style={styles.newsRowTextColumn}>
              <SkeletonBox width="88%" height={13} borderRadius={6} />
              <SkeletonBox width="60%" height={11} borderRadius={6} />
            </View>
          </View>
        ))}
      </View>
    </View>
  </SkeletonPulseGroup>
);

export const CompetitionOverviewSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <MatchCardSkeleton variant="full" style={{ marginBottom: 0 }} />
  </SkeletonPulseGroup>
);

export const TeamOverviewSkeleton: React.FC = () => (
  <SkeletonPulseGroup>
    <View style={styles.stackGap}>
      <SkeletonBox width="100%" height={92} borderRadius={16} style={styles.outerSurfaceFill} />
      <SkeletonBox width="100%" height={124} borderRadius={16} style={styles.outerSurfaceFill} />
    </View>
  </SkeletonPulseGroup>
);

export const FixturesListSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <SkeletonPulseGroup>
    <View style={styles.stackGap}>
      {Array.from({ length: count }).map((_, idx) => (
        <SkeletonBox
          key={idx}
          width="100%"
          height={68}
          borderRadius={14}
          style={styles.outerSurfaceFill}
        />
      ))}
    </View>
  </SkeletonPulseGroup>
);

const styles = StyleSheet.create({
  skeletonBase: {
    backgroundColor: '#211B36',
  },
  outerSurfaceFill: {
    backgroundColor: '#1B162E',
  },
  outerCardShell: {
    backgroundColor: '#151123',
    overflow: 'hidden',
    position: 'relative',
  },
  matchCarouselShell: {
    width: 250,
    height: 160,
    borderRadius: 18,
    marginRight: 14,
  },
  matchGridShell: {
    width: '100%',
    height: 165,
    borderRadius: 18,
  },
  matchFullShell: {
    width: '100%',
    height: 160,
    borderRadius: 18,
    marginBottom: 12,
  },
  subtleBottomHintWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 14,
  },
  subtleBottomHintCompactWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
  },
  subtleHintBar: {
    backgroundColor: '#2A2246',
  },
  detailsContainer: {
    paddingBottom: 24,
  },
  detailsCapsuleShell: {
    backgroundColor: '#1B162E',
    marginTop: 10,
    alignSelf: 'center',
    width: '92%',
  },
  detailsOverviewShell: {
    backgroundColor: '#1B162E',
    marginTop: 14,
    alignSelf: 'center',
    width: '92%',
  },
  discoverContainer: {
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 24,
  },
  scheduleSectionContainer: {
    paddingHorizontal: 20,
    marginTop: 26,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  horizontalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    overflow: 'hidden',
  },
  exploreOuterShell: {
    width: 156,
    height: 120,
    borderRadius: 18,
    backgroundColor: '#151123',
    overflow: 'hidden',
    position: 'relative',
  },
  popularTeamOuterShell: {
    width: 120,
    height: 136,
    borderRadius: 20,
    backgroundColor: '#151123',
    overflow: 'hidden',
    position: 'relative',
  },
  scheduleTopShell: {
    width: '100%',
    height: 132,
  },
  scheduleTwoUpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  newsCategoryRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  newsRowShell: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  newsRowTextColumn: {
    flex: 1,
    justifyContent: 'center',
    gap: 7,
  },
  newsFeedList: {
    paddingBottom: 8,
  },
  stackGap: {
    gap: 10,
  },
});
