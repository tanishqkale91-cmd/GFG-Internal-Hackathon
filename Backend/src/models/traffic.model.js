import mongoose from "mongoose";

const trafficSchema = new mongoose.Schema(
    {
        roadName: {
            type: String,
            required: true,
            trim: true
        },

        location: {
            latitude: {
                type: Number,
                required: true,
                min: -90,
                max: 90
            },
            longitude: {
                type: Number,
                required: true,
                min: -180,
                max: 180
            }
        },

        congestionLevel: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "low"
        },

        averageSpeed: {
            type: Number,
            default: 40,
            min: 0
        },

        status: {
            type: String,
            enum: ["active", "resolved"],
            default: "active"
        },

        reportedAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

const Traffic = mongoose.model("Traffic", trafficSchema);

export default Traffic;