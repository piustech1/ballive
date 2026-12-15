import {
  deduplicateMatchups,
  getCanonicalEventId,
  getEATYYYYMMDD,
  isSameFixture,
  type FixtureIdentityLike,
} from '../matchStatus';

const FIXED_NOW = new Date('2026-06-15T12:00:00.000Z').getTime(); // 15:00 EAT
const ONE_HOUR = 60 * 60 * 1000;
const ONE_DAY = 24 * ONE_HOUR;
const DEFAULT_CREST =
  'https://a.espncdn.com/combiner/i?img=/i/teamlogos/default-team-logo-500.png';

function buildMatch(overrides: Partial<FixtureIdentityLike> = {}): FixtureIdentityLike {
  return {
    id: 'dag-ars-che',
    sport: 'soccer',
    competition: 'Premier League',
    competitionLogo: 'https://logos/pl.png',
    status: 'LIVE',
    isLive: true,
    minute: 55,
    playTime: "55'",
    kickoffTimestamp: FIXED_NOW + ONE_HOUR,
    homeTeam: 'Arsenal',
    awayTeam: 'Chelsea',
    hasLiveStream: true,
    streamUrl: 'https://streams/ars-che.json',
    streams: [
      { id: 'srv-1', name: 'Server 1', url: 'https://streams/ars-che.json' },
    ],
    imageUrl: 'https://artwork/ars-che.jpg',
    homeBadge: 'https://crests/arsenal.png',
    awayBadge: 'https://crests/chelsea.png',
    ...overrides,
  };
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(FIXED_NOW);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('deduplicateMatchups', () => {
  it('collapses duplicate records that share a provider id', () => {
    const first = buildMatch();
    const second = buildMatch({ title: 'Arsenal vs Chelsea (duplicate)' } as never);

    const result = deduplicateMatchups([first, second]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('dag-ars-che');
  });

  it('merges a live Football-Data record with no kickoff timestamp into the DAG live record', () => {
    const footballDataLive: FixtureIdentityLike = {
      id: 'fb-live-991',
      sport: 'soccer',
      competition: 'Premier League',
      status: undefined,
      isLive: undefined,
      minute: 45,
      kickoffTime: "45' Live",
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      hasLiveStream: true,
      streamUrl: 'https://streams/fb-ars-che.json',
    };

    const dagLive = buildMatch({ minute: 55 });
    const result = deduplicateMatchups([footballDataLive, dagLive]);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('LIVE');
    expect(result[0].id).toBe('dag-ars-che');
    expect(result[0].streamUrl).toBe('https://streams/ars-che.json');
  });

  it('collapses reversed home/away provider records on the same EAT day', () => {
    const espn = buildMatch({ id: 'espn-pl-100', homeTeam: 'Arsenal', awayTeam: 'Chelsea' });
    const footballData = buildMatch({
      id: 'sched-fd-200',
      homeTeam: 'Chelsea',
      awayTeam: 'Arsenal',
      status: 'UPCOMING',
      isLive: false,
      minute: 0,
      hasLiveStream: false,
      streamUrl: undefined,
      streams: [],
    });

    const result = deduplicateMatchups([espn, footballData]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('espn-pl-100');
  });

  it('keeps the same teams on different EAT days as separate fixtures', () => {
    const today = buildMatch({ id: 'today', kickoffTimestamp: FIXED_NOW + ONE_HOUR });
    const tomorrow = buildMatch({
      id: 'tomorrow',
      kickoffTimestamp: FIXED_NOW + 25 * ONE_HOUR,
    });

    const result = deduplicateMatchups([today, tomorrow]);

    expect(result).toHaveLength(2);
    expect(result.map(m => m.id)).toEqual(['today', 'tomorrow']);
  });

  it('collapses the same fixture across competitions on the same EAT day', () => {
    const premierLeague = buildMatch({ id: 'espn-pl-100', competition: 'Premier League' });
    const championsLeague = buildMatch({
      id: 'fd-ucl-200',
      competition: 'UEFA Champions League',
      competitionLogo: 'https://logos/ucl.png',
    });

    const result = deduplicateMatchups([premierLeague, championsLeague]);

    expect(result).toHaveLength(1);
    expect(result[0].competition).toBe('Premier League');
  });

  it('prefers the live record over an upcoming placeholder while keeping its stream and artwork', () => {
    const upcoming: FixtureIdentityLike = {
      id: 'sched-espn-1',
      sport: 'soccer',
      competition: 'Football',
      status: 'UPCOMING',
      isLive: false,
      minute: 0,
      kickoffTimestamp: FIXED_NOW + 2 * ONE_HOUR,
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      hasLiveStream: false,
      imageUrl: 'https://artwork/verified.jpg',
      homeBadge: 'https://crests/arsenal.png',
      awayBadge: 'https://crests/chelsea.png',
    };

    const live: FixtureIdentityLike = {
      id: 'dag-ars-che',
      sport: 'soccer',
      competition: 'Premier League',
      status: 'LIVE',
      isLive: true,
      minute: 60,
      kickoffTimestamp: FIXED_NOW + 2 * ONE_HOUR,
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      hasLiveStream: true,
      streamUrl: 'https://streams/ars-che.json',
      streams: [{ id: 'srv-1', name: 'Server 1', url: 'https://streams/ars-che.json' }],
      imageUrl: null,
    };

    const result = deduplicateMatchups([upcoming, live]);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('LIVE');
    expect(result[0].id).toBe('dag-ars-che');
    expect(result[0].streamUrl).toBe('https://streams/ars-che.json');
    expect(result[0].imageUrl).toBe('https://artwork/verified.jpg');
    expect(result[0].competition).toBe('Premier League');
  });

  it('prefers a stream-bearing record over a placeholder of the same status', () => {
    const placeholder: FixtureIdentityLike = {
      id: 'placeholder-1',
      sport: 'soccer',
      competition: 'Football',
      status: 'UPCOMING',
      kickoffTimestamp: FIXED_NOW + 3 * ONE_HOUR,
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      hasLiveStream: false,
      imageUrl: null,
    };
    const withStream: FixtureIdentityLike = {
      id: 'stream-1',
      sport: 'soccer',
      competition: 'Premier League',
      status: 'UPCOMING',
      kickoffTimestamp: FIXED_NOW + 3 * ONE_HOUR,
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      hasLiveStream: true,
      streamUrl: 'https://streams/ars-che.json',
      imageUrl: 'https://artwork/verified.jpg',
    };

    const result = deduplicateMatchups([placeholder, withStream]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('stream-1');
    expect(result[0].streamUrl).toBe('https://streams/ars-che.json');
  });

  it('fills a verified nested crest from the duplicate without changing record shape', () => {
    const live: FixtureIdentityLike = {
      id: 'live-1',
      sport: 'soccer',
      competition: 'Premier League',
      status: 'LIVE',
      isLive: true,
      minute: 70,
      kickoffTimestamp: FIXED_NOW + ONE_HOUR,
      homeTeam: { name: 'Arsenal', crestUrl: DEFAULT_CREST },
      awayTeam: { name: 'Chelsea', crestUrl: DEFAULT_CREST },
      hasLiveStream: true,
      streamUrl: 'https://streams/ars-che.json',
    };
    const scheduled: FixtureIdentityLike = {
      id: 'sched-1',
      sport: 'soccer',
      competition: 'Premier League',
      status: 'UPCOMING',
      kickoffTimestamp: FIXED_NOW + ONE_HOUR,
      homeTeam: { name: 'Arsenal', crestUrl: 'https://crests/arsenal.png' },
      awayTeam: { name: 'Chelsea', crestUrl: 'https://crests/chelsea.png' },
    };

    const result = deduplicateMatchups([live, scheduled]);

    expect(result).toHaveLength(1);
    expect(result[0].status).toBe('LIVE');
    const homeTeam = result[0].homeTeam;
    const awayTeam = result[0].awayTeam;
    expect(typeof homeTeam).toBe('object');
    expect(typeof awayTeam).toBe('object');
    expect((homeTeam as { crestUrl?: string }).crestUrl).toBe(
      'https://crests/arsenal.png'
    );
    expect((awayTeam as { crestUrl?: string }).crestUrl).toBe(
      'https://crests/chelsea.png'
    );
  });

  it('never collapses Manchester United and Manchester City fixtures', () => {
    const united = buildMatch({
      id: 'united',
      homeTeam: 'Manchester United',
      awayTeam: 'Liverpool',
    });
    const city = buildMatch({
      id: 'city',
      homeTeam: 'Manchester City',
      awayTeam: 'Liverpool',
    });

    const result = deduplicateMatchups([united, city]);

    expect(result).toHaveLength(2);
  });

  it('never collapses men and women fixtures for the same club', () => {
    const men = buildMatch({
      id: 'men',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
    });
    const women = buildMatch({
      id: 'women',
      homeTeam: 'Arsenal Women',
      awayTeam: 'Chelsea Women',
    });

    const result = deduplicateMatchups([men, women]);

    expect(result).toHaveLength(2);
  });

  it('matches a Today date label against the same timestamped fixture', () => {
    const timestamped = buildMatch({
      id: 'timestamped',
      status: 'UPCOMING',
      isLive: false,
      hasLiveStream: false,
      kickoffTimestamp: FIXED_NOW + ONE_HOUR,
    });
    const labelled: FixtureIdentityLike = {
      id: 'labelled',
      sport: 'soccer',
      competition: 'Premier League',
      status: 'UPCOMING',
      kickoffDate: 'Today',
      kickoffTime: '16:00 EAT',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
    };

    const result = deduplicateMatchups([timestamped, labelled]);

    expect(result).toHaveLength(1);
  });
});

describe('isSameFixture', () => {
  it('matches reversed home/away records within the same 18-hour window', () => {
    expect(
      isSameFixture(
        { homeTeam: 'Arsenal', awayTeam: 'Chelsea', kickoffTimestamp: FIXED_NOW },
        {
          homeTeam: 'Chelsea',
          awayTeam: 'Arsenal',
          kickoffTimestamp: FIXED_NOW + ONE_HOUR,
        }
      )
    ).toBe(true);
  });

  it('rejects the same teams on a different EAT day', () => {
    expect(
      isSameFixture(
        { homeTeam: 'Arsenal', awayTeam: 'Chelsea', kickoffTimestamp: FIXED_NOW },
        {
          homeTeam: 'Arsenal',
          awayTeam: 'Chelsea',
          kickoffTimestamp: FIXED_NOW + 25 * ONE_HOUR,
        }
      )
    ).toBe(false);
  });

  it('keeps meaningful club tokens such as United and City', () => {
    expect(
      isSameFixture(
        { homeTeam: 'Manchester United', awayTeam: 'Liverpool' },
        { homeTeam: 'Manchester City', awayTeam: 'Liverpool' }
      )
    ).toBe(false);
  });
});

describe('getCanonicalEventId', () => {
  it('is stable across reversed team order and competition spelling', () => {
    const first = getCanonicalEventId({
      sport: 'soccer',
      competition: 'Premier League',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      kickoffTimestamp: FIXED_NOW,
    });
    const second = getCanonicalEventId({
      sport: 'soccer',
      competition: 'EPL',
      homeTeam: 'Chelsea',
      awayTeam: 'Arsenal',
      kickoffTimestamp: FIXED_NOW,
    });

    expect(first).toBe(second);
    expect(first).toContain(getEATYYYYMMDD(0, new Date(FIXED_NOW)));
  });

  it('keeps generic club prefixes from leaking into the key', () => {
    const withPrefix = getCanonicalEventId({
      sport: 'soccer',
      homeTeam: 'FC Arsenal',
      awayTeam: 'Chelsea FC',
      kickoffTimestamp: FIXED_NOW,
    });
    const withoutPrefix = getCanonicalEventId({
      sport: 'soccer',
      homeTeam: 'Arsenal',
      awayTeam: 'Chelsea',
      kickoffTimestamp: FIXED_NOW,
    });

    expect(withPrefix).toBe(withoutPrefix);
  });
});
