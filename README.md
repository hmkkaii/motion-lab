# K motion (`motion-lab` v3.0.0)

[![Version: 3.0.0](https://img.shields.io/badge/Version-3.0.0-111111.svg)](https://hmkkaii.github.io/motion-lab/) [![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE) [![Zero Dependency](https://img.shields.io/badge/Dependencies-0-brightgreen.svg)](#why-k-motion) [![MCP & Skill Ready](https://img.shields.io/badge/MCP%20%26%20Skill-Ready-7c6cff.svg)](https://hmkkaii.github.io/motion-lab/ai.html)

**K motion** (technical repository, URL slug, and MCP package: `motion-lab`) is a zero-dependency interactive UI component library and motion mechanics lab built with semantic HTML, CSS custom properties, and Vanilla JavaScript.

Every piece can be tried live in the browser, tuned in real time, exported as a standalone single-file HTML/CSS/JS snippet, or integrated directly by AI coding agents via `catalog-index.json`, `registry.json`, `SKILL.md`, and zero-dependency Python / Node MCP servers.

- **Live Website**: https://hmkkaii.github.io/motion-lab/
- **30 Interactive UI Components**: https://hmkkaii.github.io/motion-lab/components.html
- **44 Motion Studies Workbench**: https://hmkkaii.github.io/motion-lab/studies.html
- **Design System & Curve Lab (249 Tokens · 18 Primitives)**: https://hmkkaii.github.io/motion-lab/tokens.html
- **AI Skill & MCP Setup Guide**: https://hmkkaii.github.io/motion-lab/ai.html
- **About & Attribution**: https://hmkkaii.github.io/motion-lab/about.html
- **GitHub Repository**: https://github.com/hmkkaii/motion-lab

[![K motion v3.0.0 — Interactive Home & Live Components](assets/preview.png)](https://hmkkaii.github.io/motion-lab/)

[![K motion v3.0.0 — 30 Interactive UI Components Gallery](assets/preview-components.png)](https://hmkkaii.github.io/motion-lab/components.html)

---

## Why K motion

- **Real, interactive craft instead of static GIFs**: All **74 live blocks** (30 UI Components + 44 Motion Studies) respond to pointer drags, keyboard focus, rapid mid-flight interruption, slow-motion inspection (`1× / 0.5× / 0.25×`), light/dark themes, and `prefers-reduced-motion`.
- **Zero framework or bundler lock-in**: Pure HTML, CSS custom properties (`--ml-*`), and Vanilla JS. Drop any piece into React, Vue, Svelte, Astro, or plain HTML without runtime dependencies.
- **Complete product context, not isolated widgets**: Complex components (`Product Card`, `Inline Diff Viewer`, `AI Composer`, `Artifact Preview`, `File Tree Explorer`, `Voice Dictation Bar`, `AI Context Picker`) ship both standalone and full workspace context modes, with clean `create()` / `destroy()` lifecycle hooks.
- **Built for AI coding workflows**: Machine-readable indexes (`catalog-index.json` ~50 KB for fast discovery, `registry.json` for full verbatim source), one-click **Copy AI Prompt**, an installable `SKILL.md`, and identical Python 3 / Node.js stdio MCP servers (8 tools, 4 resources).

---

## What's Included (V3.0.0 Frozen Baseline)

| Asset Layer | Count | Live Entry / Machine Endpoint |
| :--- | :---: | :--- |
| **Interactive UI Components** | **30** | [components.html](https://hmkkaii.github.io/motion-lab/components.html) · `assets/js/components/` |
| **Interactive Motion Studies** | **44** | [studies.html](https://hmkkaii.github.io/motion-lab/studies.html) · `assets/js/studies/` |
| **Total Live Interactive Blocks** | **74** | [catalog-index.json](https://hmkkaii.github.io/motion-lab/catalog-index.json) (~50 KB) |
| **Three-Tier `--ml-*` Design Tokens** | **249** | [tokens.html](https://hmkkaii.github.io/motion-lab/tokens.html) · `design-system/tokens.json` |
| **Zero-Dependency UI Primitives** | **18** | `assets/css/primitives.css` · `assets/js/primitives.js` |
| **MCP Tools / Resources** | **8 / 4** | `mcp/motion-lab-mcp.py` · `mcp/motion-lab-mcp.mjs` |

### 30 Interactive UI Components (`component.html?id=<slug>`)
- **AI Interface (7)**: `ai-composer`, `agent-execution`, `streaming-response`, `artifact-preview`, `inline-diff-viewer`, `voice-dictation-bar`, `ai-context-picker`
- **Cards (4)**: `orbit-flight`, `atlas-gallery`, `telemetry-matrix`, `product-card`
- **Controls (3)**: `pulse-climate`, `luma-control`, `optical-control`
- **Navigation (4)**: `command-palette`, `resource-filter`, `morphing-sidebar`, `file-tree-explorer`
- **Productivity (4)**: `focus-timer`, `relay-triage`, `smart-upload`, `multi-select-actions`
- **Media (3)**: `tempo-audio`, `shelf-books`, `media-inspector`
- **Overlay (2)**: `floating-toolbar`, `bottom-action-sheet`
- **Creative (1)**: `chroma-mesh`
- **Developer (1)**: `forge-deploy`
- **Feedback (1)**: `dynamic-status`

### 44 Interactive Motion Studies (`study.html?id=<slug>`)
- **Surfaces (10)**: `adaptive-card`, `origin-menu`, `scale-dialog`, `auto-grow-input`, `edge-aware-anchor`, `contextual-morph`, `responsive-preview-resize`, `content-replacement-continuity`, `drop-intent`, `diff-hunk-resolve`
- **Feedback (8)**: `toast-stack`, `validation-shake`, `confirm-check`, `live-step-handoff`, `progress-continuity`, `partial-batch-reconciliation`, `task-stack-aggregation`, `voice-activity-envelope`
- **Navigation (7)**: `sliding-tabs`, `accordion-disclosure`, `page-transition`, `command-selection`, `code-focus-spotlight`, `sidebar-rail-morph`, `tree-branch-disclosure`
- **Micro-Motion (4)**: `spring-like`, `drum-counter`, `hover-cluster`, `attachment-reflow`
- **Spatial Motion (4)**: `cart-spatial-handoff`, `sheet-snap-detents`, `drawer-backdrop-scale`, `drag-drop-placement`
- **Scroll Motion (3)**: `reading-anchor-preservation`, `viewport-restoration`, `sticky-section-handoff`
- **Layout Motion (3)**: `artifact-panel-transition`, `queue-reconciliation`, `selection-mode-transition`
- **Micro Interaction (3)**: `product-media-swap`, `variant-availability`, `selection-range-feedback`
- **Text Motion (2)**: `streaming-content-reveal`, `caret-text-insertion`

---

## How to Try Live & Grab a Single Component

1. **Try live online**: Open https://hmkkaii.github.io/motion-lab/ to interact with featured components directly, or browse [Components](https://hmkkaii.github.io/motion-lab/components.html) and [Motion Studies](https://hmkkaii.github.io/motion-lab/studies.html).
2. **Tune parameters**: Open any detail page (for example, [Luma Control](https://hmkkaii.github.io/motion-lab/component.html?id=luma-control) or [Sheet Snap Detents](https://hmkkaii.github.io/motion-lab/study.html?id=sheet-snap-detents)), adjust timing, physics, or variant sliders, and inspect Reduced Motion behavior.
3. **Export standalone code**: Click **获取源码 / 复制独立 HTML** to copy or download a completely self-contained HTML file (no external CDN requests, offline runnable) — or pull the modular files directly from `assets/css/tokens.generated.css`, `assets/css/components/<slug>.css`, and `assets/js/components/<slug>.js`.

---

## Use with AI Coding Agents (Claude Code, Cursor, Codex, Antigravity)

### 1. One-Click Copy AI Prompt (No Setup)
On any component or study page, click **复制 AI 指令** to copy a structured prompt containing the live URL, asset paths, `:root` `--ml-*` token fallbacks, current parameters, and integration contract, then paste directly into your AI coding tool.

### 2. Direct Machine-Readable Web Endpoints
Point any web-enabled AI agent to the lightweight index first (~50 KB), then fetch full source only for selected slugs:
- Lightweight catalog index (~50 KB): https://hmkkaii.github.io/motion-lab/catalog-index.json
- LLM overview (`llms.txt`): https://hmkkaii.github.io/motion-lab/llms.txt
- Complete verbatim source registry (`registry.json`): https://hmkkaii.github.io/motion-lab/registry.json
- Design System spec (`design-system/spec.json`): https://hmkkaii.github.io/motion-lab/design-system/spec.json

Example prompt:
> Read `https://hmkkaii.github.io/motion-lab/catalog-index.json` and `https://hmkkaii.github.io/motion-lab/llms.txt`, then integrate `luma-control` and `sheet-snap-detents` into my page using K motion's `--ml-*` tokens and `prefers-reduced-motion` guards.

### 3. Install the Agent Skill (`SKILL.md`)
```bash
git clone https://github.com/hmkkaii/motion-lab.git ~/motion-lab

# Claude Code
mkdir -p ~/.claude/skills/motion-lab
cp ~/motion-lab/skills/motion-lab/SKILL.md ~/.claude/skills/motion-lab/SKILL.md

# Codex CLI
mkdir -p ~/.codex/skills/motion-lab
cp ~/motion-lab/skills/motion-lab/SKILL.md ~/.codex/skills/motion-lab/SKILL.md
```

### 4. Connect the Zero-Dependency MCP Server (Python 3 or Node.js ≥ 18)
Both stdio MCP servers expose identical **8 tools** and **4 resources** over official MCP Newline-Delimited JSON (NDJSON, JSON-RPC 2.0) with `Content-Length` fallback and automatic GitHub Pages remote fallback:
- Python 3 (zero `pip install`): `mcp/motion-lab-mcp.py`
- Node.js ≥ 18 (zero `npm install`): `mcp/motion-lab-mcp.mjs`

**Claude Code:**
```bash
claude mcp add motion-lab -- python3 ~/motion-lab/mcp/motion-lab-mcp.py
# Or with Node.js >= 18:
# claude mcp add motion-lab -- node ~/motion-lab/mcp/motion-lab-mcp.mjs
```

**Cursor (`.cursor/mcp.json`):**
```json
{
  "mcpServers": {
    "motion-lab": {
      "command": "python3",
      "args": ["/ABSOLUTE/PATH/TO/motion-lab/mcp/motion-lab-mcp.py"]
    }
  }
}
```

**Codex CLI (`~/.codex/config.toml`):**
```toml
[mcp_servers.motion-lab]
command = "python3"
args = ["/ABSOLUTE/PATH/TO/motion-lab/mcp/motion-lab-mcp.py"]
```

**Exposed MCP Tools (8) & Resources (4):**
- Tools: `list_motions`, `get_motion_spec`, `list_components`, `get_component_code`, `get_easing_tokens`, `get_design_system`, `lookup_design_tokens`, `get_primitive_spec`
- Resources: `motion-lab://registry`, `motion-lab://tokens`, `motion-lab://llms`, `motion-lab://design-system`

---

## Local Development & Verification

No build step or package install is required to run the site locally. Clone the repository and start any static HTTP server from the repository root:

```bash
git clone https://github.com/hmkkaii/motion-lab.git
cd motion-lab
python3 -m http.server 8780
```

To verify build determinism and Design System token compliance locally:

```bash
python3 scripts/build-registry.py --check
python3 scripts/build-design-system.py --check
python3 scripts/audit-design-system.py
```

*(Note: `motion-lab` is retained as the repository name, GitHub Pages subpath `/motion-lab/`, CSS namespace `--ml-*`, and MCP package identifier so all existing links, Skill paths, and MCP configs remain 100% compatible under the **K motion** public brand.)*

---

## License & Usage Boundaries

- **Original K motion (`motion-lab`) source code and original project media** are licensed under the [MIT License](LICENSE).
- **Third-party open-source attributions & usage limits** — including Transitions.dev free motion principles (do not redistribute Transitions.dev as a competing transitions pack or copy its brand/Pro assets) and self-hosted SIL OFL 1.1 fonts (`Inter`, `Roboto Mono`) — are documented in [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) and [about.html](https://hmkkaii.github.io/motion-lab/about.html).
