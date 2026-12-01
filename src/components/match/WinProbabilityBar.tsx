import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity, ActivityIndicator } from 'react-native';
import { BarChart3 } from 'lucide-react-native';
import { TeamCrest } from '../common/TeamCrest';
import { getMatchupColors } from '../../utils/teamColorResolver';
import { getTeamAbbreviation } from '../../utils/teamAbbreviationResolver';
import { WinProbabilityResult } from '../../services/winProbabilityService';

export interface WinProbabilityBarProps {
  homeTeamId?: string;
  awayTeamId?: string;
  homeTeamName: string;
  awayTeamName: string;
  homeCrest?: string;
  awayCrest?: string;
  sport?: string;
  probabilityData?: WinProbabilityResult | null;
  isLoading?: boolean;
  minimal?: boolean;
  onHomePress?: () => void;
  onAwayPress?: () => void;
}

export const WinProbabilityBar: React.FC<WinProbabilityBarProps> = React.memo(({
  homeTeamId,
  awayTeamId,
  homeTeamName,
  awayTeamName,
  homeCrest,
  awayCrest,
  sport = 'soccer',
  probabilityData,
  isLoading = false,
  minimal = false,
  onHomePress,
  onAwayPress,
}) => {
  const homeAbbr = getTeamAbbreviation(homeTeamName);
  const awayAbbr = getTeamAbbreviation(awayTeamName);

  const { homeColor: homeFillColor, awayColor: awayFillColor } = getMatchupColors(
    homeTeamName,
    awayTeamName
  );
  const drawFillColor = '#1C1E24';

  const isAvailable = Boolean(probabilityData && probabilityData.isAvailable);

  const homePercent = isAvailable && probabilityData?.homePercent !== undefined
    ? probabilityData.homePercent
    : 0;
  const awayPercent = isAvailable && probabilityData?.awayPercent !== undefined
    ? probabilityData.awayPercent
    : 0;
  const drawPercent = isAvailable && probabilityData?.drawPercent !== undefined
    ? probabilityData.drawPercent
    : undefined;

  const isTwoWay = Boolean(probabilityData?.isTwoWay);

  // Preserve visual proportionality while ensuring narrow <22% segments have room for crest + scaled text
  const homeFlex = isTwoWay ? Math.max(homePercent, 18) : Math.max(homePercent, 23);
  const drawFlex = drawPercent !== undefined ? Math.max(drawPercent, 19) : 0;
  const awayFlex = isTwoWay ? Math.max(awayPercent, 18) : Math.max(awayPercent, 23);
  const crestSize = minimal ? 22 : 24;

  return (
    <View style={minimal ? styles.minimalContainer : styles.cardContainer}>
      {!minimal && (
        <View style={styles.headerRow}>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>LIVE WIN PROBABILITY</Text>
            <Text style={styles.headerSubtitle}>E X P L A I N E R</Text>
          </View>
        </View>
      )}

      {isLoading ? (
        <View style={[styles.loadingContainer, minimal && styles.minimalBarHeight]}>
          <ActivityIndicator size="small" color="#A58BFC" />
          <Text style={styles.loadingText}>Calculating match probability...</Text>
        </View>
      ) : isAvailable ? (
        <View style={minimal ? undefined : styles.barOuterWrapper}>
          <View style={[styles.barContainer, minimal && styles.barContainerMinimal]}>
            {/* Home Segment */}
            <TouchableOpacity
              activeOpacity={onHomePress ? 0.8 : 1}
              disabled={!onHomePress}
              onPress={onHomePress}
              style={[
                styles.segment,
                styles.homeSegment,
                { flex: homeFlex, backgroundColor: homeFillColor },
              ]}
            >
              <View style={styles.badgeWrapperLeft}>
                <TeamCrest
                  uri={homeCrest}
                  teamId={homeTeamId}
                  teamName={homeTeamName}
                  sport={sport}
                  size={crestSize}
                  containerStyle={[styles.crestContainer, { width: crestSize, height: crestSize }]}
                />
              </View>
              <Text
                style={styles.segmentText}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.68}
              >
                {homeAbbr} {homePercent.toFixed(1)}%
              </Text>
            </TouchableOpacity>

            {/* Draw Segment (Omitted for 2-way sports like Basketball/Hockey) */}
            {!isTwoWay && drawPercent !== undefined && (
              <View
                style={[
                  styles.segment,
                  styles.drawSegment,
                  { flex: drawFlex, backgroundColor: drawFillColor },
                ]}
              >
                <Text
                  style={styles.segmentText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.68}
                >
                  DRAW {drawPercent.toFixed(1)}%
                </Text>
              </View>
            )}

            {/* Away Segment */}
            <TouchableOpacity
              activeOpacity={onAwayPress ? 0.8 : 1}
              disabled={!onAwayPress}
              onPress={onAwayPress}
              style={[
                styles.segment,
                styles.awaySegment,
                { flex: awayFlex, backgroundColor: awayFillColor },
              ]}
            >
              <Text
                style={[styles.segmentText, styles.awaySegmentText]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.68}
              >
                {awayAbbr} {awayPercent.toFixed(1)}%
              </Text>
              <View style={styles.badgeWrapperRight}>
                <TeamCrest
                  uri={awayCrest}
                  teamId={awayTeamId}
                  teamName={awayTeamName}
                  sport={sport}
                  size={crestSize}
                  containerStyle={[styles.crestContainer, { width: crestSize, height: crestSize }]}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.unavailableContainer, minimal && styles.unavailableMinimal]}>
          <View style={styles.unavailableRow}>
            <BarChart3 size={15} color="#A098B5" strokeWidth={2} style={styles.unavailableIcon} />
            <Text style={styles.unavailableText} numberOfLines={1}>
              {minimal
                ? 'Win probability unavailable for this fixture'
                : 'Live win probability calculating or unavailable for this fixture'}
            </Text>
          </View>
        </View>
      )}

      {!minimal && isAvailable && probabilityData?.provider && (
        <View style={styles.providerRow}>
          <Text style={styles.providerText}>
            Source: {probabilityData.provider}
          </Text>
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#1E1730',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  minimalContainer: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  headerTitleGroup: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    fontFamily: Platform.select({ ios: 'System', android: 'sans-serif-condensed' }),
    textTransform: 'uppercase',
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '600',
    color: '#D8B4FE',
    letterSpacing: 4,
    marginTop: 2,
    fontFamily: Platform.select({ ios: 'System', android: 'sans-serif-medium' }),
  },
  barOuterWrapper: {
    width: '100%',
    paddingVertical: 2,
  },
  barContainer: {
    flexDirection: 'row',
    height: 44,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#161224',
    alignItems: 'stretch',
  },
  barContainerMinimal: {
    height: 42,
    borderRadius: 10,
  },
  minimalBarHeight: {
    height: 42,
    borderRadius: 10,
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    overflow: 'hidden',
    minWidth: 0,
  },
  homeSegment: {
    justifyContent: 'flex-start',
    paddingLeft: 6,
  },
  drawSegment: {
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  awaySegment: {
    justifyContent: 'flex-end',
    paddingRight: 6,
  },
  badgeWrapperLeft: {
    marginRight: 4,
    flexShrink: 0,
  },
  badgeWrapperRight: {
    marginLeft: 4,
    flexShrink: 0,
  },
  crestContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  segmentText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.15,
    flexShrink: 1,
    fontFamily: Platform.select({ ios: 'System', android: 'sans-serif-condensed' }),
  },
  awaySegmentText: {
    textAlign: 'right',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    backgroundColor: '#181424',
    borderRadius: 8,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#A098B5',
    fontWeight: '500',
  },
  unavailableContainer: {
    height: 44,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  unavailableMinimal: {
    height: 40,
    borderRadius: 10,
    borderWidth: 0,
    backgroundColor: '#161224',
  },
  unavailableRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unavailableIcon: {
    marginRight: 6,
  },
  unavailableText: {
    fontSize: 12,
    color: '#A098B5',
    fontWeight: '500',
  },
  providerRow: {
    alignItems: 'center',
    marginTop: 8,
  },
  providerText: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
});

export default WinProbabilityBar;
