import { randomBytes, randomUUID } from "node:crypto";
import { ROLE_PRESETS, type Permission } from "@/lib/auth/permissions";
import { ApiProblem } from "./problem";
import type {
  ApprovalQuery,
  ApprovalStatus,
  ApprovalType,
  AuditQuery,
  InviteQuery,
  InviteStatus,
  PageQuery,
  StaffQuery,
  StaffStatus,
} from "./queries";
import type { components } from "./schema";

type Schemas = components["schemas"];
type Role = Schemas["Role"];
type RoleAssignment = Schemas["RoleAssignment"];
type StaffUser = Schemas["StaffUser"];
type Invite = Schemas["Invite"];
type ApprovalRequest = Schemas["ApprovalRequest"];
type AuditRecord = Schemas["AuditRecord"];
type Session = Schemas["Session"];
type SessionWithRecovery = Schemas["SessionWithRecovery"];
type MfaChallenge = Schemas["MfaChallenge"];
type MfaEnrollment = Schemas["MfaEnrollment"];
type Me = Schemas["Me"];

type MockStaff = StaffUser & { password: string; recoveryCodes: string[] };
type MockInvite = Invite & { token: string };
type MockSession = { userId: string; idleExpiresAt: string; absoluteExpiresAt: string };
type MockChallenge = {
  userId: string;
  enrollmentRequired: boolean;
  expiresAt: number;
  secret?: string;
};

const HOUR = 60 * 60 * 1000;
const MOCK_PASSWORD = "preview-pass-123";
const MOCK_CODE = "123456";

const ROLE_IDS: Record<string, string> = {
  SUPER_ADMIN: "00000000-0000-4000-8000-000000000001",
  OPS_MANAGER: "00000000-0000-4000-8000-000000000002",
  VERIFIER: "00000000-0000-4000-8000-000000000003",
  SUPPORT: "00000000-0000-4000-8000-000000000004",
  FINANCE: "00000000-0000-4000-8000-000000000005",
  VIEWER: "00000000-0000-4000-8000-000000000006",
};

const ROLES: Role[] = Object.entries(ROLE_PRESETS).map(([name, role]) => ({
  id: ROLE_IDS[name],
  name,
  description: role.label,
  permissions: role.permissions,
}));

function assignment(roleName: string, expiresAt?: string | null): RoleAssignment {
  return { roleId: ROLE_IDS[roleName], roleName, expiresAt };
}

function iso(ms: number) {
  return new Date(ms).toISOString();
}

function fail(status: number, code: string, title: string, detail?: string, fieldErrors?: { field: string; message: string }[]): never {
  throw new ApiProblem({ status, code, title, detail, fieldErrors });
}

function makeStaff(
  id: string,
  email: string,
  name: string,
  roleName: string,
  status: StaffStatus = "ACTIVE",
  enrolled = true,
): MockStaff {
  return {
    id,
    email,
    name,
    status,
    mfaEnrolled: enrolled,
    roles: [assignment(roleName)],
    lastLoginAt: status === "ACTIVE" ? iso(Date.now() - 2 * HOUR) : null,
    createdAt: "2026-01-12T09:00:00.000Z",
    password: MOCK_PASSWORD,
    recoveryCodes: [`RECOVERY-${name.split(" ")[0].toUpperCase()}`, "RECOVERY-BACKUP"],
  };
}

const staff: MockStaff[] = [
  makeStaff("10000000-0000-4000-8000-000000000001", "sa@dekhbhal.test", "Asha Rao", "SUPER_ADMIN"),
  makeStaff("10000000-0000-4000-8000-000000000002", "ops@dekhbhal.test", "Omar Shah", "OPS_MANAGER"),
  makeStaff("10000000-0000-4000-8000-000000000003", "ver@dekhbhal.test", "Vera Nair", "VERIFIER"),
  makeStaff("10000000-0000-4000-8000-000000000004", "sup@dekhbhal.test", "Sam Patel", "SUPPORT"),
  makeStaff("10000000-0000-4000-8000-000000000005", "fin@dekhbhal.test", "Farah Khan", "FINANCE"),
  makeStaff("10000000-0000-4000-8000-000000000006", "view@dekhbhal.test", "Vikram Desai", "VIEWER"),
  makeStaff("10000000-0000-4000-8000-000000000007", "disabled@dekhbhal.test", "Diya Sen", "SUPPORT", "DISABLED"),
  makeStaff("10000000-0000-4000-8000-000000000008", "invitee@dekhbhal.test", "Ira Menon", "VIEWER", "INVITED", false),
  makeStaff("10000000-0000-4000-8000-000000000009", "new@dekhbhal.test", "Nia Thomas", "VIEWER", "ACTIVE", false),
];

const invites: MockInvite[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    email: "invitee@dekhbhal.test",
    name: "Ira Menon",
    roles: [assignment("VIEWER")],
    expiresAt: iso(Date.now() + 48 * HOUR),
    status: "PENDING",
    invitedBy: "10000000-0000-4000-8000-000000000002",
    token: "preview-invite-token",
  },
  {
    id: "20000000-0000-4000-8000-000000000002",
    email: "past@dekhbhal.test",
    name: "Past Invite",
    roles: [assignment("SUPPORT")],
    expiresAt: "2026-02-01T09:00:00.000Z",
    status: "EXPIRED",
    invitedBy: "10000000-0000-4000-8000-000000000002",
    token: "expired-invite-token",
  },
];

const approvals: ApprovalRequest[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    type: "SUPER_ADMIN_GRANT",
    status: "PENDING",
    requestedBy: { id: "10000000-0000-4000-8000-000000000002", name: "Omar Shah" },
    requestedAt: iso(Date.now() - 5 * HOUR),
    reason: "Cover for leave",
    summary: "Grant Super Admin to Farah Khan",
    subject: {
      staffId: "10000000-0000-4000-8000-000000000005",
      assignments: [assignment("SUPER_ADMIN")],
    },
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    type: "REFUND",
    status: "PENDING",
    requestedBy: { id: "10000000-0000-4000-8000-000000000004", name: "Sam Patel" },
    requestedAt: iso(Date.now() - 26 * HOUR),
    reason: "Visit cancelled by the specialist",
    summary: "Refund 1200 for booking BK-1042",
    subject: { bookingId: "BK-1042", amount: 1200, currency: "INR" },
  },
  {
    id: "30000000-0000-4000-8000-000000000003",
    type: "PAYOUT",
    status: "APPROVED",
    requestedBy: { id: "10000000-0000-4000-8000-000000000002", name: "Omar Shah" },
    requestedAt: iso(Date.now() - 72 * HOUR),
    decidedBy: { id: "10000000-0000-4000-8000-000000000005", name: "Farah Khan" },
    decidedAt: iso(Date.now() - 70 * HOUR),
    summary: "Payout 8400 to specialist SP-204",
    subject: { specialistId: "SP-204", amount: 8400, currency: "INR" },
  },
];

const audit: AuditRecord[] = [
  {
    id: "40000000-0000-4000-8000-000000000001",
    at: iso(Date.now() - 5 * HOUR),
    actor: { id: "10000000-0000-4000-8000-000000000002", name: "Omar Shah" },
    action: "approval.request",
    entityType: "approval",
    entityId: "30000000-0000-4000-8000-000000000001",
    reason: "Cover for leave",
    before: null,
    after: { type: "SUPER_ADMIN_GRANT", staffId: "10000000-0000-4000-8000-000000000005" },
  },
  {
    id: "40000000-0000-4000-8000-000000000002",
    at: iso(Date.now() - 26 * HOUR),
    actor: { id: "10000000-0000-4000-8000-000000000004", name: "Sam Patel" },
    action: "refund.request",
    entityType: "booking",
    entityId: "BK-1042",
    reason: "Visit cancelled by the specialist",
    before: null,
    after: { amount: 1200, currency: "INR" },
  },
  {
    id: "40000000-0000-4000-8000-000000000003",
    at: iso(Date.now() - 70 * HOUR),
    actor: { id: "10000000-0000-4000-8000-000000000005", name: "Farah Khan" },
    action: "approval.approve",
    entityType: "approval",
    entityId: "30000000-0000-4000-8000-000000000003",
    reason: "Payout run checked",
    before: { status: "PENDING" },
    after: { status: "APPROVED" },
  },
  {
    id: "40000000-0000-4000-8000-000000000004",
    at: iso(Date.now() - 96 * HOUR),
    actor: { id: "10000000-0000-4000-8000-000000000001", name: "Asha Rao" },
    action: "invite.create",
    entityType: "invite",
    entityId: "20000000-0000-4000-8000-000000000001",
    reason: "Read-only cover for audit",
    before: null,
    after: { email: "invitee@dekhbhal.test", roles: ["VIEWER"] },
  },
];

const sessions = new Map<string, MockSession>();
const challenges = new Map<string, MockChallenge>();

function staffById(id: string) {
  return staff.find((item) => item.id === id);
}

function roleById(id: string) {
  return ROLES.find((role) => role.id === id);
}

function effectivePermissions(member: MockStaff): Permission[] {
  const granted = new Set<Permission>();
  const now = Date.now();
  for (const item of member.roles) {
    if (item.expiresAt && new Date(item.expiresAt).getTime() < now) continue;
    for (const permission of roleById(item.roleId)?.permissions ?? []) granted.add(permission);
  }
  return [...granted];
}

function hasPermission(member: MockStaff, permission: Permission) {
  return effectivePermissions(member).includes(permission);
}

function requireAuth(token?: string) {
  if (!token) fail(401, "UNAUTHORIZED", "Sign in required");
  const session = sessions.get(token);
  if (!session) fail(401, "SESSION_EXPIRED", "Your session has expired");
  if (new Date(session.absoluteExpiresAt).getTime() < Date.now()) {
    sessions.delete(token);
    fail(401, "SESSION_EXPIRED", "Your session has expired");
  }
  const member = staffById(session.userId);
  if (!member || member.status !== "ACTIVE") {
    sessions.delete(token);
    fail(401, "SESSION_EXPIRED", "Your session is no longer valid");
  }
  return { member, session };
}

function requirePermission(token: string | undefined, permission: Permission) {
  const auth = requireAuth(token);
  if (!hasPermission(auth.member, permission)) fail(403, "FORBIDDEN", "Permission required", `This action needs ${permission}.`);
  return auth;
}

function requireAnyPermission(token: string | undefined, permissions: Permission[]) {
  const auth = requireAuth(token);
  if (!permissions.some((permission) => hasPermission(auth.member, permission))) {
    fail(403, "FORBIDDEN", "Permission required", `This action needs one of: ${permissions.join(", ")}.`);
  }
  return auth;
}

function publicStaff(member: MockStaff): StaffUser {
  return {
    id: member.id,
    email: member.email,
    name: member.name,
    status: member.status,
    mfaEnrolled: member.mfaEnrolled,
    roles: member.roles,
    lastLoginAt: member.lastLoginAt,
    createdAt: member.createdAt,
  };
}

function publicInvite(invite: MockInvite): Invite {
  return {
    id: invite.id,
    email: invite.email,
    name: invite.name,
    roles: invite.roles,
    expiresAt: invite.expiresAt,
    status: invite.status,
    invitedBy: invite.invitedBy,
  };
}

function staffRef(member: MockStaff): Schemas["StaffRef"] {
  return { id: member.id, name: member.name };
}

function activeSuperAdmins() {
  return staff.filter((item) => item.status === "ACTIVE" && item.roles.some((role) => role.roleId === ROLE_IDS.SUPER_ADMIN));
}

function writeAudit(
  actor: MockStaff,
  action: string,
  entityType: string,
  entityId: string,
  reason?: string | null,
  before?: Record<string, unknown> | null,
  after?: Record<string, unknown> | null,
) {
  audit.unshift({
    id: randomUUID(),
    at: new Date().toISOString(),
    actor: staffRef(actor),
    action,
    entityType,
    entityId,
    reason: reason ?? null,
    before: before ?? null,
    after: after ?? null,
  });
}

function pageOf<T>(items: T[], query: PageQuery) {
  const size = Math.min(100, Math.max(1, Math.trunc(query.size ?? 25)));
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / size);
  const page = Math.min(Math.max(0, Math.trunc(query.page ?? 0)), Math.max(0, totalPages - 1));
  return {
    items: items.slice(page * size, page * size + size),
    page,
    size,
    totalItems,
    totalPages,
  };
}

function sorted<T>(items: T[], sort: string | undefined, allowed: string[], fallback: string) {
  const [field, direction] = (sort ?? fallback).split(",");
  if (!allowed.includes(field)) return items;
  const factor = direction === "asc" ? 1 : -1;
  return [...items].sort((a, b) => {
    const left = String((a as Record<string, unknown>)[field] ?? "");
    const right = String((b as Record<string, unknown>)[field] ?? "");
    return factor * left.localeCompare(right);
  });
}

function newChallenge(member: MockStaff): MfaChallenge {
  const token = randomUUID();
  const expiresAt = Date.now() + 10 * 60 * 1000;
  challenges.set(token, {
    userId: member.id,
    enrollmentRequired: !member.mfaEnrolled,
    expiresAt,
  });
  return {
    mfaToken: token,
    mfaEnrollmentRequired: !member.mfaEnrolled,
    mfaTokenExpiresAt: iso(expiresAt),
  };
}

function challengeFor(token: string): MockChallenge {
  const challenge = challenges.get(token);
  if (!challenge || challenge.expiresAt < Date.now()) {
    challenges.delete(token);
    fail(401, "MFA_CHALLENGE_EXPIRED", "Your sign-in attempt expired", "Start signing in again.");
  }
  return challenge;
}

function newSession(member: MockStaff): Session {
  const token = randomUUID();
  const now = Date.now();
  const session: MockSession = {
    userId: member.id,
    idleExpiresAt: iso(now + 8 * HOUR),
    absoluteExpiresAt: iso(now + 12 * HOUR),
  };
  sessions.set(token, session);
  return { sessionToken: token, ...session };
}

function recoveryCodes() {
  return Array.from({ length: 10 }, () => `RECOVER-${randomBytes(3).toString("hex").toUpperCase()}`);
}

function staffPage(query: StaffQuery) {
  let items = staff.filter((member) => {
    if (query.status && member.status !== query.status) return false;
    if (query.roleId && !member.roles.some((role) => role.roleId === query.roleId)) return false;
    if (query.q) {
      const term = query.q.toLowerCase();
      if (!member.name.toLowerCase().includes(term) && !member.email.toLowerCase().includes(term)) return false;
    }
    return true;
  });
  items = sorted(items, query.sort, ["name", "email", "status", "createdAt"], "createdAt,desc");
  const page = pageOf(items, query);
  return { ...page, items: page.items.map(publicStaff) };
}

function invitePage(query: InviteQuery) {
  const items = invites
    .filter((invite) => !query.status || invite.status === query.status)
    .sort((a, b) => b.expiresAt.localeCompare(a.expiresAt));
  const page = pageOf(items, query);
  return { ...page, items: page.items.map(publicInvite) };
}

function approvalPage(query: ApprovalQuery, viewer: MockStaff) {
  const items = approvals
    .filter((item) => !query.status || item.status === query.status)
    .filter((item) => !query.type || item.type === query.type)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))
    .map((item) => ({ ...item, canDecide: canDecide(viewer, item) }));
  return pageOf(items, query);
}

function approvalPermission(type: ApprovalType): Permission {
  if (type === "REFUND") return "refund:approve";
  if (type === "PAYOUT") return "payout:approve";
  return "staff:manage";
}

function canDecide(viewer: MockStaff, item: ApprovalRequest) {
  return item.status === "PENDING" && item.requestedBy.id !== viewer.id && hasPermission(viewer, approvalPermission(item.type));
}

function auditPage(query: AuditQuery, viewer: MockStaff) {
  const seesAll = hasPermission(viewer, "audit:view");
  const actorId = seesAll ? query.actorId : viewer.id;
  const from = query.from ? new Date(query.from).getTime() : undefined;
  const to = query.to ? new Date(query.to).getTime() : undefined;
  const items = audit
    .filter((record) => !actorId || record.actor.id === actorId)
    .filter((record) => !query.entityType || record.entityType === query.entityType)
    .filter((record) => !query.entityId || record.entityId === query.entityId)
    .filter((record) => !query.action || record.action === query.action)
    .filter((record) => from === undefined || new Date(record.at).getTime() >= from)
    .filter((record) => to === undefined || new Date(record.at).getTime() <= to)
    .sort((a, b) => b.at.localeCompare(a.at));
  return pageOf(items, query);
}

function parseBody<T>(body: unknown): T {
  return (body ?? {}) as T;
}

function auditEntity(name: string) {
  const member = staff.find((item) => item.email.toLowerCase() === name.toLowerCase());
  if (!member) fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
  return member;
}

/** Contract-shaped local API. Server-only; never shipped to the browser. */
export async function mockRequest<T>(method: string, path: string, body: unknown, token?: string): Promise<T> {
  const url = new URL(path, "http://mock.local");
  const methodName = method.toUpperCase();
  let route = `${methodName} ${url.pathname}`;
  if (methodName === "GET" && /^\/staff\/[^/]+$/.test(url.pathname)) route = "GET /staff/{id}";
  if (methodName === "PATCH" && /^\/staff\/[^/]+$/.test(url.pathname)) route = "PATCH /staff/{id}";
  if (methodName === "PUT" && /^\/staff\/[^/]+\/roles$/.test(url.pathname)) route = "PUT /staff/{id}/roles";
  if (methodName === "DELETE" && /^\/invites\/[^/]+$/.test(url.pathname)) route = "DELETE /invites/{id}";
  if (methodName === "POST" && /^\/approvals\/[^/]+\/approve$/.test(url.pathname)) route = "POST /approvals/{id}/approve";
  if (methodName === "POST" && /^\/approvals\/[^/]+\/reject$/.test(url.pathname)) route = "POST /approvals/{id}/reject";
  const routeParam = (prefix: string, suffix = "") => {
    const match = url.pathname.match(new RegExp(`^${prefix}/([^/]+)${suffix}$`));
    return match?.[1];
  };

  switch (route) {
    case "POST /auth/login": {
      const input = parseBody<Schemas["LoginRequest"]>(body);
      const member = auditEntity(input.email ?? "");
      if (member.password !== input.password || member.status !== "ACTIVE") {
        fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
      }
      return newChallenge(member) as T;
    }

    case "POST /auth/accept-invite": {
      const input = parseBody<Schemas["AcceptInviteRequest"]>(body);
      if ((input.password ?? "").length < 12) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: "password", message: "Use at least 12 characters" },
        ]);
      }
      const invite = invites.find((item) => item.token === input.inviteToken);
      if (!invite || invite.status !== "PENDING" || new Date(invite.expiresAt).getTime() < Date.now()) {
        fail(410, "INVITE_INVALID", "Invite is no longer valid", "Ask a Super Admin for a new invite.");
      }
      let member = staff.find((item) => item.email === invite.email);
      if (!member) {
        member = makeStaff(randomUUID(), invite.email, invite.name, "VIEWER", "INVITED", false);
        staff.push(member);
      }
      member.status = "ACTIVE";
      member.name = invite.name;
      member.roles = invite.roles;
      member.mfaEnrolled = false;
      invite.status = "ACCEPTED";
      writeAudit(member, "invite.accept", "invite", invite.id, "Invite accepted");
      return newChallenge(member) as T;
    }

    case "POST /auth/mfa/enroll": {
      const input = parseBody<Schemas["MfaEnrollRequest"]>(body);
      const challenge = challengeFor(input.mfaToken);
      const member = staffById(challenge.userId);
      if (!member) fail(401, "MFA_CHALLENGE_EXPIRED", "Your sign-in attempt expired");
      if (member.mfaEnrolled) fail(401, "MFA_ALREADY_ENROLLED", "An authenticator is already enrolled");
      const secret = Array.from({ length: 16 }, () => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[randomBytes(1)[0] % 32]).join("");
      challenge.secret = secret;
      const label = encodeURIComponent(`Dekh-Bhal Admin:${member.email}`);
      return {
        secret,
        otpauthUri: `otpauth://totp/${label}?secret=${secret}&issuer=Dekh-Bhal`,
      } satisfies MfaEnrollment as T;
    }

    case "POST /auth/mfa/confirm": {
      const input = parseBody<Schemas["MfaConfirmRequest"]>(body);
      const challenge = challengeFor(input.mfaToken);
      if (input.code !== MOCK_CODE) fail(401, "MFA_INVALID", "That code is not valid");
      const member = staffById(challenge.userId);
      if (!member) fail(401, "MFA_CHALLENGE_EXPIRED", "Your sign-in attempt expired");
      member.mfaEnrolled = true;
      member.recoveryCodes = recoveryCodes();
      challenges.delete(input.mfaToken);
      writeAudit(member, "auth.mfa.enroll", "staff", member.id, "Authenticator enrolled");
      return { ...newSession(member), recoveryCodes: member.recoveryCodes } satisfies SessionWithRecovery as T;
    }

    case "POST /auth/mfa": {
      const input = parseBody<Schemas["MfaVerifyRequest"]>(body);
      const challenge = challengeFor(input.mfaToken);
      if (challenge.enrollmentRequired) fail(401, "MFA_ENROLLMENT_REQUIRED", "Set up an authenticator first");
      const member = staffById(challenge.userId);
      if (!member) fail(401, "MFA_CHALLENGE_EXPIRED", "Your sign-in attempt expired");
      const recoveryIndex = input.recoveryCode ? member.recoveryCodes.indexOf(input.recoveryCode) : -1;
      if (input.code !== MOCK_CODE && recoveryIndex === -1) fail(401, "MFA_INVALID", "That code is not valid");
      if (recoveryIndex >= 0) member.recoveryCodes.splice(recoveryIndex, 1);
      member.lastLoginAt = new Date().toISOString();
      challenges.delete(input.mfaToken);
      return newSession(member) as T;
    }

    case "POST /auth/logout": {
      if (token) sessions.delete(token);
      return undefined as T;
    }

    case "GET /me": {
      const { member, session } = requireAuth(token);
      return {
        id: member.id,
        email: member.email,
        name: member.name,
        roles: member.roles,
        permissions: effectivePermissions(member),
        session: { sessionToken: token ?? "", ...session },
      } satisfies Me as T;
    }

    case "GET /staff": {
      requirePermission(token, "staff:manage");
      return staffPage({
        page: url.searchParams.has("page") ? Number(url.searchParams.get("page")) : undefined,
        size: url.searchParams.has("size") ? Number(url.searchParams.get("size")) : undefined,
        sort: url.searchParams.get("sort") ?? undefined,
        q: url.searchParams.get("q") ?? undefined,
        status: (url.searchParams.get("status") as StaffStatus | null) ?? undefined,
        roleId: url.searchParams.get("roleId") ?? undefined,
      }) as T;
    }

    case "GET /roles": {
      requirePermission(token, "staff:manage");
      return ROLES as T;
    }

    case "GET /invites": {
      requirePermission(token, "staff:manage");
      return invitePage({
        page: url.searchParams.has("page") ? Number(url.searchParams.get("page")) : undefined,
        size: url.searchParams.has("size") ? Number(url.searchParams.get("size")) : undefined,
        sort: url.searchParams.get("sort") ?? undefined,
        status: (url.searchParams.get("status") as InviteStatus | null) ?? undefined,
      }) as T;
    }

    case "GET /approvals": {
      const { member } = requireAuth(token);
      return approvalPage(
        {
          page: url.searchParams.has("page") ? Number(url.searchParams.get("page")) : undefined,
          size: url.searchParams.has("size") ? Number(url.searchParams.get("size")) : undefined,
          sort: url.searchParams.get("sort") ?? undefined,
          status: (url.searchParams.get("status") as ApprovalStatus | null) ?? undefined,
          type: (url.searchParams.get("type") as ApprovalType | null) ?? undefined,
        },
        member,
      ) as T;
    }

    case "GET /audit": {
      const { member } = requireAnyPermission(token, ["audit:view", "audit:view_own"]);
      return auditPage(
        {
          page: url.searchParams.has("page") ? Number(url.searchParams.get("page")) : undefined,
          size: url.searchParams.has("size") ? Number(url.searchParams.get("size")) : undefined,
          sort: url.searchParams.get("sort") ?? undefined,
          actorId: url.searchParams.get("actorId") ?? undefined,
          entityType: url.searchParams.get("entityType") ?? undefined,
          entityId: url.searchParams.get("entityId") ?? undefined,
          action: url.searchParams.get("action") ?? undefined,
          from: url.searchParams.get("from") ?? undefined,
          to: url.searchParams.get("to") ?? undefined,
        },
        member,
      ) as T;
    }

    case "POST /invites": {
      const { member } = requirePermission(token, "staff:manage");
      const input = parseBody<Schemas["CreateInviteRequest"]>(body);
      if (!input.email || !input.name || !input.roles?.length) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: !input.email ? "email" : !input.name ? "name" : "roles", message: "Required" },
        ]);
      }
      if (input.roles.some((role) => role.roleId === ROLE_IDS.SUPER_ADMIN)) {
        const request: ApprovalRequest = {
          id: randomUUID(),
          type: "SUPER_ADMIN_GRANT",
          status: "PENDING",
          requestedBy: staffRef(member),
          requestedAt: new Date().toISOString(),
          summary: `Invite ${input.email} with Super Admin`,
          subject: { email: input.email, name: input.name, assignments: input.roles },
        };
        approvals.unshift(request);
        writeAudit(member, "invite.request", "invite", request.id, "Super Admin invite needs approval");
        return request as T;
      }
      const invite: MockInvite = {
        id: randomUUID(),
        email: input.email,
        name: input.name,
        roles: input.roles,
        expiresAt: iso(Date.now() + 72 * HOUR),
        status: "PENDING",
        invitedBy: member.id,
        token: randomUUID(),
      };
      invites.unshift(invite);
      writeAudit(member, "invite.create", "invite", invite.id, undefined, null, {
        email: invite.email,
        roles: invite.roles.map((role) => role.roleName),
      });
      return publicInvite(invite) as T;
    }

    case "DELETE /invites/{id}": {
      const { member } = requirePermission(token, "staff:manage");
      const id = routeParam("\\/invites");
      const invite = invites.find((item) => item.id === id);
      if (!invite) fail(404, "NOT_FOUND", "Invite not found");
      if (invite.status !== "PENDING") fail(409, "INVITE_NOT_PENDING", "Only pending invites can be revoked");
      invite.status = "REVOKED";
      writeAudit(member, "invite.revoke", "invite", invite.id, "Invite revoked");
      return undefined as T;
    }

    case "GET /staff/{id}": {
      requirePermission(token, "staff:manage");
      const id = routeParam("\\/staff");
      const target = staffById(id ?? "");
      if (!target) fail(404, "NOT_FOUND", "Staff member not found");
      return publicStaff(target) as T;
    }

    case "PATCH /staff/{id}": {
      const { member } = requirePermission(token, "staff:manage");
      const id = routeParam("\\/staff");
      const target = staffById(id ?? "");
      if (!target) fail(404, "NOT_FOUND", "Staff member not found");
      const input = parseBody<Schemas["StaffStatusRequest"]>(body);
      if (!input.reason || input.reason.trim().length < 3) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: "reason", message: "Add a reason of at least 3 characters" },
        ]);
      }
      if (input.status === "DISABLED" && target.roles.some((role) => role.roleId === ROLE_IDS.SUPER_ADMIN)) {
        if (activeSuperAdmins().length <= 1) fail(409, "LAST_SUPER_ADMIN", "At least one active Super Admin is required");
      }
      const before = { status: target.status };
      target.status = input.status;
      if (input.status === "DISABLED") {
        for (const [sessionToken, session] of sessions) {
          if (session.userId === target.id) sessions.delete(sessionToken);
        }
      }
      writeAudit(member, input.status === "DISABLED" ? "staff.disable" : "staff.enable", "staff", target.id, input.reason, before, { status: target.status });
      return publicStaff(target) as T;
    }

    case "PUT /staff/{id}/roles": {
      const { member } = requirePermission(token, "staff:manage");
      const id = routeParam("\\/staff", "\\/roles");
      const target = staffById(id ?? "");
      if (!target) fail(404, "NOT_FOUND", "Staff member not found");
      if (target.id === member.id) fail(409, "SELF_ROLE_CHANGE", "You cannot change your own roles");
      const input = parseBody<Schemas["SetRolesRequest"]>(body);
      if (!input.reason || input.reason.trim().length < 3) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: "reason", message: "Add a reason of at least 3 characters" },
        ]);
      }
      if (input.assignments.some((role) => !roleById(role.roleId))) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: "assignments", message: "Unknown role" },
        ]);
      }
      const grantsSuperAdmin = input.assignments.some((role) => role.roleId === ROLE_IDS.SUPER_ADMIN);
      const alreadySuperAdmin = target.roles.some((role) => role.roleId === ROLE_IDS.SUPER_ADMIN);
      if (grantsSuperAdmin && !alreadySuperAdmin) {
        const request: ApprovalRequest = {
          id: randomUUID(),
          type: "SUPER_ADMIN_GRANT",
          status: "PENDING",
          requestedBy: staffRef(member),
          requestedAt: new Date().toISOString(),
          reason: input.reason,
          summary: `Grant Super Admin to ${target.name}`,
          subject: { staffId: target.id, assignments: input.assignments },
        };
        approvals.unshift(request);
        writeAudit(member, "approval.request", "approval", request.id, input.reason, null, {
          type: "SUPER_ADMIN_GRANT",
          staffId: target.id,
        });
        return request as T;
      }
      if (alreadySuperAdmin && !grantsSuperAdmin && activeSuperAdmins().length <= 1) {
        fail(409, "LAST_SUPER_ADMIN", "At least one active Super Admin is required");
      }
      const before = { roles: target.roles.map((role) => role.roleName) };
      target.roles = input.assignments.map((role) => ({
        roleId: role.roleId,
        roleName: roleById(role.roleId)?.name,
        expiresAt: role.expiresAt ?? null,
      }));
      writeAudit(member, "staff.role.set", "staff", target.id, input.reason, before, {
        roles: target.roles.map((role) => role.roleName),
      });
      return publicStaff(target) as T;
    }

    case "POST /approvals/{id}/approve":
    case "POST /approvals/{id}/reject": {
      const { member } = requireAuth(token);
      const id = routeParam("\\/approvals", "\\/(approve|reject)");
      const decision = url.pathname.endsWith("/approve") ? "approve" : "reject";
      const input = parseBody<Schemas["DecisionRequest"] & Schemas["RejectRequest"]>(body);
      const request = approvals.find((item) => item.id === id);
      if (!request) fail(404, "NOT_FOUND", "Approval request not found");
      if (request.status !== "PENDING") fail(409, "ALREADY_DECIDED", "This request has already been decided");
      if (request.requestedBy.id === member.id) fail(409, "SELF_APPROVAL", "You cannot decide your own request");
      if (!hasPermission(member, approvalPermission(request.type))) {
        fail(403, "FORBIDDEN", "Permission required", `This request needs ${approvalPermission(request.type)}.`);
      }
      if (decision === "reject" && (!input.note || input.note.trim().length < 3)) {
        fail(422, "VALIDATION_FAILED", "Validation failed", undefined, [
          { field: "note", message: "Add a note of at least 3 characters" },
        ]);
      }
      if (decision === "approve" && request.type === "SUPER_ADMIN_GRANT") {
        const subject = request.subject as { staffId?: string; email?: string; name?: string; assignments?: RoleAssignment[] } | undefined;
        if (subject?.staffId && subject.assignments) {
          const target = staffById(subject.staffId);
          if (target) target.roles = subject.assignments;
        }
      }
      request.status = decision === "approve" ? "APPROVED" : "REJECTED";
      request.decidedBy = staffRef(member);
      request.decidedAt = new Date().toISOString();
      request.decisionNote = input.note ?? null;
      writeAudit(member, `approval.${decision}`, "approval", request.id, input.note ?? request.reason, { status: "PENDING" }, { status: request.status });
      return { ...request, canDecide: false } as T;
    }

    default:
      fail(404, "NOT_FOUND", "Not found", `No mock route for ${route}`);
  }
}
