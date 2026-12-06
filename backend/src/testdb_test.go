package main

import (
	"database/sql"
	"os"
	"path/filepath"
	"testing"
	"time"
)

// productionSchemaPath is the integration service's schema, which owns the weather table.
const productionSchemaPath = "../../integration/src/schema.sql"

// productionDateLayout is the text form production stores in weather.date.
const productionDateLayout = "2006-01-02 15:04:05 -0700 MST"

// testWeatherRow is the part of a weather row the tests care about; everything else stays NULL.
type testWeatherRow struct {
	Date  time.Time
	TempC float64
}

// newTestDB opens a temporary SQLite database built from the integration schema
// and seeds it with the given rows.
func newTestDB(t *testing.T, rows ...testWeatherRow) *sql.DB {
	t.Helper()

	schema, err := os.ReadFile(productionSchemaPath)
	if err != nil {
		t.Fatalf("read integration schema %s: %v (run tests from backend/src in a full checkout)", productionSchemaPath, err)
	}

	db, err := sql.Open("sqlite", filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatalf("open test database: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	if _, err := db.Exec(string(schema)); err != nil {
		t.Fatalf("apply integration schema: %v", err)
	}
	for _, r := range rows {
		insertTestWeather(t, db, r)
	}
	return db
}

// insertTestWeather writes date as production text and date_utc as epoch milliseconds.
func insertTestWeather(t *testing.T, db *sql.DB, r testWeatherRow) {
	t.Helper()
	utc := r.Date.UTC()
	_, err := db.Exec(
		`INSERT INTO weather (date, date_utc, temp_c) VALUES (?, ?, ?)`,
		utc.Format(productionDateLayout), utc.UnixMilli(), r.TempC,
	)
	if err != nil {
		t.Fatalf("insert weather row for %s: %v", utc, err)
	}
}

// generateTestRows returns n rows at 5 minute intervals starting at start.
func generateTestRows(start time.Time, n int) []testWeatherRow {
	rows := make([]testWeatherRow, n)
	for i := range rows {
		rows[i] = testWeatherRow{
			Date:  start.Add(time.Duration(i) * 5 * time.Minute),
			TempC: float64(i%30) - 5,
		}
	}
	return rows
}

func TestNewTestDBStoresProductionDateForm(t *testing.T) {
	start := time.Date(2026, 3, 4, 5, 6, 7, 0, time.UTC)
	db := newTestDB(t, generateTestRows(start, 3)...)

	var date string
	var dateUTC int64
	err := db.QueryRow(`SELECT CAST(date AS TEXT), date_utc FROM weather ORDER BY date_utc LIMIT 1`).Scan(&date, &dateUTC)
	if err != nil {
		t.Fatalf("query: %v", err)
	}
	if want := "2026-03-04 05:06:07 +0000 UTC"; date != want {
		t.Errorf("date = %q, want %q", date, want)
	}
	if want := start.UnixMilli(); dateUTC != want {
		t.Errorf("date_utc = %d, want %d", dateUTC, want)
	}

	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM weather`).Scan(&n); err != nil || n != 3 {
		t.Errorf("row count = %d (err %v), want 3", n, err)
	}
}
