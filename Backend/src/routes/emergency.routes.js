import { Router } from "express"
import { body, param, query } from "express-validator"
import { EMERGENCY_STATUS, EMERGENCY_TYPES, PRIORITY_LEVELS, USER_ROLES } from "../constants.js"
import {
    changeEmergencyStatus,
    createEmergencyRequest,
    getEmergency,
    getEmergencies,
    getEmergencyStatistics
} from "../controllers/emergency.controller.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"

const router = Router()

const locationValidation = (field) => [
    body(`${field}.location.lat`)
        .isFloat({ min: -90, max: 90 }).withMessage(`${field} latitude must be between -90 and 90`)
        .toFloat(),
    body(`${field}.location.lng`)
        .isFloat({ min: -180, max: 180 }).withMessage(`${field} longitude must be between -180 and 180`)
        .toFloat(),
    body(`${field}.address`).optional().isString().withMessage(`${field} address must be a string`)
]

router.post("/", verifyJWT, [
    body("emergencyType").isIn(Object.values(EMERGENCY_TYPES)).withMessage("Invalid emergency type"),
    body("priority").optional().isIn(Object.values(PRIORITY_LEVELS)).withMessage("Invalid priority"),
    ...locationValidation("pickupLocation"),
    ...locationValidation("destination"),
    body("description").optional().isString().withMessage("Description must be a string")
], validate, createEmergencyRequest)

router.get("/stats", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), getEmergencyStatistics)

router.get("/", verifyJWT, [
    query("status").optional().isIn(Object.values(EMERGENCY_STATUS)).withMessage("Invalid emergency status"),
    query("type").optional().isIn(Object.values(EMERGENCY_TYPES)).withMessage("Invalid emergency type"),
    query("priority").optional().isIn(Object.values(PRIORITY_LEVELS)).withMessage("Invalid priority"),
    query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
    query("sort").optional().isIn(["newest", "priority"]).withMessage("Invalid sort order")
], validate, getEmergencies)

router.get("/:id", verifyJWT, [
    param("id").isMongoId().withMessage("Invalid emergency ID")
], validate, getEmergency)

router.patch("/:id/status", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), [
    param("id").isMongoId().withMessage("Invalid emergency ID"),
    body("status").isIn(Object.values(EMERGENCY_STATUS)).withMessage("Invalid emergency status"),
], validate, changeEmergencyStatus)

export default router
