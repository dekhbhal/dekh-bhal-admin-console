import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isApiProblem } from "./problem";

vi.mock("server-only", () => ({}));

const { adminApi } = await import("./client");

describe("admin API client when the backend is down", () => {
  beforeEach(() => {
    vi.stubEnv("ADMIN_MOCK_API", "0");
    vi.stubEnv("ADMIN_API_BASE_URL", "http://backend.invalid/admin/v1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("turns a refused connection into a 503 problem", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(adminApi.me("token")).rejects.toSatisfy(
      (error: unknown) => isApiProblem(error, 503) && error.code === "BACKEND_UNAVAILABLE",
    );
  });

  it("turns a timeout into a 504 problem", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("timed out", "TimeoutError")));
    await expect(adminApi.me("token")).rejects.toSatisfy((error: unknown) => isApiProblem(error, 504));
  });

  it("turns an unreadable success body into a 502 problem", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>proxy error</html>", { status: 200 })));
    await expect(adminApi.me("token")).rejects.toSatisfy((error: unknown) => isApiProblem(error, 502));
  });
});
