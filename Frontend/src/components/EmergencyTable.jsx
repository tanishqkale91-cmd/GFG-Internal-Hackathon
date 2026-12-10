import { ArrowUpRight } from "lucide-react";

const emergencies = [
    {
        id: "EM-1024",
        type: "Medical",
        location: "Dharampeth, Nagpur",
        priority: "Critical",
        vehicle: "AMB-04",
        status: "Pending",
    },
    {
        id: "EM-1023",
        type: "Fire",
        location: "Sitabuldi, Nagpur",
        priority: "High",
        vehicle: "FIRE-02",
        status: "Assigned",
    },
    {
        id: "EM-1022",
        type: "Medical",
        location: "Civil Lines, Nagpur",
        priority: "Medium",
        vehicle: "AMB-01",
        status: "Completed",
    },
    {
        id: "EM-1021",
        type: "Accident",
        location: "Manish Nagar, Nagpur",
        priority: "Critical",
        vehicle: "AMB-06",
        status: "Assigned",
    },
];

const priorityStyles = {
    Critical: "bg-red-500/10 text-red-400 border-red-400/15",
    High: "bg-orange-500/10 text-orange-400 border-orange-400/15",
    Medium: "bg-amber-500/10 text-amber-400 border-amber-400/15",
};

const statusStyles = {
    Pending: "bg-amber-500/10 text-amber-400 border-amber-400/15",
    Assigned: "bg-[#8BBBB2]/10 text-[#8BBBB2] border-[#8BBBB2]/15",
    Completed: "bg-emerald-500/10 text-emerald-400 border-emerald-400/15",
};

export default function EmergencyTable() {
    return (
        <div className="glass-card overflow-hidden">
            <div className="p-5 flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-[#F0F5F2] font-semibold text-lg font-['Rajdhani'] tracking-wide">
                        Active Emergency Requests
                    </h2>
                    <p className="text-[#8BBBB2]/60 text-sm mt-1">
                        Latest emergency reports
                    </p>
                </div>

                <button className="text-[#8BBBB2] text-sm flex items-center gap-1 hover:text-[#B5D8CE] transition-colors whitespace-nowrap">
                    View all
                    <ArrowUpRight size={16} />
                </button>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-[#092328]/45 text-[#8BBBB2]/65 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="px-5 py-4 font-semibold whitespace-nowrap">Request ID</th>
                            <th className="px-5 py-4 font-semibold whitespace-nowrap">Type / Location</th>
                            <th className="px-5 py-4 font-semibold whitespace-nowrap">Priority</th>
                            <th className="px-5 py-4 font-semibold whitespace-nowrap">Vehicle</th>
                            <th className="px-5 py-4 font-semibold whitespace-nowrap">Status</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-[#8BBBB2]/[0.08]">
                        {emergencies.map((emergency) => (
                            <tr
                                key={emergency.id}
                                className="hover:bg-[#2A835F]/[0.08] transition-colors duration-200"
                            >
                                <td className="px-5 py-4 text-[#8BBBB2] text-sm font-medium whitespace-nowrap">
                                    {emergency.id}
                                </td>

                                <td className="px-5 py-4">
                                    <p className="text-[#E8F0ED] text-sm font-medium">
                                        {emergency.type}
                                    </p>
                                    <p className="text-[#8BBBB2]/55 text-xs mt-1 whitespace-nowrap">
                                        {emergency.location}
                                    </p>
                                </td>

                                <td className="px-5 py-4">
                                    <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium border ${priorityStyles[emergency.priority]}`}>
                                        {emergency.priority}
                                    </span>
                                </td>

                                <td className="px-5 py-4 text-[#C0D2CC] text-sm whitespace-nowrap">
                                    {emergency.vehicle}
                                </td>

                                <td className="px-5 py-4">
                                    <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium border ${statusStyles[emergency.status]}`}>
                                        {emergency.status}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}