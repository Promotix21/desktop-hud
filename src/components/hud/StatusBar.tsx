import React from "react";
import { useSystemStore } from "@stores/systemStore";
import { AnimatedCounter } from "@components/ui/AnimatedCounter";
import { formatNetworkSpeed, formatGB } from "@lib/formatters";

/**
 * Bottom status bar — CPU ring, RAM ring, network, disk, weather, clock.
 * Always-visible perimeter strip at the bottom of the screen.
 */
export const StatusBar: React.FC = () => {
  const { metrics, weather, cpuHistory, netUpHistory, netDownHistory } = useSystemStore();

  return (
    <div
      className="pointer-capture fixed bottom-0 left-0 right-0 flex items-center gap-6 px-5"
      style={{
        height: 48,
        background: "rgba(26, 26, 46, 0.10)",
        backdropFilter: "blur(10px)",
        borderTop: "1px solid rgba(10, 132, 255, 0.10)",
        zIndex: 20,
      }}
    >
      {/* CPU */}
      <MetricRing
        label="CPU"
        value={metrics.cpu_percent}
        color={metrics.cpu_percent > 80 ? "#FF3B30" : metrics.cpu_percent > 60 ? "#FF6B35" : "#0A84FF"}
      />

      {/* RAM */}
      <MetricRing
        label="RAM"
        value={metrics.ram_percent}
        color={metrics.ram_percent > 80 ? "#FF3B30" : "#00D4AA"}
        subLabel={`${formatGB(metrics.ram_used_gb)}/${formatGB(metrics.ram_total_gb)}`}
      />

      {/* Disk */}
      <MetricRing
        label="DISK"
        value={metrics.disk_percent}
        color={metrics.disk_percent > 90 ? "#FF3B30" : "#6B7280"}
        subLabel={`${formatGB(metrics.disk_free_gb)} free`}
      />

      {/* Divider */}
      <div className="w-px h-6 bg-white/10" />

      {/* Network */}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-1.5">
          <Sparkline data={netUpHistory} color="#00D4AA" />
          <span className="font-mono text-[9px] text-cyan-green">
            ↑ {formatNetworkSpeed(metrics.net_upload_kbps)}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Sparkline data={netDownHistory} color="#0A84FF" />
          <span className="font-mono text-[9px] text-electric-blue">
            ↓ {formatNetworkSpeed(metrics.net_download_kbps)}
          </span>
        </div>
      </div>

      {/* Divider */}
      <div className="w-px h-6 bg-white/10" />

      {/* Weather */}
      {weather && (
        <div className="flex items-center gap-2">
          <span className="text-[14px]">
            {getWeatherEmoji(weather.condition)}
          </span>
          <div className="flex flex-col">
            <span className="font-mono text-[11px] text-ghost-white font-bold">
              {Math.round(weather.temperature)}°C
            </span>
            <span className="font-mono text-[8px] text-dim-gray">{weather.city}</span>
          </div>
        </div>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Keyboard hint */}
      <span className="font-mono text-[8px] text-dim-gray opacity-50">
        Ctrl+Shift+A to toggle • Ctrl+Shift+L to lock
      </span>
    </div>
  );
};

// ---- Sub-components ----

interface MetricRingProps {
  label: string;
  value: number;
  color: string;
  subLabel?: string;
}

const MetricRing: React.FC<MetricRingProps> = ({ label, value, color, subLabel }) => {
  const R = 14;
  const circumference = 2 * Math.PI * R;
  const dashOffset = circumference - (value / 100) * circumference;

  return (
    <div className="flex items-center gap-2">
      <svg width={36} height={36} viewBox="0 0 36 36">
        {/* Track */}
        <circle
          cx={18} cy={18} r={R}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={2.5}
        />
        {/* Fill */}
        <circle
          cx={18} cy={18} r={R}
          fill="none"
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="metric-ring"
          style={{
            transition: "stroke-dashoffset 0.5s ease, stroke 0.3s ease",
            filter: `drop-shadow(0 0 3px ${color})`,
          }}
        />
        {/* Percentage */}
        <text
          x={18} y={21}
          textAnchor="middle"
          fill={color}
          fontSize={8}
          fontFamily="monospace"
          fontWeight="bold"
        >
          {Math.round(value)}
        </text>
      </svg>
      <div className="flex flex-col">
        <span className="font-mono text-[9px] text-dim-gray tracking-wider">{label}</span>
        {subLabel && (
          <span className="font-mono text-[8px] text-dim-gray opacity-60">{subLabel}</span>
        )}
      </div>
    </div>
  );
};

interface SparklineProps {
  data: number[];
  color: string;
  width?: number;
  height?: number;
}

const Sparkline: React.FC<SparklineProps> = ({ data, color, width = 40, height = 12 }) => {
  if (data.length < 2) return <div style={{ width, height }} />;

  const max = Math.max(...data, 1);
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - (v / max) * height;
    return `${x},${y}`;
  }).join(" ");

  return (
    <svg width={width} height={height}>
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1}
        opacity={0.8}
      />
    </svg>
  );
};

function getWeatherEmoji(condition: string): string {
  const c = condition.toLowerCase();
  if (c.includes("clear") || c.includes("sunny")) return "☀️";
  if (c.includes("cloud")) return "☁️";
  if (c.includes("rain") || c.includes("drizzle")) return "🌧️";
  if (c.includes("storm") || c.includes("thunder")) return "⛈️";
  if (c.includes("snow")) return "❄️";
  if (c.includes("mist") || c.includes("fog")) return "🌫️";
  return "🌡️";
}
