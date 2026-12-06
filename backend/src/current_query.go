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
	if err := db.QueryRowContext(ctx, "SELECT MAX(date_utc) FROM weather").Scan(&newestMs); err != nil {
		return in, err
	}
	if !newestMs.Valid {
		return in, errNoWeather
	}
	var err error
	if in.DaySamples, err = loadDaySamples(ctx, db, helsinki.DayAt(newestMs.Int64)); err != nil {
		return in, err
	}
	if in.PressureThen, err = pressureBefore(ctx, db, newestMs.Int64); err != nil {
		return in, err
	}
	in.LastRain, err = lastRainAt(ctx, db, newestMs.Int64)
	return in, err
}

// pressureBefore returns the pressure of the newest record at or before 3 hours earlier than
// newestMs, as long as it is no older than pressureChangeSlack beyond that.
func pressureBefore(ctx context.Context, db *sql.DB, newestMs int64) (*float64, error) {
	target := time.UnixMilli(newestMs).Add(-pressureChangeWindow)
	var p sql.NullFloat64
	err := db.QueryRowContext(ctx,
		"SELECT barom_rel_in FROM weather WHERE date_utc <= ? AND date_utc >= ? AND barom_rel_in IS NOT NULL ORDER BY date_utc DESC LIMIT 1",
		target.UnixMilli(), target.Add(-pressureChangeSlack).UnixMilli()).Scan(&p)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && !p.Valid) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &p.Float64, nil
}

// lastRainAt returns the station's last rain time as stored in the newest record.
func lastRainAt(ctx context.Context, db *sql.DB, newestMs int64) (*time.Time, error) {
	var t sql.NullTime
	if err := db.QueryRowContext(ctx, "SELECT last_rain FROM weather WHERE date_utc = ? LIMIT 1", newestMs).Scan(&t); err != nil {
		return nil, err
	}
	if !t.Valid {
		return nil, nil
	}
	utc := t.Time.UTC()
	return &utc, nil
}
