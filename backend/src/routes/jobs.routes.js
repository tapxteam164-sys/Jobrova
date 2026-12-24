import { Router } from "express";
import { getJobs, getJobById, getSavedJobs } from "../controllers/jobs.controller.js";

const router = Router();

router.get("/", getJobs);
router.get("/saved", getSavedJobs); // must stay above "/:id"
router.get("/:id", getJobById);

export default router;
