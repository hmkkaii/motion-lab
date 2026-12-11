/* Motion Lab Studies — Wave 1C Group B (responsive-preview-resize, code-focus-spotlight, content-replacement-continuity) */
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

  function getSpeedMultiplier(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  /* ==========================================================================
   * 22. Responsive Preview Resize (Surfaces)
   * ========================================================================== */
  reg.register({
    id: "responsive-preview-resize",
    title: "Responsive Preview Resize",
    category: "Surfaces",
    tagline: "Damped viewport container width morph between Desktop, Tablet, and Mobile with live container-query layout reflow.",
    specLabel: "300ms · @container reflow",
    hint: "Switch Desktop, Tablet, and Mobile to watch the preview bezel adapt smoothly while internal cards reflow via CSS container queries.",
    triggers: "Desktop / Tablet / Mobile",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Resize Duration", type: "range", min: 140, max: 520, step: 20, unit: "ms", value: 300 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Uses container-type inline-size on the preview frame so changing frame width triggers authentic responsive breakpoint reflow inside the preview while smoothly adapting bezel radius and pixel readout.",
    useWhen: [
      "AI webpage builders and artifact previews testing desktop vs mobile layouts inline",
      "Design system sandboxes and email/CMS previewers switching viewport presets"
    ],
    avoidWhen: [
      "Vertical accordion or text height expansion (use adaptive-card instead)",
      "Full-page browser redirects where the host viewport itself changes"
    ],
    scenarios: [
      "Checking how an AI-generated pricing page collapses from 2 columns to 1 column on mobile",
      "Interrupting a desktop-to-mobile resize midway by tapping Tablet immediately",
      "Respecting Reduced Motion by snapping frame width instantly without visual lag"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 300, 140, 520);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="rp-demo" id="rp-demo">
  <div class="rp-stage">
    <div class="rp-frame" data-frame data-bp="desktop">
      <div class="rp-bar"><span>lumen.page</span><span data-label>Desktop</span></div>
      <div class="rp-grid">
        <div class="rp-card"><strong>Starter</strong><span>¥0 / mo</span></div>
        <div class="rp-card"><strong>Pro</strong><span>¥96 / mo</span></div>
      </div>
    </div>
  </div>
  <div class="rp-actions">
    <button type="button" data-bp="desktop">Desktop</button>
    <button type="button" data-bp="tablet">Tablet</button>
    <button type="button" data-bp="mobile">Mobile</button>
  </div>
</div>`;
      const css = `.rp-demo { --s-dur: ${dur}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.rp-stage { padding: 12px; border-radius: 12px; background: #f3f5f8; border: 1px solid #e2e5ec; display: flex; justify-content: center; }
.rp-frame { width: 100%; border-radius: 8px; background: #fff; border: 1px solid #d5dae3; overflow: hidden; container-type: inline-size; transition: width var(--s-dur) var(--s-ease), border-radius var(--s-dur) var(--s-ease); }
.rp-frame[data-bp="tablet"] { width: 72%; border-radius: 12px; }
.rp-frame[data-bp="mobile"] { width: 46%; border-radius: 16px; }
.rp-bar { padding: 5px 9px; border-bottom: 1px solid #e8ebf1; display: flex; justify-content: space-between; font-size: 11px; color: #5b6270; font-family: ui-monospace, monospace; }
.rp-grid { padding: 9px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.rp-card { padding: 8px; border-radius: 8px; background: #f7f8fb; border: 1px solid #e6e9f0; display: flex; flex-direction: column; gap: 2px; font-size: 12px; }
@container (max-width: 210px) { .rp-grid { grid-template-columns: 1fr; } }
.rp-actions { display: flex; gap: 6px; }
.rp-actions button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .rp-frame { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("rp-demo");
const frame = root.querySelector("[data-frame]");
const label = root.querySelector("[data-label]");
root.querySelectorAll("[data-bp]").forEach((btn) => {
  btn.addEventListener("click", () => {
    frame.dataset.bp = btn.dataset.bp;
    label.textContent = btn.textContent;
  });
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-rp-shell";
      shell.innerHTML = `
        <div class="st-rp-stage">
          <div class="st-rp-frame" data-frame data-bp="desktop">
            <div class="st-rp-chrome">
              <span class="st-rp-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span data-width>1280px · 2 col</span>
            </div>
            <div class="st-rp-content">
              <div class="st-rp-card"><strong>Starter</strong><span>¥0 / mo</span></div>
              <div class="st-rp-card"><strong>Pro Annual</strong><span>¥96 / mo</span></div>
            </div>
          </div>
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">
            <button type="button" class="st-wc-btn is-active" data-bp="desktop">Desktop</button>
            <button type="button" class="st-wc-btn" data-bp="tablet">Tablet</button>
            <button type="button" class="st-wc-btn" data-bp="mobile">Mobile</button>
          </div>
          <span class="st-wc-meta" data-state>Desktop</span>
        </div>
      `;
      container.appendChild(shell);

      const frame = shell.querySelector("[data-frame]");
      const widthEl = shell.querySelector("[data-width]");
      const stateEl = shell.querySelector("[data-state]");
      const LABELS = {
        desktop: ["1280px · 2 col", "Desktop"],
        tablet: ["768px · 2 col", "Tablet"],
        mobile: ["390px · 1 col", "Mobile"]
      };
      const order = ["desktop", "tablet", "mobile"];
      let current = "desktop";

      function setBp(bp) {
        current = bp;
        frame.dataset.bp = bp;
        widthEl.textContent = LABELS[bp][0];
        stateEl.textContent = LABELS[bp][1];
        shell.querySelectorAll(".st-sr-actions [data-bp]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.bp === bp);
        });
        ctx.emit(`Responsive Preview Resize · ${LABELS[bp][1]} (${LABELS[bp][0]})`);
      }

      shell.querySelectorAll("[data-bp]").forEach((btn) => {
        btn.addEventListener("click", () => setBp(btn.dataset.bp));
      });

      function cycle() {
        setBp(order[(order.indexOf(current) + 1) % order.length]);
      }

      return {
        target: shell,
        trigger: cycle,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 23. Code Focus Spotlight (Navigation)
   * ========================================================================== */
  const CS_SECTIONS = [
    {
      id: "hero",
      label: "Hero",
      lines: [
        [1, "<header class=\"hero\">"],
        [2, "  <h1>Lumen Note Workspace</h1>"]
      ]
    },
    {
      id: "pricing",
      label: "Pricing",
      lines: [
        [3, "const annual = Math.round(120 * 0.8 * 12);"],
        [4, "priceEl.textContent = `¥${annual / 12}/mo`;"]
      ]
    },
    {
      id: "sandbox",
      label: "Sandbox",
      lines: [
        [5, "<iframe sandbox=\"allow-scripts\""],
        [6, "  referrerpolicy=\"no-referrer\" />"]
      ]
    }
  ];

  reg.register({
    id: "code-focus-spotlight",
    title: "Code Focus Spotlight",
    category: "Navigation",
    tagline: "Variable-height vertical aperture mask and accent rail that spotlight a target code block while softly dimming surrounding lines.",
    specLabel: "240ms · line aperture",
    hint: "Jump across Hero, Pricing, and Sandbox sections to inspect measured aperture gliding and non-focused line dimming.",
    triggers: "Section Click / Replay Cycle",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Glide Duration", type: "range", min: 120, max: 420, step: 20, unit: "ms", value: 240 },
      { key: "--s-dim", label: "Context Opacity", type: "range", min: 0.2, max: 0.7, step: 0.05, unit: "", value: 0.34 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Measures the target block offsetTop and offsetHeight to smoothly glide a single highlight aperture and accent rail across multi-line regions without duplicating markup or breaking code selection.",
    useWhen: [
      "Artifact Code views highlighting which section changed after an AI edit",
      "Interactive technical docs and code walkthroughs stepping through multi-line blocks"
    ],
    avoidWhen: [
      "Single-line menu or command-list cursor focus (use command-selection instead)",
      "Generic horizontal tab switching (use sliding-tabs instead)"
    ],
    scenarios: [
      "Clicking a section pill in Artifact Preview Code view to locate the pricing logic",
      "Guiding a reader through security sandbox attributes without hiding the surrounding file",
      "Interrupting mid-glide to focus another section smoothly"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 240, 120, 420);
      const dim = clamp(parseFloat(p["--s-dim"]) || 0.34, 0.2, 0.7);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="cs-demo" id="cs-demo">
  <div class="cs-ed" data-ed>
    <div class="cs-ap" data-ap></div>
    <div class="cs-blk is-focused" data-blk="hero"><div>1  &lt;header class="hero"&gt;</div><div>2    &lt;h1&gt;Lumen Note&lt;/h1&gt;</div></div>
    <div class="cs-blk" data-blk="pricing"><div>3  const annual = Math.round(120 * 0.8 * 12);</div><div>4  priceEl.textContent = "¥96/mo";</div></div>
    <div class="cs-blk" data-blk="sandbox"><div>5  &lt;iframe sandbox="allow-scripts"</div><div>6    referrerpolicy="no-referrer" /&gt;</div></div>
  </div>
  <div class="cs-actions">
    <button type="button" data-focus="hero">Hero</button>
    <button type="button" data-focus="pricing">Pricing</button>
    <button type="button" data-focus="sandbox">Sandbox</button>
  </div>
</div>`;
      const css = `.cs-demo { --s-dur: ${dur}ms; --s-dim: ${dim}; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.cs-ed { position: relative; border-radius: 12px; border: 1px solid #e2e5ec; background: #fff; padding: 8px 0; font-family: ui-monospace, monospace; font-size: 11.5px; line-height: 1.55; }
.cs-ap { position: absolute; left: 6px; right: 6px; top: 0; border-radius: 8px; background: rgba(34, 87, 242, 0.09); border-left: 2.5px solid #2257f2; pointer-events: none; transition: transform var(--s-dur) var(--s-ease), height var(--s-dur) var(--s-ease); }
.cs-blk { position: relative; z-index: 1; padding: 4px 12px; opacity: var(--s-dim); transition: opacity var(--s-dur) var(--s-ease); }
.cs-blk.is-focused { opacity: 1; }
.cs-actions { display: flex; gap: 6px; }
.cs-actions button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .cs-ap, .cs-blk { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("cs-demo");
const ap = root.querySelector("[data-ap]");
function focus(id) {
  root.querySelectorAll("[data-blk]").forEach((b) => {
    const active = b.dataset.blk === id;
    b.classList.toggle("is-focused", active);
    if (active) {
      ap.style.transform = "translateY(" + b.offsetTop + "px)";
      ap.style.height = b.offsetHeight + "px";
    }
  });
}
root.querySelectorAll("[data-focus]").forEach((b) => b.addEventListener("click", () => focus(b.dataset.focus)));
focus("pricing");`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-cs-shell";
      const blocksHtml = CS_SECTIONS.map((sec) => {
        const linesHtml = sec.lines.map(([num, code]) =>
          `<div class="st-cs-line"><span class="st-cs-ln">${num}</span><span class="st-cs-code">${code.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</span></div>`
        ).join("");
        return `<div class="st-cs-block" data-blk="${sec.id}">${linesHtml}</div>`;
      }).join("");

      const btnsHtml = CS_SECTIONS.map((sec) =>
        `<button type="button" class="st-wc-btn" data-focus="${sec.id}">${sec.label}</button>`
      ).join("");

      shell.innerHTML = `
        <div class="st-cs-editor" data-ed>
          <div class="st-cs-aperture" data-ap aria-hidden="true"></div>
          ${blocksHtml}
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">${btnsHtml}</div>
          <span class="st-wc-meta" data-range>L3–L4</span>
        </div>
      `;
      container.appendChild(shell);

      const ap = shell.querySelector("[data-ap]");
      const rangeEl = shell.querySelector("[data-range]");
      const order = CS_SECTIONS.map((s) => s.id);
      let current = "pricing";

      function focusSection(id, silent) {
        current = id;
        const sec = CS_SECTIONS.find((s) => s.id === id) || CS_SECTIONS[0];
        shell.querySelectorAll("[data-blk]").forEach((b) => {
          const active = b.dataset.blk === id;
          b.classList.toggle("is-focused", active);
          if (active) {
            ap.style.transform = `translateY(${b.offsetTop}px)`;
            ap.style.height = `${b.offsetHeight}px`;
          }
        });
        shell.querySelectorAll("[data-focus]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.focus === id);
        });
        const firstLn = sec.lines[0][0];
        const lastLn = sec.lines[sec.lines.length - 1][0];
        rangeEl.textContent = `L${firstLn}–L${lastLn}`;
        if (!silent) ctx.emit(`Code Focus Spotlight · ${sec.label} (L${firstLn}–L${lastLn})`);
      }

      shell.querySelectorAll("[data-focus]").forEach((btn) => {
        btn.addEventListener("click", () => focusSection(btn.dataset.focus, false));
      });

      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => focusSection(current, true)) : null;
      if (ro) ro.observe(shell);

      requestAnimationFrame(() => focusSection("pricing", true));
      ctx.onCleanup(() => { if (ro) ro.disconnect(); });

      return {
        target: shell,
        trigger() {
          focusSection(order[(order.indexOf(current) + 1) % order.length], false);
        },
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 24. Content Replacement Continuity (Surfaces)
   * ========================================================================== */
  const CR_VERSIONS = [
    {
      label: "v1 · Original",
      text: "The release refactors the sync core and lowers edit conflict rates across desktop and mobile sessions."
    },
    {
      label: "v2 · Concise",
      text: "Refactored sync core lowers multi-device conflicts."
    },
    {
      label: "v3 · Detailed",
      text: "Version 2.4 rebuilds the conflict-free sync engine, cuts multi-user merge stalls, and preserves offline edits automatically until reconnection."
    }
  ];

  reg.register({
    id: "content-replacement-continuity",
    title: "Content Replacement Continuity",
    category: "Surfaces",
    tagline: "Height-bridged in-place replacement with subtle exit fade, smooth height morph, and settling accent highlight when AI updates or regenerates text.",
    specLabel: "260ms · height bridge",
    hint: "Cycle v1, v2, and v3 rapidly to see surrounding context stay steady while the target block bridges height and settles with a brief highlight.",
    triggers: "Replace / Cycle Versions",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Height Bridge", type: "range", min: 140, max: 460, step: 20, unit: "ms", value: 260 },
      { key: "--s-highlight", label: "Settle Highlight", type: "range", min: 260, max: 1100, step: 60, unit: "ms", value: 640 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Measures before-and-after block height explicitly around text swap so following paragraphs glide smoothly instead of snapping, then applies a soft settling highlight so readers immediately see what changed.",
    useWhen: [
      "Replacing a highlighted sentence via an AI Floating Toolbar",
      "Regenerating an AI answer or pushing an updated summary in place without resetting scroll"
    ],
    avoidWhen: [
      "Navigating to an unrelated page or route",
      "First-time progressive token streaming (use streaming-content-reveal instead)"
    ],
    scenarios: [
      "Replacing a 2-line sentence with a shorter 1-line edit while keeping the paragraph below smooth",
      "Cycling regenerated versions rapidly without height locking or clipped text",
      "Disabling height morph and highlight animation cleanly under Reduced Motion"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 260, 140, 460);
      const hi = clamp(parseFloat(p["--s-highlight"]) || 640, 260, 1100);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="cr-demo" id="cr-demo">
  <div class="cr-doc">
    <p class="cr-ctx">Release Note · v2.4</p>
    <div class="cr-bridge" data-bridge><div class="cr-target" data-target>Refactored sync core lowers multi-device conflicts.</div></div>
    <p class="cr-ctx">Offline drafts merge automatically once reconnected.</p>
  </div>
  <div class="cr-actions"><button type="button" data-next>Replace Content (Next Version)</button></div>
</div>`;
      const css = `.cr-demo { --s-dur: ${dur}ms; --s-highlight: ${hi}ms; --s-ease: ${ease}; max-width: 440px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.cr-doc { border: 1px solid #e2e5ec; border-radius: 12px; padding: 12px 14px; background: #fff; display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; line-height: 1.55; }
.cr-ctx { margin: 0; color: #6c7382; font-size: 12px; }
.cr-bridge { overflow: hidden; transition: height var(--s-dur) var(--s-ease); }
.cr-target { padding: 8px 10px; border-radius: 8px; background: #f6f8fb; border: 1px solid #e5e8f0; transition: opacity 130ms ease; }
.cr-target.is-leaving { opacity: 0; }
.cr-target.is-settled { animation: cr-hi var(--s-highlight) var(--s-ease) both; }
@keyframes cr-hi { 0% { background: rgba(34, 87, 242, 0.12); border-color: rgba(34, 87, 242, 0.35); } 100% { background: #f6f8fb; border-color: #e5e8f0; } }
.cr-actions button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .cr-bridge, .cr-target { transition-duration: 0.01ms !important; transition-delay: 0ms !important; animation: none !important; } }`;
      const js = `const root = document.getElementById("cr-demo");
const bridge = root.querySelector("[data-bridge]");
const target = root.querySelector("[data-target]");
const texts = [
  "Refactored sync core lowers multi-device conflicts.",
  "Version 2.4 rebuilds the conflict-free sync engine, cuts multi-user merge stalls, and preserves offline edits automatically until reconnection.",
  "The release refactors the sync core and lowers edit conflict rates across sessions."
];
let idx = 0, timer = null;
root.querySelector("[data-next]").addEventListener("click", () => {
  if (timer) clearTimeout(timer);
  idx = (idx + 1) % texts.length;
  const fromH = bridge.getBoundingClientRect().height;
  bridge.style.height = fromH + "px";
  target.classList.remove("is-settled");
  target.classList.add("is-leaving");
  timer = setTimeout(() => {
    target.textContent = texts[idx];
    const toH = target.offsetHeight;
    bridge.style.height = toH + "px";
    target.classList.remove("is-leaving");
    target.classList.add("is-settled");
    timer = setTimeout(() => { bridge.style.height = "auto"; }, ${dur} + 20);
  }, 90);
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-cr-shell";
      shell.innerHTML = `
        <div class="st-cr-doc">
          <p class="st-cr-context">v2.4 Sync Release Summary</p>
          <div class="st-cr-bridge" data-bridge>
            <div class="st-cr-target" data-target>${CR_VERSIONS[0].text}</div>
          </div>
          <p class="st-cr-context">Offline drafts merge automatically on reconnect.</p>
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">
            <button type="button" class="st-wc-btn is-primary" data-act="cycle">Replace Version</button>
          </div>
          <span class="st-wc-meta" data-ver>${CR_VERSIONS[0].label}</span>
        </div>
      `;
      container.appendChild(shell);

      const bridge = shell.querySelector("[data-bridge]");
      const target = shell.querySelector("[data-target]");
      const verEl = shell.querySelector("[data-ver]");
      let idx = 0;
      let t1 = null;
      let t2 = null;

      function clearTimers() {
        if (t1) { window.clearTimeout(t1); t1 = null; }
        if (t2) { window.clearTimeout(t2); t2 = null; }
      }

      function swapTo(nextIdx) {
        clearTimers();
        idx = nextIdx % CR_VERSIONS.length;
        const item = CR_VERSIONS[idx];

        if (ctx.isReducedMotion()) {
          bridge.style.height = "auto";
          target.classList.remove("is-leaving", "is-settled");
          target.textContent = item.text;
          verEl.textContent = item.label;
          ctx.emit(`Content Replacement Continuity · ${item.label} (instant)`);
          return;
        }

        const speed = ctx.speedMultiplier ? (ctx.speedMultiplier() || 1) : getSpeedMultiplier(shell);
        const dur = Math.round(clamp(readCssNumber(shell, "--s-dur", 260), 140, 460) * speed);
        const leaveMs = Math.max(45, Math.round(dur * 0.34));

        const fromH = bridge.getBoundingClientRect().height;
        bridge.style.height = `${fromH}px`;
        target.classList.remove("is-settled");
        target.classList.add("is-leaving");

        t1 = window.setTimeout(() => {
          t1 = null;
          target.textContent = item.text;
          verEl.textContent = item.label;
          const toH = target.offsetHeight;
          bridge.style.height = `${toH}px`;
          target.classList.remove("is-leaving");
          void target.offsetWidth;
          target.classList.add("is-settled");
          t2 = window.setTimeout(() => {
            t2 = null;
            bridge.style.height = "auto";
          }, dur + 30);
        }, leaveMs);

        ctx.emit(`Content Replacement Continuity · ${item.label}`);
      }

      shell.querySelector('[data-act="cycle"]').addEventListener("click", () => swapTo(idx + 1));
      ctx.onCleanup(clearTimers);

      return {
        target: shell,
        trigger: () => swapTo(idx + 1),
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });
})();
