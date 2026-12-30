import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, formatDateTime } from "../api";
import { ConnectionStatusBadge, IssueStatusBadge } from "../components/StatusBadge";
import type { DashboardSummary } from "../types";

export function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setData(await api.dashboard());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading dashboard...
      </div>
    );
  }
  if (error && !data) {
    return (
      <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const stats = [
    { label: "Total issues", value: data.total_issues },
    { label: "Open issues", value: data.open_issues },
    { label: "In progress", value: data.in_progress_issues },
    { label: "Monitored groups", value: data.monitored_groups_count },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Dashboard</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Live overview of WhatsApp issue collection across monitored groups.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <ConnectionStatusBadge status={data.connection_status} />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Worker: {data.worker_online ? "Online" : "Offline"}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{s.label}</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Recently created issues
            </h2>
            <Link
              to="/issues"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              View all →
            </Link>
          </div>
          {data.recent_issues.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No issues collected yet. Configure monitored groups and the issue tag in Settings.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recent_issues.map((issue) => (
                <Link
                  key={issue.id}
                  to={`/issues/${issue.id}`}
                  className="-mx-2 flex items-center justify-between gap-4 rounded-lg px-2 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      #{issue.id} {issue.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {issue.group_name} ·{" "}
                      {issue.created_by_sender_name ?? issue.created_by_sender_id} ·{" "}
                      {formatDateTime(issue.created_at)}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {issue.message_count} msg
                    </span>
                    <IssueStatusBadge status={issue.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
            Issues by group
          </h2>
          {data.issues_by_group.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No group data yet.
            </p>
          ) : (
            <div className="space-y-3">
              {data.issues_by_group.map((g) => {
                const pct =
                  data.total_issues > 0 ? Math.round((g.issue_count / data.total_issues) * 100) : 0;
                return (
                  <div key={g.group_id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                        {g.group_name}
                      </span>
                      <span className="ml-2 shrink-0 text-slate-500 dark:text-slate-400">
                        {g.issue_count} ({g.open_count} open)
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-slate-900 dark:bg-emerald-500"
                        style={{ width: `${Math.max(pct, 4)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Latest WhatsApp activity
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Last connected: {formatDateTime(data.last_connected_at)}
          </span>
        </div>
        {data.latest_activity.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No activity recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.latest_activity.map((a) => (
              <Link
                key={a.id}
                to={`/issues/${a.issue_id}`}
                className="-mx-2 flex items-start justify-between gap-4 rounded-lg px-2 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <div className="min-w-0">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {a.sender_name ?? a.sender_id}
                  </span>{" "}
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    in {a.group_name}
                  </span>
                  <div className="truncate text-xs text-slate-600 dark:text-slate-300">
                    {a.message_preview}
                  </div>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {formatDateTime(a.whatsapp_timestamp)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
