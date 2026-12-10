import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import ApiResponse from "./utils/ApiResponse.js"
import authRouter from "./routes/auth.routes.js"
import emergencyRouter from "./routes/emergency.routes.js"
import vehicleRouter from "./routes/vehicle.routes.js"
import roadblockRouter from "./routes/roadblock.routes.js"
import routeRouter from "./routes/route.routes.js"
import trafficRouter from "./routes/traffic.routes.js"
import trackingRouter from "./routes/tracking.routes.js"
import { errorHandler, notFound } from "./middlewares/error.middleware.js"
import operatorRouter from "./routes/operator.routes.js"

const app = express()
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
app.use("/api/auth", authRouter)
app.use("/api/emergencies", emergencyRouter)
app.use("/api/vehicles", vehicleRouter)
app.use("/api/operators", operatorRouter)
app.use("/api/roadblocks", roadblockRouter)
app.use("/api/routes", routeRouter)
app.use("/api/traffic", trafficRouter)
app.use("/api/tracking", trackingRouter)

app.use(notFound)
app.use(errorHandler)

export default app
