package main

import (
	"context"
	"database/sql"
	"log"
	"slices"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"weather-station/api/localday"
)

// derivedRefreshEvery is how often the most recent days are recomputed.
const derivedRefreshEvery = 5 * time.Minute

// recentDays is how many local days, counting today, each refresh recomputes.
const recentDays = 2

// loadDaySamples reads one local day of weather rows, bounded by the indexed text date column.
func loadDaySamples(ctx context.Context, weather *sql.DB, day localday.Day) ([]weatherSample, error) {
	cols := make([]string, len(metaMeasures))
	for i, m := range metaMeasures {
		cols[i] = m.column
	}
	query := "SELECT date_utc, " + strings.Join(cols, ", ") + " FROM weather WHERE date >= ? AND date < ? ORDER BY date"
	rows, err := weather.QueryContext(ctx, query, day.StartText, day.EndText)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var samples []weatherSample
	var atMs int64
	values := make([]*float64, len(metaMeasures))
	dest := []any{&atMs}
	for i := range values {
		dest = append(dest, &values[i])
	}
	for rows.Next() {
		if err := rows.Scan(dest...); err != nil {
			return nil, err
		}
		samples = append(samples, weatherSample{AtMs: atMs, Values: slices.Clone(values)})
	}
	return samples, rows.Err()
}

// summaryReaders is how many days are read and summarised at a time. Days are independent,
// and reading them one by one makes a rebuild of a year several times slower.
const summaryReaders = 2

// summarizeDays summarises each day from its rows, in the order given; a day without rows is nil.
func summarizeDays(ctx context.Context, weather *sql.DB, days []localday.Day) ([]*daySummary, error) {
	summaries := make([]*daySummary, len(days))
	failures := make([]error, len(days))
	var next atomic.Int64
	var readers sync.WaitGroup
	for range summaryReaders {
		readers.Go(func() {
			for i := int(next.Add(1)) - 1; i < len(days); i = int(next.Add(1)) - 1 {
				samples, err := loadDaySamples(ctx, weather, days[i])
				if err != nil {
					failures[i] = err
				} else if len(samples) > 0 {
					summary := summarizeDay(days[i], samples)
					summaries[i] = &summary
				}
			}
		})
	}
	readers.Wait()
	for _, err := range failures {
		if err != nil {
			return nil, err
		}
	}
	return summaries, nil
}

// refreshDays recomputes the given days and writes them in one transaction. Days without rows are skipped.
func refreshDays(ctx context.Context, weather, derived *sql.DB, days []localday.Day) error {
	summaries, err := summarizeDays(ctx, weather, days)
	if err != nil {
		return err
	}
	tx, err := derived.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for i, day := range days {
		if summaries[i] == nil {
			continue
		}
		if err := storeDaySummary(ctx, tx, day, *summaries[i]); err != nil {
			return err
		}
	}
	return tx.Commit()
}

// allDays lists every local day from the one holding the first row to the one holding the last.
func allDays(ctx context.Context, weather *sql.DB, zone localday.Zone) ([]localday.Day, error) {
	var first, last sql.NullInt64
	if err := weather.QueryRowContext(ctx, "SELECT MIN(date_utc), MAX(date_utc) FROM weather").Scan(&first, &last); err != nil {
		return nil, err
	}
	var days []localday.Day
	if !first.Valid {
		return days, nil
	}
	for day := zone.DayAt(first.Int64); day.StartMs <= last.Int64; day = zone.DayAt(day.EndMs) {
		days = append(days, day)
	}
	return days, nil
}

// recentDaysAt lists the local days to recompute at the given time, oldest first.
func recentDaysAt(zone localday.Zone, now time.Time) []localday.Day {
	days := []localday.Day{zone.DayAt(now.UnixMilli())}
	for len(days) < recentDays {
		days = append([]localday.Day{zone.DayAt(days[0].StartMs - 1)}, days...)
	}
	return days
}

// rebuildDerived fills the store for every day the weather table covers.
func rebuildDerived(ctx context.Context, weather, derived *sql.DB, zone localday.Zone) error {
	days, err := allDays(ctx, weather, zone)
	if err != nil {
		return err
	}
	return refreshDays(ctx, weather, derived, days)
}

// runDerived builds the store, then refreshes the last two days every derivedRefreshEvery until ctx ends.
func runDerived(ctx context.Context, weather, derived *sql.DB, zone localday.Zone) {
	if err := rebuildDerived(ctx, weather, derived, zone); err != nil {
		log.Printf("derived store: rebuild failed: %v; it is retried by the next refresh only for the last two days, restart to rebuild everything", err)
	}
	ticker := time.NewTicker(derivedRefreshEvery)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case now := <-ticker.C:
			if err := refreshDays(ctx, weather, derived, recentDaysAt(zone, now)); err != nil {
				log.Printf("derived store: refresh failed: %v; it is retried in %s", err, derivedRefreshEvery)
			}
		}
	}
}
