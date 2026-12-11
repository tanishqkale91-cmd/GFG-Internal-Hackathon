import { post } from "./api"
export const startTracking = (emergencyId) => post("/tracking/simulate/start", { emergencyId })
export const stopTracking = (emergencyId) => post("/tracking/simulate/stop", { emergencyId })
