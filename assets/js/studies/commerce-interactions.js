/* Motion Lab Studies — Phase 06B Commerce Interactions (28. Product Media Swap, 29. Cart Spatial Handoff, 30. Variant Availability) */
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

  function getPhase06MediaBase() {
    return window.location.pathname.indexOf("/docs/v3/") !== -1
      ? "../../../assets/media/phase06"
      : "./assets/media/phase06";
  }

  function makeFallbackSvg(label, bgHex, accentHex, textHex) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 400"><rect width="320" height="400" fill="${bgHex}"/><ellipse cx="160" cy="316" rx="74" ry="16" fill="rgba(0,0,0,0.09)"/><path d="M104 166 C104 126 216 126 216 166 L204 202 L116 202 Z" fill="${accentHex}"/><rect x="152" y="200" width="16" height="96" rx="8" fill="${accentHex}"/><ellipse cx="160" cy="304" rx="54" ry="12" fill="${accentHex}"/><text x="20" y="376" font-family="monospace" font-size="16" fill="${textHex}">${label}</text></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function makeExportLampSvg(label, bgTop, bgBot, shade, shadeHighlight, stem, ink) {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='400' viewBox='0 0 320 400'><defs><linearGradient id='bg' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='${bgTop}'/><stop offset='100%' stop-color='${bgBot}'/></linearGradient><radialGradient id='glow' cx='50%' cy='52%' r='34%'><stop offset='0%' stop-color='#fff6df' stop-opacity='0.75'/><stop offset='100%' stop-color='#fff6df' stop-opacity='0'/></radialGradient></defs><rect width='320' height='400' fill='url(#bg)'/><ellipse cx='160' cy='214' rx='106' ry='64' fill='url(#glow)'/><ellipse cx='160' cy='316' rx='76' ry='15' fill='rgba(20,22,26,0.12)'/><ellipse cx='160' cy='305' rx='56' ry='12' fill='${stem}'/><rect x='152' y='196' width='16' height='108' rx='8' fill='${stem}'/><path d='M92 178 C92 114 228 114 228 178 L216 202 L104 202 Z' fill='${shade}'/><path d='M114 148 C132 128 178 124 202 142' fill='none' stroke='${shadeHighlight}' stroke-width='5' stroke-linecap='round' opacity='0.55'/><ellipse cx='160' cy='202' rx='56' ry='8' fill='#fff2d4' opacity='0.65'/><text x='22' y='374' font-family='ui-monospace,monospace' font-size='14' letter-spacing='1' fill='${ink}'>SOLIS · ${label.toUpperCase()}</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  function makeExportCarafeSvg() {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='400' viewBox='0 0 320 400'><defs><linearGradient id='cbg' x1='0' y1='0' x2='0' y2='1'><stop offset='0%' stop-color='#f4f1ea'/><stop offset='100%' stop-color='#e7e1d6'/></linearGradient><linearGradient id='clay' x1='0.18' y1='0' x2='0.88' y2='1'><stop offset='0%' stop-color='#d6b59d'/><stop offset='55%' stop-color='#c2987c'/><stop offset='100%' stop-color='#9f7459'/></linearGradient></defs><rect width='320' height='400' fill='url(#cbg)'/><ellipse cx='160' cy='320' rx='66' ry='14' fill='rgba(20,22,26,0.12)'/><path d='M126 112 L194 112 L182 154 C208 182 216 232 208 286 C204 306 184 316 160 316 C136 316 116 306 112 286 C104 232 112 182 138 154 Z' fill='url(#clay)'/><ellipse cx='160' cy='112' rx='34' ry='8' fill='#b08568'/><ellipse cx='160' cy='112' rx='26' ry='5' fill='#6d4d39'/><path d='M134 184 C126 218 126 254 134 282' fill='none' stroke='#f7e9dc' stroke-width='5' stroke-linecap='round' opacity='0.48'/><text x='22' y='374' font-family='ui-monospace,monospace' font-size='14' letter-spacing='1' fill='#4a3d33'>KOVA · CLAY</text></svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  /* ==========================================================================
   * 28. Product Media Swap (Micro Interaction)
   * ========================================================================== */
  const PM_VARIANTS = [
    {
      id: "chalk",
      name: "Chalk",
      sku: "SR-LM-CHK",
      price: "¥1,280",
      swatch: "#e7e4dc",
      file: "prod-lamp-chalk.png",
      fallbackBg: "#efeee8",
      fallbackTone: "#d8d4ca",
      fallbackText: "#3a3d45"
    },
    {
      id: "sage",
      name: "Sage",
      sku: "SR-LM-SAG",
      price: "¥1,280",
      swatch: "#8e9d87",
      file: "prod-lamp-sage.png",
      fallbackBg: "#e9ece6",
      fallbackTone: "#7f8f79",
      fallbackText: "#2f392c"
    },
    {
      id: "obsidian",
      name: "Obsidian",
      sku: "SR-LM-OBS",
      price: "¥1,360",
      swatch: "#262a31",
      file: "prod-lamp-obsidian.png",
      fallbackBg: "#e4e5e9",
      fallbackTone: "#2b2f37",
      fallbackText: "#23262d"
    }
  ];

  reg.register({
    id: "product-media-swap",
    title: "Product Media Swap",
    category: "Micro Interaction",
    tagline: "Fixed 4:5 async decode-gated dual-layer optical colorway swap with monotonic swapSeq race guard and zero white flash.",
    specLabel: "240ms · decode-gated",
    hint: "Click swatches rapidly or raise Decode Delay to watch swapSeq cancel stale decodes with zero white flash and exact caption parity.",
    triggers: "Swatch Click / Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Crossfade Duration", type: "range", min: 140, max: 420, step: 20, unit: "ms", value: 240 },
      { key: "--s-delay", label: "Decode Delay", type: "range", min: 0, max: 480, step: 20, unit: "ms", value: 140 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Distinct from directional view slides and height-bridged text replacements because the 4:5 frame stays locked in place while a newly decoded image layers optically over the previous bitmap. A monotonic swapSeq token discards any out-of-order decode before it can paint.",
    useWhen: [
      "Product cards switching studio photography across colorways or materials inside a fixed aspect-ratio frame",
      "High-resolution galleries where slow image decoding could otherwise flash white or finish out of order"
    ],
    avoidWhen: [
      "Navigating between distinct pages or sibling views (use page-transition instead)",
      "Replacing variable-height prose or summary blocks (use content-replacement-continuity instead)"
    ],
    scenarios: [
      "Switching from Chalk to Sage to Obsidian rapidly while keeping the last decoded bitmap visible until ready",
      "Increasing Decode Delay to 320ms and clicking 3 swatches rapidly so stale decodes drop cleanly via swapSeq",
      "Honoring Reduced Motion by retaining decode-gating and race protection while snapping immediately on decode"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 240, 140, 420);
      const delay = clamp(parseFloat(p["--s-delay"]) || 140, 0, 480);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const chalkUri = makeExportLampSvg("Chalk", "#f5f4ef", "#e7e4da", "#dcd7cb", "#ffffff", "#c4beb0", "#3a3d45");
      const sageUri = makeExportLampSvg("Sage", "#eff3ec", "#dde5d8", "#889a81", "#d4e0ce", "#6d7e67", "#2f392c");
      const obsidianUri = makeExportLampSvg("Obsidian", "#eceef2", "#dadde5", "#262b34", "#6e7688", "#1d2129", "#23262d");
      const html = `<div class="pm-demo" id="pm-demo">
  <div class="pm-frame" data-frame>
    <img class="pm-img" data-base src="${chalkUri}" alt="SOLIS Lamp Chalk" />
  </div>
  <div class="pm-meta">
    <strong data-caption>SOLIS Lamp · Chalk</strong>
    <div class="pm-swatches">
      <button type="button" data-src="${chalkUri}" data-label="Chalk">Chalk</button>
      <button type="button" data-src="${sageUri}" data-label="Sage">Sage</button>
      <button type="button" data-src="${obsidianUri}" data-label="Obsidian">Obsidian</button>
    </div>
  </div>
</div>`;
      const css = `.pm-demo { --s-dur: ${dur}ms; --s-ease: ${ease}; max-width: 340px; font-family: system-ui, sans-serif; display: grid; grid-template-columns: 120px 1fr; gap: 14px; align-items: center; }
.pm-frame { position: relative; aspect-ratio: 4 / 5; border-radius: 10px; overflow: hidden; background: #efeee8; border: 1px solid #e2e5ec; }
.pm-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pm-img.is-incoming { opacity: 0; transform: scale(1.018); transition: opacity var(--s-dur) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.pm-img.is-incoming.is-visible { opacity: 1; transform: scale(1); }
.pm-swatches { display: flex; gap: 6px; margin-top: 8px; }
.pm-swatches button { padding: 4px 8px; border-radius: 8px; border: 1px solid #d5dae3; background: #fff; font-size: 11.5px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .pm-img.is-incoming { transition-duration: 0.01ms; transform: none; } }`;
      const js = `const root = document.getElementById("pm-demo");
const frame = root.querySelector("[data-frame]");
const base = root.querySelector("[data-base]");
const caption = root.querySelector("[data-caption]");
let swapSeq = 0;
function swapTo(src, label) {
  const seq = ++swapSeq;
  caption.textContent = "SOLIS Lamp · " + label;
  const loader = new Image();
  loader.src = src;
  const ready = typeof loader.decode === "function" ? loader.decode().catch(() => {}) : Promise.resolve();
  Promise.all([ready, new Promise((r) => setTimeout(r, ${delay}))]).then(() => {
    if (seq !== swapSeq) return; // stale decode dropped
    frame.querySelectorAll(".is-incoming").forEach((n) => n.remove());
    const incoming = document.createElement("img");
    incoming.className = "pm-img is-incoming";
    incoming.src = src;
    incoming.alt = "SOLIS Lamp " + label;
    frame.appendChild(incoming);
    requestAnimationFrame(() => incoming.classList.add("is-visible"));
    setTimeout(() => {
      if (seq !== swapSeq) { incoming.remove(); return; }
      base.src = src;
      base.alt = incoming.alt;
      incoming.remove();
    }, ${dur} + 24);
  });
}
root.querySelectorAll("[data-src]").forEach((b) => b.addEventListener("click", () => swapTo(b.dataset.src, b.dataset.label)));`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const mediaBase = getPhase06MediaBase();
      const shell = document.createElement("div");
      shell.className = "st-pm-shell";
      const first = PM_VARIANTS[0];
      const firstUrl = `${mediaBase}/${first.file}`;
      const swatchesHtml = PM_VARIANTS.map((v, i) => `
        <button type="button" class="st-pm-swatch ${i === 0 ? "is-active" : ""}" data-color="${v.id}" aria-label="${v.name}" aria-pressed="${i === 0 ? "true" : "false"}">
          <span class="st-pm-swatch-dot" style="background:${v.swatch}"></span>
        </button>
      `).join("");

      shell.innerHTML = `
        <div class="st-pm-card">
          <div class="st-pm-frame" data-frame>
            <img class="st-pm-img" data-base src="${firstUrl}" alt="SOLIS Lamp ${first.name}" />
            <span class="st-pm-decode-badge" data-badge>Decoded #0</span>
            <span class="st-pm-decode-bar" aria-hidden="true"></span>
          </div>
          <div class="st-pm-info">
            <div class="st-pm-title-row">
              <span class="st-pm-title">SOLIS Lamp</span>
              <span class="st-pm-price" data-price>${first.price}</span>
            </div>
            <div class="st-pm-sub" data-sub>${first.name} · ${first.sku}</div>
            <div class="st-pm-swatches">${swatchesHtml}</div>
            <div class="st-pm-telemetry" data-telemetry>seq #0 · 0 stale dropped</div>
          </div>
        </div>
        <div class="st-pm-bar">
          <button type="button" class="st-pm-btn" data-act="next">Next Colorway</button>
          <span class="st-pm-meta" data-meta>4:5 locked · 0 white flash</span>
        </div>
      `;
      container.appendChild(shell);

      const frame = shell.querySelector("[data-frame]");
      const baseImg = shell.querySelector("[data-base]");
      const badgeEl = shell.querySelector("[data-badge]");
      const priceEl = shell.querySelector("[data-price]");
      const subEl = shell.querySelector("[data-sub]");
      const telEl = shell.querySelector("[data-telemetry]");
      const metaEl = shell.querySelector("[data-meta]");

      baseImg.addEventListener("error", () => {
        if (!baseImg.dataset.fbApplied) {
          baseImg.dataset.fbApplied = "1";
          baseImg.src = makeFallbackSvg(first.name, first.fallbackBg, first.fallbackTone, first.fallbackText);
        }
      });

      let currentIdx = 0;
      let swapSeq = 0;
      let inFlightCount = 0;
      let staleDropped = 0;
      let commitTimer = null;
      let rafId = null;

      function resolveSrc(variant) {
        return new Promise((resolve) => {
          const url = `${mediaBase}/${variant.file}`;
          const loader = new Image();
          let settled = false;
          const finish = (finalSrc) => {
            if (settled) return;
            settled = true;
            resolve(finalSrc);
          };
          loader.onload = () => {
            if (typeof loader.decode === "function") {
              loader.decode().then(() => finish(url)).catch(() => finish(url));
            } else {
              finish(url);
            }
          };
          loader.onerror = () => {
            finish(makeFallbackSvg(variant.name, variant.fallbackBg, variant.fallbackTone, variant.fallbackText));
          };
          loader.src = url;
        });
      }

      function selectVariant(idx) {
        currentIdx = idx % PM_VARIANTS.length;
        const variant = PM_VARIANTS[currentIdx];

        if (inFlightCount > 0) {
          staleDropped += inFlightCount;
          inFlightCount = 0;
        }

        const seq = ++swapSeq;
        inFlightCount += 1;

        if (commitTimer) { ctx.clearTimeout(commitTimer); commitTimer = null; }
        if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
        frame.querySelectorAll(".is-incoming").forEach((node) => node.remove());

        // Synchronize caption, SKU, price, and swatch immediately
        priceEl.textContent = variant.price;
        subEl.textContent = `${variant.name} · ${variant.sku}`;
        shell.querySelectorAll("[data-color]").forEach((btn) => {
          const active = btn.dataset.color === variant.id;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        const factor = getDurationFactor(shell);
        const rm = isReducedMotion(shell, ctx);
        const delayMs = Math.round(clamp(readCssNumber(shell, "--s-delay", 140), 0, 480) * factor);
        const durMs = Math.round(clamp(readCssNumber(shell, "--s-dur", 240), 140, 420) * factor);

        frame.classList.remove("is-decoding");
        if (delayMs > 0) {
          void frame.offsetWidth;
          frame.classList.add("is-decoding");
        }
        badgeEl.textContent = `Decoding #${seq}…`;
        telEl.textContent = `seq #${seq} · ${staleDropped} stale dropped`;
        metaEl.textContent = `decode ${Math.round(readCssNumber(shell, "--s-delay", 140))}ms · 0 flash`;

        const delayPromise = delayMs > 0
          ? new Promise((r) => ctx.setTimeout(r, delayMs))
          : Promise.resolve();

        Promise.all([resolveSrc(variant), delayPromise]).then(([finalSrc]) => {
          if (seq !== swapSeq) return; // Stale decode discarded before paint
          inFlightCount = 0;
          frame.classList.remove("is-decoding");
          badgeEl.textContent = `Decoded #${seq}`;
          telEl.textContent = `seq #${seq} · ${staleDropped} stale dropped`;

          if (rm) {
            baseImg.src = finalSrc;
            baseImg.alt = `SOLIS Lamp ${variant.name}`;
            ctx.emit(`Product Media Swap · ${variant.name} decoded #${seq} (instant, ${staleDropped} stale dropped)`);
            return;
          }

          const incoming = document.createElement("img");
          incoming.className = "st-pm-img is-incoming";
          incoming.src = finalSrc;
          incoming.alt = `SOLIS Lamp ${variant.name}`;
          frame.insertBefore(incoming, badgeEl);

          rafId = requestAnimationFrame(() => {
            rafId = requestAnimationFrame(() => {
              rafId = null;
              if (seq !== swapSeq) { incoming.remove(); return; }
              incoming.classList.add("is-visible");
            });
          });

          commitTimer = ctx.setTimeout(() => {
            commitTimer = null;
            if (seq !== swapSeq) { incoming.remove(); return; }
            baseImg.src = finalSrc;
            baseImg.alt = `SOLIS Lamp ${variant.name}`;
            incoming.remove();
          }, durMs + 28);

          ctx.emit(`Product Media Swap · ${variant.name} (#${seq}, ${staleDropped} stale dropped)`);
        });
      }

      shell.querySelectorAll("[data-color]").forEach((btn, idx) => {
        btn.addEventListener("click", () => selectVariant(idx));
      });
      shell.querySelector('[data-act="next"]').addEventListener("click", () => selectVariant(currentIdx + 1));

      ctx.onCleanup(() => {
        swapSeq += 1;
        if (commitTimer) ctx.clearTimeout(commitTimer);
        if (rafId) cancelAnimationFrame(rafId);
      });

      return {
        target: shell,
        trigger: () => selectVariant(currentIdx + 1),
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--s-delay") {
            metaEl.textContent = `decode ${Math.round(parseFloat(val) || 0)}ms · 0 flash`;
          }
        }
      };
    }
  });

  /* ==========================================================================
   * 29. Cart Spatial Handoff (Spatial Motion)
   * ========================================================================== */
  reg.register({
    id: "cart-spatial-handoff",
    title: "Cart Spatial Handoff",
    category: "Spatial Motion",
    tagline: "Measured source-to-bag quadratic Bezier GPU thumbnail arc flight with real async pending idempotency guard and failure rollback.",
    specLabel: "380ms · quadratic Bezier",
    hint: "Click Add to Bag rapidly to verify in-flight duplicate blocking, click again right after settle for intentional repeat add, or toggle Fail Next to test rollback.",
    triggers: "Add to Bag / Rapid Click / Fail Rollback",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Flight Duration", type: "range", min: 220, max: 600, step: 20, unit: "ms", value: 380 },
      { key: "--s-arc", label: "Arc Lift Height", type: "range", min: 20, max: 90, step: 5, unit: "px", value: 48 }
    ],
    notes: "Measures live source thumbnail and target bag bounding rectangles to launch a GPU-driven quadratic Bezier arc flight while a true async pending lock blocks accidental duplicate submits in flight and immediately unlocks upon settlement or network failure rollback.",
    useWhen: [
      "In-page storefront quick-add buttons where the shopper remains on the catalog grid instead of navigating away",
      "Cart actions that need visible spatial confirmation alongside real async duplicate-submit protection"
    ],
    avoidWhen: [
      "Buy-now buttons that navigate straight to a dedicated checkout page",
      "Bulk quantity stepper inputs already inside an open cart drawer"
    ],
    scenarios: [
      "Measuring product thumbnail to header bag coordinates and flying a mini thumbnail along a quadratic Bezier arc",
      "Pressing 3x Interrupt rapidly so clicks 2 and 3 are blocked while in-flight while an intentional click right after settle succeeds",
      "Arming Fail Next so the mid-flight error aborts cleanly, rolls back bag state, and restores retry readiness"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 380, 220, 600);
      const arc = clamp(parseFloat(p["--s-arc"]) || 48, 20, 90);
      const carafeUri = makeExportCarafeSvg();
      const html = `<div class="ch-demo" id="ch-demo">
  <div class="ch-top"><span>SORA OBJECTS</span><span class="ch-bag" data-bag>Bag <strong data-count>0</strong></span></div>
  <div class="ch-row">
    <img class="ch-thumb" data-thumb src="${carafeUri}" alt="KOVA Carafe" />
    <div>
      <div><strong>KOVA Carafe · Clay</strong></div>
      <button type="button" data-add>Add to Bag</button>
    </div>
  </div>
</div>`;
      const css = `.ch-demo { position: relative; max-width: 380px; padding: 12px; border: 1px solid #e2e5ec; border-radius: 12px; background: #fff; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
.ch-top { display: flex; justify-content: space-between; align-items: center; font-size: 12px; }
.ch-bag { padding: 3px 9px; border-radius: 999px; background: #f3f4f7; border: 1px solid #d5dae3; font-variant-numeric: tabular-nums; }
.ch-row { display: flex; gap: 12px; align-items: center; }
.ch-thumb { width: 52px; aspect-ratio: 4 / 5; object-fit: cover; border-radius: 8px; }
.ch-flyer { position: absolute; left: 0; top: 0; width: 32px; height: 40px; border-radius: 5px; object-fit: cover; pointer-events: none; z-index: 9; will-change: transform, opacity; }
.ch-demo button { margin-top: 6px; padding: 6px 12px; border-radius: 8px; border: 0; background: #14161a; color: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ch-flyer, .ch-bag { animation: none !important; transition-duration: 0.01ms !important; } }`;
      const js = `const root = document.getElementById("ch-demo");
const bag = root.querySelector("[data-bag]");
const countEl = root.querySelector("[data-count]");
const thumb = root.querySelector("[data-thumb]");
const btn = root.querySelector("[data-add]");
let count = 0, inFlight = false;
function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
btn.addEventListener("click", () => {
  if (inFlight) return; // real async pending idempotency guard
  inFlight = true;
  btn.textContent = "Adding...";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finish = () => { count += 1; countEl.textContent = String(count); btn.textContent = "✓ Added"; inFlight = false; };
  if (reduced) { setTimeout(finish, 180); return; }
  const rRoot = root.getBoundingClientRect(), rFrom = thumb.getBoundingClientRect(), rTo = bag.getBoundingClientRect();
  const p0x = rFrom.left - rRoot.left + rFrom.width / 2 - 16, p0y = rFrom.top - rRoot.top + rFrom.height / 2 - 20;
  const p2x = rTo.left - rRoot.left + rTo.width / 2 - 16, p2y = rTo.top - rRoot.top + rTo.height / 2 - 20;
  const p1x = (p0x + p2x) / 2, p1y = Math.min(p0y, p2y) - ${arc};
  const flyer = document.createElement("img");
  flyer.className = "ch-flyer"; flyer.src = thumb.src; root.appendChild(flyer);
  const start = performance.now();
  function frame(now) {
    const raw = Math.min(1, (now - start) / ${dur});
    const t = easeOut(raw), u = 1 - t;
    const x = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
    const y = u * u * p0y + 2 * u * t * p1y + t * t * p2y;
    const s = 1 - 0.58 * t;
    flyer.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + s.toFixed(3) + ")";
    flyer.style.opacity = raw > 0.82 ? String(Math.max(0, 1 - (raw - 0.82) / 0.18)) : "1";
    if (raw < 1) requestAnimationFrame(frame);
    else { flyer.remove(); finish(); }
  }
  requestAnimationFrame(frame);
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const mediaBase = getPhase06MediaBase();
      const thumbUrl = `${mediaBase}/prod-carafe-clay.png`;
      const fallbackUrl = makeFallbackSvg("KOVA", "#efeee8", "#c8a993", "#3a3d45");

      const shell = document.createElement("div");
      shell.className = "st-ch-shell";
      shell.innerHTML = `
        <div class="st-ch-stage" data-stage>
          <div class="st-ch-header">
            <span class="st-ch-brand">SORA OBJECTS</span>
            <span class="st-ch-bag" data-bag aria-live="polite">
              <span>Bag</span>
              <span data-count>1</span>
            </span>
          </div>
          <div class="st-ch-body">
            <div class="st-ch-thumb" data-thumb>
              <img data-thumb-img src="${thumbUrl}" alt="KOVA Carafe Clay" />
            </div>
            <div class="st-ch-details">
              <div class="st-ch-row">
                <span class="st-ch-name">KOVA Carafe · Clay</span>
                <span class="st-ch-price">¥680</span>
              </div>
              <div class="st-ch-guard" data-guard>Ready · async idempotency armed</div>
              <div class="st-ch-cta-row">
                <button type="button" class="st-ch-add" data-act="add" data-state="idle">Add to Bag</button>
                <button type="button" class="st-ch-fail-btn" data-act="arm-fail" aria-pressed="false">Fail Next</button>
              </div>
            </div>
          </div>
        </div>
        <div class="st-ch-bar">
          <span class="st-ch-meta" data-meta>in-flight lock · repeat allowed on settle</span>
          <span class="st-ch-meta" data-dups>blocked: 0</span>
        </div>
      `;
      container.appendChild(shell);

      const stage = shell.querySelector("[data-stage]");
      const bagEl = shell.querySelector("[data-bag]");
      const countEl = shell.querySelector("[data-count]");
      const thumbEl = shell.querySelector("[data-thumb]");
      const thumbImg = shell.querySelector("[data-thumb-img]");
      const guardEl = shell.querySelector("[data-guard]");
      const addBtn = shell.querySelector('[data-act="add"]');
      const failBtn = shell.querySelector('[data-act="arm-fail"]');
      const dupsEl = shell.querySelector("[data-dups]");

      let activeThumbSrc = thumbUrl;
      thumbImg.addEventListener("error", () => {
        if (!thumbImg.dataset.fbApplied) {
          thumbImg.dataset.fbApplied = "1";
          activeThumbSrc = fallbackUrl;
          thumbImg.src = fallbackUrl;
        }
      });

      let count = 1;
      let inFlight = false;
      let failNext = false;
      let blockedDupes = 0;
      let activeRaf = null;
      let activeFlyer = null;
      let settleLabelTimer = null;
      let asyncTimer = null;

      function clearActiveFlight() {
        if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
        if (activeFlyer) { activeFlyer.remove(); activeFlyer = null; }
        if (asyncTimer) { ctx.clearTimeout(asyncTimer); asyncTimer = null; }
      }

      function easeSmoothOut(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      function setFailArmed(next) {
        failNext = Boolean(next);
        failBtn.setAttribute("aria-pressed", String(failNext));
        failBtn.textContent = failNext ? "Fail Armed" : "Fail Next";
      }

      function completeSuccess() {
        count += 1;
        countEl.textContent = String(count);
        inFlight = false;
        addBtn.dataset.state = "settled";
        addBtn.textContent = "✓ Added (+1)";
        guardEl.classList.remove("is-locked", "is-error");
        guardEl.textContent = "Settled · unlocked for repeat add";
        bagEl.classList.remove("is-rollback", "is-pulse");
        void bagEl.offsetWidth;
        if (!isReducedMotion(shell, ctx)) bagEl.classList.add("is-pulse");

        if (settleLabelTimer) ctx.clearTimeout(settleLabelTimer);
        settleLabelTimer = ctx.setTimeout(() => {
          if (!inFlight) {
            addBtn.dataset.state = "idle";
            addBtn.textContent = "Add to Bag";
          }
        }, Math.round(900 * getDurationFactor(shell)));

        ctx.emit(`Cart Spatial Handoff · settled (bag=${count}, unlocked immediately for repeat add)`);
      }

      function completeRollback() {
        clearActiveFlight();
        inFlight = false;
        setFailArmed(false);
        addBtn.dataset.state = "error";
        addBtn.textContent = "Retry Add";
        guardEl.classList.remove("is-locked");
        guardEl.classList.add("is-error");
        guardEl.textContent = "Network error · rolled back (retry ready)";
        bagEl.classList.remove("is-pulse");
        bagEl.classList.add("is-rollback");
        if (settleLabelTimer) ctx.clearTimeout(settleLabelTimer);
        settleLabelTimer = ctx.setTimeout(() => {
          bagEl.classList.remove("is-rollback");
          if (!inFlight) {
            addBtn.dataset.state = "idle";
            addBtn.textContent = "Add to Bag";
          }
        }, Math.round(1300 * getDurationFactor(shell)));

        ctx.emit(`Cart Spatial Handoff · simulated failure rolled back cleanly (bag stays ${count})`);
      }

      function submitAdd() {
        if (inFlight) {
          blockedDupes += 1;
          dupsEl.textContent = `blocked: ${blockedDupes}`;
          guardEl.classList.add("is-locked");
          guardEl.textContent = `Blocked duplicate #${blockedDupes} while in-flight`;
          ctx.emit(`Cart Spatial Handoff · blocked duplicate click #${blockedDupes} while request in-flight`);
          return;
        }

        inFlight = true;
        if (settleLabelTimer) { ctx.clearTimeout(settleLabelTimer); settleLabelTimer = null; }
        addBtn.dataset.state = "pending";
        addBtn.textContent = "Adding…";
        guardEl.classList.remove("is-error");
        guardEl.classList.add("is-locked");
        guardEl.textContent = failNext ? "In-flight (will fail & roll back)…" : "In-flight · duplicate guard active";

        const factor = getDurationFactor(shell);
        const rm = isReducedMotion(shell, ctx);
        const durMs = Math.round(clamp(readCssNumber(shell, "--s-dur", 380), 220, 600) * factor);
        const arcLift = clamp(readCssNumber(shell, "--s-arc", 48), 20, 90);
        const willFail = failNext;

        if (rm) {
          asyncTimer = ctx.setTimeout(() => {
            asyncTimer = null;
            if (willFail) completeRollback();
            else completeSuccess();
          }, Math.max(160, Math.round(durMs * 0.6)));
          ctx.emit(`Cart Spatial Handoff · pending add (reduced motion, ${willFail ? "rollback" : "commit"})`);
          return;
        }

        const rStage = stage.getBoundingClientRect();
        const rFrom = thumbEl.getBoundingClientRect();
        const rTo = bagEl.getBoundingClientRect();

        const p0x = rFrom.left - rStage.left + rFrom.width / 2 - 16;
        const p0y = rFrom.top - rStage.top + rFrom.height / 2 - 20;
        const p2x = rTo.left - rStage.left + rTo.width / 2 - 16;
        const p2y = rTo.top - rStage.top + rTo.height / 2 - 20;
        const p1x = (p0x + p2x) * 0.5;
        const p1y = Math.min(p0y, p2y) - arcLift;

        const flyer = document.createElement("div");
        flyer.className = "st-ch-flyer";
        flyer.innerHTML = `<img src="${activeThumbSrc}" alt="" />`;
        stage.appendChild(flyer);
        activeFlyer = flyer;

        const startTs = performance.now();
        function step(now) {
          const raw = Math.min(1, (now - startTs) / durMs);
          const t = easeSmoothOut(raw);
          const u = 1 - t;
          const x = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
          const y = u * u * p0y + 2 * u * t * p1y + t * t * p2y;
          const sc = 1 - 0.56 * t;
          flyer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(3)})`;
          flyer.style.opacity = raw > 0.8 ? String(Math.max(0, 1 - (raw - 0.8) / 0.2)) : "1";

          if (willFail && raw >= 0.56) {
            completeRollback();
            return;
          }

          if (raw < 1) {
            activeRaf = requestAnimationFrame(step);
          } else {
            activeRaf = null;
            flyer.remove();
            activeFlyer = null;
            completeSuccess();
          }
        }
        activeRaf = requestAnimationFrame(step);
        ctx.emit(`Cart Spatial Handoff · launched Bezier arc (${durMs}ms, lift ${arcLift}px)`);
      }

      addBtn.addEventListener("click", submitAdd);
      failBtn.addEventListener("click", () => {
        setFailArmed(!failNext);
        ctx.emit(`Cart Spatial Handoff · simulated failure ${failNext ? "armed" : "disarmed"}`);
      });

      ctx.onCleanup(() => {
        clearActiveFlight();
        if (settleLabelTimer) ctx.clearTimeout(settleLabelTimer);
      });

      return {
        target: shell,
        trigger: submitAdd,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 30. Variant Availability (Micro Interaction)
   * ========================================================================== */
  const VA_COLORS = [
    {
      id: "chalk",
      name: "Chalk",
      swatch: "#e7e4dc",
      file: "prod-lamp-chalk.png",
      fallbackBg: "#efeee8",
      fallbackTone: "#d8d4ca",
      fallbackText: "#3a3d45",
      stock: { desk: 6, floor: 3, mini: 0 }
    },
    {
      id: "sage",
      name: "Sage",
      swatch: "#8e9d87",
      file: "prod-lamp-sage.png",
      fallbackBg: "#e9ece6",
      fallbackTone: "#7f8f79",
      fallbackText: "#2f392c",
      stock: { desk: 4, floor: 0, mini: 5 }
    },
    {
      id: "obsidian",
      name: "Obsidian",
      swatch: "#262a31",
      file: "prod-lamp-obsidian.png",
      fallbackBg: "#e4e5e9",
      fallbackTone: "#2b2f37",
      fallbackText: "#23262d",
      stock: { desk: 0, floor: 2, mini: 0 }
    }
  ];

  const VA_SPECS = [
    { id: "desk", label: "Desk", price: "¥1,280" },
    { id: "floor", label: "Floor", price: "¥1,680" },
    { id: "mini", label: "Mini", price: "¥980" }
  ];

  reg.register({
    id: "variant-availability",
    title: "Variant Availability",
    category: "Micro Interaction",
    tagline: "Synchronized 2D Color by Spec SKU matrix with animated diagonal strike-draw, preserved full-color photography, tactile scale detent, and one-click recovery.",
    specLabel: "240ms · strike-draw + detent",
    hint: "Switch colors to watch diagonal strikes draw across out-of-stock specs, click a crossed-out pill for pure press-resistance detent with zero shake, then use one-click recovery.",
    triggers: "Color / Spec / Recovery Click",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Matrix Transition", type: "range", min: 140, max: 360, step: 20, unit: "ms", value: 240 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Explicitly avoids horizontal validation shake so unavailable SKUs feel calm and informative rather than punitive. Keeps unavailable pills in place with an animated diagonal strike-draw, preserves full-color product photography without dimming or desaturation, responds to blocked taps with a subtle 0.96 scale detent, and provides one-click recovery to an in-stock combination.",
    useWhen: [
      "Multi-dimensional Color by Size or Color by Edition SKU pickers with partial stockouts",
      "Storefront cards where product material photography must stay true-color even while inspecting unavailable options"
    ],
    avoidWhen: [
      "Single-field form validation errors that need inline field error messaging (use validation-shake instead)",
      "Single-SKU items with no configurable variant matrix"
    ],
    scenarios: [
      "Switching from Chalk to Obsidian so Desk and Mini draw diagonal strikes while Floor stays ready",
      "Tapping a crossed-out spec pill to feel a calm scale 0.96 press-resistance detent with zero horizontal shake",
      "Using the one-click recovery pill to jump straight to an available specification while the product photo remains full color"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 240, 140, 360);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="va-demo" id="va-demo">
  <div class="va-specs">
    <button type="button" class="va-spec is-selected" data-spec="desk">Desk</button>
    <button type="button" class="va-spec" data-spec="floor">Floor</button>
    <button type="button" class="va-spec is-unavailable" data-spec="mini">Mini</button>
  </div>
  <div class="va-row">
    <button type="button" data-cta>Add Desk</button>
    <button type="button" data-recover hidden>Switch to available</button>
  </div>
</div>`;
      const css = `.va-demo { --s-dur: ${dur}ms; --s-ease: ${ease}; max-width: 340px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; }
.va-specs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
.va-spec { position: relative; height: 32px; border-radius: 8px; border: 1px solid #d5dae3; background: #fff; font-size: 12px; font-weight: 600; cursor: pointer; overflow: hidden; }
.va-spec.is-selected { background: #14161a; border-color: #14161a; color: #fff; }
.va-spec.is-unavailable { background: #f2f3f5; color: #7b818e; border-color: #e4e6ec; }
.va-spec::after { content: ""; position: absolute; top: 50%; left: 50%; width: 78%; height: 1.5px; background: #7b818e; transform-origin: center center; transform: translate(-50%, -50%) rotate(-24deg) scaleX(0); transition: transform var(--s-dur) var(--s-ease); }
.va-spec.is-unavailable::after { transform: translate(-50%, -50%) rotate(-24deg) scaleX(1); }
.va-spec.is-detent { animation: va-detent var(--s-dur) var(--s-ease) both; }
@keyframes va-detent { 0% { transform: scale(1); } 38% { transform: scale(0.96); } 100% { transform: scale(1); } }
.va-row { display: flex; gap: 6px; }
.va-row button { padding: 6px 10px; border-radius: 8px; border: 1px solid #d5dae3; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .va-spec::after, .va-spec.is-detent { animation: none; transition-duration: 0.01ms; } }`;
      const js = `const root = document.getElementById("va-demo");
const stock = { desk: 4, floor: 2, mini: 0 };
const cta = root.querySelector("[data-cta]");
const recover = root.querySelector("[data-recover]");
let spec = "desk";
function sync() {
  const avail = stock[spec] > 0;
  root.querySelectorAll("[data-spec]").forEach((b) => {
    b.classList.toggle("is-selected", b.dataset.spec === spec);
    b.classList.toggle("is-unavailable", stock[b.dataset.spec] <= 0);
  });
  cta.disabled = !avail;
  cta.textContent = avail ? "Add " + spec : "Sold Out";
  recover.hidden = avail;
}
root.querySelectorAll("[data-spec]").forEach((b) => b.addEventListener("click", () => {
  spec = b.dataset.spec;
  if (stock[spec] <= 0) {
    b.classList.remove("is-detent"); void b.offsetWidth; b.classList.add("is-detent");
  }
  sync();
}));
recover.addEventListener("click", () => { spec = "desk"; sync(); });
sync();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const mediaBase = getPhase06MediaBase();
      const shell = document.createElement("div");
      shell.className = "st-va-shell";

      const swatchesHtml = VA_COLORS.map((c, idx) => `
        <button type="button" class="st-va-swatch ${idx === 0 ? "is-active" : ""}" data-va-color="${c.id}" aria-label="${c.name}" aria-pressed="${idx === 0 ? "true" : "false"}">
          <span class="st-va-swatch-dot" style="background:${c.swatch}"></span>
        </button>
      `).join("");

      const specsHtml = VA_SPECS.map((s) => `
        <button type="button" class="st-va-spec" data-va-spec="${s.id}">${s.label}</button>
      `).join("");

      shell.innerHTML = `
        <div class="st-va-card">
          <div class="st-va-media">
            <img class="st-va-img" data-img src="${mediaBase}/${VA_COLORS[0].file}" alt="SOLIS Lamp Chalk" />
            <span class="st-va-stock-tag" data-stock-tag>In stock</span>
          </div>
          <div class="st-va-controls">
            <div class="st-va-row-head">
              <span class="st-va-title" data-title>Chalk · Desk</span>
              <div class="st-va-swatches">${swatchesHtml}</div>
            </div>
            <div class="st-va-specs">${specsHtml}</div>
            <div class="st-va-cta-row">
              <button type="button" class="st-va-cta" data-cta>Add · ¥1,280</button>
              <button type="button" class="st-va-recover" data-recover hidden>Switch to Floor</button>
            </div>
          </div>
        </div>
        <div class="st-va-bar">
          <span class="st-va-meta" data-meta>Full-color photo kept · 0 shake</span>
          <span class="st-va-meta" data-sku>SKU: CHK-DSK</span>
        </div>
      `;
      container.appendChild(shell);

      const imgEl = shell.querySelector("[data-img]");
      const stockTag = shell.querySelector("[data-stock-tag]");
      const titleEl = shell.querySelector("[data-title]");
      const ctaBtn = shell.querySelector("[data-cta]");
      const recoverBtn = shell.querySelector("[data-recover]");
      const metaEl = shell.querySelector("[data-meta]");
      const skuEl = shell.querySelector("[data-sku]");

      let colorId = "chalk";
      let specId = "desk";
      let replayStep = 0;

      function getColor() {
        return VA_COLORS.find((c) => c.id === colorId) || VA_COLORS[0];
      }

      function getSpec() {
        return VA_SPECS.find((s) => s.id === specId) || VA_SPECS[0];
      }

      function findAvailableSpec(colorObj) {
        return VA_SPECS.find((s) => colorObj.stock[s.id] > 0) || VA_SPECS[0];
      }

      function updatePhoto(colorObj) {
        const url = `${mediaBase}/${colorObj.file}`;
        imgEl.dataset.fbApplied = "";
        imgEl.src = url;
        imgEl.alt = `SOLIS Lamp ${colorObj.name}`;
      }

      imgEl.addEventListener("error", () => {
        const c = getColor();
        if (!imgEl.dataset.fbApplied) {
          imgEl.dataset.fbApplied = "1";
          imgEl.src = makeFallbackSvg(c.name, c.fallbackBg, c.fallbackTone, c.fallbackText);
        }
      });

      function triggerDetent(specBtn) {
        if (!specBtn || isReducedMotion(shell, ctx)) return;
        specBtn.classList.remove("is-detent");
        void specBtn.offsetWidth;
        specBtn.classList.add("is-detent");
      }

      function sync(reason, detentBtn) {
        const colorObj = getColor();
        const specObj = getSpec();
        const qty = colorObj.stock[specId] || 0;
        const available = qty > 0;
        const altSpec = findAvailableSpec(colorObj);

        titleEl.textContent = `${colorObj.name} · ${specObj.label}`;
        stockTag.textContent = available ? `${qty} left` : "Out of stock";
        stockTag.classList.toggle("is-oos", !available);
        skuEl.textContent = `SKU: ${colorObj.id.slice(0, 3).toUpperCase()}-${specId.slice(0, 3).toUpperCase()}`;

        shell.querySelectorAll("[data-va-color]").forEach((btn) => {
          const active = btn.dataset.vaColor === colorId;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        shell.querySelectorAll("[data-va-spec]").forEach((btn) => {
          const sid = btn.dataset.vaSpec;
          const isOos = (colorObj.stock[sid] || 0) <= 0;
          btn.classList.toggle("is-selected", sid === specId);
          btn.classList.toggle("is-unavailable", isOos);
          btn.setAttribute("aria-disabled", String(isOos));
        });

        if (detentBtn) triggerDetent(detentBtn);

        ctaBtn.disabled = !available;
        ctaBtn.textContent = available ? `Add · ${specObj.price}` : "Sold Out";

        if (!available && altSpec) {
          recoverBtn.hidden = false;
          recoverBtn.textContent = `Switch to ${altSpec.label}`;
          recoverBtn.dataset.altSpec = altSpec.id;
          metaEl.textContent = "Detent 0.96 · photo full-color";
        } else {
          recoverBtn.hidden = true;
          metaEl.textContent = "Full-color photo kept · 0 shake";
        }

        if (reason) ctx.emit(reason);
      }

      shell.querySelectorAll("[data-va-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          colorId = btn.dataset.vaColor;
          const c = getColor();
          updatePhoto(c);
          const avail = (c.stock[specId] || 0) > 0;
          sync(`Variant Availability · ${c.name} × ${getSpec().label} (${avail ? "in stock" : "strike-draw OOS, photo full-color"})`);
        });
      });

      shell.querySelectorAll("[data-va-spec]").forEach((btn) => {
        btn.addEventListener("click", () => {
          specId = btn.dataset.vaSpec;
          const c = getColor();
          const isOos = (c.stock[specId] || 0) <= 0;
          sync(
            isOos
              ? `Variant Availability · ${c.name} × ${getSpec().label} OOS (press-resistance detent 0.96, zero shake)`
              : `Variant Availability · ${c.name} × ${getSpec().label} available`,
            isOos ? btn : null
          );
        });
      });

      recoverBtn.addEventListener("click", () => {
        const nextSpec = recoverBtn.dataset.altSpec || "floor";
        specId = nextSpec;
        sync(`Variant Availability · one-click recovery → ${getColor().name} × ${getSpec().label}`);
      });

      ctaBtn.addEventListener("click", () => {
        if (ctaBtn.disabled) return;
        ctx.emit(`Variant Availability · selected in-stock SKU ${getColor().name} × ${getSpec().label}`);
      });

      sync();

      return {
        target: shell,
        trigger() {
          replayStep = (replayStep + 1) % 4;
          if (replayStep === 1) {
            colorId = "obsidian";
            specId = "desk";
            updatePhoto(getColor());
            sync("Variant Availability · Obsidian × Desk OOS (strike-draw, photo full-color)");
          } else if (replayStep === 2) {
            const btn = shell.querySelector('[data-va-spec="mini"]');
            specId = "mini";
            sync("Variant Availability · Mini tapped OOS (tactile detent 0.96, 0 shake)", btn);
          } else if (replayStep === 3) {
            specId = "floor";
            sync("Variant Availability · one-click recovery → Obsidian × Floor");
          } else {
            colorId = "sage";
            specId = "desk";
            updatePhoto(getColor());
            sync("Variant Availability · Sage × Desk (Floor strikes out)");
          }
        },
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });
})();
