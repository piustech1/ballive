import { useState, useEffect, useCallback, useRef } from 'react';
import { DiscoverMatchup } from '../constants/discoverData';
import { LiveMatch } from '../constants/mockData';
import { matchOfTheDayService } from '../services/matchOfTheDayService';

export function useMatchOfTheDay(availableLiveMatches: LiveMatch[] = []) {
  const [motdMatch, setMotdMatch] = useState<DiscoverMatchup | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const matchesRef = useRef<LiveMatch[]>(availableLiveMatches);
  matchesRef.current = availableLiveMatches;

  const hasMatches = availableLiveMatches.length > 0;
  const firstMatchId = availableLiveMatches[0]?.id || '';

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = matchOfTheDayService.subscribe(match => {
      if (isMounted) {
        setMotdMatch(match);
      }
    });

    matchOfTheDayService
      .getMatchOfTheDay(matchesRef.current)
      .then(match => {
        if (isMounted) {
          setMotdMatch(match);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.warn('[useMatchOfTheDay] Failed to load MOTD:', err);
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [hasMatches, firstMatchId]);

  const refreshMotd = useCallback(async () => {
    setIsLoading(true);
    try {
      const match = await matchOfTheDayService.refreshMotd(matchesRef.current);
      setMotdMatch(match);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    motdMatch,
    isLoading,
    refreshMotd,
  };
}
