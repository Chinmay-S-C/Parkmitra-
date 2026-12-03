import {
  Camera,
  Car,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldCheck,
  Star,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { evaluateLaneIQ, evaluateParkFit } from '../services/parkLogic';
import type { ParkingListing, Vehicle } from '../types';

interface ListingCardProps {
  listing: ParkingListing;
  vehicle?: Vehicle;
  currentUserId?: string;
  selected?: boolean;
  onSelect?: () => void;
  actionTo?: string;
}

export function ListingCard({
  listing,
  vehicle,
  currentUserId,
  selected = false,
  onSelect,
  actionTo,
}: ListingCardProps) {
  const isOwnListing = Boolean(currentUserId && listing.ownerId === currentUserId);
  const parkFit = vehicle ? evaluateParkFit(vehicle, listing) : null;
  const laneIQ = evaluateLaneIQ(listing, vehicle);

  return (
    <div
      onClick={onSelect}
      className={`group overflow-hidden rounded-2xl border bg-white transition ${
        selected
          ? 'border-teal-500 shadow-lg ring-2 ring-teal-500/20'
          : 'border-slate-200 shadow-sm hover:border-teal-300 hover:shadow-md'
      } ${onSelect ? 'cursor-pointer' : ''}`}
    >
      <div className="relative h-40 w-full overflow-hidden bg-navy-900">
        <img
          src={listing.photos[0]}
          alt={listing.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {listing.parkTrust.status === 'verified' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-navy-900/90 px-2.5 py-1 text-[11px] font-bold text-teal-300 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                ParkTrust {listing.parkTrust.score}
              </span>
            )}
            {isOwnListing && (
              <span className="inline-flex items-center rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-navy-950 shadow">
                Your Space
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-navy-900 shadow-sm">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {listing.rating.toFixed(1)}
          </span>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1 rounded-lg bg-navy-950/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            <MapPin className="h-3 w-3 text-teal-400" />
            {listing.locality}
          </span>
          {!listing.availability.isOpen && (
            <span className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
              Paused
            </span>
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-navy-900 line-clamp-1">
              {listing.title}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">{listing.address}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="font-display text-lg font-extrabold text-teal-700">
              ₹{listing.pricing.fixedHourlyRate}
              <span className="text-xs font-medium text-slate-500">/hr</span>
            </p>
            <p className="text-[11px] text-slate-500">
              or ₹{listing.pricing.actualPerMinuteRate.toFixed(2)}/min
            </p>
          </div>
        </div>

        {/* AI Badges: ParkFit & LaneIQ */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {parkFit && (
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                parkFit.verdict === 'Perfect Fit'
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : parkFit.verdict === 'Tight Fit'
                    ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                    : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
              }`}
            >
              <Car className="h-3 w-3" />
              ParkFit {parkFit.score}% • {parkFit.verdict}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold ${
              laneIQ.difficulty === 'Easy'
                ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
                : laneIQ.difficulty === 'Moderate'
                  ? 'bg-slate-100 text-navy-800 ring-1 ring-slate-200'
                  : 'bg-orange-50 text-orange-700 ring-1 ring-orange-200'
            }`}
          >
            <Navigation className="h-3 w-3" />
            LaneIQ: {laneIQ.difficulty} ({laneIQ.roadWidthMeters}m)
          </span>
        </div>

        {/* Amenities */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
          <span>
            {listing.dimensions.lengthCm}×{listing.dimensions.widthCm} cm
          </span>
          <span>•</span>
          <span>Gate {listing.entranceWidthCm} cm</span>
          {listing.covered && (
            <span className="inline-flex items-center gap-0.5 text-teal-700">
              <CheckCircle2 className="h-3 w-3" /> Covered
            </span>
          )}
          {listing.evCharging && (
            <span className="inline-flex items-center gap-0.5 text-teal-700">
              <Zap className="h-3 w-3" /> EV
            </span>
          )}
          {listing.cctv && (
            <span className="inline-flex items-center gap-0.5 text-navy-800">
              <Camera className="h-3 w-3" /> CCTV
            </span>
          )}
        </div>

        {actionTo && (
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="text-xs font-medium text-slate-500">
              Owner: {listing.ownerName}
            </span>
            <Link
              to={actionTo}
              onClick={(e) => e.stopPropagation()}
              className={`inline-flex items-center justify-center rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                isOwnListing
                  ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'bg-navy-900 text-white hover:bg-teal-600'
              }`}
            >
              {isOwnListing ? 'View Own Space' : 'Inspect & Book'}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
