use tauri::State;
use crate::AppState;
use crate::db::models::RecentFile;
use std::path::Path;
use chrono::{DateTime, Utc};

/// Get recent files from Windows Shell / file system
#[tauri::command]
pub async fn get_recent_files(state: State<'_, AppState>) -> Result<Vec<RecentFile>, String> {
    let files = scan_recent_files().await?;

    // Cache in SQLite
    let pool = state.db_pool.lock().await;
    for file in &files {
        let _ = sqlx::query(
            "INSERT INTO recent_files
                (file_path, file_name, file_type, last_modified, last_accessed, is_pinned)
             VALUES (?, ?, ?, ?, ?, 0)
             ON CONFLICT(file_path) DO UPDATE SET
                last_modified = excluded.last_modified,
                last_accessed = excluded.last_accessed",
        )
        .bind(&file.file_path)
        .bind(&file.file_name)
        .bind(&file.file_type)
        .bind(file.last_modified.to_rfc3339())
        .bind(file.last_accessed.to_rfc3339())
        .execute(pool.as_ref())
        .await;
    }

    // Return pinned files first, then by last_accessed
    let all: Vec<(i64, String, String, String, String, String, bool)> = sqlx::query_as(
        "SELECT id, file_path, file_name, file_type, last_modified, last_accessed, is_pinned
         FROM recent_files
         ORDER BY is_pinned DESC, last_accessed DESC
         LIMIT 10",
    )
    .fetch_all(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;

    let result = all
        .into_iter()
        .map(|(id, file_path, file_name, file_type, last_modified, last_accessed, is_pinned)| {
            RecentFile {
                id,
                file_path,
                file_name,
                file_type,
                last_modified: parse_dt(&last_modified),
                last_accessed: parse_dt(&last_accessed),
                is_pinned,
            }
        })
        .collect();

    Ok(result)
}

/// Toggle pin status for a file
#[tauri::command]
pub async fn toggle_pin_file(
    state: State<'_, AppState>,
    file_path: String,
) -> Result<(), String> {
    let pool = state.db_pool.lock().await;
    sqlx::query(
        "UPDATE recent_files SET is_pinned = NOT is_pinned WHERE file_path = ?",
    )
    .bind(&file_path)
    .execute(pool.as_ref())
    .await
    .map_err(|e| e.to_string())?;
    Ok(())
}

/// Scan Windows Recent files directory
async fn scan_recent_files() -> Result<Vec<RecentFile>, String> {
    let mut files: Vec<RecentFile> = Vec::new();

    // Windows: %APPDATA%\Microsoft\Windows\Recent
    let recent_dir = {
        #[cfg(target_os = "windows")]
        {
            let appdata = std::env::var("APPDATA").unwrap_or_default();
            std::path::PathBuf::from(appdata)
                .join("Microsoft")
                .join("Windows")
                .join("Recent")
        }
        #[cfg(not(target_os = "windows"))]
        {
            dirs::home_dir()
                .unwrap_or_default()
                .join("Downloads")
        }
    };

    if !recent_dir.exists() {
        return Ok(files);
    }

    let mut entries: Vec<_> = std::fs::read_dir(&recent_dir)
        .map_err(|e| e.to_string())?
        .filter_map(|e| e.ok())
        .filter(|e| {
            // Skip .lnk files pointing to folders; only file shortcuts
            e.path().extension().map(|ext| ext == "lnk").unwrap_or(false)
        })
        .collect();

    // Sort by modification time (most recent first)
    entries.sort_by(|a, b| {
        let ta = a.metadata().and_then(|m| m.modified()).ok();
        let tb = b.metadata().and_then(|m| m.modified()).ok();
        tb.cmp(&ta)
    });

    for entry in entries.iter().take(10) {
        let path = entry.path();
        let metadata = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };

        // On Windows, .lnk files — use the shortcut name (without .lnk) as file name
        let name = path
            .file_stem()
            .unwrap_or_default()
            .to_string_lossy()
            .to_string();

        let file_type = detect_file_type(&name);

        let last_modified = metadata
            .modified()
            .map(|t| DateTime::<Utc>::from(t))
            .unwrap_or_else(|_| Utc::now());

        files.push(RecentFile {
            id: 0,
            file_path: path.to_string_lossy().to_string(),
            file_name: name,
            file_type,
            last_modified,
            last_accessed: last_modified,
            is_pinned: false,
        });
    }

    Ok(files)
}

fn detect_file_type(file_name: &str) -> String {
    let lower = file_name.to_lowercase();
    if lower.ends_with(".rs") || lower.ends_with(".ts") || lower.ends_with(".tsx")
        || lower.ends_with(".js") || lower.ends_with(".jsx") || lower.ends_with(".py")
        || lower.ends_with(".go") || lower.ends_with(".cpp") || lower.ends_with(".c")
        || lower.ends_with(".java") || lower.ends_with(".cs") || lower.ends_with(".html")
        || lower.ends_with(".css") || lower.ends_with(".json") || lower.ends_with(".toml")
        || lower.ends_with(".yaml") || lower.ends_with(".yml") || lower.ends_with(".md")
    {
        "code".to_string()
    } else if lower.ends_with(".pdf") {
        "pdf".to_string()
    } else if lower.ends_with(".docx") || lower.ends_with(".doc") {
        "document".to_string()
    } else if lower.ends_with(".xlsx") || lower.ends_with(".xls") || lower.ends_with(".csv") {
        "spreadsheet".to_string()
    } else if lower.ends_with(".png") || lower.ends_with(".jpg") || lower.ends_with(".jpeg")
        || lower.ends_with(".gif") || lower.ends_with(".webp") || lower.ends_with(".svg")
    {
        "image".to_string()
    } else if lower.ends_with(".mp4") || lower.ends_with(".mov") || lower.ends_with(".avi")
        || lower.ends_with(".mkv")
    {
        "video".to_string()
    } else if lower.ends_with(".zip") || lower.ends_with(".rar") || lower.ends_with(".7z") {
        "archive".to_string()
    } else {
        "file".to_string()
    }
}

fn parse_dt(s: &str) -> DateTime<Utc> {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|d| d.with_timezone(&Utc))
        .unwrap_or_else(|_| Utc::now())
}
