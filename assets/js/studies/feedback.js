/* Motion Lab Studies — Feedback Category (toast-stack, validation-shake, confirm-check) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  reg.register({
    id: "toast-stack",
    title: "Stacked Notification Banners",
    category: "Feedback",
    tagline: "Three-deep notification deck that rises in, recedes with depth blur, and fans on hover or tap.",
    specLabel: "350ms in · Hover/Tap fan-out",
    hint: "Click Push Notice to add cards (capped 3 deep) and hover or tap the stack to expand all items.",
    triggers: "Click Push / Hover or Tap spread",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-open", label: "Stack Transition", type: "range", min: 120, max: 750, step: 10, unit: "ms", value: 350 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Receding cards scale down by 6% per layer with progressive opacity and blur, then unfold cleanly into a full list on hover or tap.",
    useWhen: [
      "Non-blocking background status notices where multiple events may arrive within a few seconds",
      "Compact notification corners that stay unobtrusive while letting users fan out recent items on demand"
    ],
    avoidWhen: [
      "Blocking errors or confirmations that require an explicit decision (use scale-dialog instead)",
      "Long-running parallel background jobs that need live progress aggregation (use task-stack-aggregation instead)"
    ],
    getExportCode(params) {
      const p = params || {};
      const openDur = clamp(parseFloat(p["--s-open"]) || 350, 120, 750);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ts-demo" id="ts-demo">
  <div class="ts-stack" data-stack aria-live="polite"></div>
  <button type="button" class="ts-btn" data-push>Push Notice</button>
</div>`;
      const css = `.ts-demo { --s-open: ${openDur}ms; --s-close: 250ms; --s-ease: ${ease}; display: flex; flex-direction: column; align-items: center; gap: 12px; font-family: system-ui, sans-serif; }
.ts-stack { position: relative; width: 248px; height: 136px; }
.ts-card { position: absolute; left: 0; right: 0; bottom: 0; padding: 11px 13px; border-radius: 13px; background: #fff; border: 1px solid #e2e5ec; box-shadow: 0 8px 20px -10px rgba(15, 23, 42, 0.16); display: flex; justify-content: space-between; font-size: 12.5px; transform-origin: bottom center; transition: transform var(--s-open) var(--s-ease), opacity var(--s-open) var(--s-ease), filter var(--s-open) var(--s-ease); }
.ts-card[data-depth="0"] { z-index: 3; transform: translateY(0) scale(1); opacity: 1; filter: blur(0); }
.ts-card[data-depth="1"] { z-index: 2; transform: translateY(-12px) scale(0.94); opacity: 0.72; filter: blur(0.6px); }
.ts-card[data-depth="2"] { z-index: 1; transform: translateY(-22px) scale(0.88); opacity: 0.44; filter: blur(1.2px); }
.ts-stack:hover .ts-card[data-depth="1"], .ts-stack.is-expanded .ts-card[data-depth="1"] { transform: translateY(-50px) scale(1); opacity: 1; filter: blur(0); }
.ts-stack:hover .ts-card[data-depth="2"], .ts-stack.is-expanded .ts-card[data-depth="2"] { transform: translateY(-100px) scale(1); opacity: 1; filter: blur(0); }
.ts-card.is-entering { transform: translateY(28px) scale(0.96); opacity: 0; filter: blur(2px); }
.ts-card.is-exiting { z-index: 0; transform: translateY(-34px) scale(0.82); opacity: 0; filter: blur(2px); pointer-events: none; transition: transform var(--s-close) var(--s-ease), opacity var(--s-close) var(--s-ease), filter var(--s-close) var(--s-ease); }
.ts-btn { height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12.5px; font-weight: 600; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ts-card { transition-duration: 0.01ms !important; transition-delay: 0ms !important; filter: none !important; } }`;
      const js = `const root = document.getElementById("ts-demo");
const stack = root.querySelector("[data-stack]");
const notes = ["Build passed in 1.2s", "Curves synced to CSS", "Preset saved locally", "Preview URL verified"];
let seq = 0;
function liveCards() { return Array.from(stack.children).filter((c) => !c.classList.contains("is-exiting")); }
function syncDepths() { const cards = liveCards(); cards.forEach((c, i) => { c.dataset.depth = String(Math.min(cards.length - 1 - i, 2)); }); }
function push(label) {
  const el = document.createElement("div");
  el.className = "ts-card is-entering";
  el.innerHTML = "<span>" + label + "</span><span>now</span>";
  stack.appendChild(el);
  const cards = liveCards();
  while (cards.length > 3) {
    const oldest = cards.shift();
    oldest.classList.add("is-exiting");
    oldest.removeAttribute("data-depth");
    setTimeout(() => oldest.remove(), 280);
  }
  syncDepths();
  void el.offsetHeight;
  requestAnimationFrame(() => el.classList.remove("is-entering"));
}
stack.addEventListener("click", () => stack.classList.toggle("is-expanded"));
root.querySelector("[data-push]").addEventListener("click", () => push(notes[seq++ % notes.length]));
push(notes[0]); push(notes[1]); seq = 2;`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-stack-wrap" data-target aria-live="polite"></div>
        <button type="button" class="st-trigger" data-push>Push Notice</button>
      `;
      const stack = container.querySelector("[data-target]");
      const samples = ["Build passed in 1.2s", "Curves synced to CSS", "Preset saved locally", "Preview URL verified"];
      let seq = 0;

      function getLiveCards() {
        return Array.from(stack.children).filter((c) => !c.classList.contains("is-exiting"));
      }

      function updateDepths() {
        const cards = getLiveCards();
        cards.forEach((c, idx) => {
          const depth = cards.length - 1 - idx;
          c.dataset.depth = String(Math.min(depth, 2));
        });
      }

      function evictCard(card) {
        if (!card || card.classList.contains("is-exiting")) return;
        if (ctx.isReducedMotion()) {
          card.remove();
          return;
        }
        card.classList.add("is-exiting");
        card.removeAttribute("data-depth");
        const closeBase = parseFloat(getComputedStyle(stack).getPropertyValue("--s-close")) || 250;
        const removeAfter = Math.max(40, ctx.scaledMs(closeBase) + 60);
        let removed = false;
        const finish = () => {
          if (removed) return;
          removed = true;
          card.remove();
        };
        card.addEventListener("transitionend", (e) => {
          if (e.propertyName === "opacity") finish();
        }, { once: true });
        ctx.setTimeout(finish, removeAfter);
      }

      function pushBanner(label) {
        const el = document.createElement("div");
        el.className = "st-banner is-entering";
        el.innerHTML = `<span>${label}</span><span class="ml-card-spec">now</span>`;
        stack.appendChild(el);
        const live = getLiveCards();
        while (live.length > 3) {
          evictCard(live.shift());
        }
        updateDepths();
        void el.offsetHeight;
        requestAnimationFrame(() => el.classList.remove("is-entering"));
        ctx.emit(`toast-stack → pushed "${label}" (depth=${getLiveCards().length})`);
      }

      stack.addEventListener("click", () => {
        const expanded = stack.classList.toggle("is-expanded");
        ctx.emit(`toast-stack → ${expanded ? "expanded (tap)" : "stacked"}`);
      });

      pushBanner(samples[0]);
      pushBanner(samples[1]);
      seq = 2;

      const trigger = () => pushBanner(samples[seq++ % samples.length]);
      container.querySelector("[data-push]").addEventListener("click", trigger);
      return { target: stack, trigger };
    }
  });

  reg.register({
    id: "validation-shake",
    title: "Segmented Validation Shake",
    category: "Feedback",
    tagline: "Tactile horizontal rejection shake on invalid input with automatic neutral recovery.",
    specLabel: "280ms shake · 3s auto-revert",
    hint: "Click Validate Invalid to trigger the shake & error hint; type or wait 3s for clean auto-revert.",
    triggers: "Click / Auto-revert / Input",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Shake Duration", type: "range", min: 140, max: 600, step: 20, unit: "ms", value: 280 },
      { key: "--s-dist", label: "Amplitude", type: "range", min: 2, max: 14, step: 1, unit: "px", value: 6 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Decaying horizontal oscillations mimic physical rejection while automatically clearing transient error highlights once acknowledged.",
    useWhen: [
      "Single-field form rejections (passcode, handle, promo code) paired with an explicit error message",
      "Immediate inline submission errors where clearing highlights on next keystroke reduces friction"
    ],
    avoidWhen: [
      "Unavailable inventory chips where a calm press-resistance detent is clearer (use variant-availability instead)",
      "Multi-field server validation summaries where shaking the whole page causes visual disorientation"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 280, 140, 600);
      const dist = clamp(parseFloat(p["--s-dist"]) || 6, 2, 14);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="vs-demo" id="vs-demo">
  <div class="vs-form" data-form>
    <input class="vs-input" type="text" value="invalid-token@" aria-label="Workspace handle" />
    <div class="vs-msg" role="alert">Only lowercase letters and hyphens allowed.</div>
  </div>
  <button type="button" class="vs-btn" data-validate>Validate Invalid</button>
</div>`;
      const css = `.vs-demo { --s-dur: ${dur}ms; --s-dist: ${dist}px; --s-ease: ${ease}; display: flex; flex-direction: column; align-items: center; gap: 10px; font-family: system-ui, sans-serif; }
.vs-form { width: 244px; display: flex; flex-direction: column; gap: 6px; }
.vs-input { width: 100%; height: 38px; padding: 0 12px; border-radius: 10px; border: 1.5px solid #cfd5e2; background: #fff; font-size: 13px; box-sizing: border-box; transition: border-color 220ms var(--s-ease), box-shadow 220ms var(--s-ease); }
.vs-form.is-error .vs-input { border-color: #d92d20; box-shadow: 0 0 0 3px rgba(217, 45, 32, 0.14); }
.vs-form.is-shaking .vs-input { animation: vs-shake var(--s-dur) var(--s-ease); }
.vs-msg { font-size: 12px; color: #d92d20; min-height: 18px; opacity: 0; transform: translateY(-3px); transition: opacity 200ms var(--s-ease), transform 200ms var(--s-ease); }
.vs-form.is-error .vs-msg { opacity: 1; transform: translateY(0); }
@keyframes vs-shake { 0%, 100% { transform: translateX(0); } 22% { transform: translateX(calc(var(--s-dist) * -1)); } 48% { transform: translateX(var(--s-dist)); } 74% { transform: translateX(calc(var(--s-dist) * -0.65)); } 90% { transform: translateX(calc(var(--s-dist) * 0.35)); } }
.vs-btn { height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12.5px; font-weight: 600; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .vs-form.is-shaking .vs-input { animation: none !important; } .vs-input, .vs-msg { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("vs-demo");
const form = root.querySelector("[data-form]");
const input = form.querySelector("input");
let revertTimer = null;
function trigger() {
  clearTimeout(revertTimer);
  form.classList.remove("is-shaking");
  void form.offsetWidth;
  form.classList.add("is-error", "is-shaking");
  revertTimer = setTimeout(() => form.classList.remove("is-error", "is-shaking"), 3000);
}
input.addEventListener("input", () => { clearTimeout(revertTimer); form.classList.remove("is-error", "is-shaking"); });
root.querySelector("[data-validate]").addEventListener("click", trigger);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-shake-form" data-target>
          <input class="st-shake-input" type="text" value="invalid-token@" aria-label="Workspace handle" />
          <div class="st-shake-msg" role="alert">Only lowercase letters and hyphens allowed.</div>
        </div>
        <button type="button" class="st-trigger" data-validate>Validate Invalid</button>
      `;
      const form = container.querySelector("[data-target]");
      const input = form.querySelector("input");
      let revertTimer = null;

      function triggerShake() {
        ctx.clearTimeout(revertTimer);
        form.classList.remove("is-shaking");
        void form.offsetWidth;
        form.classList.add("is-error", "is-shaking");
        const speed = ctx.isReducedMotion() ? 1 : ctx.speedMultiplier();
        const revertMs = Math.round(3000 * speed);
        ctx.emit(`validation-shake → triggered (auto-revert in ${(revertMs / 1000).toFixed(1)}s)`);
        revertTimer = ctx.setTimeout(() => {
          form.classList.remove("is-error", "is-shaking");
          ctx.emit("validation-shake → auto-reverted to neutral");
        }, revertMs);
      }

      input.addEventListener("input", () => {
        ctx.clearTimeout(revertTimer);
        form.classList.remove("is-error", "is-shaking");
      });
      container.querySelector("[data-validate]").addEventListener("click", triggerShake);
      return { target: form, trigger: triggerShake };
    }
  });

  reg.register({
    id: "confirm-check",
    title: "Composed Success Check",
    category: "Feedback",
    tagline: "Multi-track celebration combining fade, rotate, vertical bounce, de-blur, and SVG stroke draw.",
    specLabel: "500ms · 80ms stroke delay",
    hint: "Click Replay Check to fire all five synchronized animation tracks.",
    triggers: "Click Replay / Reset",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Master Duration", type: "range", min: 200, max: 1100, step: 20, unit: "ms", value: 500 },
      { key: "--s-delay", label: "Stroke Delay", type: "range", min: 0, max: 250, step: 10, unit: "ms", value: 80 },
      { key: "--s-ease", label: "Main Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Delaying the SVG checkmark stroke by 80ms lets the circular badge establish presence before the tick draws itself.",
    useWhen: [
      "Terminal completion moments such as payment succeeded, domain verified, or publish complete",
      "Empty-state completion cards where a brief multi-track icon reinforces finality"
    ],
    avoidWhen: [
      "Repetitive micro-actions like inline checkbox toggling or auto-saved form fields",
      "Partial batch operations where some items failed and require recovery (use partial-batch-reconciliation instead)"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 500, 200, 1100);
      const delay = clamp(parseFloat(p["--s-delay"]) || 80, 0, 250);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="cc-demo" id="cc-demo">
  <div class="cc-wrap is-in" data-wrap>
    <div class="cc-circle">
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
        <path class="cc-path" d="M6.5 14.5L11.8 19.5L21.5 9"/>
      </svg>
    </div>
  </div>
  <button type="button" class="cc-btn" data-replay>Replay Check</button>
</div>`;
      const css = `.cc-demo { --s-dur: ${dur}ms; --s-delay: ${delay}ms; --s-ease: ${ease}; display: flex; flex-direction: column; align-items: center; gap: 14px; font-family: system-ui, sans-serif; }
.cc-wrap { width: 68px; height: 68px; display: grid; place-items: center; }
.cc-circle { width: 60px; height: 60px; border-radius: 50%; background: #0d9468; color: #fff; display: grid; place-items: center; opacity: 0; transform: translateY(28px) rotate(65deg) scale(0.8); filter: blur(8px); }
.cc-wrap.is-in .cc-circle { animation: cc-fade var(--s-dur) var(--s-ease) forwards, cc-bob var(--s-dur) var(--s-ease) forwards; }
.cc-path { stroke-dasharray: 42; stroke-dashoffset: 42; }
.cc-wrap.is-in .cc-path { animation: cc-draw var(--s-dur) var(--s-ease) var(--s-delay) forwards; }
@keyframes cc-fade { to { opacity: 1; filter: blur(0); } }
@keyframes cc-bob { to { transform: translateY(0) rotate(0deg) scale(1); } }
@keyframes cc-draw { to { stroke-dashoffset: 0; } }
.cc-btn { height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12.5px; font-weight: 600; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .cc-circle, .cc-path { animation-duration: 0.01ms !important; animation-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("cc-demo");
const wrap = root.querySelector("[data-wrap]");
root.querySelector("[data-replay]").addEventListener("click", () => {
  wrap.classList.remove("is-in");
  void wrap.offsetWidth;
  wrap.classList.add("is-in");
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-check-wrap is-in" data-target>
          <div class="st-check-circle">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
              <path class="st-check-path" d="M6.5 14.5L11.8 19.5L21.5 9"/>
            </svg>
          </div>
        </div>
        <button type="button" class="st-trigger" data-replay>Replay Check</button>
      `;
      const wrap = container.querySelector("[data-target]");
      function replay() {
        wrap.classList.remove("is-in");
        void wrap.offsetWidth;
        wrap.classList.add("is-in");
        const cs = getComputedStyle(wrap);
        const durVal = (wrap.style.getPropertyValue("--s-dur") || cs.getPropertyValue("--s-dur") || "500ms").trim();
        const delayVal = (wrap.style.getPropertyValue("--s-delay") || cs.getPropertyValue("--s-delay") || "80ms").trim();
        ctx.emit(`confirm-check → replayed 5-track entrance (${durVal}, ${ctx.isReducedMotion() ? "0ms RM" : delayVal} stroke delay)`);
      }
      container.querySelector("[data-replay]").addEventListener("click", replay);
      return { target: wrap, trigger: replay };
    }
  });
})();
