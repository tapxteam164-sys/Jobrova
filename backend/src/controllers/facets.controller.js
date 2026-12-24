import prisma from "../config/prisma.js";
import { cached } from "../utils/cache.js";
import { normalizeKind, visibleConditions } from "../utils/buildJobFilters.js";

const TTL = Number(process.env.CACHE_CATEGORIES_TTL) || 600;
const clean = (rows, field) =>
  rows
    .filter((r) => r[field])
    .map((r) => ({ name: r[field], count: r._count[field] }))
    .sort((a, b) => b.count - a.count);

// The filter choices for the Remote Jobs tab: regions and job types, with counts
export async function getFacets(req, res) {
  try {
    const kind = normalizeKind(req.query.kind);
    const data = await cached(`jobs:facets:${kind}`, TTL, async () => {
      const where = { AND: visibleConditions(kind) };
      const [regions, jobTypes] = await Promise.all([
        prisma.job.groupBy({ by: ["region"], where, _count: { region: true } }),
        prisma.job.groupBy({ by: ["jobType"], where, _count: { jobType: true } }),
      ]);
      return { regions: clean(regions, "region"), jobTypes: clean(jobTypes, "jobType") };
    });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load filters" });
  }
}

// The numbers shown on the two tabs
export async function getCounts(req, res) {
  try {
    const data = await cached("jobs:counts", TTL, async () => {
      const [local, remote] = await Promise.all([
        prisma.job.count({ where: { AND: visibleConditions("local") } }),
        prisma.job.count({ where: { AND: visibleConditions("remote") } }),
      ]);
      return { local, remote };
    });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load counts" });
  }
}
