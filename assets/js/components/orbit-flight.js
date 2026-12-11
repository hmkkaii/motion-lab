/* Motion Lab Component — Orbit Live Flight Pass */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "orbit-flight",
    title: "Orbit Live Flight Pass",
    category: "Cards",
    sourceFile: "assets/js/components/orbit-flight.js",
    darkStandaloneBg: true,
    tagline: "Cobalt aviation tracker with SVG great-circle flight path, tangent aircraft indicator, and live boarding tab transition.",
    triggers: "Switch Live Route / Gate B14 / Boarding · Arrow keys on tabs",
    tokens: "--ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --c-dur: 300ms;",
    capabilities: { reset: true, replay: true, pause: false },
    controls: [
      { key: "duration", label: "Tab Transition", type: "range", min: 120, max: 700, step: 20, unit: "ms", value: 300 },
      { key: "baseProgress", label: "Live Route Progress", type: "range", min: 15, max: 90, step: 1, unit: "%", value: 58 },
      { key: "easing", label: "Tab Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designNotes: {
      problem: "Travel and logistics status cards often pack flight route, gate walk time, and boarding status into cluttered static tables instead of progressive contextual views.",
      states: [
        "Live Route — in-flight arc progress (default 58%), altitude status pill.",
        "Gate B14 — terminal arrival progress (72%), gate & walking estimate badge.",
        "Boarding — final approach/boarding progress (84%), emerald boarding callout pill."
      ],
      motionPrinciple: "The aircraft dot computes exact quadratic Bezier coordinates `(1-t)^2 P0 + 2(1-t)t P1 + t^2 P2` along the great-circle path while the bottom segmented pill glides smoothly with `--ease-smooth-out`.",
      useWhen: [
        "Live travel boarding passes, shipment trackers, or multi-stage delivery status cards.",
        "High-contrast focal cards where status urgency changes across 3 discrete operational phases."
      ],
      avoidWhen: [
        "Multi-leg itineraries with complex stopovers requiring full-screen map interaction.",
        "Low-contrast themes where cobalt gradients clash with adjacent semantic status colors."
      ],
      decisions: [
        "Intentionally preserved the signature cobalt aviation palette across both Light and Dark themes for unmistakable legibility.",
        "Wrapped short technical identifiers (`787-9`) and status pills with `white-space: nowrap` to eliminate orphan wrapping at 390px mobile widths.",
        "Paired the SVG dashed remaining trajectory with a bright solid completed path for instant glanceable progress."
      ],
      accessibility: [
        "3-mode selector implements `role='tablist'` with roving `tabindex` and `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard navigation.",
        "Flight status badge announces changes via `aria-live='polite'`.",
        "SVG arc is decorative (`aria-hidden='true'`) while numerical percentage (`58%` / `72%` / `84%`) is exposed in semantic text."
      ]
    },
    getExportCode(p) {
      const dur = `${p.duration}ms`;
      const ease = p.easing;
      const baseProg = Number(p.baseProgress);

      const html = `<div class="orbit-card" id="orbit-flight-demo">
  <div class="orbit-head">
    <div class="orbit-code">JL 002 · BOEING <span style="white-space:nowrap">787-9</span></div>
    <div class="orbit-badge" data-badge aria-live="polite">On Time · 38,000 ft</div>
  </div>
  <div class="orbit-iata-row">
    <div><div class="orbit-iata">HND</div><div class="orbit-sub">Tokyo Haneda</div></div>
    <div style="text-align:right"><div class="orbit-iata">SFO</div><div class="orbit-sub">San Francisco</div></div>
  </div>
  <svg viewBox="0 0 360 72" width="100%" height="72" aria-hidden="true">
    <path d="M 16 58 Q 180 -6 344 58" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="2" stroke-dasharray="4 5"/>
    <path data-prog-path d="M 16 58 Q 180 -6 344 58" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="16" cy="58" r="3.5" fill="rgba(255,255,255,0.75)"/>
    <circle cx="344" cy="58" r="3.5" fill="rgba(255,255,255,0.45)"/>
    <g data-plane><circle r="11" fill="rgba(255,255,255,0.22)"/><circle r="4.5" fill="#ffffff"/></g>
  </svg>
  <div class="orbit-meta">
    <div><div class="orbit-k">Progress</div><div class="orbit-v" data-p>${baseProg}%</div></div>
    <div><div class="orbit-k">Gate</div><div class="orbit-v" data-g>B14</div></div>
    <div><div class="orbit-k">Seat</div><div class="orbit-v" data-s>14A</div></div>
  </div>
  <div class="orbit-seg" role="tablist" aria-label="Flight view">
    <div class="orbit-thumb" data-thumb></div>
    <button type="button" class="orbit-tab" role="tab" aria-selected="true" tabindex="0" data-t="0">Live Route</button>
    <button type="button" class="orbit-tab" role="tab" aria-selected="false" tabindex="-1" data-t="1">Gate B14</button>
    <button type="button" class="orbit-tab" role="tab" aria-selected="false" tabindex="-1" data-t="2">Boarding</button>
  </div>
</div>`;

      const css = `.orbit-card {
  --o-dur: ${dur};
  --o-ease: ${ease};
  width: 100%;
  max-width: 388px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: linear-gradient(155deg, #1347e6 0%, #16379c 55%, #0c1f5e 100%);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 22px 50px -12px rgba(18, 56, 176, 0.42);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.orbit-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.orbit-code { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; opacity: 0.82; font-weight: 600; }
.orbit-badge { padding: 5px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; background: rgba(255, 255, 255, 0.16); color: #fff; white-space: nowrap; transition: background-color 240ms ease, color 240ms ease; }
.orbit-badge.is-boarding { background: rgba(52, 211, 153, 0.28); color: #a7f3d0; }
.orbit-iata-row { display: flex; justify-content: space-between; align-items: flex-end; }
.orbit-iata { font-size: 36px; font-weight: 700; letter-spacing: -0.04em; line-height: 1; }
.orbit-sub { font-size: 12px; color: rgba(255, 255, 255, 0.74); margin-top: 2px; }
.orbit-meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px 12px; border-radius: 14px; background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.14); font-variant-numeric: tabular-nums; }
.orbit-k { font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: rgba(255, 255, 255, 0.65); }
.orbit-v { font-size: 13px; font-weight: 700; margin-top: 2px; white-space: nowrap; }
.orbit-seg { position: relative; display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; border-radius: 13px; background: rgba(7, 16, 48, 0.36); border: 1px solid rgba(255, 255, 255, 0.14); }
.orbit-thumb { position: absolute; top: 4px; left: 4px; width: calc((100% - 8px) / 3); height: calc(100% - 8px); border-radius: 10px; background: rgba(255, 255, 255, 0.24); transition: transform var(--o-dur) var(--o-ease); }
.orbit-tab { position: relative; z-index: 1; height: 32px; border: 0; border-radius: 9px; background: transparent; font-size: 12px; font-weight: 600; color: rgba(255, 255, 255, 0.74); cursor: pointer; }
.orbit-tab[aria-selected="true"] { color: #ffffff; }`;

      const js = `(function () {
  const root = document.getElementById("orbit-flight-demo");
  if (!root) return;
  const states = [
    { t: ${(baseProg / 100).toFixed(2)}, badge: "On Time · 38,000 ft", boarding: false, p: "${baseProg}%", g: "B14", s: "14A" },
    { t: 0.72, badge: "Terminal 3 · 4m walk", boarding: false, p: "72%", g: "B14 · T3", s: "14A" },
    { t: 0.84, badge: "● Boarding · Group 1", boarding: true, p: "84%", g: "B14 Now", s: "14A · Prio" }
  ];
  let idx = 0;
  const path = root.querySelector("[data-prog-path]");
  const plane = root.querySelector("[data-plane]");
  const badge = root.querySelector("[data-badge]");
  const pEl = root.querySelector("[data-p]");
  const gEl = root.querySelector("[data-g]");
  const sEl = root.querySelector("[data-s]");
  const thumb = root.querySelector("[data-thumb]");
  const tablist = root.querySelector('[role="tablist"]');
  const tabs = Array.from(root.querySelectorAll("[data-t]"));
  function sync() {
    const st = states[idx];
    const t = st.t;
    const x = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 180 + t * t * 344;
    const y = (1 - t) * (1 - t) * 58 + 2 * (1 - t) * t * -6 + t * t * 58;
    const len = path.getTotalLength ? path.getTotalLength() : 350;
    path.setAttribute("stroke-dasharray", (len * t).toFixed(1) + " " + len.toFixed(1));
    plane.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
    badge.textContent = st.badge;
    badge.classList.toggle("is-boarding", st.boarding);
    pEl.textContent = st.p; gEl.textContent = st.g; sEl.textContent = st.s;
    thumb.style.transform = "translateX(" + (idx * 100) + "%)";
    tabs.forEach((b, i) => { b.setAttribute("aria-selected", String(i === idx)); b.setAttribute("tabindex", i === idx ? "0" : "-1"); });
  }
  tabs.forEach((b, i) => b.addEventListener("click", () => { idx = i; sync(); }));
  tablist.addEventListener("keydown", (e) => {
    let next = null;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next !== null) { e.preventDefault(); idx = next; sync(); tabs[next].focus(); }
  });
  sync();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw is-cobalt uiw-orbit" data-root>
          <div class="uiw-head">
            <div class="uiw-mono uiw-orbit-code">JL 002 · BOEING <span class="uiw-nowrap">787-9</span></div>
            <div class="uiw-orbit-badge" data-badge aria-live="polite">On Time · 38,000 ft</div>
          </div>
          <div class="uiw-iata-row">
            <div><div class="uiw-iata">HND</div><div class="uiw-h-sub">Tokyo Haneda</div></div>
            <div style="text-align:right"><div class="uiw-iata">SFO</div><div class="uiw-h-sub">San Francisco</div></div>
          </div>
          <svg viewBox="0 0 360 72" width="100%" height="72" aria-hidden="true">
            <path d="M 16 58 Q 180 -6 344 58" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="2" stroke-dasharray="4 5"/>
            <path data-prog-path d="M 16 58 Q 180 -6 344 58" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="16" cy="58" r="3.5" fill="rgba(255,255,255,0.75)"/>
            <circle cx="344" cy="58" r="3.5" fill="rgba(255,255,255,0.45)"/>
            <g data-plane><circle r="11" fill="rgba(255,255,255,0.22)"/><circle r="4.5" fill="#ffffff"/></g>
          </svg>
          <div class="uiw-orbit-meta">
            <div><div class="uiw-orbit-k">Progress</div><div class="uiw-orbit-v uiw-tnum" data-p>58%</div></div>
            <div><div class="uiw-orbit-k">Gate</div><div class="uiw-orbit-v" data-g>B14</div></div>
            <div><div class="uiw-orbit-k">Seat</div><div class="uiw-orbit-v" data-s>14A</div></div>
          </div>
          <div class="uiw-seg" role="tablist" aria-label="Flight view">
            <div class="uiw-seg-thumb" data-thumb></div>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="true" data-t="0">Live Route</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-t="1">Gate B14</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-t="2">Boarding</button>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const path = container.querySelector("[data-prog-path]");
      const plane = container.querySelector("[data-plane]");
      const badge = container.querySelector("[data-badge]");
      const pEl = container.querySelector("[data-p]");
      const gEl = container.querySelector("[data-g]");
      const sEl = container.querySelector("[data-s]");
      const thumb = container.querySelector("[data-thumb]");
      const tablist = container.querySelector('[role="tablist"]');
      const tabs = Array.from(container.querySelectorAll("[data-t]"));
      const tabNames = ["Live Route", "Gate B14", "Boarding"];

      let idx = 0;
      let replayTimers = [];

      function getStates() {
        const base = Number(ctx.params.baseProgress || 58);
        return [
          { t: base / 100, badge: "On Time · 38,000 ft", boarding: false, p: `${base}%`, g: "B14", s: "14A" },
          { t: 0.72, badge: "Terminal 3 · 4m walk", boarding: false, p: "72%", g: "B14 · T3", s: "14A" },
          { t: 0.84, badge: "● Boarding · Group 1", boarding: true, p: "84%", g: "B14 Now", s: "14A · Prio" }
        ];
      }

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.duration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      const kb = window.MotionLabApp && window.MotionLabApp.bindTablistKeys
        ? window.MotionLabApp.bindTablistKeys(tablist, () => tabs, () => idx, (i) => { idx = i; sync(); })
        : null;
      if (kb) ctx.onCleanup(() => kb.destroy());

      function stateSummary() {
        const st = getStates()[idx];
        return `${tabNames[idx]} (${st.p} · ${st.badge})`;
      }

      function sync() {
        const st = getStates()[idx];
        const t = st.t;
        const x = (1 - t) * (1 - t) * 16 + 2 * (1 - t) * t * 180 + t * t * 344;
        const y = (1 - t) * (1 - t) * 58 + 2 * (1 - t) * t * -6 + t * t * 58;
        const len = path.getTotalLength ? path.getTotalLength() : 350;
        path.setAttribute("stroke-dasharray", `${(len * t).toFixed(1)} ${len.toFixed(1)}`);
        plane.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        badge.textContent = st.badge;
        badge.classList.toggle("is-boarding", st.boarding);
        pEl.textContent = st.p;
        gEl.textContent = st.g;
        sEl.textContent = st.s;
        thumb.style.transform = `translateX(${idx * 100}%)`;
        tabs.forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
        if (kb) kb.sync(idx);
        ctx.emitState(stateSummary());
      }

      function clearReplay() {
        replayTimers.forEach((t) => ctx.clearTimeout(t));
        replayTimers = [];
      }

      tabs.forEach((b, i) => b.addEventListener("click", () => { clearReplay(); idx = i; sync(); }));
      applyStyleParams();
      sync();

      return {
        getStateSummary: stateSummary,
        setParam() {
          applyStyleParams();
          sync();
        },
        reset() {
          clearReplay();
          idx = 0;
          applyStyleParams();
          sync();
        },
        replay() {
          clearReplay();
          idx = 0;
          sync();
          replayTimers.push(ctx.setTimeout(() => { idx = 1; sync(); }, 550));
          replayTimers.push(ctx.setTimeout(() => { idx = 2; sync(); }, 1150));
        }
      };
    }
  });
})();
