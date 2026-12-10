export function emitToStaffAndUser(io, event, payload, userId) {
    if (!io) return
    io.to("staff").emit(event, payload)
    if (userId != null) io.to(`user:${userId}`).emit(event, payload)
}
