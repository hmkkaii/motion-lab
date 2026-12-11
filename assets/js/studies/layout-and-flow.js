/* Motion Lab Studies — Wave 1B Group A (auto-grow-input, attachment-reflow, command-selection) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  let uidCounter = 0;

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

  function readCssString(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    return raw || fallback;
  }

  function getSpeedMultiplier(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ==========================================================================
   * 13. Auto-Grow Input (Surfaces)
   * ========================================================================== */
  reg.register({
    id: "auto-grow-input",
    title: "Auto-Grow Input",
    category: "Surfaces",
    tagline: "Continuous mirror-measured height interpolation that clamps at max lines and hands off smoothly to internal scrolling.",
    specLabel: "180ms · scroll handoff",
    hint: "Type directly or click presets to inspect mirror-measured growth, max-line clamping, internal scroll handoff, and mid-flight retargeting.",
    triggers: "Input / Paste / Preset / ResizeObserver",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Duration", type: "range", min: 100, max: 420, step: 20, unit: "ms", value: 180 },
      { key: "--s-max-lines", label: "Max Visible Lines", type: "range", min: 2, max: 6, step: 1, unit: "", value: 4 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Measures intrinsic text height from an off-layout mirror clone instead of snapping textarea height to auto, preserving caret position and enabling clean mid-flight retargeting before handing off to overflow-y auto at the line cap.",
    useWhen: [
      "Chat composers and AI prompt inputs that start compact and expand naturally across multiple lines",
      "Inline comment boxes and issue note fields that must cap vertical growth to protect surrounding context",
      "Responsive editors whose text wraps dynamically when sidebars or split panes resize"
    ],
    avoidWhen: [
      "Single-line search fields or form inputs aligned to a rigid horizontal grid",
      "Full-page code or document editors that already own a fixed viewport height"
    ],
    scenarios: [
      "AI chat composer expanding from 1 line to 4 lines before activating internal scroll",
      "Collaborative PR inline comment field adapting to pasted stack traces without page jump",
      "Support ticket reply box handling rapid clear and re-paste interruptions"
    ],
    getExportCode(params) {
      const p = params || {};
      const durNum = clamp(parseFloat(p["--s-dur"]) || 180, 100, 420);
      const maxLines = clamp(Math.round(parseFloat(p["--s-max-lines"]) || 4), 2, 6);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="ag-demo" id="auto-grow-demo">
  <div class="ag-head">
    <label class="ag-label" for="ag-textarea">Prompt Input</label>
    <span class="ag-readout" data-readout>36px · auto</span>
  </div>
  <div class="ag-frame">
    <div class="ag-clip" data-clip>
      <div class="ag-mirror" data-mirror aria-hidden="true"></div>
      <textarea id="ag-textarea" class="ag-textarea" data-ta rows="1" placeholder="Type or paste multi-line text..."></textarea>
    </div>
  </div>
  <div class="ag-actions">
    <button type="button" class="ag-btn" data-preset="one">1 Line</button>
    <button type="button" class="ag-btn" data-preset="four">Paste 4 Lines</button>
    <button type="button" class="ag-btn" data-preset="eight">Overflow 8 Lines</button>
    <button type="button" class="ag-btn" data-preset="clear">Clear</button>
  </div>
</div>`;

      const css = `.ag-demo {
  --s-dur: ${durNum}ms;
  --s-max-lines: ${maxLines};
  --s-ease: ${ease};
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ag-head { display: flex; justify-content: space-between; align-items: center; }
.ag-label { font-size: 12px; font-weight: 600; color: #4b505b; }
.ag-readout {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(20, 22, 26, 0.14);
  background: #ffffff;
  color: #4b505b;
}
.ag-readout.is-scrolling { background: rgba(34, 87, 242, 0.10); color: #2257f2; border-color: rgba(34, 87, 242, 0.25); }
.ag-frame {
  padding: 5px 10px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid rgba(20, 22, 26, 0.20);
}
.ag-frame:focus-within { border-color: #2257f2; box-shadow: 0 0 0 2px rgba(34, 87, 242, 0.20); }
.ag-clip {
  position: relative;
  height: 36px;
  overflow: hidden;
  transition: height var(--s-dur) var(--s-ease);
}
.ag-textarea, .ag-mirror {
  display: block;
  width: 100%;
  margin: 0;
  padding: 8px 0;
  border: 0;
  font: 400 13px/20px inherit;
  white-space: pre-wrap;
  word-wrap: break-word;
}
.ag-textarea { height: 100%; resize: none; outline: none; background: transparent; color: #14161a; overflow-y: hidden; }
.ag-textarea.is-scrolling { overflow-y: auto; }
.ag-mirror { position: absolute; inset: 0 0 auto 0; visibility: hidden; pointer-events: none; z-index: -1; }
.ag-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.ag-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(20, 22, 26, 0.18);
  background: #ffffff;
  color: #14161a;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
@media (prefers-reduced-motion: reduce) {
  .ag-clip { transition-duration: 0ms !important; }
}`;

      const js = `(function () {
  const root = document.getElementById("auto-grow-demo");
  const clip = root.querySelector("[data-clip]");
  const mirror = root.querySelector("[data-mirror]");
  const ta = root.querySelector("[data-ta]");
  const readout = root.querySelector("[data-readout]");
  const LINE_H = 20;
  const PAD_Y = 16;
  const MAX_LINES = ${maxLines};
  const PRESETS = {
    one: "Refine the height transition curve.",
    four: "Compare mirror height against maxHeight.\\nAnimate only the outer clip container.\\nCancel in-flight height on rapid paste.\\nHand off cleanly to internal scrolling.",
    eight: "Line 1: Measure intrinsic text height via mirror.\\nLine 2: Keep textarea height locked to 100%.\\nLine 3: Preserve live caret and selection.\\nLine 4: Clamp height cleanly at maxLines.\\nLine 5: Activate overflow-y auto after clamp.\\nLine 6: Keep outer page scroll untouched.\\nLine 7: Recalculate on ResizeObserver width change.\\nLine 8: Collapse smoothly when cleared.",
    clear: ""
  };
  let handoffTimer = null;
  let lastOverflow = false;

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function sync(instant) {
    clearTimeout(handoffTimer);
    const val = ta.value;
    mirror.textContent = val.length ? (val.endsWith("\\n") ? val + "\\u200b" : val) : "\\u200b";
    const minH = LINE_H + PAD_Y;
    const maxH = MAX_LINES * LINE_H + PAD_Y;
    const rawH = Math.max(minH, Math.ceil(mirror.scrollHeight));
    const targetH = Math.min(rawH, maxH);
    const overflowing = rawH > maxH + 1;
    const curH = clip.getBoundingClientRect().height || minH;
    const skipAnim = instant || reducedMotion() || Math.abs(targetH - curH) < 0.5;

    if (!overflowing) {
      ta.classList.remove("is-scrolling");
      ta.scrollTop = 0;
    }

    if (skipAnim) {
      clip.style.transition = "none";
      clip.style.height = targetH + "px";
      void clip.offsetHeight;
      clip.style.transition = "";
      ta.classList.toggle("is-scrolling", overflowing);
    } else {
      clip.style.transition = "none";
      clip.style.height = curH.toFixed(2) + "px";
      void clip.offsetHeight;
      clip.style.transition = "";
      clip.style.height = targetH + "px";
      if (overflowing) {
        if (lastOverflow && Math.abs(curH - maxH) < 1) {
          ta.classList.add("is-scrolling");
        } else {
          handoffTimer = setTimeout(() => ta.classList.add("is-scrolling"), ${durNum} + 20);
        }
      }
    }

    lastOverflow = overflowing;
    readout.textContent = targetH + "px · " + (overflowing ? "scrolling" : "auto");
    readout.classList.toggle("is-scrolling", overflowing);
  }

  clip.addEventListener("transitionend", (e) => {
    if (e.propertyName === "height" && lastOverflow) {
      clearTimeout(handoffTimer);
      ta.classList.add("is-scrolling");
    }
  });
  ta.addEventListener("input", () => sync(false));
  root.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      ta.value = PRESETS[btn.dataset.preset] || "";
      sync(false);
    });
  });
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(() => sync(true)).observe(clip);
  }
  sync(true);
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const uid = ++uidCounter;
      const inputId = `st-ag-ta-${uid}`;
      const LINE_H = 20;
      const PAD_Y = 16;

      const PRESETS = {
        one: "Refine the height transition curve.",
        four: [
          "Measure mirror height without snapping layout.",
          "Animate outer clip height on rapid edits.",
          "Clamp cleanly at the active max-lines cap.",
          "Hand off smoothly to internal scrolling."
        ].join("\n"),
        eight: [
          "1. Measure intrinsic height from an off-layout mirror.",
          "2. Keep textarea height locked to 100% of clip wrap.",
          "3. Cancel in-flight transitions on rapid paste.",
          "4. Clamp height cleanly at maxVisibleLines.",
          "5. Hand off to overflow-y auto without flicker.",
          "6. Re-wrap automatically via ResizeObserver.",
          "7. Keep caret and selection stable during growth.",
          "8. Collapse back to 1 line when cleared."
        ].join("\n"),
        clear: ""
      };

      container.innerHTML = `
        <div class="st-ag-shell" data-target>
          <div class="st-ag-head">
            <label class="st-ag-label" for="${inputId}">Composer Input</label>
            <span class="st-ag-readout" data-readout aria-live="polite">36px · auto</span>
          </div>
          <div class="st-ag-frame">
            <div class="st-ag-clip" data-clip>
              <div class="st-ag-mirror" data-mirror aria-hidden="true"></div>
              <textarea id="${inputId}" class="st-ag-textarea" data-ta rows="1" placeholder="Type or paste multi-line text..."></textarea>
            </div>
          </div>
          <div class="st-ag-actions" role="group" aria-label="Text length presets">
            <button type="button" class="st-ag-btn" data-preset="one" aria-pressed="true">1 Line</button>
            <button type="button" class="st-ag-btn" data-preset="four" aria-pressed="false">Paste 4 Lines</button>
            <button type="button" class="st-ag-btn" data-preset="eight" aria-pressed="false">Overflow 8 Lines</button>
            <button type="button" class="st-ag-btn" data-preset="clear" aria-pressed="false">Clear</button>
          </div>
        </div>
      `;

      const shell = container.querySelector("[data-target]");
      const clip = shell.querySelector("[data-clip]");
      const mirror = shell.querySelector("[data-mirror]");
      const ta = shell.querySelector("[data-ta]");
      const readout = shell.querySelector("[data-readout]");
      const presetBtns = Array.from(shell.querySelectorAll("[data-preset]"));

      let destroyed = false;
      let handoffTimer = null;
      let isOverflowing = false;
      let lastWidth = 0;
      let replayStep = 0;
      const replayOrder = ["four", "eight", "clear"];

      ta.value = PRESETS.one;

      function syncPresetHighlight(activeKey) {
        presetBtns.forEach((btn) => {
          btn.setAttribute("aria-pressed", String(btn.dataset.preset === activeKey));
        });
      }

      function syncHeight(opts) {
        if (destroyed) return;
        const instant = Boolean(opts && opts.instant);
        const reason = (opts && opts.reason) || "input";
        ctx.clearTimeout(handoffTimer);
        handoffTimer = null;

        const maxLines = clamp(Math.round(readCssNumber(shell, "--s-max-lines", 4)), 2, 6);
        const durMs = clamp(readCssNumber(shell, "--s-dur", 180), 0, 1200);
        const speed = getSpeedMultiplier(shell);
        const reduced = ctx.isReducedMotion();

        const raw = ta.value;
        mirror.textContent = raw.length ? (raw.endsWith("\n") ? raw + "\u200b" : raw) : "\u200b";

        const minH = LINE_H + PAD_Y;
        const maxH = maxLines * LINE_H + PAD_Y;
        const measuredH = Math.max(minH, Math.ceil(mirror.scrollHeight));
        const targetH = Math.min(measuredH, maxH);
        const nextOverflow = measuredH > maxH + 1;

        const liveRectH = clip.getBoundingClientRect().height;
        const currentH = liveRectH > 0 ? liveRectH : minH;
        const delta = Math.abs(targetH - currentH);
        const skipAnim = instant || reduced || delta < 0.5;

        if (!nextOverflow) {
          ta.classList.remove("is-scrolling");
          ta.scrollTop = 0;
        }

        if (skipAnim) {
          clip.style.transition = "none";
          clip.style.height = `${targetH}px`;
          void clip.offsetHeight;
          clip.style.transition = "";
          ta.classList.toggle("is-scrolling", nextOverflow);
        } else {
          // Mid-flight retargeting: pin live visual height, cancel old flight, launch new target
          clip.style.transition = "none";
          clip.style.height = `${currentH.toFixed(2)}px`;
          void clip.offsetHeight;
          clip.style.transition = "";
          clip.style.height = `${targetH}px`;

          if (nextOverflow) {
            if (isOverflowing && Math.abs(currentH - maxH) < 1) {
              ta.classList.add("is-scrolling");
            } else {
              handoffTimer = ctx.setTimeout(() => {
                handoffTimer = null;
                if (!destroyed && isOverflowing) {
                  ta.classList.add("is-scrolling");
                }
              }, Math.round(durMs * speed) + 24);
            }
          }
        }

        isOverflowing = nextOverflow;
        readout.textContent = `${targetH}px · ${nextOverflow ? "scrolling" : "auto"}`;
        readout.classList.toggle("is-scrolling", nextOverflow);

        if (reason !== "init" && reason !== "resize") {
          const modeText = nextOverflow ? `clamped ${maxLines}L → scrolling` : "auto";
          const rmTag = reduced ? ", 0ms reduced-motion" : "";
          ctx.emit(`auto-grow-input → ${targetH}px (${modeText}${rmTag})`);
        }
      }

      const onTransitionEnd = (e) => {
        if (e.target !== clip || e.propertyName !== "height") return;
        ctx.clearTimeout(handoffTimer);
        handoffTimer = null;
        if (isOverflowing) {
          ta.classList.add("is-scrolling");
        }
      };

      const onInput = () => {
        const matched = Object.keys(PRESETS).find((k) => PRESETS[k] === ta.value) || "";
        syncPresetHighlight(matched);
        syncHeight({ instant: false, reason: "input" });
      };

      function applyPreset(key) {
        if (!(key in PRESETS)) return;
        ta.value = PRESETS[key];
        syncPresetHighlight(key);
        syncHeight({ instant: false, reason: `preset:${key}` });
      }

      clip.addEventListener("transitionend", onTransitionEnd);
      ta.addEventListener("input", onInput);
      presetBtns.forEach((btn) => {
        btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
      });

      let ro = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver((entries) => {
          const rect = entries[0] && entries[0].contentRect;
          const w = rect ? Math.round(rect.width) : 0;
          if (w > 0 && w !== lastWidth) {
            lastWidth = w;
            syncHeight({ instant: true, reason: "resize" });
          }
        });
        ro.observe(clip);
      }

      syncHeight({ instant: true, reason: "init" });
      const rafId = requestAnimationFrame(() => syncHeight({ instant: true, reason: "init" }));

      ctx.onCleanup(() => {
        destroyed = true;
        cancelAnimationFrame(rafId);
        ctx.clearTimeout(handoffTimer);
        clip.removeEventListener("transitionend", onTransitionEnd);
        ta.removeEventListener("input", onInput);
        if (ro) ro.disconnect();
      });

      return {
        target: shell,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--s-max-lines") {
            syncHeight({ instant: false, reason: "max-lines" });
          }
        },
        trigger() {
          const nextPreset = replayOrder[replayStep % replayOrder.length];
          replayStep += 1;
          applyPreset(nextPreset);
        }
      };
    }
  });

  /* ==========================================================================
   * 14. Attachment Reflow (Micro-Motion)
   * ========================================================================== */
  reg.register({
    id: "attachment-reflow",
    title: "Attachment Reflow",
    category: "Micro-Motion",
    tagline: "Multi-item flex-wrap FLIP sibling reflow with absolute ghost exits and rapid-delete mid-flight interruption.",
    specLabel: "240ms · FLIP reflow",
    hint: "Click chip remove buttons rapidly, press Burst Delete to interrupt mid-flight, or add chips to inspect multi-row FLIP pull-up.",
    triggers: "Remove / Rapid Delete / Add / Burst",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Reflow Duration", type: "range", min: 120, max: 480, step: 20, unit: "ms", value: 240 },
      { key: "--s-exit-dur", label: "Exit Duration", type: "range", min: 80, max: 280, step: 20, unit: "ms", value: 140 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Reads each sibling's live on-screen bounding box as the new First rect before mutating DOM, moves removed chips into an absolute ghost layer, and inverts remaining siblings via translate3d so rapid consecutive deletes never jump or overlap.",
    useWhen: [
      "Attachment trays in AI composers and messaging inputs where chips wrap across rows",
      "Active filter bars where removing a pill pulls subsequent chips left and up cleanly",
      "Recipient and tag lists where users delete several tokens in quick succession"
    ],
    avoidWhen: [
      "High-volume virtualized lists with dozens of visible items per frame",
      "Fixed-column grids where slots should remain visually reserved after clearing"
    ],
    scenarios: [
      "AI composer file tray reflowing remaining files when a screenshot chip is removed",
      "Analytics table filter strip smoothly collapsing wrap rows during rapid clear-out",
      "Email recipient chip bar pulling wrapped addresses upward on Backspace"
    ],
    getExportCode(params) {
      const p = params || {};
      const durNum = clamp(parseFloat(p["--s-dur"]) || 240, 120, 480);
      const exitNum = clamp(parseFloat(p["--s-exit-dur"]) || 140, 80, 280);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="af-demo" id="attachment-reflow-demo">
  <div class="af-head">
    <span class="af-title">Attachments</span>
    <span class="af-status" data-status>5 chips · ready</span>
  </div>
  <div class="af-wrap" data-wrap>
    <div class="af-tray" data-tray></div>
    <div class="af-ghost-layer" data-ghosts aria-hidden="true"></div>
  </div>
  <div class="af-actions">
    <button type="button" class="af-btn" data-add>+ Add Chip</button>
    <button type="button" class="af-btn" data-burst>Burst Delete</button>
    <button type="button" class="af-btn" data-reset>Reset</button>
  </div>
</div>`;

      const css = `.af-demo {
  --s-dur: ${durNum}ms;
  --s-exit-dur: ${exitNum}ms;
  --s-ease: ${ease};
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.af-head { display: flex; justify-content: space-between; align-items: center; }
.af-title { font-size: 12px; font-weight: 600; color: #4b505b; }
.af-status { font-family: ui-monospace, monospace; font-size: 11px; font-variant-numeric: tabular-nums; color: #5f6572; }
.af-wrap {
  position: relative;
  min-height: 108px;
  padding: 12px;
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid rgba(20, 22, 26, 0.18);
  overflow: hidden;
}
.af-tray { display: flex; flex-wrap: wrap; align-content: flex-start; gap: 6px; min-height: 82px; }
.af-ghost-layer { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.af-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 6px 0 9px;
  border-radius: 8px;
  background: #efeee8;
  border: 1px solid rgba(20, 22, 26, 0.12);
  font-family: ui-monospace, monospace;
  font-size: 11.5px;
  will-change: transform;
}
.af-chip.is-reflowing { transition: transform var(--s-dur) var(--s-ease); }
.af-chip.af-ghost {
  position: absolute;
  margin: 0;
  pointer-events: none;
  transition: opacity var(--s-exit-dur) cubic-bezier(0, 0, 0.2, 1), transform var(--s-exit-dur) cubic-bezier(0, 0, 0.2, 1);
}
.af-chip.af-ghost.is-exiting { opacity: 0; transform: scale(0.84); }
.af-rm {
  width: 18px;
  height: 18px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: pointer;
  color: #5f6572;
}
.af-actions { display: flex; gap: 6px; }
.af-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(20, 22, 26, 0.18);
  background: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
@media (prefers-reduced-motion: reduce) {
  .af-chip, .af-chip.af-ghost { transition-duration: 0ms !important; }
}`;

      const js = `(function () {
  const root = document.getElementById("attachment-reflow-demo");
  const tray = root.querySelector("[data-tray]");
  const ghosts = root.querySelector("[data-ghosts]");
  const status = root.querySelector("[data-status]");
  const BASE = ["pricing.ts", "hero.png", "audit.csv", "notes.md", "spec.pdf"];
  const EXTRA = ["tokens.json", "schema.sql", "banner.svg", "trace.log"];
  let extraIdx = 0;
  let seq = 0;

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function makeChip(name) {
    const el = document.createElement("span");
    el.className = "af-chip";
    el.dataset.id = "c" + (++seq);
    el.innerHTML = "<span>" + name + '</span><button type="button" class="af-rm" aria-label="Remove ' + name + '">&times;</button>';
    return el;
  }

  function snapshotFirst() {
    const trayRect = tray.getBoundingClientRect();
    const map = new Map();
    tray.querySelectorAll(".af-chip").forEach((el) => {
      const r = el.getBoundingClientRect();
      map.set(el, { x: r.left - trayRect.left, y: r.top - trayRect.top });
    });
    return map;
  }

  function playFlip(firstMap) {
    const siblings = Array.from(tray.querySelectorAll(".af-chip"));
    if (reducedMotion()) {
      siblings.forEach((el) => { el.classList.remove("is-reflowing"); el.style.transform = ""; });
      return 0;
    }
    siblings.forEach((el) => { el.classList.remove("is-reflowing"); el.style.transition = "none"; el.style.transform = ""; });
    const trayRect = tray.getBoundingClientRect();
    const moved = [];
    siblings.forEach((el) => {
      const first = firstMap.get(el);
      if (!first) return;
      const r = el.getBoundingClientRect();
      const dx = first.x - (r.left - trayRect.left);
      const dy = first.y - (r.top - trayRect.top);
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        el.style.transform = "translate3d(" + dx.toFixed(2) + "px," + dy.toFixed(2) + "px,0)";
        moved.push(el);
      }
    });
    void tray.offsetWidth;
    moved.forEach((el) => {
      const gen = String((Number(el.dataset.gen) || 0) + 1);
      el.dataset.gen = gen;
      el.style.transition = "";
      el.classList.add("is-reflowing");
      el.style.transform = "translate3d(0,0,0)";
      const finish = () => {
        if (el.dataset.gen !== gen) return;
        el.classList.remove("is-reflowing");
        el.style.transform = "";
      };
      el.addEventListener("transitionend", function onEnd(e) {
        if (e.propertyName === "transform") { el.removeEventListener("transitionend", onEnd); finish(); }
      });
      setTimeout(finish, ${durNum} + 60);
    });
    return moved.length;
  }

  function removeEl(el) {
    if (!el || !el.isConnected) return;
    const firstMap = snapshotFirst();
    if (!reducedMotion()) {
      const lr = ghosts.getBoundingClientRect();
      const cr = el.getBoundingClientRect();
      const g = el.cloneNode(true);
      g.className = "af-chip af-ghost";
      g.style.left = (cr.left - lr.left).toFixed(2) + "px";
      g.style.top = (cr.top - lr.top).toFixed(2) + "px";
      g.style.width = cr.width.toFixed(2) + "px";
      ghosts.appendChild(g);
      void g.offsetWidth;
      g.classList.add("is-exiting");
      setTimeout(() => g.remove(), ${exitNum} + 40);
    }
    el.remove();
    const moved = playFlip(firstMap);
    status.textContent = tray.children.length + " chips · " + moved + " reflowed";
  }

  function reset() {
    tray.innerHTML = "";
    ghosts.innerHTML = "";
    BASE.forEach((n) => tray.appendChild(makeChip(n)));
    status.textContent = BASE.length + " chips · ready";
  }

  tray.addEventListener("click", (e) => {
    const rm = e.target.closest(".af-rm");
    if (rm) removeEl(rm.closest(".af-chip"));
  });
  root.querySelector("[data-add]").addEventListener("click", () => {
    const firstMap = snapshotFirst();
    tray.prepend(makeChip(EXTRA[extraIdx++ % EXTRA.length]));
    const moved = playFlip(firstMap);
    status.textContent = tray.children.length + " chips · " + moved + " reflowed";
  });
  root.querySelector("[data-burst]").addEventListener("click", () => {
    if (tray.children.length < 3) reset();
    [0, 95, 190].forEach((ms) => setTimeout(() => { if (tray.firstElementChild) removeEl(tray.firstElementChild); }, ms));
  });
  root.querySelector("[data-reset]").addEventListener("click", reset);
  reset();
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const BASE_ITEMS = [
        { name: "pricing.ts", kind: "code" },
        { name: "hero.png", kind: "img" },
        { name: "audit.csv", kind: "data" },
        { name: "notes.md", kind: "doc" },
        { name: "spec.pdf", kind: "doc" }
      ];
      const EXTRA_POOL = [
        { name: "tokens.json", kind: "code" },
        { name: "schema.sql", kind: "data" },
        { name: "banner.svg", kind: "img" },
        { name: "layout.css", kind: "code" },
        { name: "metrics.csv", kind: "data" },
        { name: "readme.md", kind: "doc" }
      ];
      const MAX_CHIPS = 8;

      container.innerHTML = `
        <div class="st-af-shell" data-target>
          <div class="st-af-head">
            <span class="st-af-title">Attachment Tray</span>
            <span class="st-af-status" data-status aria-live="polite">5 chips · ready</span>
          </div>
          <div class="st-af-tray-wrap" data-wrap>
            <div class="st-af-tray" data-tray role="list" aria-label="Attached files"></div>
            <div class="st-af-empty" data-empty hidden>All attachments cleared — click Reset or + Add Chip.</div>
            <div class="st-af-ghost-layer" data-ghosts aria-hidden="true"></div>
          </div>
          <div class="st-af-actions">
            <button type="button" class="st-af-btn" data-add>+ Add Chip</button>
            <button type="button" class="st-af-btn" data-burst>Burst Delete</button>
            <button type="button" class="st-af-btn" data-reset>Reset</button>
          </div>
        </div>
      `;

      const shell = container.querySelector("[data-target]");
      const tray = shell.querySelector("[data-tray]");
      const emptyEl = shell.querySelector("[data-empty]");
      const ghostLayer = shell.querySelector("[data-ghosts]");
      const statusEl = shell.querySelector("[data-status]");
      const addBtn = shell.querySelector("[data-add]");
      const burstBtn = shell.querySelector("[data-burst]");
      const resetBtn = shell.querySelector("[data-reset]");

      let destroyed = false;
      let chipSeq = 0;
      let extraCursor = 0;
      const burstTimers = [];

      function clearBurstTimers() {
        while (burstTimers.length) {
          ctx.clearTimeout(burstTimers.pop());
        }
      }

      function liveChips() {
        return Array.from(tray.querySelectorAll(".st-af-chip"));
      }

      function syncMeta(actionText) {
        const count = liveChips().length;
        emptyEl.hidden = count > 0;
        tray.hidden = count === 0;
        addBtn.disabled = count >= MAX_CHIPS;
        statusEl.textContent = `${count} ${count === 1 ? "chip" : "chips"} · ${actionText}`;
      }

      function createChipEl(item, animateEnter) {
        const id = `af-${++chipSeq}`;
        const el = document.createElement("div");
        el.className = "st-af-chip";
        el.setAttribute("role", "listitem");
        el.dataset.chipId = id;
        el.dataset.chipName = item.name;
        const dotMod = item.kind === "code" ? "" : ` st-af-dot--${item.kind}`;
        el.innerHTML = `
          <span class="st-af-dot${dotMod}" aria-hidden="true"></span>
          <span class="st-af-name">${escapeHtml(item.name)}</span>
          <button type="button" class="st-af-rm" data-rm aria-label="Remove ${escapeHtml(item.name)}">×</button>
        `;
        if (animateEnter && !ctx.isReducedMotion()) {
          el.classList.add("is-entering");
          const durMs = clamp(readCssNumber(shell, "--s-dur", 240), 0, 1200);
          const speed = getSpeedMultiplier(shell);
          ctx.setTimeout(() => {
            if (el.isConnected) el.classList.remove("is-entering");
          }, Math.round(durMs * speed) + 40);
        }
        return el;
      }

      function measureFirstRelativeToTray() {
        const trayRect = tray.getBoundingClientRect();
        const rects = new Map();
        liveChips().forEach((el) => {
          const r = el.getBoundingClientRect();
          rects.set(el, {
            x: r.left - trayRect.left,
            y: r.top - trayRect.top
          });
        });
        return rects;
      }

      function runFlip(firstMap) {
        const chips = liveChips();
        const reduced = ctx.isReducedMotion();
        if (reduced) {
          chips.forEach((el) => {
            el.classList.remove("is-reflowing", "is-entering");
            el.style.transition = "";
            el.style.transform = "";
          });
          return 0;
        }

        // Clear any in-flight transforms so we measure true natural Last positions
        chips.forEach((el) => {
          el.classList.remove("is-reflowing");
          el.style.transition = "none";
          el.style.transform = "";
        });

        const trayLast = tray.getBoundingClientRect();
        const moved = [];

        chips.forEach((el) => {
          const first = firstMap.get(el);
          if (!first) return;
          const last = el.getBoundingClientRect();
          const dx = first.x - (last.left - trayLast.left);
          const dy = first.y - (last.top - trayLast.top);
          if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
            el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
            moved.push(el);
          } else {
            el.style.transition = "";
          }
        });

        if (!moved.length) return 0;

        // Commit inverted coordinates before releasing transition
        void tray.offsetWidth;

        const durMs = clamp(readCssNumber(shell, "--s-dur", 240), 0, 1200);
        const speed = getSpeedMultiplier(shell);

        moved.forEach((el) => {
          const gen = String((Number(el.dataset.flightGen) || 0) + 1);
          el.dataset.flightGen = gen;
          el.style.transition = "";
          el.classList.add("is-reflowing");
          el.style.transform = "translate3d(0, 0, 0)";

          const finish = () => {
            if (destroyed || el.dataset.flightGen !== gen) return;
            el.classList.remove("is-reflowing");
            el.style.transform = "";
          };

          const onEnd = (e) => {
            if (e.target !== el || e.propertyName !== "transform") return;
            el.removeEventListener("transitionend", onEnd);
            finish();
          };
          el.addEventListener("transitionend", onEnd);
          ctx.setTimeout(() => {
            el.removeEventListener("transitionend", onEnd);
            finish();
          }, Math.round(durMs * speed) + 80);
        });

        return moved.length;
      }

      function spawnGhostExit(chipEl) {
        if (ctx.isReducedMotion()) return;
        const layerRect = ghostLayer.getBoundingClientRect();
        const chipRect = chipEl.getBoundingClientRect();
        if (chipRect.width <= 0 || chipRect.height <= 0) return;

        const ghost = chipEl.cloneNode(true);
        ghost.className = "st-af-chip st-af-ghost";
        ghost.setAttribute("aria-hidden", "true");
        ghost.removeAttribute("role");
        const rmBtn = ghost.querySelector("[data-rm]");
        if (rmBtn) rmBtn.setAttribute("tabindex", "-1");
        ghost.style.left = `${(chipRect.left - layerRect.left).toFixed(2)}px`;
        ghost.style.top = `${(chipRect.top - layerRect.top).toFixed(2)}px`;
        ghost.style.width = `${chipRect.width.toFixed(2)}px`;
        ghost.style.height = `${chipRect.height.toFixed(2)}px`;
        ghostLayer.appendChild(ghost);

        void ghost.offsetWidth;
        ghost.classList.add("is-exiting");

        const exitMs = clamp(readCssNumber(shell, "--s-exit-dur", 140), 0, 1000);
        const speed = getSpeedMultiplier(shell);
        ctx.setTimeout(() => {
          if (ghost.isConnected) ghost.remove();
        }, Math.round(exitMs * speed) + 48);
      }

      function removeChip(chipEl, restoreFocus) {
        if (destroyed || !chipEl || !chipEl.isConnected) return;
        const chipsBefore = liveChips();
        const idxBefore = chipsBefore.indexOf(chipEl);
        const name = chipEl.dataset.chipName || "chip";
        const wasInterrupt = chipsBefore.some((c) => c.classList.contains("is-reflowing"));

        const firstMap = measureFirstRelativeToTray();
        spawnGhostExit(chipEl);
        chipEl.remove();

        const movedCount = runFlip(firstMap);
        const reduced = ctx.isReducedMotion();
        syncMeta(reduced ? "0ms instant" : `${movedCount} reflowed`);

        if (restoreFocus) {
          const remaining = liveChips();
          const targetChip = remaining[Math.min(idxBefore, remaining.length - 1)];
          const focusEl = targetChip ? targetChip.querySelector("[data-rm]") : addBtn;
          if (focusEl && focusEl.isConnected) focusEl.focus();
        }

        const interruptTag = wasInterrupt ? " · mid-flight interrupt" : "";
        const rmTag = reduced ? " · reduced-motion" : "";
        ctx.emit(`attachment-reflow → removed "${name}" (${movedCount} siblings reflowed${interruptTag}${rmTag})`);
      }

      function addChip() {
        if (destroyed) return;
        clearBurstTimers();
        if (liveChips().length >= MAX_CHIPS) return;
        const firstMap = measureFirstRelativeToTray();
        const item = EXTRA_POOL[extraCursor % EXTRA_POOL.length];
        extraCursor += 1;

        tray.hidden = false;
        emptyEl.hidden = true;
        const nextEl = createChipEl(item, true);
        tray.prepend(nextEl);

        const movedCount = runFlip(firstMap);
        const reduced = ctx.isReducedMotion();
        syncMeta(reduced ? "0ms instant" : `${movedCount} reflowed`);
        ctx.emit(`attachment-reflow → added "${item.name}" (${movedCount} siblings reflowed)`);
      }

      function resetTray(silent) {
        if (destroyed) return;
        clearBurstTimers();
        ghostLayer.innerHTML = "";
        tray.innerHTML = "";
        tray.hidden = false;
        emptyEl.hidden = true;
        BASE_ITEMS.forEach((item) => {
          tray.appendChild(createChipEl(item, !silent));
        });
        syncMeta("ready");
        if (!silent) {
          ctx.emit("attachment-reflow → reset 5 chips");
        }
      }

      function runBurstDelete() {
        if (destroyed) return;
        clearBurstTimers();
        if (liveChips().length < 3) {
          resetTray(true);
        }
        const speed = getSpeedMultiplier(shell);
        const reduced = ctx.isReducedMotion();
        const stepMs = reduced ? 100 : Math.round(95 * speed);
        const deleteOrder = [0, 0, 1];

        deleteOrder.forEach((targetIdx, step) => {
          const t = ctx.setTimeout(() => {
            if (destroyed) return;
            const current = liveChips();
            if (!current.length) return;
            const el = current[Math.min(targetIdx, current.length - 1)];
            removeChip(el, false);
          }, step * stepMs);
          burstTimers.push(t);
        });
      }

      const onTrayClick = (e) => {
        const rm = e.target.closest("[data-rm]");
        if (!rm) return;
        const chip = rm.closest(".st-af-chip");
        if (chip) {
          clearBurstTimers();
          removeChip(chip, true);
        }
      };

      tray.addEventListener("click", onTrayClick);
      addBtn.addEventListener("click", addChip);
      burstBtn.addEventListener("click", runBurstDelete);
      resetBtn.addEventListener("click", () => resetTray(false));

      resetTray(true);

      ctx.onCleanup(() => {
        destroyed = true;
        clearBurstTimers();
        tray.removeEventListener("click", onTrayClick);
        ghostLayer.innerHTML = "";
      });

      return {
        target: shell,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        },
        trigger() {
          clearBurstTimers();
          const current = liveChips();
          if (current.length <= 2) {
            resetTray(false);
          } else {
            const mid = Math.floor(current.length / 2);
            removeChip(current[mid], false);
          }
        }
      };
    }
  });

  /* ==========================================================================
   * 15. Command Selection (Navigation)
   * ========================================================================== */
  reg.register({
    id: "command-selection",
    title: "Command Selection",
    category: "Navigation",
    tagline: "Vertical listbox pointer-vs-keyboard intent arbiter with 0ms snap, disabled-row skipping, and stationary-cursor scroll guard.",
    specLabel: "0ms snap · intent arbiter",
    hint: "Focus the list and press Up/Down arrows, or click Sim Stationary Cursor to watch keyboard scroll ignore a parked mouse cursor until movement exceeds the wake threshold.",
    triggers: "ArrowUp / ArrowDown / Home / End / Pointer / Sim Guard",
    defaultEasing: "cubic-bezier(0, 0, 0.2, 1)",
    controls: [
      { key: "--s-snap-dur", label: "Highlight Glide", type: "range", min: 0, max: 140, step: 10, unit: "ms", value: 0 },
      { key: "--s-lock-px", label: "Pointer Wake Threshold", type: "range", min: 0, max: 12, step: 1, unit: "px", value: 3 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0, 0, 0.2, 1)" }
    ],
    notes: "Command palettes require instant 0ms keyboard feedback rather than a sluggish sliding pill. Tracking real pointer delta locks hover selection during keyboard scrolling so a stationary cursor never steals highlight back, while automatically skipping aria-disabled rows and containing scroll within the listbox viewport.",
    useWhen: [
      "Command palettes and launcher menus navigated rapidly with Up and Down arrow keys",
      "Autocomplete comboboxes where a parked mouse cursor sits over the scrollable result list",
      "Context action lists containing permission-locked or disabled rows that keyboard focus must skip"
    ],
    avoidWhen: [
      "Horizontal segmented controls or static top-level tab bars where sliding-tabs is more appropriate",
      "Short 2-to-3 option toggle groups that never scroll"
    ],
    scenarios: [
      "Cmd+K command palette scrolling through results while a mouse cursor stays parked over row two",
      "IDE quick-open and symbol picker skipping disabled actions at 0ms keyboard snap",
      "Searchable workspace switcher containing scroll inside its menu without shifting the page"
    ],
    getExportCode(params) {
      const p = params || {};
      const snapParsed = parseFloat(p["--s-snap-dur"]);
      const snapMs = Number.isFinite(snapParsed) ? clamp(snapParsed, 0, 140) : 0;
      const lockParsed = parseFloat(p["--s-lock-px"]);
      const lockPx = Number.isFinite(lockParsed) ? clamp(lockParsed, 0, 12) : 3;
      const ease = String(p["--s-ease"] || "cubic-bezier(0, 0, 0.2, 1)");

      const html = `<div class="cs-demo" id="command-selection-demo">
  <div class="cs-head">
    <span class="cs-mode is-keyboard" data-mode>Mode: Keyboard (pointer locked)</span>
    <span class="cs-guard" data-guard>blocked 0</span>
  </div>
  <div class="cs-frame">
    <div class="cs-viewport" data-viewport role="listbox" tabindex="0" aria-label="Command selection">
      <div class="cs-list" data-list>
        <div class="cs-indicator" data-indicator aria-hidden="true"></div>
      </div>
    </div>
  </div>
  <div class="cs-actions">
    <button type="button" class="cs-btn" data-step>↓ Step</button>
    <button type="button" class="cs-btn" data-bottom>Jump Bottom</button>
    <button type="button" class="cs-btn" data-sim>Sim Stationary Cursor</button>
  </div>
</div>`;

      const css = `.cs-demo {
  --s-snap-dur: ${snapMs}ms;
  --s-lock-px: ${lockPx}px;
  --s-ease: ${ease};
  width: 100%;
  max-width: 420px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cs-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.cs-mode {
  font-family: ui-monospace, monospace;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(20, 22, 26, 0.14);
  background: #ffffff;
  color: #4b505b;
}
.cs-mode.is-keyboard { background: rgba(34, 87, 242, 0.10); border-color: rgba(34, 87, 242, 0.24); color: #2257f2; }
.cs-guard { font-family: ui-monospace, monospace; font-size: 11px; font-variant-numeric: tabular-nums; color: #5f6572; }
.cs-frame {
  border-radius: 12px;
  background: #ffffff;
  border: 1px solid rgba(20, 22, 26, 0.18);
  overflow: hidden;
}
.cs-viewport { height: 152px; overflow-y: auto; overscroll-behavior: contain; padding: 4px; outline: none; }
.cs-viewport:focus-visible { box-shadow: inset 0 0 0 2px #2257f2; }
.cs-list { position: relative; display: flex; flex-direction: column; gap: 2px; }
.cs-indicator {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 30px;
  border-radius: 8px;
  background: rgba(34, 87, 242, 0.10);
  border: 1px solid rgba(34, 87, 242, 0.24);
  pointer-events: none;
  transition: transform var(--s-snap-dur) var(--s-ease);
}
.cs-row {
  position: relative;
  z-index: 1;
  height: 30px;
  padding: 0 9px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12.5px;
  color: #4b505b;
  cursor: pointer;
}
.cs-row.is-active { color: #14161a; font-weight: 600; }
.cs-row[aria-disabled="true"] { opacity: 0.65; background: #efeee8; cursor: not-allowed; }
.cs-actions { display: flex; flex-wrap: wrap; gap: 6px; }
.cs-btn {
  height: 28px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(20, 22, 26, 0.18);
  background: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
@media (prefers-reduced-motion: reduce) {
  .cs-indicator { transition-duration: 0ms !important; }
}`;

      const js = `(function () {
  const root = document.getElementById("command-selection-demo");
  const viewport = root.querySelector("[data-viewport]");
  const list = root.querySelector("[data-list]");
  const indicator = root.querySelector("[data-indicator]");
  const modeEl = root.querySelector("[data-mode]");
  const guardEl = root.querySelector("[data-guard]");
  const ITEMS = [
    { label: "Open Command Palette", tag: "⌘K" },
    { label: "Switch Workspace Theme", tag: "⌘⇧L" },
    { label: "Deploy to Production", tag: "Locked", disabled: true },
    { label: "Inspect Motion Tokens", tag: "⌘I" },
    { label: "Export Standalone Code", tag: "⌘E" },
    { label: "Run Accessibility Audit", tag: "⌘⇧A" },
    { label: "Reset Session Cache", tag: "⌘⌫" }
  ];
  const LOCK_PX = ${lockPx};
  let activeIdx = 0;
  let mode = "keyboard";
  let lastPtr = null;
  let lockAnchor = null;
  let blocked = 0;

  ITEMS.forEach((it, i) => {
    const row = document.createElement("div");
    row.className = "cs-row";
    row.id = "cs-opt-" + i;
    row.setAttribute("role", "option");
    row.dataset.idx = String(i);
    if (it.disabled) row.setAttribute("aria-disabled", "true");
    row.innerHTML = "<span>" + it.label + "</span><small>" + it.tag + "</small>";
    list.appendChild(row);
  });
  const rows = Array.from(list.querySelectorAll(".cs-row"));

  function updateMode(next) {
    mode = next;
    modeEl.classList.toggle("is-keyboard", mode === "keyboard");
    modeEl.textContent = mode === "keyboard" ? "Mode: Keyboard (pointer locked)" : "Mode: Pointer";
    if (mode === "keyboard") lockAnchor = lastPtr ? { x: lastPtr.x, y: lastPtr.y } : null;
  }

  function ensureVisible(idx) {
    const row = rows[idx];
    const pad = 4;
    if (row.offsetTop < viewport.scrollTop) {
      viewport.scrollTop = Math.max(0, row.offsetTop);
    } else if (row.offsetTop + row.offsetHeight + pad * 2 > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = row.offsetTop + row.offsetHeight + pad * 2 - viewport.clientHeight;
    }
  }

  function setActive(idx, shouldScroll) {
    activeIdx = idx;
    rows.forEach((r, i) => {
      r.classList.toggle("is-active", i === idx);
      r.setAttribute("aria-selected", String(i === idx));
    });
    viewport.setAttribute("aria-activedescendant", rows[idx].id);
    indicator.style.transform = "translate3d(0," + rows[idx].offsetTop + "px,0)";
    if (shouldScroll) ensureVisible(idx);
  }

  function step(dir) {
    updateMode("keyboard");
    let next = activeIdx;
    for (let k = 0; k < ITEMS.length; k++) {
      next = (next + dir + ITEMS.length) % ITEMS.length;
      if (!ITEMS[next].disabled) break;
    }
    setActive(next, true);
  }

  viewport.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); step(-1); }
    else if (e.key === "Home") { e.preventDefault(); updateMode("keyboard"); setActive(0, true); }
    else if (e.key === "End") { e.preventDefault(); updateMode("keyboard"); setActive(ITEMS.length - 1, true); }
  });

  viewport.addEventListener("pointermove", (e) => {
    if (mode === "keyboard") {
      if (!lockAnchor) { lockAnchor = { x: e.clientX, y: e.clientY }; lastPtr = lockAnchor; return; }
      const dist = Math.hypot(e.clientX - lockAnchor.x, e.clientY - lockAnchor.y);
      if (LOCK_PX > 0 && dist < LOCK_PX) {
        blocked += 1;
        guardEl.textContent = "blocked " + blocked;
        return;
      }
      updateMode("pointer");
    }
    lastPtr = { x: e.clientX, y: e.clientY };
    const row = e.target.closest(".cs-row");
    if (row && row.getAttribute("aria-disabled") !== "true") {
      setActive(Number(row.dataset.idx), false);
    }
  });

  root.querySelector("[data-step]").addEventListener("click", () => step(1));
  root.querySelector("[data-bottom]").addEventListener("click", () => { updateMode("keyboard"); setActive(ITEMS.length - 1, true); });
  root.querySelector("[data-sim]").addEventListener("click", () => {
    updateMode("keyboard");
    setActive(0, true);
    [1, 3, 4, 5, 6].forEach((idx, n) => {
      setTimeout(() => {
        setActive(idx, true);
        if (LOCK_PX > 0) { blocked += 1; guardEl.textContent = "blocked " + blocked; }
      }, (n + 1) * 180);
    });
  });

  setActive(0, false);
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const uid = ++uidCounter;
      const ITEMS = [
        { id: "palette", label: "Open Command Palette", tag: "⌘K", disabled: false },
        { id: "theme", label: "Switch Workspace Theme", tag: "⌘⇧L", disabled: false },
        { id: "deploy", label: "Deploy to Production", tag: "Locked", disabled: true },
        { id: "tokens", label: "Inspect Motion Tokens", tag: "⌘I", disabled: false },
        { id: "export", label: "Export Standalone Code", tag: "⌘E", disabled: false },
        { id: "audit", label: "Run Accessibility Audit", tag: "⌘⇧A", disabled: false },
        { id: "reset", label: "Reset Session Cache", tag: "⌘⌫", disabled: false }
      ];

      const LOCK_SVG = '<svg class="st-cs-lock-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6" rx="1.4"/><path d="M5.6 7.2V5.4a2.4 2.4 0 0 1 4.8 0v1.8"/></svg>';

      const rowsHtml = ITEMS.map((item, idx) => {
        const optId = `st-cs-${uid}-opt-${idx}`;
        const disAttr = item.disabled ? ' aria-disabled="true"' : "";
        return `
          <div class="st-cs-row${idx === 0 ? " is-active" : ""}" id="${optId}" role="option" aria-selected="${idx === 0}"${disAttr} data-idx="${idx}">
            <span class="st-cs-row-main">
              ${item.disabled ? LOCK_SVG : ""}
              <span class="st-cs-row-title">${escapeHtml(item.label)}</span>
            </span>
            <span class="st-cs-tag">${escapeHtml(item.tag)}</span>
          </div>
        `;
      }).join("");

      container.innerHTML = `
        <div class="st-cs-shell" data-target>
          <div class="st-cs-head">
            <span class="st-cs-mode is-keyboard" data-mode aria-live="polite">
              <span class="st-cs-mode-dot" aria-hidden="true"></span>
              <span data-mode-text>Mode: Keyboard (pointer locked)</span>
            </span>
            <span class="st-cs-guard-count" data-guard>blocked 0</span>
          </div>
          <div class="st-cs-frame">
            <div class="st-cs-viewport" data-viewport role="listbox" tabindex="0" aria-label="Command selection list" aria-activedescendant="st-cs-${uid}-opt-0">
              <div class="st-cs-list" data-list>
                <div class="st-cs-indicator" data-indicator aria-hidden="true"></div>
                ${rowsHtml}
              </div>
            </div>
            <div class="st-cs-sim-cursor" data-sim-cursor aria-hidden="true">
              <span data-sim-label>cursor pinned · 0px</span>
            </div>
          </div>
          <div class="st-cs-actions">
            <button type="button" class="st-cs-btn" data-step>↓ Step</button>
            <button type="button" class="st-cs-btn" data-bottom>Jump Bottom</button>
            <button type="button" class="st-cs-btn" data-sim aria-pressed="false">Sim Stationary Cursor</button>
          </div>
        </div>
      `;

      const shell = container.querySelector("[data-target]");
      const viewport = shell.querySelector("[data-viewport]");
      const list = shell.querySelector("[data-list]");
      const indicator = shell.querySelector("[data-indicator]");
      const modeBadge = shell.querySelector("[data-mode]");
      const modeText = shell.querySelector("[data-mode-text]");
      const guardEl = shell.querySelector("[data-guard]");
      const simCursor = shell.querySelector("[data-sim-cursor]");
      const simLabel = shell.querySelector("[data-sim-label]");
      const stepBtn = shell.querySelector("[data-step]");
      const bottomBtn = shell.querySelector("[data-bottom]");
      const simBtn = shell.querySelector("[data-sim]");
      const rows = Array.from(list.querySelectorAll(".st-cs-row"));

      let destroyed = false;
      let activeIdx = 0;
      let inputMode = "keyboard";
      let lastPointer = null;
      let lockAnchor = null;
      let blockedCount = 0;
      let lastGuardEmitTs = 0;
      let simActive = false;
      const seqTimers = [];

      function clearSequence() {
        while (seqTimers.length) {
          ctx.clearTimeout(seqTimers.pop());
        }
        simActive = false;
        simBtn.setAttribute("aria-pressed", "false");
        simCursor.classList.remove("is-visible", "is-blocking");
      }

      function readLockPx() {
        return clamp(readCssNumber(shell, "--s-lock-px", 3), 0, 24);
      }

      function setMode(nextMode, silent) {
        inputMode = nextMode;
        const isKb = inputMode === "keyboard";
        modeBadge.classList.toggle("is-keyboard", isKb);
        modeText.textContent = isKb ? "Mode: Keyboard (pointer locked)" : "Mode: Pointer";
        if (isKb) {
          lockAnchor = lastPointer ? { x: lastPointer.x, y: lastPointer.y } : null;
        } else {
          lockAnchor = null;
        }
        if (!silent) {
          ctx.emit(`command-selection → ${isKb ? "Keyboard mode (pointer locked)" : "Pointer mode (threshold exceeded)"}`);
        }
      }

      function positionIndicator(idx, forceInstant) {
        const row = rows[idx];
        if (!row) return;
        const snapMs = readCssNumber(shell, "--s-snap-dur", 0);
        const instant = forceInstant || ctx.isReducedMotion() || snapMs <= 0;
        if (instant) {
          indicator.style.transition = "none";
          indicator.style.height = `${row.offsetHeight}px`;
          indicator.style.transform = `translate3d(0, ${row.offsetTop}px, 0)`;
          void indicator.offsetHeight;
          indicator.style.transition = "";
        } else {
          indicator.style.height = `${row.offsetHeight}px`;
          indicator.style.transform = `translate3d(0, ${row.offsetTop}px, 0)`;
        }
      }

      function ensureVisibleInternal(idx) {
        const row = rows[idx];
        if (!row) return;
        const pad = 4;
        const rowTop = row.offsetTop;
        const rowBottom = rowTop + row.offsetHeight;
        const viewTop = viewport.scrollTop;
        const viewHeight = viewport.clientHeight;
        if (rowTop < viewTop) {
          viewport.scrollTop = Math.max(0, rowTop);
        } else if (rowBottom + pad * 2 > viewTop + viewHeight) {
          viewport.scrollTop = Math.max(0, rowBottom + pad * 2 - viewHeight);
        }
      }

      function setActive(idx, opts) {
        if (destroyed || !rows[idx] || ITEMS[idx].disabled) return;
        const shouldScroll = Boolean(opts && opts.scroll);
        const forceInstant = Boolean(opts && opts.instant);
        activeIdx = idx;

        rows.forEach((r, i) => {
          const on = i === idx;
          r.classList.toggle("is-active", on);
          r.setAttribute("aria-selected", String(on));
        });
        viewport.setAttribute("aria-activedescendant", rows[idx].id);
        positionIndicator(idx, forceInstant);
        if (shouldScroll) {
          ensureVisibleInternal(idx);
        }
      }

      function findNextEnabled(fromIdx, dir) {
        let skippedDisabled = null;
        let idx = fromIdx;
        for (let stepCount = 0; stepCount < ITEMS.length; stepCount++) {
          idx = (idx + dir + ITEMS.length) % ITEMS.length;
          if (ITEMS[idx].disabled) {
            skippedDisabled = ITEMS[idx].label;
            continue;
          }
          return { idx, skippedDisabled };
        }
        return { idx: fromIdx, skippedDisabled };
      }

      function findEdgeEnabled(fromStart) {
        if (fromStart) {
          for (let i = 0; i < ITEMS.length; i++) {
            if (!ITEMS[i].disabled) return i;
          }
        } else {
          for (let i = ITEMS.length - 1; i >= 0; i--) {
            if (!ITEMS[i].disabled) return i;
          }
        }
        return 0;
      }

      function stepBy(dir, reason) {
        if (inputMode !== "keyboard") {
          setMode("keyboard", true);
        } else if (lastPointer) {
          lockAnchor = { x: lastPointer.x, y: lastPointer.y };
        }
        const { idx, skippedDisabled } = findNextEnabled(activeIdx, dir);
        setActive(idx, { scroll: true, instant: false });
        const skipNote = skippedDisabled ? ` (skipped locked "${skippedDisabled}")` : "";
        ctx.emit(`command-selection → #${idx + 1} "${ITEMS[idx].label}" via ${reason}${skipNote}`);
      }

      function jumpBottom() {
        clearSequence();
        setMode("keyboard", true);
        const lastIdx = findEdgeEnabled(false);
        setActive(lastIdx, { scroll: true, instant: false });
        ctx.emit(`command-selection → jumped to bottom #${lastIdx + 1} "${ITEMS[lastIdx].label}" (scrollTop=${Math.round(viewport.scrollTop)}px)`);
      }

      function handlePointerMove(e) {
        if (e.pointerType === "touch") return;
        const x = e.clientX;
        const y = e.clientY;

        if (inputMode === "keyboard") {
          const lockPx = readLockPx();
          if (!lockAnchor) {
            lockAnchor = { x, y };
            lastPointer = { x, y };
            if (lockPx > 0) return;
          }
          const dist = Math.hypot(x - lockAnchor.x, y - lockAnchor.y);
          if (lockPx > 0 && dist < lockPx) {
            blockedCount += 1;
            guardEl.textContent = `blocked ${blockedCount}`;
            const now = Date.now();
            if (now - lastGuardEmitTs > 500) {
              lastGuardEmitTs = now;
              ctx.emit(`command-selection → pointer locked (${dist.toFixed(1)}px < ${lockPx}px threshold)`);
            }
            return;
          }
          if (simActive) clearSequence();
          lastPointer = { x, y };
          setMode("pointer", false);
        } else {
          lastPointer = { x, y };
        }

        const row = e.target.closest(".st-cs-row");
        if (!row) return;
        const idx = Number(row.dataset.idx);
        if (Number.isInteger(idx) && !ITEMS[idx].disabled && idx !== activeIdx) {
          setActive(idx, { scroll: false, instant: false });
          ctx.emit(`command-selection → pointer hover #${idx + 1} "${ITEMS[idx].label}"`);
        }
      }

      function handleRowClick(e) {
        const row = e.target.closest(".st-cs-row");
        if (!row) return;
        const idx = Number(row.dataset.idx);
        if (!Number.isInteger(idx)) return;
        if (ITEMS[idx].disabled) {
          ctx.emit(`command-selection → "${ITEMS[idx].label}" is disabled (skipped)`);
          return;
        }
        clearSequence();
        setMode("pointer", true);
        setActive(idx, { scroll: false, instant: false });
        viewport.focus({ preventScroll: true });
        ctx.emit(`command-selection → selected "${ITEMS[idx].label}" via click`);
      }

      function handleKeydown(e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          clearSequence();
          stepBy(1, "ArrowDown");
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          clearSequence();
          stepBy(-1, "ArrowUp");
        } else if (e.key === "Home") {
          e.preventDefault();
          clearSequence();
          setMode("keyboard", true);
          const firstIdx = findEdgeEnabled(true);
          setActive(firstIdx, { scroll: true, instant: false });
          ctx.emit(`command-selection → Home #${firstIdx + 1} "${ITEMS[firstIdx].label}"`);
        } else if (e.key === "End") {
          e.preventDefault();
          jumpBottom();
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          ctx.emit(`command-selection → executed "${ITEMS[activeIdx].label}"`);
        }
      }

      function runSimStationaryCursor() {
        if (simActive) {
          clearSequence();
          ctx.emit("command-selection → stopped stationary-cursor simulation");
          return;
        }
        clearSequence();
        simActive = true;
        simBtn.setAttribute("aria-pressed", "true");
        setMode("keyboard", true);
        viewport.scrollTop = 0;
        setActive(0, { scroll: true, instant: true });

        simLabel.textContent = "cursor pinned · 0px";
        simCursor.classList.remove("is-blocking");
        simCursor.classList.add("is-visible");

        const speed = getSpeedMultiplier(shell);
        const stepMs = ctx.isReducedMotion() ? 200 : Math.round(230 * speed);
        const targetSteps = [1, 3, 4, 5, 6];

        ctx.emit("command-selection → sim stationary cursor pinned over viewport while stepping down");

        targetSteps.forEach((nextIdx, stepNum) => {
          const t = ctx.setTimeout(() => {
            if (destroyed || !simActive) return;
            const lockPx = readLockPx();
            setActive(nextIdx, { scroll: true, instant: false });

            if (nextIdx === 3) {
              ctx.emit(`command-selection → skipped locked "${ITEMS[2].label}" → #4 "${ITEMS[3].label}"`);
            }

            // Simulate the browser's synthetic hover probe underneath the pinned cursor (0px delta)
            if (stepNum >= 1) {
              if (lockPx > 0) {
                blockedCount += 1;
                guardEl.textContent = `blocked ${blockedCount}`;
                simLabel.textContent = `blocked (0px < ${lockPx}px)`;
                simCursor.classList.add("is-blocking");
                ctx.emit(`command-selection → suppressed stationary cursor during scroll (0px < ${lockPx}px)`);
                const pulseReset = ctx.setTimeout(() => {
                  if (!destroyed && simActive) {
                    simCursor.classList.remove("is-blocking");
                    simLabel.textContent = "cursor pinned · 0px";
                  }
                }, Math.max(100, Math.round(stepMs * 0.65)));
                seqTimers.push(pulseReset);
              } else {
                // With 0px wake threshold, stationary cursor legitimately steals highlight
                setMode("pointer", true);
                setActive(1, { scroll: false, instant: false });
                simLabel.textContent = "stole focus (0px threshold)";
                simCursor.classList.add("is-blocking");
                ctx.emit("command-selection → 0px threshold allowed stationary cursor to steal focus");
                clearSequence();
                return;
              }
            }

            if (stepNum === targetSteps.length - 1) {
              const endTimer = ctx.setTimeout(() => {
                if (!destroyed) clearSequence();
              }, Math.round(680 * speed));
              seqTimers.push(endTimer);
            }
          }, (stepNum + 1) * stepMs);
          seqTimers.push(t);
        });
      }

      function runReplaySequence() {
        clearSequence();
        setMode("keyboard", true);
        viewport.scrollTop = 0;
        setActive(0, { scroll: true, instant: true });
        const speed = getSpeedMultiplier(shell);
        const stepMs = ctx.isReducedMotion() ? 140 : Math.round(160 * speed);
        const steps = [1, 3, 4, 5, 6];
        steps.forEach((targetIdx, i) => {
          const t = ctx.setTimeout(() => {
            if (destroyed) return;
            setActive(targetIdx, { scroll: true, instant: false });
            if (targetIdx === 3) {
              ctx.emit(`command-selection → replay skipped locked "${ITEMS[2].label}" → #4 "${ITEMS[3].label}"`);
            } else if (i === steps.length - 1) {
              ctx.emit(`command-selection → replay settled at #${targetIdx + 1} "${ITEMS[targetIdx].label}"`);
            }
          }, (i + 1) * stepMs);
          seqTimers.push(t);
        });
      }

      viewport.addEventListener("pointermove", handlePointerMove);
      viewport.addEventListener("click", handleRowClick);
      viewport.addEventListener("keydown", handleKeydown);
      stepBtn.addEventListener("click", () => {
        clearSequence();
        stepBy(1, "Step button");
      });
      bottomBtn.addEventListener("click", jumpBottom);
      simBtn.addEventListener("click", runSimStationaryCursor);

      let ro = null;
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => positionIndicator(activeIdx, true));
        ro.observe(list);
      }

      setActive(0, { scroll: false, instant: true });
      const rafId = requestAnimationFrame(() => positionIndicator(activeIdx, true));

      ctx.onCleanup(() => {
        destroyed = true;
        cancelAnimationFrame(rafId);
        clearSequence();
        viewport.removeEventListener("pointermove", handlePointerMove);
        viewport.removeEventListener("click", handleRowClick);
        viewport.removeEventListener("keydown", handleKeydown);
        if (ro) ro.disconnect();
      });

      return {
        target: shell,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--s-snap-dur") {
            positionIndicator(activeIdx, true);
          }
        },
        trigger: runReplaySequence
      };
    }
  });
})();
