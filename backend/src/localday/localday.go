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
	start := time.Date(year, month, day, 0, 0, 0, 0, z.location)
	y, m, d := start.Date() // normalises out-of-range input such as day 32
	start = time.Date(y, m, d, 0, 0, 0, 0, z.location)
	end := time.Date(y, m, d+1, 0, 0, 0, 0, z.location)
	return Day{
		Year: y, Month: m, Day: d,
		StartMs: start.UnixMilli(), EndMs: end.UnixMilli(),
		StartText: DateText(start), EndText: DateText(end),
	}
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
