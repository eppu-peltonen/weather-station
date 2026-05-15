package main

import (
	"context"
	"database/sql"
	"log"
	"saa-asema/integration/weather"
)

func logErrorWithMessage(ctx context.Context, queries *weather.Queries, level string, msg string, inboundMessageID *int64) {
	log.Printf("[%s] %s", level, msg)

	var msgID sql.NullInt64
	if inboundMessageID != nil {
		msgID = sql.NullInt64{Int64: *inboundMessageID, Valid: true}
	}

	err := queries.InsertWeatherLog(ctx, weather.InsertWeatherLogParams{
		Level:            level,
		LogMessage:       sql.NullString{String: msg, Valid: true},
		InboundMessageID: msgID,
	})
	if err != nil {
		log.Printf("failed to write to weather_log: %s", err)
	}
}

func logError(ctx context.Context, queries *weather.Queries, level string, msg string) {
	logErrorWithMessage(ctx, queries, level, msg, nil)
}
