// Cuts common word endings so "accounting" and "accountant" both find "account"
function stem(word) {
  const w = word.toLowerCase();
  const s = w.replace(/(?:ing|ants?|ers?|ors?|ions?|ies|es|s)$/, "");
  return s.length >= 4 ? s : w;
}

export function buildJobFilters(query) {
  const q = String(query.q || "").trim().slice(0, 100);
  const location = String(query.location || "").trim().slice(0, 60);
  const category = String(query.category || "").trim().slice(0, 60);
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit) || 20));

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Hide expired jobs (jobs with no deadline stay visible)
  const and = [{ OR: [{ deadline: null }, { deadline: { gte: today } }] }];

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

  if (location) {
    and.push({ location: { contains: location, mode: "insensitive" } });
  }
  if (category) {
    and.push({ category: { equals: category, mode: "insensitive" } });
  }

  // Same search = same signature = same Redis key
  const signature = JSON.stringify({
    q: words.join(" "),
    location: location.toLowerCase(),
    category: category.toLowerCase(),
    page,
    limit,
  });

  return { where: { AND: and }, page, limit, signature };
}