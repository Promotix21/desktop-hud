// ============================================
// AURA Design System Constants
// ============================================

export const COLORS = {
  ELECTRIC_BLUE: "#0A84FF",
  CYAN_GREEN: "#00D4AA",
  DEEP_NAVY: "#1A1A2E",
  WARM_ORANGE: "#FF6B35",
  CRIMSON_RED: "#FF3B30",
  GHOST_WHITE: "#E8E8ED",
  DIM_GRAY: "#6B7280",
} as const;

export const PROJECT_STATUS_COLORS: Record<string, string> = {
  Active: COLORS.CYAN_GREEN,
  Paused: COLORS.WARM_ORANGE,
  Blocked: COLORS.CRIMSON_RED,
  Complete: "#34C759",
};

export const EMAIL_LABEL_COLORS: Record<string, string> = {
  INBOX: COLORS.ELECTRIC_BLUE,
  CATEGORY_PERSONAL: COLORS.ELECTRIC_BLUE,
  CATEGORY_SOCIAL: COLORS.CYAN_GREEN,
  CATEGORY_PROMOTIONS: COLORS.WARM_ORANGE,
  CATEGORY_UPDATES: COLORS.DIM_GRAY,
  CATEGORY_FORUMS: COLORS.DIM_GRAY,
  STARRED: "#FFD60A",
  IMPORTANT: COLORS.WARM_ORANGE,
};

// ============================================
// Refresh intervals (milliseconds)
// ============================================
export const REFRESH_INTERVALS = {
  GMAIL: 60_000,          // 60 seconds
  CALENDAR: 300_000,       // 5 minutes
  RECENT_FILES: 30_000,    // 30 seconds
  SYSTEM_METRICS: 2_000,   // 2 seconds
  WEATHER: 1_800_000,      // 30 minutes
  COUNTDOWN_TICK: 60_000,  // 1 minute
} as const;

// ============================================
// Layout defaults
// ============================================
export const PANEL_DEFAULTS = {
  GMAIL: { id: "gmail", x: 0, y: 52, width: 340, height: 440, visible: true, collapsed: false },
  CALENDAR: { id: "calendar", x: -340, y: 52, width: 340, height: 440, visible: true, collapsed: false },
  RECENT_FILES: { id: "recent-files", x: 0, y: -200, width: 340, height: 240, visible: true, collapsed: false },
  PROJECTS: { id: "projects", x: -340, y: -200, width: 340, height: 240, visible: true, collapsed: false },
} as const;

export const PANEL_IDS = ["gmail", "calendar", "recent-files", "projects"] as const;
export type PanelId = typeof PANEL_IDS[number];

// ============================================
// Three.js settings
// ============================================
export const THREE_CONFIG = {
  PARTICLE_COUNT_HIGH: 300,
  PARTICLE_COUNT_LOW: 150,
  FPS_THRESHOLD_REDUCE: 45,
  FPS_THRESHOLD_DISABLE: 30,
  FPS_SAMPLE_WINDOW: 5000,    // ms to measure FPS before auto-reducing
  PARTICLE_GLOW_OPACITY: 0.7,
  WIREFRAME_ROTATION_SPEED: 0.0008,
  WIREFRAME_ROTATION_SPEED_X: 0.0005,
} as const;

// ============================================
// OAuth & API
// ============================================
export const OAUTH_CONFIG = {
  REDIRECT_PORT: 8080,
  REDIRECT_URI: "http://localhost:8080/oauth/callback",
  AUTH_URL: "https://accounts.google.com/o/oauth2/v2/auth",
  TOKEN_URL: "https://oauth2.googleapis.com/token",
  SCOPES: [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/calendar.readonly",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile",
  ].join(" "),
} as const;

export const GMAIL_CONFIG = {
  MAX_EMAILS: 15,
  SNIPPET_MAX_CHARS: 80,
} as const;

export const CALENDAR_CONFIG = {
  LOOKAHEAD_DAYS: 7,
} as const;

export const WEATHER_CONFIG = {
  API_URL: "https://api.openweathermap.org/data/2.5/weather",
  DEFAULT_CITY: "Manila",
  UNITS: "metric",
} as const;

// ============================================
// Keyboard shortcuts
// ============================================
export const SHORTCUTS = {
  TOGGLE_HUD: "CommandOrControl+Shift+A",
  REFRESH_ALL: "CommandOrControl+Shift+R",
  LOCK_PANELS: "CommandOrControl+Shift+L",
  CYCLE_PROFILE: "CommandOrControl+Shift+P",
  DESKTOP_PROFILE: "CommandOrControl+Shift+D",
} as const;

// ============================================
// Virtual desktop modes
// ============================================
export const VIRTUAL_DESKTOP_MODES = ["All", "Current", "Smart"] as const;
export type VirtualDesktopMode = typeof VIRTUAL_DESKTOP_MODES[number];

// ============================================
// Display profile names
// ============================================
export const DISPLAY_PROFILES = {
  OFFICE: "Office Setup",
  LAPTOP: "Laptop Only",
  PRESENTATION: "Presentation Mode",
  FOCUS: "Focus Mode",
} as const;

// ============================================
// Avatar color seeds (for initials avatars)
// ============================================
export const AVATAR_COLORS = [
  "#FF6B6B", "#4ECDC4", "#45B7D1", "#96E6A1",
  "#FFEAA7", "#DDA0DD", "#98D8C8", "#F7DC6F",
  "#BB8FCE", "#85C1E9",
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}
