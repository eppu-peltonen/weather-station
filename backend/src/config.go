package main

import (
	"fmt"
	"log"
	"os"

	"weather-station/api/localday"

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

// defaultTimeZone is the zone when STATION_TIME_ZONE is unset.
const defaultTimeZone = "Europe/Helsinki"

// parseStationZone reads the STATION_TIME_ZONE value.
func parseStationZone(value string) (localday.Zone, error) {
	if value == "" {
		value = defaultTimeZone
	}
	zone, err := localday.Load(value)
	if err != nil {
		return zone, fmt.Errorf("STATION_TIME_ZONE %q does not load (%w): set it to an IANA zone name such as America/Denver, or unset it for %s", value, err, defaultTimeZone)
	}
	return zone, nil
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

	zone, err := parseStationZone(os.Getenv("STATION_TIME_ZONE"))
	if err != nil {
		log.Fatal(err)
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
