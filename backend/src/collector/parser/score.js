// Gives every post a score. High score = it is a real job post.
const SIGNALS = [
  [/\b(?:we\s*(?:are|'re)\s+hiring|now\s+hiring|hiring|vacanc(?:y|ies)|job\s+(?:opening|alert|opportunity)|recruitment|recruiting|is\s+seeking|are\s+seeking|looking\s+for)\b/i, 3],
  [/\b(?:apply|send\s+(?:your\s+|a\s+)?(?:cv|resume|application)|submit\s+(?:your\s+)?(?:cv|resume)|interested\s+(?:and\s+qualified\s+)?(?:candidates|applicants))\b/i, 3],
  [/\b(?:requirements?|qualifications?|responsibilities|experience)\b/i, 2],
  [/\b(?:deadline|closing\s+date|salary|compensation|job\s+type|full[- ]?time|part[- ]?time)\b/i, 1],
  [/\b(?:role|position)\b/i, 1],
];

const NEGATIVE = /\b(?:forex|crypto|airdrop|betting|giveaway|loan|investment|promo(?:tion)?|subscribe|join\s+(?:our|the|my)\s+(?:channel|group|whatsapp)|sponsored|advert)\b/i;

const HAS_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/;
const HAS_LINK = /https?:\/\/|\b(?:wa\.me|forms\.gle)\//i;

export const JOB_THRESHOLD = 5;

export function scoreJob(text) {
  let score = 0;
  for (const [re, pts] of SIGNALS) if (re.test(text)) score += pts;
  if (HAS_EMAIL.test(text)) score += 2;
  if (HAS_LINK.test(text)) score += 1;
  if (NEGATIVE.test(text)) score -= 4;
  return { score, isJob: score >= JOB_THRESHOLD };
}
