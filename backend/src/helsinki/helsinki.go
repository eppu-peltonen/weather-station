// Package helsinki owns the definition of a "day" for the weather history: a calendar day in
// Europe/Helsinki, which is 23 or 25 hours long at clock changes. Time zone data is embedded
// in the binary so the result does not depend on the host.
package helsinki

import (
	"fmt"
	"time"
	_ "time/tzdata" // embed the tz database
)

// dateTextLayout is the text form of the weather table's date column, always written in UTC.
const dateTextLayout = "2006-01-02 15:04:05 -0700 MST"

// ZoneName is the station time zone.
const ZoneName = "Europe/Helsinki"

var location = mustLoad(ZoneName)

func mustLoad(name string) *time.Location {
	loc, err := time.LoadLocation(name)
	if err != nil {
		panic(fmt.Sprintf("embedded time zone %q missing: %v", name, err))
	}
	return loc
}

// Day is one Helsinki calendar day as a half-open UTC interval [Start, End).
type Day struct {
	Year  int
	Month time.Month
	Day   int
	// StartMs and EndMs are epoch milliseconds; End is the start of the next local day.
	StartMs, EndMs int64
	// StartText and EndText are the same instants in the weather table's date text form.
	StartText, EndText string
}

// DayOf returns the local day for a calendar date.
func DayOf(year int, month time.Month, day int) Day {
	start := time.Date(year, month, day, 0, 0, 0, 0, location)
	y, m, d := start.Date() // normalises out-of-range input such as day 32
	start = time.Date(y, m, d, 0, 0, 0, 0, location)
	end := time.Date(y, m, d+1, 0, 0, 0, 0, location)
	return Day{
		Year: y, Month: m, Day: d,
		StartMs: start.UnixMilli(), EndMs: end.UnixMilli(),
		StartText: DateText(start), EndText: DateText(end),
	}
}

// DayAt maps an epoch millisecond timestamp to the local day containing it.
func DayAt(epochMs int64) Day {
	y, m, d := time.UnixMilli(epochMs).In(location).Date()
	return DayOf(y, m, d)
}

// DateText formats an instant in the weather table's date text form (UTC).
func DateText(t time.Time) string {
	return t.UTC().Format(dateTextLayout)
}
