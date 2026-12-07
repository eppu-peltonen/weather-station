package main

import (
	"context"
	"database/sql"
	"strings"
	"time"

	"weather-station/api/localday"
)

// dayKey is the daily_summary key of a local day, for example 2026-12-05.
func dayKey(day localday.Day) string {
	return time.Date(day.Year, day.Month, day.Day, 0, 0, 0, 0, time.UTC).Format(dayKeyLayout)
}

// summaryRecord is one stored daily_summary row.
type summaryRecord struct {
	Day string
	daySummary
}

// measureHolder receives one measure's columns in the order daySummary.args writes them.
type measureHolder struct {
	min, max, mean *float64
	minAt, maxAt   *int64
}

func (h measureHolder) summary() measureSummary {
	out := measureSummary{Mean: h.mean}
	if h.min != nil && h.minAt != nil {
		out.Min = &extreme{*h.min, *h.minAt}
	}
	if h.max != nil && h.maxAt != nil {
		out.Max = &extreme{*h.max, *h.maxAt}
	}
	return out
}

// loadSummaries reads the rows for the local days fromKey to toKey inclusive, oldest first.
func loadSummaries(ctx context.Context, derived *sql.DB, fromKey, toKey string) ([]summaryRecord, error) {
	names, _ := summaryColumns()
	query := "SELECT day, rows, incomplete, " + strings.Join(names, ", ") + " FROM daily_summary WHERE day >= ? AND day <= ? ORDER BY day"
	rows, err := derived.QueryContext(ctx, query, fromKey, toKey)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []summaryRecord
	for rows.Next() {
		rec, err := scanSummary(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, rec)
	}
	return out, rows.Err()
}

func scanSummary(rows *sql.Rows) (summaryRecord, error) {
	rec := summaryRecord{daySummary: daySummary{Measures: make([]measureSummary, len(metaMeasures))}}
	holders := make([]measureHolder, len(metaMeasures))
	dest := []any{&rec.Day, &rec.Rows, &rec.Incomplete}
	for i, m := range metaMeasures {
		h := &holders[i]
		switch m.name {
		case "wind_dir":
			dest = append(dest, &rec.WindDirMean)
		case "rain":
			dest = append(dest, &rec.RainTotal)
		default:
			dest = append(dest, &h.min, &h.minAt, &h.max, &h.maxAt, &h.mean)
		}
	}
	if err := rows.Scan(dest...); err != nil {
		return rec, err
	}
	for i := range holders {
		rec.Measures[i] = holders[i].summary()
	}
	return rec, nil
}
