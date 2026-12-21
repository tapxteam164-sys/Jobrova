const FULL = ["january","february","march","april","may","june","july","august","september","october","november","december"];

function monthIndex(word) {
  const w = word.toLowerCase();
  if (w.length < 3) return null;
  const i = FULL.findIndex((m) => m.startsWith(w));
  return i === -1 ? null : i;
}

function build(year, month, day, now) {
  if (day < 1 || day > 31) return null;
  let y = year;
  if (!y) {
    // No year written: use this year, or next year if that date is long past
    y = now.getFullYear();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (Date.UTC(y, month, day) < today - 30 * 86400000) y += 1;
  }
  const d = new Date(Date.UTC(y, month, day));
  return d.getUTCMonth() === month ? d : null; // rejects 31 February etc.
}

// Finds the first valid date inside a piece of text. Returns a Date or null.
export function parseDate(str, now = new Date()) {
  const s = str.replace(/\s+/g, " ");

  // 24 December 2026 / 24th Dec, 2026
  for (const m of s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([A-Za-z]{3,9})\.?,?\s*(\d{4})?/g)) {
    const mi = monthIndex(m[2]);
    if (mi === null) continue;
    const d = build(m[3] ? +m[3] : null, mi, +m[1], now);
    if (d) return d;
  }

  // December 28, 2026 / Dec 28th
  for (const m of s.matchAll(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})(?!\d)(?:st|nd|rd|th)?,?\s*(\d{4})?/g)) {
    const mi = monthIndex(m[1]);
    if (mi === null) continue;
    const d = build(m[3] ? +m[3] : null, mi, +m[2], now);
    if (d) return d;
  }

  // 28/12/2026 (Nigerian order: day first)
  const n = s.match(/\b(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})\b/);
  if (n) {
    const y = +n[3] < 100 ? 2000 + +n[3] : +n[3];
    const d = build(y, +n[2] - 1, +n[1], now);
    if (d) return d;
  }
  return null;
}
