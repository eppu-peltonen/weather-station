package main

import (
	"context"
	"database/sql"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"weather-station/integration/weather"
)

func logMessages(t *testing.T, db *sql.DB) []string {
	t.Helper()
	rows, err := db.Query("SELECT log_message FROM weather_log ORDER BY id")
	if err != nil {
		t.Fatal(err)
	}
	defer rows.Close()
	var msgs []string
	for rows.Next() {
		var m string
		if err := rows.Scan(&m); err != nil {
			t.Fatal(err)
		}
		msgs = append(msgs, m)
	}
	return msgs
}

func TestFailedHistoryFetchLogsNoSecrets(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		conn, _, err := w.(http.Hijacker).Hijack()
		if err != nil {
			t.Error(err)
			return
		}
		conn.Close()
	}))
	defer srv.Close()

	db := testDB(t)
	aw := AWConfig{BaseUrl: srv.URL, DeviceMacAddress: "A1:B2:C3:D4:E5:F6", APIKey: "secret-api-key", APPKey: "secret-app-key"}
	sync := &weatherSync{queries: weather.New(db), fetch: newHistoryFetcher(aw), pause: func() {}}

	err := sync.run(context.Background())
	if err == nil {
		t.Fatal("expected the sync to fail when the server drops the connection")
	}

	msgs := logMessages(t, db)
	if len(msgs) != 1 {
		t.Fatalf("got %d weather_log rows, want 1: %q", len(msgs), msgs)
	}
	for _, text := range []string{msgs[0], err.Error()} {
		for _, secret := range []string{"secret-api-key", "secret-app-key", "A1:B2:C3:D4:E5:F6", "A1%3AB2"} {
			if strings.Contains(text, secret) {
				t.Errorf("%q contains %q", text, secret)
			}
		}
	}
	if !strings.Contains(msgs[0], "apiKey=***") {
		t.Errorf("weather_log row %q does not say apiKey=***", msgs[0])
	}
}

func TestLogErrorMasksMACAddressInAnyForm(t *testing.T) {
	db := testDB(t)
	queries := weather.New(db)
	forms := []string{"A1:B2:C3:D4:E5:F6", "a1:b2:c3:d4:e5:f6", "A1%3AB2%3AC3%3AD4%3AE5%3AF6", "a1%3ab2%3ac3%3ad4%3ae5%3af6"}
	for _, mac := range forms {
		logError(context.Background(), queries, "error", "GET https://api.example.com/v1/devices/"+mac+"?limit=1: EOF")
	}

	msgs := logMessages(t, db)
	if len(msgs) != len(forms) {
		t.Fatalf("got %d weather_log rows, want %d", len(msgs), len(forms))
	}
	for i, msg := range msgs {
		if want := "GET https://api.example.com/v1/devices/***?limit=1: EOF"; msg != want {
			t.Errorf("logged %q for %q, want %q", msg, forms[i], want)
		}
	}
}

func TestLogErrorMasksAPIKeys(t *testing.T) {
	db := testDB(t)
	logError(context.Background(), weather.New(db), "error", "dial wss://rt.example.com/?api=1&applicationKey=k2&apiKey=k1&EIO=3: refused")

	want := "dial wss://rt.example.com/?api=1&applicationKey=***&apiKey=***&EIO=3: refused"
	if msgs := logMessages(t, db); len(msgs) != 1 || msgs[0] != want {
		t.Errorf("logged %q, want [%q]", msgs, want)
	}
}
