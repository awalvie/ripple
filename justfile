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

# Run the Go tests, the web app's tests and the iPhone app's checks at the same time
[parallel]
test: test-go test-types test-unit test-browser test-mobile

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

# Keep Expo's state in the project, not in $HOME.
export __UNSAFE_EXPO_HOME_DIRECTORY := justfile_directory() + "/.cache/expo"
export EXPO_NO_TELEMETRY := "1"

[private]
mobile-deps:
    [ mobile/node_modules/.package-lock.json -nt mobile/package-lock.json ] || (cd mobile && npm ci --no-audit --no-fund)

# Run the iPhone app for Expo Go. Give this computer's address if the phone is not on the same Wi-Fi
mobile host="": mobile-deps
    cd mobile && {{ if host == "" { "" } else { "REACT_NATIVE_PACKAGER_HOSTNAME=" + host } }} npx expo start --go

# Check the iPhone app: types, colours, and a full bundle
test-mobile: mobile-deps
    cd mobile && npm run check
    cd mobile && npm test
    cd mobile && npm run bundle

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
