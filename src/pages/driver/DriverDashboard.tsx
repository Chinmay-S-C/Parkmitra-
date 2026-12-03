import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CalendarCheck,
  Car,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { ListingCard } from '../../components/ListingCard';
import { StatCard } from '../../components/StatCard';
import { PUNE_LOCALITIES } from '../../data/puneSeedData';
import { useParkMitra } from '../../context/ParkMitraContext';
import { calculateActualTimeBill, evaluateParkFit } from '../../services/parkLogic';

export function DriverDashboard() {
  const { currentUser, listings, bookings, payments, defaultVehicle } = useParkMitra();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [nowIso, setNowIso] = useState(() => new Date().toISOString());

  useEffect(() => {
    const timer = setInterval(() => setNowIso(new Date().toISOString()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!currentUser) return null;

  const myBookings = bookings.filter((b) => b.driverId === currentUser.uid);
  const activeSession = myBookings.find(
    (b) => b.status === 'checked-in' || b.status === 'approved' || b.status === 'pending'
  );
  const completedBookings = myBookings.filter((b) => b.status === 'completed');
  const totalSpent = payments
    .filter((p) => p.driverId === currentUser.uid)
    .reduce((sum, p) => sum + p.amount, 0);

  const bookableListings = listings.filter(
    (l) => l.availability.isOpen && l.ownerId !== currentUser.uid
  );

  const activeListing = activeSession
    ? listings.find((l) => l.id === activeSession.listingId)
    : undefined;

  const liveBill =
    activeSession &&
    activeSession.status === 'checked-in' &&
    activeSession.checkInAt &&
    activeSession.mode === 'actual' &&
    activeListing
      ? calculateActualTimeBill(activeSession.checkInAt, nowIso, activeListing.pricing)
      : null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/driver/discover?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  return (
    <div className="space-y-6">
      {/* Hero Search Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-teal-800 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/20 px-3 py-1 text-xs font-bold text-teal-200 ring-1 ring-teal-300/30">
              <Sparkles className="h-3.5 w-3.5" />
              Driver Mode • Pune Smart Network
            </span>
            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
              Namaskar, {currentUser.name.split(' ')[0]}! Where are you parking today?
            </h1>
            <p className="mt-1.5 text-sm text-slate-200">
              Instant ParkFit AI dimension checks for{' '}
              <span className="font-bold text-teal-300">
                {defaultVehicle ? `${defaultVehicle.name} (${defaultVehicle.plateNumber})` : 'your vehicle'}
              </span>
              .
            </p>

            <form onSubmit={handleSearch} className="mt-5 flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Kasba Peth, FC Road, Koregaon Park, Baner..."
                  className="w-full rounded-2xl bg-white py-3 pl-10 pr-4 text-sm font-medium text-navy-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-teal-500 px-5 py-3 text-sm font-bold text-navy-950 shadow-md transition hover:bg-teal-400"
              >
                Find Spaces
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {PUNE_LOCALITIES.slice(0, 5).map((loc) => (
                <button
                  key={loc.name}
                  type="button"
                  onClick={() => navigate(`/driver/discover?q=${encodeURIComponent(loc.name)}`)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white hover:bg-white/20 transition"
                >
                  <MapPin className="h-3 w-3 text-teal-300" />
                  {loc.name}
                </button>
              ))}
            </div>
          </div>

          {/* Quick AI Shortcuts */}
          <div className="grid grid-cols-2 gap-3 lg:w-72 shrink-0">
            <Link
              to="/driver/rescue"
              className="rounded-2xl bg-rose-500/20 p-4 ring-1 ring-rose-300/30 hover:bg-rose-500/30 transition"
            >
              <AlertTriangle className="h-5 w-5 text-rose-300" />
              <p className="mt-2 font-display text-sm font-bold text-white">ParkRescue</p>
              <p className="mt-0.5 text-[11px] text-rose-100">Emergency &amp; overflow spots</p>
            </Link>
            <Link
              to="/driver/assistant"
              className="rounded-2xl bg-teal-500/20 p-4 ring-1 ring-teal-300/30 hover:bg-teal-500/30 transition"
            >
              <Bot className="h-5 w-5 text-teal-300" />
              <p className="mt-2 font-display text-sm font-bold text-white">Gemini AI</p>
              <p className="mt-0.5 text-[11px] text-teal-100">EN • हिंदी • मराठी</p>
            </Link>
          </div>
        </div>
      </section>

      {/* Active Session Live Spotlight */}
      {activeSession && (
        <section className="rounded-2xl border-2 border-teal-500/50 bg-teal-50/60 p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                  <Clock className="h-3 w-3" />
                  {activeSession.status}
                </span>
                <span className="text-xs font-bold text-navy-900">
                  OTP: <span className="font-mono text-sm">{activeSession.otpCode}</span>
                </span>
              </div>
              <h2 className="font-display text-lg font-bold text-navy-900">
                {activeSession.listingTitle} ({activeSession.listingLocality})
              </h2>
              <p className="text-xs text-slate-600">
                Vehicle: {activeSession.vehicleName} ({activeSession.vehiclePlate}) • Mode:{' '}
                {activeSession.mode === 'actual' ? 'Actual-Time Billing' : `${activeSession.plannedHours}h Fixed`}
              </p>
            </div>
            <div className="flex items-center gap-4">
              {liveBill && (
                <div className="rounded-xl bg-white px-4 py-2 text-right ring-1 ring-teal-200">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Live Meter</p>
                  <p className="font-display text-lg font-extrabold text-teal-700">
                    ₹{liveBill.totalAmount}{' '}
                    <span className="text-xs font-medium text-slate-500">
                      ({liveBill.elapsedMinutes}m)
                    </span>
                  </p>
                </div>
              )}
              <Link
                to="/driver/bookings"
                className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-600 transition"
              >
                Manage Pass &amp; Check-In/Out
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Bookable Pune Spaces"
          value={bookableListings.length}
          sublabel="Verified driveways & stilts"
          icon={MapPin}
          tone="teal"
        />
        <StatCard
          label="Active Vehicle"
          value={defaultVehicle?.name ?? 'None'}
          sublabel={
            defaultVehicle
              ? `${defaultVehicle.lengthCm}×${defaultVehicle.widthCm} cm`
              : 'Add in Vehicle Profile'
          }
          icon={Car}
          tone="navy"
        />
        <StatCard
          label="Completed Bookings"
          value={completedBookings.length}
          sublabel={`${myBookings.length} total reservations`}
          icon={CalendarCheck}
          tone="emerald"
        />
        <StatCard
          label="Total Parking Spend"
          value={`₹${totalSpent}`}
          sublabel="Transparent UPI & Wallet receipts"
          icon={Wallet}
          tone="amber"
        />
      </div>

      {/* Top ParkFit Recommended Spaces */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-navy-900">
              Top ParkFit AI Matches in Pune
            </h2>
            <p className="text-xs text-slate-500">
              Ranked by dimensional compatibility with your{' '}
              {defaultVehicle?.name ?? 'selected vehicle'} (your own listings excluded from booking).
            </p>
          </div>
          <Link
            to="/driver/discover"
            className="text-xs font-bold text-teal-700 hover:text-teal-800"
          >
            Open Interactive Map →
          </Link>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {bookableListings
            .slice()
            .sort((a, b) => {
              if (!defaultVehicle) return 0;
              return (
                evaluateParkFit(defaultVehicle, b).score -
                evaluateParkFit(defaultVehicle, a).score
              );
            })
            .slice(0, 3)
            .map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                vehicle={defaultVehicle}
                currentUserId={currentUser.uid}
                actionTo={`/driver/listing/${listing.id}`}
              />
            ))}
        </div>
      </section>
    </div>
  );
}
