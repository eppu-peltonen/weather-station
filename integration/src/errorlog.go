package main

import (
	"context"
	"log"
	"saa-asema/integration/weather"

	"github.com/jackc/pgx/v5/pgtype"
)

func logError(ctx context.Context, queries *weather.Queries, level string, msg string) {
	log.Printf("[%s] %s", level, msg)

	err := queries.InsertWeatherLog(ctx, weather.InsertWeatherLogParams{
		Level:      level,
		LogMessage: pgtype.Text{String: msg, Valid: true},
	})
	if err != nil {
		log.Printf("failed to write to weather_log: %s", err)
	}
}
