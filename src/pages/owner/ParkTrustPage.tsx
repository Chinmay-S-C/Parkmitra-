import { useState } from 'react';
import { CheckCircle2, FileCheck2, ShieldCheck, Sparkles } from 'lucide-react';
import { useParkMitra } from '../../context/ParkMitraContext';

const TRUST_DOC_OPTIONS = [
  'Owner Aadhaar / PAN eKYC',
  'Pune Property Tax / Society NOC',
  'Measuring Tape Gate & Bay Photo',
  'Live CCTV Camera Feed Proof',
];

export function ParkTrustPage() {
  const { currentUser, listings, submitParkTrustVerification } = useParkMitra();
  const [selectedDocs, setSelectedDocs] = useState<Record<string, string[]>>({});
  const [notice, setNotice] = useState('');

  if (!currentUser) return null;

  const myListings = listings.filter((l) => l.ownerId === currentUser.uid);

  const toggleDoc = (listingId: string, docName: string) => {
    setSelectedDocs((prev) => {
      const current = prev[listingId] ?? [
        'Owner Aadhaar / PAN eKYC',
        'Measuring Tape Gate & Bay Photo',
      ];
      const exists = current.includes(docName);
      return {
        ...prev,
        [listingId]: exists ? current.filter((d) => d !== docName) : [...current, docName],
      };
    });
  };

  const handleVerify = (listingId: string) => {
    const docs = selectedDocs[listingId] ?? [
      'Owner Aadhaar / PAN eKYC',
      'Pune Property Tax / Society NOC',
      'Measuring Tape Gate & Bay Photo',
    ];
    const res = submitParkTrustVerification(listingId, docs);
    if (res.ok) {
      setNotice('ParkTrust Verification completed! Trust badges are now live for Drivers.');
      setTimeout(() => setNotice(''), 4000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-navy-900 p-6 sm:p-8 text-white shadow-lg">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/20 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
          <ShieldCheck className="h-4 w-4" />
          ParkTrust Verification Engine
        </span>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold">
          Build Driver Confidence with Verified Trust Scores
        </h1>
        <p className="mt-1.5 text-sm text-slate-300 max-w-2xl">
          Verified Pune listings rank higher in Driver discovery and earn up to 2.3x more monthly
          bookings.
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          {notice}
        </div>
      )}

      {myListings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Add a parking space first to complete ParkTrust verification.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {myListings.map((l) => {
            const activeDocs = selectedDocs[l.id] ?? [
              'Owner Aadhaar / PAN eKYC',
              'Measuring Tape Gate & Bay Photo',
              ...(l.parkTrust.documentsSubmitted.length > 0
                ? ['Pune Property Tax / Society NOC']
                : []),
            ];

            return (
              <div
                key={l.id}
                className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-bold text-navy-900">{l.title}</h2>
                    <p className="text-xs text-slate-500">{l.locality}</p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                        l.parkTrust.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      {l.parkTrust.score}/100 • {l.parkTrust.status.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Verification Checklist
                  </p>
                  {TRUST_DOC_OPTIONS.map((doc) => {
                    const checked = activeDocs.includes(doc);
                    return (
                      <label
                        key={doc}
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-navy-900 cursor-pointer hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2">
                          <FileCheck2
                            className={`h-4 w-4 ${checked ? 'text-teal-600' : 'text-slate-400'}`}
                          />
                          {doc}
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleDoc(l.id, doc)}
                        />
                      </label>
                    );
                  })}
                </div>

                {l.parkTrust.badges.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {l.parkTrust.badges.map((badge) => (
                      <span
                        key={badge}
                        className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-800 ring-1 ring-teal-200"
                      >
                        {badge}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleVerify(l.id)}
                  className="w-full rounded-xl bg-teal-600 py-3 text-xs font-extrabold text-white hover:bg-teal-700 transition"
                >
                  {l.parkTrust.status === 'verified'
                    ? 'Re-run ParkTrust Audit'
                    : 'Submit & Verify with ParkTrust AI'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
