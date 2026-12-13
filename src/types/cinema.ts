export type ScreenTier = 'ultra' | 'premier' | 'studio' | 'platinum-vip';

export type ScreenId =
  | 'screen-1'
  | 'screen-2'
  | 'screen-3'
  | 'screen-4'
  | 'screen-5'
  | 'screen-6'
  | 'screen-7'
  | 'screen-8'
  | 'screen-9';

export type AppRoute =
  | 'home'
  | 'details'
  | 'seats'
  | 'checkout'
  | 'ticket'
  | 'exit';

export type SeatViewMode = '3d' | '2d';

export type PaymentMethod = 'card' | 'mobile-wallet' | 'box-office';

export type MovieFilter =
  | 'All'
  | 'Action'
  | 'Sci-Fi'
  | 'Drama'
  | '3D'
  | 'Ultra Atmos'
  | 'VIP Lounge';

export interface BranchInfo {
  id: string;
  name: string;
  shortName: string;
  address: string;
  screensCount: number;
}

export interface PrimeZoneRule {
  label: string;
  rows: string[];
  seatMin: number;
  seatMax: number;
  pricePkr: number;
}

export interface ScreenSpec {
  id: ScreenId;
  screenNumberNum: number;
  screenNumber: string;
  tier: ScreenTier;
  name: string;
  shortTierLabel: string;
  badgeLabel: string;
  audioSpec: string;
  subtitle: string;
  specLine: string;
  totalSeats: number;
  standardPricePkr: number;
  standardZoneLabel: string;
  primeZone: PrimeZoneRule | null;
  rowsCount: number;
  seatsPerRow: number;
  aislesAfterSeats: number[];
  isTwinPod: boolean;
  hasInSeatDining: boolean;
  isCurvedScreen: boolean;
  is3D: boolean;
  screenWidthMeters: number;
  screenHeightMeters: number;
  screenCenterY: number;
  screenZ: number;
  firstRowZ: number;
  rowSpacingZ: number;
  rowRiseY: number;
  seatSpacingX: number;
  aisleGapX: number;
  podPairGapX: number;
  hallHalfWidthMeters: number;
  sweetSpotRows: string[];
  gateLabel: string;
}

export interface Movie {
  id: string;
  title: string;
  tagline: string;
  synopsis: string;
  genres: string[];
  formats: string[];
  durationMinutes: number;
  durationLabel: string;
  censorRating: string;
  imdbRating: string;
  releaseDate: string;
  director: string;
  cast: string[];
  language: string;
  posterImage: string | null;
  heroImage: string | null;
  posterTheme: {
    primary: string;
    secondary: string;
    accent: string;
    motif: 'monolith' | 'noir' | 'apex' | 'abyss' | 'symphony' | 'horizon';
  };
  isComingSoon?: boolean;
  isSpotlight?: boolean;
}

export interface Showtime {
  id: string;
  movieId: string;
  screenId: ScreenId;
  dateIndex: number; // 0..6
  time: string;
  formatLabel: string;
  occupancySeed: number;
}

export interface Seat {
  id: string;
  row: string;
  rowIndex: number;
  number: number; // 1-based within row
  occupied: boolean;
  isPrimeZone: boolean;
  isPrimeSweetSpot: boolean;
  zoneLabel: string;
  tierName: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  distanceMeters: number;
  pitchDeg: number;
  yawDeg: number;
  comfortScore: number;
  pricePkr: number;
}

export interface ConcessionItem {
  id: string;
  name: string;
  description: string;
  pricePkr: number;
  category: 'Popcorn' | 'Savory' | 'Beverage' | 'Combo';
}

export interface SelectedConcession {
  item: ConcessionItem;
  quantity: number;
}

export interface PriceBreakdown {
  ticketsSubtotal: number;
  bookingFee: number;
  concessionsSubtotal: number;
  totalPkr: number;
  ticketCount: number;
}

export interface Booking {
  id: string;
  reference: string;
  branchName: string;
  movieId: string;
  movieTitle: string;
  moviePoster: string | null;
  movieTheme: Movie['posterTheme'];
  screenId: ScreenId;
  screenTier: ScreenTier;
  screenName: string;
  screenNumber: string;
  gateLabel: string;
  dateLabel: string;
  showtime: string;
  seatIds: string[];
  concessions: { name: string; quantity: number; pricePkr: number }[];
  paymentMethod: PaymentMethod;
  pricing: PriceBreakdown;
  customerName?: string;
  customerEmail?: string;
  createdAtIso: string;
}
