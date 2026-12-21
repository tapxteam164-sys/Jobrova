import { TelegramClient } from "telegram";
import { StringSession } from "telegram/sessions/index.js";
import prisma from "../config/prisma.js";
import { bumpVersion } from "../utils/cache.js";
import { parseMessage } from "./parser/index.js";

const FIRST_RUN_LIMIT = 40; // first time on a channel: only the latest posts
const PAGE_SIZE = 100; // posts per request when catching up
const MAX_NEW = 500; // safety cap per channel per run

// Channels come from TG_CHANNELS in .env:  TG_CHANNELS=channel_one,channel_two
export function getChannels() {
  return (process.env.TG_CHANNELS || "")
    .split(",")
    .map((s) => s.trim().replace(/^@/, "").replace(/^https?:\/\/t\.me\//i, ""))
    .filter(Boolean);
}

export function telegramConfigured() {
  return !!(process.env.TG_API_ID && process.env.TG_API_HASH && process.env.TG_SESSION);
}

async function defaultClient() {
  const client = new TelegramClient(
    new StringSession(process.env.TG_SESSION),
    Number(process.env.TG_API_ID),
    process.env.TG_API_HASH,
    { connectionRetries: 3 }
  );
  client.setLogLevel("error");
  await client.connect();
  return client;
}

// Telegram returns posts NEWEST first. With a bookmark (minId) we page
// backwards until we reach the bookmark, so nothing in between is missed.
async function fetchNew(client, channel, minId) {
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

async function collectChannel(client, channel, log) {
  const stats = { channel, newPosts: 0, saved: 0, notJobs: 0, expired: 0, blocked: 0, error: null };

  const cursor = await prisma.channelCursor.findUnique({ where: { channel } });
  const messages = await fetchNew(client, channel, cursor?.lastMsgId ?? 0);
  stats.newPosts = messages.length;

  if (messages.length === 0) {
    log(`${channel}: no new posts`);
    return stats;
  }

  // Telegram sends newest first -> save oldest first, so ids grow with time
  const ordered = [...messages].sort((a, b) => a.id - b.id);
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  let rows = [];
  for (const m of ordered) {
    const text = m.message;
    if (!text || text.length < 40) continue;
    try {
      const result = parseMessage(text);
      if (!result.isJob) {
        stats.notJobs++;
        continue;
      }
      result.jobs.forEach((j, part) => {
        if (j.deadline && j.deadline < today) {
          stats.expired++;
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
      log(`${channel} #${m.id}: could not read this post (${err.message})`);
    }
  }

  // Posts you deleted in the admin page are never saved again
  if (rows.length) {
    const ids = [...new Set(rows.map((r) => r.messageId))];
    const blocked = await prisma.blockedPost.findMany({
      where: { sourceChannel: channel, messageId: { in: ids } },
      select: { messageId: true },
    });
    const blockedIds = new Set(blocked.map((b) => b.messageId));
    const before = rows.length;
    rows = rows.filter((r) => !blockedIds.has(r.messageId));
    stats.blocked = before - rows.length;
  }

  if (rows.length) {
    stats.saved = (await prisma.job.createMany({ data: rows, skipDuplicates: true })).count;
  }

  // Move the bookmark to the newest post seen (also the skipped ones)
  const newest = Math.max(...messages.map((m) => m.id));
  await prisma.channelCursor.upsert({
    where: { channel },
    update: { lastMsgId: newest },
    create: { channel, lastMsgId: newest },
  });

  log(`${channel}: ${stats.newPosts} new posts, ${stats.saved} jobs saved, ${stats.notJobs} not jobs, ${stats.expired} expired`);
  return stats;
}

// Collects from every channel. `log(text)` is called with progress messages.
// `createClient` can be replaced in tests.
export async function runCollection({ log = () => {}, createClient = defaultClient } = {}) {
  const channels = getChannels();
  if (channels.length === 0) throw new Error("No channels set. Add TG_CHANNELS to backend/.env");

  log("Connecting to Telegram...");
  const client = await createClient();
  const results = [];

  try {
    for (const channel of channels) {
      try {
        results.push(await collectChannel(client, channel, log));
      } catch (err) {
        const hint = /AUTH_KEY|SESSION/i.test(err.message)
          ? " (Telegram login expired: run npm run login in the collector folder and update TG_SESSION)"
          : "";
        log(`${channel}: failed - ${err.message}${hint}`);
        results.push({ channel, newPosts: 0, saved: 0, notJobs: 0, expired: 0, blocked: 0, error: err.message });
      }
    }
  } finally {
    try {
      await client.disconnect();
      await client.destroy?.();
    } catch {
      /* ignore */
    }
  }

  const saved = results.reduce((n, r) => n + r.saved, 0);
  if (saved > 0) {
    await bumpVersion(); // the website shows the new jobs straight away
    log("Website refreshed");
  }
  return { saved, results };
}
