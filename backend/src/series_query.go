package main

import (
	"context"
	"database/sql"
	"strings"

	"saa-asema/api/helsinki"
)

// dbQuerier is the part of *sql.DB the series query needs.
type dbQuerier interface {
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
}

// seriesRange bounds the indexed text date column; the text form sorts like the time does.
func seriesRange(req seriesRequest) (string, string) {
	return helsinki.DateText(req.From), helsinki.DateText(req.To)
}

// seriesSelects lists the SQL expressions for one field. Raw: the value. Bucketed: min, mean,
// max, except wind direction, which has the mean of sin and cos instead (a vector mean).
// Column names come from metaMeasures, so they are safe to put into SQL.
func seriesSelects(name, column string, bucket seriesBucket) []string {
	switch {
	case bucket == bucketRaw:
		return []string{column}
	case name == "wind_dir":
		rad := "(" + column + " * 0.017453292519943295)"
		return []string{"AVG(sin" + rad + ")", "AVG(cos" + rad + ")"}
	}
	return []string{"MIN(" + column + ")", "AVG(" + column + ")", "MAX(" + column + ")"}
}

func seriesSQL(req seriesRequest) (string, int) {
	exprs := []string{"date_utc"}
	tail := " ORDER BY date_utc"
	if req.Bucket == bucketHour {
		exprs = []string{"(date_utc / 3600000) * 3600000 AS bucket_start"}
		tail = " GROUP BY bucket_start ORDER BY bucket_start"
	}
	for _, name := range req.Fields {
		col, _ := seriesColumn(name)
		exprs = append(exprs, seriesSelects(name, col, req.Bucket)...)
	}
	return "SELECT " + strings.Join(exprs, ", ") + " FROM weather WHERE date >= ? AND date < ?" + tail, len(exprs)
}

func getSeries(ctx context.Context, db dbQuerier, req seriesRequest) (*SeriesDto, error) {
	query, width := seriesSQL(req)
	from, to := seriesRange(req)
	rows, err := db.QueryContext(ctx, query, from, to)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	dto := &SeriesDto{T: []int64{}, Fields: map[string]seriesField{}}
	for _, name := range req.Fields {
		dto.Fields[name] = seriesField{}
	}
	for rows.Next() {
		vals := make([]*float64, width-1)
		var t int64
		dest := []any{&t}
		for i := range vals {
			dest = append(dest, &vals[i])
		}
		if err := rows.Scan(dest...); err != nil {
			return nil, err
		}
		dto.T = append(dto.T, t)
		appendSeriesRow(dto, req, vals)
	}
	return dto, rows.Err()
}

// appendSeriesRow spreads one result row over the field arrays, in the order seriesSelects wrote them.
func appendSeriesRow(dto *SeriesDto, req seriesRequest, vals []*float64) {
	i := 0
	for _, name := range req.Fields {
		f := dto.Fields[name]
		switch {
		case req.Bucket == bucketRaw:
			f.Values = append(f.Values, toDisplayUnit(name, vals[i]))
			i++
		case name == "wind_dir":
			f.Mean = append(f.Mean, vectorMeanDegrees(vals[i], vals[i+1]))
			i += 2
		default:
			f.Min = append(f.Min, toDisplayUnit(name, vals[i]))
			f.Mean = append(f.Mean, toDisplayUnit(name, vals[i+1]))
			f.Max = append(f.Max, toDisplayUnit(name, vals[i+2]))
			i += 3
		}
		dto.Fields[name] = f
	}
}
