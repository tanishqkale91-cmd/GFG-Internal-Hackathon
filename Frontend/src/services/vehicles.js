import { get, post, patch } from "./api"
export const listVehicles = (params = {}) => get("/vehicles", { params })
export const vehicleSuggestions = (params) => get("/vehicles/suggestions", { params })
export const assignVehicle = (payload) => post("/vehicles/assign", payload)
export const createVehicle = (payload) => post("/vehicles", payload)
export const updateVehicle = (id, payload) => patch(`/vehicles/${id}`, payload)
