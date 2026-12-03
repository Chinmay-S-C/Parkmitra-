import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  MapPin,
  Navigation,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PUNE_LOCALITIES } from '../../data/puneSeedData';
import { useParkMitra } from '../../context/ParkMitraContext';
import { evaluateLaneIQ, evaluateParkFit } from '../../services/parkLogic';

const RESCUE_SCENARIOS = [
  {
    id: 'overflow',
    title: 'Immediate Parking Overflow',
    desc: 'Zero street parking near market/hospital — hold nearest safe private bay now.',
  },
  {
    id: 'breakdown',
    title: 'Flat Tire / Breakdown Safe Hold',
    desc: 'Move vehicle off narrow Pune road into a secure covered driveway while awaiting help.',
  },
  {
    id: 'ev-low',
    title: 'Critical Low EV Charge',
    desc: 'Priority match with EV-equipped residential charging spots.',
  },
];

export function ParkRescuePage() {
  const { currentUser, listings, defaultVehicle, createBooking } = useParkMitra();
  const navigate = useNavigate();

  const [scenario, setScenario] = useState('overflow');
  const [locality, setLocality] = useState('All');
  const [error, setError] = useState('');

  const rescueMatches = useMemo(() => {
    return listings
      .filter((l) => l.availability.isOpen && l.ownerId !== currentUser?.uid)
      .filter((l) => (locality === 'All' ? true : l.locality === locality))
      .filter((l) => (scenario === 'ev-low' ? l.evCharging : true))
      .map((l) => ({
        listing: l,
        fit: defaultVehicle ? evaluateParkFit(defaultVehicle, l) : null,
        lane: evaluateLaneIQ(l, defaultVehicle),
      }))
      .sort((a, b) => (b.fit?.score ?? 85) - (a.fit?.score ?? 85));
  }, [listings, currentUser?.uid, locality, scenario, defaultVehicle]);

  const handleInstantRescue = (listingId: string) => {
    setError('');
    if (!defaultVehicle) {
      setError('Add a vehicle in Vehicle Profile before activating ParkRescue.');
      return;
    }
    const res = createBooking({
      listingId,
      vehicleId: defaultVehicle.id,
      mode: 'actual',
      plannedHours: 2,
      scheduledStart: new Date().toISOString(),
      isRescue: true,
    });
    if (!res.ok) {
      setError(res.error || 'Could not trigger ParkRescue.');
      return;
    }
    navigate('/driver/bookings');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-navy-950 via-navy-900 to-rose-900 p-6 sm:p-8 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold text-rose-200 ring-1 ring-rose-400/30">
          <ShieldAlert className="h-4 w-4" />
          ParkRescue • Instant Priority Bay Hold
        </span>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
          Stuck Without Parking or Facing Roadside Trouble?
        </h1>
        <p className="mt-1.5 text-sm text-slate-200 max-w-2xl">
          ParkRescue bypasses wait times with auto-approved Actual-Time priority bays compatible
          with your {defaultVehicle?.name ?? 'vehicle'}.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 p-4 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
          {error}
        </div>
      )}

      {/* Scenario & Locality Picker */}
      <div className="grid gap-4 md:grid-cols-3">
        {RESCUE_SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScenario(s.id)}
            className={`rounded-2xl border p-4 text-left transition ${
              scenario === s.id
                ? 'border-teal-600 bg-teal-50 ring-2 ring-teal-500/20'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-sm font-bold text-navy-900">
              <AlertTriangle
                className={`h-4 w-4 ${scenario === s.id ? 'text-teal-700' : 'text-rose-500'}`}
              />
              {s.title}
            </div>
            <p className="mt-1 text-xs text-slate-600">{s.desc}</p>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-navy-900">
          Immediate Compatible Rescue Bays ({rescueMatches.length})
        </h2>
        <select
          value={locality}
          onChange={(e) => setLocality(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-navy-900"
        >
          <option value="All">All Pune Zones</option>
          {PUNE_LOCALITIES.map((l) => (
            <option key={l.name} value={l.name}>
              {l.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rescueMatches.map(({ listing, fit, lane }) => (
          <div
            key={listing.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-teal-700">
                    <MapPin className="h-3.5 w-3.5" /> {listing.locality}
                  </span>
                  <h3 className="font-display text-lg font-bold text-navy-900">
                    {listing.title}
                  </h3>
                  <p className="text-xs text-slate-500">{listing.address}</p>
                </div>
                <span className="rounded-xl bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800">
                  ₹{listing.pricing.actualPerMinuteRate}/min
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                {fit && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                    <Car className="h-3.5 w-3.5" /> ParkFit {fit.score}% ({fit.verdict})
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-navy-900">
                  <Navigation className="h-3.5 w-3.5" /> LaneIQ {lane.difficulty}
                </span>
                {listing.evCharging && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-semibold text-teal-700">
                    <Zap className="h-3.5 w-3.5" /> EV Socket
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleInstantRescue(listing.id)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-rose-700 transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              Hold Instantly (Auto-Approved Actual-Time Pass)
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
