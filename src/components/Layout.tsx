import {
  LayoutDashboard,
  ListChecks,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import type { User } from "../types";
import { RelayLogo } from "./RelayLogo";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/issues", label: "Issues", icon: ListChecks, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

const COLLAPSED_KEY = "relay_sidebar_collapsed";

const ICON_BUTTON =
  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white";

function navItemClass(isActive: boolean) {
  return isActive
    ? "bg-slate-100 text-slate-900 dark:bg-emerald-500/10 dark:text-emerald-300"
    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100";
}

function initials(user: User) {
  const name = user.full_name.trim();
  if (name) {
    const words = name.split(/\s+/);
    return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
  }
  return user.email.slice(0, 2).toUpperCase();
}

export function Layout({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === "true");

  useEffect(() => {
    localStorage.setItem(COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

  const displayName = user.full_name.trim() || user.email;
  const avatar = (
    <div
      title={collapsed ? `${displayName} · ${user.role}` : undefined}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[11px] font-semibold text-white ring-2 ring-white dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-slate-900"
    >
      {initials(user)}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:flex">
      {/* Mobile header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <RelayLogo size="sm" />
            <span className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Relay
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className={ICON_BUTTON}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        <nav className="scrollbar-thin flex gap-1 overflow-x-auto px-3 pb-2.5">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${navItemClass(isActive)}`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      {/* Desktop sidebar: pinned full height, scrolls internally */}
      <aside
        className={`hidden overflow-x-hidden border-r border-slate-200 bg-white transition-[width] duration-200 ease-in-out dark:border-slate-800 dark:bg-slate-900 md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col ${
          collapsed ? "md:w-[72px]" : "md:w-64"
        }`}
      >
        <div
          className={`flex shrink-0 border-b border-slate-100 dark:border-slate-800 ${
            collapsed
              ? "flex-col items-center gap-2 px-2 py-4"
              : "h-16 items-center justify-between gap-2 px-4"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <RelayLogo />
            {!collapsed && (
              <div className="min-w-0 whitespace-nowrap">
                <div className="text-sm font-semibold leading-tight tracking-tight text-slate-900 dark:text-white">
                  Relay
                </div>
                <div className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">
                  Issue Collector
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={ICON_BUTTON}
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="scrollbar-thin flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={({ isActive }) =>
                `relative flex h-9 items-center gap-2.5 whitespace-nowrap rounded-lg text-sm font-medium transition-colors ${
                  collapsed ? "justify-center" : "px-3"
                } ${navItemClass(isActive)}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-slate-900 dark:bg-emerald-400"
                    />
                  )}
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-100 p-3 dark:border-slate-800">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              {avatar}
              <ThemeToggle compact />
              <button
                type="button"
                onClick={onLogout}
                aria-label="Sign out"
                title="Sign out"
                className={ICON_BUTTON}
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 px-1">
                {avatar}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {displayName}
                  </div>
                  {user.full_name.trim() && (
                    <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.email}
                    </div>
                  )}
                </div>
                <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {user.role}
                </span>
              </div>
              <div className="flex gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      <main className="mx-auto w-full min-w-0 max-w-7xl flex-1 p-5 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
