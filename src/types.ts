export type UserRole = "admin" | "agent" | "viewer";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export type IssueStatus = "open" | "in_progress" | "resolved" | "closed";

export interface IssueMessage {
  id: number;
  issue_id: number;
  external_message_id: string;
  sender_id: string;
  sender_alt_id: string | null;
  sender_name: string | null;
  message_text: string;
  whatsapp_timestamp: string;
  received_at: string;
  created_at: string;
}

export interface IssueSummary {
  id: number;
  title: string;
  initial_message: string;
  source_group_id: number;
  group_name: string;
  community_name: string | null;
  created_by_sender_id: string;
  created_by_sender_name: string | null;
  status: IssueStatus;
  message_count: number;
  created_at: string;
  updated_at: string;
  last_message_at: string;
  linear_issue_identifier: string | null;
  linear_issue_url: string | null;
  linear_synced_at: string | null;
}

export interface IssueListResponse {
  items: IssueSummary[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface IssueDetail extends IssueSummary {
  messages: IssueMessage[];
}

export interface WhatsAppStatus {
  account_identifier: string | null;
  connection_status: string;
  last_connected_at: string | null;
  last_disconnected_at: string | null;
  last_error: string | null;
  worker_heartbeat_at: string | null;
  worker_online: boolean;
  has_qr: boolean;
  has_session: boolean;
}

export interface WhatsAppQr {
  connection_status: string;
  qr_code_data_url: string | null;
  qr_updated_at: string | null;
}

export interface WhatsAppGroup {
  id: number;
  external_group_id: string;
  group_name: string;
  community_jid: string | null;
  community_name: string | null;
  is_community: boolean;
  is_joined: boolean;
  participant_count: number | null;
  is_monitored: boolean;
}

export interface AppSettings {
  issue_tag: string;
  grouping_window_minutes: number;
  daily_sync_time: string;
  timezone: string;
  updated_at: string;
}

export interface SyncCheckpoint {
  group_id: number;
  group_name: string;
  external_group_id: string;
  community_name: string | null;
  is_joined: boolean;
  last_successful_sync_at: string | null;
  last_processed_message_id: string | null;
  last_processed_message_ts: string | null;
  last_sync_status: string;
  last_error: string | null;
  updated_at: string | null;
}

export interface SyncStatus {
  daily_sync_time: string;
  timezone: string;
  checkpoints: SyncCheckpoint[];
}

export interface GroupCount {
  group_id: number;
  group_name: string;
  issue_count: number;
  open_count: number;
}

export interface RecentActivity {
  id: number;
  issue_id: number;
  group_name: string;
  sender_name: string | null;
  sender_id: string;
  message_preview: string;
  whatsapp_timestamp: string;
}

export interface DashboardSummary {
  total_issues: number;
  open_issues: number;
  in_progress_issues: number;
  resolved_issues: number;
  closed_issues: number;
  monitored_groups_count: number;
  connection_status: string;
  worker_online: boolean;
  last_connected_at: string | null;
  issues_by_group: GroupCount[];
  recent_issues: IssueSummary[];
  latest_activity: RecentActivity[];
}

export interface LinearTeam {
  id: string;
  key: string;
  name: string;
}

export interface LinearTeamsResponse {
  workspace_name: string | null;
  teams: LinearTeam[];
}

export interface LinearSyncRun {
  id: number;
  trigger_type: "daily" | "manual" | string;
  sync_date: string;
  title: string;
  linear_issue_id: string | null;
  linear_issue_identifier: string | null;
  linear_issue_url: string | null;
  issues_count: number;
  status: "success" | "skipped" | "failed" | string;
  error: string | null;
  created_at: string;
}

export interface LinearReportRecipient {
  name: string;
  phone: string;
}

export interface LinearStatus {
  connected: boolean;
  has_api_key: boolean;
  workspace_name: string | null;
  team_id: string | null;
  team_name: string | null;
  daily_sync_time: string;
  issue_title_template: string;
  auto_sync_enabled: boolean;
  timezone: string;
  pending_issues_count: number;
  synced_issues_count: number;
  last_synced_at: string | null;
  last_sync_status: string;
  last_sync_error: string | null;
  last_linear_issue_identifier: string | null;
  last_linear_issue_url: string | null;
  recent_runs: LinearSyncRun[];
  report_recipients: LinearReportRecipient[];
}

export interface UpdateLinearConfigPayload {
  team_id: string | null;
  team_name: string | null;
  daily_sync_time: string;
  issue_title_template: string;
  auto_sync_enabled: boolean;
  report_recipients: LinearReportRecipient[];
}
