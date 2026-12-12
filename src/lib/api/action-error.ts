import { isApiProblem } from "./problem";

/** Maps a failed mutation to a message a staff member can act on. */
export function mutationError(error: unknown, fallback: string) {
  if (!isApiProblem(error)) return fallback;
  if (error.status === 429) return "Too many attempts. Wait a moment and try again.";
  if (error.status === 403) return "You do not have the permission this action needs.";
  if (error.status === 409) {
    if (error.code === "SELF_APPROVAL") return "You cannot decide your own request.";
    if (error.code === "LAST_SUPER_ADMIN") return "At least one active Super Admin must remain.";
    if (error.code === "SELF_ROLE_CHANGE") return "You cannot change your own roles.";
    return "This record changed since the page loaded. Reload and check the latest version.";
  }
  return error.detail ?? error.title;
}
