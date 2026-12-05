import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Check } from 'lucide-react-native';
import { CompetitionLogo } from '../../components/common/CompetitionLogo';
import Colors from '../../theme/colors';

interface FilterBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  selectedStatus: string;
  selectedCompetition: string;
  onApply: (status: string, competition: string) => void;
}

const STATUS_OPTIONS = [
  { id: 'all', label: 'All Matches' },
  { id: 'live', label: 'Live Now', isLive: true },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Full Time' },
];

const COMPETITION_OPTIONS = [
  { id: 'all', label: 'All Competitions' },
  { id: 'pl', label: 'Premier League', compId: 'pl', sport: 'soccer' },
  { id: 'ucl', label: 'Champions League', compId: 'ucl', sport: 'soccer' },
  { id: 'laliga', label: 'LaLiga', compId: 'laliga', sport: 'soccer' },
  { id: 'seriea', label: 'Serie A', compId: 'seriea', sport: 'soccer' },
  { id: 'bundesliga', label: 'Bundesliga', compId: 'bundesliga', sport: 'soccer' },
  { id: 'ligue1', label: 'Ligue 1', compId: 'ligue1', sport: 'soccer' },
  { id: 'nba', label: 'NBA', compId: 'nba', sport: 'basketball' },
  { id: 'nhl', label: 'NHL', compId: 'nhl', sport: 'hockey' },
  { id: 'nfl', label: 'NFL', compId: 'nfl', sport: 'american_football' },
];

export const FilterBottomSheet: React.FC<FilterBottomSheetProps> = ({
  visible,
  onClose,
  selectedStatus,
  selectedCompetition,
  onApply,
}) => {
  const insets = useSafeAreaInsets();
  const [localStatus, setLocalStatus] = useState(selectedStatus || 'all');
  const [localCompetition, setLocalCompetition] = useState(selectedCompetition || 'all');

  useEffect(() => {
    if (visible) {
      setLocalStatus(selectedStatus || 'all');
      setLocalCompetition(selectedCompetition || 'all');
    }
  }, [visible, selectedStatus, selectedCompetition]);

  const handleApply = () => {
    onApply(localStatus, localCompetition);
    onClose();
  };

  const handleReset = () => {
    setLocalStatus('all');
    setLocalCompetition('all');
    onApply('all', 'all');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
            <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom + 14, 24) }]}>
              {/* Top Drag Indicator */}
              <View style={styles.indicatorContainer}>
                <View style={styles.indicatorPill} />
              </View>

              {/* Header */}
              <View style={styles.headerRow}>
                <Text style={styles.sheetTitle}>Filter Matches</Text>
                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  activeOpacity={0.78}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel="Close filter sheet"
                >
                  <X size={18} color="#FFFFFF" strokeWidth={2.3} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                {/* 1. Match Status Section */}
                <Text style={styles.sectionLabel}>Match Status</Text>
                <View style={styles.chipsContainer}>
                  {STATUS_OPTIONS.map(opt => {
                    const isSelected = localStatus === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        activeOpacity={0.8}
                        style={[styles.chip, isSelected && styles.chipActive]}
                        onPress={() => setLocalStatus(opt.id)}
                      >
                        {opt.isLive && <View style={styles.liveRedDot} />}
                        <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                        {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={2.6} style={styles.checkIcon} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* 2. Competition Section */}
                <Text style={[styles.sectionLabel, { marginTop: 18 }]}>Competition</Text>
                <View style={styles.chipsContainer}>
                  {COMPETITION_OPTIONS.map(opt => {
                    const isSelected = localCompetition === opt.id;
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        activeOpacity={0.8}
                        style={[styles.chip, isSelected && styles.chipActive]}
                        onPress={() => setLocalCompetition(opt.id)}
                      >
                        {opt.compId && (
                          <CompetitionLogo
                            competitionId={opt.compId}
                            sport={opt.sport || 'soccer'}
                            size={18}
                            containerStyle={{ marginRight: 6 }}
                          />
                        )}
                        <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                          {opt.label}
                        </Text>
                        {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={2.6} style={styles.checkIcon} />}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.resetBtn}
                  onPress={handleReset}
                >
                  <Text style={styles.resetBtnText}>Reset</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.applyBtn}
                  onPress={handleApply}
                >
                  <Text style={styles.applyBtnText}>Apply Filters</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 4, 10, 0.65)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#1E1730',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingBottom: 24,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 12,
  },
  indicatorContainer: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  indicatorPill: {
    width: 40,
    height: 4.5,
    borderRadius: 2.25,
    backgroundColor: '#3A3055',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(18, 16, 28, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingVertical: 18,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 12,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceCard,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 18,
  },
  chipActive: {
    backgroundColor: '#7952FC',
  },
  liveRedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 7,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  checkIcon: {
    marginLeft: 7,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  resetBtn: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    backgroundColor: Colors.surfaceCard,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  applyBtn: {
    flex: 2,
    height: 50,
    borderRadius: 16,
    backgroundColor: '#7952FC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7952FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  applyBtnText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default FilterBottomSheet;
