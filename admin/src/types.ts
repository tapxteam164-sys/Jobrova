export type Stats = {
  days: number;
  totals: { views: number; visitors: number; visits: number };
  today: { views: number; visitors: number; visits: number };
  activeNow: number;
  newVisitors: number;
  returningVisitors: number;
  daily: { day: string; views: number; visitors: number; visits: number }[];
  frequency: { bucket: string; visitors: number }[];
  topVisitors: { id: string; visits: number; views: number; firstSeen: string; lastSeen: string; device: string | null }[];
  topJobs: { id: number; title: string | null; company: string | null; views: number; visitors: number }[];
  topSearches: { term: string; searches: number }[];
  sources: { name: string; visits: number }[];
  devices: { name: string; visitors: number }[];
};

export type ChannelResult = {
  channel: string;
  newPosts: number;
  saved: number;
  notJobs: number;
  expired: number;
  blocked: number;
  error: string | null;
};

export type CollectRun = {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "done" | "failed";
  saved: number;
  summary: ChannelResult[] | null;
  error: string | null;
};

export type CollectStatus = {
  running: boolean;
  startedAt: string | null;
  log: string[];
  configured: { telegram: boolean; channels: string[] };
  runs: CollectRun[];
};

export type RemoteResult = {
  source: string;
  fetched: number;
  notOpen: number;
  tooOld: number;
  blocked: number;
  saved: number;
  skipped: string | null;
  error: string | null;
};

export type RemoteRun = {
  id: number;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "done" | "failed";
  saved: number;
  summary: RemoteResult[] | null;
  error: string | null;
};

export type RemoteStatus = {
  running: boolean;
  startedAt: string | null;
  log: string[];
  sources: { id: string; name: string; url: string; lastFetchAt: string | null; nextAllowedAt: string | null }[];
  runs: RemoteRun[];
};

export type AdminJob = {
  id: number;
  kind: "local" | "remote";
  title: string | null;
  company: string | null;
  location: string | null;
  category: string | null;
  deadline: string | null;
  sourceChannel: string;
  postedAt: string | null;
  createdAt: string;
};

export type JobsList = { jobs: AdminJob[]; total: number; page: number; pages: number };
export type DayCount = { day: string; count: number };

export type SocialPlatform = { id: "telegram" | "facebook" | "x"; name: string; configured: boolean; ok: boolean; detail: string };

export type SocialDraft = {
  jobId: number;
  kind: "local" | "remote";
  title: string | null;
  company: string | null;
  location: string | null;
  salary: string | null;
  image: string;
  telegram: { text: string; buttonText: string; buttonUrl: string };
  facebook: { text: string };
  x: { text: string };
};

export type SocialPrepare = {
  drafts: SocialDraft[];
  pools: { remote: number; local: number };
  channelLink: string;
  configured: { telegram: boolean; facebook: boolean };
};

export type SocialResult = {
  id?: number;
  jobId: number;
  title?: string;
  platform: string;
  status: "sent" | "failed" | "skipped";
  url?: string | null;
  error?: string | null;
};

export type SocialHistoryRow = {
  id: number;
  jobId: number;
  platform: string;
  status: "sent" | "failed";
  url: string | null;
  error: string | null;
  createdAt: string;
  title: string;
  company: string | null;
  kind: "local" | "remote" | null;
};
