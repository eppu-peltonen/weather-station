package main

import (
	"database/sql"
	"net/http"
	"strconv"
	"time"

	"github.com/gin-gonic/gin"
)

func registerRoutes(r *gin.Engine, db, derived *sql.DB, cfg *Config) {
	api := r.Group("/api")

	api.GET("/", func(c *gin.Context){
		c.String(http.StatusOK, time.Now().String())
	})

	// Public routes
	api.POST("/auth/login", handleLogin(db, cfg))

	// Protected routes
	protected := api.Group("/")
	protected.Use(AuthRequired(cfg.JWTSecret))

	protected.GET("/auth/me", handleMe())
	protected.POST("/auth/logout", handleLogout())

	protected.GET("/meta", handleMeta(db, cfg.Zone))
	protected.GET("/current", handleCurrent(db, cfg.Zone))
	protected.GET("/series", handleSeries(db, derived, cfg.Zone))
	protected.GET("/daily", handleDaily(derived))
	protected.GET("/windrose", handleWindrose(db))
	protected.GET("/records", handleRecords(derived))
	protected.GET("/reports/month/:month", handleReport(derived, parseMonthPeriod, "month"))
	protected.GET("/reports/year/:year", handleReport(derived, parseYearPeriod, "year"))
	protected.GET("/latest", handleLatest(db))
	protected.GET("/monthlyAvgTemps/:month", handleMonthlyAvgTemps(db))
	protected.GET("/monthlyAvgIndoorTemps/:month", handleMonthlyAvgIndoorTemps(db))
	protected.GET("/monthlyRain/:month", handleMonthlyRain(db))
	protected.GET("/weatherDataYears", handleWeatherDataYears(db))
	protected.GET("/avgTempsByYear/:year", handleAvgTempsByYear(db))
	protected.GET("/logs", handleLogs(db))
	protected.GET("/messages", handleMessages(db))
	protected.GET("/messages/:id", handleMessageDetail(db))
}

func handleLatest(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		dto, err := getLatestWeather(c.Request.Context(), db)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"message": "No weather data found"})
			return
		}
		c.JSON(http.StatusOK, dto)
	}
}

func handleMonthlyAvgTemps(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		avgTemps, err := getMonthlyAverages(c.Request.Context(), db, "temp_c", month)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleMonthlyAvgIndoorTemps(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		avgTemps, err := getMonthlyAverages(c.Request.Context(), db, "temp_in_c", month)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleMonthlyRain(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		month, err := strconv.Atoi(c.Param("month"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid month parameter"})
			return
		}

		rain, err := getMonthlyRain(c.Request.Context(), db, month)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, rain)
	}
}

func handleWeatherDataYears(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		years, err := getWeatherDataYears(c.Request.Context(), db)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, years)
	}
}

func handleAvgTempsByYear(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		year, err := strconv.Atoi(c.Param("year"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid year parameter"})
			return
		}

		avgTemps, err := getAvgTempsByYear(c.Request.Context(), db, year)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, avgTemps)
	}
}

func handleLogs(db *sql.DB) gin.HandlerFunc {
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

		result, err := getWeatherLogs(c.Request.Context(), db, startDate, endDate, page, pageSize)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}

func handleMessages(db *sql.DB) gin.HandlerFunc {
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

		result, err := getInboundMessages(c.Request.Context(), db, startDate, endDate, page, pageSize)
		if err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"message": "Internal server error"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}

func handleMessageDetail(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		id, err := strconv.Atoi(c.Param("id"))
		if err != nil {
			c.JSON(http.StatusBadRequest, gin.H{"message": "Invalid id parameter"})
			return
		}

		result, err := getInboundMessageDetail(c.Request.Context(), db, id)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"message": "Message not found"})
			return
		}
		c.JSON(http.StatusOK, result)
	}
}
