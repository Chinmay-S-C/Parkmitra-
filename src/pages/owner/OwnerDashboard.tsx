import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Clock,
  ParkingSquare,
  Plus,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatCard } from '../../components/StatCard';
import { useParkMitra } from '../../context/ParkMitraContext';
import { calculateActualTimeBill } from '../../services/parkLogic';

export function OwnerDashboard() {
  const {
    currentUser,
    listings,
    bookings,
    payments,
    approveBooking,
    rejectBooking,
    checkOutBooking,
  } = useParkMitra();

  const [nowIso, setNowIso] = useState(() => new Date().toISOString());

  useEffect(() => {
    const t = setInterval(() => setNowIso(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!currentUser) return null;

  const myListings = listings.filter((l) => l.ownerId === currentUser.uid);
  const myBookings = bookings.filter((b) => b.ownerId === currentUser.uid);
  const pendingRequests = myBookings.filter((b) => b.status === 'pending');
  const activeSessions = myBookings.filter((b) => b.status === 'checked-in');
  const myPayments = payments.filter((p) => p.ownerId === currentUser.uid);
  const totalNetEarnings = myPayments.reduce((sum, p) => sum + p.ownerNetAmount, 0);
  const avgTrustScore =
    myListings.length > 0
      ? Math.round(
          myListings.reduce((sum, l) => sum + l.parkTrust.score, 0) / myListings.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Owner Hero Header */}
      <section className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Parking Owner Mode • ParkTrust Avg {avgTrustScore || '—'}/100
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
              Host Command Center — {currentUser.name}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Manage your Pune spaces, approve driver requests, and track real-time payouts.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/owner/listings"
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-500 px-4 py-3 text-xs font-extrabold text-navy-950 shadow-md hover:bg-teal-400 transition"
            >
              <Plus className="h-4 w-4" />
              Add / Manage Spaces
            </Link>
            <Link
              to="/owner/analytics"
              className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-3 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/20 transition"
            >
              <Activity className="h-4 w-4 text-teal-300" />
              ParkPulse AI
            </Link>
          </div>
        </div>
      </section>

      {/* Owner KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Net Owner Earnings"
          value={`₹${totalNetEarnings}`}
          sublabel={`${myPayments.length} settled payouts`}
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Active Spaces"
          value={myListings.length}
          sublabel={`${myListings.filter((l) => l.availability.isOpen).length} currently open`}
          icon={ParkingSquare}
          tone="navy"
        />
        <StatCard
          label="Pending Requests"
          value={pendingRequests.length}
          sublabel="Awaiting owner approval"
          icon={CalendarCheck}
          tone="amber"
        />
        <StatCard
          label="Live Checked-In"
          value={activeSessions.length}
          sublabel="Synchronized timestamps"
          icon={Clock}
          tone="teal"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pending Requests Queue */}
        <section className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Incoming Booking Requests ({pendingRequests.length})
            </h2>
            <Link
              to="/owner/bookings"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              View All →
            </Link>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No pending requests right now.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingRequests.map((b) => (
                <div
                  key={b.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-display text-sm font-bold text-navy-900">
                        {b.driverName} • {b.vehicleName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.listingTitle} • Plate: {b.vehiclePlate}
                      </p>
                      <p className="mt-1 text-[11px] font-semibold text-teal-700">
                        {b.mode === 'actual'
                          ? 'Actual-Time Billing'
                          : `Fixed ${b.plannedHours}h Pass`}{' '}
                        • Est. Payout ₹{b.ownerPayout}
                      </p>
                    </div>
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      Pending
                    </span>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => approveBooking(b.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectBooking(b.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Live Checked-In Sessions */}
        <section className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy-900">
              Active Parking Sessions ({activeSessions.length})
            </h2>
            <Link
              to="/owner/bookings"
              className="text-xs font-bold text-teal-700 hover:underline"
            >
              Session Controls →
            </Link>
          </div>

          {activeSessions.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No vehicles currently checked in.
            </p>
          ) : (
            <div className="space-y-3">
              {activeSessions.map((b) => {
                const listing = listings.find((l) => l.id === b.listingId);
                const liveBill =
                  b.checkInAt && b.mode === 'actual' && listing
                    ? calculateActualTimeBill(b.checkInAt, nowIso, listing.pricing)
                    : null;

                return (
                  <div
                    key={b.id}
                    className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display text-sm font-bold text-navy-900">
                          {b.driverName} ({b.vehiclePlate})
                        </p>
                        <p className="text-xs text-slate-600">{b.listingTitle}</p>
                        {b.checkInAt && (
                          <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                            Check-in: {new Date(b.checkInAt).toLocaleTimeString()}
                          </p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase text-slate-500">
                          Owner Payout
                        </p>
                        <p className="font-display text-lg font-extrabold text-teal-700">
                          ₹{liveBill ? liveBill.ownerPayout : b.ownerPayout}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => checkOutBooking(b.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2 text-xs font-bold text-white hover:bg-teal-600"
                    >
                      Complete Checkout &amp; Settle Earnings
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
