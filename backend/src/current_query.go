package main

import (
	"context"
	"database/sql"
	"errors"
	"time"

	"saa-asema/api/helsinki"
)

var errNoWeather = errors.New("weather table has no rows")

// loadCurrentInput reads what buildCurrent needs; the caller sets Now.
func loadCurrentInput(ctx context.Context, db *sql.DB) (currentInput, error) {
	var in currentInput
	var newestMs sql.NullInt64
	var lastRain sql.NullTime
	var rainMonth sql.NullFloat64
	err := db.QueryRowContext(ctx, "SELECT date_utc, last_rain, monthly_rain_mm FROM weather ORDER BY date DESC LIMIT 1").Scan(&newestMs, &lastRain, &rainMonth)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && !newestMs.Valid) {
		return in, errNoWeather
	}
	if err != nil {
		return in, err
	}
	if lastRain.Valid {
		utc := lastRain.Time.UTC()
		in.LastRain = &utc
	}
	if rainMonth.Valid {
		in.RainMonth = &rainMonth.Float64
	}
	if in.DaySamples, err = loadDaySamples(ctx, db, helsinki.DayAt(newestMs.Int64)); err != nil {
		return in, err
	}
	in.PressureThen, err = pressureBefore(ctx, db, newestMs.Int64)
	return in, err
}

// pressureBefore returns the pressure of the newest record at or before 3 hours earlier than
// newestMs, as long as it is no older than pressureChangeSlack beyond that.
func pressureBefore(ctx context.Context, db *sql.DB, newestMs int64) (*float64, error) {
	target := time.UnixMilli(newestMs).Add(-pressureChangeWindow)
	var p sql.NullFloat64
	err := db.QueryRowContext(ctx,
		"SELECT barom_rel_in FROM weather WHERE date <= ? AND date >= ? AND barom_rel_in IS NOT NULL ORDER BY date DESC LIMIT 1",
		helsinki.DateText(target), helsinki.DateText(target.Add(-pressureChangeSlack))).Scan(&p)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && !p.Valid) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &p.Float64, nil
}
