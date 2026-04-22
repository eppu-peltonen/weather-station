CREATE TABLE weather (
    id SERIAL PRIMARY KEY,
    date_utc BIGINT,
    temp_c NUMERIC,
    humidity INTEGER,
    wind_speed_kph NUMERIC,
    wind_gust_kph NUMERIC,
    max_daily_gust_kph NUMERIC,
    wind_dir INTEGER,
    wind_dir_avg10m INTEGER,
    uv INTEGER,
    solar_radiation NUMERIC,
    hourly_rain_mm NUMERIC,
    event_rain_mm NUMERIC,
    daily_rain_mm NUMERIC,
    weekly_rain_mm NUMERIC,
    monthly_rain_mm NUMERIC,
    yearly_rain_mm NUMERIC,
    batt_out INTEGER,
    temp_in_c NUMERIC,
    humidity_in INTEGER,
    barom_rel_in NUMERIC,
    barom_abs_in NUMERIC,
    batt_in INTEGER,
    feels_like NUMERIC,
    feels_like_in NUMERIC,
    dew_point NUMERIC,
    dew_point_in NUMERIC,
    last_rain TIMESTAMP,
    date TIMESTAMP NOT NULL UNIQUE,
    pass VARCHAR(255),
    loc VARCHAR(255),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX weather_date_idx
    ON weather (date);

CREATE TABLE inbound_message (
	id SERIAL PRIMARY KEY,
	message TEXT,
	created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX inbound_message_created_at_idx
	ON inbound_message (created_at);

CREATE TABLE weather_log (
	id SERIAL PRIMARY KEY,
	created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
	level VARCHAR(10) NOT NULL DEFAULT 'error',
	log_message TEXT,
	inbound_message_id INTEGER REFERENCES inbound_message(id) ON DELETE SET NULL
);

CREATE INDEX weather_log_created_at_idx
	ON weather_log (created_at);