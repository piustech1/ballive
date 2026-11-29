import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Check } from 'lucide-react-native';
import Colors from '../../../theme/colors';
import {
  AVATAR_COLORS,
  PROFILE_AVATARS,
  resolveProfileAvatar,
  getAvatarImageStyle,
} from '../../../constants/avatars';

interface EditProfileModalProps {
  visible: boolean;
  currentName: string;
  currentAvatarId: string;
  currentAvatarBg: string;
  onClose: () => void;
  onSave: (name: string, avatarId: string, avatarBg: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  currentName,
  currentAvatarId,
  currentAvatarBg,
  onClose,
  onSave,
}) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(currentName);
  const [selectedAvatarId, setSelectedAvatarId] = useState(currentAvatarId);
  const [selectedBg, setSelectedBg] = useState(currentAvatarBg);

  useEffect(() => {
    if (visible) {
      const opt = resolveProfileAvatar(currentAvatarId);
      setName(currentName);
      setSelectedAvatarId(opt.id);
      setSelectedBg(currentAvatarBg || opt.defaultBg);
    }
  }, [visible, currentName, currentAvatarId, currentAvatarBg]);

  const activeAvatar = resolveProfileAvatar(selectedAvatarId);
  const ActiveIcon = activeAvatar.icon;

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Invalid Name', 'Please enter a valid display name.');
      return;
    }
    onSave(trimmed, selectedAvatarId, selectedBg);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.sheetContainer, { paddingBottom: Math.max(insets.bottom + 18, 24) }]}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Edit Profile & Avatar</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Live Avatar Preview */}
            <View style={styles.previewSection}>
              <View style={[styles.avatarPreview, { backgroundColor: selectedBg }]}>
                {activeAvatar.source ? (
                  <Image
                    source={activeAvatar.source}
                    style={getAvatarImageStyle(activeAvatar)}
                    resizeMode="contain"
                  />
                ) : (
                  <ActiveIcon size={34} color="#FFFFFF" strokeWidth={2.2} />
                )}
              </View>
              <Text style={styles.avatarActiveName}>{activeAvatar.label}</Text>
            </View>

            {/* Display Name Input */}
            <View style={styles.inputSection}>
              <Text style={styles.inputLabel}>Display Name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor={Colors.textPlaceholder}
                style={styles.input}
                maxLength={32}
                autoCorrect={false}
              />
            </View>

            {/* Player Avatar Carousel Strip */}
            <Text style={styles.sectionLabel}>Player Avatar</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.avatarStrip}
            >
              {PROFILE_AVATARS.map(item => {
                const IconComp = item.icon;
                const isSelected = selectedAvatarId === item.id;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[styles.avatarGridItem, isSelected && styles.avatarGridItemActive]}
                    activeOpacity={0.8}
                    onPress={() => {
                      setSelectedAvatarId(item.id);
                      setSelectedBg(item.defaultBg);
                    }}
                  >
                    <View
                      style={[
                        styles.gridCircle,
                        { backgroundColor: isSelected ? selectedBg : item.defaultBg },
                      ]}
                    >
                      {item.source ? (
                        <Image
                          source={item.source}
                          style={getAvatarImageStyle(item)}
                          resizeMode="contain"
                        />
                      ) : (
                        <IconComp size={18} color="#FFFFFF" strokeWidth={2.2} />
                      )}
                    </View>
                    <Text
                      style={[styles.gridItemLabel, isSelected && styles.gridItemLabelActive]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Color Theme Swatches */}
            <Text style={styles.sectionLabel}>Avatar Accent Color</Text>
            <View style={styles.paletteRow}>
              {AVATAR_COLORS.map(color => {
                const isSelected = selectedBg === color;
                return (
                  <TouchableOpacity
                    key={color}
                    style={[styles.colorCircle, { backgroundColor: color }]}
                    onPress={() => setSelectedBg(color)}
                    activeOpacity={0.8}
                  >
                    {isSelected && <Check size={14} color="#14111E" strokeWidth={3} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.75}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              activeOpacity={0.85}
            >
              <Text style={styles.saveBtnText}>Save Changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: '#161324',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === 'android' ? 24 : 34,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: 10,
  },
  previewSection: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  avatarPreview: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 6,
  },
  avatarActiveName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#A58BFC',
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  avatarStrip: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
    marginBottom: 16,
  },
  avatarGridItem: {
    width: 74,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    borderRadius: 14,
    backgroundColor: '#1E1A30',
  },
  avatarGridItemActive: {
    backgroundColor: '#2B2248',
  },
  gridCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 5,
  },
  gridItemLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#9891B4',
  },
  gridItemLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  paletteRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  colorCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputSection: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 6,
    fontWeight: '700',
  },
  input: {
    backgroundColor: Colors.surfaceSearch,
    borderRadius: 12,
    height: 46,
    paddingHorizontal: 14,
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 14.5,
    fontWeight: '600',
  },
  saveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#7650F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
});
