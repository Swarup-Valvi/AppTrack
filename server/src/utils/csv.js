// Small CSV helpers (RFC 4180): every cell is quoted on export, and the parser
// understands quoted cells containing commas, quotes and line breaks.

const FORMULA_START = /^[=+\-@\t\r]/;

// Cells starting with = + - @ get a ' prefix so spreadsheet apps show them as
// text instead of running them as formulas.
export const csvCell = (value) => {
  let str = value == null ? '' : String(value);
  if (FORMULA_START.test(str)) str = `'${str}`;
  return `"${str.replace(/"/g, '""')}"`;
};

// Undo the export's formula guard so a round trip keeps the original text.
export const uncsvCell = (value) => (/^'[=+\-@\t\r]/.test(value) ? value.slice(1) : value);

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const input = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else field += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}
