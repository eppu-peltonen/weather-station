package main

import (
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/jackc/pgx/v5/pgxpool"
)

func registerRoutes(r *gin.Engine, pool *pgxpool.Pool, cfg *Config) {
	api := r.Group("/api")

	// Public routes
	api.POST("/auth/login", handleLogin(pool, cfg))

	// Protected routes
	protected := api.Group("/")
	protected.Use(AuthRequired(cfg.JWTSecret))

	protected.GET("/", func(c *gin.Context) {
		c.String(http.StatusOK, time.Now().String())
	})

	protected.GET("/auth/me", handleMe())
	protected.POST("/auth/logout", handleLogout())

	protected.GET("/latest", handleLatest(pool))
	protected.GET("/monthlyAvgTemps/:month", handleMonthlyAvgTemps(pool))
	protected.GET("/monthlyAvgIndoorTemps/:month", handleMonthlyAvgIndoorTemps(pool))
	protected.GET("/monthlyRain/:month", handleMonthlyRain(pool))
	protected.GET("/weatherDataYears", handleWeatherDataYears(pool))
	protected.GET("/avgTempsByYear/:year", handleAvgTempsByYear(pool))
	protected.GET("/logs", handleLogs(pool))
	protected.GET("/messages", handleMessages(pool))
	protected.GET("/messages/:id", handleMessageDetail(pool))
}

func handleLatest(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		dto, err := getLatestWeather(c.Request.Context(), pool)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"message": "No weather data found"})
			return
		}
		c.JSON(http.StatusOK, dto)
	}
}

func handleMonthlyAvgTemps(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		avgTemps, err := getMonthlyAverages(c.Request.Context(), pool, "temp_c", month, 1)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleMonthlyAvgIndoorTemps(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		avgTemps, err := getMonthlyAverages(c.Request.Context(), pool, "temp_in_c", month, 1)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleMonthlyRain(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		rain, err := getMonthlyRain(c.Request.Context(), pool, month)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, rain)
	}
}

func handleWeatherDataYears(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		years, err := getWeatherDataYears(c.Request.Context(), pool)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, years)
	}
}

func handleAvgTempsByYear(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		year, err := strconv.Atoi(c.Param("year"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid year parameter"})
			return
		}

		avgTemps, err := getAvgTempsByYear(c.Request.Context(), pool, year)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleLogs(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
		if err != nil || page < 1 {
			page = 1
		}

		pageSize, err := strconv.Atoi(c.DefaultQuery("pageSize", "50"))
		if err != nil || pageSize < 1 {
			pageSize = 50
		}
		if pageSize > 100 {
			pageSize = 100
		}

		var startDate, endDate *time.Time

		if sd := c.Query("startDate"); sd != "" {
			t, err := time.Parse(time.RFC3339, sd)
			if err != nil {
				t, err = time.Parse("2006-01-02", sd)
				if err != nil {
					c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid startDate parameter"})
					return
				}
			}
			startDate = &t
		}

		if ed := c.Query("endDate"); ed != "" {
			t, err := time.Parse(time.RFC3339, ed)
			if err != nil {
				t, err = time.Parse("2006-01-02", ed)
				if err != nil {
					c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid endDate parameter"})
					return
				}
			}
			endOfDay := time.Date(t.Year(), t.Month(), t.Day(), 23, 59, 59, 999999999, t.Location())
			endDate = &endOfDay
		}

		result, err := getWeatherLogs(c.Request.Context(), pool, startDate, endDate, page, pageSize)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}

func handleMessages(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
		if err != nil || page < 1 {
			page = 1
		}

		pageSize, err := strconv.Atoi(c.DefaultQuery("pageSize", "50"))
		if err != nil || pageSize < 1 {
			pageSize = 50
		}
		if pageSize > 100 {
			pageSize = 100
		}

		var startDate, endDate *time.Time

		if sd := c.Query("startDate"); sd != "" {
			t, err := time.Parse(time.RFC3339, sd)
			if err != nil {
				t, err = time.Parse("2006-01-02", sd)
				if err != nil {
					c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid startDate parameter"})
					return
				}
			}
			startDate = &t
		}

		if ed := c.Query("endDate"); ed != "" {
			t, err := time.Parse(time.RFC3339, ed)
			if err != nil {
				t, err = time.Parse("2006-01-02", ed)
				if err != nil {
					c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid endDate parameter"})
					return
				}
			}
			endOfDay := time.Date(t.Year(), t.Month(), t.Day(), 23, 59, 59, 999999999, t.Location())
			endDate = &endOfDay
		}

		result, err := getInboundMessages(c.Request.Context(), pool, startDate, endDate, page, pageSize)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}

func handleMessageDetail(pool *pgxpool.Pool) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.Atoi(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid id parameter"})
			return
		}

		result, err := getInboundMessageDetail(c.Request.Context(), pool, id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"message": "Message not found"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}
