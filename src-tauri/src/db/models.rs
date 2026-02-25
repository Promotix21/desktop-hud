use serde::{Deserialize, Serialize};
use chrono::{DateTime, Utc};

// ============================================
// Gmail
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CachedEmail {
    pub id: i64,
    pub gmail_id: String,
    pub sender_name: String,
    pub sender_email: String,
    pub subject: String,
    pub snippet: String,
    pub timestamp: DateTime<Utc>,
    pub is_read: bool,
    pub label: String,
    pub synced_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EmailDisplay {
    pub gmail_id: String,
    pub sender_name: String,
    pub sender_email: String,
    pub subject: String,
    pub snippet: String,
    pub timestamp: DateTime<Utc>,
    pub is_read: bool,
    pub label: String,
}

// ============================================
// Calendar
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CachedEvent {
    pub id: i64,
    pub gcal_id: String,
    pub title: String,
    pub start_time: DateTime<Utc>,
    pub end_time: DateTime<Utc>,
    pub location: Option<String>,
    pub attendees_count: i32,
    pub color: Option<String>,
    pub is_all_day: bool,
    pub synced_at: DateTime<Utc>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct EventDisplay {
    pub gcal_id: String,
    pub title: String,
    pub start_time: DateTime<Utc>,
    pub end_time: DateTime<Utc>,
    pub location: Option<String>,
    pub attendees_count: i32,
    pub color: Option<String>,
    pub is_all_day: bool,
    pub minutes_until: Option<i64>,
}

// ============================================
// Recent Files
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct RecentFile {
    pub id: i64,
    pub file_path: String,
    pub file_name: String,
    pub file_type: String,
    pub last_modified: DateTime<Utc>,
    pub last_accessed: DateTime<Utc>,
    pub is_pinned: bool,
}

// ============================================
// Projects
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub status: String,  // "Active" | "Paused" | "Blocked" | "Complete"
    pub progress: i32,   // 0-100
    pub last_activity: DateTime<Utc>,
    pub directory_path: Option<String>,
    pub url: Option<String>,
    pub display_order: i32,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ProjectInput {
    pub id: String,
    pub name: String,
    pub status: String,
    pub progress: i32,
    pub last_activity: String,
    pub directory_path: Option<String>,
    pub url: Option<String>,
    pub display_order: i32,
}

// ============================================
// System Metrics
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct SystemMetrics {
    pub cpu_percent: f32,
    pub ram_used_gb: f64,
    pub ram_total_gb: f64,
    pub ram_percent: f32,
    pub net_upload_kbps: f64,
    pub net_download_kbps: f64,
    pub disk_free_gb: f64,
    pub disk_total_gb: f64,
    pub disk_percent: f32,
}

// ============================================
// Weather
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct WeatherData {
    pub city: String,
    pub temperature: f32,
    pub feels_like: f32,
    pub condition: String,
    pub icon: String,
    pub humidity: u32,
    pub fetched_at: DateTime<Utc>,
}

// ============================================
// Panel Layout
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PanelLayout {
    pub panel_id: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub is_visible: bool,
    pub is_collapsed: bool,
}

// ============================================
// Monitor
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct MonitorInfo {
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub x: i32,
    pub y: i32,
    pub scale_factor: f64,
    pub is_primary: bool,
}

// ============================================
// Display Profile
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct DisplayProfile {
    pub id: i64,
    pub name: String,
    pub monitor_config_id: Option<i64>,
    pub desktop_profiles_json: Option<String>,
    pub is_active: bool,
}

// ============================================
// Virtual Desktop Profile
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct VirtualDesktopProfile {
    pub id: i64,
    pub desktop_id: String,
    pub profile_name: String,
    pub panel_config_json: String,
    pub monitor_config_id: Option<i64>,
}

// ============================================
// Auth Status
// ============================================
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct AuthStatus {
    pub is_authenticated: bool,
    pub user_email: Option<String>,
    pub user_name: Option<String>,
    pub user_avatar: Option<String>,
    pub scopes: Vec<String>,
}

// ============================================
// App Settings (key-value pairs)
// ============================================
#[derive(Debug, Serialize, Deserialize)]
pub struct Setting {
    pub key: String,
    pub value: String,
}
