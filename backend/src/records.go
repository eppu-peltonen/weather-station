package main

import (
	"database/sql"
	"fmt"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"

	"saa-asema/api/helsinki"
)

// recordsScope is which days /api/records looks at.
type recordsScope string

const (
	scopeAll   recordsScope = "all"
	scopeYear  recordsScope = "year"
	scopeMonth recordsScope = "month"
)

// recordsRequest is a validated /api/records query. Year is set for scopeYear and Month for scopeMonth.
type recordsRequest struct {
	Scope recordsScope
	Year  int
	Month time.Month
}

func parseRecordsRequest(scope, year, month string) (recordsRequest, error) {
	switch recordsScope(scope) {
	case scopeAll:
		return recordsRequest{Scope: scopeAll}, nil
	case scopeYear:
		y, err := strconv.Atoi(year)
		if err != nil || y < 1 || y > 9999 {
			return recordsRequest{}, fmt.Errorf("year %q is not a year: use scope=year&year=2026", year)
		}
		return recordsRequest{Scope: scopeYear, Year: y}, nil
	case scopeMonth:
		m, err := strconv.Atoi(month)
		if err != nil || m < 1 || m > 12 {
			return recordsRequest{}, fmt.Errorf("month %q is not a month: use scope=month&month=1 to 12", month)
		}
		return recordsRequest{Scope: scopeMonth, Month: time.Month(m)}, nil
	}
	return recordsRequest{}, fmt.Errorf("scope %q is unknown: use all, year or month", scope)
}

// dayKeys returns the first and last daily_summary key that can be in scope.
func (r recordsRequest) dayKeys() (from, to string) {
	if r.Scope == scopeYear {
		return fmt.Sprintf("%04d-01-01", r.Year), fmt.Sprintf("%04d-12-31", r.Year)
	}
	return "0001-01-01", "9999-12-31"
}

// includes tells whether the day is in scope; a month scope covers that month in every year.
func (r recordsRequest) includes(day time.Time) bool {
	return r.Scope != scopeMonth || day.Month() == r.Month
}

// Record is one record: its value, the local day (or month, as 2026-12) it was set, and for
// point records the instant in epoch milliseconds.
type Record struct {
	Value float64 `json:"value"`
	Date  string  `json:"date"`
	At    *int64  `json:"at,omitempty"`
	// Until is the last day of a dry spell.
	Until string `json:"until,omitempty"`
}

// RecordsDto is the response of /api/records. A record is null when no complete day has a value for it.
type RecordsDto struct {
	TempMax      *Record `json:"temp_max"`
	TempMin      *Record `json:"temp_min"`
	DailySwing   *Record `json:"daily_swing"`
	WettestDay   *Record `json:"wettest_day"`
	WettestMonth *Record `json:"wettest_month"`
	GustMax      *Record `json:"gust_max"`
	PressureMax  *Record `json:"pressure_max"`
	PressureMin  *Record `json:"pressure_min"`
	// DryDays is the longest run of consecutive complete days without rain; Value is its length in days.
	DryDays *Record `json:"dry_spell"`
}

// recordDay is one complete day in scope.
type recordDay struct {
	Date time.Time
	summaryRecord
}

// recordDays is pure: it keeps the complete days in scope, oldest first. Incomplete days cannot set records.
func recordDays(req recordsRequest, all []summaryRecord) []recordDay {
	var out []recordDay
	for _, rec := range all {
		date, err := time.Parse(dayKeyLayout, rec.Day)
		if rec.Incomplete || err != nil || !req.includes(date) {
			continue
		}
		out = append(out, recordDay{Date: date, summaryRecord: rec})
	}
	return out
}

// better is a strict comparison, so the earliest of equal values keeps the record.
type better func(candidate, best float64) bool

func higher(c, b float64) bool { return c > b }
func lower(c, b float64) bool  { return c < b }

func measureOf(name string) int {
	for i, m := range metaMeasures {
		if m.name == name {
			return i
		}
	}
	panic("unknown measure " + name)
}

// pointRecord finds the best daily extreme of a measure; pickMax selects the daily maximum over the minimum.
func pointRecord(days []recordDay, measure string, pickMax bool, wins better) *Record {
	idx := measureOf(measure)
	var best *Record
	for _, d := range days {
		e := d.Measures[idx].Min
		if pickMax {
			e = d.Measures[idx].Max
		}
		if e != nil && (best == nil || wins(e.Value, best.Value)) {
			at := e.AtMs
			best = &Record{Value: e.Value, Date: dayKey(helsinki.DayAt(e.AtMs)), At: &at}
		}
	}
	return best
}

func dayRecord(days []recordDay, value func(recordDay) *float64) *Record {
	var best *Record
	for _, d := range days {
		if v := value(d); v != nil && (best == nil || *v > best.Value) {
			best = &Record{Value: *v, Date: d.Day}
		}
	}
	return best
}

func daySwing(d recordDay) *float64 {
	t := d.Measures[measureOf("temp_c")]
	if t.Min == nil || t.Max == nil {
		return nil
	}
	swing := t.Max.Value - t.Min.Value
	return &swing
}

func dayRain(d recordDay) *float64 { return d.RainTotal }

// wettestMonth sums the daily rain totals per calendar month and returns the highest sum.
func wettestMonth(days []recordDay) *Record {
	sums := map[string]float64{}
	var order []string
	for _, d := range days {
		if d.RainTotal == nil {
			continue
		}
		key := d.Day[:len(dayKeyLayout)-3]
		if _, seen := sums[key]; !seen {
			order = append(order, key)
		}
		sums[key] += *d.RainTotal
	}
	var best *Record
	for _, key := range order {
		if best == nil || sums[key] > best.Value {
			best = &Record{Value: sums[key], Date: key}
		}
	}
	return best
}

// driestSpell finds the longest run of consecutive days with no rain. A missing or incomplete
// day, or one without a rain value, ends a run because its rain is unknown.
func driestSpell(days []recordDay) *Record {
	var best *Record
	var runStart, prev time.Time
	var length int
	for _, d := range days {
		if d.RainTotal == nil || *d.RainTotal > 0 {
			length = 0
			continue
		}
		if length > 0 && d.Date.Equal(prev.AddDate(0, 0, 1)) {
			length++
		} else {
			runStart, length = d.Date, 1
		}
		prev = d.Date
		if best == nil || float64(length) > best.Value {
			best = &Record{Value: float64(length), Date: runStart.Format(dayKeyLayout), Until: prev.Format(dayKeyLayout)}
		}
	}
	return best
}

// buildRecords is pure: it finds every record among the complete days in scope.
func buildRecords(req recordsRequest, all []summaryRecord) RecordsDto {
	days := recordDays(req, all)
	return RecordsDto{
		TempMax:      pointRecord(days, "temp_c", true, higher),
		TempMin:      pointRecord(days, "temp_c", false, lower),
		DailySwing:   dayRecord(days, daySwing),
		WettestDay:   dayRecord(days, dayRain),
		WettestMonth: wettestMonth(days),
		GustMax:      pointRecord(days, "wind_gust", true, higher),
		PressureMax:  pointRecord(days, "pressure", true, higher),
		PressureMin:  pointRecord(days, "pressure", false, lower),
		DryDays:      driestSpell(days),
	}
}

func handleRecords(derived *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		req, err := parseRecordsRequest(c.Query("scope"), c.Query("year"), c.Query("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		from, to := req.dayKeys()
		all, err := loadSummaries(c.Request.Context(), derived, from, to)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, buildRecords(req, all))
	}
}
