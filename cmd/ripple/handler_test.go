package main

import (
	"compress/gzip"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func serve(t *testing.T, method, path string, header map[string]string) *http.Response {
	t.Helper()
	h, err := handler(fstest.MapFS{
		"index.html":      {Data: []byte("<h1>Ripple</h1>")},
		".gitkeep":        {},
		"assets/app-1.js": {Data: []byte("let a")},
	})
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequest(method, path, nil)
	for k, v := range header {
		r.Header.Set(k, v)
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, r)
	return w.Result()
}

func TestServe(t *testing.T) {
	for _, tt := range []struct {
		method, path string
		status       int
		cache        string
	}{
		{"GET", "/", 200, "no-cache"},
		{"HEAD", "/", 200, "no-cache"},
		{"GET", "/assets/app-1.js", 200, "immutable"},
		{"GET", "/.gitkeep", 404, ""},
		{"GET", "/../go.mod", 404, ""},
		{"POST", "/", 405, ""},
	} {
		res := serve(t, tt.method, tt.path, nil)
		if res.StatusCode != tt.status || !strings.Contains(res.Header.Get("Cache-Control"), tt.cache) {
			t.Errorf("%s %s: got %d, Cache-Control %q", tt.method, tt.path, res.StatusCode, res.Header.Get("Cache-Control"))
		}
		if !strings.Contains(res.Header.Get("Content-Security-Policy"), "connect-src 'self'") {
			t.Errorf("%s %s: no content policy", tt.method, tt.path)
		}
	}
}

func TestNotModified(t *testing.T) {
	etag := serve(t, "GET", "/", nil).Header.Get("ETag")
	if res := serve(t, "GET", "/", map[string]string{"If-None-Match": etag}); res.StatusCode != 304 {
		t.Errorf("got %d, want 304", res.StatusCode)
	}
}

func TestGzip(t *testing.T) {
	res := serve(t, "GET", "/", map[string]string{"Accept-Encoding": "gzip"})
	z, err := gzip.NewReader(res.Body)
	if err != nil {
		t.Fatal(err)
	}
	if body, _ := io.ReadAll(z); string(body) != "<h1>Ripple</h1>" {
		t.Errorf("got %q", body)
	}
}

func TestNotBuilt(t *testing.T) {
	if _, err := handler(fstest.MapFS{".gitkeep": {}}); err == nil {
		t.Error("want an error when the web app is missing")
	}
}
