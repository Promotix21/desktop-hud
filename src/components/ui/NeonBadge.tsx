import React, { useEffect, useRef, useState } from "react";
import { animateNumber } from "@lib/animations";

interface NeonBadgeProps {
  count: number;
  color?: "blue" | "cyan" | "orange" | "red";
  animate?: boolean;
}

/**
 * Animated neon badge — for unread email count, notification indicators.
 * Animates the number change with GSAP flip effect.
 */
export const NeonBadge: React.FC<NeonBadgeProps> = ({
  count,
  color = "blue",
  animate = true,
}) => {
  const [displayCount, setDisplayCount] = useState(count);
  const prevCount = useRef(count);

  useEffect(() => {
    if (count !== prevCount.current && animate) {
      animateNumber(setDisplayCount, prevCount.current, count, 0.4);
    } else {
      setDisplayCount(count);
    }
    prevCount.current = count;
  }, [count, animate]);

  if (displayCount === 0) return null;

  const colorStyles: Record<string, React.CSSProperties> = {
    blue: {
      background: "rgba(10, 132, 255, 0.15)",
      color: "#0A84FF",
      border: "1px solid rgba(10, 132, 255, 0.4)",
      boxShadow: "0 0 6px rgba(10, 132, 255, 0.4)",
    },
    cyan: {
      background: "rgba(0, 212, 170, 0.15)",
      color: "#00D4AA",
      border: "1px solid rgba(0, 212, 170, 0.4)",
      boxShadow: "0 0 6px rgba(0, 212, 170, 0.4)",
    },
    orange: {
      background: "rgba(255, 107, 53, 0.15)",
      color: "#FF6B35",
      border: "1px solid rgba(255, 107, 53, 0.4)",
      boxShadow: "0 0 6px rgba(255, 107, 53, 0.4)",
    },
    red: {
      background: "rgba(255, 59, 48, 0.15)",
      color: "#FF3B30",
      border: "1px solid rgba(255, 59, 48, 0.4)",
      boxShadow: "0 0 6px rgba(255, 59, 48, 0.4)",
    },
  };

  return (
    <span
      className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
      style={colorStyles[color]}
    >
      {displayCount > 99 ? "99+" : displayCount}
    </span>
  );
};
