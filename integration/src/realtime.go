package main

import (
	"context"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/url"
	"os"
	"os/signal"
	"saa-asema/integration/weather"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

func connectRealtimeApi(ctx context.Context, queries *weather.Queries, history *weatherSync) {
	cfg, err := LoadConfig()

	apiKey := cfg.AWConfig.APIKey
	applicationKey := cfg.AWConfig.APPKey

	if err != nil {
		panic("Cannot load config: " + err.Error())
	}

	sigCtx, stop := signal.NotifyContext(ctx, os.Interrupt)
	defer stop()

	backoff := time.Second * 5
	maxBackoff := time.Minute * 5

	// The start-up sync covers the first connection; later ones follow a drop.
	var onConnected func(context.Context)

	for {
		err := connectAndListen(sigCtx, queries, cfg, apiKey, applicationKey, onConnected)
		if sigCtx.Err() != nil {
			log.Println("Shutting down...")
			return
		}

		onConnected = func(ctx context.Context) { backfillAfterReconnect(ctx, history) }

		if err != nil {
			logError(ctx, queries, "error", fmt.Sprintf("connection lost: %s, reconnecting in %s", err, backoff))
		}

		select {
		case <-sigCtx.Done():
			return
		case <-time.After(backoff):
		}

		backoff = min(backoff*2, maxBackoff)
	}
}

func connectAndListen(ctx context.Context, queries *weather.Queries, cfg *Config, apiKey, applicationKey string, onConnected func(context.Context)) error {
	dialer := websocket.Dialer{
		EnableCompression: false,
	}

	wsUrl := url.URL{
		Scheme: "wss",
		Host: cfg.AWConfig.RTBaseUrl,
		RawQuery: fmt.Sprintf(
    		"api=1&applicationKey=%s&apiKey=%s&transport=websocket&EIO=3",
    		applicationKey, apiKey,
		),
	}

	conn, _, err := dialer.Dial(wsUrl.String(), nil)
	if err != nil {
		return fmt.Errorf("websocket dial error: %w", err)
	}
	defer conn.Close()

	log.Println("Connected to Realtime API")

	// Before reading, so that realtime rows cannot move the newest stored row past the gap.
	if onConnected != nil {
		onConnected(ctx)
	}

	connCtx, connCancel := context.WithCancel(ctx)
	defer connCancel()

	var writeMu sync.Mutex

	readErr := make(chan error, 1)
	go func() {
		readErr <- readLoop(conn, apiKey, queries, connCtx, &writeMu)
	}()

	select {
	case err := <-readErr:
		return err
	case <-ctx.Done():
		writeMu.Lock()
		closeMsg := websocket.FormatCloseMessage(websocket.CloseNormalClosure, "Client shutdown")
		conn.WriteControl(websocket.CloseMessage, closeMsg, time.Now().Add(time.Second))
		writeMu.Unlock()
		return nil
	}
}

// backfillAfterReconnect fetches the rows missed while the websocket was down. A failure is
// logged by the sync; the next reconnect tries again.
func backfillAfterReconnect(ctx context.Context, history *weatherSync) {
	if err := history.run(ctx); err != nil {
		log.Printf("backfill after reconnect failed: %s; the missed rows will be fetched after the next reconnect, or restart the integration to fetch them now", err)
	}
}

func readLoop(conn *websocket.Conn, apiKey string, queries *weather.Queries, ctx context.Context, writeMu *sync.Mutex) error {
	for {
		_, msg, err := conn.ReadMessage()
		if err != nil {
			logError(ctx, queries, "error", fmt.Sprintf("read error: %s", err))
			return err
		}

		if len(msg) == 0 {
			continue
		}

		switch msg[0] {
		case '0':
			var open struct {
				PingInterval int `json:"PingInterval"`
			}
			if err := json.Unmarshal(msg[1:], &open); err != nil {
				logError(ctx, queries, "error", fmt.Sprintf("open parse error: %s", err))
				continue
			}

			pingInterval := time.Duration(open.PingInterval) * time.Millisecond
			
			writeMu.Lock()
			conn.WriteMessage(websocket.TextMessage, []byte("40"))
			subscribe(conn, apiKey)
			writeMu.Unlock()

			go pingLoop(conn, pingInterval, queries, ctx, writeMu)

		case '2':
			writeMu.Lock()
			conn.WriteMessage(websocket.TextMessage, []byte("3"))
			writeMu.Unlock()

		case '3':
			// pong from server, ignore

		case '4':
			handleSocketIO(msg[1:], queries, ctx)

		default:
			log.Println("unknown frame: ", string(msg))
		}
	}
}

func pingLoop(conn *websocket.Conn, interval time.Duration, queries *weather.Queries, ctx context.Context, writeMu *sync.Mutex) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			writeMu.Lock()
			conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			err := conn.WriteMessage(websocket.TextMessage, []byte("2"))
			writeMu.Unlock()
			if err != nil {
				logError(ctx, queries, "error", fmt.Sprintf("ping error: %s", err))
				return
			}
		}
	}
}

func handleSocketIO(msg []byte, queries *weather.Queries, ctx context.Context) {
	if string(msg) == "0" {
		log.Println("socket.io connected")
		return
	}

	if len(msg) > 1 && msg[0] == '2' {
		var payload []json.RawMessage
		if err := json.Unmarshal(msg[1:], &payload); err != nil {
			logError(ctx, queries, "error", fmt.Sprintf("event parse error: %s", err))
			return
		}

		event := string(payload[0])
		data := payload[1]

		switch event {
		case `"data"`:
			handleRealtimeData(data, queries, ctx)
		default:
			log.Println("event:", event)
		}
	}
}

func subscribe(conn *websocket.Conn, apiKey string) {
	msg := []byte(fmt.Sprintf(`42["subscribe",{"apiKeys":["%s"]}]`, apiKey))

	conn.WriteMessage(websocket.TextMessage, msg)
}

func handleRealtimeData(raw json.RawMessage, queries *weather.Queries, ctx context.Context) {
	var response WeatherData
	if err := json.Unmarshal(raw, &response); err != nil {
		msgID := saveInboundMessage(ctx, queries, string(raw))
		logErrorWithMessage(ctx, queries, "error", fmt.Sprintf("json unmarshal error: %s", err), msgID)
		return
	}

	if response.DateUTC == nil {
		msgID := saveInboundMessage(ctx, queries, string(raw))
		logErrorWithMessage(ctx, queries, "error", "missing DateUTC in realtime data", msgID)
		return
	}

	responseDate := time.UnixMilli(*response.DateUTC)

	if responseDate.Minute() % 5 != 0 {
		return
	}

	msgID := saveInboundMessage(ctx, queries, string(raw))

	newWeather := realtimeRow(response)

	err := queries.InsertWeather(ctx, newWeather)
	if err != nil {
		logErrorWithMessage(ctx, queries, "error", fmt.Sprintf("InsertWeather error: %s", err), msgID)
	}

	log.Printf("Inserted realtime data for %s", responseDate.Format(time.RFC3339))
}

// realtimeRow converts a realtime reading to a row. Realtime rows have never stored pass and
// loc, so both stay NULL even when the message carries them.
func realtimeRow(data WeatherData) weather.InsertWeatherParams {
	row := convertWeatherDataToDb(data)
	row.Pass = sql.NullString{}
	row.Loc = sql.NullString{}
	return row
}

func saveInboundMessage(ctx context.Context, queries *weather.Queries, message string) *int64 {
	id, err := queries.InsertInboundMessage(ctx, sql.NullString{String: message, Valid: true})
	if err != nil {
		log.Printf("failed to save inbound message: %s", err)
		return nil
	}
	return &id
}

