package main

import (
	"context"
	"database/sql"
	"flag"
	"log"
	"os"
	"time"

	"weather-station/integration/weather"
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

	if len(os.Args) > 1 && os.Args[1] == "create-user" {
		runCreateUserCommand(ctx, db, os.Args[2:])
		return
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

// runCreateUserCommand is the `create-user [--reset] <username>` subcommand. The password
// is read from stdin so it stays out of shell history. --reset may also follow the name.
func runCreateUserCommand(ctx context.Context, db *sql.DB, args []string) {
	fs := flag.NewFlagSet("create-user", flag.ExitOnError)
	reset := fs.Bool("reset", false, "replace the password of an existing user")
	fs.Parse(args)
	username := fs.Arg(0)
	fs.Parse(fs.Args()[min(1, fs.NArg()):])
	if fs.NArg() > 0 {
		log.Fatalf("unexpected arguments %q; usage: integration create-user [--reset] <username>", fs.Args())
	}

	password, err := readPassword(os.Stdin)
	if err != nil {
		log.Fatal(err)
	}
	if err := createUser(ctx, db, newUser{username: username, password: password, reset: *reset}); err != nil {
		log.Fatal(err)
	}
	log.Printf("user %q saved", username)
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
