package main

import "time"

type WeatherLatestDto struct {
	Date           time.Time  `json:"date"`
	TempC          *float64   `json:"temp_c"`
	TempInC        *float64   `json:"temp_in_c"`
	Humidity       *float64   `json:"humidity"`
	HumidityIn     *float64   `json:"humidity_in"`
	DailyRainMm    *float64   `json:"daily_rain_mm"`
	DailyMinTemp   *float64   `json:"daily_min_temp"`
	DailyMinTempAt *time.Time `json:"daily_min_temp_at"`
	DailyMaxTemp   *float64   `json:"daily_max_temp"`
	DailyMaxTempAt *time.Time `json:"daily_max_temp_at"`
}

// hideUnseen nulls the indoor values the audience may not read.
func (d *WeatherLatestDto) hideUnseen(a audience) {
	if !a.sees("temp_in_c") {
		d.TempInC = nil
	}
	if !a.sees("humidity_in") {
		d.HumidityIn = nil
	}
}

type ValueByMonthDto struct {
	Year  int      `json:"year"`
	Value *float64 `json:"value"`
}

type ValueByYearDto struct {
	Month int      `json:"month"`
	Value *float64 `json:"value"`
}

type WeatherLogDto struct {
	ID         int       `json:"id"`
	CreatedAt  time.Time `json:"created_at"`
	Level      string    `json:"level"`
	LogMessage *string   `json:"log_message"`
}

type InboundMessageDto struct {
	ID         int       `json:"id"`
	CreatedAt  time.Time `json:"created_at"`
	ErrorCount int       `json:"error_count"`
}

type InboundMessageDetailDto struct {
	ID        int             `json:"id"`
	Message   *string         `json:"message"`
	CreatedAt time.Time       `json:"created_at"`
	Errors    []WeatherLogDto `json:"errors"`
}

type PaginatedResponse[T any] struct {
	Data       []T `json:"data"`
	Total      int `json:"total"`
	Page       int `json:"page"`
	PageSize   int `json:"pageSize"`
	TotalPages int `json:"totalPages"`
}

type User struct {
	ID           int
	Username     string
	PasswordHash string
}
