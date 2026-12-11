/* Motion Lab Component — Telemetry Matrix V2 (Calm Editorial & Sculptural Dot-Matrix Instrument)
 * Unified AR(1) acoustic simulation model driving a 12-row x 18/24/32-column variable-size sculptural SVG dot matrix,
 * clean base-data-vs-warning color separation (>70 dB demo threshold in independent Coral-Crimson), crisp 11px HTML axes,
 * decoupled hover preview, Snapshot Freeze historical inspection, and full keyboard accessibility.
 * Zero external dependencies.
 */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ROWS = 12;
  const VB_W = 468;
  const VB_H = 176;
  const PLOT_X0 = 8;
  const PLOT_X1 = 460;
  const PLOT_W = PLOT_X1 - PLOT_X0;
  const ROW_TOP_Y = 11;
  const ROW_STEP = 14;
  const THRESHOLD_Y = 60;

  const SCENARIOS = {
    quiet: {
      label: "Quiet",
      mean: 35.8,
      min: 29.2,
      max: 47.0,
      phi: 0.48,
      sigma: 2.9,
      driftAmp: 6.4,
      burstChance: 0.14,
      burstAmp: 5.5,
      baseSeed: 104729
    },
    studio: {
      label: "Studio",
      mean: 51.0,
      min: 35.0,
      max: 72.0,
      phi: 0.48,
      sigma: 4.4,
      driftAmp: 9.8,
      burstChance: 0.16,
      burstAmp: 8.5,
      baseSeed: 224737
    },
    live: {
      label: "Live",
      mean: 68.0,
      min: 48.0,
      max: 89.0,
      phi: 0.48,
      sigma: 5.5,
      driftAmp: 11.2,
      burstChance: 0.24,
      burstAmp: 11.5,
      baseSeed: 350377
    }
  };

  const VALID_DENSITIES = [18, 24, 32];
  const VALID_ACCENTS = ["sage", "teal", "cobalt", "slate"];

  const PAUSE_ICON = '<svg viewBox="0 0 10 10" aria-hidden="true"><rect x="1.6" y="1.1" width="2.3" height="7.8" rx="0.8" fill="currentColor"/><rect x="6.1" y="1.1" width="2.3" height="7.8" rx="0.8" fill="currentColor"/></svg>';
  const PLAY_ICON = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 1.2L8.8 5L2.2 8.8Z" fill="currentColor"/></svg>';

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function round1(v) {
    return Math.round(v * 10) / 10;
  }

  function normDensity(val) {
    const n = Math.round(numOr(val, 24));
    return VALID_DENSITIES.indexOf(n) !== -1 ? n : 24;
  }

  function normScenario(val) {
    return SCENARIOS[val] ? val : "studio";
  }

  function normAccent(val) {
    if (VALID_ACCENTS.indexOf(val) !== -1) return val;
    if (val === "brick" || val === "orange" || val === "green") return "sage";
    return "sage";
  }

  function normInterval(val) {
    return clamp(Math.round(numOr(val, 750) / 50) * 50, 250, 2000);
  }

  function normDuration(val) {
    return clamp(Math.round(numOr(val, 225) / 25) * 25, 100, 450);
  }

  function activeRowsForDb(db) {
    return clamp(Math.ceil((db - 30) / 5), 1, ROWS);
  }

  function rowY(row1Based) {
    return ROW_TOP_Y + (ROWS - row1Based) * ROW_STEP;
  }

  function dotRadiusForDensity(count) {
    if (count <= 18) return 4.1;
    if (count <= 24) return 3.45;
    return 2.65;
  }

  function emptyRadiusForDensity(count) {
    if (count <= 18) return 1.3;
    if (count <= 24) return 1.25;
    return 1.15;
  }

  function bandInfo(db) {
    if (db > 70) return { label: "Elevated \u00b7 >70 dB demo", elevated: true };
    if (db >= 44) return { label: "Balanced ambient", elevated: false };
    return { label: "Quiet environment", elevated: false };
  }

  function formatAge(ageSec) {
    if (ageSec < 0.05) return "Latest";
    if (ageSec < 10 && Math.abs(ageSec - Math.round(ageSec)) >= 0.05) {
      return "\u2212" + ageSec.toFixed(1) + "s";
    }
    return "\u2212" + Math.round(ageSec) + "s";
  }

  function formatAxisAge(ageSec) {
    if (ageSec < 0.05) return "Now";
    return "\u2212" + Math.round(ageSec) + "s";
  }

  function createRng(seed) {
    let a = (seed >>> 0) || 1;
    return function nextRand() {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Unified AR(1) mean-reverting acoustic simulation engine driving readout, sculptural dots, and summary stats */
  function createAcousticModel(scenarioKey, count, intervalMs, seedBump) {
    let scenario = normScenario(scenarioKey);
    let interval = normInterval(intervalMs);
    let cfg = SCENARIOS[scenario];
    let rand = createRng(cfg.baseSeed + (seedBump || 0) * 7919);
    let step = 0;
    let current = cfg.mean;
    let burstEnergy = 0;
    let samples = [];

    function noise() {
      return (rand() + rand() + rand() - 1.5) * 1.15;
    }

    function nextDb() {
      step += 1;
      if (rand() < cfg.burstChance) {
        burstEnergy = Math.max(burstEnergy, cfg.burstAmp * (0.55 + rand() * 0.55));
      }
      const wave = Math.sin(step * 0.52) * cfg.driftAmp * 0.62 + Math.cos(step * 0.23) * cfg.driftAmp * 0.38;
      const target = cfg.mean + wave;
      current = target + (current - target) * cfg.phi + noise() * cfg.sigma + burstEnergy * 0.42;
      burstEnergy *= 0.48;
      current = clamp(current, cfg.min, cfg.max);
      return round1(current);
    }

    function syncAges() {
      const len = samples.length;
      const secPerStep = interval / 1000;
      for (let i = 0; i < len; i++) {
        samples[i].ageSec = round1((len - 1 - i) * secPerStep);
      }
    }

    function seed(nextScenario, targetCount, bump) {
      scenario = normScenario(nextScenario);
      cfg = SCENARIOS[scenario];
      rand = createRng(cfg.baseSeed + (bump || 0) * 7919);
      step = 0;
      current = cfg.mean;
      burstEnergy = 0;
      for (let w = 0; w < 14; w++) nextDb();
      samples = [];
      for (let i = 0; i < targetCount; i++) {
        samples.push({ db: nextDb(), ageSec: 0 });
      }
      syncAges();
    }

    function tick() {
      const db = nextDb();
      samples.shift();
      samples.push({ db, ageSec: 0 });
      syncAges();
      return samples[samples.length - 1];
    }

    function resize(nextCount) {
      const target = normDensity(nextCount);
      if (target === samples.length) {
        syncAges();
        return;
      }
      if (target < samples.length) {
        samples = samples.slice(samples.length - target);
      } else {
        const extra = target - samples.length;
        const backRand = createRng(cfg.baseSeed + step * 31 + target * 97);
        const prefix = [];
        let cursor = samples.length ? samples[0].db : cfg.mean;
        for (let i = 0; i < extra; i++) {
          const n = (backRand() + backRand() + backRand() - 1.5) * 1.1;
          cursor = cfg.mean + (cursor - cfg.mean) * cfg.phi + n * cfg.sigma * 0.9;
          cursor = clamp(cursor, cfg.min, cfg.max);
          prefix.unshift({ db: round1(cursor), ageSec: 0 });
        }
        samples = prefix.concat(samples);
      }
      syncAges();
    }

    function setIntervalMs(ms) {
      interval = normInterval(ms);
      syncAges();
    }

    function stats() {
      let sum = 0;
      let peak = -Infinity;
      let floor = Infinity;
      let elevatedCount = 0;
      for (let i = 0; i < samples.length; i++) {
        const v = samples[i].db;
        sum += v;
        if (v > peak) peak = v;
        if (v < floor) floor = v;
        if (v > 70) elevatedCount += 1;
      }
      const len = samples.length || 1;
      const latest = samples[len - 1].db;
      const prev = len > 1 ? samples[len - 2].db : latest;
      return {
        avg: round1(sum / len),
        peak: round1(peak),
        floor: round1(floor),
        latest,
        prev,
        delta: round1(latest - prev),
        elevatedCount
      };
    }

    seed(scenario, normDensity(count), seedBump || 0);

    return {
      getSamples: () => samples,
      getScenario: () => scenario,
      tick,
      resize,
      seed,
      setIntervalMs,
      stats
    };
  }

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
    }
    return el;
  }

  reg.register({
    id: "telemetry-matrix",
    title: "Telemetry Matrix",
    category: "Cards",
    sourceFile: "assets/js/components/telemetry-matrix.js",
    tagline: "Calm editorial sound-environment instrument pairing a monumental light-regular readout, variable-size sculptural dot-matrix wave, clean base-vs-warning color separation (>70 dB demo), and Snapshot Freeze inspection.",
    triggers: "Switch Quiet / Studio / Live · Hover to preview · Click or drag columns for Snapshot Freeze · Arrow keys / Home / End / Escape · Pause / Resume · Reset",
    tokens: "--ml-r-24; --ml-r-full; --ml-dur-instant: 80ms; --ml-dur-quick: 150ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "interval", label: "Update Interval", type: "range", min: 250, max: 2000, step: 50, unit: "ms", value: 750 },
      {
        key: "density",
        label: "Data Density",
        type: "select",
        value: "24",
        options: [
          { value: "18", label: "18 Columns (Sparse)" },
          { value: "24", label: "24 Columns (Balanced)" },
          { value: "32", label: "32 Columns (Dense)" }
        ]
      },
      {
        key: "scenario",
        label: "Scenario",
        type: "select",
        value: "studio",
        options: [
          { value: "quiet", label: "Quiet (36 dB)" },
          { value: "studio", label: "Studio (52 dB)" },
          { value: "live", label: "Live (71 dB)" }
        ]
      },
      { key: "duration", label: "Animation Duration", type: "range", min: 100, max: 450, step: 25, unit: "ms", value: 225 },
      {
        key: "accent",
        label: "Base Palette",
        type: "select",
        value: "sage",
        options: [
          { value: "sage", label: "Botanical Sage" },
          { value: "teal", label: "Mineral Teal" },
          { value: "cobalt", label: "Editorial Cobalt" },
          { value: "slate", label: "Warm Slate" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Detail workbench shell reuses Button, Badge, Card Surface, Slider, and Select tokens from Design System V1",
        "Quiet pill scenario switcher, hairline Pause/Resume toggle, inline Snapshot resume link, and roving-tabindex SVG chart slider"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-color-focus",
        "--ml-r-4",
        "--ml-r-12",
        "--ml-r-24",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Gallery Alabaster & Dark Pine-Obsidian Surfaces: --tmx-surface / --tmx-border / --tmx-highlight / --tmx-shadow (#FFFFFF -> #FAFBF9 in Light, #171C1A -> #111514 in Dark)",
        "Botanical Editorial Ink Hierarchy: --tmx-ink / --tmx-ink-secondary / --tmx-ink-muted / --tmx-axis-ink (>= 5.0:1 WCAG AA in Light and Dark)",
        "Graduated Base Data Palettes: --tmx-base-low / --tmx-base / --tmx-base-crest across Botanical Sage, Mineral Teal, Editorial Cobalt, and Warm Slate",
        "Independent Warning Color (>70 dB demo): --tmx-warn / --tmx-warn-crest / --tmx-warn-text in Warm Coral-Crimson (#D64835 Light / #F4725E Dark), completely decoupled from the base data palette"
      ],
      runtimeDependencies: [
        "Zero external dependencies — inline variable-size SVG dot matrix with crisp 11px HTML axes and requestAnimationFrame numeric easing with instant Reduced Motion fallback"
      ]
    },
    designNotes: {
      problem: "Real-time acoustic telemetry cards often collapse into generic SaaS dashboard clutter: boxed KPI tiles, competing wireframe polylines, flat single-size grey grids, and alert hues that collide with the primary data color.",
      states: [
        "Live Stream — Unified AR(1) acoustic model drives a monumental light-regular tabular numeral, single contextual line, sculptural variable-size dot matrix (whisper pinpoint slots vs full-bodied graduated active dots), and open AVERAGE/PEAK/FLOOR summary.",
        "Demo Threshold Crossing (>70 dB demo) — Rows 1-8 render in the selected calm base palette (Botanical Sage, Mineral Teal, Editorial Cobalt, or Warm Slate), while rows 9-12 (>70 dB demo threshold) always render in an independent Warm Coral-Crimson warning color with zero hue collision.",
        "Hover Preview — Moving the pointer across columns updates only the lightweight vertical cursor hairline and hero preview readout without rewriting dot geometry or causing layout shift.",
        "Snapshot Freeze — Clicking, dragging, or keyboard-stepping locks the acoustic buffer in place, softly dimming non-selected columns and surfacing the exact historical reading with an inline Click or Esc to resume control.",
        "Paused — Halts live ticks and settles the 7px header status dot to muted slate while keeping historical scrubbing and clean Resume recovery active."
      ],
      motionPrinciple: "One AR(1) acoustic buffer drives every layer simultaneously. Active circles bloom from whisper pinpoints (1.15-1.3px) to full-bodied graduated dots (2.65-4.1px) using smooth-out easing while the hero decibel numeral interpolates over requestAnimationFrame. Hover cursor tracking updates only the hairline cursor and hero readout without touching the dot grid. Under Reduced Motion, dot transitions snap instantly and the status pulse halts.",
      useWhen: [
        "Ambient environment, acoustic, or telemetry cards where calm editorial clarity, scannable wave contour, and immediate threshold legibility matter more than dense control panels.",
        "Compact responsive instruments that must preserve crisp 11px axis readability, touch scrubbing, and zero horizontal overflow down to 375px."
      ],
      avoidWhen: [
        "Multi-series analytical comparisons requiring dual Y-axes, stacked areas, or raw CSV export.",
        "Calibrated medical, occupational, or hardware safety metering — the 70 dB mark is strictly a simulated demo threshold."
      ],
      decisions: [
        "Replaced flat equal-radius dots and the competing trend polyline with variable-size sculptural dots (pinpoint empty slots vs full-bodied graduated active circles) so the wave contour reads effortlessly without visual noise.",
        "Decoupled the 4 calm base data palettes (Sage, Teal, Cobalt, Slate) from the independent Warm Coral-Crimson >70 dB demo warning color so elevated crests contrast unmistakably across every palette.",
        "Removed nested KPI boxes and heavy segmented borders in favor of a single hairline divider, open 3-column typographic summary, and quiet bottom tactile pills.",
        "Kept Y-axis (90, 70, 50, 30) and X-axis time markers as real 11px HTML elements aligned by exact viewBox row percentages, with an explicit 70 dB demo legend so simulated thresholds are never misrepresented as medical standards."
      ],
      accessibility: [
        "Live decibel readout omits aria-live so screen readers are never spammed on periodic ticks; status emissions occur only on explicit user actions and omit volatile live dB values.",
        "Chart provides a roving tabindex='0' slider container supporting ArrowLeft/ArrowDown, ArrowRight/ArrowUp, Home, End, and Escape to resume live, with click-to-focus parity in standalone export.",
        "All text, dB unit, subtitle, and 11px HTML axis labels achieve >= 5.0:1 contrast in Light and Dark themes, and all active data/warning dots exceed 3.0:1 graphical contrast.",
        "Respects both prefers-reduced-motion: reduce and host Reduced Motion toggle by halting the header pulse and snapping transitions immediately."
      ]
    },
    getExportCode(p) {
      const interval = normInterval(p.interval);
      const density = normDensity(p.density);
      const scenario = normScenario(p.scenario);
      const duration = normDuration(p.duration);
      const accent = normAccent(p.accent);

      const html = `<div class="tmx-standalone">
  <div class="tmx-standalone-bar">
    <button type="button" class="tmx-theme-btn" data-theme-toggle aria-pressed="false">Dark theme</button>
  </div>
  <section class="tmx-card" id="telemetry-matrix-demo" data-accent="${accent}" aria-label="Telemetry Matrix simulated sound environment monitor">
    <header class="tmx-head">
      <h3 class="tmx-title">Sound environment</h3>
      <div class="tmx-status"><span>Simulated</span><span class="tmx-live-dot" aria-hidden="true"></span></div>
    </header>

    <div class="tmx-hero">
      <div class="tmx-reading">
        <span class="tmx-db" data-db>52.8</span>
        <span class="tmx-unit">dB</span>
      </div>
      <div class="tmx-subbar">
        <div class="tmx-sub" data-sub>
          <span class="tmx-sub-dot" aria-hidden="true"></span>
          <span class="tmx-sub-text" data-sub-text>Studio ambient</span>
          <span class="tmx-sub-sep" aria-hidden="true">\u00b7</span>
          <button type="button" class="tmx-back" data-back-live>Click or Esc to resume</button>
        </div>
        <span class="tmx-thresh-legend"><span class="tmx-thresh-swatch" aria-hidden="true"></span>70 dB demo</span>
      </div>
    </div>

    <div class="tmx-chart" data-chart tabindex="0" role="slider" aria-label="Simulated acoustic history, use Left and Right arrows to inspect samples, Escape to return to live" aria-valuemin="1" aria-valuemax="${density}" aria-valuenow="${density}">
      <div class="tmx-plot-grid">
        <div class="tmx-y-axis" aria-hidden="true">
          <span class="tmx-y-tick" style="top:6.25%">90</span>
          <span class="tmx-y-tick tmx-y-tick--thresh" style="top:34.09%">70</span>
          <span class="tmx-y-tick" style="top:65.91%">50</span>
          <span class="tmx-y-tick" style="top:93.75%">30</span>
        </div>
        <div class="tmx-plot-canvas">
          <svg class="tmx-svg" data-svg viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
        </div>
        <div class="tmx-x-axis" aria-hidden="true">
          <span class="tmx-x-tick" data-time-start>\u221217s</span>
          <span class="tmx-x-tick" data-time-mid>\u22129s</span>
          <span class="tmx-x-tick">Now</span>
        </div>
      </div>
    </div>

    <div class="tmx-summary" aria-label="Window summary">
      <div class="tmx-stat">
        <span class="tmx-stat-label">AVERAGE</span>
        <span class="tmx-stat-val" data-avg>54.0</span>
      </div>
      <div class="tmx-stat">
        <span class="tmx-stat-label">PEAK</span>
        <span class="tmx-stat-val" data-peak>64.7</span>
      </div>
      <div class="tmx-stat">
        <span class="tmx-stat-label">FLOOR</span>
        <span class="tmx-stat-val" data-floor>43.9</span>
      </div>
    </div>

    <div class="tmx-controls">
      <div class="tmx-seg" role="group" aria-label="Sound environment scenario">
        <button type="button" class="tmx-seg-btn" data-scenario="quiet" aria-pressed="${scenario === "quiet"}">Quiet</button>
        <button type="button" class="tmx-seg-btn" data-scenario="studio" aria-pressed="${scenario === "studio"}">Studio</button>
        <button type="button" class="tmx-seg-btn" data-scenario="live" aria-pressed="${scenario === "live"}">Live</button>
      </div>
      <div class="tmx-actions">
        <button type="button" class="tmx-pause" data-pause aria-pressed="false">${PAUSE_ICON}<span>Pause</span></button>
        <button type="button" class="tmx-reset" data-reset>Reset</button>
      </div>
    </div>
  </section>
</div>`;

      const css = `/* Standalone Telemetry Matrix V2 styles (zero external deps, Light & Dark toggle) */
:root {
  --ml-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ml-color-focus: #2257f2;
  --ml-r-4: 4px;
  --ml-r-12: 12px;
  --ml-r-24: 24px;
  --ml-r-full: 9999px;
  --ml-dur-instant: 80ms;
  --ml-dur-quick: 150ms;
  --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
}
html, body { width: 100%; }
body {
  background: #f2f4f2;
  color: #16241c;
  transition: background-color 180ms ease, color 180ms ease;
}
:root[data-theme="dark"] { --ml-color-focus: #7198ff; }
:root[data-theme="dark"] body { background: #0c100e; color: #f0f5f2; }
.tmx-standalone {
  width: min(calc(100vw - 32px), 560px);
  max-width: 560px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.tmx-standalone-bar {
  display: flex;
  justify-content: flex-end;
}
.tmx-theme-btn {
  appearance: none;
  min-height: 28px;
  padding: 0 11px;
  border-radius: var(--ml-r-full);
  border: 1px solid rgba(22, 36, 28, 0.14);
  background: rgba(255, 255, 255, 0.72);
  color: #435249;
  font-family: var(--ml-font-sans);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
}
.tmx-theme-btn:hover { color: #16241c; border-color: rgba(22, 36, 28, 0.28); }
:root[data-theme="dark"] .tmx-theme-btn {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: #bcc8c1;
}
:root[data-theme="dark"] .tmx-theme-btn:hover { color: #f0f5f2; border-color: rgba(255, 255, 255, 0.28); }
.tmx-card {
  --tmx-surface: linear-gradient(180deg, #ffffff 0%, #fafbf9 100%);
  --tmx-border: rgba(22, 36, 28, 0.085);
  --tmx-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.96);
  --tmx-shadow: 0 1px 2px rgba(22, 36, 28, 0.035), 0 16px 36px -22px rgba(22, 36, 28, 0.11);
  --tmx-ink: #16241c;
  --tmx-ink-secondary: #435249;
  --tmx-ink-muted: #5a6a61;
  --tmx-axis-ink: #607067;
  --tmx-rule: rgba(22, 36, 28, 0.09);
  --tmx-rule-strong: rgba(22, 36, 28, 0.24);
  --tmx-ctrl-hover: rgba(22, 36, 28, 0.048);
  --tmx-pill-active-bg: rgba(22, 36, 28, 0.068);
  --tmx-pill-active-border: rgba(22, 36, 28, 0.06);
  --tmx-status-paused: #86938c;
  --tmx-dot-empty: rgba(22, 36, 28, 0.14);
  --tmx-threshold-stroke: rgba(22, 36, 28, 0.18);
  --tmx-threshold-stroke-active: rgba(214, 72, 53, 0.34);
  --tmx-base-low: #65977b;
  --tmx-base: #548a6c;
  --tmx-base-crest: #3d7054;
  --tmx-base-soft: rgba(84, 138, 108, 0.20);
  --tmx-warn: #d64835;
  --tmx-warn-crest: #b83220;
  --tmx-warn-text: #c13927;
  --tmx-warn-soft: rgba(214, 72, 53, 0.20);
  --tmx-dur: ${duration}ms;
  position: relative;
  width: 100%;
  max-width: 560px;
  min-width: 0;
  padding: clamp(20px, 4.8cqi, 28px);
  border-radius: var(--ml-r-24);
  background: var(--tmx-surface);
  color: var(--tmx-ink);
  border: 1px solid var(--tmx-border);
  box-shadow: var(--tmx-highlight), var(--tmx-shadow);
  font-family: var(--ml-font-sans);
  overflow: clip;
  isolation: isolate;
  container-type: inline-size;
  container-name: tmx;
}
.tmx-card[data-accent="sage"] { --tmx-base-low: #65977b; --tmx-base: #548a6c; --tmx-base-crest: #3d7054; --tmx-base-soft: rgba(84, 138, 108, 0.20); }
.tmx-card[data-accent="teal"] { --tmx-base-low: #5496a0; --tmx-base: #2d7985; --tmx-base-crest: #1f5f6a; --tmx-base-soft: rgba(45, 121, 133, 0.20); }
.tmx-card[data-accent="cobalt"] { --tmx-base-low: #6484e0; --tmx-base: #345fd6; --tmx-base-crest: #2448b2; --tmx-base-soft: rgba(52, 95, 214, 0.18); }
.tmx-card[data-accent="slate"] { --tmx-base-low: #7d8790; --tmx-base: #545e67; --tmx-base-crest: #3a434b; --tmx-base-soft: rgba(84, 94, 103, 0.18); }
:root[data-theme="dark"] .tmx-card {
  --tmx-surface: linear-gradient(180deg, #171c1a 0%, #111514 100%);
  --tmx-border: rgba(255, 255, 255, 0.09);
  --tmx-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.065);
  --tmx-shadow: 0 2px 6px rgba(0, 0, 0, 0.36), 0 20px 44px -22px rgba(0, 0, 0, 0.62);
  --tmx-ink: #f0f5f2;
  --tmx-ink-secondary: #bcc8c1;
  --tmx-ink-muted: #93a39a;
  --tmx-axis-ink: #88988f;
  --tmx-rule: rgba(255, 255, 255, 0.085);
  --tmx-rule-strong: rgba(255, 255, 255, 0.26);
  --tmx-ctrl-hover: rgba(240, 245, 242, 0.075);
  --tmx-pill-active-bg: rgba(240, 245, 242, 0.11);
  --tmx-pill-active-border: rgba(255, 255, 255, 0.09);
  --tmx-status-paused: #86948c;
  --tmx-dot-empty: rgba(218, 232, 224, 0.16);
  --tmx-threshold-stroke: rgba(218, 232, 224, 0.20);
  --tmx-threshold-stroke-active: rgba(244, 114, 94, 0.38);
  --tmx-base-low: #498062;
  --tmx-base: #6fb88f;
  --tmx-base-crest: #91d6af;
  --tmx-base-soft: rgba(111, 184, 143, 0.24);
  --tmx-warn: #f4725e;
  --tmx-warn-crest: #ff907e;
  --tmx-warn-text: #f4725e;
  --tmx-warn-soft: rgba(244, 114, 94, 0.24);
}
:root[data-theme="dark"] .tmx-card[data-accent="sage"] { --tmx-base-low: #498062; --tmx-base: #6fb88f; --tmx-base-crest: #91d6af; --tmx-base-soft: rgba(111, 184, 143, 0.24); }
:root[data-theme="dark"] .tmx-card[data-accent="teal"] { --tmx-base-low: #397e88; --tmx-base: #5ab8c4; --tmx-base-crest: #82d4df; --tmx-base-soft: rgba(90, 184, 196, 0.24); }
:root[data-theme="dark"] .tmx-card[data-accent="cobalt"] { --tmx-base-low: #4c6ec7; --tmx-base: #7198ff; --tmx-base-crest: #9bb7ff; --tmx-base-soft: rgba(113, 152, 255, 0.24); }
:root[data-theme="dark"] .tmx-card[data-accent="slate"] { --tmx-base-low: #626d77; --tmx-base: #94a0aa; --tmx-base-crest: #bac5ce; --tmx-base-soft: rgba(148, 160, 170, 0.24); }
.tmx-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
.tmx-title { margin: 0; font-size: 16.5px; font-weight: 500; letter-spacing: -0.015em; line-height: 1.25; color: var(--tmx-ink); min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tmx-status { display: inline-flex; align-items: center; gap: 8px; font-size: 12.5px; font-weight: 400; letter-spacing: -0.005em; line-height: 1.2; color: var(--tmx-ink-muted); white-space: nowrap; flex: none; }
.tmx-live-dot { position: relative; width: 7px; height: 7px; border-radius: var(--ml-r-full); background: var(--tmx-base); flex: none; transition: background-color var(--ml-dur-quick) ease; }
.tmx-live-dot::after { content: ""; position: absolute; inset: -3.5px; border-radius: var(--ml-r-full); background: var(--tmx-base-soft); opacity: 0; transform: scale(0.75); animation: tmx-pulse 2.4s var(--ml-ease-smooth-out) infinite; }
.tmx-card.is-elevated-live:not(.is-paused):not(.is-inspecting) .tmx-live-dot { background: var(--tmx-warn); }
.tmx-card.is-elevated-live:not(.is-paused):not(.is-inspecting) .tmx-live-dot::after { background: var(--tmx-warn-soft); }
.tmx-card.is-paused:not(.is-inspecting) .tmx-live-dot { background: var(--tmx-status-paused); }
.tmx-card.is-inspecting .tmx-live-dot { background: var(--tmx-ink); }
.tmx-card.is-inspecting.is-elevated-focus .tmx-live-dot { background: var(--tmx-warn); }
.tmx-card.is-paused .tmx-live-dot::after, .tmx-card.is-inspecting .tmx-live-dot::after { animation: none; opacity: 0; }
@keyframes tmx-pulse { 0%, 100% { opacity: 0.14; transform: scale(0.8); } 45% { opacity: 0.9; transform: scale(1.45); } }
.tmx-hero { display: flex; flex-direction: column; align-items: stretch; gap: 8px; margin-bottom: 20px; }
.tmx-reading { display: inline-flex; align-items: baseline; gap: 7px; min-width: 0; }
.tmx-db { font-size: clamp(48px, 13cqi, 64px); font-weight: 350; letter-spacing: -0.045em; line-height: 0.95; font-variant-numeric: tabular-nums; color: var(--tmx-ink); }
.tmx-unit { font-size: 19px; font-weight: 400; letter-spacing: -0.012em; line-height: 1; color: var(--tmx-ink-muted); }
.tmx-subbar { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 12px; min-height: 20px; }
.tmx-sub { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 0 6px; min-width: 0; font-size: 13.5px; font-weight: 400; letter-spacing: -0.008em; line-height: 1.4; font-variant-numeric: tabular-nums; color: var(--tmx-ink-muted); }
.tmx-sub.is-elevated { color: var(--tmx-warn-text); font-weight: 500; }
.tmx-sub.is-inspect, .tmx-sub.is-preview { color: var(--tmx-ink-secondary); }
.tmx-sub.is-inspect.is-elevated, .tmx-sub.is-preview.is-elevated { color: var(--tmx-warn-text); }
.tmx-sub-dot { display: none; width: 6px; height: 6px; border-radius: var(--ml-r-full); background: var(--tmx-warn); flex: none; }
.tmx-sub.is-elevated .tmx-sub-dot { display: inline-block; }
.tmx-sub-sep { display: none; color: var(--tmx-ink-muted); opacity: 0.65; user-select: none; }
.tmx-back { display: none; appearance: none; border: 0; padding: 0 2px; margin: 0; border-radius: var(--ml-r-4); background: transparent; color: var(--tmx-ink); font-family: inherit; font-size: inherit; font-weight: 500; line-height: 1.35; text-decoration: underline; text-decoration-color: var(--tmx-rule-strong); text-underline-offset: 3px; cursor: pointer; white-space: nowrap; }
.tmx-back:hover { text-decoration-color: var(--tmx-ink); }
.tmx-card.is-inspecting .tmx-sub-sep { display: inline; }
.tmx-card.is-inspecting .tmx-back { display: inline-flex; align-items: center; }
.tmx-thresh-legend { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; line-height: 1.2; font-variant-numeric: tabular-nums; color: var(--tmx-axis-ink); white-space: nowrap; flex: none; transition: color var(--ml-dur-quick) ease; }
.tmx-card.is-has-elevated .tmx-thresh-legend { color: var(--tmx-warn-text); }
.tmx-thresh-swatch { width: 14px; height: 0; border-top: 1px dashed var(--tmx-threshold-stroke); flex: none; transition: border-color var(--ml-dur-quick) ease; }
.tmx-card.is-has-elevated .tmx-thresh-swatch { border-top-color: var(--tmx-warn); }
.tmx-chart { position: relative; border-radius: var(--ml-r-12); padding: 4px 6px 6px; margin: 0 -6px 14px; cursor: crosshair; touch-action: none; user-select: none; -webkit-user-select: none; }
.tmx-plot-grid { display: grid; grid-template-columns: 24px minmax(0, 1fr); column-gap: 8px; row-gap: 8px; align-items: stretch; }
.tmx-y-axis { position: relative; width: 24px; min-width: 0; pointer-events: none; }
.tmx-y-tick { position: absolute; right: 0; transform: translateY(-50%); font-family: var(--ml-font-sans); font-size: 11px; line-height: 1; font-variant-numeric: tabular-nums; color: var(--tmx-axis-ink); white-space: nowrap; transition: color var(--ml-dur-quick) ease; }
.tmx-card.is-has-elevated .tmx-y-tick--thresh { color: var(--tmx-warn-text); font-weight: 500; }
.tmx-plot-canvas { position: relative; min-width: 0; }
.tmx-svg { display: block; width: 100%; height: auto; overflow: visible; }
.tmx-x-axis { grid-column: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 2px; pointer-events: none; }
.tmx-x-tick { font-family: var(--ml-font-sans); font-size: 11px; line-height: 1.2; font-variant-numeric: tabular-nums; color: var(--tmx-axis-ink); white-space: nowrap; }
.tmx-threshold { stroke: var(--tmx-threshold-stroke); stroke-width: 1px; stroke-dasharray: 2.5 4; vector-effect: non-scaling-stroke; transition: stroke var(--ml-dur-quick) ease; }
.tmx-card.is-has-elevated .tmx-threshold { stroke: var(--tmx-threshold-stroke-active); }
.tmx-cursor { stroke: var(--tmx-rule-strong); stroke-width: 1px; vector-effect: non-scaling-stroke; opacity: 0; transition: opacity var(--ml-dur-quick) ease; }
.tmx-cursor.is-visible { opacity: 0.9; }
.tmx-cursor.is-hover { opacity: 0.42; }
.tmx-dot { fill: var(--tmx-dot-empty); transition: fill var(--tmx-dur) var(--ml-ease-smooth-out), opacity var(--tmx-dur) var(--ml-ease-smooth-out), r var(--tmx-dur) var(--ml-ease-smooth-out); }
.tmx-dot[data-tier="safe-low"] { fill: var(--tmx-base-low); }
.tmx-dot[data-tier="safe-mid"] { fill: var(--tmx-base); }
.tmx-dot[data-tier="safe-crest"] { fill: var(--tmx-base-crest); }
.tmx-dot[data-tier="focus-safe"] { fill: var(--tmx-base); }
.tmx-dot[data-tier="focus-crest"] { fill: var(--tmx-base-crest); }
.tmx-dot[data-tier="warn"] { fill: var(--tmx-warn); opacity: 0.9; }
.tmx-dot[data-tier="warn-crest"] { fill: var(--tmx-warn-crest); opacity: 1; }
.tmx-dot[data-dim="true"] { opacity: 0.42; }
.tmx-hit { fill: transparent; cursor: pointer; }
.tmx-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-top: 18px; border-top: 1px solid var(--tmx-rule); }
.tmx-stat { display: flex; flex-direction: column; gap: 5px; min-width: 0; }
.tmx-stat-label { font-size: 11px; font-weight: 500; letter-spacing: 0.075em; line-height: 1.2; text-transform: uppercase; color: var(--tmx-ink-muted); white-space: nowrap; }
.tmx-stat-val { font-size: 22px; font-weight: 350; letter-spacing: -0.025em; line-height: 1.1; font-variant-numeric: tabular-nums; color: var(--tmx-ink); }
.tmx-controls { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px 12px; margin-top: 20px; }
.tmx-seg { display: inline-flex; align-items: center; gap: 2px; min-width: 0; }
.tmx-seg-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-height: 30px; padding: 0 12px; border: 1px solid transparent; border-radius: var(--ml-r-full); background: transparent; color: var(--tmx-ink-muted); font-family: inherit; font-size: 12.5px; font-weight: 500; letter-spacing: -0.008em; line-height: 1; cursor: pointer; white-space: nowrap; transition: color var(--ml-dur-quick) ease, background-color var(--ml-dur-quick) ease, border-color var(--ml-dur-quick) ease; }
.tmx-seg-btn:hover { color: var(--tmx-ink); background: var(--tmx-ctrl-hover); }
.tmx-seg-btn[aria-pressed="true"] { background: var(--tmx-pill-active-bg); border-color: var(--tmx-pill-active-border); color: var(--tmx-ink); }
.tmx-actions { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.tmx-pause { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 5px; min-width: 84px; min-height: 30px; padding: 0 12px; border-radius: var(--ml-r-full); border: 1px solid var(--tmx-border); background: transparent; color: var(--tmx-ink-secondary); font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; cursor: pointer; white-space: nowrap; transition: color var(--ml-dur-quick) ease, background-color var(--ml-dur-quick) ease, border-color var(--ml-dur-quick) ease, transform var(--ml-dur-instant) ease; }
.tmx-pause:hover { color: var(--tmx-ink); background: var(--tmx-ctrl-hover); border-color: var(--tmx-rule-strong); }
.tmx-pause:active { transform: scale(0.98); }
.tmx-pause svg { width: 9.5px; height: 9.5px; flex: none; display: block; }
.tmx-reset { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-height: 30px; padding: 0 10px; border-radius: var(--ml-r-full); border: 1px solid transparent; background: transparent; color: var(--tmx-ink-muted); font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1; cursor: pointer; white-space: nowrap; flex: none; transition: color var(--ml-dur-quick) ease, background-color var(--ml-dur-quick) ease, border-color var(--ml-dur-quick) ease; }
.tmx-reset:hover { color: var(--tmx-ink); background: var(--tmx-ctrl-hover); border-color: var(--tmx-border); }
.tmx-seg-btn:focus-visible, .tmx-pause:focus-visible, .tmx-back:focus-visible, .tmx-reset:focus-visible, .tmx-chart:focus-visible, .tmx-theme-btn:focus-visible { outline: 2px solid var(--ml-color-focus); outline-offset: 2px; }
@container tmx (max-width: 420px) {
  .tmx-head { margin-bottom: 12px; }
  .tmx-title { font-size: 16px; }
  .tmx-hero { gap: 6px; margin-bottom: 16px; }
  .tmx-unit { font-size: 17px; }
  .tmx-sub { font-size: 12.5px; }
  .tmx-plot-grid { grid-template-columns: 22px minmax(0, 1fr); column-gap: 6px; }
  .tmx-y-axis { width: 22px; }
  .tmx-summary { padding-top: 15px; gap: 8px; }
  .tmx-stat-val { font-size: 20px; }
  .tmx-controls { margin-top: 16px; gap: 10px 8px; }
  .tmx-seg-btn { min-height: 34px; padding: 0 11px; }
  .tmx-pause, .tmx-reset { min-height: 34px; }
}
@media (prefers-reduced-motion: reduce) {
  .tmx-card, .tmx-card *, .tmx-card *::before, .tmx-card *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
  .tmx-live-dot::after { animation: none !important; opacity: 0 !important; }
}`;

      const js = `(function () {
  const root = document.getElementById("telemetry-matrix-demo");
  if (!root) return;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const cfg = { interval: ${interval}, density: ${density}, scenario: ${JSON.stringify(scenario)}, duration: ${duration}, accent: ${JSON.stringify(accent)} };
  const SCENARIOS = ${JSON.stringify(SCENARIOS)};
  const ROWS = 12, VB_W = ${VB_W}, VB_H = ${VB_H}, PLOT_X0 = ${PLOT_X0}, PLOT_X1 = ${PLOT_X1}, PLOT_W = ${PLOT_W}, ROW_TOP_Y = ${ROW_TOP_Y}, ROW_STEP = ${ROW_STEP}, THRESHOLD_Y = ${THRESHOLD_Y};
  const PAUSE_ICON = ${JSON.stringify(PAUSE_ICON)};
  const PLAY_ICON = ${JSON.stringify(PLAY_ICON)};
  const reduced = () => Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const round1 = (v) => Math.round(v * 10) / 10;
  const activeRows = (db) => clamp(Math.ceil((db - 30) / 5), 1, ROWS);
  const rowY = (r) => ROW_TOP_Y + (ROWS - r) * ROW_STEP;
  const dotR = (n) => (n <= 18 ? 4.1 : n <= 24 ? 3.45 : 2.65);
  const emptyR = (n) => (n <= 18 ? 1.3 : n <= 24 ? 1.25 : 1.15);
  const formatAge = (s) => (s < 0.05 ? "Latest" : (s < 10 && Math.abs(s - Math.round(s)) >= 0.05 ? "\\u2212" + s.toFixed(1) + "s" : "\\u2212" + Math.round(s) + "s"));
  const formatAxisAge = (s) => (s < 0.05 ? "Now" : "\\u2212" + Math.round(s) + "s");
  const bandInfo = (db) => (db > 70 ? { label: "Elevated \\u00b7 >70 dB demo", elevated: true } : db >= 44 ? { label: "Balanced ambient", elevated: false } : { label: "Quiet environment", elevated: false });

  const themeBtn = document.querySelector("[data-theme-toggle]");
  function applyTheme(next) {
    const isDark = next === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    if (themeBtn) {
      themeBtn.setAttribute("aria-pressed", String(isDark));
      themeBtn.textContent = isDark ? "Light theme" : "Dark theme";
    }
  }
  applyTheme(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    });
  }

  function createRng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function createModel(scenKey, count, intervalMs, bump) {
    let sc = SCENARIOS[scenKey] || SCENARIOS.studio;
    let rand = createRng(sc.baseSeed + bump * 7919);
    let step = 0, current = sc.mean, burst = 0, samples = [];
    function nextDb() {
      step += 1;
      if (rand() < sc.burstChance) burst = Math.max(burst, sc.burstAmp * (0.55 + rand() * 0.55));
      const wave = Math.sin(step * 0.52) * sc.driftAmp * 0.62 + Math.cos(step * 0.23) * sc.driftAmp * 0.38;
      const target = sc.mean + wave;
      const n = (rand() + rand() + rand() - 1.5) * 1.15;
      current = clamp(target + (current - target) * sc.phi + n * sc.sigma + burst * 0.42, sc.min, sc.max);
      burst *= 0.48;
      return round1(current);
    }
    function syncAges() {
      const sec = intervalMs / 1000;
      for (let i = 0; i < samples.length; i++) samples[i].ageSec = round1((samples.length - 1 - i) * sec);
    }
    for (let w = 0; w < 14; w++) nextDb();
    for (let i = 0; i < count; i++) samples.push({ db: nextDb(), ageSec: 0 });
    syncAges();
    return {
      getSamples: () => samples,
      tick() { samples.shift(); samples.push({ db: nextDb(), ageSec: 0 }); syncAges(); },
      stats() {
        let sum = 0, peak = -Infinity, floor = Infinity, elevatedCount = 0;
        for (let i = 0; i < samples.length; i++) {
          const v = samples[i].db;
          sum += v; if (v > peak) peak = v; if (v < floor) floor = v; if (v > 70) elevatedCount += 1;
        }
        const latest = samples[samples.length - 1].db;
        return { avg: round1(sum / samples.length), peak: round1(peak), floor: round1(floor), latest, elevatedCount };
      }
    };
  }
  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
    return el;
  }

  let resetCount = 0;
  let scenario = cfg.scenario;
  let paused = false;
  let inspectedIdx = null;
  let hoverIdx = null;
  let model = createModel(scenario, cfg.density, cfg.interval, resetCount);
  let displayDb = model.stats().latest;
  let rafId = 0;
  let timerId = 0;
  let dotCols = [];
  let cursorLine = null;
  let drag = null;
  let lastPausedUi = null;

  const dbEl = root.querySelector("[data-db]");
  const subEl = root.querySelector("[data-sub]");
  const subTextEl = root.querySelector("[data-sub-text]");
  const backBtn = root.querySelector("[data-back-live]");
  const pauseBtn = root.querySelector("[data-pause]");
  const resetBtn = root.querySelector("[data-reset]");
  const avgEl = root.querySelector("[data-avg]");
  const peakEl = root.querySelector("[data-peak]");
  const floorEl = root.querySelector("[data-floor]");
  const chartEl = root.querySelector("[data-chart]");
  const svg = root.querySelector("[data-svg]");
  const timeStartEl = root.querySelector("[data-time-start]");
  const timeMidEl = root.querySelector("[data-time-mid]");
  const segBtns = Array.from(root.querySelectorAll("[data-scenario]"));

  function colX(i) {
    return PLOT_X0 + (cfg.density > 1 ? (i / (cfg.density - 1)) * PLOT_W : PLOT_W * 0.5);
  }
  function colFromClientX(clientX) {
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return cfg.density - 1;
    const vx = ((clientX - rect.left) / rect.width) * VB_W;
    const ratio = clamp((vx - PLOT_X0) / PLOT_W, 0, 1);
    return Math.round(ratio * (cfg.density - 1));
  }
  function cancelRaf() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }
  function animateDb(target, immediate) {
    cancelRaf();
    if (immediate || reduced() || Math.abs(target - displayDb) < 0.04) {
      displayDb = target;
      dbEl.textContent = displayDb.toFixed(1);
      return;
    }
    const startVal = displayDb;
    const startTs = performance.now();
    const dur = cfg.duration;
    function frame(now) {
      const t = clamp((now - startTs) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      displayDb = startVal + (target - startVal) * eased;
      dbEl.textContent = displayDb.toFixed(1);
      if (t < 1) rafId = requestAnimationFrame(frame);
      else { displayDb = target; dbEl.textContent = target.toFixed(1); rafId = 0; }
    }
    rafId = requestAnimationFrame(frame);
  }
  function syncHeroReadout(animate) {
    const samples = model.getSamples();
    if (!samples.length) return;
    if (inspectedIdx !== null && samples[inspectedIdx]) {
      const s = samples[inspectedIdx];
      const elev = s.db > 70;
      animateDb(s.db, !animate);
      subTextEl.textContent = "Snapshot " + formatAge(s.ageSec) + " \\u00b7 " + s.db.toFixed(1) + " dB" + (elev ? " \\u00b7 >70 dB demo" : "");
      subEl.classList.toggle("is-elevated", elev);
      subEl.classList.add("is-inspect");
      subEl.classList.remove("is-preview");
      root.classList.toggle("is-elevated-focus", elev);
    } else if (hoverIdx !== null && samples[hoverIdx]) {
      const s = samples[hoverIdx];
      const elev = s.db > 70;
      animateDb(s.db, true);
      subTextEl.textContent = "Preview " + formatAge(s.ageSec) + " \\u00b7 " + s.db.toFixed(1) + " dB" + (elev ? " \\u00b7 >70 dB demo" : " \\u00b7 Click to freeze");
      subEl.classList.toggle("is-elevated", elev);
      subEl.classList.remove("is-inspect");
      subEl.classList.add("is-preview");
      root.classList.toggle("is-elevated-focus", elev);
    } else {
      const s = samples[samples.length - 1];
      const b = bandInfo(s.db);
      animateDb(s.db, !animate);
      subTextEl.textContent = paused ? "Paused \\u00b7 " + b.label : b.label;
      subEl.classList.toggle("is-elevated", b.elevated);
      subEl.classList.remove("is-inspect", "is-preview");
      root.classList.toggle("is-elevated-focus", b.elevated);
    }
  }
  function updateHoverCursor() {
    if (!cursorLine) return;
    const cursorCol = inspectedIdx !== null ? inspectedIdx : hoverIdx;
    if (cursorCol !== null) {
      const cx = colX(cursorCol).toFixed(1);
      cursorLine.setAttribute("x1", cx);
      cursorLine.setAttribute("x2", cx);
      cursorLine.classList.toggle("is-visible", inspectedIdx !== null);
      cursorLine.classList.toggle("is-hover", inspectedIdx === null && hoverIdx !== null);
    } else {
      cursorLine.classList.remove("is-visible", "is-hover");
    }
  }
  function buildGrid() {
    svg.innerHTML = "";
    dotCols = [];
    const eR = emptyR(cfg.density).toFixed(2);
    svg.appendChild(svgEl("line", { x1: 2, y1: THRESHOLD_Y, x2: VB_W - 2, y2: THRESHOLD_Y, class: "tmx-threshold" }));
    cursorLine = svgEl("line", { x1: colX(cfg.density - 1), y1: 4, x2: colX(cfg.density - 1), y2: VB_H - 4, class: "tmx-cursor" });
    svg.appendChild(cursorLine);
    const dotsGroup = svgEl("g", {});
    for (let c = 0; c < cfg.density; c++) {
      const cx = colX(c);
      const colDots = [];
      for (let r = 1; r <= ROWS; r++) {
        const dot = svgEl("circle", { cx: cx.toFixed(1), cy: rowY(r).toFixed(1), r: eR, class: "tmx-dot", "data-tier": "empty" });
        dotsGroup.appendChild(dot);
        colDots.push(dot);
      }
      dotCols.push(colDots);
    }
    svg.appendChild(dotsGroup);
    const hitStep = cfg.density > 1 ? PLOT_W / (cfg.density - 1) : PLOT_W;
    const hitGroup = svgEl("g", {});
    for (let c = 0; c < cfg.density; c++) {
      const cx = colX(c);
      hitGroup.appendChild(svgEl("rect", { x: (cx - hitStep * 0.5).toFixed(1), y: 0, width: hitStep.toFixed(1), height: VB_H, class: "tmx-hit" }));
    }
    svg.appendChild(hitGroup);
  }
  function render() {
    const samples = model.getSamples();
    const st = model.stats();
    const baseR = dotR(cfg.density);
    const baseRStr = baseR.toFixed(2);
    const peakRStr = (baseR + 0.35).toFixed(2);
    const emptyRStr = emptyR(cfg.density).toFixed(2);
    for (let c = 0; c < samples.length; c++) {
      const top = activeRows(samples[c].db);
      const isSel = inspectedIdx !== null && c === inspectedIdx;
      const isLead = inspectedIdx === null && c === samples.length - 1;
      const isDim = inspectedIdx !== null && !isSel;
      const lowCap = Math.floor((top - 1) / 2);
      const colDots = dotCols[c];
      for (let r = 1; r <= ROWS; r++) {
        const dot = colDots[r - 1];
        let tier = "empty";
        let rad = emptyRStr;
        if (r <= top) {
          rad = baseRStr;
          if (r >= 9) {
            tier = (r === top || isSel || isLead) ? "warn-crest" : "warn";
            if ((isSel || isLead) && r === top) rad = peakRStr;
          } else if (isSel || isLead) {
            tier = r === top ? "focus-crest" : "focus-safe";
            if (r === top) rad = peakRStr;
          } else if (r === top) {
            tier = "safe-crest";
          } else if (top >= 3 && r <= lowCap) {
            tier = "safe-low";
          } else {
            tier = "safe-mid";
          }
        }
        dot.setAttribute("data-tier", tier);
        dot.setAttribute("r", rad);
        if (isDim && r <= top) dot.setAttribute("data-dim", "true");
        else dot.removeAttribute("data-dim");
      }
    }
    updateHoverCursor();
    timeStartEl.textContent = formatAxisAge(samples[0].ageSec);
    timeMidEl.textContent = formatAxisAge(samples[Math.floor((samples.length - 1) * 0.5)].ageSec);
    root.classList.toggle("is-paused", paused);
    root.classList.toggle("is-inspecting", inspectedIdx !== null);
    root.classList.toggle("is-elevated-live", st.latest > 70);
    root.classList.toggle("is-has-elevated", st.elevatedCount > 0);
    syncHeroReadout(hoverIdx === null);
    avgEl.textContent = st.avg.toFixed(1);
    peakEl.textContent = st.peak.toFixed(1);
    floorEl.textContent = st.floor.toFixed(1);
    if (lastPausedUi !== paused) {
      lastPausedUi = paused;
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.innerHTML = (paused ? PLAY_ICON : PAUSE_ICON) + "<span>" + (paused ? "Resume" : "Pause") + "</span>";
    }
    segBtns.forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.scenario === scenario)));
  }
  function updateChartAria() {
    const samples = model.getSamples();
    const idx = inspectedIdx !== null ? inspectedIdx : samples.length - 1;
    const s = samples[idx];
    chartEl.setAttribute("aria-valuenow", String(idx + 1));
    chartEl.setAttribute("aria-valuetext", (inspectedIdx !== null ? "Snapshot " + formatAge(s.ageSec) + ": " : "Live latest: ") + s.db.toFixed(1) + " dB");
  }
  function startTimer() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (paused || inspectedIdx !== null) return;
      model.tick();
      render();
    }, cfg.interval);
  }
  segBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      scenario = btn.dataset.scenario;
      inspectedIdx = null;
      hoverIdx = null;
      model = createModel(scenario, cfg.density, cfg.interval, resetCount);
      render();
      updateChartAria();
    });
  });
  pauseBtn.addEventListener("click", () => {
    if (paused) { paused = false; inspectedIdx = null; }
    else { paused = true; }
    render();
    updateChartAria();
  });
  backBtn.addEventListener("click", () => {
    inspectedIdx = null;
    paused = false;
    render();
    updateChartAria();
  });
  resetBtn.addEventListener("click", () => {
    resetCount += 1;
    paused = false;
    inspectedIdx = null;
    hoverIdx = null;
    model = createModel(scenario, cfg.density, cfg.interval, resetCount);
    render();
    updateChartAria();
  });
  chartEl.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    try { chartEl.focus({ preventScroll: true }); } catch (_) {}
    const col = colFromClientX(e.clientX);
    drag = { id: e.pointerId, startCol: col, moved: false, wasSel: inspectedIdx === col };
    try { chartEl.setPointerCapture(e.pointerId); } catch (_) {}
    inspectedIdx = col;
    hoverIdx = null;
    render();
    updateChartAria();
  });
  chartEl.addEventListener("pointermove", (e) => {
    const col = colFromClientX(e.clientX);
    if (drag && drag.id === e.pointerId) {
      if (col !== drag.startCol) drag.moved = true;
      if (col !== inspectedIdx) { inspectedIdx = col; render(); }
    } else if (!drag && e.pointerType === "mouse" && inspectedIdx === null && col !== hoverIdx) {
      hoverIdx = col;
      updateHoverCursor();
      syncHeroReadout(false);
    }
  });
  function endDrag(e, cancel) {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    try { if (chartEl.hasPointerCapture(e.pointerId)) chartEl.releasePointerCapture(e.pointerId); } catch (_) {}
    if (!cancel && !d.moved && d.wasSel) { inspectedIdx = null; render(); }
    updateChartAria();
  }
  chartEl.addEventListener("pointerup", (e) => endDrag(e, false));
  chartEl.addEventListener("pointercancel", (e) => endDrag(e, true));
  chartEl.addEventListener("pointerleave", () => {
    if (!drag && hoverIdx !== null) {
      hoverIdx = null;
      updateHoverCursor();
      syncHeroReadout(true);
    }
  });
  chartEl.addEventListener("focus", updateChartAria);
  chartEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      inspectedIdx = inspectedIdx === null ? Math.max(0, cfg.density - 2) : Math.max(0, inspectedIdx - 1);
      hoverIdx = null;
      render(); updateChartAria();
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      inspectedIdx = inspectedIdx === null ? cfg.density - 1 : Math.min(cfg.density - 1, inspectedIdx + 1);
      hoverIdx = null;
      render(); updateChartAria();
    } else if (e.key === "Home") {
      e.preventDefault();
      inspectedIdx = 0; hoverIdx = null; render(); updateChartAria();
    } else if (e.key === "End") {
      e.preventDefault();
      inspectedIdx = cfg.density - 1; hoverIdx = null; render(); updateChartAria();
    } else if (e.key === "Escape" && inspectedIdx !== null) {
      e.preventDefault();
      inspectedIdx = null; render(); updateChartAria();
    }
  });
  root.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && inspectedIdx !== null) {
      e.preventDefault();
      inspectedIdx = null; render(); updateChartAria();
    }
  });
  buildGrid();
  render();
  updateChartAria();
  startTimer();
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const state = {
        interval: normInterval(ctx.params.interval),
        density: normDensity(ctx.params.density),
        scenario: normScenario(ctx.params.scenario),
        duration: normDuration(ctx.params.duration),
        accent: normAccent(ctx.params.accent),
        paused: false,
        inspectedIdx: null,
        hoverIdx: null,
        resetCount: 0
      };

      const model = createAcousticModel(state.scenario, state.density, state.interval, 0);
      let displayDb = model.stats().latest;
      let rafId = 0;
      let intervalId = null;
      let drag = null;
      let lastPausedUi = null;

      let dotCols = [];
      let cursorLine = null;

      const root = document.createElement("section");
      root.className = "uiw-tmx";
      root.dataset.accent = state.accent;
      root.setAttribute("aria-label", "Telemetry Matrix simulated sound environment monitor");
      root.innerHTML = `
        <header class="uiw-tmx-head">
          <h3 class="uiw-tmx-title">Sound environment</h3>
          <div class="uiw-tmx-status"><span>Simulated</span><span class="uiw-tmx-live-dot" aria-hidden="true"></span></div>
        </header>

        <div class="uiw-tmx-hero">
          <div class="uiw-tmx-reading">
            <span class="uiw-tmx-db" data-db>${displayDb.toFixed(1)}</span>
            <span class="uiw-tmx-unit">dB</span>
          </div>
          <div class="uiw-tmx-subbar">
            <div class="uiw-tmx-sub" data-sub>
              <span class="uiw-tmx-sub-dot" aria-hidden="true"></span>
              <span class="uiw-tmx-sub-text" data-sub-text>Studio ambient</span>
              <span class="uiw-tmx-sub-sep" aria-hidden="true">\u00b7</span>
              <button type="button" class="uiw-tmx-back" data-back-live>Click or Esc to resume</button>
            </div>
            <span class="uiw-tmx-thresh-legend"><span class="uiw-tmx-thresh-swatch" aria-hidden="true"></span>70 dB demo</span>
          </div>
        </div>

        <div class="uiw-tmx-chart" data-chart tabindex="0" role="slider" aria-label="Simulated acoustic history, use Left and Right arrows to inspect samples, Escape to return to live" aria-valuemin="1" aria-valuemax="${state.density}" aria-valuenow="${state.density}">
          <div class="uiw-tmx-plot-grid">
            <div class="uiw-tmx-y-axis" aria-hidden="true">
              <span class="uiw-tmx-y-tick" style="top:6.25%">90</span>
              <span class="uiw-tmx-y-tick uiw-tmx-y-tick--thresh" style="top:34.09%">70</span>
              <span class="uiw-tmx-y-tick" style="top:65.91%">50</span>
              <span class="uiw-tmx-y-tick" style="top:93.75%">30</span>
            </div>
            <div class="uiw-tmx-plot-canvas">
              <svg class="uiw-tmx-svg" data-svg viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true"></svg>
            </div>
            <div class="uiw-tmx-x-axis" aria-hidden="true">
              <span class="uiw-tmx-x-tick" data-time-start>\u221217s</span>
              <span class="uiw-tmx-x-tick" data-time-mid>\u22129s</span>
              <span class="uiw-tmx-x-tick">Now</span>
            </div>
          </div>
        </div>

        <div class="uiw-tmx-summary" aria-label="Window summary">
          <div class="uiw-tmx-stat">
            <span class="uiw-tmx-stat-label">AVERAGE</span>
            <span class="uiw-tmx-stat-val" data-avg>0.0</span>
          </div>
          <div class="uiw-tmx-stat">
            <span class="uiw-tmx-stat-label">PEAK</span>
            <span class="uiw-tmx-stat-val" data-peak>0.0</span>
          </div>
          <div class="uiw-tmx-stat">
            <span class="uiw-tmx-stat-label">FLOOR</span>
            <span class="uiw-tmx-stat-val" data-floor>0.0</span>
          </div>
        </div>

        <div class="uiw-tmx-controls">
          <div class="uiw-tmx-seg" role="group" aria-label="Sound environment scenario">
            <button type="button" class="uiw-tmx-seg-btn" data-scenario="quiet" aria-pressed="${state.scenario === "quiet"}">Quiet</button>
            <button type="button" class="uiw-tmx-seg-btn" data-scenario="studio" aria-pressed="${state.scenario === "studio"}">Studio</button>
            <button type="button" class="uiw-tmx-seg-btn" data-scenario="live" aria-pressed="${state.scenario === "live"}">Live</button>
          </div>
          <div class="uiw-tmx-actions">
            <button type="button" class="uiw-tmx-pause" data-pause aria-pressed="false">${PAUSE_ICON}<span>Pause</span></button>
            <button type="button" class="uiw-tmx-reset" data-reset>Reset</button>
          </div>
        </div>`;
      container.appendChild(root);

      const dbEl = root.querySelector("[data-db]");
      const subEl = root.querySelector("[data-sub]");
      const subTextEl = root.querySelector("[data-sub-text]");
      const backBtn = root.querySelector("[data-back-live]");
      const pauseBtn = root.querySelector("[data-pause]");
      const resetBtn = root.querySelector("[data-reset]");
      const avgEl = root.querySelector("[data-avg]");
      const peakEl = root.querySelector("[data-peak]");
      const floorEl = root.querySelector("[data-floor]");
      const chartEl = root.querySelector("[data-chart]");
      const svg = root.querySelector("[data-svg]");
      const timeStartEl = root.querySelector("[data-time-start]");
      const timeMidEl = root.querySelector("[data-time-mid]");
      const segBtns = Array.from(root.querySelectorAll("[data-scenario]"));

      function applyStyleVars() {
        root.dataset.accent = state.accent;
        root.style.setProperty("--tmx-dur", `${state.duration}ms`);
      }

      function colX(index) {
        return PLOT_X0 + (state.density > 1 ? (index / (state.density - 1)) * PLOT_W : PLOT_W * 0.5);
      }

      function colFromClientX(clientX) {
        const rect = svg.getBoundingClientRect();
        if (!rect.width) return state.density - 1;
        const vx = ((clientX - rect.left) / rect.width) * VB_W;
        const ratio = clamp((vx - PLOT_X0) / PLOT_W, 0, 1);
        return Math.round(ratio * (state.density - 1));
      }

      /* Omit volatile per-tick dB while streaming live so workbench state never drifts from card readout */
      function summaryText() {
        const samples = model.getSamples();
        const st = model.stats();
        const scenLabel = SCENARIOS[state.scenario].label;
        if (state.inspectedIdx !== null && samples[state.inspectedIdx]) {
          const s = samples[state.inspectedIdx];
          return `Snapshot ${formatAge(s.ageSec)} (${s.db.toFixed(1)} dB) · ${scenLabel} · ${state.density} cols · ${state.accent}`;
        }
        if (state.paused) {
          return `Paused (${st.latest.toFixed(1)} dB) · ${scenLabel} · ${state.density} cols · ${state.accent}`;
        }
        return `Live (${state.interval}ms) · ${scenLabel} · ${state.density} cols · ${state.accent}`;
      }

      function cancelNumericRaf() {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function animateDbTo(targetDb, immediate) {
        cancelNumericRaf();
        if (immediate || ctx.isReducedMotion() || Math.abs(targetDb - displayDb) < 0.04) {
          displayDb = targetDb;
          dbEl.textContent = displayDb.toFixed(1);
          return;
        }
        const fromVal = displayDb;
        const startTs = performance.now();
        const dur = state.duration;
        function stepFrame(now) {
          const t = clamp((now - startTs) / dur, 0, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          displayDb = fromVal + (targetDb - fromVal) * eased;
          dbEl.textContent = displayDb.toFixed(1);
          if (t < 1) {
            rafId = window.requestAnimationFrame(stepFrame);
          } else {
            displayDb = targetDb;
            dbEl.textContent = targetDb.toFixed(1);
            rafId = 0;
          }
        }
        rafId = window.requestAnimationFrame(stepFrame);
      }

      /* Lightweight hero readout sync — shared by full ticks and decoupled hover preview */
      function syncHeroReadout(animate) {
        const samples = model.getSamples();
        if (!samples.length) return;
        if (state.inspectedIdx !== null && samples[state.inspectedIdx]) {
          const s = samples[state.inspectedIdx];
          const elev = s.db > 70;
          animateDbTo(s.db, !animate);
          subTextEl.textContent = `Snapshot ${formatAge(s.ageSec)} \u00b7 ${s.db.toFixed(1)} dB${elev ? " \u00b7 >70 dB demo" : ""}`;
          subEl.classList.toggle("is-elevated", elev);
          subEl.classList.add("is-inspect");
          subEl.classList.remove("is-preview");
          root.classList.toggle("is-elevated-focus", elev);
        } else if (state.hoverIdx !== null && samples[state.hoverIdx]) {
          const s = samples[state.hoverIdx];
          const elev = s.db > 70;
          animateDbTo(s.db, true);
          subTextEl.textContent = `Preview ${formatAge(s.ageSec)} \u00b7 ${s.db.toFixed(1)} dB${elev ? " \u00b7 >70 dB demo" : " \u00b7 Click to freeze"}`;
          subEl.classList.toggle("is-elevated", elev);
          subEl.classList.remove("is-inspect");
          subEl.classList.add("is-preview");
          root.classList.toggle("is-elevated-focus", elev);
        } else {
          const s = samples[samples.length - 1];
          const b = bandInfo(s.db);
          animateDbTo(s.db, !animate);
          subTextEl.textContent = state.paused ? `Paused \u00b7 ${b.label}` : b.label;
          subEl.classList.toggle("is-elevated", b.elevated);
          subEl.classList.remove("is-inspect", "is-preview");
          root.classList.toggle("is-elevated-focus", b.elevated);
        }
      }

      /* Lightweight cursor-only update so mouse hover never rewrites the dot grid */
      function updateHoverCursor() {
        if (!cursorLine) return;
        const cursorCol = state.inspectedIdx !== null ? state.inspectedIdx : state.hoverIdx;
        if (cursorCol !== null) {
          const cx = colX(cursorCol).toFixed(1);
          cursorLine.setAttribute("x1", cx);
          cursorLine.setAttribute("x2", cx);
          cursorLine.classList.toggle("is-visible", state.inspectedIdx !== null);
          cursorLine.classList.toggle("is-hover", state.inspectedIdx === null && state.hoverIdx !== null);
        } else {
          cursorLine.classList.remove("is-visible", "is-hover");
        }
      }

      function buildSvgGrid() {
        svg.innerHTML = "";
        dotCols = [];
        const eR = emptyRadiusForDensity(state.density).toFixed(2);

        svg.appendChild(
          svgEl("line", {
            x1: 2,
            y1: THRESHOLD_Y,
            x2: VB_W - 2,
            y2: THRESHOLD_Y,
            class: "uiw-tmx-threshold"
          })
        );

        cursorLine = svgEl("line", {
          x1: colX(state.density - 1),
          y1: 4,
          x2: colX(state.density - 1),
          y2: VB_H - 4,
          class: "uiw-tmx-cursor"
        });
        svg.appendChild(cursorLine);

        const dotsGroup = svgEl("g", {});
        for (let c = 0; c < state.density; c++) {
          const cx = colX(c);
          const colDots = [];
          for (let r = 1; r <= ROWS; r++) {
            const dot = svgEl("circle", {
              cx: cx.toFixed(1),
              cy: rowY(r).toFixed(1),
              r: eR,
              class: "uiw-tmx-dot",
              "data-tier": "empty"
            });
            dotsGroup.appendChild(dot);
            colDots.push(dot);
          }
          dotCols.push(colDots);
        }
        svg.appendChild(dotsGroup);

        const hitStep = state.density > 1 ? PLOT_W / (state.density - 1) : PLOT_W;
        const hitGroup = svgEl("g", {});
        for (let c = 0; c < state.density; c++) {
          const cx = colX(c);
          hitGroup.appendChild(
            svgEl("rect", {
              x: (cx - hitStep * 0.5).toFixed(1),
              y: 0,
              width: hitStep.toFixed(1),
              height: VB_H,
              class: "uiw-tmx-hit",
              "data-col": c
            })
          );
        }
        svg.appendChild(hitGroup);

        chartEl.setAttribute("aria-valuemax", String(state.density));
      }

      function updateChartAria() {
        const samples = model.getSamples();
        const idx = state.inspectedIdx !== null ? state.inspectedIdx : samples.length - 1;
        const s = samples[idx];
        chartEl.setAttribute("aria-valuemax", String(samples.length));
        chartEl.setAttribute("aria-valuenow", String(idx + 1));
        if (s) {
          const prefix = state.inspectedIdx !== null ? `Snapshot ${formatAge(s.ageSec)}` : "Live latest";
          chartEl.setAttribute("aria-valuetext", `${prefix}: ${s.db.toFixed(1)} dB`);
        }
      }

      function renderVisuals() {
        const samples = model.getSamples();
        const st = model.stats();
        const baseR = dotRadiusForDensity(state.density);
        const baseRStr = baseR.toFixed(2);
        const peakRStr = (baseR + 0.35).toFixed(2);
        const emptyRStr = emptyRadiusForDensity(state.density).toFixed(2);

        for (let c = 0; c < samples.length; c++) {
          const top = activeRowsForDb(samples[c].db);
          const isSelected = state.inspectedIdx !== null && c === state.inspectedIdx;
          const isLead = state.inspectedIdx === null && c === samples.length - 1;
          const isDim = state.inspectedIdx !== null && !isSelected;
          const lowCap = Math.floor((top - 1) / 2);

          const colDots = dotCols[c];
          if (!colDots) continue;
          for (let r = 1; r <= ROWS; r++) {
            const dot = colDots[r - 1];
            let tier = "empty";
            let rad = emptyRStr;
            if (r <= top) {
              rad = baseRStr;
              if (r >= 9) {
                tier = (r === top || isSelected || isLead) ? "warn-crest" : "warn";
                if ((isSelected || isLead) && r === top) rad = peakRStr;
              } else if (isSelected || isLead) {
                tier = r === top ? "focus-crest" : "focus-safe";
                if (r === top) rad = peakRStr;
              } else if (r === top) {
                tier = "safe-crest";
              } else if (top >= 3 && r <= lowCap) {
                tier = "safe-low";
              } else {
                tier = "safe-mid";
              }
            }
            dot.setAttribute("data-tier", tier);
            dot.setAttribute("r", rad);
            if (isDim && r <= top) dot.setAttribute("data-dim", "true");
            else dot.removeAttribute("data-dim");
          }
        }

        updateHoverCursor();

        if (samples.length) {
          timeStartEl.textContent = formatAxisAge(samples[0].ageSec);
          timeMidEl.textContent = formatAxisAge(samples[Math.floor((samples.length - 1) * 0.5)].ageSec);
        }

        root.classList.toggle("is-paused", state.paused);
        root.classList.toggle("is-inspecting", state.inspectedIdx !== null);
        root.classList.toggle("is-elevated-live", st.latest > 70);
        root.classList.toggle("is-has-elevated", st.elevatedCount > 0);

        syncHeroReadout(state.hoverIdx === null);

        avgEl.textContent = st.avg.toFixed(1);
        peakEl.textContent = st.peak.toFixed(1);
        floorEl.textContent = st.floor.toFixed(1);

        if (lastPausedUi !== state.paused) {
          lastPausedUi = state.paused;
          pauseBtn.setAttribute("aria-pressed", String(state.paused));
          pauseBtn.innerHTML = `${state.paused ? PLAY_ICON : PAUSE_ICON}<span>${state.paused ? "Resume" : "Pause"}</span>`;
        }
        segBtns.forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.dataset.scenario === state.scenario));
        });
      }

      function stopTicker() {
        if (intervalId !== null) {
          ctx.clearInterval(intervalId);
          intervalId = null;
        }
      }

      function startTicker() {
        stopTicker();
        intervalId = ctx.setInterval(() => {
          /* Snapshot freeze during inspection & Pause halt; NEVER emitState inside periodic tick */
          if (state.paused || state.inspectedIdx !== null) return;
          model.tick();
          renderVisuals();
        }, state.interval);
      }

      function setInspect(idx, shouldEmit) {
        const clamped = clamp(idx, 0, state.density - 1);
        state.inspectedIdx = clamped;
        state.hoverIdx = null;
        renderVisuals();
        updateChartAria();
        if (shouldEmit) ctx.emitState(summaryText());
      }

      function clearInspect(opts) {
        const resumeLive = Boolean(opts && opts.resumeLive);
        state.inspectedIdx = null;
        if (resumeLive) state.paused = false;
        renderVisuals();
        updateChartAria();
        if (!opts || opts.emit !== false) ctx.emitState(summaryText());
      }

      function selectScenario(nextKey, fromHost) {
        const next = normScenario(nextKey);
        state.scenario = next;
        state.inspectedIdx = null;
        state.hoverIdx = null;
        model.seed(next, state.density, state.resetCount);
        renderVisuals();
        updateChartAria();
        if (!fromHost) ctx.syncParam("scenario", next);
        ctx.emitState(summaryText());
      }

      function resetMonitor(fromHost) {
        state.resetCount += 1;
        state.paused = false;
        state.inspectedIdx = null;
        state.hoverIdx = null;
        if (fromHost) {
          state.interval = normInterval(ctx.params.interval);
          state.density = normDensity(ctx.params.density);
          state.scenario = normScenario(ctx.params.scenario);
          state.duration = normDuration(ctx.params.duration);
          state.accent = normAccent(ctx.params.accent);
        }
        applyStyleVars();
        model.setIntervalMs(state.interval);
        model.seed(state.scenario, state.density, state.resetCount);
        buildSvgGrid();
        renderVisuals();
        updateChartAria();
        startTicker();
        ctx.emitState(summaryText());
      }

      const onSegClick = (e) => {
        const btn = e.currentTarget;
        selectScenario(btn.dataset.scenario, false);
      };

      const onPauseClick = () => {
        if (state.paused) {
          state.paused = false;
          state.inspectedIdx = null;
        } else {
          state.paused = true;
        }
        renderVisuals();
        updateChartAria();
        ctx.emitState(summaryText());
      };

      const onBackClick = () => {
        clearInspect({ resumeLive: true, emit: true });
      };

      const onResetClick = () => {
        resetMonitor(false);
      };

      const onChartPointerDown = (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        try { chartEl.focus({ preventScroll: true }); } catch (_) {}
        const col = colFromClientX(e.clientX);
        drag = {
          id: e.pointerId,
          startCol: col,
          moved: false,
          wasSelected: state.inspectedIdx === col
        };
        try { chartEl.setPointerCapture(e.pointerId); } catch (_) {}
        setInspect(col, false);
      };

      const onChartPointerMove = (e) => {
        const col = colFromClientX(e.clientX);
        if (drag && drag.id === e.pointerId) {
          if (col !== drag.startCol) drag.moved = true;
          if (col !== state.inspectedIdx) {
            setInspect(col, false);
          }
        } else if (!drag && e.pointerType === "mouse" && state.inspectedIdx === null && col !== state.hoverIdx) {
          state.hoverIdx = col;
          updateHoverCursor();
          syncHeroReadout(false);
        }
      };

      function finishDrag(e, cancelled) {
        if (!drag || drag.id !== e.pointerId) return;
        const cur = drag;
        drag = null;
        try {
          if (chartEl.hasPointerCapture && chartEl.hasPointerCapture(e.pointerId)) {
            chartEl.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
        if (!cancelled && !cur.moved && cur.wasSelected) {
          clearInspect({ emit: true });
          return;
        }
        updateChartAria();
        ctx.emitState(summaryText());
      }

      const onChartPointerUp = (e) => finishDrag(e, false);
      const onChartPointerCancel = (e) => finishDrag(e, true);
      const onChartPointerLeave = () => {
        if (!drag && state.hoverIdx !== null) {
          state.hoverIdx = null;
          updateHoverCursor();
          syncHeroReadout(true);
        }
      };
      const onChartFocus = () => updateChartAria();

      const onChartKeyDown = (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = state.inspectedIdx === null ? Math.max(0, state.density - 2) : Math.max(0, state.inspectedIdx - 1);
          setInspect(next, true);
        } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          const next = state.inspectedIdx === null ? state.density - 1 : Math.min(state.density - 1, state.inspectedIdx + 1);
          setInspect(next, true);
        } else if (e.key === "Home") {
          e.preventDefault();
          setInspect(0, true);
        } else if (e.key === "End") {
          e.preventDefault();
          setInspect(state.density - 1, true);
        } else if (e.key === "Escape" && state.inspectedIdx !== null) {
          e.preventDefault();
          clearInspect({ emit: true });
        }
      };

      const onRootKeyDown = (e) => {
        if (e.key === "Escape" && state.inspectedIdx !== null) {
          e.preventDefault();
          clearInspect({ emit: true });
        }
      };

      segBtns.forEach((btn) => btn.addEventListener("click", onSegClick));
      pauseBtn.addEventListener("click", onPauseClick);
      backBtn.addEventListener("click", onBackClick);
      resetBtn.addEventListener("click", onResetClick);
      chartEl.addEventListener("pointerdown", onChartPointerDown);
      chartEl.addEventListener("pointermove", onChartPointerMove);
      chartEl.addEventListener("pointerup", onChartPointerUp);
      chartEl.addEventListener("pointercancel", onChartPointerCancel);
      chartEl.addEventListener("pointerleave", onChartPointerLeave);
      chartEl.addEventListener("focus", onChartFocus);
      chartEl.addEventListener("keydown", onChartKeyDown);
      root.addEventListener("keydown", onRootKeyDown);

      function cleanupAll() {
        stopTicker();
        cancelNumericRaf();
        segBtns.forEach((btn) => btn.removeEventListener("click", onSegClick));
        pauseBtn.removeEventListener("click", onPauseClick);
        backBtn.removeEventListener("click", onBackClick);
        resetBtn.removeEventListener("click", onResetClick);
        chartEl.removeEventListener("pointerdown", onChartPointerDown);
        chartEl.removeEventListener("pointermove", onChartPointerMove);
        chartEl.removeEventListener("pointerup", onChartPointerUp);
        chartEl.removeEventListener("pointercancel", onChartPointerCancel);
        chartEl.removeEventListener("pointerleave", onChartPointerLeave);
        chartEl.removeEventListener("focus", onChartFocus);
        chartEl.removeEventListener("keydown", onChartKeyDown);
        root.removeEventListener("keydown", onRootKeyDown);
      }

      ctx.onCleanup(cleanupAll);

      applyStyleVars();
      buildSvgGrid();
      renderVisuals();
      updateChartAria();
      startTicker();
      ctx.emitState(summaryText());

      return {
        getStateSummary: summaryText,
        setParam(key, val) {
          if (key === "interval") {
            state.interval = normInterval(val);
            model.setIntervalMs(state.interval);
            renderVisuals();
            updateChartAria();
            startTicker();
          } else if (key === "density") {
            const prevLen = state.density;
            const nextLen = normDensity(val);
            if (nextLen !== prevLen) {
              if (state.inspectedIdx !== null) {
                const offsetFromEnd = prevLen - 1 - state.inspectedIdx;
                state.inspectedIdx = clamp(nextLen - 1 - offsetFromEnd, 0, nextLen - 1);
              }
              state.hoverIdx = null;
              state.density = nextLen;
              model.resize(nextLen);
              buildSvgGrid();
              renderVisuals();
              updateChartAria();
            }
          } else if (key === "scenario") {
            selectScenario(val, true);
            return;
          } else if (key === "duration") {
            state.duration = normDuration(val);
            applyStyleVars();
          } else if (key === "accent") {
            state.accent = normAccent(val);
            applyStyleVars();
          }
          ctx.emitState(summaryText());
        },
        reset() {
          resetMonitor(true);
        },
        destroy() {
          cleanupAll();
        }
      };
    }
  });
})();
