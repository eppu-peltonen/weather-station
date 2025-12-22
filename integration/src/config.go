package main

import (
	"os"

	_ "github.com/joho/godotenv/autoload"
)

type Config struct {
	DB PostgresConfig
	AWConfig AWConfig
}

type PostgresConfig struct {
	Host string
	Port string
	Username string
	Password string
	DbName string
}

type AWConfig struct {
	BaseUrl string
	RTBaseUrl string
	DeviceMacAddress string
	APIKey string
	APPKey string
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
		AWConfig: AWConfig{
			BaseUrl: os.Getenv("BASE_URL"),
			RTBaseUrl: os.Getenv("RT_BASE_URL"),
			DeviceMacAddress: os.Getenv("DEVICE_MAC_ADDRESS"),
			APIKey: os.Getenv("API_KEY"),
			APPKey: os.Getenv("APP_KEY"),
		},
	}

	return cfg, nil
}