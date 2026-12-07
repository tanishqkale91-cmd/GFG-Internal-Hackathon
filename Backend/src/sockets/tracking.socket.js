import jwt from "jsonwebtoken"
import { USER_ROLES } from "../constants.js"
import User from "../models/user.model.js"

const cookieValue = (header, name) => {
    const entry = header?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))
    if (!entry) return null
    try { return decodeURIComponent(entry.slice(name.length + 1)) } catch { return null }
}

export const registerTrackingSocket = (io) => {
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token || cookieValue(socket.handshake.headers?.cookie, "accessToken")
            if (!token) return next(new Error("Authentication required"))
            const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET)
            const user = await User.findById(decoded?._id)
            if (!user || !user.isActive) return next(new Error("Invalid or inactive user"))
            socket.user = user
            return next()
        } catch {
            return next(new Error("Invalid or expired token"))
        }
    })

    io.on("connection", (socket) => {
        const userId = String(socket.user._id)
        socket.join(`user:${userId}`)
        if ([USER_ROLES.DISPATCHER, USER_ROLES.ADMIN].includes(socket.user.role)) socket.join("staff")
    })
}
