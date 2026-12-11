import { get, post, patch } from "./api"
export const listEmergencies = (params = {}) => get("/emergencies", { params })
export const getEmergency = (id) => get(`/emergencies/${id}`)
export const createEmergency = (payload) => post("/emergencies", payload)
export const changeEmergencyStatus = (id, status) => patch(`/emergencies/${id}/status`, { status })
export const emergencyStats = () => get("/emergencies/stats")
