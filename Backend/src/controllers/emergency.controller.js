import { EMERGENCY_STATUS } from "../constants.js"
import {
    createEmergency,
    getEmergencyById,
    listEmergencies,
    updateEmergencyStatus,
    getEmergencyStats
} from "../services/emergency.service.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { emitToStaffAndUser } from "../utils/realtime.js"

export const createEmergencyRequest = asyncHandler(async (req, res) => {
    const emergency = await createEmergency({ ...req.body, requestedBy: req.user._id })
    emitToStaffAndUser(req.app.get("io"), "emergency:created", { emergency }, emergency.requestedBy)
    return res.status(201).json(new ApiResponse(201, { emergency }, "Emergency created successfully"))
})

export const getEmergencies = asyncHandler(async (req, res) => {
    const result = await listEmergencies({ ...req.query, user: req.user })
    return res.status(200).json(new ApiResponse(200, result))
})

export const getEmergency = asyncHandler(async (req, res) => {
    const emergency = await getEmergencyById(req.params.id, req.user)
    return res.status(200).json(new ApiResponse(200, { emergency }))
})

export const changeEmergencyStatus = asyncHandler(async (req, res) => {
    const emergency = await updateEmergencyStatus(req.params.id, req.body.status)
    const message = req.body.status === EMERGENCY_STATUS.COMPLETED
        ? "Emergency completed successfully"
        : "Emergency status updated successfully"
    emitToStaffAndUser(req.app.get("io"), "emergency:statusChanged", { emergency }, emergency.requestedBy)
    return res.status(200).json(new ApiResponse(200, { emergency }, message))
})

export const getEmergencyStatistics = asyncHandler(async (_req, res) => res.status(200).json(new ApiResponse(200, await getEmergencyStats())))
