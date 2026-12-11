/* Motion Lab Component — Relay Issue Triage Card */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "relay-triage",
    title: "Relay Issue Triage Card",
    category: "Productivity",
    sourceFile: "assets/js/components/relay-triage.js",
    tagline: "Linear-inspired engineering issue card with interactive priority escalation, Ship PR state morph, QA bar fill, and reaction toggles.",
    triggers: "Toggle Priority · Click Ship PR · Toggle Reaction Counters",
    tokens: "--c-dur: 180ms; --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "duration", label: "Micro Transition", type: "range", min: 80, max: 420, step: 20, unit: "ms", value: 180 },
      { key: "easing", label: "Chip Spring", type: "easing", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" },
      { key: "initialPriority", label: "Initial Priority", type: "select", value: "medium", options: [
        { value: "medium", label: "Medium" },
        { value: "urgent", label: "Urgent" }
      ] }
    ],
    designNotes: {
      problem: "Issue tracking cards often force navigation to a full detail page just to escalate priority, approve a PR, or acknowledge a team check.",
      states: [
        "Priority Medium ↔ Urgent — crisp border & tint escalation (`is-urgent`) with immediate label swap.",
        "In Review (`11 / 12 passed`, `78%`) ↔ Shipped (`12 / 12 passed`, `100%` emerald bar & button morph).",
        "Reaction Chips (`🔥`, `✨`, `👀`) — independent `aria-pressed` toggles incrementing/decrementing counts."
      ],
      motionPrinciple: "Ultra-fast `160–180ms` micro-transitions keep productivity triage feeling instantaneous while the QA verification bar eases smoothly (`300ms`) from `78%` to `100%` to confirm release readiness.",
      useWhen: [
        "Engineering triage queues, PR approval cards, support ticket feeds, and inline workflow cards."
      ],
      avoidWhen: [
        "Destructive irreversible actions (merging to production without confirmation dialog or undo window)."
      ],
      decisions: [
        "Switched neutral card background, inset property tray, pills, and CTA button to shared `--uiw-*` theme tokens so Dark theme renders crisp elevated contrast.",
        "Paired color escalation (`Urgent` amber / `Shipped` emerald) with explicit glyphs (`▲` / `✓`) so status never relies on color alone."
      ],
      accessibility: [
        "Priority pill, Ship PR action, and all 3 reaction chips are native `<button>` elements exposing `aria-pressed`.",
        "Status badge and check counters update inside `aria-live='polite'` regions.",
        "Visible focus outlines and `tabular-nums` counters prevent keyboard focus loss or jitter."
      ]
    },
    getExportCode(p) {
      const dur = `${p.duration}ms`;
      const ease = p.easing;
      const isUrgent = p.initialPriority === "urgent";

      const html = `<div class="relay-card" id="relay-triage-demo">
  <div class="relay-head">
    <span class="relay-id">ENG-418</span>
    <span class="relay-status" data-status aria-live="polite">● In Review</span>
  </div>
  <div class="relay-title">Fluid shared-element morph for card dock</div>
  <div class="relay-props">
    <div>
      <div class="relay-k">PRIORITY</div>
      <button type="button" class="relay-pill${isUrgent ? " is-urgent" : ""}" data-prio aria-pressed="${isUrgent}">${isUrgent ? "▲ Urgent" : "● Medium"}</button>
    </div>
    <div>
      <div class="relay-k">QA CHECKS</div>
      <div class="relay-checks" data-checks>11 / 12 passed</div>
      <div class="relay-track"><div class="relay-fill" data-bar style="width:78%;background:#2257f2"></div></div>
    </div>
  </div>
  <div class="relay-foot">
    <div class="relay-reacts">
      <button type="button" class="relay-chip" data-react aria-pressed="false">🔥 <span data-cnt>12</span></button>
      <button type="button" class="relay-chip" data-react aria-pressed="false">✨ <span data-cnt>6</span></button>
      <button type="button" class="relay-chip" data-react aria-pressed="false">👀 <span data-cnt>4</span></button>
    </div>
    <button type="button" class="relay-ship" data-ship aria-pressed="false">Ship PR</button>
  </div>
</div>`;

      const css = `.relay-card {
  --rl-dur: ${dur};
  --rl-ease: ${ease};
  width: 100%;
  max-width: 388px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #ffffff;
  color: #111114;
  border: 1px solid rgba(15, 23, 42, 0.09);
  box-shadow: 0 18px 44px -14px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.relay-head { display: flex; align-items: center; justify-content: space-between; }
.relay-id { font-family: ui-monospace, monospace; font-size: 11.5px; color: #6e6e78; font-weight: 600; }
.relay-status { padding: 4px 10px; border-radius: 999px; background: #eff6ff; color: #1d4ed8; font-size: 11.5px; font-weight: 600; }
.relay-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.3; }
.relay-props { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; padding: 12px; border-radius: 14px; background: #f5f5f7; border: 1px solid rgba(15, 23, 42, 0.06); }
.relay-k { font-size: 10.5px; font-weight: 600; color: #6e6e78; margin-bottom: 6px; }
.relay-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 9px; border: 1px solid rgba(15, 23, 42, 0.14); background: #fff; color: #111114; font-size: 12px; font-weight: 600; cursor: pointer; transition: background-color var(--rl-dur) ease, border-color var(--rl-dur) ease, transform 140ms var(--rl-ease); }
.relay-pill.is-urgent { background: rgba(234, 88, 12, 0.12); border-color: rgba(234, 88, 12, 0.42); color: #ea580c; }
.relay-checks { font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; margin-bottom: 6px; }
.relay-track { height: 6px; border-radius: 99px; background: #e5e7eb; overflow: hidden; }
.relay-fill { height: 100%; border-radius: 99px; transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease; }
.relay-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.relay-reacts { display: flex; gap: 6px; }
.relay-chip { display: inline-flex; align-items: center; gap: 5px; padding: 6px 10px; border-radius: 999px; border: 1px solid rgba(15, 23, 42, 0.08); background: #f5f5f7; color: #111114; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; transition: transform var(--rl-dur) var(--rl-ease), background-color 160ms ease; }
.relay-chip[aria-pressed="true"] { background: rgba(234, 88, 12, 0.12); border-color: rgba(234, 88, 12, 0.4); color: #ea580c; }
.relay-ship { padding: 7px 14px; border-radius: 10px; border: 0; background: #111114; color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; transition: background-color 200ms ease, transform 120ms ease; }
.relay-ship.is-shipped { background: #059669; }`;

      const js = `(function () {
  const root = document.getElementById("relay-triage-demo");
  if (!root) return;
  let urgent = ${isUrgent}, shipped = false;
  const prio = root.querySelector("[data-prio]");
  const ship = root.querySelector("[data-ship]");
  const status = root.querySelector("[data-status]");
  const checks = root.querySelector("[data-checks]");
  const bar = root.querySelector("[data-bar]");
  prio.addEventListener("click", () => {
    urgent = !urgent;
    prio.classList.toggle("is-urgent", urgent);
    prio.setAttribute("aria-pressed", String(urgent));
    prio.textContent = urgent ? "▲ Urgent" : "● Medium";
  });
  ship.addEventListener("click", () => {
    shipped = !shipped;
    ship.classList.toggle("is-shipped", shipped);
    ship.setAttribute("aria-pressed", String(shipped));
    ship.textContent = shipped ? "✓ Shipped" : "Ship PR";
    status.textContent = shipped ? "● Shipped" : "● In Review";
    status.style.background = shipped ? "#ecfdf5" : "#eff6ff";
    status.style.color = shipped ? "#047857" : "#1d4ed8";
    checks.textContent = shipped ? "12 / 12 passed" : "11 / 12 passed";
    bar.style.width = shipped ? "100%" : "78%";
    bar.style.background = shipped ? "#10b981" : "#2257f2";
  });
  root.querySelectorAll("[data-react]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("aria-pressed") !== "true";
      btn.setAttribute("aria-pressed", String(next));
      const cnt = btn.querySelector("[data-cnt]");
      cnt.textContent = String(Number(cnt.textContent) + (next ? 1 : -1));
    });
  });
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw uiw-relay" data-root>
          <div class="uiw-head">
            <span class="ml-t-code" style="color:var(--ml-color-text-muted)">ENG-418</span>
            <span class="ml-p-badge ml-p-badge--accent" data-status aria-live="polite"><span class="ml-p-badge-dot" aria-hidden="true"></span><span data-status-txt>In Review</span></span>
          </div>
          <div class="ml-t-title">Fluid shared-element morph for card dock</div>
          <div class="uiw-relay-props">
            <div>
              <div class="uiw-relay-k">PRIORITY</div>
              <button type="button" class="ml-p-btn ml-p-btn--sm uiw-relay-pill" data-prio aria-pressed="false">● Medium</button>
            </div>
            <div class="ml-p-progress" data-prog>
              <div class="uiw-relay-k">QA CHECKS</div>
              <div class="ml-t-caption ml-t-tabular" style="color:var(--ml-color-text);font-weight:600;margin-bottom:2px;" data-checks>11 / 12 passed</div>
              <div class="ml-p-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="78" data-prog-bar><div class="ml-p-progress-fill" data-bar style="width:78%"></div></div>
            </div>
          </div>
          <div class="uiw-relay-foot">
            <div class="uiw-relay-reacts">
              <button type="button" class="ml-p-btn ml-p-btn--sm uiw-react-chip ml-t-tabular" data-react="0" aria-pressed="false">🔥 <span data-cnt>12</span></button>
              <button type="button" class="ml-p-btn ml-p-btn--sm uiw-react-chip ml-t-tabular" data-react="1" aria-pressed="false">✨ <span data-cnt>6</span></button>
              <button type="button" class="ml-p-btn ml-p-btn--sm uiw-react-chip ml-t-tabular" data-react="2" aria-pressed="false">👀 <span data-cnt>4</span></button>
            </div>
            <button type="button" class="ml-p-btn ml-p-btn--sm ml-p-btn--primary uiw-ship-btn" data-ship aria-pressed="false">Ship PR</button>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const prioBtn = container.querySelector("[data-prio]");
      const shipBtn = container.querySelector("[data-ship]");
      const statusEl = container.querySelector("[data-status]");
      const statusTxt = container.querySelector("[data-status-txt]");
      const checksEl = container.querySelector("[data-checks]");
      const progWrap = container.querySelector("[data-prog]");
      const progBar = container.querySelector("[data-prog-bar]");
      const barEl = container.querySelector("[data-bar]");
      const reactBtns = Array.from(container.querySelectorAll("[data-react]"));
      const baseCounts = [12, 6, 4];

      let urgent = ctx.params.initialPriority === "urgent";
      let shipped = false;

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.duration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      function stateSummary() {
        return `${shipped ? "Shipped (12/12)" : "In Review (11/12)"} · Priority ${urgent ? "Urgent" : "Medium"}`;
      }

      function sync() {
        prioBtn.classList.toggle("is-urgent", urgent);
        prioBtn.setAttribute("aria-pressed", String(urgent));
        prioBtn.textContent = urgent ? "▲ Urgent" : "● Medium";

        shipBtn.classList.toggle("is-shipped", shipped);
        shipBtn.setAttribute("aria-pressed", String(shipped));
        shipBtn.textContent = shipped ? "✓ Shipped" : "Ship PR";

        statusTxt.textContent = shipped ? "Shipped" : "In Review";
        statusEl.classList.toggle("ml-p-badge--success", shipped);
        statusEl.classList.toggle("ml-p-badge--accent", !shipped);

        checksEl.textContent = shipped ? "12 / 12 passed" : "11 / 12 passed";
        progWrap.classList.toggle("ml-p-progress--success", shipped);
        progBar.setAttribute("aria-valuenow", shipped ? "100" : "78");
        barEl.style.width = shipped ? "100%" : "78%";
        ctx.emitState(stateSummary());
      }

      prioBtn.addEventListener("click", () => { urgent = !urgent; sync(); });
      shipBtn.addEventListener("click", () => { shipped = !shipped; sync(); });
      reactBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const next = btn.getAttribute("aria-pressed") !== "true";
          btn.setAttribute("aria-pressed", String(next));
          const cnt = btn.querySelector("[data-cnt]");
          cnt.textContent = String(Number(cnt.textContent) + (next ? 1 : -1));
        });
      });

      applyStyleParams();
      sync();

      return {
        getStateSummary: stateSummary,
        setParam(key, val) {
          if (key === "initialPriority") urgent = val === "urgent";
          applyStyleParams();
          sync();
        },
        reset() {
          urgent = ctx.params.initialPriority === "urgent";
          shipped = false;
          reactBtns.forEach((b, i) => {
            b.setAttribute("aria-pressed", "false");
            b.querySelector("[data-cnt]").textContent = String(baseCounts[i]);
          });
          applyStyleParams();
          sync();
        }
      };
    }
  });
})();
