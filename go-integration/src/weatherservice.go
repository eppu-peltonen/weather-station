package main

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"saa-asema/integration/weather"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

const DATA_LIMIT = 288
const RATE_LIMIT_DELAY_MS = 1000;

/*
 Job that fills in missing weather data points at application startup. If empty database, will continue until no more historical data is found.
*/
func fillWeatherData(ctx context.Context, queries *weather.Queries) {
	fetchStart := time.Now()
	totalDataPointsFetched := 0
	batchNumber := 0

	log.Printf("Starting data fill operation from %s", fetchStart.Format(time.RFC3339))

	latestDate, err := queries.GetLatestDate(ctx)
	if err != nil {
		latestDate = pgtype.Timestamp{Valid: false}
	}

	if latestDate.Valid {
		log.Printf("Latest date in database: %s. Fetching up to this date.", latestDate.Time.Format(time.RFC3339))
	} else {
		log.Printf("Database is empty, fetching all available historical data.")
	}

	// main loop for fetching data in batches
	for {
		batchNumber++
		log.Printf("[Batch %d] Fetching data from %s", batchNumber, fetchStart.Format(time.RFC3339))
		weatherData, err := fetchWeatherData(ctx, fetchStart, DATA_LIMIT)
		if err != nil {
			log.Fatal(err)
		}

		if len(weatherData) == 0 {
			log.Printf("[Batch %d] No more data available to fetch. Stopping data fill operation.", batchNumber)
			batchNumber--
			break
		}

		log.Printf("[Batch %d] Received %d data points.", batchNumber, len(weatherData))

		insertedCount := 0
		skippedCount := 0
		reachedExistingData := false

		for _, dataPoint := range weatherData {
			newWeather := convertWeatherData(dataPoint)
			if latestDate.Valid && (newWeather.Date.Time.Before(latestDate.Time) || newWeather.Date.Time.Equal(latestDate.Time)) {
				log.Printf("[Batch %d] Reached existing data at %s. Stopping fill operation.", batchNumber, newWeather.Date.Time.Format(time.RFC3339))
				reachedExistingData = true
				break
			}

			err := queries.InsertWeather(ctx, newWeather)
			if err != nil {
				skippedCount++
				continue
			}

			insertedCount++
		}

		totalDataPointsFetched += insertedCount

		log.Printf("[Batch %d] Inserted: %d, Skipped: %d, Total: %d", batchNumber, insertedCount, skippedCount, totalDataPointsFetched)

		if reachedExistingData {
			break
		}

		earliestInBatch := weatherData[len(weatherData)-1]

		if earliestInBatch.DateUTC == nil {
			log.Printf("[Batch %d] No valid earliest date found in batch. Stopping fill operation.", batchNumber)
			break
		}

		previousEndDate := fetchStart
		// subtract one minute to avoid overlap
		fetchStart = time.UnixMilli(*earliestInBatch.DateUTC).Add(-1 * time.Minute)

		if fetchStart.After(previousEndDate) || fetchStart.Equal(previousEndDate) {
			log.Printf("[Batch %d] Warning: Not progressing in dates, stopping to avoid infite loop.", batchNumber)
			break
		}

		// API rate limiting delay, if needed
		if len(weatherData) > 0 {
			time.Sleep(RATE_LIMIT_DELAY_MS * time.Millisecond)
		}
	}

	log.Printf("Data fill operation completed. Total batches: %d, Total data points fetched: %d", batchNumber, totalDataPointsFetched)
	log.Printf("Time elapsed %s", time.Since(fetchStart).String())
}

func fetchWeatherData(ctx context.Context, startDate time.Time, limit int) ([]WeatherData, error) {
	cfg, err := LoadConfig()
	if err != nil {
		return nil, err
	}

	url := fmt.Sprintf("%s/%s?apiKey=%s&applicationKey=%s&limit=%d&endDate=%d",
		cfg.AWConfig.BaseUrl,
		cfg.AWConfig.DeviceMacAddress,
		cfg.AWConfig.APIKey,
		cfg.AWConfig.APPKey,
		limit,
		startDate.UnixMilli())

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, err
	}

	client := &http.Client{
		Timeout: 30 * time.Second,
	}

	res, err := client.Do(req)
	if err != nil {
		return nil, err
	}

	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected status: %s", res.Status)
	}

	var weatherData []WeatherData

	if err := json.NewDecoder(res.Body).Decode(&weatherData); err != nil {
		return nil, err
	}

	return weatherData, nil
}

func convertWeatherData(data WeatherData) weather.InsertWeatherParams {
	return weather.InsertWeatherParams{
		DateUtc: int64ToPgInt8(data.DateUTC),
		TempC: float64ToPgNumeric(fahrenheitToCelsius(data.TempF)),
		Humidity: int8ToPgInt4(data.Humidity),
		WindSpeedKph: float64ToPgNumeric(mphToKph(data.WindSpeedMPH)),
		WindGustKph: float64ToPgNumeric(mphToKph(data.WindGustMPH)),
		MaxDailyGustKph: float64ToPgNumeric(mphToKph(data.MaxDailyGust)),
		WindDir: float64ToPgInt4(data.WindDir),
		WindDirAvg10m: float64ToPgInt4(data.WindDirAvg10m),
		Uv: float64ToPgInt4(data.UV),
		SolarRadiation: float64ToPgNumeric(data.SolarRadiation),
		HourlyRainMm: float64ToPgNumeric(inchesToMm(data.HourlyRainIn)),
		EventRainMm: float64ToPgNumeric(inchesToMm(data.EventRainIn)),
		DailyRainMm: float64ToPgNumeric(inchesToMm(data.DailyRainIn)),
		WeeklyRainMm: float64ToPgNumeric(inchesToMm(data.WeeklyRainIn)),
		MonthlyRainMm: float64ToPgNumeric(inchesToMm(data.MonthlyRainIn)),
		YearlyRainMm: float64ToPgNumeric(inchesToMm(data.YearlyRainIn)),
		BattOut: int8ToPgInt4(data.BattOut),
		TempInC: float64ToPgNumeric(fahrenheitToCelsius(data.TempInF)),
		HumidityIn: int8ToPgInt4(data.HumidityIn),
		BaromRelIn: float64ToPgNumeric(inHgtoHpa(data.BaromRelIn)),
		BaromAbsIn: float64ToPgNumeric(inHgtoHpa(data.BaromAbsIn)),
		BattIn: int8ToPgInt4(data.BattIn),
		FeelsLike: float64ToPgNumeric(fahrenheitToCelsius(data.FeelsLike)),
		FeelsLikeIn: float64ToPgNumeric(fahrenheitToCelsius(data.FeelsLikeIn)),
		DewPoint: float64ToPgNumeric(fahrenheitToCelsius(data.DewPoint)),
		DewPointIn: float64ToPgNumeric(fahrenheitToCelsius(data.DewPointIn)),
		LastRain: stringPtrToPgTimestamp(data.LastRain),
		Date: stringToPgTimestamp(data.Date),
		Pass: stringPtrToPgText(data.Passkey),
		Loc: stringPtrToPgText(data.Loc),
	}	
}