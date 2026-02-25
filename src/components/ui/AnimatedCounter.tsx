import React, { useEffect, useRef, useState } from "react";
import { animateNumber } from "@lib/animations";

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
  className?: string;
  duration?: number;
}

/**
 * Animated number counter — GSAP-powered smooth number transitions.
 * Used for countdown timers, metric values, etc.
 */
export const AnimatedCounter: React.FC<AnimatedCounterProps> = ({
  value,
  suffix = "",
  prefix = "",
  className = "",
  duration = 0.4,
}) => {
  const [displayValue, setDisplayValue] = useState(value);
  const prevValue = useRef(value);

  useEffect(() => {
    if (value !== prevValue.current) {
      animateNumber(setDisplayValue, prevValue.current, value, duration);
    }
    prevValue.current = value;
  }, [value, duration]);

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {prefix}{Math.round(displayValue)}{suffix}
    </span>
  );
};
