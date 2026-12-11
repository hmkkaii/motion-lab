/*
 * Motion Lab Studies — Phase 08B Mobile Gesture & Status Aggregation (#38–#40)
 *   38. sheet-snap-detents (Spatial Motion)
 *   39. drawer-backdrop-scale (Spatial Motion)
 *   40. task-stack-aggregation (Feedback)
 */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, lo, hi) {
    return Math.min(hi, Math.max(lo, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function readCssNumber(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    if (!raw) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function readCssString(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    return raw || fallback;
  }

  function getDurationFactor(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  function isReducedMotion(el, ctx) {
    if (ctx && typeof ctx.isReducedMotion === "function" && ctx.isReducedMotion()) return true;
    if (el && el.closest && (el.closest(".ml-reduced-motion") || el.closest('[data-reduced-motion="true"]'))) {
      return true;
    }
    if (document.documentElement.getAttribute("data-reduced-motion") === "true") return true;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function parseCubicBezier(str) {
    const raw = String(str || "").trim();
    const m = /cubic-bezier\(\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*,\s*([-+]?\d*\.?\d+)\s*\)/i.exec(raw);
    if (m) {
      return [parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3]), parseFloat(m[4])];
    }
    if (raw === "linear") return [0, 0, 1, 1];
    if (raw === "ease-out") return [0, 0, 0.58, 1];
    if (raw === "ease-in-out") return [0.42, 0, 0.58, 1];
    return [0.22, 1, 0.36, 1];
  }

  function solveCubicBezier(x1, y1, x2, y2, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const cy = 3 * y1;
    const by = 3 * (y2 - y1) - cy;
    const ay = 1 - cy - by;
    const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
    const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
    const sampleY = (t) => ((ay * t + by) * t + cy) * t;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const err = sampleX(t) - x;
      if (Math.abs(err) < 1e-5) break;
      const d = sampleDX(t);
      if (Math.abs(d) < 1e-6) break;
      t = clamp(t - err / d, 0, 1);
    }
    return sampleY(t);
  }

  function evalEase(cssEasing, t) {
    const pts = parseCubicBezier(cssEasing);
    return solveCubicBezier(pts[0], pts[1], pts[2], pts[3], t);
  }

  /* ==========================================================================
   * 38. Sheet Snap Detents (Spatial Motion)
   * ========================================================================== */
  reg.register({
    id: "sheet-snap-detents",
    title: "Sheet Snap Detents",
    category: "Spatial Motion",
    tagline: "Pointer-coupled multi-detent bottom sheet with velocity projection, asymptotic rubber-band overdrag damping, scroll-to-drag handoff, and zero-jump mid-flight reversal.",
    specLabel: "300ms · velocity snap · rubber-band",
    hint: "Drag the grabber or inner list, flick to test velocity projection, pull past Full for rubber-band damping, or trigger Reverse mid-flight.",
    triggers: "Drag Grabber · Flick Release · Scroll Handoff · Mid-Flight Reverse",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Snap Duration", type: "range", min: 180, max: 460, step: 20, unit: "ms", value: 300 },
      { key: "--s-tau", label: "Velocity Weight", type: "range", min: 80, max: 240, step: 20, unit: "ms", value: 150 },
      { key: "--s-resist", label: "Overdrag Resistance", type: "range", min: 60, max: 220, step: 20, unit: "px", value: 120 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Separates direct pointer manipulation from release settling: during drag the sheet writes inline translate3d with transition disabled for zero-lag 1:1 tracking, applies asymptotic overdrag damping over / (1 + over / R) above the 88% Full ceiling, and binds pointermove/pointerup on window so rapid flicks never drop. On release, instant sliding-window velocity projects y + vy * tau onto the nearest detent rail (28% Peek, 56% Half, 88% Full, or below 12% Dismiss). At Full detent, scrolling the inner list down past scrollTop 0 hands off seamlessly to sheet translation, and mid-flight grabs capture live DOMMatrixReadOnly.m42 for 0px jump reversal.",
    useWhen: [
      "Mobile exploration panels, map overlays, filter drawers, or multi-step detail sheets that need quick flick switching between Peek, Half, and Full detents",
      "Sheets hosting scrollable long lists where users expect continuous downward scroll-to-drag dismissal once the list reaches the top"
    ],
    avoidWhen: [
      "Simple 2-3 option confirmation prompts where a single auto-sized sheet is clearer than multi-detent stops",
      "Desktop wide-viewport side panels where horizontal drawers or popovers match pointer ergonomics better"
    ],
    scenarios: [
      "Flicking upward from Peek (28%) so release velocity projection crosses the Half midpoint and snaps cleanly to Full (88%)",
      "Overdragging past the 88% ceiling to experience asymptotic rubber-band resistance that rebounds without detaching the bottom edge",
      "Scrolling a nested list inside Full detent back to scrollTop 0 and handing off directly into sheet drag or reversing mid-flight with 0px jump"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 300, 180, 460);
      const tau = clamp(parseFloat(p["--s-tau"]) || 150, 80, 240);
      const resist = clamp(parseFloat(p["--s-resist"]) || 120, 60, 220);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ssd-wrap" id="ssd">
  <div class="ssd-phone" id="ssd-phone">
    <div class="ssd-rail" aria-hidden="true">
      <div class="ssd-tick" data-tick="full" style="top:12%"><span>88% Full</span></div>
      <div class="ssd-tick is-target" data-tick="half" style="top:44%"><span>56% Half</span></div>
      <div class="ssd-tick" data-tick="peek" style="top:72%"><span>28% Peek</span></div>
      <div class="ssd-tick" data-tick="dismiss" style="top:88%"><span>&lt;12%</span></div>
    </div>
    <button type="button" class="ssd-reopen" id="ssd-reopen">Reopen Sheet</button>
    <div class="ssd-sheet" id="ssd-sheet">
      <div class="ssd-handle" id="ssd-handle">
        <div class="ssd-grabber"></div>
        <div class="ssd-head"><span>Detent Sheet</span><span id="ssd-badge">HALF 56%</span></div>
      </div>
      <div class="ssd-list" id="ssd-list">
        <div class="ssd-item"><span>01 · Grabber &amp; Safe Area</span><span>12ms</span></div>
        <div class="ssd-item"><span>02 · Velocity Window</span><span>80ms</span></div>
        <div class="ssd-item"><span>03 · Rubber-Band Damping</span><span>R=${resist}</span></div>
        <div class="ssd-item"><span>04 · Scroll-to-Drag Handoff</span><span>top=0</span></div>
        <div class="ssd-item"><span>05 · Mid-Flight Capture</span><span>m42</span></div>
        <div class="ssd-item"><span>06 · Dismiss Threshold</span><span>&lt;12%</span></div>
        <div class="ssd-item"><span>07 · Window Pointer Move</span><span>lock</span></div>
        <div class="ssd-item"><span>08 · Reduced Motion Snap</span><span>0ms</span></div>
      </div>
    </div>
  </div>
  <div class="ssd-controls">
    <button type="button" data-snap="peek">Peek</button>
    <button type="button" data-snap="half">Half</button>
    <button type="button" data-snap="full">Full</button>
    <button type="button" data-snap="reverse">Reverse</button>
  </div>
</div>`;
      const css = `.ssd-wrap { --s-dur: ${dur}ms; --s-tau: ${tau}ms; --s-resist: ${resist}px; --s-ease: ${ease}; font-family: system-ui, sans-serif; width: 300px; display: flex; flex-direction: column; gap: 10px; }
.ssd-phone { position: relative; height: 320px; border-radius: 20px; border: 1px solid #d5dae3; background: #f6f5f1; overflow: hidden; user-select: none; }
.ssd-rail { position: absolute; inset: 0; pointer-events: none; z-index: 2; }
.ssd-tick { position: absolute; left: 0; right: 0; border-top: 1px dashed rgba(20,22,26,.18); }
.ssd-tick span { position: absolute; right: 6px; bottom: 3px; font: 600 9px ui-monospace, monospace; padding: 1px 5px; border-radius: 4px; background: #fff; color: #667085; border: 1px solid #d5dae3; }
.ssd-tick.is-target { border-top-color: #2257f2; }
.ssd-tick.is-target span { color: #2257f2; border-color: #2257f2; background: rgba(34,87,242,.1); }
.ssd-reopen { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); z-index: 3; height: 28px; padding: 0 12px; border-radius: 999px; border: 1px solid #2257f2; background: #fff; color: #2257f2; font-size: 12px; cursor: pointer; opacity: 0; pointer-events: none; }
.ssd-phone.is-dismissed .ssd-reopen { opacity: 1; pointer-events: auto; }
.ssd-sheet { position: absolute; inset: 0 0 auto 0; height: 420px; background: #fff; border-top: 1px solid #cfd5e2; border-radius: 16px 16px 0 0; box-shadow: 0 -10px 26px -10px rgba(14,16,20,.16); z-index: 4; display: flex; flex-direction: column; }
.ssd-handle { padding: 8px 12px; border-bottom: 1px solid #e6e9f0; cursor: grab; touch-action: none; }
.ssd-grabber { width: 32px; height: 4px; border-radius: 999px; background: #c2c8d6; margin: 0 auto 6px; }
.ssd-head { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; }
.ssd-list { height: 232px; overflow-y: auto; overscroll-behavior: contain; padding: 6px 10px 14px; display: flex; flex-direction: column; gap: 4px; touch-action: none; }
.ssd-item { display: flex; justify-content: space-between; padding: 6px 8px; border-radius: 8px; background: #f2f3f6; font-size: 11px; flex-shrink: 0; }
.ssd-controls { display: flex; gap: 6px; justify-content: center; }
.ssd-controls button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ssd-sheet { transition-duration: 0.01ms !important; } }`;
      const js = `const phone = document.getElementById("ssd-phone");
const sheet = document.getElementById("ssd-sheet");
const handle = document.getElementById("ssd-handle");
const list = document.getElementById("ssd-list");
const badge = document.getElementById("ssd-badge");
const reopen = document.getElementById("ssd-reopen");
const ticks = Array.from(phone.querySelectorAll("[data-tick]"));
const STAGE_H = phone.clientHeight || 320;
const DETENTS = { full: Math.round(STAGE_H * 0.12), half: Math.round(STAGE_H * 0.44), peek: Math.round(STAGE_H * 0.72), dismiss: STAGE_H };
const LABELS = { full: "FULL 88%", half: "HALF 56%", peek: "PEEK 28%", dismiss: "DISMISSED" };
const SNAP_DUR = ${dur}, TAU = ${tau}, RESIST = ${resist}, EASE = "${ease}";
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let y = DETENTS.half, detent = "half", transitioning = false, revTimer = null;
const drag = { active: false, id: null, mode: "idle", startY: 0, lastY: 0, baseY: 0, samples: [] };
function liveY() {
  const tf = getComputedStyle(sheet).transform;
  if (!tf || tf === "none") return y;
  try { return new DOMMatrixReadOnly(tf).m42; } catch (_) { return y; }
}
function applyY(val) { y = val; sheet.style.transition = "none"; sheet.style.transform = "translate3d(0," + val.toFixed(2) + "px,0)"; }
function project(curY, vy) {
  const py = curY + vy * TAU;
  if (py > STAGE_H * 0.88) return "dismiss";
  return ["full", "half", "peek"].reduce((best, k) => Math.abs(DETENTS[k] - py) < Math.abs(DETENTS[best] - py) ? k : best, "half");
}
function snapTo(key) {
  clearTimeout(revTimer);
  detent = key;
  phone.classList.toggle("is-dismissed", key === "dismiss");
  badge.textContent = LABELS[key];
  ticks.forEach((t) => t.classList.toggle("is-target", t.getAttribute("data-tick") === key));
  if (reduceMotion()) { transitioning = false; applyY(DETENTS[key]); return; }
  transitioning = true;
  sheet.style.transition = "transform " + SNAP_DUR + "ms " + EASE;
  sheet.style.transform = "translate3d(0," + DETENTS[key] + "px,0)";
}
sheet.addEventListener("transitionend", (e) => { if (e.target === sheet && e.propertyName === "transform") { transitioning = false; y = DETENTS[detent]; sheet.style.transition = "none"; } });
function interrupt() { clearTimeout(revTimer); const cur = transitioning ? liveY() : y; transitioning = false; applyY(cur); void sheet.offsetHeight; return cur; }
function velocity() {
  if (drag.samples.length < 2) return 0;
  const a = drag.samples[0], b = drag.samples[drag.samples.length - 1];
  const dt = b.t - a.t;
  if (dt <= 0 || performance.now() - b.t > 70) return 0;
  return Math.max(-3.5, Math.min(3.5, (b.y - a.y) / dt));
}
function start(e, fromList) {
  if (e.button !== undefined && e.button !== 0) return;
  const cur = interrupt();
  drag.active = true; drag.id = e.pointerId; drag.startY = e.clientY; drag.lastY = e.clientY; drag.baseY = cur;
  drag.samples = [{ y: e.clientY, t: performance.now() }];
  drag.mode = (fromList && detent === "full") ? "decide" : "sheet";
}
function move(e) {
  if (!drag.active || e.pointerId !== drag.id) return;
  const dy = e.clientY - drag.startY, step = e.clientY - drag.lastY; drag.lastY = e.clientY;
  if (drag.mode === "decide") {
    if (Math.abs(dy) < 3) return;
    if (dy > 0 && list.scrollTop <= 0) { drag.mode = "sheet"; drag.startY = e.clientY; drag.baseY = y; }
    else drag.mode = "scroll";
  }
  if (drag.mode === "scroll") {
    const next = list.scrollTop - step;
    if (next <= 0 && step > 0) { list.scrollTop = 0; drag.mode = "sheet"; drag.startY = e.clientY; drag.baseY = y; }
    else { list.scrollTop = Math.max(0, next); return; }
  }
  const now = performance.now(); drag.samples.push({ y: e.clientY, t: now });
  while (drag.samples.length > 2 && drag.samples[0].t < now - 90) drag.samples.shift();
  let raw = drag.baseY + (e.clientY - drag.startY);
  if (raw < DETENTS.full) { const over = DETENTS.full - raw; raw = Math.max(2, DETENTS.full - over / (1 + over / RESIST)); }
  else if (raw > STAGE_H) raw = STAGE_H;
  applyY(raw);
}
function end(e) {
  if (!drag.active || e.pointerId !== drag.id) return;
  const mode = drag.mode; drag.active = false; drag.mode = "idle";
  if (mode === "scroll" || mode === "decide") return;
  snapTo(project(y, velocity()));
}
handle.addEventListener("pointerdown", (e) => start(e, false));
list.addEventListener("pointerdown", (e) => start(e, true));
window.addEventListener("pointermove", move);
window.addEventListener("pointerup", end);
window.addEventListener("pointercancel", end);
reopen.addEventListener("click", () => snapTo("peek"));
document.querySelectorAll("#ssd [data-snap]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const act = btn.getAttribute("data-snap");
    if (act === "reverse") {
      const first = detent === "full" ? "peek" : "full";
      const back = first === "full" ? "peek" : "half";
      snapTo(first);
      revTimer = setTimeout(() => { interrupt(); requestAnimationFrame(() => snapTo(back)); }, Math.max(90, Math.round(SNAP_DUR * 0.36)));
    } else snapTo(act);
  });
});
applyY(DETENTS.half);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-ssd-shell";
      shell.innerHTML = `
        <div class="st-ssd-phone" data-phone>
          <div class="st-ssd-bg">
            <div class="st-ssd-bg-head">
              <span>Detent Viewport</span>
              <span class="st-ssd-bg-chip" data-size-chip>300×304</span>
            </div>
            <div class="st-ssd-bg-hint">Drag handle for velocity snap &amp; rubber-band overdrag; at Full (88%), scroll list to top and pull down for seamless handoff.</div>
          </div>
          <div class="st-ssd-rail" aria-hidden="true">
            <div class="st-ssd-tick" data-tick="full" style="top:12%;"><span class="st-ssd-tick-label">88% Full</span></div>
            <div class="st-ssd-tick is-target" data-tick="half" style="top:44%;"><span class="st-ssd-tick-label">56% Half</span></div>
            <div class="st-ssd-tick" data-tick="peek" style="top:72%;"><span class="st-ssd-tick-label">28% Peek</span></div>
            <div class="st-ssd-tick is-dismiss" data-tick="dismiss" style="top:88%;"><span class="st-ssd-tick-label">&lt;12%</span></div>
          </div>
          <div class="st-ssd-reopen-wrap">
            <button type="button" class="st-ssd-btn is-accent" data-reopen>Reopen Sheet (Peek)</button>
          </div>
          <div class="st-ssd-sheet" data-sheet role="region" aria-label="Multi-detent draggable bottom sheet">
            <div class="st-ssd-handle" data-handle>
              <div class="st-ssd-grabber"></div>
              <div class="st-ssd-sheet-head">
                <span class="st-ssd-sheet-title">Resource Nodes (10)</span>
                <span class="st-ssd-detent-pill" data-badge>HALF 56%</span>
              </div>
            </div>
            <div class="st-ssd-list" data-list>
              <div class="st-ssd-list-item"><span>01 · Grabber Hit Target</span><span>44px</span></div>
              <div class="st-ssd-list-item"><span>02 · Velocity Sliding Window</span><span>90ms</span></div>
              <div class="st-ssd-list-item"><span>03 · Rubber-Band Damping</span><span>asymp</span></div>
              <div class="st-ssd-list-item"><span>04 · Scroll-to-Drag Handoff</span><span>top=0</span></div>
              <div class="st-ssd-list-item"><span>05 · Mid-Flight Capture</span><span>m42</span></div>
              <div class="st-ssd-list-item"><span>06 · Detent Rail Targets</span><span>3 stops</span></div>
              <div class="st-ssd-list-item"><span>07 · Dismiss Floor Guard</span><span>&lt;12%</span></div>
              <div class="st-ssd-list-item"><span>08 · Window Pointer Track</span><span>active</span></div>
              <div class="st-ssd-list-item"><span>09 · Focus Restoration</span><span>a11y</span></div>
              <div class="st-ssd-list-item"><span>10 · Reduced Motion Direct</span><span>0ms</span></div>
            </div>
          </div>
        </div>
        <div class="st-ssd-bar">
          <button type="button" class="st-ssd-btn" data-ssd-act="peek">Peek</button>
          <button type="button" class="st-ssd-btn is-active" data-ssd-act="half">Half</button>
          <button type="button" class="st-ssd-btn" data-ssd-act="full">Full</button>
          <button type="button" class="st-ssd-btn is-accent" data-ssd-act="reverse">Reverse</button>
          <button type="button" class="st-ssd-btn" data-ssd-act="dismiss">Dismiss</button>
        </div>
        <div class="st-ssd-telemetry" data-telemetry>
          <span>y: <b data-tel-y>134px (56%)</b></span>
          <span>vy: <b data-tel-vy>+0.00</b></span>
          <span class="is-accent">proj: <b data-tel-proj>Half 56%</b></span>
          <span>damp: <b data-tel-damp>1.00</b></span>
          <span>state: <b data-tel-state>settled</b></span>
        </div>
      `;
      container.appendChild(shell);

      const phoneEl = shell.querySelector("[data-phone]");
      const sheetEl = shell.querySelector("[data-sheet]");
      const handleEl = shell.querySelector("[data-handle]");
      const listEl = shell.querySelector("[data-list]");
      const badgeEl = shell.querySelector("[data-badge]");
      const reopenBtn = shell.querySelector("[data-reopen]");
      const sizeChipEl = shell.querySelector("[data-size-chip]");
      const tickEls = Array.from(shell.querySelectorAll("[data-tick]"));
      const actBtns = Array.from(shell.querySelectorAll("[data-ssd-act]"));

      const telY = shell.querySelector("[data-tel-y]");
      const telVy = shell.querySelector("[data-tel-vy]");
      const telProj = shell.querySelector("[data-tel-proj]");
      const telDamp = shell.querySelector("[data-tel-damp]");
      const telState = shell.querySelector("[data-tel-state]");

      const LABELS = {
        full: { label: "Full 88%", badge: "FULL 88%" },
        half: { label: "Half 56%", badge: "HALF 56%" },
        peek: { label: "Peek 28%", badge: "PEEK 28%" },
        dismiss: { label: "Dismiss", badge: "DISMISSED" }
      };

      function getStageHeight() {
        const h = phoneEl.clientHeight;
        if (h > 40) return h;
        return shell.closest(".ml-card-stage") ? 176 : 304;
      }

      function getDetentY(key, stageH) {
        const h = stageH || getStageHeight();
        if (key === "full") return Math.round(h * 0.12);
        if (key === "half") return Math.round(h * 0.44);
        if (key === "peek") return Math.round(h * 0.72);
        return h;
      }

      function getSnapDur() {
        return clamp(readCssNumber(shell, "--s-dur", 300), 180, 460);
      }

      function getTau() {
        return clamp(readCssNumber(shell, "--s-tau", 150), 80, 240);
      }

      function getResistance() {
        return clamp(readCssNumber(shell, "--s-resist", 120), 60, 220);
      }

      function getEasing() {
        return readCssString(shell, "--s-ease", "cubic-bezier(0.22, 1, 0.36, 1)");
      }

      const state = {
        y: getDetentY("half"),
        vy: 0,
        detent: "half",
        projected: "half",
        dampingRatio: 1,
        status: "settled",
        transitioning: false,
        flickTimer: null,
        rafTrack: 0
      };

      const drag = {
        active: false,
        pointerId: null,
        mode: "idle",
        startClientY: 0,
        lastClientY: 0,
        startY: 0,
        samples: []
      };

      function syncSizeChip() {
        const w = Math.round(phoneEl.clientWidth || 300);
        const h = Math.round(getStageHeight());
        if (sizeChipEl) sizeChipEl.textContent = `${w}×${h}`;
      }

      function getComputedTranslateY() {
        const tf = window.getComputedStyle(sheetEl).transform;
        if (!tf || tf === "none") return state.y;
        try {
          return new DOMMatrixReadOnly(tf).m42;
        } catch (_err) {
          const m = tf.match(/matrix\([^,]+,[^,]+,[^,]+,[^,]+,[^,]+,\s*([^)]+)\)/);
          return m ? parseFloat(m[1]) : state.y;
        }
      }

      function computeProjection(curY, vy) {
        const stageH = getStageHeight();
        const projY = curY + vy * getTau();
        if (projY > Math.round(stageH * 0.88)) return "dismiss";
        const candidates = ["full", "half", "peek"];
        let best = candidates[0];
        let bestDist = Infinity;
        candidates.forEach((k) => {
          const d = Math.abs(getDetentY(k, stageH) - projY);
          if (d < bestDist) {
            bestDist = d;
            best = k;
          }
        });
        return best;
      }

      function highlightTick(detentKey) {
        tickEls.forEach((t) => {
          t.classList.toggle("is-target", t.getAttribute("data-tick") === detentKey);
        });
      }

      function syncActionButtons(activeKey) {
        actBtns.forEach((btn) => {
          const k = btn.getAttribute("data-ssd-act");
          if (k === "reverse") return;
          btn.classList.toggle("is-active", k === activeKey);
        });
      }

      function updateTelemetry(curY, vy, projKey, damping, statusText) {
        const stageH = getStageHeight();
        const visPct = Math.round(clamp((stageH - curY) / stageH, 0, 1.25) * 100);
        const sign = vy >= 0 ? "+" : "";
        if (telY) telY.textContent = `${Math.round(curY)}px (${visPct}%)`;
        if (telVy) telVy.textContent = `${sign}${vy.toFixed(2)}`;
        if (telProj) telProj.textContent = LABELS[projKey] ? LABELS[projKey].label : projKey;
        if (telDamp) telDamp.textContent = damping.toFixed(2);
        if (telState) telState.textContent = statusText;
        highlightTick(projKey);
      }

      function applyImmediateY(y) {
        state.y = y;
        sheetEl.style.transition = "none";
        sheetEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }

      function stopTrackingRaf() {
        if (state.rafTrack) {
          cancelAnimationFrame(state.rafTrack);
          state.rafTrack = 0;
        }
      }

      function trackTransitionFrames() {
        stopTrackingRaf();
        function step() {
          if (!state.transitioning) return;
          const liveY = getComputedTranslateY();
          state.y = liveY;
          updateTelemetry(liveY, state.vy, state.detent, 1, "snapping");
          state.rafTrack = requestAnimationFrame(step);
        }
        state.rafTrack = requestAnimationFrame(step);
      }

      function snapTo(detentKey, releaseVy, statusOverride, silent) {
        if (state.flickTimer) {
          ctx.clearTimeout(state.flickTimer);
          state.flickTimer = null;
        }
        const key = LABELS[detentKey] ? detentKey : "half";
        const targetY = getDetentY(key);
        state.detent = key;
        state.projected = key;
        state.vy = typeof releaseVy === "number" ? releaseVy : 0;
        state.dampingRatio = 1;
        state.status = statusOverride || "snapping";

        phoneEl.classList.toggle("is-dismissed", key === "dismiss");
        badgeEl.textContent = LABELS[key].badge;
        syncActionButtons(key);

        const rm = isReducedMotion(shell, ctx);
        const effDur = rm ? 0 : Math.round(getSnapDur() * getDurationFactor(shell));
        if (effDur <= 0) {
          stopTrackingRaf();
          state.transitioning = false;
          applyImmediateY(targetY);
          state.status = "settled";
          updateTelemetry(targetY, state.vy, key, 1, "settled");
          if (!silent) ctx.emit(`Sheet Snap Detents · ${LABELS[key].label} (instant)`);
          return;
        }

        state.transitioning = true;
        sheetEl.style.transition = `transform ${effDur}ms ${getEasing()}`;
        sheetEl.style.transform = `translate3d(0, ${targetY}px, 0)`;
        updateTelemetry(state.y, state.vy, key, 1, state.status);
        trackTransitionFrames();
        if (!silent) {
          ctx.emit(`Sheet Snap Detents · snap → ${LABELS[key].label} (vy ${state.vy >= 0 ? "+" : ""}${state.vy.toFixed(2)} px/ms)`);
        }
      }

      function onTransitionEnd(e) {
        if (e.target !== sheetEl || e.propertyName !== "transform") return;
        if (!state.transitioning) return;
        state.transitioning = false;
        stopTrackingRaf();
        state.y = getDetentY(state.detent);
        state.vy = 0;
        state.status = "settled";
        sheetEl.style.transition = "none";
        updateTelemetry(state.y, 0, state.detent, 1, "settled");
      }

      function interruptAndCapture() {
        if (state.flickTimer) {
          ctx.clearTimeout(state.flickTimer);
          state.flickTimer = null;
        }
        let liveY = state.y;
        let wasMidFlight = false;
        if (state.transitioning) {
          liveY = getComputedTranslateY();
          wasMidFlight = true;
          state.transitioning = false;
          stopTrackingRaf();
        }
        applyImmediateY(liveY);
        void sheetEl.offsetHeight;
        return { liveY, wasMidFlight };
      }

      function recordSample(clientY) {
        const now = performance.now();
        drag.samples.push({ y: clientY, t: now });
        const cutoff = now - 90;
        while (drag.samples.length > 2 && drag.samples[0].t < cutoff) {
          drag.samples.shift();
        }
      }

      function getCurrentVelocity() {
        const now = performance.now();
        if (drag.samples.length < 2) return 0;
        const last = drag.samples[drag.samples.length - 1];
        if (now - last.t > 70) return 0;
        const first = drag.samples[0];
        const dt = last.t - first.t;
        if (dt <= 0) return 0;
        return clamp((last.y - first.y) / dt, -3.5, 3.5);
      }

      function applyRubberBand(rawY) {
        const stageH = getStageHeight();
        const minY = getDetentY("full", stageH);
        if (rawY < minY) {
          const over = minY - rawY;
          const R = getResistance();
          const dampedOver = over / (1 + over / R);
          const ratio = 1 / (1 + over / R);
          return { y: Math.max(2, minY - dampedOver), damping: ratio };
        }
        if (rawY > stageH) {
          return { y: stageH, damping: 1 };
        }
        return { y: rawY, damping: 1 };
      }

      function beginDrag(e, fromList) {
        if (e.button !== undefined && e.button !== 0) return;
        const { liveY, wasMidFlight } = interruptAndCapture();
        drag.active = true;
        drag.pointerId = e.pointerId;
        drag.startClientY = e.clientY;
        drag.lastClientY = e.clientY;
        drag.startY = liveY;
        drag.samples = [{ y: e.clientY, t: performance.now() }];

        if (fromList && state.detent === "full" && !wasMidFlight) {
          drag.mode = "decide";
        } else {
          drag.mode = "sheet";
          state.status = wasMidFlight ? "mid-flight grab (0px)" : "dragging";
          updateTelemetry(liveY, 0, computeProjection(liveY, 0), 1, state.status);
          if (wasMidFlight) {
            ctx.emit(`Sheet Snap Detents · mid-flight grab captured at y=${Math.round(liveY)}px (0px jump)`);
          }
        }
      }

      function onHandlePointerDown(e) {
        beginDrag(e, false);
      }

      function onListPointerDown(e) {
        beginDrag(e, true);
      }

      function onWindowPointerMove(e) {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        const totalDy = e.clientY - drag.startClientY;
        const stepDy = e.clientY - drag.lastClientY;
        drag.lastClientY = e.clientY;

        if (drag.mode === "decide") {
          if (Math.abs(totalDy) < 3) return;
          if (totalDy > 0 && listEl.scrollTop <= 0) {
            drag.mode = "handoff";
            drag.startClientY = e.clientY;
            drag.startY = state.y;
            drag.samples = [{ y: e.clientY, t: performance.now() }];
            state.status = "scroll→drag handoff";
            ctx.emit("Sheet Snap Detents · scroll→drag handoff at scrollTop=0");
          } else {
            drag.mode = "scroll";
          }
        }

        if (drag.mode === "scroll") {
          const nextScroll = listEl.scrollTop - stepDy;
          if (nextScroll <= 0 && stepDy > 0) {
            listEl.scrollTop = 0;
            drag.mode = "handoff";
            drag.startClientY = e.clientY;
            drag.startY = state.y;
            drag.samples = [{ y: e.clientY, t: performance.now() }];
            state.status = "scroll→drag handoff";
            ctx.emit("Sheet Snap Detents · scroll→drag handoff at scrollTop=0");
          } else {
            listEl.scrollTop = clamp(nextScroll, 0, Math.max(0, listEl.scrollHeight - listEl.clientHeight));
            updateTelemetry(state.y, 0, "full", 1, `list-scroll (${Math.round(listEl.scrollTop)}px)`);
            return;
          }
        }

        if (drag.mode === "sheet" || drag.mode === "handoff") {
          recordSample(e.clientY);
          const rawY = drag.startY + (e.clientY - drag.startClientY);
          const damped = applyRubberBand(rawY);
          const vy = getCurrentVelocity();
          const proj = computeProjection(damped.y, vy);
          state.vy = vy;
          state.dampingRatio = damped.damping;
          state.projected = proj;
          applyImmediateY(damped.y);
          const statusLabel = damped.damping < 0.995
            ? "overdrag-damped"
            : (drag.mode === "handoff" ? "scroll→drag handoff" : "dragging 1:1");
          state.status = statusLabel;
          updateTelemetry(damped.y, vy, proj, damped.damping, statusLabel);
        }
      }

      function onWindowPointerEnd(e) {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        const endedMode = drag.mode;
        drag.active = false;
        drag.mode = "idle";
        if (endedMode === "scroll" || endedMode === "decide") {
          state.status = "settled";
          updateTelemetry(state.y, 0, state.detent, 1, "list-settled");
          return;
        }
        const vy = getCurrentVelocity();
        const proj = computeProjection(state.y, vy);
        snapTo(proj, vy, "snapping", false);
      }

      function onListScroll() {
        if (!drag.active && state.detent === "full") {
          updateTelemetry(state.y, 0, "full", 1, `list-scroll (${Math.round(listEl.scrollTop)}px)`);
        }
      }

      function flickReversal() {
        if (state.flickTimer) {
          ctx.clearTimeout(state.flickTimer);
          state.flickTimer = null;
        }
        const firstTarget = state.detent === "full" ? "peek" : "full";
        const reverseTarget = firstTarget === "full" ? "peek" : "half";
        snapTo(firstTarget, firstTarget === "full" ? -0.9 : 0.9, `flight → ${firstTarget}`, true);

        const rm = isReducedMotion(shell, ctx);
        const waitMs = rm ? 60 : Math.max(85, Math.round(getSnapDur() * getDurationFactor(shell) * 0.38));
        state.flickTimer = ctx.setTimeout(() => {
          state.flickTimer = null;
          const cap = interruptAndCapture();
          state.status = `reversed @ ${Math.round(cap.liveY)}px`;
          const revVy = firstTarget === "full" ? 0.65 : -0.65;
          updateTelemetry(cap.liveY, revVy, reverseTarget, 1, state.status);
          ctx.emit(`Sheet Snap Detents · mid-flight reversal at y=${Math.round(cap.liveY)}px → ${LABELS[reverseTarget].label} (0px jump)`);
          requestAnimationFrame(() => {
            snapTo(reverseTarget, revVy, `reversed → ${reverseTarget}`, true);
          });
        }, waitMs);
      }

      function syncLayout() {
        syncSizeChip();
        if (!drag.active && !state.transitioning) {
          const targetY = getDetentY(state.detent);
          applyImmediateY(targetY);
          updateTelemetry(targetY, 0, state.detent, 1, "settled");
        }
      }

      let resizeObserver = null;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(syncLayout);
        resizeObserver.observe(phoneEl);
      }
      window.addEventListener("resize", syncLayout);

      sheetEl.addEventListener("transitionend", onTransitionEnd);
      handleEl.addEventListener("pointerdown", onHandlePointerDown);
      listEl.addEventListener("pointerdown", onListPointerDown);
      listEl.addEventListener("scroll", onListScroll, { passive: true });
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerEnd);
      window.addEventListener("pointercancel", onWindowPointerEnd);

      reopenBtn.addEventListener("click", () => snapTo("peek", -0.45, "reopen", false));
      actBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-ssd-act");
          if (act === "reverse") flickReversal();
          else snapTo(act, 0, `snap → ${act}`, false);
        });
      });

      function trigger() {
        flickReversal();
      }

      function reset() {
        if (state.flickTimer) {
          ctx.clearTimeout(state.flickTimer);
          state.flickTimer = null;
        }
        stopTrackingRaf();
        state.transitioning = false;
        drag.active = false;
        drag.mode = "idle";
        state.detent = "half";
        state.projected = "half";
        state.vy = 0;
        state.dampingRatio = 1;
        state.status = "settled";
        listEl.scrollTop = 0;
        phoneEl.classList.remove("is-dismissed");
        badgeEl.textContent = LABELS.half.badge;
        syncActionButtons("half");
        syncSizeChip();
        const halfY = getDetentY("half");
        applyImmediateY(halfY);
        updateTelemetry(halfY, 0, "half", 1, "settled");
      }

      function destroy() {
        if (state.flickTimer) {
          ctx.clearTimeout(state.flickTimer);
          state.flickTimer = null;
        }
        stopTrackingRaf();
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        window.removeEventListener("resize", syncLayout);
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerEnd);
        window.removeEventListener("pointercancel", onWindowPointerEnd);
        sheetEl.removeEventListener("transitionend", onTransitionEnd);
        handleEl.removeEventListener("pointerdown", onHandlePointerDown);
        listEl.removeEventListener("pointerdown", onListPointerDown);
        listEl.removeEventListener("scroll", onListScroll);
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 39. Drawer Backdrop Scale (Spatial Motion)
   * ========================================================================== */
  reg.register({
    id: "drawer-backdrop-scale",
    title: "Drawer Backdrop Scale",
    category: "Spatial Motion",
    tagline: "Continuous gesture-scrubbed Z-depth background recession (scale, corner radius, drop offset, and scrim) coupled 1:1 to sheet travel, contrasted with zero-scale non-modal sheets.",
    specLabel: "280ms · 1:1 scrub · modal vs non-modal",
    hint: "Drag the sheet lip to scrub depth 1:1, toggle Modal vs Non-Modal, and tap background Cards A and B to verify live click-through.",
    triggers: "Drag Scrub · Modal / Non-Modal Toggle · Tap Background Cards",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Settle Duration", type: "range", min: 180, max: 420, step: 20, unit: "ms", value: 280 },
      { key: "--s-scale-min", label: "Min Scale", type: "range", min: 90, max: 98, step: 1, unit: "%", value: 94 },
      { key: "--s-radius", label: "Max Corner Radius", type: "range", min: 8, max: 24, step: 2, unit: "px", value: 16 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Couples normalized sheet progress p (0 to 1) directly to four synchronized modal backdrop transforms — scale down to min scale, top corner radius reveal, subtle translateY drop, and scrim opacity — updated every frame during pointer scrubbing or rAF easing settlement. Switching to Non-Modal locks the background strictly at scale 1.000, 0px radius, 0px drop, and 0 scrim so background cards stay directly clickable. Distinct from Study #3 scale-dialog (binary enter/exit scale of a centered dialog over a static background) and Study #21 artifact-panel-transition (horizontal desktop split).",
    useWhen: [
      "Focused mobile modal sheets (checkout confirmation, share composer, destructive action confirmation) where receding Z-depth signals that the underlying screen is temporarily inert",
      "Touch-driven modal drawers requiring continuous 1:1 gesture coupling rather than binary open/close opacity fades"
    ],
    avoidWhen: [
      "Centered desktop modal dialogs over a stationary page (use Study #3 scale-dialog instead)",
      "Non-modal exploratory sheets such as map bottom cards or live filter trays where the background canvas must stay at scale 1.000 and remain clickable",
      "Reduced-motion sessions where background scaling must be suppressed in favor of a flat scrim without spatial recession"
    ],
    scenarios: [
      "Scrubbing the modal sheet continuously from 0% to 100% while watching background scale, top corner radius, drop offset, and scrim track 1:1",
      "Switching from Modal to Non-Modal while open at 50% or 100% to confirm the background returns smoothly to scale 1.000 and Cards A/B immediately accept clicks",
      "Interrupting an in-flight settle transition mid-way and redirecting cleanly from the live interpolated progress without snapping"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 280, 180, 420);
      const scaleMinPct = clamp(parseFloat(p["--s-scale-min"]) || 94, 90, 98);
      const radiusMax = clamp(parseFloat(p["--s-radius"]) || 16, 8, 24);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="dbs-wrap" id="dbs">
  <div class="dbs-phone">
    <div class="dbs-bg" id="dbs-bg">
      <div class="dbs-top"><span>Background View</span><span id="dbs-badge">MODAL</span></div>
      <div class="dbs-cards">
        <button type="button" class="dbs-card" id="dbs-a">Card A · <b id="dbs-a-n">0</b></button>
        <button type="button" class="dbs-card" id="dbs-b">Card B · <b id="dbs-b-n">0</b></button>
      </div>
    </div>
    <div class="dbs-scrim" id="dbs-scrim"></div>
    <div class="dbs-sheet" id="dbs-sheet">
      <div class="dbs-lip"><div class="dbs-grab"></div><div class="dbs-row"><span>Drag to scrub p</span><span id="dbs-p">0.50</span></div></div>
      <div class="dbs-info" id="dbs-info">scale 0.970 · radius 8.0px</div>
    </div>
  </div>
  <div class="dbs-bar">
    <button type="button" data-mode="modal" class="is-on">Modal</button>
    <button type="button" data-mode="non-modal">Non-Modal</button>
    <button type="button" data-p="0">0%</button>
    <button type="button" data-p="0.5">50%</button>
    <button type="button" data-p="1">100%</button>
  </div>
</div>`;
      const css = `.dbs-wrap { --s-dur: ${dur}ms; --s-scale-min: ${scaleMinPct}%; --s-radius: ${radiusMax}px; --s-ease: ${ease}; font-family: system-ui, sans-serif; width: 300px; display: flex; flex-direction: column; gap: 10px; }
.dbs-phone { position: relative; height: 304px; border-radius: 20px; background: #0b0d12; border: 1px solid #cfd5e2; overflow: hidden; user-select: none; }
.dbs-bg { position: absolute; inset: 0; background: #f6f5f1; transform-origin: center top; padding: 12px; display: flex; flex-direction: column; gap: 10px; }
.dbs-top { display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; }
.dbs-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.dbs-card { padding: 10px; border-radius: 10px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; text-align: left; }
.dbs-scrim { position: absolute; inset: 0; background: #07090e; opacity: 0; pointer-events: none; z-index: 3; }
.dbs-sheet { position: absolute; inset: auto 0 0 0; height: 186px; background: #fff; border-top: 1px solid #cfd5e2; border-radius: 16px 16px 0 0; z-index: 5; cursor: grab; touch-action: none; }
.dbs-lip { height: 44px; padding: 6px 12px; border-bottom: 1px solid #e6e9f0; display: flex; flex-direction: column; justify-content: center; gap: 4px; }
.dbs-grab { width: 32px; height: 4px; border-radius: 999px; background: #c2c8d6; margin: 0 auto; }
.dbs-row { display: flex; justify-content: space-between; font-size: 11px; font-weight: 600; }
.dbs-info { padding: 10px 12px; font: 500 11px ui-monospace, monospace; color: #525866; }
.dbs-bar { display: flex; gap: 5px; justify-content: center; flex-wrap: wrap; }
.dbs-bar button { height: 28px; padding: 0 8px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 11px; cursor: pointer; }
.dbs-bar button.is-on { background: #14161a; color: #fff; border-color: #14161a; }
@media (prefers-reduced-motion: reduce) { .dbs-bg, .dbs-scrim, .dbs-sheet { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const bg = document.getElementById("dbs-bg");
const scrim = document.getElementById("dbs-scrim");
const sheet = document.getElementById("dbs-sheet");
const badge = document.getElementById("dbs-badge");
const pEl = document.getElementById("dbs-p");
const info = document.getElementById("dbs-info");
const MIN_SCALE = ${scaleMinPct} / 100, MAX_R = ${radiusMax}, DUR = ${dur}, TRAVEL = 142;
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let p = 0.5, mode = "modal", blend = 1, tapsA = 0, tapsB = 0, rafP = 0, rafM = 0;
const drag = { active: false, id: null, y0: 0, p0: 0 };
function render() {
  const allow = !reduceMotion();
  const eff = blend;
  const sc = allow ? 1 - p * eff * (1 - MIN_SCALE) : 1;
  const r = allow ? p * eff * MAX_R : 0;
  const dy = allow ? p * eff * 10 : 0;
  const op = p * eff * 0.36;
  bg.style.transform = "translate3d(0," + dy.toFixed(2) + "px,0) scale(" + sc.toFixed(4) + ")";
  bg.style.borderRadius = r.toFixed(2) + "px";
  scrim.style.opacity = op.toFixed(3);
  scrim.style.pointerEvents = (mode === "modal" && p > 0.02) ? "auto" : "none";
  sheet.style.transform = "translate3d(0," + ((1 - p) * TRAVEL).toFixed(2) + "px,0)";
  pEl.textContent = p.toFixed(2);
  info.textContent = "scale " + sc.toFixed(3) + " · radius " + r.toFixed(1) + "px · scrim " + op.toFixed(2);
}
function animP(dest) {
  cancelAnimationFrame(rafP);
  if (reduceMotion()) { p = dest; render(); return; }
  const from = p, t0 = performance.now();
  function step(now) {
    const raw = Math.min(1, (now - t0) / DUR);
    const eased = 1 - Math.pow(1 - raw, 3);
    p = from + (dest - from) * eased; render();
    if (raw < 1) rafP = requestAnimationFrame(step);
  }
  rafP = requestAnimationFrame(step);
}
function setMode(next) {
  mode = next;
  badge.textContent = next === "non-modal" ? "NON-MODAL" : "MODAL";
  document.querySelectorAll("#dbs [data-mode]").forEach((b) => b.classList.toggle("is-on", b.getAttribute("data-mode") === mode));
  cancelAnimationFrame(rafM);
  const dest = next === "non-modal" ? 0 : 1;
  if (reduceMotion()) { blend = dest; render(); return; }
  const from = blend, t0 = performance.now();
  function step(now) {
    const raw = Math.min(1, (now - t0) / DUR);
    blend = from + (dest - from) * (1 - Math.pow(1 - raw, 3)); render();
    if (raw < 1) rafM = requestAnimationFrame(step);
  }
  rafM = requestAnimationFrame(step);
}
sheet.addEventListener("pointerdown", (e) => { cancelAnimationFrame(rafP); drag.active = true; drag.id = e.pointerId; drag.y0 = e.clientY; drag.p0 = p; });
window.addEventListener("pointermove", (e) => { if (!drag.active || e.pointerId !== drag.id) return; p = Math.max(0, Math.min(1, drag.p0 + (drag.y0 - e.clientY) / TRAVEL)); render(); });
window.addEventListener("pointerup", (e) => { if (!drag.active || e.pointerId !== drag.id) return; drag.active = false; animP(p < 0.25 ? 0 : p < 0.75 ? 0.5 : 1); });
scrim.addEventListener("click", () => { if (mode === "modal" && p > 0.02) animP(0); });
document.getElementById("dbs-a").addEventListener("click", () => { tapsA += 1; document.getElementById("dbs-a-n").textContent = String(tapsA); });
document.getElementById("dbs-b").addEventListener("click", () => { tapsB += 1; document.getElementById("dbs-b-n").textContent = String(tapsB); });
document.querySelectorAll("#dbs [data-mode]").forEach((b) => b.addEventListener("click", () => setMode(b.getAttribute("data-mode"))));
document.querySelectorAll("#dbs [data-p]").forEach((b) => b.addEventListener("click", () => animP(Number(b.getAttribute("data-p")))));
render();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-dbs-shell";
      shell.innerHTML = `
        <div class="st-dbs-phone" data-phone>
          <div class="st-dbs-bg-app" data-bg>
            <div class="st-dbs-app-bar">
              <span class="st-dbs-app-title">Underlying App View</span>
              <span class="st-dbs-mode-badge" data-mode-badge>MODAL · RECEDING</span>
            </div>
            <div class="st-dbs-cards">
              <button type="button" class="st-dbs-card-btn" data-card="A">
                <span class="st-dbs-card-name">Card A</span>
                <span class="st-dbs-card-meta" data-card-meta="A">0 taps</span>
              </button>
              <button type="button" class="st-dbs-card-btn" data-card="B">
                <span class="st-dbs-card-name">Card B</span>
                <span class="st-dbs-card-meta" data-card-meta="B">0 taps</span>
              </button>
            </div>
            <div class="st-dbs-bg-rows" aria-hidden="true">
              <div class="st-dbs-bg-row"><span>Cards A &amp; B stay clickable in Non-Modal</span><span>live</span></div>
              <div class="st-dbs-bg-row"><span>Modal scrim blocks background taps</span><span>scrim</span></div>
              <div class="st-dbs-bg-row"><span>Drag sheet lip to scrub depth p</span><span>0..1</span></div>
            </div>
          </div>
          <div class="st-dbs-scrim" data-scrim aria-hidden="true"></div>
          <div class="st-dbs-sheet" data-sheet role="region" aria-label="Gesture-scrubbed backdrop sheet">
            <div class="st-dbs-sheet-lip" data-lip>
              <div class="st-dbs-grabber"></div>
              <div class="st-dbs-sheet-row">
                <span>Drag lip to scrub depth</span>
                <span class="st-dbs-sheet-pct" data-pct>p = 0.50</span>
              </div>
            </div>
            <div class="st-dbs-sheet-body">
              <div class="st-dbs-metric-grid">
                <div class="st-dbs-metric-box">scale<b data-box-scale>0.970</b></div>
                <div class="st-dbs-metric-box">radius<b data-box-radius>8.0px</b></div>
                <div class="st-dbs-metric-box">dropY<b data-box-drop>5.0px</b></div>
                <div class="st-dbs-metric-box">scrim<b data-box-scrim>0.18</b></div>
              </div>
              <div class="st-dbs-explain" data-explain>Modal: background scales and rounds 1:1 with travel; scrim intercepts taps.</div>
            </div>
          </div>
        </div>
        <div class="st-dbs-bar">
          <div class="st-dbs-seg" role="group" aria-label="Sheet modality">
            <button type="button" class="is-active" data-dbs-mode="modal" aria-pressed="true">Modal</button>
            <button type="button" data-dbs-mode="non-modal" aria-pressed="false">Non-Modal</button>
          </div>
          <button type="button" class="st-dbs-btn" data-dbs-prog="0">0%</button>
          <button type="button" class="st-dbs-btn is-active" data-dbs-prog="0.5">50%</button>
          <button type="button" class="st-dbs-btn" data-dbs-prog="1">100%</button>
          <button type="button" class="st-dbs-btn" data-dbs-act="interrupt">Interrupt</button>
        </div>
        <div class="st-dbs-telemetry" data-telemetry>
          <span class="is-accent">p: <b data-tel-p>0.50</b></span>
          <span>scale: <b data-tel-scale>0.970</b></span>
          <span>radius: <b data-tel-radius>8.0px</b></span>
          <span>dropY: <b data-tel-drop>5.0px</b></span>
          <span>scrim: <b data-tel-scrim>0.18</b></span>
          <span class="is-success">bg taps: <b data-tel-taps>A(0) B(0)</b></span>
        </div>
      `;
      container.appendChild(shell);

      const MAX_DROP_Y = 10;
      const MAX_SCRIM = 0.36;

      const bgAppEl = shell.querySelector("[data-bg]");
      const scrimEl = shell.querySelector("[data-scrim]");
      const sheetEl = shell.querySelector("[data-sheet]");
      const lipEl = shell.querySelector("[data-lip]");
      const modeBadgeEl = shell.querySelector("[data-mode-badge]");
      const explainEl = shell.querySelector("[data-explain]");
      const pctEl = shell.querySelector("[data-pct]");

      const cardA = shell.querySelector('[data-card="A"]');
      const cardB = shell.querySelector('[data-card="B"]');
      const cardAMeta = shell.querySelector('[data-card-meta="A"]');
      const cardBMeta = shell.querySelector('[data-card-meta="B"]');

      const boxScale = shell.querySelector("[data-box-scale]");
      const boxRadius = shell.querySelector("[data-box-radius]");
      const boxDrop = shell.querySelector("[data-box-drop]");
      const boxScrim = shell.querySelector("[data-box-scrim]");

      const telP = shell.querySelector("[data-tel-p]");
      const telScale = shell.querySelector("[data-tel-scale]");
      const telRadius = shell.querySelector("[data-tel-radius]");
      const telDrop = shell.querySelector("[data-tel-drop]");
      const telScrim = shell.querySelector("[data-tel-scrim]");
      const telTaps = shell.querySelector("[data-tel-taps]");

      const modeBtns = Array.from(shell.querySelectorAll("[data-dbs-mode]"));
      const progBtns = Array.from(shell.querySelectorAll("[data-dbs-prog]"));
      const interruptBtn = shell.querySelector('[data-dbs-act="interrupt"]');

      function getTravel() {
        const diff = (sheetEl.offsetHeight || 0) - (lipEl.offsetHeight || 0);
        if (diff > 20) return diff;
        return shell.closest(".ml-card-stage") ? 66 : 142;
      }

      function getSettleDur() {
        return clamp(readCssNumber(shell, "--s-dur", 280), 180, 420);
      }

      function getMinScale() {
        const pct = clamp(readCssNumber(shell, "--s-scale-min", 94), 90, 98);
        return pct / 100;
      }

      function getMaxRadius() {
        return clamp(readCssNumber(shell, "--s-radius", 16), 8, 24);
      }

      function getEasing() {
        return readCssString(shell, "--s-ease", "cubic-bezier(0.22, 1, 0.36, 1)");
      }

      const state = {
        p: 0.5,
        mode: "modal",
        modeBlend: 1,
        tapsA: 0,
        tapsB: 0,
        rafP: 0,
        rafMode: 0,
        interruptTimer: null
      };

      const drag = {
        active: false,
        pointerId: null,
        startY: 0,
        startP: 0,
        samples: []
      };

      function syncProgButtons(targetP) {
        progBtns.forEach((btn) => {
          const v = Number(btn.getAttribute("data-dbs-prog"));
          btn.classList.toggle("is-active", Math.abs(v - targetP) < 0.08);
        });
      }

      function render() {
        const p = clamp(state.p, 0, 1);
        const effModal = clamp(state.modeBlend, 0, 1);
        const allowTransform = !isReducedMotion(shell, ctx);
        const minScale = getMinScale();
        const maxRadius = getMaxRadius();
        const travel = getTravel();

        const scale = allowTransform ? clamp(1 - p * effModal * (1 - minScale), 0.85, 1.02) : 1;
        const radius = allowTransform ? Math.max(0, p * effModal * maxRadius) : 0;
        const dropY = allowTransform ? Math.max(0, p * effModal * MAX_DROP_Y) : 0;
        const scrimOp = clamp(p * effModal * MAX_SCRIM, 0, 0.8);

        bgAppEl.style.transform = `translate3d(0, ${dropY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        bgAppEl.style.borderRadius = `${radius.toFixed(2)}px`;

        scrimEl.style.opacity = scrimOp.toFixed(3);
        scrimEl.style.pointerEvents = (state.mode === "modal" && p > 0.02) ? "auto" : "none";

        const sheetY = (1 - p) * travel;
        sheetEl.style.transform = `translate3d(0, ${sheetY.toFixed(2)}px, 0)`;

        pctEl.textContent = `p = ${p.toFixed(2)}`;
        boxScale.textContent = scale.toFixed(3);
        boxRadius.textContent = `${radius.toFixed(1)}px`;
        boxDrop.textContent = `${dropY.toFixed(1)}px`;
        boxScrim.textContent = scrimOp.toFixed(2);

        if (telP) telP.textContent = p.toFixed(2);
        if (telScale) telScale.textContent = scale.toFixed(3);
        if (telRadius) telRadius.textContent = `${radius.toFixed(1)}px`;
        if (telDrop) telDrop.textContent = `${dropY.toFixed(1)}px`;
        if (telScrim) telScrim.textContent = scrimOp.toFixed(2);
        if (telTaps) telTaps.textContent = `A(${state.tapsA}) B(${state.tapsB})`;
        syncProgButtons(p);
      }

      function animateProgressTo(targetP, silent) {
        if (state.rafP) {
          cancelAnimationFrame(state.rafP);
          state.rafP = 0;
        }
        const dest = clamp(targetP, 0, 1);
        const rm = isReducedMotion(shell, ctx);
        const dur = rm ? 0 : Math.round(getSettleDur() * getDurationFactor(shell));
        if (!silent) {
          ctx.emit(`Drawer Backdrop Scale · p → ${Math.round(dest * 100)}% (${state.mode}${rm ? ", reduced-motion" : ""})`);
        }
        if (dur <= 0 || Math.abs(dest - state.p) < 0.001) {
          state.p = dest;
          render();
          return;
        }
        const fromP = state.p;
        const easeStr = getEasing();
        const startT = performance.now();
        function frame(now) {
          const raw = clamp((now - startT) / dur, 0, 1);
          const eased = evalEase(easeStr, raw);
          state.p = clamp(lerp(fromP, dest, eased), 0, 1);
          render();
          if (raw < 1) {
            state.rafP = requestAnimationFrame(frame);
          } else {
            state.rafP = 0;
            state.p = dest;
            render();
          }
        }
        state.rafP = requestAnimationFrame(frame);
      }

      function setMode(nextMode, silent) {
        state.mode = nextMode === "non-modal" ? "non-modal" : "modal";
        const isNonModal = state.mode === "non-modal";

        modeBtns.forEach((b) => {
          const on = b.getAttribute("data-dbs-mode") === state.mode;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });

        modeBadgeEl.textContent = isNonModal ? "NON-MODAL · 1.000 LIVE" : "MODAL · RECEDING";
        modeBadgeEl.classList.toggle("is-nonmodal", isNonModal);
        explainEl.textContent = isNonModal
          ? "Non-Modal: background stays locked at scale 1.000 / 0px radius; Cards A & B remain live."
          : "Modal: background scales and rounds 1:1 with travel; scrim intercepts taps.";

        if (!silent) {
          ctx.emit(`Drawer Backdrop Scale · mode → ${state.mode} (${isNonModal ? "scale 1.000 live click-through" : "Z-depth recession active"})`);
        }

        if (state.rafMode) {
          cancelAnimationFrame(state.rafMode);
          state.rafMode = 0;
        }
        const destBlend = isNonModal ? 0 : 1;
        const rm = isReducedMotion(shell, ctx);
        const dur = rm ? 0 : Math.round(getSettleDur() * getDurationFactor(shell));
        if (dur <= 0 || Math.abs(destBlend - state.modeBlend) < 0.001) {
          state.modeBlend = destBlend;
          render();
          return;
        }
        const fromBlend = state.modeBlend;
        const easeStr = getEasing();
        const startT = performance.now();
        function frame(now) {
          const raw = clamp((now - startT) / dur, 0, 1);
          const eased = evalEase(easeStr, raw);
          state.modeBlend = clamp(lerp(fromBlend, destBlend, eased), 0, 1);
          render();
          if (raw < 1) {
            state.rafMode = requestAnimationFrame(frame);
          } else {
            state.rafMode = 0;
            state.modeBlend = destBlend;
            render();
          }
        }
        state.rafMode = requestAnimationFrame(frame);
      }

      function onCardTap(which) {
        const btn = which === "B" ? cardB : cardA;
        if (which === "A") {
          state.tapsA += 1;
          cardAMeta.textContent = `${state.tapsA} tap${state.tapsA === 1 ? "" : "s"}`;
        } else {
          state.tapsB += 1;
          cardBMeta.textContent = `${state.tapsB} tap${state.tapsB === 1 ? "" : "s"}`;
        }
        btn.classList.add("is-ping");
        ctx.setTimeout(() => btn.classList.remove("is-ping"), 320);
        render();
        ctx.emit(`Drawer Backdrop Scale · Card ${which} tapped live (${state.mode}, scale ${boxScale.textContent})`);
      }

      function onScrimClick() {
        if (state.mode === "modal" && state.p > 0.02) {
          if (state.interruptTimer) {
            ctx.clearTimeout(state.interruptTimer);
            state.interruptTimer = null;
          }
          animateProgressTo(0, true);
          ctx.emit("Drawer Backdrop Scale · Modal scrim intercepted tap and dismissed sheet");
        }
      }

      function onSheetPointerDown(e) {
        if (e.button !== undefined && e.button !== 0) return;
        if (state.interruptTimer) {
          ctx.clearTimeout(state.interruptTimer);
          state.interruptTimer = null;
        }
        if (state.rafP) {
          cancelAnimationFrame(state.rafP);
          state.rafP = 0;
        }
        drag.active = true;
        drag.pointerId = e.pointerId;
        drag.startY = e.clientY;
        drag.startP = state.p;
        drag.samples = [{ p: state.p, t: performance.now() }];
      }

      function onWindowPointerMove(e) {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        const travel = getTravel();
        const deltaP = (drag.startY - e.clientY) / travel;
        state.p = clamp(drag.startP + deltaP, 0, 1);
        const now = performance.now();
        drag.samples.push({ p: state.p, t: now });
        while (drag.samples.length > 2 && drag.samples[0].t < now - 85) {
          drag.samples.shift();
        }
        render();
      }

      function onWindowPointerEnd(e) {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        drag.active = false;
        let vp = 0;
        if (drag.samples.length >= 2) {
          const first = drag.samples[0];
          const last = drag.samples[drag.samples.length - 1];
          const dt = last.t - first.t;
          if (dt > 0 && performance.now() - last.t < 70) {
            vp = (last.p - first.p) / dt;
          }
        }
        const projectedP = clamp(state.p + vp * 140, 0, 1);
        const anchors = [0, 0.5, 1];
        let best = anchors[0];
        let bestDist = Infinity;
        anchors.forEach((a) => {
          const d = Math.abs(a - projectedP);
          if (d < bestDist) {
            bestDist = d;
            best = a;
          }
        });
        animateProgressTo(best, false);
      }

      function runInterruptScrub() {
        if (state.interruptTimer) {
          ctx.clearTimeout(state.interruptTimer);
          state.interruptTimer = null;
        }
        const firstDest = state.p >= 0.75 ? 0 : 1;
        animateProgressTo(firstDest, true);
        const rm = isReducedMotion(shell, ctx);
        const waitMs = rm ? 60 : Math.max(85, Math.round(getSettleDur() * getDurationFactor(shell) * 0.42));
        state.interruptTimer = ctx.setTimeout(() => {
          state.interruptTimer = null;
          ctx.emit(`Drawer Backdrop Scale · mid-flight scrub interrupted at p=${state.p.toFixed(2)} → 50%`);
          animateProgressTo(0.5, true);
        }, waitMs);
      }

      cardA.addEventListener("click", () => onCardTap("A"));
      cardB.addEventListener("click", () => onCardTap("B"));
      scrimEl.addEventListener("click", onScrimClick);
      sheetEl.addEventListener("pointerdown", onSheetPointerDown);
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerEnd);
      window.addEventListener("pointercancel", onWindowPointerEnd);

      modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => setMode(btn.getAttribute("data-dbs-mode"), false));
      });
      progBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          if (state.interruptTimer) {
            ctx.clearTimeout(state.interruptTimer);
            state.interruptTimer = null;
          }
          animateProgressTo(Number(btn.getAttribute("data-dbs-prog")), false);
        });
      });
      if (interruptBtn) {
        interruptBtn.addEventListener("click", runInterruptScrub);
      }

      let resizeObserver = null;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(render);
        resizeObserver.observe(sheetEl);
      }
      let mutationObserver = null;
      if (typeof MutationObserver === "function" && container) {
        mutationObserver = new MutationObserver(render);
        mutationObserver.observe(container, { attributes: true, attributeFilter: ["class", "style"] });
      }
      window.addEventListener("resize", render);

      function trigger() {
        const next = state.p < 0.25 ? 0.5 : state.p < 0.85 ? 1 : 0;
        animateProgressTo(next, false);
      }

      function reset() {
        if (state.interruptTimer) {
          ctx.clearTimeout(state.interruptTimer);
          state.interruptTimer = null;
        }
        if (state.rafP) {
          cancelAnimationFrame(state.rafP);
          state.rafP = 0;
        }
        if (state.rafMode) {
          cancelAnimationFrame(state.rafMode);
          state.rafMode = 0;
        }
        drag.active = false;
        state.p = 0.5;
        state.mode = "modal";
        state.modeBlend = 1;
        state.tapsA = 0;
        state.tapsB = 0;
        cardAMeta.textContent = "0 taps";
        cardBMeta.textContent = "0 taps";
        modeBtns.forEach((b) => {
          const on = b.getAttribute("data-dbs-mode") === "modal";
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        modeBadgeEl.textContent = "MODAL · RECEDING";
        modeBadgeEl.classList.remove("is-nonmodal");
        explainEl.textContent = "Modal: background scales and rounds 1:1 with travel; scrim intercepts taps.";
        render();
      }

      function destroy() {
        if (state.interruptTimer) {
          ctx.clearTimeout(state.interruptTimer);
          state.interruptTimer = null;
        }
        if (state.rafP) {
          cancelAnimationFrame(state.rafP);
          state.rafP = 0;
        }
        if (state.rafMode) {
          cancelAnimationFrame(state.rafMode);
          state.rafMode = 0;
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        if (mutationObserver) {
          mutationObserver.disconnect();
          mutationObserver = null;
        }
        window.removeEventListener("resize", render);
        window.removeEventListener("pointermove", onWindowPointerMove);
        window.removeEventListener("pointerup", onWindowPointerEnd);
        window.removeEventListener("pointercancel", onWindowPointerEnd);
        sheetEl.removeEventListener("pointerdown", onSheetPointerDown);
        scrimEl.removeEventListener("click", onScrimClick);
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          render();
        }
      };
    }
  });

  /* ==========================================================================
   * 40. Task Stack Aggregation (Feedback)
   * ========================================================================== */
  reg.register({
    id: "task-stack-aggregation",
    title: "Task Stack Aggregation",
    category: "Feedback",
    tagline: "Single-vessel concurrent task aggregation with failure priority promotion, continuous leading SVG glyph handoff across determinate/unknown-duration states, and task-level summary reveal.",
    specLabel: "280ms · single vessel · glyph handoff",
    hint: "Add Upload or AI tasks to aggregate inside one vessel, inject a Failure for priority promotion, expand the upward summary tray, or test mid-morph Interrupt.",
    triggers: "+ Upload · + AI Task · Inject Fail · Expand Summary · Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Morph Duration", type: "range", min: 160, max: 420, step: 20, unit: "ms", value: 280 },
      { key: "--s-glyph", label: "Glyph Handoff", type: "range", min: 100, max: 280, step: 20, unit: "ms", value: 180 },
      { key: "--s-radius", label: "Expanded Radius", type: "range", min: 14, max: 28, step: 2, unit: "px", value: 20 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Generic width/height surface morphing reuses existing Study #18 contextual-morph; this study isolates four dedicated multi-task orchestration mechanics inside one bottom-docked matte obsidian vessel. Concurrent jobs aggregate into a single headline (such as 2 项后台任务进行中 with a +N badge) instead of stacking banners. Any failed task automatically promotes to primary priority with inline retry. A persistent 20x20 leading SVG anchor hands off continuously across determinate progress ring, honest unknown-duration orbital arc (zero fake percentages), error alert, and a single emerald completion check paired with a normalized 全部完成 title. An upward bottom-dock chevron (∧ to ∨) reveals the fixed-width task summary tray without mid-morph text reflow.",
    useWhen: [
      "Workspaces running concurrent background uploads, exports, indexing, or AI generation tasks that need a single calm bottom-docked vessel without stacked notification clutter",
      "Mixed determinate and unknown-duration pipelines where failures must promote immediately and unknown-duration AI jobs must never display fabricated percentages"
    ],
    avoidWhen: [
      "Generic container width/height surface morphing without concurrent task queues or priority rules (reuse Study #18 contextual-morph)",
      "Transient one-shot confirmations like link copied (use Study #7 toast-stack instead)",
      "Blocking destructive decisions that require immediate user confirmation before continuing (use a modal dialog)"
    ],
    scenarios: [
      "Queuing an upload and an unknown-duration AI job concurrently so the vessel aggregates into 2 项后台任务进行中 with a +1 badge and hands off the leading SVG glyph from determinate ring to orbital arc with zero fake percent",
      "Injecting a failed task mid-flight so failure priority immediately promotes the error alert glyph, crimson rim, and inline retry action inside the expanded tray",
      "Completing all queued jobs to transition the leading glyph to a single emerald check and normalize the header to 全部完成 while interrupting expand/collapse mid-morph with zero jump"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 280, 160, 420);
      const glyph = clamp(parseFloat(p["--s-glyph"]) || 180, 100, 280);
      const radius = clamp(parseFloat(p["--s-radius"]) || 20, 14, 28);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="tsa-wrap" id="tsa">
  <div class="tsa-dock">
    <div class="tsa-vessel" id="tsa-vessel">
      <div class="tsa-head" id="tsa-head" role="button" tabindex="0" aria-expanded="false">
        <div class="tsa-glyph" id="tsa-glyph" data-mode="determinate-ring" aria-hidden="true">
          <svg viewBox="0 0 20 20" width="20" height="20">
            <g class="tsa-gl tsa-det"><circle cx="10" cy="10" r="7" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/><circle id="tsa-arc" cx="10" cy="10" r="7" fill="none" stroke="#60a5fa" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="43.98" stroke-dashoffset="28" transform="rotate(-90 10 10)"/></g>
            <g class="tsa-gl tsa-ind"><circle cx="10" cy="10" r="7" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="2"/><g class="tsa-orbit"><circle cx="10" cy="10" r="7" fill="none" stroke="#93c5fd" stroke-width="2.1" stroke-linecap="round" stroke-dasharray="16 28"/></g></g>
            <g class="tsa-gl tsa-err"><circle cx="10" cy="10" r="7.5" fill="rgba(248,113,113,.18)" stroke="#f87171" stroke-width="1.7"/><line x1="10" y1="6.4" x2="10" y2="10.7" stroke="#f87171" stroke-width="1.9" stroke-linecap="round"/><circle cx="10" cy="13.5" r="1.05" fill="#f87171"/></g>
            <g class="tsa-gl tsa-ok"><circle cx="10" cy="10" r="7.5" fill="rgba(52,211,153,.18)" stroke="#34d399" stroke-width="1.7"/><path class="tsa-check" d="M6.6 10.2 L9.0 12.6 L13.7 7.6" fill="none" stroke="#34d399" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>
          </svg>
        </div>
        <span class="tsa-title" id="tsa-title">上传 资源包_v3.zip</span>
        <span class="tsa-meta" id="tsa-meta">36%</span>
        <span class="tsa-badge is-empty" id="tsa-badge">+0</span>
        <svg class="tsa-chev" viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true"><path d="M4.2 9.6L8 5.8L11.8 9.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </div>
      <div class="tsa-tray" id="tsa-tray"></div>
    </div>
  </div>
  <div class="tsa-bar">
    <button type="button" data-act="upload">+ Upload</button>
    <button type="button" data-act="ai">+ AI Task</button>
    <button type="button" data-act="fail">Inject Fail</button>
    <button type="button" data-act="done">All Done</button>
  </div>
</div>`;
      const css = `.tsa-wrap { --s-dur: ${dur}ms; --s-glyph: ${glyph}ms; --s-radius: ${radius}px; --s-ease: ${ease}; font-family: system-ui, sans-serif; width: 320px; display: flex; flex-direction: column; gap: 10px; }
.tsa-dock { min-height: 170px; display: flex; align-items: flex-end; justify-content: center; }
.tsa-vessel { background: #12151b; color: #f4f5f7; border: 1px solid rgba(255,255,255,.12); overflow: hidden; box-shadow: 0 18px 40px -12px rgba(10,12,18,.42); transition: width var(--s-dur) var(--s-ease), height var(--s-dur) var(--s-ease), border-radius var(--s-dur) var(--s-ease), border-color 180ms ease; }
.tsa-vessel.is-err { border-color: rgba(248,113,113,.55); }
.tsa-vessel.is-ok { border-color: rgba(52,211,153,.48); }
.tsa-head { height: 40px; padding: 0 11px; display: flex; align-items: center; gap: 8px; cursor: pointer; white-space: nowrap; }
.tsa-glyph { width: 20px; height: 20px; flex-shrink: 0; }
.tsa-gl { transform-box: fill-box; transform-origin: center; opacity: 0; transform: scale(.72); transition: opacity var(--s-glyph) ease, transform var(--s-glyph) var(--s-ease); }
.tsa-glyph[data-mode="determinate-ring"] .tsa-det, .tsa-glyph[data-mode="indeterminate-arc"] .tsa-ind, .tsa-glyph[data-mode="error-alert"] .tsa-err, .tsa-glyph[data-mode="success-check"] .tsa-ok { opacity: 1; transform: scale(1); }
.tsa-orbit { transform-origin: 10px 10px; animation: tsaSpin 950ms linear infinite; }
@keyframes tsaSpin { to { transform: rotate(360deg); } }
.tsa-check { stroke-dasharray: 14; stroke-dashoffset: 14; transition: stroke-dashoffset var(--s-glyph) var(--s-ease); }
.tsa-glyph[data-mode="success-check"] .tsa-check { stroke-dashoffset: 0; }
.tsa-title { font-size: 12px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; flex: 1; }
.tsa-meta { font: 500 10.5px ui-monospace, monospace; color: #98a0b0; }
.tsa-badge { height: 19px; padding: 0 6px; border-radius: 999px; background: rgba(255,255,255,.13); font: 600 10px ui-monospace, monospace; display: inline-flex; align-items: center; }
.tsa-badge.is-empty { display: none; }
.tsa-chev { color: #98a0b0; transition: transform 200ms var(--s-ease); flex-shrink: 0; }
.tsa-vessel.is-open .tsa-chev { transform: rotate(180deg); }
.tsa-tray { width: 300px; padding: 6px 9px 10px; border-top: 1px solid rgba(255,255,255,.09); display: flex; flex-direction: column; gap: 5px; }
.tsa-row { display: flex; justify-content: space-between; padding: 6px 8px; border-radius: 8px; background: #1b2029; font-size: 11px; }
.tsa-bar { display: flex; gap: 5px; justify-content: center; flex-wrap: wrap; }
.tsa-bar button { height: 28px; padding: 0 8px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 11px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .tsa-vessel, .tsa-gl, .tsa-check, .tsa-chev { transition-duration: 0.01ms !important; } .tsa-orbit { animation: none !important; } }`;
      const js = `const vessel = document.getElementById("tsa-vessel");
const head = document.getElementById("tsa-head");
const glyph = document.getElementById("tsa-glyph");
const arc = document.getElementById("tsa-arc");
const titleEl = document.getElementById("tsa-title");
const metaEl = document.getElementById("tsa-meta");
const badgeEl = document.getElementById("tsa-badge");
const tray = document.getElementById("tsa-tray");
const CIRC = 2 * Math.PI * 7;
let seq = 1, open = false;
const tasks = [{ id: seq++, kind: "determinate", title: "上传 资源包_v3.zip", status: "running", progress: 36, elapsed: 1.2 }];
function pick() {
  const errs = tasks.filter((t) => t.status === "error");
  if (errs.length) return { primary: errs[errs.length - 1], mode: "error-alert", headTitle: errs[errs.length - 1].title, headMeta: "失败 · 待重试", extra: tasks.length - 1 };
  const run = tasks.filter((t) => t.status === "running");
  if (run.length >= 2) {
    const hasInd = run.some((t) => t.kind === "indeterminate");
    const avg = Math.round(run.reduce((s, t) => s + t.progress, 0) / run.length);
    return { primary: run[run.length - 1], mode: hasInd ? "indeterminate-arc" : "determinate-ring", headTitle: run.length + " 项后台任务进行中", headMeta: hasInd ? run[run.length - 1].elapsed.toFixed(1) + "s" : avg + "%", extra: tasks.length - 1, avg };
  }
  if (run.length === 1) {
    const t = run[0];
    return { primary: t, mode: t.kind === "determinate" ? "determinate-ring" : "indeterminate-arc", headTitle: t.title, headMeta: t.kind === "determinate" ? Math.round(t.progress) + "%" : t.elapsed.toFixed(1) + "s", extra: tasks.length - 1, avg: t.progress };
  }
  return { primary: tasks[tasks.length - 1], mode: "success-check", headTitle: "全部完成", headMeta: tasks.length + " 项已就绪", extra: 0 };
}
function render() {
  const info = pick();
  vessel.classList.toggle("is-open", open);
  vessel.classList.toggle("is-err", info.mode === "error-alert");
  vessel.classList.toggle("is-ok", info.mode === "success-check");
  head.setAttribute("aria-expanded", String(open));
  glyph.setAttribute("data-mode", info.mode);
  if (info.mode === "determinate-ring") arc.setAttribute("stroke-dashoffset", (CIRC * (1 - (info.avg || 0) / 100)).toFixed(2));
  titleEl.textContent = info.headTitle;
  metaEl.textContent = info.headMeta;
  badgeEl.textContent = "+" + info.extra;
  badgeEl.classList.toggle("is-empty", info.extra <= 0);
  tray.innerHTML = tasks.map((t) => '<div class="tsa-row"><span>' + t.title + '</span><span>' + (t.status === "error" ? "失败" : t.status === "completed" ? "已完成" : t.kind === "determinate" ? Math.round(t.progress) + "%" : t.elapsed.toFixed(1) + "s · 未知") + '</span></div>').join("");
  vessel.style.width = open ? "300px" : "248px";
  vessel.style.height = open ? (40 + tray.scrollHeight + 2) + "px" : "40px";
  vessel.style.borderRadius = open ? "${radius}px" : "999px";
}
head.addEventListener("click", () => { open = !open; render(); });
document.querySelectorAll("#tsa [data-act]").forEach((b) => b.addEventListener("click", () => {
  const a = b.getAttribute("data-act");
  if (a === "upload") tasks.push({ id: seq++, kind: "determinate", title: "上传 切图_2x.fig", status: "running", progress: 24, elapsed: 0.2 });
  else if (a === "ai") tasks.push({ id: seq++, kind: "indeterminate", title: "AI 变更摘要生成", status: "running", progress: 0, elapsed: 0.4 });
  else if (a === "fail") tasks.push({ id: seq++, kind: "indeterminate", title: "校验签名超时", status: "error", progress: 0, elapsed: 1.8 });
  else if (a === "done") tasks.forEach((t) => { t.status = "completed"; if (t.kind === "determinate") t.progress = 100; });
  render();
}));
render();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const CIRCUMFERENCE = 2 * Math.PI * 7;
      const COMPACT_H = 40;
      const PILL_R = COMPACT_H / 2;

      const shell = document.createElement("div");
      shell.className = "st-tsa-shell";
      shell.innerHTML = `
        <div class="st-tsa-stage" data-stage>
          <div class="st-tsa-mock" aria-hidden="true">
            <div class="st-tsa-mock-head">
              <span class="st-tsa-mock-title">Workspace Canvas</span>
              <span class="st-tsa-mock-pill" data-mock-state>ACTIVE · 1 TASK</span>
            </div>
            <div class="st-tsa-mock-lines">
              <div class="st-tsa-mock-line" style="width:84%;"></div>
              <div class="st-tsa-mock-line" style="width:62%;"></div>
            </div>
          </div>

          <div class="st-tsa-dock" data-dock>
            <div class="st-tsa-idle" data-idle>No background tasks (Idle) · Queue a task below</div>

            <div class="st-tsa-vessel" data-vessel role="region" aria-label="Single-vessel task aggregation capsule">
              <div class="st-tsa-vessel-inner" data-vessel-inner>
                <div class="st-tsa-head-row" data-head-row role="button" tabindex="0" aria-expanded="false">
                  <div class="st-tsa-glyph" data-glyph data-mode="determinate-ring" aria-hidden="true">
                    <svg class="st-tsa-glyph-svg" viewBox="0 0 20 20">
                      <g class="st-tsa-g-layer st-tsa-g-det">
                        <circle class="st-tsa-det-track" cx="10" cy="10" r="7" />
                        <circle class="st-tsa-det-arc" data-det-arc cx="10" cy="10" r="7" stroke-dasharray="43.98" stroke-dashoffset="29" />
                      </g>
                      <g class="st-tsa-g-layer st-tsa-g-ind">
                        <circle class="st-tsa-det-track" cx="10" cy="10" r="7" />
                        <g class="st-tsa-ind-orbit">
                          <circle class="st-tsa-ind-arc" cx="10" cy="10" r="7" stroke-dasharray="16 28" stroke-dashoffset="0" />
                        </g>
                      </g>
                      <g class="st-tsa-g-layer st-tsa-g-err">
                        <circle class="st-tsa-err-ring" cx="10" cy="10" r="7.5" />
                        <line class="st-tsa-err-mark" x1="10" y1="6.4" x2="10" y2="10.7" />
                        <circle cx="10" cy="13.5" r="1.05" fill="#f87171" />
                      </g>
                      <g class="st-tsa-g-layer st-tsa-g-ok">
                        <circle class="st-tsa-ok-ring" cx="10" cy="10" r="7.5" />
                        <path class="st-tsa-ok-check" d="M6.6 10.2 L9.0 12.6 L13.7 7.6" />
                      </g>
                    </svg>
                  </div>

                  <div class="st-tsa-primary-copy">
                    <span class="st-tsa-primary-title" data-title>上传 资源包_v3.zip</span>
                    <span class="st-tsa-primary-meta" data-meta>34%</span>
                  </div>

                  <span class="st-tsa-agg-badge is-empty" data-badge>+0</span>

                  <svg class="st-tsa-chevron" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M4.2 9.6L8 5.8L11.8 9.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </div>

                <div class="st-tsa-tray-body" data-tray></div>
              </div>
            </div>
          </div>
        </div>

        <div class="st-tsa-bar">
          <button type="button" class="st-tsa-btn" data-tsa-act="upload">+ Upload</button>
          <button type="button" class="st-tsa-btn" data-tsa-act="ai">+ AI Task</button>
          <button type="button" class="st-tsa-btn is-danger" data-tsa-act="fail">Inject Fail</button>
          <button type="button" class="st-tsa-btn" data-tsa-act="expand">Expand</button>
          <button type="button" class="st-tsa-btn" data-tsa-act="complete">All Done</button>
          <button type="button" class="st-tsa-btn is-accent" data-tsa-act="interrupt">Interrupt</button>
          <button type="button" class="st-tsa-btn" data-tsa-act="reset">Reset</button>
        </div>

        <div class="st-tsa-telemetry" data-telemetry>
          <span>tasks: <b data-tel-count>1</b></span>
          <span>primary: <b data-tel-primary>上传 资源包_v3.zip</b></span>
          <span class="is-accent">glyph: <b data-tel-glyph>determinate-ring</b></span>
          <span>vessel: <b data-tel-vessel>232×40px · R 999px</b></span>
        </div>

        <div class="st-tsa-probe" data-probe aria-hidden="true"></div>
      `;
      container.appendChild(shell);

      const stageEl = shell.querySelector("[data-stage]");
      const mockStateEl = shell.querySelector("[data-mock-state]");
      const idleNoteEl = shell.querySelector("[data-idle]");
      const vesselEl = shell.querySelector("[data-vessel]");
      const vesselInnerEl = shell.querySelector("[data-vessel-inner]");
      const headRowEl = shell.querySelector("[data-head-row]");
      const glyphAnchorEl = shell.querySelector("[data-glyph]");
      const detArcEl = shell.querySelector("[data-det-arc]");
      const primaryTitleEl = shell.querySelector("[data-title]");
      const primaryMetaEl = shell.querySelector("[data-meta]");
      const aggBadgeEl = shell.querySelector("[data-badge]");
      const trayBodyEl = shell.querySelector("[data-tray]");
      const probeEl = shell.querySelector("[data-probe]");

      const telCount = shell.querySelector("[data-tel-count]");
      const telPrimary = shell.querySelector("[data-tel-primary]");
      const telGlyph = shell.querySelector("[data-tel-glyph]");
      const telVessel = shell.querySelector("[data-tel-vessel]");
      const actBtns = Array.from(shell.querySelectorAll("[data-tsa-act]"));

      const UPLOAD_NAMES = ["资源包_v3.zip", "交互切图_2x.fig", "动效参数表.json", "版本说明_rc2.pdf"];
      const AI_NAMES = ["AI 变更摘要生成", "语义去重核查", "代码风格校验", "发布日志润色"];
      const ERROR_NAMES = ["校验签名超时", "索引写入中断", "分片合并失败"];

      let seqId = 1;
      let uploadIdx = 0;
      let aiIdx = 0;
      let errIdx = 0;
      let tickInterval = null;
      let lastTick = performance.now();

      const state = {
        tasks: [],
        expanded: false,
        box: { w: 232, h: COMPACT_H, r: PILL_R, isPillRest: true },
        rafMorph: 0,
        interruptTimers: []
      };

      function getMorphDur() {
        return clamp(readCssNumber(shell, "--s-dur", 280), 160, 420);
      }

      function getExpandedRadius() {
        return clamp(readCssNumber(shell, "--s-radius", 20), 14, 28);
      }

      function getEasing() {
        return readCssString(shell, "--s-ease", "cubic-bezier(0.22, 1, 0.36, 1)");
      }

      function clearInterruptTimers() {
        while (state.interruptTimers.length) {
          ctx.clearTimeout(state.interruptTimers.pop());
        }
      }

      function getTrayWidth() {
        const isCard = Boolean(shell.closest(".ml-card-stage"));
        const fallback = isCard ? 268 : 316;
        const avail = stageEl.clientWidth > 60 ? stageEl.clientWidth - (isCard ? 16 : 24) : fallback;
        return Math.round(clamp(avail, 210, isCard ? 286 : 324));
      }

      function formatTaskMeta(task) {
        if (task.status === "error") return "失败 · 待重试";
        if (task.status === "completed") return "已完成";
        if (task.kind === "determinate") return `${Math.round(task.progress)}%`;
        return `${task.elapsed.toFixed(1)}s`;
      }

      function computeSummary() {
        const count = state.tasks.length;
        if (count === 0) {
          return {
            count: 0,
            primary: null,
            glyphMode: "idle",
            headTitle: "",
            headMeta: "",
            metaTone: "",
            extra: 0,
            detProgress: 0
          };
        }

        const errs = state.tasks.filter((t) => t.status === "error");
        if (errs.length > 0) {
          const primary = errs[errs.length - 1];
          return {
            count,
            primary,
            glyphMode: "error-alert",
            headTitle: primary.title,
            headMeta: errs.length > 1 ? `${errs.length} 项失败` : "失败 · 待重试",
            metaTone: "is-error",
            extra: Math.max(0, count - 1),
            detProgress: 0
          };
        }

        const running = state.tasks.filter((t) => t.status === "running");
        if (running.length >= 2) {
          const primary = running[running.length - 1];
          const hasUnknownDuration = running.some((t) => t.kind === "indeterminate");
          if (hasUnknownDuration) {
            // Honest progress rule: never synthesize a fake % when any active task has unknown duration
            const leadInd = running.filter((t) => t.kind === "indeterminate").slice(-1)[0] || primary;
            return {
              count,
              primary,
              glyphMode: "indeterminate-arc",
              headTitle: `${running.length} 项后台任务进行中`,
              headMeta: `${leadInd.elapsed.toFixed(1)}s`,
              metaTone: "",
              extra: Math.max(0, count - 1),
              detProgress: 0
            };
          }
          const avgPct = running.reduce((acc, t) => acc + t.progress, 0) / running.length;
          return {
            count,
            primary,
            glyphMode: "determinate-ring",
            headTitle: `${running.length} 项后台任务进行中`,
            headMeta: `${Math.round(avgPct)}%`,
            metaTone: "",
            extra: Math.max(0, count - 1),
            detProgress: avgPct
          };
        }

        if (running.length === 1) {
          const primary = running[0];
          return {
            count,
            primary,
            glyphMode: primary.kind === "determinate" ? "determinate-ring" : "indeterminate-arc",
            headTitle: primary.title,
            headMeta: formatTaskMeta(primary),
            metaTone: "",
            extra: Math.max(0, count - 1),
            detProgress: primary.kind === "determinate" ? primary.progress : 0
          };
        }

        // All tasks completed: normalized "全部完成" title + single emerald check
        const primary = state.tasks[state.tasks.length - 1];
        return {
          count,
          primary,
          glyphMode: "success-check",
          headTitle: "全部完成",
          headMeta: count > 1 ? `${count} 项已就绪` : "已完成",
          metaTone: "is-success",
          extra: 0,
          detProgress: 100
        };
      }

      function measureTargetBox(summary) {
        const trayW = getTrayWidth();
        vesselInnerEl.style.setProperty("--s40-inner-w", `${trayW}px`);

        if (summary.count === 0) {
          return { w: 184, h: COMPACT_H, r: PILL_R, isPillRest: true };
        }

        if (state.expanded) {
          const computedMaxH = parseFloat(getComputedStyle(trayBodyEl).maxHeight);
          const rawTrayH = trayBodyEl.scrollHeight || (summary.count * 38 + 14);
          const trayRowsH = Number.isFinite(computedMaxH) && computedMaxH > 0
            ? Math.min(rawTrayH, computedMaxH)
            : rawTrayH;
          const totalH = COMPACT_H + Math.max(42, trayRowsH) + 2;
          return { w: trayW, h: totalH, r: getExpandedRadius(), isPillRest: false };
        }

        probeEl.style.fontSize = "12px";
        probeEl.style.fontWeight = "500";
        probeEl.style.fontFamily = "";
        probeEl.textContent = summary.headTitle;
        const titleW = Math.ceil(probeEl.getBoundingClientRect().width);

        probeEl.style.fontSize = "10.5px";
        probeEl.style.fontFamily = "var(--ml-font-mono)";
        probeEl.textContent = summary.headMeta;
        const metaW = Math.ceil(probeEl.getBoundingClientRect().width);
        probeEl.style.fontFamily = "";

        const badgeW = summary.extra > 0 ? 34 : 0;
        const chromeW = 10 + 20 + 8 + 6 + 8 + 14 + 11 + badgeW + 6;
        const targetW = clamp(titleW + metaW + chromeW, 174, trayW);
        return { w: targetW, h: COMPACT_H, r: PILL_R, isPillRest: true };
      }

      function applyBoxStyles(w, h, r, isPillRest) {
        vesselEl.style.width = `${w.toFixed(1)}px`;
        vesselEl.style.height = `${h.toFixed(1)}px`;
        vesselEl.style.borderRadius = isPillRest ? "999px" : `${r.toFixed(1)}px`;
        if (telVessel) {
          telVessel.textContent = `${Math.round(w)}×${Math.round(h)}px · R ${isPillRest ? "999px" : `${Math.round(r)}px`}`;
        }
      }

      function animateVesselTo(target, immediate) {
        if (state.rafMorph) {
          cancelAnimationFrame(state.rafMorph);
          state.rafMorph = 0;
        }
        const rm = isReducedMotion(shell, ctx);
        const dur = (immediate || rm) ? 0 : Math.round(getMorphDur() * getDurationFactor(shell));

        const fromW = state.box.w;
        const fromH = state.box.h;
        const fromR = state.box.isPillRest ? Math.min(state.box.r, fromH / 2) : state.box.r;

        if (dur <= 0 || (Math.abs(target.w - fromW) < 0.5 && Math.abs(target.h - fromH) < 0.5 && Math.abs(target.r - fromR) < 0.5)) {
          state.box = { w: target.w, h: target.h, r: target.r, isPillRest: target.isPillRest };
          applyBoxStyles(target.w, target.h, target.r, target.isPillRest);
          return;
        }

        const easeStr = getEasing();
        const startT = performance.now();
        function frame(now) {
          const raw = clamp((now - startT) / dur, 0, 1);
          const eased = evalEase(easeStr, raw);
          const curW = Math.max(120, lerp(fromW, target.w, eased));
          const curH = Math.max(COMPACT_H, lerp(fromH, target.h, eased));
          const curR = Math.max(8, lerp(fromR, target.r, eased));
          const settledPill = raw >= 1 && target.isPillRest;
          state.box = { w: curW, h: curH, r: curR, isPillRest: settledPill };
          applyBoxStyles(curW, curH, curR, settledPill);
          if (raw < 1) {
            state.rafMorph = requestAnimationFrame(frame);
          } else {
            state.rafMorph = 0;
          }
        }
        state.rafMorph = requestAnimationFrame(frame);
      }

      function sortedTasks() {
        return [...state.tasks].sort((a, b) => {
          const rank = (t) => (t.status === "error" ? 0 : t.status === "running" ? 1 : 2);
          return rank(a) - rank(b);
        });
      }

      function renderTasks(immediateMorph) {
        const summary = computeSummary();
        const count = summary.count;

        idleNoteEl.classList.toggle("is-visible", count === 0);
        vesselEl.classList.toggle("is-hidden", count === 0);
        vesselEl.classList.toggle("is-expanded", state.expanded && count > 0);
        headRowEl.setAttribute("aria-expanded", String(state.expanded && count > 0));

        if (count === 0) {
          if (state.rafMorph) {
            cancelAnimationFrame(state.rafMorph);
            state.rafMorph = 0;
          }
          state.box = { w: 184, h: COMPACT_H, r: PILL_R, isPillRest: true };
          applyBoxStyles(184, COMPACT_H, PILL_R, true);
          mockStateEl.textContent = "IDLE · 0 TASKS";
          if (telCount) telCount.textContent = "0";
          if (telPrimary) telPrimary.textContent = "none";
          if (telGlyph) telGlyph.textContent = "idle";
          if (telVessel) telVessel.textContent = "hidden (Idle)";
          vesselEl.classList.remove("is-error-rim", "is-success-rim");
          return;
        }

        mockStateEl.textContent = summary.extra > 0
          ? `SINGLE VESSEL · ${count} TASKS (+${summary.extra})`
          : (summary.glyphMode === "success-check" ? `DONE · ${count} READY` : "ACTIVE · 1 TASK");

        vesselEl.classList.toggle("is-error-rim", summary.glyphMode === "error-alert");
        vesselEl.classList.toggle("is-success-rim", summary.glyphMode === "success-check");

        glyphAnchorEl.setAttribute("data-mode", summary.glyphMode);
        if (summary.glyphMode === "determinate-ring") {
          const pct = clamp(summary.detProgress / 100, 0, 1);
          detArcEl.setAttribute("stroke-dashoffset", (CIRCUMFERENCE * (1 - pct)).toFixed(2));
        }

        primaryTitleEl.textContent = summary.headTitle;
        primaryMetaEl.textContent = summary.headMeta;
        primaryMetaEl.className = "st-tsa-primary-meta" + (summary.metaTone ? ` ${summary.metaTone}` : "");

        aggBadgeEl.textContent = `+${summary.extra}`;
        aggBadgeEl.classList.toggle("is-empty", summary.extra === 0);

        const sorted = sortedTasks();
        trayBodyEl.innerHTML = "";
        sorted.forEach((t) => {
          const row = document.createElement("div");
          row.className = "st-tsa-task-row"
            + (summary.primary && t.id === summary.primary.id ? " is-primary" : "")
            + (t.status === "error" ? " is-error" : "");

          const dotClass = t.status === "error"
            ? "is-err"
            : t.status === "completed"
              ? "is-ok"
              : (t.kind === "indeterminate" ? "is-ind" : "");

          const left = document.createElement("div");
          left.className = "st-tsa-task-left";
          const dot = document.createElement("span");
          dot.className = `st-tsa-dot ${dotClass}`.trim();
          const nameSpan = document.createElement("span");
          nameSpan.className = "st-tsa-task-name";
          nameSpan.textContent = t.title;
          left.appendChild(dot);
          left.appendChild(nameSpan);

          const right = document.createElement("div");
          right.className = "st-tsa-task-right";
          const stat = document.createElement("span");
          stat.className = "st-tsa-task-stat";
          stat.textContent = t.kind === "indeterminate" && t.status === "running"
            ? `${t.elapsed.toFixed(1)}s · 未知`
            : formatTaskMeta(t);
          right.appendChild(stat);

          if (t.status === "error") {
            const retryBtn = document.createElement("button");
            retryBtn.type = "button";
            retryBtn.className = "st-tsa-mini-btn";
            retryBtn.textContent = "重试";
            retryBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              retryTask(t.id);
            });
            right.appendChild(retryBtn);
          }

          row.appendChild(left);
          row.appendChild(right);
          trayBodyEl.appendChild(row);
        });

        if (telCount) telCount.textContent = summary.extra > 0 ? `${count} (+${summary.extra})` : `${count}`;
        if (telPrimary) telPrimary.textContent = summary.headTitle;
        if (telGlyph) telGlyph.textContent = summary.glyphMode;

        const target = measureTargetBox(summary);
        animateVesselTo(target, Boolean(immediateMorph));
      }

      function addUploadTask(silent) {
        clearInterruptTimers();
        const name = UPLOAD_NAMES[uploadIdx % UPLOAD_NAMES.length];
        uploadIdx += 1;
        state.tasks.push({
          id: seqId++,
          kind: "determinate",
          title: `上传 ${name}`,
          status: "running",
          progress: 18 + ((seqId * 11) % 24),
          elapsed: 0.2
        });
        renderTasks(false);
        if (!silent) ctx.emit(`Task Stack Aggregation · queued upload (${state.tasks.length} in vessel)`);
      }

      function addAiTask(silent) {
        clearInterruptTimers();
        const name = AI_NAMES[aiIdx % AI_NAMES.length];
        aiIdx += 1;
        state.tasks.push({
          id: seqId++,
          kind: "indeterminate",
          title: name,
          status: "running",
          progress: 0,
          elapsed: 0.4
        });
        renderTasks(false);
        if (!silent) ctx.emit(`Task Stack Aggregation · queued AI task (unknown duration, zero fake %)`);
      }

      function injectErrorTask(silent) {
        clearInterruptTimers();
        const name = ERROR_NAMES[errIdx % ERROR_NAMES.length];
        errIdx += 1;
        state.tasks.push({
          id: seqId++,
          kind: "indeterminate",
          title: name,
          status: "error",
          progress: 0,
          elapsed: 1.8
        });
        renderTasks(false);
        if (!silent) ctx.emit(`Task Stack Aggregation · failure promoted to primary (${name})`);
      }

      function retryTask(taskId) {
        const t = state.tasks.find((item) => item.id === taskId);
        if (!t) return;
        t.status = "running";
        t.elapsed = 0.2;
        if (t.kind === "determinate") t.progress = Math.min(t.progress || 24, 48);
        renderTasks(false);
        ctx.emit(`Task Stack Aggregation · retried "${t.title}"`);
      }

      function toggleExpanded(force, silent) {
        if (state.tasks.length === 0) {
          addUploadTask(true);
        }
        state.expanded = typeof force === "boolean" ? force : !state.expanded;
        renderTasks(false);
        if (!silent) ctx.emit(`Task Stack Aggregation · summary tray ${state.expanded ? "expanded (∧→∨)" : "collapsed (∨→∧)"}`);
      }

      function completeAllTasks(silent) {
        clearInterruptTimers();
        if (state.tasks.length === 0) {
          addUploadTask(true);
        }
        state.tasks.forEach((t) => {
          if (t.status === "error") {
            t.title = t.title.replace(/超时|中断|失败/, "已恢复");
          }
          t.status = "completed";
          if (t.kind === "determinate") t.progress = 100;
        });
        renderTasks(false);
        if (!silent) ctx.emit("Task Stack Aggregation · all tasks complete → normalized 全部完成 + emerald check");
      }

      function runInterruptTest() {
        clearInterruptTimers();
        if (state.tasks.length < 2) {
          addUploadTask(true);
          addAiTask(true);
        }
        const rm = isReducedMotion(shell, ctx);
        const stepMs = rm ? 80 : Math.max(95, Math.round(getMorphDur() * getDurationFactor(shell) * 0.45));

        state.expanded = true;
        renderTasks(false);
        ctx.emit("Task Stack Aggregation · mid-morph interrupt sequence started");

        state.interruptTimers.push(ctx.setTimeout(() => {
          injectErrorTask(true);
        }, stepMs));

        state.interruptTimers.push(ctx.setTimeout(() => {
          state.expanded = false;
          renderTasks(false);
        }, stepMs * 2));

        state.interruptTimers.push(ctx.setTimeout(() => {
          state.expanded = true;
          renderTasks(false);
          ctx.emit("Task Stack Aggregation · mid-morph interrupt settled cleanly");
        }, stepMs * 3));
      }

      function onTick() {
        const now = performance.now();
        const dtSec = Math.min(0.4, (now - lastTick) / 1000);
        lastTick = now;
        if (state.tasks.length === 0) return;

        let changed = false;
        state.tasks.forEach((t) => {
          if (t.status !== "running") return;
          changed = true;
          t.elapsed += dtSec;
          if (t.kind === "determinate") {
            t.progress = Math.min(100, t.progress + dtSec * 4.8);
            if (t.progress >= 100) {
              t.status = "completed";
            }
          }
        });

        if (!changed) return;
        const summary = computeSummary();
        const prevGlyph = glyphAnchorEl.getAttribute("data-mode");
        const prevTitle = primaryTitleEl.textContent;
        if (prevGlyph !== summary.glyphMode || prevTitle !== summary.headTitle) {
          renderTasks(false);
          return;
        }
        if (summary.glyphMode === "determinate-ring") {
          const pct = clamp(summary.detProgress / 100, 0, 1);
          detArcEl.setAttribute("stroke-dashoffset", (CIRCUMFERENCE * (1 - pct)).toFixed(2));
        }
        primaryMetaEl.textContent = summary.headMeta;
        if (state.expanded) {
          const statEls = trayBodyEl.querySelectorAll(".st-tsa-task-stat");
          const sorted = sortedTasks();
          sorted.forEach((t, idx) => {
            if (statEls[idx]) {
              statEls[idx].textContent = t.kind === "indeterminate" && t.status === "running"
                ? `${t.elapsed.toFixed(1)}s · 未知`
                : formatTaskMeta(t);
            }
          });
        }
      }

      function onResize() {
        if (state.tasks.length > 0) {
          const summary = computeSummary();
          const target = measureTargetBox(summary);
          animateVesselTo(target, true);
        }
      }

      headRowEl.addEventListener("click", () => toggleExpanded(undefined, false));
      headRowEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleExpanded(undefined, false);
        }
      });

      actBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-tsa-act");
          if (act === "upload") addUploadTask(false);
          else if (act === "ai") addAiTask(false);
          else if (act === "fail") injectErrorTask(false);
          else if (act === "expand") toggleExpanded(undefined, false);
          else if (act === "complete") completeAllTasks(false);
          else if (act === "interrupt") runInterruptTest();
          else if (act === "reset") {
            clearInterruptTimers();
            state.tasks = [];
            state.expanded = false;
            renderTasks(true);
            ctx.emit("Task Stack Aggregation · reset to Idle vessel");
          }
        });
      });

      let resizeObserver = null;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(onResize);
        resizeObserver.observe(stageEl);
      }
      window.addEventListener("resize", onResize);
      tickInterval = ctx.setInterval(onTick, 180);

      function trigger() {
        if (state.tasks.length < 2) {
          addAiTask(false);
        } else if (!state.expanded) {
          toggleExpanded(true, false);
        } else {
          runInterruptTest();
        }
      }

      function reset() {
        clearInterruptTimers();
        if (state.rafMorph) {
          cancelAnimationFrame(state.rafMorph);
          state.rafMorph = 0;
        }
        seqId = 1;
        uploadIdx = 0;
        aiIdx = 0;
        errIdx = 0;
        state.tasks = [{
          id: seqId++,
          kind: "determinate",
          title: `上传 ${UPLOAD_NAMES[uploadIdx++]}`,
          status: "running",
          progress: 34,
          elapsed: 1.2
        }];
        state.expanded = false;
        lastTick = performance.now();
        renderTasks(true);
      }

      function destroy() {
        clearInterruptTimers();
        if (state.rafMorph) {
          cancelAnimationFrame(state.rafMorph);
          state.rafMorph = 0;
        }
        if (tickInterval !== null) {
          ctx.clearInterval(tickInterval);
          tickInterval = null;
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        window.removeEventListener("resize", onResize);
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--s-radius" && state.expanded && state.tasks.length > 0) {
            renderTasks(false);
          }
        }
      };
    }
  });
})();
