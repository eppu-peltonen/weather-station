-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS weather (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date_utc INTEGER,
    temp_c REAL,
    humidity REAL,
    wind_speed_kph REAL,
    wind_gust_kph REAL,
    max_daily_gust_kph REAL,
    wind_dir INTEGER,
    wind_dir_avg10m INTEGER,
    uv INTEGER,
    solar_radiation REAL,
    hourly_rain_mm REAL,
    event_rain_mm REAL,
    daily_rain_mm REAL,
    weekly_rain_mm REAL,
    monthly_rain_mm REAL,
    yearly_rain_mm REAL,
    batt_out INTEGER,
    temp_in_c REAL,
    humidity_in REAL,
    barom_rel_in REAL,
    barom_abs_in REAL,
    batt_in INTEGER,
    feels_like REAL,
    feels_like_in REAL,
    dew_point REAL,
    dew_point_in REAL,
    last_rain DATETIME,
    date DATETIME NOT NULL UNIQUE,
    pass TEXT,
    loc TEXT,
    created_at DATETIME NOT NULL DEFAULT (datetime('now')),
    updated_at DATETIME DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS weather_date_idx ON weather (date);

CREATE TABLE IF NOT EXISTS inbound_message (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT,
    created_at DATETIME NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS inbound_message_created_at_idx ON inbound_message (created_at);

CREATE TABLE IF NOT EXISTS weather_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at DATETIME NOT NULL DEFAULT (datetime('now')),
    level TEXT NOT NULL DEFAULT 'error',
    log_message TEXT,
    inbound_message_id INTEGER REFERENCES inbound_message(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS weather_log_created_at_idx ON weather_log (created_at);

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL
);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS weather_log;
DROP TABLE IF EXISTS weather;
DROP TABLE IF EXISTS inbound_message;
-- +goose StatementEnd
