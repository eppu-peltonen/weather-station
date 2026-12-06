package main

import (
	"context"
	"database/sql"
	"fmt"
	"strings"
	"time"

	"saa-asema/api/helsinki"
)

// The derived store is a second SQLite file owned by the backend. Everything in it can be
// recomputed from the weather table, so deleting the file loses nothing.

const dayKeyLayout = "2006-01-02"

func openDerivedDB(path string) (*sql.DB, error) {
	dsn := path + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to open derived database %s: %w", path, err)
	}
	if _, err := db.Exec(dailySummarySchema()); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("failed to create daily_summary in %s: %w; check that DERIVED_DB_PATH is writable or delete the file to rebuild it", path, err)
	}
	return db, nil
}

// summaryColumns lists the daily_summary columns after day and rows, with their SQL types,
// in the order daySummary.args writes them. Names derive from metaMeasures, so they are safe in SQL.
func summaryColumns() (names, types []string) {
	add := func(name, typ string) { names, types = append(names, name), append(types, typ) }
	for _, m := range metaMeasures {
		switch m.name {
		case "wind_dir":
			add("wind_dir_mean", "REAL")
		case "rain":
			add("rain_total", "REAL")
		default:
			add(m.name+"_min", "REAL")
			add(m.name+"_min_at", "INTEGER")
			add(m.name+"_max", "REAL")
			add(m.name+"_max_at", "INTEGER")
			add(m.name+"_mean", "REAL")
		}
	}
	return names, types
}

func dailySummarySchema() string {
	names, types := summaryColumns()
	cols := []string{"day TEXT PRIMARY KEY", "rows INTEGER NOT NULL"}
	for i := range names {
		cols = append(cols, names[i]+" "+types[i])
	}
	return "CREATE TABLE IF NOT EXISTS daily_summary (" + strings.Join(cols, ", ") + ")"
}

func upsertSummarySQL() string {
	names, _ := summaryColumns()
	all := append([]string{"day", "rows"}, names...)
	marks := strings.TrimSuffix(strings.Repeat("?,", len(all)), ",")
	return "INSERT OR REPLACE INTO daily_summary (" + strings.Join(all, ", ") + ") VALUES (" + marks + ")"
}

// args returns the row values in the order of summaryColumns, preceded by day and rows.
func (s daySummary) args(day helsinki.Day) []any {
	key := time.Date(day.Year, day.Month, day.Day, 0, 0, 0, 0, time.UTC).Format(dayKeyLayout)
	out := []any{key, s.Rows}
	for i, m := range metaMeasures {
		switch m.name {
		case "wind_dir":
			out = append(out, s.WindDirMean)
		case "rain":
			out = append(out, s.RainTotal)
		default:
			ms := s.Measures[i]
			out = append(out, extremeValue(ms.Min), extremeAt(ms.Min), extremeValue(ms.Max), extremeAt(ms.Max), ms.Mean)
		}
	}
	return out
}

func extremeValue(e *extreme) *float64 {
	if e == nil {
		return nil
	}
	return &e.Value
}

func extremeAt(e *extreme) *int64 {
	if e == nil {
		return nil
	}
	return &e.AtMs
}

// execer is what a database or a transaction offers for writing.
type execer interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
}

func storeDaySummary(ctx context.Context, w execer, day helsinki.Day, s daySummary) error {
	_, err := w.ExecContext(ctx, upsertSummarySQL(), s.args(day)...)
	return err
}
