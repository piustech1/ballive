import React, { useRef } from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, Animated } from 'react-native';
import { NEWS_CATEGORIES, NewsCategoryFilter } from '../../constants/newsData';

interface NewsCategoryFilterRowProps {
  selected: NewsCategoryFilter;
  onSelect: (category: NewsCategoryFilter) => void;
}

const Pill: React.FC<{
  label: string;
  color: string;
  isSelected: boolean;
  onPress: () => void;
}> = React.memo(({ label, color, isSelected, onPress }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const animateTo = (toValue: number) => {
    Animated.spring(scale, { toValue, useNativeDriver: true, speed: 50, bounciness: 6 }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onPress}
        onPressIn={() => animateTo(0.94)}
        onPressOut={() => animateTo(1)}
        style={[
          styles.pill,
          { backgroundColor: isSelected ? color : 'rgba(255, 255, 255, 0.06)' },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={label}
      >
        <Text style={[styles.pillText, !isSelected && styles.pillTextUnselected]}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
});

export const NewsCategoryFilterRow: React.FC<NewsCategoryFilterRowProps> = React.memo(
  ({ selected, onSelect }) => {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {NEWS_CATEGORIES.map(cat => (
          <Pill
            key={cat.slug}
            label={cat.label}
            color={cat.color}
            isSelected={selected === cat.slug}
            onPress={() => onSelect(cat.slug)}
          />
        ))}
      </ScrollView>
    );
  }
);

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 8,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  pillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pillTextUnselected: {
    color: 'rgba(236, 233, 250, 0.72)',
  },
});

export default NewsCategoryFilterRow;
