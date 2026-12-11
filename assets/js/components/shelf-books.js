/* Motion Lab Component — Design Shelf 3D Deck (Fixed Narrow-Screen Clipping & Arrow Overlap) */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  const BOOKS = [
    { ed: "EDITION 01", title: "Grid Systems", sub: "Swiss Layout Archive", prog: 42, bg: "linear-gradient(155deg,#2563eb,#1e3a8a)", accent: "#93c5fd" },
    { ed: "EDITION 02", title: "Kinetic Craft", sub: "Interactive Motion", prog: 76, bg: "linear-gradient(155deg,#ea580c,#9a3412)", accent: "#fed7aa" },
    { ed: "EDITION 03", title: "Spatial Type", sub: "Variable Systems", prog: 90, bg: "linear-gradient(155deg,#334155,#0f172a)", accent: "#6ee7b7" }
  ];

  reg.register({
    id: "shelf-books",
    title: "Design Shelf 3D Deck",
    category: "Media",
    sourceFile: "assets/js/components/shelf-books.js",
    tagline: "Tactile Swiss graphic book cover-flow with perspective depth stacking, responsive non-clipping spread, reading progress bar, and bookmark toggle.",
    triggers: "Click ‹ / › or Covers · Left/Right Arrow keys · Toggle Bookmark",
    tokens: "--c-dur: 360ms; --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "duration", label: "Deck Transition", type: "range", min: 140, max: 720, step: 20, unit: "ms", value: 360 },
      { key: "spread", label: "Cover Spread (Desktop)", type: "range", min: 56, max: 96, step: 2, unit: "px", value: 82 },
      { key: "tilt", label: "Side Tilt Angle", type: "range", min: 0, max: 14, step: 1, unit: "deg", value: 7 },
      { key: "easing", label: "Deck Easing", type: "easing", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" }
    ],
    designNotes: {
      problem: "Media carousels on narrow cards often clip side thumbnails at rounded edges or overlay arrow buttons directly over cover typography.",
      states: [
        "Edition 01 / 02 / 03 Focused — active cover scales to `1.0` at center (`z-index: 6`) while adjacent covers recede (`scale 0.84`, `rotate ±7°`, `opacity 0.86`).",
        "Saved / Unsaved Bookmark — per-edition toggleable bookmark pill with spring feedback."
      ],
      motionPrinciple: "Each cover computes relative index offset (`rel = i - active`) and interpolates `translateX`, `scale`, and `rotate` in a single GPU-composited `transform`, while `ResizeObserver` caps horizontal spread automatically on narrow screens (`390px`) so covers never clip the card edge.",
      useWhen: [
        "Editorial reading lists, album/issue selectors, design archives, and 3–5 item visual pickers."
      ],
      avoidWhen: [
        "Large catalogs (>10 items) where a searchable grid or scrollable shelf is faster to scan."
      ],
      decisions: [
        "Moved `‹` / `›` navigation controls out of the floating mid-cover overlay into the bottom progress bar header so cover typography (`Grid Systems`, `Kinetic Craft`, `Spatial Type`) is 100% unobstructed at every viewport.",
        "Dynamically clamps horizontal cover spread against `.uiw-shelf-deck` width (`Math.min(spread, (deckWidth - bookWidth) * 0.44)`) to eliminate left/right edge clipping on 390px screens."
      ],
      accessibility: [
        "Each cover is a native `<button>` with `aria-pressed` and descriptive label.",
        "Deck supports `ArrowLeft` / `ArrowRight` keyboard cycling when focused.",
        "Previous/Next steppers carry explicit `aria-label` ('Previous edition' / 'Next edition') and Bookmark uses `aria-pressed`."
      ]
    },
    getExportCode(p) {
      const dur = `${p.duration}ms`;
      const ease = p.easing;
      const spread = Number(p.spread);
      const tilt = Number(p.tilt);

      const html = `<div class="shelf-card" id="shelf-deck-demo">
  <div class="shelf-head">
    <div>
      <div class="shelf-title">Design Shelf</div>
      <div class="shelf-sub">3 editions · Click covers or use ‹ / ›</div>
    </div>
    <button type="button" class="shelf-save" data-save aria-pressed="false">☆ Save</button>
  </div>
  <div class="shelf-deck" data-deck tabindex="0" aria-label="Book cover deck — use left and right arrows">
    ${BOOKS.map((b, i) => `<button type="button" class="shelf-book" data-bk="${i}" style="background:${b.bg};color:#fff" aria-pressed="${i === 1}">
      <div class="shelf-ed">${b.ed}</div>
      <div><div class="shelf-btitle">${b.title}</div><div class="shelf-accent" style="background:${b.accent}"></div></div>
      <div class="shelf-bsub">${b.sub}</div>
    </button>`).join("\n    ")}
  </div>
  <div class="shelf-bar">
    <div class="shelf-bar-top">
      <div style="display:flex;align-items:center;gap:8px;min-width:0">
        <strong data-bt style="font-size:13px">Kinetic Craft</strong>
        <span data-bp style="font-family:ui-monospace,monospace;font-size:11.5px;color:#6e6e78">76%</span>
      </div>
      <div class="shelf-nav">
        <button type="button" class="shelf-step" data-prev aria-label="Previous edition">‹</button>
        <button type="button" class="shelf-step" data-next aria-label="Next edition">›</button>
      </div>
    </div>
    <div class="shelf-track"><div class="shelf-fill" data-fill style="width:76%"></div></div>
  </div>
</div>`;

      const css = `.shelf-card {
  --sh-dur: ${dur};
  --sh-ease: ${ease};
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
  gap: 12px;
}
.shelf-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.shelf-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.shelf-sub { font-size: 12px; color: #6e6e78; margin-top: 2px; }
.shelf-save { height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(15, 23, 42, 0.14); background: #f5f5f7; color: #111114; font-size: 12px; font-weight: 600; cursor: pointer; }
.shelf-save[aria-pressed="true"] { background: #111114; color: #ffffff; border-color: #111114; }
.shelf-deck { position: relative; height: 192px; display: flex; align-items: center; justify-content: center; outline: none; }
.shelf-deck:focus-visible { outline: 2px solid #2257f2; outline-offset: 4px; border-radius: 16px; }
.shelf-book { position: absolute; width: 126px; height: 170px; border-radius: 10px 14px 14px 10px; border: 0; padding: 14px 12px; text-align: left; cursor: pointer; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 14px 28px -10px rgba(15, 23, 42, 0.28), inset 3px 0 0 rgba(255, 255, 255, 0.24); transition: transform var(--sh-dur) var(--sh-ease), opacity 280ms ease; }
.shelf-ed { font-family: ui-monospace, monospace; font-size: 9px; letter-spacing: 0.1em; opacity: 0.72; }
.shelf-btitle { font-size: 16px; font-weight: 700; line-height: 1.15; letter-spacing: -0.025em; }
.shelf-accent { width: 24px; height: 3px; border-radius: 99px; margin-top: 8px; }
.shelf-bsub { font-size: 10.5px; opacity: 0.8; }
.shelf-bar { padding: 10px 12px; border-radius: 13px; background: #f5f5f7; display: flex; flex-direction: column; gap: 8px; }
.shelf-bar-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.shelf-nav { display: inline-flex; gap: 6px; }
.shelf-step { width: 28px; height: 28px; border-radius: 8px; border: 1px solid rgba(15, 23, 42, 0.16); background: #fff; color: #111114; font-size: 15px; cursor: pointer; display: grid; place-items: center; }
.shelf-track { height: 6px; border-radius: 99px; background: #e5e7eb; overflow: hidden; }
.shelf-fill { height: 100%; border-radius: 99px; background: #111114; transition: width 320ms cubic-bezier(0.22, 1, 0.36, 1); }
@media (max-width: 480px) { .shelf-book { width: 110px; height: 152px; padding: 12px 10px; } .shelf-deck { height: 174px; } }`;

      const js = `(function () {
  const root = document.getElementById("shelf-deck-demo");
  if (!root) return;
  const books = ${JSON.stringify(BOOKS.map((b) => ({ title: b.title, prog: b.prog })))};
  const deck = root.querySelector("[data-deck]");
  const els = Array.from(root.querySelectorAll("[data-bk]"));
  const bt = root.querySelector("[data-bt]");
  const bp = root.querySelector("[data-bp]");
  const fill = root.querySelector("[data-fill]");
  const saveBtn = root.querySelector("[data-save]");
  let active = 1;
  const saved = new Set();
  function sync() {
    const deckW = deck.clientWidth || 320;
    const bookW = els[0] ? els[0].offsetWidth : 126;
    const maxSafe = Math.max(44, Math.floor((deckW - bookW) * 0.44));
    const spread = Math.min(${spread}, maxSafe);
    els.forEach((el, i) => {
      let rel = i - active;
      if (rel > 1) rel -= books.length;
      if (rel < -1) rel += books.length;
      el.style.transform = "translateX(" + (rel * spread) + "px) scale(" + (1 - Math.abs(rel) * 0.16) + ") rotate(" + (-rel * ${tilt}) + "deg)";
      el.style.zIndex = String(6 - Math.abs(rel));
      el.style.opacity = rel === 0 ? "1" : "0.86";
      el.setAttribute("aria-pressed", String(rel === 0));
    });
    bt.textContent = books[active].title;
    bp.textContent = books[active].prog + "%";
    fill.style.width = books[active].prog + "%";
    const isSaved = saved.has(active);
    saveBtn.textContent = isSaved ? "★ Saved" : "☆ Save";
    saveBtn.setAttribute("aria-pressed", String(isSaved));
  }
  root.querySelector("[data-prev]").addEventListener("click", () => { active = (active + books.length - 1) % books.length; sync(); });
  root.querySelector("[data-next]").addEventListener("click", () => { active = (active + 1) % books.length; sync(); });
  els.forEach((el, i) => el.addEventListener("click", () => { active = i; sync(); }));
  saveBtn.addEventListener("click", () => { if (saved.has(active)) saved.delete(active); else saved.add(active); sync(); });
  deck.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); active = (active + books.length - 1) % books.length; sync(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); active = (active + 1) % books.length; sync(); }
  });
  window.addEventListener("resize", sync);
  sync();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="uiw uiw-shelf" data-root>
          <div class="uiw-head">
            <div>
              <div class="uiw-h-title">Design Shelf</div>
              <div class="uiw-h-sub">3 editions · Click covers or ‹ / ›</div>
            </div>
            <button type="button" class="ml-mini-btn" data-save aria-pressed="false">☆ Save</button>
          </div>
          <div class="uiw-shelf-deck" data-deck tabindex="0" aria-label="Book cover deck — use Left and Right arrow keys">
            ${BOOKS.map((b, i) => `
              <button type="button" class="uiw-book" data-bk="${i}" style="background:${b.bg};color:#fff" aria-pressed="${i === 1}" aria-label="${b.ed}: ${b.title}">
                <div class="uiw-mono" style="font-size:9px;letter-spacing:.1em;opacity:.72">${b.ed}</div>
                <div>
                  <div style="font-size:15.5px;font-weight:700;line-height:1.14;letter-spacing:-.025em">${b.title}</div>
                  <div style="width:24px;height:3px;border-radius:99px;background:${b.accent};margin-top:8px"></div>
                </div>
                <div style="font-size:10.5px;opacity:.8">${b.sub}</div>
              </button>
            `).join("")}
          </div>
          <div class="uiw-shelf-bar">
            <div class="uiw-shelf-bar-top">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <strong data-bt style="font-size:13px">Kinetic Craft</strong>
                <span class="uiw-mono" data-bp style="font-size:11.5px;color:var(--uiw-ink-muted)">76%</span>
              </div>
              <div class="uiw-shelf-nav">
                <button type="button" class="uiw-shelf-step" data-prev aria-label="Previous edition">‹</button>
                <button type="button" class="uiw-shelf-step" data-next aria-label="Next edition">›</button>
              </div>
            </div>
            <div class="uiw-prog-track"><div class="uiw-prog-fill" data-fill style="width:76%"></div></div>
          </div>
        </div>
      `;

      const root = container.querySelector("[data-root]");
      const deck = container.querySelector("[data-deck]");
      const els = Array.from(container.querySelectorAll("[data-bk]"));
      const bt = container.querySelector("[data-bt]");
      const bp = container.querySelector("[data-bp]");
      const fill = container.querySelector("[data-fill]");
      const saveBtn = container.querySelector("[data-save]");

      let active = 1;
      const saved = new Set();

      function applyStyleParams() {
        root.style.setProperty("--c-dur", `${ctx.params.duration}ms`);
        root.style.setProperty("--c-ease", ctx.params.easing);
      }

      function stateSummary() {
        return `${BOOKS[active].title} (${BOOKS[active].prog}%${saved.has(active) ? " · Saved" : ""})`;
      }

      function sync() {
        const deckW = deck.clientWidth || 300;
        const bookW = els[0] ? els[0].offsetWidth : 120;
        // Guarantee tilted side covers stay completely inside the shelf deck at all viewports (incl. 390px)
        const maxSafe = Math.max(44, Math.floor((deckW - bookW) * 0.44));
        const spread = Math.min(Number(ctx.params.spread || 82), maxSafe);
        const tilt = ctx.isReducedMotion() ? 0 : Number(ctx.params.tilt || 7);

        els.forEach((el, i) => {
          let rel = i - active;
          if (rel > 1) rel -= BOOKS.length;
          if (rel < -1) rel += BOOKS.length;
          el.style.transform = `translateX(${rel * spread}px) scale(${(1 - Math.abs(rel) * 0.16).toFixed(2)}) rotate(${(-rel * tilt).toFixed(1)}deg)`;
          el.style.zIndex = String(6 - Math.abs(rel));
          el.style.opacity = rel === 0 ? "1" : "0.86";
          el.setAttribute("aria-pressed", String(rel === 0));
        });
        bt.textContent = BOOKS[active].title;
        bp.textContent = `${BOOKS[active].prog}%`;
        fill.style.width = `${BOOKS[active].prog}%`;
        const isSaved = saved.has(active);
        saveBtn.textContent = isSaved ? "★ Saved" : "☆ Save";
        saveBtn.setAttribute("aria-pressed", String(isSaved));
        ctx.emitState(stateSummary());
      }

      container.querySelector("[data-prev]").addEventListener("click", () => {
        active = (active + BOOKS.length - 1) % BOOKS.length;
        sync();
      });
      container.querySelector("[data-next]").addEventListener("click", () => {
        active = (active + 1) % BOOKS.length;
        sync();
      });
      els.forEach((el, i) => el.addEventListener("click", () => { active = i; sync(); }));
      saveBtn.addEventListener("click", () => {
        if (saved.has(active)) saved.delete(active);
        else saved.add(active);
        sync();
      });
      deck.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          active = (active + BOOKS.length - 1) % BOOKS.length;
          sync();
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          active = (active + 1) % BOOKS.length;
          sync();
        }
      });

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => sync());
        ro.observe(deck);
        ctx.onCleanup(() => ro.disconnect());
      }

      applyStyleParams();
      requestAnimationFrame(() => sync());

      return {
        getStateSummary: stateSummary,
        setParam() {
          applyStyleParams();
          sync();
        },
        reset() {
          active = 1;
          saved.clear();
          applyStyleParams();
          sync();
        }
      };
    }
  });
})();
