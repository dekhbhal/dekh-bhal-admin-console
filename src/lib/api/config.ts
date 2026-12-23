/**
 * The local mock API is dev-only. It never runs in a production build, even if
 * ADMIN_MOCK_API is set by mistake.
 */
export function mockApiEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.ADMIN_MOCK_API !== "0";
}

export function apiBaseUrl() {
  return (process.env.ADMIN_API_BASE_URL ?? "").replace(/\/$/, "");
}

export function requestTimeoutMs() {
  const value = Number(process.env.ADMIN_API_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : 30_000;
}
