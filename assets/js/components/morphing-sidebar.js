/*
 * Motion Lab — Morphing Sidebar (Formal Production Component 25 of 25)
 * Reusable decoupled navigation sidebar with 4 states:
 *   1. Expanded (252px) — full groups, labels, pending/status badges, optional footer
 *   2. Collapsed Icon Rail (56px) — 0px horizontal icon drift, numeric mini-badges, keyboard/hover tooltips
 *   3. Hover-Intent Floating Peek — overlays canvas with 0px reflow, 12px hover bridge, clean single-line header
 *   4. Mobile Slide-Over Drawer — scrim, Tab focus trap, Escape/scrim/select dismissal & focus restoration
 *
 * Host Factory: window.MotionLabMorphingSidebar = { create, ICONS }
 * Registry ID:  morphing-sidebar
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function numOr(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function formatMiniBadge(count) {
    const n = Math.floor(Number(count) || 0);
    if (n <= 0) return "";
    return n > 9 ? "9+" : String(n);
  }

  function isEditableTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    return Boolean(el.isContentEditable);
  }

  /* Crisp 16px SVG icon set (integer viewBox, 1.5px stroke) */
  const ICONS = {
    panel:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11"/><path class="ml-ms-panel-arrow" d="M10.4 6.2L8.6 8l1.8 1.8"/></svg>',
    chat:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.2A1.7 1.7 0 0 1 4.7 2.5h6.6A1.7 1.7 0 0 1 13 4.2v5.1A1.7 1.7 0 0 1 11.3 11H6.6L3.6 13.4a.35.35 0 0 1-.6-.27V4.2Z"/></svg>',
    spark:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.2l1.25 3.55L12.8 7l-3.55 1.25L8 11.8l-1.25-3.55L3.2 7l3.55-1.25L8 2.2Z"/><path d="M12.6 10.6l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z"/></svg>',
    pin:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.6 2.6h4.8l-.6 3.6 2 1.8v1.2H4.2V8l2-1.8-.6-3.6Z"/><path d="M8 9.2v4.3"/></svg>',
    folder:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 4.5A1.5 1.5 0 0 1 3.7 3h2.6l1.3 1.5h4.7A1.5 1.5 0 0 1 13.8 6v5.8a1.5 1.5 0 0 1-1.5 1.5H3.7a1.5 1.5 0 0 1-1.5-1.5V4.5Z"/></svg>',
    book:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3.2A1.2 1.2 0 0 1 4.2 2H12a1 1 0 0 1 1 1v9.5a.8.8 0 0 1-.8.8H4.4A1.4 1.4 0 0 0 3 14.5V3.2Z"/><path d="M3 11.8a1.4 1.4 0 0 1 1.4-1.3H13"/></svg>',
    doc:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5h5.5L12.5 5.5v8a1 1 0 0 1-1 1h-7.5a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z"/><path d="M9.5 2.5v3h3"/></svg>',
    code:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4.8L2.2 8l3.3 3.2M10.5 4.8L13.8 8l-3.3 3.2M8.8 3.5l-1.6 9"/></svg>',
    git:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="4.5" cy="3.8" r="1.5"/><circle cx="4.5" cy="12.2" r="1.5"/><circle cx="11.5" cy="6.2" r="1.5"/><path d="M4.5 5.3v5.4M11.5 7.7c0 2.1-1.5 3-4.5 3H4.5"/></svg>',
    check:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.6"/><path d="M5.6 8.1l1.6 1.6 3.2-3.4"/></svg>',
    lock:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6.3" rx="1.6"/><path d="M5.5 7.2V5.3a2.5 2.5 0 0 1 5 0v1.9"/></svg>',
    mobile:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="2" width="7" height="12" rx="1.6"/><path d="M7.3 11.8h1.4"/></svg>',
    sliders:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5.5" cy="4.5" r="1.4" fill="currentColor"/><circle cx="10.5" cy="8" r="1.4" fill="currentColor"/><circle cx="6.5" cy="11.5" r="1.4" fill="currentColor"/></svg>',
    plus:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>',
    menu:
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/></svg>',
    close:
      '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };

  function resolveIcon(item) {
    if (item && typeof item.iconSvg === "string" && item.iconSvg.trim()) {
      return item.iconSvg;
    }
    if (item && item.icon && ICONS[item.icon]) {
      return ICONS[item.icon];
    }
    return ICONS.doc;
  }

  function getItemMeta(item) {
    const pending = Math.max(0, Math.floor(Number(item && item.pendingCount) || 0));
    const disabled = Boolean(item && item.disabled);
    const badgeLabel =
      item && item.badgeText != null && String(item.badgeText).trim() !== ""
        ? String(item.badgeText)
        : pending > 0
          ? `${pending} 待处理`
          : item && item.statusText
            ? String(item.statusText)
            : "";

    let metaSuffix = "";
    if (disabled) {
      metaSuffix = item && item.statusText ? String(item.statusText) : "已禁用";
    } else if (pending > 0) {
      metaSuffix = item && item.statusText ? String(item.statusText) : badgeLabel;
    } else if (badgeLabel) {
      metaSuffix = badgeLabel;
    }

    let ariaLabel = item && item.title ? String(item.title) : "";
    if (item && item.tooltip) {
      ariaLabel = String(item.tooltip);
      if (disabled && !/禁用|归档|锁定|disabled/i.test(ariaLabel)) {
        ariaLabel += " · 已禁用";
      }
    } else if (metaSuffix) {
      ariaLabel = `${ariaLabel} · ${metaSuffix}`;
    }

    return {
      pending,
      disabled,
      badgeLabel,
      metaSuffix,
      tooltipTitle: item && item.tooltip ? String(item.tooltip) : String((item && item.title) || ""),
      tooltipMeta: item && item.tooltip ? (disabled && !/禁用|归档|锁定|disabled/i.test(item.tooltip) ? "已禁用" : "") : metaSuffix,
      ariaLabel
    };
  }

  /* ==========================================================================
   * DECOUPLED PRODUCTION FACTORY: window.MotionLabMorphingSidebar.create()
   * ========================================================================== */
  function create(container, config) {
    if (!container || container.nodeType !== 1) {
      throw new Error("MotionLabMorphingSidebar.create requires a valid DOM container");
    }

    const uid = ++instanceSeq;
    const tooltipId = `ml-ms-tip-${uid}`;

    const state = {
      brand: config && config.brand !== undefined ? config.brand : null,
      peekTitle: config && config.peekTitle != null ? String(config.peekTitle) : "",
      groups: Array.isArray(config && config.groups) ? config.groups : [],
      activeId: config && config.activeId != null ? String(config.activeId) : "",
      mode: config && config.mode === "rail" ? "rail" : "expanded",
      railWidth: clamp(numOr(config && config.railWidth, 56), 48, 84),
      expandedWidth: clamp(numOr(config && config.expandedWidth, 252), 180, 360),
      peekWidth: clamp(numOr(config && config.peekWidth, 244), 196, 340),
      morphDurationMs: clamp(numOr(config && config.morphDurationMs, 240), 80, 500),
      hoverIntentMs: clamp(numOr(config && config.hoverIntentMs, 130), 0, 500),
      leaveGraceMs: clamp(numOr(config && config.leaveGraceMs, 170), 40, 600),
      mobileBreakpoint: clamp(numOr(config && config.mobileBreakpoint, 768), 320, 1280),
      drawerScope: config && config.drawerScope === "contained" ? "contained" : "viewport",
      drawerHostEl: (config && config.drawerHostEl) || null,
      ariaLabel: (config && config.ariaLabel) || "主导航",
      footer: (config && config.footer) || null,
      keyboardShortcut: Boolean(config && config.keyboardShortcut),
      isReducedMotion: typeof (config && config.isReducedMotion) === "function" ? config.isReducedMotion : null,
      onSelect: typeof (config && config.onSelect) === "function" ? config.onSelect : null,
      onModeChange: typeof (config && config.onModeChange) === "function" ? config.onModeChange : null,
      onPeekChange: typeof (config && config.onPeekChange) === "function" ? config.onPeekChange : null,
      onMobileOpenChange: typeof (config && config.onMobileOpenChange) === "function" ? config.onMobileOpenChange : null
    };

    let peekOpen = false;
    let mobileOpen = false;
    let isMobileViewport = false;
    let enterTimer = null;
    let leaveTimer = null;
    let overlayCleanupTimer = null;
    let focusRaf = null;
    let lastMobileTriggerEl = null;
    let activeTooltipTarget = null;
    let destroyed = false;

    const externalPeekEl = config && config.peekEl && config.peekEl.nodeType === 1 ? config.peekEl : null;
    const externalScrimEl = config && config.scrimEl && config.scrimEl.nodeType === 1 ? config.scrimEl : null;
    const ownsPeekEl = !externalPeekEl;
    const ownsScrimEl = !externalScrimEl;

    // Build primary sidebar DOM shell inside container
    container.innerHTML = "";
    const rootEl = document.createElement("aside");
    rootEl.className = "ml-ms";
    if (state.drawerScope === "contained") {
      rootEl.classList.add("is-contained");
    }
    rootEl.setAttribute("data-mode", state.mode);
    rootEl.setAttribute("aria-label", state.ariaLabel);

    const innerEl = document.createElement("div");
    innerEl.className = "ml-ms-inner";
    rootEl.appendChild(innerEl);

    const tooltipEl = document.createElement("div");
    tooltipEl.className = "ml-ms-tooltip";
    tooltipEl.id = tooltipId;
    tooltipEl.setAttribute("role", "tooltip");
    tooltipEl.setAttribute("aria-hidden", "true");
    rootEl.appendChild(tooltipEl);

    // Peek element: either self-contained inside rootEl (0px canvas reflow) or host-supplied
    const peekEl = externalPeekEl || document.createElement("div");
    peekEl.classList.add("ml-ms-peek");
    if (externalPeekEl) {
      peekEl.classList.add("is-external");
    } else {
      rootEl.appendChild(peekEl);
    }
    peekEl.setAttribute("aria-hidden", "true");
    peekEl.inert = true;

    // Mobile drawer scrim: host-supplied or owned
    const scrimEl = externalScrimEl || document.createElement("div");
    scrimEl.classList.add("ml-ms-scrim");
    if (state.drawerScope === "contained") {
      scrimEl.classList.add("is-contained");
    }
    scrimEl.setAttribute("aria-hidden", "true");
    if (ownsScrimEl) {
      const scrimParent =
        state.drawerScope === "contained"
          ? state.drawerHostEl || container.parentElement || document.body
          : document.body;
      scrimParent.appendChild(scrimEl);
    }

    container.appendChild(rootEl);

    function applyCssVars() {
      const targets = externalPeekEl ? [rootEl, peekEl] : [rootEl];
      targets.forEach((el) => {
        el.style.setProperty("--ms-rail-w", `${state.railWidth}px`);
        el.style.setProperty("--ms-expanded-w", `${state.expandedWidth}px`);
        el.style.setProperty("--ms-peek-w", `${state.peekWidth}px`);
        el.style.setProperty("--ms-morph-dur", `${state.morphDurationMs}ms`);
      });
    }

    function prefersReducedMotion() {
      if (state.isReducedMotion) return Boolean(state.isReducedMotion());
      if (rootEl.closest && rootEl.closest(".ml-reduced-motion")) return true;
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function shortcutSuffix() {
      return state.keyboardShortcut ? " (⌘B)" : "";
    }

    function getResolvedPeekTitle() {
      if (state.peekTitle && state.peekTitle.trim()) return state.peekTitle.trim();
      const firstGroup = state.groups.find((g) => g && g.label);
      return firstGroup ? String(firstGroup.label) : "导航";
    }

    function findItemById(id) {
      for (let i = 0; i < state.groups.length; i += 1) {
        const g = state.groups[i];
        if (!g || !Array.isArray(g.items)) continue;
        for (let j = 0; j < g.items.length; j += 1) {
          if (String(g.items[j].id) === String(id)) return g.items[j];
        }
      }
      return null;
    }

    function clearPeekTimers() {
      clearTimeout(enterTimer);
      clearTimeout(leaveTimer);
      enterTimer = null;
      leaveTimer = null;
    }

    function hideTooltip() {
      tooltipEl.classList.remove("is-visible");
      tooltipEl.setAttribute("aria-hidden", "true");
      if (activeTooltipTarget) {
        activeTooltipTarget.removeAttribute("aria-describedby");
        activeTooltipTarget = null;
      }
    }

    function showTooltipFor(targetEl, title, meta) {
      if (state.mode !== "rail" || peekOpen || mobileOpen || isMobileViewport) {
        hideTooltip();
        return;
      }
      if (!targetEl || !title) {
        hideTooltip();
        return;
      }
      const rootRect = rootEl.getBoundingClientRect();
      const elRect = targetEl.getBoundingClientRect();
      const topPx = clamp(elRect.top - rootRect.top + elRect.height / 2, 18, Math.max(18, rootRect.height - 18));
      tooltipEl.style.top = `${Math.round(topPx)}px`;
      tooltipEl.innerHTML =
        `<span>${esc(title)}</span>` +
        (meta ? `<span class="ml-ms-tooltip-meta"> · ${esc(meta)}</span>` : "");
      tooltipEl.classList.add("is-visible");
      tooltipEl.setAttribute("aria-hidden", "false");

      if (activeTooltipTarget && activeTooltipTarget !== targetEl) {
        activeTooltipTarget.removeAttribute("aria-describedby");
      }
      activeTooltipTarget = targetEl;
      if (targetEl.tagName === "BUTTON") {
        targetEl.setAttribute("aria-describedby", tooltipId);
      }
    }

    function syncExternalPeekRect() {
      if (!externalPeekEl) return;
      const rect = rootEl.getBoundingClientRect();
      const top = Math.max(10, Math.round(rect.top + 8));
      const maxH = Math.max(180, Math.min(global.innerHeight - top - 10, Math.round(rect.height - 16)));
      peekEl.style.left = `${Math.round(rect.right + 8)}px`;
      peekEl.style.top = `${top}px`;
      peekEl.style.bottom = "auto";
      peekEl.style.height = `${maxH}px`;
    }

    function syncInteractiveTabIndexes() {
      const inDrawer = mobileOpen;
      const isRailDesktop = state.mode === "rail" && !inDrawer;

      // Expanded top-right toggle button
      const topToggle = innerEl.querySelector("[data-ms-top-toggle]");
      if (topToggle) {
        const suffix = shortcutSuffix();
        if (inDrawer) {
          topToggle.setAttribute("title", "关闭导航抽屉");
          topToggle.setAttribute("aria-label", "关闭导航抽屉");
          topToggle.setAttribute("aria-expanded", "true");
          topToggle.setAttribute("data-ms-toggle-dir", "collapse");
          topToggle.tabIndex = 0;
        } else if (isRailDesktop) {
          topToggle.setAttribute("title", `固定展开侧栏${suffix}`);
          topToggle.setAttribute("aria-label", `固定展开侧栏${suffix}`);
          topToggle.setAttribute("aria-expanded", "false");
          topToggle.setAttribute("data-ms-toggle-dir", "expand");
          topToggle.tabIndex = -1;
        } else {
          topToggle.setAttribute("title", `收起为图标栏${suffix}`);
          topToggle.setAttribute("aria-label", `收起为图标栏${suffix}`);
          topToggle.setAttribute("aria-expanded", "true");
          topToggle.setAttribute("data-ms-toggle-dir", "collapse");
          topToggle.tabIndex = 0;
        }
      }

      // Rail bottom expand toggle button
      const railToggle = innerEl.querySelector("[data-ms-rail-toggle]");
      if (railToggle) {
        const suffix = shortcutSuffix();
        railToggle.setAttribute("title", `固定展开侧栏${suffix}`);
        railToggle.setAttribute("aria-label", `固定展开侧栏${suffix}`);
        railToggle.setAttribute("aria-expanded", "false");
        railToggle.tabIndex = isRailDesktop ? 0 : -1;
      }

      // Peek panel interactivity (strictly disabled when closed!)
      const peekButtons = peekEl.querySelectorAll("button");
      peekButtons.forEach((btn) => {
        const isDisabled = btn.disabled || btn.getAttribute("aria-disabled") === "true";
        btn.tabIndex = peekOpen && !isDisabled ? 0 : -1;
      });
    }

    function renderGroupListHtml(isPeek) {
      return state.groups
        .map((g, gIdx) => {
          const groupLabel = g && g.label ? String(g.label) : "";
          const groupId = g && g.id ? String(g.id) : `g-${gIdx}`;
          const items = Array.isArray(g && g.items) ? g.items : [];
          return `
            <div class="ml-ms-group" data-ms-group="${esc(groupId)}">
              ${groupLabel ? `<div class="ml-ms-group-label">${esc(groupLabel)}</div>` : ""}
              <div class="ml-ms-list" role="list">
                ${items
                  .map((it) => {
                    const idStr = String(it.id);
                    const active = idStr === state.activeId;
                    const meta = getItemMeta(it);
                    const miniBadge = formatMiniBadge(meta.pending);
                    const hasBadge = Boolean(meta.badgeLabel);
                    const disabledAttrs = meta.disabled
                      ? 'disabled aria-disabled="true" data-ms-disabled="true" tabindex="-1"'
                      : `tabindex="${isPeek ? (peekOpen ? "0" : "-1") : "0"}"`;
                    return `
                      <div class="ml-ms-item-slot" role="listitem" data-ms-tip-title="${esc(meta.tooltipTitle)}" data-ms-tip-meta="${esc(meta.tooltipMeta)}">
                        <button
                          type="button"
                          class="ml-ms-item${active ? " is-active" : ""}${hasBadge ? " has-badge" : ""}${meta.disabled ? " is-disabled" : ""}"
                          data-ms-id="${esc(idStr)}"
                          aria-current="${active ? "page" : "false"}"
                          aria-label="${esc(meta.ariaLabel)}"
                          ${disabledAttrs}
                        >
                          <span class="ml-ms-item-icon">
                            ${resolveIcon(it)}
                            ${!isPeek && miniBadge ? `<span class="ml-ms-rail-count" aria-hidden="true">${esc(miniBadge)}</span>` : ""}
                          </span>
                          <span class="ml-ms-item-text">${esc(it.title)}</span>
                          ${
                            hasBadge
                              ? `<span class="ml-ms-item-badge${meta.pending > 0 && !meta.disabled ? " is-pending" : ""}" aria-hidden="true">${esc(meta.badgeLabel)}</span>`
                              : ""
                          }
                        </button>
                      </div>`;
                  })
                  .join("")}
              </div>
            </div>`;
        })
        .join("");
    }

    function renderFooterHtml(isPeek) {
      const f = state.footer;
      const suffix = shortcutSuffix();
      const hasCustomFooter = Boolean(f && (f.label || f.icon || f.iconSvg));
      const expandTitle = `固定展开侧栏${suffix}`;

      if (isPeek) {
        if (!hasCustomFooter) return "";
        return `
          <div class="ml-ms-foot">
            <button type="button" class="ml-ms-foot-btn" data-ms-footer-action tabindex="${peekOpen ? "0" : "-1"}" aria-label="${esc(f.label || "更多操作")}">
              <span class="ml-ms-item-icon">${resolveIcon(f)}</span>
              <span class="ml-ms-foot-label">${esc(f.label || "")}</span>
              ${f.badge ? `<span class="ml-ms-foot-badge">${esc(f.badge)}</span>` : ""}
            </button>
          </div>`;
      }

      return `
        <div class="ml-ms-foot${hasCustomFooter ? "" : " is-empty"}">
          ${
            hasCustomFooter
              ? `<button type="button" class="ml-ms-foot-btn" data-ms-footer-action data-ms-tip-title="${esc(f.label || "操作")}" data-ms-tip-meta="${esc(f.badge || "")}" aria-label="${esc(f.label || "操作")}">
                   <span class="ml-ms-item-icon">${resolveIcon(f)}</span>
                   <span class="ml-ms-foot-label">${esc(f.label || "")}</span>
                   ${f.badge ? `<span class="ml-ms-foot-badge">${esc(f.badge)}</span>` : ""}
                 </button>`
              : ""
          }
          <button
            type="button"
            class="ml-ms-foot-btn ml-ms-rail-expand"
            data-ms-toggle
            data-ms-rail-toggle
            data-ms-toggle-dir="expand"
            data-ms-tip-title="固定展开侧栏"
            data-ms-tip-meta="${state.keyboardShortcut ? "⌘B" : ""}"
            title="${esc(expandTitle)}"
            aria-label="${esc(expandTitle)}"
            aria-expanded="false"
          >
            <span class="ml-ms-item-icon">${ICONS.panel}</span>
            <span class="ml-ms-foot-label">固定展开侧栏</span>
          </button>
        </div>`;
    }

    function renderMainHtml() {
      const suffix = shortcutSuffix();
      const collapseTitle = `收起为图标栏${suffix}`;
      const hasBrand = Boolean(state.brand && (state.brand.mark || state.brand.name));

      const topBarHtml = hasBrand
        ? `
          <div class="ml-ms-top">
            <span class="ml-ms-brand-mark" aria-hidden="true">${esc(state.brand.mark || String(state.brand.name || "M").charAt(0))}</span>
            <span class="ml-ms-brand-name">${esc(state.brand.name || "")}</span>
            <button
              type="button"
              class="ml-ms-toggle-btn"
              data-ms-toggle
              data-ms-top-toggle
              data-ms-toggle-dir="collapse"
              title="${esc(collapseTitle)}"
              aria-label="${esc(collapseTitle)}"
              aria-expanded="true"
            >${ICONS.panel}</button>
          </div>`
        : `
          <div class="ml-ms-top is-minimal">
            <span class="ml-ms-brand-name">${esc(getResolvedPeekTitle())}</span>
            <button
              type="button"
              class="ml-ms-toggle-btn"
              data-ms-toggle
              data-ms-top-toggle
              data-ms-toggle-dir="collapse"
              title="${esc(collapseTitle)}"
              aria-label="${esc(collapseTitle)}"
              aria-expanded="true"
            >${ICONS.panel}</button>
          </div>`;

      return `
        ${topBarHtml}
        <nav class="ml-ms-scroll" aria-label="${esc(state.ariaLabel)}">
          ${renderGroupListHtml(false)}
        </nav>
        ${renderFooterHtml(false)}`;
    }

    function renderPeekHtml() {
      const suffix = shortcutSuffix();
      const pinTitle = `固定展开侧栏${suffix}`;
      return `
        <div class="ml-ms-peek-top">
          <span class="ml-ms-peek-title">${esc(getResolvedPeekTitle())}</span>
          <button
            type="button"
            class="ml-ms-toggle-btn"
            data-ms-toggle
            data-ms-toggle-dir="expand"
            title="${esc(pinTitle)}"
            aria-label="${esc(pinTitle)}"
            aria-expanded="false"
            tabindex="${peekOpen ? "0" : "-1"}"
          >${ICONS.panel}</button>
        </div>
        <nav class="ml-ms-scroll" aria-label="${esc(getResolvedPeekTitle())}">
          ${renderGroupListHtml(true)}
        </nav>
        ${renderFooterHtml(true)}`;
    }

    function handleItemSelect(id) {
      const item = findItemById(id);
      if (!item || item.disabled) return;
      setActive(id);
      if (peekOpen) setPeek(false);
      if (mobileOpen) setMobileOpen(false);
      if (state.onSelect) state.onSelect(String(id), item);
    }

    function handleToggleClick(isPeek) {
      if (mobileOpen) {
        setMobileOpen(false);
        return;
      }
      if (isPeek) {
        setMode("expanded");
        return;
      }
      toggleMode();
    }

    function bindPanelInteractions(panelEl, isPeek) {
      panelEl.querySelectorAll("[data-ms-toggle]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          handleToggleClick(isPeek);
        });
      });

      panelEl.querySelectorAll("[data-ms-id]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (btn.disabled || btn.getAttribute("aria-disabled") === "true") return;
          const id = btn.getAttribute("data-ms-id");
          handleItemSelect(id);
        });
      });

      panelEl.querySelectorAll("[data-ms-footer-action]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (peekOpen) setPeek(false);
          if (mobileOpen) setMobileOpen(false);
          if (state.footer && typeof state.footer.onClick === "function") {
            state.footer.onClick();
          }
        });
      });

      if (!isPeek) {
        // Tooltip hover triggers (slots cover disabled buttons too!)
        panelEl.querySelectorAll(".ml-ms-item-slot, [data-ms-footer-action], [data-ms-rail-toggle]").forEach((el) => {
          el.addEventListener("pointerenter", (e) => {
            if (e.pointerType === "touch") return;
            const tTitle = el.getAttribute("data-ms-tip-title");
            const tMeta = el.getAttribute("data-ms-tip-meta");
            const target = el.classList.contains("ml-ms-item-slot") ? el.querySelector("button") || el : el;
            showTooltipFor(target, tTitle, tMeta);
          });
        });

        // Keyboard focus tooltip triggers
        panelEl.querySelectorAll(".ml-ms-item, [data-ms-footer-action], [data-ms-rail-toggle]").forEach((btn) => {
          btn.addEventListener("focus", () => {
            const slot = btn.closest(".ml-ms-item-slot");
            const source = slot || btn;
            showTooltipFor(btn, source.getAttribute("data-ms-tip-title"), source.getAttribute("data-ms-tip-meta"));
          });
        });
      }
    }

    function render() {
      applyCssVars();
      rootEl.setAttribute("data-mode", state.mode);
      rootEl.setAttribute("aria-label", state.ariaLabel);
      innerEl.innerHTML = renderMainHtml();
      peekEl.innerHTML = renderPeekHtml();
      bindPanelInteractions(innerEl, false);
      bindPanelInteractions(peekEl, true);
      syncInteractiveTabIndexes();
    }

    function setActive(itemId) {
      state.activeId = itemId != null ? String(itemId) : "";
      [innerEl, peekEl].forEach((panel) => {
        panel.querySelectorAll("[data-ms-id]").forEach((btn) => {
          const isAct = btn.getAttribute("data-ms-id") === state.activeId;
          btn.classList.toggle("is-active", isAct);
          btn.setAttribute("aria-current", isAct ? "page" : "false");
        });
      });
    }

    function setPeek(open) {
      let next = Boolean(open);
      if (state.mode !== "rail" || mobileOpen || isMobileViewport) {
        next = false;
      }
      if (next === peekOpen) return;
      peekOpen = next;
      if (peekOpen) {
        hideTooltip();
        syncExternalPeekRect();
        peekEl.inert = false;
        peekEl.setAttribute("aria-hidden", "false");
        peekEl.classList.add("is-open");
      } else {
        peekEl.classList.remove("is-open");
        peekEl.setAttribute("aria-hidden", "true");
        peekEl.inert = true;
      }
      syncInteractiveTabIndexes();
      if (state.onPeekChange) state.onPeekChange(peekOpen);
    }

    function setMode(nextMode) {
      clearPeekTimers();
      const resolved = nextMode === "rail" ? "rail" : "expanded";
      const changed = resolved !== state.mode;
      state.mode = resolved;
      if (resolved === "expanded") {
        setPeek(false);
        hideTooltip();
      }
      // Update attribute in-place (zero DOM teardown -> smooth mid-flight reversal!)
      rootEl.setAttribute("data-mode", state.mode);
      syncInteractiveTabIndexes();
      if (changed && state.onModeChange) state.onModeChange(state.mode);
    }

    function toggleMode() {
      setMode(state.mode === "expanded" ? "rail" : "expanded");
    }

    function getFocusableInDrawer() {
      const nodes = innerEl.querySelectorAll(
        'button:not([disabled]):not([aria-disabled="true"]):not([tabindex="-1"]), a[href]:not([tabindex="-1"]), [tabindex="0"]'
      );
      return Array.prototype.filter.call(nodes, (el) => {
        if (el.classList.contains("ml-ms-rail-expand")) return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
    }

    function setMobileOpen(open, triggerEl) {
      const next = Boolean(open);
      if (next === mobileOpen) return;

      clearPeekTimers();
      clearTimeout(overlayCleanupTimer);
      if (focusRaf) cancelAnimationFrame(focusRaf);

      if (next) {
        setPeek(false);
        hideTooltip();
        lastMobileTriggerEl =
          triggerEl && triggerEl.nodeType === 1
            ? triggerEl
            : document.activeElement && document.activeElement !== document.body
              ? document.activeElement
              : null;

        if (!isMobileViewport) {
          const curW = Math.round(rootEl.getBoundingClientRect().width);
          if (curW > 0) container.style.width = `${curW}px`;
          rootEl.classList.add("is-mobile-drawer-overlay");
          void rootEl.offsetWidth;
        }

        mobileOpen = true;
        rootEl.classList.add("is-mobile-open");
        rootEl.setAttribute("role", "dialog");
        rootEl.setAttribute("aria-modal", "true");
        scrimEl.classList.add("is-open");
        scrimEl.setAttribute("aria-hidden", "false");
        syncInteractiveTabIndexes();

        if (lastMobileTriggerEl) {
          lastMobileTriggerEl.setAttribute("aria-expanded", "true");
        }

        focusRaf = requestAnimationFrame(() => {
          focusRaf = null;
          if (!mobileOpen || destroyed) return;
          const focusables = getFocusableInDrawer();
          const closeBtn = innerEl.querySelector("[data-ms-top-toggle]");
          const target = closeBtn && focusables.includes(closeBtn) ? closeBtn : focusables[0];
          if (target) target.focus();
        });

        if (state.onMobileOpenChange) state.onMobileOpenChange(true);
      } else {
        mobileOpen = false;
        rootEl.classList.remove("is-mobile-open");
        rootEl.removeAttribute("role");
        rootEl.removeAttribute("aria-modal");
        scrimEl.classList.remove("is-open");
        scrimEl.setAttribute("aria-hidden", "true");
        syncInteractiveTabIndexes();

        const restoreEl = lastMobileTriggerEl;
        lastMobileTriggerEl = null;

        const finishOverlayClose = () => {
          if (mobileOpen || destroyed) return;
          rootEl.classList.remove("is-mobile-drawer-overlay");
          container.style.width = "";
        };

        if (rootEl.classList.contains("is-mobile-drawer-overlay")) {
          if (prefersReducedMotion()) {
            finishOverlayClose();
          } else {
            overlayCleanupTimer = setTimeout(finishOverlayClose, state.morphDurationMs + 20);
          }
        }

        if (restoreEl) {
          restoreEl.setAttribute("aria-expanded", "false");
          if (restoreEl.isConnected && typeof restoreEl.focus === "function") {
            restoreEl.focus();
          }
        }

        if (state.onMobileOpenChange) state.onMobileOpenChange(false);
      }
    }

    function syncViewportMode() {
      const mobileNow = global.innerWidth < state.mobileBreakpoint;
      if (mobileNow === isMobileViewport) return;
      isMobileViewport = mobileNow;
      rootEl.classList.toggle("is-mobile-viewport", isMobileViewport);
      if (isMobileViewport) {
        clearPeekTimers();
        setPeek(false);
        hideTooltip();
      } else if (mobileOpen) {
        setMobileOpen(false);
      }
    }

    function handleNavArrowKeys(e, panelEl) {
      const key = e.key;
      if (key !== "ArrowDown" && key !== "ArrowUp" && key !== "Home" && key !== "End") return;
      const activeEl = document.activeElement;
      if (!activeEl || !panelEl.contains(activeEl) || !activeEl.matches(".ml-ms-item")) return;

      const enabledItems = Array.prototype.slice.call(
        panelEl.querySelectorAll('.ml-ms-item:not([disabled]):not([aria-disabled="true"])')
      );
      if (!enabledItems.length) return;

      const curIdx = enabledItems.indexOf(activeEl);
      let nextIdx = curIdx;
      if (key === "ArrowDown") nextIdx = curIdx < 0 ? 0 : (curIdx + 1) % enabledItems.length;
      else if (key === "ArrowUp") nextIdx = curIdx <= 0 ? enabledItems.length - 1 : curIdx - 1;
      else if (key === "Home") nextIdx = 0;
      else if (key === "End") nextIdx = enabledItems.length - 1;

      e.preventDefault();
      enabledItems[nextIdx].focus();
    }

    // Event Handlers
    function onInnerPointerEnter(e) {
      if (e.pointerType === "touch" || state.mode !== "rail" || mobileOpen || isMobileViewport) return;
      clearTimeout(leaveTimer);
      leaveTimer = null;
      if (!peekOpen) {
        clearTimeout(enterTimer);
        enterTimer = setTimeout(() => {
          enterTimer = null;
          setPeek(true);
        }, state.hoverIntentMs);
      }
    }

    function onInnerPointerLeave(e) {
      if (e.pointerType === "touch") return;
      clearTimeout(enterTimer);
      enterTimer = null;
      hideTooltip();
      if (state.mode === "rail" && peekOpen) {
        clearTimeout(leaveTimer);
        leaveTimer = setTimeout(() => {
          leaveTimer = null;
          setPeek(false);
        }, state.leaveGraceMs);
      }
    }

    function onInnerFocusOut(e) {
      const nextTarget = e.relatedTarget;
      if (!nextTarget || !innerEl.contains(nextTarget)) {
        hideTooltip();
      }
    }

    function onPeekPointerEnter() {
      clearTimeout(leaveTimer);
      leaveTimer = null;
    }

    function onPeekPointerLeave(e) {
      if (e.pointerType === "touch") return;
      clearTimeout(enterTimer);
      enterTimer = null;
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => {
        leaveTimer = null;
        setPeek(false);
      }, state.leaveGraceMs);
    }

    function onInnerKeyDown(e) {
      handleNavArrowKeys(e, innerEl);
    }

    function onPeekKeyDown(e) {
      handleNavArrowKeys(e, peekEl);
    }

    function onScrimClick() {
      setMobileOpen(false);
    }

    function onDocumentPointerDown(e) {
      if (!peekOpen) return;
      const target = e.target;
      if (rootEl.contains(target) || peekEl.contains(target)) return;
      clearPeekTimers();
      setPeek(false);
    }

    function onDocumentKeyDown(e) {
      if (destroyed) return;

      // Mobile drawer Tab focus trap
      if (mobileOpen && e.key === "Tab") {
        const focusables = getFocusableInDrawer();
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !innerEl.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !innerEl.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
        return;
      }

      if (e.key === "Escape") {
        if (mobileOpen) {
          e.preventDefault();
          setMobileOpen(false);
          return;
        }
        if (peekOpen) {
          e.preventDefault();
          const focusWasInPeek = peekEl.contains(document.activeElement);
          clearPeekTimers();
          setPeek(false);
          if (focusWasInPeek) {
            const safeId =
              typeof CSS !== "undefined" && typeof CSS.escape === "function"
                ? CSS.escape(state.activeId)
                : String(state.activeId).replace(/["\\]/g, "\\$&");
            const fallbackBtn =
              innerEl.querySelector(`.ml-ms-item[data-ms-id="${safeId}"]:not([disabled])`) ||
              innerEl.querySelector("[data-ms-rail-toggle]");
            if (fallbackBtn) fallbackBtn.focus();
          }
          return;
        }
        if (tooltipEl.classList.contains("is-visible")) {
          hideTooltip();
        }
        return;
      }

      if (
        state.keyboardShortcut &&
        (e.metaKey || e.ctrlKey) &&
        !e.altKey &&
        !e.shiftKey &&
        String(e.key).toLowerCase() === "b" &&
        !isEditableTarget(e.target)
      ) {
        e.preventDefault();
        if (isMobileViewport || mobileOpen) {
          setMobileOpen(!mobileOpen);
        } else {
          toggleMode();
        }
      }
    }

    function onWindowResize() {
      syncViewportMode();
      if (peekOpen && externalPeekEl) {
        syncExternalPeekRect();
      }
    }

    innerEl.addEventListener("pointerenter", onInnerPointerEnter);
    innerEl.addEventListener("pointerleave", onInnerPointerLeave);
    innerEl.addEventListener("focusout", onInnerFocusOut);
    innerEl.addEventListener("keydown", onInnerKeyDown);
    peekEl.addEventListener("pointerenter", onPeekPointerEnter);
    peekEl.addEventListener("pointerleave", onPeekPointerLeave);
    peekEl.addEventListener("keydown", onPeekKeyDown);
    scrimEl.addEventListener("click", onScrimClick);
    document.addEventListener("pointerdown", onDocumentPointerDown);
    document.addEventListener("keydown", onDocumentKeyDown);
    global.addEventListener("resize", onWindowResize);

    // Initial render & viewport check
    render();
    syncViewportMode();

    return {
      setMode,
      getMode: () => state.mode,
      toggleMode,
      setPeek,
      isPeekOpen: () => peekOpen,
      setMobileOpen,
      isMobileOpen: () => mobileOpen,
      setActive,
      updateGroups(nextGroups, nextActiveId) {
        state.groups = Array.isArray(nextGroups) ? nextGroups : [];
        if (nextActiveId !== undefined) state.activeId = String(nextActiveId);
        render();
      },
      setConfig(patch) {
        if (!patch || typeof patch !== "object") return;
        let needsRender = false;
        if (patch.brand !== undefined) {
          state.brand = patch.brand;
          needsRender = true;
        }
        if (patch.peekTitle !== undefined) {
          state.peekTitle = patch.peekTitle == null ? "" : String(patch.peekTitle);
          needsRender = true;
        }
        if (patch.footer !== undefined) {
          state.footer = patch.footer;
          needsRender = true;
        }
        if (patch.ariaLabel !== undefined) {
          state.ariaLabel = String(patch.ariaLabel || "主导航");
          rootEl.setAttribute("aria-label", state.ariaLabel);
          needsRender = true;
        }
        if (patch.railWidth !== undefined) {
          state.railWidth = clamp(numOr(patch.railWidth, 56), 48, 84);
        }
        if (patch.expandedWidth !== undefined) {
          state.expandedWidth = clamp(numOr(patch.expandedWidth, 252), 180, 360);
        }
        if (patch.peekWidth !== undefined) {
          state.peekWidth = clamp(numOr(patch.peekWidth, 244), 196, 340);
        }
        if (patch.morphDurationMs !== undefined) {
          state.morphDurationMs = clamp(numOr(patch.morphDurationMs, 240), 80, 500);
        }
        if (patch.hoverIntentMs !== undefined) {
          state.hoverIntentMs = clamp(numOr(patch.hoverIntentMs, 130), 0, 500);
        }
        if (patch.leaveGraceMs !== undefined) {
          state.leaveGraceMs = clamp(numOr(patch.leaveGraceMs, 170), 40, 600);
        }
        if (patch.mobileBreakpoint !== undefined) {
          state.mobileBreakpoint = clamp(numOr(patch.mobileBreakpoint, 768), 320, 1280);
          syncViewportMode();
        }
        if (patch.keyboardShortcut !== undefined) {
          state.keyboardShortcut = Boolean(patch.keyboardShortcut);
          needsRender = true;
        }
        if (typeof patch.onSelect === "function") state.onSelect = patch.onSelect;
        if (typeof patch.onModeChange === "function") state.onModeChange = patch.onModeChange;
        if (typeof patch.onPeekChange === "function") state.onPeekChange = patch.onPeekChange;
        if (typeof patch.onMobileOpenChange === "function") state.onMobileOpenChange = patch.onMobileOpenChange;

        applyCssVars();
        if (patch.groups !== undefined) {
          state.groups = Array.isArray(patch.groups) ? patch.groups : [];
          if (patch.activeId !== undefined) state.activeId = String(patch.activeId);
          needsRender = true;
        } else if (patch.activeId !== undefined) {
          setActive(patch.activeId);
        }

        if (needsRender) {
          render();
        }
        if (patch.mode !== undefined) {
          setMode(patch.mode);
        }
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        clearPeekTimers();
        clearTimeout(overlayCleanupTimer);
        if (focusRaf) cancelAnimationFrame(focusRaf);

        innerEl.removeEventListener("pointerenter", onInnerPointerEnter);
        innerEl.removeEventListener("pointerleave", onInnerPointerLeave);
        innerEl.removeEventListener("focusout", onInnerFocusOut);
        innerEl.removeEventListener("keydown", onInnerKeyDown);
        peekEl.removeEventListener("pointerenter", onPeekPointerEnter);
        peekEl.removeEventListener("pointerleave", onPeekPointerLeave);
        peekEl.removeEventListener("keydown", onPeekKeyDown);
        scrimEl.removeEventListener("click", onScrimClick);
        document.removeEventListener("pointerdown", onDocumentPointerDown);
        document.removeEventListener("keydown", onDocumentKeyDown);
        global.removeEventListener("resize", onWindowResize);

        if (ownsScrimEl && scrimEl.parentNode) {
          scrimEl.parentNode.removeChild(scrimEl);
        } else if (externalScrimEl) {
          externalScrimEl.classList.remove("is-open");
        }

        if (externalPeekEl) {
          externalPeekEl.classList.remove("is-open", "ml-ms-peek", "is-external");
          externalPeekEl.innerHTML = "";
        }

        container.style.width = "";
        container.innerHTML = "";
      }
    };
  }

  global.MotionLabMorphingSidebar = { create, ICONS };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (25 of 25)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildAiChatData() {
    return {
      brand: { mark: "A", name: "Atlas Chat" },
      peekTitle: "对话列表",
      ariaLabel: "AI 会话导航",
      activeId: "chat-pricing",
      footer: { label: "新建会话", icon: "plus", badge: "⌘N" },
      groups: [
        {
          id: "pinned",
          label: "置顶对话",
          items: [
            { id: "chat-pricing", title: "SaaS 定价模型重构", icon: "pin", pendingCount: 2, badgeText: "2 生成中", statusText: "2 条生成中" },
            { id: "chat-design", title: "组件库暗色模式规范", icon: "spark", statusText: "刚刚" }
          ]
        },
        {
          id: "recent",
          label: "最近会话",
          items: [
            { id: "chat-sql", title: "慢查询索引分析", icon: "chat", statusText: "14:20" },
            { id: "chat-copy", title: "发版说明润色", icon: "doc", statusText: "昨天" }
          ]
        },
        {
          id: "knowledge",
          label: "工具与知识库",
          items: [
            { id: "kb-tokens", title: "Design Tokens 文档", icon: "book", statusText: "34 篇" },
            { id: "kb-archive", title: "旧版模型（已归档）", icon: "lock", statusText: "已归档", disabled: true }
          ]
        }
      ],
      threads: {
        "chat-pricing": {
          prompt: "帮我检查月付和年付八折的整数分结算逻辑，避免页面月均价与账单总额出现 1 分偏差。",
          reply: "已整理 2 组边界用例并生成校验脚本，核心原则是先算出折后单月整数分，再乘以 12 作为年度实付总额。",
          points: [
            "月付 12000 分 -> 年付单月 9600 分，年度实付 115200 分（零舍入差）",
            "正在后台并行生成 Stripe / 发票对账测试用例（2 项进行中）"
          ]
        },
        "chat-design": {
          prompt: "明暗主题切换时，悬浮面板和主画布的层次对比应该如何用语义 Token 表达？",
          reply: "浅色下主画布用纯白 surface、侧栏用微暖 stage-bg；深色下用 1px 细描边叠加 elevation-lg 区分浮层。",
          points: [
            "所有组件私有变量统一前缀，不修改全局 tokens.json",
            "徽章前景色固定绑定 --ml-color-accent-contrast 保证 ≥ 4.5:1 对比度"
          ]
        },
        "chat-sql": {
          prompt: "orders 表按 tenant_id + created_at 查询超过 800ms，索引怎么调？",
          reply: "将单列 created_at 索引改为复合索引 (tenant_id, created_at DESC)，可跳过回表排序并将扫描行数压到 1% 以下。",
          points: [
            "避免在 created_at 上套 DATE() 函数导致索引失效",
            "分页改用游标 (created_at, id) 替代大 offset"
          ]
        },
        "chat-copy": {
          prompt: "把 v2.4 发版日志改成平实克制的技术更新说明。",
          reply: "已去掉夸张修饰词，按「新增能力 / 行为修复 / 兼容性说明」三段整理完成，可直接贴入 Release Notes。",
          points: [
            "Morphing Sidebar 正式加入组件库（支持 4 状态与焦点恢复）",
            "修复收起态悬浮预览偶发残留点击拦截的问题"
          ]
        },
        "kb-tokens": {
          prompt: "检索知识库里与间距、圆角、过渡曲线相关的官方 Token 名称。",
          reply: "共命中 34 篇规范文档，核心动效曲线为 --ml-ease-smooth-out，快速反馈时长 --ml-dur-quick (150ms)。",
          points: [
            "圆角阶梯：--ml-r-4 / --ml-r-8 / --ml-r-12 / --ml-r-16 / --ml-r-full",
            "层级阶梯：--ml-z-sticky (40) < --ml-z-popover (60) < --ml-z-tooltip (70) < --ml-z-dialog (80)"
          ]
        }
      }
    };
  }

  function buildCodeReviewData() {
    return {
      brand: { mark: "L", name: "Lumen Review" },
      peekTitle: "审阅导航",
      ariaLabel: "代码审阅任务导航",
      activeId: "pr-pricing",
      footer: { label: "审阅规则配置", icon: "sliders", badge: "5" },
      groups: [
        {
          id: "pending",
          label: "待审阅变更",
          items: [
            { id: "pr-pricing", title: "年付周期定价校验", icon: "code", pendingCount: 3, badgeText: "3 待审", statusText: "3 处待审" },
            { id: "pr-mobile", title: "移动端抽屉焦点恢复", icon: "mobile", pendingCount: 1, badgeText: "1 待审", statusText: "1 处待审" },
            { id: "pr-migration", title: "遗留账单表迁移（锁定）", icon: "lock", statusText: "已锁定", disabled: true }
          ]
        },
        {
          id: "approved",
          label: "最近已核准",
          items: [
            { id: "pr-tokens", title: "语义 Token 明暗对齐", icon: "check", statusText: "已核准" },
            { id: "pr-diff", title: "行内字级 Diff 高亮", icon: "doc", statusText: "已合并" }
          ]
        }
      ],
      reviews: {
        "pr-pricing": {
          pr: "PR #418",
          file: "src/billing/calcPricingCents.ts",
          summary: "统一按整数分计算年付八折月均价与年度总计，消除浮点舍入偏差。",
          lines: [
            { kind: "ctx", text: "  export function calcPricingCents(monthly: number, annual: boolean) {" },
            { kind: "del", text: "-   const total = annual ? monthly * 12 * 0.8 : monthly;" },
            { kind: "add", text: "+   const billedMonthly = annual ? Math.round(monthly * 0.8) : monthly;" },
            { kind: "add", text: "+   const total = annual ? billedMonthly * 12 : billedMonthly;" },
            { kind: "ctx", text: "    return { billedMonthly, total };" }
          ]
        },
        "pr-mobile": {
          pr: "PR #421",
          file: "assets/js/components/morphing-sidebar.js",
          summary: "打开移动端抽屉时记录触发按钮，Escape 或遮罩关闭后自动恢复键盘焦点。",
          lines: [
            { kind: "ctx", text: "  function setMobileOpen(open, triggerEl) {" },
            { kind: "del", text: "-   rootEl.classList.toggle('is-mobile-open', open);" },
            { kind: "add", text: "+   lastMobileTriggerEl = triggerEl || document.activeElement;" },
            { kind: "add", text: "+   if (!open && lastMobileTriggerEl?.isConnected) lastMobileTriggerEl.focus();" }
          ]
        },
        "pr-tokens": {
          pr: "PR #409",
          file: "assets/css/components/morphing-sidebar.css",
          summary: "全部组件样式复用 --ml-* 语义 Token，私有变量统一收敛到 --ms-*。",
          lines: [
            { kind: "ctx", text: "  .ml-ms-rail-count {" },
            { kind: "add", text: "+   background: var(--ms-accent);" },
            { kind: "add", text: "+   color: var(--ms-accent-contrast);" },
            { kind: "ctx", text: "  }" }
          ]
        },
        "pr-diff": {
          pr: "PR #402",
          file: "assets/js/components/inline-diff.js",
          summary: "拆分字级变更片段并保留上下文折叠锚点，切换分栏视图不丢失滚动位置。",
          lines: [
            { kind: "ctx", text: "  function renderSegments(segs, kind) {" },
            { kind: "add", text: "+   return segs.map((s) => s.hi ? highlight(s.t, kind) : esc(s.t)).join('');" },
            { kind: "ctx", text: "  }" }
          ]
        }
      }
    };
  }

  function buildDemoWorkbench(container, ctx, opts) {
    const isGallery = Boolean(opts && opts.gallery);
    const isContext = Boolean(opts && opts.context);
    const initialParams = (ctx && ctx.params) || {};

    let scenario = isGallery
      ? "ai-chat"
      : isContext
        ? "code-review"
        : initialParams.scenario === "code-review"
          ? "code-review"
          : "ai-chat";
    let mode = isGallery ? "expanded" : initialParams.mode === "rail" ? "rail" : "expanded";
    let morphDurationMs = clamp(numOr(initialParams.morphDuration, 240), 160, 360);
    let hoverIntentMs = clamp(numOr(initialParams.hoverIntent, 130), 60, 240);

    let data = scenario === "code-review" ? buildCodeReviewData() : buildAiChatData();
    let activeId = data.activeId;
    let peekOpen = false;
    let mobileOpen = false;
    let sidebar = null;

    const frame = document.createElement("div");
    frame.className = `ml-ms-demo-frame${isGallery ? " is-gallery" : ""}`;
    frame.innerHTML = `
      <div class="ml-ms-demo-sidebar-slot" data-ms-slot></div>
      <div class="ml-ms-demo-canvas">
        <header class="ml-ms-demo-topbar">
          <div class="ml-ms-demo-top-left">
            ${
              !isGallery
                ? `<button type="button" class="ml-ms-demo-chip-btn" data-ms-open-drawer aria-expanded="false" title="打开移动端抽屉预览">${ICONS.menu}<span>抽屉</span></button>`
                : ""
            }
            <span class="ml-ms-demo-top-title" data-ms-canvas-title></span>
          </div>
          <div class="ml-ms-demo-top-actions">
            <button type="button" class="ml-ms-demo-chip-btn" data-ms-quick-toggle></button>
          </div>
        </header>
        <div class="ml-ms-demo-body" data-ms-canvas-body></div>
      </div>
    `;

    container.innerHTML = "";
    container.appendChild(frame);

    const slotEl = frame.querySelector("[data-ms-slot]");
    const titleEl = frame.querySelector("[data-ms-canvas-title]");
    const bodyEl = frame.querySelector("[data-ms-canvas-body]");
    const quickToggleBtn = frame.querySelector("[data-ms-quick-toggle]");
    const openDrawerBtn = frame.querySelector("[data-ms-open-drawer]");

    function findActiveItem() {
      for (let i = 0; i < data.groups.length; i += 1) {
        const hit = data.groups[i].items.find((it) => it.id === activeId);
        if (hit) return hit;
      }
      return data.groups[0] && data.groups[0].items[0];
    }

    function stateSummaryText() {
      const scLabel = scenario === "code-review" ? "Code Review" : "AI Chat";
      const stLabel = mobileOpen ? "mobile-drawer" : peekOpen ? "rail + peek" : mode;
      return `${scLabel} · ${stLabel} · ${morphDurationMs}ms`;
    }

    function emit() {
      if (ctx && typeof ctx.emitState === "function") {
        ctx.emitState(stateSummaryText());
      }
    }

    function renderCanvas() {
      const activeItem = findActiveItem();
      const modeBadge = mobileOpen
        ? "移动端抽屉"
        : peekOpen
          ? "悬浮预览 · 0px 重排"
          : mode === "rail"
            ? "图标栏 56px"
            : `展开 ${isGallery ? 220 : 252}px`;

      if (quickToggleBtn) {
        quickToggleBtn.textContent = mode === "expanded" ? "收起为图标栏" : "展开侧栏";
      }

      if (scenario === "code-review") {
        const rev = data.reviews[activeId] || data.reviews["pr-pricing"];
        titleEl.textContent = `${rev.pr} · ${activeItem ? activeItem.title : ""}`;
        const pending = Number((activeItem && activeItem.pendingCount) || 0);

        bodyEl.innerHTML = `
          <div class="ml-ms-demo-meta-row">
            <span class="ml-ms-cr-file">${esc(rev.file)}</span>
            <span class="ml-ms-demo-state-tag">状态：<strong>${esc(modeBadge)}</strong></span>
          </div>
          <p class="ml-ms-cr-summary">${esc(rev.summary)}</p>
          <div class="ml-ms-cr-diff">
            ${rev.lines
              .map(
                (ln) =>
                  `<div class="ml-ms-cr-line${ln.kind === "del" ? " is-del" : ln.kind === "add" ? " is-add" : ""}">${esc(ln.text)}</div>`
              )
              .join("")}
          </div>
          <div class="ml-ms-cr-action-bar">
            <span class="ml-ms-demo-state-tag">${pending > 0 ? `当前剩余 ${pending} 处待审变更` : "该变更已全部核准"}</span>
            <button type="button" class="ml-ms-cr-approve-btn${pending === 0 ? " is-done" : ""}" data-ms-approve-step>
              ${pending > 0 ? "核准 1 处变更" : "重置为待审"}
            </button>
          </div>
          <div class="ml-ms-demo-hint">收起为图标栏后悬停左侧图标可触发悬浮预览，主审阅画布保持 0px 水平重排。</div>
        `;

        const approveBtn = bodyEl.querySelector("[data-ms-approve-step]");
        if (approveBtn && activeItem) {
          approveBtn.addEventListener("click", () => {
            if ((activeItem.pendingCount || 0) > 0) {
              activeItem.pendingCount -= 1;
              activeItem.badgeText = activeItem.pendingCount > 0 ? `${activeItem.pendingCount} 待审` : "已核准";
              activeItem.statusText = activeItem.pendingCount > 0 ? `${activeItem.pendingCount} 处待审` : "已核准";
            } else {
              activeItem.pendingCount = activeItem.id === "pr-pricing" ? 3 : 1;
              activeItem.badgeText = `${activeItem.pendingCount} 待审`;
              activeItem.statusText = `${activeItem.pendingCount} 处待审`;
            }
            if (sidebar) sidebar.updateGroups(data.groups, activeId);
            renderCanvas();
            emit();
          });
        }
      } else {
        const thread = data.threads[activeId] || data.threads["chat-pricing"];
        titleEl.textContent = activeItem ? activeItem.title : "AI 会话";
        bodyEl.innerHTML = `
          <div class="ml-ms-demo-meta-row">
            <span class="ml-ms-demo-state-tag">画布宽度锁定 · <strong>${esc(modeBadge)}</strong></span>
          </div>
          <div class="ml-ms-chat-user">${esc(thread.prompt)}</div>
          <div class="ml-ms-chat-reply">
            <p>${esc(thread.reply)}</p>
            ${
              !isGallery
                ? `<ul class="ml-ms-chat-points">${thread.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>`
                : ""
            }
          </div>
          ${
            !isGallery
              ? '<div class="ml-ms-demo-hint">试试收起侧栏：图标中心严格保持 0px 偏移，角标显示具体数量，悬停或键盘 Tab 可查看完整说明与悬浮预览。</div>'
              : ""
          }
        `;
      }
    }

    function mountSidebarInstance() {
      if (sidebar) sidebar.destroy();
      const customFooter = data.footer
        ? Object.assign({}, data.footer, {
            onClick() {
              const firstEnabled = data.groups[0] && data.groups[0].items.find((it) => !it.disabled);
              if (firstEnabled) {
                activeId = firstEnabled.id;
                sidebar.setActive(activeId);
                renderCanvas();
                emit();
              }
            }
          })
        : null;

      sidebar = create(slotEl, {
        brand: data.brand,
        peekTitle: data.peekTitle,
        ariaLabel: data.ariaLabel,
        groups: data.groups,
        activeId,
        mode,
        expandedWidth: isGallery ? 220 : 252,
        railWidth: 56,
        peekWidth: isGallery ? 216 : 244,
        morphDurationMs,
        hoverIntentMs,
        leaveGraceMs: 170,
        mobileBreakpoint: isGallery ? 360 : 540,
        drawerScope: "contained",
        drawerHostEl: frame,
        footer: customFooter,
        keyboardShortcut: false,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        onSelect(id) {
          activeId = id;
          renderCanvas();
          emit();
        },
        onModeChange(nextMode) {
          mode = nextMode;
          if (!isGallery && ctx && typeof ctx.syncParam === "function") {
            ctx.syncParam("mode", mode);
          }
          renderCanvas();
          emit();
        },
        onPeekChange(isOpen) {
          peekOpen = isOpen;
          renderCanvas();
          emit();
        },
        onMobileOpenChange(isOpen) {
          mobileOpen = isOpen;
          renderCanvas();
          emit();
        }
      });

      renderCanvas();
      emit();
    }

    if (quickToggleBtn) {
      quickToggleBtn.addEventListener("click", () => {
        if (sidebar) sidebar.toggleMode();
      });
    }

    if (openDrawerBtn) {
      openDrawerBtn.addEventListener("click", () => {
        if (sidebar) sidebar.setMobileOpen(true, openDrawerBtn);
      });
    }

    mountSidebarInstance();

    return {
      getStateSummary: stateSummaryText,
      setParam(key, val) {
        if (key === "scenario" && !isGallery) {
          scenario = val === "code-review" ? "code-review" : "ai-chat";
          data = scenario === "code-review" ? buildCodeReviewData() : buildAiChatData();
          activeId = data.activeId;
          peekOpen = false;
          mobileOpen = false;
          mountSidebarInstance();
        } else if (key === "mode") {
          mode = val === "rail" ? "rail" : "expanded";
          if (sidebar) sidebar.setMode(mode);
        } else if (key === "morphDuration") {
          morphDurationMs = clamp(numOr(val, 240), 160, 360);
          if (sidebar) sidebar.setConfig({ morphDurationMs });
          emit();
        } else if (key === "hoverIntent") {
          hoverIntentMs = clamp(numOr(val, 130), 60, 240);
          if (sidebar) sidebar.setConfig({ hoverIntentMs });
          emit();
        }
      },
      reset() {
        scenario = isContext ? "code-review" : "ai-chat";
        mode = "expanded";
        morphDurationMs = 240;
        hoverIntentMs = 130;
        data = scenario === "code-review" ? buildCodeReviewData() : buildAiChatData();
        activeId = data.activeId;
        peekOpen = false;
        mobileOpen = false;
        mountSidebarInstance();
      },
      destroy() {
        if (sidebar) {
          sidebar.destroy();
          sidebar = null;
        }
      }
    };
  }

  reg.register({
    id: "morphing-sidebar",
    title: "Morphing Sidebar",
    category: "Navigation",
    version: "2.4.0",
    sourceFile: "assets/js/components/morphing-sidebar.js",
    tagline:
      "Pinned-icon 252px <-> 56px navigation sidebar with zero horizontal icon drift, hover-intent floating peek overlay (0px canvas reflow), numeric collapsed-rail badges, keyboard tooltips, and focus-managed mobile drawer.",
    triggers:
      "Collapse / Expand Toggle · Hover-Intent Peek · 12px Hover Bridge · Numeric Rail Badge · Focus Tooltip · Arrow Up/Down · Escape / Click Outside · Mobile Drawer",
    tokens:
      "--ml-color-stage-bg; --ml-color-surface; --ml-color-border; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-color-accent-contrast; --ml-comp-tooltip-bg; --ml-comp-tooltip-text; --ml-elevation-lg; --ml-r-8; --ml-r-12; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "scenario",
        label: "Host Scenario",
        type: "select",
        value: "ai-chat",
        options: [
          { value: "ai-chat", label: "AI 会话导航" },
          { value: "code-review", label: "代码审阅工作台" }
        ]
      },
      {
        key: "mode",
        label: "Sidebar Mode",
        type: "select",
        value: "expanded",
        options: [
          { value: "expanded", label: "Expanded (252px)" },
          { value: "rail", label: "Collapsed Rail (56px)" }
        ]
      },
      {
        key: "morphDuration",
        label: "Morph Duration",
        type: "range",
        min: 160,
        max: 360,
        step: 20,
        unit: "ms",
        value: 240
      },
      {
        key: "hoverIntent",
        label: "Hover Intent",
        type: "range",
        min: 60,
        max: 240,
        step: 10,
        unit: "ms",
        value: 130
      }
    ],
    designDependencies: {
      primitives: [
        "Pinned left-axis icon geometry (8px scroll pad + 10px item pad-left = 28px center in both 252px and 56px states)",
        "Fixed-width label tracks inside overflow:hidden inner viewport preventing text squish during mid-flight reversal",
        "Floating Peek overlay with 12px ::before hover bridge, inert closed state, and minimal single-row header",
        "Non-color-only numeric rail mini-badges (1..9+) paired with keyboard/hover floating tooltips",
        "Unified sidebar-panel toggle icon with directional chevron across expanded, rail, and peek surfaces"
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
        "--ml-color-accent-contrast",
        "--ml-color-disabled-text",
        "--ml-color-focus",
        "--ml-color-scrim",
        "--ml-comp-tooltip-bg",
        "--ml-comp-tooltip-text",
        "--ml-elevation-md",
        "--ml-elevation-lg",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Geometry & timing variables: --ms-expanded-w, --ms-rail-w, --ms-peek-w, --ms-mobile-w, --ms-morph-dur",
        "Surface interaction fills: --ms-bg, --ms-peek-bg, --ms-hover, --ms-active"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + CSS transitions + native inert & ARIA semantics)"
      ]
    },
    designNotes: {
      problem:
        "Standard collapsible sidebars re-center icons on collapse (causing horizontal icon jump), squish labels mid-transition, rely on color-only notification dots in rail mode, and trigger distracting main-canvas reflow when peeking temporarily.",
      states: [
        "Expanded (252px) — Full navigation groups, item titles, tabular pending/status badges, top-right collapse toggle, and optional footer action.",
        "Collapsed Icon Rail (56px) — Icons stay pinned at x = 28px center with 0px drift; pending items show explicit numeric mini-badges (1–9+); hover and keyboard focus display floating tooltips outside the clipped rail.",
        "Hover-Intent Floating Peek — Opens after hoverIntentMs (130ms) beside the rail with 0px canvas reflow, bridges the 8px gap via a 12px ::before hit zone, omits duplicate logos/instructions, and dismisses cleanly on leave grace, Escape, or outside click.",
        "Mobile Slide-Over Drawer — Switches to an off-canvas sheet + scrim below mobileBreakpoint (768px) or via setMobileOpen(true), trapping Tab inside the drawer and restoring focus to the triggering element on close."
      ],
      motionPrinciple:
        "240ms cubic-bezier(0.22, 1, 0.36, 1) width morph paired with faster 130ms label opacity fade so labels vanish cleanly before the rail edge reaches them; rapid mid-flight toggles reverse smoothly in-place without DOM teardown, and prefers-reduced-motion settles instantly.",
      useWhen: [
        "AI chat workspaces, code review workbenches, documentation portals, and multi-thread tools where users alternate between dense canvas reading and frequent thread switching."
      ],
      avoidWhen: [
        "Top-level marketing sites or apps with fewer than 4 flat views where a simple horizontal header bar suffices."
      ],
      decisions: [
        "Locked brand mark, nav icons, and footer icons on one exact x = railWidth / 2 vertical axis so collapsing never creates horizontal visual jitter.",
        "Replaced color-only pending dots in rail mode with high-contrast numeric mini-badges (1–9+) plus explicit aria-label and keyboard-accessible tooltips.",
        "Removed duplicate brand logos and instructional copy from the floating peek header, leaving only a concise section title and the same unified sidebar-panel pin/expand icon.",
        "Used inert + visibility:hidden + pointer-events:none on the closed peek panel to eliminate stray click interception and hidden Tab stops."
      ],
      accessibility: [
        "Full Tab reachability across rail items and expand trigger, ArrowUp/ArrowDown/Home/End roving focus skipping disabled items, role='tooltip' with aria-describedby in rail mode, Escape & click-outside peek dismissal, optional opt-in Cmd/Ctrl+B shortcut, and dialog focus trap + focus restoration on mobile drawer."
      ]
    },
    integrationGuide: {
      summary:
        "Mount a decoupled Morphing Sidebar via window.MotionLabMorphingSidebar.create(container, config). Works out-of-the-box with self-managed floating peek and mobile scrim, or attaches to host-provided peekEl / scrimEl targets.",
      configSchema: [
        "brand (optional mark & name object or null) / peekTitle (string) / ariaLabel (string)",
        "groups (array of nav groups containing id, label, and items with id, title, icon, iconSvg, pendingCount, badgeText, statusText, tooltip, disabled) / activeId (string)",
        "mode ('expanded' | 'rail') / railWidth (56) / expandedWidth (252) / peekWidth (244) / morphDurationMs (240)",
        "hoverIntentMs (130) / leaveGraceMs (170) / mobileBreakpoint (768) / keyboardShortcut (boolean, default false)",
        "footer (optional label, icon, badge, onClick object or null) / peekEl (Element?) / scrimEl (Element?)"
      ],
      events: [
        "onSelect(itemId, item) — fires when an enabled navigation item is clicked or activated via keyboard",
        "onModeChange(mode) — fires on expanded <-> rail toggle",
        "onPeekChange(isOpen) — fires when hover-intent floating peek opens or closes",
        "onMobileOpenChange(isOpen) — fires when mobile slide-over drawer opens or closes"
      ],
      lifecycle: [
        "Instance methods: setMode(mode) / getMode() / toggleMode() / setPeek(open) / isPeekOpen() / setMobileOpen(open, triggerEl?) / isMobileOpen() / setActive(id) / updateGroups(groups, activeId?) / setConfig(patch) / destroy()",
        "destroy() cancels timers, removes document/window listeners, cleans owned scrim DOM, and clears the container.",
        "Stacking note: avoid setting a z-index below --ml-z-dialog (80) on the host sidebar wrapper when using viewport mobile drawer scope so the drawer always stacks above its backdrop scrim."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.peekTitle = '对话列表';\ncfg.activeId = 'chat-pricing';\ncfg.keyboardShortcut = true;\ncfg.groups = navGroups;\ncfg.onSelect = (id, item) => openThread(id, item);\ncfg.onModeChange = (mode) => console.log('Sidebar mode:', mode);\nconst sidebar = window.MotionLabMorphingSidebar.create(document.getElementById('sidebar-slot'), cfg);"
    },
    getExportCode(p) {
      const scenario = p && p.scenario === "code-review" ? "code-review" : "ai-chat";
      const isReview = scenario === "code-review";
      const initMode = p && p.mode === "rail" ? "rail" : "expanded";
      const dur = clamp(numOr(p && p.morphDuration, 240), 160, 360);
      const intent = clamp(numOr(p && p.hoverIntent, 130), 60, 240);
      const brandMark = isReview ? "R" : "A";
      const brandName = isReview ? "Review Bench" : "Atlas Chat";
      const peekTitle = isReview ? "审阅文件" : "对话列表";
      const initHeading = isReview ? "retry-policy.ts" : "SaaS 定价模型重构";
      const initDesc = isReview
        ? "代码审阅工作台模式：收起为 56px 图标栏后以数字角标保留待审数量，悬停预览不引发布局抖动。"
        : "收起为 56px 图标栏后，图标中心锁定在 28px 轴线上，悬停触发悬浮预览不会导致右侧画布重排。";
      const itemsJson = isReview
        ? `[
  { id: "a", title: "retry-policy.ts", pending: 3, badge: "3 待审" },
  { id: "b", title: "rate-limiter.ts", pending: 1, badge: "1 待审" },
  { id: "c", title: "auth-session.ts", pending: 0, badge: "已通过" },
  { id: "d", title: "legacy-proxy.js", pending: 0, badge: "只读锁定", disabled: true }
]`
        : `[
  { id: "a", title: "SaaS 定价模型重构", pending: 2, badge: "2 生成中" },
  { id: "b", title: "组件库暗色模式规范", pending: 0, badge: "刚刚" },
  { id: "c", title: "慢查询索引分析", pending: 0, badge: "14:20" },
  { id: "d", title: "旧版模型（已归档）", pending: 0, badge: "已归档", disabled: true }
]`;

      const html = `<div class="ms-app" data-scenario="${scenario}">
  <aside class="ms-bar" id="msBar" data-mode="${initMode}" aria-label="主导航">
    <div class="ms-inner" id="msInner">
      <div class="ms-top">
        <span class="ms-mark" aria-hidden="true">${brandMark}</span>
        <span class="ms-name">${brandName}</span>
        <button type="button" class="ms-btn" data-toggle title="收起为图标栏" aria-label="收起为图标栏" aria-expanded="${initMode === "expanded"}">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11"/><path d="M10.4 6.2L8.6 8l1.8 1.8"/></svg>
        </button>
      </div>
      <nav class="ms-list" id="msNav"></nav>
      <div class="ms-foot">
        <button type="button" class="ms-rail-expand" data-toggle title="固定展开侧栏" aria-label="固定展开侧栏" aria-expanded="false">
          <span class="ms-ico"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11"/><path d="M8.6 6.2L10.4 8l-1.8 1.8"/></svg></span>
          <span class="ms-lbl">固定展开侧栏</span>
        </button>
      </div>
    </div>
    <div class="ms-peek" id="msPeek" aria-hidden="true">
      <div class="ms-peek-top">
        <span>${peekTitle}</span>
        <button type="button" class="ms-btn" data-toggle title="固定展开侧栏" aria-label="固定展开侧栏" aria-expanded="false">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="2"/><path d="M6 2.5v11"/><path d="M8.6 6.2L10.4 8l-1.8 1.8"/></svg>
        </button>
      </div>
      <nav class="ms-list" id="msPeekNav"></nav>
    </div>
  </aside>
  <main class="ms-main">
    <h3 id="msHeading" style="margin:0 0 8px;font-size:15px">${initHeading}</h3>
    <p style="margin:0;font-size:13.5px;color:#4b505b;line-height:1.6">${initDesc}</p>
  </main>
</div>`;

      const css = `.ms-app { position: relative; width: 100%; max-width: 680px; height: 340px; border: 1px solid rgba(20,22,26,.12); border-radius: 14px; background: #fff; display: flex; overflow: hidden; font-family: system-ui, sans-serif; color: #14161a; }
.ms-bar { position: relative; flex: 0 0 auto; width: 252px; height: 100%; background: #faf9f6; border-right: 1px solid rgba(20,22,26,.12); transition: width ${dur}ms cubic-bezier(.22,1,.36,1); z-index: 10; }
.ms-bar[data-mode="rail"] { width: 56px; }
.ms-inner { width: 100%; height: 100%; overflow: hidden; display: flex; flex-direction: column; }
.ms-top { height: 50px; padding: 0 10px 0 14px; display: flex; align-items: center; gap: 10px; }
.ms-mark { width: 28px; height: 28px; flex: 0 0 28px; border-radius: 7px; background: #14161a; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 13px; }
.ms-name { flex: 0 0 148px; font-size: 14px; font-weight: 600; white-space: nowrap; transition: opacity 130ms ease; }
.ms-btn { margin-left: auto; width: 28px; height: 28px; flex: 0 0 28px; border: 0; border-radius: 7px; background: transparent; color: #5f6572; display: grid; place-items: center; cursor: pointer; }
.ms-btn:hover { background: rgba(20,22,26,.06); color: #14161a; }
.ms-list { flex: 1; padding: 8px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
.ms-item, .ms-rail-expand { width: 100%; height: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: #4b505b; display: flex; align-items: center; gap: 9px; font: inherit; font-size: 13.5px; text-align: left; cursor: pointer; overflow: hidden; }
.ms-item:hover:not(:disabled), .ms-rail-expand:hover { background: rgba(20,22,26,.06); color: #14161a; }
.ms-item.is-active { background: rgba(20,22,26,.09); color: #14161a; font-weight: 600; }
.ms-item:disabled { opacity: .52; cursor: not-allowed; }
.ms-ico { width: 20px; height: 20px; flex: 0 0 20px; display: inline-flex; align-items: center; justify-content: center; position: relative; }
.ms-cnt { position: absolute; top: -5px; right: -7px; min-width: 15px; height: 15px; padding: 0 3.5px; border-radius: 99px; background: #2257f2; color: #fff; box-shadow: 0 0 0 1.5px #faf9f6; font-size: 9.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 130ms ease; }
.ms-bar[data-mode="rail"] .ms-cnt { opacity: 1; }
.ms-lbl { flex: 0 0 132px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transition: opacity 130ms ease; }
.ms-bdg { margin-left: auto; font-size: 11.5px; color: #2257f2; font-weight: 600; white-space: nowrap; transition: opacity 130ms ease; }
.ms-bar[data-mode="rail"] .ms-name, .ms-bar[data-mode="rail"] .ms-top .ms-btn, .ms-bar[data-mode="rail"] .ms-lbl, .ms-bar[data-mode="rail"] .ms-bdg { opacity: 0; pointer-events: none; }
.ms-foot { padding: 8px; border-top: 1px solid rgba(20,22,26,.1); }
.ms-rail-expand { display: none; }
.ms-bar[data-mode="rail"] .ms-rail-expand { display: flex; }
.ms-peek { position: absolute; left: 64px; top: 8px; bottom: 8px; width: 236px; border-radius: 12px; background: #fff; border: 1px solid rgba(20,22,26,.12); box-shadow: 0 18px 42px -12px rgba(20,22,26,.18); display: flex; flex-direction: column; opacity: 0; visibility: hidden; pointer-events: none; transform: translateX(-8px); transition: opacity 160ms ease, transform 180ms ease, visibility 0ms linear 170ms; }
.ms-peek.is-open { opacity: 1; visibility: visible; pointer-events: auto; transform: translateX(0); transition: opacity 160ms ease, transform 180ms ease, visibility 0ms linear 0ms; }
.ms-peek.is-open::before { content: ""; position: absolute; left: -12px; top: 0; bottom: 0; width: 12px; }
.ms-peek-top { height: 42px; padding: 0 10px 0 14px; border-bottom: 1px solid rgba(20,22,26,.1); display: flex; align-items: center; font-size: 12.5px; font-weight: 600; color: #4b505b; }
.ms-peek .ms-lbl { flex: 1 1 auto; min-width: 0; }
.ms-peek .ms-bdg { flex: 0 0 auto; }
.ms-peek.is-open .ms-lbl, .ms-peek.is-open .ms-bdg { opacity: 1; pointer-events: auto; }
.ms-main { flex: 1; padding: 20px; min-width: 0; }`;

      const js = `const SCENARIO = "${scenario}";
const items = ${itemsJson};
const bar = document.getElementById("msBar");
const inner = document.getElementById("msInner");
const peek = document.getElementById("msPeek");
const heading = document.getElementById("msHeading");
let mode = "${initMode}", activeId = "a", peekOpen = false, enterT, leaveT;

function setPeek(open) {
  peekOpen = mode === "rail" && open;
  peek.classList.toggle("is-open", peekOpen);
  peek.setAttribute("aria-hidden", String(!peekOpen));
}
function setMode(next) {
  clearTimeout(enterT); clearTimeout(leaveT);
  mode = next;
  if (mode === "expanded") setPeek(false);
  bar.setAttribute("data-mode", mode);
}
function renderList(el, isPeek) {
  el.innerHTML = items.map((it) =>
    '<button type="button" class="ms-item' + (it.id === activeId ? " is-active" : "") + '" data-id="' + it.id + '"' + (it.disabled ? ' disabled aria-disabled="true"' : "") + '>' +
    '<span class="ms-ico">●' + (!isPeek && it.pending ? '<span class="ms-cnt">' + it.pending + '</span>' : "") + '</span>' +
    '<span class="ms-lbl">' + it.title + '</span><span class="ms-bdg">' + it.badge + '</span></button>'
  ).join("");
  el.querySelectorAll("[data-id]").forEach((b) => b.addEventListener("click", () => {
    if (b.disabled) return;
    activeId = b.dataset.id;
    heading.textContent = items.find((x) => x.id === activeId).title;
    setPeek(false);
    renderAll();
  }));
}
function renderAll() { renderList(document.getElementById("msNav"), false); renderList(document.getElementById("msPeekNav"), true); }
bar.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => setMode(mode === "expanded" ? "rail" : "expanded")));
inner.addEventListener("pointerenter", () => { if (mode !== "rail") return; clearTimeout(leaveT); enterT = setTimeout(() => setPeek(true), ${intent}); });
inner.addEventListener("pointerleave", () => { clearTimeout(enterT); leaveT = setTimeout(() => setPeek(false), 170); });
peek.addEventListener("pointerenter", () => clearTimeout(leaveT));
peek.addEventListener("pointerleave", () => { leaveT = setTimeout(() => setPeek(false), 170); });
document.addEventListener("pointerdown", (e) => { if (peekOpen && !bar.contains(e.target)) setPeek(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && peekOpen) setPeek(false); });
renderAll();`;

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
