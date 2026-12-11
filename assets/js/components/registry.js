/* Motion Lab — Lightweight Modular UI Components Registry, Lifecycle & Standalone Code Exporter */
(function () {
  "use strict";

  const EASINGS = window.MOTION_EASINGS || [
    { name: "Smooth Out (Primary)", value: "cubic-bezier(0.22, 1, 0.36, 1)" },
    { name: "Bounce Pop", value: "cubic-bezier(0.34, 1.36, 0.64, 1)" },
    { name: "Like Overshoot", value: "cubic-bezier(0.34, 1.96, 0.64, 1)" },
    { name: "Strong Spring Return", value: "cubic-bezier(0.34, 3.85, 0.64, 1)" },
    { name: "Ease In-Out", value: "cubic-bezier(0.42, 0, 0.58, 1)" },
    { name: "Sharp Ease Out", value: "cubic-bezier(0, 0, 0.2, 1)" }
  ];

  const components = [];
  const byId = new Map();

  function register(def) {
    if (!def || !def.id || typeof def.mount !== "function") {
      throw new Error("MotionLabComponents.register requires { id, mount }");
    }
    const idx = components.findIndex((c) => c.id === def.id);
    if (idx !== -1) components[idx] = def;
    else components.push(def);
    byId.set(def.id, def);
    window.MOTION_COMPONENTS = components;
  }

  function getDefaultParams(def) {
    const out = {};
    (def.controls || []).forEach((c) => {
      out[c.key] = c.value;
    });
    return out;
  }

  function formatParamValue(ctrl, val) {
    if (ctrl.type === "range" && ctrl.unit) return `${val}${ctrl.unit}`;
    return String(val);
  }

  function buildFullStandaloneHtml(def, parts, darkBg) {
    const title = def.title || def.id;
    const bg = darkBg ? "#0e1014" : "#f6f5f1";
    const ink = darkBg ? "#f3f4f6" : "#14161a";
    return [
      "<!DOCTYPE html>",
      '<html lang="en">',
      "<head>",
      '  <meta charset="UTF-8" />',
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      `  <title>${title} — Standalone Demo</title>`,
      "  <style>",
      "    *, *::before, *::after { box-sizing: border-box; }",
      `    body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px; background: ${bg}; color: ${ink}; font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }`,
      "    :focus-visible { outline: 2px solid #2257f2; outline-offset: 2px; }",
      "    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }",
      parts.css,
      "  </style>",
      "</head>",
      "<body>",
      parts.html,
      "  <script>",
      parts.js,
      "  </script>",
      "</body>",
      "</html>"
    ].join("\n");
  }

  function getExportBundle(def, params) {
    const merged = Object.assign(getDefaultParams(def), params || {});
    const parts = typeof def.getExportCode === "function"
      ? def.getExportCode(merged)
      : { html: "", css: "", js: "" };
    return {
      html: parts.html || "",
      css: parts.css || "",
      js: parts.js || "",
      fullHtml: buildFullStandaloneHtml(def, parts, Boolean(def.darkStandaloneBg))
    };
  }

  const PUBLIC_BASE_URL = "https://hmkkaii.github.io/motion-lab";
  const SHARED_COMPONENT_CSS_IDS = new Set([
    "pulse-climate",
    "orbit-flight",
    "tempo-audio",
    "chroma-mesh",
    "focus-timer",
    "forge-deploy",
    "shelf-books",
    "relay-triage",
    "luma-control",
    "atlas-gallery"
  ]);

  const TOKEN_FALLBACK_CSS = [
    ":root {",
    '  --ml-font-sans: "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;',
    '  --ml-font-mono: "Roboto Mono", ui-monospace, SFMono-Regular, Menlo, monospace;',
    "  --ml-color-bg: #f6f5f1; --ml-color-surface: #ffffff; --ml-color-surface-subtle: #efeee8; --ml-color-stage-bg: #faf9f6;",
    "  --ml-color-border: rgba(20, 22, 26, 0.12); --ml-color-border-strong: rgba(20, 22, 26, 0.22);",
    "  --ml-color-text: #14161a; --ml-color-text-secondary: #4b505b; --ml-color-text-muted: #5f6572;",
    "  --ml-color-accent: #2257f2; --ml-color-accent-hover: #1a47d1; --ml-color-accent-soft: rgba(34, 87, 242, 0.10); --ml-color-accent-contrast: #ffffff;",
    "  --ml-color-success: #0a7c56; --ml-color-warning: #a15307; --ml-color-error: #c81e1e; --ml-color-focus: #2257f2;",
    "  --ml-r-4: 4px; --ml-r-8: 8px; --ml-r-12: 12px; --ml-r-16: 16px; --ml-r-20: 20px; --ml-r-24: 24px; --ml-r-full: 9999px;",
    "  --ml-dur-instant: 80ms; --ml-dur-quick: 150ms; --ml-dur-base: 250ms; --ml-dur-slow: 420ms;",
    "  --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --ml-ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);",
    "}",
    'html[data-theme="dark"], [data-ml-theme="dark"] {',
    "  --ml-color-bg: #0e1014; --ml-color-surface: #161920; --ml-color-surface-subtle: #1e222b; --ml-color-elevated: #252a36; --ml-color-stage-bg: #12151b;",
    "  --ml-color-border: rgba(255, 255, 255, 0.12); --ml-color-border-strong: rgba(255, 255, 255, 0.24);",
    "  --ml-color-text: #f3f4f6; --ml-color-text-secondary: #b0b6c3; --ml-color-text-muted: #8f96a6;",
    "  --ml-color-accent: #5e8bff; --ml-color-accent-hover: #7aa0ff; --ml-color-accent-soft: rgba(94, 139, 255, 0.16); --ml-color-accent-contrast: #0b0e14;",
    "  --ml-color-success: #34d399; --ml-color-warning: #f5b041; --ml-color-error: #f87171; --ml-color-focus: #7aa0ff;",
    "}"
  ].join("\n");

  function resolveComponentCssFile(def) {
    if (def && def.cssFile) return def.cssFile;
    if (def && SHARED_COMPONENT_CSS_IDS.has(def.id)) return "assets/css/components.css";
    return `assets/css/components/${def.id}.css`;
  }

  function buildAiPrompt(def, params, stateSummary) {
    const merged = Object.assign(getDefaultParams(def), params || {});
    const paramLines = (def.controls || []).map((c) => {
      const val = merged[c.key] !== undefined ? merged[c.key] : c.value;
      return `- ${c.label} (${c.key}): ${formatParamValue(c, val)}`;
    });
    const notes = def.designNotes || {};
    const deps = def.designDependencies || null;
    const ig = def.integrationGuide || null;
    const statesList = (notes.states || []).map((s) => `- ${s}`).join("\n");
    const a11yList = (notes.accessibility || []).map((a) => `- ${a}`).join("\n");
    const decisionsList = (notes.decisions || []).map((d) => `- ${d}`).join("\n");
    const detailUrl = `${PUBLIC_BASE_URL}/component.html?id=${encodeURIComponent(def.id)}`;
    const cssFile = resolveComponentCssFile(def);
    const sourceFile = def.sourceFile || `assets/js/components/${def.id}.js`;
    const usesPrimitivesCss = def.id === "relay-triage";
    const usesPrimitivesJs = Boolean(
      def.id === "luma-control" ||
      (deps && Array.isArray(deps.runtimeDependencies) && deps.runtimeDependencies.some((r) => String(r).includes("primitives.js")))
    );

    const refBlock = [
      "Reference & Machine-Readable Endpoints (K motion / motion-lab):",
      `- Component ID: ${def.id}`,
      `- Detail Playground: ${detailUrl}`,
      `- Catalog Index JSON: ${PUBLIC_BASE_URL}/catalog-index.json`,
      `- Registry JSON: ${PUBLIC_BASE_URL}/registry.json`,
      `- Design System Spec: ${PUBLIC_BASE_URL}/design-system/spec.json`,
      `- Generated Tokens CSS: ${PUBLIC_BASE_URL}/assets/css/tokens.generated.css`,
      `- Component CSS: ${cssFile}`,
      `- Component JS: ${sourceFile}`,
      `- MCP tool: get_component_code({ "id": "${def.id}" })`,
      `- Agent Index (llms.txt): ${PUBLIC_BASE_URL}/llms.txt`,
      `- Zero-Dependency Export: Click "复制独立 HTML" on the detail page (${detailUrl}) for a 100% offline, zero-dependency single-file HTML.`
    ].join("\n");

    const assetTags = [
      `<link rel="stylesheet" href="${PUBLIC_BASE_URL}/assets/css/tokens.generated.css" />`,
      usesPrimitivesCss ? `<link rel="stylesheet" href="${PUBLIC_BASE_URL}/assets/css/primitives.css" />` : "",
      `<link rel="stylesheet" href="${PUBLIC_BASE_URL}/${cssFile}" />`,
      usesPrimitivesJs ? `<script src="${PUBLIC_BASE_URL}/assets/js/primitives.js"></script>` : "",
      `<script src="${PUBLIC_BASE_URL}/${sourceFile}"></script>`
    ].filter(Boolean);

    const assetBlock = [
      "\nRequired Assets (load before host snippet; or swap with local repo paths):",
      "```html",
      assetTags.join("\n"),
      "```",
      "\nDesign System V1 CSS Token Fallback (Light & Dark — use verbatim when offline):",
      "```css",
      TOKEN_FALLBACK_CSS,
      "```"
    ].join("\n");

    const depsBlock = deps ? [
      "\nDesign Asset Dependencies:",
      deps.primitives && deps.primitives.length ? `- Primitives: ${deps.primitives.join("; ")}` : "",
      deps.semanticTokens && deps.semanticTokens.length ? `- Semantic Tokens: ${deps.semanticTokens.join(", ")}` : "",
      deps.localTokens && deps.localTokens.length ? `- Local Expressive Tokens: ${deps.localTokens.join("; ")}` : "",
      deps.runtimeDependencies && deps.runtimeDependencies.length ? `- Runtime Dependencies: ${deps.runtimeDependencies.join("; ")}` : ""
    ].filter(Boolean).join("\n") : "";
    const hostSnippetBlock = ig && ig.hostSnippet ? [
      "\nHost Integration:",
      ig.summary ? `- Summary: ${ig.summary}` : "",
      "- Host Integration Snippet:",
      "```js",
      String(ig.hostSnippet).trim(),
      "```"
    ].filter(Boolean).join("\n") : "";

    return [
      `Build or integrate K motion (motion-lab) component "${def.title}" (Component ID: ${def.id} · ${def.category}).`,
      "",
      refBlock,
      "",
      `Problem & Goal: ${notes.problem || def.tagline}`,
      `Summary: ${def.tagline}`,
      `User Triggers: ${def.triggers}`,
      stateSummary ? `Current Interactive State: ${stateSummary}` : "",
      "",
      "Active Motion & Configuration Parameters:",
      paramLines.length ? paramLines.join("\n") : `- Tokens: ${def.tokens}`,
      "",
      `Motion Principle: ${notes.motionPrinciple || def.tokens}`,
      statesList ? `\nInteractive States to Support:\n${statesList}` : "",
      decisionsList ? `\nKey Design Decisions:\n${decisionsList}` : "",
      a11yList ? `\nAccessibility & Keyboard Requirements:\n${a11yList}` : "",
      depsBlock,
      assetBlock,
      hostSnippetBlock,
      "",
      "Implementation Guidelines:",
      "- Keep zero layout shift (use tabular-nums on animated figures and overflow: clip on rounded cards).",
      "- Respect @media (prefers-reduced-motion: reduce) in both CSS and JS.",
      "- Support clean unmount/cleanup of any intervals, timeouts, and listeners.",
      "- Adapt cleanly to my project's stack (Vanilla HTML/CSS/JS, React, Vue, or Svelte) without requiring external animation libraries."
    ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === "")).join("\n");
  }

  function mountComponent(id, container, opts) {
    const def = byId.get(id);
    if (!def) {
      container.textContent = "";
      const empty = document.createElement("div");
      empty.style.fontSize = "13px";
      empty.style.color = "var(--ml-ink-muted)";
      empty.textContent = `Unknown component: ${String(id == null ? "" : id)}`;
      container.appendChild(empty);
      return {
        setParam() {},
        getParams: () => ({}),
        getStateSummary: () => "",
        reset() {},
        replay() {},
        setPaused() {},
        destroy() {
          if (container) container.innerHTML = "";
        }
      };
    }

    const options = opts || {};
    const onStateChange = typeof options.onStateChange === "function" ? options.onStateChange : function () {};
    const onParamSync = typeof options.onParamSync === "function" ? options.onParamSync : null;
    const cleanups = [];
    const timers = new Set();
    const intervals = new Set();
    const params = Object.assign(getDefaultParams(def), options.initialParams || {});
    let paused = false;
    let destroyed = false;

    container.innerHTML = "";

    const ctx = {
      params,
      emitState(summary) {
        if (destroyed) return;
        onStateChange(summary);
      },
      syncParam(key, val) {
        if (destroyed) return;
        params[key] = val;
        if (onParamSync) onParamSync(key, val);
      },
      isReducedMotion() {
        if (window.MotionLabApp && typeof window.MotionLabApp.isReducedMotion === "function") {
          return window.MotionLabApp.isReducedMotion(container);
        }
        return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      },
      isPaused: () => paused,
      onCleanup(fn) {
        if (typeof fn === "function") cleanups.push(fn);
      },
      setTimeout(fn, ms) {
        if (destroyed) return 0;
        const t = window.setTimeout(() => {
          timers.delete(t);
          if (!destroyed) fn();
        }, ms);
        timers.add(t);
        return t;
      },
      clearTimeout(t) {
        window.clearTimeout(t);
        timers.delete(t);
      },
      setInterval(fn, ms) {
        if (destroyed) return 0;
        const i = window.setInterval(() => {
          if (destroyed) {
            window.clearInterval(i);
            intervals.delete(i);
            return;
          }
          fn();
        }, ms);
        intervals.add(i);
        return i;
      },
      clearInterval(i) {
        window.clearInterval(i);
        intervals.delete(i);
      }
    };

    let api = {};
    if (options.mode === "context" && typeof def.mountContext === "function") {
      api = def.mountContext(container, ctx) || {};
    } else if (options.mode === "gallery" && typeof def.mountGallery === "function") {
      api = def.mountGallery(container, ctx) || {};
    } else {
      api = def.mount(container, ctx) || {};
    }

    return {
      def,
      getParams: () => Object.assign({}, params),
      getStateSummary() {
        if (destroyed) return "";
        return typeof api.getStateSummary === "function" ? api.getStateSummary() : "";
      },
      setParam(key, val) {
        if (destroyed) return;
        params[key] = val;
        if (typeof api.setParam === "function") api.setParam(key, val);
      },
      reset() {
        if (destroyed) return;
        paused = false;
        if (typeof api.reset === "function") api.reset();
      },
      replay() {
        if (destroyed) return;
        if (typeof api.replay === "function") api.replay();
      },
      setPaused(next) {
        if (destroyed) return;
        paused = Boolean(next);
        if (typeof api.setPaused === "function") api.setPaused(paused);
      },
      isPaused: () => paused,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        timers.forEach((t) => window.clearTimeout(t));
        timers.clear();
        intervals.forEach((i) => window.clearInterval(i));
        intervals.clear();
        if (typeof api.destroy === "function") {
          try { api.destroy(); } catch (_) {}
        }
        cleanups.forEach((fn) => {
          try { fn(); } catch (_) {}
        });
        cleanups.length = 0;
        if (container) {
          container.innerHTML = "";
        }
      }
    };
  }

  window.MOTION_COMPONENTS = components;
  window.MotionLabComponents = {
    EASINGS,
    register,
    getAll: () => components,
    getById: (id) => byId.get(id) || null,
    getDefaultParams,
    getExportBundle,
    buildAiPrompt,
    mountComponent
  };
  window.MotionLabComponentsRuntime = { mountComponent };
})();
