package main

import (
	"log"
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DBPath        string
	APIPort       string
	JWTSecret     string
	CookieSecure  bool
	AllowedOrigin string
}

func LoadConfig() *Config {
	port := os.Getenv("API_PORT")
	if port == "" {
		port = "3001"
	}

	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		dbPath = "/var/lib/saa-asema/weather.db"
	}
	
	cookieSecure := os.Getenv("COOKIE_SECURE") == "true"

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET environment variable is required")
	}

	return &Config{
		DBPath:        dbPath,
		APIPort:       port,
		JWTSecret:     jwtSecret,
		CookieSecure:  cookieSecure,
		AllowedOrigin: os.Getenv("ALLOWED_ORIGIN"),
	}
}
