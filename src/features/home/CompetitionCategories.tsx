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
  useWindowDimensions,
} from 'react-native';
import Colors from '../../theme/colors';
import {
  COMPETITION_BRAND_ASSETS,
  CompetitionBrandAsset,
} from '../../constants/competitionAssets';

interface CompetitionCategoriesProps {
  selectedCategoryId: string | null;
  onSelectCategory?: (categoryId: string | null) => void;
}

const CategoryTileItem: React.FC<{
  cat: CompetitionBrandAsset;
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
      cat.surfaceColor ? { backgroundColor: cat.surfaceColor } : null,
      isSelected && styles.tileWrapperSelected,
      isDimmed && styles.tileWrapperDimmed,
    ]}
    onPress={() => onPress(cat.id)}
    activeOpacity={0.82}
    accessibilityLabel={`${cat.name} category`}
    accessibilityRole="button"
  >
    {cat.cover ? (
      <Image
        source={cat.cover}
        style={styles.bannerImage}
        resizeMode="cover"
        resizeMethod="resize"
        fadeDuration={0}
      />
    ) : (
      <View style={styles.emblemTileSurface}>
        {cat.logo ? (
          <Image
            source={cat.logo}
            style={{
              width: Math.round(cardWidth * 0.62),
              height: Math.max(24, Math.round((cardHeight - 18) * 0.78)),
            }}
            resizeMode="contain"
            resizeMethod="resize"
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
  // Balanced ~1.6:1 landscape proportions so downloaded 16:9 / 3:2 / 4:3 brand artwork
  // displays cleanly without slicing heads or stretching crests.
  const cardWidth = Math.round(windowWidth * 0.34);
  const cardHeight = Math.round(cardWidth / 1.6);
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

  const keyExtractor = useCallback((item: CompetitionBrandAsset) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<CompetitionBrandAsset> | null | undefined, index: number) => ({
      length: itemStride,
      offset: itemStride * index,
      index,
    }),
    [itemStride]
  );

  const renderItem: ListRenderItem<CompetitionBrandAsset> = useCallback(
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
        data={COMPETITION_BRAND_ASSETS}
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
    backgroundColor: '#19142A',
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
    backgroundColor: 'rgba(10, 9, 16, 0.74)',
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
