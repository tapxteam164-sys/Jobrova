const SYMBOLS = { USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$" };

// 80000, 120000, "USD", "yearly" -> "$80,000 - $120,000 per year"
export function formatSalary(min, max, currency = "USD", period = "year") {
  const a = Number(min) || 0;
  const b = Number(max) || 0;
  if (!a && !b) return null;
  const code = String(currency || "USD").toUpperCase();
  const sym = SYMBOLS[code] ?? `${code} `;
  const n = (x) => x.toLocaleString("en-US");
  const per = /month/i.test(period) ? "month" : /week/i.test(period) ? "week" : /day/i.test(period) ? "day" : /hour/i.test(period) ? "hour" : "year";
  const range = a && b && a !== b ? `${sym}${n(a)} - ${sym}${n(b)}` : `${sym}${n(a || b)}`;
  return `${range} per ${per}`;
}

export function normalizeJobType(value) {
  const v = (Array.isArray(value) ? value.join(" ") : String(value ?? "")).toLowerCase();
  if (/full[\s_-]?time/.test(v)) return "Full-time";
  if (/part[\s_-]?time/.test(v)) return "Part-time";
  if (/contract/.test(v)) return "Contract";
  if (/freelance/.test(v)) return "Freelance";
  if (/intern/.test(v)) return "Internship";
  if (/temporary|temp\b/.test(v)) return "Temporary";
  return null;
}
