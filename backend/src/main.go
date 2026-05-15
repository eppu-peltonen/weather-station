package main

import (
	"context"
	"log"
	"time"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	cfg := LoadConfig()

	ctx := context.Background()
	pool, err := connectToDatabase(ctx, cfg)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer pool.Close()

	r := gin.Default()

	corsConfig := cors.Config{
		AllowOrigins:     []string{cfg.AllowedOrigin},
		AllowMethods:     []string{"GET", "POST", "OPTIONS"},
		AllowHeaders:     []string{"Content-Type"},
		AllowCredentials: true,
		MaxAge:           12 * time.Hour,
	}
	r.Use(cors.New(corsConfig))

	registerRoutes(r, pool, cfg)

	log.Printf("Server is running on port %s", cfg.APIPort)
	if err := r.Run("0.0.0.0:" + cfg.APIPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
