# 1. Data stays on the device

2026-12-21. Decided by the lead.

The brief says v1 has no server data, no account and no backup. The owner asked for Go and TypeScript.

- The app is TypeScript (Svelte 5). It keeps one JSON document in `localStorage`.
- The Go server sends the built files. It has no API, no database and no request log. Its content policy lets the page talk to that server only.
- `localStorage` and IndexedDB are cleared under the same rules (see `docs/research/stack-and-prediction.md`, section 3), and `localStorage` is simpler. The app asks the browser for persistent storage.

**Cost:** if the user clears site data or loses the phone, the data is gone. "Export my data" and "Restore from a file" are the only copy. Safari deletes data after 7 days without use unless the app is on the Home Screen. The Home Screen app does not share data with Safari, so Ripple tells iPhone users to install it first, or to export and restore.

Partner sharing and backup come later. They need an API in the Go server and a new decision.
