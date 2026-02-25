// ============================================
// AURA Formatters
// ============================================

/**
 * Format a date as a relative human-readable string
 * e.g. "2 min ago", "3 hours ago", "Yesterday", "Feb 24"
 */
export function formatRelativeTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/**
 * Format bytes into human-readable size
 */
export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

/**
 * Format network speed in KB/s or MB/s
 */
export function formatNetworkSpeed(kbps: number): string {
  if (kbps < 1024) return `${kbps.toFixed(0)} KB/s`;
  return `${(kbps / 1024).toFixed(1)} MB/s`;
}

/**
 * Truncate a file path for display
 * e.g. "D:/Projects/synergy.../src/main.ts"
 */
export function truncatePath(path: string, maxLength = 40): string {
  if (path.length <= maxLength) return path;
  const parts = path.replace(/\\/g, "/").split("/");
  if (parts.length <= 2) return `...${path.slice(-maxLength)}`;

  const fileName = parts[parts.length - 1];
  const drive = parts[0];

  if (fileName.length + drive.length + 6 >= maxLength) {
    return `.../${fileName}`;
  }

  return `${drive}/.../${fileName}`;
}

/**
 * Format a countdown in minutes to a human-readable string
 * e.g. "in 23 min", "in 2h 15m", "Now"
 */
export function formatCountdown(minutes: number | null): string {
  if (minutes === null) return "";
  if (minutes <= 0) return "Now";
  if (minutes < 60) return `in ${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (m === 0) return `in ${h}h`;
  return `in ${h}h ${m}m`;
}

/**
 * Format a time range for calendar events
 * e.g. "9:00 – 10:00 AM"
 */
export function formatEventTime(startStr: string, endStr: string): string {
  const start = new Date(startStr);
  const end = new Date(endStr);

  const formatTime = (d: Date) =>
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  // If same AM/PM, simplify
  const startAMPM = start.getHours() >= 12 ? "PM" : "AM";
  const endAMPM = end.getHours() >= 12 ? "PM" : "AM";

  if (startAMPM === endAMPM) {
    const startHM = start.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    });
    return `${startHM} – ${formatTime(end)}`;
  }

  return `${formatTime(start)} – ${formatTime(end)}`;
}

/**
 * Format event duration
 * e.g. "30 min", "1h 30m", "All day"
 */
export function formatDuration(startStr: string, endStr: string, isAllDay: boolean): string {
  if (isAllDay) return "All day";
  const start = new Date(startStr);
  const end = new Date(endStr);
  const diffMins = Math.round((end.getTime() - start.getTime()) / 60000);
  if (diffMins < 60) return `${diffMins} min`;
  const h = Math.floor(diffMins / 60);
  const m = diffMins % 60;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Format day header for calendar
 * e.g. "Today", "Tomorrow", "Mon Feb 25"
 */
export function formatDayHeader(dateStr: string): string {
  const date = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (isSameDay(date, today)) return "Today";
  if (isSameDay(date, tomorrow)) return "Tomorrow";

  return date.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

/**
 * Get initials from a name for avatar generation
 */
export function getInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Format GB value
 */
export function formatGB(gb: number): string {
  if (gb < 1) return `${(gb * 1024).toFixed(0)} MB`;
  return `${gb.toFixed(1)} GB`;
}

/**
 * Format percentage
 */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
