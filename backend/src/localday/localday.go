// Package localday owns the definition of a "day" for the weather history: a calendar day in
// the station's time zone, which is 23 or 25 hours long at clock changes. Time zone data is embedded
// in the binary so the result does not depend on the host.
package localday

import (
	"fmt"
	"time"
	_ "time/tzdata" // embed the tz database
)

// dateTextLayout is the text form of the weather table's date column, always written in UTC.
const dateTextLayout = "2006-01-02 15:04:05 -0700 MST"

// Zone is the time zone whose calendar days the history is cut into. Get one from Load.
type Zone struct{ location *time.Location }

// Load returns the zone with an IANA name such as America/Denver. "Local" is refused: it
// means whatever zone the host happens to be in.
func Load(name string) (Zone, error) {
	if name == "" || name == "Local" {
		return Zone{}, fmt.Errorf("%q is not an IANA time zone name", name)
	}
	loc, err := time.LoadLocation(name)
	if err != nil {
		return Zone{}, err
	}
	return Zone{loc}, nil
}

// Name is the IANA name the zone was loaded with.
func (z Zone) Name() string { return z.location.String() }

// Day is one local calendar day as a half-open UTC interval [Start, End).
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
func (z Zone) DayOf(year int, month time.Month, day int) Day {
	date := time.Date(year, month, day, 0, 0, 0, 0, time.UTC) // normalises out-of-range input such as day 32
	y, m, d := date.Date()
	start, end := z.startOf(date), z.startOf(date.AddDate(0, 0, 1))
	return Day{
		Year: y, Month: m, Day: d,
		StartMs: start.UnixMilli(), EndMs: end.UnixMilli(),
		StartText: DateText(start), EndText: DateText(end),
	}
}

// startOf returns the first instant of a calendar date, given as its midnight in UTC. Some
// zones change their clocks at midnight, which time.Date does not settle: a skipped midnight
// starts the day at the change, and a repeated one at its first occurrence.
func (z Zone) startOf(date time.Time) time.Time {
	// midnightAt reads the date's midnight with the offset in force at another instant.
	midnightAt := func(probe time.Time) time.Time {
		_, offset := probe.In(z.location).Zone()
		return date.Add(-time.Duration(offset) * time.Second).In(z.location)
	}
	before, after := midnightAt(date.AddDate(0, 0, -1)), midnightAt(date.AddDate(0, 0, 1))
	if after.Before(before) && after.Day() == date.Day() {
		return after
	}
	if before.Day() == date.Day() {
		return before
	}
	return after
}

// DayAt maps an epoch millisecond timestamp to the local day containing it.
func (z Zone) DayAt(epochMs int64) Day {
	y, m, d := time.UnixMilli(epochMs).In(z.location).Date()
	return z.DayOf(y, m, d)
}

// DateText formats an instant in the weather table's date text form (UTC).
func DateText(t time.Time) string {
	return t.UTC().Format(dateTextLayout)
}
