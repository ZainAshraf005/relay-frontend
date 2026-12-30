import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDateTime } from "../api";
import { IssueStatusBadge, LinearIssueBadge } from "../components/StatusBadge";
import type { IssueDetail, IssueStatus, User } from "../types";

export function IssueDetailPage({ user }: { user: User }) {
  const { id } = useParams();
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canEdit = user.role === "admin" || user.role === "agent";

  useEffect(() => {
    if (!id) return;
    setError(null);
    api
      .getIssue(Number(id))
      .then(setIssue)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load issue"));
  }, [id]);

  async function handleStatusChange(nextStatus: IssueStatus) {
    if (!issue) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateIssueStatus(issue.id, nextStatus);
      setIssue({ ...issue, status: updated.status });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setSaving(false);
    }
  }

  if (error && !issue) {
    return (
      <div className="space-y-3">
        <Link
          to="/issues"
          className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to issues
        </Link>
        <div className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
          {error}
        </div>
      </div>
    );
  }
  if (!issue) {
    return (
      <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading issue...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/issues"
        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to issues
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-slate-400">#{issue.id}</span>
              <IssueStatusBadge status={issue.status} />
              <LinearIssueBadge
                identifier={issue.linear_issue_identifier}
                url={issue.linear_issue_url}
                labelPrefix="Linear: "
              />
            </div>
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white">{issue.title}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Reported by{" "}
              <strong className="text-slate-700 dark:text-slate-200">
                {issue.created_by_sender_name ?? issue.created_by_sender_id}
              </strong>{" "}
              in{" "}
              <strong className="text-slate-700 dark:text-slate-200">{issue.group_name}</strong>
              {issue.community_name ? ` (${issue.community_name})` : ""} · Created{" "}
              {formatDateTime(issue.created_at)}
            </p>
          </div>

          {canEdit && (
            <div className="flex items-center gap-2">
              <label
                className="text-xs font-medium text-slate-600 dark:text-slate-400"
                htmlFor="status-select"
              >
                Status
              </label>
              <select
                id="status-select"
                value={issue.status}
                disabled={saving}
                onChange={(e) => void handleStatusChange(e.target.value as IssueStatus)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm text-slate-800 dark:bg-slate-950 dark:text-slate-200">
          {issue.initial_message}
        </div>
        {error && <div className="mt-3 text-xs text-rose-600 dark:text-rose-400">{error}</div>}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
          Message timeline ({issue.messages.length})
        </h2>
        <div className="space-y-4 border-l-2 border-slate-100 pl-5 dark:border-slate-800">
          {issue.messages.map((msg, idx) => (
            <div key={msg.id} className="relative">
              <span
                className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-slate-900 ${
                  idx === 0 ? "bg-slate-900 dark:bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"
                }`}
              />
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {msg.sender_name ?? msg.sender_id}
                    {idx === 0 && (
                      <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        Initial
                      </span>
                    )}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatDateTime(msg.whatsapp_timestamp)}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-800 dark:text-slate-200">
                  {msg.message_text}
                </p>
                <div className="mt-2 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  ID: {msg.external_message_id}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
