package main

import (
	"database/sql"
	"time"

	"saa-asema/integration/weather"
)

func convertRealtimeDatatoDb(data RealtimeResponse) weather.InsertWeatherParams {
	return weather.InsertWeatherParams{
		DateUtc:         toNullInt64(data.DateUTC),
		TempC:           toNullFloat64(fahrenheitToCelsius(data.TempF)),
		Humidity:        toNullInt64FromInt8(data.Humidity),
		WindSpeedKph:    toNullFloat64(mphToKph(data.WindSpeedMPH)),
		WindGustKph:     toNullFloat64(mphToKph(data.WindGustMPH)),
		MaxDailyGustKph: toNullFloat64(mphToKph(data.MaxDailyGust)),
		WindDir:         toNullInt64FromFloat64(data.WindDir),
		WindDirAvg10m:   toNullInt64FromFloat64(data.WindDirAvg10m),
		Uv:              toNullInt64FromFloat64(data.UV),
		SolarRadiation:  toNullFloat64(data.SolarRadiation),
		HourlyRainMm:    toNullFloat64(inchesToMm(data.HourlyRainIn)),
		EventRainMm:     toNullFloat64(inchesToMm(data.EventRainIn)),
		DailyRainMm:     toNullFloat64(inchesToMm(data.DailyRainIn)),
		WeeklyRainMm:    toNullFloat64(inchesToMm(data.WeeklyRainIn)),
		MonthlyRainMm:   toNullFloat64(inchesToMm(data.MonthlyRainIn)),
		YearlyRainMm:    toNullFloat64(inchesToMm(data.YearlyRainIn)),
		BattOut:         toNullInt64FromInt8(data.BattOut),
		TempInC:         toNullFloat64(fahrenheitToCelsius(data.TempInF)),
		HumidityIn:      toNullInt64FromInt8(data.HumidityIn),
		BaromRelIn:      toNullFloat64(inHgtoHpa(data.BaromRelIn)),
		BaromAbsIn:      toNullFloat64(inHgtoHpa(data.BaromAbsIn)),
		BattIn:          toNullInt64FromInt8(data.BattIn),
		FeelsLike:       toNullFloat64(fahrenheitToCelsius(data.FeelsLike)),
		FeelsLikeIn:     toNullFloat64(fahrenheitToCelsius(data.FeelsLikeIn)),
		DewPoint:        toNullFloat64(fahrenheitToCelsius(data.DewPoint)),
		DewPointIn:      toNullFloat64(fahrenheitToCelsius(data.DewPointIn)),
		LastRain:        toNullTimeFromStringPtr(data.LastRain),
		Date:            parseTimeOrZero(data.Date),
	}
}

func convertWeatherDataToDb(data WeatherData) weather.InsertWeatherParams {
	return weather.InsertWeatherParams{
		DateUtc:         toNullInt64(data.DateUTC),
		TempC:           toNullFloat64(fahrenheitToCelsius(data.TempF)),
		Humidity:        toNullInt64FromInt8(data.Humidity),
		WindSpeedKph:    toNullFloat64(mphToKph(data.WindSpeedMPH)),
		WindGustKph:     toNullFloat64(mphToKph(data.WindGustMPH)),
		MaxDailyGustKph: toNullFloat64(mphToKph(data.MaxDailyGust)),
		WindDir:         toNullInt64FromFloat64(data.WindDir),
		WindDirAvg10m:   toNullInt64FromFloat64(data.WindDirAvg10m),
		Uv:              toNullInt64FromFloat64(data.UV),
		SolarRadiation:  toNullFloat64(data.SolarRadiation),
		HourlyRainMm:    toNullFloat64(inchesToMm(data.HourlyRainIn)),
		EventRainMm:     toNullFloat64(inchesToMm(data.EventRainIn)),
		DailyRainMm:     toNullFloat64(inchesToMm(data.DailyRainIn)),
		WeeklyRainMm:    toNullFloat64(inchesToMm(data.WeeklyRainIn)),
		MonthlyRainMm:   toNullFloat64(inchesToMm(data.MonthlyRainIn)),
		YearlyRainMm:    toNullFloat64(inchesToMm(data.YearlyRainIn)),
		BattOut:         toNullInt64FromInt8(data.BattOut),
		TempInC:         toNullFloat64(fahrenheitToCelsius(data.TempInF)),
		HumidityIn:      toNullInt64FromInt8(data.HumidityIn),
		BaromRelIn:      toNullFloat64(inHgtoHpa(data.BaromRelIn)),
		BaromAbsIn:      toNullFloat64(inHgtoHpa(data.BaromAbsIn)),
		BattIn:          toNullInt64FromInt8(data.BattIn),
		FeelsLike:       toNullFloat64(fahrenheitToCelsius(data.FeelsLike)),
		FeelsLikeIn:     toNullFloat64(fahrenheitToCelsius(data.FeelsLikeIn)),
		DewPoint:        toNullFloat64(fahrenheitToCelsius(data.DewPoint)),
		DewPointIn:      toNullFloat64(fahrenheitToCelsius(data.DewPointIn)),
		LastRain:        toNullTimeFromStringPtr(data.LastRain),
		Date:            parseTimeOrZero(data.Date),
		Pass:            toNullString(data.Passkey),
		Loc:             toNullString(data.Loc),
	}
}

func toNullFloat64(f *float64) sql.NullFloat64 {
	if f == nil {
		return sql.NullFloat64{}
	}
	return sql.NullFloat64{Float64: *f, Valid: true}
}

func toNullInt64(i *int64) sql.NullInt64 {
	if i == nil {
		return sql.NullInt64{}
	}
	return sql.NullInt64{Int64: *i, Valid: true}
}

func toNullInt64FromInt8(i *int8) sql.NullInt64 {
	if i == nil {
		return sql.NullInt64{}
	}
	return sql.NullInt64{Int64: int64(*i), Valid: true}
}

func toNullInt64FromFloat64(f *float64) sql.NullInt64 {
	if f == nil {
		return sql.NullInt64{}
	}
	return sql.NullInt64{Int64: int64(*f), Valid: true}
}

func toNullTimeFromStringPtr(s *string) sql.NullTime {
	if s == nil || *s == "" {
		return sql.NullTime{}
	}
	t, err := time.Parse(time.RFC3339, *s)
	if err != nil {
		return sql.NullTime{}
	}
	return sql.NullTime{Time: t, Valid: true}
}

func parseTimeOrZero(s string) time.Time {
	if s == "" {
		return time.Time{}
	}
	t, err := time.Parse(time.RFC3339, s)
	if err != nil {
		return time.Time{}
	}
	return t
}

func toNullString(s *string) sql.NullString {
	if s == nil || *s == "" {
		return sql.NullString{}
	}
	return sql.NullString{String: *s, Valid: true}
}

func fahrenheitToCelsius(f *float64) *float64 {
	if f == nil {
		return nil
	}
	c := (*f - 32) * 5.0 / 9.0
	return &c
}

func inchesToMm(in *float64) *float64 {
	if in == nil {
		return nil
	}
	mm := *in * 25.4
	return &mm
}

func mphToKph(mph *float64) *float64 {
	if mph == nil {
		return nil
	}
	kph := *mph * 1.60934
	return &kph
}

func inHgtoHpa(inHg *float64) *float64 {
	if inHg == nil {
		return nil
	}
	hpa := *inHg * 33.8639
	return &hpa
}