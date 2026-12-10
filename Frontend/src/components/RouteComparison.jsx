
import { useEffect, useState } from "react";
import {
    Route,
    Clock,
    MapPin,
    AlertTriangle,
    CheckCircle,
    Navigation,
    Loader2,
} from "lucide-react";
import { calculateRoutes } from "../services/api";

export default function RouteComparison({
    selectedRoute,
    setSelectedRoute,
    roadblocks = [],
    emergency,
    dispatchOrigin,
    onRoutesCalculated,
}) {
    const [routeData, setRouteData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!emergency?.coordinates || !dispatchOrigin) {
            setRouteData(null);
            setError("Select an emergency with a valid location.");
            return;
        }

        let cancelled = false;

        async function fetchRoutes() {
            setLoading(true);
            setError("");

            try {
                const [lat, lng] = emergency.coordinates;

                const data = await calculateRoutes(
                    dispatchOrigin,
                    { lat, lng }
                );

                if (cancelled) return;

                setRouteData(data);
                onRoutesCalculated?.(data);

                const recommendedId =
                    data.recommendedRoute?.routeId ??
                    data.alternatives?.[0]?.routeId;

                if (recommendedId != null) {
                    setSelectedRoute(recommendedId);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Unable to calculate routes.");
                    setRouteData(null);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        fetchRoutes();

        return () => {
            cancelled = true;
        };
    }, [
        emergency?.id,
        emergency?.coordinates?.[0],
        emergency?.coordinates?.[1],
        dispatchOrigin?.lat,
        dispatchOrigin?.lng,
    ]);

    const routes = routeData
        ? [
            ...(routeData.recommendedRoute
                ? [routeData.recommendedRoute]
                : []),
            ...(routeData.alternatives || []),
        ].filter(
            (route, index, array) =>
                array.findIndex(
                    (item) => item.routeId === route.routeId
                ) === index
        )
        : [];

    const selected = routes.find(
        (route) => route.routeId === selectedRoute
    );

    return (
        <section className="bg-[#10383A] border border-[#214B48] rounded-xl overflow-hidden shadow-lg shadow-black/10">
            {/* Header */}
            <div className="p-5 border-b border-[#214B48] flex items-center justify-between">
                <div>
                    <h2 className="text-white font-semibold text-lg">
                        Smart Route Comparison
                    </h2>
                    <p className="text-[#729B91] text-sm mt-1">
                        OSRM road routing · Backend roadblock analysis
                    </p>
                </div>

                <div className="bg-[#2A835F]/15 p-2.5 rounded-lg border border-[#2A835F]/20">
                    <Route className="text-[#8BBBB2]" size={21} />
                </div>
            </div>

            <div className="p-5 space-y-4">
                {/* Loading */}
                {loading && (
                    <div className="flex items-center gap-3 text-[#8BBBB2] text-sm bg-[#12544F]/30 border border-[#28635D] rounded-lg p-4">
                        <Loader2 className="animate-spin" size={18} />
                        Calculating routes using the road network...
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg p-4 text-red-400 text-sm">
                        <AlertTriangle size={18} className="shrink-0" />
                        <div>
                            <p>{error}</p>
                            <p className="text-xs mt-2 text-red-300/70">
                                Check that the backend is running, you are logged
                                in, and your account has Dispatcher or Admin access.
                            </p>
                        </div>
                    </div>
                )}

                {/* Empty state */}
                {!loading && !error && routes.length === 0 && (
                    <p className="text-[#A5C1BB] text-sm">
                        No route alternatives were returned.
                    </p>
                )}

                {/* Route cards */}
                {routes.map((route) => {
                    const isRecommended =
                        route.routeId ===
                        routeData?.recommendedRoute?.routeId;

                    const isSelected =
                        route.routeId === selectedRoute;

                    return (
                        <div
                            key={route.routeId}
                            onClick={() => setSelectedRoute(route.routeId)}
                            className={`p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
                                isSelected
                                    ? "border-[#2A835F] bg-[#2A835F]/10 shadow-md shadow-black/10"
                                    : "border-[#28635D] bg-[#092328]/30 hover:border-[#2A835F]/60 hover:bg-[#12544F]/20"
                            }`}
                        >
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="bg-[#12544F]/50 p-2.5 rounded-lg border border-[#28635D]">
                                        <Navigation
                                            className="text-[#8BBBB2]"
                                            size={19}
                                        />
                                    </div>

                                    <div>
                                        <h3 className="text-white font-semibold">
                                            Route {route.routeId}
                                        </h3>
                                        <p className="text-[#729B91] text-xs mt-1">
                                            {route.conditionLabel || "OSRM alternative"}
                                        </p>
                                    </div>
                                </div>

                                {isRecommended && (
                                    <span className="text-xs bg-[#2A835F]/20 text-[#8BBBB2] border border-[#2A835F]/30 px-2.5 py-1 rounded-md font-medium">
                                        Recommended
                                    </span>
                                )}
                            </div>

                            {/* Route details */}
                            <div className="grid grid-cols-3 gap-3 mt-5">
                                <div>
                                    <MapPin size={15} className="text-[#729B91] mb-2" />
                                    <p className="text-white font-semibold text-sm">
                                        {route.distanceKm} km
                                    </p>
                                    <p className="text-[#729B91] text-xs mt-1">
                                        Distance
                                    </p>
                                </div>

                                <div>
                                    <Clock size={15} className="text-[#729B91] mb-2" />
                                    <p className="text-white font-semibold text-sm">
                                        {route.adjustedDurationMinutes} min
                                    </p>
                                    <p className="text-[#729B91] text-xs mt-1">
                                        Adjusted ETA
                                    </p>
                                </div>

                                <div>
                                    {route.nearbyRoadblocks > 0 ? (
                                        <AlertTriangle
                                            size={15}
                                            className="text-amber-400 mb-2"
                                        />
                                    ) : (
                                        <CheckCircle
                                            size={15}
                                            className="text-[#8BBBB2] mb-2"
                                        />
                                    )}

                                    <p className="text-white font-semibold text-sm">
                                        {route.nearbyRoadblocks ?? 0}
                                    </p>
                                    <p className="text-[#729B91] text-xs mt-1">
                                        Roadblocks
                                    </p>
                                </div>
                            </div>

                            {/* Selected indicator */}
                            {isSelected && (
                                <div className="mt-4 pt-3 border-t border-[#28635D] flex items-center gap-2 text-[#8BBBB2] text-xs font-medium">
                                    <CheckCircle size={15} />
                                    Selected route
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Backend recommendation */}
            {routeData && (
                <div className="p-5 border-t border-[#214B48] bg-[#092328]/30">
                    <p className="text-[#729B91] text-xs uppercase tracking-wider font-medium">
                        Backend recommendation
                    </p>

                    <p className="text-[#8BBBB2] font-semibold mt-2">
                        {routeData.recommendationReason ||
                            `Route ${routeData.recommendedRoute?.routeId}`}
                    </p>

                    {routeData.warningMessage && (
                        <p className="text-amber-400 text-xs mt-3 bg-amber-500/5 border border-amber-500/15 rounded-lg p-3">
                            {routeData.warningMessage}
                        </p>
                    )}

                    <p className="text-[#A5C1BB] text-xs mt-3">
                        {selected
                            ? `Selected: Route ${selected.routeId}`
                            : "Select a route to display it on the map."}
                    </p>
                </div>
            )}

            {/* Footer */}
            <div className="px-5 pb-4">
                <p className="text-[#729B91] text-xs">
                    Road geometry from OSRM · Recommendation from backend analysis
                </p>
            </div>
        </section>
    );
}
