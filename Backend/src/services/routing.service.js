
import axios from "axios";
import Roadblock from "../models/roadblock.model.js";
import Traffic from "../models/traffic.model.js";

const OSRM_BASE_URL =
    process.env.OSRM_BASE_URL || "https://router.project-osrm.org";

const ROADBLOCK_THRESHOLD_METERS = 100;
const TRAFFIC_THRESHOLD_METERS = 200;

const CONGESTION_WEIGHTS = {
    low: 1,
    medium: 2,
    high: 3,
};

function validateCoordinates(coordinates, name) {
    const { latitude, longitude } = coordinates || {};

    if (
        typeof latitude !== "number" ||
        typeof longitude !== "number" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        throw new Error(`Invalid ${name} coordinates`);
    }
}

// Calculates the shortest distance from a report to a route.
// Checks both route vertices and the segments between them.
function getNearestRouteDistance(route, report) {
    const coordinates = route.geometry?.coordinates || [];
    const { latitude, longitude } = report.location || {};

    if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        coordinates.length === 0
    ) {
        return Infinity;
    }

    const earthRadius = 6371000;
    const toRadians = (degrees) => degrees * Math.PI / 180;

    const toLocalMeters = (point) => {
        const [pointLongitude, pointLatitude] = point;

        const meanLatitude = toRadians(
            (latitude + pointLatitude) / 2
        );

        return {
            x:
                earthRadius *
                toRadians(pointLongitude - longitude) *
                Math.cos(meanLatitude),

            y:
                earthRadius *
                toRadians(pointLatitude - latitude),
        };
    };

    const points = coordinates.map(toLocalMeters);

    let minimumDistance = Infinity;

    // Check distances to individual route points.
    for (const point of points) {
        const distance = Math.hypot(point.x, point.y);
        minimumDistance = Math.min(minimumDistance, distance);
    }

    // Check distances to the segments between route points.
    for (let i = 0; i < points.length - 1; i++) {
        const start = points[i];
        const end = points[i + 1];

        const dx = end.x - start.x;
        const dy = end.y - start.y;

        const segmentLengthSquared = dx * dx + dy * dy;

        if (segmentLengthSquared === 0) {
            continue;
        }

        const projection = Math.max(
            0,
            Math.min(
                1,
                -(start.x * dx + start.y * dy) /
                    segmentLengthSquared
            )
        );

        const closestX = start.x + projection * dx;
        const closestY = start.y + projection * dy;

        const distance = Math.hypot(closestX, closestY);

        minimumDistance = Math.min(minimumDistance, distance);
    }

    return minimumDistance;
}

export async function calculateRoutes(origin, destination) {
    validateCoordinates(origin, "origin");
    validateCoordinates(destination, "destination");

    const coordinates = [
        `${origin.longitude},${origin.latitude}`,
        `${destination.longitude},${destination.latitude}`,
    ].join(";");

    try {
        const response = await axios.get(
            `${OSRM_BASE_URL}/route/v1/driving/${coordinates}`,
            {
                params: {
                    alternatives: true,
                    steps: false,
                    geometries: "geojson",
                    overview: "full",
                },
                timeout: 15000,
            }
        );

        const data = response.data;

        if (data.code !== "Ok" || !data.routes?.length) {
            throw new Error("No routes found between these locations");
        }

        return data.routes.map((route, index) => ({
            routeId: index + 1,
            distanceMeters: route.distance,
            distanceKm: Number((route.distance / 1000).toFixed(2)),
            durationSeconds: route.duration,
            durationMinutes: Number((route.duration / 60).toFixed(2)),
            geometry: route.geometry,
        }));

    } catch (error) {
        if (error.response) {
            throw new Error(`OSRM API error: ${error.response.status}`);
        }

        throw new Error(`Route calculation failed: ${error.message}`);
    }
}

export function recommendRoute(
    routes,
    roadblocks = [],
    trafficReports = []
) {
    if (!Array.isArray(routes) || routes.length === 0) {
        throw new Error("No routes available for comparison");
    }

    const checkedRoutes = routes.map((route) => {
        const nearbyRoadblocks = roadblocks
            .map((roadblock) => ({
                roadblock,
                distance: getNearestRouteDistance(route, roadblock),
            }))
            .filter(
                (item) =>
                    item.distance <= ROADBLOCK_THRESHOLD_METERS
            )
            .map((item) => ({
                id: item.roadblock._id,
                title: item.roadblock.title,
                severity: item.roadblock.severity,
                distanceMeters: Number(item.distance.toFixed(2)),
            }));

        const nearbyTraffic = trafficReports
            .map((report) => ({
                report,
                distance: getNearestRouteDistance(route, report),
            }))
            .filter(
                (item) =>
                    item.distance <= TRAFFIC_THRESHOLD_METERS
            )
            .map((item) => ({
                id: item.report._id,
                roadName: item.report.roadName,
                congestionLevel: item.report.congestionLevel,
                averageSpeed: item.report.averageSpeed,
                distanceMeters: Number(item.distance.toFixed(2)),
            }));

        const congestionScore = nearbyTraffic.reduce(
            (score, item) =>
                score +
                (CONGESTION_WEIGHTS[item.congestionLevel] || 0),
            0
        );

        return {
            ...route,

            roadblockCount: nearbyRoadblocks.length,
            nearbyRoadblocks,
            isRoadblockAffected: nearbyRoadblocks.length > 0,

            trafficCount: nearbyTraffic.length,
            nearbyTraffic,
            congestionScore,
        };
    });

    const safeRoutes = checkedRoutes.filter(
        (route) => !route.isRoadblockAffected
    );

    let sortedRoutes;
    let recommendationReason;

    if (safeRoutes.length > 0) {
        sortedRoutes = [...safeRoutes].sort(
            (a, b) =>
                a.congestionScore - b.congestionScore ||
                a.durationSeconds - b.durationSeconds
        );

        recommendationReason =
            "Selected a route without reported roadblocks, " +
            "prioritizing lower reported congestion and travel time.";

    } else {
        sortedRoutes = [...checkedRoutes].sort(
            (a, b) =>
                a.roadblockCount - b.roadblockCount ||
                a.congestionScore - b.congestionScore ||
                a.durationSeconds - b.durationSeconds
        );

        recommendationReason =
            "All available routes have reported roadblocks. " +
            "Selected the route with fewer roadblocks, " +
            "then lower reported congestion and travel time.";
    }

    return {
        recommendedRoute: sortedRoutes[0],
        alternatives: sortedRoutes.slice(1),

        comparison: checkedRoutes.map((route) => ({
            routeId: route.routeId,
            distanceKm: route.distanceKm,
            durationMinutes: route.durationMinutes,
            roadblockCount: route.roadblockCount,
            isRoadblockAffected: route.isRoadblockAffected,
            trafficCount: route.trafficCount,
            congestionScore: route.congestionScore,
        })),

        recommendationReason,

        roadblockThresholdMeters: ROADBLOCK_THRESHOLD_METERS,
        trafficThresholdMeters: TRAFFIC_THRESHOLD_METERS,

        activeRoadblocksChecked: roadblocks.length,
        activeTrafficReportsChecked: trafficReports.length,
    };
}

export async function getBestRoute(origin, destination) {
    const routes = await calculateRoutes(origin, destination);

    const [roadblocks, trafficReports] = await Promise.all([
        Roadblock.find({ status: "active" }),
        Traffic.find({ status: "active" }),
    ]);

    const recommendation = recommendRoute(
        routes,
        roadblocks,
        trafficReports
    );

    return {
        totalRoutes: routes.length,
        ...recommendation,
    };
}
