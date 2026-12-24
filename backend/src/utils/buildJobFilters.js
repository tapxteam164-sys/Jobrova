const REGIONS = ["Worldwide", "Africa", "EMEA"];
const REMOTE_MAX_AGE_MS = 30 * 24 * 3600 * 1000; // remote jobs older than this are hidden

export function normalizeKind(value) {
  return value === "remote" ? "remote" : "local";
}

// The rules for "a job people can see", used by the list, counts and filters
export function visibleConditions(kind) {
  if (kind === "remote") {
    return [{ kind: "remote" }, { postedAt: { gte: new Date(Date.now() - REMOTE_MAX_AGE_MS) } }];
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // Nigeria jobs: hide expired ones (jobs with no deadline stay visible)
  return [{ kind: "local" }, { OR: [{ deadline: null }, { deadline: { gte: today } }] }];
}

// Cuts common word endings so "accounting" and "accountant" both find "account"
function stem(word) {
  const w = word.toLowerCase();
  const s = w.replace(/(?:ing|ants?|ers?|ors?|ions?|ies|es|s)$/, "");
  return s.length >= 4 ? s : w;
}

export function buildJobFilters(query) {
  const kind = normalizeKind(query.kind);
  const q = String(query.q || "").trim().slice(0, 100);
  const location = String(query.location || "").trim().slice(0, 60);
  const category = String(query.category || "").trim().slice(0, 60);
  const region = REGIONS.find((r) => r.toLowerCase() === String(query.region || "").toLowerCase()) ?? "";
  const jobType = String(query.jobType || "").trim().slice(0, 30);
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 20));

  const and = [...visibleConditions(kind)];

  // Every search word must appear somewhere in the job
  const words = q.split(/\s+/).filter(Boolean).slice(0, 8).map(stem);
  for (const word of words) {
    and.push({
      OR: [
        { title: { contains: word, mode: "insensitive" } },
        { company: { contains: word, mode: "insensitive" } },
        { location: { contains: word, mode: "insensitive" } },
        { category: { contains: word, mode: "insensitive" } },
        { rawText: { contains: word, mode: "insensitive" } },
      ],
    });
  }

  if (location) and.push({ location: { contains: location, mode: "insensitive" } });
  if (category) and.push({ category: { equals: category, mode: "insensitive" } });
  if (kind === "remote" && region) and.push({ region });
  if (kind === "remote" && jobType) and.push({ jobType: { equals: jobType, mode: "insensitive" } });

  // Same search = same signature = same Redis key
  const signature = JSON.stringify({
    kind,
    q: words.join(" "),
    location: location.toLowerCase(),
    category: category.toLowerCase(),
    region,
    jobType: jobType.toLowerCase(),
    page,
    limit,
  });

  return { where: { AND: and }, page, limit, signature };
}
