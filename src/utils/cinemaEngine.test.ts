import test from 'node:test';
import assert from 'node:assert/strict';
import { CONCESSIONS, EMPORIUM_SCREEN_LIST, SCREEN_SPECS } from '../data/cinemaData';
import {
  calculatePriceBreakdown,
  computeSeatSightline,
  computeSeatWorldX,
  formatPkr,
  generateBookingReference,
  generateSeatsForShowtime,
  getDefaultFocusSeatId,
  getSeatZoneInfo,
  sortSeatIds,
} from './cinemaEngine';

test('configures all 9 Emporium Mall screens with exact POS capacities', () => {
  assert.equal(EMPORIUM_SCREEN_LIST.length, 9);

  // Screen 1 — ULTRA (15 rows A–O x 20 seats = 300)
  const s1 = generateSeatsForShowtime('screen-1', 'show-s1');
  assert.equal(s1.length, 300);
  assert.equal(s1[s1.length - 1].row, 'O');
  assert.deepEqual(SCREEN_SPECS['screen-1'].aislesAfterSeats, [4, 16]);

  // Screens 2–5 — PREMIER DIGITAL (12 rows A–L x 16 seats = 192 each)
  for (const id of ['screen-2', 'screen-3', 'screen-4', 'screen-5'] as const) {
    const seats = generateSeatsForShowtime(id, `show-${id}`);
    assert.equal(seats.length, 192);
    assert.equal(seats[seats.length - 1].row, 'L');
    assert.deepEqual(SCREEN_SPECS[id].aislesAfterSeats, [3, 13]);
  }

  // Screens 6–7 — STUDIO DELUXE (10 rows A–J x 14 seats = 140 each)
  for (const id of ['screen-6', 'screen-7'] as const) {
    const seats = generateSeatsForShowtime(id, `show-${id}`);
    assert.equal(seats.length, 140);
    assert.equal(seats[seats.length - 1].row, 'J');
    assert.deepEqual(SCREEN_SPECS[id].aislesAfterSeats, [3, 11]);
  }

  // Screens 8–9 — PLATINUM VIP LOUNGE (5 rows A–E x 8 seats = 40 each)
  for (const id of ['screen-8', 'screen-9'] as const) {
    const seats = generateSeatsForShowtime(id, `show-${id}`);
    assert.equal(seats.length, 40);
    assert.equal(seats[seats.length - 1].row, 'E');
    assert.deepEqual(SCREEN_SPECS[id].aislesAfterSeats, [2, 6]);
    assert.equal(SCREEN_SPECS[id].hasInSeatDining, true);
  }
});

test('computes exact zone PKR pricing boundaries across all tiers', () => {
  // Screen 1: Standard (A–E & wings) = 1400, Ultra Prime (F–M, 5–16) = 1700
  const s1 = SCREEN_SPECS['screen-1'];
  assert.equal(getSeatZoneInfo('A', 10, s1).pricePkr, 1400);
  assert.equal(getSeatZoneInfo('E', 10, s1).pricePkr, 1400);
  assert.equal(getSeatZoneInfo('F', 4, s1).pricePkr, 1400); // Wing outside 5–16
  assert.equal(getSeatZoneInfo('F', 5, s1).pricePkr, 1700);
  assert.equal(getSeatZoneInfo('M', 16, s1).pricePkr, 1700);
  assert.equal(getSeatZoneInfo('N', 10, s1).pricePkr, 1400);

  // Screens 2–5: Standard = 1100, Prime Center (E–J, 4–13) = 1300
  const s3 = SCREEN_SPECS['screen-3'];
  assert.equal(getSeatZoneInfo('D', 8, s3).pricePkr, 1100);
  assert.equal(getSeatZoneInfo('E', 3, s3).pricePkr, 1100);
  assert.equal(getSeatZoneInfo('E', 4, s3).pricePkr, 1300);
  assert.equal(getSeatZoneInfo('J', 13, s3).pricePkr, 1300);
  assert.equal(getSeatZoneInfo('K', 8, s3).pricePkr, 1100);

  // Screens 6–7: Standard = 1000, Prime Center (D–H, 4–11) = 1200
  const s6 = SCREEN_SPECS['screen-6'];
  assert.equal(getSeatZoneInfo('C', 7, s6).pricePkr, 1000);
  assert.equal(getSeatZoneInfo('D', 3, s6).pricePkr, 1000);
  assert.equal(getSeatZoneInfo('D', 4, s6).pricePkr, 1200);
  assert.equal(getSeatZoneInfo('H', 11, s6).pricePkr, 1200);
  assert.equal(getSeatZoneInfo('I', 7, s6).pricePkr, 1000);

  // Screens 8–9: All-Inclusive Platinum = 2800
  const s8 = SCREEN_SPECS['screen-8'];
  assert.equal(getSeatZoneInfo('A', 1, s8).pricePkr, 2800);
  assert.equal(getSeatZoneInfo('E', 8, s8).pricePkr, 2800);
});

test('mixed-zone PKR pricing breakdown computes tickets, convenience fee, and concessions accurately', () => {
  const s1Spec = SCREEN_SPECS['screen-1'];
  const s1Seats = generateSeatsForShowtime('screen-1', 'mixed-zone-show');
  // A1 (Standard 1400) + H10 (Ultra Prime 1700) = 3100 tickets + 240 fee + 1500 popcorn = 4840
  const mixedPricing = calculatePriceBreakdown(
    ['A1', 'H10'],
    s1Spec,
    [{ item: CONCESSIONS[0], quantity: 2 }],
    'card',
    s1Seats,
  );
  assert.equal(mixedPricing.ticketsSubtotal, 3100);
  assert.equal(mixedPricing.bookingFee, 240);
  assert.equal(mixedPricing.concessionsSubtotal, 1500);
  assert.equal(mixedPricing.totalPkr, 4840);

  const s8Spec = SCREEN_SPECS['screen-8'];
  const s8Seats = generateSeatsForShowtime('screen-8', 'vip-show');
  const boxOfficePricing = calculatePriceBreakdown(['C4'], s8Spec, [], 'box-office', s8Seats);
  assert.equal(boxOfficePricing.bookingFee, 0);
  assert.equal(boxOfficePricing.totalPkr, 2800);
  assert.equal(formatPkr(4840), 'PKR 4,840');
});

test('generates organic pre-occupied couples/groups while keeping prime sweet-spot seats available', () => {
  const ultraSeats = generateSeatsForShowtime('screen-1', 'obsidian-horizon-screen-1-d0-t0');
  const occupied = ultraSeats.filter((s) => s.occupied);
  assert.ok(occupied.length >= 30 && occupied.length <= 150, `Realistic occupancy count, got ${occupied.length}`);

  const hasAdjacentCluster = ultraSeats.some((s, idx) => {
    const next = ultraSeats[idx + 1];
    return Boolean(next && s.row === next.row && s.occupied && next.occupied);
  });
  assert.ok(hasAdjacentCluster, 'Expected organic adjacent booked couples/groups');

  const focusId = getDefaultFocusSeatId(ultraSeats, SCREEN_SPECS['screen-1']);
  const focusSeat = ultraSeats.find((s) => s.id === focusId);
  assert.ok(focusSeat && !focusSeat.occupied, 'Default focused seat must be available');
});

test('Platinum VIP twin-pod X layout enforces aisles after 2 & 6 and pod-pair gap between 4 & 5', () => {
  const s8 = SCREEN_SPECS['screen-8'];
  const x1 = computeSeatWorldX(1, s8);
  const x2 = computeSeatWorldX(2, s8);
  const x3 = computeSeatWorldX(3, s8);
  const x4 = computeSeatWorldX(4, s8);
  const x5 = computeSeatWorldX(5, s8);

  const intraPodDist = x2 - x1;
  const aisleDist = x3 - x2;
  const interPodDist = x5 - x4;

  assert.ok(aisleDist > interPodDist, 'Walking aisle must be wider than gap between center pods');
  assert.ok(interPodDist > intraPodDist, 'Pod pair gap must be wider than intra-pod spacing');
  assert.ok(Math.abs(x1 + computeSeatWorldX(8, s8)) < 0.001, 'VIP row must be symmetric around X=0');
});

test('first-person eye level is +1.15m above seat cushion across Screen 1 (15 rows)', () => {
  const ultraSpec = SCREEN_SPECS['screen-1'];
  const frontRow = computeSeatSightline(0, 10, ultraSpec); // Row A, center
  const sweetRow = computeSeatSightline(9, 10, ultraSpec); // Row J, center
  const backRow = computeSeatSightline(14, 10, ultraSpec); // Row O, center

  assert.equal(Math.round((frontRow.eyeY - frontRow.worldY) * 100), 115);
  assert.ok(frontRow.pitchDeg >= 12 && frontRow.pitchDeg <= 20, `Front row upward pitch 12..20°, got ${frontRow.pitchDeg}`);
  assert.ok(sweetRow.comfortScore >= 94, `Sweet spot comfort >= 94%, got ${sweetRow.comfortScore}`);
  assert.ok(sweetRow.comfortScore > frontRow.comfortScore);
  assert.ok(backRow.distanceMeters > sweetRow.distanceMeters);
  assert.ok(backRow.pitchDeg < 0, `Back row O should pitch downward, got ${backRow.pitchDeg}`);
  assert.ok(sweetRow.isPrimeSweetSpot);
});

test('side seats produce non-zero horizontal yaw angle toward screen center', () => {
  const ultraSpec = SCREEN_SPECS['screen-1'];
  const leftSide = computeSeatSightline(8, 1, ultraSpec);
  const rightSide = computeSeatSightline(8, 20, ultraSpec);

  assert.ok(leftSide.yawDeg > 10, 'Left side seat should angle inward toward screen');
  assert.ok(rightSide.yawDeg < -10, 'Right side seat should angle inward toward screen');
});

test('sortSeatIds orders seats naturally by row and seat number and generates UC-LHR reference', () => {
  assert.deepEqual(sortSeatIds(['J10', 'H8', 'B16', 'H9']), ['B16', 'H8', 'H9', 'J10']);
  assert.match(generateBookingReference('test-booking-123'), /^UC-LHR-\d{5}$/);
});
