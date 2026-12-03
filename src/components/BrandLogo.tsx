import { ShieldCheck } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
  dark?: boolean;
}

export function BrandLogo({ compact = false, dark = false }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white shadow-md shadow-teal-900/20">
        <span className="font-display text-xl font-extrabold tracking-tight">P</span>
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-navy-900 text-teal-400 ring-2 ring-white">
          <ShieldCheck className="h-2.5 w-2.5" />
        </span>
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-display text-lg font-extrabold tracking-tight ${
                dark ? 'text-white' : 'text-navy-900'
              }`}
            >
              ParkMitra
            </span>
            <span className="rounded-md bg-teal-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-teal-500 ring-1 ring-teal-500/30">
              AI
            </span>
          </div>
          <p
            className={`text-[11px] font-medium ${
              dark ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Smart Parking • Pune
          </p>
        </div>
      )}
    </div>
  );
}
