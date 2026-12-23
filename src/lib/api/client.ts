import "server-only";
import { apiBaseUrl, mockApiEnabled } from "./config";
import { mockRequest } from "./mock";
import { ApiProblem } from "./problem";
import type {
  ApprovalQuery,
  AuditQuery,
  BookingQuery,
  EscrowQuery,
  IncidentQuery,
  InviteQuery,
  OfferQuery,
  PaymentQuery,
  PayoutQuery,
  QueueQuery,
  RefundQuery,
  StaffQuery,
  UserQuery,
} from "./queries";
import type { components } from "./schema";

type Schemas = components["schemas"];

const REQUEST_TIMEOUT_MS = 15_000;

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

  let response: Response;
  try {
    response = await fetch(`${base}${fullPath}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    // Network failure or timeout: surface it as a problem so pages and actions show a state, not a crash.
    const timedOut = error instanceof DOMException && error.name === "TimeoutError";
    throw new ApiProblem({
      status: timedOut ? 504 : 503,
      code: timedOut ? "BACKEND_TIMEOUT" : "BACKEND_UNAVAILABLE",
      title: "Admin API unavailable",
      detail: timedOut
        ? "The admin API did not respond in time. Try again in a moment."
        : "The admin API cannot be reached. Try again in a moment.",
    });
  }

  if (!response.ok) throw await ApiProblem.fromResponse(response);
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiProblem({
      status: 502,
      code: "BAD_GATEWAY_RESPONSE",
      title: "Admin API unavailable",
      detail: "The admin API returned an unreadable response. Try again in a moment.",
    });
  }
}

export const adminApi = {
  login(email: string, password: string) {
    return request<Schemas["LoginResponse"]>("POST", "/auth/login", { body: { email, password } });
  },

  verifyMfa(token: string, code: string) {
    return request<Schemas["MfaResponse"]>("POST", "/auth/mfa", { body: { token, code } });
  },

  acceptInvite(token: string, password: string) {
    return request<Schemas["AcceptInviteResponse"]>("POST", "/auth/accept-invite", {
      body: { token, password },
    });
  },

  logout(token: string) {
    return request<void>("POST", "/auth/logout", { token });
  },

  me(token: string) {
    return request<Schemas["MeResponse"]>("GET", "/me", { token });
  },

  staff(token: string, query: StaffQuery = {}) {
    return request<Schemas["StaffPage"]>("GET", "/staff", { token, query });
  },

  disableStaff(token: string, id: string) {
    return request<Schemas["StaffResponse"]>("DELETE", `/staff/${encodeURIComponent(id)}`, { token });
  },

  setStaffRoles(token: string, id: string, roleIds: string[]) {
    return request<Schemas["StaffResponse"]>("PUT", `/staff/${encodeURIComponent(id)}/roles`, {
      token,
      body: { roleIds },
    });
  },

  roles(token: string) {
    return request<Schemas["RoleResponse"][]>("GET", "/roles", { token });
  },

  invites(token: string, query: InviteQuery = {}) {
    return request<Schemas["InvitePage"]>("GET", "/invites", { token, query });
  },

  createInvite(token: string, input: Schemas["InviteRequest"]) {
    return request<Schemas["InviteResponse"]>("POST", "/invites", { token, body: input });
  },

  revokeInvite(token: string, id: string) {
    return request<void>("POST", `/invites/${encodeURIComponent(id)}/revoke`, { token });
  },

  approvals(token: string, query: ApprovalQuery = {}) {
    return request<Schemas["ApprovalPage"]>("GET", "/approvals", { token, query });
  },

  createApproval(token: string, input: Schemas["ApprovalCreateRequest"]) {
    return request<Schemas["ApprovalResponse"]>("POST", "/approvals", { token, body: input });
  },

  decideApproval(token: string, id: string, decision: "APPROVE" | "REJECT", note?: string) {
    return request<Schemas["ApprovalResponse"]>("POST", `/approvals/${encodeURIComponent(id)}/decision`, {
      token,
      body: { decision, note },
    });
  },

  audit(token: string, query: AuditQuery = {}) {
    return request<Schemas["AuditPage"]>("GET", "/audit", { token, query });
  },

  metricsSummary(token: string) {
    return request<Schemas["MetricsSummary"]>("GET", "/metrics/summary", { token });
  },

  verificationQueue(token: string, query: QueueQuery = {}) {
    return request<Schemas["QueuePage"]>("GET", "/verification/queue", { token, query });
  },

  verificationCase(token: string, specialistId: string) {
    return request<Schemas["CaseResponse"]>("GET", `/verification/cases/${encodeURIComponent(specialistId)}`, { token });
  },

  claimCase(token: string, specialistId: string) {
    return request<Schemas["ClaimResponse"]>("POST", `/verification/cases/${encodeURIComponent(specialistId)}/claim`, { token });
  },

  documentFiles(token: string, documentId: string) {
    return request<Schemas["CaseFile"][]>("GET", `/verification/documents/${encodeURIComponent(documentId)}/files`, { token });
  },

  decideDocument(token: string, documentId: string, input: Schemas["DocumentDecisionRequest"]) {
    return request<void>("POST", `/verification/documents/${encodeURIComponent(documentId)}/decision`, {
      token,
      body: input,
    });
  },

  suspendSpecialist(token: string, specialistId: string, reason: string) {
    return request<void>("POST", `/verification/specialists/${encodeURIComponent(specialistId)}/suspend`, {
      token,
      body: { reason },
    });
  },

  reinstateSpecialist(token: string, specialistId: string, reason: string) {
    return request<void>("POST", `/verification/specialists/${encodeURIComponent(specialistId)}/reinstate`, {
      token,
      body: { reason },
    });
  },

  documentRequirements(token: string, categoryId: number) {
    return request<Schemas["RequirementsResponse"]>(
      "GET",
      `/verification/document-requirements/${categoryId}`,
      { token },
    );
  },

  setDocumentRequirements(token: string, categoryId: number, items: Schemas["RequirementItem"][]) {
    return request<Schemas["RequirementsResponse"]>(
      "PUT",
      `/verification/document-requirements/${categoryId}`,
      { token, body: items },
    );
  },

  categories(token: string) {
    return request<Schemas["CategoryResponse"][]>("GET", "/catalog/categories", { token });
  },

  createCategory(token: string, input: Schemas["CategoryRequest"]) {
    return request<Schemas["CategoryResponse"]>("POST", "/catalog/categories", { token, body: input });
  },

  updateCategory(token: string, id: number, input: Schemas["CategoryRequest"]) {
    return request<Schemas["CategoryResponse"]>("PUT", `/catalog/categories/${id}`, { token, body: input });
  },

  setCategoryActive(token: string, id: number, active: boolean) {
    return request<Schemas["CategoryResponse"]>(
      "POST",
      `/catalog/categories/${id}/${active ? "activate" : "deactivate"}`,
      { token },
    );
  },

  createSubCategory(token: string, categoryId: number, input: Schemas["SubCategoryRequest"]) {
    return request<Schemas["SubCategoryResponse"]>(
      "POST",
      `/catalog/categories/${categoryId}/subcategories`,
      { token, body: input },
    );
  },

  updateSubCategory(token: string, id: number, input: Schemas["SubCategoryRequest"]) {
    return request<Schemas["SubCategoryResponse"]>("PUT", `/catalog/subcategories/${id}`, { token, body: input });
  },

  setSubCategoryActive(token: string, id: number, active: boolean) {
    return request<Schemas["SubCategoryResponse"]>(
      "POST",
      `/catalog/subcategories/${id}/${active ? "activate" : "deactivate"}`,
      { token },
    );
  },

  priceHistory(token: string, subCategoryId: number) {
    return request<Schemas["PriceResponse"][]>("GET", `/catalog/subcategories/${subCategoryId}/prices`, { token });
  },

  addPrice(token: string, subCategoryId: number, input: Schemas["PriceRequest"]) {
    return request<Schemas["PriceResponse"]>("POST", `/catalog/subcategories/${subCategoryId}/prices`, {
      token,
      body: input,
    });
  },

  bookings(token: string, query: BookingQuery = {}) {
    return request<Schemas["BookingPage"]>("GET", "/bookings", { token, query });
  },

  /** revealPii=true needs pii:reveal and is audited by the backend. */
  booking(token: string, id: string, revealPii = false) {
    return request<Schemas["AdminBookingDetail"]>("GET", `/bookings/${encodeURIComponent(id)}`, {
      token,
      query: { revealPii: revealPii ? "true" : undefined },
    });
  },

  assignBooking(token: string, id: string, input: Schemas["BookingAssignRequest"]) {
    return request<Schemas["AdminBookingDetail"]>("POST", `/bookings/${encodeURIComponent(id)}/assign`, { token, body: input });
  },

  redispatchBooking(token: string, id: string, reason: string) {
    return request<Schemas["AdminBookingDetail"]>("POST", `/bookings/${encodeURIComponent(id)}/redispatch`, { token, body: { reason } });
  },

  cancelBooking(token: string, id: string, reason: string) {
    return request<Schemas["AdminBookingDetail"]>("POST", `/bookings/${encodeURIComponent(id)}/cancel`, { token, body: { reason } });
  },

  closeVisit(token: string, id: string, input: Schemas["CloseVisitRequest"]) {
    return request<Schemas["AdminBookingDetail"]>("POST", `/bookings/${encodeURIComponent(id)}/close-visit`, { token, body: input });
  },

  users(token: string, query: UserQuery = {}) {
    return request<Schemas["UserPage"]>("GET", "/users", { token, query });
  },

  /** revealPii=true needs pii:reveal and is audited by the backend. */
  user(token: string, id: string, revealPii = false) {
    return request<Schemas["AdminUserDetail"]>("GET", `/users/${encodeURIComponent(id)}`, {
      token,
      query: { revealPii: revealPii ? "true" : undefined },
    });
  },

  needsAttention(token: string) {
    return request<Schemas["NeedsAttentionResponse"]>("GET", "/needs-attention", { token });
  },

  metricsTimeseries(token: string, from: string, to: string) {
    return request<Schemas["MetricsTimeseries"]>("GET", "/metrics/timeseries", { token, query: { from, to } });
  },

  incidents(token: string, query: IncidentQuery = {}) {
    return request<Schemas["IncidentPage"]>("GET", "/incidents", { token, query });
  },

  incident(token: string, id: string) {
    return request<Schemas["IncidentResponse"]>("GET", `/incidents/${encodeURIComponent(id)}`, { token });
  },

  payments(token: string, query: PaymentQuery = {}) {
    return request<Schemas["PaymentOrderPage"]>("GET", "/finance/payments", { token, query });
  },

  escrow(token: string, query: EscrowQuery = {}) {
    return request<Schemas["EscrowHoldPage"]>("GET", "/finance/escrow", { token, query });
  },

  reconciliation(token: string, from?: string, to?: string) {
    return request<Schemas["ReconciliationResponse"]>("GET", "/finance/reconciliation", { token, query: { from, to } });
  },

  refunds(token: string, query: RefundQuery = {}) {
    return request<Schemas["RefundPage"]>("GET", "/refunds", { token, query });
  },

  createRefund(token: string, input: Schemas["RefundCreateRequest"]) {
    return request<Schemas["RefundResponse"]>("POST", "/refunds", { token, body: input });
  },

  retryRefund(token: string, id: string) {
    return request<Schemas["RefundResponse"]>("POST", `/refunds/${encodeURIComponent(id)}/retry`, { token });
  },

  payouts(token: string, query: PayoutQuery = {}) {
    return request<Schemas["PayoutPage"]>("GET", "/payouts", { token, query });
  },

  createPayout(token: string, input: Schemas["PayoutCreateRequest"]) {
    return request<Schemas["PayoutResponse"]>("POST", "/payouts", { token, body: input });
  },

  retryPayout(token: string, id: string) {
    return request<Schemas["PayoutResponse"]>("POST", `/payouts/${encodeURIComponent(id)}/retry`, { token });
  },

  offers(token: string, query: OfferQuery = {}) {
    return request<Schemas["OfferPage"]>("GET", "/offers", { token, query });
  },

  createOffer(token: string, input: Schemas["OfferCreateRequest"]) {
    return request<Schemas["OfferResponse"]>("POST", "/offers", { token, body: input });
  },

  updateOffer(token: string, id: string, input: Schemas["OfferUpdateRequest"]) {
    return request<Schemas["OfferResponse"]>("PATCH", `/offers/${encodeURIComponent(id)}`, { token, body: input });
  },
};
