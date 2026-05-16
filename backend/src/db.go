package main

import (
	"database/sql"
	"fmt"

	_ "modernc.org/sqlite"
)

func connectToDatabase(cfg *Config) (*sql.DB, error) {
	dsn := cfg.DBPath + "?_pragma=journal_mode(WAL)&_pragma=foreign_keys(ON)&_pragma=busy_timeout(5000)"
	db, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to open database: %w", err)
	}

	return db, nil
}

