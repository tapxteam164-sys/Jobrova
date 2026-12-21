import { PLACES, CATEGORIES, ACRONYMS } from "./lists.js";
import { parseDate } from "./dates.js";

const EMOJI = /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
const clean = (s) =>
  s.replace(EMOJI, "").replace(/[*_#`]/g, "").replace(/\s+/g, " ").trim();
const trimEnd = (s) => s.replace(/[\s:;,.\-–—|!]+$/g, "").trim();

/* ---------------- TITLE + COMPANY ---------------- */

const LEAD_NOISE =
  /^(?:we\s*(?:are|'re)\s+hiring|now\s+hiring|urgently?\s+(?:hiring|needed|recruiting)|urgent\s+(?:hiring|recruitment|vacancy)|hiring|vacanc(?:y|ies)|job\s+(?:alert|opening|opportunity|vacancy|title)|recruitment)\b[\s!:.\-–—|]*/i;

const LABEL_LINE =
  /^(?:location|salary|compensation|job type|employment|qualification|experience|age|deadline|application deadline|apply|how to apply|requirements?|key responsibilities|about|accommodation|email|send|skills|education|language|driving|what we offer|minimum|responsibilities|duties)\b/i;

function stripNoise(line) {
  let l = line;
  for (let i = 0; i < 3; i++) {
    const next = l.replace(LEAD_NOISE, "").trim();
    if (next === l) break;
    l = next;
  }
  return l;
}

function looksLikeTitle(l) {
  if (!l || l.length < 3 || l.length > 110) return false;
  if (LABEL_LINE.test(l)) return false;
  if (/^[-–—•]/.test(l)) return false;
  if (/@|https?:\/\//.test(l)) return false;
  if (/[.?]$/.test(l)) return false;
  if (/^(?:are|do|can|would|have|we|our|an?|the|if)\b/i.test(l)) return false;
  if (l.split(" ").length > 14) return false;
  return true;
}

function toTitleCase(s) {
  const small = new Set(["and", "of", "the", "to", "in", "for", "at", "or", "a", "an", "&", "on"]);
  return s
    .toLowerCase()
    .split(" ")
    .map((w, i) => {
      const up = w.toUpperCase();
      if (ACRONYMS.has(up)) return up;
      if (i > 0 && small.has(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(" ");
}

function tidy(s) {
  if (!s) return null;
  let t = trimEnd(clean(s));
  if (!t) return null;
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length > 3 && t === t.toUpperCase()) t = toTitleCase(t); // fix ALL CAPS
  return t.slice(0, 100);
}

function validCompany(c) {
  if (!c) return false;
  if (/^(?:an?|the|we|our|this|are|you)\b/i.test(c)) return false;
  return c.split(" ").length <= 7 && /^[A-Z0-9]/.test(c);
}

export function extractTitleCompany(text, heading) {
  let title = null;
  let company = null;
  const lines = text.split("\n").map(clean).filter(Boolean);

  // 1. Where does the title come from?
  let candidate = heading ? clean(heading).replace(/^\d+[.)]\s*/, "") : null;

  if (!candidate) {
    const labelled = text.match(/^\W*(?:position|job title|role|vacancy)\s*[:\-–]\s*(.+)$/im);
    if (labelled) candidate = stripNoise(clean(labelled[1]));
  }

  if (!candidate) {
    for (const raw of lines.slice(0, 8)) {
      const l = stripNoise(raw);
      if (!l) continue;

      // "ACME Ltd is hiring a Driver"
      const hi = l.match(/^(.+?)\s+(?:is|are)\s+(?:currently\s+)?(?:hiring|recruiting|looking for|seeking|in need of)\s*(?:an?\s+)?(.*)$/i);
      if (hi && validCompany(hi[1]) && hi[2] && hi[2].split(" ").length <= 6) {
        company = hi[1];
        candidate = hi[2];
        break;
      }

      if (!looksLikeTitle(l)) continue;
      candidate = l;
      break;
    }
  }

  // 2. Split "Role | Company" or "Role at Company"
  if (candidate) {
    let m;
    if ((m = candidate.match(/^(.+?)\s*\|\s*(.+)$/))) {
      title = m[1];
      company = company || m[2];
    } else if ((m = candidate.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i))) {
      title = m[1];
      company = company || m[2];
    } else {
      title = candidate;
    }
  }

  // 3. Company from the text if the title didn't give one
  if (!company) {
    const lab = text.match(/^\W*(?:company|organi[sz]ation|employer)\s*[:\-–]\s*(.+)$/im);
    if (lab) company = clean(lab[1]);
  }
  if (!company) {
    for (const l of lines.slice(0, 15)) {
      const m = l.match(/^([A-Z][\w&.,'() -]{2,60}?)\s+is\s+(?:currently\s+)?(?:seeking|looking|hiring|recruiting|in need)/);
      if (m && validCompany(m[1])) {
        company = m[1];
        break;
      }
    }
  }

  // "Sales Rep - Ikeja" -> "Sales Rep" (the place goes in the location field)
  if (title) {
    const sp = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (sp && PLACE_RE.test(sp[2]) && sp[2].split(" ").length <= 4) title = sp[1];
  }

  title = tidy(title) || (lines[0] ? tidy(stripNoise(lines[0]).slice(0, 80)) : null);
  company = tidy(company);
  return { title, company };
}

/* ---------------- LOCATION ---------------- */

const PLACE_RE = new RegExp(
  "\\b(" + PLACES.map((p) => p.replace(/\s+/g, "\\s+")).join("|") + ")\\b",
  "i"
);

export function extractLocation(text) {
  let m = text.match(/📍\s*(?:Location\s*[:\-–]\s*)?(.+)/u);
  if (!m) m = text.match(/^\W*(?:job\s+location|work\s+location|location|based\s+in)\s*[:\-–]\s*(.+)$/im);
  if (m) {
    const v = trimEnd(clean(m[1]));
    if (v) return v.slice(0, 80);
  }
  const found = text.match(PLACE_RE);
  if (found) {
    const p = PLACES.find((x) => x.toLowerCase() === found[1].replace(/\s+/g, " ").toLowerCase());
    return p || found[1];
  }
  if (/\bremote\b/i.test(text)) return "Remote";
  return null;
}

/* ---------------- SALARY ---------------- */

const MONEY =
  /(?:₦|\bNGN\s?|\bN(?=\s?\d))\s?\d[\d,.]*(?:\s?(?:k|m|million)(?![a-z]))?(?:\s?(?:-|–|—|to)\s?(?:₦|\bNGN\s?|\bN)?\s?\d[\d,.]*(?:\s?(?:k|m|million)(?![a-z]))?)?(?:\s?(?:\/|per\s|a\s)?\s?(?:monthly|month|annum|yearly|year|weekly|week))?/i;

function normMoney(s) {
  return trimEnd(s.replace(/\bNGN\s?/gi, "₦").replace(/\bN(?=\s?\d)/g, "₦").replace(/\s+/g, " "));
}

export function extractSalary(text) {
  const lab = text.match(/^\W*(?:salary|compensation|pay|remuneration|stipend|wage)[^:\-–\n]{0,20}[:\-–]\s*(.+)$/im);
  if (lab) {
    const money = lab[1].match(MONEY);
    if (money) return normMoney(money[0]);
    if (/competitive|negotiable|attractive/i.test(lab[1])) return "Competitive";
  }
  const any = text.match(MONEY);
  return any ? normMoney(any[0]) : null;
}

/* ---------------- DEADLINE ---------------- */

export function extractDeadline(text, now = new Date()) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/(?:deadline|closing\s+date|closes?|apply\s+before|applications?\s+close|expires?)\b(.*)$/i);
    if (!m) continue;
    const d = parseDate(m[1] + " " + (lines[i + 1] || ""), now);
    if (d) return d;
  }
  return null;
}

/* ---------------- APPLY (email / link / phone) ---------------- */

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;
const URL_RE = /(?:https?:\/\/|\b(?:wa\.me|forms\.gle|bit\.ly)\/)[^\s)>\]]+/gi;
const PHONE = /(?:\+?234[\s-]?|\b0)[789][01]\d[\s-]?\d{3}[\s-]?\d{4}\b/g;
const GOOD_LINK = /form|docs\.google|forms\.gle|apply|career|job|recruit|wa\.me|workable|greenhouse|lever/i;

export function extractApply(text) {
  const email = (text.match(EMAIL) || [])[0] || null;

  const links = (text.match(URL_RE) || [])
    .map((u) => u.replace(/[.,;!?]+$/, ""))
    .map((u) => (/^https?:\/\//i.test(u) ? u : "https://" + u))
    .filter((u) => !/t\.me\/|telegram\./i.test(u));
  const link = links.find((u) => GOOD_LINK.test(u)) || links[0] || null;

  const noLinks = text.replace(URL_RE, " ").replace(EMAIL, " ");
  const phone = ((noLinks.match(PHONE) || [])[0] || "").trim() || null;

  return { email, link, phone };
}

/* ---------------- CATEGORY ---------------- */

export function categorize(title, text) {
  for (const [name, re] of CATEGORIES) if (title && re.test(title)) return name;
  const head = text.slice(0, 400);
  for (const [name, re] of CATEGORIES) if (re.test(head)) return name;
  return "Other";
}
