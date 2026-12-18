// Lightweight client for the Bluepine Loans admin API.
// Auth is Bearer-token based; the token is kept in localStorage.

export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:5001/api";

const TOKEN_KEY = "bp_admin_token";
const USER_KEY = "bp_admin_user";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "reviewer" | "viewer" | string;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AdminUser | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminUser;
  } catch {
    return null;
  }
}

export function setSession(token: string, user: AdminUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  // When true, a 401 will NOT auto-clear the session (used by the login call).
  noAuthRedirect?: boolean;
  signal?: AbortSignal;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || "GET",
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  if (res.status === 401 && !opts.noAuthRedirect) {
    clearSession();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new ApiError("Your session has expired. Please sign in again.", 401);
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    const message =
      (data && typeof data === "object" && "error" in data
        ? String((data as Record<string, unknown>).error)
        : null) || `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }

  return data as T;
}

// ---- Auth ----
export function login(email: string, password: string) {
  return request<{ success: boolean; user: AdminUser; token: string }>(
    "/admin/auth",
    { method: "POST", body: { email, password }, noAuthRedirect: true },
  );
}

export function verifySession() {
  return request<{ success: boolean; user: AdminUser }>("/admin/auth");
}

// ---- Dashboard ----
export interface Stats {
  total: number;
  bank_verification_pending: number;
  bank_verification_completed: number;
  funded: number;
  declined: number;
  totalLoanAmount: number;
  averageLoanAmount: number;
  [key: string]: number;
}
export function getStats() {
  return request<{ success: boolean; stats: Stats }>("/admin/stats");
}

export interface AnalyticsResult {
  range: string;
  unit: string;
  current: {
    total: number;
    amount: number;
    funded: number;
    funded_amount: number;
    declined: number;
    verified: number;
    avg_amount: number;
  };
  series: {
    bucket: string;
    total: number;
    funded: number;
    declined: number;
    verified: number;
    amount: number;
  }[];
  statusBreakdown: { status: string; count: number; amount: number }[];
  topStates: { state: string; count: number; amount: number }[];
  purposes: { purpose: string; count: number; amount: number }[];
  allTimeTotal: number;
}
export function getAnalytics(range: string) {
  return request<{ success: boolean; analytics: AnalyticsResult }>(
    `/admin/analytics?range=${encodeURIComponent(range)}`,
  );
}

// ---- Applications ----
export interface ApplicationListItem {
  application_id: string;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  country: string;
  loan_amount: number;
  loan_purpose: string;
  status: string;
  created_at: string;
  [key: string]: unknown;
}

export interface Paginated<T> {
  success: boolean;
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApplicationsResponse extends Paginated<ApplicationListItem> {
  applications: ApplicationListItem[];
}

export function listApplications(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") q.set(k, String(v));
  }
  return request<ApplicationsResponse>(`/admin/applications?${q.toString()}`);
}

export function getApplication(id: string) {
  return request<{
    success: boolean;
    application: Record<string, unknown>;
    bankVerification: Record<string, unknown> | null;
    auditLog: Record<string, unknown>[];
  }>(`/admin/applications/${encodeURIComponent(id)}`);
}

export function updateApplication(id: string, payload: Record<string, unknown>) {
  return request<{ success: boolean; message: string }>(
    `/admin/applications/${encodeURIComponent(id)}`,
    { method: "PATCH", body: payload },
  );
}

export function deleteApplication(id: string) {
  return request<{ success: boolean; message: string }>(
    `/admin/applications/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

export function revealSensitive(id: string) {
  return request<{
    success: boolean;
    ssn: string | null;
    driverLicense: string | null;
    accountNumber: string | null;
  }>(`/admin/applications/${encodeURIComponent(id)}/reveal-sensitive`, {
    method: "POST",
  });
}

// ---- Admin users ----
export interface AdminUsersResponse extends Paginated<AdminUser> {
  users: AdminUser[];
}
export function listUsers(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") q.set(k, String(v));
  }
  return request<AdminUsersResponse>(`/admin/users?${q.toString()}`);
}
export function setUserActive(id: string, active: boolean) {
  return request<{ success: boolean; message: string }>(
    `/admin/users/${encodeURIComponent(id)}/${active ? "activate" : "deactivate"}`,
    { method: "PUT" },
  );
}
export function deleteUser(id: string) {
  return request<{ success: boolean; message: string }>(
    `/admin/users/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}

// ---- Messages ----
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  is_read: boolean;
  created_at: string;
  replied_at: string | null;
  [key: string]: unknown;
}
export interface MessagesResponse extends Paginated<ContactMessage> {
  messages: ContactMessage[];
}
export function listMessages(params: Record<string, string | number | undefined>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") q.set(k, String(v));
  }
  return request<MessagesResponse>(`/admin/messages?${q.toString()}`);
}

// ---- Exports / downloads (need auth header, so fetch as blob) ----
export async function downloadBlob(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiError(`Download failed (${res.status})`, res.status);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
