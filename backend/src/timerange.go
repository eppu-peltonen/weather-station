package main

import (
	"fmt"
	"time"
)

// parseTimeRange is the one place the from and to query values are parsed and validated;
// every error says how to fix the request.
func parseTimeRange(from, to string) (time.Time, time.Time, error) {
	start, err := time.Parse(time.RFC3339, from)
	if err != nil {
		return start, start, fmt.Errorf("from %q is not a time: use RFC 3339, for example 2026-12-05T00:00:00Z", from)
	}
	end, err := time.Parse(time.RFC3339, to)
	if err != nil {
		return start, end, fmt.Errorf("to %q is not a time: use RFC 3339, for example 2026-12-06T00:00:00Z", to)
	}
	if !end.After(start) {
		return start, end, fmt.Errorf("to must be after from")
	}
	return start, end, nil
}
