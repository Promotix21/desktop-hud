use tauri::State;
use crate::AppState;
use crate::db::models::EmailDisplay;
use crate::services::gmail_api;
use crate::services::google_oauth::get_valid_access_token;

/// Fetch latest emails — returns from cache or fetches fresh from Gmail API
#[tauri::command]
pub async fn fetch_emails(
    state: State<'_, AppState>,
) -> Result<Vec<EmailDisplay>, String> {
    let (client_id, client_secret) = get_credentials(&state).await?;

    let access_token = get_valid_access_token(
        &state.http_client,
        &state.token_store,
        &client_id,
        &client_secret,
    )
    .await
    .map_err(|e| e.to_string())?;

    let emails = gmail_api::fetch_emails(&state.http_client, &access_token, 15)
        .await
        .map_err(|e| e.to_string())?;

    // Cache in SQLite (upsert)
    let pool = state.db_pool.lock().await;
    for email in &emails {
        let _ = sqlx::query(
            "INSERT INTO cached_emails
                (gmail_id, sender_name, sender_email, subject, snippet, timestamp, is_read, label, synced_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
             ON CONFLICT(gmail_id) DO UPDATE SET
                sender_name = excluded.sender_name,
                subject = excluded.subject,
                snippet = excluded.snippet,
                is_read = excluded.is_read,
                label = excluded.label,
                synced_at = excluded.synced_at",
        )
        .bind(&email.gmail_id)
        .bind(&email.sender_name)
        .bind(&email.sender_email)
        .bind(&email.subject)
        .bind(&email.snippet)
        .bind(email.timestamp.to_rfc3339())
        .bind(email.is_read)
        .bind(&email.label)
        .execute(pool.as_ref())
        .await;
    }

    Ok(emails)
}

/// Get total unread count from Gmail
#[tauri::command]
pub async fn get_unread_count(state: State<'_, AppState>) -> Result<u32, String> {
    let (client_id, client_secret) = get_credentials(&state).await?;

    let access_token = get_valid_access_token(
        &state.http_client,
        &state.token_store,
        &client_id,
        &client_secret,
    )
    .await
    .map_err(|e| e.to_string())?;

    gmail_api::get_unread_count(&state.http_client, &access_token)
        .await
        .map_err(|e| e.to_string())
}

/// Get cached emails (for offline display)
#[tauri::command]
pub async fn get_cached_emails(state: State<'_, AppState>) -> Result<Vec<EmailDisplay>, String> {
    let pool = state.db_pool.lock().await;

    let rows: Vec<(String, String, String, String, String, String, bool, String)> =
        sqlx::query_as(
            "SELECT gmail_id, sender_name, sender_email, subject, snippet, timestamp, is_read, label
             FROM cached_emails
             ORDER BY timestamp DESC
             LIMIT 15",
        )
        .fetch_all(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;

    let emails = rows
        .into_iter()
        .map(|(gmail_id, sender_name, sender_email, subject, snippet, timestamp, is_read, label)| {
            let ts = chrono::DateTime::parse_from_rfc3339(&timestamp)
                .map(|dt| dt.with_timezone(&chrono::Utc))
                .unwrap_or_else(|_| chrono::Utc::now());
            EmailDisplay {
                gmail_id,
                sender_name,
                sender_email,
                subject,
                snippet,
                timestamp: ts,
                is_read,
                label,
            }
        })
        .collect();

    Ok(emails)
}

async fn get_credentials(state: &AppState) -> Result<(String, String), String> {
    let pool = state.db_pool.lock().await;

    let client_id: Option<String> =
        sqlx::query_scalar("SELECT value FROM settings WHERE key = 'google_client_id'")
            .fetch_optional(pool.as_ref())
            .await
            .map_err(|e| e.to_string())?;

    let client_secret: Option<String> =
        sqlx::query_scalar("SELECT value FROM settings WHERE key = 'google_client_secret'")
            .fetch_optional(pool.as_ref())
            .await
            .map_err(|e| e.to_string())?;

    Ok((
        client_id.unwrap_or_default(),
        client_secret.unwrap_or_default(),
    ))
}
