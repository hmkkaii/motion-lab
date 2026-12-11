/* Motion Lab Studies — Surfaces Category (adaptive-card, origin-menu, scale-dialog) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  reg.register({
    id: "adaptive-card",
    title: "Adaptive Card Resize",
    category: "Surfaces",
    tagline: "Smooth width and height continuity when a surface toggles density.",
    specLabel: "300ms · smooth-out",
    hint: "Click Toggle Size repeatedly (including mid-transition) to inspect smooth width/height reversal.",
    triggers: "Click / Mid-flight interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Duration", type: "range", min: 100, max: 900, step: 20, unit: "ms", value: 300 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Uses a decelerating smooth-out curve so layout changes feel responsive immediately on click and settle cleanly without bounce.",
    useWhen: [
      "Floating status cards or compact inspector widgets switching between summary and expanded density",
      "Isolated surfaces that change proportion on direct user toggle and must reverse cleanly mid-flight"
    ],
    avoidWhen: [
      "Dense multi-card grids where animating width/height causes neighboring rows to reflow every frame",
      "Full-screen navigation transitions better served by a dedicated layout or route swap"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 300, 100, 900);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ac-wrap" id="ac-demo">
  <div class="ac-card" data-card>
    <div class="ac-head"><span>Release Build</span><span class="ac-dot"></span></div>
    <div class="ac-bar w90"></div>
    <div class="ac-bar w60"></div>
    <div class="ac-bar w80"></div>
  </div>
  <button type="button" class="ac-btn" data-toggle aria-pressed="false">Toggle Size</button>
</div>`;
      const css = `.ac-wrap { --s-dur: ${dur}ms; --s-ease: ${ease}; display: flex; flex-direction: column; align-items: center; gap: 12px; font-family: system-ui, sans-serif; }
.ac-card { width: 232px; height: 112px; padding: 14px; border-radius: 16px; background: #fff; border: 1px solid #e2e5ec; box-shadow: 0 8px 20px -10px rgba(15, 23, 42, 0.16); display: flex; flex-direction: column; gap: 8px; overflow: hidden; transition: width var(--s-dur) var(--s-ease), height var(--s-dur) var(--s-ease); }
.ac-card.is-compact { width: 162px; height: 138px; }
.ac-head { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 600; color: #14171f; }
.ac-dot { width: 8px; height: 8px; border-radius: 50%; background: #0d9468; }
.ac-bar { height: 9px; border-radius: 99px; background: #eef0f5; }
.ac-bar.w90 { width: 90%; }
.ac-bar.w60 { width: 60%; }
.ac-bar.w80 { width: 80%; }
.ac-btn { height: 32px; padding: 0 13px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12.5px; font-weight: 600; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ac-card { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("ac-demo");
const card = root.querySelector("[data-card]");
const btn = root.querySelector("[data-toggle]");
let compact = false;
btn.addEventListener("click", () => {
  compact = !compact;
  card.classList.toggle("is-compact", compact);
  btn.setAttribute("aria-pressed", String(compact));
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-resize-card" data-target>
          <div class="st-resize-head"><span>Release Build</span><span class="st-resize-dot"></span></div>
          <div class="st-bar w92"></div>
          <div class="st-bar w60"></div>
          <div class="st-bar w80"></div>
          <div class="st-bar w45"></div>
        </div>
        <button type="button" class="st-trigger" data-action>Toggle Size</button>
      `;
      const card = container.querySelector("[data-target]");
      const btn = container.querySelector("[data-action]");
      let compact = false;
      const toggle = () => {
        compact = !compact;
        card.classList.toggle("is-compact", compact);
        btn.setAttribute("aria-pressed", String(compact));
        ctx.emit(`adaptive-card → ${compact ? "compact (162×138)" : "expanded (232×112)"}`);
      };
      btn.addEventListener("click", toggle);
      return { target: card, trigger: toggle };
    }
  });

  reg.register({
    id: "origin-menu",
    title: "Origin-Aware Action Menu",
    category: "Surfaces",
    tagline: "Anchored popover growing from its trigger with asymmetric open and close timings.",
    specLabel: "250ms in / 150ms out",
    hint: "Click Actions to open/close, pick an item, or press Escape / click outside.",
    triggers: "Click / Outside dismiss / Escape / Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-open-dur", label: "Open Duration", type: "range", min: 100, max: 700, step: 10, unit: "ms", value: 250 },
      { key: "--s-close-dur", label: "Close Duration", type: "range", min: 60, max: 500, step: 10, unit: "ms", value: 150 },
      { key: "--s-pre-scale", label: "Open Start Scale", type: "range", min: 0.85, max: 0.99, step: 0.01, unit: "", value: 0.97 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Transform origin locks to top-center so the surface expands from its button; closing is 100ms faster with softer scale (0.99) to stay out of the user's way.",
    useWhen: [
      "Contextual dropdown menus and toolbar popovers anchored directly to a trigger button",
      "Menus requiring crisp keyboard Escape dismissal and fast asymmetric close"
    ],
    avoidWhen: [
      "Triggers sitting near viewport edges that need dynamic collision flipping (use edge-aware-anchor instead)",
      "Multi-step modal workflows that require a full backdrop veil"
    ],
    getExportCode(params) {
      const p = params || {};
      const openDur = clamp(parseFloat(p["--s-open-dur"]) || 250, 100, 700);
      const closeDur = clamp(parseFloat(p["--s-close-dur"]) || 150, 60, 500);
      const preScale = clamp(parseFloat(p["--s-pre-scale"]) || 0.97, 0.85, 0.99);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="om-anchor" id="om-demo">
  <button type="button" class="om-btn" data-toggle aria-expanded="false" aria-haspopup="menu">Actions ▾</button>
  <div class="om-pop" role="menu" data-pop>
    <button type="button" class="om-item is-selected" role="menuitem">Duplicate</button>
    <button type="button" class="om-item" role="menuitem">Inspect Tokens</button>
    <button type="button" class="om-item" role="menuitem">Export Preset</button>
  </div>
</div>`;
      const css = `.om-anchor { --s-open-dur: ${openDur}ms; --s-close-dur: ${closeDur}ms; --s-pre-scale: ${preScale}; --s-ease: ${ease}; position: relative; display: inline-flex; flex-direction: column; align-items: center; font-family: system-ui, sans-serif; }
.om-btn { height: 36px; padding: 0 14px; border-radius: 10px; border: 1px solid #cfd5e2; background: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
.om-pop { position: absolute; top: 44px; width: 196px; padding: 6px; border-radius: 14px; background: #fff; border: 1px solid #e2e5ec; box-shadow: 0 16px 32px -12px rgba(15, 23, 42, 0.18); transform-origin: top center; opacity: 0; transform: translateY(-4px) scale(var(--s-pre-scale)); pointer-events: none; transition: opacity var(--s-close-dur) var(--s-ease), transform var(--s-close-dur) var(--s-ease); }
.om-pop.is-open { opacity: 1; transform: translateY(0) scale(1); pointer-events: auto; transition: opacity var(--s-open-dur) var(--s-ease), transform var(--s-open-dur) var(--s-ease); }
.om-pop.is-closing { opacity: 0; transform: translateY(-2px) scale(0.99); }
.om-item { width: 100%; border: 0; background: transparent; padding: 8px 10px; border-radius: 8px; text-align: left; font-size: 13px; cursor: pointer; }
.om-item:hover { background: #f3f5f8; }
.om-item.is-selected { color: #2257f2; font-weight: 600; }
@media (prefers-reduced-motion: reduce) { .om-pop { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("om-demo");
const btn = root.querySelector("[data-toggle]");
const pop = root.querySelector("[data-pop]");
const items = Array.from(pop.querySelectorAll(".om-item"));
let open = false;
function setOpen(next, restore) {
  if (next === open) return;
  open = next;
  btn.setAttribute("aria-expanded", String(open));
  if (open) { pop.classList.remove("is-closing"); void pop.offsetWidth; pop.classList.add("is-open"); }
  else { pop.classList.remove("is-open"); pop.classList.add("is-closing"); if (restore) btn.focus(); }
}
pop.addEventListener("transitionend", (e) => { if (!open && e.propertyName === "opacity") pop.classList.remove("is-closing"); });
btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!open, false); });
items.forEach((it) => it.addEventListener("click", () => { items.forEach((x) => x.classList.remove("is-selected")); it.classList.add("is-selected"); setOpen(false, true); }));
document.addEventListener("click", (e) => { if (open && !root.contains(e.target)) setOpen(false, false); });
document.addEventListener("keydown", (e) => { if (open && e.key === "Escape") { e.preventDefault(); setOpen(false, true); } });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-menu-anchor">
          <button type="button" class="st-menu-btn" data-toggle aria-expanded="false" aria-haspopup="menu">
            <span>Actions</span>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </button>
          <div class="st-menu-pop" role="menu" data-target>
            <button type="button" class="st-menu-item is-selected" role="menuitem" data-item="Duplicate"><span>Duplicate</span><span class="ml-card-spec">⌘D</span></button>
            <button type="button" class="st-menu-item" role="menuitem" data-item="Inspect"><span>Inspect Tokens</span><span class="ml-card-spec">⌘I</span></button>
            <button type="button" class="st-menu-item" role="menuitem" data-item="Export"><span>Export Preset</span><span class="ml-card-spec">⌘E</span></button>
          </div>
        </div>
      `;
      const btn = container.querySelector("[data-toggle]");
      const pop = container.querySelector("[data-target]");
      const items = Array.from(pop.querySelectorAll("[data-item]"));
      let open = false;

      function setOpen(next, reason, restoreFocus) {
        if (next === open) return;
        open = next;
        btn.setAttribute("aria-expanded", String(open));
        const cs = getComputedStyle(pop);
        const openDur = (pop.style.getPropertyValue("--s-open-dur") || cs.getPropertyValue("--s-open-dur") || "250ms").trim();
        const closeDur = (pop.style.getPropertyValue("--s-close-dur") || cs.getPropertyValue("--s-close-dur") || "150ms").trim();
        const preScale = (pop.style.getPropertyValue("--s-pre-scale") || cs.getPropertyValue("--s-pre-scale") || "0.97").trim();

        if (open) {
          pop.classList.remove("is-closing");
          void pop.offsetWidth;
          pop.classList.add("is-open");
          ctx.emit(`origin-menu → open (${openDur}, scale ${preScale}→1)`);
        } else {
          pop.classList.remove("is-open");
          pop.classList.add("is-closing");
          ctx.emit(`origin-menu → close (${reason ? `${reason}, ` : ""}${closeDur}, scale 1→0.99)`);
          if (restoreFocus) btn.focus();
        }
      }

      pop.addEventListener("transitionend", (e) => {
        if (!open && e.propertyName === "opacity") pop.classList.remove("is-closing");
      });

      btn.addEventListener("click", (e) => { e.stopPropagation(); setOpen(!open); });
      items.forEach((it) => {
        it.addEventListener("click", () => {
          items.forEach((x) => x.classList.remove("is-selected"));
          it.classList.add("is-selected");
          ctx.emit(`origin-menu selected "${it.dataset.item}"`);
          setOpen(false, "selected", true);
        });
      });

      const onDocClick = (e) => {
        if (open && !pop.contains(e.target) && !btn.contains(e.target)) {
          setOpen(false, "outside click", false);
        }
      };
      const onDocKeydown = (e) => {
        if (!open) return;
        if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false, "Escape", true);
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const cur = items.indexOf(document.activeElement);
          const delta = e.key === "ArrowDown" ? 1 : -1;
          const nextIdx = cur === -1 ? 0 : (cur + delta + items.length) % items.length;
          items[nextIdx].focus();
        }
      };
      document.addEventListener("click", onDocClick);
      document.addEventListener("keydown", onDocKeydown);
      ctx.onCleanup(() => {
        document.removeEventListener("click", onDocClick);
        document.removeEventListener("keydown", onDocKeydown);
      });

      return { target: pop, trigger: () => setOpen(!open) };
    }
  });

  reg.register({
    id: "scale-dialog",
    title: "Focal Scale Dialog",
    category: "Surfaces",
    tagline: "Centered confirmation dialog pairing subtle 0.96 scale with a soft backdrop veil.",
    specLabel: "250ms in / 150ms out",
    hint: "Open the dialog, close via Cancel, backdrop click, or Escape key (focus returns to trigger).",
    triggers: "Click / Backdrop / Escape",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-open-dur", label: "Open Duration", type: "range", min: 100, max: 700, step: 10, unit: "ms", value: 250 },
      { key: "--s-close-dur", label: "Close Duration", type: "range", min: 60, max: 500, step: 10, unit: "ms", value: 150 },
      { key: "--s-scale", label: "Closed Scale", type: "range", min: 0.85, max: 0.99, step: 0.01, unit: "", value: 0.96 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Starting at 0.96 instead of 0.8 keeps focal modals crisp and architectural rather than cartoonish.",
    useWhen: [
      "Destructive or release-locking confirmations that require explicit user decision before continuing",
      "Focused modal overlays needing fast asymmetric exit and reliable focus restoration"
    ],
    avoidWhen: [
      "Transient status confirmations that should not block background work (use toast-stack instead)",
      "Mobile bottom-anchored action pickers where thumb-reachable sheets fit better"
    ],
    getExportCode(params) {
      const p = params || {};
      const openDur = clamp(parseFloat(p["--s-open-dur"]) || 250, 100, 700);
      const closeDur = clamp(parseFloat(p["--s-close-dur"]) || 150, 60, 500);
      const scale = clamp(parseFloat(p["--s-scale"]) || 0.96, 0.85, 0.99);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="sd-wrap" id="sd-demo">
  <button type="button" class="sd-open" data-open>Open Dialog</button>
  <div class="sd-veil" data-veil aria-hidden="true" inert>
    <div class="sd-box" role="dialog" aria-modal="true" aria-label="Publish Snapshot">
      <h3>Publish Snapshot?</h3>
      <p>Motion tokens will lock to this release preset and remain reversible.</p>
      <div class="sd-actions">
        <button type="button" data-close>Cancel</button>
        <button type="button" class="is-primary" data-confirm>Confirm</button>
      </div>
    </div>
  </div>
</div>`;
      const css = `.sd-wrap { --s-open-dur: ${openDur}ms; --s-close-dur: ${closeDur}ms; --s-scale: ${scale}; --s-ease: ${ease}; position: relative; min-height: 220px; display: grid; place-items: center; font-family: system-ui, sans-serif; }
.sd-open { height: 36px; padding: 0 14px; border-radius: 10px; border: 0; background: #14171f; color: #fff; font-size: 13px; font-weight: 600; cursor: pointer; }
.sd-veil { position: absolute; inset: 0; background: rgba(20, 22, 26, 0.24); display: grid; place-items: center; opacity: 0; pointer-events: none; transition: opacity var(--s-close-dur) var(--s-ease); }
.sd-veil.is-open { opacity: 1; pointer-events: auto; transition: opacity var(--s-open-dur) var(--s-ease); }
.sd-box { width: 248px; padding: 16px; border-radius: 16px; background: #fff; border: 1px solid #e2e5ec; box-shadow: 0 18px 36px -12px rgba(15, 23, 42, 0.2); transform: scale(var(--s-scale)); opacity: 0; transition: transform var(--s-close-dur) var(--s-ease), opacity var(--s-close-dur) var(--s-ease); }
.sd-veil.is-open .sd-box { transform: scale(1); opacity: 1; transition: transform var(--s-open-dur) var(--s-ease), opacity var(--s-open-dur) var(--s-ease); }
.sd-box h3 { margin: 0 0 6px; font-size: 14px; }
.sd-box p { margin: 0 0 14px; font-size: 12.5px; color: #5b6270; }
.sd-actions { display: flex; justify-content: flex-end; gap: 8px; }
.sd-actions button { height: 30px; padding: 0 11px; border-radius: 999px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer; }
.sd-actions button.is-primary { background: #14171f; border-color: #14171f; color: #fff; }
@media (prefers-reduced-motion: reduce) { .sd-veil, .sd-box { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("sd-demo");
const openBtn = root.querySelector("[data-open]");
const veil = root.querySelector("[data-veil]");
const closeBtn = veil.querySelector("[data-close]");
let open = false, focusTimer = null;
function setOpen(next, restore) {
  if (next === open) return;
  clearTimeout(focusTimer);
  focusTimer = null;
  open = next;
  veil.classList.toggle("is-open", open);
  veil.setAttribute("aria-hidden", String(!open));
  veil.inert = !open;
  if (open) focusTimer = setTimeout(() => { focusTimer = null; if (open) closeBtn.focus(); }, 40);
  else if (restore) openBtn.focus();
}
openBtn.addEventListener("click", () => setOpen(true, false));
closeBtn.addEventListener("click", () => setOpen(false, true));
veil.querySelector("[data-confirm]").addEventListener("click", () => setOpen(false, true));
veil.addEventListener("click", (e) => { if (e.target === veil) setOpen(false, true); });
document.addEventListener("keydown", (e) => { if (open && e.key === "Escape") { e.preventDefault(); setOpen(false, true); } });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-dialog-wrap">
          <button type="button" class="ml-btn ml-btn-primary" data-open>Open Dialog</button>
          <div class="st-dialog-veil" data-target aria-hidden="true" inert>
            <div class="st-dialog-box" role="dialog" aria-modal="true" aria-label="Publish Snapshot">
              <h3 class="st-dialog-title">Publish Snapshot?</h3>
              <p class="st-dialog-body">Motion tokens will lock to this release preset and remain reversible.</p>
              <div class="st-dialog-actions">
                <button type="button" class="st-chip-btn" data-close>Cancel</button>
                <button type="button" class="st-chip-btn" style="background:var(--ml-ink);color:var(--ml-bg);border-color:var(--ml-ink);" data-confirm>Confirm</button>
              </div>
            </div>
          </div>
        </div>
      `;
      const openBtn = container.querySelector("[data-open]");
      const veil = container.querySelector("[data-target]");
      const closeBtn = veil.querySelector("[data-close]");
      const confirmBtn = veil.querySelector("[data-confirm]");
      let open = false;
      let focusTimer = null;

      function setOpen(next, reason, restoreFocus) {
        if (next === open) return;
        ctx.clearTimeout(focusTimer);
        focusTimer = null;
        open = next;
        veil.classList.toggle("is-open", open);
        veil.setAttribute("aria-hidden", String(!open));
        veil.inert = !open;
        const cs = getComputedStyle(veil);
        const openDur = (veil.style.getPropertyValue("--s-open-dur") || cs.getPropertyValue("--s-open-dur") || "250ms").trim();
        const closeDur = (veil.style.getPropertyValue("--s-close-dur") || cs.getPropertyValue("--s-close-dur") || "150ms").trim();
        const scale = (veil.style.getPropertyValue("--s-scale") || cs.getPropertyValue("--s-scale") || "0.96").trim();
        ctx.emit(`scale-dialog → ${open ? `open (${openDur}, ${scale}→1)` : `close (${reason || closeDur})`}`);
        if (open) {
          focusTimer = ctx.setTimeout(() => {
            focusTimer = null;
            if (open) closeBtn.focus();
          }, ctx.isReducedMotion() ? 0 : 40);
        } else if (restoreFocus) {
          openBtn.focus();
        }
      }

      openBtn.addEventListener("click", () => setOpen(true));
      closeBtn.addEventListener("click", () => setOpen(false, "cancel", true));
      confirmBtn.addEventListener("click", () => setOpen(false, "confirmed", true));
      veil.addEventListener("click", (e) => { if (e.target === veil) setOpen(false, "backdrop", true); });

      const onDocKeydown = (e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          setOpen(false, "Escape", true);
        }
      };
      document.addEventListener("keydown", onDocKeydown);
      ctx.onCleanup(() => {
        ctx.clearTimeout(focusTimer);
        document.removeEventListener("keydown", onDocKeydown);
      });

      return { target: veil, trigger: () => setOpen(!open, "toggle", !open) };
    }
  });
})();
