// ========================================================
// GLOBAL STATE CORE
// ========================================================
let monitorIntervalId = null;
let historicalLatencies = [];
let totalRequestsSent = 0;
let successfulRequests = 0;
let faultCount = 0;
let logHistory = [];
let activeMode = "preset"; // "preset" | "custom"

// ========================================================
// DOM ELEMENT HOOKS
// ========================================================
const startButton = document.getElementById("start-btn");
const stopButton = document.getElementById("stop-btn");
const singlePingBtn = document.getElementById("single-ping-btn");

const modePresetBtn = document.getElementById("mode-preset-btn");
const modeCustomBtn = document.getElementById("mode-custom-btn");
const presetGroup = document.getElementById("preset-group");
const customGroup = document.getElementById("custom-group");
const endpointSelector = document.getElementById("endpoint-selector");
const customUrlInput = document.getElementById("custom-url-input");

const intervalSelect = document.getElementById("interval-select");
const audioAlertChk = document.getElementById("audio-alert-chk");

const avgLatencyDisplay = document.getElementById("avg-latency");
const uptimePctDisplay = document.getElementById("uptime-pct");
const totalRequestsDisplay = document.getElementById("total-requests");
const minMaxLatencyDisplay = document.getElementById("min-max-latency");
const jitterMetricDisplay = document.getElementById("jitter-metric");
const faultCountDisplay = document.getElementById("fault-count");

const terminalStream = document.getElementById("terminal-stream");
const clearConsoleBtn = document.getElementById("clear-console-btn");
const exportLogBtn = document.getElementById("export-log-btn");

const sparklineSvg = document.getElementById("sparkline-svg");
const sparklinePath = document.getElementById("sparkline-path");
const sparklinePoints = document.getElementById("sparkline-points");

// ========================================================
// HELPER: WEB AUDIO SYNTHESIZER FOR LATENCY ALERTS
// ========================================================
function playAlertTone(type = "warning") {
    if (!audioAlertChk.checked) return;
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type === "degraded" ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(type === "degraded" ? 300 : 600, ctx.currentTime);
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
        console.warn("Audio Context playback prevented:", e);
    }
}

// ========================================================
// HELPER: TERMINAL STREAM RECORDER & LOGGER
// ========================================================
function logToTerminal(message, statusClass = "system-line") {
    const timestamp = new Date().toLocaleTimeString();
    const logObj = { timestamp, message, statusClass };
    logHistory.push(logObj);

    const logLine = document.createElement("div");
    logLine.className = statusClass;
    logLine.textContent = `[${timestamp}] ${message}`;

    terminalStream.appendChild(logLine);
    terminalStream.scrollTop = terminalStream.scrollHeight;
}

// ========================================================
// HELPER: TARGET URL RESOLVER
// ========================================================
function getTargetUrl() {
    if (activeMode === "preset") {
        return endpointSelector.value;
    } else {
        let url = customUrlInput.value.trim();
        if (!url) return null;
        if (!/^https?:\/\//i.test(url)) {
            url = "https://" + url;
        }
        return url;
    }
}

// ========================================================
// MODULE 1: PROGRAMMATIC LATENCY PROBING ENGINE
// ========================================================
async function pingTargetNetwork() {
    const targetUrl = getTargetUrl();
    if (!targetUrl) {
        logToTerminal("ERROR // INVALID TARGET: Please enter a valid URL endpoint.", "degraded-line");
        return;
    }

    totalRequestsSent++;
    totalRequestsDisplay.textContent = totalRequestsSent;

    const startTime = performance.now();

    try {
        const separator = targetUrl.includes("?") ? "&" : "?";
        const cacheBuster = `${separator}cb=${Date.now()}`;
        const response = await fetch(targetUrl + cacheBuster, { method: "GET", mode: "cors" });
        const endTime = performance.now();
        const latency = Math.round(endTime - startTime);

        if (response.ok) {
            successfulRequests++;
            historicalLatencies.push(latency);
            if (historicalLatencies.length > 20) {
                historicalLatencies.shift();
            }

            let classificationClass = "stable-line";
            let statusTag = "STABLE";

            if (latency > 500) {
                classificationClass = "degraded-line";
                statusTag = "DEGRADED PERFORMANCE";
                playAlertTone("degraded");
            } else if (latency > 200) {
                classificationClass = "warning-line";
                statusTag = "LATENCY WARNING";
                playAlertTone("warning");
            }

            let hostname = "Target Host";
            try { hostname = new URL(targetUrl).hostname; } catch (e) {}

            logToTerminal(`PING SUCCESS // ${statusTag}: ${latency}ms response from [${hostname}]`, classificationClass);
        } else {
            faultCount++;
            playAlertTone("degraded");
            logToTerminal(`NETWORK ALARM // SERVER ERROR: Returned status ${response.status}`, "degraded-line");
        }

    } catch (error) {
        faultCount++;
        playAlertTone("degraded");
        logToTerminal(`CRITICAL SHIELD FAULT // REQUEST FAILED: Unreachable target or CORS rejection.`, "degraded-line");
        console.error(error);
    }

    calculateAnalyticsMetrics();
    renderSparklineChart();
}

// ========================================================
// MODULE 2: REAL-TIME ANALYTICS CALCULATOR
// ========================================================
function calculateAnalyticsMetrics() {
    // 1. Average Latency
    if (historicalLatencies.length > 0) {
        const totalSum = historicalLatencies.reduce((acc, val) => acc + val, 0);
        const average = Math.round(totalSum / historicalLatencies.length);
        avgLatencyDisplay.textContent = `${average}ms`;

        if (average > 500) avgLatencyDisplay.style.color = "var(--status-degraded)";
        else if (average > 200) avgLatencyDisplay.style.color = "var(--status-warning)";
        else avgLatencyDisplay.style.color = "var(--status-stable)";

        // 2. Min / Max Latency
        const minLat = Math.min(...historicalLatencies);
        const maxLat = Math.max(...historicalLatencies);
        minMaxLatencyDisplay.textContent = `${minLat} / ${maxLat} ms`;

        // 3. Jitter (mean difference between consecutive pings)
        if (historicalLatencies.length > 1) {
            let diffSum = 0;
            for (let i = 1; i < historicalLatencies.length; i++) {
                diffSum += Math.abs(historicalLatencies[i] - historicalLatencies[i - 1]);
            }
            const jitter = Math.round(diffSum / (historicalLatencies.length - 1));
            jitterMetricDisplay.textContent = `${jitter}ms`;
        } else {
            jitterMetricDisplay.textContent = "0ms";
        }
    }

    // 4. Uptime percentage
    const uptimePct = totalRequestsSent > 0 ? Math.round((successfulRequests / totalRequestsSent) * 100) : 100;
    uptimePctDisplay.textContent = `${uptimePct}%`;

    if (uptimePct < 90) uptimePctDisplay.style.color = "var(--status-degraded)";
    else if (uptimePct < 98) uptimePctDisplay.style.color = "var(--status-warning)";
    else uptimePctDisplay.style.color = "var(--status-stable)";

    // 5. Fault Count
    faultCountDisplay.textContent = faultCount;
    faultCountDisplay.style.color = faultCount > 0 ? "var(--status-degraded)" : "#fff";
}

// ========================================================
// MODULE 3: SVG REAL-TIME SPARKLINE RENDERER
// ========================================================
function renderSparklineChart() {
    if (historicalLatencies.length === 0) {
        sparklinePath.setAttribute("d", "");
        sparklinePoints.innerHTML = "";
        return;
    }

    const width = 500;
    const height = 120;
    const padding = 15;

    const maxVal = Math.max(...historicalLatencies, 300);
    const minVal = 0;

    const stepX = historicalLatencies.length > 1 
        ? (width - padding * 2) / (historicalLatencies.length - 1)
        : 0;

    let pathD = "";
    sparklinePoints.innerHTML = "";

    historicalLatencies.forEach((val, idx) => {
        const x = historicalLatencies.length === 1 
            ? width / 2 
            : padding + idx * stepX;
        const normalizedY = (val - minVal) / (maxVal - minVal);
        const y = (height - padding) - normalizedY * (height - padding * 2);

        if (idx === 0) {
            pathD += `M ${x} ${y}`;
        } else {
            pathD += ` L ${x} ${y}`;
        }

        // Add SVG point circle
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", x);
        circle.setAttribute("cy", y);
        circle.setAttribute("r", "4");

        let color = "var(--status-stable)";
        if (val > 500) color = "var(--status-degraded)";
        else if (val > 200) color = "var(--status-warning)";

        circle.setAttribute("fill", color);
        sparklinePoints.appendChild(circle);
    });

    sparklinePath.setAttribute("d", pathD);
}

// ========================================================
// MODULE 4: INTERFACE CONTROLLER EVENT SEQUENCER
// ========================================================

// Target Mode Switches
modePresetBtn.addEventListener("click", function () {
    activeMode = "preset";
    modePresetBtn.classList.add("active");
    modeCustomBtn.classList.remove("active");
    presetGroup.classList.remove("hidden");
    customGroup.classList.add("hidden");
});

modeCustomBtn.addEventListener("click", function () {
    activeMode = "custom";
    modeCustomBtn.classList.add("active");
    modePresetBtn.classList.remove("active");
    customGroup.classList.remove("hidden");
    presetGroup.classList.add("hidden");
});

// Single Probe Button
singlePingBtn.addEventListener("click", function () {
    logToTerminal("MANUAL PROBE // Executing single-point target verification...", "system-line");
    pingTargetNetwork();
});

// Start/Stop Tracking Buttons
startButton.addEventListener("click", function () {
    const targetUrl = getTargetUrl();
    if (!targetUrl) {
        logToTerminal("ERROR // Cannot initiate tracking without a valid URL endpoint.", "degraded-line");
        return;
    }

    const intervalMs = parseInt(intervalSelect.value, 10) || 3000;
    logToTerminal(`SHIELD ACTIVE // Background polling started at ${intervalMs}ms intervals for [${targetUrl}]`, "stable-line");

    startButton.disabled = true;
    stopButton.disabled = false;
    singlePingBtn.disabled = true;
    endpointSelector.disabled = true;
    customUrlInput.disabled = true;
    intervalSelect.disabled = true;

    pingTargetNetwork();
    monitorIntervalId = setInterval(pingTargetNetwork, intervalMs);
});

stopButton.addEventListener("click", function () {
    logToTerminal("SHIELD SUSPENDED // Halting real-time data tracking pipelines.", "warning-line");

    clearInterval(monitorIntervalId);
    monitorIntervalId = null;

    startButton.disabled = false;
    stopButton.disabled = true;
    singlePingBtn.disabled = false;
    endpointSelector.disabled = false;
    customUrlInput.disabled = false;
    intervalSelect.disabled = false;
});

// Terminal Action Toolbar
clearConsoleBtn.addEventListener("click", function () {
    terminalStream.innerHTML = `<div class="system-line">[SYSTEM] Console buffer cleared. Awaiting new events...</div>`;
    logHistory = [];
});

exportLogBtn.addEventListener("click", function () {
    if (logHistory.length === 0) {
        alert("No telemetry log records to export.");
        return;
    }

    const exportData = {
        app: "LCC Performance Shield v2.0",
        exportTimestamp: new Date().toISOString(),
        totalRequestsSent,
        successfulRequests,
        faultCount,
        historicalLatencies,
        logs: logHistory
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `lcc_shield_telemetry_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    logToTerminal("TELEMETRY EXPORT // Audit log exported successfully as JSON file.", "system-line");
});