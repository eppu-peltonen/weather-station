package main

type WeatherData struct {
	// Epoch time in milliseconds
	DateUTC *int64 `json:"dateutc,omitempty"`

	// Outdoor temperature in Fahrenheit
	TempF *float64 `json:"tempf,omitempty"`

	// Outdoor humidity percentage
	Humidity *int8 `json:"humidity,omitempty"`

	// Wind speed in miles per hour
	WindSpeedMPH *float64 `json:"windspeedmph,omitempty"`

	// Wind gust speed in miles per hour
	WindGustMPH *float64 `json:"windgustmph,omitempty"`

	// Maximum daily wind gust in miles per hour
	MaxDailyGust *float64 `json:"maxdailygust,omitempty"`

	// Wind direction in degrees
	WindDir *float64 `json:"winddir,omitempty"`

	// 10-minute average wind direction in degrees
	WindDirAvg10m *float64 `json:"winddir_avg10m,omitempty"`

	// UV index
	UV *float64 `json:"uv,omitempty"`

	// Solar radiation in W/m²
	SolarRadiation *float64 `json:"solarradiation,omitempty"`

	// Hourly rain in inches
	HourlyRainIn *float64 `json:"hourlyrainin,omitempty"`

	// Event rain in inches
	EventRainIn *float64 `json:"eventrainin,omitempty"`

	// Daily rain in inches
	DailyRainIn *float64 `json:"dailyrainin,omitempty"`

	// Weekly rain in inches
	WeeklyRainIn *float64 `json:"weeklyrainin,omitempty"`

	// Monthly rain in inches
	MonthlyRainIn *float64 `json:"monthlyrainin,omitempty"`

	// Yearly rain in inches
	YearlyRainIn *float64 `json:"yearlyrainin,omitempty"`

	// Outdoor sensor battery indicator (1 = good, 0 = low)
	BattOut *int8 `json:"battout,omitempty"`

	// Indoor temperature in Fahrenheit
	TempInF *float64 `json:"tempinf,omitempty"`

	// Indoor humidity percentage
	HumidityIn *int8 `json:"humidityin,omitempty"`

	// Relative barometric pressure in inHg
	BaromRelIn *float64 `json:"baromrelin,omitempty"`

	// Absolute barometric pressure in inHg
	BaromAbsIn *float64 `json:"baromabsin,omitempty"`

	// Indoor sensor battery indicator (1 = good, 0 = low)
	BattIn *int8 `json:"battin,omitempty"`

	// Feels like temperature in Fahrenheit (outdoor)
	FeelsLike *float64 `json:"feelsLike,omitempty"`

	// Feels like temperature in Fahrenheit (indoor)
	FeelsLikeIn *float64 `json:"feelsLikein,omitempty"`

	// Dew point in Fahrenheit (outdoor)
	DewPoint *float64 `json:"dewPoint,omitempty"`

	// Dew point in Fahrenheit (indoor)
	DewPointIn *float64 `json:"dewPointin,omitempty"`

	// Last rain date
	LastRain *string `json:"lastRain,omitempty"`

	// Date of the measurement (required)
	Date string `json:"date"`

	// Passkey, undocumented in docs
	Passkey *string `json:"passkey,omitempty"`

	// Loc, undocumented in docs
	Loc *string `json:"loc,omitempty"`
}