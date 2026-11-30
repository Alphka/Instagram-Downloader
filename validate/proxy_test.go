package validate

import (
	"strings"
	"testing"
)

func TestParseProxyAcceptsSupportedSchemes(t *testing.T) {
	for _, raw := range []string{
		"http://127.0.0.1:8080",
		"https://proxy.example.com:443",
		"socks5://127.0.0.1:1080",
		"socks5h://user:password@proxy.example.com:1080",
		"  http://proxy.example.com:3128  ",
	} {
		if _, err := ParseProxy(raw); err != nil {
			t.Errorf("ParseProxy(%q): unexpected error: %v", raw, err)
		}
	}
}

func TestParseProxyRejectsInvalidValues(t *testing.T) {
	for _, raw := range []string{
		"",
		"   ",
		"127.0.0.1:8080",
		"ftp://proxy.example.com:21",
		"http://",
		"http://:8080",
		"://nothing",
	} {
		if _, err := ParseProxy(raw); err == nil {
			t.Errorf("ParseProxy(%q): expected an error", raw)
		}
	}
}

func TestParseProxyErrorsDoNotLeakCredentials(t *testing.T) {
	_, err := ParseProxy("ftp://user:secret-password@proxy.example.com:21")
	if err == nil {
		t.Fatal("expected an error")
	}

	if strings.Contains(err.Error(), "secret-password") {
		t.Fatalf("error leaks the password: %v", err)
	}
}
