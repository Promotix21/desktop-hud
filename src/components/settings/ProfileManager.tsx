import React, { useEffect, useState } from "react";
import { useSettingsStore } from "@stores/settingsStore";
import { tauriGetDisplayProfiles, tauriSetActiveDisplayProfile, tauriSetSetting } from "@lib/tauri";
import type { DisplayProfile } from "@lib/tauri";
import { VIRTUAL_DESKTOP_MODES, type VirtualDesktopMode } from "@lib/constants";

/**
 * Display Profile Manager — named configurations + virtual desktop mode.
 */
export const ProfileManager: React.FC = () => {
  const { virtualDesktopMode, setVirtualDesktopMode } = useSettingsStore();
  const [profiles, setProfiles] = useState<DisplayProfile[]>([]);
  const [activeProfile, setActiveProfile] = useState("default");

  useEffect(() => {
    tauriGetDisplayProfiles()
      .then((p) => {
        setProfiles(p);
        const active = p.find((x) => x.is_active);
        if (active) setActiveProfile(active.name);
      })
      .catch(console.error);
  }, []);

  const handleProfileChange = async (name: string) => {
    setActiveProfile(name);
    await tauriSetActiveDisplayProfile(name);
  };

  const handleDesktopMode = async (mode: VirtualDesktopMode) => {
    setVirtualDesktopMode(mode);
    await tauriSetSetting("virtual_desktop_mode", mode);
  };

  const profileDescriptions: Record<string, string> = {
    "default": "All panels visible, standard layout",
    "Office Setup": "Dual monitor layout with all panels",
    "Laptop Only": "Compact layout for single screen",
    "Focus Mode": "Only clock + next event, minimal HUD",
    "Presentation Mode": "HUD hidden on main display",
  };

  return (
    <div className="space-y-5">
      {/* Display Profiles */}
      <div>
        <h3 className="font-mono text-[11px] font-bold text-electric-blue tracking-wider uppercase mb-3">
          Display Profiles
        </h3>
        <p className="font-mono text-[9px] text-dim-gray mb-3 leading-relaxed">
          Switch between named panel configurations. Use Ctrl+Shift+P to cycle through profiles.
        </p>
        <div className="space-y-2">
          {profiles.map((p) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-3 p-2.5 rounded cursor-pointer transition-all hover:bg-white/[0.04]"
              style={
                activeProfile === p.name
                  ? {
                      background: "rgba(10, 132, 255, 0.08)",
                      border: "1px solid rgba(10, 132, 255, 0.25)",
                    }
                  : { border: "1px solid transparent" }
              }
              onClick={() => handleProfileChange(p.name)}
            >
              <div>
                <span
                  className={`font-sans text-[12px] ${
                    activeProfile === p.name ? "text-electric-blue font-medium" : "text-ghost-white/80"
                  }`}
                >
                  {p.name}
                </span>
                <p className="font-mono text-[9px] text-dim-gray mt-0.5">
                  {profileDescriptions[p.name] ?? "Custom profile"}
                </p>
              </div>
              {activeProfile === p.name && (
                <span
                  className="font-mono text-[9px] text-electric-blue"
                  style={{ textShadow: "0 0 6px #0A84FF" }}
                >
                  ACTIVE
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/[0.06]" />

      {/* Virtual Desktop Mode */}
      <div>
        <h3 className="font-mono text-[11px] font-bold text-electric-blue tracking-wider uppercase mb-2">
          Virtual Desktop Behavior
        </h3>
        <p className="font-mono text-[9px] text-dim-gray mb-3 leading-relaxed">
          Control how AURA appears across Windows 11 virtual desktops.
        </p>
        <div className="space-y-2">
          {VIRTUAL_DESKTOP_MODES.map((mode) => (
            <div
              key={mode}
              className="flex items-start gap-3 p-2.5 rounded cursor-pointer transition-all hover:bg-white/[0.04]"
              style={
                virtualDesktopMode === mode
                  ? {
                      background: "rgba(0, 212, 170, 0.06)",
                      border: "1px solid rgba(0, 212, 170, 0.2)",
                    }
                  : { border: "1px solid transparent" }
              }
              onClick={() => handleDesktopMode(mode)}
            >
              <div
                className="w-3.5 h-3.5 rounded-full border flex-shrink-0 mt-0.5 transition-all"
                style={
                  virtualDesktopMode === mode
                    ? {
                        background: "#00D4AA",
                        border: "2px solid #00D4AA",
                        boxShadow: "0 0 6px rgba(0, 212, 170, 0.7)",
                      }
                    : { border: "2px solid rgba(255,255,255,0.2)" }
                }
              />
              <div>
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    virtualDesktopMode === mode ? "text-cyan-green" : "text-ghost-white/70"
                  }`}
                >
                  {mode === "All" ? "All Desktops" : mode === "Current" ? "Current Only" : "Smart Mode"}
                </span>
                <p className="font-mono text-[9px] text-dim-gray mt-0.5">
                  {mode === "All" && "HUD appears on every virtual desktop (recommended)"}
                  {mode === "Current" && "HUD pinned to one desktop, hidden when switching"}
                  {mode === "Smart" && "Per-desktop panel profiles — Dev: Files+Projects, Comms: Gmail+Calendar"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
