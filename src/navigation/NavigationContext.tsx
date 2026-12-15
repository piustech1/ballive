import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { BackHandler } from 'react-native';
import { TabDestination } from '../components/navigation/BottomNavigation';
import { exitFullscreenMode } from '../services/fullscreenModeService';
import { isTVDevice } from '../utils/deviceType';
import {
  DiscoverMatchup,
  PopularTeam,
  PopularLeague,
  DiscoverCompetition,
} from '../constants/discoverData';

export type ScreenRoute =
  | { name: 'Main'; tab: TabDestination }
  | { name: 'CategoryMatches'; params: { categoryId: string; title?: string; sport?: string } }
  | { name: 'AllLiveStreams'; params?: { initialSport?: string } }
  | { name: 'LiveStreamDetails'; params: { match: DiscoverMatchup } }
  | { name: 'MatchDetails'; params: { matchup: DiscoverMatchup } }
  | { name: 'TVLivePlayer'; params: { match: DiscoverMatchup } }
  | { name: 'TVUpcomingPreview'; params: { matchup: DiscoverMatchup } }
  | { name: 'TeamDetails'; params: { team: PopularTeam } }
  | { name: 'CompetitionDetails'; params: { competition: DiscoverCompetition | PopularLeague } }
  | { name: 'AllCompetitions' }
  | { name: 'AllLeagues' }
  | { name: 'AllTeams' }
  | { name: 'Notifications' };

interface NavigationActionsType {
  setIsFullscreen: (val: boolean) => void;
  navigate: (route: ScreenRoute) => void;
  goBack: () => boolean;
  switchTab: (tab: TabDestination) => void;
}

interface NavigationContextType extends NavigationActionsType {
  currentRoute: ScreenRoute;
  activeTab: TabDestination;
  stack: ScreenRoute[];
  isFullscreen: boolean;
}

const NavigationActionsContext = createContext<NavigationActionsType | undefined>(undefined);
const NavigationStateContext = createContext<NavigationContextType | undefined>(undefined);

export const NavigationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<TabDestination>('Home');
  const [stack, setStack] = useState<ScreenRoute[]>([
    { name: 'Main', tab: 'Home' },
  ]);
  const [isFullscreen, setIsFullscreenState] = useState(false);

  const stackRef = useRef(stack);
  stackRef.current = stack;
  const isFullscreenRef = useRef(isFullscreen);
  isFullscreenRef.current = isFullscreen;
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const currentRoute = stack[stack.length - 1];

  const lastNavRef = useRef<{ sig: string; at: number }>({ sig: '', at: 0 });

  const setIsFullscreen = useCallback((val: boolean) => {
    isFullscreenRef.current = val;
    setIsFullscreenState(val);
  }, []);

  // Every exit path shares one transition through the display-mode service.
  const exitFullscreenIfNeeded = useCallback((): boolean => {
    if (!isFullscreenRef.current) return false;
    isFullscreenRef.current = false;
    setIsFullscreenState(false);
    void exitFullscreenMode();
    return true;
  }, []);

  const navigate = useCallback((route: ScreenRoute) => {
    exitFullscreenIfNeeded();
    let entityKey = '';
    if (route.name === 'CategoryMatches') entityKey = route.params.categoryId;
    else if (route.name === 'MatchDetails') entityKey = route.params.matchup.id;
    else if (route.name === 'LiveStreamDetails') entityKey = route.params.match.id;
    else if (route.name === 'TVLivePlayer') entityKey = route.params.match.id;
    else if (route.name === 'TVUpcomingPreview') entityKey = route.params.matchup.id;
    else if (route.name === 'TeamDetails') entityKey = route.params.team.id;
    else if (route.name === 'CompetitionDetails') entityKey = route.params.competition.id;
    else if (route.name === 'AllLiveStreams') entityKey = route.params?.initialSport || 'all';
    else if (route.name === 'Main') entityKey = route.tab;

    const sig = `${route.name}:${entityKey}`;
    const now = Date.now();
    if (sig === lastNavRef.current.sig && now - lastNavRef.current.at < 320) {
      return;
    }
    lastNavRef.current = { sig, at: now };
    setStack(prev => [...prev, route]);
  }, [exitFullscreenIfNeeded]);

  const switchTab = useCallback((tab: TabDestination) => {
    exitFullscreenIfNeeded();
    if (activeTabRef.current === tab && stackRef.current.length === 1) {
      return;
    }
    activeTabRef.current = tab;
    setActiveTab(tab);
    setStack([{ name: 'Main', tab }]);
  }, [exitFullscreenIfNeeded]);

  // On TV, BACK/EXIT must always be a guaranteed "one step back": with no stack to pop and
  // sitting on a non-Home tab, there's no bottom tab bar to tap like on mobile, so the only
  // way out used to be none at all. Falling back to the Home tab here gives the remote a
  // reliable escape hatch from literally any screen, including ones that aren't otherwise
  // reachable by D-pad. Mobile keeps its normal behavior (exits/backgrounds the app).
  const fallBackToHomeTab = useCallback((): boolean => {
    if (!isTVDevice()) return false;
    if (activeTabRef.current === 'Home') return false;
    switchTab('Home');
    return true;
  }, [switchTab]);

  const goBack = useCallback((): boolean => {
    if (exitFullscreenIfNeeded()) {
      return true;
    }
    if (stackRef.current.length > 1) {
      setStack(prev => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev));
      return true;
    }
    return fallBackToHomeTab();
  }, [exitFullscreenIfNeeded, fallBackToHomeTab]);

  // Single persistent BackHandler using refs (never torn down on stack push/pop)
  useEffect(() => {
    const onBackPress = () => {
      if (exitFullscreenIfNeeded()) {
        return true;
      }
      if (stackRef.current.length > 1) {
        setStack(prev => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev));
        return true;
      }
      return fallBackToHomeTab();
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [exitFullscreenIfNeeded, fallBackToHomeTab]);

  const actionsValue = useMemo<NavigationActionsType>(
    () => ({
      setIsFullscreen,
      navigate,
      goBack,
      switchTab,
    }),
    [setIsFullscreen, navigate, goBack, switchTab]
  );

  const stateValue = useMemo<NavigationContextType>(
    () => ({
      currentRoute,
      activeTab,
      stack,
      isFullscreen,
      setIsFullscreen,
      navigate,
      goBack,
      switchTab,
    }),
    [currentRoute, activeTab, stack, isFullscreen, setIsFullscreen, navigate, goBack, switchTab]
  );

  return (
    <NavigationActionsContext.Provider value={actionsValue}>
      <NavigationStateContext.Provider value={stateValue}>
        {children}
      </NavigationStateContext.Provider>
    </NavigationActionsContext.Provider>
  );
};

export const useAppNavigationActions = (): NavigationActionsType => {
  const context = useContext(NavigationActionsContext);
  if (!context) {
    throw new Error('useAppNavigationActions must be used within a NavigationProvider');
  }
  return context;
};

export const useAppNavigation = (): NavigationContextType => {
  const context = useContext(NavigationStateContext);
  if (!context) {
    throw new Error('useAppNavigation must be used within a NavigationProvider');
  }
  return context;
};
