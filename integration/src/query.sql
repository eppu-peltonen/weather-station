-- name: GetLatestWeather :one
SELECT temp_c FROM weather ORDER BY date DESC LIMIT 1;

-- name: GetLatestDate :one
SELECT date FROM weather ORDER BY date DESC LIMIT 1;

-- name: InsertWeather :exec
INSERT INTO weather (
    date_utc,
    temp_c,
    humidity,
    wind_speed_kph,
    wind_gust_kph,
    max_daily_gust_kph,
    wind_dir,
    wind_dir_avg10m,
    uv,
    solar_radiation,
    hourly_rain_mm,
    event_rain_mm,
    daily_rain_mm,
    weekly_rain_mm,
    monthly_rain_mm,
    yearly_rain_mm,
    batt_out,
    temp_in_c,
    humidity_in,
    barom_rel_in,
    barom_abs_in,
    batt_in,
    feels_like,
    feels_like_in,
    dew_point,
    dew_point_in,
    last_rain,
    date,
    pass,
    loc
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
    $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
    $21, $22, $23, $24, $25, $26, $27, $28, $29, $30
);

-- name: InsertWeatherLog :exec
INSERT INTO weather_log (level, log_message, inbound_message_id) VALUES ($1, $2, $3);

-- name: InsertInboundMessage :one
INSERT INTO inbound_message (message) VALUES ($1) RETURNING id;

-- name: CleanupOldInboundMessages :exec
DELETE FROM inbound_message WHERE created_at < NOW() - INTERVAL '7 days';