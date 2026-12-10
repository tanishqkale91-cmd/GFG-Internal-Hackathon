import mongoose from "mongoose"
import { DATA_SOURCES, EMERGENCY_STATUS, VEHICLE_STATUS } from "../constants.js"
import Emergency from "../models/emergency.model.js"
import Vehicle from "../models/vehicle.model.js"
import ApiError from "../utils/ApiError.js"
import { fromGeoPoint, toGeoPoint } from "../utils/geo.js"
import { assertValidTransition } from "../utils/emergencyTransitions.js"
import User from "../models/user.model.js"
import { USER_ROLES } from "../constants.js"


const mapVehicle = (vehicle) => {
    const value = vehicle.toObject ? vehicle.toObject() : vehicle
    return { ...value, currentLocation: fromGeoPoint(value.currentLocation) }
}

const mapEmergency = (emergency) => {
    const value = emergency.toObject ? emergency.toObject() : emergency
    return {
        ...value,
        pickupLocation: { ...value.pickupLocation, location: fromGeoPoint(value.pickupLocation.location) },
        destination: { ...value.destination, location: fromGeoPoint(value.destination.location) }
    }
}

const ensureValidId = (id, label) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, `Invalid ${label} ID`)
}

export const createVehicle = async ({ callSign, type, status, currentLocation, dataSource, isActive }) => {
    const vehicle = await Vehicle.create({
        callSign,
        type,
        status,
        currentLocation: toGeoPoint(currentLocation),
        lastLocationUpdate: new Date(),
        dataSource: dataSource || DATA_SOURCES.ADMIN_REPORTED,
        isActive
    })
    return mapVehicle(vehicle)
}

export const listVehicles = async ({ type, status } = {}) => {
    const filter = {}
    if (type) filter.type = type
    if (status) filter.status = status
    const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 })
    return vehicles.map(mapVehicle)
}

export const updateVehicle = async (id, updates = {}) => {
    ensureValidId(id, "vehicle")
    const existingVehicle = await Vehicle.findById(id)
    if (!existingVehicle) throw new ApiError(404, "Vehicle not found")
    if (updates.status === VEHICLE_STATUS.ASSIGNED) {
        throw new ApiError(400, "Use POST /api/vehicles/assign to assign a vehicle")
    }
    if (updates.status !== undefined && existingVehicle.status === VEHICLE_STATUS.ASSIGNED) {
        throw new ApiError(409, "Vehicle is on an active emergency")
    }

    const fields = {}
    for (const key of ["callSign", "type", "status", "dataSource", "isActive"]) {
        if (updates[key] !== undefined) fields[key] = updates[key]
    }
    if (updates.currentLocation !== undefined) {
        fields.currentLocation = toGeoPoint(updates.currentLocation)
        fields.lastLocationUpdate = new Date()
    }
    const vehicle = await Vehicle.findByIdAndUpdate(id, { $set: fields }, { returnDocument: "after", runValidators: true })
    if (!vehicle) throw new ApiError(404, "Vehicle not found")
    return mapVehicle(vehicle)
}

export const updateVehicleLocation = async (id, { lat, lng }) => {
    ensureValidId(id, "vehicle")
    const vehicle = await Vehicle.findByIdAndUpdate(
        id,
        { $set: { currentLocation: toGeoPoint({ lat, lng }), lastLocationUpdate: new Date() } },
        { returnDocument: "after", runValidators: true }
    )
    if (!vehicle) throw new ApiError(404, "Vehicle not found")
    return mapVehicle(vehicle)
}

export const findNearestAvailable = async ({ lat, lng, type, limit = 5, maxDistanceMeters = 20000 }) => {
    const filter = {
        currentLocation: {
            $near: {
                $geometry: toGeoPoint({ lat: Number(lat), lng: Number(lng) }),
                $maxDistance: Number(maxDistanceMeters)
            }
        },
        status: VEHICLE_STATUS.AVAILABLE,
        isActive: true
    }
    if (type) filter.type = type
    const vehicles = await Vehicle.find(filter).limit(Math.min(20, Math.max(1, Number(limit) || 5)) )
    return vehicles.map(mapVehicle)
}


export const assignVehicle = async (emergencyId, vehicleId) => {
    ensureValidId(emergencyId, "emergency")
    ensureValidId(vehicleId, "vehicle")

    const emergency = await Emergency.findById(emergencyId)

    if (!emergency) throw new ApiError(404, "Emergency not found")

    if (emergency.status !== EMERGENCY_STATUS.PENDING || emergency.assignedVehicleId) {
        throw new ApiError(409, "Emergency is not pending or already has a vehicle")
    }

    assertValidTransition(EMERGENCY_STATUS.PENDING, EMERGENCY_STATUS.ASSIGNED)

    const vehicle = await Vehicle.findOneAndUpdate(
        {
            _id: vehicleId,
            status: VEHICLE_STATUS.AVAILABLE,
            isActive: true
        },
        {
            $set: {
                status: VEHICLE_STATUS.ASSIGNED,
                currentEmergencyId: emergencyId
            }
        },
        { returnDocument: "after", runValidators: true }
    )

    if (!vehicle) throw new ApiError(409, "Vehicle not available")

    try {
        const updatedEmergency = await Emergency.findOneAndUpdate(
            {
                _id: emergencyId,
                status: EMERGENCY_STATUS.PENDING,
                $or: [
                    { assignedVehicleId: null },
                    { assignedVehicleId: { $exists: false } }
                ]
            },
            {
                $set: {
                    assignedVehicleId: vehicleId,
                    status: EMERGENCY_STATUS.ASSIGNED
                }
            },
            { returnDocument: "after", runValidators: true }
        )

        if (!updatedEmergency) {
            throw new ApiError(409, "Emergency is no longer pending")
        }

        return {
            emergency: mapEmergency(updatedEmergency),
            vehicle: mapVehicle(vehicle)
        }
    } catch (error) {
        await Vehicle.findOneAndUpdate(
            {
                _id: vehicleId,
                currentEmergencyId: emergencyId,
                status: VEHICLE_STATUS.ASSIGNED
            },
            {
                $set: {
                    status: VEHICLE_STATUS.AVAILABLE,
                    currentEmergencyId: null
                }
            }
        )

        throw error
    }
}

export const releaseVehicleForEmergency = async (emergencyId) => {
    await Vehicle.findOneAndUpdate(
        { currentEmergencyId: emergencyId, status: VEHICLE_STATUS.ASSIGNED },
        { $set: { status: VEHICLE_STATUS.AVAILABLE, currentEmergencyId: null } },
        { returnDocument: "after" }
    )
}

export const linkVehicleOperator = async (vehicleId, operatorId) => {
    ensureValidId(vehicleId, "vehicle")
    ensureValidId(operatorId, "operator")

    const [vehicle, operator, existingLink] = await Promise.all([
        Vehicle.findById(vehicleId),
        User.findById(operatorId),
        Vehicle.findOne({ operatorId })
    ])
 
    if (!vehicle) throw new ApiError(404, "Vehicle not found")
    if (!operator || operator.role !== USER_ROLES.OPERATOR || !operator.isActive) {
        throw new ApiError(400, "An active vehicle operator account is required")
    }
    if (vehicle.status === VEHICLE_STATUS.ASSIGNED) {
        throw new ApiError(409, "Cannot change operator while vehicle is assigned")
    }
    if (existingLink && String(existingLink._id) !== String(vehicleId)) {
        throw new ApiError(409, "Operator is already linked to another vehicle")
    }

    vehicle.operatorId = operatorId
    await vehicle.save()

    return mapVehicle(vehicle)
}