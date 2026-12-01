import React, { useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ListRenderItem,
  Platform,
  StyleSheet,
  Image,
  ImageSourcePropType,
  useWindowDimensions,
} from 'react-native';
import Colors from '../../theme/colors';

interface CategoryTile {
  id: string;
  label: string;
  name: string;
  sport?: string;
  image?: ImageSourcePropType;
  logo?: ImageSourcePropType;
}

/**
 * Ordered hierarchy:
 * 1. All Sports
 * 2. Major Football (top domestic & UEFA competitions)
 * 3. Other Football (European, Middle East, Americas, Asia & Tier-2 backed by ESPN/Football-Data/DAG)
 * 4. Major Basketball (strictly separated leagues)
 * 5. Other Sports
 *
 * Uses verified official league covers (`assets/competitions/covers/`) where available,
 * and clean official-logo-only tiles (`assets/competitions/logos/`) on restrained dark
 * surfaces where no wide official cover artwork exists.
 */
const CATEGORY_TILES: CategoryTile[] = [
  {
    id: 'all',
    label: 'All',
    name: 'All Sports',
    image: require('../../../assets/competitions/covers/all.png'),
  },

  // ── MAJOR FOOTBALL ──
  {
    id: 'pl',
    label: 'Premier League',
    name: 'Premier League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/premier_league.png'),
  },
  {
    id: 'ucl',
    label: 'Champions League',
    name: 'UEFA Champions League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/champions_league.png'),
  },
  {
    id: 'laliga',
    label: 'LaLiga',
    name: 'LaLiga EA Sports',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/laliga.png'),
  },
  {
    id: 'seriea',
    label: 'Serie A',
    name: 'Serie A',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/seriea.png'),
  },
  {
    id: 'bundesliga',
    label: 'Bundesliga',
    name: 'Bundesliga',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/bundesliga.png'),
  },
  {
    id: 'ligue1',
    label: 'Ligue 1',
    name: 'Ligue 1',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/ligue1.jpg'),
  },
  {
    id: 'uel',
    label: 'Europa League',
    name: 'UEFA Europa League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/uel.jpg'),
  },
  {
    id: 'uecl',
    label: 'Conference League',
    name: 'UEFA Conference League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/uecl.jpg'),
  },

  // ── OTHER FOOTBALL ──
  {
    id: 'efl_championship',
    label: 'Championship',
    name: 'EFL Championship',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/efl_championship.png'),
  },
  {
    id: 'eredivisie',
    label: 'Eredivisie',
    name: 'Eredivisie',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/eredivisie.jpg'),
  },
  {
    id: 'primeira_liga',
    label: 'Primeira Liga',
    name: 'Primeira Liga',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/primeira_liga.png'),
  },
  {
    id: 'super_lig',
    label: 'Süper Lig',
    name: 'Turkish Süper Lig',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/super_lig.jpg'),
  },
  {
    id: 'scottish_premiership',
    label: 'Scottish PL',
    name: 'Scottish Premiership',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/scottish_premiership.png'),
  },
  {
    id: 'belgian_pro_league',
    label: 'Belgian Pro',
    name: 'Belgian Pro League',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/belgian_pro_league.png'),
  },
  {
    id: 'austrian_bundesliga',
    label: 'Austrian BL',
    name: 'Austrian Bundesliga',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/austrian_bundesliga.png'),
  },
  {
    id: 'saudi_pro',
    label: 'Saudi Pro',
    name: 'Saudi Pro League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/saudi_pro.jpg'),
  },
  {
    id: 'mls',
    label: 'MLS',
    name: 'Major League Soccer',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/mls.jpg'),
  },
  {
    id: 'brasileirao',
    label: 'Brasileirão',
    name: 'Brasileirão Série A',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/brasileirao.jpg'),
  },
  {
    id: 'argentina_primera',
    label: 'Argentina LPF',
    name: 'Argentina Liga Profesional',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/argentina_primera.jpg'),
  },
  {
    id: 'liga_mx',
    label: 'Liga MX',
    name: 'Liga MX',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/liga_mx.jpg'),
  },
  {
    id: 'j1_league',
    label: 'J1 League',
    name: 'Meiji Yasuda J1 League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/j1_league.jpg'),
  },
  {
    id: 'csl',
    label: 'CSL',
    name: 'Chinese Super League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/csl.jpg'),
  },
  {
    id: 'isl',
    label: 'ISL',
    name: 'Indian Super League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/isl.jpg'),
  },
  {
    id: 'a_league',
    label: 'A-League',
    name: 'Australian A-League Men',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/a_league.png'),
  },
  {
    id: 'afc_champions_league',
    label: 'AFC CL',
    name: 'AFC Champions League Elite',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/afc_champions_league.png'),
  },
  {
    id: 'caf_champions_league',
    label: 'CAF CL',
    name: 'CAF Champions League',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/caf_champions_league.jpg'),
  },
  {
    id: 'libertadores',
    label: 'Libertadores',
    name: 'CONMEBOL Libertadores',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/libertadores.png'),
  },
  {
    id: 'laliga2',
    label: 'LaLiga 2',
    name: 'LaLiga Hypermotion',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/laliga2.png'),
  },
  {
    id: 'bundesliga2',
    label: '2. Bundesliga',
    name: '2. Bundesliga',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/bundesliga2.jpg'),
  },
  {
    id: 'serie_b',
    label: 'Serie B',
    name: 'Italian Serie B',
    sport: 'soccer',
    image: require('../../../assets/competitions/covers/serie_b.jpg'),
  },
  {
    id: 'ligue2',
    label: 'Ligue 2',
    name: 'French Ligue 2',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/ligue2.png'),
  },
  {
    id: 'efl_league_one',
    label: 'League One',
    name: 'English League One',
    sport: 'soccer',
    logo: require('../../../assets/competitions/logos/efl_league_one.png'),
  },

  // ── MAJOR BASKETBALL ──
  {
    id: 'nba',
    label: 'NBA',
    name: 'NBA Basketball',
    sport: 'basketball',
    image: require('../../../assets/competitions/covers/nba.png'),
  },
  {
    id: 'euroleague',
    label: 'EuroLeague',
    name: 'EuroLeague Basketball',
    sport: 'basketball',
    image: require('../../../assets/competitions/covers/euroleague.jpg'),
  },
  {
    id: 'fiba_world_cup',
    label: 'FIBA',
    name: 'FIBA Basketball World Cup',
    sport: 'basketball',
    image: require('../../../assets/competitions/covers/fiba_world_cup.jpg'),
  },
  {
    id: 'wnba',
    label: 'WNBA',
    name: 'WNBA Basketball',
    sport: 'basketball',
    image: require('../../../assets/competitions/covers/wnba.jpg'),
  },
  {
    id: 'nbl',
    label: 'NBL',
    name: 'NBL Australia Basketball',
    sport: 'basketball',
    image: require('../../../assets/competitions/covers/nbl.jpg'),
  },

  // ── OTHER SPORTS ──
  {
    id: 'nhl',
    label: 'NHL',
    name: 'NHL Hockey',
    sport: 'hockey',
    image: require('../../../assets/competitions/covers/nhl.png'),
  },
  {
    id: 'nfl',
    label: 'NFL',
    name: 'NFL Football',
    sport: 'american_football',
    image: require('../../../assets/competitions/covers/nfl.png'),
  },
  {
    id: 'top_14',
    label: 'Top 14',
    name: 'Top 14 Rugby',
    sport: 'rugby',
    image: require('../../../assets/competitions/covers/top_14.webp'),
  },
];

interface CompetitionCategoriesProps {
  selectedCategoryId: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
}

const CategoryTileItem: React.FC<{
  cat: CategoryTile;
  cardWidth: number;
  cardHeight: number;
  isSelected: boolean;
  isDimmed: boolean;
  onPress: (categoryId: string) => void;
}> = React.memo(({ cat, cardWidth, cardHeight, isSelected, isDimmed, onPress }) => (
  <TouchableOpacity
    style={[
      styles.tileWrapper,
      { width: cardWidth, height: cardHeight },
      isSelected && styles.tileWrapperSelected,
      isDimmed && styles.tileWrapperDimmed,
    ]}
    onPress={() => onPress(cat.id)}
    activeOpacity={0.82}
    accessibilityLabel={`${cat.name} category`}
    accessibilityRole="button"
  >
    {cat.image ? (
      <Image
        source={cat.image}
        style={styles.bannerImage}
        resizeMode="cover"
        fadeDuration={0}
      />
    ) : (
      <View style={styles.emblemTileSurface}>
        {cat.logo ? (
          <Image
            source={cat.logo}
            style={{
              width: Math.round(cardWidth * 0.6),
              height: Math.max(22, Math.round((cardHeight - 16) * 0.78)),
            }}
            resizeMode="contain"
            fadeDuration={0}
          />
        ) : null}
      </View>
    )}

    {isSelected && <View style={styles.activeSelectionBorder} />}

    <View style={styles.labelContainer}>
      <Text
        style={[styles.labelText, isSelected && styles.labelTextSelected]}
        numberOfLines={1}
      >
        {cat.label}
      </Text>
    </View>
  </TouchableOpacity>
));

export const CompetitionCategories: React.FC<CompetitionCategoriesProps> = React.memo(({
  selectedCategoryId,
  onSelectCategory,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  // 75% scaled category tiles (both width and height scaled cleanly by 0.75)
  const baseWidth = Math.round(windowWidth * 0.42);
  const baseHeight = Math.round(baseWidth / 2.1);
  const cardWidth = Math.round(baseWidth * 0.75);
  const cardHeight = Math.round(baseHeight * 0.75);
  const itemStride = cardWidth + 10;

  const handleCategoryPress = useCallback(
    (categoryId: string) => {
      if (!onSelectCategory) return;
      if (categoryId === 'all' || selectedCategoryId === categoryId) {
        onSelectCategory(null);
      } else {
        onSelectCategory(categoryId);
      }
    },
    [onSelectCategory, selectedCategoryId]
  );

  const keyExtractor = useCallback((item: CategoryTile) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<CategoryTile> | null | undefined, index: number) => ({
      length: itemStride,
      offset: itemStride * index,
      index,
    }),
    [itemStride]
  );

  const renderItem: ListRenderItem<CategoryTile> = useCallback(
    ({ item: cat }) => {
      const isSelected =
        selectedCategoryId === cat.id || (!selectedCategoryId && cat.id === 'all');
      const isDimmed = Boolean(selectedCategoryId && selectedCategoryId !== cat.id);
      return (
        <CategoryTileItem
          cat={cat}
          cardWidth={cardWidth}
          cardHeight={cardHeight}
          isSelected={isSelected}
          isDimmed={isDimmed}
          onPress={handleCategoryPress}
        />
      );
    },
    [selectedCategoryId, cardWidth, cardHeight, handleCategoryPress]
  );

  return (
    <View style={styles.container}>
      {/* ── SECTION TITLE ── */}
      <Text style={styles.sectionTitle}>Categories</Text>

      {/* ── VIRTUALIZED HORIZONTAL LANDSCAPE TILES ── */}
      <FlatList
        data={CATEGORY_TILES}
        horizontal
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
  );
});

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
    paddingBottom: 16,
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
