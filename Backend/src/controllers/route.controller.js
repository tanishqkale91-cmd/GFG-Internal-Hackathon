import { getBestRoute } from "../services/routing.service.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"

export const calculateRoute = asyncHandler(async (req, res) => {
    const result = await getBestRoute(req.body.origin, req.body.destination)
    return res.status(200).json(new ApiResponse(200, result, "Routes calculated successfully"))
})
