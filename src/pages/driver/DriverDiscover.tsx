import { useMemo, useState } from 'react';
import { Car, Filter, MapPin, Search, ShieldCheck, Zap } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { ListingCard } from '../../components/ListingCard';
import { PuneParkingMap } from '../../components/PuneParkingMap';
import { PUNE_LOCALITIES } from '../../data/puneSeedData';
import { useParkMitra } from '../../context/ParkMitraContext';
import { evaluateParkFit } from '../../services/parkLogic';

export function DriverDiscover() {
  const { currentUser, listings, defaultVehicle } = useParkMitra();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedLocality, setSelectedLocality] = useState<string>('All');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    defaultVehicle?.id ?? currentUser?.vehicles[0]?.id ?? ''
  );
  const [onlyCovered, setOnlyCovered] = useState(false);
  const [onlyEv, setOnlyEv] = useState(false);
  const [onlyParkFit, setOnlyParkFit] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);

  const activeVehicle = useMemo(() => {
    if (!currentUser) return undefined;
    return (
      currentUser.vehicles.find((v) => v.id === selectedVehicleId) ??
      defaultVehicle ??
      currentUser.vehicles[0]
    );
  }, [currentUser, selectedVehicleId, defaultVehicle]);

  const filteredListings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return listings.filter((l) => {
      if (selectedLocality !== 'All' && l.locality !== selectedLocality) return false;
      if (q) {
        const hay = `${l.title} ${l.locality} ${l.address} ${l.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (onlyCovered && !l.covered) return false;
      if (onlyEv && !l.evCharging) return false;
      if (onlyParkFit && activeVehicle) {
        if (!evaluateParkFit(activeVehicle, l).fits) return false;
      }
      return true;
    });
  }, [listings, query, selectedLocality, onlyCovered, onlyEv, onlyParkFit, activeVehicle]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            Discover Pune Parking Spaces
          </h1>
          <p className="text-sm text-slate-600">
            Interactive OpenStreetMap view with live ParkFit AI &amp; LaneIQ evaluations.
          </p>
        </div>

        {/* Active Vehicle Selector for live ParkFit recalculation */}
        {currentUser && currentUser.vehicles.length > 0 && (
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 shadow-sm">
            <Car className="h-4 w-4 text-teal-600 shrink-0" />
            <span className="text-xs font-bold text-slate-500">ParkFit Vehicle:</span>
            <select
              value={activeVehicle?.id ?? ''}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="bg-transparent text-xs font-bold text-navy-900 focus:outline-none"
            >
              {currentUser.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.plateNumber})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Search & Filters Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Destination (e.g. Kasba Peth, Laxmi Road, Vaishali FC Road...)"
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={selectedLocality}
              onChange={(e) => setSelectedLocality(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-navy-900 focus:border-teal-500 focus:outline-none"
            >
              <option value="All">All Pune Localities</option>
              {PUNE_LOCALITIES.map((loc) => (
                <option key={loc.name} value={loc.name}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 flex items-center justify-end gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
              <Filter className="h-3.5 w-3.5" />
              {filteredListings.length} spaces found
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOnlyParkFit((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              onlyParkFit
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            ParkFit Compatible Only
          </button>
          <button
            type="button"
            onClick={() => setOnlyCovered((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              onlyCovered
                ? 'bg-navy-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            Covered / Stilt
          </button>
          <button
            type="button"
            onClick={() => setOnlyEv((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              onlyEv
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            EV Charging
          </button>
        </div>
      </div>

      {/* Split Map & Listings */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-20">
          <PuneParkingMap
            listings={filteredListings}
            selectedId={selectedListingId}
            currentUserId={currentUser?.uid}
            onSelectListing={(l) => setSelectedListingId(l.id)}
          />
        </div>

        <div className="lg:col-span-6 space-y-4">
          {filteredListings.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="font-display text-base font-bold text-navy-900">
                No spaces match your filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing filters or searching another Pune locality.
              </p>
            </div>
          ) : (
            filteredListings.map((listing) => (
              <ListingCard
                key={listing.id}
                listing={listing}
                vehicle={activeVehicle}
                currentUserId={currentUser?.uid}
                selected={listing.id === selectedListingId}
                onSelect={() => setSelectedListingId(listing.id)}
                actionTo={`/driver/listing/${listing.id}`}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
