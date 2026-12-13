import type { BranchInfo, ScreenId, ScreenSpec, ScreenTier } from '../types/cinema';

/**
 * UNIVERSAL CINEMAS — EMPORIUM MALL (JOHAR TOWN, LAHORE)
 * Single source of truth for POS auditorium capacities, row counts, aisle gaps,
 * PKR zone ticket pricing, and 3D auditorium spatial proportions across all 9 screens.
 *
 * Edit values in this module to update seating, pricing, 2D floorplans, and 3D halls
 * simultaneously without touching React UI or Three.js viewport components.
 */

export const EMPORIUM_BRANCH: BranchInfo = {
  id: 'emporium-lahore',
  name: 'Emporium Mall, Lahore',
  shortName: 'Emporium Mall',
  address: '2nd Floor, Emporium Mall, Abdul Haque Rd, Johar Town, Lahore',
  screensCount: 9,
};

/**
 * Helper factories keep shared tier presets consistent across multi-hall tiers
 * (Screens 2–5 Premier Digital, Screens 6–7 Studio Deluxe, Screens 8–9 Platinum VIP)
 * while allowing individual screen overrides (gate, format, or pricing) at any time.
 */
function createPremierDigitalSpec(
  id: ScreenId,
  screenNumberNum: number,
  gateLabel: string,
  is3D = false,
): ScreenSpec {
  return {
    id,
    screenNumberNum,
    screenNumber: `Screen ${screenNumberNum}`,
    tier: 'premier',
    name: 'PREMIER DIGITAL',
    shortTierLabel: 'Premier Digital',
    badgeLabel: is3D ? 'PREMIER DIGITAL · 3D' : 'PREMIER DIGITAL · 2D',
    audioSpec: 'Dolby 7.1 Surround',
    subtitle: `${is3D ? 'Dolby 7.1 · Digital 3D' : 'Dolby 7.1 · Digital 2D'} · Standard PKR 1,100 · Prime PKR 1,300`,
    specLine: '12 Rows (A–L) · 16 Seats/Row (3 | 10 | 3) · 192 Seats · Dolby 7.1 Stadium Hall',
    totalSeats: 192,
    standardPricePkr: 1100,
    standardZoneLabel: 'Standard',
    primeZone: {
      label: 'Prime Center',
      rows: ['E', 'F', 'G', 'H', 'I', 'J'],
      seatMin: 4,
      seatMax: 13,
      pricePkr: 1300,
    },
    rowsCount: 12,
    seatsPerRow: 16,
    aislesAfterSeats: [3, 13],
    isTwinPod: false,
    hasInSeatDining: false,
    isCurvedScreen: false,
    is3D,
    screenWidthMeters: 15.6,
    screenHeightMeters: 6.53,
    screenCenterY: 3.65,
    screenZ: -11.6,
    firstRowZ: -3.8,
    rowSpacingZ: 1.2,
    rowRiseY: 0.32,
    seatSpacingX: 0.7,
    aisleGapX: 1.1,
    podPairGapX: 0,
    hallHalfWidthMeters: 8.8,
    sweetSpotRows: ['E', 'F', 'G', 'H', 'I', 'J'],
    gateLabel,
  };
}

function createStudioDeluxeSpec(
  id: ScreenId,
  screenNumberNum: number,
  gateLabel: string,
): ScreenSpec {
  return {
    id,
    screenNumberNum,
    screenNumber: `Screen ${screenNumberNum}`,
    tier: 'studio',
    name: 'STUDIO DELUXE',
    shortTierLabel: 'Studio Deluxe',
    badgeLabel: 'STUDIO DELUXE · 2D',
    audioSpec: 'Digital 2D · Steep Rake',
    subtitle: 'Intimate Stadium Hall · Digital 2D · Standard PKR 1,000 · Prime PKR 1,200',
    specLine: '10 Rows (A–J) · 14 Seats/Row (3 | 8 | 3) · 140 Seats · Steep-Rake Stadium Hall',
    totalSeats: 140,
    standardPricePkr: 1000,
    standardZoneLabel: 'Standard',
    primeZone: {
      label: 'Prime Center',
      rows: ['D', 'E', 'F', 'G', 'H'],
      seatMin: 4,
      seatMax: 11,
      pricePkr: 1200,
    },
    rowsCount: 10,
    seatsPerRow: 14,
    aislesAfterSeats: [3, 11],
    isTwinPod: false,
    hasInSeatDining: false,
    isCurvedScreen: false,
    is3D: false,
    screenWidthMeters: 13.4,
    screenHeightMeters: 5.6,
    screenCenterY: 3.25,
    screenZ: -10.6,
    firstRowZ: -3.7,
    rowSpacingZ: 1.24,
    rowRiseY: 0.36,
    seatSpacingX: 0.7,
    aisleGapX: 1.05,
    podPairGapX: 0,
    hallHalfWidthMeters: 7.7,
    sweetSpotRows: ['D', 'E', 'F', 'G', 'H'],
    gateLabel,
  };
}

function createPlatinumVipSpec(
  id: ScreenId,
  screenNumberNum: number,
  gateLabel: string,
): ScreenSpec {
  return {
    id,
    screenNumberNum,
    screenNumber: `Screen ${screenNumberNum}`,
    tier: 'platinum-vip',
    name: 'PLATINUM VIP LOUNGE',
    shortTierLabel: 'Platinum VIP',
    badgeLabel: 'PLATINUM VIP · IN-SEAT DINING',
    audioSpec: 'Boutique Atmos · Luxury Recliners',
    subtitle: 'Luxury Motorized Twin Recliners · In-Seat Dining · All-Inclusive PKR 2,800',
    specLine: '5 Rows (A–E) · 8 Twin-Pod Recliners/Row (2 | 4 | 2) · 40 VIP Seats · Lounge Wait-Service',
    totalSeats: 40,
    standardPricePkr: 2800,
    standardZoneLabel: 'Platinum Recliner',
    primeZone: null, // All-inclusive PKR 2,800 across all 40 Platinum seats
    rowsCount: 5,
    seatsPerRow: 8,
    aislesAfterSeats: [2, 6],
    isTwinPod: true,
    hasInSeatDining: true,
    isCurvedScreen: false,
    is3D: false,
    screenWidthMeters: 13.2,
    screenHeightMeters: 5.52,
    screenCenterY: 3.1,
    screenZ: -9.8,
    firstRowZ: -3.6,
    rowSpacingZ: 1.9,
    rowRiseY: 0.38,
    seatSpacingX: 1.22,
    aisleGapX: 1.25,
    podPairGapX: 0.42, // Extra width between twin-seat pairs for dark-slate side table + platinum lamp
    hallHalfWidthMeters: 7.8,
    sweetSpotRows: ['C', 'D'],
    gateLabel,
  };
}

export const EMPORIUM_SCREENS: Record<ScreenId, ScreenSpec> = {
  // 1. SCREEN 1 — ULTRA (300 seats, 15 rows A–O, 20 seats/row: 4 | 12 | 4)
  'screen-1': {
    id: 'screen-1',
    screenNumberNum: 1,
    screenNumber: 'Screen 1',
    tier: 'ultra',
    name: 'ULTRA',
    shortTierLabel: 'ULTRA Atmos',
    badgeLabel: 'ULTRA · DOLBY ATMOS · 3D',
    audioSpec: '64-Channel Dolby Atmos',
    subtitle: 'Giant Curved Screen · Dolby Atmos · 3D · Standard PKR 1,400 · Ultra Prime PKR 1,700',
    specLine: '15 Rows (A–O) · 20 Seats/Row (4 | 12 | 4) · 300 Seats · Dual-Aisle Curved Wall Screen',
    totalSeats: 300,
    standardPricePkr: 1400,
    standardZoneLabel: 'Standard',
    primeZone: {
      label: 'Ultra Prime',
      rows: ['F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'],
      seatMin: 5,
      seatMax: 16,
      pricePkr: 1700,
    },
    rowsCount: 15,
    seatsPerRow: 20,
    aislesAfterSeats: [4, 16],
    isTwinPod: false,
    hasInSeatDining: false,
    isCurvedScreen: true,
    is3D: true,
    // ~85% of the 22.8m wide hall front wall (19.4 / 22.8 = 85.1%)
    screenWidthMeters: 19.4,
    screenHeightMeters: 8.12,
    screenCenterY: 4.55,
    screenZ: -13.4,
    firstRowZ: -3.8,
    rowSpacingZ: 1.24,
    rowRiseY: 0.36,
    seatSpacingX: 0.72,
    aisleGapX: 1.2,
    podPairGapX: 0,
    hallHalfWidthMeters: 11.4,
    sweetSpotRows: ['F', 'G', 'H', 'I', 'J', 'K', 'L', 'M'],
    gateLabel: 'Gate A · Level 2',
  },

  // 2–5. SCREENS 2, 3, 4 & 5 — PREMIER DIGITAL (192 seats each, 12 rows A–L, 16 seats/row: 3 | 10 | 3)
  'screen-2': createPremierDigitalSpec('screen-2', 2, 'Gate A · Level 2', true),
  'screen-3': createPremierDigitalSpec('screen-3', 3, 'Gate B · Level 2', false),
  'screen-4': createPremierDigitalSpec('screen-4', 4, 'Gate B · Level 2', false),
  'screen-5': createPremierDigitalSpec('screen-5', 5, 'Gate B · Level 2', true),

  // 6–7. SCREENS 6 & 7 — STUDIO DELUXE (140 seats each, 10 rows A–J, 14 seats/row: 3 | 8 | 3)
  'screen-6': createStudioDeluxeSpec('screen-6', 6, 'Gate D · Level 2'),
  'screen-7': createStudioDeluxeSpec('screen-7', 7, 'Gate D · Level 2'),

  // 8–9. SCREENS 8 & 9 — PLATINUM VIP LOUNGE (40 twin-pod seats each, 5 rows A–E, 8 seats/row: 2 | 4 | 2)
  'screen-8': createPlatinumVipSpec('screen-8', 8, 'Platinum Lounge · Gate C'),
  'screen-9': createPlatinumVipSpec('screen-9', 9, 'Platinum Lounge · Gate C'),
};

export const EMPORIUM_SCREEN_LIST: ScreenSpec[] = [
  EMPORIUM_SCREENS['screen-1'],
  EMPORIUM_SCREENS['screen-2'],
  EMPORIUM_SCREENS['screen-3'],
  EMPORIUM_SCREENS['screen-4'],
  EMPORIUM_SCREENS['screen-5'],
  EMPORIUM_SCREENS['screen-6'],
  EMPORIUM_SCREENS['screen-7'],
  EMPORIUM_SCREENS['screen-8'],
  EMPORIUM_SCREENS['screen-9'],
];

export interface MultiplexTierSummary {
  tier: ScreenTier;
  screenRangeLabel: string;
  title: string;
  priceSummary: string;
  capacityLine: string;
  description: string;
  representativeScreenId: ScreenId;
  filterTarget: 'Ultra Atmos' | 'VIP Lounge' | 'All';
}

export const EMPORIUM_TIER_SHOWCASE: MultiplexTierSummary[] = [
  {
    tier: 'ultra',
    screenRangeLabel: 'Screen 1 · ULTRA',
    title: 'Giant Curved Screen · Dolby Atmos',
    priceSummary: 'Standard PKR 1,400 · Ultra Prime PKR 1,700',
    capacityLine: '15 Rows (A–O) · 20 Seats/Row (4 | 12 | 4) · 300 Seats · 3D / 2D',
    description:
      'Flagship wall-to-wall curved perforated screen spanning 85% of the auditorium width with overhead Dolby Atmos ceiling arrays and steep stadium risers.',
    representativeScreenId: 'screen-1',
    filterTarget: 'Ultra Atmos',
  },
  {
    tier: 'premier',
    screenRangeLabel: 'Screens 2–5 · PREMIER DIGITAL',
    title: 'Dolby 7.1 · Stadium Seating',
    priceSummary: 'Standard PKR 1,100 · Prime Center PKR 1,300',
    capacityLine: '12 Rows (A–L) · 16 Seats/Row (3 | 10 | 3) · 192 Seats · 2D / 3D',
    description:
      'Four mid-to-large stadium halls calibrated with crisp laser projection and Dolby 7.1 surround acoustics for tentpole premieres.',
    representativeScreenId: 'screen-3',
    filterTarget: 'All',
  },
  {
    tier: 'studio',
    screenRangeLabel: 'Screens 6 & 7 · STUDIO DELUXE',
    title: 'Intimate Steep-Rake Digital 2D',
    priceSummary: 'Standard PKR 1,000 · Prime Center PKR 1,200',
    capacityLine: '10 Rows (A–J) · 14 Seats/Row (3 | 8 | 3) · 140 Seats · Digital 2D',
    description:
      'Steep-rake auditoriums engineered for unobstructed sightlines across holdover hits, festival features, and regional cinema releases.',
    representativeScreenId: 'screen-6',
    filterTarget: 'All',
  },
  {
    tier: 'platinum-vip',
    screenRangeLabel: 'Screens 8 & 9 · PLATINUM VIP LOUNGE',
    title: 'Motorized Recliners · In-Seat Dining',
    priceSummary: 'All-Inclusive Platinum Recliner PKR 2,800',
    capacityLine: '5 Rows (A–E) · 8 Twin-Pod Seats/Row (2 | 4 | 2) · 40 VIP Seats',
    description:
      'Boutique screening lounges featuring stitched dark-slate leather twin-pod recliners, sleek side tables with platinum accent lamps, and dedicated wait-service.',
    representativeScreenId: 'screen-8',
    filterTarget: 'VIP Lounge',
  },
];
