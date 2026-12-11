/*
 * Motion Lab — Bottom Action Sheet (Formal Production Component 26 of 27)
 * Mobile-first gesture action sheet with 1:1 inline translate3d tracking,
 * continuous single-swipe touch scroll-to-drag handoff, 80ms velocity projection,
 * asymptotic rubber-band overdrag, live DOMMatrix mid-flight reversal,
 * multi-detent & content-adaptive auto height, and strict Modal vs Non-Modal semantics.
 *
 * Host Factory: window.MotionLabBottomActionSheet = { create }
 * Registry ID:  bottom-action-sheet (v2.5.0)
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;

  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const SVG_CLOSE =
    '<svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3.2 3.2L10.8 10.8M10.8 3.2L3.2 10.8" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/></svg>';

  const SVG_CHECK =
    '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.2 6.3L4.9 9L9.8 3.4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const SVG_FILTER =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 4.2h11M4.5 8h7M6.5 11.8h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

  const SVG_LIST =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2.5 4h11M2.5 8h7.5M2.5 12h9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

  const SVG_SEARCH =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="7.2" cy="7.2" r="4.6" stroke="currentColor" stroke-width="1.5"/><path d="M10.8 10.8L13.8 13.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  const SVG_BAG =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';

  const SVG_BOOKMARK_ON =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.5 2.5A1.5 1.5 0 0 1 5 1h6a1.5 1.5 0 0 1 1.5 1.5v12.1a.4.4 0 0 1-.66.3L8 11.7l-3.84 3.2a.4.4 0 0 1-.66-.3V2.5z"/></svg>';

  const SVG_BOOKMARK_OFF =
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" aria-hidden="true"><path d="M4.2 2.2h7.6a.8.8 0 0 1 .8.8v11.1L8 10.7l-4.6 3.4V3a.8.8 0 0 1 .8-.8z" stroke-linejoin="round"/></svg>';

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function numOr(val, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getLiveTranslateY(el, fallbackY) {
    try {
      const style = global.getComputedStyle(el);
      const tr = style.transform;
      if (tr && tr !== "none") {
        const matrix = new DOMMatrix(tr);
        if (Number.isFinite(matrix.m42)) return matrix.m42;
      }
    } catch (_) {
      // Fallback to tracked coordinate
    }
    return fallbackY;
  }

  function detectReducedMotion(hostEl, customFn) {
    if (typeof customFn === "function") return Boolean(customFn());
    if (hostEl && hostEl.closest && hostEl.closest(".ml-reduced-motion")) return true;
    if (document.documentElement && document.documentElement.classList.contains("ml-reduced-motion")) return true;
    return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* ==========================================================================
   * 1. DECOUPLED PRODUCTION ENGINE: window.MotionLabBottomActionSheet.create()
   * ========================================================================== */
  function create(hostViewportEl, config) {
    if (!hostViewportEl || hostViewportEl.nodeType !== 1) {
      throw new Error("MotionLabBottomActionSheet.create requires a valid hostViewportEl");
    }

    const uid = ++instanceSeq;
    const raw = config || {};
    const isModal = raw.modal !== false;
    const cfg = {
      id: raw.id ? String(raw.id) : `bas-${uid}`,
      portalEl: raw.portalEl && raw.portalEl.nodeType === 1 ? raw.portalEl : null,
      backgroundEl:
        raw.backgroundEl && raw.backgroundEl.nodeType === 1
          ? raw.backgroundEl
          : raw.bgViewportEl && raw.bgViewportEl.nodeType === 1
            ? raw.bgViewportEl
            : null,
      modal: isModal,
      dismissible: raw.dismissible !== false,
      scaleBackground: isModal ? raw.scaleBackground !== false : false,
      detents: Array.isArray(raw.detents) && raw.detents.length ? raw.detents.slice() : [0.54, 0.88],
      detentLabels: Array.isArray(raw.detentLabels) ? raw.detentLabels.slice() : null,
      maxAutoRatio: clamp(numOr(raw.maxAutoRatio, 0.88), 0.35, 0.95),
      snapDurationMs: clamp(numOr(raw.snapDurationMs, 300), 120, 600),
      title: raw.title != null ? String(raw.title) : "",
      showReset: Boolean(raw.showReset),
      resetLabel: raw.resetLabel ? String(raw.resetLabel) : "重置",
      showClose: raw.showClose !== false,
      closeLabel: raw.closeLabel ? String(raw.closeLabel) : "",
      triggerEl: raw.triggerEl && raw.triggerEl.nodeType === 1 ? raw.triggerEl : null,
      containFocus: Boolean(raw.containFocus),
      getKeyboardHeight: typeof raw.getKeyboardHeight === "function" ? raw.getKeyboardHeight : () => 0,
      isReducedMotion: typeof raw.isReducedMotion === "function" ? raw.isReducedMotion : null,
      renderBody: typeof raw.renderBody === "function" ? raw.renderBody : null,
      renderFooter: typeof raw.renderFooter === "function" ? raw.renderFooter : null,
      hasFooter: typeof raw.renderFooter === "function" || Boolean(raw.hasFooter),
      onReset: typeof raw.onReset === "function" ? raw.onReset : null,
      onOpen: typeof raw.onOpen === "function" ? raw.onOpen : null,
      onClose: typeof raw.onClose === "function" ? raw.onClose : null,
      onDetentChange: typeof raw.onDetentChange === "function" ? raw.onDetentChange : null,
      onProgress: typeof raw.onProgress === "function" ? raw.onProgress : null
    };

    const bgEl = cfg.backgroundEl;
    const ownsPortal = !cfg.portalEl;
    const portalEl = cfg.portalEl || document.createElement("div");
    if (ownsPortal) {
      portalEl.className = "ml-bas-portal";
      hostViewportEl.appendChild(portalEl);
    }
    hostViewportEl.classList.add("ml-bas-viewport");

    const titleId = `ml-bas-title-${uid}`;

    // Scrim
    const scrimEl = document.createElement("div");
    scrimEl.className = "ml-bas-scrim";
    scrimEl.hidden = true;

    // Sheet Shell
    const sheetEl = document.createElement("div");
    sheetEl.className = "ml-bas-sheet";
    sheetEl.dataset.sheetId = cfg.id;
    sheetEl.dataset.modal = String(cfg.modal);
    sheetEl.tabIndex = -1;
    sheetEl.hidden = true;
    if (cfg.modal) {
      sheetEl.setAttribute("role", "dialog");
      sheetEl.setAttribute("aria-modal", "true");
    } else {
      sheetEl.setAttribute("role", "region");
    }
    sheetEl.setAttribute("aria-labelledby", titleId);

    // Header: crisp 36x4 grabber pill + clean title + spacious 36x36 Reset & Close targets
    const headerEl = document.createElement("div");
    headerEl.className = "ml-bas-header";

    const grabberZone = document.createElement("div");
    grabberZone.className = "ml-bas-grabber-zone";
    grabberZone.tabIndex = 0;
    grabberZone.setAttribute("role", "slider");
    grabberZone.setAttribute("aria-label", "调整面板高度档位");
    grabberZone.setAttribute("aria-orientation", "vertical");
    grabberZone.setAttribute("aria-valuemin", "0");
    grabberZone.setAttribute("aria-valuemax", "0");
    grabberZone.setAttribute("aria-valuenow", "0");
    const grabber = document.createElement("div");
    grabber.className = "ml-bas-grabber";
    grabberZone.appendChild(grabber);

    const headRow = document.createElement("div");
    headRow.className = "ml-bas-head-row";

    const titleEl = document.createElement("h2");
    titleEl.className = "ml-bas-title";
    titleEl.id = titleId;
    titleEl.textContent = cfg.title;

    const headActions = document.createElement("div");
    headActions.className = "ml-bas-head-actions";

    let resetBtn = null;
    if (cfg.showReset) {
      resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "ml-bas-reset-btn";
      resetBtn.textContent = cfg.resetLabel;
      resetBtn.disabled = true;
      resetBtn.addEventListener("click", () => {
        if (cfg.onReset) cfg.onReset(api);
      });
      headActions.appendChild(resetBtn);
    }

    let closeBtn = null;
    if (cfg.showClose) {
      closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "ml-bas-close-btn";
      closeBtn.setAttribute("aria-label", cfg.closeLabel || `关闭${cfg.title || "面板"}`);
      closeBtn.innerHTML = SVG_CLOSE;
      closeBtn.addEventListener("click", () => close({ restoreFocus: true }));
      headActions.appendChild(closeBtn);
    }

    headRow.append(titleEl, headActions);
    headerEl.append(grabberZone, headRow);

    // Scrollable Body
    const bodyEl = document.createElement("div");
    bodyEl.className = "ml-bas-body";
    const bodyInnerEl = document.createElement("div");
    bodyInnerEl.className = "ml-bas-body-inner";
    bodyEl.appendChild(bodyInnerEl);

    // Optional Sticky Safe-Area Footer
    let footerEl = null;
    if (cfg.hasFooter) {
      footerEl = document.createElement("div");
      footerEl.className = "ml-bas-footer";
    }

    sheetEl.append(headerEl, bodyEl);
    if (footerEl) sheetEl.appendChild(footerEl);
    portalEl.append(scrimEl, sheetEl);

    // Engine State
    const state = {
      open: false,
      closing: false,
      destroyed: false,
      detentIndex: 0,
      detentYs: [],
      detentHeights: [],
      availH: 600,
      closedY: 628,
      minY: 72,
      currentY: 628,
      progress: 0,
      effectiveBgScale: 1,
      scaleBackground: cfg.scaleBackground,
      snapDurationMs: cfg.snapDurationMs,
      realKeyboardH: 0,
      dragging: false,
      suppressClickUntil: 0,
      triggerEl: cfg.triggerEl,
      rafId: 0,
      focusRafId: 0,
      lastScrollAt: 0,
      headerH: 66,
      footerH: 0
    };

    function readVisualViewportKbd() {
      if (!global.visualViewport) return 0;
      const delta = Math.max(0, Math.round(global.innerHeight - global.visualViewport.height));
      return delta > 90 ? delta : 0;
    }

    function getEffectiveKeyboardH() {
      const ext = Math.max(0, Number(cfg.getKeyboardHeight()) || 0);
      return Math.max(state.realKeyboardH, ext);
    }

    function isReduced() {
      return detectReducedMotion(hostViewportEl, cfg.isReducedMotion);
    }

    function cancelAnim() {
      if (state.rafId) {
        global.cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
      sheetEl.style.transition = "none";
    }

    function measureGeometry() {
      const hostH = hostViewportEl.clientHeight || 600;
      const kbdH = getEffectiveKeyboardH();
      const availH = Math.max(220, hostH - kbdH);
      state.availH = availH;
      state.closedY = hostH + 28;

      const headerH = headerEl.offsetHeight || 66;
      const footerVisible = Boolean(footerEl && !footerEl.hidden && footerEl.childNodes.length > 0);
      const footerH = footerVisible ? footerEl.offsetHeight || 64 : 0;
      state.headerH = headerH;
      state.footerH = footerH;

      const heights = [];
      const ys = [];
      const rawDetents = cfg.detents.length ? cfg.detents : [0.54, 0.88];

      for (let i = 0; i < rawDetents.length; i += 1) {
        const d = rawDetents[i];
        let h;
        if (d === "auto") {
          const naturalBody = bodyInnerEl.offsetHeight || 180;
          const maxAllowed = Math.round(availH * cfg.maxAutoRatio);
          h = clamp(Math.ceil(headerH + naturalBody + footerH), Math.min(180, maxAllowed), maxAllowed);
        } else {
          const ratio = clamp(Number(d) || 0.54, 0.2, 0.94);
          const effectiveRatio = kbdH > 0 ? Math.min(0.92, Math.max(ratio, 0.72)) : ratio;
          h = Math.round(availH * effectiveRatio);
        }
        heights.push(h);
      }

      heights.sort((a, b) => a - b);
      for (let i = 0; i < heights.length; i += 1) {
        ys.push(Math.max(16, availH - heights[i]));
      }

      state.detentHeights = heights;
      state.detentYs = ys;
      state.minY = ys[ys.length - 1];
      syncGrabberAria();
    }

    function syncGrabberAria() {
      const maxIdx = Math.max(0, state.detentYs.length - 1);
      const curIdx = clamp(state.detentIndex, 0, maxIdx);
      const pct = state.detentHeights[curIdx]
        ? Math.round((state.detentHeights[curIdx] / Math.max(1, state.availH)) * 100)
        : 0;
      const label =
        Array.isArray(cfg.detentLabels) && cfg.detentLabels[curIdx]
          ? cfg.detentLabels[curIdx]
          : `${pct}%`;
      grabberZone.setAttribute("aria-valuemax", String(maxIdx));
      grabberZone.setAttribute("aria-valuenow", String(curIdx));
      grabberZone.setAttribute("aria-valuetext", label);
    }

    function syncBodyHeightForDetent(visibleH) {
      const targetBodyH = Math.max(72, Math.round(visibleH - state.headerH - state.footerH));
      bodyEl.style.height = `${targetBodyH}px`;
    }

    function computeProgress(y) {
      if (!state.detentYs.length) return 0;
      const lowestY = state.detentYs[0];
      const highestY = state.detentYs[state.detentYs.length - 1];
      if (y >= state.availH) return 0;
      if (state.detentYs.length === 1 || Math.abs(lowestY - highestY) < 2) {
        return clamp((state.availH - y) / Math.max(1, state.availH - lowestY), 0, 1);
      }
      if (y >= lowestY) {
        return 0.85 * clamp((state.availH - y) / Math.max(1, state.availH - lowestY), 0, 1);
      }
      return 0.85 + 0.15 * clamp((lowestY - y) / Math.max(1, lowestY - highestY), 0, 1);
    }

    function resetBackgroundVisuals() {
      state.effectiveBgScale = 1;
      hostViewportEl.classList.remove("is-bg-recessed");
      if (bgEl) {
        bgEl.style.transform = "";
        bgEl.style.borderRadius = "";
      }
    }

    function applyVisualPosition(y) {
      state.currentY = y;
      sheetEl.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;

      if (footerEl && !footerEl.hidden) {
        const visibleH = state.availH - y;
        const minLocalFooterY = state.headerH + 24;
        const footerLocalY = Math.max(minLocalFooterY, visibleH - state.footerH);
        footerEl.style.transform = `translate3d(0, ${footerLocalY.toFixed(2)}px, 0)`;
      }

      const p = computeProgress(y);
      state.progress = p;

      if (cfg.modal) {
        const scrimOpacity = 0.38 * p;
        scrimEl.style.opacity = scrimOpacity.toFixed(4);

        if (bgEl) {
          if (state.scaleBackground && p > 0.001) {
            const scale = 1 - 0.055 * p;
            const radius = 16 * p;
            const ty = 8 * p;
            state.effectiveBgScale = scale;
            hostViewportEl.classList.add("is-bg-recessed");
            bgEl.style.transformOrigin = "center top";
            bgEl.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
            bgEl.style.borderRadius = `${radius.toFixed(2)}px`;
          } else {
            resetBackgroundVisuals();
          }
        }
      } else {
        // Non-Modal invariant: NEVER dim scrim, NEVER scale background
        scrimEl.style.opacity = "0";
        resetBackgroundVisuals();
      }

      if (cfg.onProgress) {
        cfg.onProgress(getState());
      }
    }

    function animateTo(targetY, initialVelocityPxPerMs, onComplete) {
      cancelAnim();

      if (isReduced()) {
        applyVisualPosition(targetY);
        if (typeof onComplete === "function") onComplete();
        return;
      }

      let y = state.currentY;
      let v = clamp((Number(initialVelocityPxPerMs) || 0) * 1000, -3400, 3400);
      const isClosing = targetY >= state.availH;
      const speedScale = 300 / clamp(state.snapDurationMs, 120, 600);
      const omega = (isClosing ? 20.74 : 19.62) * speedScale;
      const stiffness = omega * omega;
      const damping = 2 * 0.985 * omega; // critically damped (~0.985)
      let lastT = performance.now();

      function step(now) {
        if (state.destroyed) return;
        const frameDt = Math.min(0.032, Math.max(0.001, (now - lastT) / 1000));
        lastT = now;

        const substeps = Math.max(1, Math.ceil(frameDt / 0.008));
        const dt = frameDt / substeps;
        for (let i = 0; i < substeps; i += 1) {
          const force = -stiffness * (y - targetY);
          const damp = -damping * v;
          v += (force + damp) * dt;
          y += v * dt;
        }

        if (isClosing && y >= state.availH + 8) {
          applyVisualPosition(targetY);
          state.rafId = 0;
          if (typeof onComplete === "function") onComplete();
          return;
        }

        if (Math.abs(y - targetY) < 0.45 && Math.abs(v) < 6) {
          applyVisualPosition(targetY);
          state.rafId = 0;
          if (typeof onComplete === "function") onComplete();
          return;
        }

        applyVisualPosition(y);
        state.rafId = global.requestAnimationFrame(step);
      }

      state.rafId = global.requestAnimationFrame(step);
    }

    function setModalInert(active) {
      if (!cfg.modal || !bgEl) return;
      if ("inert" in bgEl) {
        bgEl.inert = active;
      }
      if (active) {
        bgEl.setAttribute("aria-hidden", "true");
      } else {
        bgEl.removeAttribute("aria-hidden");
      }
    }

    function open(detentIndexOrOpts, maybeOpts) {
      if (state.destroyed) return;
      let requestedDetent = 0;
      let opts = maybeOpts || {};
      if (typeof detentIndexOrOpts === "object" && detentIndexOrOpts !== null) {
        opts = detentIndexOrOpts;
        requestedDetent = typeof opts.detentIndex === "number" ? opts.detentIndex : 0;
      } else if (typeof detentIndexOrOpts === "number") {
        requestedDetent = detentIndexOrOpts;
      }

      const shouldFocus = opts.focus !== false;
      const instant = Boolean(opts.instant);

      if (!state.open) {
        state.triggerEl = opts.triggerEl || cfg.triggerEl || document.activeElement || null;
      }

      state.open = true;
      state.closing = false;
      sheetEl.hidden = false;
      scrimEl.hidden = !cfg.modal;
      scrimEl.classList.toggle("is-interactive", Boolean(cfg.modal && cfg.dismissible));

      measureGeometry();
      const idx = clamp(requestedDetent, 0, state.detentYs.length - 1);
      state.detentIndex = idx;
      syncGrabberAria();

      const maxVisibleH = state.detentHeights[state.detentHeights.length - 1];
      syncBodyHeightForDetent(maxVisibleH);

      if (state.currentY > state.availH || !sheetEl.style.transform || sheetEl.style.transform.includes("%")) {
        applyVisualPosition(state.closedY);
      }

      setModalInert(true);

      const targetY = state.detentYs[idx];
      const finalizeOpen = () => {
        if (state.destroyed || !state.open) return;
        syncBodyHeightForDetent(state.detentHeights[state.detentIndex]);
        if (cfg.onDetentChange) cfg.onDetentChange(getState());
      };

      if (instant || isReduced()) {
        cancelAnim();
        applyVisualPosition(targetY);
        finalizeOpen();
      } else {
        animateTo(targetY, 0, finalizeOpen);
      }

      if (shouldFocus) {
        if (state.focusRafId) global.cancelAnimationFrame(state.focusRafId);
        state.focusRafId = global.requestAnimationFrame(() => {
          state.focusRafId = 0;
          if (!state.open || state.destroyed) return;
          const autoEl = sheetEl.querySelector("[data-autofocus]");
          if (autoEl && typeof autoEl.focus === "function") {
            autoEl.focus({ preventScroll: true });
          } else {
            sheetEl.focus({ preventScroll: true });
          }
        });
      }

      if (cfg.onOpen) cfg.onOpen(getState());
    }

    function close(options) {
      if (state.destroyed) return;
      const opts = options || {};
      const restoreFocus = opts.restoreFocus !== false;
      const initialVel = opts.velocity || 0;
      const instant = Boolean(opts.instant);

      if (!state.open && sheetEl.hidden) return;
      state.open = false;
      state.closing = true;
      scrimEl.classList.remove("is-interactive");
      setModalInert(false);

      const finishClose = () => {
        if (state.destroyed) return;
        state.closing = false;
        sheetEl.hidden = true;
        scrimEl.hidden = true;
        resetBackgroundVisuals();
        if (
          restoreFocus &&
          state.triggerEl &&
          state.triggerEl.isConnected &&
          typeof state.triggerEl.focus === "function"
        ) {
          state.triggerEl.focus({ preventScroll: true });
        }
        if (cfg.onClose) cfg.onClose(getState());
      };

      if (instant || isReduced()) {
        cancelAnim();
        applyVisualPosition(state.closedY);
        finishClose();
      } else {
        animateTo(state.closedY, Math.max(0, initialVel), finishClose);
      }
    }

    function snapToDetent(index, initialVel) {
      if (!state.open || state.destroyed) return;
      measureGeometry();
      const idx = clamp(index, 0, state.detentYs.length - 1);
      state.detentIndex = idx;
      syncGrabberAria();
      const targetY = state.detentYs[idx];
      animateTo(targetY, initialVel || 0, () => {
        if (state.destroyed || !state.open) return;
        syncBodyHeightForDetent(state.detentHeights[state.detentIndex]);
        if (cfg.onDetentChange) cfg.onDetentChange(getState());
      });
    }

    function recalculate(animate) {
      if (!state.open || state.destroyed) return;
      const shouldAnimate = animate !== false;
      measureGeometry();
      const idx = clamp(state.detentIndex, 0, state.detentYs.length - 1);
      state.detentIndex = idx;
      const maxVisibleH = state.detentHeights[state.detentHeights.length - 1];
      syncBodyHeightForDetent(maxVisibleH);
      const targetY = state.detentYs[idx];
      if (!shouldAnimate || isReduced()) {
        cancelAnim();
        applyVisualPosition(targetY);
        syncBodyHeightForDetent(state.detentHeights[idx]);
      } else {
        animateTo(targetY, 0, () => {
          if (state.destroyed || !state.open) return;
          syncBodyHeightForDetent(state.detentHeights[state.detentIndex]);
        });
      }
    }

    function setScaleBackground(enabled) {
      state.scaleBackground = cfg.modal ? Boolean(enabled) : false;
      if (state.open) {
        applyVisualPosition(state.currentY);
      }
    }

    function setSnapDuration(ms) {
      state.snapDurationMs = clamp(numOr(ms, 300), 120, 600);
    }

    function setResetDisabled(disabled) {
      if (resetBtn) {
        resetBtn.disabled = Boolean(disabled);
      }
    }

    function setTitle(str) {
      cfg.title = str != null ? String(str) : "";
      titleEl.textContent = cfg.title;
      if (closeBtn && !cfg.closeLabel) {
        closeBtn.setAttribute("aria-label", `关闭${cfg.title || "面板"}`);
      }
    }

    function updateFooter() {
      if (!cfg.renderFooter) return;
      if (!footerEl) {
        footerEl = document.createElement("div");
        footerEl.className = "ml-bas-footer";
        sheetEl.appendChild(footerEl);
      }
      cfg.renderFooter(footerEl, api);
      footerEl.hidden = footerEl.childNodes.length === 0;
      if (state.open) {
        const hasAuto = cfg.detents.includes("auto");
        recalculate(hasAuto);
      }
    }

    function updateBody() {
      if (!cfg.renderBody) return;
      cfg.renderBody(bodyInnerEl, api);
      if (state.open) {
        const hasAuto = cfg.detents.includes("auto");
        recalculate(hasAuto);
      }
    }

    // =========================================================================
    // POINTER GESTURE TRACKING + CONTINUOUS TOUCH SCROLL-TO-DRAG HANDOFF
    // =========================================================================
    const gesture = {
      active: false,
      pointerId: null,
      source: null, // 'header' | 'body'
      mode: "idle", // 'pending' | 'drag' | 'native'
      startX: 0,
      startY: 0,
      dragOriginY: 0,
      dragStartSheetY: 0,
      startScrollTop: 0,
      samples: []
    };

    function pushSample(y, now) {
      gesture.samples.push({ y, t: now });
      const cutoff = now - 80;
      while (gesture.samples.length > 2 && gesture.samples[0].t < cutoff) {
        gesture.samples.shift();
      }
    }

    function computeReleaseVelocity(now) {
      const list = gesture.samples;
      if (list.length < 2) return 0;
      const last = list[list.length - 1];
      if (now - last.t > 55) return 0; // Finger paused before lift
      const first = list[0];
      const dt = Math.max(8, last.t - first.t);
      return (last.y - first.y) / dt; // px / ms
    }

    function applyDampedDragY(rawY) {
      let y = rawY;
      const minY = state.minY;
      const lowestY = state.detentYs[0];

      // Asymptotic upward rubber-band overdrag
      if (y < minY) {
        const over = minY - y;
        y = minY - over / (1 + over / 130);
      } else if (!cfg.dismissible && y > lowestY) {
        // Gentle downward rubber-band when non-dismissible
        const under = y - lowestY;
        y = lowestY + under / (1 + under / 95);
      }
      return y;
    }

    function interruptMidFlight() {
      if (!state.rafId && !state.closing) return;
      const liveY = getLiveTranslateY(sheetEl, state.currentY);
      cancelAnim();
      state.open = true;
      state.closing = false;
      sheetEl.hidden = false;
      scrimEl.hidden = !cfg.modal;
      scrimEl.classList.toggle("is-interactive", Boolean(cfg.modal && cfg.dismissible));
      setModalInert(true);
      applyVisualPosition(liveY);
    }

    function settleAfterDrag(vy) {
      const now = performance.now();
      state.suppressClickUntil = now + 100;

      const currentY = state.currentY;
      const projectedY = currentY + vy * 150;
      const lowestY = state.detentYs[0];
      const remainingSpan = Math.max(1, state.availH - lowestY);

      if (cfg.dismissible) {
        const draggedPastDismissRatio = currentY > lowestY + remainingSpan * 0.34;
        const projectedDismiss = projectedY > lowestY + remainingSpan * 0.42 && vy > 0.25;
        const fastFlickFromLowest = vy > 0.65 && currentY >= lowestY - 24;
        const superFastFlickDown = vy > 1.35;

        if (draggedPastDismissRatio || projectedDismiss || fastFlickFromLowest || superFastFlickDown) {
          close({ restoreFocus: true, velocity: Math.max(0.45, vy) });
          return;
        }
      }

      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < state.detentYs.length; i += 1) {
        const d = Math.abs(state.detentYs[i] - projectedY);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      snapToDetent(bestIdx, vy);
    }

    function commitPointerDrag(e) {
      gesture.mode = "drag";
      gesture.dragOriginY = e.clientY;
      gesture.dragStartSheetY = state.currentY;
      gesture.samples = [{ y: state.currentY, t: performance.now() }];
      state.dragging = true;
      sheetEl.classList.add("is-dragging");

      const maxVisibleH = state.detentHeights[state.detentHeights.length - 1];
      syncBodyHeightForDetent(maxVisibleH);

      if (e && e.pointerId != null) {
        try {
          sheetEl.setPointerCapture(e.pointerId);
        } catch (_) {
          // Ignore on synthetic events
        }
      }
    }

    function onWindowPointerMove(e) {
      if (!gesture.active || e.pointerId !== gesture.pointerId) return;

      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      const now = performance.now();

      if (gesture.mode === "pending") {
        if (Math.hypot(dx, dy) < 5) return;

        if (gesture.source === "header") {
          commitPointerDrag(e);
        } else {
          if (Math.abs(dx) > Math.abs(dy) * 1.25) {
            gesture.mode = "native";
            return;
          }
          const atMaxDetent = state.currentY <= state.minY + 2;
          const canScrollContent = bodyEl.scrollHeight > bodyEl.clientHeight + 2;

          if (dy < 0) {
            if (!atMaxDetent || !canScrollContent) {
              commitPointerDrag(e);
            } else {
              gesture.mode = "native";
              return;
            }
          } else {
            const inMomentumGrace = now - state.lastScrollAt < 120 && gesture.startScrollTop > 0;
            if (bodyEl.scrollTop > 2 || inMomentumGrace) {
              gesture.mode = "native";
              return;
            }
            commitPointerDrag(e);
          }
        }
      } else if (gesture.mode === "native") {
        if (dy > 8 && bodyEl.scrollTop <= 0 && now - state.lastScrollAt >= 120) {
          commitPointerDrag(e);
        } else {
          return;
        }
      }

      if (gesture.mode === "drag") {
        const rawY = gesture.dragStartSheetY + (e.clientY - gesture.dragOriginY);
        const dampedY = applyDampedDragY(rawY);
        pushSample(dampedY, now);
        applyVisualPosition(dampedY);
      }
    }

    function bindWindowPointerListeners() {
      global.addEventListener("pointermove", onWindowPointerMove);
      global.addEventListener("pointerup", onWindowPointerUp);
      global.addEventListener("pointercancel", onWindowPointerCancel);
    }

    function unbindWindowPointerListeners() {
      global.removeEventListener("pointermove", onWindowPointerMove);
      global.removeEventListener("pointerup", onWindowPointerUp);
      global.removeEventListener("pointercancel", onWindowPointerCancel);
    }

    function finishPointerGesture(e, cancelled) {
      if (!gesture.active || (e && e.pointerId !== gesture.pointerId)) return;
      const wasDragging = gesture.mode === "drag";
      const now = performance.now();
      const vy = cancelled ? 0 : computeReleaseVelocity(now);

      gesture.active = false;
      gesture.pointerId = null;
      gesture.mode = "idle";
      state.dragging = false;
      sheetEl.classList.remove("is-dragging");
      unbindWindowPointerListeners();

      if (e) {
        try {
          if (sheetEl.hasPointerCapture(e.pointerId)) {
            sheetEl.releasePointerCapture(e.pointerId);
          }
        } catch (_) {
          // Ignore
        }
      }

      if (!wasDragging) return;
      settleAfterDrag(vy);
    }

    function onWindowPointerUp(e) {
      finishPointerGesture(e, false);
    }

    function onWindowPointerCancel(e) {
      finishPointerGesture(e, true);
    }

    function onSheetPointerDown(e) {
      if (!state.open && !state.closing) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;

      const inHeader = Boolean(e.target.closest(".ml-bas-header"));
      const inBody = Boolean(e.target.closest(".ml-bas-body"));
      if (!inHeader && !inBody) return;

      // Dedicated continuous touch scroll-to-drag handoff owns touch inside .ml-bas-body
      if (e.pointerType === "touch" && inBody) return;

      // Preserve button clicks inside header & direct text editing inside inputs
      if (inHeader && e.target.closest("button, a, input")) return;
      if (inBody && e.target.closest("input, textarea, select")) return;

      interruptMidFlight();

      gesture.active = true;
      gesture.pointerId = e.pointerId;
      gesture.source = inHeader ? "header" : "body";
      gesture.mode = "pending";
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.startScrollTop = bodyEl.scrollTop;
      gesture.dragStartSheetY = state.currentY;
      gesture.samples = [];

      // Immediate capture on header prevents fast upward flicks leaving sheetEl from dropping
      if (inHeader) {
        try {
          sheetEl.setPointerCapture(e.pointerId);
        } catch (_) {
          // Ignore
        }
      }
      bindWindowPointerListeners();
    }

    sheetEl.addEventListener("pointerdown", onSheetPointerDown);

    // Track native scroll timestamps for momentum grace lock
    function onBodyScroll() {
      state.lastScrollAt = performance.now();
    }
    bodyEl.addEventListener("scroll", onBodyScroll, { passive: true });

    // Dedicated continuous single-swipe touch scroll-to-drag handoff inside .ml-bas-body
    const touchGesture = {
      active: false,
      id: null,
      mode: "idle", // pending | scroll | drag | horizontal
      startX: 0,
      startY: 0,
      lastY: 0,
      dragOriginY: 0,
      dragStartSheetY: 0
    };

    function findTouch(touchList, id) {
      for (let i = 0; i < touchList.length; i += 1) {
        if (touchList[i].identifier === id) return touchList[i];
      }
      return null;
    }

    function beginTouchDrag(originY, now) {
      touchGesture.mode = "drag";
      touchGesture.dragOriginY = originY;
      touchGesture.dragStartSheetY = state.currentY;
      state.dragging = true;
      sheetEl.classList.add("is-dragging");
      syncBodyHeightForDetent(state.detentHeights[state.detentHeights.length - 1]);
      pushSample(state.currentY, now);
    }

    function onBodyTouchStart(e) {
      if (!state.open && !state.closing) return;
      if (!e.changedTouches || !e.changedTouches.length) return;
      if (e.target.closest("input, textarea, select")) return;

      interruptMidFlight();

      const t = e.changedTouches[0];
      touchGesture.active = true;
      touchGesture.id = t.identifier;
      touchGesture.mode = "pending";
      touchGesture.startX = t.clientX;
      touchGesture.startY = t.clientY;
      touchGesture.lastY = t.clientY;
      touchGesture.dragOriginY = t.clientY;
      touchGesture.dragStartSheetY = state.currentY;
      gesture.samples = [];
    }

    function onBodyTouchMove(e) {
      if (!touchGesture.active) return;
      const t = findTouch(e.touches, touchGesture.id);
      if (!t) return;

      const dx = t.clientX - touchGesture.startX;
      const dy = t.clientY - touchGesture.startY;
      const stepDy = t.clientY - touchGesture.lastY;
      touchGesture.lastY = t.clientY;
      const now = performance.now();

      if (touchGesture.mode === "pending") {
        if (Math.hypot(dx, dy) < 5) return;
        if (Math.abs(dx) > Math.abs(dy) * 1.25) {
          touchGesture.mode = "horizontal";
          return;
        }
        const atMaxDetent = state.currentY <= state.minY + 2;
        const canScroll = bodyEl.scrollHeight > bodyEl.clientHeight + 2;
        if (dy < 0 && (!atMaxDetent || !canScroll)) {
          beginTouchDrag(t.clientY, now);
        } else if (dy > 0 && bodyEl.scrollTop <= 0) {
          beginTouchDrag(t.clientY, now);
        } else {
          touchGesture.mode = "scroll";
        }
      }

      if (touchGesture.mode === "horizontal") return;
      if (e.cancelable) e.preventDefault();

      if (touchGesture.mode === "scroll") {
        const maxScroll = Math.max(0, bodyEl.scrollHeight - bodyEl.clientHeight);
        if (stepDy > 0) {
          // Consume scrollTop smoothly to 0, then hand remaining downward drag directly to sheet translate3d
          if (bodyEl.scrollTop > 0) {
            const consumed = Math.min(bodyEl.scrollTop, stepDy);
            bodyEl.scrollTop = Math.max(0, bodyEl.scrollTop - consumed);
            state.lastScrollAt = now;
            const leftover = stepDy - consumed;
            if (leftover > 0 && bodyEl.scrollTop <= 0) {
              beginTouchDrag(t.clientY - leftover, now);
            }
          } else {
            beginTouchDrag(t.clientY - stepDy, now);
          }
        } else if (stepDy < 0) {
          bodyEl.scrollTop = Math.min(maxScroll, bodyEl.scrollTop - stepDy);
          state.lastScrollAt = now;
        }
      }

      if (touchGesture.mode === "drag") {
        const rawY = touchGesture.dragStartSheetY + (t.clientY - touchGesture.dragOriginY);
        const dampedY = applyDampedDragY(rawY);
        pushSample(dampedY, now);
        applyVisualPosition(dampedY);
      }
    }

    function finishTouchGesture(cancelled) {
      if (!touchGesture.active) return;
      const wasDrag = touchGesture.mode === "drag";
      const now = performance.now();
      const vy = cancelled ? 0 : computeReleaseVelocity(now);
      touchGesture.active = false;
      touchGesture.id = null;
      touchGesture.mode = "idle";
      state.dragging = false;
      sheetEl.classList.remove("is-dragging");
      if (!wasDrag) return;
      settleAfterDrag(vy);
    }

    function onBodyTouchEnd() {
      finishTouchGesture(false);
    }

    function onBodyTouchCancel() {
      finishTouchGesture(true);
    }

    bodyEl.addEventListener("touchstart", onBodyTouchStart, { passive: true });
    bodyEl.addEventListener("touchmove", onBodyTouchMove, { passive: false });
    bodyEl.addEventListener("touchend", onBodyTouchEnd, { passive: true });
    bodyEl.addEventListener("touchcancel", onBodyTouchCancel, { passive: true });

    // Suppress stray click immediately following a drag release
    function onSheetClickCapture(e) {
      if (performance.now() < state.suppressClickUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    sheetEl.addEventListener("click", onSheetClickCapture, true);

    // Prevent native pull-to-refresh while dragging header on touch devices
    function onSheetTouchMove(e) {
      if (gesture.mode === "drag" && e.cancelable) {
        e.preventDefault();
      }
    }
    sheetEl.addEventListener("touchmove", onSheetTouchMove, { passive: false });

    // Scrim click dismisses modal sheet
    function onScrimClick() {
      if (cfg.modal && cfg.dismissible && state.open) {
        close({ restoreFocus: true });
      }
    }
    scrimEl.addEventListener("click", onScrimClick);

    // Grabber keyboard detent control (ArrowUp / ArrowDown / Home / End)
    function onGrabberKeyDown(e) {
      if (!state.open || state.destroyed) return;
      if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      e.stopPropagation();
      const maxIdx = Math.max(0, state.detentYs.length - 1);
      if (e.key === "ArrowUp") {
        if (state.detentIndex < maxIdx) snapToDetent(state.detentIndex + 1, 0);
      } else if (e.key === "ArrowDown") {
        if (state.detentIndex > 0) {
          snapToDetent(state.detentIndex - 1, 0);
        } else if (cfg.modal && cfg.dismissible) {
          close({ restoreFocus: true });
        }
      } else if (e.key === "Home") {
        snapToDetent(0, 0);
      } else if (e.key === "End") {
        snapToDetent(maxIdx, 0);
      }
    }
    grabberZone.addEventListener("keydown", onGrabberKeyDown);

    // Keyboard Accessibility: Escape & Modal Tab Focus Trap
    function onDocumentKeyDown(e) {
      if (!state.open || state.destroyed) return;
      const activeEl = document.activeElement;
      const focusInHost = hostViewportEl.contains(activeEl);
      const focusInSheet = sheetEl.contains(activeEl);

      if (e.key === "Escape") {
        if (cfg.containFocus && !focusInHost) return;
        if (cfg.modal && cfg.dismissible) {
          e.preventDefault();
          close({ restoreFocus: true });
        } else if (!cfg.modal && focusInSheet && (cfg.dismissible || cfg.showClose)) {
          e.preventDefault();
          close({ restoreFocus: true });
        }
        return;
      }

      if (e.key === "Tab" && cfg.modal) {
        if (cfg.containFocus && !focusInHost) return;
        const focusables = Array.from(sheetEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
          (el) => !el.hidden && el.offsetParent !== null
        );
        if (!focusables.length) {
          e.preventDefault();
          sheetEl.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (activeEl === first || !focusInSheet) {
            e.preventDefault();
            last.focus();
          }
        } else if (activeEl === last || !focusInSheet) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", onDocumentKeyDown);

    // Viewport & soft-keyboard listeners
    function onVVResize() {
      state.realKeyboardH = readVisualViewportKbd();
      if (state.open && !state.dragging) {
        recalculate(false);
      }
    }

    function onWindowResize() {
      if (state.open && !state.dragging) {
        recalculate(false);
      }
    }

    if (global.visualViewport) {
      global.visualViewport.addEventListener("resize", onVVResize);
    }
    global.addEventListener("resize", onWindowResize);

    let resizeObserver = null;
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(() => {
        if (state.open && !state.dragging && !state.rafId) {
          recalculate(false);
        }
      });
      resizeObserver.observe(hostViewportEl);
    }

    function getState() {
      const ratioPct = state.detentHeights[state.detentIndex]
        ? Math.round((state.detentHeights[state.detentIndex] / Math.max(1, state.availH)) * 100)
        : 0;
      return {
        id: cfg.id,
        open: state.open,
        closing: state.closing,
        dragging: state.dragging,
        modal: cfg.modal,
        dismissible: cfg.dismissible,
        detentIndex: state.detentIndex,
        detentCount: state.detentYs.length,
        detentPct: ratioPct,
        detentLabel:
          Array.isArray(cfg.detentLabels) && cfg.detentLabels[state.detentIndex]
            ? cfg.detentLabels[state.detentIndex]
            : `${ratioPct}%`,
        currentY: Math.round(state.currentY),
        minY: Math.round(state.minY),
        availH: Math.round(state.availH),
        progress: Number(state.progress.toFixed(3)),
        scaleBackground: state.scaleBackground,
        effectiveBgScale: Number(state.effectiveBgScale.toFixed(3)),
        snapDurationMs: state.snapDurationMs
      };
    }

    function destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      cancelAnim();
      if (state.focusRafId) {
        global.cancelAnimationFrame(state.focusRafId);
        state.focusRafId = 0;
      }
      unbindWindowPointerListeners();
      document.removeEventListener("keydown", onDocumentKeyDown);
      global.removeEventListener("resize", onWindowResize);
      if (global.visualViewport) {
        global.visualViewport.removeEventListener("resize", onVVResize);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      setModalInert(false);
      resetBackgroundVisuals();
      scrimEl.remove();
      sheetEl.remove();
      if (ownsPortal) {
        portalEl.remove();
      }
    }

    const api = {
      id: cfg.id,
      els: {
        portal: portalEl,
        scrim: scrimEl,
        sheet: sheetEl,
        header: headerEl,
        title: titleEl,
        resetBtn,
        closeBtn,
        body: bodyEl,
        bodyInner: bodyInnerEl,
        footer: footerEl
      },
      open,
      close,
      snapToDetent,
      recalculate,
      setScaleBackground,
      setSnapDuration,
      setResetDisabled,
      setTitle,
      updateFooter,
      updateBody,
      getState,
      destroy
    };

    // Initial render of body & footer slots
    if (cfg.renderBody) cfg.renderBody(bodyInnerEl, api);
    if (cfg.renderFooter && footerEl) {
      cfg.renderFooter(footerEl, api);
      footerEl.hidden = footerEl.childNodes.length === 0;
    }

    return api;
  }

  global.MotionLabBottomActionSheet = { create };

  /* ==========================================================================
   * 2. DEMO & CONTEXT WORKBENCH DATA (MOTION LAB CATALOG)
   * ========================================================================== */
  const DEMO_RESOURCES = [
    {
      id: "res-01",
      title: "弹性吸附底栏手势核",
      desc: "1:1 指针跟手与 80ms 速度投影多档吸附",
      category: "交互组件",
      media: "组件源码",
      license: "MIT 开源",
      feel: "弹性物理",
      updatedRank: 1,
      saves: 428
    },
    {
      id: "res-02",
      title: "空间退让遮罩曲线",
      desc: "背景缩放与圆角随抽屉行程连续映射",
      category: "动效曲线",
      media: "曲线预设",
      license: "CC0",
      feel: "阻尼平滑",
      updatedRank: 2,
      saves: 312
    },
    {
      id: "res-03",
      title: "手势速度投影模型",
      desc: "80ms 滚动采样窗口与松手落点预测",
      category: "交互组件",
      media: "交互原型",
      license: "MIT 开源",
      feel: "弹性物理",
      updatedRank: 3,
      saves: 289
    },
    {
      id: "res-04",
      title: "磨砂材质高光边线",
      desc: "浅深双主题半透明浮层与 1px 顶线",
      category: "界面材质",
      media: "设计 Token",
      license: "MIT 开源",
      feel: "克制精准",
      updatedRank: 4,
      saves: 376
    },
    {
      id: "res-05",
      title: "嵌套滚动交接状态机",
      desc: "列表滚至顶部后无缝转接面板下拉手势",
      category: "交互组件",
      media: "组件源码",
      license: "Apache 2.0",
      feel: "克制精准",
      updatedRank: 5,
      saves: 245
    },
    {
      id: "res-06",
      title: "非模态地图浮层规范",
      desc: "零遮罩零背景缩放下的可穿透两档结构",
      category: "排版版式",
      media: "交互原型",
      license: "团队内用",
      feel: "阻尼平滑",
      updatedRank: 6,
      saves: 198
    },
    {
      id: "res-07",
      title: "图标形变路径插值",
      desc: "筛选、收起与完成态之间的连续 SVG 过渡",
      category: "图标动效",
      media: "SVG 动效",
      license: "MIT 开源",
      feel: "弹性物理",
      updatedRank: 7,
      saves: 462
    },
    {
      id: "res-08",
      title: "等宽数字滚轮计数器",
      desc: "tabular-nums 结果计数与价格平滑切换",
      category: "交互组件",
      media: "组件源码",
      license: "MIT 开源",
      feel: "阻尼平滑",
      updatedRank: 8,
      saves: 354
    },
    {
      id: "res-09",
      title: "安全区吸底操作栏",
      desc: "兼容软键盘抬升与底部安全区的固定 CTA",
      category: "排版版式",
      media: "组件源码",
      license: "Apache 2.0",
      feel: "克制精准",
      updatedRank: 9,
      saves: 224
    },
    {
      id: "res-10",
      title: "微交互触感按压反馈",
      desc: "80ms 按压缩放与越界阻尼回弹曲线",
      category: "动效曲线",
      media: "曲线预设",
      license: "MIT 开源",
      feel: "弹性物理",
      updatedRank: 10,
      saves: 510
    }
  ];

  const DEMO_CATEGORIES = ["全部", "交互组件", "动效曲线", "界面材质", "图标动效", "排版版式"];
  const DEMO_MEDIA = ["组件源码", "交互原型", "曲线预设", "设计 Token", "SVG 动效"];
  const DEMO_LICENSES = ["MIT 开源", "CC0", "Apache 2.0", "团队内用"];
  const DEMO_FEELS = ["弹性物理", "阻尼平滑", "克制精准"];
  const DEMO_SORTS = [
    { id: "recent", label: "最近更新" },
    { id: "saves", label: "最多收藏" },
    { id: "name", label: "名称排序" }
  ];

  function createFilterState() {
    return {
      query: "",
      category: "全部",
      media: new Set(),
      license: new Set(),
      feel: new Set(),
      sort: "recent"
    };
  }

  function applyResourceFilters(items, f) {
    const q = (f.query || "").trim().toLowerCase();
    const out = items.filter((item) => {
      if (f.category !== "全部" && item.category !== f.category) return false;
      if (f.media.size > 0 && !f.media.has(item.media)) return false;
      if (f.license.size > 0 && !f.license.has(item.license)) return false;
      if (f.feel.size > 0 && !f.feel.has(item.feel)) return false;
      if (q) {
        const hay = `${item.title} ${item.desc} ${item.category} ${item.media} ${item.license} ${item.feel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (f.sort === "saves") {
      out.sort((a, b) => b.saves - a.saves);
    } else if (f.sort === "name") {
      out.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
    } else {
      out.sort((a, b) => a.updatedRank - b.updatedRank);
    }
    return out;
  }

  function countActiveFilterCriteria(f, includeQuery) {
    let n = 0;
    if (includeQuery && f.query.trim()) n += 1;
    if (f.category !== "全部") n += 1;
    n += f.media.size;
    n += f.license.size;
    n += f.feel.size;
    if (f.sort !== "recent") n += 1;
    return n;
  }

  function wireRadioGroupKeyboard(groupEl, buttons, onActivate) {
    groupEl.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
      const idx = buttons.indexOf(document.activeElement);
      if (idx === -1) return;
      e.preventDefault();
      const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
      const next = buttons[(idx + dir + buttons.length) % buttons.length];
      if (next) {
        next.focus();
        onActivate(next);
      }
    });
  }

  /**
   * Renders the clean, zero-search-input filter controls inside any sheet body:
   * - Single-select Category (role="radiogroup" + role="radio" + aria-checked; "全部" resets category ONLY)
   * - Multi-select Facets (aria-pressed + subtle checkmark SVG when selected)
   * - Sort segmented radio group
   */
  function renderFilterBodyControls(bodyEl, filters, onMutate, compactMode) {
    bodyEl.innerHTML = "";

    // 1. Single-select Category (role="radiogroup" / role="radio")
    const catGroup = document.createElement("div");
    catGroup.className = "ml-bas-group";
    catGroup.innerHTML =
      '<div class="ml-bas-group-head"><span class="ml-bas-group-label">资源分类</span><span class="ml-bas-group-hint">单选 · 不影响下方多选</span></div>';

    const catRadios = document.createElement("div");
    catRadios.className = "ml-bas-chip-grid";
    catRadios.setAttribute("role", "radiogroup");
    catRadios.setAttribute("aria-label", "资源分类");

    const catBtns = [];
    DEMO_CATEGORIES.forEach((cat) => {
      const active = filters.category === cat;
      const count = cat === "全部" ? DEMO_RESOURCES.length : DEMO_RESOURCES.filter((r) => r.category === cat).length;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ml-bas-radio-chip" + (active ? " is-active" : "");
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-checked", String(active));
      btn.tabIndex = active ? 0 : -1;
      btn.dataset.cat = cat;
      btn.innerHTML = `<span>${esc(cat)}</span><span class="ml-bas-chip-count">${count}</span>`;
      btn.addEventListener("click", () => {
        // Clicking "全部" resets ONLY category without touching multi-select facets!
        filters.category = cat;
        onMutate();
      });
      catBtns.push(btn);
      catRadios.appendChild(btn);
    });
    wireRadioGroupKeyboard(catRadios, catBtns, (b) => {
      filters.category = b.dataset.cat;
      onMutate();
    });
    catGroup.appendChild(catRadios);
    bodyEl.appendChild(catGroup);

    // Helper for multi-select toggle facet groups (aria-pressed + crisp check SVG)
    function appendMultiFacetGroup(title, hint, list, targetSet) {
      const grp = document.createElement("div");
      grp.className = "ml-bas-group";
      grp.innerHTML = `<div class="ml-bas-group-head"><span class="ml-bas-group-label">${esc(title)}</span><span class="ml-bas-group-hint">${esc(hint)}</span></div>`;
      const grid = document.createElement("div");
      grid.className = "ml-bas-chip-grid";
      grid.setAttribute("role", "group");
      grid.setAttribute("aria-label", title);

      list.forEach((item) => {
        const active = targetSet.has(item);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ml-bas-toggle-chip" + (active ? " is-active" : "");
        btn.setAttribute("aria-pressed", String(active));
        btn.innerHTML = `${active ? `<span class="ml-bas-chip-check">${SVG_CHECK}</span>` : ""}<span>${esc(item)}</span>`;
        btn.addEventListener("click", () => {
          if (targetSet.has(item)) targetSet.delete(item);
          else targetSet.add(item);
          onMutate();
        });
        grid.appendChild(btn);
      });
      grp.appendChild(grid);
      bodyEl.appendChild(grp);
    }

    // 2. Multi-select Media Type (above fold at 54%)
    appendMultiFacetGroup("交付介质", "可多选", DEMO_MEDIA, filters.media);

    if (!compactMode) {
      const divEl = document.createElement("div");
      divEl.className = "ml-bas-divider";
      divEl.textContent = "更多筛选维度";
      bodyEl.appendChild(divEl);

      // 3. Multi-select License (revealed at 88%)
      appendMultiFacetGroup("使用协议", "可多选", DEMO_LICENSES, filters.license);

      // 4. Multi-select Interaction Feel (revealed at 88%)
      appendMultiFacetGroup("动效手感", "可多选", DEMO_FEELS, filters.feel);

      // 5. Sort Segmented Radio Group
      const sortGroup = document.createElement("div");
      sortGroup.className = "ml-bas-group";
      sortGroup.innerHTML = '<div class="ml-bas-group-head"><span class="ml-bas-group-label">排序方式</span><span class="ml-bas-group-hint">单选</span></div>';
      const sortSeg = document.createElement("div");
      sortSeg.className = "ml-bas-sort-seg";
      sortSeg.setAttribute("role", "radiogroup");
      sortSeg.setAttribute("aria-label", "排序方式");

      const sortBtns = [];
      DEMO_SORTS.forEach((s) => {
        const active = filters.sort === s.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ml-bas-sort-btn" + (active ? " is-active" : "");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(active));
        btn.tabIndex = active ? 0 : -1;
        btn.dataset.sort = s.id;
        btn.textContent = s.label;
        btn.addEventListener("click", () => {
          filters.sort = s.id;
          onMutate();
        });
        sortBtns.push(btn);
        sortSeg.appendChild(btn);
      });
      wireRadioGroupKeyboard(sortSeg, sortBtns, (b) => {
        filters.sort = b.dataset.sort;
        onMutate();
      });
      sortGroup.appendChild(sortSeg);
      bodyEl.appendChild(sortGroup);
    }
  }

  /* ==========================================================================
   * 3. WORKBENCH BUILDER: GALLERY & COMPONENT PREVIEW
   * ========================================================================== */
  function buildPreviewWorkbench(container, ctx, opts) {
    const isGallery = Boolean((opts && opts.gallery) || (container && container.classList.contains("ml-comp-stage")));
    const initParams = (ctx && ctx.params) || {};

    let presentation = initParams.presentation === "non-modal" ? "non-modal" : "modal";
    let detentMode = initParams.detentMode === "auto" ? "auto" : "multi";
    let scaleBackground = initParams.scaleBackground !== "off";
    let snapDuration = clamp(numOr(initParams.snapDuration, 300), 180, 420);

    const filters = createFilterState();
    const savedIds = new Set(["res-01", "res-07"]);
    let highlightedId = null;
    let sheet = null;
    let mountRaf = 0;
    let toastTimer = 0;

    const shell = document.createElement("div");
    shell.className = "ml-bas-demo-shell";

    const device = document.createElement("div");
    device.className = `ml-bas-viewport ml-bas-device${isGallery ? " is-gallery" : ""}`;

    const bgLayer = document.createElement("div");
    bgLayer.className = "ml-bas-bg-layer";
    bgLayer.innerHTML = `
      <header class="ml-bas-topbar">
        <span class="ml-bas-topbar-title">设计资源库</span>
        <div class="ml-bas-top-actions">
          ${
            !isGallery
              ? `<button type="button" class="ml-bas-nav-btn" data-bas-mode-toggle aria-pressed="${presentation === "non-modal"}">${presentation === "non-modal" ? "切至模态" : "非模态"}</button>`
              : ""
          }
          <button type="button" class="ml-bas-nav-btn is-primary" data-bas-trigger aria-expanded="false">
            ${SVG_FILTER}
            <span data-bas-trigger-lbl>${presentation === "non-modal" ? "目录" : "筛选"}</span>
            <span class="ml-bas-badge" data-bas-badge hidden>0</span>
          </button>
        </div>
      </header>
      <div class="ml-bas-feed" data-bas-feed>
        <div class="ml-bas-feed-head">
          <h3 class="ml-bas-feed-heading">动效与交互组件</h3>
          <span class="ml-bas-feed-count" data-bas-count></span>
        </div>
        <div class="ml-bas-list" data-bas-list role="list"></div>
      </div>
    `;

    const toastEl = document.createElement("div");
    toastEl.className = "ml-bas-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");

    device.append(bgLayer, toastEl);
    shell.appendChild(device);
    container.innerHTML = "";
    container.appendChild(shell);

    const feedEl = bgLayer.querySelector("[data-bas-feed]");
    const listEl = bgLayer.querySelector("[data-bas-list]");
    const countEl = bgLayer.querySelector("[data-bas-count]");
    const triggerBtn = bgLayer.querySelector("[data-bas-trigger]");
    const triggerLblEl = bgLayer.querySelector("[data-bas-trigger-lbl]");
    const badgeEl = bgLayer.querySelector("[data-bas-badge]");
    const modeToggleBtn = bgLayer.querySelector("[data-bas-mode-toggle]");

    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add("is-visible");
      global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(() => {
        toastEl.classList.remove("is-visible");
      }, 1700);
    }

    function stateSummary() {
      const st = sheet ? sheet.getState() : null;
      const presLbl = presentation === "non-modal" ? "Non-Modal" : "Modal";
      const detLbl = !st || !st.open ? "closed" : detentMode === "auto" ? `auto (${st.detentPct}%)` : st.detentLabel;
      const scLbl = st && st.modal ? st.effectiveBgScale.toFixed(3) : "1.000";
      return `${presLbl} · ${detLbl} · scale ${scLbl} · ${snapDuration}ms`;
    }

    function emit() {
      if (ctx && typeof ctx.emitState === "function") {
        ctx.emitState(stateSummary());
      }
    }

    function renderFeed() {
      const filtered = applyResourceFilters(DEMO_RESOURCES, filters);
      const activeCount = countActiveFilterCriteria(filters, false);
      countEl.textContent =
        filtered.length === DEMO_RESOURCES.length
          ? `${DEMO_RESOURCES.length} 项`
          : `${filtered.length} / ${DEMO_RESOURCES.length} 项`;
      badgeEl.textContent = String(activeCount);
      badgeEl.hidden = activeCount === 0 || presentation === "non-modal";

      const visible = isGallery ? filtered.slice(0, 6) : filtered;
      listEl.innerHTML = "";

      if (!visible.length) {
        listEl.innerHTML =
          '<div class="ml-bas-empty"><p>当前条件暂无匹配资源</p><button type="button" class="ml-bas-empty-btn" data-bas-clear-empty>清空筛选</button></div>';
        const clr = listEl.querySelector("[data-bas-clear-empty]");
        if (clr) {
          clr.addEventListener("click", () => {
            resetFilters();
          });
        }
        return;
      }

      visible.forEach((item) => {
        const saved = savedIds.has(item.id);
        const row = document.createElement("div");
        row.className = "ml-bas-row" + (highlightedId === item.id ? " is-highlighted" : "");
        row.dataset.resId = item.id;
        row.setAttribute("role", "listitem");
        row.innerHTML = `
          <div class="ml-bas-row-main">
            <h4 class="ml-bas-row-title">${esc(item.title)}</h4>
            <p class="ml-bas-row-sub">${esc(item.desc)}</p>
            <div class="ml-bas-row-meta">
              <span class="ml-bas-row-tag">${esc(item.category)}</span>
              <span>${esc(item.media)}</span>
            </div>
          </div>
          <button type="button" class="ml-bas-save-btn${saved ? " is-saved" : ""}" aria-pressed="${saved}" aria-label="${saved ? "取消收藏" : "收藏"} ${esc(item.title)}">
            ${saved ? SVG_BOOKMARK_ON : SVG_BOOKMARK_OFF}
          </button>
        `;

        row.querySelector(".ml-bas-save-btn").addEventListener("click", (e) => {
          e.stopPropagation();
          if (savedIds.has(item.id)) savedIds.delete(item.id);
          else savedIds.add(item.id);
          renderFeed();
          showToast(savedIds.has(item.id) ? `已收藏「${item.title}」` : `已取消收藏「${item.title}」`);
        });

        row.addEventListener("click", () => {
          highlightedId = item.id;
          renderFeed();
          if (sheet && presentation === "non-modal") sheet.updateBody();
          showToast(`已选中「${item.title}」`);
        });

        listEl.appendChild(row);
      });
    }

    function resetFilters() {
      filters.category = "全部";
      filters.media.clear();
      filters.license.clear();
      filters.feel.clear();
      filters.sort = "recent";
      renderFeed();
      if (sheet) {
        sheet.updateBody();
        sheet.updateFooter();
        sheet.setResetDisabled(true);
      }
    }

    function renderNonModalBody(bodyEl, api) {
      bodyEl.innerHTML = "";
      const grp = document.createElement("div");
      grp.className = "ml-bas-group";
      grp.innerHTML =
        '<div class="ml-bas-group-head"><span class="ml-bas-group-label">快速跳转索引</span><span class="ml-bas-group-hint">上方列表可直接点击与滚动</span></div>';

      const idxList = document.createElement("div");
      idxList.className = "ml-bas-index-list";
      const rows = isGallery ? DEMO_RESOURCES.slice(0, 6) : DEMO_RESOURCES;
      rows.forEach((item, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ml-bas-index-item" + (highlightedId === item.id ? " is-active" : "");
        btn.innerHTML = `
          <span class="ml-bas-index-left">
            <span class="ml-bas-index-num">${String(i + 1).padStart(2, "0")}</span>
            <span class="ml-bas-index-name">${esc(item.title)}</span>
          </span>
          <span class="ml-bas-index-cat">${esc(item.category)}</span>
        `;
        btn.addEventListener("click", () => {
          highlightedId = item.id;
          renderFeed();
          api.updateBody();
          const targetRow = listEl.querySelector(`[data-res-id="${item.id}"]`);
          if (targetRow) {
            targetRow.scrollIntoView({ behavior: "smooth", block: "center" });
          }
          if (api.getState().detentIndex > 0) api.snapToDetent(0);
          showToast(`已定位「${item.title}」`);
        });
        idxList.appendChild(btn);
      });
      grp.appendChild(idxList);
      bodyEl.appendChild(grp);
    }

    function mountSheetInstance(openInstantly) {
      if (sheet) {
        sheet.destroy();
        sheet = null;
      }

      const isModal = presentation !== "non-modal";
      const detents =
        detentMode === "auto"
          ? ["auto"]
          : isModal
            ? isGallery
              ? [0.58, 0.88]
              : [0.54, 0.88]
            : isGallery
              ? [0.42, 0.78]
              : [0.36, 0.74];

      const detentLabels =
        detentMode === "auto"
          ? ["自适应"]
          : isModal
            ? ["54% 半屏", "88% 展开"]
            : ["36% 停靠", "74% 展开"];

      if (triggerLblEl) triggerLblEl.textContent = isModal ? "筛选" : "目录";
      if (modeToggleBtn) {
        modeToggleBtn.textContent = isModal ? "非模态" : "切至模态";
        modeToggleBtn.setAttribute("aria-pressed", String(!isModal));
        modeToggleBtn.classList.toggle("is-active", !isModal);
      }

      const activeCount = countActiveFilterCriteria(filters, false);

      sheet = create(device, {
        id: isModal ? "preview-filter-modal" : "preview-index-nonmodal",
        backgroundEl: bgLayer,
        modal: isModal,
        dismissible: isModal,
        scaleBackground: isModal && scaleBackground,
        detents,
        detentLabels,
        maxAutoRatio: 0.88,
        snapDurationMs: snapDuration,
        title: isModal ? "筛选资源" : "快速目录",
        showReset: isModal,
        showClose: true,
        triggerEl: triggerBtn,
        containFocus: true,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        renderBody(bodyEl, api) {
          if (isModal) {
            renderFilterBodyControls(
              bodyEl,
              filters,
              () => {
                renderFeed();
                api.updateBody();
                api.updateFooter();
                api.setResetDisabled(countActiveFilterCriteria(filters, false) === 0);
              },
              isGallery || detentMode === "auto"
            );
          } else {
            renderNonModalBody(bodyEl, api);
          }
        },
        renderFooter: isModal
          ? (footerEl, api) => {
              const matched = applyResourceFilters(DEMO_RESOURCES, filters).length;
              footerEl.innerHTML = "";
              const cta = document.createElement("button");
              cta.type = "button";
              cta.className = "ml-bas-cta";
              cta.textContent = matched === 0 ? "无匹配结果 · 清空筛选" : `查看 ${matched} 项结果`;
              cta.addEventListener("click", () => {
                if (matched === 0) resetFilters();
                else api.close({ restoreFocus: true });
              });
              footerEl.appendChild(cta);
            }
          : null,
        onReset() {
          resetFilters();
        },
        onOpen() {
          triggerBtn.setAttribute("aria-expanded", "true");
          feedEl.classList.toggle("has-peek", !isModal);
          emit();
        },
        onClose() {
          triggerBtn.setAttribute("aria-expanded", "false");
          feedEl.classList.remove("has-peek");
          emit();
        },
        onDetentChange() {
          emit();
        },
        onProgress() {
          emit();
        }
      });

      sheet.setResetDisabled(activeCount === 0);
      renderFeed();

      if (mountRaf) global.cancelAnimationFrame(mountRaf);
      mountRaf = global.requestAnimationFrame(() => {
        mountRaf = 0;
        if (sheet) {
          sheet.open(0, { focus: false, instant: openInstantly !== false });
        }
      });
    }

    triggerBtn.addEventListener("click", () => {
      if (!sheet) return;
      if (sheet.getState().open) {
        sheet.close({ restoreFocus: true });
      } else {
        sheet.open(0, { focus: true, triggerEl: triggerBtn });
      }
    });

    if (modeToggleBtn) {
      modeToggleBtn.addEventListener("click", () => {
        presentation = presentation === "modal" ? "non-modal" : "modal";
        if (ctx && typeof ctx.syncParam === "function") {
          ctx.syncParam("presentation", presentation);
        }
        mountSheetInstance(false);
      });
    }

    mountSheetInstance(true);

    return {
      getStateSummary: stateSummary,
      setParam(key, val) {
        if (key === "presentation") {
          presentation = val === "non-modal" ? "non-modal" : "modal";
          mountSheetInstance(false);
        } else if (key === "detentMode") {
          detentMode = val === "auto" ? "auto" : "multi";
          mountSheetInstance(false);
        } else if (key === "scaleBackground") {
          scaleBackground = val !== "off";
          if (sheet) sheet.setScaleBackground(scaleBackground);
          emit();
        } else if (key === "snapDuration") {
          snapDuration = clamp(numOr(val, 300), 180, 420);
          if (sheet) sheet.setSnapDuration(snapDuration);
          emit();
        }
      },
      reset() {
        presentation = "modal";
        detentMode = "multi";
        scaleBackground = true;
        snapDuration = 300;
        highlightedId = null;
        filters.category = "全部";
        filters.media.clear();
        filters.license.clear();
        filters.feel.clear();
        filters.sort = "recent";
        mountSheetInstance(false);
      },
      destroy() {
        if (mountRaf) global.cancelAnimationFrame(mountRaf);
        global.clearTimeout(toastTimer);
        if (sheet) {
          sheet.destroy();
          sheet = null;
        }
      }
    };
  }

  /* ==========================================================================
   * 4. IN-CONTEXT WORKBENCH: RESOURCE FILTER (HOST SEARCH) + FORMAL PRODUCT CARD SKU
   * ========================================================================== */
  function buildContextWorkbench(container, ctx) {
    const initParams = (ctx && ctx.params) || {};
    let scenario = "resources"; // "resources" | "commerce"
    let presentation = initParams.presentation === "non-modal" ? "non-modal" : "modal";
    let detentMode = initParams.detentMode === "auto" ? "auto" : "multi";
    let scaleBackground = initParams.scaleBackground !== "off";
    let snapDuration = clamp(numOr(initParams.snapDuration, 300), 180, 420);

    const filters = createFilterState();
    const savedIds = new Set(["res-01", "res-07"]);
    let highlightedId = null;
    let activeSheet = null;
    let filterSheet = null;
    let nonModalSheet = null;
    let skuSheet = null;
    let productCardApi = null;
    let products = [];
    let activeProductId = null;
    const skuDraft = { colorId: null, specId: null, qty: 1 };
    let fallbackCartQty = 0;
    let mountRaf = 0;
    let toastTimer = 0;

    const shell = document.createElement("div");
    shell.className = "ml-bas-demo-shell";

    // Subtle Scenario Switcher above mobile viewport
    const ctxSwitch = document.createElement("div");
    ctxSwitch.className = "ml-bas-ctx-switch";
    ctxSwitch.setAttribute("role", "tablist");
    ctxSwitch.setAttribute("aria-label", "产品场景切换");
    ctxSwitch.innerHTML = `
      <button type="button" role="tab" class="ml-bas-ctx-tab is-active" aria-selected="true" data-bas-ctx="resources">设计资源筛选</button>
      <button type="button" role="tab" class="ml-bas-ctx-tab" aria-selected="false" data-bas-ctx="commerce">商品规格 · Product Card</button>
    `;

    const device = document.createElement("div");
    device.className = "ml-bas-viewport ml-bas-device is-context";

    const bgLayer = document.createElement("div");
    bgLayer.className = "ml-bas-bg-layer";
    bgLayer.innerHTML = `
      <header class="ml-bas-topbar">
        <span class="ml-bas-topbar-title" data-bas-ctx-title>动效与界面资源库</span>
        <div class="ml-bas-top-actions" data-bas-actions-res>
          <button type="button" class="ml-bas-nav-btn" data-bas-open-index aria-expanded="false">
            ${SVG_LIST}<span>目录</span>
          </button>
          <button type="button" class="ml-bas-nav-btn is-primary" data-bas-open-filter aria-expanded="false">
            ${SVG_FILTER}<span>筛选</span>
            <span class="ml-bas-badge" data-bas-filter-badge hidden>0</span>
          </button>
        </div>
        <div class="ml-bas-top-actions" data-bas-actions-com hidden>
          <button type="button" class="ml-bas-nav-btn" data-bas-bag-btn aria-label="查看购物袋">
            ${SVG_BAG}<span>购物袋</span>
            <span class="ml-bas-badge" data-bas-bag-badge hidden>0</span>
          </button>
        </div>
      </header>

      <!-- Global Search belongs on Host Header (zero search input duplicated inside filter sheet) -->
      <div class="ml-bas-host-search" data-bas-host-search>
        <div class="ml-bas-search-wrap">
          <span class="ml-bas-search-ico">${SVG_SEARCH}</span>
          <input type="search" class="ml-bas-search-input" data-bas-search-input placeholder="搜索资源标题、介质或协议…" aria-label="搜索设计资源" />
          <button type="button" class="ml-bas-search-clear" data-bas-search-clear aria-label="清空搜索词" hidden>${SVG_CLOSE}</button>
        </div>
      </div>

      <div class="ml-bas-feed" data-bas-feed>
        <div data-bas-view-res>
          <div class="ml-bas-feed-head" style="margin-bottom:8px">
            <h3 class="ml-bas-feed-heading">精选交互索引</h3>
            <span class="ml-bas-feed-count" data-bas-res-count></span>
          </div>
          <div class="ml-bas-active-strip" data-bas-active-strip hidden style="margin-bottom:8px"></div>
          <div class="ml-bas-list" data-bas-res-list role="list"></div>
        </div>
        <div data-bas-view-com hidden>
          <div class="ml-bas-feed-head" style="margin-bottom:8px">
            <h3 class="ml-bas-feed-heading">桌面器物志</h3>
            <span class="ml-bas-feed-count">点按选购呼出规格面板</span>
          </div>
          <div class="ml-bas-commerce-wrap" data-bas-product-mount></div>
        </div>
      </div>
    `;

    const toastEl = document.createElement("div");
    toastEl.className = "ml-bas-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");

    device.append(bgLayer, toastEl);
    shell.append(ctxSwitch, device);
    container.innerHTML = "";
    container.appendChild(shell);

    const ctxTabs = Array.from(ctxSwitch.querySelectorAll("[data-bas-ctx]"));
    const topTitleEl = bgLayer.querySelector("[data-bas-ctx-title]");
    const actionsResEl = bgLayer.querySelector("[data-bas-actions-res]");
    const actionsComEl = bgLayer.querySelector("[data-bas-actions-com]");
    const hostSearchBand = bgLayer.querySelector("[data-bas-host-search]");
    const searchInputEl = bgLayer.querySelector("[data-bas-search-input]");
    const searchClearBtn = bgLayer.querySelector("[data-bas-search-clear]");
    const openIndexBtn = bgLayer.querySelector("[data-bas-open-index]");
    const openFilterBtn = bgLayer.querySelector("[data-bas-open-filter]");
    const filterBadgeEl = bgLayer.querySelector("[data-bas-filter-badge]");
    const bagBtn = bgLayer.querySelector("[data-bas-bag-btn]");
    const bagBadgeEl = bgLayer.querySelector("[data-bas-bag-badge]");
    const feedEl = bgLayer.querySelector("[data-bas-feed]");
    const viewResEl = bgLayer.querySelector("[data-bas-view-res]");
    const viewComEl = bgLayer.querySelector("[data-bas-view-com]");
    const resCountEl = bgLayer.querySelector("[data-bas-res-count]");
    const activeStripEl = bgLayer.querySelector("[data-bas-active-strip]");
    const resListEl = bgLayer.querySelector("[data-bas-res-list]");
    const productMountEl = bgLayer.querySelector("[data-bas-product-mount]");

    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add("is-visible");
      global.clearTimeout(toastTimer);
      toastTimer = global.setTimeout(() => {
        toastEl.classList.remove("is-visible");
      }, 1900);
    }

    function stateSummary() {
      const scLbl = scenario === "commerce" ? "Product SKU" : "Resource Filter";
      const st = activeSheet ? activeSheet.getState() : null;
      if (!st || !st.open) return `${scLbl} · closed`;
      const modeLbl = st.modal ? "Modal" : "Non-Modal";
      return `${scLbl} · ${modeLbl} · ${st.detentLabel} · scale ${st.effectiveBgScale.toFixed(3)}`;
    }

    function emit() {
      if (ctx && typeof ctx.emitState === "function") {
        ctx.emitState(stateSummary());
      }
    }

    function syncTriggerStates() {
      const openId = activeSheet && activeSheet.getState().open ? activeSheet.id : null;
      openFilterBtn.setAttribute("aria-expanded", String(openId === "ctx-filter-modal"));
      openIndexBtn.setAttribute("aria-expanded", String(openId === "ctx-index-nonmodal"));
      openIndexBtn.classList.toggle("is-active", openId === "ctx-index-nonmodal");
      feedEl.classList.toggle("has-peek", openId === "ctx-index-nonmodal");
    }

    function resetAllResourceFilters() {
      filters.query = "";
      filters.category = "全部";
      filters.media.clear();
      filters.license.clear();
      filters.feel.clear();
      filters.sort = "recent";
      searchInputEl.value = "";
      searchClearBtn.hidden = true;
      renderResourcesFeed();
      if (filterSheet) {
        filterSheet.updateBody();
        filterSheet.updateFooter();
        filterSheet.setResetDisabled(true);
      }
    }

    function renderResourcesFeed() {
      const filtered = applyResourceFilters(DEMO_RESOURCES, filters);
      const sheetActiveCount = countActiveFilterCriteria(filters, false);
      resCountEl.textContent =
        filtered.length === DEMO_RESOURCES.length
          ? `${DEMO_RESOURCES.length} 项`
          : `${filtered.length} / ${DEMO_RESOURCES.length} 项`;
      filterBadgeEl.textContent = String(sheetActiveCount);
      filterBadgeEl.hidden = sheetActiveCount === 0;

      // Removable active chips (for facet filters only; search clears inside host search input)
      activeStripEl.innerHTML = "";
      const chips = [];
      if (filters.category !== "全部") {
        chips.push({ label: filters.category, clear: () => { filters.category = "全部"; } });
      }
      filters.media.forEach((m) => chips.push({ label: m, clear: () => { filters.media.delete(m); } }));
      filters.license.forEach((l) => chips.push({ label: l, clear: () => { filters.license.delete(l); } }));
      filters.feel.forEach((fl) => chips.push({ label: fl, clear: () => { filters.feel.delete(fl); } }));

      if (chips.length > 0) {
        activeStripEl.hidden = false;
        chips.forEach((c) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-bas-active-pill";
          btn.innerHTML = `<span>${esc(c.label)}</span><span aria-hidden="true">×</span>`;
          btn.addEventListener("click", () => {
            c.clear();
            renderResourcesFeed();
            if (filterSheet) {
              filterSheet.updateBody();
              filterSheet.updateFooter();
              filterSheet.setResetDisabled(countActiveFilterCriteria(filters, false) === 0);
            }
          });
          activeStripEl.appendChild(btn);
        });
        const clr = document.createElement("button");
        clr.type = "button";
        clr.className = "ml-bas-active-pill is-clear";
        clr.textContent = "清空";
        clr.addEventListener("click", resetAllResourceFilters);
        activeStripEl.appendChild(clr);
      } else {
        activeStripEl.hidden = true;
      }

      resListEl.innerHTML = "";
      if (!filtered.length) {
        resListEl.innerHTML =
          '<div class="ml-bas-empty"><p>没有符合当前筛选条件的资源</p><button type="button" class="ml-bas-empty-btn" data-bas-empty-reset>重置全部条件</button></div>';
        const btn = resListEl.querySelector("[data-bas-empty-reset]");
        if (btn) btn.addEventListener("click", resetAllResourceFilters);
        return;
      }

      filtered.forEach((item) => {
        const saved = savedIds.has(item.id);
        const row = document.createElement("div");
        row.className = "ml-bas-row" + (highlightedId === item.id ? " is-highlighted" : "");
        row.dataset.resId = item.id;
        row.setAttribute("role", "listitem");
        row.innerHTML = `
          <div class="ml-bas-row-main">
            <h4 class="ml-bas-row-title">${esc(item.title)}</h4>
            <p class="ml-bas-row-sub">${esc(item.desc)}</p>
            <div class="ml-bas-row-meta">
              <span class="ml-bas-row-tag">${esc(item.category)}</span>
              <span>${esc(item.media)}</span>
              <span>${esc(item.license)}</span>
            </div>
          </div>
          <button type="button" class="ml-bas-save-btn${saved ? " is-saved" : ""}" aria-pressed="${saved}" aria-label="${saved ? "取消收藏" : "收藏"} ${esc(item.title)}">
            ${saved ? SVG_BOOKMARK_ON : SVG_BOOKMARK_OFF}
          </button>
        `;
        row.querySelector(".ml-bas-save-btn").addEventListener("click", (e) => {
          e.stopPropagation();
          if (savedIds.has(item.id)) savedIds.delete(item.id);
          else savedIds.add(item.id);
          renderResourcesFeed();
          showToast(savedIds.has(item.id) ? `已收藏「${item.title}」` : `已取消收藏「${item.title}」`);
        });
        row.addEventListener("click", () => {
          highlightedId = item.id;
          renderResourcesFeed();
          if (nonModalSheet) nonModalSheet.updateBody();
          showToast(`已选中「${item.title}」`);
        });
        resListEl.appendChild(row);
      });
    }

    // Scenario 1 Sheet A: Modal Multi-Detent Filter Sheet (no search input inside, no persistent helper tag)
    function createContextSheets() {
      if (filterSheet) filterSheet.destroy();
      if (nonModalSheet) nonModalSheet.destroy();
      if (skuSheet) skuSheet.destroy();

      const filterDetents = detentMode === "auto" ? ["auto"] : [0.54, 0.88];
      const filterLabels = detentMode === "auto" ? ["自适应"] : ["54% 半屏", "88% 展开"];

      filterSheet = create(device, {
        id: "ctx-filter-modal",
        backgroundEl: bgLayer,
        modal: true,
        dismissible: true,
        scaleBackground,
        detents: filterDetents,
        detentLabels: filterLabels,
        maxAutoRatio: 0.88,
        snapDurationMs: snapDuration,
        title: "筛选资源",
        showReset: true,
        showClose: true,
        triggerEl: openFilterBtn,
        containFocus: true,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        renderBody(bodyEl, api) {
          renderFilterBodyControls(
            bodyEl,
            filters,
            () => {
              renderResourcesFeed();
              api.updateBody();
              api.updateFooter();
              api.setResetDisabled(countActiveFilterCriteria(filters, false) === 0);
            },
            false
          );
        },
        renderFooter(footerEl, api) {
          const matched = applyResourceFilters(DEMO_RESOURCES, filters).length;
          footerEl.innerHTML = "";
          const cta = document.createElement("button");
          cta.type = "button";
          cta.className = "ml-bas-cta";
          cta.textContent = matched === 0 ? "无匹配结果 · 清空筛选" : `查看 ${matched} 项结果`;
          cta.addEventListener("click", () => {
            if (matched === 0) resetAllResourceFilters();
            else api.close({ restoreFocus: true });
          });
          footerEl.appendChild(cta);
        },
        onReset() {
          filters.category = "全部";
          filters.media.clear();
          filters.license.clear();
          filters.feel.clear();
          filters.sort = "recent";
          renderResourcesFeed();
          filterSheet.updateBody();
          filterSheet.updateFooter();
          filterSheet.setResetDisabled(true);
        },
        onOpen() {
          activeSheet = filterSheet;
          syncTriggerStates();
          emit();
        },
        onClose() {
          if (activeSheet === filterSheet) activeSheet = null;
          syncTriggerStates();
          emit();
        },
        onDetentChange() {
          emit();
        },
        onProgress() {
          emit();
        }
      });
      filterSheet.setResetDisabled(countActiveFilterCriteria(filters, false) === 0);

      // Scenario 1 Sheet B: Non-Modal Quick Index Sheet
      nonModalSheet = create(device, {
        id: "ctx-index-nonmodal",
        backgroundEl: bgLayer,
        modal: false,
        dismissible: false,
        scaleBackground: false,
        detents: [0.34, 0.72],
        detentLabels: ["34% 停靠", "72% 展开"],
        snapDurationMs: snapDuration,
        title: "快速目录",
        showReset: false,
        showClose: true,
        triggerEl: openIndexBtn,
        containFocus: true,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        renderBody(bodyEl, api) {
          bodyEl.innerHTML = "";
          const grp = document.createElement("div");
          grp.className = "ml-bas-group";
          grp.innerHTML =
            '<div class="ml-bas-group-head"><span class="ml-bas-group-label">直达索引</span><span class="ml-bas-group-hint">非模态 · 上方列表可直接交互</span></div>';
          const list = document.createElement("div");
          list.className = "ml-bas-index-list";
          DEMO_RESOURCES.forEach((item, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "ml-bas-index-item" + (highlightedId === item.id ? " is-active" : "");
            btn.innerHTML = `
              <span class="ml-bas-index-left">
                <span class="ml-bas-index-num">${String(idx + 1).padStart(2, "0")}</span>
                <span class="ml-bas-index-name">${esc(item.title)}</span>
              </span>
              <span class="ml-bas-index-cat">${esc(item.category)}</span>
            `;
            btn.addEventListener("click", () => {
              if (!applyResourceFilters(DEMO_RESOURCES, filters).some((r) => r.id === item.id)) {
                resetAllResourceFilters();
              }
              highlightedId = item.id;
              renderResourcesFeed();
              api.updateBody();
              const rowEl = resListEl.querySelector(`[data-res-id="${item.id}"]`);
              if (rowEl) rowEl.scrollIntoView({ behavior: "smooth", block: "center" });
              if (api.getState().detentIndex > 0) api.snapToDetent(0);
              showToast(`已定位「${item.title}」`);
            });
            list.appendChild(btn);
          });
          grp.appendChild(list);
          bodyEl.appendChild(grp);
        },
        onOpen() {
          activeSheet = nonModalSheet;
          syncTriggerStates();
          emit();
        },
        onClose() {
          if (activeSheet === nonModalSheet) activeSheet = null;
          syncTriggerStates();
          emit();
        },
        onDetentChange() {
          emit();
        },
        onProgress() {
          emit();
        }
      });

      // Scenario 2 Sheet C: Content-Adaptive Auto SKU Sheet (Formal MotionLabProductCard Reuse)
      skuSheet = create(device, {
        id: "ctx-product-sku",
        backgroundEl: bgLayer,
        modal: true,
        dismissible: true,
        scaleBackground,
        detents: ["auto"],
        detentLabels: ["自适应高度"],
        maxAutoRatio: 0.88,
        snapDurationMs: snapDuration,
        title: "选择商品规格",
        showReset: false,
        showClose: true,
        containFocus: true,
        isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
        renderBody(bodyEl, api) {
          renderSkuBody(bodyEl, api);
        },
        renderFooter(footerEl, api) {
          renderSkuFooter(footerEl, api);
        },
        onOpen() {
          activeSheet = skuSheet;
          syncTriggerStates();
          emit();
        },
        onClose() {
          if (activeSheet === skuSheet) activeSheet = null;
          syncTriggerStates();
          emit();
        },
        onDetentChange() {
          emit();
        },
        onProgress() {
          emit();
        }
      });
    }

    function updateBagBadge(qty) {
      bagBadgeEl.textContent = String(qty);
      bagBadgeEl.hidden = qty <= 0;
    }

    function resolveVariant(product, colorId, specId) {
      const color = product.colors.find((c) => c.id === colorId) || product.colors[0];
      const spec = product.specs.find((s) => s.id === specId) || product.specs[0];
      const key = `${color.id}::${spec.id}`;
      const override = (product.variants && product.variants[key]) || {};
      const stock = typeof override.stock === "number" ? override.stock : color.soldOut ? 0 : 8;
      const price =
        typeof override.price === "number"
          ? override.price
          : spec.price !== undefined
            ? spec.price
            : product.price;
      const compareAt =
        typeof override.compareAt === "number"
          ? override.compareAt
          : spec.compareAt !== undefined
            ? spec.compareAt
            : product.compareAt;
      const sku = override.sku || `${product.skuPrefix}-${color.code}-${spec.code}`;
      let inBagQty = 0;
      if (productCardApi) {
        const cart = productCardApi.getCart();
        const hit = cart.items.find((it) => it.sku === sku);
        inBagQty = hit ? hit.qty : 0;
      }
      const remaining = Math.max(0, stock - inBagQty);
      return { color, spec, stock, inBagQty, remaining, price, compareAt, sku };
    }

    function findAlternative(product, colorId, specId) {
      for (let i = 0; i < product.specs.length; i += 1) {
        const s = product.specs[i];
        if (s.id !== specId && resolveVariant(product, colorId, s.id).stock > 0) {
          return { colorId, specId: s.id, label: `切换「${s.label}」` };
        }
      }
      for (let i = 0; i < product.colors.length; i += 1) {
        const c = product.colors[i];
        if (c.id === colorId) continue;
        if (resolveVariant(product, c.id, specId).stock > 0) {
          return { colorId: c.id, specId, label: `切换「${c.name}」` };
        }
        for (let j = 0; j < product.specs.length; j += 1) {
          const s = product.specs[j];
          if (resolveVariant(product, c.id, s.id).stock > 0) {
            return { colorId: c.id, specId: s.id, label: `切换「${c.name}」` };
          }
        }
      }
      return null;
    }

    function renderSkuBody(bodyEl, api) {
      const product = products.find((p) => p.id === activeProductId) || products[0];
      if (!product) {
        bodyEl.innerHTML = "";
        return;
      }
      const info = resolveVariant(product, skuDraft.colorId, skuDraft.specId);
      const available = info.stock > 0;
      const atCeiling = available && info.remaining === 0;
      skuDraft.qty = clamp(skuDraft.qty, 1, Math.max(1, info.remaining));

      bodyEl.innerHTML = "";

      // Summary Row
      const summary = document.createElement("div");
      summary.className = "ml-bas-sku-summary";
      summary.innerHTML = `
        <div class="ml-bas-sku-photo">
          ${info.color.image ? `<img src="${esc(info.color.image)}" alt="${esc(product.title)} — ${esc(info.color.name)}" />` : ""}
        </div>
        <div class="ml-bas-sku-info">
          <h3 class="ml-bas-sku-name">${esc(product.title)}</h3>
          <div class="ml-bas-sku-price-row">
            <span class="ml-bas-sku-price">¥${info.price.toLocaleString("zh-CN")}</span>
            ${info.compareAt && info.compareAt > info.price ? `<span class="ml-bas-sku-compare">¥${info.compareAt.toLocaleString("zh-CN")}</span>` : ""}
          </div>
          <span class="ml-bas-sku-code">${esc(info.sku)} · ${esc(info.color.name)} / ${esc(info.spec.label)}</span>
        </div>
      `;
      bodyEl.appendChild(summary);

      // Colorway Radio Group
      const colorGrp = document.createElement("div");
      colorGrp.className = "ml-bas-group";
      colorGrp.innerHTML = `<div class="ml-bas-group-head"><span class="ml-bas-group-label">外观配色</span><span class="ml-bas-group-hint">${esc(info.color.name)}</span></div>`;
      const swatchGrid = document.createElement("div");
      swatchGrid.className = "ml-bas-chip-grid";
      swatchGrid.setAttribute("role", "radiogroup");
      swatchGrid.setAttribute("aria-label", "外观配色");

      product.colors.forEach((c) => {
        const hasStock = product.specs.some((s) => resolveVariant(product, c.id, s.id).stock > 0);
        const active = c.id === info.color.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ml-bas-sku-swatch" + (active ? " is-active" : "") + (!hasStock ? " is-soldout" : "");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(active));
        btn.innerHTML = `<span class="ml-bas-sku-dot" style="background:${esc(c.hex)}"></span><span>${esc(c.name)}</span>`;
        btn.addEventListener("click", () => {
          skuDraft.colorId = c.id;
          skuDraft.qty = 1;
          if (productCardApi) productCardApi.selectVariant(product.id, skuDraft.colorId, skuDraft.specId);
          api.updateBody();
          api.updateFooter();
        });
        swatchGrid.appendChild(btn);
      });
      colorGrp.appendChild(swatchGrid);
      bodyEl.appendChild(colorGrp);

      // Spec Radio Group
      const specGrp = document.createElement("div");
      specGrp.className = "ml-bas-group";
      specGrp.innerHTML = '<div class="ml-bas-group-head"><span class="ml-bas-group-label">规格版本</span></div>';
      const specGrid = document.createElement("div");
      specGrid.className = "ml-bas-chip-grid";
      specGrid.setAttribute("role", "radiogroup");
      specGrid.setAttribute("aria-label", "规格版本");

      product.specs.forEach((s) => {
        const variant = resolveVariant(product, info.color.id, s.id);
        const active = s.id === info.spec.id;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "ml-bas-sku-spec" + (active ? " is-active" : "") + (variant.stock <= 0 ? " is-soldout" : "");
        btn.setAttribute("role", "radio");
        btn.setAttribute("aria-checked", String(active));
        btn.textContent = `${s.label} · ¥${variant.price.toLocaleString("zh-CN")}`;
        btn.addEventListener("click", () => {
          skuDraft.specId = s.id;
          skuDraft.qty = 1;
          if (productCardApi) productCardApi.selectVariant(product.id, skuDraft.colorId, skuDraft.specId);
          api.updateBody();
          api.updateFooter();
        });
        specGrid.appendChild(btn);
      });
      specGrp.appendChild(specGrid);
      bodyEl.appendChild(specGrp);

      // Stock + Quantity Stepper
      const qtyRow = document.createElement("div");
      qtyRow.className = "ml-bas-sku-qty-row";

      const stockNote = document.createElement("div");
      stockNote.className = "ml-bas-sku-stock" + (!available ? " is-warning" : "");
      if (!available) {
        const span = document.createElement("span");
        span.textContent = "当前组合暂时缺货";
        stockNote.appendChild(span);
        const alt = findAlternative(product, info.color.id, info.spec.id);
        if (alt) {
          const recBtn = document.createElement("button");
          recBtn.type = "button";
          recBtn.className = "ml-bas-sku-recover";
          recBtn.textContent = alt.label;
          recBtn.addEventListener("click", () => {
            skuDraft.colorId = alt.colorId;
            skuDraft.specId = alt.specId;
            skuDraft.qty = 1;
            if (productCardApi) productCardApi.selectVariant(product.id, skuDraft.colorId, skuDraft.specId);
            api.updateBody();
            api.updateFooter();
          });
          stockNote.appendChild(recBtn);
        }
      } else if (atCeiling) {
        stockNote.textContent = `购物袋已有 ${info.inBagQty} 件（已达库存上限）`;
      } else if (info.remaining <= 3) {
        stockNote.textContent = `仅余 ${info.remaining} 件可加购`;
      } else {
        stockNote.textContent = `${product.delivery || "现货发出"} · 库存 ${info.remaining} 件`;
      }

      const stepper = document.createElement("div");
      stepper.className = "ml-bas-stepper";
      const decBtn = document.createElement("button");
      decBtn.type = "button";
      decBtn.className = "ml-bas-step-btn";
      decBtn.textContent = "−";
      decBtn.setAttribute("aria-label", "减少数量");
      decBtn.disabled = !available || atCeiling || skuDraft.qty <= 1;
      decBtn.addEventListener("click", () => {
        if (skuDraft.qty > 1) {
          skuDraft.qty -= 1;
          api.updateBody();
          api.updateFooter();
        }
      });

      const valEl = document.createElement("span");
      valEl.className = "ml-bas-step-val";
      valEl.textContent = String(available && !atCeiling ? skuDraft.qty : 0);

      const incBtn = document.createElement("button");
      incBtn.type = "button";
      incBtn.className = "ml-bas-step-btn";
      incBtn.textContent = "+";
      incBtn.setAttribute("aria-label", "增加数量");
      incBtn.disabled = !available || atCeiling || skuDraft.qty >= info.remaining;
      incBtn.addEventListener("click", () => {
        if (skuDraft.qty < info.remaining) {
          skuDraft.qty += 1;
          api.updateBody();
          api.updateFooter();
        }
      });

      stepper.append(decBtn, valEl, incBtn);
      qtyRow.append(stockNote, stepper);
      bodyEl.appendChild(qtyRow);
    }

    function renderSkuFooter(footerEl, api) {
      const product = products.find((p) => p.id === activeProductId) || products[0];
      footerEl.innerHTML = "";
      if (!product) return;
      const info = resolveVariant(product, skuDraft.colorId, skuDraft.specId);
      const available = info.stock > 0;
      const atCeiling = available && info.remaining === 0;

      const cta = document.createElement("button");
      cta.type = "button";
      cta.className = "ml-bas-cta";
      if (!available) {
        cta.disabled = true;
        cta.textContent = "当前规格暂时缺货";
      } else if (atCeiling) {
        cta.disabled = true;
        cta.textContent = "已达当前库存上限";
      } else {
        const total = info.price * skuDraft.qty;
        cta.textContent = `加入购物袋 · ¥${total.toLocaleString("zh-CN")}`;
        cta.addEventListener("click", () => {
          if (productCardApi) {
            productCardApi.selectVariant(product.id, skuDraft.colorId, skuDraft.specId);
            productCardApi.setQuantity(product.id, skuDraft.qty);
            const cardEl = productMountEl.querySelector(`.ml-pc-card[data-product-id="${product.id}"]`);
            const clipEl = cardEl ? cardEl.querySelector(".ml-pc-config-clip") : null;
            const formalCta = cardEl ? cardEl.querySelector(".ml-pc-cta") : null;
            if (formalCta && !formalCta.disabled) {
              const prevInert = clipEl && "inert" in clipEl ? clipEl.inert : false;
              if (clipEl && "inert" in clipEl) clipEl.inert = false;
              formalCta.click();
              if (clipEl && "inert" in clipEl) clipEl.inert = prevInert;
            }
          } else {
            fallbackCartQty += skuDraft.qty;
            updateBagBadge(fallbackCartQty);
          }
          api.close({ restoreFocus: true });
          showToast(`已加入购物袋：${product.title}（${info.color.name} · ${info.spec.label} ×${skuDraft.qty}）`);
        });
      }
      footerEl.appendChild(cta);
    }

    function closeOtherSheets(except) {
      [filterSheet, nonModalSheet, skuSheet].forEach((sh) => {
        if (sh && sh !== except && sh.getState().open) {
          sh.close({ restoreFocus: false, instant: true });
        }
      });
    }

    function openSkuSheetFor(productId, triggerEl, openOpts) {
      if (scenario !== "commerce") switchScenario("commerce", { closeSheets: false });
      const pid = productId || (products[0] && products[0].id);
      if (!pid) return;
      activeProductId = pid;
      const product = products.find((p) => p.id === pid) || products[0];
      const formalState = productCardApi ? productCardApi.getState(pid) : null;
      skuDraft.colorId = formalState ? formalState.colorId : product.defaultColorId;
      skuDraft.specId = formalState ? formalState.specId : product.defaultSpecId;
      skuDraft.qty = 1;

      closeOtherSheets(skuSheet);
      skuSheet.setScaleBackground(scaleBackground);
      skuSheet.updateBody();
      skuSheet.updateFooter();
      skuSheet.open(0, Object.assign({ triggerEl: triggerEl || null }, openOpts || {}));
    }

    function mountProductCards() {
      const pc = global.MotionLabProductCard;
      if (pc && typeof pc.create === "function" && typeof pc.createDefaultProducts === "function") {
        products = pc.createDefaultProducts("./assets/media/phase06");
        activeProductId = products[0].id;
        productCardApi = pc.create(productMountEl, {
          products,
          assetBase: "./assets/media/phase06",
          mode: "browse",
          columns: 1,
          cartAnchorEl: bagBtn,
          simulatedLatencyMs: 140,
          isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
          onCartChange(cartState) {
            updateBagBadge(cartState ? cartState.totalQty : 0);
            if (skuSheet && skuSheet.getState().open && activeProductId) {
              skuSheet.updateBody();
              skuSheet.updateFooter();
            }
          },
          onQuickBuyToggle(payload) {
            if (payload && payload.open) {
              productCardApi.setQuickOpen(payload.productId, false);
              const cardEl = productMountEl.querySelector(`.ml-pc-card[data-product-id="${payload.productId}"]`);
              const trig = cardEl ? cardEl.querySelector(".ml-pc-quick-trigger") : null;
              openSkuSheetFor(payload.productId, trig);
            }
          }
        });

        productMountEl.addEventListener("click", (e) => {
          const mediaEl = e.target.closest(".ml-pc-media");
          if (!mediaEl) return;
          const cardEl = mediaEl.closest(".ml-pc-card");
          if (!cardEl) return;
          const pid = cardEl.dataset.productId;
          const trig = cardEl.querySelector(".ml-pc-quick-trigger");
          if (pid) openSkuSheetFor(pid, trig);
        });
      } else {
        // Lightweight fallback if Product Card module is absent
        products = [
          {
            id: "arc-01-lamp",
            title: "Arc 01 便携无线台灯",
            skuPrefix: "SR-L01",
            price: 1280,
            delivery: "现货 · 48 小时发出",
            defaultColorId: "sage",
            defaultSpecId: "std",
            colors: [
              { id: "chalk", name: "暖瓷白", code: "CK", hex: "#eae5db" },
              { id: "sage", name: "苔灰绿", code: "SG", hex: "#7c907b" },
              { id: "obsidian", name: "哑光曜石", code: "OB", hex: "#2a2d32" }
            ],
            specs: [
              { id: "std", label: "标准版", code: "STD", price: 1280 },
              { id: "gift", label: "礼盒装", code: "GFT", price: 1460 }
            ],
            variants: { "obsidian::gift": { stock: 0 } }
          }
        ];
        activeProductId = products[0].id;
        productMountEl.innerHTML =
          '<div class="ml-bas-list"><div class="ml-bas-row"><div class="ml-bas-row-main"><h4 class="ml-bas-row-title">Arc 01 便携无线台灯</h4><p class="ml-bas-row-sub">¥1,280 · 苔灰绿 / 暖瓷白 / 哑光曜石</p></div><button type="button" class="ml-bas-nav-btn is-primary" data-bas-fb-sku>快速选购</button></div></div>';
        const fbBtn = productMountEl.querySelector("[data-bas-fb-sku]");
        if (fbBtn) fbBtn.addEventListener("click", () => openSkuSheetFor(products[0].id, fbBtn));
      }
    }

    function switchScenario(nextScenario, options) {
      const opts = options || {};
      scenario = nextScenario === "commerce" ? "commerce" : "resources";
      const isRes = scenario === "resources";

      topTitleEl.textContent = isRes ? "动效与界面资源库" : "桌面器物志";
      actionsResEl.hidden = !isRes;
      actionsComEl.hidden = isRes;
      hostSearchBand.hidden = !isRes;
      viewResEl.hidden = !isRes;
      viewComEl.hidden = isRes;

      ctxTabs.forEach((t) => {
        const active = t.dataset.basCtx === scenario;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });

      if (opts.closeSheets !== false) {
        closeOtherSheets(null);
        activeSheet = null;
        syncTriggerStates();
      }
      feedEl.scrollTop = 0;
      emit();
    }

    // Wire host search input (on host header, NOT inside filter sheet)
    searchInputEl.addEventListener("input", () => {
      filters.query = searchInputEl.value;
      searchClearBtn.hidden = !filters.query;
      renderResourcesFeed();
      if (filterSheet) filterSheet.updateFooter();
    });

    searchClearBtn.addEventListener("click", () => {
      filters.query = "";
      searchInputEl.value = "";
      searchClearBtn.hidden = true;
      searchInputEl.focus();
      renderResourcesFeed();
      if (filterSheet) filterSheet.updateFooter();
    });

    openFilterBtn.addEventListener("click", () => {
      if (activeSheet === filterSheet && filterSheet.getState().open) {
        filterSheet.close({ restoreFocus: true });
      } else {
        closeOtherSheets(filterSheet);
        filterSheet.setScaleBackground(scaleBackground);
        filterSheet.updateBody();
        filterSheet.updateFooter();
        filterSheet.open(0, { focus: true, triggerEl: openFilterBtn });
      }
    });

    openIndexBtn.addEventListener("click", () => {
      if (activeSheet === nonModalSheet && nonModalSheet.getState().open) {
        nonModalSheet.close({ restoreFocus: true });
      } else {
        closeOtherSheets(nonModalSheet);
        nonModalSheet.updateBody();
        nonModalSheet.open(0, { focus: true, triggerEl: openIndexBtn });
      }
    });

    bagBtn.addEventListener("click", () => {
      if (productCardApi) {
        const cart = productCardApi.getCart();
        showToast(
          cart.totalQty > 0
            ? `购物袋共 ${cart.totalQty} 件 · 合计 ¥${cart.subtotal.toLocaleString("zh-CN")}`
            : "购物袋暂无商品 · 点按器物「快速选购」添加"
        );
      } else {
        showToast(fallbackCartQty > 0 ? `购物袋共 ${fallbackCartQty} 件` : "购物袋暂无商品");
      }
    });

    ctxTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const target = tab.dataset.basCtx;
        if (target === scenario) return;
        switchScenario(target);
        if (target === "commerce") {
          openSkuSheetFor(products[0] && products[0].id, null, { focus: false });
        } else if (presentation === "non-modal") {
          nonModalSheet.open(0, { focus: false });
        } else {
          filterSheet.open(0, { focus: false });
        }
      });
    });

    mountProductCards();
    createContextSheets();
    renderResourcesFeed();

    mountRaf = global.requestAnimationFrame(() => {
      mountRaf = 0;
      if (presentation === "non-modal") {
        nonModalSheet.open(0, { focus: false, instant: true });
      } else {
        filterSheet.open(0, { focus: false, instant: true });
      }
    });

    return {
      getStateSummary: stateSummary,
      setParam(key, val) {
        if (key === "presentation") {
          presentation = val === "non-modal" ? "non-modal" : "modal";
          if (scenario === "resources") {
            if (presentation === "non-modal") {
              closeOtherSheets(nonModalSheet);
              nonModalSheet.open(0, { focus: false });
            } else {
              closeOtherSheets(filterSheet);
              filterSheet.open(0, { focus: false });
            }
          }
        } else if (key === "detentMode") {
          detentMode = val === "auto" ? "auto" : "multi";
          const prevOpenId = activeSheet && activeSheet.getState().open ? activeSheet.id : null;
          createContextSheets();
          if (prevOpenId === "ctx-filter-modal") filterSheet.open(0, { focus: false });
          else if (prevOpenId === "ctx-index-nonmodal") nonModalSheet.open(0, { focus: false });
          else if (prevOpenId === "ctx-product-sku") skuSheet.open(0, { focus: false });
        } else if (key === "scaleBackground") {
          scaleBackground = val !== "off";
          if (filterSheet) filterSheet.setScaleBackground(scaleBackground);
          if (skuSheet) skuSheet.setScaleBackground(scaleBackground);
          emit();
        } else if (key === "snapDuration") {
          snapDuration = clamp(numOr(val, 300), 180, 420);
          if (filterSheet) filterSheet.setSnapDuration(snapDuration);
          if (nonModalSheet) nonModalSheet.setSnapDuration(snapDuration);
          if (skuSheet) skuSheet.setSnapDuration(snapDuration);
          emit();
        }
      },
      reset() {
        presentation = "modal";
        detentMode = "multi";
        scaleBackground = true;
        snapDuration = 300;
        highlightedId = null;
        resetAllResourceFilters();
        switchScenario("resources");
        createContextSheets();
        filterSheet.open(0, { focus: false });
      },
      destroy() {
        if (mountRaf) global.cancelAnimationFrame(mountRaf);
        global.clearTimeout(toastTimer);
        if (filterSheet) filterSheet.destroy();
        if (nonModalSheet) nonModalSheet.destroy();
        if (skuSheet) skuSheet.destroy();
        if (productCardApi && typeof productCardApi.destroy === "function") {
          productCardApi.destroy();
        }
      }
    };
  }

  /* ==========================================================================
   * 5. MOTION LAB COMPONENT REGISTRY REGISTRATION (Component 26 of 27)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "bottom-action-sheet",
    title: "Bottom Action Sheet",
    category: "Overlay",
    version: "2.5.0",
    sourceFile: "assets/js/components/bottom-action-sheet.js",
    tagline:
      "Mobile-first gesture action sheet with 1:1 translate3d pointer tracking, continuous touch scroll-to-drag handoff, 80ms velocity projection, rubber-band overdrag, DOMMatrix mid-flight reversal, multi-detent or content-adaptive auto height, and strict Modal vs Non-Modal semantics.",
    triggers:
      "Grabber Drag · Body Scroll-to-Drag Handoff · Velocity Flick · Overdrag Rubber-Band · Mid-Flight Grab · Scrim / Escape Dismiss · Detent Snap · Modal / Non-Modal",
    tokens:
      "--ml-color-bg; --ml-color-surface; --ml-color-surface-subtle; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-border; --ml-color-border-strong; --ml-color-accent; --ml-color-accent-soft; --ml-color-focus; --ml-radius-sheet; --ml-r-12; --ml-r-full; --ml-dur-quick; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "presentation",
        label: "Presentation Mode",
        type: "select",
        value: "modal",
        options: [
          { value: "modal", label: "Modal Multi-Detent" },
          { value: "non-modal", label: "Non-Modal Peek" }
        ]
      },
      {
        key: "detentMode",
        label: "Detent Sizing",
        type: "select",
        value: "multi",
        options: [
          { value: "multi", label: "Multi-Detent (54% / 88%)" },
          { value: "auto", label: "Content-Adaptive Auto" }
        ]
      },
      {
        key: "scaleBackground",
        label: "Backdrop Scale",
        type: "select",
        value: "on",
        options: [
          { value: "on", label: "Backdrop Scale On" },
          { value: "off", label: "Backdrop Scale Off" }
        ]
      },
      {
        key: "snapDuration",
        label: "Snap Duration",
        type: "range",
        min: 180,
        max: 420,
        step: 20,
        unit: "ms",
        value: 300
      }
    ],
    designDependencies: {
      primitives: [
        "1:1 inline translate3d pointer tracking with immediate setPointerCapture on grabber header and window-level move/up listeners",
        "Continuous single-swipe touch scroll-to-drag handoff consuming scrollTop smoothly to 0 before transitioning into sheet translation",
        "80ms rolling velocity projection paired with critically damped spring settling and live DOMMatrix mid-flight interruption",
        "Asymptotic rubber-band damping past top detent and below non-dismissible peek detents with solid bottom masking skirt",
        "Strict Modal (role=dialog + aria-modal + inert background + Tab trap + opt-in scale) vs Non-Modal (role=region + zero scrim + forced scale 1 + live background interaction)"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-bg",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-accent",
        "--ml-color-accent-soft",
        "--ml-color-accent-contrast",
        "--ml-color-warning",
        "--ml-color-focus",
        "--ml-color-focus-ring",
        "--ml-material-translucent-bg",
        "--ml-material-translucent-blur",
        "--ml-elevation-sm",
        "--ml-radius-sheet",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-24",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-dur-base",
        "--ml-ease-smooth-out",
        "--ml-z-base",
        "--ml-z-dialog",
        "--ml-z-toast"
      ],
      localTokens: [
        "Sheet chrome and contrast fills (--bas-grabber / --bas-cta-bg / --bas-cta-fg / --bas-chip-active-bg / --bas-recess-bg / --bas-sheet-shadow)"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + DOMMatrix + Pointer Events + Touch Events + visualViewport + ResizeObserver)"
      ]
    },
    designNotes: {
      problem:
        "Mobile bottom drawers frequently feel sluggish or brittle when animations rely on delayed CSS transitions, drop fast mouse or touch flicks, fight inner list scrolling with abrupt pointercancel handoffs, clutter headers with redundant helper badges or duplicate search boxes, or blur single-select vs multi-select filter semantics.",
      states: [
        "Modal Multi-Detent (54% / 88%) — Dims backdrop scrim, optionally scales the background layer 1:1 with gesture progress, sets background inert, traps Tab focus, and dismisses via downward drag, scrim tap, close button, or Escape.",
        "Non-Modal Peek (34% / 72%) — Uses role=region with zero scrim and forced scale 1 so users keep scrolling, tapping, and bookmarking items on the underlying viewport simultaneously.",
        "Content-Adaptive Auto Height — Measures header, natural body height, and slim sticky CTA footer dynamically (clamped to maxAutoRatio 0.88) for focused SKU pickers and confirmation sheets.",
        "Active Gesture and Mid-Flight Reversal — Tracks pointer 1:1 with asymptotic rubber-band overdrag, continuous scroll-to-drag touch handoff, and 0px jump interruption via live DOMMatrix coordinates."
      ],
      motionPrinciple:
        "Direct 1:1 inline translate3d tracking during drag followed by 80ms velocity projection (projectedY = currentY + vy * 150) into a critically damped spring (default 300ms, tunable 180-420ms) with zero overshoot; honors prefers-reduced-motion and .ml-reduced-motion by settling immediately.",
      useWhen: [
        "Mobile multi-facet filtering, e-commerce SKU selection, quick action pickers, and map or directory peek sheets where thumb reachability and contextual spatial continuity matter."
      ],
      avoidWhen: [
        "Desktop-first centered confirmations or full multi-step forms that belong in a dedicated page or modal dialog."
      ],
      decisions: [
        "Removed persistent helper badges from the sheet header, keeping only the 36x4px grabber pill, clean title, and spacious 36x36px Reset and Close buttons separated by a 10px gap to prevent thumb mis-taps.",
        "Kept global search on the host page header rather than duplicating a search input inside the filter sheet while retaining full visualViewport and getKeyboardHeight soft-keyboard adaptation for host-provided inputs.",
        "Distinguished single-select Category (role=radiogroup + role=radio pills where All resets only category) from multi-select Facets (aria-pressed toggle chips with crisp checkmark SVG) both visually and semantically.",
        "Kept the sticky safe-area bottom CTA footer slim (10px vertical padding plus safe-area inset, 44px CTA button, 1px top hairline) and positioned in lockstep via GPU translate3d."
      ],
      accessibility: [
        "Strict Modal role=dialog + aria-modal=true + aria-labelledby + background inert + Tab cycle trap + Escape close + trigger focus restoration; Non-Modal uses role=region with zero inert or scrim; Category and Sort use radiogroup/radio with arrow-key roving focus; multi-select facets use aria-pressed toggles; full prefers-reduced-motion instant settling."
      ]
    },
    integrationGuide: {
      summary:
        "Mount a decoupled gesture-driven Bottom Action Sheet via window.MotionLabBottomActionSheet.create(hostViewportEl, config). Configure fractional detents or content-adaptive auto height, Modal vs Non-Modal semantics, opt-in background scaling, and renderBody / renderFooter slots.",
      configSchema: [
        "backgroundEl (Element) / modal (boolean default true) / dismissible (boolean default true) / scaleBackground (boolean default true in modal and ignored in non-modal)",
        "detents (number array like [0.54, 0.88] or ['auto']) / detentLabels (string array) / maxAutoRatio (0.88) / snapDurationMs (300)",
        "title (string) / showReset (boolean default false) / showClose (boolean default true) / triggerEl (Element)",
        "getKeyboardHeight (fn) / isReducedMotion (fn) / renderBody (fn) / renderFooter (fn)"
      ],
      events: [
        "onReset(api) — fires when the header Reset button is clicked",
        "onOpen(state) — fires when the sheet opens",
        "onClose(state) — fires when the sheet finishes closing and restores focus",
        "onDetentChange(state) — fires when the sheet settles onto a detent",
        "onProgress(state) — fires on every frame during drag and spring settling"
      ],
      lifecycle: [
        "Instance methods — open(detentIndex?, opts?) / close(opts?) / snapToDetent(idx, velocity?) / recalculate(animate?) / setScaleBackground(bool) / setResetDisabled(bool) / setTitle(str) / updateFooter() / updateBody() / getState() / destroy()",
        "destroy() cancels active rAF animations, removes window pointer and visualViewport listeners, removes document keydown handlers, restores background inert/transform state, and cleans up owned scrim and sheet DOM."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.backgroundEl = document.getElementById('app-viewport');\ncfg.modal = true;\ncfg.scaleBackground = true;\ncfg.detents = [0.54, 0.88];\ncfg.title = '筛选资源';\ncfg.showReset = true;\ncfg.renderBody = (bodyEl, api) => renderFilters(bodyEl, api);\ncfg.renderFooter = (footerEl, api) => renderCta(footerEl, api);\nconst sheet = window.MotionLabBottomActionSheet.create(document.getElementById('mobile-frame'), cfg);\nsheet.open(0);"
    },
    getExportCode(p) {
      const isModal = !(p && p.presentation === "non-modal");
      const isAuto = Boolean(p && p.detentMode === "auto");
      const scaleBg = isModal && !(p && p.scaleBackground === "off");
      const snapMs = clamp(numOr(p && p.snapDuration, 300), 180, 420);
      const detentsJson = isAuto ? '["auto"]' : isModal ? "[0.54, 0.88]" : "[0.36, 0.74]";

      const html = `<div class="bas-frame" id="basFrame">
  <div class="bas-bg" id="basBg">
    <header class="bas-topbar">
      <strong class="bas-brand">资源列表</strong>
      <button type="button" class="bas-trigger" id="basTrigger" aria-expanded="false">${isModal ? "筛选" : "目录"}</button>
    </header>
    <div class="bas-feed" id="basFeed"></div>
  </div>
  <div class="bas-portal">
    <div class="bas-scrim" id="basScrim" hidden></div>
    <div class="bas-sheet" id="basSheet" data-modal="${isModal}" role="${isModal ? "dialog" : "region"}"${isModal ? ' aria-modal="true"' : ""} aria-labelledby="basTitle" tabindex="-1" hidden>
      <div class="bas-header" id="basHeader">
        <div class="bas-grab-zone" id="basGrab" role="slider" tabindex="0" aria-label="调整面板高度档位" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="${isAuto ? 0 : 1}" aria-valuenow="0"><div class="bas-grab"></div></div>
        <div class="bas-head-row">
          <h2 class="bas-title" id="basTitle">${isModal ? "筛选资源" : "快速目录"}</h2>
          <div class="bas-actions">
            ${isModal ? '<button type="button" class="bas-reset" id="basReset" disabled>重置</button>' : ""}
            <button type="button" class="bas-close" id="basClose" aria-label="关闭面板">✕</button>
          </div>
        </div>
      </div>
      <div class="bas-body" id="basBody">
        <div class="bas-body-inner" id="basBodyInner"></div>
      </div>
      ${isModal ? '<div class="bas-footer" id="basFooter"><button type="button" class="bas-cta" id="basCta">查看结果</button></div>' : ""}
    </div>
  </div>
</div>`;

      const css = `.bas-frame { position: relative; width: 376px; max-width: 100%; height: 580px; border-radius: 24px; border: 1px solid rgba(20,22,26,.16); overflow: clip; background: #f6f5f1; color: #14161a; isolation: isolate; }
.bas-frame.is-recessed { background: #0b0d12; }
.bas-bg { position: absolute; inset: 0; display: flex; flex-direction: column; background: #f6f5f1; overflow: hidden; transform-origin: center top; will-change: transform, border-radius; }
.bas-topbar { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: rgba(246,245,241,.86); border-bottom: 1px solid rgba(20,22,26,.10); }
.bas-brand { font-size: 14px; font-weight: 600; }
.bas-trigger { height: 30px; padding: 0 12px; border-radius: 999px; border: 0; background: #14161a; color: #fff; font: inherit; font-size: 12px; font-weight: 500; cursor: pointer; }
.bas-feed { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; }
.bas-card { padding: 10px 12px; border-radius: 12px; background: #fff; border: 1px solid rgba(20,22,26,.10); font-size: 13px; display: flex; justify-content: space-between; align-items: center; }
.bas-card small { font-size: 11px; color: #5f6572; }
.bas-portal { position: absolute; inset: 0; pointer-events: none; overflow: clip; z-index: 20; }
.bas-scrim { position: absolute; inset: 0; background: #0b0e14; opacity: 0; pointer-events: none; }
.bas-scrim.is-on { pointer-events: auto; }
.bas-sheet { position: absolute; top: 0; left: 0; right: 0; height: 100%; display: flex; flex-direction: column; background: #fff; border-top-left-radius: 24px; border-top-right-radius: 24px; box-shadow: 0 -8px 28px -8px rgba(14,16,20,.15), 0 -1px 0 rgba(20,22,26,.08); pointer-events: auto; will-change: transform; outline: none; }
.bas-sheet::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 220px; background: #fff; }
.bas-sheet[hidden], .bas-scrim[hidden] { display: none !important; }
.bas-header { flex: 0 0 auto; padding: 8px 14px 10px 16px; border-bottom: 1px solid rgba(20,22,26,.10); touch-action: none; user-select: none; cursor: grab; }
.bas-header:active { cursor: grabbing; }
.bas-grab-zone { display: flex; justify-content: center; padding: 2px 0 8px; border-radius: 999px; }
.bas-grab-zone:focus-visible { outline: 2px solid #2257f2; outline-offset: 2px; }
.bas-grab { width: 36px; height: 4px; border-radius: 999px; background: rgba(20,22,26,.22); transition: width 150ms ease; }
.bas-sheet.is-dragging .bas-grab { width: 44px; background: rgba(20,22,26,.42); }
.bas-head-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 36px; }
.bas-title { margin: 0; font-size: 15.5px; font-weight: 600; }
.bas-actions { display: flex; align-items: center; gap: 10px; }
.bas-reset { min-height: 36px; min-width: 36px; padding: 0 10px; border: 0; border-radius: 8px; background: transparent; color: #4b505b; font: inherit; font-size: 13px; cursor: pointer; }
.bas-reset:disabled { opacity: .38; cursor: default; }
.bas-close { width: 36px; height: 36px; min-width: 36px; min-height: 36px; border: 0; border-radius: 999px; background: #efeee8; color: #4b505b; font: inherit; font-size: 13px; cursor: pointer; }
.bas-body { flex: 0 0 auto; overflow-y: auto; overscroll-behavior-y: contain; touch-action: pan-y; }
.bas-body-inner { padding: 14px 16px 18px; display: flex; flex-direction: column; gap: 16px; }
.bas-lbl { font-size: 12px; font-weight: 600; color: #4b505b; margin-bottom: 8px; display: flex; justify-content: space-between; }
.bas-lbl span { font-weight: 400; color: #5f6572; font-size: 11px; }
.bas-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.bas-radio { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid rgba(20,22,26,.20); background: #fff; color: #14161a; font: inherit; font-size: 12.5px; cursor: pointer; }
.bas-radio[aria-checked="true"] { background: #14161a; border-color: #14161a; color: #fff; }
.bas-toggle { display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 11px; border-radius: 9px; border: 1px solid rgba(20,22,26,.20); background: #fff; color: #14161a; font: inherit; font-size: 12.5px; cursor: pointer; }
.bas-toggle[aria-pressed="true"] { background: rgba(34,87,242,.10); border-color: #2257f2; color: #2257f2; font-weight: 600; }
.bas-footer { position: absolute; top: 0; left: 0; right: 0; z-index: 5; padding: 10px 16px calc(10px + env(safe-area-inset-bottom, 0px)); background: #fff; border-top: 1px solid rgba(20,22,26,.10); will-change: transform; }
.bas-footer::after { content: ""; position: absolute; left: 0; right: 0; top: 100%; height: 640px; background: #fff; pointer-events: none; }
.bas-cta { width: 100%; height: 44px; border: 0; border-radius: 12px; background: #14161a; color: #fff; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }`;

      const js = `const IS_MODAL = ${isModal};
const SCALE_BG = ${scaleBg};
const DETENTS = ${detentsJson};
const SNAP_MS = ${snapMs};
const ITEMS = [
  { id: 1, title: "弹性吸附底栏", cat: "交互组件", media: "组件源码" },
  { id: 2, title: "空间退让遮罩曲线", cat: "动效曲线", media: "曲线预设" },
  { id: 3, title: "手势速度投影公式", cat: "交互组件", media: "交互原型" },
  { id: 4, title: "磨砂材质高光边线", cat: "界面材质", media: "设计 Token" },
  { id: 5, title: "嵌套滚动交接状态机", cat: "交互组件", media: "组件源码" },
  { id: 6, title: "安全区吸底操作栏", cat: "排版版式", media: "组件源码" }
];
const CATS = ["全部", "交互组件", "动效曲线", "界面材质", "排版版式"];
const MEDIAS = ["组件源码", "交互原型", "曲线预设", "设计 Token"];
const filter = { cat: "全部", media: new Set() };

const frame = document.getElementById("basFrame");
const bg = document.getElementById("basBg");
const feed = document.getElementById("basFeed");
const trigger = document.getElementById("basTrigger");
const scrim = document.getElementById("basScrim");
const sheet = document.getElementById("basSheet");
const header = document.getElementById("basHeader");
const grab = document.getElementById("basGrab");
const body = document.getElementById("basBody");
const bodyInner = document.getElementById("basBodyInner");
const footer = document.getElementById("basFooter");
const cta = document.getElementById("basCta");
const resetBtn = document.getElementById("basReset");
const closeBtn = document.getElementById("basClose");

const st = { open: false, closing: false, y: 608, availH: 580, closedY: 608, minY: 70, ys: [], hs: [], idx: 0, raf: 0, headerH: 66, footerH: 0, lastScrollAt: 0, suppressClickUntil: 0 };
const samples = [];
const gesture = { active: false, ptr: null, source: "header", mode: "idle", startX: 0, startY: 0, startScrollTop: 0, originY: 0, startSheetY: 0 };
const touchG = { active: false, id: null, mode: "idle", startX: 0, startY: 0, lastY: 0, originY: 0, startSheetY: 0 };

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
function syncGrabAria() {
  if (!grab) return;
  const maxIdx = Math.max(0, st.ys.length - 1);
  const idx = clamp(st.idx, 0, maxIdx);
  const pct = st.hs[idx] ? Math.round((st.hs[idx] / Math.max(1, st.availH)) * 100) : 0;
  grab.setAttribute("aria-valuemax", String(maxIdx));
  grab.setAttribute("aria-valuenow", String(idx));
  grab.setAttribute("aria-valuetext", pct + "%");
}
function liveY() {
  try {
    const tr = getComputedStyle(sheet).transform;
    if (tr && tr !== "none") { const m = new DOMMatrix(tr); if (Number.isFinite(m.m42)) return m.m42; }
  } catch (_) {}
  return st.y;
}
function measure() {
  st.availH = frame.clientHeight || 580;
  st.closedY = st.availH + 28;
  st.headerH = header.offsetHeight || 66;
  st.footerH = footer ? (footer.offsetHeight || 64) : 0;
  st.hs = DETENTS.map((d) => d === "auto" ? clamp(Math.ceil(st.headerH + bodyInner.offsetHeight + st.footerH), 200, Math.round(st.availH * 0.88)) : Math.round(st.availH * d)).sort((a, b) => a - b);
  st.ys = st.hs.map((h) => Math.max(16, st.availH - h));
  st.minY = st.ys[st.ys.length - 1];
  syncGrabAria();
}
function applyY(y) {
  st.y = y;
  sheet.style.transform = "translate3d(0," + y.toFixed(2) + "px,0)";
  if (footer) {
    const fy = Math.max(st.headerH + 24, (st.availH - y) - st.footerH);
    footer.style.transform = "translate3d(0," + fy.toFixed(2) + "px,0)";
  }
  const lowY = st.ys[0] || st.availH * 0.5;
  const p = clamp((st.availH - y) / Math.max(1, st.availH - lowY), 0, 1);
  if (IS_MODAL) {
    scrim.style.opacity = (0.38 * p).toFixed(4);
    if (SCALE_BG && p > 0.001) {
      frame.classList.add("is-recessed");
      bg.style.transform = "translate3d(0," + (8 * p).toFixed(2) + "px,0) scale(" + (1 - 0.055 * p).toFixed(4) + ")";
      bg.style.borderRadius = (16 * p).toFixed(2) + "px";
    } else {
      frame.classList.remove("is-recessed");
      bg.style.transform = ""; bg.style.borderRadius = "";
    }
  }
}
function animateTo(target, vy, done) {
  cancelAnimationFrame(st.raf);
  let y = st.y, v = clamp((vy || 0) * 1000, -3200, 3200);
  const s = 300 / SNAP_MS, w = 19.62 * s, k = w * w, c = 2 * 0.985 * w;
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000)); last = now;
    v += (-k * (y - target) - c * v) * dt; y += v * dt;
    if (Math.abs(y - target) < 0.5 && Math.abs(v) < 6) { applyY(target); st.raf = 0; if (done) done(); return; }
    applyY(y); st.raf = requestAnimationFrame(tick);
  }
  st.raf = requestAnimationFrame(tick);
}
function snapTo(idx, vy) {
  if (!st.open) return;
  measure();
  st.idx = clamp(idx, 0, st.ys.length - 1);
  syncGrabAria();
  animateTo(st.ys[st.idx], vy || 0, () => {
    body.style.height = Math.max(80, st.hs[st.idx] - st.headerH - st.footerH) + "px";
  });
}
function openSheet(idx, instant) {
  st.open = true; st.closing = false; sheet.hidden = false; scrim.hidden = !IS_MODAL;
  scrim.classList.toggle("is-on", IS_MODAL);
  if (IS_MODAL && "inert" in bg) bg.inert = true;
  measure(); st.idx = clamp(idx || 0, 0, st.ys.length - 1);
  syncGrabAria();
  body.style.height = Math.max(80, st.hs[st.hs.length - 1] - st.headerH - st.footerH) + "px";
  if (st.y > st.availH) applyY(st.closedY);
  trigger.setAttribute("aria-expanded", "true");
  if (instant) { applyY(st.ys[st.idx]); body.style.height = Math.max(80, st.hs[st.idx] - st.headerH - st.footerH) + "px"; }
  else animateTo(st.ys[st.idx], 0, () => { body.style.height = Math.max(80, st.hs[st.idx] - st.headerH - st.footerH) + "px"; });
}
function closeSheet(vy) {
  if (!st.open) return;
  st.open = false; st.closing = true; scrim.classList.remove("is-on");
  if ("inert" in bg) bg.inert = false;
  trigger.setAttribute("aria-expanded", "false");
  animateTo(st.closedY, Math.max(0, vy || 0), () => {
    st.closing = false; sheet.hidden = true; scrim.hidden = true;
    frame.classList.remove("is-recessed"); bg.style.transform = ""; bg.style.borderRadius = "";
    trigger.focus();
  });
}
function dampY(raw) {
  if (raw < st.minY) { const o = st.minY - raw; return st.minY - o / (1 + o / 130); }
  if (!IS_MODAL && raw > st.ys[0]) { const u = raw - st.ys[0]; return st.ys[0] + u / (1 + u / 95); }
  return raw;
}
function interruptAnim() {
  if (st.raf || st.closing) {
    const ly = liveY();
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    st.open = true;
    st.closing = false;
    applyY(ly);
  }
}
function pushSample(y, now) {
  samples.push({ y, t: now });
  while (samples.length > 2 && samples[0].t < now - 80) samples.shift();
}
function computeVy(now) {
  return samples.length >= 2 && now - samples[samples.length - 1].t < 55
    ? (samples[samples.length - 1].y - samples[0].y) / Math.max(8, samples[samples.length - 1].t - samples[0].t)
    : 0;
}
function settleAfterDrag(vy) {
  st.suppressClickUntil = performance.now() + 260;
  const proj = st.y + vy * 150;
  if (IS_MODAL && (st.y > st.ys[0] + (st.availH - st.ys[0]) * 0.34 || vy > 0.65)) { closeSheet(vy); return; }
  let best = 0; st.ys.forEach((dy, i) => { if (Math.abs(dy - proj) < Math.abs(st.ys[best] - proj)) best = i; });
  st.idx = best; syncGrabAria();
  animateTo(st.ys[best], vy, () => { body.style.height = Math.max(80, st.hs[best] - st.headerH - st.footerH) + "px"; });
}
function render() {
  const list = ITEMS.filter((it) => (filter.cat === "全部" || it.cat === filter.cat) && (!filter.media.size || filter.media.has(it.media)));
  feed.innerHTML = list.map((it) => '<div class="bas-card"><span>' + it.title + "</span><small>" + it.cat + " · " + it.media + "</small></div>").join("");
  if (cta) cta.textContent = list.length ? "查看 " + list.length + " 项结果" : "清空筛选";
  if (resetBtn) resetBtn.disabled = filter.cat === "全部" && filter.media.size === 0;
  bodyInner.innerHTML =
    '<div><div class="bas-lbl">资源分类<span>单选</span></div><div class="bas-chips" role="radiogroup">' +
    CATS.map((c) => '<button type="button" class="bas-radio" role="radio" aria-checked="' + (filter.cat === c) + '" data-cat="' + c + '">' + c + "</button>").join("") +
    '</div></div><div><div class="bas-lbl">交付介质<span>可多选</span></div><div class="bas-chips">' +
    MEDIAS.map((m) => { const on = filter.media.has(m); return '<button type="button" class="bas-toggle" aria-pressed="' + on + '" data-med="' + m + '">' + (on ? "✓ " : "") + m + "</button>"; }).join("") +
    "</div></div>";
  bodyInner.querySelectorAll("[data-cat]").forEach((b) => b.addEventListener("click", () => { filter.cat = b.dataset.cat; render(); }));
  bodyInner.querySelectorAll("[data-med]").forEach((b) => b.addEventListener("click", () => { const m = b.dataset.med; if (filter.media.has(m)) filter.media.delete(m); else filter.media.add(m); render(); }));
}
function commitDrag(e) {
  gesture.mode = "drag";
  gesture.originY = e.clientY;
  gesture.startSheetY = st.y;
  sheet.classList.add("is-dragging");
  body.style.height = Math.max(80, st.hs[st.hs.length - 1] - st.headerH - st.footerH) + "px";
  samples.length = 0;
  pushSample(st.y, performance.now());
  try { sheet.setPointerCapture(e.pointerId); } catch (_) {}
}
sheet.addEventListener("pointerdown", (e) => {
  if (!st.open && !st.closing) return;
  if (e.button !== 0 && e.pointerType === "mouse") return;
  const inHead = Boolean(e.target.closest(".bas-header"));
  const inBody = Boolean(e.target.closest(".bas-body"));
  if (!inHead && !inBody) return;
  if (e.pointerType === "touch" && inBody) return;
  if (inHead && e.target.closest("button, a, input")) return;
  if (inBody && e.target.closest("input, textarea, select")) return;
  interruptAnim();
  gesture.active = true;
  gesture.ptr = e.pointerId;
  gesture.source = inHead ? "header" : "body";
  gesture.mode = "pending";
  gesture.startX = e.clientX;
  gesture.startY = e.clientY;
  gesture.startScrollTop = body.scrollTop;
  gesture.startSheetY = st.y;
  samples.length = 0;
  if (inHead) { try { sheet.setPointerCapture(e.pointerId); } catch (_) {} }
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp);
});
function onMove(e) {
  if (!gesture.active || e.pointerId !== gesture.ptr) return;
  const dx = e.clientX - gesture.startX;
  const dy = e.clientY - gesture.startY;
  const now = performance.now();
  if (gesture.mode === "pending") {
    if (Math.hypot(dx, dy) < 5) return;
    if (gesture.source === "header") {
      commitDrag(e);
    } else {
      if (Math.abs(dx) > Math.abs(dy) * 1.25) { gesture.mode = "native"; return; }
      const atMax = st.y <= st.minY + 2;
      const canScroll = body.scrollHeight > body.clientHeight + 2;
      if (dy < 0) {
        if (!atMax || !canScroll) commitDrag(e);
        else { gesture.mode = "native"; return; }
      } else {
        const inGrace = now - st.lastScrollAt < 120 && gesture.startScrollTop > 0;
        if (body.scrollTop > 2 || inGrace) { gesture.mode = "native"; return; }
        commitDrag(e);
      }
    }
  } else if (gesture.mode === "native") {
    if (dy > 8 && body.scrollTop <= 0 && now - st.lastScrollAt >= 120) commitDrag(e);
    else return;
  }
  if (gesture.mode === "drag") {
    const y = dampY(gesture.startSheetY + (e.clientY - gesture.originY));
    pushSample(y, now);
    applyY(y);
  }
}
function onUp(e) {
  if (!gesture.active || e.pointerId !== gesture.ptr) return;
  const wasDrag = gesture.mode === "drag";
  const vy = e.type === "pointercancel" ? 0 : computeVy(performance.now());
  gesture.active = false; gesture.ptr = null; gesture.mode = "idle";
  sheet.classList.remove("is-dragging");
  window.removeEventListener("pointermove", onMove);
  window.removeEventListener("pointerup", onUp);
  window.removeEventListener("pointercancel", onUp);
  try { if (sheet.hasPointerCapture(e.pointerId)) sheet.releasePointerCapture(e.pointerId); } catch (_) {}
  if (wasDrag) settleAfterDrag(vy);
}
body.addEventListener("scroll", () => { st.lastScrollAt = performance.now(); }, { passive: true });
function beginTouchDrag(originY, now) {
  touchG.mode = "drag"; touchG.originY = originY; touchG.startSheetY = st.y;
  sheet.classList.add("is-dragging");
  body.style.height = Math.max(80, st.hs[st.hs.length - 1] - st.headerH - st.footerH) + "px";
  samples.length = 0; pushSample(st.y, now);
}
body.addEventListener("touchstart", (e) => {
  if ((!st.open && !st.closing) || !e.changedTouches.length || e.target.closest("input, textarea, select")) return;
  interruptAnim();
  const t = e.changedTouches[0];
  touchG.active = true; touchG.id = t.identifier; touchG.mode = "pending";
  touchG.startX = t.clientX; touchG.startY = t.clientY; touchG.lastY = t.clientY;
  touchG.originY = t.clientY; touchG.startSheetY = st.y; samples.length = 0;
}, { passive: true });
body.addEventListener("touchmove", (e) => {
  if (!touchG.active) return;
  let t = null; for (let i = 0; i < e.touches.length; i += 1) { if (e.touches[i].identifier === touchG.id) { t = e.touches[i]; break; } }
  if (!t) return;
  const dx = t.clientX - touchG.startX, dy = t.clientY - touchG.startY, stepDy = t.clientY - touchG.lastY;
  touchG.lastY = t.clientY; const now = performance.now();
  if (touchG.mode === "pending") {
    if (Math.hypot(dx, dy) < 5) return;
    if (Math.abs(dx) > Math.abs(dy) * 1.25) { touchG.mode = "horizontal"; return; }
    const atMax = st.y <= st.minY + 2, canScroll = body.scrollHeight > body.clientHeight + 2;
    if ((dy < 0 && (!atMax || !canScroll)) || (dy > 0 && body.scrollTop <= 0)) beginTouchDrag(t.clientY, now);
    else touchG.mode = "scroll";
  }
  if (touchG.mode === "horizontal") return;
  if (e.cancelable) e.preventDefault();
  if (touchG.mode === "scroll") {
    const maxS = Math.max(0, body.scrollHeight - body.clientHeight);
    if (stepDy > 0) {
      if (body.scrollTop > 0) {
        const consumed = Math.min(body.scrollTop, stepDy);
        body.scrollTop = Math.max(0, body.scrollTop - consumed); st.lastScrollAt = now;
        const left = stepDy - consumed;
        if (left > 0 && body.scrollTop <= 0) beginTouchDrag(t.clientY - left, now);
      } else { beginTouchDrag(t.clientY - stepDy, now); }
    } else if (stepDy < 0) {
      body.scrollTop = Math.min(maxS, body.scrollTop - stepDy); st.lastScrollAt = now;
    }
  }
  if (touchG.mode === "drag") {
    const y = dampY(touchG.startSheetY + (t.clientY - touchG.originY));
    pushSample(y, now); applyY(y);
  }
}, { passive: false });
function endTouch(cancelled) {
  if (!touchG.active) return;
  const wasDrag = touchG.mode === "drag";
  const vy = cancelled ? 0 : computeVy(performance.now());
  touchG.active = false; touchG.id = null; touchG.mode = "idle";
  sheet.classList.remove("is-dragging");
  if (wasDrag) settleAfterDrag(vy);
}
body.addEventListener("touchend", () => endTouch(false), { passive: true });
body.addEventListener("touchcancel", () => endTouch(true), { passive: true });
sheet.addEventListener("click", (e) => { if (performance.now() < st.suppressClickUntil) { e.preventDefault(); e.stopPropagation(); } }, true);
if (grab) {
  grab.addEventListener("keydown", (e) => {
    if (!st.open || !["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const maxIdx = Math.max(0, st.ys.length - 1);
    if (e.key === "ArrowUp") { if (st.idx < maxIdx) snapTo(st.idx + 1, 0); }
    else if (e.key === "ArrowDown") { if (st.idx > 0) snapTo(st.idx - 1, 0); else if (IS_MODAL) closeSheet(0); }
    else if (e.key === "Home") { snapTo(0, 0); }
    else if (e.key === "End") { snapTo(maxIdx, 0); }
  });
}
trigger.addEventListener("click", () => (st.open ? closeSheet(0) : openSheet(0, false)));
closeBtn.addEventListener("click", () => closeSheet(0));
scrim.addEventListener("click", () => { if (IS_MODAL) closeSheet(0); });
if (resetBtn) resetBtn.addEventListener("click", () => { filter.cat = "全部"; filter.media.clear(); render(); });
if (cta) cta.addEventListener("click", () => { if (cta.textContent === "清空筛选") { filter.cat = "全部"; filter.media.clear(); render(); } else closeSheet(0); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && st.open) closeSheet(0); });
render();
openSheet(0, true);`;

      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildPreviewWorkbench(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildPreviewWorkbench(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildContextWorkbench(container, ctx);
    }
  });
})(window);
