import { get, post, patch } from "./api"
export const listRoadblocks = (params = {}) => get("/roadblocks", { params })
export const activeRoadblocks = () => get("/roadblocks/active")
export const createRoadblock = (payload) => post("/roadblocks", payload)
export const resolveRoadblock = (id) => patch(`/roadblocks/${id}/resolve`, {})
