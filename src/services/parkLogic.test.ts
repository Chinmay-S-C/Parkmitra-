import { describe, expect, it } from 'vitest';
import { SEED_BOOKINGS, SEED_LISTINGS, SEED_USERS } from '../data/puneSeedData';
import {
  calculateActualTimeBill,
  calculateFixedTimePrice,
  canAccessOwnerManagement,
  canUserBookListing,
  computeParkPulseAnalytics,
  evaluateLaneIQ,
  evaluateParkFit,
  getMultilingualAssistantReply,
} from './parkLogic';

describe('ParkMitra AI Unified Business Logic', () => {
  const aarav = SEED_USERS[0]; // owns lst-kasba-01
  const kasbaListing = SEED_LISTINGS.find((l) => l.id === 'lst-kasba-01')!;
  const fcRoadListing = SEED_LISTINGS.find((l) => l.id === 'lst-fc-02')!; // owned by user-sneha
  const nexon = aarav.vehicles[0]; // 399 x 180 x 162 cm

  it('prevents an owner from booking their own parking space', () => {
    const res = canUserBookListing(aarav.uid, kasbaListing);
    expect(res.allowed).toBe(false);
    expect(res.reason).toContain('cannot book their own');
  });

  it('allows a driver to book another owner’s available parking space', () => {
    const res = canUserBookListing(aarav.uid, fcRoadListing);
    expect(res.allowed).toBe(true);
  });

  it('protects owner-only management functions from driver accounts', () => {
    expect(canAccessOwnerManagement('driver', aarav.uid, aarav.uid)).toBe(false);
    expect(canAccessOwnerManagement('owner', aarav.uid, aarav.uid)).toBe(true);
    expect(canAccessOwnerManagement('owner', aarav.uid, 'user-sneha')).toBe(false);
  });

  it('evaluates ParkFit AI compatibility accurately', () => {
    const fcFit = evaluateParkFit(nexon, fcRoadListing);
    expect(fcFit.fits).toBe(true);
    expect(fcFit.verdict).toBe('Perfect Fit');
    expect(fcFit.widthClearanceCm).toBe(260 - 180);

    const compactShivaji = SEED_LISTINGS.find((l) => l.id === 'lst-shivaji-06')!;
    const tightFit = evaluateParkFit(nexon, compactShivaji);
    expect(tightFit.lengthClearanceCm).toBe(410 - 399);
    expect(tightFit.warnings.length).toBeGreaterThan(0);
  });

  it('evaluates LaneIQ road approach difficulty in Pune', () => {
    const narrowLane = evaluateLaneIQ(kasbaListing, nexon);
    const wideLane = evaluateLaneIQ(fcRoadListing, nexon);
    expect(wideLane.score).toBeGreaterThan(narrowLane.score);
    expect(wideLane.difficulty).toBe('Easy');
  });

  it('calculates Actual-Time billing strictly from check-in and check-out timestamps', () => {
    const checkIn = '2026-12-03T10:00:00.000Z';
    const checkOut = '2026-12-03T11:30:00.000Z'; // 90 mins
    const bill = calculateActualTimeBill(checkIn, checkOut, kasbaListing.pricing);
    // base 15 + 90 * 0.75 = 82.5 -> rounded 83; 10% fee = 8; payout = 75
    expect(bill.elapsedMinutes).toBe(90);
    expect(bill.billableMinutes).toBe(90);
    expect(bill.totalAmount).toBe(83);
    expect(bill.platformFee).toBe(8);
    expect(bill.ownerPayout).toBe(75);
  });

  it('applies Fixed-Time half-day pass discount for 6 hours', () => {
    const fixed = calculateFixedTimePrice(6, kasbaListing.pricing);
    expect(fixed.gross).toBe(kasbaListing.pricing.fixedHalfDayRate);
    expect(fixed.ownerPayout + fixed.platformFee).toBe(fixed.gross);
  });

  it('computes ParkPulse locality demand metrics', () => {
    const metrics = computeParkPulseAnalytics(SEED_LISTINGS, SEED_BOOKINGS);
    expect(metrics.length).toBeGreaterThan(0);
    expect(metrics[0].demandScore).toBeGreaterThan(0);
  });

  it('supports Multilingual Gemini Assistant in English, Hindi, and Marathi', () => {
    const en = getMultilingualAssistantReply('Kasba Peth parking', 'en', {
      listings: SEED_LISTINGS,
      vehicle: nexon,
      userId: 'user-other',
    });
    const hi = getMultilingualAssistantReply('Kasba Peth', 'hi', {
      listings: SEED_LISTINGS,
      vehicle: nexon,
      userId: 'user-other',
    });
    const mr = getMultilingualAssistantReply('Kasba Peth', 'mr', {
      listings: SEED_LISTINGS,
      vehicle: nexon,
      userId: 'user-other',
    });
    expect(en).toContain('Kasba');
    expect(hi).toContain('किराया');
    expect(mr).toContain('दर');
  });
});
