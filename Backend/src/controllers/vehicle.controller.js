import {
    assignVehicle as assignVehicleToEmergency,
    createVehicle as createVehicleRecord,
    findNearestAvailable,
    listVehicles as getVehicles,
    updateVehicle as updateVehicleRecord
} from "../services/vehicle.service.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { emitToStaffAndUser } from "../utils/realtime.js"
import { suggestVehicles } from "../services/vehicleSuggestion.service.js"

export const listVehicles = asyncHandler(async (req, res) => {
    const vehicles = await getVehicles(req.query)
    return res.status(200).json(new ApiResponse(200, { vehicles }))
})

export const getNearestVehicles = asyncHandler(async (req, res) => {
    const vehicles = await findNearestAvailable(req.query)
    return res.status(200).json(new ApiResponse(200, { vehicles }))
})

export const createVehicle = asyncHandler(async (req, res) => {
    const vehicle = await createVehicleRecord(req.body)
    return res.status(201).json(new ApiResponse(201, { vehicle }, "Vehicle created successfully"))
})

export const updateVehicle = asyncHandler(async (req, res) => {
    const vehicle = await updateVehicleRecord(req.params.id, req.body)
    return res.status(200).json(new ApiResponse(200, { vehicle }, "Vehicle updated successfully"))
})

export const assignVehicle = asyncHandler(async (req, res) => {
    const assignment = await assignVehicleToEmergency(req.body.emergencyId, req.body.vehicleId)
    emitToStaffAndUser(req.app.get("io"), "vehicle:assigned", assignment, assignment.emergency.requestedBy)
    emitToStaffAndUser(req.app.get("io"), "emergency:statusChanged", { emergency: assignment.emergency }, assignment.emergency.requestedBy)
    if (process.env.SIM_AUTO_START === "true") {
        void import("../services/tracking.service.js").then(({ startSimulation }) => startSimulation(assignment.emergency._id, req.app.get("io"))).catch((error) => console.error("Automatic tracking start failed:", error.message))
    }
    return res.status(200).json(new ApiResponse(200, assignment, "Vehicle assigned successfully"))
})

export const getVehicleSuggestions = asyncHandler(async (req, res) => {
    const result = await suggestVehicles({ emergencyId: String(req.query.emergencyId), type: req.query.type ? String(req.query.type) : undefined, limit: Number(req.query.limit) || 3 })
    return res.status(200).json(new ApiResponse(200, result))
})
