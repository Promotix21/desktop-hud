import React, { useState, useEffect } from "react";
import { GoogleAuthSection } from "./GoogleAuthSection";
import { PanelConfig } from "./PanelConfig";
import { ProfileManager } from "./ProfileManager";
import { tauriGetAllSettings, tauriCloseSettings } from "@lib/tauri";
import { useSettingsStore } from "@stores/settingsStore";

type Tab = "google" | "panels" | "profiles";

/**
 * Settings Window — shown in a separate Tauri window (non-transparent).
 * Three tabs: Google Account, Panels & Performance, Display Profiles.
 */
export const SettingsWindow: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("google");
  const { loadFromSettings } = useSettingsStore();

  useEffect(() => {
    tauriGetAllSettings()
      .then((settings) => loadFromSettings(settings as Record<string, string>))
      .catch(console.error);
  }, [loadFromSettings]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "google", label: "Google Account" },
    { id: "panels", label: "Panels & Performance" },
    { id: "profiles", label: "Display Profiles" },
  ];

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "#0D0D1A",
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
        color: "#E8E8ED",
      }}
    >
      {/* Title bar */}
      <div
        className="flex items-center justify-between px-5 py-3"
        style={{
          background: "rgba(10, 132, 255, 0.06)",
          borderBottom: "1px solid rgba(10, 132, 255, 0.12)",
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full"
            style={{ background: "#0A84FF", boxShadow: "0 0 6px #0A84FF" }}
          />
          <span className="font-mono text-[12px] font-bold tracking-[0.2em] text-electric-blue">
            AURA SETTINGS
          </span>
        </div>
        <button
          onClick={() => tauriCloseSettings().catch(console.error)}
          className="text-dim-gray hover:text-ghost-white transition-colors font-mono text-[11px]"
        >
          CLOSE
        </button>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-0"
        style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 font-mono text-[11px] tracking-wider transition-all ${
              activeTab === tab.id
                ? "text-electric-blue border-b-2 border-electric-blue"
                : "text-dim-gray hover:text-ghost-white border-b-2 border-transparent"
            }`}
          >
            {tab.label.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {activeTab === "google" && <GoogleAuthSection />}
        {activeTab === "panels" && <PanelConfig />}
        {activeTab === "profiles" && <ProfileManager />}
      </div>

      {/* Footer */}
      <div
        className="px-5 py-3 font-mono text-[9px] text-dim-gray"
        style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
      >
        AURA v0.1.0 • Hiraya Digital • Ctrl+Shift+A to toggle HUD
      </div>

      <style>{`
        .settings-input {
          width: 100%;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 6px;
          padding: 8px 12px;
          font-family: monospace;
          font-size: 11px;
          color: #E8E8ED;
          outline: none;
          transition: border-color 0.2s;
        }
        .settings-input:focus {
          border-color: rgba(10, 132, 255, 0.5);
        }
        .settings-input::placeholder {
          color: rgba(107, 114, 128, 0.5);
        }
      `}</style>
    </div>
  );
};
