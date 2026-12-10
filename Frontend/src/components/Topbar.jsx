import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
    Search,
    Bell,
    CircleHelp,
    LogOut,
    Menu,
} from "lucide-react";
import { logoutUser } from "../services/api";

const pageTitles = {
    "/": "Dashboard",
    "/emergencies": "Emergency Management",
    "/live-map": "Live Operations Map",
    "/dispatch": "Dispatch Center",
    "/fleet": "Fleet Management",
    "/roadblocks": "Roadblock Management",
    "/users": "User Management",
    "/settings": "System Settings",
};

export default function Topbar({ user, onLogout, onMenuClick }) {
    const navigate = useNavigate();
    const location = useLocation();

    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const currentPage =
        pageTitles[location.pathname] || "EmergencyOS";

    const name = user?.name || "User";
    const role = user?.role || "Requester";
    const initials = name
        .split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

    const handleLogout = async () => {
        setLoggingOut(true);
        setError("");

        try {
            await logoutUser();
            onLogout();
            navigate("/login", { replace: true });
        } catch (err) {
            setError(
                err.message || "Unable to logout. Please try again."
            );
        } finally {
            setLoggingOut(false);
        }
    };

    const handleSearch = (event) => {
        event.preventDefault();

        const query = search.trim().toLowerCase();

        if (!query) return;

        const match = Object.entries(pageTitles).find(
            ([path, title]) =>
                title.toLowerCase().includes(query) ||
                path.toLowerCase().includes(query)
        );

        if (match) {
            navigate(match[0]);
            setSearch("");
        }
    };

    return (
        <header className="min-h-20 border-b border-[#214B48] flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 glass-topbar sticky top-0 z-[900]">

            <div className="flex items-center gap-3 min-w-0">

                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation menu"
                    className="md:hidden p-2 -ml-2 rounded-lg text-[#8BBBB2] hover:bg-[#12544F]/40 hover:text-white transition shrink-0"
                >
                    <Menu size={23} />
                </button>

                <div className="min-w-0">
                    <p className="hidden sm:block text-[10px] tracking-[0.18em] text-[#729B91] font-semibold">
                        EMERGENCYOS / OPERATIONS
                    </p>

                    <h2 className="text-white font-semibold text-lg sm:text-xl truncate">
                        {currentPage}
                    </h2>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">

                <form
                    onSubmit={handleSearch}
                    className="hidden md:flex items-center gap-2 bg-[#092328] border border-[#28635D] rounded-lg px-3 py-2 focus-within:border-[#2A835F] transition-colors"
                >
                    <Search
                        size={16}
                        className="text-[#8BBBB2] shrink-0"
                    />

                    <input
                        value={search}
                        onChange={(event) =>
                            setSearch(event.target.value)
                        }
                        placeholder="Find a page..."
                        aria-label="Search pages"
                        className="bg-transparent outline-none text-sm text-white w-32 lg:w-40 placeholder:text-[#688A83]"
                    />
                </form>

                <button
                    type="button"
                    title="Help"
                    onClick={() =>
                        alert("EmergencyOS Operations Dashboard")
                    }
                    className="hidden sm:flex p-2 rounded-lg text-[#8BBBB2] hover:bg-[#12544F]/40 hover:text-white transition"
                >
                    <CircleHelp size={19} />
                </button>

                <button
                    type="button"
                    title="Notifications"
                    onClick={() => navigate("/emergencies")}
                    className="relative p-2 rounded-lg text-[#8BBBB2] hover:bg-[#12544F]/40 hover:text-white transition"
                >
                    <Bell size={19} />
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#E4776B] rounded-full border border-[#0D2D32]" />
                </button>

                <div className="flex items-center gap-2 sm:gap-3 border-l border-[#28635D] pl-3 sm:pl-5">

                    <div className="w-9 h-9 rounded-full bg-[#2A835F]/25 border border-[#2A835F]/40 text-[#8BBBB2] flex items-center justify-center text-xs font-bold shrink-0">
                        {initials}
                    </div>

                    <div className="hidden sm:block min-w-0 max-w-32">
                        <p className="text-sm text-white font-medium truncate">
                            {name}
                        </p>

                        <p className="text-[10px] text-[#8BBBB2] capitalize mt-0.5">
                            {role}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        disabled={loggingOut}
                        title={loggingOut ? "Logging out..." : "Logout"}
                        className="ml-1 p-2 rounded-lg text-[#8BBBB2] hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50 transition"
                    >
                        <LogOut size={18} />
                    </button>
                </div>
            </div>

            {error && (
                <p className="absolute right-5 top-full mt-2 bg-[#10383A] border border-red-500/30 rounded-lg px-3 py-2 text-xs text-red-400 shadow-lg">
                    {error}
                </p>
            )}
        </header>
    );
}