/* Motion Lab Component — Pulse Climate Dial (Pilot Detail Template) */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  let seq = 0;

  reg.register({
    id: "pulse-climate",
    title: "Pulse Climate Dial",
    category: "Controls",
    sourceFile: "assets/js/components/pulse-climate.js",
    tagline: "Circular architectural thermostat with 36 precision ticks, glowing arc, stepper controls, and ambient mood switcher.",
    triggers: "Click − / + · Arrow keys on Mood Tabs · Switch Eco / Comfort / Warm Glow",
    tokens: "--ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1); --c-dur: 280ms;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "duration", label: "Dial & Pill Duration", type: "range", min: 100, max: 700, step: 20, unit: "ms", value: 280 },
      { key: "initialTemp", label: "Default Temperature", type: "range", min: 16, max: 28, step: 0.5, unit: "°C", value: 22.0 },
      { key: "glowOpacity", label: "Ambient Glow Strength", type: "range", min: 0, max: 0.6, step: 0.02, unit: "", value: 0.34 },
      { key: "easing", label: "Motion Curve", type: "easing", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" }
    ],
    designNotes: {
      problem: "Digital thermostat and rotary level controls often feel flat when temperature changes snap instantaneously or shift text width horizontally.",
      states: [
        "Balanced Comfort (22.0°C) — cool sky/indigo ambient glow, neutral status caption.",
        "Eco Saver (19.5°C) — emerald/cyan glow, lower arc fill, energy-saving caption.",
        "Warm Glow (24.5°C) — amber/orange radial glow, elevated arc fill.",
        "Stepped Increment / Decrement — ±0.5°C clamped cleanly to 16.0°–28.0° with tabular numeral readout."
      ],
      motionPrinciple: "The SVG progress arc and radial thumb share a calibrated duration (`280ms` default) while the thumb and segmented pill use subtle overshoot (`cubic-bezier(0.34, 1.36, 0.64, 1)`) for tactile hardware detents. The rounded card uses `overflow: clip` so ambient glow gradients never create an accidental scroll container.",
      useWhen: [
        "Smart-home climate, lighting dimmer, audio gain, or bounded numeric controls with 2–4 named presets.",
        "Settings cards where immediate visual feedback on value + mode reduces cognitive load."
      ],
      avoidWhen: [
        "Unbounded numeric inputs or precision scientific entries where direct keyboard typing is faster.",
        "Dense data tables or compact toolbars lacking vertical stage space for a radial dial."
      ],
      decisions: [
        "36 ticks span 270° (-135° to +135°), leaving a clean lower opening for steppers without crowding the dial.",
        "Used `font-variant-numeric: tabular-nums` on temperature and humidity readouts to guarantee zero horizontal jitter.",
        "Replaced `overflow: hidden` with `overflow: clip` on `.uiw` so focusing buttons near the viewport edge never shifts internal layout."
      ],
      accessibility: [
        "Native `<button>` steppers carry explicit `aria-label` ('Decrease temperature' / 'Increase temperature').",
        "Mood selector implements `role='tablist'` with roving `tabindex` and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard switching.",
        "Temperature display updates via `aria-live='polite'`; `prefers-reduced-motion: reduce` collapses arc and pill transitions cleanly."
      ]
    },
    getExportCode(p) {
      const dur = `${p.duration}ms`;
      const ease = p.easing;
      const initTemp = Number(p.initialTemp).toFixed(1);
      const glowOp = p.glowOpacity;

      const html = `<div class="pulse-card" id="pulse-climate-demo">
  <div class="pulse-glow" data-glow></div>
  <div class="pulse-head">
    <div>
      <div class="pulse-title">Living Studio</div>
      <div class="pulse-sub">Radiant climate · Auto fan</div>
    </div>
    <div class="pulse-pill"><span class="pulse-dot"></span><span>42% RH</span></div>
  </div>
  <div class="pulse-dial">
    <svg viewBox="0 0 220 220" width="212" height="212" aria-hidden="true">
      <defs>
        <linearGradient id="pulseArcGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#38bdf8"/>
          <stop offset="50%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#ef4444"/>
        </linearGradient>
      </defs>
      <g data-ticks></g>
      <circle cx="110" cy="110" r="80" fill="none" stroke="#eeeef2" stroke-width="11" stroke-dasharray="377 503" stroke-linecap="round" transform="rotate(135 110 110)"/>
      <circle data-arc cx="110" cy="110" r="80" fill="none" stroke="url(#pulseArcGrad)" stroke-width="11" stroke-dasharray="188 503" stroke-linecap="round" transform="rotate(135 110 110)"/>
      <g data-knob class="pulse-knob">
        <circle cx="110" cy="30" r="8.5" fill="#ffffff" stroke="#111114" stroke-width="2.5"/>
      </g>
    </svg>
    <div class="pulse-center">
      <div class="pulse-temp" data-temp aria-live="polite">${initTemp}°</div>
      <div class="pulse-lbl" data-lbl>Balanced comfort</div>
      <div class="pulse-steppers">
        <button type="button" class="pulse-btn" data-minus aria-label="Decrease temperature">−</button>
        <button type="button" class="pulse-btn" data-plus aria-label="Increase temperature">+</button>
      </div>
    </div>
  </div>
  <div class="pulse-seg" role="tablist" aria-label="Climate mood">
    <div class="pulse-thumb" data-thumb></div>
    <button type="button" class="pulse-tab" role="tab" aria-selected="false" tabindex="-1" data-m="0">Eco</button>
    <button type="button" class="pulse-tab" role="tab" aria-selected="true" tabindex="0" data-m="1">Comfort</button>
    <button type="button" class="pulse-tab" role="tab" aria-selected="false" tabindex="-1" data-m="2">Warm Glow</button>
  </div>
</div>`;

      const css = `.pulse-card {
  --p-dur: ${dur};
  --p-ease: ${ease};
  --p-glow: ${glowOp};
  position: relative;
  width: 100%;
  max-width: 380px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #ffffff;
  color: #111114;
  border: 1px solid rgba(15, 23, 42, 0.09);
  box-shadow: 0 18px 44px -14px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.pulse-glow { position: absolute; left: 0; right: 0; bottom: -24px; height: 140px; border-radius: 50%; filter: blur(34px); opacity: var(--p-glow); pointer-events: none; transition: background 420ms cubic-bezier(0.22, 1, 0.36, 1); }
.pulse-head { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.pulse-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.pulse-sub { font-size: 12px; color: #6e6e78; margin-top: 2px; }
.pulse-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; background: #f5f5f7; font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pulse-dot { width: 7px; height: 7px; border-radius: 50%; background: #10b981; }
.pulse-dial { position: relative; z-index: 2; display: flex; align-items: center; justify-content: center; height: 214px; }
.pulse-dial [data-arc] { transition: stroke-dasharray var(--p-dur) cubic-bezier(0.22, 1, 0.36, 1); }
.pulse-knob { transform-origin: 110px 110px; transition: transform var(--p-dur) var(--p-ease); }
.pulse-center { position: absolute; display: flex; flex-direction: column; align-items: center; }
.pulse-temp { font-size: 38px; font-weight: 700; letter-spacing: -0.045em; line-height: 1; font-variant-numeric: tabular-nums; }
.pulse-lbl { font-size: 11px; font-weight: 600; color: #6e6e78; margin-top: 4px; }
.pulse-steppers { display: flex; gap: 10px; margin-top: 8px; }
.pulse-btn { width: 32px; height: 32px; border-radius: 50%; border: 1px solid rgba(15, 23, 42, 0.16); background: #fff; color: #111114; font-size: 16px; font-weight: 600; cursor: pointer; display: grid; place-items: center; transition: transform 140ms var(--p-ease), background-color 140ms ease; }
.pulse-btn:hover { background: #f4f4f6; }
.pulse-btn:active { transform: scale(0.9); }
.pulse-seg { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; border-radius: 13px; background: #f1f1f4; }
.pulse-thumb { position: absolute; top: 4px; left: 4px; width: calc((100% - 8px) / 3); height: calc(100% - 8px); border-radius: 10px; background: #fff; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.09); transition: transform var(--p-dur) var(--p-ease); }
.pulse-tab { position: relative; z-index: 1; height: 32px; border: 0; border-radius: 9px; background: transparent; font-size: 12px; font-weight: 600; color: #6e6e78; cursor: pointer; }
.pulse-tab[aria-selected="true"] { color: #111114; }`;

      const js = `(function () {
  const root = document.getElementById("pulse-climate-demo");
  if (!root) return;
  const ticksEl = root.querySelector("[data-ticks]");
  for (let i = 0; i < 36; i++) {
    const deg = -135 + (i / 35) * 270;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", "110"); line.setAttribute("y1", "12");
    line.setAttribute("x2", "110"); line.setAttribute("y2", i % 5 === 0 ? "21" : "17");
    line.setAttribute("stroke", "rgba(17,17,20,0.18)");
    line.setAttribute("stroke-width", i % 5 === 0 ? "1.8" : "1.1");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("transform", "rotate(" + deg + " 110 110)");
    ticksEl.appendChild(line);
  }
  let temp = ${initTemp};
  let mood = 1;
  const arc = root.querySelector("[data-arc]");
  const knob = root.querySelector("[data-knob]");
  const tempEl = root.querySelector("[data-temp]");
  const lbl = root.querySelector("[data-lbl]");
  const glow = root.querySelector("[data-glow]");
  const thumb = root.querySelector("[data-thumb]");
  const tablist = root.querySelector('[role="tablist"]');
  const tabs = Array.from(root.querySelectorAll("[data-m]"));
  function sync() {
    const frac = Math.max(0, Math.min(1, (temp - 16) / 12));
    tempEl.textContent = temp.toFixed(1) + "°";
    arc.setAttribute("stroke-dasharray", (frac * 377).toFixed(1) + " 503");
    knob.style.transform = "rotate(" + (-135 + frac * 270).toFixed(1) + "deg)";
    thumb.style.transform = "translateX(" + (mood * 100) + "%)";
    tabs.forEach((b, i) => {
      b.setAttribute("aria-selected", String(i === mood));
      b.setAttribute("tabindex", i === mood ? "0" : "-1");
    });
    if (mood === 2) {
      glow.style.background = "radial-gradient(circle, #f97316, #fbbf24 55%, transparent 75%)";
      lbl.textContent = "Warm Glow active";
    } else if (mood === 0) {
      glow.style.background = "radial-gradient(circle, #34d399, #38bdf8 55%, transparent 75%)";
      lbl.textContent = "Eco saver mode";
    } else {
      glow.style.background = "radial-gradient(circle, #38bdf8, #818cf8 55%, transparent 75%)";
      lbl.textContent = temp >= 23 ? "Warming studio…" : "Balanced comfort";
    }
  }
  function selectMood(idx) {
    mood = idx;
    temp = idx === 0 ? 19.5 : idx === 2 ? 24.5 : ${initTemp};
    sync();
  }
  root.querySelector("[data-minus]").addEventListener("click", () => { temp = Math.max(16, Math.round((temp - 0.5) * 10) / 10); sync(); });
  root.querySelector("[data-plus]").addEventListener("click", () => { temp = Math.min(28, Math.round((temp + 0.5) * 10) / 10); sync(); });
  tabs.forEach((b, i) => b.addEventListener("click", () => selectMood(i)));
  tablist.addEventListener("keydown", (e) => {
    const k = e.key;
    let next = null;
    if (k === "ArrowRight") next = (mood + 1) % tabs.length;
    else if (k === "ArrowLeft") next = (mood - 1 + tabs.length) % tabs.length;
    else if (k === "Home") next = 0;
    else if (k === "End") next = tabs.length - 1;
    if (next !== null) { e.preventDefault(); selectMood(next); tabs[next].focus(); }
  });
  sync();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const gradId = `mlPulseGrad_${++seq}`;
      const ticks = Array.from({ length: 36 }, (_, i) => {
        const deg = -135 + (i / 35) * 270;
        return `<line x1="110" y1="12" x2="110" y2="${i % 5 === 0 ? 21 : 17}" stroke="var(--uiw-tick)" stroke-width="${i % 5 === 0 ? 1.8 : 1.1}" stroke-linecap="round" transform="rotate(${deg} 110 110)"/>`;
      }).join("");

      container.innerHTML = `
        <div class="uiw uiw-pulse" data-root>
          <div class="uiw-pulse-glow" data-glow></div>
          <div class="uiw-head">
            <div>
              <div class="uiw-h-title">Living Studio</div>
              <div class="uiw-h-sub">Radiant climate · Auto fan</div>
            </div>
            <div class="uiw-stat-pill"><span style="width:7px;height:7px;border-radius:50%;background:#10b981"></span><span class="uiw-tnum">42% RH</span></div>
          </div>
          <div class="uiw-dial-wrap">
            <svg viewBox="0 0 220 220" width="212" height="212" aria-hidden="true">
              <defs>
                <linearGradient id="${gradId}" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="#38bdf8"/>
                  <stop offset="50%" stop-color="#f59e0b"/>
                  <stop offset="100%" stop-color="#ef4444"/>
                </linearGradient>
              </defs>
              ${ticks}
              <circle cx="110" cy="110" r="80" fill="none" stroke="var(--uiw-track)" stroke-width="11" stroke-dasharray="377 503" stroke-linecap="round" transform="rotate(135 110 110)"/>
              <circle data-arc cx="110" cy="110" r="80" fill="none" stroke="url(#${gradId})" stroke-width="11" stroke-dasharray="190 503" stroke-linecap="round" transform="rotate(135 110 110)" style="transition:stroke-dasharray var(--c-dur,280ms) var(--ease-smooth-out)"/>
              <g data-knob style="transition:transform var(--c-dur,280ms) var(--c-ease,var(--ease-bounce));transform-origin:110px 110px">
                <circle cx="110" cy="30" r="8.5" fill="#ffffff" stroke="#111114" stroke-width="2.5"/>
              </g>
            </svg>
            <div class="uiw-dial-center">
              <div class="uiw-temp-val uiw-tnum" data-temp aria-live="polite">22.0°</div>
              <div class="uiw-dial-lbl" data-lbl>Balanced comfort</div>
              <div class="uiw-steppers">
                <button type="button" class="uiw-circle-btn" data-minus aria-label="Decrease temperature">−</button>
                <button type="button" class="uiw-circle-btn" data-plus aria-label="Increase temperature">+</button>
              </div>
            </div>
          </div>
          <div class="uiw-seg" role="tablist" aria-label="Climate mood">
            <div class="uiw-seg-thumb" data-thumb></div>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-m="0">Eco</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="true" data-m="1">Comfort</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-m="2">Warm Glow</button>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const arc = container.querySelector("[data-arc]");
      const knob = container.querySelector("[data-knob]");
      const tempEl = container.querySelector("[data-temp]");
      const lbl = container.querySelector("[data-lbl]");
      const glow = container.querySelector("[data-glow]");
      const thumb = container.querySelector("[data-thumb]");
      const tablist = container.querySelector('[role="tablist"]');
      const moodBtns = Array.from(container.querySelectorAll("[data-m]"));
      const moodNames = ["Eco", "Comfort", "Warm Glow"];

      let temp = Number(ctx.params.initialTemp || 22.0);
      let mood = 1;

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.duration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
        root.style.setProperty("--c-glow-opacity", String(ctx.params.glowOpacity));
      }

      const kb = window.MotionLabApp && window.MotionLabApp.bindTablistKeys
        ? window.MotionLabApp.bindTablistKeys(tablist, () => moodBtns, () => mood, (i) => selectMood(i))
        : null;
      if (kb) ctx.onCleanup(() => kb.destroy());

      function stateSummary() {
        return `${temp.toFixed(1)}°C · ${moodNames[mood]} mode`;
      }

      function sync() {
        const frac = Math.max(0, Math.min(1, (temp - 16) / 12));
        tempEl.textContent = `${temp.toFixed(1)}°`;
        arc.setAttribute("stroke-dasharray", `${(frac * 377).toFixed(1)} 503`);
        knob.style.transform = `rotate(${(-135 + frac * 270).toFixed(1)}deg)`;
        thumb.style.transform = `translateX(${mood * 100}%)`;
        moodBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === mood)));
        if (kb) kb.sync(mood);
        if (mood === 2) {
          glow.style.background = "radial-gradient(circle, #f97316, #fbbf24 55%, transparent 75%)";
          lbl.textContent = "Warm Glow active";
        } else if (mood === 0) {
          glow.style.background = "radial-gradient(circle, #34d399, #38bdf8 55%, transparent 75%)";
          lbl.textContent = "Eco saver mode";
        } else {
          glow.style.background = "radial-gradient(circle, #38bdf8, #818cf8 55%, transparent 75%)";
          lbl.textContent = temp >= 23 ? "Warming studio…" : "Balanced comfort";
        }
        ctx.emitState(stateSummary());
      }

      function selectMood(idx) {
        mood = idx;
        if (mood === 0) temp = 19.5;
        else if (mood === 1) temp = Number(ctx.params.initialTemp || 22.0);
        else temp = 24.5;
        sync();
      }

      container.querySelector("[data-minus]").addEventListener("click", () => {
        temp = Math.max(16, Math.round((temp - 0.5) * 10) / 10);
        sync();
      });
      container.querySelector("[data-plus]").addEventListener("click", () => {
        temp = Math.min(28, Math.round((temp + 0.5) * 10) / 10);
        sync();
      });
      moodBtns.forEach((b, i) => b.addEventListener("click", () => selectMood(i)));

      applyStyleParams();
      sync();

      return {
        getStateSummary: stateSummary,
        setParam(key, val) {
          if (key === "initialTemp") {
            temp = Number(val);
            sync();
          } else {
            applyStyleParams();
          }
        },
        reset() {
          mood = 1;
          temp = Number(ctx.params.initialTemp || 22.0);
          applyStyleParams();
          sync();
        }
      };
    }
  });
})();
