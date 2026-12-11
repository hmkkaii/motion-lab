/*
 * Motion Lab Studies — Phase 08C Workspace & Voice Motion Studies (#41–#44)
 *   41. tree-branch-disclosure (Navigation)
 *   42. drag-drop-placement (Spatial Motion)
 *   43. voice-activity-envelope (Feedback)
 *   44. caret-text-insertion (Text Motion)
 */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, lo, hi) {
    return Math.min(hi, Math.max(lo, val));
  }

  function escHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function readCssNumber(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    if (!raw) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function readCssString(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    return raw || fallback;
  }

  function getDurationFactor(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  function isReducedMotion(el, ctx) {
    if (ctx && typeof ctx.isReducedMotion === "function" && ctx.isReducedMotion()) return true;
    if (el && el.closest && (el.closest(".ml-reduced-motion") || el.closest('[data-reduced-motion="true"]'))) {
      return true;
    }
    if (document.documentElement.getAttribute("data-reduced-motion") === "true") return true;
    return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function scaledMs(el, ctx, ms) {
    if (isReducedMotion(el, ctx)) return 0;
    return Math.round(ms * getDurationFactor(el));
  }

  function cssEscape(str) {
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(str);
    return String(str).replace(/["\\]/g, "\\$&");
  }

  function svgChevron() {
    return '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  }

  function svgFolder() {
    return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4.5A1.5 1.5 0 0 1 3.5 3h2.6c.4 0 .78.17 1.04.46L8.2 4.6h4.3A1.5 1.5 0 0 1 14 6.1v5.4A1.5 1.5 0 0 1 12.5 13h-9A1.5 1.5 0 0 1 2 11.5v-7Z"/></svg>';
  }

  function svgFile() {
    return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 2.5h5.2L12.5 5.8V13a.8.8 0 0 1-.8.8H4a.8.8 0 0 1-.8-.8V3.3a.8.8 0 0 1 .8-.8Z"/><path d="M9 2.5v3.5h3.5"/></svg>';
  }

  function svgLock() {
    return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7"/></svg>';
  }

  function svgGrip() {
    return '<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor"><circle cx="5.5" cy="4.2" r="1.15"/><circle cx="10.5" cy="4.2" r="1.15"/><circle cx="5.5" cy="8" r="1.15"/><circle cx="10.5" cy="8" r="1.15"/><circle cx="5.5" cy="11.8" r="1.15"/><circle cx="10.5" cy="11.8" r="1.15"/></svg>';
  }

  function svgMic() {
    return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="2" width="5" height="7.5" rx="2.5"/><path d="M3.2 7.8a4.8 4.8 0 0 0 9.6 0"/><path d="M8 12.6V14.5"/></svg>';
  }

  /* ==========================================================================
   * 41. Tree Branch Disclosure (Navigation)
   * ========================================================================== */
  reg.register({
    id: "tree-branch-disclosure",
    title: "Tree Branch Disclosure",
    category: "Navigation",
    tagline: "Multi-depth tree disclosure with active ancestor guide-rail illumination, preserved subtree single-envelope height recovery, subtle child stagger, and left-arrow parent-jump arrival feedback.",
    specLabel: "220ms · guide rails · subtree envelope",
    hint: "Click folders, traverse with arrow keys (↑↓←→), jump back to a parent folder with ←, or trigger Rapid Interrupt mid-animation.",
    triggers: "Toggle Branch · Focus Depth · Parent Jump ← · Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--tbr-dur", label: "Disclosure Duration", type: "range", min: 140, max: 360, step: 10, unit: "ms", value: 220 },
      { key: "--tbr-stagger", label: "Child Stagger", type: "range", min: 0, max: 30, step: 2, unit: "ms", value: 12 },
      { key: "--tbr-indent", label: "Depth Indent", type: "range", min: 12, max: 24, step: 2, unit: "px", value: 18 },
      { key: "--tbr-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Distinct from single-level accordion disclosure: preserves nested folder expansion states when an ancestor collapses and re-expands the entire preserved subtree as one measured pixel-height envelope with live mid-flight height capture for zero-jump interruption. Selecting any deep node illuminates only its active ancestor depth rails while gently dimming unrelated sibling rails, and pressing ArrowLeft on a leaf or collapsed node jumps focus to its parent with a restrained arrival pulse.",
    useWhen: [
      "IDE, documentation, or AI workspace file trees with 2-4+ nested folder levels where users switch frequently between deep files and parent directories",
      "Sidebars that must preserve nested subtree expansion states across parent collapse/re-expand cycles without double-height jitter"
    ],
    avoidWhen: [
      "Flat single-level FAQ lists or settings drawers with no nested hierarchy or depth rails (use accordion-disclosure instead)",
      "Large virtualized trees with thousands of visible rows where per-row stagger or DOM height measurement would hurt scroll performance"
    ],
    scenarios: [
      "Collapsing specs/ while tokens/ stays expanded, then re-expanding specs/ to restore the entire nested subtree in a single smooth height envelope",
      "Moving focus between specs/tokens/surface.md and components/file-tree.ts so only the focused node's ancestor depth rails softly illuminate",
      "Pressing ArrowLeft from surface.md to jump up to tokens/ with a crisp arrival locator pulse, or interrupting specs/ mid-collapse with Rapid Interrupt"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--tbr-dur"]) || 220, 140, 360);
      const stagger = clamp(parseFloat(p["--tbr-stagger"]) || 12, 0, 30);
      const indent = clamp(parseFloat(p["--tbr-indent"]) || 18, 12, 24);
      const ease = String(p["--tbr-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="tbr-wrap" id="tbr">
  <div class="tbr-panel">
    <div class="tbr-head"><span>workspace / project-tree</span><span>↑ ↓ ← →</span></div>
    <div class="tbr-tree" id="tbr-tree" role="tree" aria-label="Project directory tree"></div>
  </div>
  <div class="tbr-bar">
    <button type="button" data-act="toggle">Toggle specs/</button>
    <button type="button" data-act="parent">Parent Jump ←</button>
    <button type="button" data-act="rapid">Rapid Interrupt</button>
  </div>
</div>`;
      const css = `.tbr-wrap { --tbr-dur: ${dur}ms; --tbr-stagger: ${stagger}ms; --tbr-indent: ${indent}px; --tbr-ease: ${ease}; max-width: 400px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.tbr-panel { border: 1px solid #d5dae3; border-radius: 12px; background: #fff; overflow: hidden; }
.tbr-head { display: flex; justify-content: space-between; padding: 7px 11px; background: #f3f4f7; border-bottom: 1px solid #e2e6ee; font: 500 11px ui-monospace, monospace; color: #525866; }
.tbr-tree { padding: 6px; }
.tbr-row { display: flex; align-items: center; gap: 6px; height: 30px; padding-right: 10px; border-radius: 8px; font-size: 13px; color: #14161a; cursor: pointer; user-select: none; transition: background-color 120ms ease, color 120ms ease, opacity calc(var(--tbr-dur) * 0.72) var(--tbr-ease), transform calc(var(--tbr-dur) * 0.78) var(--tbr-ease); }
.tbr-row:hover { background: #f2f4f8; }
.tbr-row.is-selected { background: rgba(34,87,242,.10); color: #2257f2; font-weight: 500; }
.tbr-row.is-stagger { opacity: 0; transform: translateY(-4px); }
.tbr-row.is-pulse { animation: tbrPulse 240ms var(--tbr-ease); }
@keyframes tbrPulse { 0%, 100% { box-shadow: inset 0 0 0 1px transparent; } 50% { box-shadow: inset 0 0 0 1.5px #2257f2; background: rgba(34,87,242,.18); } }
.tbr-chev { width: 14px; text-align: center; font-size: 10px; transition: transform var(--tbr-dur) var(--tbr-ease); }
.tbr-row[aria-expanded="true"] .tbr-chev { transform: rotate(90deg); }
.tbr-branch { position: relative; overflow: hidden; }
.tbr-inner { position: relative; }
.tbr-rail { position: absolute; top: 2px; bottom: 5px; width: 1px; background: #cfd5e2; opacity: 0.6; transition: background-color 150ms var(--tbr-ease), opacity 150ms var(--tbr-ease), transform 150ms var(--tbr-ease); pointer-events: none; }
.tbr-rail.is-active { background: #2257f2; opacity: 1; transform: scaleX(1.65); }
.tbr-rail.is-dim { opacity: 0.24; }
.tbr-bar { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
.tbr-bar button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .tbr-row, .tbr-chev, .tbr-rail, .tbr-branch { transition-duration: 0.01ms !important; animation: none !important; } }`;
      const js = `const root = document.getElementById("tbr");
const treeEl = document.getElementById("tbr-tree");
const DUR = ${dur}, STAGGER = ${stagger}, INDENT = ${indent}, EASE = "${ease}";
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const data = [
  { id: "specs", name: "specs/", folder: true, expanded: true, children: [
    { id: "tokens", name: "tokens/", folder: true, expanded: true, children: [
      { id: "surface.md", name: "surface.md" }, { id: "motion.md", name: "motion.md" }
    ]},
    { id: "architecture.md", name: "architecture.md" }
  ]},
  { id: "components", name: "components/", folder: true, expanded: true, children: [
    { id: "file-tree.ts", name: "file-tree.ts" }, { id: "voice-bar.ts", name: "voice-bar.ts" }
  ]}
];
const nodeMap = new Map(), parentMap = new Map(), rowEls = new Map(), branchEls = new Map(), railEls = new Map(), timers = new Map();
let selectedId = "surface.md", rapidTimer = null;
(function index(arr, p) { arr.forEach((n) => { nodeMap.set(n.id, n); parentMap.set(n.id, p); if (n.children) index(n.children, n.id); }); })(data, null);
function ancestors(id) { const out = []; let c = parentMap.get(id); while (c) { out.unshift(c); c = parentMap.get(c); } return out; }
function visibleIds() { const out = []; (function w(a) { a.forEach((n) => { out.push(n.id); if (n.folder && n.expanded && n.children) w(n.children); }); })(data); return out; }
function build(n, d) {
  const wrap = document.createElement("div");
  const row = document.createElement("div");
  row.className = "tbr-row"; row.setAttribute("role", "treeitem"); row.style.paddingLeft = (8 + d * INDENT) + "px";
  if (n.folder) row.setAttribute("aria-expanded", String(n.expanded));
  row.innerHTML = (n.folder ? '<span class="tbr-chev">▸</span>' : '<span class="tbr-chev"></span>') + '<span>' + n.name + '</span>';
  row.addEventListener("click", () => { select(n.id, true); if (n.folder) toggle(n.id); });
  row.addEventListener("keydown", (e) => {
    const vis = visibleIds(), i = vis.indexOf(n.id);
    if (e.key === "ArrowDown" && i < vis.length - 1) { e.preventDefault(); select(vis[i + 1], true); }
    else if (e.key === "ArrowUp" && i > 0) { e.preventDefault(); select(vis[i - 1], true); }
    else if (e.key === "ArrowRight" && n.folder) { e.preventDefault(); if (!n.expanded) toggle(n.id, true); else if (n.children.length) select(n.children[0].id, true); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); if (n.folder && n.expanded) toggle(n.id, false); else parentJump(); }
  });
  rowEls.set(n.id, row); wrap.appendChild(row);
  if (n.folder && n.children) {
    const br = document.createElement("div"); br.className = "tbr-branch"; br.style.height = n.expanded ? "auto" : "0px";
    const inner = document.createElement("div"); inner.className = "tbr-inner";
    const rail = document.createElement("span"); rail.className = "tbr-rail"; rail.style.left = (14 + d * INDENT) + "px";
    railEls.set(n.id, rail); inner.appendChild(rail);
    n.children.forEach((c) => inner.appendChild(build(c, d + 1)));
    br.appendChild(inner); branchEls.set(n.id, br); wrap.appendChild(br);
  }
  return wrap;
}
function sync(focus) {
  const act = new Set(ancestors(selectedId));
  const cur = nodeMap.get(selectedId);
  if (cur && cur.folder && cur.expanded) act.add(cur.id);
  rowEls.forEach((el, id) => { const on = id === selectedId; el.classList.toggle("is-selected", on); el.tabIndex = on ? 0 : -1; });
  railEls.forEach((r, id) => { r.classList.toggle("is-active", act.has(id)); r.classList.toggle("is-dim", act.size > 0 && !act.has(id)); });
  if (focus && rowEls.get(selectedId)) rowEls.get(selectedId).focus({ preventScroll: true });
}
function select(id, focus) {
  ancestors(id).forEach((aid) => { if (!nodeMap.get(aid).expanded) toggle(aid, true); });
  selectedId = id; sync(focus);
}
function toggle(id, force) {
  const n = nodeMap.get(id), br = branchEls.get(id), row = rowEls.get(id);
  if (!n || !n.folder || !br) return;
  const next = typeof force === "boolean" ? force : !n.expanded;
  if (next === n.expanded && !timers.has(id)) return;
  const liveH = br.getBoundingClientRect().height;
  if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id); }
  n.expanded = next; row.setAttribute("aria-expanded", String(next));
  if (!next && ancestors(selectedId).includes(id)) selectedId = id;
  sync(false);
  const childRows = Array.from(br.querySelectorAll(".tbr-row"));
  childRows.forEach((cr) => { cr.classList.remove("is-stagger"); cr.style.transitionDelay = ""; });
  const targetH = next ? br.scrollHeight : 0;
  if (reduceMotion()) { br.style.transition = "none"; br.style.height = next ? "auto" : "0px"; return; }
  br.style.transition = "none"; br.style.height = liveH + "px"; void br.offsetHeight;
  if (next && STAGGER > 0) {
    childRows.forEach((cr, idx) => { cr.classList.add("is-stagger"); cr.style.transitionDelay = Math.min(idx * STAGGER, 140) + "ms"; });
    requestAnimationFrame(() => childRows.forEach((cr) => cr.classList.remove("is-stagger")));
  }
  br.style.transition = "height " + DUR + "ms " + EASE; br.style.height = targetH + "px";
  timers.set(id, setTimeout(() => {
    timers.delete(id);
    childRows.forEach((cr) => { cr.style.transitionDelay = ""; });
    if (n.expanded) { br.style.transition = "none"; br.style.height = "auto"; }
  }, DUR + 30));
}
function parentJump() {
  const p = parentMap.get(selectedId);
  if (p) { selectedId = p; sync(true); }
  const row = rowEls.get(selectedId);
  if (row && !reduceMotion()) { row.classList.remove("is-pulse"); void row.offsetWidth; row.classList.add("is-pulse"); }
}
data.forEach((n) => treeEl.appendChild(build(n, 0))); sync(false);
root.querySelector('[data-act="toggle"]').addEventListener("click", () => toggle("specs"));
root.querySelector('[data-act="parent"]').addEventListener("click", parentJump);
root.querySelector('[data-act="rapid"]').addEventListener("click", () => {
  clearTimeout(rapidTimer); toggle("specs", false);
  rapidTimer = setTimeout(() => toggle("specs", true), Math.max(45, Math.round(DUR * 0.45)));
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "tbr-shell";
      shell.innerHTML = `
        <div class="tbr-panel">
          <div class="tbr-header">
            <span class="tbr-header-path">workspace / project-tree</span>
            <span class="tbr-kbd-hint" aria-hidden="true">
              <span class="tbr-kbd">↑</span><span class="tbr-kbd">↓</span><span class="tbr-kbd">←</span><span class="tbr-kbd">→</span>
            </span>
          </div>
          <div class="tbr-tree" data-tree role="tree" aria-label="Multi-depth workspace file tree"></div>
        </div>
        <div class="tbr-bar">
          <button type="button" class="tbr-btn is-primary" data-tbr-act="toggle-specs">Toggle specs/</button>
          <button type="button" class="tbr-btn" data-tbr-act="focus-deep">Focus surface.md</button>
          <button type="button" class="tbr-btn" data-tbr-act="parent-jump">Parent Jump ←</button>
          <button type="button" class="tbr-btn is-accent" data-tbr-act="rapid">Rapid Interrupt</button>
        </div>
        <div class="tbr-telemetry" data-telemetry>
          <span>focus: <b data-tel-focus>specs/tokens/surface.md</b></span>
          <span class="is-accent">rails: <b data-tel-rails>specs(d1), tokens(d2)</b></span>
          <span>specs.h: <b data-tel-height>auto</b></span>
          <span>tokens: <b data-tel-sub>open</b></span>
        </div>
      `;
      container.appendChild(shell);

      const treeEl = shell.querySelector("[data-tree]");
      const telFocus = shell.querySelector("[data-tel-focus]");
      const telRails = shell.querySelector("[data-tel-rails]");
      const telHeight = shell.querySelector("[data-tel-height]");
      const telSub = shell.querySelector("[data-tel-sub]");

      function createInitialNodes() {
        return [
          {
            id: "specs",
            name: "specs/",
            type: "folder",
            expanded: true,
            children: [
              {
                id: "tokens",
                name: "tokens/",
                type: "folder",
                expanded: true,
                children: [
                  { id: "surface.md", name: "surface.md", type: "file" },
                  { id: "motion.md", name: "motion.md", type: "file" }
                ]
              },
              { id: "architecture.md", name: "architecture.md", type: "file" }
            ]
          },
          {
            id: "components",
            name: "components/",
            type: "folder",
            expanded: true,
            children: [
              { id: "file-tree.ts", name: "file-tree.ts", type: "file" },
              { id: "voice-bar.ts", name: "voice-bar.ts", type: "file" }
            ]
          }
        ];
      }

      const state = {
        nodes: createInitialNodes(),
        selectedId: "surface.md"
      };

      const nodeMap = new Map();
      const parentMap = new Map();
      const depthMap = new Map();
      const rowEls = new Map();
      const branchEls = new Map();
      const railEls = new Map();
      const branchTimers = new Map();
      const rapidTimers = [];
      const staggerRafs = new Set();

      function getDisclosureDur() {
        return clamp(readCssNumber(shell, "--tbr-dur", 220), 140, 360);
      }

      function getStaggerMs() {
        return clamp(readCssNumber(shell, "--tbr-stagger", 12), 0, 30);
      }

      function getIndentPx() {
        return clamp(readCssNumber(shell, "--tbr-indent", 18), 12, 24);
      }

      function getEasing() {
        return readCssString(shell, "--tbr-ease", "cubic-bezier(0.22, 1, 0.36, 1)");
      }

      function clearRapidTimers() {
        while (rapidTimers.length) {
          ctx.clearTimeout(rapidTimers.pop());
        }
      }

      function clearStaggerRafs() {
        staggerRafs.forEach((id) => cancelAnimationFrame(id));
        staggerRafs.clear();
      }

      function clearBranchTimers() {
        branchTimers.forEach((t) => ctx.clearTimeout(t));
        branchTimers.clear();
      }

      function indexNodes(list, parentId, depth) {
        list.forEach((n) => {
          nodeMap.set(n.id, n);
          parentMap.set(n.id, parentId);
          depthMap.set(n.id, depth);
          if (n.children) indexNodes(n.children, n.id, depth + 1);
        });
      }

      function getAncestors(id) {
        const res = [];
        let cur = parentMap.get(id);
        while (cur) {
          res.unshift(cur);
          cur = parentMap.get(cur);
        }
        return res;
      }

      function getPath(id) {
        const node = nodeMap.get(id);
        if (!node) return "";
        const parts = getAncestors(id).map((pid) => nodeMap.get(pid).name.replace(/\/$/, ""));
        parts.push(node.name);
        return parts.join("/");
      }

      function getVisibleIds() {
        const list = [];
        function walk(arr) {
          arr.forEach((n) => {
            list.push(n.id);
            if (n.type === "folder" && n.expanded && n.children) walk(n.children);
          });
        }
        walk(state.nodes);
        return list;
      }

      function syncIndentation() {
        const indent = getIndentPx();
        rowEls.forEach((row, id) => {
          const d = depthMap.get(id) || 0;
          row.style.paddingLeft = `${8 + d * indent}px`;
        });
        railEls.forEach((rail, id) => {
          const d = depthMap.get(id) || 0;
          rail.style.left = `${14 + d * indent}px`;
        });
      }

      function updateTelemetry() {
        const ancestors = getAncestors(state.selectedId);
        const selNode = nodeMap.get(state.selectedId);
        let railLabel = "none";
        if (ancestors.length) {
          railLabel = ancestors.map((id) => `${id}(d${(depthMap.get(id) || 0) + 1})`).join(", ");
        } else if (selNode && selNode.type === "folder" && selNode.expanded) {
          railLabel = `${selNode.id}(d1)`;
        }
        const specsBranch = branchEls.get("specs");
        const specsH = specsBranch ? Math.round(specsBranch.getBoundingClientRect().height) : 0;
        if (telFocus) telFocus.textContent = getPath(state.selectedId);
        if (telRails) telRails.textContent = railLabel;
        if (telHeight) telHeight.textContent = `${specsH}px`;
        if (telSub) {
          const tk = nodeMap.get("tokens");
          telSub.textContent = tk && tk.expanded ? "preserved:open" : "closed";
        }
      }

      function syncSelectionAndRails(focusRow) {
        const activeAncestors = new Set(getAncestors(state.selectedId));
        const selectedNode = nodeMap.get(state.selectedId);
        if (selectedNode && selectedNode.type === "folder" && selectedNode.expanded) {
          activeAncestors.add(selectedNode.id);
        }

        rowEls.forEach((el, id) => {
          const isSel = id === state.selectedId;
          el.classList.toggle("is-selected", isSel);
          el.setAttribute("aria-selected", String(isSel));
          el.tabIndex = isSel ? 0 : -1;
        });

        const hasActive = activeAncestors.size > 0;
        railEls.forEach((railEl, folderId) => {
          const active = activeAncestors.has(folderId);
          railEl.classList.toggle("is-ancestor-active", active);
          railEl.classList.toggle("is-sibling-dim", hasActive && !active);
        });

        if (focusRow) {
          const targetRow = rowEls.get(state.selectedId);
          if (targetRow) targetRow.focus({ preventScroll: true });
        }
        updateTelemetry();
      }

      function triggerArrivalPulse(id) {
        const row = rowEls.get(id);
        if (!row) return;
        row.classList.remove("is-arrival-pulse");
        if (isReducedMotion(shell, ctx)) return;
        void row.offsetWidth;
        row.classList.add("is-arrival-pulse");
      }

      function selectNode(id, shouldFocus, silent) {
        if (!nodeMap.has(id)) return;
        getAncestors(id).forEach((aid) => {
          const anc = nodeMap.get(aid);
          if (anc && !anc.expanded) toggleFolder(aid, true, true);
        });
        state.selectedId = id;
        syncSelectionAndRails(Boolean(shouldFocus));
        if (!silent) ctx.emit(`Tree Branch Disclosure · focus ${getPath(id)}`);
      }

      function clearChildStagger(branch) {
        const rows = branch.querySelectorAll(".tbr-row");
        rows.forEach((r) => {
          r.classList.remove("is-stagger-enter");
          r.style.transitionDelay = "";
        });
      }

      function toggleFolder(id, forceExpand, silent) {
        const node = nodeMap.get(id);
        const branch = branchEls.get(id);
        const row = rowEls.get(id);
        if (!node || node.type !== "folder" || !branch || !row) return;

        const nextExpanded = typeof forceExpand === "boolean" ? forceExpand : !node.expanded;
        if (nextExpanded === node.expanded && !branchTimers.has(id)) return;

        const liveH = branch.getBoundingClientRect().height;
        const wasAnimating = branchTimers.has(id);
        if (wasAnimating) {
          ctx.clearTimeout(branchTimers.get(id));
          branchTimers.delete(id);
        }

        clearChildStagger(branch);
        node.expanded = nextExpanded;
        row.setAttribute("aria-expanded", String(nextExpanded));

        if (!nextExpanded && getAncestors(state.selectedId).includes(id)) {
          state.selectedId = id;
        }
        syncSelectionAndRails(false);

        const targetH = nextExpanded ? branch.scrollHeight : 0;
        const dur = scaledMs(shell, ctx, getDisclosureDur());
        if (dur <= 0) {
          branch.style.transition = "none";
          branch.style.height = nextExpanded ? "auto" : "0px";
          updateTelemetry();
          if (!silent) ctx.emit(`Tree Branch Disclosure · ${node.name} ${nextExpanded ? "expanded" : "collapsed"} (instant)`);
          return;
        }

        branch.style.transition = "none";
        branch.style.height = `${liveH.toFixed(2)}px`;
        void branch.offsetHeight;

        const staggerStep = getStaggerMs();
        const speedFactor = getDurationFactor(shell);
        if (nextExpanded && staggerStep > 0 && !wasAnimating) {
          const childRows = Array.from(branch.querySelectorAll(".tbr-row"));
          childRows.forEach((cr, idx) => {
            cr.classList.add("is-stagger-enter");
            cr.style.transitionDelay = `${Math.round(Math.min(idx * staggerStep, 140) * speedFactor)}ms`;
          });
          const rid = requestAnimationFrame(() => {
            staggerRafs.delete(rid);
            childRows.forEach((cr) => cr.classList.remove("is-stagger-enter"));
          });
          staggerRafs.add(rid);
        }

        branch.style.transition = `height ${dur}ms ${getEasing()}`;
        branch.style.height = `${targetH}px`;

        const timer = ctx.setTimeout(() => {
          branchTimers.delete(id);
          clearChildStagger(branch);
          if (node.expanded) {
            branch.style.transition = "none";
            branch.style.height = "auto";
          }
          updateTelemetry();
        }, dur + 32);
        branchTimers.set(id, timer);

        updateTelemetry();
        if (!silent) {
          if (wasAnimating) {
            ctx.emit(`Tree Branch Disclosure · mid-flight reverse ${node.name} (${Math.round(liveH)}px → ${targetH}px)`);
          } else {
            ctx.emit(`Tree Branch Disclosure · ${nextExpanded ? "expand" : "collapse"} ${node.name} (${Math.round(liveH)}px → ${targetH}px)`);
          }
        }
      }

      function parentJump(silent) {
        const current = nodeMap.get(state.selectedId);
        const parentId = parentMap.get(state.selectedId);
        if (parentId) {
          state.selectedId = parentId;
          syncSelectionAndRails(true);
          triggerArrivalPulse(parentId);
          if (!silent) {
            ctx.emit(`Tree Branch Disclosure · ← parent jump ${current ? current.name : ""} → ${nodeMap.get(parentId).name}`);
          }
          return true;
        }
        triggerArrivalPulse(state.selectedId);
        if (!silent) ctx.emit(`Tree Branch Disclosure · already at root ${current ? current.name : ""}`);
        return false;
      }

      function runRapidInterrupt() {
        clearRapidTimers();
        const specs = nodeMap.get("specs");
        const tokens = nodeMap.get("tokens");
        if (tokens && !tokens.expanded) toggleFolder("tokens", true, true);
        if (specs && !specs.expanded) toggleFolder("specs", true, true);

        const rm = isReducedMotion(shell, ctx);
        const dur = rm ? 40 : Math.max(55, Math.round(scaledMs(shell, ctx, getDisclosureDur()) * 0.44));

        ctx.emit("Tree Branch Disclosure · rapid interrupt sequence started");
        rapidTimers.push(ctx.setTimeout(() => {
          toggleFolder("specs", false, false);
        }, rm ? 16 : 36));

        rapidTimers.push(ctx.setTimeout(() => {
          toggleFolder("specs", true, false);
          selectNode("surface.md", false, true);
          ctx.emit("Tree Branch Disclosure · rapid interrupt settled with preserved subtree");
        }, (rm ? 16 : 36) + dur));
      }

      function handleKeydown(e, id) {
        const visible = getVisibleIds();
        const idx = visible.indexOf(id);
        const node = nodeMap.get(id);
        if (!node) return;

        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (idx < visible.length - 1) selectNode(visible[idx + 1], true, false);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (idx > 0) selectNode(visible[idx - 1], true, false);
        } else if (e.key === "Home") {
          e.preventDefault();
          if (visible.length) selectNode(visible[0], true, false);
        } else if (e.key === "End") {
          e.preventDefault();
          if (visible.length) selectNode(visible[visible.length - 1], true, false);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          if (node.type === "folder") {
            if (!node.expanded) toggleFolder(node.id, true, false);
            else if (node.children && node.children.length) selectNode(node.children[0].id, true, false);
          }
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          if (node.type === "folder" && node.expanded) {
            toggleFolder(node.id, false, false);
          } else {
            parentJump(false);
          }
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (node.type === "folder") toggleFolder(node.id, undefined, false);
          else selectNode(node.id, true, false);
        }
      }

      function buildNodeDom(node, depth) {
        const indent = getIndentPx();
        const wrap = document.createElement("div");
        wrap.className = "tbr-node";
        wrap.setAttribute("data-node-id", node.id);

        const row = document.createElement("div");
        row.className = "tbr-row";
        row.setAttribute("role", "treeitem");
        row.setAttribute("data-row-id", node.id);
        row.setAttribute("aria-level", String(depth + 1));
        row.style.paddingLeft = `${8 + depth * indent}px`;
        if (node.type === "folder") {
          row.setAttribute("aria-expanded", String(node.expanded));
        }
        row.innerHTML = `
          ${node.type === "folder" ? `<span class="tbr-chevron" aria-hidden="true">${svgChevron()}</span>` : '<span class="tbr-spacer" aria-hidden="true"></span>'}
          <span class="tbr-icon" aria-hidden="true">${node.type === "folder" ? svgFolder() : svgFile()}</span>
          <span class="tbr-label">${escHtml(node.name)}</span>
          <span class="tbr-depth-tag">d${depth}</span>
        `;

        row.addEventListener("click", (e) => {
          e.stopPropagation();
          clearRapidTimers();
          selectNode(node.id, true, true);
          if (node.type === "folder") {
            toggleFolder(node.id, undefined, false);
          } else {
            ctx.emit(`Tree Branch Disclosure · selected ${getPath(node.id)}`);
          }
        });

        row.addEventListener("keydown", (e) => handleKeydown(e, node.id));
        rowEls.set(node.id, row);
        wrap.appendChild(row);

        if (node.type === "folder" && node.children) {
          const branch = document.createElement("div");
          branch.className = "tbr-branch";
          branch.setAttribute("role", "group");
          branch.setAttribute("data-branch-for", node.id);
          branch.style.height = node.expanded ? "auto" : "0px";

          const inner = document.createElement("div");
          inner.className = "tbr-branch-inner";

          const rail = document.createElement("span");
          rail.className = "tbr-rail";
          rail.setAttribute("data-rail-for", node.id);
          rail.style.left = `${14 + depth * indent}px`;
          railEls.set(node.id, rail);
          inner.appendChild(rail);

          node.children.forEach((child) => {
            inner.appendChild(buildNodeDom(child, depth + 1));
          });

          branch.appendChild(inner);
          branchEls.set(node.id, branch);
          wrap.appendChild(branch);
        }

        return wrap;
      }

      function renderTree() {
        nodeMap.clear();
        parentMap.clear();
        depthMap.clear();
        rowEls.clear();
        branchEls.clear();
        railEls.clear();
        indexNodes(state.nodes, null, 0);
        treeEl.innerHTML = "";
        state.nodes.forEach((n) => treeEl.appendChild(buildNodeDom(n, 0)));
        syncSelectionAndRails(false);
      }

      shell.querySelectorAll("[data-tbr-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-tbr-act");
          if (act === "toggle-specs") {
            clearRapidTimers();
            toggleFolder("specs", undefined, false);
          } else if (act === "focus-deep") {
            clearRapidTimers();
            selectNode("surface.md", true, false);
          } else if (act === "parent-jump") {
            clearRapidTimers();
            parentJump(false);
          } else if (act === "rapid") {
            runRapidInterrupt();
          }
        });
      });

      function trigger() {
        runRapidInterrupt();
      }

      function reset() {
        clearRapidTimers();
        clearBranchTimers();
        clearStaggerRafs();
        state.nodes = createInitialNodes();
        state.selectedId = "surface.md";
        renderTree();
      }

      function destroy() {
        clearRapidTimers();
        clearBranchTimers();
        clearStaggerRafs();
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        replay: trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--tbr-indent") {
            syncIndentation();
          }
        }
      };
    }
  });

  /* ==========================================================================
   * 42. Drag Drop Placement (Spatial Motion)
   * ========================================================================== */
  reg.register({
    id: "drag-drop-placement",
    title: "Drag Drop Placement",
    category: "Spatial Motion",
    tagline: "Tree-aware 3-zone vertical drop arbitration (0-25% before, 25-75% inside with dwell auto-expand ring, 75-100% after), illegal descendant or locked-folder rejection rebound, and zero-state-loss rollback on failed move.",
    specLabel: "520ms dwell · 3-zone · rollback",
    hint: "Drag any unlocked row vertically across targets to inspect 3-zone arbitration & dwell auto-expand, or use the quick scenario triggers below.",
    triggers: "Pointer Drag · 3-Zone Hover · Dwell Auto-Expand · Forbidden Reject · Fail & Rollback",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--ddp-dwell", label: "Dwell Auto-Expand", type: "range", min: 280, max: 800, step: 20, unit: "ms", value: 520 },
      { key: "--ddp-settle", label: "Settle Duration", type: "range", min: 140, max: 380, step: 20, unit: "ms", value: 220 },
      { key: "--ddp-reject", label: "Reject Rebound", type: "range", min: 120, max: 320, step: 20, unit: "ms", value: 200 },
      { key: "--ddp-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Arbitrates tree drag intent continuously from the pointer's vertical ratio within each target row: top 0-25% shows a depth-aligned 2px Cobalt insertion beam before the row, middle 25-75% on unlocked folders enters inside-folder placement and drives a live SVG dwell countdown ring that auto-expands the folder mid-drag, and bottom 75-100% inserts after. Hovering a locked folder or dragging a folder into itself or its own descendants immediately locks forbidden state and rebounds the floating ghost to its source origin on release. When a backend move fails after optimistic FLIP placement, the exact pre-move snapshot (order, nesting, and folder expanded flags) is restored with FLIP rollback and zero lost state.",
    useWhen: [
      "Hierarchical file explorers, nested outlines, or sidebar folder trees that combine sibling reordering with nesting into folders",
      "Optimistic drag-and-drop workflows backed by remote APIs where rejected permissions or conflicts must roll back cleanly without losing tree state"
    ],
    avoidWhen: [
      "Flat single-depth task queues or chip rows where nesting never occurs (use queue-reconciliation or attachment-reflow instead)",
      "External OS file drag-and-drop onto an upload dropzone (use drop-intent instead)"
    ],
    scenarios: [
      "Dragging motion-timings.md into the top 25% of surface-rules.md to project a 2px Cobalt insertion beam and FLIP-settle siblings cleanly",
      "Hovering motion-timings.md over the middle 25-75% of collapsed components/ so the dwell countdown ring fills and auto-expands the folder mid-drag",
      "Dropping onto release-locked/ (or dragging an expanded folder into its own child) for immediate rejection rebound, or running Fail & Rollback to restore the exact pre-move tree snapshot"
    ],
    getExportCode(params) {
      const p = params || {};
      const dwell = clamp(parseFloat(p["--ddp-dwell"]) || 520, 280, 800);
      const settle = clamp(parseFloat(p["--ddp-settle"]) || 220, 140, 380);
      const reject = clamp(parseFloat(p["--ddp-reject"]) || 200, 120, 320);
      const ease = String(p["--ddp-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ddp-wrap" id="ddp">
  <div class="ddp-panel">
    <div class="ddp-head"><span>Drag any unlocked row</span><span class="ddp-pill" id="ddp-pill">idle</span></div>
    <div class="ddp-list" id="ddp-list"><div class="ddp-beam" id="ddp-beam"></div></div>
  </div>
  <div class="ddp-ghost" id="ddp-ghost" aria-hidden="true"></div>
  <div class="ddp-bar">
    <button type="button" data-act="before">Before</button>
    <button type="button" data-act="inside">Inside + Dwell</button>
    <button type="button" data-act="forbidden">Forbidden</button>
    <button type="button" data-act="rollback">Fail &amp; Rollback</button>
    <button type="button" data-act="reset">Reset</button>
  </div>
</div>`;
      const css = `.ddp-wrap { --ddp-dwell: ${dwell}ms; --ddp-settle: ${settle}ms; --ddp-reject: ${reject}ms; --ddp-ease: ${ease}; position: relative; max-width: 420px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.ddp-panel { border: 1px solid #d5dae3; border-radius: 12px; background: #fff; user-select: none; touch-action: none; }
.ddp-head { display: flex; justify-content: space-between; align-items: center; padding: 7px 11px; background: #f3f4f7; border-bottom: 1px solid #e2e6ee; border-radius: 11px 11px 0 0; font: 500 11px ui-monospace, monospace; color: #525866; }
.ddp-pill { padding: 1px 7px; border-radius: 999px; background: #fff; border: 1px solid #d5dae3; }
.ddp-list { position: relative; padding: 7px; display: flex; flex-direction: column; gap: 2px; }
.ddp-row { display: flex; align-items: center; gap: 7px; height: 34px; padding: 0 10px; border-radius: 8px; border: 1.5px solid transparent; font-size: 13px; cursor: grab; }
.ddp-row:hover:not(.is-locked) { background: #f2f4f8; }
.ddp-row.is-locked { cursor: not-allowed; color: #667085; }
.ddp-row.is-source { opacity: 0.36; border-style: dashed; border-color: #9ba3b2; }
.ddp-row.is-inside { background: rgba(34,87,242,.10); border-color: #2257f2; }
.ddp-row.is-forbidden { background: rgba(200,30,30,.10); border-color: #c81e1e; }
.ddp-row.is-rollback { animation: ddpFlash 320ms ease; }
@keyframes ddpFlash { 0%, 100% { border-color: transparent; } 40% { border-color: #c81e1e; background: rgba(200,30,30,.12); } }
.ddp-beam { position: absolute; left: 14px; right: 10px; height: 2px; background: #2257f2; opacity: 0; pointer-events: none; z-index: 5; transform: translateY(-1px); }
.ddp-beam.is-on { opacity: 1; }
.ddp-ghost { position: absolute; top: 0; left: 0; z-index: 20; pointer-events: none; height: 30px; padding: 0 10px; border-radius: 8px; background: #fff; border: 1.5px solid #2257f2; box-shadow: 0 8px 20px rgba(14,16,20,.16); font-size: 12px; display: inline-flex; align-items: center; opacity: 0; }
.ddp-ghost.is-forbidden { border-color: #c81e1e; color: #c81e1e; }
.ddp-bar { display: flex; gap: 5px; justify-content: center; flex-wrap: wrap; }
.ddp-bar button { height: 28px; padding: 0 9px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 11.5px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ddp-row, .ddp-ghost, .ddp-beam { transition-duration: 0.01ms !important; animation: none !important; } }`;
      const js = `const wrap = document.getElementById("ddp");
const listEl = document.getElementById("ddp-list");
const beam = document.getElementById("ddp-beam");
const ghost = document.getElementById("ddp-ghost");
const pill = document.getElementById("ddp-pill");
const DWELL = ${dwell}, SETTLE = ${settle}, REJECT = ${reject}, EASE = "${ease}";
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const initTree = () => [
  { id: "surface-rules.md", name: "surface-rules.md", type: "file" },
  { id: "motion-timings.md", name: "motion-timings.md", type: "file" },
  { id: "components", name: "components/", type: "folder", expanded: false, children: [{ id: "sheet.ts", name: "sheet.ts", type: "file" }] },
  { id: "release-locked", name: "release-locked/", type: "folder", locked: true, expanded: false, children: [] }
];
let tree = initTree(), drag = null, dwellRaf = 0, dwellId = null, dwellStart = 0, timers = [];
function find(id, arr = tree, parent = null) {
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].id === id) return { node: arr[i], parent, list: arr, idx: i };
    if (arr[i].children) { const f = find(id, arr[i].children, arr[i]); if (f) return f; }
  }
  return null;
}
function isDesc(ancId, candId) {
  const f = find(ancId);
  if (!f || !f.node.children) return false;
  return (function w(a) { return a.some((c) => c.id === candId || (c.children && w(c.children))); })(f.node.children);
}
function rects() { const m = new Map(); listEl.querySelectorAll(".ddp-row").forEach((r) => m.set(r.dataset.id, r.getBoundingClientRect())); return m; }
function flip(prev, dur) {
  if (reduceMotion()) return;
  listEl.querySelectorAll(".ddp-row").forEach((el) => {
    const p = prev.get(el.dataset.id); if (!p) return;
    const n = el.getBoundingClientRect(), dx = p.left - n.left, dy = p.top - n.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
    el.style.transition = "none"; el.style.transform = "translate3d(" + dx + "px," + dy + "px,0)"; void el.offsetHeight;
    el.style.transition = "transform " + dur + "ms " + EASE; el.style.transform = "translate3d(0,0,0)";
    setTimeout(() => { el.style.transition = ""; el.style.transform = ""; }, dur + 30);
  });
}
function render(withFlip, dur = SETTLE) {
  const prev = withFlip ? rects() : null;
  listEl.querySelectorAll(".ddp-row").forEach((r) => r.remove());
  (function walk(arr, d) {
    arr.forEach((n) => {
      const row = document.createElement("div");
      row.className = "ddp-row" + (n.locked ? " is-locked" : "") + (drag && drag.src === n.id ? " is-source" : "");
      row.dataset.id = n.id; row.dataset.depth = String(d); row.style.paddingLeft = (10 + d * 18) + "px";
      row.innerHTML = '<span>' + (n.locked ? "🔒" : n.type === "folder" ? (n.expanded ? "▾" : "▸") : "•") + '</span><span style="flex:1">' + n.name + '</span><span data-slot style="font-size:11px;color:#2257f2"></span>';
      if (!n.locked) row.addEventListener("pointerdown", (e) => beginPointer(e, n.id));
      listEl.appendChild(row);
      if (n.type === "folder" && n.expanded && n.children) walk(n.children, d + 1);
    });
  })(tree, 0);
  if (withFlip && prev) flip(prev, dur);
}
function stopDwell() { if (dwellRaf) { cancelAnimationFrame(dwellRaf); dwellRaf = 0; } dwellId = null; }
function clearInd() { beam.classList.remove("is-on"); ghost.classList.remove("is-forbidden"); listEl.querySelectorAll(".ddp-row").forEach((r) => { r.classList.remove("is-inside", "is-forbidden"); const s = r.querySelector("[data-slot]"); if (s) s.textContent = ""; }); }
function evalPt(cx, cy) {
  if (!drag) return;
  const wr = wrap.getBoundingClientRect();
  ghost.style.transform = "translate3d(" + Math.round(cx - wr.left + 10) + "px," + Math.round(cy - wr.top - 15) + "px,0)";
  let hit = null;
  for (const r of listEl.querySelectorAll(".ddp-row")) {
    const b = r.getBoundingClientRect();
    if (cy >= b.top - 2 && cy <= b.bottom + 2) { hit = { el: r, b }; break; }
  }
  clearInd();
  if (!hit) { stopDwell(); drag.tgt = null; drag.zone = null; pill.textContent = "outside"; return; }
  const tid = hit.el.dataset.id, info = find(tid), ratio = Math.max(0, Math.min(1, (cy - hit.b.top) / Math.max(1, hit.b.height)));
  let z = "after";
  if (info.node.locked || tid === drag.src || isDesc(drag.src, tid)) z = "forbidden";
  else if (info.node.type === "folder") z = ratio < 0.25 ? "before" : (ratio <= 0.75 ? "inside" : "after");
  else z = ratio < 0.5 ? "before" : "after";
  drag.tgt = tid; drag.zone = z; pill.textContent = z + " (" + ratio.toFixed(2) + ")";
  if (z === "forbidden") { stopDwell(); hit.el.classList.add("is-forbidden"); ghost.classList.add("is-forbidden"); hit.el.querySelector("[data-slot]").textContent = "Blocked"; return; }
  if (z === "inside") {
    hit.el.classList.add("is-inside");
    if (!info.node.expanded && dwellId !== tid) {
      stopDwell(); dwellId = tid; dwellStart = performance.now();
      const tick = (now) => {
        if (!drag || dwellId !== tid) return;
        const pct = Math.min(1, reduceMotion() ? 1 : (now - dwellStart) / DWELL);
        const s = hit.el.querySelector("[data-slot]"); if (s) s.textContent = Math.round(pct * DWELL) + "ms";
        if (pct >= 1) { stopDwell(); info.node.expanded = true; render(true); evalPt(cx, cy); return; }
        dwellRaf = requestAnimationFrame(tick);
      };
      dwellRaf = requestAnimationFrame(tick);
    }
    return;
  }
  stopDwell();
  const lr = listEl.getBoundingClientRect(), topY = z === "before" ? hit.b.top - lr.top : hit.b.bottom - lr.top;
  beam.style.top = topY + "px"; beam.style.left = (12 + Number(hit.el.dataset.depth) * 18) + "px"; beam.classList.add("is-on");
}
function commit(simulateFail) {
  if (!drag) return;
  const { src, tgt, zone } = drag; stopDwell();
  if (!tgt || !zone || zone === "forbidden") {
    const sr = listEl.querySelector('[data-id="' + src + '"]');
    if (sr && !reduceMotion()) {
      const wr = wrap.getBoundingClientRect(), b = sr.getBoundingClientRect();
      ghost.style.transition = "transform " + REJECT + "ms " + EASE + ", opacity " + REJECT + "ms ease";
      ghost.style.transform = "translate3d(" + Math.round(b.left - wr.left + 8) + "px," + Math.round(b.top - wr.top + 2) + "px,0)";
      ghost.style.opacity = "0.2";
      timers.push(setTimeout(() => { ghost.style.transition = ""; ghost.style.opacity = "0"; clearInd(); drag = null; pill.textContent = "rejected"; render(false); const x = listEl.querySelector('[data-id="' + src + '"]'); if (x) x.classList.add("is-rollback"); }, REJECT + 20));
    } else { ghost.style.opacity = "0"; clearInd(); drag = null; pill.textContent = "rejected"; render(false); }
    return;
  }
  const snap = JSON.parse(JSON.stringify(tree)), prev = rects();
  const si = find(src), [moved] = si.list.splice(si.idx, 1), ti = find(tgt);
  if (zone === "inside" && ti.node.type === "folder") { ti.node.expanded = true; ti.node.children.push(moved); }
  else ti.list.splice(zone === "before" ? ti.idx : ti.idx + 1, 0, moved);
  ghost.style.opacity = "0"; clearInd(); drag = null; pill.textContent = simulateFail ? "syncing…" : "settled"; render(false); flip(prev, SETTLE);
  if (simulateFail) {
    timers.push(setTimeout(() => { const p2 = rects(); tree = snap; pill.textContent = "rolled back"; render(false); flip(p2, REJECT); const x = listEl.querySelector('[data-id="' + src + '"]'); if (x) x.classList.add("is-rollback"); }, 320));
  }
}
function beginPointer(e, id) {
  if (e.button !== 0) return;
  const sx = e.clientX, sy = e.clientY; let started = false;
  const onM = (ev) => {
    if (!started) { if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 4) return; started = true; drag = { src: id, tgt: null, zone: null }; ghost.textContent = id; ghost.style.transition = "none"; ghost.style.opacity = "0.96"; render(false); }
    evalPt(ev.clientX, ev.clientY);
  };
  const onU = () => { window.removeEventListener("pointermove", onM); window.removeEventListener("pointerup", onU); if (started) commit(false); };
  window.addEventListener("pointermove", onM); window.addEventListener("pointerup", onU);
}
function demo(src, tgt, ratio, hold, fail) {
  timers.forEach(clearTimeout); timers = []; stopDwell(); tree = initTree(); drag = null; render(false);
  const sEl = listEl.querySelector('[data-id="' + src + '"]'), tEl = listEl.querySelector('[data-id="' + tgt + '"]');
  if (!sEl || !tEl) return;
  const sb = sEl.getBoundingClientRect(), tb = tEl.getBoundingClientRect();
  drag = { src, tgt: null, zone: null }; ghost.textContent = src; ghost.style.transition = "none"; ghost.style.opacity = "0.96"; render(false);
  const t0 = performance.now(), dur = reduceMotion() ? 1 : 220;
  const step = (now) => {
    if (!drag) return;
    const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
    evalPt(sb.left + 40 + (tb.left - sb.left) * e, sb.top + 17 + (tb.top + tb.height * ratio - sb.top - 17) * e);
    if (t < 1) requestAnimationFrame(step); else timers.push(setTimeout(() => commit(fail), reduceMotion() ? 20 : hold));
  };
  requestAnimationFrame(step);
}
wrap.querySelector('[data-act="before"]').addEventListener("click", () => demo("motion-timings.md", "surface-rules.md", 0.14, 260, false));
wrap.querySelector('[data-act="inside"]').addEventListener("click", () => demo("motion-timings.md", "components", 0.5, DWELL + 260, false));
wrap.querySelector('[data-act="forbidden"]').addEventListener("click", () => demo("surface-rules.md", "release-locked", 0.5, 320, false));
wrap.querySelector('[data-act="rollback"]').addEventListener("click", () => demo("motion-timings.md", "surface-rules.md", 0.14, 240, true));
wrap.querySelector('[data-act="reset"]').addEventListener("click", () => { timers.forEach(clearTimeout); timers = []; stopDwell(); drag = null; ghost.style.opacity = "0"; clearInd(); tree = initTree(); pill.textContent = "idle"; render(false); });
render(false);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "ddp-shell";
      shell.innerHTML = `
        <div class="ddp-panel" data-panel>
          <div class="ddp-header">
            <span class="ddp-header-title">Drag any unlocked row across targets</span>
            <span class="ddp-zone-pill" data-zone-pill data-zone="idle">idle</span>
          </div>
          <div class="ddp-list" data-list>
            <div class="ddp-beam" data-beam></div>
          </div>
          <div class="ddp-legend">
            <span>0–25% Before</span>
            <span>25–75% Inside (dwell)</span>
            <span>75–100% After</span>
          </div>
        </div>
        <div class="ddp-ghost" data-ghost aria-hidden="true"></div>
        <div class="ddp-bar">
          <button type="button" class="ddp-btn" data-ddp-act="before">Before</button>
          <button type="button" class="ddp-btn is-primary" data-ddp-act="inside">Inside + Dwell</button>
          <button type="button" class="ddp-btn is-danger" data-ddp-act="forbidden">Forbidden Reject</button>
          <button type="button" class="ddp-btn is-danger" data-ddp-act="rollback">Fail &amp; Rollback</button>
          <button type="button" class="ddp-btn is-accent" data-ddp-act="interrupt">Rapid Interrupt</button>
          <button type="button" class="ddp-btn" data-ddp-act="reset">Reset</button>
        </div>
        <div class="ddp-telemetry" data-telemetry>
          <span>drag: <b data-tel-drag>none</b></span>
          <span>ratio: <b data-tel-ratio>—</b></span>
          <span class="is-accent">zone: <b data-tel-zone>idle</b></span>
          <span>dwell: <b data-tel-dwell>0ms</b></span>
          <span>result: <b data-tel-res>ready</b></span>
        </div>
      `;
      container.appendChild(shell);

      const listEl = shell.querySelector("[data-list]");
      const beamEl = shell.querySelector("[data-beam]");
      const ghostEl = shell.querySelector("[data-ghost]");
      const zonePill = shell.querySelector("[data-zone-pill]");
      const telDrag = shell.querySelector("[data-tel-drag]");
      const telRatio = shell.querySelector("[data-tel-ratio]");
      const telZone = shell.querySelector("[data-tel-zone]");
      const telDwell = shell.querySelector("[data-tel-dwell]");
      const telRes = shell.querySelector("[data-tel-res]");

      function createInitialTree() {
        return [
          { id: "surface-rules.md", name: "surface-rules.md", type: "file" },
          { id: "motion-timings.md", name: "motion-timings.md", type: "file" },
          {
            id: "components",
            name: "components/",
            type: "folder",
            expanded: false,
            children: [
              { id: "sheet.ts", name: "sheet.ts", type: "file" }
            ]
          },
          {
            id: "release-locked",
            name: "release-locked/",
            type: "folder",
            locked: true,
            expanded: false,
            children: []
          }
        ];
      }

      const state = {
        tree: createInitialTree(),
        drag: null,
        lastResult: "ready"
      };

      const timers = new Set();
      let dwellRaf = 0;
      let demoRaf = 0;
      let dwellTargetId = null;
      let dwellStartTs = 0;
      let dwellProgress = 0;
      let activePointerCleanup = null;

      function getDwellMs() {
        return clamp(readCssNumber(shell, "--ddp-dwell", 520), 280, 800);
      }

      function getSettleMs() {
        return clamp(readCssNumber(shell, "--ddp-settle", 220), 140, 380);
      }

      function getRejectMs() {
        return clamp(readCssNumber(shell, "--ddp-reject", 200), 120, 320);
      }

      function getEasing() {
        return readCssString(shell, "--ddp-ease", "cubic-bezier(0.22, 1, 0.36, 1)");
      }

      function addTimer(fn, ms) {
        const t = ctx.setTimeout(() => {
          timers.delete(t);
          fn();
        }, ms);
        timers.add(t);
        return t;
      }

      function clearAllTimers() {
        timers.forEach((t) => ctx.clearTimeout(t));
        timers.clear();
      }

      function stopDemoRaf() {
        if (demoRaf) {
          cancelAnimationFrame(demoRaf);
          demoRaf = 0;
        }
      }

      function cancelDwell() {
        if (dwellRaf) {
          cancelAnimationFrame(dwellRaf);
          dwellRaf = 0;
        }
        dwellTargetId = null;
        dwellProgress = 0;
        listEl.querySelectorAll(".ddp-dwell-wrap").forEach((el) => el.remove());
      }

      function clearActivePointer() {
        if (typeof activePointerCleanup === "function") {
          activePointerCleanup();
          activePointerCleanup = null;
        }
      }

      function clearAnimationsAndDemos() {
        clearAllTimers();
        stopDemoRaf();
        cancelDwell();
        if (state.drag && state.drag.isDemo) {
          endDragVisuals();
          state.drag = null;
        }
      }

      function cloneTree(arr) {
        return JSON.parse(JSON.stringify(arr));
      }

      function findNodeInfo(id, arr, parent) {
        const list = arr || state.tree;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (item.id === id) return { node: item, parent: parent || null, siblings: list, index: i };
          if (item.children) {
            const found = findNodeInfo(id, item.children, item);
            if (found) return found;
          }
        }
        return null;
      }

      function isDescendant(ancestorId, candidateId) {
        const info = findNodeInfo(ancestorId);
        if (!info || !info.node.children) return false;
        function walk(children) {
          for (let i = 0; i < children.length; i++) {
            const c = children[i];
            if (c.id === candidateId) return true;
            if (c.children && walk(c.children)) return true;
          }
          return false;
        }
        return walk(info.node.children);
      }

      function flattenVisible(arr, depth, out) {
        const list = arr || state.tree;
        const d = depth || 0;
        const res = out || [];
        list.forEach((n) => {
          res.push({ node: n, depth: d });
          if (n.type === "folder" && n.expanded && n.children && n.children.length) {
            flattenVisible(n.children, d + 1, res);
          }
        });
        return res;
      }

      function updateTelemetry(resultOverride) {
        if (resultOverride) state.lastResult = resultOverride;
        const dragSrc = state.drag ? state.drag.sourceId : "none";
        const zone = state.drag && state.drag.zone ? state.drag.zone : "idle";
        const ratio = state.drag && state.drag.hoverTargetId ? state.drag.ratio.toFixed(2) : "—";
        const dwellMs = Math.round(dwellProgress * getDwellMs());
        if (telDrag) telDrag.textContent = dragSrc;
        if (telRatio) telRatio.textContent = ratio;
        if (telZone) telZone.textContent = zone;
        if (telDwell) telDwell.textContent = `${dwellMs}ms`;
        if (telRes) telRes.textContent = state.lastResult;
      }

      function captureRects() {
        const map = new Map();
        listEl.querySelectorAll("[data-ddp-id]").forEach((el) => {
          map.set(el.getAttribute("data-ddp-id"), el.getBoundingClientRect());
        });
        return map;
      }

      function applyFlip(prevRects, baseDur) {
        const dur = scaledMs(shell, ctx, baseDur || getSettleMs());
        if (dur <= 0 || !prevRects) return;
        const ease = getEasing();
        listEl.querySelectorAll("[data-ddp-id]").forEach((el) => {
          const id = el.getAttribute("data-ddp-id");
          const prev = prevRects.get(id);
          if (!prev) return;
          const next = el.getBoundingClientRect();
          const dx = prev.left - next.left;
          const dy = prev.top - next.top;
          if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
          el.style.transition = "none";
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
          void el.offsetHeight;
          el.style.transition = `transform ${dur}ms ${ease}`;
          el.style.transform = "translate3d(0, 0, 0)";
          addTimer(() => {
            el.style.transition = "";
            el.style.transform = "";
          }, dur + 36);
        });
      }

      function renderTree(withFlip, flipDur) {
        const prevRects = withFlip ? captureRects() : null;
        const rows = flattenVisible();
        listEl.querySelectorAll(".ddp-row").forEach((el) => el.remove());

        rows.forEach(({ node, depth }) => {
          const row = document.createElement("div");
          row.className = "ddp-row";
          if (node.locked) row.classList.add("is-locked");
          if (state.drag && state.drag.sourceId === node.id) row.classList.add("is-drag-source");
          row.setAttribute("data-ddp-id", node.id);
          row.setAttribute("data-depth", String(depth));
          row.setAttribute("data-type", node.type);
          if (node.type === "folder") row.setAttribute("data-expanded", String(Boolean(node.expanded)));
          row.style.paddingLeft = `${9 + depth * 18}px`;

          const chevronHtml = node.type === "folder"
            ? `<span class="ddp-chevron" data-ddp-toggle="${escHtml(node.id)}">${svgChevron()}</span>`
            : "";

          const badgeHtml = node.locked
            ? '<span class="ddp-tag is-lock">Locked</span>'
            : (node.type === "folder"
              ? `<span class="ddp-tag">${node.children.length}</span>`
              : "");

          row.innerHTML = `
            <span class="ddp-grip" aria-hidden="true">${svgGrip()}</span>
            ${chevronHtml}
            <span class="ddp-icon" aria-hidden="true">${node.locked ? svgLock() : (node.type === "folder" ? svgFolder() : svgFile())}</span>
            <span class="ddp-name">${escHtml(node.name)}</span>
            <span class="ddp-status-slot" data-slot></span>
            ${badgeHtml}
          `;

          if (!node.locked) {
            row.addEventListener("pointerdown", (e) => onRowPointerDown(e, node.id));
          }

          const toggleEl = row.querySelector("[data-ddp-toggle]");
          if (toggleEl && !node.locked) {
            toggleEl.addEventListener("click", (e) => {
              e.stopPropagation();
              clearAnimationsAndDemos();
              node.expanded = !node.expanded;
              renderTree(true, getSettleMs());
              updateTelemetry(node.expanded ? `expanded ${node.name}` : `collapsed ${node.name}`);
            });
          }

          listEl.appendChild(row);
        });

        if (withFlip && prevRects) applyFlip(prevRects, flipDur || getSettleMs());
      }

      function clearDropIndicators() {
        beamEl.classList.remove("is-visible");
        listEl.querySelectorAll(".ddp-row").forEach((r) => {
          r.classList.remove("is-drop-inside", "is-drop-forbidden");
          const slot = r.querySelector("[data-slot]");
          if (slot && !slot.querySelector(".ddp-dwell-wrap")) slot.innerHTML = "";
        });
        ghostEl.classList.remove("is-forbidden");
      }

      function startDwellIfNeeded(targetId) {
        const info = findNodeInfo(targetId);
        if (!info || info.node.type !== "folder" || info.node.locked || info.node.expanded) {
          cancelDwell();
          return;
        }
        if (dwellTargetId === targetId && dwellRaf) return;
        cancelDwell();

        dwellTargetId = targetId;
        dwellStartTs = performance.now();
        const dwellBase = getDwellMs();
        const delayMs = scaledMs(shell, ctx, dwellBase);
        const circ = 2 * Math.PI * 5.5;

        const rowEl = listEl.querySelector(`[data-ddp-id="${cssEscape(targetId)}"]`);
        const slot = rowEl ? rowEl.querySelector("[data-slot]") : null;
        let arcEl = null;
        let labelEl = null;
        if (slot) {
          slot.innerHTML = `
            <span class="ddp-dwell-wrap">
              <svg class="ddp-dwell-svg" viewBox="0 0 16 16" aria-hidden="true">
                <circle class="ddp-dwell-track" cx="8" cy="8" r="5.5"></circle>
                <circle class="ddp-dwell-arc" cx="8" cy="8" r="5.5" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}"></circle>
              </svg>
              <span data-dwell-ms>0ms</span>
            </span>
          `;
          arcEl = slot.querySelector(".ddp-dwell-arc");
          labelEl = slot.querySelector("[data-dwell-ms]");
        }

        function tick(now) {
          if (!state.drag || dwellTargetId !== targetId) return;
          const elapsed = now - dwellStartTs;
          const pct = delayMs <= 0 ? 1 : Math.min(1, elapsed / delayMs);
          dwellProgress = pct;

          if (arcEl) arcEl.setAttribute("stroke-dashoffset", (circ * (1 - pct)).toFixed(2));
          if (labelEl) labelEl.textContent = `${Math.round(pct * dwellBase)}ms`;
          updateTelemetry(`dwell ${Math.round(pct * 100)}%`);

          if (pct >= 1) {
            cancelDwell();
            info.node.expanded = true;
            renderTree(true, getSettleMs());
            applyDropIndicators(state.drag.hoverTargetId, state.drag.zone, state.drag.ratio);
            updateTelemetry(`auto-expanded ${info.node.name}`);
            ctx.emit(`Drag Drop Placement · dwell auto-expanded ${info.node.name} after ${dwellBase}ms`);
            return;
          }
          dwellRaf = requestAnimationFrame(tick);
        }
        dwellRaf = requestAnimationFrame(tick);
      }

      function applyDropIndicators(targetId, zone, ratio) {
        clearDropIndicators();
        zonePill.setAttribute("data-zone", zone || "idle");
        zonePill.textContent = zone ? `${zone} (${ratio.toFixed(2)})` : "idle";

        if (!targetId || !zone) {
          cancelDwell();
          return;
        }

        const rowEl = listEl.querySelector(`[data-ddp-id="${cssEscape(targetId)}"]`);
        if (!rowEl) return;

        if (zone === "forbidden") {
          cancelDwell();
          rowEl.classList.add("is-drop-forbidden");
          ghostEl.classList.add("is-forbidden");
          const slot = rowEl.querySelector("[data-slot]");
          if (slot) slot.innerHTML = '<span class="ddp-forbidden-badge">Blocked</span>';
          return;
        }

        if (zone === "inside") {
          rowEl.classList.add("is-drop-inside");
          startDwellIfNeeded(targetId);
          return;
        }

        cancelDwell();
        const depth = Number(rowEl.getAttribute("data-depth")) || 0;
        const listRect = listEl.getBoundingClientRect();
        const rowRect = rowEl.getBoundingClientRect();
        const topY = zone === "before" ? (rowRect.top - listRect.top) : (rowRect.bottom - listRect.top);
        beamEl.style.top = `${topY.toFixed(1)}px`;
        beamEl.style.left = `${12 + depth * 18}px`;
        beamEl.classList.add("is-visible");
      }

      function positionGhostAtClient(clientX, clientY) {
        const sr = shell.getBoundingClientRect();
        const ghostW = ghostEl.offsetWidth || 120;
        const maxGx = Math.max(4, Math.round(sr.width - ghostW - 4));
        const gx = clamp(Math.round(clientX - sr.left + 10), 4, maxGx);
        const gy = clamp(Math.round(clientY - sr.top - 15), 4, Math.max(4, Math.round(sr.height - 34)));
        ghostEl.style.transform = `translate3d(${gx}px, ${gy}px, 0)`;
      }

      function beginDragVisuals(sourceId, startX, startY) {
        const info = findNodeInfo(sourceId);
        if (!info) return;
        const srcRow = listEl.querySelector(`[data-ddp-id="${cssEscape(sourceId)}"]`);
        if (srcRow) srcRow.classList.add("is-drag-source");
        ghostEl.innerHTML = `
          <span class="ddp-icon">${info.node.type === "folder" ? svgFolder() : svgFile()}</span>
          <span>${escHtml(info.node.name)}</span>
        `;
        ghostEl.style.transition = "none";
        ghostEl.style.opacity = "0.96";
        positionGhostAtClient(startX, startY);
      }

      function endDragVisuals() {
        cancelDwell();
        clearDropIndicators();
        listEl.querySelectorAll(".is-drag-source").forEach((el) => el.classList.remove("is-drag-source"));
        ghostEl.style.transition = "none";
        ghostEl.style.opacity = "0";
        ghostEl.style.transform = "translate3d(0, 0, 0)";
        ghostEl.style.left = "0px";
        ghostEl.style.top = "0px";
        zonePill.setAttribute("data-zone", "idle");
        zonePill.textContent = "idle";
      }

      function evaluatePointer(clientX, clientY) {
        if (!state.drag) return;
        positionGhostAtClient(clientX, clientY);

        const rowEls = Array.from(listEl.querySelectorAll(".ddp-row"));
        let hit = null;
        for (let i = 0; i < rowEls.length; i++) {
          const r = rowEls[i];
          const rect = r.getBoundingClientRect();
          if (clientY >= rect.top - 2 && clientY <= rect.bottom + 2 && clientX >= rect.left - 32 && clientX <= rect.right + 32) {
            hit = { el: r, rect };
            break;
          }
        }

        if (!hit) {
          state.drag.hoverTargetId = null;
          state.drag.zone = null;
          state.drag.ratio = 0;
          applyDropIndicators(null, null, 0);
          updateTelemetry("outside list");
          return;
        }

        const targetId = hit.el.getAttribute("data-ddp-id");
        const targetInfo = findNodeInfo(targetId);
        const ratio = clamp((clientY - hit.rect.top) / Math.max(1, hit.rect.height), 0, 1);

        let zone = "after";
        if (targetInfo && targetInfo.node.locked) {
          zone = "forbidden";
        } else if (targetId === state.drag.sourceId || isDescendant(state.drag.sourceId, targetId)) {
          zone = "forbidden";
        } else if (targetInfo && targetInfo.node.type === "folder") {
          if (ratio < 0.25) zone = "before";
          else if (ratio <= 0.75) zone = "inside";
          else zone = "after";
        } else {
          zone = ratio < 0.5 ? "before" : "after";
        }

        state.drag.hoverTargetId = targetId;
        state.drag.zone = zone;
        state.drag.ratio = ratio;

        applyDropIndicators(targetId, zone, ratio);
        updateTelemetry(`zone=${zone}`);
      }

      function flashRowRollback(rowId) {
        const row = listEl.querySelector(`[data-ddp-id="${cssEscape(rowId)}"]`);
        if (!row || isReducedMotion(shell, ctx)) return;
        row.classList.remove("is-rollback-flash");
        void row.offsetWidth;
        row.classList.add("is-rollback-flash");
      }

      function animateRejectRebound(sourceId, reasonLabel) {
        const srcRow = listEl.querySelector(`[data-ddp-id="${cssEscape(sourceId)}"]`);
        const dur = scaledMs(shell, ctx, getRejectMs());
        cancelDwell();

        if (srcRow && dur > 0) {
          const sr = shell.getBoundingClientRect();
          const rr = srcRow.getBoundingClientRect();
          ghostEl.style.transition = `transform ${dur}ms ${getEasing()}, opacity ${dur}ms ease`;
          ghostEl.style.transform = `translate3d(${Math.round(rr.left - sr.left + 8)}px, ${Math.round(rr.top - sr.top + 2)}px, 0)`;
          ghostEl.style.opacity = "0.22";
          addTimer(() => {
            endDragVisuals();
            state.drag = null;
            flashRowRollback(sourceId);
            updateTelemetry(`rejected (${reasonLabel})`);
            ctx.emit(`Drag Drop Placement · forbidden target rejected → rebounded ${sourceId}`);
          }, dur + 20);
        } else {
          endDragVisuals();
          state.drag = null;
          updateTelemetry(`rejected (${reasonLabel})`);
          ctx.emit(`Drag Drop Placement · forbidden target rejected → ${sourceId} kept in place`);
        }
      }

      function commitDrop(options) {
        if (!state.drag) return;
        const opts = options || {};
        const { sourceId, hoverTargetId, zone } = state.drag;

        if (!hoverTargetId || !zone || zone === "forbidden") {
          animateRejectRebound(sourceId, zone === "forbidden" ? "locked/descendant" : "outside");
          return;
        }

        const srcInfo = findNodeInfo(sourceId);
        const tgtInfo = findNodeInfo(hoverTargetId);
        if (!srcInfo || !tgtInfo) {
          endDragVisuals();
          state.drag = null;
          return;
        }

        const preMoveSnapshot = cloneTree(state.tree);
        const prevRects = captureRects();

        const [moved] = srcInfo.siblings.splice(srcInfo.index, 1);
        const freshTarget = findNodeInfo(hoverTargetId);
        if (zone === "inside" && freshTarget && freshTarget.node.type === "folder" && !freshTarget.node.locked) {
          freshTarget.node.expanded = true;
          freshTarget.node.children.push(moved);
        } else if (freshTarget) {
          const insertIdx = zone === "before" ? freshTarget.index : freshTarget.index + 1;
          freshTarget.siblings.splice(insertIdx, 0, moved);
        }

        endDragVisuals();
        state.drag = null;
        renderTree(false);
        applyFlip(prevRects, getSettleMs());

        if (opts.simulateFailure) {
          zonePill.setAttribute("data-zone", "syncing");
          zonePill.textContent = "syncing…";
          const movedRow = listEl.querySelector(`[data-ddp-id="${cssEscape(sourceId)}"]`);
          if (movedRow) {
            movedRow.classList.add("is-pending-sync");
            const slot = movedRow.querySelector("[data-slot]");
            if (slot) slot.innerHTML = '<span class="ddp-sync-badge">Syncing…</span>';
          }
          updateTelemetry("optimistic move → syncing");
          ctx.emit(`Drag Drop Placement · optimistic move ${moved.name} → awaiting server confirmation`);

          const waitFail = isReducedMotion(shell, ctx) ? 80 : Math.round(340 * getDurationFactor(shell));
          addTimer(() => {
            const beforeRollbackRects = captureRects();
            state.tree = preMoveSnapshot;
            renderTree(false);
            applyFlip(beforeRollbackRects, getRejectMs());
            flashRowRollback(sourceId);
            zonePill.setAttribute("data-zone", "rollback");
            zonePill.textContent = "rolled back";
            updateTelemetry(`rollback:${sourceId} (0 state lost)`);
            ctx.emit(`Drag Drop Placement · move failed (409) → restored exact tree snapshot with 0 lost state`);
            addTimer(() => {
              if (!state.drag) {
                zonePill.setAttribute("data-zone", "idle");
                zonePill.textContent = "idle";
              }
            }, isReducedMotion(shell, ctx) ? 200 : 900);
          }, waitFail);
          return;
        }

        updateTelemetry(`${moved.name} → ${zone} ${freshTarget ? freshTarget.node.name : ""}`);
        ctx.emit(`Drag Drop Placement · placed ${moved.name} ${zone} ${freshTarget ? freshTarget.node.name : ""}`);
      }

      function onRowPointerDown(e, sourceId) {
        if (e.button !== undefined && e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest("[data-ddp-toggle]")) return;
        clearAnimationsAndDemos();
        clearActivePointer();

        const startX = e.clientX;
        const startY = e.clientY;
        let draggingStarted = false;

        function onMove(ev) {
          const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
          if (!draggingStarted) {
            if (dist < 4) return;
            draggingStarted = true;
            state.drag = { sourceId, hoverTargetId: null, zone: null, ratio: 0, isDemo: false };
            beginDragVisuals(sourceId, ev.clientX, ev.clientY);
          }
          evaluatePointer(ev.clientX, ev.clientY);
        }

        function cleanup() {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
        }

        function onUp() {
          cleanup();
          activePointerCleanup = null;
          if (draggingStarted) commitDrop({ simulateFailure: false });
        }

        activePointerCleanup = cleanup;
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      }

      function runDemoDrag(sourceId, targetId, targetRatio, holdMs, options) {
        clearAnimationsAndDemos();
        const opts = options || {};
        const srcRow = listEl.querySelector(`[data-ddp-id="${cssEscape(sourceId)}"]`);
        const tgtRow = listEl.querySelector(`[data-ddp-id="${cssEscape(targetId)}"]`);
        if (!srcRow || !tgtRow) return;

        const srcRect = srcRow.getBoundingClientRect();
        const tgtRect = tgtRow.getBoundingClientRect();
        const startX = srcRect.left + srcRect.width * 0.45;
        const startY = srcRect.top + srcRect.height * 0.5;
        const endX = tgtRect.left + tgtRect.width * 0.45;
        const endY = tgtRect.top + tgtRect.height * targetRatio;

        state.drag = { sourceId, hoverTargetId: null, zone: null, ratio: 0, isDemo: true };
        beginDragVisuals(sourceId, startX, startY);

        const moveDur = scaledMs(shell, ctx, 220);
        const startTs = performance.now();

        function step(now) {
          if (!state.drag || !state.drag.isDemo) return;
          const t = moveDur <= 0 ? 1 : Math.min(1, (now - startTs) / moveDur);
          const eased = 1 - Math.pow(1 - t, 3);
          const cx = startX + (endX - startX) * eased;
          const cy = startY + (endY - startY) * eased;
          evaluatePointer(cx, cy);
          if (t < 1) {
            demoRaf = requestAnimationFrame(step);
          } else {
            demoRaf = 0;
            if (typeof opts.onArrive === "function") {
              opts.onArrive();
              return;
            }
            const waitHold = isReducedMotion(shell, ctx) ? 40 : Math.round(holdMs * getDurationFactor(shell));
            addTimer(() => {
              if (!state.drag || !state.drag.isDemo) return;
              commitDrop({ simulateFailure: Boolean(opts.simulateFailure) });
            }, waitHold);
          }
        }
        demoRaf = requestAnimationFrame(step);
      }

      function demoBefore() {
        reset();
        runDemoDrag("motion-timings.md", "surface-rules.md", 0.14, 240, { simulateFailure: false });
      }

      function demoInsideDwell() {
        reset();
        runDemoDrag("motion-timings.md", "components", 0.5, getDwellMs() + 260, { simulateFailure: false });
      }

      function demoForbidden() {
        reset();
        runDemoDrag("surface-rules.md", "release-locked", 0.5, 320, { simulateFailure: false });
      }

      function demoFailRollback() {
        reset();
        runDemoDrag("motion-timings.md", "surface-rules.md", 0.14, 220, { simulateFailure: true });
      }

      function demoRapidInterrupt() {
        reset();
        ctx.emit("Drag Drop Placement · rapid interrupt: hover dwell → mid-dwell cancel → redirect to before");
        runDemoDrag("motion-timings.md", "components", 0.5, getDwellMs(), {
          onArrive() {
            const abortDelay = isReducedMotion(shell, ctx) ? 30 : Math.max(90, Math.round(getDwellMs() * getDurationFactor(shell) * 0.45));
            addTimer(() => {
              if (!state.drag || !state.drag.isDemo) return;
              const tgtRow = listEl.querySelector('[data-ddp-id="surface-rules.md"]');
              if (!tgtRow) return;
              const rect = tgtRow.getBoundingClientRect();
              evaluatePointer(rect.left + rect.width * 0.45, rect.top + rect.height * 0.14);
              ctx.emit("Drag Drop Placement · mid-dwell cancelled cleanly → redirected to before surface-rules.md");
              addTimer(() => {
                if (!state.drag || !state.drag.isDemo) return;
                commitDrop({ simulateFailure: false });
              }, isReducedMotion(shell, ctx) ? 30 : Math.round(160 * getDurationFactor(shell)));
            }, abortDelay);
          }
        });
      }

      shell.querySelectorAll("[data-ddp-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-ddp-act");
          if (act === "before") demoBefore();
          else if (act === "inside") demoInsideDwell();
          else if (act === "forbidden") demoForbidden();
          else if (act === "rollback") demoFailRollback();
          else if (act === "interrupt") demoRapidInterrupt();
          else if (act === "reset") {
            reset();
            ctx.emit("Drag Drop Placement · tree reset");
          }
        });
      });

      function trigger() {
        demoInsideDwell();
      }

      function reset() {
        clearActivePointer();
        clearAllTimers();
        stopDemoRaf();
        cancelDwell();
        endDragVisuals();
        state.drag = null;
        state.tree = createInitialTree();
        renderTree(false);
        updateTelemetry("ready");
      }

      function destroy() {
        clearActivePointer();
        clearAllTimers();
        stopDemoRaf();
        cancelDwell();
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        replay: trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 43. Voice Activity Envelope (Feedback)
   * ========================================================================== */
  reg.register({
    id: "voice-activity-envelope",
    title: "Voice Activity Envelope",
    category: "Feedback",
    tagline: "Asymmetric low-latency voice envelope (fast attack, smooth exponential release), noise-floor silence gating, and continuous morph from idle mic button to obsidian listening capsule, paused freeze, and indeterminate transcribing sweep (simulated audio source).",
    specLabel: "35ms attack · 180ms release · gate",
    hint: "Morph between Idle button and obsidian listening capsule, inject speech bursts, hold noise floor to test silence gating, pause to freeze, or run Rapid Interrupt.",
    triggers: "Idle ↔ Capsule Morph · Speech Burst · Noise-Floor Gate · Pause Freeze · Transcribe · Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--vae-attack", label: "Attack Speed", type: "range", min: 20, max: 90, step: 5, unit: "ms", value: 35 },
      { key: "--vae-release", label: "Release Decay", type: "range", min: 100, max: 340, step: 10, unit: "ms", value: 180 },
      { key: "--vae-floor", label: "Noise-Floor Gate", type: "range", min: 5, max: 35, step: 1, unit: "%", value: 14 },
      { key: "--vae-morph", label: "Capsule Morph", type: "range", min: 160, max: 400, step: 20, unit: "ms", value: 240 }
    ],
    notes: "Built specifically for non-blocking voice dictation bars rather than looping audio visualizers or decibel history charts. Computes an asymmetric exponential follower (fast 35ms attack for immediate voice confirmation vs 180ms exponential release for calm falloff) gated strictly by an adjustable noise-floor threshold so ambient room hum rests as calm static dots. A single capsule vessel morphs continuously from an idle mic trigger pill into the obsidian listening bar, freezes live band heights on Pause, and collapses the 7 bars horizontally into an indeterminate transcribing sweep without fabricating percentage progress. Uses an explicitly labeled simulated audio cadence with zero microphone access.",
    useWhen: [
      "AI composer or document dictation micro-bars that need low-latency listening, silence-gated stillness, paused freeze, and transcribing convergence states",
      "Compact floating voice controls where a single vessel morphs cleanly from a resting mic button into an active dictation capsule without modal disruption"
    ],
    avoidWhen: [
      "Decorative music player equalizers or multi-band audio decks (use tempo-audio instead)",
      "Long-term acoustic telemetry or decibel history dashboards (use telemetry-matrix instead)"
    ],
    scenarios: [
      "Clicking Start Dictation / Idle to watch the single pill vessel morph continuously between compact surface button and full obsidian listening capsule",
      "Holding Noise Floor while tuning the gate threshold slider so room noise below threshold remains strictly silent at 3px resting dots",
      "Pausing mid-speech to freeze the envelope bars, converging into the indeterminate transcribing sweep, or firing Rapid Interrupt to verify zero orphaned timers or width glitches"
    ],
    getExportCode(params) {
      const p = params || {};
      const attack = clamp(parseFloat(p["--vae-attack"]) || 35, 20, 90);
      const release = clamp(parseFloat(p["--vae-release"]) || 180, 100, 340);
      const floor = clamp(parseFloat(p["--vae-floor"]) || 14, 5, 35);
      const morph = clamp(parseFloat(p["--vae-morph"]) || 240, 160, 400);
      const html = `<div class="vae-wrap" id="vae">
  <div class="vae-dock" id="vae-dock">
    <div class="vae-capsule" id="vae-cap" data-phase="listening">
      <button type="button" class="vae-idle-btn" id="vae-start">Start Dictation</button>
      <div class="vae-active">
        <span class="vae-dot"></span>
        <div class="vae-slot">
          <svg class="vae-svg" id="vae-svg" viewBox="0 0 46 24" fill="none">
            <rect data-b="0" x="1" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="1" x="8" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="2" x="15" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="3" x="22" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="4" x="29" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="5" x="36" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
            <rect data-b="6" x="43" y="10.5" width="3" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
          </svg>
          <div class="vae-sweep"></div>
          <div class="vae-check">✓</div>
        </div>
        <span class="vae-label" id="vae-label">Listening · simulated audio</span>
        <button type="button" class="vae-chip" id="vae-pause">Pause</button>
        <button type="button" class="vae-chip is-go" id="vae-go">Transcribe</button>
      </div>
    </div>
  </div>
  <div class="vae-bar">
    <button type="button" data-act="idle">Idle / Morph</button>
    <button type="button" data-act="burst">Speech Burst</button>
    <button type="button" data-act="noise">Noise Floor</button>
    <button type="button" data-act="interrupt">Rapid Interrupt</button>
  </div>
</div>`;
      const css = `.vae-wrap { --vae-attack: ${attack}ms; --vae-release: ${release}ms; --vae-floor: ${floor}%; --vae-morph: ${morph}ms; max-width: 420px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 10px; align-items: center; }
.vae-dock { width: 100%; display: flex; justify-content: center; }
.vae-capsule { position: relative; height: 44px; width: 100%; border-radius: 999px; background: #14161a; color: #f5f6f8; border: 1px solid rgba(255,255,255,.14); overflow: hidden; transition: width var(--vae-morph) cubic-bezier(0.22,1,0.36,1), background-color var(--vae-morph) ease, color var(--vae-morph) ease; }
.vae-capsule[data-phase="idle"] { width: 164px; background: #fff; color: #14161a; border-color: #cfd5e2; }
.vae-idle-btn { position: absolute; inset: 0; border: 0; background: transparent; color: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; opacity: 0; pointer-events: none; transition: opacity var(--vae-morph) ease; }
.vae-capsule[data-phase="idle"] .vae-idle-btn { opacity: 1; pointer-events: auto; }
.vae-active { width: 100%; height: 100%; padding: 0 8px 0 12px; display: flex; align-items: center; gap: 8px; transition: opacity var(--vae-morph) ease; }
.vae-capsule[data-phase="idle"] .vae-active { opacity: 0; pointer-events: none; }
.vae-dot { width: 8px; height: 8px; border-radius: 50%; background: #4e80ff; flex-shrink: 0; }
.vae-capsule[data-phase="paused"] .vae-dot { background: #f5b041; }
.vae-capsule[data-phase="ready"] .vae-dot { background: #34d399; }
.vae-slot { position: relative; width: 48px; height: 24px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
.vae-svg { width: 46px; height: 24px; transition: opacity var(--vae-morph) ease, transform var(--vae-morph) ease; }
.vae-capsule[data-phase="paused"] .vae-svg { opacity: 0.54; }
.vae-capsule[data-phase="transcribing"] .vae-svg, .vae-capsule[data-phase="ready"] .vae-svg { opacity: 0; transform: scaleX(0.32); }
.vae-sweep { position: absolute; width: 46px; height: 6px; border-radius: 999px; background: rgba(255,255,255,.14); overflow: hidden; opacity: 0; transform: scaleX(0.55); transition: opacity var(--vae-morph) ease, transform var(--vae-morph) ease; }
.vae-sweep::after { content: ""; position: absolute; inset: 0 auto 0 -46%; width: 48%; background: linear-gradient(90deg, transparent, #7aa0ff, transparent); animation: vaeSweep 1.1s ease-in-out infinite; }
.vae-capsule[data-phase="transcribing"] .vae-sweep { opacity: 1; transform: scaleX(1); }
@keyframes vaeSweep { 0% { transform: translateX(0); } 100% { transform: translateX(300%); } }
.vae-check { position: absolute; width: 20px; height: 20px; border-radius: 50%; background: rgba(52,211,153,.18); color: #34d399; font-size: 11px; display: grid; place-items: center; opacity: 0; transform: scale(0.75); transition: opacity var(--vae-morph) ease, transform var(--vae-morph) ease; }
.vae-capsule[data-phase="ready"] .vae-check { opacity: 1; transform: scale(1); }
.vae-label { flex: 1; font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vae-chip { height: 26px; padding: 0 9px; border-radius: 999px; border: 0; background: rgba(255,255,255,.12); color: #f5f6f8; font-size: 11px; cursor: pointer; }
.vae-chip.is-go { background: #2257f2; }
.vae-bar { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.vae-bar button { height: 28px; padding: 0 9px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 11.5px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .vae-capsule, .vae-svg, .vae-sweep, .vae-check { transition-duration: 0.01ms !important; } .vae-sweep::after { animation: none; left: 25%; width: 50%; } }`;
      const js = `const root = document.getElementById("vae");
const cap = document.getElementById("vae-cap");
const label = document.getElementById("vae-label");
const pauseBtn = document.getElementById("vae-pause");
const goBtn = document.getElementById("vae-go");
const rects = Array.from(document.querySelectorAll("#vae-svg rect[data-b]"));
const ATTACK = ${attack}, RELEASE = ${release}, FLOOR = ${floor} / 100, MORPH = ${morph};
const W = [0.56, 0.78, 0.95, 1.0, 0.91, 0.74, 0.52];
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let phase = "listening", holdNoise = false, bands = [0,0,0,0,0,0,0], burst = [], tClock = 0, lastTs = performance.now(), trTimer = null, intTimers = [];
function setPhase(next) {
  clearTimeout(trTimer); phase = next; cap.setAttribute("data-phase", next);
  label.textContent = next === "paused" ? "Paused · frozen" : next === "transcribing" ? "Transcribing…" : next === "ready" ? "Ready" : "Listening · simulated";
  pauseBtn.style.display = (next === "listening" || next === "paused") ? "" : "none";
  pauseBtn.textContent = next === "paused" ? "Resume" : "Pause";
  goBtn.textContent = (next === "listening" || next === "paused") ? "Transcribe" : "Listen";
  if (next === "transcribing") trTimer = setTimeout(() => { if (phase === "transcribing") setPhase("ready"); }, 1400);
}
function sample(c, dt) {
  const hum = 0.065 + 0.02 * Math.sin(c * 11) + 0.014 * Math.cos(c * 19);
  if (holdNoise) return Math.min(0.11, Math.max(0.03, hum));
  if (burst.length) { burst[0].t -= dt; const v = burst[0].v; if (burst[0].t <= 0) burst.shift(); return v; }
  const cyc = c % 4.2;
  if (cyc >= 0.4 && cyc < 0.75) return 0.78; if (cyc >= 0.85 && cyc < 1.2) return 0.88; if (cyc >= 2.2 && cyc < 2.6) return 0.72;
  return Math.max(0.03, hum);
}
function loop(now) {
  const dt = Math.min(50, Math.max(4, now - lastTs)); lastTs = now;
  if (phase === "listening") {
    tClock += dt / 1000;
    const raw = sample(tClock, dt / 1000);
    const target = raw >= FLOOR ? Math.min(1, (raw - FLOOR) / Math.max(0.05, 1 - FLOOR)) : 0;
    const aA = reduceMotion() ? 1 : 1 - Math.exp(-dt / ATTACK), aR = reduceMotion() ? 1 : 1 - Math.exp(-dt / RELEASE);
    for (let i = 0; i < 7; i++) {
      const bt = target > 0 ? Math.min(1, target * W[i] * (0.88 + 0.12 * Math.sin(tClock * (13 + i * 2.5)))) : 0;
      bands[i] += (bt - bands[i]) * (bt > bands[i] ? aA : aR);
      if (bands[i] < 0.008 && bt === 0) bands[i] = 0;
      const h = 3 + bands[i] * 18;
      rects[i].setAttribute("height", h.toFixed(1)); rects[i].setAttribute("y", ((24 - h) / 2).toFixed(1));
      rects[i].setAttribute("fill", h > 3.4 ? "#6f9bff" : "rgba(255,255,255,.35)");
    }
  }
  requestAnimationFrame(loop);
}
document.getElementById("vae-start").addEventListener("click", () => setPhase("listening"));
pauseBtn.addEventListener("click", () => setPhase(phase === "paused" ? "listening" : "paused"));
goBtn.addEventListener("click", () => setPhase(phase === "listening" || phase === "paused" ? "transcribing" : "listening"));
root.querySelector('[data-act="idle"]').addEventListener("click", () => setPhase(phase === "idle" ? "listening" : "idle"));
root.querySelector('[data-act="burst"]').addEventListener("click", () => { holdNoise = false; if (phase !== "listening") setPhase("listening"); burst = [{ v: 0.88, t: 0.18 }, { v: 0.95, t: 0.22 }, { v: 0.65, t: 0.16 }]; });
root.querySelector('[data-act="noise"]').addEventListener("click", () => { holdNoise = !holdNoise; if (holdNoise) burst = []; });
root.querySelector('[data-act="interrupt"]').addEventListener("click", () => {
  intTimers.forEach(clearTimeout); intTimers = [];
  setPhase("idle");
  intTimers.push(setTimeout(() => setPhase("listening"), Math.round(MORPH * 0.5)));
  intTimers.push(setTimeout(() => setPhase("transcribing"), Math.round(MORPH * 1.05)));
  intTimers.push(setTimeout(() => { setPhase("listening"); burst = [{ v: 0.9, t: 0.22 }]; }, Math.round(MORPH * 1.6)));
});
requestAnimationFrame(loop);`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "vae-shell";
      shell.innerHTML = `
        <div class="vae-dock" data-dock>
          <div class="vae-capsule" data-capsule data-phase="listening" role="region" aria-label="Voice activity dictation capsule">
            <div class="vae-pill-bg" aria-hidden="true">
              <span class="vae-pill-cap is-left" data-pill-left></span>
              <span class="vae-pill-mid" data-pill-mid></span>
              <span class="vae-pill-cap is-right" data-pill-right></span>
            </div>
            <button type="button" class="vae-idle-trigger" data-idle-start>
              <span class="vae-mic-dot" aria-hidden="true">${svgMic()}</span>
              <span>Start Dictation</span>
            </button>
            <div class="vae-active-row">
              <span class="vae-dot" aria-hidden="true"></span>
              <div class="vae-visual-slot" aria-hidden="true">
                <svg class="vae-bars-svg" data-bars-svg viewBox="0 0 46 24" fill="none">
                  <rect data-bar="0" x="1" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="1" x="8" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="2" x="15" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="3" x="22" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="4" x="29" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="5" x="36" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                  <rect data-bar="6" x="43" y="10.5" width="3" height="3" rx="1.5" fill="var(--vae-amp-rest)" />
                </svg>
                <div class="vae-sweep-pill"></div>
                <div class="vae-ready-badge">
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3.5 8.5 6.5 11.5 12.5 5" />
                  </svg>
                </div>
              </div>
              <div class="vae-status-text">
                <span class="vae-phase-label" data-phase-label>Listening · simulated</span>
                <span class="vae-timer" data-timer>00:00</span>
              </div>
              <div class="vae-capsule-acts">
                <button type="button" class="vae-chip-btn" data-cap-pause>Pause</button>
                <button type="button" class="vae-chip-btn is-done" data-cap-action>Transcribe</button>
              </div>
            </div>
          </div>
        </div>

        <div class="vae-meter-card">
          <div class="vae-meter-row">
            <span>Raw Input</span>
            <div class="vae-track">
              <div class="vae-fill" data-raw-fill></div>
              <div class="vae-gate-marker" data-gate-marker style="left: 14%;" title="Noise-floor gate threshold"></div>
            </div>
            <span class="vae-meter-pct" data-raw-pct>0%</span>
          </div>
          <div class="vae-meter-row">
            <span>Envelope</span>
            <div class="vae-track">
              <div class="vae-fill is-env" data-env-fill></div>
            </div>
            <span class="vae-meter-pct" data-env-pct>0%</span>
          </div>
          <div class="vae-meter-foot">
            <span data-gate-status>gate=14% · silence gated</span>
            <span class="vae-source-pill">Simulated Audio · No Mic</span>
          </div>
        </div>

        <div class="vae-bar">
          <button type="button" class="vae-btn" data-vae-act="idle">Idle / Morph</button>
          <button type="button" class="vae-btn is-primary" data-vae-act="burst">Speech Burst</button>
          <button type="button" class="vae-btn" data-vae-act="noise" aria-pressed="false">Noise Floor</button>
          <button type="button" class="vae-btn" data-vae-act="pause">Pause</button>
          <button type="button" class="vae-btn" data-vae-act="transcribe">Transcribe</button>
          <button type="button" class="vae-btn is-accent" data-vae-act="interrupt">Rapid Interrupt</button>
        </div>

        <div class="vae-telemetry" data-telemetry>
          <span>phase: <b data-tel-phase>listening</b></span>
          <span>gate: <b data-tel-gate>14%</b></span>
          <span class="is-accent">env: <b data-tel-env>0.00</b></span>
          <span>capsule: <b data-tel-width>auto</b></span>
        </div>
      `;
      container.appendChild(shell);

      const dockEl = shell.querySelector("[data-dock]");
      const capsuleEl = shell.querySelector("[data-capsule]");
      const pillLeftEl = shell.querySelector("[data-pill-left]");
      const pillMidEl = shell.querySelector("[data-pill-mid]");
      const pillRightEl = shell.querySelector("[data-pill-right]");
      const idleStartBtn = shell.querySelector("[data-idle-start]");
      const phaseLabelEl = shell.querySelector("[data-phase-label]");
      const timerEl = shell.querySelector("[data-timer]");
      const capPauseBtn = shell.querySelector("[data-cap-pause]");
      const capActionBtn = shell.querySelector("[data-cap-action]");
      const barRects = Array.from(shell.querySelectorAll("[data-bars-svg] rect[data-bar]"));

      const rawFillEl = shell.querySelector("[data-raw-fill]");
      const envFillEl = shell.querySelector("[data-env-fill]");
      const rawPctEl = shell.querySelector("[data-raw-pct]");
      const envPctEl = shell.querySelector("[data-env-pct]");
      const gateMarkerEl = shell.querySelector("[data-gate-marker]");
      const gateStatusEl = shell.querySelector("[data-gate-status]");

      const noiseBtn = shell.querySelector('[data-vae-act="noise"]');
      const pauseBtn = shell.querySelector('[data-vae-act="pause"]');
      const telPhase = shell.querySelector("[data-tel-phase]");
      const telGate = shell.querySelector("[data-tel-gate]");
      const telEnv = shell.querySelector("[data-tel-env]");
      const telWidth = shell.querySelector("[data-tel-width]");

      const BAND_WEIGHTS = [0.56, 0.78, 0.95, 1.0, 0.91, 0.74, 0.52];

      const state = {
        phase: "listening",
        holdNoiseFloor: false,
        rawLevel: 0.07,
        envMain: 0,
        bands: [0, 0, 0, 0, 0, 0, 0],
        elapsedSec: 0,
        burstQueue: [],
        seq: 0
      };

      let rafId = 0;
      let transcribeTimer = null;
      const interruptTimers = [];
      let lastFrameTs = performance.now();
      let cadenceClock = 0;
      let lastTelTs = 0;

      function getAttackMs() {
        return clamp(readCssNumber(shell, "--vae-attack", 35), 20, 90);
      }

      function getReleaseMs() {
        return clamp(readCssNumber(shell, "--vae-release", 180), 100, 340);
      }

      function getFloorPct() {
        return clamp(readCssNumber(shell, "--vae-floor", 14), 5, 35);
      }

      function getMorphMs() {
        return clamp(readCssNumber(shell, "--vae-morph", 240), 160, 400);
      }

      function clearPhaseTimers() {
        if (transcribeTimer !== null) {
          ctx.clearTimeout(transcribeTimer);
          transcribeTimer = null;
        }
      }

      function clearInterruptTimers() {
        while (interruptTimers.length) {
          ctx.clearTimeout(interruptTimers.pop());
        }
      }

      function formatClock(sec) {
        const s = Math.floor(sec);
        const mm = String(Math.floor(s / 60)).padStart(2, "0");
        const ss = String(s % 60).padStart(2, "0");
        return `${mm}:${ss}`;
      }

      function syncCapsuleWidth() {
        const avail = capsuleEl.clientWidth > 60 ? capsuleEl.clientWidth : (dockEl.clientWidth > 60 ? dockEl.clientWidth : (shell.closest(".ml-card-stage") ? 286 : 416));
        const idleW = Math.min(168, avail);
        const activeW = Math.min(432, avail);
        const w = Math.round(state.phase === "idle" ? idleW : activeW);
        const capR = shell.closest(".ml-card-stage") ? 20 : 22;
        const halfW = w / 2;
        const midW = Math.max(1, w - capR * 2 + 1);
        if (pillLeftEl) pillLeftEl.style.transform = `translate3d(${(-halfW).toFixed(1)}px, 0, 0)`;
        if (pillRightEl) pillRightEl.style.transform = `translate3d(${(halfW - capR).toFixed(1)}px, 0, 0)`;
        if (pillMidEl) pillMidEl.style.transform = `scaleX(${midW.toFixed(1)})`;
        if (telWidth) telWidth.textContent = `${w}px`;
      }

      function syncGateMarker() {
        const pct = getFloorPct();
        gateMarkerEl.style.left = `${pct}%`;
        if (telGate) telGate.textContent = `${pct}%`;
      }

      function paintBars() {
        const rm = isReducedMotion(shell, ctx);
        const gate = getFloorPct() / 100;
        const above = state.phase === "listening" && state.rawLevel >= gate;
        for (let i = 0; i < 7; i++) {
          const rect = barRects[i];
          if (!rect) continue;
          let h;
          if (state.phase === "paused") {
            h = 3 + state.bands[i] * 18;
          } else if (rm) {
            h = above ? (3 + BAND_WEIGHTS[i] * 10) : 3;
          } else {
            h = 3 + state.bands[i] * 18;
          }
          const y = (24 - h) / 2;
          rect.setAttribute("height", h.toFixed(2));
          rect.setAttribute("y", y.toFixed(2));
          rect.setAttribute("fill", h > 3.4 ? "var(--vae-amp-fill)" : "var(--vae-amp-rest)");
        }
      }

      function syncMeters(forceTelemetry) {
        const floorPct = getFloorPct();
        const attackMs = getAttackMs();
        const gate = floorPct / 100;
        if (state.phase === "listening") {
          const isAboveGate = state.rawLevel >= gate;
          capsuleEl.classList.toggle("is-gated", !isAboveGate);
          gateStatusEl.textContent = isAboveGate
            ? `gate=${floorPct}% · voice active (${attackMs}ms attack)`
            : `gate=${floorPct}% · below floor, bars calm`;
        } else if (state.phase === "paused") {
          capsuleEl.classList.remove("is-gated");
          gateStatusEl.textContent = `gate=${floorPct}% · paused (envelope frozen)`;
        } else {
          capsuleEl.classList.remove("is-gated");
          gateStatusEl.textContent = state.phase === "idle"
            ? "phase=idle · click Start Dictation to morph"
            : state.phase === "transcribing"
              ? "phase=transcribing · indeterminate sweep (0 fake %)"
              : "phase=ready · transcript ready";
        }
        timerEl.textContent = formatClock(state.elapsedSec);
        rawFillEl.style.transform = `scaleX(${clamp(state.rawLevel, 0, 1).toFixed(3)})`;
        envFillEl.style.transform = `scaleX(${clamp(state.envMain, 0, 1).toFixed(3)})`;
        rawPctEl.textContent = `${Math.round(state.rawLevel * 100)}%`;
        envPctEl.textContent = `${Math.round(state.envMain * 100)}%`;
        if (forceTelemetry && telEnv) telEnv.textContent = state.envMain.toFixed(2);
      }

      function shouldRunLoop() {
        return state.phase === "listening" && !isReducedMotion(shell, ctx);
      }

      function stopLoop() {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function ensureLoop() {
        if (shouldRunLoop()) {
          if (!rafId) {
            lastFrameTs = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        } else {
          stopLoop();
        }
      }

      function syncPhaseUi() {
        capsuleEl.setAttribute("data-phase", state.phase);
        syncCapsuleWidth();

        if (state.phase === "idle") {
          phaseLabelEl.textContent = "Idle";
          capPauseBtn.classList.add("is-hidden");
          capPauseBtn.tabIndex = -1;
          capActionBtn.textContent = "Listen";
          pauseBtn.textContent = "Pause";
        } else if (state.phase === "listening") {
          phaseLabelEl.textContent = state.holdNoiseFloor ? "Listening · noise gated" : "Listening · simulated";
          capPauseBtn.textContent = "Pause";
          capPauseBtn.classList.remove("is-hidden");
          capPauseBtn.tabIndex = 0;
          capActionBtn.textContent = "Transcribe";
          pauseBtn.textContent = "Pause";
        } else if (state.phase === "paused") {
          phaseLabelEl.textContent = "Paused · frozen";
          capPauseBtn.textContent = "Resume";
          capPauseBtn.classList.remove("is-hidden");
          capPauseBtn.tabIndex = 0;
          capActionBtn.textContent = "Transcribe";
          pauseBtn.textContent = "Resume";
        } else if (state.phase === "transcribing") {
          phaseLabelEl.textContent = "Transcribing…";
          capPauseBtn.classList.add("is-hidden");
          capPauseBtn.tabIndex = -1;
          capActionBtn.textContent = "Listen";
          pauseBtn.textContent = "Pause";
        } else {
          phaseLabelEl.textContent = "Ready · transcript";
          capPauseBtn.classList.add("is-hidden");
          capPauseBtn.tabIndex = -1;
          capActionBtn.textContent = "Restart";
          pauseBtn.textContent = "Pause";
        }

        if (telPhase) telPhase.textContent = state.phase;
        syncMeters(true);
        ensureLoop();
      }

      function setPhase(nextPhase, silent) {
        clearPhaseTimers();
        state.seq += 1;
        const mySeq = state.seq;

        if (nextPhase === "paused" && state.phase === "listening") {
          // Freeze active snapshot; if currently in a silent gap, preserve a subtle calm mid-level snapshot
          const maxBand = Math.max(...state.bands);
          if (maxBand < 0.12) {
            for (let i = 0; i < 7; i++) {
              state.bands[i] = BAND_WEIGHTS[i] * 0.34;
            }
            state.envMain = 0.34;
          }
          state.rawLevel = 0;
          paintBars();
        }

        if (nextPhase === "idle" || nextPhase === "transcribing" || nextPhase === "ready") {
          state.rawLevel = 0;
          state.envMain = 0;
          state.bands = [0, 0, 0, 0, 0, 0, 0];
          state.burstQueue = [];
          paintBars();
        }

        state.phase = nextPhase;
        if (nextPhase === "listening" && state.elapsedSec > 90) state.elapsedSec = 0;
        syncPhaseUi();

        if (nextPhase === "transcribing") {
          const trMs = isReducedMotion(shell, ctx) ? 360 : Math.round(1450 * getDurationFactor(shell));
          transcribeTimer = ctx.setTimeout(() => {
            transcribeTimer = null;
            if (state.seq === mySeq && state.phase === "transcribing") {
              setPhase("ready", false);
            }
          }, trMs);
        }

        if (!silent) {
          ctx.emit(`Voice Activity Envelope · phase → ${nextPhase}`);
        }
      }

      function injectSpeechBurst(silent) {
        if (state.phase !== "listening") setPhase("listening", true);
        if (state.holdNoiseFloor) toggleNoiseFloor(false, true);
        if (isReducedMotion(shell, ctx)) {
          state.rawLevel = 0.78;
          state.envMain = 0.72;
          state.bands = BAND_WEIGHTS.map((w) => w * 0.72);
          paintBars();
          syncMeters(true);
          stopLoop();
        } else {
          state.burstQueue = [
            { level: 0.84, remaining: 0.16 },
            { level: 0.34, remaining: 0.08 },
            { level: 0.94, remaining: 0.21 },
            { level: 0.24, remaining: 0.09 },
            { level: 0.72, remaining: 0.16 },
            { level: 0.06, remaining: 0.34 }
          ];
          ensureLoop();
        }
        if (!silent) ctx.emit("Voice Activity Envelope · injected multi-syllable speech burst");
      }

      function toggleNoiseFloor(forceVal, silent) {
        state.holdNoiseFloor = typeof forceVal === "boolean" ? forceVal : !state.holdNoiseFloor;
        noiseBtn.classList.toggle("is-on", state.holdNoiseFloor);
        noiseBtn.setAttribute("aria-pressed", String(state.holdNoiseFloor));
        if (state.holdNoiseFloor) {
          state.burstQueue = [];
          if (state.phase !== "listening") setPhase("listening", true);
          if (isReducedMotion(shell, ctx)) {
            state.rawLevel = 0.08;
            state.envMain = 0;
            state.bands = [0, 0, 0, 0, 0, 0, 0];
            paintBars();
          }
        }
        syncPhaseUi();
        if (!silent) {
          ctx.emit(`Voice Activity Envelope · noise-floor gate lock ${state.holdNoiseFloor ? "ON" : "OFF"}`);
        }
      }

      function togglePause() {
        if (state.phase === "paused") setPhase("listening", false);
        else if (state.phase === "listening") setPhase("paused", false);
        else setPhase("listening", false);
      }

      function runRapidInterrupt() {
        clearInterruptTimers();
        clearPhaseTimers();
        const rm = isReducedMotion(shell, ctx);
        const step = rm ? 50 : Math.max(70, Math.round(getMorphMs() * getDurationFactor(shell) * 0.55));
        ctx.emit("Voice Activity Envelope · rapid interrupt sequence started");

        setPhase("idle", true);
        interruptTimers.push(ctx.setTimeout(() => {
          setPhase("listening", true);
          injectSpeechBurst(true);
        }, step));

        interruptTimers.push(ctx.setTimeout(() => {
          setPhase("paused", true);
        }, step * 2));

        interruptTimers.push(ctx.setTimeout(() => {
          setPhase("transcribing", true);
        }, step * 3));

        interruptTimers.push(ctx.setTimeout(() => {
          setPhase("idle", true);
        }, step * 4));

        interruptTimers.push(ctx.setTimeout(() => {
          setPhase("listening", true);
          injectSpeechBurst(true);
          syncCapsuleWidth();
          ctx.emit("Voice Activity Envelope · rapid interrupt settled with clean capsule width & timers");
        }, step * 5));
      }

      function sampleSimulatedAudio(clockSec, dtSec) {
        const roomHum = 0.064 + 0.021 * Math.sin(clockSec * 11.3) + 0.014 * Math.cos(clockSec * 19.7);
        if (state.holdNoiseFloor) {
          return clamp(roomHum, 0.03, 0.115);
        }
        if (state.burstQueue.length > 0) {
          const head = state.burstQueue[0];
          head.remaining -= dtSec;
          if (head.remaining <= 0) state.burstQueue.shift();
          return head.level;
        }
        const cycle = clockSec % 4.6;
        if (cycle >= 0.35 && cycle < 0.62) return 0.72 + 0.14 * Math.sin((cycle - 0.35) * 24);
        if (cycle >= 0.72 && cycle < 1.05) return 0.86 + 0.10 * Math.sin((cycle - 0.72) * 19);
        if (cycle >= 1.14 && cycle < 1.38) return 0.54 + 0.12 * Math.cos((cycle - 1.14) * 22);
        if (cycle >= 2.35 && cycle < 2.68) return 0.78 + 0.12 * Math.sin((cycle - 2.35) * 21);
        if (cycle >= 2.78 && cycle < 3.12) return 0.62 + 0.15 * Math.sin((cycle - 2.78) * 18);
        return Math.max(0.03, roomHum);
      }

      function tick(now) {
        if (!shouldRunLoop()) {
          rafId = 0;
          paintBars();
          syncMeters(true);
          return;
        }
        const rawDt = clamp(now - lastFrameTs, 4, 50);
        lastFrameTs = now;
        const dt = rawDt / getDurationFactor(shell);
        const attackMs = getAttackMs();
        const releaseMs = getReleaseMs();
        const floorPct = getFloorPct();
        const gate = floorPct / 100;

        const dtSec = dt / 1000;
        cadenceClock += dtSec;
        state.elapsedSec += dtSec;
        state.rawLevel = sampleSimulatedAudio(cadenceClock, dtSec);

        const isAboveGate = state.rawLevel >= gate;
        const gatedTarget = isAboveGate ? Math.min(1, (state.rawLevel - gate) / Math.max(0.05, 1 - gate)) : 0;

        const alphaAttack = 1 - Math.exp(-dt / attackMs);
        const alphaRelease = 1 - Math.exp(-dt / releaseMs);
        const mainAlpha = gatedTarget > state.envMain ? alphaAttack : alphaRelease;
        state.envMain += (gatedTarget - state.envMain) * mainAlpha;
        if (state.envMain < 0.006 && gatedTarget === 0) state.envMain = 0;

        for (let i = 0; i < 7; i++) {
          let bandTarget = 0;
          if (gatedTarget > 0) {
            const subtleVar = 0.86 + 0.14 * Math.sin(cadenceClock * (13 + i * 2.7) + i * 1.1);
            bandTarget = Math.min(1, gatedTarget * BAND_WEIGHTS[i] * subtleVar);
          }
          const a = bandTarget > state.bands[i] ? alphaAttack : alphaRelease;
          state.bands[i] += (bandTarget - state.bands[i]) * a;
          if (state.bands[i] < 0.008 && bandTarget === 0) state.bands[i] = 0;
        }
        paintBars();
        const updateTel = now - lastTelTs > 140;
        if (updateTel) lastTelTs = now;
        syncMeters(updateTel);

        rafId = requestAnimationFrame(tick);
      }

      idleStartBtn.addEventListener("click", () => {
        clearInterruptTimers();
        setPhase("listening", false);
        injectSpeechBurst(true);
      });

      capPauseBtn.addEventListener("click", () => {
        clearInterruptTimers();
        togglePause();
      });

      capActionBtn.addEventListener("click", () => {
        clearInterruptTimers();
        if (state.phase === "listening" || state.phase === "paused") {
          setPhase("transcribing", false);
        } else {
          state.elapsedSec = 0;
          setPhase("listening", false);
        }
      });

      shell.querySelectorAll("[data-vae-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-vae-act");
          clearInterruptTimers();
          if (act === "idle") {
            setPhase(state.phase === "idle" ? "listening" : "idle", false);
          } else if (act === "burst") {
            injectSpeechBurst(false);
          } else if (act === "noise") {
            toggleNoiseFloor(undefined, false);
          } else if (act === "pause") {
            togglePause();
          } else if (act === "transcribe") {
            setPhase("transcribing", false);
          } else if (act === "interrupt") {
            runRapidInterrupt();
          }
        });
      });

      let resizeObserver = null;
      if (typeof ResizeObserver === "function") {
        resizeObserver = new ResizeObserver(syncCapsuleWidth);
        resizeObserver.observe(dockEl);
      }
      window.addEventListener("resize", syncCapsuleWidth);

      function trigger() {
        runRapidInterrupt();
      }

      function reset() {
        clearInterruptTimers();
        clearPhaseTimers();
        state.phase = "listening";
        state.holdNoiseFloor = false;
        state.rawLevel = 0.07;
        state.envMain = 0;
        state.bands = [0, 0, 0, 0, 0, 0, 0];
        state.elapsedSec = 0;
        state.burstQueue = [];
        noiseBtn.classList.remove("is-on");
        noiseBtn.setAttribute("aria-pressed", "false");
        syncGateMarker();
        syncPhaseUi();
        paintBars();
      }

      function destroy() {
        clearInterruptTimers();
        clearPhaseTimers();
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (resizeObserver) {
          resizeObserver.disconnect();
          resizeObserver = null;
        }
        window.removeEventListener("resize", syncCapsuleWidth);
      }

      reset();
      ensureLoop();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        replay: trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--vae-floor") {
            syncGateMarker();
          }
        }
      };
    }
  });

  /* ==========================================================================
   * 44. Caret Text Insertion (Text Motion)
   * ========================================================================== */
  reg.register({
    id: "caret-text-insertion",
    title: "Caret Text Insertion",
    category: "Text Motion",
    tagline: "Inline caret-anchored or selection-replacing text splice that merges dictated or generated phrases without layout jump, highlights new text with a restrained Cobalt attribution wash, and supports single-step partial undo restoring exact prior selection and caret offsets.",
    specLabel: "220ms splice · 1200ms wash · undo",
    hint: "Click anywhere or select text inside the paragraph, switch Caret or Replace mode, splice phrases, press ⌘Z/Undo to restore the exact prior selection, or test Rapid Interrupt.",
    triggers: "Caret Splice · Selection Replace · Single-Step Undo (⌘Z) · Rapid Interrupt",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--cti-wash", label: "Attribution Wash", type: "range", min: 600, max: 2200, step: 100, unit: "ms", value: 1200 },
      { key: "--cti-splice", label: "Splice Transition", type: "range", min: 120, max: 340, step: 20, unit: "ms", value: 220 },
      {
        key: "--cti-mode",
        label: "Insertion Mode",
        type: "select",
        value: "caret",
        options: [
          { value: "caret", label: "Caret Insert (光标插入)" },
          { value: "replace", label: "Selection Replace (选区替换)" }
        ]
      },
      { key: "--cti-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Splices text directly into a real editable text flow as strictly inline spans (display: inline with box-decoration-break: clone) and fades opacity without animating letter-spacing or block dimensions so surrounding lines never jump. Each insertion tracks an independent Cobalt attribution wash timer and pushes a reversible frame storing exact character offsets and replaced text. Triggering Undo (or Cmd/Ctrl+Z) retracts only that splice and restores the exact prior caret position or highlighted selection range; interrupting mid-wash with a second splice or immediate undo preserves accurate DOM offsets and stack order.",
    useWhen: [
      "Voice dictation inserting transcribed phrases at the user's live document caret without taking over the whole editor",
      "AI inline selection rewrites or phrase completions that need brief visual attribution and single-step local undo with exact selection restoration"
    ],
    avoidWhen: [
      "Multi-line code diff reviews requiring side-by-side accept/reject hunk resolution (use diff-hunk-resolve instead)",
      "Long-form assistant streaming paragraphs appended to the bottom of a conversation feed (use streaming-content-reveal instead)"
    ],
    scenarios: [
      "Clicking mid-sentence in Caret mode and splicing a dictated clause with a 1200ms Cobalt attribution wash that settles cleanly into native text",
      "Dragging a selection (or running Replace mode) to substitute a phrase and clicking Undo (⌘Z) to retract only that edit while re-highlighting the original selection",
      "Triggering Rapid Interrupt to splice twice before the first wash finishes and immediately undo the second splice without corrupting text or caret position"
    ],
    getExportCode(params) {
      const p = params || {};
      const wash = clamp(parseFloat(p["--cti-wash"]) || 1200, 600, 2200);
      const splice = clamp(parseFloat(p["--cti-splice"]) || 220, 120, 340);
      const mode = String(p["--cti-mode"] || "caret") === "replace" ? "replace" : "caret";
      const ease = String(p["--cti-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="cti-wrap" id="cti">
  <div class="cti-panel">
    <div class="cti-head"><span>draft-spec.md</span><span id="cti-caret">caret: 43</span></div>
    <div class="cti-editor" id="cti-ed" contenteditable="true" spellcheck="false">The voice bar uses the default layout and commits text at the live caret. Following prose stays anchored in place.</div>
  </div>
  <div class="cti-bar">
    <button type="button" data-act="splice">${mode === "replace" ? "Replace Selection" : "Insert at Caret"}</button>
    <button type="button" data-act="undo" id="cti-undo" disabled>Undo (⌘Z)</button>
    <button type="button" data-act="rapid">Rapid Interrupt</button>
    <button type="button" data-act="reset">Reset</button>
  </div>
</div>`;
      const css = `.cti-wrap { --cti-wash: ${wash}ms; --cti-splice: ${splice}ms; --cti-mode: ${mode}; --cti-ease: ${ease}; max-width: 460px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.cti-panel { border: 1px solid #d5dae3; border-radius: 12px; background: #fff; overflow: hidden; }
.cti-head { display: flex; justify-content: space-between; padding: 7px 11px; background: #f3f4f7; border-bottom: 1px solid #e2e6ee; font: 500 11px ui-monospace, monospace; color: #525866; }
.cti-editor { padding: 12px 14px; min-height: 92px; font-size: 14px; line-height: 1.72; color: #14161a; outline: none; caret-color: #2257f2; }
.cti-inserted { display: inline; border-radius: 3px; padding: 1px 0; box-decoration-break: clone; -webkit-box-decoration-break: clone; background: rgba(34,87,242,.15); box-shadow: inset 0 -1.5px 0 rgba(34,87,242,.36); }
.cti-inserted.is-arriving { animation: ctiIn var(--cti-splice) var(--cti-ease) forwards, ctiWash var(--cti-wash) ease-out forwards; }
.cti-inserted.is-settled { background: transparent; box-shadow: none; }
.cti-inserted.is-retract { animation: ctiOut 130ms ease-in forwards; }
@keyframes ctiIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes ctiWash { 0%, 26% { background: rgba(34,87,242,.15); box-shadow: inset 0 -1.5px 0 rgba(34,87,242,.36); } 100% { background: transparent; box-shadow: none; } }
@keyframes ctiOut { from { opacity: 1; background: rgba(200,30,30,.12); } to { opacity: 0; background: transparent; } }
.cti-bar { display: flex; gap: 6px; justify-content: center; flex-wrap: wrap; }
.cti-bar button { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid #cfd5e2; background: #fff; font-size: 12px; cursor: pointer; }
.cti-bar button:disabled { opacity: 0.45; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { .cti-inserted.is-arriving, .cti-inserted.is-retract { animation: none !important; opacity: 1; } }`;
      const js = `const root = document.getElementById("cti");
const ed = document.getElementById("cti-ed");
const caretEl = document.getElementById("cti-caret");
const undoBtn = document.getElementById("cti-undo");
const WASH = ${wash}, MODE = "${mode}";
const INIT = "The voice bar uses the default layout and commits text at the live caret. Following prose stays anchored in place.";
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let lastSel = { start: INIT.indexOf("."), end: INIT.indexOf(".") }, stack = [], seq = 0, pendingUndo = null;
function text() { return ed.textContent || ""; }
function offsetOf(node, off) { const r = document.createRange(); r.selectNodeContents(ed); try { r.setEnd(node, off); } catch (_) { return text().length; } return r.toString().length; }
function domPos(off) {
  const c = Math.max(0, Math.min(text().length, off)), w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT, null);
  let acc = 0, last = null, n = w.nextNode();
  while (n) { last = n; if (acc + n.nodeValue.length >= c) return { node: n, offset: c - acc }; acc += n.nodeValue.length; n = w.nextNode(); }
  if (last) return { node: last, offset: last.nodeValue.length };
  const t = document.createTextNode(""); ed.appendChild(t); return { node: t, offset: 0 };
}
function setSel(s, e, focus) {
  const len = text().length; s = Math.max(0, Math.min(len, s)); e = Math.max(s, Math.min(len, e));
  lastSel = { start: s, end: e }; if (focus) ed.focus({ preventScroll: true });
  const r = document.createRange(), a = domPos(s), b = domPos(e);
  r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset);
  const sel = window.getSelection(); if (sel) { sel.removeAllRanges(); sel.addRange(r); }
  caretEl.textContent = s === e ? "caret: " + s : "sel: [" + s + ".." + e + "]";
  undoBtn.disabled = stack.length === 0;
}
function splice(s, e, str) {
  const replaced = text().slice(s, e), a = domPos(s), b = domPos(e), r = document.createRange();
  r.setStart(a.node, a.offset); r.setEnd(b.node, b.offset); r.deleteContents();
  const id = "op-" + (++seq), sp = document.createElement("span");
  sp.className = "cti-inserted is-arriving"; sp.dataset.op = id; sp.textContent = str; r.insertNode(sp);
  setTimeout(() => { if (sp.isConnected && !sp.classList.contains("is-retract")) { sp.classList.remove("is-arriving"); sp.classList.add("is-settled"); } }, reduceMotion() ? 220 : WASH + 40);
  stack.push({ id, start: s, len: str.length, replaced, ps: s, pe: e });
  setSel(s + str.length, s + str.length, true);
}
function undo() {
  if (pendingUndo) { const f = pendingUndo; pendingUndo = null; f(); }
  if (!stack.length) return;
  const item = stack.pop(), sp = ed.querySelector('[data-op="' + item.id + '"]');
  let done = false;
  const fin = () => {
    if (done) return; done = true; if (pendingUndo === fin) pendingUndo = null;
    if (sp && sp.isConnected) { if (item.replaced) sp.parentNode.replaceChild(document.createTextNode(item.replaced), sp); else sp.remove(); }
    setSel(item.ps, item.pe, true);
  };
  if (sp && sp.isConnected && !reduceMotion()) { sp.classList.remove("is-arriving"); sp.classList.add("is-retract"); pendingUndo = fin; setTimeout(fin, 125); }
  else fin();
}
document.addEventListener("selectionchange", () => {
  const sel = window.getSelection(); if (!sel || !sel.rangeCount) return;
  const r = sel.getRangeAt(0); if (!ed.contains(r.startContainer) || !ed.contains(r.endContainer)) return;
  const s = offsetOf(r.startContainer, r.startOffset), e = offsetOf(r.endContainer, r.endOffset);
  lastSel = { start: Math.min(s, e), end: Math.max(s, e) };
  caretEl.textContent = lastSel.start === lastSel.end ? "caret: " + lastSel.start : "sel: [" + lastSel.start + ".." + lastSel.end + "]";
});
ed.addEventListener("keydown", (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey && stack.length) { e.preventDefault(); undo(); } });
root.querySelector('[data-act="splice"]').addEventListener("click", () => {
  if (MODE === "replace") {
    if (lastSel.end > lastSel.start) { splice(lastSel.start, lastSel.end, "calm single-plane bar"); return; }
    const idx = text().indexOf("default layout");
    if (idx !== -1) { setSel(idx, idx + 14, true); setTimeout(() => splice(idx, idx + 14, "calm single-plane bar"), 140); return; }
  }
  splice(lastSel.start, lastSel.end, " with single-step undo");
});
undoBtn.addEventListener("click", undo);
root.querySelector('[data-act="rapid"]').addEventListener("click", () => {
  stack = []; ed.textContent = INIT; setSel(INIT.indexOf("."), INIT.indexOf("."), false);
  splice(lastSel.start, lastSel.end, " with single-step undo");
  setTimeout(() => { splice(lastSel.start, lastSel.end, " and exact caret recovery"); setTimeout(undo, 160); }, 120);
});
root.querySelector('[data-act="reset"]').addEventListener("click", () => { stack = []; ed.textContent = INIT; setSel(INIT.indexOf("."), INIT.indexOf("."), false); });`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const INITIAL_TEXT = "当前语音听写条采用默认样式，结束口述后可写入光标位置。下一段内容保持原地稳定，不会被整块重排打断。";
      const DEFAULT_OFFSET = INITIAL_TEXT.indexOf("。");
      const CARET_SNIPPET = "并保留单步撤回与归属提示";
      const SECOND_SNIPPET = "且保持选区精确还原";
      const REPLACE_TARGET = "默认样式";
      const REPLACE_SNIPPET = "克制单平面胶囊";

      const shell = document.createElement("div");
      shell.className = "cti-shell";
      shell.innerHTML = `
        <div class="cti-panel">
          <div class="cti-header">
            <span class="cti-doc-name">draft-spec.md · click or select text</span>
            <span class="cti-caret-badge" data-caret-badge>caret: ${DEFAULT_OFFSET}</span>
          </div>
          <div class="cti-editor-wrap">
            <div
              class="cti-editor"
              data-editor
              contenteditable="true"
              spellcheck="false"
              role="textbox"
              aria-multiline="true"
              aria-label="Editable paragraph for caret-anchored text insertion"
            >${escHtml(INITIAL_TEXT)}</div>
          </div>
          <div class="cti-footer">
            <span data-undo-info>undoStack: 0</span>
            <span>⌘Z / Ctrl+Z single-step undo</span>
          </div>
        </div>
        <div class="cti-bar">
          <div class="cti-mode-seg" role="group" aria-label="Insertion mode">
            <button type="button" class="is-active" data-cti-mode="caret" aria-pressed="true">Caret</button>
            <button type="button" data-cti-mode="replace" aria-pressed="false">Replace</button>
          </div>
          <button type="button" class="cti-btn is-primary" data-cti-act="splice">Insert at Caret</button>
          <button type="button" class="cti-btn" data-cti-act="undo" disabled>Undo (⌘Z)</button>
          <button type="button" class="cti-btn is-accent" data-cti-act="rapid">Rapid Interrupt</button>
          <button type="button" class="cti-btn" data-cti-act="reset">Reset</button>
        </div>
        <div class="cti-telemetry" data-telemetry>
          <span>mode: <b data-tel-mode>caret</b></span>
          <span>sel: <b data-tel-sel>${DEFAULT_OFFSET}</b></span>
          <span class="is-accent">washes: <b data-tel-wash>0</b></span>
          <span>undo: <b data-tel-undo>0</b></span>
        </div>
      `;
      container.appendChild(shell);

      const editorEl = shell.querySelector("[data-editor]");
      const caretBadge = shell.querySelector("[data-caret-badge]");
      const undoInfoEl = shell.querySelector("[data-undo-info]");
      const modeBtns = Array.from(shell.querySelectorAll("[data-cti-mode]"));
      const spliceBtn = shell.querySelector('[data-cti-act="splice"]');
      const undoBtn = shell.querySelector('[data-cti-act="undo"]');
      const telMode = shell.querySelector("[data-tel-mode]");
      const telSel = shell.querySelector("[data-tel-sel]");
      const telWash = shell.querySelector("[data-tel-wash]");
      const telUndo = shell.querySelector("[data-tel-undo]");

      const state = {
        mode: "caret",
        lastSel: { start: DEFAULT_OFFSET, end: DEFAULT_OFFSET },
        undoStack: [],
        opSeq: 0,
        activeWashIds: new Set()
      };

      const washTimers = new Map();
      const seqTimers = new Set();
      let pendingUndoFinalize = null;

      function getWashMs() {
        return clamp(readCssNumber(shell, "--cti-wash", 1200), 600, 2200);
      }

      function getSpliceMs() {
        return clamp(readCssNumber(shell, "--cti-splice", 220), 120, 340);
      }

      function addSeqTimer(fn, ms) {
        const t = ctx.setTimeout(() => {
          seqTimers.delete(t);
          fn();
        }, ms);
        seqTimers.add(t);
        return t;
      }

      function clearSeqTimers() {
        seqTimers.forEach((t) => ctx.clearTimeout(t));
        seqTimers.clear();
      }

      function clearWashTimers() {
        washTimers.forEach((t) => ctx.clearTimeout(t));
        washTimers.clear();
        state.activeWashIds.clear();
      }

      function getPlainText() {
        return editorEl.textContent || "";
      }

      function getCharOffset(targetNode, targetOffset) {
        const range = document.createRange();
        range.selectNodeContents(editorEl);
        try {
          range.setEnd(targetNode, targetOffset);
        } catch (_err) {
          return getPlainText().length;
        }
        return range.toString().length;
      }

      function resolveDomPosition(charOffset) {
        const total = getPlainText().length;
        const clamped = clamp(charOffset, 0, total);
        const walker = document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT, null);
        let acc = 0;
        let lastTextNode = null;
        let node = walker.nextNode();
        while (node) {
          lastTextNode = node;
          const len = node.nodeValue.length;
          if (acc + len >= clamped) {
            return { node, offset: clamped - acc };
          }
          acc += len;
          node = walker.nextNode();
        }
        if (lastTextNode) return { node: lastTextNode, offset: lastTextNode.nodeValue.length };
        const emptyNode = document.createTextNode("");
        editorEl.appendChild(emptyNode);
        return { node: emptyNode, offset: 0 };
      }

      function syncReadouts() {
        const { start, end } = state.lastSel;
        if (start === end) {
          caretBadge.textContent = `caret: ${start}`;
          if (telSel) telSel.textContent = `${start}`;
        } else {
          const snippet = getPlainText().slice(start, end);
          const short = snippet.length > 8 ? `${snippet.slice(0, 8)}…` : snippet;
          caretBadge.textContent = `sel: [${start}..${end}] "${short}"`;
          if (telSel) telSel.textContent = `[${start}..${end}]`;
        }
        undoInfoEl.textContent = `undoStack: ${state.undoStack.length}`;
        undoBtn.disabled = state.undoStack.length === 0;
        if (telMode) telMode.textContent = state.mode;
        if (telWash) telWash.textContent = String(state.activeWashIds.size);
        if (telUndo) telUndo.textContent = String(state.undoStack.length);
      }

      function setMode(nextMode, silent) {
        const normalized = String(nextMode || "").trim() === "replace" ? "replace" : "caret";
        state.mode = normalized;
        modeBtns.forEach((btn) => {
          const on = btn.getAttribute("data-cti-mode") === normalized;
          btn.classList.toggle("is-active", on);
          btn.setAttribute("aria-pressed", String(on));
        });
        spliceBtn.textContent = normalized === "replace" ? "Replace Selection" : "Insert at Caret";
        syncReadouts();
        if (!silent) ctx.emit(`Caret Text Insertion · mode → ${normalized}`);
      }

      function setSelectionOffsets(start, end, shouldFocus) {
        const len = getPlainText().length;
        const s = clamp(start, 0, len);
        const e = clamp(end, s, len);
        state.lastSel = { start: s, end: e };

        if (shouldFocus) {
          editorEl.focus({ preventScroll: true });
          const startPos = resolveDomPosition(s);
          const endPos = resolveDomPosition(e);
          const range = document.createRange();
          range.setStart(startPos.node, startPos.offset);
          range.setEnd(endPos.node, endPos.offset);
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(range);
          }
        }
        syncReadouts();
      }

      function captureLiveSelection() {
        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;
        const range = sel.getRangeAt(0);
        if (!editorEl.contains(range.startContainer) || !editorEl.contains(range.endContainer)) return;
        const start = getCharOffset(range.startContainer, range.startOffset);
        const end = getCharOffset(range.endContainer, range.endOffset);
        state.lastSel = { start: Math.min(start, end), end: Math.max(start, end) };
        syncReadouts();
      }

      function spliceAt(start, end, textToInsert, modeLabel, silent) {
        if (pendingUndoFinalize) {
          const flush = pendingUndoFinalize;
          pendingUndoFinalize = null;
          flush();
        }
        const fullText = getPlainText();
        const s = clamp(start, 0, fullText.length);
        const e = clamp(end, s, fullText.length);
        const replacedText = fullText.slice(s, e);

        const startPos = resolveDomPosition(s);
        const endPos = resolveDomPosition(e);
        const range = document.createRange();
        range.setStart(startPos.node, startPos.offset);
        range.setEnd(endPos.node, endPos.offset);
        range.deleteContents();

        state.opSeq += 1;
        const opId = `op-${state.opSeq}`;

        const span = document.createElement("span");
        span.className = "cti-inserted is-arriving";
        span.setAttribute("data-op-id", opId);
        span.textContent = textToInsert;
        range.insertNode(span);

        state.activeWashIds.add(opId);
        const washWait = isReducedMotion(shell, ctx)
          ? 240
          : Math.round(getWashMs() * getDurationFactor(shell)) + 40;
        const wt = ctx.setTimeout(() => {
          washTimers.delete(opId);
          state.activeWashIds.delete(opId);
          if (span.isConnected && !span.classList.contains("is-retracting")) {
            span.classList.remove("is-arriving");
            span.classList.add("is-settled");
          }
          syncReadouts();
        }, washWait);
        washTimers.set(opId, wt);

        const newCaret = s + textToInsert.length;
        state.undoStack.push({
          opId,
          start: s,
          insertedLength: textToInsert.length,
          replacedText,
          priorStart: s,
          priorEnd: e
        });

        setSelectionOffsets(newCaret, newCaret, true);
        if (!silent) {
          ctx.emit(`Caret Text Insertion · ${modeLabel} (+${textToInsert.length} chars @ ${s})`);
        }
      }

      function runPrimarySplice(customText, silent) {
        if (state.mode === "replace") {
          const replacement = typeof customText === "string" ? customText : REPLACE_SNIPPET;
          const { start, end } = state.lastSel;
          if (end > start) {
            spliceAt(start, end, replacement, "replaced selection", silent);
            return;
          }
          const text = getPlainText();
          let idx = text.indexOf(REPLACE_TARGET);
          let len = REPLACE_TARGET.length;
          let nextText = replacement;
          if (idx === -1) {
            idx = text.indexOf(REPLACE_SNIPPET);
            len = REPLACE_SNIPPET.length;
            nextText = REPLACE_TARGET;
          }
          if (idx === -1) {
            spliceAt(start, end, replacement, "caret splice", silent);
            return;
          }
          setSelectionOffsets(idx, idx + len, true);
          const previewWait = isReducedMotion(shell, ctx) ? 16 : Math.round(150 * getDurationFactor(shell));
          addSeqTimer(() => {
            spliceAt(idx, idx + len, nextText, "replaced phrase", silent);
          }, previewWait);
          return;
        }

        const snippet = typeof customText === "string" ? customText : CARET_SNIPPET;
        const { start, end } = state.lastSel;
        spliceAt(start, end, snippet, "caret splice", silent);
      }

      function undoLastInsertion(silent) {
        if (pendingUndoFinalize) {
          const flush = pendingUndoFinalize;
          pendingUndoFinalize = null;
          flush();
        }
        if (state.undoStack.length === 0) return false;
        const entry = state.undoStack.pop();
        if (washTimers.has(entry.opId)) {
          ctx.clearTimeout(washTimers.get(entry.opId));
          washTimers.delete(entry.opId);
        }
        state.activeWashIds.delete(entry.opId);

        const span = editorEl.querySelector(`[data-op-id="${cssEscape(entry.opId)}"]`);
        let done = false;

        const completeUndo = () => {
          if (done) return;
          done = true;
          if (pendingUndoFinalize === completeUndo) pendingUndoFinalize = null;

          if (span && span.isConnected) {
            const parent = span.parentNode;
            if (entry.replacedText) {
              parent.replaceChild(document.createTextNode(entry.replacedText), span);
            } else {
              parent.removeChild(span);
            }
          } else {
            const full = getPlainText();
            const rStart = resolveDomPosition(entry.start);
            const rEnd = resolveDomPosition(Math.min(full.length, entry.start + entry.insertedLength));
            const r = document.createRange();
            r.setStart(rStart.node, rStart.offset);
            r.setEnd(rEnd.node, rEnd.offset);
            r.deleteContents();
            if (entry.replacedText) {
              r.insertNode(document.createTextNode(entry.replacedText));
            }
          }

          setSelectionOffsets(entry.priorStart, entry.priorEnd, true);
          if (!silent) {
            const selDesc = entry.priorStart === entry.priorEnd
              ? `caret=${entry.priorStart}`
              : `sel=[${entry.priorStart}..${entry.priorEnd}]`;
            ctx.emit(`Caret Text Insertion · undid ${entry.opId} → restored ${selDesc}`);
          }
        };

        const retractMs = scaledMs(shell, ctx, Math.min(130, getSpliceMs()));
        if (span && span.isConnected && retractMs > 0) {
          span.classList.remove("is-arriving", "is-settled");
          span.classList.add("is-retracting");
          pendingUndoFinalize = completeUndo;
          addSeqTimer(completeUndo, retractMs);
        } else {
          completeUndo();
        }
        return true;
      }

      function runRapidInterrupt() {
        reset();
        const rm = isReducedMotion(shell, ctx);
        const stepMs = rm ? 35 : Math.max(90, Math.round(getSpliceMs() * getDurationFactor(shell) * 0.6));
        ctx.emit("Caret Text Insertion · rapid interrupt: clean baseline → double splice → partial undo");

        spliceAt(state.lastSel.start, state.lastSel.end, CARET_SNIPPET, "rapid splice #1", true);

        addSeqTimer(() => {
          spliceAt(state.lastSel.start, state.lastSel.end, SECOND_SNIPPET, "rapid splice #2", true);
        }, stepMs);

        addSeqTimer(() => {
          undoLastInsertion(true);
          ctx.emit(`Caret Text Insertion · rapid interrupt settled (undoDepth=${state.undoStack.length}, caret=${state.lastSel.end})`);
        }, stepMs * 2 + (rm ? 30 : 80));
      }

      // Preserve visual selection highlight inside editor when clicking toolbar buttons
      shell.querySelectorAll(".cti-bar button").forEach((btn) => {
        btn.addEventListener("mousedown", (e) => {
          e.preventDefault();
        });
      });

      modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          setMode(btn.getAttribute("data-cti-mode"), false);
        });
      });

      shell.querySelectorAll("[data-cti-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const act = btn.getAttribute("data-cti-act");
          if (act === "splice") {
            clearSeqTimers();
            runPrimarySplice(undefined, false);
          } else if (act === "undo") {
            clearSeqTimers();
            undoLastInsertion(false);
          } else if (act === "rapid") {
            runRapidInterrupt();
          } else if (act === "reset") {
            reset();
            ctx.emit("Caret Text Insertion · reset text & undo stack");
          }
        });
      });

      function onEditorKeydown(e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
          if (state.undoStack.length > 0) {
            e.preventDefault();
            clearSeqTimers();
            undoLastInsertion(false);
          }
        }
      }

      document.addEventListener("selectionchange", captureLiveSelection);
      editorEl.addEventListener("keyup", captureLiveSelection);
      editorEl.addEventListener("mouseup", captureLiveSelection);
      editorEl.addEventListener("input", captureLiveSelection);
      editorEl.addEventListener("keydown", onEditorKeydown);

      function trigger() {
        runRapidInterrupt();
      }

      function reset() {
        clearSeqTimers();
        clearWashTimers();
        pendingUndoFinalize = null;
        state.undoStack = [];
        editorEl.textContent = INITIAL_TEXT;
        state.lastSel = { start: DEFAULT_OFFSET, end: DEFAULT_OFFSET };
        syncReadouts();
      }

      function destroy() {
        clearSeqTimers();
        clearWashTimers();
        pendingUndoFinalize = null;
        document.removeEventListener("selectionchange", captureLiveSelection);
      }

      reset();
      ctx.onCleanup(destroy);

      return {
        target: shell,
        trigger,
        replay: trigger,
        reset,
        destroy,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
          if (name === "--cti-mode") {
            setMode(val, true);
          }
        }
      };
    }
  });
})();
