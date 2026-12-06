package helsinki

import (
	"testing"
	"time"
)

func TestDayOf(t *testing.T) {
	const hour = int64(time.Hour / time.Millisecond)
	tests := []struct {
		name               string
		y                  int
		m                  time.Month
		d                  int
		hours              int64
		startText, endText string
	}{
		{"ordinary winter day", 2026, 12, 5, 24, "2026-12-04 22:00:00 +0000 UTC", "2026-12-05 22:00:00 +0000 UTC"},
		{"ordinary summer day", 2026, 7, 1, 24, "2026-06-30 21:00:00 +0000 UTC", "2026-07-01 21:00:00 +0000 UTC"},
		{"23 hour day", 2026, 3, 29, 23, "2026-03-28 22:00:00 +0000 UTC", "2026-03-29 21:00:00 +0000 UTC"},
		{"25 hour day", 2026, 10, 25, 25, "2026-10-24 21:00:00 +0000 UTC", "2026-10-25 22:00:00 +0000 UTC"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := DayOf(tt.y, tt.m, tt.d)
			if got.StartText != tt.startText || got.EndText != tt.endText {
				t.Errorf("text = [%s, %s), want [%s, %s)", got.StartText, got.EndText, tt.startText, tt.endText)
			}
			if h := (got.EndMs - got.StartMs) / hour; h != tt.hours {
				t.Errorf("length = %d h, want %d", h, tt.hours)
			}
			start, err := time.Parse(dateTextLayout, tt.startText)
			if err != nil {
				t.Fatal(err)
			}
			if got.StartMs != start.UnixMilli() {
				t.Errorf("StartMs = %d, want %d", got.StartMs, start.UnixMilli())
			}
		})
	}
}

func TestDayAt(t *testing.T) {
	day := DayOf(2026, 10, 25)
	tests := []struct {
		name string
		ms   int64
		want Day
	}{
		{"first instant", day.StartMs, day},
		{"last millisecond", day.EndMs - 1, day},
		{"next day starts at end", day.EndMs, DayOf(2026, 10, 26)},
		{"before start", day.StartMs - 1, DayOf(2026, 10, 24)},
		{"late UTC evening is next Helsinki day", time.Date(2026, 12, 5, 22, 30, 0, 0, time.UTC).UnixMilli(), DayOf(2026, 12, 6)},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := DayAt(tt.ms); got != tt.want {
				t.Errorf("DayAt(%d) = %+v, want %+v", tt.ms, got, tt.want)
			}
		})
	}
}
