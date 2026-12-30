import { ExternalLink, Plug, RefreshCw, Save, Send, Trash2, UserPlus, Unplug } from "lucide-react";
import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { api, formatDateTime } from "../api";
import { ConnectionStatusBadge } from "./StatusBadge";
import type {
  LinearReportRecipient,
  LinearStatus,
  LinearSyncRun,
  LinearTeam,
  UpdateLinearConfigPayload,
} from "../types";

const DEFAULT_SYNC_TIME = "11:00";
const DEFAULT_TITLE_TEMPLATE = "Reported issues on [date]";

type Notice = { message: string; link?: { label: string; url: string } };

const RUN_STATUS_STYLES: Record<string, string> = {
  success: "text-emerald-700 dark:text-emerald-400",
  skipped: "text-slate-500 dark:text-slate-400",
  failed: "text-rose-600 dark:text-rose-400",
};

const cardCls = "rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900";
const btnOutlineCls =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
const btnPrimaryCls =
  "inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400";
const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:focus:border-emerald-500";
const labelCls = "mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300";
const helpCls = "mt-1 text-[11px] text-slate-400 dark:text-slate-500";
const linkCls =
  "inline-flex items-center gap-1 font-mono text-indigo-700 hover:underline dark:text-indigo-300";

function configFrom(status: LinearStatus): UpdateLinearConfigPayload {
  return {
    team_id: status.team_id,
    team_name: status.team_name,
    daily_sync_time: status.daily_sync_time || DEFAULT_SYNC_TIME,
    issue_title_template: status.issue_title_template || DEFAULT_TITLE_TEMPLATE,
    auto_sync_enabled: status.auto_sync_enabled,
    report_recipients: status.report_recipients ?? [],
  };
}

function phoneKey(phone: string): string {
  return phone.replace(/\D/g, "");
}

function sameRecipients(a: LinearReportRecipient[], b: LinearReportRecipient[]): boolean {
  return (
    a.length === b.length && a.every((r, i) => r.name === b[i].name && r.phone === b[i].phone)
  );
}

function syncNotice(run: LinearSyncRun): Notice {
  if (run.status === "skipped") return { message: "No pending issues to sync." };
  const message = `Synced ${run.issues_count} issue${run.issues_count === 1 ? "" : "s"} to Linear as "${run.title}".`;
  if (run.linear_issue_identifier && run.linear_issue_url) {
    return { message, link: { label: run.linear_issue_identifier, url: run.linear_issue_url } };
  }
  return { message };
}

function LinearLink({ identifier, url }: { identifier: string | null; url: string | null }) {
  if (!identifier) return <>—</>;
  if (!url) return <span className="font-mono">{identifier}</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className={linkCls}>
      {identifier} <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export function LinearIntegrationSection({ isAdmin }: { isAdmin: boolean }) {
  const [status, setStatus] = useState<LinearStatus | null>(null);
  const [draft, setDraft] = useState<UpdateLinearConfigPayload | null>(null);
  const [teams, setTeams] = useState<LinearTeam[] | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientError, setRecipientError] = useState<string | null>(null);

  function applyStatus(next: LinearStatus) {
    setStatus(next);
    setDraft(configFrom(next));
  }

  useEffect(() => {
    api
      .linearStatus()
      .then(applyStatus)
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load Linear status"));
  }, []);

  async function run(fn: () => Promise<Notice>) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      setNotice(await fn());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Linear action failed");
    } finally {
      setBusy(false);
    }
  }

  function handleConnect(e: FormEvent) {
    e.preventDefault();
    void run(async () => {
      const res = await api.linearConnect(apiKey.trim());
      setApiKey("");
      setTeams(res.teams);
      const next = await api.linearStatus();
      const cfg = configFrom(next);
      if (!cfg.team_id && res.teams.length === 1) {
        cfg.team_id = res.teams[0].id;
        cfg.team_name = res.teams[0].name;
      }
      setStatus(next);
      setDraft(cfg);
      return {
        message: `Connected to Linear${res.workspace_name ? ` (${res.workspace_name})` : ""}. Choose a team and save your Linear settings.`,
      };
    });
  }

  function handleRefreshTeams() {
    void run(async () => {
      const res = await api.linearTeams();
      setTeams(res.teams);
      return { message: `Loaded ${res.teams.length} Linear team${res.teams.length === 1 ? "" : "s"}.` };
    });
  }

  function handleDisconnect() {
    const ok = window.confirm(
      "Disconnect Linear? The stored API key is removed and daily syncing stops. Issues already created in Linear stay there.",
    );
    if (!ok) return;
    void run(async () => {
      applyStatus(await api.linearDisconnect());
      setTeams(null);
      return { message: "Linear disconnected." };
    });
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!draft) return;
    void run(async () => {
      applyStatus(await api.updateLinearConfig(draft));
      return { message: "Linear settings saved." };
    });
  }

  function handleSyncNow() {
    void run(async () => {
      const result = await api.linearSyncNow();
      // Refresh counts and runs but keep any unsaved edits in the config form.
      setStatus(await api.linearStatus());
      if (result.status === "failed") throw new Error(result.error ?? "Linear sync failed.");
      return syncNotice(result);
    });
  }

  function selectTeam(teamId: string) {
    if (!draft) return;
    const team = teams?.find((t) => t.id === teamId);
    setDraft({
      ...draft,
      team_id: teamId || null,
      team_name: team?.name ?? (teamId === draft.team_id ? draft.team_name : null),
    });
  }

  function addRecipient() {
    if (!draft) return;
    const phone = recipientPhone.trim();
    const key = phoneKey(phone);
    if (!key) {
      setRecipientError("Enter a WhatsApp phone number.");
      return;
    }
    if (draft.report_recipients.some((r) => phoneKey(r.phone) === key)) {
      setRecipientError("That number is already in the list.");
      return;
    }
    setDraft({
      ...draft,
      report_recipients: [...draft.report_recipients, { name: recipientName.trim(), phone }],
    });
    setRecipientName("");
    setRecipientPhone("");
    setRecipientError(null);
  }

  function removeRecipient(phone: string) {
    if (!draft) return;
    setDraft({
      ...draft,
      report_recipients: draft.report_recipients.filter((r) => r.phone !== phone),
    });
  }

  // Enter in a recipient input adds the contact instead of submitting the settings form.
  function addOnEnter(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    addRecipient();
  }

  const teamOptions: { id: string; label: string }[] = teams
    ? teams.map((t) => ({ id: t.id, label: `${t.name} (${t.key})` }))
    : draft?.team_id
      ? [{ id: draft.team_id, label: draft.team_name ?? draft.team_id }]
      : [];

  const connected = status?.connected ?? false;
  const canSync = connected && Boolean(status?.team_id);
  const recipientsDirty =
    draft !== null &&
    status !== null &&
    !sameRecipients(draft.report_recipients, status.report_recipients ?? []);

  return (
    <section className={cardCls}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Linear Integration</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {connected
              ? `Workspace: ${status?.workspace_name ?? "—"} · Team: ${status?.team_name ?? "not selected"}`
              : "Connect a Linear API key to file reported issues into Linear once a day."}
          </p>
        </div>
        {status && <ConnectionStatusBadge status={connected ? "connected" : "disconnected"} />}
      </div>

      {notice && (
        <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
          {notice.message}
          {notice.link && (
            <>
              {" "}
              <a href={notice.link.url} target="_blank" rel="noreferrer" className="font-mono font-semibold underline">
                {notice.link.label}
              </a>
            </>
          )}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
          {error}
        </div>
      )}

      {status && (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Pending</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-white">{status.pending_issues_count}</div>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Synced</div>
            <div className="text-lg font-semibold text-slate-900 dark:text-white">{status.synced_issues_count}</div>
          </div>
          <div className="rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
            <div className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">Last sync</div>
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
              {formatDateTime(status.last_synced_at)}
              {status.last_linear_issue_identifier && (
                <span className="text-xs">
                  <LinearLink
                    identifier={status.last_linear_issue_identifier}
                    url={status.last_linear_issue_url}
                  />
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {status?.last_sync_error && (
        <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
          Last sync error: {status.last_sync_error}
        </div>
      )}

      {isAdmin && status && (
        <div className="mt-5 space-y-3">
          {!connected && (
            <form onSubmit={handleConnect} className="flex max-w-xl flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1">
                <label htmlFor="linear-api-key" className={labelCls}>
                  Linear API key
                </label>
                <input
                  id="linear-api-key"
                  type="password"
                  required
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="lin_api_…"
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={busy || !apiKey.trim()} className={`${btnPrimaryCls} py-2`}>
                <Plug className="h-3.5 w-3.5" /> Connect Linear
              </button>
            </form>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !canSync}
              title={
                !connected
                  ? "Connect Linear first"
                  : !status?.team_id
                    ? "Select and save a Linear team first"
                    : undefined
              }
              onClick={handleSyncNow}
              className={canSync ? btnPrimaryCls : btnOutlineCls}
            >
              <Send className="h-3.5 w-3.5" /> Sync Linear now
              {status.pending_issues_count > 0 && ` (${status.pending_issues_count} pending)`}
            </button>
            {connected && (
              <>
                <button type="button" disabled={busy} onClick={handleRefreshTeams} className={btnOutlineCls}>
                  <RefreshCw className="h-3.5 w-3.5" /> Refresh teams
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDisconnect}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/15"
                >
                  <Unplug className="h-3.5 w-3.5" /> Disconnect
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {draft && status && (
        <form onSubmit={handleSave} className="mt-5 grid gap-4 border-t border-slate-100 pt-5 dark:border-slate-800 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="linear-team" className={labelCls}>
              Target Linear team
            </label>
            <select
              id="linear-team"
              disabled={!isAdmin || !connected}
              value={draft.team_id ?? ""}
              onChange={(e) => selectTeam(e.target.value)}
              className={inputCls}
            >
              <option value="">Select a team…</option>
              {teamOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            {connected && !teams && (
              <p className={helpCls}>Use Refresh teams to load every team in the workspace.</p>
            )}
          </div>
          <div>
            <label htmlFor="linear-sync-time" className={labelCls}>
              Daily Linear sync time
            </label>
            <input
              id="linear-sync-time"
              type="time"
              required
              disabled={!isAdmin}
              value={draft.daily_sync_time}
              onChange={(e) => setDraft({ ...draft, daily_sync_time: e.target.value })}
              className={inputCls}
            />
            <p className={helpCls}>Timezone: {status.timezone}</p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="linear-title-template" className={labelCls}>
              Issue name template
            </label>
            <input
              id="linear-title-template"
              type="text"
              required
              disabled={!isAdmin}
              value={draft.issue_title_template}
              onChange={(e) => setDraft({ ...draft, issue_title_template: e.target.value })}
              placeholder={DEFAULT_TITLE_TEMPLATE}
              className={inputCls}
            />
            <p className={helpCls}>
              <code className="font-mono">[date]</code> becomes the sync date. Manual syncs get their
              own date-stamped name so they never collide with the daily issue.
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 sm:col-span-2 lg:col-span-4">
            <input
              type="checkbox"
              disabled={!isAdmin}
              checked={draft.auto_sync_enabled}
              onChange={(e) => setDraft({ ...draft, auto_sync_enabled: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-slate-900 dark:border-slate-600 dark:bg-slate-950 dark:text-emerald-500"
            />
            Sync to Linear automatically every day
          </label>
          <div className="sm:col-span-2 lg:col-span-4">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
              Report to (WhatsApp contacts)
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              When tasks are added to Linear (daily or manual sync), Relay sends a WhatsApp message with
              the issue count, Linear task ID, and URL to each contact below.
            </p>
            {draft.report_recipients.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">No report recipients configured.</p>
            ) : (
              <ul className="mt-2 flex flex-wrap gap-2">
                {draft.report_recipients.map((r) => (
                  <li
                    key={r.phone}
                    className={`inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/50 py-1 pl-3 text-xs dark:border-slate-700 dark:bg-slate-950/60 ${isAdmin ? "pr-1" : "pr-3"}`}
                  >
                    {r.name && <span className="font-medium text-slate-800 dark:text-slate-200">{r.name}</span>}
                    <span className="font-mono text-slate-600 dark:text-slate-300">{r.phone}</span>
                    {isAdmin && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeRecipient(r.phone)}
                        aria-label={`Remove ${r.name || r.phone}`}
                        title="Remove contact"
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {isAdmin && (
              <div className="mt-3 flex max-w-xl flex-wrap items-end gap-2">
                <div className="w-36">
                  <label htmlFor="linear-recipient-name" className={labelCls}>
                    Name (optional)
                  </label>
                  <input
                    id="linear-recipient-name"
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    onKeyDown={addOnEnter}
                    placeholder="Ali"
                    className={inputCls}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <label htmlFor="linear-recipient-phone" className={labelCls}>
                    WhatsApp phone
                  </label>
                  <input
                    id="linear-recipient-phone"
                    type="tel"
                    value={recipientPhone}
                    onChange={(e) => {
                      setRecipientPhone(e.target.value);
                      setRecipientError(null);
                    }}
                    onKeyDown={addOnEnter}
                    placeholder="+923001234567"
                    className={inputCls}
                  />
                </div>
                <button type="button" disabled={busy} onClick={addRecipient} className={`${btnOutlineCls} py-2`}>
                  <UserPlus className="h-3.5 w-3.5" /> Add contact
                </button>
              </div>
            )}
            {recipientError && <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{recipientError}</p>}
            {isAdmin && recipientsDirty && (
              <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-400">
                Unsaved contact changes. Click Save Linear settings to apply them.
              </p>
            )}
          </div>
          {isAdmin && (
            <div className="sm:col-span-2 lg:col-span-4">
              <button type="submit" disabled={busy} className={btnPrimaryCls}>
                <Save className="h-3.5 w-3.5" /> Save Linear settings
              </button>
            </div>
          )}
        </form>
      )}

      {status && status.recent_runs.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Recent Linear syncs
          </h3>
          <table className="min-w-full divide-y divide-slate-200 text-xs dark:divide-slate-800">
            <thead className="bg-slate-50 text-left uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <tr>
                <th className="px-3 py-2">Trigger</th>
                <th className="px-3 py-2">Title</th>
                <th className="px-3 py-2">Issues</th>
                <th className="px-3 py-2">Linear</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {status.recent_runs.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2 capitalize text-slate-600 dark:text-slate-300">{r.trigger_type}</td>
                  <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">{r.title}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{r.issues_count}</td>
                  <td className="px-3 py-2">
                    <LinearLink identifier={r.linear_issue_identifier} url={r.linear_issue_url} />
                  </td>
                  <td
                    className={`px-3 py-2 uppercase ${RUN_STATUS_STYLES[r.status] ?? "text-slate-600 dark:text-slate-300"}`}
                    title={r.error ?? undefined}
                  >
                    {r.status}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-slate-500 dark:text-slate-400">
                    {formatDateTime(r.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
