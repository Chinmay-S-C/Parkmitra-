import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: LucideIcon;
  tone?: 'teal' | 'navy' | 'amber' | 'emerald';
}

const TONE_CLASSES: Record<NonNullable<StatCardProps['tone']>, string> = {
  teal: 'bg-teal-50 text-teal-700 ring-teal-200',
  navy: 'bg-slate-100 text-navy-900 ring-slate-200',
  amber: 'bg-amber-50 text-amber-700 ring-amber-200',
  emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'teal',
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-teal-300/80 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-navy-900">{value}</p>
          {sublabel && <p className="mt-1 text-xs text-slate-500">{sublabel}</p>}
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${TONE_CLASSES[tone]}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
