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

export type AdminJob = {
  id: number;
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
