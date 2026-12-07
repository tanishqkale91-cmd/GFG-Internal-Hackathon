import { Router } from "express"
import { body } from "express-validator"
import { USER_ROLES } from "../constants.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"
import { startTrackingSimulation, stopTrackingSimulation } from "../controllers/tracking.controller.js"

const router = Router()
const staffAccess = [verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN)]
const emergencyId = body("emergencyId").isMongoId().withMessage("Invalid emergency ID")

router.post("/simulate/start", ...staffAccess, emergencyId, validate, startTrackingSimulation)
router.post("/simulate/stop", ...staffAccess, emergencyId, validate, stopTrackingSimulation)

export default router
