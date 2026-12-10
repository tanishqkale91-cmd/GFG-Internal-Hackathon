import mongoose from "mongoose"

const dispatchRequestSchema = new mongoose.Schema({
    emergencyId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Emergency",
        required: true,
        index: true
    },
    vehicleId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vehicle",
        required: true
    },
    operatorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: String,
        enum: ["pending", "accepted", "declined", "expired", "cancelled"],
        default: "pending",
        index: true
    },
    offeredAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        required: true
    },
    respondedAt: {
        type: Date,
        default: null
    }
}, { timestamps: true })

dispatchRequestSchema.index({ emergencyId: 1, vehicleId: 1 })
dispatchRequestSchema.index({ operatorId: 1, status: 1 })

const DispatchRequest = mongoose.models.DispatchRequest || mongoose.model("DispatchRequest", dispatchRequestSchema)

export default DispatchRequest