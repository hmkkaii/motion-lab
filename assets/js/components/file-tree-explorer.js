/*
 * Motion Lab — File Tree Explorer (Formal Production Component 28)
 * Hierarchical project file explorer built for AI workspaces, editors, and knowledge tools:
 *   1. Clear 3-state separation: Active file (soft fill + 2px left Cobalt bar + aria-current="page"),
 *      Cited file (quiet Cobalt dot + data-cited="true" keyed strictly by immutable node id),
 *      and Locked/Disabled node (low-contrast muted ink + lock SVG + aria-disabled="true")
 *   2. On-demand desktop row inline actions (display: none at rest -> 0px filename truncation)
 *      + mobile / touch discoverable overflow menu (>= 32px target)
 *   3. Unified 14px indent geometry, pixel-aligned 1px vertical depth guide rails with
 *      active-ancestor brightening, and crisp 14px-15px SVG iconography
 *   4. 3-zone pointer drag (0-25% before / 25-75% inside + 520ms dwell expand / 75-100% after),
 *      forbidden drop rejection, click-safe pointerup, and async move/rename/delete rollback
 *      with top inline failure recovery bar (Retry & Close)
 *   5. Immutable node id + optional version contract with complete descendants mapping on folder mutations
 *   6. Complete WAI-ARIA TreeView keyboard navigation & strict multi-instance isolation
 *
 * Host Factory: window.MotionLabFileTreeExplorer = { create, ICONS }
 * Registry ID:  file-tree-explorer
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function numOr(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function deepClone(obj) {
    return obj == null ? obj : JSON.parse(JSON.stringify(obj));
  }

  function cssEscape(val) {
    if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
      return CSS.escape(String(val));
    }
    return String(val).replace(/["\\]/g, "\\$&");
  }

  function toIdSet(input) {
    const set = new Set();
    if (!input) return set;
    if (input instanceof Set) {
      input.forEach((v) => {
        if (v != null && String(v) !== "") set.add(String(v));
      });
    } else if (Array.isArray(input)) {
      for (let i = 0; i < input.length; i += 1) {
        if (input[i] != null && String(input[i]) !== "") set.add(String(input[i]));
      }
    }
    return set;
  }

  /* Crisp 14px-15px integer-viewBox SVG icon set */
  const ICONS = {
    chevron:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.2 4.4L9.8 8l-3.6 3.6"/></svg>',
    folder:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 4.6A1.4 1.4 0 0 1 3.6 3.2h2.7l1.3 1.4h4.8a1.4 1.4 0 0 1 1.4 1.4v5.6a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4V4.6Z"/></svg>',
    folderOpen:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 4.6A1.4 1.4 0 0 1 3.6 3.2h2.7l1.3 1.4h4.8a1.4 1.4 0 0 1 1.4 1.4v1.1H4.1a1.2 1.2 0 0 0-1.15.86L2.2 11.4V4.6Z"/><path d="M2.3 11.6l.85-3.45A1 1 0 0 1 4.12 7.4h9.55a.8.8 0 0 1 .78 1l-.78 3.2a1.3 1.3 0 0 1-1.26 1H3.4a1.1 1.1 0 0 1-1.1-1Z"/></svg>',
    fileSpec:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.4h5.1L12.6 5.7v7.5a1 1 0 0 1-1 1H4.2a1 1 0 0 1-1-1V3.4a1 1 0 0 1 1-1Z"/><path d="M9.2 2.4v3.3h3.4M5.4 8.5h5.2M5.4 11h3.6"/></svg>',
    fileCode:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.4 5.2L2.4 8l3 2.8M10.6 5.2L13.6 8l-3 2.8M8.8 3.8L7.2 12.2"/></svg>',
    fileAsset:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.6" y="2.8" width="10.8" height="10.4" rx="1.6"/><circle cx="6.2" cy="6.2" r="1.1"/><path d="M3.2 11.4l2.9-2.8 2.1 2 1.8-1.6 2.8 2.4"/></svg>',
    lock:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="7.3" width="8.8" height="6.1" rx="1.5"/><path d="M5.6 7.3V5.4a2.4 2.4 0 0 1 4.8 0v1.9"/></svg>',
    plus:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>',
    filePlus:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 2.4h5L12.4 5.6v7.6a1 1 0 0 1-1 1H4.2a1 1 0 0 1-1-1V3.4a1 1 0 0 1 1-1Z"/><path d="M8 7.1v4M6 9.1h4"/></svg>',
    folderPlus:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 4.6A1.4 1.4 0 0 1 3.6 3.2h2.7l1.3 1.4h4.8a1.4 1.4 0 0 1 1.4 1.4v5.6a1.4 1.4 0 0 1-1.4 1.4H3.6a1.4 1.4 0 0 1-1.4-1.4V4.6Z"/><path d="M8 7.1v3.6M6.2 8.9h3.6"/></svg>',
    search:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" aria-hidden="true"><circle cx="7.1" cy="7.1" r="4.4"/><path d="M10.5 10.5l3 3"/></svg>',
    close:
      '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>',
    edit:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.8 2.8l2.4 2.4-7.4 7.4H3.4v-2.4l7.4-7.4Z"/></svg>',
    trash:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 4.6h9.6M6 4.6V3.3a.9.9 0 0 1 .9-.9h2.2a.9.9 0 0 1 .9.9v1.3M4.6 4.6l.6 8.1a1 1 0 0 0 1 .9h3.6a1 1 0 0 0 1-.9l.6-8.1"/></svg>',
    more:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.8" cy="8" r="1.15"/><circle cx="8" cy="8" r="1.15"/><circle cx="12.2" cy="8" r="1.15"/></svg>',
    cite:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.4 9.6L9.6 6.4M7.4 4.8l1.2-1.2a2.4 2.4 0 0 1 3.4 3.4l-1.2 1.2M8.6 11.2l-1.2 1.2a2.4 2.4 0 0 1-3.4-3.4l1.2-1.2"/></svg>',
    alert:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 5.2v3.3"/><circle cx="8" cy="10.9" r="0.7" fill="currentColor" stroke="none"/></svg>'
  };

  function inferKindFromName(name) {
    const low = String(name || "").toLowerCase();
    if (/\.(ts|tsx|js|jsx|mjs|cjs|css|scss|html|py|go|rs)$/.test(low)) return "code";
    if (/\.(json|svg|png|jpg|jpeg|webp|gif|yaml|yml|toml)$/.test(low)) return "asset";
    return "spec";
  }

  /* ==========================================================================
   * DECOUPLED PRODUCTION FACTORY: window.MotionLabFileTreeExplorer.create()
   * ========================================================================== */
  function create(container, config) {
    if (!container || container.nodeType !== 1) {
      throw new Error("MotionLabFileTreeExplorer.create requires a valid DOM container");
    }

    const cfg = config || {};
    const uid = ++instanceSeq;
    const idPrefix = `ml-ftree-${uid}`;
    let fallbackNodeSeq = 1;
    let newNodeSeq = 1;

    function normalizeNodes(list) {
      if (!Array.isArray(list)) return [];
      return list.map((raw) => {
        const clone = deepClone(raw || {});
        if (!clone.id || String(clone.id).trim() === "") {
          clone.id = `${idPrefix}-n-${fallbackNodeSeq++}`;
        } else {
          clone.id = String(clone.id);
        }
        clone.name = clone.name != null ? String(clone.name) : "untitled";
        clone.type = clone.type === "folder" ? "folder" : "file";
        if (clone.type === "folder") {
          clone.expanded = Boolean(clone.expanded);
          clone.children = normalizeNodes(clone.children || []);
        } else {
          clone.kind = clone.kind || inferKindFromName(clone.name);
        }
        return clone;
      });
    }

    const opts = {
      title: cfg.title != null ? String(cfg.title) : "Project Files",
      subtitle: cfg.subtitle != null ? String(cfg.subtitle) : "",
      brand: cfg.brand !== undefined ? cfg.brand : null,
      ariaLabel: cfg.ariaLabel != null ? String(cfg.ariaLabel) : "项目文件树",
      filterPlaceholder: cfg.filterPlaceholder != null ? String(cfg.filterPlaceholder) : "筛选文件…",
      showHeader: cfg.showHeader !== false,
      showFilter: cfg.showFilter !== false,
      showSectionHeader: cfg.showSectionHeader !== false,
      enableCreate: cfg.enableCreate !== false,
      enableRename: cfg.enableRename !== false,
      enableDelete: cfg.enableDelete !== false,
      enableCite: cfg.enableCite !== false,
      enableDrag: cfg.enableDrag !== false,
      controlledCite: Boolean(cfg.controlledCite),
      allowSelectLocked: cfg.allowSelectLocked !== false,
      compactTouchActions: Boolean(cfg.compactTouchActions),
      indentStep: clamp(numOr(cfg.indentStep, 14), 10, 24),
      dwellDelayMs: clamp(numOr(cfg.dwellDelayMs, 520), 180, 1500),
      theme: cfg.theme === "light" || cfg.theme === "dark" ? cfg.theme : "auto",
      isReducedMotion: typeof cfg.isReducedMotion === "function" ? cfg.isReducedMotion : null,
      onSelect: typeof cfg.onSelect === "function" ? cfg.onSelect : null,
      onCreate: typeof cfg.onCreate === "function" ? cfg.onCreate : null,
      onRename: typeof cfg.onRename === "function" ? cfg.onRename : null,
      onMove: typeof cfg.onMove === "function" ? cfg.onMove : null,
      onMoved: typeof cfg.onMoved === "function" ? cfg.onMoved : null,
      onDelete: typeof cfg.onDelete === "function" ? cfg.onDelete : null,
      onCite: typeof cfg.onCite === "function" ? cfg.onCite : null,
      onFilterChange: typeof cfg.onFilterChange === "function" ? cfg.onFilterChange : null
    };

    let nodes = normalizeNodes(cfg.nodes || []);
    let selectedId = cfg.selectedId != null ? String(cfg.selectedId) : null;
    let focusedId = selectedId || (nodes[0] && nodes[0].id) || null;
    let citedIds = toIdSet(cfg.citedIds);
    let disabledIds = toIdSet(cfg.disabledIds);
    let filterQuery = cfg.filter != null ? String(cfg.filter) : "";

    let renamingId = null;
    let renameDraft = "";
    let renameError = "";
    let pendingOp = null; // { type: "move" | "rename" | "delete", id: string }
    let recoveryState = null; // { kind, message, retry: fn }
    let noticeMessage = "";
    let arrivalFlashId = null;
    let openMenuNodeId = null;
    let pinnedActionsId = null;

    // Pointer drag state
    let dragState = null;
    let suppressClickUntil = 0;
    let isRendering = false;
    let destroyed = false;

    // Timers
    let dwellTimer = null;
    let dwellFolderId = null;
    let arrivalTimer = null;
    let blurCommitTimer = null;
    let noticeTimer = null;
    let ghostEl = null;

    const filterInputId = `${idPrefix}-filter`;
    const treeId = `${idPrefix}-tree`;
    const menuId = `${idPrefix}-menu`;

    // Build root DOM shell
    container.innerHTML = "";
    const rootEl = document.createElement("div");
    rootEl.className = "ml-ftree";
    rootEl.setAttribute("data-ftree-root", idPrefix);
    rootEl.setAttribute("data-ftree-theme", opts.theme);
    rootEl.innerHTML = `
      <div class="ml-ftree-header" data-ftree-header>
        <div class="ml-ftree-brand" data-ftree-brand></div>
        <div class="ml-ftree-head-acts" data-ftree-head-acts>
          <button type="button" class="ml-ftree-head-btn" data-ftree-new="file" title="新建文件" aria-label="新建文件">
            ${ICONS.plus}<span>文件</span>
          </button>
          <button type="button" class="ml-ftree-head-btn" data-ftree-new="folder" title="新建目录" aria-label="新建目录">
            ${ICONS.plus}<span>目录</span>
          </button>
        </div>
      </div>
      <div class="ml-ftree-filter-wrap" data-ftree-filter-wrap>
        <div class="ml-ftree-filter-box">
          <span class="ml-ftree-filter-icon" aria-hidden="true">${ICONS.search}</span>
          <input
            type="text"
            id="${filterInputId}"
            class="ml-ftree-filter-input"
            data-ftree-filter
            autocomplete="off"
            spellcheck="false"
            placeholder="${esc(opts.filterPlaceholder)}"
            aria-label="${esc(opts.filterPlaceholder)}"
          />
          <button type="button" class="ml-ftree-filter-clear" data-ftree-filter-clear aria-label="清空筛选" hidden>
            ${ICONS.close}
          </button>
        </div>
      </div>
      <div class="ml-ftree-recovery" data-ftree-recovery role="alert" hidden></div>
      <div class="ml-ftree-notice" data-ftree-notice role="status" hidden></div>
      <div class="ml-ftree-scroll" data-ftree-scroll>
        <div class="ml-ftree-section" data-ftree-section>
          <span class="ml-ftree-section-title" data-ftree-section-title></span>
          <span class="ml-ftree-count" data-ftree-count></span>
        </div>
        <div class="ml-ftree-list" id="${treeId}" role="tree" aria-label="${esc(opts.ariaLabel)}" data-ftree-list></div>
      </div>
      <div class="ml-ftree-sr-only" data-ftree-sr aria-live="polite" aria-atomic="true"></div>
    `;
    container.appendChild(rootEl);

    const headerEl = rootEl.querySelector("[data-ftree-header]");
    const brandEl = rootEl.querySelector("[data-ftree-brand]");
    const headActsEl = rootEl.querySelector("[data-ftree-head-acts]");
    const filterWrapEl = rootEl.querySelector("[data-ftree-filter-wrap]");
    const filterInput = rootEl.querySelector("[data-ftree-filter]");
    const filterClearBtn = rootEl.querySelector("[data-ftree-filter-clear]");
    const recoveryEl = rootEl.querySelector("[data-ftree-recovery]");
    const noticeEl = rootEl.querySelector("[data-ftree-notice]");
    const scrollEl = rootEl.querySelector("[data-ftree-scroll]");
    const sectionEl = rootEl.querySelector("[data-ftree-section]");
    const sectionTitleEl = rootEl.querySelector("[data-ftree-section-title]");
    const countEl = rootEl.querySelector("[data-ftree-count]");
    const listEl = rootEl.querySelector("[data-ftree-list]");
    const srEl = rootEl.querySelector("[data-ftree-sr]");

    filterInput.value = filterQuery;

    function announce(text) {
      if (destroyed || !srEl) return;
      srEl.textContent = "";
      if (text) {
        srEl.textContent = String(text);
      }
    }

    function showNotice(message) {
      if (noticeTimer) {
        global.clearTimeout(noticeTimer);
        noticeTimer = null;
      }
      noticeMessage = String(message || "");
      renderNotice();
      announce(noticeMessage);
      if (noticeMessage) {
        noticeTimer = global.setTimeout(() => {
          noticeTimer = null;
          if (destroyed) return;
          noticeMessage = "";
          renderNotice();
        }, 3600);
      }
    }

    function clearNotice() {
      if (noticeTimer) {
        global.clearTimeout(noticeTimer);
        noticeTimer = null;
      }
      if (!noticeMessage) return;
      noticeMessage = "";
      renderNotice();
    }

    function applyShellOptions() {
      rootEl.style.setProperty("--ftree-indent", `${opts.indentStep}px`);
      rootEl.setAttribute("data-ftree-theme", opts.theme);
      rootEl.classList.toggle("is-compact-touch", opts.compactTouchActions);
      listEl.setAttribute("aria-label", opts.ariaLabel);
      filterInput.placeholder = opts.filterPlaceholder;
      filterInput.setAttribute("aria-label", opts.filterPlaceholder);

      headerEl.hidden = !opts.showHeader;
      headActsEl.hidden = !opts.enableCreate;
      filterWrapEl.hidden = !opts.showFilter;
      sectionEl.hidden = !opts.showSectionHeader;

      if (opts.brand && (opts.brand.mark || opts.brand.name)) {
        brandEl.innerHTML =
          `<span class="ml-ftree-brand-mark" aria-hidden="true">${esc(opts.brand.mark || String(opts.brand.name).charAt(0))}</span>` +
          `<span class="ml-ftree-brand-name">${esc(opts.brand.name || "")}</span>` +
          (opts.brand.version ? `<span class="ml-ftree-brand-sub">${esc(opts.brand.version)}</span>` : "");
      } else {
        brandEl.innerHTML =
          `<span class="ml-ftree-brand-name">${esc(opts.title)}</span>` +
          (opts.subtitle ? `<span class="ml-ftree-brand-sub">${esc(opts.subtitle)}</span>` : "");
      }
      sectionTitleEl.textContent = opts.brand ? opts.title : opts.subtitle || "Workspace";
    }

    /* ==================== TREE TRAVERSAL & STABLE ID HELPERS ==================== */
    function findNodeInTree(treeArr, id, parent, ancestors) {
      const target = String(id);
      const anc = ancestors || [];
      for (let i = 0; i < treeArr.length; i += 1) {
        const item = treeArr[i];
        if (item.id === target) {
          return {
            node: item,
            parent: parent || null,
            siblings: treeArr,
            index: i,
            ancestors: anc
          };
        }
        if (item.type === "folder" && Array.isArray(item.children) && item.children.length) {
          const hit = findNodeInTree(item.children, target, item, anc.concat([item]));
          if (hit) return hit;
        }
      }
      return null;
    }

    function findNodeWithContext(id) {
      if (id == null) return null;
      return findNodeInTree(nodes, String(id), null, []);
    }

    function getPathInTree(treeArr, id) {
      const ctx = findNodeInTree(treeArr, id, null, []);
      if (!ctx) return "";
      return ctx.ancestors.map((a) => a.name).concat([ctx.node.name]).join("/");
    }

    function getNodePath(id) {
      return getPathInTree(nodes, id);
    }

    function getNodeById(id) {
      const ctx = findNodeWithContext(id);
      return ctx ? deepClone(ctx.node) : null;
    }

    function isNodeExplicitlyLocked(node) {
      return Boolean(node && (node.locked || node.disabled || disabledIds.has(node.id)));
    }

    function isLockedOrDisabled(id) {
      const ctx = findNodeWithContext(id);
      if (!ctx) return false;
      if (isNodeExplicitlyLocked(ctx.node)) return true;
      return ctx.ancestors.some((a) => isNodeExplicitlyLocked(a));
    }

    function isDescendantInTree(treeArr, ancestorId, candidateId) {
      if (String(ancestorId) === String(candidateId)) return true;
      const ctx = findNodeInTree(treeArr, candidateId, null, []);
      if (!ctx) return false;
      return ctx.ancestors.some((a) => a.id === String(ancestorId));
    }

    function collectDescendantFiles(node, parentPath, out) {
      const res = out || [];
      if (!node || node.type !== "folder" || !Array.isArray(node.children)) return res;
      const base = parentPath ? `${parentPath}/${node.name}` : node.name;
      for (let i = 0; i < node.children.length; i += 1) {
        const ch = node.children[i];
        const chPath = `${base}/${ch.name}`;
        if (ch.type === "file") {
          const entry = { id: ch.id, name: ch.name, path: chPath };
          if (ch.version !== undefined) entry.version = ch.version;
          res.push(entry);
        } else if (ch.type === "folder") {
          collectDescendantFiles(ch, base, res);
        }
      }
      return res;
    }

    function buildDescendantsDiff(oldNode, oldParentPath, newTree, deleted) {
      const beforeFiles = collectDescendantFiles(oldNode, oldParentPath, []);
      return beforeFiles.map((f) => {
        const entry = {
          id: f.id,
          name: f.name,
          oldPath: f.path,
          newPath: deleted ? null : getPathInTree(newTree, f.id)
        };
        if (f.version !== undefined) entry.version = f.version;
        return entry;
      });
    }

    function collectSubtreeIds(node, out) {
      const set = out || new Set();
      if (!node) return set;
      set.add(node.id);
      if (node.type === "folder" && Array.isArray(node.children)) {
        for (let i = 0; i < node.children.length; i += 1) {
          collectSubtreeIds(node.children[i], set);
        }
      }
      return set;
    }

    function collectAllFiles(list, prefix, parentLocked, out) {
      const arr = list || nodes;
      const res = out || [];
      for (let i = 0; i < arr.length; i += 1) {
        const n = arr[i];
        const path = prefix ? `${prefix}/${n.name}` : n.name;
        const locked = Boolean(parentLocked || isNodeExplicitlyLocked(n));
        if (n.type === "file") {
          const item = {
            id: n.id,
            name: n.name,
            path,
            kind: n.kind || inferKindFromName(n.name),
            locked,
            disabled: Boolean(n.disabled || disabledIds.has(n.id)),
            cited: citedIds.has(n.id)
          };
          if (n.version !== undefined) item.version = n.version;
          res.push(item);
        } else if (Array.isArray(n.children)) {
          collectAllFiles(n.children, path, locked, res);
        }
      }
      return res;
    }

    function collectExpandedIds(list, out) {
      const arr = list || nodes;
      const res = out || [];
      for (let i = 0; i < arr.length; i += 1) {
        const n = arr[i];
        if (n.type === "folder") {
          if (n.expanded) res.push(n.id);
          if (Array.isArray(n.children)) collectExpandedIds(n.children, res);
        }
      }
      return res;
    }

    function buildVisibleRows() {
      const q = filterQuery.trim().toLowerCase();
      const rows = [];

      function matchSubtree(node, parentPath) {
        const fullPath = parentPath ? `${parentPath}/${node.name}` : node.name;
        const selfHit =
          !q ||
          node.name.toLowerCase().includes(q) ||
          fullPath.toLowerCase().includes(q);
        if (node.type === "file") return selfHit;
        const children = Array.isArray(node.children) ? node.children : [];
        return selfHit || children.some((ch) => matchSubtree(ch, fullPath));
      }

      function walk(list, depth, ancestorIds, parentPath, parentLocked) {
        const visibleSiblings = q
          ? list.filter((n) => matchSubtree(n, parentPath))
          : list;
        const setSize = visibleSiblings.length;

        for (let i = 0; i < visibleSiblings.length; i += 1) {
          const n = visibleSiblings[i];
          const fullPath = parentPath ? `${parentPath}/${n.name}` : n.name;
          const locked = Boolean(parentLocked || isNodeExplicitlyLocked(n));
          const isFolder = n.type === "folder";
          const isExpanded = isFolder ? (q ? true : Boolean(n.expanded)) : false;
          rows.push({
            node: n,
            depth,
            posInSet: i + 1,
            setSize,
            ancestorIds: ancestorIds.slice(),
            fullPath,
            locked,
            isExpanded
          });
          if (isFolder && isExpanded && Array.isArray(n.children) && n.children.length) {
            walk(n.children, depth + 1, ancestorIds.concat([n.id]), fullPath, locked);
          }
        }
      }

      walk(nodes, 1, [], "", false);
      return rows;
    }

    function highlightMatch(name, query) {
      if (!query) return esc(name);
      const low = name.toLowerCase();
      const idx = low.indexOf(query.toLowerCase());
      if (idx === -1) return esc(name);
      return (
        esc(name.slice(0, idx)) +
        `<mark class="ml-ftree-match">${esc(name.slice(idx, idx + query.length))}</mark>` +
        esc(name.slice(idx + query.length))
      );
    }

    function getActiveRailInfo() {
      const targetId = focusedId || selectedId;
      if (!targetId) return { directFolderId: null, ancestorSet: new Set() };
      const ctx = findNodeWithContext(targetId);
      if (!ctx) return { directFolderId: null, ancestorSet: new Set() };
      const ancestorSet = new Set(ctx.ancestors.map((a) => a.id));
      let directFolderId = ctx.parent ? ctx.parent.id : null;
      if (ctx.node.type === "folder" && (ctx.node.expanded || filterQuery.trim())) {
        directFolderId = ctx.node.id;
        ancestorSet.add(ctx.node.id);
      }
      return { directFolderId, ancestorSet };
    }

    function resolveNodeIcon(node, isExpanded) {
      if (node.type === "folder") {
        return isExpanded ? ICONS.folderOpen : ICONS.folder;
      }
      const kind = node.kind || inferKindFromName(node.name);
      if (kind === "code") return ICONS.fileCode;
      if (kind === "asset") return ICONS.fileAsset;
      return ICONS.fileSpec;
    }

    /* ==================== RENDERING ==================== */
    function renderRecovery() {
      if (!recoveryState) {
        recoveryEl.hidden = true;
        recoveryEl.innerHTML = "";
        return;
      }
      recoveryEl.hidden = false;
      recoveryEl.innerHTML = `
        <div class="ml-ftree-recovery-msg">
          <span class="ml-ftree-recovery-icon" aria-hidden="true">${ICONS.alert}</span>
          <span>${esc(recoveryState.message)}</span>
        </div>
        <div class="ml-ftree-recovery-acts">
          <button type="button" class="ml-ftree-rec-btn" data-ftree-retry>重试</button>
          <button type="button" class="ml-ftree-rec-btn is-ghost" data-ftree-dismiss-recovery>关闭</button>
        </div>
      `;
    }

    function renderNotice() {
      if (!noticeMessage) {
        noticeEl.hidden = true;
        noticeEl.innerHTML = "";
        return;
      }
      noticeEl.hidden = false;
      noticeEl.innerHTML = `
        <span class="ml-ftree-notice-text">
          <span aria-hidden="true">${ICONS.lock}</span>
          <span>${esc(noticeMessage)}</span>
        </span>
        <button type="button" class="ml-ftree-notice-close" data-ftree-dismiss-notice aria-label="关闭提示">
          ${ICONS.close}
        </button>
      `;
    }

    function closeActionMenu(restoreFocus) {
      if (!openMenuNodeId) return;
      const prevId = openMenuNodeId;
      openMenuNodeId = null;
      const existing = scrollEl.querySelector(`#${cssEscape(menuId)}`);
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      const rowEl = listEl.querySelector(`.ml-ftree-row[data-node-id="${cssEscape(prevId)}"]`);
      if (rowEl) {
        rowEl.classList.remove("is-menu-open");
        const moreBtn = rowEl.querySelector("[data-ftree-more]");
        if (moreBtn) {
          moreBtn.setAttribute("aria-expanded", "false");
          if (restoreFocus) {
            try {
              moreBtn.focus({ preventScroll: true });
            } catch (_) {
              moreBtn.focus();
            }
          }
        }
      }
    }

    function openActionMenu(nodeId, triggerBtn) {
      if (openMenuNodeId === nodeId) {
        closeActionMenu(true);
        return;
      }
      closeActionMenu(false);

      const ctx = findNodeWithContext(nodeId);
      if (!ctx) return;
      const n = ctx.node;
      const isFolder = n.type === "folder";
      const locked = isLockedOrDisabled(n.id);
      const isCited = citedIds.has(n.id);
      const rowEl = listEl.querySelector(`.ml-ftree-row[data-node-id="${cssEscape(nodeId)}"]`);
      if (!rowEl) return;

      openMenuNodeId = nodeId;
      rowEl.classList.add("is-menu-open");
      if (triggerBtn) triggerBtn.setAttribute("aria-expanded", "true");

      const items = [];
      if (!isFolder && opts.enableCite) {
        items.push(`
          <button type="button" role="menuitem" class="ml-ftree-menu-item${isCited ? " is-cited" : ""}" data-ftree-menu-act="cite" data-node-id="${esc(n.id)}">
            ${ICONS.cite}
            <span>${isCited ? "取消引用" : "引用到上下文"}</span>
          </button>
        `);
      }
      if (isFolder && opts.enableCreate) {
        items.push(`
          <button type="button" role="menuitem" class="ml-ftree-menu-item" data-ftree-menu-act="new-file" data-node-id="${esc(n.id)}"${locked ? ' disabled aria-disabled="true"' : ""}>
            ${ICONS.filePlus}
            <span>${locked ? "新建文件（已锁定）" : "新建文件"}</span>
          </button>
          <button type="button" role="menuitem" class="ml-ftree-menu-item" data-ftree-menu-act="new-folder" data-node-id="${esc(n.id)}"${locked ? ' disabled aria-disabled="true"' : ""}>
            ${ICONS.folderPlus}
            <span>${locked ? "新建目录（已锁定）" : "新建目录"}</span>
          </button>
        `);
      }
      if (opts.enableRename) {
        items.push(`
          <button type="button" role="menuitem" class="ml-ftree-menu-item" data-ftree-menu-act="rename" data-node-id="${esc(n.id)}"${locked ? ' disabled aria-disabled="true"' : ""}>
            ${locked ? ICONS.lock : ICONS.edit}
            <span>${locked ? "重命名（已锁定）" : "重命名"}</span>
          </button>
        `);
      }
      if (opts.enableDelete) {
        if (items.length) items.push('<div class="ml-ftree-menu-sep" role="separator"></div>');
        items.push(`
          <button type="button" role="menuitem" class="ml-ftree-menu-item is-danger" data-ftree-menu-act="delete" data-node-id="${esc(n.id)}"${locked ? ' disabled aria-disabled="true"' : ""}>
            ${locked ? ICONS.lock : ICONS.trash}
            <span>${locked ? "删除（已锁定）" : isFolder ? "删除目录" : "删除文件"}</span>
          </button>
        `);
      }

      if (!items.length) {
        closeActionMenu(false);
        return;
      }

      const menuEl = document.createElement("div");
      menuEl.id = menuId;
      menuEl.className = "ml-ftree-action-menu";
      menuEl.setAttribute("role", "menu");
      menuEl.setAttribute("aria-label", `${n.name} 操作菜单`);
      menuEl.innerHTML = items.join("");
      scrollEl.appendChild(menuEl);

      // Position menu anchored right below row, flipping upward if near scroll viewport bottom
      const scrollRect = scrollEl.getBoundingClientRect();
      const rowRect = rowEl.getBoundingClientRect();
      const menuRect = menuEl.getBoundingClientRect();
      const spaceBelow = scrollRect.bottom - rowRect.bottom;
      let topPx = rowRect.bottom - scrollRect.top + scrollEl.scrollTop + 2;
      if (spaceBelow < menuRect.height + 10 && rowRect.top - scrollRect.top > menuRect.height + 8) {
        topPx = rowRect.top - scrollRect.top + scrollEl.scrollTop - menuRect.height - 2;
      }
      menuEl.style.top = `${Math.max(4, Math.round(topPx))}px`;

      const firstEnabled = menuEl.querySelector('.ml-ftree-menu-item:not([disabled])');
      if (firstEnabled) {
        try {
          firstEnabled.focus({ preventScroll: true });
        } catch (_) {
          firstEnabled.focus();
        }
      }
    }

    function applyLiveDragClasses() {
      const rows = listEl.querySelectorAll(".ml-ftree-row[data-node-id]");
      for (let i = 0; i < rows.length; i += 1) {
        const el = rows[i];
        const nid = el.getAttribute("data-node-id");
        const isDragging = Boolean(dragState && dragState.started && dragState.dragId === nid);
        const isTarget = Boolean(dragState && dragState.started && dragState.targetId === nid);
        el.classList.toggle("is-dragging", isDragging);
        el.classList.toggle("is-drop-forbidden", isTarget && Boolean(dragState.forbidden));
        el.classList.toggle("is-drop-before", isTarget && !dragState.forbidden && dragState.position === "before");
        el.classList.toggle("is-drop-after", isTarget && !dragState.forbidden && dragState.position === "after");
        el.classList.toggle("is-drop-inside", isTarget && !dragState.forbidden && dragState.position === "inside");
      }
    }

    function render(preserveFocusId) {
      if (destroyed) return;
      isRendering = true;
      closeActionMenu(false);

      const rows = buildVisibleRows();
      const totalFiles = collectAllFiles().length;
      const q = filterQuery.trim();
      const visibleFiles = rows.filter((r) => r.node.type === "file").length;

      countEl.textContent = q ? `${visibleFiles} / ${totalFiles} 项` : `${totalFiles} 项`;
      filterClearBtn.hidden = !filterQuery;

      if (!rows.length) {
        listEl.innerHTML = `
          <div class="ml-ftree-empty">
            <span>${q ? `未找到匹配 “${esc(filterQuery)}” 的文件` : "当前目录为空"}</span>
            ${q ? '<button type="button" class="ml-ftree-empty-btn" data-ftree-reset-filter>清空筛选</button>' : ""}
          </div>
        `;
        renderRecovery();
        renderNotice();
        isRendering = false;
        return;
      }

      // Ensure roving tabindex always lands on an existing visible row
      const hasFocusedRow = rows.some((r) => r.node.id === focusedId);
      const effectiveFocusId = hasFocusedRow
        ? focusedId
        : rows.some((r) => r.node.id === selectedId)
          ? selectedId
          : rows[0].node.id;

      const railInfo = getActiveRailInfo();

      listEl.innerHTML = rows
        .map((row, rowIdx) => {
          const n = row.node;
          const isFolder = n.type === "folder";
          const isSel = n.id === selectedId;
          const isFoc = n.id === effectiveFocusId;
          const isCited = citedIds.has(n.id);
          const isRenaming = renamingId === n.id;
          const isPending = Boolean(pendingOp && pendingOp.id === n.id);
          const isPinned = pinnedActionsId === n.id;
          const isArrival = arrivalFlashId === n.id;
          const rowDomId = `${idPrefix}-item-${rowIdx}`;
          const dropLeftPx = 8 + (row.depth - 1) * opts.indentStep + 2;

          const guidesHtml = row.ancestorIds
            .map((ancId) => {
              let cls = "ml-ftree-guide";
              if (ancId === railInfo.directFolderId) cls += " is-active-rail";
              else if (railInfo.ancestorSet.has(ancId)) cls += " is-ancestor-rail";
              return `<span class="${cls}" aria-hidden="true"></span>`;
            })
            .join("");

          const iconHtml = resolveNodeIcon(n, row.isExpanded);

          const rowClasses = [
            "ml-ftree-row",
            isSel ? "is-selected" : "",
            row.locked ? "is-locked" : "",
            isCited ? "is-cited" : "",
            isPending ? "is-pending" : "",
            isPinned ? "is-acts-pinned" : "",
            isArrival ? "is-arrival-flash" : ""
          ]
            .filter(Boolean)
            .join(" ");

          const ariaParts = [
            `role="treeitem"`,
            `id="${esc(rowDomId)}"`,
            `data-node-id="${esc(n.id)}"`,
            `data-node-type="${esc(n.type)}"`,
            `aria-level="${row.depth}"`,
            `aria-setsize="${row.setSize}"`,
            `aria-posinset="${row.posInSet}"`,
            `aria-selected="${String(isSel)}"`,
            isSel ? `aria-current="page"` : "",
            isFolder ? `aria-expanded="${String(row.isExpanded)}"` : "",
            row.locked ? `aria-disabled="true" data-locked="true"` : "",
            isCited ? `data-cited="true"` : "",
            `tabindex="${isRenaming ? "-1" : isFoc ? "0" : "-1"}"`
          ]
            .filter(Boolean)
            .join(" ");

          if (isRenaming) {
            return `
              <div class="${rowClasses}" ${ariaParts} style="--ftree-drop-left:${dropLeftPx}px;">
                <span class="ml-ftree-active-bar" aria-hidden="true"></span>
                <span class="ml-ftree-guides">${guidesHtml}</span>
                <span class="ml-ftree-chevron${isFolder ? "" : " is-leaf"}" aria-hidden="true">${ICONS.chevron}</span>
                <span class="ml-ftree-icon" aria-hidden="true">${iconHtml}</span>
                <span class="ml-ftree-rename-wrap">
                  <input
                    type="text"
                    class="ml-ftree-rename-input${renameError ? " is-invalid" : ""}"
                    data-ftree-rename-input
                    value="${esc(renameDraft || n.name)}"
                    aria-label="重命名 ${esc(n.name)}"
                    aria-invalid="${String(Boolean(renameError))}"
                  />
                </span>
              </div>
              ${renameError ? `<div class="ml-ftree-rename-err" role="alert">${esc(renameError)}</div>` : ""}
            `;
          }

          const pendingLabel =
            pendingOp && pendingOp.id === n.id
              ? pendingOp.type === "rename"
                ? "重命名中…"
                : pendingOp.type === "delete"
                  ? "删除中…"
                  : "移动中…"
              : "";

          const semanticLabel = [
            n.name,
            isFolder ? (row.isExpanded ? "已展开目录" : "已折叠目录") : "文件",
            isSel ? "当前文件" : "",
            isCited ? "已引用" : "",
            row.locked ? "只读锁定，不可重命名、删除或拖入" : ""
          ]
            .filter(Boolean)
            .join("，");

          const desktopActs = [];
          if (!isPending) {
            if (!isFolder && opts.enableCite) {
              desktopActs.push(
                `<button type="button" class="ml-ftree-act-btn${isCited ? " is-cited" : ""}" data-ftree-cite="${esc(n.id)}" title="${isCited ? "取消引用" : "引用到上下文"}" aria-label="${isCited ? "取消引用" : "引用"} ${esc(n.name)}">${isCited ? "已引用" : "+ 引用"}</button>`
              );
            }
            if (isFolder && !row.locked && opts.enableCreate) {
              desktopActs.push(
                `<button type="button" class="ml-ftree-act-btn" data-ftree-new-in="${esc(n.id)}" title="在此目录新建文件" aria-label="在 ${esc(n.name)} 中新建文件">${ICONS.filePlus}</button>`
              );
            }
            if (!row.locked && opts.enableRename) {
              desktopActs.push(
                `<button type="button" class="ml-ftree-act-btn" data-ftree-rename="${esc(n.id)}" title="重命名 (F2)" aria-label="重命名 ${esc(n.name)}">${ICONS.edit}</button>`
              );
            }
            if (!row.locked && opts.enableDelete) {
              desktopActs.push(
                `<button type="button" class="ml-ftree-act-btn is-danger" data-ftree-delete="${esc(n.id)}" title="删除 (Delete)" aria-label="删除 ${esc(n.name)}">${ICONS.trash}</button>`
              );
            }
          }

          const hasAnyMenuAction =
            (!isFolder && opts.enableCite) ||
            (isFolder && opts.enableCreate) ||
            opts.enableRename ||
            opts.enableDelete;

          return `
            <div
              class="${rowClasses}"
              ${ariaParts}
              aria-label="${esc(semanticLabel)}"
              style="--ftree-drop-left:${dropLeftPx}px;"
            >
              <span class="ml-ftree-active-bar" aria-hidden="true"></span>
              <span class="ml-ftree-drop-cap" aria-hidden="true"></span>
              <span class="ml-ftree-guides">${guidesHtml}</span>
              <span class="ml-ftree-chevron${isFolder ? "" : " is-leaf"}" data-ftree-toggle="${esc(n.id)}" aria-hidden="true">${ICONS.chevron}</span>
              <span class="ml-ftree-icon" aria-hidden="true">${iconHtml}</span>
              <span class="ml-ftree-name" title="${esc(row.fullPath + (row.locked ? "（只读锁定）" : ""))}">${highlightMatch(n.name, q)}</span>
              ${row.locked ? `<span class="ml-ftree-lock-badge" title="只读锁定：不可重命名、删除或拖入" aria-hidden="true">${ICONS.lock}</span>` : ""}
              ${isCited ? `<span class="ml-ftree-cited-dot" title="已引用为上下文" aria-hidden="true"></span>` : ""}
              ${pendingLabel ? `<span class="ml-ftree-pending-tag">${esc(pendingLabel)}</span>` : ""}
              ${desktopActs.length ? `<span class="ml-ftree-row-acts">${desktopActs.join("")}</span>` : ""}
              ${
                !isPending && hasAnyMenuAction
                  ? `<button type="button" class="ml-ftree-more-btn" data-ftree-more="${esc(n.id)}" aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(menuId)}" title="更多操作" aria-label="更多操作：${esc(n.name)}">${ICONS.more}</button>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      applyLiveDragClasses();
      renderRecovery();
      renderNotice();

      if (renamingId) {
        const inp = listEl.querySelector("[data-ftree-rename-input]");
        if (inp) {
          inp.focus();
          const dot = inp.value.lastIndexOf(".");
          const selEnd = dot > 0 ? dot : inp.value.length;
          try {
            inp.setSelectionRange(0, selEnd);
          } catch (_) {}
        }
      } else if (preserveFocusId) {
        const targetRow = listEl.querySelector(`.ml-ftree-row[data-node-id="${cssEscape(preserveFocusId)}"]`);
        if (targetRow) {
          try {
            targetRow.focus({ preventScroll: true });
          } catch (_) {
            targetRow.focus();
          }
        }
      }

      isRendering = false;
    }

    function triggerArrivalFlash(nodeId) {
      if (arrivalTimer) {
        global.clearTimeout(arrivalTimer);
        arrivalTimer = null;
      }
      arrivalFlashId = nodeId;
      arrivalTimer = global.setTimeout(() => {
        arrivalTimer = null;
        if (destroyed) return;
        if (arrivalFlashId === nodeId) {
          arrivalFlashId = null;
          const rowEl = listEl.querySelector(`.ml-ftree-row[data-node-id="${cssEscape(nodeId)}"]`);
          if (rowEl) rowEl.classList.remove("is-arrival-flash");
        }
      }, 540);
    }

    /* ==================== CORE ACTIONS & ASYNC MUTATIONS ==================== */
    function selectNode(id, selectOpts) {
      const ctx = findNodeWithContext(id);
      if (!ctx) return false;
      const locked = isLockedOrDisabled(ctx.node.id);
      const disabled = Boolean(ctx.node.disabled || disabledIds.has(ctx.node.id));
      focusedId = ctx.node.id;

      if (ctx.node.type === "file") {
        if (locked && !opts.allowSelectLocked) {
          showNotice(`“${ctx.node.name}”已锁定，当前不可选中编辑。`);
          render(selectOpts && selectOpts.focus ? ctx.node.id : null);
          return false;
        }
        selectedId = ctx.node.id;
        clearNotice();
        render(selectOpts && selectOpts.focus ? ctx.node.id : null);
        if (opts.onSelect) {
          opts.onSelect({
            id: ctx.node.id,
            node: deepClone(ctx.node),
            path: getNodePath(ctx.node.id),
            locked,
            disabled
          });
        }
        return true;
      }

      if (!selectOpts || selectOpts.toggleFolder !== false) {
        ctx.node.expanded = !ctx.node.expanded;
      }
      render(selectOpts && selectOpts.focus ? ctx.node.id : null);
      return true;
    }

    function toggleFolder(id, force) {
      const ctx = findNodeWithContext(id);
      if (!ctx || ctx.node.type !== "folder") return false;
      ctx.node.expanded = typeof force === "boolean" ? force : !ctx.node.expanded;
      render();
      return ctx.node.expanded;
    }

    function toggleCite(id) {
      const ctx = findNodeWithContext(id);
      if (!ctx || ctx.node.type !== "file") return false;
      const nextCited = !citedIds.has(ctx.node.id);
      if (!opts.controlledCite) {
        if (nextCited) citedIds.add(ctx.node.id);
        else citedIds.delete(ctx.node.id);
        render();
      }
      announce(`${ctx.node.name} ${nextCited ? "已引用到上下文" : "已取消引用"}`);
      if (opts.onCite) {
        opts.onCite({
          id: ctx.node.id,
          node: deepClone(ctx.node),
          path: getNodePath(ctx.node.id),
          cited: nextCited
        });
      }
      return nextCited;
    }

    function startRename(id) {
      if (!opts.enableRename) return false;
      const ctx = findNodeWithContext(id);
      if (!ctx) return false;
      if (isLockedOrDisabled(ctx.node.id)) {
        showNotice(`“${ctx.node.name}”处于锁定状态，无法重命名。`);
        return false;
      }
      closeActionMenu(false);
      clearNotice();
      renamingId = ctx.node.id;
      renameDraft = ctx.node.name;
      renameError = "";
      focusedId = ctx.node.id;
      render();
      return true;
    }

    function cancelRename() {
      if (!renamingId) return;
      if (blurCommitTimer) {
        global.clearTimeout(blurCommitTimer);
        blurCommitTimer = null;
      }
      const id = renamingId;
      renamingId = null;
      renameDraft = "";
      renameError = "";
      render(id);
    }

    function executeRenameAsync(id, nextName) {
      const ctx = findNodeWithContext(id);
      if (!ctx) return Promise.resolve({ ok: false, message: "节点不存在。" });
      if (isLockedOrDisabled(id)) {
        const msg = `“${ctx.node.name}”处于锁定状态，无法重命名。`;
        showNotice(msg);
        return Promise.resolve({ ok: false, locked: true, message: msg });
      }

      const snapshot = deepClone(nodes);
      const oldName = ctx.node.name;
      const oldPath = getNodePath(id);
      const oldParentPath = ctx.ancestors.map((a) => a.name).join("/");

      // Build preview tree with new name so host callback gets exact newPath & descendants
      const previewTree = deepClone(nodes);
      const previewCtx = findNodeInTree(previewTree, id, null, []);
      if (!previewCtx) return Promise.resolve({ ok: false, message: "节点不存在。" });
      previewCtx.node.name = nextName;
      if (previewCtx.node.type === "file") {
        previewCtx.node.kind = inferKindFromName(nextName);
      }
      const newPath = getPathInTree(previewTree, id);
      const descendants = buildDescendantsDiff(ctx.node, oldParentPath, previewTree, false);

      renamingId = null;
      renameDraft = "";
      renameError = "";
      recoveryState = null;

      if (!opts.onRename) {
        nodes = previewTree;
        focusedId = id;
        render(id);
        announce(`已重命名为 ${nextName}`);
        return Promise.resolve({ ok: true, id, oldName, newName: nextName, oldPath, newPath, descendants });
      }

      pendingOp = { type: "rename", id };
      render();

      return Promise.resolve()
        .then(() =>
          opts.onRename({
            id,
            oldName,
            newName: nextName,
            oldPath,
            newPath,
            descendants,
            node: deepClone(previewCtx.node),
            type: previewCtx.node.type
          })
        )
        .then((res) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          if (res === false || (res && res.ok === false)) {
            nodes = snapshot;
            const msg = (res && res.message) || `重命名 “${oldName}” 失败，已恢复原始名称。`;
            recoveryState = {
              kind: "rename",
              message: msg,
              retry: () => executeRenameAsync(id, nextName)
            };
            render();
            announce(msg);
            return { ok: false, message: msg };
          }
          nodes = previewTree;
          recoveryState = null;
          focusedId = id;
          render(id);
          announce(`已重命名为 ${nextName}`);
          return { ok: true, id, oldName, newName: nextName, oldPath, newPath, descendants };
        })
        .catch((err) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          nodes = snapshot;
          const msg = (err && err.message) || `重命名 “${oldName}” 失败，已恢复原始名称。`;
          recoveryState = {
            kind: "rename",
            message: msg,
            retry: () => executeRenameAsync(id, nextName)
          };
          render();
          announce(msg);
          return { ok: false, message: msg };
        });
    }

    function commitRename(rawName, commitOpts) {
      if (!renamingId) return Promise.resolve({ ok: false });
      const fromBlur = Boolean(commitOpts && commitOpts.fromBlur);
      if (blurCommitTimer) {
        global.clearTimeout(blurCommitTimer);
        blurCommitTimer = null;
      }
      const id = renamingId;
      const ctx = findNodeWithContext(id);
      if (!ctx) {
        renamingId = null;
        renameDraft = "";
        renameError = "";
        render();
        return Promise.resolve({ ok: false });
      }

      const nextName = String(rawName == null ? "" : rawName).trim();
      renameDraft = nextName;
      if (!nextName) {
        if (fromBlur) {
          cancelRename();
          return Promise.resolve({ ok: false, cancelled: true });
        }
        renameError = "名称不能为空，请输入有效名称。";
        render();
        return Promise.resolve({ ok: false, message: renameError });
      }
      if (/[\\/]/.test(nextName)) {
        if (fromBlur) {
          cancelRename();
          return Promise.resolve({ ok: false, cancelled: true });
        }
        renameError = "名称不能包含路径斜杠 / 或 \\。";
        render();
        return Promise.resolve({ ok: false, message: renameError });
      }
      const dup = ctx.siblings.some(
        (s) => s.id !== id && s.name.toLowerCase() === nextName.toLowerCase()
      );
      if (dup) {
        if (fromBlur) {
          cancelRename();
          return Promise.resolve({ ok: false, cancelled: true });
        }
        renameError = `同级目录下已存在 “${nextName}”，请更换名称。`;
        render();
        return Promise.resolve({ ok: false, message: renameError });
      }
      if (nextName === ctx.node.name) {
        cancelRename();
        return Promise.resolve({ ok: true, unchanged: true });
      }
      return executeRenameAsync(id, nextName);
    }

    function createNode(createOpts, legacyParentId) {
      if (!opts.enableCreate) return null;
      const params =
        typeof createOpts === "string"
          ? { type: createOpts, parentId: legacyParentId }
          : Object.assign({}, createOpts || {});
      const type = params.type === "folder" ? "folder" : "file";
      const explicitParentId = params.parentId != null ? String(params.parentId) : null;

      let parentList = nodes;
      let parentNode = null;

      if (explicitParentId) {
        const pCtx = findNodeWithContext(explicitParentId);
        if (!pCtx || pCtx.node.type !== "folder") return null;
        if (isLockedOrDisabled(pCtx.node.id)) {
          showNotice(`“${pCtx.node.name}”已锁定，不能在其中新建${type === "folder" ? "目录" : "文件"}。`);
          return null;
        }
        parentNode = pCtx.node;
        parentNode.expanded = true;
        parentNode.children = Array.isArray(parentNode.children) ? parentNode.children : [];
        parentList = parentNode.children;
      } else {
        const targetRef = selectedId || focusedId;
        if (targetRef) {
          const ctx = findNodeWithContext(targetRef);
          if (ctx) {
            if (ctx.node.type === "folder" && !isLockedOrDisabled(ctx.node.id)) {
              parentNode = ctx.node;
              parentNode.expanded = true;
              parentNode.children = Array.isArray(parentNode.children) ? parentNode.children : [];
              parentList = parentNode.children;
            } else if (ctx.parent && !isLockedOrDisabled(ctx.parent.id)) {
              parentNode = ctx.parent;
              parentNode.expanded = true;
              parentNode.children = Array.isArray(parentNode.children) ? parentNode.children : [];
              parentList = parentNode.children;
            }
          }
        }
        if (!parentNode && type === "file") {
          const firstUnlocked = nodes.find((n) => n.type === "folder" && !isLockedOrDisabled(n.id));
          if (firstUnlocked) {
            parentNode = firstUnlocked;
            parentNode.expanded = true;
            parentNode.children = Array.isArray(firstUnlocked.children) ? firstUnlocked.children : [];
            parentList = parentNode.children;
          }
        }
      }

      const desiredName = params.name ? String(params.name).trim() : "";
      let finalName = desiredName || (type === "folder" ? `draft-group-${newNodeSeq}` : `spec-draft-${newNodeSeq}.md`);
      if (!desiredName) newNodeSeq += 1;
      let suffix = 2;
      while (parentList.some((s) => s.name.toLowerCase() === finalName.toLowerCase())) {
        if (desiredName) {
          const dot = desiredName.lastIndexOf(".");
          finalName =
            dot > 0
              ? `${desiredName.slice(0, dot)}-${suffix}${desiredName.slice(dot)}`
              : `${desiredName}-${suffix}`;
        } else {
          finalName = type === "folder" ? `draft-group-${suffix}` : `spec-draft-${suffix}.md`;
        }
        suffix += 1;
      }

      const newId =
        params.id && String(params.id).trim()
          ? String(params.id).trim()
          : `node-${uid}-${Date.now().toString(36)}-${newNodeSeq++}`;
      const newNode =
        type === "folder"
          ? { id: newId, name: finalName, type: "folder", expanded: true, version: params.version != null ? params.version : 1, children: [] }
          : {
              id: newId,
              name: finalName,
              type: "file",
              kind: params.kind || inferKindFromName(finalName),
              version: params.version != null ? params.version : 1
            };

      parentList.push(newNode);
      const parentId = parentNode ? parentNode.id : null;
      const path = getNodePath(newId);
      focusedId = newId;
      if (type === "file") selectedId = newId;

      const shouldAutoRename = params.startRename !== undefined ? Boolean(params.startRename) : !desiredName;
      if (shouldAutoRename && opts.enableRename) {
        renamingId = newId;
        renameDraft = finalName;
        renameError = "";
      }

      clearNotice();
      render(shouldAutoRename ? null : newId);
      announce(`已新建${type === "folder" ? "目录" : "文件"} ${finalName}`);

      const payload = { id: newId, parentId, node: deepClone(newNode), path };
      if (opts.onCreate) {
        opts.onCreate(payload);
      }
      return payload;
    }

    function removeNode(id) {
      const ctx = findNodeWithContext(id);
      if (!ctx) return Promise.resolve({ ok: false, message: "目标节点不存在。" });
      if (isLockedOrDisabled(ctx.node.id)) {
        const msg = `“${ctx.node.name}”处于锁定状态，无法删除。`;
        showNotice(msg);
        return Promise.resolve({ ok: false, locked: true, message: msg });
      }

      closeActionMenu(false);
      const snapshot = deepClone(nodes);
      const prevSelectedId = selectedId;
      const prevFocusedId = focusedId;
      const oldPath = getNodePath(ctx.node.id);
      const oldParentPath = ctx.ancestors.map((a) => a.name).join("/");
      const removedNodeClone = deepClone(ctx.node);
      const descendants = buildDescendantsDiff(ctx.node, oldParentPath, [], true);
      const removedIds = collectSubtreeIds(ctx.node);

      // Compute neighbor focus target before removing
      const nextSibling = ctx.siblings[ctx.index + 1] || ctx.siblings[ctx.index - 1] || ctx.parent || null;

      // Preview tree after removal
      const previewTree = deepClone(nodes);
      const pCtx = findNodeInTree(previewTree, ctx.node.id, null, []);
      if (pCtx) pCtx.siblings.splice(pCtx.index, 1);

      function commitDelete() {
        nodes = previewTree;
        removedIds.forEach((rid) => citedIds.delete(rid));
        if (selectedId && removedIds.has(selectedId)) {
          const remainingFiles = collectAllFiles();
          selectedId = remainingFiles[0] ? remainingFiles[0].id : null;
        }
        focusedId = nextSibling ? nextSibling.id : selectedId || (nodes[0] && nodes[0].id) || null;
        recoveryState = null;
        render(focusedId);
        announce(`已删除 ${removedNodeClone.name}`);
        return {
          ok: true,
          id: removedNodeClone.id,
          node: removedNodeClone,
          oldPath,
          descendants
        };
      }

      if (!opts.onDelete) {
        return Promise.resolve(commitDelete());
      }

      pendingOp = { type: "delete", id: ctx.node.id };
      recoveryState = null;
      render();

      return Promise.resolve()
        .then(() =>
          opts.onDelete({
            id: removedNodeClone.id,
            node: removedNodeClone,
            oldPath,
            descendants
          })
        )
        .then((res) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          if (res === false || (res && res.ok === false)) {
            nodes = snapshot;
            selectedId = prevSelectedId;
            focusedId = prevFocusedId;
            const msg = (res && res.message) || `删除 “${removedNodeClone.name}” 失败，已保留原始目录结构。`;
            recoveryState = {
              kind: "delete",
              message: msg,
              retry: () => removeNode(removedNodeClone.id)
            };
            render();
            announce(msg);
            return { ok: false, message: msg };
          }
          return commitDelete();
        })
        .catch((err) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          nodes = snapshot;
          selectedId = prevSelectedId;
          focusedId = prevFocusedId;
          const msg = (err && err.message) || `删除 “${removedNodeClone.name}” 失败，已保留原始目录结构。`;
          recoveryState = {
            kind: "delete",
            message: msg,
            retry: () => removeNode(removedNodeClone.id)
          };
          render();
          announce(msg);
          return { ok: false, message: msg };
        });
    }

    /* ==================== 3-ZONE DRAG EVALUATION & ASYNC MOVE ==================== */
    function evaluateDrop(dragId, targetId, ratioOrPos) {
      if (!dragId || !targetId) {
        return { valid: false, forbidden: false, reason: "", position: null, cue: "" };
      }
      const dragCtx = findNodeWithContext(dragId);
      const targetCtx = findNodeWithContext(targetId);
      if (!dragCtx || !targetCtx) {
        return { valid: false, forbidden: false, reason: "", position: null, cue: "" };
      }

      if (isLockedOrDisabled(dragId)) {
        return {
          valid: false,
          forbidden: true,
          reason: "锁定节点不可移动",
          position: "inside",
          cue: "锁定节点不可移动"
        };
      }

      if (String(dragId) === String(targetId)) {
        if (dragCtx.node.type === "folder") {
          return {
            valid: false,
            forbidden: true,
            reason: "不能移入自身目录",
            position: "inside",
            cue: "不能移入自身目录"
          };
        }
        return { valid: false, forbidden: false, reason: "", position: null, cue: "" };
      }

      let position;
      if (ratioOrPos === "before" || ratioOrPos === "inside" || ratioOrPos === "after") {
        position = ratioOrPos;
        if (position === "inside" && targetCtx.node.type !== "folder") {
          position = "after";
        }
      } else {
        const ratio = clamp(numOr(ratioOrPos, 0.5), 0, 1);
        if (targetCtx.node.type === "folder") {
          if (ratio < 0.25) position = "before";
          else if (ratio > 0.75) position = "after";
          else position = "inside";
        } else {
          position = ratio < 0.5 ? "before" : "after";
        }
      }

      if (dragCtx.node.type === "folder" && isDescendantInTree(nodes, dragId, targetId)) {
        return {
          valid: false,
          forbidden: true,
          reason: "不能移入自身子孙目录",
          position,
          cue: "不能移入自身子孙目录"
        };
      }

      const targetParentLocked = targetCtx.ancestors.some((a) => isNodeExplicitlyLocked(a));
      if (targetParentLocked) {
        return {
          valid: false,
          forbidden: true,
          reason: "不可移入锁定目录",
          position,
          cue: "不可移入锁定目录"
        };
      }
      if (isNodeExplicitlyLocked(targetCtx.node) && position === "inside") {
        return {
          valid: false,
          forbidden: true,
          reason: "不可移入锁定目录",
          position,
          cue: "不可移入锁定目录"
        };
      }

      // Check duplicate sibling name when moving across different parent folders
      const destParentId = position === "inside" ? targetCtx.node.id : targetCtx.parent ? targetCtx.parent.id : null;
      const srcParentId = dragCtx.parent ? dragCtx.parent.id : null;
      if (destParentId !== srcParentId) {
        const destSiblings =
          position === "inside"
            ? targetCtx.node.children || []
            : targetCtx.siblings;
        const nameClash = destSiblings.some(
          (s) => s.id !== dragCtx.node.id && s.name.toLowerCase() === dragCtx.node.name.toLowerCase()
        );
        if (nameClash) {
          return {
            valid: false,
            forbidden: true,
            reason: "目标目录已存在同名项",
            position,
            cue: "目标目录已存在同名项"
          };
        }
      }

      const cue =
        position === "inside"
          ? `移入 ${targetCtx.node.name}/`
          : position === "before"
            ? `插在 ${targetCtx.node.name} 之前`
            : `插在 ${targetCtx.node.name} 之后`;

      return { valid: true, forbidden: false, reason: "", position, cue };
    }

    function applyMoveInTree(treeArr, dragId, targetId, position) {
      const src = findNodeInTree(treeArr, dragId, null, []);
      if (!src) return false;
      const moved = src.siblings.splice(src.index, 1)[0];
      const dst = findNodeInTree(treeArr, targetId, null, []);
      if (!dst) return false;

      if (position === "inside" && dst.node.type === "folder") {
        dst.node.expanded = true;
        dst.node.children = Array.isArray(dst.node.children) ? dst.node.children : [];
        dst.node.children.push(moved);
      } else {
        const insertAt = position === "before" ? dst.index : dst.index + 1;
        dst.siblings.splice(insertAt, 0, moved);
      }
      return true;
    }

    function executeMove(dragId, targetId, position) {
      const evalRes = evaluateDrop(dragId, targetId, position);
      if (!evalRes.valid) {
        if (evalRes.forbidden && evalRes.reason) {
          showNotice(evalRes.reason);
        }
        return Promise.resolve({ ok: false, forbidden: evalRes.forbidden, message: evalRes.reason || "非法落点" });
      }

      const dragCtx = findNodeWithContext(dragId);
      if (!dragCtx) return Promise.resolve({ ok: false, message: "源节点不存在。" });

      const snapshot = deepClone(nodes);
      const oldPath = getNodePath(dragId);
      const oldParentPath = dragCtx.ancestors.map((a) => a.name).join("/");

      const previewTree = deepClone(nodes);
      if (!applyMoveInTree(previewTree, dragId, targetId, evalRes.position)) {
        return Promise.resolve({ ok: false, message: "移动目标不可用。" });
      }
      const newPath = getPathInTree(previewTree, dragId);
      const descendants = buildDescendantsDiff(dragCtx.node, oldParentPath, previewTree, false);
      const movedNodeClone = deepClone(dragCtx.node);

      function commitMove() {
        nodes = previewTree;
        recoveryState = null;
        focusedId = String(dragId);
        triggerArrivalFlash(String(dragId));
        render(String(dragId));
        announce(`已移动至 ${newPath}`);
        if (opts.onMoved) {
          opts.onMoved({
            dragId: String(dragId),
            targetId: String(targetId),
            position: evalRes.position,
            oldPath,
            newPath,
            descendants
          });
        }
        return { ok: true, dragId: String(dragId), oldPath, newPath, descendants };
      }

      if (!opts.onMove) {
        return Promise.resolve(commitMove());
      }

      pendingOp = { type: "move", id: String(dragId) };
      recoveryState = null;
      render();

      return Promise.resolve()
        .then(() =>
          opts.onMove({
            dragId: String(dragId),
            targetId: String(targetId),
            position: evalRes.position,
            oldPath,
            newPath,
            descendants,
            node: movedNodeClone
          })
        )
        .then((res) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          if (res === false || (res && res.ok === false)) {
            nodes = snapshot;
            const msg = (res && res.message) || "移动失败：目标目录写入受限，原始结构已完整保留。";
            recoveryState = {
              kind: "move",
              message: msg,
              retry: () => executeMove(dragId, targetId, evalRes.position)
            };
            render();
            announce(msg);
            return { ok: false, message: msg };
          }
          return commitMove();
        })
        .catch((err) => {
          if (destroyed) return { ok: false };
          pendingOp = null;
          nodes = snapshot;
          const msg = (err && err.message) || "移动失败：目标目录写入受限，原始结构已完整保留。";
          recoveryState = {
            kind: "move",
            message: msg,
            retry: () => executeMove(dragId, targetId, evalRes.position)
          };
          render();
          announce(msg);
          return { ok: false, message: msg };
        });
    }

    /* ==================== POINTER DRAG ENGINE (CLICK-SAFE) ==================== */
    function clearDwellTimer() {
      if (dwellTimer) {
        global.clearTimeout(dwellTimer);
        dwellTimer = null;
      }
      dwellFolderId = null;
    }

    function removeGhost() {
      if (ghostEl && ghostEl.parentNode) {
        ghostEl.parentNode.removeChild(ghostEl);
      }
      ghostEl = null;
    }

    function updateGhost(x, y, label, cue, forbidden) {
      if (!ghostEl) {
        ghostEl = document.createElement("div");
        ghostEl.className = "ml-ftree-ghost";
        ghostEl.setAttribute("data-ftree-instance", idPrefix);
        ghostEl.setAttribute("data-ftree-theme", opts.theme);
        document.body.appendChild(ghostEl);
      }
      ghostEl.classList.toggle("is-forbidden", Boolean(forbidden));
      ghostEl.style.left = `${Math.round(x)}px`;
      ghostEl.style.top = `${Math.round(y)}px`;
      ghostEl.innerHTML =
        `<span>${esc(label)}</span>` +
        (cue ? `<span class="ml-ftree-ghost-cue">${esc(cue)}</span>` : "");
    }

    function stopDrag() {
      const wasStarted = Boolean(dragState && dragState.started);
      clearDwellTimer();
      removeGhost();
      dragState = null;
      global.removeEventListener("pointermove", onWindowPointerMove);
      global.removeEventListener("pointerup", onWindowPointerUp);
      global.removeEventListener("pointercancel", onWindowPointerCancel);
      global.removeEventListener("keydown", onDragKeyDown);
      // CRITICAL: Only touch DOM when a true drag actually started!
      // A normal click (wasStarted === false) must NEVER trigger a re-render on pointerup.
      if (wasStarted && !destroyed) {
        applyLiveDragClasses();
      }
    }

    function onDragKeyDown(e) {
      if (e.key === "Escape" && dragState) {
        e.preventDefault();
        stopDrag();
      }
    }

    function onWindowPointerMove(e) {
      if (!dragState || destroyed) return;
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      if (!dragState.started) {
        if (Math.hypot(dx, dy) < 6) return;
        dragState.started = true;
        closeActionMenu(false);
      }

      const elAtPoint = document.elementFromPoint(e.clientX, e.clientY);
      const rowEl = elAtPoint ? elAtPoint.closest(".ml-ftree-row[data-node-id]") : null;

      if (!rowEl || !listEl.contains(rowEl)) {
        dragState.targetId = null;
        dragState.position = null;
        dragState.forbidden = false;
        dragState.valid = false;
        dragState.reason = "";
        clearDwellTimer();
        updateGhost(e.clientX, e.clientY, dragState.dragName, "移回目录树以归位", false);
        applyLiveDragClasses();
        return;
      }

      const targetId = rowEl.getAttribute("data-node-id");
      const rect = rowEl.getBoundingClientRect();
      const ratio = rect.height > 0 ? clamp((e.clientY - rect.top) / rect.height, 0, 1) : 0.5;
      const evalRes = evaluateDrop(dragState.dragId, targetId, ratio);

      dragState.targetId = targetId;
      dragState.position = evalRes.position;
      dragState.forbidden = evalRes.forbidden;
      dragState.valid = evalRes.valid;
      dragState.reason = evalRes.reason;

      // Dwell auto-expand on collapsed unlocked folders (default 520ms)
      const targetCtx = findNodeWithContext(targetId);
      if (
        evalRes.valid &&
        evalRes.position === "inside" &&
        targetCtx &&
        targetCtx.node.type === "folder" &&
        !targetCtx.node.expanded
      ) {
        if (dwellFolderId !== targetId) {
          clearDwellTimer();
          dwellFolderId = targetId;
          dwellTimer = global.setTimeout(() => {
            dwellTimer = null;
            if (destroyed || !dragState || !dragState.started) return;
            const latest = findNodeWithContext(targetId);
            if (latest && latest.node.type === "folder" && !latest.node.expanded) {
              latest.node.expanded = true;
              render();
              announce(`已自动展开目录 ${latest.node.name}`);
            }
          }, opts.dwellDelayMs);
        }
      } else {
        clearDwellTimer();
      }

      updateGhost(
        e.clientX,
        e.clientY,
        dragState.dragName,
        evalRes.forbidden ? evalRes.reason : evalRes.cue,
        evalRes.forbidden
      );
      applyLiveDragClasses();
    }

    function onWindowPointerUp() {
      if (!dragState) return;
      const snap = Object.assign({}, dragState);
      if (snap.started) {
        suppressClickUntil = Date.now() + 260;
      }
      stopDrag();
      if (snap.started) {
        if (snap.valid && snap.targetId && snap.position) {
          executeMove(snap.dragId, snap.targetId, snap.position);
        } else if (snap.forbidden && snap.reason) {
          showNotice(snap.reason);
        }
      }
    }

    function onWindowPointerCancel() {
      if (!dragState) return;
      stopDrag();
    }

    /* ==================== EVENT HANDLERS ==================== */
    function onFilterInput() {
      filterQuery = filterInput.value;
      render();
      if (opts.onFilterChange) opts.onFilterChange(filterQuery);
    }

    function onFilterKeyDown(e) {
      if (e.key === "Escape") {
        if (filterQuery) {
          e.preventDefault();
          setFilter("");
        } else {
          const firstRow = listEl.querySelector(".ml-ftree-row[data-node-id]");
          if (firstRow) firstRow.focus();
        }
      } else if (e.key === "ArrowDown") {
        const firstRow = listEl.querySelector(".ml-ftree-row[data-node-id]");
        if (firstRow) {
          e.preventDefault();
          focusedId = firstRow.getAttribute("data-node-id");
          render(focusedId);
        }
      }
    }

    function onFilterClearClick() {
      setFilter("");
      filterInput.focus();
    }

    function onRootClick(e) {
      const newBtn = e.target.closest("[data-ftree-new]");
      if (newBtn) {
        createNode({ type: newBtn.getAttribute("data-ftree-new") });
        return;
      }
      if (e.target.closest("[data-ftree-reset-filter]")) {
        setFilter("");
        return;
      }
      if (e.target.closest("[data-ftree-retry]")) {
        if (recoveryState && typeof recoveryState.retry === "function") {
          const fn = recoveryState.retry;
          recoveryState = null;
          renderRecovery();
          fn();
        }
        return;
      }
      if (e.target.closest("[data-ftree-dismiss-recovery]")) {
        recoveryState = null;
        renderRecovery();
        return;
      }
      if (e.target.closest("[data-ftree-dismiss-notice]")) {
        clearNotice();
        return;
      }

      const menuActBtn = e.target.closest("[data-ftree-menu-act]");
      if (menuActBtn) {
        e.stopPropagation();
        if (menuActBtn.disabled) return;
        const act = menuActBtn.getAttribute("data-ftree-menu-act");
        const nid = menuActBtn.getAttribute("data-node-id");
        closeActionMenu(false);
        if (act === "cite") toggleCite(nid);
        else if (act === "new-file") createNode({ type: "file", parentId: nid });
        else if (act === "new-folder") createNode({ type: "folder", parentId: nid });
        else if (act === "rename") startRename(nid);
        else if (act === "delete") removeNode(nid);
        return;
      }

      const moreBtn = e.target.closest("[data-ftree-more]");
      if (moreBtn) {
        e.stopPropagation();
        openActionMenu(moreBtn.getAttribute("data-ftree-more"), moreBtn);
        return;
      }

      const newInBtn = e.target.closest("[data-ftree-new-in]");
      if (newInBtn) {
        e.stopPropagation();
        createNode({ type: "file", parentId: newInBtn.getAttribute("data-ftree-new-in") });
        return;
      }

      const renameBtn = e.target.closest("[data-ftree-rename]");
      if (renameBtn) {
        e.stopPropagation();
        startRename(renameBtn.getAttribute("data-ftree-rename"));
        return;
      }

      const deleteBtn = e.target.closest("[data-ftree-delete]");
      if (deleteBtn) {
        e.stopPropagation();
        removeNode(deleteBtn.getAttribute("data-ftree-delete"));
        return;
      }

      const citeBtn = e.target.closest("[data-ftree-cite]");
      if (citeBtn) {
        e.stopPropagation();
        toggleCite(citeBtn.getAttribute("data-ftree-cite"));
        return;
      }

      const rowEl = e.target.closest(".ml-ftree-row[data-node-id]");
      if (rowEl && !renamingId && Date.now() >= suppressClickUntil) {
        const nid = rowEl.getAttribute("data-node-id");
        selectNode(nid, { focus: true });
      }
    }

    function onListPointerDown(e) {
      if (!opts.enableDrag || e.button !== 0 || renamingId || pendingOp) return;
      if (e.pointerType === "touch") return;
      if (e.target.closest("button, input, .ml-ftree-action-menu")) return;
      const rowEl = e.target.closest(".ml-ftree-row[data-node-id]");
      if (!rowEl) return;
      const dragId = rowEl.getAttribute("data-node-id");
      const ctx = findNodeWithContext(dragId);
      if (!ctx) return;

      dragState = {
        dragId: ctx.node.id,
        dragName: ctx.node.name,
        startX: e.clientX,
        startY: e.clientY,
        started: false,
        targetId: null,
        position: null,
        valid: false,
        forbidden: false,
        reason: ""
      };
      global.addEventListener("pointermove", onWindowPointerMove);
      global.addEventListener("pointerup", onWindowPointerUp);
      global.addEventListener("pointercancel", onWindowPointerCancel);
      global.addEventListener("keydown", onDragKeyDown);
    }

    function onScrollKeyDown(e) {
      // Handle open action menu navigation
      if (openMenuNodeId) {
        const menuEl = scrollEl.querySelector(`#${cssEscape(menuId)}`);
        if (menuEl && menuEl.contains(document.activeElement)) {
          const items = Array.prototype.slice.call(
            menuEl.querySelectorAll('.ml-ftree-menu-item:not([disabled])')
          );
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            closeActionMenu(true);
            return;
          }
          if (items.length && (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End")) {
            e.preventDefault();
            const cur = items.indexOf(document.activeElement);
            let next = 0;
            if (e.key === "ArrowDown") next = cur < 0 ? 0 : (cur + 1) % items.length;
            else if (e.key === "ArrowUp") next = cur <= 0 ? items.length - 1 : cur - 1;
            else if (e.key === "Home") next = 0;
            else if (e.key === "End") next = items.length - 1;
            items[next].focus();
            return;
          }
        }
      }
    }

    function onListKeyDown(e) {
      if (renamingId) {
        const inp = listEl.querySelector("[data-ftree-rename-input]");
        if (e.key === "Enter") {
          e.preventDefault();
          commitRename(inp ? inp.value : "");
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          cancelRename();
        }
        return;
      }

      if (e.key === "Escape") {
        if (openMenuNodeId) {
          e.preventDefault();
          e.stopPropagation();
          closeActionMenu(true);
          return;
        }
        if (filterQuery) {
          e.preventDefault();
          e.stopPropagation();
          setFilter("");
          return;
        }
        if (noticeMessage) {
          e.preventDefault();
          e.stopPropagation();
          clearNotice();
          return;
        }
        if (recoveryState) {
          e.preventDefault();
          e.stopPropagation();
          recoveryState = null;
          renderRecovery();
          return;
        }
      }

      // Let nested buttons (e.g. inline action buttons) handle Enter/Space natively
      if (e.target && e.target.tagName === "BUTTON") {
        return;
      }

      const rows = buildVisibleRows();
      if (!rows.length) return;
      const currentEl = e.target.closest(".ml-ftree-row[data-node-id]");
      const curId = currentEl ? currentEl.getAttribute("data-node-id") : focusedId || rows[0].node.id;
      const curIdx = Math.max(0, rows.findIndex((r) => r.node.id === curId));
      const curRow = rows[curIdx];
      if (!curRow) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = rows[Math.min(rows.length - 1, curIdx + 1)];
        focusedId = next.node.id;
        render(focusedId);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev = rows[Math.max(0, curIdx - 1)];
        focusedId = prev.node.id;
        render(focusedId);
      } else if (e.key === "Home") {
        e.preventDefault();
        focusedId = rows[0].node.id;
        render(focusedId);
      } else if (e.key === "End") {
        e.preventDefault();
        focusedId = rows[rows.length - 1].node.id;
        render(focusedId);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (curRow.node.type === "folder") {
          if (!curRow.isExpanded) {
            curRow.node.expanded = true;
            render(curRow.node.id);
          } else if (curRow.node.children && curRow.node.children.length) {
            const nextRow = rows[curIdx + 1];
            if (nextRow && nextRow.depth > curRow.depth) {
              focusedId = nextRow.node.id;
              render(focusedId);
            }
          }
        }
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (curRow.node.type === "folder" && curRow.isExpanded && !filterQuery.trim()) {
          curRow.node.expanded = false;
          render(curRow.node.id);
        } else {
          const ctx = findNodeWithContext(curRow.node.id);
          if (ctx && ctx.parent) {
            focusedId = ctx.parent.id;
            triggerArrivalFlash(ctx.parent.id);
            render(focusedId);
          }
        }
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectNode(curRow.node.id, { focus: true });
      } else if (e.key === "F2") {
        e.preventDefault();
        startRename(curRow.node.id);
      } else if (e.key === "Delete") {
        e.preventDefault();
        removeNode(curRow.node.id);
      }
    }

    function onListFocusOut(e) {
      if (isRendering || destroyed) return;
      if (renamingId && e.target && e.target.matches("[data-ftree-rename-input]")) {
        if (blurCommitTimer) global.clearTimeout(blurCommitTimer);
        blurCommitTimer = global.setTimeout(() => {
          blurCommitTimer = null;
          if (destroyed || !renamingId || isRendering) return;
          const inp = listEl.querySelector("[data-ftree-rename-input]");
          if (inp && document.activeElement !== inp) {
            commitRename(inp.value, { fromBlur: true });
          }
        }, 90);
      }
    }

    function onDocumentPointerDown(e) {
      if (!openMenuNodeId || destroyed) return;
      const menuEl = scrollEl.querySelector(`#${cssEscape(menuId)}`);
      if (menuEl && menuEl.contains(e.target)) return;
      if (e.target && e.target.closest && e.target.closest("[data-ftree-more]")) return;
      closeActionMenu(false);
    }

    function onWindowResize() {
      if (openMenuNodeId) closeActionMenu(false);
    }

    filterInput.addEventListener("input", onFilterInput);
    filterInput.addEventListener("keydown", onFilterKeyDown);
    filterClearBtn.addEventListener("click", onFilterClearClick);
    rootEl.addEventListener("click", onRootClick);
    listEl.addEventListener("pointerdown", onListPointerDown);
    listEl.addEventListener("keydown", onListKeyDown);
    listEl.addEventListener("focusout", onListFocusOut);
    scrollEl.addEventListener("keydown", onScrollKeyDown);
    document.addEventListener("pointerdown", onDocumentPointerDown);
    global.addEventListener("resize", onWindowResize);

    /* ==================== PUBLIC INSTANCE API ==================== */
    function setFilter(q) {
      filterQuery = q == null ? "" : String(q);
      if (filterInput.value !== filterQuery) {
        filterInput.value = filterQuery;
      }
      render();
      if (opts.onFilterChange) opts.onFilterChange(filterQuery);
    }

    function setCitedIds(ids) {
      citedIds = toIdSet(ids);
      render();
    }

    function setDisabledIds(ids) {
      disabledIds = toIdSet(ids);
      render();
    }

    function setOptions(patch) {
      if (!patch || typeof patch !== "object") return;
      if (patch.title !== undefined) opts.title = String(patch.title);
      if (patch.subtitle !== undefined) opts.subtitle = String(patch.subtitle);
      if (patch.brand !== undefined) opts.brand = patch.brand;
      if (patch.ariaLabel !== undefined) opts.ariaLabel = String(patch.ariaLabel || "项目文件树");
      if (patch.filterPlaceholder !== undefined) opts.filterPlaceholder = String(patch.filterPlaceholder);
      if (patch.showHeader !== undefined) opts.showHeader = Boolean(patch.showHeader);
      if (patch.showFilter !== undefined) opts.showFilter = Boolean(patch.showFilter);
      if (patch.showSectionHeader !== undefined) opts.showSectionHeader = Boolean(patch.showSectionHeader);
      if (patch.enableCreate !== undefined) opts.enableCreate = Boolean(patch.enableCreate);
      if (patch.enableRename !== undefined) opts.enableRename = Boolean(patch.enableRename);
      if (patch.enableDelete !== undefined) opts.enableDelete = Boolean(patch.enableDelete);
      if (patch.enableCite !== undefined) opts.enableCite = Boolean(patch.enableCite);
      if (patch.enableDrag !== undefined) opts.enableDrag = Boolean(patch.enableDrag);
      if (patch.controlledCite !== undefined) opts.controlledCite = Boolean(patch.controlledCite);
      if (patch.allowSelectLocked !== undefined) opts.allowSelectLocked = Boolean(patch.allowSelectLocked);
      if (patch.compactTouchActions !== undefined) opts.compactTouchActions = Boolean(patch.compactTouchActions);
      if (patch.indentStep !== undefined) opts.indentStep = clamp(numOr(patch.indentStep, 14), 10, 24);
      if (patch.dwellDelayMs !== undefined) opts.dwellDelayMs = clamp(numOr(patch.dwellDelayMs, 520), 180, 1500);
      if (patch.theme !== undefined) {
        opts.theme = patch.theme === "light" || patch.theme === "dark" ? patch.theme : "auto";
      }
      if (patch.nodes !== undefined) nodes = normalizeNodes(patch.nodes);
      if (patch.selectedId !== undefined) selectedId = patch.selectedId != null ? String(patch.selectedId) : null;
      if (patch.citedIds !== undefined) citedIds = toIdSet(patch.citedIds);
      if (patch.disabledIds !== undefined) disabledIds = toIdSet(patch.disabledIds);
      if (patch.filter !== undefined) {
        filterQuery = String(patch.filter || "");
        filterInput.value = filterQuery;
      }
      if (typeof patch.onSelect === "function") opts.onSelect = patch.onSelect;
      if (typeof patch.onCreate === "function") opts.onCreate = patch.onCreate;
      if (typeof patch.onRename === "function") opts.onRename = patch.onRename;
      if (typeof patch.onMove === "function") opts.onMove = patch.onMove;
      if (typeof patch.onMoved === "function") opts.onMoved = patch.onMoved;
      if (typeof patch.onDelete === "function") opts.onDelete = patch.onDelete;
      if (typeof patch.onCite === "function") opts.onCite = patch.onCite;
      if (typeof patch.onFilterChange === "function") opts.onFilterChange = patch.onFilterChange;

      applyShellOptions();
      render();
    }

    function getSnapshot() {
      const visible = buildVisibleRows();
      return {
        selectedId,
        focusedId,
        filterQuery,
        citedIds: Array.from(citedIds),
        disabledIds: Array.from(disabledIds),
        expandedIds: collectExpandedIds(),
        totalFiles: collectAllFiles().length,
        visibleCount: visible.length,
        renamingId,
        pendingOp: pendingOp ? Object.assign({}, pendingOp) : null,
        hasRecovery: Boolean(recoveryState),
        theme: opts.theme,
        indentStep: opts.indentStep,
        dwellDelayMs: opts.dwellDelayMs,
        compactTouchActions: opts.compactTouchActions
      };
    }

    function reset(nextNodes, nextSelectedId) {
      stopDrag();
      closeActionMenu(false);
      clearNotice();
      if (arrivalTimer) {
        global.clearTimeout(arrivalTimer);
        arrivalTimer = null;
      }
      if (blurCommitTimer) {
        global.clearTimeout(blurCommitTimer);
        blurCommitTimer = null;
      }
      nodes = normalizeNodes(nextNodes || cfg.nodes || []);
      selectedId = nextSelectedId !== undefined ? (nextSelectedId != null ? String(nextSelectedId) : null) : cfg.selectedId != null ? String(cfg.selectedId) : null;
      focusedId = selectedId || (nodes[0] && nodes[0].id) || null;
      citedIds = toIdSet(cfg.citedIds);
      disabledIds = toIdSet(cfg.disabledIds);
      filterQuery = "";
      filterInput.value = "";
      renamingId = null;
      renameDraft = "";
      renameError = "";
      pendingOp = null;
      recoveryState = null;
      arrivalFlashId = null;
      pinnedActionsId = null;
      applyShellOptions();
      render();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stopDrag();
      clearDwellTimer();
      removeGhost();
      if (arrivalTimer) {
        global.clearTimeout(arrivalTimer);
        arrivalTimer = null;
      }
      if (blurCommitTimer) {
        global.clearTimeout(blurCommitTimer);
        blurCommitTimer = null;
      }
      if (noticeTimer) {
        global.clearTimeout(noticeTimer);
        noticeTimer = null;
      }
      filterInput.removeEventListener("input", onFilterInput);
      filterInput.removeEventListener("keydown", onFilterKeyDown);
      filterClearBtn.removeEventListener("click", onFilterClearClick);
      rootEl.removeEventListener("click", onRootClick);
      listEl.removeEventListener("pointerdown", onListPointerDown);
      listEl.removeEventListener("keydown", onListKeyDown);
      listEl.removeEventListener("focusout", onListFocusOut);
      scrollEl.removeEventListener("keydown", onScrollKeyDown);
      document.removeEventListener("pointerdown", onDocumentPointerDown);
      global.removeEventListener("resize", onWindowResize);
      container.innerHTML = "";
    }

    // Initial render
    applyShellOptions();
    render();

    return {
      getTree: () => deepClone(nodes),
      getNodeById,
      getNodePath,
      getAllFiles: () => collectAllFiles(),
      getVisibleIds: () => buildVisibleRows().map((r) => r.node.id),
      selectNode,
      setCitedIds,
      setDisabledIds,
      toggleFolder,
      setFilter,
      startRename,
      commitRename,
      cancelRename,
      createNode,
      removeNode,
      moveNode: executeMove,
      evaluateDrop,
      setOptions,
      getSnapshot,
      setPinnedActions(id) {
        pinnedActionsId = id != null ? String(id) : null;
        render();
      },
      reset,
      destroy
    };
  }

  global.MotionLabFileTreeExplorer = { create, ICONS };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (Component 28)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildDemoDataset() {
    const docs = {
      "surface-hierarchy": {
        id: "surface-hierarchy",
        title: "表面层级与留白规范",
        summary:
          "侧栏采用暖灰纸底与 1px 细线区分主画布；树节点三态分别以左侧 2px 指示条、安静钴蓝圆点和低对比度锁形图标表达。",
        snippet:
          "// Stable ID contract: citing & renaming never drift\nconst ref = { id: 'surface-hierarchy', version: 4 };"
      },
      "motion-timings": {
        id: "motion-timings",
        title: "动效时长与缓动基准",
        summary:
          "目录展开与高亮参考线采用 150ms cubic-bezier(0.22, 1, 0.36, 1)，折叠目录悬停 520ms 后自动展开，所有过渡受 reduced-motion 保护。",
        snippet:
          "--ftree-dur-fast: var(--ml-dur-quick);\n--ftree-ease: var(--ml-ease-smooth-out);"
      },
      "voice-ux-notes": {
        id: "voice-ux-notes",
        title: "语音输入与工作台衔接说明",
        summary:
          "当左侧目录树切换文档或重命名目录时，文档区与上下文引用槽通过不可变节点 ID 自动同步最新路径。",
        snippet:
          "onRename({ id, oldPath, newPath, descendants }) => syncContextPaths(descendants);"
      },
      "bottom-action-sheet": {
        id: "bottom-action-sheet",
        title: "Bottom Action Sheet 源码",
        summary:
          "支持 3 档吸附高度与移动端手势回弹；在窄屏模式下，目录树行内操作自动收拢为 32px+ 更多菜单触发器。",
        snippet:
          "export function resolveDetent(velocityY: number, offset: number) {\n  return velocityY > 0.6 ? 'dismiss' : 'half';\n}"
      },
      "dynamic-status": {
        id: "dynamic-status",
        title: "Dynamic Status 源码",
        summary:
          "单平面后台任务摘要胶囊，配合文件树异步移动/重命名/删除的失败回滚条，提供清晰的异常恢复闭环。",
        snippet:
          "export async function moveNodeSafe(payload: MovePayload) {\n  return { ok: true, id: payload.dragId };\n}"
      },
      "obsidian-tokens": {
        id: "obsidian-tokens",
        title: "Obsidian Dark Tokens",
        summary:
          "深色模式下的背景、表面、参考线与锁定态文字均满足可读对比度要求，无硬编码浅色残留。",
        snippet:
          "{\n  \"surface\": \"#161920\",\n  \"guideActive\": \"rgba(122, 160, 255, 0.54)\"\n}"
      },
      "icons-grid": {
        id: "icons-grid",
        title: "16px 图标网格基准",
        summary:
          "折叠箭头、目录、文件与锁定图标统一落在 14px-15px 整数网格内，纵深参考线对齐父目录箭头中心。",
        snippet:
          "<svg width=\"15\" height=\"15\" viewBox=\"0 0 16 16\" stroke-width=\"1.5\" />"
      },
      "v34-manifest": {
        id: "v34-manifest",
        title: "v3.4 发布锁定清单（只读）",
        summary:
          "位于 release-locked/ 锁定目录内的冻结发布清单，带有 aria-disabled=\"true\" 与锁形图标；拒绝拖入、重命名与删除。",
        snippet:
          "{\n  \"release\": \"kuro-design-system@3.4.0\",\n  \"locked\": true\n}"
      }
    };

    const tree = [
      {
        id: "dir-specs",
        name: "specs",
        type: "folder",
        expanded: true,
        version: 2,
        children: [
          { id: "surface-hierarchy", name: "surface-hierarchy.md", type: "file", kind: "spec", version: 4 },
          { id: "motion-timings", name: "motion-timings.md", type: "file", kind: "spec", version: 2 },
          { id: "voice-ux-notes", name: "voice-ux-notes.md", type: "file", kind: "spec", version: 1 }
        ]
      },
      {
        id: "dir-components",
        name: "components",
        type: "folder",
        expanded: true,
        version: 3,
        children: [
          { id: "bottom-action-sheet", name: "bottom-action-sheet.ts", type: "file", kind: "code", version: 5 },
          { id: "dynamic-status", name: "dynamic-status.ts", type: "file", kind: "code", version: 3 }
        ]
      },
      {
        id: "dir-assets",
        name: "assets",
        type: "folder",
        expanded: false,
        version: 1,
        children: [
          { id: "obsidian-tokens", name: "obsidian-tokens.json", type: "file", kind: "asset", version: 2 },
          { id: "icons-grid", name: "icons-grid.svg", type: "file", kind: "asset", version: 1 }
        ]
      },
      {
        id: "dir-release-locked",
        name: "release-locked",
        type: "folder",
        expanded: true,
        locked: true,
        version: 1,
        children: [
          { id: "v34-manifest", name: "v3.4-manifest.json", type: "file", kind: "asset", locked: true, version: 1 }
        ]
      }
    ];

    return { docs, tree };
  }

  function mapFilterPreset(preset) {
    if (preset === "spec") return ".md";
    if (preset === "ts") return ".ts";
    if (preset === "locked") return "manifest";
    return "";
  }

  function buildDemoWorkbench(container, ctx, modeOpts) {
    const isGallery = Boolean(modeOpts && modeOpts.gallery);
    const isContext = Boolean(modeOpts && modeOpts.context);
    const initialParams = (ctx && ctx.params) || {};

    let indentStep = clamp(numOr(initialParams.indentStep, 14), 10, 20);
    let dwellDelay = clamp(numOr(initialParams.dwellDelay, 520), 240, 900);
    let filterPreset = initialParams.filterPreset || "all";
    let theme = initialParams.theme === "light" || initialParams.theme === "dark" ? initialParams.theme : "auto";
    let compactTouch = false;
    let simulateFailure = false;

    let dataset = buildDemoDataset();
    let activeId = "surface-hierarchy";
    let citedList = ["surface-hierarchy", "motion-timings"];
    let lastEventText = "点击切换文件、悬停查看行操作，或拖拽节点体验 3 区落点与悬停展开。";
    let treeApi = null;

    const frame = document.createElement("div");
    frame.className = `ml-ftree-demo-frame${isGallery ? " is-gallery" : isContext ? " is-context" : ""}`;
    frame.setAttribute("data-ftree-theme", theme);
    frame.innerHTML = `
      <div class="ml-ftree-demo-rail" data-ftree-slot></div>
      <div class="ml-ftree-demo-canvas">
        <header class="ml-ftree-demo-topbar">
          <span class="ml-ftree-demo-crumb" data-demo-crumb>specs/surface-hierarchy.md</span>
          ${
            !isGallery
              ? `<div class="ml-ftree-demo-tools">
                  <button type="button" class="ml-ftree-demo-chip-btn" data-demo-touch aria-pressed="false" title="模拟移动端 / 触摸屏更多操作菜单">触摸菜单</button>
                  <button type="button" class="ml-ftree-demo-chip-btn is-warn" data-demo-fail aria-pressed="false" title="让下一次移动/重命名/删除返回失败以演示回滚与恢复条">模拟失败</button>
                </div>`
              : ""
          }
        </header>
        <div class="ml-ftree-demo-body" data-demo-body></div>
      </div>
    `;

    container.innerHTML = "";
    container.appendChild(frame);

    const slotEl = frame.querySelector("[data-ftree-slot]");
    const crumbEl = frame.querySelector("[data-demo-crumb]");
    const bodyEl = frame.querySelector("[data-demo-body]");
    const touchBtn = frame.querySelector("[data-demo-touch]");
    const failBtn = frame.querySelector("[data-demo-fail]");

    function stateSummaryText() {
      const p = treeApi ? treeApi.getNodePath(activeId) : activeId;
      return `${p || "none"} · cited:${citedList.length} · indent:${indentStep}px · dwell:${dwellDelay}ms`;
    }

    function emit() {
      if (ctx && typeof ctx.emitState === "function") {
        ctx.emitState(stateSummaryText());
      }
    }

    function renderCanvas() {
      const node = treeApi ? treeApi.getNodeById(activeId) : null;
      const path = treeApi ? treeApi.getNodePath(activeId) : "";
      const doc = dataset.docs[activeId] || {
        id: activeId,
        title: node ? node.name : "未选择文件",
        summary: "通过稳定 ID 创建的新文档草稿；移动目录或重命名文件时，宿主引用与面包屑路径都会保持同步。",
        snippet: `// Immutable node id: ${activeId || "none"}\n// Current path: ${path || "-"}`
      };
      const isCited = citedList.includes(activeId);
      const isLocked = Boolean(node && node.locked) || (path && path.startsWith("release-locked/"));

      crumbEl.textContent = path || "未选择文件";

      const citedChipsHtml = citedList
        .map((cid) => {
          const cPath = treeApi ? treeApi.getNodePath(cid) : cid;
          if (!cPath) return "";
          return `
            <span class="ml-ftree-demo-cited-chip" title="稳定 ID: ${esc(cid)}">
              <span class="ml-ftree-demo-cited-chip-dot" aria-hidden="true"></span>
              <span>${esc(cPath)}</span>
              <button type="button" class="ml-ftree-demo-cited-rm" data-demo-uncite="${esc(cid)}" aria-label="移除引用 ${esc(cPath)}">×</button>
            </span>
          `;
        })
        .filter(Boolean)
        .join("");

      if (isGallery) {
        bodyEl.innerHTML = `
          <div class="ml-ftree-demo-badges">
            <span class="ml-ftree-demo-pill">ID: ${esc(activeId || "-")}</span>
            ${isCited ? '<span class="ml-ftree-demo-pill is-accent">已引用</span>' : ""}
            ${isLocked ? '<span class="ml-ftree-demo-pill is-locked">只读锁定</span>' : ""}
          </div>
          <h4 class="ml-ftree-demo-doc-title">${esc(doc.title)}</h4>
          <p class="ml-ftree-demo-doc-copy">${esc(doc.summary)}</p>
          <div class="ml-ftree-demo-log">
            <span class="ml-ftree-demo-log-title">实时交互</span>
            <span class="ml-ftree-demo-log-line">${esc(lastEventText)}</span>
          </div>
        `;
      } else {
        bodyEl.innerHTML = `
          <div class="ml-ftree-demo-badges">
            <span class="ml-ftree-demo-pill">稳定 ID: ${esc(activeId || "-")}</span>
            ${isCited ? '<span class="ml-ftree-demo-pill is-accent">已引用为 AI 上下文</span>' : ""}
            ${isLocked ? '<span class="ml-ftree-demo-pill is-locked">只读锁定节点</span>' : ""}
          </div>
          <h4 class="ml-ftree-demo-doc-title">${esc(doc.title)}</h4>
          <p class="ml-ftree-demo-doc-copy">${esc(doc.summary)}</p>
          <pre class="ml-ftree-demo-code">${esc(doc.snippet)}</pre>
          <div class="ml-ftree-demo-cited-bar">
            <div class="ml-ftree-demo-cited-head">
              <span>${isContext ? "AI 上下文引用槽（按稳定 ID 自动追随路径变更）" : "已引用文件集合（按稳定 ID 同步）"}</span>
              <span>${citedList.length} 项</span>
            </div>
            <div class="ml-ftree-demo-cited-list">
              ${citedChipsHtml || '<span class="ml-ftree-demo-log-line">暂无引用，悬停文件行点击 “+ 引用” 或打开 “⋯” 菜单添加。</span>'}
            </div>
          </div>
          <div class="ml-ftree-demo-log">
            <span class="ml-ftree-demo-log-title">稳定 ID 回调日志</span>
            <span class="ml-ftree-demo-log-line">${esc(lastEventText)}</span>
          </div>
        `;
      }

      bodyEl.querySelectorAll("[data-demo-uncite]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const cid = btn.getAttribute("data-demo-uncite");
          citedList = citedList.filter((x) => x !== cid);
          if (treeApi) treeApi.setCitedIds(citedList);
          lastEventText = `setCitedIds -> 移除 ${cid}（剩余 ${citedList.length} 项）`;
          renderCanvas();
          emit();
        });
      });
    }

    function runSimulatedAsyncCheck(opLabel) {
      const reduced = Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion());
      const delay = reduced ? 30 : 220;
      return new Promise((resolve) => {
        global.setTimeout(() => {
          if (simulateFailure) {
            simulateFailure = false;
            if (failBtn) failBtn.setAttribute("aria-pressed", "false");
            resolve({
              ok: false,
              message: `${opLabel}失败：工作区写入受限，原始目录树结构已完整保留。`
            });
            return;
          }
          resolve({ ok: true });
        }, delay);
      });
    }

    function mountTree() {
      if (treeApi) treeApi.destroy();
      frame.setAttribute("data-ftree-theme", theme);

      treeApi = create(slotEl, {
        brand: isContext ? { mark: "K", name: "Kuro Studio", version: "v3.4" } : null,
        title: isContext ? "Kuro Design System" : "Project Files",
        subtitle: isContext ? "" : "v3.4",
        ariaLabel: "项目文件树浏览器",
        nodes: dataset.tree,
        selectedId: activeId,
        citedIds: citedList,
        filter: mapFilterPreset(filterPreset),
        indentStep,
        dwellDelayMs: dwellDelay,
        theme,
        compactTouchActions: compactTouch,
        showHeader: !isGallery,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        onSelect(info) {
          activeId = info.id;
          lastEventText = `onSelect -> id="${info.id}" path="${info.path}"${info.locked ? " (locked)" : ""}`;
          renderCanvas();
          emit();
        },
        onCreate(info) {
          if (info.node.type === "file") {
            activeId = info.id;
          }
          lastEventText = `onCreate -> id="${info.id}" parentId="${info.parentId || "root"}" path="${info.path}"`;
          renderCanvas();
          emit();
        },
        onRename(info) {
          return runSimulatedAsyncCheck("重命名").then((res) => {
            if (res.ok === false) {
              lastEventText = `onRename 回滚 -> id="${info.id}" 保留 "${info.oldPath}"`;
              renderCanvas();
              return res;
            }
            const descCount = info.descendants ? info.descendants.length : 0;
            lastEventText =
              descCount > 0
                ? `onRename -> 目录 "${info.newName}"（同步 ${descCount} 个子文件路径）`
                : `onRename -> id="${info.id}" "${info.oldName}" -> "${info.newName}"`;
            global.setTimeout(() => {
              renderCanvas();
              emit();
            }, 0);
            return { ok: true };
          });
        },
        onMove(info) {
          return runSimulatedAsyncCheck("移动").then((res) => {
            if (res.ok === false) {
              lastEventText = `onMove 回滚 -> dragId="${info.dragId}" 保持在 "${info.oldPath}"`;
              renderCanvas();
              return res;
            }
            const descCount = info.descendants ? info.descendants.length : 0;
            lastEventText =
              descCount > 0
                ? `onMove -> "${info.newPath}" (${info.position}, 同步 ${descCount} 个子文件)`
                : `onMove -> id="${info.dragId}" 移至 "${info.newPath}" (${info.position})`;
            global.setTimeout(() => {
              renderCanvas();
              emit();
            }, 0);
            return { ok: true };
          });
        },
        onDelete(info) {
          return runSimulatedAsyncCheck("删除").then((res) => {
            if (res.ok === false) {
              lastEventText = `onDelete 回滚 -> id="${info.id}" 保留 "${info.oldPath}"`;
              renderCanvas();
              return res;
            }
            const deletedIds = new Set([info.id].concat((info.descendants || []).map((d) => d.id)));
            citedList = citedList.filter((cid) => !deletedIds.has(cid));
            if (deletedIds.has(activeId)) {
              const all = treeApi ? treeApi.getAllFiles().filter((f) => !deletedIds.has(f.id)) : [];
              activeId = all[0] ? all[0].id : "";
            }
            lastEventText = `onDelete -> id="${info.id}" (${info.descendants.length} 个受影响子文件)`;
            global.setTimeout(() => {
              renderCanvas();
              emit();
            }, 0);
            return { ok: true };
          });
        },
        onCite(info) {
          if (info.cited) {
            if (!citedList.includes(info.id)) citedList = citedList.concat([info.id]);
          } else {
            citedList = citedList.filter((cid) => cid !== info.id);
          }
          lastEventText = `onCite -> id="${info.id}" cited=${info.cited} path="${info.path}"`;
          renderCanvas();
          emit();
        }
      });

      renderCanvas();
      emit();
    }

    if (touchBtn) {
      touchBtn.addEventListener("click", () => {
        compactTouch = !compactTouch;
        touchBtn.setAttribute("aria-pressed", String(compactTouch));
        if (treeApi) treeApi.setOptions({ compactTouchActions: compactTouch });
        lastEventText = compactTouch
          ? "已开启触摸菜单模式：当前行与目录行展示 32px '...' 操作菜单。"
          : "已恢复桌面悬停模式：低频操作默认隐藏，文件名 100% 完整展示。";
        renderCanvas();
      });
    }

    if (failBtn) {
      failBtn.addEventListener("click", () => {
        simulateFailure = !simulateFailure;
        failBtn.setAttribute("aria-pressed", String(simulateFailure));
        lastEventText = simulateFailure
          ? "已开启下一次异步失败注入：拖拽移动、重命名或删除将回滚并展示顶部恢复条。"
          : "已关闭异步失败注入。";
        renderCanvas();
      });
    }

    mountTree();

    return {
      getStateSummary: stateSummaryText,
      setParam(key, val) {
        if (key === "indentStep") {
          indentStep = clamp(numOr(val, 14), 10, 20);
          if (treeApi) treeApi.setOptions({ indentStep });
          emit();
        } else if (key === "dwellDelay") {
          dwellDelay = clamp(numOr(val, 520), 240, 900);
          if (treeApi) treeApi.setOptions({ dwellDelayMs: dwellDelay });
          emit();
        } else if (key === "filterPreset") {
          filterPreset = String(val || "all");
          if (treeApi) treeApi.setFilter(mapFilterPreset(filterPreset));
          emit();
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          frame.setAttribute("data-ftree-theme", theme);
          if (treeApi) treeApi.setOptions({ theme });
          emit();
        }
      },
      reset() {
        indentStep = 14;
        dwellDelay = 520;
        filterPreset = "all";
        theme = "auto";
        compactTouch = false;
        simulateFailure = false;
        if (touchBtn) touchBtn.setAttribute("aria-pressed", "false");
        if (failBtn) failBtn.setAttribute("aria-pressed", "false");
        dataset = buildDemoDataset();
        activeId = "surface-hierarchy";
        citedList = ["surface-hierarchy", "motion-timings"];
        lastEventText = "已重置目录树、引用集合与参数至初始状态。";
        mountTree();
      },
      destroy() {
        if (treeApi) {
          treeApi.destroy();
          treeApi = null;
        }
      }
    };
  }

  reg.register({
    id: "file-tree-explorer",
    title: "File Tree Explorer",
    category: "Navigation",
    version: "2.4.0",
    sourceFile: "assets/js/components/file-tree-explorer.js",
    tagline:
      "Hierarchical workspace file tree with distinct Active, Cited (stable-ID Cobalt dot), and Locked/Disabled node states, on-demand desktop row actions + mobile 32px overflow menu, 14px pixel-aligned depth guides, 3-zone pointer drag with 520ms dwell auto-expand, and async rollback recovery.",
    triggers:
      "Select / Expand · Filter Highlight · Inline Rename (F2) · Delete Protection · 3-Zone Pointer Drag · 520ms Dwell Auto-Expand · Async Failure Rollback · Touch Overflow Menu · WAI-ARIA TreeView Keys",
    tokens:
      "--ml-font-sans; --ml-font-mono; --ml-color-stage-bg; --ml-color-surface; --ml-color-surface-subtle; --ml-color-elevated; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-color-accent-soft; --ml-color-error; --ml-color-error-soft; --ml-color-focus; --ml-color-disabled-text; --ml-r-4; --ml-r-8; --ml-r-12; --ml-r-full; --ml-dur-quick; --ml-dur-base; --ml-ease-smooth-out; --ml-elevation-sm; --ml-elevation-md; --ml-z-popover;",
    motionTokens:
      "--ml-dur-quick; --ml-dur-base; --ml-ease-smooth-out; --ftree-dur-fast; --ftree-dur-base; --ftree-ease;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "indentStep",
        label: "Indent Step",
        type: "range",
        min: 10,
        max: 20,
        step: 2,
        unit: "px",
        value: 14
      },
      {
        key: "dwellDelay",
        label: "Folder Dwell",
        type: "range",
        min: 240,
        max: 900,
        step: 40,
        unit: "ms",
        value: 520
      },
      {
        key: "filterPreset",
        label: "Filter Preset",
        type: "select",
        value: "all",
        options: [
          { value: "all", label: "全部文件" },
          { value: "spec", label: "筛选：.md 规范" },
          { value: "ts", label: "筛选：.ts 组件" },
          { value: "locked", label: "筛选：锁定清单" }
        ]
      },
      {
        key: "theme",
        label: "Surface Theme",
        type: "select",
        value: "auto",
        options: [
          { value: "auto", label: "Follow Host" },
          { value: "light", label: "Light Paper" },
          { value: "dark", label: "Dark Obsidian" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "3-state row hierarchy: Active (soft tint + 2px left Cobalt bar + aria-current='page'), Cited (quiet Cobalt dot + data-cited='true' bound to immutable node id), Locked/Disabled (muted ink + crisp lock SVG + aria-disabled='true')",
        "Pixel-aligned 1px vertical depth guide rails matching --ftree-indent width so every guide centers strictly under its parent folder chevron",
        "Zero-truncation resting rows on desktop (display: none row actions until hover/focus-within) paired with >= 32px touch overflow menu on hover:none / <= 860px / compactTouchActions",
        "3-zone pointer drag detector (0-25% before / 25-75% inside + dwell auto-expand / 75-100% after) with click-safe pointerup and top inline rollback recovery banner"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-bg",
        "--ml-color-stage-bg",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-elevated",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-color-accent-soft",
        "--ml-color-error",
        "--ml-color-error-soft",
        "--ml-color-focus",
        "--ml-color-disabled-text",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-dur-base",
        "--ml-ease-smooth-out",
        "--ml-elevation-sm",
        "--ml-elevation-md",
        "--ml-z-popover"
      ],
      localTokens: [
        "Tree layout & guide variables: --ftree-indent (14px), --ftree-row-h (30px / 36px touch), --ftree-guide-line, --ftree-guide-ancestor, --ftree-guide-active",
        "Interactive surface & status variables: --ftree-bg, --ftree-surface, --ftree-hover-bg, --ftree-active-bg, --ftree-accent, --ftree-error, --ftree-disabled-ink"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + Pointer Events + CSS transitions + WAI-ARIA TreeView semantics)"
      ]
    },
    designNotes: {
      problem:
        "Workspace file trees routinely crowd narrow sidebars with always-visible action buttons that truncate filenames, lose context references when files or parent folders are renamed or moved by path strings, fail to distinguish active vs cited vs locked items, and break click selection during pointer drag initialization.",
      states: [
        "Active File — Restrained accent surface fill, crisp 2px left Cobalt indicator bar, medium-semibold ink, aria-selected='true', and aria-current='page'.",
        "Cited File — Quiet Cobalt dot with data-cited='true' tracked exclusively by immutable node id via setCitedIds(ids), never competing visually with the active row.",
        "Locked / Disabled Node — Low-contrast ink, crisp lock SVG badge, and aria-disabled='true' supporting node.locked and disabledIds[]; refuses drag-in, rename, create-inside, and delete with readable inline notices.",
        "3-Zone Drag & Dwell — Upper 0-25% and lower 75-100% show 2px Cobalt insertion beams aligned to target depth; middle 25-75% highlights target folder and auto-expands collapsed folders after dwellDelayMs (520ms); self, descendant, locked, and duplicate targets show crimson rejection.",
        "Async Failure Rollback — When async onMove, onRename, or onDelete returns ok false, the exact prior tree snapshot is preserved intact and an inline top recovery bar offers Retry and Close.",
        "Touch / Mobile Overflow — Under hover:none, viewports <= 860px, or compactTouchActions, selected and folder rows reveal a >= 32px overflow trigger opening a keyboard-accessible action menu."
      ],
      motionPrinciple:
        "150ms cubic-bezier(0.22, 1, 0.36, 1) chevron rotation, guide-rail brightening, and active-bar scale paired with a calm 520ms post-move arrival highlight; pointer drag updates drop classes in-place without DOM teardown and honors prefers-reduced-motion and .ml-reduced-motion.",
      useWhen: [
        "AI creation workspaces, code editors, documentation hubs, and multi-document studios requiring hierarchical navigation, stable-ID context citation, and resilient drag-and-drop organization."
      ],
      avoidWhen: [
        "Flat single-level navigation menus with fewer than 6 static links (use Morphing Sidebar or standard tab navigation instead)."
      ],
      decisions: [
        "Kept desktop row actions at display: none until hover or focus-within so common filenames remain 100% untruncated at rest inside 250px-280px sidebars.",
        "Matched chevron box width to --ftree-indent so 1px depth guide rails always sit dead-center beneath their parent folder chevrons regardless of configured indentStep.",
        "Deferred all DOM mutations on pointerdown until the 6px drag threshold is crossed, ensuring normal clicks never lose click events during pointerup.",
        "Computed dry-run post-operation trees before invoking onRename, onMove, and onDelete so hosts receive immutable node IDs plus complete descendants path mappings before committing or rolling back."
      ],
      accessibility: [
        "Full WAI-ARIA TreeView roving tabindex supporting ArrowDown, ArrowUp, ArrowRight, ArrowLeft, Home, End, Enter, Space, F2 inline rename, Delete with lock protection, and Escape layered dismissal (drag -> rename -> menu -> filter -> alert), plus polite aria-live announcements and unique per-instance DOM IDs."
      ]
    },
    integrationGuide: {
      summary:
        "Create isolated, zero-dependency file trees with window.MotionLabFileTreeExplorer.create(container, config). Bind stable immutable node IDs to your editor and AI context picker via onSelect, onCreate, onRename, onMove, onDelete, and onCite.",
      configSchema: [
        "nodes (array of folder/file objects with immutable id, name, type, optional kind, version, expanded, locked, disabled, children)",
        "selectedId (string?) / citedIds (string[] | Set) / disabledIds (string[] | Set) / filter (string?)",
        "indentStep (number, default 14) / dwellDelayMs (number, default 520) / compactTouchActions (boolean, default false) / theme ('auto' | 'light' | 'dark')",
        "brand (optional mark, name, version object) / title (string) / showHeader / showFilter / enableCreate / enableRename / enableDelete / enableCite / enableDrag"
      ],
      events: [
        "onSelect(payload) — receives immutable id, node clone, full path, locked, and disabled flags",
        "onCreate(payload) — receives id, parentId, node clone, and full path",
        "onRename(payload) — receives id, oldName, newName, oldPath, newPath, and descendants array; return or resolve ok false with message to roll back and display top recovery bar",
        "onMove(payload) — receives dragId, targetId, position, oldPath, newPath, and descendants array; supports async rollback",
        "onDelete(payload) — receives id, node, oldPath, and descendants array; supports async rollback",
        "onCite(payload) — receives id, node, path, and toggled cited boolean"
      ],
      lifecycle: [
        "Instance methods: getTree() / getNodeById(id) / getNodePath(id) / getAllFiles() / selectNode(id) / setCitedIds(ids) / setDisabledIds(ids) / toggleFolder(id) / setFilter(q) / startRename(id) / createNode(opts) / removeNode(id) / moveNode(dragId, targetId, pos) / setOptions(patch) / getSnapshot() / destroy()",
        "Multi-instance safe: every DOM ID is instance-prefixed and destroy() clears all timers, drag ghosts, and window/document listeners."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.title = 'Kuro Design System';\ncfg.nodes = projectTree;\ncfg.selectedId = 'surface-hierarchy';\ncfg.citedIds = ['surface-hierarchy'];\ncfg.disabledIds = ['v34-manifest'];\ncfg.indentStep = 14;\ncfg.dwellDelayMs = 520;\ncfg.onSelect = (e) => openDocumentById(e.id, e.path);\ncfg.onCite = (e) => toggleAiContextRef(e.id, e.cited);\ncfg.onMove = async (e) => persistTreeMove(e.dragId, e.targetId, e.position, e.descendants);\nconst tree = window.MotionLabFileTreeExplorer.create(document.getElementById('tree-rail'), cfg);"
    },
    getExportCode(p) {
      const indent = clamp(numOr(p && p.indentStep, 14), 10, 20);
      const dwell = clamp(numOr(p && p.dwellDelay, 520), 240, 900);
      const themeMode = p && (p.theme === "light" || p.theme === "dark") ? p.theme : "auto";
      const isDark = themeMode === "dark";
      const bg = isDark ? "#12151b" : "#faf9f6";
      const surface = isDark ? "#161920" : "#ffffff";
      const border = isDark ? "rgba(255,255,255,.11)" : "rgba(20,22,26,.12)";
      const ink = isDark ? "#f3f4f6" : "#14161a";
      const ink2 = isDark ? "#b0b6c3" : "#4b505b";
      const ink3 = isDark ? "#8f96a6" : "#5f6572";
      const accent = isDark ? "#5e8bff" : "#2257f2";
      const accentSoft = isDark ? "rgba(94,139,255,.16)" : "rgba(34,87,242,.10)";
      const hoverBg = isDark ? "rgba(255,255,255,.06)" : "rgba(20,22,26,.05)";
      const guide = isDark ? "rgba(255,255,255,.09)" : "rgba(20,22,26,.09)";
      const guideAct = isDark ? "rgba(122,160,255,.54)" : "rgba(34,87,242,.48)";
      const initFilter = mapFilterPreset(p && p.filterPreset);
      const autoDarkCss =
        themeMode === "auto"
          ? `\n@media (prefers-color-scheme: dark) {\n  .ft-app { --ft-bg: #12151b; --ft-surface: #161920; --ft-border: rgba(255,255,255,.11); --ft-ink: #f3f4f6; --ft-ink-2: #b0b6c3; --ft-ink-3: #8f96a6; --ft-accent: #5e8bff; --ft-accent-soft: rgba(94,139,255,.16); --ft-hover: rgba(255,255,255,.06); --ft-guide: rgba(255,255,255,.09); --ft-guide-act: rgba(122,160,255,.54); }\n}`
          : "";

      const html = `<div class="ft-app" data-theme="${themeMode}">
  <aside class="ft-rail" id="ftRail">
    <div class="ft-head">
      <span class="ft-title">Project Files</span>
      <button type="button" class="ft-head-btn" id="ftNewFile">+ 文件</button>
    </div>
    <div class="ft-filter">
      <input type="text" id="ftFilter" class="ft-filter-inp" placeholder="筛选文件…" value="${esc(initFilter)}" aria-label="筛选项目文件" />
    </div>
    <div class="ft-recovery" id="ftRecovery" role="alert" hidden></div>
    <div class="ft-scroll">
      <div class="ft-list" id="ftList" role="tree" aria-label="项目目录树"></div>
    </div>
  </aside>
  <main class="ft-main">
    <div class="ft-crumb" id="ftCrumb">specs/surface-hierarchy.md</div>
    <p class="ft-note" id="ftLog">支持点击切换、F2 重命名、Delete 删除校验、3 区拖拽与 ${dwell}ms 折叠目录自动展开。</p>
  </main>
</div>`;

      const css = `.ft-app { --ft-bg: ${bg}; --ft-surface: ${surface}; --ft-border: ${border}; --ft-ink: ${ink}; --ft-ink-2: ${ink2}; --ft-ink-3: ${ink3}; --ft-accent: ${accent}; --ft-accent-soft: ${accentSoft}; --ft-hover: ${hoverBg}; --ft-guide: ${guide}; --ft-guide-act: ${guideAct}; width: 100%; max-width: 720px; height: 420px; border: 1px solid var(--ft-border); border-radius: 14px; background: var(--ft-surface); color: var(--ft-ink); display: flex; overflow: hidden; font-family: system-ui, sans-serif; }
.ft-rail { width: 268px; flex: 0 0 268px; background: var(--ft-bg); border-right: 1px solid var(--ft-border); display: flex; flex-direction: column; user-select: none; }
.ft-head { height: 44px; padding: 0 10px 0 14px; border-bottom: 1px solid var(--ft-border); display: flex; align-items: center; justify-content: space-between; }
.ft-title { font-size: 13px; font-weight: 600; }
.ft-head-btn { height: 24px; padding: 0 7px; border: 0; border-radius: 5px; background: transparent; color: var(--ft-ink-3); font: inherit; font-size: 11.5px; cursor: pointer; }
.ft-head-btn:hover { background: var(--ft-hover); color: var(--ft-ink); }
.ft-filter { padding: 8px 10px 6px; }
.ft-filter-inp { width: 100%; height: 29px; padding: 0 9px; border-radius: 7px; border: 1px solid var(--ft-border); background: var(--ft-surface); color: var(--ft-ink); font: inherit; font-size: 12.5px; }
.ft-recovery { margin: 0 10px 6px; padding: 8px 10px; border-radius: 7px; border: 1px solid rgba(200,30,30,.28); background: rgba(200,30,30,.10); color: #c81e1e; font-size: 12px; display: flex; flex-direction: column; gap: 6px; }
.ft-scroll { flex: 1; overflow-y: auto; padding: 2px 8px 12px; }
.ft-row { position: relative; height: 30px; padding: 0 6px 0 8px; border-radius: 5px; display: flex; align-items: center; font-size: 12.8px; color: var(--ft-ink-2); cursor: pointer; transition: background 120ms ease; }
.ft-row:hover { background: var(--ft-hover); color: var(--ft-ink); }
.ft-row.is-active { background: var(--ft-accent-soft); color: var(--ft-ink); font-weight: 580; }
.ft-bar { position: absolute; left: 0; top: 5px; bottom: 5px; width: 2px; border-radius: 2px; background: var(--ft-accent); opacity: 0; }
.ft-row.is-active .ft-bar { opacity: 1; }
.ft-row.is-locked { color: var(--ft-ink-3); opacity: .72; }
.ft-guides { display: inline-flex; align-self: stretch; flex-shrink: 0; }
.ft-guide { width: ${indent}px; position: relative; }
.ft-guide::before { content: ""; position: absolute; left: calc(${indent}px / 2 - .5px); top: 0; bottom: 0; width: 1px; background: var(--ft-guide); }
.ft-guide.is-act::before { background: var(--ft-guide-act); }
.ft-chev { width: ${indent}px; height: 14px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; color: var(--ft-ink-3); transition: transform 150ms cubic-bezier(.22,1,.36,1); }
.ft-row[aria-expanded="true"] .ft-chev { transform: rotate(90deg); }
.ft-chev.is-leaf { visibility: hidden; }
.ft-ico { width: 15px; height: 15px; margin: 0 6px 0 2px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; color: var(--ft-ink-3); }
.ft-name { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ft-dot { width: 6px; height: 6px; border-radius: 99px; background: var(--ft-accent); margin-left: 6px; flex-shrink: 0; }
.ft-acts { display: none; gap: 2px; margin-left: 4px; flex-shrink: 0; }
.ft-row:hover .ft-acts, .ft-row:focus-within .ft-acts { display: inline-flex; }
.ft-act { height: 22px; padding: 0 5px; border: 0; border-radius: 4px; background: transparent; color: var(--ft-ink-3); font: inherit; font-size: 11px; cursor: pointer; }
.ft-act:hover { background: var(--ft-hover); color: var(--ft-ink); }
.ft-act.is-cited { color: var(--ft-accent); }
.ft-row.is-drop-before::before, .ft-row.is-drop-after::after { content: ""; position: absolute; left: 10px; right: 6px; height: 2px; background: var(--ft-accent); border-radius: 2px; }
.ft-row.is-drop-before::before { top: -1px; }
.ft-row.is-drop-after::after { bottom: -1px; }
.ft-row.is-drop-inside { background: var(--ft-accent-soft); box-shadow: inset 0 0 0 1.5px var(--ft-accent); }
.ft-row.is-drop-forbid { background: rgba(200,30,30,.10); box-shadow: inset 0 0 0 1.5px #c81e1e; }
.ft-main { flex: 1; padding: 18px 20px; min-width: 0; }
.ft-crumb { font-family: ui-monospace, monospace; font-size: 12.5px; font-weight: 600; margin-bottom: 10px; }
.ft-note { margin: 0; font-size: 13px; color: var(--ft-ink-2); line-height: 1.6; }
@media (hover: none), (max-width: 860px) { .ft-row { height: 36px; } .ft-acts { display: none !important; } }${autoDarkCss}`;

      const js = `const nodes = [
  { id: "d1", name: "specs", type: "folder", expanded: true, children: [
    { id: "f1", name: "surface-hierarchy.md", type: "file" },
    { id: "f2", name: "motion-timings.md", type: "file" }
  ]},
  { id: "d2", name: "components", type: "folder", expanded: false, children: [
    { id: "f3", name: "dynamic-status.ts", type: "file" }
  ]},
  { id: "d3", name: "release-locked", type: "folder", expanded: true, locked: true, children: [
    { id: "f4", name: "v3.4-manifest.json", type: "file", locked: true }
  ]}
];
const listEl = document.getElementById("ftList");
const filterEl = document.getElementById("ftFilter");
const crumbEl = document.getElementById("ftCrumb");
const logEl = document.getElementById("ftLog");
let selectedId = "f1", focusedId = "f1", filterQ = "${esc(initFilter)}", cited = new Set(["f1"]), drag = null, dwellT = null, suppressUntil = 0;

function findCtx(id, arr, parent, anc) {
  arr = arr || nodes; anc = anc || [];
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].id === id) return { node: arr[i], parent, siblings: arr, idx: i, anc };
    if (arr[i].children) { const h = findCtx(id, arr[i].children, arr[i], anc.concat([arr[i]])); if (h) return h; }
  }
  return null;
}
function pathOf(id) { const c = findCtx(id); return c ? c.anc.map((a) => a.name).concat([c.node.name]).join("/") : ""; }
function isLocked(id) { const c = findCtx(id); return Boolean(c && (c.node.locked || c.anc.some((a) => a.locked))); }
function isDesc(ancId, id) { const c = findCtx(id); return ancId === id || Boolean(c && c.anc.some((a) => a.id === ancId)); }

function rowsList() {
  const q = filterQ.trim().toLowerCase(), out = [];
  function hit(n, p) { const fp = p ? p + "/" + n.name : n.name; return !q || fp.toLowerCase().includes(q) || (n.children || []).some((ch) => hit(ch, fp)); }
  function walk(arr, d, anc, p, lk) {
    arr.forEach((n) => {
      if (q && !hit(n, p)) return;
      const fp = p ? p + "/" + n.name : n.name, locked = lk || Boolean(n.locked);
      const exp = n.type === "folder" && (q ? true : Boolean(n.expanded));
      out.push({ n, d, anc, fp, locked, exp });
      if (exp && n.children) walk(n.children, d + 1, anc.concat([n.id]), fp, locked);
    });
  }
  walk(nodes, 1, [], "", false);
  return out;
}

function render(focusId) {
  const rows = rowsList();
  const fc = findCtx(focusedId || selectedId);
  const actFolder = fc ? (fc.node.type === "folder" && fc.node.expanded ? fc.node.id : (fc.parent && fc.parent.id)) : null;
  listEl.innerHTML = rows.map((r) => {
    const isF = r.n.type === "folder", sel = r.n.id === selectedId, isC = cited.has(r.n.id);
    const guides = r.anc.map((id) => '<span class="ft-guide' + (id === actFolder ? " is-act" : "") + '"></span>').join("");
    const ico = r.locked ? "🔒" : (isF ? "▸" : "·");
    return '<div class="ft-row' + (sel ? " is-active" : "") + (r.locked ? " is-locked" : "") + '" role="treeitem" data-id="' + r.n.id + '" aria-selected="' + sel + '"' + (sel ? ' aria-current="page"' : "") + (isF ? ' aria-expanded="' + r.exp + '"' : "") + (r.locked ? ' aria-disabled="true"' : "") + (isC ? ' data-cited="true"' : "") + ' tabindex="' + (r.n.id === focusedId ? "0" : "-1") + '">' +
      '<span class="ft-bar"></span><span class="ft-guides">' + guides + '</span>' +
      '<span class="ft-chev' + (isF ? "" : " is-leaf") + '">›</span><span class="ft-ico">' + ico + '</span>' +
      '<span class="ft-name">' + r.n.name + '</span>' + (isC ? '<span class="ft-dot" title="已引用"></span>' : "") +
      '<span class="ft-acts">' + (!isF ? '<button type="button" class="ft-act' + (isC ? " is-cited" : "") + '" data-cite="' + r.n.id + '">' + (isC ? "已引用" : "+ 引用") + '</button>' : "") + '</span></div>';
  }).join("");
  if (focusId) { const el = listEl.querySelector('[data-id="' + focusId + '"]'); if (el) el.focus(); }
}

listEl.addEventListener("click", (e) => {
  const citeBtn = e.target.closest("[data-cite]");
  if (citeBtn) {
    e.stopPropagation();
    const id = citeBtn.dataset.cite;
    if (cited.has(id)) cited.delete(id); else cited.add(id);
    logEl.textContent = "已更新引用 ID: " + Array.from(cited).join(", ");
    render();
    return;
  }
  const row = e.target.closest("[data-id]");
  if (!row || Date.now() < suppressUntil) return;
  const c = findCtx(row.dataset.id);
  if (!c) return;
  focusedId = c.node.id;
  if (c.node.type === "folder") c.node.expanded = !c.node.expanded;
  else { selectedId = c.node.id; crumbEl.textContent = pathOf(c.node.id); logEl.textContent = "已打开 " + pathOf(c.node.id) + (isLocked(c.node.id) ? "（只读锁定）" : ""); }
  render(c.node.id);
});

listEl.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || e.target.closest("button")) return;
  const row = e.target.closest("[data-id]");
  if (!row) return;
  drag = { id: row.dataset.id, sx: e.clientX, sy: e.clientY, started: false, tid: null, pos: null, forbid: false };
  const onMove = (ev) => {
    if (!drag) return;
    if (!drag.started) { if (Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return; drag.started = true; }
    const hit = document.elementFromPoint(ev.clientX, ev.clientY);
    const tr = hit && hit.closest("[data-id]");
    listEl.querySelectorAll("[data-id]").forEach((el) => el.classList.remove("is-drop-before", "is-drop-after", "is-drop-inside", "is-drop-forbid"));
    if (!tr) { drag.tid = null; clearTimeout(dwellT); return; }
    const tid = tr.dataset.id, tc = findCtx(tid), r = tr.getBoundingClientRect();
    const ratio = (ev.clientY - r.top) / Math.max(1, r.height);
    const pos = tc.node.type === "folder" ? (ratio < .25 ? "before" : ratio > .75 ? "after" : "inside") : (ratio < .5 ? "before" : "after");
    const forbid = isLocked(drag.id) || isDesc(drag.id, tid) || (pos === "inside" && isLocked(tid)) || tc.anc.some((a) => a.locked);
    drag.tid = tid; drag.pos = pos; drag.forbid = forbid;
    tr.classList.add(forbid ? "is-drop-forbid" : "is-drop-" + pos);
    clearTimeout(dwellT);
    if (!forbid && pos === "inside" && tc.node.type === "folder" && !tc.node.expanded) {
      dwellT = setTimeout(() => { tc.node.expanded = true; render(); }, ${dwell});
    }
  };
  const onUp = () => {
    const snap = drag; drag = null; clearTimeout(dwellT);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (!snap || !snap.started) return;
    suppressUntil = Date.now() + 260;
    if (!snap.forbid && snap.tid && snap.pos) {
      const s = findCtx(snap.id), mv = s.siblings.splice(s.idx, 1)[0], d = findCtx(snap.tid);
      if (snap.pos === "inside") { d.node.expanded = true; d.node.children.push(mv); }
      else d.siblings.splice(snap.pos === "before" ? d.idx : d.idx + 1, 0, mv);
      logEl.textContent = "已移动至 " + pathOf(mv.id);
    } else if (snap.forbid) { logEl.textContent = "已拒绝非法落点（锁定目录或自身子孙目录）。"; }
    render();
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
});

filterEl.addEventListener("input", () => { filterQ = filterEl.value; render(); });
document.getElementById("ftNewFile").addEventListener("click", () => {
  const id = "f-" + Date.now().toString(36);
  nodes[0].children.push({ id, name: "draft-" + nodes[0].children.length + ".md", type: "file" });
  nodes[0].expanded = true; selectedId = id; focusedId = id; crumbEl.textContent = pathOf(id); render(id);
});
render();`;

      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildDemoWorkbench(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildDemoWorkbench(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildDemoWorkbench(container, ctx, { context: true });
    }
  });
})(window);
