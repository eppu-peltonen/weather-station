package main

import (
	"net/http"
	"net/url"
	"testing"
	"time"
)

func TestCurrentTodayExtremesUseHelsinkiDay(t *testing.T) {
	at := func(h, m int, day int) time.Time { return time.Date(2026, 12, day, h, m, 0, 0, time.UTC) }
	db := newTestDB(t,
		testWeatherRow{Date: at(21, 30, 5), TempC: -20}, // 23:30 on 5 Dec in Helsinki
		testWeatherRow{Date: at(22, 30, 5), TempC: 3},   // 00:30 on 6 Dec in Helsinki, still 5 Dec in UTC
		testWeatherRow{Date: at(1, 0, 6), TempC: 5},
	)

	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	temp := dto.Today["temp_c"]
	if temp.Min == nil || temp.Min.Value != 3 || !temp.Min.At.Equal(at(22, 30, 5)) {
		t.Errorf("today min = %+v, want 3 at 22:30Z", temp.Min)
	}
	if temp.Max == nil || temp.Max.Value != 5 {
		t.Errorf("today max = %+v, want 5", temp.Max)
	}
	if v := dto.Values["temp_c"]; v == nil || *v != 5 {
		t.Errorf("temp_c = %v, want 5", v)
	}
	for _, name := range []string{"rain", "wind_dir"} {
		if _, ok := dto.Today[name]; ok {
			t.Errorf("today has a %q key, want none", name)
		}
	}
	if _, ok := dto.Today["temp_c"]; !ok {
		t.Error("today has no temp_c key")
	}
}

func TestCurrentReadsLastRainFromNewestRecord(t *testing.T) {
	start := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	rows := generateTestRows(start, 2)
	db := newTestDB(t, rows...)
	newest := rows[1].Date
	rain := newest.Add(-90 * time.Minute)
	if _, err := db.Exec(`UPDATE weather SET last_rain = ? WHERE date_utc = ?`, rain, newest.UnixMilli()); err != nil {
		t.Fatal(err)
	}

	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if dto.LastRain == nil || !dto.LastRain.Equal(rain) {
		t.Errorf("last rain = %v, want %v", dto.LastRain, rain)
	}
	if dto.SinceRainSeconds == nil || *dto.SinceRainSeconds < 90*60 {
		t.Errorf("since rain = %v, want at least %d", dto.SinceRainSeconds, 90*60)
	}
}

func TestCurrentPressureChangeOverThreeHours(t *testing.T) {
	start := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	db := newTestDB(t, generateTestRows(start, 40)...) // 10:00Z to 13:15Z
	if _, err := db.Exec(`UPDATE weather SET barom_rel_in = 1000 WHERE date_utc = ?`, start.UnixMilli()); err != nil {
		t.Fatal(err)
	}
	if _, err := db.Exec(`UPDATE weather SET barom_rel_in = 1004.5 WHERE date_utc = ?`, start.Add(195*time.Minute).UnixMilli()); err != nil {
		t.Fatal(err)
	}
	// 13:15Z minus 3 hours is 10:15Z, which has no pressure: the newest earlier record with one is 10:00Z,
	// within the slack.
	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if dto.PressureChange3h == nil || *dto.PressureChange3h != 4.5 {
		t.Errorf("pressure change = %v, want 4.5 from the 10:00Z record", dto.PressureChange3h)
	}
}

func TestCurrentPressureChangeMissingWithoutEarlierRecord(t *testing.T) {
	start := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	db := newTestDB(t, generateTestRows(start, 6)...)
	if _, err := db.Exec(`UPDATE weather SET barom_rel_in = 1000`); err != nil {
		t.Fatal(err)
	}
	var dto CurrentDto
	getJSON(t, "/api/current", url.Values{}, db, &dto)
	if dto.PressureChange3h != nil {
		t.Errorf("pressure change = %v, want null with under 3 hours of data", *dto.PressureChange3h)
	}
}

func TestBuildCurrentAgeAndTimeSinceRain(t *testing.T) {
	newest := time.Date(2026, 12, 5, 12, 0, 0, 0, time.UTC)
	rain := newest.Add(-90 * time.Minute)
	smp := weatherSample{AtMs: newest.UnixMilli(), Values: make([]*float64, len(metaMeasures))}
	gust := 36.0 // km/h
	for i, m := range metaMeasures {
		if m.name == "wind_gust" {
			smp.Values[i] = &gust
		}
	}
	dto := buildCurrent(currentInput{Now: newest.Add(7 * time.Minute), DaySamples: []weatherSample{smp}, LastRain: &rain})

	if dto.AgeSeconds != 420 {
		t.Errorf("age = %d, want 420", dto.AgeSeconds)
	}
	if dto.SinceRainSeconds == nil || *dto.SinceRainSeconds != 97*60 {
		t.Errorf("since rain = %v, want %d", dto.SinceRainSeconds, 97*60)
	}
	if g := dto.Values["wind_gust"]; g == nil || *g != 10 {
		t.Errorf("wind_gust = %v, want 10 m/s", g)
	}
}

func TestCurrentWithoutDataIsNotFound(t *testing.T) {
	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, newTestDB(t), &dto); code != http.StatusNotFound {
		t.Errorf("status = %d, want 404", code)
	}
}

func TestCurrentPressureChangeNullWhenEarlierRecordTooOld(t *testing.T) {
	start := time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC)
	rows := generateTestRows(start, 50) // 10:00Z to 14:05Z
	db := newTestDB(t, rows...)
	for _, at := range []time.Time{start, rows[49].Date} {
		if _, err := db.Exec(`UPDATE weather SET barom_rel_in = 1000 WHERE date_utc = ?`, at.UnixMilli()); err != nil {
			t.Fatal(err)
		}
	}
	// The newest record is 14:05Z, so the target is 11:05Z and 10:00Z is outside the slack.
	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if dto.PressureChange3h != nil {
		t.Errorf("pressure change = %v, want null", *dto.PressureChange3h)
	}
}

func currentRainMonth(t *testing.T, stored any) *float64 {
	t.Helper()
	rows := generateTestRows(time.Date(2026, 12, 5, 10, 0, 0, 0, time.UTC), 2)
	db := newTestDB(t, rows...)
	if _, err := db.Exec(`UPDATE weather SET monthly_rain_mm = ? WHERE date_utc = ?`, stored, rows[1].Date.UnixMilli()); err != nil {
		t.Fatal(err)
	}
	var dto CurrentDto
	if code := getJSON(t, "/api/current", url.Values{}, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	return dto.RainMonth
}

func TestCurrentRainMonthStoredValue(t *testing.T) {
	if got := currentRainMonth(t, 12.3); got == nil || *got != 12.3 {
		t.Errorf("rain_month = %v, want 12.3", got)
	}
}

func TestCurrentRainMonthZeroStaysZero(t *testing.T) {
	if got := currentRainMonth(t, 0.0); got == nil || *got != 0 {
		t.Errorf("rain_month = %v, want 0", got)
	}
}

func TestCurrentRainMonthNullIsNull(t *testing.T) {
	if got := currentRainMonth(t, nil); got != nil {
		t.Errorf("rain_month = %v, want null", *got)
	}
}
