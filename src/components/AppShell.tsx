import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  Bell,
  Bot,
  Building2,
  CalendarCheck,
  Car,
  Compass,
  LayoutDashboard,
  LogOut,
  MapPin,
  ParkingSquare,
  ShieldAlert,
  ShieldCheck,
  UserCircle2,
  Wallet,
} from 'lucide-react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useParkMitra } from '../context/ParkMitraContext';
import type { UserRole } from '../types';
import { BrandLogo } from './BrandLogo';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const DRIVER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/driver', icon: LayoutDashboard },
  { label: 'Find Parking', to: '/driver/discover', icon: Compass },
  { label: 'My Bookings', to: '/driver/bookings', icon: CalendarCheck },
  { label: 'Vehicles', to: '/driver/vehicles', icon: Car },
  { label: 'ParkRescue', to: '/driver/rescue', icon: AlertTriangle },
  { label: 'Gemini AI', to: '/driver/assistant', icon: Bot },
  { label: 'Profile & Role', to: '/profile', icon: UserCircle2 },
];

const OWNER_NAV: NavItem[] = [
  { label: 'Owner Home', to: '/owner', icon: LayoutDashboard },
  { label: 'My Spaces', to: '/owner/listings', icon: ParkingSquare },
  { label: 'Bookings', to: '/owner/bookings', icon: CalendarCheck },
  { label: 'Earnings', to: '/owner/earnings', icon: Wallet },
  { label: 'ParkTrust', to: '/owner/trust', icon: ShieldCheck },
  { label: 'ParkPulse AI', to: '/owner/analytics', icon: Activity },
  { label: 'Profile & Role', to: '/profile', icon: UserCircle2 },
];

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useParkMitra();
  const location = useLocation();
  if (!currentUser) {
    return <Navigate to="/auth" state={{ from: location.pathname }} replace />;
  }
  return <>{children}</>;
}

export function RequireRole({
  requiredRole,
  children,
}: {
  requiredRole: UserRole;
  children: React.ReactNode;
}) {
  const { currentUser, switchRole } = useParkMitra();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }
  if (!currentUser.activeRole) {
    return <Navigate to="/select-role" replace />;
  }

  if (currentUser.activeRole !== requiredRole) {
    // Protect owner-only or driver-only routes cleanly with explicit permission guard
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm my-10">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="mt-4 font-display text-xl font-bold text-navy-900">
          {requiredRole === 'owner'
            ? 'Parking Owner Mode Required'
            : 'Driver / User Mode Required'}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          You are currently active in{' '}
          <span className="font-semibold text-navy-900">
            {currentUser.activeRole === 'driver' ? 'Driver / User' : 'Parking Owner'}
          </span>{' '}
          mode. Role-based permissions protect{' '}
          {requiredRole === 'owner'
            ? 'owner listing, payout, and booking management'
            : 'driver discovery and vehicle booking'}{' '}
          controls.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              switchRole(requiredRole);
              navigate(requiredRole === 'owner' ? '/owner' : '/driver');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700"
          >
            <ArrowLeftRight className="h-4 w-4" />
            Switch to {requiredRole === 'owner' ? 'Parking Owner' : 'Driver'} Mode
          </button>
          <button
            type="button"
            onClick={() =>
              navigate(currentUser.activeRole === 'owner' ? '/owner' : '/driver')
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Active Dashboard
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function AppShell() {
  const {
    currentUser,
    switchRole,
    logout,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
  } = useParkMitra();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);

  if (!currentUser) {
    return <Navigate to="/auth" replace />;
  }

  const activeRole: UserRole = currentUser.activeRole ?? 'driver';
  const navItems = activeRole === 'owner' ? OWNER_NAV : DRIVER_NAV;

  const handleQuickRoleSwitch = (nextRole: UserRole) => {
    if (nextRole === activeRole) return;
    switchRole(nextRole);
    navigate(nextRole === 'owner' ? '/owner' : '/driver');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-navy-900 text-white border-r border-navy-800">
        <div className="flex h-18 items-center px-5 border-b border-navy-800">
          <Link to={activeRole === 'owner' ? '/owner' : '/driver'}>
            <BrandLogo dark />
          </Link>
        </div>

        {/* Intuitive Role Switcher inside Unified Navigation */}
        <div className="px-4 pt-4">
          <div className="rounded-2xl bg-navy-950/70 p-2 ring-1 ring-white/10">
            <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Mode (Same Account)
            </p>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handleQuickRoleSwitch('driver')}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  activeRole === 'driver'
                    ? 'bg-teal-500 text-navy-950 shadow'
                    : 'text-slate-300 hover:bg-navy-800'
                }`}
              >
                <Car className="h-3.5 w-3.5" />
                Driver
              </button>
              <button
                type="button"
                onClick={() => handleQuickRoleSwitch('owner')}
                className={`flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                  activeRole === 'owner'
                    ? 'bg-teal-500 text-navy-950 shadow'
                    : 'text-slate-300 hover:bg-navy-800'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Owner
              </button>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/driver' || item.to === '/owner'
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white'
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-navy-800 p-4">
          <div className="flex items-center justify-between gap-2">
            <Link to="/profile" className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-500/20 text-sm font-bold text-teal-300 ring-1 ring-teal-400/30">
                {currentUser.name
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{currentUser.name}</p>
                <p className="truncate text-[11px] text-slate-400">{currentUser.email}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="rounded-lg p-2 text-slate-400 hover:bg-navy-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-68 min-w-0 pb-20 lg:pb-6">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <div className="hidden sm:flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-navy-900">
              <MapPin className="h-3.5 w-3.5 text-teal-600" />
              <span>Pune, Maharashtra</span>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                activeRole === 'owner'
                  ? 'bg-navy-900 text-teal-300'
                  : 'bg-teal-50 text-teal-700 ring-1 ring-teal-200'
              }`}
            >
              {activeRole === 'owner' ? (
                <>
                  <Building2 className="h-3.5 w-3.5" /> Parking Owner Mode
                </>
              ) : (
                <>
                  <Car className="h-3.5 w-3.5" /> Driver / User Mode
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Mobile Quick Switch Pill */}
            <button
              type="button"
              onClick={() =>
                handleQuickRoleSwitch(activeRole === 'driver' ? 'owner' : 'driver')
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-navy-900 shadow-sm hover:border-teal-400 hover:text-teal-700 lg:hidden"
            >
              <ArrowLeftRight className="h-3.5 w-3.5 text-teal-600" />
              {activeRole === 'driver' ? 'Owner' : 'Driver'}
            </button>

            {/* Shared Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:border-teal-400 hover:text-teal-700"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadNotificationCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-teal-600 px-1 text-[10px] font-bold text-white">
                    {unreadNotificationCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="text-sm font-bold text-navy-900">
                      Unified Notifications
                    </span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-xs font-semibold text-teal-600 hover:text-teal-700"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => markNotificationRead(n.id)}
                          className={`w-full rounded-xl p-2.5 text-left transition ${
                            n.read
                              ? 'bg-slate-50 text-slate-600'
                              : 'bg-teal-50/70 text-navy-900 ring-1 ring-teal-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{n.title}</span>
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                              {n.targetRole}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs leading-snug">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/profile"
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:border-teal-400"
            >
              <UserCircle2 className="h-4 w-4 text-teal-600" />
              Settings
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white px-1 py-1.5 lg:hidden shadow-lg">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/driver' || item.to === '/owner'
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold ${
                active ? 'text-teal-700' : 'text-slate-500'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-teal-600' : 'text-slate-400'}`} />
              <span className="truncate max-w-14">{item.label.split(' ')[0]}</span>
            </Link>
          );
        })}
        <Link
          to="/profile"
          className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-semibold ${
            location.pathname === '/profile' ? 'text-teal-700' : 'text-slate-500'
          }`}
        >
          <UserCircle2 className="h-5 w-5" />
          <span>Profile</span>
        </Link>
      </nav>
    </div>
  );
}
