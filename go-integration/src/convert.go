package main

import (
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgtype"
)

func float64ToPgNumeric(f *float64) pgtype.Numeric {
	if f == nil {
		return pgtype.Numeric{Valid: false}
	}

	var num pgtype.Numeric
	err := num.Scan(fmt.Sprintf("%.15g", *f))
	if err != nil {
		return pgtype.Numeric{Valid: false}
	}
	return num
}

func fahrenheitToCelsius(f *float64) *float64 {
	if f == nil {
		return nil
	}
	c := (*f - 32) * 5.0 / 9.0
	return &c
}

func inchesToMm(in *float64) *float64 {
	if in == nil {
		return nil
	}
	mm := *in * 25.4
	return &mm
}

func mphToKph(mph *float64) *float64 {
	if mph == nil {
		return nil
	}
	kph := *mph * 1.60934
	return &kph
}

func inHgtoHpa(inHg *float64) *float64 {
	if inHg == nil {
		return nil
	}
	hpa := *inHg * 33.8639
	return &hpa
}

func int64ToPgInt8(i *int64) pgtype.Int8 {
	if i == nil {
		return pgtype.Int8{Valid: false}
	}
	return pgtype.Int8{Int64: *i, Valid: true}
}

func int8ToPgInt4(i *int8) pgtype.Int4 {
	if i == nil {
		return pgtype.Int4{Valid: false}
	}
	return pgtype.Int4{Int32: int32(*i), Valid: true}
}

func float64ToPgInt4(f *float64) pgtype.Int4 {
	if f == nil {
		return pgtype.Int4{Valid: false}
	}
	return pgtype.Int4{Int32: int32(*f), Valid: true}
}

func stringPtrToPgTimestamp(s *string) pgtype.Timestamp {
	if s == nil || *s == "" {
		return pgtype.Timestamp{Valid: false}
	}

	t, err := time.Parse(time.RFC3339, *s)
	if err != nil {
		return pgtype.Timestamp{Valid: false}
	}

	return pgtype.Timestamp{Time: t, Valid: true}
}

func stringToPgTimestamp(s string) pgtype.Timestamp {
	if s == "" {
		return pgtype.Timestamp{Valid: false}
	}

	t, err := time.Parse(time.RFC3339, s)
	if err != nil {
		return pgtype.Timestamp{Valid: false}
	}

	return pgtype.Timestamp{Time: t, Valid: true}
}

func stringPtrToPgText(s *string) pgtype.Text {
	if s == nil || *s == "" {
		return pgtype.Text{Valid: false}
	}
	return pgtype.Text{String: *s, Valid: true}
}