package main

import (
	"context"
	"database/sql"
	"database/sql/driver"
	"fmt"
	"strings"
	"time"

	"weather-station/integration/weather"
)

// fillColumn is one stored column together with the value the history endpoint returned for it.
type fillColumn struct {
	name  string
	value driver.Valuer
}

// fillableColumns lists the columns the history record has a value for. date, date_utc,
// pass and loc are identity or bookkeeping, not weather values, so they are never filled.
func fillableColumns(p weather.InsertWeatherParams) []fillColumn {
	all := []fillColumn{
		{"temp_c", p.TempC}, {"humidity", p.Humidity},
		{"wind_speed_kph", p.WindSpeedKph}, {"wind_gust_kph", p.WindGustKph},
		{"max_daily_gust_kph", p.MaxDailyGustKph}, {"wind_dir", p.WindDir},
		{"wind_dir_avg10m", p.WindDirAvg10m}, {"uv", p.Uv},
		{"solar_radiation", p.SolarRadiation}, {"hourly_rain_mm", p.HourlyRainMm},
		{"event_rain_mm", p.EventRainMm}, {"daily_rain_mm", p.DailyRainMm},
		{"weekly_rain_mm", p.WeeklyRainMm}, {"monthly_rain_mm", p.MonthlyRainMm},
		{"yearly_rain_mm", p.YearlyRainMm}, {"batt_out", p.BattOut},
		{"temp_in_c", p.TempInC}, {"humidity_in", p.HumidityIn},
		{"barom_rel_in", p.BaromRelIn}, {"barom_abs_in", p.BaromAbsIn},
		{"batt_in", p.BattIn}, {"feels_like", p.FeelsLike},
		{"feels_like_in", p.FeelsLikeIn}, {"dew_point", p.DewPoint},
		{"dew_point_in", p.DewPointIn}, {"last_rain", p.LastRain},
	}
	var present []fillColumn
	for _, c := range all {
		if v, err := c.value.Value(); err == nil && v != nil {
			present = append(present, c)
		}
	}
	return present
}

// backfillStore reads and updates existing weather rows; it never inserts.
type backfillStore struct {
	db *sql.DB
}

// fill sets the empty columns of the row with the record's date_utc from the record and
// reports whether the row had any. With dryRun it only reports. Set values are kept.
func (s backfillStore) fill(ctx context.Context, p weather.InsertWeatherParams, dryRun bool) (bool, error) {
	cols := fillableColumns(p)
	if !p.DateUtc.Valid || len(cols) == 0 {
		return false, nil
	}
	empty := make([]string, len(cols))
	sets := make([]string, len(cols))
	args := make([]any, 0, len(cols)+1)
	for i, c := range cols {
		empty[i] = c.name + " IS NULL"
		sets[i] = c.name + " = COALESCE(" + c.name + ", ?)"
		args = append(args, c.value)
	}
	where := " WHERE date_utc = ? AND (" + strings.Join(empty, " OR ") + ")"

	if dryRun {
		var n int
		err := s.db.QueryRowContext(ctx, "SELECT COUNT(*) FROM weather"+where, p.DateUtc.Int64).Scan(&n)
		return n > 0, err
	}
	res, err := s.db.ExecContext(ctx, "UPDATE weather SET "+strings.Join(sets, ", ")+where,
		append(args, p.DateUtc.Int64)...)
	if err != nil {
		return false, err
	}
	n, err := res.RowsAffected()
	return n > 0, err
}

// emptyUVSince returns the times of rows at or after since that still have no uv, oldest first.
func (s backfillStore) emptyUVSince(ctx context.Context, since time.Time) ([]time.Time, error) {
	rows, err := s.db.QueryContext(ctx,
		"SELECT date_utc FROM weather WHERE date_utc >= ? AND uv IS NULL ORDER BY date_utc", since.UnixMilli())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var times []time.Time
	for rows.Next() {
		var ms int64
		if err := rows.Scan(&ms); err != nil {
			return nil, fmt.Errorf("scan date_utc: %w", err)
		}
		times = append(times, time.UnixMilli(ms).UTC())
	}
	return times, rows.Err()
}
