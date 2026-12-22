# Ripple

A simple, private period tracker: a Svelte 5 and TypeScript web app, sent by a small Go server. An iPhone app in Expo starts in `mobile/` (ADR 4). Data stays on the user's device.

## Commands

- Dev shell: `nix develop`. Run Go, Node and npm only inside it: caches stay in `.cache/`, out of the home folder.
- Run: `just serve`. Live reload: `just dev`.
- iPhone app: `just mobile`, then open it in Expo Go. Check it with `just test-mobile`.
- Test: `just test` (Go, types, unit, browser and iPhone app checks, all at once)
- Format: `nix fmt`
- Check: `nix flake check`. CI runs this, the build, the tests and the UI audit on push and PR
- UI work: run `just audit`; bugs that are universal go into uicheck's `CATALOG.md` with a check.

## Conventions

- Use the words in `GLOSSARY.md`. Look and copy rules are in `docs/design/DESIGN.md`.
- Dates are `Day` numbers (`web/src/lib/day.ts`). Do not pass `Date` around.
- Rules about cycles and periods go in `web/src/lib/` as plain functions with a test. Screens only show them. Both apps use these files, so keep them free of Svelte and the browser.
- Raw colours go in `web/src/tokens.css` only. Each needs a light and a dark value. `mobile/src/theme.ts` holds the same values, and a test compares them.
- The server never gets health data. Do not add an API without a new ADR.

## Gotchas

- The content policy blocks inline styles and scripts. Use `style:` directives and classes, not `style="..."`.
- `go build` puts `web/dist` in the binary. Use `just build` so it is fresh.
- A change to `web/package-lock.json` needs a new `npmDepsHash` in `flake.nix`. Check with `nix build`.
- Nix ignores files git does not know. Run `git add -N` on a new file first.
- Emulated Chromium drops the first tap after a drag on a `touch-action: none` area. The browser tests allow for it.
- In `mobile/`, write gesture settings inside the hook call. The animation plugin does not build a spread (`...shared`).
- There is no iPhone simulator on Linux. Try gestures on a real phone.

## Rules

- Before you finish a change, run `nix fmt` and `nix flake check`.
- Commit only when asked.
- Use Conventional Commits: `type(scope): summary`.
- After a change, update the docs it touches. Leave other sections alone.

## Writing

For docs, comments, commit messages and replies:

- Use ASD-STE100 Simplified Technical English (the `simple-english` skill).
- Use Orwell's rules: cut every word you can, use the short plain word, use the active voice, no jargon or stock phrases when an everyday word works.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on awalvie/ripple (`gh` CLI). See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
