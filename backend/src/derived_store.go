package main

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"

	"weather-station/api/localday"
)

// The derived store is a second SQLite file owned by the backend. Everything in it can be
// recomputed from the weather table, so deleting the file loses nothing.

const dayKeyLayout = "2006-01-02"

// openDerivedDB opens the store for days cut in zone, emptying one built with another zone.
func openDerivedDB(path string, zone localday.Zone) (*sql.DB, error) {
	dsn := path + "?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to open derived database %s: %w", path, err)
	}
	if err := dropOutdatedSummary(db); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("failed to check daily_summary in %s: %w; check that DERIVED_DB_PATH is writable or delete the file to rebuild it", path, err)
	}
	if err := dropOtherZoneSummary(db, zone.Name()); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("failed to check the time zone of %s: %w; check that DERIVED_DB_PATH is writable or delete the file to rebuild it", path, err)
	}
	if _, err := db.Exec(dailySummarySchema()); err != nil {
		_ = db.Close()
		return nil, fmt.Errorf("failed to create daily_summary in %s: %w; check that DERIVED_DB_PATH is writable or delete the file to rebuild it", path, err)
	}
	return db, nil
}

// summaryColumns lists the daily_summary columns after day, rows and incomplete, with their SQL types,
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
	cols := []string{"day TEXT PRIMARY KEY", "rows INTEGER NOT NULL", "incomplete INTEGER NOT NULL"}
	for i := range names {
		cols = append(cols, names[i]+" "+types[i])
	}
	return "CREATE TABLE IF NOT EXISTS daily_summary (" + strings.Join(cols, ", ") + ")"
}

func upsertSummarySQL() string {
	names, _ := summaryColumns()
	all := append([]string{"day", "rows", "incomplete"}, names...)
	marks := strings.TrimSuffix(strings.Repeat("?,", len(all)), ",")
	return "INSERT OR REPLACE INTO daily_summary (" + strings.Join(all, ", ") + ") VALUES (" + marks + ")"
}

// args returns the row values in the order of summaryColumns, preceded by day, rows and incomplete.
func (s daySummary) args(day localday.Day) []any {
	out := []any{dayKey(day), s.Rows, s.Incomplete}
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

func storeDaySummary(ctx context.Context, tx *sql.Tx, day localday.Day, s daySummary) error {
	_, err := tx.ExecContext(ctx, upsertSummarySQL(), s.args(day)...)
	return err
}

// dropOutdatedSummary removes a daily_summary written before the incomplete column existed.
// The table is recomputed from the weather table when the backend starts, so nothing is lost.
func dropOutdatedSummary(db *sql.DB) error {
	var n int
	if err := db.QueryRow("SELECT COUNT(*) FROM pragma_table_info('daily_summary')").Scan(&n); err != nil || n == 0 {
		return err
	}
	if err := db.QueryRow("SELECT COUNT(*) FROM pragma_table_info('daily_summary') WHERE name = 'incomplete'").Scan(&n); err != nil || n > 0 {
		return err
	}
	_, err := db.Exec("DROP TABLE daily_summary")
	return err
}

// dropOtherZoneSummary removes a daily_summary whose days were cut in another zone, and records
// zone as the one the store is built with. A store that records none predates the setting, when
// the zone was always defaultTimeZone.
func dropOtherZoneSummary(db *sql.DB, zone string) error {
	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec("CREATE TABLE IF NOT EXISTS built_with (time_zone TEXT NOT NULL)"); err != nil {
		return err
	}
	builtWith := defaultTimeZone
	if err := tx.QueryRow("SELECT time_zone FROM built_with").Scan(&builtWith); err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	if builtWith != zone {
		if _, err := tx.Exec("DROP TABLE IF EXISTS daily_summary"); err != nil {
			return err
		}
	}
	if _, err := tx.Exec("DELETE FROM built_with"); err != nil {
		return err
	}
	if _, err := tx.Exec("INSERT INTO built_with (time_zone) VALUES (?)", zone); err != nil {
		return err
	}
	return tx.Commit()
}
