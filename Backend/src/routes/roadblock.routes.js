import { Router } from "express"
import { body, param, query } from "express-validator"
import { DATA_SOURCES, ROADBLOCK_CATEGORIES, ROADBLOCK_SEVERITY, USER_ROLES } from "../constants.js"
import { authorizeRoles, verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"
import { createRoadblock, listActiveRoadblocks, listRoadblocks, resolveRoadblock } from "../controllers/roadblock.controller.js"

const router = Router()
const staffRoles = [USER_ROLES.ADMIN, USER_ROLES.DISPATCHER]
const locationRules = [
    body("location.lat").isFloat({ min: -90, max: 90 }).withMessage("Latitude must be between -90 and 90").toFloat(),
    body("location.lng").isFloat({ min: -180, max: 180 }).withMessage("Longitude must be between -180 and 180").toFloat()
]

router.post("/", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    body("category").isIn(Object.values(ROADBLOCK_CATEGORIES)).withMessage("Invalid roadblock category"),
    body("severity").isIn(Object.values(ROADBLOCK_SEVERITY)).withMessage("Invalid roadblock severity"),
    body("description").optional().isString().withMessage("Description must be a string"),
    body("title").optional().isString().withMessage("Title must be a string"),
    ...locationRules,
    body("radiusMeters").optional().isFloat({ min: 10, max: 2000 }).withMessage("Radius must be 10 to 2000 meters").toFloat(),
    body("expiresAt").optional({ values: "null" }).isISO8601().withMessage("expiresAt must be an ISO date"),
    body("dataSource").optional().isIn(Object.values(DATA_SOURCES)).withMessage("Invalid data source")
], validate, createRoadblock)

router.get("/active", verifyJWT, listActiveRoadblocks)
router.get("/", verifyJWT, authorizeRoles(...staffRoles), [
    query("category").optional().isIn(Object.values(ROADBLOCK_CATEGORIES)).withMessage("Invalid category"),
    query("severity").optional().isIn(Object.values(ROADBLOCK_SEVERITY)).withMessage("Invalid severity"),
    query("active").optional().isBoolean().withMessage("active must be true or false"),
    query("page").optional().isInt({ min: 1 }).withMessage("page must be positive"),
    query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be 1 to 100")
], validate, listRoadblocks)
router.patch("/:id/resolve", verifyJWT, authorizeRoles(USER_ROLES.ADMIN), [
    param("id").isMongoId().withMessage("Invalid roadblock ID")
], validate, resolveRoadblock)

export default router
