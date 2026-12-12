import { describe, expect, it } from "vitest";
import { inviteSchema, loginSchema, mfaCodeSchema, mfaSchema } from "./schemas";

describe("auth schemas", () => {
  it("rejects an empty password and accepts a normal login", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });

  it("accepts a 6-digit code and a recovery code, rejects malformed digits", () => {
    expect(mfaSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(mfaSchema.safeParse({ code: "ABCD-1234" }).success).toBe(true);
    expect(mfaSchema.safeParse({ code: "RECOVERY-ASHA" }).success).toBe(true);
    expect(mfaSchema.safeParse({ code: "12345" }).success).toBe(false);
    expect(mfaSchema.safeParse({ code: "1234567" }).success).toBe(false);
  });

  it("requires exactly six digits when confirming enrolment", () => {
    expect(mfaCodeSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(mfaCodeSchema.safeParse({ code: "ABCD-1234" }).success).toBe(false);
  });

  it("requires matching invite passwords of at least 12 characters", () => {
    const base = { token: "t", password: "password-1234" };
    expect(inviteSchema.safeParse({ ...base, confirm: "password-1234" }).success).toBe(true);
    expect(inviteSchema.safeParse({ ...base, confirm: "password-1235" }).success).toBe(false);
    expect(inviteSchema.safeParse({ ...base, password: "short", confirm: "short" }).success).toBe(false);
  });
});
