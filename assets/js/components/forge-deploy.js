/* Motion Lab Component — Forge Edge Deploy Pipeline */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  const STEPS = [
    ["Typecheck & Lint", "0.4s"],
    ["Bundle · 38.4 KB gzip", "1.1s"],
    ["Edge CDN · 32 regions", "0.8s"],
    ["Production Live", "14ms"]
  ];

  reg.register({
    id: "forge-deploy",
    title: "Forge Edge Deploy Pipeline",
    category: "Developer",
    sourceFile: "assets/js/components/forge-deploy.js",
    darkStandaloneBg: true,
    tagline: "Interactive deployment card that cascades through 4 staggered build stages with spring checkmarks and live edge latency status.",
    triggers: "Click Deploy Release / Redeploy · Pause / Resume cascade",
    tokens: "--c-dur: 240ms; --stagger: 520ms; --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);",
    capabilities: { reset: true, replay: true, pause: true },
    controls: [
      { key: "stagger", label: "Stage Cadence", type: "range", min: 180, max: 1000, step: 20, unit: "ms", value: 520 },
      { key: "stepDuration", label: "Check Transition", type: "range", min: 100, max: 500, step: 20, unit: "ms", value: 240 },
      { key: "easing", label: "Checkmark Spring", type: "easing", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" }
    ],
    designNotes: {
      problem: "Generic spinning loaders obscure which deployment stage is actually running and give no confidence when an automated build completes.",
      states: [
        "Idle (`● Ready`) — all 4 stages pending, white high-contrast `Deploy Release` CTA.",
        "Building (`● Building…`) — sequential stage progression where active row highlights in cobalt blue and completed rows morph to emerald `✓`.",
        "Paused — freezes cascade progression at the active stage without losing completed checkmarks.",
        "Live (`● Live · 14ms`) — all 4 rows verified emerald, CTA morphs to `✓ Deployed to Edge (Redeploy)`."
      ],
      motionPrinciple: "Staggered deterministic stage progression (`520ms` default) lets the eye track each step sequentially; icon checkmarks scale cleanly via `--ease-bounce` without jarring row height jumps.",
      useWhen: [
        "CI/CD release monitors, multi-step onboarding wizards, verification checklists, or AI agent pipeline runs."
      ],
      avoidWhen: [
        "Tasks with unknown duration that finish instantaneously (<300ms), where artificial staggering slows down power users."
      ],
      decisions: [
        "Replaced purple active highlight with crisp cobalt blue (`rgba(59,130,246,0.14)`) to stay faithful to Motion Lab's editorial restraint.",
        "Supports genuine mid-deploy Pause/Resume and re-click interruption by tracking current stage index cleanly instead of blind un-cancellable timeouts."
      ],
      accessibility: [
        "Status badge updates via `aria-live='polite'` so screen readers announce Ready → Building → Live.",
        "Pending timers clear on `destroy()`, `reset()`, and re-trigger.",
        "`prefers-reduced-motion` removes checkmark bounce scaling while keeping clear stage state transitions."
      ]
    },
    getExportCode(p) {
      const stag = Number(p.stagger);
      const dur = `${p.stepDuration}ms`;
      const ease = p.easing;

      const html = `<div class="forge-card" id="forge-deploy-demo">
  <div class="forge-head">
    <div>
      <div class="forge-title">motion-lab</div>
      <div class="forge-sub">main · 4a9e2f · v2.0</div>
    </div>
    <div class="forge-pill" data-st aria-live="polite">● Ready</div>
  </div>
  <div class="forge-steps">
    ${STEPS.map(([name, t], i) => `<div class="forge-row" data-r="${i}"><span class="forge-left"><span class="forge-ico" data-ico>○</span><span>${name}</span></span><span class="forge-time">${t}</span></div>`).join("\n    ")}
  </div>
  <button type="button" class="forge-cta" data-deploy>Deploy Release</button>
</div>`;

      const css = `.forge-card {
  --fg-dur: ${dur};
  --fg-ease: ${ease};
  width: 100%;
  max-width: 388px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #0e1117;
  color: #f4f4f6;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 22px 50px -12px rgba(0, 0, 0, 0.48);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.forge-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.forge-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.forge-sub { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; color: #9696a2; margin-top: 2px; }
.forge-pill { padding: 5px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); color: #cbd5e1; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11.5px; font-weight: 600; white-space: nowrap; }
.forge-steps { display: flex; flex-direction: column; gap: 8px; }
.forge-row { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-radius: 12px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 12.5px; transition: border-color var(--fg-dur) ease, background-color var(--fg-dur) ease; }
.forge-row.is-active { border-color: rgba(147, 197, 253, 0.5); background: rgba(59, 130, 246, 0.14); }
.forge-row.is-done { border-color: rgba(52, 211, 153, 0.34); background: rgba(52, 211, 153, 0.08); }
.forge-left { display: inline-flex; align-items: center; gap: 9px; }
.forge-ico { width: 20px; height: 20px; border-radius: 50%; display: inline-grid; place-items: center; font-size: 11px; font-weight: 700; background: rgba(255, 255, 255, 0.08); color: #94a3b8; transition: transform var(--fg-dur) var(--fg-ease), background-color 200ms ease, color 200ms ease; }
.forge-row.is-done .forge-ico { background: rgba(52, 211, 153, 0.24); color: #34d399; }
.forge-time { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; opacity: 0.72; }
.forge-cta { height: 40px; border-radius: 12px; border: 0; background: #f8fafc; color: #0f172a; font-size: 13px; font-weight: 700; cursor: pointer; transition: background-color 220ms ease, color 220ms ease, transform 120ms ease; }
.forge-cta.is-building { background: #1e293b; color: #e2e8f0; }
.forge-cta.is-live { background: #10b981; color: #052e16; }
.forge-cta:active { transform: scale(0.97); }`;

      const js = `(function () {
  const root = document.getElementById("forge-deploy-demo");
  if (!root) return;
  const rows = Array.from(root.querySelectorAll("[data-r]"));
  const st = root.querySelector("[data-st]");
  const btn = root.querySelector("[data-deploy]");
  let timer = null, step = -1;
  function renderStep() {
    rows.forEach((r, i) => {
      const done = i < step;
      const active = i === step && step < rows.length;
      r.classList.toggle("is-done", done);
      r.classList.toggle("is-active", active);
      r.querySelector("[data-ico]").textContent = done ? "✓" : active ? "◌" : "○";
    });
    if (step < 0) {
      st.textContent = "● Ready"; st.style.background = "rgba(255,255,255,0.08)"; st.style.color = "#cbd5e1";
      btn.className = "forge-cta"; btn.textContent = "Deploy Release";
    } else if (step < rows.length) {
      st.textContent = "● Building…"; st.style.background = "rgba(59,130,246,0.22)"; st.style.color = "#93c5fd";
      btn.className = "forge-cta is-building"; btn.textContent = "Deploying release…";
    } else {
      st.textContent = "● Live · 14ms"; st.style.background = "rgba(16,185,129,0.2)"; st.style.color = "#34d399";
      btn.className = "forge-cta is-live"; btn.textContent = "✓ Deployed to Edge (Redeploy)";
    }
  }
  function tick() {
    step++;
    renderStep();
    if (step < rows.length) timer = setTimeout(tick, ${stag});
  }
  btn.addEventListener("click", () => { clearTimeout(timer); step = -1; tick(); });
  renderStep();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw is-dark uiw-forge" data-root>
          <div class="uiw-head">
            <div>
              <div class="uiw-h-title">motion-lab</div>
              <div class="uiw-h-sub uiw-mono" style="font-size:11px">main · 4a9e2f · v2.0</div>
            </div>
            <div class="uiw-stat-pill uiw-mono" style="background:rgba(255,255,255,0.08);border-color:rgba(255,255,255,0.1);color:#cbd5e1" data-st aria-live="polite">● Ready</div>
          </div>
          <div class="uiw-forge-steps">
            ${STEPS.map(([name, t], i) => `
              <div class="uiw-forge-row" data-r="${i}">
                <span style="display:inline-flex;align-items:center;gap:9px"><span class="uiw-forge-ico" data-ico>○</span><span>${name}</span></span>
                <span class="uiw-mono" style="font-size:11px;opacity:.7">${t}</span>
              </div>
            `).join("")}
          </div>
          <button type="button" class="uiw-forge-cta" data-deploy>Deploy Release</button>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const rows = Array.from(container.querySelectorAll("[data-r]"));
      const st = container.querySelector("[data-st]");
      const btn = container.querySelector("[data-deploy]");

      let step = -1;
      let timer = null;
      let paused = false;

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.stepDuration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      function stateSummary() {
        if (step < 0) return "Idle (Ready)";
        if (step < rows.length) return paused ? `Paused at stage ${step + 1}/4 (${STEPS[step][0]})` : `Building stage ${step + 1}/4 (${STEPS[step][0]})`;
        return "Live · 14ms (4/4 stages passed)";
      }

      function render() {
        rows.forEach((r, i) => {
          const done = i < step;
          const active = i === step && step < rows.length;
          r.classList.toggle("is-done", done);
          r.classList.toggle("is-active", active);
          r.querySelector("[data-ico]").textContent = done ? "✓" : active ? "◌" : "○";
        });
        if (step < 0) {
          st.textContent = "● Ready";
          st.style.background = "rgba(255,255,255,0.08)";
          st.style.color = "#cbd5e1";
          btn.className = "uiw-forge-cta";
          btn.textContent = "Deploy Release";
        } else if (step < rows.length) {
          st.textContent = paused ? "● Paused" : "● Building…";
          st.style.background = "rgba(59,130,246,0.22)";
          st.style.color = "#93c5fd";
          btn.className = "uiw-forge-cta is-building";
          btn.textContent = paused ? "Paused mid-deploy" : "Deploying release…";
        } else {
          st.textContent = "● Live · 14ms";
          st.style.background = "rgba(16,185,129,0.2)";
          st.style.color = "#34d399";
          btn.className = "uiw-forge-cta is-live";
          btn.textContent = "✓ Deployed to Edge (Redeploy)";
        }
        ctx.emitState(stateSummary());
      }

      function scheduleNext() {
        ctx.clearTimeout(timer);
        if (paused || step < 0 || step >= rows.length) return;
        const cadence = ctx.isReducedMotion() ? 120 : Number(ctx.params.stagger || 520);
        timer = ctx.setTimeout(() => {
          step++;
          render();
          if (step < rows.length) scheduleNext();
        }, cadence);
      }

      function startDeploy() {
        ctx.clearTimeout(timer);
        paused = false;
        step = 0;
        render();
        scheduleNext();
      }

      btn.addEventListener("click", startDeploy);
      applyStyleParams();
      render();

      return {
        getStateSummary: stateSummary,
        setParam() {
          applyStyleParams();
        },
        replay: startDeploy,
        setPaused(next) {
          paused = Boolean(next);
          if (paused) {
            ctx.clearTimeout(timer);
          } else if (step >= 0 && step < rows.length) {
            scheduleNext();
          } else if (step < 0) {
            startDeploy();
            return;
          }
          render();
        },
        reset() {
          ctx.clearTimeout(timer);
          paused = false;
          step = -1;
          applyStyleParams();
          render();
        }
      };
    }
  });
})();
