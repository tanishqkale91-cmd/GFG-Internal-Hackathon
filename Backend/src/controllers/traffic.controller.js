import mongoose from "mongoose"
import { DATA_SOURCES, TRAFFIC_CONDITIONS } from "../constants.js"
import Traffic from "../models/traffic.model.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { fromGeoPoint, toGeoPoint } from "../utils/geo.js"

const legacyCondition = Object.freeze({ low: TRAFFIC_CONDITIONS.CLEAR, medium: TRAFFIC_CONDITIONS.MODERATE, high: TRAFFIC_CONDITIONS.HEAVY })
const normalizeCondition = (condition) => legacyCondition[condition] || condition
const presentTraffic = (record) => {
    const value = record.toObject ? record.toObject() : record
    return { ...value, location: fromGeoPoint(value.location) }
}
const emitUpdate = (req, record) => req.app.get("io")?.emit("traffic:updated", record)

export const createTrafficReport = asyncHandler(async (req, res) => {
    const { roadName, averageSpeed, location, radiusMeters, expiresAt, dataSource } = req.body
    const condition = req.body.condition ?? req.body.congestionLevel
    const normalizedCondition = normalizeCondition(condition)
    const traffic = await Traffic.create({
        condition: normalizedCondition,
        roadName,
        averageSpeed,
        location: toGeoPoint(location),
        radiusMeters,
        expiresAt: expiresAt || null,
        reportedBy: req.user._id,
        dataSource: dataSource === DATA_SOURCES.SIMULATED ? DATA_SOURCES.SIMULATED : DATA_SOURCES.ADMIN_REPORTED
    })
    const result = presentTraffic(traffic)
    emitUpdate(req, result)
    return res.status(201).json(new ApiResponse(201, result, "Traffic report created"))
})

export const listActiveTraffic = asyncHandler(async (req, res) => {
    const now = new Date()
    const records = await Traffic.find({ active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }).sort({ createdAt: -1 })
    return res.status(200).json(new ApiResponse(200, records.map(presentTraffic)))
})

export const resolveTrafficReport = asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid traffic report ID")
    const traffic = await Traffic.findByIdAndUpdate(req.params.id, { $set: { active: false } }, { returnDocument: "after", runValidators: true })
    if (!traffic) throw new ApiError(404, "Traffic report not found")
    const result = presentTraffic(traffic)
    emitUpdate(req, result)
    return res.status(200).json(new ApiResponse(200, result, "Traffic report resolved"))
})
