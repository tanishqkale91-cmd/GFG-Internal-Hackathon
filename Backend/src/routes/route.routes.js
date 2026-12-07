import { Router } from "express"
import { body } from "express-validator"
import { USER_ROLES } from "../constants.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"
import { calculateRoute } from "../controllers/route.controller.js"

const router = Router()
const coordinates = (field) => [
    body(`${field}.lat`).isFloat({ min: -90, max: 90 }).withMessage(`${field}.lat must be between -90 and 90`).toFloat(),
    body(`${field}.lng`).isFloat({ min: -180, max: 180 }).withMessage(`${field}.lng must be between -180 and 180`).toFloat()
]
const routeAccess = [verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), ...coordinates("origin"), ...coordinates("destination"), validate, calculateRoute]

router.post("/alternatives", ...routeAccess)
// Deprecated compatibility alias; use POST /api/routes/alternatives.
router.post("/calculate", ...routeAccess)

export default router
