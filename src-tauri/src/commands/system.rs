use tauri::State;
use crate::AppState;
use crate::db::models::{SystemMetrics, WeatherData};
use crate::services::system_monitor;
use serde::Deserialize;

/// Get current system metrics (CPU, RAM, disk, network)
#[tauri::command]
pub async fn get_system_metrics(state: State<'_, AppState>) -> Result<SystemMetrics, String> {
    let mut sys = state.sysinfo.lock().unwrap();
    Ok(system_monitor::get_metrics(&mut sys))
}

/// Get weather data from OpenWeatherMap
#[tauri::command]
pub async fn get_weather(state: State<'_, AppState>) -> Result<WeatherData, String> {
    // Get API key and city from settings
    let (api_key, city) = {
        let pool = state.db_pool.lock().await;

        let key: Option<String> =
            sqlx::query_scalar("SELECT value FROM settings WHERE key = 'weather_api_key'")
                .fetch_optional(pool.as_ref())
                .await
                .map_err(|e| e.to_string())?;

        let c: Option<String> =
            sqlx::query_scalar("SELECT value FROM settings WHERE key = 'weather_city'")
                .fetch_optional(pool.as_ref())
                .await
                .map_err(|e| e.to_string())?;

        (key.unwrap_or_default(), c.unwrap_or_else(|| "Manila".to_string()))
    };

    if api_key.is_empty() {
        // Return placeholder weather when no API key
        return Ok(WeatherData {
            city: city.clone(),
            temperature: 28.0,
            feels_like: 30.0,
            condition: "Clear".to_string(),
            icon: "01d".to_string(),
            humidity: 65,
            fetched_at: chrono::Utc::now(),
        });
    }

    let url = format!(
        "https://api.openweathermap.org/data/2.5/weather?q={}&units=metric&appid={}",
        city, api_key
    );

    let resp = state
        .http_client
        .get(&url)
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        return Err(format!("Weather API failed: {}", resp.status()));
    }

    let data: OWMResponse = resp.json().await.map_err(|e| e.to_string())?;

    Ok(WeatherData {
        city: data.name,
        temperature: data.main.temp,
        feels_like: data.main.feels_like,
        condition: data
            .weather
            .first()
            .map(|w| w.main.clone())
            .unwrap_or_else(|| "Unknown".to_string()),
        icon: data
            .weather
            .first()
            .map(|w| w.icon.clone())
            .unwrap_or_default(),
        humidity: data.main.humidity,
        fetched_at: chrono::Utc::now(),
    })
}

// ---- OpenWeatherMap response types ----

#[derive(Debug, Deserialize)]
struct OWMResponse {
    name: String,
    main: OWMMain,
    weather: Vec<OWMWeather>,
}

#[derive(Debug, Deserialize)]
struct OWMMain {
    temp: f32,
    feels_like: f32,
    humidity: u32,
}

#[derive(Debug, Deserialize)]
struct OWMWeather {
    main: String,
    icon: String,
}
