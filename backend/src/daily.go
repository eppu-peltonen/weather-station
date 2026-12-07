package main

import (
	"database/sql"
	"fmt"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
)

// maxDailyRows is the most days one /api/daily response may hold.
const maxDailyRows = 1500

// dailyField is one measure over one day in display units. Wind direction has only Mean and
// rain only Total; the other measures have the rest.
type dailyField struct {
	Min   *float64 `json:"min,omitempty"`
	MinAt *int64   `json:"min_at,omitempty"`
	Max   *float64 `json:"max,omitempty"`
	MaxAt *int64   `json:"max_at,omitempty"`
	Mean  *float64 `json:"mean,omitempty"`
	Total *float64 `json:"total,omitempty"`
}

// DailyDto is one row of /api/daily: a local day, how many weather rows it has, and its measures.
type DailyDto struct {
	Day  string `json:"day"`
	Rows int    `json:"rows"`
	// Incomplete is true when the day has under 80 % of its expected rows.
	Incomplete bool                  `json:"incomplete"`
	Fields     map[string]dailyField `json:"fields"`
}

// parseDailyRange validates from and to, which are local days like 2026-12-05, both inclusive.
func parseDailyRange(from, to string) error {
	f, err := time.Parse(dayKeyLayout, from)
	if err != nil {
		return fmt.Errorf("from %q is not a day: use YYYY-MM-DD, for example 2026-12-01", from)
	}
	t, err := time.Parse(dayKeyLayout, to)
	if err != nil {
		return fmt.Errorf("to %q is not a day: use YYYY-MM-DD, for example 2026-12-05", to)
	}
	if t.Before(f) {
		return fmt.Errorf("to must not be before from")
	}
	if n := int64(t.Sub(f)/(24*time.Hour)) + 1; n > maxDailyRows {
		return fmt.Errorf("range is too long: at most %d days; ask for a shorter range or use /api/series with bucket=month", maxDailyRows)
	}
	return nil
}

// dailyDto is pure: it lays one stored day out by measure name.
func dailyDto(rec summaryRecord) DailyDto {
	dto := DailyDto{Day: rec.Day, Rows: rec.Rows, Incomplete: rec.Incomplete, Fields: map[string]dailyField{}}
	for i, m := range metaMeasures {
		switch m.name {
		case "wind_dir":
			dto.Fields[m.name] = dailyField{Mean: rec.WindDirMean}
		case "rain":
			dto.Fields[m.name] = dailyField{Total: rec.RainTotal}
		default:
			s := rec.Measures[i]
			f := dailyField{Min: extremeValue(s.Min), MinAt: extremeAt(s.Min), Max: extremeValue(s.Max), MaxAt: extremeAt(s.Max), Mean: s.Mean}
			dto.Fields[m.name] = f
		}
	}
	return dto
}

func handleDaily(derived *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		from, to := c.Query("from"), c.Query("to")
		if err := parseDailyRange(from, to); err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": err.Error()})
			return
		}
		records, err := loadSummaries(c.Request.Context(), derived, from, to)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		out := make([]DailyDto, len(records))
		for i, rec := range records {
			out[i] = dailyDto(rec)
			dropUnseen(out[i].Fields, audienceOf(c))
		}
		c.JSON(http.StatusOK, out)
	}
}
