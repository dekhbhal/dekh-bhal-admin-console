import { isApiProblem } from "./problem";

/** Maps a failed mutation to a message a staff member can act on. */
export function mutationError(error: unknown, fallback: string) {
  if (!isApiProblem(error)) return fallback;
  if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
  if (error.status >= 502 && error.status <= 504) return error.detail ?? "The admin API is unavailable. Try again in a moment.";
  if (error.status === 403) return "You do not have the permission this action needs.";
  if (error.code === "SELF_APPROVAL_FORBIDDEN") return "You cannot decide your own request.";
  if (error.code === "SELF_ROLE_CHANGE") return "You cannot change your own roles.";
  if (error.code === "LAST_SUPER_ADMIN") return "At least one active Super Admin must remain.";
  if (error.code === "PRIVILEGE_ESCALATION") return "You can only grant permissions you already hold.";
  if (error.code === "DOCUMENT_VERSION_CONFLICT") return "This document changed since the page loaded. Reload and check the latest version.";
  if (error.code === "CASE_CLAIMED") return "This case is claimed by another verifier.";
  if (error.code === "PRICE_OVERLAP") return "The new price must start after the newest existing price.";
  if (error.code === "NO_PRICE") return "This needs a current price first. Add a price, then try again.";
  if (error.code === "OFFER_REDEEMED_IMMUTABLE") return "This offer has redemptions, so its value is locked. Pause it and create a new offer.";
  if (error.code === "INVALID_BOOKING_STATE") return "The booking is no longer in a state that allows this. Reload to see its current status.";
  if (error.status === 409) return "This record changed since the page loaded. Reload and check the latest version.";
  return error.detail ?? error.title;
}
