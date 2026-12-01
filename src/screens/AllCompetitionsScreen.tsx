import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ListRenderItem,
  TouchableOpacity,
  TextInput,
  Platform,
} from 'react-native';
import { Search, ChevronRight, RotateCcw } from 'lucide-react-native';
import Colors from '../theme/colors';
import { SecondaryScreenHeader } from '../components/common/SecondaryScreenHeader';
import { CompetitionLogo } from '../components/common/CompetitionLogo';
import { AppEmptyState } from '../components/common/AppEmptyState';
import { EXPLORE_COMPETITIONS, DiscoverCompetition } from '../constants/discoverData';
import { FEATURED_COMPETITIONS } from '../constants/mockData';
import { useAppNavigationActions } from '../navigation/NavigationContext';

const ALL_COMPETITIONS: DiscoverCompetition[] = [
  ...EXPLORE_COMPETITIONS,
  ...FEATURED_COMPETITIONS.filter(
    fc =>
      !EXPLORE_COMPETITIONS.some(
        ec =>
          ec.id === fc.id ||
          ec.id === fc.id.replace(/^comp-/, '') ||
          ec.name.toLowerCase() === fc.name.toLowerCase()
      )
  ).map(fc => ({
    id: fc.id.replace(/^comp-/, ''),
    name: fc.name,
    shortName: fc.name.split(' ')[0],
    country: fc.country,
    region: fc.country,
    logoUrl: fc.crestUrl,
    accentColor: '#7952FC',
    teamsCount: fc.matchesCount * 2,
    sport: fc.sport,
  })),
];

function getSportTitle(sport?: string): string {
  if (sport === 'basketball') return 'Basketball';
  if (sport === 'hockey') return 'Ice Hockey';
  if (sport === 'american_football') return 'American Football';
  if (sport === 'tennis') return 'Tennis';
  if (sport === 'cricket') return 'Cricket';
  return 'Football';
}

export const AllCompetitionsScreen: React.FC = () => {
  const { navigate } = useAppNavigationActions();
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_COMPETITIONS;
    return ALL_COMPETITIONS.filter(
      c =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const keyExtractor = useCallback((item: DiscoverCompetition) => item.id, []);

  const renderCompItem: ListRenderItem<DiscoverCompetition> = useCallback(
    ({ item: comp }) => (
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.compCard}
        onPress={() => {
          navigate({
            name: 'CompetitionDetails',
            params: { competition: comp },
          });
        }}
      >
        <CompetitionLogo
          uri={comp.logoUrl}
          competitionId={comp.id}
          sport={comp.sport}
          size={46}
          containerStyle={{ marginRight: 14 }}
        />

        <View style={styles.infoWrapper}>
          <Text style={styles.compName} numberOfLines={1}>
            {comp.name}
          </Text>
          <Text style={styles.compSub} numberOfLines={1}>
            {comp.country || comp.region} • {getSportTitle(comp.sport)}
          </Text>
          {comp.teamsCount ? (
            <Text style={styles.compTeams}>{comp.teamsCount} Teams competing</Text>
          ) : null}
        </View>

        <View style={styles.chevronBox}>
          <ChevronRight size={18} color="#7952FC" strokeWidth={2.4} />
        </View>
      </TouchableOpacity>
    ),
    [navigate]
  );

  return (
    <View style={styles.root}>
      {/* Top App Bar */}
      <SecondaryScreenHeader
        title="All Competitions"
        subtitle={`${ALL_COMPETITIONS.length} Global Tournaments`}
      />

      {/* Search Input Box */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <Search size={16} color="#A098B5" strokeWidth={2.2} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search competitions or regions..."
            placeholderTextColor="#6D6582"
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      {/* Virtualized Competitions List */}
      <FlatList
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderCompItem}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <Text style={styles.resultsCount}>
            {filtered.length} {filtered.length === 1 ? 'Competition' : 'Competitions'} Available
          </Text>
        }
        ListEmptyComponent={
          <AppEmptyState
            variant="search"
            title="No competitions found"
            subtitle={
              searchQuery.trim()
                ? `No competitions match "${searchQuery}". Try another league or region.`
                : 'No competitions are currently available.'
            }
            actionLabel={searchQuery.trim() ? 'Clear search' : undefined}
            ActionIcon={RotateCcw}
            onAction={searchQuery.trim() ? () => setSearchQuery('') : undefined}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0D14',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#1E1730',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2A2045',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  searchContainer: {
    height: 44,
    borderRadius: 12,
    backgroundColor: '#1E1730',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
    gap: 10,
  },
  resultsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A098B5',
    marginBottom: 4,
  },
  compCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1730',
    borderRadius: 16,
    padding: 14,
  },
  emblemWrapper: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#181524',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  emblemImage: {
    width: 32,
    height: 32,
    resizeMode: 'contain',
  },
  infoWrapper: {
    flex: 1,
  },
  compName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  compSub: {
    fontSize: 11.5,
    color: '#A098B5',
    marginBottom: 2,
  },
  compTeams: {
    fontSize: 11,
    color: '#7952FC',
    fontWeight: '600',
  },
  chevronBox: {
    paddingLeft: 8,
  },
});
