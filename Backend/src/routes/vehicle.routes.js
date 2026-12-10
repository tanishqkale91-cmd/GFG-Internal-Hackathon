import { Router } from "express"
import { body, param, query } from "express-validator"
import { DATA_SOURCES, EMERGENCY_TYPES, VEHICLE_STATUS, VEHICLE_TYPES, USER_ROLES } from "../constants.js"
import { assignVehicle, createVehicle, getNearestVehicles, listVehicles, updateVehicle, getVehicleSuggestions } from "../controllers/vehicle.controller.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"

const router = Router()

const locationValidation = (prefix = "currentLocation") => [
    body(`${prefix}.lat`).isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90"),
    body(`${prefix}.lng`).isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180")
]

router.get("/suggestions", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), [
    query("emergencyId").isMongoId().withMessage("Invalid emergency ID"),
    query("type").optional().isIn(Object.values(VEHICLE_TYPES)).withMessage("Invalid vehicle type"),
    query("limit").optional().isInt({ min: 1, max: 5 }).withMessage("Limit must be between 1 and 5")
], validate, getVehicleSuggestions)

// Keep this before any /:id route so "nearest" is never interpreted as an ID.
router.get("/nearest", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), [
    query("lat").isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90"),
    query("lng").isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180"),
    query("type").optional().isIn(Object.values(VEHICLE_TYPES)).withMessage("Invalid vehicle type"),
    query("maxDistanceMeters").optional().isFloat({ gt: 0 }).withMessage("maxDistanceMeters must be positive"),
    query("limit").optional().isInt({ min: 1, max: 20 }).withMessage("Limit must be between 1 and 20")
], validate, getNearestVehicles)

router.get("/", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), [
    query("type").optional().isIn(Object.values(VEHICLE_TYPES)).withMessage("Invalid vehicle type"),
    query("status").optional().isIn(Object.values(VEHICLE_STATUS)).withMessage("Invalid vehicle status")
], validate, listVehicles)

router.post("/", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    body("callSign").isString().trim().notEmpty().withMessage("Call sign is required"),
    body("type").isIn(Object.values(VEHICLE_TYPES)).withMessage("Invalid vehicle type"),
    ...locationValidation(),
    body("status").optional().isIn(Object.values(VEHICLE_STATUS)).withMessage("Invalid vehicle status"),
    body("dataSource").optional().isIn(Object.values(DATA_SOURCES)).withMessage("Invalid data source"),
    body("isActive").optional().isBoolean().withMessage("isActive must be a boolean").toBoolean()
], validate, createVehicle)

router.post("/assign", verifyJWT, authorizeRoles(USER_ROLES.DISPATCHER, USER_ROLES.ADMIN), [
    body("emergencyId").isMongoId().withMessage("Invalid emergency ID"),
    body("vehicleId").isMongoId().withMessage("Invalid vehicle ID")
], validate, assignVehicle)

router.patch("/:id", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    param("id").isMongoId().withMessage("Invalid vehicle ID"),
    body("callSign").optional().isString().trim().notEmpty().withMessage("Call sign cannot be empty"),
    body("type").optional().isIn(Object.values(VEHICLE_TYPES)).withMessage("Invalid vehicle type"),
    ...[...locationValidation()].map((validator) => validator.optional()),
    body("status").optional().isIn(Object.values(VEHICLE_STATUS)).withMessage("Invalid vehicle status"),
    body("dataSource").optional().isIn(Object.values(DATA_SOURCES)).withMessage("Invalid data source"),
    body("isActive").optional().isBoolean().withMessage("isActive must be a boolean").toBoolean()
], validate, updateVehicle)

export default router
