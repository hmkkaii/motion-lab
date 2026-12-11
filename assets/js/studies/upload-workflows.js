/* Motion Lab Studies — Phase 06B Upload Workflows (25. Drop Intent, 26. Progress Continuity, 27. Queue Reconciliation) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function readCssNumber(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    if (!raw) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function getDurationFactor(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  function isReducedMotion(el, ctx) {
    if (ctx && typeof ctx.isReducedMotion === "function" && ctx.isReducedMotion()) return true;
    if (el && el.closest && (el.closest(".ml-reduced-motion") || el.closest('[data-reduced-motion="true"]'))) return true;
    if (document.documentElement.getAttribute("data-reduced-motion") === "true") return true;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ==========================================================================
   * 25. Drop Intent (Surfaces)
   * ========================================================================== */
  reg.register({
    id: "drop-intent",
    title: "Drop Intent",
    category: "Surfaces",
    tagline: "Whole-canvas ref-counted dragDepth drop target activation with zero permanent dashed box and zero child dragleave flicker.",
    specLabel: "160ms · dragDepth guard",
    hint: "Drag real local files over the vault or use Simulate Drag, Child Hover, and Drop to verify flicker-free ref-counted activation.",
    triggers: "File Drag / Simulate / Child Hover / Drop",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Activate Duration", type: "range", min: 100, max: 360, step: 20, unit: "ms", value: 160 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Tracks nested dragenter and dragleave events with an integer dragDepth counter so crossing child asset tiles never drops the full-canvas drop frame. Activates with opacity and subtle 0.992 to 1.0 settle instead of reserving a permanent dashed dropbox.",
    useWhen: [
      "Asset libraries, cloud drives, and workspaces where the whole surface accepts dropped files",
      "Dense card grids where naive dragleave handlers flicker when dragging across child elements"
    ],
    avoidWhen: [
      "Single narrow form inputs that only accept one explicit file button click",
      "In-canvas drag-and-drop reordering of existing items without external file import"
    ],
    scenarios: [
      "Dragging a folder of PNGs from Finder over a Studio Vault grid without layout jump",
      "Sweeping a dragged file across multiple nested asset tiles while dragDepth cycles between 1 and 2 with zero flicker",
      "Dropping or escaping the window so dragDepth resets cleanly to 0 with no stuck overlay"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 160, 100, 360);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="di-demo" id="di-demo">
  <div class="di-canvas" data-canvas>
    <div class="di-head"><strong>Studio Vault</strong><span data-depth>depth: 0</span></div>
    <div class="di-grid">
      <div class="di-tile">hero-v2.png</div>
      <div class="di-tile">spec.pdf</div>
      <div class="di-tile">deck.fig</div>
    </div>
    <div class="di-overlay" aria-hidden="true"><span class="di-pill">Drop files into Vault</span></div>
  </div>
  <div class="di-actions">
    <button type="button" data-toggle>Simulate Drag</button>
    <button type="button" data-child>Child Hover</button>
    <button type="button" data-drop>Drop</button>
  </div>
</div>`;
      const css = `.di-demo { --s-dur: ${dur}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.di-canvas { position: relative; border-radius: 12px; border: 1px solid #e2e5ec; background: #fff; padding: 12px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
.di-head { display: flex; justify-content: space-between; font-size: 12px; }
.di-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.di-tile { padding: 14px 8px; border-radius: 8px; background: #f5f6f9; border: 1px solid #e5e8ef; font-size: 11px; text-align: center; }
.di-overlay { position: absolute; inset: 8px; border-radius: 8px; border: 2px solid #2257f2; background: rgba(34, 87, 242, 0.10); display: grid; place-items: center; opacity: 0; transform: scale(0.992); pointer-events: none; transition: opacity var(--s-dur) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.di-canvas.is-active .di-overlay { opacity: 1; transform: scale(1); }
.di-pill { padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,0.92); border: 1px solid rgba(34,87,242,0.28); font-size: 12px; font-weight: 600; }
.di-actions { display: flex; gap: 6px; }
.di-actions button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d5dae3; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .di-overlay { transform: none; transition-duration: 0.01ms; } }`;
      const js = `const root = document.getElementById("di-demo");
const canvas = root.querySelector("[data-canvas]");
const depthEl = root.querySelector("[data-depth]");
let dragDepth = 0;
function sync() {
  canvas.classList.toggle("is-active", dragDepth > 0);
  depthEl.textContent = "depth: " + dragDepth;
}
canvas.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth += 1; sync(); });
canvas.addEventListener("dragover", (e) => { e.preventDefault(); });
canvas.addEventListener("dragleave", () => { dragDepth = Math.max(0, dragDepth - 1); sync(); });
canvas.addEventListener("drop", (e) => { e.preventDefault(); dragDepth = 0; sync(); });
root.querySelector("[data-toggle]").addEventListener("click", () => { dragDepth = dragDepth > 0 ? 0 : 1; sync(); });
root.querySelector("[data-child]").addEventListener("click", () => {
  if (dragDepth === 0) dragDepth = 1;
  dragDepth += 1; sync();
  setTimeout(() => { dragDepth = Math.max(1, dragDepth - 1); sync(); }, 180);
});
root.querySelector("[data-drop]").addEventListener("click", () => { dragDepth = 0; sync(); });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-di-shell";
      shell.innerHTML = `
        <div class="st-di-canvas" data-canvas>
          <div class="st-di-head">
            <span class="st-di-title">Studio Vault · Brand Launch</span>
            <span class="st-di-depth" data-depth>depth: 0</span>
          </div>
          <div class="st-di-grid">
            <div class="st-di-tile" data-tile="0">
              <div class="st-di-thumb">PNG</div>
              <div class="st-di-name">hero-v2.png</div>
              <div class="st-di-size">4.2 MB</div>
            </div>
            <div class="st-di-tile" data-tile="1">
              <div class="st-di-thumb">PDF</div>
              <div class="st-di-name">spec-kit.pdf</div>
              <div class="st-di-size">1.8 MB</div>
            </div>
            <div class="st-di-tile" data-tile="2">
              <div class="st-di-thumb">FIG</div>
              <div class="st-di-name">deck-v4.fig</div>
              <div class="st-di-size">9.6 MB</div>
            </div>
          </div>
          <div class="st-di-overlay" aria-hidden="true">
            <span class="st-di-pill"><span class="st-di-pill-dot"></span><span data-pill-text>Drop files anywhere in Vault</span></span>
          </div>
        </div>
        <div class="st-di-bar">
          <div class="st-di-actions">
            <button type="button" class="st-di-btn" data-act="toggle" aria-pressed="false">Simulate Drag</button>
            <button type="button" class="st-di-btn" data-act="child">Child Hover</button>
            <button type="button" class="st-di-btn" data-act="drop">Drop</button>
          </div>
          <span class="st-di-meta" data-status>Idle · 0 flickers</span>
        </div>
      `;
      container.appendChild(shell);

      const canvas = shell.querySelector("[data-canvas]");
      const depthEl = shell.querySelector("[data-depth]");
      const statusEl = shell.querySelector("[data-status]");
      const toggleBtn = shell.querySelector('[data-act="toggle"]');
      const tiles = Array.from(shell.querySelectorAll("[data-tile]"));

      let dragDepth = 0;
      let childPasses = 0;
      let runTimers = [];
      let droppedTimer = null;

      function clearRunTimers() {
        runTimers.forEach((id) => ctx.clearTimeout(id));
        runTimers = [];
        tiles.forEach((t) => t.classList.remove("is-child-hover"));
      }

      function sync(statusMsg) {
        const active = dragDepth > 0;
        canvas.classList.toggle("is-drop-active", active);
        depthEl.textContent = `depth: ${dragDepth}`;
        toggleBtn.classList.toggle("is-active", active);
        toggleBtn.setAttribute("aria-pressed", String(active));
        toggleBtn.textContent = active ? "Leave Canvas" : "Simulate Drag";
        if (statusMsg) statusEl.textContent = statusMsg;
      }

      function commitDrop(fileCount) {
        clearRunTimers();
        dragDepth = 0;
        const count = fileCount || 2;
        sync(`Accepted ${count} files`);
        canvas.classList.add("is-dropped");
        if (droppedTimer) ctx.clearTimeout(droppedTimer);
        droppedTimer = ctx.setTimeout(() => {
          canvas.classList.remove("is-dropped");
          if (dragDepth === 0) statusEl.textContent = `Idle · ${childPasses} passes, 0 flickers`;
        }, Math.round(900 * getDurationFactor(shell)));
        ctx.emit(`Drop Intent · dropped ${count} files (dragDepth → 0)`);
      }

      function runChildStress() {
        clearRunTimers();
        if (dragDepth === 0) dragDepth = 1;
        sync("Active · testing child hover");
        const factor = getDurationFactor(shell);
        const stepMs = isReducedMotion(shell, ctx) ? 80 : Math.round(140 * factor);

        [0, 1, 2].forEach((tileIdx, step) => {
          const enterAt = step * stepMs * 2;
          const leaveAt = enterAt + stepMs;
          runTimers.push(ctx.setTimeout(() => {
            dragDepth += 1;
            tiles.forEach((t, i) => t.classList.toggle("is-child-hover", i === tileIdx));
            sync(`Child #${tileIdx + 1} enter (0 flickers)`);
          }, enterAt));
          runTimers.push(ctx.setTimeout(() => {
            dragDepth = Math.max(1, dragDepth - 1);
            childPasses += 1;
            tiles[tileIdx].classList.remove("is-child-hover");
            sync(`Child #${tileIdx + 1} leave · stays active`);
          }, leaveAt));
        });
        ctx.emit("Drop Intent · child-hover stress (depth 1 ↔ 2, 0 dragleave flicker)");
      }

      canvas.addEventListener("dragenter", (e) => {
        e.preventDefault();
        dragDepth += 1;
        sync("Real drag active");
        if (dragDepth === 1) ctx.emit("Drop Intent · native dragenter (depth 0 → 1)");
      });

      canvas.addEventListener("dragover", (e) => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      });

      canvas.addEventListener("dragleave", () => {
        dragDepth = Math.max(0, dragDepth - 1);
        sync(dragDepth > 0 ? "Child leave · overlay held" : `Idle · ${childPasses} passes, 0 flickers`);
        if (dragDepth === 0) ctx.emit("Drop Intent · native dragleave (depth → 0)");
      });

      canvas.addEventListener("drop", (e) => {
        e.preventDefault();
        const count = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files.length : 1;
        commitDrop(Math.max(1, count));
      });

      toggleBtn.addEventListener("click", () => {
        clearRunTimers();
        if (dragDepth > 0) {
          dragDepth = 0;
          sync(`Left canvas · 0 flickers`);
          ctx.emit("Drop Intent · simulated dragleave (depth → 0)");
        } else {
          dragDepth = 1;
          sync("Active · ready for drop");
          ctx.emit("Drop Intent · simulated dragenter (depth 0 → 1)");
        }
      });

      shell.querySelector('[data-act="child"]').addEventListener("click", runChildStress);
      shell.querySelector('[data-act="drop"]').addEventListener("click", () => {
        if (dragDepth === 0) {
          dragDepth = 1;
          sync("Quick drop");
        }
        commitDrop(2);
      });

      function triggerSequence() {
        clearRunTimers();
        const factor = getDurationFactor(shell);
        const rm = isReducedMotion(shell, ctx);
        dragDepth = 1;
        sync("Active · depth 1");
        ctx.emit("Drop Intent · replay sequence (enter → child pass → drop)");

        runTimers.push(ctx.setTimeout(() => {
          dragDepth = 2;
          tiles[1].classList.add("is-child-hover");
          sync("Child enter · depth 2 (steady)");
        }, rm ? 120 : Math.round(240 * factor)));

        runTimers.push(ctx.setTimeout(() => {
          dragDepth = 1;
          childPasses += 1;
          tiles[1].classList.remove("is-child-hover");
          sync("Child leave · depth 1 (0 flicker)");
        }, rm ? 240 : Math.round(480 * factor)));

        runTimers.push(ctx.setTimeout(() => {
          commitDrop(2);
        }, rm ? 380 : Math.round(780 * factor)));
      }

      ctx.onCleanup(() => {
        clearRunTimers();
        if (droppedTimer) ctx.clearTimeout(droppedTimer);
      });

      return {
        target: shell,
        trigger: triggerSequence,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 26. Progress Continuity (Feedback)
   * ========================================================================== */
  reg.register({
    id: "progress-continuity",
    title: "Progress Continuity",
    category: "Feedback",
    tagline: "Monotonic damped byte progress bridging seamlessly into unknown-duration server verification shimmer with isolated single-row retry.",
    specLabel: "140ms · zero fake %",
    hint: "Run the dual-file upload or trigger Fail Row 1 mid-transfer to see Row 2 finish unaffected while Row 1 resumes from its checkpoint.",
    triggers: "Run Flow / Fail Row 1 / Resume",
    defaultEasing: "cubic-bezier(0.42, 0, 0.58, 1)",
    controls: [
      { key: "--s-dur", label: "Bar Damping", type: "range", min: 80, max: 260, step: 20, unit: "ms", value: 140 },
      { key: "--s-shimmer", label: "Verify Shimmer", type: "range", min: 700, max: 1800, step: 100, unit: "ms", value: 1200 }
    ],
    notes: "Clamps progress monotonically via Math.max so jittery network chunks never regress visually. Once bytes hit 100 percent, drops numeric percentages completely and bridges into an indeterminate verification shimmer so unknown server processing time is never faked.",
    useWhen: [
      "Uploads that combine measurable byte transfer with unknown-duration server virus scan or thumbnail processing",
      "Multi-file queues where one failed item must isolate and resume without resetting concurrent sibling uploads"
    ],
    avoidWhen: [
      "Deterministic multi-step local wizards where every step count is known up front",
      "Sub-200ms instant local actions that do not benefit from a progress track"
    ],
    scenarios: [
      "Streaming uneven byte chunks from 0 to 100 percent then bridging smoothly into Verifying without stalling at 99 percent",
      "Simulating a network reset on Row 1 at 62 percent while sibling Row 2 completes cleanly to Ready",
      "Resuming Row 1 from its preserved 62 percent byte checkpoint under normal or Reduced Motion"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 140, 80, 260);
      const shimmer = clamp(parseFloat(p["--s-shimmer"]) || 1200, 700, 1800);
      const html = `<div class="pc-demo" id="pc-demo">
  <div class="pc-row" data-row="a" data-phase="idle">
    <div class="pc-head"><span>poster-4k.png</span><span data-stat>0%</span></div>
    <div class="pc-track"><div class="pc-fill" data-fill></div><div class="pc-shimmer"></div></div>
  </div>
  <div class="pc-actions">
    <button type="button" data-run>Run Flow</button>
    <button type="button" data-fail>Fail / Resume</button>
  </div>
</div>`;
      const css = `.pc-demo { --s-dur: ${dur}ms; --s-shimmer: ${shimmer}ms; max-width: 420px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
.pc-row { padding: 10px 12px; border-radius: 10px; border: 1px solid #e2e5ec; background: #fff; display: flex; flex-direction: column; gap: 6px; }
.pc-head { display: flex; justify-content: space-between; font-size: 12px; font-variant-numeric: tabular-nums; }
.pc-track { position: relative; height: 6px; border-radius: 999px; background: #eceef3; overflow: hidden; }
.pc-fill { position: absolute; inset: 0; background: #2257f2; transform-origin: left center; transform: scaleX(0); transition: transform var(--s-dur) linear, opacity 150ms ease; }
.pc-row[data-phase="verifying"] .pc-fill { opacity: 0; }
.pc-row[data-phase="ready"] .pc-fill { background: #0a7c56; }
.pc-row[data-phase="failed"] .pc-fill { background: #c81e1e; }
.pc-shimmer { position: absolute; top: 0; bottom: 0; left: 0; width: 42%; background: linear-gradient(90deg, transparent, #a15307, transparent); opacity: 0; }
.pc-row[data-phase="verifying"] .pc-shimmer { opacity: 1; animation: pc-sweep var(--s-shimmer) ease-in-out infinite; }
@keyframes pc-sweep { from { transform: translateX(-105%); } to { transform: translateX(250%); } }
.pc-actions { display: flex; gap: 6px; }
.pc-actions button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d5dae3; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .pc-shimmer { animation: none !important; width: 100%; background: rgba(161,83,7,0.22); } }`;
      const js = `const root = document.getElementById("pc-demo");
const row = root.querySelector('[data-row="a"]');
const fill = row.querySelector("[data-fill]");
const stat = row.querySelector("[data-stat]");
let pct = 0, timer = null, phase = "idle";
function render() {
  row.dataset.phase = phase;
  fill.style.transform = "scaleX(" + (pct / 100) + ")";
  stat.textContent = phase === "verifying" ? "Verifying · server" : phase === "ready" ? "Ready" : phase === "failed" ? "Failed at " + pct + "%" : pct + "%";
}
function tick() {
  if (phase !== "uploading") return;
  pct = Math.min(100, Math.max(pct, pct + 18));
  if (pct >= 100) {
    phase = "verifying"; render();
    timer = setTimeout(() => { phase = "ready"; render(); }, 1100);
    return;
  }
  render();
  timer = setTimeout(tick, 180);
}
root.querySelector("[data-run]").addEventListener("click", () => { clearTimeout(timer); pct = 0; phase = "uploading"; render(); timer = setTimeout(tick, 160); });
root.querySelector("[data-fail]").addEventListener("click", () => {
  clearTimeout(timer);
  if (phase === "failed") { phase = "uploading"; render(); timer = setTimeout(tick, 160); }
  else { pct = pct > 15 && pct < 95 ? pct : 62; phase = "failed"; render(); }
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-pc-shell";
      shell.innerHTML = `
        <div class="st-pc-queue">
          <div class="st-pc-row" data-row="a" data-phase="ready">
            <div class="st-pc-row-head">
              <div class="st-pc-file"><span class="st-pc-dot"></span><span class="st-pc-filename">poster-4k.png</span></div>
              <span class="st-pc-stat" data-stat="a">Ready · 18.4 MB</span>
            </div>
            <div class="st-pc-track"><div class="st-pc-fill" data-fill="a" style="transform:scaleX(1)"></div><div class="st-pc-shimmer"></div></div>
          </div>
          <div class="st-pc-row" data-row="b" data-phase="ready">
            <div class="st-pc-row-head">
              <div class="st-pc-file"><span class="st-pc-dot"></span><span class="st-pc-filename">brand-guide.pdf</span></div>
              <span class="st-pc-stat" data-stat="b">Ready · 6.2 MB</span>
            </div>
            <div class="st-pc-track"><div class="st-pc-fill" data-fill="b" style="transform:scaleX(1)"></div><div class="st-pc-shimmer"></div></div>
          </div>
        </div>
        <div class="st-pc-bar">
          <div class="st-pc-actions">
            <button type="button" class="st-pc-btn is-primary" data-act="run">Run Flow</button>
            <button type="button" class="st-pc-btn" data-act="fail">Fail Row 1</button>
          </div>
          <span class="st-pc-meta" data-meta>0 fake % · isolated retry</span>
        </div>
      `;
      container.appendChild(shell);

      const failBtn = shell.querySelector('[data-act="fail"]');
      const metaEl = shell.querySelector("[data-meta]");

      const rows = {
        a: {
          el: shell.querySelector('[data-row="a"]'),
          fill: shell.querySelector('[data-fill="a"]'),
          stat: shell.querySelector('[data-stat="a"]'),
          size: "18.4 MB",
          pct: 100,
          phase: "ready",
          timer: null,
          chunks: [14, 29, 46, 62, 79, 93, 100]
        },
        b: {
          el: shell.querySelector('[data-row="b"]'),
          fill: shell.querySelector('[data-fill="b"]'),
          stat: shell.querySelector('[data-stat="b"]'),
          size: "6.2 MB",
          pct: 100,
          phase: "ready",
          timer: null,
          chunks: [22, 48, 74, 100]
        }
      };

      function clearRowTimer(key) {
        if (rows[key].timer) {
          ctx.clearTimeout(rows[key].timer);
          rows[key].timer = null;
        }
      }

      function renderRow(key) {
        const r = rows[key];
        r.el.dataset.phase = r.phase;
        r.fill.style.transform = `scaleX(${clamp(r.pct / 100, 0, 1)})`;
        if (r.phase === "queued") {
          r.stat.textContent = "Queued";
        } else if (r.phase === "uploading") {
          r.stat.textContent = `${Math.round(r.pct)}%`;
        } else if (r.phase === "verifying") {
          r.stat.textContent = "Verifying · server";
        } else if (r.phase === "ready") {
          r.stat.textContent = `Ready · ${r.size}`;
        } else if (r.phase === "failed") {
          r.stat.textContent = `Paused @ ${Math.round(r.pct)}% · Net reset`;
        }
      }

      function syncControls() {
        const aFailed = rows.a.phase === "failed";
        failBtn.textContent = aFailed ? "Resume Row 1" : "Fail Row 1";
        failBtn.classList.toggle("is-danger", aFailed);
        if (aFailed) {
          metaEl.textContent = `Row 1 @ ${Math.round(rows.a.pct)}% · Row 2 unaffected`;
        } else if (rows.a.phase === "verifying" || rows.b.phase === "verifying") {
          metaEl.textContent = "Verifying · no fake %";
        } else if (rows.a.phase === "uploading" || rows.b.phase === "uploading") {
          metaEl.textContent = "Monotonic damped bytes";
        } else {
          metaEl.textContent = "All verified · Ready";
        }
      }

      function advanceRow(key, stepDelayBase, verifyMsBase) {
        const r = rows[key];
        clearRowTimer(key);
        if (r.phase !== "uploading") return;

        const factor = getDurationFactor(shell);
        const rm = isReducedMotion(shell, ctx);
        const stepDelay = rm ? 90 : Math.round(stepDelayBase * factor);
        const verifyMs = rm ? 320 : Math.round(verifyMsBase * factor);

        const nextTarget = r.chunks.find((c) => c > r.pct);
        if (nextTarget === undefined || r.pct >= 100) {
          r.pct = 100;
          r.phase = "verifying";
          renderRow(key);
          syncControls();
          if (key === "a") ctx.emit("Progress Continuity · Row 1 reached 100% → Verifying (zero fake %)");
          r.timer = ctx.setTimeout(() => {
            if (r.phase !== "verifying") return;
            r.phase = "ready";
            renderRow(key);
            syncControls();
            if (key === "a") ctx.emit("Progress Continuity · Row 1 verified → Ready");
          }, verifyMs);
          return;
        }

        // Monotonic clamp ensures progress never moves backward
        r.pct = Math.max(r.pct, nextTarget);
        renderRow(key);
        syncControls();

        r.timer = ctx.setTimeout(() => {
          advanceRow(key, stepDelayBase, verifyMsBase);
        }, stepDelay);
      }

      function startDualFlow() {
        clearRowTimer("a");
        clearRowTimer("b");
        rows.a.pct = 0;
        rows.a.phase = "uploading";
        rows.b.pct = 0;
        rows.b.phase = "uploading";
        renderRow("a");
        renderRow("b");
        syncControls();
        ctx.emit("Progress Continuity · dual-file monotonic upload started");

        const factor = getDurationFactor(shell);
        rows.a.timer = ctx.setTimeout(() => advanceRow("a", 190, 1250), Math.round(120 * factor));
        rows.b.timer = ctx.setTimeout(() => advanceRow("b", 220, 950), Math.round(160 * factor));
      }

      function toggleFailOrResumeRowA() {
        if (rows.a.phase === "failed") {
          rows.a.phase = "uploading";
          renderRow("a");
          syncControls();
          ctx.emit(`Progress Continuity · resumed Row 1 from ${Math.round(rows.a.pct)}% (Row 2 untouched)`);
          advanceRow("a", 180, 1150);
          return;
        }

        // If both rows already finished, start Row 2 concurrently so isolation is visible!
        if (rows.a.phase === "ready" && rows.b.phase === "ready") {
          rows.b.pct = 24;
          rows.b.phase = "uploading";
          renderRow("b");
          advanceRow("b", 210, 950);
        }

        clearRowTimer("a");
        if (rows.a.pct < 15 || rows.a.pct >= 100) rows.a.pct = 62;
        rows.a.phase = "failed";
        renderRow("a");
        syncControls();
        ctx.emit(`Progress Continuity · Row 1 isolated fail @ ${Math.round(rows.a.pct)}% (Row 2 continues)`);
      }

      shell.querySelector('[data-act="run"]').addEventListener("click", startDualFlow);
      failBtn.addEventListener("click", toggleFailOrResumeRowA);

      ctx.onCleanup(() => {
        clearRowTimer("a");
        clearRowTimer("b");
      });

      return {
        target: shell,
        trigger: startDualFlow,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 27. Queue Reconciliation (Layout Motion)
   * ========================================================================== */
  const QR_PALETTE = [
    "#d8d4ca", "#9ca996", "#3b4048", "#c8a993", "#7d8fa4", "#b59d7a"
  ];

  reg.register({
    id: "queue-reconciliation",
    title: "Queue Reconciliation",
    category: "Layout Motion",
    tagline: "Cross-zone upload queue to 2D destination asset grid reconciliation with FLIP insert, zero-shift v1 to v2 replace, safe failure, and bidirectional Locate.",
    specLabel: "260ms · 2D FLIP + in-place",
    hint: "Use Insert New for 2D grid FLIP reflow, Replace v1→v2 for zero-shift version update, Fail Safe to preserve v1, or Locate to spotlight the tile.",
    triggers: "Insert New / Replace / Fail Safe / Locate",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "FLIP Duration", type: "range", min: 160, max: 460, step: 20, unit: "ms", value: 260 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Distinct from single-row composer chip reflow by reconciling a detached queue dock with a 2D destination asset grid. Supports both 2D FLIP sibling displacement on new inserts and zero-shift in-place versioning on filename collisions, preserving the prior version intact when a replacement fails.",
    useWhen: [
      "Workspaces where a floating or docked upload queue commits assets into a live 2D library grid",
      "Versioned asset workflows distinguishing new-file insertion from in-place v1 to v2 replacement"
    ],
    avoidWhen: [
      "Inline single-row message composer attachment chips (use attachment-reflow instead)",
      "Upload forms that navigate away to a separate page before displaying results"
    ],
    scenarios: [
      "Committing a newly uploaded render to grid slot 0 so 2D neighbors glide across columns and rows without forcing scroll",
      "Replacing lamp-hero.png v1 with v2 in place with zero sibling layout movement",
      "Preserving live v1 untouched when a v2 replacement fails, and clicking Locate to pulse the matching tile"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 260, 160, 460);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="qr-demo" id="qr-demo">
  <div class="qr-grid" data-grid></div>
  <div class="qr-dock" data-dock>
    <span data-dock-text>Queue synced</span>
    <button type="button" data-locate>Locate</button>
  </div>
  <div class="qr-actions">
    <button type="button" data-insert>Insert New</button>
    <button type="button" data-replace>Replace v1→v2</button>
  </div>
</div>`;
      const css = `.qr-demo { --s-dur: ${dur}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.qr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.qr-tile { padding: 8px; border-radius: 8px; border: 1px solid #e2e5ec; background: #f7f8fb; font-size: 11px; display: flex; justify-content: space-between; align-items: center; }
.qr-tile.is-arrived { border-color: #2257f2; background: rgba(34,87,242,0.10); }
.qr-tile.is-replaced { border-color: #0a7c56; background: rgba(10,124,86,0.11); }
.qr-dock { padding: 7px 10px; border-radius: 8px; border: 1px solid #e2e5ec; background: #fff; display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
.qr-actions { display: flex; gap: 6px; }
.qr-actions button, .qr-dock button { padding: 5px 9px; border-radius: 7px; border: 1px solid #d5dae3; background: #fff; font-size: 11.5px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .qr-tile { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("qr-demo");
const grid = root.querySelector("[data-grid]");
const dockText = root.querySelector("[data-dock-text]");
let items = [
  { id: "hero", name: "lamp-hero.png", ver: 1 },
  { id: "clay", name: "carafe.png", ver: 1 },
  { id: "tray", name: "tray.png", ver: 1 },
  { id: "spec", name: "spec.pdf", ver: 1 }
];
let seq = 4, activeId = "hero";
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function render(flip, mode) {
  const first = new Map();
  if (flip && !rm()) grid.querySelectorAll("[data-id]").forEach((el) => first.set(el.dataset.id, el.getBoundingClientRect()));
  grid.innerHTML = items.map((it) => '<div class="qr-tile" data-id="' + it.id + '"><span>' + it.name + '</span><strong>v' + it.ver + '</strong></div>').join("");
  if (flip && !rm()) {
    grid.querySelectorAll("[data-id]").forEach((el) => {
      const f = first.get(el.dataset.id);
      if (!f) return;
      const l = el.getBoundingClientRect();
      const dx = f.left - l.left, dy = f.top - l.top;
      if (dx || dy) {
        el.style.transition = "none";
        el.style.transform = "translate3d(" + dx + "px," + dy + "px,0)";
        el.offsetWidth;
        el.style.transition = "transform ${dur}ms ${ease}";
        el.style.transform = "";
      }
    });
  }
  const hit = grid.querySelector('[data-id="' + activeId + '"]');
  if (hit && mode) hit.classList.add(mode);
}
root.querySelector("[data-insert]").addEventListener("click", () => {
  seq += 1; activeId = "new-" + seq;
  items.unshift({ id: activeId, name: "render-0" + seq + ".png", ver: 1 });
  items = items.slice(0, 6);
  dockText.textContent = "Inserted render-0" + seq + ".png";
  render(true, "is-arrived");
});
root.querySelector("[data-replace]").addEventListener("click", () => {
  const hero = items.find((i) => i.id === "hero");
  if (!hero) return;
  hero.ver += 1; activeId = "hero";
  dockText.textContent = "Replaced lamp-hero.png → v" + hero.ver + " (0 shift)";
  render(false, "is-replaced");
});
root.querySelector("[data-locate]").addEventListener("click", () => render(false, "is-arrived"));
render(false, "");`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-qr-shell";
      shell.innerHTML = `
        <div class="st-qr-board">
          <div class="st-qr-grid" data-grid></div>
          <div class="st-qr-dock" data-dock>
            <div class="st-qr-dock-info">
              <span class="st-qr-dock-badge" data-dock-badge>Synced</span>
              <span class="st-qr-dock-label" data-dock-label>lamp-hero.png · v1 in grid</span>
            </div>
            <button type="button" class="st-qr-locate" data-act="locate">Locate</button>
          </div>
        </div>
        <div class="st-qr-bar">
          <div class="st-qr-actions">
            <button type="button" class="st-qr-btn is-primary" data-act="insert">Insert New</button>
            <button type="button" class="st-qr-btn" data-act="replace">Replace v1→v2</button>
            <button type="button" class="st-qr-btn" data-act="fail">Fail Safe</button>
          </div>
          <span class="st-qr-meta" data-meta>Ready</span>
        </div>
      `;
      container.appendChild(shell);

      const gridEl = shell.querySelector("[data-grid]");
      const dockEl = shell.querySelector("[data-dock]");
      const dockBadge = shell.querySelector("[data-dock-badge]");
      const dockLabel = shell.querySelector("[data-dock-label]");
      const metaEl = shell.querySelector("[data-meta]");

      let items = [
        { id: "hero", name: "lamp-hero.png", ver: 1, tone: QR_PALETTE[0] },
        { id: "carafe", name: "carafe-clay.png", ver: 1, tone: QR_PALETTE[3] },
        { id: "tray", name: "tray-bronze.png", ver: 1, tone: QR_PALETTE[5] },
        { id: "sage", name: "lamp-sage.png", ver: 1, tone: QR_PALETTE[1] },
        { id: "spec", name: "spec-kit.pdf", ver: 1, tone: QR_PALETTE[4] }
      ];
      let insertSeq = 3;
      let linkedId = "hero";
      let cycleStep = 0;
      let settleTimer = null;

      function clearHighlightTimer() {
        if (settleTimer) {
          ctx.clearTimeout(settleTimer);
          settleTimer = null;
        }
      }

      function buildTileHtml(item, badgeText) {
        return `
          <button type="button" class="st-qr-tile" data-tile-id="${item.id}">
            <div class="st-qr-tile-top">
              <span class="st-qr-swatch" style="background:${item.tone}"></span>
              <span class="st-qr-ver">${badgeText || ("v" + item.ver)}</span>
            </div>
            <span class="st-qr-tile-name">${item.name}</span>
          </button>
        `;
      }

      function renderGrid(opts) {
        const options = opts || {};
        const rm = isReducedMotion(shell, ctx);
        const factor = getDurationFactor(shell);
        const durMs = Math.round(clamp(readCssNumber(shell, "--s-dur", 260), 160, 460) * factor);
        const ease = (shell.style.getPropertyValue("--s-ease") || getComputedStyle(shell).getPropertyValue("--s-ease") || "cubic-bezier(0.22, 1, 0.36, 1)").trim();

        const firstRects = new Map();
        if (options.flip && !rm) {
          gridEl.querySelectorAll("[data-tile-id]").forEach((el) => {
            firstRects.set(el.dataset.tileId, el.getBoundingClientRect());
          });
        }

        gridEl.innerHTML = items.map((item) => {
          const badge = item.id === options.newId ? "New" : `v${item.ver}`;
          return buildTileHtml(item, badge);
        }).join("");

        gridEl.querySelectorAll("[data-tile-id]").forEach((tile) => {
          const id = tile.dataset.tileId;
          tile.addEventListener("click", () => {
            const found = items.find((i) => i.id === id);
            if (!found) return;
            linkedId = id;
            dockEl.classList.remove("is-error");
            dockEl.classList.add("is-linked");
            dockBadge.textContent = `v${found.ver}`;
            dockLabel.textContent = `${found.name} · linked to queue`;
            metaEl.textContent = `Selected ${found.name}`;
            pulseTile(id, "is-spotlight");
            ctx.emit(`Queue Reconciliation · grid tile "${found.name}" synced back to queue dock`);
          });

          if (options.flip && !rm) {
            const first = firstRects.get(id);
            if (first) {
              const last = tile.getBoundingClientRect();
              const dx = first.left - last.left;
              const dy = first.top - last.top;
              if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
                tile.style.transition = "none";
                tile.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
                void tile.offsetWidth;
                tile.style.transition = `transform ${durMs}ms ${ease}`;
                tile.style.transform = "";
              }
            } else if (id === options.newId) {
              tile.style.transition = "none";
              tile.style.opacity = "0";
              tile.style.transform = "scale(0.94)";
              void tile.offsetWidth;
              tile.style.transition = `transform ${durMs}ms ${ease}, opacity ${durMs}ms ${ease}`;
              tile.style.opacity = "1";
              tile.style.transform = "";
            }
          }
        });

        if (options.highlightId && options.highlightClass) {
          pulseTile(options.highlightId, options.highlightClass);
        }
      }

      function pulseTile(id, className) {
        clearHighlightTimer();
        gridEl.querySelectorAll("[data-tile-id]").forEach((t) => {
          t.classList.remove("is-arrived", "is-replaced", "is-preserved", "is-spotlight");
        });
        const target = gridEl.querySelector(`[data-tile-id="${id}"]`);
        if (!target) return;
        void target.offsetWidth;
        target.classList.add(className);
        const factor = getDurationFactor(shell);
        settleTimer = ctx.setTimeout(() => {
          target.classList.remove("is-spotlight");
          dockEl.classList.remove("is-linked");
        }, Math.round(1150 * factor));
      }

      function insertNew() {
        insertSeq += 1;
        const id = `render-${insertSeq}`;
        const name = `render-0${insertSeq}.png`;
        const tone = QR_PALETTE[insertSeq % QR_PALETTE.length];
        items.unshift({ id, name, ver: 1, tone });
        if (items.length > 6) {
          // Keep hero tile in grid so Replace v1->v2 always remains testable
          const heroIdx = items.findIndex((i) => i.id === "hero");
          if (heroIdx === 6) items.splice(5, 1);
          else items.pop();
        }
        linkedId = id;
        dockEl.classList.remove("is-error", "is-linked");
        dockBadge.textContent = "New";
        dockLabel.textContent = `${name} → slot #1`;
        metaEl.textContent = "2D FLIP · 0 scroll jump";
        renderGrid({ flip: true, newId: id, highlightId: id, highlightClass: "is-arrived" });
        ctx.emit(`Queue Reconciliation · Insert New "${name}" (2D grid FLIP reflow)`);
      }

      function replaceInPlace() {
        const hero = items.find((i) => i.id === "hero") || items[0];
        if (!hero) return;
        const prev = hero.ver;
        hero.ver += 1;
        linkedId = hero.id;
        dockEl.classList.remove("is-error", "is-linked");
        dockBadge.textContent = `v${prev}→v${hero.ver}`;
        dockLabel.textContent = `${hero.name} · replaced in place`;
        metaEl.textContent = `v${hero.ver} · 0 grid shift`;
        renderGrid({ flip: false, highlightId: hero.id, highlightClass: "is-replaced" });
        ctx.emit(`Queue Reconciliation · Replace "${hero.name}" v${prev} → v${hero.ver} (zero grid shift)`);
      }

      function failSafeReplace() {
        const hero = items.find((i) => i.id === "hero") || items[0];
        if (!hero) return;
        linkedId = hero.id;
        dockEl.classList.remove("is-linked");
        dockEl.classList.add("is-error");
        dockBadge.textContent = "Failed";
        dockLabel.textContent = `${hero.name} · v${hero.ver} preserved`;
        metaEl.textContent = `Safe fail · v${hero.ver} intact`;
        pulseTile(hero.id, "is-preserved");
        ctx.emit(`Queue Reconciliation · replace aborted safely (live v${hero.ver} preserved intact)`);
      }

      function locateLinked() {
        const found = items.find((i) => i.id === linkedId) || items[0];
        if (!found) return;
        linkedId = found.id;
        dockEl.classList.remove("is-error");
        dockEl.classList.add("is-linked");
        dockBadge.textContent = "Locate";
        dockLabel.textContent = `${found.name} · spotlight active`;
        metaEl.textContent = `Located ${found.name}`;
        pulseTile(found.id, "is-spotlight");
        ctx.emit(`Queue Reconciliation · Locate spotlight on "${found.name}"`);
      }

      shell.querySelector('[data-act="insert"]').addEventListener("click", insertNew);
      shell.querySelector('[data-act="replace"]').addEventListener("click", replaceInPlace);
      shell.querySelector('[data-act="fail"]').addEventListener("click", failSafeReplace);
      shell.querySelector('[data-act="locate"]').addEventListener("click", locateLinked);

      renderGrid({ flip: false });
      ctx.onCleanup(clearHighlightTimer);

      return {
        target: shell,
        trigger() {
          cycleStep = (cycleStep + 1) % 3;
          if (cycleStep === 1) insertNew();
          else if (cycleStep === 2) replaceInPlace();
          else locateLinked();
        },
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });
})();
