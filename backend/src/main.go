package main

import (
	"context"
	"log"
	"strings"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := LoadConfig()

	db, err := connectToDatabase(cfg)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	derived, err := openDerivedDB(cfg.DerivedDBPath, cfg.Zone)
	if err != nil {
		log.Fatalf("Failed to open derived store: %v", err)
	}
	defer derived.Close()
	go runDerived(context.Background(), db, derived, cfg.Zone)

	r := gin.Default()

	allowedOrigins := strings.Split(cfg.AllowedOrigin, ",")

	corsConfig := cors.Config{
		AllowOrigins:     allowedOrigins,
		AllowMethods:     []string{"GET", "POST", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}
	r.Use(cors.New(corsConfig))

	registerRoutes(r, db, derived, cfg)

	log.Printf("Server is running on port %s", cfg.APIPort)
	if err := r.Run(":" + cfg.APIPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}

