/* Motion Lab Studies — Micro-Motion Category (spring-like, drum-counter, hover-cluster) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  reg.register({
    id: "spring-like",
    title: "Spring Heart & Particle Burst",
    category: "Micro-Motion",
    tagline: "Overshoot spring pop paired with a nine-particle radial burst on positive toggle.",
    specLabel: "350ms pop · 600ms burst",
    hint: "Click Like to fire the overshoot pop and radial particles; click again to toggle off cleanly.",
    triggers: "Click / Double-click safe",
    defaultEasing: "cubic-bezier(0.34, 1.96, 0.64, 1)",
    controls: [
      { key: "--s-pop", label: "Heart Pop", type: "range", min: 150, max: 700, step: 10, unit: "ms", value: 350 },
      { key: "--s-particle", label: "Particle Burst", type: "range", min: 250, max: 1100, step: 25, unit: "ms", value: 600 },
      { key: "--s-ease", label: "Pop Easing", type: "easing", value: "cubic-bezier(0.34, 1.96, 0.64, 1)" }
    ],
    notes: "Asymmetry applies to micro-feedback too: liking celebrates with particles and overshoot while unliking stays quiet and immediate.",
    useWhen: [
      "Social reactions, bookmarks, and favorite toggles where positive intent warrants expressive feedback",
      "Asymmetric binary states where activation celebrates briefly and deactivation resets quietly"
    ],
    avoidWhen: [
      "Dense enterprise tables or destructive toggle switches where particle bursts add visual noise",
      "Rapid-fire bulk curation controls where repeated bursts compete for attention"
    ],
    getExportCode(params) {
      const p = params || {};
      const pop = clamp(parseFloat(p["--s-pop"]) || 350, 150, 700);
      const particle = clamp(parseFloat(p["--s-particle"]) || 600, 250, 1100);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.34, 1.96, 0.64, 1)");
      const html = `<button type="button" class="sl-btn" id="sl-demo" aria-pressed="false">
  <span class="sl-dots" data-dots aria-hidden="true"></span>
  <svg class="sl-heart" viewBox="0 0 24 24"><path d="M12 20.4l-1.35-1.23C5.6 14.6 2.5 11.75 2.5 8.25 2.5 5.45 4.7 3.25 7.5 3.25c1.58 0 3.1.74 4.1 1.92L12 5.65l.4-.48c1-1.18 2.52-1.92 4.1-1.92 2.8 0 5 2.2 5 5 0 3.5-3.1 6.35-8.15 10.92L12 20.4z"/></svg>
  <span data-count>128</span>
</button>`;
      const css = `.sl-btn { --s-pop: ${pop}ms; --s-particle: ${particle}ms; --s-ease: ${ease}; position: relative; height: 44px; padding: 0 18px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; display: inline-flex; align-items: center; gap: 8px; font: 600 14px system-ui, sans-serif; cursor: pointer; transition: border-color 150ms ease, color 150ms ease; }
.sl-btn[aria-pressed="true"] { border-color: rgba(225, 29, 72, 0.4); color: #e11d48; }
.sl-heart { width: 18px; height: 18px; fill: transparent; stroke: currentColor; stroke-width: 2; }
.sl-btn[aria-pressed="true"] .sl-heart { fill: #e11d48; stroke: #e11d48; }
.sl-btn.is-bursting .sl-heart { animation: sl-pop var(--s-pop) var(--s-ease); }
.sl-dot { position: absolute; left: 26px; top: 50%; width: 5px; height: 5px; border-radius: 50%; background: #e11d48; pointer-events: none; opacity: 0; }
.sl-btn.is-bursting .sl-dot { animation: sl-burst var(--s-particle) cubic-bezier(0.22, 1, 0.36, 1) forwards; }
@keyframes sl-pop { 0% { transform: scale(0.8); } 55% { transform: scale(1.24); } 100% { transform: scale(1); } }
@keyframes sl-burst { 0% { opacity: 1; transform: translate(0, 0) scale(0.5); } 40% { opacity: 1; transform: translate(calc(var(--px) * 0.55), calc(var(--py) * 0.55)) scale(1.1); } 100% { opacity: 0; transform: translate(var(--px), var(--py)) scale(0.2); } }
@media (prefers-reduced-motion: reduce) { .sl-btn.is-bursting .sl-heart, .sl-btn.is-bursting .sl-dot { animation: none !important; } }`;
      const js = `const btn = document.getElementById("sl-demo");
const dotsWrap = btn.querySelector("[data-dots]");
const countEl = btn.querySelector("[data-count]");
const angles = [-80, -45, -15, 20, 55, 110, 155, 205, 245];
dotsWrap.innerHTML = angles.map((deg, i) => {
  const rad = (deg * Math.PI) / 180, d = 24 + (i % 3) * 8;
  return '<span class="sl-dot" style="--px:' + Math.round(Math.cos(rad) * d) + 'px;--py:' + Math.round(Math.sin(rad) * d) + 'px"></span>';
}).join("");
let liked = false, count = 128, timer = null;
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
btn.addEventListener("click", () => {
  liked = !liked; count += liked ? 1 : -1;
  countEl.textContent = String(count);
  btn.setAttribute("aria-pressed", String(liked));
  clearTimeout(timer); btn.classList.remove("is-bursting");
  if (liked && !rm()) { void btn.offsetWidth; btn.classList.add("is-bursting"); timer = setTimeout(() => btn.classList.remove("is-bursting"), ${Math.max(950, pop, particle + 150)}); }
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const angles = [-80, -45, -15, 20, 55, 110, 155, 205, 245];
      const particlesHtml = angles.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const dist = 24 + (idx % 3) * 8;
        const px = Math.round(Math.cos(rad) * dist) + "px";
        const py = Math.round(Math.sin(rad) * dist) + "px";
        return `<span class="st-particle" style="--px:${px};--py:${py};"></span>`;
      }).join("");

      container.innerHTML = `
        <button type="button" class="st-like-btn" data-target aria-pressed="false">
          ${particlesHtml}
          <svg class="st-like-heart" viewBox="0 0 24 24">
            <path d="M12 20.4l-1.35-1.23C5.6 14.6 2.5 11.75 2.5 8.25 2.5 5.45 4.7 3.25 7.5 3.25c1.58 0 3.1.74 4.1 1.92L12 5.65l.4-.48c1-1.18 2.52-1.92 4.1-1.92 2.8 0 5 2.2 5 5 0 3.5-3.1 6.35-8.15 10.92L12 20.4z"/>
          </svg>
          <span data-count>128</span>
        </button>
      `;
      const btn = container.querySelector("[data-target]");
      const countEl = btn.querySelector("[data-count]");
      let liked = false;
      let count = 128;
      let burstTimer = null;

      function toggleLike() {
        liked = !liked;
        count += liked ? 1 : -1;
        countEl.textContent = String(count);
        btn.setAttribute("aria-pressed", String(liked));
        ctx.clearTimeout(burstTimer);
        btn.classList.remove("is-bursting");
        if (liked && !ctx.isReducedMotion()) {
          void btn.offsetWidth;
          btn.classList.add("is-bursting");
          const cs = getComputedStyle(btn);
          const popMs = parseFloat(btn.style.getPropertyValue("--s-pop") || cs.getPropertyValue("--s-pop")) || 350;
          const particleMs = parseFloat(btn.style.getPropertyValue("--s-particle") || cs.getPropertyValue("--s-particle")) || 600;
          const baseMs = Math.max(950, popMs, particleMs + 150);
          burstTimer = ctx.setTimeout(() => btn.classList.remove("is-bursting"), ctx.scaledMs(baseMs));
          ctx.emit("spring-like → liked (+1, overshoot pop + 9 particles)");
        } else if (liked) {
          ctx.emit("spring-like → liked (+1, Reduced Motion — particles suppressed)");
        } else {
          ctx.emit("spring-like → unliked (quiet reset)");
        }
      }

      btn.addEventListener("click", toggleLike);
      return { target: btn, trigger: toggleLike };
    }
  });

  reg.register({
    id: "drum-counter",
    title: "3D Drum Counter",
    category: "Micro-Motion",
    tagline: "Selective digit-roll counter where only changed digits animate with blur and stagger.",
    specLabel: "520ms · 40ms stagger",
    hint: "Click +12, +135, or -24 to watch unchanged columns stay rock-solid while updated digits pop.",
    triggers: "Click +12 / +135 / -24",
    defaultEasing: "cubic-bezier(0.34, 1.36, 0.64, 1)",
    controls: [
      { key: "--s-dur", label: "Digit Enter", type: "range", min: 200, max: 1000, step: 20, unit: "ms", value: 520 },
      { key: "--s-stagger", label: "Column Stagger", type: "range", min: 0, max: 120, step: 10, unit: "ms", value: 40 },
      { key: "--s-blur", label: "Motion Blur", type: "range", min: 0, max: 6, step: 0.5, unit: "px", value: 2.5 },
      { key: "--s-ease", label: "Landing Easing", type: "easing", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" }
    ],
    notes: "Direction follows value sign (+ rises from below, - drops from above) and tabular numerals prevent horizontal layout jitter.",
    useWhen: [
      "KPI readouts, cart subtotals, and credit balances that change in discrete increments",
      "Numeric badges where keeping unchanged leading digits still makes delta magnitude scannable"
    ],
    avoidWhen: [
      "High-frequency telemetry updating more than 5 times per second (animating every tick blurs readability)",
      "Multi-item list range selection counts (use selection-range-feedback instead)"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 520, 200, 1000);
      const stagger = clamp(parseFloat(p["--s-stagger"]) || 40, 0, 120);
      const blur = clamp(parseFloat(p["--s-blur"]) || 2.5, 0, 6);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.34, 1.36, 0.64, 1)");
      const html = `<div class="dc-demo" id="dc-demo">
  <div class="dc-readout" data-readout aria-live="polite"></div>
  <div class="dc-actions">
    <button type="button" data-delta="-24">−24</button>
    <button type="button" data-delta="12">+12</button>
    <button type="button" data-delta="135">+135</button>
  </div>
</div>`;
      const css = `.dc-demo { --s-dur: ${dur}ms; --s-stagger: ${stagger}ms; --s-blur: ${blur}px; --s-ease: ${ease}; display: flex; flex-direction: column; align-items: center; gap: 14px; font-family: system-ui, sans-serif; }
.dc-readout { display: inline-flex; font-size: 40px; font-weight: 700; letter-spacing: -0.03em; font-variant-numeric: tabular-nums; }
.dc-slot { position: relative; display: inline-block; }
.dc-old { position: absolute; inset: 0; pointer-events: none; animation: dc-out calc(var(--s-dur) * 0.36) cubic-bezier(0.22, 1, 0.36, 1) forwards; }
.dc-new { display: inline-block; animation: dc-in var(--s-dur) var(--s-ease) var(--stagger-d, 0ms) both; }
@keyframes dc-out { to { transform: translateY(calc(-0.46em * var(--dir, 1))) scale(0.75); opacity: 0; filter: blur(var(--s-blur)); } }
@keyframes dc-in { from { transform: translateY(calc(0.5em * var(--dir, 1))) scale(0.72); opacity: 0; filter: blur(var(--s-blur)); } to { transform: translateY(0) scale(1); opacity: 1; filter: blur(0); } }
.dc-actions { display: flex; gap: 6px; }
.dc-actions button { height: 30px; padding: 0 11px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .dc-old, .dc-new { animation-duration: 0.01ms !important; animation-delay: 0ms !important; filter: none !important; } }`;
      const js = `const root = document.getElementById("dc-demo");
const readout = root.querySelector("[data-readout]");
let val = 2480, prev = String(val);
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function render(nextVal, dir) {
  const next = String(nextVal), len = Math.max(prev.length, next.length);
  const pPad = prev.padStart(len, " "), nPad = next.padStart(len, " ");
  readout.innerHTML = "";
  let changed = 0;
  for (let i = 0; i < nPad.length; i++) {
    const ch = nPad[i], oldCh = pPad[i];
    if (ch === " ") continue;
    const slot = document.createElement("span");
    slot.className = "dc-slot"; slot.style.setProperty("--dir", String(dir));
    if (oldCh !== ch && dir !== 0 && !rm()) {
      const delay = changed++ * ${stagger};
      if (oldCh !== " ") {
        const oldEl = document.createElement("span");
        oldEl.className = "dc-old"; oldEl.textContent = oldCh;
        oldEl.addEventListener("animationend", () => oldEl.remove(), { once: true });
        slot.appendChild(oldEl);
      }
      const newEl = document.createElement("span");
      newEl.className = "dc-new"; newEl.style.setProperty("--stagger-d", delay + "ms"); newEl.textContent = ch;
      slot.appendChild(newEl);
    } else { const s = document.createElement("span"); s.textContent = ch; slot.appendChild(s); }
    readout.appendChild(slot);
  }
  prev = next;
}
render(val, 0);
root.querySelectorAll("[data-delta]").forEach((b) => b.addEventListener("click", () => {
  const next = Math.max(0, val + Number(b.dataset.delta));
  if (next === val) return;
  const dir = next > val ? 1 : -1; val = next; render(val, dir);
}));`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-counter-readout" data-target aria-live="polite"></div>
        <div class="st-inline-controls">
          <button type="button" class="st-chip-btn" data-delta="-24">−24</button>
          <button type="button" class="st-chip-btn" data-delta="12">+12</button>
          <button type="button" class="st-chip-btn" data-delta="135">+135</button>
        </div>
      `;
      const readout = container.querySelector("[data-target]");
      let val = 2480;
      let prevStr = String(val);
      const cleanupTimers = [];

      function clearCleanupTimers() {
        while (cleanupTimers.length) ctx.clearTimeout(cleanupTimers.pop());
      }

      function renderDigits(nextVal, dir) {
        clearCleanupTimers();
        const nextStr = String(nextVal);
        const maxLen = Math.max(prevStr.length, nextStr.length);
        const pPad = prevStr.padStart(maxLen, " ");
        const nPad = nextStr.padStart(maxLen, " ");
        const cs = getComputedStyle(readout);
        const staggerRaw = parseFloat(readout.style.getPropertyValue("--s-stagger") || cs.getPropertyValue("--s-stagger")) || 40;
        const durRaw = parseFloat(readout.style.getPropertyValue("--s-dur") || cs.getPropertyValue("--s-dur")) || 520;
        const rm = ctx.isReducedMotion();
        const outCleanupMs = Math.max(40, Math.round(ctx.scaledMs(durRaw * 0.36) + 80));

        readout.innerHTML = "";
        let changedCount = 0;
        for (let i = 0; i < nPad.length; i++) {
          const ch = nPad[i];
          const oldCh = pPad[i];
          if (ch === " ") continue;
          const slot = document.createElement("span");
          slot.className = "st-digit-slot";
          slot.style.setProperty("--dir", String(dir));

          if (oldCh !== ch && dir !== 0 && !rm) {
            const delayMs = changedCount * staggerRaw;
            changedCount++;
            if (oldCh !== " ") {
              const oldEl = document.createElement("span");
              oldEl.className = "st-digit-old";
              oldEl.textContent = oldCh;
              oldEl.addEventListener("animationend", () => oldEl.remove(), { once: true });
              cleanupTimers.push(ctx.setTimeout(() => { if (oldEl.isConnected) oldEl.remove(); }, outCleanupMs));
              slot.appendChild(oldEl);
            }
            const newEl = document.createElement("span");
            newEl.className = "st-digit-new";
            newEl.style.setProperty("--stagger-d", `${delayMs}ms`);
            newEl.textContent = ch;
            slot.appendChild(newEl);
          } else {
            const staticEl = document.createElement("span");
            staticEl.textContent = ch;
            slot.appendChild(staticEl);
          }
          readout.appendChild(slot);
        }
        prevStr = nextStr;
      }

      renderDigits(val, 0);
      function bump(delta) {
        const next = Math.max(0, val + delta);
        if (next === val) {
          ctx.emit("drum-counter → floored at 0");
          return;
        }
        const dir = next > val ? 1 : -1;
        val = next;
        renderDigits(val, dir);
        ctx.emit(`drum-counter → ${val} (${delta > 0 ? "+" : ""}${delta})`);
      }

      container.querySelectorAll("[data-delta]").forEach((b) => {
        b.addEventListener("click", () => bump(Number(b.dataset.delta)));
      });
      ctx.onCleanup(clearCleanupTimers);
      return { target: readout, trigger: () => bump(135) };
    }
  });

  reg.register({
    id: "hover-cluster",
    title: "Magnetic Avatar Wave & 3D Tilt",
    category: "Micro-Motion",
    tagline: "Distance-falloff hover lift with spring return paired with pointer-tracked 3D card tilt.",
    specLabel: "320ms wave · 3D glare",
    hint: "Sweep across or click the avatar stack for neighbor falloff, then glide over the dark pass card for 3D tilt.",
    triggers: "Hover / Tap / Pointermove / Leave",
    defaultEasing: "cubic-bezier(0.34, 1.68, 0.64, 1)",
    controls: [
      { key: "--s-dur", label: "Avatar Lift", type: "range", min: 140, max: 700, step: 20, unit: "ms", value: 320 },
      { key: "--s-lift", label: "Peak Lift", type: "range", min: -14, max: -2, step: 1, unit: "px", value: -6 },
      { key: "--s-return", label: "Tilt Settle", type: "range", min: 250, max: 1400, step: 50, unit: "ms", value: 850 }
    ],
    notes: "Neighbor displacement decays exponentially (0.45^distance) on hover-in and snaps back with a controlled spring curve on leave, degrading to crisp ring selection under Reduced Motion.",
    useWhen: [
      "Collaborator presence clusters and membership pass cards on marketing or profile surfaces",
      "Pointer-driven micro-interactions where tactile lift enhances hover scanning without blocking clicks"
    ],
    avoidWhen: [
      "Primary utility buttons or dense navigation bars where hover displacement makes targets harder to click",
      "Touch-only screens without a hover pointer where 3D tilt cannot be discovered naturally"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 320, 140, 700);
      const lift = clamp(parseFloat(p["--s-lift"]) || -6, -14, -2);
      const ret = clamp(parseFloat(p["--s-return"]) || 850, 250, 1400);
      const html = `<div class="hc-wrap" id="hc-demo">
  <div class="hc-row" data-row>
    <button type="button" class="hc-av" data-av="0" style="background:#2257f2">KL</button>
    <button type="button" class="hc-av" data-av="1" style="background:#0d9468">MR</button>
    <button type="button" class="hc-av" data-av="2" style="background:#d97706">AN</button>
    <button type="button" class="hc-av" data-av="3" style="background:#e11d48">JT</button>
    <button type="button" class="hc-av" data-av="4" style="background:#6366f1">SY</button>
  </div>
  <div class="hc-card" data-tilt><div class="hc-glare"></div><strong>Studio Pass</strong><span data-note>Move pointer to tilt</span></div>
</div>`;
      const css = `.hc-wrap { --s-dur: ${dur}ms; --s-lift: ${lift}px; --s-return: ${ret}ms; display: flex; flex-direction: column; align-items: center; gap: 14px; font-family: system-ui, sans-serif; }
.hc-row { display: inline-flex; padding: 6px; }
.hc-av { position: relative; width: 38px; height: 38px; border-radius: 50%; border: 2.5px solid #fff; margin-left: -10px; color: #fff; font: 700 12px system-ui, sans-serif; cursor: pointer; transform: translateY(var(--shift, 0px)) scale(var(--scale, 1)); transition: transform var(--s-dur) var(--ease, cubic-bezier(0.22, 1, 0.36, 1)), box-shadow 160ms ease; }
.hc-av:first-child { margin-left: 0; }
.hc-av.is-active { z-index: 2; box-shadow: 0 0 0 2px #fff, 0 0 0 4.5px #2257f2; }
.hc-card { --rx: 0deg; --ry: 0deg; --gx: 50%; --gy: 50%; --go: 0; position: relative; width: 214px; height: 96px; padding: 14px 16px; border-radius: 16px; background: linear-gradient(135deg, #161b26, #24345c); color: #fff; display: flex; flex-direction: column; justify-content: space-between; overflow: hidden; transform: perspective(900px) rotateX(var(--rx)) rotateY(var(--ry)); transition: transform var(--s-return) cubic-bezier(0.22, 1, 0.36, 1), box-shadow 180ms ease; }
.hc-card.is-active { box-shadow: 0 0 0 2px #2257f2; }
.hc-card.is-tilting { transition: transform 90ms linear; }
.hc-glare { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(circle at var(--gx) var(--gy), rgba(255,255,255,0.34), transparent 58%); opacity: var(--go); transition: opacity 260ms ease; }
@media (prefers-reduced-motion: reduce) { .hc-av, .hc-card, .hc-glare { transition-duration: 0.01ms !important; transition-delay: 0ms !important; transform: none !important; } }`;
      const js = `const root = document.getElementById("hc-demo");
const avs = Array.from(root.querySelectorAll("[data-av]"));
const tilt = root.querySelector("[data-tilt]");
const note = root.querySelector("[data-note]");
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function setWave(idx, leaving) {
  avs.forEach((el, i) => {
    el.classList.toggle("is-active", idx === i);
    if (rm()) { el.style.setProperty("--shift", "0px"); el.style.setProperty("--scale", "1"); return; }
    el.style.setProperty("--ease", leaving ? "cubic-bezier(0.34, 1.68, 0.64, 1)" : "cubic-bezier(0.22, 1, 0.36, 1)");
    const f = idx === null ? 0 : Math.pow(0.45, Math.abs(i - idx));
    el.style.setProperty("--shift", (${lift} * f).toFixed(2) + "px");
    el.style.setProperty("--scale", (1 + 0.08 * f).toFixed(3));
  });
  if (idx !== null && rm()) { tilt.classList.add("is-active"); note.textContent = "Selected: " + avs[idx].textContent; }
}
avs.forEach((el, i) => {
  el.addEventListener("mouseenter", () => setWave(i, false));
  el.addEventListener("click", () => { setWave(i, false); if (!rm()) setTimeout(() => setWave(null, true), ${Math.max(450, dur + 130)}); });
});
root.querySelector("[data-row]").addEventListener("mouseleave", () => { if (!rm()) setWave(null, true); });
tilt.addEventListener("pointermove", (e) => {
  if (rm()) return;
  const r = tilt.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
  tilt.classList.add("is-tilting");
  tilt.style.setProperty("--rx", ((0.5 - py) * 18).toFixed(2) + "deg");
  tilt.style.setProperty("--ry", ((px - 0.5) * 24).toFixed(2) + "deg");
  tilt.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
  tilt.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
  tilt.style.setProperty("--go", "1");
});
tilt.addEventListener("pointerleave", () => { tilt.classList.remove("is-tilting"); tilt.style.setProperty("--rx", "0deg"); tilt.style.setProperty("--ry", "0deg"); tilt.style.setProperty("--go", "0"); });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const colors = ["#2257f2", "#0d9468", "#d97706", "#e11d48", "#6366f1"];
      const initials = ["KL", "MR", "AN", "JT", "SY"];
      container.innerHTML = `
        <div class="st-cluster-wrap" data-target>
          <div class="st-avatar-row" data-row>
            ${initials.map((t, i) => `<button type="button" class="st-avatar" data-av="${i}" style="background:${colors[i]}" aria-label="Avatar ${t}" aria-pressed="false">${t}</button>`).join("")}
          </div>
          <div class="st-tilt-card" data-tilt>
            <div class="st-tilt-glare"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--ml-font-mono);font-size:10.5px;opacity:.75;">
              <span>STUDIO PASS</span><span data-mode-tag>3D TILT</span>
            </div>
            <div style="font-size:13px;font-weight:600;" data-tilt-copy>Move pointer to tilt</div>
          </div>
          <div class="st-cluster-status" data-status aria-live="polite">Hover or tap an avatar</div>
        </div>
      `;
      const wrap = container.querySelector("[data-target]");
      const row = container.querySelector("[data-row]");
      const avs = Array.from(container.querySelectorAll("[data-av]"));
      const tilt = container.querySelector("[data-tilt]");
      const tiltCopy = container.querySelector("[data-tilt-copy]");
      const modeTag = container.querySelector("[data-mode-tag]");
      const statusEl = container.querySelector("[data-status]");
      let waveTimer = null;
      let activeIdx = -1;

      function resetTransforms() {
        avs.forEach((el) => {
          el.style.setProperty("--shift", "0px");
          el.style.setProperty("--scale", "1");
        });
        tilt.classList.remove("is-tilting");
        tilt.style.setProperty("--rx", "0deg");
        tilt.style.setProperty("--ry", "0deg");
        tilt.style.setProperty("--go", "0");
      }

      function applySemanticHighlight(idx) {
        activeIdx = idx;
        avs.forEach((el, i) => {
          const on = i === idx;
          el.classList.toggle("is-active", on);
          el.setAttribute("aria-pressed", String(on));
        });
        tilt.classList.toggle("is-active", idx >= 0);
        if (idx >= 0) {
          modeTag.textContent = ctx.isReducedMotion() ? "STATIC RING" : "3D TILT";
          tiltCopy.textContent = ctx.isReducedMotion()
            ? `Focused member: ${initials[idx]}`
            : "Move pointer to tilt";
          statusEl.textContent = ctx.isReducedMotion()
            ? `Active: ${initials[idx]} · Reduced Motion ring`
            : `Focused: ${initials[idx]}`;
        } else {
          modeTag.textContent = "3D TILT";
          tiltCopy.textContent = "Move pointer to tilt";
          statusEl.textContent = "Hover or tap an avatar";
        }
      }

      function setWave(focusIdx, isLeaving) {
        if (ctx.isReducedMotion()) {
          resetTransforms();
          if (focusIdx !== null) {
            applySemanticHighlight(focusIdx);
          }
          return;
        }
        const lift = parseFloat(getComputedStyle(wrap).getPropertyValue("--s-lift")) || -6;
        avs.forEach((el, i) => {
          el.style.setProperty("--avatar-ease", isLeaving ? "var(--s-ease-out)" : "var(--s-ease-in)");
          if (focusIdx === null) {
            el.style.setProperty("--shift", "0px");
            el.style.setProperty("--scale", "1");
          } else {
            const dist = Math.abs(i - focusIdx);
            const falloff = Math.pow(0.45, dist);
            el.style.setProperty("--shift", `${(lift * falloff).toFixed(2)}px`);
            el.style.setProperty("--scale", `${(1 + 0.08 * falloff).toFixed(3)}`);
          }
        });
        applySemanticHighlight(focusIdx === null ? -1 : focusIdx);
      }

      function scheduleWaveRelease() {
        const durMs = parseFloat(getComputedStyle(wrap).getPropertyValue("--s-dur")) || 320;
        const holdMs = Math.max(450, durMs + 130);
        waveTimer = ctx.setTimeout(() => setWave(null, true), ctx.scaledMs(holdMs));
      }

      avs.forEach((el, i) => {
        el.addEventListener("mouseenter", () => {
          setWave(i, false);
          ctx.emit(`avatar-wave → hover index ${i} (${initials[i]})`);
        });
        el.addEventListener("focus", () => setWave(i, false));
        el.addEventListener("blur", () => {
          if (!ctx.isReducedMotion()) setWave(null, true);
        });
        el.addEventListener("click", () => {
          ctx.clearTimeout(waveTimer);
          setWave(i, false);
          if (!ctx.isReducedMotion()) {
            scheduleWaveRelease();
          }
          ctx.emit(`avatar-wave → tap index ${i} (${initials[i]})${ctx.isReducedMotion() ? " (ring highlight)" : ""}`);
        });
      });
      row.addEventListener("mouseleave", () => {
        if (ctx.isReducedMotion()) return;
        setWave(null, true);
        ctx.emit("avatar-wave → spring return");
      });

      tilt.addEventListener("pointermove", (e) => {
        if (ctx.isReducedMotion()) {
          resetTransforms();
          tilt.classList.add("is-active");
          modeTag.textContent = "STATIC RING";
          return;
        }
        const r = tilt.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        tilt.classList.add("is-tilting");
        tilt.style.setProperty("--rx", ((0.5 - py) * 18).toFixed(2) + "deg");
        tilt.style.setProperty("--ry", ((px - 0.5) * 24).toFixed(2) + "deg");
        tilt.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        tilt.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        tilt.style.setProperty("--go", "1");
      });
      tilt.addEventListener("pointerleave", () => {
        tilt.classList.remove("is-tilting");
        tilt.style.setProperty("--rx", "0deg");
        tilt.style.setProperty("--ry", "0deg");
        tilt.style.setProperty("--go", "0");
        ctx.emit("3d-tilt → smooth return to rest");
      });

      return {
        target: wrap,
        applyVar(name, val) {
          wrap.style.setProperty(name, val);
          tilt.style.setProperty(name, val);
        },
        trigger() {
          ctx.clearTimeout(waveTimer);
          if (ctx.isReducedMotion()) {
            resetTransforms();
            const nextIdx = (activeIdx + 1) % initials.length;
            applySemanticHighlight(nextIdx);
            ctx.emit(`hover-cluster → highlighted ${initials[nextIdx]} (Reduced Motion ring)`);
            return;
          }
          setWave(2, false);
          scheduleWaveRelease();
        }
      };
    }
  });
})();
