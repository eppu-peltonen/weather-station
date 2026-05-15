package main

import (
	"context"
	"log"
	"saa-asema/integration/weather"
	"time"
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

	queries := weather.New(db)

	weatherDataSync(ctx, queries)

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

	connectRealtimeApi(ctx, queries)
}