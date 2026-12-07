import mongoose from "mongoose"
import { DATA_SOURCES, ROADBLOCK_CATEGORIES, ROADBLOCK_SEVERITY } from "../constants.js"

const geoPointSchema = new mongoose.Schema({
    type: { type: String, enum: ["Point"], default: "Point", required: true },
    coordinates: { type: [Number], required: true, validate: (value) => value.length === 2 }
}, { _id: false })

const roadblockSchema = new mongoose.Schema({
    category: { type: String, enum: Object.values(ROADBLOCK_CATEGORIES), required: true },
    severity: { type: String, enum: Object.values(ROADBLOCK_SEVERITY), required: true },
    description: { type: String, trim: true, default: "" },
    location: { type: geoPointSchema, required: true },
    radiusMeters: { type: Number, default: 100, min: 10, max: 2000 },
    active: { type: Boolean, default: true, index: true },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    expiresAt: { type: Date, default: null },
    dataSource: { type: String, enum: Object.values(DATA_SOURCES), default: DATA_SOURCES.ADMIN_REPORTED }
}, { timestamps: true })

roadblockSchema.index({ location: "2dsphere" })

const Roadblock = mongoose.models.Roadblock || mongoose.model("Roadblock", roadblockSchema)
export default Roadblock
