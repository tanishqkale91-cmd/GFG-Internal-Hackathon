import mongoose from "mongoose"
import { EMERGENCY_STATUS, USER_ROLES, EMERGENCY_TYPES, PRIORITY_LEVELS, VEHICLE_STATUS } from "../constants.js"
import Vehicle from "../models/vehicle.model.js"
import Emergency from "../models/emergency.model.js"
import ApiError from "../utils/ApiError.js"
import { fromGeoPoint, toGeoPoint } from "../utils/geo.js"
import { assertValidTransition } from "../utils/emergencyTransitions.js"

const REQUEST_ID_RETRIES = 5

const mapEmergency = (emergency) => {
    const value = emergency.toObject ? emergency.toObject() : emergency
    return {
        ...value,
        pickupLocation: {
            ...value.pickupLocation,
            location: fromGeoPoint(value.pickupLocation.location)
        },
        destination: {
            ...value.destination,
            location: fromGeoPoint(value.destination.location)
        }
    }
}

const isRequestIdCollision = (error) => error?.code === 11000 && (
    error.keyPattern?.requestId === 1 || Object.hasOwn(error.keyValue || {}, "requestId")
)

export const createEmergency = async ({ emergencyType, priority, pickupLocation, destination, description, requestedBy }) => {
    const emergencyData = {
        emergencyType,
        priority,
        pickupLocation: {
            address: pickupLocation.address,
            location: toGeoPoint(pickupLocation.location)
        },
        destination: {
            address: destination.address,
            location: toGeoPoint(destination.location)
        },
        description,
        requestedBy
    }

    for (let attempt = 0; attempt < REQUEST_ID_RETRIES; attempt += 1) {
        try {
            const emergency = await new Emergency(emergencyData).save()
            return mapEmergency(emergency)
        } catch (error) {
            if (!isRequestIdCollision(error)) throw error
            if (attempt === REQUEST_ID_RETRIES - 1) {
                throw new ApiError(409, "Unable to generate a unique emergency request ID")
            }
        }
    }
}

export const listEmergencies = async ({ status, type, priority, page = 1, limit = 20, sort = "newest", user }) => {
    const filter = {}
    if (status) filter.status = status
    if (type) filter.emergencyType = type
    if (priority) filter.priority = priority
    if (user?.role === USER_ROLES.REQUESTER) filter.requestedBy = new mongoose.Types.ObjectId(String(user._id))

    const pageNumber = Math.max(1, Number.parseInt(page, 10) || 1)
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20))
    let emergencies
    const totalPromise = Emergency.countDocuments(filter)
    if (sort === "priority") {
        emergencies = await Emergency.aggregate([
            { $match: filter },
            { $addFields: { priorityRank: { $switch: { branches: [
                { case: { $eq: ["$priority", PRIORITY_LEVELS.CRITICAL] }, then: 0 },
                { case: { $eq: ["$priority", PRIORITY_LEVELS.HIGH] }, then: 1 },
                { case: { $eq: ["$priority", PRIORITY_LEVELS.MEDIUM] }, then: 2 },
                { case: { $eq: ["$priority", PRIORITY_LEVELS.LOW] }, then: 3 }
            ], default: 4 } } } },
            { $sort: { priorityRank: 1, createdAt: -1 } }, { $skip: (pageNumber - 1) * pageSize }, { $limit: pageSize }, { $project: { priorityRank: 0 } }
        ])
    } else emergencies = await Emergency.find(filter).sort({ createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize)
    const total = await totalPromise
    return {
        emergencies: emergencies.map(mapEmergency),
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
        }
    }
}

export const getEmergencyById = async (id, user) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid emergency ID")

    const emergency = await Emergency.findById(id)
    if (!emergency) throw new ApiError(404, "Emergency not found")
    if (
        user?.role === USER_ROLES.REQUESTER &&
        emergency.requestedBy.toString() !== user._id.toString()
    ) {
        throw new ApiError(403, "You are not authorized to view this emergency")
    }
    return mapEmergency(emergency)
}

export const updateEmergencyStatus = async (id, newStatus) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid emergency ID")

    const emergency = await Emergency.findById(id)
    if (!emergency) throw new ApiError(404, "Emergency not found")

    assertValidTransition(emergency.status, newStatus)
    if (
        emergency.status === EMERGENCY_STATUS.PENDING &&
        newStatus === EMERGENCY_STATUS.ASSIGNED &&
        !emergency.assignedVehicleId
    ) {
        throw new ApiError(400, "Use POST /api/vehicles/assign to assign a vehicle")
    }

    if (emergency.status === EMERGENCY_STATUS.ASSIGNED && newStatus === EMERGENCY_STATUS.COMPLETED) {
        try {
            const vehicleService = await import("./vehicle.service.js")
            if (typeof vehicleService.releaseVehicleForEmergency === "function") {
                await vehicleService.releaseVehicleForEmergency(emergency._id)
            }
        } catch (error) {
            const missingVehicleService = error.code === "ERR_MODULE_NOT_FOUND" &&
                error.url === new URL("./vehicle.service.js", import.meta.url).href
            if (!missingVehicleService) throw error
        }
    }

    emergency.status = newStatus
    await emergency.save()
    return mapEmergency(emergency)
}


export const getEmergencyStats = async () => {
    const [emergencyGroups, vehicleGroups, emergencyTotal, vehicleTotal] = await Promise.all([
        Emergency.aggregate([{ $group: { _id: { status: "$status", type: "$emergencyType", priority: "$priority" }, count: { $sum: 1 } } }]),
        Vehicle.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Emergency.countDocuments(), Vehicle.countDocuments()
    ])
    const byStatus = Object.fromEntries(Object.values(EMERGENCY_STATUS).map((value) => [value, 0]))
    const byType = Object.fromEntries(Object.values(EMERGENCY_TYPES).map((value) => [value, 0]))
    const byPriority = Object.fromEntries(Object.values(PRIORITY_LEVELS).map((value) => [value, 0]))
    for (const row of emergencyGroups) {
        if (row._id.status in byStatus) byStatus[row._id.status] += row.count
        if (row._id.type in byType) byType[row._id.type] += row.count
        if (row._id.priority in byPriority) byPriority[row._id.priority] += row.count
    }
    const vehicles = Object.fromEntries(Object.values(VEHICLE_STATUS).map((value) => [value, 0]))
    for (const row of vehicleGroups) if (row._id in vehicles) vehicles[row._id] = row.count
    return { total: emergencyTotal, byStatus, byType, byPriority, vehicles: { total: vehicleTotal, ...vehicles } }
}
