import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { startSimulation, stopSimulation } from "../services/tracking.service.js"

export const startTrackingSimulation = asyncHandler(async (req, res) => {
    const result = await startSimulation(req.body.emergencyId, req.app.get("io"))
    return res.status(200).json(new ApiResponse(200, result, "Tracking simulation started"))
})

export const stopTrackingSimulation = asyncHandler(async (req, res) => {
    const result = stopSimulation(req.body.emergencyId)
    return res.status(200).json(new ApiResponse(200, result, "Tracking simulation stopped"))
})
