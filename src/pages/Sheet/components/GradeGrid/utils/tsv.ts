/** Parse a score typed or pasted into a cell. '' clears it; undefined means invalid. */
export function parseScore(raw: string): number | null | undefined {
  const s = raw.trim().replace(',', '.')
  if (s === '' || s === '—' || s === '-') return null
  const n = Number(s)
  if (!Number.isFinite(n) || n < 0 || n > 100) return undefined
  return Math.round(n)
}

/** Excel / Google Sheets put tab-separated rows on the clipboard. */
export function parseTsv(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop()
  return lines.map((l) => l.split('\t'))
}

export function toTsv(rows: (number | null)[][]): string {
  return rows.map((r) => r.map((v) => (v == null ? '' : String(v))).join('\t')).join('\n')
}
