package main

import (
	"context"
	"database/sql"
	"log"
	"strings"
	"time"

	"saa-asema/api/localday"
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
	query := "SELECT date_utc, " + strings.Join(cols, ", ") + " FROM weather WHERE date >= ? AND date < ? ORDER BY date_utc"
	rows, err := weather.QueryContext(ctx, query, day.StartText, day.EndText)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var samples []weatherSample
	for rows.Next() {
		smp := weatherSample{Values: make([]*float64, len(metaMeasures))}
		dest := []any{&smp.AtMs}
		for i := range smp.Values {
			dest = append(dest, &smp.Values[i])
		}
		if err := rows.Scan(dest...); err != nil {
			return nil, err
		}
		samples = append(samples, smp)
	}
	return samples, rows.Err()
}

// refreshDays recomputes the given days and writes them in one transaction. Days without rows are skipped.
func refreshDays(ctx context.Context, weather, derived *sql.DB, days []localday.Day) error {
	tx, err := derived.BeginTx(ctx, nil)
	if err != nil {
		return err
	}
	defer tx.Rollback()
	for _, day := range days {
		samples, err := loadDaySamples(ctx, weather, day)
		if err != nil {
			return err
		}
		if len(samples) == 0 {
			continue
		}
		if err := storeDaySummary(ctx, tx, day, summarizeDay(day, samples)); err != nil {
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
