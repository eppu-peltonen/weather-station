-- +goose Up
-- +goose StatementBegin
CREATE TABLE IF NOT EXISTS weather (
    id INTEGER PRIMARY KEY,
    date_utc INTEGER,
    temp_c REAL,
    humidity INTEGER,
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
    humidity_in INTEGER,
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

CREATE TABLE IF NOT EXISTS weather_log (
    id INTEGER PRIMARY KEY,
    created_at DATETIME NOT NULL DEFAULT (datetime('now')),
    log_message TEXT
);

CREATE INDEX IF NOT EXISTS weather_log_created_at_idx ON weather_log (created_at);
-- +goose StatementEnd

-- +goose Down
-- +goose StatementBegin
DROP TABLE IF EXISTS weather_log;
DROP TABLE IF EXISTS weather;
-- +goose StatementEnd
