import { useState } from "react";
import {
    Bell,
    Shield,
    Map,
    Clock,
    Save,
    RotateCcw,
    ChevronDown,
    Check,
} from "lucide-react";

const defaultSettings = {
    emergencyAlerts: true,
    roadblockAlerts: true,
    vehicleAlerts: true,
    soundNotifications: false,
    autoRefresh: true,
    refreshInterval: "30",
    mapView: "Standard",
    showResolvedRoadblocks: false,
};

export default function SettingsPage() {
    const [settings, setSettings] = useState(defaultSettings);
    const [saved, setSaved] = useState(false);

    const updateSetting = (key, value) => {
        setSettings((previous) => ({
            ...previous,
            [key]: value,
        }));
        setSaved(false);
    };

    const saveSettings = () => {
        localStorage.setItem(
            "emergencyOSSettings",
            JSON.stringify(settings)
        );
        setSaved(true);
    };

    const resetSettings = () => {
        setSettings({ ...defaultSettings });
        setSaved(false);
    };

    const toggleOptions = [
        {
            key: "emergencyAlerts",
            title: "Emergency Alerts",
            description:
                "Receive notifications when new emergencies are reported",
        },
        {
            key: "roadblockAlerts",
            title: "Roadblock Alerts",
            description:
                "Get notified when roadblocks are added or updated",
        },
        {
            key: "vehicleAlerts",
            title: "Vehicle Status Alerts",
            description:
                "Receive updates about vehicle availability",
        },
        {
            key: "soundNotifications",
            title: "Sound Notifications",
            description:
                "Enable sound for important system notifications",
        },
        {
            key: "autoRefresh",
            title: "Automatic Refresh",
            description:
                "Automatically refresh dashboard information",
        },
        {
            key: "showResolvedRoadblocks",
            title: "Show Resolved Roadblocks",
            description:
                "Include resolved roadblocks in map views",
        },
    ];

    const Toggle = ({ option }) => (
        <div className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
            <div>
                <h3 className="text-white text-sm font-medium">
                    {option.title}
                </h3>
                <p className="text-[#729B91] text-xs mt-1 leading-relaxed">
                    {option.description}
                </p>
            </div>

            <button
                type="button"
                role="switch"
                aria-label={option.title}
                aria-checked={settings[option.key]}
                onClick={() =>
                    updateSetting(
                        option.key,
                        !settings[option.key]
                    )
                }
                className={`w-11 h-6 rounded-full p-1 transition-colors shrink-0 ${
                    settings[option.key]
                        ? "bg-[#2A835F]"
                        : "bg-[#31504D]"
                }`}
            >
                <span
                    className={`block w-4 h-4 bg-white rounded-full transition-transform ${
                        settings[option.key]
                            ? "translate-x-5"
                            : "translate-x-0"
                    }`}
                />
            </button>
        </div>
    );

    const selectStyle =
        "glass-input w-full appearance-none rounded-lg px-3 py-2.5 pr-10 text-[#A5C1BB] text-sm outline-none focus:border-[#2A835F] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

    return (
        <div className="min-h-screen p-4 sm:p-6 space-y-7">
            <div>
                <div className="flex items-center gap-2 mb-2">
                    <span className="w-1.5 h-5 rounded-full bg-[#2A835F]" />
                    <p className="text-[#729B91] text-xs font-semibold tracking-[0.18em] uppercase">
                        Administration / Configuration
                    </p>
                </div>

                <h1 className="text-2xl font-bold text-white tracking-tight">
                    Settings
                </h1>

                <p className="text-[#8BBBB2] text-sm mt-1">
                    Configure your EmergencyOS preferences
                </p>
            </div>

            <div className="glass-panel overflow-hidden">
                <div className="p-5 border-b border-[#8BBBB2]/10 flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#2A835F]/15 rounded-lg flex items-center justify-center">
                        <Bell className="text-[#8BBBB2]" size={20} />
                    </div>

                    <div>
                        <h2 className="text-white font-semibold">
                            Notifications
                        </h2>
                        <p className="text-[#729B91] text-xs mt-1">
                            Manage system notification preferences
                        </p>
                    </div>
                </div>

                <div className="p-5 divide-y divide-[#8BBBB2]/10">
                    {toggleOptions.slice(0, 4).map((option) => (
                        <Toggle key={option.key} option={option} />
                    ))}
                </div>
            </div>

            <div className="glass-panel overflow-hidden">
                <div className="p-5 border-b border-[#8BBBB2]/10 flex items-center gap-3">
                    <div className="w-10 h-10 bg-purple-500/10 rounded-lg flex items-center justify-center">
                        <Shield className="text-[#C2A5F5]" size={20} />
                    </div>

                    <div>
                        <h2 className="text-white font-semibold">
                            System Preferences
                        </h2>
                        <p className="text-[#729B91] text-xs mt-1">
                            Configure dashboard behaviour
                        </p>
                    </div>
                </div>

                <div className="p-5 space-y-5">
                    {toggleOptions.slice(4).map((option) => (
                        <Toggle key={option.key} option={option} />
                    ))}

                    <div className="border-t border-[#8BBBB2]/10 pt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                            <label className="flex items-center gap-2 text-white text-sm font-medium mb-2">
                                <Clock size={16} className="text-[#8BBBB2]" />
                                Refresh Interval
                            </label>

                            <div className="relative">
                                <select
                                    value={settings.refreshInterval}
                                    onChange={(e) =>
                                        updateSetting(
                                            "refreshInterval",
                                            e.target.value
                                        )
                                    }
                                    disabled={!settings.autoRefresh}
                                    className={selectStyle}
                                >
                                    <option value="15">15 seconds</option>
                                    <option value="30">30 seconds</option>
                                    <option value="60">60 seconds</option>
                                    <option value="120">2 minutes</option>
                                </select>

                                <ChevronDown
                                    size={15}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                                />
                            </div>

                            <p className="text-[#729B91] text-xs mt-2">
                                How frequently dashboard data refreshes
                            </p>
                        </div>

                        <div>
                            <label className="flex items-center gap-2 text-white text-sm font-medium mb-2">
                                <Map size={16} className="text-[#8BBBB2]" />
                                Map Display
                            </label>

                            <div className="relative">
                                <select
                                    value={settings.mapView}
                                    onChange={(e) =>
                                        updateSetting(
                                            "mapView",
                                            e.target.value
                                        )
                                    }
                                    className={selectStyle}
                                >
                                    <option value="Standard">Standard</option>
                                    <option value="Satellite">Satellite</option>
                                    <option value="Dark">Dark</option>
                                </select>

                                <ChevronDown
                                    size={15}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#729B91] pointer-events-none"
                                />
                            </div>

                            <p className="text-[#729B91] text-xs mt-2">
                                Preferred map appearance
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-3">
                <button
                    onClick={resetSettings}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-[#28635D] text-[#A5C1BB] hover:bg-[#12544F]/40 hover:text-white text-sm transition-colors"
                >
                    <RotateCcw size={16} />
                    Reset Defaults
                </button>

                <button
                    onClick={saveSettings}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2A835F] hover:bg-[#35966F] text-white font-semibold text-sm transition-colors"
                >
                    <Save size={16} />
                    Save Settings
                </button>
            </div>

            {saved && (
                <div className="flex items-center justify-end gap-2 text-[#8BBBB2] text-sm">
                    <Check size={16} className="text-[#55B88A]" />
                    Settings saved successfully
                </div>
            )}

            <div className="border-t border-[#214B48] pt-5 text-center text-[#729B91] text-xs">
                EmergencyOS · Version 1.0 · System Configuration
            </div>
        </div>
    );
}