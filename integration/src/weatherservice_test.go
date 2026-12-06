package main

import (
	"context"
	"database/sql"
	"path/filepath"
	"testing"
	"time"

	"saa-asema/integration/weather"
)

// fakeHistory serves 5 minute rows newer than or at endDate, newest first, like the real API.
type fakeHistory struct {
	rows     []int64
	requests int
}

func (f *fakeHistory) fetch(_ context.Context, endDate time.Time, limit int) ([]WeatherData, error) {
	f.requests++
	var out []WeatherData
	for i := len(f.rows) - 1; i >= 0 && len(out) < limit; i-- {
		if f.rows[i] <= endDate.UnixMilli() {
			ms := f.rows[i]
			out = append(out, WeatherData{DateUTC: &ms, Date: time.UnixMilli(ms).UTC().Format(time.RFC3339)})
		}
	}
	return out, nil
}

func testSync(t *testing.T, history *fakeHistory) (*weatherSync, *sql.DB) {
	t.Helper()
	db, err := sql.Open("sqlite", filepath.Join(t.TempDir(), "test.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	if err := runMigrations(db); err != nil {
		t.Fatal(err)
	}
	return &weatherSync{queries: weather.New(db), fetch: history.fetch, pause: func() {}}, db
}

func countRows(t *testing.T, db *sql.DB) int {
	t.Helper()
	var n int
	if err := db.QueryRow("SELECT COUNT(*) FROM weather").Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func TestRunAfterDropInsertsMissingRowsWithoutDuplicates(t *testing.T) {
	base := time.Now().Add(-2 * time.Hour).Truncate(5 * time.Minute)
	slot := func(i int) int64 { return base.Add(time.Duration(i) * 5 * time.Minute).UnixMilli() }

	history := &fakeHistory{rows: []int64{slot(0), slot(1), slot(2)}}
	sync, db := testSync(t, history)

	if err := sync.run(context.Background()); err != nil {
		t.Fatal(err)
	}
	if got := countRows(t, db); got != 3 {
		t.Fatalf("after start-up sync: got %d rows, want 3", got)
	}

	// The websocket drops; slots 3-6 are missed, and the API has them.
	history.rows = append(history.rows, slot(3), slot(4), slot(5), slot(6))

	if err := sync.run(context.Background()); err != nil {
		t.Fatal(err)
	}
	if got := countRows(t, db); got != 7 {
		t.Fatalf("after reconnect sync: got %d rows, want 7", got)
	}

	// Running again changes nothing.
	if err := sync.run(context.Background()); err != nil {
		t.Fatal(err)
	}
	if got := countRows(t, db); got != 7 {
		t.Fatalf("after second sync: got %d rows, want 7", got)
	}
}
