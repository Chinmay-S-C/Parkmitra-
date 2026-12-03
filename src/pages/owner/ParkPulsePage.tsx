import { useMemo, useState } from 'react';
import { Activity, CheckCircle2, Flame, Sparkles, TrendingUp } from 'lucide-react';
import { useParkMitra } from '../../context/ParkMitraContext';
import { computeParkPulseAnalytics } from '../../services/parkLogic';

export function ParkPulsePage() {
  const { currentUser, listings, bookings, updateListing } = useParkMitra();
  const [appliedMsg, setAppliedMsg] = useState('');

  const metrics = useMemo(
    () => computeParkPulseAnalytics(listings, bookings),
    [listings, bookings]
  );

  if (!currentUser) return null;

  const myListings = listings.filter((l) => l.ownerId === currentUser.uid);

  const applySuggestedRate = (listingId: string, suggestedHourly: number) => {
    const res = updateListing(listingId, {
      pricing: {
        ...(listings.find((l) => l.id === listingId)!.pricing),
        fixedHourlyRate: suggestedHourly,
        fixedHalfDayRate: Math.round(suggestedHourly * 4.6),
      },
    });
    if (res.ok) {
      setAppliedMsg(`Updated hourly rate to ₹${suggestedHourly}/hr via ParkPulse AI!`);
      setTimeout(() => setAppliedMsg(''), 3500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-teal-800 p-6 sm:p-8 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/20 px-3 py-1 text-xs font-bold text-teal-200 ring-1 ring-teal-300/30">
          <Activity className="h-4 w-4" />
          ParkPulse Demand Analytics • Pune Live
        </span>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
          Neighborhood Demand Heat &amp; Smart Dynamic Pricing
        </h1>
        <p className="mt-1.5 text-sm text-slate-200 max-w-2xl">
          Real-time Pune locality demand derived from shared marketplace bookings and supply
          density.
        </p>
      </div>

      {appliedMsg && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {appliedMsg}
        </div>
      )}

      {/* Owner Smart Pricing Recommendations */}
      {myListings.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-teal-600" />
            AI Pricing Recommendations for Your Spaces
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {myListings.map((l) => {
              const locMetric = metrics.find((m) => m.locality === l.locality);
              const suggested = locMetric?.suggestedHourlyRate ?? l.pricing.fixedHourlyRate;
              const diff = suggested - l.pricing.fixedHourlyRate;

              return (
                <div
                  key={l.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-navy-900">{l.title}</p>
                    <p className="text-xs text-slate-500">
                      {l.locality} • Current: ₹{l.pricing.fixedHourlyRate}/hr
                    </p>
                    <p className="mt-1 text-xs font-bold text-teal-700">
                      ParkPulse Suggested: ₹{suggested}/hr{' '}
                      {diff > 0 ? `(+₹${diff} peak uplift)` : diff === 0 ? '(Optimal)' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={diff === 0}
                    onClick={() => applySuggestedRate(l.id, suggested)}
                    className="shrink-0 rounded-xl bg-navy-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-600 disabled:opacity-40 transition"
                  >
                    {diff === 0 ? 'Optimal' : 'Apply AI Rate'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Pune Locality Heatmap Grid */}
      <section className="grid gap-4 md:grid-cols-2">
        {metrics.map((m) => (
          <div
            key={m.locality}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-navy-900">{m.locality}</h3>
                <p className="text-xs text-slate-500">Peak: {m.peakHours}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                  m.demandScore >= 80
                    ? 'bg-rose-100 text-rose-800'
                    : m.demandScore >= 65
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-teal-50 text-teal-800'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                Demand {m.demandScore}/100
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  m.demandScore >= 80
                    ? 'bg-rose-500'
                    : m.demandScore >= 65
                      ? 'bg-amber-500'
                      : 'bg-teal-500'
                }`}
                style={{ width: `${m.demandScore}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <div>
                <span className="text-slate-500">Supply</span>
                <p className="font-bold text-navy-900">{m.activeListings} spaces</p>
              </div>
              <div>
                <span className="text-slate-500">Utilization</span>
                <p className="font-bold text-navy-900">{m.utilizationPct}%</p>
              </div>
              <div>
                <span className="text-slate-500">Avg / AI Rate</span>
                <p className="font-bold text-teal-700 inline-flex items-center gap-1">
                  ₹{m.avgHourlyRate} → ₹{m.suggestedHourlyRate}
                  <TrendingUp className="h-3 w-3" />
                </p>
              </div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
