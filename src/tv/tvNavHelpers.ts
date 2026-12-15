import { determineMatchRoute } from '../navigation/navHelpers';
import { ScreenRoute } from '../navigation/NavigationContext';

/**
 * TV never shows a phone-style "match details" page. A live match jumps straight
 * to the fullscreen player; anything else (upcoming/finished) jumps to a minimal
 * fullscreen preview. Reuses `determineMatchRoute`'s authoritative live/upcoming
 * classification so TV and mobile never disagree on what counts as "live".
 */
export function navigateToTVMatch(navigate: (route: ScreenRoute) => void, match: any) {
  const route = determineMatchRoute(match);
  if (route.name === 'LiveStreamDetails') {
    navigate({ name: 'TVLivePlayer', params: { match: route.params.match } });
    return;
  }
  if (route.name === 'MatchDetails') {
    navigate({ name: 'TVUpcomingPreview', params: { matchup: route.params.matchup } });
    return;
  }
  navigate(route);
}
