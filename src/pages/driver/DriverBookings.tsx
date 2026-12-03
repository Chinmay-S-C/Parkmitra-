import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  History,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Receipt,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QrCodeGraphic } from '../../components/QrCodeGraphic';
import { useParkMitra } from '../../context/ParkMitraContext';
import { calculateActualTimeBill } from '../../services/parkLogic';
import type { PaymentRecord } from '../../types';

export function DriverBookings() {
  const {
    currentUser,
    bookings,
    listings,
    payments,
    checkInBooking,
    checkOutBooking,
    cancelBooking,
  } = useParkMitra();

  const [nowIso, setNowIso] = useState(() => new Date().toISOString());
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['method']>('UPI');
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNowIso(new Date().toISOString()), 1000);
    return () => clearInterval(t);
  }, []);

  if (!currentUser) return null;

  const myBookings = bookings.filter((b) => b.driverId === currentUser.uid);
  const activeOrUpcoming = myBookings.filter(
    (b) => b.status === 'pending' || b.status === 'approved' || b.status === 'checked-in'
  );
  const historyBookings = myBookings.filter(
    (b) => b.status === 'completed' || b.status === 'rejected' || b.status === 'cancelled'
  );

  const handleCheckIn = (bookingId: string, expectedOtp: string) => {
    const entered = otpInputs[bookingId] ?? expectedOtp;
    const res = checkInBooking(bookingId, entered);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Check-in failed.' });
    } else {
      setFeedback({
        type: 'ok',
        text: 'Checked in! Shared check-in timestamp recorded for both Driver & Owner.',
      });
    }
  };

  const handleCheckOut = (bookingId: string) => {
    const res = checkOutBooking(bookingId, paymentMethod);
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Checkout failed.' });
    } else {
      setFeedback({
        type: 'ok',
        text: `Checked out & paid ₹${res.data?.finalAmount} via ${paymentMethod}. Owner earnings updated!`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-900">
            My Bookings &amp; QR/OTP Passes
          </h1>
          <p className="text-sm text-slate-600">
            Verify arrival via QR/OTP, track live Actual-Time billing, and review receipts.
          </p>
        </div>
        <Link
          to="/driver/discover"
          className="inline-flex items-center justify-center rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-700"
        >
          + Book Another Space
        </Link>
      </div>

      {feedback && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-bold ring-1 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
              : 'bg-rose-50 text-rose-800 ring-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Active & Upcoming Sessions */}
      <section className="space-y-4">
        <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
          <Clock className="h-5 w-5 text-teal-600" />
          Active &amp; Upcoming Sessions ({activeOrUpcoming.length})
        </h2>

        {activeOrUpcoming.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="font-display text-base font-bold text-navy-900">
              No active parking sessions
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Search Pune spaces to generate a QR/OTP pass.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
            {activeOrUpcoming.map((b) => {
              const listing = listings.find((l) => l.id === b.listingId);
              const liveActual =
                b.status === 'checked-in' && b.checkInAt && b.mode === 'actual' && listing
                  ? calculateActualTimeBill(b.checkInAt, nowIso, listing.pricing)
                  : null;

              return (
                <div
                  key={b.id}
                  className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4"
                >
                  <div className="flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                    <QrCodeGraphic token={b.qrToken} size={120} />

                    <div className="flex-1 space-y-2 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                            b.status === 'checked-in'
                              ? 'bg-emerald-100 text-emerald-800'
                              : b.status === 'approved'
                                ? 'bg-teal-100 text-teal-800'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.status}
                        </span>
                        {b.isRescue && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                            ParkRescue Priority
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-navy-900">
                          {b.mode === 'actual' ? 'Actual-Time' : `${b.plannedHours}h Fixed`}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-navy-900">
                        {b.listingTitle}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
                        <MapPin className="h-3.5 w-3.5 text-teal-600" />
                        {b.listingLocality} • Owner: {b.ownerName}
                      </p>
                      <p className="text-xs font-semibold text-navy-800">
                        {b.vehicleName} ({b.vehiclePlate})
                      </p>

                      <div className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-3 py-1.5 text-white">
                        <KeyRound className="h-3.5 w-3.5 text-teal-300" />
                        <span className="text-xs">Arrival OTP:</span>
                        <span className="font-mono text-sm font-extrabold tracking-widest text-teal-300">
                          {b.otpCode}
                        </span>
                      </div>

                      {b.checkInAt && (
                        <p className="text-[11px] font-semibold text-emerald-700">
                          Checked in at: {new Date(b.checkInAt).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Live Meter / Action Footer */}
                  <div className="border-t border-slate-100 pt-4 space-y-3">
                    {b.status === 'checked-in' ? (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-teal-50 p-3.5 ring-1 ring-teal-200">
                          <div>
                            <p className="text-[11px] font-bold uppercase text-teal-800">
                              {b.mode === 'actual'
                                ? 'Live Actual-Time Meter'
                                : 'Fixed Pass Active'}
                            </p>
                            <p className="text-xs text-teal-700">
                              {liveActual
                                ? `${liveActual.elapsedMinutes} elapsed min (billable: ${liveActual.billableMinutes} min)`
                                : `Pre-booked ${b.plannedHours}h fixed rate`}
                            </p>
                          </div>
                          <p className="font-display text-2xl font-extrabold text-navy-900">
                            ₹{liveActual ? liveActual.totalAmount : b.estimatedAmount}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-slate-500" />
                            <select
                              value={paymentMethod}
                              onChange={(e) =>
                                setPaymentMethod(e.target.value as PaymentRecord['method'])
                              }
                              className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-navy-900"
                            >
                              <option value="UPI">UPI Instant</option>
                              <option value="Card">Debit / Credit Card</option>
                              <option value="ParkMitra Wallet">ParkMitra Wallet</option>
                            </select>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCheckOut(b.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-teal-600 transition"
                          >
                            <LogOut className="h-4 w-4" />
                            Check Out &amp; Pay Now
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={4}
                            placeholder={`OTP (${b.otpCode})`}
                            value={otpInputs[b.id] ?? b.otpCode}
                            onChange={(e) =>
                              setOtpInputs((prev) => ({ ...prev, [b.id]: e.target.value }))
                            }
                            className="w-28 rounded-xl border border-slate-200 px-2.5 py-2 text-center font-mono text-xs font-bold"
                          />
                          <button
                            type="button"
                            onClick={() => handleCheckIn(b.id, b.otpCode)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
                          >
                            <LogIn className="h-4 w-4" />
                            Check In Now
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => cancelBooking(b.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Booking History & Payment Receipts */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-navy-900 flex items-center gap-2">
          <History className="h-5 w-5 text-navy-900" />
          Booking History &amp; Receipts ({historyBookings.length})
        </h2>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Space &amp; Locality</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Timestamps</th>
                  <th className="px-4 py-3">Mode</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {historyBookings.map((b) => {
                  const pmt = payments.find((p) => p.bookingId === b.id);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-navy-900">{b.listingTitle}</p>
                        <p className="text-slate-500">{b.listingLocality}</p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-700">
                        {b.vehicleName}
                        <span className="block text-[11px] text-slate-400">{b.vehiclePlate}</span>
                      </td>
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
                          <span>Scheduled: {new Date(b.scheduledStart).toLocaleDateString()}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold uppercase text-slate-600">
                        {b.mode}
                      </td>
                      <td className="px-4 py-3 font-bold text-navy-900">
                        ₹{b.finalAmount}
                        {pmt && (
                          <span className="block text-[10px] font-semibold text-teal-700 inline-flex items-center gap-1">
                            <Receipt className="h-3 w-3" /> {pmt.method}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                            b.status === 'completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {b.status === 'completed' && <CheckCircle2 className="h-3 w-3" />}
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
