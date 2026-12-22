# Ripple

A simple, private period tracker. No account, no ads, no tracking.

Log a period by dragging across days. Ripple predicts the next period, the ovulation window and the luteal phase, and puts two reminders in your calendar. Your data stays in the browser on your device: the server only sends the app's files.

Predictions are estimates. Ripple is not a contraceptive.

## Run

```
nix develop -c just serve                # http://127.0.0.1:8080
nix develop -c just serve 0.0.0.0:8080   # also from other devices on your network
```

To install Ripple on a phone and use it offline, serve it over https. Browsers block offline apps on plain http, except on localhost.

## iPhone app (a trial)

`mobile/` holds the start of an iPhone app, made with Expo. It has Home and the calendar, with invented periods. It saves nothing yet.

1. Install Expo Go from the App Store.
2. Run `nix develop -c just mobile` and scan the code with the camera. If the phone is not on the same Wi-Fi, give an address that it can reach: `just mobile 100.64.0.1`.

## Develop

```
nix develop      # dev shell: Go, Node, just, Chromium
just dev         # live reload
just test        # Go, types, unit and browser tests, and the iPhone app's checks
just audit       # UI checks (uicheck)
nix fmt          # format Nix files
nix flake check  # run checks
```

## Where things go

| Path | What it is |
| --- | --- |
| `web/src/lib/` | Dates, prediction, reminders and saved data, with tests |
| `web/src/screens/`, `web/src/components/` | The screens and their parts (Svelte) |
| `web/src/tokens.css` | Every colour, size and shadow |
| `web/tests/` | Browser tests, and the screen walk for `just audit` |
| `mobile/` | The iPhone app (Expo). It uses the rules in `web/src/lib/` |
| `cmd/ripple/` | The Go server |
| `docs/design/DESIGN.md` | How it looks, and what differs from the canvas |
| `docs/adr/` | Decisions |
| `GLOSSARY.md` | Words we use |

## Licence

Not chosen yet.
