import { ROLE_PRESETS, ALL_PERMISSIONS, type Permission, type RoleName } from "@/lib/auth/permissions";
import { failedPayoutItems, moneyRequest, onApprovalDecided, type MoneyCtx } from "./mock-money";
import { opsRequest } from "./mock-ops";
import { ApiProblem } from "./problem";
import type { components } from "./schema";

type Schemas = components["schemas"];

/**
 * Contract-shaped in-memory mock (openapi-admin v0.4). Dev only, reset with the
 * server process. All fixtures are synthetic; no real personal data.
 */

const PASSWORD = "preview-pass-123";
const MFA_CODE = "123456";
const CHALLENGE_TTL_SECONDS = 300;

const ROLE_IDS: Record<RoleName, string> = {
  SUPER_ADMIN: "00000000-0000-4000-8000-000000000001",
  OPS_MANAGER: "00000000-0000-4000-8000-000000000002",
  VERIFIER: "00000000-0000-4000-8000-000000000003",
  SUPPORT: "00000000-0000-4000-8000-000000000004",
  FINANCE: "00000000-0000-4000-8000-000000000005",
  VIEWER: "00000000-0000-4000-8000-000000000006",
};

const STAFF = {
  sa: "10000000-0000-4000-8000-000000000001",
  ops: "10000000-0000-4000-8000-000000000002",
  ver: "10000000-0000-4000-8000-000000000003",
  sup: "10000000-0000-4000-8000-000000000004",
  fin: "10000000-0000-4000-8000-000000000005",
  view: "10000000-0000-4000-8000-000000000006",
  disabled: "10000000-0000-4000-8000-000000000007",
  invitee: "10000000-0000-4000-8000-000000000008",
  fresh: "10000000-0000-4000-8000-000000000009",
  sup2: "10000000-0000-4000-8000-000000000010",
} as const;

type MockStaff = {
  id: string;
  email: string;
  name: string;
  status: Schemas["StaffResponse"]["status"];
  password: string | null;
  roleNames: RoleName[];
  recoveryCodes: string[];
  lastLoginAt: string | null;
  createdAt: string;
};

type MockInvite = {
  id: string;
  email: string;
  token: string;
  status: Schemas["InviteSummary"]["status"];
  expiresAt: string;
  createdAt: string;
  staffId: string;
};

type MockApproval = Schemas["ApprovalResponse"] & { subject: Record<string, unknown> };

function recoveryCodes(prefix: string) {
  return Array.from({ length: 10 }, (_, i) => `${prefix}-${String(i + 1).padStart(2, "0")}`);
}

function makeStaff(
  id: string,
  email: string,
  name: string,
  role: RoleName,
  status: MockStaff["status"],
  createdAt: string,
  password: string | null = PASSWORD,
): MockStaff {
  return {
    id,
    email,
    name,
    status,
    password,
    roleNames: [role],
    recoveryCodes: recoveryCodes(name.split(" ")[0]?.toUpperCase() ?? "MOCK"),
    lastLoginAt: status === "ACTIVE" ? "2026-12-10T09:30:00Z" : null,
    createdAt,
  };
}

const staff: MockStaff[] = [
  makeStaff(STAFF.sa, "sa@dekhbhal.test", "Asha Rao", "SUPER_ADMIN", "ACTIVE", "2026-01-05T10:00:00Z"),
  makeStaff(STAFF.ops, "ops@dekhbhal.test", "Omar Shah", "OPS_MANAGER", "ACTIVE", "2026-01-06T10:00:00Z"),
  makeStaff(STAFF.ver, "ver@dekhbhal.test", "Vera Nair", "VERIFIER", "ACTIVE", "2026-01-07T10:00:00Z"),
  makeStaff(STAFF.sup, "sup@dekhbhal.test", "Sam Patel", "SUPPORT", "ACTIVE", "2026-01-08T10:00:00Z"),
  makeStaff(STAFF.fin, "fin@dekhbhal.test", "Farah Khan", "FINANCE", "ACTIVE", "2026-01-09T10:00:00Z"),
  makeStaff(STAFF.view, "view@dekhbhal.test", "Vikram Mehta", "VIEWER", "ACTIVE", "2026-01-12T10:00:00Z"),
  makeStaff(STAFF.disabled, "disabled@dekhbhal.test", "Devika Iyer", "VIEWER", "DISABLED", "2026-01-13T10:00:00Z"),
  makeStaff(STAFF.invitee, "invitee@dekhbhal.test", "Ira Menon", "VIEWER", "INVITED", "2026-12-10T10:00:00Z", null),
  makeStaff(STAFF.fresh, "fresh@dekhbhal.test", "Nia Thomas", "VIEWER", "ACTIVE", "2026-12-11T10:00:00Z"),
  // Second Support account for phase 3+ e2e; phase 1 e2e changes Sam Patel's roles.
  makeStaff(STAFF.sup2, "support2@dekhbhal.test", "Sunil Rao", "SUPPORT", "ACTIVE", "2026-12-12T10:00:00Z"),
];

const invites: MockInvite[] = [
  {
    id: "20000000-0000-4000-8000-000000000001",
    email: "invitee@dekhbhal.test",
    token: "preview-invite-token",
    status: "PENDING",
    expiresAt: new Date(Date.now() + 72 * 3600_000).toISOString(),
    createdAt: "2026-12-10T10:00:00Z",
    staffId: STAFF.invitee,
  },
];

const approvals: MockApproval[] = [
  {
    id: "30000000-0000-4000-8000-000000000001",
    type: "SUPER_ADMIN_GRANT",
    status: "PENDING",
    requestedBy: STAFF.ops,
    requestedAt: "2026-12-11T08:00:00Z",
    decidedBy: null,
    decidedAt: null,
    summary: "Grant Super Admin to Farah Khan",
    reason: "Cover for planned SA leave",
    decisionNote: null,
    subject: { staffId: STAFF.fin },
  },
  {
    id: "30000000-0000-4000-8000-000000000002",
    type: "REFUND",
    status: "PENDING",
    requestedBy: STAFF.ops,
    requestedAt: "2026-12-11T09:00:00Z",
    decidedBy: null,
    decidedAt: null,
    summary: "Refund 1200 for booking BK-1042",
    reason: "Visit did not take place",
    decisionNote: null,
    subject: { bookingId: "BK-1042", amount: "1200" },
  },
];

let auditSeq = 0;
const audit: Schemas["AuditResponse"][] = [
  seedAudit("staff", STAFF.sa, STAFF.sa, "staff.create", null, "ACTIVE", null, "2026-01-05T10:00:00Z"),
  seedAudit("invite", invites[0].id, STAFF.sa, "invite.create", null, "PENDING", "Onboarding", "2026-12-10T10:00:00Z"),
  seedAudit("approval", approvals[0].id, STAFF.ops, "approval.request", null, "PENDING", "Cover for planned SA leave", "2026-12-11T08:00:00Z"),
  seedAudit("approval", approvals[1].id, STAFF.ops, "approval.request", null, "PENDING", "Visit did not take place", "2026-12-11T09:00:00Z"),
  seedAudit("booking", "40000000-0000-4000-8000-000000000001", STAFF.sup, "booking.assign", "REQUESTED", "ASSIGNED", "Manual rescue", "2026-12-11T10:00:00Z"),
];

function seedAudit(
  entityType: string,
  entityId: string | null,
  actorId: string | null,
  action: string,
  previousStatus: string | null,
  newStatus: string | null,
  reason: string | null,
  createdAt: string,
): Schemas["AuditResponse"] {
  return {
    id: ++auditSeq,
    entityType,
    entityId,
    actorId,
    actorStaffId: actorId,
    action,
    previousStatus,
    newStatus,
    reason,
    notes: null,
    createdAt,
  };
}

const sessions = new Map<string, string>();
const challenges = new Map<string, { staffId: string; expiresAt: number }>();
let tokenSeq = 0;

function fail(status: number, code: string, title: string, detail?: string): never {
  throw new ApiProblem({ status, code, title, detail });
}

function permissionsOf(member: MockStaff): Permission[] {
  if (member.roleNames.includes("SUPER_ADMIN")) return [...ALL_PERMISSIONS];
  const granted = new Set<Permission>();
  for (const role of member.roleNames) {
    for (const permission of ROLE_PRESETS[role].permissions) granted.add(permission);
  }
  return [...granted];
}

function meOf(member: MockStaff): Schemas["MeResponse"] {
  return {
    id: member.id,
    email: member.email,
    name: member.name,
    roles: [...member.roleNames],
    permissions: permissionsOf(member),
  };
}

function publicStaff(member: MockStaff): Schemas["StaffResponse"] {
  return {
    id: member.id,
    email: member.email,
    name: member.name,
    status: member.status,
    roles: [...member.roleNames],
    lastLoginAt: member.lastLoginAt,
    createdAt: member.createdAt,
  };
}

function writeAudit(
  actor: MockStaff,
  entityType: string,
  entityId: string,
  action: string,
  previousStatus: string | null,
  newStatus: string | null,
  reason: string | null = null,
) {
  audit.push(seedAudit(entityType, entityId, actor.id, action, previousStatus, newStatus, reason, new Date().toISOString()));
}

function requireStaff(token?: string): MockStaff {
  const id = token ? sessions.get(token) : undefined;
  const member = id ? staff.find((item) => item.id === id) : undefined;
  if (!member || member.status === "DISABLED") fail(401, "SESSION_INVALID", "Session is missing, expired or revoked");
  return member!;
}

function requirePermission(token: string | undefined, permission: Permission): MockStaff {
  const member = requireStaff(token);
  if (!permissionsOf(member).includes(permission)) {
    fail(403, "FORBIDDEN", "This action needs a permission you do not hold");
  }
  return member;
}

function staffById(id: string) {
  return staff.find((item) => item.id === id);
}

function roleById(id: string): { name: RoleName; permissions: Permission[] } | undefined {
  const name = (Object.entries(ROLE_IDS) as [RoleName, string][]).find(([, rid]) => rid === id)?.[0];
  return name ? { name, permissions: ROLE_PRESETS[name].permissions } : undefined;
}

function assertGrantable(actor: MockStaff, roleIds: string[]) {
  const held = new Set(permissionsOf(actor));
  for (const roleId of roleIds) {
    const role = roleById(roleId);
    if (!role) fail(422, "UNKNOWN_ROLE", "Unprocessable", "One of the roles does not exist");
    if (!role.permissions.every((permission) => held.has(permission))) {
      fail(422, "PRIVILEGE_ESCALATION", "Unprocessable", "You can only grant permissions you already hold");
    }
  }
}

function activeSuperAdmins() {
  return staff.filter((item) => item.status === "ACTIVE" && item.roleNames.includes("SUPER_ADMIN"));
}

function paginate<T>(items: T[], params: URLSearchParams) {
  const page = Math.max(0, Number.parseInt(params.get("page") ?? "0", 10) || 0);
  const size = Math.min(200, Math.max(1, Number.parseInt(params.get("size") ?? "20", 10) || 20));
  return { items: items.slice(page * size, page * size + size), total: items.length, page, size };
}

const TYPE_PERMISSION: Record<Schemas["ApprovalResponse"]["type"], Permission> = {
  SUPER_ADMIN_GRANT: "staff:manage",
  SPECIALIST_SUSPENSION: "specialist:suspend",
  REFUND: "refund:approve",
  PAYOUT: "payout:approve",
};


// ---- Phase 2 stores (verification, specialists, catalog, metrics) ----

const dayMs = 24 * 3600_000;
const daysFromNow = (n: number) => new Date(Date.now() + n * dayMs).toISOString();
const daysAgo = (n: number) => new Date(Date.now() - n * dayMs).toISOString();

type MockFile = { id: string; side: string; mimeType: string; sizeBytes: number; scanStatus: string };
type MockDoc = {
  id: string; docTypeId: number; docTypeCode: string; docTypeName: string; tier: number;
  last4: string | null; issuedDate: string | null; expiryDate: string | null;
  status: Schemas["CaseDocument"]["status"]; current: boolean; version: number;
  rejectionReasonCode: string | null; rejectionReason: string | null;
  submittedAt: string; files: MockFile[];
};
type MockSpecialist = {
  id: string; name: string; suspended: boolean; categoryIds: number[];
  claim: { by: string; expiresAt: string } | null; documents: MockDoc[];
};

let fileSeq = 0;
let docSeq = 0;
function mockFile(side: string, mimeType = "image/png"): MockFile {
  return { id: `70000000-0000-4000-8000-${String(++fileSeq).padStart(12, "0")}`, side, mimeType, sizeBytes: 184320, scanStatus: "CLEAN" };
}
function mockDoc(partial: Partial<MockDoc> & Pick<MockDoc, "docTypeCode" | "docTypeName" | "tier" | "status">): MockDoc {
  return {
    id: `60000000-0000-4000-8000-${String(++docSeq).padStart(12, "0")}`,
    docTypeId: 1, last4: "4821", issuedDate: "2021-04-15", expiryDate: daysFromNow(365),
    current: true, version: 1, rejectionReasonCode: null, rejectionReason: null,
    submittedAt: daysAgo(2), files: [mockFile("FRONT")],
    ...partial,
  };
}

const specialists: MockSpecialist[] = [
  {
    id: "50000000-0000-4000-8000-000000000001", name: "Meera Joshi", suspended: false, categoryIds: [1], claim: null,
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "PENDING", submittedAt: daysAgo(3), files: [mockFile("FRONT"), mockFile("BACK")] }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "PENDING", submittedAt: daysAgo(3) }),
      mockDoc({ docTypeId: 3, docTypeCode: "POLICE", docTypeName: "Police Verification", tier: 2, status: "PENDING", submittedAt: daysAgo(2) }),
    ],
  },
  {
    id: "50000000-0000-4000-8000-000000000002", name: "Ravi Kumar", suspended: false, categoryIds: [1], claim: null,
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "APPROVED", expiryDate: daysFromNow(400) }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "PENDING", submittedAt: daysAgo(1) }),
      mockDoc({ docTypeId: 3, docTypeCode: "POLICE", docTypeName: "Police Verification", tier: 2, status: "PENDING", submittedAt: daysAgo(1) }),
    ],
  },
  {
    id: "50000000-0000-4000-8000-000000000003", name: "Sana Sheikh", suspended: false, categoryIds: [2],
    claim: { by: STAFF.ver, expiresAt: daysFromNow(0.01) },
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "APPROVED", expiryDate: daysFromNow(300) }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "APPROVED", expiryDate: daysFromNow(10) }),
      mockDoc({ docTypeId: 4, docTypeCode: "CERT", docTypeName: "Childcare Certificate", tier: 2, status: "PENDING", submittedAt: daysAgo(5) }),
    ],
  },
  {
    id: "50000000-0000-4000-8000-000000000004", name: "Tom George", suspended: true, categoryIds: [1],
    claim: { by: STAFF.ops, expiresAt: daysFromNow(0.01) },
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "REJECTED", version: 3, rejectionReasonCode: "BLURRED", rejectionReason: "Photo too blurry to read", submittedAt: daysAgo(4) }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "PENDING", submittedAt: daysAgo(4) }),
    ],
  },
  {
    id: "50000000-0000-4000-8000-000000000005", name: "Leela Menon", suspended: false, categoryIds: [3], claim: null,
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "APPROVED", expiryDate: daysFromNow(20) }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "APPROVED", expiryDate: daysFromNow(200) }),
      mockDoc({ docTypeId: 3, docTypeCode: "POLICE", docTypeName: "Police Verification", tier: 2, status: "APPROVED", expiryDate: daysFromNow(200) }),
    ],
  },
  {
    id: "50000000-0000-4000-8000-000000000006", name: "Arjun Bathija", suspended: true, categoryIds: [1], claim: null,
    documents: [
      mockDoc({ docTypeId: 1, docTypeCode: "GOV_ID", docTypeName: "Government ID", tier: 1, status: "APPROVED" }),
      mockDoc({ docTypeId: 2, docTypeCode: "ADDRESS", docTypeName: "Address Proof", tier: 1, status: "APPROVED" }),
    ],
  },
];

function onboardingStatusOf(spec: MockSpecialist): string {
  if (spec.suspended) return "SUSPENDED";
  const current = spec.documents.filter((doc) => doc.current);
  return current.every((doc) => doc.status === "APPROVED") && current.length > 0 ? "ELIGIBLE" : "IN_REVIEW";
}
function claimState(spec: MockSpecialist) {
  const expired = !spec.claim || new Date(spec.claim.expiresAt).getTime() < Date.now();
  return {
    claimedBy: expired ? null : spec.claim!.by,
    claimExpiresAt: expired ? null : spec.claim!.expiresAt,
    claimExpired: expired,
  };
}
function caseOf(spec: MockSpecialist): Schemas["CaseResponse"] {
  const state = claimState(spec);
  return {
    specialistId: spec.id,
    specialistName: spec.name,
    onboardingStatus: onboardingStatusOf(spec),
    claimedBy: state.claimedBy,
    claimedAt: spec.claim && !state.claimExpired ? daysAgo(0) : null,
    claimExpiresAt: state.claimExpiresAt,
    documents: spec.documents.map((doc) => ({
      id: doc.id, docTypeCode: doc.docTypeCode, docTypeName: doc.docTypeName, tier: doc.tier,
      last4: doc.last4, issuedDate: doc.issuedDate, expiryDate: doc.expiryDate,
      status: doc.status, current: doc.current, version: doc.version,
      rejectionReasonCode: doc.rejectionReasonCode as Schemas["CaseDocument"]["rejectionReasonCode"],
      rejectionReason: doc.rejectionReason,
    })),
  };
}

type MockPrice = { id: string; amount: string; currency: string; unit: "HOUR" | "VISIT" | "SHIFT"; commissionPercent: string; effectiveFrom: string; createdBy: string; createdAt: string };
type MockSub = { id: number; categoryId: number; code: string; name: string; description: string | null; durationMinutes: number | null; active: boolean; prices: MockPrice[] };
type MockCategory = { id: number; code: string; name: string; description: string | null; icon: string | null; requiresLicense: boolean; active: boolean; displayOrder: number | null; basePricePaise: number | null; priceUnit: string | null };

let priceSeq = 0;
function mockPrice(amount: string, effectiveFrom: string, unit: MockPrice["unit"] = "VISIT"): MockPrice {
  return { id: `80000000-0000-4000-8000-${String(++priceSeq).padStart(12, "0")}`, amount, currency: "INR", unit, commissionPercent: "15", effectiveFrom, createdBy: STAFF.sa, createdAt: effectiveFrom };
}
const categories: MockCategory[] = [
  { id: 1, code: "ELDER_CARE", name: "Elder Care", description: "Care at home for seniors", icon: null, requiresLicense: false, active: true, displayOrder: 1, basePricePaise: null, priceUnit: null },
  { id: 2, code: "CHILD_CARE", name: "Child Care", description: "Babysitting and childcare", icon: null, requiresLicense: true, active: true, displayOrder: 2, basePricePaise: null, priceUnit: null },
  { id: 3, code: "PHYSIO", name: "Physiotherapy", description: "Physio visits", icon: null, requiresLicense: true, active: false, displayOrder: 3, basePricePaise: null, priceUnit: null },
];
const subcategories: MockSub[] = [
  { id: 11, categoryId: 1, code: "COMPANIONSHIP", name: "Companionship", description: "Company and conversation", durationMinutes: 60, active: true, prices: [mockPrice("450.00", "2026-06-01T00:00:00Z"), mockPrice("500.00", "2026-11-01T00:00:00Z")] },
  { id: 12, categoryId: 1, code: "PERSONAL_CARE", name: "Personal Care", description: "Bathing, mobility and daily help", durationMinutes: 120, active: true, prices: [mockPrice("700.00", "2026-11-01T00:00:00Z", "HOUR")] },
  { id: 21, categoryId: 2, code: "BABYSITTING", name: "Babysitting", description: "Child supervision at home", durationMinutes: 180, active: true, prices: [mockPrice("350.00", "2026-11-01T00:00:00Z")] },
  { id: 31, categoryId: 3, code: "PHYSIO_VISIT", name: "Physiotherapy Visit", description: "Home physio session", durationMinutes: 45, active: false, prices: [] },
];
let nextCategoryId = 4;
let nextSubId = 32;
const requirements: Record<number, Schemas["RequirementItem"][]> = {
  1: [
    { docTypeId: 1, mandatory: true, validityMonths: 60 },
    { docTypeId: 2, mandatory: true, validityMonths: 12 },
    { docTypeId: 3, mandatory: false, validityMonths: null },
  ],
  2: [
    { docTypeId: 1, mandatory: true, validityMonths: 60 },
    { docTypeId: 4, mandatory: true, validityMonths: 24 },
  ],
  3: [],
};

function currentPrice(sub: MockSub): MockPrice | null {
  if (sub.prices.length === 0) return null;
  return [...sub.prices].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))[0];
}
function subView(sub: MockSub): Schemas["SubCategoryResponse"] {
  const price = currentPrice(sub);
  return {
    id: sub.id, categoryId: sub.categoryId, code: sub.code, name: sub.name,
    description: sub.description, durationMinutes: sub.durationMinutes, active: sub.active,
    currentPrice: price,
  };
}
function categoryView(category: MockCategory): Schemas["CategoryResponse"] {
  return {
    id: category.id, code: category.code, name: category.name, description: category.description,
    icon: category.icon, requiresLicense: category.requiresLicense, active: category.active,
    subCategories: subcategories.filter((sub) => sub.categoryId === category.id).map(subView),
  };
}

function approvalView(approval: MockApproval): Schemas["ApprovalResponse"] {
  return {
    id: approval.id,
    type: approval.type,
    status: approval.status,
    requestedBy: approval.requestedBy,
    requestedAt: approval.requestedAt,
    decidedBy: approval.decidedBy,
    decidedAt: approval.decidedAt,
    summary: approval.summary,
    reason: approval.reason,
    decisionNote: approval.decisionNote,
  };
}

const mockCtx: MoneyCtx = {
  fail,
  requirePermission,
  can: (actor, permission) => permissionsOf(actor as MockStaff).includes(permission),
  writeAudit: (actor, ...rest) => writeAudit(actor as MockStaff, ...rest),
  paginate,
  specialistStatus: (id) => {
    const spec = specialists.find((item) => item.id === id);
    return spec ? onboardingStatusOf(spec) : undefined;
  },
  extraAttention: failedPayoutItems,
  createApproval: (actor, type, summary, reason, subject) => {
    const approval: MockApproval = {
      id: `30000000-0000-4000-8000-${String(100 + ++tokenSeq).padStart(12, "0")}`,
      type, status: "PENDING", requestedBy: actor.id, requestedAt: new Date().toISOString(),
      decidedBy: null, decidedAt: null, summary, reason, decisionNote: null, subject,
    };
    approvals.push(approval);
    writeAudit(actor as MockStaff, "approval", approval.id, "approval.request", null, "PENDING", reason);
    return approval.id;
  },
};

async function mockRequestImpl<T>(
  method: string,
  path: string,
  body?: unknown,
  token?: string,
): Promise<T> {
  const url = new URL(path, "http://mock.local");
  const methodName = method.toUpperCase();
  let route = `${methodName} ${url.pathname}`;
  if (methodName === "DELETE" && /^\/staff\/[^/]+$/.test(url.pathname)) route = "DELETE /staff/{id}";
  if (methodName === "PUT" && /^\/staff\/[^/]+\/roles$/.test(url.pathname)) route = "PUT /staff/{id}/roles";
  if (methodName === "POST" && /^\/invites\/[^/]+\/revoke$/.test(url.pathname)) route = "POST /invites/{id}/revoke";
  if (methodName === "POST" && /^\/approvals\/[^/]+\/decision$/.test(url.pathname)) route = "POST /approvals/{id}/decision";
  if (methodName === "GET" && /^\/verification\/cases\/[^/]+$/.test(url.pathname)) route = "GET_CASE";
  if (methodName === "POST" && /^\/verification\/cases\/[^/]+\/claim$/.test(url.pathname)) route = "POST_CLAIM";
  if (methodName === "GET" && /^\/verification\/documents\/[^/]+\/files$/.test(url.pathname)) route = "GET_FILES";
  if (methodName === "POST" && /^\/verification\/documents\/[^/]+\/decision$/.test(url.pathname)) route = "POST_DOC_DECISION";
  if (methodName === "POST" && /^\/verification\/specialists\/[^/]+\/suspend$/.test(url.pathname)) route = "POST_SUSPEND";
  if (methodName === "POST" && /^\/verification\/specialists\/[^/]+\/reinstate$/.test(url.pathname)) route = "POST_REINSTATE";
  if (/^\/verification\/document-requirements\/\d+$/.test(url.pathname)) route = `${methodName}_REQUIREMENTS`;
  if (methodName === "PUT" && /^\/catalog\/categories\/\d+$/.test(url.pathname)) route = "PUT_CATEGORY";
  if (methodName === "POST" && /^\/catalog\/categories\/\d+\/(activate|deactivate)$/.test(url.pathname)) route = "POST_CATEGORY_TOGGLE";
  if (methodName === "POST" && /^\/catalog\/categories\/\d+\/subcategories$/.test(url.pathname)) route = "POST_SUBCATEGORY";
  if (methodName === "PUT" && /^\/catalog\/subcategories\/\d+$/.test(url.pathname)) route = "PUT_SUBCATEGORY";
  if (methodName === "POST" && /^\/catalog\/subcategories\/\d+\/(activate|deactivate)$/.test(url.pathname)) route = "POST_SUB_TOGGLE";
  if (/^\/catalog\/subcategories\/\d+\/prices$/.test(url.pathname)) route = `${methodName}_PRICES`;
  const input = (body ?? {}) as Record<string, unknown>;
  const param = (pattern: RegExp, group = 0) => url.pathname.match(pattern)?.[group + 1];

  switch (route) {
    case "POST /auth/login": {
      const member = staff.find((item) => item.email === input.email);
      if (!member || member.password !== input.password) fail(401, "INVALID_CREDENTIALS", "Email or password is incorrect");
      if (member.status === "DISABLED") fail(403, "STAFF_DISABLED", "Account disabled", "This account is disabled");
      const challengeToken = `mock-challenge-${++tokenSeq}`;
      challenges.set(challengeToken, { staffId: member.id, expiresAt: Date.now() + CHALLENGE_TTL_SECONDS * 1000 });
      return { mfaRequired: true, challengeToken, expiresInSeconds: CHALLENGE_TTL_SECONDS } as T;
    }

    case "POST /auth/mfa": {
      const challenge = challenges.get(String(input.token ?? ""));
      if (!challenge || challenge.expiresAt < Date.now()) fail(401, "CHALLENGE_INVALID", "Sign-in attempt expired");
      const member = staffById(challenge.staffId);
      if (!member) fail(401, "CHALLENGE_INVALID", "Sign-in attempt expired");
      const code = String(input.code ?? "");
      const recoveryAt = member.recoveryCodes.indexOf(code);
      if (code !== MFA_CODE && recoveryAt === -1) fail(401, "INVALID_CODE", "That code is not valid");
      if (recoveryAt >= 0) member.recoveryCodes.splice(recoveryAt, 1);
      challenges.delete(String(input.token));
      member.lastLoginAt = new Date().toISOString();
      const sessionToken = `mock-session-${++tokenSeq}`;
      sessions.set(sessionToken, member.id);
      return { token: sessionToken, me: meOf(member) } as T;
    }

    case "POST /auth/accept-invite": {
      const invite = invites.find((item) => item.token === input.token);
      if (!invite || invite.status !== "PENDING" || new Date(invite.expiresAt).getTime() < Date.now()) {
        fail(401, "INVITE_INVALID", "Invite is invalid, expired, used or revoked");
      }
      const password = String(input.password ?? "");
      if (password.length < 12) fail(422, "VALIDATION", "Unprocessable", "Password must be at least 12 characters");
      const member = staffById(invite.staffId)!;
      member.password = password;
      member.status = "ACTIVE";
      member.recoveryCodes = recoveryCodes("NEW");
      invite.status = "ACCEPTED";
      writeAudit(member, "invite", invite.id, "invite.accept", "PENDING", "ACCEPTED");
      return {
        totpSecret: "MOCKSECRETEXAMPLE",
        otpauthUri: `otpauth://totp/Dekh-Bhal%20Admin:${encodeURIComponent(member.email)}?secret=MOCKSECRETEXAMPLE&issuer=Dekh-Bhal%20Admin`,
        recoveryCodes: member.recoveryCodes,
      } as T;
    }

    case "POST /auth/logout": {
      if (token) sessions.delete(token);
      return undefined as T;
    }

    case "GET /me": {
      return meOf(requireStaff(token)) as T;
    }

    case "GET /staff": {
      requirePermission(token, "staff:manage");
      const sorted = [...staff].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const page = paginate(sorted.map(publicStaff), url.searchParams);
      return { ...page, items: page.items } as T;
    }

    case "DELETE /staff/{id}": {
      const actor = requirePermission(token, "staff:manage");
      const target = staffById(param(/^\/staff\/([^/]+)$/) ?? "");
      if (!target) fail(404, "NOT_FOUND", "Staff member not found");
      const remaining = activeSuperAdmins().filter((item) => item.id !== target.id);
      if (target.roleNames.includes("SUPER_ADMIN") && remaining.length === 0) {
        fail(422, "LAST_SUPER_ADMIN", "Unprocessable", "At least one active Super Admin must remain");
      }
      const previous = target.status;
      target.status = "DISABLED";
      for (const [sessionToken, staffId] of sessions) {
        if (staffId === target.id) sessions.delete(sessionToken);
      }
      writeAudit(actor, "staff", target.id, "staff.disable", previous, "DISABLED");
      return publicStaff(target) as T;
    }

    case "PUT /staff/{id}/roles": {
      const actor = requirePermission(token, "staff:manage");
      const target = staffById(param(/^\/staff\/([^/]+)\/roles$/) ?? "");
      if (!target) fail(404, "NOT_FOUND", "Staff member not found");
      if (target.id === actor.id) fail(422, "SELF_ROLE_CHANGE", "Unprocessable", "You cannot change your own roles");
      const roleIds = Array.isArray(input.roleIds) ? (input.roleIds as string[]) : [];
      if (roleIds.length === 0) fail(422, "VALIDATION", "Unprocessable", "At least one role is required");
      assertGrantable(actor, roleIds);
      const names = [...new Set(roleIds.map((id) => roleById(id)!.name))];
      if (
        target.roleNames.includes("SUPER_ADMIN") &&
        !names.includes("SUPER_ADMIN") &&
        activeSuperAdmins().filter((item) => item.id !== target.id).length === 0
      ) {
        fail(422, "LAST_SUPER_ADMIN", "Unprocessable", "At least one active Super Admin must remain");
      }
      const previous = target.roleNames.join(",");
      target.roleNames = names;
      writeAudit(actor, "staff", target.id, "staff.roles.set", previous, names.join(","));
      return publicStaff(target) as T;
    }

    case "GET /roles": {
      requirePermission(token, "staff:manage");
      return (Object.entries(ROLE_IDS) as [RoleName, string][]).map(([name, id]) => ({
        id,
        name,
        description: ROLE_PRESETS[name].label,
        permissions: ROLE_PRESETS[name].permissions,
      })) as T;
    }

    case "GET /invites": {
      requirePermission(token, "staff:manage");
      const status = url.searchParams.get("status");
      const filtered = invites.filter((item) => !status || item.status === status);
      const page = paginate(
        filtered.map((item) => ({
          id: item.id,
          email: item.email,
          status: item.status,
          expiresAt: item.expiresAt,
          createdAt: item.createdAt,
        })),
        url.searchParams,
      );
      return page as T;
    }

    case "POST /invites": {
      const actor = requirePermission(token, "staff:manage");
      const email = String(input.email ?? "");
      const name = String(input.name ?? "");
      const roleIds = Array.isArray(input.roleIds) ? (input.roleIds as string[]) : [];
      if (roleIds.length === 0) fail(422, "VALIDATION", "Unprocessable", "At least one role is required");
      assertGrantable(actor, roleIds);
      if (invites.some((item) => item.email === email && item.status === "PENDING")) {
        fail(409, "INVITE_EXISTS", "A pending invite already exists for this email");
      }
      const seq = ++tokenSeq;
      const member: MockStaff = {
        id: `10000000-0000-4000-8000-${String(100 + seq).padStart(12, "0")}`,
        email,
        name,
        status: "INVITED",
        password: null,
        roleNames: roleIds.map((id) => roleById(id)!.name),
        recoveryCodes: [],
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
      };
      staff.push(member);
      const invite: MockInvite = {
        id: `20000000-0000-4000-8000-${String(100 + seq).padStart(12, "0")}`,
        email,
        token: `mock-invite-token-${seq}`,
        status: "PENDING",
        expiresAt: new Date(Date.now() + 72 * 3600_000).toISOString(),
        createdAt: new Date().toISOString(),
        staffId: member.id,
      };
      invites.push(invite);
      writeAudit(actor, "invite", invite.id, "invite.create", null, "PENDING", email);
      return { id: invite.id, email, status: invite.status, expiresAt: invite.expiresAt, token: invite.token } as T;
    }

    case "POST /invites/{id}/revoke": {
      const actor = requirePermission(token, "staff:manage");
      const invite = invites.find((item) => item.id === param(/^\/invites\/([^/]+)\/revoke$/));
      if (!invite) fail(404, "NOT_FOUND", "Invite not found");
      if (invite.status !== "PENDING") fail(409, "INVITE_NOT_PENDING", "Only pending invites can be revoked");
      invite.status = "REVOKED";
      const member = staffById(invite.staffId);
      if (member && member.status === "INVITED") member.status = "DISABLED";
      writeAudit(actor, "invite", invite.id, "invite.revoke", "PENDING", "REVOKED");
      return undefined as T;
    }

    case "GET /approvals": {
      const actor = requireStaff(token);
      const granted = permissionsOf(actor);
      const status = url.searchParams.get("status") ?? "PENDING";
      // Contract: SA sees all; others see types they may decide, plus their own requests.
      const filtered = approvals
        .filter((item) => item.status === status)
        .filter((item) => granted.includes(TYPE_PERMISSION[item.type]) || item.requestedBy === actor.id)
        .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))
        .map(approvalView);
      return paginate(filtered, url.searchParams) as T;
    }

    case "POST /approvals": {
      const actor = requireStaff(token);
      const approval: MockApproval = {
        id: `30000000-0000-4000-8000-${String(100 + ++tokenSeq).padStart(12, "0")}`,
        type: input.type as MockApproval["type"],
        status: "PENDING",
        requestedBy: actor.id,
        requestedAt: new Date().toISOString(),
        decidedBy: null,
        decidedAt: null,
        summary: String(input.summary ?? ""),
        reason: String(input.reason ?? ""),
        decisionNote: null,
        subject: (input.subject as Record<string, unknown>) ?? {},
      };
      approvals.push(approval);
      writeAudit(actor, "approval", approval.id, "approval.request", null, "PENDING", approval.reason);
      return approvalView(approval) as T;
    }

    case "POST /approvals/{id}/decision": {
      const actor = requireStaff(token);
      const approval = approvals.find((item) => item.id === param(/^\/approvals\/([^/]+)\/decision$/));
      if (!approval) fail(404, "NOT_FOUND", "Approval request not found");
      if (approval.status !== "PENDING") fail(409, "ALREADY_DECIDED", "This request was already decided");
      if (approval.requestedBy === actor.id) {
        fail(422, "SELF_APPROVAL_FORBIDDEN", "Unprocessable", "You cannot decide your own request");
      }
      const needed = TYPE_PERMISSION[approval.type];
      if (!permissionsOf(actor).includes(needed)) {
        fail(403, "FORBIDDEN", "You do not hold the permission this decision needs");
      }
      approval.status = input.decision === "REJECT" ? "REJECTED" : "APPROVED";
      approval.decidedBy = actor.id;
      approval.decidedAt = new Date().toISOString();
      approval.decisionNote = typeof input.note === "string" && input.note ? input.note : null;
      if (approval.status === "APPROVED" && approval.type === "SUPER_ADMIN_GRANT") {
        const target = staffById(String(approval.subject.staffId ?? ""));
        if (target && !target.roleNames.includes("SUPER_ADMIN")) target.roleNames = [...target.roleNames, "SUPER_ADMIN"];
      }
      if (approval.status === "APPROVED" && approval.type === "SPECIALIST_SUSPENSION") {
        const spec = specialists.find((item) => item.id === String(approval.subject.specialistId ?? ""));
        if (spec) spec.suspended = true;
      }
      onApprovalDecided(approval.id, approval.status === "APPROVED");
      writeAudit(actor, "approval", approval.id, `approval.${approval.status.toLowerCase()}`, "PENDING", approval.status, approval.decisionNote);
      return approvalView(approval) as T;
    }

    case "GET /audit": {
      const actor = requireStaff(token);
      const granted = permissionsOf(actor);
      const ownOnly = !granted.includes("audit:view") && granted.includes("audit:view_own");
      if (!ownOnly && !granted.includes("audit:view")) fail(403, "FORBIDDEN", "No audit access");
      const params = url.searchParams;
      const actorFilter = ownOnly ? actor.id : params.get("actorStaffId") ?? undefined;
      const filtered = audit.filter((record) => {
        if (actorFilter && record.actorStaffId !== actorFilter) return false;
        if (params.get("entityType") && record.entityType !== params.get("entityType")) return false;
        if (params.get("action") && record.action !== params.get("action")) return false;
        if (params.get("from") && record.createdAt < params.get("from")!) return false;
        if (params.get("to") && record.createdAt > params.get("to")!) return false;
        return true;
      });
      filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return paginate(filtered, params) as T;
    }


    case "GET /metrics/summary": {
      const actor = requirePermission(token, "dashboard:view");
      const granted = permissionsOf(actor);
      const byState: Record<string, number> = {};
      for (const spec of specialists) {
        const key = onboardingStatusOf(spec);
        byState[key] = (byState[key] ?? 0) + 1;
      }
      const staffByRole: Record<string, number> = {};
      for (const member of staff) {
        const key = member.roleNames[0] ?? "NONE";
        staffByRole[key] = (staffByRole[key] ?? 0) + 1;
      }
      const pendingDocs = specialists.flatMap((spec) => spec.documents.filter((doc) => doc.current && doc.status === "PENDING"));
      const oldest = pendingDocs.map((doc) => doc.submittedAt).sort()[0];
      const in30 = specialists
        .flatMap((spec) => spec.documents)
        .filter((doc) => doc.status === "APPROVED" && doc.expiryDate && new Date(doc.expiryDate).getTime() > Date.now() && new Date(doc.expiryDate).getTime() <= Date.now() + 30 * dayMs).length;
      return {
        specialistsByState: granted.includes("metrics:counts") ? byState : null,
        usersByStatus: granted.includes("metrics:counts") ? { ACTIVE: 128, SUSPENDED: 3 } : null,
        staffByRole: granted.includes("metrics:counts") ? staffByRole : null,
        verificationBacklog: granted.includes("metrics:verification") ? pendingDocs.length : null,
        oldestPendingAgeSeconds: granted.includes("metrics:verification") && oldest ? Math.floor((Date.now() - new Date(oldest).getTime()) / 1000) : null,
        documentsExpiringIn30Days: granted.includes("metrics:verification") ? in30 : null,
      } as T;
    }

    case "GET /verification/queue": {
      requirePermission(token, "verification:view");
      const params = url.searchParams;
      const categoryId = params.get("categoryId");
      const tier = params.get("tier");
      const claimedBy = params.get("claimedBy");
      const rows = specialists
        .map((spec) => {
          const pending = spec.documents.filter((doc) => doc.current && doc.status === "PENDING");
          if (pending.length === 0) return null;
          if (categoryId && !spec.categoryIds.includes(Number(categoryId))) return null;
          if (tier && !pending.some((doc) => doc.tier === Number(tier))) return null;
          const state = claimState(spec);
          if (claimedBy && state.claimedBy !== claimedBy) return null;
          const oldestPendingAt = pending.map((doc) => doc.submittedAt).sort()[0];
          return { specialistId: spec.id, oldestPendingAt, pendingCount: pending.length, claimedBy: state.claimedBy, claimExpiresAt: state.claimExpiresAt, claimExpired: state.claimExpired };
        })
        .filter((row) => row !== null)
        .sort((a, b) => a.oldestPendingAt.localeCompare(b.oldestPendingAt));
      return paginate(rows as unknown[], params) as T;
    }

    case "GET_CASE": {
      requirePermission(token, "verification:view");
      const spec = specialists.find((item) => item.id === param(/\/verification\/cases\/([^/]+)$/));
      if (!spec) fail(404, "NOT_FOUND", "Specialist case not found");
      return caseOf(spec) as T;
    }

    case "POST_CLAIM": {
      const actor = requirePermission(token, "verification:decide");
      const spec = specialists.find((item) => item.id === param(/\/verification\/cases\/([^/]+)\/claim$/));
      if (!spec) fail(404, "NOT_FOUND", "Specialist case not found");
      const held = claimState(spec);
      if (!held.claimExpired && held.claimedBy !== actor.id) {
        fail(409, "CASE_CLAIMED", "This case is claimed by another verifier");
      }
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
      spec.claim = { by: actor.id, expiresAt };
      writeAudit(actor, "specialist", spec.id, "verification.claim", null, null);
      return { specialistId: spec.id, claimedBy: actor.id, claimExpiresAt: expiresAt } as T;
    }

    case "GET_FILES": {
      const actor = requirePermission(token, "verification:view");
      const docId = param(/\/verification\/documents\/([^/]+)\/files$/);
      const spec = specialists.find((item) => item.documents.some((doc) => doc.id === docId));
      const doc = spec?.documents.find((item) => item.id === docId);
      if (!spec || !doc) fail(404, "NOT_FOUND", "Document not found");
      writeAudit(actor, "document", doc.id, "document.view", null, null);
      return doc.files.map((file) => ({
        id: file.id, side: file.side, mimeType: file.mimeType, sizeBytes: file.sizeBytes, scanStatus: file.scanStatus,
        viewUrl: `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="100%" height="100%" fill="#e8e4dc"/><text x="32" y="80" font-family="sans-serif" font-size="24" fill="#333">${doc.docTypeName} - ${file.side}</text><text x="32" y="120" font-family="sans-serif" font-size="16" fill="#666">Mock signed file (view audited)</text></svg>`)}`,
      })) as T;
    }

    case "POST_DOC_DECISION": {
      const actor = requirePermission(token, "verification:decide");
      const docId = param(/\/verification\/documents\/([^/]+)\/decision$/);
      const spec = specialists.find((item) => item.documents.some((doc) => doc.id === docId));
      const doc = spec?.documents.find((item) => item.id === docId);
      if (!spec || !doc) fail(404, "NOT_FOUND", "Document not found");
      if (Number(input.version) !== doc.version) {
        fail(409, "DOCUMENT_VERSION_CONFLICT", "This document changed since the page loaded");
      }
      const claim = claimState(spec);
      if (!claim.claimExpired && claim.claimedBy !== actor.id) {
        fail(409, "CASE_CLAIMED", "This case is claimed by another verifier");
      }
      const decision = input.decision === "REJECT" ? "REJECTED" : "APPROVED";
      const reasonCode = typeof input.reasonCode === "string" ? input.reasonCode : null;
      if (decision === "REJECTED" && !["BLURRED", "EXPIRED", "NAME_MISMATCH", "WRONG_TYPE"].includes(reasonCode ?? "")) {
        fail(422, "VALIDATION", "Unprocessable", "A rejection reason code is required");
      }
      const previous = doc.status;
      doc.status = decision as MockDoc["status"];
      doc.version += 1;
      doc.rejectionReasonCode = decision === "REJECTED" ? reasonCode : null;
      doc.rejectionReason = decision === "REJECTED" ? (typeof input.note === "string" ? input.note : null) : null;
      writeAudit(actor, "document", doc.id, decision === "REJECTED" ? "document.reject" : "document.approve", previous, decision, doc.rejectionReason);
      return undefined as T;
    }

    case "POST_SUSPEND":
    case "POST_REINSTATE": {
      const actor = requirePermission(token, "specialist:suspend");
      const isSuspend = route === "POST_SUSPEND";
      const spec = specialists.find((item) => item.id === param(/\/verification\/specialists\/([^/]+)\/(?:suspend|reinstate)$/));
      if (!spec) fail(404, "NOT_FOUND", "Specialist not found");
      const reason = String(input.reason ?? "").trim();
      if (reason.length < 1) fail(422, "VALIDATION", "Unprocessable", "A reason is required");
      const previous = onboardingStatusOf(spec);
      spec.suspended = isSuspend;
      writeAudit(actor, "specialist", spec.id, isSuspend ? "specialist.suspend" : "specialist.reinstate", previous, onboardingStatusOf(spec), reason);
      return undefined as T;
    }

    case "GET_REQUIREMENTS": {
      requirePermission(token, "verification:view");
      const categoryId = Number(param(/\/document-requirements\/(\d+)$/));
      return { categoryId, items: requirements[categoryId] ?? [] } as T;
    }

    case "PUT_REQUIREMENTS": {
      const actor = requirePermission(token, "catalog:manage");
      const categoryId = Number(param(/\/document-requirements\/(\d+)$/));
      if (!categories.some((category) => category.id === categoryId)) fail(404, "NOT_FOUND", "Category not found");
      const items = Array.isArray(body) ? (body as Schemas["RequirementItem"][]) : [];
      for (const item of items) {
        if (!Number.isInteger(item.docTypeId) || typeof item.mandatory !== "boolean" || (item.validityMonths != null && item.validityMonths < 1)) {
          fail(422, "VALIDATION", "Unprocessable", "Each requirement needs a docTypeId, mandatory flag and optional validity of at least 1 month");
        }
      }
      requirements[categoryId] = items;
      writeAudit(actor, "category", String(categoryId), "catalog.requirements.set", null, null);
      return { categoryId, items: requirements[categoryId] } as T;
    }

    case "GET /catalog/categories": {
      requirePermission(token, "catalog:view");
      const sorted = [...categories].sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      return sorted.map(categoryView) as T;
    }

    case "POST /catalog/categories": {
      const actor = requirePermission(token, "catalog:manage");
      const name = String(input.name ?? "").trim();
      const code = String(input.code ?? "").trim();
      if (!name || !code) fail(422, "VALIDATION", "Unprocessable", "Code and name are required");
      if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) fail(409, "NAME_CONFLICT", "A category with this name already exists");
      const category: MockCategory = {
        id: nextCategoryId++, code, name,
        description: typeof input.description === "string" ? input.description : null,
        icon: typeof input.icon === "string" ? input.icon : null,
        requiresLicense: input.requiresLicense === true,
        active: true,
        displayOrder: typeof input.displayOrder === "number" ? input.displayOrder : null,
        basePricePaise: typeof input.basePricePaise === "number" ? input.basePricePaise : null,
        priceUnit: typeof input.priceUnit === "string" ? input.priceUnit : null,
      };
      categories.push(category);
      writeAudit(actor, "category", String(category.id), "catalog.category.create", null, "ACTIVE", name);
      return categoryView(category) as T;
    }

    case "PUT_CATEGORY": {
      const actor = requirePermission(token, "catalog:manage");
      const category = categories.find((c) => c.id === Number(param(/\/catalog\/categories\/(\d+)$/)));
      if (!category) fail(404, "NOT_FOUND", "Category not found");
      const name = String(input.name ?? category.name).trim();
      if (categories.some((c) => c.id !== category.id && c.name.toLowerCase() === name.toLowerCase())) fail(409, "NAME_CONFLICT", "A category with this name already exists");
      category.name = name;
      category.code = String(input.code ?? category.code);
      if (typeof input.description === "string" || input.description === null) category.description = input.description;
      if (typeof input.icon === "string" || input.icon === null) category.icon = input.icon;
      if (typeof input.requiresLicense === "boolean") category.requiresLicense = input.requiresLicense;
      if (typeof input.displayOrder === "number" || input.displayOrder === null) category.displayOrder = input.displayOrder;
      writeAudit(actor, "category", String(category.id), "catalog.category.update", null, category.active ? "ACTIVE" : "INACTIVE", name);
      return categoryView(category) as T;
    }

    case "POST_CATEGORY_TOGGLE": {
      const actor = requirePermission(token, "catalog:manage");
      const category = categories.find((c) => c.id === Number(param(/\/catalog\/categories\/(\d+)\//)));
      if (!category) fail(404, "NOT_FOUND", "Category not found");
      category.active = url.pathname.endsWith("/activate");
      writeAudit(actor, "category", String(category.id), category.active ? "catalog.category.activate" : "catalog.category.deactivate", null, category.active ? "ACTIVE" : "INACTIVE");
      return categoryView(category) as T;
    }

    case "POST_SUBCATEGORY": {
      const actor = requirePermission(token, "catalog:manage");
      const categoryId = Number(param(/\/catalog\/categories\/(\d+)\/subcategories$/));
      const parent = categories.find((c) => c.id === categoryId);
      if (!parent) fail(404, "NOT_FOUND", "Category not found");
      const name = String(input.name ?? "").trim();
      if (!name || !String(input.code ?? "")) fail(422, "VALIDATION", "Unprocessable", "Code and name are required");
      if (subcategories.some((s) => s.categoryId === categoryId && s.name.toLowerCase() === name.toLowerCase())) fail(409, "NAME_CONFLICT", "A sub-category with this name already exists in this category");
      if (input.active === true) fail(422, "NO_PRICE", "Unprocessable", "A sub-category needs a current price before it can be activated");
      const sub: MockSub = {
        id: nextSubId++, categoryId, code: String(input.code), name,
        description: typeof input.description === "string" ? input.description : null,
        durationMinutes: typeof input.durationMinutes === "number" ? input.durationMinutes : null,
        active: false, prices: [],
      };
      subcategories.push(sub);
      writeAudit(actor, "subcategory", String(sub.id), "catalog.subcategory.create", null, "INACTIVE", name);
      return subView(sub) as T;
    }

    case "PUT_SUBCATEGORY": {
      const actor = requirePermission(token, "catalog:manage");
      const sub = subcategories.find((item) => item.id === Number(param(/\/catalog\/subcategories\/(\d+)$/)));
      if (!sub) fail(404, "NOT_FOUND", "Sub-category not found");
      const name = String(input.name ?? sub.name).trim();
      if (subcategories.some((item) => item.id !== sub.id && item.categoryId === sub.categoryId && item.name.toLowerCase() === name.toLowerCase())) fail(409, "NAME_CONFLICT", "A sub-category with this name already exists in this category");
      if (input.active === true && !currentPrice(sub)) fail(422, "NO_PRICE", "Unprocessable", "A sub-category needs a current price before it can be activated");
      sub.name = name;
      sub.code = String(input.code ?? sub.code);
      if (typeof input.description === "string" || input.description === null) sub.description = input.description;
      if (typeof input.durationMinutes === "number" || input.durationMinutes === null) sub.durationMinutes = input.durationMinutes;
      if (typeof input.active === "boolean") sub.active = input.active;
      writeAudit(actor, "subcategory", String(sub.id), "catalog.subcategory.update", null, sub.active ? "ACTIVE" : "INACTIVE", name);
      return subView(sub) as T;
    }

    case "POST_SUB_TOGGLE": {
      const actor = requirePermission(token, "catalog:manage");
      const sub = subcategories.find((item) => item.id === Number(param(/\/catalog\/subcategories\/(\d+)\//)));
      if (!sub) fail(404, "NOT_FOUND", "Sub-category not found");
      const activating = url.pathname.endsWith("/activate");
      if (activating && !currentPrice(sub)) fail(422, "NO_PRICE", "Unprocessable", "A sub-category needs a current price before it can be activated");
      sub.active = activating;
      writeAudit(actor, "subcategory", String(sub.id), activating ? "catalog.subcategory.activate" : "catalog.subcategory.deactivate", null, activating ? "ACTIVE" : "INACTIVE");
      return subView(sub) as T;
    }

    case "GET_PRICES": {
      requirePermission(token, "catalog:view");
      const sub = subcategories.find((item) => item.id === Number(param(/\/catalog\/subcategories\/(\d+)\/prices$/)));
      if (!sub) fail(404, "NOT_FOUND", "Sub-category not found");
      return [...sub.prices].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom)) as T;
    }

    case "POST_PRICES": {
      const actor = requirePermission(token, "price:manage");
      const sub = subcategories.find((item) => item.id === Number(param(/\/catalog\/subcategories\/(\d+)\/prices$/)));
      if (!sub) fail(404, "NOT_FOUND", "Sub-category not found");
      const amount = String(input.amount ?? "");
      const commission = Number(input.commissionPercent);
      if (!/^[0-9]+(\.[0-9]+)?$/.test(amount) || Number(amount) <= 0) fail(422, "VALIDATION", "Unprocessable", "Amount must be above zero");
      if (String(input.currency ?? "").length !== 3) fail(422, "VALIDATION", "Unprocessable", "Currency must be a 3-letter code");
      if (!["HOUR", "VISIT", "SHIFT"].includes(String(input.unit))) fail(422, "VALIDATION", "Unprocessable", "Unit must be HOUR, VISIT or SHIFT");
      if (Number.isNaN(commission) || commission < 0 || commission > 100) fail(422, "VALIDATION", "Unprocessable", "Commission must be between 0 and 100");
      const effectiveFrom = String(input.effectiveFrom ?? "");
      const newest = currentPrice(sub);
      if (newest && effectiveFrom <= newest.effectiveFrom) fail(409, "PRICE_OVERLAP", "Effective from must be later than the newest existing price");
      const price: MockPrice = {
        id: `80000000-0000-4000-8000-${String(++priceSeq).padStart(12, "0")}`,
        amount, currency: String(input.currency), unit: String(input.unit) as MockPrice["unit"],
        commissionPercent: String(input.commissionPercent), effectiveFrom,
        createdBy: actor.id, createdAt: new Date().toISOString(),
      };
      sub.prices.push(price);
      writeAudit(actor, "subcategory", String(sub.id), "catalog.price.append", null, amount, `${amount} ${price.currency} from ${effectiveFrom}`);
      return price as T;
    }

    default: {
      const handled =
        moneyRequest(methodName, url, input, token, mockCtx) ?? opsRequest(methodName, url, input, token, mockCtx);
      if (handled !== undefined) return handled as T;
      fail(501, "NOT_IMPLEMENTED", `No mock route for ${route}`);
    }
  }
}

// Next bundles route handlers apart from pages, so each bundle would get its own in-memory
// store (and its own sessions). The first instance registers itself; later ones reuse it.
// shortcut: edits to the mock need a dev-server restart to take effect, fine for a dev-only mock.
const shared = globalThis as typeof globalThis & { __adminMockRequest?: typeof mockRequestImpl };
export const mockRequest: typeof mockRequestImpl = (shared.__adminMockRequest ??= mockRequestImpl);
