import "dotenv/config"
import { createServer } from "node:http"
import { Server } from "socket.io"
import app from "./app.js"
import connectDB from "./db/connectDB.js"
import { registerTrackingSocket } from "./sockets/tracking.socket.js"

const startServer = async () => {
    if (!process.env.JWT_ACCESS_SECRET) {
        throw new Error("JWT_ACCESS_SECRET is required to start the server")
    }

    await connectDB()

    const server = createServer(app)
    const corsOrigins = process.env.CORS_ORIGIN?.split(",").map((origin) => origin.trim()).filter(Boolean)
    const io = new Server(server, {
        cors: {
            origin: corsOrigins?.length ? corsOrigins : true,
            credentials: true
        }
    })
    registerTrackingSocket(io)

    server.on("error", (error) => {
        console.error("HTTP server error:", error)
        process.exitCode = 1
    })

    server.listen(process.env.PORT || 8000, () => {
        const address = server.address()
        const port = typeof address === "object" && address ? address.port : process.env.PORT || 8000
        console.log(`Server is listening on port ${port}`)
    })
}

startServer().catch((error) => {
    console.error("Server startup failed:", error)
    process.exit(1)
})
