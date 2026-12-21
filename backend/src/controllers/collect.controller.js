import { getStatus, startRun } from "../collector/state.js";
import { getChannels, telegramConfigured } from "../collector/run.js";

export async function status(req, res) {
  try {
    res.json(await getStatus());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not read status" });
  }
}

export async function start(req, res) {
  try {
    if (!telegramConfigured()) {
      return res.status(400).json({ error: "Telegram is not set up. Add TG_API_ID, TG_API_HASH and TG_SESSION to backend/.env" });
    }
    if (getChannels().length === 0) {
      return res.status(400).json({ error: "No channels set. Add TG_CHANNELS to backend/.env" });
    }
    const result = await startRun();
    if (!result.started) return res.status(409).json({ error: "A collection is already running" });
    res.status(202).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not start" });
  }
}
