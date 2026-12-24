import * as social from "../social/service.js";

const asInt = (v) => (Number.isInteger(v) && v > 0 && v < 2147483647 ? v : null);
const text = (v, max) => (typeof v === "string" && v.trim().length > 0 && v.length <= max ? v.trim() : null);

function fail(res, err, fallback) {
  console.error(err);
  res.status(500).json({ error: fallback });
}

export async function socialStatus(req, res) {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ platforms: await social.status() });
  } catch (err) {
    fail(res, err, "Could not check the connections");
  }
}

export async function socialPrepare(req, res) {
  try {
    const exclude = Array.isArray(req.body?.exclude) ? req.body.exclude.map(asInt).filter(Boolean).slice(0, 100) : [];
    res.set("Cache-Control", "no-store");
    res.json(await social.prepare({ exclude }));
  } catch (err) {
    fail(res, err, "Could not prepare the posts");
  }
}

export async function socialSend(req, res) {
  try {
    const body = req.body || {};
    const platforms = Array.isArray(body.platforms) ? body.platforms.filter((p) => ["telegram", "facebook"].includes(p)) : [];
    if (platforms.length === 0) return res.status(400).json({ error: "Choose at least one platform" });
    if (!Array.isArray(body.drafts) || body.drafts.length === 0 || body.drafts.length > 4) {
      return res.status(400).json({ error: "Nothing to post" });
    }

    const drafts = [];
    for (const d of body.drafts) {
      const jobId = asInt(d?.jobId);
      const tgText = text(d?.telegram?.text, 4000);
      const fbText = text(d?.facebook?.text, 5000);
      const buttonUrl = typeof d?.telegram?.buttonUrl === "string" ? d.telegram.buttonUrl.trim() : "";
      const buttonText = typeof d?.telegram?.buttonText === "string" ? d.telegram.buttonText.trim() : "";
      if (!jobId || !tgText || !fbText) return res.status(400).json({ error: "A post has no text" });
      if (buttonUrl && (!/^https?:\/\/\S+$/i.test(buttonUrl) || buttonUrl.length > 500)) {
        return res.status(400).json({ error: "The button link must start with https://" });
      }
      if (buttonText.length > 60) return res.status(400).json({ error: "The button text is too long" });
      drafts.push({ jobId, telegram: { text: tgText, buttonText, buttonUrl }, facebook: { text: fbText } });
    }

    res.json({ results: await social.send({ drafts, platforms }) });
  } catch (err) {
    fail(res, err, "Could not send the posts");
  }
}

export async function socialMarkX(req, res) {
  try {
    const jobId = asInt(req.body?.jobId);
    if (!jobId) return res.status(400).json({ error: "Invalid job" });
    res.json(await social.markX(jobId));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

export async function socialHistory(req, res) {
  try {
    res.set("Cache-Control", "no-store");
    res.json({ posts: await social.history() });
  } catch (err) {
    fail(res, err, "Could not load the history");
  }
}

export async function socialRetry(req, res) {
  try {
    const id = asInt(req.body?.id);
    if (!id) return res.status(400).json({ error: "Invalid post" });
    res.json(await social.retry(id));
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}
