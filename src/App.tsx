import React, { useEffect } from "react";
import { HUDShell } from "@components/hud/HUDShell";
import { AuraScene } from "@components/three/AuraScene";
import { useAuthStore } from "@stores/authStore";
import { useLayoutStore } from "@stores/layoutStore";
import { useSettingsStore } from "@stores/settingsStore";
import {
  tauriGetAuthStatus,
  tauriGetAllPanelLayouts,
  tauriGetAllSettings,
  tauriPinToAllDesktops,
} from "@lib/tauri";
import "@styles/globals.css";
import "@styles/hud-theme.css";

/**
 * App root — initializes all stores from persisted state,
 * then renders the HUD shell + Three.js background.
 */
export const App: React.FC = () => {
  const { setAuthStatus } = useAuthStore();
  const { loadLayouts } = useLayoutStore();
  const { loadFromSettings } = useSettingsStore();

  useEffect(() => {
    const init = async () => {
      // Load auth status
      try {
        const authStatus = await tauriGetAuthStatus();
        setAuthStatus(authStatus);
      } catch (e) {
        console.error("Auth init failed:", e);
      }

      // Load panel layouts from SQLite
      try {
        const rawLayouts = await tauriGetAllPanelLayouts();
        const layouts = rawLayouts.map((l) => ({
          id: l.panel_id,
          x: l.x,
          y: l.y,
          width: l.width,
          height: l.height,
          visible: l.is_visible,
          collapsed: l.is_collapsed,
        }));
        if (layouts.length > 0) {
          loadLayouts(layouts);
        }
      } catch (e) {
        console.error("Layout load failed:", e);
      }

      // Load app settings
      try {
        const settings = await tauriGetAllSettings();
        loadFromSettings(settings as Record<string, string>);
      } catch (e) {
        console.error("Settings load failed:", e);
      }

      // Pin to all virtual desktops if mode is "All"
      const desktopMode = useSettingsStore.getState().virtualDesktopMode;
      if (desktopMode === "All") {
        tauriPinToAllDesktops().catch(console.error);
      }
    };

    init();
  }, [setAuthStatus, loadLayouts, loadFromSettings]);

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        position: "relative",
        background: "transparent",
        overflow: "hidden",
      }}
    >
      {/* Three.js ambient background — z-index: 0 */}
      <AuraScene />

      {/* HUD overlay — z-index: 1+ */}
      <HUDShell />
    </div>
  );
};
