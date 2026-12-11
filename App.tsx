import React from 'react';
import { View, StyleSheet, StatusBar, Platform } from 'react-native';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import Colors from './src/theme/colors';
import { HomeScreen } from './src/screens/HomeScreen';
import { DiscoverScreen } from './src/screens/DiscoverScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { NewsScreen } from './src/screens/NewsScreen';
import { MatchDetailsScreen } from './src/screens/MatchDetailsScreen';
import { TeamDetailsScreen } from './src/screens/TeamDetailsScreen';
import { CompetitionDetailsScreen } from './src/screens/CompetitionDetailsScreen';
import { AllCompetitionsScreen } from './src/screens/AllCompetitionsScreen';
import { AllLeaguesScreen } from './src/screens/AllLeaguesScreen';
import { AllTeamsScreen } from './src/screens/AllTeamsScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { AllLiveStreamsScreen } from './src/screens/AllLiveStreamsScreen';
import { CategoryMatchesScreen } from './src/screens/CategoryMatchesScreen';
import { LiveStreamDetailsScreen } from './src/screens/LiveStreamDetailsScreen';
import {
  NavigationProvider,
  useAppNavigation,
} from './src/navigation/NavigationContext';
import {
  BottomNavigation,
  TabDestination,
} from './src/components/navigation/BottomNavigation';
import { startupPreloader } from './src/services/startupPreloader';
import { ProfileStorage } from './src/services/profileStorage';
import { imageCacheService } from './src/services/imageCacheService';
import { streamingApiService } from './src/services/streamingApiService';
import { popularTeamsService } from './src/services/popularTeamsService';
import { BrandedSplashScreen } from './src/components/common/BrandedSplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { OnboardingStorage } from './src/services/onboardingStorage';
import { AuthScreen } from './src/screens/AuthScreen';
import { subscribeToAuthState } from './src/services/authService';
import {
  registerForPushNotifications,
  unregisterPushToken,
  addNotificationResponseListener,
} from './src/services/notificationService';
import { determineMatchRoute, findCompetitionById } from './src/navigation/navHelpers';
import { isTVDevice } from './src/utils/deviceType';
import { TVApp } from './src/tv/TVApp';

interface PersistentTabsLayerProps {
  activeTab: TabDestination;
  isMainRoute: boolean;
  visitedTabs: Record<TabDestination, boolean>;
}

const PersistentTabsLayer: React.FC<PersistentTabsLayerProps> = React.memo(
  ({ activeTab, isMainRoute, visitedTabs }) => {
    const shouldRenderTab = (tab: TabDestination) => visitedTabs[tab] || activeTab === tab;

    return (
      <View style={[styles.mainTabsContainer, !isMainRoute && styles.hiddenPane]}>
        <View style={[styles.tabPane, activeTab === 'Home' ? styles.visiblePane : styles.hiddenPane]}>
          {shouldRenderTab('Home') && (
            <HomeScreen isFocused={isMainRoute && activeTab === 'Home'} />
          )}
        </View>
        <View style={[styles.tabPane, activeTab === 'Discover' ? styles.visiblePane : styles.hiddenPane]}>
          {shouldRenderTab('Discover') && (
            <DiscoverScreen isFocused={isMainRoute && activeTab === 'Discover'} />
          )}
        </View>
        <View style={[styles.tabPane, activeTab === 'News' ? styles.visiblePane : styles.hiddenPane]}>
          {shouldRenderTab('News') && (
            <NewsScreen isFocused={isMainRoute && activeTab === 'News'} />
          )}
        </View>
        <View style={[styles.tabPane, activeTab === 'Profile' ? styles.visiblePane : styles.hiddenPane]}>
          {shouldRenderTab('Profile') && (
            <ProfileScreen isFocused={isMainRoute && activeTab === 'Profile'} />
          )}
        </View>
      </View>
    );
  }
);

const DetailScreenHost: React.FC<{ currentRoute: ReturnType<typeof useAppNavigation>['currentRoute']; stackLength: number }> = React.memo(
  ({ currentRoute, stackLength }) => {
    switch (currentRoute.name) {
      case 'CategoryMatches':
        return (
          <CategoryMatchesScreen
            key={currentRoute.params.categoryId}
            categoryId={currentRoute.params.categoryId}
            title={currentRoute.params.title}
            sport={currentRoute.params.sport}
          />
        );
      case 'AllLiveStreams':
        return <AllLiveStreamsScreen initialSportParam={currentRoute.params?.initialSport} />;
      case 'LiveStreamDetails':
        return (
          <LiveStreamDetailsScreen
            key={`live-${currentRoute.params.match.id}-${stackLength}`}
            match={currentRoute.params.match}
          />
        );
      case 'MatchDetails':
        return (
          <MatchDetailsScreen
            key={`match-${currentRoute.params.matchup.id}-${stackLength}`}
            matchup={currentRoute.params.matchup}
          />
        );
      case 'TeamDetails':
        return (
          <TeamDetailsScreen
            key={currentRoute.params.team.id}
            team={currentRoute.params.team}
          />
        );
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
  }
);

const AppContent: React.FC = () => {
  const { currentRoute, activeTab, switchTab, isFullscreen, stack, navigate } = useAppNavigation();

  const [startupProgress, setStartupProgress] = React.useState(0.12);
  const [isStartupReady, setIsStartupReady] = React.useState(false);
  const [showSplash, setShowSplash] = React.useState(true);
  const [onboardingGate, setOnboardingGate] = React.useState<'checking' | 'required' | 'completed'>(
    () => (OnboardingStorage.isInitialized()
      ? OnboardingStorage.hasCompletedOnboarding()
        ? 'completed'
        : 'required'
      : 'checking')
  );
  const [authGate, setAuthGate] = React.useState<'checking' | 'required' | 'authenticated'>('checking');

  React.useEffect(() => {
    let isMounted = true;

    // Android edge-to-edge & white status icons are owned natively by MainActivity/SystemBarsModule;
    // keep iOS StatusBar light-content without triggering Android WindowUtil inset listeners.
    if (Platform.OS === 'ios') {
      StatusBar.setBarStyle('light-content');
    }

    startupPreloader.warmCoreAssetsOnStartup();

    const onboardingTask = OnboardingStorage.init()
      .then(done => {
        if (isMounted) {
          setOnboardingGate(done ? 'completed' : 'required');
        }
      })
      .catch(() => {
        if (isMounted) {
          setOnboardingGate('completed');
        }
      });

    // Session restoration: separate from onboarding completion so a returning
    // logged-out user lands on Login, not back through onboarding.
    const unsubscribeAuth = subscribeToAuthState(user => {
      if (isMounted) {
        setAuthGate(user ? 'authenticated' : 'required');
      }
      if (user) {
        registerForPushNotifications(user.uid).catch(() => {});
      } else {
        unregisterPushToken().catch(() => {});
      }
    });

    const tasks: Array<Promise<unknown>> = [
      onboardingTask,
      ProfileStorage.init(),
      imageCacheService.init(),
      popularTeamsService.init(),
      streamingApiService.initDiskCache(),
    ];

    let completedCount = 0;
    const totalTasks = tasks.length;

    const trackedTasks = tasks.map(task =>
      Promise.resolve(task)
        .catch(() => undefined)
        .finally(() => {
          if (!isMounted) return;
          completedCount += 1;
          setStartupProgress(0.12 + (completedCount / totalTasks) * 0.88);
        })
    );

    Promise.allSettled(trackedTasks).then(() => {
      if (!isMounted) return;
      setStartupProgress(1);
      setIsStartupReady(true);
    });

    // Guarantee launch never stalls past ~2.1s on sluggish local storage
    const readyFailsafe = setTimeout(() => {
      if (!isMounted) return;
      setOnboardingGate(prev =>
        prev === 'checking'
          ? OnboardingStorage.hasCompletedOnboarding()
            ? 'completed'
            : 'required'
          : prev
      );
      setAuthGate(prev => (prev === 'checking' ? 'required' : prev));
      setStartupProgress(1);
      setIsStartupReady(true);
    }, 2100);

    // Ultimate safety guard so splash never stays mounted past 3.6s
    const unmountFailsafe = setTimeout(() => {
      if (!isMounted) return;
      setOnboardingGate(prev =>
        prev === 'checking'
          ? OnboardingStorage.hasCompletedOnboarding()
            ? 'completed'
            : 'required'
          : prev
      );
      setAuthGate(prev => (prev === 'checking' ? 'required' : prev));
      setShowSplash(false);
    }, 3600);

    return () => {
      isMounted = false;
      unsubscribeAuth();
      clearTimeout(readyFailsafe);
      clearTimeout(unmountFailsafe);
    };
  }, []);

  // Tapping a push notification opens the right screen: a match-shaped payload
  // routes exactly like an in-app match card (live vs. finished), a competition
  // id opens that competition page. Malformed/missing payloads are ignored.
  React.useEffect(() => {
    const unsubscribe = addNotificationResponseListener(data => {
      try {
        if (data?.matchupJson) {
          const matchup = JSON.parse(data.matchupJson as string);
          navigate(determineMatchRoute(matchup));
        } else if (data?.competitionId) {
          navigate({
            name: 'CompetitionDetails',
            params: { competition: findCompetitionById(String(data.competitionId)) },
          });
        }
      } catch {
        // malformed notification payload — ignore rather than navigate somewhere wrong
      }
    });
    return unsubscribe;
  }, [navigate]);

  // Lazy tab mounting: mount synchronously on first active frame, then retain in memory for 0ms switching
  const [visitedTabs, setVisitedTabs] = React.useState<Record<TabDestination, boolean>>({
    Home: true,
    Discover: false,
    News: false,
    Profile: false,
  });

  React.useEffect(() => {
    if (!visitedTabs[activeTab]) {
      setVisitedTabs(prev => ({ ...prev, [activeTab]: true }));
    }
  }, [activeTab, visitedTabs]);

  const handleCompleteOnboarding = React.useCallback(() => {
    OnboardingStorage.markCompleted().catch(() => {});
    switchTab('Home');
    setOnboardingGate('completed');
  }, [switchTab]);

  const isMainRoute = currentRoute.name === 'Main';
  const showMainApp = onboardingGate === 'completed' && authGate === 'authenticated';
  const showAuthScreen = onboardingGate === 'completed' && authGate === 'required';

  return (
    <View style={isFullscreen && showMainApp ? styles.fullscreenRootContainer : styles.rootContainer}>
      {onboardingGate === 'required' ? (
        <OnboardingScreen onComplete={handleCompleteOnboarding} />
      ) : showAuthScreen ? (
        <AuthScreen />
      ) : showMainApp ? (
        <>
          {/* Screen View */}
          <View style={isFullscreen ? styles.fullscreenScreenContainer : styles.screenContainer}>
            {/* Persistent Bottom Tab Screens */}
            <PersistentTabsLayer
              activeTab={activeTab}
              isMainRoute={isMainRoute}
              visitedTabs={visitedTabs}
            />

            {/* Stack Detail Screen */}
            {!isMainRoute && (
              <DetailScreenHost currentRoute={currentRoute} stackLength={stack.length} />
            )}
          </View>

          {/* Anchored Bottom Navigation Bar */}
          {!isFullscreen && (
            <BottomNavigation
              activeTab={activeTab}
              onTabChange={switchTab}
            />
          )}
        </>
      ) : null}

      {/* Animated BALLIVE Launch Splash driven by real startup milestones */}
      {showSplash && (
        <BrandedSplashScreen
          progress={startupProgress}
          isReady={isStartupReady && onboardingGate !== 'checking' && authGate !== 'checking'}
          onComplete={() => setShowSplash(false)}
        />
      )}
    </View>
  );
};

export default function App() {
  if (isTVDevice()) {
    return (
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <TVApp />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <NavigationProvider>
        <AppContent />
      </NavigationProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  fullscreenRootContainer: {
    flex: 1,
    backgroundColor: '#000000',
  },
  screenContainer: {
    flex: 1,
  },
  fullscreenScreenContainer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 9999,
  },
  mainTabsContainer: {
    flex: 1,
  },
  tabPane: {
    flex: 1,
  },
  visiblePane: {
    display: 'flex',
  },
  hiddenPane: {
    display: 'none',
  },
});
