package main

import (
	"fmt"
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DBPath   string
	AWConfig AWConfig
}

type AWConfig struct {
	BaseUrl          string
	RTBaseUrl        string
	DeviceMacAddress string
	APIKey           string
	APPKey           string
}

func LoadConfig() (*Config, error) {
	dbPath := os.Getenv("DB_PATH")
	if dbPath == "" {
		return nil, fmt.Errorf("DB_PATH environment variable is required")
	}

	cfg := &Config{
		DBPath: dbPath,
		AWConfig: AWConfig{
			BaseUrl:          os.Getenv("BASE_URL"),
			RTBaseUrl:        os.Getenv("RT_BASE_URL"),
			DeviceMacAddress: os.Getenv("DEVICE_MAC_ADDRESS"),
			APIKey:           os.Getenv("API_KEY"),
			APPKey:           os.Getenv("APP_KEY"),
		},
	}

	return cfg, nil
}