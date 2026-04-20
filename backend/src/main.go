package main

import (
	"context"
	"log"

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
	r.Use(cors.Default())

	registerRoutes(r, pool)

	log.Printf("Server is running on port %s", cfg.APIPort)
	if err := r.Run("0.0.0.0:" + cfg.APIPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
