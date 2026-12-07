package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

func newRebuiltDerived(t *testing.T, weather *sql.DB) *sql.DB {
	t.Helper()
	d := newTestDerived(t, filepath.Join(t.TempDir(), "derived.db"))
	if err := rebuildDerived(context.Background(), weather, d, helsinkiZone(t)); err != nil {
		t.Fatalf("rebuild: %v", err)
	}
	return d
}

func getJSON(t *testing.T, path string, q url.Values, weather *sql.DB, out any) int {
	t.Helper()
	gin.SetMode(gin.TestMode)
	r := gin.New()
	registerRoutes(r, weather, newRebuiltDerived(t, weather), &Config{JWTSecret: metaTestSecret, Zone: helsinkiZone(t)})
	req := httptest.NewRequest(http.MethodGet, path+"?"+q.Encode(), nil)
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
	if err != nil {
		t.Fatal(err)
	}
	req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)
	if w.Code == http.StatusOK {
		if err := json.Unmarshal(w.Body.Bytes(), out); err != nil {
			t.Fatalf("decode %q: %v", w.Body.String(), err)
		}
	}
	return w.Code
}

func TestAutoBucketPerRange(t *testing.T) {
	from := time.Date(2024, 1, 10, 0, 0, 0, 0, time.UTC)
	for _, c := range []struct {
		span time.Duration
		to   time.Time
		want seriesBucket
	}{
		{span: 3 * 24 * time.Hour, want: bucketRaw},
		{span: 3*24*time.Hour + time.Minute, want: bucketHour},
		{span: 45 * 24 * time.Hour, want: bucketHour},
		{span: 45*24*time.Hour + time.Minute, want: bucketDay},
		{to: from.AddDate(3, 0, 0), want: bucketDay},
		{to: from.AddDate(3, 0, 1), want: bucketMonth},
	} {
		to := c.to
		if to.IsZero() {
			to = from.Add(c.span)
		}
		if got := autoBucket(from, to); got != c.want {
			t.Errorf("span %v: %s, want %s", to.Sub(from), got, c.want)
		}
	}
}

func TestAutoNeverExceedsBucketLimit(t *testing.T) {
	from := time.Date(2020, 1, 1, 0, 0, 0, 0, time.UTC)
	for _, days := range []int{1, 3, 4, 45, 46, 400, 1095, 1096, 3000, 36500} {
		to := from.AddDate(0, 0, days)
		b := autoBucket(from, to)
		if n := bucketCount(seriesRequest{Bucket: b, From: from, To: to, Zone: helsinkiZone(t)}); n > maxSeriesBuckets {
			t.Errorf("%d days: %s gives %d buckets", days, b, n)
		}
	}
}

func TestSeriesDayAndMonthAgreeWithDailySummary(t *testing.T) {
	w := newTestDB(t)
	for _, r := range []fixtureRow{
		{utcAt(11, 30, 12, 0), 4, 36, 350, 1, 80},
		{utcAt(12, 1, 6, 0), 1, 7.2, 350, 0.5, 80},
		{utcAt(12, 1, 12, 0), 5, 18, 10, 2.5, 60},
		{utcAt(12, 2, 12, 0), -3, 3.6, 10, 4, 70},
		{utcAt(12, 2, 13, 0), 2, 3.6, 10, 4, 90},
	} {
		insertFixture(t, w, r)
	}
	q := url.Values{"from": {"2026-11-30T00:00:00Z"}, "to": {"2026-12-03T00:00:00Z"}, "fields": {"temp_c,rain,wind_dir"}, "bucket": {"day"}}
	var days SeriesDto
	if code := getJSON(t, "/api/series", q, w, &days); code != http.StatusOK {
		t.Fatalf("day: status %d", code)
	}
	var daily []DailyDto
	dq := url.Values{"from": {"2026-12-01"}, "to": {"2026-12-02"}}
	if code := getJSON(t, "/api/daily", dq, w, &daily); code != http.StatusOK || len(daily) != 2 {
		t.Fatalf("daily: status %d, %d rows", code, len(daily))
	}
	if len(days.T) != 3 || days.Bucket != bucketDay {
		t.Fatalf("day buckets = %v (%s)", days.T, days.Bucket)
	}
	for i, d := range daily {
		temp := d.Fields["temp_c"]
		if !near(days.Fields["temp_c"].Min[i+1], *temp.Min) || !near(days.Fields["temp_c"].Max[i+1], *temp.Max) || !near(days.Fields["temp_c"].Mean[i+1], *temp.Mean) {
			t.Errorf("%s: series temp differs from daily", d.Day)
		}
		if !near(days.Fields["rain"].Values[i+1], *d.Fields["rain"].Total) {
			t.Errorf("%s: series rain differs from daily", d.Day)
		}
	}
	if daily[1].Rows != 2 || !near(daily[1].Fields["rain"].Total, 4) || !near(daily[1].Fields["temp_c"].Mean, -0.5) {
		t.Errorf("daily 12-02 = %+v", daily[1])
	}

	q.Set("bucket", "month")
	var months SeriesDto
	if code := getJSON(t, "/api/series", q, w, &months); code != http.StatusOK {
		t.Fatalf("month: status %d", code)
	}
	if len(months.T) != 2 {
		t.Fatalf("month buckets = %v", months.T)
	}
	// December: rain is 2.5 on the 1st plus 4 on the 2nd, never the counter's last value.
	if !near(months.Fields["rain"].Values[1], 6.5) || !near(months.Fields["rain"].Values[0], 1) {
		t.Errorf("monthly rain = %v", months.Fields["rain"].Values)
	}
	temp := months.Fields["temp_c"]
	if !near(temp.Min[1], -3) || !near(temp.Max[1], 5) || !near(temp.Mean[1], (1+5-3+2)/4.0) {
		t.Errorf("december temp min/mean/max = %v/%v/%v", *temp.Min[1], *temp.Mean[1], *temp.Max[1])
	}
	if dir := months.Fields["wind_dir"].Mean[1]; dir == nil || (*dir > 90 || *dir < 0) {
		t.Errorf("december wind dir = %v", dir)
	}
}

func TestSeriesAutoReportsChosenBucketAndStaysUnderLimit(t *testing.T) {
	w := newTestDB(t)
	insertFixture(t, w, fixtureRow{utcAt(3, 1, 12, 0), 4, 0, 10, 1, 80})
	for _, c := range []struct {
		from, to string
		want     seriesBucket
	}{
		{"2026-03-01T00:00:00Z", "2026-03-03T00:00:00Z", bucketRaw},
		{"2026-03-01T00:00:00Z", "2026-04-01T00:00:00Z", bucketHour},
		{"2026-01-01T00:00:00Z", "2027-01-01T00:00:00Z", bucketDay},
		{"2000-01-01T00:00:00Z", "2026-12-01T00:00:00Z", bucketMonth},
	} {
		var dto SeriesDto
		q := url.Values{"from": {c.from}, "to": {c.to}, "fields": {"temp_c"}, "bucket": {"auto"}}
		if code := getJSON(t, "/api/series", q, w, &dto); code != http.StatusOK {
			t.Fatalf("%s..%s: status %d", c.from, c.to, code)
		}
		if dto.Bucket != c.want || len(dto.T) > maxSeriesBuckets {
			t.Errorf("%s..%s: bucket %s with %d points, want %s", c.from, c.to, dto.Bucket, len(dto.T), c.want)
		}
	}
}

func TestSeriesDayRefusesMoreThanLimit(t *testing.T) {
	w := newTestDB(t)
	q := url.Values{"from": {"2020-01-01T00:00:00Z"}, "to": {"2024-03-01T00:00:00Z"}, "bucket": {"day"}}
	var dto SeriesDto
	if code := getJSON(t, "/api/series", q, w, &dto); code != http.StatusBadRequest {
		t.Errorf("status %d, want 400", code)
	}
}

func TestSeriesMonthLimitDoesNotAdviseAuto(t *testing.T) {
	w := newTestDB(t)
	q := url.Values{"from": {"1800-01-01T00:00:00Z"}, "to": {"2026-12-01T00:00:00Z"}, "bucket": {"auto"}}
	gin.SetMode(gin.TestMode)
	r := gin.New()
	registerRoutes(r, w, newRebuiltDerived(t, w), &Config{JWTSecret: metaTestSecret, Zone: helsinkiZone(t)})
	req := httptest.NewRequest(http.MethodGet, "/api/series?"+q.Encode(), nil)
	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
	if err != nil {
		t.Fatal(err)
	}
	req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status %d, want 400", rec.Code)
	}
	if strings.Contains(rec.Body.String(), "bucket=auto") {
		t.Errorf("message %q must not advise bucket=auto", rec.Body.String())
	}
}

func TestDailyRejectsBadRange(t *testing.T) {
	w := newTestDB(t)
	for _, q := range []url.Values{
		{"from": {"2026-12-05"}, "to": {"2026-12-01"}},
		{"from": {"yesterday"}, "to": {"2026-12-01"}},
		{"from": {"2020-01-01"}, "to": {"2026-12-01"}},
	} {
		var out []DailyDto
		if code := getJSON(t, "/api/daily", q, w, &out); code != http.StatusBadRequest {
			t.Errorf("%v: status %d, want 400", q, code)
		}
	}
}
