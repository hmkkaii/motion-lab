/*
 * Motion Lab Studies — Phase 07B Resource Workflows (#31–#34)
 * Deduplicated strictly against Studies 1–30 and Atlas Gallery FLIP:
 *   31. selection-mode-transition (Layout Motion)
 *   32. selection-range-feedback (Micro Interaction)
 *   33. partial-batch-reconciliation (Feedback)
 *   34. viewport-restoration (Scroll Motion)
 * (Filter Result Reflow cancelled -> overlaps #14/#27; Shared Media Expansion cancelled -> overlaps Atlas Gallery FLIP.)
 */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function readMs(el, prop, fallback) {
    const raw = getComputedStyle(el).getPropertyValue(prop).trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n : fallback;
  }

  /* ==========================================================================
   * 31. Selection Mode Transition (Layout Motion)
   * ========================================================================== */
  reg.register({
    id: "selection-mode-transition",
    title: "Selection Mode Transition",
    category: "Layout Motion",
    tagline: "Grid-wide browse-to-select affordance reveal and floating bar dock paired with 420ms stationary touch long-press vs >8px scroll displacement disambiguation.",
    specLabel: "220ms · 420ms hold / 8px cancel",
    hint: "Toggle Select Mode, or test Long-Press vs Drag-Scroll to see touch intent disambiguation.",
    triggers: "Toggle Select · Stationary 420ms Hold · >8px Scroll Cancel",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Mode Transition", type: "range", min: 120, max: 360, step: 20, unit: "ms", value: 220 },
      { key: "--s-hold", label: "Long-Press Hold", type: "range", min: 280, max: 600, step: 20, unit: "ms", value: 420 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Coordinates three simultaneous cues without shifting grid layout: checkboxes reveal at 1:1 scale, card tap semantics switch from inspect to select, and the floating action bar docks in from below. On touch screens, a 420ms stationary hold enters select mode while >8px vertical movement cancels silently so scrolling never misfires.",
    useWhen: [
      "Media grids and resource catalogs transitioning between browse/preview mode and batch curation mode across desktop and touch screens"
    ],
    avoidWhen: [
      "Always-selectable data tables where permanent left checkboxes already exist in every row"
    ],
    scenarios: [
      "Entering select mode from a top bar button or desktop hover checkbox",
      "Holding a card for 420ms on mobile to activate selection without triggering click navigation",
      "Swiping >8px mid-hold to cancel selection intent and resume normal scrolling"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 220, 120, 360);
      const hold = clamp(parseFloat(p["--s-hold"]) || 420, 280, 600);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="smt" id="smt">
  <div class="smt-grid">
    <div class="smt-card" data-id="1"><span class="smt-chk"></span>#001</div>
    <div class="smt-card" data-id="2"><span class="smt-chk"></span>#002</div>
    <div class="smt-card" data-id="3"><span class="smt-chk"></span>#003</div>
  </div>
  <div class="smt-bar" id="smt-bar">Batch mode active</div>
</div>`;
      const css = `.smt { --s-dur: ${dur}ms; --s-ease: ${ease}; position: relative; max-width: 360px; padding-bottom: 44px; overflow: hidden; font-family: system-ui, sans-serif; }
.smt-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.smt-card { position: relative; height: 64px; border: 1px solid #d7dce5; border-radius: 8px; display: grid; place-items: center; cursor: pointer; user-select: none; }
.smt-card.is-sel { border-color: #2257f2; box-shadow: 0 0 0 1.5px #2257f2; }
.smt-chk { position: absolute; top: 6px; left: 6px; width: 16px; height: 16px; border-radius: 4px; border: 1.5px solid #9aa3b2; opacity: 0; transform: scale(.85); transition: opacity var(--s-dur) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.smt.is-select .smt-chk { opacity: 1; transform: scale(1); }
.smt-card.is-sel .smt-chk { background: #2257f2; border-color: #2257f2; }
.smt-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 34px; border-radius: 8px; background: #14171f; color: #fff; display: flex; align-items: center; padding: 0 12px; font-size: 12px; transform: translateY(42px); opacity: 0; transition: transform var(--s-dur) var(--s-ease), opacity var(--s-dur) var(--s-ease); }
.smt.is-select .smt-bar { transform: translateY(0); opacity: 1; }
@media (prefers-reduced-motion: reduce) { .smt-card, .smt-chk, .smt-bar { transition: none !important; transition-delay: 0ms !important; } }`;
      const js = `const HOLD_MS = ${hold};
const root = document.getElementById("smt");
root.querySelectorAll(".smt-card").forEach((card) => {
  let t = null, sx = 0, sy = 0;
  card.addEventListener("pointerdown", (e) => {
    sx = e.clientX; sy = e.clientY;
    t = setTimeout(() => { root.classList.add("is-select"); card.classList.add("is-sel"); }, HOLD_MS);
  });
  card.addEventListener("pointermove", (e) => { if (t && Math.hypot(e.clientX - sx, e.clientY - sy) > 8) { clearTimeout(t); t = null; } });
  card.addEventListener("pointerup", () => { clearTimeout(t); t = null; });
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-smt-shell";
      shell.innerHTML = `
        <div class="st-smt-stage" data-stage>
          <div class="st-smt-grid">
            <div class="st-smt-card" data-c="0"><span class="st-smt-chk"></span><span class="st-smt-label">#001</span></div>
            <div class="st-smt-card" data-c="1"><span class="st-smt-chk"></span><span class="st-smt-label">#002</span></div>
            <div class="st-smt-card" data-c="2"><span class="st-smt-chk"></span><span class="st-smt-label">#003</span></div>
          </div>
          <div class="st-smt-dock"><span data-dock-txt>Select mode · 1 selected</span><span>Esc</span></div>
        </div>
        <div class="st-p7-bar">
          <div class="st-p7-actions">
            <button type="button" class="st-p7-btn is-primary" data-act="toggle">Toggle Mode</button>
            <button type="button" class="st-p7-btn" data-act="hold">420ms Hold</button>
            <button type="button" class="st-p7-btn" data-act="scroll">Scroll Cancel</button>
          </div>
          <span class="st-p7-meta" data-meta>mode: browse</span>
        </div>
      `;
      container.appendChild(shell);

      const stage = shell.querySelector("[data-stage]");
      const cards = Array.from(shell.querySelectorAll("[data-c]"));
      const dockTxt = shell.querySelector("[data-dock-txt]");
      const meta = shell.querySelector("[data-meta]");
      let active = false;
      const sel = new Set();
      let holdTimer = null;

      function sync(msg) {
        stage.classList.toggle("is-select", active);
        cards.forEach((c, i) => c.classList.toggle("is-selected", sel.has(i)));
        dockTxt.textContent = `Select mode · ${sel.size} selected`;
        meta.textContent = msg || (active ? `mode: select (${sel.size})` : "mode: browse");
      }

      function toggleMode() {
        clearTimeout(holdTimer);
        active = !active;
        if (!active) sel.clear();
        else if (sel.size === 0) sel.add(0);
        sync();
        ctx.emit(`Selection Mode Transition · ${active ? "entered select mode" : "returned to browse"}`);
      }

      function simulateHold() {
        clearTimeout(holdTimer);
        active = false;
        sel.clear();
        sync("holding…");
        cards[1].classList.add("is-pressing");
        const baseHold = clamp(readMs(shell, "--s-hold", 420), 280, 600);
        const ms = ctx.isReducedMotion() ? 60 : ctx.scaledMs(baseHold);
        holdTimer = setTimeout(() => {
          cards[1].classList.remove("is-pressing");
          active = true;
          sel.add(1);
          sync(`${baseHold}ms hold -> select`);
          ctx.emit("Selection Mode Transition · stationary hold entered select mode");
        }, ms);
      }

      function simulateScrollCancel() {
        clearTimeout(holdTimer);
        active = false;
        sel.clear();
        cards[1].classList.add("is-pressing");
        sync("touch down -> dy 14px");
        const cancelMs = ctx.isReducedMotion() ? 60 : ctx.scaledMs(180);
        holdTimer = setTimeout(() => {
          cards[1].classList.remove("is-pressing");
          sync("cancelled (>8px scroll)");
          ctx.emit("Selection Mode Transition · movement >8px cancelled long-press");
        }, cancelMs);
      }

      let pointerHoldTimer = null;
      cards.forEach((card, i) => {
        let startX = 0;
        let startY = 0;
        let longPressed = false;
        let movedCancel = false;

        function clearCardPress() {
          if (pointerHoldTimer) {
            clearTimeout(pointerHoldTimer);
            pointerHoldTimer = null;
          }
          card.classList.remove("is-pressing");
        }

        card.addEventListener("pointerdown", (e) => {
          if (e.button !== undefined && e.button !== 0) return;
          clearCardPress();
          startX = e.clientX;
          startY = e.clientY;
          longPressed = false;
          movedCancel = false;
          card.classList.add("is-pressing");
          const baseHold = clamp(readMs(shell, "--s-hold", 420), 280, 600);
          const holdMs = ctx.isReducedMotion() ? 60 : ctx.scaledMs(baseHold);
          pointerHoldTimer = setTimeout(() => {
            pointerHoldTimer = null;
            longPressed = true;
            card.classList.remove("is-pressing");
            active = true;
            sel.add(i);
            sync(`${baseHold}ms pointer hold -> select`);
            ctx.emit(`Selection Mode Transition · real pointer long-press selected #00${i + 1}`);
          }, holdMs);
        });

        card.addEventListener("pointermove", (e) => {
          if (!pointerHoldTimer) return;
          if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) {
            clearCardPress();
            movedCancel = true;
            sync("cancelled (>8px move)");
            ctx.emit("Selection Mode Transition · pointer move >8px cancelled long-press");
          }
        });

        card.addEventListener("pointerup", clearCardPress);
        card.addEventListener("pointercancel", clearCardPress);
        card.addEventListener("pointerleave", clearCardPress);

        card.addEventListener("click", () => {
          if (longPressed || movedCancel) {
            longPressed = false;
            movedCancel = false;
            return;
          }
          if (!active) active = true;
          if (sel.has(i)) sel.delete(i);
          else sel.add(i);
          sync();
        });
      });

      shell.querySelector('[data-act="toggle"]').addEventListener("click", toggleMode);
      shell.querySelector('[data-act="hold"]').addEventListener("click", simulateHold);
      shell.querySelector('[data-act="scroll"]').addEventListener("click", simulateScrollCancel);
      ctx.onCleanup(() => {
        clearTimeout(holdTimer);
        if (pointerHoldTimer) clearTimeout(pointerHoldTimer);
      });

      return {
        target: shell,
        trigger: simulateHold,
        applyVar(name, val) { shell.style.setProperty(name, val); }
      };
    }
  });

  /* ==========================================================================
   * 32. Selection Range Feedback (Micro Interaction)
   * ========================================================================== */
  reg.register({
    id: "selection-range-feedback",
    title: "Selection Range Feedback",
    category: "Micro Interaction",
    tagline: "Contiguous Shift-click range selection along visible filtered order with a capped directional wave stagger (max 140ms) so large sweeps stay responsive.",
    specLabel: "18ms/item · capped 140ms",
    hint: "Click Sweep Forward or Reverse (or Shift-click any item) to inspect directional range wave timing.",
    triggers: "Shift-Click · Forward Sweep · Reverse Sweep",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-step", label: "Per-Item Step", type: "range", min: 8, max: 36, step: 2, unit: "ms", value: 18 },
      { key: "--s-cap", label: "Total Wave Cap", type: "range", min: 80, max: 240, step: 20, unit: "ms", value: 140 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Computes the contiguous slice [min(anchor, target)..max(anchor, target)] strictly over visible filtered items so hidden out-of-filter entries are never accidentally swept. Staggers feedback along the user's sweep direction while capping total stagger at 140ms so selecting 24 or 50 items never drags.",
    useWhen: [
      "Desktop asset grids, email/file lists, and batch management tools supporting Shift range selection"
    ],
    avoidWhen: [
      "Single-select radio lists or pure numeric counters (use 3D Drum Counter for standalone counts)"
    ],
    scenarios: [
      "Clicking item #002 then Shift-clicking #007 to sweep forward",
      "Shift-clicking backwards from #007 to #002 with reversed wave order",
      "Capping total wave duration at 140ms regardless of selected slice length"
    ],
    getExportCode(params) {
      const p = params || {};
      const step = clamp(parseFloat(p["--s-step"]) || 18, 8, 36);
      const cap = clamp(parseFloat(p["--s-cap"]) || 140, 80, 240);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="srf" id="srf">
  <div class="srf-grid" id="srf-grid"></div>
  <div class="srf-meta" id="srf-meta">Shift-click any cell to sweep range</div>
</div>`;
      const css = `.srf { --s-step: ${step}ms; --s-cap: ${cap}ms; --s-ease: ${ease}; max-width: 360px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.srf-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
.srf-cell { height: 44px; border-radius: 8px; border: 1px solid #d7dce5; background: #f6f7fa; cursor: pointer; transition: transform 180ms var(--s-ease), border-color 140ms ease; }
.srf-cell.is-sel { border-color: #2257f2; box-shadow: 0 0 0 1.5px #2257f2; background: #fff; }
.srf-cell.is-wave { transform: translateY(-2px) scale(1.03); }
.srf-meta { font-size: 12px; color: #5b6373; }
@media (prefers-reduced-motion: reduce) { .srf-cell { transition: none !important; transition-delay: 0ms !important; } }`;
      const js = `const STEP = ${step}, CAP = ${cap};
const g = document.getElementById("srf-grid");
const sel = new Set([0]);
let anchor = 0;
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
g.innerHTML = Array.from({ length: 8 }, (_, i) => '<button type="button" class="srf-cell" data-i="' + i + '">#00' + (i + 1) + "</button>").join("");
const cells = [...g.querySelectorAll(".srf-cell")];
function paint() { cells.forEach((c, i) => c.classList.toggle("is-sel", sel.has(i))); }
cells.forEach((c, idx) => c.addEventListener("click", (e) => {
  if (e.shiftKey) {
    const lo = Math.min(anchor, idx), hi = Math.max(anchor, idx);
    const seq = []; for (let i = lo; i <= hi; i++) seq.push(i);
    if (idx < anchor) seq.reverse();
    const dt = rm() ? 0 : Math.min(STEP, Math.floor(CAP / Math.max(1, seq.length)));
    seq.forEach((k, pos) => setTimeout(() => { sel.add(k); paint(); if (!rm()) { cells[k].classList.add("is-wave"); setTimeout(() => cells[k].classList.remove("is-wave"), 200); } }, pos * dt));
  } else { sel.has(idx) ? sel.delete(idx) : sel.add(idx); paint(); }
  anchor = idx;
  document.getElementById("srf-meta").textContent = "Selected: " + sel.size + " items";
}));
paint();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-srf-shell";
      shell.innerHTML = `
        <div class="st-srf-grid" data-grid>
          ${Array.from({ length: 8 }, (_, i) => `<button type="button" class="st-srf-item" data-idx="${i}">#00${i + 1}</button>`).join("")}
        </div>
        <div class="st-p7-bar">
          <div class="st-p7-actions">
            <button type="button" class="st-p7-btn is-primary" data-act="fwd">Sweep 1→6</button>
            <button type="button" class="st-p7-btn" data-act="rev">Reverse 8→3</button>
          </div>
          <span class="st-p7-meta" data-meta>selected: 1 · anchor #001</span>
        </div>
      `;
      container.appendChild(shell);

      const items = Array.from(shell.querySelectorAll("[data-idx]"));
      const meta = shell.querySelector("[data-meta]");
      const sel = new Set([0]);
      let anchor = 0;
      const timers = [];

      function clearTimers() {
        while (timers.length) clearTimeout(timers.pop());
      }

      function paint(label) {
        items.forEach((el, i) => el.classList.toggle("is-selected", sel.has(i)));
        meta.textContent = label || `selected: ${sel.size} · anchor #00${anchor + 1}`;
      }

      function runSweep(fromIdx, toIdx) {
        clearTimers();
        sel.clear();
        anchor = fromIdx;
        const lo = Math.min(fromIdx, toIdx);
        const hi = Math.max(fromIdx, toIdx);
        const seq = [];
        for (let i = lo; i <= hi; i++) seq.push(i);
        if (toIdx < fromIdx) seq.reverse();

        const step = clamp(readMs(shell, "--s-step", 18), 8, 36);
        const cap = clamp(readMs(shell, "--s-cap", 140), 80, 240);
        const baseDt = Math.min(step, Math.floor(cap / Math.max(1, seq.length)));
        const dt = ctx.isReducedMotion() ? 0 : ctx.scaledMs(baseDt);
        const waveHoldMs = ctx.scaledMs(200);

        seq.forEach((idx, order) => {
          timers.push(
            setTimeout(() => {
              sel.add(idx);
              paint(`range #00${fromIdx + 1}→#00${toIdx + 1} (${sel.size})`);
              if (!ctx.isReducedMotion()) {
                items[idx].classList.add("is-wave");
                timers.push(setTimeout(() => items[idx].classList.remove("is-wave"), waveHoldMs));
              }
            }, order * dt)
          );
        });
        anchor = toIdx;
        ctx.emit(`Selection Range Feedback · swept ${seq.length} visible items (${dt * seq.length}ms)`);
      }

      items.forEach((btn, idx) => {
        btn.addEventListener("click", (e) => {
          if (e.shiftKey) {
            runSweep(anchor, idx);
          } else {
            if (sel.has(idx)) sel.delete(idx);
            else sel.add(idx);
            anchor = idx;
            paint();
          }
        });
      });

      shell.querySelector('[data-act="fwd"]').addEventListener("click", () => runSweep(0, 5));
      shell.querySelector('[data-act="rev"]').addEventListener("click", () => runSweep(7, 2));
      paint();
      ctx.onCleanup(clearTimers);

      return {
        target: shell,
        trigger: () => runSweep(0, 5),
        applyVar(name, val) { shell.style.setProperty(name, val); }
      };
    }
  });

  /* ==========================================================================
   * 33. Partial Batch Reconciliation (Feedback)
   * ========================================================================== */
  reg.register({
    id: "partial-batch-reconciliation",
    title: "Partial Batch Reconciliation",
    category: "Feedback",
    tagline: "Reconciles heterogeneous batch outcomes where removable items exit cleanly while protected items stay anchored with retained selection and host-verified countdown Undo.",
    specLabel: "240ms exit · atomic undo",
    hint: "Run Remove Selected (includes protected #001) to inspect partial outcome isolation and Undo rollback.",
    triggers: "Batch Remove · Isolate Failed · Atomic Undo",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Exit Duration", type: "range", min: 140, max: 420, step: 20, unit: "ms", value: 240 },
      { key: "--s-undo", label: "Undo Window", type: "range", min: 3000, max: 10000, step: 1000, unit: "ms", value: 6000 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Distinct from generic toast stacks or checkmarks: splits heterogeneous batch mutations into cleanly exiting succeeded items and anchored failed items that retain selection context so managers can inspect failures or execute an atomic host-verified rollback.",
    useWhen: [
      "Bulk delete, move, or archive operations where permissions or archive locks can cause partial failures"
    ],
    avoidWhen: [
      "Simple single-item save confirmations where Stacked Notification Banners or Composed Success Check suffice"
    ],
    scenarios: [
      "Removing 4 selected resources where 1 core item is archive-protected",
      "Keeping the failed item highlighted and selected while 3 removable items exit",
      "Clicking Undo within the countdown window to restore all 3 removed cards cleanly"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 240, 140, 420);
      const undo = clamp(parseFloat(p["--s-undo"]) || 6000, 3000, 10000);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="pbr" id="pbr">
  <div class="pbr-grid" id="pbr-grid"></div>
  <div class="pbr-bar" id="pbr-bar" hidden>
    <div class="pbr-row"><span>3 removed, 1 protected kept</span><button type="button" id="pbr-undo">Undo</button></div>
    <div class="pbr-prog" id="pbr-prog"></div>
  </div>
  <button type="button" id="pbr-run">Remove 4 Items (incl. protected #001)</button>
</div>`;
      const css = `.pbr { --s-dur: ${dur}ms; --s-undo: ${undo}ms; --s-ease: ${ease}; max-width: 380px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
.pbr-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.pbr-card { padding: 8px; border-radius: 8px; border: 1px solid #d7dce5; font-size: 12px; transition: opacity var(--s-dur) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.pbr-card.is-exit { opacity: 0; transform: scale(.9); }
.pbr-card.is-fail { border-color: #c2512d; box-shadow: 0 0 0 1.5px rgba(194,81,45,.55); }
.pbr-bar { border-radius: 8px; border: 1px solid #d7dce5; overflow: hidden; font-size: 12px; }
.pbr-row { padding: 8px 10px; display: flex; justify-content: space-between; align-items: center; }
.pbr-prog { height: 2px; background: #c2512d; transform-origin: left center; }
@media (prefers-reduced-motion: reduce) { .pbr-card { transition: none !important; transition-delay: 0ms !important; } }`;
      const js = `const EXIT_MS = ${dur}, UNDO_MS = ${undo};
const base = [{ id: "1", label: "#001", lock: true }, { id: "2", label: "#002", lock: false }, { id: "3", label: "#003", lock: false }, { id: "4", label: "#004", lock: false }];
const grid = document.getElementById("pbr-grid"), bar = document.getElementById("pbr-bar"), prog = document.getElementById("pbr-prog");
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let items = base.slice(), timer = null, anim = null;
function draw(failed) {
  grid.innerHTML = items.map((x) => '<div class="pbr-card ' + (failed && x.lock ? "is-fail" : "") + '" data-id="' + x.id + '">' + x.label + (failed && x.lock ? " · Protected" : "") + "</div>").join("");
}
document.getElementById("pbr-run").onclick = () => {
  clearTimeout(timer); if (anim) anim.cancel();
  items = base.slice(); draw(false);
  grid.querySelectorAll(".pbr-card").forEach((el) => { if (el.dataset.id !== "1") el.classList.add("is-exit"); });
  timer = setTimeout(() => {
    items = base.filter((x) => x.lock);
    draw(true);
    bar.hidden = false;
    if (!rm() && prog.animate) anim = prog.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: UNDO_MS, easing: "linear", fill: "forwards" });
  }, rm() ? 0 : EXIT_MS);
};
document.getElementById("pbr-undo").onclick = () => { clearTimeout(timer); if (anim) anim.cancel(); items = base.slice(); bar.hidden = true; draw(false); };
draw(false);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-pbr-shell";
      shell.innerHTML = `
        <div class="st-pbr-frame">
          <div class="st-pbr-grid" data-grid></div>
          <div class="st-pbr-banner" data-banner hidden>
            <div class="st-pbr-banner-row">
              <span data-msg>3 removed, 1 protected kept</span>
              <button type="button" class="st-p7-btn is-primary" data-undo>Undo</button>
            </div>
            <div class="st-pbr-progress" data-prog></div>
          </div>
        </div>
        <div class="st-p7-bar">
          <div class="st-p7-actions">
            <button type="button" class="st-p7-btn is-primary" data-act="run">Remove 4 Items</button>
            <button type="button" class="st-p7-btn" data-act="reset">Reset</button>
          </div>
          <span class="st-p7-meta" data-meta>4 items ready</span>
        </div>
      `;
      container.appendChild(shell);

      const grid = shell.querySelector("[data-grid]");
      const banner = shell.querySelector("[data-banner]");
      const prog = shell.querySelector("[data-prog]");
      const meta = shell.querySelector("[data-meta]");
      const SEED = [
        { id: "1", code: "#001", lock: true },
        { id: "2", code: "#002", lock: false },
        { id: "3", code: "#003", lock: false },
        { id: "4", code: "#004", lock: false }
      ];
      let list = SEED.slice();
      let failed = false;
      let timer = null;
      let anim = null;

      function render() {
        grid.innerHTML = list
          .map(
            (it) => `
          <div class="st-pbr-card ${failed && it.lock ? "is-failed" : ""}" data-id="${it.id}">
            <strong>${it.code}</strong>
            <span class="st-pbr-card-tag">${failed && it.lock ? "Protected" : it.lock ? "Core" : ""}</span>
          </div>`
          )
          .join("");
      }

      function resetAll() {
        clearTimeout(timer);
        if (anim) anim.cancel();
        list = SEED.slice();
        failed = false;
        banner.hidden = true;
        meta.textContent = "4 items ready";
        render();
      }

      function runPartial() {
        clearTimeout(timer);
        if (anim) anim.cancel();
        list = SEED.slice();
        failed = false;
        render();
        const baseDur = clamp(readMs(shell, "--s-dur", 240), 140, 420);
        const dur = ctx.scaledMs(baseDur);
        grid.querySelectorAll(".st-pbr-card").forEach((el) => {
          if (el.getAttribute("data-id") !== "1") el.classList.add("is-exiting");
        });
        timer = setTimeout(() => {
          list = SEED.filter((x) => x.lock);
          failed = true;
          render();
          banner.hidden = false;
          meta.textContent = "3 removed · 1 protected";
          const baseUndo = clamp(readMs(shell, "--s-undo", 6000), 3000, 10000);
          const undoMs = ctx.scaledMs(baseUndo);
          if (!ctx.isReducedMotion() && prog.animate && undoMs > 0) {
            anim = prog.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], {
              duration: undoMs,
              easing: "linear",
              fill: "forwards"
            });
          }
          ctx.emit("Partial Batch Reconciliation · 3 exited, 1 protected item kept with Undo");
        }, dur);
      }

      shell.querySelector("[data-undo]").addEventListener("click", () => {
        resetAll();
        meta.textContent = "undo restored 4 items";
        ctx.emit("Partial Batch Reconciliation · atomic Undo restored all 4 items");
      });
      shell.querySelector('[data-act="run"]').addEventListener("click", runPartial);
      shell.querySelector('[data-act="reset"]').addEventListener("click", resetAll);
      render();
      ctx.onCleanup(() => {
        clearTimeout(timer);
        if (anim) anim.cancel();
      });

      return {
        target: shell,
        trigger: runPartial,
        applyVar(name, val) { shell.style.setProperty(name, val); }
      };
    }
  });

  /* ==========================================================================
   * 34. Viewport Restoration (Scroll Motion)
   * ========================================================================== */
  reg.register({
    id: "viewport-restoration",
    title: "Viewport Restoration",
    category: "Scroll Motion",
    tagline: "Restores exact background scroll position on overlay close, or smoothly recenters and focuses a newly stepped item with a 1.1s arrival beacon.",
    specLabel: "scroll lock · target recenter",
    hint: "Open #002, step to #011 inside the inspector, and press Close to observe cross-item recenter and arrival focus ring.",
    triggers: "Open Item · Step Inside Overlay · Dismiss & Restore",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-beacon", label: "Arrival Beacon", type: "range", min: 600, max: 1600, step: 100, unit: "ms", value: 1100 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Mechanically distinct from #20 Reading Anchor Preservation (which disengages tail auto-scroll during streaming text growth). Viewport Restoration handles cross-layer overlay dismissal: freezing the background grid at exact scrollTop, checking whether the user stepped to a different item while inside the overlay, scrolling that new item into the comfortable safe zone if off-screen, returning keyboard focus without jump, and pulsing a calm arrival orientation ring.",
    useWhen: [
      "Scrollable 2D asset catalogs and galleries opening fullscreen inspectors with Prev/Next keyboard stepping"
    ],
    avoidWhen: [
      "Streaming chat feeds where the viewport stays inside a single growing scroll container (use Reading Anchor Preservation)"
    ],
    scenarios: [
      "Opening card #002 at scrollTop=0, closing immediately -> exact scrollTop=0 & focus on #002",
      "Opening #002, stepping to off-screen #011 via Next, closing -> smooth recenter onto #011 + focus beacon"
    ],
    getExportCode(params) {
      const p = params || {};
      const beacon = clamp(parseFloat(p["--s-beacon"]) || 1100, 600, 1600);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="vr" id="vr">
  <div class="vr-scroll" id="vr-scroll"></div>
  <div class="vr-ov" id="vr-ov" hidden><div class="vr-box"><strong id="vr-cur"></strong><div><button id="vr-next">Next →</button> <button id="vr-close">Close</button></div></div></div>
</div>`;
      const css = `.vr { --s-beacon: ${beacon}ms; --s-ease: ${ease}; position: relative; max-width: 360px; height: 150px; border: 1px solid #d7dce5; border-radius: 10px; overflow: hidden; font-family: system-ui, sans-serif; }
.vr-scroll { height: 100%; overflow-y: auto; padding: 10px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.vr-card { height: 50px; border-radius: 8px; border: 1px solid #d7dce5; background: #f6f7fa; cursor: pointer; }
.vr-card.is-hit { animation: vrHit var(--s-beacon) var(--s-ease); }
@keyframes vrHit { 0% { box-shadow: 0 0 0 0 rgba(34,87,242,.5); } 30% { box-shadow: 0 0 0 3px rgba(34,87,242,.55); } 100% { box-shadow: 0 0 0 0 rgba(34,87,242,0); } }
.vr-ov { position: absolute; inset: 0; background: rgba(15,18,26,.32); display: grid; place-items: center; }
.vr-ov[hidden] { display: none; }
.vr-box { background: #fff; padding: 12px 14px; border-radius: 10px; display: flex; flex-direction: column; gap: 8px; }
@media (prefers-reduced-motion: reduce) { .vr-card.is-hit { animation: none !important; box-shadow: 0 0 0 2px rgba(34,87,242,.55); } }`;
      const js = `const sc = document.getElementById("vr-scroll"), ov = document.getElementById("vr-ov"), curEl = document.getElementById("vr-cur");
const rm = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let openIdx = -1, openedIdx = -1, savedTop = 0;
sc.innerHTML = Array.from({ length: 12 }, (_, i) => '<button type="button" class="vr-card" data-i="' + i + '">#0' + String(i + 1).padStart(2, "0") + "</button>").join("");
const cards = [...sc.querySelectorAll(".vr-card")];
function openAt(i) { savedTop = sc.scrollTop; openedIdx = i; openIdx = i; curEl.textContent = "Inspecting #0" + String(i + 1).padStart(2, "0"); ov.hidden = false; }
cards.forEach((c, i) => c.onclick = () => openAt(i));
document.getElementById("vr-next").onclick = () => { openIdx = (openIdx + 1) % 12; curEl.textContent = "Inspecting #0" + String(openIdx + 1).padStart(2, "0"); };
document.getElementById("vr-close").onclick = () => {
  ov.hidden = true; sc.scrollTop = savedTop;
  const target = cards[openIdx];
  if (openIdx !== openedIdx) target.scrollIntoView({ behavior: rm() ? "auto" : "smooth", block: "center" });
  target.focus({ preventScroll: true });
  target.classList.remove("is-hit"); void target.offsetWidth; target.classList.add("is-hit");
};`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-vr-shell";
      shell.innerHTML = `
        <div class="st-vr-frame">
          <div class="st-vr-scroll" data-scroll>
            ${Array.from({ length: 12 }, (_, i) => `<button type="button" class="st-vr-card" data-i="${i}">#${String(i + 1).padStart(3, "0")}</button>`).join("")}
          </div>
          <div class="st-vr-overlay" data-ov hidden>
            <div class="st-vr-modal">
              <div class="st-vr-modal-top">
                <span data-ov-title>#002</span>
                <button type="button" class="st-p7-btn" data-close>Close</button>
              </div>
              <div class="st-p7-actions">
                <button type="button" class="st-p7-btn" data-step="-1">← Prev</button>
                <button type="button" class="st-p7-btn is-primary" data-step="1">Next →</button>
              </div>
            </div>
          </div>
        </div>
        <div class="st-p7-bar">
          <div class="st-p7-actions">
            <button type="button" class="st-p7-btn is-primary" data-act="step-demo">Open #002 → Step #011 → Close</button>
          </div>
          <span class="st-p7-meta" data-meta>scrollTop: 0</span>
        </div>
      `;
      container.appendChild(shell);

      const scrollEl = shell.querySelector("[data-scroll]");
      const ov = shell.querySelector("[data-ov]");
      const ovTitle = shell.querySelector("[data-ov-title]");
      const meta = shell.querySelector("[data-meta]");
      const cards = Array.from(shell.querySelectorAll("[data-i]"));
      let openedIdx = -1;
      let curIdx = -1;
      let savedTop = 0;
      const timers = [];

      function clearTimers() {
        while (timers.length) clearTimeout(timers.pop());
      }

      function openCard(i) {
        savedTop = scrollEl.scrollTop;
        openedIdx = i;
        curIdx = i;
        ovTitle.textContent = `Inspecting #${String(i + 1).padStart(3, "0")}`;
        ov.hidden = false;
        meta.textContent = `locked scrollTop: ${Math.round(savedTop)}`;
      }

      function closeCard() {
        if (curIdx < 0) return;
        const target = cards[curIdx];
        const stepped = curIdx !== openedIdx;
        ov.hidden = true;
        scrollEl.scrollTop = savedTop;
        if (stepped && target) {
          target.scrollIntoView({ behavior: ctx.isReducedMotion() ? "auto" : "smooth", block: "center" });
        }
        if (target) {
          target.focus({ preventScroll: true });
          target.classList.remove("is-arrival");
          void target.offsetWidth;
          target.classList.add("is-arrival");
          const baseDur = clamp(readMs(shell, "--s-beacon", 1100), 600, 1600);
          const dur = ctx.scaledMs(baseDur);
          timers.push(setTimeout(() => target.classList.remove("is-arrival"), dur + 60));
        }
        meta.textContent = stepped
          ? `recentered -> #${String(curIdx + 1).padStart(3, "0")}`
          : `exact scrollTop: ${Math.round(savedTop)}`;
        ctx.emit(`Viewport Restoration · ${stepped ? "recentered to stepped target" : "restored exact scrollTop"}`);
        curIdx = -1;
      }

      function runStepDemo() {
        clearTimers();
        scrollEl.scrollTop = 0;
        openCard(1);
        const stepDelay = ctx.isReducedMotion() ? 60 : ctx.scaledMs(360);
        const closeDelay = ctx.isReducedMotion() ? 140 : ctx.scaledMs(860);
        timers.push(
          setTimeout(() => {
            curIdx = 10;
            ovTitle.textContent = "Inspecting #011 (stepped)";
            meta.textContent = "stepped -> #011";
          }, stepDelay)
        );
        timers.push(setTimeout(closeCard, closeDelay));
      }

      cards.forEach((btn, i) => btn.addEventListener("click", () => openCard(i)));
      shell.querySelector("[data-close]").addEventListener("click", closeCard);
      shell.querySelectorAll("[data-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (curIdx < 0) return;
          curIdx = (curIdx + Number(btn.getAttribute("data-step")) + cards.length) % cards.length;
          ovTitle.textContent = `Inspecting #${String(curIdx + 1).padStart(3, "0")}`;
        });
      });
      shell.querySelector('[data-act="step-demo"]').addEventListener("click", runStepDemo);
      ctx.onCleanup(clearTimers);

      return {
        target: shell,
        trigger: runStepDemo,
        applyVar(name, val) { shell.style.setProperty(name, val); }
      };
    }
  });
})();
