import { Prisma } from "@prisma/client";
import prisma from "../config/prisma.js";

const LOCAL = Prisma.raw(`((created_at AT TIME ZONE 'UTC') AT TIME ZONE 'Africa/Lagos')`);

// UTC time of 00:00 today in Lagos
function lagosTodayStart() {
  const shifted = new Date(Date.now() + 3600 * 1000);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - 3600 * 1000;
}

function sourceName(host) {
  if (!host) return "Direct";
  if (/google\./.test(host)) return "Google";
  if (/whatsapp|wa\.me/.test(host)) return "WhatsApp";
  if (/facebook|fb\.com|fb\.me/.test(host)) return "Facebook";
  if (/instagram/.test(host)) return "Instagram";
  if (/(^|\.)t\.co$|twitter|(^|\.)x\.com$/.test(host)) return "X (Twitter)";
  if (/(^|\.)t\.me$|telegram/.test(host)) return "Telegram";
  if (/bing\.|yahoo\.|duckduckgo/.test(host)) return "Other search";
  return host;
}

async function totalsSince(since) {
  const [row] = await prisma.$queryRaw`
    SELECT count(*) FILTER (WHERE type = 'view')::int AS views,
           count(DISTINCT visitor_id)::int AS visitors,
           count(DISTINCT session_id)::int AS visits
    FROM page_views WHERE created_at >= ${since}`;
  return row;
}

export async function stats(req, res) {
  try {
    const days = [7, 30, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const todayStart = lagosTodayStart();
    const since = new Date(todayStart - (days - 1) * 86400000);
    const today = new Date(todayStart);
    const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);

    const [totals, todayTotals, active, daily, nvr, freq, topVisitors, topJobs, topSearches, sources, devices] =
      await Promise.all([
        totalsSince(since),
        totalsSince(today),
        prisma.$queryRaw`SELECT count(DISTINCT visitor_id)::int AS n FROM page_views WHERE created_at >= ${fiveMinAgo}`,
        prisma.$queryRaw`
          SELECT to_char(date_trunc('day', ${LOCAL}), 'YYYY-MM-DD') AS day,
                 count(*) FILTER (WHERE type = 'view')::int AS views,
                 count(DISTINCT visitor_id)::int AS visitors,
                 count(DISTINCT session_id)::int AS visits
          FROM page_views WHERE created_at >= ${since}
          GROUP BY 1 ORDER BY 1`,
        prisma.$queryRaw`
          WITH firsts AS (SELECT visitor_id, min(created_at) AS first_seen FROM page_views GROUP BY visitor_id),
               active AS (SELECT DISTINCT visitor_id FROM page_views WHERE created_at >= ${since})
          SELECT count(*) FILTER (WHERE f.first_seen >= ${since})::int AS new_visitors,
                 count(*) FILTER (WHERE f.first_seen < ${since})::int AS returning_visitors
          FROM active a JOIN firsts f USING (visitor_id)`,
        prisma.$queryRaw`
          SELECT bucket, count(*)::int AS visitors FROM (
            SELECT CASE WHEN n = 1 THEN '1 visit' WHEN n = 2 THEN '2 visits'
                        WHEN n BETWEEN 3 AND 5 THEN '3 to 5 visits' ELSE '6 or more' END AS bucket
            FROM (SELECT visitor_id, count(DISTINCT session_id) AS n
                  FROM page_views WHERE created_at >= ${since} GROUP BY visitor_id) t
          ) b GROUP BY bucket`,
        prisma.$queryRaw`
          SELECT left(visitor_id, 6) AS id,
                 count(DISTINCT session_id)::int AS visits,
                 count(*) FILTER (WHERE type = 'view')::int AS views,
                 min(created_at) AS first_seen, max(created_at) AS last_seen,
                 max(device) AS device
          FROM page_views WHERE created_at >= ${since}
          GROUP BY visitor_id ORDER BY visits DESC, views DESC LIMIT 10`,
        prisma.$queryRaw`
          SELECT p.job_id AS id, j.title, j.company,
                 count(*)::int AS views, count(DISTINCT p.visitor_id)::int AS visitors
          FROM page_views p JOIN jobs j ON j.id = p.job_id
          WHERE p.type = 'view' AND p.created_at >= ${since}
          GROUP BY p.job_id, j.title, j.company ORDER BY views DESC LIMIT 10`,
        prisma.$queryRaw`
          SELECT term, count(*)::int AS searches FROM page_views
          WHERE type = 'search' AND term IS NOT NULL AND created_at >= ${since}
          GROUP BY term ORDER BY searches DESC LIMIT 10`,
        prisma.$queryRaw`
          SELECT coalesce(referrer, '') AS referrer, count(*)::int AS visits
          FROM page_views WHERE entry = true AND created_at >= ${since} GROUP BY 1`,
        prisma.$queryRaw`
          SELECT coalesce(device, 'unknown') AS name, count(DISTINCT visitor_id)::int AS visitors
          FROM page_views WHERE created_at >= ${since} GROUP BY 1 ORDER BY 2 DESC`,
      ]);

    // Fill days with no visitors, so the chart has no gaps
    const byDay = new Map(daily.map((d) => [d.day, d]));
    const series = [];
    for (let i = 0; i < days; i++) {
      const key = new Date(since.getTime() + 3600 * 1000 + i * 86400000).toISOString().slice(0, 10);
      series.push(byDay.get(key) ?? { day: key, views: 0, visitors: 0, visits: 0 });
    }

    const order = ["1 visit", "2 visits", "3 to 5 visits", "6 or more"];
    const frequency = order.map((b) => ({ bucket: b, visitors: freq.find((f) => f.bucket === b)?.visitors ?? 0 }));

    const sourceMap = new Map();
    for (const s of sources) sourceMap.set(sourceName(s.referrer), (sourceMap.get(sourceName(s.referrer)) ?? 0) + s.visits);

    res.set("Cache-Control", "no-store");
    res.json({
      days,
      totals,
      today: todayTotals,
      activeNow: active[0]?.n ?? 0,
      newVisitors: nvr[0]?.new_visitors ?? 0,
      returningVisitors: nvr[0]?.returning_visitors ?? 0,
      daily: series,
      frequency,
      topVisitors: topVisitors.map((v) => ({
        id: v.id,
        visits: v.visits,
        views: v.views,
        firstSeen: v.first_seen,
        lastSeen: v.last_seen,
        device: v.device,
      })),
      topJobs,
      topSearches,
      sources: [...sourceMap].map(([name, visits]) => ({ name, visits })).sort((a, b) => b.visits - a.visits),
      devices,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load statistics" });
  }
}
