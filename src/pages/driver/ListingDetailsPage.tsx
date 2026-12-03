import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  Car,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  Navigation,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useParkMitra } from '../../context/ParkMitraContext';
import {
  calculateFixedTimePrice,
  canUserBookListing,
  evaluateLaneIQ,
  evaluateParkFit,
} from '../../services/parkLogic';
import type { BookingMode } from '../../types';

export function ListingDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { currentUser, listings, defaultVehicle, createBooking } = useParkMitra();
  const navigate = useNavigate();

  const listing = listings.find((l) => l.id === id);

  const [photoIdx, setPhotoIdx] = useState(0);
  const [vehicleId, setVehicleId] = useState(
    defaultVehicle?.id ?? currentUser?.vehicles[0]?.id ?? ''
  );
  const [bookingMode, setBookingMode] = useState<BookingMode>('fixed');
  const [plannedHours, setPlannedHours] = useState(2);
  const [scheduledStart, setScheduledStart] = useState(() => {
    const d = new Date(Date.now() + 15 * 60000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [bookingError, setBookingError] = useState('');

  const selectedVehicle = useMemo(() => {
    if (!currentUser) return undefined;
    return (
      currentUser.vehicles.find((v) => v.id === vehicleId) ??
      defaultVehicle ??
      currentUser.vehicles[0]
    );
  }, [currentUser, vehicleId, defaultVehicle]);

  if (!listing) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="font-display text-lg font-bold text-navy-900">Listing Not Found</p>
        <Link
          to="/driver/discover"
          className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-teal-700"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Pune Map
        </Link>
      </div>
    );
  }

  const permission = canUserBookListing(currentUser?.uid, listing);
  const parkFit = selectedVehicle ? evaluateParkFit(selectedVehicle, listing) : null;
  const laneIQ = evaluateLaneIQ(listing, selectedVehicle);
  const fixedQuote = calculateFixedTimePrice(plannedHours, listing.pricing);
  const actualEst = Math.round(
    listing.pricing.actualBaseFee + plannedHours * 60 * listing.pricing.actualPerMinuteRate
  );

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');
    if (!selectedVehicle) {
      setBookingError('Please add a vehicle in Vehicle Profile first.');
      return;
    }

    const res = createBooking({
      listingId: listing.id,
      vehicleId: selectedVehicle.id,
      mode: bookingMode,
      plannedHours,
      scheduledStart: new Date(scheduledStart).toISOString(),
    });

    if (!res.ok) {
      setBookingError(res.error || 'Could not create booking.');
      return;
    }

    navigate('/driver/bookings');
  };

  return (
    <div className="space-y-6">
      <Link
        to="/driver/discover"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Pune Discovery
      </Link>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Details + ParkFit AI + LaneIQ */}
        <div className="lg:col-span-7 space-y-5">
          {/* Photo Gallery */}
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="relative h-64 sm:h-80 bg-navy-900">
              <img
                src={listing.photos[photoIdx] ?? listing.photos[0]}
                alt={listing.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                {listing.parkTrust.status === 'verified' && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-900/90 px-3 py-1 text-xs font-bold text-teal-300 backdrop-blur">
                    <ShieldCheck className="h-4 w-4" />
                    ParkTrust Verified ({listing.parkTrust.score}/100)
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-navy-900">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {listing.rating.toFixed(1)} ({listing.reviewCount} reviews)
                </span>
              </div>
            </div>
            {listing.photos.length > 1 && (
              <div className="flex gap-2 p-3 bg-slate-50 border-t border-slate-200 overflow-x-auto">
                {listing.photos.map((photo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setPhotoIdx(idx)}
                    className={`h-14 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                      photoIdx === idx ? 'border-teal-600' : 'border-transparent opacity-70'
                    }`}
                  >
                    <img src={photo} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold text-teal-700">
                  <MapPin className="h-3.5 w-3.5" />
                  {listing.locality}, Pune
                </div>
                <h1 className="mt-1 font-display text-2xl font-extrabold text-navy-900">
                  {listing.title}
                </h1>
                <p className="mt-1 text-sm text-slate-600">{listing.address}</p>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{listing.description}</p>

              {/* Physical Specs & Amenities */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-500">Bay Length</p>
                  <p className="font-display text-base font-bold text-navy-900">
                    {listing.dimensions.lengthCm} cm
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-500">Bay Width</p>
                  <p className="font-display text-base font-bold text-navy-900">
                    {listing.dimensions.widthCm} cm
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-500">Entrance Width</p>
                  <p className="font-display text-base font-bold text-navy-900">
                    {listing.entranceWidthCm} cm
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/70">
                  <p className="text-[11px] font-semibold text-slate-500">Height Limit</p>
                  <p className="font-display text-base font-bold text-navy-900">
                    {listing.dimensions.heightCm >= 380 ? 'Open Sky' : `${listing.dimensions.heightCm} cm`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {listing.covered && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Covered Bay
                  </span>
                )}
                {listing.evCharging && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
                    <Zap className="h-3.5 w-3.5" /> EV Charging Socket
                  </span>
                )}
                {listing.cctv && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-navy-900">
                    <Camera className="h-3.5 w-3.5" /> 24x7 CCTV
                  </span>
                )}
                {listing.parkTrust.badges.map((b) => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-1 rounded-full bg-navy-900 px-3 py-1 text-xs font-semibold text-teal-300"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" /> {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* ParkFit AI Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-200">
                  <Ruler className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    ParkFit AI Compatibility
                  </h2>
                  <p className="text-xs text-slate-500">
                    Real-time clearance analysis against your vehicle dimensions
                  </p>
                </div>
              </div>
              {parkFit && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold ${
                    parkFit.verdict === 'Perfect Fit'
                      ? 'bg-emerald-100 text-emerald-800'
                      : parkFit.verdict === 'Tight Fit'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {parkFit.score}% • {parkFit.verdict}
                </span>
              )}
            </div>

            {parkFit && (
              <>
                <p className="text-sm font-medium text-slate-700">{parkFit.recommendation}</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Length Margin</span>
                    <p className="mt-0.5 font-bold text-navy-900">
                      {parkFit.lengthClearanceCm >= 0 ? '+' : ''}
                      {parkFit.lengthClearanceCm} cm
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Width Margin</span>
                    <p className="mt-0.5 font-bold text-navy-900">
                      {parkFit.widthClearanceCm >= 0 ? '+' : ''}
                      {parkFit.widthClearanceCm} cm
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Gate Clearance</span>
                    <p className="mt-0.5 font-bold text-navy-900">
                      {parkFit.entranceClearanceCm >= 0 ? '+' : ''}
                      {parkFit.entranceClearanceCm} cm
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <span className="text-slate-500">Overhead Margin</span>
                    <p className="mt-0.5 font-bold text-navy-900">
                      {parkFit.heightClearanceCm === null
                        ? 'Unlimited'
                        : `+${parkFit.heightClearanceCm} cm`}
                    </p>
                  </div>
                </div>
                {parkFit.warnings.length > 0 && (
                  <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 space-y-1 ring-1 ring-amber-200">
                    {parkFit.warnings.map((w, i) => (
                      <p key={i} className="flex items-center gap-1.5 font-medium">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {w}
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* LaneIQ Approach Intelligence */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-teal-300">
                  <Navigation className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-navy-900">
                    LaneIQ Road &amp; Entry Score
                  </h2>
                  <p className="text-xs text-slate-500">
                    Approach road width: {laneIQ.roadWidthMeters.toFixed(1)} m • Est. entry{' '}
                    {laneIQ.estimatedManeuverMinutes} min
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold text-navy-900">
                {laneIQ.score}/100 • {laneIQ.difficulty}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {laneIQ.guidance.map((g, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                  <span>{g}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Booking Panel */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-lg space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase text-slate-500">Hosted by</p>
                <p className="font-display text-base font-bold text-navy-900">
                  {listing.ownerName}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-2xl font-extrabold text-teal-700">
                  ₹{listing.pricing.fixedHourlyRate}
                  <span className="text-xs font-medium text-slate-500">/hr</span>
                </p>
                <p className="text-xs text-slate-500">
                  Actual-Time: ₹{listing.pricing.actualBaseFee} + ₹
                  {listing.pricing.actualPerMinuteRate}/min
                </p>
              </div>
            </div>

            {!permission.allowed ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                <div className="flex items-center gap-2 font-display text-base font-bold text-amber-900">
                  <Lock className="h-5 w-5 text-amber-700" />
                  Booking Restricted
                </div>
                <p className="text-xs text-amber-800 leading-relaxed">{permission.reason}</p>
                {listing.ownerId === currentUser?.uid && (
                  <Link
                    to="/driver/discover"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-teal-600"
                  >
                    Browse Other Pune Listings
                  </Link>
                )}
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="space-y-4">
                {/* Vehicle Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700">
                    Select Vehicle
                  </label>
                  <div className="mt-1 relative">
                    <Car className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-teal-600" />
                    <select
                      value={selectedVehicle?.id ?? ''}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
                    >
                      {currentUser?.vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.plateNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Billing Mode Selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Choose Billing Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setBookingMode('fixed')}
                      className={`rounded-2xl border p-3 text-left transition ${
                        bookingMode === 'fixed'
                          ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-navy-900">Fixed-Time</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        Pre-booked hourly / half-day pass
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBookingMode('actual')}
                      className={`rounded-2xl border p-3 text-left transition ${
                        bookingMode === 'actual'
                          ? 'border-teal-600 bg-teal-50 ring-1 ring-teal-600'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-extrabold text-navy-900">Actual-Time</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">
                        Meter runs Check-In to Check-Out
                      </p>
                    </button>
                  </div>
                </div>

                {/* Arrival & Duration */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Arrival Time
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduledStart}
                      onChange={(e) => setScheduledStart(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-navy-900 focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      {bookingMode === 'fixed' ? 'Duration (Hours)' : 'Est. Stay (Hours)'}
                    </label>
                    <select
                      value={plannedHours}
                      onChange={(e) => setPlannedHours(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-navy-900 focus:border-teal-500 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 6, 8, 12].map((h) => (
                        <option key={h} value={h}>
                          {h} {h === 1 ? 'hour' : 'hours'} {h === 6 ? '(Half-Day)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Transparent Price Summary */}
                <div className="rounded-2xl bg-slate-50 p-4 space-y-2 text-xs border border-slate-200/80">
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {bookingMode === 'fixed'
                        ? `Fixed Pass (${plannedHours}h)`
                        : `Est. Actual-Time (${plannedHours * 60} min)`}
                    </span>
                    <span className="font-bold text-navy-900">
                      ₹{bookingMode === 'fixed' ? fixedQuote.gross : actualEst}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Includes 10% ParkMitra Platform Fee</span>
                    <span>
                      ₹
                      {bookingMode === 'fixed'
                        ? fixedQuote.platformFee
                        : Math.round(actualEst * 0.1)}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-extrabold text-navy-900">
                    <span>
                      {bookingMode === 'fixed' ? 'Total Payable' : 'Estimated Hold'}
                    </span>
                    <span className="text-teal-700">
                      ₹{bookingMode === 'fixed' ? fixedQuote.gross : actualEst}
                    </span>
                  </div>
                  {bookingMode === 'actual' && (
                    <p className="flex items-center gap-1 text-[11px] text-teal-700 font-medium">
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      Final amount calculates strictly from your recorded check-in &amp; checkout
                      timestamps.
                    </p>
                  )}
                </div>

                {bookingError && (
                  <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {bookingError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-2xl bg-teal-600 py-3.5 text-sm font-extrabold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700"
                >
                  Confirm &amp; Generate QR / OTP Pass
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
