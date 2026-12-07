package main

import (
	"database/sql"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"weather-station/api/localday"
)

// pressureChangeWindow is how far back the pressure change looks.
const pressureChangeWindow = 3 * time.Hour

// pressureChangeSlack is how much older than the window the comparison record may be.
// Rows off the 5 minute grid are kept, so the nearest earlier record stands in for the exact one.
const pressureChangeSlack = 30 * time.Minute

// currentExtreme is a value and the time it occurred.
type currentExtreme struct {
	Value float64   `json:"value"`
	At    time.Time `json:"at"`
}

// currentExtremes is one measure's lowest and highest value so far today.
type currentExtremes struct {
	Min *currentExtreme `json:"min"`
	Max *currentExtreme `json:"max"`
}

// CurrentDto is the response of /api/current. All values are in display units.
type CurrentDto struct {
	// Date is the time of the newest record.
	Date time.Time `json:"date"`
	// AgeSeconds is how long ago the newest record was written, at the time of the request.
	AgeSeconds int64 `json:"age_seconds"`
	// Values holds every measure of the newest record; a measure without a value is null.
	Values map[string]*float64 `json:"values"`
	// Today holds the extremes of each measure over the station's local day of the newest record.
	// Wind direction has no extremes, and today's rain total is values.rain, so neither is a key.
	Today map[string]currentExtremes `json:"today"`
	// RainMonth is this month's rain total from the newest record's monthly_rain_mm;
	// null when the station gave none.
	RainMonth *float64 `json:"rain_month"`
	// PressureChange3h is the pressure now minus the pressure 3 hours earlier, in hPa.
	PressureChange3h *float64 `json:"pressure_change_3h"`
	// LastRain is when the station last saw rain; SinceRainSeconds is the time from then to now.
	LastRain         *time.Time `json:"last_rain"`
	SinceRainSeconds *int64     `json:"since_rain_seconds"`
}

// currentInput is what buildCurrent decides from; the edge reads it from the database.
type currentInput struct {
	Now time.Time
	// Day is the local day of the newest record.
	Day localday.Day
	// DaySamples are the records of the local day of the newest record, oldest first; never empty.
	DaySamples []weatherSample
	// PressureThen is the pressure about 3 hours before the newest record, nil when there is none.
	PressureThen *float64
	LastRain     *time.Time
	// RainMonth is monthly_rain_mm of the newest record, nil when it is NULL.
	RainMonth *float64
}

func buildCurrent(in currentInput) CurrentDto {
	newest := in.DaySamples[len(in.DaySamples)-1]
	at := time.UnixMilli(newest.AtMs).UTC()
	dto := CurrentDto{
		Date:       at,
		AgeSeconds: int64(in.Now.Sub(at).Seconds()),
		Values:     map[string]*float64{},
		Today:      map[string]currentExtremes{},
		LastRain:   in.LastRain,
		RainMonth:  toDisplayUnit("rain", in.RainMonth),
	}
	summary := summarizeDay(in.Day, in.DaySamples)
	for i, m := range metaMeasures {
		dto.Values[m.name] = toDisplayUnit(m.name, newest.Values[i])
		if m.name == "wind_dir" || m.name == "rain" {
			continue
		}
		dto.Today[m.name] = currentExtremes{Min: toCurrentExtreme(summary.Measures[i].Min), Max: toCurrentExtreme(summary.Measures[i].Max)}
	}
	if now, then := dto.Values["pressure"], in.PressureThen; now != nil && then != nil {
		change := *now - *then
		dto.PressureChange3h = &change
	}
	if in.LastRain != nil {
		since := int64(in.Now.Sub(*in.LastRain).Seconds())
		dto.SinceRainSeconds = &since
	}
	return dto
}

func toCurrentExtreme(e *extreme) *currentExtreme {
	if e == nil {
		return nil
	}
	return &currentExtreme{Value: e.Value, At: time.UnixMilli(e.AtMs).UTC()}
}

func handleCurrent(db *sql.DB, zone localday.Zone) gin.HandlerFunc {
	return func(c *gin.Context) {
		in, err := loadCurrentInput(c.Request.Context(), db, zone)
		if err == errNoWeather {
			c.JSON(http.StatusNotFound, gin.H{"message": "No weather data found: wait for the integration to store a record"})
			return
		}
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		in.Now = time.Now()
		dto := buildCurrent(in)
		dropUnseen(dto.Values, audienceOf(c))
		dropUnseen(dto.Today, audienceOf(c))
		c.JSON(http.StatusOK, dto)
	}
}
