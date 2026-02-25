import React, { useEffect, useRef } from "react";
import { TopBar } from "./TopBar";
import { StatusBar } from "./StatusBar";
import { GmailPanel } from "@components/panels/GmailPanel";
import { CalendarPanel } from "@components/panels/CalendarPanel";
import { RecentFilesPanel } from "@components/panels/RecentFilesPanel";
import { ProjectStatusPanel } from "@components/panels/ProjectStatusPanel";
import { tauriSetIgnoreCursorEvents, onRefreshAll, onTogglePause } from "@lib/tauri";
import { useLayoutStore } from "@stores/layoutStore";
import { staggerHUDPanels } from "@lib/animations";

/**
 * HUDShell — Full-screen container for all HUD panels.
 * Background is click-through; only panels capture mouse events.
 * Manages global cursor event state for Tauri window.
 */
export const HUDShell: React.FC = () => {
  const { togglePause } = useLayoutStore();
  const shellRef = useRef<HTMLDivElement>(null);

  // On mount: set window to click-through by default
  useEffect(() => {
    tauriSetIgnoreCursorEvents(true).catch(console.error);

    // Listen for tray menu events
    const unsubRefresh = onRefreshAll(() => {
      window.dispatchEvent(new CustomEvent("aura:force-refresh"));
    });

    const unsubPause = onTogglePause(() => {
      togglePause();
    });

    // Keyboard shortcuts — frontend handles these too as fallback
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey) {
        switch (e.code) {
          case "KeyL":
            useLayoutStore.getState().setLocked(!useLayoutStore.getState().isLocked);
            break;
          case "KeyP":
            // Cycle profile — handled by Settings
            window.dispatchEvent(new CustomEvent("aura:cycle-profile"));
            break;
          case "KeyR":
            window.dispatchEvent(new CustomEvent("aura:force-refresh"));
            break;
        }
      }
      if (e.key === "Escape") {
        tauriSetIgnoreCursorEvents(true).catch(console.error);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      unsubRefresh.then((u) => u());
      unsubPause.then((u) => u());
    };
  }, [togglePause]);

  // Stagger panels on initial render
  useEffect(() => {
    const panels = shellRef.current?.querySelectorAll<HTMLElement>(".glass-panel");
    if (panels && panels.length > 0) {
      staggerHUDPanels(Array.from(panels));
    }
  }, []);

  return (
    <div
      ref={shellRef}
      className="click-through hud-no-select"
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 1,
        overflow: "hidden",
      }}
    >
      {/* Top bar */}
      <TopBar />

      {/* Left column panels — Gmail (top-left) + Recent Files (bottom-left) */}
      <GmailPanel />
      <RecentFilesPanel />

      {/* Right column panels — Calendar (top-right) + Projects (bottom-right) */}
      <CalendarPanel />
      <ProjectStatusPanel />

      {/* Bottom status bar */}
      <StatusBar />
    </div>
  );
};
