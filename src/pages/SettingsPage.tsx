import { KeyRound, Plug, RefreshCw, Save, Trash2, Unplug } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, formatDateTime } from "../api";
import { LinearIntegrationSection } from "../components/LinearIntegrationSection";
import { ConnectionStatusBadge } from "../components/StatusBadge";
import type {
  AppSettings,
  SyncStatus,
  User,
  WhatsAppGroup,
  WhatsAppQr,
  WhatsAppStatus,
} from "../types";

export function SettingsPage({ user }: { user: User }) {
  const isAdmin = user.role === "admin";
  const [waStatus, setWaStatus] = useState<WhatsAppStatus | null>(null);
  const [qr, setQr] = useState<WhatsAppQr | null>(null);
  const [groups, setGroups] = useState<WhatsAppGroup[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwNotice, setPwNotice] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  const prevConnRef = useRef<string | null>(null);

  async function loadAll() {
    setError(null);
    try {
      const [st, gr, cfg, sy] = await Promise.all([
        api.waStatus(),
        api.waGroups(),
        api.getSettings(),
        api.syncStatus(),
      ]);
      setWaStatus(st);
      prevConnRef.current = st.connection_status;
      setGroups(gr);
      setSelectedIds(new Set(gr.filter((g) => g.is_monitored).map((g) => g.id)));
      setSettings(cfg);
      setSyncStatus(sy);
      if (isAdmin) {
        setQr(await api.waQr());
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    }
  }

  useEffect(() => {
    void loadAll();
    const timer = window.setInterval(async () => {
      try {
        const st = await api.waStatus();
        setWaStatus(st);
        if (isAdmin) setQr(await api.waQr());
        // When a fresh QR scan transitions into connected, auto-refresh groups & communities!
        if (prevConnRef.current !== "connected" && st.connection_status === "connected") {
          const gr = await api.waGroups();
          setGroups(gr);
          setSelectedIds(new Set(gr.filter((g) => g.is_monitored).map((g) => g.id)));
        }
        prevConnRef.current = st.connection_status;
      } catch {
        // ignore transient poll errors
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isAdmin]);

  async function runAction(label: string, fn: () => Promise<unknown>) {
    setBusy(true);
    setNotice(null);
    setError(null);
    try {
      await fn();
      setNotice(label);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveSession() {
    const ok = window.confirm(
      "Remove the current WhatsApp session? You will need to scan a new QR code to link an account. Existing issues will be preserved.",
    );
    if (!ok) return;
    await runAction(
      "Removing WhatsApp session — a new QR code will appear below shortly.",
      () => api.waRemoveSession(),
    );
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    setPwNotice(null);
    setPwError(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setPwNotice("Password updated successfully.");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setPwBusy(false);
    }
  }

  function toggleGroup(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    await runAction("Settings saved.", () =>
      api.updateSettings({
        issue_tag: settings.issue_tag,
        grouping_window_minutes: settings.grouping_window_minutes,
        daily_sync_time: settings.daily_sync_time,
        timezone: settings.timezone,
      }),
    );
  }

  const regularGroups = groups.filter((g) => !g.is_community);
  const groupedByCommunity = regularGroups.reduce<Record<string, WhatsAppGroup[]>>((acc, g) => {
    const key = g.community_name || "Standalone groups";
    (acc[key] ??= []).push(g);
    return acc;
  }, {});

  const cardCls = "rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900";
  const btnOutlineCls =
    "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800";
  const btnPrimaryCls =
    "inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400";
  const inputCls =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-50 focus:border-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:disabled:bg-slate-800/50 dark:focus:border-emerald-500";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Link your WhatsApp session, pick monitored groups, configure collection rules, connect
          Linear, and manage your account password.
        </p>
      </div>

      {notice && (
        <div className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm text-rose-700 ring-1 ring-inset ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30">
          {error}
        </div>
      )}

      {/* WhatsApp Connectivity Setup */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              WhatsApp Integration
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {waStatus?.account_identifier
                ? `Linked account: ${waStatus.account_identifier}`
                : "No WhatsApp session linked yet — scan the QR code below to connect."}{" "}
              · Last connected: {formatDateTime(waStatus?.last_connected_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {waStatus && <ConnectionStatusBadge status={waStatus.connection_status} />}
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Worker: {waStatus?.worker_online ? "Online" : "Offline"}
            </span>
          </div>
        </div>

        {waStatus?.last_error && (
          <div className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
            {waStatus.last_error}
          </div>
        )}

        {isAdmin && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("Connect command queued for worker.", () => api.waConnect())}
              className={btnPrimaryCls}
            >
              <Plug className="h-3.5 w-3.5" /> Connect
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("Reconnect command queued.", () => api.waReconnect())}
              className={btnOutlineCls}
            >
              <RefreshCw className="h-3.5 w-3.5" /> Reconnect
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("Disconnect command queued.", () => api.waDisconnect())}
              className={btnOutlineCls}
            >
              <Unplug className="h-3.5 w-3.5" /> Disconnect
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runAction("Group discovery queued.", () => api.waRefreshGroups())}
              className={btnOutlineCls}
            >
              Refresh groups
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRemoveSession()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-500/40 dark:text-rose-300 dark:hover:bg-rose-500/15"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove session
            </button>
          </div>
        )}

        {isAdmin && !waStatus?.has_session && !qr?.qr_code_data_url && (
          <div className="mt-5 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
            Waiting for the worker to generate a pairing QR code… Make sure{" "}
            <code className="font-mono text-slate-800 dark:text-slate-200">
              uv run python -m relay.worker
            </code>{" "}
            is running, or click <strong>Connect</strong>.
          </div>
        )}

        {isAdmin && qr?.qr_code_data_url && (
          <div className="mt-5 flex flex-col items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
            <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Scan this QR code in WhatsApp → Linked Devices → Link a Device
            </div>
            <img
              src={qr.qr_code_data_url}
              alt="WhatsApp Pairing QR Code"
              className="h-52 w-52 rounded-lg border border-slate-200 bg-white p-2"
            />
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Updated: {formatDateTime(qr.qr_updated_at)} · Communities and groups will load
              automatically once paired.
            </div>
          </div>
        )}
      </section>

      {/* Monitored Groups */}
      <section className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Monitored Groups
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Only selected groups are processed for issue creation and follow-up grouping.
            </p>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void runAction("Monitored groups updated.", () =>
                  api.updateMonitoring(Array.from(selectedIds)),
                )
              }
              className={btnPrimaryCls}
            >
              <Save className="h-3.5 w-3.5" /> Save selection
            </button>
          )}
        </div>

        {regularGroups.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
            No groups discovered yet. Pair WhatsApp above and groups will appear automatically.
          </p>
        ) : (
          <div className="space-y-4">
            {Object.entries(groupedByCommunity).map(([communityName, items]) => (
              <div
                key={communityName}
                className="rounded-lg border border-slate-100 bg-slate-50/50 p-3 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {communityName}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {items.map((g) => (
                    <label
                      key={g.id}
                      className="flex cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          disabled={!isAdmin}
                          checked={selectedIds.has(g.id)}
                          onChange={() => toggleGroup(g.id)}
                          className="h-4 w-4 rounded border-slate-300 text-slate-900 dark:border-slate-600 dark:bg-slate-950 dark:text-emerald-500"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {g.group_name}
                          </div>
                          <div className="truncate font-mono text-[10px] text-slate-400 dark:text-slate-500">
                            {g.external_group_id}
                          </div>
                        </div>
                      </div>
                      {!g.is_joined && (
                        <span className="ml-2 shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                          Not joined
                        </span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collection & Schedule */}
      {settings && (
        <section className={cardCls}>
          <h2 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
            Collection & Schedule
          </h2>
          <form onSubmit={handleSaveSettings} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Issue tag
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings.issue_tag}
                onChange={(e) => setSettings({ ...settings, issue_tag: e.target.value })}
                className={inputCls}
                placeholder="#issue"
              />
              <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                Starts with #, ASCII letters & digits only.
              </p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Grouping window (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={1440}
                disabled={!isAdmin}
                value={settings.grouping_window_minutes}
                onChange={(e) =>
                  setSettings({ ...settings, grouping_window_minutes: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Daily sync time
              </label>
              <input
                type="time"
                disabled={!isAdmin}
                value={settings.daily_sync_time}
                onChange={(e) => setSettings({ ...settings, daily_sync_time: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Timezone
              </label>
              <input
                type="text"
                disabled={!isAdmin}
                value={settings.timezone}
                onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                className={inputCls}
                placeholder="Asia/Karachi"
              />
            </div>
            {isAdmin && (
              <div className="sm:col-span-2 lg:col-span-4">
                <button type="submit" disabled={busy} className={btnPrimaryCls}>
                  <Save className="h-3.5 w-3.5" /> Save settings
                </button>
              </div>
            )}
          </form>
        </section>
      )}

      {/* Sync Checkpoints */}
      {syncStatus && (
        <section className={cardCls}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Synchronization Status
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Real-time message listening and issue creation run 24/7 continuously. The daily job
                at {syncStatus.daily_sync_time} ({syncStatus.timezone}) is only a safety
                reconciliation check.
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void runAction("Reconciliation queued.", () => api.runSync())}
                className={btnOutlineCls}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Run sync now
              </button>
            )}
          </div>
          {syncStatus.checkpoints.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No monitored groups configured yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs dark:divide-slate-800">
                <thead className="bg-slate-50 text-left uppercase tracking-wide text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Group</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Last sync</th>
                    <th className="px-3 py-2">Anchor message</th>
                    <th className="px-3 py-2">Note / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {syncStatus.checkpoints.map((cp) => (
                    <tr key={cp.group_id}>
                      <td className="px-3 py-2 font-medium text-slate-800 dark:text-slate-200">
                        {cp.group_name}
                      </td>
                      <td className="px-3 py-2 uppercase text-slate-600 dark:text-slate-300">
                        {cp.last_sync_status}
                      </td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                        {formatDateTime(cp.last_successful_sync_at)}
                      </td>
                      <td className="px-3 py-2 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        {cp.last_processed_message_id ?? "—"}
                      </td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                        {cp.last_error ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Linear Integration */}
      <LinearIntegrationSection isAdmin={isAdmin} />

      {/* Account Password */}
      <section className={cardCls}>
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
          <KeyRound className="h-4 w-4" /> Change Password
        </h2>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          Update the password for {user.email}. No complexity restrictions apply.
        </p>
        <form onSubmit={handleChangePassword} className="grid max-w-xl gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Current password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
              New password
            </label>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          {pwNotice && (
            <div className="text-xs text-emerald-700 dark:text-emerald-400 sm:col-span-2">
              {pwNotice}
            </div>
          )}
          {pwError && (
            <div className="text-xs text-rose-600 dark:text-rose-400 sm:col-span-2">{pwError}</div>
          )}
          <div className="sm:col-span-2">
            <button type="submit" disabled={pwBusy} className={btnPrimaryCls}>
              <KeyRound className="h-3.5 w-3.5" /> Update password
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
