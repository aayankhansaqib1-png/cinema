import { EMPORIUM_SCREENS } from '../data/emporiumScreens';
import type {
  PaymentMethod,
  PriceBreakdown,
  ScreenId,
  ScreenSpec,
  Seat,
  SelectedConcession,
} from '../types/cinema';

const ROW_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) + 1;
}

/**
 * Resolves exact POS zone label and PKR price for a seat given its screen configuration.
 */
export function getSeatZoneInfo(
  rowLetter: string,
  seatNumber: number,
  spec: ScreenSpec,
): {
  isPrimeZone: boolean;
  zoneLabel: string;
  pricePkr: number;
} {
  if (spec.primeZone) {
    const inPrimeRow = spec.primeZone.rows.includes(rowLetter);
    const inPrimeCol =
      seatNumber >= spec.primeZone.seatMin && seatNumber <= spec.primeZone.seatMax;
    if (inPrimeRow && inPrimeCol) {
      return {
        isPrimeZone: true,
        zoneLabel: spec.primeZone.label,
        pricePkr: spec.primeZone.pricePkr,
      };
    }
  }
  return {
    isPrimeZone: false,
    zoneLabel: spec.standardZoneLabel,
    pricePkr: spec.standardPricePkr,
  };
}

/**
 * Computes exact X world coordinate for a seat number (1..seatsPerRow) centered around X = 0,
 * respecting walking aisles (`aisleGapX`) and twin-pod pair separations (`podPairGapX`).
 */
export function computeSeatWorldX(seatNumber: number, spec: ScreenSpec): number {
  const { seatsPerRow, seatSpacingX, aislesAfterSeats, aisleGapX, podPairGapX } = spec;

  const extraGapBefore = (sNum: number): number => {
    const aisles = aislesAfterSeats.filter((a) => sNum > a).length;
    let podBreaks = 0;
    if (spec.isTwinPod && podPairGapX > 0) {
      // Every even seat boundary that is NOT already a walking aisle separates two twin pods
      for (let b = 2; b < sNum; b += 2) {
        if (!aislesAfterSeats.includes(b)) {
          podBreaks += 1;
        }
      }
    }
    return aisles * aisleGapX + podBreaks * podPairGapX;
  };

  const rawPos = (seatNumber - 1) * seatSpacingX + extraGapBefore(seatNumber);
  const maxPos = (seatsPerRow - 1) * seatSpacingX + extraGapBefore(seatsPerRow);
  return rawPos - maxPos / 2;
}

/**
 * Computes distance, pitch angle, horizontal foreshortening yaw, seat tier, and comfort score.
 */
export function computeSeatSightline(
  rowIndex: number,
  seatNumber: number,
  spec: ScreenSpec,
): {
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
  isPrimeZone: boolean;
  zoneLabel: string;
  tierName: string;
  isPrimeSweetSpot: boolean;
  pricePkr: number;
} {
  const rowLetter = ROW_LETTERS[rowIndex] ?? 'A';
  const worldX = computeSeatWorldX(seatNumber, spec);
  const worldY = rowIndex * spec.rowRiseY;
  const worldZ = spec.firstRowZ + rowIndex * spec.rowSpacingZ;

  // Seated eye-level is +1.15m above that exact seat cushion
  const eyeX = worldX;
  const eyeY = worldY + 1.15;
  const eyeZ = worldZ;

  const dx = 0 - eyeX;
  const dy = spec.screenCenterY - eyeY;
  const dz = spec.screenZ - eyeZ; // negative (screen is in -Z direction)
  const forwardDist = Math.abs(dz);
  const distanceMeters = Math.round(Math.sqrt(dx * dx + dy * dy + dz * dz) * 10) / 10;

  // Pitch angle in degrees: positive = looking up toward screen center
  const pitchRad = Math.atan2(dy, forwardDist);
  const pitchDeg = Math.round(((pitchRad * 180) / Math.PI) * 10) / 10;

  // Horizontal viewing angle toward screen center
  const yawRad = Math.atan2(dx, forwardDist);
  const yawDeg = Math.round(((yawRad * 180) / Math.PI) * 10) / 10;

  const zone = getSeatZoneInfo(rowLetter, seatNumber, spec);
  const isSweetRow = spec.sweetSpotRows.includes(rowLetter);
  const centerSeat = (spec.seatsPerRow + 1) / 2;
  const seatOffsetNorm = Math.abs(seatNumber - centerSeat) / (spec.seatsPerRow / 2);
  const isCenterCol = seatOffsetNorm <= 0.45;
  const isPrimeSweetSpot = spec.primeZone ? zone.isPrimeZone : isSweetRow && isCenterCol;

  let tierName = zone.zoneLabel;
  if (spec.isTwinPod) {
    tierName = isSweetRow ? 'Platinum VIP Center Pod' : 'Platinum VIP Pod';
  } else if (zone.isPrimeZone) {
    tierName = zone.zoneLabel;
  } else if (rowIndex <= 2) {
    tierName = `${zone.zoneLabel} · Front`;
  } else if (seatOffsetNorm > 0.65) {
    tierName = `${zone.zoneLabel} · Wing`;
  } else if (rowIndex >= spec.rowsCount - 2) {
    tierName = `${zone.zoneLabel} · Upper`;
  }

  // Optimal comfort score: peaks near pitch ~ 0..6 deg and centered horizontal alignment
  const idealPitch = spec.isTwinPod ? 3.5 : 2.5;
  const pitchPenalty = Math.abs(pitchDeg - idealPitch) * 1.95;
  const yawPenalty = Math.abs(yawDeg) * 0.72;
  const rawScore = 99 - pitchPenalty - yawPenalty;
  const comfortScore = Math.max(64, Math.min(99, Math.round(rawScore)));

  return {
    worldX,
    worldY,
    worldZ,
    eyeX,
    eyeY,
    eyeZ,
    distanceMeters,
    pitchDeg,
    yawDeg,
    comfortScore,
    isPrimeZone: zone.isPrimeZone,
    zoneLabel: zone.zoneLabel,
    tierName,
    isPrimeSweetSpot,
    pricePkr: zone.pricePkr,
  };
}

export function generateSeatsForShowtime(
  screenId: ScreenId,
  showtimeId: string,
): Seat[] {
  const spec = EMPORIUM_SCREENS[screenId];
  const rand = seededRandom(hashString(`${screenId}-${showtimeId}`));

  // Build aisle-bounded contiguous seat segments for each row (1-based seat numbers)
  const segments: number[][] = [];
  let current: number[] = [];
  for (let s = 1; s <= spec.seatsPerRow; s++) {
    current.push(s);
    if (spec.aislesAfterSeats.includes(s) || s === spec.seatsPerRow) {
      segments.push(current);
      current = [];
    }
  }

  const occupiedIds = new Set<string>();

  for (let r = 0; r < spec.rowsCount; r++) {
    const rowLetter = ROW_LETTERS[r];
    const isFront = r <= 1;
    const isSweetRow = spec.sweetSpotRows.includes(rowLetter);
    const isUpper = r >= spec.rowsCount - 2;

    segments.forEach((seg, segIdx) => {
      const isCenterSegment =
        segments.length === 1 || (segments.length === 3 && segIdx === 1);

      let cursor = 0;
      while (cursor < seg.length) {
        const remaining = seg.length - cursor;
        const roll = rand();

        if (isFront) {
          if (roll < 0.08) {
            occupiedIds.add(`${rowLetter}${seg[cursor]}`);
            cursor += 2;
          } else {
            cursor += 1;
          }
          continue;
        }

        if (isSweetRow && isCenterSegment) {
          if (roll < 0.24 && remaining >= 2) {
            const groupSize =
              remaining >= 4 && rand() < 0.22
                ? 4
                : remaining >= 3 && rand() < 0.35
                  ? 3
                  : 2;
            for (let k = 0; k < groupSize; k++) {
              occupiedIds.add(`${rowLetter}${seg[cursor + k]}`);
            }
            cursor += groupSize + 1;
          } else if (roll < 0.31) {
            occupiedIds.add(`${rowLetter}${seg[cursor]}`);
            cursor += 2;
          } else {
            cursor += 1;
          }
        } else if (isCenterSegment || isUpper) {
          if (roll < 0.14 && remaining >= 2) {
            const groupSize = remaining >= 3 && rand() < 0.25 ? 3 : 2;
            for (let k = 0; k < groupSize; k++) {
              occupiedIds.add(`${rowLetter}${seg[cursor + k]}`);
            }
            cursor += groupSize + 1;
          } else if (roll < 0.21) {
            occupiedIds.add(`${rowLetter}${seg[cursor]}`);
            cursor += 2;
          } else {
            cursor += 1;
          }
        } else {
          if (roll < 0.11 && remaining >= 2) {
            occupiedIds.add(`${rowLetter}${seg[cursor]}`);
            occupiedIds.add(`${rowLetter}${seg[cursor + 1]}`);
            cursor += 3;
          } else if (roll < 0.17) {
            occupiedIds.add(`${rowLetter}${seg[cursor]}`);
            cursor += 2;
          } else {
            cursor += 1;
          }
        }
      }
    });
  }

  // Guarantee at least 2 adjacent sweet-spot center seats remain open
  const midSweetIdx = Math.floor(spec.sweetSpotRows.length / 2);
  const sweetRow = spec.sweetSpotRows[midSweetIdx] ?? spec.sweetSpotRows[0] ?? 'A';
  const midSeat = Math.ceil(spec.seatsPerRow / 2);
  occupiedIds.delete(`${sweetRow}${midSeat}`);
  if (midSeat > 1) occupiedIds.delete(`${sweetRow}${midSeat - 1}`);

  const seats: Seat[] = [];
  for (let r = 0; r < spec.rowsCount; r++) {
    const rowLetter = ROW_LETTERS[r];
    for (let s = 1; s <= spec.seatsPerRow; s++) {
      const sightline = computeSeatSightline(r, s, spec);
      const id = `${rowLetter}${s}`;
      seats.push({
        id,
        row: rowLetter,
        rowIndex: r,
        number: s,
        occupied: occupiedIds.has(id),
        ...sightline,
      });
    }
  }

  return seats;
}

export function sortSeatIds(seatIds: string[]): string[] {
  return [...seatIds].sort((a, b) => {
    const rowA = a.replace(/\d+/g, '');
    const rowB = b.replace(/\d+/g, '');
    if (rowA !== rowB) return rowA.localeCompare(rowB);
    const numA = parseInt(a.replace(/\D+/g, ''), 10) || 0;
    const numB = parseInt(b.replace(/\D+/g, ''), 10) || 0;
    return numA - numB;
  });
}

export function getDefaultFocusSeatId(seats: Seat[], spec: ScreenSpec): string {
  const centerSeatNum = (spec.seatsPerRow + 1) / 2;
  const targetRow =
    spec.sweetSpotRows[Math.floor(spec.sweetSpotRows.length / 2)] ??
    spec.sweetSpotRows[0] ??
    'A';
  const targetRowIndex = Math.max(0, ROW_LETTERS.indexOf(targetRow));

  const availableSweet = seats
    .filter((s) => s.isPrimeSweetSpot && !s.occupied)
    .sort((a, b) => {
      const scoreA =
        Math.abs(a.rowIndex - targetRowIndex) * 4 + Math.abs(a.number - centerSeatNum);
      const scoreB =
        Math.abs(b.rowIndex - targetRowIndex) * 4 + Math.abs(b.number - centerSeatNum);
      return scoreA - scoreB;
    });

  if (availableSweet[0]) return availableSweet[0].id;
  const anyAvailable = seats.find((s) => !s.occupied);
  if (anyAvailable) return anyAvailable.id;
  const midNum = Math.ceil(spec.seatsPerRow / 2);
  return `${targetRow}${midNum}`;
}

export function calculatePriceBreakdown(
  selectedSeatIds: string[],
  spec: ScreenSpec,
  concessions: SelectedConcession[],
  paymentMethod: PaymentMethod,
  seats: Seat[] = [],
): PriceBreakdown {
  const seatMap = new Map<string, Seat>();
  seats.forEach((s) => seatMap.set(s.id, s));

  const ticketCount = selectedSeatIds.length;
  const ticketsSubtotal = selectedSeatIds.reduce((sum, id) => {
    const matched = seatMap.get(id);
    if (matched) return sum + matched.pricePkr;
    const rowLetter = id.replace(/\d+/g, '');
    const seatNum = parseInt(id.replace(/\D+/g, ''), 10) || 1;
    return sum + getSeatZoneInfo(rowLetter, seatNum, spec).pricePkr;
  }, 0);

  // Standard digital convenience fee PKR 120/ticket for instant digital settlement; waived at Box Office
  const bookingFee =
    ticketCount === 0 || paymentMethod === 'box-office' ? 0 : ticketCount * 120;
  const concessionsSubtotal = concessions.reduce(
    (sum, entry) => sum + entry.item.pricePkr * entry.quantity,
    0,
  );
  return {
    ticketsSubtotal,
    bookingFee,
    concessionsSubtotal,
    totalPkr: ticketsSubtotal + bookingFee + concessionsSubtotal,
    ticketCount,
  };
}

export function formatPkr(amount: number): string {
  return `PKR ${amount.toLocaleString('en-PK')}`;
}

export function generateBookingReference(seedStr: string): string {
  const num = 10000 + (hashString(seedStr) % 89999);
  return `UC-LHR-${num}`;
}

export function getComfortLabel(score: number): string {
  if (score >= 92) return `${score}% Optimal`;
  if (score >= 82) return `${score}% Balanced`;
  return `${score}% Dynamic`;
}
