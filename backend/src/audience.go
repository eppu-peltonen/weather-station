package main

import "github.com/gin-gonic/gin"

// audience is who a public route answers: a visitor sees no private measure, a member sees all.
type audience int

const (
	visitor audience = iota
	member
)

const audienceKey = "audience"

// audienceOf is the audience IdentifyAudience recorded; a request it did not see is a visitor.
func audienceOf(c *gin.Context) audience {
	a, _ := c.Get(audienceKey)
	if a, ok := a.(audience); ok {
		return a
	}
	return visitor
}

// sees says whether the audience may read the named measure. An unknown name is never seen.
func (a audience) sees(name string) bool {
	for _, m := range metaMeasures {
		if m.name == name {
			return a == member || !m.private
		}
	}
	return false
}

// dropUnseen deletes the measures the audience may not read from a map keyed by measure name.
func dropUnseen[V any](byMeasure map[string]V, a audience) {
	for name := range byMeasure {
		if !a.sees(name) {
			delete(byMeasure, name)
		}
	}
}
