import { DATA_SOURCES } from "../constants.js"
import Traffic from "../models/traffic.model.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { fromGeoPoint, toGeoPoint } from "../utils/geo.js"
import { startSimulation, stopSimulation } from "../services/tracking.service.js"

const presentTraffic = (record) => {
    const value = record.toObject ? record.toObject() : record
    return { ...value, location: fromGeoPoint(value.location) }
}

const emitUpdate = (req, record) => {
    req.app.get("io")?.emit("traffic:updated", record)
}

export const reportTraffic = asyncHandler(async (req, res) => {
    const {
        condition,
        roadName,
        averageSpeed,
        location,
        radiusMeters,
        expiresAt,
        dataSource
    } = req.body

    const traffic = await Traffic.create({
        condition,
        roadName,
        averageSpeed,
        location: toGeoPoint(location),
        radiusMeters,
        expiresAt: expiresAt || null,
        reportedBy: req.user?._id || null,
        dataSource: dataSource || DATA_SOURCES.ADMIN_REPORTED
    })

    const result = presentTraffic(traffic)
    emitUpdate(req, result)

    return res.status(201).json(
        new ApiResponse(201, result, "Traffic reported successfully")
    )
})

export const getActiveTraffic = asyncHandler(async (req, res) => {
    const now = new Date()

    const records = await Traffic.find({
        active: true,
        $or: [
            { expiresAt: null },
            { expiresAt: { $gt: now } }
        ]
    }).sort({ createdAt: -1 })

    return res.status(200).json(
        new ApiResponse(200, records.map(presentTraffic))
    )
})

export const updateTraffic = asyncHandler(async (req, res) => {
    const { condition, roadName, averageSpeed, location, radiusMeters, active, expiresAt } = req.body

    const updates = {}

    if (condition !== undefined) updates.condition = condition
    if (roadName !== undefined) updates.roadName = roadName
    if (averageSpeed !== undefined) updates.averageSpeed = averageSpeed
    if (location !== undefined) updates.location = toGeoPoint(location)
    if (radiusMeters !== undefined) updates.radiusMeters = radiusMeters
    if (active !== undefined) updates.active = active
    if (expiresAt !== undefined) updates.expiresAt = expiresAt || null

    const traffic = await Traffic.findByIdAndUpdate(
        req.params.id,
        { $set: updates },
        { returnDocument: "after", runValidators: true }
    )

    if (!traffic) throw new ApiError(404, "Traffic report not found")

    const result = presentTraffic(traffic)
    emitUpdate(req, result)

    return res.status(200).json(
        new ApiResponse(200, result, "Traffic report updated")
    )
})

export const startTrackingSimulation = asyncHandler(async (req, res) => {
    const result = await startSimulation(req.body.emergencyId, req.app.get("io"))
    return res.status(200).json(
        new ApiResponse(200, result, "Tracking simulation started")
    )
})

export const stopTrackingSimulation = asyncHandler(async (req, res) => {
    const result = stopSimulation(req.body.emergencyId)
    return res.status(200).json(
        new ApiResponse(200, result, "Tracking simulation stopped")
    )
})
