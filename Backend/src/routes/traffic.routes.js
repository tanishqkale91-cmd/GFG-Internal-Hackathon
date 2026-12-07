import { Router } from "express"
import { body, param } from "express-validator"
import { DATA_SOURCES, TRAFFIC_CONDITIONS, USER_ROLES } from "../constants.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"
import { createTrafficReport, listActiveTraffic, resolveTrafficReport } from "../controllers/traffic.controller.js"

const router = Router()
const allowedConditions = [...Object.values(TRAFFIC_CONDITIONS), "low", "medium", "high"]

router.post("/", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    body().custom((value) => allowedConditions.includes(value.condition ?? value.congestionLevel)).withMessage("Invalid traffic condition"),
    body("roadName").isString().trim().notEmpty().withMessage("Road name is required"),
    body("averageSpeed").optional().isFloat({ min: 0 }).withMessage("averageSpeed must be non-negative").toFloat(),
    body("location.lat").isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90").toFloat(),
    body("location.lng").isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180").toFloat(),
    body("radiusMeters").optional().isFloat({ gt: 0 }).withMessage("radiusMeters must be positive").toFloat(),
    body("expiresAt").optional({ values: "null" }).isISO8601().withMessage("expiresAt must be an ISO date"),
    body("dataSource").optional().isIn([DATA_SOURCES.ADMIN_REPORTED, DATA_SOURCES.SIMULATED]).withMessage("dataSource must be admin-reported or simulated")
], validate, createTrafficReport)

router.get("/active", verifyJWT, listActiveTraffic)
router.patch("/:id/resolve", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    param("id").isMongoId().withMessage("Invalid traffic report ID")
], validate, resolveTrafficReport)

export default router
