import crypto from "node:crypto";
import prisma from "../config/prisma.js";
import { cached } from "../utils/cache.js";
import { buildJobFilters } from "../utils/buildJobFilters.js";

const LIST_TTL = Number(process.env.CACHE_LIST_TTL) || 300;
const JOB_TTL = Number(process.env.CACHE_JOB_TTL) || 300;

// Only what the job cards need (no big rawText, to keep it fast)
const cardFields = {
  id: true,
  title: true,
  company: true,
  location: true,
  salary: true,
  deadline: true,
  category: true,
  applyEmail: true,
  applyLink: true,
  applyPhone: true,
  postedAt: true,
};

export async function getJobs(req, res) {
  try {
    const { where, page, limit, signature } = buildJobFilters(req.query);
    const key =
      "jobs:list:" + crypto.createHash("sha1").update(signature).digest("hex");

    const data = await cached(key, LIST_TTL, async () => {
      const [jobs, total] = await Promise.all([
        prisma.job.findMany({
          where,
          select: cardFields,
          orderBy: [{ postedAt: "desc" }, { id: "desc" }], // newest first
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.job.count({ where }),
      ]);
      const pages = Math.ceil(total / limit);
      return { jobs, total, page, pages, hasMore: page < pages };
    });

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load jobs" });
  }
}

export async function getJobById(req, res) {
  try {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid id" });

    const job = await cached(`jobs:one:${id}`, JOB_TTL, () =>
      prisma.job.findUnique({ where: { id } })
    );
    if (!job) return res.status(404).json({ error: "Job not found" });

    res.json(job);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load job" });
  }
}