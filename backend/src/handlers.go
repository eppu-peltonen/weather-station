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
	registerPublicRoutes(api.Group("", IdentifyAudience(cfg.JWTSecret)), db, derived, cfg)
	registerPrivateRoutes(api.Group("", AuthRequired(cfg.JWTSecret)), db)
}

// registerPublicRoutes adds the routes a visitor may call without signing in. They answer
// only from allow-listed DTO fields, and a visitor gets no measure audience.sees refuses.
// A route belongs here only on purpose: every other route is private.
func registerPublicRoutes(public *gin.RouterGroup, db, derived *sql.DB, cfg *Config) {
	public.GET("/", func(c *gin.Context) {
		c.String(http.StatusOK, time.Now().String())
	})
	public.POST("/auth/login", handleLogin(db, cfg))

	public.GET("/meta", handleMeta(db, cfg.Zone))
	public.GET("/current", handleCurrent(db, cfg.Zone))
	public.GET("/series", handleSeries(db, derived, cfg.Zone))
	public.GET("/daily", handleDaily(derived))
	public.GET("/windrose", handleWindrose(db))
	public.GET("/records", handleRecords(derived))
	public.GET("/reports/month/:month", handleReport(derived, parseMonthPeriod, "month"))
	public.GET("/reports/year/:year", handleReport(derived, parseYearPeriod, "year"))
	public.GET("/latest", handleLatest(db))
	public.GET("/monthlyAvgTemps/:month", handleMonthlyAvgTemps(db))
	public.GET("/monthlyRain/:month", handleMonthlyRain(db))
	public.GET("/weatherDataYears", handleWeatherDataYears(db))
	public.GET("/avgTempsByYear/:year", handleAvgTempsByYear(db))
}

// registerPrivateRoutes adds the routes only a signed-in user may call; others get 401.
// Raw station messages and log lines can hold the station's location and keys, so they stay here.
func registerPrivateRoutes(private *gin.RouterGroup, db *sql.DB) {
	private.GET("/auth/me", handleMe())
	private.POST("/auth/logout", handleLogout())

	private.GET("/monthlyAvgIndoorTemps/:month", handleMonthlyAvgIndoorTemps(db))
	private.GET("/logs", handleLogs(db))
	private.GET("/messages", handleMessages(db))
	private.GET("/messages/:id", handleMessageDetail(db))
}

func handleLatest(db *sql.DB) gin.HandlerFunc {
	return func(c *gin.Context) {
		dto, err := getLatestWeather(c.Request.Context(), db)
		if err != nil {
			c.JSON(http.StatusNotFound, gin.H{"message": "No weather data found"})
			return
		}
		dto.hideUnseen(audienceOf(c))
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
