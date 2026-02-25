import React from "react";
import type { ProjectStatus } from "@stores/projectStore";

interface StatusDotProps {
  status: ProjectStatus;
  showLabel?: boolean;
  size?: "sm" | "md";
}

const STATUS_CONFIG: Record<ProjectStatus, { color: string; label: string; cssClass: string }> = {
  Active: { color: "#00D4AA", label: "Active", cssClass: "status-active" },
  Paused: { color: "#FF6B35", label: "Paused", cssClass: "status-paused" },
  Blocked: { color: "#FF3B30", label: "Blocked", cssClass: "status-blocked" },
  Complete: { color: "#34C759", label: "Complete", cssClass: "status-complete" },
};

/**
 * Status badge with colored dot — for project status indicators.
 */
export const StatusDot: React.FC<StatusDotProps> = ({
  status,
  showLabel = true,
  size = "sm",
}) => {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG["Active"];
  const dotSize = size === "sm" ? 6 : 8;
  const textSize = size === "sm" ? "text-[9px]" : "text-[10px]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono font-semibold ${textSize} letter-spacing-wider ${config.cssClass}`}
    >
      <span
        className="rounded-full flex-shrink-0"
        style={{
          width: dotSize,
          height: dotSize,
          backgroundColor: config.color,
          boxShadow: `0 0 4px ${config.color}`,
        }}
      />
      {showLabel && config.label.toUpperCase()}
    </span>
  );
};
