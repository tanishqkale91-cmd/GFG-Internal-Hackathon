import { useState } from "react";

import {
    Siren,
    Truck,
    MapPin,
    CheckCircle,
    Clock,
} from "lucide-react";

export default function Dispatch({
    selectedRoute,
    setSelectedRoute,
    roadblocks = [],
    emergency,
    dispatchOrigin,
    onRoutesCalculated,
    requests,
    setRequests,
    vehicles,
    setVehicles,
    assignedRequests,
    setAssignedRequests,
    completedCount,
    setCompletedCount,
}) {
    const [selectedVehicles, setSelectedVehicles] = useState({});

    const assignVehicle = (requestId) => {
        const vehicleId = selectedVehicles[requestId];

        if (!vehicleId) return;

        const selectedVehicle = vehicles.find(
            (vehicle) =>
                vehicle.id === vehicleId &&
                vehicle.status === "Available"
        );

        const request = requests.find(
            (item) => item.id === requestId
        );

        if (!selectedVehicle || !request) return;

        setAssignedRequests((previous) => [
            ...previous,
            {
                ...request,
                vehicleId,
                status: "Assigned",
            },
        ]);

        setRequests((previous) =>
            previous.filter((item) => item.id !== requestId)
        );

        setVehicles((previous) =>
            previous.map((vehicle) =>
                vehicle.id === vehicleId
                    ? { ...vehicle, status: "Busy" }
                    : vehicle
            )
        );

        setSelectedVehicles((previous) => {
            const updated = { ...previous };
            delete updated[requestId];
            return updated;
        });
    };

    const completeAssignment = (requestId) => {
        const assignment = assignedRequests.find(
            (item) => item.id === requestId
        );

        if (!assignment) return;

        setAssignedRequests((previous) =>
            previous.filter((item) => item.id !== requestId)
        );

        setVehicles((previous) =>
            previous.map((vehicle) =>
                vehicle.id === assignment.vehicleId
                    ? { ...vehicle, status: "Available" }
                    : vehicle
            )
        );

        setCompletedCount((previous) => previous + 1);
    };

    const availableCount = vehicles.filter(
        (vehicle) => vehicle.status === "Available"
    ).length;

    const activeRoadblocks = roadblocks.filter(
        (item) => item.status === "Active"
    );

    const cardStyle =
        "glass-card rounded-2xl border border-[#8BBBB2]/15";

    const sectionStyle =
        "glass-panel rounded-2xl overflow-hidden border border-[#8BBBB2]/15";

    const sectionHeading =
        "text-[#F0F5F2] text-xl font-bold tracking-wide font-['Rajdhani']";

    const mutedText = "text-[#8BBBB2]/70";
    const bodyText = "text-[#A5C1BB]";

    const selectStyle =
        "bg-[#092328]/90 border border-[#28635D] rounded-xl px-4 py-3 text-[#D5E7E1] text-sm outline-none focus:border-[#8BBBB2] focus:ring-1 focus:ring-[#2A835F]/40 min-w-48 transition-colors";

    const buttonStyle =
        "bg-[#2A835F] hover:bg-[#359B70] disabled:bg-[#214B48] disabled:text-[#729B91] text-white font-semibold px-5 py-3 rounded-xl text-sm transition-all duration-200";

    return (
        <main className="relative min-h-screen p-5 sm:p-7 lg:p-8 space-y-8 text-[#E8F0ED] font-['Roboto']">

            <div className="fixed top-32 right-10 w-72 h-72 bg-[#2A835F]/10 rounded-full blur-[110px] pointer-events-none" />
            <div className="fixed bottom-10 left-1/3 w-64 h-64 bg-[#12544F]/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 space-y-8">

                <div>
                    <p className="text-[#8BBBB2] text-[10px] font-semibold tracking-[0.25em] uppercase">
                        Operations / Dispatch
                    </p>

                    <h1 className="text-3xl sm:text-4xl font-bold text-[#F0F5F2] mt-2 font-['Rajdhani'] tracking-wide">
                        Dispatch Center
                    </h1>

                    <p className={`${bodyText} mt-2 text-sm`}>
                        Manage emergency requests and coordinate response vehicles.
                    </p>
                </div>

                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

                    <div className={`${cardStyle} group relative overflow-hidden p-5 hover:-translate-y-1 hover:border-[#E4776B]/30 transition-all duration-300`}>
                        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-red-400/10 blur-3xl" />

                        <div className="relative">
                            <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-400/10 flex items-center justify-center">
                                <Siren className="text-red-400" size={21} />
                            </div>

                            <p className={`${mutedText} text-sm mt-4`}>
                                Pending Requests
                            </p>

                            <h2 className="text-[#F0F5F2] text-4xl font-bold mt-1 font-['Rajdhani']">
                                {requests.length}
                            </h2>
                        </div>

                        <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-red-400 group-hover:w-full transition-all duration-500" />
                    </div>

                    <div className={`${cardStyle} group relative overflow-hidden p-5 hover:-translate-y-1 hover:border-[#8BBBB2]/30 transition-all duration-300`}>
                        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#2A835F]/15 blur-3xl" />

                        <div className="relative">
                            <div className="w-11 h-11 rounded-xl bg-[#2A835F]/15 border border-[#8BBBB2]/10 flex items-center justify-center">
                                <Truck className="text-[#8BBBB2]" size={21} />
                            </div>

                            <p className={`${mutedText} text-sm mt-4`}>
                                Available Vehicles
                            </p>

                            <h2 className="text-[#F0F5F2] text-4xl font-bold mt-1 font-['Rajdhani']">
                                {availableCount}
                            </h2>
                        </div>

                        <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-[#8BBBB2] group-hover:w-full transition-all duration-500" />
                    </div>

                    <div className={`${cardStyle} group relative overflow-hidden p-5 hover:-translate-y-1 hover:border-amber-400/30 transition-all duration-300`}>
                        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-amber-400/10 blur-3xl" />

                        <div className="relative">
                            <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-400/10 flex items-center justify-center">
                                <Clock className="text-amber-400" size={21} />
                            </div>

                            <p className={`${mutedText} text-sm mt-4`}>
                                Active Assignments
                            </p>

                            <h2 className="text-[#F0F5F2] text-4xl font-bold mt-1 font-['Rajdhani']">
                                {assignedRequests.length}
                            </h2>
                        </div>

                        <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-amber-400 group-hover:w-full transition-all duration-500" />
                    </div>

                    <div className={`${cardStyle} group relative overflow-hidden p-5 hover:-translate-y-1 hover:border-[#68C99A]/30 transition-all duration-300`}>
                        <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-[#68C99A]/10 blur-3xl" />

                        <div className="relative">
                            <div className="w-11 h-11 rounded-xl bg-[#2A835F]/15 border border-[#8BBBB2]/10 flex items-center justify-center">
                                <CheckCircle className="text-[#68C99A]" size={21} />
                            </div>

                            <p className={`${mutedText} text-sm mt-4`}>
                                Completed Emergencies
                            </p>

                            <h2 className="text-[#F0F5F2] text-4xl font-bold mt-1 font-['Rajdhani']">
                                {completedCount}
                            </h2>
                        </div>

                        <div className="absolute bottom-0 left-0 h-[2px] w-0 bg-[#68C99A] group-hover:w-full transition-all duration-500" />
                    </div>

                </section>

                <section className={sectionStyle}>

                    <div className="p-5 border-b border-[#8BBBB2]/10 bg-gradient-to-r from-amber-400/[0.05] to-transparent">
                        <div className="flex items-center gap-3">
                            <div className="w-1 h-7 bg-amber-400 rounded-full" />

                            <h2 className={sectionHeading}>
                                Live Roadblock Alerts
                            </h2>
                        </div>

                        <p className={`${mutedText} text-sm mt-2`}>
                            Active roadblocks that may affect emergency routes.
                        </p>
                    </div>

                    {activeRoadblocks.length === 0 ? (
                        <p className={`p-8 text-center ${bodyText}`}>
                            No active roadblocks reported.
                        </p>
                    ) : (
                        <div className="divide-y divide-[#8BBBB2]/10">
                            {activeRoadblocks.map((item) => (
                                <div
                                    key={item.id}
                                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#2A835F]/[0.06] transition-colors"
                                >
                                    <div>
                                        <h3 className="text-[#F0F5F2] font-medium">
                                            {item.road}
                                        </h3>

                                        <p className={`${bodyText} text-sm mt-1`}>
                                            {item.location}
                                        </p>

                                        <p className={`${mutedText} text-xs mt-2`}>
                                            {item.description}
                                        </p>
                                    </div>

                                    <span className="text-xs px-3 py-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 whitespace-nowrap">
                                        {item.severity} Severity
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                <section className={sectionStyle}>

                    <div className="p-5 border-b border-[#8BBBB2]/10 bg-gradient-to-r from-[#2A835F]/10 to-transparent">
                        <div className="flex items-center gap-3">
                            <div className="w-1 h-7 bg-[#2A835F] rounded-full" />

                            <h2 className={sectionHeading}>
                                Pending Emergency Assignments
                            </h2>
                        </div>

                        <p className={`${mutedText} text-sm mt-2`}>
                            Select an available vehicle for each emergency.
                        </p>
                    </div>

                    <div className="divide-y divide-[#8BBBB2]/10">

                        {requests.length === 0 ? (
                            <p className={`p-8 text-center ${bodyText}`}>
                                All demonstration requests have been assigned.
                            </p>
                        ) : (
                            requests.map((request) => (
                                <div
                                    key={request.id}
                                    className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5 hover:bg-[#2A835F]/[0.05] transition-colors"
                                >
                                    <div>
                                        <p className="text-[#8BBBB2] text-sm font-semibold tracking-wide">
                                            {request.id}
                                        </p>

                                        <h3 className="text-[#F0F5F2] font-medium mt-2">
                                            {request.type}
                                        </h3>

                                        <p className={`${bodyText} text-sm mt-2 flex items-center gap-2`}>
                                            <MapPin size={14} className="shrink-0" />
                                            {request.location}
                                        </p>

                                        <span
                                            className={`inline-flex mt-3 px-3 py-1 rounded-md text-xs border ${
                                                request.priority === "Critical"
                                                    ? "bg-red-500/10 text-red-400 border-red-500/20"
                                                    : request.priority === "High"
                                                        ? "bg-orange-500/10 text-orange-400 border-orange-500/20"
                                                        : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                            }`}
                                        >
                                            {request.priority} Priority
                                        </span>
                                    </div>

                                    <div className="flex flex-col sm:flex-row gap-3">
                                        <select
                                            value={selectedVehicles[request.id] || ""}
                                            onChange={(event) =>
                                                setSelectedVehicles((previous) => ({
                                                    ...previous,
                                                    [request.id]: event.target.value,
                                                }))
                                            }
                                            className={selectStyle}
                                        >
                                            <option value="">
                                                Select vehicle
                                            </option>

                                            {vehicles
                                                .filter(
                                                    (vehicle) =>
                                                        vehicle.status === "Available"
                                                )
                                                .map((vehicle) => (
                                                    <option
                                                        key={vehicle.id}
                                                        value={vehicle.id}
                                                    >
                                                        {vehicle.id} — {vehicle.type}
                                                    </option>
                                                ))}
                                        </select>

                                        <button
                                            onClick={() => assignVehicle(request.id)}
                                            disabled={!selectedVehicles[request.id]}
                                            className={buttonStyle}
                                        >
                                            Assign Vehicle
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}

                    </div>
                </section>

                <section className={sectionStyle}>

                    <div className="p-5 border-b border-[#8BBBB2]/10 bg-gradient-to-r from-amber-400/[0.05] to-transparent">
                        <div className="flex items-center gap-3">
                            <div className="w-1 h-7 bg-amber-400 rounded-full" />

                            <h2 className={sectionHeading}>
                                Active Assignments
                            </h2>
                        </div>

                        <p className={`${mutedText} text-sm mt-2`}>
                            Track assigned vehicles and complete emergencies.
                        </p>
                    </div>

                    <div className="divide-y divide-[#8BBBB2]/10">

                        {assignedRequests.length === 0 ? (
                            <p className={`p-8 text-center ${bodyText}`}>
                                No active assignments yet. Assign a vehicle to get started.
                            </p>
                        ) : (
                            assignedRequests.map((assignment) => (
                                <div
                                    key={assignment.id}
                                    className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#2A835F]/[0.05] transition-colors"
                                >
                                    <div>
                                        <p className="text-[#8BBBB2] text-sm font-semibold">
                                            {assignment.id}
                                        </p>

                                        <h3 className="text-[#F0F5F2] font-medium mt-2">
                                            {assignment.type}
                                        </h3>

                                        <p className={`${bodyText} text-sm mt-2 flex items-center gap-2`}>
                                            <MapPin size={14} className="shrink-0" />
                                            {assignment.location}
                                        </p>

                                        <p className={`${bodyText} text-sm mt-2`}>
                                            Assigned Vehicle:{" "}
                                            <span className="text-[#8BBBB2] font-semibold">
                                                {assignment.vehicleId}
                                            </span>
                                        </p>

                                        <span className="inline-flex mt-3 px-3 py-1 rounded-md text-xs bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                            {assignment.status}
                                        </span>
                                    </div>

                                    <button
                                        onClick={() =>
                                            completeAssignment(assignment.id)
                                        }
                                        className="bg-[#2A835F]/10 hover:bg-[#2A835F]/20 text-[#8BBBB2] border border-[#2A835F]/30 font-semibold px-5 py-3 rounded-xl text-sm transition-colors"
                                    >
                                        <span className="flex items-center gap-2">
                                            <CheckCircle size={16} />
                                            Mark Completed
                                        </span>
                                    </button>
                                </div>
                            ))
                        )}

                    </div>
                </section>

                <section className={`${sectionStyle} p-5`}>

                    <div className="flex items-center gap-3">
                        <div className="w-1 h-7 bg-[#2A835F] rounded-full" />

                        <h2 className={sectionHeading}>
                            Fleet Availability
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">

                        {vehicles.map((vehicle) => (
                            <div
                                key={vehicle.id}
                                className="bg-[#092328]/65 backdrop-blur-md border border-[#8BBBB2]/10 rounded-xl p-4 hover:border-[#2A835F]/50 hover:bg-[#12544F]/20 transition-all duration-200"
                            >
                                <div className="flex justify-between items-center">
                                    <Truck className="text-[#8BBBB2]" size={21} />

                                    <span
                                        className={`text-xs px-2 py-1 rounded-md border ${
                                            vehicle.status === "Available"
                                                ? "bg-[#2A835F]/10 text-[#8BBBB2] border-[#2A835F]/20"
                                                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                                        }`}
                                    >
                                        {vehicle.status}
                                    </span>
                                </div>

                                <h3 className="text-[#F0F5F2] font-semibold mt-4">
                                    {vehicle.id}
                                </h3>

                                <p className={`${mutedText} text-sm mt-1`}>
                                    {vehicle.type}
                                </p>
                            </div>
                        ))}

                    </div>
                </section>

            </div>
        </main>
    );
}