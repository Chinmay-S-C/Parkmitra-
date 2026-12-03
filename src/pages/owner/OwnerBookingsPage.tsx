import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LogIn,
  LogOut,
  XCircle,
} from 'lucide-react';
import { useParkMitra } from '../../context/ParkMitraContext';
import { calculateActualTimeBill } from '../../services/parkLogic';

export function OwnerBookingsPage() {
  const {
    currentUser,
    bookings,
    listings,
    approveBooking,
    rejectBooking,
    checkInBooking,
    checkOutBooking,
  } = useParkMitra();

  const [nowIso, setNowIso] = useState(() => new Date().toISOString());
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowIso(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!currentUser) return null;

  const ownerBookings = bookings.filter((b) => b.ownerId === currentUser.uid);
  const pending = ownerBookings.filter((b) => b.status === 'pending');
  const active = ownerBookings.filter(
    (b) => b.status === 'approved' || b.status === 'checked-in'
  );
  const history = ownerBookings.filter(
    (b) => b.status === 'completed' || b.status === 'rejected' || b.status === 'cancelled'
  );

  const handleOwnerCheckIn = (bookingId: string, expectedOtp: string) => {
    const code = otpInputs[bookingId] ?? expectedOtp;
    const res = checkInBooking(bookingId, code);
    if (!res.ok) {
      setMsg({ type: 'err', text: res.error || 'OTP verification failed.' });
    } else {
      setMsg({
        type: 'ok',
        text: 'Driver checked in! Identical timestamp synced with Driver dashboard.',
      });
    }
  };

  const handleOwnerCheckOut = (bookingId: string) => {
    const res = checkOutBooking(bookingId, 'UPI');
    if (!res.ok) {
      setMsg({ type: 'err', text: res.error || 'Checkout failed.' });
    } else {
      setMsg({
        type: 'ok',
        text: `Checkout completed! ₹${res.data?.ownerPayout} net payout credited to your earnings.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-900">
          Booking Requests &amp; Active Sessions
        </h1>
        <p className="text-sm text-slate-600">
          Approve drivers, verify arrival OTP/QR, and monitor live Actual-Time meters.
        </p>
      </div>

      {msg && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold ring-1 ${
            msg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
              : 'bg-rose-50 text-rose-800 ring-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      {/* Pending Requests */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900">
          Pending Requests ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
            No pending booking requests.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-navy-900">
                      {b.listingTitle}
                    </h3>
                    <p className="text-xs text-slate-600">
                      Driver: {b.driverName} • {b.vehicleName} ({b.vehiclePlate})
                    </p>
                    <p className="text-[11px] font-semibold text-teal-700 mt-1">
                      {b.mode === 'actual' ? 'Actual-Time' : `${b.plannedHours}h Fixed`} • Est.
                      Payout ₹{b.ownerPayout}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    Pending
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => approveBooking(b.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => rejectBooking(b.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Approved & Checked-In Sessions */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
          <Clock className="h-5 w-5 text-teal-600" />
          Approved &amp; Active Sessions ({active.length})
        </h2>
        {active.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
            No active sessions at the moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((b) => {
              const listing = listings.find((l) => l.id === b.listingId);
              const liveBill =
                b.status === 'checked-in' && b.checkInAt && b.mode === 'actual' && listing
                  ? calculateActualTimeBill(b.checkInAt, nowIso, listing.pricing)
                  : null;

              return (
                <div
                  key={b.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          b.status === 'checked-in'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-teal-100 text-teal-800'
                        }`}
                      >
                        {b.status}
                      </span>
                      <h3 className="mt-1 font-display text-base font-bold text-navy-900">
                        {b.driverName} • {b.vehiclePlate}
                      </h3>
                      <p className="text-xs text-slate-500">{b.listingTitle}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase text-slate-500">
                        Net Payout
                      </p>
                      <p className="font-display text-lg font-extrabold text-teal-700">
                        ₹{liveBill ? liveBill.ownerPayout : b.ownerPayout}
                      </p>
                    </div>
                  </div>

                  {b.status === 'approved' ? (
                    <div className="flex items-center gap-2 pt-1">
                      <KeyRound className="h-4 w-4 text-teal-600 shrink-0" />
                      <input
                        type="text"
                        maxLength={4}
                        placeholder={`OTP (${b.otpCode})`}
                        value={otpInputs[b.id] ?? b.otpCode}
                        onChange={(e) =>
                          setOtpInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                        }
                        className="w-28 rounded-xl border border-slate-200 px-2.5 py-1.5 text-center font-mono text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => handleOwnerCheckIn(b.id, b.otpCode)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 py-2 text-xs font-bold text-white hover:bg-teal-700"
                      >
                        <LogIn className="h-3.5 w-3.5" /> Verify OTP &amp; Check In
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {b.checkInAt && (
                        <p className="text-xs font-semibold text-emerald-700">
                          Checked in at {new Date(b.checkInAt).toLocaleString()}
                          {liveBill && ` • ${liveBill.elapsedMinutes} min elapsed`}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOwnerCheckOut(b.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 py-2.5 text-xs font-bold text-white hover:bg-teal-600"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Complete Checkout &amp; Credit Payout
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Owner Booking History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900">
          Owner Booking History ({history.length})
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Driver &amp; Vehicle</th>
                  <th className="px-4 py-3">Space</th>
                  <th className="px-4 py-3">Timestamps</th>
                  <th className="px-4 py-3">Gross / Payout</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.map((b) => (
                  <tr key={b.id}>
                    <td className="px-4 py-3 font-semibold text-navy-900">
                      {b.driverName}
                      <span className="block text-[11px] font-normal text-slate-500">
                        {b.vehicleName} ({b.vehiclePlate})
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{b.listingTitle}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {b.checkInAt ? (
                        <>
                          <span className="block">
                            In: {new Date(b.checkInAt).toLocaleString()}
                          </span>
                          {b.checkOutAt && (
                            <span className="block">
                              Out: {new Date(b.checkOutAt).toLocaleString()}
                            </span>
                          )}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-bold text-teal-700">₹{b.ownerPayout}</span>
                      <span className="block text-[10px] text-slate-400">
                        of ₹{b.finalAmount} gross
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                        {b.status}
                      </span>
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
