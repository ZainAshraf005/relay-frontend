import type {
  AppSettings,
  DashboardSummary,
  IssueDetail,
  IssueListResponse,
  IssueStatus,
  IssueSummary,
  LinearStatus,
  LinearSyncRun,
  LinearTeamsResponse,
  SyncStatus,
  TokenResponse,
  UpdateLinearConfigPayload,
  User,
  WhatsAppGroup,
  WhatsAppQr,
  WhatsAppStatus,
} from "./types";

const TOKEN_KEY = "relay_access_token";
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  if (res.status === 401 && path !== "/api/auth/login") {
    setToken(null);
    window.dispatchEvent(new Event("relay:unauthorized"));
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) {
        message = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // keep default message
    }
    throw new ApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signup: (email: string, password: string, full_name?: string) =>
    request<TokenResponse>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password, full_name: full_name || undefined }),
    }),
  changePassword: (current_password: string, new_password: string) =>
    request<User>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ current_password, new_password }),
    }),
  me: () => request<User>("/api/auth/me"),
  dashboard: () => request<DashboardSummary>("/api/dashboard/summary"),
  listIssues: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<IssueListResponse>(`/api/issues?${qs.toString()}`);
  },
  getIssue: (id: number) => request<IssueDetail>(`/api/issues/${id}`),
  updateIssueStatus: (id: number, status: IssueStatus) =>
    request<IssueSummary>(`/api/issues/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  waStatus: () => request<WhatsAppStatus>("/api/whatsapp/status"),
  waQr: () => request<WhatsAppQr>("/api/whatsapp/qr"),
  waConnect: () => request("/api/whatsapp/connect", { method: "POST" }),
  waDisconnect: () => request("/api/whatsapp/disconnect", { method: "POST" }),
  waReconnect: () => request("/api/whatsapp/reconnect", { method: "POST" }),
  waRemoveSession: () => request("/api/whatsapp/session/remove", { method: "POST" }),
  waRefreshGroups: () => request("/api/whatsapp/groups/refresh", { method: "POST" }),
  waGroups: () => request<WhatsAppGroup[]>("/api/whatsapp/groups"),
  updateMonitoring: (groupIds: number[]) =>
    request<WhatsAppGroup[]>("/api/whatsapp/groups/monitoring", {
      method: "PUT",
      body: JSON.stringify({ group_ids: groupIds }),
    }),
  getSettings: () => request<AppSettings>("/api/settings"),
  updateSettings: (payload: Omit<AppSettings, "updated_at">) =>
    request<AppSettings>("/api/settings", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  syncStatus: () => request<SyncStatus>("/api/sync/status"),
  runSync: () => request("/api/sync/run", { method: "POST" }),
  linearStatus: () => request<LinearStatus>("/api/linear/status"),
  linearConnect: (api_key: string) =>
    request<LinearTeamsResponse>("/api/linear/connect", {
      method: "POST",
      body: JSON.stringify({ api_key }),
    }),
  linearTeams: () => request<LinearTeamsResponse>("/api/linear/teams"),
  updateLinearConfig: (payload: UpdateLinearConfigPayload) =>
    request<LinearStatus>("/api/linear/config", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  linearDisconnect: () => request<LinearStatus>("/api/linear/disconnect", { method: "POST" }),
  linearSyncNow: () => request<LinearSyncRun>("/api/linear/sync", { method: "POST" }),
};

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
