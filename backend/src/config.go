package main

import (
	"log"
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DBPath        string
	DerivedDBPath string
	APIPort       string
	JWTSecret     string
	AllowedOrigin string
}

func LoadConfig() *Config {
	port := os.Getenv("API_PORT")
	if port == "" {
		log.Fatal("API_PORT environment variable is required")
	}

	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		log.Fatal("DB_PATH environment variable is required")
	}

	derivedDBPath := os.Getenv("DERIVED_DB_PATH")
	if derivedDBPath == "" {
		log.Fatal("DERIVED_DB_PATH environment variable is required: set it to a writable file path for the backend's derived store")
	}

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET environment variable is required")
	}

	return &Config{
		DBPath:        dbPath,
		DerivedDBPath: derivedDBPath,
		APIPort:       port,
		JWTSecret:     jwtSecret,
		AllowedOrigin: os.Getenv("ALLOWED_ORIGIN"),
	}
}
