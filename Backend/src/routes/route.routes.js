import { Router } from "express";
import { calculateRoute } from "../controllers/route.controller.js";

const router = Router();

// Calculate the best route between two locations
router.post("/calculate", calculateRoute);

export default router;