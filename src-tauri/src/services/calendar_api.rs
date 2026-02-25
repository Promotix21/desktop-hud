use anyhow::{anyhow, Result};
use reqwest::Client;
use serde::Deserialize;
use chrono::{DateTime, Duration, Utc};

use crate::db::models::EventDisplay;

// ============================================
// Google Calendar API types
// ============================================
#[derive(Debug, Deserialize)]
struct EventListResponse {
    items: Option<Vec<CalendarEvent>>,
}

#[derive(Debug, Deserialize)]
struct CalendarEvent {
    id: String,
    summary: Option<String>,
    start: Option<EventDateTime>,
    end: Option<EventDateTime>,
    location: Option<String>,
    attendees: Option<Vec<Attendee>>,
    #[serde(rename = "colorId")]
    color_id: Option<String>,
}

#[derive(Debug, Deserialize)]
struct EventDateTime {
    #[serde(rename = "dateTime")]
    date_time: Option<String>,
    date: Option<String>,  // For all-day events
}

#[derive(Debug, Deserialize)]
struct Attendee {
    #[allow(dead_code)]
    email: Option<String>,
}

// ============================================
// Fetch calendar events for next N days
// ============================================
pub async fn fetch_events(
    client: &Client,
    access_token: &str,
    lookahead_days: i64,
) -> Result<Vec<EventDisplay>> {
    let now = Utc::now();
    let time_min = now.to_rfc3339();
    let time_max = (now + Duration::days(lookahead_days)).to_rfc3339();

    let resp = client
        .get("https://www.googleapis.com/calendar/v3/calendars/primary/events")
        .bearer_auth(access_token)
        .query(&[
            ("timeMin", time_min.as_str()),
            ("timeMax", time_max.as_str()),
            ("singleEvents", "true"),
            ("orderBy", "startTime"),
            ("maxResults", "50"),
        ])
        .send()
        .await?;

    if resp.status() == 401 {
        return Err(anyhow!("UNAUTHORIZED"));
    }
    if !resp.status().is_success() {
        return Err(anyhow!("Calendar fetch failed: {}", resp.status()));
    }

    let list: EventListResponse = resp.json().await?;
    let items = list.items.unwrap_or_default();

    let events = items
        .into_iter()
        .filter_map(|ev| parse_event(ev, &now))
        .collect();

    Ok(events)
}

fn parse_event(ev: CalendarEvent, now: &DateTime<Utc>) -> Option<EventDisplay> {
    let start_dt = ev.start.as_ref()?;
    let end_dt = ev.end.as_ref()?;

    let (start_time, is_all_day) = if let Some(dt) = &start_dt.date_time {
        (DateTime::parse_from_rfc3339(dt).ok()?.with_timezone(&Utc), false)
    } else if let Some(d) = &start_dt.date {
        // All-day event — use midnight UTC
        let naive = chrono::NaiveDate::parse_from_str(d, "%Y-%m-%d").ok()?;
        let dt = naive.and_hms_opt(0, 0, 0)?.and_utc();
        (dt, true)
    } else {
        return None;
    };

    let end_time = if let Some(dt) = &end_dt.date_time {
        DateTime::parse_from_rfc3339(dt).ok()?.with_timezone(&Utc)
    } else if let Some(d) = &end_dt.date {
        let naive = chrono::NaiveDate::parse_from_str(d, "%Y-%m-%d").ok()?;
        naive.and_hms_opt(23, 59, 59)?.and_utc()
    } else {
        return None;
    };

    let minutes_until = if start_time > *now {
        Some((start_time - *now).num_minutes())
    } else if end_time > *now {
        Some(0) // Currently happening
    } else {
        None
    };

    let color = ev.color_id.as_deref().map(google_color_id_to_hex);

    Some(EventDisplay {
        gcal_id: ev.id,
        title: ev.summary.unwrap_or_else(|| "(No title)".to_string()),
        start_time,
        end_time,
        location: ev.location,
        attendees_count: ev.attendees.as_ref().map(|a| a.len() as i32).unwrap_or(0),
        color: Some(color.unwrap_or_else(|| "#0A84FF".to_string())),
        is_all_day,
        minutes_until,
    })
}

/// Map Google Calendar color IDs to hex values
fn google_color_id_to_hex(color_id: &str) -> String {
    match color_id {
        "1" => "#7986CB",  // Lavender
        "2" => "#33B679",  // Sage
        "3" => "#8E24AA",  // Grape
        "4" => "#E67C73",  // Flamingo
        "5" => "#F6BF26",  // Banana
        "6" => "#F4511E",  // Tangerine
        "7" => "#039BE5",  // Peacock
        "8" => "#616161",  // Graphite
        "9" => "#3F51B5",  // Blueberry
        "10" => "#0B8043", // Basil
        "11" => "#D50000", // Tomato
        _ => "#0A84FF",    // Default blue
    }
    .to_string()
}
