import Traffic from "../models/traffic.model.js";

export const reportTraffic = async (req, res) => {
    try {
        const {
            roadName,
            location,
            congestionLevel,
            averageSpeed
        } = req.body;

        if (
            !roadName ||
            !location ||
            typeof location.latitude !== "number" ||
            typeof location.longitude !== "number" ||
            !Number.isFinite(location.latitude) ||
            !Number.isFinite(location.longitude) ||
            location.latitude < -90 ||
            location.latitude > 90 ||
            location.longitude < -180 ||
            location.longitude > 180
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid road name and coordinates are required"
            });
        }

        const traffic = await Traffic.create({
            roadName,
            location,
            congestionLevel,
            averageSpeed
        });

        return res.status(201).json({
            success: true,
            message: "Traffic condition reported successfully",
            data: traffic
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getActiveTraffic = async (req, res) => {
    try {
        const traffic = await Traffic.find({
            status: "active"
        }).sort({ reportedAt: -1 });

        return res.status(200).json({
            success: true,
            count: traffic.length,
            data: traffic
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const updateTraffic = async (req, res) => {
    try {
        const { id } = req.params;
        const { congestionLevel, averageSpeed, status } = req.body;

        const updates = {};

        if (congestionLevel !== undefined) {
            updates.congestionLevel = congestionLevel;
        }

        if (averageSpeed !== undefined) {
            updates.averageSpeed = averageSpeed;
        }

        if (status !== undefined) {
            updates.status = status;
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one field is required to update"
            });
        }

        const traffic = await Traffic.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!traffic) {
            return res.status(404).json({
                success: false,
                message: "Traffic record not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Traffic condition updated successfully",
            data: traffic
        });

    } catch (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};