package main

import (
	"context"
	"database/sql"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"weather-station/api/localday"
)

// metaMeasures maps each measure name in the API to the weather column that holds it.
// Both sides are fixed here, so the column names are safe to put into SQL. A private measure
// is read from inside the home, and only a signed-in audience sees it (see audience.sees).
var metaMeasures = []struct {
	name, column string
	private      bool
}{
	{"temp_c", "temp_c", false},
	{"humidity", "humidity", false},
	{"temp_in_c", "temp_in_c", true},
	{"humidity_in", "humidity_in", true},
	{"wind_speed", "wind_speed_kph", false},
	{"wind_gust", "wind_gust_kph", false},
	{"wind_dir", "wind_dir", false},
	{"uv", "uv", false},
	{"solar_radiation", "solar_radiation", false},
	{"rain", "daily_rain_mm", false},
	{"pressure", "barom_rel_in", false},
	{"feels_like", "feels_like", false},
	{"dew_point", "dew_point", false},
}

// MetaDto describes what history the weather table holds.
type MetaDto struct {
	First    *time.Time `json:"first"`
	Last     *time.Time `json:"last"`
	Count    int64      `json:"count"`
	Measures []string   `json:"measures"`
	TimeZone string     `json:"time_zone"`
}

// metaQuery returns first, last and count, then one 0/1 flag per measure in metaMeasures order.
func metaQuery() string {
	cols := make([]string, len(metaMeasures))
	for i, m := range metaMeasures {
		cols[i] = "EXISTS(SELECT 1 FROM weather WHERE " + m.column + " IS NOT NULL)"
	}
	return "SELECT MIN(date_utc), MAX(date_utc), COUNT(*), " + strings.Join(cols, ", ") + " FROM weather"
}

// getMeta lists only the measures the audience may read.
func getMeta(ctx context.Context, db *sql.DB, zone localday.Zone, a audience) (*MetaDto, error) {
	var first, last sql.NullInt64
	var count int64
	present := make([]int64, len(metaMeasures))

	dest := []any{&first, &last, &count}
	for i := range present {
		dest = append(dest, &present[i])
	}
	if err := db.QueryRowContext(ctx, metaQuery()).Scan(dest...); err != nil {
		return nil, err
	}

	meta := &MetaDto{Count: count, Measures: []string{}, TimeZone: zone.Name()}
	if first.Valid {
		t := time.UnixMilli(first.Int64).UTC()
		meta.First = &t
	}
	if last.Valid {
		t := time.UnixMilli(last.Int64).UTC()
		meta.Last = &t
	}
	for i, m := range metaMeasures {
		if present[i] != 0 && a.sees(m.name) {
			meta.Measures = append(meta.Measures, m.name)
		}
	}
	return meta, nil
}

func handleMeta(db *sql.DB, zone localday.Zone) gin.HandlerFunc {
	return func(c *gin.Context) {
		meta, err := getMeta(c.Request.Context(), db, zone, audienceOf(c))
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, meta)
	}
}
