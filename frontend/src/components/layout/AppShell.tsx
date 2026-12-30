import { useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Gamepad2,
  Hand,
  Home,
  LayoutDashboard,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandLogo } from '../ui/BrandLogo';

interface AppShellProps {
  children: ReactNode;
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/hand-tracker', label: 'Hand Tracker', icon: Hand },
  { to: '/games', label: 'Games', icon: Gamepad2 },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/instructions', label: 'Instructions', icon: BookOpen },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({ children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentTitle =
    location.pathname.startsWith('/play/')
      ? 'Play Game'
      : navItems.find((item) => location.pathname.startsWith(item.to))?.label ??
        'MovePlay AI';

  return (
    <div className="flex min-h-screen bg-[#070b18]">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#080d1e]/85 px-4 py-6 backdrop-blur-xl lg:flex">
        <Link to="/" className="mb-8 px-2 focus:outline-none">
          <BrandLogo />
        </Link>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1.5">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'border border-purple-400/35 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white shadow-sm shadow-purple-500/15'
                    : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="space-y-3 pt-4">
          <div className="rounded-2xl border border-indigo-400/20 bg-indigo-500/[0.07] p-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-200">
              <ShieldCheck className="h-4 w-4 text-cyan-300" />
              Privacy First
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
              All motion processing will run locally on your device. No video is stored or uploaded.
            </p>
          </div>

          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
          >
            <Home className="h-3.5 w-3.5" />
            Back to Landing Page
          </Link>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="flex h-full w-72 max-w-[82vw] flex-col border-r border-white/10 bg-[#080d1e] px-4 py-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-8 flex items-center justify-between px-2">
              <Link to="/" onClick={() => setMobileOpen(false)}>
                <BrandLogo />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="flex-1 space-y-1.5">
              {navItems.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      isActive
                        ? 'border border-purple-400/35 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white'
                        : 'border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="mt-4 flex items-center gap-2.5 rounded-xl border border-white/10 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              Back to Landing Page
            </Link>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#070b18]/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-200 transition hover:bg-white/10 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <h1 className="font-display text-lg font-semibold text-white">
              {currentTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200 sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              v1.0 · Ready
            </span>
            <Link
              to="/settings"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 transition hover:border-purple-400/40 hover:text-white"
              aria-label="Open Settings"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
