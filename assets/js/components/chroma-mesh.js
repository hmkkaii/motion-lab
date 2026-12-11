/* Motion Lab Component — Chroma Palette Studio */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  const THEMES = [
    {
      name: "Solstice Mesh",
      short: "Solstice",
      dot: "#fb923c",
      token: "oklch(0.75 0.17 48) · #FB923C",
      bg: "radial-gradient(circle at 22% 28%,#fed7aa,transparent 56%),radial-gradient(circle at 82% 24%,#fda4af,transparent 54%),radial-gradient(circle at 52% 88%,#fde68a,transparent 60%),#fff7ed",
      css: "background: radial-gradient(circle at 22% 28%, #fed7aa, transparent 56%), radial-gradient(circle at 82% 24%, #fda4af, transparent 54%), #fff7ed;"
    },
    {
      name: "Cobalt Mesh",
      short: "Cobalt",
      dot: "#38bdf8",
      token: "oklch(0.66 0.20 256) · #38BDF8",
      bg: "radial-gradient(circle at 24% 26%,#60a5fa,transparent 56%),radial-gradient(circle at 82% 28%,#818cf8,transparent 54%),radial-gradient(circle at 50% 88%,#67e8f9,transparent 60%),#eff6ff",
      css: "background: radial-gradient(circle at 24% 26%, #60a5fa, transparent 56%), radial-gradient(circle at 82% 28%, #818cf8, transparent 54%), #eff6ff;"
    },
    {
      name: "Matcha Mesh",
      short: "Matcha",
      dot: "#34d399",
      token: "oklch(0.74 0.14 152) · #34D399",
      bg: "radial-gradient(circle at 24% 28%,#86efac,transparent 56%),radial-gradient(circle at 82% 26%,#99f6e4,transparent 54%),radial-gradient(circle at 52% 88%,#fef08a,transparent 58%),#f0fdf4",
      css: "background: radial-gradient(circle at 24% 28%, #86efac, transparent 56%), radial-gradient(circle at 82% 26%, #99f6e4, transparent 54%), #f0fdf4;"
    }
  ];

  reg.register({
    id: "chroma-mesh",
    title: "Chroma Palette Studio",
    category: "Creative",
    sourceFile: "assets/js/components/chroma-mesh.js",
    tagline: "Multi-layer radial mesh gradient studio with crossfading Solstice / Cobalt / Matcha themes, live OKLCH readout, and one-click CSS copy.",
    triggers: "Pick Swatch · Click Copy CSS",
    tokens: "--c-dur: 420ms; --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "duration", label: "Crossfade Duration", type: "range", min: 150, max: 900, step: 30, unit: "ms", value: 420 },
      { key: "scaleDrift", label: "Inactive Layer Scale", type: "range", min: 1.0, max: 1.12, step: 0.01, unit: "×", value: 1.04 },
      { key: "easing", label: "Crossfade Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" },
      { key: "defaultTheme", label: "Initial Mesh", type: "select", value: "0", options: [
        { value: "0", label: "Solstice Mesh" },
        { value: "1", label: "Cobalt Mesh" },
        { value: "2", label: "Matcha Mesh" }
      ] }
    ],
    designNotes: {
      problem: "CSS `background-image` gradients cannot smoothly interpolate between multi-stop radial meshes directly, causing abrupt visual jumps when switching color themes.",
      states: [
        "Solstice / Cobalt / Matcha Active — target layer fades to `opacity: 1; scale(1)` while outgoing layers dissolve to `opacity: 0; scale(1.04)`.",
        "CSS Copied — clipboard action copies the exact active radial gradient CSS and shows brief inline status feedback."
      ],
      motionPrinciple: "Stacking pre-rendered gradient layers and animating GPU-composited `opacity` + mild `scale` (`1.04 → 1.0`) achieves silky cross-dissolves at 60fps without repainting gradients every frame.",
      useWhen: [
        "Theme pickers, wallpaper/avatar studios, brand token showcases, and generative surface selectors.",
        "Design tools that pair visual previews with copyable OKLCH/CSS tokens."
      ],
      avoidWhen: [
        "Continuous freeform color pickers with unlimited hues (use `<canvas>` or CSS `@property` custom properties instead of N stacked layers)."
      ],
      decisions: [
        "Displays both perceptual `OKLCH` coordinates and fallback HEX so designers and engineers can copy either mental model.",
        "Adapted card shell to shared `--uiw-*` theme tokens so Light and Dark host surfaces remain cohesive while gradient previews keep full color fidelity."
      ],
      accessibility: [
        "Swatch buttons expose `aria-pressed` state and visible focus rings.",
        "Active token readout uses `aria-live='polite'` and monospace `tabular-nums`.",
        "`prefers-reduced-motion` collapses scale drift while retaining immediate swatch switching."
      ]
    },
    getExportCode(p) {
      const dur = `${p.duration}ms`;
      const ease = p.easing;
      const scale = p.scaleDrift;
      const initIdx = Number(p.defaultTheme);

      const html = `<div class="chroma-card" id="chroma-studio-demo">
  <div class="chroma-head">
    <div>
      <div class="chroma-title">Chroma Studio</div>
      <div class="chroma-sub">Multi-stop mesh · OKLCH tokens</div>
    </div>
    <button type="button" class="chroma-copy" data-copy>Copy CSS</button>
  </div>
  <div class="chroma-mesh">
    ${THEMES.map((t, i) => `<div class="chroma-layer" data-layer="${i}" style="background:${t.bg};opacity:${i === initIdx ? 1 : 0};transform:scale(${i === initIdx ? 1 : scale})"></div>`).join("\n    ")}
    <div class="chroma-badge" data-badge>${THEMES[initIdx].name}</div>
  </div>
  <div class="chroma-swatches" role="group" aria-label="Gradient presets">
    ${THEMES.map((t, i) => `<button type="button" class="chroma-swatch" data-sw="${i}" aria-pressed="${i === initIdx}"><span class="chroma-dot" style="background:${t.dot}"></span>${t.short}</button>`).join("\n    ")}
  </div>
  <div class="chroma-strip" aria-live="polite">
    <span data-tok>${THEMES[initIdx].token}</span>
    <span data-status>CSS</span>
  </div>
</div>`;

      const css = `.chroma-card {
  --ch-dur: ${dur};
  --ch-ease: ${ease};
  width: 100%;
  max-width: 388px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #ffffff;
  color: #111114;
  border: 1px solid rgba(15, 23, 42, 0.09);
  box-shadow: 0 18px 44px -14px rgba(15, 23, 42, 0.14);
  display: flex;
  flex-direction: column;
  gap: 13px;
}
.chroma-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.chroma-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.chroma-sub { font-size: 12px; color: #6e6e78; margin-top: 2px; }
.chroma-copy { height: 30px; padding: 0 11px; border-radius: 8px; border: 1px solid rgba(15, 23, 42, 0.14); background: #f6f5f1; color: #111114; font-size: 12px; font-weight: 600; cursor: pointer; }
.chroma-mesh { position: relative; height: 162px; border-radius: 16px; overflow: clip; box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.08); }
.chroma-layer { position: absolute; inset: -14px; transition: opacity var(--ch-dur) var(--ch-ease), transform calc(var(--ch-dur) + 80ms) var(--ch-ease); }
.chroma-badge { position: absolute; left: 12px; bottom: 10px; padding: 4px 10px; border-radius: 999px; background: rgba(255, 255, 255, 0.9); color: #111114; font-size: 11.5px; font-weight: 600; }
.chroma-swatches { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.chroma-swatch { display: flex; align-items: center; gap: 7px; padding: 8px 9px; border-radius: 12px; border: 1.5px solid transparent; background: #f5f5f7; color: #52525b; font-size: 12px; font-weight: 600; cursor: pointer; }
.chroma-swatch[aria-pressed="true"] { background: #ffffff; border-color: #111114; color: #111114; }
.chroma-dot { width: 15px; height: 15px; border-radius: 50%; flex-shrink: 0; }
.chroma-strip { display: flex; align-items: center; justify-content: space-between; padding: 9px 12px; border-radius: 11px; background: #f5f5f7; font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11.5px; color: #52525b; }`;

      const js = `(function () {
  const root = document.getElementById("chroma-studio-demo");
  if (!root) return;
  const themes = ${JSON.stringify(THEMES.map((t) => ({ name: t.name, token: t.token, css: t.css })))};
  const scaleOff = ${scale};
  let idx = ${initIdx};
  const layers = Array.from(root.querySelectorAll("[data-layer]"));
  const btns = Array.from(root.querySelectorAll("[data-sw]"));
  const badge = root.querySelector("[data-badge]");
  const tok = root.querySelector("[data-tok]");
  const status = root.querySelector("[data-status]");
  const copyBtn = root.querySelector("[data-copy]");
  function sync() {
    layers.forEach((l, i) => { l.style.opacity = i === idx ? "1" : "0"; l.style.transform = i === idx ? "scale(1)" : "scale(" + scaleOff + ")"; });
    btns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
    badge.textContent = themes[idx].name;
    tok.textContent = themes[idx].token;
  }
  btns.forEach((b, i) => b.addEventListener("click", () => { idx = i; sync(); }));
  copyBtn.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(themes[idx].css); } catch (_) {}
    status.textContent = "Copied!";
    setTimeout(() => { status.textContent = "CSS"; }, 1400);
  });
  sync();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw uiw-chroma" data-root>
          <div class="uiw-head">
            <div>
              <div class="uiw-h-title">Chroma Studio</div>
              <div class="uiw-h-sub">Multi-stop mesh · OKLCH tokens</div>
            </div>
            <button type="button" class="ml-mini-btn" data-copy-css>Copy CSS</button>
          </div>
          <div class="uiw-mesh-box">
            ${THEMES.map((t, i) => `<div class="uiw-mesh-layer" data-layer="${i}" style="background:${t.bg};opacity:${i === 0 ? 1 : 0};transform:scale(${i === 0 ? 1 : 1.04})"></div>`).join("")}
            <div class="uiw-mesh-badge" data-badge>Solstice Mesh</div>
          </div>
          <div class="uiw-swatch-row" role="group" aria-label="Gradient presets">
            ${THEMES.map((t, i) => `<button type="button" class="uiw-swatch-btn" data-sw="${i}" aria-pressed="${i === 0}"><span class="uiw-swatch-dot" style="background:${t.dot}"></span>${t.short}</button>`).join("")}
          </div>
          <div class="uiw-token-strip uiw-mono" aria-live="polite">
            <span data-tok>${THEMES[0].token}</span>
            <span>CSS</span>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const layers = Array.from(container.querySelectorAll("[data-layer]"));
      const swBtns = Array.from(container.querySelectorAll("[data-sw]"));
      const badge = container.querySelector("[data-badge]");
      const tok = container.querySelector("[data-tok]");
      let idx = Number(ctx.params.defaultTheme || 0);

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.duration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      function stateSummary() {
        return `${THEMES[idx].name} (${THEMES[idx].token})`;
      }

      function sync() {
        const scaleOff = ctx.isReducedMotion() ? 1 : Number(ctx.params.scaleDrift || 1.04);
        layers.forEach((l, i) => {
          l.style.opacity = i === idx ? "1" : "0";
          l.style.transform = i === idx ? "scale(1)" : `scale(${scaleOff})`;
        });
        swBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(i === idx)));
        badge.textContent = THEMES[idx].name;
        tok.textContent = THEMES[idx].token;
        ctx.emitState(stateSummary());
      }

      swBtns.forEach((b, i) => b.addEventListener("click", () => { idx = i; sync(); }));
      container.querySelector("[data-copy-css]").addEventListener("click", () => {
        if (window.MotionLabApp) {
          window.MotionLabApp.copyText(THEMES[idx].css, `Copied ${THEMES[idx].name} CSS`);
        }
      });

      applyStyleParams();
      sync();

      return {
        getStateSummary: stateSummary,
        setParam(key, val) {
          if (key === "defaultTheme") idx = Number(val);
          applyStyleParams();
          sync();
        },
        reset() {
          idx = Number(ctx.params.defaultTheme || 0);
          applyStyleParams();
          sync();
        }
      };
    }
  });
})();
