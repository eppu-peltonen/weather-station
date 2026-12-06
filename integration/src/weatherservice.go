package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"saa-asema/integration/weather"
	"time"
)

const DATA_LIMIT = 288
const RATE_LIMIT_DELAY_MS = 1000

/*
 Job that fills in missing weather data points at application startup. If empty database, will continue until no more historical data is found.
*/
func weatherDataSync(ctx context.Context, queries *weather.Queries) {
	fetchStart := time.Now()
	totalDataPointsFetched := 0
	batchNumber := 0

	log.Printf("Starting data sync from %s", fetchStart.Format(time.RFC3339))

	latestDate, err := queries.GetLatestDate(ctx)
	hasLatestDate := err == nil
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		log.Printf("Warning: unexpected error getting latest date: %s", err)
	}

	if hasLatestDate {
		log.Printf("Latest date in database: %s. Fetching up to this date.", latestDate.Format(time.RFC3339))
	} else {
		log.Printf("Database is empty, fetching all available historical data.")
	}

	// main loop for fetching data in batches
	for {
		batchNumber++
		log.Printf("[Batch %d] Fetching data from %s", batchNumber, fetchStart.Format(time.RFC3339))
		weatherData, err := fetchWeatherData(ctx, fetchStart, DATA_LIMIT)
		if err != nil {
			logError(ctx, queries, "error", fmt.Sprintf("fetchWeatherData failed: %s", err))
			log.Fatal(err)
		}

		if len(weatherData) == 0 {
			log.Printf("[Batch %d] No more data available to fetch. Stopping data sync.", batchNumber)
			batchNumber--
			break
		}

		log.Printf("[Batch %d] Received %d data points.", batchNumber, len(weatherData))

		insertedCount := 0
		skippedCount := 0
		reachedExistingData := false

		for _, dataPoint := range weatherData {
			newWeather := convertWeatherDataToDb(dataPoint)
			if hasLatestDate && (newWeather.Date.Before(latestDate) || newWeather.Date.Equal(latestDate)) {
				log.Printf("[Batch %d] Reached existing data at %s. Stopping data sync.", batchNumber, newWeather.Date.Format(time.RFC3339))
				reachedExistingData = true
				break
			}

			err := queries.InsertWeather(ctx, newWeather)
			if err != nil {
				logError(ctx, queries, "error", fmt.Sprintf("InsertWeather failed: %s", err))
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
			log.Printf("[Batch %d] No valid earliest date found in batch. Stopping data sync.", batchNumber)
			break
		}

		previousEndDate := fetchStart
		// subtract one minute to avoid overlap
		fetchStart = time.UnixMilli(*earliestInBatch.DateUTC).Add(-1 * time.Minute)

		if fetchStart.After(previousEndDate) || fetchStart.Equal(previousEndDate) {
			log.Printf("[Batch %d] Warning: Not progressing in dates, stopping data sync.", batchNumber)
			break
		}

		// API rate limiting delay, if needed
		if len(weatherData) > 0 {
			time.Sleep(RATE_LIMIT_DELAY_MS * time.Millisecond)
		}
	}

	log.Printf("Data sync completed. Total batches: %d, Total data points fetched: %d", batchNumber, totalDataPointsFetched)
}

func fetchWeatherData(ctx context.Context, startDate time.Time, limit int) ([]WeatherData, error) {
	cfg, err := LoadConfig()
	if err != nil {
		return nil, fmt.Errorf("failed to load config: %w", err)
	}

	url := fmt.Sprintf("%s/%s?apiKey=%s&applicationKey=%s&limit=%d&endDate=%d",
		cfg.AWConfig.BaseUrl,
		cfg.AWConfig.DeviceMacAddress,
		cfg.AWConfig.APIKey,
		cfg.AWConfig.APPKey,
		limit,
		startDate.UnixMilli())

	log.Printf("Fetching weather data from URL: %s", maskAPIKeys(url))

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
	if err != nil {
		return nil, fmt.Errorf("failed to create HTTP request: %w", err)
	}

	client := &http.Client{
		Timeout: 30 * time.Second,
	}

	res, err := client.Do(req)
	if err != nil {
		return nil, fmt.Errorf("HTTP request failed: %w", err)
	}

	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("unexpected status: %s", res.Status)
	}

	var weatherData []WeatherData

	if err := json.NewDecoder(res.Body).Decode(&weatherData); err != nil {
		return nil, fmt.Errorf("failed to decode response: %w", err)
	}

	return weatherData, nil
}