import prisma from "../config/prisma.js";
import { getChannels, runCollection, telegramConfigured } from "./run.js";

const MAX_RUN_MS = 4 * 60 * 1000; // give up after 4 minutes

const state = { running: false, runId: null, startedAt: null, log: [] };

function stamp(text) {
  const t = new Date().toLocaleTimeString("en-GB", { timeZone: "Africa/Lagos" });
  return `${t}  ${text}`;
}

export async function getStatus() {
  // A run left as "running" by a server restart can never finish
  if (!state.running) {
    await prisma.collectRun.updateMany({
      where: { status: "running" },
      data: { status: "failed", finishedAt: new Date(), error: "The server restarted during this run" },
    });
  }
  const runs = await prisma.collectRun.findMany({ orderBy: { id: "desc" }, take: 10 });
  return {
    running: state.running,
    startedAt: state.startedAt,
    log: state.log,
    configured: { telegram: telegramConfigured(), channels: getChannels() },
    runs,
  };
}

// Starts a run in the background and returns at once. The admin page checks progress.
export async function startRun(deps = {}) {
  if (state.running) return { started: false };

  state.running = true;
  state.startedAt = new Date();
  state.log = [];
  const log = (text) => state.log.push(stamp(text));

  const run = await prisma.collectRun.create({ data: { status: "running" } });
  state.runId = run.id;

  (async () => {
    try {
      const result = await Promise.race([
        runCollection({ log, ...deps }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Timed out after 4 minutes")), MAX_RUN_MS)),
      ]);
      log(`Done. ${result.saved} new jobs saved.`);
      await prisma.collectRun.update({
        where: { id: run.id },
        data: { status: "done", finishedAt: new Date(), saved: result.saved, summary: result.results },
      });
    } catch (err) {
      log(`Failed: ${err.message}`);
      await prisma.collectRun
        .update({ where: { id: run.id }, data: { status: "failed", finishedAt: new Date(), error: err.message } })
        .catch(() => {});
    } finally {
      state.running = false;
    }
  })();

  return { started: true, runId: run.id };
}
