import { ArrowRight, Building2, Car, CheckCircle2 } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useParkMitra } from '../context/ParkMitraContext';
import type { UserRole } from '../types';

export function SelectRolePage() {
  const { currentUser, setRole } = useParkMitra();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  const chooseRole = (role: UserRole) => {
    setRole(role);
    navigate(role === 'owner' ? '/owner' : '/driver', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="mt-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700 ring-1 ring-teal-200">
            Welcome, {currentUser.name}
          </span>
          <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold text-navy-900">
            Choose Your Active Mode
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-xl mx-auto">
            Your ParkMitra AI account works for both roles. Your choice is saved to your profile
            and you can switch anytime in one tap.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => chooseRole('driver')}
            className="group flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-teal-500 hover:shadow-xl"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-200 group-hover:bg-teal-600 group-hover:text-white transition">
                <Car className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-navy-900">
                Driver / User Mode
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Find verified private parking across Pune, check vehicle fit with ParkFit AI, and
                pay only for actual parked minutes.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  Interactive Pune Map + LaneIQ Road Guidance
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  QR / OTP Check-in &amp; Actual-Time Billing
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  ParkRescue &amp; Multilingual Gemini Assistant
                </li>
              </ul>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-teal-700 group-hover:translate-x-1 transition">
              Enter Driver Mode <ArrowRight className="h-4 w-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => chooseRole('owner')}
            className="group flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-navy-900 hover:shadow-xl"
          >
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-teal-300 transition group-hover:bg-teal-600 group-hover:text-white">
                <Building2 className="h-6 w-6" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-navy-900">
                Parking Owner Mode
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Monetize your driveway, stilt, or courtyard in Pune with smart pricing, live
                session tracking, and ParkTrust verification.
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-600">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-navy-900 shrink-0" />
                  Upload Space Photos &amp; Entrance Dimensions
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-navy-900 shrink-0" />
                  Approve Bookings &amp; Verify QR/OTP Check-ins
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-navy-900 shrink-0" />
                  ParkPulse Demand Analytics &amp; Payout Ledger
                </li>
              </ul>
            </div>
            <div className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-navy-900 group-hover:translate-x-1 transition">
              Enter Owner Mode <ArrowRight className="h-4 w-4" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
