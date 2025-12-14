package main

import (
	"context"
	"log"
	"saa-asema/integration/weather"
)

func main() {
	ctx := context.Background()

	pool, err := connectToDatabase(ctx)
	if err != nil {
		log.Fatal(err)
	}

	queries := weather.New(pool)

	fillWeatherData(ctx, queries)

	defer pool.Close()
}