use std::sync::{Arc, Mutex};
use sysinfo::System;
use tauri::{
    menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, Runtime,
};
use tauri_plugin_sql::DbPool;

pub mod commands;
pub mod db;
pub mod services;

use services::token_store::TokenStore;
use services::google_oauth::PendingOAuth;

// ============================================
// App State — shared across all Tauri commands
// ============================================
pub struct AppState {
    /// SQLite connection pool
    pub db_pool: tokio::sync::Mutex<DbPool>,
    /// Google OAuth token store (Windows Credential Manager backed)
    pub token_store: TokenStore,
    /// Pending OAuth flow state (verifier + state string)
    pub pending_oauth: Arc<Mutex<Option<services::google_oauth::OAuthState>>>,
    /// Shared reqwest HTTP client
    pub http_client: reqwest::Client,
    /// sysinfo System instance (reuse for efficiency)
    pub sysinfo: Mutex<System>,
}

impl AppState {
    pub fn new(pool: DbPool) -> Self {
        let mut sys = System::new();
        sys.refresh_all();
        AppState {
            db_pool: tokio::sync::Mutex::new(pool),
            token_store: TokenStore::new(),
            pending_oauth: Arc::new(Mutex::new(None)),
            http_client: reqwest::Client::builder()
                .user_agent("AURA-HUD/0.1.0")
                .timeout(std::time::Duration::from_secs(15))
                .build()
                .expect("Failed to create HTTP client"),
            sysinfo: Mutex::new(sys),
        }
    }
}

// ============================================
// Tauri application setup
// ============================================
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Plugins
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--autostart"]),
        ))
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations(
                    "sqlite:aura.db",
                    vec![tauri_plugin_sql::Migration {
                        version: 1,
                        description: "Initial schema",
                        sql: include_str!("../../../migrations/001_initial.sql"),
                        kind: tauri_plugin_sql::MigrationKind::Up,
                    }],
                )
                .build(),
        )
        // Setup
        .setup(|app| {
            setup_app(app)?;
            Ok(())
        })
        // IPC Commands
        .invoke_handler(tauri::generate_handler![
            // Auth
            commands::auth::start_oauth,
            commands::auth::get_auth_status,
            commands::auth::revoke_auth,
            // Gmail
            commands::gmail::fetch_emails,
            commands::gmail::get_unread_count,
            commands::gmail::get_cached_emails,
            // Calendar
            commands::calendar::fetch_events,
            commands::calendar::get_next_event,
            commands::calendar::get_cached_events,
            // Files
            commands::files::get_recent_files,
            commands::files::toggle_pin_file,
            // System
            commands::system::get_system_metrics,
            commands::system::get_weather,
            // Window
            commands::window::toggle_hud_visibility,
            commands::window::set_ignore_cursor_events,
            commands::window::set_always_on_top,
            commands::window::get_monitors,
            commands::window::open_settings,
            commands::window::close_settings,
            commands::window::is_on_current_desktop,
            commands::window::get_current_desktop_id,
            commands::window::pin_to_all_desktops,
            // Database
            commands::database::save_panel_layout,
            commands::database::get_all_panel_layouts,
            commands::database::get_setting,
            commands::database::set_setting,
            commands::database::get_all_settings,
            commands::database::get_projects,
            commands::database::save_project,
            commands::database::delete_project,
            commands::database::get_display_profiles,
            commands::database::set_active_display_profile,
            commands::database::get_desktop_profile,
            commands::database::save_desktop_profile,
        ])
        .run(tauri::generate_context!())
        .expect("error while running AURA");
}

fn setup_app(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    // ---- System tray ----
    build_tray(app)?;

    // ---- Global shortcuts ----
    setup_shortcuts(app)?;

    Ok(())
}

fn build_tray(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let toggle = MenuItem::with_id(app, "toggle", "Show / Hide HUD", true, None::<&str>)?;
    let settings = MenuItem::with_id(app, "settings", "Settings", true, None::<&str>)?;
    let refresh = MenuItem::with_id(app, "refresh", "Refresh All Data", true, None::<&str>)?;
    let pause = MenuItem::with_id(app, "pause", "Pause / Resume", true, None::<&str>)?;
    let separator = PredefinedMenuItem::separator(app)?;
    let about = MenuItem::with_id(app, "about", "About AURA v0.1.0", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;

    let menu = Menu::with_items(
        app,
        &[&toggle, &settings, &refresh, &pause, &separator, &about, &quit],
    )?;

    TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("AURA — Desktop HUD")
        .on_menu_event(|app, event| {
            handle_tray_event(app, &event);
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click { button: MouseButton::Left, .. } = event {
                let app = tray.app_handle();
                let _ = handle_toggle(&app);
            }
        })
        .build(app)?;

    Ok(())
}

fn handle_tray_event(app: &AppHandle, event: &MenuEvent) {
    match event.id().as_ref() {
        "toggle" => {
            let _ = handle_toggle(app);
        }
        "settings" => {
            if let Some(win) = app.get_webview_window("settings") {
                let _ = win.show();
                let _ = win.set_focus();
            }
        }
        "refresh" => {
            // Emit refresh event to frontend
            let _ = app.emit("refresh-all", ());
        }
        "pause" => {
            let _ = app.emit("toggle-pause", ());
        }
        "quit" => {
            app.exit(0);
        }
        _ => {}
    }
}

fn handle_toggle(app: &AppHandle) -> Result<(), tauri::Error> {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_visible()? {
            window.hide()?;
        } else {
            window.show()?;
        }
    }
    Ok(())
}

fn setup_shortcuts(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

    app.handle().plugin(
        tauri_plugin_global_shortcut::Builder::new()
            .with_shortcuts(["CommandOrControl+Shift+A"])?
            .with_handler(|app, shortcut, event| {
                if event.state() == ShortcutState::Pressed {
                    if shortcut.matches(tauri_plugin_global_shortcut::Modifiers::CONTROL | tauri_plugin_global_shortcut::Modifiers::SHIFT, tauri_plugin_global_shortcut::Code::KeyA) {
                        let _ = handle_toggle(app);
                    }
                }
            })
            .build(),
    )?;

    Ok(())
}
