import { categorize } from "../collector/parser/fields.js";
import { htmlToText } from "./html.js";
import { formatSalary, normalizeJobType } from "./format.js";
import { openToNigeria } from "./regions.js";

export const JOBICY = { id: "jobicy", name: "Jobicy", url: "https://jobicy.com" };

const BASE = "https://jobicy.com/api/v2/remote-jobs";
export const USER_AGENT = "NaijaJob/1.0 (job board; remote jobs feed)";

// One pass asks a few questions: the latest jobs, jobs open "anywhere", and EMEA jobs.
// Jobicy allows one pass per hour, so we never do more than this in a run.
const QUERIES = [{ count: "50" }, { count: "50", geo: "anywhere" }, { count: "50", geo: "emea" }];

export async function fetchJobicy({ fetchImpl = fetch } = {}) {
  const byId = new Map();
  const notes = [];

  for (const q of QUERIES) {
    const label = q.geo ? `geo=${q.geo}` : "latest";
    try {
      const res = await fetchImpl(`${BASE}?${new URLSearchParams(q)}`, {
        headers: { Accept: "application/json", "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!Array.isArray(data?.jobs)) {
        throw new Error(`unexpected answer, it has: ${Object.keys(data ?? {}).slice(0, 8).join(", ") || "nothing"}`);
      }
      for (const j of data.jobs) if (j?.id != null) byId.set(Number(j.id), j);
    } catch (err) {
      notes.push(`${label} did not work (${err.message})`);
    }
  }

  if (byId.size === 0) throw new Error(notes.join("; ") || "no jobs came back");
  return { items: [...byId.values()], notes };
}

const first = (v) => (Array.isArray(v) ? v[0] : v);

// Returns null when the job is not open to Nigeria
export function mapJobicy(j) {
  const geoText = Array.isArray(j.jobGeo) ? j.jobGeo.join(", ") : String(j.jobGeo ?? j.geo ?? "");
  const eligible = openToNigeria(geoText);
  const base = { geoText };
  if (!eligible.ok) return { ...base, skip: "notOpen" };

  const title = String(j.jobTitle ?? j.title ?? "").trim();
  const id = Number(j.id);
  if (!title || !Number.isInteger(id) || id <= 0 || id > 2147483647) return { ...base, skip: "bad" };

  const industry = Array.isArray(j.jobIndustry) ? j.jobIndustry.join(" ") : String(j.jobIndustry ?? "");
  const text = htmlToText(j.jobDescription ?? j.jobExcerpt ?? "");
  const posted = new Date(String(j.pubDate ?? "").replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(String(j.pubDate)) ? "" : "Z"));

  return {
    ...base,
    source: JOBICY.id,
    externalId: id,
    title,
    company: j.companyName ? String(j.companyName).trim() : null,
    location: geoText.trim() || null,
    region: eligible.region,
    salary: formatSalary(
      j.salaryMin ?? j.annualSalaryMin,
      j.salaryMax ?? j.annualSalaryMax,
      j.salaryCurrency,
      j.salaryPeriod ?? "year"
    ),
    jobType: normalizeJobType(first(j.jobType)),
    category: categorize(title, industry),
    applyLink: String(j.url ?? ""),
    postedAt: Number.isNaN(posted.getTime()) ? new Date() : posted,
    text,
  };
}
