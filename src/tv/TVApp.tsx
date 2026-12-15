import React from 'react';
import { View, StyleSheet } from 'react-native';
import Colors from '../theme/colors';
import { NavigationProvider, useAppNavigation } from '../navigation/NavigationContext';
import { TabDestination } from '../components/navigation/BottomNavigation';
import { subscribeToAuthState } from '../services/authService';
import { startupPreloader } from '../services/startupPreloader';
import { ProfileStorage } from '../services/profileStorage';
import { streamingApiService } from '../services/streamingApiService';
import { startTVKeyBus } from './tvKeyBus';
import { TVSplashScreen } from './screens/TVSplashScreen';
import { TVAuthPairingScreen } from './screens/TVAuthPairingScreen';
import { TVHomeScreen } from './screens/TVHomeScreen';
import { TVNewsScreen } from './screens/TVNewsScreen';
import { TVProfileScreen } from './screens/TVProfileScreen';

// TV-native: purpose-built for browsing + streaming, not a phone-UI port.
import { TVCategoryMatchesScreen } from './screens/TVCategoryMatchesScreen';
import { TVLivePlayerScreen } from './screens/TVLivePlayerScreen';
import { TVUpcomingPreviewScreen } from './screens/TVUpcomingPreviewScreen';
import { TVErrorBoundary } from './components/TVErrorBoundary';

// Bridge screens: real, functional, correct data — not yet re-skinned for 10-foot/D-pad.
import { TeamDetailsScreen } from '../screens/TeamDetailsScreen';
import { CompetitionDetailsScreen } from '../screens/CompetitionDetailsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { AllLiveStreamsScreen } from '../screens/AllLiveStreamsScreen';
import { AllCompetitionsScreen } from '../screens/AllCompetitionsScreen';
import { AllLeaguesScreen } from '../screens/AllLeaguesScreen';
import { AllTeamsScreen } from '../screens/AllTeamsScreen';

const TVAppContent: React.FC = () => {
  const { currentRoute, activeTab, switchTab, stack } = useAppNavigation();
  const [authGate, setAuthGate] = React.useState<'checking' | 'required' | 'authenticated'>('checking');
  const [startupReady, setStartupReady] = React.useState(false);
  const [progress, setProgress] = React.useState(0.1);

  React.useEffect(() => {
    let isMounted = true;
    startTVKeyBus();
    startupPreloader.warmCoreAssetsOnStartup();

    const unsubscribeAuth = subscribeToAuthState(user => {
      if (isMounted) setAuthGate(user ? 'authenticated' : 'required');
    });

    const tasks = [ProfileStorage.init(), streamingApiService.initDiskCache()];
    let done = 0;
    tasks.forEach(t =>
      Promise.resolve(t)
        .catch(() => undefined)
        .finally(() => {
          if (!isMounted) return;
          done += 1;
          setProgress(0.1 + (done / tasks.length) * 0.9);
          if (done === tasks.length) setStartupReady(true);
        })
    );

    const failsafe = setTimeout(() => {
      if (!isMounted) return;
      setAuthGate(prev => (prev === 'checking' ? 'required' : prev));
      setStartupReady(true);
    }, 3000);

    return () => {
      isMounted = false;
      unsubscribeAuth();
      clearTimeout(failsafe);
    };
  }, []);

  if (!startupReady || authGate === 'checking') {
    return <TVSplashScreen progress={progress} />;
  }

  if (authGate === 'required') {
    return <TVAuthPairingScreen />;
  }

  const isMainRoute = currentRoute.name === 'Main';

  const renderTab = (tab: TabDestination) => {
    switch (tab) {
      case 'Home':
        return <TVHomeScreen activeTab={activeTab} onSelectTab={switchTab} />;
      case 'News':
        return <TVNewsScreen activeTab={activeTab} onSelectTab={switchTab} />;
      case 'Profile':
        return <TVProfileScreen activeTab={activeTab} onSelectTab={switchTab} />;
      default:
        return null;
    }
  };

  const renderDetail = () => {
    switch (currentRoute.name) {
      case 'CategoryMatches':
        return (
          <TVCategoryMatchesScreen
            key={currentRoute.params.categoryId}
            categoryId={currentRoute.params.categoryId}
            title={currentRoute.params.title}
            sport={currentRoute.params.sport}
          />
        );
      case 'AllLiveStreams':
        return <AllLiveStreamsScreen initialSportParam={currentRoute.params?.initialSport} />;
      case 'TVLivePlayer':
        return (
          <TVLivePlayerScreen
            key={`tv-live-${currentRoute.params.match.id}-${stack.length}`}
            match={currentRoute.params.match}
          />
        );
      case 'TVUpcomingPreview':
        return (
          <TVUpcomingPreviewScreen
            key={`tv-upcoming-${currentRoute.params.matchup.id}-${stack.length}`}
            matchup={currentRoute.params.matchup}
          />
        );
      // Any screen still using the mobile navHelpers (TeamDetails, CompetitionDetails,
      // Notifications, AllLiveStreams) lands here when it taps a match — redirected to
      // the same TV-native fullscreen destinations so no phone-style details page ever
      // renders on TV, regardless of entry point.
      case 'LiveStreamDetails':
        return (
          <TVLivePlayerScreen
            key={`tv-live-${currentRoute.params.match.id}-${stack.length}`}
            match={currentRoute.params.match}
          />
        );
      case 'MatchDetails':
        return (
          <TVUpcomingPreviewScreen
            key={`tv-upcoming-${currentRoute.params.matchup.id}-${stack.length}`}
            matchup={currentRoute.params.matchup}
          />
        );
      case 'TeamDetails':
        return <TeamDetailsScreen key={currentRoute.params.team.id} team={currentRoute.params.team} />;
      case 'CompetitionDetails':
        return (
          <CompetitionDetailsScreen
            key={currentRoute.params.competition.id}
            competition={currentRoute.params.competition}
          />
        );
      case 'AllCompetitions':
        return <AllCompetitionsScreen />;
      case 'AllLeagues':
        return <AllLeaguesScreen />;
      case 'AllTeams':
        return <AllTeamsScreen />;
      case 'Notifications':
        return <NotificationsScreen />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.root}>
      <TVErrorBoundary resetKey={isMainRoute ? `tab-${activeTab}` : `route-${currentRoute.name}-${stack.length}`}>
        {isMainRoute ? renderTab(activeTab) : renderDetail()}
      </TVErrorBoundary>
    </View>
  );
};

export const TVApp: React.FC = () => (
  <NavigationProvider>
    <TVAppContent />
  </NavigationProvider>
);

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});

export default TVApp;
