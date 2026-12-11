/* Motion Lab Studies — Contextual Surfaces & Live Handoff (edge-aware-anchor, live-step-handoff, contextual-morph) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function parseUnitNum(val, fallback) {
    if (typeof val === "number" && Number.isFinite(val)) return val;
    const n = parseFloat(String(val == null ? "" : val));
    return Number.isFinite(n) ? n : fallback;
  }

  function readCssNum(el, prop, fallback) {
    if (!el) return fallback;
    const inline = el.style.getPropertyValue(prop);
    if (inline) return parseUnitNum(inline, fallback);
    const computed = getComputedStyle(el).getPropertyValue(prop);
    return parseUnitNum(computed, fallback);
  }

  function readSpeed(el) {
    const raw = readCssNum(el, "--ml-speed", 1);
    return raw > 0 ? raw : 1;
  }

  /* ==========================================================================
   * 16. Edge-Aware Anchor
   * ========================================================================== */
  reg.register({
    id: "edge-aware-anchor",
    title: "Edge-Aware Anchor",
    category: "Surfaces",
    tagline: "2D viewport collision engine that flips above or below, shifts inside side edges, and clamps a directional caret to the anchor midpoint.",
    specLabel: "180ms · flip + shift + caret",
    hint: "Drag the highlighted target to any edge, use arrow keys when focused, or click presets to inspect flip, horizontal shift, and caret clamping.",
    triggers: "Pointer drag / Presets / Arrow keys",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-offset", label: "Anchor Offset", type: "range", min: 6, max: 18, step: 2, unit: "px", value: 10 },
      { key: "--s-pad", label: "Edge Padding", type: "range", min: 6, max: 20, step: 2, unit: "px", value: 10 },
      { key: "--s-dur", label: "Flip Transition", type: "range", min: 80, max: 320, step: 20, unit: "ms", value: 180 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Evaluates preferred top placement against bounded viewport padding, flips below when top headroom runs short, clamps horizontal position inside side bounds, and pins the directional caret over the anchor center within the rounded corner safe zone.",
    useWhen: [
      "Floating text selection toolbars that must avoid clipping near top or side viewport boundaries.",
      "Inline table row popovers and canvas inspectors that follow a moving or scrolled target.",
      "Data-point tooltips near chart edges where the pointer relationship must stay unambiguous."
    ],
    avoidWhen: [
      "Centered confirmation dialogs that belong to focal modal overlays like scale-dialog.",
      "Static single-corner trigger menus where origin-menu already covers open and close asymmetry.",
      "Full-width mobile bottom sheets that anchor directly to the viewport edge."
    ],
    scenarios: [
      "Rich-text floating toolbar flipping below a selection on the first line of an editor.",
      "Interactive chart hover card shifting inward along the right plot edge while keeping its caret locked to the point.",
      "Calendar event quick-preview popover staying readable inside a bounded weekly grid."
    ],
    getExportCode(params) {
      const p = params || {};
      const offset = clamp(parseUnitNum(p["--s-offset"], 10), 6, 18);
      const pad = clamp(parseUnitNum(p["--s-pad"], 10), 6, 20);
      const dur = clamp(parseUnitNum(p["--s-dur"], 180), 80, 320);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="ea-demo" id="edge-aware-anchor-demo">
  <div class="ea-viewport" data-vp>
    <div class="ea-safe" aria-hidden="true"></div>
    <button type="button" class="ea-anchor" data-anchor aria-label="Drag target to any edge">Drag me to any edge</button>
    <div class="ea-pill-x" data-px>
      <div class="ea-pill-y" data-py>
        <div class="ea-pill" data-pill data-placement="top" role="status" aria-live="polite">
          <span class="ea-dot" aria-hidden="true"></span>
          <span class="ea-readout" data-readout>top · shift 0px</span>
          <span class="ea-caret" aria-hidden="true"></span>
        </div>
      </div>
    </div>
  </div>
  <div class="ea-presets">
    <button type="button" data-preset="center" aria-pressed="true">Center</button>
    <button type="button" data-preset="top" aria-pressed="false">Top Edge</button>
    <button type="button" data-preset="right" aria-pressed="false">Right Edge</button>
  </div>
</div>`;

      const css = `.ea-demo { --s-offset: ${offset}px; --s-pad: ${pad}px; --s-dur: ${dur}ms; --s-ease: ${ease}; width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 8px; font-family: Inter, system-ui, sans-serif; }
.ea-viewport { position: relative; height: 220px; border-radius: 12px; border: 1px solid rgba(20, 22, 26, 0.22); background: #fff; overflow: hidden; touch-action: none; }
.ea-safe { position: absolute; inset: var(--s-pad); border-radius: 8px; border: 1px dashed rgba(20, 22, 26, 0.18); pointer-events: none; }
.ea-anchor { position: absolute; top: 0; left: 0; height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #2257f2; background: rgba(34, 87, 242, 0.1); color: #2257f2; font-size: 12px; font-weight: 600; cursor: grab; transform: translate3d(var(--ax, 0px), var(--ay, 0px), 0); }
.ea-anchor.is-animated, .ea-pill-x.is-animated, .ea-pill-y.is-animated, .ea-pill-y.is-flipping { transition: transform var(--s-dur) var(--s-ease); }
.ea-pill-x { position: absolute; top: 0; left: 0; transform: translate3d(var(--px, 0px), 0, 0); pointer-events: none; }
.ea-pill-y { transform: translate3d(0, var(--py, 0px), 0); }
.ea-pill { position: relative; height: 32px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(20, 22, 26, 0.22); background: #fff; box-shadow: 0 8px 24px -8px rgba(20, 22, 26, 0.16); display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; }
.ea-dot { width: 6px; height: 6px; border-radius: 99px; background: #2257f2; }
.ea-pill[data-placement="bottom"] .ea-dot { background: #a15307; }
.ea-readout { font: 500 11px ui-monospace, monospace; font-variant-numeric: tabular-nums; }
.ea-caret { position: absolute; left: var(--cx, 50%); width: 9px; height: 9px; margin-left: -4.5px; background: #fff; border: 0 solid rgba(20, 22, 26, 0.22); transform: rotate(45deg); transition-property: left; }
.ea-pill[data-placement="top"] .ea-caret { bottom: -5px; border-right-width: 1px; border-bottom-width: 1px; }
.ea-pill[data-placement="bottom"] .ea-caret { top: -5px; border-left-width: 1px; border-top-width: 1px; }
.ea-presets { display: flex; gap: 6px; }
.ea-presets button { height: 28px; padding: 0 10px; border-radius: 99px; border: 1px solid rgba(20, 22, 26, 0.18); background: #fff; font-size: 12px; cursor: pointer; }
.ea-presets button[aria-pressed="true"] { background: #14161a; color: #fff; border-color: #14161a; }
@media (prefers-reduced-motion: reduce) { .ea-anchor, .ea-pill-x, .ea-pill-y, .ea-caret { transition-duration: 0.01ms !important; } }`;

      const js = `(function () {
  const root = document.getElementById("edge-aware-anchor-demo");
  if (!root) return;
  const vp = root.querySelector("[data-vp]");
  const anchor = root.querySelector("[data-anchor]");
  const pxWrap = root.querySelector("[data-px]");
  const pyWrap = root.querySelector("[data-py]");
  const pill = root.querySelector("[data-pill]");
  const readout = root.querySelector("[data-readout]");
  const btns = Array.from(root.querySelectorAll("[data-preset]"));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const PRESETS = { center: { nx: 0.5, ny: 0.62 }, top: { nx: 0.5, ny: 0.02 }, right: { nx: 1, ny: 0.62 } };
  const offset = ${offset};
  const pad = ${pad};
  let nx = 0.5;
  let ny = 0.62;
  let lastPlacement = "top";
  let dragDX = 0;
  let dragDY = 0;
  let dragging = false;

  function update(animate) {
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const aW = anchor.offsetWidth;
    const aH = anchor.offsetHeight;
    const pW = pill.offsetWidth;
    const pH = pill.offsetHeight;
    const ax = pad + clamp(nx, 0, 1) * Math.max(0, vpW - aW - pad * 2);
    const ay = pad + clamp(ny, 0, 1) * Math.max(0, vpH - aH - pad * 2);
    const spaceAbove = ay - pad;
    const spaceBelow = vpH - (ay + aH) - pad;
    const placement = spaceAbove < pH + offset && spaceBelow >= spaceAbove ? "bottom" : "top";
    const rawY = placement === "top" ? ay - offset - pH : ay + aH + offset;
    const py = clamp(rawY, pad, Math.max(pad, vpH - pH - pad));
    const anchorCx = ax + aW / 2;
    const idealX = anchorCx - pW / 2;
    const px = clamp(idealX, pad, Math.max(pad, vpW - pW - pad));
    const shift = Math.round(px - idealX);
    const caretX = clamp(anchorCx - px, 14, Math.max(14, pW - 14));
    anchor.classList.toggle("is-animated", animate);
    pxWrap.classList.toggle("is-animated", animate);
    pyWrap.classList.toggle("is-animated", animate);
    if (!animate && placement !== lastPlacement) {
      pyWrap.classList.add("is-flipping");
      setTimeout(() => pyWrap.classList.remove("is-flipping"), ${dur} + 20);
    }
    lastPlacement = placement;
    anchor.style.setProperty("--ax", ax.toFixed(1) + "px");
    anchor.style.setProperty("--ay", ay.toFixed(1) + "px");
    pxWrap.style.setProperty("--px", px.toFixed(1) + "px");
    pyWrap.style.setProperty("--py", py.toFixed(1) + "px");
    pill.dataset.placement = placement;
    pill.style.setProperty("--cx", caretX.toFixed(1) + "px");
    readout.textContent = placement === "bottom" && shift === 0 ? "bottom · flipped" : placement + " · shift " + shift + "px";
  }

  anchor.addEventListener("pointerdown", (e) => {
    dragging = true;
    const r = anchor.getBoundingClientRect();
    dragDX = e.clientX - r.left;
    dragDY = e.clientY - r.top;
    anchor.setPointerCapture(e.pointerId);
    btns.forEach((b) => b.setAttribute("aria-pressed", "false"));
  });
  anchor.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const vpR = vp.getBoundingClientRect();
    const maxX = Math.max(1, vp.clientWidth - anchor.offsetWidth - pad * 2);
    const maxY = Math.max(1, vp.clientHeight - anchor.offsetHeight - pad * 2);
    nx = clamp((e.clientX - vpR.left - dragDX - pad) / maxX, 0, 1);
    ny = clamp((e.clientY - vpR.top - dragDY - pad) / maxY, 0, 1);
    update(false);
  });
  anchor.addEventListener("pointerup", () => { dragging = false; });
  btns.forEach((btn) => btn.addEventListener("click", () => {
    const preset = PRESETS[btn.dataset.preset];
    nx = preset.nx;
    ny = preset.ny;
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    update(true);
  }));
  requestAnimationFrame(() => update(false));
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-ea-root" data-target>
          <div class="st-ea-viewport" data-vp>
            <div class="st-ea-safe-zone" aria-hidden="true"></div>
            <span class="st-ea-corner-tag" data-bounds>viewport</span>
            <button type="button" class="st-ea-anchor" data-anchor aria-label="Drag me to any edge or nudge with arrow keys">
              <svg class="st-ea-grip" viewBox="0 0 10 12" fill="currentColor" aria-hidden="true">
                <circle cx="2.5" cy="2.5" r="1.1"/><circle cx="7.5" cy="2.5" r="1.1"/>
                <circle cx="2.5" cy="6" r="1.1"/><circle cx="7.5" cy="6" r="1.1"/>
                <circle cx="2.5" cy="9.5" r="1.1"/><circle cx="7.5" cy="9.5" r="1.1"/>
              </svg>
              <span>Drag to edge</span>
            </button>
            <div class="st-ea-pill-x" data-pill-x>
              <div class="st-ea-pill-y" data-pill-y>
                <div class="st-ea-pill" data-pill data-placement="top" role="status" aria-live="polite">
                  <span class="st-ea-pill-dot" aria-hidden="true"></span>
                  <span class="st-ea-pill-readout" data-readout>top · shift 0px</span>
                  <span class="st-ea-caret" aria-hidden="true"></span>
                </div>
              </div>
            </div>
          </div>
          <div class="st-ea-bar">
            <div class="st-ea-presets" role="group" aria-label="Edge collision presets">
              <button type="button" class="st-ea-btn" data-preset="center" aria-pressed="true">Center</button>
              <button type="button" class="st-ea-btn" data-preset="top" aria-pressed="false">Top Edge</button>
              <button type="button" class="st-ea-btn" data-preset="right" aria-pressed="false">Right Edge</button>
            </div>
            <span class="st-ea-meta" data-caret-meta>caret 50%</span>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-target]");
      const vp = root.querySelector("[data-vp]");
      const anchor = root.querySelector("[data-anchor]");
      const pillXWrap = root.querySelector("[data-pill-x]");
      const pillYWrap = root.querySelector("[data-pill-y]");
      const pill = root.querySelector("[data-pill]");
      const readout = root.querySelector("[data-readout]");
      const boundsEl = root.querySelector("[data-bounds]");
      const caretMeta = root.querySelector("[data-caret-meta]");
      const presetBtns = Array.from(root.querySelectorAll("[data-preset]"));

      const PRESETS = {
        center: { nx: 0.5, ny: 0.62, label: "Center" },
        top: { nx: 0.5, ny: 0.02, label: "Top Edge" },
        right: { nx: 1.0, ny: 0.62, label: "Right Edge" }
      };
      const CYCLE = ["center", "top", "right"];

      let nx = PRESETS.center.nx;
      let ny = PRESETS.center.ny;
      let activePreset = "center";
      let lastPlacement = "top";
      let dragging = false;
      let pointerId = null;
      let dragOffsetX = 0;
      let dragOffsetY = 0;
      let flipTimer = null;

      function syncPresetButtons(key) {
        activePreset = key;
        presetBtns.forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.dataset.preset === key));
        });
      }

      function computeAndApply(opts) {
        const cfg = opts || {};
        const vpW = vp.clientWidth;
        const vpH = vp.clientHeight;
        if (vpW <= 0 || vpH <= 0) return null;

        const pad = clamp(readCssNum(root, "--s-pad", 10), 4, 28);
        const offset = clamp(readCssNum(root, "--s-offset", 10), 4, 24);
        const dur = clamp(readCssNum(root, "--s-dur", 180), 60, 400);
        const speed = readSpeed(root);
        const reduced = ctx.isReducedMotion();
        const animateAll = Boolean(cfg.animateAll) && !reduced;

        const anchorW = anchor.offsetWidth || 98;
        const anchorH = anchor.offsetHeight || 28;
        const maxAnchorX = Math.max(0, vpW - anchorW - pad * 2);
        const maxAnchorY = Math.max(0, vpH - anchorH - pad * 2);
        const ax = pad + clamp(nx, 0, 1) * maxAnchorX;
        const ay = pad + clamp(ny, 0, 1) * maxAnchorY;

        const pillW = Math.max(152, pill.offsetWidth || 168);
        const pillH = pill.offsetHeight || 32;

        const spaceAbove = ay - pad;
        const spaceBelow = vpH - (ay + anchorH) - pad;
        const needed = pillH + offset;
        let placement = "top";
        if (spaceAbove < needed && spaceBelow >= spaceAbove) {
          placement = "bottom";
        }

        const rawY = placement === "top" ? ay - offset - pillH : ay + anchorH + offset;
        const py = clamp(rawY, pad, Math.max(pad, vpH - pillH - pad));

        const anchorCx = ax + anchorW / 2;
        const idealX = anchorCx - pillW / 2;
        const minX = pad;
        const maxX = Math.max(pad, vpW - pillW - pad);
        const px = clamp(idealX, minX, maxX);
        const shiftX = Math.round(px - idealX);

        const caretSafe = 14;
        const caretX = clamp(anchorCx - px, caretSafe, Math.max(caretSafe, pillW - caretSafe));
        const flipped = placement !== lastPlacement;

        anchor.classList.toggle("is-animated", animateAll);
        pillXWrap.classList.toggle("is-animated", animateAll);
        pillYWrap.classList.toggle("is-animated", animateAll);
        pill.classList.toggle("is-caret-animated", animateAll);

        if (!animateAll && flipped && cfg.allowFlipAnim && !reduced) {
          ctx.clearTimeout(flipTimer);
          pillYWrap.classList.add("is-flipping");
          flipTimer = ctx.setTimeout(() => {
            pillYWrap.classList.remove("is-flipping");
            flipTimer = null;
          }, Math.round(dur * speed) + 30);
        } else if (!flipped && !animateAll && !flipTimer) {
          pillYWrap.classList.remove("is-flipping");
        }

        lastPlacement = placement;

        anchor.style.setProperty("--ea-ax", `${ax.toFixed(1)}px`);
        anchor.style.setProperty("--ea-ay", `${ay.toFixed(1)}px`);
        pillXWrap.style.setProperty("--ea-px", `${px.toFixed(1)}px`);
        pillYWrap.style.setProperty("--ea-py", `${py.toFixed(1)}px`);
        pill.dataset.placement = placement;
        pill.style.setProperty("--ea-caret-x", `${caretX.toFixed(1)}px`);

        let statusText = "";
        if (placement === "bottom" && shiftX === 0) {
          statusText = "bottom · flipped";
        } else if (placement === "bottom") {
          statusText = `bottom · shift ${shiftX}px`;
        } else {
          statusText = `top · shift ${shiftX}px`;
        }
        readout.textContent = statusText;
        boundsEl.textContent = `pad ${Math.round(pad)}px · gap ${Math.round(offset)}px`;
        caretMeta.textContent = `caret ${Math.round(caretX)}px`;

        return { placement, shiftX, caretX: Math.round(caretX), flipped, statusText };
      }

      function applyPreset(key) {
        const preset = PRESETS[key];
        if (!preset) return;
        nx = preset.nx;
        ny = preset.ny;
        syncPresetButtons(key);
        const info = computeAndApply({ animateAll: true, allowFlipAnim: true });
        if (info) {
          ctx.emit(`edge-aware-anchor → ${preset.label} (${info.statusText}, caret ${info.caretX}px)`);
        }
      }

      function onPointerDown(e) {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        dragging = true;
        pointerId = e.pointerId;
        const rect = anchor.getBoundingClientRect();
        dragOffsetX = e.clientX - rect.left;
        dragOffsetY = e.clientY - rect.top;
        anchor.classList.add("is-dragging");
        syncPresetButtons(null);
        try { anchor.setPointerCapture(e.pointerId); } catch (_) {}
      }

      function onPointerMove(e) {
        if (!dragging || (pointerId !== null && e.pointerId !== pointerId)) return;
        const vpRect = vp.getBoundingClientRect();
        const pad = clamp(readCssNum(root, "--s-pad", 10), 4, 28);
        const maxAnchorX = Math.max(1, vp.clientWidth - anchor.offsetWidth - pad * 2);
        const maxAnchorY = Math.max(1, vp.clientHeight - anchor.offsetHeight - pad * 2);
        const rawLeft = e.clientX - vpRect.left - dragOffsetX;
        const rawTop = e.clientY - vpRect.top - dragOffsetY;
        nx = clamp((rawLeft - pad) / maxAnchorX, 0, 1);
        ny = clamp((rawTop - pad) / maxAnchorY, 0, 1);
        const info = computeAndApply({ animateAll: false, allowFlipAnim: true });
        if (info && info.flipped) {
          ctx.emit(`edge-aware-anchor → collision flip (${info.statusText})`);
        }
      }

      function endDrag(e) {
        if (!dragging) return;
        dragging = false;
        anchor.classList.remove("is-dragging");
        if (pointerId !== null) {
          try { anchor.releasePointerCapture(pointerId); } catch (_) {}
        }
        pointerId = null;
        const info = computeAndApply({ animateAll: false, allowFlipAnim: false });
        if (info && e && e.type === "pointerup") {
          ctx.emit(`edge-aware-anchor → dropped (${info.statusText}, caret ${info.caretX}px)`);
        }
      }

      function onAnchorKeydown(e) {
        const step = e.shiftKey ? 0.18 : 0.08;
        let moved = false;
        if (e.key === "ArrowLeft") { nx = clamp(nx - step, 0, 1); moved = true; }
        else if (e.key === "ArrowRight") { nx = clamp(nx + step, 0, 1); moved = true; }
        else if (e.key === "ArrowUp") { ny = clamp(ny - step, 0, 1); moved = true; }
        else if (e.key === "ArrowDown") { ny = clamp(ny + step, 0, 1); moved = true; }
        if (!moved) return;
        e.preventDefault();
        syncPresetButtons(null);
        const info = computeAndApply({ animateAll: true, allowFlipAnim: true });
        if (info) {
          ctx.emit(`edge-aware-anchor → nudge (${info.statusText})`);
        }
      }

      anchor.addEventListener("pointerdown", onPointerDown);
      anchor.addEventListener("pointermove", onPointerMove);
      anchor.addEventListener("pointerup", endDrag);
      anchor.addEventListener("pointercancel", endDrag);
      anchor.addEventListener("keydown", onAnchorKeydown);

      presetBtns.forEach((btn) => {
        btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
      });

      const rafId = requestAnimationFrame(() => computeAndApply({ animateAll: false, allowFlipAnim: false }));
      let ro = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => computeAndApply({ animateAll: false, allowFlipAnim: false }));
        ro.observe(vp);
      }

      ctx.onCleanup(() => {
        cancelAnimationFrame(rafId);
        if (ro) ro.disconnect();
        anchor.removeEventListener("pointerdown", onPointerDown);
        anchor.removeEventListener("pointermove", onPointerMove);
        anchor.removeEventListener("pointerup", endDrag);
        anchor.removeEventListener("pointercancel", endDrag);
        anchor.removeEventListener("keydown", onAnchorKeydown);
      });

      return {
        target: root,
        applyVar(name, val) {
          root.style.setProperty(name, val);
          if (name === "--s-offset" || name === "--s-pad") {
            computeAndApply({ animateAll: true, allowFlipAnim: true });
          }
        },
        trigger() {
          const curIdx = CYCLE.indexOf(activePreset);
          const nextKey = CYCLE[(curIdx + 1) % CYCLE.length];
          applyPreset(nextKey);
        }
      };
    }
  });

  /* ==========================================================================
   * 17. Live Step Handoff
   * ========================================================================== */
  reg.register({
    id: "live-step-handoff",
    title: "Live Step Handoff",
    category: "Feedback",
    tagline: "Calm progressive task handoff across running, approval, verification, and failure recovery with live scroll-anchor preservation.",
    specLabel: "220ms · scroll-anchor lock",
    hint: "Approve to observe honest Executing verification, interrupt mid-flight with Stop or Reject, or scroll down and click Inject Update to test zero jump anchoring.",
    triggers: "Approve / Reject / Stop / Retry / Inject",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Handoff Duration", type: "range", min: 120, max: 420, step: 20, unit: "ms", value: 220 },
      { key: "--s-exec-ms", label: "Simulated Verify Delay", type: "range", min: 300, max: 1400, step: 100, unit: "ms", value: 650 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Clicking Approve enters a genuine Executing and Verifying state rather than faking instant completion. Injecting updates or expanding details measures the first visible reading row before mutation and compensates scrollTop so reading position stays locked.",
    useWhen: [
      "AI agent execution threads with human approval gates and asynchronous verification.",
      "CI/CD release pipelines where approvals must transition honestly through deployment checks.",
      "Multi-stage batch imports or migrations that support failure inspection, in-place retry, and cancellation."
    ],
    avoidWhen: [
      "Static FAQ lists or passive disclosures where accordion-disclosure is sufficient.",
      "Synchronous local form toggles that complete immediately without verification.",
      "Transient corner notifications better suited to toast-stack."
    ],
    scenarios: [
      "Agent tool execution pausing for file-patch approval, entering verification, and settling cleanly without shifting the reader's scroll position.",
      "Release gate workflow allowing operators to halt an in-flight verification step cleanly via Stop.",
      "Background schema migration handling a failed check with in-place Retry while historical checkpoints stay readable below."
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseUnitNum(p["--s-dur"], 220), 120, 420);
      const execMs = clamp(parseUnitNum(p["--s-exec-ms"], 650), 300, 1400);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="lsh-demo" id="live-step-handoff-demo">
  <div class="lsh-bar">
    <button type="button" class="lsh-toggle" data-anchor-toggle aria-pressed="true">Preserve Scroll Anchor</button>
    <button type="button" class="lsh-btn" data-inject>Inject Update</button>
  </div>
  <div class="lsh-thread" data-thread>
    <div class="lsh-updates" data-updates>
      <div class="lsh-row"><span>1. Audited token contrast pairs</span><span>done</span></div>
    </div>
    <div class="lsh-card" data-card data-state="approval" data-anchor-item>
      <div class="lsh-head"><strong data-title>Apply CSS token patch</strong><span class="lsh-badge" data-badge>Awaiting Approval</span></div>
      <p class="lsh-summary" data-summary>3 files staged · reversible update</p>
      <div class="lsh-actions" data-actions></div>
    </div>
    <div class="lsh-row" data-anchor-item><span>Checkpoint A · Contrast >= 4.5:1</span><span>ok</span></div>
    <div class="lsh-row" data-anchor-item><span>Checkpoint B · Scroll here &amp; inject</span><span>anchor</span></div>
    <div class="lsh-row" data-anchor-item><span>Checkpoint C · Reduced motion safe</span><span>ok</span></div>
  </div>
</div>`;

      const css = `.lsh-demo { --s-dur: ${dur}ms; --s-exec-ms: ${execMs}ms; --s-ease: ${ease}; width: 100%; max-width: 420px; display: flex; flex-direction: column; gap: 8px; font-family: Inter, system-ui, sans-serif; }
.lsh-bar { display: flex; justify-content: space-between; gap: 8px; }
.lsh-toggle, .lsh-btn { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(20, 22, 26, 0.2); background: #fff; font-size: 12px; cursor: pointer; }
.lsh-toggle[aria-pressed="true"] { border-color: #0a7c56; color: #0a7c56; background: rgba(10, 124, 86, 0.1); }
.lsh-thread { height: 220px; overflow-y: auto; overflow-anchor: none; border-radius: 12px; border: 1px solid rgba(20, 22, 26, 0.14); background: #fff; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
.lsh-updates { display: flex; flex-direction: column; gap: 6px; }
.lsh-row { display: flex; justify-content: space-between; padding: 6px 9px; border-radius: 8px; background: #f6f5f1; font-size: 12px; color: #4b505b; }
.lsh-card { padding: 10px; border-radius: 10px; border: 1px solid rgba(20, 22, 26, 0.2); display: flex; flex-direction: column; gap: 6px; transition: border-color var(--s-dur) var(--s-ease); }
.lsh-card[data-state="approval"] { border-color: #a15307; }
.lsh-card[data-state="executing"], .lsh-card[data-state="running"] { border-color: #2257f2; }
.lsh-card[data-state="completed"] { border-color: #0a7c56; }
.lsh-card[data-state="failed"] { border-color: #c81e1e; }
.lsh-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12.5px; }
.lsh-badge { font: 600 10.5px ui-monospace, monospace; padding: 2px 7px; border-radius: 99px; background: #efeee8; }
.lsh-summary { margin: 0; font-size: 12px; color: #4b505b; }
.lsh-actions { display: flex; gap: 6px; }
@media (prefers-reduced-motion: reduce) { .lsh-card { transition-duration: 0.01ms !important; } }`;

      const js = `(function () {
  const root = document.getElementById("live-step-handoff-demo");
  if (!root) return;
  const thread = root.querySelector("[data-thread]");
  const updates = root.querySelector("[data-updates]");
  const card = root.querySelector("[data-card]");
  const badge = root.querySelector("[data-badge]");
  const summary = root.querySelector("[data-summary]");
  const actions = root.querySelector("[data-actions]");
  const toggle = root.querySelector("[data-anchor-toggle]");
  let preserve = true;
  let timer = null;
  let seq = 1;

  function mutateAnchored(fn) {
    const tRect = thread.getBoundingClientRect();
    const items = Array.from(thread.querySelectorAll("[data-anchor-item]"));
    const anchor = items.find((el) => el.getBoundingClientRect().top >= tRect.top - 4) || card;
    const before = anchor.getBoundingClientRect().top - tRect.top;
    fn();
    const delta = Math.round(anchor.getBoundingClientRect().top - tRect.top - before);
    if (preserve && delta !== 0) thread.scrollTop += delta;
  }

  function setState(next) {
    clearTimeout(timer);
    card.dataset.state = next;
    if (next === "approval") {
      badge.textContent = "Awaiting Approval";
      summary.textContent = "3 files staged · reversible update";
      actions.innerHTML = '<button type="button" class="lsh-btn" data-act="approve">Approve</button><button type="button" class="lsh-btn" data-act="reject">Reject</button>';
    } else if (next === "executing") {
      badge.textContent = "Executing…";
      summary.textContent = "Applying approved patch & verifying…";
      actions.innerHTML = '<button type="button" class="lsh-btn" data-act="stop">Stop</button>';
      timer = setTimeout(() => setState("completed"), ${execMs});
    } else if (next === "completed") {
      badge.textContent = "Completed";
      summary.textContent = "Verified · 0 contrast regressions";
      actions.innerHTML = '<button type="button" class="lsh-btn" data-act="reset">Run Again</button>';
    } else {
      badge.textContent = "Stopped";
      summary.textContent = "Interrupted cleanly · no edits written";
      actions.innerHTML = '<button type="button" class="lsh-btn" data-act="reset">Restart</button>';
    }
  }

  actions.addEventListener("click", (e) => {
    const act = e.target && e.target.dataset && e.target.dataset.act;
    if (act === "approve") setState("executing");
    else if (act === "reject" || act === "stop") setState("stopped");
    else if (act === "reset") setState("approval");
  });
  toggle.addEventListener("click", () => {
    preserve = !preserve;
    toggle.setAttribute("aria-pressed", String(preserve));
  });
  root.querySelector("[data-inject]").addEventListener("click", () => {
    mutateAnchored(() => {
      seq += 1;
      const row = document.createElement("div");
      row.className = "lsh-row";
      row.innerHTML = "<span>Update #" + seq + " · Synced live telemetry</span><span>live</span>";
      updates.appendChild(row);
    });
  });
  setState("approval");
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-lsh-root" data-target>
          <div class="st-lsh-toolbar">
            <button type="button" class="st-lsh-toggle" data-anchor-toggle aria-pressed="true">
              <span class="st-lsh-toggle-dot" aria-hidden="true"></span>
              <span>Preserve Scroll Anchor</span>
            </button>
            <div class="st-lsh-toolbar-right">
              <span class="st-lsh-delta" data-delta aria-live="polite">Δ0px</span>
              <button type="button" class="st-lsh-inject-btn" data-inject>Inject Update</button>
            </div>
          </div>
          <div class="st-lsh-thread" data-thread tabindex="0" aria-label="Scrollable task handoff thread">
            <div class="st-lsh-updates" data-updates>
              <div class="st-lsh-row">
                <span>1. Audited 24 semantic token pairs</span>
                <span class="st-lsh-row-tag">done</span>
              </div>
            </div>

            <div class="st-lsh-card" data-card data-state="approval" data-anchor-item>
              <div class="st-lsh-head">
                <div class="st-lsh-title-group">
                  <span class="st-lsh-glyph" data-glyph aria-hidden="true"></span>
                  <span class="st-lsh-title" data-title>Apply CSS token patch</span>
                </div>
                <span class="st-lsh-badge" data-badge role="status" aria-live="polite">Approval</span>
              </div>
              <p class="st-lsh-summary" data-summary>3 stylesheets staged · reversible patch</p>
              <div class="st-lsh-progress" data-progress hidden>
                <div class="st-lsh-progress-fill" data-progress-fill></div>
              </div>
              <div class="st-lsh-details" data-details>
                <div class="st-lsh-details-inner">
                  <div class="st-lsh-details-box">
                    + --ml-color-elevated: #252a36<br/>
                    + verify: contrast &gt;= 4.5:1 (22/22)
                  </div>
                </div>
              </div>
              <div class="st-lsh-actions">
                <div class="st-lsh-action-group" data-actions></div>
                <button type="button" class="st-lsh-btn is-ghost" data-details-btn aria-expanded="false">Details</button>
              </div>
            </div>

            <div class="st-lsh-row" data-anchor-item>
              <span>Checkpoint A · Dark surface parity</span>
              <span class="st-lsh-row-tag">pass</span>
            </div>
            <div class="st-lsh-row st-lsh-anchor-row" data-anchor-item>
              <span>Reading Anchor · Scroll here &amp; Inject</span>
              <span class="st-lsh-row-tag">lock</span>
            </div>
            <div class="st-lsh-row" data-anchor-item>
              <span>Checkpoint B · Reduced-motion guard</span>
              <span class="st-lsh-row-tag">pass</span>
            </div>
            <div class="st-lsh-row" data-anchor-item>
              <span>Checkpoint C · Cleanup listeners</span>
              <span class="st-lsh-row-tag">pass</span>
            </div>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-target]");
      const thread = root.querySelector("[data-thread]");
      const updates = root.querySelector("[data-updates]");
      const card = root.querySelector("[data-card]");
      const glyphEl = root.querySelector("[data-glyph]");
      const titleEl = root.querySelector("[data-title]");
      const badgeEl = root.querySelector("[data-badge]");
      const summaryEl = root.querySelector("[data-summary]");
      const progressWrap = root.querySelector("[data-progress]");
      const progressFill = root.querySelector("[data-progress-fill]");
      const detailsWrap = root.querySelector("[data-details]");
      const detailsBtn = root.querySelector("[data-details-btn]");
      const actionsWrap = root.querySelector("[data-actions]");
      const anchorToggle = root.querySelector("[data-anchor-toggle]");
      const deltaEl = root.querySelector("[data-delta]");
      const injectBtn = root.querySelector("[data-inject]");

      const GLYPHS = {
        spinner: `<svg class="st-lsh-spin" width="11" height="11" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.2" stroke="currentColor" stroke-opacity="0.28" stroke-width="1.6"/><path d="M10.2 6A4.2 4.2 0 0 0 6 1.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
        gate: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 3v3.5M6 9h.01"/></svg>`,
        check: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.3L4.9 8.7L9.5 3.6"/></svg>`,
        fail: `<svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5"/></svg>`,
        stop: `<svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor"><rect x="3" y="3" width="6" height="6" rx="1.2"/></svg>`
      };

      const UPDATE_NOTES = [
        "Synced light/dark token diff",
        "Checked focus-visible contrast",
        "Measured scroll container offset",
        "Verified timer teardown queue",
        "Snapshotted pre-apply state"
      ];

      let state = "approval";
      let preserveAnchor = true;
      let detailsOpen = false;
      let updateSeq = 1;
      let pendingTimer = null;
      let runGen = 0;

      function cancelPending() {
        runGen += 1;
        if (pendingTimer !== null) {
          ctx.clearTimeout(pendingTimer);
          pendingTimer = null;
        }
      }

      function setDeltaStatus(text, tone) {
        deltaEl.textContent = text;
        deltaEl.classList.toggle("is-locked", tone === "locked");
        deltaEl.classList.toggle("is-jumped", tone === "jumped");
      }

      function pickVisibleAnchor() {
        const tRect = thread.getBoundingClientRect();
        const items = Array.from(thread.querySelectorAll("[data-anchor-item]"));
        for (let i = 0; i < items.length; i++) {
          const r = items[i].getBoundingClientRect();
          if (r.bottom > tRect.top + 6 && r.top >= tRect.top - 10) {
            return items[i];
          }
        }
        return card;
      }

      function mutateWithScrollAnchor(mutateFn, reason) {
        const anchorEl = pickVisibleAnchor();
        const tTop = thread.getBoundingClientRect().top;
        const beforeRel = anchorEl ? anchorEl.getBoundingClientRect().top - tTop : 0;

        mutateFn();

        if (!anchorEl) return;
        const rawDelta = Math.round(anchorEl.getBoundingClientRect().top - tTop - beforeRel);
        if (rawDelta === 0) {
          setDeltaStatus("Δ0px", "locked");
          ctx.emit(`live-step-handoff → ${reason} (Δ0px)`);
          return;
        }

        if (preserveAnchor) {
          thread.scrollTop += rawDelta;
          const afterLocked = Math.round(anchorEl.getBoundingClientRect().top - tTop - beforeRel);
          setDeltaStatus(`Δ${afterLocked}px`, "locked");
          ctx.emit(`live-step-handoff → ${reason} (compensated ${rawDelta > 0 ? "+" : ""}${rawDelta}px → Δ${afterLocked}px)`);
        } else {
          setDeltaStatus(`${rawDelta > 0 ? "+" : ""}${rawDelta}px`, "jumped");
          ctx.emit(`live-step-handoff → ${reason} (anchor off: jumped ${rawDelta > 0 ? "+" : ""}${rawDelta}px)`);
        }
      }

      function getVerifyDelayMs() {
        const base = clamp(readCssNum(root, "--s-exec-ms", 650), 200, 2000);
        return Math.round(base * readSpeed(root));
      }

      function renderState(nextState, opts) {
        const cfg = opts || {};
        cancelPending();
        const myGen = runGen;
        state = nextState;
        card.dataset.state = state;

        progressWrap.hidden = state !== "executing";
        progressFill.classList.remove("is-active");

        if (state === "running") {
          glyphEl.innerHTML = GLYPHS.spinner;
          titleEl.textContent = "Prepare token migration";
          badgeEl.textContent = "Running";
          summaryEl.textContent = "Scanning 3 stylesheets before patch gate…";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn is-danger" data-act="stop">Stop</button>
            <button type="button" class="st-lsh-btn" data-act="to-approval">Request Approval</button>
          `;
          if (cfg.autoAdvance) {
            const delay = Math.round(getVerifyDelayMs() * 0.75);
            pendingTimer = ctx.setTimeout(() => {
              if (myGen !== runGen) return;
              pendingTimer = null;
              renderState("approval", { emitReason: "ready for approval" });
            }, delay);
          }
        } else if (state === "approval") {
          glyphEl.innerHTML = GLYPHS.gate;
          titleEl.textContent = "Apply CSS token patch";
          badgeEl.textContent = "Approval";
          summaryEl.textContent = "3 files staged · Approve enters verification";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn is-primary" data-act="approve">Approve</button>
            <button type="button" class="st-lsh-btn" data-act="reject">Reject</button>
          `;
        } else if (state === "executing") {
          glyphEl.innerHTML = GLYPHS.spinner;
          titleEl.textContent = "Executing approved change";
          badgeEl.textContent = "Executing…";
          summaryEl.textContent = "Writing patch & verifying contrast checks…";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn is-danger" data-act="stop">Stop</button>
            <button type="button" class="st-lsh-btn" data-act="fail">Simulate Fail</button>
          `;
          void progressFill.offsetWidth;
          progressFill.classList.add("is-active");

          const delay = getVerifyDelayMs();
          pendingTimer = ctx.setTimeout(() => {
            if (myGen !== runGen) return;
            pendingTimer = null;
            renderState("completed", { emitReason: `verified after ${delay}ms` });
          }, delay);
        } else if (state === "completed") {
          glyphEl.innerHTML = GLYPHS.check;
          titleEl.textContent = "Verified outcome";
          badgeEl.textContent = "Completed";
          summaryEl.textContent = "3/3 checks passed · 0 contrast regressions";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn" data-act="run">Run Again</button>
            <button type="button" class="st-lsh-btn" data-act="fail">Test Failure</button>
          `;
        } else if (state === "failed") {
          glyphEl.innerHTML = GLYPHS.fail;
          titleEl.textContent = "Verification failed";
          badgeEl.textContent = "Failed";
          summaryEl.textContent = "1 dark-mode token mismatch · patch rolled back";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn is-primary" data-act="retry">Retry</button>
            <button type="button" class="st-lsh-btn" data-act="to-approval">Reset</button>
          `;
        } else {
          const isRejected = cfg.reason === "rejected";
          glyphEl.innerHTML = GLYPHS.stop;
          titleEl.textContent = isRejected ? "Patch rejected" : "Stopped mid-flight";
          badgeEl.textContent = isRejected ? "Rejected" : "Stopped";
          summaryEl.textContent = isRejected
            ? "Queued approval dismissed · no files modified"
            : "Pending timers cancelled · safe idle state";
          actionsWrap.innerHTML = `
            <button type="button" class="st-lsh-btn" data-act="run">Restart</button>
          `;
        }

        if (cfg.emitReason) {
          ctx.emit(`live-step-handoff → ${state} (${cfg.emitReason})`);
        }
      }

      actionsWrap.addEventListener("click", (e) => {
        const btn = e.target && e.target.closest ? e.target.closest("[data-act]") : null;
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === "approve") {
          renderState("executing", { emitReason: "approved → verifying" });
        } else if (act === "reject") {
          renderState("stopped", { reason: "rejected", emitReason: "rejected cleanly" });
        } else if (act === "stop") {
          renderState("stopped", { reason: "stopped", emitReason: "mid-flight timer cancelled" });
        } else if (act === "retry") {
          renderState("executing", { emitReason: "retrying → verifying" });
        } else if (act === "fail") {
          renderState("failed", { emitReason: "failure recovery ready" });
        } else if (act === "to-approval") {
          renderState("approval", { emitReason: "awaiting approval" });
        } else if (act === "run") {
          renderState("running", { autoAdvance: true, emitReason: "started run" });
        }
      });

      detailsBtn.addEventListener("click", () => {
        detailsOpen = !detailsOpen;
        detailsWrap.classList.toggle("is-open", detailsOpen);
        detailsBtn.setAttribute("aria-expanded", String(detailsOpen));
        detailsBtn.textContent = detailsOpen ? "Hide" : "Details";
        ctx.emit(`live-step-handoff → details ${detailsOpen ? "expanded" : "collapsed"}`);
      });

      anchorToggle.addEventListener("click", () => {
        preserveAnchor = !preserveAnchor;
        anchorToggle.setAttribute("aria-pressed", String(preserveAnchor));
        setDeltaStatus(preserveAnchor ? "Δ0px" : "unlocked", preserveAnchor ? "locked" : "jumped");
        ctx.emit(`live-step-handoff → scroll-anchor preservation ${preserveAnchor ? "ON" : "OFF"}`);
      });

      injectBtn.addEventListener("click", () => {
        mutateWithScrollAnchor(() => {
          updateSeq += 1;
          const note = UPDATE_NOTES[(updateSeq - 2) % UPDATE_NOTES.length];
          const row = document.createElement("div");
          row.className = "st-lsh-row is-fresh";
          row.innerHTML = `<span>${updateSeq}. ${note}</span><span class="st-lsh-row-tag">live</span>`;
          updates.appendChild(row);
          while (updates.children.length > 8) {
            updates.firstElementChild.remove();
          }
        }, `injected update #${updateSeq}`);
      });

      ctx.onCleanup(() => {
        cancelPending();
      });

      renderState("approval", {});

      return {
        target: root,
        trigger() {
          if (state === "running") {
            renderState("approval", { emitReason: "trigger → approval" });
          } else if (state === "approval") {
            renderState("executing", { emitReason: "trigger → executing" });
          } else if (state === "executing") {
            renderState("completed", { emitReason: "trigger → completed" });
          } else {
            renderState("running", { autoAdvance: false, emitReason: "trigger → running" });
          }
        }
      };
    }
  });

  /* ==========================================================================
   * 18. Contextual Morph
   * ========================================================================== */
  reg.register({
    id: "contextual-morph",
    title: "Contextual Morph",
    category: "Surfaces",
    tagline: "JS-measured intrinsic surface morph across heterogeneous panels with locked horizontal anchor, clipped cross-fade, and mid-flight retargeting.",
    specLabel: "220ms morph · 120ms fade",
    hint: "Click Toolbar, Preview, Tone, or Undo Chip rapidly (including mid-flight) or use actions inside the floating surface to inspect center-locked morphing.",
    triggers: "Click / Rapid A→B→C retarget / Escape",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Morph Duration", type: "range", min: 120, max: 420, step: 20, unit: "ms", value: 220 },
      { key: "--s-fade-dur", label: "Cross-Fade", type: "range", min: 60, max: 240, step: 20, unit: "ms", value: 120 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Measures each incoming DOM subtree off-layout before animating shell width and height, pins each panel to its fixed intrinsic box inside an overflow-hidden clip to eliminate text-wrap flicker, keeps the horizontal midpoint locked over the anchor tick, and retargets cleanly from live mid-flight geometry.",
    useWhen: [
      "Floating text toolbars that morph in place into rewrite previews, tone pickers, and compact undo chips.",
      "Dynamic status pills that expand smoothly into interactive confirmation or progress panels.",
      "Inline destructive confirmation bars morphing from a single icon button to a two-button prompt."
    ],
    avoidWhen: [
      "Simple fixed two-state card density toggles already covered by adaptive-card.",
      "Standalone dropdown action lists anchored below a button where origin-menu fits better.",
      "Full-page multi-step route navigation covered by page-transition."
    ],
    scenarios: [
      "AI writing toolbar morphing in place above selected prose into a rewrite preview card and collapsing into a Replaced Undo chip.",
      "Inline tone switcher expanding from a compact pill bar and retargeting smoothly when the user switches actions mid-flight.",
      "Compact status capsule morphing across idle, confirm, and reversible undo states without shifting page layout."
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseUnitNum(p["--s-dur"], 220), 120, 420);
      const fadeDur = clamp(parseUnitNum(p["--s-fade-dur"], 120), 60, 240);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="cm-demo" id="contextual-morph-demo">
  <div class="cm-measurer" data-measurer aria-hidden="true"></div>
  <div class="cm-slot">
    <div class="cm-shell" data-shell data-mode="toolbar"></div>
    <div class="cm-tick" aria-hidden="true"></div>
    <div class="cm-size" data-size>center-locked</div>
  </div>
  <div class="cm-modes" role="group" aria-label="Surface modes">
    <button type="button" data-mode-btn="toolbar" aria-pressed="true">Toolbar</button>
    <button type="button" data-mode-btn="preview" aria-pressed="false">Preview</button>
    <button type="button" data-mode-btn="tone" aria-pressed="false">Tone</button>
    <button type="button" data-mode-btn="undo" aria-pressed="false">Undo Chip</button>
  </div>
</div>`;

      const css = `.cm-demo { --s-dur: ${dur}ms; --s-fade-dur: ${fadeDur}ms; --s-ease: ${ease}; position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; font-family: Inter, system-ui, sans-serif; }
.cm-measurer { position: absolute; top: -9999px; left: -9999px; visibility: hidden; pointer-events: none; width: max-content; }
.cm-slot { min-height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 6px; }
.cm-shell { position: relative; overflow: hidden; border-radius: 12px; border: 1px solid rgba(20, 22, 26, 0.22); background: #fff; box-shadow: 0 10px 28px -10px rgba(20, 22, 26, 0.16); transition: width var(--s-dur) var(--s-ease), height var(--s-dur) var(--s-ease), border-radius var(--s-dur) var(--s-ease); }
.cm-shell[data-mode="undo"] { border-radius: 999px; }
.cm-layer { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); opacity: 1; transition: opacity var(--s-fade-dur) cubic-bezier(0, 0, 0.2, 1); }
.cm-layer.is-entering, .cm-layer.is-exiting { opacity: 0; }
.cm-layer.is-exiting { pointer-events: none; }
.cm-tick { width: 2px; height: 8px; border-radius: 99px; background: #2257f2; }
.cm-size { font: 500 11px ui-monospace, monospace; color: #5f6572; font-variant-numeric: tabular-nums; }
.cm-modes { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.cm-modes button { height: 28px; padding: 0 10px; border-radius: 99px; border: 1px solid rgba(20, 22, 26, 0.18); background: #fff; font-size: 12px; cursor: pointer; }
.cm-modes button[aria-pressed="true"] { background: #14161a; color: #fff; border-color: #14161a; }
@media (prefers-reduced-motion: reduce) { .cm-shell, .cm-layer { transition-duration: 0.01ms !important; } }`;

      const js = `(function () {
  const root = document.getElementById("contextual-morph-demo");
  if (!root) return;
  const measurer = root.querySelector("[data-measurer]");
  const shell = root.querySelector("[data-shell]");
  const sizeEl = root.querySelector("[data-size]");
  const btns = Array.from(root.querySelectorAll("[data-mode-btn]"));
  const PANELS = {
    toolbar: '<div style="display:inline-flex;gap:6px;padding:6px;white-space:nowrap;font-size:12px;"><strong>Rewrite</strong><span>·</span><span>Tone</span><span>·</span><span>Shorten</span></div>',
    preview: '<div style="width:258px;padding:10px 12px;font-size:12px;line-height:1.4;"><div style="font:600 10px monospace;color:#2257f2;margin-bottom:4px;">PREVIEW · CONCISE</div><div>Keep clear intent while trimming filler words.</div></div>',
    tone: '<div style="width:224px;padding:10px;font-size:12px;"><div style="font:600 10px monospace;color:#5f6572;margin-bottom:6px;">TONE</div><div style="display:flex;gap:6px;"><span>Direct</span><span>Warm</span><span>Editorial</span></div></div>',
    undo: '<div style="display:inline-flex;align-items:center;gap:8px;padding:6px 12px;white-space:nowrap;font-size:12px;"><span>Replaced</span><strong>Undo</strong></div>'
  };
  let timer = null;
  function morph(mode, instant) {
    clearTimeout(timer);
    measurer.innerHTML = PANELS[mode];
    const r = measurer.firstElementChild.getBoundingClientRect();
    const w = Math.ceil(r.width);
    const h = Math.ceil(r.height);
    measurer.innerHTML = "";
    const cur = shell.getBoundingClientRect();
    if (!instant) {
      shell.querySelectorAll(".cm-layer.is-exiting").forEach((el) => el.remove());
      shell.style.transition = "none";
      shell.style.width = cur.width.toFixed(1) + "px";
      shell.style.height = cur.height.toFixed(1) + "px";
      void shell.offsetWidth;
      shell.querySelectorAll(".cm-layer").forEach((el) => el.classList.add("is-exiting"));
    } else {
      shell.innerHTML = "";
      shell.style.transition = "none";
    }
    const layer = document.createElement("div");
    layer.className = instant ? "cm-layer" : "cm-layer is-entering";
    layer.style.width = w + "px";
    layer.style.height = h + "px";
    layer.innerHTML = PANELS[mode];
    shell.appendChild(layer);
    void layer.offsetWidth;
    shell.dataset.mode = mode;
    if (!instant) shell.style.transition = "";
    shell.style.width = (w + 2) + "px";
    shell.style.height = (h + 2) + "px";
    layer.classList.remove("is-entering");
    if (instant) { void shell.offsetWidth; shell.style.transition = ""; }
    sizeEl.textContent = (w + 2) + "×" + (h + 2) + " · center-locked";
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modeBtn === mode)));
    timer = setTimeout(() => { shell.querySelectorAll(".cm-layer.is-exiting").forEach((el) => el.remove()); }, ${Math.max(dur, fadeDur) + 40});
  }
  btns.forEach((b) => b.addEventListener("click", () => morph(b.dataset.modeBtn, false)));
  requestAnimationFrame(() => morph("toolbar", true));
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-cm-root" data-target>
          <div class="st-cm-measurer" data-measurer aria-hidden="true"></div>
          <div class="st-cm-stage-slot">
            <div class="st-cm-shell" data-shell data-mode="toolbar" aria-live="polite"></div>
            <div class="st-cm-anchor-guide">
              <span class="st-cm-tick" aria-hidden="true"></span>
              <span class="st-cm-selection-pill" data-size>center-locked</span>
            </div>
          </div>
          <div class="st-cm-controls" role="group" aria-label="Contextual morph states">
            <button type="button" class="st-cm-mode-btn" data-mode="toolbar" aria-pressed="true">Toolbar</button>
            <button type="button" class="st-cm-mode-btn" data-mode="preview" aria-pressed="false">Preview</button>
            <button type="button" class="st-cm-mode-btn" data-mode="tone" aria-pressed="false">Tone</button>
            <button type="button" class="st-cm-mode-btn" data-mode="undo" aria-pressed="false">Undo Chip</button>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-target]");
      const measurer = root.querySelector("[data-measurer]");
      const shell = root.querySelector("[data-shell]");
      const sizeEl = root.querySelector("[data-size]");
      const modeBtns = Array.from(root.querySelectorAll(".st-cm-mode-btn"));

      const TONE_COPY = {
        Concise: "Keep clear intent while cutting extra phrasing.",
        Direct: "State the recommendation first and drop hedges.",
        Warm: "Share the update clearly with a collaborative note.",
        Editorial: "Tighten cadence so every sentence earns its space."
      };

      const TRIGGER_CYCLE = ["toolbar", "preview", "undo"];
      let activeMode = "toolbar";
      let activeTone = "Concise";
      let isMorphing = false;
      let settleTimer = null;

      function buildPanelHtml(mode) {
        if (mode === "toolbar") {
          return `
            <div class="st-cm-panel-bar">
              <button type="button" class="st-cm-action is-accent" data-go="preview">Rewrite</button>
              <span class="st-cm-sep" aria-hidden="true"></span>
              <button type="button" class="st-cm-action" data-go="tone">Tone</button>
              <button type="button" class="st-cm-action" data-go="preview" data-tone="Concise">Shorten</button>
            </div>
          `;
        }
        if (mode === "preview") {
          const text = TONE_COPY[activeTone] || TONE_COPY.Concise;
          return `
            <div class="st-cm-panel-preview">
              <div class="st-cm-preview-head">
                <span class="st-cm-eyebrow">Preview · ${activeTone}</span>
                <button type="button" class="st-cm-mini-btn" data-go="tone">Tone</button>
              </div>
              <p class="st-cm-preview-text">${text}</p>
              <div class="st-cm-preview-foot">
                <button type="button" class="st-cm-mini-btn" data-go="toolbar">Discard</button>
                <button type="button" class="st-cm-mini-btn is-primary" data-go="undo">Replace</button>
              </div>
            </div>
          `;
        }
        if (mode === "tone") {
          return `
            <div class="st-cm-panel-tone">
              <div class="st-cm-preview-head">
                <span class="st-cm-eyebrow">Rewrite Tone</span>
                <button type="button" class="st-cm-mini-btn" data-go="toolbar" aria-label="Back to toolbar">Back</button>
              </div>
              <div class="st-cm-tone-grid">
                <button type="button" class="st-cm-tone-chip" data-go="preview" data-tone="Direct">Direct</button>
                <button type="button" class="st-cm-tone-chip" data-go="preview" data-tone="Warm">Warm</button>
                <button type="button" class="st-cm-tone-chip" data-go="preview" data-tone="Editorial">Editorial</button>
              </div>
            </div>
          `;
        }
        return `
          <div class="st-cm-panel-undo">
            <span class="st-cm-undo-dot" aria-hidden="true"></span>
            <span>Replaced</span>
            <button type="button" class="st-cm-undo-link" data-go="toolbar">Undo</button>
          </div>
        `;
      }

      function measurePanel(mode) {
        measurer.innerHTML = buildPanelHtml(mode);
        const child = measurer.firstElementChild;
        const rect = child ? child.getBoundingClientRect() : { width: 180, height: 38 };
        const w = Math.ceil(rect.width);
        const h = Math.ceil(rect.height);
        measurer.innerHTML = "";
        return { w, h };
      }

      function syncModeButtons(mode) {
        modeBtns.forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.dataset.mode === mode));
        });
      }

      function morphTo(nextMode, opts) {
        const cfg = opts || {};
        if (nextMode === activeMode && !cfg.force && !cfg.instant) return;

        const wasInFlight = isMorphing;
        const prevMode = activeMode;
        if (settleTimer !== null) {
          ctx.clearTimeout(settleTimer);
          settleTimer = null;
        }

        const measured = measurePanel(nextMode);
        const targetW = measured.w + 2;
        const targetH = measured.h + 2;
        const reduced = ctx.isReducedMotion();
        const instant = Boolean(cfg.instant) || reduced;

        const curRect = shell.getBoundingClientRect();

        if (instant) {
          shell.innerHTML = "";
          const layer = document.createElement("div");
          layer.className = "st-cm-layer";
          layer.style.width = `${measured.w}px`;
          layer.style.height = `${measured.h}px`;
          layer.innerHTML = buildPanelHtml(nextMode);
          shell.appendChild(layer);

          shell.style.transition = "none";
          shell.dataset.mode = nextMode;
          shell.style.width = `${targetW}px`;
          shell.style.height = `${targetH}px`;
          void shell.offsetWidth;
          shell.style.transition = "";
          isMorphing = false;
        } else {
          // Prune previously fading layers before starting a retargeted cross-fade
          shell.querySelectorAll(".st-cm-layer.is-exiting").forEach((el) => el.remove());

          const startW = curRect.width > 0 ? curRect.width : targetW;
          const startH = curRect.height > 0 ? curRect.height : targetH;

          shell.style.transition = "none";
          shell.style.width = `${startW.toFixed(1)}px`;
          shell.style.height = `${startH.toFixed(1)}px`;
          void shell.offsetWidth;

          shell.querySelectorAll(".st-cm-layer").forEach((el) => el.classList.add("is-exiting"));

          const incoming = document.createElement("div");
          incoming.className = "st-cm-layer is-entering";
          incoming.style.width = `${measured.w}px`;
          incoming.style.height = `${measured.h}px`;
          incoming.innerHTML = buildPanelHtml(nextMode);
          shell.appendChild(incoming);
          void incoming.offsetWidth;

          shell.style.transition = "";
          shell.dataset.mode = nextMode;
          shell.style.width = `${targetW}px`;
          shell.style.height = `${targetH}px`;
          incoming.classList.remove("is-entering");

          isMorphing = true;
          const dur = clamp(readCssNum(root, "--s-dur", 220), 60, 600);
          const fadeDur = clamp(readCssNum(root, "--s-fade-dur", 120), 40, 400);
          const waitMs = Math.round(Math.max(dur, fadeDur) * readSpeed(root)) + 45;
          settleTimer = ctx.setTimeout(() => {
            shell.querySelectorAll(".st-cm-layer.is-exiting").forEach((el) => el.remove());
            isMorphing = false;
            settleTimer = null;
          }, waitMs);
        }

        activeMode = nextMode;
        syncModeButtons(nextMode);
        sizeEl.textContent = `${targetW}×${targetH} · center-locked`;

        if (!cfg.silent) {
          const note = wasInFlight ? " (mid-flight retarget)" : reduced ? " (reduced motion)" : "";
          ctx.emit(`contextual-morph → ${prevMode} → ${nextMode} (${targetW}×${targetH})${note}`);
        }
      }

      shell.addEventListener("click", (e) => {
        const triggerEl = e.target && e.target.closest ? e.target.closest("[data-go]") : null;
        if (!triggerEl) return;
        const nextMode = triggerEl.dataset.go;
        if (triggerEl.dataset.tone) {
          activeTone = triggerEl.dataset.tone;
        }
        morphTo(nextMode, { force: Boolean(triggerEl.dataset.tone) });
      });

      modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          morphTo(btn.dataset.mode, { force: false });
        });
      });

      function onKeydown(e) {
        if (e.key === "Escape" && activeMode !== "toolbar" && root.contains(document.activeElement)) {
          e.preventDefault();
          morphTo("toolbar", { force: false });
        }
      }

      document.addEventListener("keydown", onKeydown);
      const rafId = requestAnimationFrame(() => morphTo("toolbar", { instant: true, silent: true }));

      ctx.onCleanup(() => {
        cancelAnimationFrame(rafId);
        document.removeEventListener("keydown", onKeydown);
        if (settleTimer !== null) {
          ctx.clearTimeout(settleTimer);
          settleTimer = null;
        }
      });

      return {
        target: root,
        trigger() {
          const idx = TRIGGER_CYCLE.indexOf(activeMode);
          const nextMode = idx === -1 ? "preview" : TRIGGER_CYCLE[(idx + 1) % TRIGGER_CYCLE.length];
          morphTo(nextMode, { force: false });
        }
      };
    }
  });
})();
