use tauri::State;
use crate::AppState;
use crate::db::models::EventDisplay;
use crate::services::calendar_api;
use crate::services::google_oauth::get_valid_access_token;

/// Fetch upcoming calendar events (next 7 days)
#[tauri::command]
pub async fn fetch_events(state: State<'_, AppState>) -> Result<Vec<EventDisplay>, String> {
    let (client_id, client_secret) = get_credentials(&state).await?;

    let access_token = get_valid_access_token(
        &state.http_client,
        &state.token_store,
        &client_id,
        &client_secret,
    )
    .await
    .map_err(|e| e.to_string())?;

    let events = calendar_api::fetch_events(&state.http_client, &access_token, 7)
        .await
        .map_err(|e| e.to_string())?;

    // Cache in SQLite
    let pool = state.db_pool.lock().await;
    for ev in &events {
        let _ = sqlx::query(
            "INSERT INTO cached_events
                (gcal_id, title, start_time, end_time, location, attendees_count, color, is_all_day, synced_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
             ON CONFLICT(gcal_id) DO UPDATE SET
                title = excluded.title,
                start_time = excluded.start_time,
                end_time = excluded.end_time,
                location = excluded.location,
                attendees_count = excluded.attendees_count,
                color = excluded.color,
                synced_at = excluded.synced_at",
        )
        .bind(&ev.gcal_id)
        .bind(&ev.title)
        .bind(ev.start_time.to_rfc3339())
        .bind(ev.end_time.to_rfc3339())
        .bind(&ev.location)
        .bind(ev.attendees_count)
        .bind(&ev.color)
        .bind(ev.is_all_day)
        .execute(pool.as_ref())
        .await;
    }

    Ok(events)
}

/// Get the next upcoming event (for countdown display)
#[tauri::command]
pub async fn get_next_event(state: State<'_, AppState>) -> Result<Option<EventDisplay>, String> {
    let pool = state.db_pool.lock().await;
    let now = chrono::Utc::now().to_rfc3339();

    let row: Option<(String, String, String, String, Option<String>, i32, Option<String>, bool)> =
        sqlx::query_as(
            "SELECT gcal_id, title, start_time, end_time, location, attendees_count, color, is_all_day
             FROM cached_events
             WHERE start_time > ?
             ORDER BY start_time ASC
             LIMIT 1",
        )
        .bind(&now)
        .fetch_optional(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;

    let Some((gcal_id, title, start_str, end_str, location, attendees_count, color, is_all_day)) = row else {
        return Ok(None);
    };

    let start_time = chrono::DateTime::parse_from_rfc3339(&start_str)
        .map(|d| d.with_timezone(&chrono::Utc))
        .map_err(|e| e.to_string())?;
    let end_time = chrono::DateTime::parse_from_rfc3339(&end_str)
        .map(|d| d.with_timezone(&chrono::Utc))
        .map_err(|e| e.to_string())?;
    let minutes_until = Some((start_time - chrono::Utc::now()).num_minutes());

    Ok(Some(EventDisplay {
        gcal_id,
        title,
        start_time,
        end_time,
        location,
        attendees_count,
        color,
        is_all_day,
        minutes_until,
    }))
}

/// Get cached events (offline display)
#[tauri::command]
pub async fn get_cached_events(state: State<'_, AppState>) -> Result<Vec<EventDisplay>, String> {
    let pool = state.db_pool.lock().await;
    let now = chrono::Utc::now();
    let time_min = now.to_rfc3339();
    let time_max = (now + chrono::Duration::days(7)).to_rfc3339();

    let rows: Vec<(String, String, String, String, Option<String>, i32, Option<String>, bool)> =
        sqlx::query_as(
            "SELECT gcal_id, title, start_time, end_time, location, attendees_count, color, is_all_day
             FROM cached_events
             WHERE start_time >= ? AND start_time <= ?
             ORDER BY start_time ASC
             LIMIT 50",
        )
        .bind(&time_min)
        .bind(&time_max)
        .fetch_all(pool.as_ref())
        .await
        .map_err(|e| e.to_string())?;

    let events = rows
        .into_iter()
        .map(|(gcal_id, title, start_str, end_str, location, attendees_count, color, is_all_day)| {
            let start_time = chrono::DateTime::parse_from_rfc3339(&start_str)
                .map(|d| d.with_timezone(&chrono::Utc))
                .unwrap_or(now);
            let end_time = chrono::DateTime::parse_from_rfc3339(&end_str)
                .map(|d| d.with_timezone(&chrono::Utc))
                .unwrap_or(now);
            let minutes_until = if start_time > now {
                Some((start_time - now).num_minutes())
            } else {
                None
            };
            EventDisplay {
                gcal_id,
                title,
                start_time,
                end_time,
                location,
                attendees_count,
                color,
                is_all_day,
                minutes_until,
            }
        })
        .collect();

    Ok(events)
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
