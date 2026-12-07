package main

import (
	"math"

	"weather-station/api/localday"
)

// weatherSample is one weather row's measures, in metaMeasures order, in stored units.
type weatherSample struct {
	AtMs   int64
	Values []*float64
}

// extreme is a value and the time it first occurred.
type extreme struct {
	Value float64
	AtMs  int64
}

// measureSummary is one measure over a day, in display units. Fields are nil when the day
// has no value for the measure.
type measureSummary struct {
	Min, Max *extreme
	Mean     *float64
}

// daySummary is everything the derived store keeps for one local day.
type daySummary struct {
	Rows int
	// Incomplete is set when the day has fewer than minCompleteShare of its expected rows.
	Incomplete bool
	Measures   []measureSummary // metaMeasures order; the wind_dir and rain entries stay empty, see WindDirMean and RainTotal
	// WindDirMean is the vector mean of the wind direction in degrees [0, 360).
	WindDirMean *float64
	// RainTotal is the highest value of the daily rain counter within the day.
	RainTotal *float64
}

// summarizeDay is pure: it reduces the samples of one local day to its summary.
func summarizeDay(day localday.Day, samples []weatherSample) daySummary {
	s := daySummary{Rows: len(samples), Incomplete: isIncomplete(day, len(samples)), Measures: make([]measureSummary, len(metaMeasures))}
	for i, m := range metaMeasures {
		switch m.name {
		case "wind_dir":
			s.WindDirMean = vectorMean(samples, i)
		case "rain":
			s.RainTotal = highest(samples, i)
		default:
			s.Measures[i] = summarizeMeasure(m.name, samples, i)
		}
	}
	return s
}

func summarizeMeasure(name string, samples []weatherSample, idx int) measureSummary {
	var out measureSummary
	var sum float64
	var n int
	for _, smp := range samples {
		if smp.Values[idx] == nil {
			continue
		}
		v := *toDisplayUnit(name, smp.Values[idx])
		sum += v
		n++
		if out.Min == nil || v < out.Min.Value {
			out.Min = &extreme{v, smp.AtMs}
		}
		if out.Max == nil || v > out.Max.Value {
			out.Max = &extreme{v, smp.AtMs}
		}
	}
	if n > 0 {
		mean := sum / float64(n)
		out.Mean = &mean
	}
	return out
}

func highest(samples []weatherSample, idx int) *float64 {
	var best *float64
	for _, smp := range samples {
		if v := smp.Values[idx]; v != nil && (best == nil || *v > *best) {
			best = v
		}
	}
	return best
}

func vectorMean(samples []weatherSample, idx int) *float64 {
	var sinSum, cosSum float64
	var n int
	for _, smp := range samples {
		if smp.Values[idx] == nil {
			continue
		}
		rad := *smp.Values[idx] * math.Pi / 180
		sinSum += math.Sin(rad)
		cosSum += math.Cos(rad)
		n++
	}
	if n == 0 {
		return nil
	}
	sinMean, cosMean := sinSum/float64(n), cosSum/float64(n)
	return vectorMeanDegrees(&sinMean, &cosMean)
}

// stationIntervalMs is the station's reporting interval: 288 rows on a 24 hour day.
const stationIntervalMs = 5 * 60 * 1000

// minCompleteShare is the part of its expected rows a day needs to count as complete.
const minCompleteShare = 0.8

// isIncomplete is pure: it tells whether rows is under 80 % of the rows the local day should
// have, which scales with its length (23 and 25 hour days at clock changes).
func isIncomplete(day localday.Day, rows int) bool {
	expected := float64((day.EndMs - day.StartMs) / stationIntervalMs)
	return float64(rows) < minCompleteShare*expected
}
