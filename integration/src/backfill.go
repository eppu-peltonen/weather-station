package main

import (
	"context"
	"fmt"
	"io"
	"time"
)

// backfillSince is how far back the missing history reaches: realtime rows lack the
// fields from this moment on.
var backfillSince = time.Date(2026, time.May, 16, 0, 0, 0, 0, time.UTC)

// maxRowGap is the longest spacing between consecutive rows that still counts as one period.
const maxRowGap = 15 * time.Minute

type timeRange struct {
	from, to time.Time
	rows     int
}

// groupRanges joins sorted times into periods; a spacing over maxGap starts a new one.
func groupRanges(times []time.Time, maxGap time.Duration) []timeRange {
	var out []timeRange
	for _, t := range times {
		if n := len(out); n > 0 && t.Sub(out[n-1].to) <= maxGap {
			out[n-1].to = t
			out[n-1].rows++
			continue
		}
		out = append(out, timeRange{from: t, to: t, rows: 1})
	}
	return out
}

// backfill pages the history endpoint and fills empty columns of existing rows.
type backfill struct {
	store backfillStore
	fetch func(ctx context.Context, end time.Time, limit int) ([]WeatherData, error)
	wait  func() // keeps to the endpoint's one request per second
	out   io.Writer
}

// run walks history from now back to since and returns how many rows were (or, with dryRun,
// would be) filled.
func (b backfill) run(ctx context.Context, now, since time.Time, dryRun bool) (int, error) {
	filled := 0
	seen := map[int64]bool{}
	end := now
	for {
		page, err := b.fetch(ctx, end, DATA_LIMIT)
		if err != nil {
			return filled, fmt.Errorf("fetching history ending %s: %w (rerun the command; rows already filled are kept)",
				end.Format(time.RFC3339), err)
		}
		if len(page) == 0 {
			return filled, nil
		}
		n, err := b.fillPage(ctx, page, seen, dryRun)
		filled += n
		if err != nil {
			return filled, err
		}
		oldest := page[len(page)-1].DateUTC
		if oldest == nil || !time.UnixMilli(*oldest).Before(end) || !time.UnixMilli(*oldest).After(since) {
			return filled, nil
		}
		end = time.UnixMilli(*oldest).Add(-time.Millisecond)
		fmt.Fprintf(b.out, "fetched back to %s, filled %d so far\n", time.UnixMilli(*oldest).UTC().Format(time.RFC3339), filled)
		b.wait()
	}
}

func (b backfill) fillPage(ctx context.Context, page []WeatherData, seen map[int64]bool, dryRun bool) (int, error) {
	n := 0
	for _, rec := range page {
		if rec.DateUTC == nil || seen[*rec.DateUTC] {
			continue
		}
		seen[*rec.DateUTC] = true
		ok, err := b.store.fill(ctx, convertWeatherDataToDb(rec), dryRun)
		if err != nil {
			return n, fmt.Errorf("filling row %d: %w (rerun the command; rows already filled are kept)", *rec.DateUTC, err)
		}
		if ok {
			n++
		}
	}
	return n, nil
}

// runCommand is the command: fill, then report what is still missing.
func (b backfill) runCommand(ctx context.Context, now time.Time, dryRun bool) error {
	filled, err := b.run(ctx, now, backfillSince, dryRun)
	if err != nil {
		return err
	}
	if dryRun {
		fmt.Fprintf(b.out, "dry run: would fill %d rows\n", filled)
		return nil
	}
	fmt.Fprintf(b.out, "filled %d rows\n", filled)
	missing, err := b.store.emptyUVSince(ctx, backfillSince)
	if err != nil {
		return fmt.Errorf("counting rows without uv: %w (the fill is done; rerun with --dry-run to check it, then rerun without it for the report)", err)
	}
	fmt.Fprintf(b.out, "%d rows since %s still have no uv\n", len(missing), backfillSince.Format("2006-01-02"))
	for _, r := range groupRanges(missing, maxRowGap) {
		fmt.Fprintf(b.out, "  not returned by Ambient Weather: %s to %s (%d rows)\n",
			r.from.Format("2006-01-02 15:04"), r.to.Format("2006-01-02 15:04"), r.rows)
	}
	return nil
}
