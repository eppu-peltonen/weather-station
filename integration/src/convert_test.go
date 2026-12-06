package main

import (
	"encoding/json"
	"math"
	"strings"
	"testing"
	"time"
)

// Shape of a realtime "data" event; MAC address and keys are masked.
const realtimeMessage = `{
	"macAddress": "AA:BB:CC:DD:EE:FF",
	"dateutc": 1780000200000,
	"date": "2026-12-05T10:10:00.000Z",
	"tempf": 50,
	"humidity": 80,
	"uv": 3,
	"solarradiation": 412.5,
	"hourlyrainin": 0.1,
	"eventrainin": 0.2,
	"dailyrainin": 0.3,
	"weeklyrainin": 1,
	"monthlyrainin": 2,
	"yearlyrainin": 3,
	"battout": 1,
	"battin": 0,
	"tempinf": 68,
	"feelsLike": 50,
	"feelsLikein": 68,
	"dewPoint": 41,
	"dewPointin": 59,
	"lastRain": "2026-12-04T08:00:00.000Z"
}`

func near(t *testing.T, name string, got, want float64) {
	t.Helper()
	if math.Abs(got-want) > 1e-6 {
		t.Errorf("%s = %v, want %v", name, got, want)
	}
}

func TestRealtimeRowLeavesPassAndLocNull(t *testing.T) {
	message := strings.Replace(realtimeMessage, `"tempf": 50,`, `"tempf": 50, "passkey": "secret", "loc": "home",`, 1)
	var msg WeatherData
	if err := json.Unmarshal([]byte(message), &msg); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}
	if msg.Passkey == nil || msg.Loc == nil {
		t.Fatal("fixture did not carry passkey and loc")
	}

	row := realtimeRow(msg)

	if row.Pass.Valid || row.Loc.Valid {
		t.Errorf("Pass = %+v, Loc = %+v, want both NULL", row.Pass, row.Loc)
	}
	near(t, "TempC", row.TempC.Float64, 10)
}

func TestConvertRealtimeDataMapsAllFields(t *testing.T) {
	var msg WeatherData
	if err := json.Unmarshal([]byte(realtimeMessage), &msg); err != nil {
		t.Fatalf("unmarshal: %v", err)
	}

	row := convertWeatherDataToDb(msg)

	if !row.Uv.Valid || row.Uv.Int64 != 3 {
		t.Errorf("Uv = %+v, want 3", row.Uv)
	}
	if !row.SolarRadiation.Valid {
		t.Error("SolarRadiation not set")
	}
	near(t, "SolarRadiation", row.SolarRadiation.Float64, 412.5)
	near(t, "EventRainMm", row.EventRainMm.Float64, 5.08)
	near(t, "WeeklyRainMm", row.WeeklyRainMm.Float64, 25.4)
	near(t, "FeelsLikeIn", row.FeelsLikeIn.Float64, 20)
	near(t, "DewPointIn", row.DewPointIn.Float64, 15)
	if !row.EventRainMm.Valid || !row.WeeklyRainMm.Valid || !row.FeelsLikeIn.Valid || !row.DewPointIn.Valid {
		t.Error("a converted field is not marked valid")
	}
	if !row.BattOut.Valid || row.BattOut.Int64 != 1 {
		t.Errorf("BattOut = %+v, want 1", row.BattOut)
	}
	if !row.BattIn.Valid || row.BattIn.Int64 != 0 {
		t.Errorf("BattIn = %+v, want valid 0", row.BattIn)
	}
	want := time.Date(2026, 12, 4, 8, 0, 0, 0, time.UTC)
	if !row.LastRain.Valid || !row.LastRain.Time.Equal(want) {
		t.Errorf("LastRain = %+v, want %v", row.LastRain, want)
	}
}
