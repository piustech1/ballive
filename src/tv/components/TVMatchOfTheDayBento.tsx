import React, { useEffect, useImperativeHandle, useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Bell, BellRing, Play, Info } from 'lucide-react-native';
import { TVFocusable } from './TVFocusable';
import { TVType } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { DiscoverMatchup } from '../../constants/discoverData';
import { TeamCrest } from '../../components/common/TeamCrest';
import { getTeamCrest } from '../../utils/teamCrestResolver';
import { getTeamAbbreviation } from '../../utils/teamAbbreviationResolver';
import { getMatchupColors } from '../../utils/teamColorResolver';
import { resolveSportBackground } from '../../utils/sportBackgroundResolver';
import { normalizeMatchStatus, formatMatchSchedule } from '../../utils/matchStatus';
import { cleanEventTitle } from '../../utils/sportClassifier';
import { winProbabilityService } from '../../services/winProbabilityService';
import { useProfile } from '../../hooks/useProfile';

interface TVMatchOfTheDayBentoProps {
  match: DiscoverMatchup;
  onPressWatch: () => void;
  onPressDetails: () => void;
  /** 0 = primary button, 1 = secondary button, null = neither — driven by the JS D-pad virtual
   * focus system on the parent Home screen, since core RN never reports native focus to JS. */
  focusedButtonIndex?: number | null;
}

export interface TVMatchOfTheDayBentoHandle {
  /** Lets the parent's D-pad SELECT handler trigger whichever button currently holds virtual
   * focus, without needing to know whether it currently means "watch" or "remind me". */
  pressButton: (index: 0 | 1) => void;
}

/**
 * Compact single-viewport bento: a wide matchup card (artwork, crests, score/VS, action row)
 * beside a stacked pair of win-probability squares bound to each team's real brand color.
 * Replaces the old full-bleed "featured" treatment, which read as an oversized, mobile-shaped
 * card stretched across a TV screen rather than a purpose-built TV layout.
 */
export const TVMatchOfTheDayBento = React.memo(React.forwardRef<TVMatchOfTheDayBentoHandle, TVMatchOfTheDayBentoProps>(({
  match,
  onPressWatch,
  onPressDetails,
  focusedButtonIndex = null,
}, ref) => {
  const { profile, toggleMatchReminder } = useProfile();
  const [homePct, setHomePct] = useState<number | null>(null);
  const [awayPct, setAwayPct] = useState<number | null>(null);

  const homeTeamName = match.homeTeam.name;
  const awayTeamName = match.awayTeam.name;

  const statusInfo = normalizeMatchStatus({
    rawStatus: match.status,
    minute: match.minute,
    playTime: match.playTime,
    sport: match.sport,
    completed: match.status === 'FT',
  });
  const isLive = statusInfo.isLive;
  const isFinished = statusInfo.isFinished;
  const isUpcoming = !isLive && !isFinished;

  const homeCrest = match.homeTeam.crestUrl || getTeamCrest(homeTeamName, match.sport);
  const awayCrest = match.awayTeam.crestUrl || getTeamCrest(awayTeamName, match.sport);
  const homeCode = getTeamAbbreviation(homeTeamName);
  const awayCode = getTeamAbbreviation(awayTeamName);
  const competition = cleanEventTitle(match.competition || 'Sports', match.sport);
  const { homeColor, awayColor } = getMatchupColors(homeTeamName, awayTeamName);

  const backdropUrl = resolveSportBackground(
    match.sport,
    match.competition,
    (match as any).imageUrl || match.poster,
    homeTeamName,
    awayTeamName,
    match.id,
    homeCrest,
    awayCrest
  );

  const schedule = match.rawDate || match.kickoffTimestamp ? formatMatchSchedule(match.rawDate || match.kickoffTimestamp!) : null;
  const scheduleLabel = isLive
    ? (statusInfo.playTime || (statusInfo.minute > 0 ? `${statusInfo.minute}'` : 'LIVE'))
    : isFinished
    ? 'FULL TIME'
    : (schedule && schedule.fullKickoff !== 'Upcoming' ? schedule.fullKickoff : match.kickoffTime || 'Upcoming');

  const isReminderSet = profile.matchReminderIds.includes(match.id);

  useImperativeHandle(ref, () => ({
    pressButton: (index: 0 | 1) => {
      if (index === 0) {
        if (isLive) onPressWatch();
        else toggleMatchReminder(match).catch(() => {});
      } else {
        onPressDetails();
      }
    },
  }));

  useEffect(() => {
    let cancelled = false;
    if (!isUpcoming) {
      setHomePct(null);
      setAwayPct(null);
      return;
    }
    winProbabilityService
      .getWinProbability({
        matchId: match.id,
        sport: match.sport,
        competition: match.competition,
        homeTeam: homeTeamName,
        awayTeam: awayTeamName,
      })
      .then(result => {
        if (cancelled || !result.isAvailable || result.homePercent === undefined || result.awayPercent === undefined) return;
        setHomePct(Math.round(result.homePercent));
        setAwayPct(Math.round(result.awayPercent));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isUpcoming, match.id, match.sport, match.competition, homeTeamName, awayTeamName]);

  return (
    <View style={styles.row}>
      {/* Left: main matchup card */}
      <View style={styles.mainCard}>
        {backdropUrl ? (
          <Image source={{ uri: backdropUrl }} style={styles.backdrop} resizeMode="cover" />
        ) : null}
        <View style={styles.scrim} />

        <View style={styles.topRow}>
          <View style={styles.compBadge}>
            <Text style={styles.compBadgeText} numberOfLines={1}>{competition}</Text>
          </View>
        </View>

        <View style={styles.centerStage}>
          <View style={styles.teamCol}>
            <TeamCrest uri={homeCrest} teamName={homeTeamName} sport={match.sport} size={52} />
            <Text style={styles.teamName} numberOfLines={2}>{homeTeamName.toUpperCase()}</Text>
          </View>

          <View style={styles.scoreCol}>
            {isUpcoming ? (
              <Text style={styles.vsText}>VS</Text>
            ) : (
              <Text style={styles.scoreText} numberOfLines={1}>
                {match.homeTeam.score ?? 0} — {match.awayTeam.score ?? 0}
              </Text>
            )}
            <Text style={styles.codesText}>{homeCode} / {awayCode}</Text>
            <Text style={styles.scheduleText}>{scheduleLabel}</Text>
          </View>

          <View style={styles.teamCol}>
            <TeamCrest uri={awayCrest} teamName={awayTeamName} sport={match.sport} size={52} />
            <Text style={styles.teamName} numberOfLines={2}>{awayTeamName.toUpperCase()}</Text>
          </View>
        </View>

        <View style={styles.bottomRow}>
          <View style={styles.bottomLeft}>
            {isLive ? (
              <TVFocusable
                style={styles.primaryBtn}
                focusedStyle={styles.btnFocused}
                focused={focusedButtonIndex === 0}
                onPress={onPressWatch}
                accessibilityRole="button"
              >
                <Play size={16} color="#0E0D14" fill="#0E0D14" />
                <Text style={styles.primaryBtnText}>WATCH LIVE</Text>
              </TVFocusable>
            ) : (
              <TVFocusable
                style={[styles.primaryBtn, isReminderSet && styles.primaryBtnActive]}
                focusedStyle={styles.btnFocused}
                focused={focusedButtonIndex === 0}
                onPress={() => toggleMatchReminder(match).catch(() => {})}
                accessibilityRole="button"
              >
                {isReminderSet ? <BellRing size={16} color="#0E0D14" /> : <Bell size={16} color="#0E0D14" />}
                <Text style={styles.primaryBtnText}>{isReminderSet ? 'REMINDER SET' : 'REMIND ME'}</Text>
              </TVFocusable>
            )}
            <TVFocusable
              style={styles.secondaryBtn}
              focusedStyle={styles.btnFocused}
              focused={focusedButtonIndex === 1}
              onPress={onPressDetails}
              accessibilityRole="button"
            >
              <Info size={14} color="#E5E1F5" />
              <Text style={styles.secondaryBtnText}>{isLive ? 'Match Stats' : 'Match Info'}</Text>
            </TVFocusable>
          </View>

          <View style={[styles.statusPill, isLive && styles.statusPillLive]}>
            {isLive && <View style={styles.liveDot} />}
            <Text style={styles.statusPillText} numberOfLines={1}>
              {isLive ? `${scheduleLabel} LIVE` : isFinished ? 'FULL TIME' : `UPCOMING • ${scheduleLabel}`}
            </Text>
          </View>
        </View>
      </View>

      {/* Right: win-probability bento squares */}
      <View style={styles.probCol}>
        <View style={[styles.probSquare, { backgroundColor: homeColor }]}>
          <Text style={styles.probPercent}>{homePct !== null ? `${homePct}%` : '—'}</Text>
        </View>
        <View style={[styles.probSquare, { backgroundColor: awayColor }]}>
          <Text style={[styles.probPercent, { color: '#FEC524' }]}>{awayPct !== null ? `${awayPct}%` : '—'}</Text>
        </View>
      </View>
    </View>
  );
}));

TVMatchOfTheDayBento.displayName = 'TVMatchOfTheDayBento';

const CONTAINER_HEIGHT = 340;
const GAP = 16;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: GAP,
    height: CONTAINER_HEIGHT,
  },
  mainCard: {
    flex: 4,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#0B0E14',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 20,
    justifyContent: 'space-between',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(11,14,20,0.22)',
  },
  topRow: {
    flexDirection: 'row',
  },
  compBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    maxWidth: '70%',
  },
  compBadgeText: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.85)',
  },
  centerStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 36,
  },
  teamCol: {
    alignItems: 'center',
    gap: 8,
    width: 150,
  },
  teamName: {
    fontSize: TVType.micro,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.4,
  },
  scoreCol: {
    alignItems: 'center',
    gap: 4,
    minWidth: 140,
  },
  vsText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scoreText: {
    fontSize: 40,
    fontWeight: '800',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  codesText: {
    fontSize: TVType.caption,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 1,
  },
  scheduleText: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomLeft: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnActive: {
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  primaryBtnText: {
    fontSize: TVType.micro,
    fontWeight: '800',
    color: '#0E0D14',
    letterSpacing: 0.3,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: '#E5E1F5',
  },
  btnFocused: {
    borderWidth: 3,
    borderColor: Colors.categoryPremierLeague,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  statusPillLive: {
    backgroundColor: Colors.liveRed,
    borderWidth: 0,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.liveRed,
  },
  statusPillText: {
    fontSize: TVType.micro,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  probCol: {
    flex: 1,
    gap: GAP,
  },
  probSquare: {
    flex: 1,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  probPercent: {
    fontSize: 36,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default TVMatchOfTheDayBento;
