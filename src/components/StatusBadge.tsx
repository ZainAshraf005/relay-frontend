const ISSUE_STYLES: Record<string, string> = {
  open: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  in_progress: "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30",
  resolved: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
  closed: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-600/50",
};

const ISSUE_LABELS: Record<string, string> = {
  open: "Open",
  in_progress: "In Progress",
  resolved: "Resolved",
  closed: "Closed",
};

export function IssueStatusBadge({ status }: { status: string }) {
  const cls = ISSUE_STYLES[status] ?? ISSUE_STYLES.closed;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
      {ISSUE_LABELS[status] ?? status}
    </span>
  );
}

const CONN_STYLES: Record<string, { badge: string; dot: string; label: string }> = {
  connected: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-500/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    label: "Connected",
  },
  connecting: {
    badge: "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:ring-blue-500/30",
    dot: "bg-blue-500 dark:bg-blue-400 animate-pulse",
    label: "Connecting",
  },
  disconnected: {
    badge: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-700/40 dark:text-slate-300 dark:ring-slate-600/50",
    dot: "bg-slate-400",
    label: "Disconnected",
  },
  auth_expired: {
    badge: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
    dot: "bg-rose-500 dark:bg-rose-400",
    label: "Auth Expired",
  },
  error: {
    badge: "bg-rose-50 text-rose-800 ring-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-500/30",
    dot: "bg-rose-500 dark:bg-rose-400",
    label: "Error",
  },
};

export function ConnectionStatusBadge({ status }: { status: string }) {
  const meta = CONN_STYLES[status] ?? CONN_STYLES.disconnected;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

const PILL_BASE = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset";

export function LinearIssueBadge({
  identifier,
  url,
  labelPrefix = "",
}: {
  identifier: string | null | undefined;
  url: string | null | undefined;
  labelPrefix?: string;
}) {
  if (!identifier) {
    return (
      <span
        title="Not yet synced to Linear"
        className={`${PILL_BASE} bg-slate-50 text-slate-500 ring-slate-200 dark:bg-slate-800/40 dark:text-slate-400 dark:ring-slate-700/60`}
      >
        {labelPrefix}Pending
      </span>
    );
  }
  const cls = `${PILL_BASE} bg-indigo-50 font-mono text-indigo-700 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30`;
  const label = `${labelPrefix}${identifier}`;
  if (!url) return <span className={cls}>{label}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      title="Open in Linear"
      className={`${cls} hover:bg-indigo-100 dark:hover:bg-indigo-500/25`}
    >
      {label}
    </a>
  );
}
