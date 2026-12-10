
import { useState } from "react";
import {
    Truck,
    Search,
    CheckCircle,
    Activity,
    Shield,
    ChevronDown,
    Clock,
} from "lucide-react";

const getVehicleId = (vehicle) =>
    vehicle.id || vehicle.callSign || vehicle._id || "Unknown Vehicle";

const getVehicleType = (vehicle) =>
    vehicle.type || vehicle.vehicleType || "Unknown Type";

const getVehicleStatus = (vehicle) => {
    const status = String(vehicle.status || "").toLowerCase();

    if (status === "available") return "Available";
    if (status === "assigned" || status === "busy") return "Busy";
    if (status === "unavailable" || status === "maintenance") return "Maintenance";

    return "Unknown";
};

export default function Fleet({ vehicles = [], setVehicles }) {
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const safeVehicles = Array.isArray(vehicles) ? vehicles : [];

    const availableCount = safeVehicles.filter(
        (vehicle) => getVehicleStatus(vehicle) === "Available"
    ).length;

    const busyCount = safeVehicles.filter(
        (vehicle) => getVehicleStatus(vehicle) === "Busy"
    ).length;

    const maintenanceCount = safeVehicles.filter(
        (vehicle) => getVehicleStatus(vehicle) === "Maintenance"
    ).length;

    const filteredVehicles = safeVehicles.filter((vehicle) => {
        const id = String(getVehicleId(vehicle)).toLowerCase();
        const type = String(getVehicleType(vehicle)).toLowerCase();
        const query = search.toLowerCase();

        const matchesSearch = id.includes(query) || type.includes(query);

        const matchesStatus =
            statusFilter === "All" ||
            getVehicleStatus(vehicle) === statusFilter;

        return matchesSearch && matchesStatus;
    });

    const updateStatus = (id, newStatus) => {
        if (!setVehicles) return;

        setVehicles((previousVehicles) =>
            previousVehicles.map((vehicle) =>
                String(getVehicleId(vehicle)) === String(id)
                    ? { ...vehicle, status: newStatus }
                    : vehicle
            )
        );
    };

    const statusStyle = {
        Available: "bg-[#2A835F]/15 text-[#8BBBB2] border-[#2A835F]/30",
        Busy: "bg-amber-500/10 text-amber-300 border-amber-500/20",
        Maintenance: "bg-red-500/10 text-red-300 border-red-500/20",
        Unknown: "bg-gray-500/10 text-gray-300 border-gray-500/20",
    };

    const statCards = [
        {
            label: "Total Vehicles",
            value: safeVehicles.length,
            icon: Truck,
            color: "#8BBBB2",
            iconBg: "rgba(42,131,95,0.15)",
        },
        {
            label: "Available",
            value: availableCount,
            icon: CheckCircle,
            color: "#55B88A",
            iconBg: "rgba(42,131,95,0.15)",
        },
        {
            label: "On Duty",
            value: busyCount,
            icon: Activity,
            color: "#D9A441",
            iconBg: "rgba(217,164,65,0.12)",
        },
        {
            label: "Maintenance",
            value: maintenanceCount,
            icon: Shield,
            color: "#E4776B",
            iconBg: "rgba(228,119,107,0.12)",
        },
    ];

    return (
        <main className="relative min-h-screen p-5 sm:p-7 lg:p-8 space-y-7 text-[#E8F0ED] font-['Roboto']">
            <div className="fixed top-28 right-10 w-72 h-72 bg-[#2A835F]/10 rounded-full blur-[110px] pointer-events-none" />
            <div className="fixed bottom-10 left-1/3 w-64 h-64 bg-[#12544F]/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10 space-y-7">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <span className="w-2 h-2 rounded-full bg-[#8BBBB2] shadow-[0_0_10px_#8BBBB2]" />
                            <p className="text-[#8BBBB2] text-xs font-semibold tracking-[0.2em] uppercase">
                                Operations / Resources
                            </p>
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-bold tracking-wide font-['Rajdhani'] text-[#F0F5F2]">
                            Fleet Management
                        </h1>

                        <p className="text-[#8BBBB2]/75 text-sm mt-2">
                            Monitor and manage emergency response vehicles.
                        </p>
                    </div>

                    <div className="glass-panel flex items-center gap-3 px-4 py-3 self-start sm:self-auto">
                        <Activity size={17} className="text-[#8BBBB2]" />
                        <div>
                            <p className="text-[10px] uppercase tracking-widest text-[#8BBBB2]/70">
                                Fleet status
                            </p>
                            <p className="text-sm font-semibold text-[#8BBBB2]">
                                {availableCount} Vehicles Available
                            </p>
                        </div>
                    </div>
                </div>

                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {statCards.map((stat) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                key={stat.label}
                                className="glass-card group relative overflow-hidden p-5 hover:-translate-y-1"
                            >
                                <div
                                    className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-[0.12] pointer-events-none"
                                    style={{ backgroundColor: stat.color }}
                                />

                                <div className="relative flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-medium text-[#A5C1BB]">
                                            {stat.label}
                                        </p>
                                        <h2
                                            className="text-4xl font-bold mt-3 font-['Rajdhani']"
                                            style={{ color: stat.color }}
                                        >
                                            {stat.value}
                                        </h2>
                                    </div>

                                    <div
                                        className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/5"
                                        style={{ backgroundColor: stat.iconBg }}
                                    >
                                        <Icon size={22} style={{ color: stat.color }} strokeWidth={1.8} />
                                    </div>
                                </div>

                                <div className="relative mt-5 pt-3 border-t border-white/[0.07]">
                                    <p className="text-xs text-[#8BBBB2]/70">
                                        {stat.label === "Total Vehicles"
                                            ? "Registered in fleet"
                                            : "Current fleet status"}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </section>

                <section className="glass-panel overflow-hidden">
                    <div className="p-5 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                            <h2 className="text-xl font-bold font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                                Vehicle Directory
                            </h2>
                            <p className="text-[#8BBBB2]/65 text-xs mt-1">
                                View vehicles and update their availability.
                            </p>
                        </div>

                        <span className="text-[10px] tracking-widest uppercase border border-[#8BBBB2]/20 bg-[#2A835F]/10 rounded-lg px-3 py-2 text-[#8BBBB2] w-fit">
                            {filteredVehicles.length} Vehicles Listed
                        </span>
                    </div>

                    <div className="p-5 flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search
                                size={17}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#729B91]"
                            />

                            <input
                                type="text"
                                placeholder="Search vehicle ID or type..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="glass-input w-full rounded-lg py-3 pl-10 pr-4 text-[#E8F0ED] text-sm placeholder:text-[#729B91] outline-none focus:border-[#8BBBB2] transition-colors"
                            />
                        </div>

                        <div className="relative">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="glass-input w-full sm:w-48 appearance-none rounded-lg px-4 py-3 pr-9 text-[#A5C1BB] text-sm outline-none focus:border-[#8BBBB2] cursor-pointer"
                            >
                                <option value="All">All Statuses</option>
                                <option value="Available">Available</option>
                                <option value="Busy">Busy</option>
                                <option value="Maintenance">Maintenance</option>
                            </select>

                            <ChevronDown
                                size={15}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                            />
                        </div>
                    </div>

                    <div className="px-5 pb-5 space-y-3">
                        {filteredVehicles.length > 0 ? (
                            filteredVehicles.map((vehicle) => {
                                const id = getVehicleId(vehicle);
                                const type = getVehicleType(vehicle);
                                const status = getVehicleStatus(vehicle);

                                return (
                                    <div
                                        key={String(id)}
                                        className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-[#2A835F]/15 border border-[#8BBBB2]/15 flex items-center justify-center">
                                                <Truck size={23} className="text-[#8BBBB2]" />
                                            </div>

                                            <div>
                                                <h3 className="text-[#F0F5F2] font-semibold">
                                                    {id}
                                                </h3>
                                                <p className="text-[#8BBBB2] text-sm mt-0.5">
                                                    {type}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3">
                                            <span
                                                className={`text-xs font-medium px-3 py-1.5 rounded-full border ${
                                                    statusStyle[status]
                                                }`}
                                            >
                                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-current mr-2" />
                                                {status}
                                            </span>

                                            <div className="relative">
                                                <select
                                                    value={status}
                                                    onChange={(e) =>
                                                        updateStatus(id, e.target.value)
                                                    }
                                                    className="glass-input appearance-none rounded-lg pl-3 pr-9 py-2 text-[#A5C1BB] text-xs outline-none focus:border-[#8BBBB2] cursor-pointer"
                                                >
                                                    <option value="Available">Available</option>
                                                    <option value="Busy">Busy</option>
                                                    <option value="Maintenance">Maintenance</option>
                                                </select>

                                                <ChevronDown
                                                    size={13}
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="glass-card text-center py-14">
                                <div className="w-14 h-14 rounded-2xl bg-[#12544F]/30 border border-[#214B48] flex items-center justify-center mx-auto mb-4">
                                    <Clock size={25} className="text-[#729B91]" />
                                </div>

                                <p className="text-[#F0F5F2] font-medium">
                                    No vehicles found
                                </p>
                                <p className="text-[#729B91] text-sm mt-1">
                                    Try changing your search or status filter.
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </main>
    );
}
