import { ArrowUpRight, IndianRupee, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { StatCard } from '../../components/StatCard';
import { useParkMitra } from '../../context/ParkMitraContext';

export function OwnerEarningsPage() {
  const { currentUser, listings, payments } = useParkMitra();
  if (!currentUser) return null;

  const myPayments = payments.filter((p) => p.ownerId === currentUser.uid);
  const myListings = listings.filter((l) => l.ownerId === currentUser.uid);

  const grossTotal = myPayments.reduce((s, p) => s + p.amount, 0);
  const feeTotal = myPayments.reduce((s, p) => s + p.platformFee, 0);
  const netTotal = myPayments.reduce((s, p) => s + p.ownerNetAmount, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Owner Earnings &amp; Payout Ledger
        </h1>
        <p className="text-sm text-slate-600">
          Every completed driver checkout automatically updates your settled owner payouts.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Net Owner Payout"
          value={`₹${netTotal}`}
          sublabel="90% host share credited"
          icon={Wallet}
          tone="emerald"
        />
        <StatCard
          label="Gross Booking Volume"
          value={`₹${grossTotal}`}
          sublabel={`${myPayments.length} completed transactions`}
          icon={IndianRupee}
          tone="teal"
        />
        <StatCard
          label="Platform Service Fee"
          value={`₹${feeTotal}`}
          sublabel="10% AI, maps & escrow fee"
          icon={TrendingUp}
          tone="navy"
        />
      </div>

      {/* Per-Listing Breakdown */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-navy-900">
          Revenue by Parking Space
        </h2>
        {myListings.length === 0 ? (
          <p className="text-xs text-slate-500">No spaces owned yet.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {myListings.map((l) => {
              const lPayments = myPayments.filter((p) => p.listingId === l.id);
              const lNet = lPayments.reduce((s, p) => s + p.ownerNetAmount, 0);
              return (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div>
                    <p className="font-display text-sm font-bold text-navy-900">{l.title}</p>
                    <p className="text-xs text-slate-500">
                      {l.locality} • {lPayments.length} settled bookings
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-lg font-extrabold text-teal-700">₹{lNet}</p>
                    <p className="text-[11px] text-slate-500">Net earned</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Itemized Transaction Ledger */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
          <Receipt className="h-5 w-5 text-teal-600" />
          Settled Payout Transactions
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Description</th>
                  <th className="px-4 py-3">Driver</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Gross</th>
                  <th className="px-4 py-3">Net Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(p.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy-900">{p.description}</td>
                    <td className="px-4 py-3 text-slate-700">{p.driverName}</td>
                    <td className="px-4 py-3 font-semibold text-slate-600">{p.method}</td>
                    <td className="px-4 py-3 text-slate-600">₹{p.amount}</td>
                    <td className="px-4 py-3 font-extrabold text-emerald-700 inline-flex items-center gap-1">
                      ₹{p.ownerNetAmount}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
