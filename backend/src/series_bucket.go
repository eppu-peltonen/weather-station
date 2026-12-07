package main

import (
	"time"

	"weather-station/api/localday"
)

const (
	rawStep  = 5 * time.Minute // the station's reporting grid
	hourStep = time.Hour

	autoRawUpTo  = 3 * 24 * time.Hour  // auto: raw up to 3 days
	autoHourUpTo = 45 * 24 * time.Hour // auto: hour up to 45 days
	autoDayYears = 3                   // auto: day up to 3 years, month beyond
)

// seriesBucket is the closed set of resolutions /api/series offers.
type seriesBucket string

const (
	bucketRaw   seriesBucket = "raw"
	bucketHour  seriesBucket = "hour"
	bucketDay   seriesBucket = "day"
	bucketMonth seriesBucket = "month"
	bucketAuto  seriesBucket = "auto"
)

func (b seriesBucket) valid() bool {
	switch b {
	case bucketRaw, bucketHour, bucketDay, bucketMonth, bucketAuto:
		return true
	}
	return false
}

// fromDerived tells whether the buckets are read from daily_summary rather than the weather table.
func (b seriesBucket) fromDerived() bool { return b == bucketDay || b == bucketMonth }

// autoBucket picks the resolution for a range: raw up to 3 days, hour up to 45 days, day up to 3 years, month beyond.
func autoBucket(from, to time.Time) seriesBucket {
	span := to.Sub(from)
	switch {
	case span <= autoRawUpTo:
		return bucketRaw
	case span <= autoHourUpTo:
		return bucketHour
	case !to.After(from.AddDate(autoDayYears, 0, 0)):
		return bucketDay
	}
	return bucketMonth
}

// bucketCount is how many buckets a range holds. Day and month buckets are local calendar
// days and months; a range touching part of one counts it.
func bucketCount(req seriesRequest) int64 {
	from, to := req.From, req.To
	switch req.Bucket {
	case bucketDay:
		first, last := localDays(req.Zone, from, to)
		return int64(civil(last).Sub(civil(first))/(24*time.Hour)) + 1
	case bucketMonth:
		first, last := localDays(req.Zone, from, to)
		return int64((last.Year-first.Year)*12+int(last.Month)-int(first.Month)) + 1
	case bucketHour:
		return int64(to.Sub(from)/hourStep) + 1
	}
	return int64(to.Sub(from)/rawStep) + 1
}

func (b seriesBucket) step() time.Duration {
	if b == bucketHour {
		return hourStep
	}
	return rawStep
}

// localDays returns the local days holding the first and the last instant of [from, to).
func localDays(zone localday.Zone, from, to time.Time) (first, last localday.Day) {
	return zone.DayAt(from.UnixMilli()), zone.DayAt(to.UnixMilli() - 1)
}

func civil(d localday.Day) time.Time {
	return time.Date(d.Year, d.Month, d.Day, 0, 0, 0, 0, time.UTC)
}
