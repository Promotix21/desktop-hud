import { create } from "zustand";
import { REFRESH_INTERVALS, type VirtualDesktopMode } from "@lib/constants";

interface SettingsStore {
  // Google API
  googleClientIdSet: boolean;
  googleClientSecretSet: boolean;
  // Weather
  weatherApiKey: string;
  weatherCity: string;
  // Virtual desktop
  virtualDesktopMode: VirtualDesktopMode;
  // Display
  hudOpacity: number;
  threeJsEnabled: boolean;
  particleCount: number;
  // Refresh intervals (ms)
  gmailRefreshMs: number;
  calendarRefreshMs: number;
  filesRefreshMs: number;
  // File watching
  watchPaths: string[];
  // System
  autostartEnabled: boolean;
  // Actions
  loadFromSettings: (settings: Record<string, string>) => void;
  setWeatherApiKey: (key: string) => void;
  setWeatherCity: (city: string) => void;
  setVirtualDesktopMode: (mode: VirtualDesktopMode) => void;
  setHudOpacity: (opacity: number) => void;
  setThreeJsEnabled: (enabled: boolean) => void;
  setWatchPaths: (paths: string[]) => void;
}

export const useSettingsStore = create<SettingsStore>((set) => ({
  googleClientIdSet: false,
  googleClientSecretSet: false,
  weatherApiKey: "",
  weatherCity: "Manila",
  virtualDesktopMode: "All",
  hudOpacity: 1.0,
  threeJsEnabled: true,
  particleCount: 300,
  gmailRefreshMs: REFRESH_INTERVALS.GMAIL,
  calendarRefreshMs: REFRESH_INTERVALS.CALENDAR,
  filesRefreshMs: REFRESH_INTERVALS.RECENT_FILES,
  watchPaths: [],
  autostartEnabled: false,

  loadFromSettings: (settings) =>
    set({
      googleClientIdSet: !!settings["google_client_id"],
      googleClientSecretSet: settings["google_client_secret"] === "true",
      weatherApiKey: settings["weather_api_key"] ?? "",
      weatherCity: settings["weather_city"] ?? "Manila",
      virtualDesktopMode: (settings["virtual_desktop_mode"] as VirtualDesktopMode) ?? "All",
      hudOpacity: parseFloat(settings["hud_opacity"] ?? "1.0"),
      threeJsEnabled: settings["three_js_enabled"] !== "false",
      particleCount: parseInt(settings["particle_count"] ?? "300", 10),
      watchPaths: JSON.parse(settings["watch_paths"] ?? "[]"),
      autostartEnabled: settings["autostart_enabled"] === "true",
    }),

  setWeatherApiKey: (key) => set({ weatherApiKey: key }),
  setWeatherCity: (city) => set({ weatherCity: city }),
  setVirtualDesktopMode: (mode) => set({ virtualDesktopMode: mode }),
  setHudOpacity: (opacity) => set({ hudOpacity: opacity }),
  setThreeJsEnabled: (enabled) => set({ threeJsEnabled: enabled }),
  setWatchPaths: (paths) => set({ watchPaths: paths }),
}));
