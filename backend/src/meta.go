package main

import (
	"context"
	"database/sql"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"

	"saa-asema/api/localday"
)

// metaMeasures maps each measure name in the API to the weather column that holds it.
// Both sides are fixed here, so the column names are safe to put into SQL.
var metaMeasures = []struct{ name, column string }{
	{"temp_c", "temp_c"},
	{"humidity", "humidity"},
	{"temp_in_c", "temp_in_c"},
	{"humidity_in", "humidity_in"},
	{"wind_speed", "wind_speed_kph"},
	{"wind_gust", "wind_gust_kph"},
	{"wind_dir", "wind_dir"},
	{"uv", "uv"},
	{"solar_radiation", "solar_radiation"},
	{"rain", "daily_rain_mm"},
	{"pressure", "barom_rel_in"},
	{"feels_like", "feels_like"},
	{"dew_point", "dew_point"},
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

func getMeta(ctx context.Context, db *sql.DB, zone localday.Zone) (*MetaDto, error) {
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
		if present[i] != 0 {
			meta.Measures = append(meta.Measures, m.name)
		}
	}
	return meta, nil
}

func handleMeta(db *sql.DB, zone localday.Zone) gin.HandlerFunc {
	return func(c *gin.Context) {
		meta, err := getMeta(c.Request.Context(), db, zone)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, meta)
	}
}
