import { readFile } from "node:fs/promises"
import mongoose from "mongoose"
import dotenv from "dotenv"
import { DATA_SOURCES, VEHICLE_TYPES } from "../src/constants.js"
import connectDB from "../src/db/connectDB.js"
import Vehicle from "../src/models/vehicle.model.js"
import { toGeoPoint } from "../src/utils/geo.js"

const loadMongoUri = async () => {
    if (process.env.MONGO_URI) return
    try {
        const envContents = await readFile(new URL("../.env", import.meta.url), "utf8")
        const parsed = dotenv.parse(envContents)
        if (parsed.MONGO_URI) process.env.MONGO_URI = parsed.MONGO_URI
    } catch (error) {
        if (error.code !== "ENOENT") throw error
    }
}

const [centerLat, centerLng] = [21.1458, 79.0882]
const seeds = [
    ["AMB-01", VEHICLE_TYPES.AMBULANCE, 0.004, 0.003],
    ["AMB-02", VEHICLE_TYPES.AMBULANCE, -0.006, 0.005],
    ["AMB-03", VEHICLE_TYPES.AMBULANCE, 0.009, -0.007],
    ["AMB-04", VEHICLE_TYPES.AMBULANCE, -0.011, -0.004],
    ["FIRE-01", VEHICLE_TYPES.FIRE_TRUCK, 0.013, 0.008],
    ["FIRE-02", VEHICLE_TYPES.FIRE_TRUCK, -0.015, 0.011],
    ["RES-01", VEHICLE_TYPES.RESCUE, 0.018, -0.012],
    ["RES-02", VEHICLE_TYPES.RESCUE, -0.019, -0.014]
]

try {
    await loadMongoUri()
    await connectDB()
    for (const [callSign, type, latOffset, lngOffset] of seeds) {
        const currentLocation = toGeoPoint({ lat: centerLat + latOffset, lng: centerLng + lngOffset })
        await Vehicle.updateOne(
            { callSign },
            { $set: { type, currentLocation, dataSource: DATA_SOURCES.SIMULATED, isActive: true } },
            { upsert: true, runValidators: true }
        )
    }
    console.log(`Seeded ${seeds.length} vehicles`)
} catch (error) {
    console.error("Vehicle seeding failed:", error.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
