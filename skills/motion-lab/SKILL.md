---
name: motion-lab
description: Apply K motion (motion-lab)'s 44 motion studies, 30 interactive UI components, 249 design tokens, and 18 primitives when building or polishing web interfaces in HTML/CSS/JS, React, Vue, or Svelte. Use when adding responsive transitions, dialogs, popovers, sliding tabs, accordions, toasts, counters, AI surfaces, or high-craft interactive widgets.
---

# K motion (`motion-lab`) — Interactive UI Motion & Component Skill

Use this skill whenever building, refining, or reviewing UI transitions, micro-interactions, or interactive widgets so interfaces feel crisp, interruptible, and accessible. (Public brand: **K motion** · Technical repo / MCP / CSS token namespace: `motion-lab` / `--ml-*`.)

- **Live Website**: https://hmkkaii.github.io/motion-lab/ (`components.html`, `studies.html`, `tokens.html`, `ai.html`)
- **Lightweight Catalog Index (~50 KB, Fetch First!)**: https://hmkkaii.github.io/motion-lab/catalog-index.json
- **Design System V1 Spec & Generated CSS**: https://hmkkaii.github.io/motion-lab/design-system/spec.json · https://hmkkaii.github.io/motion-lab/assets/css/tokens.generated.css
- **Complete Registry (Full Source JSON)**: https://hmkkaii.github.io/motion-lab/registry.json
- **LLM Index**: https://hmkkaii.github.io/motion-lab/llms.txt
- **Full Single-File Reference**: https://hmkkaii.github.io/motion-lab/llms-full.txt

---

## 1. Core Motion Tokens (Default Palette)

Include these semantic tokens in `:root` and reference them instead of arbitrary ad-hoc easings:

```css
:root {
  --ml-speed: 1;
  --duration-stagger: 40ms;
  --duration-micro: 80ms;
  --duration-quick: 150ms;
  --duration-fast: 250ms;
  --duration-medium: 350ms;
  --duration-slow: 400ms;
  --duration-very-slow: 500ms;

  --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);
  --ease-pop: cubic-bezier(0.34, 1.96, 0.64, 1);
  --ease-bounce-strong: cubic-bezier(0.34, 3.85, 0.64, 1);
  --ease-in-out: cubic-bezier(0.42, 0, 0.58, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
}
```

## 2. Five Engineering Rules

1. **Asymmetric Open / Close Timings**: Open surfaces at `250ms` (`--duration-fast`) and dismiss/close faster at `150ms` (`--duration-quick`) with subtler scale (`0.96–0.99`) so dismissing UI never blocks the user.
2. **Smooth-Out Default, Restrained Overshoot**: Use `--ease-smooth-out` for layout resizes, dialogs, menus, tabs, accordions, and view swaps. Reserve `--ease-bounce` / `--ease-pop` strictly for small tactile controls (segmented thumbs, like hearts, checkmarks, dial knobs).
3. **Mid-Flight Interrupt Safety**: Prefer CSS transitions over fixed JS animation loops when state can flip rapidly (tabs, accordions, popovers, card resize). Always clear pending `setTimeout` / `setInterval` handles and clean up `document` listeners or `ResizeObserver` on unmount.
4. **Reduced Motion Compliance**: Always include `@media (prefers-reduced-motion: reduce)` CSS guards **and** check `window.matchMedia("(prefers-reduced-motion: reduce)").matches` inside JS pointer-tracking or particle/timer effects.
5. **Zero Layout Jitter**: Apply `font-variant-numeric: tabular-nums` to all animated counters, timers, temperatures, and percentages. Use `grid-template-rows: 0fr -> 1fr` instead of hardcoded `max-height` hacks for accordions.

---

<!-- AUTO-GENERATED:CATALOG:START -->
## 3. Catalog Index (74 Live Building Blocks)

### 44 Motion Studies (`get_motion_spec(id)` via MCP or `registry.json`)
- **Surfaces**: `adaptive-card` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=adaptive-card), 300ms · smooth-out), `origin-menu` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=origin-menu), 250ms in / 150ms out), `scale-dialog` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=scale-dialog), 250ms in / 150ms out), `auto-grow-input` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=auto-grow-input), 180ms · scroll handoff), `edge-aware-anchor` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=edge-aware-anchor), 180ms · flip + shift + caret), `contextual-morph` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=contextual-morph), 220ms morph · 120ms fade), `responsive-preview-resize` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=responsive-preview-resize), 300ms · @container reflow), `content-replacement-continuity` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=content-replacement-continuity), 260ms · height bridge), `drop-intent` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=drop-intent), 160ms · dragDepth guard), `diff-hunk-resolve` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=diff-hunk-resolve), 260ms · height-bridged settle)
- **Navigation**: `sliding-tabs` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=sliding-tabs), 250ms · measured pill), `accordion-disclosure` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=accordion-disclosure), 250ms · 0fr ↔ 1fr), `page-transition` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=page-transition), 250ms · ±10px + 3px blur), `command-selection` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=command-selection), 0ms snap · intent arbiter), `code-focus-spotlight` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=code-focus-spotlight), 240ms · line aperture), `sidebar-rail-morph` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=sidebar-rail-morph), 240ms · 0px icon drift · 130ms peek), `tree-branch-disclosure` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=tree-branch-disclosure), 220ms · guide rails · subtree envelope)
- **Feedback**: `toast-stack` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=toast-stack), 350ms in · Hover/Tap fan-out), `validation-shake` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=validation-shake), 280ms shake · 3s auto-revert), `confirm-check` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=confirm-check), 500ms · 80ms stroke delay), `live-step-handoff` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=live-step-handoff), 220ms · scroll-anchor lock), `progress-continuity` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=progress-continuity), 140ms · zero fake %), `partial-batch-reconciliation` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=partial-batch-reconciliation), 240ms exit · atomic undo), `task-stack-aggregation` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=task-stack-aggregation), 280ms · single vessel · glyph handoff), `voice-activity-envelope` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=voice-activity-envelope), 35ms attack · 180ms release · gate)
- **Micro-Motion**: `spring-like` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=spring-like), 350ms pop · 600ms burst), `drum-counter` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=drum-counter), 520ms · 40ms stagger), `hover-cluster` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=hover-cluster), 320ms wave · 3D glare), `attachment-reflow` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=attachment-reflow), 240ms · FLIP reflow)
- **Text Motion**: `streaming-content-reveal` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=streaming-content-reveal), 85ms chunk · soft reveal), `caret-text-insertion` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=caret-text-insertion), 220ms splice · 1200ms wash · undo)
- **Scroll Motion**: `reading-anchor-preservation` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=reading-anchor-preservation), scroll-lock · jump pill), `viewport-restoration` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=viewport-restoration), scroll lock · target recenter), `sticky-section-handoff` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=sticky-section-handoff), scroll-linked · 0ms lag · 1:1 push)
- **Layout Motion**: `artifact-panel-transition` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=artifact-panel-transition), 280ms · split layout), `queue-reconciliation` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=queue-reconciliation), 260ms · 2D FLIP + in-place), `selection-mode-transition` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=selection-mode-transition), 220ms · 420ms hold / 8px cancel)
- **Micro Interaction**: `product-media-swap` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=product-media-swap), 240ms · decode-gated), `variant-availability` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=variant-availability), 240ms · strike-draw + detent), `selection-range-feedback` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=selection-range-feedback), 18ms/item · capped 140ms)
- **Spatial Motion**: `cart-spatial-handoff` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=cart-spatial-handoff), 380ms · quadratic Bezier), `sheet-snap-detents` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=sheet-snap-detents), 300ms · velocity snap · rubber-band), `drawer-backdrop-scale` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=drawer-backdrop-scale), 280ms · 1:1 scrub · modal vs non-modal), `drag-drop-placement` ([workbench](https://hmkkaii.github.io/motion-lab/study.html?id=drag-drop-placement), 520ms dwell · 3-zone · rollback)

### 30 Interactive UI Components (`get_component_code(id)` via MCP or `registry.json`)
- **Controls**: `pulse-climate` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=pulse-climate)), `luma-control` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=luma-control)), `optical-control` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=optical-control))
- **Cards**: `orbit-flight` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=orbit-flight)), `atlas-gallery` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=atlas-gallery)), `telemetry-matrix` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=telemetry-matrix)), `product-card` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=product-card), factory)
- **Media**: `tempo-audio` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=tempo-audio)), `shelf-books` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=shelf-books)), `media-inspector` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=media-inspector), factory)
- **Creative**: `chroma-mesh` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=chroma-mesh))
- **Productivity**: `focus-timer` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=focus-timer)), `relay-triage` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=relay-triage)), `smart-upload` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=smart-upload), factory), `multi-select-actions` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=multi-select-actions), factory)
- **Developer**: `forge-deploy` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=forge-deploy))
- **AI Interface**: `ai-composer` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=ai-composer), factory), `agent-execution` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=agent-execution), factory), `streaming-response` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=streaming-response), factory), `artifact-preview` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=artifact-preview), factory), `inline-diff-viewer` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=inline-diff-viewer), factory), `voice-dictation-bar` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=voice-dictation-bar), factory), `ai-context-picker` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=ai-context-picker), factory)
- **Navigation**: `command-palette` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=command-palette), factory), `resource-filter` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=resource-filter), factory), `morphing-sidebar` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=morphing-sidebar), factory), `file-tree-explorer` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=file-tree-explorer), factory)
- **Overlay**: `floating-toolbar` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=floating-toolbar), factory), `bottom-action-sheet` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=bottom-action-sheet), factory)
- **Feedback**: `dynamic-status` ([detail](https://hmkkaii.github.io/motion-lab/component.html?id=dynamic-status), factory)
<!-- AUTO-GENERATED:CATALOG:END -->

---

## 4. Design System V1 (Three-Tier `--ml-*` Tokens & 18 Primitives)

When creating or extending UI in K motion (`motion-lab`) or adopting its editorial studio design language:
- **Published HTTP Endpoints (no repo clone required)**:
  - Tokens CSS: `https://hmkkaii.github.io/motion-lab/assets/css/tokens.generated.css`
  - Primitives CSS & JS: `https://hmkkaii.github.io/motion-lab/assets/css/primitives.css` · `https://hmkkaii.github.io/motion-lab/assets/js/primitives.js`
  - Structured Spec & SSOT JSON: `https://hmkkaii.github.io/motion-lab/design-system/spec.json` · `https://hmkkaii.github.io/motion-lab/design-system/tokens.json`
- **18 Reusable Primitives** (CSS class prefix **`.ml-p-*`**, e.g. `.ml-p-btn`, `.ml-p-btn--sm`, `.ml-p-btn--ghost`, `.ml-p-input`, `.ml-p-slider`, `.ml-p-select`): `button`, `icon-button`, `input`, `search-input`, `slider`, `toggle`, `checkbox`, `radio`, `segmented-control`, `select`, `badge`, `tooltip`, `popover`, `dialog`, `card-surface`, `divider`, `progress`, `skeleton`. These are foundational building blocks and do **not** count toward the 30 showcase UI Components.
- **Two UI Domains**:
  - **System UI** (navigation, galleries, toolbars, workbenches): strictly reuse `--ml-*` Semantic/Component tokens and Primitives.
  - **Expressive UI** (original showcase widgets, motion studies, editorial art plates): free to vary palette, geometry, material, and typography via documented local tokens (`/* @ml-local-token: <design rationale> */`).
- **Local Repo Maintenance**: `python3 scripts/build-design-system.py` regenerates CSS/spec; `python3 scripts/audit-design-system.py` verifies contrast and zero undefined tokens.

## 5. How to Retrieve Exact Code & Design Tokens

- **Fast Discovery First (Always avoid blindly downloading the full multi-MB `registry.json` just to browse)**:
  - Fetch `https://hmkkaii.github.io/motion-lab/catalog-index.json` (~50 KB) or call MCP `list_components` / `list_motions` to pick exact asset IDs, `sourceFile`, `cssFile`, `presentationMode`, and `hasFactory`.
- **Two Component Integration Contracts**:
  1. **`hasFactory: true` (18 production components, tagged `factory` in Section 3)**: Load `tokens.generated.css`, the component's `cssFile`, and `sourceFile` directly (or retrieve full untruncated `js` & `css` via MCP `get_component_code(id)` / `registry.json`), then mount via `window.MotionLab*.create(container, config)`. Check `integrationGuide` inside `registry.json` for exact callbacks and `destroy()`.
  2. **`hasFactory: false` (12 compact/showcase components such as `luma-control`, `pulse-climate`, `optical-control`)**: Either export a 100% self-contained single-file HTML from `component.html?id=<slug>` (**复制独立 HTML**), or load `assets/js/components/registry.js` + `assets/js/primitives.js` + `assets/css/components.css` + `sourceFile` and mount via `window.MotionLabComponents.mountComponent(id, container, { mode: "preview" })`.
- **With Motion Lab MCP connected (`mcp/motion-lab-mcp.py` or `mcp/motion-lab-mcp.mjs` — identical 8-tool / 4-resource parity over official MCP stdio NDJSON)**:
  - Core motion & component tools (5): `list_motions`, `get_motion_spec`, `list_components`, `get_component_code`, `get_easing_tokens`.
  - Design System V1 tools (3): `get_design_system(section?)`, `lookup_design_tokens(category?, query?)`, `get_primitive_spec(id?)`.
  - Resources (4): `motion-lab://registry`, `motion-lab://tokens`, `motion-lab://llms`, `motion-lab://design-system`.
- **Without MCP (HTTP Only)**: Fetch `catalog-index.json` first to locate `sourceFile` / `cssFile` URLs directly (or fetch `registry.json` for complete untruncated source), and preserve easing curves, asymmetric durations, ARIA attributes, and `@media (prefers-reduced-motion: reduce)` guards.
