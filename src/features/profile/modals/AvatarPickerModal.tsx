import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  NativeSyntheticEvent,
  NativeScrollEvent,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft, Pencil } from 'lucide-react-native';
import Colors from '../../../theme/colors';
import {
  PROFILE_AVATARS,
  ProfileAvatarOption,
  resolveProfileAvatar,
  getAvatarImageStyle,
} from '../../../constants/avatars';

interface AvatarPickerModalProps {
  visible: boolean;
  currentAvatarId: string;
  currentAvatarBg: string;
  onClose: () => void;
  onSave: (avatarId: string, avatarBg: string) => void;
}

const PAGE_SIZE = 12;

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  visible,
  currentAvatarId,
  currentAvatarBg,
  onClose,
  onSave,
}) => {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const pagerRef = useRef<ScrollView>(null);

  const initialOption = resolveProfileAvatar(currentAvatarId);
  const [selectedId, setSelectedId] = useState(initialOption.id);
  const [selectedBg, setSelectedBg] = useState(currentAvatarBg || initialOption.defaultBg);
  const [pageIndex, setPageIndex] = useState(0);

  const pages = useMemo(() => {
    const chunked: ProfileAvatarOption[][] = [];
    for (let i = 0; i < PROFILE_AVATARS.length; i += PAGE_SIZE) {
      chunked.push(PROFILE_AVATARS.slice(i, i + PAGE_SIZE));
    }
    return chunked;
  }, []);

  useEffect(() => {
    if (visible) {
      const opt = resolveProfileAvatar(currentAvatarId);
      setSelectedId(opt.id);
      setSelectedBg(currentAvatarBg || opt.defaultBg);

      const idx = PROFILE_AVATARS.findIndex(a => a.id === opt.id);
      const targetPage = idx >= 0 ? Math.floor(idx / PAGE_SIZE) : 0;
      setPageIndex(targetPage);

      setTimeout(() => {
        pagerRef.current?.scrollTo({
          x: targetPage * cardInnerWidth,
          animated: false,
        });
      }, 40);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, currentAvatarId, currentAvatarBg]);

  const cardHorizontalMargin = 16;
  const cardInnerPadding = 16;
  const cardWidth = Math.max(280, windowWidth - cardHorizontalMargin * 2);
  const cardInnerWidth = cardWidth - cardInnerPadding * 2;
  const columnGap = 12;
  const itemSize = Math.min(72, Math.floor((cardInnerWidth - columnGap * 3) / 4));

  const activeAvatar = resolveProfileAvatar(selectedId);
  const ActiveFallbackIcon = activeAvatar.icon;

  const handleSelectOption = (item: ProfileAvatarOption) => {
    setSelectedId(item.id);
    setSelectedBg(item.defaultBg);
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextPage = Math.round(offsetX / Math.max(1, cardInnerWidth));
    if (nextPage >= 0 && nextPage < pages.length) {
      setPageIndex(nextPage);
    }
  };

  const handleSave = () => {
    onSave(selectedId, selectedBg);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            paddingTop: Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 18),
          },
        ]}
      >
        <StatusBar barStyle="light-content" backgroundColor="#0E0D14" translucent />

        {/* ── TOP HEADER: < Back + Centered Profile Title ── */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Back to profile"
          >
            <ChevronLeft size={24} color="#FFFFFF" strokeWidth={2.3} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Profile</Text>

          <View style={styles.headerSpacer} />
        </View>

        {/* ── LARGE ACTIVE AVATAR PREVIEW CIRCLE ── */}
        <View style={styles.previewArea}>
          <View style={styles.previewWrap}>
            <View style={[styles.previewCircle, { backgroundColor: selectedBg }]}>
              {activeAvatar.source ? (
                <Image
                  source={activeAvatar.source}
                  style={getAvatarImageStyle(activeAvatar)}
                  resizeMode="contain"
                />
              ) : (
                <ActiveFallbackIcon size={44} color="#FFFFFF" strokeWidth={2.2} />
              )}
            </View>
            <View style={styles.previewEditBadge}>
              <Pencil size={13} color="#FFFFFF" strokeWidth={2.4} />
            </View>
          </View>
          <Text style={styles.previewNameLabel}>{activeAvatar.label}</Text>
        </View>

        {/* ── ROUNDED DARK AVATAR GRID CARD ── */}
        <View style={[styles.selectorCard, { paddingHorizontal: cardInnerPadding }]}>
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            style={{ width: cardInnerWidth }}
          >
            {pages.map((pageItems, pIdx) => (
              <View
                key={`avatar-page-${pIdx}`}
                style={[styles.gridPage, { width: cardInnerWidth, rowGap: 18 }]}
              >
                {pageItems.map(item => {
                  const isSelected = selectedId === item.id;
                  const FallbackIcon = item.icon;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.gridCell,
                        { width: Math.floor(cardInnerWidth / 4) },
                      ]}
                      activeOpacity={0.8}
                      onPress={() => handleSelectOption(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Select ${item.label} avatar`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View
                        style={[
                          styles.ringOuter,
                          {
                            width: itemSize + 8,
                            height: itemSize + 8,
                            borderRadius: (itemSize + 8) / 2,
                            borderColor: isSelected ? '#8B5CF6' : 'transparent',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.avatarDisc,
                            {
                              width: itemSize,
                              height: itemSize,
                              borderRadius: itemSize / 2,
                              backgroundColor: item.defaultBg,
                            },
                          ]}
                        >
                          {item.source ? (
                            <Image
                              source={item.source}
                              style={getAvatarImageStyle(item)}
                              resizeMode="contain"
                            />
                          ) : (
                            <FallbackIcon size={24} color="#FFFFFF" strokeWidth={2.2} />
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          {/* Side-by-side Cancel / Save inside bottom of card */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelButton}
              activeOpacity={0.78}
              onPress={onClose}
              accessibilityRole="button"
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveButton}
              activeOpacity={0.85}
              onPress={handleSave}
              accessibilityRole="button"
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── PAGING DOTS BELOW CARD ── */}
        {pages.length > 1 && (
          <View style={styles.dotsRow}>
            {pages.map((_, idx) => {
              const active = idx === pageIndex;
              return (
                <TouchableOpacity
                  key={`dot-${idx}`}
                  onPress={() => {
                    setPageIndex(idx);
                    pagerRef.current?.scrollTo({
                      x: idx * cardInnerWidth,
                      animated: true,
                    });
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                >
                  <View style={[styles.dot, active ? styles.dotActive : styles.dotInactive]} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    height: 44,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerSpacer: {
    width: 38,
  },
  previewArea: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  previewWrap: {
    position: 'relative',
  },
  previewCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEditBadge: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#7650F6',
    borderWidth: 2,
    borderColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewNameLabel: {
    marginTop: 10,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#D5CFE6',
    letterSpacing: 0.1,
  },
  selectorCard: {
    marginHorizontal: 16,
    backgroundColor: '#191722',
    borderRadius: 24,
    paddingTop: 22,
    paddingBottom: 18,
  },
  gridPage: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    paddingBottom: 6,
  },
  gridCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarDisc: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 22,
  },
  cancelButton: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#353047',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  saveButton: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    backgroundColor: '#7650F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  dot: {
    height: 7,
    borderRadius: 3.5,
  },
  dotActive: {
    width: 20,
    backgroundColor: '#7650F6',
  },
  dotInactive: {
    width: 7,
    backgroundColor: '#3A334D',
  },
});

export default AvatarPickerModal;
