package main

import (
	"bytes"
	"context"
	"database/sql"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func f(v float64) *float64  { return &v }
func ms(t time.Time) *int64 { v := t.UnixMilli(); return &v }

func testDB(t *testing.T) *sql.DB {
	t.Helper()
	db, err := connectToDatabase(&Config{DBPath: filepath.Join(t.TempDir(), "t.db")})
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { db.Close() })
	if err := runMigrations(db); err != nil {
		t.Fatal(err)
	}
	return db
}

func insertRow(t *testing.T, db *sql.DB, at time.Time, temp, uv any) {
	t.Helper()
	_, err := db.Exec("INSERT INTO weather (date_utc, date, temp_c, uv) VALUES (?, ?, ?, ?)", at.UnixMilli(), at, temp, uv)
	if err != nil {
		t.Fatal(err)
	}
}

func newBackfill(db *sql.DB, pages ...[]WeatherData) (backfill, *bytes.Buffer) {
	out := &bytes.Buffer{}
	i := 0
	return backfill{
		store: backfillStore{db: db},
		fetch: func(context.Context, time.Time, int) ([]WeatherData, error) {
			if i >= len(pages) {
				return nil, nil
			}
			i++
			return pages[i-1], nil
		},
		wait: func() {},
		out:  out,
	}, out
}

var t0 = backfillSince.Add(time.Hour)

func TestBackfillFillsOnlyEmptyColumns(t *testing.T) {
	db := testDB(t)
	insertRow(t, db, t0, 10.0, nil)                 // uv empty, temp set
	insertRow(t, db, t0.Add(5*time.Minute), nil, 2) // uv set
	page := []WeatherData{
		{DateUTC: ms(t0.Add(time.Hour)), Date: t0.Add(time.Hour).Format(time.RFC3339), UV: f(1)}, // no stored row
		{DateUTC: ms(t0.Add(5 * time.Minute)), Date: t0.Add(5 * time.Minute).Format(time.RFC3339), TempF: f(32), UV: f(9)},
		{DateUTC: ms(t0), Date: t0.Format(time.RFC3339), TempF: f(212), UV: f(4), SolarRadiation: f(300)},
	}
	b, _ := newBackfill(db, page)
	if err := b.runCommand(context.Background(), t0.Add(2*time.Hour), false); err != nil {
		t.Fatal(err)
	}

	var temp, uv, solar sql.NullFloat64
	db.QueryRow("SELECT temp_c, uv, solar_radiation FROM weather WHERE date_utc = ?", t0.UnixMilli()).Scan(&temp, &uv, &solar)
	if temp.Float64 != 10 || uv.Float64 != 4 || solar.Float64 != 300 {
		t.Errorf("first row: temp=%v uv=%v solar=%v", temp, uv, solar)
	}
	db.QueryRow("SELECT temp_c, uv, solar_radiation FROM weather WHERE date_utc = ?", t0.Add(5*time.Minute).UnixMilli()).Scan(&temp, &uv, &solar)
	if uv.Float64 != 2 || !temp.Valid || temp.Float64 != 0 {
		// uv stays 2; temp was empty so it is filled with 0C (32F)
		t.Errorf("second row: temp=%v uv=%v", temp, uv)
	}
	var n int
	db.QueryRow("SELECT COUNT(*) FROM weather").Scan(&n)
	if n != 2 {
		t.Errorf("rows = %d, want 2 (no inserts)", n)
	}
}

func TestBackfillDryRunCountsWithoutWriting(t *testing.T) {
	db := testDB(t)
	insertRow(t, db, t0, 10.0, nil)
	page := []WeatherData{{DateUTC: ms(t0), Date: t0.Format(time.RFC3339), UV: f(4)}}
	b, out := newBackfill(db, page)
	if err := b.runCommand(context.Background(), t0.Add(time.Hour), true); err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out.String(), "would fill 1 rows") {
		t.Errorf("output = %q", out.String())
	}
	var uv sql.NullInt64
	db.QueryRow("SELECT uv FROM weather").Scan(&uv)
	if uv.Valid {
		t.Error("dry run wrote uv")
	}
}

func TestBackfillReportsPeriodsStillMissing(t *testing.T) {
	db := testDB(t)
	insertRow(t, db, t0, nil, nil)
	insertRow(t, db, t0.Add(5*time.Minute), nil, nil)
	insertRow(t, db, t0.Add(3*time.Hour), nil, nil)
	b, out := newBackfill(db) // API returns nothing
	if err := b.runCommand(context.Background(), t0.Add(4*time.Hour), false); err != nil {
		t.Fatal(err)
	}
	got := out.String()
	for _, want := range []string{"3 rows since 2026-05-16 still have no uv", "(2 rows)", "(1 rows)"} {
		if !strings.Contains(got, want) {
			t.Errorf("output missing %q:\n%s", want, got)
		}
	}
}

func TestGroupRanges(t *testing.T) {
	got := groupRanges([]time.Time{t0, t0.Add(5 * time.Minute), t0.Add(time.Hour)}, maxRowGap)
	if len(got) != 2 || got[0].rows != 2 || got[1].rows != 1 {
		t.Errorf("ranges = %+v", got)
	}
}

func TestBackfillPagesBackToSince(t *testing.T) {
	db := testDB(t)
	times := []time.Time{t0.Add(2 * time.Hour), t0.Add(time.Hour), backfillSince.Add(-time.Hour)}
	rec := func(at time.Time) WeatherData {
		return WeatherData{DateUTC: ms(at), Date: at.Format(time.RFC3339), UV: f(3)}
	}
	for _, at := range times {
		insertRow(t, db, at, nil, nil)
	}
	pages := [][]WeatherData{
		{rec(times[0]), rec(times[1])},
		{rec(times[2])},
		{rec(times[2].Add(-time.Hour))}, // must never be requested
	}
	var ends []time.Time
	waits := 0
	b, _ := newBackfill(db)
	b.fetch = func(_ context.Context, end time.Time, _ int) ([]WeatherData, error) {
		ends = append(ends, end)
		return pages[len(ends)-1], nil
	}
	b.wait = func() { waits++ }

	filled, err := b.run(context.Background(), t0.Add(3*time.Hour), backfillSince, false)
	if err != nil {
		t.Fatal(err)
	}
	if len(ends) != 2 {
		t.Fatalf("fetches = %d, want 2", len(ends))
	}
	if want := time.UnixMilli(*ms(times[1])).Add(-time.Millisecond); !ends[1].Equal(want) {
		t.Errorf("second end = %s, want %s", ends[1], want)
	}
	if waits != 1 {
		t.Errorf("waits = %d, want 1", waits)
	}
	if filled != 3 {
		t.Errorf("filled = %d, want 3", filled)
	}
}
