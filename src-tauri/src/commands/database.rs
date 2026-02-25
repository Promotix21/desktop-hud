use tauri::State;
use crate::AppState;
use crate::db::models::{PanelLayout, Project, DisplayProfile, VirtualDesktopProfile};
use serde_json::Value;

// ============================================
// Panel Layout
// ============================================

#[tauri::command]
pub async fn save_panel_layout(
    state: State<'_, AppState>,
    layout: PanelLayout,
) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query(
        "INSERT INTO panel_layouts (panel_id, x, y, width, height, is_visible, is_collapsed)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(panel_id) DO UPDATE SET
            x = excluded.x,
            y = excluded.y,
            width = excluded.width,
            height = excluded.height,
            is_visible = excluded.is_visible,
            is_collapsed = excluded.is_collapsed",
    )
    .bind(&layout.panel_id)
    .bind(layout.x)
    .bind(layout.y)
    .bind(layout.width)
    .bind(layout.height)
    .bind(layout.is_visible)
    .bind(layout.is_collapsed)
    .execute(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn get_all_panel_layouts(
    state: State<'_, AppState>,
) -> Result<Vec<PanelLayout>, String> {
    let pool = state.db_pool.lock().await;
    let rows: Vec<(String, f64, f64, f64, f64, bool, bool)> = sqlx::query_as(
        "SELECT panel_id, x, y, width, height, is_visible, is_collapsed FROM panel_layouts",
    )
    .fetch_all(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;

    Ok(rows
        .into_iter()
        .map(|(panel_id, x, y, width, height, is_visible, is_collapsed)| PanelLayout {
            panel_id,
            x,
            y,
            width,
            height,
            is_visible,
            is_collapsed,
        })
        .collect())
}

// ============================================
// Settings
// ============================================

#[tauri::command]
pub async fn get_setting(
    state: State<'_, AppState>,
    key: String,
) -> Result<Option<String>, String> {
    let pool = state.db_pool.lock().await;
    let value: Option<String> =
        sqlx::query_scalar("SELECT value FROM settings WHERE key = ?")
            .bind(&key)
            .fetch_optional(pool.as_ref())
            .await
            .map_err(|e| e.to_string())?;
    Ok(value)
}

#[tauri::command]
pub async fn set_setting(
    state: State<'_, AppState>,
    key: String,
    value: String,
) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query(
        "INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .bind(&key)
    .bind(&value)
    .execute(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn get_all_settings(state: State<'_, AppState>) -> Result<serde_json::Value, String> {
    let pool = state.db_pool.lock().await;
    let rows: Vec<(String, String)> =
        sqlx::query_as("SELECT key, value FROM settings")
            .fetch_all(pool.as_ref())
            .await
            .map_err(|e| e.to_string())?;

    let mut map = serde_json::Map::new();
    for (k, v) in rows {
        // Don't expose secrets to frontend
        if k == "google_client_secret" {
            map.insert(k, Value::Bool(!v.is_empty())); // Just whether it's set
        } else {
            map.insert(k, Value::String(v));
        }
    }
    Ok(Value::Object(map))
}

// ============================================
// Projects
// ============================================

#[tauri::command]
pub async fn get_projects(state: State<'_, AppState>) -> Result<Vec<Project>, String> {
    let pool = state.db_pool.lock().await;
    let rows: Vec<(String, String, String, i32, String, Option<String>, Option<String>, i32)> =
        sqlx::query_as(
            "SELECT id, name, status, progress, last_activity, directory_path, url, display_order
             FROM projects
             ORDER BY display_order ASC",
        )
        .fetch_all(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;

    let projects = rows
        .into_iter()
        .map(|(id, name, status, progress, last_activity, directory_path, url, display_order)| {
            Project {
                id,
                name,
                status,
                progress,
                last_activity: chrono::DateTime::parse_from_rfc3339(&last_activity)
                    .map(|d| d.with_timezone(&chrono::Utc))
                    .unwrap_or_else(|_| chrono::Utc::now()),
                directory_path,
                url,
                display_order,
            }
        })
        .collect();

    Ok(projects)
}

#[tauri::command]
pub async fn save_project(state: State<'_, AppState>, project: Project) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query(
        "INSERT INTO projects (id, name, status, progress, last_activity, directory_path, url, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            status = excluded.status,
            progress = excluded.progress,
            last_activity = excluded.last_activity,
            directory_path = excluded.directory_path,
            url = excluded.url,
            display_order = excluded.display_order",
    )
    .bind(&project.id)
    .bind(&project.name)
    .bind(&project.status)
    .bind(project.progress)
    .bind(project.last_activity.to_rfc3339())
    .bind(&project.directory_path)
    .bind(&project.url)
    .bind(project.display_order)
    .execute(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub async fn delete_project(state: State<'_, AppState>, id: String) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query("DELETE FROM projects WHERE id = ?")
        .bind(&id)
        .execute(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

// ============================================
// Display Profiles
// ============================================

#[tauri::command]
pub async fn get_display_profiles(
    state: State<'_, AppState>,
) -> Result<Vec<DisplayProfile>, String> {
    let pool = state.db_pool.lock().await;
    let rows: Vec<(i64, String, Option<i64>, Option<String>, bool)> = sqlx::query_as(
        "SELECT id, name, monitor_config_id, desktop_profiles_json, is_active FROM display_profiles",
    )
    .fetch_all(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;

    Ok(rows
        .into_iter()
        .map(|(id, name, monitor_config_id, desktop_profiles_json, is_active)| DisplayProfile {
            id,
            name,
            monitor_config_id,
            desktop_profiles_json,
            is_active,
        })
        .collect())
}

#[tauri::command]
pub async fn set_active_display_profile(
    state: State<'_, AppState>,
    profile_name: String,
) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query("UPDATE display_profiles SET is_active = 0")
        .execute(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;
    sqlx::query("UPDATE display_profiles SET is_active = 1 WHERE name = ?")
        .bind(&profile_name)
        .execute(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;
    Ok(())
}

// ============================================
// Virtual Desktop Profiles
// ============================================

#[tauri::command]
pub async fn get_desktop_profile(
    state: State<'_, AppState>,
    desktop_id: String,
) -> Result<Option<VirtualDesktopProfile>, String> {
    let pool = state.db_pool.lock().await;
    let row: Option<(i64, String, String, String, Option<i64>)> = sqlx::query_as(
        "SELECT id, desktop_id, profile_name, panel_config_json, monitor_config_id
         FROM virtual_desktop_profiles
         WHERE desktop_id = ?
         LIMIT 1",
    )
    .bind(&desktop_id)
    .fetch_optional(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;

    Ok(row.map(|(id, desktop_id, profile_name, panel_config_json, monitor_config_id)| {
        VirtualDesktopProfile {
            id,
            desktop_id,
            profile_name,
            panel_config_json,
            monitor_config_id,
        }
    }))
}

#[tauri::command]
pub async fn save_desktop_profile(
    state: State<'_, AppState>,
    profile: VirtualDesktopProfile,
) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query(
        "INSERT INTO virtual_desktop_profiles (desktop_id, profile_name, panel_config_json, monitor_config_id)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(desktop_id, monitor_config_id) DO UPDATE SET
            profile_name = excluded.profile_name,
            panel_config_json = excluded.panel_config_json",
    )
    .bind(&profile.desktop_id)
    .bind(&profile.profile_name)
    .bind(&profile.panel_config_json)
    .bind(profile.monitor_config_id)
    .execute(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}
