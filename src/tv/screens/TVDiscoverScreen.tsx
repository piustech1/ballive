import React from 'react';
import { View, Text, Image, StyleSheet, ScrollView } from 'react-native';
import { TVGlassNav } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { EXPLORE_COMPETITIONS, POPULAR_TEAMS } from '../../constants/discoverData';
import { useAppNavigationActions } from '../../navigation/NavigationContext';

interface TVDiscoverScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

export const TVDiscoverScreen: React.FC<TVDiscoverScreenProps> = ({ activeTab, onSelectTab }) => {
  const { navigate } = useAppNavigationActions();

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Explore Competitions</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {EXPLORE_COMPETITIONS.slice(0, 10).map(comp => (
            <TVFocusable
              key={comp.id}
              style={styles.tile}
              focusedStyle={styles.tileFocused}
              onPress={() => navigate({ name: 'CompetitionDetails', params: { competition: comp } })}
              accessibilityRole="button"
              accessibilityLabel={comp.name}
            >
              {comp.logoUrl ? (
                <Image source={{ uri: comp.logoUrl }} style={styles.crest} resizeMode="contain" />
              ) : (
                <View style={[styles.crest, { backgroundColor: comp.accentColor + '33' }]} />
              )}
              <Text style={styles.tileLabel} numberOfLines={2}>{comp.name}</Text>
            </TVFocusable>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Popular Teams</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {POPULAR_TEAMS.slice(0, 10).map(team => (
            <TVFocusable
              key={team.id}
              style={styles.tile}
              focusedStyle={styles.tileFocused}
              onPress={() => navigate({ name: 'TeamDetails', params: { team } })}
              accessibilityRole="button"
              accessibilityLabel={team.name}
            >
              {team.crestUrl ? (
                <Image source={{ uri: team.crestUrl }} style={styles.crest} resizeMode="contain" />
              ) : (
                <View style={styles.crest} />
              )}
              <Text style={styles.tileLabel} numberOfLines={2}>{team.name}</Text>
            </TVFocusable>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  navRow: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingTop: TV_SAFE_MARGIN * 0.6,
    paddingBottom: 24,
  },
  scrollContent: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingBottom: TV_SAFE_MARGIN,
  },
  sectionTitle: {
    fontSize: TVType.sectionTitle,
    fontWeight: '700',
    color: '#E5E1F5',
    marginBottom: 16,
  },
  row: {
    gap: 16,
    paddingBottom: 32,
  },
  tile: {
    width: 160,
    height: 160,
    borderRadius: 14,
    backgroundColor: Colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    gap: 12,
  },
  tileFocused: {
    borderRadius: 14,
  },
  crest: {
    width: 56,
    height: 56,
  },
  tileLabel: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
});

export default TVDiscoverScreen;
