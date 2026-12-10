import {
    Siren,
    Truck,
    Clock,
    AlertTriangle,
    Activity,
    ArrowUpRight,
    MapPin,
} from "lucide-react";

import LiveMap from "../components/LiveMap";
import EmergencyTable from "../components/EmergencyTable";

const stats = [
    {
        title: "Pending Emergencies",
        value: "12",
        subtitle: "Awaiting vehicle assignment",
        icon: Clock,
        accent: "#D9A441",
        iconBg: "rgba(217,164,65,0.12)",
    },
    {
        title: "Active Emergencies",
        value: "08",
        subtitle: "Currently being handled",
        icon: Siren,
        accent: "#E4776B",
        iconBg: "rgba(228,119,107,0.12)",
    },
    {
        title: "Available Vehicles",
        value: "24",
        subtitle: "Ready for dispatch",
        icon: Truck,
        accent: "#8BBBB2",
        iconBg: "rgba(139,187,178,0.12)",
    },
    {
        title: "Active Roadblocks",
        value: "0",
        subtitle: "Currently reported",
        icon: AlertTriangle,
        accent: "#D9A441",
        iconBg: "rgba(217,164,65,0.12)",
    },
];

export default function Dashboard({
    selectedRoute,
    roadblocks = [],
}) {
    const activeRoadblocks = roadblocks.filter(
        (item) => item.status === "Active"
    ).length;

    return (
        <main className="relative min-h-screen p-5 sm:p-7 lg:p-8 text-[#E8F0ED] font-['Roboto']">

            <div className="fixed top-28 right-10 w-72 h-72 bg-[#2A835F]/10 rounded-full blur-[110px] pointer-events-none" />
            <div className="fixed bottom-10 left-1/3 w-64 h-64 bg-[#12544F]/15 rounded-full blur-[100px] pointer-events-none" />

            <div className="relative z-10">

                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-8">

                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <span className="w-2 h-2 rounded-full bg-[#8BBBB2] animate-pulse shadow-[0_0_10px_#8BBBB2]" />

                            <span className="text-[10px] tracking-[0.25em] uppercase text-[#8BBBB2] font-semibold">
                                Operations Control Center
                            </span>
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-bold tracking-wide font-['Rajdhani'] text-[#F0F5F2]">
                            Emergency Overview
                        </h1>

                        <p className="text-sm text-[#8BBBB2]/75 mt-2 max-w-xl">
                            Monitor emergency activity, coordinate response
                            vehicles and track road conditions.
                        </p>
                    </div>

                    <div className="glass-panel flex items-center gap-3 px-5 py-3 self-start sm:self-auto">
                        <div className="w-10 h-10 rounded-xl bg-[#2A835F]/20 border border-[#8BBBB2]/15 flex items-center justify-center">
                            <Activity size={19} className="text-[#8BBBB2]" />
                        </div>

                        <div>
                            <p className="text-[10px] uppercase tracking-widest text-[#8BBBB2]/70">
                                System status
                            </p>
                            <p className="text-sm font-semibold text-[#8BBBB2] flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-[#68C99A] rounded-full shadow-[0_0_8px_#68C99A]" />
                                Operational
                            </p>
                        </div>
                    </div>
                </div>

                <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">

                    {stats.map((stat) => {
                        const Icon = stat.icon;

                        const value =
                            stat.title === "Active Roadblocks"
                                ? activeRoadblocks
                                : stat.value;

                        return (
                            <div
                                key={stat.title}
                                className="glass-card group relative overflow-hidden p-5 hover:-translate-y-1"
                            >
                                <div
                                    className="absolute -top-12 -right-12 w-32 h-32 rounded-full blur-3xl opacity-[0.12] pointer-events-none"
                                    style={{ backgroundColor: stat.accent }}
                                />

                                <div className="relative flex items-start justify-between">
                                    <div>
                                        <p className="text-xs font-medium text-[#A5C1BB] tracking-wide">
                                            {stat.title}
                                        </p>

                                        <h2 className="text-4xl font-bold mt-3 font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                                            {value}
                                        </h2>
                                    </div>

                                    <div
                                        className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/5"
                                        style={{ backgroundColor: stat.iconBg }}
                                    >
                                        <Icon
                                            size={22}
                                            style={{ color: stat.accent }}
                                            strokeWidth={1.8}
                                        />
                                    </div>
                                </div>

                                <div className="relative flex items-center justify-between mt-5 pt-3 border-t border-white/[0.07]">
                                    <p className="text-xs text-[#8BBBB2]/70">
                                        {stat.subtitle}
                                    </p>

                                    <ArrowUpRight
                                        size={16}
                                        className="text-[#8BBBB2]/50 group-hover:text-[#8BBBB2] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                                    />
                                </div>

                                <div
                                    className="absolute bottom-0 left-0 h-[2px] w-0 group-hover:w-full transition-all duration-500"
                                    style={{ backgroundColor: stat.accent }}
                                />
                            </div>
                        );
                    })}

                </section>

                <section className="relative mb-8">

                    <div className="absolute -inset-3 rounded-[26px] bg-[#2A835F]/[0.07] blur-2xl pointer-events-none" />

                    <div className="relative glass-panel overflow-hidden rounded-2xl border border-[#8BBBB2]/20 shadow-[0_12px_45px_rgba(0,0,0,0.22)]">

                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-[#8BBBB2]/10 bg-gradient-to-r from-[#2A835F]/10 via-transparent to-[#12544F]/10">

                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-[#68C99A] animate-pulse shadow-[0_0_8px_#68C99A]" />

                                    <h2 className="text-xl font-bold font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                                        Live Operations Map
                                    </h2>
                                </div>

                                <p className="text-xs text-[#8BBBB2]/65 mt-1">
                                    Vehicle positions, response routes and reported roadblocks
                                </p>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="flex items-center gap-2 text-[10px] tracking-widest uppercase border border-[#68C99A]/20 bg-[#68C99A]/10 rounded-lg px-3 py-2 text-[#8BBBB2] w-fit">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#68C99A] animate-pulse" />
                                    Live Map
                                </span>
                            </div>
                        </div>


                        <section className="relative mb-8">

                            <div className="absolute -inset-3 rounded-[26px] bg-[#2A835F]/[0.07] blur-2xl pointer-events-none" />

                            <div className="relative glass-panel overflow-hidden rounded-2xl border border-[#8BBBB2]/20 shadow-[0_12px_45px_rgba(0,0,0,0.22)]">

                                <div className="p-3 sm:p-4 bg-gradient-to-b from-[#071C20]/30 to-transparent">

                                    <div className="relative overflow-hidden rounded-xl border border-[#8BBBB2]/20 shadow-[0_8px_30px_rgba(0,0,0,0.3)]">

                                        <LiveMap
                                            selectedRoute={selectedRoute}
                                            roadblocks={roadblocks}
                                        />

                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-3">
                                        <p className="text-[10px] text-[#8BBBB2]/55 tracking-wide">
                                            Real-time route and road condition monitoring
                                        </p>

                                        <p className="text-[10px] text-[#8BBBB2]/55">
                                            {activeRoadblocks} active roadblocks
                                        </p>
                                    </div>

                                </div>
                            </div>
                        </section>

                    </div>
                </section>

                <section className="glass-panel overflow-hidden">

                    <div className="px-5 py-4 border-b border-white/[0.07]">
                        <div className="flex items-center gap-2">
                            <div className="w-9 h-9 rounded-lg bg-[#E4776B]/10 border border-[#E4776B]/15 flex items-center justify-center">
                                <Siren size={18} className="text-[#E4776B]" />
                            </div>

                            <h2 className="text-xl font-bold font-['Rajdhani'] tracking-wide text-[#F0F5F2]">
                                Recent Emergency Activity
                            </h2>
                        </div>

                        <p className="text-xs text-[#8BBBB2]/65 mt-2">
                            Overview of reported emergency requests
                        </p>
                    </div>

                    <div className="p-4 sm:p-5">
                        <EmergencyTable />
                    </div>
                </section>

            </div>
        </main>
    );
}
