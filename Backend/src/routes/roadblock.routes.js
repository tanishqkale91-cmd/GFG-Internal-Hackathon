import { Router } from "express";

import {
    reportRoadblock,
    getActiveRoadblocks
} from "../controllers/roadblock.controller.js";

const router = Router();

router.post("/report", reportRoadblock);

router.get("/active", getActiveRoadblocks);

export default router;