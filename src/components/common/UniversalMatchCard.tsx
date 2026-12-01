import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Bookmark } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { LiveMatch } from '../../constants/mockData';
import { DiscoverMatchup } from '../../constants/discoverData';
import { CompetitionLogo } from './CompetitionLogo';
import { MatchArtworkBackground } from './MatchArtworkBackground';
import { TeamCrest } from './TeamCrest';
import { getTeamCrest, DEFAULT_CREST } from '../../utils/teamCrestResolver';
import {
  resolveSportBackground,
  isVerifiedEventImage,
} from '../../utils/sportBackgroundResolver';
import { normalizeMatchStatus, formatKickoffEAT, formatMatchSchedule } from '../../utils/matchStatus';
import { theSportsDbService } from '../../services/theSportsDbService';
import { savedMatchesService } from '../../services/savedMatchesService';
import {
  isCombatSport,
  cleanEventTitle,
} from '../../utils/sportClassifier';

export type UniversalMatchItem = LiveMatch | DiscoverMatchup;

export interface UniversalMatchCardProps {
  match: UniversalMatchItem;
  layout?: 'carousel' | 'grid' | 'featured' | 'full';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  rightAction?: React.ReactNode;
  showBookmark?: boolean;
  showScoreBadge?: boolean;
  isSaved?: boolean;
  onToggleSave?: () => void;
}

/**
 * Normalizes any match item into a consistent, authoritative view model.
 */
function normalizeMatchItem(item: UniversalMatchItem) {
  const isDiscover = typeof item.homeTeam === 'object';

  const homeTeamName = isDiscover
    ? (item.homeTeam as any).name || ''
    : (item.homeTeam as string) || '';

  const awayTeamName = isDiscover
    ? (item.awayTeam as any).name || ''
    : (item.awayTeam as string) || '';

  const homeTeamId = isDiscover
    ? (item.homeTeam as any).id
    : (item as any).homeTeamId;

  const awayTeamId = isDiscover
    ? (item.awayTeam as any).id
    : (item as any).awayTeamId;

  const homeCrest = isDiscover
    ? (item.homeTeam as any).crestUrl || (item as any).homeBadge || getTeamCrest(homeTeamName, item.sport)
    : (item as any).homeBadge || getTeamCrest(homeTeamName, item.sport);

  const awayCrest = isDiscover
    ? (item.awayTeam as any).crestUrl || (item as any).awayBadge || getTeamCrest(awayTeamName, item.sport)
    : (item as any).awayBadge || getTeamCrest(awayTeamName, item.sport);

  const rawHomeScore = isDiscover
    ? (item.homeTeam as any).score
    : (item as LiveMatch).score?.home;

  const rawAwayScore = isDiscover
    ? (item.awayTeam as any).score
    : (item as LiveMatch).score?.away;

  // Authoritative Match Status Normalization
  const statusInfo = normalizeMatchStatus({
    rawStatus: item.status,
    state: (item as any).state,
    minute: item.minute,
    playTime: item.playTime,
    shortDetail: (item as any).kickoffTime || (item as any).time,
    kickoffDate: (item as any).rawDate,
    sport: item.sport,
    completed: item.status === 'FT' || (item as any).state === 'post',
  });

  const { status, isLive, isUpcoming, isFinished, minute, playTime, displayStatus } = statusInfo;

  // Real scores: zero if upcoming, authoritative score if live or completed
  const homeScore = isUpcoming ? 0 : (rawHomeScore ?? 0);
  const awayScore = isUpcoming ? 0 : (rawAwayScore ?? 0);

  const rawComp = item.competition || 'Sports Match';
  const competition = cleanEventTitle(rawComp, item.sport);
  const competitionLogo = (item as any).competitionLogo || undefined;

  const rawImage =
    (item as any).imageUrl ||
    (item as any).matchBannerUrl ||
    (item as any).poster ||
    null;

  const sport = item.sport;
  // Resolve authentic sport backdrop with multi-sport and team detection
  const backdropUrl = resolveSportBackground(
    sport,
    competition,
    rawImage,
    homeTeamName,
    awayTeamName,
    item.id
  );

  const rawScheduleRef = (item as any).rawDate || (item as any).kickoffTimestamp;
  const schedInfo = rawScheduleRef ? formatMatchSchedule(rawScheduleRef) : null;
  const rawKickoff =
    item.kickoffTime ||
    (item as any).time ||
    (item as any).kickoffDate ||
    'Upcoming';
  const itemDate = ((item as any).kickoffDate || '').trim();

  let kickoffTime = rawKickoff;
  if (isUpcoming) {
    if (schedInfo && schedInfo.fullKickoff !== 'Upcoming') {
      kickoffTime = schedInfo.dateLabel === 'Today' ? schedInfo.timeEAT : schedInfo.fullKickoff;
    } else {
      const formattedTime = rawKickoff.includes('EAT') ? rawKickoff : formatKickoffEAT(rawKickoff);
      if (
        itemDate &&
        itemDate.toLowerCase() !== 'today' &&
        itemDate.toLowerCase() !== 'upcoming' &&
        !formattedTime.toLowerCase().includes(itemDate.toLowerCase())
      ) {
        kickoffTime = `${itemDate} · ${formattedTime}`;
      } else {
        kickoffTime = formattedTime;
      }
    }
  }

  const isCombat = isCombatSport(sport, competition);
  const cleanAway = awayTeamName.trim().toLowerCase();
  const isPlaceholderOpponent =
    !cleanAway ||
    [
      'opponent',
      'tbd',
      'tba',
      'unknown',
      'none',
      'red corner',
      'blue corner',
    ].includes(cleanAway);

  return {
    id: item.id,
    competition,
    competitionLogo,
    status,
    isLive,
    isUpcoming,
    isFinished,
    minute,
    playTime: playTime || (isLive ? (minute > 0 ? `${minute}'` : 'LIVE') : undefined),
    displayStatus,
    homeTeamName,
    awayTeamName,
    homeTeamId,
    awayTeamId,
    homeCrest: homeCrest || DEFAULT_CREST,
    awayCrest: awayCrest || DEFAULT_CREST,
    homeScore,
    awayScore,
    kickoffTime,
    backdropUrl,
    sport,
    isCombat,
    isPlaceholderOpponent,
  };
}

const UniversalMatchCardComponent: React.FC<UniversalMatchCardProps> = ({
  match,
  layout = 'carousel',
  onPress,
  style,
  rightAction,
  showBookmark = true,
  showScoreBadge = false,
  isSaved: isSavedProp,
  onToggleSave,
}) => {
  const m = useMemo(() => normalizeMatchItem(match), [match]);

  const [localIsSaved, setLocalIsSaved] = useState(() =>
    isSavedProp !== undefined ? isSavedProp : savedMatchesService.isMatchSaved(m.id)
  );

  useEffect(() => {
    if (isSavedProp !== undefined) {
      setLocalIsSaved(prev => (prev === isSavedProp ? prev : isSavedProp));
      return;
    }
    const next = savedMatchesService.isMatchSaved(m.id);
    setLocalIsSaved(prev => (prev === next ? prev : next));
    const unsubscribe = savedMatchesService.subscribe(() => {
      const updated = savedMatchesService.isMatchSaved(m.id);
      setLocalIsSaved(prev => (prev === updated ? prev : updated));
    });
    return unsubscribe;
  }, [isSavedProp, m.id]);

  const [resolvedArtwork, setResolvedArtwork] = useState<string | null>(() => {
    const cached = theSportsDbService.getCachedArtwork(m.homeTeamName, m.awayTeamName, m.sport, m.competition, m.id);
    if (cached) return cached;
    if (isVerifiedEventImage(m.backdropUrl)) return m.backdropUrl;
    return null;
  });

  useEffect(() => {
    // If artwork is already verified or cached, skip subscribing to avoid listener overhead
    if (resolvedArtwork && isVerifiedEventImage(resolvedArtwork)) {
      return;
    }

    const key = theSportsDbService.buildCacheKey(m.homeTeamName, m.awayTeamName, m.sport, m.competition, m.id);
    if (!key) return;

    const cached = theSportsDbService.getCachedArtwork(m.homeTeamName, m.awayTeamName, m.sport, m.competition, m.id);
    if (cached && cached !== resolvedArtwork) {
      setResolvedArtwork(cached);
      return;
    }

    const unsubscribe = theSportsDbService.subscribe((eventKey, url) => {
      const baseKey = theSportsDbService.buildCacheKey(m.homeTeamName, m.awayTeamName);
      if ((eventKey === key || eventKey === baseKey) && url) {
        setResolvedArtwork(url);
      }
    });

    return () => unsubscribe();
  }, [m.homeTeamName, m.awayTeamName, m.sport, m.competition, m.id, resolvedArtwork]);

  // Layout sizing
  const layoutContainerStyle =
    layout === 'grid'
      ? styles.gridContainer
      : layout === 'featured'
      ? styles.featuredContainer
      : layout === 'full'
      ? styles.fullContainer
      : styles.carouselContainer;

  const liveBadgeLabel = m.playTime
    ? (m.playTime.toUpperCase().includes('LIVE') ? m.playTime.toUpperCase() : `${m.playTime} LIVE`)
    : m.minute > 0
    ? `${m.minute}' LIVE`
    : 'LIVE';
  const showCardScore = showScoreBadge && !m.isCombat;
  const ftBadgeLabel = showCardScore ? `${m.homeScore}-${m.awayScore} · FT` : 'FT';

  const cardInnerContent = (
    <View style={styles.topRow}>
      <View style={[styles.compBadge, layout === 'grid' && styles.compBadgeGrid]}>
        <CompetitionLogo
          competitionId={m.competition}
          uri={m.competitionLogo}
          sport={m.sport}
          size={17}
          containerStyle={{ marginRight: 5 }}
        />
        <Text style={styles.competitionText} numberOfLines={1}>
          {m.competition}
        </Text>
      </View>

      <View style={styles.topRightGroup}>
        {m.isLive ? (
          <View style={[styles.liveBadge, layout === 'grid' && styles.upcomingBadgeGrid]}>
            <View style={styles.livePulseDot} />
            <Text
              style={[styles.liveBadgeText, showCardScore && layout === 'grid' && styles.upcomingBadgeTextGrid]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.76}
            >
              {showCardScore ? `${m.homeScore}-${m.awayScore} · LIVE` : liveBadgeLabel}
            </Text>
          </View>
        ) : m.isFinished ? (
          <View style={[styles.ftBadge, layout === 'grid' && styles.upcomingBadgeGrid]}>
            <Text
              style={[styles.ftBadgeText, showCardScore && layout === 'grid' && styles.upcomingBadgeTextGrid]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.76}
            >
              {ftBadgeLabel}
            </Text>
          </View>
        ) : (
          <View style={[styles.upcomingBadge, layout === 'grid' && styles.upcomingBadgeGrid]}>
            <Text
              style={[styles.upcomingBadgeText, layout === 'grid' && styles.upcomingBadgeTextGrid]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
            >
              {m.kickoffTime || 'UPCOMING'}
            </Text>
          </View>
        )}

        {showBookmark && (
          <TouchableOpacity
            style={[styles.bookmarkBtn, localIsSaved && styles.bookmarkBtnActive]}
            activeOpacity={0.7}
            onPress={(e) => {
              (e as any)?.stopPropagation?.();
              if (onToggleSave) {
                onToggleSave();
              } else {
                savedMatchesService.toggleSaveMatch(match);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={localIsSaved ? 'Remove from saved' : 'Save match'}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Bookmark
              size={13}
              color={localIsSaved ? '#7952FC' : '#A098B5'}
              fill={localIsSaved ? '#7952FC' : 'transparent'}
              strokeWidth={2.2}
            />
          </TouchableOpacity>
        )}

        {rightAction ? (
          <View style={{ marginLeft: 6 }}>{rightAction}</View>
        ) : null}
      </View>
    </View>
  );

  return (
    <TouchableOpacity
      style={[styles.baseCard, layoutContainerStyle, style]}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel={`${m.homeTeamName} vs ${m.awayTeamName}, ${
        m.isLive ? 'Live match' : m.isUpcoming ? 'Upcoming match' : 'Completed match'
      }`}
    >
      <MatchArtworkBackground
        matchId={m.id}
        homeTeamId={m.homeTeamId}
        awayTeamId={m.awayTeamId}
        sport={m.sport}
        homeTeamName={m.homeTeamName}
        awayTeamName={m.awayTeamName}
        homeCrest={m.homeCrest}
        awayCrest={m.awayCrest}
        competition={m.competition}
        competitionLogo={m.competitionLogo}
        originalArtworkUrl={resolvedArtwork || m.backdropUrl}
      >
        {cardInnerContent}
      </MatchArtworkBackground>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  baseCard: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: '#161224',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  carouselContainer: {
    width: 250,
    height: 160,
    marginRight: 14,
  },
  gridContainer: {
    flex: 1,
    height: 165,
    margin: 5,
  },
  featuredContainer: {
    width: '100%',
    height: 175,
  },
  fullContainer: {
    width: '100%',
    height: 160,
    marginBottom: 12,
  },
  imageBackground: {
    width: '100%',
    height: '100%',
    justifyContent: 'space-between',
  },
  imageBackgroundInner: {
    borderRadius: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    paddingTop: 10,
  },
  compBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 17, 34, 0.88)',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 11,
    maxWidth: 130,
    flexShrink: 1,
    minWidth: 0,
    marginRight: 6,
  },
  compBadgeGrid: {
    maxWidth: 82,
    paddingHorizontal: 6,
  },
  competitionText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#ECE9FA',
    flexShrink: 1,
    letterSpacing: -0.2,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
  },
  livePulseDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFFFFF',
    marginRight: 4.5,
  },
  liveBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  upcomingBadge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
    maxWidth: 150,
  },
  upcomingBadgeGrid: {
    paddingHorizontal: 6,
    maxWidth: 114,
  },
  upcomingBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  upcomingBadgeTextGrid: {
    fontSize: 8.5,
    letterSpacing: 0.1,
  },
  ftBadge: {
    backgroundColor: 'rgba(75, 85, 99, 0.9)',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
  },
  ftBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#E5E7EB',
    letterSpacing: 0.4,
  },
  matchupSurface: {
    backgroundColor: 'rgba(18, 14, 28, 0.88)',
    borderRadius: 13,
    marginHorizontal: 9,
    marginBottom: 9,
    paddingVertical: 7,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 3,
  },
  featuredMatchupSurface: {
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  teamCol: {
    flex: 1,
    alignItems: 'center',
  },
  crestFlatContainer: {
    marginBottom: 4,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamNameText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  centerScoreBox: {
    alignItems: 'center',
    paddingHorizontal: 4,
    minWidth: 54,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreNumber: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  scoreDivider: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7952FC',
    marginHorizontal: 3.5,
  },
  statusSubText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginTop: 1,
  },
  statusLiveText: {
    color: '#EF4444',
  },
  statusFtText: {
    color: '#A098B5',
  },
  vsText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#7952FC',
    letterSpacing: 0.5,
  },
  kickoffText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#A5B4FC',
    marginTop: 2,
    maxWidth: 75,
    textAlign: 'center',
  },
  racingSurface: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  racingDetailsCol: {
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  racingEventTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  racingVenueText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#A5B4FC',
    marginTop: 2,
  },
  racingStatusCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  racingLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  racingLivePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  racingFtPill: {
    backgroundColor: 'rgba(75, 85, 99, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  racingFtPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#E5E7EB',
    letterSpacing: 0.4,
  },
  racingTimePill: {
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.5)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 7,
  },
  racingTimePillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#93C5FD',
  },
  combatSurface: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  combatDetailsCol: {
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  combatEventTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  combatSubtitle: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#A5B4FC',
    marginTop: 2,
  },
  combatStatusCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  redCornerCircle: {
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.75)',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
  blueCornerCircle: {
    borderWidth: 1.5,
    borderColor: 'rgba(59, 130, 246, 0.75)',
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
  },
  cornerSubLabelRed: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#F87171',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  cornerSubLabelBlue: {
    fontSize: 7.5,
    fontWeight: '800',
    color: '#60A5FA',
    letterSpacing: 0.3,
    marginTop: 2,
  },
  boutBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EF4444',
    paddingHorizontal: 7.5,
    paddingVertical: 3.5,
    borderRadius: 7,
  },
  boutBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  boutVsText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#EF4444',
    letterSpacing: 0.5,
  },
  bookmarkBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(25, 20, 38, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  bookmarkBtnActive: {
    backgroundColor: 'rgba(121, 82, 252, 0.22)',
    borderColor: '#7952FC',
  },
});

export const UniversalMatchCard = React.memo(UniversalMatchCardComponent);
export default UniversalMatchCard;
