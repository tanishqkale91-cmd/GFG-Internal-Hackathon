import { DATA_SOURCES } from "../constants.js"
import Roadblock from "../models/roadblock.model.js"
import ApiError from "../utils/ApiError.js"
import ApiResponse from "../utils/ApiResponse.js"
import asyncHandler from "../utils/asyncHandler.js"
import { fromGeoPoint, toGeoPoint } from "../utils/geo.js"

const presentRoadblock = (record) => {
    const value = record.toObject ? record.toObject() : record
    return { ...value, location: fromGeoPoint(value.location) }
}
const emitUpdate = (req, record) => req.app.get("io")?.emit("roadblock:updated", record)

export const createRoadblock = asyncHandler(async (req, res) => {
    const { category, severity, location, radiusMeters, expiresAt, dataSource } = req.body
    const description = req.body.description || req.body.title || ""
    const roadblock = await Roadblock.create({
        category,
        severity,
        description,
        location: toGeoPoint(location),
        radiusMeters,
        expiresAt: expiresAt || null,
        reportedBy: req.user._id,
        dataSource: dataSource || DATA_SOURCES.ADMIN_REPORTED
    })
    const result = presentRoadblock(roadblock)
    emitUpdate(req, result)
    return res.status(201).json(new ApiResponse(201, result, "Roadblock created"))
})

export const listActiveRoadblocks = asyncHandler(async (req, res) => {
    const now = new Date()
    const records = await Roadblock.find({ active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] }).sort({ createdAt: -1 })
    return res.status(200).json(new ApiResponse(200, records.map(presentRoadblock)))
})

export const listRoadblocks = asyncHandler(async (req, res) => {
    const { category, severity, active } = req.query
    const page = Number.parseInt(req.query.page, 10) || 1
    const limit = Number.parseInt(req.query.limit, 10) || 20
    const filter = {}
    if (category) filter.category = category
    if (severity) filter.severity = severity
    if (active !== undefined) filter.active = active === "true"
    const [records, total] = await Promise.all([
        Roadblock.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
        Roadblock.countDocuments(filter)
    ])
    return res.status(200).json(new ApiResponse(200, {
        roadblocks: records.map(presentRoadblock),
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) }
    }))
})

export const resolveRoadblock = asyncHandler(async (req, res) => {
    const roadblock = await Roadblock.findByIdAndUpdate(req.params.id, { $set: { active: false } }, { returnDocument: "after", runValidators: true })
    if (!roadblock) throw new ApiError(404, "Roadblock not found")
    const result = presentRoadblock(roadblock)
    emitUpdate(req, result)
    return res.status(200).json(new ApiResponse(200, result, "Roadblock resolved"))
})
