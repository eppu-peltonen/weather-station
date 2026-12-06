package main

import "regexp"

var secretQueryParam = regexp.MustCompile(`((?:apiKey|applicationKey)=)[^&\s]*`)

// maskAPIKeys returns the address with the values of the apiKey and
// applicationKey query parameters replaced by ***, so it is safe to log.
func maskAPIKeys(address string) string {
	return secretQueryParam.ReplaceAllString(address, "${1}***")
}
