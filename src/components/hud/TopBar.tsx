import React, { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@stores/authStore";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriOpenSettings } from "@lib/tauri";

/**
 * Top bar — AURA HUD title, auth status indicator, settings shortcut.
 * Non-draggable, always visible at top of screen.
 */
export const TopBar: React.FC = () => {
  const { isAuthenticated, userEmail } = useAuthStore();
  const { isPaused } = useLayoutStore();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const timeStr = time.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const dateStr = time.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div
      className="pointer-capture fixed top-0 left-0 right-0 flex items-center justify-between px-4"
      style={{
        height: 44,
        background: "rgba(26, 26, 46, 0.08)",
        backdropFilter: "blur(8px)",
        borderBottom: "1px solid rgba(10, 132, 255, 0.12)",
        zIndex: 20,
      }}
    >
      {/* Left — Date & Time */}
      <div className="flex items-center gap-3">
        <span
          className="font-mono text-sm font-bold neon-text-blue"
          style={{ letterSpacing: "0.05em" }}
        >
          {timeStr}
        </span>
        <span className="text-dim-gray font-mono text-[10px]">{dateStr}</span>
      </div>

      {/* Center — AURA branding */}
      <div className="flex items-center gap-2">
        <div
          className="w-1.5 h-1.5 rounded-full"
          style={{
            background: isAuthenticated ? "#00D4AA" : "#FF6B35",
            boxShadow: `0 0 6px ${isAuthenticated ? "#00D4AA" : "#FF6B35"}`,
            animation: "unread-pulse 2s ease-in-out infinite",
          }}
        />
        <span
          className="font-mono text-[11px] font-bold tracking-[0.25em] neon-text-blue"
        >
          AURA HUD
        </span>
        {isPaused && (
          <span className="font-mono text-[9px] text-warm-orange tracking-widest">
            ⏸ PAUSED
          </span>
        )}
      </div>

      {/* Right — Auth + Settings */}
      <div className="flex items-center gap-3">
        {isAuthenticated && userEmail && (
          <span className="text-dim-gray font-mono text-[9px] truncate max-w-[120px]">
            {userEmail}
          </span>
        )}
        <button
          onClick={() => tauriOpenSettings().catch(console.error)}
          className="text-dim-gray hover:text-ghost-white transition-colors font-mono text-[10px] tracking-wider"
          title="Settings (Ctrl+Shift+A to toggle)"
        >
          ⚙ SETTINGS
        </button>
      </div>
    </div>
  );
};
