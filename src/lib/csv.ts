/**
 * RFC 4180 CSV. Cells starting with = + - @ (or tab/CR) are prefixed with ' so spreadsheets
 * do not run them as formulas (CSV injection).
 */
export function toCsv(header: string[], rows: unknown[][]) {
  const cell = (value: unknown) => {
    let text = value == null ? "" : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
