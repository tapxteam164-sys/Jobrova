// Social media settings come from backend/.env. Nothing secret is kept in the code.

export const brand = () => process.env.SOCIAL_BRAND || "Jobrova";

// "@jobrova", "jobrova" or "https://t.me/jobrova" all mean the same channel
export function telegramChannel() {
  const raw = (process.env.SOCIAL_TELEGRAM_CHANNEL || "").trim().replace(/^https?:\/\/t\.me\//i, "");
  if (!raw) return "";
  return /^-?\d+$/.test(raw) ? raw : "@" + raw.replace(/^@/, "");
}

// The link people are sent to. Normally just the channel address.
export function telegramLink() {
  if (process.env.SOCIAL_TELEGRAM_LINK) return process.env.SOCIAL_TELEGRAM_LINK.trim();
  const ch = telegramChannel();
  return ch.startsWith("@") ? `https://t.me/${ch.slice(1)}` : "";
}

export const telegramToken = () => process.env.SOCIAL_TELEGRAM_BOT_TOKEN || "";
export const facebookPageId = () => process.env.SOCIAL_FACEBOOK_PAGE_ID || "";
export const facebookToken = () => process.env.SOCIAL_FACEBOOK_PAGE_TOKEN || "";

export const telegramConfigured = () => !!(telegramToken() && telegramChannel());
export const facebookConfigured = () => !!(facebookPageId() && facebookToken());

// Remote job sites we must credit
export const SOURCE_NAMES = { jobicy: "Jobicy", remoteok: "Remote OK" };
