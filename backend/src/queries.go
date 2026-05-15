package main

import (
	"context"
	"fmt"
	"math"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func roundToPrecision(value *float64, precision int) *float64 {
	if value == nil {
		return nil
	}
	factor := math.Pow(10, float64(precision))
	rounded := math.Round(*value*factor) / factor
	return &rounded
}

func getLatestWeather(ctx context.Context, pool *pgxpool.Pool) (*WeatherLatestDto, error) {
	row := pool.QueryRow(ctx, `
		SELECT date, temp_c, temp_in_c, humidity, humidity_in, daily_rain_mm
		FROM weather
		ORDER BY date DESC
		LIMIT 1
	`)

	var date time.Time
	var tempC, tempInC, humidity, humidityIn, dailyRainMm *float64

	err := row.Scan(&date, &tempC, &tempInC, &humidity, &humidityIn, &dailyRainMm)
	if err != nil {
		return nil, err
	}

	startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
	endOfDay := time.Date(date.Year(), date.Month(), date.Day(), 23, 59, 59, 999999999, date.Location())

	minTemp, minTempAt, err := getMinValue(ctx, pool, "temp_c", startOfDay, endOfDay)
	if err != nil {
		return nil, err
	}
	maxTemp, maxTempAt, err := getMaxValue(ctx, pool, "temp_c", startOfDay, endOfDay)
	if err != nil {
		return nil, err
	}

	return &WeatherLatestDto{
		Date:           date,
		TempC:          roundToPrecision(tempC, 1),
		TempInC:        roundToPrecision(tempInC, 1),
		Humidity:       humidity,
		HumidityIn:     humidityIn,
		DailyRainMm:    dailyRainMm,
		DailyMinTemp:   roundToPrecision(minTemp, 1),
		DailyMinTempAt: minTempAt,
		DailyMaxTemp:   roundToPrecision(maxTemp, 1),
		DailyMaxTempAt: maxTempAt,
	}, nil
}

func getMinValue(ctx context.Context, pool *pgxpool.Pool, column string, startDate, endDate time.Time) (*float64, *time.Time, error) {
	row := pool.QueryRow(ctx, `
		SELECT `+column+`, date
		FROM weather
		WHERE date >= $1 AND date <= $2
		ORDER BY `+column+` ASC NULLS FIRST
		LIMIT 1
	`, startDate, endDate)

	var val *float64
	var date *time.Time
	err := row.Scan(&val, &date)
	if err != nil {
		return nil, nil, err
	}
	return val, date, nil
}

func getMaxValue(ctx context.Context, pool *pgxpool.Pool, column string, startDate, endDate time.Time) (*float64, *time.Time, error) {
	row := pool.QueryRow(ctx, `
		SELECT `+column+`, date
		FROM weather
		WHERE date >= $1 AND date <= $2
		ORDER BY `+column+` DESC NULLS LAST
		LIMIT 1
	`, startDate, endDate)

	var val *float64
	var date *time.Time
	err := row.Scan(&val, &date)
	if err != nil {
		return nil, nil, err
	}
	return val, date, nil
}

func getMonthlyAverages(ctx context.Context, pool *pgxpool.Pool, column string, month int, precision int) ([]ValueByMonthDto, error) {
	rows, err := pool.Query(ctx, `
		SELECT EXTRACT(YEAR FROM date) AS year,
		       ROUND(AVG(`+column+`), $1) AS avg_value
		FROM weather
		WHERE EXTRACT(MONTH FROM date) = $2
		GROUP BY year
		ORDER BY year
	`, precision, month)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []ValueByMonthDto
	for rows.Next() {
		var year int
		var avgValue *float64
		if err := rows.Scan(&year, &avgValue); err != nil {
			return nil, err
		}
		results = append(results, ValueByMonthDto{Year: year, Value: avgValue})
	}
	return results, rows.Err()
}

func getMonthlyRain(ctx context.Context, pool *pgxpool.Pool, month int) ([]ValueByMonthDto, error) {
	rows, err := pool.Query(ctx, `
		SELECT EXTRACT(YEAR FROM date) AS year,
		       MAX(monthly_rain_mm) AS monthly_rain_mm
		FROM weather
		WHERE EXTRACT(MONTH FROM date) = $1
		GROUP BY year
		ORDER BY year
	`, month)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []ValueByMonthDto
	for rows.Next() {
		var year int
		var rain *float64
		if err := rows.Scan(&year, &rain); err != nil {
			return nil, err
		}
		results = append(results, ValueByMonthDto{Year: year, Value: roundToPrecision(rain, 1)})
	}
	return results, rows.Err()
}

func getWeatherDataYears(ctx context.Context, pool *pgxpool.Pool) ([]int, error) {
	rows, err := pool.Query(ctx, `
		SELECT DISTINCT EXTRACT(YEAR FROM date) AS year
		FROM weather
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var years []int
	for rows.Next() {
		var year int
		if err := rows.Scan(&year); err != nil {
			return nil, err
		}
		years = append(years, year)
	}
	return years, rows.Err()
}

func getAvgTempsByYear(ctx context.Context, pool *pgxpool.Pool, year int) ([]ValueByYearDto, error) {
	rows, err := pool.Query(ctx, `
		SELECT EXTRACT(MONTH FROM date) AS month,
		       AVG(temp_c) AS avg_temp
		FROM weather
		WHERE EXTRACT(YEAR FROM date) = $1
		GROUP BY month
		ORDER BY month
	`, year)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var results []ValueByYearDto
	for rows.Next() {
		var month int
		var avgTemp *float64
		if err := rows.Scan(&month, &avgTemp); err != nil {
			return nil, err
		}
		results = append(results, ValueByYearDto{Month: month, Value: roundToPrecision(avgTemp, 1)})
	}
	return results, rows.Err()
}

func getWeatherLogs(ctx context.Context, pool *pgxpool.Pool, startDate, endDate *time.Time, page, pageSize int) (*PaginatedResponse[WeatherLogDto], error) {
	// Build count query
	countQuery := "SELECT COUNT(*) FROM weather_log WHERE 1=1"
	dataQuery := "SELECT id, created_at, level, log_message FROM weather_log WHERE 1=1"
	var args []any
	argIdx := 1

	if startDate != nil {
		countQuery += ` AND created_at >= $` + itoa(argIdx)
		dataQuery += ` AND created_at >= $` + itoa(argIdx)
		args = append(args, *startDate)
		argIdx++
	}
	if endDate != nil {
		countQuery += ` AND created_at <= $` + itoa(argIdx)
		dataQuery += ` AND created_at <= $` + itoa(argIdx)
		args = append(args, *endDate)
		argIdx++
	}

	var total int
	err := pool.QueryRow(ctx, countQuery, args...).Scan(&total)
	if err != nil {
		return nil, err
	}

	totalPages := (total + pageSize - 1) / pageSize
	offset := (page - 1) * pageSize

	dataQuery += ` ORDER BY created_at DESC OFFSET $` + itoa(argIdx) + ` LIMIT $` + itoa(argIdx+1)
	dataArgs := append(args, offset, pageSize)

	rows, err := pool.Query(ctx, dataQuery, dataArgs...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var logs []WeatherLogDto
	for rows.Next() {
		var log WeatherLogDto
		if err := rows.Scan(&log.ID, &log.CreatedAt, &log.Level, &log.LogMessage); err != nil {
			return nil, err
		}
		logs = append(logs, log)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if logs == nil {
		logs = []WeatherLogDto{}
	}

	return &PaginatedResponse[WeatherLogDto]{
		Data:       logs,
		Total:      total,
		Page:       page,
		PageSize:   pageSize,
		TotalPages: totalPages,
	}, nil
}

func itoa(i int) string {
	return fmt.Sprintf("%d", i)
}

func getInboundMessages(ctx context.Context, pool *pgxpool.Pool, startDate, endDate *time.Time, page, pageSize int) (*PaginatedResponse[InboundMessageDto], error) {
	countQuery := "SELECT COUNT(*) FROM inbound_message WHERE 1=1"
	dataQuery := `SELECT im.id, im.created_at, COUNT(wl.id) as error_count
		FROM inbound_message im
		LEFT JOIN weather_log wl ON wl.inbound_message_id = im.id
		WHERE 1=1`
	var args []any
	argIdx := 1

	if startDate != nil {
		countQuery += ` AND created_at >= $` + itoa(argIdx)
		dataQuery += ` AND im.created_at >= $` + itoa(argIdx)
		args = append(args, *startDate)
		argIdx++
	}
	if endDate != nil {
		countQuery += ` AND created_at <= $` + itoa(argIdx)
		dataQuery += ` AND im.created_at <= $` + itoa(argIdx)
		args = append(args, *endDate)
		argIdx++
	}

	var total int
	err := pool.QueryRow(ctx, countQuery, args...).Scan(&total)
	if err != nil {
		return nil, err
	}

	totalPages := (total + pageSize - 1) / pageSize
	offset := (page - 1) * pageSize

	dataQuery += ` GROUP BY im.id ORDER BY im.created_at DESC OFFSET $` + itoa(argIdx) + ` LIMIT $` + itoa(argIdx+1)
	dataArgs := append(args, offset, pageSize)

	rows, err := pool.Query(ctx, dataQuery, dataArgs...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var messages []InboundMessageDto
	for rows.Next() {
		var msg InboundMessageDto
		if err := rows.Scan(&msg.ID, &msg.CreatedAt, &msg.ErrorCount); err != nil {
			return nil, err
		}
		messages = append(messages, msg)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if messages == nil {
		messages = []InboundMessageDto{}
	}

	return &PaginatedResponse[InboundMessageDto]{
		Data:       messages,
		Total:      total,
		Page:       page,
		PageSize:   pageSize,
		TotalPages: totalPages,
	}, nil
}

func getInboundMessageDetail(ctx context.Context, pool *pgxpool.Pool, id int) (*InboundMessageDetailDto, error) {
	var detail InboundMessageDetailDto
	err := pool.QueryRow(ctx, `SELECT id, message, created_at FROM inbound_message WHERE id = $1`, id).
		Scan(&detail.ID, &detail.Message, &detail.CreatedAt)
	if err != nil {
		return nil, err
	}

	rows, err := pool.Query(ctx,
		`SELECT id, created_at, level, log_message FROM weather_log WHERE inbound_message_id = $1 ORDER BY created_at`, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	detail.Errors = []WeatherLogDto{}
	for rows.Next() {
		var log WeatherLogDto
		if err := rows.Scan(&log.ID, &log.CreatedAt, &log.Level, &log.LogMessage); err != nil {
			return nil, err
		}
		detail.Errors = append(detail.Errors, log)
	}

	return &detail, rows.Err()
}

func getUserByUsername(ctx context.Context, pool *pgxpool.Pool, username string) (*User, error) {
	var user User
	err := pool.QueryRow(ctx,
		`SELECT id, username, password_hash FROM users WHERE username = $1`, username).
		Scan(&user.ID, &user.Username, &user.PasswordHash)
	if err != nil {
		return nil, err
	}
	return &user, nil
}
