package main

import (
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DB PostgresConfig
}

type PostgresConfig struct {
	Host string
	Port string
	Username string
	Password string
	DbName string
}

func LoadConfig() (*Config, error) {
	cfg := &Config{
		DB: PostgresConfig{
			Host: os.Getenv("DB_HOST"),
			Port: os.Getenv("DB_PORT"),
			Username: os.Getenv("DB_USER"),
			Password: os.Getenv("DB_PASSWORD"),
			DbName: os.Getenv("DB_NAME"),
		},
	}

	return cfg, nil
}