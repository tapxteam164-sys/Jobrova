import prisma from "../config/prisma.js";
import { bumpVersion } from "../utils/cache.js";

const PAGE_SIZE = 25;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

// Nigeria is always UTC+1 (no daylight saving), so a Lagos day is easy to find
function lagosDayRange(day) {
  const start = new Date(`${day}T00:00:00+01:00`);
  if (Number.isNaN(start.getTime())) return null;
  return { gte: start, lt: new Date(start.getTime() + 24 * 3600 * 1000) };
}

// Deletes jobs AND remembers their Telegram posts, so they are never collected again
async function deleteWhere(where) {
  const rows = await prisma.job.findMany({
    where,
    select: { id: true, sourceChannel: true, messageId: true },
  });
  if (rows.length === 0) return 0;

  const seen = new Set();
  const blocked = [];
  for (const r of rows) {
    const key = `${r.sourceChannel}:${r.messageId}`;
    if (!seen.has(key)) {
      seen.add(key);
      blocked.push({ sourceChannel: r.sourceChannel, messageId: r.messageId });
    }
  }

  const [, deleted] = await prisma.$transaction([
    prisma.blockedPost.createMany({ data: blocked, skipDuplicates: true }),
    prisma.job.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } }),
  ]);

  await bumpVersion(); // the website stops showing them at once
  return deleted.count;
}

// "Which days did I collect jobs, and how many each day?"
export async function listDays(req, res) {
  try {
    const rows = await prisma.$queryRaw`
      SELECT to_char((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Africa/Lagos', 'YYYY-MM-DD') AS day,
             count(*)::int AS count
      FROM jobs
      GROUP BY 1
      ORDER BY 1 DESC
      LIMIT 90`;
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load days" });
  }
}

export async function listJobs(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const q = String(req.query.q || "").trim().slice(0, 80);
    const day = String(req.query.day || "");
    const kind = ["local", "remote"].includes(req.query.kind) ? req.query.kind : "";

    const where = {};
    if (kind) where.kind = kind;
    if (day) {
      const range = DAY_RE.test(day) && lagosDayRange(day);
      if (!range) return res.status(400).json({ error: "Bad day" });
      where.createdAt = range;
    }
    if (q) {
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { company: { contains: q, mode: "insensitive" } },
        { sourceChannel: { contains: q, mode: "insensitive" } },
      ];
    }

    const [jobs, total] = await Promise.all([
      prisma.job.findMany({
        where,
        select: {
          id: true,
          kind: true,
          title: true,
          company: true,
          location: true,
          category: true,
          deadline: true,
          sourceChannel: true,
          postedAt: true,
          createdAt: true,
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.job.count({ where }),
    ]);

    res.json({ jobs, total, page, pages: Math.ceil(total / PAGE_SIZE) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load jobs" });
  }
}

export async function deleteJob(req, res) {
  try {
    const id = parseInt(req.params.id);
    if (!id) return res.status(400).json({ error: "Invalid id" });
    res.json({ deleted: await deleteWhere({ id }) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete" });
  }
}

export async function deleteMany(req, res) {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter((n) => Number.isInteger(n) && n > 0) : [];
    if (ids.length === 0 || ids.length > 500) return res.status(400).json({ error: "Choose 1 to 500 jobs" });
    res.json({ deleted: await deleteWhere({ id: { in: ids } }) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete" });
  }
}

export async function deleteDay(req, res) {
  try {
    const day = req.params.date;
    const range = DAY_RE.test(day) && lagosDayRange(day);
    if (!range) return res.status(400).json({ error: "Bad day" });
    res.json({ deleted: await deleteWhere({ createdAt: range }) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not delete" });
  }
}
