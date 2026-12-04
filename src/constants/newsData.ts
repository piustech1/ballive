/**
 * BALLIVE News & Highlights — Data Contract + Mock Fixtures
 *
 * MOCK DATA: there is currently no backend support for written news or match
 * highlights (see Phase 1 investigation). Everything below is illustrative
 * fixture content standing in for a real API, shaped exactly like the real
 * response contract will look once the admin-managed backend exists, so that
 * swapping `src/services/newsService.ts`'s internals is the only change
 * required later — this file and every screen/hook consuming it stays the same.
 */
import { ImageSourcePropType } from 'react-native';

export type NewsCategorySlug =
  | 'football'
  | 'basketball'
  | 'tennis'
  | 'ufc'
  | 'formula1'
  | 'nfl'
  | 'nhl'
  | 'wwe';

export type NewsCategoryFilter = 'all' | NewsCategorySlug;

export interface NewsArticle {
  id: string;
  headline: string;
  summary: string;
  /** Bundled local asset (mock) or { uri } remote image (real API). Null = no image available. */
  image: ImageSourcePropType | null;
  category: NewsCategorySlug;
  /** e.g. "Al Nassr", "NBA", "Premier League" */
  contextLabel: string;
  /** Epoch milliseconds */
  publishedAt: number;
  isFeatured?: boolean;
}

export interface NewsCategoryMeta {
  slug: NewsCategoryFilter;
  label: string;
  color: string;
}

export const NEWS_CATEGORIES: NewsCategoryMeta[] = [
  { slug: 'all', label: 'All', color: '#7952FC' },
  { slug: 'football', label: 'Football', color: '#22C55E' },
  { slug: 'basketball', label: 'Basketball', color: '#F97316' },
  { slug: 'tennis', label: 'Tennis', color: '#EAB308' },
  { slug: 'ufc', label: 'UFC', color: '#EF4444' },
  { slug: 'formula1', label: 'Formula 1', color: '#3B82F6' },
  { slug: 'nfl', label: 'NFL', color: '#A855F7' },
  { slug: 'nhl', label: 'NHL', color: '#06B6D4' },
  { slug: 'wwe', label: 'WWE', color: '#EC4899' },
];

export function getNewsCategoryMeta(slug: NewsCategoryFilter): NewsCategoryMeta {
  return NEWS_CATEGORIES.find(c => c.slug === slug) || NEWS_CATEGORIES[0];
}

const HOUR = 60 * 60 * 1000;
const MIN = 60 * 1000;
const now = Date.now();

const FOOTBALL_IMG = require('../../assets/images/thumbnails/premier_league.jpg');
const CHAMPIONS_IMG = require('../../assets/images/thumbnails/champions_league.jpg');
const NBA_IMG = require('../../assets/images/thumbnails/nba.webp');
const HOCKEY_IMG = require('../../assets/images/thumbnails/hockey.jpg');

export const MOCK_NEWS: NewsArticle[] = [
  {
    id: 'news-1',
    headline: 'Title race tightens after dramatic weekend of results',
    summary: 'Three of the top four sides dropped points, throwing the run-in wide open with just weeks remaining.',
    image: FOOTBALL_IMG,
    category: 'football',
    contextLabel: 'Premier League',
    publishedAt: now - 25 * MIN,
    isFeatured: true,
  },
  {
    id: 'news-2',
    headline: 'Star forward doubtful for midweek fixture after training setback',
    summary: 'The club has not yet confirmed the extent of the knock, with a scan expected in the next 24 hours.',
    image: null,
    category: 'football',
    contextLabel: 'Al Nassr',
    publishedAt: now - 48 * MIN,
  },
  {
    id: 'news-3',
    headline: 'Playoff picture shifts after statement road win',
    summary: 'A dominant fourth quarter flipped a double-digit deficit, reshaping the conference standings.',
    image: NBA_IMG,
    category: 'basketball',
    contextLabel: 'NBA',
    publishedAt: now - 1 * HOUR - 10 * MIN,
  },
  {
    id: 'news-4',
    headline: 'Veteran champion confirms return date after injury layoff',
    summary: 'Fans can expect a full training block before any decision on a comeback fight is finalised.',
    image: null,
    category: 'ufc',
    contextLabel: 'UFC',
    publishedAt: now - 2 * HOUR,
  },
  {
    id: 'news-5',
    headline: 'Grid shake-up expected as teams confirm upgrade packages',
    summary: 'Several constructors are bringing significant aerodynamic updates to the next round.',
    image: null,
    category: 'formula1',
    contextLabel: 'Formula 1',
    publishedAt: now - 3 * HOUR - 20 * MIN,
  },
  {
    id: 'news-6',
    headline: 'Top seed cruises into the next round in straight sets',
    summary: 'A dominant display on serve kept the challenger at arm’s length throughout.',
    image: null,
    category: 'tennis',
    contextLabel: 'ATP Tour',
    publishedAt: now - 4 * HOUR,
  },
  {
    id: 'news-7',
    headline: 'Coaching staff addresses lineup changes ahead of divisional clash',
    summary: 'Several starters were held out of practice this week as the team manages a crowded injury report.',
    image: null,
    category: 'nfl',
    contextLabel: 'NFL',
    publishedAt: now - 5 * HOUR - 30 * MIN,
  },
  {
    id: 'news-8',
    headline: 'Overtime thriller decided by late power-play goal',
    summary: 'The extra frame delivered exactly the kind of finish both benches had been pushing for all night.',
    image: HOCKEY_IMG,
    category: 'nhl',
    contextLabel: 'NHL',
    publishedAt: now - 6 * HOUR,
  },
  {
    id: 'news-9',
    headline: 'Title match set for next premium event',
    summary: 'The promotion confirmed the main-event stipulation following weeks of storyline build-up.',
    image: null,
    category: 'wwe',
    contextLabel: 'WWE',
    publishedAt: now - 7 * HOUR - 15 * MIN,
  },
  {
    id: 'news-10',
    headline: 'European night ends in heartbreak after late collapse',
    summary: 'A two-goal cushion evaporated in the final ten minutes, sending the tie to away goals scrutiny.',
    image: CHAMPIONS_IMG,
    category: 'football',
    contextLabel: 'Champions League',
    publishedAt: now - 9 * HOUR,
  },
  {
    id: 'news-11',
    headline: 'Front office confirms trade ahead of upcoming deadline',
    summary: 'The move addresses a thin bench rotation heading into a stretch of back-to-back fixtures.',
    image: null,
    category: 'basketball',
    contextLabel: 'NBA',
    publishedAt: now - 11 * HOUR,
  },
  {
    id: 'news-12',
    headline: 'Rising contender called up as a short-notice replacement',
    summary: 'The late addition to the card has drawn significant attention from fans and pundits alike.',
    image: null,
    category: 'ufc',
    contextLabel: 'UFC',
    publishedAt: now - 14 * HOUR,
  },
  {
    id: 'news-13',
    headline: 'New qualifying format confirmed for upcoming race weekend',
    summary: 'The trial session format returns after a positive reception at its last outing.',
    image: null,
    category: 'formula1',
    contextLabel: 'Formula 1',
    publishedAt: now - 18 * HOUR,
  },
  {
    id: 'news-14',
    headline: 'Doubles pairing advances to the semi-finals',
    summary: 'A composed display in the deciding set sealed their spot in the final four.',
    image: null,
    category: 'tennis',
    contextLabel: 'WTA Tour',
    publishedAt: now - 22 * HOUR,
  },
];
