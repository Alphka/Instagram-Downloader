package api

import (
	"net/http"
	"net/http/httptest"
	"net/url"
	"testing"
)

func TestNewClientSendsRequestsThroughTheProxy(t *testing.T) {
	var proxied bool

	proxy := httptest.NewServer(http.HandlerFunc(func(writer http.ResponseWriter, request *http.Request) {
		proxied = true
		writer.WriteHeader(http.StatusNoContent)
	}))
	defer proxy.Close()

	proxyURL, err := url.Parse(proxy.URL)
	if err != nil {
		t.Fatalf("parsing the proxy URL: %v", err)
	}

	client := NewClient(nil, false, proxyURL)

	// A plain HTTP request to an unresolvable host only succeeds if it goes
	// through the proxy, which answers every request.
	response, err := client.httpClient.Get("http://instagram.invalid/")
	if err != nil {
		t.Fatalf("request through the proxy: %v", err)
	}
	response.Body.Close()

	if !proxied {
		t.Fatal("expected the request to reach the proxy")
	}
}

func TestNewClientWithoutProxyKeepsTheDefaultTransport(t *testing.T) {
	client := NewClient(nil, false, nil)

	if client.httpClient.Transport != nil {
		t.Fatal("expected the default transport, which honors the proxy environment variables")
	}
}
