import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { LucideIcon } from 'lucide-react-native';
import Colors from '../../theme/colors';
import {
  EmptyStateIllustration,
  EmptyIllustrationVariant,
} from './EmptyStateIllustration';

interface AppEmptyStateProps {
  variant: EmptyIllustrationVariant;
  title: string;
  subtitle: string;
  compact?: boolean;
  actionLabel?: string;
  ActionIcon?: LucideIcon;
  onAction?: () => void;
  style?: ViewStyle;
}

/**
 * Shared borderless, gradient-free dark-theme empty state component for BALLIVE screens & modals.
 */
export const AppEmptyState: React.FC<AppEmptyStateProps> = ({
  variant,
  title,
  subtitle,
  compact = false,
  actionLabel,
  ActionIcon,
  onAction,
  style,
}) => {
  return (
    <View style={[styles.container, compact && styles.containerCompact, style]}>
      <View style={[styles.illustrationWrap, compact && styles.illustrationWrapCompact]}>
        <EmptyStateIllustration
          variant={variant}
          width={compact ? 110 : 132}
          height={compact ? 82 : 98}
        />
      </View>

      <Text style={[styles.title, compact && styles.titleCompact]}>{title}</Text>
      <Text style={[styles.subtitle, compact && styles.subtitleCompact]}>{subtitle}</Text>

      {actionLabel && onAction ? (
        <TouchableOpacity
          style={[styles.actionBtn, compact && styles.actionBtnCompact]}
          activeOpacity={0.82}
          onPress={onAction}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          {ActionIcon ? <ActionIcon size={15} color="#FFFFFF" strokeWidth={2.3} /> : null}
          <Text style={styles.actionBtnText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 48,
    paddingBottom: 32,
  },
  containerCompact: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
  },
  illustrationWrap: {
    marginBottom: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrationWrapCompact: {
    marginBottom: 10,
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 15,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 280,
  },
  subtitleCompact: {
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  actionBtn: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#7952FC',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
  },
  actionBtnCompact: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9.5,
  },
  actionBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default AppEmptyState;
