// "5m ago", "3h ago", "2d ago"
export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

export function isNew(iso: string | null): boolean {
  return !!iso && Date.now() - new Date(iso).getTime() < 24 * 3600 * 1000;
}

export type DeadlineInfo = { label: string; tone: "hot" | "warm" | "calm" | "closed" };

// "Closes in 3 days", with a colour that gets more urgent
export function deadlineInfo(iso: string | null): DeadlineInfo | null {
  if (!iso) return null;
  const d = new Date(iso);
  const target = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((target - today) / 86400000);

  if (days < 0) return { label: "Closed", tone: "closed" };
  if (days === 0) return { label: "Closes today", tone: "hot" };
  if (days === 1) return { label: "Closes tomorrow", tone: "hot" };
  if (days <= 3) return { label: `Closes in ${days} days`, tone: "hot" };
  if (days <= 7) return { label: `Closes in ${days} days`, tone: "warm" };
  const date = d.toLocaleDateString("en-NG", { day: "numeric", month: "short", timeZone: "UTC" });
  return { label: `Closes ${date}`, tone: "calm" };
}

export const DEADLINE_STYLES: Record<DeadlineInfo["tone"], string> = {
  hot: "bg-hot-soft text-hot",
  warm: "bg-accent-soft text-accent-ink",
  calm: "bg-brand-soft text-muted",
  closed: "bg-line text-muted",
};
