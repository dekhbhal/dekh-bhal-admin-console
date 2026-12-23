import { z } from "zod";

export type AuthState = {
  error?: string;
  errors?: Record<string, string>;
  /** Enrollment material returned once by accept-invite. */
  enrollment?: { secret: string; otpauthUri: string; recoveryCodes: string[] };
};

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  // The backend owns the real policy; this only stops empty submits.
  password: z.string().min(1, "Enter your password"),
  next: z.string().optional(),
});

export const mfaSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, "Enter the code from your authenticator or a recovery code")
    .refine(
      (value) => !/^\d+$/.test(value) || value.length === 6,
      "Authenticator codes are exactly 6 digits",
    ),
  next: z.string().optional(),
});

export const inviteSchema = z
  .object({
    token: z.string().min(1, "This invite link is incomplete"),
    password: z.string().min(12, "Password must be at least 12 characters"),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

export function zodErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    if (field && !errors[field]) errors[field] = issue.message;
  }
  return errors;
}
