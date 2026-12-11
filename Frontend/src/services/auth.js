import { get, post } from "./api"
export const login = async (credentials) => { const data = await post("/auth/login", credentials); if (data?.accessToken) localStorage.setItem("accessToken", data.accessToken); return data }
export const register = (payload) => post("/auth/register", payload)
export const currentUser = () => get("/auth/me")
export const logout = async () => { try { await post("/auth/logout", {}) } finally { localStorage.removeItem("accessToken") } }
export const clearSession = () => localStorage.removeItem("accessToken")
