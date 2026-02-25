import React from "react";
import { useLayoutStore } from "@stores/layoutStore";
import { useSettingsStore } from "@stores/settingsStore";
import { tauriSetSetting } from "@lib/tauri";
import { PANEL_IDS, type PanelId } from "@lib/constants";

const PANEL_LABELS: Record<string, string> = {
  gmail: "Gmail Panel",
  calendar: "Calendar Panel",
  "recent-files": "Recent Files Panel",
  projects: "Project Status Panel",
};

/**
 * Panel visibility configuration + app settings.
 */
export const PanelConfig: React.FC = () => {
  const { panels, setPanelVisible, resetToDefaults } = useLayoutStore();
  const {
    weatherApiKey,
    weatherCity,
    threeJsEnabled,
    autostartEnabled,
    setWeatherApiKey,
    setWeatherCity,
    setThreeJsEnabled,
  } = useSettingsStore();

  const handleWeatherApiKey = async (val: string) => {
    setWeatherApiKey(val);
    await tauriSetSetting("weather_api_key", val);
  };

  const handleWeatherCity = async (val: string) => {
    setWeatherCity(val);
    await tauriSetSetting("weather_city", val);
  };

  const handleThreeJs = async (enabled: boolean) => {
    setThreeJsEnabled(enabled);
    await tauriSetSetting("three_js_enabled", enabled.toString());
  };

  const handleAutostart = async (enabled: boolean) => {
    await tauriSetSetting("autostart_enabled", enabled.toString());
    if (enabled) {
      const { enable } = await import("@tauri-apps/plugin-autostart");
      await enable();
    } else {
      const { disable } = await import("@tauri-apps/plugin-autostart");
      await disable();
    }
  };

  return (
    <div className="space-y-5">
      {/* Panel visibility */}
      <div>
        <h3 className="font-mono text-[11px] font-bold text-electric-blue tracking-wider uppercase mb-3">
          Panel Visibility
        </h3>
        <div className="space-y-2">
          {PANEL_IDS.map((id) => (
            <label key={id} className="flex items-center justify-between gap-3 cursor-pointer group">
              <span className="font-mono text-[12px] text-ghost-white/80 group-hover:text-ghost-white transition-colors">
                {PANEL_LABELS[id] ?? id}
              </span>
              <Toggle
                value={panels[id]?.visible ?? true}
                onChange={(v) => setPanelVisible(id, v)}
              />
            </label>
          ))}
        </div>
        <button
          onClick={resetToDefaults}
          className="mt-3 font-mono text-[10px] text-dim-gray hover:text-warm-orange transition-colors"
        >
          Reset panel positions to defaults
        </button>
      </div>

      <Divider />

      {/* Weather settings */}
      <div>
        <h3 className="font-mono text-[11px] font-bold text-electric-blue tracking-wider uppercase mb-3">
          Weather Widget
        </h3>
        <div className="space-y-3">
          <div>
            <label className="block font-mono text-[10px] text-dim-gray mb-1">OPENWEATHERMAP API KEY</label>
            <input
              type="password"
              value={weatherApiKey}
              onChange={(e) => handleWeatherApiKey(e.target.value)}
              placeholder="Get free key at openweathermap.org"
              className="settings-input"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] text-dim-gray mb-1">CITY</label>
            <input
              type="text"
              value={weatherCity}
              onChange={(e) => handleWeatherCity(e.target.value)}
              placeholder="Manila"
              className="settings-input"
            />
          </div>
        </div>
      </div>

      <Divider />

      {/* Performance */}
      <div>
        <h3 className="font-mono text-[11px] font-bold text-electric-blue tracking-wider uppercase mb-3">
          Performance
        </h3>
        <div className="space-y-2">
          <label className="flex items-center justify-between gap-3 cursor-pointer group">
            <div>
              <span className="font-mono text-[12px] text-ghost-white/80 group-hover:text-ghost-white block">
                3D Background (Three.js)
              </span>
              <span className="font-mono text-[9px] text-dim-gray">
                Particles + wireframe geometry. Disable if FPS drops.
              </span>
            </div>
            <Toggle value={threeJsEnabled} onChange={handleThreeJs} />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer group">
            <div>
              <span className="font-mono text-[12px] text-ghost-white/80 group-hover:text-ghost-white block">
                Start on Windows Login
              </span>
              <span className="font-mono text-[9px] text-dim-gray">
                Auto-launch AURA when you sign in
              </span>
            </div>
            <Toggle value={autostartEnabled} onChange={handleAutostart} />
          </label>
        </div>
      </div>
    </div>
  );
};

// ---- Shared UI pieces ----

const Divider: React.FC = () => (
  <div className="border-t border-white/[0.06]" />
);

interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
}

const Toggle: React.FC<ToggleProps> = ({ value, onChange }) => (
  <button
    onClick={() => onChange(!value)}
    className="relative flex-shrink-0 rounded-full transition-all duration-200"
    style={{
      width: 36,
      height: 20,
      background: value ? "rgba(0, 212, 170, 0.4)" : "rgba(255, 255, 255, 0.1)",
      border: value ? "1px solid rgba(0, 212, 170, 0.6)" : "1px solid rgba(255,255,255,0.15)",
    }}
  >
    <span
      className="absolute top-0.5 rounded-full transition-all duration-200"
      style={{
        width: 16,
        height: 16,
        left: value ? 18 : 2,
        background: value ? "#00D4AA" : "#6B7280",
        boxShadow: value ? "0 0 6px rgba(0, 212, 170, 0.7)" : "none",
      }}
    />
  </button>
);
