import { io } from "socket.io-client"
const SOCKET_URL = String(import.meta.env.VITE_SOCKET_URL || "http://localhost:8000").trim().replace(/\/+$/, "")
export const socket = io(SOCKET_URL, { autoConnect: false, withCredentials: false })
export const connect = (token) => { socket.auth = { token }; if (!socket.connected) socket.connect(); return socket }
export const disconnect = () => { if (socket.connected) socket.disconnect() }
export const subscribe = (event, handler) => { socket.on(event, handler); return () => socket.off(event, handler) }
