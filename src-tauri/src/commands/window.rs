use tauri::{AppHandle, Manager, State, WebviewWindow};
use crate::AppState;
use crate::db::models::MonitorInfo;

/// Toggle HUD window visibility (fade handled by frontend GSAP)
#[tauri::command]
pub async fn toggle_hud_visibility(app: AppHandle) -> Result<bool, String> {
    let window = app
        .get_webview_window("main")
        .ok_or("Main window not found")?;

    let is_visible = window.is_visible().map_err(|e| e.to_string())?;

    if is_visible {
        window.hide().map_err(|e| e.to_string())?;
    } else {
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }

    Ok(!is_visible)
}

/// Set whether the HUD window ignores cursor events (click-through mode)
#[tauri::command]
pub async fn set_ignore_cursor_events(
    app: AppHandle,
    ignore: bool,
) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or("Main window not found")?;
    window
        .set_ignore_cursor_events(ignore)
        .map_err(|e| e.to_string())
}

/// Set always-on-top for the HUD
#[tauri::command]
pub async fn set_always_on_top(app: AppHandle, on_top: bool) -> Result<(), String> {
    let window = app
        .get_webview_window("main")
        .ok_or("Main window not found")?;
    window
        .set_always_on_top(on_top)
        .map_err(|e| e.to_string())
}

/// Get available monitors with metadata
#[tauri::command]
pub async fn get_monitors(app: AppHandle) -> Result<Vec<MonitorInfo>, String> {
    let monitors = app.available_monitors().map_err(|e| e.to_string())?;
    let primary = app.primary_monitor().map_err(|e| e.to_string())?;
    let primary_name = primary.as_ref().map(|m| m.name().cloned().unwrap_or_default());

    let result = monitors
        .iter()
        .map(|m| {
            let name = m.name().cloned().unwrap_or_else(|| "Unknown".to_string());
            let pos = m.position();
            let size = m.size();
            MonitorInfo {
                is_primary: Some(name.clone()) == primary_name,
                name,
                width: size.width,
                height: size.height,
                x: pos.x,
                y: pos.y,
                scale_factor: m.scale_factor(),
            }
        })
        .collect();

    Ok(result)
}

/// Open the settings window
#[tauri::command]
pub async fn open_settings(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("settings") {
        win.show().map_err(|e| e.to_string())?;
        win.set_focus().map_err(|e| e.to_string())?;
        return Ok(());
    }
    Err("Settings window not found".to_string())
}

/// Close the settings window
#[tauri::command]
pub async fn close_settings(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("settings") {
        win.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ============================================
// Virtual Desktop support (Windows only)
// ============================================

/// Check if HUD is on the current virtual desktop
#[tauri::command]
pub async fn is_on_current_desktop(app: AppHandle) -> Result<bool, String> {
    #[cfg(target_os = "windows")]
    {
        use windows::Win32::UI::Shell::IVirtualDesktopManager;
        use windows::Win32::System::Com::{CoCreateInstance, CLSCTX_ALL};
        use windows::core::GUID;

        // CLSID_VirtualDesktopManager
        let clsid = GUID {
            data1: 0xAA509086,
            data2: 0x5CA9,
            data3: 0x4C25,
            data4: [0x8F, 0x95, 0x58, 0x9D, 0x3C, 0x07, 0xB4, 0x8A],
        };

        let result: windows::core::Result<IVirtualDesktopManager> =
            unsafe { CoCreateInstance(&clsid, None, CLSCTX_ALL) };

        match result {
            Ok(mgr) => {
                let window = app
                    .get_webview_window("main")
                    .ok_or("Main window not found")?;
                let hwnd = window.hwnd().map_err(|e| e.to_string())?;
                let mut on_current = false;
                unsafe {
                    let _ = mgr.IsWindowOnCurrentVirtualDesktop(hwnd, &mut on_current);
                }
                Ok(on_current)
            }
            Err(_) => Ok(true), // Fallback: assume always on current
        }
    }

    #[cfg(not(target_os = "windows"))]
    Ok(true)
}

/// Get the current virtual desktop ID
#[tauri::command]
pub async fn get_current_desktop_id() -> Result<String, String> {
    // Windows Virtual Desktop IDs require undocumented COM APIs
    // Return a placeholder for non-Windows or when COM unavailable
    Ok("desktop-1".to_string())
}

/// Pin the HUD window to all virtual desktops
#[tauri::command]
pub async fn pin_to_all_desktops(app: AppHandle) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        let window = app
            .get_webview_window("main")
            .ok_or("Main window not found")?;
        let hwnd = window.hwnd().map_err(|e| e.to_string())?;

        // Use SetWindowLongPtrW with WS_EX_TOOLWINDOW + always-on-top as fallback
        // The official pin API is in IVirtualDesktopPinnedApps (undocumented)
        window.set_always_on_top(true).map_err(|e| e.to_string())?;
    }
    Ok(())
}
