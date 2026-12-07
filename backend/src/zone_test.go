package main

import (
	"testing"

	"saa-asema/api/localday"
)

// testZone loads a station time zone.
func testZone(t *testing.T, name string) localday.Zone {
	t.Helper()
	zone, err := localday.Load(name)
	if err != nil {
		t.Fatal(err)
	}
	return zone
}

// helsinkiZone is the default zone, for the tests that don't care which one they run in.
func helsinkiZone(t *testing.T) localday.Zone { return testZone(t, defaultTimeZone) }
