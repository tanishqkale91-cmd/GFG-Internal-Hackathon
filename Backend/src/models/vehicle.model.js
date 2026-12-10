import mongoose from "mongoose"
import { DATA_SOURCES, VEHICLE_STATUS, VEHICLE_TYPES } from "../constants.js"

const geoPointSchema = new mongoose.Schema({
    type: { type: String, enum: ["Point"], required: true, default: "Point" },
    coordinates: {
        type: [Number],
        required: true,
        validate: {
            validator: (coordinates) => coordinates.length === 2,
            message: "A GeoJSON point must contain [longitude, latitude]"
        }
    }
}, { _id: false })

const vehicleSchema = new mongoose.Schema({
    callSign: { type: String, required: true, unique: true, trim: true },
    type: { type: String, enum: Object.values(VEHICLE_TYPES), required: true },
    operatorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null
    },
    status: { type: String, enum: Object.values(VEHICLE_STATUS), default: VEHICLE_STATUS.AVAILABLE },
    currentLocation: { type: geoPointSchema, required: true },
    lastLocationUpdate: { type: Date, default: Date.now },
    currentEmergencyId: { type: mongoose.Schema.Types.ObjectId, ref: "Emergency", default: null },
    dataSource: { type: String, enum: Object.values(DATA_SOURCES), default: DATA_SOURCES.SIMULATED },
    isActive: { type: Boolean, default: true }
}, { timestamps: true })

vehicleSchema.index({ currentLocation: "2dsphere" })
vehicleSchema.index({ operatorId: 1 })

const Vehicle = mongoose.models.Vehicle || mongoose.model("Vehicle", vehicleSchema)

export default Vehicle
