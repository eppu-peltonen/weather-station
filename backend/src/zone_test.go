package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"

	"weather-station/api/localday"
)

// testZone loads a station time zone.
func testZone(t *testing.T, name string) localday.Zone {
	t.Helper()
	zone, err := localday.Load(name)
	if err != nil {
		t.Fatal(err)
	}
	return zone
}

// helsinkiZone is the default zone, for the tests that don't care which one they run in.
func helsinkiZone(t *testing.T) localday.Zone { return testZone(t, defaultTimeZone) }

func TestParseStationZone(t *testing.T) {
	for value, want := range map[string]string{"": "Europe/Helsinki", "America/Denver": "America/Denver"} {
		zone, err := parseStationZone(value)
		if err != nil || zone.Name() != want {
			t.Errorf("parseStationZone(%q): err %v, want %s", value, err, want)
		}
	}
	if _, err := parseStationZone("Mars/Olympus"); err == nil || !strings.Contains(err.Error(), "STATION_TIME_ZONE") {
		t.Errorf("unknown zone: err = %v, want one naming STATION_TIME_ZONE", err)
	}
}

// denverAPI seeds rows around 8 March 2026, a 23 hour day in Denver (07:00Z to 06:00Z), and
// returns a getter for the API of a backend set to Denver.
func denverAPI(t *testing.T) func(path string, dto any) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	zone := testZone(t, "America/Denver")
	weather := newTestDB(t,
		testWeatherRow{Date: utcAt(3, 8, 6, 55), TempC: 40}, // 23:55 on the 7th
		testWeatherRow{Date: utcAt(3, 8, 7, 0), TempC: 1},   // first instant of the 8th
		testWeatherRow{Date: utcAt(3, 9, 5, 55), TempC: 5},  // 23:55 on the 8th
		testWeatherRow{Date: utcAt(3, 9, 6, 0), TempC: 7},   // 00:00 on the 9th
		testWeatherRow{Date: utcAt(3, 9, 12, 0), TempC: 9},
	)
	derived, err := openDerivedDB(filepath.Join(t.TempDir(), "derived.db"), zone)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = derived.Close() })
	if err := rebuildDerived(context.Background(), weather, derived, zone); err != nil {
		t.Fatal(err)
	}
	r := gin.New()
	registerRoutes(r, weather, derived, &Config{JWTSecret: metaTestSecret, Zone: zone})
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
	if err != nil {
		t.Fatal(err)
	}
	return func(path string, dto any) {
		t.Helper()
		req := httptest.NewRequest(http.MethodGet, path, nil)
		req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		if w.Code != http.StatusOK {
			t.Fatalf("%s: status %d, body %s", path, w.Code, w.Body.String())
		}
		if err := json.Unmarshal(w.Body.Bytes(), dto); err != nil {
			t.Fatal(err)
		}
	}
}

func TestAPICutsDaysInTheStationZone(t *testing.T) {
	get := denverAPI(t)

	var meta MetaDto
	get("/api/meta", &meta)
	if meta.TimeZone != "America/Denver" {
		t.Errorf("meta time zone = %q", meta.TimeZone)
	}

	var daily []DailyDto
	get("/api/daily?from=2026-03-07&to=2026-03-09", &daily)
	if len(daily) != 3 || daily[0].Rows != 1 || daily[1].Rows != 2 || daily[2].Rows != 2 {
		t.Errorf("daily = %+v, want 1, 2 and 2 rows", daily)
	}

	var series SeriesDto
	get("/api/series?from=2026-03-08T07:00:00Z&to=2026-03-09T06:00:00Z&fields=temp_c&bucket=day", &series)
	if len(series.T) != 1 || series.T[0] != utcAt(3, 8, 7, 0).UnixMilli() {
		t.Errorf("series t = %v, want the start of 8 March in Denver", series.T)
	}

	var current CurrentDto
	get("/api/current", &current)
	if low := current.Today["temp_c"].Min; low == nil || low.Value != 7 {
		t.Errorf("today min = %+v, want 7, from 00:00 Denver time", low)
	}
}

func TestOpenDerivedDBEmptiesAStoreBuiltWithAnotherZone(t *testing.T) {
	weather := newTestDB(t, testWeatherRow{Date: utcAt(6, 1, 9, 0), TempC: 10})
	path := filepath.Join(t.TempDir(), "derived.db")
	stored := func(zoneName string, rebuild bool) (days int) {
		t.Helper()
		zone := testZone(t, zoneName)
		d, err := openDerivedDB(path, zone)
		if err != nil {
			t.Fatal(err)
		}
		defer d.Close()
		if rebuild {
			if err := rebuildDerived(context.Background(), weather, d, zone); err != nil {
				t.Fatal(err)
			}
		}
		if err := d.QueryRow("SELECT COUNT(*) FROM daily_summary").Scan(&days); err != nil {
			t.Fatal(err)
		}
		return days
	}

	stored("Europe/Helsinki", true)
	if n := stored("Europe/Helsinki", false); n != 1 {
		t.Errorf("same zone: %d days, want 1 kept", n)
	}
	if n := stored("America/Denver", false); n != 0 {
		t.Errorf("other zone: %d days, want 0", n)
	}

	// A store written before the zone was recorded was built with Helsinki days.
	stored("Europe/Helsinki", true)
	old, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer old.Close()
	if _, err := old.Exec("DROP TABLE built_with"); err != nil {
		t.Fatal(err)
	}
	if n := stored("Europe/Helsinki", false); n != 1 {
		t.Errorf("unrecorded store in Helsinki: %d days, want 1 kept", n)
	}
	if _, err := old.Exec("DROP TABLE built_with"); err != nil {
		t.Fatal(err)
	}
	if n := stored("America/Denver", false); n != 0 {
		t.Errorf("unrecorded store in Denver: %d days, want 0", n)
	}
}
