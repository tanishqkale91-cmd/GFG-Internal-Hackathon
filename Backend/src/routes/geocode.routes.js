import { Router } from "express"
import { query } from "express-validator"
import rateLimit from "express-rate-limit"
import { verifyJWT } from "../middlewares/auth.middleware.js"
import validate from "../middlewares/validate.middleware.js"
import ApiError from "../utils/ApiError.js"
import { searchGeocode, reverseGeocodeController } from "../controllers/geocode.controller.js"
const router = Router()
const limiter = rateLimit({ windowMs: 60000, limit: 20, keyGenerator: (req) => String(req.user._id), handler: (_req, _res, next) => next(new ApiError(429, "Too many requests, please slow down")) })
router.use(verifyJWT, limiter)
router.get("/search", [query("q").isString().trim().isLength({ min: 3, max: 200 }), query("limit").optional().isInt({ min: 1, max: 10 })], validate, searchGeocode)
router.get("/reverse", [query("lat").isFloat({ min: -90, max: 90 }), query("lng").isFloat({ min: -180, max: 180 })], validate, reverseGeocodeController)
export default router
