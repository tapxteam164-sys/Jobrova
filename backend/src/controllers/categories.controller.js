import prisma from "../config/prisma.js";
import { cached } from "../utils/cache.js";

const CATEGORIES_TTL = Number(process.env.CACHE_CATEGORIES_TTL) || 600;

export async function getCategories(req, res) {
  try {
    const data = await cached("jobs:categories", CATEGORIES_TTL, async () => {
      const rows = await prisma.job.groupBy({
        by: ["category"],
        where: { category: { not: null } },
        _count: { category: true },
      });
      return rows
        .map((r) => ({ name: r.category, count: r._count.category }))
        .sort((a, b) => b.count - a.count);
    });

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load categories" });
  }
}