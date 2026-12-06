import Roadblock from "../models/roadblock.model.js";

export const reportRoadblock = async (req, res) => {
    try {
        const {
            title,
            description,
            location,
            roadName,
            severity
        } = req.body;

        if (!title || !location?.latitude || location?.latitude === undefined ||
            location?.longitude === undefined) {
            return res.status(400).json({
                success: false,
                message: "Title, latitude and longitude are required"
            });
        }

        const roadblock = await Roadblock.create({
            title,
            description,
            location,
            roadName,
            severity
        });

        return res.status(201).json({
            success: true,
            message: "Roadblock reported successfully",
            data: roadblock
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

export const getActiveRoadblocks = async (req, res) => {
    try {
        const roadblocks = await Roadblock.find({
            status: "active"
        }).sort({ reportedAt: -1 });

        return res.status(200).json({
            success: true,
            count: roadblocks.length,
            data: roadblocks
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};