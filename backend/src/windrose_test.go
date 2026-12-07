package main

import (
	"math"
	"net/http"
	"net/url"
	"testing"
	"time"
)

func TestWindroseFixture(t *testing.T) {
	start := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	rows := generateTestRows(start, 8)
	// speed in m/s, direction in degrees; nil speed is skipped.
	winds := []struct {
		ms  float64
		dir float64
	}{
		{3, 0},      // N, class 0.5-4
		{3.5, 354},  // N (wraps), 0.5-4
		{5, 90},     // E, 4-8
		{12, 200},   // SSW, 8+
		{0.2, 123},  // calm, direction ignored
		{0, 0},      // calm
		{1, 180},    // S, 0.5-4
		{7.9, 11.2}, // N, 4-8
	}
	db := newTestDB(t, rows...)
	for i, w := range winds {
		if _, err := db.Exec(`UPDATE weather SET wind_speed_kph = ?, wind_dir = ? WHERE date_utc = ?`, w.ms*3.6, w.dir, rows[i].Date.UnixMilli()); err != nil {
			t.Fatal(err)
		}
	}
	// A row outside the range must not count.
	insertTestWeather(t, db, testWeatherRow{Date: start.Add(24 * time.Hour)})
	if _, err := db.Exec(`UPDATE weather SET wind_speed_kph = 36, wind_dir = 90 WHERE date_utc = ?`, start.Add(24*time.Hour).UnixMilli()); err != nil {
		t.Fatal(err)
	}

	var dto WindroseDto
	q := url.Values{"from": {start.Format(time.RFC3339)}, "to": {start.Add(2 * time.Hour).Format(time.RFC3339)}}
	if code := getJSON(t, "/api/windrose", q, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if len(dto.Directions) != 16 || len(dto.Counts) != 16 || len(dto.SpeedClasses) != len(dto.Counts[0]) {
		t.Fatalf("shape: %d directions, %d count rows, %d classes", len(dto.Directions), len(dto.Counts), len(dto.SpeedClasses))
	}
	want := map[[2]int]int{{0, 0}: 2, {4, 1}: 1, {9, 2}: 1, {8, 0}: 1, {0, 1}: 1}
	for d, row := range dto.Counts {
		for c, n := range row {
			if n != want[[2]int{d, c}] {
				t.Errorf("counts[%s][%d] = %d, want %d", dto.Directions[d], c, n, want[[2]int{d, c}])
			}
		}
	}
	if dto.Calm != 2 || dto.Total != 8 || dto.CalmShare != 25 {
		t.Errorf("calm = %d, total = %d, calm share = %v; want 2, 8, 25", dto.Calm, dto.Total, dto.CalmShare)
	}
	sum := dto.CalmShare
	for _, row := range dto.Shares {
		for _, s := range row {
			sum += s
		}
	}
	if math.Abs(sum-100) > 1e-9 {
		t.Errorf("shares sum to %v, want 100", sum)
	}
}

func TestWindroseEmptyRangeHasZeroShares(t *testing.T) {
	db := newTestDB(t)
	var dto WindroseDto
	q := url.Values{"from": {"2026-12-05T00:00:00Z"}, "to": {"2026-12-06T00:00:00Z"}}
	if code := getJSON(t, "/api/windrose", q, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if dto.Total != 0 || dto.CalmShare != 0 || len(dto.Counts) != 16 {
		t.Errorf("dto = %+v", dto)
	}
}

func TestWindroseRejectsBadRange(t *testing.T) {
	db := newTestDB(t)
	var dto WindroseDto
	q := url.Values{"from": {"2026-12-06T00:00:00Z"}, "to": {"2026-12-05T00:00:00Z"}}
	if code := getJSON(t, "/api/windrose", q, db, &dto); code != http.StatusBadRequest {
		t.Errorf("status = %d, want 400", code)
	}
}
