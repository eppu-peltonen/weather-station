package main

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

func connectToDatabase(ctx context.Context) (*pgxpool.Pool, error) {
	config, err := LoadConfig()

	if err != nil {
		return nil, err
	}

	conn := fmt.Sprintf("host=%s port=%s user=%s password=%s dbname=%s sslmode=disable", 
        config.DB.Host, config.DB.Port, config.DB.Username, config.DB.Password, config.DB.DbName)

	dbconfig, err := pgxpool.ParseConfig(conn)

	if err != nil {
		return nil, fmt.Errorf("failed to parse config: %s", err)
	}

	dbconfig.MaxConns = 25
	dbconfig.MinConns = 5
	dbconfig.MaxConnLifetime = 5 * time.Minute
	dbconfig.MaxConnIdleTime = 5 * time.Minute
	dbconfig.HealthCheckPeriod = 1 * time.Minute

	pool, err := pgxpool.NewWithConfig(ctx, dbconfig)
	if err != nil {
		return nil, err
	}

	if err := pool.Ping(ctx); err != nil {
		pool.Close()
		return nil, err
	}

	return pool, nil
}