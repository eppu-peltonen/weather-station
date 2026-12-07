package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
)

const metaTestSecret = "test-secret"

func getMetaResponse(t *testing.T, authed bool, rows ...testWeatherRow) (*httptest.ResponseRecorder, MetaDto) {
	t.Helper()
	gin.SetMode(gin.TestMode)
	db := newTestDB(t, rows...)
	if len(rows) > 0 {
		if _, err := db.Exec(`UPDATE weather SET solar_radiation = 120 WHERE id = 1`); err != nil {
			t.Fatalf("set solar: %v", err)
		}
	}
	r := gin.New()
	registerRoutes(r, db, nil, &Config{JWTSecret: metaTestSecret, Zone: helsinkiZone(t)})

	req := httptest.NewRequest(http.MethodGet, "/api/meta", nil)
	if authed {
		token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{"sub": "tester"}).SignedString([]byte(metaTestSecret))
		if err != nil {
			t.Fatalf("sign token: %v", err)
		}
		req.AddCookie(&http.Cookie{Name: cookieName, Value: token})
	}
	w := httptest.NewRecorder()
	r.ServeHTTP(w, req)

	var dto MetaDto
	if authed && w.Code == http.StatusOK {
		if err := json.Unmarshal(w.Body.Bytes(), &dto); err != nil {
			t.Fatalf("decode %q: %v", w.Body.String(), err)
		}
	}
	return w, dto
}

func TestMetaReportsFirstLastCountAndMeasures(t *testing.T) {
	start := time.Date(2026, 3, 4, 5, 0, 0, 0, time.UTC)
	rows := generateTestRows(start, 10)

	w, meta := getMetaResponse(t, true, rows...)
	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, body %s", w.Code, w.Body.String())
	}
	if meta.Count != 10 {
		t.Errorf("count = %d, want 10", meta.Count)
	}
	if meta.First == nil || !meta.First.Equal(start) {
		t.Errorf("first = %v, want %v", meta.First, start)
	}
	if want := start.Add(45 * time.Minute); meta.Last == nil || !meta.Last.Equal(want) {
		t.Errorf("last = %v, want %v", meta.Last, want)
	}
	if meta.TimeZone != "Europe/Helsinki" {
		t.Errorf("time zone = %q", meta.TimeZone)
	}

	has := map[string]bool{}
	for _, m := range meta.Measures {
		has[m] = true
	}
	if !has["temp_c"] || !has["solar_radiation"] {
		t.Errorf("measures = %v, want temp_c and solar_radiation present", meta.Measures)
	}
	if has["uv"] {
		t.Errorf("measures = %v, uv has no data and must be absent", meta.Measures)
	}
}

func TestMetaOnEmptyTable(t *testing.T) {
	w, meta := getMetaResponse(t, true)
	if w.Code != http.StatusOK {
		t.Fatalf("status = %d, body %s", w.Code, w.Body.String())
	}
	if meta.Count != 0 || meta.First != nil || meta.Last != nil || len(meta.Measures) != 0 {
		t.Errorf("meta = %+v, want empty", meta)
	}
}

func TestMetaRequiresLogin(t *testing.T) {
	w, _ := getMetaResponse(t, false)
	if w.Code != http.StatusUnauthorized {
		t.Errorf("status = %d, want 401", w.Code)
	}
}
