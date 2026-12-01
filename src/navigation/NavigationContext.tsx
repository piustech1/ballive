import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from 'react';
import { BackHandler, NativeModules, Platform } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { TabDestination } from '../components/navigation/BottomNavigation';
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

function restorePortraitSystemBars() {
  ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
  if (Platform.OS === 'android') {
    const sysBars = NativeModules?.SystemBarsModule;
    if (sysBars && typeof sysBars.setFullscreen === 'function') {
      sysBars.setFullscreen(false);
    }
  }
}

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

  const navigate = useCallback((route: ScreenRoute) => {
    if (isFullscreenRef.current) {
      isFullscreenRef.current = false;
      setIsFullscreenState(false);
      restorePortraitSystemBars();
    }
    let entityKey = '';
    if (route.name === 'CategoryMatches') entityKey = route.params.categoryId;
    else if (route.name === 'MatchDetails') entityKey = route.params.matchup.id;
    else if (route.name === 'LiveStreamDetails') entityKey = route.params.match.id;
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
  }, []);

  const goBack = useCallback((): boolean => {
    if (isFullscreenRef.current) {
      isFullscreenRef.current = false;
      setIsFullscreenState(false);
      restorePortraitSystemBars();
      return true;
    }
    if (stackRef.current.length > 1) {
      setStack(prev => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev));
      return true;
    }
    return false;
  }, []);

  const switchTab = useCallback((tab: TabDestination) => {
    if (isFullscreenRef.current) {
      isFullscreenRef.current = false;
      setIsFullscreenState(false);
      restorePortraitSystemBars();
    }
    if (activeTabRef.current === tab && stackRef.current.length === 1) {
      return;
    }
    activeTabRef.current = tab;
    setActiveTab(tab);
    setStack([{ name: 'Main', tab }]);
  }, []);

  // Single persistent BackHandler using refs (never torn down on stack push/pop)
  useEffect(() => {
    const onBackPress = () => {
      if (isFullscreenRef.current) {
        isFullscreenRef.current = false;
        setIsFullscreenState(false);
        restorePortraitSystemBars();
        return true;
      }
      if (stackRef.current.length > 1) {
        setStack(prev => (prev.length > 1 ? prev.slice(0, prev.length - 1) : prev));
        return true;
      }
      return false;
    };

    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, []);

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
