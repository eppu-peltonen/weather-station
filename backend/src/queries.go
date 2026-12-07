package main

import (
	"context"
	"database/sql"
	"math"
	"time"

	dbpkg "weather-station/api/db"
)

func roundToPrecision(value *float64, precision int) *float64 {
	if value == nil {
		return nil
	}
	factor := math.Pow(10, float64(precision))
	rounded := math.Round(*value*factor) / factor
	return &rounded
}

func nullableFloat(nf sql.NullFloat64) *float64 {
	if !nf.Valid {
		return nil
	}
	return &nf.Float64
}

func nullableTime(nt time.Time) *time.Time {
	return &nt
}

func timeToNullable(t *time.Time) interface{} {
	if t == nil {
		return nil
	}
	return t.UTC().Format(time.RFC3339)
}

func getLatestWeather(ctx context.Context, db *sql.DB) (*WeatherLatestDto, error) {
	q := dbpkg.New(db)

	row, err := q.GetLatestWeather(ctx)
	if err != nil {
		return nil, err
	}

	startOfDay := time.Date(row.Date.Year(), row.Date.Month(), row.Date.Day(), 0, 0, 0, 0, row.Date.Location())
	endOfDay := time.Date(row.Date.Year(), row.Date.Month(), row.Date.Day(), 23, 59, 59, 999999999, row.Date.Location())

	minRow, err := q.GetDailyMinTempC(ctx, dbpkg.GetDailyMinTempCParams{
		Date:   startOfDay,
		Date_2: endOfDay,
	})
	if err != nil {
		return nil, err
	}

	maxRow, err := q.GetDailyMaxTempC(ctx, dbpkg.GetDailyMaxTempCParams{
		Date:   startOfDay,
		Date_2: endOfDay,
	})
	if err != nil {
		return nil, err
	}

	minTemp := nullableFloat(minRow.TempC)
	maxTemp := nullableFloat(maxRow.TempC)

	return &WeatherLatestDto{
		Date:           row.Date,
		TempC:          roundToPrecision(nullableFloat(row.TempC), 1),
		TempInC:        roundToPrecision(nullableFloat(row.TempInC), 1),
		Humidity:       nullableFloat(row.Humidity),
		HumidityIn:     nullableFloat(row.HumidityIn),
		DailyRainMm:    nullableFloat(row.DailyRainMm),
		DailyMinTemp:   roundToPrecision(minTemp, 1),
		DailyMinTempAt: nullableTime(minRow.Date),
		DailyMaxTemp:   roundToPrecision(maxTemp, 1),
		DailyMaxTempAt: nullableTime(maxRow.Date),
	}, nil
}

func getMonthlyAverages(ctx context.Context, db *sql.DB, column string, month int) ([]ValueByMonthDto, error) {
	q := dbpkg.New(db)
	var results []ValueByMonthDto

	switch column {
	case "temp_c":
		rows, err := q.GetMonthlyAvgTemps(ctx, int64(month))
		if err != nil {
			return nil, err
		}
		for _, r := range rows {
			v := r.AvgValue
			results = append(results, ValueByMonthDto{Year: int(r.Year), Value: &v})
		}
	case "temp_in_c":
		rows, err := q.GetMonthlyAvgIndoorTemps(ctx, int64(month))
		if err != nil {
			return nil, err
		}
		for _, r := range rows {
			v := r.AvgValue
			results = append(results, ValueByMonthDto{Year: int(r.Year), Value: &v})
		}
	}

	return results, nil
}

func getMonthlyRain(ctx context.Context, db *sql.DB, month int) ([]ValueByMonthDto, error) {
	q := dbpkg.New(db)

	rows, err := q.GetMonthlyRain(ctx, int64(month))
	if err != nil {
		return nil, err
	}

	var results []ValueByMonthDto
	for _, r := range rows {
		var v *float64
		if r.MonthlyRainMm != nil {
			if f, ok := r.MonthlyRainMm.(float64); ok {
				v = roundToPrecision(&f, 1)
			}
		}
		results = append(results, ValueByMonthDto{Year: int(r.Year), Value: v})
	}
	return results, nil
}

func getWeatherDataYears(ctx context.Context, db *sql.DB) ([]int, error) {
	q := dbpkg.New(db)

	years64, err := q.GetWeatherDataYears(ctx)
	if err != nil {
		return nil, err
	}

	years := make([]int, len(years64))
	for i, y := range years64 {
		years[i] = int(y)
	}
	return years, nil
}

func getAvgTempsByYear(ctx context.Context, db *sql.DB, year int) ([]ValueByYearDto, error) {
	q := dbpkg.New(db)

	rows, err := q.GetAvgTempsByYear(ctx, int64(year))
	if err != nil {
		return nil, err
	}

	results := make([]ValueByYearDto, len(rows))
	for i, r := range rows {
		v := r.AvgTemp
		results[i] = ValueByYearDto{Month: int(r.Month), Value: &v}
	}
	return results, nil
}

func getWeatherLogs(ctx context.Context, db *sql.DB, startDate, endDate *time.Time, page, pageSize int) (*PaginatedResponse[WeatherLogDto], error) {
	q := dbpkg.New(db)

	params := dbpkg.CountWeatherLogsParams{
		StartDate: timeToNullable(startDate),
		EndDate:   timeToNullable(endDate),
	}

	total64, err := q.CountWeatherLogs(ctx, params)
	if err != nil {
		return nil, err
	}
	total := int(total64)
	totalPages := (total + pageSize - 1) / pageSize
	offset := (page - 1) * pageSize

	rows, err := q.GetWeatherLogs(ctx, dbpkg.GetWeatherLogsParams{
		StartDate: timeToNullable(startDate),
		EndDate:   timeToNullable(endDate),
		Offset:    int64(offset),
		Limit:     int64(pageSize),
	})
	if err != nil {
		return nil, err
	}

	logs := make([]WeatherLogDto, len(rows))
	for i, r := range rows {
		var msg *string
		if r.LogMessage.Valid {
			msg = &r.LogMessage.String
		}
		logs[i] = WeatherLogDto{
			ID:         int(r.ID),
			CreatedAt:  r.CreatedAt,
			Level:      r.Level,
			LogMessage: msg,
		}
	}

	return &PaginatedResponse[WeatherLogDto]{
		Data:       logs,
		Total:      total,
		Page:       page,
		PageSize:   pageSize,
		TotalPages: totalPages,
	}, nil
}

func getInboundMessages(ctx context.Context, db *sql.DB, startDate, endDate *time.Time, page, pageSize int) (*PaginatedResponse[InboundMessageDto], error) {
	q := dbpkg.New(db)

	total64, err := q.CountInboundMessages(ctx, dbpkg.CountInboundMessagesParams{
		StartDate: timeToNullable(startDate),
		EndDate:   timeToNullable(endDate),
	})
	if err != nil {
		return nil, err
	}
	total := int(total64)
	totalPages := (total + pageSize - 1) / pageSize
	offset := (page - 1) * pageSize

	rows, err := q.GetInboundMessages(ctx, dbpkg.GetInboundMessagesParams{
		StartDate: timeToNullable(startDate),
		EndDate:   timeToNullable(endDate),
		Offset:    int64(offset),
		Limit:     int64(pageSize),
	})
	if err != nil {
		return nil, err
	}

	messages := make([]InboundMessageDto, len(rows))
	for i, r := range rows {
		messages[i] = InboundMessageDto{
			ID:         int(r.ID),
			CreatedAt:  r.CreatedAt,
			ErrorCount: int(r.ErrorCount),
		}
	}

	return &PaginatedResponse[InboundMessageDto]{
		Data:       messages,
		Total:      total,
		Page:       page,
		PageSize:   pageSize,
		TotalPages: totalPages,
	}, nil
}

func getInboundMessageDetail(ctx context.Context, db *sql.DB, id int) (*InboundMessageDetailDto, error) {
	q := dbpkg.New(db)

	msg, err := q.GetInboundMessageByID(ctx, int64(id))
	if err != nil {
		return nil, err
	}

	var message *string
	if msg.Message.Valid {
		message = &msg.Message.String
	}

	detail := &InboundMessageDetailDto{
		ID:        int(msg.ID),
		Message:   message,
		CreatedAt: msg.CreatedAt,
		Errors:    []WeatherLogDto{},
	}

	logRows, err := q.GetWeatherLogsByMessageID(ctx, sql.NullInt64{Int64: int64(id), Valid: true})
	if err != nil {
		return nil, err
	}

	for _, r := range logRows {
		var logMsg *string
		if r.LogMessage.Valid {
			logMsg = &r.LogMessage.String
		}
		detail.Errors = append(detail.Errors, WeatherLogDto{
			ID:         int(r.ID),
			CreatedAt:  r.CreatedAt,
			Level:      r.Level,
			LogMessage: logMsg,
		})
	}

	return detail, nil
}

func getUserByUsername(ctx context.Context, db *sql.DB, username string) (*User, error) {
	q := dbpkg.New(db)

	u, err := q.GetUserByUsername(ctx, username)
	if err != nil {
		return nil, err
	}

	return &User{
		ID:           int(u.ID),
		Username:     u.Username,
		PasswordHash: u.PasswordHash,
	}, nil
}
