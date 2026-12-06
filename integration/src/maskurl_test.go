package main

import "testing"

func TestMaskAPIKeys(t *testing.T) {
	got := maskAPIKeys("https://api.example.com/v1/AA:BB?apiKey=secret1&applicationKey=secret2&limit=288&endDate=1")
	want := "https://api.example.com/v1/AA:BB?apiKey=***&applicationKey=***&limit=288&endDate=1"
	if got != want {
		t.Errorf("got %q, want %q", got, want)
	}
}

func TestMaskAPIKeysLeavesOtherAddressesAlone(t *testing.T) {
	in := "https://api.example.com/v1/AA:BB?limit=288"
	if got := maskAPIKeys(in); got != in {
		t.Errorf("got %q, want %q", got, in)
	}
}
