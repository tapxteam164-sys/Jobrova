import { Router } from "express";
import { getCounts, getFacets } from "../controllers/facets.controller.js";
import { track } from "../controllers/track.controller.js";
import { trackLimiter } from "../middleware/limits.js";
import { currentVersion, refreshVersion } from "../utils/cache.js";
import adminRoutes from "./admin.routes.js";
import categoriesRoutes from "./categories.routes.js";
import jobsRoutes from "./jobs.routes.js";

const router = Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

// The website asks this every 30 seconds. When the number changes, new jobs exist.
router.get("/version", async (req, res) => {
  await refreshVersion();
  res.set("Cache-Control", "no-store");
  res.json({ v: currentVersion() });
});

router.post("/track", trackLimiter, track);

router.get("/facets", getFacets);
router.get("/counts", getCounts);

router.use("/jobs", jobsRoutes);
router.use("/categories", categoriesRoutes);
router.use("/admin", adminRoutes);

export default router;
