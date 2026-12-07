package main

import "regexp"

var secretQueryParam = regexp.MustCompile(`((?:apiKey|applicationKey)=)[^&\s]*`)

// macAddress matches a station MAC address in any letter case, with its parts separated by
// ':' or by its URL encoding '%3A'.
var macAddress = regexp.MustCompile(`(?i)\b[0-9a-f]{2}(?:(?::|%3A)[0-9a-f]{2}){5}\b`)

// maskAPIKeys returns the address with the values of the apiKey and
// applicationKey query parameters replaced by ***, so it is safe to log.
func maskAPIKeys(address string) string {
	return secretQueryParam.ReplaceAllString(address, "${1}***")
}

// maskSecrets returns the text with the API key values and any station MAC address replaced
// by ***, so it is safe to log.
func maskSecrets(text string) string {
	return macAddress.ReplaceAllString(maskAPIKeys(text), "***")
}
