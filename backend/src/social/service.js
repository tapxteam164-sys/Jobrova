import prisma from "../config/prisma.js";
import { brand, facebookConfigured, telegramChannel, telegramConfigured, telegramLink } from "./config.js";
import { facebookStatus, postFacebookPhoto } from "./facebook.js";
import { renderJobImage } from "./image.js";
import { pickJobs } from "./select.js";
import { sendTelegram, telegramStatus } from "./telegram.js";
import { buildFacebookText, buildTelegram, buildXText, imageTag, xLength } from "./text.js";

const PLATFORMS = ["telegram", "facebook"];

const imageFor = (job) =>
  renderJobImage({ title: job.title, company: job.company, tag: imageTag(job), kind: job.kind, brand: brand() });

// ---------- what the admin page shows at the top ----------
export async function status({ fetchImpl } = {}) {
  const check = async (id, name, configured, run, missing) => {
    if (!configured) return { id, name, configured: false, ok: false, detail: missing };
    try {
      return { id, name, configured: true, ok: true, detail: await run() };
    } catch (err) {
      return { id, name, configured: true, ok: false, detail: err.message };
    }
  };
  return Promise.all([
    check("telegram", "Telegram channel", telegramConfigured(), () => telegramStatus({ fetchImpl }), "Add SOCIAL_TELEGRAM_BOT_TOKEN and SOCIAL_TELEGRAM_CHANNEL to backend/.env"),
    check("facebook", "Facebook Page", facebookConfigured(), () => facebookStatus({ fetchImpl }), "Add SOCIAL_FACEBOOK_PAGE_ID and SOCIAL_FACEBOOK_PAGE_TOKEN to backend/.env"),
    Promise.resolve({ id: "x", name: "X", configured: true, ok: true, detail: "Copy and download. You post on X yourself." }),
  ]);
}

// ---------- step 1: pick the jobs and write the posts (nothing is sent) ----------
export async function prepare({ exclude = [] } = {}) {
  const link = telegramLink() || "https://t.me/your_channel";
  const { remote, local, pools } = await pickJobs({ exclude });
  const drafts = [];

  for (const job of [local, remote]) {
    if (!job) continue;
    const telegram = buildTelegram(job);
    const png = await imageFor(job);
    drafts.push({
      jobId: job.id,
      kind: job.kind,
      title: job.title,
      company: job.company,
      location: job.location,
      salary: job.salary,
      image: `data:image/png;base64,${png.toString("base64")}`,
      telegram,
      facebook: { text: buildFacebookText(job, link) },
      x: { text: buildXText(job, link) },
    });
  }
  return { drafts, pools, channelLink: link, configured: { telegram: telegramConfigured(), facebook: facebookConfigured() } };
}

// ---------- step 2: send ----------
async function alreadySent(jobId, platform) {
  const row = await prisma.socialPost.findFirst({ where: { jobId, platform, status: "sent" } });
  return !!row;
}

async function deliver(platform, job, payload, fetchImpl) {
  if (platform === "telegram") {
    return sendTelegram({ text: payload.text, buttonText: payload.buttonText, buttonUrl: payload.buttonUrl, fetchImpl });
  }
  return postFacebookPhoto({ message: payload.text, image: await imageFor(job), fetchImpl });
}

async function sendOne({ job, platform, payload, fetchImpl }) {
  const base = { jobId: job.id, platform, payload };
  if (platform === "telegram" && !telegramConfigured()) return { ...base, status: "failed", error: "Telegram is not connected" };
  if (platform === "facebook" && !facebookConfigured()) return { ...base, status: "failed", error: "Facebook is not connected" };
  try {
    const out = await deliver(platform, job, payload, fetchImpl);
    return { ...base, status: "sent", externalId: out.externalId, url: out.url };
  } catch (err) {
    return { ...base, status: "failed", error: err.message };
  }
}

export async function send({ drafts, platforms, fetchImpl }) {
  const wanted = PLATFORMS.filter((p) => platforms.includes(p));
  const results = [];

  for (const d of drafts) {
    const job = await prisma.job.findUnique({ where: { id: d.jobId } });
    if (!job) {
      results.push({ jobId: d.jobId, platform: "all", status: "failed", error: "This job no longer exists" });
      continue;
    }
    for (const platform of wanted) {
      if (await alreadySent(job.id, platform)) {
        results.push({ jobId: job.id, title: job.title, platform, status: "skipped", error: "Already posted" });
        continue;
      }
      const payload =
        platform === "telegram"
          ? { text: d.telegram.text, buttonText: d.telegram.buttonText, buttonUrl: d.telegram.buttonUrl }
          : { text: d.facebook.text };
      const r = await sendOne({ job, platform, payload, fetchImpl });
      const row = await prisma.socialPost.create({
        data: { jobId: job.id, platform, status: r.status, externalId: r.externalId ?? null, url: r.url ?? null, error: r.error ?? null, payload },
      });
      results.push({ id: row.id, jobId: job.id, title: job.title, platform, status: r.status, url: r.url ?? null, error: r.error ?? null });
    }
  }
  return results;
}

// You posted it on X by hand: remember it, so the job is not picked again
export async function markX(jobId) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) throw new Error("This job no longer exists");
  if (await alreadySent(jobId, "x")) return { already: true };
  await prisma.socialPost.create({ data: { jobId, platform: "x", status: "sent", payload: { manual: true } } });
  return { already: false };
}

export async function retry(postId, { fetchImpl } = {}) {
  const post = await prisma.socialPost.findFirst({ where: { id: postId } });
  if (!post || post.status !== "failed" || !PLATFORMS.includes(post.platform)) throw new Error("This post cannot be retried");
  if (await alreadySent(post.jobId, post.platform)) throw new Error("This job was already posted there");
  const job = await prisma.job.findUnique({ where: { id: post.jobId } });
  if (!job) throw new Error("This job no longer exists");

  const r = await sendOne({ job, platform: post.platform, payload: post.payload, fetchImpl });
  await prisma.socialPost.update({
    where: { id: postId },
    data: { status: r.status, externalId: r.externalId ?? null, url: r.url ?? null, error: r.error ?? null },
  });
  return { id: postId, status: r.status, url: r.url ?? null, error: r.error ?? null };
}

export async function history(limit = 50) {
  const rows = await prisma.socialPost.findMany({ orderBy: [{ id: "desc" }], take: limit });
  const jobs = rows.length
    ? await prisma.job.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.jobId))] } }, select: { id: true, title: true, company: true, kind: true } })
    : [];
  const byId = new Map(jobs.map((j) => [j.id, j]));
  return rows.map((r) => ({
    id: r.id,
    jobId: r.jobId,
    platform: r.platform,
    status: r.status,
    url: r.url,
    error: r.error,
    createdAt: r.createdAt,
    title: byId.get(r.jobId)?.title ?? "(job deleted)",
    company: byId.get(r.jobId)?.company ?? null,
    kind: byId.get(r.jobId)?.kind ?? null,
  }));
}

export { telegramChannel, xLength };
