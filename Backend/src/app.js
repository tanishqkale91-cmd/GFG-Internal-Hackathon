import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import routeRouter from "./routes/route.routes.js";
import roadblockRouter from "./routes/roadblock.routes.js";
import trafficRouter from "./routes/traffic.routes.js";

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true
}));

app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Emergency Route Management API is running!"
    });
});

app.use("/api/v1/routes", routeRouter);
app.use("/api/v1/roadblocks", roadblockRouter);
app.use("/api/v1/traffic", trafficRouter);

export default app;