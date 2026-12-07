package main

import (
	"log"
	"os"

	"saa-asema/api/localday"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DBPath        string
	DerivedDBPath string
	APIPort       string
	JWTSecret     string
	AllowedOrigin string
	// Zone is the station's time zone, which decides where a day starts.
	Zone localday.Zone
}

const defaultTimeZone = "Europe/Helsinki"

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

	zone, err := localday.Load(defaultTimeZone)
	if err != nil {
		log.Fatalf("time zone %s does not load: %v; rebuild the backend with its embedded time zone data", defaultTimeZone, err)
	}

	return &Config{
		DBPath:        dbPath,
		DerivedDBPath: derivedDBPath,
		APIPort:       port,
		JWTSecret:     jwtSecret,
		AllowedOrigin: os.Getenv("ALLOWED_ORIGIN"),
		Zone:          zone,
	}
}
