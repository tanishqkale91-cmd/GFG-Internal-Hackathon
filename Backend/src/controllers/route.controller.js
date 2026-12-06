import { getBestRoute } from "../services/routing.service.js";

export const calculateRoute = async (req, res) => {
    try {
        const { origin, destination } = req.body;

        if (!origin || !destination) {
            return res.status(400).json({
                success: false,
                message: "Origin and destination are required"
            });
        }

        const result = await getBestRoute(origin, destination);

        return res.status(200).json({
            success: true,
            message: "Routes calculated successfully",
            data: result
        });

    } catch (error) {
        console.error("Route Controller Error:", error.message);

        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
