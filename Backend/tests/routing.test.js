import { test } from "node:test";
import assert from "node:assert/strict";
import { recommendRoute } from "../src/services/routing.service.js";

const route1 = {
    routeId: 1,
    distanceKm: 5,
    durationSeconds: 300,
    geometry: {
        coordinates: [[79.0882, 21.1458]]
    }
};

const route2 = {
    routeId: 2,
    distanceKm: 6,
    durationSeconds: 400,
    geometry: {
        coordinates: [[79.1000, 21.1600]]
    }
};

const trafficReport = {
    _id: "traffic-1",
    roadName: "Test Road",
    location: {
        latitude: 21.1458,
        longitude: 79.0882
    },
    congestionLevel: "high",
    averageSpeed: 10
};

const roadblock = {
    _id: "roadblock-1",
    title: "Road Construction",
    severity: "high",
    location: {
        latitude: 21.1458,
        longitude: 79.0882
    }
};

test("prefers a route with lower traffic congestion", () => {
    const result = recommendRoute(
        [route1, route2],
        [],
        [trafficReport]
    );

    assert.equal(result.recommendedRoute.routeId, 2);
});

test("prefers a roadblock-free route", () => {
    const result = recommendRoute(
        [route1, route2],
        [roadblock],
        []
    );

    assert.equal(result.recommendedRoute.routeId, 2);
});

test("throws an error when no routes are available", () => {
    assert.throws(
        () => recommendRoute([]),
        /No routes available/
    );
});

test("returns alternatives for multiple routes", () => {
    const result = recommendRoute(
        [route1, route2],
        [],
        []
    );

    assert.equal(result.totalRoutes, undefined);
    assert.equal(result.alternatives.length, 1);
});

test("detects a roadblock near the middle of a route segment", () => {
    const routes = [
        {
            routeId: 1,
            distanceKm: 2,
            durationSeconds: 300,
            geometry: {
                type: "LineString",
                coordinates: [
                    [79.0, 21.0],
                    [79.02, 21.0],
                ],
            },
        },
    ];

    const roadblocks = [
        {
            _id: "roadblock-1",
            title: "Road construction",
            severity: "high",
            location: {
                latitude: 21.0005,
                longitude: 79.01,
            },
        },
    ];

    const result = recommendRoute(routes, roadblocks, []);

    assert.equal(result.recommendedRoute.roadblockCount, 1);
    assert.equal(result.recommendedRoute.isRoadblockAffected, true);
});