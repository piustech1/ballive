import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  ImageSourcePropType,
  useWindowDimensions,
} from 'react-native';
import Colors from '../../theme/colors';
import { CompetitionLogo } from '../../components/common/CompetitionLogo';

interface CategoryTile {
  id: string;
  label: string;
  name: string;
  sport?: string;
  image?: ImageSourcePropType;
  accentColor?: string;
}

/**
 * Ordered hierarchy:
 * 1. All Sports
 * 2. Major Football (top domestic & UEFA competitions)
 * 3. Other Football (European, Middle East, Americas, Asia & Tier-2 backed by ESPN/Football-Data/DAG)
 * 4. Major Basketball (strictly separated leagues)
 * 5. Other Sports
 *
 * Redundant generic `football` category removed per design; every competition retains strict identity.
 */
const CATEGORY_TILES: CategoryTile[] = [
  {
    id: 'all',
    label: 'All',
    name: 'All Sports',
    image: require('../../../assets/categories/all.png'),
  },

  // ── MAJOR FOOTBALL ──
  {
    id: 'pl',
    label: 'Premier League',
    name: 'Premier League',
    sport: 'soccer',
    image: require('../../../assets/categories/premier_league.png'),
  },
  {
    id: 'ucl',
    label: 'Champions League',
    name: 'UEFA Champions League',
    sport: 'soccer',
    image: require('../../../assets/categories/champions_league.png'),
  },
  {
    id: 'laliga',
    label: 'LaLiga',
    name: 'LaLiga EA Sports',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/laliga.png'),
  },
  {
    id: 'seriea',
    label: 'Serie A',
    name: 'Serie A',
    sport: 'soccer',
    accentColor: '#008FD7',
  },
  {
    id: 'bundesliga',
    label: 'Bundesliga',
    name: 'Bundesliga',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/bundesliga.png'),
  },
  {
    id: 'ligue1',
    label: 'Ligue 1',
    name: 'Ligue 1',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/ligue1.jpg'),
  },
  {
    id: 'uel',
    label: 'Europa League',
    name: 'UEFA Europa League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/europa_league.jpg'),
  },
  {
    id: 'uecl',
    label: 'Conference League',
    name: 'UEFA Conference League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/conference_league.jpg'),
  },

  // ── OTHER FOOTBALL ──
  {
    id: 'efl_championship',
    label: 'Championship',
    name: 'EFL Championship',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/efl.png'),
  },
  {
    id: 'eredivisie',
    label: 'Eredivisie',
    name: 'Eredivisie',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/eredivisie.jpg'),
  },
  {
    id: 'primeira_liga',
    label: 'Primeira Liga',
    name: 'Primeira Liga',
    sport: 'soccer',
    accentColor: '#DC2626',
  },
  {
    id: 'super_lig',
    label: 'Süper Lig',
    name: 'Turkish Süper Lig',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/super_lig.jpg'),
  },
  {
    id: 'scottish_premiership',
    label: 'Scottish PL',
    name: 'Scottish Premiership',
    sport: 'soccer',
    accentColor: '#1D4ED8',
  },
  {
    id: 'belgian_pro_league',
    label: 'Belgian Pro',
    name: 'Belgian Pro League',
    sport: 'soccer',
    accentColor: '#F59E0B',
  },
  {
    id: 'austrian_bundesliga',
    label: 'Austrian BL',
    name: 'Austrian Bundesliga',
    sport: 'soccer',
    accentColor: '#DC2626',
  },
  {
    id: 'saudi_pro',
    label: 'Saudi Pro',
    name: 'Saudi Pro League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/saudi_pro.webp'),
  },
  {
    id: 'mls',
    label: 'MLS',
    name: 'Major League Soccer',
    sport: 'soccer',
    accentColor: '#0284C7',
  },
  {
    id: 'brasileirao',
    label: 'Brasileirão',
    name: 'Brasileirão Série A',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/brasileirao.jpg'),
  },
  {
    id: 'argentina_primera',
    label: 'Argentina LPF',
    name: 'Argentina Liga Profesional',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/argentina_primera.jpg'),
  },
  {
    id: 'liga_mx',
    label: 'Liga MX',
    name: 'Liga MX',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/liga_mx.jpg'),
  },
  {
    id: 'j1_league',
    label: 'J1 League',
    name: 'Meiji Yasuda J1 League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/j1.jpg'),
  },
  {
    id: 'csl',
    label: 'CSL',
    name: 'Chinese Super League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/csl.jpg'),
  },
  {
    id: 'isl',
    label: 'ISL',
    name: 'Indian Super League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/isl.jpg'),
  },
  {
    id: 'a_league',
    label: 'A-League',
    name: 'Australian A-League Men',
    sport: 'soccer',
    accentColor: '#F97316',
  },
  {
    id: 'afc_champions_league',
    label: 'AFC CL',
    name: 'AFC Champions League Elite',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/afc_champions_league.jpg'),
  },
  {
    id: 'caf_champions_league',
    label: 'CAF CL',
    name: 'CAF Champions League',
    sport: 'soccer',
    image: require('../../../assets/images/thumbnails/caf_champions_league.jpg'),
  },
  {
    id: 'libertadores',
    label: 'Libertadores',
    name: 'CONMEBOL Libertadores',
    sport: 'soccer',
    accentColor: '#D97706',
  },
  {
    id: 'laliga2',
    label: 'LaLiga 2',
    name: 'LaLiga Hypermotion',
    sport: 'soccer',
    accentColor: '#EF4444',
  },
  {
    id: 'bundesliga2',
    label: '2. Bundesliga',
    name: '2. Bundesliga',
    sport: 'soccer',
    accentColor: '#B91C1C',
  },
  {
    id: 'serie_b',
    label: 'Serie B',
    name: 'Italian Serie B',
    sport: 'soccer',
    accentColor: '#16A34A',
  },
  {
    id: 'ligue2',
    label: 'Ligue 2',
    name: 'French Ligue 2',
    sport: 'soccer',
    accentColor: '#1E40AF',
  },
  {
    id: 'efl_league_one',
    label: 'League One',
    name: 'English League One',
    sport: 'soccer',
    accentColor: '#2563EB',
  },

  // ── MAJOR BASKETBALL ──
  {
    id: 'nba',
    label: 'NBA',
    name: 'NBA Basketball',
    sport: 'basketball',
    image: require('../../../assets/categories/nba.png'),
  },
  {
    id: 'euroleague',
    label: 'EuroLeague',
    name: 'EuroLeague Basketball',
    sport: 'basketball',
    image: require('../../../assets/images/thumbnails/euroleague.jpg'),
  },
  {
    id: 'fiba_world_cup',
    label: 'FIBA',
    name: 'FIBA Basketball World Cup',
    sport: 'basketball',
    image: require('../../../assets/images/thumbnails/fiba_world_cup.jpg'),
  },
  {
    id: 'wnba',
    label: 'WNBA',
    name: 'WNBA Basketball',
    sport: 'basketball',
    accentColor: '#EA580C',
  },
  {
    id: 'nbl',
    label: 'NBL',
    name: 'NBL Australia Basketball',
    sport: 'basketball',
    accentColor: '#0284C7',
  },

  // ── OTHER SPORTS ──
  {
    id: 'nhl',
    label: 'NHL',
    name: 'NHL Hockey',
    sport: 'hockey',
    image: require('../../../assets/categories/nhl.png'),
  },
  {
    id: 'nfl',
    label: 'NFL',
    name: 'NFL Football',
    sport: 'american_football',
    image: require('../../../assets/categories/nfl.png'),
  },
  {
    id: 'top_14',
    label: 'Top 14',
    name: 'Top 14 Rugby',
    sport: 'rugby',
    image: require('../../../assets/images/thumbnails/top_14.webp'),
  },
];

interface CompetitionCategoriesProps {
  selectedCategoryId: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
}

export const CompetitionCategories: React.FC<CompetitionCategoriesProps> = ({
  selectedCategoryId,
  onSelectCategory,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  // 75% scaled category tiles (both width and height scaled cleanly by 0.75)
  const baseWidth = Math.round(windowWidth * 0.42);
  const baseHeight = Math.round(baseWidth / 2.1);
  const cardWidth = Math.round(baseWidth * 0.75);
  const cardHeight = Math.round(baseHeight * 0.75);

  const handleCategoryPress = (categoryId: string) => {
    if (!onSelectCategory) return;
    if (categoryId === 'all') {
      onSelectCategory(null);
    } else if (selectedCategoryId === categoryId) {
      onSelectCategory(null);
    } else {
      onSelectCategory(categoryId);
    }
  };

  return (
    <View style={styles.container}>
      {/* ── SECTION TITLE ── */}
      <Text style={styles.sectionTitle}>Categories</Text>

      {/* ── HORIZONTALLY SCROLLABLE LANDSCAPE TILES ── */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {CATEGORY_TILES.map(cat => {
          const isSelected =
            selectedCategoryId === cat.id || (!selectedCategoryId && cat.id === 'all');
          const isDimmed = Boolean(selectedCategoryId && selectedCategoryId !== cat.id);

          return (
            <TouchableOpacity
              key={cat.id}
              style={[
                styles.tileWrapper,
                { width: cardWidth, height: cardHeight },
                isSelected && styles.tileWrapperSelected,
                isDimmed && styles.tileWrapperDimmed,
              ]}
              onPress={() => handleCategoryPress(cat.id)}
              activeOpacity={0.82}
              accessibilityLabel={`${cat.name} category`}
              accessibilityRole="button"
            >
              {cat.image ? (
                <Image
                  source={cat.image}
                  style={styles.bannerImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.emblemTileSurface}>
                  <View
                    style={[
                      styles.emblemTopAccent,
                      { backgroundColor: cat.accentColor || '#7952FC' },
                    ]}
                  />
                  <CompetitionLogo
                    competitionId={cat.id}
                    sport={cat.sport}
                    size={Math.max(24, Math.round(cardHeight * 0.44))}
                    priority={2}
                  />
                </View>
              )}

              {/* Active Selection Border */}
              {isSelected && <View style={styles.activeSelectionBorder} />}

              {/* Embedded Concise Category Label */}
              <View style={styles.labelContainer}>
                <Text
                  style={[styles.labelText, isSelected && styles.labelTextSelected]}
                  numberOfLines={1}
                >
                  {cat.label}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    paddingHorizontal: 20,
    marginBottom: 12,
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tileWrapper: {
    borderRadius: 12,
    marginRight: 10,
    overflow: 'hidden',
    backgroundColor: '#1E1730',
    position: 'relative',
    elevation: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.32,
    shadowRadius: 5,
  },
  tileWrapperSelected: {
    elevation: 7,
    shadowOpacity: 0.48,
    shadowRadius: 8,
    transform: [{ scale: 1.02 }],
  },
  tileWrapperDimmed: {
    opacity: 0.6,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
  },
  emblemTileSurface: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#19142A',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 18,
  },
  emblemTopAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2.5,
    opacity: 0.85,
  },
  activeSelectionBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#7952FC',
  },
  labelContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  labelText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#ECE9FA',
    textAlign: 'center',
    letterSpacing: 0.15,
  },
  labelTextSelected: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});

export default CompetitionCategories;
