import React, { useState } from 'react';
import { Car, CheckCircle2, Plus, Ruler, Trash2 } from 'lucide-react';
import { VEHICLE_PRESETS } from '../../data/puneSeedData';
import { useParkMitra } from '../../context/ParkMitraContext';
import type { VehicleCategory } from '../../types';

export function VehicleProfilePage() {
  const { currentUser, addVehicle, removeVehicle, setDefaultVehicle } = useParkMitra();

  const [name, setName] = useState('Tata Nexon EV');
  const [brand, setBrand] = useState('Tata');
  const [category, setCategory] = useState<VehicleCategory>('ev');
  const [plateNumber, setPlateNumber] = useState('MH 12 NX 4401');
  const [lengthCm, setLengthCm] = useState(399);
  const [widthCm, setWidthCm] = useState(180);
  const [heightCm, setHeightCm] = useState(162);
  const [turningRadiusM, setTurningRadiusM] = useState(5.1);
  const [fuelType, setFuelType] = useState<'Petrol' | 'Diesel' | 'EV' | 'CNG'>('EV');

  if (!currentUser) return null;

  const applyPreset = (presetName: string) => {
    const p = VEHICLE_PRESETS.find((v) => v.name === presetName);
    if (!p) return;
    setName(p.name);
    setBrand(p.brand);
    setCategory(p.category);
    setLengthCm(p.lengthCm);
    setWidthCm(p.widthCm);
    setHeightCm(p.heightCm);
    setTurningRadiusM(p.turningRadiusM);
    setFuelType(p.fuelType);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !plateNumber.trim()) return;
    addVehicle({
      name: name.trim(),
      brand: brand.trim() || 'Custom',
      category,
      plateNumber: plateNumber.trim().toUpperCase(),
      lengthCm: Number(lengthCm),
      widthCm: Number(widthCm),
      heightCm: Number(heightCm),
      turningRadiusM: Number(turningRadiusM),
      fuelType,
    });
    setPlateNumber('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Vehicle Profile &amp; ParkFit Dimensions
        </h1>
        <p className="text-sm text-slate-600">
          ParkFit AI and LaneIQ use your selected vehicle’s exact dimensions and turning radius.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Saved Vehicles */}
        <div className="lg:col-span-7 space-y-4">
          {currentUser.vehicles.map((v) => {
            const isDefault = v.id === currentUser.defaultVehicleId;
            return (
              <div
                key={v.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  isDefault ? 'border-teal-500 ring-2 ring-teal-500/15' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        isDefault
                          ? 'bg-teal-600 text-white'
                          : 'bg-slate-100 text-navy-900'
                      }`}
                    >
                      <Car className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-base font-bold text-navy-900">
                          {v.name}
                        </h3>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-navy-900">
                          {v.plateNumber}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {v.category.toUpperCase()} • {v.fuelType} • Turning Radius {v.turningRadiusM}m
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {isDefault ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 ring-1 ring-teal-200">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Primary Vehicle
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDefaultVehicle(v.id)}
                        className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-navy-900 hover:border-teal-500 hover:text-teal-700"
                      >
                        Set Primary
                      </button>
                    )}
                    {currentUser.vehicles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVehicle(v.id)}
                        title="Remove vehicle"
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="text-slate-500">Length</span>
                    <p className="font-bold text-navy-900">{v.lengthCm} cm</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Width</span>
                    <p className="font-bold text-navy-900">{v.widthCm} cm</p>
                  </div>
                  <div>
                    <span className="text-slate-500">Height</span>
                    <p className="font-bold text-navy-900">{v.heightCm} cm</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Add Vehicle Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2 font-display text-lg font-bold text-navy-900">
            <Ruler className="h-5 w-5 text-teal-600" />
            Add Vehicle
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">
              Quick Indian Car / Bike Preset
            </label>
            <select
              onChange={(e) => applyPreset(e.target.value)}
              defaultValue="Tata Nexon EV"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
            >
              {VEHICLE_PRESETS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} ({p.lengthCm}×{p.widthCm} cm)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Model Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">License Plate</label>
              <input
                type="text"
                required
                value={plateNumber}
                onChange={(e) => setPlateNumber(e.target.value)}
                placeholder="MH 12 AB 1234"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700">Length (cm)</label>
              <input
                type="number"
                value={lengthCm}
                onChange={(e) => setLengthCm(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700">Width (cm)</label>
              <input
                type="number"
                value={widthCm}
                onChange={(e) => setWidthCm(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700">Height (cm)</label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Fuel Type</label>
              <select
                value={fuelType}
                onChange={(e) =>
                  setFuelType(e.target.value as 'Petrol' | 'Diesel' | 'EV' | 'CNG')
                }
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="EV">EV</option>
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">
                Turning Radius (m)
              </label>
              <input
                type="number"
                step="0.1"
                value={turningRadiusM}
                onChange={(e) => setTurningRadiusM(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            Save to Vehicle Profile
          </button>
        </form>
      </div>
    </div>
  );
}
