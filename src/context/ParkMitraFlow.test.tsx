// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { RequireRole } from '../components/AppShell';
import { ParkMitraProvider, useParkMitra } from './ParkMitraContext';

function TestHarness({
  onReady,
}: {
  onReady: (ctx: ReturnType<typeof useParkMitra>, nav: ReturnType<typeof useNavigate>) => void;
}) {
  const ctx = useParkMitra();
  const nav = useNavigate();
  onReady(ctx, nav);
  return null;
}

describe('ParkMitra AI Unified Role & Shared Database E2E Flows', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('registers once, saves role in profile, switches roles, and blocks driver from owner routes', async () => {
    let api!: ReturnType<typeof useParkMitra>;
    let nav!: ReturnType<typeof useNavigate>;

    render(
      <ParkMitraProvider>
        <MemoryRouter initialEntries={['/owner']}>
          <TestHarness
            onReady={(ctx, n) => {
              api = ctx;
              nav = n;
            }}
          />
          <Routes>
            <Route path="/auth" element={<div>Auth Screen</div>} />
            <Route
              path="/owner"
              element={
                <RequireRole requiredRole="owner">
                  <div>Owner Management Console</div>
                </RequireRole>
              }
            />
            <Route path="/select-role" element={<div>Select Role Screen</div>} />
          </Routes>
        </MemoryRouter>
      </ParkMitraProvider>
    );

    // Unauthenticated user trying /owner gets redirected to /auth
    expect(screen.getByText('Auth Screen')).toBeTruthy();

    // 1. Register unified account
    await act(async () => {
      const reg = await api.registerAccount({
        name: 'Kedar Joshi',
        email: 'kedar@pune.in',
        phone: '+91 98230 99887',
        password: 'secret',
        provider: 'email',
      });
      expect(reg.ok).toBe(true);
      expect(reg.data?.activeRole).toBeNull();
    });

    // 2. Select Driver Mode -> saved in profile, then try visiting /owner directly
    act(() => {
      api.setRole('driver');
      nav('/owner');
    });
    expect(api.currentUser?.activeRole).toBe('driver');

    // 3. Protect owner-only management route from driver account
    expect(screen.getByText('Parking Owner Mode Required')).toBeTruthy();

    // 4. Protect owner-only mutation from driver account
    act(() => {
      const addRes = api.addListing({
        title: 'Unauthorized Driver Listing',
        locality: 'Kasba Peth',
        address: 'Pune',
        lat: 18.52,
        lng: 73.85,
        photos: ['data:image/svg+xml;utf8,<svg></svg>'],
        description: 'Test',
        spaceType: 'driveway',
        dimensions: { lengthCm: 450, widthCm: 230, heightCm: 220 },
        entranceWidthCm: 250,
        roadWidthMeters: 5,
        laneTurns: 1,
        surfaceType: 'Concrete',
        covered: true,
        evCharging: false,
        cctv: true,
        securityGuard: false,
        availability: {
          isOpen: true,
          openTime: '08:00',
          closeTime: '22:00',
          days: ['Mon'],
          slotsTotal: 1,
        },
        pricing: {
          fixedHourlyRate: 40,
          fixedHalfDayRate: 180,
          actualBaseFee: 15,
          actualPerMinuteRate: 0.7,
          minimumMinutes: 15,
        },
        parkTrust: { status: 'pending', score: 70, documentsSubmitted: [], badges: [] },
      });
      expect(addRes.ok).toBe(false);
    });

    // 5. Switch same account to Owner Mode -> owner console unlocks & listing succeeds
    act(() => {
      api.switchRole('owner');
    });
    expect(api.currentUser?.activeRole).toBe('owner');
    expect(screen.getByText('Owner Management Console')).toBeTruthy();

    let createdListingId = '';
    act(() => {
      const addRes = api.addListing({
        title: 'Kedar Shaniwar Peth Bay',
        locality: 'Kasba Peth',
        address: 'Shaniwar Peth, Pune',
        lat: 18.519,
        lng: 73.855,
        photos: ['data:image/svg+xml;utf8,<svg></svg>'],
        description: 'Covered family driveway',
        spaceType: 'driveway',
        dimensions: { lengthCm: 470, widthCm: 240, heightCm: 220 },
        entranceWidthCm: 255,
        roadWidthMeters: 5.5,
        laneTurns: 1,
        surfaceType: 'Concrete',
        covered: true,
        evCharging: false,
        cctv: true,
        securityGuard: false,
        availability: {
          isOpen: true,
          openTime: '07:00',
          closeTime: '22:00',
          days: ['Mon', 'Tue'],
          slotsTotal: 1,
        },
        pricing: {
          fixedHourlyRate: 45,
          fixedHalfDayRate: 210,
          actualBaseFee: 15,
          actualPerMinuteRate: 0.75,
          minimumMinutes: 15,
        },
        parkTrust: { status: 'pending', score: 72, documentsSubmitted: [], badges: [] },
      });
      expect(addRes.ok).toBe(true);
      createdListingId = addRes.data!.id;
    });

    // 6. Switch same user back to Driver Mode -> cannot book own space!
    act(() => {
      api.switchRole('driver');
    });
    act(() => {
      const selfBook = api.createBooking({
        listingId: createdListingId,
        vehicleId: api.currentUser!.vehicles[0].id,
        mode: 'fixed',
        plannedHours: 2,
        scheduledStart: new Date().toISOString(),
      });
      expect(selfBook.ok).toBe(false);
      expect(selfBook.error).toContain('cannot book their own');
    });
  });

  it('syncs check-in/checkout timestamps, Actual-Time billing, and Owner earnings across roles', () => {
    let api!: ReturnType<typeof useParkMitra>;

    render(
      <ParkMitraProvider>
        <MemoryRouter>
          <TestHarness onReady={(ctx) => (api = ctx)} />
        </MemoryRouter>
      </ParkMitraProvider>
    );

    // Log in as Aarav (Driver mode) and book Sneha's FC Road listing (lst-fc-02)
    act(() => {
      api.loginDemoUser('user-aarav');
    });

    const snehaInitialEarnings = api.payments
      .filter((p) => p.ownerId === 'user-sneha')
      .reduce((s, p) => s + p.ownerNetAmount, 0);

    let bookingId = '';
    let otpCode = '';
    act(() => {
      const res = api.createBooking({
        listingId: 'lst-fc-02',
        vehicleId: api.currentUser!.vehicles[0].id,
        mode: 'actual',
        plannedHours: 1,
        scheduledStart: new Date().toISOString(),
      });
      expect(res.ok).toBe(true);
      bookingId = res.data!.id;
      otpCode = res.data!.otpCode;
    });

    // Switch to Sneha (Owner mode) to approve and verify check-in
    act(() => {
      api.loginDemoUser('user-sneha');
    });
    expect(api.currentUser?.activeRole).toBe('owner');

    act(() => {
      expect(api.approveBooking(bookingId).ok).toBe(true);
      const ci = api.checkInBooking(bookingId, otpCode);
      expect(ci.ok).toBe(true);
      expect(ci.data?.checkInAt).toBeTruthy();
    });

    const sharedCheckInAt = api.bookings.find((b) => b.id === bookingId)?.checkInAt;

    // Driver sees exact same checkInAt timestamp and checks out
    act(() => {
      api.loginDemoUser('user-aarav');
    });
    expect(api.bookings.find((b) => b.id === bookingId)?.checkInAt).toBe(sharedCheckInAt);

    let payout = 0;
    act(() => {
      const co = api.checkOutBooking(bookingId, 'UPI');
      expect(co.ok).toBe(true);
      expect(co.data?.status).toBe('completed');
      expect(co.data?.checkOutAt).toBeTruthy();
      // Actual-Time minimum 15 mins on FC Road (base 20 + 15 * 1.0 = 35; 10% fee = 4; payout = 31)
      expect(co.data?.finalAmount).toBe(35);
      payout = co.data!.ownerPayout;
    });

    // Owner earnings updated immediately in shared payment ledger
    const snehaUpdatedEarnings = api.payments
      .filter((p) => p.ownerId === 'user-sneha')
      .reduce((s, p) => s + p.ownerNetAmount, 0);
    expect(snehaUpdatedEarnings).toBe(snehaInitialEarnings + payout);
  });
});
