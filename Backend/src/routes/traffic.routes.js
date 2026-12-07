
import { Router } from "express";

import {
    reportTraffic,
    getActiveTraffic,
    updateTraffic
} from "../controllers/traffic.controller.js";

const router = Router();

// Report traffic condition
router.post("/report", reportTraffic);

// Get all active traffic conditions
router.get("/active", getActiveTraffic);

// Update traffic condition
router.patch("/:id", updateTraffic);

export default router;