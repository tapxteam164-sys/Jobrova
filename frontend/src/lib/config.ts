import type { JobKind } from "../types";

export const SITE_NAME = "Naija Job";
export const PAGE_SIZE = 20; // jobs loaded at a time
export const MAX_SAVED = 100; // most jobs a visitor can save

// The two tabs
export const TABS: Record<JobKind, { label: string; path: string }> = {
  local: { label: "Nigeria Jobs", path: "/" },
  remote: { label: "Remote Jobs", path: "/remote" },
};

// Where remote jobs come from. These credits are required by the providers.
export const SOURCES: Record<string, { name: string; url: string }> = {
  jobicy: { name: "Jobicy", url: "https://jobicy.com" },
  remoteok: { name: "Remote OK", url: "https://remoteok.com" },
};

// Shown on the About page. Leave empty to hide the contact line.
export const CONTACT_EMAIL = "";
