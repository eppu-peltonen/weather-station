package main

import (
	"context"
	"fmt"
	"log"
	"saa-asema/integration/weather"

	"github.com/jackc/pgx/v5"
)

func run() error {
	cfg, err := LoadConfig()

	if err != nil {
		return err
	}

	ctx := context.Background()

	connStr := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable", 
        cfg.DB.Host, cfg.DB.Port, cfg.DB.Username, cfg.DB.Password, cfg.DB.DbName)

	conn, err := pgx.Connect(ctx, connStr)

	if err != nil {
		return err
	}
	
	defer conn.Close(ctx)

	queries := weather.New(conn)

	temp, err := queries.GetLatestWeather(ctx)
	if err != nil {
		return err
	}
	tempValue, err := temp.Float64Value()
	if err != nil {
		return err
	}
	log.Printf("TEMP: %.3f c", tempValue.Float64)

	return nil
}

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}