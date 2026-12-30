import { LayoutDashboard, ListChecks, LogOut, Radio, Settings } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import type { User } from "../types";
import { ThemeToggle } from "./ThemeToggle";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/issues", label: "Issues", icon: ListChecks, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

export function Layout({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:flex">
      <aside className="flex flex-col border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:min-h-screen md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white dark:bg-emerald-500 dark:text-slate-950">
              <Radio className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                Relay
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                WhatsApp Issue Collector
              </div>
            </div>
          </div>
          <div className="md:hidden">
            <ThemeToggle />
          </div>
        </div>

        <nav className="flex gap-1 p-3 md:flex-1 md:flex-col">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-slate-900 text-white dark:bg-slate-800 dark:text-emerald-400"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="hidden space-y-3 border-t border-slate-100 p-4 dark:border-slate-800 md:block">
          <div>
            <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
              {user.full_name}
            </div>
            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
              {user.email} · {user.role}
            </div>
          </div>
          <div className="flex gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={onLogout}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <main className="mx-auto w-full max-w-7xl flex-1 p-5 md:p-8">
        <Outlet />
      </main>
    </div>
  );
}
