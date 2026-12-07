package main

import (
	"context"
	"database/sql"
	"flag"
	"log"
	"os"
	"time"

	"saa-asema/integration/weather"
)

func main() {
	ctx := context.Background()

	cfg, err := LoadConfig()
	if err != nil {
		log.Fatal(err)
	}

	db, err := connectToDatabase(cfg)
	if err != nil {
		log.Fatal(err)
	}
	defer db.Close()

	if err := runMigrations(db); err != nil {
		log.Fatal(err)
	}

	fetch := newHistoryFetcher(cfg.AWConfig)

	if len(os.Args) > 1 && os.Args[1] == "backfill" {
		runBackfillCommand(ctx, db, fetch, os.Args[2:])
		return
	}

	queries := weather.New(db)

	history := newWeatherSync(queries, fetch)
	if err := history.run(ctx); err != nil {
		log.Fatalf("start-up history sync failed: %s; check the Ambient Weather API keys and network access, then restart the integration", err)
	}

	// Cleanup old inbound messages periodically (keep 7 days)
	go func() {
		if err := queries.CleanupOldInboundMessages(ctx); err != nil {
			log.Printf("inbound message cleanup error: %s", err)
		}
		ticker := time.NewTicker(24 * time.Hour)
		defer ticker.Stop()
		for range ticker.C {
			if err := queries.CleanupOldInboundMessages(ctx); err != nil {
				log.Printf("inbound message cleanup error: %s", err)
			}
		}
	}()

	connectRealtimeApi(ctx, queries, history, cfg.AWConfig)
}

// runBackfillCommand is the one-off `backfill [--dry-run]` subcommand.
func runBackfillCommand(ctx context.Context, db *sql.DB, fetch historyFetcher, args []string) {
	fs := flag.NewFlagSet("backfill", flag.ExitOnError)
	dryRun := fs.Bool("dry-run", false, "only print how many rows would be filled")
	fs.Parse(args)

	b := backfill{
		store: backfillStore{db: db},
		fetch: fetch,
		wait:  func() { time.Sleep(RATE_LIMIT_DELAY_MS * time.Millisecond) },
		out:   os.Stdout,
	}
	if err := b.runCommand(ctx, time.Now(), *dryRun); err != nil {
		log.Fatal(err)
	}
}
