import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Dimensions,
  Image,
  ImageSourcePropType,
  LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, LucideIcon } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { useAppNavigation } from '../../navigation/NavigationContext';
import { FrostedBottomFade } from './FrostedBottomFade';

export interface HeroHeaderTopAction {
  icon: LucideIcon;
  onPress: () => void;
  active?: boolean;
  activeColor?: string;
  accessibilityLabel?: string;
}

interface ExtendedHeroHeaderProps {
  /** Verified real photograph (bundled require(...) or cached { uri }) or null for dark BALLIVE surface */
  heroSource: ImageSourcePropType | null;
  /** Center emblem slot (TeamCrest or CompetitionLogo rendered flat) */
  emblemComponent: React.ReactNode;
  /** Primary identity title (e.g. FC Barcelona, Premier League) */
  identityTitle: string;
  /** Contextual subtitle directly beneath identity title (e.g. England · 20 Clubs · Football) */
  identitySubtitle?: string;
  /** Optional metadata items below subtitle */
  metaComponent?: React.ReactNode;
  /** Follow pill action CTA */
  followButtonComponent?: React.ReactNode;
}

interface PinnedTopBarProps {
  overlineTitle: string;
  subtitle?: string;
  onBack?: () => void;
  onTitlePress?: () => void;
  rightAction?: HeroHeaderTopAction;
  /** Scroll Y animated value driving compact sticky bar opacity when scrolled past hero */
  scrollY: Animated.Value;
}

const INITIAL_SCREEN_WIDTH = Dimensions.get('window').width || 390;

/**
 * Sticky transparent top bar overlay at scrollY=0 that transitions smoothly
 * into `#0E0D14` with a feathered lower dissolve when scrolled down.
 */
export const HeroStickyTopBar: React.FC<PinnedTopBarProps> = ({
  overlineTitle,
  subtitle,
  onBack,
  onTitlePress,
  rightAction,
  scrollY,
}) => {
  const insets = useSafeAreaInsets();
  const { goBack } = useAppNavigation();

  const handleBack = () => {
    if (onBack) onBack();
    else goBack();
  };

  const backdropOpacity = scrollY.interpolate({
    inputRange: [24, 110],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const ActionIcon = rightAction?.icon;
  const pageBgColor = Colors.background || '#0E0D14';

  return (
    <View
      style={[styles.stickyContainer, { paddingTop: Math.max(insets.top, 10) + 4 }]}
      pointerEvents="box-none"
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFillObject, { opacity: backdropOpacity }]}
      >
        <LinearGradient
          colors={['rgba(24, 19, 40, 0.98)', 'rgba(18, 15, 29, 0.94)', pageBgColor]}
          locations={[0, 0.72, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFillObject}
        />
      </Animated.View>

      <View style={styles.topRow}>
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.topIconButton}
          onPress={handleBack}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={19} color="#FFFFFF" strokeWidth={2.4} />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={onTitlePress ? 0.75 : 1}
          disabled={!onTitlePress}
          onPress={onTitlePress}
          style={styles.titleContainer}
        >
          <Text style={styles.overlineText} numberOfLines={1}>
            {overlineTitle}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitleText} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </TouchableOpacity>

        {rightAction && ActionIcon ? (
          <TouchableOpacity
            activeOpacity={0.8}
            style={[
              styles.topIconButton,
              rightAction.active && styles.topIconButtonActive,
            ]}
            onPress={rightAction.onPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={rightAction.accessibilityLabel}
          >
            <ActionIcon
              size={18}
              color={
                rightAction.active
                  ? rightAction.activeColor || '#A58BFC'
                  : '#FFFFFF'
              }
              strokeWidth={2.3}
            />
          </TouchableOpacity>
        ) : (
          <View style={styles.topRightSpacer} />
        )}
      </View>
    </View>
  );
};

/**
 * Unified Full-Bleed Frosted Extended Hero Header
 *
 * Extends behind the translucent status bar with upper/middle photograph clarity
 * and melts smoothly into `#0E0D14` across the lower ~42% via FrostedBottomFade.
 */
export const ExtendedHeroHeader: React.FC<ExtendedHeroHeaderProps> = ({
  heroSource,
  emblemComponent,
  identityTitle,
  identitySubtitle,
  metaComponent,
  followButtonComponent,
}) => {
  const insets = useSafeAreaInsets();
  const topBarClearance = Math.max(insets.top, 10) + 4 + 44 + 14;
  const pageBgColor = Colors.background || '#0E0D14';

  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({
    width: INITIAL_SCREEN_WIDTH,
    height: 318,
  });

  const handleLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      if (Math.abs(width - dimensions.width) > 1 || Math.abs(height - dimensions.height) > 1) {
        setDimensions({ width: Math.round(width), height: Math.round(height) });
      }
    }
  };

  return (
    <View
      style={[styles.heroContainer, { paddingTop: topBarClearance }]}
      onLayout={handleLayout}
    >
      {/* Full-Bleed Backdrop Layer */}
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        {heroSource ? (
          <>
            <Image
              source={heroSource}
              style={StyleSheet.absoluteFillObject}
              resizeMode="cover"
            />
            {/* Top-to-mid readability scrim keeping team/league imagery recognizable while protecting white typography */}
            <LinearGradient
              colors={[
                'rgba(14, 13, 20, 0.50)',
                'rgba(18, 14, 30, 0.22)',
                'rgba(16, 13, 24, 0.44)',
              ]}
              locations={[0, 0.38, 0.78]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            <FrostedBottomFade
              source={heroSource}
              containerWidth={dimensions.width}
              containerHeight={dimensions.height}
              fadeFraction={0.44}
              minFadeHeight={88}
              destinationColor={pageBgColor}
            />
          </>
        ) : (
          <LinearGradient
            colors={['#261D40', '#1B1530', pageBgColor]}
            locations={[0, 0.54, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        )}
      </View>

      {/* Centered Identity Content inside same unified hero canvas */}
      <View style={styles.identityContent}>
        <View style={styles.emblemSlot}>{emblemComponent}</View>

        <Text style={styles.heroTitle} numberOfLines={2}>
          {identityTitle}
        </Text>

        {identitySubtitle ? (
          <Text style={styles.heroSubtitle} numberOfLines={1}>
            {identitySubtitle}
          </Text>
        ) : null}

        {metaComponent ? <View style={styles.metaSlot}>{metaComponent}</View> : null}

        {followButtonComponent ? <View style={styles.ctaSlot}>{followButtonComponent}</View> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  stickyContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  topRow: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
  },
  topIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(20, 16, 36, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconButtonActive: {
    backgroundColor: 'rgba(53, 37, 88, 0.88)',
  },
  topRightSpacer: {
    width: 36,
    height: 36,
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  overlineText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#D5CFE6',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  subtitleText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
    marginTop: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  heroContainer: {
    width: '100%',
    backgroundColor: Colors.background || '#0E0D14',
    paddingBottom: 38,
    marginBottom: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  identityContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 2,
  },
  emblemSlot: {
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.3,
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  heroSubtitle: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#EAE5FA',
    textAlign: 'center',
    marginBottom: 10,
    textShadowColor: 'rgba(0, 0, 0, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  metaSlot: {
    marginBottom: 14,
    alignItems: 'center',
  },
  ctaSlot: {
    alignItems: 'center',
  },
});

export default ExtendedHeroHeader;
