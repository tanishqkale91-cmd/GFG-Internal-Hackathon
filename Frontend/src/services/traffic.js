import { get, post, patch } from "./api"
export const activeTraffic = () => get("/traffic/active")
export const createTraffic = (payload) => post("/traffic", payload)
export const resolveTraffic = (id) => patch(`/traffic/${id}/resolve`, {})
