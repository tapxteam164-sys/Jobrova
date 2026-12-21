const TZ = "Africa/Lagos";

export const fmtDateTime = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-NG", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "-";

// "2026-12-19" -> "Sat, 19 Dec 2026"
export const fmtDay = (day: string) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-NG", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const fmtShortDay = (day: string) =>
  new Date(day + "T12:00:00Z").toLocaleDateString("en-NG", { timeZone: "UTC", day: "numeric", month: "short" });

export const SITE_URL: string = import.meta.env.VITE_SITE_URL ?? "http://localhost:5173";
