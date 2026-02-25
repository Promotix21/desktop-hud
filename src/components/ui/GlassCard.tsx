import React from "react";

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "blue" | "cyan" | "orange" | "red";
  onClick?: () => void;
  style?: React.CSSProperties;
}

/**
 * Glassmorphism card — the base panel wrapper for all HUD panels.
 * Applies frosted-glass backdrop-blur with neon border variants.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = "",
  variant = "default",
  onClick,
  style,
}) => {
  const variantClass = {
    default: "",
    blue: "glow-border-blue",
    cyan: "glow-border-cyan",
    orange: "glow-border-orange",
    red: "glow-border-red",
  }[variant];

  return (
    <div
      className={`glass-panel pointer-capture ${variantClass} ${className}`}
      onClick={onClick}
      style={style}
    >
      {children}
    </div>
  );
};
