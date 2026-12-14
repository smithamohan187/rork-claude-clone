// Reading the invite file: a CSV with a header row containing name, and email and/or phone
// (same rules as api/services/fileParseService.ts in the app).
export interface CsvRow {
  name: string;
  email: string;
  phone: string;
}

export interface CsvPreviewRow extends CsvRow {
  status: "valid" | "invalid" | "duplicate";
  reason?: string;
}

export const MAX_CSV_ROWS = 500;

export const isValidEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const isValidPhone = (s: string): boolean => /^\+?[1-9]\d{6,14}$/.test(s.trim().replace(/[\s\-().]/g, ""));

// Splits CSV text into lines of cells (handles "quoted, cells" and doubled quotes).
function splitCsv(text: string): string[][] {
  const lines: string[][] = [];
  let cell = "";
  let line: string[] = [];
  let quoted = false;
  const endLine = () => {
    line.push(cell);
    cell = "";
    if (line.some((c) => c.trim() !== "")) lines.push(line);
    line = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      line.push(cell);
      cell = "";
    } else if (ch === "\n") endLine();
    else if (ch !== "\r") cell += ch;
  }
  endLine();
  return lines;
}

// The rows of the file, or an error that says what is wrong with its header.
export function parseCsv(text: string): { rows: CsvRow[]; headerError?: string; truncated?: boolean } {
  const lines = splitCsv(text.replace(/^﻿/, ""));
  if (lines.length === 0) return { rows: [] };
  const header = lines[0].map((h) => h.trim().toLowerCase());
  const [name, email, phone] = ["name", "email", "phone"].map((h) => header.indexOf(h));
  if (name === -1) return { rows: [], headerError: 'The first row must have a "name" column (and "email" and/or "phone").' };
  const body = lines.slice(1);
  const cell = (cols: string[], i: number) => (i >= 0 ? (cols[i] ?? "").trim() : "");
  return {
    rows: body.slice(0, MAX_CSV_ROWS).map((cols) => ({ name: cell(cols, name), email: cell(cols, email), phone: cell(cols, phone) })),
    truncated: body.length > MAX_CSV_ROWS,
  };
}

// Marks each row valid, invalid (with the reason) or a duplicate of an earlier row.
export function checkCsvRows(rows: CsvRow[]): CsvPreviewRow[] {
  const seen = new Set<string>();
  return rows.map((row): CsvPreviewRow => {
    if (!row.name) return { ...row, status: "invalid", reason: "Missing name" };
    if (row.email && !isValidEmail(row.email)) return { ...row, status: "invalid", reason: "Invalid email" };
    if (row.phone && !isValidPhone(row.phone)) return { ...row, status: "invalid", reason: "Invalid phone number" };
    if (!row.email && !row.phone) return { ...row, status: "invalid", reason: "Needs an email or a phone number" };
    const identifier = row.phone || row.email.toLowerCase();
    if (seen.has(identifier)) return { ...row, status: "duplicate", reason: "Repeated in the file" };
    seen.add(identifier);
    return { ...row, status: "valid" };
  });
}
