package main

import (
	"context"
	"log"
	"saa-asema/integration/weather"

	"github.com/jackc/pgx/v5/pgtype"
)

func logErrorWithMessage(ctx context.Context, queries *weather.Queries, level string, msg string, inboundMessageID *int32) {
	log.Printf("[%s] %s", level, msg)

	var msgID pgtype.Int4
	if inboundMessageID != nil {
		msgID = pgtype.Int4{Int32: *inboundMessageID, Valid: true}
	}

	err := queries.InsertWeatherLog(ctx, weather.InsertWeatherLogParams{
		Level:            level,
		LogMessage:       pgtype.Text{String: msg, Valid: true},
		InboundMessageID: msgID,
	})
	if err != nil {
		log.Printf("failed to write to weather_log: %s", err)
	}
}

func logError(ctx context.Context, queries *weather.Queries, level string, msg string) {
	logErrorWithMessage(ctx, queries, level, msg, nil)
}
