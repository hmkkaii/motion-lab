/* Motion Lab Component — Focus Deep Work Timer */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "focus-timer",
    title: "Focus Deep Work Timer",
    category: "Productivity",
    sourceFile: "assets/js/components/focus-timer.js",
    tagline: "Warm-paper Pomodoro timer with smooth SVG countdown ring, tabular digits, and Rain / Vinyl / Forest ambient sound chips.",
    triggers: "Start / Pause Session · Toggle Ambient Sound Chips",
    tokens: "--c-dur: 320ms; --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: true },
    controls: [
      { key: "minutes", label: "Session Length", type: "range", min: 5, max: 60, step: 5, unit: "m", value: 25 },
      { key: "ringDuration", label: "Ring Step Transition", type: "range", min: 100, max: 700, step: 20, unit: "ms", value: 320 },
      { key: "easing", label: "Ring Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designNotes: {
      problem: "Productivity timers often distract users with harsh neon pulses or horizontally shifting digits every second.",
      states: [
        "Ready — calm archival paper surface, terracotta indicator off, full resting ring.",
        "Focusing (Running) — terracotta primary pill (`#dc5c3b`), 1s interval countdown, smooth SVG `stroke-dashoffset` sweep.",
        "Ambient Sound Selected (`Rain` / `Vinyl` / `Forest`) — toggleable chips update status subtitle cleanly."
      ],
      motionPrinciple: "Each second eases the SVG ring circumference (`465px` for `r=74`) smoothly over `320ms` (`--ease-smooth-out`) while `tabular-nums` keeps the `MM:SS` digits rock-steady in place.",
      useWhen: [
        "Pomodoro focus widgets, workout interval timers, meditation sessions, or timed checkout/verification windows."
      ],
      avoidWhen: [
        "Millisecond-precision stopwatches where CSS transition smoothing lags behind 60fps elapsed time."
      ],
      decisions: [
        "Preserved the warm archival paper surface (`#faf7f2`) deliberately so focus widgets feel calm and print-inspired in both Light and Dark themes.",
        "Cleaned interval timers automatically on pause and on `destroy()` to prevent zombie timers across route/filter switches."
      ],
      accessibility: [
        "Primary control updates `aria-pressed` cleanly; ambient sound chips expose `aria-pressed` toggle states.",
        "Timer digits use `role='timer'` and `tabular-nums`; status pill announces mode changes.",
        "`prefers-reduced-motion: reduce` disables ring transition lag while keeping live countdown legible."
      ]
    },
    getExportCode(p) {
      const mins = Number(p.minutes);
      const totalSecs = mins * 60;
      const dur = `${p.ringDuration}ms`;
      const ease = p.easing;
      const mm = String(mins).padStart(2, "0");

      const html = `<div class="focus-card" id="focus-timer-demo">
  <div class="focus-head">
    <div class="focus-title">Deep Work</div>
    <div class="focus-pill" data-st>● Ready · ${mins}m</div>
  </div>
  <div class="focus-ring">
    <svg viewBox="0 0 176 176" width="166" height="166" aria-hidden="true">
      <circle cx="88" cy="88" r="74" fill="none" stroke="#e9e2d6" stroke-width="8"/>
      <circle data-ring cx="88" cy="88" r="74" fill="none" stroke="#dc5c3b" stroke-width="8" stroke-linecap="round" stroke-dasharray="465" stroke-dashoffset="465" transform="rotate(-90 88 88)"/>
    </svg>
    <div class="focus-center">
      <div class="focus-digits" data-digits role="timer">${mm}:00</div>
      <div class="focus-sub" data-sub>Sprint block #2</div>
    </div>
  </div>
  <button type="button" class="focus-btn" data-toggle aria-pressed="false">Start Focus</button>
  <div class="focus-sounds" role="group" aria-label="Ambient sound">
    <button type="button" class="focus-chip" data-snd="Rain" aria-pressed="false">Rain</button>
    <button type="button" class="focus-chip" data-snd="Vinyl" aria-pressed="false">Vinyl</button>
    <button type="button" class="focus-chip" data-snd="Forest" aria-pressed="false">Forest</button>
  </div>
</div>`;

      const css = `.focus-card {
  --f-dur: ${dur};
  --f-ease: ${ease};
  width: 100%;
  max-width: 380px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #faf7f2;
  color: #1c1917;
  border: 1px solid rgba(120, 90, 60, 0.16);
  box-shadow: 0 18px 44px -14px rgba(15, 23, 42, 0.12);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.focus-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.focus-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.focus-pill { padding: 5px 10px; border-radius: 999px; background: #ede6db; color: #57534e; font-size: 11.5px; font-weight: 600; font-variant-numeric: tabular-nums; }
.focus-ring { position: relative; height: 168px; display: flex; align-items: center; justify-content: center; }
.focus-ring [data-ring] { transition: stroke-dashoffset var(--f-dur) var(--f-ease); }
.focus-center { position: absolute; text-align: center; }
.focus-digits { font-size: 36px; font-weight: 700; letter-spacing: -0.04em; line-height: 1; font-variant-numeric: tabular-nums; }
.focus-sub { font-size: 12px; color: #78716c; margin-top: 5px; }
.focus-btn { align-self: center; padding: 9px 22px; border-radius: 999px; border: 0; background: #1c1917; color: #faf7f2; font-size: 13px; font-weight: 600; cursor: pointer; transition: background-color 200ms ease, transform 120ms ease; }
.focus-btn.is-running { background: #dc5c3b; }
.focus-btn:active { transform: scale(0.95); }
.focus-sounds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.focus-chip { height: 34px; border-radius: 11px; border: 0; background: #f1ebe1; color: #57534e; font-size: 12px; font-weight: 600; cursor: pointer; transition: background-color 180ms ease, color 180ms ease; }
.focus-chip[aria-pressed="true"] { background: #dc5c3b; color: #ffffff; }`;

      const js = `(function () {
  const root = document.getElementById("focus-timer-demo");
  if (!root) return;
  const total = ${totalSecs};
  let remaining = total, running = false, timer = null, activeSnd = "";
  const digits = root.querySelector("[data-digits]");
  const ring = root.querySelector("[data-ring]");
  const st = root.querySelector("[data-st]");
  const sub = root.querySelector("[data-sub]");
  const btn = root.querySelector("[data-toggle]");
  const chips = Array.from(root.querySelectorAll("[data-snd]"));
  function render() {
    const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
    const ss = String(remaining % 60).padStart(2, "0");
    digits.textContent = mm + ":" + ss;
    const elapsed = (total - remaining) / total;
    ring.setAttribute("stroke-dashoffset", (465 * (1 - Math.min(1, elapsed + (running ? 0.06 : 0)))).toFixed(1));
    btn.textContent = running ? "Pause Session" : "Start Focus";
    btn.classList.toggle("is-running", running);
    btn.setAttribute("aria-pressed", String(running));
    st.textContent = running ? "● Focusing" : "● Ready · ${mins}m";
    st.style.color = running ? "#dc5c3b" : "#57534e";
    sub.textContent = activeSnd ? activeSnd + " ambience · active" : "Sprint block #2";
  }
  btn.addEventListener("click", () => {
    running = !running;
    clearInterval(timer);
    if (running) timer = setInterval(() => { remaining = Math.max(0, remaining - 1); if (remaining === 0) { running = false; clearInterval(timer); } render(); }, 1000);
    render();
  });
  chips.forEach((b) => b.addEventListener("click", () => {
    activeSnd = activeSnd === b.dataset.snd ? "" : b.dataset.snd;
    chips.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.snd === activeSnd)));
    render();
  }));
  render();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw is-warm uiw-focus" data-root>
          <div class="uiw-head">
            <div class="uiw-h-title">Deep Work</div>
            <div class="uiw-stat-pill" data-st>● Ready · 25m</div>
          </div>
          <div class="uiw-focus-ring">
            <svg viewBox="0 0 176 176" width="166" height="166" aria-hidden="true">
              <circle cx="88" cy="88" r="74" fill="none" stroke="#e9e2d6" stroke-width="8"/>
              <circle data-ring cx="88" cy="88" r="74" fill="none" stroke="#dc5c3b" stroke-width="8" stroke-linecap="round" stroke-dasharray="465" stroke-dashoffset="465" transform="rotate(-90 88 88)" style="transition:stroke-dashoffset var(--c-dur,320ms) var(--c-ease,var(--ease-smooth-out))"/>
            </svg>
            <div class="uiw-focus-center">
              <div class="uiw-focus-digits uiw-tnum" data-digits role="timer">25:00</div>
              <div class="uiw-h-sub" style="margin-top:5px" data-sub>Sprint block #2</div>
            </div>
          </div>
          <button type="button" class="uiw-focus-btn" data-toggle aria-pressed="false">Start Focus</button>
          <div class="uiw-sound-row" role="group" aria-label="Ambient sound">
            <button type="button" class="uiw-sound-btn" data-snd="Rain" aria-pressed="false">Rain</button>
            <button type="button" class="uiw-sound-btn" data-snd="Vinyl" aria-pressed="false">Vinyl</button>
            <button type="button" class="uiw-sound-btn" data-snd="Forest" aria-pressed="false">Forest</button>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const digits = container.querySelector("[data-digits]");
      const ring = container.querySelector("[data-ring]");
      const st = container.querySelector("[data-st]");
      const sub = container.querySelector("[data-sub]");
      const btn = container.querySelector("[data-toggle]");
      const chips = Array.from(container.querySelectorAll("[data-snd]"));

      let total = Number(ctx.params.minutes || 25) * 60;
      let remaining = total;
      let running = false;
      let intervalId = null;
      let activeSnd = "";

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.ringDuration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      function stateSummary() {
        const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
        const ss = String(remaining % 60).padStart(2, "0");
        return `${running ? "Running" : "Ready"} (${mm}:${ss}${activeSnd ? ` · ${activeSnd}` : ""})`;
      }

      function render() {
        const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
        const ss = String(remaining % 60).padStart(2, "0");
        digits.textContent = `${mm}:${ss}`;
        const elapsed = (total - remaining) / Math.max(1, total);
        const offset = 465 * (1 - Math.min(1, elapsed + (running ? 0.06 : 0)));
        ring.setAttribute("stroke-dashoffset", offset.toFixed(1));
        btn.textContent = running ? "Pause Session" : "Start Focus";
        btn.classList.toggle("is-running", running);
        btn.setAttribute("aria-pressed", String(running));
        st.textContent = running ? "● Focusing" : `● Ready · ${Math.round(total / 60)}m`;
        st.style.color = running ? "#dc5c3b" : "#57534e";
        sub.textContent = activeSnd ? `${activeSnd} ambience · active` : "Sprint block #2";
        ctx.emitState(stateSummary());
      }

      function setRunning(next) {
        running = Boolean(next);
        if (intervalId !== null) {
          ctx.clearInterval(intervalId);
          intervalId = null;
        }
        if (running) {
          intervalId = ctx.setInterval(() => {
            remaining = Math.max(0, remaining - 1);
            if (remaining === 0) {
              running = false;
              ctx.clearInterval(intervalId);
              intervalId = null;
            }
            render();
          }, 1000);
        }
        render();
      }

      btn.addEventListener("click", () => setRunning(!running));
      chips.forEach((b) => {
        b.addEventListener("click", () => {
          activeSnd = activeSnd === b.dataset.snd ? "" : b.dataset.snd;
          chips.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.snd === activeSnd)));
          render();
        });
      });

      applyStyleParams();
      render();

      return {
        getStateSummary: stateSummary,
        setParam(key, val) {
          if (key === "minutes") {
            setRunning(false);
            total = Number(val) * 60;
            remaining = total;
          }
          applyStyleParams();
          render();
        },
        setPaused(isPaused) {
          setRunning(!isPaused);
        },
        reset() {
          setRunning(false);
          total = Number(ctx.params.minutes || 25) * 60;
          remaining = total;
          activeSnd = "";
          chips.forEach((x) => x.setAttribute("aria-pressed", "false"));
          applyStyleParams();
          render();
        }
      };
    }
  });
})();
