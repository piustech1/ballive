import React from 'react';
import { Compass } from 'lucide-react-native';
import { SavedTab } from './SavedHeader';
import { AppEmptyState } from '../../components/common/AppEmptyState';
import { EmptyIllustrationVariant } from '../../components/common/EmptyStateIllustration';

interface SavedEmptyStateProps {
  tab: SavedTab;
  onNavigateToDiscover: () => void;
}

const TAB_EMPTY_CONFIG: Record<
  SavedTab,
  {
    title: string;
    subtitle: string;
    buttonLabel: string;
    variant: EmptyIllustrationVariant;
  }
> = {
  matches: {
    title: 'No saved matches yet',
    subtitle: 'Bookmark live fixtures or upcoming kickoffs from Discover.',
    buttonLabel: 'Discover matches',
    variant: 'matches',
  },
  teams: {
    title: 'No followed teams yet',
    subtitle: 'Follow clubs across leagues to track scores and schedules.',
    buttonLabel: 'Explore teams',
    variant: 'teams',
  },
  competitions: {
    title: 'No followed competitions yet',
    subtitle: 'Follow tournaments to keep tables and fixtures close.',
    buttonLabel: 'Explore competitions',
    variant: 'competitions',
  },
};

export const SavedEmptyState: React.FC<SavedEmptyStateProps> = ({
  tab,
  onNavigateToDiscover,
}) => {
  const { title, subtitle, buttonLabel, variant } = TAB_EMPTY_CONFIG[tab];

  return (
    <AppEmptyState
      variant={variant}
      title={title}
      subtitle={subtitle}
      actionLabel={buttonLabel}
      ActionIcon={Compass}
      onAction={onNavigateToDiscover}
    />
  );
};

export default SavedEmptyState;
