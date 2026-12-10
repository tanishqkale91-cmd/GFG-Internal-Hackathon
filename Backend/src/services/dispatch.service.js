import Emergency from "../models/emergency.model.js"
import Vehicle from "../models/vehicle.model.js"
import DispatchRequest from "../models/dispatchRequest.model.js"
import { EMERGENCY_TYPES, EMERGENCY_STATUS, VEHICLE_STATUS, VEHICLE_TYPES } from "../constants.js"
import ApiError from "../utils/ApiError.js"
import { assignVehicle } from "./vehicle.service.js"
import { startSimulation } from "./tracking.service.js"

const OFFER_TIMEOUT_MS = 30000
const dispatchTimers = new Map()

const getRequiredVehicleTypes = (emergencyType) => {
    switch (emergencyType) {
        case EMERGENCY_TYPES.MEDICAL:
            return [VEHICLE_TYPES.AMBULANCE]
        case EMERGENCY_TYPES.FIRE:
            return [VEHICLE_TYPES.FIRE_TRUCK]
        case EMERGENCY_TYPES.ACCIDENT:
            return [VEHICLE_TYPES.AMBULANCE, VEHICLE_TYPES.POLICE]
        case EMERGENCY_TYPES.RESCUE:
            return [VEHICLE_TYPES.RESCUE, VEHICLE_TYPES.FIRE_TRUCK]
        default:
            return []
    }
}

export const offerNextVehicle = async (emergencyId, io) => {
    const emergency = await Emergency.findById(emergencyId)

    if (!emergency || emergency.status !== EMERGENCY_STATUS.PENDING) return null

    const activeOffer = await DispatchRequest.findOne({
        emergencyId,
        status: "pending",
        expiresAt: { $gt: new Date() }
    })

    if (activeOffer) return activeOffer

    const requiredTypes = getRequiredVehicleTypes(emergency.emergencyType)

    if (!requiredTypes.length) return null

    const previousOffers = await DispatchRequest.find({ emergencyId }).select("vehicleId")
    const excludedVehicleIds = previousOffers.map((offer) => offer.vehicleId)

    const vehicles = await Vehicle.find({
        currentLocation: {
            $near: {
                $geometry: emergency.pickupLocation.location
            }
        },
        type: { $in: requiredTypes },
        status: VEHICLE_STATUS.AVAILABLE,
        isActive: true,
        operatorId: { $ne: null },
        _id: { $nin: excludedVehicleIds }
    }).populate("operatorId", "name")

    const vehicle = vehicles.find((item) => item.operatorId)

    if (!vehicle) {
        io?.to("staff").emit("dispatch:unavailable", {
            emergencyId: String(emergencyId),
            message: "No eligible available operator was found"
        })
        return null
    }

    const expiresAt = new Date(Date.now() + OFFER_TIMEOUT_MS)

    const request = await DispatchRequest.create({
        emergencyId,
        vehicleId: vehicle._id,
        operatorId: vehicle.operatorId._id,
        expiresAt
    })

    io?.to(`user:${vehicle.operatorId._id}`).emit("dispatch:offer", {
        requestId: String(request._id),
        emergencyId: String(emergency._id),
        vehicleId: String(vehicle._id),
        callSign: vehicle.callSign,
        vehicleType: vehicle.type,
        emergencyType: emergency.emergencyType,
        priority: emergency.priority,
        pickupLocation: emergency.pickupLocation,
        destination: emergency.destination,
        expiresAt
    })

    const timer = setTimeout(async () => {
        try {
            const expiredRequest = await DispatchRequest.findOneAndUpdate(
                { _id: request._id, status: "pending" },
                { $set: { status: "expired", respondedAt: new Date() } },
                { returnDocument: "after" }
            )

            if (expiredRequest) {
                dispatchTimers.delete(String(request._id))
                await offerNextVehicle(emergencyId, io)
            }
        } catch (error) {
            console.error("Dispatch offer timeout failed:", error)
        }
    }, OFFER_TIMEOUT_MS)

    dispatchTimers.set(String(request._id), timer)

    return request
}

export const startAutomaticDispatch = async (emergencyId, io) => {
    return offerNextVehicle(emergencyId, io)
}

export const clearDispatchTimer = (requestId) => {
    const timer = dispatchTimers.get(String(requestId))

    if (timer) {
        clearTimeout(timer)
        dispatchTimers.delete(String(requestId))
    }
}

export const respondToDispatch = async ({ requestId, operatorId, action, io }) => {
    if (!["accepted", "declined"].includes(action)) {
        throw new ApiError(400, "Invalid dispatch response")
    }

    const request = await DispatchRequest.findOneAndUpdate(
        {
            _id: requestId,
            operatorId,
            status: "pending",
            expiresAt: { $gt: new Date() }
        },
        {
            $set: {
                status: action,
                respondedAt: new Date()
            }
        },
        { returnDocument: "after" }
    )

    if (!request) {
        throw new ApiError(409, "Dispatch offer is no longer available")
    }

    clearDispatchTimer(requestId)

    if (action === "declined") {
        await offerNextVehicle(request.emergencyId, io)
        return { status: "declined", message: "Offer declined successfully" }
    }

    try {
        const assignment = await assignVehicle(request.emergencyId, request.vehicleId)

        try {
            await startSimulation(request.emergencyId, io)
        } catch (error) {
            console.error("Vehicle tracking simulation failed:", error)
        }

        io?.to("staff").emit("dispatch:accepted", {
            emergencyId: String(request.emergencyId),
            vehicleId: String(request.vehicleId),
            operatorId: String(operatorId)
        })

        return {
            status: "accepted",
            message: "Emergency accepted successfully",
            assignment
        }
    } catch (error) {
        await DispatchRequest.updateOne(
            { _id: request._id, status: "accepted" },
            { $set: { status: "cancelled" } }
        )

        await offerNextVehicle(request.emergencyId, io)
        throw error
    }
}
