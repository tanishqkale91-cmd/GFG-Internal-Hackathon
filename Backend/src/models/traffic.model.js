import mongoose from "mongoose"
import { DATA_SOURCES, TRAFFIC_CONDITIONS } from "../constants.js"

const geoPointSchema = new mongoose.Schema({
    type: { type: String, enum: ["Point"], default: "Point", required: true },
    coordinates: { type: [Number], required: true, validate: (value) => value.length === 2 }
}, { _id: false })

const trafficSchema = new mongoose.Schema({
    condition: { type: String, enum: Object.values(TRAFFIC_CONDITIONS), required: true },
    roadName: { type: String, required: true, trim: true },
    averageSpeed: { type: Number, min: 0, default: undefined },
    location: { type: geoPointSchema, required: true },
    radiusMeters: { type: Number, default: 200, min: 10, max: 2000 },
    active: { type: Boolean, default: true, index: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    expiresAt: { type: Date, default: null },
    dataSource: { type: String, enum: Object.values(DATA_SOURCES), default: DATA_SOURCES.ADMIN_REPORTED }
}, { timestamps: true })

trafficSchema.index({ location: "2dsphere" })

const Traffic = mongoose.models.Traffic || mongoose.model("Traffic", trafficSchema)
export default Traffic
