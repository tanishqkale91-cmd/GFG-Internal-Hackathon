import "dotenv/config";
import { createServer } from "http";
import { Server } from "socket.io";
import app from "./app.js";
import connectDB from "./db/connectDB.js";
import { registerTrackingSocket } from "./sockets/tracking.socket.js";

const PORT = process.env.PORT || 8000;

connectDB()
    .then(() => {
        const server = createServer(app);

        const io = new Server(server, {
            cors: {
                origin: process.env.CORS_ORIGIN,
                methods: ["GET", "POST"],
                credentials: true
            }
        });

        registerTrackingSocket(io);

        server.listen(PORT, () => {
            console.log(`Server is running on port: ${PORT}`);
            console.log("Socket.IO vehicle tracking is ready!");
        });

        server.on("error", (error) => {
            console.error("Server Error:", error);
        });
    })
    .catch((error) => {
        console.error("MongoDB Connection Error:", error);
        process.exit(1);
    });