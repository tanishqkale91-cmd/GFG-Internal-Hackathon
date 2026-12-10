
import { useMemo, useEffect, useRef, useState } from "react";

import {
    MapContainer,
    TileLayer,
    Polyline,
    Popup,
    Marker,
    useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { calculateRoutes } from "../services/api";

const center = [21.1510, 79.0950];

const createMapIcon = (emoji, color, size = 42) =>
    L.divIcon({
        className: "custom-map-marker",
        html: `
            <div style="
                width: ${size}px;
                height: ${size}px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: white;
                border: 3px solid ${color};
                border-radius: 50%;
                font-size: ${size * 0.52}px;
                box-shadow: 0 4px 14px rgba(0,0,0,0.25);
            ">
                ${emoji}
            </div>
        `,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        popupAnchor: [0, -(size / 2)],
    });

const vehicleIcon = createMapIcon("🚑", "#238B63", 46);
const pickupIcon = createMapIcon("A", "#2878D0", 36);
const destinationIcon = createMapIcon("H", "#D94D4D", 36);

const roadblockIcon = L.divIcon({
    className: "custom-map-marker",
    html: `
        <div style="
            width: 34px;
            height: 34px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #FFF7E6;
            border: 2px solid #D9A441;
            border-radius: 50%;
            color: #A56C0A;
            font-size: 21px;
            font-weight: bold;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        ">!</div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -17],
});

const getPositions = (route) => {
    const coordinates = route?.geometry?.coordinates;

    if (!Array.isArray(coordinates)) return [];

    return coordinates
        .filter(
            (coordinate) =>
                Array.isArray(coordinate) &&
                Number.isFinite(Number(coordinate[0])) &&
                Number.isFinite(Number(coordinate[1]))
        )
        .map(([lng, lat]) => [Number(lat), Number(lng)]);
};

const getValidCoordinate = (coordinates) => {
    if (Array.isArray(coordinates) && coordinates.length === 2) {
        const first = Number(coordinates[0]);
        const second = Number(coordinates[1]);

        if (
            Number.isFinite(first) &&
            Number.isFinite(second) &&
            !(first === 0 && first === second)
        ) {
            return [first, second];
        }
    }

    if (
        coordinates &&
        Number.isFinite(Number(coordinates.lat)) &&
        Number.isFinite(Number(coordinates.lng))
    ) {
        return [Number(coordinates.lat), Number(coordinates.lng)];
    }

    if (
        coordinates?.type === "Point" &&
        Array.isArray(coordinates.coordinates)
    ) {
        return [
            Number(coordinates.coordinates[1]),
            Number(coordinates.coordinates[0]),
        ];
    }

    return null;
};

const distanceMeters = (first, second) => {
    if (!first || !second) return Infinity;

    const radians = (value) => (value * Math.PI) / 180;

    const lat1 = radians(first[0]);
    const lat2 = radians(second[0]);
    const latDifference = lat2 - lat1;
    const lngDifference = radians(second[1] - first[1]);

    const a =
        Math.sin(latDifference / 2) ** 2 +
        Math.cos(lat1) *
            Math.cos(lat2) *
            Math.sin(lngDifference / 2) ** 2;

    return (
        6371000 *
        2 *
        Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    );
};

const combineRoutes = (firstLeg, secondLeg) => {
    const firstRoute =
        firstLeg?.recommendedRoute || firstLeg?.alternatives?.[0];

    const secondRoute =
        secondLeg?.recommendedRoute || secondLeg?.alternatives?.[0];

    if (!firstRoute) return null;

    const firstCoordinates = firstRoute.geometry?.coordinates || [];
    const secondCoordinates = secondRoute?.geometry?.coordinates || [];

    const lastFirst = firstCoordinates[firstCoordinates.length - 1];
    const firstSecond = secondCoordinates[0];

    const sameJoiningPoint =
        lastFirst &&
        firstSecond &&
        lastFirst[0] === firstSecond[0] &&
        lastFirst[1] === firstSecond[1];

    const combinedCoordinates = secondCoordinates.length
        ? [
            ...firstCoordinates,
            ...secondCoordinates.slice(sameJoiningPoint ? 1 : 0),
        ]
        : firstCoordinates;

    return {
        ...firstRoute,
        geometry: {
            type: "LineString",
            coordinates: combinedCoordinates,
        },
        distanceKm:
            Number(firstRoute.distanceKm || 0) +
            Number(secondRoute?.distanceKm || 0),
        adjustedDurationMinutes:
            Number(firstRoute.adjustedDurationMinutes || 0) +
            Number(secondRoute?.adjustedDurationMinutes || 0),
        nearbyRoadblocks:
            Number(firstRoute.nearbyRoadblocks || 0) +
            Number(secondRoute?.nearbyRoadblocks || 0),
    };
};

function MapController({ positions }) {
    const map = useMap();

    useEffect(() => {
        if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [65, 65],
                maxZoom: 16,
            });
        } else if (positions.length === 1) {
            map.setView(positions[0], 15);
        }
    }, [map, positions]);

    return null;
}

function MapControls({ positions }) {
    const map = useMap();

    const recenter = () => {
        if (positions.length > 1) {
            map.fitBounds(positions, {
                padding: [65, 65],
                maxZoom: 16,
            });
        } else if (positions.length === 1) {
            map.setView(positions[0], 15);
        } else {
            map.setView(center, 14);
        }
    };

    const controlStyle = `
        w-10 h-10 flex items-center justify-center
        bg-white text-slate-700 text-xl font-semibold
        hover:bg-slate-100 transition-colors
        active:bg-slate-200
    `;

    return (
        <div className="absolute right-4 top-4 z-[1000] flex flex-col gap-2">
            <div className="overflow-hidden rounded-xl shadow-lg border border-slate-200">
                <button
                    type="button"
                    className={controlStyle}
                    onClick={() => map.zoomIn()}
                    aria-label="Zoom in"
                >
                    +
                </button>

                <div className="h-px bg-slate-200" />

                <button
                    type="button"
                    className={controlStyle}
                    onClick={() => map.zoomOut()}
                    aria-label="Zoom out"
                >
                    −
                </button>
            </div>

            <button
                type="button"
                className="w-10 h-10 flex items-center justify-center rounded-xl bg-white text-[#12544F] shadow-lg border border-slate-200 hover:bg-slate-100 transition-colors"
                onClick={recenter}
                aria-label="Recenter map"
                title="Recenter map"
            >
                <svg
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="7" />
                    <circle cx="12" cy="12" r="2" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                </svg>
            </button>
        </div>
    );
}

function LegendItem({ children, symbol }) {
    return (
        <div className="flex items-center gap-2 text-xs text-[#A5C1BB]">
            {symbol}
            {children}
        </div>
    );
}

export default function LiveMap({
    roadblocks = [],
    emergency = null,
    assignedVehicle = null,
    liveVehicleLocation = null,
}) {
    const [calculatedRoute, setCalculatedRoute] = useState(null);
    const [routeLoading, setRouteLoading] = useState(false);
    const [routeError, setRouteError] = useState("");

    const requestedRouteKey = useRef(null);
    const inFlightRouteKey = useRef(null);

    const pickupPosition = useMemo(
        () =>
            getValidCoordinate(
                emergency?.pickupCoordinates ||
                emergency?.pickupLocation?.location ||
                emergency?.pickupLocation
            ),
        [emergency]
    );

    const destinationPosition = useMemo(
        () =>
            getValidCoordinate(
                emergency?.destinationCoordinates ||
                emergency?.destination?.location ||
                emergency?.destination
            ),
        [emergency]
    );

    const vehiclePosition = useMemo(() => {
        if (
            !Number.isFinite(Number(liveVehicleLocation?.lat)) ||
            !Number.isFinite(Number(liveVehicleLocation?.lng))
        ) {
            return null;
        }

        return [
            Number(liveVehicleLocation.lat),
            Number(liveVehicleLocation.lng),
        ];
    }, [liveVehicleLocation?.lat, liveVehicleLocation?.lng]);

    const hasArrived = useMemo(
        () =>
            Boolean(
                vehiclePosition &&
                destinationPosition &&
                distanceMeters(vehiclePosition, destinationPosition) <= 40
            ),
        [vehiclePosition, destinationPosition]
    );

    const routeKey = [
        emergency?.mongoId || emergency?.id,
        emergency?.assignedVehicleId,
        assignedVehicle?._id,
    ].join("-");

    useEffect(() => {
        if (
            !emergency ||
            !assignedVehicle ||
            !vehiclePosition ||
            !pickupPosition ||
            !destinationPosition
        ) {
            setCalculatedRoute(null);
            setRouteError("");
            setRouteLoading(false);
            return;
        }

        if (
            requestedRouteKey.current === routeKey ||
            inFlightRouteKey.current === routeKey
        ) {
            return;
        }

        let cancelled = false;
        inFlightRouteKey.current = routeKey;

        const fetchEmergencyRoute = async () => {
            setRouteLoading(true);
            setRouteError("");

            try {
                const vehicleOrigin = {
                    lat: vehiclePosition[0],
                    lng: vehiclePosition[1],
                };

                const pickup = {
                    lat: pickupPosition[0],
                    lng: pickupPosition[1],
                };

                const destination = {
                    lat: destinationPosition[0],
                    lng: destinationPosition[1],
                };

                const [firstLeg, secondLeg] = await Promise.all([
                    calculateRoutes(vehicleOrigin, pickup),
                    calculateRoutes(pickup, destination),
                ]);

                if (cancelled) return;

                const combined = combineRoutes(firstLeg, secondLeg);

                if (!combined) {
                    throw new Error("No recommended road route was returned.");
                }

                setCalculatedRoute(combined);
                requestedRouteKey.current = routeKey;
            } catch (error) {
                if (!cancelled) {
                    setRouteError(
                        error.message ||
                        "Unable to calculate the ambulance route."
                    );
                }
            } finally {
                if (inFlightRouteKey.current === routeKey) {
                    inFlightRouteKey.current = null;
                }

                if (!cancelled) {
                    setRouteLoading(false);
                }
            }
        };

        fetchEmergencyRoute();

        return () => {
            cancelled = true;
        };
    }, [
        routeKey,
        Boolean(vehiclePosition),
        pickupPosition?.[0],
        pickupPosition?.[1],
        destinationPosition?.[0],
        destinationPosition?.[1],
    ]);

    const recommendedPositions = useMemo(
        () => getPositions(calculatedRoute),
        [calculatedRoute]
    );

    const activeRoadblocks = roadblocks.filter(
        (roadblock) =>
            roadblock.status === "Active" &&
            Array.isArray(roadblock.coordinates)
    );

    const mapPositions = useMemo(
        () => [
            ...recommendedPositions,
            ...(pickupPosition ? [pickupPosition] : []),
            ...(destinationPosition ? [destinationPosition] : []),
            ...(vehiclePosition && !hasArrived ? [vehiclePosition] : []),
        ],
        [
            recommendedPositions,
            pickupPosition,
            destinationPosition,
            vehiclePosition,
            hasArrived,
        ]
    );

    const vehicleName = assignedVehicle?.callSign || "Assigned ambulance";

    return (
        <div className="bg-[#0D3435] border border-[#2A835F]/35 rounded-2xl overflow-hidden shadow-xl shadow-black/10">
            <div className="px-5 py-5 border-b border-[#2A835F]/20">
                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#2A835F]/15 border border-[#2A835F]/30 flex items-center justify-center">
                                <svg
                                    width="21"
                                    height="21"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#8BBBB2"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M3 6.5 8 4l8 3 5-2.5v13L16 20l-8-3-5 2.5z" />
                                    <path d="M8 4v13M16 7v13" />
                                </svg>
                            </div>

                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-xl font-bold font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                                        Live Operations Map
                                    </h2>

                                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[#2A835F]/15 border border-[#2A835F]/30 text-[9px] font-bold tracking-wider text-[#8BBBB2]">
                                        <span className="w-1.5 h-1.5 rounded-full bg-[#8BBBB2] animate-pulse" />
                                        LIVE VIEW
                                    </span>
                                </div>

                                <p className="text-xs text-[#8BBBB2]/65 mt-1">
                                    Nagpur, Maharashtra · OpenStreetMap
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 bg-[#092328] border border-[#28635D] rounded-xl px-4 py-3">
                        <div className="w-10 h-10 rounded-lg bg-[#2A835F]/15 flex items-center justify-center text-xl">
                            {hasArrived ? "🏥" : "🚑"}
                        </div>

                        <div>
                            <p className="text-sm font-semibold text-[#F0F5F2]">
                                {vehicleName}
                            </p>
                            <p className="text-[10px] text-[#8BBBB2]/60 mt-0.5">
                                {hasArrived
                                    ? "Arrived at Hospital"
                                    : vehiclePosition
                                        ? "Tracking assigned vehicle"
                                        : "Waiting for vehicle location"}
                            </p>
                        </div>

                        <span
                            className={`ml-3 w-2 h-2 rounded-full ${
                                hasArrived
                                    ? "bg-[#68C99A]"
                                    : vehiclePosition
                                        ? "bg-[#8BBBB2] animate-pulse"
                                        : "bg-[#D9A441]"
                            }`}
                        />
                    </div>
                </div>
            </div>

            <div className="px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#729B91] font-semibold">
                        Active emergency
                    </p>

                    <p className="text-sm font-semibold text-[#F0F5F2] mt-1">
                        {emergency?.id || "No assigned emergency"}
                    </p>

                    <p className="text-xs text-[#8BBBBB]/60 mt-1 truncate">
                        {emergency?.pickupAddress || "No pickup selected"}
                    </p>
                </div>

                <div className="flex items-center gap-3 sm:border-l sm:border-[#28635D] sm:pl-5">
                    <div className="w-9 h-9 rounded-lg bg-[#2A835F]/15 flex items-center justify-center">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#8BBBB2"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M3 17h2l2-6h10l2 6h2" />
                            <path d="M5 17h14M7 11l2-5h6l2 5" />
                            <circle cx="7" cy="18" r="2" />
                            <circle cx="17" cy="18" r="2" />
                        </svg>
                    </div>

                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-[#729B91] font-semibold">
                            Total distance
                        </p>
                        <p className="text-sm font-bold text-[#F0F5F2] mt-1">
                            {calculatedRoute
                                ? `${Number(calculatedRoute.distanceKm).toFixed(2)} km`
                                : "—"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3 sm:border-l sm:border-[#28635D] sm:pl-5">
                    <div className="w-9 h-9 rounded-lg bg-[#2A835F]/15 flex items-center justify-center">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#8BBBB2"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>
                    </div>

                    <div>
                        <p className="text-[10px] uppercase tracking-widest text-[#729B91] font-semibold">
                            Estimated arrival
                        </p>
                        <p className="text-sm font-bold text-[#F0F5F2] mt-1">
                            {hasArrived
                                ? "Arrived"
                                : calculatedRoute
                                    ? `${Number(calculatedRoute.adjustedDurationMinutes).toFixed(0)} min`
                                    : "—"}
                        </p>
                    </div>
                </div>
            </div>

            {(routeLoading || routeError || !emergency) && (
                <div className="mx-5 mb-3 rounded-lg border border-[#28635D] bg-[#092328]/60 p-3 text-sm text-[#A5C1BB]">
                    {routeLoading && "Calculating ambulance, pickup and hospital routes..."}
                    {routeError && routeError}
                    {!emergency && "There is no currently assigned emergency to display."}
                </div>
            )}

            <div className="px-3 sm:px-4 pb-4">
                <div className="h-[440px] sm:h-[520px] w-full relative rounded-xl overflow-hidden border border-[#28635D]">
                    <MapContainer
                        center={center}
                        zoom={14}
                        minZoom={11}
                        maxZoom={19}
                        scrollWheelZoom={true}
                        zoomControl={false}
                        className="h-full w-full"
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            maxZoom={19}
                        />

                        <MapController positions={mapPositions} />
                        <MapControls positions={mapPositions} />

                        {recommendedPositions.length > 1 && (
                            <Polyline
                                key={`recommended-${calculatedRoute?.routeId ?? "main"}`}
                                positions={recommendedPositions}
                                pathOptions={{
                                    color: "#1677FF",
                                    weight: 7,
                                    opacity: 1,
                                    lineCap: "round",
                                    lineJoin: "round",
                                }}
                            >
                                <Popup>
                                    <strong>Recommended Route</strong>
                                    <br />
                                    {Number(calculatedRoute.distanceKm).toFixed(2)} km
                                    <br />
                                    {Number(calculatedRoute.adjustedDurationMinutes).toFixed(0)} min
                                </Popup>
                            </Polyline>
                        )}

                        {pickupPosition && (
                            <Marker
                                position={pickupPosition}
                                icon={pickupIcon}
                                zIndexOffset={700}
                            >
                                <Popup>
                                    <strong>Emergency Pickup</strong>
                                    <br />
                                    {emergency?.pickupAddress}
                                    <br />
                                    {emergency?.id}
                                </Popup>
                            </Marker>
                        )}

                        {vehiclePosition && !hasArrived && (
                            <Marker
                                position={vehiclePosition}
                                icon={vehicleIcon}
                                zIndexOffset={800}
                            >
                                <Popup>
                                    <strong>{vehicleName}</strong>
                                    <br />
                                    Assigned ambulance
                                    <br />
                                    Current vehicle location
                                </Popup>
                            </Marker>
                        )}

                        {destinationPosition && (
                            <Marker
                                position={destinationPosition}
                                icon={destinationIcon}
                                zIndexOffset={1200}
                            >
                                <Popup>
                                    <strong>Hospital Destination</strong>
                                    <br />
                                    {emergency?.destinationAddress}
                                </Popup>
                            </Marker>
                        )}

                        {activeRoadblocks.map((roadblock) => (
                            <Marker
                                key={roadblock.id}
                                position={roadblock.coordinates}
                                icon={roadblockIcon}
                            >
                                <Popup>
                                    <strong>{roadblock.road}</strong>
                                    <br />
                                    {roadblock.location}
                                    <br />
                                    Severity: {roadblock.severity}
                                    <br />
                                    Status: {roadblock.status}
                                    <br />
                                    {roadblock.closureType}
                                    <br />
                                    {roadblock.description}
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>

                    <div className="absolute top-4 left-4 z-[1000] pointer-events-none">
                        <div className="bg-white/95 backdrop-blur-md rounded-lg px-3 py-2 shadow-lg border border-slate-200">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`w-2 h-2 rounded-full ${
                                        hasArrived
                                            ? "bg-emerald-500"
                                            : vehiclePosition
                                                ? "bg-emerald-500"
                                                : "bg-amber-500"
                                    }`}
                                />

                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                                    {hasArrived
                                        ? "Arrived at hospital"
                                        : vehiclePosition
                                            ? "Vehicle location available"
                                            : "Waiting for vehicle"}
                                </span>
                            </div>

                            <p className="text-[10px] text-slate-500 mt-1">
                                {calculatedRoute
                                    ? "OSRM recommended route"
                                    : "Waiting for route data"}
                            </p>
                        </div>
                    </div>

                    <div className="absolute bottom-4 left-4 z-[1000] pointer-events-none">
                        <div className="bg-white/95 backdrop-blur-md rounded-lg px-3 py-2 shadow-lg border border-slate-200">
                            <p className="text-[9px] uppercase tracking-wider font-bold text-slate-500">
                                Active roadblocks
                            </p>
                            <p className="text-sm font-bold text-slate-800 mt-0.5">
                                {activeRoadblocks.length}{" "}
                                <span className="text-xs font-normal text-slate-500">
                                    on map
                                </span>
                            </p>
                        </div>
                    </div>

                    <div className="absolute bottom-4 right-4 z-[1000] pointer-events-none">
                        <div className="bg-white/90 backdrop-blur-sm rounded-md px-2 py-1 shadow">
                            <p className="text-[9px] font-semibold text-slate-600">
                                OPENSTREETMAP
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="px-5 py-4 border-t border-[#2A835F]/25">
                <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-[10px] font-bold tracking-widest uppercase text-[#729B91]">
                        Map legend
                    </p>

                    <p className="text-[10px] text-[#729B91]/60">
                        Select a marker for details
                    </p>
                </div>

                <div className="flex flex-wrap gap-x-6 gap-y-3">
                    <LegendItem
                        symbol={<span className="w-7 h-1 rounded-full bg-[#1677FF]" />}
                    >
                        Recommended route
                    </LegendItem>

                    <LegendItem
                        symbol={
                            <span className="w-5 h-5 rounded-full bg-white border-2 border-[#2878D0] flex items-center justify-center text-[10px] font-bold text-[#2878D0]">
                                A
                            </span>
                        }
                    >
                        Pickup
                    </LegendItem>

                    <LegendItem
                        symbol={
                            <span className="w-5 h-5 rounded-full bg-white border-2 border-[#D94D4D] flex items-center justify-center text-[10px] font-bold text-[#D94D4D]">
                                H
                            </span>
                        }
                    >
                        Hospital
                    </LegendItem>

                    <LegendItem
                        symbol={<span className="text-base">🚑</span>}
                    >
                        Ambulance (hidden on arrival)
                    </LegendItem>

                    <LegendItem
                        symbol={
                            <span className="w-5 h-5 rounded-full bg-[#FFF7E6] border-2 border-[#D9A441] flex items-center justify-center text-xs font-bold text-[#A56C0A]">
                                !
                            </span>
                        }
                    >
                        Roadblock
                    </LegendItem>
                </div>
            </div>

            <div className="px-5 py-3 border-t border-[#2A835F]/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <p className="text-[10px] text-[#8BBBB2]/50">
                    Vehicle position from backend tracking updates
                </p>

                <p className="text-[10px] text-[#8BBBB2]/50">
                    Road routing powered by OSRM
                </p>
            </div>
        </div>
    );
}
