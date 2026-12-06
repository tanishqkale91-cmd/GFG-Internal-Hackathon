import { randomInt } from "node:crypto"
import mongoose from "mongoose"
import { DATA_SOURCES, EMERGENCY_STATUS, EMERGENCY_TYPES, PRIORITY_LEVELS } from "../constants.js"

const geoPointSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point"
    },
    coordinates: {
        type: [Number],
        required: true,
        validate: {
            validator: (coordinates) => coordinates.length === 2,
            message: "A GeoJSON point must contain [longitude, latitude]"
        }
    }
}, { _id: false })

const emergencySchema = new mongoose.Schema({
    requestId: {
        type: String,
        unique: true,
        required: true
    },
    emergencyType: {
        type: String,
        enum: Object.values(EMERGENCY_TYPES),
        required: true
    },
    priority: {
        type: String,
        enum: Object.values(PRIORITY_LEVELS),
        default: PRIORITY_LEVELS.MEDIUM
    },
    pickupLocation: {
        address: { type: String, trim: true },
        location: { type: geoPointSchema, required: true }
    },
    destination: {
        address: { type: String, trim: true },
        location: { type: geoPointSchema, required: true }
    },
    description: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: Object.values(EMERGENCY_STATUS),
        default: EMERGENCY_STATUS.PENDING,
        index: true
    },
    assignedVehicleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vehicle",
        default: null
    },
    requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    dataSource: {
        type: String,
        enum: Object.values(DATA_SOURCES),
        default: DATA_SOURCES.USER_CREATED
    }
}, { timestamps: true })

emergencySchema.pre("validate", function () {
    if (this.requestId) return
    const date = new Date()
    const datePart = [date.getUTCFullYear(), String(date.getUTCMonth() + 1).padStart(2, "0"), String(date.getUTCDate()).padStart(2, "0")].join("")
    const suffix = randomInt(0, 36 ** 4).toString(36).toUpperCase().padStart(4, "0")
    this.requestId = `EMG-${datePart}-${suffix}`
})

emergencySchema.index({ "pickupLocation.location": "2dsphere" })
emergencySchema.index({ "destination.location": "2dsphere" })
emergencySchema.index({ createdAt: -1 })

const Emergency = mongoose.models.Emergency || mongoose.model("Emergency", emergencySchema)

export default Emergency
