import React, { useRef, useState, useCallback, useEffect } from "react";
import { useLayoutStore } from "@stores/layoutStore";
import { tauriSavePanelLayout, tauriSetIgnoreCursorEvents } from "@lib/tauri";
import { panelExpand, panelCollapse } from "@lib/animations";

interface HUDPanelProps {
  id: string;
  title: string;
  titleColor?: string;
  badge?: React.ReactNode;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
  defaultWidth?: number;
  defaultHeight?: number;
  className?: string;
}

/**
 * Draggable, collapsible HUD panel wrapper.
 * Persists position/state to SQLite via Tauri IPC.
 * Manages click-through toggle on hover.
 */
export const HUDPanel: React.FC<HUDPanelProps> = ({
  id,
  title,
  titleColor = "#0A84FF",
  badge,
  headerRight,
  children,
  defaultWidth = 340,
  defaultHeight = 440,
  className = "",
}) => {
  const { panels, isLocked, setPanelPosition, setPanelCollapsed } = useLayoutStore();
  const panel = panels[id];
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const x = panel?.x ?? 0;
  const y = panel?.y ?? 0;
  const visible = panel?.visible ?? true;
  const collapsed = panel?.collapsed ?? false;
  const width = panel?.width ?? defaultWidth;
  const height = panel?.height ?? defaultHeight;

  // Collapse/expand animation
  useEffect(() => {
    if (!contentRef.current) return;
    if (collapsed) {
      panelCollapse(panelRef.current);
    } else {
      panelExpand(panelRef.current, height);
    }
  }, [collapsed, height]);

  const handleMouseEnter = useCallback(() => {
    tauriSetIgnoreCursorEvents(false).catch(() => {});
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!isDragging) {
      tauriSetIgnoreCursorEvents(true).catch(() => {});
    }
  }, [isDragging]);

  const handleDragStart = useCallback(
    (e: React.MouseEvent) => {
      if (isLocked) return;
      e.preventDefault();
      dragRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: x,
        origY: y,
      };
      setIsDragging(true);

      const handleMouseMove = (e: MouseEvent) => {
        if (!dragRef.current) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setPanelPosition(id, dragRef.current.origX + dx, dragRef.current.origY + dy);
      };

      const handleMouseUp = () => {
        setIsDragging(false);
        dragRef.current = null;
        // Persist position to SQLite
        const currentPanel = useLayoutStore.getState().panels[id];
        if (currentPanel) {
          tauriSavePanelLayout(currentPanel).catch(console.error);
        }
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
      };

      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    },
    [id, x, y, isLocked, setPanelPosition]
  );

  const handleToggleCollapse = useCallback(() => {
    const newCollapsed = !collapsed;
    setPanelCollapsed(id, newCollapsed);
    const currentPanel = useLayoutStore.getState().panels[id];
    if (currentPanel) {
      tauriSavePanelLayout({ ...currentPanel, collapsed: newCollapsed }).catch(console.error);
    }
  }, [id, collapsed, setPanelCollapsed]);

  if (!visible) return null;

  return (
    <div
      ref={panelRef}
      className={`glass-panel pointer-capture select-none overflow-hidden ${isDragging ? "opacity-90" : ""} ${className}`}
      style={{
        position: "fixed",
        left: x < 0 ? `calc(100vw + ${x}px - ${width}px)` : x,
        top: y < 0 ? `calc(100vh + ${y}px - ${height}px)` : y,
        width,
        height: collapsed ? 36 : height,
        zIndex: 10,
        transition: isDragging ? "none" : "height 0.35s cubic-bezier(0.4, 0, 0.2, 1)",
        cursor: isDragging ? "grabbing" : "default",
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Panel Header — drag handle */}
      <div
        className={`panel-header ${!isLocked ? "draggable-handle" : ""}`}
        onMouseDown={handleDragStart}
        style={{ cursor: isLocked ? "default" : "grab" }}
      >
        <div className="flex items-center gap-2">
          <span
            className="panel-header-title"
            style={{ color: titleColor, textShadow: `0 0 6px ${titleColor}66` }}
          >
            {title}
          </span>
          {badge}
        </div>
        <div className="flex items-center gap-2">
          {headerRight}
          <button
            onClick={handleToggleCollapse}
            className="opacity-40 hover:opacity-100 transition-opacity text-ghost-white"
            style={{ fontSize: 10, lineHeight: 1, padding: "2px 4px" }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {collapsed ? "▲" : "▼"}
          </button>
        </div>
      </div>

      {/* Panel Content */}
      {!collapsed && (
        <div
          ref={contentRef}
          style={{ height: height - 36, overflow: "hidden auto" }}
          className="hud-scroll"
        >
          {children}
        </div>
      )}
    </div>
  );
};
