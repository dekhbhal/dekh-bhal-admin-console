const DAY_MS = 24 * 3600_000;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

function pick(value: string | string[] | undefined) {
  const text = Array.isArray(value) ? value[0] : value;
  return text && DATE.test(text) && !Number.isNaN(Date.parse(text)) ? text : undefined;
}

/**
 * Inclusive date range from ?from=YYYY-MM-DD&to=YYYY-MM-DD (UTC), defaulting to the last 7 days.
 * The API takes an inclusive start and exclusive end, so toIso is the day after `to`.
 */
export function dateRange(params: Record<string, string | string[] | undefined>, now = Date.now()) {
  let to = pick(params.to) ?? day(now);
  let from = pick(params.from) ?? day(Date.parse(to) - 6 * DAY_MS);
  if (from > to) [from, to] = [to, from];
  const fromMs = Date.parse(from);
  return {
    from,
    to,
    fromIso: new Date(fromMs).toISOString(),
    toIso: new Date(Date.parse(to) + DAY_MS).toISOString(),
    previousTo: day(fromMs - DAY_MS),
  };
}

/** "+12.5% vs previous 40" style comparison; falls back to the previous value alone. */
export function delta(current: number | null | undefined, previous: number | null | undefined, previousText: string) {
  if (current == null || previous == null || previous === 0) return `Previous ${previousText}`;
  const change = ((current - previous) / Math.abs(previous)) * 100;
  return `${change >= 0 ? "+" : ""}${change.toFixed(1)}% vs previous ${previousText}`;
}
