import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  Car,
  CheckCircle2,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useParkMitra } from '../context/ParkMitraContext';
import { isFirebaseConfigured } from '../services/firebase';

export function AuthPage() {
  const {
    currentUser,
    users,
    loginWithEmail,
    loginWithPhoneOtp,
    loginWithGoogle,
    loginDemoUser,
    registerAccount,
  } = useParkMitra();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('aarav.kulkarni@parkmitra.in');
  const [password, setPassword] = useState('parkmitra123');
  const [phone, setPhone] = useState('+91 98230 45120');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('1234');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Returning user redirect to last selected mode (or role picker if unset)
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.activeRole === 'owner') {
      navigate('/owner', { replace: true });
    } else if (currentUser.activeRole === 'driver') {
      navigate('/driver', { replace: true });
    } else {
      navigate('/select-role', { replace: true });
    }
  }, [currentUser, navigate]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        mode === 'login'
          ? await loginWithEmail(email, password)
          : await registerAccount({ name, email, phone, password, provider: 'email' });
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!otpSent) {
      if (phone.replace(/\D/g, '').length < 10) {
        setError('Enter a valid 10-digit Indian mobile number.');
        return;
      }
      setOtpSent(true);
      return;
    }
    setBusy(true);
    try {
      const res = await loginWithPhoneOtp(phone, otp, name);
      if (!res.ok) setError(res.error || 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await loginWithGoogle();
      if (!res.ok) setError(res.error || 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-teal-900 flex flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12 items-center">
        {/* Left Startup Value Prop */}
        <div className="lg:col-span-6 text-white space-y-6">
          <BrandLogo dark />
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Unified P2P Smart Parking • Pune
            </span>
            <h1 className="mt-4 font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Smart Parking. Flexible Payments.{' '}
              <span className="text-teal-400">Better Mobility.</span>
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              One unified account for everything — discover AI-matched private driveways in
              Kasba Peth &amp; FC Road as a <strong className="text-white">Driver</strong>, or
              monetize your idle space as a <strong className="text-white">Parking Owner</strong>.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center gap-2 text-teal-300 font-bold text-sm">
                <Car className="h-4 w-4" /> Driver Mode
              </div>
              <p className="mt-1 text-xs text-slate-300">
                ParkFit AI fit checks, LaneIQ narrow-lane guidance, QR/OTP entry &amp; Actual-Time
                billing.
              </p>
            </div>
            <div className="rounded-2xl bg-white/8 p-4 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center gap-2 text-teal-300 font-bold text-sm">
                <Building2 className="h-4 w-4" /> Parking Owner Mode
              </div>
              <p className="mt-1 text-xs text-slate-300">
                List bays in 60 seconds, ParkTrust verification, ParkPulse AI pricing &amp; instant
                earnings.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-teal-400" />
              Single Identity &amp; Wallet
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              {isFirebaseConfigured ? 'Firebase Cloud Sync Active' : 'Unified Local Persistence Mode'}
            </span>
          </div>
        </div>

        {/* Right Unified Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200">
            <div className="flex rounded-2xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'login'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 rounded-xl py-2 text-sm font-bold transition ${
                  mode === 'register'
                    ? 'bg-navy-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('email');
                  setError('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                  authMethod === 'email'
                    ? 'border-teal-600 bg-teal-50 text-teal-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Mail className="h-3.5 w-3.5" /> Email
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMethod('phone');
                  setError('');
                }}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold transition ${
                  authMethod === 'phone'
                    ? 'border-teal-600 bg-teal-50 text-teal-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Phone className="h-3.5 w-3.5" /> Phone OTP
              </button>
            </div>

            {error && (
              <div className="mt-4 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                {error}
              </div>
            )}

            {authMethod === 'email' ? (
              <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3.5">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Vikramaditya Patil"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98230 00000"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 disabled:opacity-60"
                >
                  {mode === 'login' ? 'Sign In to ParkMitra AI' : 'Create Unified Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handlePhoneSubmit} className="mt-4 space-y-3.5">
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">Full Name</label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ananya Kulkarni"
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98230 45120"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none"
                  />
                </div>
                {otpSent && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700">
                      Enter 4-Digit OTP <span className="text-teal-600">(Demo: 1234)</span>
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-widest focus:border-teal-500 focus:outline-none"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-teal-700"
                >
                  {otpSent ? 'Verify OTP & Continue' : 'Send OTP'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-semibold uppercase text-slate-400">or</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-navy-900 shadow-sm transition hover:bg-slate-50"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-xs font-extrabold text-teal-700">
                G
              </span>
              Continue with Google
            </button>

            {/* Instant Hackathon Demo Accounts */}
            <div className="mt-5 rounded-2xl bg-slate-50 p-3.5 border border-slate-200/80">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1-Click Unified Demo Accounts
              </p>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {users.slice(0, 2).map((u) => (
                  <button
                    key={u.uid}
                    type="button"
                    onClick={() => loginDemoUser(u.uid)}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-teal-500 hover:shadow-sm"
                  >
                    <p className="text-xs font-bold text-navy-900">{u.name}</p>
                    <p className="text-[11px] text-slate-500">
                      Last mode:{' '}
                      <span className="font-semibold text-teal-700 uppercase">
                        {u.activeRole ?? 'Unset'}
                      </span>
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
