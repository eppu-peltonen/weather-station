package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"weather-station/integration/weather"
	"time"
)

const DATA_LIMIT = 288
const RATE_LIMIT_DELAY_MS = 1000

// historyFetcher returns up to limit history rows ending at endDate, newest first.
type historyFetcher func(ctx context.Context, endDate time.Time, limit int) ([]WeatherData, error)

// weatherSync fills in weather rows newer than the newest stored one.
type weatherSync struct {
	queries *weather.Queries
	fetch   historyFetcher
	// pause is called between history requests to keep the API rate limit.
	pause func()
}

func newWeatherSync(queries *weather.Queries, fetch historyFetcher) *weatherSync {
	return &weatherSync{
		queries: queries,
		fetch:   fetch,
		pause:   func() { time.Sleep(RATE_LIMIT_DELAY_MS * time.Millisecond) },
	}
}

// run fetches history in batches until it reaches the newest stored row. If the
// database is empty, it continues until no more historical data is found.
func (s *weatherSync) run(ctx context.Context) error {
	fetchStart := time.Now()
	total := 0
	batchNumber := 0

	log.Printf("Starting data sync from %s", fetchStart.Format(time.RFC3339))

	latestDate, hasLatestDate := s.latestDate(ctx)

	for {
		batchNumber++
		log.Printf("[Batch %d] Fetching data from %s", batchNumber, fetchStart.Format(time.RFC3339))
		weatherData, err := s.fetch(ctx, fetchStart, DATA_LIMIT)
		if err != nil {
			logError(ctx, s.queries, "error", fmt.Sprintf("fetchWeatherData failed: %s", err))
			return fmt.Errorf("fetching history failed: %w", err)
		}

		if len(weatherData) == 0 {
			log.Printf("[Batch %d] No more data available to fetch. Stopping data sync.", batchNumber)
			batchNumber--
			break
		}

		log.Printf("[Batch %d] Received %d data points.", batchNumber, len(weatherData))

		inserted, reachedExisting := s.insertBatch(ctx, weatherData, latestDate, hasLatestDate)
		total += inserted
		log.Printf("[Batch %d] Inserted: %d, Total: %d", batchNumber, inserted, total)

		if reachedExisting {
			break
		}

		next, ok := nextFetchStart(weatherData, fetchStart)
		if !ok {
			log.Printf("[Batch %d] Not progressing in dates, stopping data sync.", batchNumber)
			break
		}
		fetchStart = next

		s.pause()
	}

	log.Printf("Data sync completed. Total batches: %d, Total data points fetched: %d", batchNumber, total)
	return nil
}

func (s *weatherSync) latestDate(ctx context.Context) (time.Time, bool) {
	latestDate, err := s.queries.GetLatestDate(ctx)
	if err == nil {
		log.Printf("Latest date in database: %s. Fetching up to this date.", latestDate.Format(time.RFC3339))
		return latestDate, true
	}
	if errors.Is(err, sql.ErrNoRows) {
		log.Printf("Database is empty, fetching all available historical data.")
	} else {
		log.Printf("Warning: unexpected error getting latest date: %s", err)
	}
	return time.Time{}, false
}

// insertBatch stores rows newer than latestDate, stopping at the first row that is not.
func (s *weatherSync) insertBatch(ctx context.Context, batch []WeatherData, latestDate time.Time, hasLatestDate bool) (inserted int, reachedExisting bool) {
	for _, dataPoint := range batch {
		row := convertWeatherDataToDb(dataPoint)
		if hasLatestDate && !row.Date.After(latestDate) {
			log.Printf("Reached existing data at %s. Stopping data sync.", row.Date.Format(time.RFC3339))
			return inserted, true
		}

		if err := s.queries.InsertWeather(ctx, row); err != nil {
			logError(ctx, s.queries, "error", fmt.Sprintf("InsertWeather failed: %s", err))
			continue
		}
		inserted++
	}
	return inserted, false
}

// nextFetchStart is one minute before the oldest row of the batch, to avoid overlap.
func nextFetchStart(batch []WeatherData, previousStart time.Time) (time.Time, bool) {
	earliest := batch[len(batch)-1]
	if earliest.DateUTC == nil {
		return time.Time{}, false
	}
	next := time.UnixMilli(*earliest.DateUTC).Add(-1 * time.Minute)
	return next, next.Before(previousStart)
}

// newHistoryFetcher returns a historyFetcher that reads from the Ambient Weather history API
// with the given settings.
func newHistoryFetcher(aw AWConfig) historyFetcher {
	return func(ctx context.Context, startDate time.Time, limit int) ([]WeatherData, error) {
		url := fmt.Sprintf("%s/%s?apiKey=%s&applicationKey=%s&limit=%d&endDate=%d",
			aw.BaseUrl,
			aw.DeviceMacAddress,
			aw.APIKey,
			aw.APPKey,
			limit,
			startDate.UnixMilli())

		log.Printf("Fetching weather data from URL: %s", maskSecrets(url))

		req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
		if err != nil {
			return nil, fmt.Errorf("failed to create HTTP request: %w", err)
		}

		client := &http.Client{
			Timeout: 30 * time.Second,
		}

		res, err := client.Do(req)
		if err != nil {
			return nil, fmt.Errorf("HTTP request failed: %w", withMaskedURL(err))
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
}

// withMaskedURL replaces the request address a *url.Error carries with its masked form, so
// the error never holds the API keys or the station's MAC address.
func withMaskedURL(err error) error {
	var urlErr *url.Error
	if !errors.As(err, &urlErr) {
		return err
	}
	return &url.Error{Op: urlErr.Op, URL: maskSecrets(urlErr.URL), Err: urlErr.Err}
}