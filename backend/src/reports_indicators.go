package main

import "time"

// Thresholds of the weather indicators, in °C and mm.
const (
	hotDayAbove        = 25.0
	tropicalNightFrom  = 20.0
	rainDayFrom        = 1.0
	growthBase         = 5.0
	heatingIndoorTemp  = 17.0
	heatingLimitSpring = 10.0
	heatingLimitAutumn = 12.0
)

// Indicators are the counts and sums that describe a period's weather. Dates are local days.
type Indicators struct {
	// FrostDays (pakkaspäivät) have a daily minimum under 0 °C.
	FrostDays int `json:"frost_days"`
	// IceDays (jääpäivät) have a daily maximum under 0 °C.
	IceDays int `json:"ice_days"`
	// HotDays (hellepäivät) have a daily maximum over 25.0 °C.
	HotDays int `json:"hot_days"`
	// TropicalNights (trooppiset yöt) have a daily minimum of 20 °C or more.
	TropicalNights int `json:"tropical_nights"`
	// RainDays (sadepäivät) have 1 mm of rain or more.
	RainDays int `json:"rain_days"`
	// LongestDrySpell and LongestWetSpell are the longest runs of consecutive days without and
	// with a rain day; a day that is incomplete or has no rain value ends a run.
	LongestDrySpell *Record `json:"longest_dry_spell"`
	LongestWetSpell *Record `json:"longest_wet_spell"`
	// FirstAutumnFrost is the first frost day from July on, LastSpringFrost the last before July.
	FirstAutumnFrost *string `json:"first_autumn_frost"`
	LastSpringFrost  *string `json:"last_spring_frost"`
	// EffectiveHeatSum (tehoisa lämpösumma) adds daily mean − 5 °C over days with a mean above 5 °C.
	EffectiveHeatSum float64 `json:"effective_heat_sum"`
	// HeatingDegreeDays (lämmitystarveluku) adds 17 °C − daily mean over days under the heating
	// limit: 10 °C from January to June, 12 °C from July to December.
	HeatingDegreeDays float64 `json:"heating_degree_days"`
}

func isAutumn(day time.Time) bool { return day.Month() >= time.July }

func heatingLimit(day time.Time) float64 {
	if isAutumn(day) {
		return heatingLimitAutumn
	}
	return heatingLimitSpring
}

// buildIndicators is pure: it computes every indicator from complete days, oldest first.
func buildIndicators(days []recordDay) Indicators {
	var ind Indicators
	ti := measureOf("temp_c")
	for _, d := range days {
		t := d.Measures[ti]
		if t.Min != nil && t.Min.Value < 0 {
			ind.FrostDays++
			noteFrost(&ind, d)
		}
		if t.Max != nil && t.Max.Value < 0 {
			ind.IceDays++
		}
		if t.Max != nil && t.Max.Value > hotDayAbove {
			ind.HotDays++
		}
		if t.Min != nil && t.Min.Value >= tropicalNightFrom {
			ind.TropicalNights++
		}
		if d.RainTotal != nil && *d.RainTotal >= rainDayFrom {
			ind.RainDays++
		}
		if t.Mean != nil {
			addDegreeDays(&ind, d.Date, *t.Mean)
		}
	}
	ind.LongestDrySpell = longestSpell(days, false)
	ind.LongestWetSpell = longestSpell(days, true)
	return ind
}

// noteFrost keeps the first autumn and the last spring frost day; days arrive oldest first.
func noteFrost(ind *Indicators, d recordDay) {
	if isAutumn(d.Date) {
		if ind.FirstAutumnFrost == nil {
			ind.FirstAutumnFrost = &d.Day
		}
		return
	}
	ind.LastSpringFrost = &d.Day
}

func addDegreeDays(ind *Indicators, day time.Time, mean float64) {
	if mean > growthBase {
		ind.EffectiveHeatSum += mean - growthBase
	}
	if mean < heatingLimit(day) {
		ind.HeatingDegreeDays += heatingIndoorTemp - mean
	}
}

// longestSpell finds the longest run of consecutive days that are all rain days (wet) or
// all not rain days (dry). The first of equal runs wins.
func longestSpell(days []recordDay, wet bool) *Record {
	var best *Record
	var runStart, prev time.Time
	var length int
	for _, d := range days {
		if d.RainTotal == nil || (*d.RainTotal >= rainDayFrom) != wet {
			length = 0
			continue
		}
		if length > 0 && d.Date.Equal(prev.AddDate(0, 0, 1)) {
			length++
		} else {
			runStart, length = d.Date, 1
		}
		prev = d.Date
		if best == nil || float64(length) > best.Value {
			best = &Record{Value: float64(length), Date: runStart.Format(dayKeyLayout), Until: prev.Format(dayKeyLayout)}
		}
	}
	return best
}
