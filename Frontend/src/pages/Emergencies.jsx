import { useState, useEffect } from "react";
import {
    Siren,
    MapPin,
    Clock,
    CheckCircle,
    Search,
    ChevronDown,
    Plus,
} from "lucide-react";
import {
    MapContainer,
    TileLayer,
    CircleMarker,
    useMap,
    useMapEvents,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { createEmergency } from "../services/api";

const mapCenter = [21.1510, 79.0950];

function useLocationSearch(query) {
    const [suggestions, setSuggestions] = useState([]);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        const value = query.trim();

        if (value.length < 3) {
            setSuggestions([]);
            setSearching(false);
            setError("");
            return;
        }

        let cancelled = false;

        const timer = setTimeout(async () => {
            setSearching(true);
            setError("");

            try {
                const response = await fetch(
                    `https://photon.komoot.io/api/?q=${encodeURIComponent(value)}&limit=5&lat=21.1510&lon=79.0950`
                );

                if (!response.ok) {
                    throw new Error("Location search is unavailable.");
                }

                const data = await response.json();

                if (!cancelled) {
                    setSuggestions(data.features || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setSuggestions([]);
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setSearching(false);
                }
            }
        }, 700);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [query]);

    return { suggestions, searching, error, setSuggestions };
}

function MapLocationPicker({
    pickupPosition,
    destinationPosition,
    activeTarget,
    onMapSelect,
}) {
    const map = useMap();

    useEffect(() => {
        const position =
            activeTarget === "pickup"
                ? pickupPosition
                : destinationPosition;

        if (position) {
            map.flyTo([position.lat, position.lng], 16, {
                duration: 0.7,
            });
        }
    }, [pickupPosition, destinationPosition, activeTarget, map]);

    useMapEvents({
        click(event) {
            onMapSelect({
                lat: event.latlng.lat,
                lng: event.latlng.lng,
            });
        },
    });

    return (
        <>
            {pickupPosition && (
                <CircleMarker
                    center={[pickupPosition.lat, pickupPosition.lng]}
                    radius={10}
                    pathOptions={{
                        color: "#FFFFFF",
                        weight: 3,
                        fillColor: "#2878E8",
                        fillOpacity: 1,
                    }}
                />
            )}

            {destinationPosition && (
                <CircleMarker
                    center={[destinationPosition.lat, destinationPosition.lng]}
                    radius={10}
                    pathOptions={{
                        color: "#FFFFFF",
                        weight: 3,
                        fillColor: "#E34B4B",
                        fillOpacity: 1,
                    }}
                />
            )}
        </>
    );
}

function LocationSearch({
    label,
    value,
    onChange,
    onSelect,
    placeholder,
    suggestions,
    searching,
    error,
}) {
    return (
        <div className="relative">
            <label className="text-[#8BBBB2] text-sm font-medium">
                {label}
            </label>

            <div className="relative mt-2">
                <Search
                    size={18}
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#729B91]"
                />

                <input
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder={placeholder}
                    className="glass-input w-full rounded-lg pl-11 pr-4 py-3 text-white placeholder:text-[#729B91]"
                />
            </div>

            {suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 z-[1200] mt-2 rounded-xl overflow-hidden border border-[#28635D] bg-[#10383A] shadow-xl">
                    {suggestions.map((feature, index) => {
                        const properties = feature.properties;

                        const label = [
                            properties.name,
                            properties.street,
                            properties.district,
                            properties.city,
                            properties.state,
                            properties.country,
                        ]
                            .filter(Boolean)
                            .filter(
                                (item, i, array) =>
                                    array.indexOf(item) === i
                            )
                            .join(", ");

                        return (
                            <button
                                key={`${feature.geometry.coordinates.join(",")}-${index}`}
                                type="button"
                                onClick={() => onSelect(feature)}
                                className="w-full flex items-start gap-3 p-4 text-left hover:bg-[#12544F] border-b border-[#28635D]/50 last:border-0"
                            >
                                <MapPin
                                    size={17}
                                    className="text-[#8BBBB2] mt-1 shrink-0"
                                />
                                <span className="text-sm text-white">
                                    {label}
                                </span>
                            </button>
                        );
                    })}
                </div>
            )}

            {searching && (
                <p className="text-xs text-[#8BBBB2] mt-2">
                    Searching locations...
                </p>
            )}

            {error && (
                <p className="text-xs text-red-400 mt-2">
                    {error}
                </p>
            )}
        </div>
    );
}

export default function Emergencies({
    requests,
    assignedRequests,
    completedCount,
    setRequests,
}) {
    const [search, setSearch] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("All");
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const [pickupSearch, setPickupSearch] = useState("");
    const [destinationSearch, setDestinationSearch] = useState("");
    const [activeTarget, setActiveTarget] = useState("pickup");

    const pickupResults = useLocationSearch(pickupSearch);
    const destinationResults = useLocationSearch(destinationSearch);

    const [formData, setFormData] = useState({
        emergencyType: "medical",
        priority: "high",
        pickupAddress: "",
        pickupLat: "",
        pickupLng: "",
        destinationAddress: "",
        destinationLat: "",
        destinationLng: "",
        description: "",
    });

    const pickupPosition =
        formData.pickupLat !== "" && formData.pickupLng !== ""
            ? {
                lat: Number(formData.pickupLat),
                lng: Number(formData.pickupLng),
            }
            : null;

    const destinationPosition =
        formData.destinationLat !== "" && formData.destinationLng !== ""
            ? {
                lat: Number(formData.destinationLat),
                lng: Number(formData.destinationLng),
            }
            : null;

    const selectLocation = (feature, target) => {
        const [lng, lat] = feature.geometry.coordinates;
        const properties = feature.properties;

        const address = [
            properties.name,
            properties.street,
            properties.district,
            properties.city,
            properties.state,
            properties.country,
        ]
            .filter(Boolean)
            .filter(
                (item, index, array) =>
                    array.indexOf(item) === index
            )
            .join(", ");

        if (target === "pickup") {
            setFormData((previous) => ({
                ...previous,
                pickupAddress: address,
                pickupLat: String(lat),
                pickupLng: String(lng),
            }));

            setPickupSearch(address);
            pickupResults.setSuggestions([]);
        } else {
            setFormData((previous) => ({
                ...previous,
                destinationAddress: address,
                destinationLat: String(lat),
                destinationLng: String(lng),
            }));

            setDestinationSearch(address);
            destinationResults.setSuggestions([]);
        }
    };

    const handleMapSelection = ({ lat, lng }) => {
        const coordinates = `Map location (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

        if (activeTarget === "pickup") {
            setFormData((previous) => ({
                ...previous,
                pickupAddress: coordinates,
                pickupLat: lat.toFixed(6),
                pickupLng: lng.toFixed(6),
            }));

            setPickupSearch("");
            pickupResults.setSuggestions([]);
        } else {
            setFormData((previous) => ({
                ...previous,
                destinationAddress: coordinates,
                destinationLat: lat.toFixed(6),
                destinationLng: lng.toFixed(6),
            }));

            setDestinationSearch("");
            destinationResults.setSuggestions([]);
        }
    };

    const emergencies = [
        ...requests.map((item) => ({
            ...item,
            status: item.status || "Pending",
        })),
        ...assignedRequests
            .filter(
                (assigned) =>
                    !requests.some(
                        (request) =>
                            request.id === assigned.id ||
                            request.mongoId === assigned.mongoId
                    )
            )
            .map((item) => ({
                ...item,
                status: item.status || "Assigned",
            })),
    ];

    const pendingCount = emergencies.filter(
        (item) => item.status.toLowerCase() === "pending"
    ).length;

    const assignedCount = emergencies.filter(
        (item) => item.status.toLowerCase() === "assigned"
    ).length;

    const filteredEmergencies = emergencies.filter((item) => {
        const matchesSearch =
            String(item.id).toLowerCase().includes(search.toLowerCase()) ||
            item.type.toLowerCase().includes(search.toLowerCase()) ||
            item.location.toLowerCase().includes(search.toLowerCase());

        const matchesPriority =
            priorityFilter === "All" ||
            item.priority === priorityFilter;

        return matchesSearch && matchesPriority;
    });

    const updatePriority = (id, priority) => {
        setRequests((previous) =>
            previous.map((item) =>
                item.id === id ? { ...item, priority } : item
            )
        );
    };

    const handleCreateEmergency = async (event) => {
        event.preventDefault();
        setFormError("");

        if (!pickupPosition || !destinationPosition) {
            setFormError(
                "Please select both pickup and destination locations using search or the map."
            );
            return;
        }

        if (
            !formData.pickupAddress.trim() ||
            !formData.destinationAddress.trim()
        ) {
            setFormError("Please provide both location addresses.");
            return;
        }

        setSubmitting(true);

        try {
            const result = await createEmergency({
                emergencyType: formData.emergencyType,
                priority: formData.priority,
                pickupLocation: {
                    address: formData.pickupAddress,
                    location: {
                        lat: Number(formData.pickupLat),
                        lng: Number(formData.pickupLng),
                    },
                },
                destination: {
                    address: formData.destinationAddress,
                    location: {
                        lat: Number(formData.destinationLat),
                        lng: Number(formData.destinationLng),
                    },
                },
                description: formData.description,
            });

            const emergency = result.emergency;

            const typeNames = {
                medical: "Medical Emergency",
                fire: "Fire Emergency",
                accident: "Road Accident",
                rescue: "Rescue Emergency",
            };

            setRequests((previous) => [
                {
                    id: emergency.requestId || emergency._id,
                    mongoId: emergency._id,
                    type: typeNames[emergency.emergencyType],
                    location: emergency.pickupLocation.address,
                    priority:
                        emergency.priority.charAt(0).toUpperCase() +
                        emergency.priority.slice(1),
                    status: emergency.status || "Pending",
                    assignedVehicleId: emergency.assignedVehicleId || null,
                    coordinates: [
                        emergency.pickupLocation.location.lat,
                        emergency.pickupLocation.location.lng,
                    ],
                },
                ...previous,
            ]);

            setShowCreateForm(false);
            setPickupSearch("");
            setDestinationSearch("");

            setFormData({
                emergencyType: "medical",
                priority: "high",
                pickupAddress: "",
                pickupLat: "",
                pickupLng: "",
                destinationAddress: "",
                destinationLat: "",
                destinationLng: "",
                description: "",
            });
        } catch (error) {
            setFormError(
                error.message || "Unable to create emergency"
            );
        } finally {
            setSubmitting(false);
        }
    };

    const priorityStyles = {
        Critical: "bg-red-500/10 text-red-400 border-red-500/20",
        High: "bg-orange-500/10 text-orange-400 border-orange-500/20",
        Medium: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        Low: "bg-[#2A835F]/10 text-[#8BBBB2] border-[#2A835F]/20",
    };

    const statCards = [
        {
            label: "Total Active Emergencies",
            value: pendingCount + assignedCount,
            icon: Siren,
            iconColor: "text-red-400",
            iconBg: "bg-red-500/10",
        },
        {
            label: "Pending",
            value: pendingCount,
            icon: Clock,
            iconColor: "text-amber-400",
            iconBg: "bg-amber-500/10",
        },
        {
            label: "Assigned",
            value: assignedCount,
            icon: CheckCircle,
            iconColor: "text-[#8BBBB2]",
            iconBg: "bg-[#2A835F]/15",
        },
        {
            label: "Completed",
            value: completedCount,
            icon: CheckCircle,
            iconColor: "text-[#55B88A]",
            iconBg: "bg-[#2A835F]/15",
        },
    ];

    return (
        <div className="min-h-screen p-4 sm:p-6 space-y-7">
            <div>
                <div className="flex items-center gap-2 mb-2">
                    <span className="w-1.5 h-5 rounded-full bg-[#2A835F]" />
                    <p className="text-[#729B91] text-xs font-semibold tracking-[0.18em] uppercase">
                        Operations / Emergencies
                    </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">
                            Emergency Management
                        </h1>
                        <p className="text-[#8BBBB2] text-sm mt-1">
                            Monitor and manage incoming emergency requests
                        </p>
                    </div>

                    <button
                        onClick={() => {
                            setShowCreateForm((previous) => !previous);
                            setFormError("");
                        }}
                        className="flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2A835F] hover:bg-[#236D4F] text-white font-semibold transition-colors"
                    >
                        <Plus size={18} />
                        Create Emergency
                    </button>
                </div>
            </div>

            {showCreateForm && (
                <form
                    onSubmit={handleCreateEmergency}
                    className="glass-panel p-6 space-y-5"
                >
                    <h2 className="text-white text-xl font-semibold">
                        Create Emergency Request
                    </h2>

                    {formError && (
                        <p className="text-red-400 text-sm">{formError}</p>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="text-[#8BBBB2] text-sm">
                                Emergency Type
                            </label>
                            <select
                                value={formData.emergencyType}
                                onChange={(event) =>
                                    setFormData({
                                        ...formData,
                                        emergencyType: event.target.value,
                                    })
                                }
                                className="glass-input w-full mt-2 p-3 rounded-lg text-white"
                            >
                                <option value="medical">Medical</option>
                                <option value="fire">Fire</option>
                                <option value="accident">Accident</option>
                                <option value="rescue">Rescue</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-[#8BBBB2] text-sm">
                                Priority
                            </label>
                            <select
                                value={formData.priority}
                                onChange={(event) =>
                                    setFormData({
                                        ...formData,
                                        priority: event.target.value,
                                    })
                                }
                                className="glass-input w-full mt-2 p-3 rounded-lg text-white"
                            >
                                <option value="critical">Critical</option>
                                <option value="high">High</option>
                                <option value="medium">Medium</option>
                                <option value="low">Low</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <h3 className="text-white font-semibold">
                                Emergency Locations
                            </h3>
                            <p className="text-[#8BBBB2] text-sm mt-1">
                                Search for both locations or select them directly on the map.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setActiveTarget("pickup")}
                                className={`p-3 rounded-lg border text-sm font-semibold transition-colors ${
                                    activeTarget === "pickup"
                                        ? "border-blue-400 bg-blue-500/15 text-blue-300"
                                        : "border-[#28635D] text-[#8BBBB2]"
                                }`}
                            >
                                <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500 mr-2" />
                                Select Pickup on Map
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTarget("destination")}
                                className={`p-3 rounded-lg border text-sm font-semibold transition-colors ${
                                    activeTarget === "destination"
                                        ? "border-red-400 bg-red-500/15 text-red-300"
                                        : "border-[#28635D] text-[#8BBBB2]"
                                }`}
                            >
                                <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500 mr-2" />
                                Select Destination on Map
                            </button>
                        </div>

                        <LocationSearch
                            label="Pickup Location"
                            value={pickupSearch}
                            placeholder="Search pickup address or landmark..."
                            onChange={(value) => {
                                setPickupSearch(value);
                                setFormData((previous) => ({
                                    ...previous,
                                    pickupAddress: value,
                                    pickupLat: "",
                                    pickupLng: "",
                                }));
                            }}
                            onSelect={(feature) =>
                                selectLocation(feature, "pickup")
                            }
                            suggestions={pickupResults.suggestions}
                            searching={pickupResults.searching}
                            error={pickupResults.error}
                        />

                        <LocationSearch
                            label="Destination Location"
                            value={destinationSearch}
                            placeholder="Search hospital, address or landmark..."
                            onChange={(value) => {
                                setDestinationSearch(value);
                                setFormData((previous) => ({
                                    ...previous,
                                    destinationAddress: value,
                                    destinationLat: "",
                                    destinationLng: "",
                                }));
                            }}
                            onSelect={(feature) =>
                                selectLocation(feature, "destination")
                            }
                            suggestions={destinationResults.suggestions}
                            searching={destinationResults.searching}
                            error={destinationResults.error}
                        />

                        <div className="flex items-center gap-3">
                            <div className="h-px flex-1 bg-[#28635D]" />
                            <span className="text-xs text-[#729B91]">
                                SELECT LOCATIONS ON MAP
                            </span>
                            <div className="h-px flex-1 bg-[#28635D]" />
                        </div>

                        <div className="flex flex-wrap items-center gap-4 text-xs">
                            <span className="text-[#A5C1BB] flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-blue-500" />
                                Pickup
                            </span>
                            <span className="text-[#A5C1BB] flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full bg-red-500" />
                                Destination
                            </span>
                            <span className="text-[#8BBBB2]">
                                Currently selecting: {activeTarget === "pickup" ? "Pickup" : "Destination"}
                            </span>
                        </div>

                        <div className="h-[420px] w-full overflow-hidden rounded-xl border border-[#28635D]">
                            <MapContainer
                                center={mapCenter}
                                zoom={14}
                                scrollWheelZoom
                                className="h-full w-full"
                            >
                                <TileLayer
                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    maxZoom={19}
                                />

                                <MapLocationPicker
                                    pickupPosition={pickupPosition}
                                    destinationPosition={destinationPosition}
                                    activeTarget={activeTarget}
                                    onMapSelect={handleMapSelection}
                                />
                            </MapContainer>
                        </div>

                        <p className="text-xs text-[#8BBBB2]">
                            Click the map to place or move the currently selected marker.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="glass-card p-4 space-y-2">
                                <p className="text-blue-300 text-sm font-semibold">
                                    Pickup Coordinates
                                </p>
                                <p className="text-[#A5C1BB] text-sm break-all">
                                    {pickupPosition
                                        ? `${pickupPosition.lat.toFixed(6)}, ${pickupPosition.lng.toFixed(6)}`
                                        : "Not selected yet"}
                                </p>
                                <p className="text-white text-sm break-words">
                                    {formData.pickupAddress || "No pickup address selected"}
                                </p>
                            </div>

                            <div className="glass-card p-4 space-y-2">
                                <p className="text-red-300 text-sm font-semibold">
                                    Destination Coordinates
                                </p>
                                <p className="text-[#A5C1BB] text-sm break-all">
                                    {destinationPosition
                                        ? `${destinationPosition.lat.toFixed(6)}, ${destinationPosition.lng.toFixed(6)}`
                                        : "Not selected yet"}
                                </p>
                                <p className="text-white text-sm break-words">
                                    {formData.destinationAddress || "No destination selected"}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <label className="text-[#8BBBB2] text-sm">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(event) =>
                                setFormData({
                                    ...formData,
                                    description: event.target.value,
                                })
                            }
                            className="glass-input w-full mt-2 p-3 rounded-lg text-white"
                            rows={3}
                            placeholder="Describe the emergency..."
                        />
                    </div>

                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={() => {
                                setShowCreateForm(false);
                                setFormError("");
                            }}
                            className="px-5 py-3 rounded-lg border border-[#28635D] text-[#8BBBB2]"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-3 rounded-lg bg-[#2A835F] hover:bg-[#236D4F] text-white font-semibold disabled:opacity-50"
                        >
                            {submitting ? "Creating..." : "Submit Emergency"}
                        </button>
                    </div>
                </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {statCards.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div key={stat.label} className="glass-card p-5">
                            <div className="flex items-center justify-between">
                                <div className={`w-10 h-10 rounded-lg ${stat.iconBg} flex items-center justify-center`}>
                                    <Icon className={stat.iconColor} size={21} />
                                </div>

                                <span className="text-[#729B91] text-xs tracking-wider">
                                    LIVE
                                </span>
                            </div>

                            <p className="text-[#8BBBB2] text-sm mt-4">
                                {stat.label}
                            </p>

                            <h2 className={`text-3xl font-bold mt-1 ${stat.iconColor}`}>
                                {stat.value}
                            </h2>
                        </div>
                    );
                })}
            </div>

            <div className="glass-panel p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative">
                        <Search
                            size={18}
                            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#729B91]"
                        />

                        <input
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search ID, emergency type or location..."
                            className="glass-input w-full rounded-lg pl-11 pr-4 py-3 text-white placeholder:text-[#729B91] outline-none focus:border-[#2A835F] transition-colors"
                        />
                    </div>

                    <div className="relative">
                        <select
                            value={priorityFilter}
                            onChange={(event) => setPriorityFilter(event.target.value)}
                            className="glass-input w-full appearance-none rounded-lg px-4 py-3 pr-10 text-[#A5C1BB] outline-none focus:border-[#2A835F] transition-colors cursor-pointer"
                        >
                            <option value="All">All Priorities</option>
                            <option value="Critical">Critical</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>

                        <ChevronDown
                            size={16}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                        />
                    </div>
                </div>
            </div>

            <section className="glass-panel overflow-hidden">
                <div className="p-5 border-b border-[#8BBBB2]/10">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                        <div>
                            <h2 className="text-white text-lg font-semibold">
                                Emergency Records
                            </h2>
                            <p className="text-[#729B91] text-sm mt-1">
                                Live shared records from the Dispatch Center
                            </p>
                        </div>

                        <span className="text-xs text-[#8BBBB2] bg-[#2A835F]/10 border border-[#2A835F]/20 px-3 py-1.5 rounded-full">
                            {filteredEmergencies.length} Records
                        </span>
                    </div>
                </div>

                <div className="divide-y divide-[#8BBBB2]/10">
                    {filteredEmergencies.length === 0 ? (
                        <div className="p-10 text-center">
                            <Siren size={28} className="text-[#729B91] mx-auto mb-3" />
                            <p className="text-white font-medium">
                                No emergencies found
                            </p>
                            <p className="text-[#729B91] text-sm mt-1">
                                Try changing your search or priority filter
                            </p>
                        </div>
                    ) : (
                        filteredEmergencies.map((item) => (
                            <div
                                key={item.id}
                                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#12544F]/15 transition-colors"
                            >
                                <div className="min-w-0">
                                    <p className="text-[#8BBBB2] text-sm font-semibold">
                                        {item.id}
                                    </p>

                                    <h3 className="text-white font-semibold mt-1">
                                        {item.type}
                                    </h3>

                                    <p className="text-[#A5C1BB] text-sm mt-2 flex items-center gap-2">
                                        <MapPin size={14} className="text-[#729B91] shrink-0" />
                                        {item.location}
                                    </p>

                                    {item.assignedVehicleId && (
                                        <p className="text-[#A5C1BB] text-sm mt-2">
                                            Assigned Vehicle:{" "}
                                            <span className="text-[#8BBBB2] font-medium">
                                                {String(item.assignedVehicleId)}
                                            </span>
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center gap-3 flex-wrap">
                                    {item.status === "Pending" ? (
                                        <div className="relative">
                                            <select
                                                value={item.priority}
                                                onChange={(event) =>
                                                    updatePriority(item.id, event.target.value)
                                                }
                                                className={`appearance-none text-xs pl-3 pr-8 py-2 rounded-lg border bg-[#092328]/80 outline-none cursor-pointer ${priorityStyles[item.priority] || priorityStyles.Medium}`}
                                            >
                                                <option value="Critical">Critical</option>
                                                <option value="High">High</option>
                                                <option value="Medium">Medium</option>
                                                <option value="Low">Low</option>
                                            </select>

                                            <ChevronDown
                                                size={13}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-current pointer-events-none"
                                            />
                                        </div>
                                    ) : (
                                        <span className={`text-xs px-3 py-2 rounded-lg border ${priorityStyles[item.priority] || priorityStyles.Medium}`}>
                                            {item.priority} Priority
                                        </span>
                                    )}

                                    <span
                                        className={`text-xs px-3 py-2 rounded-lg border ${
                                            item.status === "Pending"
                                                ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                                : item.status === "Assigned"
                                                    ? "bg-[#2A835F]/10 text-[#8BBBB2] border-[#2A835F]/20"
                                                    : "bg-slate-500/10 text-slate-300 border-slate-500/20"
                                        }`}
                                    >
                                        {item.status}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
}
