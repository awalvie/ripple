# uicheck: shared UI checks, from the folder next to this one. CI sets UICHECK to a version on GitHub.
uicheck := env("UICHECK", "path:" + justfile_directory() + "/../uicheck")

[private]
default:
    @just --list --unsorted

# Install the web packages if they are missing or older than the lock file.
[private]
web-deps:
    [ web/node_modules/.package-lock.json -nt web/package-lock.json ] || (cd web && npm ci --no-audit --no-fund)

# Build bin/ripple, web app included
build: web-deps
    cd web && npm run build
    go build -o bin/ripple ./cmd/ripple

# Run the app
serve addr="127.0.0.1:8080": build
    ./bin/ripple -addr {{addr}}

# Run the web app with live reload
dev: web-deps
    cd web && npm run dev

# Run the Go tests, the type check, the unit tests and the browser test at the same time
[parallel]
test: test-go test-types test-unit test-browser

[private]
test-go:
    go vet ./cmd/... ./web
    go test ./cmd/...

[private]
test-types: web-deps
    cd web && npm run check

[private]
test-unit: web-deps
    cd web && npm test

[private]
test-browser: build
    cd web && node tests/browser.mjs

# Draw the PNG icons again after a change to web/public/icon.svg
icons: web-deps
    cd web && node scripts/icons.mjs

# Check the UI: static checks, then browser checks if uicheck.json has a server and urls
audit:
    #!/usr/bin/env bash
    set -euo pipefail
    rc=0
    nix run {{uicheck}}#static -- . || rc=1
    if [ -f uicheck.json ] && grep -q '"server"' uicheck.json; then
        nix run {{uicheck}}#audit -- uicheck.json || rc=1
    fi
    exit $rc
