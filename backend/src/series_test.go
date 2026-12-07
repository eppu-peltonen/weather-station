package main

import (
	"database/sql"
	"encoding/json"
	"math"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func getSeriesResponse(t *testing.T, db *sql.DB, authed bool, q url.Values) (*httptest.ResponseRecorder, SeriesDto) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	r := gin.New()
	registerRoutes(r, db, newRebuiltDerived(t, db), &Config{JWTSecret: metaTestSecret, Zone: helsinkiZone(t)})
	req := httptest.NewRequest(http.MethodGet, "/api/series?"+q.Encode(), nil)
	if authed {
		token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
		if err != nil {
			t.Fatalf("sign token: %v", err)
		}
		req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	var dto SeriesDto
	if w.Code == http.StatusOK {
		if err := json.Unmarshal(w.Body.Bytes(), &dto); err != nil {
			t.Fatalf("decode %q: %v", w.Body.String(), err)
		}
	}
	return w, dto
}

func seriesQuery(start time.Time, hours int, fields, bucket string) url.Values {
	return url.Values{
		"from":   {start.Format(time.RFC3339)},
		"to":     {start.Add(time.Duration(hours) * time.Hour).Format(time.RFC3339)},
		"fields": {fields},
		"bucket": {bucket},
	}
}

func near(p *float64, want float64) bool { return p != nil && math.Abs(*p-want) < 1e-6 }

func seededDB(t *testing.T, start time.Time, n int) *sql.DB {
	t.Helper()
	db := newTestDB(t, generateTestRows(start, n)...)
	if _, err := db.Exec(`UPDATE weather SET wind_speed_kph = 36, wind_dir = CASE WHEN id % 2 = 0 THEN 350 ELSE 10 END`); err != nil {
		t.Fatalf("seed: %v", err)
	}
	return db
}

func TestSeriesRawMatchesFixtureAndConvertsWind(t *testing.T) {
	start := time.Date(2026, 3, 4, 5, 0, 0, 0, time.UTC)
	db := seededDB(t, start, 12)
	w, dto := getSeriesResponse(t, db, true, seriesQuery(start, 1, "temp_c,wind_speed", "raw"))
	if w.Code != http.StatusOK {
		t.Fatalf("status %d: %s", w.Code, w.Body.String())
	}
	if len(dto.T) != 12 || dto.T[1] != start.Add(5*time.Minute).UnixMilli() {
		t.Fatalf("t = %v", dto.T)
	}
	for i, want := range generateTestRows(start, 12) {
		if !near(dto.Fields["temp_c"].Values[i], want.TempC) {
			t.Errorf("temp[%d] = %v, want %v", i, dto.Fields["temp_c"].Values[i], want.TempC)
		}
		if !near(dto.Fields["wind_speed"].Values[i], 10) {
			t.Errorf("wind[%d] = %v, want 10 m/s", i, dto.Fields["wind_speed"].Values[i])
		}
	}
}

func TestSeriesHourlyBucketsAndVectorMean(t *testing.T) {
	start := time.Date(2026, 3, 4, 5, 0, 0, 0, time.UTC)
	db := seededDB(t, start, 24) // two hours
	w, dto := getSeriesResponse(t, db, true, seriesQuery(start, 2, "temp_c,wind_speed,wind_dir", "hour"))
	if w.Code != http.StatusOK {
		t.Fatalf("status %d: %s", w.Code, w.Body.String())
	}
	if len(dto.T) != 2 || dto.T[0] != start.UnixMilli() || dto.T[1] != start.Add(time.Hour).UnixMilli() {
		t.Fatalf("t = %v", dto.T)
	}
	temp := dto.Fields["temp_c"]
	if !near(temp.Min[0], -5) || !near(temp.Max[0], 6) || !near(temp.Mean[0], 0.5) {
		t.Errorf("hour 0 temp min/mean/max = %v/%v/%v", *temp.Min[0], *temp.Mean[0], *temp.Max[0])
	}
	if !near(dto.Fields["wind_speed"].Max[0], 10) {
		t.Errorf("wind max = %v, want 10", dto.Fields["wind_speed"].Max[0])
	}
	dir := dto.Fields["wind_dir"].Mean[0]
	if dir == nil || (*dir > 0.001 && *dir < 359.999) {
		t.Errorf("vector mean of 350 and 10 = %v, want 0 (not 180)", dir)
	}
}

func TestSeriesRefusesOverLongRanges(t *testing.T) {
	start := time.Date(2026, 3, 4, 0, 0, 0, 0, time.UTC)
	db := newTestDB(t)
	for _, c := range []struct {
		bucket   string
		hours    int
		maxRange string
	}{{"raw", 126, "124h55m0s"}, {"hour", 63 * 24, "1499h0m0s"}} {
		w, _ := getSeriesResponse(t, db, true, seriesQuery(start, c.hours, "temp_c", c.bucket))
		if w.Code != http.StatusBadRequest {
			t.Errorf("%s %dh: status %d, want 400", c.bucket, c.hours, w.Code)
		}
		var body struct{ Message string }
		if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
			t.Fatalf("decode %q: %v", w.Body.String(), err)
		}
		if !strings.Contains(body.Message, c.maxRange) || !strings.Contains(body.Message, "coarser bucket") {
			t.Errorf("%s message %q must name %s and a coarser bucket", c.bucket, body.Message, c.maxRange)
		}
	}
	w, _ := getSeriesResponse(t, db, true, seriesQuery(start, 60*24, "temp_c", "hour"))
	if w.Code != http.StatusOK {
		t.Errorf("60 day hourly: status %d, want 200", w.Code)
	}
}

func TestSeriesRejectsBadInput(t *testing.T) {
	start := time.Date(2026, 3, 4, 0, 0, 0, 0, time.UTC)
	db := newTestDB(t)
	for _, q := range []url.Values{
		seriesQuery(start, 1, "temp_c", "year"),
		seriesQuery(start, 1, "bogus", "raw"),
		seriesQuery(start, -1, "temp_c", "raw"),
		{"bucket": {"raw"}},
	} {
		if w, _ := getSeriesResponse(t, db, true, q); w.Code != http.StatusBadRequest {
			t.Errorf("%v: status %d, want 400", q, w.Code)
		}
	}
}

func TestSeriesRequiresLogin(t *testing.T) {
	start := time.Date(2026, 3, 4, 0, 0, 0, 0, time.UTC)
	if w, _ := getSeriesResponse(t, newTestDB(t), false, seriesQuery(start, 1, "temp_c", "raw")); w.Code != http.StatusUnauthorized {
		t.Errorf("status %d, want 401", w.Code)
	}
}

// A year of rows, asking for the longest hourly range allowed, must stay quick.
func TestSeriesHourlyOnYearFixtureIsFast(t *testing.T) {
	start := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	db := newTestDB(t)
	bulkInsertTestRows(t, db, generateTestRows(start, 105000))
	if _, err := db.Exec(`UPDATE weather SET wind_speed_kph = 36, wind_dir = 10`); err != nil {
		t.Fatalf("seed: %v", err)
	}
	q := seriesQuery(time.Date(2026, 9, 15, 0, 0, 0, 0, time.UTC), 62*24, "temp_c,wind_speed,wind_dir,humidity", "hour")
	began := time.Now()
	w, dto := getSeriesResponse(t, db, true, q)
	if w.Code != http.StatusOK || len(dto.T) != 62*24 {
		t.Fatalf("status %d, %d buckets", w.Code, len(dto.T))
	}
	if d := time.Since(began); d > 300*time.Millisecond {
		t.Errorf("took %v, want under 300ms", d)
	}

	began = time.Now()
	w, _ = getSeriesResponse(t, db, true, seriesQuery(start, 365*24, "temp_c", "hour"))
	if w.Code != http.StatusBadRequest {
		t.Errorf("one-year hourly: status %d, want 400", w.Code)
	}
	if d := time.Since(began); d > 300*time.Millisecond {
		t.Errorf("one-year refusal took %v, want under 300ms", d)
	}
}

func TestSeriesRepeatedFieldAppearsOnce(t *testing.T) {
	start := time.Date(2026, 3, 4, 5, 0, 0, 0, time.UTC)
	db := seededDB(t, start, 12)
	w, dto := getSeriesResponse(t, db, true, seriesQuery(start, 1, "temp_c,temp_c", "raw"))
	if w.Code != http.StatusOK {
		t.Fatalf("status %d: %s", w.Code, w.Body.String())
	}
	if n := len(dto.Fields["temp_c"].Values); n != 12 || len(dto.T) != 12 {
		t.Errorf("values = %d, t = %d, want 12 each", n, len(dto.T))
	}
}

// bulkInsertTestRows inserts in one transaction; row by row is too slow for a year of data.
func bulkInsertTestRows(t *testing.T, db *sql.DB, rows []testWeatherRow) {
	t.Helper()
	tx, err := db.Begin()
	if err != nil {
		t.Fatalf("begin: %v", err)
	}
	stmt, err := tx.Prepare(`INSERT INTO weather (date, date_utc, temp_c) VALUES (?, ?, ?)`)
	if err != nil {
		t.Fatalf("prepare: %v", err)
	}
	for _, r := range rows {
		utc := r.Date.UTC()
		if _, err := stmt.Exec(utc.Format(productionDateLayout), utc.UnixMilli(), r.TempC); err != nil {
			t.Fatalf("insert: %v", err)
		}
	}
	if err := tx.Commit(); err != nil {
		t.Fatalf("commit: %v", err)
	}
}
