
import {
    assignVehicle as assignVehicleToEmergency,
    createVehicle as createVehicleRecord,
    findNearestAvailable,
    linkVehicleOperator,
    listVehicles as getVehicles,
    updateVehicle as updateVehicleRecord
} from "../services/vehicle.service.js"

import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"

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
    return res.status(200).json(new ApiResponse(200, assignment, "Vehicle assigned successfully"))
})

export const linkOperator = asyncHandler(async (req, res) => {
    const vehicle = await linkVehicleOperator(req.params.id, req.body.operatorId)
    return res.status(200).json(new ApiResponse(200, { vehicle }, "Vehicle operator linked successfully"))
})