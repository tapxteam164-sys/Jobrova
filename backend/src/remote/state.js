import prisma from "../config/prisma.js";
import { runRemoteFetch, sourcesInfo } from "./run.js";

const MAX_RUN_MS = 2 * 60 * 1000;
const state = { running: false, startedAt: null, log: [] };

const stamp = (text) => `${new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos" })}  ${text}`;

export async function getStatus() {
  if (!state.running) {
    await prisma.remoteRun.updateMany({
      where: { status: "running" },
      data: { status: "failed", finishedAt: new Date(), error: "The server restarted during this run" },
    });
  }
  return {
    running: state.running,
    startedAt: state.startedAt,
    log: state.log,
    sources: await sourcesInfo(),
    runs: await prisma.remoteRun.findMany({ orderBy: { id: "desc" }, take: 10 }),
  };
}

// Starts a run in the background and returns at once. The admin page checks progress.
export async function startRun(deps = {}) {
  if (state.running) return { started: false };

  state.running = true;
  state.startedAt = new Date();
  state.log = [];
  const log = (text) => state.log.push(stamp(text));
  const run = await prisma.remoteRun.create({ data: { status: "running" } });

  (async () => {
    try {
      const result = await Promise.race([
        runRemoteFetch({ log, ...deps }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Timed out after 2 minutes")), MAX_RUN_MS)),
      ]);
      log(`Done. ${result.saved} new remote jobs saved.`);
      await prisma.remoteRun.update({
        where: { id: run.id },
        data: { status: "done", finishedAt: new Date(), saved: result.saved, summary: result.results },
      });
    } catch (err) {
      log(`Failed: ${err.message}`);
      await prisma.remoteRun
        .update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), error: err.message } })
        .catch(() => {});
    } finally {
      state.running = false;
    }
  })();

  return { started: true, runId: run.id };
}
