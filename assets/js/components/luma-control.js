/* Motion Lab Component — Luma Control (Ambient Architectural Light Dimmer)
 * Optical Engine: Perceptual OKLab/OKLCH Kelvin interpolation with hue-preserving sRGB gamut mapping
 * and 7 decoupled material/light layers (base material, light color, intensity, specular rim, ambient reflection, contact shadow, ink/scale).
 */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  let seq = 0;

  /* --- Perceptual OKLCH / OKLab Color Engine (Zero-Dep, 100% sRGB Gamut-Safe Fallback) --- */
  function oklchToOklab(L, C, hDeg) {
    const h = (hDeg * Math.PI) / 180;
    return [L, C * Math.cos(h), C * Math.sin(h)];
  }

  function oklabToLinearSrgb(L, a, b) {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_;
    const m = m_ * m_ * m_;
    const s = s_ * s_ * s_;
    return [
      +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
    ];
  }

  function inSrgbGamut(rgb) {
    return rgb[0] >= -0.0005 && rgb[0] <= 1.0005 &&
      rgb[1] >= -0.0005 && rgb[1] <= 1.0005 &&
      rgb[2] >= -0.0005 && rgb[2] <= 1.0005;
  }

  function encodeSrgb(c) {
    const x = Math.max(0, Math.min(1, c));
    return Math.round((x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255);
  }

  /* Hue-preserving chroma scaling guarantees clean in-gamut RGB without clipping hue drift */
  function fitOklabToRgbTriplet(L, a, b) {
    let ca = a;
    let cb = b;
    let lin = oklabToLinearSrgb(L, ca, cb);
    if (!inSrgbGamut(lin)) {
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) * 0.5;
        if (inSrgbGamut(oklabToLinearSrgb(L, a * mid, b * mid))) lo = mid;
        else hi = mid;
      }
      ca = a * lo;
      cb = b * lo;
      lin = oklabToLinearSrgb(L, ca, cb);
    }
    return `${encodeSrgb(lin[0])}, ${encodeSrgb(lin[1])}, ${encodeSrgb(lin[2])}`;
  }

  function compileStops(rawStops) {
    return rawStops.map((s) => ({
      k: s.k,
      core: oklchToOklab(s.core[0], s.core[1], s.core[2]),
      mid: oklchToOklab(s.mid[0], s.mid[1], s.mid[2]),
      tail: oklchToOklab(s.tail[0], s.tail[1], s.tail[2]),
      wash: oklchToOklab(s.wash[0], s.wash[1], s.wash[2]),
      rim: oklchToOklab(s.rim[0], s.rim[1], s.rim[2]),
      tick: oklchToOklab(s.tick[0], s.tick[1], s.tick[2])
    }));
  }

  /* Emissive Optics (Optical Graphite & Mineral Silver dark gunmetal optical channel):
   * Deep translucent burnished amber / optical quartz / pure cerulean origin -> luminous body -> incandescent near-white leading front.
   * Pure 4500K neutral anchor (C<=0.005) and optical blue H=242..247 (zero baby-pink blue or gray-purple drift). */
  const EMISSIVE_STOPS = compileStops([
    { k: 2400, core: [0.968, 0.024, 79], mid: [0.740, 0.126, 67], tail: [0.510, 0.112, 54], wash: [0.760, 0.112, 66], rim: [0.978, 0.018, 79], tick: [0.780, 0.116, 67] },
    { k: 3200, core: [0.980, 0.017, 84], mid: [0.795, 0.102, 73], tail: [0.570, 0.100, 61], wash: [0.810, 0.088, 72], rim: [0.985, 0.012, 83], tick: [0.820, 0.094, 73] },
    { k: 3500, core: [0.984, 0.012, 85], mid: [0.820, 0.078, 76], tail: [0.600, 0.080, 66], wash: [0.835, 0.068, 76], rim: [0.988, 0.009, 84], tick: [0.845, 0.072, 76] },
    { k: 4500, core: [0.994, 0.002, 85], mid: [0.835, 0.005, 85], tail: [0.600, 0.004, 85], wash: [0.880, 0.004, 85], rim: [0.995, 0.002, 85], tick: [0.880, 0.005, 85] },
    { k: 5600, core: [0.982, 0.014, 238], mid: [0.765, 0.088, 243], tail: [0.545, 0.104, 246], wash: [0.780, 0.078, 244], rim: [0.988, 0.008, 242], tick: [0.800, 0.082, 244] },
    { k: 6000, core: [0.978, 0.018, 239], mid: [0.740, 0.102, 244], tail: [0.515, 0.120, 247], wash: [0.760, 0.088, 245], rim: [0.984, 0.011, 243], tick: [0.780, 0.094, 245] }
  ]);

  /* Porcelain Light Optics (Milled Neutral Shaded Porcelain Cavity #cac9c4..#dfded9):
   * Preserves authentic tonal depth for warm/cool light while keeping 4500K frosted pearl strictly brighter than the shaded recess (L>=0.905). */
  const PORCELAIN_STOPS = compileStops([
    { k: 2400, core: [0.974, 0.022, 82], mid: [0.785, 0.118, 69], tail: [0.610, 0.128, 56], wash: [0.820, 0.096, 68], rim: [0.986, 0.012, 78], tick: [0.580, 0.115, 58] },
    { k: 3200, core: [0.982, 0.015, 85], mid: [0.825, 0.095, 74], tail: [0.655, 0.108, 63], wash: [0.855, 0.074, 72], rim: [0.990, 0.009, 82], tick: [0.560, 0.098, 64] },
    { k: 3500, core: [0.986, 0.010, 85], mid: [0.862, 0.064, 77], tail: [0.735, 0.076, 68], wash: [0.888, 0.052, 76], rim: [0.992, 0.007, 84], tick: [0.550, 0.078, 68] },
    { k: 4500, core: [0.996, 0.001, 85], mid: [0.958, 0.002, 85], tail: [0.905, 0.003, 85], wash: [0.955, 0.002, 85], rim: [0.998, 0.001, 85], tick: [0.460, 0.005, 85] },
    { k: 5600, core: [0.982, 0.014, 236], mid: [0.795, 0.080, 242], tail: [0.625, 0.104, 245], wash: [0.845, 0.056, 243], rim: [0.992, 0.006, 242], tick: [0.520, 0.096, 246] },
    { k: 6000, core: [0.978, 0.017, 238], mid: [0.770, 0.092, 243], tail: [0.595, 0.118, 246], wash: [0.825, 0.066, 244], rim: [0.990, 0.008, 243], tick: [0.500, 0.108, 247] }
  ]);

  /* Mineral Silver tick accent stays dark-legible on bead-blasted aluminum while beam uses crisp emissive gunmetal optics */
  const SILVER_TICK_STOPS = PORCELAIN_STOPS;

  function lerpLab(a, b, t) {
    return fitOklabToRgbTriplet(
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    );
  }

  function sampleStops(stops, tempK) {
    const k = Math.max(2400, Math.min(6000, numOr(tempK, 3200)));
    let lo = stops[0];
    let hi = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) {
      if (k >= stops[i].k && k <= stops[i + 1].k) {
        lo = stops[i];
        hi = stops[i + 1];
        break;
      }
    }
    const t = Math.max(0, Math.min(1, (k - lo.k) / Math.max(1, hi.k - lo.k)));
    return { lo, hi, t };
  }

  function kelvinPalette(tempK, finishMode) {
    const isLightCavity = finishMode === "porcelain";
    const stops = isLightCavity ? PORCELAIN_STOPS : EMISSIVE_STOPS;
    const { lo, hi, t } = sampleStops(stops, tempK);
    const tickSample = finishMode === "silver" ? sampleStops(SILVER_TICK_STOPS, tempK) : { lo, hi, t };
    return {
      core: lerpLab(lo.core, hi.core, t),
      mid: lerpLab(lo.mid, hi.mid, t),
      tail: lerpLab(lo.tail, hi.tail, t),
      wash: lerpLab(lo.wash, hi.wash, t),
      rim: lerpLab(lo.rim, hi.rim, t),
      tick: lerpLab(tickSample.lo.tick, tickSample.hi.tick, tickSample.t)
    };
  }

  function statusLabel(val, isDisabled) {
    if (isDisabled) return "Locked";
    if (val <= 0) return "Light off";
    return "Light on";
  }

  function moodLabel(val, isDisabled) {
    if (isDisabled) return "Locked";
    if (val <= 0) return "Off";
    if (val <= 24) return "Nightlight";
    if (val <= 58) return "Ambient";
    if (val <= 88) return "Studio";
    return "Full";
  }

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function formatKelvin(tempK) {
    return `${Math.round(numOr(tempK, 3200)).toLocaleString("en-US")} K`;
  }

  /* Architectural smooth-out deceleration curve matching --ml-ease-smooth-out */
  function easeSmoothOut(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  /* Inline fallback only when MotionLabPrimitives is absent */
  function fallbackAttachRange(inputEl, trackEl, opts) {
    const min = opts.min;
    const max = opts.max;
    const step = opts.step;
    const largeStep = opts.largeStep;
    const clamp = (v) => Math.max(min, Math.min(max, Math.round((v - min) / step) * step + min));
    const fromX = (x) => {
      const r = (opts.measureEl || trackEl).getBoundingClientRect();
      const ratio = r.width > 0 ? Math.max(0, Math.min(1, (x - r.left) / r.width)) : 0;
      return clamp(min + ratio * (max - min));
    };
    let pid = null;
    let sx = 0;
    let drag = false;
    const down = (e) => {
      if (inputEl.disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      pid = e.pointerId;
      sx = e.clientX;
      drag = false;
      try { trackEl.setPointerCapture(e.pointerId); } catch (_) {}
      try { inputEl.focus({ preventScroll: true }); } catch (_) {}
      if (opts.onFocusVisibleChange) opts.onFocusVisibleChange(false);
      const tv = fromX(e.clientX);
      if (opts.onDragStart) opts.onDragStart(tv);
      if (e.pointerType === "touch") {
        drag = true;
        inputEl.value = String(tv);
        if (opts.onInput) opts.onInput(tv, { mode: "drag" });
      }
    };
    const move = (e) => {
      if (pid !== e.pointerId || inputEl.disabled) return;
      if (!drag && Math.abs(e.clientX - sx) >= 3) drag = true;
      if (!drag) return;
      const nv = fromX(e.clientX);
      inputEl.value = String(nv);
      if (opts.onInput) opts.onInput(nv, { mode: "drag" });
    };
    const end = (e, cancel) => {
      if (pid !== e.pointerId) return;
      const wasDrag = drag;
      pid = null;
      drag = false;
      try { if (trackEl.hasPointerCapture && trackEl.hasPointerCapture(e.pointerId)) trackEl.releasePointerCapture(e.pointerId); } catch (_) {}
      if (cancel || inputEl.disabled) {
        if (opts.onCancel) opts.onCancel({ cancelled: cancel, disabled: Boolean(inputEl.disabled) });
        return;
      }
      const fv = fromX(e.clientX);
      inputEl.value = String(fv);
      if (!wasDrag) {
        if (opts.onInput) opts.onInput(fv, { mode: "click" });
        if (opts.onCommit) opts.onCommit(fv, { mode: "click" });
      } else if (opts.onCommit) {
        opts.onCommit(fv, { mode: "drag-end" });
      }
    };
    const up = (e) => end(e, false);
    const cancel = (e) => end(e, true);
    const key = (e) => {
      if (inputEl.disabled) return;
      const cur = clamp(Number(inputEl.value));
      let next = null;
      const d = e.shiftKey ? largeStep : step;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = clamp(cur + d);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = clamp(cur - d);
      else if (e.key === "PageUp") next = clamp(cur + largeStep);
      else if (e.key === "PageDown") next = clamp(cur - largeStep);
      else if (e.key === "Home") next = min;
      else if (e.key === "End") next = max;
      if (next === null) return;
      e.preventDefault();
      if (opts.onFocusVisibleChange) opts.onFocusVisibleChange(true);
      inputEl.value = String(next);
      if (opts.onInput) opts.onInput(next, { mode: "keyboard" });
      if (opts.onCommit) opts.onCommit(next, { mode: "keyboard" });
    };
    const focus = () => { if (opts.onFocusVisibleChange) opts.onFocusVisibleChange(Boolean(inputEl.matches && inputEl.matches(":focus-visible"))); };
    const blur = () => { if (opts.onFocusVisibleChange) opts.onFocusVisibleChange(false); };
    trackEl.addEventListener("pointerdown", down);
    trackEl.addEventListener("pointermove", move);
    trackEl.addEventListener("pointerup", up);
    trackEl.addEventListener("pointercancel", cancel);
    inputEl.addEventListener("keydown", key);
    inputEl.addEventListener("focus", focus);
    inputEl.addEventListener("blur", blur);
    return {
      destroy() {
        trackEl.removeEventListener("pointerdown", down);
        trackEl.removeEventListener("pointermove", move);
        trackEl.removeEventListener("pointerup", up);
        trackEl.removeEventListener("pointercancel", cancel);
        inputEl.removeEventListener("keydown", key);
        inputEl.removeEventListener("focus", focus);
        inputEl.removeEventListener("blur", blur);
      }
    };
  }

  reg.register({
    id: "luma-control",
    title: "Luma Control",
    category: "Controls",
    sourceFile: "assets/js/components/luma-control.js",
    tagline: "Architectural ambient lighting dimmer driven by directional luminous terminator, perceptual OKLab Kelvin optics, and decoupled material layers.",
    triggers: "Drag light chamber · Click track or 0/50/100 scale · Arrow / Shift+Arrow / Home / End",
    tokens: "--ml-r-24; --ml-dur-base: 250ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "value", label: "Brightness Value", type: "range", min: 0, max: 100, step: 1, unit: "%", value: 68 },
      { key: "intensity", label: "Light Intensity", type: "range", min: 40, max: 140, step: 5, unit: "%", value: 100 },
      { key: "temperature", label: "Light Temperature", type: "range", min: 2400, max: 6000, step: 100, unit: "K", value: 3200 },
      { key: "duration", label: "Settle Duration", type: "range", min: 80, max: 500, step: 20, unit: "ms", value: 240 },
      { key: "edgeSoftness", label: "Edge Softness", type: "range", min: 0, max: 24, step: 1, unit: "px", value: 6 },
      {
        key: "disabled",
        label: "Control State",
        type: "select",
        value: "false",
        options: [
          { value: "false", label: "Interactive" },
          { value: "true", label: "Disabled (Locked)" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Slider (shared pointer-capture drag + keyboard/ARIA behavior via MotionLabPrimitives.attachRangeBehavior)",
        "Detail workbench shell reuses Button, Badge, Card Surface, Slider, and Select tokens"
      ],
      semanticTokens: [
        "--ml-color-bg",
        "--ml-color-focus",
        "--ml-font-sans",
        "--ml-text-title-size",
        "--ml-text-title-track",
        "--ml-space-3",
        "--ml-r-4",
        "--ml-r-24",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-dur-base",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Layer 1 Base Material: --luma-chassis / --luma-cavity-top/mid/bot (Warm Porcelain, Optical Graphite, Bead-Blasted Mineral Silver)",
        "Layer 2-3 Light Optics: --luma-core-rgb / --luma-mid-rgb / --luma-tail-rgb / --luma-beam-*-a (layered OKLab/OKLCH 2400K-6000K ramp)",
        "Layer 4 Specular Rim: --luma-rim-rgb / --luma-rim-a / --luma-rim-peak (directional illuminated edge highlight)",
        "Layer 5 Ambient Reflection: --luma-wash-rgb / --luma-wash-scale / --luma-wash-x / --luma-wash-a (localized surface bounce)",
        "Layer 6-7 Contact Shadow & Scale Ink: --luma-contact-shadow / --luma-cavity-shadow / --luma-ink* / 41-tick 3-tier vernier tokens"
      ],
      runtimeDependencies: [
        "assets/js/primitives.js (optional shared range behavior inside Motion Lab; zero external dependencies in standalone export)"
      ]
    },
    designNotes: {
      problem: "Standard range sliders look like flat progress bars, while overly pale color-corrected fills lose optical depth, materiality, and visual focus.",
      states: [
        "Off (0%) — Beam, terminator filament glow, specular rim, and localized bounce extinguish cleanly; recessed aperture rests quiet in matte Porcelain, Optical Graphite, or Mineral Silver.",
        "Nightlight (1%–24%) — Intimate localized light core on the left aperture with subdued local reflection across early ticks.",
        "Ambient (25%–58%) — Balanced tonal ramp from translucent amber/quartz/cerulean origin through luminous body to bright leading front.",
        "Studio (59%–88%) — Sculptural regular-weight numeric focal point paired with rich layered light field and responsive 3-tier vernier ticks.",
        "Full (89%–100%) — Full-span illumination where the leading terminator blends cleanly into the concentric right aperture curve.",
        "Disabled (Locked) — Native disabled input with desaturated optics, Locked footer indicator, and blocked pointer/keyboard interaction."
      ],
      motionPrinciple: "Direct manipulation runs at 0ms latency using pointer capture so the luminous terminator tracks cursor and finger motion immediately. Discrete clicks and keyboard steps settle via an interruptible requestAnimationFrame smooth-out curve while perceptual OKLab/OKLCH interpolation preserves rich warm amber, clean optical silver-white, and crisp optical blue across 2400K–6000K. Reduced Motion collapses settle transitions to 0ms.",
      useWhen: [
        "Ambient room lighting, architectural studio dimmers, display luminance, or tactile continuous hardware controls.",
        "Hero product surfaces where optical materiality, fine scale calibration, and clear numeric hierarchy anchor the card."
      ],
      avoidWhen: [
        "Compact inline table cells or narrow toolbars lacking breathing room for a recessed aperture and vernier scale.",
        "Arbitrary unbounded numeric inputs where direct keyboard typing is faster than tactile dimming."
      ],
      decisions: [
        "Slimmed aperture height to 50px with a 4px milled housing recess and concentric 14px -> 10px radii so the slot reads as a precision optical instrument rather than a chunky progress bar.",
        "Elevated numeric display to 40px Regular weight (tabular-nums) with a quiet 17px percent unit and reduced technical clutter to a calm footer.",
        "Upgraded to a 41-tick 3-tier vernier scale (major 0/50/100, secondary every 10%, micro every 2.5%) precisely aligned to the inner optical cavity and dynamically tinted by brightness and Kelvin.",
        "Restored authentic OKLab tonal depth across beam origin, body, and incandescent leading edge while adding credible directional tonal modeling to bead-blasted Mineral Silver."
      ],
      accessibility: [
        "Backed by a native <input type='range' min='0' max='100' step='1'> announcing live aria-valuetext (percentage, state, and Kelvin).",
        "Full keyboard navigation: ArrowLeft/Right/Up/Down (±1%), Shift+Arrow or PageUp/PageDown (±10%), Home (0%), End (100%), plus focusable 0 / 50 / 100 scale markers.",
        "Independent text and scale ink tokens maintain >= 5.6:1 contrast across Porcelain, Optical Graphite, and Mineral Silver.",
        "Honors prefers-reduced-motion: reduce and workbench Reduced Motion toggles in both CSS and JS animation loops."
      ]
    },
    getExportCode(p) {
      const initVal = Math.max(0, Math.min(100, Math.round(numOr(p.value, 68))));
      const intensity = Math.max(40, Math.min(140, numOr(p.intensity, 100)));
      const temperature = Math.max(2400, Math.min(6000, numOr(p.temperature, 3200)));
      const duration = Math.max(80, Math.min(500, numOr(p.duration, 240)));
      const edgeSoftness = Math.max(0, Math.min(24, numOr(p.edgeSoftness, 6)));
      const disabled = String(p.disabled) === "true";

      const ticksMarkup = Array.from({ length: 41 }, (_, idx) => {
        const val = idx * 2.5;
        const tier = idx === 0 || idx === 20 || idx === 40 ? " is-major" : idx % 4 === 0 ? " is-sub" : "";
        return `      <span class="luma-tick${tier}" data-tick="${val}"></span>`;
      }).join("\n");

      const html = `<section class="luma-control${initVal === 0 ? " is-off" : ""}${disabled ? " is-disabled" : ""}" id="luma-control-demo" aria-label="Ambient light dimmer">
  <div class="luma-wash" aria-hidden="true"></div>

  <div class="luma-head">
    <div class="luma-id">
      <h2 class="luma-name">Ambient light</h2>
      <div class="luma-sub">Studio lighting</div>
    </div>
    <div class="luma-readout">
      <div class="luma-value-row" aria-live="polite">
        <span class="luma-value" data-value>${initVal}</span><span class="luma-unit">%</span>
      </div>
      <div class="luma-kelvin" data-kelvin>${formatKelvin(temperature)}</div>
    </div>
  </div>

  <div class="luma-chamber" data-chamber>
    <div class="luma-cavity" data-cavity>
      <div class="luma-beam" aria-hidden="true"></div>
      <div class="luma-terminator" aria-hidden="true">
        <span class="luma-scatter"></span>
        <span class="luma-edge"></span>
      </div>
      <div class="luma-rim" aria-hidden="true"></div>
      <span class="luma-pin" aria-hidden="true"></span>
    </div>
    <input
      type="range"
      class="luma-native"
      data-input
      min="0"
      max="100"
      step="1"
      value="${initVal}"
      aria-label="Ambient light brightness"
      aria-valuetext="${initVal} percent, ${statusLabel(initVal, disabled)}, ${formatKelvin(temperature)}"
      ${disabled ? "disabled" : ""}
    />
  </div>

  <div class="luma-scale">
    <div class="luma-ticks" aria-hidden="true">
${ticksMarkup}
    </div>
    <div class="luma-markers">
      <button type="button" class="luma-mark" data-snap="0"${disabled ? " disabled" : ""}>0</button>
      <button type="button" class="luma-mark" data-snap="50"${disabled ? " disabled" : ""}>50</button>
      <button type="button" class="luma-mark" data-snap="100"${disabled ? " disabled" : ""}>100</button>
    </div>
  </div>

  <div class="luma-foot">
    <div class="luma-mood">
      <span class="luma-dot" aria-hidden="true"></span>
      <span data-mood>${statusLabel(initVal, disabled)}</span>
    </div>
    <span class="luma-mode">Illumination</span>
  </div>
</section>`;

      const css = `/* Minimal standalone token subset + Luma Control V3 7-layer OKLab optics (zero external deps) */
:root {
  --ml-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ml-color-bg: #f6f5f1;
  --ml-color-focus: #2257f2;
  --ml-r-4: 4px;
  --ml-r-24: 24px;
  --ml-r-full: 9999px;
  --ml-dur-instant: 80ms;
  --ml-dur-quick: 150ms;
  --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
}
.luma-control {
  --luma-chassis: radial-gradient(120% 74% at 22% 0%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 62%), linear-gradient(180deg, #fbfaf7 0%, #f7f6f2 55%, #f2f1ec 100%);
  --luma-chassis-border: rgba(24, 24, 27, 0.085);
  --luma-chassis-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.98), inset 0 -1px 0 rgba(24, 24, 27, 0.035);
  --luma-cavity-top: #cac9c4;
  --luma-cavity-mid: #d6d5d0;
  --luma-cavity-bot: #dfded9;
  --luma-contact-shadow: 0 1px 2px rgba(24, 24, 27, 0.045), 0 4px 12px -4px rgba(24, 24, 27, 0.05), 0 18px 38px -16px rgba(24, 24, 27, 0.11);
  --luma-cavity-shadow: inset 0 2.5px 6px rgba(24, 24, 27, 0.16), inset 0 1px 2px rgba(24, 24, 27, 0.105), inset 0 0 0 1px rgba(24, 24, 27, 0.075), 0 1px 0 rgba(255, 255, 255, 0.96);
  --luma-aperture-frame: none;
  --luma-beam-outline: inset 0 0 0 0.75px rgba(24, 24, 27, 0.09);
  --luma-ink: #171719;
  --luma-ink-secondary: #53545c;
  --luma-ink-muted: #61626a;
  --luma-divider: rgba(24, 24, 27, 0.075);
  --luma-pin-bg: rgba(255, 255, 255, 0.98);
  --luma-pin-shadow: 0 0 0 0.75px rgba(24, 24, 27, 0.18), 0 0 8px rgba(255, 255, 255, 0.85);
  --luma-pin-off: rgba(24, 24, 27, 0.28);
  --luma-dot-border: rgba(24, 24, 27, 0.12);
  --luma-tick-off: rgba(24, 24, 27, 0.14);
  --luma-tick-sub-off: rgba(24, 24, 27, 0.23);
  --luma-tick-major-off: rgba(24, 24, 27, 0.36);
  --luma-tick-lit-alpha: 0.62;
  --luma-tick-sub-lit-alpha: 0.84;
  --luma-tick-major-lit-alpha: 0.94;
  --luma-tick-near-alpha: 1;
  --luma-tick-major-lit-color: rgba(var(--luma-tick-rgb), var(--luma-tick-major-lit-alpha));
  --luma-wash-scale: 0.48;
  --luma-wash-ry: 46%;
  --luma-wash-y: 56%;
  --luma-grain-opacity: 0.018;
  --luma-p: ${initVal}%;
  --luma-soft-px: ${edgeSoftness}px;
  --luma-core-rgb: 254, 249, 238;
  --luma-mid-rgb: 235, 189, 127;
  --luma-tail-rgb: 191, 129, 69;
  --luma-wash-rgb: 236, 198, 148;
  --luma-rim-rgb: 255, 252, 246;
  --luma-tick-rgb: 156, 103, 48;
  --luma-beam-core-a: 0.99;
  --luma-beam-mid-a: 0.96;
  --luma-beam-tail-a: 0.94;
  --luma-blade-a: 0.94;
  --luma-scatter-a: 0.28;
  --luma-wash-x: 41%;
  --luma-wash-rx: 53%;
  --luma-wash-a: 0.24;
  --luma-rim-a: 0.52;
  --luma-rim-peak: 0.96;
  --luma-pin-a: 1;
  --luma-dot-a: 1;
  position: relative;
  width: 100%;
  max-width: 416px;
  min-width: 0;
  padding: clamp(20px, 5.8%, 26px) clamp(20px, 5.8%, 26px) clamp(16px, 4.6%, 20px);
  border-radius: var(--ml-r-24);
  background: var(--luma-chassis);
  color: var(--luma-ink);
  border: 1px solid var(--luma-chassis-border);
  box-shadow: var(--luma-chassis-bevel), var(--luma-contact-shadow);
  font-family: var(--ml-font-sans);
  overflow: clip;
  isolation: isolate;
}
.luma-control::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: var(--luma-grain-opacity);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
}
.luma-wash {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 1;
  background: radial-gradient(ellipse var(--luma-wash-rx) var(--luma-wash-ry) at var(--luma-wash-x) var(--luma-wash-y), rgba(var(--luma-wash-rgb), calc(var(--luma-wash-a) * var(--luma-wash-scale))) 0%, rgba(var(--luma-wash-rgb), calc(var(--luma-wash-a) * var(--luma-wash-scale) * 0.32)) 44%, transparent 74%);
}
.luma-head { position: relative; z-index: 2; display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 22px; min-width: 0; }
.luma-id { display: flex; flex-direction: column; gap: 3px; padding-top: 2px; min-width: 0; }
.luma-name { margin: 0; font-size: 15px; font-weight: 500; line-height: 1.24; letter-spacing: -0.015em; color: var(--luma-ink); }
.luma-sub { font-size: 12.5px; font-weight: 400; line-height: 1.3; letter-spacing: -0.005em; color: var(--luma-ink-muted); }
.luma-readout { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; flex: none; }
.luma-value-row { display: inline-flex; align-items: baseline; justify-content: flex-end; line-height: 0.94; font-variant-numeric: tabular-nums; }
.luma-value { font-size: clamp(36px, 9.4vw, 41px); font-weight: 400; letter-spacing: -0.042em; font-variant-numeric: tabular-nums; color: var(--luma-ink); min-width: 2.2ch; text-align: right; }
.luma-unit { font-size: 17px; font-weight: 400; color: var(--luma-ink-muted); margin-left: 2px; }
.luma-kelvin { font-family: var(--ml-font-sans); font-size: 12px; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--luma-ink-muted); }
.luma-chamber { position: relative; z-index: 2; height: 50px; padding: 4px; border-radius: 14px; background: linear-gradient(180deg, var(--luma-cavity-top) 0%, var(--luma-cavity-mid) 44%, var(--luma-cavity-bot) 100%); box-shadow: var(--luma-cavity-shadow); cursor: ew-resize; touch-action: none; user-select: none; -webkit-user-select: none; }
.luma-chamber.is-focus-visible { box-shadow: var(--luma-cavity-shadow), 0 0 0 2px var(--ml-color-bg), 0 0 0 4px var(--ml-color-focus); }
.luma-cavity { position: relative; width: 100%; height: 100%; border-radius: 10px; overflow: hidden; isolation: isolate; }
.luma-native, .luma-native:disabled { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; background: transparent; appearance: none; }
.luma-beam { position: absolute; top: 0; bottom: 0; left: 0; width: var(--luma-p); border-radius: 10px 2.5px 2.5px 10px; pointer-events: none; overflow: hidden; background: linear-gradient(90deg, rgba(var(--luma-tail-rgb), var(--luma-beam-tail-a)) 0%, rgba(var(--luma-mid-rgb), var(--luma-beam-mid-a)) 56%, rgba(var(--luma-core-rgb), var(--luma-beam-core-a)) 92%, rgba(255, 255, 255, calc(var(--luma-beam-core-a) * 0.99)) 100%); box-shadow: var(--luma-beam-outline), inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 -1px 0 rgba(255, 255, 255, 0.14); }
.luma-beam::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0.04) 28%, transparent 58%, rgba(255, 255, 255, 0.08) 100%); }
.luma-control.is-off .luma-beam { opacity: 0; }
.luma-terminator { position: absolute; top: 0; bottom: 0; left: var(--luma-p); width: 0; pointer-events: none; }
.luma-edge { position: absolute; top: 0; bottom: 0; left: 0; width: calc(1.25px + var(--luma-soft-px) * 0.26); transform: translateX(-72%); background: linear-gradient(180deg, rgba(var(--luma-core-rgb), calc(var(--luma-blade-a) * 0.76)) 0%, rgba(255, 255, 255, var(--luma-blade-a)) 22%, rgba(255, 255, 255, var(--luma-blade-a)) 78%, rgba(var(--luma-core-rgb), calc(var(--luma-blade-a) * 0.78)) 100%); filter: blur(calc(var(--luma-soft-px) * 0.20)); }
.luma-scatter { position: absolute; top: -8%; bottom: -8%; left: 0; width: calc(8px + var(--luma-soft-px) * 1.45); transform: translateX(-18%); opacity: 0.72; background: radial-gradient(ellipse 54% 62% at 20% 50%, rgba(var(--luma-wash-rgb), var(--luma-scatter-a)) 0%, transparent 74%); }
.luma-rim { position: absolute; inset: 0; border-radius: inherit; box-shadow: var(--luma-aperture-frame); pointer-events: none; }
.luma-rim::before, .luma-rim::after { content: ""; position: absolute; left: 0; right: 0; height: 1px; }
.luma-rim::before { top: 0; background: linear-gradient(90deg, rgba(var(--luma-rim-rgb), calc(var(--luma-rim-a) * 0.72)) 0%, rgba(var(--luma-rim-rgb), var(--luma-rim-peak)) var(--luma-p), transparent calc(var(--luma-p) + 4%)); }
.luma-rim::after { bottom: 0; background: linear-gradient(90deg, rgba(var(--luma-rim-rgb), calc(var(--luma-rim-a) * 0.45)) 0%, rgba(var(--luma-rim-rgb), calc(var(--luma-rim-peak) * 0.62)) var(--luma-p), transparent calc(var(--luma-p) + 3%)); }
.luma-pin { position: absolute; top: 50%; left: clamp(2px, var(--luma-p), calc(100% - 2px)); width: 1.75px; height: calc(100% - 4px); border-radius: var(--ml-r-full); transform: translate(-50%, -50%); background: var(--luma-pin-bg); box-shadow: var(--luma-pin-shadow); opacity: var(--luma-pin-a); pointer-events: none; transition: height var(--ml-dur-quick) var(--ml-ease-smooth-out), width var(--ml-dur-quick) var(--ml-ease-smooth-out), opacity var(--ml-dur-quick) var(--ml-ease-smooth-out); }
.luma-control:not(.is-disabled) .luma-chamber:hover .luma-pin, .luma-control:not(.is-disabled) .luma-chamber.is-focus-visible .luma-pin, .luma-control.is-dragging .luma-pin { height: 100%; width: 2.25px; }
.luma-control.is-off .luma-pin { left: 5px; background: var(--luma-pin-off); box-shadow: none; height: 54%; }
.luma-scale { position: relative; z-index: 2; margin-top: 12px; display: flex; flex-direction: column; gap: 6px; }
.luma-ticks { display: flex; align-items: flex-start; justify-content: space-between; padding: 0 4px; height: 11px; }
.luma-tick { width: 1px; height: 4.5px; border-radius: 0.5px; background: var(--luma-tick-off); }
.luma-tick.is-sub { height: 7.5px; background: var(--luma-tick-sub-off); }
.luma-tick.is-major { height: 11px; background: var(--luma-tick-major-off); }
.luma-tick.is-lit { background: rgba(var(--luma-tick-rgb), var(--luma-tick-lit-alpha)); }
.luma-tick.is-sub.is-lit { background: rgba(var(--luma-tick-rgb), var(--luma-tick-sub-lit-alpha)); }
.luma-tick.is-major.is-lit { background: var(--luma-tick-major-lit-color); }
.luma-tick.is-near { background: rgba(var(--luma-tick-rgb), var(--luma-tick-near-alpha)); }
.luma-markers { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 0 4px; }
.luma-mark { appearance: none; border: 0; background: transparent; padding: 2px 4px; margin: -2px -4px; border-radius: var(--ml-r-4); font-family: var(--ml-font-sans); font-size: 11px; font-weight: 400; font-variant-numeric: tabular-nums; color: var(--luma-ink-muted); cursor: pointer; }
.luma-mark:first-child { justify-self: start; }
.luma-mark:nth-child(2) { justify-self: center; }
.luma-mark:last-child { justify-self: end; }
.luma-mark:hover:not(:disabled), .luma-mark.is-active { color: var(--luma-ink); font-weight: 500; }
.luma-mark:focus-visible { outline: 2px solid var(--ml-color-focus); outline-offset: 2px; }
.luma-mark:disabled { cursor: not-allowed; opacity: 0.5; }
.luma-foot { position: relative; z-index: 2; margin-top: 16px; padding-top: 13px; border-top: 1px solid var(--luma-divider); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.luma-mood { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; font-weight: 400; color: var(--luma-ink-secondary); }
.luma-dot { width: 6px; height: 6px; border-radius: var(--ml-r-full); background: rgba(var(--luma-tick-rgb), var(--luma-dot-a)); box-shadow: 0 0 6px rgba(var(--luma-wash-rgb), calc(var(--luma-dot-a) * 0.72)); border: 1px solid var(--luma-dot-border); }
.luma-control.is-off .luma-dot { background: transparent; box-shadow: none; border: 1.25px solid var(--luma-ink-muted); }
.luma-mode { font-size: 11.5px; font-weight: 400; color: var(--luma-ink-muted); }
.luma-control.is-disabled { opacity: 0.64; }
.luma-control.is-disabled .luma-chamber { cursor: not-allowed; filter: saturate(0.24); }
.luma-control.is-disabled .luma-pin { opacity: calc(var(--luma-pin-a) * 0.45); height: 58%; width: 1.75px; }
@media (prefers-color-scheme: dark) {
  body { background: #0d0e10; color: #f5f5f7; }
  :root { --ml-color-bg: #0d0e10; --ml-color-focus: #5e8bff; }
  .luma-control {
    --luma-chassis: radial-gradient(115% 70% at 24% 0%, rgba(255, 255, 255, 0.048) 0%, rgba(255, 255, 255, 0) 60%), linear-gradient(180deg, #1b1c1f 0%, #151619 52%, #111214 100%);
    --luma-chassis-border: rgba(255, 255, 255, 0.082);
    --luma-chassis-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.092), inset 0 -1px 0 rgba(0, 0, 0, 0.45);
    --luma-cavity-top: #060708;
    --luma-cavity-mid: #090a0c;
    --luma-cavity-bot: #0e0f12;
    --luma-contact-shadow: 0 2px 6px rgba(0, 0, 0, 0.44), 0 22px 46px -18px rgba(0, 0, 0, 0.68);
    --luma-cavity-shadow: inset 0 2.5px 7px rgba(0, 0, 0, 0.86), inset 0 1px 2px rgba(0, 0, 0, 0.70), inset 0 0 0 1px rgba(0, 0, 0, 0.65), 0 1px 0 rgba(255, 255, 255, 0.088);
    --luma-aperture-frame: inset 0 0 0 1px rgba(255, 255, 255, 0.055);
    --luma-beam-outline: inset 0 0 0 0.5px rgba(255, 255, 255, 0.06);
    --luma-ink: #f5f5f7;
    --luma-ink-secondary: #a8aab2;
    --luma-ink-muted: #8c9099;
    --luma-divider: rgba(255, 255, 255, 0.07);
    --luma-pin-bg: rgba(255, 255, 255, 0.96);
    --luma-pin-shadow: 0 0 0 0.75px rgba(0, 0, 0, 0.34), 0 0 9px rgba(var(--luma-core-rgb), 0.78);
    --luma-pin-off: rgba(245, 245, 247, 0.30);
    --luma-dot-border: rgba(255, 255, 255, 0.16);
    --luma-tick-off: rgba(245, 245, 247, 0.14);
    --luma-tick-sub-off: rgba(245, 245, 247, 0.24);
    --luma-tick-major-off: rgba(245, 245, 247, 0.36);
    --luma-tick-lit-alpha: 0.64;
    --luma-tick-sub-lit-alpha: 0.86;
    --luma-tick-major-lit-alpha: 0.96;
    --luma-tick-major-lit-color: rgba(var(--luma-core-rgb), 0.94);
    --luma-wash-scale: 0.84;
    --luma-wash-ry: 52%;
    --luma-wash-y: 56%;
    --luma-grain-opacity: 0.024;
  }
}
@media (max-width: 420px) { .luma-chamber { height: 46px; padding: 3.5px; border-radius: 13px; } .luma-cavity { border-radius: 9.5px; } .luma-beam { border-radius: 9.5px 2px 2px 9.5px; } .luma-value { font-size: 36px; } .luma-unit { font-size: 15px; } }
@media (prefers-reduced-motion: reduce) { .luma-control, .luma-control *, .luma-control *::before, .luma-control *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }`;

      const js = `(function () {
  const root = document.getElementById("luma-control-demo");
  if (!root) return;
  const cfg = {
    value: ${initVal},
    intensity: ${intensity},
    temperature: ${temperature},
    duration: ${duration},
    edgeSoftness: ${edgeSoftness},
    disabled: ${disabled ? "true" : "false"}
  };
  const toLab = (L, C, h) => { const r = h * Math.PI / 180; return [L, C * Math.cos(r), C * Math.sin(r)]; };
  const labToLin = (L, a, b) => {
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b, m_ = L - 0.1055613458 * a - 0.0638541728 * b, s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  };
  const inGamut = (c) => c[0] >= -0.0005 && c[0] <= 1.0005 && c[1] >= -0.0005 && c[1] <= 1.0005 && c[2] >= -0.0005 && c[2] <= 1.0005;
  const enc = (x) => { const v = Math.max(0, Math.min(1, x)); return Math.round((v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055) * 255); };
  const fitLab = (L, a, b) => {
    let lin = labToLin(L, a, b);
    if (!inGamut(lin)) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 14; i++) { const mid = (lo + hi) * 0.5; if (inGamut(labToLin(L, a * mid, b * mid))) lo = mid; else hi = mid; }
      lin = labToLin(L, a * lo, b * lo);
    }
    return enc(lin[0]) + ", " + enc(lin[1]) + ", " + enc(lin[2]);
  };
  const prep = (arr) => arr.map((s) => ({ k: s.k, core: toLab(...s.core), mid: toLab(...s.mid), tail: toLab(...s.tail), wash: toLab(...s.wash), rim: toLab(...s.rim), tick: toLab(...s.tick) }));
  const DARK_STOPS = prep([
    { k: 2400, core: [0.968,0.024,79], mid: [0.740,0.126,67], tail: [0.510,0.112,54], wash: [0.760,0.112,66], rim: [0.978,0.018,79], tick: [0.780,0.116,67] },
    { k: 3200, core: [0.980,0.017,84], mid: [0.795,0.102,73], tail: [0.570,0.100,61], wash: [0.810,0.088,72], rim: [0.985,0.012,83], tick: [0.820,0.094,73] },
    { k: 3500, core: [0.984,0.012,85], mid: [0.820,0.078,76], tail: [0.600,0.080,66], wash: [0.835,0.068,76], rim: [0.988,0.009,84], tick: [0.845,0.072,76] },
    { k: 4500, core: [0.994,0.002,85], mid: [0.835,0.005,85], tail: [0.600,0.004,85], wash: [0.880,0.004,85], rim: [0.995,0.002,85], tick: [0.880,0.005,85] },
    { k: 5600, core: [0.982,0.014,238], mid: [0.765,0.088,243], tail: [0.545,0.104,246], wash: [0.780,0.078,244], rim: [0.988,0.008,242], tick: [0.800,0.082,244] },
    { k: 6000, core: [0.978,0.018,239], mid: [0.740,0.102,244], tail: [0.515,0.120,247], wash: [0.760,0.088,245], rim: [0.984,0.011,243], tick: [0.780,0.094,245] }
  ]);
  const LIGHT_STOPS = prep([
    { k: 2400, core: [0.974,0.022,82], mid: [0.785,0.118,69], tail: [0.610,0.128,56], wash: [0.820,0.096,68], rim: [0.986,0.012,78], tick: [0.580,0.115,58] },
    { k: 3200, core: [0.982,0.015,85], mid: [0.825,0.095,74], tail: [0.655,0.108,63], wash: [0.855,0.074,72], rim: [0.990,0.009,82], tick: [0.560,0.098,64] },
    { k: 3500, core: [0.986,0.010,85], mid: [0.862,0.064,77], tail: [0.735,0.076,68], wash: [0.888,0.052,76], rim: [0.992,0.007,84], tick: [0.550,0.078,68] },
    { k: 4500, core: [0.996,0.001,85], mid: [0.958,0.002,85], tail: [0.905,0.003,85], wash: [0.955,0.002,85], rim: [0.998,0.001,85], tick: [0.460,0.005,85] },
    { k: 5600, core: [0.982,0.014,236], mid: [0.795,0.080,242], tail: [0.625,0.104,245], wash: [0.845,0.056,243], rim: [0.992,0.006,242], tick: [0.520,0.096,246] },
    { k: 6000, core: [0.978,0.017,238], mid: [0.770,0.092,243], tail: [0.595,0.118,246], wash: [0.825,0.066,244], rim: [0.990,0.008,243], tick: [0.500,0.108,247] }
  ]);
  const darkMQ = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const lerpLab = (a, b, t) => fitLab(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
  function palette(tempK) {
    const k = Math.max(2400, Math.min(6000, Number(tempK) || 3200));
    const stops = (darkMQ && darkMQ.matches) ? DARK_STOPS : LIGHT_STOPS;
    let lo = stops[0], hi = stops[stops.length - 1];
    for (let i = 0; i < stops.length - 1; i++) if (k >= stops[i].k && k <= stops[i + 1].k) { lo = stops[i]; hi = stops[i + 1]; break; }
    const t = Math.max(0, Math.min(1, (k - lo.k) / Math.max(1, hi.k - lo.k)));
    return { core: lerpLab(lo.core, hi.core, t), mid: lerpLab(lo.mid, hi.mid, t), tail: lerpLab(lo.tail, hi.tail, t), wash: lerpLab(lo.wash, hi.wash, t), rim: lerpLab(lo.rim, hi.rim, t), tick: lerpLab(lo.tick, hi.tick, t) };
  }
  const statusOf = (v) => cfg.disabled ? "Locked" : v <= 0 ? "Light off" : "Light on";
  const chamber = root.querySelector("[data-chamber]");
  const cavity = root.querySelector("[data-cavity]") || chamber;
  const input = root.querySelector("[data-input]");
  const valEl = root.querySelector("[data-value]");
  const moodEl = root.querySelector("[data-mood]");
  const ticks = Array.from(root.querySelectorAll("[data-tick]"));
  const snaps = Array.from(root.querySelectorAll("[data-snap]"));
  const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmtK = (k) => Math.round(k).toLocaleString("en-US") + " K";
  let targetVal = cfg.value;
  let visualVal = cfg.value;
  let rafId = 0;

  function render(v) {
    visualVal = Math.max(0, Math.min(100, v));
    const rounded = Math.round(visualVal);
    const p = palette(cfg.temperature);
    const ratio = visualVal / 100;
    const ramp = ratio <= 0 ? 0 : Math.min(1, Math.pow(ratio / 0.14, 0.72));
    const power = cfg.intensity / 100;
    const edgeFade = visualVal >= 96 ? Math.max(0, 1 - (visualVal - 96) / 4) : 1;
    const coreA = Math.min(1, ramp * (0.86 + 0.14 * ratio) * power);
    const midA = Math.min(1, ramp * (0.82 + 0.16 * ratio) * power);
    const tailA = Math.min(0.98, ramp * (0.76 + 0.20 * ratio) * power);
    const bladeA = Math.min(1, ramp * edgeFade * (0.78 + 0.22 * ratio) * power);
    const scatterA = Math.min(0.54, ramp * edgeFade * (0.14 + 0.18 * ratio) * power);
    const washA = Math.min(0.42, ramp * (0.08 + 0.24 * ratio) * power);
    const rimA = Math.min(0.72, ramp * (0.28 + 0.30 * ratio) * power);
    const rimPeak = Math.min(1, ramp * (0.66 + 0.34 * ratio) * power);

    root.style.setProperty("--luma-p", visualVal.toFixed(2) + "%");
    root.style.setProperty("--luma-soft-px", cfg.edgeSoftness + "px");
    root.style.setProperty("--luma-core-rgb", p.core);
    root.style.setProperty("--luma-mid-rgb", p.mid);
    root.style.setProperty("--luma-tail-rgb", p.tail);
    root.style.setProperty("--luma-wash-rgb", p.wash);
    root.style.setProperty("--luma-rim-rgb", p.rim);
    root.style.setProperty("--luma-tick-rgb", p.tick);
    root.style.setProperty("--luma-beam-core-a", coreA.toFixed(3));
    root.style.setProperty("--luma-beam-mid-a", midA.toFixed(3));
    root.style.setProperty("--luma-beam-tail-a", tailA.toFixed(3));
    root.style.setProperty("--luma-blade-a", bladeA.toFixed(3));
    root.style.setProperty("--luma-scatter-a", scatterA.toFixed(3));
    root.style.setProperty("--luma-wash-x", (10 + visualVal * 0.46).toFixed(1) + "%");
    root.style.setProperty("--luma-wash-rx", (22 + visualVal * 0.46).toFixed(1) + "%");
    root.style.setProperty("--luma-wash-a", washA.toFixed(3));
    root.style.setProperty("--luma-rim-a", rimA.toFixed(3));
    root.style.setProperty("--luma-rim-peak", rimPeak.toFixed(3));
    root.style.setProperty("--luma-pin-a", (rounded <= 0 ? 1 : (visualVal >= 96 ? Math.max(0, 1 - (visualVal - 96) / 3.2) : 1)).toFixed(3));
    root.style.setProperty("--luma-dot-a", (ratio > 0 ? Math.min(1, 0.52 + ratio * 0.48) : 0).toFixed(2));
    root.classList.toggle("is-off", rounded <= 0);
    valEl.textContent = String(rounded);
    const st = statusOf(rounded);
    moodEl.textContent = st;
    input.value = String(Math.round(targetVal));
    input.setAttribute("aria-valuetext", Math.round(targetVal) + " percent, " + statusOf(Math.round(targetVal)) + ", " + fmtK(cfg.temperature));
    ticks.forEach((tk) => {
      const tv = Number(tk.dataset.tick);
      const lit = rounded > 0 && tv <= visualVal + 0.2;
      const near = lit && visualVal - tv <= 7.5;
      tk.classList.toggle("is-lit", lit);
      tk.classList.toggle("is-near", near);
    });
    snaps.forEach((btn) => btn.classList.toggle("is-active", Number(btn.dataset.snap) === rounded));
  }

  function animateTo(target, durMs) {
    cancelAnimationFrame(rafId);
    const to = Math.max(0, Math.min(100, Math.round(target)));
    targetVal = to;
    input.value = String(to);
    const from = visualVal;
    const ms = reduced() ? 0 : durMs;
    if (ms <= 0 || Math.abs(to - from) < 0.05) { render(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      render(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }

  let pid = null, sx = 0, drag = false;
  const fromX = (x) => {
    const r = cavity.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (x - r.left) / Math.max(1, r.width))) * 100);
  };
  chamber.addEventListener("pointerdown", (e) => {
    if (cfg.disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    cancelAnimationFrame(rafId);
    pid = e.pointerId; sx = e.clientX; drag = e.pointerType === "touch";
    try { chamber.setPointerCapture(e.pointerId); } catch (_) {}
    try { input.focus({ preventScroll: true }); } catch (_) {}
    chamber.classList.remove("is-focus-visible");
    if (drag) { root.classList.add("is-dragging"); targetVal = fromX(e.clientX); render(targetVal); }
  });
  chamber.addEventListener("pointermove", (e) => {
    if (pid !== e.pointerId || cfg.disabled) return;
    if (!drag && Math.abs(e.clientX - sx) >= 3) { drag = true; root.classList.add("is-dragging"); }
    if (drag) { targetVal = fromX(e.clientX); render(targetVal); }
  });
  const end = (e, c) => {
    if (pid !== e.pointerId) return;
    const wasDrag = drag; pid = null; drag = false; root.classList.remove("is-dragging");
    try { if (chamber.hasPointerCapture(e.pointerId)) chamber.releasePointerCapture(e.pointerId); } catch (_) {}
    if (c || cfg.disabled) return;
    const fv = fromX(e.clientX);
    if (!wasDrag) animateTo(fv, cfg.duration);
    else { targetVal = fv; render(fv); }
  };
  chamber.addEventListener("pointerup", (e) => end(e, false));
  chamber.addEventListener("pointercancel", (e) => end(e, true));
  input.addEventListener("keydown", (e) => {
    if (cfg.disabled) return;
    const cur = Math.round(targetVal), d = e.shiftKey ? 10 : 1;
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = cur + d;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = cur - d;
    else if (e.key === "PageUp") next = cur + 10;
    else if (e.key === "PageDown") next = cur - 10;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    if (next === null) return;
    e.preventDefault();
    chamber.classList.add("is-focus-visible");
    animateTo(next, Math.min(cfg.duration, 160));
  });
  input.addEventListener("focus", () => chamber.classList.toggle("is-focus-visible", Boolean(input.matches && input.matches(":focus-visible"))));
  input.addEventListener("blur", () => chamber.classList.remove("is-focus-visible"));
  snaps.forEach((btn) => btn.addEventListener("click", () => { if (!cfg.disabled) animateTo(Number(btn.dataset.snap), cfg.duration); }));
  if (darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", () => render(visualVal));
  render(cfg.value);
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const defaultValue = 68;
      const uid = `luma-range-${++seq}`;
      const explicitFinish = (container && container.dataset && container.dataset.lumaFinish)
        ? String(container.dataset.lumaFinish).toLowerCase()
        : "";
      const state = {
        value: Math.max(0, Math.min(100, Math.round(numOr(ctx.params.value, defaultValue)))),
        visualValue: Math.max(0, Math.min(100, Math.round(numOr(ctx.params.value, defaultValue)))),
        intensity: numOr(ctx.params.intensity, 100),
        temperature: numOr(ctx.params.temperature, 3200),
        duration: numOr(ctx.params.duration, 240),
        edgeSoftness: Math.max(0, Math.min(24, numOr(ctx.params.edgeSoftness, 6))),
        disabled: String(ctx.params.disabled) === "true",
        finish: explicitFinish
      };

      const ticksHtml = Array.from({ length: 41 }, (_, idx) => {
        const val = idx * 2.5;
        const tier = idx === 0 || idx === 20 || idx === 40 ? " is-major" : idx % 4 === 0 ? " is-sub" : "";
        return `<span class="uiw-luma-tick${tier}" data-tick="${val}"></span>`;
      }).join("");

      const finishClass = state.finish ? ` uiw-luma--${state.finish}` : "";
      container.innerHTML = `
        <section class="uiw-luma${finishClass}" aria-label="Ambient light dimmer">
          <div class="uiw-luma-wash" aria-hidden="true"></div>

          <div class="uiw-luma-head">
            <div class="uiw-luma-id">
              <h3 class="uiw-luma-name">Ambient light</h3>
              <div class="uiw-luma-sub">Studio lighting</div>
            </div>
            <div class="uiw-luma-readout">
              <div class="uiw-luma-value-row" aria-live="polite">
                <span class="uiw-luma-value" data-value>68</span><span class="uiw-luma-unit">%</span>
              </div>
              <div class="uiw-luma-kelvin" data-kelvin>3,200 K</div>
            </div>
          </div>

          <div class="uiw-luma-chamber" data-chamber>
            <div class="uiw-luma-cavity" data-cavity>
              <div class="uiw-luma-beam" aria-hidden="true"></div>
              <div class="uiw-luma-terminator" aria-hidden="true">
                <span class="uiw-luma-scatter"></span>
                <span class="uiw-luma-edge"></span>
              </div>
              <div class="uiw-luma-rim" aria-hidden="true"></div>
              <span class="uiw-luma-pin" aria-hidden="true"></span>
            </div>
            <input
              id="${uid}"
              type="range"
              class="uiw-luma-native"
              data-input
              min="0"
              max="100"
              step="1"
              value="${state.value}"
              aria-label="Ambient light brightness"
            />
          </div>

          <div class="uiw-luma-scale">
            <div class="uiw-luma-ticks" aria-hidden="true">${ticksHtml}</div>
            <div class="uiw-luma-markers">
              <button type="button" class="uiw-luma-mark" data-snap="0">0</button>
              <button type="button" class="uiw-luma-mark" data-snap="50">50</button>
              <button type="button" class="uiw-luma-mark" data-snap="100">100</button>
            </div>
          </div>

          <div class="uiw-luma-foot">
            <div class="uiw-luma-mood">
              <span class="uiw-luma-dot" aria-hidden="true"></span>
              <span data-mood>Light on</span>
            </div>
            <span class="uiw-luma-mode">Illumination</span>
          </div>
        </section>
      `;

      const root = container.querySelector(".uiw-luma");
      const chamber = root.querySelector("[data-chamber]");
      const cavity = root.querySelector("[data-cavity]") || chamber;
      const input = root.querySelector("[data-input]");
      const valEl = root.querySelector("[data-value]");
      const moodEl = root.querySelector("[data-mood]");
      const kelvinEl = root.querySelector("[data-kelvin]");
      const ticks = Array.from(root.querySelectorAll("[data-tick]"));
      const snapBtns = Array.from(root.querySelectorAll("[data-snap]"));

      let rafId = 0;

      function resolveFinishMode() {
        if (state.finish === "porcelain" || state.finish === "graphite" || state.finish === "silver") {
          return state.finish;
        }
        const scopedDark = root.closest && root.closest('[data-ml-theme="dark"], [data-theme="dark"]');
        if (scopedDark) return "graphite";
        const docTheme = document.documentElement && document.documentElement.getAttribute("data-theme");
        return docTheme === "dark" ? "graphite" : "porcelain";
      }

      function cancelAnim() {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function summaryText() {
        const rounded = Math.round(state.value);
        const mood = moodLabel(rounded, state.disabled);
        return `${rounded}% · ${formatKelvin(state.temperature)} · ${mood}`;
      }

      function renderVisual(val) {
        const clamped = Math.max(0, Math.min(100, val));
        state.visualValue = clamped;
        const rounded = Math.round(clamped);
        const finishMode = resolveFinishMode();
        const pal = kelvinPalette(state.temperature, finishMode);
        const ratio = clamped / 100;
        /* Smooth ramp-in from 0 -> 14% so 0% is truly off with zero residual glow */
        const ramp = ratio <= 0 ? 0 : Math.min(1, Math.pow(ratio / 0.14, 0.72));
        const power = state.intensity / 100;
        /* Terminator edge softens gracefully into right bevel near 96-100% */
        const edgeFade = clamped >= 96 ? Math.max(0, 1 - (clamped - 96) / 4) : 1;

        const coreA = Math.min(1, ramp * (0.86 + 0.14 * ratio) * power);
        const midA = Math.min(1, ramp * (0.82 + 0.16 * ratio) * power);
        const tailA = Math.min(0.98, ramp * (0.76 + 0.20 * ratio) * power);
        const bladeA = Math.min(1, ramp * edgeFade * (0.78 + 0.22 * ratio) * power);
        const scatterA = Math.min(0.54, ramp * edgeFade * (0.14 + 0.18 * ratio) * power);
        const washA = Math.min(0.42, ramp * (0.08 + 0.24 * ratio) * power);
        const rimA = Math.min(0.72, ramp * (0.28 + 0.30 * ratio) * power);
        const rimPeak = Math.min(1, ramp * (0.66 + 0.34 * ratio) * power);

        root.style.setProperty("--luma-p", `${clamped.toFixed(2)}%`);
        root.style.setProperty("--luma-soft-px", `${state.edgeSoftness}px`);
        root.style.setProperty("--luma-dur", `${state.duration}ms`);
        root.style.setProperty("--luma-core-rgb", pal.core);
        root.style.setProperty("--luma-mid-rgb", pal.mid);
        root.style.setProperty("--luma-tail-rgb", pal.tail);
        root.style.setProperty("--luma-wash-rgb", pal.wash);
        root.style.setProperty("--luma-rim-rgb", pal.rim);
        root.style.setProperty("--luma-tick-rgb", pal.tick);
        root.style.setProperty("--luma-beam-core-a", coreA.toFixed(3));
        root.style.setProperty("--luma-beam-mid-a", midA.toFixed(3));
        root.style.setProperty("--luma-beam-tail-a", tailA.toFixed(3));
        root.style.setProperty("--luma-blade-a", bladeA.toFixed(3));
        root.style.setProperty("--luma-scatter-a", scatterA.toFixed(3));
        root.style.setProperty("--luma-wash-x", `${(10 + clamped * 0.46).toFixed(1)}%`);
        root.style.setProperty("--luma-wash-rx", `${(22 + clamped * 0.46).toFixed(1)}%`);
        root.style.setProperty("--luma-wash-a", washA.toFixed(3));
        root.style.setProperty("--luma-rim-a", rimA.toFixed(3));
        root.style.setProperty("--luma-rim-peak", rimPeak.toFixed(3));
        root.style.setProperty("--luma-pin-a", (rounded <= 0 ? 1 : (clamped >= 96 ? Math.max(0, 1 - (clamped - 96) / 3.2) : 1)).toFixed(3));
        root.style.setProperty("--luma-dot-a", (ratio > 0 ? Math.min(1, 0.52 + ratio * 0.48) : 0).toFixed(2));

        root.classList.toggle("is-off", rounded <= 0);
        root.classList.toggle("is-disabled", state.disabled);
        input.disabled = state.disabled;
        snapBtns.forEach((btn) => {
          btn.disabled = state.disabled;
          btn.classList.toggle("is-active", Number(btn.dataset.snap) === rounded);
        });

        const st = statusLabel(rounded, state.disabled);
        const targetRounded = Math.max(0, Math.min(100, Math.round(state.value)));
        valEl.textContent = String(rounded);
        moodEl.textContent = st;
        kelvinEl.textContent = formatKelvin(state.temperature);
        /* Keep native input anchored to logical target so rapid/held keyboard stepping never stalls mid-tween */
        input.value = String(targetRounded);
        input.setAttribute("aria-valuetext", `${targetRounded} percent, ${statusLabel(targetRounded, state.disabled)}, ${formatKelvin(state.temperature)}`);

        ticks.forEach((tk) => {
          const tv = Number(tk.dataset.tick);
          const lit = rounded > 0 && tv <= clamped + 0.2;
          const near = lit && clamped - tv <= 7.5;
          tk.classList.toggle("is-lit", lit);
          tk.classList.toggle("is-near", near);
        });
      }

      function animateTo(target, durMs) {
        cancelAnim();
        const to = Math.max(0, Math.min(100, Math.round(target)));
        state.value = to;
        input.value = String(to);
        const from = state.visualValue;
        const ms = ctx.isReducedMotion() ? 0 : Math.max(0, durMs);
        if (ms <= 0 || Math.abs(to - from) < 0.05) {
          renderVisual(to);
          ctx.emitState(summaryText());
          return;
        }
        const t0 = performance.now();
        const step = (now) => {
          const progress = Math.min(1, (now - t0) / ms);
          const eased = easeSmoothOut(progress);
          renderVisual(from + (to - from) * eased);
          if (progress < 1) {
            rafId = window.requestAnimationFrame(step);
          } else {
            rafId = 0;
            renderVisual(to);
            ctx.emitState(summaryText());
          }
        };
        ctx.emitState(summaryText());
        rafId = window.requestAnimationFrame(step);
      }

      function syncToHost(val) {
        if (typeof ctx.syncParam === "function") {
          ctx.syncParam("value", Math.round(val));
        }
      }

      const attach = (window.MotionLabPrimitives && typeof window.MotionLabPrimitives.attachRangeBehavior === "function")
        ? window.MotionLabPrimitives.attachRangeBehavior
        : fallbackAttachRange;

      const rangeHandle = attach(input, chamber, {
        min: 0,
        max: 100,
        step: 1,
        largeStep: 10,
        dragThresholdPx: 3,
        measureEl: cavity,
        onDragStart() {
          cancelAnim();
        },
        onInput(nextVal, meta) {
          if (state.disabled) return;
          if (meta.mode === "drag") {
            cancelAnim();
            root.classList.add("is-dragging");
            state.value = nextVal;
            renderVisual(nextVal);
            ctx.emitState(summaryText());
          } else if (meta.mode === "click") {
            root.classList.remove("is-dragging");
            animateTo(nextVal, state.duration);
          } else if (meta.mode === "keyboard") {
            root.classList.remove("is-dragging");
            animateTo(nextVal, Math.min(state.duration, 160));
          }
        },
        onCommit(finalVal, meta) {
          root.classList.remove("is-dragging");
          state.value = finalVal;
          if (meta && meta.mode === "drag-end") {
            renderVisual(finalVal);
          }
          ctx.emitState(summaryText());
          syncToHost(finalVal);
        },
        onCancel() {
          root.classList.remove("is-dragging");
        },
        onFocusVisibleChange(visible) {
          chamber.classList.toggle("is-focus-visible", Boolean(visible));
        }
      });

      const snapHandlers = snapBtns.map((btn) => {
        const fn = () => {
          if (state.disabled) return;
          const target = Number(btn.dataset.snap);
          animateTo(target, state.duration);
          syncToHost(target);
        };
        btn.addEventListener("click", fn);
        return [btn, fn];
      });

      /* Keep OKLab optical curves synced immediately whenever host page switches Light <-> Dark */
      let themeObserver = null;
      if (!state.finish && typeof MutationObserver !== "undefined" && document.documentElement) {
        themeObserver = new MutationObserver(() => renderVisual(state.visualValue));
        themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-ml-theme"] });
      }

      ctx.onCleanup(() => {
        cancelAnim();
        rangeHandle.destroy();
        if (themeObserver) themeObserver.disconnect();
        snapHandlers.forEach(([btn, fn]) => btn.removeEventListener("click", fn));
      });

      renderVisual(state.value);
      ctx.emitState(summaryText());

      return {
        getStateSummary: summaryText,
        setParam(key, val) {
          if (key === "value") {
            const next = Math.max(0, Math.min(100, Math.round(numOr(val, defaultValue))));
            cancelAnim();
            state.value = next;
            renderVisual(next);
            ctx.emitState(summaryText());
          } else if (key === "intensity") {
            state.intensity = numOr(val, 100);
            renderVisual(state.visualValue);
          } else if (key === "temperature") {
            state.temperature = numOr(val, 3200);
            renderVisual(state.visualValue);
            ctx.emitState(summaryText());
          } else if (key === "duration") {
            state.duration = numOr(val, 240);
            renderVisual(state.visualValue);
          } else if (key === "edgeSoftness") {
            state.edgeSoftness = Math.max(0, Math.min(24, numOr(val, 6)));
            renderVisual(state.visualValue);
          } else if (key === "disabled") {
            state.disabled = String(val) === "true";
            if (state.disabled) {
              cancelAnim();
              root.classList.remove("is-dragging");
            }
            renderVisual(state.visualValue);
            ctx.emitState(summaryText());
          }
        },
        reset() {
          cancelAnim();
          root.classList.remove("is-dragging");
          state.value = defaultValue;
          state.intensity = numOr(ctx.params.intensity, 100);
          state.temperature = numOr(ctx.params.temperature, 3200);
          state.duration = numOr(ctx.params.duration, 240);
          state.edgeSoftness = Math.max(0, Math.min(24, numOr(ctx.params.edgeSoftness, 6)));
          state.disabled = String(ctx.params.disabled) === "true";
          renderVisual(state.value);
          ctx.emitState(summaryText());
          syncToHost(state.value);
        },
        destroy() {
          cancelAnim();
        }
      };
    }
  });
})();
