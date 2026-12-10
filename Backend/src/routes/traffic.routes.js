import { Router } from "express";

import {
    reportTraffic,
    getActiveTraffic,
    updateTraffic
} from "../controllers/traffic.controller.js";

const router = Router();

router.post("/report", reportTraffic);

router.get("/active", getActiveTraffic);

router.patch("/:id", updateTraffic);

export default router;