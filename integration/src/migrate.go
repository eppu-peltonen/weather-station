package main

import (
	"database/sql"
	"log"
	"weather-station/integration/db/migrations"

	"github.com/pressly/goose/v3"
)

func runMigrations(conn *sql.DB) error {
	goose.SetBaseFS(migrations.FS)

	if err := goose.SetDialect("sqlite3"); err != nil {
		return err
	}

	if err := goose.Up(conn, "."); err != nil {
		return err
	}

	log.Println("Migrations completed successfully")
	return nil
}