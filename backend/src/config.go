package main

import (
	"log"
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DB            PostgresConfig
	APIPort       string
	JWTSecret     string
	CookieSecure  bool
	AllowedOrigin string
}

type PostgresConfig struct {
	Host     string
	Port     string
	Username string
	Password string
	DbName   string
}

func LoadConfig() *Config {
	port := os.Getenv("API_PORT")
	if port == "" {
		port = "3001"
	}

	cookieSecure := os.Getenv("COOKIE_SECURE") == "true"

	jwtSecret := os.Getenv("JWT_SECRET")
	if jwtSecret == "" {
		log.Fatal("JWT_SECRET environment variable is required")
	}

	return &Config{
		DB: PostgresConfig{
			Host:     os.Getenv("DB_HOST"),
			Port:     os.Getenv("DB_PORT"),
			Username: os.Getenv("DB_USER"),
			Password: os.Getenv("DB_PASSWORD"),
			DbName:   os.Getenv("DB_NAME"),
		},
		APIPort:       port,
		JWTSecret:     jwtSecret,
		CookieSecure:  cookieSecure,
		AllowedOrigin: os.Getenv("ALLOWED_ORIGIN"),
	}
}
