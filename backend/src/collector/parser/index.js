import { scoreJob } from "./score.js";
import { splitJobs } from "./split.js";
import { extractSections } from "./sections.js";
import {
  extractTitleCompany,
  extractLocation,
  extractSalary,
  extractDeadline,
  extractApply,
  categorize,
} from "./fields.js";

function normalize(raw) {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, "")
    .replace(/[•●▪◦]\s*/g, "- ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Input: the raw text of one Telegram post.
// Output: { isJob, score, jobs: [ {title, company, ...}, ... ] }
// One post can hold several jobs, so "jobs" is a list.
export function parseMessage(raw, now = new Date()) {
  const text = normalize(raw || "");
  const { score, isJob } = scoreJob(text);
  if (!isJob) return { isJob: false, score, jobs: [] };

  const fullApply = extractApply(text);
  const fullDeadline = extractDeadline(text, now);

  const jobs = splitJobs(text).map((block) => {
    const { title, company } = extractTitleCompany(block.text, block.heading);

    let apply = extractApply(block.text);
    if (!apply.email && !apply.link && !apply.phone) apply = fullApply;

    return {
      title,
      company,
      location: extractLocation(block.text),
      salary: extractSalary(block.text),
      deadline: extractDeadline(block.text, now) || fullDeadline,
      category: categorize(title, block.text),
      applyEmail: apply.email,
      applyLink: apply.link,
      applyPhone: apply.phone,
      details: extractSections(block.text),
      rawText: block.text,
    };
  });

  return { isJob: true, score, jobs };
}
