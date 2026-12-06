package main

import (
	"context"
	"database/sql"
	"math"
	"time"

	"saa-asema/api/helsinki"
)

// summaryRange returns the first and last daily_summary keys a request reads. Month buckets
// read whole months so a partly covered month still adds up to its full total.
func summaryRange(req seriesRequest) (fromKey, toKey string) {
	first, last := localDays(req.From, req.To)
	if req.Bucket == bucketMonth {
		first = helsinki.DayOf(first.Year, first.Month, 1)
		last = helsinki.DayOf(last.Year, last.Month+1, 0)
	}
	return dayKey(first), dayKey(last)
}

// bucketKey groups a daily_summary key: its own day, or its month (2026-12).
func bucketKey(b seriesBucket, day string) string {
	if b == bucketMonth {
		return day[:len("2006-01")]
	}
	return day
}

// bucketStartMs is the start of the local day or month a bucket key names.
func bucketStartMs(b seriesBucket, key string) int64 {
	if b == bucketMonth {
		key += "-01"
	}
	t, _ := time.Parse(dayKeyLayout, key) // keys are written by dayKey, so they parse
	return helsinki.DayOf(t.Year(), t.Month(), t.Day()).StartMs
}

// getDailySeries answers day and month buckets from daily_summary.
func getDailySeries(ctx context.Context, derived *sql.DB, req seriesRequest) (*SeriesDto, error) {
	fromKey, toKey := summaryRange(req)
	records, err := loadSummaries(ctx, derived, fromKey, toKey)
	if err != nil {
		return nil, err
	}
	return seriesFromSummaries(req, records), nil
}

// seriesFromSummaries is pure: it merges the records of each bucket and lays them out as columns.
// Rain has one value per bucket, the rain total; wind direction has only a mean.
// Day buckets also say which days are incomplete.
func seriesFromSummaries(req seriesRequest, records []summaryRecord) *SeriesDto {
	dto := &SeriesDto{Bucket: req.Bucket, T: []int64{}, Fields: map[string]seriesField{}}
	for _, name := range req.Fields {
		dto.Fields[name] = seriesField{}
	}
	for start := 0; start < len(records); {
		key := bucketKey(req.Bucket, records[start].Day)
		end := start
		for end < len(records) && bucketKey(req.Bucket, records[end].Day) == key {
			end++
		}
		merged := mergeSummaries(records[start:end])
		dto.T = append(dto.T, bucketStartMs(req.Bucket, key))
		appendSummary(dto, req.Fields, merged)
		if req.Bucket == bucketDay {
			dto.Incomplete = append(dto.Incomplete, records[start].Incomplete)
		}
		start = end
	}
	return dto
}

func appendSummary(dto *SeriesDto, fields []string, s daySummary) {
	for _, name := range fieldIndexes(fields) {
		f := dto.Fields[name.name]
		switch name.name {
		case "wind_dir":
			f.Mean = append(f.Mean, s.WindDirMean)
		case "rain":
			f.Values = append(f.Values, s.RainTotal)
		default:
			m := s.Measures[name.index]
			f.Min = append(f.Min, extremeValue(m.Min))
			f.Mean = append(f.Mean, m.Mean)
			f.Max = append(f.Max, extremeValue(m.Max))
		}
		dto.Fields[name.name] = f
	}
}

type fieldIndex struct {
	name  string
	index int // position in metaMeasures
}

func fieldIndexes(fields []string) []fieldIndex {
	out := make([]fieldIndex, len(fields))
	for i, name := range fields {
		for j, m := range metaMeasures {
			if m.name == name {
				out[i] = fieldIndex{name, j}
			}
		}
	}
	return out
}

// mergeSummaries combines days into one summary: lowest minimum, highest maximum, the mean
// weighted by each day's row count, the vector mean of the daily wind directions, and the
// sum of the daily rain totals.
func mergeSummaries(days []summaryRecord) daySummary {
	out := daySummary{Measures: make([]measureSummary, len(metaMeasures))}
	for _, d := range days {
		out.Rows += d.Rows
		if d.RainTotal != nil {
			total := *d.RainTotal
			if out.RainTotal != nil {
				total += *out.RainTotal
			}
			out.RainTotal = &total
		}
	}
	for i := range metaMeasures {
		out.Measures[i] = mergeMeasure(days, i)
	}
	out.WindDirMean = mergeWindDir(days)
	return out
}

func mergeMeasure(days []summaryRecord, idx int) measureSummary {
	var out measureSummary
	var sum float64
	var rows int
	for _, d := range days {
		m := d.Measures[idx]
		if m.Min != nil && (out.Min == nil || m.Min.Value < out.Min.Value) {
			out.Min = m.Min
		}
		if m.Max != nil && (out.Max == nil || m.Max.Value > out.Max.Value) {
			out.Max = m.Max
		}
		if m.Mean != nil {
			sum += *m.Mean * float64(d.Rows)
			rows += d.Rows
		}
	}
	if rows > 0 {
		mean := sum / float64(rows)
		out.Mean = &mean
	}
	return out
}

func mergeWindDir(days []summaryRecord) *float64 {
	var sinSum, cosSum, weight float64
	for _, d := range days {
		if d.WindDirMean == nil {
			continue
		}
		rad := *d.WindDirMean * math.Pi / 180
		w := float64(d.Rows)
		sinSum += math.Sin(rad) * w
		cosSum += math.Cos(rad) * w
		weight += w
	}
	if weight == 0 {
		return nil
	}
	sinMean, cosMean := sinSum/weight, cosSum/weight
	return vectorMeanDegrees(&sinMean, &cosMean)
}
