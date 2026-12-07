package main

import (
	"database/sql"
	"fmt"
	"maps"
	"net/http"
	"slices"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

const monthKeyLayout = "2006-01"

// reportPeriod is a calendar month (Month set) or year (Month zero) of local days.
type reportPeriod struct {
	Year  int
	Month time.Month
}

func parseMonthPeriod(text string) (reportPeriod, error) {
	t, err := time.Parse(monthKeyLayout, text)
	if err != nil {
		return reportPeriod{}, fmt.Errorf("month %q is not a month: use /api/reports/month/2026-12", text)
	}
	return reportPeriod{Year: t.Year(), Month: t.Month()}, nil
}

func parseYearPeriod(text string) (reportPeriod, error) {
	y, err := strconv.Atoi(text)
	if err != nil || y < 1 || y > 9999 {
		return reportPeriod{}, fmt.Errorf("year %q is not a year: use /api/reports/year/2026", text)
	}
	return reportPeriod{Year: y}, nil
}

func (p reportPeriod) label() string {
	if p.Month == 0 {
		return fmt.Sprintf("%04d", p.Year)
	}
	return fmt.Sprintf("%04d-%02d", p.Year, int(p.Month))
}

// dayKeys returns the first and last daily_summary key of the period.
func (p reportPeriod) dayKeys() (from, to string) {
	if p.Month == 0 {
		return p.label() + "-01-01", p.label() + "-12-31"
	}
	return p.label() + "-01", p.label() + "-31"
}

// ReportSummary holds the means, extremes and rain of a period, in display units. Means are
// means of the daily means; extremes carry the date and instant they happened.
type ReportSummary struct {
	TempMean      *float64 `json:"temp_mean"`
	TempMax       *Record  `json:"temp_max"`
	TempMin       *Record  `json:"temp_min"`
	HumidityMean  *float64 `json:"humidity_mean"`
	WindSpeedMean *float64 `json:"wind_speed_mean"`
	GustMax       *Record  `json:"gust_max"`
	PressureMean  *float64 `json:"pressure_mean"`
	PressureMax   *Record  `json:"pressure_max"`
	PressureMin   *Record  `json:"pressure_min"`
	// RainTotal is the sum of the daily rain totals, never the station's yearly counter.
	RainTotal  float64 `json:"rain_total"`
	WettestDay *Record `json:"wettest_day"`
}

// PeriodReport is the report of one month or year. Only complete days count; IncompleteDays
// tells how many days were left out.
type PeriodReport struct {
	Period         string `json:"period"`
	Days           int    `json:"days"`
	IncompleteDays int    `json:"incomplete_days"`
	// SnowCaveat is set when the period has frost days, so rain totals may undercount snow.
	SnowCaveat bool          `json:"snow_caveat"`
	Summary    ReportSummary `json:"summary"`
	Indicators Indicators    `json:"indicators"`
}

// MonthReport is a month's report with the same calendar month of earlier years.
type MonthReport struct {
	PeriodReport
	// EarlierYears has one report per earlier year that has days in this month, newest first.
	EarlierYears []PeriodReport `json:"earlier_years"`
}

// CumulativeRain is the rain of a period from its start through one day.
type CumulativeRain struct {
	Day   string  `json:"day"`
	Total float64 `json:"total"`
}

// YearReport is a year's report with its monthly table, records and rain day by day.
type YearReport struct {
	PeriodReport
	Months  []PeriodReport `json:"months"`
	Records RecordsDto     `json:"records"`
	// CumulativeRain has the days that count towards Summary.RainTotal, oldest first; the
	// last one's total equals it.
	CumulativeRain []CumulativeRain `json:"cumulative_rain"`
}

func meanOfDailyMeans(days []recordDay, measure string) *float64 {
	idx := measureOf(measure)
	var sum float64
	var n int
	for _, d := range days {
		if m := d.Measures[idx].Mean; m != nil {
			sum += *m
			n++
		}
	}
	if n == 0 {
		return nil
	}
	mean := sum / float64(n)
	return &mean
}

func totalRain(days []recordDay) float64 {
	var sum float64
	for _, d := range days {
		if d.RainTotal != nil {
			sum += *d.RainTotal
		}
	}
	return sum
}

// cumulativeRain is the running form of totalRain; a day without a rain total has no entry.
func cumulativeRain(days []recordDay) []CumulativeRain {
	out := []CumulativeRain{}
	var sum float64
	for _, d := range days {
		if d.RainTotal != nil {
			sum += *d.RainTotal
			out = append(out, CumulativeRain{Day: d.Day, Total: sum})
		}
	}
	return out
}

func buildSummary(days []recordDay) ReportSummary {
	return ReportSummary{
		TempMean:      meanOfDailyMeans(days, "temp_c"),
		TempMax:       pointRecord(days, "temp_c", true, higher),
		TempMin:       pointRecord(days, "temp_c", false, lower),
		HumidityMean:  meanOfDailyMeans(days, "humidity"),
		WindSpeedMean: meanOfDailyMeans(days, "wind_speed"),
		GustMax:       pointRecord(days, "wind_gust", true, higher),
		PressureMean:  meanOfDailyMeans(days, "pressure"),
		PressureMax:   pointRecord(days, "pressure", true, higher),
		PressureMin:   pointRecord(days, "pressure", false, lower),
		RainTotal:     totalRain(days),
		WettestDay:    dayRecord(days, dayRain),
	}
}

// buildPeriodReport is pure: it reports on the stored days of one period.
func buildPeriodReport(period string, stored []summaryRecord) PeriodReport {
	days := recordDays(recordsRequest{Scope: scopeAll}, stored)
	ind := buildIndicators(days)
	return PeriodReport{
		Period: period, Days: len(days), IncompleteDays: len(stored) - len(days),
		SnowCaveat: ind.FrostDays > 0, Summary: buildSummary(days), Indicators: ind,
	}
}

// buildMonthReport is pure: stored holds the days up to the month's end, oldest first.
func buildMonthReport(period reportPeriod, stored []summaryRecord) MonthReport {
	byYear := map[int][]summaryRecord{}
	for _, rec := range stored {
		if date, err := time.Parse(dayKeyLayout, rec.Day); err == nil && date.Month() == period.Month {
			byYear[date.Year()] = append(byYear[date.Year()], rec)
		}
	}
	report := MonthReport{
		PeriodReport: buildPeriodReport(period.label(), byYear[period.Year]),
		EarlierYears: []PeriodReport{},
	}
	earlier := slices.Sorted(maps.Keys(byYear))
	slices.Reverse(earlier)
	for _, year := range earlier {
		if year < period.Year {
			label := reportPeriod{Year: year, Month: period.Month}.label()
			report.EarlierYears = append(report.EarlierYears, buildPeriodReport(label, byYear[year]))
		}
	}
	return report
}

// buildYearReport is pure: it reports on a year's stored days, oldest first, with one row per month that has days.
func buildYearReport(year int, stored []summaryRecord) YearReport {
	byMonth := map[time.Month][]summaryRecord{}
	for _, rec := range stored {
		if date, err := time.Parse(dayKeyLayout, rec.Day); err == nil {
			byMonth[date.Month()] = append(byMonth[date.Month()], rec)
		}
	}
	report := YearReport{
		PeriodReport: buildPeriodReport(reportPeriod{Year: year}.label(), stored),
		Months:       []PeriodReport{},
		Records:      buildRecords(recordsRequest{Scope: scopeYear, Year: year}, stored),

		CumulativeRain: cumulativeRain(recordDays(recordsRequest{Scope: scopeAll}, stored)),
	}
	for m := time.January; m <= time.December; m++ {
		if rows := byMonth[m]; len(rows) > 0 {
			report.Months = append(report.Months, buildPeriodReport(reportPeriod{Year: year, Month: m}.label(), rows))
		}
	}
	return report
}

func handleReport(derived *sql.DB, parse func(string) (reportPeriod, error), param string) gin.HandlerFunc {
	return func(c *gin.Context) {
		period, err := parse(c.Param(param))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		from, to := period.dayKeys()
		if period.Month != 0 {
			from = "" // a month report also reads the earlier years
		}
		stored, err := loadSummaries(c.Request.Context(), derived, from, to)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		if period.Month == 0 {
			c.JSON(http.StatusOK, buildYearReport(period.Year, stored))
			return
		}
		c.JSON(http.StatusOK, buildMonthReport(period, stored))
	}
}
