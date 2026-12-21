import prisma from "../config/prisma.js";

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|headless|lighthouse|pingdom|uptime/i;
const ID = /^[A-Za-z0-9-]{8,64}$/;

// Counts a visit. No names, no IP address and no cookies are stored.
export async function track(req, res) {
  try {
    const ua = String(req.headers["user-agent"] || "");
    if (!ua || BOT.test(ua)) return res.status(204).end();

    const b = req.body || {};
    if (!["view", "search"].includes(b.type) || !ID.test(b.visitorId) || !ID.test(b.sessionId)) {
      return res.status(400).json({ error: "Bad request" });
    }

    const path = String(b.path || "/").slice(0, 120);
    if (!path.startsWith("/")) return res.status(400).json({ error: "Bad request" });

    const term = b.type === "search" ? String(b.term || "").trim().toLowerCase().slice(0, 80) : "";
    if (b.type === "search" && !term) return res.status(204).end();

    const entry = b.entry === true;
    const jobId = Number.isInteger(b.jobId) && b.jobId > 0 && b.jobId < 2147483647 ? b.jobId : null;
    const referrer = entry && typeof b.referrer === "string" && b.referrer ? b.referrer.toLowerCase().slice(0, 100) : null;
    const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|android|iphone/i.test(ua) ? "mobile" : "desktop";

    await prisma.pageView.create({
      data: {
        type: b.type,
        visitorId: b.visitorId,
        sessionId: b.sessionId,
        entry,
        path,
        jobId,
        term: term || null,
        referrer,
        device,
      },
    });
    res.status(204).end();
  } catch (err) {
    console.error("track failed:", err.message);
    res.status(204).end(); // visitors never see a tracking error
  }
}
