/* Motion Lab Studies — Navigation Category (sliding-tabs, accordion-disclosure, page-transition) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  reg.register({
    id: "sliding-tabs",
    title: "Measured Sliding Tabs",
    category: "Navigation",
    tagline: "Segmented control whose active pill measures width and offset for fluid tracking.",
    specLabel: "250ms · measured pill",
    hint: "Click across tabs or use Left/Right/Home/End arrow keys to observe mid-flight redirection.",
    triggers: "Click / Arrow keys / Rapid interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Slide Duration", type: "range", min: 80, max: 700, step: 10, unit: "ms", value: 250 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Measures offsetLeft and offsetWidth of the target button on click and on ResizeObserver, keeping transform and width synchronized.",
    useWhen: [
      "View switchers and segmented filter bars with 2 to 5 mutually exclusive options",
      "Toolbars where variable-width labels need continuous spatial tracking on selection changes"
    ],
    avoidWhen: [
      "Long wrapping lists or vertical navigation sidebars where a sliding horizontal pill breaks continuity",
      "High-frequency keyboard command lists where instant selection without slide lag is clearer (use command-selection instead)"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 250, 80, 700);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="tabs-box" id="tabs-demo">
  <div class="tabs-bar" role="tablist" aria-label="View switcher">
    <div class="tabs-pill" data-pill></div>
    <button type="button" class="tab-btn" role="tab" aria-selected="true">Overview</button>
    <button type="button" class="tab-btn" role="tab" aria-selected="false">Curves</button>
    <button type="button" class="tab-btn" role="tab" aria-selected="false">Tokens</button>
    <button type="button" class="tab-btn" role="tab" aria-selected="false">Export</button>
  </div>
</div>`;
      const css = `.tabs-box { --s-dur: ${dur}ms; --s-ease: ${ease}; font-family: system-ui, sans-serif; display: inline-flex; }
.tabs-bar { position: relative; display: inline-flex; padding: 4px; border-radius: 12px; background: #f2f4f8; border: 1px solid #e2e5ec; }
.tabs-pill { position: absolute; top: 4px; left: 0; height: calc(100% - 8px); border-radius: 8px; background: #fff; box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08); transition: transform var(--s-dur) var(--s-ease), width var(--s-dur) var(--s-ease); }
.tab-btn { position: relative; z-index: 1; border: 0; background: transparent; padding: 7px 12px; font-size: 12.5px; font-weight: 600; color: #5b6270; cursor: pointer; transition: color var(--s-dur) var(--s-ease); }
.tab-btn[aria-selected="true"] { color: #14171f; }
@media (prefers-reduced-motion: reduce) { .tabs-pill, .tab-btn { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("tabs-demo");
const pill = root.querySelector("[data-pill]");
const btns = Array.from(root.querySelectorAll(".tab-btn"));
let active = 0;
function position(idx, instant) {
  const el = btns[idx];
  if (!el) return;
  if (instant) pill.style.transition = "none";
  pill.style.width = el.offsetWidth + "px";
  pill.style.transform = "translateX(" + el.offsetLeft + "px)";
  if (instant) { void pill.offsetWidth; pill.style.transition = ""; }
}
btns.forEach((b, i) => b.addEventListener("click", () => {
  active = i;
  btns.forEach((x, j) => x.setAttribute("aria-selected", String(j === i)));
  position(i, false);
}));
requestAnimationFrame(() => position(0, true));
if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => position(active, true)).observe(root);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const tabs = ["Overview", "Curves", "Tokens", "Export"];
      container.innerHTML = `
        <div class="st-tabs-box" data-target>
          <div class="st-tabs-bar" role="tablist" aria-label="Measured tabs demo">
            <div class="st-tabs-pill" data-pill></div>
            ${tabs.map((t, i) => `<button type="button" class="st-tab-btn" role="tab" aria-selected="${i === 0}" data-idx="${i}">${t}</button>`).join("")}
          </div>
          <div class="st-tabs-caption" data-cap>Active panel: Overview</div>
        </div>
      `;
      const box = container.querySelector("[data-target]");
      const bar = container.querySelector(".st-tabs-bar");
      const pill = container.querySelector("[data-pill]");
      const btns = Array.from(container.querySelectorAll(".st-tab-btn"));
      const cap = container.querySelector("[data-cap]");
      let activeIdx = 0;

      function positionPill(idx, instant) {
        const el = btns[idx];
        if (!el) return;
        if (instant) pill.style.transition = "none";
        pill.style.width = `${el.offsetWidth}px`;
        pill.style.transform = `translateX(${el.offsetLeft}px)`;
        if (instant) {
          void pill.offsetWidth;
          pill.style.transition = "";
        }
      }

      const kb = window.MotionLabApp && window.MotionLabApp.bindTablistKeys
        ? window.MotionLabApp.bindTablistKeys(bar, () => btns, () => activeIdx, (i) => select(i))
        : null;
      if (kb) ctx.onCleanup(() => kb.destroy());

      function select(idx) {
        activeIdx = idx;
        btns.forEach((b, i) => b.setAttribute("aria-selected", String(i === idx)));
        if (kb) kb.sync(idx);
        positionPill(idx, false);
        cap.textContent = `Active panel: ${tabs[idx]}`;
        ctx.emit(`sliding-tabs → "${tabs[idx]}" (x=${btns[idx].offsetLeft}px, w=${btns[idx].offsetWidth}px)`);
      }

      btns.forEach((b, i) => b.addEventListener("click", () => select(i)));
      requestAnimationFrame(() => positionPill(0, true));
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => positionPill(activeIdx, true));
        ro.observe(box);
        ctx.onCleanup(() => ro.disconnect());
      }

      return { target: box, trigger: () => select((activeIdx + 1) % tabs.length) };
    }
  });

  reg.register({
    id: "accordion-disclosure",
    title: "Grid-Row Accordion",
    category: "Navigation",
    tagline: "Intrinsic height disclosure driven by CSS grid-template-rows with synced chevron flip.",
    specLabel: "250ms · 0fr ↔ 1fr",
    hint: "Click either section header to expand, collapse, or reverse mid-animation.",
    triggers: "Click / Toggle / Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Expand / Collapse", type: "range", min: 100, max: 700, step: 10, unit: "ms", value: 250 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Animates grid-template-rows from 0fr to 1fr without hardcoded max-height hacks, preserving exact content height.",
    useWhen: [
      "Settings groups, FAQs, and progressive-disclosure panels with variable text height",
      "Collapsible sections that must reverse smoothly mid-flight without measuring scrollHeight in JS"
    ],
    avoidWhen: [
      "Multi-level hierarchical file trees with nested guide rails (use tree-branch-disclosure instead)",
      "Side-by-side split-pane workspace layouts that resize horizontally"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 250, 100, 700);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="acc" id="acc-demo">
  <div class="acc-item">
    <button type="button" class="acc-head" aria-expanded="true" data-acc="0"><span>Interruptible Physics</span><span class="acc-chev">▾</span></button>
    <div class="acc-panel is-open" data-panel="0"><div class="acc-inner"><div class="acc-body">CSS grid rows transition smoothly between 0fr and 1fr without measuring pixels.</div></div></div>
  </div>
  <div class="acc-item">
    <button type="button" class="acc-head" aria-expanded="false" data-acc="1"><span>Asymmetric Timing</span><span class="acc-chev">▾</span></button>
    <div class="acc-panel" data-panel="1"><div class="acc-inner"><div class="acc-body">Entrances take 250ms to register clearly while exits settle briskly.</div></div></div>
  </div>
</div>`;
      const css = `.acc { --s-dur: ${dur}ms; --s-ease: ${ease}; width: 268px; border-radius: 14px; background: #fff; border: 1px solid #e2e5ec; overflow: hidden; font-family: system-ui, sans-serif; }
.acc-item + .acc-item { border-top: 1px solid #e2e5ec; }
.acc-head { width: 100%; border: 0; background: transparent; padding: 12px 14px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 600; cursor: pointer; }
.acc-chev { transition: transform var(--s-dur) var(--s-ease); }
.acc-head[aria-expanded="true"] .acc-chev { transform: scaleY(-1); }
.acc-panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows var(--s-dur) var(--s-ease); }
.acc-panel.is-open { grid-template-rows: 1fr; }
.acc-inner { overflow: hidden; }
.acc-body { padding: 0 14px 12px; font-size: 12.5px; color: #5b6270; }
@media (prefers-reduced-motion: reduce) { .acc-panel, .acc-chev { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("acc-demo");
root.querySelectorAll("[data-acc]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const panel = root.querySelector('[data-panel="' + btn.dataset.acc + '"]');
    const next = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(next));
    panel.classList.toggle("is-open", next);
  });
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-acc" data-target>
          <div class="st-acc-item">
            <button type="button" class="st-acc-head" aria-expanded="true" data-acc="0">
              <span>Interruptible Physics</span>
              <svg class="st-acc-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <div class="st-acc-panel is-open" data-panel="0"><div class="st-acc-inner"><div class="st-acc-content">CSS grid rows transition smoothly between 0fr and 1fr without measuring pixels.</div></div></div>
          </div>
          <div class="st-acc-item">
            <button type="button" class="st-acc-head" aria-expanded="false" data-acc="1">
              <span>Asymmetric Timing</span>
              <svg class="st-acc-chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8l5 5 5-5" stroke-linecap="round" stroke-linejoin="round"/></svg>
            </button>
            <div class="st-acc-panel" data-panel="1"><div class="st-acc-inner"><div class="st-acc-content">Entrances take 250ms to register clearly while exits settle briskly.</div></div></div>
          </div>
        </div>
      `;
      const acc = container.querySelector("[data-target]");
      const heads = Array.from(container.querySelectorAll("[data-acc]"));
      function toggleIdx(idx) {
        const h = heads[idx];
        const panel = container.querySelector(`[data-panel="${idx}"]`);
        const next = h.getAttribute("aria-expanded") !== "true";
        h.setAttribute("aria-expanded", String(next));
        panel.classList.toggle("is-open", next);
        ctx.emit(`accordion #${idx + 1} → ${next ? "expanded (1fr)" : "collapsed (0fr)"}`);
      }
      heads.forEach((h, i) => h.addEventListener("click", () => toggleIdx(i)));
      return { target: acc, trigger: () => toggleIdx(1) };
    }
  });

  reg.register({
    id: "page-transition",
    title: "Directional View Slide",
    category: "Navigation",
    tagline: "Forward and backward drill-down view swap with directional offset and cross-blur.",
    specLabel: "250ms · ±10px + 3px blur",
    hint: "Select any item to slide forward, then click Back to reverse direction.",
    triggers: "Click Forward / Back",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Transition Duration", type: "range", min: 100, max: 700, step: 10, unit: "ms", value: 250 },
      { key: "--s-dist", label: "Slide Distance", type: "range", min: 4, max: 32, step: 2, unit: "px", value: 10 },
      { key: "--s-blur", label: "Cross Blur", type: "range", min: 0, max: 8, step: 0.5, unit: "px", value: 3 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Short spatial displacement paired with mild blur communicates hierarchy direction without causing motion fatigue.",
    useWhen: [
      "Nested settings drawers, popover sub-menus, and mobile master-detail drill-downs",
      "Sibling panels where left/right direction encodes parent-to-child hierarchy"
    ],
    avoidWhen: [
      "Peer tabs at the same hierarchy depth (use sliding-tabs instead)",
      "Large full-page views where full-screen filter blur impacts paint cost on low-power GPUs"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 250, 100, 700);
      const dist = clamp(parseFloat(p["--s-dist"]) || 10, 4, 32);
      const blur = clamp(parseFloat(p["--s-blur"]) || 3, 0, 8);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="pager" id="pager-demo">
  <div class="page is-active" data-p="0" aria-hidden="false">
    <button type="button" class="page-row" data-go="Motion Tokens">Motion Tokens →</button>
    <button type="button" class="page-row" data-go="Easing Presets">Easing Presets →</button>
  </div>
  <div class="page is-right" data-p="1" aria-hidden="true" inert>
    <button type="button" class="page-back" data-back>← Back</button>
    <strong data-title>Motion Tokens</strong>
    <span>Forward entry slides from +${dist}px with ${blur}px cross-blur.</span>
  </div>
</div>`;
      const css = `.pager { --s-dur: ${dur}ms; --s-dist: ${dist}px; --s-blur: ${blur}px; --s-ease: ${ease}; position: relative; width: 254px; height: 158px; border-radius: 16px; background: #fff; border: 1px solid #e2e5ec; overflow: hidden; font-family: system-ui, sans-serif; }
.page { position: absolute; inset: 0; padding: 14px; display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; transition: transform var(--s-dur) var(--s-ease), opacity var(--s-dur) var(--s-ease), filter var(--s-dur) var(--s-ease); }
.page.is-left { transform: translateX(calc(var(--s-dist) * -1)); opacity: 0; filter: blur(var(--s-blur)); pointer-events: none; }
.page.is-right { transform: translateX(var(--s-dist)); opacity: 0; filter: blur(var(--s-blur)); pointer-events: none; }
.page.is-active { transform: translateX(0); opacity: 1; filter: blur(0); pointer-events: auto; }
.page-row, .page-back { border: 1px solid #d7dce5; background: #f8f9fc; border-radius: 9px; padding: 8px 10px; text-align: left; font-size: 12.5px; cursor: pointer; }
.page-back { align-self: flex-start; padding: 5px 10px; }
@media (prefers-reduced-motion: reduce) { .page { transition-duration: 0.01ms !important; transition-delay: 0ms !important; filter: none !important; } }`;
      const js = `const root = document.getElementById("pager-demo");
const p0 = root.querySelector('[data-p="0"]');
const p1 = root.querySelector('[data-p="1"]');
const titleEl = root.querySelector("[data-title]");
function showPage(idx, title) {
  if (title) titleEl.textContent = title;
  p0.className = idx === 0 ? "page is-active" : "page is-left";
  p1.className = idx === 1 ? "page is-active" : "page is-right";
  p0.inert = idx !== 0; p0.setAttribute("aria-hidden", String(idx !== 0));
  p1.inert = idx !== 1; p1.setAttribute("aria-hidden", String(idx !== 1));
}
root.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => showPage(1, b.dataset.go)));
root.querySelector("[data-back]").addEventListener("click", () => showPage(0));`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="st-pager" data-target>
          <div class="st-page is-active" data-p="0" aria-hidden="false">
            <div style="font-size:12px;font-weight:700;color:var(--ml-ink-muted);">WORKSPACE</div>
            <button type="button" class="st-page-row" data-go="Motion Tokens"><span>Motion Tokens</span><span>→</span></button>
            <button type="button" class="st-page-row" data-go="Easing Presets"><span>Easing Presets</span><span>→</span></button>
          </div>
          <div class="st-page is-right" data-p="1" aria-hidden="true" inert>
            <button type="button" class="st-chip-btn" style="align-self:flex-start;" data-back>← Back</button>
            <strong style="font-size:14px;" data-detail-title>Motion Tokens</strong>
            <span style="font-size:12px;color:var(--ml-ink-secondary);">Forward entry slides from +10px with 3px cross-blur.</span>
          </div>
        </div>
      `;
      const pager = container.querySelector("[data-target]");
      const p0 = container.querySelector('[data-p="0"]');
      const p1 = container.querySelector('[data-p="1"]');
      const dt = container.querySelector("[data-detail-title]");
      const backBtn = container.querySelector("[data-back]");
      let depth = 0;

      function syncInert(activePage) {
        p0.inert = activePage !== 0;
        p0.setAttribute("aria-hidden", String(activePage !== 0));
        p1.inert = activePage !== 1;
        p1.setAttribute("aria-hidden", String(activePage !== 1));
      }

      function goForward(name) {
        depth = 1;
        dt.textContent = name || "Motion Tokens";
        p0.className = "st-page is-left";
        p1.className = "st-page is-active";
        syncInert(1);
        ctx.emit(`page-transition → forward to "${dt.textContent}"`);
      }
      function goBack() {
        depth = 0;
        p0.className = "st-page is-active";
        p1.className = "st-page is-right";
        syncInert(0);
        ctx.emit("page-transition → back to index");
      }

      syncInert(0);
      container.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => goForward(b.dataset.go)));
      backBtn.addEventListener("click", goBack);
      return { target: pager, trigger: () => (depth === 0 ? goForward("Motion Tokens") : goBack()) };
    }
  });
})();
