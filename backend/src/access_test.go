package main

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

// Values seeded where only a signed-in user may look; no public response may hold any of them.
const (
	leakMAC     = "AA:BB:CC:DD:EE:FF"
	leakPass    = "PASS-7f3c9e"
	leakLoc     = "Kotikatu 1, 00100 Helsinki"
	leakAPIKey  = "apikey-0d5b1a"
	leakAppKey  = "appkey-93e2c4"
	leakMessage = `{"passkey":"` + leakMAC + `","macAddress":"` + leakMAC + `","loc":"` + leakLoc +
		`","info":{"name":"Koti","coords":{"coords":{"lat":60.17,"lon":24.94},"address":"` + leakLoc + `"}}}`
	leakLogLine = `Get "https://rt.ambientweather.net/v1/devices/` + leakMAC + `?apiKey=` + leakAPIKey +
		`&applicationKey=` + leakAppKey + `": dial tcp: timeout`
)

var accessStart = time.Date(2026, 3, 4, 5, 0, 0, 0, time.UTC)

// publicRequests calls every public route with a request it answers with 200.
var publicRequests = []string{
	"/api/",
	"/api/meta",
	"/api/current",
	"/api/series?from=2026-03-04T05:00:00Z&to=2026-03-04T06:00:00Z&bucket=raw",
	"/api/series?from=2026-03-01T00:00:00Z&to=2026-03-10T00:00:00Z&bucket=day",
	"/api/daily?from=2026-03-04&to=2026-03-04",
	"/api/windrose?from=2026-03-04T00:00:00Z&to=2026-03-05T00:00:00Z",
	"/api/records?scope=all",
	"/api/reports/month/2026-03",
	"/api/reports/year/2026",
	"/api/latest",
	"/api/monthlyAvgTemps/3",
	"/api/monthlyRain/3",
	"/api/weatherDataYears",
	"/api/avgTempsByYear/2026",
}

// accessRouter serves a database holding indoor readings, a location, a raw station message
// and a log line with keys.
func accessRouter(t *testing.T) *gin.Engine {
	t.Helper()
	gin.SetMode(gin.TestMode)
	db := newTestDB(t, generateTestRows(accessStart, 12)...)
	mustExec(t, db, `UPDATE weather SET temp_in_c = 21.5, humidity_in = 37, feels_like_in = 21, dew_point_in = 6,
		batt_out = 1, batt_in = 1, humidity = 80, wind_speed_kph = 10, wind_dir = 90, barom_rel_in = 29.9,
		daily_rain_mm = 0.5, pass = ?, loc = ?`, leakPass, leakLoc)
	mustExec(t, db, `INSERT INTO inbound_message (id, message) VALUES (1, ?)`, leakMessage)
	mustExec(t, db, `INSERT INTO weather_log (log_message, inbound_message_id) VALUES (?, 1)`, leakLogLine)
	r := gin.New()
	registerRoutes(r, db, newRebuiltDerived(t, db), &Config{JWTSecret: metaTestSecret, Zone: helsinkiZone(t)})
	return r
}

func mustExec(t *testing.T, db *sql.DB, query string, args ...any) {
	t.Helper()
	if _, err := db.Exec(query, args...); err != nil {
		t.Fatalf("seed %q: %v", query, err)
	}
}

func serve(t *testing.T, r *gin.Engine, method, path string, signedIn bool) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, path, nil)
	if signedIn {
		token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
		if err != nil {
			t.Fatalf("sign token: %v", err)
		}
		req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	return w
}

func decode(t *testing.T, w *httptest.ResponseRecorder, out any) {
	t.Helper()
	if w.Code != http.StatusOK {
		t.Fatalf("status %d, body %s", w.Code, w.Body.String())
	}
	if err := json.Unmarshal(w.Body.Bytes(), out); err != nil {
		t.Fatalf("decode %q: %v", w.Body.String(), err)
	}
}

func TestPublicRoutesAnswerWithoutLogin(t *testing.T) {
	r := accessRouter(t)
	for _, path := range publicRequests {
		want := http.StatusOK
		if path == "/api/weatherDataYears" {
			// Its query runs strftime on weather.date, which cannot read the stored date text,
			// so it fails for every caller; this test only holds that it is not refused.
			want = http.StatusInternalServerError
		}
		if w := serve(t, r, http.MethodGet, path, false); w.Code != want {
			t.Errorf("GET %s: status %d, want %d; body %s", path, w.Code, want, w.Body.String())
		}
	}
	// Login is public: a request without credentials reaches it and is refused as a bad request.
	if w := serve(t, r, http.MethodPost, "/api/auth/login", false); w.Code != http.StatusBadRequest {
		t.Errorf("POST /api/auth/login: status %d, want 400", w.Code)
	}
}

func TestPrivateRoutesRequireLogin(t *testing.T) {
	r := accessRouter(t)
	for _, c := range []struct{ method, path string }{
		{http.MethodGet, "/api/auth/me"},
		{http.MethodPost, "/api/auth/logout"},
		{http.MethodGet, "/api/monthlyAvgIndoorTemps/3"},
		{http.MethodGet, "/api/logs"},
		{http.MethodGet, "/api/messages"},
		{http.MethodGet, "/api/messages/1"},
	} {
		if w := serve(t, r, c.method, c.path, false); w.Code != http.StatusUnauthorized {
			t.Errorf("%s %s without login: status %d, want 401", c.method, c.path, w.Code)
		}
		if w := serve(t, r, c.method, c.path, true); w.Code != http.StatusOK {
			t.Errorf("%s %s signed in: status %d, want 200", c.method, c.path, w.Code)
		}
	}
}

// indoorSeen reports, per audience, whether each public route carries an indoor measure.
func indoorSeen(t *testing.T, r *gin.Engine, signedIn bool) map[string]bool {
	t.Helper()
	var meta MetaDto
	decode(t, serve(t, r, http.MethodGet, "/api/meta", signedIn), &meta)
	var series SeriesDto
	decode(t, serve(t, r, http.MethodGet, publicRequests[3], signedIn), &series)
	var latest WeatherLatestDto
	decode(t, serve(t, r, http.MethodGet, "/api/latest", signedIn), &latest)
	var current CurrentDto
	decode(t, serve(t, r, http.MethodGet, "/api/current", signedIn), &current)
	var daily []DailyDto
	decode(t, serve(t, r, http.MethodGet, "/api/daily?from=2026-03-04&to=2026-03-04", signedIn), &daily)
	if len(daily) != 1 {
		t.Fatalf("daily rows = %d, want 1", len(daily))
	}

	_, seriesTemp := series.Fields["temp_in_c"]
	_, seriesHum := series.Fields["humidity_in"]
	_, currentTemp := current.Values["temp_in_c"]
	_, currentToday := current.Today["humidity_in"]
	_, dailyTemp := daily[0].Fields["temp_in_c"]
	return map[string]bool{
		"meta":    strings.Contains(strings.Join(meta.Measures, ","), "_in"),
		"series":  seriesTemp || seriesHum,
		"latest":  latest.TempInC != nil || latest.HumidityIn != nil,
		"current": currentTemp || currentToday,
		"daily":   dailyTemp,
	}
}

func TestVisitorGetsNoIndoorReadings(t *testing.T) {
	for route, seen := range indoorSeen(t, accessRouter(t), false) {
		if seen {
			t.Errorf("%s shows a visitor an indoor reading", route)
		}
	}
}

func TestSignedInUserGetsIndoorReadings(t *testing.T) {
	for route, seen := range indoorSeen(t, accessRouter(t), true) {
		if !seen {
			t.Errorf("%s hides the indoor readings from a signed-in user", route)
		}
	}
}

func TestVisitorAskingSeriesForIndoorFieldIsRefusedAsUnknown(t *testing.T) {
	r := accessRouter(t)
	for _, field := range []string{"temp_in_c", "humidity_in", "temp_c,humidity_in"} {
		path := "/api/series?from=2026-03-04T05:00:00Z&to=2026-03-04T06:00:00Z&bucket=raw&fields=" + field
		w := serve(t, r, http.MethodGet, path, false)
		if w.Code != http.StatusBadRequest || !strings.Contains(w.Body.String(), "is unknown") {
			t.Errorf("fields=%s: status %d, body %s; want 400 field is unknown", field, w.Code, w.Body.String())
		}
		if w := serve(t, r, http.MethodGet, path, true); w.Code != http.StatusOK {
			t.Errorf("fields=%s signed in: status %d, want 200", field, w.Code)
		}
	}
}

func TestPublicResponsesLeakNothingPrivate(t *testing.T) {
	r := accessRouter(t)
	secrets := []string{leakMAC, leakPass, leakLoc, leakAPIKey, leakAppKey, "apiKey=", "Koti"}
	keys := []string{"pass", "passkey", "loc", "mac", "macAddress", "info", "coords", "lat", "lon",
		"address", "apiKey", "applicationKey", "batt_out", "batt_in", "log_message", "errors"}
	for _, path := range publicRequests {
		body := serve(t, r, http.MethodGet, path, false).Body.String()
		for _, s := range secrets {
			if strings.Contains(body, s) {
				t.Errorf("GET %s leaks %q", path, s)
			}
		}
		for _, k := range keys {
			if strings.Contains(body, `"`+k+`"`) {
				t.Errorf("GET %s has the key %q", path, k)
			}
		}
	}
}
