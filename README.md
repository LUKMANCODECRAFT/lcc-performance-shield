# LCC Performance Shield

A browser-based endpoint monitor built with vanilla JavaScript. It polls preset or custom HTTP endpoints, measures request latency, keeps a rolling history, and displays live status and latency charts.

**Live demo:** https://lukmancodecraft.github.io/lcc-performance-shield/

## Features

- Preset targets and a custom endpoint option
- Repeated Fetch API requests with cache-busting
- Rolling latency averages and a bounded recent-results history
- Live SVG charts and status messages
- Optional audio alerts

## Run locally

Clone the repository and open `index.html` in a modern browser, or serve the folder with a local static server:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Notes

Custom targets must allow cross-origin browser requests (CORS), or the browser will block the request before the app can measure it. Results are browser-side request timings; this is a lightweight diagnostic tool, not an uptime guarantee or a substitute for server-side monitoring.

## Stack

HTML, CSS, vanilla JavaScript, Fetch API, Performance API, SVG, and Web Audio API.
