/*
 * Motion Lab — Inline Diff Viewer (Formal Production Component 24 of 25)
 * Domain-agnostic, open borderless editorial diff review surface:
 *   - Business intent / change reason as #1 visual anchor directly above diff lines
 *   - Restrained red/green word-level highlights with Light & Dark parity
 *   - Strict 3-stage lifecycle separation:
 *       Stage 1: Review decisions (accepted / rejected / pending) + Undo (single & batch)
 *       Stage 2: Request host write ("applying" + onApplyResolved(payload, hostApi))
 *       Stage 3: Verified host outcome only (markApplied / markFailed with preserved decisions)
 *   - Independent horizontal code scrolling & natural prose wrapping on mobile (<= 640px)
 *   - O(1) targeted hunk DOM patching & delegated events for 1000+ line multi-file performance
 *
 * Host contract:
 *   window.MotionLabInlineDiff.create(container, config)
 */
(function (global) {
  "use strict";

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function cssEscape(val) {
    const s = String(val == null ? "" : val);
    if (global.CSS && typeof global.CSS.escape === "function") {
      return global.CSS.escape(s);
    }
    return s.replace(/["\\]/g, "\\$&");
  }

  function clamp(v, lo, hi) {
    const n = Number(v);
    if (!Number.isFinite(n)) return lo;
    return Math.min(hi, Math.max(lo, n));
  }

  function segsToPlain(segs) {
    if (!Array.isArray(segs)) return String(segs == null ? "" : segs);
    let out = "";
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      out += typeof s === "string" ? s : (s && s.t != null ? String(s.t) : "");
    }
    return out;
  }

  function renderSegments(segs, kind) {
    if (!Array.isArray(segs)) return esc(segs == null ? "" : segs);
    const cls = kind === "del" ? "ml-idv-word-del" : "ml-idv-word-add";
    let html = "";
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (typeof s === "string") {
        html += esc(s);
      } else if (s && s.hi) {
        html += `<span class="${cls}">${esc(s.t)}</span>`;
      } else if (s) {
        html += esc(s.t);
      }
    }
    return html;
  }

  function getRowPlain(row, preferSide) {
    if (preferSide === "new") {
      if (row.plainNew != null) return String(row.plainNew);
      if (row.plain != null) return String(row.plain);
      if (row.text != null) return String(row.text);
      return segsToPlain(row.segs);
    }
    if (preferSide === "old") {
      if (row.plainOld != null) return String(row.plainOld);
      if (row.plain != null) return String(row.plain);
      if (row.text != null) return String(row.text);
      return segsToPlain(row.segs);
    }
    if (row.plain != null) return String(row.plain);
    if (row.text != null) return String(row.text);
    return segsToPlain(row.segs);
  }

  function normalizeApplyStatus(doc) {
    if (!doc) return "idle";
    if (
      doc.applyStatus === "idle" ||
      doc.applyStatus === "applying" ||
      doc.applyStatus === "applied" ||
      doc.applyStatus === "failed"
    ) {
      return doc.applyStatus;
    }
    return doc.applied ? "applied" : "idle";
  }

  function normalizeError(err) {
    if (!err) {
      return {
        title: "宿主写入未完成",
        reason: "写入或校验过程中返回了错误，请检查宿主状态后重试。",
        canRetry: true
      };
    }
    if (typeof err === "string") {
      return {
        title: "宿主写入未完成",
        reason: err,
        canRetry: true
      };
    }
    return {
      title: String(err.title || "宿主写入未完成"),
      reason: String(err.reason || err.message || "写入或校验过程中返回了错误，请检查宿主状态后重试。"),
      canRetry: err.canRetry !== false
    };
  }

  /* ==========================================================================
   * CORE DECOUPLED FACTORY: window.MotionLabInlineDiff.create(container, cfg)
   * ========================================================================== */
  function create(container, userConfig) {
    if (!container) {
      throw new Error("MotionLabInlineDiff.create requires a container element.");
    }

    const cfg = Object.assign(
      {
        scrollEl: null,
        viewMode: "unified",
        showMeta: false,
        showHeader: true,
        showViewToggle: true,
        compact: false,
        keyboardShortcuts: false,
        autoResolveLocal: false,
        resetScrollOnLoad: true,
        resolveDuration: 220,
        theme: "auto",
        stickyTop: null,
        onDecisionChange: null,
        onUndo: null,
        onApplyResolved: null,
        onApplyStateChange: null,
        onViewModeChange: null
      },
      userConfig || {}
    );

    const scrollEl = cfg.scrollEl || global;
    let doc = null;
    let viewMode = cfg.viewMode === "split" ? "split" : "unified";
    let showMeta = Boolean(cfg.showMeta);
    let compact = Boolean(cfg.compact);
    let keyboardShortcuts = Boolean(cfg.keyboardShortcuts);
    let resolveDuration = clamp(cfg.resolveDuration, 80, 500);
    let applyStatus = "idle"; // "idle" | "applying" | "applied" | "failed"
    let applyMessage = "";
    let applyError = null;
    let applyToken = 0;
    let focusedHunkId = null;
    let history = [];
    let expandedBefore = new Set();
    let expandedAfter = new Set();
    let destroyed = false;

    // Fast lookup indexes rebuilt on loadDocument
    let allHunks = [];
    let hunkMap = new Map();
    let sectionMap = new Map();

    const timers = new Set();
    let toolbarObserver = null;
    let rafStickyId = 0;

    const rootEl = document.createElement("div");
    rootEl.className = "ml-idv";
    rootEl.setAttribute("role", "region");
    rootEl.setAttribute("aria-label", "Inline Diff Viewer");
    applyRootAttributes();
    container.innerHTML = "";
    container.appendChild(rootEl);

    function applyRootAttributes() {
      rootEl.classList.toggle("is-split", viewMode === "split");
      rootEl.classList.toggle("show-meta", showMeta);
      rootEl.classList.toggle("is-compact", compact);
      rootEl.style.setProperty("--idv-dur", `${resolveDuration}ms`);
      if (cfg.stickyTop != null) {
        rootEl.style.setProperty("--idv-sticky-top", typeof cfg.stickyTop === "number" ? `${cfg.stickyTop}px` : String(cfg.stickyTop));
      }
      if (cfg.theme && cfg.theme !== "auto") {
        rootEl.setAttribute("data-idv-theme", cfg.theme);
      } else {
        rootEl.removeAttribute("data-idv-theme");
      }
    }

    function isReducedMotion() {
      if (rootEl.closest && rootEl.closest(".ml-reduced-motion")) return true;
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function clearTimers() {
      timers.forEach((t) => global.clearTimeout(t));
      timers.clear();
      if (rafStickyId) {
        global.cancelAnimationFrame(rafStickyId);
        rafStickyId = 0;
      }
    }

    function scheduleTimeout(fn, ms) {
      const id = global.setTimeout(() => {
        timers.delete(id);
        if (!destroyed) fn();
      }, ms);
      timers.add(id);
      return id;
    }

    function rebuildIndexes() {
      allHunks = [];
      hunkMap = new Map();
      sectionMap = new Map();
      if (!doc || !Array.isArray(doc.sections)) return;
      for (let s = 0; s < doc.sections.length; s++) {
        const sec = doc.sections[s];
        if (!sec) continue;
        sectionMap.set(sec.id, sec);
        const hunks = Array.isArray(sec.hunks) ? sec.hunks : [];
        for (let i = 0; i < hunks.length; i++) {
          const h = hunks[i];
          if (!h) continue;
          if (h.status !== "accepted" && h.status !== "rejected" && h.status !== "pending") {
            h.status = "pending";
          }
          const idx = allHunks.length;
          allHunks.push(h);
          hunkMap.set(h.id, { hunk: h, section: sec, index: idx });
        }
      }
    }

    function getCounts() {
      let accepted = 0;
      let rejected = 0;
      let pending = 0;
      for (let i = 0; i < allHunks.length; i++) {
        const st = allHunks[i].status;
        if (st === "accepted") accepted += 1;
        else if (st === "rejected") rejected += 1;
        else pending += 1;
      }
      const total = allHunks.length;
      let resolution = "pending";
      if (total === 0) {
        resolution = "empty";
      } else if (pending === 0 && accepted === 0) {
        resolution = "all_rejected";
      } else if (pending === 0 && accepted === total) {
        resolution = "all_accepted";
      } else if (accepted > 0) {
        resolution = "partial_accepted";
      }
      return { total, pending, accepted, rejected, resolution };
    }

    function getState() {
      return {
        docId: doc ? doc.id || null : null,
        viewMode,
        applyStatus,
        counts: getCounts(),
        focusedHunkId,
        historyLength: history.length
      };
    }

    function getStatusBadgeMeta(hunkStatus) {
      if (hunkStatus === "accepted") {
        if (applyStatus === "applied") {
          return { cls: "is-applied", label: "已写入工作区" };
        }
        return { cls: "is-accepted", label: "已接受 · 待应用" };
      }
      if (hunkStatus === "rejected") {
        return { cls: "is-rejected", label: "已拒绝" };
      }
      return { cls: "", label: "待审阅" };
    }

    function buildProgressHtml(counts) {
      if (applyStatus === "applying") {
        return `正在请求宿主写入 <strong>${counts.accepted}</strong> 处改动…`;
      }
      if (applyStatus === "applied") {
        return `已写入工作区 · 接受 <strong>${counts.accepted}</strong> 处${counts.rejected ? ` · 拒绝 ${counts.rejected}` : ""}${counts.pending ? ` · 待审 ${counts.pending}` : ""}`;
      }
      if (applyStatus === "failed") {
        return `写入未完成 · 已保留 <strong>${counts.accepted}</strong> 处接受${counts.rejected ? ` · 拒绝 ${counts.rejected}` : ""}${counts.pending ? ` · 待审 ${counts.pending}` : ""}`;
      }
      if (counts.total === 0) {
        return "当前文档暂无差异块";
      }
      if (counts.pending > 0) {
        return `<strong>${counts.pending}</strong> 处待审阅${counts.accepted ? ` · 已接受 ${counts.accepted}` : ""}${counts.rejected ? ` · 已拒绝 ${counts.rejected}` : ""}`;
      }
      if (counts.accepted === 0) {
        return `已全部拒绝（${counts.rejected}/${counts.total}）· 工作区保持原样`;
      }
      return `审阅完成：接受 <strong>${counts.accepted}</strong>${counts.rejected ? ` · 拒绝 ${counts.rejected}` : ""}（待写入）`;
    }

    function buildToolbarPrimarySlotHtml(counts) {
      if (applyStatus === "applying") {
        return `<button type="button" class="ml-idv-btn ml-idv-btn--primary" disabled aria-busy="true">正在请求宿主写入…</button>`;
      }
      if (applyStatus === "applied") {
        return `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="reset">重新审阅</button>`;
      }
      if (counts.pending > 0) {
        // De-emphasized quiet secondary outline button so it never pressures hunk-by-hunk review
        return `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="accept-remaining">接受剩余 (${counts.pending})</button>`;
      }
      if (counts.accepted > 0 && applyStatus !== "failed") {
        const label =
          counts.accepted === counts.total
            ? `应用全部 ${counts.accepted} 处改动`
            : `应用已接受的 ${counts.accepted} 处改动`;
        return `<button type="button" class="ml-idv-btn ml-idv-btn--primary" data-idv-act="apply">${label}</button>`;
      }
      if (counts.total > 0) {
        // All rejected or failed (recovery bar owns retry CTA)
        return `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="reset">重新审阅</button>`;
      }
      return "";
    }

    function renderContextLines(list) {
      if (!Array.isArray(list) || !list.length) return "";
      let html = "";
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const ln = c.ln != null ? c.ln : (c.oldLn != null ? c.oldLn : c.newLn || "");
        const txt = c.text != null ? c.text : (c.plain != null ? c.plain : "");
        html +=
          `<div class="ml-idv-line is-ctx">` +
          `<span class="ml-idv-ln">${esc(ln)}</span>` +
          `<span class="ml-idv-sign"> </span>` +
          `<span class="ml-idv-text">${esc(txt)}</span>` +
          `</div>`;
      }
      return html;
    }

    function renderUnifiedBody(hunk, isProse) {
      const rows = Array.isArray(hunk.rows) ? hunk.rows : [];
      const linesCls = `ml-idv-lines${isProse ? " is-prose" : ""}`;

      if (hunk.status === "accepted") {
        const kept = rows.filter((r) => r.kind !== "del");
        if (!kept.length) {
          return `<div class="${linesCls}"><div class="ml-idv-lines-track"><div class="ml-idv-line is-note"><span class="ml-idv-ln"></span><span class="ml-idv-sign"> </span><span class="ml-idv-text">（已确认移除上述内容）</span></div></div></div>`;
        }
        let inner = "";
        for (let i = 0; i < kept.length; i++) {
          const r = kept[i];
          inner +=
            `<div class="ml-idv-line is-resolved">` +
            `<span class="ml-idv-ln">${esc(r.newLn != null ? r.newLn : (r.oldLn || ""))}</span>` +
            `<span class="ml-idv-sign"> </span>` +
            `<span class="ml-idv-text">${esc(getRowPlain(r, "new"))}</span>` +
            `</div>`;
        }
        return `<div class="${linesCls}"><div class="ml-idv-lines-track">${inner}</div></div>`;
      }

      if (hunk.status === "rejected") {
        const kept = rows.filter((r) => r.kind !== "add");
        if (!kept.length) {
          return `<div class="${linesCls}"><div class="ml-idv-lines-track"><div class="ml-idv-line is-note"><span class="ml-idv-ln"></span><span class="ml-idv-sign"> </span><span class="ml-idv-text">（已跳过新增内容，工作区保持原样）</span></div></div></div>`;
        }
        let inner = "";
        for (let i = 0; i < kept.length; i++) {
          const r = kept[i];
          inner +=
            `<div class="ml-idv-line is-ctx">` +
            `<span class="ml-idv-ln">${esc(r.oldLn != null ? r.oldLn : (r.newLn || ""))}</span>` +
            `<span class="ml-idv-sign"> </span>` +
            `<span class="ml-idv-text">${esc(getRowPlain(r, "old"))}</span>` +
            `</div>`;
        }
        return `<div class="${linesCls}"><div class="ml-idv-lines-track">${inner}</div></div>`;
      }

      const hasBefore = Array.isArray(hunk.collapsedBefore) && hunk.collapsedBefore.length > 0;
      const hasAfter = Array.isArray(hunk.collapsedAfter) && hunk.collapsedAfter.length > 0;
      const beforeOpen = hasBefore && expandedBefore.has(hunk.id);
      const afterOpen = hasAfter && expandedAfter.has(hunk.id);

      const expandBeforeBtn =
        hasBefore && !beforeOpen
          ? `<button type="button" class="ml-idv-ctx-expand" data-idv-act="expand-before" data-hunk="${esc(hunk.id)}">↕ 展开上方 ${hunk.collapsedBefore.length} 行未修改上下文</button>`
          : "";
      const expandAfterBtn =
        hasAfter && !afterOpen
          ? `<button type="button" class="ml-idv-ctx-expand" data-idv-act="expand-after" data-hunk="${esc(hunk.id)}">↕ 展开下方 ${hunk.collapsedAfter.length} 行未修改上下文</button>`
          : "";

      let linesHtml = beforeOpen ? renderContextLines(hunk.collapsedBefore) : "";
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        const cls = r.kind === "del" ? "is-del" : r.kind === "add" ? "is-add" : "is-ctx";
        const sign = r.kind === "del" ? "−" : r.kind === "add" ? "+" : " ";
        const ln = r.kind === "del" ? (r.oldLn || "") : (r.newLn != null ? r.newLn : (r.oldLn || ""));
        const content = r.segs ? renderSegments(r.segs, r.kind) : esc(getRowPlain(r, r.kind === "del" ? "old" : "new"));
        linesHtml +=
          `<div class="ml-idv-line ${cls}">` +
          `<span class="ml-idv-ln">${esc(ln)}</span>` +
          `<span class="ml-idv-sign">${sign}</span>` +
          `<span class="ml-idv-text">${content}</span>` +
          `</div>`;
      }
      if (afterOpen) {
        linesHtml += renderContextLines(hunk.collapsedAfter);
      }

      return `${expandBeforeBtn}<div class="${linesCls}"><div class="ml-idv-lines-track">${linesHtml}</div></div>${expandAfterBtn}`;
    }

    function renderSplitBody(hunk, isProse) {
      if (hunk.status !== "pending") {
        return renderUnifiedBody(hunk, isProse);
      }
      const rows = Array.isArray(hunk.rows) ? hunk.rows : [];
      const hasBefore = Array.isArray(hunk.collapsedBefore) && hunk.collapsedBefore.length > 0;
      const hasAfter = Array.isArray(hunk.collapsedAfter) && hunk.collapsedAfter.length > 0;
      const beforeOpen = hasBefore && expandedBefore.has(hunk.id);
      const afterOpen = hasAfter && expandedAfter.has(hunk.id);

      const leftRows = [];
      const rightRows = [];

      if (beforeOpen) {
        for (let b = 0; b < hunk.collapsedBefore.length; b++) {
          const c = hunk.collapsedBefore[b];
          const item = { kind: "ctx", oldLn: c.ln, newLn: c.ln, plain: c.text != null ? c.text : c.plain };
          leftRows.push(item);
          rightRows.push(item);
        }
      }

      let i = 0;
      while (i < rows.length) {
        const r = rows[i];
        if (r.kind === "ctx") {
          leftRows.push(r);
          rightRows.push(r);
          i += 1;
        } else {
          const dels = [];
          const adds = [];
          while (i < rows.length && rows[i].kind === "del") dels.push(rows[i++]);
          while (i < rows.length && rows[i].kind === "add") adds.push(rows[i++]);
          const maxLen = Math.max(dels.length, adds.length);
          for (let k = 0; k < maxLen; k++) {
            leftRows.push(dels[k] || { kind: "empty" });
            rightRows.push(adds[k] || { kind: "empty" });
          }
        }
      }

      if (afterOpen) {
        for (let a = 0; a < hunk.collapsedAfter.length; a++) {
          const c = hunk.collapsedAfter[a];
          const item = { kind: "ctx", oldLn: c.ln, newLn: c.ln, plain: c.text != null ? c.text : c.plain };
          leftRows.push(item);
          rightRows.push(item);
        }
      }

      const paintCol = (arr, side) => {
        let html = "";
        for (let idx = 0; idx < arr.length; idx++) {
          const r = arr[idx];
          if (r.kind === "empty") {
            html += `<div class="ml-idv-line is-empty"><span class="ml-idv-ln"></span><span class="ml-idv-sign"> </span><span class="ml-idv-text">&nbsp;</span></div>`;
            continue;
          }
          const cls = r.kind === "del" ? "is-del" : r.kind === "add" ? "is-add" : "is-ctx";
          const sign = r.kind === "del" ? "−" : r.kind === "add" ? "+" : " ";
          const ln = side === "left" ? (r.oldLn || "") : (r.newLn != null ? r.newLn : (r.oldLn || ""));
          const content = r.segs ? renderSegments(r.segs, r.kind) : esc(getRowPlain(r, side === "left" ? "old" : "new"));
          html +=
            `<div class="ml-idv-line ${cls}">` +
            `<span class="ml-idv-ln">${esc(ln)}</span>` +
            `<span class="ml-idv-sign">${sign}</span>` +
            `<span class="ml-idv-text">${content}</span>` +
            `</div>`;
        }
        return html;
      };

      const expandBeforeBtn =
        hasBefore && !beforeOpen
          ? `<button type="button" class="ml-idv-ctx-expand" data-idv-act="expand-before" data-hunk="${esc(hunk.id)}">↕ 展开上方 ${hunk.collapsedBefore.length} 行未修改上下文</button>`
          : "";
      const expandAfterBtn =
        hasAfter && !afterOpen
          ? `<button type="button" class="ml-idv-ctx-expand" data-idv-act="expand-after" data-hunk="${esc(hunk.id)}">↕ 展开下方 ${hunk.collapsedAfter.length} 行未修改上下文</button>`
          : "";

      return (
        `${expandBeforeBtn}` +
        `<div class="ml-idv-split${isProse ? " is-prose" : ""}">` +
        `<div class="ml-idv-split-col"><div class="ml-idv-split-label">修改前</div><div class="ml-idv-lines-track">${paintCol(leftRows, "left")}</div></div>` +
        `<div class="ml-idv-split-col"><div class="ml-idv-split-label">修改后</div><div class="ml-idv-lines-track">${paintCol(rightRows, "right")}</div></div>` +
        `</div>` +
        `${expandAfterBtn}`
      );
    }

    function renderHunkActionsHtml(hunk) {
      const disabledAttr = applyStatus === "applying" ? " disabled" : "";
      if (hunk.status === "pending") {
        const yHint = keyboardShortcuts ? ' <span class="ml-idv-kbd">Y</span>' : "";
        const nHint = keyboardShortcuts ? ' <span class="ml-idv-kbd">N</span>' : "";
        return (
          `<button type="button" class="ml-idv-btn ml-idv-btn--accept" data-idv-act="accept" data-hunk="${esc(hunk.id)}"${disabledAttr}>接受${yHint}</button>` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--reject" data-idv-act="reject" data-hunk="${esc(hunk.id)}"${disabledAttr}>拒绝${nHint}</button>`
        );
      }
      return `<button type="button" class="ml-idv-btn ml-idv-btn--ghost" data-idv-act="revert" data-hunk="${esc(hunk.id)}"${disabledAttr}>撤回此块</button>`;
    }

    function renderHunkArticleHtml(hunk, section) {
      const isFocused = hunk.id === focusedHunkId;
      const statusCls = hunk.status === "accepted" ? "is-accepted" : hunk.status === "rejected" ? "is-rejected" : "";
      const badge = getStatusBadgeMeta(hunk.status);
      const reasonText = hunk.why || hunk.reason || "差异变更块";
      const isProse = section && section.kind === "prose";
      const bodyHtml = viewMode === "split" ? renderSplitBody(hunk, isProse) : renderUnifiedBody(hunk, isProse);

      return (
        `<article class="ml-idv-hunk ${statusCls}${isFocused ? " is-focused" : ""}" data-hunk-id="${esc(hunk.id)}">` +
        `<div class="ml-idv-hunk-head">` +
        `<div class="ml-idv-hunk-heading">` +
        `<h3 class="ml-idv-hunk-reason">${esc(reasonText)}</h3>` +
        `<div class="ml-idv-hunk-meta">` +
        `<span class="ml-idv-status-badge ${badge.cls}" data-hunk-badge="${esc(hunk.id)}">${esc(badge.label)}</span>` +
        `${hunk.meta ? `<span class="ml-idv-hunk-submeta">${esc(hunk.meta)}</span>` : ""}` +
        `</div>` +
        `</div>` +
        `<div class="ml-idv-hunk-actions" data-hunk-actions="${esc(hunk.id)}">${renderHunkActionsHtml(hunk)}</div>` +
        `</div>` +
        `<div class="ml-idv-hunk-body" data-hunk-body="${esc(hunk.id)}">${bodyHtml}</div>` +
        `</article>`
      );
    }

    function renderApplyBarHtml(counts) {
      if (!doc || counts.total === 0) return "";

      // State 1: Host Apply Failure + Honest Recovery (Preserves all prior hunk decisions)
      if (applyStatus === "failed") {
        const err = normalizeError(applyError);
        const keptSummary = `已接受 ${counts.accepted} 处 · 已拒绝 ${counts.rejected} 处${counts.pending > 0 ? ` · 待审 ${counts.pending} 处` : ""}`;
        return (
          `<div class="ml-idv-status-bar is-failed" role="alert">` +
          `<div class="ml-idv-status-copy">` +
          `<div class="ml-idv-status-title">${esc(err.title)}</div>` +
          `<p class="ml-idv-status-desc">${esc(err.reason)}</p>` +
          `<p class="ml-idv-status-keep">此前审阅决定已完整保留（${esc(keptSummary)}），不会因本次写入失败而丢失。</p>` +
          `</div>` +
          `<div class="ml-idv-status-actions">` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="clear-error">返回调整审阅</button>` +
          `${err.canRetry && counts.accepted > 0 ? `<button type="button" class="ml-idv-btn ml-idv-btn--primary" data-idv-act="apply">重试写入</button>` : ""}` +
          `</div>` +
          `</div>`
        );
      }

      // State 2: Requesting Host Write (Stage 2 — Never Auto-Fakes Completion)
      if (applyStatus === "applying") {
        return (
          `<div class="ml-idv-status-bar is-applying" role="status" aria-live="polite">` +
          `<div class="ml-idv-status-copy">` +
          `<div class="ml-idv-status-title"><span class="ml-idv-pulse" aria-hidden="true"></span><span>正在请求宿主写入…</span></div>` +
          `<p class="ml-idv-status-desc">正在等待宿主应用已接受的 ${counts.accepted} 处改动并返回校验结果，收到确认前不会提前标记完成。</p>` +
          `</div>` +
          `<div class="ml-idv-status-actions">` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--primary" disabled aria-busy="true">正在请求宿主写入…</button>` +
          `</div>` +
          `</div>`
        );
      }

      // State 3: Host Verified Write Complete (Stage 3)
      if (applyStatus === "applied") {
        const defaultMsg = `宿主已确认写入 ${counts.accepted} 处改动${counts.rejected ? `，跳过 ${counts.rejected} 处` : ""}${counts.pending ? `（另有 ${counts.pending} 处未审）` : ""}。`;
        return (
          `<div class="ml-idv-status-bar is-applied" role="status" aria-live="polite">` +
          `<div class="ml-idv-status-copy">` +
          `<div class="ml-idv-status-title">已写入工作区</div>` +
          `<p class="ml-idv-status-desc">${esc(applyMessage || defaultMsg)}</p>` +
          `</div>` +
          `<div class="ml-idv-status-actions">` +
          `${history.length > 0 ? `<button type="button" class="ml-idv-btn ml-idv-btn--ghost" data-idv-act="undo">撤回上一步</button>` : ""}` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="reset">重新审阅</button>` +
          `</div>` +
          `</div>`
        );
      }

      // State 4: All Rejected (Independent Calm State — ZERO Apply Button, Distinct From Failure)
      if (counts.pending === 0 && counts.accepted === 0) {
        return (
          `<div class="ml-idv-status-bar is-all-rejected" role="status" aria-live="polite">` +
          `<div class="ml-idv-status-copy">` +
          `<div class="ml-idv-status-title">已全部拒绝 · 工作区保持原样</div>` +
          `<p class="ml-idv-status-desc">已拒绝全部 ${counts.rejected} 处提议改动，未向工作区写入任何文件。</p>` +
          `</div>` +
          `<div class="ml-idv-status-actions">` +
          `${history.length > 0 ? `<button type="button" class="ml-idv-btn ml-idv-btn--ghost" data-idv-act="undo">撤回上一步</button>` : ""}` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="reset">重新审阅</button>` +
          `</div>` +
          `</div>`
        );
      }

      // State 5: Review Decisions Made (All Accepted or Partial Accepted — Stage 1 Only, Not Yet Written)
      if (counts.accepted > 0) {
        const isAllAccepted = counts.accepted === counts.total;
        const title = isAllAccepted
          ? `已全部接受 ${counts.accepted} 处改动，待宿主写入`
          : `已挑选 ${counts.accepted} 处接受、${counts.rejected} 处拒绝${counts.pending > 0 ? `（${counts.pending} 处待审）` : ""}`;
        const ctaLabel = isAllAccepted
          ? `应用全部 ${counts.accepted} 处改动`
          : `应用已接受的 ${counts.accepted} 处改动`;
        return (
          `<div class="ml-idv-status-bar is-ready" role="status" aria-live="polite">` +
          `<div class="ml-idv-status-copy">` +
          `<div class="ml-idv-status-title">${esc(title)}</div>` +
          `<p class="ml-idv-status-desc">仅完成审阅决策，尚未写入工作区。确认无误后点击右侧按钮提交宿主写入。</p>` +
          `</div>` +
          `<div class="ml-idv-status-actions">` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--quiet-outline" data-idv-act="reset">重新审阅</button>` +
          `<button type="button" class="ml-idv-btn ml-idv-btn--primary" data-idv-act="apply">${esc(ctaLabel)}</button>` +
          `</div>` +
          `</div>`
        );
      }

      return "";
    }

    function syncStickyOffsets() {
      if (destroyed) return;
      const tb = rootEl.querySelector("[data-idv-toolbar]");
      if (!tb) return;
      const h = Math.max(0, Math.ceil(tb.getBoundingClientRect().height) - 1);
      rootEl.style.setProperty("--idv-toolbar-h", `${h}px`);
    }

    function scheduleStickySync() {
      if (rafStickyId) global.cancelAnimationFrame(rafStickyId);
      rafStickyId = global.requestAnimationFrame(() => {
        rafStickyId = 0;
        syncStickyOffsets();
      });
    }

    function observeToolbar() {
      if (toolbarObserver) {
        toolbarObserver.disconnect();
        toolbarObserver = null;
      }
      const tb = rootEl.querySelector("[data-idv-toolbar]");
      if (tb && typeof global.ResizeObserver === "function") {
        toolbarObserver = new global.ResizeObserver(() => syncStickyOffsets());
        toolbarObserver.observe(tb);
      }
      syncStickyOffsets();
    }

    function renderFull() {
      if (destroyed) return;
      applyRootAttributes();
      if (!doc) {
        rootEl.innerHTML = "";
        return;
      }

      const counts = getCounts();
      const sections = Array.isArray(doc.sections) ? doc.sections : [];
      const undoKbd = keyboardShortcuts ? ' <span class="ml-idv-kbd">⌘Z</span>' : "";
      const undoDisabled = history.length === 0 || applyStatus === "applying" ? " disabled" : "";

      const headerHtml =
        cfg.showHeader !== false && (doc.title || doc.reason || doc.impact)
          ? `<header class="ml-idv-header">` +
            `${doc.title ? `<h2 class="ml-idv-title">${esc(doc.title)}</h2>` : ""}` +
            `${doc.reason ? `<p class="ml-idv-intent">${esc(doc.reason)}</p>` : ""}` +
            `<div class="ml-idv-impact-row">` +
            `${doc.impact ? `<span>影响范围：<strong>${esc(doc.impact)}</strong></span><span class="ml-idv-impact-dot" aria-hidden="true">·</span>` : ""}` +
            `<span>${sections.length} 个变更区块 · ${counts.total} 处改动</span>` +
            `${doc.meta ? `<span class="ml-idv-impact-dot" aria-hidden="true">·</span><span>${esc(doc.meta)}</span>` : ""}` +
            `</div>` +
            `</header>`
          : "";

      const segHtml =
        cfg.showViewToggle !== false && !compact
          ? `<div class="ml-idv-seg" role="radiogroup" aria-label="差异对比视图" data-idv-desktop-seg>` +
            `<button type="button" role="radio" class="ml-idv-seg-btn${viewMode === "unified" ? " is-active" : ""}" data-idv-act="mode" data-mode="unified" aria-checked="${viewMode === "unified"}">单栏</button>` +
            `<button type="button" role="radio" class="ml-idv-seg-btn${viewMode === "split" ? " is-active" : ""}" data-idv-act="mode" data-mode="split" aria-checked="${viewMode === "split"}">双栏</button>` +
            `</div>`
          : "";

      let sectionsHtml = "";
      for (let s = 0; s < sections.length; s++) {
        const sec = sections[s];
        const secHunks = Array.isArray(sec.hunks) ? sec.hunks : [];
        let secPending = 0;
        let hunksHtml = "";
        for (let h = 0; h < secHunks.length; h++) {
          if (secHunks[h].status === "pending") secPending += 1;
          hunksHtml += renderHunkArticleHtml(secHunks[h], sec);
        }
        sectionsHtml +=
          `<section class="ml-idv-section" data-idv-section="${esc(sec.id)}">` +
          `<div class="ml-idv-sec-head">` +
          `<div class="ml-idv-sec-title">` +
          `<span>${esc(sec.title || sec.path || "")}</span>` +
          `${sec.path ? `<span class="ml-idv-sec-path">${esc(sec.path)}</span>` : ""}` +
          `</div>` +
          `<span class="ml-idv-sec-stat" data-sec-stat="${esc(sec.id)}">${secPending > 0 ? `${secPending} 处待审` : "已完成"}</span>` +
          `</div>` +
          `${hunksHtml}` +
          `</section>`;
      }

      rootEl.innerHTML =
        `${headerHtml}` +
        `<div class="ml-idv-toolbar" data-idv-toolbar>` +
        `<div class="ml-idv-tb-left">` +
        `<span class="ml-idv-progress" data-idv-progress aria-live="polite">${buildProgressHtml(counts)}</span>` +
        `<button type="button" class="ml-idv-btn ml-idv-btn--ghost" data-idv-act="undo" data-idv-undo${undoDisabled}>撤销${undoKbd}</button>` +
        `</div>` +
        `<div class="ml-idv-tb-right">` +
        `${segHtml}` +
        `${!compact ? `<button type="button" class="ml-idv-btn ml-idv-btn--ghost${showMeta ? " is-on" : ""}" data-idv-act="toggle-meta" data-idv-meta aria-pressed="${showMeta}">行号与路径</button>` : ""}` +
        `<span data-idv-primary-slot>${buildToolbarPrimarySlotHtml(counts)}</span>` +
        `</div>` +
        `</div>` +
        `<div class="ml-idv-sections">${sectionsHtml}</div>` +
        `<div class="ml-idv-apply-region" data-idv-apply-region>${renderApplyBarHtml(counts)}</div>`;

      observeToolbar();
      scheduleStickySync();
    }

    /* Targeted O(1) DOM patches so single-hunk actions never rebuild 1000+ lines */
    function patchToolbarAndApplyBar() {
      if (destroyed || !doc) return;
      const counts = getCounts();
      const progEl = rootEl.querySelector("[data-idv-progress]");
      if (progEl) progEl.innerHTML = buildProgressHtml(counts);

      const undoBtn = rootEl.querySelector("[data-idv-undo]");
      if (undoBtn) {
        undoBtn.disabled = history.length === 0 || applyStatus === "applying";
      }

      const primarySlot = rootEl.querySelector("[data-idv-primary-slot]");
      if (primarySlot) {
        primarySlot.innerHTML = buildToolbarPrimarySlotHtml(counts);
      }

      const applyRegion = rootEl.querySelector("[data-idv-apply-region]");
      if (applyRegion) {
        applyRegion.innerHTML = renderApplyBarHtml(counts);
      }

      scheduleStickySync();
    }

    function patchFocusClasses(prevId, nextId) {
      if (prevId && prevId !== nextId) {
        const prevEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(prevId)}"]`);
        if (prevEl) prevEl.classList.remove("is-focused");
      }
      if (nextId) {
        const nextEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(nextId)}"]`);
        if (nextEl) nextEl.classList.add("is-focused");
      }
    }

    function patchSectionStat(section) {
      if (!section) return;
      const statEl = rootEl.querySelector(`[data-sec-stat="${cssEscape(section.id)}"]`);
      if (!statEl) return;
      let pending = 0;
      const hunks = Array.isArray(section.hunks) ? section.hunks : [];
      for (let i = 0; i < hunks.length; i++) {
        if (hunks[i].status === "pending") pending += 1;
      }
      statEl.textContent = pending > 0 ? `${pending} 处待审` : "已完成";
    }

    function patchSingleHunkDom(hunkId, animateHeight) {
      const entry = hunkMap.get(hunkId);
      if (!entry) return;
      const { hunk, section } = entry;
      const article = rootEl.querySelector(`[data-hunk-id="${cssEscape(hunkId)}"]`);
      if (!article) return;

      const bodyEl = article.querySelector(`[data-hunk-body="${cssEscape(hunkId)}"]`);
      const startH = animateHeight && bodyEl && !isReducedMotion() ? bodyEl.getBoundingClientRect().height : 0;

      article.classList.toggle("is-accepted", hunk.status === "accepted");
      article.classList.toggle("is-rejected", hunk.status === "rejected");
      article.classList.toggle("is-focused", hunk.id === focusedHunkId);

      const badgeEl = article.querySelector(`[data-hunk-badge="${cssEscape(hunkId)}"]`);
      if (badgeEl) {
        const badge = getStatusBadgeMeta(hunk.status);
        badgeEl.className = `ml-idv-status-badge ${badge.cls}`.trim();
        badgeEl.textContent = badge.label;
      }

      const actionsEl = article.querySelector(`[data-hunk-actions="${cssEscape(hunkId)}"]`);
      if (actionsEl) {
        actionsEl.innerHTML = renderHunkActionsHtml(hunk);
      }

      if (bodyEl) {
        const isProse = section && section.kind === "prose";
        bodyEl.innerHTML = viewMode === "split" ? renderSplitBody(hunk, isProse) : renderUnifiedBody(hunk, isProse);
        if (animateHeight && startH > 0 && !isReducedMotion()) {
          bodyEl.style.height = "";
          const endH = bodyEl.getBoundingClientRect().height;
          if (Math.abs(endH - startH) > 4) {
            bodyEl.style.height = `${startH}px`;
            // Force reflow once to bridge height smoothly
            bodyEl.getBoundingClientRect();
            bodyEl.style.height = `${endH}px`;
            scheduleTimeout(() => {
              if (bodyEl && bodyEl.isConnected) bodyEl.style.height = "";
            }, resolveDuration + 30);
          }
        }
      }

      patchSectionStat(section);
    }

    function syncAllHunkBadgesAndDisabled() {
      for (let i = 0; i < allHunks.length; i++) {
        const h = allHunks[i];
        const badgeEl = rootEl.querySelector(`[data-hunk-badge="${cssEscape(h.id)}"]`);
        if (badgeEl) {
          const badge = getStatusBadgeMeta(h.status);
          badgeEl.className = `ml-idv-status-badge ${badge.cls}`.trim();
          badgeEl.textContent = badge.label;
        }
        const actionsEl = rootEl.querySelector(`[data-hunk-actions="${cssEscape(h.id)}"]`);
        if (actionsEl) {
          actionsEl.innerHTML = renderHunkActionsHtml(h);
        }
      }
    }

    function invalidateApplyStateIfNeeded() {
      if (applyStatus !== "idle") {
        applyToken += 1;
        applyStatus = "idle";
        applyMessage = "";
        applyError = null;
        if (doc) {
          doc.applyStatus = "idle";
          doc.applied = false;
          doc.applyMessage = "";
          doc.applyError = null;
        }
        syncAllHunkBadgesAndDisabled();
      }
    }

    function decideHunk(hunkId, nextStatus, recordHistory = true) {
      if (destroyed || !doc || applyStatus === "applying") return false;
      if (nextStatus !== "accepted" && nextStatus !== "rejected" && nextStatus !== "pending") return false;
      const entry = hunkMap.get(hunkId);
      if (!entry) return false;
      const target = entry.hunk;
      if (target.status === nextStatus) return false;

      const prevStatus = target.status;
      const prevFocused = focusedHunkId;

      if (recordHistory !== false) {
        history.push({
          type: "single",
          changes: [{ hunkId: target.id, prevStatus }],
          prevFocusedId: prevFocused
        });
      }

      target.status = nextStatus;
      invalidateApplyStateIfNeeded();

      if (nextStatus !== "pending") {
        let nextPending = null;
        for (let i = entry.index + 1; i < allHunks.length; i++) {
          if (allHunks[i].status === "pending") {
            nextPending = allHunks[i];
            break;
          }
        }
        if (!nextPending) {
          for (let i = 0; i < entry.index; i++) {
            if (allHunks[i].status === "pending") {
              nextPending = allHunks[i];
              break;
            }
          }
        }
        focusedHunkId = nextPending ? nextPending.id : target.id;
      } else {
        focusedHunkId = target.id;
      }

      patchSingleHunkDom(target.id, true);
      patchFocusClasses(prevFocused, focusedHunkId);
      patchToolbarAndApplyBar();

      if (typeof cfg.onDecisionChange === "function") {
        cfg.onDecisionChange(doc, getCounts(), { action: "decide", hunkId: target.id, status: nextStatus });
      }
      return true;
    }

    function acceptRemaining() {
      if (destroyed || !doc || applyStatus === "applying") return 0;
      const changes = [];
      for (let i = 0; i < allHunks.length; i++) {
        const h = allHunks[i];
        if (h.status === "pending") {
          changes.push({ hunkId: h.id, prevStatus: "pending" });
          h.status = "accepted";
        }
      }
      if (!changes.length) return 0;

      history.push({
        type: "batch",
        label: "acceptRemaining",
        changes,
        prevFocusedId: focusedHunkId
      });

      invalidateApplyStateIfNeeded();
      for (let i = 0; i < changes.length; i++) {
        patchSingleHunkDom(changes[i].hunkId, false);
      }
      patchToolbarAndApplyBar();

      if (typeof cfg.onDecisionChange === "function") {
        cfg.onDecisionChange(doc, getCounts(), { action: "acceptRemaining", count: changes.length });
      }
      return changes.length;
    }

    function rejectAll() {
      if (destroyed || !doc || applyStatus === "applying") return 0;
      const changes = [];
      for (let i = 0; i < allHunks.length; i++) {
        const h = allHunks[i];
        if (h.status !== "rejected") {
          changes.push({ hunkId: h.id, prevStatus: h.status });
          h.status = "rejected";
        }
      }
      if (!changes.length) return 0;

      history.push({
        type: "batch",
        label: "rejectAll",
        changes,
        prevFocusedId: focusedHunkId
      });

      invalidateApplyStateIfNeeded();
      for (let i = 0; i < changes.length; i++) {
        patchSingleHunkDom(changes[i].hunkId, false);
      }
      patchToolbarAndApplyBar();

      if (typeof cfg.onDecisionChange === "function") {
        cfg.onDecisionChange(doc, getCounts(), { action: "rejectAll", count: changes.length });
      }
      return changes.length;
    }

    function undoLast() {
      if (destroyed || !doc || applyStatus === "applying") return false;
      const entry = history.pop();
      if (!entry || !Array.isArray(entry.changes) || !entry.changes.length) return false;

      const prevFocused = focusedHunkId;
      for (let i = 0; i < entry.changes.length; i++) {
        const ch = entry.changes[i];
        const item = hunkMap.get(ch.hunkId);
        if (item) {
          item.hunk.status = ch.prevStatus;
        }
      }

      // Always reset applyStatus back to idle cleanly when undoing
      applyToken += 1;
      applyStatus = "idle";
      applyMessage = "";
      applyError = null;
      doc.applyStatus = "idle";
      doc.applied = false;
      doc.applyMessage = "";
      doc.applyError = null;

      focusedHunkId = entry.changes[0].hunkId || entry.prevFocusedId || focusedHunkId;

      const animateSingle = entry.changes.length === 1;
      for (let i = 0; i < entry.changes.length; i++) {
        patchSingleHunkDom(entry.changes[i].hunkId, animateSingle);
      }
      syncAllHunkBadgesAndDisabled();
      patchFocusClasses(prevFocused, focusedHunkId);
      patchToolbarAndApplyBar();

      const counts = getCounts();
      if (typeof cfg.onUndo === "function") cfg.onUndo(entry, counts);
      if (typeof cfg.onDecisionChange === "function") {
        cfg.onDecisionChange(doc, counts, { action: "undo", entry });
      }
      return true;
    }

    function markApplied(message) {
      if (destroyed || !doc) return;
      applyToken += 1;
      applyStatus = "applied";
      applyMessage = message != null ? String(message) : "";
      applyError = null;
      doc.applyStatus = "applied";
      doc.applied = true;
      doc.applyMessage = applyMessage;
      doc.applyError = null;

      syncAllHunkBadgesAndDisabled();
      patchToolbarAndApplyBar();

      if (typeof cfg.onApplyStateChange === "function") {
        cfg.onApplyStateChange({ applyStatus: "applied", message: applyMessage, counts: getCounts() });
      }
    }

    function markFailed(errorInfo) {
      if (destroyed || !doc) return;
      applyToken += 1;
      applyStatus = "failed";
      applyError = normalizeError(errorInfo);
      applyMessage = "";
      doc.applyStatus = "failed";
      doc.applied = false;
      doc.applyError = applyError;
      doc.applyMessage = "";

      syncAllHunkBadgesAndDisabled();
      patchToolbarAndApplyBar();

      if (typeof cfg.onApplyStateChange === "function") {
        cfg.onApplyStateChange({ applyStatus: "failed", error: applyError, counts: getCounts() });
      }
    }

    function clearApplyError() {
      if (destroyed || !doc) return;
      applyToken += 1;
      applyStatus = "idle";
      applyError = null;
      applyMessage = "";
      doc.applyStatus = "idle";
      doc.applied = false;
      doc.applyError = null;
      doc.applyMessage = "";

      syncAllHunkBadgesAndDisabled();
      patchToolbarAndApplyBar();

      if (typeof cfg.onApplyStateChange === "function") {
        cfg.onApplyStateChange({ applyStatus: "idle", counts: getCounts() });
      }
    }

    function requestApply() {
      if (destroyed || !doc || applyStatus === "applying") return false;
      const counts = getCounts();
      if (counts.accepted === 0) return false;

      const isRetry = applyStatus === "failed";
      applyToken += 1;
      const myToken = applyToken;

      applyStatus = "applying";
      applyError = null;
      applyMessage = "";
      doc.applyStatus = "applying";
      doc.applied = false;
      doc.applyError = null;
      doc.applyMessage = "";

      syncAllHunkBadgesAndDisabled();
      patchToolbarAndApplyBar();

      const acceptedHunks = [];
      const rejectedHunks = [];
      const pendingHunks = [];
      for (let i = 0; i < allHunks.length; i++) {
        const h = allHunks[i];
        if (h.status === "accepted") acceptedHunks.push(h);
        else if (h.status === "rejected") rejectedHunks.push(h);
        else pendingHunks.push(h);
      }

      const payload = {
        doc,
        counts,
        acceptedHunks,
        rejectedHunks,
        pendingHunks,
        resolution: counts.accepted === counts.total ? "all_accepted" : "partial_accepted",
        isRetry
      };

      const hostApi = {
        markApplied(note) {
          if (destroyed || myToken !== applyToken) return;
          markApplied(note);
        },
        markFailed(err) {
          if (destroyed || myToken !== applyToken) return;
          markFailed(err);
        },
        resetApplyState() {
          if (destroyed || myToken !== applyToken) return;
          clearApplyError();
        }
      };

      if (typeof cfg.onApplyStateChange === "function") {
        cfg.onApplyStateChange({ applyStatus: "applying", counts, isRetry });
      }

      if (typeof cfg.onApplyResolved === "function") {
        try {
          cfg.onApplyResolved(payload, hostApi);
        } catch (err) {
          hostApi.markFailed({
            title: "宿主写入调用异常",
            reason: err && err.message ? err.message : String(err),
            canRetry: true
          });
        }
      } else if (cfg.autoResolveLocal === true) {
        const delay = isReducedMotion() ? 160 : 420;
        scheduleTimeout(() => {
          hostApi.markApplied(`已本地模拟应用 ${counts.accepted} 处改动。`);
        }, delay);
      }

      return true;
    }

    function findReadingAnchor() {
      const containerTop =
        scrollEl === global ? 0 : scrollEl.getBoundingClientRect().top;
      const containerBottom =
        scrollEl === global ? global.innerHeight : scrollEl.getBoundingClientRect().bottom;

      if (focusedHunkId) {
        const fEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(focusedHunkId)}"]`);
        if (fEl) {
          const r = fEl.getBoundingClientRect();
          if (r.bottom > containerTop + 40 && r.top < containerBottom - 40) {
            return { id: focusedHunkId, top: r.top };
          }
        }
      }

      const nodes = rootEl.querySelectorAll("[data-hunk-id]");
      for (let i = 0; i < nodes.length; i++) {
        const r = nodes[i].getBoundingClientRect();
        if (r.bottom > containerTop + 56) {
          return { id: nodes[i].getAttribute("data-hunk-id"), top: r.top };
        }
      }
      return null;
    }

    function switchViewMode(nextMode) {
      const normalized = nextMode === "split" ? "split" : "unified";
      if (normalized === viewMode) return;

      const anchor = findReadingAnchor();
      viewMode = normalized;
      renderFull();

      if (anchor && anchor.id) {
        const afterEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(anchor.id)}"]`);
        if (afterEl) {
          const delta = afterEl.getBoundingClientRect().top - anchor.top;
          if (Math.abs(delta) > 1) {
            if (scrollEl === global) {
              global.scrollBy(0, delta);
            } else {
              scrollEl.scrollTop += delta;
            }
          }
        }
      }

      if (typeof cfg.onViewModeChange === "function") {
        cfg.onViewModeChange(viewMode);
      }
    }

    function resetAll() {
      if (destroyed || !doc) return;
      applyToken += 1;
      for (let i = 0; i < allHunks.length; i++) {
        allHunks[i].status = "pending";
      }
      history = [];
      expandedBefore.clear();
      expandedAfter.clear();
      applyStatus = "idle";
      applyMessage = "";
      applyError = null;
      doc.applyStatus = "idle";
      doc.applied = false;
      doc.applyMessage = "";
      doc.applyError = null;
      focusedHunkId = allHunks[0] ? allHunks[0].id : null;
      renderFull();

      if (typeof cfg.onDecisionChange === "function") {
        cfg.onDecisionChange(doc, getCounts(), { action: "reset" });
      }
    }

    function setOptions(patch) {
      if (destroyed || !patch) return;
      let needsFullRender = false;

      if (patch.showMeta !== undefined) {
        showMeta = Boolean(patch.showMeta);
        rootEl.classList.toggle("show-meta", showMeta);
        const metaBtn = rootEl.querySelector("[data-idv-meta]");
        if (metaBtn) {
          metaBtn.classList.toggle("is-on", showMeta);
          metaBtn.setAttribute("aria-pressed", String(showMeta));
        }
      }
      if (patch.compact !== undefined && Boolean(patch.compact) !== compact) {
        compact = Boolean(patch.compact);
        needsFullRender = true;
      }
      if (patch.keyboardShortcuts !== undefined && Boolean(patch.keyboardShortcuts) !== keyboardShortcuts) {
        keyboardShortcuts = Boolean(patch.keyboardShortcuts);
        needsFullRender = true;
      }
      if (patch.resolveDuration !== undefined) {
        resolveDuration = clamp(patch.resolveDuration, 80, 500);
        rootEl.style.setProperty("--idv-dur", `${resolveDuration}ms`);
      }
      if (patch.theme !== undefined) {
        cfg.theme = patch.theme;
        applyRootAttributes();
      }
      if (patch.stickyTop !== undefined) {
        cfg.stickyTop = patch.stickyTop;
        applyRootAttributes();
      }
      if (patch.viewMode !== undefined) {
        switchViewMode(patch.viewMode);
        return;
      }

      if (needsFullRender) {
        renderFull();
      } else {
        scheduleStickySync();
      }
    }

    function loadDocument(nextDoc) {
      if (destroyed) return;
      applyToken += 1;
      doc = nextDoc || null;
      history = [];
      expandedBefore.clear();
      expandedAfter.clear();
      rebuildIndexes();

      applyStatus = normalizeApplyStatus(doc);
      applyMessage = doc && doc.applyMessage ? String(doc.applyMessage) : "";
      applyError = doc && applyStatus === "failed" ? normalizeError(doc.applyError) : null;
      if (doc) {
        doc.applyStatus = applyStatus;
        doc.applied = applyStatus === "applied";
      }

      let firstPending = null;
      for (let i = 0; i < allHunks.length; i++) {
        if (allHunks[i].status === "pending") {
          firstPending = allHunks[i];
          break;
        }
      }
      focusedHunkId = firstPending ? firstPending.id : (allHunks[0] ? allHunks[0].id : null);

      renderFull();
      if (cfg.resetScrollOnLoad !== false && scrollEl !== global) {
        scrollEl.scrollTop = 0;
      }
    }

    /* Single Delegated Click Listener on rootEl (Zero per-hunk rebinding overhead) */
    function onRootClick(e) {
      if (destroyed) return;
      const actEl = e.target.closest("[data-idv-act]");
      if (actEl && rootEl.contains(actEl)) {
        const act = actEl.getAttribute("data-idv-act");
        const hunkId = actEl.getAttribute("data-hunk");
        if (act === "accept" && hunkId) {
          e.stopPropagation();
          decideHunk(hunkId, "accepted", true);
          return;
        }
        if (act === "reject" && hunkId) {
          e.stopPropagation();
          decideHunk(hunkId, "rejected", true);
          return;
        }
        if (act === "revert" && hunkId) {
          e.stopPropagation();
          decideHunk(hunkId, "pending", true);
          return;
        }
        if (act === "expand-before" && hunkId) {
          e.stopPropagation();
          expandedBefore.add(hunkId);
          patchSingleHunkDom(hunkId, true);
          return;
        }
        if (act === "expand-after" && hunkId) {
          e.stopPropagation();
          expandedAfter.add(hunkId);
          patchSingleHunkDom(hunkId, true);
          return;
        }
        if (act === "mode") {
          switchViewMode(actEl.getAttribute("data-mode"));
          return;
        }
        if (act === "toggle-meta") {
          setOptions({ showMeta: !showMeta });
          return;
        }
        if (act === "undo") {
          undoLast();
          return;
        }
        if (act === "accept-remaining") {
          acceptRemaining();
          return;
        }
        if (act === "apply") {
          requestApply();
          return;
        }
        if (act === "clear-error") {
          clearApplyError();
          return;
        }
        if (act === "reset") {
          resetAll();
          return;
        }
      }

      const hunkCard = e.target.closest("[data-hunk-id]");
      if (hunkCard && rootEl.contains(hunkCard)) {
        const id = hunkCard.getAttribute("data-hunk-id");
        if (id && id !== focusedHunkId) {
          const prev = focusedHunkId;
          focusedHunkId = id;
          patchFocusClasses(prev, focusedHunkId);
        }
      }
    }

    function onWindowResize() {
      scheduleStickySync();
    }

    function onDocumentKeyDown(e) {
      if (destroyed || !keyboardShortcuts || !rootEl.isConnected || !doc) return;
      if (e.target && (e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;

      // Never hijack keys if focus belongs to another Inline Diff Viewer instance
      const active = document.activeElement;
      if (active && active !== document.body) {
        const activeIdv = active.closest && active.closest(".ml-idv");
        if (activeIdv && activeIdv !== rootEl) return;
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
        if (history.length > 0 && applyStatus !== "applying") {
          e.preventDefault();
          undoLast();
        }
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey || !allHunks.length) return;

      const curEntry = focusedHunkId ? hunkMap.get(focusedHunkId) : null;
      const idx = curEntry ? curEntry.index : 0;
      const key = e.key.toLowerCase();

      if (key === "j") {
        e.preventDefault();
        const prev = focusedHunkId;
        focusedHunkId = allHunks[(idx + 1) % allHunks.length].id;
        patchFocusClasses(prev, focusedHunkId);
        const targetEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(focusedHunkId)}"]`);
        if (targetEl) targetEl.scrollIntoView({ block: "nearest", behavior: isReducedMotion() ? "auto" : "smooth" });
      } else if (key === "k") {
        e.preventDefault();
        const prev = focusedHunkId;
        focusedHunkId = allHunks[(idx - 1 + allHunks.length) % allHunks.length].id;
        patchFocusClasses(prev, focusedHunkId);
        const targetEl = rootEl.querySelector(`[data-hunk-id="${cssEscape(focusedHunkId)}"]`);
        if (targetEl) targetEl.scrollIntoView({ block: "nearest", behavior: isReducedMotion() ? "auto" : "smooth" });
      } else if (key === "y" && focusedHunkId) {
        const item = hunkMap.get(focusedHunkId);
        if (item && item.hunk.status === "pending") {
          e.preventDefault();
          decideHunk(item.hunk.id, "accepted", true);
        }
      } else if (key === "n" && focusedHunkId) {
        const item = hunkMap.get(focusedHunkId);
        if (item && item.hunk.status === "pending") {
          e.preventDefault();
          decideHunk(item.hunk.id, "rejected", true);
        }
      }
    }

    rootEl.addEventListener("click", onRootClick);
    global.addEventListener("resize", onWindowResize);
    document.addEventListener("keydown", onDocumentKeyDown);

    if (cfg.document) {
      loadDocument(cfg.document);
    }

    return {
      loadDocument,
      getCounts,
      getState,
      decideHunk,
      acceptRemaining,
      rejectAll,
      undoLast,
      requestApply,
      markApplied,
      markFailed,
      clearApplyError,
      switchViewMode,
      resetAll,
      setOptions,
      destroy() {
        destroyed = true;
        applyToken += 1;
        clearTimers();
        if (toolbarObserver) {
          toolbarObserver.disconnect();
          toolbarObserver = null;
        }
        rootEl.removeEventListener("click", onRootClick);
        global.removeEventListener("resize", onWindowResize);
        document.removeEventListener("keydown", onDocumentKeyDown);
        container.innerHTML = "";
      }
    };
  }

  global.MotionLabInlineDiff = { create };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (24 of 25)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function cloneDoc(sample) {
    return JSON.parse(JSON.stringify(sample));
  }

  const GALLERY_SAMPLE_DOC = {
    id: "gallery-webhook-timeout",
    title: "收紧第三方 Webhook 请求超时上限",
    reason: "缩短阻塞等待时间并开启一次瞬时重试，防止慢节点拖垮任务队列。",
    impact: "Webhook 派发器超时参数",
    applyStatus: "idle",
    sections: [
      {
        id: "sec-wh",
        title: "Webhook 派发配置",
        path: "src/jobs/webhookDispatcher.ts",
        kind: "code",
        hunks: [
          {
            id: "gh-1",
            why: "将单次请求超时从 30s 收紧至 6s，并仅在 5xx / 网络抖动时重试 1 次",
            status: "pending",
            rows: [
              { kind: "ctx", oldLn: 18, newLn: 18, plain: "export const WEBHOOK_OPTIONS = {" },
              {
                kind: "del",
                oldLn: 19,
                plainOld: "  timeoutMs: 30000, maxRetries: 0,",
                segs: ["  timeoutMs: ", { t: "30000", hi: true }, ", maxRetries: ", { t: "0", hi: true }, ","]
              },
              {
                kind: "add",
                newLn: 19,
                plainNew: "  timeoutMs: 6000, maxRetries: 1, retryOn: [502, 503, 504],",
                segs: ["  timeoutMs: ", { t: "6000", hi: true }, ", maxRetries: ", { t: "1, retryOn: [502, 503, 504]", hi: true }, ","]
              },
              { kind: "ctx", oldLn: 20, newLn: 20, plain: "};" }
            ]
          }
        ]
      }
    ]
  };

  const STANDALONE_SAMPLE_DOC = {
    id: "api-retry-policy",
    title: "API 重试与限流策略调整",
    reason: "为外部接口调用补齐指数退避与随机抖动，隔离非幂等写请求的自动重试风险，并同步更新运维限流指引。",
    impact: "请求客户端重试策略、网关限流运维文档",
    meta: "2 个文件 · 独立宿主演示",
    applyStatus: "idle",
    sections: [
      {
        id: "sec-retry-policy",
        title: "1. 请求重试与退避配置",
        path: "config/api-retry-policy.ts",
        kind: "code",
        hunks: [
          {
            id: "h-backoff",
            why: "为瞬时 503 / 429 错误启用指数退避与随机抖动，避免下游恢复瞬间触发重试风暴",
            meta: "涉及指数退避窗口与最大重试次数",
            status: "pending",
            collapsedBefore: [
              { ln: 9, text: "export interface RetryPolicy {" },
              { ln: 10, text: "  readonly maxAttempts: number;" },
              { ln: 11, text: "  readonly baseDelayMs: number;" }
            ],
            collapsedAfter: [
              { ln: 21, text: "  return Math.min(policy.maxDelayMs, Math.round(jittered));" },
              { ln: 22, text: "}" }
            ],
            rows: [
              { kind: "ctx", oldLn: 14, newLn: 14, plain: "export function nextRetryDelay(statusCode: number, attempt: number, policy: RetryPolicy) {" },
              {
                kind: "del",
                oldLn: 15,
                plainOld: "  return policy.baseDelayMs * attempt;",
                segs: ["  return ", { t: "policy.baseDelayMs * attempt", hi: true }, ";"]
              },
              {
                kind: "add",
                newLn: 15,
                plainNew: "  const retryDecision = evaluateBackoffWindow({ statusCode, attempt, baseDelayMs: policy.baseDelayMs, maxDelayMs: policy.maxDelayMs, jitterRatio: 0.25 });",
                segs: [
                  "  const retryDecision = ",
                  { t: "evaluateBackoffWindow({ statusCode, attempt, baseDelayMs: policy.baseDelayMs, maxDelayMs: policy.maxDelayMs, jitterRatio: 0.25 })", hi: true },
                  ";"
                ]
              },
              {
                kind: "add",
                newLn: 16,
                plainNew: "  return retryDecision.retryable ? retryDecision.delayMs : 0;",
                segs: ["  return ", { t: "retryDecision.retryable ? retryDecision.delayMs : 0", hi: true }, ";"]
              },
              { kind: "ctx", oldLn: 16, newLn: 17, plain: "}" }
            ]
          },
          {
            id: "h-idempotent",
            why: "区分幂等读请求与写操作，防止非幂等 POST 请求在超时后被自动重复提交",
            status: "pending",
            rows: [
              { kind: "ctx", oldLn: 31, newLn: 32, plain: "export function canAutoRetry(method: string, hasIdempotencyKey: boolean) {" },
              {
                kind: "del",
                oldLn: 32,
                plainOld: "  return method === 'GET' || method === 'POST';",
                segs: ["  return method === 'GET' || ", { t: "method === 'POST'", hi: true }, ";"]
              },
              {
                kind: "add",
                newLn: 33,
                plainNew: "  if (method === 'GET' || method === 'HEAD') return true;",
                segs: ["  if (", { t: "method === 'GET' || method === 'HEAD'", hi: true }, ") return true;"]
              },
              {
                kind: "add",
                newLn: 34,
                plainNew: "  return method === 'POST' && hasIdempotencyKey;",
                segs: ["  return ", { t: "method === 'POST' && hasIdempotencyKey", hi: true }, ";"]
              },
              { kind: "ctx", oldLn: 33, newLn: 35, plain: "}" }
            ]
          }
        ]
      },
      {
        id: "sec-rate-doc",
        title: "2. 网关限流提示与运维说明",
        path: "docs/rate-limit-guide.md",
        kind: "prose",
        hunks: [
          {
            id: "h-rate-prose",
            why: "明确说明触发 429 限流后的退避窗口与 Retry-After 响应头优先级，方便调用方排查",
            status: "pending",
            rows: [
              { kind: "ctx", oldLn: 1, newLn: 1, plain: "当上游调用频率超过配额时，API 网关会返回 HTTP 429 状态码。" },
              {
                kind: "del",
                oldLn: 2,
                plainOld: "收到 429 错误后请在 1 秒后直接重试请求。",
                segs: ["收到 429 错误后请", { t: "在 1 秒后直接重试请求", hi: true }, "。"]
              },
              {
                kind: "add",
                newLn: 2,
                plainNew: "收到 429 响应时请优先读取 Retry-After 响应头；若未返回该字段，再按指数退避（初始 500ms，上限 8s，含 25% 抖动）延迟重试。",
                segs: [
                  "收到 429 响应时请",
                  { t: "优先读取 Retry-After 响应头；若未返回该字段，再按指数退避（初始 500ms，上限 8s，含 25% 抖动）延迟重试", hi: true },
                  "。"
                ]
              }
            ]
          }
        ]
      }
    ]
  };

  function buildStandaloneDemo(container, ctx, opts) {
    const isGallery = Boolean(opts && opts.gallery);
    const p = (ctx && ctx.params) || {};
    let hostOutcome = p.hostOutcome === "fail" ? "fail" : "verified";
    let hostTimer = null;

    function clearHostTimer() {
      if (hostTimer) {
        global.clearTimeout(hostTimer);
        hostTimer = null;
      }
    }

    const stage = document.createElement("div");
    stage.className = `ml-idv-stage${isGallery ? " ml-idv-stage--gallery" : ""}`;
    if (!isGallery) {
      stage.innerHTML =
        `<div class="ml-idv-host-strip">` +
        `<span class="ml-idv-host-strip-label">宿主写入回调模拟（验证 Stage 2 → Stage 3）</span>` +
        `<div class="ml-idv-host-toggle" role="group" aria-label="模拟宿主写入结果">` +
        `<button type="button" class="ml-idv-host-toggle-btn${hostOutcome === "verified" ? " is-active" : ""}" data-demo-outcome="verified" aria-pressed="${hostOutcome === "verified"}">模拟宿主写入成功</button>` +
        `<button type="button" class="ml-idv-host-toggle-btn${hostOutcome === "fail" ? " is-active" : ""}" data-demo-outcome="fail" aria-pressed="${hostOutcome === "fail"}">模拟宿主校验失败</button>` +
        `</div>` +
        `</div>` +
        `<div data-idv-mount></div>`;
    } else {
      stage.innerHTML = `<div data-idv-mount></div>`;
    }

    container.innerHTML = "";
    container.appendChild(stage);

    function syncToggleButtons() {
      stage.querySelectorAll("[data-demo-outcome]").forEach((btn) => {
        const active = btn.getAttribute("data-demo-outcome") === hostOutcome;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }

    function reportState() {
      if (!ctx || typeof ctx.emitState !== "function") return;
      const st = inst.getState();
      ctx.emitState(`${st.viewMode} · ${st.applyStatus} · acc=${st.counts.accepted}/rej=${st.counts.rejected}/pend=${st.counts.pending}`);
    }

    const inst = create(stage.querySelector("[data-idv-mount]"), {
      viewMode: isGallery ? "unified" : (p.viewMode === "split" ? "split" : "unified"),
      showMeta: p.showMeta === "expanded",
      showHeader: !isGallery,
      showViewToggle: !isGallery,
      compact: isGallery,
      keyboardShortcuts: false,
      resolveDuration: clamp(p.resolveDuration != null ? p.resolveDuration : 220, 140, 360),
      document: cloneDoc(isGallery ? GALLERY_SAMPLE_DOC : STANDALONE_SAMPLE_DOC),
      onDecisionChange() {
        reportState();
      },
      onViewModeChange(mode) {
        if (ctx && typeof ctx.syncParam === "function") ctx.syncParam("viewMode", mode);
        reportState();
      },
      onApplyStateChange() {
        reportState();
      },
      onApplyResolved(payload, hostApi) {
        clearHostTimer();
        const reduced = ctx && typeof ctx.isReducedMotion === "function" && ctx.isReducedMotion();
        const delay = reduced ? 180 : 540;
        hostTimer = global.setTimeout(() => {
          hostTimer = null;
          // Respect hostOutcome on initial apply; allow explicit retry click to verify recovery cleanly
          if (hostOutcome === "fail" && !payload.isRetry) {
            hostApi.markFailed({
              title: "工作区校验未通过，未写入改动",
              reason: "检测到 config/api-retry-policy.ts 存在较新提交（HEAD 冲突），宿主已中止写入。",
              canRetry: true
            });
          } else {
            const note = payload.isRetry
              ? `宿主已重新同步基线并写入 ${payload.counts.accepted} 处改动，校验通过。`
              : `宿主已确认写入 ${payload.counts.accepted} 处改动${payload.counts.rejected ? `，跳过 ${payload.counts.rejected} 处` : ""}并通过本地校验。`;
            hostApi.markApplied(note);
          }
          reportState();
        }, delay);
      }
    });

    stage.querySelectorAll("[data-demo-outcome]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hostOutcome = btn.getAttribute("data-demo-outcome") === "fail" ? "fail" : "verified";
        syncToggleButtons();
        if (ctx && typeof ctx.syncParam === "function") ctx.syncParam("hostOutcome", hostOutcome);
      });
    });

    reportState();

    return {
      getStateSummary() {
        const st = inst.getState();
        return `${st.applyStatus} · ${st.counts.accepted}/${st.counts.total} accepted`;
      },
      setParam(key, val) {
        if (key === "viewMode" && !isGallery) {
          inst.switchViewMode(val === "split" ? "split" : "unified");
        } else if (key === "hostOutcome") {
          hostOutcome = val === "fail" ? "fail" : "verified";
          syncToggleButtons();
        } else if (key === "resolveDuration") {
          inst.setOptions({ resolveDuration: clamp(val, 140, 360) });
        } else if (key === "showMeta") {
          inst.setOptions({ showMeta: val === "expanded" });
        }
        reportState();
      },
      reset() {
        clearHostTimer();
        inst.loadDocument(cloneDoc(isGallery ? GALLERY_SAMPLE_DOC : STANDALONE_SAMPLE_DOC));
        reportState();
      },
      destroy() {
        clearHostTimer();
        inst.destroy();
      }
    };
  }

  function buildContextDemo(container, ctx) {
    const p = (ctx && ctx.params) || {};
    let hostOutcome = p.hostOutcome === "fail" ? "fail" : "verified";
    let hostTimer = null;
    let syncingFromAgent = false;

    function clearHostTimer() {
      if (hostTimer) {
        global.clearTimeout(hostTimer);
        hostTimer = null;
      }
    }

    const stage = document.createElement("div");
    stage.className = "ml-idv-stage";
    stage.innerHTML =
      `<div class="ml-idv-ctx-shell">` +
      `<div class="ml-idv-ctx-agent">` +
      `<div class="ml-idv-ctx-kicker">` +
      `<span>关联执行上下文：Agent Execution ↔ Inline Diff Viewer 双向状态联动</span>` +
      `<div class="ml-idv-host-toggle" role="group" aria-label="模拟宿主写入结果">` +
      `<button type="button" class="ml-idv-host-toggle-btn${hostOutcome === "verified" ? " is-active" : ""}" data-ctx-outcome="verified" aria-pressed="${hostOutcome === "verified"}">写入校验通过</button>` +
      `<button type="button" class="ml-idv-host-toggle-btn${hostOutcome === "fail" ? " is-active" : ""}" data-ctx-outcome="fail" aria-pressed="${hostOutcome === "fail"}">写入校验失败</button>` +
      `</div>` +
      `</div>` +
      `<div data-ctx-agent-mount></div>` +
      `</div>` +
      `<div data-ctx-diff-mount></div>` +
      `</div>`;

    container.innerHTML = "";
    container.appendChild(stage);

    function syncOutcomeToggles() {
      stage.querySelectorAll("[data-ctx-outcome]").forEach((b) => {
        const on = b.getAttribute("data-ctx-outcome") === hostOutcome;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-pressed", String(on));
      });
    }

    let agentInst = null;
    let diffInst = null;

    function emitCtxState() {
      if (!ctx || typeof ctx.emitState !== "function" || !diffInst) return;
      const st = diffInst.getState();
      const aeState = agentInst ? agentInst.getState() : "standalone";
      ctx.emitState(`In Context · agent=${aeState} · diff=${st.applyStatus} (${st.counts.accepted}/${st.counts.total})`);
    }

    function renderRetryPreviewSlot(slotEl) {
      slotEl.innerHTML =
        `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;font-size:13px;">` +
        `<span style="font-weight:600;">API 重试与限流策略（2 个文件 · 3 处差异）</span>` +
        `<span style="color:var(--ml-color-text-muted);font-size:12px;">指数退避 + 25% 抖动 · 非幂等 POST 需携带 Idempotency-Key</span>` +
        `</div>`;
    }

    function renderRetryOutcomeSlot(slotEl) {
      const c = diffInst ? diffInst.getCounts() : { accepted: 3, rejected: 0, total: 3 };
      slotEl.innerHTML =
        `<div style="display:flex;flex-direction:column;gap:4px;font-size:13px;">` +
        `<div style="font-weight:600;">宿主已校验并写入 ${c.accepted} / ${c.total} 处差异块${c.rejected ? `（已跳过 ${c.rejected} 处拒绝项）` : ""}</div>` +
        `<div style="color:var(--ml-color-text-muted);font-size:12px;">下方 Inline Diff Viewer 已同步更新为「已写入工作区」，可随时撤回单个区块或重新审阅。</div>` +
        `</div>`;
    }

    const agentMount = stage.querySelector("[data-ctx-agent-mount]");
    if (global.MotionLabAgentExecution && typeof global.MotionLabAgentExecution.create === "function") {
      agentInst = global.MotionLabAgentExecution.create(agentMount, {
        state: "proposed",
        simulationLabel: "联动演示",
        proposalTitle: "确认写入「API 重试与限流策略调整」？",
        proposalSummary: "你可以在下方逐块接受或拒绝差异，或在此处直接批准全部剩余改动。",
        proposalScope: "影响 config/api-retry-policy.ts 与 docs/rate-limit-guide.md（共 3 处改动）。",
        proposalRisk: "修改重试判定条件会影响超时请求的自动重试范围，请确认下游已支持 Idempotency-Key。",
        proposalAfter: "批准后将请求宿主写入已接受的差异块并执行配置校验，失败时保留所有逐块审阅选择。",
        writingTitle: "正在写入核准改动并运行校验…",
        writingSummary: "宿主正在应用下方 Inline Diff Viewer 中已接受的差异块，完成后同步更新状态。",
        verifiedTitle: "API 重试策略已更新",
        verifiedSummary: "已写入核准差异并通过配置校验。",
        verificationText: "重试窗口与幂等性规则校验通过",
        rejectedSummary: "已拒绝本次配置变更提议，工作区文件保持原样。",
        revertedSummary: "已撤回写入状态，下方差异块已恢复为待审阅。",
        renderProposalPreview(slotEl) {
          slotEl.innerHTML =
            `<div style="font-size:12.5px;color:var(--ml-color-text-secondary);line-height:1.55;">` +
            `<strong style="color:var(--ml-color-text);">待写入范围：</strong>config/api-retry-policy.ts、docs/rate-limit-guide.md（共 3 处差异块）` +
            `</div>`;
        },
        renderOutcome(slotEl) {
          const c = diffInst ? diffInst.getCounts() : { accepted: 0, rejected: 0 };
          slotEl.innerHTML =
            `<div style="font-size:12.5px;color:var(--ml-color-text-secondary);line-height:1.55;">` +
            `本次写入已接受 <strong style="color:var(--ml-color-text);">${c.accepted}</strong> 处配置差异，跳过 <strong style="color:var(--ml-color-text);">${c.rejected}</strong> 处。` +
            `</div>`;
        },
        failure: {
          title: "配置写入校验未通过，已暂停应用",
          reason: "检测到 config/api-retry-policy.ts 存在较新提交（HEAD 冲突），宿主已中止写入。",
          executed: "仅完成审阅决策记录，尚未写入任何工作区文件。",
          remainingRisk: "此前逐块接受 / 拒绝决定已完整保留在下方审阅区，可直接重试写入或继续调整。",
          filesUntouched: true,
          canRollback: false,
          errorLog: "workspace-apply-guard · conflict on config/api-retry-policy.ts (simulated)"
        },
        steps: [
          { label: "读取现有重试策略与限流文档", status: "done", duration: "0.2s" },
          { label: "生成 3 处业务可读差异块", status: "done", duration: "0.4s" },
          { label: "等待人工逐块审阅并请求宿主写入", status: "done", duration: "0.3s" }
        ],
        renderProposalPreview: renderRetryPreviewSlot,
        renderOutcome: renderRetryOutcomeSlot,
        onApprove() {
          if (!diffInst) return;
          syncingFromAgent = true;
          diffInst.acceptRemaining();
          syncingFromAgent = false;
          diffInst.requestApply();
        },
        onRetry() {
          if (!diffInst) return;
          diffInst.requestApply();
        },
        onReject(api) {
          clearHostTimer();
          if (!diffInst) return;
          syncingFromAgent = true;
          diffInst.rejectAll();
          syncingFromAgent = false;
          api.setState("rejected", { reason: "user-rejected" });
          emitCtxState();
        },
        onRevert(api) {
          clearHostTimer();
          if (!diffInst) return;
          syncingFromAgent = true;
          diffInst.resetAll();
          syncingFromAgent = false;
          api.setState("proposed", { reason: "user-reverted-to-review" });
          emitCtxState();
        },
        onStateChange() {
          emitCtxState();
        }
      });
    } else {
      agentMount.innerHTML =
        `<div style="font-size:13px;color:var(--ml-color-text-secondary);">Agent Execution 组件未加载，当前以独立 Inline Diff Viewer 宿主模式运行。</div>`;
    }

    diffInst = create(stage.querySelector("[data-ctx-diff-mount]"), {
      viewMode: p.viewMode === "split" ? "split" : "unified",
      showMeta: p.showMeta === "expanded",
      resolveDuration: clamp(p.resolveDuration != null ? p.resolveDuration : 220, 140, 360),
      keyboardShortcuts: false,
      document: cloneDoc(STANDALONE_SAMPLE_DOC),
      onDecisionChange(_doc, counts) {
        if (agentInst && !syncingFromAgent) {
          if (counts.pending === 0 && counts.accepted === 0) {
            agentInst.setState("rejected", { reason: "diff-all-rejected" });
          } else if (agentInst.getState() !== "proposed") {
            agentInst.setState("proposed", { reason: "diff-decision-updated" });
          }
        }
        emitCtxState();
      },
      onViewModeChange(mode) {
        if (ctx && typeof ctx.syncParam === "function") ctx.syncParam("viewMode", mode);
        emitCtxState();
      },
      onApplyStateChange(info) {
        if (agentInst && info && info.applyStatus === "idle" && agentInst.getState() === "failed") {
          agentInst.setState("proposed", { reason: "diff-return-to-review" });
        }
        emitCtxState();
      },
      onApplyResolved(payload, hostApi) {
        clearHostTimer();
        if (agentInst && agentInst.getState() !== "writing") {
          agentInst.setState("writing", { reason: "diff-apply-requested" });
        }
        const reduced = ctx && typeof ctx.isReducedMotion === "function" && ctx.isReducedMotion();
        const delay = reduced ? 200 : 580;
        hostTimer = global.setTimeout(() => {
          hostTimer = null;
          if (hostOutcome === "fail" && !payload.isRetry) {
            hostApi.markFailed({
              title: "工作区校验未通过，未写入改动",
              reason: "检测到 config/api-retry-policy.ts 存在较新提交（HEAD 冲突），宿主已中止写入。",
              canRetry: true
            });
            if (agentInst) {
              agentInst.setState("failed", { reason: "host-apply-failed" });
            }
          } else {
            const note = payload.isRetry
              ? `已重新同步远端基线并写入 ${payload.counts.accepted} 处改动，校验通过。`
              : `已写入 ${payload.counts.accepted} 处核准改动${payload.counts.rejected ? `，跳过 ${payload.counts.rejected} 处` : ""}并通过校验。`;
            hostApi.markApplied(note);
            if (agentInst) {
              agentInst.setConfig({
                verifiedSummary: note
              });
              agentInst.setState("verified", { reason: "host-apply-verified" });
            }
          }
          emitCtxState();
        }, delay);
      }
    });

    stage.querySelectorAll("[data-ctx-outcome]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hostOutcome = btn.getAttribute("data-ctx-outcome") === "fail" ? "fail" : "verified";
        syncOutcomeToggles();
        if (ctx && typeof ctx.syncParam === "function") ctx.syncParam("hostOutcome", hostOutcome);
      });
    });

    emitCtxState();

    return {
      getStateSummary() {
        const st = diffInst.getState();
        const ae = agentInst ? agentInst.getState() : "none";
        return `In Context · agent=${ae} · diff=${st.applyStatus}`;
      },
      setParam(key, val) {
        if (key === "viewMode") {
          diffInst.switchViewMode(val === "split" ? "split" : "unified");
        } else if (key === "hostOutcome") {
          hostOutcome = val === "fail" ? "fail" : "verified";
          syncOutcomeToggles();
        } else if (key === "resolveDuration") {
          diffInst.setOptions({ resolveDuration: clamp(val, 140, 360) });
        } else if (key === "showMeta") {
          diffInst.setOptions({ showMeta: val === "expanded" });
        }
        emitCtxState();
      },
      reset() {
        clearHostTimer();
        syncingFromAgent = true;
        diffInst.loadDocument(cloneDoc(STANDALONE_SAMPLE_DOC));
        if (agentInst) agentInst.setState("proposed", { reason: "context-reset" });
        syncingFromAgent = false;
        emitCtxState();
      },
      destroy() {
        clearHostTimer();
        if (agentInst) agentInst.destroy();
        if (diffInst) diffInst.destroy();
      }
    };
  }

  reg.register({
    id: "inline-diff-viewer",
    title: "Inline Diff Viewer",
    category: "AI Interface",
    version: "2.4.0",
    sourceFile: "assets/js/components/inline-diff-viewer.js",
    tagline:
      "Open borderless inline diff review component that puts business intent above code/prose lines, pairs restrained red/green word highlights with per-hunk accept/reject/undo, and strictly separates review decisions from host-verified workspace writes.",
    triggers:
      "Accept / Reject Hunk · Accept Remaining · Undo (⌘Z) · Unified / Split View · Expand Context · Apply to Host · Retry Recovery",
    tokens:
      "--ml-font-sans; --ml-font-mono; --ml-color-bg; --ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-color-success; --ml-color-error; --ml-color-focus; --ml-r-4; --ml-r-8; --ml-r-12; --ml-r-full; --ml-dur-quick; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "viewMode",
        label: "Diff Layout",
        type: "select",
        value: "unified",
        options: [
          { value: "unified", label: "Unified (单栏)" },
          { value: "split", label: "Split (双栏)" }
        ]
      },
      {
        key: "hostOutcome",
        label: "Host Apply Result",
        type: "select",
        value: "verified",
        options: [
          { value: "verified", label: "Host Verify Pass (写入成功)" },
          { value: "fail", label: "Host Apply Fail (写入失败)" }
        ]
      },
      {
        key: "resolveDuration",
        label: "Hunk Settle Duration",
        type: "range",
        min: 140,
        max: 360,
        step: 20,
        unit: "ms",
        value: 220
      },
      {
        key: "showMeta",
        label: "Line Numbers & Paths",
        type: "select",
        value: "collapsed",
        options: [
          { value: "collapsed", label: "Hidden by Default" },
          { value: "expanded", label: "Expanded" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Open borderless editorial diff canvas (1px horizontal hairlines + 2px left semantic hunk rail, zero card-in-card borders)",
        "Business-intent-first hunk header placing human change reason above diff lines with quiet lifecycle status sub-row",
        "Strict 3-stage host lifecycle (Review Decision -> Applying Request -> Verified Write or Honest Failure Recovery)",
        "Independent horizontal code scroll track (.ml-idv-lines-track) paired with natural prose wrapping on mobile"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-bg",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-color-success",
        "--ml-color-error",
        "--ml-color-focus",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Restrained Diff Palette (Light & Dark parity): --idv-add-bg / --idv-add-word / --idv-add-ink / --idv-add-rail / --idv-del-bg / --idv-del-word / --idv-del-ink / --idv-del-rail / --idv-ctx-bg",
        "Dynamic Sticky Offset & Motion: --idv-sticky-bg / --idv-sticky-top / --idv-toolbar-h / --idv-dur / --idv-ease"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + ResizeObserver for dynamic sticky toolbar offset + event delegation)"
      ]
    },
    designNotes: {
      problem:
        "Git-style diff widgets overwhelm non-raw code reviews with noisy line numbers, heavy outer cards, blinding red/green blocks, and false instant-save badges that blur user review decisions with actual host writes.",
      states: [
        "Pending Review — Leads with crisp business intent above each hunk, restrained word-level highlights, and a quiet secondary Accept Remaining outline button that never rushes inspection.",
        "Partial / All Accepted (Stage 1 Decision Only) — Marks accepted hunks as '已接受 · 待应用' and clearly states workspace files have not yet been written until Apply is confirmed.",
        "All Rejected — Renders an independent calm neutral bar ('已全部拒绝 · 工作区保持原样') with Undo / Review Again and zero misleading Apply CTA.",
        "Applying (Stage 2 Request) — Disables mutations, displays an active waiting indicator, and invokes onApplyResolved(payload, hostApi) without faking completion.",
        "Host Verified vs Host Failed (Stage 3 Real Outcome) — Verified flips accepted badges to '已写入工作区'; Failed surfaces a subtle left-rail recovery bar preserving every prior hunk choice with Retry Write and Return to Review."
      ],
      motionPrinciple:
        "Bridges hunk height changes smoothly over 140–360ms using smooth-out easing with O(1) targeted DOM patches and reading-anchor scroll compensation across Unified <-> Split switches; disables transitions cleanly under prefers-reduced-motion.",
      useWhen: [
        "AI coding reviews, configuration updates, documentation edits, and approval-gated patch workspaces where users inspect why each hunk changed and cherry-pick what to apply."
      ],
      avoidWhen: [
        "Raw multi-thousand-file Git history archaeology requiring blame annotations, syntax-AST folding, or binary file hex inspection."
      ],
      decisions: [
        "Promoted hunk.why to the #1 typographic anchor directly above the diff lines while moving the lifecycle badge into a quiet sub-row so reviewers judge intent before syntax.",
        "De-emphasized '接受剩余' into a calm secondary outline button so bulk acceptance never visually competes with hunk-by-hunk decisions.",
        "Separated review decisions from host writes using an async hostApi token guard so stale callbacks never overwrite newer undo/edit actions.",
        "Used a max-content inner track inside overflow-x: auto code containers so long code lines scroll horizontally with full-width red/green background tints at 390px without breaking page width or wrapping code awkwardly.",
        "Adopted delegated events and O(1) per-hunk DOM patching so reviewing a single hunk in a 1000+ line document avoids full DOM teardown."
      ],
      accessibility: [
        "Landmark region labeling, ARIA radiogroup on Unified/Split toggle, aria-pressed on metadata toggle, aria-live polite progress updates, role='alert' on host apply failures, and high-contrast --ml-color-focus rings.",
        "Keyboard shortcuts (j/k/y/n/Cmd+Z) are opt-in via config.keyboardShortcuts, ignore editable inputs, and respect multi-instance focus isolation.",
        "Mobile touch targets meet >= 34–36px height on <= 640px viewports and honor prefers-reduced-motion plus .ml-reduced-motion."
      ]
    },
    integrationGuide: {
      summary:
        "Mount one or multiple domain-agnostic diff viewers via window.MotionLabInlineDiff.create(container, config). Load structured documents with loadDocument(doc) and connect real backend writes through onApplyResolved(payload, hostApi).",
      configSchema: [
        "document (optional initial doc object with id, title, reason, impact, meta, applyStatus, and sections array of hunks)",
        "viewMode ('unified' | 'split', default 'unified') / showMeta (boolean, default false) / showHeader (boolean, default true)",
        "compact (boolean, default false) / keyboardShortcuts (boolean, default false) / resolveDuration (ms, default 220)",
        "scrollEl (Element | window) / stickyTop (CSS length) / theme ('auto' | 'light' | 'dark') / autoResolveLocal (boolean, default false)"
      ],
      events: [
        "onApplyResolved(payload, hostApi) — Stage 2 callback receiving doc, counts, acceptedHunks, rejectedHunks, pendingHunks, resolution, and hostApi (markApplied, markFailed, resetApplyState)",
        "onDecisionChange(doc, counts, detail) — fires on hunk accept/reject/revert, acceptRemaining, rejectAll, undo, or reset",
        "onUndo(entry, counts) / onApplyStateChange(info) / onViewModeChange(mode)"
      ],
      lifecycle: [
        "Instance methods: loadDocument(doc) / getCounts() / getState() / decideHunk(id, status, recordHistory?) / acceptRemaining() / rejectAll() / undoLast() / requestApply() / markApplied(msg?) / markFailed(err) / clearApplyError() / switchViewMode(mode) / resetAll() / setOptions(patch) / destroy()",
        "destroy() removes delegated click, window resize, and document keydown listeners, disconnects ResizeObserver, clears timers, and empties mount DOM."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.scrollEl = document.getElementById('review-scroll');\ncfg.keyboardShortcuts = true;\ncfg.onApplyResolved = async (payload, hostApi) => {\n  try {\n    await api.applyPatch(payload.doc.id, payload.acceptedHunks.map((h) => h.id));\n    hostApi.markApplied('已写入 ' + payload.counts.accepted + ' 处改动并通过校验。');\n  } catch (err) {\n    const failure = {};\n    failure.title = '写入失败';\n    failure.reason = err.message;\n    failure.canRetry = true;\n    hostApi.markFailed(failure);\n  }\n};\nconst diff = window.MotionLabInlineDiff.create(document.getElementById('diff-root'), cfg);\ndiff.loadDocument(patchDocument);"
    },
    getExportCode(p) {
      const initMode = p && p.viewMode === "split" ? "split" : "unified";
      const initOutcome = p && p.hostOutcome === "fail" ? "fail" : "verified";
      const initMeta = p && p.showMeta === "expanded";
      const dur = clamp(p && p.resolveDuration != null ? p.resolveDuration : 220, 140, 360);

      const html = `<section class="idv-standalone${initMeta ? " show-meta" : ""}" id="idv-demo" data-host-outcome="${initOutcome}" aria-label="Inline Diff Viewer">
  <header class="idv-head">
    <h2 class="idv-title">API 重试与限流策略调整</h2>
    <p class="idv-sub">逐块按业务意图审阅差异，确认后再请求宿主写入工作区。</p>
  </header>
  <div class="idv-bar">
    <div class="idv-bar-group">
      <span id="idv-progress" class="idv-progress" aria-live="polite"></span>
      <button type="button" id="idv-undo" class="idv-btn idv-btn--ghost" disabled>撤销 ⌘Z</button>
    </div>
    <div class="idv-bar-group">
      <button type="button" id="idv-meta-btn" class="idv-btn idv-btn--ghost${initMeta ? " is-on" : ""}">行号</button>
      <button type="button" id="idv-accept-rest" class="idv-btn idv-btn--quiet">接受剩余</button>
    </div>
  </div>
  <div id="idv-hunks"></div>
  <div id="idv-apply-bar"></div>
</section>`;

      const css = `.idv-standalone { width: 100%; max-width: ${initMode === "split" ? 960 : 760}px; font-family: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif; color: #14161a; }
.idv-head { padding-bottom: 14px; }
.idv-title { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
.idv-sub { margin: 6px 0 0; font-size: 13.5px; color: #525866; }
.idv-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 0; border-top: 1px solid rgba(20,22,26,.11); border-bottom: 1px solid rgba(20,22,26,.11); margin-bottom: 18px; }
.idv-bar-group { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.idv-progress { font-size: 13px; color: #4b505b; font-variant-numeric: tabular-nums; }
.idv-hunk { margin-bottom: 18px; padding-left: 14px; border-left: 2px solid rgba(20,22,26,.2); transition: border-color ${dur}ms cubic-bezier(0.22,1,0.36,1); }
.idv-hunk.is-accepted { border-left-color: #238654; }
.idv-hunk.is-rejected { border-left-color: rgba(20,22,26,.12); }
.idv-hunk-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px 14px; margin-bottom: 8px; }
.idv-why { margin: 0; font-size: 14px; font-weight: 600; line-height: 1.48; color: #14161a; }
.idv-badge { display: inline-block; margin-top: 4px; padding: 1px 8px; border-radius: 999px; font-size: 11.5px; background: rgba(20,22,26,.06); color: #5f6572; }
.idv-badge.is-accepted { background: rgba(35,134,84,.12); color: #135c3a; }
.idv-actions { display: inline-flex; gap: 6px; flex-shrink: 0; }
.idv-btn { height: 30px; padding: 0 11px; border-radius: 8px; border: 1px solid rgba(20,22,26,.2); background: transparent; color: #14161a; font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; }
.idv-btn:disabled { opacity: .42; cursor: default; }
.idv-btn--ghost { border-color: transparent; color: #4b505b; }
.idv-btn--ghost.is-on { background: rgba(20,22,26,.08); color: #14161a; }
.idv-btn--quiet { color: #4b505b; }
.idv-btn--accept { background: #f1f9f4; color: #135c3a; border-color: rgba(35,134,84,.28); }
.idv-btn--reject:hover { background: #fdf2f2; color: #9c2b2c; border-color: rgba(201,71,71,.3); }
.idv-btn--primary { background: #14161a; color: #faf9f6; border-color: transparent; }
.idv-lines { overflow-x: auto; border-radius: 8px; background: #faf9f6; padding: 6px 0; font-family: ui-monospace, Menlo, monospace; }
.idv-track { min-width: 100%; width: max-content; }
.idv-line { display: flex; padding: 2.5px 12px; font-size: 12.5px; line-height: 1.65; white-space: pre; }
.idv-line.is-del { background: #fdf2f2; color: #9c2b2c; }
.idv-line.is-add { background: #f1f9f4; color: #14161a; }
.idv-ln { display: none; width: 32px; flex: 0 0 32px; text-align: right; padding-right: 10px; color: #7b818e; }
.idv-standalone.show-meta .idv-ln { display: inline-block; }
.idv-sign { width: 16px; flex: 0 0 16px; font-weight: 600; opacity: .7; }
.idv-apply { margin-top: 18px; padding: 13px 15px; border-radius: 10px; background: #efeee8; border-left: 3px solid #238654; display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 13px; }
.idv-apply.is-rejected { border-left-color: rgba(20,22,26,.25); }
.idv-apply.is-applied { background: #f1f9f4; color: #135c3a; }
.idv-apply.is-failed { background: #fdf2f2; border-left-color: #c94747; color: #9c2b2c; }
.idv-apply-acts { display: flex; gap: 6px; flex-wrap: wrap; }
@media (max-width: 640px) { .idv-hunk-head { flex-direction: column; } .idv-actions { width: 100%; } .idv-actions .idv-btn { flex: 1; height: 36px; } }`;

      const js = `const hunks = [
  {
    id: "h1",
    why: "为瞬时 503 / 429 错误启用指数退避与随机抖动，避免下游恢复瞬间触发重试风暴",
    status: "pending",
    rows: [
      { kind: "ctx", ln: 14, text: "export function nextRetryDelay(statusCode, attempt, policy) {" },
      { kind: "del", ln: 15, text: "  return policy.baseDelayMs * attempt;" },
      { kind: "add", ln: 15, text: "  return evaluateBackoffWindow({ statusCode, attempt, jitterRatio: 0.25 });" },
      { kind: "ctx", ln: 16, text: "}" }
    ]
  },
  {
    id: "h2",
    why: "仅允许携带 Idempotency-Key 的 POST 请求自动重试，防止重复写入",
    status: "pending",
    rows: [
      { kind: "del", ln: 32, text: "  return method === 'GET' || method === 'POST';" },
      { kind: "add", ln: 32, text: "  return method === 'GET' || (method === 'POST' && hasIdempotencyKey);" }
    ]
  }
];
const HOST_OUTCOME = "${initOutcome}";
const history = [];
let applyStatus = "idle"; // "idle" | "applying" | "applied" | "failed"
let applyAttempt = 0;
const root = document.getElementById("idv-demo");

function counts() {
  const accepted = hunks.filter((h) => h.status === "accepted").length;
  const rejected = hunks.filter((h) => h.status === "rejected").length;
  return { total: hunks.length, accepted, rejected, pending: hunks.length - accepted - rejected };
}

function render() {
  const c = counts();
  document.getElementById("idv-progress").textContent =
    applyStatus === "applying" ? "正在请求宿主写入…" :
    applyStatus === "applied" ? "已写入工作区（接受 " + c.accepted + " 处）" :
    applyStatus === "failed" ? "宿主写入失败 · 已保留全部审阅决策" :
    c.pending > 0 ? c.pending + " 处待审阅 · 已接受 " + c.accepted :
    c.accepted === 0 ? "已全部拒绝 · 工作区保持原样" : "审阅完成（待宿主写入）";

  document.getElementById("idv-undo").disabled = history.length === 0 || applyStatus === "applying";
  const restBtn = document.getElementById("idv-accept-rest");
  restBtn.style.display = c.pending > 0 && applyStatus === "idle" ? "" : "none";
  restBtn.textContent = "接受剩余 (" + c.pending + ")";

  document.getElementById("idv-hunks").innerHTML = hunks.map((h) => {
    const badge = h.status === "accepted" ? (applyStatus === "applied" ? "已写入工作区" : "已接受 · 待应用") : h.status === "rejected" ? "已拒绝" : "待审阅";
    const visible = h.status === "accepted" ? h.rows.filter((r) => r.kind !== "del") : h.status === "rejected" ? h.rows.filter((r) => r.kind !== "add") : h.rows;
    return '<article class="idv-hunk ' + (h.status !== "pending" ? "is-" + h.status : "") + '">' +
      '<div class="idv-hunk-head"><div><h3 class="idv-why">' + h.why + '</h3><span class="idv-badge ' + (h.status === "accepted" ? "is-accepted" : "") + '">' + badge + '</span></div>' +
      '<div class="idv-actions">' + (h.status === "pending"
        ? '<button type="button" class="idv-btn idv-btn--accept" data-act="accepted" data-id="' + h.id + '">接受</button><button type="button" class="idv-btn idv-btn--reject" data-act="rejected" data-id="' + h.id + '">拒绝</button>'
        : '<button type="button" class="idv-btn idv-btn--ghost" data-act="pending" data-id="' + h.id + '">撤回此块</button>') +
      '</div></div><div class="idv-lines"><div class="idv-track">' + visible.map((r) => {
        const cls = h.status === "pending" ? "is-" + r.kind : "";
        const sign = h.status === "pending" ? (r.kind === "del" ? "−" : r.kind === "add" ? "+" : " ") : " ";
        return '<div class="idv-line ' + cls + '"><span class="idv-ln">' + r.ln + '</span><span class="idv-sign">' + sign + '</span><span>' + r.text + '</span></div>';
      }).join("") + '</div></div></article>';
  }).join("");

  const bar = document.getElementById("idv-apply-bar");
  if (applyStatus === "applying") {
    bar.innerHTML = '<div class="idv-apply"><span>正在请求宿主写入已接受的 ' + c.accepted + ' 处改动…</span><button type="button" class="idv-btn idv-btn--primary" disabled>写入中…</button></div>';
  } else if (applyStatus === "applied") {
    bar.innerHTML = '<div class="idv-apply is-applied"><strong>已写入工作区</strong><button type="button" class="idv-btn" id="idv-reset">重新审阅</button></div>';
  } else if (applyStatus === "failed") {
    bar.innerHTML = '<div class="idv-apply is-failed" role="alert"><span><strong>写入失败</strong> · 模拟宿主校验未通过，所有审阅选择已保留。</span><div class="idv-apply-acts"><button type="button" class="idv-btn idv-btn--primary" id="idv-retry-btn">重试写入</button><button type="button" class="idv-btn" id="idv-back-review">返回审阅</button></div></div>';
  } else if (c.pending === 0 && c.accepted === 0) {
    bar.innerHTML = '<div class="idv-apply is-rejected"><span>已全部拒绝 · 工作区保持原样</span><button type="button" class="idv-btn" id="idv-reset">重新审阅</button></div>';
  } else if (c.accepted > 0) {
    bar.innerHTML = '<div class="idv-apply"><span>已接受 ' + c.accepted + ' 处（仅完成审阅决策，尚未写入）</span><button type="button" class="idv-btn idv-btn--primary" id="idv-apply-btn">应用已接受的 ' + c.accepted + ' 处改动</button></div>';
  } else {
    bar.innerHTML = "";
  }
}

function triggerApply(isRetry) {
  applyAttempt += 1;
  applyStatus = "applying";
  render();
  setTimeout(() => {
    const shouldFail = HOST_OUTCOME === "fail" && (!isRetry || applyAttempt === 1);
    applyStatus = shouldFail ? "failed" : "applied";
    render();
  }, 450);
}

root.addEventListener("click", (e) => {
  const actBtn = e.target.closest("[data-act]");
  if (actBtn) {
    const h = hunks.find((x) => x.id === actBtn.dataset.id);
    if (!h) return;
    history.push([{ id: h.id, prev: h.status }]);
    h.status = actBtn.dataset.act;
    applyStatus = "idle";
    render();
    return;
  }
  if (e.target.id === "idv-apply-btn") {
    triggerApply(false);
  } else if (e.target.id === "idv-retry-btn") {
    triggerApply(true);
  } else if (e.target.id === "idv-back-review") {
    applyStatus = "idle";
    render();
  } else if (e.target.id === "idv-reset") {
    hunks.forEach((h) => { h.status = "pending"; });
    history.length = 0;
    applyAttempt = 0;
    applyStatus = "idle";
    render();
  }
});
document.getElementById("idv-undo").addEventListener("click", () => {
  const batch = history.pop();
  if (!batch) return;
  batch.forEach((it) => { const h = hunks.find((x) => x.id === it.id); if (h) h.status = it.prev; });
  applyStatus = "idle";
  render();
});
document.getElementById("idv-accept-rest").addEventListener("click", () => {
  const batch = [];
  hunks.forEach((h) => { if (h.status === "pending") { batch.push({ id: h.id, prev: "pending" }); h.status = "accepted"; } });
  if (batch.length) { history.push(batch); applyStatus = "idle"; render(); }
});
document.getElementById("idv-meta-btn").addEventListener("click", (e) => {
  root.classList.toggle("show-meta");
  e.currentTarget.classList.toggle("is-on");
});
render();`;

      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildStandaloneDemo(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildStandaloneDemo(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildContextDemo(container, ctx);
    }
  });
})(window);
