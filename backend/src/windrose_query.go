package main

import (
	"context"
	"database/sql"

	"weather-station/api/localday"
)

// loadWindSamples reads wind speed and direction of the records in [From, To) through the indexed date column.
func loadWindSamples(ctx context.Context, db *sql.DB, req windroseRequest) ([]windSample, error) {
	rows, err := db.QueryContext(ctx,
		"SELECT wind_speed_kph, wind_dir FROM weather WHERE date >= ? AND date < ?",
		localday.DateText(req.From), localday.DateText(req.To))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var samples []windSample
	for rows.Next() {
		var s windSample
		if err := rows.Scan(&s.SpeedKph, &s.DirDeg); err != nil {
			return nil, err
		}
		samples = append(samples, s)
	}
	return samples, rows.Err()
}
