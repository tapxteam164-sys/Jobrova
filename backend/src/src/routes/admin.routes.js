import { Router } from "express";
import { login } from "../controllers/auth.controller.js";
import { deleteDay, deleteJob, deleteMany, listDays, listJobs } from "../controllers/adminJobs.controller.js";
import { start, status } from "../controllers/collect.controller.js";
import { stats } from "../controllers/stats.controller.js";
import { loginLimiter } from "../middleware/limits.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

// The only open admin URL: logging in
router.post("/login", loginLimiter, login);

// Everything below needs a valid admin login
router.use(requireAdmin);

router.get("/me", (req, res) => res.json({ ok: true }));
router.get("/stats", stats);

router.get("/collect/status", status);
router.post("/collect", start);

router.get("/jobs/days", listDays);
router.get("/jobs", listJobs);
router.post("/jobs/delete", deleteMany);
router.delete("/jobs/day/:date", deleteDay);
router.delete("/jobs/:id", deleteJob);

export default router;
