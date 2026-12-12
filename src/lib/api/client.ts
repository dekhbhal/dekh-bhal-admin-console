import "server-only";
import { apiBaseUrl, mockApiEnabled } from "./config";
import { mockRequest } from "./mock";
import { ApiProblem } from "./problem";
import type { ApprovalQuery, AuditQuery, InviteQuery, StaffQuery } from "./queries";
import type { components } from "./schema";

type Schemas = components["schemas"];

type Query = Record<string, string | number | undefined>;

type RequestOptions = {
  token?: string;
  query?: Query;
  body?: unknown;
};

async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const fullPath = search.size > 0 ? `${path}?${search}` : path;

  if (mockApiEnabled()) {
    return mockRequest<T>(method, fullPath, options.body, options.token);
  }

  const base = apiBaseUrl();
  if (!base) {
    throw new Error("ADMIN_API_BASE_URL is not set. Set it to the admin API root, for example https://api.example.com/admin/v1.");
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${base}${fullPath}`, {
    method,
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: "no-store",
  });

  if (!response.ok) throw await ApiProblem.fromResponse(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const adminApi = {
  login(email: string, password: string) {
    return request<Schemas["MfaChallenge"]>("POST", "/auth/login", { body: { email, password } });
  },

  acceptInvite(inviteToken: string, password: string) {
    return request<Schemas["MfaChallenge"]>("POST", "/auth/accept-invite", {
      body: { inviteToken, password },
    });
  },

  enrollMfa(mfaToken: string) {
    return request<Schemas["MfaEnrollment"]>("POST", "/auth/mfa/enroll", { body: { mfaToken } });
  },

  confirmMfa(mfaToken: string, code: string) {
    return request<Schemas["SessionWithRecovery"]>("POST", "/auth/mfa/confirm", {
      body: { mfaToken, code },
    });
  },

  verifyMfa(mfaToken: string, input: { code?: string; recoveryCode?: string }) {
    return request<Schemas["Session"]>("POST", "/auth/mfa", {
      body: { mfaToken, ...input },
    });
  },

  logout(token: string) {
    return request<void>("POST", "/auth/logout", { token });
  },

  me(token: string) {
    return request<Schemas["Me"]>("GET", "/me", { token });
  },

  staff(token: string, query: StaffQuery = {}) {
    return request<Schemas["StaffUserPage"]>("GET", "/staff", { token, query });
  },

  staffById(token: string, id: string) {
    return request<Schemas["StaffUser"]>("GET", `/staff/${encodeURIComponent(id)}`, { token });
  },

  setStaffStatus(token: string, id: string, status: Schemas["StaffStatusRequest"]["status"], reason: string) {
    return request<Schemas["StaffUser"]>("PATCH", `/staff/${encodeURIComponent(id)}`, {
      token,
      body: { status, reason },
    });
  },

  setStaffRoles(token: string, id: string, assignments: Schemas["RoleAssignment"][], reason: string) {
    return request<Schemas["StaffUser"] | Schemas["ApprovalRequest"]>("PUT", `/staff/${encodeURIComponent(id)}/roles`, {
      token,
      body: { assignments, reason },
    });
  },

  roles(token: string) {
    return request<Schemas["Role"][]>("GET", "/roles", { token });
  },

  invites(token: string, query: InviteQuery = {}) {
    return request<Schemas["InvitePage"]>("GET", "/invites", { token, query });
  },

  createInvite(token: string, input: Schemas["CreateInviteRequest"]) {
    return request<Schemas["Invite"] | Schemas["ApprovalRequest"]>("POST", "/invites", {
      token,
      body: input,
    });
  },

  revokeInvite(token: string, id: string) {
    return request<void>("DELETE", `/invites/${encodeURIComponent(id)}`, { token });
  },

  approvals(token: string, query: ApprovalQuery = {}) {
    return request<Schemas["ApprovalRequestPage"]>("GET", "/approvals", { token, query });
  },

  decideApproval(token: string, id: string, decision: "approve" | "reject", note?: string) {
    return request<Schemas["ApprovalRequest"]>("POST", `/approvals/${encodeURIComponent(id)}/${decision}`, {
      token,
      body: note ? { note } : {},
    });
  },

  audit(token: string, query: AuditQuery = {}) {
    return request<Schemas["AuditRecordPage"]>("GET", "/audit", { token, query });
  },
};
