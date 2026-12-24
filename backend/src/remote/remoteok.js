import { categorize } from "../collector/parser/fields.js";
import { htmlToText } from "./html.js";
import { formatSalary, normalizeJobType } from "./format.js";
import { openToNigeria } from "./regions.js";
import { USER_AGENT } from "./jobicy.js";

export const REMOTEOK = { id: "remoteok", name: "Remote OK", url: "https://remoteok.com" };

export async function fetchRemoteOk({ fetchImpl = fetch } = {}) {
  const res = await fetchImpl("https://remoteok.com/api", {
    headers: { Accept: "application/json", "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error("unexpected answer (not a list)");
  // The first item is a legal notice, not a job
  const items = data.filter((x) => x && x.id && (x.position || x.title));
  if (items.length === 0) throw new Error("no jobs came back");
  return { items, notes: [] };
}

// Returns null when the job is not open to Nigeria
export function mapRemoteOk(j) {
  const geoText = String(j.location ?? "");
  // On Remote OK an empty location means "Worldwide"
  const eligible = openToNigeria(geoText, { emptyMeansWorldwide: true });
  const base = { geoText: geoText || "(empty)" };
  if (!eligible.ok) return { ...base, skip: "notOpen" };

  const title = String(j.position ?? j.title ?? "").trim();
  const id = Number(j.id);
  if (!title || !Number.isInteger(id) || id <= 0 || id > 2147483647) return { ...base, skip: "bad" };

  const tags = Array.isArray(j.tags) ? j.tags.join(" ") : "";
  const link = String(j.url ?? "");
  const posted = j.epoch ? new Date(Number(j.epoch) * 1000) : new Date(j.date);

  return {
    ...base,
    source: REMOTEOK.id,
    externalId: id,
    title,
    company: j.company ? String(j.company).trim() : null,
    location: geoText.trim() || "Worldwide",
    region: eligible.region,
    salary: formatSalary(j.salary_min, j.salary_max, "USD", "year"),
    jobType: normalizeJobType(tags),
    category: categorize(title, tags),
    applyLink: link.startsWith("/") ? `https://remoteok.com${link}` : link,
    postedAt: Number.isNaN(posted.getTime()) ? new Date() : posted,
    text: htmlToText(j.description ?? ""),
  };
}
