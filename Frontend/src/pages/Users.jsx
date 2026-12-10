import { useState } from "react";
import {
    Users,
    Search,
    UserPlus,
    ShieldCheck,
    Trash2,
    X,
    ChevronDown,
    UserRound,
} from "lucide-react";

const initialUsers = [
    {
        id: 1,
        name: "Admin User",
        email: "admin@emergency.com",
        role: "Administrator",
        status: "Active",
    },
    {
        id: 2,
        name: "Dispatch Officer",
        email: "dispatch@emergency.com",
        role: "Dispatcher",
        status: "Active",
    },
    {
        id: 3,
        name: "Medical Team",
        email: "medical@emergency.com",
        role: "Medical Staff",
        status: "Active",
    },
    {
        id: 4,
        name: "Control Room",
        email: "control@emergency.com",
        role: "Operator",
        status: "Inactive",
    },
];

export default function UsersPage() {
    const [users, setUsers] = useState(initialUsers);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("All");
    const [showForm, setShowForm] = useState(false);

    const [newUser, setNewUser] = useState({
        name: "",
        email: "",
        role: "Dispatcher",
    });

    const activeCount = users.filter(
        (user) => user.status === "Active"
    ).length;

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase());

        const matchesRole =
            roleFilter === "All" || user.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    const addUser = (e) => {
        e.preventDefault();

        const user = {
            id: Date.now(),
            ...newUser,
            status: "Active",
        };

        setUsers((previous) => [...previous, user]);

        setNewUser({
            name: "",
            email: "",
            role: "Dispatcher",
        });

        setShowForm(false);
    };

    const toggleStatus = (id) => {
        setUsers((previous) =>
            previous.map((user) =>
                user.id === id
                    ? {
                        ...user,
                        status:
                            user.status === "Active"
                                ? "Inactive"
                                : "Active",
                    }
                    : user
            )
        );
    };

    const deleteUser = (id) => {
        setUsers((previous) =>
            previous.filter((user) => user.id !== id)
        );
    };

    const roleStyle = {
        Administrator:
            "text-[#C2A5F5] bg-purple-500/10 border-purple-400/20",
        Dispatcher:
            "text-[#8BBBB2] bg-[#2A835F]/15 border-[#2A835F]/30",
        "Medical Staff":
            "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
        Operator:
            "text-amber-300 bg-amber-500/10 border-amber-500/20",
    };

    const statCards = [
        {
            label: "Total Users",
            value: users.length,
            icon: Users,
            color: "text-[#8BBBB2]",
            bg: "bg-[#2A835F]/15",
        },
        {
            label: "Active Users",
            value: activeCount,
            icon: ShieldCheck,
            color: "text-[#55B88A]",
            bg: "bg-[#2A835F]/15",
        },
        {
            label: "Inactive Users",
            value: users.length - activeCount,
            icon: UserRound,
            color: "text-amber-300",
            bg: "bg-amber-500/10",
        },
    ];

    return (
        <div className="min-h-screen p-4 sm:p-6 space-y-7">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-2">
                        <span className="w-1.5 h-5 rounded-full bg-[#2A835F]" />
                        <p className="text-[#729B91] text-xs font-semibold tracking-[0.18em] uppercase">
                            Administration / Access
                        </p>
                    </div>

                    <h1 className="text-2xl font-bold text-white tracking-tight">
                        User Management
                    </h1>

                    <p className="text-[#8BBBB2] text-sm mt-1">
                        Manage system users, roles and access
                    </p>
                </div>

                <button
                    onClick={() => setShowForm(true)}
                    className="flex items-center justify-center gap-2 bg-[#2A835F] hover:bg-[#35966F] text-white font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors shadow-lg shadow-[#2A835F]/10"
                >
                    <UserPlus size={17} />
                    Add User
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {statCards.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="glass-card p-5"
                        >
                            <div className="flex justify-between items-center">
                                <p className="text-[#8BBBB2] text-sm">
                                    {stat.label}
                                </p>

                                <div className={`w-9 h-9 rounded-lg ${stat.bg} flex items-center justify-center`}>
                                    <Icon size={19} className={stat.color} />
                                </div>
                            </div>

                            <h2 className={`text-3xl font-bold mt-4 ${stat.color}`}>
                                {stat.value}
                            </h2>

                            <p className="text-[#729B91] text-xs mt-1">
                                System account records
                            </p>
                        </div>
                    );
                })}
            </div>

            {showForm && (
                <div className="glass-panel p-5">
                    <div className="flex items-center justify-between mb-5">
                        <div>
                            <h2 className="text-white font-semibold text-lg">
                                Add New User
                            </h2>
                            <p className="text-[#729B91] text-sm mt-1">
                                Enter the details for the new account
                            </p>
                        </div>

                        <button
                            onClick={() => setShowForm(false)}
                            className="text-[#8BBBB2] hover:text-white p-2 rounded-lg hover:bg-[#12544F]/40 transition"
                        >
                            <X size={19} />
                        </button>
                    </div>

                    <form
                        onSubmit={addUser}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    >
                        <input
                            type="text"
                            placeholder="Full name"
                            required
                            value={newUser.name}
                            onChange={(e) =>
                                setNewUser({
                                    ...newUser,
                                    name: e.target.value,
                                })
                            }
                            className="glass-input w-full rounded-lg px-4 py-3 text-white text-sm placeholder:text-[#729B91] outline-none focus:border-[#2A835F]"
                        />

                        <input
                            type="email"
                            placeholder="Email address"
                            required
                            value={newUser.email}
                            onChange={(e) =>
                                setNewUser({
                                    ...newUser,
                                    email: e.target.value,
                                })
                            }
                            className="glass-input w-full rounded-lg px-4 py-3 text-white text-sm placeholder:text-[#729B91] outline-none focus:border-[#2A835F]"
                        />

                        <div className="relative">
                            <select
                                value={newUser.role}
                                onChange={(e) =>
                                    setNewUser({
                                        ...newUser,
                                        role: e.target.value,
                                    })
                                }
                                className="glass-input w-full appearance-none rounded-lg px-4 py-3 pr-10 text-[#A5C1BB] text-sm outline-none focus:border-[#2A835F] cursor-pointer"
                            >
                                <option value="Administrator">Administrator</option>
                                <option value="Dispatcher">Dispatcher</option>
                                <option value="Medical Staff">Medical Staff</option>
                                <option value="Operator">Operator</option>
                            </select>

                            <ChevronDown
                                size={15}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                            />
                        </div>

                        <button
                            type="submit"
                            className="bg-[#2A835F] hover:bg-[#35966F] text-white font-semibold rounded-lg px-4 py-3 text-sm transition-colors"
                        >
                            Create User
                        </button>
                    </form>
                </div>
            )}

            <div className="glass-panel overflow-hidden">
                <div className="p-5 border-b border-[#8BBBB2]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <h2 className="text-white font-semibold text-lg">
                            User Directory
                        </h2>

                        <p className="text-[#729B91] text-sm mt-1">
                            View and manage registered users
                        </p>
                    </div>

                    <span className="text-xs text-[#8BBBB2] bg-[#12544F]/40 border border-[#28635D] rounded-md px-3 py-1.5 w-fit">
                        {filteredUsers.length} users listed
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
                            placeholder="Search by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="glass-input w-full rounded-lg py-2.5 pl-10 pr-4 text-white text-sm placeholder:text-[#729B91] outline-none focus:border-[#2A835F]"
                        />
                    </div>

                    <div className="relative">
                        <select
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            className="glass-input w-full sm:w-52 appearance-none rounded-lg px-4 py-2.5 pr-9 text-[#A5C1BB] text-sm outline-none focus:border-[#2A835F] cursor-pointer"
                        >
                            <option value="All">All Roles</option>
                            <option value="Administrator">Administrator</option>
                            <option value="Dispatcher">Dispatcher</option>
                            <option value="Medical Staff">Medical Staff</option>
                            <option value="Operator">Operator</option>
                        </select>

                        <ChevronDown
                            size={15}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                        />
                    </div>
                </div>

                <div className="px-5 pb-5 space-y-3">
                    {filteredUsers.length > 0 ? (
                        filteredUsers.map((user) => (
                            <div
                                key={user.id}
                                className="glass-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-full bg-[#2A835F]/15 border border-[#2A835F]/25 flex items-center justify-center text-[#8BBBB2] font-bold">
                                        {user.name.charAt(0).toUpperCase()}
                                    </div>

                                    <div className="min-w-0">
                                        <h3 className="text-white font-semibold">
                                            {user.name}
                                        </h3>

                                        <p className="text-[#729B91] text-sm mt-0.5 break-all">
                                            {user.email}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3">
                                    <span
                                        className={`text-xs px-3 py-1.5 rounded-full border ${
                                            roleStyle[user.role] ||
                                            "text-[#A5C1BB] bg-[#12544F]/30 border-[#214B48]"
                                        }`}
                                    >
                                        {user.role}
                                    </span>

                                    <button
                                        onClick={() => toggleStatus(user.id)}
                                        className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                                            user.status === "Active"
                                                ? "bg-[#2A835F]/15 text-[#8BBBB2] border-[#2A835F]/30 hover:bg-[#2A835F]/25"
                                                : "bg-red-500/10 text-red-300 border-red-500/20 hover:bg-red-500/20"
                                        }`}
                                    >
                                        <span className="inline-block w-1.5 h-1.5 rounded-full bg-current mr-2" />
                                        {user.status}
                                    </button>

                                    <button
                                        onClick={() => deleteUser(user.id)}
                                        title="Delete user"
                                        className="p-2 text-[#729B91] hover:text-red-300 hover:bg-red-500/10 rounded-lg transition"
                                    >
                                        <Trash2 size={17} />
                                    </button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="text-center py-12">
                            <Users
                                size={28}
                                className="text-[#729B91] mx-auto mb-3"
                            />

                            <p className="text-white font-medium">
                                No users found
                            </p>

                            <p className="text-[#729B91] text-sm mt-1">
                                Try changing your search or role filter
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}