
import mongoose from "mongoose"
import { EMERGENCY_STATUS, DATA_SOURCES } from "../constants.js"
import Emergency from "../models/emergency.model.js"
import Vehicle from "../models/vehicle.model.js"
import ApiError from "../utils/ApiError.js"
import { fromGeoPoint } from "../utils/geo.js"
import { getBestRoute } from "./routing.service.js"
import { updateVehicleLocation, releaseVehicleForEmergency } from "./vehicle.service.js"

const simulations = new Map()
const tickMs = Math.max(100, Number(process.env.SIM_TICK_MS) || 2000)
const speedKmh = Math.max(0.1, Number(process.env.SIM_SPEED_KMH) || 50)

const distanceMeters = (a, b) => {
    const radians = (value) => value * Math.PI / 180
    const lat1 = radians(a[1])
    const lat2 = radians(b[1])
    const dLat = lat2 - lat1
    const dLng = radians(b[0] - a[0])
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
    return 6371000 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function advanceAlongPath(path, distance) {
    let remainingPath = Array.isArray(path) ? path.map((point) => [...point]) : []
    let distanceLeft = Math.max(0, Number(distance) || 0)

    if (!remainingPath.length) return { position: null, remainingPath }

    while (remainingPath.length > 1) {
        const [start, end] = remainingPath
        const segment = distanceMeters(start, end)

        if (segment <= 1e-9 || distanceLeft >= segment) {
            distanceLeft = Math.max(0, distanceLeft - segment)
            remainingPath.shift()
            continue
        }

        const fraction = distanceLeft / segment
        const position = [
            start[0] + (end[0] - start[0]) * fraction,
            start[1] + (end[1] - start[1]) * fraction
        ]

        return { position, remainingPath: [position, ...remainingPath.slice(1)] }
    }

    return { position: remainingPath[0], remainingPath }
}

const routeCoordinates = (route) => route?.recommendedRoute?.geometry?.coordinates || []

const stopRecord = (id) => {
    const record = simulations.get(String(id))
    if (record?.timer) clearInterval(record.timer)
    simulations.delete(String(id))
}

const tickSimulation = async (emergencyId, record) => {
    if (record.busy || record.stopped || !simulations.has(emergencyId)) return

    record.busy = true

    try {
        const emergency = await Emergency.findById(emergencyId)

        if (
            !emergency ||
            emergency.status !== EMERGENCY_STATUS.ASSIGNED ||
            String(emergency.assignedVehicleId) !== record.vehicleId
        ) {
            stopRecord(emergencyId)
            return
        }

        const stepMeters = speedKmh * 1000 * tickMs / 3600000
        const moved = advanceAlongPath(record.remainingPath, stepMeters)

        if (!moved.position) {
            stopRecord(emergencyId)
            return
        }

        record.remainingPath = moved.remainingPath

        const [lng, lat] = moved.position
        const location = { lat, lng }

        await updateVehicleLocation(record.vehicleId, location)

        const event = {
            vehicleId: record.vehicleId,
            emergencyId,
            location,
            timestamp: new Date().toISOString(),
            dataSource: DATA_SOURCES.SIMULATED
        }

        record.io.to("staff").emit("vehicle:location", event)
        record.io.to(`user:${record.requestedBy}`).emit("vehicle:location", event)

        if (record.remainingPath.length <= 1) {
            const completedEmergency = await Emergency.findOneAndUpdate(
                {
                    _id: emergencyId,
                    status: EMERGENCY_STATUS.ASSIGNED,
                    assignedVehicleId: record.vehicleId
                },
                {
                    $set: { status: EMERGENCY_STATUS.COMPLETED }
                },
                { new: true }
            )

            if (completedEmergency) {
                await releaseVehicleForEmergency(emergencyId)

                const completionEvent = {
                    emergencyId,
                    status: EMERGENCY_STATUS.COMPLETED,
                    vehicleId: record.vehicleId,
                    timestamp: new Date().toISOString()
                }

                record.io.to("staff").emit("emergency:updated", completionEvent)
                record.io.to(`user:${record.requestedBy}`).emit("emergency:updated", completionEvent)
            }

            stopRecord(emergencyId)
        }
    } catch (error) {
        console.error("Tracking simulation tick failed:", error.message)
        stopRecord(emergencyId)
    } finally {
        record.busy = false
    }
}

export async function startSimulation(emergencyId, io) {
    const id = String(emergencyId)

    if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid emergency ID")
    if (simulations.has(id)) throw new ApiError(409, "Simulation already running")

    const record = { timer: null, stopped: false }
    simulations.set(id, record)

    try {
        const emergency = await Emergency.findById(id)

        if (!emergency) throw new ApiError(404, "Emergency not found")

        if (emergency.status !== EMERGENCY_STATUS.ASSIGNED || !emergency.assignedVehicleId) {
            throw new ApiError(409, "Simulation requires an assigned emergency and vehicle")
        }

        const vehicle = await Vehicle.findById(emergency.assignedVehicleId)

        if (!vehicle) throw new ApiError(404, "Assigned vehicle not found")

        const vehicleLocation = fromGeoPoint(vehicle.currentLocation)
        const pickup = fromGeoPoint(emergency.pickupLocation.location)
        const destination = fromGeoPoint(emergency.destination.location)

        const [toPickup, toDestination] = await Promise.all([
            getBestRoute(vehicleLocation, pickup),
            getBestRoute(pickup, destination)
        ])

        const firstPath = routeCoordinates(toPickup)
        const secondPath = routeCoordinates(toDestination)

        const combined = [
            ...firstPath,
            ...(firstPath.length && secondPath.length &&
                firstPath.at(-1)[0] === secondPath[0][0] &&
                firstPath.at(-1)[1] === secondPath[0][1]
                ? secondPath.slice(1)
                : secondPath)
        ]

        if (combined.length < 2) {
            throw new ApiError(502, "Routing provider returned an unusable simulation path")
        }

        Object.assign(record, {
            remainingPath: combined,
            vehicleId: String(vehicle._id),
            requestedBy: String(emergency.requestedBy),
            io
        })

        record.timer = setInterval(() => tickSimulation(id, record), tickMs)

        return {
            emergencyId: id,
            vehicleId: record.vehicleId,
            status: "running",
            tickMs,
            speedKmh
        }
    } catch (error) {
        stopRecord(id)
        throw error
    }
}

export function stopSimulation(emergencyId) {
    const id = String(emergencyId)

    if (!simulations.has(id)) {
        throw new ApiError(404, "No simulation is running for this emergency")
    }

    stopRecord(id)

    return { emergencyId: id, status: "stopped" }
}

export function stopAllSimulations() {
    for (const id of simulations.keys()) stopRecord(id)
    return simulations.size
}
