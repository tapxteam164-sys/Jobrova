import "dotenv/config";
import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import { PrismaClient } from "@prisma/client";
import { CHANNELS } from "./config.js";
import { parseMessage } from "./parser/index.js";

const FIRST_RUN_LIMIT = 40; // first time on a channel: only the latest posts
const PAGE_SIZE = 100; // posts per request when catching up
const MAX_NEW = 500; // safety cap per channel per run

const prisma = new PrismaClient();
const client = new TelegramClient(
  new StringSession(process.env.TG_SESSION),
  Number(process.env.TG_API_ID),
  process.env.TG_API_HASH,
  { connectionRetries: 5 }
);

const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(1) + "s";

// Telegram returns posts NEWEST first. With a bookmark (minId) we page
// backwards until we reach the bookmark, so nothing in between is missed.
async function fetchNew(channel, minId) {
  if (!minId) return client.getMessages(channel, { limit: FIRST_RUN_LIMIT });

  const all = [];
  let offsetId = 0;
  while (all.length < MAX_NEW) {
    const page = await client.getMessages(channel, { limit: PAGE_SIZE, minId, offsetId });
    if (!page.length) break;
    all.push(...page);
    offsetId = page[page.length - 1].id; // oldest post of this page
    if (page.length < PAGE_SIZE) break;
  }
  return all;
}

// Tells the API's Redis cache that new jobs exist (optional)
async function bumpCache() {
  if (!process.env.REDIS_URL) return;
  try {
    const { default: Redis } = await import("ioredis");
    const redis = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 5000 });
    await redis.incr("jobs:version");
    await redis.quit();
    console.log("Cache refreshed");
  } catch (err) {
    console.error("Could not refresh cache (it will expire by itself):", err.message);
  }
}

const today = new Date();
today.setUTCHours(0, 0, 0, 0);

await client.connect();
console.log(`Connected (${secs()})`);

let totalSaved = 0;

for (const channel of CHANNELS) {
  try {
    const cursor = await prisma.channelCursor.findUnique({ where: { channel } });
    const messages = await fetchNew(channel, cursor?.lastMsgId ?? 0);

    if (messages.length === 0) {
      console.log(`${channel}: no new posts (${secs()})`);
      continue;
    }

    // Newest first from Telegram -> save oldest first, so ids grow with time
    const ordered = [...messages].sort((a, b) => a.id - b.id);

    const rows = [];
    let notJobs = 0;
    let expired = 0;

    for (const m of ordered) {
      const text = m.message;
      if (!text || text.length < 40) continue;
      try {
        const result = parseMessage(text);
        if (!result.isJob) {
          notJobs++;
          continue;
        }
        result.jobs.forEach((j, part) => {
          if (j.deadline && j.deadline < today) {
            expired++;
            return;
          }
          rows.push({
            sourceChannel: channel,
            messageId: m.id,
            part,
            title: j.title,
            company: j.company,
            location: j.location,
            salary: j.salary,
            deadline: j.deadline,
            category: j.category,
            applyEmail: j.applyEmail,
            applyLink: j.applyLink,
            applyPhone: j.applyPhone,
            details: j.details,
            rawText: j.rawText,
            postedAt: new Date(m.date * 1000),
          });
        });
      } catch (err) {
        console.error(`${channel} #${m.id}: could not parse -`, err.message);
      }
    }

    // One database call for all jobs of this channel
    const saved = rows.length
      ? (await prisma.job.createMany({ data: rows, skipDuplicates: true })).count
      : 0;

    // Move the bookmark to the newest post seen (also the skipped ones)
    const newest = Math.max(...messages.map((m) => m.id));
    await prisma.channelCursor.upsert({
      where: { channel },
      update: { lastMsgId: newest },
      create: { channel, lastMsgId: newest },
    });

    totalSaved += saved;
    console.log(
      `${channel}: ${messages.length} new posts | ${saved} jobs saved | ${notJobs} not jobs | ${expired} expired (${secs()})`
    );
  } catch (err) {
    console.error(`${channel}: failed -`, err.message);
  }
}

if (totalSaved > 0) await bumpCache();

await prisma.$disconnect();
await client.disconnect();
console.log(`Done in ${secs()}`);
process.exit(0);