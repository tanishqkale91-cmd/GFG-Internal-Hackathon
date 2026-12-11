import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import helmet from "helmet"
import rateLimit from "express-rate-limit"
import ApiError from "./utils/ApiError.js"
import geocodeRouter from "./routes/geocode.routes.js"
import ApiResponse from "./utils/ApiResponse.js"
import authRouter from "./routes/auth.routes.js"
import emergencyRouter from "./routes/emergency.routes.js"
import vehicleRouter from "./routes/vehicle.routes.js"
import roadblockRouter from "./routes/roadblock.routes.js"
import routeRouter from "./routes/route.routes.js"
import trafficRouter from "./routes/traffic.routes.js"
import trackingRouter from "./routes/tracking.routes.js"
import { errorHandler, notFound } from "./middlewares/error.middleware.js"

const app = express()
app.set("trust proxy", 1)
app.use(helmet())
const corsOrigins = process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean)

app.use(cors({
    origin: corsOrigins?.length ? corsOrigins : true,
    credentials: true
}))

app.use(express.json({ limit: "16kb" }))
app.use(express.urlencoded({ extended: true, limit: "16kb" }))
app.use(express.static("public"))
app.use(cookieParser())

app.get("/api/health", (req, res) => res.status(200).json(new ApiResponse(200, { status: "ok" })))
const authLimiter = process.env.RATE_LIMIT_DISABLED === "true" ? (_req, _res, next) => next() : rateLimit({
    windowMs: Math.max(1, Number(process.env.RATE_LIMIT_WINDOW_MINUTES) || 15) * 60 * 1000,
    limit: Math.max(1, Number(process.env.RATE_LIMIT_AUTH_MAX) || 100),
    handler: (_req, _res, next) => next(new ApiError(429, "Too many requests, please slow down"))
})
app.post("/api/auth/login", authLimiter)
app.post("/api/auth/register", authLimiter)
app.use("/api/auth", authRouter)
app.use("/api/emergencies", emergencyRouter)
app.use("/api/vehicles", vehicleRouter)
app.use("/api/geocode", geocodeRouter)
app.use("/api/roadblocks", roadblockRouter)
app.use("/api/routes", routeRouter)
app.use("/api/traffic", trafficRouter)
app.use("/api/tracking", trackingRouter)

app.use(notFound)
app.use(errorHandler)

export default app
