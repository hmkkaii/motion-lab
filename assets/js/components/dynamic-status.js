/*
 * Motion Lab — Dynamic Status (Formal Production Component 27 of 27)
 * Cross-page, cross-task lightweight global awareness & quick-action dock.
 *
 * Scoped strictly to global background-task awareness & quick actions
 * (never duplicates file-level upload queues, per-step agent logs, or telemetry):
 *   - Compact pill: single active task (title + real % only when computable),
 *     multi-task count ("N 项后台任务进行中"), elevated exception priority with
 *     direct Retry / View action, calm completion confirmation, or 0px idle retraction.
 *   - Expanded tray: flat task-level summary list on one matte obsidian surface
 *     with 1px hairline row separators, inline Locate / Retry / Cancel actions,
 *     and conditional footer (Cancel All only when >= 2 cancellable tasks exist,
 *     or Clear Completed when all tasks finish).
 *   - True single-vessel measured-geometry morphing (width, height, border-radius)
 *     with instant mid-flight interruption, flat sibling <button> ARIA structure,
 *     and milestone-only screen-reader announcements.
 *
 * Host Factory: window.MotionLabDynamicStatus = { create }
 * Registry ID:  dynamic-status
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;
  let taskOrderSeq = 0;

  const RING_R = 6.8;
  const RING_C = 2 * Math.PI * RING_R; // 42.7257
  const STATUS_PRIORITY = {
    failed: 3,
    running: 2,
    completed: 1
  };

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

  function formatFailedTitle(title) {
    const t = String(title || "后台任务").trim();
    if (/失败|异常|中断|错误/.test(t)) return t;
    return `${t}失败`;
  }

  function formatCompletedSingleTitle(task) {
    if (task.completedTitle) return task.completedTitle;
    const t = String(task.title || "后台任务").trim();
    if (/已完成$/.test(t)) return t;
    const base = t.startsWith("正在") ? t.slice(2).trim() : t;
    return `${base || t}已完成`;
  }

  function glyphMarkup(kind, pct) {
    if (kind === "determinate") {
      const p = clamp(Number(pct) || 0, 0, 100);
      const offset = (RING_C * (1 - p / 100)).toFixed(2);
      return `<svg class="ml-ds-glyph-svg" data-ds-glyph="determinate" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle class="ml-ds-ring-track" cx="9" cy="9" r="${RING_R}" stroke-width="2" />
        <circle class="ml-ds-ring-fill" data-ds-ring-fill cx="9" cy="9" r="${RING_R}" stroke-width="2" stroke-dasharray="${RING_C.toFixed(3)}" stroke-dashoffset="${offset}" transform="rotate(-90 9 9)" />
      </svg>`;
    }
    if (kind === "orbital") {
      return `<svg class="ml-ds-glyph-svg" data-ds-glyph="orbital" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle class="ml-ds-ring-track" cx="9" cy="9" r="${RING_R}" stroke-width="2" />
        <circle class="ml-ds-ring-orbit" cx="9" cy="9" r="${RING_R}" stroke-width="2" stroke-dasharray="13.5 29.226" />
      </svg>`;
    }
    if (kind === "completed") {
      return `<svg class="ml-ds-glyph-svg" data-ds-glyph="completed" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="7.4" fill="rgba(90, 210, 152, 0.14)" stroke="rgba(90, 210, 152, 0.44)" stroke-width="1.3" />
        <path class="ml-ds-check-path" d="M5.8 9.2L8.05 11.4L12.5 6.8" stroke="#5ad298" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
      </svg>`;
    }
    return `<svg class="ml-ds-glyph-svg" data-ds-glyph="failed" width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      <circle cx="9" cy="9" r="7.4" fill="rgba(242, 116, 116, 0.14)" stroke="rgba(242, 116, 116, 0.46)" stroke-width="1.3" />
      <path d="M9 5.7V9.6" stroke="#f27474" stroke-width="1.9" stroke-linecap="round" />
      <circle cx="9" cy="12.2" r="0.95" fill="#f27474" />
    </svg>`;
  }

  function updateGlyphNode(el, kind, pct, prevKind) {
    if (kind === "determinate" && prevKind === "determinate") {
      const fill = el.querySelector("[data-ds-ring-fill]");
      if (fill) {
        const p = clamp(Number(pct) || 0, 0, 100);
        fill.setAttribute("stroke-dashoffset", (RING_C * (1 - p / 100)).toFixed(2));
        return kind;
      }
    }
    if (kind === prevKind && kind !== "determinate") {
      return kind;
    }
    el.innerHTML = glyphMarkup(kind, pct);
    return kind;
  }

  /* ==========================================================================
   * DECOUPLED PRODUCTION FACTORY: window.MotionLabDynamicStatus.create()
   * ========================================================================== */
  function create(container, config) {
    const hostEl = container && container.nodeType === 1 ? container : document.body;
    const cfg = config || {};
    const uid = ++instanceSeq;
    const bodyId = `ml-ds-body-${uid}`;

    const opts = {
      position: cfg.position === "contained-bottom" ? "contained-bottom" : "fixed-bottom",
      autoDismissMs: Math.max(0, numOr(cfg.autoDismissMs, 4500)),
      morphDurationMs: clamp(numOr(cfg.morphDurationMs, 280), 120, 600),
      expandedWidth: clamp(numOr(cfg.expandedWidth, 376), 280, 480),
      theme: cfg.theme === "light" || cfg.theme === "dark" ? cfg.theme : "auto",
      isReducedMotion: typeof cfg.isReducedMotion === "function" ? cfg.isReducedMotion : null,
      onExpandChange: typeof cfg.onExpandChange === "function" ? cfg.onExpandChange : null,
      onStateChange: typeof cfg.onStateChange === "function" ? cfg.onStateChange : null,
      onCancelAll: typeof cfg.onCancelAll === "function" ? cfg.onCancelAll : null
    };

    const tasks = new Map();
    const rowRefs = new Map();
    let expanded = false;
    let visible = false;
    let hovered = false;
    let focused = false;
    let destroyed = false;
    let cancelledInCycle = 0;
    const pendingCancelIds = new Set();

    let morphTimer = null;
    let collapseHideTimer = null;
    let autoDismissTimer = null;
    let enterRaf = null;
    let bodyEnterRaf = null;

    let lastHeadGlyphKind = "";
    let lastInlineSig = "";
    let lastRowsSig = "";
    let lastFootSig = "";
    let lastMilestoneKey = "";
    let lastMeasuredW = 0;
    let lastMeasuredH = 0;
    let lastNotifiedSnapshotSig = "";

    // Build single continuous vessel inside dock wrapper
    const dockEl = document.createElement("div");
    dockEl.className = `ml-ds-dock${opts.position === "contained-bottom" ? " is-contained" : ""}`;
    dockEl.setAttribute("data-ds-theme", opts.theme);
    dockEl.innerHTML = `
      <section
        class="ml-ds-vessel is-idle"
        data-state="idle"
        data-tone="neutral"
        aria-label="后台任务动态状态"
        aria-hidden="true"
      >
        <div class="ml-ds-head">
          <button type="button" class="ml-ds-head-toggle" aria-expanded="false" aria-controls="${bodyId}">
            <span class="ml-ds-glyph" data-ds-head-glyph aria-hidden="true"></span>
            <span class="ml-ds-head-text">
              <span class="ml-ds-title" data-ds-title></span>
              <span class="ml-ds-metric ml-ds-tabular" data-ds-metric hidden></span>
            </span>
          </button>
          <div class="ml-ds-head-right">
            <span class="ml-ds-inline-slot" data-ds-inline-slot></span>
            <button type="button" class="ml-ds-dismiss-btn" data-ds-dismiss aria-label="关闭已完成状态" hidden>
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" />
              </svg>
            </button>
            <button type="button" class="ml-ds-chevron-btn" data-ds-chevron aria-label="展开任务摘要" aria-expanded="false" aria-controls="${bodyId}">
              <svg class="ml-ds-chevron-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4.2 9.8L8 6l3.8 3.8" />
              </svg>
            </button>
          </div>
        </div>
        <div class="ml-ds-body" id="${bodyId}" hidden>
          <ul class="ml-ds-task-list" data-ds-task-list aria-label="后台任务列表"></ul>
          <div class="ml-ds-foot" data-ds-foot hidden></div>
        </div>
      </section>
    `;

    const vesselEl = dockEl.querySelector(".ml-ds-vessel");
    const headEl = dockEl.querySelector(".ml-ds-head");
    const headToggleBtn = dockEl.querySelector(".ml-ds-head-toggle");
    const headGlyphEl = dockEl.querySelector("[data-ds-head-glyph]");
    const titleEl = dockEl.querySelector("[data-ds-title]");
    const metricEl = dockEl.querySelector("[data-ds-metric]");
    const inlineSlotEl = dockEl.querySelector("[data-ds-inline-slot]");
    const dismissBtn = dockEl.querySelector("[data-ds-dismiss]");
    const chevronBtn = dockEl.querySelector("[data-ds-chevron]");
    const bodyEl = dockEl.querySelector(".ml-ds-body");
    const taskListEl = dockEl.querySelector("[data-ds-task-list]");
    const footEl = dockEl.querySelector("[data-ds-foot]");
    vesselEl.inert = true;

    // Dedicated milestone-only screen-reader announcer
    const srEl = document.createElement("div");
    srEl.className = "ml-ds-sr-only";
    srEl.setAttribute("aria-live", "polite");
    srEl.setAttribute("aria-atomic", "true");

    // Off-screen geometry measurer (mounted to body so parent transforms never clip it)
    const measurerEl = document.createElement("div");
    measurerEl.className = "ml-ds-measurer";
    measurerEl.setAttribute("data-ds-theme", opts.theme);
    measurerEl.setAttribute("aria-hidden", "true");

    hostEl.appendChild(dockEl);
    hostEl.appendChild(srEl);
    document.body.appendChild(measurerEl);

    function applyBaseCssVars() {
      dockEl.classList.toggle("is-contained", opts.position === "contained-bottom");
      dockEl.setAttribute("data-ds-theme", opts.theme);
      measurerEl.setAttribute("data-ds-theme", opts.theme);
      vesselEl.style.setProperty("--ds-morph-dur", `${opts.morphDurationMs}ms`);
    }

    function prefersReducedMotion() {
      if (opts.isReducedMotion) return Boolean(opts.isReducedMotion());
      if (dockEl.closest && dockEl.closest(".ml-reduced-motion")) return true;
      if (document.documentElement.classList.contains("ml-reduced-motion")) return true;
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function getOrderedTasks() {
      const list = Array.from(tasks.values());
      list.sort((a, b) => {
        const pa = STATUS_PRIORITY[a.status] || 0;
        const pb = STATUS_PRIORITY[b.status] || 0;
        if (pb !== pa) return pb - pa;
        return a.orderSeq - b.orderSeq;
      });
      return list;
    }

    function partitionTasks(ordered) {
      const failed = [];
      const running = [];
      const completed = [];
      for (let i = 0; i < ordered.length; i += 1) {
        const t = ordered[i];
        if (t.status === "failed") failed.push(t);
        else if (t.status === "completed") completed.push(t);
        else running.push(t);
      }
      const allCompleted = ordered.length > 0 && completed.length === ordered.length;
      const hasTaskPartial = completed.some((t) => t.partialCancelled);
      const partialCancelled = allCompleted && (cancelledInCycle > 0 || hasTaskPartial);
      return { failed, running, completed, allCompleted, hasTaskPartial, partialCancelled };
    }

    function computeVesselState(ordered, parts) {
      if (!ordered.length) return "idle";
      if (expanded) return "expanded";
      if (parts.failed.length > 0) return "failed";
      if (parts.running.length >= 2) return "multi";
      if (parts.running.length === 1) return "running";
      return "completed";
    }

    function computeTone(parts) {
      if (parts.failed.length > 0) return "failed";
      if (parts.allCompleted) return "completed";
      return "neutral";
    }

    function cancelAutoDismiss() {
      if (autoDismissTimer) {
        global.clearTimeout(autoDismissTimer);
        autoDismissTimer = null;
      }
    }

    function scheduleAutoDismissIfEligible() {
      cancelAutoDismiss();
      if (destroyed || opts.autoDismissMs <= 0 || expanded || hovered || focused) return;
      const ordered = getOrderedTasks();
      if (!ordered.length) return;
      // Never hide unfinished or failed tasks: auto-dismiss runs ONLY when ALL tasks are completed
      if (!ordered.every((t) => t.status === "completed")) return;
      autoDismissTimer = global.setTimeout(() => {
        autoDismissTimer = null;
        if (destroyed || expanded || hovered || focused) return;
        const latest = getOrderedTasks();
        if (latest.length && latest.every((t) => t.status === "completed")) {
          clearCompleted();
        }
      }, opts.autoDismissMs);
    }

    function buildHeaderViewModel(ordered, parts) {
      const tone = computeTone(parts);

      if (expanded) {
        let glyphKind = "orbital";
        let percent = null;
        let metricText = "";
        let metricCls = "ml-ds-metric ml-ds-tabular";

        if (parts.failed.length > 0) {
          glyphKind = "failed";
          metricText = `${parts.failed.length} 项异常`;
          metricCls += " is-err";
        } else if (parts.running.length > 0) {
          const allDet = parts.running.every(
            (t) => t.progressMode === "determinate" && typeof t.percent === "number"
          );
          if (parts.running.length === 1 && allDet) {
            glyphKind = "determinate";
            percent = parts.running[0].percent;
            metricText = `${Math.round(percent)}%`;
          } else {
            glyphKind = "orbital";
            metricText = parts.running.length > 1 ? `${parts.running.length} 项进行中` : "进行中";
            metricCls += " is-muted";
          }
        } else {
          glyphKind = "completed";
          metricText = parts.partialCancelled
            ? cancelledInCycle > 0
              ? parts.hasTaskPartial
                ? `部分完成 ${parts.completed.length} · 取消 ${cancelledInCycle}`
                : `完成 ${parts.completed.length} · 取消 ${cancelledInCycle}`
              : "部分已完成"
            : "全部已完成";
          metricCls += " is-ok";
        }

        return {
          tone,
          glyphKind,
          percent,
          titleText: "后台任务",
          metricText,
          metricCls,
          inlineAction: null,
          showDismiss: false
        };
      }

      // Compact Pill ViewModel (Task 2 streamlined & calm hierarchy)
      if (parts.failed.length > 0) {
        const primary = parts.failed[0];
        let titleText = "";
        if (parts.failed.length === 1 && ordered.length === 1) {
          titleText = formatFailedTitle(primary.title);
        } else if (parts.failed.length === 1) {
          titleText = `1 项任务异常 · ${formatFailedTitle(primary.title)}`;
        } else {
          titleText = `${parts.failed.length} 项任务异常`;
        }

        let inlineAction = null;
        if (primary.onRetry) {
          inlineAction = { kind: "retry", label: "重试", taskId: primary.id, cls: "is-retry" };
        } else if (primary.onLocate) {
          inlineAction = { kind: "locate", label: primary.locateLabel || "查看", taskId: primary.id, cls: "is-retry" };
        }

        return {
          tone: "failed",
          glyphKind: "failed",
          percent: null,
          titleText,
          metricText: "",
          metricCls: "ml-ds-metric is-err ml-ds-tabular",
          inlineAction,
          showDismiss: false
        };
      }

      if (parts.running.length >= 2) {
        const allDet = parts.running.every(
          (t) => t.progressMode === "determinate" && typeof t.percent === "number"
        );
        const avgPct = allDet
          ? parts.running.reduce((sum, t) => sum + t.percent, 0) / parts.running.length
          : null;
        return {
          tone: "neutral",
          glyphKind: allDet ? "determinate" : "orbital",
          percent: avgPct,
          titleText: `${parts.running.length} 项后台任务进行中`,
          metricText: "",
          metricCls: "ml-ds-metric ml-ds-tabular",
          inlineAction: null,
          showDismiss: false
        };
      }

      if (parts.running.length === 1) {
        const active = parts.running[0];
        const isDet = active.progressMode === "determinate" && typeof active.percent === "number";
        let metricText = "";
        let metricCls = "ml-ds-metric ml-ds-tabular";

        if (isDet) {
          metricText = `${Math.round(active.percent)}%`;
        } else if (
          active.statusText &&
          !active.title.startsWith("正在") &&
          !active.title.includes(active.statusText)
        ) {
          metricText = active.statusText;
          metricCls += " is-muted";
        }

        return {
          tone: "neutral",
          glyphKind: isDet ? "determinate" : "orbital",
          percent: isDet ? active.percent : null,
          titleText: active.title,
          metricText,
          metricCls,
          inlineAction: null,
          showDismiss: false
        };
      }

      // All completed (with honest partial-cancel awareness)
      const primaryDone = parts.completed[0];
      let doneTitle = "";
      if (parts.partialCancelled) {
        if (cancelledInCycle > 0 && parts.hasTaskPartial) {
          doneTitle = `部分完成 ${parts.completed.length} 项，已取消 ${cancelledInCycle} 项`;
        } else if (cancelledInCycle > 0) {
          doneTitle = `已完成 ${parts.completed.length} 项，已取消 ${cancelledInCycle} 项`;
        } else if (parts.completed.length === 1) {
          doneTitle =
            primaryDone.completedTitle ||
            (primaryDone.statusText
              ? `${primaryDone.title} · ${primaryDone.statusText}`
              : `${primaryDone.title}（部分已完成）`);
        } else {
          doneTitle = `${parts.completed.length} 项任务部分已完成`;
        }
      } else if (parts.completed.length === 1) {
        doneTitle = formatCompletedSingleTitle(primaryDone);
      } else {
        doneTitle = `${parts.completed.length} 项后台任务已完成`;
      }

      const locatable = parts.completed.find((t) => typeof t.onLocate === "function") || null;
      const inlineAction = locatable
        ? {
            kind: "locate",
            label: locatable.locateLabel || "查看结果",
            taskId: locatable.id,
            cls: "is-ok"
          }
        : null;

      return {
        tone: "completed",
        glyphKind: "completed",
        percent: null,
        titleText: doneTitle,
        metricText: "",
        metricCls: "ml-ds-metric is-ok ml-ds-tabular",
        inlineAction,
        showDismiss: true
      };
    }

    function renderHeaderDOM(vm) {
      lastHeadGlyphKind = updateGlyphNode(headGlyphEl, vm.glyphKind, vm.percent, lastHeadGlyphKind);
      titleEl.textContent = vm.titleText;
      metricEl.textContent = vm.metricText;
      metricEl.className = vm.metricCls;
      metricEl.hidden = !vm.metricText;

      const inlineSig = vm.inlineAction
        ? `${vm.inlineAction.kind}:${vm.inlineAction.taskId}:${vm.inlineAction.label}:${vm.inlineAction.cls}`
        : "none";
      if (inlineSig !== lastInlineSig) {
        lastInlineSig = inlineSig;
        inlineSlotEl.innerHTML = "";
        if (vm.inlineAction) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `ml-ds-inline-btn${vm.inlineAction.cls ? ` ${vm.inlineAction.cls}` : ""}`;
          btn.textContent = vm.inlineAction.label;
          btn.setAttribute("data-ds-inline-act", vm.inlineAction.kind);
          btn.setAttribute("data-ds-task", vm.inlineAction.taskId);
          inlineSlotEl.appendChild(btn);
        }
      }

      dismissBtn.hidden = !vm.showDismiss;
      headToggleBtn.setAttribute("aria-expanded", String(expanded));
      chevronBtn.setAttribute("aria-expanded", String(expanded));
      chevronBtn.setAttribute("aria-label", expanded ? "收起任务摘要" : "展开任务摘要");
    }

    function getRowStatusInfo(task) {
      if (task.status === "running") {
        if (task.progressMode === "determinate" && typeof task.percent === "number") {
          const prefix = task.statusText || "进行中";
          return {
            glyphKind: "determinate",
            percent: task.percent,
            text: `${prefix} · ${Math.round(task.percent)}%`,
            isDet: true
          };
        }
        return {
          glyphKind: "orbital",
          percent: null,
          text: task.statusText || "进行中",
          isDet: false
        };
      }
      if (task.status === "completed") {
        return {
          glyphKind: "completed",
          percent: null,
          text: task.statusText || (task.partialCancelled ? "部分已完成，其余已取消" : "已完成"),
          isDet: false
        };
      }
      const err = task.errorReason
        ? /^失败/.test(task.errorReason)
          ? task.errorReason
          : `失败：${task.errorReason}`
        : task.statusText || "任务执行失败";
      return {
        glyphKind: "failed",
        percent: null,
        text: err,
        isDet: false
      };
    }

    function buildRowActionsHtml(task) {
      const btns = [];
      if (task.status === "failed") {
        if (task.onRetry) {
          btns.push(
            `<button type="button" class="ml-ds-row-btn is-retry" data-ds-row-act="retry" data-ds-task="${esc(task.id)}" aria-label="重试：${esc(task.title)}">重试</button>`
          );
        }
        if (task.onLocate) {
          const lbl = task.locateLabel || "查看详情";
          btns.push(
            `<button type="button" class="ml-ds-row-btn" data-ds-row-act="locate" data-ds-task="${esc(task.id)}" aria-label="${esc(lbl)}：${esc(task.title)}">${esc(lbl)}</button>`
          );
        }
      } else if (task.status === "running") {
        if (task.onLocate) {
          const lbl = task.locateLabel || "定位任务";
          btns.push(
            `<button type="button" class="ml-ds-row-btn" data-ds-row-act="locate" data-ds-task="${esc(task.id)}" aria-label="${esc(lbl)}：${esc(task.title)}">${esc(lbl)}</button>`
          );
        }
        if (task.onCancel) {
          btns.push(
            `<button type="button" class="ml-ds-row-btn is-cancel" data-ds-row-act="cancel" data-ds-task="${esc(task.id)}" aria-label="取消：${esc(task.title)}">取消</button>`
          );
        }
      } else if (task.status === "completed") {
        if (task.onLocate) {
          const lbl = task.locateLabel || "查看结果";
          btns.push(
            `<button type="button" class="ml-ds-row-btn is-ok" data-ds-row-act="locate" data-ds-task="${esc(task.id)}" aria-label="${esc(lbl)}：${esc(task.title)}">${esc(lbl)}</button>`
          );
        }
      }
      return btns.join("");
    }

    function renderTaskListDOM(ordered) {
      const structSig = ordered
        .map(
          (t) =>
            `${t.id}:${t.status}:${t.locateLabel}:${Boolean(t.onLocate)}:${Boolean(t.onRetry)}:${Boolean(t.onCancel)}`
        )
        .join("|");

      if (structSig !== lastRowsSig) {
        lastRowsSig = structSig;
        rowRefs.clear();
        taskListEl.innerHTML = "";
        ordered.forEach((t) => {
          const li = document.createElement("li");
          li.className = `ml-ds-task-row is-${t.status}`;
          li.setAttribute("data-ds-task-id", t.id);
          li.innerHTML = `
            <div class="ml-ds-task-main">
              <span class="ml-ds-task-glyph" data-ds-row-glyph aria-hidden="true"></span>
              <div class="ml-ds-task-info">
                <div class="ml-ds-task-name" data-ds-row-name></div>
                <div class="ml-ds-task-status" data-ds-row-status></div>
              </div>
            </div>
            <div class="ml-ds-task-actions" data-ds-row-actions>${buildRowActionsHtml(t)}</div>
          `;
          taskListEl.appendChild(li);
          rowRefs.set(t.id, {
            li,
            glyphEl: li.querySelector("[data-ds-row-glyph]"),
            nameEl: li.querySelector("[data-ds-row-name]"),
            statusEl: li.querySelector("[data-ds-row-status]"),
            lastGlyphKind: ""
          });
        });
      }

      ordered.forEach((t) => {
        const ref = rowRefs.get(t.id);
        if (!ref) return;
        const info = getRowStatusInfo(t);
        ref.li.className = `ml-ds-task-row is-${t.status}`;
        ref.lastGlyphKind = updateGlyphNode(ref.glyphEl, info.glyphKind, info.percent, ref.lastGlyphKind);
        ref.nameEl.textContent = t.title;
        ref.nameEl.title = t.title;
        ref.statusEl.textContent = info.text;
        ref.statusEl.className = `ml-ds-task-status${info.isDet ? " is-determinate ml-ds-tabular" : ""}`;
      });
    }

    function renderFooterDOM(ordered, parts) {
      const cancellableActive = parts.running.filter((t) => typeof t.onCancel === "function");
      let mode = "none";
      if (cancellableActive.length >= 2) {
        mode = `cancel-all:${cancellableActive.length}:${ordered.length}`;
      } else if (parts.allCompleted) {
        mode = `clear-completed:${parts.partialCancelled ? 1 : 0}:${cancelledInCycle}:${ordered.length}`;
      }

      if (mode === lastFootSig) return;
      lastFootSig = mode;

      if (mode === "none") {
        footEl.hidden = true;
        footEl.innerHTML = "";
        return;
      }

      footEl.hidden = false;
      if (cancellableActive.length >= 2) {
        footEl.innerHTML = `
          <span class="ml-ds-foot-meta ml-ds-tabular">共 ${ordered.length} 项任务</span>
          <button type="button" class="ml-ds-foot-btn is-danger" data-ds-foot-act="cancel-all">全部取消（${cancellableActive.length}）</button>
        `;
      } else {
        const meta = parts.partialCancelled
          ? cancelledInCycle > 0
            ? `已完成 ${parts.completed.length} 项，已取消 ${cancelledInCycle} 项`
            : "部分任务已完成"
          : "全部任务已完成";
        footEl.innerHTML = `
          <span class="ml-ds-foot-meta">${meta}</span>
          <button type="button" class="ml-ds-foot-btn" data-ds-foot-act="clear-completed">清空已完成</button>
        `;
      }
    }

    function announceMilestone(ordered, parts, headerVm) {
      if (!ordered.length) {
        if (lastMilestoneKey && lastMilestoneKey !== "idle") {
          lastMilestoneKey = "idle";
          srEl.textContent = "后台任务状态已清空。";
        }
        return;
      }
      // Announce ONLY meaningful lifecycle milestones — zero per-tick percentage spam!
      const key = `${parts.failed.length}:${parts.running.length}:${parts.completed.length}:${parts.partialCancelled ? 1 : 0}:${cancelledInCycle}:${ordered[0].id}:${ordered[0].status}`;
      if (key === lastMilestoneKey) return;
      lastMilestoneKey = key;

      if (parts.failed.length > 0) {
        srEl.textContent = `任务异常：${headerVm.titleText}`;
      } else if (parts.running.length >= 2) {
        srEl.textContent = `${parts.running.length} 项后台任务进行中`;
      } else if (parts.running.length === 1) {
        srEl.textContent = `后台任务运行中：${parts.running[0].title}`;
      } else {
        srEl.textContent = headerVm.titleText;
      }
    }

    function getAvailableMaxWidth() {
      const vw = Math.max(260, global.innerWidth || 1024);
      if (opts.position === "contained-bottom" && hostEl && hostEl.clientWidth > 0) {
        return Math.max(220, Math.min(hostEl.clientWidth, vw) - 24);
      }
      return Math.max(220, vw - 24);
    }

    function measureTargetGeometry(targetExpanded) {
      const availMaxW = getAvailableMaxWidth();
      const maxCompactW = Math.min(460, availMaxW);
      const expandedW = Math.min(opts.expandedWidth, availMaxW);

      vesselEl.style.setProperty("--ds-expanded-w", `${expandedW}px`);
      measurerEl.style.setProperty("--ds-expanded-w", `${expandedW}px`);

      measurerEl.innerHTML = "";
      const box = document.createElement("div");
      box.className = `ml-ds-measurer-box${targetExpanded ? " is-expanded" : ""}`;
      if (targetExpanded) {
        box.style.width = `${expandedW}px`;
      } else {
        box.style.maxWidth = `${maxCompactW}px`;
      }

      const headClone = headEl.cloneNode(true);
      headClone.removeAttribute("id");
      headClone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      box.appendChild(headClone);

      if (targetExpanded) {
        const bodyClone = bodyEl.cloneNode(true);
        bodyClone.removeAttribute("id");
        bodyClone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
        bodyClone.hidden = false;
        bodyClone.classList.remove("is-entering", "is-collapsing");
        bodyClone.style.width = `${expandedW}px`;
        box.appendChild(bodyClone);
      }

      measurerEl.appendChild(box);
      const rect = box.getBoundingClientRect();
      const w = targetExpanded
        ? expandedW
        : clamp(Math.ceil(rect.width), 148, maxCompactW);
      const h = targetExpanded
        ? Math.max(88, Math.ceil(rect.height))
        : Math.max(44, Math.ceil(rect.height));
      measurerEl.innerHTML = "";

      return {
        w,
        h,
        morphRadius: targetExpanded ? 20 : Math.round(h / 2),
        restRadius: targetExpanded ? "20px" : "999px"
      };
    }

    function applyGeometryMorph(target, morphOpts) {
      const mCfg = morphOpts || {};
      const reduced = prefersReducedMotion();
      const instant = Boolean(mCfg.instant) || reduced;

      if (morphTimer) {
        global.clearTimeout(morphTimer);
        morphTimer = null;
      }

      if (!visible || instant) {
        vesselEl.style.transition = "none";
        vesselEl.style.width = `${target.w}px`;
        vesselEl.style.height = `${target.h}px`;
        vesselEl.style.borderRadius = target.restRadius;
        lastMeasuredW = target.w;
        lastMeasuredH = target.h;
        void vesselEl.offsetWidth;
        vesselEl.style.transition = "";
        return;
      }

      if (
        !mCfg.force &&
        Math.abs(target.w - lastMeasuredW) < 2 &&
        Math.abs(target.h - lastMeasuredH) < 2
      ) {
        return;
      }

      // Capture live visual geometry mid-flight for zero-jump interruption
      const liveRect = vesselEl.getBoundingClientRect();
      const computedR = parseFloat(global.getComputedStyle(vesselEl).borderRadius) || 22;
      const clampedLiveR = Math.min(computedR, liveRect.height / 2);

      vesselEl.style.transition = "none";
      vesselEl.style.width = `${liveRect.width.toFixed(1)}px`;
      vesselEl.style.height = `${liveRect.height.toFixed(1)}px`;
      vesselEl.style.borderRadius = `${clampedLiveR.toFixed(1)}px`;
      void vesselEl.offsetWidth;

      const dur = clamp(numOr(mCfg.durMs, opts.morphDurationMs), 100, 600);
      vesselEl.style.setProperty("--ds-morph-dur", `${dur}ms`);
      vesselEl.style.transition = "";
      vesselEl.style.width = `${target.w}px`;
      vesselEl.style.height = `${target.h}px`;
      vesselEl.style.borderRadius = `${target.morphRadius}px`;
      lastMeasuredW = target.w;
      lastMeasuredH = target.h;

      morphTimer = global.setTimeout(() => {
        morphTimer = null;
        if (!destroyed && visible) {
          vesselEl.style.borderRadius = target.restRadius;
        }
      }, dur + 20);
    }

    function buildSnapshot(ordered, parts) {
      const ord = ordered || getOrderedTasks();
      const pts = parts || partitionTasks(ord);
      const vesselState = computeVesselState(ord, pts);
      const tone = computeTone(pts);
      return {
        vesselState,
        tone,
        expanded,
        visible,
        taskCount: ord.length,
        runningCount: pts.running.length,
        completedCount: pts.completed.length,
        failedCount: pts.failed.length,
        cancelledCount: cancelledInCycle,
        partialCancelled: pts.partialCancelled,
        tasks: ord.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          progressMode: t.progressMode,
          percent: t.progressMode === "determinate" && typeof t.percent === "number" ? t.percent : null,
          statusText: t.statusText,
          errorReason: t.errorReason
        })),
        options: {
          position: opts.position,
          autoDismissMs: opts.autoDismissMs,
          morphDurationMs: opts.morphDurationMs,
          expandedWidth: opts.expandedWidth,
          theme: opts.theme
        }
      };
    }

    function emitStateChangeIfNeeded(ordered, parts) {
      if (!opts.onStateChange) return;
      const snap = buildSnapshot(ordered, parts);
      const sig = `${snap.vesselState}|${snap.tone}|${snap.expanded}|${snap.visible}|${snap.taskCount}|${snap.runningCount}|${snap.completedCount}|${snap.failedCount}|${snap.partialCancelled}`;
      if (sig !== lastNotifiedSnapshotSig) {
        lastNotifiedSnapshotSig = sig;
        opts.onStateChange(snap);
      }
    }

    function sync(structuralChange, morphOpts) {
      if (destroyed) return;
      const ordered = getOrderedTasks();
      const parts = partitionTasks(ordered);
      const vesselState = computeVesselState(ordered, parts);

      if (vesselState === "idle") {
        cancelAutoDismiss();
        if (collapseHideTimer) {
          global.clearTimeout(collapseHideTimer);
          collapseHideTimer = null;
        }
        if (enterRaf) {
          global.cancelAnimationFrame(enterRaf);
          enterRaf = null;
        }
        const wasExpanded = expanded;
        expanded = false;
        cancelledInCycle = 0;
        pendingCancelIds.clear();
        vesselEl.setAttribute("data-state", "idle");
        vesselEl.setAttribute("data-tone", "neutral");
        vesselEl.classList.remove("is-expanded");
        vesselEl.classList.add("is-idle");
        vesselEl.setAttribute("aria-hidden", "true");
        vesselEl.inert = true;
        headToggleBtn.setAttribute("aria-expanded", "false");
        chevronBtn.setAttribute("aria-expanded", "false");
        announceMilestone(ordered, parts, null);
        visible = false;
        lastMeasuredW = 0;
        lastMeasuredH = 0;
        if (prefersReducedMotion()) {
          bodyEl.hidden = true;
        } else {
          collapseHideTimer = global.setTimeout(() => {
            collapseHideTimer = null;
            if (!visible && !destroyed) bodyEl.hidden = true;
          }, 210);
        }
        if (wasExpanded && opts.onExpandChange) opts.onExpandChange(false);
        emitStateChangeIfNeeded(ordered, parts);
        return;
      }

      if (collapseHideTimer) {
        global.clearTimeout(collapseHideTimer);
        collapseHideTimer = null;
      }

      const headerVm = buildHeaderViewModel(ordered, parts);
      renderHeaderDOM(headerVm);
      announceMilestone(ordered, parts, headerVm);

      if (expanded) {
        renderTaskListDOM(ordered);
        renderFooterDOM(ordered, parts);
        bodyEl.hidden = false;
        bodyEl.classList.remove("is-collapsing");
      }

      vesselEl.setAttribute("data-state", vesselState);
      vesselEl.setAttribute("data-tone", headerVm.tone);
      vesselEl.classList.toggle("is-expanded", expanded);
      vesselEl.removeAttribute("aria-hidden");
      vesselEl.inert = false;

      const target =
        !structuralChange && expanded && visible
          ? { w: lastMeasuredW, h: lastMeasuredH, morphRadius: 20, restRadius: "20px" }
          : measureTargetGeometry(expanded);
      const wasHidden = !visible;

      if (wasHidden) {
        applyGeometryMorph(target, { instant: true });
        visible = true;
        if ((morphOpts && morphOpts.instant) || prefersReducedMotion()) {
          vesselEl.classList.remove("is-idle");
        } else {
          if (enterRaf) global.cancelAnimationFrame(enterRaf);
          enterRaf = global.requestAnimationFrame(() => {
            enterRaf = null;
            if (visible && !destroyed) vesselEl.classList.remove("is-idle");
          });
        }
      } else {
        applyGeometryMorph(
          target,
          Object.assign({ force: Boolean(structuralChange) }, morphOpts || {})
        );
      }

      scheduleAutoDismissIfEligible();
      emitStateChangeIfNeeded(ordered, parts);
    }

    function setExpanded(nextExpanded, expOpts) {
      if (destroyed) return;
      const ordered = getOrderedTasks();
      if (!ordered.length) return;
      const want = Boolean(nextExpanded);
      if (want === expanded && !(expOpts && expOpts.force)) return;

      cancelAutoDismiss();
      if (collapseHideTimer) {
        global.clearTimeout(collapseHideTimer);
        collapseHideTimer = null;
      }
      if (bodyEnterRaf) {
        global.cancelAnimationFrame(bodyEnterRaf);
        bodyEnterRaf = null;
      }

      const reduced = prefersReducedMotion() || Boolean(expOpts && expOpts.instant);
      expanded = want;

      if (expanded) {
        const parts = partitionTasks(ordered);
        renderTaskListDOM(ordered);
        renderFooterDOM(ordered, parts);
        bodyEl.hidden = false;
        bodyEl.classList.remove("is-collapsing");
        if (!reduced) {
          bodyEl.classList.add("is-entering");
          void bodyEl.offsetWidth;
        }
        sync(true, { instant: reduced, durMs: opts.morphDurationMs });
        if (!reduced) {
          bodyEnterRaf = global.requestAnimationFrame(() => {
            bodyEnterRaf = null;
            if (!destroyed) bodyEl.classList.remove("is-entering");
          });
        }
      } else {
        const collapseDur = Math.max(140, Math.round(opts.morphDurationMs * 0.88));
        if (!reduced && !bodyEl.hidden) {
          bodyEl.classList.remove("is-entering");
          bodyEl.classList.add("is-collapsing");
          collapseHideTimer = global.setTimeout(() => {
            collapseHideTimer = null;
            if (!expanded && !destroyed) {
              bodyEl.hidden = true;
              bodyEl.classList.remove("is-collapsing");
            }
          }, collapseDur);
        } else {
          bodyEl.hidden = true;
          bodyEl.classList.remove("is-entering", "is-collapsing");
        }
        sync(true, { instant: reduced, durMs: collapseDur });
      }

      if (opts.onExpandChange) opts.onExpandChange(expanded);
    }

    function upsertTask(rawTask) {
      if (destroyed || !rawTask || rawTask.id == null) return;
      const id = String(rawTask.id).trim();
      if (!id) return;

      const prev = tasks.get(id);
      const status =
        rawTask.status === "failed" || rawTask.status === "completed"
          ? rawTask.status
          : "running";
      const hasFinitePct = typeof rawTask.percent === "number" && Number.isFinite(rawTask.percent);
      const progressMode =
        rawTask.progressMode === "determinate" && hasFinitePct ? "determinate" : "indeterminate";
      const percent = progressMode === "determinate" ? clamp(rawTask.percent, 0, 100) : null;

      const nextRecord = {
        id,
        title: rawTask.title != null ? String(rawTask.title) : prev ? prev.title : "后台任务",
        status,
        progressMode,
        percent,
        statusText: rawTask.statusText != null ? String(rawTask.statusText) : "",
        errorReason: rawTask.errorReason != null ? String(rawTask.errorReason) : "",
        completedTitle: rawTask.completedTitle != null ? String(rawTask.completedTitle) : "",
        locateLabel: rawTask.locateLabel != null ? String(rawTask.locateLabel).trim() : "",
        partialCancelled: Boolean(rawTask.partialCancelled),
        onLocate: typeof rawTask.onLocate === "function" ? rawTask.onLocate : null,
        onCancel: typeof rawTask.onCancel === "function" ? rawTask.onCancel : null,
        onRetry: typeof rawTask.onRetry === "function" ? rawTask.onRetry : null,
        onDismiss: typeof rawTask.onDismiss === "function" ? rawTask.onDismiss : null,
        orderSeq: prev ? prev.orderSeq : ++taskOrderSeq,
        updatedAt: Date.now()
      };

      const structural =
        !prev ||
        prev.status !== nextRecord.status ||
        prev.title !== nextRecord.title ||
        prev.progressMode !== nextRecord.progressMode ||
        prev.statusText !== nextRecord.statusText ||
        prev.errorReason !== nextRecord.errorReason ||
        prev.locateLabel !== nextRecord.locateLabel ||
        prev.partialCancelled !== nextRecord.partialCancelled ||
        Boolean(prev.onLocate) !== Boolean(nextRecord.onLocate) ||
        Boolean(prev.onCancel) !== Boolean(nextRecord.onCancel) ||
        Boolean(prev.onRetry) !== Boolean(nextRecord.onRetry);

      if (nextRecord.status !== "running") {
        pendingCancelIds.delete(id);
      }
      tasks.set(id, nextRecord);
      sync(structural);
    }

    function removeTask(id, removeOpts) {
      if (destroyed || id == null) return;
      const key = String(id);
      const existing = tasks.get(key);
      if (!existing) return;
      const explicitCancelled = Boolean(removeOpts && removeOpts.reason === "cancelled");
      const wasPendingCancel = pendingCancelIds.delete(key);
      tasks.delete(key);
      if (explicitCancelled || (wasPendingCancel && existing.status === "running")) {
        cancelledInCycle += 1;
      }
      if (tasks.size === 0) {
        cancelledInCycle = 0;
        pendingCancelIds.clear();
      }
      sync(true);
    }

    function clearCompleted() {
      if (destroyed) return;
      let changed = false;
      const toDismiss = [];
      tasks.forEach((task, id) => {
        if (task.status === "completed") {
          toDismiss.push(task);
          tasks.delete(id);
          changed = true;
        }
      });
      if (changed) {
        if (tasks.size === 0) cancelledInCycle = 0;
        toDismiss.forEach((t) => {
          if (t.onDismiss) t.onDismiss(t);
        });
        sync(true);
      }
    }

    function clearAll() {
      if (destroyed) return;
      if (!tasks.size && !visible) return;
      tasks.clear();
      cancelledInCycle = 0;
      pendingCancelIds.clear();
      sync(true);
    }

    function setOptions(patch) {
      if (destroyed || !patch || typeof patch !== "object") return;
      if (patch.position === "fixed-bottom" || patch.position === "contained-bottom") {
        opts.position = patch.position;
      }
      if (patch.autoDismissMs !== undefined) {
        opts.autoDismissMs = Math.max(0, numOr(patch.autoDismissMs, 4500));
      }
      if (patch.morphDurationMs !== undefined) {
        opts.morphDurationMs = clamp(numOr(patch.morphDurationMs, 280), 120, 600);
      }
      if (patch.expandedWidth !== undefined) {
        opts.expandedWidth = clamp(numOr(patch.expandedWidth, 376), 280, 480);
      }
      if (patch.theme === "auto" || patch.theme === "light" || patch.theme === "dark") {
        opts.theme = patch.theme;
      }
      if (typeof patch.isReducedMotion === "function") opts.isReducedMotion = patch.isReducedMotion;
      if (typeof patch.onExpandChange === "function") opts.onExpandChange = patch.onExpandChange;
      if (typeof patch.onStateChange === "function") opts.onStateChange = patch.onStateChange;
      if (typeof patch.onCancelAll === "function") opts.onCancelAll = patch.onCancelAll;

      applyBaseCssVars();
      if (visible) {
        sync(true, { instant: true });
      } else {
        scheduleAutoDismissIfEligible();
      }
    }

    // Event bindings (flat sibling buttons — zero nested interactive elements)
    function onToggleClick() {
      setExpanded(!expanded);
    }

    function onChevronClick(e) {
      e.stopPropagation();
      setExpanded(!expanded);
    }

    function onDismissClick(e) {
      e.stopPropagation();
      clearCompleted();
    }

    function onVesselClick(e) {
      const inlineBtn = e.target.closest("[data-ds-inline-act]");
      if (inlineBtn) {
        e.stopPropagation();
        const act = inlineBtn.getAttribute("data-ds-inline-act");
        const task = tasks.get(inlineBtn.getAttribute("data-ds-task"));
        if (!task) return;
        if (act === "retry" && task.onRetry) task.onRetry(task);
        else if (act === "locate" && task.onLocate) task.onLocate(task);
        return;
      }

      const rowBtn = e.target.closest("[data-ds-row-act]");
      if (rowBtn) {
        e.stopPropagation();
        const act = rowBtn.getAttribute("data-ds-row-act");
        const task = tasks.get(rowBtn.getAttribute("data-ds-task"));
        if (!task) return;
        if (act === "locate" && task.onLocate) {
          task.onLocate(task);
        } else if (act === "retry" && task.onRetry) {
          task.onRetry(task);
        } else if (act === "cancel" && task.onCancel) {
          if (task.status === "running") pendingCancelIds.add(task.id);
          task.onCancel(task);
        }
        return;
      }

      const footBtn = e.target.closest("[data-ds-foot-act]");
      if (footBtn) {
        e.stopPropagation();
        const act = footBtn.getAttribute("data-ds-foot-act");
        if (act === "clear-completed") {
          clearCompleted();
        } else if (act === "cancel-all") {
          const activeList = getOrderedTasks().filter(
            (t) => t.status === "running" && typeof t.onCancel === "function"
          );
          if (!activeList.length) return;
          activeList.forEach((t) => pendingCancelIds.add(t.id));
          if (opts.onCancelAll) {
            opts.onCancelAll(activeList);
          } else {
            activeList.forEach((t) => t.onCancel(t));
          }
        }
      }
    }

    function onMouseEnter() {
      hovered = true;
      cancelAutoDismiss();
    }

    function onMouseLeave() {
      hovered = false;
      scheduleAutoDismissIfEligible();
    }

    function onFocusIn() {
      focused = true;
      cancelAutoDismiss();
    }

    function onFocusOut() {
      focused = vesselEl.contains(document.activeElement);
      if (!focused) scheduleAutoDismissIfEligible();
    }

    function onKeyDown(e) {
      if (e.key !== "Escape" || !expanded) return;
      const focusInside = vesselEl.contains(document.activeElement);
      if (!focusInside && opts.position !== "fixed-bottom") return;
      e.preventDefault();
      setExpanded(false);
      if (headToggleBtn && typeof headToggleBtn.focus === "function") {
        headToggleBtn.focus();
      }
    }

    function onResize() {
      if (visible && !destroyed) sync(true, { instant: true });
    }

    headToggleBtn.addEventListener("click", onToggleClick);
    chevronBtn.addEventListener("click", onChevronClick);
    dismissBtn.addEventListener("click", onDismissClick);
    vesselEl.addEventListener("click", onVesselClick);
    vesselEl.addEventListener("mouseenter", onMouseEnter);
    vesselEl.addEventListener("mouseleave", onMouseLeave);
    vesselEl.addEventListener("focusin", onFocusIn);
    vesselEl.addEventListener("focusout", onFocusOut);
    global.addEventListener("keydown", onKeyDown);
    global.addEventListener("resize", onResize);

    applyBaseCssVars();

    return {
      upsertTask,
      removeTask,
      clearCompleted,
      clearAll,
      setExpanded,
      toggleExpanded() {
        setExpanded(!expanded);
      },
      setOptions,
      getSnapshot() {
        return buildSnapshot();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelAutoDismiss();
        if (morphTimer) global.clearTimeout(morphTimer);
        if (collapseHideTimer) global.clearTimeout(collapseHideTimer);
        if (enterRaf) global.cancelAnimationFrame(enterRaf);
        if (bodyEnterRaf) global.cancelAnimationFrame(bodyEnterRaf);

        headToggleBtn.removeEventListener("click", onToggleClick);
        chevronBtn.removeEventListener("click", onChevronClick);
        dismissBtn.removeEventListener("click", onDismissClick);
        vesselEl.removeEventListener("click", onVesselClick);
        vesselEl.removeEventListener("mouseenter", onMouseEnter);
        vesselEl.removeEventListener("mouseleave", onMouseLeave);
        vesselEl.removeEventListener("focusin", onFocusIn);
        vesselEl.removeEventListener("focusout", onFocusOut);
        global.removeEventListener("keydown", onKeyDown);
        global.removeEventListener("resize", onResize);

        if (dockEl.parentNode) dockEl.parentNode.removeChild(dockEl);
        if (srEl.parentNode) srEl.parentNode.removeChild(srEl);
        if (measurerEl.parentNode) measurerEl.parentNode.removeChild(measurerEl);
        tasks.clear();
        rowRefs.clear();
      }
    };
  }

  global.MotionLabDynamicStatus = { create };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (27 of 27)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildStageWorkbench(container, ctx, opts) {
    const isGallery = Boolean(opts && opts.gallery);
    const initParams = (ctx && ctx.params) || {};

    let demoState = isGallery
      ? "multi-running"
      : initParams.demoState || "multi-running";
    let expandedMode = isGallery
      ? "collapsed"
      : initParams.expanded === "expanded"
        ? "expanded"
        : "collapsed";
    let morphDurationMs = clamp(numOr(initParams.morphDuration, 280), 160, 420);
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";

    let tickTimer = null;
    let uploadPct = 64;
    let statusLog = "点击底部胶囊展开任务级摘要，或直接切换上方场景。";

    const stage = document.createElement("div");
    stage.className = `ml-ds-demo-stage${isGallery ? " is-gallery" : ""}`;
    stage.innerHTML = isGallery
      ? `
        <div class="ml-ds-demo-bar">
          <div class="ml-ds-demo-triggers" role="group" aria-label="快捷预览状态">
            <button type="button" class="ml-ds-demo-btn is-active" data-ds-preset="multi-running">多任务并行</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="failed">异常恢复</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="completed">全部完成</button>
          </div>
          <button type="button" class="ml-ds-demo-btn" data-ds-gallery-toggle>展开摘要</button>
        </div>
        <div class="ml-ds-demo-canvas">
          <div class="ml-ds-demo-eyebrow">
            <span>WORKSPACE / 资产画廊</span>
            <span data-ds-stage-state>multi</span>
          </div>
          <p class="ml-ds-demo-note" data-ds-log></p>
        </div>
      `
      : `
        <div class="ml-ds-demo-bar">
          <div class="ml-ds-demo-triggers" role="group" aria-label="场景状态触发">
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="single-progress">单任务进度</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="multi-running">多任务并发</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="failed">注入异常</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="completed">全部完成</button>
            <button type="button" class="ml-ds-demo-btn" data-ds-preset="idle">清空待机</button>
          </div>
        </div>
        <div class="ml-ds-demo-canvas">
          <div class="ml-ds-demo-eyebrow">
            <span>GLOBAL TASK AWARENESS</span>
            <span class="ml-ds-tabular" data-ds-stage-state>multi</span>
          </div>
          <h3 class="ml-ds-demo-heading">跨页面后台任务轻量感知</h3>
          <p class="ml-ds-demo-note">紧凑态仅保留必要标题、任务数或真实进度；展开态只展示扁平任务级摘要与快捷操作，不复刻文件上传队列或步骤日志。</p>
          <div class="ml-ds-demo-log">
            <span class="ml-ds-demo-log-dot" aria-hidden="true"></span>
            <span data-ds-log></span>
          </div>
        </div>
      `;

    container.innerHTML = "";
    container.appendChild(stage);

    const logEl = stage.querySelector("[data-ds-log]");
    const stateBadgeEl = stage.querySelector("[data-ds-stage-state]");
    const galleryToggleBtn = stage.querySelector("[data-ds-gallery-toggle]");

    function setLog(msg) {
      statusLog = msg;
      if (logEl) logEl.textContent = msg;
    }

    function applyStageTheme() {
      stage.classList.toggle("is-theme-light", theme === "light");
      stage.classList.toggle("is-theme-dark", theme === "dark");
    }

    function syncPresetButtons() {
      stage.querySelectorAll("[data-ds-preset]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-ds-preset") === demoState);
      });
    }

    function stopTicker() {
      if (tickTimer) {
        if (ctx && typeof ctx.clearInterval === "function") ctx.clearInterval(tickTimer);
        else global.clearInterval(tickTimer);
        tickTimer = null;
      }
    }

    const ds = create(stage, {
      position: "contained-bottom",
      autoDismissMs: 5200,
      morphDurationMs,
      expandedWidth: isGallery ? 344 : 376,
      theme,
      isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
      onExpandChange(isExp) {
        expandedMode = isExp ? "expanded" : "collapsed";
        if (galleryToggleBtn) {
          galleryToggleBtn.textContent = isExp ? "收起胶囊" : "展开摘要";
        }
        if (!isGallery && ctx && typeof ctx.syncParam === "function") {
          ctx.syncParam("expanded", expandedMode);
        }
        emitSummary();
      },
      onStateChange(snap) {
        if (stateBadgeEl) {
          stateBadgeEl.textContent =
            snap.vesselState === "idle"
              ? "idle · 0px"
              : `${snap.vesselState} · ${snap.taskCount} 项`;
        }
        if (snap.vesselState === "idle" && demoState !== "idle") {
          setLog("全部任务已结束并自动退场（0px 占位），点击上方按钮可重新触发。");
        }
        emitSummary();
      },
      onCancelAll(activeList) {
        stopTicker();
        activeList.forEach((t) => ds.removeTask(t.id));
        setLog(`已取消全部 ${activeList.length} 项进行中的后台任务。`);
      }
    });

    function emitSummary() {
      if (ctx && typeof ctx.emitState === "function") {
        const s = ds.getSnapshot();
        ctx.emitState(`${s.vesselState} · ${s.taskCount} tasks · ${morphDurationMs}ms`);
      }
    }

    function startUploadProgressTicker() {
      stopTicker();
      const setInt = ctx && typeof ctx.setInterval === "function" ? ctx.setInterval : global.setInterval;
      tickTimer = setInt(() => {
        const snap = ds.getSnapshot();
        const up = snap.tasks.find((t) => t.id === "upload-pack" && t.status === "running");
        if (!up) {
          stopTicker();
          return;
        }
        uploadPct = uploadPct >= 96 ? 42 : uploadPct + 3;
        ds.upsertTask({
          id: "upload-pack",
          title: up.title,
          status: "running",
          progressMode: "determinate",
          percent: uploadPct,
          statusText: up.statusText || "进行中",
          locateLabel: "定位任务",
          onLocate: () => setLog("已定位至源页面「交付队列 · 素材包上传」。"),
          onCancel: () => {
            ds.removeTask("upload-pack");
            setLog("已单独取消「素材包上传」，其余后台任务不受影响。");
          }
        });
      }, 650);
    }

    function applyScenario(nextState, syncToPlayground) {
      stopTicker();
      demoState = nextState;
      syncPresetButtons();
      if (syncToPlayground && !isGallery && ctx && typeof ctx.syncParam === "function") {
        ctx.syncParam("demoState", demoState);
      }

      ds.clearAll();
      uploadPct = 64;

      if (demoState === "single-progress") {
        ds.upsertTask({
          id: "upload-pack",
          title: "正在上传素材包",
          status: "running",
          progressMode: "determinate",
          percent: uploadPct,
          statusText: "进行中",
          locateLabel: "定位任务",
          onLocate: () => setLog("已定位至源页面「交付队列 · 素材包上传」。"),
          onCancel: () => {
            stopTicker();
            ds.removeTask("upload-pack");
            setLog("已取消「素材包上传」，胶囊已退场。");
          }
        });
        setLog("单任务已知进度：仅显示真实可计算的百分比，无冗余计时器。");
        startUploadProgressTicker();
      } else if (demoState === "single-unknown") {
        ds.upsertTask({
          id: "ai-notes",
          title: "正在生成交付说明",
          status: "running",
          progressMode: "indeterminate",
          percent: null,
          statusText: "生成中",
          locateLabel: "查看详情",
          onLocate: () => setLog("已定位至「AI 交付说明」编辑区。"),
          onCancel: () => {
            ds.removeTask("ai-notes");
            setLog("已取消「AI 交付说明」后台生成任务。");
          }
        });
        setLog("单任务未知耗时：仅显示轨道扫光，绝不虚构百分比、字数或秒表。");
      } else if (demoState === "multi-running") {
        ds.upsertTask({
          id: "upload-pack",
          title: "素材包上传",
          status: "running",
          progressMode: "determinate",
          percent: uploadPct,
          statusText: "进行中",
          locateLabel: "定位任务",
          onLocate: () => setLog("已定位至源页面「交付队列 · 素材包上传」。"),
          onCancel: () => {
            ds.removeTask("upload-pack");
            setLog("已单独取消「素材包上传」，剩余任务继续运行。");
          }
        });
        ds.upsertTask({
          id: "ai-notes",
          title: "AI 交付说明",
          status: "running",
          progressMode: "indeterminate",
          percent: null,
          statusText: "生成中",
          locateLabel: "查看详情",
          onLocate: () => setLog("已定位至「AI 交付说明」面板。"),
          onCancel: () => {
            ds.removeTask("ai-notes");
            setLog("已单独取消「AI 交付说明」，剩余任务继续运行。");
          }
        });
        setLog("多任务并行：紧凑态聚合为「2 项后台任务进行中」，展开后可单任务取消或全部取消。");
        startUploadProgressTicker();
      } else if (demoState === "failed") {
        ds.upsertTask({
          id: "upload-pack",
          title: "素材上传",
          status: "failed",
          progressMode: "indeterminate",
          percent: null,
          errorReason: "封面文件超出限制",
          locateLabel: "查看详情",
          onLocate: () => setLog("已跳转至异常来源「交付队列 · 素材上传」查看完整错误。"),
          onRetry: () => {
            uploadPct = 36;
            ds.upsertTask({
              id: "upload-pack",
              title: "素材包上传",
              status: "running",
              progressMode: "determinate",
              percent: uploadPct,
              statusText: "重试中",
              locateLabel: "定位任务",
              onLocate: () => setLog("已定位至「交付队列 · 素材包上传」。"),
              onCancel: () => {
                stopTicker();
                ds.removeTask("upload-pack");
                setLog("已取消重试中的「素材包上传」。");
              }
            });
            setLog("已触发一键重试，任务恢复为后台运行状态。");
            startUploadProgressTicker();
          }
        });
        ds.upsertTask({
          id: "verify-release",
          title: "发布前校验",
          status: "running",
          progressMode: "indeterminate",
          percent: null,
          statusText: "校验中",
          locateLabel: "定位任务",
          onLocate: () => setLog("已定位至「发布前校验」源面板。"),
          onCancel: () => {
            ds.removeTask("verify-release");
            setLog("已取消「发布前校验」。");
          }
        });
        setLog("异常优先态：存在失败任务时自动提升到紧凑胶囊，可直接「重试」且永不自动消失。");
      } else if (demoState === "completed") {
        ds.upsertTask({
          id: "upload-pack",
          title: "素材包上传",
          completedTitle: "素材上传已完成",
          status: "completed",
          progressMode: "determinate",
          percent: 100,
          statusText: "已完成",
          locateLabel: "查看结果",
          onLocate: () => setLog("已定位至入库结果「资产画廊 · Q4 交付包」。")
        });
        ds.upsertTask({
          id: "ai-notes",
          title: "AI 交付说明",
          status: "completed",
          progressMode: "indeterminate",
          percent: null,
          statusText: "已完成",
          locateLabel: "查看结果",
          onLocate: () => setLog("已定位至「AI 交付说明」终稿。")
        });
        setLog("全部完成态：单一翡翠绿勾号确认；悬停、聚焦或展开时自动暂停退场。");
      } else {
        setLog("待机隐藏态：当前无后台任务，胶囊收起至 0px 不占工作区空间。");
      }

      if (demoState !== "idle" && expandedMode === "expanded") {
        ds.setExpanded(true, { instant: true });
      }
      emitSummary();
    }

    stage.querySelectorAll("[data-ds-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyScenario(btn.getAttribute("data-ds-preset"), true);
      });
    });

    if (galleryToggleBtn) {
      galleryToggleBtn.addEventListener("click", () => {
        ds.toggleExpanded();
      });
    }

    applyStageTheme();
    applyScenario(demoState, false);

    return {
      getStateSummary() {
        const s = ds.getSnapshot();
        return `${s.vesselState} · ${s.taskCount} tasks · ${morphDurationMs}ms`;
      },
      setParam(key, val) {
        if (key === "demoState" && !isGallery) {
          applyScenario(val, false);
        } else if (key === "expanded") {
          expandedMode = val === "expanded" ? "expanded" : "collapsed";
          ds.setExpanded(expandedMode === "expanded");
        } else if (key === "morphDuration") {
          morphDurationMs = clamp(numOr(val, 280), 160, 420);
          ds.setOptions({ morphDurationMs });
          emitSummary();
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          applyStageTheme();
          ds.setOptions({ theme });
        }
      },
      reset() {
        demoState = "multi-running";
        expandedMode = "collapsed";
        morphDurationMs = 280;
        theme = "auto";
        applyStageTheme();
        ds.setOptions({ morphDurationMs, theme });
        applyScenario("multi-running", true);
        ds.setExpanded(false);
      },
      destroy() {
        stopTicker();
        ds.destroy();
      }
    };
  }

  function buildContextWorkspace(container, ctx) {
    const initParams = (ctx && ctx.params) || {};
    let morphDurationMs = clamp(numOr(initParams.morphDuration, 280), 160, 420);
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";
    let activePage = "gallery";
    let tickTimer = null;
    let locateFlashTimer = null;

    const sourceTasks = {
      upload: { status: "running", percent: 58, error: "" },
      notes: { status: "running", percent: null, error: "" },
      verify: { status: "idle", percent: null, error: "" }
    };

    const shell = document.createElement("div");
    shell.className = "ml-ds-ctx-shell";
    if (theme === "light" || theme === "dark") {
      shell.setAttribute("data-ml-theme", theme);
    }
    shell.innerHTML = `
      <header class="ml-ds-ctx-nav">
        <div class="ml-ds-ctx-brand">
          <span class="ml-ds-ctx-mark" aria-hidden="true">A</span>
          <span>Atelier Workspace</span>
        </div>
        <div class="ml-ds-ctx-tabs" role="tablist" aria-label="工作区页面切换">
          <button type="button" class="ml-ds-ctx-tab" role="tab" data-ctx-tab="queue" aria-selected="false">交付队列</button>
          <button type="button" class="ml-ds-ctx-tab" role="tab" data-ctx-tab="gallery" aria-selected="true">资产画廊</button>
        </div>
      </header>
      <div class="ml-ds-ctx-body" data-ctx-body></div>
    `;

    container.innerHTML = "";
    container.appendChild(shell);

    const bodyEl = shell.querySelector("[data-ctx-body]");

    function stopTicker() {
      if (tickTimer) {
        if (ctx && typeof ctx.clearInterval === "function") ctx.clearInterval(tickTimer);
        else global.clearInterval(tickTimer);
        tickTimer = null;
      }
    }

    const ds = create(shell, {
      position: "contained-bottom",
      autoDismissMs: 5200,
      morphDurationMs,
      expandedWidth: 376,
      theme,
      isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
      onStateChange() {
        emitSummary();
      },
      onCancelAll(activeList) {
        activeList.forEach((t) => {
          if (sourceTasks[t.id]) sourceTasks[t.id].status = "idle";
          ds.removeTask(t.id);
        });
        renderPage();
      }
    });

    function emitSummary() {
      if (ctx && typeof ctx.emitState === "function") {
        const s = ds.getSnapshot();
        ctx.emitState(`page=${activePage} · ${s.vesselState} · ${s.taskCount} tasks`);
      }
    }

    function locateSourceTask(taskId) {
      activePage = "queue";
      renderPage(taskId);
      ds.setExpanded(false);
      emitSummary();
    }

    function syncTaskToDock(id) {
      const st = sourceTasks[id];
      if (!st || st.status === "idle") {
        ds.removeTask(id);
        return;
      }
      if (id === "upload") {
        ds.upsertTask({
          id: "upload",
          title: "素材包上传",
          completedTitle: "素材包上传已完成",
          status: st.status,
          progressMode: st.status === "running" ? "determinate" : "indeterminate",
          percent: st.status === "running" ? st.percent : null,
          statusText: st.status === "running" ? "进行中" : st.status === "completed" ? "已完成" : "",
          errorReason: st.error || "",
          locateLabel: st.status === "completed" ? "查看结果" : "定位任务",
          onLocate: () => locateSourceTask("upload"),
          onCancel:
            st.status === "running"
              ? () => {
                  sourceTasks.upload.status = "idle";
                  ds.removeTask("upload");
                  renderPage();
                }
              : null,
          onRetry:
            st.status === "failed"
              ? () => {
                  sourceTasks.upload = { status: "running", percent: 28, error: "" };
                  syncTaskToDock("upload");
                  renderPage();
                  ensureTicker();
                }
              : null
        });
      } else if (id === "notes") {
        ds.upsertTask({
          id: "notes",
          title: "AI 交付说明",
          completedTitle: "AI 交付说明已完成",
          status: st.status,
          progressMode: "indeterminate",
          percent: null,
          statusText: st.status === "running" ? "生成中" : st.status === "completed" ? "已完成" : "",
          errorReason: st.error || "",
          locateLabel: st.status === "completed" ? "查看结果" : "查看详情",
          onLocate: () => locateSourceTask("notes"),
          onCancel:
            st.status === "running"
              ? () => {
                  sourceTasks.notes.status = "idle";
                  ds.removeTask("notes");
                  renderPage();
                }
              : null
        });
      } else if (id === "verify") {
        ds.upsertTask({
          id: "verify",
          title: "发布前校验",
          completedTitle: "发布前校验已完成",
          status: st.status,
          progressMode: "indeterminate",
          percent: null,
          statusText: st.status === "running" ? "校验中" : st.status === "completed" ? "已完成" : "",
          errorReason: st.error || "",
          locateLabel: "查看详情",
          onLocate: () => locateSourceTask("verify"),
          onCancel:
            st.status === "running"
              ? () => {
                  sourceTasks.verify.status = "idle";
                  ds.removeTask("verify");
                  renderPage();
                }
              : null
        });
      }
    }

    function ensureTicker() {
      if (tickTimer) return;
      const setInt = ctx && typeof ctx.setInterval === "function" ? ctx.setInterval : global.setInterval;
      tickTimer = setInt(() => {
        let anyRunning = false;
        if (sourceTasks.upload.status === "running") {
          anyRunning = true;
          sourceTasks.upload.percent = Math.min(100, sourceTasks.upload.percent + 4);
          if (sourceTasks.upload.percent >= 100) {
            sourceTasks.upload.status = "completed";
          }
          syncTaskToDock("upload");
        }
        if (sourceTasks.notes.status === "running") {
          anyRunning = true;
        }
        if (sourceTasks.verify.status === "running") {
          anyRunning = true;
        }
        if (activePage === "queue") renderPage();
        if (!anyRunning) stopTicker();
      }, 800);
    }

    function describeSource(st, runLabel) {
      if (st.status === "running") {
        return {
          text: typeof st.percent === "number" ? `${runLabel} · ${st.percent}%` : runLabel,
          cls: ""
        };
      }
      if (st.status === "completed") return { text: "已完成并同步至工作区", cls: "is-ok" };
      if (st.status === "failed") return { text: `失败：${st.error || "网络超时"}`, cls: "is-err" };
      return { text: "未启动", cls: "" };
    }

    function renderPage(flashTaskId) {
      shell.querySelectorAll("[data-ctx-tab]").forEach((btn) => {
        btn.setAttribute("aria-selected", String(btn.getAttribute("data-ctx-tab") === activePage));
      });

      if (activePage === "queue") {
        const upInfo = describeSource(sourceTasks.upload, "上传中");
        const ntInfo = describeSource(sourceTasks.notes, "生成中");
        const vfInfo = describeSource(sourceTasks.verify, "校验中");

        bodyEl.innerHTML = `
          <div class="ml-ds-ctx-head">
            <div>
              <h3 class="ml-ds-ctx-title">交付队列（任务源页面）</h3>
              <p class="ml-ds-ctx-sub">启动任务后可切换到「资产画廊」继续浏览，底部胶囊将持续跨页同步状态。</p>
            </div>
            <button type="button" class="ml-ds-ctx-btn" data-ctx-goto="gallery">前往资产画廊 →</button>
          </div>
          <div class="ml-ds-ctx-list">
            <div class="ml-ds-ctx-item" data-ctx-source="upload">
              <div class="ml-ds-ctx-item-info">
                <div class="ml-ds-ctx-item-title">素材包上传</div>
                <div class="ml-ds-ctx-item-meta ml-ds-tabular ${upInfo.cls}">${esc(upInfo.text)}</div>
              </div>
              <div class="ml-ds-ctx-actions">
                <button type="button" class="ml-ds-ctx-btn" data-ctx-start="upload">启动上传</button>
                <button type="button" class="ml-ds-ctx-btn is-quiet" data-ctx-fail="upload">模拟失败</button>
              </div>
            </div>
            <div class="ml-ds-ctx-item" data-ctx-source="notes">
              <div class="ml-ds-ctx-item-info">
                <div class="ml-ds-ctx-item-title">AI 交付说明</div>
                <div class="ml-ds-ctx-item-meta ${ntInfo.cls}">${esc(ntInfo.text)}</div>
              </div>
              <div class="ml-ds-ctx-actions">
                <button type="button" class="ml-ds-ctx-btn" data-ctx-start="notes">开始生成</button>
                <button type="button" class="ml-ds-ctx-btn is-quiet" data-ctx-done="notes">标记完成</button>
              </div>
            </div>
            <div class="ml-ds-ctx-item" data-ctx-source="verify">
              <div class="ml-ds-ctx-item-info">
                <div class="ml-ds-ctx-item-title">发布前校验</div>
                <div class="ml-ds-ctx-item-meta ${vfInfo.cls}">${esc(vfInfo.text)}</div>
              </div>
              <div class="ml-ds-ctx-actions">
                <button type="button" class="ml-ds-ctx-btn" data-ctx-start="verify">运行校验</button>
              </div>
            </div>
          </div>
        `;

        if (flashTaskId) {
          const row = bodyEl.querySelector(`[data-ctx-source="${flashTaskId}"]`);
          if (row) {
            row.classList.remove("is-located");
            void row.offsetWidth;
            row.classList.add("is-located");
            if (locateFlashTimer) global.clearTimeout(locateFlashTimer);
            locateFlashTimer = global.setTimeout(() => {
              row.classList.remove("is-located");
            }, 1150);
          }
        }
      } else {
        bodyEl.innerHTML = `
          <div class="ml-ds-ctx-head">
            <div>
              <h3 class="ml-ds-ctx-title">资产画廊（已离开交付队列）</h3>
              <p class="ml-ds-ctx-sub">展开底部 Dynamic Status，点击任一任务的「定位任务」或「查看详情」即可直接跳回源面板。</p>
            </div>
          </div>
          <div class="ml-ds-ctx-grid">
            <div class="ml-ds-ctx-card">
              <span class="ml-ds-ctx-card-ext">JSON</span>
              <span class="ml-ds-ctx-card-name">Brand-tokens-v3.4.json</span>
              <span class="ml-ds-ctx-card-meta">48 KB · 已入库</span>
            </div>
            <div class="ml-ds-ctx-card">
              <span class="ml-ds-ctx-card-ext">FIG</span>
              <span class="ml-ds-ctx-card-name">Motion-specs-Q4.fig</span>
              <span class="ml-ds-ctx-card-meta">14.2 MB · 已入库</span>
            </div>
            <div class="ml-ds-ctx-card">
              <span class="ml-ds-ctx-card-ext">PNG</span>
              <span class="ml-ds-ctx-card-name">Release-cover-4k.png</span>
              <span class="ml-ds-ctx-card-meta">6.8 MB · 已入库</span>
            </div>
            <div class="ml-ds-ctx-card">
              <span class="ml-ds-ctx-card-ext">CSS</span>
              <span class="ml-ds-ctx-card-name">tokens.generated.css</span>
              <span class="ml-ds-ctx-card-meta">16 KB · 已入库</span>
            </div>
          </div>
        `;
      }
    }

    shell.addEventListener("click", (e) => {
      const tabBtn = e.target.closest("[data-ctx-tab]");
      if (tabBtn) {
        activePage = tabBtn.getAttribute("data-ctx-tab") === "queue" ? "queue" : "gallery";
        renderPage();
        emitSummary();
        return;
      }

      const gotoBtn = e.target.closest("[data-ctx-goto]");
      if (gotoBtn) {
        activePage = gotoBtn.getAttribute("data-ctx-goto");
        renderPage();
        emitSummary();
        return;
      }

      const startBtn = e.target.closest("[data-ctx-start]");
      if (startBtn) {
        const id = startBtn.getAttribute("data-ctx-start");
        if (id === "upload") sourceTasks.upload = { status: "running", percent: 24, error: "" };
        else if (id === "notes") sourceTasks.notes = { status: "running", percent: null, error: "" };
        else if (id === "verify") sourceTasks.verify = { status: "running", percent: null, error: "" };
        syncTaskToDock(id);
        renderPage();
        ensureTicker();
        return;
      }

      const failBtn = e.target.closest("[data-ctx-fail]");
      if (failBtn) {
        const id = failBtn.getAttribute("data-ctx-fail");
        if (sourceTasks[id]) {
          sourceTasks[id] = { status: "failed", percent: null, error: "封面文件超出限制" };
          syncTaskToDock(id);
          renderPage();
        }
        return;
      }

      const doneBtn = e.target.closest("[data-ctx-done]");
      if (doneBtn) {
        const id = doneBtn.getAttribute("data-ctx-done");
        if (sourceTasks[id]) {
          sourceTasks[id].status = "completed";
          syncTaskToDock(id);
          renderPage();
        }
      }
    });

    syncTaskToDock("upload");
    syncTaskToDock("notes");
    renderPage();
    ensureTicker();
    emitSummary();

    return {
      getStateSummary() {
        const s = ds.getSnapshot();
        return `page=${activePage} · ${s.vesselState} · ${s.taskCount} tasks`;
      },
      setParam(key, val) {
        if (key === "expanded") {
          ds.setExpanded(val === "expanded");
        } else if (key === "morphDuration") {
          morphDurationMs = clamp(numOr(val, 280), 160, 420);
          ds.setOptions({ morphDurationMs });
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          if (theme === "auto") shell.removeAttribute("data-ml-theme");
          else shell.setAttribute("data-ml-theme", theme);
          ds.setOptions({ theme });
        } else if (key === "demoState") {
          if (val === "failed") {
            sourceTasks.upload = { status: "failed", percent: null, error: "封面文件超出限制" };
            syncTaskToDock("upload");
            renderPage();
          } else if (val === "completed") {
            sourceTasks.upload.status = "completed";
            sourceTasks.notes.status = "completed";
            syncTaskToDock("upload");
            syncTaskToDock("notes");
            renderPage();
          } else if (val === "idle") {
            sourceTasks.upload.status = "idle";
            sourceTasks.notes.status = "idle";
            sourceTasks.verify.status = "idle";
            ds.clearAll();
            renderPage();
          } else if (val === "single-progress") {
            sourceTasks.upload = { status: "running", percent: 64, error: "" };
            sourceTasks.notes.status = "idle";
            sourceTasks.verify.status = "idle";
            ds.clearAll();
            syncTaskToDock("upload");
            renderPage();
            ensureTicker();
          } else if (val === "single-unknown") {
            sourceTasks.upload.status = "idle";
            sourceTasks.notes = { status: "running", percent: null, error: "" };
            sourceTasks.verify.status = "idle";
            ds.clearAll();
            syncTaskToDock("notes");
            renderPage();
          } else if (val === "multi-running") {
            sourceTasks.upload = { status: "running", percent: 58, error: "" };
            sourceTasks.notes = { status: "running", percent: null, error: "" };
            sourceTasks.verify.status = "idle";
            ds.clearAll();
            syncTaskToDock("upload");
            syncTaskToDock("notes");
            renderPage();
            ensureTicker();
          }
        }
      },
      reset() {
        stopTicker();
        activePage = "gallery";
        theme = "auto";
        morphDurationMs = 280;
        shell.removeAttribute("data-ml-theme");
        ds.setOptions({ theme: "auto", morphDurationMs: 280 });
        sourceTasks.upload = { status: "running", percent: 58, error: "" };
        sourceTasks.notes = { status: "running", percent: null, error: "" };
        sourceTasks.verify = { status: "idle", percent: null, error: "" };
        ds.clearAll();
        syncTaskToDock("upload");
        syncTaskToDock("notes");
        renderPage();
        ensureTicker();
      },
      destroy() {
        stopTicker();
        if (locateFlashTimer) global.clearTimeout(locateFlashTimer);
        ds.destroy();
      }
    };
  }

  reg.register({
    id: "dynamic-status",
    title: "Dynamic Status",
    category: "Feedback",
    version: "2.5.0",
    sourceFile: "assets/js/components/dynamic-status.js",
    tagline:
      "Cross-page, cross-task bottom-docked matte obsidian status vessel with single-vessel measured-geometry morphing, compact multi-task count, exception priority recovery, and flat task-level summary actions.",
    triggers:
      "Compact Pill Toggle · Multi-Task Count · Exception Priority · Inline Retry / Locate / Cancel · Measured Geometry Morph · Escape Collapse · Auto-Dismiss Pause",
    tokens:
      "--ml-font-sans; --ml-color-stage-bg; --ml-color-surface; --ml-color-border; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-color-success; --ml-color-error; --ml-color-focus; --ml-r-12; --ml-r-16; --ml-r-20; --ml-r-full; --ml-ease-smooth-out; --ml-z-toast;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "demoState",
        label: "Task State",
        type: "select",
        value: "multi-running",
        options: [
          { value: "multi-running", label: "多任务并行" },
          { value: "single-progress", label: "单任务已知进度" },
          { value: "single-unknown", label: "单任务未知耗时" },
          { value: "failed", label: "异常待恢复" },
          { value: "completed", label: "全部完成" },
          { value: "idle", label: "待机隐藏" }
        ]
      },
      {
        key: "expanded",
        label: "Vessel Mode",
        type: "select",
        value: "collapsed",
        options: [
          { value: "collapsed", label: "紧凑态" },
          { value: "expanded", label: "任务摘要展开态" }
        ]
      },
      {
        key: "morphDuration",
        label: "Morph Duration",
        type: "range",
        min: 160,
        max: 420,
        step: 20,
        unit: "ms",
        value: 280
      },
      {
        key: "theme",
        label: "Surface Contrast",
        type: "select",
        value: "auto",
        options: [
          { value: "auto", label: "Auto" },
          { value: "light", label: "Obsidian on Light" },
          { value: "dark", label: "Graphite on Dark" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Single continuous DOM vessel (.ml-ds-vessel) interpolating live width, height, and border-radius (999px <-> 20px) via off-screen clone measurement (.ml-ds-measurer)",
        "Flat sibling <button> header structure (main toggle + inline action + dismiss + bottom-dock upward chevron ^ -> v) with zero nested interactive controls",
        "Flat task-level summary list separated by 1px rgba(255,255,255,0.08) hairlines with zero nested cards and zero file-level queue duplication",
        "Milestone-only screen-reader live region (.ml-ds-sr-only) avoiding per-tick announcement spam"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-stage-bg",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-color-accent-soft",
        "--ml-color-success",
        "--ml-color-error",
        "--ml-color-focus",
        "--ml-elevation-sm",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-20",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-ease-smooth-out",
        "--ml-z-toast"
      ],
      localTokens: [
        "Matte obsidian surface tokens: --ds-bg (#14161a light host / #1b1f27 dark host), --ds-hairline, --ds-ink, --ds-ink-2, --ds-ink-3, --ds-cobalt, --ds-emerald, --ds-crimson",
        "Measured morph geometry & timing tokens: --ds-morph-dur, --ds-morph-ease, --ds-expanded-w, --ds-shadow"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + SVG progress glyphs + CSS transitions)"
      ]
    },
    designNotes: {
      problem:
        "Background uploads, AI generations, and validation checks often continue after a user switches pages; duplicating full file queues or agent step logs inside a floating dock creates visual clutter and noisy telemetry, while generic toasts either block work or vanish before failures are handled.",
      states: [
        "Idle — Retracts cleanly to opacity 0 and pointer-events none, occupying 0px of workspace space.",
        "Single Active Task — Shows only task title plus real percentage when computable, or an orbital arc without fabricated percentage, word counts, or stopwatches when duration is unknown.",
        "Multiple Active Tasks — Leads calmly with active count (N 项后台任务进行中) plus leading progress glyph and upward expand chevron.",
        "Exception Priority — Elevates any failed task immediately to the compact pill with a crimson alert glyph and direct Retry or View action; never auto-dismisses.",
        "Expanded Task-Level Summary — Morphs smoothly into a flat matte obsidian tray listing one row per background task with 1px hairline separators, inline Locate / Retry / Cancel buttons, and a conditional footer for Cancel All (>= 2 cancellable tasks) or Clear Completed.",
        "All Completed — Shows one emerald checkmark with View Result and close buttons, auto-dismissing after autoDismissMs unless hovered, focused, or expanded; reports honest partial-cancel copy whenever some tasks were cancelled."
      ],
      motionPrinciple:
        "280ms cubic-bezier(0.22, 1, 0.36, 1) measured-geometry morphing on one continuous DOM vessel with live getBoundingClientRect mid-flight interruption and locked expanded inner width to eliminate mid-morph text reflow or flicker; prefers-reduced-motion settles instantly.",
      useWhen: [
        "Multi-view workspaces where long-running uploads, exports, AI drafts, or background checks must remain calmly observable and jump-to-source reachable after leaving the originating view."
      ],
      avoidWhen: [
        "Inline per-file upload management (use Smart Upload), detailed step-by-step agent execution or approval flows (use Agent Execution), or simple one-off confirmations (use Toast Stack)."
      ],
      decisions: [
        "Scoped expanded content strictly to task-level summary rows with Locate actions so Dynamic Status complements Smart Upload, Streaming Response, and Agent Execution without cloning their UI.",
        "Eliminated character counters, elapsed stopwatches, and fabricated percentages for unknown-duration tasks so every figure shown is honest and low-noise.",
        "Separated single-task inline Cancel from batch Cancel All (shown in footer only when >= 2 cancellable running tasks exist) to remove cluttered footers during single-task runs.",
        "Kept matte obsidian surface restraint without frosted glass blur, glowing orbs, or heavy drop shadows, shifting from #14161a on light hosts to #1b1f27 with a crisp 1px rim on dark hosts."
      ],
      accessibility: [
        "Flat sibling <button> controls inside the header avoid nested-interactive violations; Escape collapses expanded state and restores focus to the header toggle; dedicated .ml-ds-sr-only polite live region announces lifecycle milestones only; hover, focus, and expanded states pause auto-dismiss."
      ]
    },
    integrationGuide: {
      summary:
        "Mount a global or contained Dynamic Status dock via window.MotionLabDynamicStatus.create(container, config), push task updates with upsertTask(task), and connect each task's onLocate / onRetry / onCancel callbacks to your host routes and task controllers.",
      configSchema: [
        "position ('fixed-bottom' | 'contained-bottom'; default 'fixed-bottom')",
        "autoDismissMs (number; default 4500; 0 disables auto-dismiss)",
        "morphDurationMs (number; default 280) / expandedWidth (number; default 376)",
        "theme ('auto' | 'light' | 'dark'; default 'auto') / isReducedMotion (optional fn)",
        "Task fields for upsertTask — id / title / status ('running' | 'completed' | 'failed') / progressMode ('determinate' | 'indeterminate') / percent (0..100 or null) / statusText / errorReason / locateLabel / onLocate / onCancel / onRetry / onDismiss"
      ],
      events: [
        "onExpandChange(expanded) — fires whenever the vessel expands or collapses",
        "onStateChange(snapshot) — fires on structural state transitions with task counts and vesselState",
        "onCancelAll(activeTasks) — optional batch handler invoked when the user clicks Cancel All in the footer"
      ],
      lifecycle: [
        "Instance methods: upsertTask(task) / removeTask(id) / clearCompleted() / clearAll() / setExpanded(bool) / toggleExpanded() / setOptions(patch) / getSnapshot() / destroy()",
        "destroy() cancels morph and auto-dismiss timers, unbinds window keydown and resize listeners, and removes the dock, live announcer, and off-screen measurer nodes."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.position = 'fixed-bottom';\ncfg.autoDismissMs = 4500;\ncfg.onCancelAll = (active) => active.forEach((t) => cancelJob(t.id));\nconst dock = window.MotionLabDynamicStatus.create(document.body, cfg);\nconst task = {};\ntask.id = 'upload-1';\ntask.title = '素材包上传';\ntask.status = 'running';\ntask.progressMode = 'determinate';\ntask.percent = 64;\ntask.statusText = '进行中';\ntask.locateLabel = '定位任务';\ntask.onLocate = () => navigate('/queue');\ntask.onCancel = () => cancelJob('upload-1');\ndock.upsertTask(task);"
    },
    getExportCode(p) {
      const dur = clamp(numOr(p && p.morphDuration, 280), 160, 420);
      const initTheme = p && (p.theme === "light" || p.theme === "dark") ? p.theme : "auto";
      const initExpanded = Boolean(p && p.expanded === "expanded");
      const initState = (p && p.demoState) || "multi-running";
      const bgColor = initTheme === "dark" ? "#1b1f27" : "#14161a";
      const vesselShadow =
        initTheme === "dark"
          ? "inset 0 1px 0 rgba(255,255,255,.12), 0 0 0 1px rgba(255,255,255,.14), 0 14px 32px -10px rgba(0,0,0,.55)"
          : "inset 0 1px 0 rgba(255,255,255,.09), 0 0 0 1px rgba(20,22,26,.18), 0 12px 28px -10px rgba(15,18,24,.30)";
      const autoDarkCss =
        initTheme === "auto"
          ? `\n@media (prefers-color-scheme: dark) {\n  .ds-vessel { background: #1b1f27; box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 0 0 1px rgba(255,255,255,.14), 0 14px 32px -10px rgba(0,0,0,.55); }\n  .ds-demo-btn { background: #1b1f27; border-color: rgba(255,255,255,.16); color: #e5e7eb; }\n  .ds-demo-btn:hover { background: #262b36; }\n  .ds-demo-log { color: #9ca3af; }\n}`
          : initTheme === "dark"
            ? `\n.ds-demo-btn { background: #1b1f27; border-color: rgba(255,255,255,.16); color: #e5e7eb; }\n.ds-demo-btn:hover { background: #262b36; }\n.ds-demo-log { color: #9ca3af; }`
            : "";

      const html = `<div class="ds-demo-bar">
  <button type="button" class="ds-demo-btn" data-preset="single-progress">单任务进度</button>
  <button type="button" class="ds-demo-btn" data-preset="multi-running">多任务并发</button>
  <button type="button" class="ds-demo-btn" data-preset="failed">注入异常</button>
  <button type="button" class="ds-demo-btn" data-preset="completed">全部完成</button>
  <button type="button" class="ds-demo-btn" data-preset="idle">清空待机</button>
</div>
<p class="ds-demo-log" id="dsLog">点击底部胶囊展开任务级摘要，或直接切换上方状态。</p>

<div class="ds-dock">
  <section class="ds-vessel is-idle" id="dsVessel" data-tone="neutral" aria-label="后台任务动态状态">
    <div class="ds-head" id="dsHead">
      <button type="button" class="ds-head-toggle" id="dsToggle" aria-expanded="false" aria-controls="dsBody">
        <span class="ds-glyph" id="dsGlyph" aria-hidden="true"></span>
        <span class="ds-head-text">
          <span class="ds-title" id="dsTitle"></span>
          <span class="ds-metric" id="dsMetric" hidden></span>
        </span>
      </button>
      <div class="ds-head-right">
        <span id="dsInlineSlot"></span>
        <button type="button" class="ds-icon-btn" id="dsDismiss" aria-label="关闭已完成状态" hidden>×</button>
        <button type="button" class="ds-icon-btn" id="dsChevron" aria-label="展开任务摘要" aria-expanded="false" aria-controls="dsBody">
          <svg class="ds-chev" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 9.8L8 6l3.8 3.8"/></svg>
        </button>
      </div>
    </div>
    <div class="ds-body" id="dsBody" hidden>
      <ul class="ds-list" id="dsList"></ul>
      <div class="ds-foot" id="dsFoot" hidden></div>
    </div>
  </section>
</div>
<div class="ds-sr-only" id="dsSr" aria-live="polite" aria-atomic="true"></div>
<div class="ds-measurer" id="dsMeasurer" aria-hidden="true"></div>`;

      const css = `.ds-demo-bar { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 12px; }
.ds-demo-btn { height: 28px; padding: 0 11px; border-radius: 999px; border: 1px solid rgba(20,22,26,.14); background: #fff; color: #3a3f4a; font: inherit; font-size: 12px; cursor: pointer; }
.ds-demo-btn:hover { background: #f2f1ec; }
.ds-demo-log { font-size: 12.5px; color: #5f6572; margin: 0 0 72px; }
.ds-sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
.ds-dock { position: fixed; left: 50%; bottom: 22px; transform: translateX(-50%); z-index: 100; pointer-events: none; max-width: calc(100vw - 24px); }
.ds-vessel { pointer-events: auto; background: ${bgColor}; color: #f5f6f8; border-radius: 999px; overflow: hidden; box-shadow: ${vesselShadow}; transition: width ${dur}ms cubic-bezier(.22,1,.36,1), height ${dur}ms cubic-bezier(.22,1,.36,1), border-radius ${dur}ms cubic-bezier(.22,1,.36,1), opacity 180ms ease, transform 220ms cubic-bezier(.22,1,.36,1); }
.ds-vessel.is-idle { opacity: 0; pointer-events: none; transform: translateY(12px) scale(.94); }
.ds-vessel[data-tone="failed"] { box-shadow: inset 0 1px 0 rgba(242,116,116,.32), 0 0 0 1px rgba(242,116,116,.24), 0 12px 28px -10px rgba(15,18,24,.32); }
.ds-vessel[data-tone="completed"] { box-shadow: inset 0 1px 0 rgba(90,210,152,.26), 0 0 0 1px rgba(20,22,26,.18), 0 12px 28px -10px rgba(15,18,24,.30); }
.ds-head { min-height: 44px; padding: 0 8px 0 4px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.ds-vessel.is-expanded .ds-head, .ds-measurer-box.is-expanded .ds-head { min-height: 46px; border-bottom: 1px solid rgba(255,255,255,.08); }
.ds-head-toggle { border: 0; background: transparent; color: inherit; font: inherit; padding: 0 4px 0 9px; min-height: 44px; display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; text-align: left; cursor: pointer; }
.ds-glyph { width: 18px; height: 18px; flex: 0 0 18px; display: inline-flex; align-items: center; justify-content: center; }
.ds-orbit { transform-origin: 9px 9px; animation: dsSpin 1.05s linear infinite; }
@keyframes dsSpin { to { transform: rotate(360deg); } }
.ds-head-text { display: flex; align-items: baseline; gap: 7px; min-width: 0; white-space: nowrap; }
.ds-title { font-size: 13px; font-weight: 560; overflow: hidden; text-overflow: ellipsis; }
.ds-metric { font-size: 12px; font-weight: 580; color: #7da2ff; font-variant-numeric: tabular-nums; }
.ds-head-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
.ds-inline-btn { height: 25px; padding: 0 9px; border-radius: 999px; border: 1px solid rgba(255,255,255,.15); background: rgba(255,255,255,.09); color: #f5f6f8; font: inherit; font-size: 11.5px; font-weight: 560; cursor: pointer; }
.ds-inline-btn.is-retry { background: rgba(242,116,116,.18); border-color: rgba(242,116,116,.38); color: #ffd6d6; }
.ds-inline-btn.is-ok { background: rgba(90,210,152,.16); border-color: rgba(90,210,152,.34); color: #bdf5d9; }
.ds-icon-btn { width: 26px; height: 26px; border: 0; border-radius: 999px; background: transparent; color: rgba(245,246,248,.68); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 15px; }
.ds-icon-btn:hover { background: rgba(255,255,255,.1); color: #fff; }
.ds-chev { transition: transform ${dur}ms cubic-bezier(.22,1,.36,1); }
.ds-vessel.is-expanded .ds-chev { transform: rotate(180deg); }
.ds-body { width: min(376px, calc(100vw - 24px)); }
.ds-list { list-style: none; margin: 0; padding: 2px 0; }
.ds-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; padding: 10px 14px; }
.ds-row + .ds-row { border-top: 1px solid rgba(255,255,255,.08); }
.ds-row-main { display: flex; align-items: flex-start; gap: 10px; min-width: 0; flex: 1; }
.ds-row-title { font-size: 13px; font-weight: 560; color: #f5f6f8; }
.ds-row-sub { font-size: 11.5px; color: rgba(245,246,248,.66); font-variant-numeric: tabular-nums; margin-top: 2px; }
.ds-row.is-failed .ds-row-sub { color: #fca5a5; }
.ds-row.is-completed .ds-row-sub { color: #5ad298; }
.ds-row-acts { display: flex; gap: 4px; flex-shrink: 0; }
.ds-row-btn { height: 24px; padding: 0 8px; border-radius: 999px; border: 1px solid rgba(255,255,255,.14); background: rgba(255,255,255,.06); color: rgba(245,246,248,.78); font: inherit; font-size: 11.5px; cursor: pointer; }
.ds-row-btn:hover { background: rgba(255,255,255,.14); color: #fff; }
.ds-row-btn.is-retry { background: rgba(242,116,116,.18); border-color: rgba(242,116,116,.38); color: #ffd6d6; }
.ds-row-btn.is-cancel { border-color: transparent; background: transparent; color: rgba(245,246,248,.5); }
.ds-foot { padding: 8px 14px 10px; border-top: 1px solid rgba(255,255,255,.08); display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: rgba(245,246,248,.52); }
.ds-measurer { position: fixed; left: -9999px; top: -9999px; visibility: hidden; pointer-events: none; }
.ds-measurer-box { display: inline-block; width: max-content; }
.ds-measurer-box.is-expanded { display: block; width: min(376px, calc(100vw - 24px)); }
@media (prefers-reduced-motion: reduce) { .ds-vessel, .ds-chev, .ds-orbit { transition-duration: 0.01ms !important; animation: none !important; } }${autoDarkCss}`;

      const js = `const vessel = document.getElementById("dsVessel");
const head = document.getElementById("dsHead");
const toggleBtn = document.getElementById("dsToggle");
const chevronBtn = document.getElementById("dsChevron");
const dismissBtn = document.getElementById("dsDismiss");
const glyphEl = document.getElementById("dsGlyph");
const titleEl = document.getElementById("dsTitle");
const metricEl = document.getElementById("dsMetric");
const inlineSlot = document.getElementById("dsInlineSlot");
const bodyEl = document.getElementById("dsBody");
const listEl = document.getElementById("dsList");
const footEl = document.getElementById("dsFoot");
const measurer = document.getElementById("dsMeasurer");
const srEl = document.getElementById("dsSr");
const logEl = document.getElementById("dsLog");

const RING_C = 2 * Math.PI * 6.8;
const tasks = new Map();
let expanded = ${initExpanded ? "true" : "false"};
let visible = false, hovered = false, focused = false, autoTimer = null, lastMilestone = "", cancelledInCycle = 0;

function glyphSvg(kind, pct) {
  if (kind === "determinate") {
    const off = (RING_C * (1 - Math.max(0, Math.min(100, pct || 0)) / 100)).toFixed(2);
    return '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="6.8" stroke="rgba(255,255,255,.15)" stroke-width="2"/><circle cx="9" cy="9" r="6.8" stroke="#7da2ff" stroke-width="2" stroke-linecap="round" stroke-dasharray="' + RING_C.toFixed(2) + '" stroke-dashoffset="' + off + '" transform="rotate(-90 9 9)"/></svg>';
  }
  if (kind === "orbital") {
    return '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="6.8" stroke="rgba(255,255,255,.15)" stroke-width="2"/><circle class="ds-orbit" cx="9" cy="9" r="6.8" stroke="#7da2ff" stroke-width="2" stroke-linecap="round" stroke-dasharray="13.5 29.2"/></svg>';
  }
  if (kind === "completed") {
    return '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.4" fill="rgba(90,210,152,.14)" stroke="rgba(90,210,152,.45)" stroke-width="1.3"/><path d="M5.8 9.2L8 11.4L12.5 6.8" stroke="#5ad298" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  return '<svg width="18" height="18" viewBox="0 0 18 18" fill="none"><circle cx="9" cy="9" r="7.4" fill="rgba(242,116,116,.14)" stroke="rgba(242,116,116,.48)" stroke-width="1.3"/><path d="M9 5.7V9.6" stroke="#f27474" stroke-width="1.9" stroke-linecap="round"/><circle cx="9" cy="12.2" r=".95" fill="#f27474"/></svg>';
}

function orderedTasks() {
  const pri = { failed: 3, running: 2, completed: 1 };
  return Array.from(tasks.values()).sort((a, b) => (pri[b.status] || 0) - (pri[a.status] || 0));
}

function measure(isExp) {
  measurer.innerHTML = "";
  const box = document.createElement("div");
  box.className = "ds-measurer-box" + (isExp ? " is-expanded" : "");
  const hc = head.cloneNode(true);
  hc.removeAttribute("id");
  box.appendChild(hc);
  if (isExp) {
    const bc = bodyEl.cloneNode(true);
    bc.removeAttribute("id");
    bc.hidden = false;
    box.appendChild(bc);
  }
  measurer.appendChild(box);
  const r = box.getBoundingClientRect();
  measurer.innerHTML = "";
  const expW = Math.min(376, window.innerWidth - 24);
  return { w: isExp ? expW : Math.min(460, Math.max(150, Math.ceil(r.width))), h: Math.max(44, Math.ceil(r.height)), r: isExp ? 20 : 22 };
}

function scheduleDismiss() {
  clearTimeout(autoTimer);
  const list = orderedTasks();
  if (!list.length || expanded || hovered || focused || !list.every((t) => t.status === "completed")) return;
  autoTimer = setTimeout(() => {
    tasks.forEach((t, id) => { if (t.status === "completed") tasks.delete(id); });
    if (!tasks.size) cancelledInCycle = 0;
    sync();
  }, 4500);
}

function sync(instant) {
  const list = orderedTasks();
  clearTimeout(autoTimer);
  if (!list.length) {
    expanded = false; visible = false; cancelledInCycle = 0;
    vessel.classList.add("is-idle"); vessel.classList.remove("is-expanded");
    bodyEl.hidden = true;
    if (lastMilestone !== "idle") { lastMilestone = "idle"; srEl.textContent = "后台任务状态已清空。"; }
    return;
  }
  const failed = list.filter((t) => t.status === "failed");
  const running = list.filter((t) => t.status === "running");
  const completed = list.filter((t) => t.status === "completed");
  const allDone = list.every((t) => t.status === "completed");
  const hasTaskPartial = completed.some((t) => t.partialCancelled);
  const partialCancelled = allDone && (cancelledInCycle > 0 || hasTaskPartial);
  const tone = failed.length ? "failed" : allDone ? "completed" : "neutral";
  vessel.setAttribute("data-tone", tone);
  vessel.classList.toggle("is-expanded", expanded);
  toggleBtn.setAttribute("aria-expanded", String(expanded));
  chevronBtn.setAttribute("aria-expanded", String(expanded));

  inlineSlot.innerHTML = "";
  dismissBtn.hidden = !(!expanded && allDone);
  if (expanded) {
    glyphEl.innerHTML = glyphSvg(failed.length ? "failed" : running.length ? "orbital" : "completed");
    titleEl.textContent = "后台任务";
    metricEl.textContent = failed.length
      ? failed.length + " 项异常"
      : running.length
        ? running.length + " 项进行中"
        : partialCancelled
          ? cancelledInCycle > 0
            ? (hasTaskPartial ? "部分完成 " : "完成 ") + completed.length + " · 取消 " + cancelledInCycle
            : "部分已完成"
          : "全部已完成";
    metricEl.hidden = false;
  } else if (failed.length) {
    glyphEl.innerHTML = glyphSvg("failed");
    titleEl.textContent = failed.length > 1
      ? failed.length + " 项任务异常"
      : list.length > 1
        ? "1 项任务异常 · " + failed[0].title + "失败"
        : failed[0].title + "失败";
    metricEl.hidden = true;
    inlineSlot.innerHTML = '<button type="button" class="ds-inline-btn is-retry" data-act="retry" data-id="' + failed[0].id + '">重试</button>';
  } else if (running.length >= 2) {
    glyphEl.innerHTML = glyphSvg("orbital");
    titleEl.textContent = running.length + " 项后台任务进行中";
    metricEl.hidden = true;
  } else if (running.length === 1) {
    const t = running[0];
    const isDet = t.progressMode === "determinate" && typeof t.percent === "number";
    glyphEl.innerHTML = glyphSvg(isDet ? "determinate" : "orbital", t.percent);
    titleEl.textContent = t.title;
    metricEl.textContent = isDet ? Math.round(t.percent) + "%" : "";
    metricEl.hidden = !metricEl.textContent;
  } else {
    glyphEl.innerHTML = glyphSvg("completed");
    if (partialCancelled) {
      if (cancelledInCycle > 0 && hasTaskPartial) {
        titleEl.textContent = "部分完成 " + completed.length + " 项，已取消 " + cancelledInCycle + " 项";
      } else if (cancelledInCycle > 0) {
        titleEl.textContent = "已完成 " + completed.length + " 项，已取消 " + cancelledInCycle + " 项";
      } else {
        titleEl.textContent = completed.length === 1 ? completed[0].title + "（部分已完成）" : completed.length + " 项任务部分已完成";
      }
    } else {
      titleEl.textContent = list.length === 1 ? list[0].title + "已完成" : list.length + " 项后台任务已完成";
    }
    metricEl.hidden = true;
    inlineSlot.innerHTML = '<button type="button" class="ds-inline-btn is-ok" data-act="locate" data-id="' + list[0].id + '">查看结果</button>';
  }

  listEl.innerHTML = list.map((t) => {
    const isDet = t.status === "running" && t.progressMode === "determinate" && typeof t.percent === "number";
    const g = t.status === "failed" ? "failed" : t.status === "completed" ? "completed" : isDet ? "determinate" : "orbital";
    const sub = t.status === "failed" ? "失败：" + (t.errorReason || "请重试") : t.status === "completed" ? "已完成" : isDet ? "进行中 · " + Math.round(t.percent) + "%" : (t.statusText || "进行中");
    const acts = t.status === "failed"
      ? '<button type="button" class="ds-row-btn is-retry" data-act="retry" data-id="' + t.id + '">重试</button><button type="button" class="ds-row-btn" data-act="locate" data-id="' + t.id + '">查看详情</button>'
      : t.status === "running"
        ? '<button type="button" class="ds-row-btn" data-act="locate" data-id="' + t.id + '">定位任务</button><button type="button" class="ds-row-btn is-cancel" data-act="cancel" data-id="' + t.id + '" aria-label="取消：' + t.title + '">取消</button>'
        : '<button type="button" class="ds-row-btn" data-act="locate" data-id="' + t.id + '">查看结果</button>';
    return '<li class="ds-row is-' + t.status + '"><div class="ds-row-main"><span class="ds-glyph">' + glyphSvg(g, t.percent) + '</span><div><div class="ds-row-title">' + t.title + '</div><div class="ds-row-sub">' + sub + '</div></div></div><div class="ds-row-acts">' + acts + '</div></li>';
  }).join("");

  if (running.length >= 2) {
    footEl.hidden = false;
    footEl.innerHTML = '<span>共 ' + list.length + ' 项任务</span><button type="button" class="ds-row-btn" data-act="cancel-all">全部取消（' + running.length + '）</button>';
  } else if (allDone) {
    footEl.hidden = false;
    const footMeta = partialCancelled
      ? cancelledInCycle > 0
        ? "已完成 " + completed.length + " 项，已取消 " + cancelledInCycle + " 项"
        : "部分任务已完成"
      : "全部任务已完成";
    footEl.innerHTML = '<span>' + footMeta + '</span><button type="button" class="ds-row-btn" data-act="clear-done">清空已完成</button>';
  } else {
    footEl.hidden = true;
  }
  bodyEl.hidden = !expanded;

  const target = measure(expanded);
  if (!visible || instant) {
    vessel.style.transition = "none";
    vessel.style.width = target.w + "px";
    vessel.style.height = target.h + "px";
    vessel.style.borderRadius = expanded ? "20px" : "999px";
    void vessel.offsetWidth;
    vessel.style.transition = "";
    visible = true;
    requestAnimationFrame(() => vessel.classList.remove("is-idle"));
  } else {
    const live = vessel.getBoundingClientRect();
    vessel.style.transition = "none";
    vessel.style.width = live.width + "px";
    vessel.style.height = live.height + "px";
    vessel.style.borderRadius = Math.min(parseFloat(getComputedStyle(vessel).borderRadius) || 22, live.height / 2) + "px";
    void vessel.offsetWidth;
    vessel.style.transition = "";
    vessel.style.width = target.w + "px";
    vessel.style.height = target.h + "px";
    vessel.style.borderRadius = target.r + "px";
  }

  const mKey = failed.length + ":" + running.length + ":" + allDone;
  if (mKey !== lastMilestone) { lastMilestone = mKey; srEl.textContent = titleEl.textContent; }
  scheduleDismiss();
}

function loadPreset(name) {
  tasks.clear();
  cancelledInCycle = 0;
  if (name === "single-progress") {
    tasks.set("up", { id: "up", title: "正在上传素材包", status: "running", progressMode: "determinate", percent: 64 });
  } else if (name === "single-unknown") {
    tasks.set("ai", { id: "ai", title: "正在生成交付说明", status: "running", progressMode: "indeterminate", statusText: "生成中" });
  } else if (name === "multi-running") {
    tasks.set("up", { id: "up", title: "素材包上传", status: "running", progressMode: "determinate", percent: 64 });
    tasks.set("ai", { id: "ai", title: "AI 交付说明", status: "running", progressMode: "indeterminate", statusText: "生成中" });
  } else if (name === "failed") {
    tasks.set("up", { id: "up", title: "素材上传", status: "failed", errorReason: "封面文件超出限制" });
    tasks.set("vf", { id: "vf", title: "发布前校验", status: "running", progressMode: "indeterminate", statusText: "校验中" });
  } else if (name === "completed") {
    tasks.set("up", { id: "up", title: "素材包上传", status: "completed" });
    tasks.set("ai", { id: "ai", title: "AI 交付说明", status: "completed" });
  }
  sync();
}

toggleBtn.addEventListener("click", () => { expanded = !expanded; sync(); });
chevronBtn.addEventListener("click", (e) => { e.stopPropagation(); expanded = !expanded; sync(); });
dismissBtn.addEventListener("click", (e) => { e.stopPropagation(); tasks.clear(); cancelledInCycle = 0; sync(); });
vessel.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act, id = b.dataset.id;
  if (act === "cancel") {
    const cur = tasks.get(id);
    if (cur) {
      tasks.delete(id);
      if (cur.status === "running") cancelledInCycle += 1;
      if (!tasks.size) cancelledInCycle = 0;
    }
    logEl.textContent = "已取消单任务。";
    sync();
  } else if (act === "cancel-all") {
    let removed = 0;
    tasks.forEach((t, k) => { if (t.status === "running") { tasks.delete(k); removed += 1; } });
    cancelledInCycle += removed;
    if (!tasks.size) cancelledInCycle = 0;
    logEl.textContent = "已全部取消进行中任务。";
    sync();
  } else if (act === "clear-done") { tasks.clear(); cancelledInCycle = 0; sync(); }
  else if (act === "retry" && tasks.has(id)) { tasks.set(id, { id, title: "素材包上传", status: "running", progressMode: "determinate", percent: 32 }); logEl.textContent = "已触发重试。"; sync(); }
  else if (act === "locate") { logEl.textContent = "已定位至源任务面板：" + id; }
});
vessel.addEventListener("mouseenter", () => { hovered = true; clearTimeout(autoTimer); });
vessel.addEventListener("mouseleave", () => { hovered = false; scheduleDismiss(); });
vessel.addEventListener("focusin", () => { focused = true; clearTimeout(autoTimer); });
vessel.addEventListener("focusout", () => { focused = vessel.contains(document.activeElement); if (!focused) scheduleDismiss(); });
window.addEventListener("keydown", (e) => { if (e.key === "Escape" && expanded) { expanded = false; sync(); toggleBtn.focus(); } });
document.querySelectorAll("[data-preset]").forEach((b) => b.addEventListener("click", () => loadPreset(b.dataset.preset)));
loadPreset("${initState}");`;

      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildStageWorkbench(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildStageWorkbench(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildContextWorkspace(container, ctx);
    }
  });
})(window);
