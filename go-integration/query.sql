-- name: GetLatestWeather :one
SELECT temp_c FROM weather ORDER BY date DESC LIMIT 1;