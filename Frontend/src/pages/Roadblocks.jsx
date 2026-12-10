import { useState } from "react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    useMapEvents,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
    AlertTriangle,
    MapPin,
    Plus,
    Clock,
    CheckCircle,
    X,
    Trash2,
    Search,
    LocateFixed,
    Loader2,
} from "lucide-react";

const NAGPUR_CENTER = [21.1458, 79.0882];

const selectedLocationIcon = L.divIcon({
    className: "",
    html: `
        <div style="
            width: 36px;
            height: 36px;
            background: #2A835F;
            border: 3px solid white;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            box-shadow: 0 2px 8px rgba(0,0,0,.35);
        ">
            <div style="
                color: white;
                transform: rotate(45deg);
                text-align: center;
                line-height: 30px;
                font-size: 17px;
                font-weight: bold;
            ">!</div>
        </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 36],
});

function LocationClickHandler({ onSelect }) {
    useMapEvents({
        click(event) {
            onSelect([
                event.latlng.lat,
                event.latlng.lng,
            ]);
        },
    });

    return null;
}

export default function Roadblocks({
    roadblocks = [],
    setRoadblocks,
}) {
    const [showForm, setShowForm] = useState(false);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [severityFilter, setSeverityFilter] = useState("All");

    const [form, setForm] = useState({
        road: "",
        location: "",
        severity: "Medium",
        closureType: "Partially Blocked",
        description: "",
    });

    const [coordinates, setCoordinates] = useState(null);
    const [searchResults, setSearchResults] = useState([]);
    const [searching, setSearching] = useState(false);
    const [locationError, setLocationError] = useState("");
    const [selectedPlace, setSelectedPlace] = useState("");

    const searchLocation = async () => {
        if (!form.road.trim() || !form.location.trim()) {
            setLocationError(
                "Enter both the road name and area or landmark first."
            );
            return;
        }

        setSearching(true);
        setLocationError("");
        setSearchResults([]);
        setCoordinates(null);
        setSelectedPlace("");

        try {
            const query = `${form.road}, ${form.location}, Nagpur, Maharashtra, India`;

            const params = new URLSearchParams({
                q: query,
                limit: "5",
                lat: String(NAGPUR_CENTER[0]),
                lon: String(NAGPUR_CENTER[1]),
                zoom: "13",
            });

            const response = await fetch(
                `https://photon.komoot.io/api/?${params}`
            );

            if (!response.ok) {
                throw new Error("Location search failed.");
            }

            const data = await response.json();

            if (!data.features || data.features.length === 0) {
                setLocationError(
                    "No matching locations found. Try adding a nearby landmark."
                );
                return;
            }

            setSearchResults(data.features);
        } catch (error) {
            setLocationError(
                "Unable to search locations right now. Please try again."
            );
        } finally {
            setSearching(false);
        }
    };

    const selectLocation = (feature) => {
        const [longitude, latitude] = feature.geometry.coordinates;
        const position = [latitude, longitude];

        setCoordinates(position);

        const properties = feature.properties || {};

        const placeName = [
            properties.name,
            properties.street,
            properties.district,
            properties.city,
            properties.state,
        ]
            .filter((value, index, array) =>
                value && array.indexOf(value) === index
            )
            .join(", ");

        setSelectedPlace(placeName || "Selected map location");
        setSearchResults([]);
        setLocationError("");
    };

    const adjustPin = (position) => {
        setCoordinates(position);
        setSelectedPlace("Manually selected map position");
    };

    const addRoadblock = (event) => {
        event.preventDefault();

        if (!coordinates) {
            setLocationError(
                "Please search and select the actual road location on the map."
            );
            return;
        }

        const newRoadblock = {
            id: `RB-${String(Date.now()).slice(-4)}`,
            ...form,
            road: form.road.trim(),
            location: form.location.trim(),
            description: form.description.trim(),
            status: "Active",
            coordinates: [...coordinates],
        };

        setRoadblocks((previous) => [
            newRoadblock,
            ...previous,
        ]);

        setForm({
            road: "",
            location: "",
            severity: "Medium",
            closureType: "Partially Blocked",
            description: "",
        });

        setCoordinates(null);
        setSearchResults([]);
        setSelectedPlace("");
        setLocationError("");
        setShowForm(false);
    };

    const resolveRoadblock = (id) => {
        setRoadblocks((previous) =>
            previous.map((item) =>
                item.id === id
                    ? { ...item, status: "Resolved" }
                    : item
            )
        );
    };

    const deleteRoadblock = (id) => {
        if (!window.confirm("Are you sure you want to delete this roadblock?")) {
            return;
        }

        setRoadblocks((previous) =>
            previous.filter((item) => item.id !== id)
        );
    };

    const activeCount = roadblocks.filter(
        (item) => item.status === "Active"
    ).length;

    const resolvedCount = roadblocks.length - activeCount;

    const filteredRoadblocks = roadblocks.filter((item) => {
        const matchesSearch =
            item.road.toLowerCase().includes(search.toLowerCase()) ||
            item.location.toLowerCase().includes(search.toLowerCase());

        const matchesStatus =
            statusFilter === "All" || item.status === statusFilter;

        const matchesSeverity =
            severityFilter === "All" || item.severity === severityFilter;

        return matchesSearch && matchesStatus && matchesSeverity;
    });

    const inputStyle =
        "w-full bg-[#092328]/80 border border-[#28635D]/80 rounded-xl px-4 py-3 text-[#E8F0ED] outline-none focus:border-[#8BBBB2] focus:ring-1 focus:ring-[#2A835F]/30 placeholder:text-[#729B91] transition-all";

    const labelStyle =
        "block text-[#A5C1BB] text-sm mb-2 font-medium";

    const panelStyle =
        "glass-panel rounded-2xl border border-[#8BBBB2]/15 overflow-hidden";

    const severityStyles = {
        Critical: "bg-red-500/10 text-red-400 border border-red-500/20",
        High: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
        Medium: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
        Low: "bg-[#2A835F]/10 text-[#8BBBB2] border border-[#2A835F]/20",
    };

    return (
        <main className="relative min-h-screen p-5 sm:p-7 lg:p-8 space-y-7 text-[#E8F0ED] font-['Roboto']">

            <div className="fixed top-28 right-10 w-72 h-72 bg-[#2A835F]/10 rounded-full blur-[110px] pointer-events-none" />
            <div className="fixed bottom-10 left-1/3 w-64 h-64 bg-[#12544F]/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 space-y-7">

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <p className="text-[#8BBBB2] text-[10px] font-semibold tracking-[0.25em] uppercase">
                            Management / Roadblocks
                        </p>

                        <h1 className="text-3xl sm:text-4xl font-bold mt-2 font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                            Roadblock Management
                        </h1>

                        <p className="text-[#A5C1BB]/75 mt-2 text-sm">
                            Report, locate and monitor road obstructions.
                        </p>
                    </div>

                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center justify-center gap-2 bg-[#2A835F] hover:bg-[#359B70] text-white font-semibold px-5 py-3 rounded-xl transition-all duration-200 shadow-[0_4px_18px_rgba(42,131,95,0.15)]"
                    >
                        {showForm ? <X size={18} /> : <Plus size={18} />}
                        {showForm ? "Close Form" : "Report Roadblock"}
                    </button>
                </div>

                <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                    {[
                        {
                            title: "Total Reports",
                            value: roadblocks.length,
                            icon: AlertTriangle,
                            color: "#D9A441",
                            background: "rgba(217,164,65,0.12)",
                        },
                        {
                            title: "Active Roadblocks",
                            value: activeCount,
                            icon: Clock,
                            color: "#E4776B",
                            background: "rgba(228,119,107,0.12)",
                        },
                        {
                            title: "Resolved",
                            value: resolvedCount,
                            icon: CheckCircle,
                            color: "#8BBBB2",
                            background: "rgba(139,187,178,0.12)",
                        },
                    ].map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.title}
                                className="glass-card group relative overflow-hidden rounded-2xl p-5 hover:-translate-y-1 transition-all duration-300"
                            >
                                <div
                                    className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-20 pointer-events-none"
                                    style={{ backgroundColor: stat.color }}
                                />

                                <div className="relative">
                                    <div
                                        className="w-11 h-11 rounded-xl border border-white/5 flex items-center justify-center"
                                        style={{ backgroundColor: stat.background }}
                                    >
                                        <Icon
                                            size={22}
                                            style={{ color: stat.color }}
                                        />
                                    </div>

                                    <p className="text-[#8BBBB2]/75 text-sm mt-4">
                                        {stat.title}
                                    </p>

                                    <h2 className="text-[#F0F5F2] text-4xl font-bold mt-1 font-['Rajdhani']">
                                        {stat.value}
                                    </h2>
                                </div>

                                <div
                                    className="absolute bottom-0 left-0 h-[2px] w-0 group-hover:w-full transition-all duration-500"
                                    style={{ backgroundColor: stat.color }}
                                />
                            </div>
                        );
                    })}

                </section>

                <section className={`${panelStyle} p-4 sm:p-5`}>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                        <div className="relative">
                            <Search
                                size={17}
                                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8BBBB2]/60 pointer-events-none"
                            />

                            <input
                                type="text"
                                placeholder="Search road or location..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className={`${inputStyle} pl-11`}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className={inputStyle}
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Resolved">Resolved</option>
                        </select>

                        <select
                            value={severityFilter}
                            onChange={(e) => setSeverityFilter(e.target.value)}
                            className={inputStyle}
                        >
                            <option value="All">All Severities</option>
                            <option value="Critical">Critical</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>

                    </div>
                </section>

                {showForm && (
                    <form
                        onSubmit={addRoadblock}
                        className="relative glass-panel border border-[#8BBBB2]/20 rounded-2xl p-5 sm:p-7 space-y-6 shadow-[0_12px_40px_rgba(0,0,0,0.15)]"
                    >
                        <div className="absolute top-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#2A835F] via-[#8BBBB2]/50 to-transparent" />

                        <div>
                            <p className="text-[#8BBBB2] text-[10px] tracking-[0.2em] uppercase font-semibold">
                                New Report
                            </p>

                            <h2 className="text-2xl font-bold mt-1 font-['Rajdhani'] text-[#F0F5F2]">
                                Report a Roadblock
                            </h2>

                            <p className="text-[#A5C1BB]/70 text-sm mt-1">
                                Enter the location and select its exact position on the map.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className={labelStyle}>Road Name</label>

                                <input
                                    required
                                    value={form.road}
                                    onChange={(e) => {
                                        setForm({ ...form, road: e.target.value });
                                        setCoordinates(null);
                                    }}
                                    placeholder="e.g. Wardha Road"
                                    className={inputStyle}
                                />
                            </div>

                            <div>
                                <label className={labelStyle}>
                                    Area / Nearby Landmark
                                </label>

                                <input
                                    required
                                    value={form.location}
                                    onChange={(e) => {
                                        setForm({ ...form, location: e.target.value });
                                        setCoordinates(null);
                                    }}
                                    placeholder="e.g. Near Ajni Square, Nagpur"
                                    className={inputStyle}
                                />
                            </div>

                            <div>
                                <label className={labelStyle}>Severity</label>

                                <select
                                    value={form.severity}
                                    onChange={(e) =>
                                        setForm({ ...form, severity: e.target.value })
                                    }
                                    className={inputStyle}
                                >
                                    <option>Low</option>
                                    <option>Medium</option>
                                    <option>High</option>
                                    <option>Critical</option>
                                </select>
                            </div>

                            <div>
                                <label className={labelStyle}>Road Closure Type</label>

                                <select
                                    value={form.closureType}
                                    onChange={(e) =>
                                        setForm({ ...form, closureType: e.target.value })
                                    }
                                    className={inputStyle}
                                >
                                    <option value="Partially Blocked">Partially Blocked</option>
                                    <option value="Completely Blocked">Completely Blocked</option>
                                </select>
                            </div>

                            <div className="md:col-span-2">
                                <label className={labelStyle}>Description</label>

                                <input
                                    required
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    placeholder="Describe the obstruction"
                                    className={inputStyle}
                                />
                            </div>
                        </div>

                        <div className="bg-[#092328]/45 border border-[#8BBBB2]/15 rounded-2xl p-4 sm:p-5 space-y-4">

                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#2A835F]/15 border border-[#8BBBB2]/10 flex items-center justify-center">
                                    <LocateFixed className="text-[#8BBBB2]" size={20} />
                                </div>

                                <div>
                                    <h3 className="font-semibold text-[#F0F5F2]">
                                        Find the actual road location
                                    </h3>

                                    <p className="text-xs text-[#A5C1BB]/65 mt-1">
                                        Search using your road name and nearby landmark.
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={searchLocation}
                                disabled={searching}
                                className="flex items-center justify-center gap-2 bg-[#2A835F] hover:bg-[#359B70] disabled:opacity-50 text-white px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
                            >
                                {searching
                                    ? <Loader2 size={17} className="animate-spin" />
                                    : <Search size={17} />
                                }

                                {searching ? "Searching..." : "Search Location"}
                            </button>

                            {locationError && (
                                <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/15 rounded-lg p-3">
                                    {locationError}
                                </p>
                            )}

                            {searchResults.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-[10px] uppercase tracking-widest text-[#8BBBB2] font-semibold">
                                        Select the correct result
                                    </p>

                                    {searchResults.map((feature, index) => {
                                        const place = feature.properties || {};

                                        const title =
                                            place.name ||
                                            place.street ||
                                            "Unnamed location";

                                        const subtitle = [
                                            place.street,
                                            place.district,
                                            place.city,
                                            place.state,
                                            place.country,
                                        ]
                                            .filter((value, i, array) =>
                                                value && array.indexOf(value) === i
                                            )
                                            .filter((value) => value !== title)
                                            .join(", ");

                                        return (
                                            <button
                                                key={`${place.osm_id || index}-${index}`}
                                                type="button"
                                                onClick={() => selectLocation(feature)}
                                                className="w-full text-left flex gap-3 p-3 rounded-xl bg-[#10383A]/60 border border-[#28635D]/70 hover:border-[#8BBBB2]/50 hover:bg-[#12544F]/30 transition-all"
                                            >
                                                <MapPin size={19} className="text-[#8BBBB2] shrink-0 mt-1" />

                                                <span>
                                                    <span className="block text-sm font-semibold text-[#F0F5F2]">
                                                        {title}
                                                    </span>

                                                    <span className="block text-xs text-[#A5C1BB]/65 mt-1">
                                                        {subtitle}
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {coordinates && (
                                <div className="space-y-3">

                                    <div className="flex items-center justify-between flex-wrap gap-2">
                                        <p className="text-sm text-[#8BBBB2]">
                                            <CheckCircle size={15} className="inline mr-2" />
                                            Location selected
                                        </p>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCoordinates(null);
                                                setSelectedPlace("");
                                            }}
                                            className="text-xs text-red-400 hover:text-red-300 transition-colors"
                                        >
                                            Clear selection
                                        </button>
                                    </div>

                                    <div className="h-[320px] w-full rounded-xl overflow-hidden border border-[#8BBBB2]/20 shadow-[0_8px_25px_rgba(0,0,0,0.2)]">
                                        <MapContainer
                                            key={coordinates.join(",")}
                                            center={coordinates}
                                            zoom={16}
                                            scrollWheelZoom={true}
                                            className="h-full w-full"
                                        >
                                            <TileLayer
                                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            />

                                            <LocationClickHandler onSelect={adjustPin} />

                                            <Marker
                                                position={coordinates}
                                                icon={selectedLocationIcon}
                                            >
                                                <Popup>
                                                    <strong>Roadblock location</strong>
                                                    <br />
                                                    {selectedPlace}
                                                </Popup>
                                            </Marker>
                                        </MapContainer>
                                    </div>

                                    <p className="text-xs text-[#A5C1BB]/75">
                                        {selectedPlace}. Click anywhere on the map to adjust the pin to the exact obstruction point.
                                    </p>

                                    <p className="text-xs text-[#729B91]">
                                        Coordinates: {coordinates[0].toFixed(6)}, {coordinates[1].toFixed(6)}
                                    </p>

                                </div>
                            )}

                        </div>

                        <button
                            type="submit"
                            disabled={!coordinates}
                            className="bg-[#2A835F] hover:bg-[#359B70] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition-colors"
                        >
                            Submit Roadblock
                        </button>
                    </form>
                )}

                <section className={panelStyle}>

                    <div className="p-5 border-b border-[#8BBBB2]/10 bg-gradient-to-r from-[#2A835F]/10 to-transparent">
                        <div className="flex items-center gap-3">
                            <div className="w-1 h-7 bg-[#2A835F] rounded-full" />

                            <div>
                                <h2 className="text-xl font-bold font-['Rajdhani'] text-[#F0F5F2]">
                                    Reported Roadblocks
                                </h2>

                                <p className="text-[#8BBBB2]/60 text-xs mt-1">
                                    Manage reported road obstructions
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="divide-y divide-[#8BBBB2]/10">

                        {filteredRoadblocks.map((item) => (
                            <div
                                key={item.id}
                                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#2A835F]/[0.05] transition-colors"
                            >
                                <div>
                                    <p className="text-[#8BBBB2] text-xs font-semibold tracking-wide">
                                        {item.id}
                                    </p>

                                    <h3 className="text-[#F0F5F2] font-semibold mt-1">
                                        {item.road}
                                    </h3>

                                    <p className="text-[#A5C1BB] text-sm mt-2 flex items-center gap-2">
                                        <MapPin size={14} />
                                        {item.location}
                                    </p>

                                    <p className="text-[#A5C1BB]/75 text-sm mt-2">
                                        {item.description}
                                    </p>

                                    {item.coordinates && (
                                        <p className="text-[#729B91] text-xs mt-2">
                                            {item.coordinates[0].toFixed(5)}, {item.coordinates[1].toFixed(5)}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className={`text-xs px-3 py-2 rounded-lg ${severityStyles[item.severity] || severityStyles.Medium}`}>
                                        {item.severity}
                                    </span>

                                    <span className={`text-xs px-3 py-2 rounded-lg border ${
                                        item.closureType === "Completely Blocked"
                                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                                            : "bg-[#2A835F]/10 text-[#8BBBB2] border-[#2A835F]/20"
                                    }`}>
                                        {item.closureType || "Partially Blocked"}
                                    </span>

                                    <span className={`text-xs px-3 py-2 rounded-lg border ${
                                        item.status === "Active"
                                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                                            : "bg-[#2A835F]/10 text-[#8BBBB2] border-[#2A835F]/30"
                                    }`}>
                                        {item.status}
                                    </span>

                                    {item.status === "Active" && (
                                        <button
                                            onClick={() => resolveRoadblock(item.id)}
                                            className="text-xs text-[#8BBBB2] border border-[#2A835F]/40 hover:bg-[#2A835F]/15 px-3 py-2 rounded-lg transition-colors"
                                        >
                                            Mark Resolved
                                        </button>
                                    )}

                                    <button
                                        onClick={() => deleteRoadblock(item.id)}
                                        className="flex items-center gap-2 text-xs text-red-400 border border-red-500/30 hover:bg-red-500/10 px-3 py-2 rounded-lg transition-colors"
                                    >
                                        <Trash2 size={14} />
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}

                        {filteredRoadblocks.length === 0 && (
                            <p className="p-8 text-center text-[#A5C1BB]">
                                No roadblocks match your search or filters.
                            </p>
                        )}

                    </div>
                </section>

            </div>
        </main>
    );
}
