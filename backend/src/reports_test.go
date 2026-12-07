package main

import (
	"database/sql"
	"net/http"
	"testing"
)

// reportFixture is hand-computed. Daily means are (max+min)/2 because insertRecordDay puts the
// other rows halfway between them.
//
//	March (spring, heating limit 10):  15th -0.5, 20th 6, 25th 3.5 with 1 mm
//	July:                              10th 25, 11th 20 with 2 mm, 12th 22.5 (max exactly 25)
//	November (autumn, limit 12):       1st 5, 2nd 1 with 3 mm, 3rd -3 with 1.5 mm, 4th 4 with 0.5 mm
//	November 5th is incomplete and would set every indicator.
func reportFixture(t *testing.T) *sql.DB {
	t.Helper()
	weather := newTestDB(t)
	for _, s := range []recordDaySpec{
		{2026, 3, 15, 288, 3, -4, 1, 1010, 1000, 0},
		{2026, 3, 20, 288, 12, 0, 1, 1010, 1000, 0},
		{2026, 3, 25, 288, 8, -1, 1, 1010, 1000, 1},
		{2026, 7, 10, 288, 30, 20, 1, 1010, 1000, 0},
		{2026, 7, 11, 288, 26, 14, 1, 1010, 1000, 2},
		{2026, 7, 12, 288, 25, 20, 1, 1010, 1000, 0},
		{2026, 11, 1, 288, 8, 2, 1, 1010, 1000, 0},
		{2026, 11, 2, 288, 4, -2, 1, 1010, 1000, 3},
		{2026, 11, 3, 288, -1, -5, 1, 1010, 1000, 1.5},
		{2026, 11, 4, 288, 6, 2, 1, 1010, 1000, 0.5},
		{2026, 11, 5, 100, 40, -40, 100, 1100, 900, 99},
	} {
		insertRecordDay(t, weather, s)
	}
	return weather
}

func getMonthReport(t *testing.T, weather *sql.DB, month string) PeriodReport {
	t.Helper()
	var rep PeriodReport
	if code := getJSON(t, "/api/reports/month/"+month, nil, weather, &rep); code != http.StatusOK {
		t.Fatalf("month %s status = %d", month, code)
	}
	return rep
}

func getYearReport(t *testing.T, weather *sql.DB) YearReport {
	t.Helper()
	var rep YearReport
	if code := getJSON(t, "/api/reports/year/2026", nil, weather, &rep); code != http.StatusOK {
		t.Fatalf("year status = %d", code)
	}
	return rep
}

type wantIndicators struct {
	frost, ice, hot, tropical, rain int
	effective, heating              float64
	autumnFrost, springFrost        string
}

func checkIndicators(t *testing.T, name string, got Indicators, w wantIndicators) {
	t.Helper()
	if got.FrostDays != w.frost || got.IceDays != w.ice || got.HotDays != w.hot || got.TropicalNights != w.tropical || got.RainDays != w.rain {
		t.Errorf("%s counts frost/ice/hot/tropical/rain = %d/%d/%d/%d/%d, want %d/%d/%d/%d/%d", name,
			got.FrostDays, got.IceDays, got.HotDays, got.TropicalNights, got.RainDays, w.frost, w.ice, w.hot, w.tropical, w.rain)
	}
	if !closeTo(got.EffectiveHeatSum, w.effective) || !closeTo(got.HeatingDegreeDays, w.heating) {
		t.Errorf("%s effective %v heating %v, want %v and %v", name, got.EffectiveHeatSum, got.HeatingDegreeDays, w.effective, w.heating)
	}
	if text(got.FirstAutumnFrost) != w.autumnFrost || text(got.LastSpringFrost) != w.springFrost {
		t.Errorf("%s first autumn frost %q last spring frost %q, want %q and %q", name,
			text(got.FirstAutumnFrost), text(got.LastSpringFrost), w.autumnFrost, w.springFrost)
	}
}

func text(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func TestMonthReportIndicators(t *testing.T) {
	weather := reportFixture(t)
	for _, c := range []struct {
		month string
		want  wantIndicators
	}{
		{"2026-03", wantIndicators{frost: 2, rain: 1, effective: 1, heating: 17.5 + 11 + 13.5, springFrost: "2026-03-25"}},
		{"2026-07", wantIndicators{hot: 2, tropical: 2, rain: 1, effective: 20 + 15 + 17.5}},
		{"2026-11", wantIndicators{frost: 2, ice: 1, rain: 2, heating: 12 + 16 + 20 + 13, autumnFrost: "2026-11-02"}},
	} {
		checkIndicators(t, c.month, getMonthReport(t, weather, c.month).Indicators, c.want)
	}
}

func TestMonthReportSummary(t *testing.T) {
	nov := getMonthReport(t, reportFixture(t), "2026-11")
	if nov.Days != 4 || nov.IncompleteDays != 1 {
		t.Errorf("days = %d incomplete = %d, want 4 and 1", nov.Days, nov.IncompleteDays)
	}
	if nov.Summary.TempMean == nil || !closeTo(*nov.Summary.TempMean, 1.75) {
		t.Errorf("temp_mean = %v, want 1.75", nov.Summary.TempMean)
	}
	wantRecord(t, "temp_max", nov.Summary.TempMax, 8, "2026-11-01")
	wantRecord(t, "temp_min", nov.Summary.TempMin, -5, "2026-11-03")
	wantRecord(t, "wettest_day", nov.Summary.WettestDay, 3, "2026-11-02")
	if !closeTo(nov.Summary.RainTotal, 5) {
		t.Errorf("rain_total = %v, want 5", nov.Summary.RainTotal)
	}
	if !nov.SnowCaveat || getMonthReport(t, reportFixture(t), "2026-07").SnowCaveat {
		t.Errorf("snow caveat: want it in November and not in July")
	}
}

func TestMonthReportSpells(t *testing.T) {
	nov := getMonthReport(t, reportFixture(t), "2026-11").Indicators
	wantRecord(t, "dry spell", nov.LongestDrySpell, 1, "2026-11-01")
	wantRecord(t, "wet spell", nov.LongestWetSpell, 2, "2026-11-02")
	if nov.LongestWetSpell.Until != "2026-11-03" {
		t.Errorf("wet spell until %s, want 2026-11-03", nov.LongestWetSpell.Until)
	}
}

func TestMonthReportEarlierYears(t *testing.T) {
	weather := newTestDB(t)
	for _, s := range []recordDaySpec{
		{2024, 11, 1, 288, 2, -2, 1, 1010, 1000, 4},
		{2025, 11, 1, 288, 8, 2, 1, 1010, 1000, 7},
		{2025, 12, 1, 288, 8, 2, 1, 1010, 1000, 50},
		{2026, 11, 1, 288, 8, 2, 1, 1010, 1000, 1},
		{2027, 11, 1, 288, 8, 2, 1, 1010, 1000, 9},
	} {
		insertRecordDay(t, weather, s)
	}
	var rep MonthReport
	if code := getJSON(t, "/api/reports/month/2026-11", nil, weather, &rep); code != http.StatusOK {
		t.Fatalf("status = %d", code)
	}
	if rep.Days != 1 || !closeTo(rep.Summary.RainTotal, 1) {
		t.Errorf("month days %d rain %v, want 1 and 1", rep.Days, rep.Summary.RainTotal)
	}
	if len(rep.EarlierYears) != 2 {
		t.Fatalf("earlier years = %+v, want 2025 and 2024", rep.EarlierYears)
	}
	last, first := rep.EarlierYears[0], rep.EarlierYears[1]
	if last.Period != "2025-11" || !closeTo(last.Summary.RainTotal, 7) || first.Period != "2024-11" || !first.SnowCaveat {
		t.Errorf("earlier years = %+v", rep.EarlierYears)
	}
}

func TestYearReportMatchesMonths(t *testing.T) {
	year := getYearReport(t, reportFixture(t))
	checkIndicators(t, "year", year.Indicators, wantIndicators{
		frost: 4, ice: 1, hot: 2, tropical: 2, rain: 4, effective: 53.5, heating: 103,
		autumnFrost: "2026-11-02", springFrost: "2026-03-25",
	})
	if len(year.Months) != 3 {
		t.Fatalf("months = %d, want 3", len(year.Months))
	}
	var rain, effective, heating float64
	var frost, rainDays, days int
	for _, m := range year.Months {
		rain += m.Summary.RainTotal
		effective += m.Indicators.EffectiveHeatSum
		heating += m.Indicators.HeatingDegreeDays
		frost += m.Indicators.FrostDays
		rainDays += m.Indicators.RainDays
		days += m.Days
	}
	if !closeTo(rain, year.Summary.RainTotal) || !closeTo(rain, 8) {
		t.Errorf("monthly rain sums to %v, year says %v, want 8", rain, year.Summary.RainTotal)
	}
	if !closeTo(effective, year.Indicators.EffectiveHeatSum) || !closeTo(heating, year.Indicators.HeatingDegreeDays) {
		t.Errorf("monthly sums %v and %v differ from the year's %v and %v", effective, heating,
			year.Indicators.EffectiveHeatSum, year.Indicators.HeatingDegreeDays)
	}
	if frost != year.Indicators.FrostDays || rainDays != year.Indicators.RainDays || days != year.Days {
		t.Errorf("monthly counts %d/%d/%d differ from the year's", frost, rainDays, days)
	}
	if year.Months[0].Period != "2026-03" || !year.Months[0].SnowCaveat || year.Months[1].SnowCaveat {
		t.Errorf("months = %+v, want March first with a snow caveat and July without", year.Months)
	}
}

func TestYearReportSummaryAndRecords(t *testing.T) {
	year := getYearReport(t, reportFixture(t))
	if year.Summary.TempMean == nil || !closeTo(*year.Summary.TempMean, 83.5/10) {
		t.Errorf("temp_mean = %v, want 8.35", year.Summary.TempMean)
	}
	wantRecord(t, "temp_max", year.Summary.TempMax, 30, "2026-07-10")
	wantRecord(t, "temp_min", year.Summary.TempMin, -5, "2026-11-03")
	wantRecord(t, "records temp_max", year.Records.TempMax, 30, "2026-07-10")
	wantRecord(t, "records wettest_month", year.Records.WettestMonth, 5, "2026-11")
	// The dry spell has 1 day: the 15th and 20th of March are not consecutive.
	wantRecord(t, "dry spell", year.Indicators.LongestDrySpell, 1, "2026-03-15")
}

func TestYearReportCumulativeRainEndsAtTotal(t *testing.T) {
	year := getYearReport(t, reportFixture(t))
	got := year.CumulativeRain
	// The incomplete 5th of November, with 99 mm, has no entry.
	if len(got) != 10 {
		t.Fatalf("cumulative rain = %+v, want the 10 complete days", got)
	}
	if got[0] != (CumulativeRain{Day: "2026-03-15", Total: 0}) {
		t.Errorf("first = %+v, want 0 on 2026-03-15", got[0])
	}
	last := got[len(got)-1]
	if last.Day != "2026-11-04" || !closeTo(last.Total, 8) || !closeTo(last.Total, year.Summary.RainTotal) {
		t.Errorf("last = %+v, rain_total %v, want 8 on 2026-11-04", last, year.Summary.RainTotal)
	}
}

func TestReportDrySpellBrokenByIncompleteDay(t *testing.T) {
	weather := newTestDB(t)
	for _, s := range []recordDaySpec{
		{2026, 6, 1, 288, 20, 10, 1, 1010, 1000, 0},
		{2026, 6, 2, 100, 20, 10, 1, 1010, 1000, 0},
		{2026, 6, 3, 288, 20, 10, 1, 1010, 1000, 0},
	} {
		insertRecordDay(t, weather, s)
	}
	wantRecord(t, "dry spell", getMonthReport(t, weather, "2026-06").Indicators.LongestDrySpell, 1, "2026-06-01")
}

func TestReportRejectsBadPeriod(t *testing.T) {
	weather := newTestDB(t)
	for _, path := range []string{"/api/reports/month/2026-13", "/api/reports/month/2026", "/api/reports/year/abc", "/api/reports/year/0"} {
		var out PeriodReport
		if code := getJSON(t, path, nil, weather, &out); code != http.StatusBadRequest {
			t.Errorf("%s: status = %d, want 400", path, code)
		}
	}
}

func TestReportOfEmptyPeriod(t *testing.T) {
	rep := getMonthReport(t, newTestDB(t), "2026-01")
	if rep.Days != 0 || rep.Summary.TempMax != nil || rep.Summary.RainTotal != 0 || rep.SnowCaveat {
		t.Errorf("empty month report = %+v", rep)
	}
}
