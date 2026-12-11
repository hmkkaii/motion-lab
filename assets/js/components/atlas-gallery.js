/* Motion Lab Component — Atlas Gallery (Modernist Editorial Gallery & Shared-Element FLIP Morph)
 * Concept A warm archival folio + Concept C compact mobile efficiency + Concept B zero-stretch FLIP/WAAPI continuity.
 * Zero external dependencies; 4 original Swiss modernist geometric SVG artworks.
 */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  const PLATES = [
    {
      id: "meridian-iv",
      title: "Meridian IV",
      subtitle: "Architectural Relief",
      year: "2026",
      slotClass: "uiw-atlas-card--hero",
      nativeRatio: 4 / 5,
      pigments: ["#D83820", "#141518", "#DBD4C7", "#F4F0E7"],
      note: "Vermilion quadrant and dark monoliths poised along a single calibrated horizon.",
      svg: `<svg viewBox="0 0 480 600" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Meridian IV — vermilion quadrant and black monolith geometric print">
        <rect x="0.75" y="0.75" width="478.5" height="598.5" fill="#F4F0E7" stroke="#141518" stroke-opacity="0.16" stroke-width="1.5"/>
        <g stroke="#141518" stroke-opacity="0.095" stroke-width="1">
          <line x1="80" y1="0" x2="80" y2="600"/><line x1="160" y1="0" x2="160" y2="600"/>
          <line x1="240" y1="0" x2="240" y2="600"/><line x1="320" y1="0" x2="320" y2="600"/>
          <line x1="400" y1="0" x2="400" y2="600"/>
          <line x1="0" y1="120" x2="480" y2="120"/><line x1="0" y1="240" x2="480" y2="240"/>
          <line x1="0" y1="360" x2="480" y2="360"/><line x1="0" y1="480" x2="480" y2="480"/>
        </g>
        <path d="M 80 112 L 400 112 A 320 320 0 0 1 80 432 Z" fill="#D83820"/>
        <rect x="80" y="360" width="160" height="184" fill="#141518"/>
        <rect x="256" y="360" width="44" height="184" fill="#141518"/>
        <rect x="316" y="424" width="84" height="120" fill="#DBD4C7"/>
        <circle cx="358" cy="198" r="34" fill="#F4F0E7"/>
        <circle cx="358" cy="198" r="10" fill="#141518"/>
        <line x1="42" y1="360" x2="438" y2="360" stroke="#141518" stroke-width="2"/>
        <g stroke="#141518" stroke-width="1.2">
          <line x1="42" y1="354" x2="42" y2="366"/><line x1="438" y1="354" x2="438" y2="366"/>
          <line x1="72" y1="62" x2="88" y2="62"/><line x1="80" y1="54" x2="80" y2="70"/>
          <line x1="392" y1="62" x2="408" y2="62"/><line x1="400" y1="54" x2="400" y2="70"/>
        </g>
      </svg>`
    },
    {
      id: "nocturne-grid",
      title: "Nocturne Grid",
      subtitle: "Chromatic Study",
      year: "2026",
      slotClass: "uiw-atlas-card--wide",
      nativeRatio: 14 / 9,
      pigments: ["#13161C", "#1D52B8", "#DF9E22", "#EAE6DC"],
      note: "Stepped cobalt blocks on matte obsidian paper, bridged by an ochre aperture.",
      svg: `<svg viewBox="0 0 560 360" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nocturne Grid — cobalt monoliths and ochre circle on obsidian paper">
        <rect x="0.75" y="0.75" width="558.5" height="358.5" fill="#13161C" stroke="#F4F2EC" stroke-opacity="0.14" stroke-width="1.5"/>
        <g stroke="#F4F2EC" stroke-opacity="0.09" stroke-width="1">
          <line x1="70" y1="0" x2="70" y2="360"/><line x1="140" y1="0" x2="140" y2="360"/>
          <line x1="210" y1="0" x2="210" y2="360"/><line x1="280" y1="0" x2="280" y2="360"/>
          <line x1="350" y1="0" x2="350" y2="360"/><line x1="420" y1="0" x2="420" y2="360"/>
          <line x1="490" y1="0" x2="490" y2="360"/>
          <line x1="0" y1="90" x2="560" y2="90"/><line x1="0" y1="180" x2="560" y2="180"/>
          <line x1="0" y1="270" x2="560" y2="270"/>
        </g>
        <rect x="70" y="50" width="140" height="260" fill="#1D52B8"/>
        <rect x="226" y="108" width="124" height="202" fill="#2A67D4"/>
        <rect x="366" y="180" width="124" height="130" fill="#EAE6DC"/>
        <rect x="366" y="180" width="124" height="16" fill="#13161C"/>
        <circle cx="350" cy="126" r="56" fill="#DF9E22"/>
        <circle cx="350" cy="126" r="21" fill="#13161C"/>
        <g stroke="#F4F2EC" stroke-opacity="0.46" stroke-width="1.1">
          <line x1="70" y1="310" x2="490" y2="50"/>
          <line x1="342" y1="126" x2="358" y2="126"/><line x1="350" y1="118" x2="350" y2="134"/>
        </g>
        <circle cx="70" cy="310" r="3" fill="#F4F2EC"/>
        <circle cx="490" cy="50" r="3" fill="#F4F2EC"/>
      </svg>`
    },
    {
      id: "cantilever-09",
      title: "Cantilever 09",
      subtitle: "Modular Ratio",
      year: "2026",
      slotClass: "uiw-atlas-card--sq",
      nativeRatio: 1,
      pigments: ["#CC8A14", "#141619", "#B8C1BF", "#ECEEEB"],
      note: "An ochre span held in equilibrium across opposing graphite and stone arcs.",
      svg: `<svg viewBox="0 0 480 480" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Cantilever 09 — ochre beam over opposing dark and pale semicircles">
        <rect x="0.75" y="0.75" width="478.5" height="478.5" fill="#ECEEEB" stroke="#141619" stroke-opacity="0.18" stroke-width="1.5"/>
        <g stroke="#141619" stroke-opacity="0.10" stroke-width="1">
          <line x1="60" y1="0" x2="60" y2="480"/><line x1="180" y1="0" x2="180" y2="480"/>
          <line x1="300" y1="0" x2="300" y2="480"/><line x1="420" y1="0" x2="420" y2="480"/>
          <line x1="0" y1="120" x2="480" y2="120"/><line x1="0" y1="240" x2="480" y2="240"/>
          <line x1="0" y1="360" x2="480" y2="360"/>
        </g>
        <path d="M 60 340 A 90 90 0 0 1 240 340 Z" fill="#141619"/>
        <path d="M 240 206 A 90 90 0 0 0 420 206 Z" fill="#B8C1BF"/>
        <rect x="60" y="182" width="360" height="58" fill="#CC8A14"/>
        <rect x="180" y="102" width="44" height="80" fill="#141619"/>
        <circle cx="384" cy="142" r="24" fill="none" stroke="#141619" stroke-width="2.5"/>
        <circle cx="384" cy="142" r="3" fill="#141619"/>
        <line x1="60" y1="364" x2="420" y2="364" stroke="#141619" stroke-width="1.5"/>
        <g stroke="#141619" stroke-width="1.2">
          <line x1="60" y1="356" x2="60" y2="372"/><line x1="120" y1="359" x2="120" y2="369"/>
          <line x1="180" y1="356" x2="180" y2="372"/><line x1="240" y1="359" x2="240" y2="369"/>
          <line x1="300" y1="356" x2="300" y2="372"/><line x1="360" y1="359" x2="360" y2="369"/>
          <line x1="420" y1="356" x2="420" y2="372"/>
        </g>
      </svg>`
    },
    {
      id: "harmonic-modulo",
      title: "Harmonic Modulo",
      subtitle: "Optical Rhythm",
      year: "2026",
      slotClass: "uiw-atlas-card--sq",
      nativeRatio: 1,
      pigments: ["#141518", "#D83820", "#D1CBC0", "#F6F4EE"],
      note: "Weighted concentric rings intersected by ruled lines and a vermilion plumb.",
      svg: `<svg viewBox="0 0 480 480" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Harmonic Modulo — concentric graphite arcs with vermilion vertical axis">
        <rect x="0.75" y="0.75" width="478.5" height="478.5" fill="#F6F4EE" stroke="#141518" stroke-opacity="0.16" stroke-width="1.5"/>
        <rect x="46" y="46" width="388" height="388" fill="none" stroke="#141518" stroke-width="1.2"/>
        <g fill="none" stroke="#141518">
          <circle cx="240" cy="240" r="154" stroke-width="1.2"/>
          <circle cx="240" cy="240" r="130" stroke-width="2.0"/>
          <circle cx="240" cy="240" r="106" stroke-width="3.2"/>
          <circle cx="240" cy="240" r="82" stroke-width="4.8"/>
          <circle cx="240" cy="240" r="56" stroke-width="7.0"/>
          <circle cx="240" cy="240" r="28" fill="#141518"/>
        </g>
        <rect x="240" y="46" width="194" height="194" fill="#F6F4EE" fill-opacity="0.90"/>
        <g stroke="#141518" stroke-width="1.2">
          <line x1="240" y1="74" x2="434" y2="74"/><line x1="240" y1="98" x2="434" y2="98"/>
          <line x1="240" y1="122" x2="434" y2="122"/><line x1="240" y1="146" x2="434" y2="146"/>
          <line x1="240" y1="170" x2="434" y2="170"/><line x1="240" y1="194" x2="434" y2="194"/>
          <line x1="240" y1="218" x2="434" y2="218"/>
          <line x1="58" y1="240" x2="68" y2="240"/><line x1="412" y1="240" x2="422" y2="240"/>
        </g>
        <line x1="240" y1="46" x2="240" y2="434" stroke="#D83820" stroke-width="2.2"/>
        <circle cx="240" cy="240" r="7.5" fill="#D83820"/>
      </svg>`
    }
  ];

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function supportsWaapi(el) {
    return Boolean(el && typeof el.animate === "function");
  }

  reg.register({
    id: "atlas-gallery",
    title: "Atlas Gallery",
    category: "Cards",
    sourceFile: "assets/js/components/atlas-gallery.js",
    tagline: "Modernist editorial art gallery with aspect-locked FLIP/WAAPI shared-element morphing, pure-translate title continuity, and interruptible return.",
    triggers: "Click any artwork · ArrowLeft / ArrowRight in detail · Escape or Close to return",
    tokens: "--ml-r-16; --ml-dur-quick: 150ms; --ml-dur-slow: 420ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "expandDuration", label: "Expand Duration", type: "range", min: 200, max: 700, step: 20, unit: "ms", value: 420 },
      { key: "collapseDuration", label: "Collapse Duration", type: "range", min: 160, max: 600, step: 20, unit: "ms", value: 360 },
      { key: "contentDuration", label: "Content Fade", type: "range", min: 80, max: 360, step: 20, unit: "ms", value: 180 },
      { key: "stagger", label: "Content Stagger", type: "range", min: 0, max: 90, step: 5, unit: "ms", value: 40 },
      { key: "easing", label: "Transition Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designDependencies: {
      primitives: [
        "Detail workbench shell reuses Button, Badge, Card Surface, Slider, and Select tokens from Design System V1",
        "Native <button> cards and navigation controls with focus-visible rings and inert background locking"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-color-focus",
        "--ml-r-4",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-space-2",
        "--ml-space-3",
        "--ml-dur-quick",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Archival Folio Paper: --atlas-paper / --atlas-veil / --atlas-grain (warm matte cotton in Light, pure neutral charcoal in Dark)",
        "Museum Mat & Framing: --atlas-mat / --atlas-frame-border / --atlas-frame-shadow / --atlas-print-shadow",
        "Editorial Ink Hierarchy: --atlas-ink / --atlas-ink-body / --atlas-ink-muted (>= 5.7:1 Light, >= 6.0:1 Dark)",
        "Original Geometric Pigments: Swiss Vermilion (#D83820), Bauhaus Cobalt (#1D52B8), Raw Ochre (#CC8A14 / #DF9E22), Deep Charcoal (#141518)"
      ],
      runtimeDependencies: [
        "Zero external dependencies — native Web Animations API (Element.animate) with clean instant/opacity fallback"
      ]
    },
    designNotes: {
      problem: "Image galleries typically jump abruptly into generic dark lightbox modals that break spatial memory, distort non-uniform artwork aspect ratios during zoom, or bury the close button on mobile.",
      states: [
        "Browse (Overview) — Four original modernist geometric works arranged in an asymmetric desktop folio spread (compact 2-column gallery grid on mobile) with 150ms hover/focus framing feedback.",
        "Expanding (Shared-Element FLIP) — Selected framed print glides continuously from its exact overview coordinates into the reading room with aspect-locked uniform scale (zero SVG distortion) while the title translates cleanly without stretching.",
        "Detail (Reading Room) — Enlarged archival plate paired with calm editorial title, concise curatorial note, pigment dots, top-pinned Close action, and previous/next/dot switching.",
        "Closing / Interrupted — Captures live mid-flight visual coordinates before cancelling in-flight WAAPI animations, returning smoothly to the exact origin card and restoring keyboard focus."
      ],
      motionPrinciple: "Local-scoped FLIP + WAAPI measures the source mat's live visual bounding box and locks the detail mat's aspect ratio to match it before animating a uniform translate3d + scale transform (`sx === sy`), guaranteeing zero graphic distortion or border warping. Titles animate via translation and opacity only so typography never stretches. Unlike Design Shelf 3D Deck (a horizontal 3D perspective book carousel), Atlas Gallery is a planar 2D overview-to-detail shared-element morphing card system.",
      useWhen: [
        "Art monographs, editorial portfolios, architecture archives, and product lookbooks transitioning from curated overview grids to focused inspection.",
        "Embedded showcase surfaces that require scoped transitions without freezing host page scroll or conflicting with global View Transitions."
      ],
      avoidWhen: [
        "Dense data tables or 50+ item searchable catalogs where instant inline preview or virtualized grids outperform spatial morphing.",
        "Linear step-by-step slide carousels where items never expand from a 2D overview layout."
      ],
      decisions: [
        "Adopted Concept A's warm archival paper and asymmetric desktop spread while trimming website-style mastheads, catalog dimension tables, and monospace clutter so the four geometric artworks command the surface.",
        "Absorbed Concept C's compact 2-column mobile grid and top-pinned Close bar so mobile browsing fits cleanly above the fold and closing requires zero scrolling.",
        "Matched detail mat aspect ratio dynamically to each artwork's live source frame ratio and restricted title transitions to pure translation so neither circles nor letterforms distort mid-flight.",
        "Applied `inert` and `aria-hidden` to the receding browse spread while detail is open and restored keyboard focus strictly to the active work's browse button on close."
      ],
      accessibility: [
        "Every artwork card is a semantic `<button>` with descriptive `aria-label`; detail pane exposes `role='region'` with live title updates.",
        "Keyboard navigation: `Tab` + `Enter`/`Space` to open, `Escape` to close and restore focus to the active plate's origin card, `ArrowLeft`/`ArrowRight` to step between plates while focused in detail.",
        "Receding browse layer is marked `inert` while detail is open so keyboard focus cannot fall behind the veil.",
        "Honors `prefers-reduced-motion: reduce` and workbench Reduced Motion toggles by skipping FLIP/stagger transforms while preserving all state and focus semantics."
      ]
    },
    getExportCode(p) {
      const expandDur = Math.max(200, Math.min(700, Math.round(numOr(p.expandDuration, 420))));
      const collapseDur = Math.max(160, Math.min(600, Math.round(numOr(p.collapseDuration, 360))));
      const contentDur = Math.max(80, Math.min(360, Math.round(numOr(p.contentDuration, 180))));
      const stagger = Math.max(0, Math.min(90, Math.round(numOr(p.stagger, 40))));
      const easing = p.easing || "cubic-bezier(0.22, 1, 0.36, 1)";

      const platesJson = JSON.stringify(
        PLATES.map((pl) => ({
          id: pl.id,
          title: pl.title,
          subtitle: pl.subtitle,
          year: pl.year,
          slotClass: pl.slotClass.replace("uiw-atlas-card--", "atlas-card--"),
          nativeRatio: pl.nativeRatio,
          pigments: pl.pigments,
          note: pl.note,
          svg: pl.svg
        }))
      ).replace(/<\/script/gi, "<\\/script");

      const html = `<section class="atlas-gallery" id="atlas-gallery-demo" aria-label="Atlas Gallery modernist editorial plates">
  <div class="atlas-bar">
    <h2 class="atlas-folio">Atlas</h2>
    <span class="atlas-count">Four Works</span>
  </div>
  <div class="atlas-stage" data-stage>
    <div class="atlas-spread" data-spread></div>
    <div class="atlas-veil" data-veil aria-hidden="true"></div>
    <article class="atlas-detail" data-detail role="region" aria-label="Artwork detail"></article>
  </div>
</section>`;

      const css = `/* Minimal standalone token subset + Atlas Gallery editorial paper & FLIP styles (zero external deps) */
:root {
  --ml-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ml-color-focus: #2257f2;
  --ml-r-4: 4px;
  --ml-r-16: 16px;
  --ml-r-full: 9999px;
  --ml-dur-quick: 150ms;
  --ml-ease-smooth-out: ${easing};
}
.atlas-gallery {
  --atlas-paper: linear-gradient(180deg, #fdfdfb 0%, #f9f8f5 100%);
  --atlas-veil: rgba(251, 250, 248, 0.975);
  --atlas-border: rgba(22, 21, 18, 0.085);
  --atlas-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --atlas-shadow: 0 1px 2px rgba(22, 21, 18, 0.03), 0 10px 24px -16px rgba(22, 21, 18, 0.09);
  --atlas-mat: #f2f1ec;
  --atlas-mat-hover: #ecebe5;
  --atlas-frame-border: rgba(22, 21, 18, 0.068);
  --atlas-frame-hover: rgba(22, 21, 18, 0.22);
  --atlas-frame-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.78);
  --atlas-frame-shadow: 0 1px 2px rgba(22, 21, 18, 0.03), 0 5px 14px -10px rgba(22, 21, 18, 0.08);
  --atlas-frame-shadow-hover: 0 2px 5px rgba(22, 21, 18, 0.045), 0 10px 20px -12px rgba(22, 21, 18, 0.13);
  --atlas-print-shadow: drop-shadow(0 1px 3px rgba(20, 19, 17, 0.065));
  --atlas-ink: #161513;
  --atlas-ink-body: #42413c;
  --atlas-ink-muted: #66645e;
  --atlas-rule: rgba(22, 21, 18, 0.068);
  --atlas-btn-bg: rgba(20, 21, 24, 0.055);
  --atlas-btn-hover: #161513;
  --atlas-btn-hover-ink: #fdfdfb;
  --atlas-dot-idle: rgba(22, 21, 18, 0.20);
  --atlas-grain: 0.014;
  --atlas-hover-dur: var(--ml-dur-quick);
  --atlas-ease: ${easing};
  position: relative;
  width: 100%;
  max-width: 720px;
  min-width: 0;
  padding: clamp(12px, 3%, 24px);
  border-radius: var(--ml-r-16);
  background: var(--atlas-paper);
  color: var(--atlas-ink);
  border: 1px solid var(--atlas-border);
  box-shadow: var(--atlas-bevel), var(--atlas-shadow);
  font-family: var(--ml-font-sans);
  overflow: clip;
  isolation: isolate;
  container-type: inline-size;
  container-name: atlas;
}
.atlas-gallery::before {
  content: "";
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: var(--atlas-grain);
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.84' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E");
}
.atlas-bar { position: relative; z-index: 2; display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; transition: opacity 220ms var(--atlas-ease); }
.atlas-gallery.is-detail .atlas-bar { opacity: 0.36; }
.atlas-folio { margin: 0; font-size: 13.5px; font-weight: 500; letter-spacing: -0.012em; color: var(--atlas-ink); }
.atlas-count { font-size: 12px; color: var(--atlas-ink-muted); font-variant-numeric: tabular-nums; }
.atlas-stage { position: relative; z-index: 2; }
.atlas-spread { display: grid; grid-template-columns: minmax(0, 1.04fr) minmax(0, 1fr); gap: 18px; align-items: start; }
.atlas-gallery.is-detail .atlas-spread { pointer-events: none; }
.atlas-col-left { min-width: 0; }
.atlas-col-right { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 14px; min-width: 0; }
.atlas-card { position: relative; display: flex; flex-direction: column; gap: 8px; min-width: 0; width: 100%; margin: 0; padding: 0; border: 0; background: transparent; color: inherit; text-align: left; font-family: inherit; cursor: pointer; outline: none; transition: opacity 240ms var(--atlas-ease), transform 340ms var(--atlas-ease); }
.atlas-gallery.is-detail .atlas-card:not(.is-returning) { opacity: 0.06; transform: scale(0.984); pointer-events: none; }
.atlas-card.is-returning { opacity: 1; transform: none; transition: none; z-index: 24; }
.atlas-card--wide { grid-column: 1 / -1; }
.atlas-frame { position: relative; width: 100%; border-radius: 3px; border: 1px solid var(--atlas-frame-border); background: var(--atlas-mat); padding: 10px; display: grid; place-items: center; box-shadow: var(--atlas-frame-bevel), var(--atlas-frame-shadow); transform-origin: top left; transition: transform var(--atlas-hover-dur) var(--atlas-ease), border-color var(--atlas-hover-dur) ease, background-color var(--atlas-hover-dur) ease, box-shadow var(--atlas-hover-dur) var(--atlas-ease); }
.atlas-card--hero .atlas-frame { aspect-ratio: 4 / 5; padding: 13px; }
.atlas-card--wide .atlas-frame { aspect-ratio: 14 / 9; padding: 10px; }
.atlas-card--sq .atlas-frame { aspect-ratio: 1 / 1; padding: 9px; }
.atlas-print { width: 100%; height: 100%; min-width: 0; min-height: 0; display: grid; place-items: center; overflow: visible; filter: var(--atlas-print-shadow); }
.atlas-print svg { display: block; width: 100%; height: 100%; transition: transform 240ms var(--atlas-ease); }
.atlas-card:hover .atlas-frame, .atlas-card:focus-visible .atlas-frame { border-color: var(--atlas-frame-hover); background: var(--atlas-mat-hover); transform: translateY(-2px); box-shadow: var(--atlas-frame-bevel), var(--atlas-frame-shadow-hover); }
.atlas-card:hover .atlas-print svg { transform: scale(1.015); }
.atlas-card:focus-visible .atlas-frame { outline: 2px solid var(--ml-color-focus); outline-offset: 3px; }
.atlas-cap { display: flex; flex-direction: column; gap: 2px; padding: 1px 1px 0; min-width: 0; }
.atlas-title { display: block; font-size: 13.5px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.24; color: var(--atlas-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transform-origin: top left; }
.atlas-card--hero .atlas-title { font-size: 17px; letter-spacing: -0.026em; }
.atlas-card--wide .atlas-title { font-size: 14.5px; letter-spacing: -0.022em; }
.atlas-sub { display: block; font-size: 11.5px; line-height: 1.32; color: var(--atlas-ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.atlas-veil { position: absolute; inset: -6px; z-index: 10; background: var(--atlas-veil); opacity: 0; pointer-events: none; transition: opacity 240ms var(--atlas-ease); }
.atlas-gallery.is-detail .atlas-veil { opacity: 1; pointer-events: auto; }
.atlas-detail { position: absolute; inset: 0; z-index: 20; display: grid; grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr); gap: 24px; align-items: center; opacity: 0; pointer-events: none; }
.atlas-gallery.is-detail .atlas-detail { opacity: 1; pointer-events: auto; }
.atlas-detail-stage { display: flex; align-items: center; justify-content: center; min-width: 0; width: 100%; height: 100%; }
.atlas-detail-mat { --atlas-ar: 0.8; --atlas-max-h: 410px; position: relative; width: min(100%, calc(var(--atlas-max-h) * var(--atlas-ar))); aspect-ratio: var(--atlas-ar); border-radius: 4px; border: 1px solid var(--atlas-frame-border); background: var(--atlas-mat); padding: 12px; display: grid; place-items: center; box-shadow: var(--atlas-frame-bevel), var(--atlas-frame-shadow); transform-origin: top left; will-change: transform; }
.atlas-detail-mat .atlas-print { width: 100%; height: 100%; }
.atlas-dossier { display: flex; flex-direction: column; justify-content: space-between; gap: 14px; min-width: 0; height: 100%; padding: 2px 0; }
.atlas-dossier-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.atlas-index { font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums; color: var(--atlas-ink-muted); }
.atlas-close { appearance: none; display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0 12px; border-radius: var(--ml-r-full); border: 1px solid transparent; background: var(--atlas-btn-bg); color: var(--atlas-ink); font-family: inherit; font-size: 12px; font-weight: 500; cursor: pointer; transition: background-color 140ms ease, color 140ms ease; }
.atlas-close:hover { background: var(--atlas-btn-hover); color: var(--atlas-btn-hover-ink); }
.atlas-close:focus-visible, .atlas-step:focus-visible, .atlas-dot-btn:focus-visible { outline: 2px solid var(--ml-color-focus); outline-offset: 2px; }
.atlas-dossier-main { display: flex; flex-direction: column; gap: 10px; margin: auto 0; min-width: 0; }
.atlas-detail-title { margin: 0; font-size: clamp(22px, 3.8cqi, 30px); font-weight: 600; letter-spacing: -0.032em; line-height: 1.08; color: var(--atlas-ink); transform-origin: top left; }
.atlas-detail-meta { margin: -4px 0 0; font-size: 12.5px; color: var(--atlas-ink-muted); }
.atlas-essay { margin: 2px 0 0; font-size: 13px; line-height: 1.62; color: var(--atlas-ink-body); max-width: 38ch; }
.atlas-pigments { display: inline-flex; align-items: center; gap: 7px; padding-top: 4px; }
.atlas-pigment { width: 11px; height: 11px; border-radius: var(--ml-r-full); border: 1px solid var(--atlas-frame-border); flex: none; }
.atlas-nav { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 10px; border-top: 1px solid var(--atlas-rule); }
.atlas-step { appearance: none; display: inline-flex; align-items: center; gap: 5px; min-height: 32px; padding: 0 10px; border-radius: var(--ml-r-full); border: 1px solid transparent; background: transparent; color: var(--atlas-ink-body); font-family: inherit; font-size: 12px; font-weight: 500; cursor: pointer; transition: color 140ms ease, background-color 140ms ease; }
.atlas-step:hover { color: var(--atlas-ink); background: var(--atlas-btn-bg); }
.atlas-dots { display: inline-flex; align-items: center; gap: 2px; }
.atlas-dot-btn { appearance: none; width: 26px; height: 26px; padding: 0; border: 0; border-radius: var(--ml-r-full); background: transparent; display: grid; place-items: center; cursor: pointer; }
.atlas-dot-btn::after { content: ""; width: 4.5px; height: 4.5px; border-radius: var(--ml-r-full); background: var(--atlas-dot-idle); transition: transform 150ms var(--atlas-ease), background-color 150ms ease; }
.atlas-dot-btn[aria-current="true"]::after { background: var(--atlas-ink); transform: scale(1.45); }
@container atlas (max-width: 580px) { .atlas-col-right { gap: 14px 12px; } .atlas-card--sq .atlas-title { font-size: 12.25px; letter-spacing: -0.024em; } }
@container atlas (max-width: 479px) {
  .atlas-bar { margin-bottom: 8px; }
  .atlas-gallery.is-detail .atlas-bar { display: none; }
  .atlas-spread { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 11px; }
  .atlas-col-left, .atlas-col-right { display: contents; }
  .atlas-card--wide { grid-column: auto; }
  .atlas-card--hero .atlas-frame, .atlas-card--wide .atlas-frame, .atlas-card--sq .atlas-frame { aspect-ratio: 1 / 1.06; padding: 0; }
  .atlas-card .atlas-frame .atlas-print { position: absolute; inset: 8px; width: auto; height: auto; }
  .atlas-card--hero .atlas-title, .atlas-card--wide .atlas-title, .atlas-title { font-size: 13px; }
  .atlas-sub { font-size: 11px; }
  .atlas-veil { display: none; }
  .atlas-gallery.is-detail .atlas-spread { display: none; }
  .atlas-detail { position: relative; display: none; grid-template-columns: minmax(0, 1fr); gap: 10px; align-items: start; }
  .atlas-gallery.is-detail .atlas-detail { display: grid; }
  .atlas-dossier { display: contents; }
  .atlas-dossier-top { order: -2; padding-bottom: 2px; }
  .atlas-detail-stage { order: -1; }
  .atlas-detail-mat { --atlas-max-h: 254px; padding: 10px; }
  .atlas-dossier-main { margin: 0; gap: 6px; }
  .atlas-detail-title { font-size: 21px; }
  .atlas-essay { font-size: 12.5px; line-height: 1.5; }
  .atlas-nav { padding-top: 8px; }
  .atlas-close { min-height: 40px; padding: 0 14px; }
  .atlas-step { min-height: 40px; padding: 0 12px; }
  .atlas-dots { gap: 0; }
  .atlas-dot-btn { width: 30px; height: 36px; }
}
@container atlas (max-width: 280px) { .atlas-spread { grid-template-columns: minmax(0, 1fr); } }
@media (prefers-color-scheme: dark) {
  body { background: #0d0e10; color: #f4f2ec; }
  :root { --ml-color-focus: #5e8bff; }
  .atlas-gallery {
    --atlas-paper: linear-gradient(180deg, #17181a 0%, #131416 100%);
    --atlas-veil: rgba(21, 22, 24, 0.975);
    --atlas-border: rgba(255, 255, 255, 0.08);
    --atlas-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.065);
    --atlas-shadow: 0 2px 6px rgba(0, 0, 0, 0.34), 0 16px 36px -18px rgba(0, 0, 0, 0.54);
    --atlas-mat: #1e2024;
    --atlas-mat-hover: #25272d;
    --atlas-frame-border: rgba(255, 255, 255, 0.075);
    --atlas-frame-hover: rgba(255, 255, 255, 0.22);
    --atlas-frame-bevel: inset 0 1px 0 rgba(255, 255, 255, 0.055);
    --atlas-frame-shadow: 0 1px 4px rgba(0, 0, 0, 0.28), 0 8px 18px -12px rgba(0, 0, 0, 0.42);
    --atlas-frame-shadow-hover: 0 3px 8px rgba(0, 0, 0, 0.34), 0 12px 24px -12px rgba(0, 0, 0, 0.52);
    --atlas-print-shadow: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.30));
    --atlas-ink: #f4f2ec;
    --atlas-ink-body: #c4c2bc;
    --atlas-ink-muted: #969590;
    --atlas-rule: rgba(255, 255, 255, 0.075);
    --atlas-btn-bg: rgba(255, 255, 255, 0.08);
    --atlas-btn-hover: #f4f2ec;
    --atlas-btn-hover-ink: #141518;
    --atlas-dot-idle: rgba(244, 242, 236, 0.22);
    --atlas-grain: 0.016;
  }
}
@media (prefers-reduced-motion: reduce) { .atlas-gallery, .atlas-gallery *, .atlas-gallery *::before, .atlas-gallery *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }`;

      const js = `(function () {
  const root = document.getElementById("atlas-gallery-demo");
  if (!root) return;
  const PLATES = ${platesJson};
  const cfg = { expandDuration: ${expandDur}, collapseDuration: ${collapseDur}, contentDuration: ${contentDur}, stagger: ${stagger}, easing: ${JSON.stringify(easing)} };
  const spread = root.querySelector("[data-spread]");
  const veil = root.querySelector("[data-veil]");
  const detail = root.querySelector("[data-detail]");
  const reduced = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let activeIndex = -1;
  let activeAnims = [];
  let returningCard = null;

  function cancelAnims() {
    activeAnims.forEach((a) => { try { a.cancel(); } catch (_) {} });
    activeAnims = [];
    if (returningCard) { returningCard.classList.remove("is-returning"); returningCard = null; }
  }

  function cardMarkup(p, idx) {
    return '<button type="button" class="atlas-card ' + p.slotClass + '" data-idx="' + idx + '" aria-label="View ' + p.title + ', ' + p.subtitle + '">' +
      '<div class="atlas-frame" data-shared-frame><div class="atlas-print">' + p.svg + '</div></div>' +
      '<div class="atlas-cap"><span class="atlas-title" data-shared-title>' + p.title + '</span><span class="atlas-sub">' + p.subtitle + '</span></div>' +
      '</button>';
  }

  function renderBrowse() {
    spread.innerHTML = '<div class="atlas-col-left">' + cardMarkup(PLATES[0], 0) + '</div>' +
      '<div class="atlas-col-right">' + cardMarkup(PLATES[1], 1) + cardMarkup(PLATES[2], 2) + cardMarkup(PLATES[3], 3) + '</div>';
    spread.querySelectorAll("[data-idx]").forEach((btn) => {
      btn.addEventListener("click", () => openDetail(Number(btn.dataset.idx), btn));
    });
  }

  function renderDetailDom(idx, ar, maxH) {
    const p = PLATES[idx];
    const prevIdx = (idx - 1 + PLATES.length) % PLATES.length;
    const nextIdx = (idx + 1) % PLATES.length;
    detail.innerHTML =
      '<div class="atlas-detail-stage"><div class="atlas-detail-mat" data-detail-mat style="--atlas-ar:' + ar.toFixed(4) + ';--atlas-max-h:' + Math.round(maxH) + 'px;"><div class="atlas-print">' + p.svg + '</div></div></div>' +
      '<div class="atlas-dossier">' +
        '<div class="atlas-dossier-top atlas-stagger"><span class="atlas-index">' + (idx + 1) + ' / ' + PLATES.length + '</span><button type="button" class="atlas-close" data-close aria-label="Return to gallery"><span aria-hidden="true">×</span><span>Close</span></button></div>' +
        '<div class="atlas-dossier-main">' +
          '<h3 class="atlas-detail-title" data-detail-title>' + p.title + '</h3>' +
          '<p class="atlas-detail-meta atlas-stagger">' + p.subtitle + ' · ' + p.year + '</p>' +
          '<p class="atlas-essay atlas-stagger">' + p.note + '</p>' +
          '<div class="atlas-pigments atlas-stagger" aria-hidden="true">' + p.pigments.map((c) => '<span class="atlas-pigment" style="background:' + c + '"></span>').join("") + '</div>' +
        '</div>' +
        '<div class="atlas-nav atlas-stagger">' +
          '<button type="button" class="atlas-step" data-jump="' + prevIdx + '" data-dir="-1" aria-label="Previous work: ' + PLATES[prevIdx].title + '">← Prev</button>' +
          '<div class="atlas-dots" role="group" aria-label="Select work">' + PLATES.map((item, i) => '<button type="button" class="atlas-dot-btn" data-jump="' + i + '" data-dir="' + (i >= idx ? 1 : -1) + '" aria-label="' + item.title + '"' + (i === idx ? ' aria-current="true"' : '') + '></button>').join("") + '</div>' +
          '<button type="button" class="atlas-step" data-jump="' + nextIdx + '" data-dir="1" aria-label="Next work: ' + PLATES[nextIdx].title + '">Next →</button>' +
        '</div>' +
      '</div>';
    detail.querySelector("[data-close]").addEventListener("click", closeDetail);
    detail.querySelectorAll("[data-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const dir = Number(btn.dataset.dir) || 1;
        const kind = btn.classList.contains("atlas-dot-btn") ? "dot" : (dir < 0 ? "prev" : "next");
        switchDetail(Number(btn.dataset.jump), dir, kind);
      });
    });
  }

  function isCompactLayout() {
    return root.clientWidth > 0 && root.clientWidth < 480;
  }

  function computeMatFit(idx, liveRect) {
    const compact = isCompactLayout();
    const spreadH = spread.getBoundingClientRect().height || 410;
    const rawAr = compact
      ? PLATES[idx].nativeRatio
      : (liveRect && liveRect.height > 0 ? liveRect.width / liveRect.height : PLATES[idx].nativeRatio);
    const ar = Math.max(0.72, Math.min(1.65, rawAr));
    const maxH = compact ? 254 : Math.max(300, Math.min(440, spreadH - 8));
    return { ar, maxH };
  }

  function syncDetailMatSize() {
    if (activeIndex < 0) return;
    const matEl = detail.querySelector("[data-detail-mat]");
    if (!matEl) return;
    const targetCard = spread.querySelector('[data-idx="' + activeIndex + '"]');
    const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
    const liveRect = !isCompactLayout() && targetFrame ? targetFrame.getBoundingClientRect() : null;
    const fit = computeMatFit(activeIndex, liveRect);
    matEl.style.setProperty("--atlas-ar", fit.ar.toFixed(4));
    matEl.style.setProperty("--atlas-max-h", Math.round(fit.maxH) + "px");
  }

  function detectActiveFocusKind() {
    const ae = document.activeElement;
    if (!ae || !detail.contains(ae)) return "close";
    if (ae.classList.contains("atlas-dot-btn")) return "dot";
    if (ae.classList.contains("atlas-step")) return Number(ae.dataset.dir) < 0 ? "prev" : "next";
    return "close";
  }

  function focusDetailControl(kind) {
    let el = null;
    if (kind === "prev") el = detail.querySelector('.atlas-step[data-dir="-1"]');
    else if (kind === "next") el = detail.querySelector('.atlas-step[data-dir="1"]');
    else if (kind === "dot") el = detail.querySelector('.atlas-dot-btn[aria-current="true"]');
    if (!el) el = detail.querySelector("[data-close]");
    if (el) el.focus({ preventScroll: true });
  }

  function openDetail(idx, triggerEl) {
    const srcCard = triggerEl || spread.querySelector('[data-idx="' + idx + '"]');
    const srcFrame = srcCard && srcCard.querySelector("[data-shared-frame]");
    const srcTitle = srcCard && srcCard.querySelector("[data-shared-title]");
    const liveFromFrame = srcFrame ? srcFrame.getBoundingClientRect() : null;
    const liveFromTitle = srcTitle ? srcTitle.getBoundingClientRect() : null;
    const fit = computeMatFit(idx, liveFromFrame);
    cancelAnims();

    activeIndex = idx;
    renderDetailDom(idx, fit.ar, fit.maxH);
    spread.setAttribute("aria-hidden", "true");
    spread.inert = true;
    root.classList.add("is-detail");

    const matEl = detail.querySelector("[data-detail-mat]");
    const titleEl = detail.querySelector("[data-detail-title]");

    if (!reduced() && matEl && typeof matEl.animate === "function") {
      if (liveFromFrame && liveFromFrame.width > 0) {
        const dstFrame = matEl.getBoundingClientRect();
        if (dstFrame.width > 0 && dstFrame.height > 0) {
          const sx = liveFromFrame.width / dstFrame.width;
          const sy = liveFromFrame.height / dstFrame.height;
          const s = Math.abs(sx - sy) <= 0.08 ? (sx + sy) * 0.5 : Math.min(sx, sy);
          const dx = (liveFromFrame.left + liveFromFrame.width * 0.5) - (dstFrame.left + dstFrame.width * s * 0.5);
          const dy = (liveFromFrame.top + liveFromFrame.height * 0.5) - (dstFrame.top + dstFrame.height * s * 0.5);
          activeAnims.push(matEl.animate(
            [{ transform: "translate3d(" + dx + "px," + dy + "px,0) scale(" + s + ")", borderRadius: "3px" }, { transform: "translate3d(0,0,0) scale(1)", borderRadius: "4px" }],
            { duration: cfg.expandDuration, easing: cfg.easing, fill: "none" }
          ));
        }
      }
      if (liveFromTitle && titleEl) {
        const dstTitle = titleEl.getBoundingClientRect();
        activeAnims.push(titleEl.animate(
          [{ transform: "translate3d(" + (liveFromTitle.left - dstTitle.left) + "px," + (liveFromTitle.top - dstTitle.top) + "px,0)", opacity: 0.55 }, { transform: "translate3d(0,0,0)", opacity: 1 }],
          { duration: Math.round(cfg.expandDuration * 0.86), easing: cfg.easing, fill: "none" }
        ));
      }
      const baseDelay = Math.round(cfg.expandDuration * 0.28);
      detail.querySelectorAll(".atlas-stagger").forEach((el, i) => {
        activeAnims.push(el.animate(
          [{ opacity: 0, transform: "translate3d(0,10px,0)" }, { opacity: 1, transform: "translate3d(0,0,0)" }],
          { duration: cfg.contentDuration, delay: baseDelay + i * cfg.stagger, easing: cfg.easing, fill: "backwards" }
        ));
      });
    }
    focusDetailControl("close");
  }

  function switchDetail(nextIdx, dir, focusKind) {
    if (nextIdx === activeIndex || nextIdx < 0 || nextIdx >= PLATES.length) return;
    const resolvedFocus = focusKind === "key" ? detectActiveFocusKind() : focusKind;
    const targetCard = spread.querySelector('[data-idx="' + nextIdx + '"]');
    const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
    const tfRect = !isCompactLayout() && targetFrame ? targetFrame.getBoundingClientRect() : null;
    const fit = computeMatFit(nextIdx, tfRect);
    cancelAnims();

    activeIndex = nextIdx;
    renderDetailDom(nextIdx, fit.ar, fit.maxH);

    const matEl = detail.querySelector("[data-detail-mat]");
    if (!reduced() && matEl && typeof matEl.animate === "function") {
      activeAnims.push(matEl.animate(
        [{ opacity: 0.35, transform: "translate3d(" + (dir * 18) + "px,0,0)" }, { opacity: 1, transform: "translate3d(0,0,0)" }],
        { duration: Math.min(260, Math.round(cfg.expandDuration * 0.62)), easing: cfg.easing, fill: "none" }
      ));
      detail.querySelectorAll(".atlas-stagger").forEach((el, i) => {
        activeAnims.push(el.animate(
          [{ opacity: 0, transform: "translate3d(0,6px,0)" }, { opacity: 1, transform: "translate3d(0,0,0)" }],
          { duration: cfg.contentDuration, delay: i * Math.round(cfg.stagger * 0.6), easing: cfg.easing, fill: "backwards" }
        ));
      });
    }
    focusDetailControl(resolvedFocus);
  }

  function closeDetail() {
    if (activeIndex < 0) return;
    const matEl = detail.querySelector("[data-detail-mat]");
    const titleEl = detail.querySelector("[data-detail-title]");
    const fromFrame = matEl ? matEl.getBoundingClientRect() : null;
    const fromTitle = titleEl ? titleEl.getBoundingClientRect() : null;
    const prevIdx = activeIndex;
    cancelAnims();

    activeIndex = -1;
    const targetCard = spread.querySelector('[data-idx="' + prevIdx + '"]');
    const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
    const targetTitle = targetCard && targetCard.querySelector("[data-shared-title]");
    const shouldAnimate = !reduced() && targetCard && targetFrame && fromFrame && fromFrame.width > 0 && typeof targetFrame.animate === "function";
    if (shouldAnimate) {
      returningCard = targetCard;
      targetCard.classList.add("is-returning");
    }

    root.classList.remove("is-detail");
    spread.removeAttribute("aria-hidden");
    spread.inert = false;

    if (shouldAnimate) {
      const toFrame = targetFrame.getBoundingClientRect();
      if (toFrame.width > 0 && toFrame.height > 0) {
        const sx = fromFrame.width / toFrame.width;
        const sy = fromFrame.height / toFrame.height;
        const s = Math.abs(sx - sy) <= 0.08 ? (sx + sy) * 0.5 : Math.min(sx, sy);
        const dx = (fromFrame.left + fromFrame.width * 0.5) - (toFrame.left + toFrame.width * s * 0.5);
        const dy = (fromFrame.top + fromFrame.height * 0.5) - (toFrame.top + toFrame.height * s * 0.5);
        const anim = targetFrame.animate(
          [{ transform: "translate3d(" + dx + "px," + dy + "px,0) scale(" + s + ")", borderRadius: "4px" }, { transform: "translate3d(0,0,0) scale(1)", borderRadius: "3px" }],
          { duration: cfg.collapseDuration, easing: cfg.easing, fill: "none" }
        );
        const clearRet = () => { targetCard.classList.remove("is-returning"); if (returningCard === targetCard) returningCard = null; };
        anim.onfinish = clearRet;
        anim.oncancel = clearRet;
        activeAnims.push(anim);
      } else {
        targetCard.classList.remove("is-returning");
        if (returningCard === targetCard) returningCard = null;
      }
      if (targetTitle && fromTitle) {
        const toTitle = targetTitle.getBoundingClientRect();
        activeAnims.push(targetTitle.animate(
          [{ transform: "translate3d(" + (fromTitle.left - toTitle.left) + "px," + (fromTitle.top - toTitle.top) + "px,0)", opacity: 0.65 }, { transform: "translate3d(0,0,0)", opacity: 1 }],
          { duration: Math.round(cfg.collapseDuration * 0.86), easing: cfg.easing, fill: "none" }
        ));
      }
    }
    if (targetCard) targetCard.focus({ preventScroll: true });
  }

  veil.addEventListener("click", closeDetail);
  document.addEventListener("keydown", (e) => {
    if (activeIndex < 0) return;
    if (e.key === "Escape") { e.preventDefault(); closeDetail(); }
  });
  root.addEventListener("keydown", (e) => {
    if (activeIndex < 0) return;
    if (e.key === "ArrowRight") { e.preventDefault(); switchDetail((activeIndex + 1) % PLATES.length, 1, "key"); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); switchDetail((activeIndex - 1 + PLATES.length) % PLATES.length, -1, "key"); }
  });
  if (typeof ResizeObserver !== "undefined") {
    let lastW = root.clientWidth;
    new ResizeObserver(() => {
      if (Math.abs(root.clientWidth - lastW) > 6) {
        lastW = root.clientWidth;
        cancelAnims();
        syncDetailMatSize();
      }
    }).observe(root);
  }
  renderBrowse();
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const state = {
        expandDuration: Math.max(200, Math.min(700, Math.round(numOr(ctx.params.expandDuration, 420)))),
        collapseDuration: Math.max(160, Math.min(600, Math.round(numOr(ctx.params.collapseDuration, 360)))),
        contentDuration: Math.max(80, Math.min(360, Math.round(numOr(ctx.params.contentDuration, 180)))),
        stagger: Math.max(0, Math.min(90, Math.round(numOr(ctx.params.stagger, 40)))),
        easing: ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)",
        activeIndex: -1
      };

      container.innerHTML = `
        <section class="uiw-atlas" aria-label="Atlas Gallery modernist editorial plates">
          <div class="uiw-atlas-bar">
            <h3 class="uiw-atlas-folio">Atlas</h3>
            <span class="uiw-atlas-count">Four Works</span>
          </div>
          <div class="uiw-atlas-stage" data-stage>
            <div class="uiw-atlas-spread" data-spread></div>
            <div class="uiw-atlas-veil" data-veil aria-hidden="true"></div>
            <article class="uiw-atlas-detail" data-detail role="region" aria-label="Artwork detail"></article>
          </div>
        </section>
      `;

      const root = container.querySelector(".uiw-atlas");
      const spread = root.querySelector("[data-spread]");
      const veil = root.querySelector("[data-veil]");
      const detail = root.querySelector("[data-detail]");

      let activeAnims = [];
      let returningCard = null;
      let lastWidth = 0;

      function applyMotionVars() {
        root.style.setProperty("--atlas-ease", state.easing);
      }

      function cancelAnims() {
        activeAnims.forEach((a) => {
          try { a.cancel(); } catch (_) {}
        });
        activeAnims = [];
        if (returningCard) {
          returningCard.classList.remove("is-returning");
          returningCard = null;
        }
      }

      function summaryText() {
        if (state.activeIndex < 0) {
          return `Browse · 4 Works · ${state.expandDuration}ms`;
        }
        const p = PLATES[state.activeIndex];
        return `Detail · ${state.activeIndex + 1}/4 ${p.title}`;
      }

      function cardMarkup(p, idx) {
        return `
          <button type="button" class="uiw-atlas-card ${p.slotClass}" data-idx="${idx}" aria-label="View ${p.title}, ${p.subtitle}">
            <div class="uiw-atlas-frame" data-shared-frame>
              <div class="uiw-atlas-print">${p.svg}</div>
            </div>
            <div class="uiw-atlas-cap">
              <span class="uiw-atlas-title" data-shared-title>${p.title}</span>
              <span class="uiw-atlas-sub">${p.subtitle}</span>
            </div>
          </button>`;
      }

      function renderBrowse() {
        spread.innerHTML = `
          <div class="uiw-atlas-col-left">${cardMarkup(PLATES[0], 0)}</div>
          <div class="uiw-atlas-col-right">
            ${cardMarkup(PLATES[1], 1)}
            ${cardMarkup(PLATES[2], 2)}
            ${cardMarkup(PLATES[3], 3)}
          </div>`;

        spread.querySelectorAll("[data-idx]").forEach((btn) => {
          btn.addEventListener("click", () => openDetail(Number(btn.dataset.idx), btn));
        });
      }

      function renderDetailDom(idx, ar, maxH) {
        const p = PLATES[idx];
        const prevIdx = (idx - 1 + PLATES.length) % PLATES.length;
        const nextIdx = (idx + 1) % PLATES.length;

        detail.innerHTML = `
          <div class="uiw-atlas-detail-stage">
            <div class="uiw-atlas-detail-mat" data-detail-mat style="--atlas-ar:${ar.toFixed(4)};--atlas-max-h:${Math.round(maxH)}px;">
              <div class="uiw-atlas-print">${p.svg}</div>
            </div>
          </div>
          <div class="uiw-atlas-dossier">
            <div class="uiw-atlas-dossier-top uiw-atlas-stagger">
              <span class="uiw-atlas-index">${idx + 1} / ${PLATES.length}</span>
              <button type="button" class="uiw-atlas-close" data-close aria-label="Return to gallery">
                <span aria-hidden="true">×</span>
                <span>Close</span>
              </button>
            </div>
            <div class="uiw-atlas-dossier-main">
              <h4 class="uiw-atlas-detail-title" data-detail-title>${p.title}</h4>
              <p class="uiw-atlas-detail-meta uiw-atlas-stagger">${p.subtitle} · ${p.year}</p>
              <p class="uiw-atlas-essay uiw-atlas-stagger">${p.note}</p>
              <div class="uiw-atlas-pigments uiw-atlas-stagger" aria-hidden="true">
                ${p.pigments.map((hex) => `<span class="uiw-atlas-pigment" style="background:${hex}"></span>`).join("")}
              </div>
            </div>
            <div class="uiw-atlas-nav uiw-atlas-stagger">
              <button type="button" class="uiw-atlas-step" data-jump="${prevIdx}" data-dir="-1" aria-label="Previous work: ${PLATES[prevIdx].title}">← Prev</button>
              <div class="uiw-atlas-dots" role="group" aria-label="Select work">
                ${PLATES.map((item, i) => `<button type="button" class="uiw-atlas-dot-btn" data-jump="${i}" data-dir="${i >= idx ? 1 : -1}" aria-label="${item.title}"${i === idx ? ' aria-current="true"' : ""}></button>`).join("")}
              </div>
              <button type="button" class="uiw-atlas-step" data-jump="${nextIdx}" data-dir="1" aria-label="Next work: ${PLATES[nextIdx].title}">Next →</button>
            </div>
          </div>`;

        detail.querySelector("[data-close]").addEventListener("click", closeDetail);
        detail.querySelectorAll("[data-jump]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const target = Number(btn.dataset.jump);
            const dir = Number(btn.dataset.dir) || 1;
            const kind = btn.classList.contains("uiw-atlas-dot-btn") ? "dot" : (dir < 0 ? "prev" : "next");
            switchDetail(target, dir, kind);
          });
        });
      }

      function isCompactLayout() {
        return root.clientWidth > 0 && root.clientWidth < 480;
      }

      function computeMatFit(idx, liveRect) {
        const compact = isCompactLayout();
        const spreadH = spread.getBoundingClientRect().height || 410;
        const rawAr = compact
          ? PLATES[idx].nativeRatio
          : (liveRect && liveRect.height > 0 ? liveRect.width / liveRect.height : PLATES[idx].nativeRatio);
        const ar = Math.max(0.72, Math.min(1.65, rawAr));
        const maxH = compact ? 254 : Math.max(290, Math.min(440, spreadH - 8));
        return { ar, maxH };
      }

      function syncDetailMatSize() {
        if (state.activeIndex < 0) return;
        const matEl = detail.querySelector("[data-detail-mat]");
        if (!matEl) return;
        const targetCard = spread.querySelector(`[data-idx="${state.activeIndex}"]`);
        const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
        const liveRect = !isCompactLayout() && targetFrame ? targetFrame.getBoundingClientRect() : null;
        const { ar, maxH } = computeMatFit(state.activeIndex, liveRect);
        matEl.style.setProperty("--atlas-ar", ar.toFixed(4));
        matEl.style.setProperty("--atlas-max-h", `${Math.round(maxH)}px`);
      }

      function detectActiveFocusKind() {
        const ae = document.activeElement;
        if (!ae || !detail.contains(ae)) return "close";
        if (ae.classList.contains("uiw-atlas-dot-btn")) return "dot";
        if (ae.classList.contains("uiw-atlas-step")) return Number(ae.dataset.dir) < 0 ? "prev" : "next";
        return "close";
      }

      function focusDetailControl(kind) {
        let el = null;
        if (kind === "prev") el = detail.querySelector('.uiw-atlas-step[data-dir="-1"]');
        else if (kind === "next") el = detail.querySelector('.uiw-atlas-step[data-dir="1"]');
        else if (kind === "dot") el = detail.querySelector('.uiw-atlas-dot-btn[aria-current="true"]');
        if (!el) el = detail.querySelector("[data-close]");
        if (el) el.focus({ preventScroll: true });
      }

      function openDetail(idx, triggerEl) {
        const srcCard = triggerEl || spread.querySelector(`[data-idx="${idx}"]`);
        const srcFrame = srcCard && srcCard.querySelector("[data-shared-frame]");
        const srcTitle = srcCard && srcCard.querySelector("[data-shared-title]");
        /* Snapshot live visual geometry BEFORE cancelling any in-flight return FLIP for seamless interruption */
        const liveFromFrame = srcFrame ? srcFrame.getBoundingClientRect() : null;
        const liveFromTitle = srcTitle ? srcTitle.getBoundingClientRect() : null;
        const { ar, maxH } = computeMatFit(idx, liveFromFrame);

        cancelAnims();
        state.activeIndex = idx;
        renderDetailDom(idx, ar, maxH);
        spread.setAttribute("aria-hidden", "true");
        spread.inert = true;
        root.classList.add("is-detail");

        const matEl = detail.querySelector("[data-detail-mat]");
        const titleEl = detail.querySelector("[data-detail-title]");

        if (!ctx.isReducedMotion() && supportsWaapi(matEl)) {
          if (liveFromFrame && liveFromFrame.width > 0) {
            const dstFrame = matEl.getBoundingClientRect();
            if (dstFrame.width > 0 && dstFrame.height > 0) {
              /* Uniform scale guarantees zero circle/artwork stretching on both desktop and compact mobile */
              const sx = liveFromFrame.width / dstFrame.width;
              const sy = liveFromFrame.height / dstFrame.height;
              const s = Math.abs(sx - sy) <= 0.08 ? (sx + sy) * 0.5 : Math.min(sx, sy);
              const dx = (liveFromFrame.left + liveFromFrame.width * 0.5) - (dstFrame.left + dstFrame.width * s * 0.5);
              const dy = (liveFromFrame.top + liveFromFrame.height * 0.5) - (dstFrame.top + dstFrame.height * s * 0.5);
              activeAnims.push(
                matEl.animate(
                  [
                    { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})`, borderRadius: "3px" },
                    { transform: "translate3d(0px, 0px, 0) scale(1)", borderRadius: "4px" }
                  ],
                  { duration: state.expandDuration, easing: state.easing, fill: "none" }
                )
              );
            }
          }
          if (liveFromTitle && titleEl && supportsWaapi(titleEl)) {
            const dstTitle = titleEl.getBoundingClientRect();
            /* Pure translation only — never apply scaleX/scaleY to text */
            activeAnims.push(
              titleEl.animate(
                [
                  { transform: `translate3d(${liveFromTitle.left - dstTitle.left}px, ${liveFromTitle.top - dstTitle.top}px, 0)`, opacity: 0.55 },
                  { transform: "translate3d(0px, 0px, 0)", opacity: 1 }
                ],
                { duration: Math.round(state.expandDuration * 0.86), easing: state.easing, fill: "none" }
              )
            );
          }
          const baseDelay = Math.round(state.expandDuration * 0.28);
          detail.querySelectorAll(".uiw-atlas-stagger").forEach((el, i) => {
            if (!supportsWaapi(el)) return;
            activeAnims.push(
              el.animate(
                [
                  { opacity: 0, transform: "translate3d(0, 10px, 0)" },
                  { opacity: 1, transform: "translate3d(0, 0, 0)" }
                ],
                { duration: state.contentDuration, delay: baseDelay + i * state.stagger, easing: state.easing, fill: "backwards" }
              )
            );
          });
        }

        focusDetailControl("close");
        ctx.emitState(summaryText());
      }

      function switchDetail(nextIdx, dir, focusKind) {
        if (nextIdx === state.activeIndex || nextIdx < 0 || nextIdx >= PLATES.length) return;
        const resolvedFocus = focusKind === "key" ? detectActiveFocusKind() : focusKind;
        const targetCard = spread.querySelector(`[data-idx="${nextIdx}"]`);
        const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
        const targetRect = !isCompactLayout() && targetFrame ? targetFrame.getBoundingClientRect() : null;
        const { ar, maxH } = computeMatFit(nextIdx, targetRect);

        cancelAnims();
        state.activeIndex = nextIdx;
        renderDetailDom(nextIdx, ar, maxH);

        const matEl = detail.querySelector("[data-detail-mat]");
        if (!ctx.isReducedMotion() && supportsWaapi(matEl)) {
          activeAnims.push(
            matEl.animate(
              [
                { opacity: 0.35, transform: `translate3d(${dir * 18}px, 0, 0)` },
                { opacity: 1, transform: "translate3d(0, 0, 0)" }
              ],
              { duration: Math.min(260, Math.round(state.expandDuration * 0.62)), easing: state.easing, fill: "none" }
            )
          );
          detail.querySelectorAll(".uiw-atlas-stagger").forEach((el, i) => {
            if (!supportsWaapi(el)) return;
            activeAnims.push(
              el.animate(
                [
                  { opacity: 0, transform: "translate3d(0, 6px, 0)" },
                  { opacity: 1, transform: "translate3d(0, 0, 0)" }
                ],
                { duration: state.contentDuration, delay: i * Math.round(state.stagger * 0.6), easing: state.easing, fill: "backwards" }
              )
            );
          });
        }

        focusDetailControl(resolvedFocus);
        ctx.emitState(summaryText());
      }

      function closeDetail() {
        if (state.activeIndex < 0) return;
        const matEl = detail.querySelector("[data-detail-mat]");
        const titleEl = detail.querySelector("[data-detail-title]");
        /* Snapshot live visual geometry BEFORE cancelling so mid-flight close reverses seamlessly */
        const fromFrame = matEl ? matEl.getBoundingClientRect() : null;
        const fromTitle = titleEl ? titleEl.getBoundingClientRect() : null;
        const prevIdx = state.activeIndex;

        cancelAnims();
        state.activeIndex = -1;

        const targetCard = spread.querySelector(`[data-idx="${prevIdx}"]`);
        const targetFrame = targetCard && targetCard.querySelector("[data-shared-frame]");
        const targetTitle = targetCard && targetCard.querySelector("[data-shared-title]");
        const shouldAnimate = !ctx.isReducedMotion() && targetCard && targetFrame && fromFrame && fromFrame.width > 0 && supportsWaapi(targetFrame);

        /* Promote returning card BEFORE leaving detail so it stays at opacity: 1 above veil with exact settled rect */
        if (shouldAnimate) {
          returningCard = targetCard;
          targetCard.classList.add("is-returning");
        }

        root.classList.remove("is-detail");
        spread.removeAttribute("aria-hidden");
        spread.inert = false;

        if (shouldAnimate) {
          const toFrame = targetFrame.getBoundingClientRect();
          if (toFrame.width > 0 && toFrame.height > 0) {
            const sx = fromFrame.width / toFrame.width;
            const sy = fromFrame.height / toFrame.height;
            const s = Math.abs(sx - sy) <= 0.08 ? (sx + sy) * 0.5 : Math.min(sx, sy);
            const dx = (fromFrame.left + fromFrame.width * 0.5) - (toFrame.left + toFrame.width * s * 0.5);
            const dy = (fromFrame.top + fromFrame.height * 0.5) - (toFrame.top + toFrame.height * s * 0.5);
            const anim = targetFrame.animate(
              [
                { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${s})`, borderRadius: "4px" },
                { transform: "translate3d(0px, 0px, 0) scale(1)", borderRadius: "3px" }
              ],
              { duration: state.collapseDuration, easing: state.easing, fill: "none" }
            );
            const clearRet = () => {
              targetCard.classList.remove("is-returning");
              if (returningCard === targetCard) returningCard = null;
            };
            anim.onfinish = clearRet;
            anim.oncancel = clearRet;
            activeAnims.push(anim);
          } else {
            targetCard.classList.remove("is-returning");
            if (returningCard === targetCard) returningCard = null;
          }
          if (targetTitle && fromTitle && supportsWaapi(targetTitle)) {
            const toTitle = targetTitle.getBoundingClientRect();
            activeAnims.push(
              targetTitle.animate(
                [
                  { transform: `translate3d(${fromTitle.left - toTitle.left}px, ${fromTitle.top - toTitle.top}px, 0)`, opacity: 0.65 },
                  { transform: "translate3d(0px, 0px, 0)", opacity: 1 }
                ],
                { duration: Math.round(state.collapseDuration * 0.86), easing: state.easing, fill: "none" }
              )
            );
          }
        }

        if (targetCard) targetCard.focus({ preventScroll: true });
        ctx.emitState(summaryText());
      }

      const onDocKeyDown = (e) => {
        if (state.activeIndex < 0) return;
        if (e.key === "Escape") {
          e.preventDefault();
          closeDetail();
        }
      };

      const onRootKeyDown = (e) => {
        if (state.activeIndex < 0) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          switchDetail((state.activeIndex + 1) % PLATES.length, 1, "key");
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          switchDetail((state.activeIndex - 1 + PLATES.length) % PLATES.length, -1, "key");
        }
      };

      veil.addEventListener("click", closeDetail);
      document.addEventListener("keydown", onDocKeyDown);
      root.addEventListener("keydown", onRootKeyDown);

      let ro = null;
      if (typeof ResizeObserver !== "undefined") {
        lastWidth = root.clientWidth;
        ro = new ResizeObserver(() => {
          const w = root.clientWidth;
          if (Math.abs(w - lastWidth) > 6) {
            lastWidth = w;
            cancelAnims();
            syncDetailMatSize();
          }
        });
        ro.observe(root);
      }

      ctx.onCleanup(() => {
        cancelAnims();
        veil.removeEventListener("click", closeDetail);
        document.removeEventListener("keydown", onDocKeyDown);
        root.removeEventListener("keydown", onRootKeyDown);
        if (ro) ro.disconnect();
      });

      applyMotionVars();
      renderBrowse();
      ctx.emitState(summaryText());

      return {
        getStateSummary: summaryText,
        setParam(key, val) {
          if (key === "expandDuration") {
            state.expandDuration = Math.max(200, Math.min(700, Math.round(numOr(val, 420))));
          } else if (key === "collapseDuration") {
            state.collapseDuration = Math.max(160, Math.min(600, Math.round(numOr(val, 360))));
          } else if (key === "contentDuration") {
            state.contentDuration = Math.max(80, Math.min(360, Math.round(numOr(val, 180))));
          } else if (key === "stagger") {
            state.stagger = Math.max(0, Math.min(90, Math.round(numOr(val, 40))));
          } else if (key === "easing") {
            state.easing = val || "cubic-bezier(0.22, 1, 0.36, 1)";
            applyMotionVars();
          }
          ctx.emitState(summaryText());
        },
        reset() {
          cancelAnims();
          state.activeIndex = -1;
          root.classList.remove("is-detail");
          spread.removeAttribute("aria-hidden");
          spread.inert = false;
          state.expandDuration = Math.max(200, Math.min(700, Math.round(numOr(ctx.params.expandDuration, 420))));
          state.collapseDuration = Math.max(160, Math.min(600, Math.round(numOr(ctx.params.collapseDuration, 360))));
          state.contentDuration = Math.max(80, Math.min(360, Math.round(numOr(ctx.params.contentDuration, 180))));
          state.stagger = Math.max(0, Math.min(90, Math.round(numOr(ctx.params.stagger, 40))));
          state.easing = ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)";
          applyMotionVars();
          ctx.emitState(summaryText());
        },
        destroy() {
          cancelAnims();
          if (ro) ro.disconnect();
        }
      };
    }
  });
})();
