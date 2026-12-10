import {
  LayoutDashboard,
  Siren,
  Map,
  Radio,
  Truck,
  AlertTriangle,
  Users,
  Settings,
  Activity,
  X,
} from "lucide-react";

import { NavLink } from "react-router-dom";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { name: "Dashboard", icon: LayoutDashboard, path: "/" },
      { name: "Emergencies", icon: Siren, path: "/emergencies" },
      { name: "Live Map", icon: Map, path: "/live-map" },
      { name: "Dispatch Center", icon: Radio, path: "/dispatch" },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Fleet Management", icon: Truck, path: "/fleet" },
      { name: "Roadblocks", icon: AlertTriangle, path: "/roadblocks" },
      { name: "User Management", icon: Users, path: "/users" },
    ],
  },
];

export default function Sidebar({ isOpen = false, onClose }) {
  const navClass = ({ isActive }) =>
    `w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition-all duration-200 ${
      isActive
        ? "bg-[#2A835F]/20 text-[#8BBBB2] border border-[#2A835F]/30"
        : "text-[#A5C1BB] hover:bg-[#12544F]/30 hover:text-white border border-transparent"
    }`;

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
        />
      )}

      <aside
        className={`
          fixed md:sticky top-0 left-0 z-50
          w-72 md:w-64 h-screen
          glass-sidebar
          flex flex-col shrink-0
          transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        <div className="px-6 py-7 border-b border-[#214B48]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-[#2A835F]/20 p-2 rounded-xl border border-[#2A835F]/30">
                <Activity className="text-[#8BBBB2]" size={25} />
              </div>

              <div>
                <h1 className="text-white text-lg font-bold tracking-wide">
                  EmergencyOS
                </h1>
                <p className="text-[#8BBBB2]/70 text-xs tracking-wider">
                  RESPONSE COMMAND
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="md:hidden text-[#8BBBB2] hover:text-white p-2"
              aria-label="Close navigation"
            >
              <X size={21} />
            </button>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-8 overflow-y-auto">
          {navigation.map((section) => (
            <div key={section.title}>
              <p className="text-[#729B91] text-xs font-semibold tracking-widest px-3 mb-3">
                {section.title}
              </p>

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      end={item.path === "/"}
                      onClick={onClose}
                      className={navClass}
                    >
                      <Icon size={19} />
                      <span>{item.name}</span>
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-[#214B48]">
          <NavLink
            to="/settings"
            onClick={onClose}
            className={navClass}
          >
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <p className="text-[#729B91] text-xs px-3 mt-4">
            EmergencyOS v1.0
          </p>
        </div>
      </aside>
    </>
  );
}