import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { AuthStatus } from "@stores/authStore";
import type { Email } from "@stores/emailStore";
import type { CalendarEvent } from "@stores/calendarStore";
import type { RecentFile } from "@stores/filesStore";
import type { Project } from "@stores/projectStore";
import type { SystemMetrics, WeatherData } from "@stores/systemStore";
import type { PanelState } from "@stores/layoutStore";

// ============================================
// Auth commands
// ============================================
export const tauriStartOAuth = () =>
  invoke<string>("start_oauth");

export const tauriGetAuthStatus = () =>
  invoke<AuthStatus>("get_auth_status");

export const tauriRevokeAuth = () =>
  invoke<void>("revoke_auth");

// ============================================
// Gmail commands
// ============================================
export const tauriFetchEmails = () =>
  invoke<Email[]>("fetch_emails");

export const tauriGetUnreadCount = () =>
  invoke<number>("get_unread_count");

export const tauriGetCachedEmails = () =>
  invoke<Email[]>("get_cached_emails");

// ============================================
// Calendar commands
// ============================================
export const tauriFetchEvents = () =>
  invoke<CalendarEvent[]>("fetch_events");

export const tauriGetNextEvent = () =>
  invoke<CalendarEvent | null>("get_next_event");

export const tauriGetCachedEvents = () =>
  invoke<CalendarEvent[]>("get_cached_events");

// ============================================
// File commands
// ============================================
export const tauriGetRecentFiles = () =>
  invoke<RecentFile[]>("get_recent_files");

export const tauriTogglePinFile = (filePath: string) =>
  invoke<void>("toggle_pin_file", { file_path: filePath });

// ============================================
// System commands
// ============================================
export const tauriGetSystemMetrics = () =>
  invoke<SystemMetrics>("get_system_metrics");

export const tauriGetWeather = () =>
  invoke<WeatherData>("get_weather");

// ============================================
// Window commands
// ============================================
export const tauriToggleHudVisibility = () =>
  invoke<boolean>("toggle_hud_visibility");

export const tauriSetIgnoreCursorEvents = (ignore: boolean) =>
  invoke<void>("set_ignore_cursor_events", { ignore });

export const tauriSetAlwaysOnTop = (onTop: boolean) =>
  invoke<void>("set_always_on_top", { on_top: onTop });

export const tauriGetMonitors = () =>
  invoke<MonitorInfo[]>("get_monitors");

export const tauriOpenSettings = () =>
  invoke<void>("open_settings");

export const tauriCloseSettings = () =>
  invoke<void>("close_settings");

export const tauriIsOnCurrentDesktop = () =>
  invoke<boolean>("is_on_current_desktop");

export const tauriGetCurrentDesktopId = () =>
  invoke<string>("get_current_desktop_id");

export const tauriPinToAllDesktops = () =>
  invoke<void>("pin_to_all_desktops");

// ============================================
// Database / settings commands
// ============================================
export const tauriSavePanelLayout = (layout: PanelState) =>
  invoke<void>("save_panel_layout", {
    layout: {
      panel_id: layout.id,
      x: layout.x,
      y: layout.y,
      width: layout.width,
      height: layout.height,
      is_visible: layout.visible,
      is_collapsed: layout.collapsed,
    },
  });

export const tauriGetAllPanelLayouts = () =>
  invoke<PanelLayoutRaw[]>("get_all_panel_layouts");

export const tauriGetSetting = (key: string) =>
  invoke<string | null>("get_setting", { key });

export const tauriSetSetting = (key: string, value: string) =>
  invoke<void>("set_setting", { key, value });

export const tauriGetAllSettings = () =>
  invoke<Record<string, string>>("get_all_settings");

export const tauriGetProjects = () =>
  invoke<Project[]>("get_projects");

export const tauriSaveProject = (project: Project) =>
  invoke<void>("save_project", { project });

export const tauriDeleteProject = (id: string) =>
  invoke<void>("delete_project", { id });

export const tauriGetDisplayProfiles = () =>
  invoke<DisplayProfile[]>("get_display_profiles");

export const tauriSetActiveDisplayProfile = (profileName: string) =>
  invoke<void>("set_active_display_profile", { profile_name: profileName });

// ============================================
// Tauri event listeners
// ============================================
export const onRefreshAll = (callback: () => void) =>
  listen("refresh-all", callback);

export const onTogglePause = (callback: () => void) =>
  listen("toggle-pause", callback);

// ============================================
// Types (mirroring Rust structs)
// ============================================
export interface MonitorInfo {
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  scale_factor: number;
  is_primary: boolean;
}

export interface PanelLayoutRaw {
  panel_id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  is_visible: boolean;
  is_collapsed: boolean;
}

export interface DisplayProfile {
  id: number;
  name: string;
  monitor_config_id: number | null;
  desktop_profiles_json: string | null;
  is_active: boolean;
}
