/*
 * Motion Lab Studies — Phase 08A Review Workspace (#35–#37)
 *   35. diff-hunk-resolve (Surfaces)
 *   36. sidebar-rail-morph (Navigation)
 *   37. sticky-section-handoff (Scroll Motion)
 */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, lo, hi) {
    return Math.min(hi, Math.max(lo, val));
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
    if (el && el.closest && (el.closest(".ml-reduced-motion") || el.closest('[data-reduced-motion="true"]'))) {
      return true;
    }
    if (document.documentElement.getAttribute("data-reduced-motion") === "true") return true;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ==========================================================================
   * 35. Diff Hunk Resolve (Surfaces)
   * ========================================================================== */
  reg.register({
    id: "diff-hunk-resolve",
    title: "Diff Hunk Resolve",
    category: "Surfaces",
    tagline: "Height-bridged accept/reject resolution of an inline diff hunk that strips deleted lines and settles surrounding document flow without abrupt vertical jumps.",
    specLabel: "260ms · height-bridged settle",
    hint: "Click Accept, Reject, Undo, or Interrupt to inspect live mid-flight height bridging and downstream document continuity.",
    triggers: "Accept Hunk · Reject Hunk · Undo · Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Resolve Duration", type: "range", min: 140, max: 420, step: 20, unit: "ms", value: 260 },
      { key: "--s-fade", label: "Tint Settle", type: "range", min: 100, max: 280, step: 20, unit: "ms", value: 180 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Reads the live animated bounding height before mutating hunk rows, measures natural target height in the same frame, locks explicit start height, forces reflow, and transitions cleanly to target height before releasing the inline height lock. Supports rapid mid-flight Accept/Undo/Reject reversals from intermediate heights without jump, bounce, glow, or artificial delay.",
    useWhen: [
      "Inline AI code or prose diff review where accepting or rejecting a hunk collapses removed lines while keeping downstream reading context anchored",
      "Multi-hunk review threads requiring reversible Undo that smoothly re-expands the original diff in place"
    ],
    avoidWhen: [
      "Whole-file side-by-side diff swaps where the entire pane reloads rather than resolving an individual inline hunk",
      "Single-block status replacements without line-level diff removal or downstream flow anchoring"
    ],
    scenarios: [
      "Accepting an inline pricing diff hunk so the deleted line strips cleanly and surviving lines settle from success tint to plain text",
      "Rejecting a suggestion to restore the single original line while downstream code glides upward without layout jump",
      "Rapidly interrupting Accept with Undo and Reject mid-flight while bridging from live intermediate pixel heights"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 260, 140, 420);
      const fade = clamp(parseFloat(p["--s-fade"]) || 180, 100, 280);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="dhr" id="dhr">
  <div class="dhr-doc">
    <div class="dhr-hunk" id="dhr-hunk" data-state="pending">
      <div class="dhr-head">
        <span>calcPricing.ts · L14-16</span>
        <span class="dhr-badge" id="dhr-badge">pending</span>
      </div>
      <div class="dhr-body" id="dhr-body"><div class="dhr-rows" id="dhr-rows"></div></div>
    </div>
    <div class="dhr-down">return { chargeCents, monthlyCents };</div>
  </div>
  <div class="dhr-actions">
    <button type="button" data-state="accepted">Accept</button>
    <button type="button" data-state="rejected">Reject</button>
    <button type="button" data-state="pending">Undo</button>
  </div>
</div>`;
      const css = `.dhr { --s-dur: ${dur}ms; --s-fade: ${fade}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.dhr-doc { border: 1px solid #d9dde6; border-radius: 12px; background: #fff; padding: 10px 12px; display: flex; flex-direction: column; gap: 8px; }
.dhr-hunk { padding-left: 10px; border-left: 2px solid #2257f2; transition: border-color var(--s-fade) var(--s-ease); }
.dhr-hunk[data-state="accepted"] { border-left-color: #0a7c56; }
.dhr-hunk[data-state="rejected"] { border-left-color: #9ba3b2; }
.dhr-head { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: #525866; margin-bottom: 5px; font-family: ui-monospace, monospace; }
.dhr-badge { padding: 2px 7px; border-radius: 999px; background: rgba(34,87,242,.1); color: #2257f2; font-weight: 600; transition: background-color var(--s-fade) var(--s-ease), color var(--s-fade) var(--s-ease); }
.dhr-hunk[data-state="accepted"] .dhr-badge { background: rgba(10,124,86,.12); color: #0a7c56; }
.dhr-hunk[data-state="rejected"] .dhr-badge { background: #eff1f5; color: #667085; }
.dhr-body { overflow: hidden; transition: height var(--s-dur) var(--s-ease); }
.dhr-rows { display: flex; flex-direction: column; gap: 3px; }
.dhr-line { font-family: ui-monospace, monospace; font-size: 11px; padding: 3px 8px; border-radius: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: background-color var(--s-fade) var(--s-ease), color var(--s-fade) var(--s-ease); }
.dhr-line.is-del { background: rgba(200,30,30,.1); color: #c81e1e; text-decoration: line-through; }
.dhr-line.is-add, .dhr-line.is-settling { background: rgba(10,124,86,.11); color: #0a7c56; }
.dhr-down { padding-top: 7px; border-top: 1px solid #e6e9f0; font-family: ui-monospace, monospace; font-size: 11px; color: #525866; }
.dhr-actions { display: flex; gap: 6px; }
.dhr-actions button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .dhr-hunk, .dhr-badge, .dhr-body, .dhr-line { transition-duration: 0.01ms !important; } }`;
      const js = `const root = document.getElementById("dhr");
const hunk = document.getElementById("dhr-hunk");
const badge = document.getElementById("dhr-badge");
const body = document.getElementById("dhr-body");
const rows = document.getElementById("dhr-rows");
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let timer = null, rafId = 0, onEnd = null;
function markup(state, settling) {
  if (state === "accepted") {
    const cls = settling ? "dhr-line is-settling" : "dhr-line";
    return '<div class="' + cls + '">const annualCents = Math.round(cents * 12 * 80 / 100);</div>'
      + '<div class="' + cls + '">const chargeCents = isAnnual ? annualCents : cents;</div>';
  }
  if (state === "rejected") {
    return '<div class="dhr-line">const total = cents * 12 * 0.8;</div>';
  }
  return '<div class="dhr-line is-del">- const total = cents * 12 * 0.8;</div>'
    + '<div class="dhr-line is-add">+ const annualCents = Math.round(cents * 12 * 80 / 100);</div>'
    + '<div class="dhr-line is-add">+ const chargeCents = isAnnual ? annualCents : cents;</div>';
}
function clearLock() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (onEnd) { body.removeEventListener("transitionend", onEnd); onEnd = null; }
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
}
function setState(next) {
  clearLock();
  const rm = reduceMotion();
  const startH = body.getBoundingClientRect().height;
  hunk.setAttribute("data-state", next);
  badge.textContent = next;
  rows.innerHTML = markup(next, !rm && next === "accepted");
  if (!rm && next === "accepted") {
    rafId = requestAnimationFrame(() => {
      rows.querySelectorAll(".is-settling").forEach((el) => el.classList.remove("is-settling"));
    });
  }
  if (rm || startH <= 0) { body.style.height = ""; return; }
  body.style.transition = "none";
  body.style.height = "auto";
  const endH = body.getBoundingClientRect().height;
  body.style.height = startH + "px";
  void body.offsetHeight;
  body.style.transition = "";
  body.style.height = endH + "px";
  const release = () => { clearLock(); body.style.height = ""; };
  onEnd = (e) => { if (e.target === body && e.propertyName === "height") release(); };
  body.addEventListener("transitionend", onEnd);
  timer = setTimeout(release, ${dur} + 60);
}
root.querySelectorAll("[data-state]").forEach((btn) => {
  if (btn.tagName === "BUTTON") btn.addEventListener("click", () => setState(btn.getAttribute("data-state")));
});
rows.innerHTML = markup("pending", false);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-dhr-shell";
      shell.innerHTML = `
        <div class="st-dhr-doc">
          <div class="st-dhr-hunk" data-hunk data-state="pending">
            <div class="st-dhr-head">
              <span class="st-dhr-file">calcPricing.ts · L14–16</span>
              <span class="st-dhr-badge" data-badge>pending</span>
            </div>
            <div class="st-dhr-body" data-body>
              <div class="st-dhr-rows" data-rows></div>
            </div>
          </div>
          <div class="st-dhr-downstream">
            <span class="st-dhr-down-code">return { chargeCents, monthlyCents };</span>
            <span class="st-dhr-down-tag">downstream</span>
          </div>
        </div>
        <div class="st-dhr-bar">
          <div class="st-dhr-actions">
            <button type="button" class="st-dhr-btn is-primary" data-act="accepted">Accept</button>
            <button type="button" class="st-dhr-btn" data-act="rejected">Reject</button>
            <button type="button" class="st-dhr-btn" data-act="pending">Undo</button>
            <button type="button" class="st-dhr-btn" data-act="interrupt">Interrupt</button>
          </div>
          <span class="st-dhr-meta" data-meta>pending</span>
        </div>
      `;
      container.appendChild(shell);

      const hunk = shell.querySelector("[data-hunk]");
      const badge = shell.querySelector("[data-badge]");
      const body = shell.querySelector("[data-body]");
      const rows = shell.querySelector("[data-rows]");
      const meta = shell.querySelector("[data-meta]");
      const btnAccept = shell.querySelector('[data-act="accepted"]');
      const btnReject = shell.querySelector('[data-act="rejected"]');
      const btnUndo = shell.querySelector('[data-act="pending"]');
      const btnInterrupt = shell.querySelector('[data-act="interrupt"]');

      let state = "pending";
      let isAnimating = false;
      let heightTimer = null;
      let settleRaf = 0;
      let activeTransitionEnd = null;
      const seqTimers = [];

      function clearSequence() {
        while (seqTimers.length) ctx.clearTimeout(seqTimers.pop());
      }

      function clearSettleRaf() {
        if (settleRaf) {
          cancelAnimationFrame(settleRaf);
          settleRaf = 0;
        }
      }

      function clearHeightLock() {
        if (heightTimer) {
          ctx.clearTimeout(heightTimer);
          heightTimer = null;
        }
        if (activeTransitionEnd) {
          body.removeEventListener("transitionend", activeTransitionEnd);
          activeTransitionEnd = null;
        }
      }

      function finishHeightLock() {
        clearHeightLock();
        body.style.height = "";
        isAnimating = false;
      }

      function buildRowsMarkup(nextState, startSettling) {
        if (nextState === "accepted") {
          const cls = startSettling ? "st-dhr-line is-settling" : "st-dhr-line is-plain";
          return (
            `<div class="${cls}">const annualCents = Math.round(cents * 12 * 80 / 100);</div>` +
            `<div class="${cls}">const chargeCents = isAnnual ? annualCents : cents;</div>`
          );
        }
        if (nextState === "rejected") {
          return `<div class="st-dhr-line is-plain">const total = cents * 12 * 0.8;</div>`;
        }
        return (
          `<div class="st-dhr-line is-del">− const total = cents * 12 * 0.8;</div>` +
          `<div class="st-dhr-line is-add">+ const annualCents = Math.round(cents * 12 * 80 / 100);</div>` +
          `<div class="st-dhr-line is-add">+ const chargeCents = isAnnual ? annualCents : cents;</div>`
        );
      }

      function syncChrome() {
        hunk.setAttribute("data-state", state);
        badge.textContent = state;
        btnAccept.classList.toggle("is-primary", state === "pending");
        btnAccept.setAttribute("aria-pressed", String(state === "accepted"));
        btnReject.setAttribute("aria-pressed", String(state === "rejected"));
        btnUndo.setAttribute("aria-pressed", String(state === "pending"));
      }

      function transitionTo(nextState, opts) {
        const options = opts || {};
        if (!options.keepSequence) clearSequence();
        if (nextState === state && !isAnimating && !options.force) return;

        clearHeightLock();
        clearSettleRaf();

        const rm = isReducedMotion(shell, ctx);
        const liveH = body.getBoundingClientRect().height;
        const wasAnimating = isAnimating;

        state = nextState;
        const shouldSettleTint = !rm && nextState === "accepted";
        rows.innerHTML = buildRowsMarkup(nextState, shouldSettleTint);
        syncChrome();

        if (shouldSettleTint) {
          settleRaf = requestAnimationFrame(() => {
            settleRaf = 0;
            rows.querySelectorAll(".is-settling").forEach((line) => {
              line.classList.remove("is-settling");
              line.classList.add("is-plain");
            });
          });
        }

        if (rm || liveH <= 0) {
          body.style.transition = "";
          body.style.height = "";
          isAnimating = false;
          const endRounded = Math.round(body.getBoundingClientRect().height);
          meta.textContent = `${state} · ${endRounded}px`;
          if (!options.silent) {
            ctx.emit(`Diff Hunk Resolve · ${state} (instant, ${endRounded}px)`);
          }
          return;
        }

        body.style.transition = "none";
        body.style.height = "auto";
        const targetH = body.getBoundingClientRect().height;

        body.style.height = `${liveH}px`;
        void body.offsetHeight;

        body.style.transition = "";
        isAnimating = true;
        body.style.height = `${targetH}px`;

        const durMs = Math.round(
          clamp(readCssNumber(shell, "--s-dur", 260), 140, 420) * getDurationFactor(shell)
        );
        activeTransitionEnd = (e) => {
          if (e.target !== body || e.propertyName !== "height") return;
          finishHeightLock();
        };
        body.addEventListener("transitionend", activeTransitionEnd);
        heightTimer = ctx.setTimeout(finishHeightLock, durMs + 60);

        const fromPx = Math.round(liveH);
        const toPx = Math.round(targetH);
        meta.textContent = wasAnimating
          ? `interrupt ${fromPx}→${toPx}px`
          : `${state} · ${fromPx}→${toPx}px`;
        if (!options.silent) {
          ctx.emit(
            `Diff Hunk Resolve · ${state}${wasAnimating ? " (mid-flight interrupt)" : ""} ${fromPx}px → ${toPx}px`
          );
        }
      }

      function runRapidInterrupt() {
        clearSequence();
        const rm = isReducedMotion(shell, ctx);
        const dur = clamp(readCssNumber(shell, "--s-dur", 260), 140, 420) * getDurationFactor(shell);
        const stepMs = rm ? 90 : Math.max(70, Math.round(dur * 0.42));

        if (state !== "pending") {
          transitionTo("pending", { keepSequence: true, silent: true });
        }
        seqTimers.push(
          ctx.setTimeout(() => transitionTo("accepted", { keepSequence: true }), rm ? 20 : 30)
        );
        seqTimers.push(
          ctx.setTimeout(() => transitionTo("pending", { keepSequence: true }), stepMs + 30)
        );
        seqTimers.push(
          ctx.setTimeout(() => transitionTo("rejected", { keepSequence: true }), stepMs * 2 + 30)
        );
      }

      function trigger() {
        const next = state === "pending" ? "accepted" : state === "accepted" ? "rejected" : "pending";
        transitionTo(next);
      }

      function reset() {
        clearSequence();
        clearHeightLock();
        clearSettleRaf();
        body.style.transition = "";
        body.style.height = "";
        isAnimating = false;
        state = "pending";
        rows.innerHTML = buildRowsMarkup("pending", false);
        syncChrome();
        meta.textContent = `pending · ${Math.round(body.getBoundingClientRect().height) || 72}px`;
      }

      function destroy() {
        clearSequence();
        clearHeightLock();
        clearSettleRaf();
      }

      btnAccept.addEventListener("click", () => transitionTo("accepted"));
      btnReject.addEventListener("click", () => transitionTo("rejected"));
      btnUndo.addEventListener("click", () => transitionTo("pending"));
      btnInterrupt.addEventListener("click", runRapidInterrupt);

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
   * 36. Sidebar Rail Morph (Navigation)
   * ========================================================================== */
  reg.register({
    id: "sidebar-rail-morph",
    title: "Sidebar Rail Morph",
    category: "Navigation",
    tagline: "Pinned-icon-axis collapse from a full navigation sidebar into a 52px icon rail with zero horizontal icon drift, fixed-width label fade, and hover-intent floating peek.",
    specLabel: "240ms · 0px icon drift · 130ms peek",
    hint: "Toggle collapse, enable Show Icon Axis to inspect 0px horizontal drift, or hover the collapsed rail for floating peek.",
    triggers: "Toggle Collapse · Hover Rail Peek · Pin Axis Guide · Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Width Morph", type: "range", min: 150, max: 380, step: 10, unit: "ms", value: 240 },
      { key: "--s-label-fade", label: "Label Fade", type: "range", min: 80, max: 220, step: 10, unit: "ms", value: 140 },
      { key: "--s-peek-delay", label: "Peek Hover Intent", type: "range", min: 60, max: 240, step: 10, unit: "ms", value: 130 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Pins every navigation icon to an invariant horizontal center axis (left: 26px) across expanded (192px) and rail (52px) widths so icons experience 0px horizontal drift during collapse, expand, or rapid mid-flight reversals. Fixed-width labels fade cleanly without wrapping or squishing, collapsed rails retain an explicit numeric badge (3) rather than a color-only dot, and hover-intent opens a floating peek overlay with a 12px hover bridge and 0px canvas reflow.",
    useWhen: [
      "Review workspaces, IDEs, and document tools collapsing a primary navigation sidebar into a compact icon rail to maximize reading width",
      "Layouts where users glance at collapsed labels via hover-intent peek without shifting or reflowing the main document canvas"
    ],
    avoidWhen: [
      "Mobile drawers that slide completely off-canvas with a backdrop scrim rather than persisting as a compact icon rail",
      "Split-pane artifact panels that proportionally resize two independent content panes (use Artifact Panel Transition)"
    ],
    scenarios: [
      "Collapsing the 192px sidebar to a 52px rail while the axis guide confirms 0px horizontal icon movement",
      "Hovering the collapsed rail for 130ms to reveal the floating peek over the canvas with 0px canvas width reflow and pressing Escape to dismiss",
      "Rapidly toggling collapse/expand mid-flight so width smoothly reverses without text wrapping or orphaned peek overlays"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 240, 150, 380);
      const labelFade = clamp(parseFloat(p["--s-label-fade"]) || 140, 80, 220);
      const peekDelay = clamp(parseFloat(p["--s-peek-delay"]) || 130, 60, 240);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="srm" id="srm">
  <div class="srm-stage" id="srm-stage">
    <nav class="srm-side" id="srm-side" aria-label="Workspace navigation">
      <span class="srm-axis" aria-hidden="true"></span>
      <button type="button" class="srm-item is-active"><span class="srm-ico">◇<span class="srm-rail-n">3</span></span><span class="srm-lbl">Review Queue</span><span class="srm-row-n">3</span></button>
      <button type="button" class="srm-item"><span class="srm-ico">▤</span><span class="srm-lbl">Changed Files</span></button>
      <button type="button" class="srm-item"><span class="srm-ico">✓</span><span class="srm-lbl">Policy Checks</span></button>
    </nav>
    <div class="srm-peek" id="srm-peek" role="region" aria-label="Rail peek">
      <div class="srm-peek-title">Floating Peek · 0px reflow</div>
      <div class="srm-item is-active"><span class="srm-ico">◇</span><span class="srm-lbl">Review Queue</span><span class="srm-row-n">3</span></div>
      <div class="srm-item"><span class="srm-ico">▤</span><span class="srm-lbl">Changed Files</span></div>
      <div class="srm-item"><span class="srm-ico">✓</span><span class="srm-lbl">Policy Checks</span></div>
    </div>
    <main class="srm-canvas"><strong>Review Canvas</strong><p id="srm-stat">Width morphs cleanly; peek causes 0px reflow.</p></main>
  </div>
  <div class="srm-actions">
    <button type="button" id="srm-toggle">Collapse</button>
    <button type="button" id="srm-axis">Show Icon Axis</button>
  </div>
</div>`;
      const css = `.srm { --s-dur: ${dur}ms; --s-label-fade: ${labelFade}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.srm-stage { position: relative; height: 196px; border: 1px solid #d9dde6; border-radius: 12px; display: flex; overflow: hidden; background: #fff; }
.srm-side { position: relative; width: 192px; flex: 0 0 auto; background: #f3f4f7; border-right: 1px solid #e2e6ee; padding: 8px 6px; display: flex; flex-direction: column; gap: 3px; overflow: hidden; transition: width var(--s-dur) var(--s-ease); }
.srm-side.is-rail { width: 52px; }
.srm-axis { position: absolute; top: 0; bottom: 0; left: 26px; width: 1px; background: #2257f2; opacity: 0; pointer-events: none; transition: opacity 140ms ease; }
.srm-stage.show-axis .srm-axis { opacity: 0.7; }
.srm-item { height: 32px; width: 100%; padding: 0 11px; border: 0; border-radius: 8px; background: transparent; display: flex; align-items: center; gap: 10px; font-size: 12px; cursor: pointer; text-align: left; }
.srm-item.is-active { background: #fff; font-weight: 600; }
.srm-ico { position: relative; width: 18px; height: 18px; flex: 0 0 18px; display: inline-flex; align-items: center; justify-content: center; }
.srm-rail-n { position: absolute; top: -5px; right: -7px; min-width: 14px; height: 14px; padding: 0 3px; border-radius: 999px; background: #2257f2; color: #fff; font-size: 9px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; opacity: 0; transition: opacity var(--s-label-fade) var(--s-ease); }
.srm-side.is-rail .srm-rail-n { opacity: 1; }
.srm-lbl { width: 104px; flex: 0 0 104px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: opacity var(--s-label-fade) var(--s-ease); }
.srm-row-n { font-size: 10px; font-weight: 600; padding: 1px 6px; border-radius: 999px; background: rgba(34,87,242,.12); color: #2257f2; transition: opacity var(--s-label-fade) var(--s-ease); }
.srm-side.is-rail .srm-lbl, .srm-side.is-rail .srm-row-n { opacity: 0; }
.srm-peek { position: absolute; top: 6px; bottom: 6px; left: 58px; width: 184px; border-radius: 12px; background: #fff; border: 1px solid #cfd5e2; box-shadow: 0 10px 26px -10px rgba(0,0,0,.22); padding: 6px; opacity: 0; transform: translateX(-6px); pointer-events: none; transition: opacity var(--s-label-fade) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.srm-peek::before { content: ""; position: absolute; top: 0; bottom: 0; left: -12px; width: 12px; }
.srm-peek.is-open { opacity: 1; transform: translateX(0); pointer-events: auto; }
.srm-peek-title { font-size: 10px; color: #667085; padding: 2px 8px 4px; }
.srm-canvas { flex: 1; min-width: 0; padding: 14px; font-size: 12px; color: #525866; }
.srm-actions { display: flex; gap: 6px; }
.srm-actions button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .srm-side, .srm-lbl, .srm-row-n, .srm-rail-n, .srm-peek { transition-duration: 0.01ms !important; transform: none !important; } }`;
      const js = `const PEEK_DELAY = ${peekDelay};
const stage = document.getElementById("srm-stage");
const side = document.getElementById("srm-side");
const peek = document.getElementById("srm-peek");
const toggleBtn = document.getElementById("srm-toggle");
let hoverTimer = null;
function closePeek() { clearTimeout(hoverTimer); peek.classList.remove("is-open"); }
toggleBtn.addEventListener("click", () => {
  const rail = side.classList.toggle("is-rail");
  if (!rail) closePeek();
  toggleBtn.textContent = rail ? "Expand" : "Collapse";
});
document.getElementById("srm-axis").addEventListener("click", () => stage.classList.toggle("show-axis"));
side.addEventListener("pointerenter", () => {
  if (!side.classList.contains("is-rail")) return;
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => peek.classList.add("is-open"), PEEK_DELAY);
});
side.addEventListener("pointerleave", () => {
  clearTimeout(hoverTimer);
  hoverTimer = setTimeout(() => peek.classList.remove("is-open"), 160);
});
peek.addEventListener("pointerenter", () => clearTimeout(hoverTimer));
peek.addEventListener("pointerleave", () => {
  hoverTimer = setTimeout(() => peek.classList.remove("is-open"), 160);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closePeek(); });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const NAV_ITEMS = [
        {
          id: "queue",
          label: "Review Queue",
          count: 3,
          title: "Annual Pricing Check",
          copy: "3 pending hunks ready for inline resolution without leaving context.",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.5" y="2.5" width="11" height="11" rx="2"/><path d="M5.5 6h5M5.5 10h3.5"/></svg>`
        },
        {
          id: "files",
          label: "Changed Files",
          count: 0,
          title: "3 Modified Files",
          copy: "calcPricing.ts, assertValidCents.ts, and pricing-copy.md in review order.",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h5.5L12.5 5.5V13.5H4z"/><path d="M9.5 2.5v3h3"/></svg>`
        },
        {
          id: "checks",
          label: "Policy Checks",
          count: 0,
          title: "Billing Guardrails",
          copy: "4 integer-cents assertions passing; zero rounding drift detected.",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M5.6 8.1l1.6 1.6 3.3-3.4"/></svg>`
        },
        {
          id: "activity",
          label: "Review Log",
          count: 0,
          title: "Audit Trail",
          copy: "Hover the 52px rail to peek navigation labels with 0px canvas reflow.",
          icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M3 8h7.5M3 11.5h5.5"/></svg>`
        }
      ];

      function renderNavButtons(isPeek) {
        return NAV_ITEMS.map((item, idx) => {
          const railBadge = !isPeek && item.count > 0
            ? `<span class="st-srm-rail-count" aria-label="${item.count} pending">${item.count}</span>`
            : "";
          const rowBadge = item.count > 0
            ? `<span class="st-srm-row-count">${item.count}</span>`
            : "";
          return `
            <button type="button" class="st-srm-item ${idx === 0 ? "is-active" : ""}" data-nav="${idx}" title="${item.label}">
              <span class="st-srm-icon">${item.icon}${railBadge}</span>
              <span class="st-srm-label">${item.label}</span>
              ${rowBadge}
            </button>
          `;
        }).join("");
      }

      const shell = document.createElement("div");
      shell.className = "st-srm-shell";
      shell.innerHTML = `
        <div class="st-srm-stage" data-stage>
          <nav class="st-srm-side" data-side aria-label="Workspace navigation">
            <span class="st-srm-axis" aria-hidden="true"></span>
            ${renderNavButtons(false)}
          </nav>
          <div class="st-srm-peek" data-peek role="region" aria-label="Floating rail peek">
            <div class="st-srm-peek-head"><span>Peek overlay</span><span>0px reflow</span></div>
            ${renderNavButtons(true)}
          </div>
          <div class="st-srm-canvas" data-canvas>
            <div>
              <div class="st-srm-canvas-title" data-canvas-title>${NAV_ITEMS[0].title}</div>
              <p class="st-srm-canvas-copy" data-canvas-copy>${NAV_ITEMS[0].copy}</p>
            </div>
            <div class="st-srm-canvas-stat" data-canvas-stat>axis: 26px · drift: 0px</div>
          </div>
        </div>
        <div class="st-srm-bar">
          <div class="st-srm-actions">
            <button type="button" class="st-srm-btn is-primary" data-act="toggle">Collapse</button>
            <button type="button" class="st-srm-btn" data-act="peek" aria-pressed="false">Hover Peek</button>
            <button type="button" class="st-srm-btn" data-act="axis" aria-pressed="false">Show Icon Axis</button>
          </div>
          <span class="st-srm-meta" data-meta>expanded · 192px</span>
        </div>
      `;
      container.appendChild(shell);

      const stage = shell.querySelector("[data-stage]");
      const side = shell.querySelector("[data-side]");
      const peek = shell.querySelector("[data-peek]");
      const canvas = shell.querySelector("[data-canvas]");
      const canvasTitle = shell.querySelector("[data-canvas-title]");
      const canvasCopy = shell.querySelector("[data-canvas-copy]");
      const canvasStat = shell.querySelector("[data-canvas-stat]");
      const meta = shell.querySelector("[data-meta]");
      const btnToggle = shell.querySelector('[data-act="toggle"]');
      const btnPeek = shell.querySelector('[data-act="peek"]');
      const btnAxis = shell.querySelector('[data-act="axis"]');

      let isRail = false;
      let isPeekOpen = false;
      let showAxis = false;
      let activeIdx = 0;
      let hoverTimer = null;
      let measureTimer = null;

      function clearHoverTimer() {
        if (hoverTimer) {
          ctx.clearTimeout(hoverTimer);
          hoverTimer = null;
        }
      }

      function clearMeasureTimer() {
        if (measureTimer) {
          ctx.clearTimeout(measureTimer);
          measureTimer = null;
        }
      }

      function updateTelemetry() {
        const canvasW = Math.round(canvas.getBoundingClientRect().width);
        const firstIcon = side.querySelector(".st-srm-icon");
        let axisX = 26;
        if (firstIcon) {
          const sRect = side.getBoundingClientRect();
          const iRect = firstIcon.getBoundingClientRect();
          if (iRect.width > 0) axisX = Math.round(iRect.left + iRect.width / 2 - sRect.left);
        }
        const drift = Math.abs(axisX - 26);
        canvasStat.textContent = canvasW > 0
          ? `canvas: ${canvasW}px · axis: ${axisX}px · drift: ${drift}px`
          : `axis: 26px · drift: 0px`;
        meta.textContent = isRail
          ? (isPeekOpen ? "rail + peek · 0px reflow" : "rail · 52px")
          : "expanded · 192px";
      }

      function setPeek(open, source) {
        clearHoverTimer();
        if (open && !isRail) return;
        if (isPeekOpen === open) return;
        isPeekOpen = open;
        peek.classList.toggle("is-open", isPeekOpen);
        btnPeek.setAttribute("aria-pressed", String(isPeekOpen));
        updateTelemetry();
        if (source) {
          ctx.emit(`Sidebar Rail Morph · peek ${isPeekOpen ? "opened" : "dismissed"} (${source})`);
        }
      }

      function setCollapsed(rail, source) {
        clearHoverTimer();
        clearMeasureTimer();
        isRail = rail;
        side.classList.toggle("is-rail", isRail);
        btnToggle.textContent = isRail ? "Expand" : "Collapse";
        if (!isRail && isPeekOpen) {
          isPeekOpen = false;
          peek.classList.remove("is-open");
          btnPeek.setAttribute("aria-pressed", "false");
        }
        updateTelemetry();
        const dur = isReducedMotion(shell, ctx)
          ? 20
          : Math.round(clamp(readCssNumber(shell, "--s-dur", 240), 150, 380) * getDurationFactor(shell)) + 30;
        measureTimer = ctx.setTimeout(updateTelemetry, dur);
        if (source) {
          ctx.emit(`Sidebar Rail Morph · ${isRail ? "collapsed to 52px rail" : "expanded to 192px"} (${source})`);
        }
      }

      function selectNav(idx) {
        activeIdx = idx;
        shell.querySelectorAll("[data-nav]").forEach((btn) => {
          btn.classList.toggle("is-active", Number(btn.getAttribute("data-nav")) === activeIdx);
        });
        const item = NAV_ITEMS[activeIdx] || NAV_ITEMS[0];
        canvasTitle.textContent = item.title;
        canvasCopy.textContent = item.copy;
      }

      function toggleAxis() {
        showAxis = !showAxis;
        stage.classList.toggle("show-axis", showAxis);
        btnAxis.setAttribute("aria-pressed", String(showAxis));
        updateTelemetry();
        ctx.emit(`Sidebar Rail Morph · icon axis guide ${showAxis ? "shown (left: 26px)" : "hidden"}`);
      }

      function handlePeekButton() {
        clearHoverTimer();
        if (!isRail) {
          setCollapsed(true, "peek button");
          const delayMs = isReducedMotion(shell, ctx)
            ? 0
            : Math.round(clamp(readCssNumber(shell, "--s-peek-delay", 130), 60, 240) * getDurationFactor(shell));
          hoverTimer = ctx.setTimeout(() => setPeek(true, "hover intent"), delayMs);
          return;
        }
        setPeek(!isPeekOpen, "button");
      }

      function onKeyDown(e) {
        if (e.key === "Escape" && isPeekOpen) {
          setPeek(false, "Escape");
        }
      }

      shell.querySelectorAll("[data-nav]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-nav"));
          selectNav(idx);
          if (btn.closest("[data-peek]")) {
            setPeek(false, "selection");
          }
          ctx.emit(`Sidebar Rail Morph · selected "${NAV_ITEMS[idx].label}"`);
        });
      });

      btnToggle.addEventListener("click", () => setCollapsed(!isRail, "toggle"));
      btnPeek.addEventListener("click", handlePeekButton);
      btnAxis.addEventListener("click", toggleAxis);

      side.addEventListener("pointerenter", () => {
        if (!isRail) return;
        clearHoverTimer();
        const delayMs = Math.round(
          clamp(readCssNumber(shell, "--s-peek-delay", 130), 60, 240) * getDurationFactor(shell)
        );
        hoverTimer = ctx.setTimeout(() => setPeek(true, "rail hover"), delayMs);
      });

      side.addEventListener("pointerleave", () => {
        if (!isRail) return;
        clearHoverTimer();
        hoverTimer = ctx.setTimeout(() => setPeek(false, "pointer leave"), 160);
      });

      peek.addEventListener("pointerenter", () => {
        clearHoverTimer();
      });

      peek.addEventListener("pointerleave", () => {
        clearHoverTimer();
        hoverTimer = ctx.setTimeout(() => setPeek(false, "pointer leave"), 160);
      });

      document.addEventListener("keydown", onKeyDown);

      function trigger() {
        setCollapsed(!isRail, "replay");
      }

      function reset() {
        clearHoverTimer();
        clearMeasureTimer();
        isRail = false;
        isPeekOpen = false;
        showAxis = false;
        side.classList.remove("is-rail");
        peek.classList.remove("is-open");
        stage.classList.remove("show-axis");
        btnToggle.textContent = "Collapse";
        btnPeek.setAttribute("aria-pressed", "false");
        btnAxis.setAttribute("aria-pressed", "false");
        selectNav(0);
        updateTelemetry();
      }

      function destroy() {
        clearHoverTimer();
        clearMeasureTimer();
        document.removeEventListener("keydown", onKeyDown);
      }

      measureTimer = ctx.setTimeout(updateTelemetry, 50);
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
   * 37. Sticky Section Handoff (Scroll Motion)
   * ========================================================================== */
  reg.register({
    id: "sticky-section-handoff",
    title: "Sticky Section Handoff",
    category: "Scroll Motion",
    tagline: "Scroll-linked sticky file/section header handoff where an incoming section deterministically replaces the active sticky header via scroll-position intersection without bounce or lag.",
    specLabel: "scroll-linked · 0ms lag · 1:1 push",
    hint: "Scroll the file viewport or jump via 01 / 02 / 03 to observe 1:1 sticky header push and deterministic Section 3 activation.",
    triggers: "Scroll Viewport · Jump to Section · Reset Scroll",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-handoff", label: "Indicator Settle", type: "range", min: 80, max: 240, step: 20, unit: "ms", value: 140 },
      { key: "--s-shadow", label: "Sticky Elevation", type: "range", min: 0, max: 16, step: 2, unit: "px", value: 8 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Combines native CSS position: sticky headers for exact 1:1 zero-lag push handoff with a passive scroll listener that toggles stuck-state elevation shadow and updates the active section breadcrumb cleanly. Guarantees the final section meets or exceeds viewport height so jumping or scrolling to the last file always reaches its exact offsetTop and activates deterministically.",
    useWhen: [
      "Multi-file diff viewers, long code reviews, and grouped changelogs where users need persistent file context during vertical scrolling",
      "Grouped feeds and documentation views where incoming sticky headers should displace outgoing ones at 1:1 scroll velocity"
    ],
    avoidWhen: [
      "Streaming chat outputs that lock scroll to the bottom edge while content appends (use Reading Anchor Preservation)",
      "Short single-section panels that never overflow vertically"
    ],
    scenarios: [
      "Scrolling smoothly from src/billing/calcPricing.ts into src/billing/assertValidCents.ts with 1:1 header push and zero lag",
      "Jumping directly via 01 / 02 / 03 buttons, including deterministic activation of the final content/pricing-copy.md section",
      "Respecting prefers-reduced-motion by switching programmatic jumps from smooth scrolling to immediate scroll positioning"
    ],
    getExportCode(params) {
      const p = params || {};
      const handoff = clamp(parseFloat(p["--s-handoff"]) || 140, 80, 240);
      const shadow = clamp(parseFloat(p["--s-shadow"]) || 8, 0, 16);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ssh" id="ssh">
  <div class="ssh-frame">
    <div class="ssh-crumb"><span id="ssh-path">src/billing/calcPricing.ts</span><span id="ssh-stat">1/3</span></div>
    <div class="ssh-view" id="ssh-view">
      <section class="ssh-sec" data-file="src/billing/calcPricing.ts">
        <header class="ssh-hdr"><span>src/billing/calcPricing.ts</span><span>2 hunks</span></header>
        <div class="ssh-body">
          <div>export function calcPricing(cents, cycle) {</div>
          <div class="is-del">- const total = cents * 12 * 0.8;</div>
          <div class="is-add">+ const annual = Math.round(cents * 12 * 80 / 100);</div>
          <div>  return cycle === "annual" ? annual : cents;</div>
          <div>}</div>
        </div>
      </section>
      <section class="ssh-sec" data-file="src/billing/assertValidCents.ts">
        <header class="ssh-hdr"><span>src/billing/assertValidCents.ts</span><span>1 hunk</span></header>
        <div class="ssh-body">
          <div>export function assertValidCents(v) {</div>
          <div class="is-add">+ if (!Number.isInteger(v) || v &lt; 0) {</div>
          <div class="is-add">+   throw new RangeError("Invalid cents");</div>
          <div class="is-add">+ }</div>
          <div>}</div>
        </div>
      </section>
      <section class="ssh-sec" data-file="content/pricing-copy.md">
        <header class="ssh-hdr"><span>content/pricing-copy.md</span><span>1 hunk</span></header>
        <div class="ssh-body">
          <div>Pro supports monthly or annual billing.</div>
          <div class="is-del">- Save 20% with annual billing ($96/mo).</div>
          <div class="is-add">+ Annual billing equals $96/mo ($1,152/yr).</div>
          <div>All prices validated in integer cents.</div>
        </div>
      </section>
    </div>
  </div>
  <div class="ssh-actions">
    <button type="button" data-jump="0" class="is-active">01</button>
    <button type="button" data-jump="1">02</button>
    <button type="button" data-jump="2">03</button>
  </div>
</div>`;
      const css = `.ssh { --s-handoff: ${handoff}ms; --s-shadow: ${shadow}px; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.ssh-frame { border: 1px solid #d9dde6; border-radius: 12px; overflow: hidden; background: #fff; }
.ssh-crumb { height: 28px; padding: 0 10px; background: #f3f4f7; border-bottom: 1px solid #e2e6ee; display: flex; justify-content: space-between; align-items: center; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 600; }
.ssh-view { position: relative; height: 210px; overflow-y: auto; overscroll-behavior: contain; }
.ssh-sec:last-child { min-height: 228px; }
.ssh-hdr { position: sticky; top: 0; height: 32px; padding: 0 12px; background: #f3f4f7; border-top: 1px solid #e2e6ee; border-bottom: 1px solid #e2e6ee; display: flex; justify-content: space-between; align-items: center; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 600; transition: box-shadow var(--s-handoff) var(--s-ease); }
.ssh-sec:first-child .ssh-hdr { border-top: 0; }
.ssh-hdr.is-stuck { box-shadow: 0 calc(var(--s-shadow) * 0.35) var(--s-shadow) -2px rgba(20,22,26,.16); }
.ssh-body { padding: 8px 12px 14px; font-family: ui-monospace, monospace; font-size: 11px; line-height: 1.55; color: #525866; }
.ssh-body .is-del { background: rgba(200,30,30,.1); color: #c81e1e; padding: 1px 6px; border-radius: 4px; }
.ssh-body .is-add { background: rgba(10,124,86,.11); color: #0a7c56; padding: 1px 6px; border-radius: 4px; }
.ssh-actions { display: flex; gap: 6px; }
.ssh-actions button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-family: ui-monospace, monospace; font-size: 11px; cursor: pointer; transition: background-color var(--s-handoff) var(--s-ease), color var(--s-handoff) var(--s-ease); }
.ssh-actions button.is-active { background: #2257f2; border-color: #2257f2; color: #fff; }
@media (prefers-reduced-motion: reduce) { .ssh-hdr, .ssh-actions button { transition-duration: 0.01ms !important; } }`;
      const js = `const root = document.getElementById("ssh");
const view = document.getElementById("ssh-view");
const pathEl = document.getElementById("ssh-path");
const statEl = document.getElementById("ssh-stat");
const secs = [...view.querySelectorAll(".ssh-sec")];
const hdrs = secs.map((s) => s.querySelector(".ssh-hdr"));
const btns = [...root.querySelectorAll("[data-jump]")];
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function sync() {
  const y = view.scrollTop;
  let active = 0;
  for (let i = 0; i < secs.length; i++) {
    if (secs[i].offsetTop <= y + 2) active = i;
  }
  pathEl.textContent = secs[active].getAttribute("data-file");
  statEl.textContent = (active + 1) + "/" + secs.length;
  hdrs.forEach((h, i) => h.classList.toggle("is-stuck", i === active && y > 2));
  btns.forEach((b, i) => b.classList.toggle("is-active", i === active));
}
view.addEventListener("scroll", sync, { passive: true });
btns.forEach((b) => b.addEventListener("click", () => {
  const idx = Number(b.getAttribute("data-jump"));
  if (secs[idx]) view.scrollTo({ top: secs[idx].offsetTop, behavior: reduceMotion() ? "auto" : "smooth" });
}));
sync();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const SECTIONS = [
        {
          file: "src/billing/calcPricing.ts",
          tag: "2 hunks",
          lines: [
            { cls: "", text: "export function calcPricing(cents: number, cycle: Cycle) {" },
            { cls: "is-del", text: "− const total = cents * 12 * 0.8;" },
            { cls: "is-add", text: "+ const annualCents = Math.round(cents * 12 * 80 / 100);" },
            { cls: "is-add", text: "+ const chargeCents = cycle === 'annual' ? annualCents : cents;" },
            { cls: "", text: "  return { chargeCents, displayMonthlyCents: Math.round(annualCents / 12) };" },
            { cls: "", text: "}" }
          ]
        },
        {
          file: "src/billing/assertValidCents.ts",
          tag: "1 hunk",
          lines: [
            { cls: "", text: "export function assertValidCents(value: number): void {" },
            { cls: "is-del", text: "− if (value < 0) throw new Error('negative');" },
            { cls: "is-add", text: "+ if (!Number.isInteger(value) || value < 0) {" },
            { cls: "is-add", text: "+   throw new RangeError('Amount must be non-negative integer cents');" },
            { cls: "is-add", text: "+ }" },
            { cls: "", text: "}" }
          ]
        },
        {
          file: "content/pricing-copy.md",
          tag: "1 hunk",
          lines: [
            { cls: "", text: "## Pro Subscription Billing" },
            { cls: "is-del", text: "− Choose annual billing for 20% off ($96/month)." },
            { cls: "is-add", text: "+ Annual plan averages $96/mo, billed once yearly at $1,152." },
            { cls: "", text: "All invoices validate against integer cents before checkout." },
            { cls: "", text: "Switch billing cycle anytime from Workspace Settings." }
          ]
        }
      ];

      const shell = document.createElement("div");
      shell.className = "st-ssh-shell";
      shell.innerHTML = `
        <div class="st-ssh-frame">
          <div class="st-ssh-crumb">
            <span class="st-ssh-crumb-path" data-crumb>${SECTIONS[0].file}</span>
            <span class="st-ssh-dots" aria-hidden="true">
              <span class="st-ssh-dot is-active" data-dot="0"></span>
              <span class="st-ssh-dot" data-dot="1"></span>
              <span class="st-ssh-dot" data-dot="2"></span>
            </span>
          </div>
          <div class="st-ssh-viewport" data-viewport tabindex="0" aria-label="Scrollable diff sections">
            ${SECTIONS.map((sec, idx) => `
              <section class="st-ssh-sec" data-sec="${idx}" data-file="${sec.file}">
                <header class="st-ssh-sec-hdr" data-hdr="${idx}">
                  <span class="st-ssh-sec-name">${sec.file}</span>
                  <span class="st-ssh-sec-tag">${sec.tag}</span>
                </header>
                <div class="st-ssh-sec-body">
                  ${sec.lines.map((ln) => `<div class="st-ssh-code ${ln.cls}">${ln.text}</div>`).join("")}
                </div>
              </section>
            `).join("")}
          </div>
        </div>
        <div class="st-ssh-bar">
          <div class="st-ssh-actions">
            <button type="button" class="st-ssh-btn is-active" data-jump="0" aria-pressed="true">01</button>
            <button type="button" class="st-ssh-btn" data-jump="1" aria-pressed="false">02</button>
            <button type="button" class="st-ssh-btn" data-jump="2" aria-pressed="false">03</button>
            <button type="button" class="st-ssh-btn" data-act="reset">Reset</button>
          </div>
          <span class="st-ssh-meta" data-meta>sec 1/3 · y=0px</span>
        </div>
      `;
      container.appendChild(shell);

      const viewport = shell.querySelector("[data-viewport]");
      const crumb = shell.querySelector("[data-crumb]");
      const meta = shell.querySelector("[data-meta]");
      const secs = Array.from(shell.querySelectorAll("[data-sec]"));
      const hdrs = Array.from(shell.querySelectorAll("[data-hdr]"));
      const dots = Array.from(shell.querySelectorAll("[data-dot]"));
      const jumpBtns = Array.from(shell.querySelectorAll("[data-jump]"));
      const resetBtn = shell.querySelector('[data-act="reset"]');

      let activeIdx = 0;

      function syncScroll(silent) {
        const y = viewport.scrollTop;
        let nextIdx = 0;
        for (let i = 0; i < secs.length; i++) {
          if (secs[i].offsetTop <= y + 2) nextIdx = i;
        }
        const changed = nextIdx !== activeIdx;
        activeIdx = nextIdx;

        const fileName = SECTIONS[activeIdx].file;
        crumb.textContent = fileName;
        hdrs.forEach((h, i) => {
          h.classList.toggle("is-stuck", i === activeIdx && y > 2);
        });
        dots.forEach((d, i) => {
          d.classList.toggle("is-active", i === activeIdx);
        });
        jumpBtns.forEach((b, i) => {
          const on = i === activeIdx;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-pressed", String(on));
        });
        meta.textContent = `sec ${activeIdx + 1}/${secs.length} · y=${Math.round(y)}px`;

        if (changed && !silent) {
          ctx.emit(`Sticky Section Handoff · active section 0${activeIdx + 1} (${fileName})`);
        }
      }

      function jumpTo(idx, source) {
        const target = secs[idx];
        if (!target) return;
        const behavior = isReducedMotion(shell, ctx) ? "auto" : "smooth";
        viewport.scrollTo({ top: target.offsetTop, behavior });
        if (behavior === "auto") {
          syncScroll(false);
        }
        if (source) {
          ctx.emit(`Sticky Section Handoff · jump to 0${idx + 1} (${SECTIONS[idx].file}, ${behavior})`);
        }
      }

      function onScroll() {
        syncScroll(false);
      }

      function trigger() {
        const nextIdx = (activeIdx + 1) % secs.length;
        jumpTo(nextIdx, "replay");
      }

      function reset() {
        viewport.scrollTop = 0;
        activeIdx = 0;
        syncScroll(true);
      }

      function destroy() {
        viewport.removeEventListener("scroll", onScroll);
      }

      viewport.addEventListener("scroll", onScroll, { passive: true });
      jumpBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          jumpTo(Number(btn.getAttribute("data-jump")), "jump");
        });
      });
      resetBtn.addEventListener("click", () => {
        reset();
        ctx.emit("Sticky Section Handoff · scroll reset to top (01)");
      });

      syncScroll(true);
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
})();
