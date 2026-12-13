import type {
  BranchInfo,
  ConcessionItem,
  Movie,
  MovieFilter,
  ScreenId,
  Showtime,
} from '../types/cinema';
import {
  EMPORIUM_BRANCH,
  EMPORIUM_SCREENS,
  EMPORIUM_SCREEN_LIST,
  EMPORIUM_TIER_SHOWCASE,
} from './emporiumScreens';

export { EMPORIUM_BRANCH, EMPORIUM_SCREENS, EMPORIUM_SCREEN_LIST, EMPORIUM_TIER_SHOWCASE };

// Branch locked to Universal Cinemas flagship at Emporium Mall, Lahore (9-Screen Multiplex)
export const BRANCHES: BranchInfo[] = [EMPORIUM_BRANCH];

export const SCREEN_SPECS = EMPORIUM_SCREENS;

export const MOVIE_FILTERS: MovieFilter[] = [
  'All',
  'Action',
  'Sci-Fi',
  'Drama',
  '3D',
  'Ultra Atmos',
  'VIP Lounge',
];

export const MOVIES: Movie[] = [
  {
    id: 'obsidian-horizon',
    title: 'Obsidian Horizon',
    tagline: 'Beyond the fifth sun, silence remembers.',
    synopsis:
      'When an orbital survey team uncovers an ancient monolithic spire beneath the Khar desert, commander Tariq Vance must cross a shifting storm front before the eclipse locks the planet in perpetual night.',
    genres: ['Sci-Fi', 'Action'],
    formats: ['ULTRA ATMOS', '3D', 'VIP LOUNGE'],
    durationMinutes: 164,
    durationLabel: '2h 44m',
    censorRating: 'PG-13',
    imdbRating: '8.7',
    releaseDate: 'Now Showing',
    director: 'Denis K. Marceau',
    cast: ['Rizwan Malik', 'Clara Moreau', 'Zainab Qureshi', 'Henrik Lind'],
    language: 'English · Urdu Subtitles',
    posterImage: '/src/assets/images/poster_obsidian_horizon_1797179511782.jpg',
    heroImage: '/src/assets/images/hero_blockbuster_frame_1797179511251.jpg',
    posterTheme: {
      primary: '#0E1C3D',
      secondary: '#060B19',
      accent: '#38BDF8',
      motif: 'monolith',
    },
    isSpotlight: true,
  },
  {
    id: 'wazir-noir',
    title: 'Midnight at Wazir Gate',
    tagline: 'Every shadow in the Walled City keeps a ledger.',
    synopsis:
      'Over one monsoon night in Old Lahore, a disgraced forensic archivist races through rain-slicked bazaars to recover a ledger that implicates three dynasties before dawn prayers.',
    genres: ['Drama', 'Action'],
    formats: ['VIP LOUNGE', '2D'],
    durationMinutes: 138,
    durationLabel: '2h 18m',
    censorRating: '15+',
    imdbRating: '8.4',
    releaseDate: 'Now Showing',
    director: 'Sarmad Humayun',
    cast: ['Fawad Raza', 'Mahira Tariq', 'Salman Ashraf', 'Nadia Jamil'],
    language: 'Urdu · English Subtitles',
    posterImage: '/src/assets/images/poster_wazir_noir_1797179512365.jpg',
    heroImage: null,
    posterTheme: {
      primary: '#231314',
      secondary: '#060B19',
      accent: '#E11D48',
      motif: 'noir',
    },
  },
  {
    id: 'crimson-apex',
    title: 'Crimson Apex',
    tagline: 'Three hundred kilometers an hour leaves no room for mercy.',
    synopsis:
      'After a career-threatening crash in Monza, veteran test driver Luca Ferraro returns under floodlights with an experimental crimson chassis built to break the midnight endurance record.',
    genres: ['Action', 'Drama'],
    formats: ['ULTRA ATMOS', '3D', 'VIP LOUNGE'],
    durationMinutes: 146,
    durationLabel: '2h 26m',
    censorRating: 'PG-13',
    imdbRating: '8.2',
    releaseDate: 'Now Showing',
    director: 'Marco Bellini',
    cast: ['Lorenzo Conti', 'Freya Lindqvist', 'Hamza Siddiqui', 'Kenji Sato'],
    language: 'English',
    posterImage: '/src/assets/images/poster_crimson_apex_1797179511803.jpg',
    heroImage: null,
    posterTheme: {
      primary: '#290E14',
      secondary: '#060B19',
      accent: '#E11D48',
      motif: 'apex',
    },
  },
  {
    id: 'deep-meridian',
    title: 'Acheron: Deep Meridian',
    tagline: 'Four kilometers down, light becomes currency.',
    synopsis:
      'A three-person bathyscaphe crew descends into an uncharted Indian Ocean fault line to salvage a black box, only to discover thermal vents masking a colossal acoustic anomaly.',
    genres: ['Sci-Fi', 'Drama'],
    formats: ['ULTRA ATMOS', '3D'],
    durationMinutes: 132,
    durationLabel: '2h 12m',
    censorRating: 'PG-13',
    imdbRating: '7.9',
    releaseDate: 'Now Showing',
    director: 'Nora Takahashi',
    cast: ['Soraia Mendes', 'Daniel Wu', 'Bilal Cheema', 'Astrid Holm'],
    language: 'English',
    posterImage: '/src/assets/images/poster_deep_meridian_1797179512917.jpg',
    heroImage: null,
    posterTheme: {
      primary: '#0E1924',
      secondary: '#060B19',
      accent: '#38BDF8',
      motif: 'abyss',
    },
  },
  {
    id: 'nocturne-in-gold',
    title: 'Nocturne in Gold',
    tagline: 'One final encore before the curtain falls forever.',
    synopsis:
      'Set inside an ornate 1960s conservatory, an aging concert pianist mentors a fiercely gifted prodigy through a single winter residency while confronting a decades-old rivalry.',
    genres: ['Drama'],
    formats: ['VIP LOUNGE', '2D'],
    durationMinutes: 124,
    durationLabel: '2h 04m',
    censorRating: 'U',
    imdbRating: '8.5',
    releaseDate: 'Now Showing',
    director: 'Elena Rostova',
    cast: ['Julian Mercer', 'Amina Farooq', 'Thomas Vance', 'Claire DuBois'],
    language: 'English',
    posterImage: '/src/assets/images/poster_nocturne_hall_1797179513712.jpg',
    heroImage: null,
    posterTheme: {
      primary: '#101C36',
      secondary: '#060B19',
      accent: '#E2E8F0',
      motif: 'symphony',
    },
  },
  {
    id: 'karakoram-zero',
    title: 'Karakoram Zero',
    tagline: 'At 8,000 meters, the summit chooses who returns.',
    synopsis:
      'Based on an archival high-altitude rescue mission in northern Pakistan, an elite winter mountaineering team battles whiteout winds on the Savage Mountain to bring back a stranded survey crew.',
    genres: ['Action', 'Drama'],
    formats: ['ULTRA ATMOS', 'VIP LOUNGE', '2D'],
    durationMinutes: 141,
    durationLabel: '2h 21m',
    censorRating: 'PG-13',
    imdbRating: '8.3',
    releaseDate: 'Now Showing',
    director: 'Usman Shahnawaz',
    cast: ['Ahsan Khan', 'Sana Mir', 'Darius Sterling', 'Karan Gill'],
    language: 'Urdu / English',
    posterImage: null,
    heroImage: null,
    posterTheme: {
      primary: '#0C1A35',
      secondary: '#060B19',
      accent: '#38BDF8',
      motif: 'horizon',
    },
  },
  // Coming Soon Titles
  {
    id: 'solaris-protocol',
    title: 'The Solaris Protocol',
    tagline: 'A signal sent forty years ago just answered.',
    synopsis:
      'Deep-space radio astronomers intercept a repeating harmonic sequence originating inside Jupiter orbit, triggering a clandestine international launch.',
    genres: ['Sci-Fi', 'Action'],
    formats: ['ULTRA ATMOS', '3D'],
    durationMinutes: 152,
    durationLabel: '2h 32m',
    censorRating: 'TBA',
    imdbRating: 'Anticipated',
    releaseDate: 'Releasing Jan 15',
    director: 'Kieran Hale',
    cast: ['Idris Kante', 'Maya Lin', 'Omar Sharif Jr.'],
    language: 'English',
    posterImage: null,
    heroImage: null,
    posterTheme: {
      primary: '#0F1B38',
      secondary: '#060B19',
      accent: '#38BDF8',
      motif: 'monolith',
    },
    isComingSoon: true,
  },
  {
    id: 'velvet-crown',
    title: 'The Velvet Crown',
    tagline: 'Power is inherited. Legacy is forged.',
    synopsis:
      'An intimate portrait of architectural intrigue and succession spanning three generations of Lahore master craftsmen.',
    genres: ['Drama'],
    formats: ['VIP LOUNGE', '2D'],
    durationMinutes: 130,
    durationLabel: '2h 10m',
    censorRating: 'TBA',
    imdbRating: 'Anticipated',
    releaseDate: 'Releasing Jan 29',
    director: 'Mehreen Zaidi',
    cast: ['Zoya Ali', 'Adnan Malik', 'Savera Nadeem'],
    language: 'Urdu · English Subtitles',
    posterImage: null,
    heroImage: null,
    posterTheme: {
      primary: '#251015',
      secondary: '#060B19',
      accent: '#E11D48',
      motif: 'symphony',
    },
    isComingSoon: true,
  },
  {
    id: 'vector-nine',
    title: 'Vector Nine',
    tagline: 'Fourteen hours to ground zero.',
    synopsis:
      'An aviation thriller following a supersonic test flight diverted across the Arabian Sea when encrypted telemetry goes dark.',
    genres: ['Action', 'Sci-Fi'],
    formats: ['ULTRA ATMOS', '3D'],
    durationMinutes: 128,
    durationLabel: '2h 08m',
    censorRating: 'TBA',
    imdbRating: 'Anticipated',
    releaseDate: 'Releasing Feb 12',
    director: 'Rohan Malhotra',
    cast: ['Vihaan Kapoor', 'Hira Mani', 'Cole Bennett'],
    language: 'English',
    posterImage: null,
    heroImage: null,
    posterTheme: {
      primary: '#14171F',
      secondary: '#060B19',
      accent: '#E11D48',
      motif: 'apex',
    },
    isComingSoon: true,
  },
];

export const CONCESSIONS: ConcessionItem[] = [
  {
    id: 'caramel-popcorn',
    name: 'Artisan Caramel Popcorn (Large)',
    description: 'Freshly spun warm butter-caramel glaze in a collectible tub',
    pricePkr: 750,
    category: 'Popcorn',
  },
  {
    id: 'loaded-nachos',
    name: 'Crisp Nachos & Aged Cheddar Dip',
    description: 'Warm tortilla chips with jalapeño salsa and smoked cheddar sauce',
    pricePkr: 850,
    category: 'Savory',
  },
  {
    id: 'zero-soda',
    name: 'Zero-Sugar Craft Cola (750ml)',
    description: 'Chilled fountain pour with crushed ice and fresh lime',
    pricePkr: 420,
    category: 'Beverage',
  },
  {
    id: 'gold-duo-combo',
    name: 'Platinum Duo Cinema Combo',
    description: '2x Large Popcorn (Salted & Caramel) + 2x Zero-Sugar Sodas',
    pricePkr: 1650,
    category: 'Combo',
  },
];

export function getSevenDaySchedule(): {
  index: number;
  dayShort: string;
  dateNumber: string;
  monthShort: string;
  fullLabel: string;
}[] {
  const baseDate = new Date(2026, 11, 13); // Dec 13, 2026
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(baseDate);
    d.setDate(baseDate.getDate() + i);
    const dayShort = i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : days[d.getDay()];
    const dateNumber = String(d.getDate()).padStart(2, '0');
    const monthShort = months[d.getMonth()];
    return {
      index: i,
      dayShort,
      dateNumber,
      monthShort,
      fullLabel: `${dayShort}, ${dateNumber} ${monthShort}`,
    };
  });
}

export function getShowtimesForMovie(movieId: string, dateIndex: number): Showtime[] {
  const movie = MOVIES.find((m) => m.id === movieId);
  if (!movie || movie.isComingSoon) return [];

  // Major blockbusters schedule across Screen 1 (ULTRA ATMOS), Screen 3 (PREMIER 2D),
  // and Screen 8 (PLATINUM VIP) for instant live-demo switching across hall types,
  // while remaining features utilize Screens 2, 4, 5, 6, 7 & 9 across the 9-screen multiplex.
  const schedules: Record<string, { screenId: ScreenId; times: string[]; formatOverride?: string }[]> = {
    'obsidian-horizon': [
      { screenId: 'screen-1', times: ['1:30 PM', '4:45 PM', '8:00 PM', '11:15 PM'], formatOverride: '3D · Dolby Atmos' },
      { screenId: 'screen-3', times: ['2:15 PM', '5:30 PM', '9:00 PM'], formatOverride: 'Digital 2D · Dolby 7.1' },
      { screenId: 'screen-8', times: ['3:00 PM', '6:30 PM', '9:45 PM'], formatOverride: 'VIP Recliner · In-Seat Dining' },
    ],
    'crimson-apex': [
      { screenId: 'screen-1', times: ['2:00 PM', '5:15 PM', '8:45 PM'], formatOverride: '3D · Dolby Atmos' },
      { screenId: 'screen-3', times: ['1:00 PM', '4:15 PM', '7:30 PM', '10:45 PM'], formatOverride: 'Digital 2D · Dolby 7.1' },
      { screenId: 'screen-8', times: ['4:30 PM', '8:00 PM'], formatOverride: 'VIP Recliner · In-Seat Dining' },
    ],
    'karakoram-zero': [
      { screenId: 'screen-1', times: ['12:45 PM', '4:15 PM', '7:30 PM', '10:45 PM'], formatOverride: '2D · Dolby Atmos' },
      { screenId: 'screen-3', times: ['2:00 PM', '5:30 PM', '8:45 PM'], formatOverride: 'Digital 2D · Dolby 7.1' },
      { screenId: 'screen-8', times: ['3:30 PM', '7:00 PM', '10:15 PM'], formatOverride: 'VIP Recliner · In-Seat Dining' },
    ],
    'wazir-noir': [
      { screenId: 'screen-4', times: ['1:45 PM', '5:00 PM', '8:15 PM', '11:00 PM'] },
      { screenId: 'screen-6', times: ['3:15 PM', '6:45 PM', '9:45 PM'] },
      { screenId: 'screen-9', times: ['4:00 PM', '7:15 PM', '10:30 PM'] },
    ],
    'deep-meridian': [
      { screenId: 'screen-2', times: ['2:30 PM', '6:00 PM', '9:30 PM'] },
      { screenId: 'screen-5', times: ['3:15 PM', '6:45 PM', '10:00 PM'] },
      { screenId: 'screen-7', times: ['1:30 PM', '4:45 PM'] },
    ],
    'nocturne-in-gold': [
      { screenId: 'screen-6', times: ['2:00 PM', '5:15 PM', '8:30 PM'] },
      { screenId: 'screen-7', times: ['3:45 PM', '7:00 PM'] },
      { screenId: 'screen-9', times: ['2:30 PM', '5:45 PM', '9:00 PM'] },
    ],
  };

  const groups = schedules[movieId] ?? schedules['obsidian-horizon'];
  const result: Showtime[] = [];

  groups.forEach((group, gIdx) => {
    const spec = EMPORIUM_SCREENS[group.screenId];
    group.times.forEach((time, tIdx) => {
      const defaultFormat =
        spec.tier === 'ultra'
          ? '3D · Dolby Atmos'
          : spec.tier === 'platinum-vip'
            ? 'VIP Recliner · In-Seat Dining'
            : spec.is3D
              ? '3D · Dolby 7.1'
              : spec.tier === 'studio'
                ? 'Digital 2D · Steep Rake'
                : 'Digital 2D · Dolby 7.1';

      result.push({
        id: `${movieId}-${group.screenId}-d${dateIndex}-t${tIdx}`,
        movieId,
        screenId: group.screenId,
        dateIndex,
        time,
        formatLabel: group.formatOverride ?? defaultFormat,
        occupancySeed: (movieId.length * 17 + dateIndex * 31 + gIdx * 13 + tIdx * 7) % 997,
      });
    });
  });

  return result;
}
