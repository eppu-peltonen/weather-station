package main

import (
	"context"
	"database/sql"
	"math"
	"net/url"
	"os"
	"path/filepath"
	"testing"
	"time"

)

type fixtureRow struct {
	at             time.Time
	temp, gustKph  float64
	windDir        int
	dailyRain, hum float64
}

func insertFixture(t *testing.T, db *sql.DB, r fixtureRow) {
	t.Helper()
	utc := r.at.UTC()
	_, err := db.Exec(
		`INSERT INTO weather (date, date_utc, temp_c, wind_gust_kph, wind_dir, daily_rain_mm, humidity) VALUES (?,?,?,?,?,?,?)`,
		utc.Format(productionDateLayout), utc.UnixMilli(), r.temp, r.gustKph, r.windDir, r.dailyRain, r.hum)
	if err != nil {
		t.Fatalf("insert: %v", err)
	}
}

func utcAt(month time.Month, day, hour, min int) time.Time {
	return time.Date(2026, month, day, hour, min, 0, 0, time.UTC)
}

func newTestDerived(t *testing.T, path string) *sql.DB {
	t.Helper()
	d, err := openDerivedDB(path, helsinkiZone(t))
	if err != nil {
		t.Fatalf("open derived: %v", err)
	}
	t.Cleanup(func() { _ = d.Close() })
	return d
}

type summaryRow struct {
	rows                            int
	tempMin, tempMax, tempMean      float64
	tempMinAt, tempMaxAt            int64
	gustMax, windDirMean, rainTotal float64
	humMean                         float64
}

func readSummary(t *testing.T, d *sql.DB, day string) summaryRow {
	t.Helper()
	var s summaryRow
	err := d.QueryRow(`SELECT rows, temp_c_min, temp_c_max, temp_c_mean, temp_c_min_at, temp_c_max_at,
		wind_gust_max, wind_dir_mean, rain_total, humidity_mean FROM daily_summary WHERE day = ?`, day).
		Scan(&s.rows, &s.tempMin, &s.tempMax, &s.tempMean, &s.tempMinAt, &s.tempMaxAt, &s.gustMax, &s.windDirMean, &s.rainTotal, &s.humMean)
	if err != nil {
		t.Fatalf("read summary %s: %v", day, err)
	}
	return s
}

func closeTo(a, b float64) bool { return math.Abs(a-b) < 1e-9 }

// The local day 2026-03-29 has 23 hours: 22:00Z on the 28th to 21:00Z on the 29th.
func TestDailySummaryAcrossClockChange(t *testing.T) {
	w := newTestDB(t)
	for _, r := range []fixtureRow{
		{utcAt(3, 28, 21, 55), 99, 99, 90, 99, 99}, // previous local day
		{utcAt(3, 28, 22, 0), 1, 7.2, 350, 0, 80},  // first instant of the day
		{utcAt(3, 29, 6, 3), 5, 18, 10, 2.5, 60},   // off the 5 minute grid, kept
		{utcAt(3, 29, 12, 0), -3, 3.6, 10, 4, 70},
		{utcAt(3, 29, 20, 55), 2, 10.8, 350, 4, 90}, // last row of the day
		{utcAt(3, 29, 21, 0), 99, 99, 90, 0, 99},    // next local day
	} {
		insertFixture(t, w, r)
	}
	d := newTestDerived(t, filepath.Join(t.TempDir(), "derived.db"))
	if err := rebuildDerived(context.Background(), w, d, helsinkiZone(t)); err != nil {
		t.Fatalf("rebuild: %v", err)
	}

	s := readSummary(t, d, "2026-03-29")
	if s.rows != 4 {
		t.Errorf("rows = %d, want 4", s.rows)
	}
	if s.tempMin != -3 || s.tempMax != 5 || !closeTo(s.tempMean, 1.25) {
		t.Errorf("temp min/max/mean = %v/%v/%v, want -3/5/1.25", s.tempMin, s.tempMax, s.tempMean)
	}
	if s.tempMinAt != utcAt(3, 29, 12, 0).UnixMilli() || s.tempMaxAt != utcAt(3, 29, 6, 3).UnixMilli() {
		t.Errorf("extreme times = %d/%d", s.tempMinAt, s.tempMaxAt)
	}
	if !closeTo(s.gustMax, 5) { // 18 km/h
		t.Errorf("gust max = %v m/s, want 5", s.gustMax)
	}
	if s.rainTotal != 4 {
		t.Errorf("rain total = %v, want 4", s.rainTotal)
	}
	if !closeTo(s.humMean, 75) {
		t.Errorf("humidity mean = %v, want 75", s.humMean)
	}
	// 350, 10, 10, 350 degrees average to north, never to 180.
	if dir := math.Mod(s.windDirMean+180, 360) - 180; math.Abs(dir) > 1e-6 {
		t.Errorf("wind dir mean = %v, want 0", s.windDirMean)
	}

	prev := readSummary(t, d, "2026-03-28")
	if prev.rows != 1 || prev.tempMax != 99 {
		t.Errorf("previous day = %+v, want only the 21:55Z row", prev)
	}
}

func TestRebuildAfterDeletingDerivedFile(t *testing.T) {
	w := newTestDB(t)
	insertFixture(t, w, fixtureRow{utcAt(6, 1, 9, 0), 10, 0, 90, 1, 50})
	path := filepath.Join(t.TempDir(), "derived.db")

	d, err := openDerivedDB(path, helsinkiZone(t))
	if err != nil {
		t.Fatal(err)
	}
	_ = d.Close()
	for _, suffix := range []string{"", "-wal", "-shm"} {
		_ = os.Remove(path + suffix)
	}

	d = newTestDerived(t, path)
	if err := rebuildDerived(context.Background(), w, d, helsinkiZone(t)); err != nil {
		t.Fatalf("rebuild: %v", err)
	}
	if s := readSummary(t, d, "2026-06-01"); s.rows != 1 || s.tempMean != 10 {
		t.Errorf("rebuilt summary = %+v", s)
	}
}

func TestRefreshRecomputesLastTwoDays(t *testing.T) {
	w := newTestDB(t)
	insertFixture(t, w, fixtureRow{utcAt(6, 1, 9, 0), 10, 0, 90, 1, 50})
	insertFixture(t, w, fixtureRow{utcAt(6, 2, 9, 0), 20, 0, 90, 1, 50})
	d := newTestDerived(t, filepath.Join(t.TempDir(), "derived.db"))
	if err := rebuildDerived(context.Background(), w, d, helsinkiZone(t)); err != nil {
		t.Fatal(err)
	}

	insertFixture(t, w, fixtureRow{utcAt(6, 2, 10, 0), 30, 0, 90, 1, 50})
	if err := refreshDays(context.Background(), w, d, recentDaysAt(helsinkiZone(t), utcAt(6, 2, 10, 5))); err != nil {
		t.Fatal(err)
	}
	if s := readSummary(t, d, "2026-06-02"); s.rows != 2 || s.tempMax != 30 {
		t.Errorf("refreshed summary = %+v", s)
	}
}

// insertDay writes n rows on the 5 minute grid from the start of the local day 2026-06-01 (21:00Z the day before).
func insertDay(t *testing.T, w *sql.DB, n int) {
	t.Helper()
	start := time.Date(2026, 5, 31, 21, 0, 0, 0, time.UTC)
	for i := 0; i < n; i++ {
		insertFixture(t, w, fixtureRow{start.Add(time.Duration(i) * 5 * time.Minute), 10, 0, 90, 1, 50})
	}
}

func TestIncompleteDayIsFlagged(t *testing.T) {
	w := newTestDB(t)
	insertDay(t, w, 202) // 70 % of 288
	var daily []DailyDto
	if code := getJSON(t, "/api/daily", url.Values{"from": {"2026-06-01"}, "to": {"2026-06-01"}}, w, &daily); code != 200 || len(daily) != 1 {
		t.Fatalf("daily: status %d, %d rows", code, len(daily))
	}
	if !daily[0].Incomplete {
		t.Errorf("day with 202 of 288 rows is not flagged: %+v", daily[0])
	}
	var series SeriesDto
	q := url.Values{"from": {"2026-05-31T00:00:00Z"}, "to": {"2026-06-02T00:00:00Z"}, "fields": {"temp_c"}, "bucket": {"day"}}
	if code := getJSON(t, "/api/series", q, w, &series); code != 200 || len(series.Incomplete) != 1 || !series.Incomplete[0] {
		t.Errorf("series: status %d, incomplete = %v, want [true]", code, series.Incomplete)
	}
}

func TestFullDayIsNotFlagged(t *testing.T) {
	w := newTestDB(t)
	insertDay(t, w, 288)
	var daily []DailyDto
	if code := getJSON(t, "/api/daily", url.Values{"from": {"2026-06-01"}, "to": {"2026-06-01"}}, w, &daily); code != 200 || len(daily) != 1 {
		t.Fatalf("daily: status %d, %d rows", code, len(daily))
	}
	if daily[0].Incomplete {
		t.Errorf("full day is flagged: %+v", daily[0])
	}
}

func TestShortDayExpectsFewerRows(t *testing.T) {
	short := helsinkiZone(t).DayOf(2026, time.March, 29) // 23 hours: 276 rows expected, 80 % is 220.8
	if isIncomplete(short, 221) || !isIncomplete(short, 220) {
		t.Errorf("23 hour day threshold is not 221 rows")
	}
	long := helsinkiZone(t).DayOf(2026, time.October, 25) // 25 hours: 300 rows expected, 80 % is 240
	if isIncomplete(long, 240) || !isIncomplete(long, 239) {
		t.Errorf("25 hour day threshold is not 240 rows")
	}
}

func TestOpenDerivedDBReplacesOutdatedSummary(t *testing.T) {
	path := filepath.Join(t.TempDir(), "derived.db")
	old, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	for _, stmt := range []string{
		"CREATE TABLE daily_summary (day TEXT PRIMARY KEY, rows INTEGER NOT NULL)",
		"INSERT INTO daily_summary (day, rows) VALUES ('2026-06-01', 288)",
	} {
		if _, err := old.Exec(stmt); err != nil {
			t.Fatal(err)
		}
	}
	if err := old.Close(); err != nil {
		t.Fatal(err)
	}

	d := newTestDerived(t, path)
	var n int
	if err := d.QueryRow("SELECT COUNT(*) FROM pragma_table_info('daily_summary') WHERE name = 'incomplete'").Scan(&n); err != nil || n != 1 {
		t.Errorf("incomplete column count = %d, err %v, want 1", n, err)
	}
	if err := d.QueryRow("SELECT COUNT(*) FROM daily_summary").Scan(&n); err != nil || n != 0 {
		t.Errorf("old rows = %d, err %v, want 0", n, err)
	}
}
