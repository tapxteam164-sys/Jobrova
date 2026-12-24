import { PLACES } from "../collector/parser/lists.js";
import { brand, SOURCE_NAMES } from "./config.js";

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

export function cut(text, max) {
  const t = clean(text);
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:\-\s]+$/, "") + "…";
}

const pick = (list, seed) => list[Math.abs(seed) % list.length];
const isRemote = (job) => job.kind === "remote";

// Same job = same wording each time, so the preview matches what is sent
export function hook(job) {
  const title = cut(job.title || "New job opening", 70);
  const company = cut(job.company, 40);
  if (company) {
    return pick(
      [`${company} is hiring: ${title}.`, `New job at ${company}: ${title}.`, `${title} wanted at ${company}.`],
      job.id
    );
  }
  return pick([`Now hiring: ${title}.`, `New job: ${title}.`, `Job alert: ${title}.`], job.id);
}

function formatDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// "📍 Lagos · 💰 ₦200,000 per month"
export function factsLine(job) {
  const parts = [];
  if (isRemote(job)) {
    parts.push("🌍 Remote, open to Nigeria");
    if (job.jobType) parts.push(job.jobType);
  } else if (job.location) {
    parts.push(`📍 ${cut(job.location, 40)}`);
  }
  if (job.salary) parts.push(`💰 ${cut(job.salary, 40)}`);
  return parts.join(" · ");
}

export function hashtags(job) {
  if (isRemote(job)) return "#RemoteJobs #Hiring";
  const place = PLACES.find((p) => new RegExp(`\\b${p.replace(/\s+/g, "\\s+")}\\b`, "i").test(job.location || ""));
  const city = place && !["FCT", "Nigeria"].includes(place) ? ` #${place.replace(/\s+/g, "")}Jobs` : "";
  return `#JobsInNigeria #Hiring${city}`;
}

const cta = (link) => `Read the full details and apply on our Telegram channel 👇\n${link}`;

export function buildFacebookText(job, link) {
  const intro = [hook(job), factsLine(job)].filter(Boolean).join("\n");
  return [intro, cta(link), hashtags(job)].join("\n\n");
}

// X counts every link as 23 characters, whatever its real length
export function xLength(text) {
  return [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;
}

export function buildXText(job, link) {
  const attempt = (parts) => parts.filter(Boolean).join("\n");
  const tags = hashtags(job).split(" ");
  const tries = [
    attempt([hook(job), factsLine(job), cta(link), tags.join(" ")]),
    attempt([hook(job), factsLine(job), cta(link), tags.slice(0, 2).join(" ")]),
    attempt([hook(job), cta(link), tags.slice(0, 2).join(" ")]),
    attempt([hook(job), cta(link)]),
  ];
  for (const t of tries) if (xLength(t) <= 280) return t;
  // very long title: shorten it until it fits
  const short = { ...job, title: cut(job.title, 40), company: cut(job.company, 25) };
  return attempt([hook(short), cta(link)]);
}

/* ---------------- Telegram ---------------- */

function linkButton(url) {
  if (/wa\.me|whatsapp/i.test(url)) return "Apply on WhatsApp";
  if (/forms\.gle|docs\.google\.com\/forms|typeform|jotform/i.test(url)) return "Open application form";
  return "Apply now";
}

export function waNumber(phone) {
  const d = String(phone).replace(/\D/g, "");
  if (d.startsWith("234")) return d;
  if (d.startsWith("0")) return "234" + d.slice(1);
  return d;
}

function requirementLines(job) {
  const section = job.details?.sections?.find((s) => s.title === "Requirements");
  return (section?.items ?? []).slice(0, 4).map((i) => `• ${cut(i.text, 110)}`);
}

// Remote job: only the key facts and the Apply button (which opens the source page)
function telegramRemote(job) {
  const lines = [`🌍 REMOTE JOB: ${cut(job.title, 100)}`, ""];
  if (job.company) lines.push(`Company: ${cut(job.company, 60)}`);
  if (job.salary) lines.push(`Pay: ${cut(job.salary, 60)}`);
  if (job.region) lines.push(`Open to: ${job.region}`);
  if (job.jobType) lines.push(`Type: ${job.jobType}`);
  if (job.category) lines.push(`Field: ${job.category}`);
  const source = SOURCE_NAMES[job.sourceChannel];
  if (source) lines.push("", `via ${source}`);

  const url = job.applyLink && /^https?:\/\//i.test(job.applyLink) ? job.applyLink : "";
  return { text: lines.join("\n"), buttonText: url ? "Apply now" : "", buttonUrl: url };
}

// Nigeria job: a fuller post, with how to apply
function telegramLocal(job) {
  const lines = [`🟢 HIRING: ${cut(job.title, 100)}`, ""];
  if (job.company) lines.push(`Company: ${cut(job.company, 60)}`);
  if (job.location) lines.push(`📍 ${cut(job.location, 60)}`);
  if (job.salary) lines.push(`💰 ${cut(job.salary, 60)}`);
  const deadline = formatDate(job.deadline);
  if (deadline) lines.push(`⏳ Deadline: ${deadline}`);

  const reqs = requirementLines(job);
  if (reqs.length) lines.push("", "Requirements:", ...reqs);

  const how = [];
  if (job.applyEmail) how.push(`✉️ ${job.applyEmail}`);
  if (job.applyPhone) how.push(`📞 ${job.applyPhone}`);
  if (how.length) lines.push("", "How to apply:", ...how);
  lines.push("", "Never pay money to apply for a job.");

  let buttonUrl = "";
  let buttonText = "";
  if (job.applyLink && /^https?:\/\//i.test(job.applyLink)) {
    buttonUrl = job.applyLink;
    buttonText = linkButton(job.applyLink);
  } else if (job.applyPhone) {
    const hello = encodeURIComponent(`Hello, I am interested in the ${job.title ?? "job"} position.`);
    buttonUrl = `https://wa.me/${waNumber(job.applyPhone)}?text=${hello}`;
    buttonText = "Apply on WhatsApp";
  }
  return { text: lines.join("\n"), buttonText, buttonUrl };
}

export function buildTelegram(job) {
  return isRemote(job) ? telegramRemote(job) : telegramLocal(job);
}

export function imageTag(job) {
  return isRemote(job) ? "Remote · Open to Nigeria" : job.location || "Nigeria";
}

export const BRAND = brand;
