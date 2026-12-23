export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

function ageText(ms: number) {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m old`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return `${hours}h old`;
  return `${Math.floor(hours / 24)}d old`;
}

/** Compact case age for queue rows, e.g. "3d old". */
export function formatAge(value?: string | null) {
  if (!value) return "—";
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return value;
  return ageText(Math.max(0, Date.now() - time));
}

/** Compact duration for metrics such as oldest pending case age. */
export function formatDurationSeconds(seconds?: number | null) {
  if (seconds == null) return "—";
  return ageText(seconds * 1000).replace(" old", "");
}

/** True when an ISO timestamp is in the past (e.g. an expired claim). */
export function isInPast(value?: string | null) {
  if (!value) return false;
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && time < Date.now();
}

/** Integer paise from the admin API to a display amount, e.g. 50000 → ₹500.00. */
export function formatPaise(paise?: number | null, currency = "INR") {
  if (paise == null) return "—";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(paise / 100);
}

/** Short display form of a UUID: the last 8 characters (random in v4, distinct in fixtures). */
export function shortId(id?: string | null) {
  return id ? id.slice(-8) : "—";
}

/** "120.50" rupees → 12050 paise, exactly (no float maths). Null when not a positive amount with ≤ 2 decimals. */
export function rupeesToPaise(text: string) {
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const paise = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return paise > 0 ? paise : null;
}
