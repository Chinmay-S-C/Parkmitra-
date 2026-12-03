import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Car,
  CheckCircle2,
  Globe2,
  LogOut,
  RotateCcw,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useParkMitra } from '../context/ParkMitraContext';
import type { SupportedLanguage, UserRole } from '../types';

export function ProfilePage() {
  const {
    currentUser,
    switchRole,
    setLanguage,
    updateProfileInfo,
    logout,
    resetDemoData,
  } = useParkMitra();
  const navigate = useNavigate();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [savedMsg, setSavedMsg] = useState('');

  if (!currentUser) return null;

  const activeRole: UserRole = currentUser.activeRole ?? 'driver';

  const handleRoleSwitch = (nextRole: UserRole) => {
    switchRole(nextRole);
    navigate(nextRole === 'owner' ? '/owner' : '/driver');
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileInfo({ name, phone });
    setSavedMsg('Profile updated across Driver & Owner views.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Unified Account &amp; Role Settings
        </h1>
        <p className="text-sm text-slate-600">
          One ParkMitra AI identity powers both Driver and Parking Owner experiences.
        </p>
      </div>

      {/* Prominent Role Switcher Card */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 p-6 text-white shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Role Switching
            </span>
            <h2 className="mt-2 font-display text-xl font-bold">
              Active Mode: {activeRole === 'driver' ? 'Driver / User' : 'Parking Owner'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              Your selected mode is saved to your profile so returning sessions open directly where
              you left off.
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleRoleSwitch('driver')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                activeRole === 'driver'
                  ? 'bg-teal-500 text-navy-950 shadow-md'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Car className="h-4 w-4" />
              Driver Mode
            </button>
            <button
              type="button"
              onClick={() => handleRoleSwitch('owner')}
              className={`inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition ${
                activeRole === 'owner'
                  ? 'bg-teal-500 text-navy-950 shadow-md'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Building2 className="h-4 w-4" />
              Owner Mode
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Identity Form */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-display text-base font-bold text-navy-900">
              <UserCircle2 className="h-5 w-5 text-teal-600" />
              Identity Details
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              {currentUser.kycVerified ? 'KYC Verified' : 'Standard User'}
            </span>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Email</label>
            <input
              type="email"
              disabled
              value={currentUser.email}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-teal-500 focus:outline-none"
            />
          </div>

          {savedMsg && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-600 transition"
          >
            Save Profile Changes
          </button>
        </form>

        {/* Language & Session Controls */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-navy-900">
              <Globe2 className="h-5 w-5 text-teal-600" />
              Assistant Language Preference
            </div>
            <p className="text-xs text-slate-500">
              Used by the Multilingual Gemini Assistant across your account.
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1">
              {(
                [
                  { code: 'en', label: 'English' },
                  { code: 'hi', label: 'हिंदी' },
                  { code: 'mr', label: 'मराठी' },
                ] as { code: SupportedLanguage; label: string }[]
              ).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setLanguage(item.code)}
                  className={`rounded-xl border py-2.5 text-xs font-bold transition ${
                    currentUser.preferredLanguage === item.code
                      ? 'border-teal-600 bg-teal-50 text-teal-700'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <h3 className="font-display text-base font-bold text-navy-900">Account Actions</h3>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate('/auth');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-navy-900 hover:bg-slate-50"
              >
                <LogOut className="h-4 w-4 text-slate-600" />
                Sign Out
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  navigate('/auth');
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Prototype Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
