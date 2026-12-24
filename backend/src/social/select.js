import prisma from "../config/prisma.js";

const DAY = 24 * 3600 * 1000;

const hasApply = (j) => !!(j.applyEmail || j.applyLink || j.applyPhone);

function notExpired(job, now) {
  if (!job.deadline) return true;
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  return new Date(job.deadline) >= today;
}

// Picks the two jobs for a round of posts:
//   1 remote job  = a random one from the jobs saved in the last 2 days
//   1 Nigeria job = the newest one (last 3 days) that people can apply to
// Jobs already posted, or listed in `exclude`, are never picked.
// If one kind has nothing new, it is simply left out.
export async function pickJobs({ exclude = [], now = new Date(), random = Math.random } = {}) {
  const [remoteRows, localRows] = await Promise.all([
    prisma.job.findMany({ where: { kind: "remote", createdAt: { gte: new Date(now - 2 * DAY) } }, orderBy: [{ postedAt: "desc" }], take: 100 }),
    prisma.job.findMany({ where: { kind: "local", createdAt: { gte: new Date(now - 3 * DAY) } }, orderBy: [{ postedAt: "desc" }], take: 100 }),
  ]);

  const all = [...remoteRows, ...localRows];
  const sent = all.length
    ? await prisma.socialPost.findMany({ where: { status: "sent", jobId: { in: all.map((j) => j.id) } }, select: { jobId: true } })
    : [];
  const skip = new Set([...sent.map((p) => p.jobId), ...exclude.map(Number)]);

  const remotePool = remoteRows.filter((j) => !skip.has(j.id) && j.title);
  const localPool = localRows
    .filter((j) => !skip.has(j.id) && j.title && hasApply(j) && notExpired(j, now))
    .sort((a, b) => new Date(b.postedAt ?? b.createdAt) - new Date(a.postedAt ?? a.createdAt));

  return {
    remote: remotePool.length ? remotePool[Math.floor(random() * remotePool.length)] : null,
    local: localPool[0] ?? null,
    pools: { remote: remotePool.length, local: localPool.length },
  };
}
