// Anonymous visit counting for the owner's statistics.
// No name, no IP address and no cookie is stored. A random id stays in the
// visitor's own browser so we can tell new visitors from returning ones.

const BASE = import.meta.env.VITE_API_URL ?? "";

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }
}

function stored(storage: Storage, key: string): string {
  try {
    let value = storage.getItem(key);
    if (!value) {
      value = randomId();
      storage.setItem(key, value);
    }
    return value;
  } catch {
    return randomId(); // storage blocked: still works, just not remembered
  }
}

type TrackEvent = { type: "view" | "search"; path: string; jobId?: number; term?: string };

export function track(event: TrackEvent) {
  if (navigator.doNotTrack === "1") return;

  // The first page of a visit also reports where the visitor came from
  let entry = false;
  try {
    if (!sessionStorage.getItem("nj_entry")) {
      sessionStorage.setItem("nj_entry", "1");
      entry = true;
    }
  } catch {
    /* ignore */
  }

  let referrer = "";
  if (entry && document.referrer) {
    try {
      const host = new URL(document.referrer).hostname;
      if (host !== window.location.hostname) referrer = host;
    } catch {
      /* ignore */
    }
  }

  fetch(`${BASE}/api/track`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    keepalive: true,
    body: JSON.stringify({
      ...event,
      visitorId: stored(localStorage, "nj_vid"),
      sessionId: stored(sessionStorage, "nj_sid"),
      entry,
      referrer,
    }),
  }).catch(() => {
    /* counting must never bother the visitor */
  });
}
