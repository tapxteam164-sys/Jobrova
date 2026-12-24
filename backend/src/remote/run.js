import prisma from "../config/prisma.js";
import { extractSections } from "../collector/parser/sections.js";
import { bumpVersion } from "../utils/cache.js";
import { fetchJobicy, JOBICY, mapJobicy } from "./jobicy.js";
import { fetchRemoteOk, mapRemoteOk, REMOTEOK } from "./remoteok.js";

const COOLDOWN_MS = 60 * 60 * 1000; // both sites ask for at most one pass per hour
const MAX_AGE_MS = 30 * 24 * 3600 * 1000; // older remote jobs are not saved

export const SOURCES = [
  { ...JOBICY, fetch: fetchJobicy, map: mapJobicy },
  { ...REMOTEOK, fetch: fetchRemoteOk, map: mapRemoteOk },
];

const key = (id) => `remote_last_${id}`;

async function getLast(id) {
  const row = await prisma.appSetting.findUnique({ where: { key: key(id) } });
  return row ? Number(row.value) || 0 : 0;
}

async function setLast(id, time) {
  await prisma.appSetting.deleteMany({ where: { key: key(id) } });
  await prisma.appSetting.create({ data: { key: key(id), value: String(time) } });
}

// For the admin page: when was each source last read, and when may it be read again?
export async function sourcesInfo(now = Date.now()) {
  return Promise.all(
    SOURCES.map(async (s) => {
      const last = await getLast(s.id);
      return {
        id: s.id,
        name: s.name,
        url: s.url,
        lastFetchAt: last ? new Date(last).toISOString() : null,
        nextAllowedAt: last && last + COOLDOWN_MS > now ? new Date(last + COOLDOWN_MS).toISOString() : null,
      };
    })
  );
}

// Reads the remote job sites, keeps only jobs open to Nigeria, and saves them.
export async function runRemoteFetch({ log = () => {}, fetchImpl = fetch, now = Date.now, sources = SOURCES } = {}) {
  const results = [];

  for (const s of sources) {
    const stats = { source: s.id, fetched: 0, notOpen: 0, tooOld: 0, blocked: 0, saved: 0, skipped: null, error: null };
    try {
      const last = await getLast(s.id);
      if (last && now() - last < COOLDOWN_MS) {
        const mins = Math.max(1, Math.round((now() - last) / 60000));
        stats.skipped = `read ${mins} minutes ago. ${s.name} allows one read per hour.`;
        log(`${s.name}: skipped, ${stats.skipped}`);
        results.push(stats);
        continue;
      }

      log(`${s.name}: reading...`);
      const { items, notes } = await s.fetch({ fetchImpl });
      await setLast(s.id, now());
      notes.forEach((n) => log(`${s.name}: note, ${n}`));
      stats.fetched = items.length;

      const rows = [];
      const seenGeo = new Set();
      for (const item of items) {
        let m;
        try {
          m = s.map(item);
        } catch (err) {
          log(`${s.name}: could not read one job (${err.message})`);
          continue;
        }
        if (m.geoText !== undefined && seenGeo.size < 8) seenGeo.add(m.geoText);
        if (m.skip === "notOpen") {
          stats.notOpen++;
          continue;
        }
        if (m.skip) continue;
        if (now() - m.postedAt.getTime() > MAX_AGE_MS) {
          stats.tooOld++;
          continue;
        }

        const details = extractSections(m.text);
        rows.push({
          sourceChannel: s.id,
          messageId: m.externalId,
          part: 0,
          kind: "remote",
          title: m.title,
          company: m.company,
          location: m.location,
          salary: m.salary,
          deadline: null,
          category: m.category,
          region: m.region,
          jobType: m.jobType,
          applyEmail: null,
          applyLink: m.applyLink,
          applyPhone: null,
          details,
          rawText: m.text || m.title,
          postedAt: m.postedAt,
        });
      }

      // Jobs you deleted in the admin page are never saved again
      let fresh = rows;
      if (rows.length) {
        const blocked = await prisma.blockedPost.findMany({
          where: { sourceChannel: s.id, messageId: { in: rows.map((r) => r.messageId) } },
          select: { messageId: true },
        });
        const blockedIds = new Set(blocked.map((b) => b.messageId));
        fresh = rows.filter((r) => !blockedIds.has(r.messageId));
        stats.blocked = rows.length - fresh.length;
      }

      if (fresh.length) {
        stats.saved = (await prisma.job.createMany({ data: fresh, skipDuplicates: true })).count;
      }

      log(`${s.name}: ${stats.fetched} read, ${stats.notOpen} not open to Nigeria, ${stats.saved} new jobs saved`);
      if (stats.fetched > 0 && rows.length === 0 && stats.notOpen === stats.fetched) {
        log(`${s.name}: none were open to Nigeria. Region texts seen: ${[...seenGeo].join(" | ")}`);
      }
    } catch (err) {
      stats.error = err.message;
      log(`${s.name}: failed, ${err.message}`);
    }
    results.push(stats);
  }

  const saved = results.reduce((n, r) => n + r.saved, 0);
  if (saved > 0) {
    await bumpVersion(); // the website shows the new jobs straight away
    log("Website refreshed");
  }
  return { saved, results };
}
