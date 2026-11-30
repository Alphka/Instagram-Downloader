package validate

import (
	"errors"
	"fmt"
	"net/url"
	"strings"
)

// ParseProxy validates a proxy URL given by the user. Errors never echo the
// value, because it may carry a username and a password.
func ParseProxy(raw string) (*url.URL, error) {
	raw = strings.TrimSpace(raw)

	if raw == "" {
		return nil, errors.New("invalid proxy: cannot be empty")
	}

	parsed, err := url.Parse(raw)
	if err != nil {
		return nil, errors.New("invalid proxy: not a valid URL (expected scheme://[user:password@]host:port)")
	}

	switch parsed.Scheme {
	case "http", "https", "socks5", "socks5h":
	default:
		return nil, fmt.Errorf("invalid proxy: unsupported scheme %q (use http, https, socks5 or socks5h)", parsed.Scheme)
	}

	if parsed.Hostname() == "" {
		return nil, errors.New("invalid proxy: missing host (expected scheme://[user:password@]host:port)")
	}

	return parsed, nil
}
