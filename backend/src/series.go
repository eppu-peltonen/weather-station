package main

import (
	"database/sql"
	"fmt"
	"math"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"weather-station/api/localday"
)

// maxSeriesBuckets is the most points one /api/series response may hold.
const maxSeriesBuckets = 1500

// seriesRequest is a validated /api/series query.
type seriesRequest struct {
	From, To time.Time
	Fields   []string
	Bucket   seriesBucket
	// Zone cuts the day and month buckets.
	Zone localday.Zone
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
	// Bucket is the resolution used, which is what auto resolved to.
	Bucket seriesBucket           `json:"bucket"`
	T      []int64                `json:"t"`
	Fields map[string]seriesField `json:"fields"`
	// Incomplete flags each day bucket that has under 80 % of its expected rows; only day buckets carry it.
	Incomplete []bool `json:"incomplete,omitempty"`
}

// parseSeriesRequest validates the query values; every error says how to fix the request.
// A field the audience may not read is refused like an unknown one.
func parseSeriesRequest(zone localday.Zone, a audience, q url.Values) (seriesRequest, error) {
	req := seriesRequest{Bucket: seriesBucket(q.Get("bucket")), Zone: zone}
	if !req.Bucket.valid() {
		return req, fmt.Errorf("bucket %q is not supported: use raw, hour, day, month or auto", q.Get("bucket"))
	}
	var err error
	if req.From, req.To, err = parseTimeRange(q.Get("from"), q.Get("to")); err != nil {
		return req, err
	}
	if req.Bucket == bucketAuto {
		req.Bucket = autoBucket(req.From, req.To)
	}
	if bucketCount(req) > maxSeriesBuckets {
		return req, tooLongError(req.Bucket)
	}
	if req.Fields, err = parseSeriesFields(q.Get("fields"), a); err != nil {
		return req, err
	}
	return req, nil
}

func tooLongError(b seriesBucket) error {
	if b == bucketMonth {
		return fmt.Errorf("range is too long for bucket month: at most %d months; ask for a shorter range", maxSeriesBuckets)
	}
	if b.fromDerived() {
		return fmt.Errorf("range is too long for bucket %s: at most %d buckets; ask for a shorter range or use bucket=auto", b, maxSeriesBuckets)
	}
	max := time.Duration(maxSeriesBuckets-1) * b.step()
	return fmt.Errorf("range is too long for bucket %s: the longest range is %s (%d buckets); ask for a shorter range or use a coarser bucket", b, max, maxSeriesBuckets)
}

func parseSeriesFields(fields string, a audience) ([]string, error) {
	if fields == "" {
		var names []string
		for _, m := range metaMeasures {
			if a.sees(m.name) {
				names = append(names, m.name)
			}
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
		if _, ok := seriesColumn(name); !ok || !a.sees(name) {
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

// handleSeries reads raw and hour buckets from the weather table, day and month buckets from the derived store.
func handleSeries(db, derived *sql.DB, zone localday.Zone) gin.HandlerFunc {
	return func(c *gin.Context) {
		req, err := parseSeriesRequest(zone, audienceOf(c), c.Request.URL.Query())
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		var dto *SeriesDto
		if req.Bucket.fromDerived() {
			dto, err = getDailySeries(c.Request.Context(), derived, req)
		} else {
			dto, err = getSeries(c.Request.Context(), db, req)
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, dto)
	}
}
