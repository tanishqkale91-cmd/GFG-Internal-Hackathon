import "dotenv/config"
import { EMERGENCY_STATUS, EMERGENCY_TYPES, PRIORITY_LEVELS, VEHICLE_STATUS, VEHICLE_TYPES } from "../src/constants.js"

const PORT = process.env.PORT || "8000"
const BASE_URL = `http://localhost:${PORT}`
const REQUESTER_PASSWORD = "Smoke-Test-Requester-Password-123!"
const TOTAL_STEPS = 13
let passedSteps = 0
let shouldStop = false

console.log(`Base URL: ${BASE_URL}`)

class SmokeFailure extends Error {
    constructor(message, result) {
        super(message)
        this.result = result
    }
}

class ServerUnavailable extends Error {}

const redact = (value) => {
    if (Array.isArray(value)) return value.map(redact)
    if (!value || typeof value !== "object") return value
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => {
        if (/password|token/i.test(key)) return [key, "[redacted]"]
        return [key, redact(entry)]
    }))
}

const request = async (path, { method = "GET", token, body } = {}) => {
    const headers = { Accept: "application/json" }
    if (body !== undefined) headers["Content-Type"] = "application/json"
    if (token) headers.Authorization = `Bearer ${token}`
    let response
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            body: body === undefined ? undefined : JSON.stringify(body)
        })
    } catch {
        throw new ServerUnavailable()
    }

    const text = await response.text()
    let responseBody
    try {
        responseBody = text ? JSON.parse(text) : null
    } catch {
        responseBody = text
    }
    return { status: response.status, body: responseBody }
}

const expectStatus = (result, status, description) => {
    if (result.status !== status) throw new SmokeFailure(description, result)
    return result.body
}

const runStep = async (label, action) => {
    if (shouldStop) return
    try {
        await action()
        passedSteps += 1
        console.log(`PASS ${passedSteps}. ${label}`)
    } catch (error) {
        shouldStop = true
        console.log(`FAIL ${passedSteps + 1}. ${label}`)
        if (error instanceof ServerUnavailable) {
            console.log(`Cannot reach server at ${BASE_URL}. Start it with npm run dev and make sure seed:users and seed:vehicles have been run.`)
        } else if (error instanceof SmokeFailure) {
            console.log(`HTTP ${error.result.status}: ${JSON.stringify(redact(error.result.body))}`)
            if (error.message) console.log(error.message)
        } else {
            console.log(error.message || "Unexpected smoke check failure")
        }
    }
}

let dispatcherToken
let requesterToken
let requesterEmail
let emergencyId
let vehicleId
let secondRequesterToken

await runStep("GET /api/health returns 200", async () => {
    const result = await request("/api/health")
    const body = expectStatus(result, 200, "Health check failed")
    if (body?.success !== true) throw new SmokeFailure("Health response shape was unexpected", result)
})

await runStep("Log in as seeded dispatcher", async () => {
    const email = process.env.SEED_DISPATCHER_EMAIL
    const password = process.env.SEED_DISPATCHER_PASSWORD
    if (!email || !password) throw new Error("SEED_DISPATCHER_EMAIL and SEED_DISPATCHER_PASSWORD must be set")
    const result = await request("/api/auth/login", { method: "POST", body: { email, password } })
    const body = expectStatus(result, 200, "Dispatcher login failed")
    dispatcherToken = body?.data?.accessToken
    if (!dispatcherToken) throw new SmokeFailure("Dispatcher login response did not include an access token", result)
})

await runStep("Register and log in as a fresh requester", async () => {
    requesterEmail = `smoke-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`
    const registration = await request("/api/auth/register", {
        method: "POST",
        body: { name: "Smoke Requester", email: requesterEmail, password: REQUESTER_PASSWORD }
    })
    expectStatus(registration, 201, "Requester registration failed")
    const login = await request("/api/auth/login", {
        method: "POST",
        body: { email: requesterEmail, password: REQUESTER_PASSWORD }
    })
    const body = expectStatus(login, 200, "Requester login failed")
    requesterToken = body?.data?.accessToken
    if (!requesterToken) throw new SmokeFailure("Requester login response did not include an access token", login)
})

await runStep("Requester creates an emergency with request ID and mapped locations", async () => {
    const result = await request("/api/emergencies/", {
        method: "POST",
        token: requesterToken,
        body: {
            emergencyType: EMERGENCY_TYPES.MEDICAL,
            priority: PRIORITY_LEVELS.HIGH,
            pickupLocation: { location: { lat: 21.1458, lng: 79.0882 } },
            destination: { location: { lat: 21.1510, lng: 79.0900 } }
        }
    })
    const body = expectStatus(result, 201, "Emergency creation failed")
    const emergency = body?.data?.emergency
    const locationIsMapped = (location) => location &&
        typeof location.lat === "number" && typeof location.lng === "number" &&
        !Object.hasOwn(location, "location")
    if (!/^EMG-\d{8}-[0-9A-Z]{4}$/.test(emergency?.requestId || "") ||
        !locationIsMapped(emergency.pickupLocation.location) ||
        !locationIsMapped(emergency.destination.location)) {
        throw new SmokeFailure("Emergency response request ID or locations were invalid", result)
    }
    emergencyId = emergency._id
})

await runStep("Requester cannot list vehicles", async () => {
    const result = await request("/api/vehicles/", { token: requesterToken })
    expectStatus(result, 403, "Requester vehicle access was not forbidden")
})

await runStep("Dispatcher cannot assign an emergency through status PATCH", async () => {
    const result = await request(`/api/emergencies/${emergencyId}/status`, {
        method: "PATCH",
        token: dispatcherToken,
        body: { status: EMERGENCY_STATUS.ASSIGNED }
    })
    expectStatus(result, 400, "Unassigned emergency status PATCH should fail")
})

await runStep("Dispatcher finds a nearest available ambulance", async () => {
    const result = await request(`/api/vehicles/nearest?lat=21.1458&lng=79.0882&type=${VEHICLE_TYPES.AMBULANCE}`, {
        token: dispatcherToken
    })
    const body = expectStatus(result, 200, "Nearest vehicle lookup failed")
    vehicleId = body?.data?.vehicles?.[0]?._id
    if (!vehicleId) throw new SmokeFailure("Nearest vehicle lookup returned no vehicles", result)
})

await runStep("Dispatcher assigns the ambulance to the emergency", async () => {
    const result = await request("/api/vehicles/assign", {
        method: "POST",
        token: dispatcherToken,
        body: { emergencyId, vehicleId }
    })
    const body = expectStatus(result, 200, "Vehicle assignment failed")
    if (body?.data?.emergency?.status !== EMERGENCY_STATUS.ASSIGNED ||
        String(body.data.emergency.assignedVehicleId) !== String(vehicleId) ||
        body?.data?.vehicle?.status !== VEHICLE_STATUS.ASSIGNED) {
        throw new SmokeFailure("Assignment response did not show both records assigned", result)
    }
})

await runStep("Assigning the same vehicle again returns 409", async () => {
    const result = await request("/api/vehicles/assign", {
        method: "POST",
        token: dispatcherToken,
        body: { emergencyId, vehicleId }
    })
    expectStatus(result, 409, "Duplicate assignment should conflict")
})

await runStep("A second requester cannot read the first requester's emergency", async () => {
    const secondEmail = `smoke-second-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`
    const registration = await request("/api/auth/register", {
        method: "POST",
        body: { name: "Second Smoke Requester", email: secondEmail, password: REQUESTER_PASSWORD }
    })
    expectStatus(registration, 201, "Second requester registration failed")
    const login = await request("/api/auth/login", {
        method: "POST",
        body: { email: secondEmail, password: REQUESTER_PASSWORD }
    })
    const loginBody = expectStatus(login, 200, "Second requester login failed")
    secondRequesterToken = loginBody?.data?.accessToken
    if (!secondRequesterToken) throw new SmokeFailure("Second requester login response did not include an access token", login)
    const result = await request(`/api/emergencies/${emergencyId}`, { token: secondRequesterToken })
    expectStatus(result, 403, "Cross-requester emergency read should be forbidden")
})

await runStep("Dispatcher completes the emergency", async () => {
    const result = await request(`/api/emergencies/${emergencyId}/status`, {
        method: "PATCH",
        token: dispatcherToken,
        body: { status: EMERGENCY_STATUS.COMPLETED }
    })
    const body = expectStatus(result, 200, "Emergency completion failed")
    if (body?.data?.emergency?.status !== EMERGENCY_STATUS.COMPLETED) {
        throw new SmokeFailure("Completion response did not show completed status", result)
    }
})

await runStep("Completed emergency releases the vehicle", async () => {
    const result = await request(`/api/vehicles/?status=${VEHICLE_STATUS.AVAILABLE}`, { token: dispatcherToken })
    const body = expectStatus(result, 200, "Available vehicle list failed")
    const releasedVehicle = body?.data?.vehicles?.find((vehicle) => String(vehicle._id) === String(vehicleId))
    if (releasedVehicle?.status !== VEHICLE_STATUS.AVAILABLE || releasedVehicle.currentEmergencyId !== null) {
        throw new SmokeFailure("Vehicle was not released after completion", result)
    }
})

await runStep("Completed emergency cannot transition back to pending", async () => {
    const result = await request(`/api/emergencies/${emergencyId}/status`, {
        method: "PATCH",
        token: dispatcherToken,
        body: { status: EMERGENCY_STATUS.PENDING }
    })
    expectStatus(result, 400, "Completed-to-pending transition should fail")
})

console.log(`${passedSteps}/${TOTAL_STEPS} steps passed`)
process.exitCode = passedSteps === TOTAL_STEPS ? 0 : 1
