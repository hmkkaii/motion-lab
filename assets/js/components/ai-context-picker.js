/*
 * Motion Lab — AI Context Picker (Formal Production Component 30)
 * AI context scope governance, content inspection, and invalid-reference recovery controller.
 *
 * Distinct product positioning:
 *   - Dedicated to dynamic project context references (files, specs, notes, selections)
 *     rather than generic command search or local binary file uploads.
 *   - Stable immutable sourceId + version tracking, honest scope options
 *     ("仅本次发送" / "当前会话持续引用"), smart multi-chip collapse ("另 N 项"),
 *     IME-safe incremental search add popover, content inspector with relink,
 *     and async/sync host pre-submit verification (resolveForSubmit).
 *
 * Host Factory: window.MotionLabAIContextPicker = { VERSION, create }
 * Registry ID:  ai-context-picker
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;

  const VALID_KINDS = { file: true, selection: true, spec: true, note: true };
  const VALID_SCOPES = { once: true, session: true };
  const VALID_PERMISSIONS = { readable: true, restricted: true, missing: true };

  const KIND_LABELS = {
    file: "项目文件",
    selection: "文档选区",
    spec: "项目规范",
    note: "协作笔记"
  };

  const SCOPE_COPY = {
    once: {
      label: "仅本次发送",
      shortTag: "本次",
      desc: "仅附带在当前这一条提问中"
    },
    session: {
      label: "当前会话持续引用",
      shortTag: "持续引用",
      desc: "在当前会话内后续提问持续携带，可随时移除"
    }
  };

  const STATUS_COPY = {
    synced: "已同步",
    stale: "文件有更新",
    missing: "引用失效",
    restricted: "无读取权限"
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function approxLines(text) {
    const clean = String(text || "").trim();
    if (!clean) return 1;
    return clean.split(/\r?\n/).length;
  }

  function basename(pathStr) {
    const s = String(pathStr || "").trim();
    if (!s) return "未命名来源";
    const parts = s.split("/");
    return parts[parts.length - 1] || s;
  }

  function bumpVersion(ver) {
    const m = /^v(\d+)$/i.exec(String(ver || "").trim());
    if (m) return `v${Number(m[1]) + 1}`;
    return ver ? `${ver}.1` : "v2";
  }

  function iconSvg(kind) {
    if (kind === "spec") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 2.4h6.4l3.2 3.2v8H3.2V2.4z"/><path d="M9.4 2.4v3.4h3.4"/><path d="M5.6 8.5h4.8M5.6 11h3.2"/></svg>';
    }
    if (kind === "selection") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.2h10M3 8h6.5M3 11.8h8"/><rect x="9.8" y="6.2" width="3.6" height="3.6" rx="0.8"/></svg>';
    }
    if (kind === "note") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.6" y="2.6" width="10.8" height="10.8" rx="2"/><path d="M5.4 6.2h5.2M5.4 9.2h3.6"/></svg>';
    }
    if (kind === "file") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.6 2.4h5.6l3.2 3.2v8H3.6V2.4z"/><path d="M9 2.4v3.4h3.4"/></svg>';
    }
    if (kind === "plus") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>';
    }
    if (kind === "search") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7.1" cy="7.1" r="4.4"/><path d="M10.4 10.4L13.4 13.4"/></svg>';
    }
    if (kind === "close") {
      return '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>';
    }
    if (kind === "alert") {
      return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 5v3.4M8 10.9h.01"/></svg>';
    }
    if (kind === "clip") {
      return '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.4 6.6L6.6 11.4a2.2 2.2 0 0 1-3.1-3.1l5.4-5.4a3.3 3.3 0 0 1 4.7 4.7L8.1 13.1"/></svg>';
    }
    if (kind === "lock") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.4" y="7.2" width="9.2" height="6.2" rx="1.5"/><path d="M5.5 7.2V5.3a2.5 2.5 0 0 1 5 0v1.9"/></svg>';
    }
    if (kind === "refresh") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.4-3.5"/><path d="M13 3.2v2.9h-2.9"/></svg>';
    }
    return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="4.5"/></svg>';
  }

  function normalizeRef(raw, fallbackIdx) {
    const src = raw && typeof raw === "object" ? raw : {};
    const sourceId = String(
      src.sourceId != null && String(src.sourceId).trim() !== ""
        ? src.sourceId
        : src.id != null && String(src.id).trim() !== ""
          ? src.id
          : `src-${fallbackIdx + 1}`
    );
    const kind = VALID_KINDS[src.kind] ? src.kind : "file";
    const path = String(src.path || src.label || sourceId);
    const label = String(src.label || basename(path));
    const version = String(src.version || "v1");
    const scope = VALID_SCOPES[src.scope] ? src.scope : "once";
    const excerpt = String(src.excerpt || "");
    const lineCount = Math.max(1, Math.round(numOr(src.lineCount, approxLines(excerpt))));
    const charCount = Math.max(0, Math.round(numOr(src.charCount, excerpt.length)));

    let permission = VALID_PERMISSIONS[src.permission] ? src.permission : "readable";
    let status = src.status === "stale" || src.status === "missing" || src.status === "restricted" || src.status === "synced"
      ? src.status
      : "synced";

    if (permission === "missing" || status === "missing") {
      permission = "missing";
      status = "missing";
    } else if (permission === "restricted" || status === "restricted") {
      permission = "restricted";
      status = "restricted";
    }

    const defaultGroup = kind === "selection" ? "current" : kind === "spec" ? "specs" : "files";
    const defaultGroupLabel =
      kind === "selection" ? "当前文件与选区" : kind === "spec" ? "项目规范" : "项目文件与笔记";

    return {
      sourceId,
      version,
      path,
      label,
      kind,
      scope,
      excerpt,
      lineCount,
      charCount,
      status,
      permission,
      group: String(src.group || defaultGroup),
      groupLabel: String(src.groupLabel || defaultGroupLabel),
      latestVersion: src.latestVersion ? String(src.latestVersion) : null,
      reason: String(src.reason || ""),
      _pendingUpdate: src._pendingUpdate ? Object.assign({}, src._pendingUpdate) : null
    };
  }

  function toPublicRef(ref) {
    return {
      sourceId: ref.sourceId,
      version: ref.version,
      path: ref.path,
      label: ref.label,
      kind: ref.kind,
      scope: ref.scope,
      excerpt: ref.excerpt,
      lineCount: ref.lineCount,
      charCount: ref.charCount,
      status: ref.status,
      permission: ref.permission,
      latestVersion: ref.latestVersion || null,
      reason: ref.reason || ""
    };
  }

  function formatApproxSize(lineCount, charCount) {
    return `约 ${lineCount} 行 · 约 ${charCount} 字`;
  }

  /* ==========================================================================
   * DECOUPLED PRODUCTION FACTORY: window.MotionLabAIContextPicker.create()
   * ========================================================================== */
  function createAIContextPicker(container, userConfig) {
    if (!container || container.nodeType !== 1) {
      throw new Error("MotionLabAIContextPicker.create requires a valid container element.");
    }

    const uid = `ctxp-${++instanceSeq}`;
    const cfg = Object.assign({}, userConfig || {});

    const state = {
      variant: cfg.variant === "composer-inline" ? "composer-inline" : "standalone",
      theme: cfg.theme === "light" || cfg.theme === "dark" ? cfg.theme : "auto",
      maxVisibleChips: clamp(Math.round(numOr(cfg.maxVisibleChips, 3)), 1, 12),
      showAddButton: cfg.showAddButton !== undefined ? Boolean(cfg.showAddButton) : null,
      showExternalAttachmentsHint: Boolean(cfg.showExternalAttachmentsHint),
      refs: Array.isArray(cfg.initialRefs)
        ? cfg.initialRefs.map((r, i) => normalizeRef(r, i))
        : [],
      availableSources: Array.isArray(cfg.availableSources)
        ? cfg.availableSources.map((s, i) => normalizeRef(s, i))
        : [],
      localAttachments: Array.isArray(cfg.localAttachments)
        ? cfg.localAttachments.map((a) => ({
            id: String((a && a.id) || (a && a.name) || ""),
            name: String((a && a.name) || "本地附件")
          }))
        : [],
      openPopover: null, // null | "add" | "inspect" | "overflow"
      inspectedSourceId: null,
      relinkOpen: false,
      relinkQuery: "",
      addQuery: "",
      addHighlight: 0,
      preflightState: null // { issues, submitContext }
    };

    const callbacks = {
      resolveSource: typeof cfg.resolveSource === "function" ? cfg.resolveSource : null,
      onChange: typeof cfg.onChange === "function" ? cfg.onChange : null,
      onRefsChange: typeof cfg.onRefsChange === "function" ? cfg.onRefsChange : null,
      onInspect: typeof cfg.onInspect === "function" ? cfg.onInspect : null,
      onOpenSource: typeof cfg.onOpenSource === "function" ? cfg.onOpenSource : null,
      onRelink: typeof cfg.onRelink === "function" ? cfg.onRelink : null,
      onPreflightResolve: typeof cfg.onPreflightResolve === "function" ? cfg.onPreflightResolve : null,
      onPreflightCancel: typeof cfg.onPreflightCancel === "function" ? cfg.onPreflightCancel : null
    };

    let destroyed = false;
    let lastAnchorEl = null;
    let lastAnchorMeta = null;
    let mountedPopoverKind = null;
    let mountedInspectedId = null;
    let mountedRelinkOpen = false;
    let isComposing = false;
    let lastCompositionEndAt = 0;

    container.innerHTML = `
      <div class="ctxp-root" id="${uid}" data-ctxp-root data-ctxp-variant="${state.variant}">
        <div data-ctxp-pop-layer></div>
        <div class="ctxp-bar" data-ctxp-bar role="region" aria-label="AI 上下文引用管理"></div>
        <div data-ctxp-preflight-layer></div>
        <div class="ctxp-sr-only" data-ctxp-sr aria-live="polite" aria-atomic="true"></div>
      </div>
    `;

    const rootEl = container.querySelector("[data-ctxp-root]");
    const popLayerEl = rootEl.querySelector("[data-ctxp-pop-layer]");
    const barEl = rootEl.querySelector("[data-ctxp-bar]");
    const preflightLayerEl = rootEl.querySelector("[data-ctxp-preflight-layer]");
    const srEl = rootEl.querySelector("[data-ctxp-sr]");

    function announce(msg) {
      if (!srEl || destroyed) return;
      srEl.textContent = "";
      srEl.textContent = String(msg || "");
    }

    function applyRootAttrs() {
      rootEl.setAttribute("data-ctxp-variant", state.variant);
      if (state.theme === "light" || state.theme === "dark") {
        rootEl.setAttribute("data-ctxp-theme", state.theme);
      } else {
        rootEl.removeAttribute("data-ctxp-theme");
      }
    }

    function shouldShowAddButton() {
      if (state.showAddButton !== null) return state.showAddButton;
      return state.variant === "standalone";
    }

    function getPublicRefs() {
      return state.refs.map(toPublicRef);
    }

    function getIssuesList() {
      return state.refs
        .filter((r) => r.status !== "synced" || r.permission !== "readable")
        .map((r) => ({
          sourceId: r.sourceId,
          label: r.label,
          path: r.path,
          status: r.status,
          permission: r.permission,
          version: r.version,
          latestVersion: r.latestVersion || null,
          reason: r.reason || STATUS_COPY[r.status] || "需要处理"
        }));
    }

    function buildSnapshot() {
      let syncedCount = 0;
      let staleCount = 0;
      let missingCount = 0;
      let restrictedCount = 0;
      let totalLineCount = 0;
      let totalCharCount = 0;

      state.refs.forEach((r) => {
        if (r.status === "missing") {
          missingCount += 1;
        } else if (r.status === "restricted") {
          restrictedCount += 1;
        } else if (r.status === "stale") {
          staleCount += 1;
          totalLineCount += r.lineCount;
          totalCharCount += r.charCount;
        } else {
          syncedCount += 1;
          totalLineCount += r.lineCount;
          totalCharCount += r.charCount;
        }
      });

      const visibleCount = Math.min(state.refs.length, state.maxVisibleChips);
      const hiddenCount = Math.max(0, state.refs.length - state.maxVisibleChips);

      return {
        variant: state.variant,
        theme: state.theme,
        maxVisibleChips: state.maxVisibleChips,
        refs: getPublicRefs(),
        refCount: state.refs.length,
        visibleCount,
        hiddenCount,
        syncedCount,
        staleCount,
        missingCount,
        restrictedCount,
        issueCount: staleCount + missingCount + restrictedCount,
        totalLineCount,
        totalCharCount,
        openPopover: state.openPopover,
        inspectedSourceId: state.inspectedSourceId,
        hasPreflightAlert: Boolean(state.preflightState),
        externalAttachmentsCount: state.localAttachments.length
      };
    }

    function emitChange() {
      if (destroyed) return;
      const refsCopy = getPublicRefs();
      const snap = buildSnapshot();
      if (callbacks.onRefsChange) callbacks.onRefsChange(refsCopy, snap);
      if (callbacks.onChange) callbacks.onChange(snap);
    }

    function getFilteredCatalog(queryText) {
      const q = String(queryText || "").trim().toLowerCase();
      if (!q) return state.availableSources.slice();
      return state.availableSources.filter((item) => {
        return (
          item.label.toLowerCase().includes(q) ||
          item.path.toLowerCase().includes(q) ||
          item.groupLabel.toLowerCase().includes(q) ||
          (KIND_LABELS[item.kind] || "").toLowerCase().includes(q)
        );
      });
    }

    function getGroupedCatalog(queryText) {
      const filtered = getFilteredCatalog(queryText);
      const groups = [];
      const groupMap = new Map();
      filtered.forEach((item) => {
        const key = item.group || "files";
        if (!groupMap.has(key)) {
          const g = { key, label: item.groupLabel || "项目文件与笔记", items: [] };
          groupMap.set(key, g);
          groups.push(g);
        }
        groupMap.get(key).items.push(item);
      });
      const ordered = [];
      groups.forEach((g) => {
        g.entries = g.items.map((item) => {
          const flatIdx = ordered.length;
          ordered.push(item);
          return { item, flatIdx };
        });
      });
      return { groups, ordered };
    }

    function positionPopover(popEl, anchorEl) {
      if (!popEl) return;
      const rootRect = rootEl.getBoundingClientRect();
      const popWidth = popEl.offsetWidth || 440;
      const vh = global.innerHeight || 800;

      // Open upward by default above composer; flip below only if clipped at top
      const preferBelow = rootRect.top < 310 && vh - rootRect.bottom > rootRect.top;
      popEl.classList.toggle("is-below", preferBelow);

      let leftPx = 0;
      if (anchorEl && typeof anchorEl.getBoundingClientRect === "function") {
        const anchorRect = anchorEl.getBoundingClientRect();
        if (anchorRect.width > 0) {
          leftPx = anchorRect.left - rootRect.left;
        }
      }
      const maxLeft = Math.max(0, rootRect.width - popWidth);
      leftPx = clamp(Math.round(leftPx), 0, Math.round(maxLeft));
      popEl.style.left = `${leftPx}px`;
    }

    /* ------------------------------------------------------------------------
     * BAR RENDERING (Chips + Smart Collapse "另 N 项" + Optional Boundary Hint)
     * ------------------------------------------------------------------------ */
    function renderChipHtml(r) {
      const isInspected = state.openPopover === "inspect" && state.inspectedSourceId === r.sourceId;
      const cls = [
        "ctxp-chip",
        r.status === "stale" ? "is-stale" : "",
        r.status === "missing" ? "is-missing" : "",
        r.status === "restricted" ? "is-restricted" : "",
        r.status === "synced" && r.scope === "session" ? "is-session" : "",
        isInspected ? "is-inspected" : ""
      ].filter(Boolean).join(" ");

      let tagText = "";
      if (r.status === "missing") tagText = "引用失效";
      else if (r.status === "restricted") tagText = "无读取权限";
      else if (r.status === "stale") tagText = "文件有更新";
      else if (r.scope === "session") tagText = SCOPE_COPY.session.shortTag;
      else if (r.kind === "selection") tagText = "选区";

      const iconKind = r.status === "restricted" ? "lock" : r.kind;
      const ariaTitle = `${r.label}（${r.path} · ${STATUS_COPY[r.status] || "已同步"}）`;

      return `
        <span class="${cls}" data-ctxp-chip="${esc(r.sourceId)}">
          <button
            type="button"
            class="ctxp-chip-main"
            data-ctxp-inspect="${esc(r.sourceId)}"
            aria-expanded="${String(isInspected)}"
            aria-label="检查上下文 ${esc(ariaTitle)}"
            title="${esc(r.path)}"
          >
            <span class="ctxp-chip-icon">${iconSvg(iconKind)}</span>
            <span class="ctxp-chip-name">${esc(r.label)}</span>
            ${tagText ? `<span class="ctxp-chip-tag">${esc(tagText)}</span>` : ""}
          </button>
          <button
            type="button"
            class="ctxp-chip-rm"
            data-ctxp-rm="${esc(r.sourceId)}"
            aria-label="移除引用 ${esc(r.label)}"
          >${iconSvg("close")}</button>
        </span>
      `;
    }

    function renderBar() {
      const visibleRefs = state.refs.slice(0, state.maxVisibleChips);
      const hiddenRefs = state.refs.slice(state.maxVisibleChips);
      const showAdd = shouldShowAddButton();
      const isInline = state.variant === "composer-inline";

      let overflowDotCls = "";
      if (hiddenRefs.some((r) => r.status === "missing" || r.status === "restricted")) {
        overflowDotCls = "is-error";
      } else if (hiddenRefs.some((r) => r.status === "stale")) {
        overflowDotCls = "is-stale";
      }

      const overflowHtml = hiddenRefs.length
        ? `
          <button
            type="button"
            class="ctxp-overflow-btn ctxp-tabular"
            data-ctxp-overflow
            aria-haspopup="dialog"
            aria-expanded="${String(state.openPopover === "overflow")}"
            aria-label="展开其余 ${hiddenRefs.length} 项上下文引用"
          >
            ${overflowDotCls ? `<span class="ctxp-overflow-dot ${overflowDotCls}" aria-hidden="true"></span>` : ""}
            <span>另 ${hiddenRefs.length} 项</span>
          </button>
        `
        : "";

      const chipsHtml = visibleRefs.length
        ? visibleRefs.map(renderChipHtml).join("") + overflowHtml
        : isInline
          ? ""
          : `<span class="ctxp-empty-hint">未引用项目上下文</span>`;

      // Strictly do NOT duplicate local uploaded attachments unless explicitly opted-in for standalone boundary demos
      const extHintHtml =
        state.showExternalAttachmentsHint && state.localAttachments.length > 0 && !isInline
          ? `
            <span class="ctxp-group-sep" aria-hidden="true"></span>
            <span class="ctxp-ext-hint" title="本地上传附件由输入区独立管理，不随项目源文件同步">
              ${iconSvg("clip")}
              <span class="ctxp-ext-hint-text">本地附件由输入区管理（${state.localAttachments.length} 项）</span>
            </span>
          `
          : "";

      const readableLines = state.refs.reduce(
        (sum, r) => sum + (r.status === "missing" || r.status === "restricted" ? 0 : r.lineCount),
        0
      );

      const meterHtml = !isInline
        ? `<span class="ctxp-meter ctxp-tabular" data-ctxp-meter>已选 ${state.refs.length} 项 · 约 ${readableLines} 行</span>`
        : "";

      const addBtnHtml = showAdd
        ? `
          <button
            type="button"
            class="ctxp-add-btn"
            data-ctxp-open-add
            aria-haspopup="dialog"
            aria-expanded="${String(state.openPopover === "add")}"
          >
            ${iconSvg("plus")}
            <span>添加上下文</span>
          </button>
        `
        : "";

      const isEmptyInline = isInline && state.refs.length === 0 && !showAdd;
      barEl.classList.toggle("is-empty", isEmptyInline);

      barEl.innerHTML = `
        <div class="ctxp-groups">
          ${!isInline ? `<span class="ctxp-group-label">项目引用</span>` : ""}
          ${chipsHtml}
          ${extHintHtml}
        </div>
        ${meterHtml || addBtnHtml ? `<div class="ctxp-right">${meterHtml}${addBtnHtml}</div>` : ""}
      `;
    }

    /* ------------------------------------------------------------------------
     * PRE-SUBMIT RESOLUTION BAR (resolveForSubmit Guard)
     * ------------------------------------------------------------------------ */
    function renderPreflight() {
      if (!state.preflightState || !state.preflightState.issues.length) {
        preflightLayerEl.innerHTML = "";
        return;
      }

      const issues = state.preflightState.issues;
      const hasStale = issues.some((i) => i.status === "stale");
      const hasSevere = issues.some((i) => i.status === "missing" || i.status === "restricted");
      const summaryText = hasSevere && hasStale
        ? `发送前检测到 ${issues.length} 项引用有更新或已失效`
        : hasSevere
          ? `发送前检测到 ${issues.length} 项引用失效或无读取权限`
          : `发送前检测到 ${issues.length} 项引用文件有更新`;

      preflightLayerEl.innerHTML = `
        <div class="ctxp-preflight${hasSevere ? " is-severe" : ""}" data-ctxp-preflight role="alert">
          <div class="ctxp-preflight-head">
            <div>
              <div class="ctxp-preflight-title">
                ${iconSvg("alert")}
                <span>${esc(summaryText)}</span>
              </div>
              <div class="ctxp-preflight-sub">已保留当前输入草稿，不会静默携带过期或失效引用。</div>
            </div>
          </div>
          <ul class="ctxp-preflight-list">
            ${issues.map((it) => {
              const badgeCls = it.status === "stale" ? "is-stale" : it.status === "restricted" ? "is-restricted" : "is-missing";
              const badgeText = STATUS_COPY[it.status] || it.reason;
              const quickLabel = it.status === "stale" ? "检查" : "重新选择";
              return `
                <li class="ctxp-preflight-item" data-ctxp-issue-id="${esc(it.sourceId)}">
                  <div class="ctxp-preflight-item-main">
                    <span class="ctxp-preflight-item-name">${esc(it.label)}</span>
                    <span class="ctxp-preflight-item-path">${esc(it.path)}</span>
                  </div>
                  <div class="ctxp-preflight-item-right">
                    <span class="ctxp-preflight-badge ${badgeCls}">${esc(badgeText)}</span>
                    <button
                      type="button"
                      class="ctxp-preflight-link"
                      data-ctxp-preflight-inspect="${esc(it.sourceId)}"
                      data-ctxp-preflight-relink="${String(it.status !== "stale")}"
                    >${esc(quickLabel)}</button>
                  </div>
                </li>
              `;
            }).join("")}
          </ul>
          <div class="ctxp-preflight-acts">
            ${hasStale ? `<button type="button" class="ctxp-btn is-primary" data-ctxp-preflight-act="refresh-all">${iconSvg("refresh")}<span>更新全部引用</span></button>` : ""}
            <button type="button" class="ctxp-btn${hasStale ? "" : " is-primary"}" data-ctxp-preflight-act="remove-invalid">移除失效项并继续</button>
            <button type="button" class="ctxp-btn is-ghost" data-ctxp-preflight-act="cancel">取消</button>
          </div>
        </div>
      `;
    }

    /* ------------------------------------------------------------------------
     * ADD CONTEXT POPOVER (IME-SAFE INCREMENTAL LIST & PREVIEW UPDATE)
     * ------------------------------------------------------------------------ */
    function updateAddPopoverBody() {
      if (state.openPopover !== "add") return;
      const listEl = popLayerEl.querySelector("[data-ctxp-add-list]");
      const previewEl = popLayerEl.querySelector("[data-ctxp-add-preview]");
      if (!listEl || !previewEl) return;

      const { groups, ordered } = getGroupedCatalog(state.addQuery);
      if (state.addHighlight >= ordered.length) state.addHighlight = 0;
      const previewItem = ordered[state.addHighlight] || ordered[0] || null;

      if (!groups.length) {
        listEl.innerHTML = `<div class="ctxp-add-empty">未找到匹配的项目文件、规范或选区</div>`;
      } else {
        listEl.innerHTML = groups.map((g) => `
          <div class="ctxp-add-group">${esc(g.label)}</div>
          ${g.entries.map(({ item, flatIdx }) => {
            const already = state.refs.some((r) => r.sourceId === item.sourceId);
            const blocked = item.permission === "restricted" || item.permission === "missing";
            const metaText = blocked
              ? STATUS_COPY[item.permission] || "不可用"
              : already
                ? "已引用 ✓"
                : `约 ${item.lineCount} 行`;
            const icKind = blocked ? "lock" : item.kind;
            return `
              <button
                type="button"
                class="ctxp-add-opt${flatIdx === state.addHighlight ? " is-highlighted" : ""}${already ? " is-selected" : ""}${blocked ? " is-disabled" : ""}"
                data-ctxp-pick="${esc(item.sourceId)}"
                data-ctxp-idx="${flatIdx}"
                role="option"
                aria-selected="${String(already)}"
                aria-disabled="${String(blocked)}"
              >
                <span class="ctxp-add-opt-main">
                  <span class="ctxp-chip-icon">${iconSvg(icKind)}</span>
                  <span class="ctxp-add-opt-text">
                    <span class="ctxp-add-opt-name">${esc(item.label)}</span>
                    <span class="ctxp-add-opt-path">${esc(item.path)}</span>
                  </span>
                </span>
                <span class="ctxp-add-opt-meta ctxp-tabular">${esc(metaText)}</span>
              </button>
            `;
          }).join("")}
        `).join("");
      }

      if (!previewItem) {
        previewEl.innerHTML = `<div class="ctxp-add-empty">选择左侧来源以查看 AI 将读取的内容</div>`;
      } else if (previewItem.permission === "restricted" || previewItem.permission === "missing") {
        previewEl.innerHTML = `
          <div class="ctxp-prev-heading">
            <span>AI 将读取的内容</span>
            <span class="ctxp-ver-pill">${esc(previewItem.version)}</span>
          </div>
          <div class="ctxp-prev-path">${esc(previewItem.path)}</div>
          <div class="ctxp-callout is-error">${esc(STATUS_COPY[previewItem.permission])}：当前无法读取该来源内容。</div>
        `;
      } else {
        previewEl.innerHTML = `
          <div class="ctxp-prev-heading">
            <span>AI 将读取的内容</span>
            <span class="ctxp-ver-pill">${esc(previewItem.version)}</span>
          </div>
          <div class="ctxp-prev-path">${esc(previewItem.path)}</div>
          <div class="ctxp-prev-meta ctxp-tabular">${esc(KIND_LABELS[previewItem.kind] || "项目来源")} · ${esc(formatApproxSize(previewItem.lineCount, previewItem.charCount))}</div>
          <pre class="ctxp-prev-excerpt">${esc(previewItem.excerpt || "（暂无可预览文本）")}</pre>
        `;
      }

      const activeOpt = listEl.querySelector(`.ctxp-add-opt[data-ctxp-idx="${state.addHighlight}"]`);
      if (activeOpt && typeof activeOpt.scrollIntoView === "function") {
        activeOpt.scrollIntoView({ block: "nearest" });
      }
    }

    function mountAddPopover() {
      popLayerEl.innerHTML = `
        <div class="ctxp-popover" role="dialog" aria-label="添加 AI 上下文引用" data-ctxp-popover="add">
          <div class="ctxp-add-grid">
            <div class="ctxp-add-left">
              <div class="ctxp-search-box">
                <span class="ctxp-search-icon">${iconSvg("search")}</span>
                <input
                  type="text"
                  class="ctxp-search-input"
                  data-ctxp-search
                  placeholder="搜索项目文件、规范、笔记或选区…"
                  aria-label="搜索上下文来源"
                  autocomplete="off"
                  spellcheck="false"
                />
              </div>
              <div class="ctxp-add-list" role="listbox" aria-label="可引用的项目来源" data-ctxp-add-list></div>
            </div>
            <div class="ctxp-add-preview" data-ctxp-add-preview></div>
          </div>
          <div class="ctxp-add-foot">
            <span>↑↓ 选择 · Enter 切换引用 · Esc 关闭</span>
            <span class="ctxp-tabular">按稳定 ID 追踪版本</span>
          </div>
        </div>
      `;

      const searchInput = popLayerEl.querySelector("[data-ctxp-search]");
      if (searchInput) {
        searchInput.value = state.addQuery;
        searchInput.addEventListener("compositionstart", () => {
          isComposing = true;
        });
        searchInput.addEventListener("compositionend", () => {
          isComposing = false;
          lastCompositionEndAt = Date.now();
          state.addQuery = searchInput.value;
          state.addHighlight = 0;
          updateAddPopoverBody();
        });
        searchInput.addEventListener("input", () => {
          state.addQuery = searchInput.value;
          state.addHighlight = 0;
          updateAddPopoverBody();
        });
      }

      updateAddPopoverBody();
      const popEl = popLayerEl.querySelector("[data-ctxp-popover]");
      positionPopover(popEl, lastAnchorEl || barEl.querySelector("[data-ctxp-open-add]"));
      if (searchInput) {
        try {
          searchInput.focus({ preventScroll: true });
          searchInput.setSelectionRange(searchInput.value.length, searchInput.value.length);
        } catch (_) {}
      }
    }

    /* ------------------------------------------------------------------------
     * INSPECTOR POPOVER (With IME-Safe Searchable Relink View)
     * ------------------------------------------------------------------------ */
    function updateRelinkList() {
      const relinkListEl = popLayerEl.querySelector("[data-ctxp-relink-list]");
      if (!relinkListEl) return;
      const q = state.relinkQuery.trim().toLowerCase();
      const candidates = state.availableSources.filter((src) => {
        if (src.permission === "restricted" || src.permission === "missing") return false;
        if (src.sourceId === state.inspectedSourceId) return false;
        if (state.refs.some((r) => r.sourceId === src.sourceId)) return false;
        if (!q) return true;
        return src.label.toLowerCase().includes(q) || src.path.toLowerCase().includes(q);
      });

      if (!candidates.length) {
        relinkListEl.innerHTML = `<div class="ctxp-add-empty" style="padding:12px 6px;">暂无可替换的可用文件</div>`;
        return;
      }

      relinkListEl.innerHTML = candidates.slice(0, 8).map((c) => `
        <button type="button" class="ctxp-relink-opt" data-ctxp-relink-pick="${esc(c.sourceId)}">
          <span class="ctxp-relink-opt-path">${esc(c.path)}</span>
          <span class="ctxp-relink-opt-act">替换此项 →</span>
        </button>
      `).join("");
    }

    function mountInspectorPopover() {
      const ref = state.refs.find((r) => r.sourceId === state.inspectedSourceId);
      if (!ref) {
        state.openPopover = null;
        state.inspectedSourceId = null;
        popLayerEl.innerHTML = "";
        return;
      }

      const isBroken = ref.status === "missing" || ref.status === "restricted";
      const isStale = ref.status === "stale";
      const statusCls = isBroken ? (ref.status === "restricted" ? "is-restricted" : "is-missing") : isStale ? "is-stale" : "is-synced";
      const statusText = STATUS_COPY[ref.status] || "已同步";
      const versionLabel = isStale && ref.latestVersion && ref.latestVersion !== ref.version
        ? `${ref.version} → ${ref.latestVersion}`
        : ref.version;
      const activeScopeCopy = SCOPE_COPY[ref.scope] || SCOPE_COPY.once;

      const brokenMessage = ref.status === "restricted"
        ? "无读取权限：当前权限策略限制读取该文件，发送时不会携带此引用。"
        : "引用失效：原文件已被删除或移出当前项目，发送时不会携带此引用。";

      const staleMessage = `文件有更新：当前引用内容停留在 ${ref.version}，点击「更新引用」可同步最新内容。`;

      popLayerEl.innerHTML = `
        <div class="ctxp-popover is-inspector" role="dialog" tabindex="-1" aria-label="检查上下文引用详情" data-ctxp-popover="inspect">
          <div class="ctxp-insp">
            <div class="ctxp-insp-head">
              <div style="min-width:0;">
                <div class="ctxp-insp-title-row">
                  <span class="ctxp-chip-icon">${iconSvg(ref.status === "restricted" ? "lock" : ref.kind)}</span>
                  <span class="ctxp-insp-title">${esc(ref.label)}</span>
                  <span class="ctxp-ver-pill ctxp-tabular${isStale ? " is-stale" : ""}">${esc(versionLabel)}</span>
                </div>
                <div class="ctxp-insp-path">${esc(ref.path)}</div>
              </div>
              <button type="button" class="ctxp-icon-close" data-ctxp-close aria-label="关闭检查浮层">${iconSvg("close")}</button>
            </div>

            <div class="ctxp-status-row">
              <span class="ctxp-status-pill ${statusCls}">${esc(statusText)}</span>
              ${!isBroken ? `<span class="ctxp-size-meta ctxp-tabular">${esc(formatApproxSize(ref.lineCount, ref.charCount))}</span>` : ""}
            </div>

            ${!isBroken ? `
              <div class="ctxp-scope-block">
                <div class="ctxp-scope-row">
                  <span class="ctxp-scope-label">引用方式</span>
                  <div class="ctxp-seg" role="radiogroup" aria-label="引用方式">
                    <button
                      type="button"
                      class="ctxp-seg-btn${ref.scope === "once" ? " is-active" : ""}"
                      data-ctxp-scope="once"
                      role="radio"
                      aria-checked="${String(ref.scope === "once")}"
                    >${esc(SCOPE_COPY.once.label)}</button>
                    <button
                      type="button"
                      class="ctxp-seg-btn${ref.scope === "session" ? " is-active" : ""}"
                      data-ctxp-scope="session"
                      role="radio"
                      aria-checked="${String(ref.scope === "session")}"
                    >${esc(SCOPE_COPY.session.label)}</button>
                  </div>
                </div>
                <div class="ctxp-scope-desc">${esc(activeScopeCopy.desc)}</div>
              </div>
            ` : ""}

            ${isStale ? `<div class="ctxp-callout is-stale">${esc(staleMessage)}</div>` : ""}

            ${isBroken ? `
              <div class="ctxp-callout is-error">${esc(brokenMessage)}</div>
              ${state.relinkOpen ? `
                <div class="ctxp-relink-panel">
                  <div class="ctxp-relink-head">选择可用文件替换当前引用</div>
                  <div class="ctxp-search-box" style="padding:0;border:0;">
                    <span class="ctxp-search-icon" style="left:9px;">${iconSvg("search")}</span>
                    <input
                      type="text"
                      class="ctxp-search-input"
                      data-ctxp-relink-search
                      placeholder="搜索可替换的文件路径…"
                      aria-label="搜索可替换的文件"
                      autocomplete="off"
                      spellcheck="false"
                    />
                  </div>
                  <div class="ctxp-relink-list" data-ctxp-relink-list></div>
                </div>
              ` : ""}
            ` : `
              <div>
                <div class="ctxp-prev-heading" style="margin-bottom:6px;">
                  <span>AI 将读取的内容</span>
                  <span class="ctxp-size-meta ctxp-tabular">${esc(KIND_LABELS[ref.kind] || "项目来源")}</span>
                </div>
                <pre class="ctxp-prev-excerpt">${esc(ref.excerpt || "（暂无可预览文本）")}</pre>
              </div>
            `}

            <div class="ctxp-insp-foot">
              <div class="ctxp-insp-foot-left">
                ${isStale ? `<button type="button" class="ctxp-btn is-primary" data-ctxp-refresh="${esc(ref.sourceId)}">${iconSvg("refresh")}<span>更新引用</span></button>` : ""}
                ${isBroken ? `<button type="button" class="ctxp-btn is-primary" data-ctxp-relink-trigger="${esc(ref.sourceId)}">重新选择文件</button>` : ""}
                ${!isBroken && callbacks.onOpenSource ? `<button type="button" class="ctxp-btn" data-ctxp-open-src="${esc(ref.sourceId)}">查看源文件</button>` : ""}
              </div>
              <button type="button" class="ctxp-btn is-danger" data-ctxp-rm-insp="${esc(ref.sourceId)}">移除引用</button>
            </div>
          </div>
        </div>
      `;

      if (isBroken && state.relinkOpen) {
        const relinkInput = popLayerEl.querySelector("[data-ctxp-relink-search]");
        if (relinkInput) {
          relinkInput.value = state.relinkQuery;
          relinkInput.addEventListener("input", () => {
            state.relinkQuery = relinkInput.value;
            updateRelinkList();
          });
          updateRelinkList();
          try {
            relinkInput.focus({ preventScroll: true });
          } catch (_) {}
        }
      }

      const popEl = popLayerEl.querySelector("[data-ctxp-popover]");
      const anchorChip = barEl.querySelector(`[data-ctxp-chip="${CSS && CSS.escape ? CSS.escape(ref.sourceId) : ref.sourceId}"]`);
      positionPopover(popEl, anchorChip || lastAnchorEl);
      if (!(isBroken && state.relinkOpen) && popEl) {
        const focusTarget = popEl.querySelector("[data-ctxp-close]") || popEl;
        try {
          focusTarget.focus({ preventScroll: true });
        } catch (_) {}
      }
    }

    /* ------------------------------------------------------------------------
     * OVERFLOW ALL-REFERENCES POPOVER ("另 N 项")
     * ------------------------------------------------------------------------ */
    function mountOverflowPopover() {
      popLayerEl.innerHTML = `
        <div class="ctxp-popover is-overflow" role="dialog" tabindex="-1" aria-label="全部已选上下文引用" data-ctxp-popover="overflow">
          <div class="ctxp-all-wrap">
            <div class="ctxp-all-head">
              <span class="ctxp-all-title ctxp-tabular">全部项目引用（${state.refs.length} 项）</span>
              <button type="button" class="ctxp-icon-close" data-ctxp-close aria-label="关闭全部引用清单">${iconSvg("close")}</button>
            </div>
            <ul class="ctxp-all-list">
              ${state.refs.map((r) => {
                const badgeCls = r.status === "stale" ? "is-stale" : r.status === "synced" ? "" : "is-missing";
                const statusLabel = r.status === "synced"
                  ? (r.scope === "session" ? SCOPE_COPY.session.shortTag : r.version)
                  : STATUS_COPY[r.status];
                return `
                  <li class="ctxp-all-row">
                    <button type="button" class="ctxp-all-main" data-ctxp-inspect="${esc(r.sourceId)}">
                      <span class="ctxp-chip-icon">${iconSvg(r.status === "restricted" ? "lock" : r.kind)}</span>
                      <span class="ctxp-all-info">
                        <span class="ctxp-all-name">${esc(r.label)}</span>
                        <span class="ctxp-all-sub">${esc(r.path)} · ${esc(formatApproxSize(r.lineCount, r.charCount))}</span>
                      </span>
                    </button>
                    <div class="ctxp-all-acts">
                      <span class="ctxp-preflight-badge ${badgeCls}" style="${r.status === "synced" ? "background:var(--ctxp-tag-bg);color:var(--ctxp-ink-2);" : ""}">${esc(statusLabel)}</span>
                      ${r.status === "stale" ? `<button type="button" class="ctxp-preflight-link" data-ctxp-refresh="${esc(r.sourceId)}">更新引用</button>` : ""}
                      <button type="button" class="ctxp-chip-rm" data-ctxp-rm="${esc(r.sourceId)}" aria-label="移除引用 ${esc(r.label)}">${iconSvg("close")}</button>
                    </div>
                  </li>
                `;
              }).join("")}
            </ul>
          </div>
        </div>
      `;

      const popEl = popLayerEl.querySelector("[data-ctxp-popover]");
      positionPopover(popEl, barEl.querySelector("[data-ctxp-overflow]") || lastAnchorEl);
      if (popEl) {
        const focusTarget = popEl.querySelector("[data-ctxp-inspect]") || popEl.querySelector("[data-ctxp-close]") || popEl;
        try {
          focusTarget.focus({ preventScroll: true });
        } catch (_) {}
      }
    }

    function syncPopover(forceRebuild) {
      if (!state.openPopover) {
        if (mountedPopoverKind !== null) {
          popLayerEl.innerHTML = "";
          mountedPopoverKind = null;
          mountedInspectedId = null;
          mountedRelinkOpen = false;
        }
        return;
      }

      if (state.openPopover === "add") {
        // NEVER recreate search <input> while add popover stays open (IME safe!)
        if (mountedPopoverKind !== "add" || forceRebuild) {
          mountedPopoverKind = "add";
          mountedInspectedId = null;
          mountedRelinkOpen = false;
          mountAddPopover();
        } else {
          updateAddPopoverBody();
        }
        return;
      }

      if (state.openPopover === "inspect") {
        if (
          mountedPopoverKind !== "inspect" ||
          mountedInspectedId !== state.inspectedSourceId ||
          mountedRelinkOpen !== state.relinkOpen ||
          forceRebuild
        ) {
          mountedPopoverKind = "inspect";
          mountedInspectedId = state.inspectedSourceId;
          mountedRelinkOpen = state.relinkOpen;
          mountInspectorPopover();
        } else if (state.relinkOpen) {
          updateRelinkList();
        }
        return;
      }

      if (state.openPopover === "overflow") {
        if (!state.refs.length) {
          state.openPopover = null;
          popLayerEl.innerHTML = "";
          mountedPopoverKind = null;
          return;
        }
        mountedPopoverKind = "overflow";
        mountedInspectedId = null;
        mountedRelinkOpen = false;
        mountOverflowPopover();
      }
    }

    function renderAll(forcePopoverRebuild) {
      if (destroyed) return;
      applyRootAttrs();
      renderBar();
      renderPreflight();
      syncPopover(Boolean(forcePopoverRebuild));
    }

    /* ------------------------------------------------------------------------
     * CORE STATE MUTATION & HOST SYNC METHODS (Strictly keyed by sourceId)
     * ------------------------------------------------------------------------ */
    function clearPreflightIfClean() {
      if (!state.preflightState) return;
      const remaining = getIssuesList();
      if (!remaining.length) {
        state.preflightState = null;
      } else {
        state.preflightState = Object.assign({}, state.preflightState, { issues: remaining });
      }
    }

    function applyResolvedToRef(ref, resolved) {
      if (!resolved || resolved.exists === false) {
        ref.status = "missing";
        ref.permission = "missing";
        ref.reason = (resolved && resolved.reason) ? String(resolved.reason) : "原文件已删除或不存在";
        return false;
      }
      if (resolved.readable === false) {
        ref.status = "restricted";
        ref.permission = "restricted";
        ref.reason = resolved.reason ? String(resolved.reason) : "当前无读取权限";
        return false;
      }
      if (resolved.path) ref.path = String(resolved.path);
      if (resolved.label) ref.label = String(resolved.label);
      if (resolved.version) ref.version = String(resolved.version);
      if (typeof resolved.excerpt === "string") ref.excerpt = resolved.excerpt;
      ref.lineCount = Math.max(1, Math.round(numOr(resolved.lineCount, approxLines(ref.excerpt))));
      ref.charCount = Math.max(0, Math.round(numOr(resolved.charCount, ref.excerpt.length)));
      ref.status = "synced";
      ref.permission = "readable";
      ref.latestVersion = null;
      ref.reason = "";
      ref._pendingUpdate = null;

      // Keep catalog entry aligned by sourceId
      const cat = state.availableSources.find((s) => s.sourceId === ref.sourceId);
      if (cat) {
        cat.path = ref.path;
        cat.label = ref.label;
        cat.version = ref.version;
        cat.excerpt = ref.excerpt;
        cat.lineCount = ref.lineCount;
        cat.charCount = ref.charCount;
        cat.permission = "readable";
        cat.status = "synced";
      }
      return true;
    }

    function addRef(item) {
      if (!item || typeof item !== "object") return false;
      const normalized = normalizeRef(item, state.refs.length);
      if (normalized.permission === "restricted" || normalized.permission === "missing") {
        // Still allow explicit host addRef with broken status if testing error display,
        // while interactive picker prevents clicking restricted options.
      }
      const idx = state.refs.findIndex((r) => r.sourceId === normalized.sourceId);
      if (idx !== -1) {
        state.refs[idx] = Object.assign(state.refs[idx], normalized);
      } else {
        state.refs.push(normalized);
      }
      clearPreflightIfClean();
      renderAll(false);
      announce(`已引用 ${normalized.label}`);
      emitChange();
      return true;
    }

    function removeRef(sourceId) {
      const id = String(sourceId || "");
      const idx = state.refs.findIndex((r) => r.sourceId === id);
      if (idx === -1) return false;
      const removed = state.refs[idx];
      state.refs.splice(idx, 1);

      if (state.inspectedSourceId === id) {
        state.inspectedSourceId = null;
        state.relinkOpen = false;
        if (state.openPopover === "inspect") state.openPopover = null;
      }
      clearPreflightIfClean();
      renderAll(state.openPopover === "inspect");
      announce(`已移除引用 ${removed.label}`);
      emitChange();
      return true;
    }

    function refreshRef(sourceId) {
      const id = String(sourceId || "");
      const ref = state.refs.find((r) => r.sourceId === id);
      if (!ref) return false;

      if (callbacks.resolveSource) {
        let result;
        try {
          result = callbacks.resolveSource(ref.sourceId);
        } catch (err) {
          result = { exists: true, readable: false, reason: err && err.message ? err.message : "读取失败" };
        }
        if (result && typeof result.then === "function") {
          return result
            .then((resolved) => {
              if (destroyed) return false;
              const ok = applyResolvedToRef(ref, resolved);
              clearPreflightIfClean();
              renderAll(true);
              announce(ok ? `已更新引用 ${ref.label}` : `${ref.label} 无法更新`);
              emitChange();
              return ok;
            })
            .catch(() => false);
        }
        const ok = applyResolvedToRef(ref, result);
        clearPreflightIfClean();
        renderAll(true);
        announce(ok ? `已更新引用 ${ref.label}` : `${ref.label} 无法更新`);
        emitChange();
        return ok;
      }

      const pending = ref._pendingUpdate;
      const cat = state.availableSources.find((s) => s.sourceId === ref.sourceId);
      const latest = pending || (cat && cat.permission === "readable" ? cat : null);
      if (latest) {
        applyResolvedToRef(ref, {
          exists: true,
          readable: true,
          version: latest.version || ref.latestVersion || bumpVersion(ref.version),
          path: latest.path || ref.path,
          label: latest.label || ref.label,
          excerpt: typeof latest.excerpt === "string" ? latest.excerpt : ref.excerpt,
          lineCount: latest.lineCount,
          charCount: latest.charCount
        });
      } else {
        ref.version = ref.latestVersion || bumpVersion(ref.version);
        ref.status = "synced";
        ref.permission = "readable";
        ref.latestVersion = null;
        ref.reason = "";
        ref._pendingUpdate = null;
      }

      clearPreflightIfClean();
      renderAll(true);
      announce(`已更新引用 ${ref.label}`);
      emitChange();
      return true;
    }

    function refreshAllStale() {
      const staleRefs = state.refs.filter((r) => r.status === "stale");
      if (!staleRefs.length) return 0;
      const results = staleRefs.map((r) => refreshRef(r.sourceId));
      const hasAsync = results.some((res) => res && typeof res.then === "function");
      if (hasAsync) {
        return Promise.all(results).then((arr) => arr.filter(Boolean).length);
      }
      return results.filter(Boolean).length;
    }

    function relinkRef(oldSourceId, newItem) {
      const oldId = String(oldSourceId || "");
      const idx = state.refs.findIndex((r) => r.sourceId === oldId);
      if (idx === -1) return false;

      let candidate = null;
      if (typeof newItem === "string") {
        candidate = state.availableSources.find((s) => s.sourceId === newItem) || null;
      } else if (newItem && typeof newItem === "object") {
        candidate = newItem;
      }
      if (!candidate) return false;

      const prevScope = state.refs[idx].scope;
      const replacement = normalizeRef(
        Object.assign({}, candidate, {
          scope: candidate.scope || prevScope,
          status: "synced",
          permission: "readable"
        }),
        idx
      );

      // Avoid duplicate sourceId if replacement already exists elsewhere
      const dupIdx = state.refs.findIndex((r, i) => i !== idx && r.sourceId === replacement.sourceId);
      if (dupIdx !== -1) {
        state.refs.splice(idx, 1);
      } else {
        state.refs[idx] = replacement;
      }

      if (state.inspectedSourceId === oldId) {
        state.inspectedSourceId = replacement.sourceId;
      }
      state.relinkOpen = false;
      state.relinkQuery = "";
      clearPreflightIfClean();
      renderAll(true);
      announce(`已重新选择引用 ${replacement.label}`);
      emitChange();
      return true;
    }

    function setScope(sourceId, scope) {
      const id = String(sourceId || "");
      if (!VALID_SCOPES[scope]) return false;
      const ref = state.refs.find((r) => r.sourceId === id);
      if (!ref || ref.status === "missing" || ref.status === "restricted") return false;
      if (ref.scope === scope) return true;
      ref.scope = scope;
      renderAll(true);
      announce(`${ref.label} 已切换为${SCOPE_COPY[scope].label}`);
      emitChange();
      return true;
    }

    function inspectRef(sourceId, openRelinkDirectly) {
      const id = String(sourceId || "");
      const ref = state.refs.find((r) => r.sourceId === id);
      if (!ref) return false;

      if (state.openPopover === "inspect" && state.inspectedSourceId === id && !openRelinkDirectly) {
        closePopovers();
        return true;
      }
      state.openPopover = "inspect";
      state.inspectedSourceId = id;
      lastAnchorMeta = { kind: "inspect", sourceId: id };
      state.relinkOpen = Boolean(openRelinkDirectly && (ref.status === "missing" || ref.status === "restricted"));
      state.relinkQuery = "";
      renderAll(true);
      if (callbacks.onInspect) callbacks.onInspect(toPublicRef(ref));
      return true;
    }

    function openAddPopover(anchorEl) {
      if (anchorEl && anchorEl.nodeType === 1) {
        lastAnchorEl = anchorEl;
      } else {
        lastAnchorEl = barEl.querySelector("[data-ctxp-open-add]") || lastAnchorEl;
      }
      lastAnchorMeta = { kind: "add" };
      state.openPopover = "add";
      state.inspectedSourceId = null;
      state.relinkOpen = false;
      state.addQuery = "";
      state.addHighlight = 0;
      renderAll(true);
    }

    function closePopovers(restoreFocus) {
      if (!state.openPopover) return;
      const prevAnchor = lastAnchorEl;
      const prevMeta = lastAnchorMeta;
      state.openPopover = null;
      state.inspectedSourceId = null;
      state.relinkOpen = false;
      state.relinkQuery = "";
      renderAll(false);
      if (restoreFocus) {
        let target = null;
        if (prevAnchor && document.contains(prevAnchor)) {
          target = prevAnchor;
        } else if (prevMeta && prevMeta.kind === "inspect" && prevMeta.sourceId) {
          const escId = CSS && CSS.escape ? CSS.escape(prevMeta.sourceId) : prevMeta.sourceId;
          target = barEl.querySelector(`[data-ctxp-inspect="${escId}"]`) || barEl.querySelector("[data-ctxp-overflow]");
        } else if (prevMeta && prevMeta.kind === "overflow") {
          target = barEl.querySelector("[data-ctxp-overflow]");
        } else if (prevMeta && prevMeta.kind === "add") {
          target = barEl.querySelector("[data-ctxp-open-add]");
        }
        if (target && typeof target.focus === "function") {
          try {
            target.focus({ preventScroll: true });
          } catch (_) {}
        }
      }
    }

    function toggleAddPopover(anchorEl) {
      if (state.openPopover === "add") {
        closePopovers(true);
      } else {
        openAddPopover(anchorEl);
      }
    }

    function setAvailableSources(list) {
      state.availableSources = Array.isArray(list) ? list.map((s, i) => normalizeRef(s, i)) : [];
      if (state.openPopover === "add") {
        updateAddPopoverBody();
      } else if (state.openPopover === "inspect" && state.relinkOpen) {
        updateRelinkList();
      }
    }

    function syncSourceModified(sourceId, update) {
      const id = String(sourceId || "");
      const patch = update && typeof update === "object" ? update : {};
      let matched = false;

      state.refs.forEach((ref) => {
        if (ref.sourceId !== id) return;
        matched = true;
        if (ref.status === "missing" || ref.status === "restricted") return;
        const nextVer = patch.version ? String(patch.version) : bumpVersion(ref.version);
        const nextExcerpt = typeof patch.excerpt === "string" ? patch.excerpt : ref.excerpt;
        ref.status = "stale";
        ref.latestVersion = nextVer;
        ref.reason = "文件有更新";
        ref._pendingUpdate = {
          version: nextVer,
          path: ref.path,
          label: ref.label,
          excerpt: nextExcerpt,
          lineCount: patch.lineCount != null ? patch.lineCount : approxLines(nextExcerpt),
          charCount: patch.charCount != null ? patch.charCount : nextExcerpt.length
        };
      });

      state.availableSources.forEach((src) => {
        if (src.sourceId !== id) return;
        if (patch.version) src.version = String(patch.version);
        if (typeof patch.excerpt === "string") src.excerpt = patch.excerpt;
        src.lineCount = Math.max(1, Math.round(numOr(patch.lineCount, approxLines(src.excerpt))));
        src.charCount = Math.max(0, Math.round(numOr(patch.charCount, src.excerpt.length)));
      });

      if (matched) {
        clearPreflightIfClean();
        renderAll(state.openPopover === "inspect");
        emitChange();
      }
      return matched;
    }

    function syncSourceRenamedOrMoved(sourceId, update) {
      const id = String(sourceId || "");
      const patch = update && typeof update === "object" ? update : {};
      let matched = false;

      state.refs.forEach((ref) => {
        if (ref.sourceId !== id) return;
        matched = true;
        const nextPath = patch.path ? String(patch.path) : ref.path;
        const nextLabel = patch.label ? String(patch.label) : ref.kind === "selection" ? ref.label : basename(nextPath);
        const changedPathOrName = nextPath !== ref.path || nextLabel !== ref.label;
        ref.path = nextPath;
        ref.label = nextLabel;

        const hasVersionBump = Boolean(patch.version && String(patch.version) !== ref.version);
        const shouldMarkStale =
          ref.status !== "missing" &&
          ref.status !== "restricted" &&
          (patch.markStale === true || hasVersionBump || (patch.markStale !== false && changedPathOrName));

        if (shouldMarkStale) {
          const nextVer = patch.version ? String(patch.version) : ref.latestVersion || bumpVersion(ref.version);
          ref.status = "stale";
          ref.latestVersion = nextVer;
          ref.reason = "文件有更新";
          ref._pendingUpdate = Object.assign({}, ref._pendingUpdate || {}, {
            version: nextVer,
            path: nextPath,
            label: nextLabel,
            excerpt: ref._pendingUpdate && typeof ref._pendingUpdate.excerpt === "string"
              ? ref._pendingUpdate.excerpt
              : ref.excerpt
          });
        }
      });

      state.availableSources.forEach((src) => {
        if (src.sourceId !== id) return;
        if (patch.path) src.path = String(patch.path);
        if (patch.label) src.label = String(patch.label);
        if (patch.version) src.version = String(patch.version);
      });

      if (matched) {
        clearPreflightIfClean();
        renderAll(state.openPopover === "inspect");
        emitChange();
      }
      return matched;
    }

    function syncSourceDeleted(sourceId) {
      const id = String(sourceId || "");
      let matched = false;

      state.refs.forEach((ref) => {
        if (ref.sourceId !== id) return;
        matched = true;
        ref.status = "missing";
        ref.permission = "missing";
        ref.reason = "原文件已删除";
      });

      state.availableSources = state.availableSources.filter((src) => src.sourceId !== id);

      if (matched) {
        clearPreflightIfClean();
        renderAll(state.openPopover === "inspect");
        emitChange();
      }
      return matched;
    }

    function syncSourcePermission(sourceId, permission) {
      const id = String(sourceId || "");
      const perm = VALID_PERMISSIONS[permission] ? permission : "readable";
      let matched = false;

      state.refs.forEach((ref) => {
        if (ref.sourceId !== id) return;
        matched = true;
        ref.permission = perm;
        if (perm === "restricted") {
          ref.status = "restricted";
          ref.reason = "无读取权限";
        } else if (perm === "missing") {
          ref.status = "missing";
          ref.reason = "引用失效";
        } else {
          ref.status = ref._pendingUpdate ? "stale" : "synced";
          ref.reason = ref._pendingUpdate ? "文件有更新" : "";
        }
      });

      state.availableSources.forEach((src) => {
        if (src.sourceId !== id) return;
        src.permission = perm;
        src.status = perm === "readable" ? "synced" : perm;
      });

      if (matched) {
        clearPreflightIfClean();
        renderAll(state.openPopover === "inspect");
        emitChange();
      }
      return matched;
    }

    async function resolveForSubmit(submitContext) {
      const validRefs = [];
      const issues = [];
      let statusChanged = false;

      for (let i = 0; i < state.refs.length; i += 1) {
        const ref = state.refs[i];
        const prevStatus = ref.status;
        const prevPerm = ref.permission;

        if (callbacks.resolveSource) {
          let live = null;
          try {
            live = await Promise.resolve(callbacks.resolveSource(ref.sourceId));
          } catch (err) {
            live = {
              exists: true,
              readable: false,
              reason: err && err.message ? err.message : "无法读取该来源"
            };
          }

          if (destroyed) {
            return { ok: false, validRefs: [], issues: [] };
          }

          if (!live || live.exists === false) {
            ref.status = "missing";
            ref.permission = "missing";
            ref.reason = (live && live.reason) ? String(live.reason) : "原文件已删除或不存在";
          } else if (live.readable === false) {
            ref.status = "restricted";
            ref.permission = "restricted";
            ref.reason = live.reason ? String(live.reason) : "当前无读取权限";
          } else {
            const liveVersion = live.version ? String(live.version) : ref.version;
            const hasVersionChange = Boolean(live.version && liveVersion !== ref.version);
            const hasExcerptChange = typeof live.excerpt === "string" && live.excerpt !== ref.excerpt;
            const hasPathChange = Boolean(live.path && String(live.path) !== ref.path);

            if (hasVersionChange || hasExcerptChange || hasPathChange || ref.status === "stale") {
              ref.permission = "readable";
              ref.status = "stale";
              ref.latestVersion = hasVersionChange ? liveVersion : ref.latestVersion || bumpVersion(ref.version);
              ref.reason = "文件有更新";
              ref._pendingUpdate = {
                version: ref.latestVersion,
                path: live.path ? String(live.path) : ref.path,
                label: live.label ? String(live.label) : ref.label,
                excerpt: typeof live.excerpt === "string" ? live.excerpt : ref.excerpt,
                lineCount: live.lineCount != null ? live.lineCount : approxLines(typeof live.excerpt === "string" ? live.excerpt : ref.excerpt),
                charCount: live.charCount != null ? live.charCount : (typeof live.excerpt === "string" ? live.excerpt.length : ref.charCount)
              };
            } else {
              ref.permission = "readable";
              ref.status = "synced";
              ref.latestVersion = null;
              ref.reason = "";
              ref._pendingUpdate = null;
            }
          }
        }

        if (ref.status !== prevStatus || ref.permission !== prevPerm) {
          statusChanged = true;
        }

        // Strict guarantee: NEVER place stale, missing, or restricted items into validRefs
        if (ref.status === "synced" && ref.permission === "readable") {
          validRefs.push(toPublicRef(ref));
        } else {
          issues.push({
            sourceId: ref.sourceId,
            label: ref.label,
            path: ref.path,
            status: ref.status,
            permission: ref.permission,
            version: ref.version,
            latestVersion: ref.latestVersion || null,
            reason: ref.reason || STATUS_COPY[ref.status] || "需要处理"
          });
        }
      }

      if (issues.length === 0) {
        state.preflightState = null;
        renderAll(false);
        if (statusChanged) emitChange();
        return { ok: true, validRefs, issues: [] };
      }

      state.preflightState = {
        issues,
        submitContext: submitContext !== undefined ? submitContext : null
      };
      renderAll(state.openPopover === "inspect");
      announce(`发送前检测到 ${issues.length} 项上下文引用需要处理，已保留草稿。`);
      if (statusChanged) emitChange();
      return { ok: false, validRefs, issues };
    }

    function setOptions(patch) {
      if (!patch || typeof patch !== "object") return;
      if (patch.variant === "standalone" || patch.variant === "composer-inline") {
        state.variant = patch.variant;
      }
      if (patch.theme === "auto" || patch.theme === "light" || patch.theme === "dark") {
        state.theme = patch.theme;
      }
      if (patch.maxVisibleChips !== undefined) {
        state.maxVisibleChips = clamp(Math.round(numOr(patch.maxVisibleChips, state.maxVisibleChips)), 1, 12);
      }
      if (patch.showAddButton !== undefined) {
        state.showAddButton = patch.showAddButton === null ? null : Boolean(patch.showAddButton);
      }
      if (typeof patch.showExternalAttachmentsHint === "boolean") {
        state.showExternalAttachmentsHint = patch.showExternalAttachmentsHint;
      }
      if (Array.isArray(patch.localAttachments)) {
        state.localAttachments = patch.localAttachments.map((a) => ({
          id: String((a && a.id) || (a && a.name) || ""),
          name: String((a && a.name) || "本地附件")
        }));
      }
      if (typeof patch.resolveSource === "function" || patch.resolveSource === null) {
        callbacks.resolveSource = patch.resolveSource;
      }
      if (typeof patch.onChange === "function" || patch.onChange === null) callbacks.onChange = patch.onChange;
      if (typeof patch.onRefsChange === "function" || patch.onRefsChange === null) callbacks.onRefsChange = patch.onRefsChange;
      if (typeof patch.onInspect === "function" || patch.onInspect === null) callbacks.onInspect = patch.onInspect;
      if (typeof patch.onOpenSource === "function" || patch.onOpenSource === null) callbacks.onOpenSource = patch.onOpenSource;
      if (typeof patch.onRelink === "function" || patch.onRelink === null) callbacks.onRelink = patch.onRelink;
      if (typeof patch.onPreflightResolve === "function" || patch.onPreflightResolve === null) callbacks.onPreflightResolve = patch.onPreflightResolve;
      if (typeof patch.onPreflightCancel === "function" || patch.onPreflightCancel === null) callbacks.onPreflightCancel = patch.onPreflightCancel;

      renderAll(false);
    }

    /* ------------------------------------------------------------------------
     * EVENT HANDLERS (Clean delegation, IME safe, keyboard accessible)
     * ------------------------------------------------------------------------ */
    function handleRootClick(e) {
      const closeBtn = e.target.closest("[data-ctxp-close]");
      if (closeBtn) {
        closePopovers(true);
        return;
      }

      const openAddBtn = e.target.closest("[data-ctxp-open-add]");
      if (openAddBtn) {
        toggleAddPopover(openAddBtn);
        return;
      }

      const overflowBtn = e.target.closest("[data-ctxp-overflow]");
      if (overflowBtn) {
        lastAnchorEl = overflowBtn;
        lastAnchorMeta = { kind: "overflow" };
        if (state.openPopover === "overflow") {
          closePopovers(true);
        } else {
          state.openPopover = "overflow";
          state.inspectedSourceId = null;
          state.relinkOpen = false;
          renderAll(true);
        }
        return;
      }

      const rmBtn = e.target.closest("[data-ctxp-rm]");
      if (rmBtn) {
        e.stopPropagation();
        removeRef(rmBtn.getAttribute("data-ctxp-rm"));
        return;
      }

      const rmInspBtn = e.target.closest("[data-ctxp-rm-insp]");
      if (rmInspBtn) {
        removeRef(rmInspBtn.getAttribute("data-ctxp-rm-insp"));
        return;
      }

      const inspectBtn = e.target.closest("[data-ctxp-inspect]");
      if (inspectBtn) {
        lastAnchorEl = inspectBtn;
        inspectRef(inspectBtn.getAttribute("data-ctxp-inspect"), false);
        return;
      }

      const preInspectBtn = e.target.closest("[data-ctxp-preflight-inspect]");
      if (preInspectBtn) {
        const sid = preInspectBtn.getAttribute("data-ctxp-preflight-inspect");
        const openRelink = preInspectBtn.getAttribute("data-ctxp-preflight-relink") === "true";
        inspectRef(sid, openRelink);
        return;
      }

      const pickBtn = e.target.closest("[data-ctxp-pick]");
      if (pickBtn) {
        const sid = pickBtn.getAttribute("data-ctxp-pick");
        const item = state.availableSources.find((s) => s.sourceId === sid);
        if (!item || item.permission === "restricted" || item.permission === "missing") return;
        const already = state.refs.some((r) => r.sourceId === sid);
        if (already) removeRef(sid);
        else addRef(item);
        return;
      }

      const scopeBtn = e.target.closest("[data-ctxp-scope]");
      if (scopeBtn && state.inspectedSourceId) {
        const nextScope = scopeBtn.getAttribute("data-ctxp-scope");
        setScope(state.inspectedSourceId, nextScope);
        const restoredScopeBtn = popLayerEl.querySelector(`[data-ctxp-scope="${nextScope}"]`);
        if (restoredScopeBtn) {
          try {
            restoredScopeBtn.focus({ preventScroll: true });
          } catch (_) {}
        }
        return;
      }

      const refreshBtn = e.target.closest("[data-ctxp-refresh]");
      if (refreshBtn) {
        refreshRef(refreshBtn.getAttribute("data-ctxp-refresh"));
        return;
      }

      const relinkTrigger = e.target.closest("[data-ctxp-relink-trigger]");
      if (relinkTrigger && state.inspectedSourceId) {
        const ref = state.refs.find((r) => r.sourceId === state.inspectedSourceId);
        if (ref && callbacks.onRelink) {
          const handled = callbacks.onRelink(toPublicRef(ref), {
            relink: (nextItem) => relinkRef(ref.sourceId, nextItem),
            close: () => closePopovers(true)
          });
          if (handled === true) return;
        }
        state.relinkOpen = !state.relinkOpen;
        state.relinkQuery = "";
        renderAll(true);
        return;
      }

      const relinkPick = e.target.closest("[data-ctxp-relink-pick]");
      if (relinkPick && state.inspectedSourceId) {
        relinkRef(state.inspectedSourceId, relinkPick.getAttribute("data-ctxp-relink-pick"));
        return;
      }

      const openSrcBtn = e.target.closest("[data-ctxp-open-src]");
      if (openSrcBtn && callbacks.onOpenSource) {
        const sid = openSrcBtn.getAttribute("data-ctxp-open-src");
        const ref = state.refs.find((r) => r.sourceId === sid);
        if (ref) callbacks.onOpenSource(toPublicRef(ref));
        closePopovers(false);
        return;
      }

      const preActBtn = e.target.closest("[data-ctxp-preflight-act]");
      if (preActBtn && state.preflightState) {
        const act = preActBtn.getAttribute("data-ctxp-preflight-act");
        const submitCtx = state.preflightState.submitContext;

        if (act === "cancel") {
          const cancelledIssues = state.preflightState.issues.slice();
          state.preflightState = null;
          renderPreflight();
          announce("已取消本次发送校验，当前草稿与引用保持不变。");
          if (callbacks.onPreflightCancel) {
            callbacks.onPreflightCancel({ issues: cancelledIssues, submitContext: submitCtx });
          }
          return;
        }

        if (act === "refresh-all") {
          Promise.resolve(refreshAllStale()).then(() => {
            if (destroyed) return;
            const remaining = getIssuesList();
            if (!remaining.length) {
              state.preflightState = null;
              renderAll(false);
              if (callbacks.onPreflightResolve) {
                callbacks.onPreflightResolve({
                  action: "refresh-all",
                  ok: true,
                  validRefs: getPublicRefs(),
                  removedSourceIds: [],
                  submitContext: submitCtx
                });
              }
            } else {
              state.preflightState = { issues: remaining, submitContext: submitCtx };
              renderPreflight();
              announce(`已更新过期的引用，仍有 ${remaining.length} 项失效引用待处理。`);
            }
          });
          return;
        }

        if (act === "remove-invalid") {
          const removedIds = [];
          state.refs = state.refs.filter((r) => {
            const valid = r.status === "synced" && r.permission === "readable";
            if (!valid) removedIds.push(r.sourceId);
            return valid;
          });
          if (state.inspectedSourceId && removedIds.indexOf(state.inspectedSourceId) !== -1) {
            state.inspectedSourceId = null;
            if (state.openPopover === "inspect") state.openPopover = null;
          }
          state.preflightState = null;
          renderAll(false);
          emitChange();
          announce(`已移除 ${removedIds.length} 项不可用引用并继续。`);
          if (callbacks.onPreflightResolve) {
            callbacks.onPreflightResolve({
              action: "remove-invalid",
              ok: true,
              validRefs: getPublicRefs(),
              removedSourceIds: removedIds,
              submitContext: submitCtx
            });
          }
        }
      }
    }

    function handleRootMouseOver(e) {
      if (state.openPopover !== "add") return;
      const opt = e.target.closest("[data-ctxp-idx]");
      if (!opt) return;
      const idx = Number(opt.getAttribute("data-ctxp-idx"));
      if (Number.isFinite(idx) && idx !== state.addHighlight) {
        state.addHighlight = idx;
        updateAddPopoverBody();
      }
    }

    function handleRootKeyDown(e) {
      if (state.openPopover === "add") {
        const { ordered } = getGroupedCatalog(state.addQuery);
        if (e.key === "ArrowDown" && ordered.length) {
          e.preventDefault();
          state.addHighlight = (state.addHighlight + 1) % ordered.length;
          updateAddPopoverBody();
        } else if (e.key === "ArrowUp" && ordered.length) {
          e.preventDefault();
          state.addHighlight = (state.addHighlight - 1 + ordered.length) % ordered.length;
          updateAddPopoverBody();
        } else if (e.key === "Enter" && ordered.length) {
          if (isComposing || e.isComposing || e.keyCode === 229 || Date.now() - lastCompositionEndAt < 40) {
            return;
          }
          e.preventDefault();
          const chosen = ordered[state.addHighlight];
          if (chosen && chosen.permission !== "restricted" && chosen.permission !== "missing") {
            const already = state.refs.some((r) => r.sourceId === chosen.sourceId);
            if (already) removeRef(chosen.sourceId);
            else addRef(chosen);
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          closePopovers(true);
        }
        return;
      }

      if ((state.openPopover === "inspect" || state.openPopover === "overflow") && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        closePopovers(true);
      }
    }

    function handleDocumentKeyDown(e) {
      if (e.key !== "Escape" || !state.openPopover) return;
      e.preventDefault();
      e.stopPropagation();
      closePopovers(true);
    }

    function handleDocumentPointerDown(e) {
      if (!state.openPopover) return;
      if (rootEl.contains(e.target)) return;
      if (lastAnchorEl && lastAnchorEl.contains && lastAnchorEl.contains(e.target)) return;
      closePopovers(false);
    }

    function handleWindowResize() {
      if (!state.openPopover) return;
      const popEl = popLayerEl.querySelector("[data-ctxp-popover]");
      if (popEl) positionPopover(popEl, lastAnchorEl);
    }

    rootEl.addEventListener("click", handleRootClick);
    rootEl.addEventListener("mouseover", handleRootMouseOver);
    rootEl.addEventListener("keydown", handleRootKeyDown);
    document.addEventListener("keydown", handleDocumentKeyDown);
    document.addEventListener("pointerdown", handleDocumentPointerDown);
    global.addEventListener("resize", handleWindowResize);

    renderAll(false);

    return {
      addRef,
      removeRef,
      refreshRef,
      refreshAllStale,
      relinkRef,
      setScope,
      inspectRef,
      openAddPopover,
      closePopovers,
      toggleAddPopover,
      setAvailableSources,
      syncSourceModified,
      syncSourceRenamedOrMoved,
      syncSourceDeleted,
      syncSourcePermission,
      resolveForSubmit,
      getRefs: getPublicRefs,
      getSnapshot: buildSnapshot,
      setOptions,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        rootEl.removeEventListener("click", handleRootClick);
        rootEl.removeEventListener("mouseover", handleRootMouseOver);
        rootEl.removeEventListener("keydown", handleRootKeyDown);
        document.removeEventListener("keydown", handleDocumentKeyDown);
        document.removeEventListener("pointerdown", handleDocumentPointerDown);
        global.removeEventListener("resize", handleWindowResize);
        container.innerHTML = "";
      }
    };
  }

  global.MotionLabAIContextPicker = {
    VERSION: "1.0.0",
    create: createAIContextPicker
  };

  /* ==========================================================================
   * SAMPLE WORKSPACE DATA FOR MOTION LAB PREVIEW, GALLERY & IN-CONTEXT DEMOS
   * ========================================================================== */
  function buildSampleCatalog() {
    return [
      {
        sourceId: "node-surface-spec",
        version: "v1",
        path: "specs/surface-hierarchy.md",
        label: "surface-hierarchy.md",
        kind: "spec",
        scope: "session",
        group: "specs",
        groupLabel: "项目规范",
        permission: "readable",
        status: "synced",
        lineCount: 16,
        charCount: 342,
        excerpt: "# 表面层级与容器收敛\n1. 主内容区直接落在画布表面，避免嵌套灰框。\n2. 仅瞬态浮层使用阴影，常规分隔统一采用 1px 细线。\n3. 异常提示保留用户草稿，并提供明确恢复入口。"
      },
      {
        sourceId: "node-composer-api",
        version: "v2",
        path: "src/components/composer-bridge.ts",
        label: "composer-bridge.ts",
        kind: "file",
        scope: "once",
        group: "files",
        groupLabel: "项目文件与笔记",
        permission: "readable",
        status: "synced",
        lineCount: 22,
        charCount: 498,
        excerpt: "export async function submitWithContext(draft: string, picker: ContextPicker) {\n  const check = await picker.resolveForSubmit({ draft });\n  if (!check.ok) return { halted: true, issues: check.issues };\n  return sendPrompt({ draft, refs: check.validRefs });\n}"
      },
      {
        sourceId: "node-sel-retry",
        version: "v1",
        path: "specs/error-recovery.md#L28-L36",
        label: "选区 · 提交前校验边界",
        kind: "selection",
        scope: "once",
        group: "current",
        groupLabel: "当前文件与选区",
        permission: "readable",
        status: "synced",
        lineCount: 6,
        charCount: 138,
        excerpt: "当引用源被修改、删除或取消权限时，提交动作必须中断并展示问题清单，不得静默发送旧内容，且完整保留当前输入草稿。"
      },
      {
        sourceId: "node-release-notes",
        version: "v1",
        path: "notes/wave8c-checklist.md",
        label: "wave8c-checklist.md",
        kind: "note",
        scope: "once",
        group: "files",
        groupLabel: "项目文件与笔记",
        permission: "readable",
        status: "synced",
        lineCount: 12,
        charCount: 246,
        excerpt: "- 检查明暗主题下状态徽标对比度 >= 4.5:1\n- 验证中文输入法拼音组词期间不丢失搜索框焦点\n- 确认本地上传附件与项目引用不重复展示"
      },
      {
        sourceId: "node-tokens-dark",
        version: "v3",
        path: "tokens/obsidian-palette.json",
        label: "obsidian-palette.json",
        kind: "spec",
        scope: "session",
        group: "specs",
        groupLabel: "项目规范",
        permission: "readable",
        status: "synced",
        lineCount: 14,
        charCount: 288,
        excerpt: "{\n  \"surface\": \"#171a22\",\n  \"border\": \"rgba(255, 255, 255, 0.11)\",\n  \"warn\": \"#f5b041\",\n  \"error\": \"#f87171\"\n}"
      },
      {
        sourceId: "node-private-env",
        version: "v1",
        path: "config/secrets.local.env",
        label: "secrets.local.env",
        kind: "file",
        scope: "once",
        group: "files",
        groupLabel: "项目文件与笔记",
        permission: "restricted",
        status: "restricted",
        lineCount: 8,
        charCount: 180,
        excerpt: ""
      }
    ];
  }

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (Component 30)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildWorkbench(container, ctx, opts) {
    const isGallery = Boolean(opts && opts.gallery);
    const initParams = (ctx && ctx.params) || {};

    let demoScenario = isGallery ? "mixed" : (initParams.demoScenario || "mixed");
    let maxVisibleChips = clamp(Math.round(numOr(initParams.maxVisibleChips, 2)), 1, 5);
    let variant = isGallery ? "standalone" : (initParams.variant === "composer-inline" ? "composer-inline" : "standalone");
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";

    // Live mock host store for realistic resolveSource() verification
    let hostStore = new Map();
    let sampleDraft = "请结合已引用的表面规范与桥接代码，核查提交前校验的边界行为。";

    function resetHostStore() {
      hostStore = new Map();
      buildSampleCatalog().forEach((item) => {
        hostStore.set(item.sourceId, {
          exists: true,
          readable: item.permission === "readable",
          version: item.version,
          path: item.path,
          label: item.label,
          excerpt: item.excerpt,
          lineCount: item.lineCount,
          charCount: item.charCount
        });
      });
    }

    resetHostStore();

    const stage = document.createElement("div");
    stage.className = `ctxp-stage${isGallery ? " is-gallery" : ""}`;
    if (theme === "light" || theme === "dark") {
      stage.setAttribute("data-ml-theme", theme);
    }

    stage.innerHTML = isGallery
      ? `
        <div class="ctxp-stage-canvas">
          <div class="ctxp-stage-head">
            <span class="ctxp-stage-eyebrow">项目上下文治理 · 点击标签可检查内容</span>
            <button type="button" class="ctxp-sim-btn" data-sim="stale">模拟更新</button>
          </div>
          <div data-picker-mount></div>
        </div>
      `
      : `
        <div class="ctxp-stage-head">
          <span class="ctxp-stage-eyebrow">AI 上下文作用域管理、内容检查与失效恢复</span>
          <div class="ctxp-sim-bar">
            <button type="button" class="ctxp-sim-btn" data-sim="stale">模拟文件有更新</button>
            <button type="button" class="ctxp-sim-btn" data-sim="delete">模拟文件删除</button>
            <button type="button" class="ctxp-sim-btn" data-sim="restrict">模拟无读取权限</button>
            <button type="button" class="ctxp-sim-btn is-primary" data-sim="submit">测试发送前校验</button>
          </div>
        </div>
        <div class="ctxp-stage-canvas">
          <p class="ctxp-stage-note">点击任意引用芯片可检查 <strong>AI 将读取的内容</strong> 与切换 <strong>引用方式</strong>；超出展示上限时自动折叠为「另 N 项」并提示隐藏项状态。</p>
          <div data-picker-mount></div>
          <div class="ctxp-stage-log" data-stage-log>就绪：可点击标签检查内容，或使用上方按钮模拟源文件变更并触发 resolveForSubmit() 校验。</div>
        </div>
      `;

    container.innerHTML = "";
    container.appendChild(stage);

    const mountEl = stage.querySelector("[data-picker-mount]");
    const logEl = stage.querySelector("[data-stage-log]");

    function setLog(htmlText) {
      if (logEl) logEl.innerHTML = htmlText;
    }

    const picker = createAIContextPicker(mountEl, {
      variant,
      theme,
      maxVisibleChips,
      showExternalAttachmentsHint: !isGallery,
      localAttachments: !isGallery ? [{ id: "att-1", name: "checkout-flow.png" }] : [],
      availableSources: buildSampleCatalog(),
      resolveSource(sourceId) {
        const rec = hostStore.get(sourceId);
        if (!rec) return { exists: false, readable: false };
        return Object.assign({}, rec);
      },
      onChange(snap) {
        if (ctx && typeof ctx.emitState === "function") {
          ctx.emitState(`${snap.refCount} refs · ${snap.issueCount} issues · ${snap.variant}`);
        }
      },
      onPreflightResolve(res) {
        setLog(`<strong>校验已通过（${esc(res.action)}）</strong>：携带 ${res.validRefs.length} 项有效引用继续发送，草稿「${esc(sampleDraft.slice(0, 22))}…」完整保留。`);
      },
      onPreflightCancel() {
        setLog(`<strong>已取消发送</strong>：草稿与全部引用原样保留，可逐项检查后再提交。`);
      }
    });

    function loadScenario(name) {
      demoScenario = name;
      resetHostStore();
      picker.closePopovers(false);
      picker.setAvailableSources(buildSampleCatalog());

      // Clear existing refs cleanly
      picker.getRefs().forEach((r) => picker.removeRef(r.sourceId));
      const cat = buildSampleCatalog();

      if (name === "synced") {
        picker.addRef(cat[0]);
        picker.addRef(cat[1]);
        picker.addRef(cat[2]);
        setLog("场景：全部 3 项引用均已同步（包含持续引用规范、代码文件与当前选区）。");
      } else if (name === "stale") {
        picker.addRef(cat[0]);
        picker.addRef(cat[1]);
        picker.addRef(cat[3]);
        const updatedExcerpt = "# 表面层级与容器收敛（v2 更新）\n1. 主内容区直接落在画布表面，禁止双层卡片套框。\n2. 仅瞬态浮层使用阴影，常规分隔统一采用 1px 细线。\n3. 发送前由宿主 resolveSource() 实时校验版本。";
        hostStore.set("node-surface-spec", Object.assign({}, hostStore.get("node-surface-spec"), {
          version: "v2",
          excerpt: updatedExcerpt,
          lineCount: 18,
          charCount: 392
        }));
        picker.syncSourceModified("node-surface-spec", {
          version: "v2",
          excerpt: updatedExcerpt,
          lineCount: 18,
          charCount: 392
        });
        setLog("场景：<code>surface-hierarchy.md</code> 有新版本 <code>v2</code>，可点击芯片查看内容并点「更新引用」，或直接点击「测试发送前校验」。");
      } else if (name === "broken") {
        picker.addRef(cat[0]);
        picker.addRef(cat[1]);
        picker.addRef(cat[3]);
        hostStore.set("node-composer-api", { exists: false, readable: false });
        picker.syncSourceDeleted("node-composer-api");
        hostStore.set("node-release-notes", Object.assign({}, hostStore.get("node-release-notes"), { readable: false }));
        picker.syncSourcePermission("node-release-notes", "restricted");
        setLog("场景：存在 1 项「引用失效」与 1 项「无读取权限」，点击芯片可「重新选择文件」替换同槽位，或触发「测试发送前校验」。");
      } else if (name === "empty") {
        setLog("场景：空上下文状态。点击「+ 添加上下文」打开支持中文输入法安全的搜索选择浮层。");
      } else {
        // mixed (default): 4 heterogeneous refs so maxVisibleChips=2 shows "另 2 项" + amber dot
        picker.addRef(cat[0]);
        picker.addRef(cat[1]);
        picker.addRef(cat[2]);
        picker.addRef(cat[3]);
        const updatedNotes = "- 检查明暗主题下状态徽标对比度 >= 4.5:1\n- 验证中文输入法拼音组词期间不丢失搜索框焦点\n- 确认本地上传附件与项目引用不重复展示\n- 新增：resolveForSubmit 实时校验通过";
        hostStore.set("node-release-notes", Object.assign({}, hostStore.get("node-release-notes"), {
          version: "v2",
          excerpt: updatedNotes,
          lineCount: 15,
          charCount: 294
        }));
        picker.syncSourceModified("node-release-notes", {
          version: "v2",
          excerpt: updatedNotes,
          lineCount: 15,
          charCount: 294
        });
        setLog("场景：4 项异构引用（默认展示前 2 项 +「另 2 项」收纳胶囊），隐藏项中 <code>wave8c-checklist.md</code> 有更新，收纳胶囊显示琥珀圆点提醒。");
      }
    }

    stage.addEventListener("click", (e) => {
      const simBtn = e.target.closest("[data-sim]");
      if (!simBtn) return;
      const act = simBtn.getAttribute("data-sim");
      const currentRefs = picker.getRefs();

      if (act === "stale") {
        const target = currentRefs.find((r) => r.status === "synced") || currentRefs[0];
        if (!target) {
          setLog("当前无引用可模拟更新，请先通过「+ 添加上下文」添加来源。");
          return;
        }
        const nextVer = bumpVersion(target.version);
        const nextExcerpt = `${target.excerpt}\n// [${nextVer}] 宿主工作区刚刚保存了最新修订段落`;
        const prevRec = hostStore.get(target.sourceId) || {};
        hostStore.set(target.sourceId, Object.assign({}, prevRec, {
          exists: true,
          readable: true,
          version: nextVer,
          excerpt: nextExcerpt,
          lineCount: target.lineCount + 2,
          charCount: nextExcerpt.length
        }));
        picker.syncSourceModified(target.sourceId, {
          version: nextVer,
          excerpt: nextExcerpt,
          lineCount: target.lineCount + 2,
          charCount: nextExcerpt.length
        });
        setLog(`已同步宿主修改：<code>${esc(target.label)}</code> 标为「文件有更新」（<code>${esc(target.version)} → ${esc(nextVer)}</code>）。`);
      } else if (act === "delete") {
        const target = currentRefs.find((r) => r.status !== "missing") || currentRefs[0];
        if (!target) {
          setLog("当前无引用可模拟删除。");
          return;
        }
        hostStore.set(target.sourceId, { exists: false, readable: false });
        picker.syncSourceDeleted(target.sourceId);
        setLog(`已同步宿主删除：<code>${esc(target.label)}</code> 标为「引用失效」，点击芯片可「重新选择文件」或「移除引用」。`);
      } else if (act === "restrict") {
        const target = currentRefs.find((r) => r.status !== "restricted" && r.status !== "missing") || currentRefs[0];
        if (!target) {
          setLog("当前无引用可模拟权限受限。");
          return;
        }
        const prevRec = hostStore.get(target.sourceId) || {};
        hostStore.set(target.sourceId, Object.assign({}, prevRec, { exists: true, readable: false }));
        picker.syncSourcePermission(target.sourceId, "restricted");
        setLog(`已同步权限变更：<code>${esc(target.label)}</code> 标为「无读取权限」，发送前校验会自动拦截。`);
      } else if (act === "submit") {
        picker.resolveForSubmit({ draft: sampleDraft }).then((res) => {
          if (res.ok) {
            setLog(`<strong>resolveForSubmit() 通过</strong>：共 ${res.validRefs.length} 项有效引用已核对为最新可读版本，可安全提交。`);
          } else {
            setLog(`<strong>resolveForSubmit() 已拦截</strong>：发现 ${res.issues.length} 项问题引用，有效上下文仅保留 ${res.validRefs.length} 项；已在下方弹出内联发前处理条并保留草稿。`);
          }
        });
      }
    });

    loadScenario(demoScenario);

    return {
      getStateSummary() {
        const s = picker.getSnapshot();
        return `${s.refCount} refs · ${s.issueCount} issues · ${s.variant}`;
      },
      setParam(key, val) {
        if (key === "demoScenario" && !isGallery) {
          loadScenario(String(val || "mixed"));
        } else if (key === "maxVisibleChips") {
          maxVisibleChips = clamp(Math.round(numOr(val, 2)), 1, 5);
          picker.setOptions({ maxVisibleChips });
        } else if (key === "variant" && !isGallery) {
          variant = val === "composer-inline" ? "composer-inline" : "standalone";
          picker.setOptions({ variant });
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          if (theme === "auto") stage.removeAttribute("data-ml-theme");
          else stage.setAttribute("data-ml-theme", theme);
          picker.setOptions({ theme });
        }
      },
      reset() {
        demoScenario = "mixed";
        maxVisibleChips = 2;
        variant = "standalone";
        theme = "auto";
        stage.removeAttribute("data-ml-theme");
        picker.setOptions({ variant, maxVisibleChips, theme });
        loadScenario("mixed");
      },
      destroy() {
        picker.destroy();
      }
    };
  }

  function buildContextWorkspace(container, ctx) {
    const initParams = (ctx && ctx.params) || {};
    let demoScenario = typeof initParams.demoScenario === "string" && initParams.demoScenario ? initParams.demoScenario : "mixed";
    let variant = "composer-inline";
    let maxVisibleChips = clamp(Math.round(numOr(initParams.maxVisibleChips, 2)), 1, 5);
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";

    const hostStore = new Map();
    function resetHostStore() {
      hostStore.clear();
      buildSampleCatalog().forEach((item) => {
        hostStore.set(item.sourceId, {
          exists: true,
          readable: item.permission === "readable",
          version: item.version,
          path: item.path,
          label: item.label,
          excerpt: item.excerpt,
          lineCount: item.lineCount,
          charCount: item.charCount
        });
      });
    }
    resetHostStore();

    let localUploads = [{ id: "up-shot-1", name: "composer-spacing.png" }];
    let docVersion = 1;

    const shell = document.createElement("div");
    shell.className = "ctxp-ctx-shell";
    if (theme === "light" || theme === "dark") {
      shell.setAttribute("data-ml-theme", theme);
    }

    shell.innerHTML = `
      <div class="ctxp-ctx-top">
        <span class="ctxp-ctx-crumb">Kuro Studio / specs/surface-hierarchy.md</span>
        <div class="ctxp-sim-bar">
          <button type="button" class="ctxp-sim-btn" data-ctx-edit-doc>编辑当前规范</button>
          <button type="button" class="ctxp-sim-btn" data-ctx-del-ref>删除桥接文件</button>
        </div>
      </div>
      <div class="ctxp-ctx-doc">
        <h3 class="ctxp-ctx-doc-title">表面层级与容器收敛（当前打开文档 · <span data-ctx-doc-ver>v1</span>）</h3>
        <p class="ctxp-ctx-doc-excerpt">统一输入壳顶部直接承载 <code>variant: "composer-inline"</code> 的 AI Context Picker：无额外外框、无冗余遥测行，底栏 <code>@ 引用上下文</code> 按钮可锚定打开添加弹窗；本地上传附件留在输入区自有附件行，绝不重复展示。</p>
      </div>
      <div class="ctxp-ctx-reply" data-ctx-reply hidden></div>
      <div class="ctxp-ctx-dock">
        <div class="ctxp-composer-vessel">
          <div data-ctx-picker-slot></div>
          <div class="ctxp-composer-local-row" data-ctx-local-row></div>
          <textarea class="ctxp-composer-input" data-ctx-textarea rows="2" placeholder="输入修订需求，或点击下方 @ 添加项目上下文…">请对照 surface-hierarchy.md 审查底部输入壳的边界留白与校验交互。</textarea>
          <div class="ctxp-composer-bar">
            <div class="ctxp-composer-tools">
              <button type="button" class="ctxp-composer-ghost" data-ctx-at-btn aria-haspopup="dialog">@ 引用上下文</button>
              <button type="button" class="ctxp-composer-ghost" data-ctx-toggle-local>切换本地附件</button>
            </div>
            <button type="button" class="ctxp-composer-send" data-ctx-send>发送校验</button>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = "";
    container.appendChild(shell);

    const pickerSlot = shell.querySelector("[data-ctx-picker-slot]");
    const localRow = shell.querySelector("[data-ctx-local-row]");
    const textarea = shell.querySelector("[data-ctx-textarea]");
    const atBtn = shell.querySelector("[data-ctx-at-btn]");
    const replyEl = shell.querySelector("[data-ctx-reply]");
    const docVerEl = shell.querySelector("[data-ctx-doc-ver]");

    function renderLocalRow() {
      if (!localUploads.length) {
        localRow.hidden = true;
        localRow.innerHTML = "";
        return;
      }
      localRow.hidden = false;
      localRow.innerHTML = localUploads.map((u) => `
        <span class="ctxp-local-chip">
          ${iconSvg("clip")}
          <span>本地附件：${esc(u.name)}</span>
          <button type="button" class="ctxp-local-chip-rm" data-rm-local="${esc(u.id)}" aria-label="移除本地附件 ${esc(u.name)}">${iconSvg("close")}</button>
        </span>
      `).join("");
    }

    function showReply(text) {
      replyEl.hidden = false;
      replyEl.innerHTML = text;
    }

    const cat = buildSampleCatalog();
    const picker = createAIContextPicker(pickerSlot, {
      variant,
      theme,
      maxVisibleChips,
      showExternalAttachmentsHint: false,
      localAttachments: localUploads,
      availableSources: cat,
      initialRefs: [],
      resolveSource(sourceId) {
        const rec = hostStore.get(sourceId);
        return rec ? Object.assign({}, rec) : { exists: false, readable: false };
      },
      onChange(snap) {
        if (ctx && typeof ctx.emitState === "function") {
          const modeLbl = variant === "standalone" ? "standalone" : "inline";
          ctx.emitState(`${modeLbl} · ${snap.refCount} refs · ${snap.issueCount} issues`);
        }
      },
      onPreflightResolve(res) {
        const names = res.validRefs.map((r) => `<code>${esc(r.label)}</code>（${esc(r.version)}）`).join("、") || "无项目引用";
        showReply(`<strong>已发送（经发前处理）</strong>：草稿完整保留，已携带有效引用 ${names}。`);
      },
      onPreflightCancel() {
        showReply("<strong>已取消本次发送</strong>：输入草稿与所有上下文引用均未丢失。");
      }
    });

    function loadContextScenario(name, opts) {
      const silent = Boolean(opts && opts.silent);
      demoScenario = String(name || "mixed");
      docVersion = 1;
      docVerEl.textContent = "v1";
      resetHostStore();
      picker.closePopovers(false);
      const fresh = buildSampleCatalog();
      picker.setAvailableSources(fresh);
      picker.getRefs().forEach((r) => picker.removeRef(r.sourceId));

      if (demoScenario === "synced") {
        picker.addRef(fresh[0]);
        picker.addRef(fresh[1]);
        picker.addRef(fresh[2]);
        if (!silent) {
          showReply("场景切换：<strong>全部已同步</strong> — 当前 3 项上下文引用均与宿主文件版本一致。");
        }
      } else if (demoScenario === "stale") {
        picker.addRef(fresh[0]);
        picker.addRef(fresh[1]);
        picker.addRef(fresh[3]);
        docVersion = 2;
        docVerEl.textContent = "v2";
        const updatedExcerpt = "# 表面层级与容器收敛（v2 更新）\n1. 主内容区直接落在画布表面，禁止双层卡片套框。\n2. 仅瞬态浮层使用阴影，常规分隔统一采用 1px 细线。\n3. 发送前由宿主 resolveSource() 实时校验版本。";
        hostStore.set("node-surface-spec", Object.assign({}, hostStore.get("node-surface-spec"), {
          version: "v2",
          excerpt: updatedExcerpt,
          lineCount: 18,
          charCount: 392
        }));
        picker.syncSourceModified("node-surface-spec", {
          version: "v2",
          excerpt: updatedExcerpt,
          lineCount: 18,
          charCount: 392
        });
        if (!silent) {
          showReply("场景切换：<strong>文件有更新</strong> — <code>surface-hierarchy.md</code> 已更新至 <code>v2</code>，可点击引用芯片更新或直接发送校验。");
        }
      } else if (demoScenario === "broken") {
        picker.addRef(fresh[0]);
        picker.addRef(fresh[1]);
        picker.addRef(fresh[3]);
        hostStore.set("node-composer-api", { exists: false, readable: false });
        picker.syncSourceDeleted("node-composer-api");
        hostStore.set("node-release-notes", Object.assign({}, hostStore.get("node-release-notes"), { readable: false }));
        picker.syncSourcePermission("node-release-notes", "restricted");
        if (!silent) {
          showReply("场景切换：<strong>引用失效与无权限</strong> — <code>composer-bridge.ts</code> 已失效且 <code>wave8c-checklist.md</code> 无读取权限，点击「发送校验」可体验发前拦截。");
        }
      } else if (demoScenario === "empty") {
        if (!silent) {
          showReply("场景切换：<strong>空状态</strong> — 当前无项目引用，可点击下方「@ 引用上下文」添加来源。");
        }
      } else {
        picker.addRef(fresh[0]);
        picker.addRef(fresh[1]);
        picker.addRef(fresh[2]);
        picker.addRef(fresh[3]);
        const updatedNotes = "- 检查明暗主题下状态徽标对比度 >= 4.5:1\n- 验证中文输入法拼音组词期间不丢失搜索框焦点\n- 确认本地上传附件与项目引用不重复展示\n- 新增：resolveForSubmit 实时校验通过";
        hostStore.set("node-release-notes", Object.assign({}, hostStore.get("node-release-notes"), {
          version: "v2",
          excerpt: updatedNotes,
          lineCount: 15,
          charCount: 294
        }));
        picker.syncSourceModified("node-release-notes", {
          version: "v2",
          excerpt: updatedNotes,
          lineCount: 15,
          charCount: 294
        });
        if (!silent) {
          showReply("场景切换：<strong>异构引用</strong> — 已载入 4 项上下文（含隐藏项更新提醒），点击「另 N 项」可展开查看。");
        }
      }
      if (silent) replyEl.hidden = true;
    }

    loadContextScenario(demoScenario, { silent: true });

    shell.addEventListener("click", (e) => {
      if (e.target.closest("[data-ctx-at-btn]")) {
        picker.toggleAddPopover(atBtn);
        return;
      }
      if (e.target.closest("[data-ctx-toggle-local]")) {
        if (localUploads.length) localUploads = [];
        else localUploads = [{ id: "up-shot-1", name: "composer-spacing.png" }];
        picker.setOptions({ localAttachments: localUploads });
        renderLocalRow();
        return;
      }
      const rmLocal = e.target.closest("[data-rm-local]");
      if (rmLocal) {
        const lid = rmLocal.getAttribute("data-rm-local");
        localUploads = localUploads.filter((u) => u.id !== lid);
        picker.setOptions({ localAttachments: localUploads });
        renderLocalRow();
        return;
      }
      if (e.target.closest("[data-ctx-edit-doc]")) {
        docVersion += 1;
        const nextVer = `v${docVersion}`;
        docVerEl.textContent = nextVer;
        const prev = hostStore.get("node-surface-spec");
        const nextExcerpt = `${prev.excerpt}\n${docVersion + 2}. 修订 ${nextVer}：输入区顶栏上下文芯片超限时统一收拢至「另 N 项」。`;
        hostStore.set("node-surface-spec", Object.assign({}, prev, {
          version: nextVer,
          excerpt: nextExcerpt,
          lineCount: prev.lineCount + 1,
          charCount: nextExcerpt.length
        }));
        picker.syncSourceModified("node-surface-spec", {
          version: nextVer,
          excerpt: nextExcerpt,
          lineCount: prev.lineCount + 1,
          charCount: nextExcerpt.length
        });
        showReply(`已编辑当前规范至 <code>${esc(nextVer)}</code>，顶部引用已自动标为「文件有更新」。`);
        return;
      }
      if (e.target.closest("[data-ctx-del-ref]")) {
        hostStore.set("node-composer-api", { exists: false, readable: false });
        picker.syncSourceDeleted("node-composer-api");
        showReply("已模拟删除 <code>composer-bridge.ts</code>，引用已标为「引用失效」，点击「发送校验」可体验发前拦截。");
        return;
      }
      if (e.target.closest("[data-ctx-send]")) {
        const draft = textarea.value.trim();
        picker.resolveForSubmit({ draft }).then((res) => {
          if (res.ok) {
            const names = res.validRefs.map((r) => `<code>${esc(r.label)}</code>（${esc(r.version)}）`).join("、") || "无项目引用";
            showReply(`<strong>发送校验通过</strong>：已附带 ${res.validRefs.length} 项有效引用（${names}）与 ${localUploads.length} 项本地附件（互不重复）。`);
          } else {
            showReply(`<strong>发送前拦截</strong>：存在 ${res.issues.length} 项待处理引用，已在输入壳内展开处理条，草稿完整保留。`);
          }
        });
      }
    });

    renderLocalRow();

    return {
      getStateSummary() {
        const s = picker.getSnapshot();
        const modeLbl = variant === "standalone" ? "standalone" : "inline";
        return `${modeLbl} · ${s.refCount} refs · ${s.issueCount} issues`;
      },
      setParam(key, val) {
        if (key === "demoScenario") {
          loadContextScenario(String(val || "mixed"), { silent: false });
        } else if (key === "variant") {
          variant = val === "standalone" ? "standalone" : "composer-inline";
          picker.setOptions({ variant });
          if (ctx && typeof ctx.emitState === "function") {
            const s = picker.getSnapshot();
            ctx.emitState(`${variant === "standalone" ? "standalone" : "inline"} · ${s.refCount} refs · ${s.issueCount} issues`);
          }
        } else if (key === "maxVisibleChips") {
          maxVisibleChips = clamp(Math.round(numOr(val, 2)), 1, 5);
          picker.setOptions({ maxVisibleChips });
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          if (theme === "auto") shell.removeAttribute("data-ml-theme");
          else shell.setAttribute("data-ml-theme", theme);
          picker.setOptions({ theme });
        }
      },
      reset() {
        demoScenario = "mixed";
        variant = "composer-inline";
        maxVisibleChips = 2;
        theme = "auto";
        shell.removeAttribute("data-ml-theme");
        localUploads = [{ id: "up-shot-1", name: "composer-spacing.png" }];
        renderLocalRow();
        picker.setOptions({ variant, maxVisibleChips, theme, localAttachments: localUploads });
        loadContextScenario("mixed", { silent: true });
      },
      destroy() {
        picker.destroy();
      }
    };
  }

  reg.register({
    id: "ai-context-picker",
    title: "AI Context Picker",
    category: "AI Interface",
    version: "1.0.0",
    sourceFile: "assets/js/components/ai-context-picker.js",
    tagline: "AI context scope governance, content inspection, and invalid-reference recovery controller with immutable sourceId tracking, honest session vs single-turn scopes, smart multi-chip collapse, IME-safe search, and pre-submit host verification.",
    triggers: "Click ref chip to inspect · Click + 添加上下文 or host @ button · Click 另 N 项 overflow capsule · Switch 引用方式 · Run resolveForSubmit() guard · ArrowUp/ArrowDown/Enter/Esc",
    tokens: "--ml-font-sans; --ml-font-mono; --ml-color-surface; --ml-color-border; --ml-color-text; --ml-color-accent; --ml-color-success; --ml-color-warning; --ml-color-error; --ml-color-focus; --ml-r-8; --ml-r-12; --ml-r-full; --ml-dur-instant; --ml-ease-smooth-out; --ml-z-popover;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "demoScenario",
        label: "Context Scenario",
        type: "select",
        value: "mixed",
        options: [
          { value: "mixed", label: "异构引用（含更新与收纳）" },
          { value: "synced", label: "全部已同步" },
          { value: "stale", label: "文件有更新" },
          { value: "broken", label: "引用失效与无权限" },
          { value: "empty", label: "空状态" }
        ]
      },
      {
        key: "maxVisibleChips",
        label: "Max Visible Chips",
        type: "range",
        min: 1,
        max: 5,
        step: 1,
        unit: " 项",
        value: 2
      },
      {
        key: "variant",
        label: "Layout Variant",
        type: "select",
        value: "standalone",
        options: [
          { value: "standalone", label: "Standalone Bar" },
          { value: "composer-inline", label: "Composer Inline" }
        ]
      },
      {
        key: "theme",
        label: "Theme",
        type: "select",
        value: "auto",
        options: [
          { value: "auto", label: "Auto" },
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Compact reference chip strip with smart overflow capsule (另 N 项) and status dot indicator",
        "IME-safe two-column search popover with incremental list and content preview updates",
        "Content inspector popover with honest segmented scope control (仅本次发送 / 当前会话持续引用) and searchable relink view",
        "Inline pre-submit resolution alert bar triggered by host resolveForSubmit() verification"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-bg",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-stage-bg",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-accent",
        "--ml-color-accent-soft",
        "--ml-color-success",
        "--ml-color-warning",
        "--ml-color-error",
        "--ml-color-focus",
        "--ml-color-focus-ring",
        "--ml-elevation-sm",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-ease-smooth-out",
        "--ml-z-popover"
      ],
      localTokens: [
        "Surface & hairline hierarchy: --ctxp-surface, --ctxp-surface-subtle, --ctxp-surface-elevated, --ctxp-surface-preview, --ctxp-border, --ctxp-shadow-pop",
        "Status & scope accents: --ctxp-accent, --ctxp-ok, --ctxp-warn, --ctxp-warn-dot, --ctxp-err, --ctxp-err-dot",
        "Chip & segmented controls: --ctxp-chip-bg, --ctxp-seg-bg, --ctxp-seg-active, --ctxp-primary-bg, --ctxp-dur-pop"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + native DOM & Promise API)"
      ]
    },
    designNotes: {
      problem: "AI workspaces often blur dynamic project references with static local uploads, hide what text the model will actually read, exaggerate persistent scope as permanent memory, and silently transmit outdated or deleted references when source files change.",
      states: [
        "Standalone & Composer Inline — Standalone renders a calm self-contained bar with a built-in add trigger; composer-inline removes outer borders and telemetry rows so it blends into the top of a unified composer triggered by an external @ button.",
        "Smart Multi-Ref Collapse — When references exceed maxVisibleChips, excess items collapse into a compact 另 N 项 capsule that surfaces an amber or red dot whenever hidden items have updates or errors.",
        "Content Inspector — Clicking any chip reveals exact path, version tag, honest approximate line and character counts, 引用方式 switcher (仅本次发送 / 当前会话持续引用), and the exact AI 将读取的内容 excerpt.",
        "Drift & Invalid Recovery — Source edits mark items as 文件有更新 with a one-click 更新引用 action; deletions or permission revocations mark items as 引用失效 or 无读取权限 with searchable 重新选择文件 slot replacement.",
        "Pre-Submit Host Verification — resolveForSubmit() queries the host resolveSource(sourceId) API, keeps invalid or stale entries strictly out of validRefs, and shows an inline bar offering 更新全部引用, 移除失效项并继续, or 取消 while preserving the user draft."
      ],
      motionPrinciple: "Popovers use a restrained 170ms cubic-bezier(0.22, 1, 0.36, 1) entrance from their anchor edge; incremental list and preview updates avoid DOM thrashing and preserve IME composition; prefers-reduced-motion and .ml-reduced-motion settle instantly.",
      useWhen: [
        "AI coding assistants, collaborative specification editors, and knowledge workspaces where users explicitly govern which live project files, notes, specs, or selections are passed to an AI prompt."
      ],
      avoidWhen: [
        "One-off global command launching (use Command Palette), hierarchical folder CRUD management (use File Tree Explorer), or local binary upload queues (use AI Composer or Smart Upload)."
      ],
      decisions: [
        "Keyed every reference and sync lifecycle method strictly by immutable sourceId rather than display filename so renames, moves, and identical basenames across directories never collide.",
        "Replaced engineering jargon with clear product language (文件有更新, 引用方式, AI 将读取的内容, 更新引用) and framed persistent scope honestly as 当前会话持续引用 rather than permanent model memory.",
        "Kept the search input mounted across query edits and keyboard traversal so Chinese and Japanese IME composition never breaks.",
        "Prevented duplicate rendering of local uploaded attachments managed by AI Composer unless a standalone demo explicitly enables showExternalAttachmentsHint."
      ],
      accessibility: [
        "Popovers implement role=dialog, search options use role=listbox and role=option with ArrowUp, ArrowDown, Enter (IME-guarded), and Escape focus restoration.",
        "Scope toggle uses role=radiogroup and role=radio with aria-checked; pre-submit guard banners use role=alert; milestone changes announce via a polite screen-reader live region.",
        "All Light and Dark surfaces maintain >= 4.5:1 text contrast and container queries keep narrow mobile layouts free of horizontal overflow."
      ]
    },
    integrationGuide: {
      summary: "Instantiate via window.MotionLabAIContextPicker.create(container, config) in standalone or composer-inline mode. Bind workspace file mutations to syncSourceModified, syncSourceRenamedOrMoved, syncSourceDeleted, and syncSourcePermission using stable sourceId values, and await picker.resolveForSubmit() inside your submit handler.",
      configSchema: [
        "variant ('standalone' | 'composer-inline', default 'standalone') and theme ('auto' | 'light' | 'dark')",
        "maxVisibleChips (number, default 3) and showAddButton (boolean, defaults true in standalone and false in composer-inline)",
        "initialRefs and availableSources (arrays of records holding sourceId, version, path, label, kind, scope, excerpt, lineCount, charCount, status, permission)",
        "resolveSource(sourceId) returning a live object or Promise with exists, readable, version, path, label, excerpt, lineCount, charCount",
        "localAttachments and showExternalAttachmentsHint (default false so host AI Composer attachments are never duplicated)"
      ],
      events: [
        "onChange(snapshot) and onRefsChange(refs, snapshot) — fired after reference additions, removals, scope changes, refreshes, relinks, or sync mutations",
        "onInspect(ref) and onOpenSource(ref) — fired when inspecting a chip or opening its underlying document",
        "onRelink(ref, helper) — optional custom relink interceptor; return true to override the built-in searchable relink panel",
        "onPreflightResolve(result) and onPreflightCancel(info) — fired when the user resolves or cancels the pre-submit guard bar"
      ],
      lifecycle: [
        "Instance API: addRef, removeRef, refreshRef, refreshAllStale, relinkRef, setScope, inspectRef, openAddPopover, closePopovers, toggleAddPopover, setAvailableSources, syncSourceModified, syncSourceRenamedOrMoved, syncSourceDeleted, syncSourcePermission, resolveForSubmit, getRefs, getSnapshot, setOptions, destroy",
        "destroy() unbinds all root, document, and window listeners and clears the mounted DOM cleanly."
      ],
      hostSnippet: "const cfg = {};\ncfg.variant = 'composer-inline';\ncfg.maxVisibleChips = 3;\ncfg.availableSources = workspaceCatalog;\ncfg.resolveSource = async (sourceId) => fetchLiveSourceMeta(sourceId);\ncfg.onPreflightResolve = (res) => sendPromptToModel(currentDraft, res.validRefs);\nconst picker = window.MotionLabAIContextPicker.create(document.getElementById('ctx-slot'), cfg);\natTriggerBtn.addEventListener('click', () => picker.toggleAddPopover(atTriggerBtn));\nsendBtn.addEventListener('click', async () => {\n  const check = await picker.resolveForSubmit();\n  if (check.ok) sendPromptToModel(currentDraft, check.validRefs);\n});"
    },
    getExportCode(p) {
      const initMax = clamp(Math.round(numOr(p && p.maxVisibleChips, 2)), 1, 5);
      const initVariant = p && p.variant === "composer-inline" ? "composer-inline" : "standalone";
      const initTheme = p && (p.theme === "light" || p.theme === "dark") ? p.theme : "auto";
      const initScenario = (p && typeof p.demoScenario === "string" && p.demoScenario) || "mixed";

      const html = `<div class="ctxp-demo-wrap" id="ctxpDemo">
  <div class="ctxp-demo-head">
    <span class="ctxp-demo-title">AI Context Picker · Standalone</span>
    <div class="ctxp-demo-btns">
      <button type="button" class="ctxp-demo-btn" id="btnSimStale">模拟文件有更新</button>
      <button type="button" class="ctxp-demo-btn" id="btnSimDelete">模拟文件删除</button>
      <button type="button" class="ctxp-demo-btn is-solid" id="btnVerify">测试发送前校验</button>
    </div>
  </div>
  <div class="ctxp-demo-box">
    <div id="ctxpMount"></div>
    <p class="ctxp-demo-log" id="ctxpLog">点击任意引用芯片检查 AI 将读取的内容与引用方式，或点击「另 N 项」展开全部引用。</p>
  </div>
</div>`;

      const css = `.ctxp-demo-wrap { width: 100%; max-width: 680px; display: flex; flex-direction: column; gap: 12px; }
.ctxp-demo-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.ctxp-demo-title { font-size: 13px; font-weight: 600; opacity: 0.78; }
.ctxp-demo-btns { display: flex; gap: 6px; flex-wrap: wrap; }
.ctxp-demo-btn { height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(20,22,26,.14); background: #fff; color: #2d333f; font: inherit; font-size: 12px; cursor: pointer; }
.ctxp-demo-btn:hover { background: #f3f2ee; }
.ctxp-demo-btn.is-solid { background: #14161a; border-color: #14161a; color: #fff; }
.ctxp-demo-box { padding: 18px 16px; border-radius: 14px; border: 1px solid rgba(20,22,26,.11); background: #faf9f6; display: flex; flex-direction: column; gap: 12px; }
.ctxp-demo-log { margin: 0; font-size: 12px; color: #5c6370; line-height: 1.5; }

.ctxp-root { --bg: #fff; --sub: #f3f3ef; --bd: rgba(20,22,26,.12); --bd2: rgba(20,22,26,.22); --ink: #14161a; --ink2: #464c58; --ink3: #646b78; --acc: #1d4ed8; --acc-s: rgba(29,78,216,.1); --ok: #0a7c56; --ok-s: rgba(10,124,86,.11); --warn: #9a5108; --warn-s: rgba(161,83,7,.12); --err: #c81e1e; --err-s: rgba(200,30,30,.1); position: relative; width: 100%; color: var(--ink); }
.ctxp-root[data-theme="dark"] { --bg: #171a22; --sub: #222633; --bd: rgba(255,255,255,.12); --bd2: rgba(255,255,255,.22); --ink: #f3f5f9; --ink2: #c5cddc; --ink3: #8e97aa; --acc: #82a8ff; --acc-s: rgba(122,160,255,.16); --ok: #34d399; --ok-s: rgba(52,211,153,.15); --warn: #f5b041; --warn-s: rgba(245,176,65,.15); --err: #f87171; --err-s: rgba(248,113,113,.15); }
.ctxp-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 6px 10px; border-radius: 12px; border: 1px solid var(--bd); background: var(--bg); }
.ctxp-root[data-variant="composer-inline"] .ctxp-bar { padding: 0; border: 0; background: transparent; }
.ctxp-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; flex: 1; }
.ctxp-chip { height: 27px; padding: 0 4px 0 8px; border-radius: 8px; border: 1px solid var(--bd); background: var(--sub); display: inline-flex; align-items: center; gap: 5px; font-size: 12px; }
.ctxp-chip.is-stale { border-color: rgba(161,83,7,.3); background: var(--warn-s); color: var(--warn); }
.ctxp-chip.is-missing, .ctxp-chip.is-restricted { border-color: rgba(200,30,30,.28); background: var(--err-s); color: var(--err); }
.ctxp-chip-btn { border: 0; background: transparent; color: inherit; font: inherit; font-weight: 500; padding: 0; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
.ctxp-chip-tag { font-size: 10.5px; padding: 1px 5px; border-radius: 4px; background: rgba(20,22,26,.06); color: var(--ink2); }
.ctxp-chip.is-stale .ctxp-chip-tag, .ctxp-chip.is-missing .ctxp-chip-tag, .ctxp-chip.is-restricted .ctxp-chip-tag { background: transparent; color: inherit; font-weight: 600; padding: 0; }
.ctxp-chip-x { width: 18px; height: 18px; border: 0; border-radius: 5px; background: transparent; color: var(--ink3); cursor: pointer; }
.ctxp-more { height: 27px; padding: 0 9px; border-radius: 999px; border: 1px solid var(--bd); background: var(--sub); color: var(--ink2); font: inherit; font-size: 12px; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; font-variant-numeric: tabular-nums; }
.ctxp-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--warn); }
.ctxp-dot.is-err { background: var(--err); }
.ctxp-add { height: 27px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--bd); background: transparent; color: var(--ink2); font: inherit; font-size: 12px; cursor: pointer; }
.ctxp-pop { position: absolute; bottom: calc(100% + 8px); left: 0; width: min(560px, 100%); background: var(--bg); border: 1px solid var(--bd2); border-radius: 12px; box-shadow: 0 16px 36px -12px rgba(20,22,26,.18); z-index: 60; overflow: hidden; }
.ctxp-pop.is-insp { width: min(420px, 100%); padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }
.ctxp-grid { display: grid; grid-template-columns: 1.1fr 1fr; min-height: 230px; max-height: 280px; }
.ctxp-left { border-right: 1px solid var(--bd); display: flex; flex-direction: column; min-height: 0; }
.ctxp-search { padding: 8px; border-bottom: 1px solid var(--bd); }
.ctxp-search input { width: 100%; height: 28px; padding: 0 8px; border-radius: 7px; border: 1px solid var(--bd); background: var(--bg); color: var(--ink); font: inherit; font-size: 12.5px; }
.ctxp-list { overflow-y: auto; padding: 5px; flex: 1; }
.ctxp-opt { width: 100%; border: 0; border-radius: 7px; background: transparent; color: var(--ink); padding: 6px 8px; text-align: left; cursor: pointer; display: flex; justify-content: space-between; gap: 8px; font: inherit; font-size: 12.5px; }
.ctxp-opt:hover, .ctxp-opt.is-hi { background: var(--sub); }
.ctxp-prev { padding: 10px; background: #faf9f6; overflow-y: auto; font-size: 12px; display: flex; flex-direction: column; gap: 6px; }
.ctxp-root[data-theme="dark"] .ctxp-prev { background: #13161d; }
.ctxp-pre { margin: 0; padding: 8px; border-radius: 8px; border: 1px solid var(--bd); background: var(--bg); font-family: ui-monospace, monospace; font-size: 11.5px; white-space: pre-wrap; line-height: 1.5; max-height: 148px; overflow-y: auto; }
.ctxp-seg { display: inline-flex; padding: 2px; border-radius: 8px; background: var(--sub); border: 1px solid var(--bd); }
.ctxp-seg button { height: 24px; padding: 0 8px; border: 0; border-radius: 6px; background: transparent; color: var(--ink3); font: inherit; font-size: 11.5px; cursor: pointer; }
.ctxp-seg button.is-on { background: var(--bg); color: var(--ink); font-weight: 500; }
.ctxp-guard { margin-top: 8px; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(161,83,7,.3); background: var(--warn-s); display: flex; flex-direction: column; gap: 8px; font-size: 12px; }
.ctxp-guard-acts { display: flex; gap: 6px; flex-wrap: wrap; }`;

      const js = `(function () {
  "use strict";
  const MAX_VISIBLE = ${initMax};
  const VARIANT = ${JSON.stringify(initVariant)};
  const THEME = ${JSON.stringify(initTheme)};
  const DEMO_SCENARIO = ${JSON.stringify(initScenario)};
  const mount = document.getElementById("ctxpMount");
  const logEl = document.getElementById("ctxpLog");

  const catalog = [
    { sourceId: "spec-1", version: "v1", path: "specs/surface-hierarchy.md", label: "surface-hierarchy.md", kind: "spec", scope: "session", lineCount: 16, charCount: 340, permission: "readable", status: "synced", excerpt: "# 表面层级规范\\n1. 主画布避免双层套框，统一采用 1px 细线。\\n2. 发送前校验引用状态并完整保留草稿。" },
    { sourceId: "file-1", version: "v2", path: "src/composer-bridge.ts", label: "composer-bridge.ts", kind: "file", scope: "once", lineCount: 22, charCount: 480, permission: "readable", status: "synced", excerpt: "export async function submitWithContext(draft, picker) {\\n  const check = await picker.resolveForSubmit();\\n  if (!check.ok) return check;\\n  return send(draft, check.validRefs);\\n}" },
    { sourceId: "sel-1", version: "v1", path: "specs/error-recovery.md#L28-L36", label: "选区 · 校验边界", kind: "selection", scope: "once", lineCount: 6, charCount: 132, permission: "readable", status: "synced", excerpt: "当源文件发生变更或删除时，严禁静默携带过期或失效引用。" },
    { sourceId: "note-1", version: "v1", path: "notes/checklist.md", label: "checklist.md", kind: "note", scope: "once", lineCount: 12, charCount: 220, permission: "readable", status: "synced", excerpt: "- 验证中文输入法组词不丢失焦点\\n- 核对本地附件与项目引用互不重复" }
  ];

  const liveHost = new Map(catalog.map((c) => [c.sourceId, Object.assign({ exists: true, readable: true }, c)]));
  let refs = DEMO_SCENARIO === "empty" ? [] : catalog.slice(0, 3).map((c) => Object.assign({}, c));
  if (DEMO_SCENARIO === "mixed" || DEMO_SCENARIO === "stale") {
    const liveSpec = liveHost.get("spec-1");
    liveSpec.version = "v2";
    liveSpec.excerpt += "\\n3. 文件更新后提示「文件有更新」并提供「更新引用」。";
    if (refs[0]) refs[0].status = "stale";
  }
  if (DEMO_SCENARIO === "broken") {
    const liveFile = liveHost.get("file-1");
    liveFile.exists = false;
    if (refs[1]) { refs[1].status = "missing"; refs[1].permission = "missing"; }
  }
  let openPop = null; // null | "add" | "inspect" | "overflow"
  let inspectedId = null;
  let query = "";
  let hi = 0;
  let preflight = null;
  let composing = false;

  mount.innerHTML = '<div class="ctxp-root" data-variant="' + VARIANT + '"' + (THEME !== "auto" ? ' data-theme="' + THEME + '"' : "") + '><div data-pop></div><div class="ctxp-bar" data-bar></div><div data-guard></div></div>';
  const root = mount.firstElementChild;
  const popSlot = root.querySelector("[data-pop]");
  const barSlot = root.querySelector("[data-bar]");
  const guardSlot = root.querySelector("[data-guard]");

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function statusLabel(st) { return st === "stale" ? "文件有更新" : st === "missing" ? "引用失效" : st === "restricted" ? "无读取权限" : "已同步"; }

  function renderBar() {
    const vis = refs.slice(0, MAX_VISIBLE);
    const hid = refs.slice(MAX_VISIBLE);
    const hasErr = hid.some((r) => r.status === "missing" || r.status === "restricted");
    const hasStale = hid.some((r) => r.status === "stale");
    const chips = vis.map((r) => {
      const tag = r.status !== "synced" ? statusLabel(r.status) : r.scope === "session" ? "持续引用" : "";
      return '<span class="ctxp-chip' + (r.status !== "synced" ? " is-" + r.status : "") + '"><button type="button" class="ctxp-chip-btn" data-insp="' + esc(r.sourceId) + '">' + esc(r.label) + (tag ? '<span class="ctxp-chip-tag">' + esc(tag) + '</span>' : "") + '</button><button type="button" class="ctxp-chip-x" data-rm="' + esc(r.sourceId) + '" aria-label="移除">×</button></span>';
    }).join("");
    const more = hid.length ? '<button type="button" class="ctxp-more" data-more>' + ((hasErr || hasStale) ? '<span class="ctxp-dot' + (hasErr ? " is-err" : "") + '"></span>' : "") + '另 ' + hid.length + ' 项</button>' : "";
    const addBtn = VARIANT === "standalone" ? '<button type="button" class="ctxp-add" data-open-add>+ 添加上下文</button>' : "";
    barSlot.innerHTML = '<div class="ctxp-row">' + (chips || '<span style="font-size:12px;color:var(--ink3)">未引用项目上下文</span>') + more + '</div>' + addBtn;
  }

  function renderGuard() {
    if (!preflight || !preflight.length) { guardSlot.innerHTML = ""; return; }
    const hasStale = preflight.some((i) => i.status === "stale");
    guardSlot.innerHTML = '<div class="ctxp-guard" role="alert"><strong>检测到 ' + preflight.length + ' 项引用需要处理（草稿已完整保留）：</strong><div>' + preflight.map((i) => esc(i.label) + " · " + statusLabel(i.status)).join(" / ") + '</div><div class="ctxp-guard-acts">' + (hasStale ? '<button type="button" class="ctxp-demo-btn is-solid" data-g="refresh">更新全部引用</button>' : "") + '<button type="button" class="ctxp-demo-btn" data-g="drop">移除失效项并继续</button><button type="button" class="ctxp-demo-btn" data-g="cancel">取消</button></div></div>';
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    return q ? catalog.filter((c) => c.label.toLowerCase().includes(q) || c.path.toLowerCase().includes(q)) : catalog;
  }

  function updateAddBody() {
    const listEl = popSlot.querySelector("[data-list]");
    const prevEl = popSlot.querySelector("[data-prev]");
    if (!listEl || !prevEl) return;
    const items = filtered();
    if (hi >= items.length) hi = 0;
    listEl.innerHTML = items.length ? items.map((c, idx) => {
      const sel = refs.some((r) => r.sourceId === c.sourceId);
      return '<button type="button" class="ctxp-opt' + (idx === hi ? " is-hi" : "") + '" data-pick="' + esc(c.sourceId) + '" data-idx="' + idx + '"><span>' + esc(c.label) + '</span><span>' + (sel ? "已引用 ✓" : "约 " + c.lineCount + " 行") + '</span></button>';
    }).join("") : '<div style="padding:14px;font-size:12px;color:var(--ink3)">未找到匹配来源</div>';
    const cur = items[hi];
    prevEl.innerHTML = cur ? '<strong>AI 将读取的内容（' + esc(cur.version) + '）</strong><div style="font-size:11px;color:var(--ink3)">' + esc(cur.path) + ' · 约 ' + cur.lineCount + ' 行 · 约 ' + cur.charCount + ' 字</div><pre class="ctxp-pre">' + esc(cur.excerpt) + '</pre>' : "";
  }

  function renderPop(rebuild) {
    if (!openPop) { popSlot.innerHTML = ""; return; }
    if (openPop === "add") {
      if (rebuild || !popSlot.querySelector("[data-search]")) {
        popSlot.innerHTML = '<div class="ctxp-pop" role="dialog"><div class="ctxp-grid"><div class="ctxp-left"><div class="ctxp-search"><input type="text" data-search placeholder="搜索项目文件、规范或选区…"/></div><div class="ctxp-list" data-list></div></div><div class="ctxp-prev" data-prev></div></div></div>';
        const inp = popSlot.querySelector("[data-search]");
        inp.value = query;
        inp.addEventListener("compositionstart", () => { composing = true; });
        inp.addEventListener("compositionend", () => { composing = false; query = inp.value; hi = 0; updateAddBody(); });
        inp.addEventListener("input", () => { query = inp.value; hi = 0; updateAddBody(); });
        inp.focus();
      }
      updateAddBody();
      return;
    }
    if (openPop === "overflow") {
      popSlot.innerHTML = '<div class="ctxp-pop is-insp" role="dialog"><div style="display:flex;justify-content:space-between;align-items:center"><strong>全部引用（' + refs.length + ' 项）</strong><button type="button" class="ctxp-chip-x" data-close>×</button></div>' + refs.map((r) => '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px"><button type="button" class="ctxp-chip-btn" data-insp="' + esc(r.sourceId) + '">' + esc(r.label) + ' · ' + statusLabel(r.status) + '</button><button type="button" class="ctxp-chip-x" data-rm="' + esc(r.sourceId) + '">×</button></div>').join("") + '</div>';
      return;
    }
    const r = refs.find((x) => x.sourceId === inspectedId);
    if (!r) { openPop = null; popSlot.innerHTML = ""; return; }
    const broken = r.status === "missing" || r.status === "restricted";
    const relinkCands = broken ? catalog.filter((c) => !refs.some((x) => x.sourceId === c.sourceId)) : [];
    popSlot.innerHTML = '<div class="ctxp-pop is-insp" role="dialog"><div style="display:flex;justify-content:space-between"><div><strong>' + esc(r.label) + '</strong> <small>(' + esc(r.version) + ')</small><div style="font-size:11px;color:var(--ink3)">' + esc(r.path) + '</div></div><button type="button" class="ctxp-chip-x" data-close>×</button></div><div style="font-size:12px">' + statusLabel(r.status) + ' · 约 ' + r.lineCount + ' 行 · 约 ' + r.charCount + ' 字</div>' + (!broken ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px"><span>引用方式</span><div class="ctxp-seg"><button type="button" class="' + (r.scope === "once" ? "is-on" : "") + '" data-scope="once">仅本次发送</button><button type="button" class="' + (r.scope === "session" ? "is-on" : "") + '" data-scope="session">当前会话持续引用</button></div></div><div style="font-size:11.5px;color:var(--ink3)">AI 将读取的内容</div><pre class="ctxp-pre">' + esc(r.excerpt) + '</pre>' : '<div style="font-size:12px;color:var(--err)">原文件不可用，可重新选择文件替换：</div>' + relinkCands.map((c) => '<button type="button" class="ctxp-demo-btn" data-relink="' + esc(c.sourceId) + '">重新选择：' + esc(c.path) + '</button>').join("")) + '<div style="display:flex;justify-content:space-between;gap:8px">' + (r.status === "stale" ? '<button type="button" class="ctxp-demo-btn is-solid" data-refresh="' + esc(r.sourceId) + '">更新引用</button>' : "<span></span>") + '<button type="button" class="ctxp-demo-btn" data-rm="' + esc(r.sourceId) + '">移除引用</button></div></div>';
  }

  function render(rebuild) { renderBar(); renderGuard(); renderPop(rebuild); }

  function refreshOne(sid) {
    const r = refs.find((x) => x.sourceId === sid);
    const live = liveHost.get(sid);
    if (!r || !live || !live.exists) return;
    Object.assign(r, { version: live.version, excerpt: live.excerpt, lineCount: live.lineCount, charCount: live.charCount, status: "synced" });
  }

  async function resolveForSubmit() {
    const validRefs = [];
    const issues = [];
    refs.forEach((r) => {
      const live = liveHost.get(r.sourceId);
      if (!live || !live.exists) { r.status = "missing"; issues.push(r); }
      else if (live.version !== r.version || r.status === "stale") { r.status = "stale"; issues.push(r); }
      else validRefs.push(Object.assign({}, r));
    });
    preflight = issues.length ? issues.slice() : null;
    render(false);
    return { ok: issues.length === 0, validRefs, issues };
  }

  root.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) { openPop = null; render(false); return; }
    if (e.target.closest("[data-open-add]")) { openPop = openPop === "add" ? null : "add"; render(true); return; }
    if (e.target.closest("[data-more]")) { openPop = openPop === "overflow" ? null : "overflow"; render(true); return; }
    const rm = e.target.closest("[data-rm]");
    if (rm) { refs = refs.filter((r) => r.sourceId !== rm.dataset.rm); if (inspectedId === rm.dataset.rm) openPop = null; render(false); return; }
    const insp = e.target.closest("[data-insp]");
    if (insp) { inspectedId = insp.dataset.insp; openPop = "inspect"; render(true); return; }
    const pick = e.target.closest("[data-pick]");
    if (pick) {
      const c = catalog.find((x) => x.sourceId === pick.dataset.pick);
      if (c) {
        if (refs.some((r) => r.sourceId === c.sourceId)) refs = refs.filter((r) => r.sourceId !== c.sourceId);
        else refs.push(Object.assign({}, c));
        render(false);
      }
      return;
    }
    const sc = e.target.closest("[data-scope]");
    if (sc && inspectedId) { const r = refs.find((x) => x.sourceId === inspectedId); if (r) { r.scope = sc.dataset.scope; render(true); } return; }
    const rf = e.target.closest("[data-refresh]");
    if (rf) { refreshOne(rf.dataset.refresh); preflight = null; render(true); logEl.textContent = "已更新引用至最新版本。"; return; }
    const rl = e.target.closest("[data-relink]");
    if (rl && inspectedId) {
      const idx = refs.findIndex((x) => x.sourceId === inspectedId);
      const next = catalog.find((c) => c.sourceId === rl.dataset.relink);
      if (idx !== -1 && next) { refs[idx] = Object.assign({}, next, { scope: refs[idx].scope }); inspectedId = next.sourceId; preflight = null; render(true); logEl.textContent = "已重新选择文件：" + next.label; }
      return;
    }
    const g = e.target.closest("[data-g]");
    if (g) {
      if (g.dataset.g === "refresh") { refs.forEach((r) => { if (r.status === "stale") refreshOne(r.sourceId); }); }
      else if (g.dataset.g === "drop") { refs = refs.filter((r) => r.status === "synced"); }
      preflight = null; render(false);
      logEl.textContent = g.dataset.g === "cancel" ? "已取消校验，草稿保持不变。" : "已完成处理，有效引用共 " + refs.length + " 项。";
    }
  });

  root.addEventListener("keydown", (e) => {
    if (openPop === "add") {
      const items = filtered();
      if (e.key === "ArrowDown" && items.length) { e.preventDefault(); hi = (hi + 1) % items.length; updateAddBody(); }
      else if (e.key === "ArrowUp" && items.length) { e.preventDefault(); hi = (hi - 1 + items.length) % items.length; updateAddBody(); }
      else if (e.key === "Enter" && !composing && !e.isComposing && items[hi]) { e.preventDefault(); const c = items[hi]; if (refs.some((r) => r.sourceId === c.sourceId)) refs = refs.filter((r) => r.sourceId !== c.sourceId); else refs.push(Object.assign({}, c)); render(false); }
      else if (e.key === "Escape") { openPop = null; render(false); }
    } else if (openPop && e.key === "Escape") { openPop = null; render(false); }
  });

  document.getElementById("btnSimStale").addEventListener("click", () => {
    const r = refs.find((x) => x.status === "synced");
    if (!r) return;
    liveHost.set(r.sourceId, Object.assign({}, liveHost.get(r.sourceId), { version: "v3", excerpt: r.excerpt + "\\n// 刚刚保存的新修订" }));
    r.status = "stale"; render(false);
    logEl.textContent = r.label + " 已标为「文件有更新」。";
  });
  document.getElementById("btnSimDelete").addEventListener("click", () => {
    const r = refs.find((x) => x.status !== "missing");
    if (!r) return;
    liveHost.set(r.sourceId, { exists: false, readable: false });
    r.status = "missing"; render(false);
    logEl.textContent = r.label + " 已标为「引用失效」。";
  });
  document.getElementById("btnVerify").addEventListener("click", async () => {
    const res = await resolveForSubmit();
    logEl.textContent = res.ok ? "校验通过：共 " + res.validRefs.length + " 项有效引用。" : "发送前已拦截：发现 " + res.issues.length + " 项问题引用，草稿已保留。";
  });

  render(false);
})();`;

      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildWorkbench(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildWorkbench(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildContextWorkspace(container, ctx);
    }
  });
})(window);
