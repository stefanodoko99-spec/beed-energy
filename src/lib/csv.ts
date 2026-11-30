// CSV for the admin (2026-11-30 audit): orders and offers out (for the accountant, for Excel), offers back in.
// Out: UTF-8 with a byte-order mark so Excel reads Albanian letters right, semicolons when asked (Excel in Albanian
// and most European locales expects them), every cell quoted when it has to be, and a cell that a spreadsheet would
// run as a formula (=, +, -, @ at the start) prefixed with an apostrophe.
// In: commas, semicolons or tabs (whichever the header line uses), quoted cells, a BOM, CRLF.

export type Cell = string | number | null | undefined;

/** The offers file: what the export writes and the import reads (sku = the product's address on the site). */
export const OFFER_CSV_HEAD = ['offer_id', 'sku', 'brand', 'model', 'seller', 'price_all', 'stock_qty', 'active'];

const risky = /^[=+\-@\t\r]/;
function cell(v: Cell, sep: string): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  let s = String(v);
  if (risky.test(s)) s = `'${s}`;
  return s.includes(sep) || /["\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(head: string[], rows: Cell[][], sep = ';'): string {
  return '﻿' + [head, ...rows].map((r) => r.map((v) => cell(v, sep)).join(sep)).join('\r\n') + '\r\n';
}

export function csvResponse(body: string, filename: string): Response {
  return new Response(body, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${filename.replace(/[^\w.-]/g, '_')}"`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  });
}

/** Parses CSV text into rows of trimmed cells. The separator is guessed from the first line. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const first = src.split(/\r?\n/, 1)[0] ?? '';
  const count = (c: string) => first.split(c).length - 1;
  const sep = [';', '\t', ','].sort((a, b) => count(b) - count(a))[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += ch;
    } else if (ch === '"' && cur.trim() === '') {
      quoted = true;
      cur = '';
    } else if (ch === sep) {
      row.push(cur.trim());
      cur = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cur.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cur = '';
    } else cur += ch;
  }
  row.push(cur.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}
