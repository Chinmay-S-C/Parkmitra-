import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  MapPin,
  ParkingSquare,
  Plus,
  Ruler,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Upload,
} from 'lucide-react';
import { PUNE_LOCALITIES } from '../../data/puneSeedData';
import { useParkMitra } from '../../context/ParkMitraContext';
import type { SpaceType } from '../../types';

export function OwnerListingsPage() {
  const { currentUser, listings, addListing, updateListing, deleteListing } = useParkMitra();

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [locality, setLocality] = useState('Kasba Peth');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceType>('covered-stilt');
  const [lengthCm, setLengthCm] = useState(470);
  const [widthCm, setWidthCm] = useState(240);
  const [heightCm, setHeightCm] = useState(220);
  const [entranceWidthCm, setEntranceWidthCm] = useState(255);
  const [roadWidthMeters, setRoadWidthMeters] = useState(5.5);
  const [laneTurns, setLaneTurns] = useState(1);
  const [covered, setCovered] = useState(true);
  const [evCharging, setEvCharging] = useState(false);
  const [cctv, setCctv] = useState(true);
  const [securityGuard, setSecurityGuard] = useState(false);
  const [fixedHourlyRate, setFixedHourlyRate] = useState(45);
  const [fixedHalfDayRate, setFixedHalfDayRate] = useState(210);
  const [actualBaseFee, setActualBaseFee] = useState(15);
  const [actualPerMinuteRate, setActualPerMinuteRate] = useState(0.75);
  const [openTime, setOpenTime] = useState('06:30');
  const [closeTime, setCloseTime] = useState('23:00');
  const [slotsTotal, setSlotsTotal] = useState(1);
  const [photos, setPhotos] = useState<string[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  if (!currentUser) return null;

  const myListings = listings.filter((l) => l.ownerId === currentUser.uid);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const locMeta =
      PUNE_LOCALITIES.find((l) => l.name === locality) ?? PUNE_LOCALITIES[0];

    const fallbackSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="480" viewBox="0 0 800 480"><rect width="800" height="480" fill="#0B1F3A"/><rect x="60" y="60" width="680" height="360" rx="24" fill="#132D52" stroke="#2DD4BF" stroke-width="3"/><text x="400" y="220" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" font-weight="bold" fill="#FFFFFF">${title.replace(/&/g, '&amp;')}</text><text x="400" y="270" text-anchor="middle" font-family="Arial,sans-serif" font-size="22" fill="#5EEAD4">${locality}, Pune • ${lengthCm}x${widthCm} cm</text></svg>`
    )}`;

    const res = addListing({
      title: title.trim(),
      locality,
      address: address.trim(),
      lat: locMeta.lat + (Math.random() - 0.5) * 0.008,
      lng: locMeta.lng + (Math.random() - 0.5) * 0.008,
      photos: photos.length > 0 ? photos : [fallbackSvg],
      description:
        description.trim() ||
        `Private ${spaceType} parking bay in ${locality}, Pune. Gate width ${entranceWidthCm} cm.`,
      spaceType,
      dimensions: {
        lengthCm: Number(lengthCm),
        widthCm: Number(widthCm),
        heightCm: Number(heightCm),
      },
      entranceWidthCm: Number(entranceWidthCm),
      roadWidthMeters: Number(roadWidthMeters),
      laneTurns: Number(laneTurns),
      surfaceType: 'Concrete',
      covered,
      evCharging,
      cctv,
      securityGuard,
      availability: {
        isOpen: true,
        openTime,
        closeTime,
        days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        slotsTotal: Number(slotsTotal),
      },
      pricing: {
        fixedHourlyRate: Number(fixedHourlyRate),
        fixedHalfDayRate: Number(fixedHalfDayRate),
        actualBaseFee: Number(actualBaseFee),
        actualPerMinuteRate: Number(actualPerMinuteRate),
        minimumMinutes: 15,
      },
      parkTrust: {
        status: 'pending',
        score: 72,
        documentsSubmitted: ['Listing Dimensions Entered'],
        badges: ['Dimensions Listed'],
      },
    });

    if (res.ok) {
      setShowForm(false);
      setTitle('');
      setAddress('');
      setDescription('');
      setPhotos([]);
      setStatusMsg('New Pune parking listing published to shared marketplace!');
      setTimeout(() => setStatusMsg(''), 4000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            My Parking Spaces
          </h1>
          <p className="text-sm text-slate-600">
            Configure dimensions, entrance width, photos, availability, and Fixed/Actual-Time
            pricing.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" />
          {showForm ? 'Close Form' : 'Add Parking Space'}
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md space-y-5"
        >
          <h2 className="font-display text-lg font-bold text-navy-900">
            List a New Parking Space in Pune
          </h2>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Space Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Shaniwar Peth Gated Stilt"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Pune Locality</label>
              <select
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {PUNE_LOCALITIES.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Space Type</label>
              <select
                value={spaceType}
                onChange={(e) => setSpaceType(e.target.value as SpaceType)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="covered-stilt">Covered Stilt</option>
                <option value="driveway">Private Driveway</option>
                <option value="courtyard">Bungalow Courtyard</option>
                <option value="basement">Society Basement</option>
                <option value="open-lot">Open Lot</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-700">Full Address</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Lane, Landmark, PIN code"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Near metro, shade, easy exit..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Photo Upload */}
          <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-4">
            <label className="flex cursor-pointer flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-navy-900">Upload Parking Photographs</p>
                  <p className="text-[11px] text-slate-500">
                    JPG/PNG photos of bay &amp; entrance gate (auto-attached to listing)
                  </p>
                </div>
              </div>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="text-xs text-slate-600"
              />
            </label>
            {photos.length > 0 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {photos.map((src, i) => (
                  <img
                    key={i}
                    src={src}
                    alt="Uploaded parking"
                    className="h-16 w-24 rounded-xl object-cover border border-slate-200"
                  />
                ))}
              </div>
            )}
          </div>

          {/* Dimensions & LaneIQ Inputs */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-navy-900 mb-2 flex items-center gap-1.5">
              <Ruler className="h-4 w-4 text-teal-600" />
              Dimensions &amp; Entrance Width (ParkFit AI + LaneIQ)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Length (cm)</label>
                <input
                  type="number"
                  value={lengthCm}
                  onChange={(e) => setLengthCm(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Width (cm)</label>
                <input
                  type="number"
                  value={widthCm}
                  onChange={(e) => setWidthCm(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Height (cm)</label>
                <input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Entrance (cm)
                </label>
                <input
                  type="number"
                  value={entranceWidthCm}
                  onChange={(e) => setEntranceWidthCm(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">
                  Road Width (m)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={roadWidthMeters}
                  onChange={(e) => setRoadWidthMeters(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Lane Turns</label>
                <input
                  type="number"
                  min={0}
                  max={5}
                  value={laneTurns}
                  onChange={(e) => setLaneTurns(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Pricing & Availability */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-slate-50 p-4 space-y-3 border border-slate-200/80">
              <p className="text-xs font-extrabold uppercase text-navy-900">
                Fixed-Time &amp; Actual-Time Pricing
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Fixed Hourly (₹)
                  </label>
                  <input
                    type="number"
                    value={fixedHourlyRate}
                    onChange={(e) => setFixedHourlyRate(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    6h Half-Day (₹)
                  </label>
                  <input
                    type="number"
                    value={fixedHalfDayRate}
                    onChange={(e) => setFixedHalfDayRate(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Actual Base Fee (₹)
                  </label>
                  <input
                    type="number"
                    value={actualBaseFee}
                    onChange={(e) => setActualBaseFee(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">
                    Per Minute (₹)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    value={actualPerMinuteRate}
                    onChange={(e) => setActualPerMinuteRate(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 space-y-3 border border-slate-200/80">
              <p className="text-xs font-extrabold uppercase text-navy-900">
                Availability &amp; Amenities
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">Opens</label>
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">Closes</label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600">Slots</label>
                  <input
                    type="number"
                    min={1}
                    value={slotsTotal}
                    onChange={(e) => setSlotsTotal(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-navy-900">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={covered}
                    onChange={(e) => setCovered(e.target.checked)}
                  />
                  Covered
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={evCharging}
                    onChange={(e) => setEvCharging(e.target.checked)}
                  />
                  EV Charging
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={cctv}
                    onChange={(e) => setCctv(e.target.checked)}
                  />
                  CCTV
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={securityGuard}
                    onChange={(e) => setSecurityGuard(e.target.checked)}
                  />
                  Guard
                </label>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-navy-900 py-3.5 text-sm font-extrabold text-white hover:bg-teal-600 transition"
          >
            Publish Parking Listing to ParkMitra AI
          </button>
        </form>
      )}

      {/* Owner's Listings Grid */}
      {myListings.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center">
          <ParkingSquare className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-display text-lg font-bold text-navy-900">
            No spaces listed under your account yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Click “Add Parking Space” above to start earning from unused space.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {myListings.map((l) => (
            <div
              key={l.id}
              className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="relative h-44 bg-navy-900">
                  <img
                    src={l.photos[0]}
                    alt={l.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        l.parkTrust.status === 'verified'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-amber-400 text-navy-950'
                      }`}
                    >
                      <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                      ParkTrust: {l.parkTrust.status.toUpperCase()} ({l.parkTrust.score})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateListing(l.id, {
                        availability: { ...l.availability, isOpen: !l.availability.isOpen },
                      })
                    }
                    className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow ${
                      l.availability.isOpen
                        ? 'bg-teal-500 text-navy-950'
                        : 'bg-slate-700 text-white'
                    }`}
                  >
                    {l.availability.isOpen ? (
                      <>
                        <ToggleRight className="h-4 w-4" /> Open
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="h-4 w-4" /> Paused
                      </>
                    )}
                  </button>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-teal-700 flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {l.locality}
                    </p>
                    <h3 className="font-display text-lg font-bold text-navy-900">{l.title}</h3>
                    <p className="text-xs text-slate-500">{l.address}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-xs">
                    <div>
                      <span className="text-slate-500">Dimensions</span>
                      <p className="font-bold text-navy-900">
                        {l.dimensions.lengthCm}×{l.dimensions.widthCm} cm
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Gate Width</span>
                      <p className="font-bold text-navy-900">{l.entranceWidthCm} cm</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Fixed / Actual</span>
                      <p className="font-bold text-teal-700">
                        ₹{l.pricing.fixedHourlyRate}/h • ₹{l.pricing.actualPerMinuteRate}/m
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 bg-slate-50/70">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Camera className="h-3.5 w-3.5 text-teal-600" />
                  <span>{l.photos.length} photo(s)</span>
                  <span>•</span>
                  <span>
                    {l.availability.openTime}–{l.availability.closeTime}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteListing(l.id)}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
