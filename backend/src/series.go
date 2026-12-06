package main

import (
	"database/sql"
	"fmt"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

// maxSeriesBuckets is the most points one /api/series response may hold.
const maxSeriesBuckets = 1500

const (
	rawStep  = 5 * time.Minute // the station's reporting grid
	hourStep = time.Hour
)

// seriesBucket is the closed set of resolutions /api/series offers.
type seriesBucket string

const (
	bucketRaw  seriesBucket = "raw"
	bucketHour seriesBucket = "hour"
)

func (b seriesBucket) step() time.Duration {
	if b == bucketHour {
		return hourStep
	}
	return rawStep
}

// seriesRequest is a validated /api/series query.
type seriesRequest struct {
	From, To time.Time
	Fields   []string
	Bucket   seriesBucket
}

// seriesField is one field's data. Raw responses fill Values; bucketed ones fill Min, Mean and Max.
type seriesField struct {
	Values []*float64 `json:"values,omitempty"`
	Min    []*float64 `json:"min,omitempty"`
	Mean   []*float64 `json:"mean,omitempty"`
	Max    []*float64 `json:"max,omitempty"`
}

// SeriesDto is the column-array response of /api/series.
type SeriesDto struct {
	T      []int64                `json:"t"`
	Fields map[string]seriesField `json:"fields"`
}

// parseSeriesRequest validates the query values; every error says how to fix the request.
func parseSeriesRequest(from, to, fields, bucket string) (seriesRequest, error) {
	req := seriesRequest{Bucket: seriesBucket(bucket)}
	if req.Bucket != bucketRaw && req.Bucket != bucketHour {
		return req, fmt.Errorf("bucket %q is not supported: use raw or hour", bucket)
	}
	var err error
	if req.From, err = time.Parse(time.RFC3339, from); err != nil {
		return req, fmt.Errorf("from %q is not a time: use RFC 3339, for example 2026-12-05T00:00:00Z", from)
	}
	if req.To, err = time.Parse(time.RFC3339, to); err != nil {
		return req, fmt.Errorf("to %q is not a time: use RFC 3339, for example 2026-12-06T00:00:00Z", to)
	}
	if !req.To.After(req.From) {
		return req, fmt.Errorf("to must be after from")
	}
	if n := int64(req.To.Sub(req.From)/req.Bucket.step()) + 1; n > maxSeriesBuckets {
		max := time.Duration(maxSeriesBuckets-1) * req.Bucket.step()
		return req, fmt.Errorf("range is too long for bucket %s: the longest range is %s (%d buckets); ask for a shorter range or use a coarser bucket", req.Bucket, max, maxSeriesBuckets)
	}
	if req.Fields, err = parseSeriesFields(fields); err != nil {
		return req, err
	}
	return req, nil
}

func parseSeriesFields(fields string) ([]string, error) {
	if fields == "" {
		names := make([]string, len(metaMeasures))
		for i, m := range metaMeasures {
			names[i] = m.name
		}
		return names, nil
	}
	var names []string
	seen := map[string]bool{}
	for _, name := range strings.Split(fields, ",") {
		if seen[name] {
			continue
		}
		seen[name] = true
		if _, ok := seriesColumn(name); !ok {
			return nil, fmt.Errorf("field %q is unknown: use names from /api/meta measures", name)
		}
		names = append(names, name)
	}
	return names, nil
}

func seriesColumn(name string) (string, bool) {
	for _, m := range metaMeasures {
		if m.name == name {
			return m.column, true
		}
	}
	return "", false
}

// toDisplayUnit converts a stored value; the only stored unit that differs is wind, in km/h.
func toDisplayUnit(name string, v *float64) *float64 {
	if v == nil || (name != "wind_speed" && name != "wind_gust") {
		return v
	}
	ms := *v / 3.6
	return &ms
}

// vectorMeanDegrees turns the mean of sin and cos of the directions back into degrees [0, 360).
func vectorMeanDegrees(sinMean, cosMean *float64) *float64 {
	if sinMean == nil || cosMean == nil {
		return nil
	}
	deg := math.Atan2(*sinMean, *cosMean) * 180 / math.Pi
	if deg < 0 {
		deg += 360
	}
	return &deg
}

func handleSeries(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		req, err := parseSeriesRequest(c.Query("from"), c.Query("to"), c.Query("fields"), c.Query("bucket"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		dto, err := getSeries(c.Request.Context(), db, req)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, dto)
	}
}
