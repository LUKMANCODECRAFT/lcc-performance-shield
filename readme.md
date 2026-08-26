# 🛰️ LCC Performance Shield (v2.0)

A high-performance, asynchronous network telemetry dashboard built for internal infrastructure monitoring at **Lukman CodeCraft (LCC)**. This system acts as a real-time programmatic diagnostic engine, polling target API endpoints, computing rolling latency distributions, calculating jitter & min/max bounds, rendering SVG latency sparklines, tracking uptime integrity, and streaming color-coded system event sequences to a web console.

Live Production URL: https://lukmancodecraft.github.io/lcc-performance-shield/

---

## ⚡ Technical Architecture & Diagnostic Engine

The system architecture is structured defensively to isolate tracking execution from core thread operations, utilizing four distinct programmatic modules:

* **Module 1: Programmatic Latency Probing Engine** Leverages asynchronous network requests (`Fetch API`) wrapped inside automated execution loops (`setInterval`) to benchmark remote edge servers. Implements an explicit cryptographic cache-busting pipeline (`?cb=${Date.now()}`) to bypass local web caching mechanisms and enforce true hardware round-trip evaluations. Supports custom target URL endpoints and single-probe manual verification.

* **Module 2: Real-Time Analytics Core** Dynamically records system results using strict conditional bounds. Keeps memory leaks under control by maintaining a rolling historical data array capped at the last 20 requests (`.shift()`), calculating rolling averages, min/max bounds, fault counters, and network jitter (variance between consecutive pings).

* **Module 3: SVG Latency Sparkline Renderer** Dynamically maps rolling historical round-trip times onto a scaled SVG path and data-point coordinates, providing visual feedback on latency stability over time.

* **Module 4: Managed State Interface Controller** Monitors and updates system state switches. Dynamically toggles interface controls during tracking states to prevent parallel multi-threading collision bugs, provides audio bleep synthesis via Web Audio API, and enables JSON log exports.

---

## 🎨 System Performance Threshold Classifications

The engine automatically analyzes precise round-trip times ($t_{\text{end}} - t_{\text{start}}$) down to the millisecond and sorts them into three telemetry performance tiers:

| Tier State | Latency Range | System Status Designation |
| :--- | :--- | :--- |
| `🟢 STABLE` | $\le$ 200ms | Optimal operation tier. Edge delivery infrastructure behaving normally. |
| `🟡 WARNING` | 201ms - 500ms | Latency warning. Detectable lag; conversion parameters are at risk. |
| `🔴 DEGRADED` | > 500ms / Failed | Degraded performance / Critical fault. Server failure or CORS rejection. |

---

## 🛠️ Engineering Stack & Features

* **Runtime Layer:** Asynchronous Vanilla JavaScript (ES6+ Engine Core)
* **Performance API:** High-resolution hardware time tracking (`performance.now()`)
* **Audio Alerts:** Web Audio API oscillator synthesis
* **Visualization:** Scalable Vector Graphics (SVG) dynamic path generation
* **Data Export:** Telemetry audit log exporter (JSON format)
* **Styling Framework:** Modular CSS3 Architecture utilizing decoupled dark-mode global design system variables
* **Deployment System:** Cloud Native via GitHub Pages

---
© 2026 Lukman CodeCraft (LCC). All rights reserved. Confidential Internal Tool.