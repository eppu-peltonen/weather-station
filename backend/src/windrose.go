package main

import (
	"database/sql"
	"fmt"
	"math"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// calmBelowMs is the speed in m/s under which the wind counts as calm (Beaufort 0).
const calmBelowMs = 0.5

// windroseSpeedEdgesMs are the lower bounds in m/s of the speed classes; the last class is open-ended.
var windroseSpeedEdgesMs = []float64{calmBelowMs, 2, 4, 6, 8, 10}

// windroseDirections are the 16 compass points, clockwise from north; sector i is centred on i*22.5 degrees.
var windroseDirections = []string{"N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"}

// windSample is one record's wind in stored units; nil is a missing value.
type windSample struct {
	SpeedKph *float64
	DirDeg   *float64
}

// windroseClass is one speed class in m/s; To is nil for the open-ended last class.
type windroseClass struct {
	From float64  `json:"from"`
	To   *float64 `json:"to"`
}

// WindroseDto is the response of /api/windrose.
type WindroseDto struct {
	// Directions are the 16 compass points, clockwise from north.
	Directions []string `json:"directions"`
	// SpeedClasses are the speed ranges in m/s; From is inclusive and To exclusive.
	SpeedClasses []windroseClass `json:"speed_classes"`
	// Counts[d][c] is the number of records with direction d and speed class c.
	Counts [][]int `json:"counts"`
	// Shares has the shape of Counts, in percent of Total.
	Shares [][]float64 `json:"shares"`
	// Calm is the number of records slower than 0.5 m/s, which have no direction.
	Calm int `json:"calm"`
	// CalmShare is Calm in percent of Total; CalmShare plus all Shares add up to 100.
	CalmShare float64 `json:"calm_share"`
	// Total is the number of records counted: those with a speed and, unless calm, a direction.
	Total int `json:"total"`
}

// windroseRequest is a validated /api/windrose query.
type windroseRequest struct {
	From, To time.Time
}

func parseWindroseRequest(from, to string) (windroseRequest, error) {
	var req windroseRequest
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
	return req, nil
}

// directionSector returns the index of the 16-point sector holding deg.
func directionSector(deg float64) int {
	sector := int(math.Floor((math.Mod(deg, 360)+11.25)/22.5)) % 16
	if sector < 0 {
		sector += 16
	}
	return sector
}

// speedClass returns the class index of a speed in m/s that is not calm.
func speedClass(ms float64) int {
	class := 0
	for i, edge := range windroseSpeedEdgesMs {
		if ms >= edge {
			class = i
		}
	}
	return class
}

func windroseClasses() []windroseClass {
	classes := make([]windroseClass, len(windroseSpeedEdgesMs))
	for i, from := range windroseSpeedEdgesMs {
		classes[i].From = from
		if i+1 < len(windroseSpeedEdgesMs) {
			to := windroseSpeedEdgesMs[i+1]
			classes[i].To = &to
		}
	}
	return classes
}

func buildWindrose(samples []windSample) WindroseDto {
	dto := WindroseDto{Directions: windroseDirections, SpeedClasses: windroseClasses()}
	dto.Counts = make([][]int, len(windroseDirections))
	dto.Shares = make([][]float64, len(windroseDirections))
	for d := range dto.Counts {
		dto.Counts[d] = make([]int, len(windroseSpeedEdgesMs))
		dto.Shares[d] = make([]float64, len(windroseSpeedEdgesMs))
	}
	for _, s := range samples {
		if s.SpeedKph == nil {
			continue
		}
		ms := *s.SpeedKph / 3.6
		switch {
		case ms < calmBelowMs:
			dto.Calm++
		case s.DirDeg != nil:
			dto.Counts[directionSector(*s.DirDeg)][speedClass(ms)]++
		default:
			continue
		}
		dto.Total++
	}
	if dto.Total == 0 {
		return dto
	}
	percent := func(n int) float64 { return float64(n) * 100 / float64(dto.Total) }
	dto.CalmShare = percent(dto.Calm)
	for d, row := range dto.Counts {
		for c, n := range row {
			dto.Shares[d][c] = percent(n)
		}
	}
	return dto
}

func handleWindrose(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		req, err := parseWindroseRequest(c.Query("from"), c.Query("to"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		samples, err := loadWindSamples(c.Request.Context(), db, req)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, buildWindrose(samples))
	}
}
