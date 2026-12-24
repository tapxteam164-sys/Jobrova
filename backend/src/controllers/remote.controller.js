import { getStatus, startRun } from "../remote/state.js";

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
    const result = await startRun();
    if (!result.started) return res.status(409).json({ error: "A remote fetch is already running" });
    res.status(202).json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not start" });
  }
}
