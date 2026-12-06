package main

import (
	"database/sql"
	"net/http"
	"net/url"
	"testing"
	"time"

	"saa-asema/api/helsinki"
)

// recordDaySpec is the extremes one fixture day should show; every other row sits between them.
type recordDaySpec struct {
	year      int
	month     time.Month
	day, rows int
	max, min  float64 // °C
	gustMs    float64
	pHi, pLo  float64 // hPa
	rainTotal float64
}

// insertRecordDay writes rows at 5 minute steps from local midnight: the maximum at row 10, the
// minimum at row 20, the gust at row 30 and the pressure extremes at rows 40 and 50.
func insertRecordDay(t *testing.T, db *sql.DB, s recordDaySpec) {
	t.Helper()
	start := helsinki.DayOf(s.year, s.month, s.day).StartMs
	for i := 0; i < s.rows; i++ {
		temp, gust, p := (s.max+s.min)/2, 3.6, (s.pHi+s.pLo)/2
		switch i {
		case 10:
			temp = s.max
		case 20:
			temp = s.min
		case 30:
			gust = s.gustMs * 3.6
		case 40:
			p = s.pHi
		case 50:
			p = s.pLo
		}
		at := time.UnixMilli(start + int64(i)*stationIntervalMs).UTC()
		_, err := db.Exec(
			`INSERT INTO weather (date, date_utc, temp_c, wind_gust_kph, barom_rel_in, daily_rain_mm) VALUES (?,?,?,?,?,?)`,
			at.Format(productionDateLayout), at.UnixMilli(), temp, gust, p, s.rainTotal)
		if err != nil {
			t.Fatal(err)
		}
	}
}

func recordsFixture(t *testing.T) *sql.DB {
	db := newTestDB(t)
	for _, s := range []recordDaySpec{
		{2025, 12, 10, 288, 4, 3, 1, 1002, 1001, 20},
		{2026, 11, 29, 288, 5, 1, 10, 1010, 1000, 0},
		{2026, 11, 30, 288, 3, 0, 5, 1005, 995, 0},
		{2026, 12, 1, 288, 2, -8, 20, 1030, 1020, 12},
		{2026, 12, 2, 288, 6, 2, 2, 1015, 1008, 3},
		// Incomplete: would set every record, and is not inside a dry run.
		{2026, 12, 3, 100, 40, -40, 100, 1100, 900, 99},
		{2026, 12, 4, 288, 1, 0, 1, 1010, 1009, 0},
	} {
		insertRecordDay(t, db, s)
	}
	return db
}

func getRecords(t *testing.T, db *sql.DB, q url.Values) RecordsDto {
	t.Helper()
	var dto RecordsDto
	if code := getJSON(t, "/api/records", q, db, &dto); code != http.StatusOK {
		t.Fatalf("status = %d for %v", code, q)
	}
	return dto
}

func wantRecord(t *testing.T, name string, got *Record, value float64, date string) {
	t.Helper()
	if got == nil {
		t.Fatalf("%s is null, want %v on %s", name, value, date)
	}
	if !closeTo(got.Value, value) || got.Date != date {
		t.Errorf("%s = %v on %s, want %v on %s", name, got.Value, got.Date, value, date)
	}
}

func TestRecordsAllFixture(t *testing.T) {
	dto := getRecords(t, recordsFixture(t), url.Values{"scope": {"all"}})
	wantRecord(t, "temp_max", dto.TempMax, 6, "2026-12-02")
	wantRecord(t, "temp_min", dto.TempMin, -8, "2026-12-01")
	wantRecord(t, "daily_swing", dto.DailySwing, 10, "2026-12-01")
	wantRecord(t, "wettest_day", dto.WettestDay, 20, "2025-12-10")
	wantRecord(t, "wettest_month", dto.WettestMonth, 20, "2025-12")
	wantRecord(t, "gust_max", dto.GustMax, 20, "2026-12-01")
	wantRecord(t, "pressure_max", dto.PressureMax, 1030, "2026-12-01")
	wantRecord(t, "pressure_min", dto.PressureMin, 995, "2026-11-30")
	wantRecord(t, "dry_spell", dto.DryDays, 2, "2026-11-29")
	if dto.DryDays.Until != "2026-11-30" {
		t.Errorf("dry spell until %s, want 2026-11-30", dto.DryDays.Until)
	}
	wantAt := helsinki.DayOf(2026, 12, 1).StartMs + 30*stationIntervalMs
	if dto.GustMax.At == nil || *dto.GustMax.At != wantAt {
		t.Errorf("gust at = %v, want %d", dto.GustMax.At, wantAt)
	}
}

func TestRecordsYearScope(t *testing.T) {
	dto := getRecords(t, recordsFixture(t), url.Values{"scope": {"year"}, "year": {"2026"}})
	wantRecord(t, "wettest_day", dto.WettestDay, 12, "2026-12-01")
	wantRecord(t, "wettest_month", dto.WettestMonth, 15, "2026-12")
	wantRecord(t, "temp_max", dto.TempMax, 6, "2026-12-02")
}

func TestRecordsMonthScopeSpansYears(t *testing.T) {
	dto := getRecords(t, recordsFixture(t), url.Values{"scope": {"month"}, "month": {"12"}})
	wantRecord(t, "wettest_day", dto.WettestDay, 20, "2025-12-10")
	wantRecord(t, "temp_max", dto.TempMax, 6, "2026-12-02")
	nov := getRecords(t, recordsFixture(t), url.Values{"scope": {"month"}, "month": {"11"}})
	wantRecord(t, "november temp_max", nov.TempMax, 5, "2026-11-29")
	wantRecord(t, "november wettest_month", nov.WettestMonth, 0, "2026-11")
}

func TestRecordsIgnoreIncompleteDays(t *testing.T) {
	db := newTestDB(t)
	insertRecordDay(t, db, recordDaySpec{2026, 12, 3, 100, 40, -40, 100, 1100, 900, 99})
	dto := getRecords(t, db, url.Values{"scope": {"all"}})
	if dto != (RecordsDto{}) {
		t.Errorf("records from an incomplete day only: %+v", dto)
	}
}

func TestRecordsDrySpellBrokenByIncompleteDay(t *testing.T) {
	db := newTestDB(t)
	for _, s := range []recordDaySpec{
		{2026, 12, 10, 288, 1, 0, 1, 1010, 1000, 0},
		{2026, 12, 11, 100, 1, 0, 1, 1010, 1000, 0},
		{2026, 12, 12, 288, 1, 0, 1, 1010, 1000, 0},
	} {
		insertRecordDay(t, db, s)
	}
	dto := getRecords(t, db, url.Values{"scope": {"all"}})
	wantRecord(t, "dry_spell", dto.DryDays, 1, "2026-12-10")
	if dto.DryDays.Until != "2026-12-10" {
		t.Errorf("dry spell until %s, want 2026-12-10", dto.DryDays.Until)
	}
}

func TestRecordsRejectBadQuery(t *testing.T) {
	db := newTestDB(t)
	for _, q := range []url.Values{
		{},
		{"scope": {"decade"}},
		{"scope": {"year"}},
		{"scope": {"month"}, "month": {"13"}},
	} {
		var dto RecordsDto
		if code := getJSON(t, "/api/records", q, db, &dto); code != http.StatusBadRequest {
			t.Errorf("%v: status = %d, want 400", q, code)
		}
	}
}
