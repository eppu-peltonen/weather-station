-- name: GetLatestWeather :one
SELECT date, temp_c, temp_in_c, humidity, humidity_in, daily_rain_mm
FROM weather
ORDER BY date DESC
LIMIT 1;

-- name: GetDailyMinTempC :one
SELECT temp_c, date
FROM weather
WHERE date >= ? AND date <= ?
ORDER BY temp_c ASC
LIMIT 1;

-- name: GetDailyMaxTempC :one
SELECT temp_c, date
FROM weather
WHERE date >= ? AND date <= ?
ORDER BY temp_c DESC
LIMIT 1;

-- name: GetMonthlyAvgTemps :many
SELECT
    CAST(strftime('%Y', date) AS INTEGER) AS year,
    ROUND(AVG(temp_c), 1) AS avg_value
FROM weather
WHERE CAST(strftime('%m', date) AS INTEGER) = CAST(? AS INTEGER)
GROUP BY year
ORDER BY year;

-- name: GetMonthlyAvgIndoorTemps :many
SELECT
    CAST(strftime('%Y', date) AS INTEGER) AS year,
    ROUND(AVG(temp_in_c), 1) AS avg_value
FROM weather
WHERE CAST(strftime('%m', date) AS INTEGER) = CAST(? AS INTEGER)
GROUP BY year
ORDER BY year;

-- name: GetMonthlyRain :many
SELECT
    CAST(strftime('%Y', date) AS INTEGER) AS year,
    MAX(monthly_rain_mm) AS monthly_rain_mm
FROM weather
WHERE CAST(strftime('%m', date) AS INTEGER) = CAST(? AS INTEGER)
GROUP BY year
ORDER BY year;

-- name: GetWeatherDataYears :many
SELECT DISTINCT CAST(strftime('%Y', date) AS INTEGER) AS year
FROM weather
ORDER BY year;

-- name: GetAvgTempsByYear :many
SELECT
    CAST(strftime('%m', date) AS INTEGER) AS month,
    ROUND(AVG(temp_c), 1) AS avg_temp
FROM weather
WHERE CAST(strftime('%Y', date) AS INTEGER) = CAST(? AS INTEGER)
GROUP BY month
ORDER BY month;

-- name: CountWeatherLogs :one
SELECT COUNT(*) FROM weather_log
WHERE (sqlc.narg('start_date') IS NULL OR created_at >= sqlc.narg('start_date'))
  AND (sqlc.narg('end_date') IS NULL OR created_at <= sqlc.narg('end_date'));

-- name: GetWeatherLogs :many
SELECT id, created_at, level, log_message
FROM weather_log
WHERE (sqlc.narg('start_date') IS NULL OR created_at >= sqlc.narg('start_date'))
  AND (sqlc.narg('end_date') IS NULL OR created_at <= sqlc.narg('end_date'))
ORDER BY created_at DESC
LIMIT sqlc.arg('limit') OFFSET sqlc.arg('offset');

-- name: CountInboundMessages :one
SELECT COUNT(*) FROM inbound_message
WHERE (sqlc.narg('start_date') IS NULL OR created_at >= sqlc.narg('start_date'))
  AND (sqlc.narg('end_date') IS NULL OR created_at <= sqlc.narg('end_date'));

-- name: GetInboundMessages :many
SELECT
    im.id,
    im.created_at,
    COUNT(wl.id) AS error_count
FROM inbound_message im
LEFT JOIN weather_log wl ON wl.inbound_message_id = im.id
WHERE (sqlc.narg('start_date') IS NULL OR im.created_at >= sqlc.narg('start_date'))
  AND (sqlc.narg('end_date') IS NULL OR im.created_at <= sqlc.narg('end_date'))
GROUP BY im.id
ORDER BY im.created_at DESC
LIMIT sqlc.arg('limit') OFFSET sqlc.arg('offset');

-- name: GetInboundMessageByID :one
SELECT id, message, created_at FROM inbound_message WHERE id = ?;

-- name: GetWeatherLogsByMessageID :many
SELECT id, created_at, level, log_message
FROM weather_log
WHERE inbound_message_id = ?
ORDER BY created_at;

-- name: GetUserByUsername :one
SELECT id, username, password_hash FROM users WHERE username = ?;
