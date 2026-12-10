import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import LiveMap from "./components/LiveMap";

import Dashboard from "./pages/Dashboard";
import Dispatch from "./pages/Dispatch";
import Roadblocks from "./pages/Roadblocks";
import Emergencies from "./pages/Emergencies";
import Fleet from "./pages/Fleet";
import UsersPage from "./pages/Users";
import SettingsPage from "./pages/Settings";
import Login from "./pages/Login";
import Register from "./pages/Register";
import OperatorDashboard from "./pages/OperatorDashboard";

import {
    getCurrentUser,
    getEmergencies,
    getVehicles,
} from "./services/api";

import {
    connectSocket,
    disconnectSocket,
    socket,
} from "./services/socket";

const initialRoadblocks = [
    {
        id: "RB-001",
        road: "Central Avenue",
        location: "Sitabuldi, Nagpur",
        severity: "High",
        closureType: "Partially Blocked",
        status: "Active",
        description: "Road maintenance work",
        coordinates: [21.1490, 79.0920],
    },
    {
        id: "RB-002",
        road: "Residency Road",
        location: "Civil Lines, Nagpur",
        severity: "Medium",
        closureType: "Partially Blocked",
        status: "Active",
        description: "Partial lane blockage",
        coordinates: [21.1510, 79.0840],
    },
];

const initialRequests = [
    {
        id: "EM-1024",
        type: "Medical Emergency",
        location: "Dharampeth, Nagpur",
        priority: "Critical",
        coordinates: [21.1435, 79.0750],
    },
    {
        id: "EM-1025",
        type: "Road Accident",
        location: "Sitabuldi, Nagpur",
        priority: "High",
        coordinates: [21.1458, 79.0882],
    },
    {
        id: "EM-1026",
        type: "Medical Emergency",
        location: "Civil Lines, Nagpur",
        priority: "Medium",
        coordinates: [21.1510, 79.0840],
    },
];

const initialVehicles = [
    { id: "AMB-01", type: "Ambulance", status: "Available" },
    { id: "AMB-04", type: "Ambulance", status: "Available" },
    { id: "FIRE-02", type: "Fire Engine", status: "Available" },
    { id: "AMB-06", type: "Ambulance", status: "Busy" },
];

const dispatchOrigin = {
    lat: 21.1510,
    lng: 79.0950,
};

const mapEmergency = (emergency) => {
    const typeNames = {
        medical: "Medical Emergency",
        fire: "Fire Emergency",
        accident: "Road Accident",
        rescue: "Rescue Emergency",
    };

    const pickupLat = Number(emergency.pickupLocation?.location?.lat);
    const pickupLng = Number(emergency.pickupLocation?.location?.lng);

    const destinationLat = Number(emergency.destination?.location?.lat);
    const destinationLng = Number(emergency.destination?.location?.lng);

    return {
        id: emergency.requestId || `EM-${String(emergency._id).slice(-6)}`,
        mongoId: emergency._id,
        type: typeNames[emergency.emergencyType] || emergency.emergencyType,
        location: emergency.pickupLocation?.address || "Location unavailable",
        pickupAddress: emergency.pickupLocation?.address || "Location unavailable",
        destinationAddress: emergency.destination?.address || "Destination unavailable",
        priority: emergency.priority
            ? emergency.priority.charAt(0).toUpperCase() + emergency.priority.slice(1)
            : "Medium",
        status: emergency.status
            ? emergency.status.charAt(0).toUpperCase() + emergency.status.slice(1)
            : "Pending",
        coordinates: [
            Number.isFinite(pickupLat) ? pickupLat : 0,
            Number.isFinite(pickupLng) ? pickupLng : 0,
        ],
        pickupCoordinates: [
            Number.isFinite(pickupLat) ? pickupLat : 0,
            Number.isFinite(pickupLng) ? pickupLng : 0,
        ],
        destinationCoordinates: [
            Number.isFinite(destinationLat) ? destinationLat : 0,
            Number.isFinite(destinationLng) ? destinationLng : 0,
        ],
        assignedVehicleId: emergency.assignedVehicleId
            ? String(emergency.assignedVehicleId._id || emergency.assignedVehicleId)
            : null,
        description: emergency.description || "",
    };
};

const getSocketLocation = (data) => {
    const location = data?.location || data?.currentLocation || data;

    if (
        Number.isFinite(Number(location?.lat)) &&
        Number.isFinite(Number(location?.lng))
    ) {
        return {
            lat: Number(location.lat),
            lng: Number(location.lng),
        };
    }

    if (
        Array.isArray(location?.coordinates) &&
        location.coordinates.length >= 2
    ) {
        return {
            lat: Number(location.coordinates[1]),
            lng: Number(location.coordinates[0]),
        };
    }

    return null;
};

function App() {
    const [user, setUser] = useState(null);
    const [authLoading, setAuthLoading] = useState(true);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const [selectedRoute, setSelectedRoute] = useState(1);
    const [roadblocks, setRoadblocks] = useState(initialRoadblocks);
    const [requests, setRequests] = useState(initialRequests);
    const [vehicles, setVehicles] = useState(initialVehicles);
    const [assignedRequests, setAssignedRequests] = useState([]);
    const [completedCount, setCompletedCount] = useState(0);
    const [routeData, setRouteData] = useState(null);
    const [assignedVehicle, setAssignedVehicle] = useState(null);
    const [liveVehicleLocation, setLiveVehicleLocation] = useState(null);

    const activeEmergency = requests.find(
        (request) =>
            request.status?.toLowerCase() === "assigned" &&
            request.assignedVehicleId
    ) || null;

    useEffect(() => {
        const checkSession = async () => {
            try {
                const data = await getCurrentUser();
                setUser(data.user);
            } catch {
                setUser(null);
            } finally {
                setAuthLoading(false);
            }
        };

        checkSession();
    }, []);

    useEffect(() => {
        if (!user) {
            disconnectSocket();
            return;
        }

        connectSocket();

        return () => disconnectSocket();
    }, [user]);

    useEffect(() => {
        if (!user || user.role === "operator") return;

        let cancelled = false;

        const loadEmergencies = async () => {
            try {
                const data = await getEmergencies();

                const emergencies = Array.isArray(data)
                    ? data
                    : data?.emergencies || [];

                if (!cancelled) {
                    setRequests(emergencies.map(mapEmergency));
                }
            } catch (error) {
                console.error("Failed to load emergencies:", error);
            }
        };

        loadEmergencies();

        const refreshInterval = setInterval(loadEmergencies, 5000);

        return () => {
            cancelled = true;
            clearInterval(refreshInterval);
        };
    }, [user]);

    useEffect(() => {
        if (
            !user ||
            user.role === "operator" ||
            !activeEmergency?.assignedVehicleId
        ) {
            setAssignedVehicle(null);
            setLiveVehicleLocation(null);
            return;
        }

        let cancelled = false;

        const loadAssignedVehicle = async () => {
            try {
                const data = await getVehicles();

                const vehicleList = Array.isArray(data)
                    ? data
                    : data?.vehicles || [];

                if (cancelled) return;

                setVehicles(vehicleList);

                const matchingVehicle = vehicleList.find(
                    (vehicle) =>
                        String(vehicle._id) ===
                        String(activeEmergency.assignedVehicleId)
                );

                if (matchingVehicle) {
                    setAssignedVehicle(matchingVehicle);

                    const location = getSocketLocation(
                        matchingVehicle.currentLocation
                    );

                    if (location) {
                        setLiveVehicleLocation(location);
                    }
                }
            } catch (error) {
                console.error("Failed to load assigned vehicle:", error);
            }
        };

        loadAssignedVehicle();

        return () => {
            cancelled = true;
        };
    }, [user, activeEmergency?.assignedVehicleId]);

    useEffect(() => {
        if (!user || !activeEmergency) return;

        const handleVehicleLocation = (data) => {
            const eventVehicleId = data?.vehicleId
                ? String(data.vehicleId)
                : null;

            const eventEmergencyId = data?.emergencyId
                ? String(data.emergencyId)
                : null;

            if (
                eventVehicleId &&
                eventVehicleId !== String(activeEmergency.assignedVehicleId)
            ) {
                return;
            }

            if (
                eventEmergencyId &&
                eventEmergencyId !== String(activeEmergency.mongoId)
            ) {
                return;
            }

            const location = getSocketLocation(data);

            if (location) {
                setLiveVehicleLocation(location);
            }
        };

        socket.on("vehicle:location", handleVehicleLocation);

        return () => {
            socket.off("vehicle:location", handleVehicleLocation);
        };
    }, [user, activeEmergency?.mongoId, activeEmergency?.assignedVehicleId]);

    if (authLoading) {
        return (
            <div className="min-h-screen bg-[#092328] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-10 h-10 border-4 border-[#2A835F] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-sm tracking-widest text-[#8BBBB2]">
                        VERIFYING ACCESS...
                    </p>
                </div>
            </div>
        );
    }

    return (
        <BrowserRouter>
            <Routes>
                <Route
                    path="/login"
                    element={
                        user
                            ? <Navigate to="/" replace />
                            : <Login onLogin={setUser} />
                    }
                />

                <Route
                    path="/register"
                    element={
                        user
                            ? <Navigate to="/" replace />
                            : <Register />
                    }
                />

                <Route
                    path="/*"
                    element={
                        !user ? (
                            <Navigate to="/login" replace />
                        ) : user.role === "operator" ? (
                            <OperatorDashboard />
                        ) : (
                            <div className="min-h-screen bg-[#092328] flex">
                                <Sidebar
                                    isOpen={sidebarOpen}
                                    onClose={() => setSidebarOpen(false)}
                                />

                                <main className="flex-1 min-w-0 w-full">
                                    <Topbar
                                        user={user}
                                        onLogout={() => {
                                            disconnectSocket();
                                            setUser(null);
                                            setSidebarOpen(false);
                                        }}
                                        onMenuClick={() =>
                                            setSidebarOpen((previous) => !previous)
                                        }
                                    />

                                    <Routes>
                                        <Route
                                            path="/"
                                            element={
                                                <Dashboard
                                                    selectedRoute={selectedRoute}
                                                    roadblocks={roadblocks}
                                                />
                                            }
                                        />

                                        <Route
                                            path="/emergencies"
                                            element={
                                                <Emergencies
                                                    requests={requests}
                                                    setRequests={setRequests}
                                                    assignedRequests={assignedRequests}
                                                    completedCount={completedCount}
                                                />
                                            }
                                        />

                                        <Route
                                            path="/dispatch"
                                            element={
                                                <Dispatch
                                                    selectedRoute={selectedRoute}
                                                    setSelectedRoute={setSelectedRoute}
                                                    roadblocks={roadblocks}
                                                    requests={requests}
                                                    setRequests={setRequests}
                                                    vehicles={vehicles}
                                                    setVehicles={setVehicles}
                                                    assignedRequests={assignedRequests}
                                                    setAssignedRequests={setAssignedRequests}
                                                    completedCount={completedCount}
                                                    setCompletedCount={setCompletedCount}
                                                    emergency={activeEmergency || requests[0] || null}
                                                    dispatchOrigin={dispatchOrigin}
                                                    onRoutesCalculated={setRouteData}
                                                />
                                            }
                                        />

                                        <Route
                                            path="/live-map"
                                            element={
                                                <div className="p-6">
                                                    <LiveMap
                                                        selectedRoute={selectedRoute}
                                                        roadblocks={roadblocks}
                                                        emergency={activeEmergency}
                                                        assignedVehicle={assignedVehicle}
                                                        liveVehicleLocation={liveVehicleLocation}
                                                        dispatchOrigin={dispatchOrigin}
                                                        routeData={routeData}
                                                    />
                                                </div>
                                            }
                                        />

                                        <Route
                                            path="/fleet"
                                            element={
                                                <Fleet
                                                    vehicles={vehicles}
                                                    setVehicles={setVehicles}
                                                />
                                            }
                                        />

                                        <Route
                                            path="/users"
                                            element={<UsersPage />}
                                        />

                                        <Route
                                            path="/settings"
                                            element={<SettingsPage />}
                                        />

                                        <Route
                                            path="/roadblocks"
                                            element={
                                                <Roadblocks
                                                    roadblocks={roadblocks}
                                                    setRoadblocks={setRoadblocks}
                                                />
                                            }
                                        />

                                        <Route
                                            path="*"
                                            element={<Navigate to="/" replace />}
                                        />
                                    </Routes>
                                </main>
                            </div>
                        )
                    }
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;