-- AURA v0.1.0 — Initial SQLite Schema
-- This file is embedded in the Tauri binary via include_str!()

PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS cached_emails (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    gmail_id      TEXT NOT NULL UNIQUE,
    sender_name   TEXT NOT NULL DEFAULT '',
    sender_email  TEXT NOT NULL DEFAULT '',
    subject       TEXT NOT NULL DEFAULT '(no subject)',
    snippet       TEXT NOT NULL DEFAULT '',
    timestamp     TEXT NOT NULL,
    is_read       INTEGER NOT NULL DEFAULT 0,
    label         TEXT NOT NULL DEFAULT 'INBOX',
    synced_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS cached_events (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    gcal_id         TEXT NOT NULL UNIQUE,
    title           TEXT NOT NULL,
    start_time      TEXT NOT NULL,
    end_time        TEXT NOT NULL,
    location        TEXT,
    attendees_count INTEGER NOT NULL DEFAULT 0,
    color           TEXT,
    is_all_day      INTEGER NOT NULL DEFAULT 0,
    synced_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS recent_files (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    file_path     TEXT NOT NULL UNIQUE,
    file_name     TEXT NOT NULL,
    file_type     TEXT NOT NULL DEFAULT 'unknown',
    last_modified TEXT NOT NULL,
    last_accessed TEXT NOT NULL,
    is_pinned     INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_recent_files_accessed ON recent_files(last_accessed DESC);

CREATE TABLE IF NOT EXISTS projects (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    status          TEXT NOT NULL DEFAULT 'Active',
    progress        INTEGER NOT NULL DEFAULT 0,
    last_activity   TEXT NOT NULL,
    directory_path  TEXT,
    url             TEXT,
    display_order   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
    key     TEXT PRIMARY KEY,
    value   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS panel_layouts (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    panel_id      TEXT NOT NULL UNIQUE,
    x             REAL NOT NULL DEFAULT 0,
    y             REAL NOT NULL DEFAULT 0,
    width         REAL NOT NULL DEFAULT 320,
    height        REAL NOT NULL DEFAULT 420,
    is_visible    INTEGER NOT NULL DEFAULT 1,
    is_collapsed  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS monitor_configs (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    config_hash       TEXT NOT NULL UNIQUE,
    monitor_data_json TEXT NOT NULL,
    created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS virtual_desktop_profiles (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    desktop_id        TEXT NOT NULL,
    profile_name      TEXT NOT NULL,
    panel_config_json TEXT NOT NULL DEFAULT '{}',
    monitor_config_id INTEGER,
    FOREIGN KEY (monitor_config_id) REFERENCES monitor_configs(id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vdp_desktop_monitor
    ON virtual_desktop_profiles(desktop_id, COALESCE(monitor_config_id, -1));

CREATE TABLE IF NOT EXISTS display_profiles (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    name                  TEXT NOT NULL UNIQUE,
    monitor_config_id     INTEGER,
    desktop_profiles_json TEXT,
    is_active             INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (monitor_config_id) REFERENCES monitor_configs(id) ON DELETE SET NULL
);

INSERT OR IGNORE INTO settings (key, value) VALUES
    ('google_client_id', ''),
    ('google_client_secret', ''),
    ('weather_api_key', ''),
    ('weather_city', 'Manila'),
    ('virtual_desktop_mode', 'All'),
    ('active_display_profile', 'default'),
    ('hud_opacity', '1.0'),
    ('three_js_enabled', 'true'),
    ('particle_count', '300'),
    ('autostart_enabled', 'false'),
    ('watch_paths', '[]');

INSERT OR IGNORE INTO display_profiles (name, is_active) VALUES ('default', 1);
INSERT OR IGNORE INTO display_profiles (name, is_active) VALUES ('Office Setup', 0);
INSERT OR IGNORE INTO display_profiles (name, is_active) VALUES ('Laptop Only', 0);
INSERT OR IGNORE INTO display_profiles (name, is_active) VALUES ('Focus Mode', 0);
INSERT OR IGNORE INTO display_profiles (name, is_active) VALUES ('Presentation Mode', 0);
