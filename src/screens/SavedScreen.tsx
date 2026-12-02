import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  FlatList,
  ListRenderItem,
  Platform,
  StyleSheet,
} from 'react-native';
import Colors from '../theme/colors';
import { useProfile } from '../hooks/useProfile';
import { useSavedMatches } from '../hooks/useSavedMatches';
import { SavedHeader, SavedTab } from '../features/saved/SavedHeader';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import { SavedTeamRow } from '../features/saved/SavedTeamRow';
import { SavedCompetitionRow } from '../features/saved/SavedCompetitionRow';
import { SavedEmptyState } from '../features/saved/SavedEmptyState';
import { SavedSkeleton } from '../components/common/SkeletonLoader';
import {
  DiscoverCompetition,
  DiscoverMatchup,
  PopularTeam,
  PopularLeague,
} from '../constants/discoverData';

import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch, findTeamById, findCompetitionById } from '../navigation/navHelpers';
import { normalizeTeamId, normalizeLeagueId } from '../services/profileStorage';

interface SavedScreenProps {
  isFocused?: boolean;
  onNavigateToDiscover?: () => void;
}

export const SavedScreen: React.FC<SavedScreenProps> = React.memo(({
  isFocused = true,
  onNavigateToDiscover,
}) => {
  const { navigate, switchTab } = useAppNavigationActions();
  const {
    profile,
    isReady: isProfileReady,
    toggleFollowTeam,
    toggleFollowLeague,
  } = useProfile();
  const {
    savedMatches,
    isReady: isSavedReady,
    removeSave,
    refreshSaved,
  } = useSavedMatches();

  const [activeTab, setActiveTab] = useState<SavedTab>('matches');

  // Coalesced passive sync only while Saved tab is focused
  useEffect(() => {
    if (!isFocused) return;
    refreshSaved().catch(() => {});
  }, [isFocused, refreshSaved]);

  const followedTeams = useMemo(() => {
    const ids = profile.followedTeamIds || [];
    const seen = new Set<string>();
    const list: PopularTeam[] = [];
    ids.forEach(rawId => {
      const nid = normalizeTeamId(rawId);
      if (seen.has(nid)) return;
      seen.add(nid);
      const team =
        profile.followedTeamsMeta?.[nid] ||
        profile.followedTeamsMeta?.[rawId] ||
        findTeamById(rawId);
      if (team) list.push(team);
    });
    return list;
  }, [profile.followedTeamIds, profile.followedTeamsMeta]);

  const followedCompetitions = useMemo(() => {
    const ids = profile.followedLeagueIds || [];
    const seen = new Set<string>();
    const list: DiscoverCompetition[] = [];
    ids.forEach(rawId => {
      const nid = normalizeLeagueId(rawId);
      if (seen.has(nid)) return;
      seen.add(nid);
      const comp =
        profile.followedLeaguesMeta?.[nid] ||
        profile.followedLeaguesMeta?.[rawId] ||
        findCompetitionById(rawId);
      if (comp) list.push(comp);
    });
    return list;
  }, [profile.followedLeagueIds, profile.followedLeaguesMeta]);

  const handleMatchDetails = useCallback(
    (matchup: DiscoverMatchup) => {
      navigateToMatch(navigate, matchup);
    },
    [navigate]
  );

  const handleTeamPress = useCallback(
    (team: PopularTeam) => {
      navigate({ name: 'TeamDetails', params: { team } });
    },
    [navigate]
  );

  const handleLeaguePress = useCallback(
    (league: DiscoverCompetition | PopularLeague) => {
      navigate({ name: 'CompetitionDetails', params: { competition: league } });
    },
    [navigate]
  );

  const handleDiscoverNav = useCallback(() => {
    if (onNavigateToDiscover) {
      onNavigateToDiscover();
    } else {
      switchTab('Discover');
    }
  }, [onNavigateToDiscover, switchTab]);

  const isMatchesLoading = activeTab === 'matches' && !isSavedReady && savedMatches.length === 0;
  const isFollowsLoading =
    (activeTab === 'teams' && !isProfileReady && followedTeams.length === 0) ||
    (activeTab === 'competitions' && !isProfileReady && followedCompetitions.length === 0);

  const renderSavedMatch: ListRenderItem<DiscoverMatchup> = useCallback(
    ({ item: matchup }) => (
      <View style={{ marginBottom: 12 }}>
        <UniversalMatchCard
          match={matchup}
          layout="full"
          isSaved={true}
          onToggleSave={() => removeSave(matchup.id)}
          onPress={() => handleMatchDetails(matchup)}
        />
      </View>
    ),
    [handleMatchDetails, removeSave]
  );

  const renderFollowedTeam: ListRenderItem<PopularTeam> = useCallback(
    ({ item: team }) => (
      <SavedTeamRow
        team={team}
        onPress={handleTeamPress}
        onUnfollowPress={toggleFollowTeam}
      />
    ),
    [handleTeamPress, toggleFollowTeam]
  );

  const renderFollowedCompetition: ListRenderItem<DiscoverCompetition> = useCallback(
    ({ item: league }) => (
      <SavedCompetitionRow
        league={league}
        onPress={handleLeaguePress}
        onUnfollowPress={toggleFollowLeague}
      />
    ),
    [handleLeaguePress, toggleFollowLeague]
  );

  const keyExtractorById = useCallback((item: { id: string }) => item.id, []);

  return (
    <View style={styles.container}>
      <SavedHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        matchesCount={savedMatches.length}
        teamsCount={followedTeams.length}
        competitionsCount={followedCompetitions.length}
        isActive={isFocused}
      />

      {isMatchesLoading || isFollowsLoading ? (
        <View style={[styles.scrollView, styles.scrollContent]}>
          <SavedSkeleton tab={activeTab} />
        </View>
      ) : activeTab === 'matches' ? (
        <FlatList
          data={savedMatches}
          keyExtractor={keyExtractorById}
          renderItem={renderSavedMatch}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            <SavedEmptyState
              tab="matches"
              onNavigateToDiscover={handleDiscoverNav}
            />
          }
        />
      ) : activeTab === 'teams' ? (
        <FlatList
          data={followedTeams}
          keyExtractor={keyExtractorById}
          renderItem={renderFollowedTeam}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            <SavedEmptyState
              tab="teams"
              onNavigateToDiscover={handleDiscoverNav}
            />
          }
        />
      ) : (
        <FlatList
          data={followedCompetitions}
          keyExtractor={keyExtractorById}
          renderItem={renderFollowedCompetition}
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          ListEmptyComponent={
            <SavedEmptyState
              tab="competitions"
              onNavigateToDiscover={handleDiscoverNav}
            />
          }
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
  },
});
