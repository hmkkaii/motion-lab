/* Motion Lab Component — Command Palette (Production V3 · Phase 05A Wave 1A)
 * Reusable, zero-dependency command interface powered by external command schemas.
 * Features: bilingual EN/ZH fuzzy search & safe match highlighting, nested submenu
 * drill-down with directional slide, sync & async Promise execution feedback (spinner,
 * success toast, failure banner with Retry/Dismiss), Recent history tracking, ARIA
 * Combobox keyboard engine skipping disabled items, safe opt-in Cmd/Ctrl+K lifecycle,
 * and full Resource Lab in-context showcase.
 */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;

  let uidSeq = 0;

  /* ==========================================================================
   * 1. UNIFIED 16x16 ICON REGISTRY + SAFE CUSTOM SVG SANITIZER
   * ========================================================================== */
  const ICON_ATTRS =
    'width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const ICONS = {
    component: `<svg ${ICON_ATTRS}><rect x="2.25" y="2.75" width="11.5" height="10.5" rx="2"/><path d="M5.25 6.5h5.5M5.25 9.5h3.5"/></svg>`,
    motion: `<svg ${ICON_ATTRS}><path d="M2.5 11.5C5 11.5 5.8 4.5 8.2 4.5S11 11.5 13.5 11.5"/><circle cx="2.5" cy="11.5" r="1" fill="currentColor" stroke="none"/><circle cx="13.5" cy="11.5" r="1" fill="currentColor" stroke="none"/></svg>`,
    token: `<svg ${ICON_ATTRS}><circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11M2.5 8h11"/></svg>`,
    code: `<svg ${ICON_ATTRS}><path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5"/></svg>`,
    theme: `<svg ${ICON_ATTRS}><path d="M12.2 9.9A4.8 4.8 0 0 1 6.1 3.8a4.8 4.8 0 1 0 6.1 6.1Z"/></svg>`,
    search: `<svg ${ICON_ATTRS}><circle cx="7.2" cy="7.2" r="4.7"/><path d="M10.8 10.8L13.8 13.8"/></svg>`,
    export: `<svg ${ICON_ATTRS}><path d="M8 10V2.75M5.25 5.5L8 2.75L10.75 5.5"/><path d="M2.75 10.5v2a1.25 1.25 0 0 0 1.25 1.25h8a1.25 1.25 0 0 0 1.25-1.25v-2"/></svg>`,
    copy: `<svg ${ICON_ATTRS}><rect x="5.25" y="5.25" width="8" height="8" rx="1.5"/><path d="M3.25 10.75V4a1.25 1.25 0 0 1 1.25-1.25h6.75"/></svg>`,
    settings: `<svg ${ICON_ATTRS}><circle cx="8" cy="8" r="2.25"/><path d="M8 2.25v1.5M8 12.25v1.5M2.25 8h1.5M12.25 8h1.5M3.9 3.9l1.1 1.1M11 11l1.1 1.1M12.1 3.9L11 5M5 11l-1.1 1.1"/></svg>`,
    folder: `<svg ${ICON_ATTRS}><path d="M2.25 4.5A1.25 1.25 0 0 1 3.5 3.25h2.9l1.35 1.5h4.75a1.25 1.25 0 0 1 1.25 1.25v5.5a1.25 1.25 0 0 1-1.25 1.25h-9A1.25 1.25 0 0 1 2.25 11.5v-7Z"/></svg>`,
    zap: `<svg ${ICON_ATTRS}><path d="M8.75 2L3.5 9h4.25L7.25 14l5.25-7H8.25L8.75 2Z"/></svg>`,
    lock: `<svg ${ICON_ATTRS}><rect x="3.25" y="7.25" width="9.5" height="6.25" rx="1.5"/><path d="M5.5 7.25V5.25a2.5 2.5 0 0 1 5 0v2"/></svg>`,
    external: `<svg ${ICON_ATTRS}><path d="M9.5 2.75h3.75V6.5M13.25 2.75L7.5 8.5"/><path d="M11.5 9v3a1.25 1.25 0 0 1-1.25 1.25H4A1.25 1.25 0 0 1 2.75 12V5.75A1.25 1.25 0 0 1 4 4.5h3"/></svg>`,
    back: `<svg ${ICON_ATTRS}><path d="M10.5 3.5L6 8l4.5 4.5"/></svg>`,
    chevronRight: `<svg ${ICON_ATTRS}><path d="M6.25 3.75L10.5 8l-4.25 4.25"/></svg>`,
    check: `<svg ${ICON_ATTRS}><path d="M3.25 8.25L6.5 11.5L12.75 4.75"/></svg>`,
    alert: `<svg ${ICON_ATTRS}><circle cx="8" cy="8" r="5.5"/><path d="M8 5.25v3.25M8 10.75h.01"/></svg>`,
    close: `<svg ${ICON_ATTRS}><path d="M4.25 4.25l7.5 7.5M11.75 4.25l-7.5 7.5"/></svg>`,
    clock: `<svg ${ICON_ATTRS}><circle cx="8" cy="8" r="5.5"/><path d="M8 5v3.25l2.25 1.25"/></svg>`,
    spinner: `<svg class="cmd-spinner" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle cx="8" cy="8" r="5.5" stroke="currentColor" stroke-opacity="0.22" stroke-width="1.6"/><path d="M13.5 8a5.5 5.5 0 0 0-5.5-5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sanitizeSvg(raw) {
    const trimmed = String(raw || "").trim();
    if (!/^<svg[\s>]/i.test(trimmed)) return "";
    return trimmed
      .replace(/<\s*(script|foreignObject|iframe|object|embed)[^>]*>[\s\S]*?<\/\s*\1\s*>/gi, "")
      .replace(/<\s*(script|foreignObject|iframe|object|embed)[^>]*\/?>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
  }

  function resolveIcon(icon) {
    if (!icon) return ICONS.zap;
    if (ICONS[icon]) return ICONS[icon];
    if (typeof icon === "string" && icon.trim().startsWith("<svg")) {
      const safe = sanitizeSvg(icon);
      if (safe) return safe;
    }
    return ICONS.zap;
  }

  function renderKeycaps(shortcut) {
    if (!shortcut) return "";
    const parts = String(shortcut).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "";
    return `<span class="cmd-kbd-group" aria-hidden="true">${parts
      .map((part) => `<kbd class="cmd-kbd">${escapeHtml(part)}</kbd>`)
      .join("")}</span>`;
  }

  /* ==========================================================================
   * 2. BILINGUAL (EN / ZH) FUZZY SEARCH & SAFE MATCH HIGHLIGHTER
   * ========================================================================== */
  function isBoundaryChar(ch) {
    return !ch || /[\s\-_/.·:()[\],，。、]/.test(ch);
  }

  function scoreSingleToken(text, token, allowSubsequence) {
    if (!text || !token) return null;
    const chars = Array.from(String(text));
    const lowerChars = chars.map((c) => c.toLowerCase());
    const lowerStr = lowerChars.join("");
    const qChars = Array.from(token.toLowerCase());
    const qStr = qChars.join("");

    if (lowerStr === qStr) {
      return { score: 1000, indices: chars.map((_, idx) => idx) };
    }

    if (lowerStr.startsWith(qStr)) {
      const indices = [];
      for (let i = 0; i < qChars.length; i++) indices.push(i);
      return { score: 840 - Math.min(80, (chars.length - qChars.length) * 1.5), indices };
    }

    /* Substring match in code-point index space */
    const subLen = qChars.length;
    for (let start = 0; start <= lowerChars.length - subLen; start++) {
      let ok = true;
      for (let k = 0; k < subLen; k++) {
        if (lowerChars[start + k] !== qChars[k]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const indices = [];
        for (let k = 0; k < subLen; k++) indices.push(start + k);
        const atBoundary = start === 0 || isBoundaryChar(chars[start - 1]);
        const base = atBoundary ? 700 : 560;
        return { score: base - start * 2, indices };
      }
    }

    if (allowSubsequence === false || qChars.length < 2) return null;

    /* Tight ordered fuzzy subsequence across Unicode code points (name/acronym only) */
    const indices = [];
    let qi = 0;
    let consecutive = 0;
    let bonus = 0;
    let lastMatch = -1;
    let boundaryHits = 0;
    let maxRun = 0;
    for (let i = 0; i < lowerChars.length && qi < qChars.length; i++) {
      if (lowerChars[i] === qChars[qi]) {
        indices.push(i);
        if (lastMatch === i - 1) {
          consecutive += 1;
          if (consecutive > maxRun) maxRun = consecutive;
          bonus += 24 + consecutive * 6;
        } else {
          consecutive = 0;
        }
        if (i === 0 || isBoundaryChar(chars[i - 1])) {
          boundaryHits += 1;
          bonus += 28;
        }
        lastMatch = i;
        qi += 1;
      }
    }
    if (qi !== qChars.length) return null;

    const span = indices[indices.length - 1] - indices[0] + 1;
    const maxAllowedSpan = Math.min(qChars.length * 2 + 2, qChars.length + 5);
    /* Reject scattered noise across unrelated words unless it forms an acronym on word boundaries */
    const isAcronym = boundaryHits === qChars.length;
    if (!isAcronym && (span > maxAllowedSpan || (maxRun === 0 && boundaryHits < 2))) {
      return null;
    }

    const gapPenalty = Math.max(0, span - qChars.length) * 6;
    const score = Math.max(80, 260 + bonus - gapPenalty - indices[0] * 1.5);
    return { score, indices };
  }

  function matchCommand(cmd, tokens, parentTrail) {
    if (!tokens.length) {
      return { score: 1, nameIndices: [] };
    }
    const name = String(cmd.name || "");
    const desc = String(cmd.description || "");
    const group = String(cmd.group || "");
    const shortcut = String(cmd.shortcut || "");
    const keywords = Array.isArray(cmd.keywords) ? cmd.keywords : [];
    const trailStr = parentTrail ? parentTrail.join(" ") : "";

    let totalScore = 0;
    const nameIndexSet = new Set();

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      let best = 0;

      const nameRes = scoreSingleToken(name, tok, true);
      if (nameRes) {
        best = Math.max(best, nameRes.score * 1.05);
        nameRes.indices.forEach((idx) => nameIndexSet.add(idx));
      }

      for (let k = 0; k < keywords.length; k++) {
        const kwRes = scoreSingleToken(String(keywords[k] || ""), tok, false);
        if (kwRes) best = Math.max(best, kwRes.score * 0.88);
      }

      const descRes = scoreSingleToken(desc, tok, false);
      if (descRes) best = Math.max(best, descRes.score * 0.68);

      const groupRes = scoreSingleToken(group, tok, false);
      if (groupRes) best = Math.max(best, groupRes.score * 0.48);

      const scRes = scoreSingleToken(shortcut, tok, false);
      if (scRes) best = Math.max(best, scRes.score * 0.42);

      if (trailStr) {
        const trailRes = scoreSingleToken(trailStr, tok, false);
        if (trailRes) best = Math.max(best, trailRes.score * 0.45);
      }

      if (best <= 0) return null;
      totalScore += best;
    }

    return {
      score: totalScore / tokens.length,
      nameIndices: Array.from(nameIndexSet).sort((a, b) => a - b)
    };
  }

  function highlightNameHtml(name, indices) {
    const chars = Array.from(String(name || ""));
    if (!indices || !indices.length) return escapeHtml(name);
    const set = new Set(indices);
    let out = "";
    let inMark = false;
    for (let i = 0; i < chars.length; i++) {
      const hit = set.has(i);
      if (hit && !inMark) {
        out += '<mark class="cmd-hl">';
        inMark = true;
      } else if (!hit && inMark) {
        out += "</mark>";
        inMark = false;
      }
      out += escapeHtml(chars[i]);
    }
    if (inMark) out += "</mark>";
    return out;
  }

  function flattenCommands(list, trail, out) {
    const acc = out || [];
    (list || []).forEach((cmd) => {
      if (!cmd || !cmd.id) return;
      acc.push({ cmd, trail: trail || [] });
      if (Array.isArray(cmd.children) && cmd.children.length) {
        flattenCommands(cmd.children, (trail || []).concat(cmd.name || ""), acc);
      }
    });
    return acc;
  }

  function findCommandById(list, id) {
    for (let i = 0; i < (list || []).length; i++) {
      const cmd = list[i];
      if (!cmd) continue;
      if (cmd.id === id) return cmd;
      if (Array.isArray(cmd.children) && cmd.children.length) {
        const found = findCommandById(cmd.children, id);
        if (found) return found;
      }
    }
    return null;
  }

  function lockBodyScroll(lock) {
    if (typeof document === "undefined" || !document.body) return;
    const root = document.documentElement;
    const current = Number(root.dataset.mlCmdLocks || "0") || 0;
    if (lock) {
      if (current === 0) {
        root.dataset.mlCmdPrevOverflow = document.body.style.overflow || "";
        document.body.style.overflow = "hidden";
      }
      root.dataset.mlCmdLocks = String(current + 1);
    } else if (current > 0) {
      const next = current - 1;
      if (next === 0) {
        document.body.style.overflow = root.dataset.mlCmdPrevOverflow || "";
        delete root.dataset.mlCmdPrevOverflow;
        delete root.dataset.mlCmdLocks;
      } else {
        root.dataset.mlCmdLocks = String(next);
      }
    }
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  /* ==========================================================================
   * 3. CORE REUSABLE COMMAND PALETTE ENGINE (ZERO HARDCODED COMMANDS)
   * ========================================================================== */
  function createCommandPalette(rawOptions) {
    const opts = Object.assign(
      {
        mountTarget: null,
        mode: "modal",
        portalToBody: true,
        commands: [],
        placeholder: "Search commands or actions…",
        emptyTitle: "No matching commands",
        emptySubtitle: "Try searching by English or Chinese keyword, group, or shortcut.",
        recentGroupLabel: "Recent",
        labels: null,
        maxRecent: 3,
        initialRecent: [],
        enableGlobalShortcut: false,
        shortcutKey: "k",
        openDuration: 200,
        closeDuration: 140,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        closeOnSelect: true,
        ariaLabel: "Command palette",
        isReducedMotion: null,
        onOpen: null,
        onClose: null,
        onSelect: null,
        onError: null,
        onNavigate: null,
        onStateChange: null
      },
      rawOptions || {}
    );

    const labels = Object.assign(
      {
        clearSearch: "Clear search",
        retry: "Retry",
        dismiss: "Dismiss",
        locked: "locked",
        available: "available",
        ready: "ready",
        matchingPrefix: "Matching Commands",
        matchesInPrefix: "Matches in",
        matchingQuery: (q) => `matching “${q}”`,
        subCommand: (n) => `${n} sub-command${n === 1 ? "" : "s"}`,
        filterSubmenu: (name) => `Filter ${name}…`,
        backAriaLabel: "Back to parent menu",
        closeAriaLabel: "Close command palette",
        clearAriaLabel: "Clear search",
        selectHint: "Select",
        runHint: "Run",
        submenuHint: "Submenu",
        backHint: "Back"
      },
      opts.labels || {}
    );

    const uid = `ml-cmd-${++uidSeq}`;
    const isModal = opts.mode === "modal";
    const isScopedOverlay = isModal && !opts.portalToBody;
    let commands = Array.isArray(opts.commands) ? opts.commands.slice() : [];
    let recentIds = Array.isArray(opts.initialRecent)
      ? opts.initialRecent.filter((id) => Boolean(findCommandById(commands, id))).slice(0, opts.maxRecent)
      : [];

    let isOpenState = !isModal;
    let isClosing = false;
    let destroyed = false;
    let shortcutEnabled = false;
    let query = "";
    let navStack = [];
    let lastCompositionEndAt = 0;
    let flatItems = [];
    let activeIndex = -1;
    let isComposing = false;
    let lastTriggerEl = null;
    let hasBodyLock = false;

    let execSeq = 0;
    let runningCmdId = null;
    let bannerState = null; /* { kind: "running"|"success"|"error", message, detail, failedCmd } */
    let lastFeedbackText = "";
    let closeTimer = null;
    let focusTimer = null;
    let toastTimer = null;
    let slideTimer = null;
    let lastPointerX = -1;
    let lastPointerY = -1;

    /* Build DOM structure */
    const panel = document.createElement("div");
    panel.className = `ml-cmd${isModal ? "" : " is-inline"}`;
    panel.setAttribute("role", isModal ? "dialog" : "region");
    if (isModal) panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", opts.ariaLabel);

    panel.innerHTML = `
      <div class="cmd-head" data-cmd-head>
        <span class="cmd-head-icon" data-cmd-search-icon>${ICONS.search}</span>
        <div class="cmd-nav-trail" data-cmd-trail hidden></div>
        <input
          class="cmd-input"
          type="text"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="off"
          spellcheck="false"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded="true"
          aria-controls="${uid}-listbox"
          aria-label="${escapeHtml(opts.ariaLabel)} search"
          placeholder="${escapeHtml(opts.placeholder)}"
          data-cmd-input
        />
        <button type="button" class="cmd-clear-btn" data-cmd-clear aria-label="Clear search query" hidden>${ICONS.close}</button>
        <button type="button" class="cmd-esc-btn" data-cmd-esc aria-label="${isModal ? "Close command palette" : "Back or clear"}">
          <kbd class="cmd-kbd">Esc</kbd>
        </button>
      </div>
      <div class="cmd-status-banner" data-cmd-banner role="status" aria-live="polite" hidden></div>
      <div class="cmd-body" id="${uid}-listbox" role="listbox" aria-label="Available commands" data-cmd-body></div>
      <div class="cmd-foot" data-cmd-foot>
        <span class="cmd-foot-count" data-cmd-count></span>
        <div class="cmd-foot-hints" data-cmd-hints></div>
      </div>
    `;

    let overlay = null;
    if (isModal) {
      overlay = document.createElement("div");
      overlay.className = `ml-cmd-overlay${isScopedOverlay ? " is-scoped" : ""}`;
      overlay.setAttribute("aria-hidden", "true");
      overlay.appendChild(panel);
      const host = opts.portalToBody ? document.body : (opts.mountTarget || document.body);
      host.appendChild(overlay);
    } else if (opts.mountTarget) {
      opts.mountTarget.appendChild(panel);
    }

    /* Toast host for post-execution feedback */
    const toastWrap = document.createElement("div");
    toastWrap.className = `ml-cmd-toast-wrap${isScopedOverlay || !opts.portalToBody ? " is-scoped" : ""}`;
    toastWrap.setAttribute("aria-live", "polite");
    toastWrap.setAttribute("aria-atomic", "true");
    const toastHost = (isModal && opts.portalToBody)
      ? document.body
      : (opts.mountTarget || document.body);
    toastHost.appendChild(toastWrap);

    const elSearchIcon = panel.querySelector("[data-cmd-search-icon]");
    const elTrail = panel.querySelector("[data-cmd-trail]");
    const elInput = panel.querySelector("[data-cmd-input]");
    const elClearBtn = panel.querySelector("[data-cmd-clear]");
    const elEscBtn = panel.querySelector("[data-cmd-esc]");
    const elBanner = panel.querySelector("[data-cmd-banner]");
    const elBody = panel.querySelector("[data-cmd-body]");
    const elCount = panel.querySelector("[data-cmd-count]");
    const elHints = panel.querySelector("[data-cmd-hints]");

    function checkReducedMotion() {
      if (typeof opts.isReducedMotion === "function") return Boolean(opts.isReducedMotion());
      if (panel.closest && panel.closest(".ml-reduced-motion")) return true;
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function applyMotionVars() {
      const openDur = clampNum(opts.openDuration, 80, 420, 200);
      const closeDur = clampNum(opts.closeDuration, 60, 320, 140);
      const subDur = Math.max(120, Math.min(200, Math.round(openDur * 0.9)));
      const target = overlay || panel;
      target.style.setProperty("--cmd-open-dur", `${openDur}ms`);
      target.style.setProperty("--cmd-close-dur", `${closeDur}ms`);
      target.style.setProperty("--cmd-sub-dur", `${subDur}ms`);
      target.style.setProperty("--cmd-ease", String(opts.easing || "cubic-bezier(0.22, 1, 0.36, 1)"));
    }

    function emitState() {
      if (destroyed || typeof opts.onStateChange !== "function") return;
      try {
        opts.onStateChange(getState());
      } catch (_) {}
    }

    function getState() {
      const activeItem = activeIndex >= 0 && flatItems[activeIndex] ? flatItems[activeIndex].cmd : null;
      const availableCount = flatItems.filter((item) => !item.cmd.disabled).length;
      return {
        open: isOpenState,
        query,
        depth: navStack.length,
        breadcrumb: navStack.map((c) => c.name),
        activeId: activeItem ? activeItem.id : null,
        visibleCount: flatItems.length,
        availableCount,
        lockedCount: flatItems.length - availableCount,
        totalCount: commands.length,
        status: bannerState ? bannerState.kind : "idle",
        lastFeedback: lastFeedbackText,
        shortcutEnabled,
        recentIds: recentIds.slice()
      };
    }

    function showToast(kind, message, detail, retryCmd) {
      if (destroyed) return;
      if (toastTimer) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
      const isErr = kind === "error";
      const iconChar = isErr ? "✕" : "✓";
      toastWrap.innerHTML = `
        <div class="ml-cmd-toast${isErr ? " is-error" : ""}" role="${isErr ? "alert" : "status"}">
          <div class="ml-cmd-toast-left">
            <span class="ml-cmd-toast-icon" aria-hidden="true">${iconChar}</span>
            <span>${escapeHtml(message)}</span>
          </div>
          ${detail ? `<span class="ml-cmd-toast-detail">${escapeHtml(detail)}</span>` : ""}
          ${isErr && retryCmd ? `<button type="button" class="ml-cmd-toast-btn" data-toast-retry>Retry</button>` : ""}
        </div>
      `;
      const toastEl = toastWrap.firstElementChild;
      if (isErr && retryCmd) {
        const retryBtn = toastEl.querySelector("[data-toast-retry]");
        if (retryBtn) {
          retryBtn.addEventListener("click", () => {
            clearToast();
            if (isModal && !isOpenState) open(lastTriggerEl);
            executeCommand(retryCmd);
          });
        }
      }
      window.requestAnimationFrame(() => {
        if (toastEl) toastEl.classList.add("is-visible");
      });
      toastTimer = window.setTimeout(() => {
        clearToast();
      }, isErr ? 6000 : 3400);
    }

    function clearToast() {
      if (toastTimer) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
      toastWrap.innerHTML = "";
    }

    function renderBanner() {
      if (!bannerState) {
        elBanner.hidden = true;
        elBanner.className = "cmd-status-banner";
        elBanner.innerHTML = "";
        return;
      }
      elBanner.hidden = false;
      elBanner.className = `cmd-status-banner is-${bannerState.kind}`;
      elBanner.setAttribute("role", bannerState.kind === "error" ? "alert" : "status");

      const iconHtml =
        bannerState.kind === "running"
          ? ICONS.spinner
          : bannerState.kind === "error"
            ? ICONS.alert
            : ICONS.check;

      const actionsHtml =
        bannerState.kind === "error"
          ? `<div class="cmd-status-actions">
              ${bannerState.failedCmd ? `<button type="button" class="cmd-banner-btn" data-cmd-retry>${escapeHtml(labels.retry)}</button>` : ""}
              <button type="button" class="cmd-banner-btn" data-cmd-dismiss>${escapeHtml(labels.dismiss)}</button>
            </div>`
          : bannerState.kind === "success"
            ? `<div class="cmd-status-actions">
                ${bannerState.detail ? `<span class="cmd-status-detail">${escapeHtml(bannerState.detail)}</span>` : ""}
                <button type="button" class="cmd-banner-btn" data-cmd-dismiss>${escapeHtml(labels.dismiss)}</button>
              </div>`
            : "";

      elBanner.innerHTML = `
        <div class="cmd-status-left">
          <span class="cmd-row-icon" style="color:currentColor">${iconHtml}</span>
          <span class="cmd-status-text">${escapeHtml(bannerState.message)}</span>
        </div>
        ${actionsHtml}
      `;

      const retryBtn = elBanner.querySelector("[data-cmd-retry]");
      if (retryBtn && bannerState.failedCmd) {
        retryBtn.addEventListener("click", () => {
          const cmdToRetry = bannerState.failedCmd;
          executeCommand(cmdToRetry);
          elInput.focus();
        });
      }
      const dismissBtn = elBanner.querySelector("[data-cmd-dismiss]");
      if (dismissBtn) {
        dismissBtn.addEventListener("click", () => {
          bannerState = null;
          renderBanner();
          elInput.focus();
          emitState();
        });
      }
    }

    function computeSections() {
      const trimmed = query.trim();
      const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
      const currentParent = navStack.length ? navStack[navStack.length - 1] : null;
      const scopeList = currentParent
        ? (Array.isArray(currentParent.children) ? currentParent.children : [])
        : commands;

      /* Case A: Empty query */
      if (!tokens.length) {
        const sections = [];
        const usedInRecent = new Set();

        if (!currentParent && recentIds.length && opts.maxRecent > 0) {
          const recentItems = [];
          recentIds.forEach((rid) => {
            const found = findCommandById(commands, rid);
            if (found && !found.disabled) {
              recentItems.push({ cmd: found, nameIndices: [], trailSubtitle: "" });
              usedInRecent.add(found.id);
            }
          });
          if (recentItems.length) {
            sections.push({ label: opts.recentGroupLabel, items: recentItems });
          }
        }

        const groupMap = new Map();
        const groupOrder = [];
        scopeList.forEach((cmd) => {
          if (!cmd || !cmd.id) return;
          if (!currentParent && usedInRecent.has(cmd.id)) return;
          const g = cmd.group || (currentParent ? currentParent.name : "Commands");
          if (!groupMap.has(g)) {
            groupMap.set(g, []);
            groupOrder.push(g);
          }
          groupMap.get(g).push({ cmd, nameIndices: [], trailSubtitle: "" });
        });

        groupOrder.forEach((g) => {
          sections.push({ label: g, items: groupMap.get(g) });
        });
        return sections;
      }

      /* Case B: Active search query (fuzzy EN + ZH across scope; at root, also matches nested children) */
      const candidates = currentParent
        ? scopeList.map((cmd) => ({ cmd, trail: [] }))
        : flattenCommands(scopeList, []);

      const scored = [];
      candidates.forEach(({ cmd, trail }) => {
        const match = matchCommand(cmd, tokens, trail);
        if (!match) return;
        scored.push({
          cmd,
          score: match.score + (cmd.disabled ? -200 : 0),
          nameIndices: match.nameIndices,
          trailSubtitle: trail.length ? trail.join(" › ") : ""
        });
      });

      scored.sort((a, b) => b.score - a.score);
      if (!scored.length) return [];

      const enabledCount = scored.filter((item) => !item.cmd.disabled).length;
      const lockedCount = scored.length - enabledCount;
      const countPart = lockedCount > 0 ? `${enabledCount} · ${lockedCount} ${labels.locked}` : `${enabledCount}`;
      const label = currentParent
        ? `${labels.matchesInPrefix} ${currentParent.name} (${countPart})`
        : `${labels.matchingPrefix} (${countPart})`;
      return [{ label, items: scored }];
    }

    function triggerSlideAnimation(direction) {
      if (checkReducedMotion()) return;
      elBody.classList.remove("is-slide-forward", "is-slide-back");
      if (slideTimer) {
        window.clearTimeout(slideTimer);
        slideTimer = null;
      }
      /* Force reflow so repeated transitions restart cleanly */
      void elBody.offsetWidth;
      const cls = direction === "forward" ? "is-slide-forward" : "is-slide-back";
      elBody.classList.add(cls);
      slideTimer = window.setTimeout(() => {
        elBody.classList.remove("is-slide-forward", "is-slide-back");
        slideTimer = null;
      }, 220);
    }

    function updateHeaderAndFooter() {
      const depth = navStack.length;
      const currentParent = depth ? navStack[depth - 1] : null;

      if (depth > 0) {
        elSearchIcon.hidden = true;
        elTrail.hidden = false;
        const crumbLabel = navStack.map((c) => c.name.replace(/[…]+$/, "")).join(" › ");
        elTrail.innerHTML = `
          <button type="button" class="cmd-back-btn" data-cmd-back aria-label="${escapeHtml(labels.backAriaLabel)}">
            ${ICONS.back}
            <span class="cmd-crumb-text">${escapeHtml(crumbLabel)}</span>
          </button>
        `;
        const backBtn = elTrail.querySelector("[data-cmd-back]");
        if (backBtn) {
          backBtn.addEventListener("click", () => {
            popSubmenu();
            elInput.focus();
          });
        }
        elInput.placeholder =
          (currentParent && currentParent.submenuPlaceholder) ||
          labels.filterSubmenu(currentParent.name.replace(/[…]+$/, ""));
        elEscBtn.setAttribute("aria-label", labels.backAriaLabel);
      } else {
        elSearchIcon.hidden = false;
        elTrail.hidden = true;
        elTrail.innerHTML = "";
        elInput.placeholder = opts.placeholder;
        elEscBtn.setAttribute("aria-label", isModal ? labels.closeAriaLabel : labels.clearAriaLabel);
      }

      elClearBtn.hidden = query.length === 0;
      elInput.setAttribute("aria-expanded", flatItems.length > 0 ? "true" : "false");

      const enabledCount = flatItems.filter((item) => !item.cmd.disabled).length;
      const lockedCount = flatItems.length - enabledCount;
      const lockSuffix = lockedCount > 0 ? ` · ${lockedCount} ${labels.locked}` : "";
      if (depth > 0) {
        elCount.textContent = `${labels.subCommand(enabledCount)}${lockSuffix}`;
        elHints.innerHTML = `
          <span class="cmd-hint"><kbd class="cmd-kbd">↑</kbd><kbd class="cmd-kbd">↓</kbd> ${escapeHtml(labels.selectHint)}</span>
          <span class="cmd-hint"><kbd class="cmd-kbd">↵</kbd> ${escapeHtml(labels.runHint)}</span>
          <span class="cmd-hint"><kbd class="cmd-kbd">Esc</kbd> ${escapeHtml(labels.backHint)}</span>
        `;
      } else {
        const qTrim = query.trim();
        const suffix = qTrim ? labels.matchingQuery(qTrim) : labels.ready;
        elCount.textContent = lockedCount > 0
          ? `${enabledCount} ${labels.available} · ${lockedCount} ${labels.locked}${qTrim ? ` · ${suffix}` : ""}`
          : `${enabledCount} ${labels.available} · ${suffix}`;
        elHints.innerHTML = `
          <span class="cmd-hint"><kbd class="cmd-kbd">↑</kbd><kbd class="cmd-kbd">↓</kbd> ${escapeHtml(labels.selectHint)}</span>
          <span class="cmd-hint"><kbd class="cmd-kbd">↵</kbd> ${escapeHtml(labels.runHint)}</span>
          <span class="cmd-hint"><kbd class="cmd-kbd">→</kbd> ${escapeHtml(labels.submenuHint)}</span>
        `;
      }
    }

    function findFirstEnabledIndex() {
      for (let i = 0; i < flatItems.length; i++) {
        if (!flatItems[i].cmd.disabled) return i;
      }
      return -1;
    }

    function updateBodyScrollEdge() {
      if (!elBody) return;
      elBody.classList.toggle("is-scrolled-top", elBody.scrollTop > 2);
    }

    function syncActiveRowDom(scrollIntoView) {
      const rows = elBody.querySelectorAll("[data-cmd-index]");
      rows.forEach((row) => {
        const idx = Number(row.getAttribute("data-cmd-index"));
        const isAct = idx === activeIndex;
        row.classList.toggle("is-active", isAct);
        row.setAttribute("aria-selected", isAct ? "true" : "false");
        if (isAct && scrollIntoView) {
          /* Scroll strictly inside elBody so outer page never jumps and banner stays cleanly separated */
          const rowTop = row.offsetTop;
          const rowBottom = rowTop + row.offsetHeight;
          const viewTop = elBody.scrollTop;
          const viewBottom = viewTop + elBody.clientHeight;
          if (rowTop < viewTop + 6) {
            elBody.scrollTop = Math.max(0, rowTop - 6);
          } else if (rowBottom > viewBottom - 6) {
            elBody.scrollTop = rowBottom - elBody.clientHeight + 6;
          }
        }
      });
      updateBodyScrollEdge();

      if (activeIndex >= 0 && flatItems[activeIndex]) {
        elInput.setAttribute("aria-activedescendant", `${uid}-opt-${activeIndex}`);
      } else {
        elInput.removeAttribute("aria-activedescendant");
      }
    }

    function renderList(preserveActiveId, scrollActiveIntoView) {
      const sections = computeSections();
      flatItems = [];

      if (!sections.length) {
        activeIndex = -1;
        elInput.removeAttribute("aria-activedescendant");
        const qDisplay = query.trim();
        const emptyHeading = qDisplay
          ? `${opts.emptyTitle} for “${qDisplay}”`
          : opts.emptyTitle;
        elBody.innerHTML = `
          <div class="cmd-empty" role="status">
            <div class="cmd-empty-icon">${ICONS.search}</div>
            <div class="cmd-empty-title">${escapeHtml(emptyHeading)}</div>
            <div class="cmd-empty-sub">${escapeHtml(opts.emptySubtitle)}</div>
            ${qDisplay ? `<button type="button" class="cmd-empty-btn" data-cmd-empty-clear>${escapeHtml(labels.clearSearch)}</button>` : ""}
          </div>
        `;
        const clearEmptyBtn = elBody.querySelector("[data-cmd-empty-clear]");
        if (clearEmptyBtn) {
          clearEmptyBtn.addEventListener("mousedown", (e) => {
            e.preventDefault();
          });
          clearEmptyBtn.addEventListener("click", () => {
            setQuery("");
            try {
              elInput.focus({ preventScroll: true });
            } catch (_) {
              elInput.focus();
            }
          });
        }
        updateHeaderAndFooter();
        emitState();
        return;
      }

      let html = "";
      let idxCounter = 0;

      sections.forEach((sec, sIdx) => {
        const groupId = `${uid}-grp-${sIdx}`;
        html += `<div class="cmd-group" id="${groupId}" role="presentation">${escapeHtml(sec.label)}</div>`;
        sec.items.forEach((entry) => {
          const itemIdx = idxCounter++;
          const cmd = entry.cmd;
          flatItems.push(entry);

          const hasChildren = Array.isArray(cmd.children) && cmd.children.length > 0;
          const isDisabled = Boolean(cmd.disabled);
          const isRunning = runningCmdId === cmd.id;
          const subText = entry.trailSubtitle
            ? (cmd.description ? `${entry.trailSubtitle} · ${cmd.description}` : entry.trailSubtitle)
            : (cmd.description || (hasChildren ? "Submenu" : ""));

          const rightParts = [];
          if (isRunning) {
            rightParts.push(`<span class="cmd-row-icon">${ICONS.spinner}</span>`);
          } else if (isDisabled) {
            rightParts.push(`<span class="cmd-row-tag">${escapeHtml(cmd.disabledReason || "Disabled")}</span>`);
          } else {
            if (cmd.shortcut) rightParts.push(renderKeycaps(cmd.shortcut));
            if (hasChildren) rightParts.push(`<span class="cmd-row-chevron">${ICONS.chevronRight}</span>`);
          }

          html += `
            <div
              class="cmd-row${isDisabled ? " is-disabled" : ""}"
              id="${uid}-opt-${itemIdx}"
              role="option"
              aria-selected="false"
              ${isDisabled ? 'aria-disabled="true"' : ""}
              data-cmd-index="${itemIdx}"
            >
              <div class="cmd-row-left">
                <span class="cmd-row-icon">${resolveIcon(cmd.icon || (isDisabled ? "lock" : hasChildren ? "folder" : "zap"))}</span>
                <div class="cmd-row-copy">
                  <span class="cmd-row-name">${highlightNameHtml(cmd.name, entry.nameIndices)}</span>
                  ${subText ? `<span class="cmd-row-sub">${escapeHtml(subText)}</span>` : ""}
                </div>
              </div>
              <div class="cmd-row-right">${rightParts.join("")}</div>
            </div>
          `;
        });
      });

      elBody.innerHTML = html;

      /* Select preserved active command if still enabled, else first enabled item */
      let nextIdx = -1;
      if (preserveActiveId) {
        nextIdx = flatItems.findIndex(
          (item) => item.cmd.id === preserveActiveId && !item.cmd.disabled
        );
      }
      if (nextIdx === -1) nextIdx = findFirstEnabledIndex();
      activeIndex = nextIdx;

      syncActiveRowDom(Boolean(scrollActiveIntoView));
      updateHeaderAndFooter();
      emitState();
    }

    function moveActive(delta) {
      if (!flatItems.length) return;
      const len = flatItems.length;
      let cursor = activeIndex;
      for (let step = 0; step < len; step++) {
        cursor = cursor < 0 ? (delta > 0 ? 0 : len - 1) : (cursor + delta + len) % len;
        if (!flatItems[cursor].cmd.disabled) {
          activeIndex = cursor;
          syncActiveRowDom(true);
          emitState();
          return;
        }
      }
    }

    function recordRecent(cmd) {
      if (!cmd || !cmd.id || opts.maxRecent <= 0) return;
      recentIds = [cmd.id].concat(recentIds.filter((id) => id !== cmd.id)).slice(0, opts.maxRecent);
    }

    function enterSubmenu(cmd) {
      if (!cmd || !Array.isArray(cmd.children) || !cmd.children.length) return;
      navStack.push(cmd);
      query = "";
      elInput.value = "";
      bannerState = null;
      renderBanner();
      renderList();
      triggerSlideAnimation("forward");
      if (typeof opts.onNavigate === "function") opts.onNavigate(navStack.slice());
    }

    function popSubmenu() {
      if (!navStack.length) return false;
      const popped = navStack.pop();
      query = "";
      elInput.value = "";
      bannerState = null;
      renderBanner();
      renderList(popped && popped.id);
      triggerSlideAnimation("back");
      if (typeof opts.onNavigate === "function") opts.onNavigate(navStack.slice());
      return true;
    }

    function handleExecSuccess(cmd, rawResult) {
      let msg = `Executed “${cmd.name}”`;
      let detail = "";
      if (typeof rawResult === "string" && rawResult.trim()) {
        msg = rawResult.trim();
      } else if (rawResult && typeof rawResult === "object") {
        if (rawResult.message) msg = String(rawResult.message);
        if (rawResult.detail) detail = String(rawResult.detail);
      } else if (cmd.feedback) {
        msg = String(cmd.feedback);
      }

      runningCmdId = null;
      lastFeedbackText = msg;
      recordRecent(cmd);

      if (typeof opts.onSelect === "function") {
        try {
          opts.onSelect(cmd, { message: msg, detail });
        } catch (_) {}
      }

      if (isModal && opts.closeOnSelect && cmd.keepOpen !== true) {
        bannerState = null;
        renderBanner();
        close();
        showToast("success", msg, detail);
      } else {
        bannerState = { kind: "success", message: msg, detail, failedCmd: null };
        renderBanner();
        renderList(cmd.id);
      }
      emitState();
    }

    function handleExecError(cmd, err) {
      const rawMsg =
        err && typeof err === "object" && err.message
          ? String(err.message)
          : String(err || "Command execution failed");
      runningCmdId = null;
      lastFeedbackText = `Error: ${rawMsg}`;
      bannerState = {
        kind: "error",
        message: rawMsg,
        detail: "",
        failedCmd: cmd
      };
      renderBanner();
      renderList(cmd.id, true);
      if (typeof opts.onError === "function") {
        try {
          opts.onError(err, cmd);
        } catch (_) {}
      }
      if (!isOpenState && isModal) {
        showToast("error", rawMsg, "", cmd);
      }
      emitState();
    }

    function executeCommand(cmd) {
      if (!cmd || cmd.disabled) return;
      if (Array.isArray(cmd.children) && cmd.children.length) {
        enterSubmenu(cmd);
        return;
      }

      const mySeq = ++execSeq;
      const execApi = {
        close,
        open,
        popSubmenu,
        setQuery,
        getRecent
      };

      if (typeof cmd.onSelect !== "function") {
        handleExecSuccess(cmd, cmd.feedback || `Selected “${cmd.name}”`);
        return;
      }

      let result;
      try {
        result = cmd.onSelect(cmd, execApi);
      } catch (syncErr) {
        handleExecError(cmd, syncErr);
        return;
      }

      if (result && typeof result.then === "function") {
        runningCmdId = cmd.id;
        bannerState = {
          kind: "running",
          message: `Running “${cmd.name}”…`,
          detail: "",
          failedCmd: null
        };
        renderBanner();
        renderList(cmd.id);

        result.then(
          (resolved) => {
            if (destroyed || mySeq !== execSeq) return;
            handleExecSuccess(cmd, resolved);
          },
          (rejected) => {
            if (destroyed || mySeq !== execSeq) return;
            handleExecError(cmd, rejected);
          }
        );
      } else {
        handleExecSuccess(cmd, result);
      }
    }

    /* ========================================================================
     * Event Handlers
     * ======================================================================== */
    function onInput() {
      query = elInput.value;
      if (bannerState && bannerState.kind !== "running") {
        bannerState = null;
        renderBanner();
      }
      renderList();
    }

    function onCompositionStart() {
      isComposing = true;
    }

    function onCompositionEnd() {
      isComposing = false;
      lastCompositionEndAt = Date.now();
      onInput();
    }

    function onInputKeyDown(e) {
      if (isComposing || e.isComposing || e.keyCode === 229 || (Date.now() - lastCompositionEndAt < 40)) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        moveActive(1);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        moveActive(-1);
        return;
      }
      if (e.key === "Home" && (elInput.value.length === 0 || e.ctrlKey)) {
        const first = findFirstEnabledIndex();
        if (first !== -1) {
          e.preventDefault();
          activeIndex = first;
          syncActiveRowDom(true);
          emitState();
        }
        return;
      }
      if (e.key === "End" && (elInput.value.length === 0 || e.ctrlKey)) {
        for (let i = flatItems.length - 1; i >= 0; i--) {
          if (!flatItems[i].cmd.disabled) {
            e.preventDefault();
            activeIndex = i;
            syncActiveRowDom(true);
            emitState();
            break;
          }
        }
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (activeIndex >= 0 && flatItems[activeIndex]) {
          executeCommand(flatItems[activeIndex].cmd);
        }
        return;
      }
      if (e.key === "ArrowRight") {
        const atEnd =
          elInput.value.length === 0 ||
          (elInput.selectionStart === elInput.value.length && elInput.selectionEnd === elInput.value.length);
        if (atEnd && activeIndex >= 0 && flatItems[activeIndex]) {
          const item = flatItems[activeIndex].cmd;
          if (!item.disabled && Array.isArray(item.children) && item.children.length) {
            e.preventDefault();
            enterSubmenu(item);
          }
        }
        return;
      }
      if (e.key === "Backspace" && elInput.value.length === 0 && navStack.length > 0) {
        e.preventDefault();
        popSubmenu();
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        if (navStack.length > 0) {
          popSubmenu();
        } else if (isModal) {
          close();
        } else if (query.length > 0) {
          setQuery("");
        } else if (bannerState) {
          bannerState = null;
          renderBanner();
          emitState();
        }
      }
    }

    function onPanelKeyDown(e) {
      if (!isModal || !isOpenState) return;
      if (e.key === "Escape" && e.target !== elInput) {
        e.preventDefault();
        e.stopPropagation();
        if (navStack.length > 0) {
          popSubmenu();
          elInput.focus();
        } else {
          close();
        }
        return;
      }
      /* Keep Tab focus cleanly trapped inside the open dialog */
      if (e.key === "Tab") {
        const focusables = Array.from(
          panel.querySelectorAll(
            'input:not([disabled]), button:not([disabled]):not([hidden]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    function onBodyMouseDown(e) {
      const row = e.target.closest("[data-cmd-index]");
      if (row) {
        /* Keep focus in combobox input when clicking a row */
        e.preventDefault();
      }
    }

    function onBodyClick(e) {
      const row = e.target.closest("[data-cmd-index]");
      if (!row) return;
      const idx = Number(row.getAttribute("data-cmd-index"));
      const entry = flatItems[idx];
      if (!entry || entry.cmd.disabled) return;
      activeIndex = idx;
      syncActiveRowDom(false);
      executeCommand(entry.cmd);
    }

    function onBodyPointerMove(e) {
      if (e.clientX === lastPointerX && e.clientY === lastPointerY) return;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      const row = e.target.closest("[data-cmd-index]");
      if (!row) return;
      const idx = Number(row.getAttribute("data-cmd-index"));
      if (idx === activeIndex) return;
      const entry = flatItems[idx];
      if (!entry || entry.cmd.disabled) return;
      activeIndex = idx;
      syncActiveRowDom(false);
    }

    function onClearClick() {
      setQuery("");
      elInput.focus();
    }

    function onEscClick() {
      if (navStack.length > 0) {
        popSubmenu();
        elInput.focus();
      } else if (isModal) {
        close();
      } else {
        setQuery("");
        elInput.focus();
      }
    }

    function onOverlayMouseDown(e) {
      if (e.target === overlay) {
        close();
      }
    }

    function onGlobalKeyDown(e) {
      if (destroyed || !shortcutEnabled) return;
      if (e.isComposing || e.keyCode === 229) return;
      const key = String(opts.shortcutKey || "k").toLowerCase();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && String(e.key || "").toLowerCase() === key) {
        e.preventDefault();
        toggle(document.activeElement);
      }
    }

    elInput.addEventListener("input", onInput);
    elInput.addEventListener("compositionstart", onCompositionStart);
    elInput.addEventListener("compositionend", onCompositionEnd);
    elInput.addEventListener("keydown", onInputKeyDown);
    panel.addEventListener("keydown", onPanelKeyDown);
    elBody.addEventListener("mousedown", onBodyMouseDown);
    elBody.addEventListener("click", onBodyClick);
    elBody.addEventListener("pointermove", onBodyPointerMove);
    elBody.addEventListener("scroll", updateBodyScrollEdge, { passive: true });
    elClearBtn.addEventListener("click", onClearClick);
    elEscBtn.addEventListener("click", onEscClick);
    if (overlay) {
      overlay.addEventListener("mousedown", onOverlayMouseDown);
    }

    /* ========================================================================
     * Public Lifecycle & Control Methods
     * ======================================================================== */
    function open(triggerEl) {
      if (destroyed) return;
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }
      if (focusTimer) {
        window.clearTimeout(focusTimer);
        focusTimer = null;
      }
      isClosing = false;

      if (triggerEl && typeof triggerEl.focus === "function") {
        lastTriggerEl = triggerEl;
      } else if (
        document.activeElement &&
        document.activeElement !== document.body &&
        !panel.contains(document.activeElement)
      ) {
        lastTriggerEl = document.activeElement;
      }

      if (isModal && overlay) {
        const wasOpen = isOpenState;
        isOpenState = true;
        applyMotionVars();
        renderList();
        overlay.setAttribute("aria-hidden", "false");
        if (opts.portalToBody && !hasBodyLock) {
          lockBodyScroll(true);
          hasBodyLock = true;
        }
        /* Sync explicit [data-ml-theme] scope onto portaled overlay & toast host if present */
        if (opts.portalToBody && opts.mountTarget && typeof opts.mountTarget.closest === "function") {
          const scopedThemeEl = opts.mountTarget.closest("[data-ml-theme]");
          if (scopedThemeEl) {
            const scopedTheme = scopedThemeEl.getAttribute("data-ml-theme");
            if (scopedTheme) {
              overlay.setAttribute("data-ml-theme", scopedTheme);
              toastWrap.setAttribute("data-ml-theme", scopedTheme);
            }
          } else {
            overlay.removeAttribute("data-ml-theme");
            toastWrap.removeAttribute("data-ml-theme");
          }
        }
        /* Next frame ensures opacity/transform transition plays cleanly */
        window.requestAnimationFrame(() => {
          if (!destroyed && isOpenState && overlay) {
            overlay.classList.add("is-open");
          }
        });
        focusTimer = window.setTimeout(() => {
          if (!destroyed && isOpenState) {
            try { elInput.focus({ preventScroll: true }); } catch (_) { elInput.focus(); }
            elInput.select();
          }
        }, 16);
        if (!wasOpen && typeof opts.onOpen === "function") opts.onOpen();
      } else {
        isOpenState = true;
        try { elInput.focus({ preventScroll: true }); } catch (_) { elInput.focus(); }
      }
      emitState();
    }

    function close(closeOpts) {
      if (destroyed || !isModal || !overlay) return;
      if (!isOpenState && !isClosing) return;
      const shouldRestoreFocus = !(closeOpts && closeOpts.restoreFocus === false);

      if (focusTimer) {
        window.clearTimeout(focusTimer);
        focusTimer = null;
      }
      if (closeTimer) {
        window.clearTimeout(closeTimer);
        closeTimer = null;
      }

      isOpenState = false;
      isClosing = true;
      applyMotionVars();
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");

      if (hasBodyLock) {
        lockBodyScroll(false);
        hasBodyLock = false;
      }

      const targetToFocus = lastTriggerEl;
      if (shouldRestoreFocus && targetToFocus && typeof targetToFocus.focus === "function" && document.contains(targetToFocus)) {
        try { targetToFocus.focus({ preventScroll: true }); } catch (_) { targetToFocus.focus(); }
      }

      const dur = checkReducedMotion() ? 0 : clampNum(opts.closeDuration, 60, 320, 140);
      closeTimer = window.setTimeout(() => {
        isClosing = false;
        closeTimer = null;
        if (!destroyed && !isOpenState) {
          query = "";
          elInput.value = "";
          navStack = [];
          bannerState = null;
          runningCmdId = null;
          renderBanner();
          renderList();
        }
      }, dur + 20);

      if (typeof opts.onClose === "function") opts.onClose();
      emitState();
    }

    function toggle(triggerEl) {
      if (isModal) {
        if (isOpenState) close();
        else open(triggerEl);
      } else {
        elInput.focus();
      }
    }

    function enableShortcut() {
      if (destroyed || shortcutEnabled) return;
      shortcutEnabled = true;
      document.addEventListener("keydown", onGlobalKeyDown);
      emitState();
    }

    function disableShortcut() {
      if (!shortcutEnabled) return;
      shortcutEnabled = false;
      document.removeEventListener("keydown", onGlobalKeyDown);
      emitState();
    }

    function setCommands(nextCommands) {
      commands = Array.isArray(nextCommands) ? nextCommands.slice() : [];
      recentIds = recentIds.filter((id) => Boolean(findCommandById(commands, id))).slice(0, opts.maxRecent);
      /* Re-validate navStack against new command tree */
      const nextStack = [];
      let level = commands;
      for (let i = 0; i < navStack.length; i++) {
        const match = level.find((c) => c && c.id === navStack[i].id && Array.isArray(c.children));
        if (!match) break;
        nextStack.push(match);
        level = match.children;
      }
      navStack = nextStack;
      renderList();
    }

    function setQuery(nextQuery) {
      query = String(nextQuery == null ? "" : nextQuery);
      elInput.value = query;
      renderList();
    }

    function enterSubmenuById(cmdId) {
      const target = findCommandById(commands, cmdId);
      if (target && Array.isArray(target.children) && target.children.length) {
        navStack = [target];
        query = "";
        elInput.value = "";
        bannerState = null;
        renderBanner();
        renderList();
        return true;
      }
      return false;
    }

    function resetNavigation() {
      navStack = [];
      query = "";
      elInput.value = "";
      bannerState = null;
      runningCmdId = null;
      execSeq += 1;
      renderBanner();
      renderList();
    }

    function setOptions(patch) {
      if (!patch || typeof patch !== "object") return;
      Object.assign(opts, patch);
      applyMotionVars();
      if (typeof patch.enableGlobalShortcut === "boolean") {
        if (patch.enableGlobalShortcut) enableShortcut();
        else disableShortcut();
      }
    }

    function getRecent() {
      return recentIds.slice();
    }

    function setRecent(ids) {
      recentIds = Array.isArray(ids)
        ? ids.filter((id) => Boolean(findCommandById(commands, id))).slice(0, opts.maxRecent)
        : [];
      renderList();
    }

    function clearRecent() {
      recentIds = [];
      renderList();
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      disableShortcut();
      if (closeTimer) window.clearTimeout(closeTimer);
      if (focusTimer) window.clearTimeout(focusTimer);
      if (toastTimer) window.clearTimeout(toastTimer);
      if (slideTimer) window.clearTimeout(slideTimer);
      if (hasBodyLock) {
        lockBodyScroll(false);
        hasBodyLock = false;
      }
      elInput.removeEventListener("input", onInput);
      elInput.removeEventListener("compositionstart", onCompositionStart);
      elInput.removeEventListener("compositionend", onCompositionEnd);
      elInput.removeEventListener("keydown", onInputKeyDown);
      panel.removeEventListener("keydown", onPanelKeyDown);
      elBody.removeEventListener("mousedown", onBodyMouseDown);
      elBody.removeEventListener("click", onBodyClick);
      elBody.removeEventListener("pointermove", onBodyPointerMove);
      elBody.removeEventListener("scroll", updateBodyScrollEdge);
      elClearBtn.removeEventListener("click", onClearClick);
      elEscBtn.removeEventListener("click", onEscClick);
      if (overlay) {
        overlay.removeEventListener("mousedown", onOverlayMouseDown);
        overlay.remove();
      } else {
        panel.remove();
      }
      toastWrap.remove();
    }

    /* Initial setup */
    applyMotionVars();
    renderList();
    if (opts.enableGlobalShortcut) {
      enableShortcut();
    }

    return {
      panel,
      overlay,
      input: elInput,
      open,
      close,
      toggle,
      isOpen: () => isOpenState,
      enableShortcut,
      disableShortcut,
      isShortcutEnabled: () => shortcutEnabled,
      setCommands,
      setQuery,
      enterSubmenuById,
      popSubmenu,
      resetNavigation,
      setOptions,
      getRecent,
      setRecent,
      clearRecent,
      getState,
      showToast,
      destroy
    };
  }

  /* Expose reusable engine cleanly for external / host usage */
  window.MotionLabCommandPalette = {
    create: createCommandPalette,
    createCommandPalette,
    ICONS
  };

  /* ==========================================================================
   * 4. RESOURCE LAB DEMO COMMAND DATA (PASSED EXTERNALLY INTO ENGINE)
   * ========================================================================== */
  const RESOURCE_CARDS = [
    {
      id: "res-ai-composer",
      title: "AI Composer",
      category: "Production Components",
      meta: "Production · AI Chat & Coding",
      icon: "component",
      shortcut: "↵",
      keywords: ["ai", "composer", "chat", "input", "组件", "输入框", "对话"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><rect x="4" y="4" width="108" height="34" rx="7" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.2"/><rect x="12" y="12" width="52" height="5" rx="2.5" fill="currentColor" fill-opacity="0.26"/><rect x="12" y="23" width="24" height="7" rx="3.5" fill="#2257f2" fill-opacity="0.28"/><rect x="90" y="22" width="14" height="9" rx="3" fill="currentColor" fill-opacity="0.62"/></svg>'
    },
    {
      id: "res-atlas-gallery",
      title: "Atlas Gallery",
      category: "Production Components",
      meta: "Production · Shared Element FLIP",
      icon: "folder",
      shortcut: "G A",
      keywords: ["atlas", "gallery", "cards", "flip", "组件", "画册", "卡片"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><rect x="8" y="6" width="28" height="30" rx="4" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.22"/><rect x="44" y="6" width="28" height="30" rx="4" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.22"/><rect x="80" y="6" width="28" height="30" rx="4" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.22"/></svg>'
    },
    {
      id: "res-luma-control",
      title: "Luma Control",
      category: "Production Components",
      meta: "Creative · Optical Dimmer",
      icon: "zap",
      shortcut: "G L",
      keywords: ["luma", "dimmer", "slider", "light", "组件", "亮度", "光学"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><rect x="10" y="12" width="96" height="18" rx="9" fill="currentColor" fill-opacity="0.12"/><rect x="10" y="12" width="64" height="18" rx="9" fill="#d97706" fill-opacity="0.6"/></svg>'
    },
    {
      id: "res-sliding-tabs",
      title: "Measured Sliding Tabs",
      category: "Motion Studies",
      meta: "Motion Study · Navigation",
      icon: "motion",
      shortcut: "G M",
      keywords: ["tabs", "motion", "navigation", "study", "动效", "标签", "导航"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><rect x="12" y="12" width="92" height="18" rx="6" fill="currentColor" fill-opacity="0.12"/><rect x="15" y="15" width="32" height="12" rx="4" fill="currentColor" fill-opacity="0.34"/></svg>'
    },
    {
      id: "res-design-tokens",
      title: "Design System Tokens",
      category: "Design Tokens",
      meta: "Foundations · 249 semantic tokens",
      icon: "token",
      shortcut: "G T",
      keywords: ["tokens", "css", "variables", "colors", "令牌", "主题", "变量"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><circle cx="32" cy="21" r="8.5" fill="currentColor" fill-opacity="0.65"/><circle cx="58" cy="21" r="8.5" fill="#2257f2" fill-opacity="0.85"/><circle cx="84" cy="21" r="8.5" fill="#0d9468" fill-opacity="0.82"/></svg>'
    },
    {
      id: "res-relay-triage",
      title: "Relay Issue Triage",
      category: "Productivity",
      meta: "Production · Keyboard Triage",
      icon: "settings",
      shortcut: "G R",
      keywords: ["relay", "triage", "issues", "queue", "任务", "生产力", "键盘"],
      thumbSvg:
        '<svg width="116" height="42" viewBox="0 0 116 42" aria-hidden="true"><rect x="8" y="6" width="100" height="30" rx="6" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.2"/><rect x="16" y="13" width="44" height="5" rx="2.5" fill="currentColor" fill-opacity="0.32"/><rect x="16" y="23" width="76" height="4" rx="2" fill="currentColor" fill-opacity="0.16"/></svg>'
    }
  ];

  function buildResourceLabCommands(handlers) {
    const h = handlers || {};
    let failAttempt = 0;

    return [
      {
        id: "open-ai-composer",
        name: "AI Composer",
        description: "Component · AI Product",
        icon: "component",
        group: "Resources",
        keywords: ["ai", "composer", "chat", "组件", "输入框", "对话"],
        shortcut: "↵",
        onSelect: () => {
          if (h.onSelectResource) h.onSelectResource("res-ai-composer");
          return { message: "Opened AI Composer preview", detail: "Component" };
        }
      },
      {
        id: "open-atlas-gallery",
        name: "Atlas Gallery",
        description: "Component · Cards & FLIP",
        icon: "folder",
        group: "Resources",
        keywords: ["atlas", "gallery", "flip", "组件", "画册"],
        shortcut: "G A",
        onSelect: () => {
          if (h.onSelectResource) h.onSelectResource("res-atlas-gallery");
          return { message: "Opened Atlas Gallery", detail: "FLIP" };
        }
      },
      {
        id: "open-sliding-tabs",
        name: "Measured Sliding Tabs",
        description: "Motion Study · Navigation",
        icon: "motion",
        group: "Resources",
        keywords: ["tabs", "motion", "navigation", "动效", "标签"],
        shortcut: "G M",
        onSelect: () => {
          if (h.onSelectResource) h.onSelectResource("res-sliding-tabs");
          return { message: "Opened Measured Sliding Tabs", detail: "250ms" };
        }
      },
      {
        id: "open-design-tokens",
        name: "Design System Tokens",
        description: "249 semantic tokens",
        icon: "token",
        group: "Resources",
        keywords: ["tokens", "css", "variables", "令牌", "变量"],
        shortcut: "G T",
        onSelect: () => {
          if (h.onSelectResource) h.onSelectResource("res-design-tokens");
          return { message: "Opened Design System Tokens", detail: "249 vars" };
        }
      },
      {
        id: "export-code",
        name: "Export Standalone Code…",
        description: "HTML, Tokens & Prompt",
        icon: "code",
        group: "Actions",
        keywords: ["export", "html", "bundle", "copy", "导出", "代码", "下载"],
        shortcut: "⌘E",
        submenuPlaceholder: "Filter export format…",
        children: [
          {
            id: "export-full-html",
            name: "Full Standalone HTML / CSS / JS",
            description: "Zero external dependencies",
            icon: "export",
            group: "Export Formats",
            keywords: ["html", "standalone", "bundle", "导出", "完整代码"],
            shortcut: "↵",
            onSelect: () =>
              new Promise((resolve) => {
                window.setTimeout(() => {
                  resolve({ message: "Copied Standalone HTML bundle", detail: "0 deps" });
                }, 420);
              })
          },
          {
            id: "export-css-tokens",
            name: "Copy Semantic CSS Tokens",
            description: "Light & Dark custom properties",
            icon: "token",
            group: "Export Formats",
            keywords: ["tokens", "css", "variables", "令牌", "复制"],
            shortcut: "T",
            onSelect: () => ({ message: "Copied 249 semantic CSS tokens", detail: "Light + Dark" })
          },
          {
            id: "export-ai-prompt",
            name: "Copy AI Integration Prompt",
            description: "Synced to live Playground params",
            icon: "copy",
            group: "Export Formats",
            keywords: ["prompt", "ai", "mcp", "提示词", "复制"],
            shortcut: "P",
            onSelect: () => ({ message: "Copied AI Integration Prompt", detail: "Ready" })
          }
        ]
      },
      {
        id: "toggle-theme",
        name: "Switch Theme (Light / Dark)",
        description: "Toggle color appearance",
        icon: "theme",
        group: "Actions",
        keywords: ["theme", "dark", "light", "appearance", "深色", "浅色", "主题", "切换"],
        shortcut: "⌘⇧L",
        onSelect: () => {
          const next = h.onToggleTheme ? h.onToggleTheme() : "toggled";
          return { message: `Switched theme to ${next}`, detail: "Theme" };
        }
      },
      {
        id: "sync-registry-async",
        name: "Sync Registry Index (Async)",
        description: "Simulated remote check",
        icon: "zap",
        group: "Actions",
        keywords: ["sync", "async", "registry", "refresh", "同步", "刷新"],
        shortcut: "⌘S",
        onSelect: () =>
          new Promise((resolve) => {
            window.setTimeout(() => {
              resolve({ message: "Registry index synced cleanly", detail: "14 blocks" });
            }, 560);
          })
      },
      {
        id: "test-async-error",
        name: "Validate Remote Endpoint (Error Demo)",
        description: "Fails first, succeeds on Retry",
        icon: "external",
        group: "Actions",
        keywords: ["error", "retry", "network", "fail", "失败", "重试", "报错"],
        onSelect: () =>
          new Promise((resolve, reject) => {
            failAttempt += 1;
            const currentAttempt = failAttempt;
            window.setTimeout(() => {
              if (currentAttempt % 2 === 1) {
                reject(new Error("Sync failed: network timeout (click Retry to recover)"));
              } else {
                resolve({ message: "Remote endpoint recovered on retry", detail: "200 OK" });
              }
            }, 460);
          })
      },
      {
        id: "reset-prod-tokens",
        name: "Reset Production Tokens",
        description: "Protected in read-only mode",
        icon: "lock",
        group: "Actions",
        keywords: ["reset", "tokens", "danger", "locked", "重置", "令牌", "禁用"],
        disabled: true,
        disabledReason: "Locked"
      }
    ];
  }

  /* ==========================================================================
   * 5. MOTION LAB COMPONENT REGISTRATION
   * ========================================================================== */
  if (!reg) return;

  reg.register({
    id: "command-palette",
    title: "Command Palette",
    category: "Navigation",
    sourceFile: "assets/js/components/command-palette.js",
    tagline: "Zero-dependency command palette with bilingual EN/ZH fuzzy search, nested submenu drill-down, async success/error feedback, Recent history, ARIA combobox keyboard navigation, and opt-in Cmd/Ctrl+K lifecycle.",
    triggers: "⌘K / Ctrl+K · ↑ ↓ · Enter · → Submenu · Backspace / Esc · Bilingual fuzzy search",
    tokens: "--ml-dur-quick: 150ms; --ml-dur-base: 250ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --ml-r-12; --ml-r-8;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "openDuration", label: "Open Duration", type: "range", min: 140, max: 280, step: 20, unit: "ms", value: 200 },
      { key: "closeDuration", label: "Close Duration", type: "range", min: 100, max: 200, step: 20, unit: "ms", value: 140 },
      {
        key: "globalShortcut",
        label: "Global ⌘K",
        type: "select",
        value: "enabled",
        options: [
          { value: "enabled", label: "⌘K / Ctrl+K Enabled" },
          { value: "disabled", label: "Disabled (Trigger Only)" }
        ]
      },
      {
        key: "initialView",
        label: "Initial View",
        type: "select",
        value: "root",
        options: [
          { value: "root", label: "Root Command List" },
          { value: "submenu", label: "Nested Submenu (Export ›)" },
          { value: "empty", label: "Empty Search Result" }
        ]
      },
      { key: "easing", label: "Motion Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designDependencies: {
      primitives: [
        "ARIA Combobox search input (role='combobox' + aria-activedescendant) bound to role='listbox' and role='option'",
        "Modal dialog focus trap with accurate trigger focus restoration on Esc or backdrop dismiss",
        "Unified 16x16 stroke-currentColor icon registry with safe custom inline SVG support"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-full",
        "--ml-ease-smooth-out",
        "--ml-ease-out",
        "--ml-color-border-strong",
        "--ml-color-focus",
        "--ml-color-success",
        "--ml-z-dialog",
        "--ml-z-toast"
      ],
      localTokens: [
        "Surface & Rim: --cmd-surface / --cmd-surface-foot / --cmd-border / --cmd-rim / --cmd-shadow / --cmd-scrim",
        "Typography & Selection: --cmd-ink / --cmd-ink-secondary / --cmd-ink-muted / --cmd-row-active / --cmd-accent",
        "Airy Keycaps: --cmd-kbd-bg / --cmd-kbd-border / --cmd-kbd-ink",
        "Async Feedback & Motion: --cmd-success-bg / --cmd-error-bg / --cmd-open-dur / --cmd-close-dur / --cmd-sub-dur / --cmd-ease"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + ARIA Combobox pattern)"
      ]
    },
    designNotes: {
      problem: "Power users in dense apps need instant keyboard access to navigation, search, and multi-step actions without losing scroll position, fighting sluggish animations, or having global shortcuts leak across unrelated views.",
      states: [
        "Root Command List — Displays dynamically maintained Recent commands above grouped resources and actions with unified 16px icons and right-aligned airy keycaps.",
        "Bilingual Fuzzy Search — Matches English and Chinese queries across names, keywords, descriptions, and nested children with XSS-safe highlight marks.",
        "Nested Submenu Drill-Down — Enters child commands via Enter, ArrowRight, or click, showing a clickable back breadcrumb (← Export Code ›) and returning via Backspace or Esc.",
        "Disabled Guard & Empty Recovery — Clearly dims locked commands and skips them during keyboard traversal; empty queries offer one-click Clear search without losing input focus.",
        "Async Execution & Failure Recovery — Displays an inline spinner for Promise-returning commands, confirming success via toast/banner or surfacing errors with Retry and Dismiss controls."
      ],
      motionPrinciple: "Asymmetric spatial motion opens the modal in 200ms (opacity + translateY(-6px) scale(0.97) to 1) and exits faster in 140ms so dismissal feels instantaneous. Submenu switches use a subtle 12px directional slide (180ms), while arrow-key traversal updates selection synchronously in 0ms with zero input blocking.",
      useWhen: [
        "Developer tools, resource libraries, AI workspaces, SaaS dashboards, and productivity apps with 10+ navigable destinations or repeatable actions."
      ],
      avoidWhen: [
        "Simple marketing landing pages or forms with only 2-3 primary actions where visible buttons communicate faster."
      ],
      decisions: [
        "Decoupled core engine (createCommandPalette) completely from demo data so any host product passes its own external commands array.",
        "Softened keycap chrome and used a restrained active row fill with a crisp 2.5px left accent bar so scanning stays effortless in both Light and Dark themes.",
        "Protected global Cmd/Ctrl+K behind explicit opt-in config and runtime enableShortcut/disableShortcut/destroy lifecycle methods, preventing hijacks in multi-card galleries.",
        "Replaced foggy backdrop blur with a calm translucent scrim plus crisp 1px rim and elevation shadow."
      ],
      accessibility: [
        "Input remains focused at all times using role='combobox', aria-expanded, aria-controls, and synchronized aria-activedescendant pointing to the active role='option'.",
        "Strict IME composition guard (compositionstart/end + e.isComposing + keyCode 229) prevents accidental execution while composing Chinese or Japanese input.",
        "Escape steps back one level inside submenus and closes the dialog at root while restoring focus accurately to the element that triggered open.",
        "Full prefers-reduced-motion: reduce and .ml-reduced-motion support collapses transitions without losing visual state clarity; group headings and descriptions clear WCAG AA >= 4.5:1."
      ]
    },
    integrationGuide: {
      summary: "Instantiate window.MotionLabCommandPalette.create(config) (alias: createCommandPalette) with any external commands array, optional nested children, bilingual keywords, and sync or Promise-returning onSelect handlers.",
      configSchema: [
        "commands (Array, required) — External command objects with id, name, description, icon, group, keywords, shortcut, disabled, children, and onSelect",
        "mode ('modal' | 'inline') — Choose global/scoped modal overlay or inline embedded palette",
        "enableGlobalShortcut (boolean, default false) — Explicit opt-in for Cmd/Ctrl+K listener",
        "maxRecent (number, default 3) — Number of recently executed commands pinned to Recent group",
        "openDuration / closeDuration / easing — Motion timing tokens synced to CSS custom properties"
      ],
      events: [
        "onOpen() — Fired when modal opens and input receives focus",
        "onClose() — Fired when modal closes and focus restores to trigger",
        "onSelect(cmd, result) — Fired after sync or async command resolves",
        "onError(error, cmd) — Fired when sync throw or async rejection occurs",
        "onNavigate(stack) — Fired when entering or popping nested submenus",
        "onStateChange(snapshot) — Fired on query, active row, or lifecycle changes"
      ],
      lifecycle: [
        "open(triggerEl) / close() / toggle(triggerEl) — Imperative modal control with focus restoration",
        "enableShortcut() / disableShortcut() — Toggle document Cmd/Ctrl+K binding safely at runtime",
        "setCommands(nextCommands) — Hot-swap external command dataset at runtime",
        "getRecent() / clearRecent() — Inspect or reset recent command history",
        "destroy() — Removes all listeners, clears timers, releases scroll lock, and detaches owned DOM"
      ],
      hostSnippet: "const palette = window.MotionLabCommandPalette.create({\n  \"commands\": myProductCommands,\n  \"enableGlobalShortcut\": true,\n  \"maxRecent\": 3\n});\ntriggerBtn.addEventListener(\"click\", () => palette.open(triggerBtn));\n// Teardown cleanly on route unmount:\n// palette.destroy();"
    },
    getExportCode(p) {
      const openDur = clampNum(p.openDuration, 140, 280, 200);
      const closeDur = clampNum(p.closeDuration, 100, 200, 140);
      const shortcutOn = String(p.globalShortcut || "enabled") !== "disabled";
      const initView = String(p.initialView || "root");
      const easing = String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="demo-page" id="cmd-demo-app" data-theme="light">
  <header class="demo-bar">
    <div>
      <h1 class="demo-title">Command Palette</h1>
      <p class="demo-sub">Zero-dependency standalone build · External commands schema · Bilingual EN/ZH fuzzy search</p>
    </div>
    <div class="demo-actions">
      <button type="button" class="demo-btn is-primary" id="btn-open-palette">
        <span>Open Palette</span>
        <kbd class="cmd-kbd">⌘K</kbd>
      </button>
      <button type="button" class="demo-btn" id="btn-toggle-shortcut" aria-pressed="${shortcutOn ? "true" : "false"}">
        Global ⌘K: ${shortcutOn ? "On" : "Off"}
      </button>
      <button type="button" class="demo-btn" id="btn-toggle-theme">Dark Mode</button>
    </div>
  </header>

  <section class="demo-stage">
    <div id="inline-palette-host"></div>
  </section>

  <footer class="demo-log" id="demo-log" aria-live="polite">
    Ready · Try searching "tok", "导出", or "深色", press → on Export to open submenu, or trigger Error Demo + Retry.
  </footer>
</div>`;

      const css = `/* Standalone Command Palette (Zero External Dependencies) */
:root {
  --cmd-font-sans: Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", "Segoe UI", sans-serif;
  --cmd-font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --cmd-open-dur: ${openDur}ms;
  --cmd-close-dur: ${closeDur}ms;
  --cmd-sub-dur: ${Math.max(120, Math.min(200, Math.round(openDur * 0.9)))}ms;
  --cmd-ease: ${easing};
  --cmd-surface: #ffffff;
  --cmd-surface-foot: #fafbfc;
  --cmd-border: rgba(20, 22, 26, 0.13);
  --cmd-border-subtle: rgba(20, 22, 26, 0.08);
  --cmd-rim: inset 0 1px 0 rgba(255, 255, 255, 0.92);
  --cmd-shadow: 0 20px 44px -16px rgba(15, 18, 26, 0.18), 0 4px 12px -2px rgba(15, 18, 26, 0.07);
  --cmd-scrim: rgba(15, 18, 26, 0.22);
  --cmd-ink: #14161a;
  --cmd-ink-secondary: #2f3542;
  --cmd-ink-muted: #535b6b;
  --cmd-placeholder: #626b7c;
  --cmd-icon: #535b6b;
  --cmd-row-active: rgba(20, 22, 26, 0.055);
  --cmd-row-hover: rgba(20, 22, 26, 0.032);
  --cmd-accent: #1d4ed8;
  --cmd-accent-soft: rgba(29, 78, 216, 0.085);
  --cmd-accent-border: rgba(29, 78, 216, 0.22);
  --cmd-kbd-bg: rgba(20, 22, 26, 0.045);
  --cmd-kbd-border: rgba(20, 22, 26, 0.09);
  --cmd-kbd-ink: #474f5e;
  --cmd-success-bg: #eefaf4;
  --cmd-success-border: rgba(10, 124, 86, 0.24);
  --cmd-success-ink: #0a6e4c;
  --cmd-error-bg: #fef2f2;
  --cmd-error-border: rgba(200, 30, 30, 0.24);
  --cmd-error-ink: #b91c1c;
  --cmd-toast-bg: #14161a;
  --cmd-toast-ink: #f8fafc;
}
[data-theme="dark"] {
  --cmd-surface: #161920;
  --cmd-surface-foot: #12151b;
  --cmd-border: rgba(255, 255, 255, 0.12);
  --cmd-border-subtle: rgba(255, 255, 255, 0.08);
  --cmd-rim: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  --cmd-shadow: 0 24px 56px -14px rgba(0, 0, 0, 0.72), 0 4px 14px rgba(0, 0, 0, 0.45);
  --cmd-scrim: rgba(0, 0, 0, 0.56);
  --cmd-ink: #f3f5f9;
  --cmd-ink-secondary: #cfd5e2;
  --cmd-ink-muted: #9da6b8;
  --cmd-placeholder: #9099ac;
  --cmd-icon: #9da6b8;
  --cmd-row-active: rgba(255, 255, 255, 0.08);
  --cmd-row-hover: rgba(255, 255, 255, 0.045);
  --cmd-accent: #7aa0ff;
  --cmd-accent-soft: rgba(122, 160, 255, 0.14);
  --cmd-accent-border: rgba(122, 160, 255, 0.30);
  --cmd-kbd-bg: rgba(255, 255, 255, 0.06);
  --cmd-kbd-border: rgba(255, 255, 255, 0.10);
  --cmd-kbd-ink: #b4bccd;
  --cmd-success-bg: rgba(52, 211, 153, 0.12);
  --cmd-success-border: rgba(52, 211, 153, 0.28);
  --cmd-success-ink: #6ee7b7;
  --cmd-error-bg: rgba(248, 113, 113, 0.12);
  --cmd-error-border: rgba(248, 113, 113, 0.30);
  --cmd-error-ink: #fca5a5;
  --cmd-toast-bg: #222733;
  --cmd-toast-ink: #f3f5f9;
}
body { transition: background-color 160ms ease, color 160ms ease; }
body[data-theme="dark"] { background: #0e1014; color: #f3f5f9; }
.demo-page { width: min(620px, 100%); display: flex; flex-direction: column; gap: 16px; font-family: var(--cmd-font-sans); color: var(--cmd-ink); }
.demo-bar { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.demo-title { margin: 0; font-size: 18px; font-weight: 600; letter-spacing: -0.02em; }
.demo-sub { margin: 4px 0 0; font-size: 12.5px; color: var(--cmd-ink-muted); }
.demo-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.demo-btn { appearance: none; display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--cmd-border); background: var(--cmd-surface); color: var(--cmd-ink); font: 500 12.5px/1 var(--cmd-font-sans); cursor: pointer; transition: background-color 140ms ease, border-color 140ms ease; }
.demo-btn:hover { background: var(--cmd-row-hover); }
.demo-btn.is-primary { border-color: var(--cmd-accent-border); }
.demo-stage { width: 100%; display: flex; justify-content: center; }
.demo-log { padding: 10px 12px; border-radius: 10px; border: 1px solid var(--cmd-border-subtle); background: var(--cmd-surface); color: var(--cmd-ink-muted); font-family: var(--cmd-font-mono); font-size: 11.5px; line-height: 1.45; }
.ml-cmd-overlay { position: fixed; inset: 0; z-index: 80; display: flex; align-items: flex-start; justify-content: center; padding: min(12vh, 84px) 12px 24px; background: var(--cmd-scrim); opacity: 0; pointer-events: none; visibility: hidden; transition: opacity var(--cmd-close-dur) cubic-bezier(0, 0, 0.2, 1), visibility var(--cmd-close-dur) cubic-bezier(0, 0, 0.2, 1); }
.ml-cmd-overlay.is-open { opacity: 1; pointer-events: auto; visibility: visible; transition: opacity var(--cmd-open-dur) var(--cmd-ease), visibility 0ms linear; }
.ml-cmd-overlay .ml-cmd { opacity: 0; transform: translateY(-6px) scale(0.97); transition: opacity var(--cmd-close-dur) cubic-bezier(0, 0, 0.2, 1), transform var(--cmd-close-dur) cubic-bezier(0, 0, 0.2, 1); }
.ml-cmd-overlay.is-open .ml-cmd { opacity: 1; transform: translateY(0) scale(1); transition: opacity var(--cmd-open-dur) var(--cmd-ease), transform var(--cmd-open-dur) var(--cmd-ease); }
.ml-cmd { width: min(540px, 100%); background: var(--cmd-surface); color: var(--cmd-ink); border: 1px solid var(--cmd-border); border-radius: 14px; box-shadow: var(--cmd-rim), var(--cmd-shadow); display: flex; flex-direction: column; overflow: hidden; }
.cmd-head { display: flex; align-items: center; gap: 9px; min-height: 48px; padding: 10px 14px; border-bottom: 1px solid var(--cmd-border-subtle); }
.cmd-head-icon, .cmd-row-icon { width: 16px; height: 16px; color: var(--cmd-icon); flex: none; display: grid; place-items: center; }
.cmd-head-icon svg, .cmd-row-icon svg { width: 16px; height: 16px; display: block; }
.cmd-nav-trail { display: inline-flex; align-items: center; flex: none; max-width: 52%; }
.cmd-back-btn { appearance: none; display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 8px 0 6px; border-radius: 6px; border: 1px solid var(--cmd-accent-border); background: var(--cmd-accent-soft); color: var(--cmd-accent); font: 600 12px/1 var(--cmd-font-sans); cursor: pointer; white-space: nowrap; transition: background-color 140ms ease, border-color 140ms ease; }
.cmd-back-btn:hover { background: var(--cmd-row-active); }
.cmd-back-btn svg { width: 13px; height: 13px; }
.cmd-input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: 400 14px/1.4 var(--cmd-font-sans); color: var(--cmd-ink); }
.cmd-input::placeholder { color: var(--cmd-placeholder); }
.cmd-head-icon[hidden], .cmd-nav-trail[hidden], .cmd-clear-btn[hidden], .cmd-status-banner[hidden] { display: none !important; }
.cmd-clear-btn, .cmd-esc-btn { appearance: none; border: 0; background: transparent; padding: 0; cursor: pointer; color: var(--cmd-ink-muted); display: inline-flex; align-items: center; justify-content: center; }
.cmd-clear-btn { width: 22px; height: 22px; border-radius: 6px; transition: background-color 120ms ease, color 120ms ease; }
.cmd-clear-btn:hover { background: var(--cmd-row-active); color: var(--cmd-ink); }
.cmd-clear-btn svg { width: 13px; height: 13px; }
.cmd-kbd-group { display: inline-flex; align-items: center; gap: 3px; }
.cmd-kbd { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 5px; font: 500 11px/1 var(--cmd-font-mono); color: var(--cmd-kbd-ink); background: var(--cmd-kbd-bg); border: 1px solid var(--cmd-kbd-border); border-radius: 5px; white-space: nowrap; }
.cmd-status-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 14px; border-bottom: 1px solid var(--cmd-border-subtle); font-size: 12.5px; }
.cmd-status-banner[hidden] { display: none; }
.cmd-status-banner.is-running { background: var(--cmd-accent-soft); color: var(--cmd-accent); }
.cmd-status-banner.is-success { background: var(--cmd-success-bg); color: var(--cmd-success-ink); }
.cmd-status-banner.is-error { background: var(--cmd-error-bg); color: var(--cmd-error-ink); }
.cmd-status-left, .cmd-status-actions { display: inline-flex; align-items: center; gap: 7px; }
.cmd-banner-btn { appearance: none; height: 24px; padding: 0 8px; border-radius: 6px; border: 1px solid currentColor; background: transparent; color: inherit; font: 600 11.5px/1 var(--cmd-font-sans); cursor: pointer; }
.cmd-spinner { width: 14px; height: 14px; animation: cmdSpin 760ms linear infinite; }
@keyframes cmdSpin { to { transform: rotate(360deg); } }
.cmd-body { padding: 6px 8px 8px; max-height: 316px; overflow-y: auto; display: flex; flex-direction: column; gap: 2px; }
.cmd-body.is-slide-forward { animation: cmdSlideFwd var(--cmd-sub-dur) var(--cmd-ease); }
.cmd-body.is-slide-back { animation: cmdSlideBack var(--cmd-sub-dur) var(--cmd-ease); }
@keyframes cmdSlideFwd { from { opacity: 0.55; transform: translateX(12px); } to { opacity: 1; transform: translateX(0); } }
@keyframes cmdSlideBack { from { opacity: 0.55; transform: translateX(-12px); } to { opacity: 1; transform: translateX(0); } }
.cmd-group { font-size: 11.5px; font-weight: 600; color: var(--cmd-ink-muted); padding: 7px 10px 4px; }
.cmd-row { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 38px; padding: 7px 10px 7px 12px; border-radius: 8px; font-size: 13px; color: var(--cmd-ink-secondary); cursor: pointer; transition: background-color 130ms ease, color 130ms ease; }
.cmd-row::before { content: ""; position: absolute; left: 3px; top: 7px; bottom: 7px; width: 2.5px; border-radius: 2px; background: transparent; transition: background-color 130ms ease; }
.cmd-row:hover:not(.is-disabled):not(.is-active) { background: var(--cmd-row-hover); color: var(--cmd-ink); }
.cmd-row.is-active { background: var(--cmd-row-active); color: var(--cmd-ink); }
.cmd-row.is-active::before { background: var(--cmd-accent); }
.cmd-row.is-active .cmd-row-name { font-weight: 500; }
.cmd-row.is-disabled { opacity: 0.48; cursor: not-allowed; }
.cmd-row-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
.cmd-row-copy { display: flex; align-items: baseline; gap: 8px; min-width: 0; flex: 1; }
.cmd-row-name { flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmd-row-sub { font-size: 12px; color: var(--cmd-ink-muted); flex: 1 999 0; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cmd-row-right { display: inline-flex; align-items: center; gap: 6px; flex: none; }
.cmd-row-chevron { width: 14px; height: 14px; color: var(--cmd-ink-muted); display: grid; place-items: center; }
.cmd-row-chevron svg { width: 14px; height: 14px; }
.cmd-row-tag { font-size: 11px; color: var(--cmd-ink-muted); }
mark.cmd-hl { background: transparent; color: var(--cmd-accent); font-weight: 600; }
.cmd-empty { padding: 28px 20px; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 7px; }
.cmd-empty-icon { width: 34px; height: 34px; border-radius: 10px; border: 1px solid var(--cmd-border-subtle); display: grid; place-items: center; color: var(--cmd-ink-muted); }
.cmd-empty-title { font-size: 13.5px; font-weight: 600; }
.cmd-empty-sub { font-size: 12.5px; color: var(--cmd-ink-muted); }
.cmd-empty-btn { appearance: none; margin-top: 4px; height: 30px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--cmd-border); background: var(--cmd-surface); color: var(--cmd-ink); font: 500 12px/1 var(--cmd-font-sans); cursor: pointer; }
.cmd-foot { padding: 8px 14px; background: var(--cmd-surface-foot); border-top: 1px solid var(--cmd-border-subtle); display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 11.5px; color: var(--cmd-ink-muted); }
.cmd-foot-hints { display: inline-flex; align-items: center; gap: 10px; }
.cmd-hint { display: inline-flex; align-items: center; gap: 4px; }
.ml-cmd-toast-wrap { position: fixed; right: 18px; bottom: 18px; z-index: 100; max-width: min(390px, calc(100vw - 24px)); pointer-events: none; }
.ml-cmd-toast { pointer-events: auto; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 13px; border-radius: 10px; background: var(--cmd-toast-bg); color: var(--cmd-toast-ink); font-size: 12.5px; font-weight: 500; box-shadow: 0 12px 30px -10px rgba(0, 0, 0, 0.36); opacity: 0; transform: translateY(8px); transition: opacity 160ms ease, transform 160ms ease; }
.ml-cmd-toast.is-visible { opacity: 1; transform: translateY(0); }
.ml-cmd-toast-left { display: flex; align-items: center; gap: 8px; }
.ml-cmd-toast-icon { color: #6ee7b7; font-weight: 700; }
.ml-cmd-toast.is-error .ml-cmd-toast-icon { color: #fca5a5; }
.ml-cmd-toast-detail { font-family: var(--cmd-font-mono); font-size: 11px; color: #93c5fd; }
@media (max-width: 640px) {
  .ml-cmd { width: calc(100vw - 24px); max-width: 100%; }
  .cmd-body { max-height: 298px; }
  .cmd-row { min-height: 44px; padding: 9px 10px 9px 12px; }
  .cmd-row-sub, .cmd-foot-hints, .cmd-row-right .cmd-kbd-group { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .ml-cmd-overlay, .ml-cmd, .ml-cmd *, .ml-cmd-toast { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
}`;

      const js = `(function () {
  "use strict";
  const ICONS = ${JSON.stringify(ICONS)};
  const esc = (s) => String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const sanitizeSvg = (raw) => {
    const t = String(raw || "").trim();
    if (!/^<svg[\\s>]/i.test(t)) return "";
    return t
      .replace(/<\\s*(script|foreignObject|iframe|object|embed)[^>]*>[\\s\\S]*?<\\/\\s*\\1\\s*>/gi, "")
      .replace(/<\\s*(script|foreignObject|iframe|object|embed)[^>]*\\/?>/gi, "")
      .replace(/\\son[a-z]+\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+)/gi, "")
      .replace(/(href|xlink:href)\\s*=\\s*(?:"\\s*javascript:[^"]*"|'\\s*javascript:[^']*')/gi, "");
  };
  const resolveIcon = (k) => ICONS[k] || (typeof k === "string" && k.trim().startsWith("<svg") ? (sanitizeSvg(k) || ICONS.zap) : ICONS.zap);
  const keycaps = (s) => !s ? "" : '<span class="cmd-kbd-group" aria-hidden="true">' + String(s).trim().split(/\\s+/).map((p) => '<kbd class="cmd-kbd">' + esc(p) + "</kbd>").join("") + "</span>";
  const isBound = (ch) => !ch || /[\\s\\-_/.·:()[\\],，。、]/.test(ch);
  function lockBody(lock) {
    const r = document.documentElement, cur = Number(r.dataset.mlCmdLocks || "0") || 0;
    if (lock) { if (cur === 0) { r.dataset.mlCmdPrevOv = document.body.style.overflow || ""; document.body.style.overflow = "hidden"; } r.dataset.mlCmdLocks = String(cur + 1); }
    else if (cur > 0) { const n = cur - 1; if (n === 0) { document.body.style.overflow = r.dataset.mlCmdPrevOv || ""; delete r.dataset.mlCmdPrevOv; delete r.dataset.mlCmdLocks; } else r.dataset.mlCmdLocks = String(n); }
  }

  function scoreTok(text, tok, allowSub) {
    if (!text || !tok) return null;
    const cs = Array.from(String(text)), lc = cs.map((c) => c.toLowerCase()), ls = lc.join("");
    const qc = Array.from(tok.toLowerCase()), qs = qc.join("");
    if (ls === qs) return { score: 1000, indices: cs.map((_, i) => i) };
    if (ls.startsWith(qs)) return { score: 840 - (cs.length - qc.length), indices: qc.map((_, i) => i) };
    for (let i = 0; i <= lc.length - qc.length; i++) {
      let ok = true;
      for (let k = 0; k < qc.length; k++) if (lc[i + k] !== qc[k]) { ok = false; break; }
      if (ok) return { score: (i === 0 || isBound(cs[i - 1]) ? 700 : 560) - i * 2, indices: qc.map((_, k) => i + k) };
    }
    if (allowSub === false || qc.length < 2) return null;
    const idx = [];
    let qi = 0, last = -1, run = 0, maxRun = 0, bHits = 0, bonus = 0;
    for (let i = 0; i < lc.length && qi < qc.length; i++) {
      if (lc[i] === qc[qi]) {
        idx.push(i);
        if (last === i - 1) { run++; if (run > maxRun) maxRun = run; bonus += 24 + run * 6; } else run = 0;
        if (i === 0 || isBound(cs[i - 1])) { bHits++; bonus += 28; }
        last = i; qi++;
      }
    }
    if (qi !== qc.length) return null;
    const span = idx[idx.length - 1] - idx[0] + 1;
    const maxSpan = Math.min(qc.length * 2 + 2, qc.length + 5);
    if (bHits !== qc.length && (span > maxSpan || (maxRun === 0 && bHits < 2))) return null;
    return { score: Math.max(80, 260 + bonus - Math.max(0, span - qc.length) * 6), indices: idx };
  }

  function highlight(name, indices) {
    const cs = Array.from(String(name || ""));
    if (!indices || !indices.length) return esc(name);
    const set = new Set(indices);
    let out = "", open = false;
    cs.forEach((c, i) => {
      if (set.has(i) && !open) { out += '<mark class="cmd-hl">'; open = true; }
      else if (!set.has(i) && open) { out += "</mark>"; open = false; }
      out += esc(c);
    });
    return open ? out + "</mark>" : out;
  }

  function findById(list, id) {
    for (const c of list || []) {
      if (c.id === id) return c;
      if (c.children) { const f = findById(c.children, id); if (f) return f; }
    }
    return null;
  }

  function flatten(list, trail, out) {
    const acc = out || [];
    (list || []).forEach((cmd) => {
      acc.push({ cmd, trail: trail || [] });
      if (cmd.children && cmd.children.length) flatten(cmd.children, (trail || []).concat(cmd.name), acc);
    });
    return acc;
  }

  function createCommandPalette(config) {
    const opts = Object.assign({
      mountTarget: null, mode: "modal", commands: [], placeholder: "Search commands or actions…",
      maxRecent: 3, enableGlobalShortcut: false, shortcutKey: "k", openDuration: ${openDur}, closeDuration: ${closeDur},
      onSelect: null, onError: null
    }, config || {});
    const isModal = opts.mode === "modal";
    const uid = "cmd-" + Math.random().toString(36).slice(2, 8);
    let commands = opts.commands.slice(), recentIds = [], navStack = [], query = "", flat = [], active = -1;
    let isOpen = !isModal, shortcutOn = false, composing = false, triggerEl = null, banner = null, runningId = null, seq = 0, closeT = null, toastT = null;

    const panel = document.createElement("div");
    panel.className = "ml-cmd";
    panel.setAttribute("role", isModal ? "dialog" : "region");
    if (isModal) panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-label", "Command palette");
    panel.innerHTML =
      '<div class="cmd-head"><span class="cmd-head-icon" data-si>' + ICONS.search + '</span><div class="cmd-nav-trail" data-tr hidden></div>' +
      '<input class="cmd-input" type="text" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="' + uid + '-lb" placeholder="' + esc(opts.placeholder) + '" data-in />' +
      '<button type="button" class="cmd-clear-btn" data-cl aria-label="Clear search" hidden>' + ICONS.close + '</button>' +
      '<button type="button" class="cmd-esc-btn" data-es aria-label="Close"><kbd class="cmd-kbd">Esc</kbd></button></div>' +
      '<div class="cmd-status-banner" data-bn role="status" aria-live="polite" hidden></div>' +
      '<div class="cmd-body" id="' + uid + '-lb" role="listbox" data-bd></div>' +
      '<div class="cmd-foot"><span data-ct></span><div class="cmd-foot-hints" data-ht></div></div>';

    let overlay = null;
    if (isModal) {
      overlay = document.createElement("div");
      overlay.className = "ml-cmd-overlay";
      overlay.setAttribute("aria-hidden", "true");
      overlay.appendChild(panel);
      document.body.appendChild(overlay);
    } else if (opts.mountTarget) {
      opts.mountTarget.appendChild(panel);
    }

    const toastWrap = document.createElement("div");
    toastWrap.className = "ml-cmd-toast-wrap";
    document.body.appendChild(toastWrap);

    const elSi = panel.querySelector("[data-si]"), elTr = panel.querySelector("[data-tr]"), elIn = panel.querySelector("[data-in]");
    const elCl = panel.querySelector("[data-cl]"), elEs = panel.querySelector("[data-es]"), elBn = panel.querySelector("[data-bn]");
    const elBd = panel.querySelector("[data-bd]"), elCt = panel.querySelector("[data-ct]"), elHt = panel.querySelector("[data-ht]");

    function toast(kind, msg, detail) {
      clearTimeout(toastT);
      toastWrap.innerHTML = '<div class="ml-cmd-toast' + (kind === "error" ? " is-error" : "") + '"><div class="ml-cmd-toast-left"><span class="ml-cmd-toast-icon">' + (kind === "error" ? "✕" : "✓") + "</span><span>" + esc(msg) + "</span></div>" + (detail ? '<span class="ml-cmd-toast-detail">' + esc(detail) + "</span>" : "") + "</div>";
      requestAnimationFrame(() => toastWrap.firstElementChild && toastWrap.firstElementChild.classList.add("is-visible"));
      toastT = setTimeout(() => { toastWrap.innerHTML = ""; }, 3200);
    }

    function renderBanner() {
      if (!banner) { elBn.hidden = true; elBn.innerHTML = ""; return; }
      elBn.hidden = false;
      elBn.className = "cmd-status-banner is-" + banner.kind;
      elBn.innerHTML = '<div class="cmd-status-left"><span class="cmd-row-icon" style="color:currentColor">' + (banner.kind === "running" ? ICONS.spinner : banner.kind === "error" ? ICONS.alert : ICONS.check) + "</span><span>" + esc(banner.msg) + "</span></div>" +
        (banner.kind === "error" ? '<div class="cmd-status-actions"><button type="button" class="cmd-banner-btn" data-rt>Retry</button><button type="button" class="cmd-banner-btn" data-dm>Dismiss</button></div>' : banner.kind === "success" ? '<button type="button" class="cmd-banner-btn" data-dm>Dismiss</button>' : "");
      const rt = elBn.querySelector("[data-rt]");
      if (rt && banner.cmd) rt.onclick = () => { run(banner.cmd); elIn.focus(); };
      const dm = elBn.querySelector("[data-dm]");
      if (dm) dm.onclick = () => { banner = null; renderBanner(); elIn.focus(); };
    }

    function syncActive(scroll) {
      elBd.querySelectorAll("[data-idx]").forEach((row) => {
        const on = Number(row.getAttribute("data-idx")) === active;
        row.classList.toggle("is-active", on);
        row.setAttribute("aria-selected", on ? "true" : "false");
        if (on && scroll) row.scrollIntoView({ block: "nearest" });
      });
      if (active >= 0 && flat[active]) elIn.setAttribute("aria-activedescendant", uid + "-o-" + active);
      else elIn.removeAttribute("aria-activedescendant");
    }

    function render(slide) {
      const parent = navStack[navStack.length - 1] || null;
      const scope = parent ? (parent.children || []) : commands;
      const toks = query.trim().split(/\\s+/).filter(Boolean);
      const secs = [];
      if (!toks.length) {
        const used = new Set();
        if (!parent && recentIds.length) {
          const rec = recentIds.map((id) => findById(commands, id)).filter((c) => c && !c.disabled).map((cmd) => { used.add(cmd.id); return { cmd, idx: [], trail: "" }; });
          if (rec.length) secs.push({ label: "Recent", items: rec });
        }
        const map = new Map();
        scope.forEach((cmd) => {
          if (!parent && used.has(cmd.id)) return;
          const g = cmd.group || (parent ? parent.name : "Commands");
          if (!map.has(g)) map.set(g, []);
          map.get(g).push({ cmd, idx: [], trail: "" });
        });
        map.forEach((items, label) => secs.push({ label, items }));
      } else {
        const pool = parent ? scope.map((cmd) => ({ cmd, trail: [] })) : flatten(scope, []);
        const hits = [];
        pool.forEach(({ cmd, trail }) => {
          let sum = 0; const idxSet = new Set();
          for (const tok of toks) {
            let best = 0;
            const nr = scoreTok(cmd.name, tok, true); if (nr) { best = Math.max(best, nr.score); nr.indices.forEach((x) => idxSet.add(x)); }
            (cmd.keywords || []).forEach((kw) => { const kr = scoreTok(kw, tok, false); if (kr) best = Math.max(best, kr.score * 0.88); });
            const dr = scoreTok(cmd.description, tok, false); if (dr) best = Math.max(best, dr.score * 0.68);
            const gr = scoreTok(cmd.group, tok, false); if (gr) best = Math.max(best, gr.score * 0.48);
            if (!best) return;
            sum += best;
          }
          hits.push({ cmd, score: sum + (cmd.disabled ? -200 : 0), idx: Array.from(idxSet), trail: trail.join(" › ") });
        });
        hits.sort((a, b) => b.score - a.score);
        if (hits.length) {
          const av = hits.filter((x) => !x.cmd.disabled).length, lk = hits.length - av;
          secs.push({ label: "Matching Commands (" + (lk ? av + " · " + lk + " locked" : av) + ")", items: hits });
        }
      }

      flat = [];
      elSi.hidden = navStack.length > 0;
      elTr.hidden = navStack.length === 0;
      elCl.hidden = !query.length;
      if (navStack.length) {
        elTr.innerHTML = '<button type="button" class="cmd-back-btn" data-bk>' + ICONS.back + "<span>" + esc(navStack.map((c) => c.name.replace(/…+$/, "")).join(" › ")) + "</span></button>";
        elTr.querySelector("[data-bk]").onclick = () => { pop(); elIn.focus(); };
        elIn.placeholder = "Filter " + parent.name.replace(/…+$/, "") + "…";
      } else {
        elTr.innerHTML = "";
        elIn.placeholder = opts.placeholder;
      }

      if (!secs.length) {
        active = -1;
        elIn.removeAttribute("aria-activedescendant");
        elBd.innerHTML = '<div class="cmd-empty"><div class="cmd-empty-icon">' + ICONS.search + '</div><div class="cmd-empty-title">No matching commands for “' + esc(query.trim()) + '”</div><div class="cmd-empty-sub">Try searching by English or Chinese keyword, group, or shortcut.</div><button type="button" class="cmd-empty-btn" data-ec>Clear search</button></div>';
        const ecBtn = elBd.querySelector("[data-ec]");
        if (ecBtn) {
          ecBtn.onmousedown = (e) => e.preventDefault();
          ecBtn.onclick = () => { query = ""; elIn.value = ""; render(); try { elIn.focus({ preventScroll: true }); } catch (_) { elIn.focus(); } };
        }
      } else {
        let html = "", n = 0;
        secs.forEach((sec) => {
          html += '<div class="cmd-group">' + esc(sec.label) + "</div>";
          sec.items.forEach((it) => {
            const idx = n++, c = it.cmd, hasSub = Array.isArray(c.children) && c.children.length > 0;
            flat.push(it);
            const sub = it.trail ? (c.description ? it.trail + " · " + c.description : it.trail) : (c.description || (hasSub ? "Submenu" : ""));
            html += '<div class="cmd-row' + (c.disabled ? " is-disabled" : "") + '" id="' + uid + "-o-" + idx + '" role="option" aria-selected="false"' + (c.disabled ? ' aria-disabled="true"' : "") + ' data-idx="' + idx + '"><div class="cmd-row-left"><span class="cmd-row-icon">' + resolveIcon(c.icon || (c.disabled ? "lock" : "zap")) + '</span><div class="cmd-row-copy"><span class="cmd-row-name">' + highlight(c.name, it.idx) + "</span>" + (sub ? '<span class="cmd-row-sub">' + esc(sub) + "</span>" : "") + '</div></div><div class="cmd-row-right">' + (runningId === c.id ? '<span class="cmd-row-icon">' + ICONS.spinner + "</span>" : c.disabled ? '<span class="cmd-row-tag">Locked</span>' : keycaps(c.shortcut) + (hasSub ? '<span class="cmd-row-chevron">' + ICONS.chevronRight + "</span>" : "")) + "</div></div>";
          });
        });
        elBd.innerHTML = html;
        active = flat.findIndex((x) => !x.cmd.disabled);
        syncActive(false);
      }

      elIn.setAttribute("aria-expanded", flat.length > 0 ? "true" : "false");
      const enabled = flat.filter((x) => !x.cmd.disabled).length;
      const locked = flat.length - enabled;
      elCt.textContent = locked ? enabled + " available · " + locked + " locked" : enabled + " available";
      elHt.innerHTML = navStack.length
        ? '<span class="cmd-hint"><kbd class="cmd-kbd">↑↓</kbd> Select</span><span class="cmd-hint"><kbd class="cmd-kbd">↵</kbd> Run</span><span class="cmd-hint"><kbd class="cmd-kbd">Esc</kbd> Back</span>'
        : '<span class="cmd-hint"><kbd class="cmd-kbd">↑↓</kbd> Select</span><span class="cmd-hint"><kbd class="cmd-kbd">↵</kbd> Run</span><span class="cmd-hint"><kbd class="cmd-kbd">→</kbd> Submenu</span>';

      if (slide) {
        elBd.classList.remove("is-slide-forward", "is-slide-back");
        void elBd.offsetWidth;
        elBd.classList.add(slide === "fwd" ? "is-slide-forward" : "is-slide-back");
      }
    }

    function move(d) {
      if (!flat.length) return;
      for (let i = 0, cur = active; i < flat.length; i++) {
        cur = cur < 0 ? (d > 0 ? 0 : flat.length - 1) : (cur + d + flat.length) % flat.length;
        if (!flat[cur].cmd.disabled) { active = cur; syncActive(true); return; }
      }
    }

    function push(cmd) { navStack.push(cmd); query = ""; elIn.value = ""; banner = null; renderBanner(); render("fwd"); }
    function pop() { if (!navStack.length) return; navStack.pop(); query = ""; elIn.value = ""; banner = null; renderBanner(); render("back"); }

    function run(cmd) {
      if (!cmd || cmd.disabled) return;
      if (cmd.children && cmd.children.length) { push(cmd); return; }
      const my = ++seq;
      const done = (res) => {
        runningId = null;
        const msg = typeof res === "string" ? res : (res && res.message) || ("Executed “" + cmd.name + "”");
        const det = res && res.detail ? res.detail : "";
        recentIds = [cmd.id].concat(recentIds.filter((x) => x !== cmd.id)).slice(0, opts.maxRecent);
        if (opts.onSelect) { try { opts.onSelect(cmd, msg); } catch (_) {} }
        if (isModal) { close(); toast("success", msg, det); }
        else { banner = { kind: "success", msg, cmd: null }; renderBanner(); render(); }
      };
      const fail = (err) => {
        runningId = null;
        const msg = (err && err.message) || String(err || "Command failed");
        banner = { kind: "error", msg, cmd }; renderBanner(); render();
        if (opts.onError) { try { opts.onError(err, cmd); } catch (_) {} }
      };
      try {
        const r = typeof cmd.onSelect === "function" ? cmd.onSelect(cmd) : ("Selected " + cmd.name);
        if (r && typeof r.then === "function") {
          runningId = cmd.id; banner = { kind: "running", msg: "Running “" + cmd.name + "”…", cmd: null }; renderBanner(); render();
          r.then((v) => { if (my === seq) done(v); }, (e) => { if (my === seq) fail(e); });
        } else done(r);
      } catch (e) { fail(e); }
    }

    let hasLock = false;
    function open(tr) {
      if (!isModal) { elIn.focus(); return; }
      clearTimeout(closeT);
      triggerEl = tr || document.activeElement;
      isOpen = true;
      render();
      overlay.setAttribute("aria-hidden", "false");
      if (!hasLock) { lockBody(true); hasLock = true; }
      requestAnimationFrame(() => overlay.classList.add("is-open"));
      setTimeout(() => { elIn.focus(); elIn.select(); }, 16);
    }

    function close() {
      if (!isModal || !isOpen) return;
      isOpen = false;
      overlay.classList.remove("is-open");
      overlay.setAttribute("aria-hidden", "true");
      if (hasLock) { lockBody(false); hasLock = false; }
      if (triggerEl && typeof triggerEl.focus === "function") triggerEl.focus();
      closeT = setTimeout(() => { query = ""; elIn.value = ""; navStack = []; banner = null; renderBanner(); render(); }, opts.closeDuration + 20);
    }

    const onKey = (e) => {
      if (!shortcutOn || e.isComposing || e.keyCode === 229) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === opts.shortcutKey) {
        e.preventDefault(); isOpen ? close() : open(document.activeElement);
      }
    };
    const enableShortcut = () => { if (!shortcutOn) { shortcutOn = true; document.addEventListener("keydown", onKey); } };
    const disableShortcut = () => { if (shortcutOn) { shortcutOn = false; document.removeEventListener("keydown", onKey); } };

    let lastCompEnd = 0;
    elIn.addEventListener("compositionstart", () => { composing = true; });
    elIn.addEventListener("compositionend", () => { composing = false; lastCompEnd = Date.now(); query = elIn.value; render(); });
    elIn.addEventListener("input", () => { query = elIn.value; render(); });
    elIn.addEventListener("keydown", (e) => {
      if (composing || e.isComposing || e.keyCode === 229 || (Date.now() - lastCompEnd < 40)) return;
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); if (flat[active]) run(flat[active].cmd); }
      else if (e.key === "ArrowRight" && elIn.selectionStart === elIn.value.length && flat[active] && flat[active].cmd.children) { e.preventDefault(); push(flat[active].cmd); }
      else if (e.key === "Backspace" && !elIn.value && navStack.length) { e.preventDefault(); pop(); }
      else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (navStack.length) pop(); else if (isModal) close(); else { query = ""; elIn.value = ""; render(); } }
    });
    panel.addEventListener("keydown", (e) => {
      if (!isModal || !isOpen) return;
      if (e.key === "Escape" && e.target !== elIn) { e.preventDefault(); e.stopPropagation(); if (navStack.length) { pop(); elIn.focus(); } else close(); return; }
      if (e.key === "Tab") {
        const fs = Array.from(panel.querySelectorAll('input:not([disabled]),button:not([disabled]):not([hidden]),[tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null);
        if (!fs.length) return;
        const first = fs[0], last = fs[fs.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    elBd.addEventListener("mousedown", (e) => { if (e.target.closest("[data-idx]")) e.preventDefault(); });
    elBd.addEventListener("click", (e) => { const r = e.target.closest("[data-idx]"); if (!r) return; const i = Number(r.getAttribute("data-idx")); if (flat[i] && !flat[i].cmd.disabled) { active = i; syncActive(false); run(flat[i].cmd); } });
    elCl.onclick = () => { query = ""; elIn.value = ""; render(); elIn.focus(); };
    elEs.onclick = () => { if (navStack.length) { pop(); elIn.focus(); } else if (isModal) close(); else { query = ""; elIn.value = ""; render(); } };
    if (overlay) overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close(); });

    render();
    if (opts.enableGlobalShortcut) enableShortcut();

    return {
      open, close, toggle: (t) => (isOpen ? close() : open(t)),
      enableShortcut, disableShortcut, isShortcutEnabled: () => shortcutOn,
      setCommands: (next) => { commands = next.slice(); navStack = []; render(); },
      setQuery: (q) => { query = q; elIn.value = q; render(); },
      enterSubmenuById: (id) => { const c = findById(commands, id); if (c && c.children) { navStack = [c]; render(); } },
      getRecent: () => recentIds.slice(),
      destroy: () => { disableShortcut(); if (hasLock) { lockBody(false); hasLock = false; } clearTimeout(closeT); clearTimeout(toastT); (overlay || panel).remove(); toastWrap.remove(); }
    };
  }

  /* External commands array — replace freely for any product */
  const app = document.getElementById("cmd-demo-app");
  const log = document.getElementById("demo-log");
  let errTries = 0;

  function toggleTheme() {
    const next = app.getAttribute("data-theme") === "dark" ? "light" : "dark";
    app.setAttribute("data-theme", next);
    document.body.setAttribute("data-theme", next);
    document.getElementById("btn-toggle-theme").textContent = next === "dark" ? "Light Mode" : "Dark Mode";
    return next;
  }

  const demoCommands = [
    { id: "ai-comp", name: "AI Composer", description: "Component · AI Product", icon: "component", group: "Resources", keywords: ["ai", "组件", "输入框"], shortcut: "↵", onSelect: () => ({ message: "Opened AI Composer", detail: "Component" }) },
    { id: "tokens", name: "Design System Tokens", description: "249 semantic vars", icon: "token", group: "Resources", keywords: ["tokens", "css", "令牌", "变量"], shortcut: "G T", onSelect: () => ({ message: "Opened Design System Tokens", detail: "249 vars" }) },
    {
      id: "export-code", name: "Export Standalone Code…", description: "HTML, Tokens & Prompt", icon: "code", group: "Actions", keywords: ["export", "导出", "代码"], shortcut: "⌘E",
      children: [
        { id: "exp-html", name: "Full Standalone HTML / CSS / JS", description: "Zero external deps", icon: "export", shortcut: "↵", onSelect: () => new Promise((r) => setTimeout(() => r({ message: "Copied Standalone HTML", detail: "0 deps" }), 400)) },
        { id: "exp-tok", name: "Copy Semantic CSS Tokens", description: "Light & Dark vars", icon: "token", shortcut: "T", onSelect: () => ({ message: "Copied CSS Tokens", detail: "249 vars" }) }
      ]
    },
    { id: "theme", name: "Switch Theme (Light / Dark)", description: "Toggle appearance", icon: "theme", group: "Actions", keywords: ["dark", "light", "深色", "主题"], shortcut: "⌘⇧L", onSelect: () => ({ message: "Theme switched to " + toggleTheme() }) },
    { id: "err-demo", name: "Validate Remote Endpoint (Error Demo)", description: "Fails first, recovers on Retry", icon: "external", group: "Actions", keywords: ["error", "retry", "失败", "重试"], onSelect: () => new Promise((res, rej) => { errTries++; setTimeout(() => errTries % 2 === 1 ? rej(new Error("Sync failed: network timeout")) : res({ message: "Recovered on retry", detail: "200 OK" }), 420); }) },
    { id: "locked", name: "Reset Production Tokens", description: "Protected in read-only mode", icon: "lock", group: "Actions", keywords: ["reset", "locked", "禁用"], disabled: true }
  ];

  const inlinePalette = createCommandPalette({
    mountTarget: document.getElementById("inline-palette-host"),
    mode: "inline",
    commands: demoCommands,
    onSelect: (cmd, msg) => { log.textContent = "Executed: " + cmd.name + " → " + msg; },
    onError: (err, cmd) => { log.textContent = "Failed: " + cmd.name + " → " + err.message; }
  });

  const modalPalette = createCommandPalette({
    mode: "modal",
    commands: demoCommands,
    enableGlobalShortcut: ${shortcutOn ? "true" : "false"},
    onSelect: (cmd, msg) => { log.textContent = "Modal executed: " + cmd.name + " → " + msg; },
    onError: (err, cmd) => { log.textContent = "Modal failed: " + cmd.name + " → " + err.message; }
  });

  if (${JSON.stringify(initView)} === "submenu") inlinePalette.enterSubmenuById("export-code");
  else if (${JSON.stringify(initView)} === "empty") inlinePalette.setQuery("qzx-unknown");

  const openBtn = document.getElementById("btn-open-palette");
  openBtn.onclick = () => modalPalette.open(openBtn);
  const scBtn = document.getElementById("btn-toggle-shortcut");
  scBtn.onclick = () => {
    if (modalPalette.isShortcutEnabled()) { modalPalette.disableShortcut(); scBtn.setAttribute("aria-pressed", "false"); scBtn.textContent = "Global ⌘K: Off"; }
    else { modalPalette.enableShortcut(); scBtn.setAttribute("aria-pressed", "true"); scBtn.textContent = "Global ⌘K: On"; }
  };
  document.getElementById("btn-toggle-theme").onclick = toggleTheme;
})();`;

      return { html, css, js };
    },

    /* ========================================================================
     * 1:1 COMPONENT PREVIEW (mount)
     * Inline immediately inspectable palette + real Modal Overlay (Cmd/Ctrl+K)
     * Safely disables global Cmd+K inside multi-card gallery (.ml-comp-grid)
     * ======================================================================== */
    mount(container, ctx) {
      const p = ctx.params;
      const isGallery = Boolean(container.closest(".ml-comp-grid") || container.closest(".ml-comp-stage"));

      const shell = document.createElement("div");
      shell.className = "uiw-cmd-scope";
      shell.innerHTML = `
        <div class="uiw-cmd-bar">
          <button type="button" class="uiw-cmd-trigger" data-open-modal>
            ${ICONS.search}
            <span>Open Modal Overlay</span>
            <kbd class="cmd-kbd">⌘K</kbd>
          </button>
          <span class="uiw-cmd-meta-pill" data-shortcut-status>
            <span class="uiw-cmd-dot" data-shortcut-dot></span>
            <span data-shortcut-label></span>
          </span>
        </div>
        <div data-inline-slot></div>
      `;
      container.appendChild(shell);

      const triggerBtn = shell.querySelector("[data-open-modal]");
      const inlineSlot = shell.querySelector("[data-inline-slot]");
      const shortcutDot = shell.querySelector("[data-shortcut-dot]");
      const shortcutLabel = shell.querySelector("[data-shortcut-label]");

      function toggleSiteTheme() {
        const htmlEl = document.documentElement;
        const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
        htmlEl.setAttribute("data-theme", next);
        return next;
      }

      const externalCommands = buildResourceLabCommands({
        onToggleTheme: toggleSiteTheme
      });

      let stateText = "";
      let inlinePalette = null;
      let modalPalette = null;
      function syncState(st) {
        const modeTag = modalPalette && modalPalette.isOpen() ? "modal open" : "inline 1:1";
        const pathTag = st.depth > 0 ? st.breadcrumb.join(" › ") : "root";
        const countTag = st.lockedCount > 0 ? `${st.availableCount} avail · ${st.lockedCount} locked` : `${st.availableCount} avail`;
        stateText = `${modeTag} · ${pathTag} · ${countTag}${st.lastFeedback ? ` · ${st.lastFeedback}` : ""}`;
        ctx.emitState(stateText);
      }

      const allowGlobalShortcut = !isGallery && String(p.globalShortcut || "enabled") === "enabled";

      inlinePalette = createCommandPalette({
        mountTarget: inlineSlot,
        mode: "inline",
        portalToBody: false,
        commands: externalCommands,
        initialRecent: ["open-ai-composer", "open-atlas-gallery"],
        maxRecent: 3,
        enableGlobalShortcut: false,
        openDuration: p.openDuration,
        closeDuration: p.closeDuration,
        easing: p.easing,
        isReducedMotion: ctx.isReducedMotion,
        onSelect: () => {
          if (modalPalette && inlinePalette) {
            modalPalette.setRecent(inlinePalette.getRecent());
          }
        },
        onStateChange: syncState
      });

      modalPalette = createCommandPalette({
        mountTarget: container,
        mode: "modal",
        portalToBody: true,
        commands: externalCommands,
        initialRecent: ["open-ai-composer", "open-atlas-gallery"],
        maxRecent: 3,
        enableGlobalShortcut: allowGlobalShortcut,
        openDuration: p.openDuration,
        closeDuration: p.closeDuration,
        easing: p.easing,
        isReducedMotion: ctx.isReducedMotion,
        onSelect: () => {
          if (inlinePalette && modalPalette) {
            inlinePalette.setRecent(modalPalette.getRecent());
          }
        },
        onStateChange: syncState
      });

      function applyInitialView(viewKey) {
        const v = String(viewKey || "root");
        inlinePalette.resetNavigation();
        if (v === "submenu") {
          inlinePalette.enterSubmenuById("export-code");
        } else if (v === "empty") {
          inlinePalette.setQuery("qzx-unknown");
        }
      }

      function updateShortcutBadge() {
        const on = modalPalette.isShortcutEnabled();
        shortcutDot.classList.toggle("is-off", !on);
        if (isGallery) {
          shortcutLabel.textContent = "Gallery safe (⌘K isolated)";
        } else {
          shortcutLabel.textContent = on ? "Global ⌘K active" : "Trigger only";
        }
      }

      function onTriggerClick() {
        modalPalette.open(triggerBtn);
      }
      triggerBtn.addEventListener("click", onTriggerClick);

      applyInitialView(p.initialView);
      updateShortcutBadge();
      syncState(inlinePalette.getState());

      return {
        setParam(key, val) {
          if (key === "openDuration") {
            inlinePalette.setOptions({ openDuration: val });
            modalPalette.setOptions({ openDuration: val });
          } else if (key === "closeDuration") {
            inlinePalette.setOptions({ closeDuration: val });
            modalPalette.setOptions({ closeDuration: val });
          } else if (key === "easing") {
            inlinePalette.setOptions({ easing: val });
            modalPalette.setOptions({ easing: val });
          } else if (key === "globalShortcut") {
            const shouldEnable = !isGallery && String(val) === "enabled";
            if (shouldEnable) modalPalette.enableShortcut();
            else modalPalette.disableShortcut();
            updateShortcutBadge();
          } else if (key === "initialView") {
            applyInitialView(val);
          }
          syncState(modalPalette.isOpen() ? modalPalette.getState() : inlinePalette.getState());
        },
        reset() {
          modalPalette.close({ restoreFocus: false });
          inlinePalette.clearRecent();
          modalPalette.clearRecent();
          applyInitialView(ctx.params.initialView);
          syncState(inlinePalette.getState());
        },
        getStateSummary() {
          return stateText;
        },
        destroy() {
          triggerBtn.removeEventListener("click", onTriggerClick);
          inlinePalette.destroy();
          modalPalette.destroy();
        }
      };
    },

    /* ========================================================================
     * IN CONTEXT WORKSPACE (mountContext)
     * Original Resource Management Page ("Resource Lab · Library")
     * ======================================================================== */
    mountContext(container, ctx) {
      const p = ctx.params || {};
      let activeCategory = "All Resources";
      let selectedCardId = "res-ai-composer";

      const app = document.createElement("div");
      app.className = "ml-res-app";

      const categories = [
        { name: "All Resources", count: RESOURCE_CARDS.length },
        { name: "Production Components", count: RESOURCE_CARDS.filter((c) => c.category === "Production Components").length },
        { name: "Motion Studies", count: RESOURCE_CARDS.filter((c) => c.category === "Motion Studies").length },
        { name: "Design Tokens", count: RESOURCE_CARDS.filter((c) => c.category === "Design Tokens").length },
        { name: "Productivity", count: RESOURCE_CARDS.filter((c) => c.category === "Productivity").length }
      ];

      app.innerHTML = `
        <aside class="ml-res-side" aria-label="Library categories">
          <div class="ml-res-brand">
            <span class="ml-res-brand-sq" aria-hidden="true">R</span>
            <span>Resource Lab</span>
          </div>
          <div class="ml-res-section">Library</div>
          <div data-res-nav></div>
          <div class="ml-res-section">Saved</div>
          <button type="button" class="ml-res-nav-btn" data-quick-res="res-luma-control"><span>Luma Control</span></button>
          <button type="button" class="ml-res-nav-btn" data-quick-res="res-atlas-gallery"><span>Atlas Gallery</span></button>
          <button type="button" class="ml-res-nav-btn" data-quick-res="res-ai-composer"><span>AI Composer</span></button>
        </aside>
        <div class="ml-res-main">
          <div class="ml-res-top">
            <div>
              <div class="ml-res-heading">Resource Library</div>
              <div class="ml-res-sub">Reusable production components, motion studies, and semantic tokens</div>
            </div>
            <button type="button" class="ml-res-trigger" data-res-trigger aria-label="Open command palette">
              <span class="ml-res-trigger-left">${ICONS.search}<span>Search resources…</span></span>
              <kbd class="cmd-kbd">⌘K</kbd>
            </button>
          </div>
          <div class="ml-res-grid" data-res-grid></div>
        </div>
      `;
      container.appendChild(app);

      const elNav = app.querySelector("[data-res-nav]");
      const elGrid = app.querySelector("[data-res-grid]");
      const elTrigger = app.querySelector("[data-res-trigger]");
      const quickBtns = Array.from(app.querySelectorAll("[data-quick-res]"));

      function renderSidebar() {
        elNav.innerHTML = categories
          .map(
            (cat) => `
            <button type="button" class="ml-res-nav-btn${cat.name === activeCategory ? " is-active" : ""}" data-cat="${escapeHtml(cat.name)}">
              <span>${escapeHtml(cat.name)}</span>
              <span class="ml-res-count">${cat.count}</span>
            </button>`
          )
          .join("");
      }

      function renderGrid() {
        const list =
          activeCategory === "All Resources"
            ? RESOURCE_CARDS
            : RESOURCE_CARDS.filter((c) => c.category === activeCategory);

        elGrid.innerHTML = list
          .map(
            (card) => `
            <button type="button" class="ml-res-card${card.id === selectedCardId ? " is-selected" : ""}" data-card-id="${escapeHtml(card.id)}">
              <div class="ml-res-thumb">${card.thumbSvg}</div>
              <div class="ml-res-card-title">${escapeHtml(card.title)}</div>
              <div class="ml-res-card-meta">${escapeHtml(card.meta)}</div>
            </button>`
          )
          .join("");
      }

      function selectResource(cardId) {
        selectedCardId = cardId;
        activeCategory = "All Resources";
        renderSidebar();
        renderGrid();
      }

      function toggleTheme() {
        const htmlEl = document.documentElement;
        const next = htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
        htmlEl.setAttribute("data-theme", next);
        return next;
      }

      let contextStateText = "";
      function syncState(st) {
        const countTag = st.lockedCount > 0 ? `${st.availableCount} avail · ${st.lockedCount} locked` : `${st.availableCount} avail`;
        contextStateText = `in-context (${st.open ? "open" : "closed"}) · ${activeCategory} · ${countTag}${st.lastFeedback ? ` · ${st.lastFeedback}` : ""}`;
        if (ctx && typeof ctx.emitState === "function") ctx.emitState(contextStateText);
      }

      const contextCommands = buildResourceLabCommands({
        onSelectResource: selectResource,
        onToggleTheme: toggleTheme
      });

      const palette = createCommandPalette({
        mountTarget: app,
        mode: "modal",
        portalToBody: false,
        commands: contextCommands,
        initialRecent: ["open-ai-composer", "open-atlas-gallery"],
        maxRecent: 3,
        enableGlobalShortcut: String(p.globalShortcut || "enabled") === "enabled",
        openDuration: p.openDuration || 200,
        closeDuration: p.closeDuration || 140,
        easing: p.easing || "cubic-bezier(0.22, 1, 0.36, 1)",
        isReducedMotion: ctx && ctx.isReducedMotion,
        onStateChange: syncState
      });

      function onNavClick(e) {
        const btn = e.target.closest("[data-cat]");
        if (!btn) return;
        activeCategory = btn.getAttribute("data-cat") || "All Resources";
        renderSidebar();
        renderGrid();
        syncState(palette.getState());
      }

      function onGridClick(e) {
        const card = e.target.closest("[data-card-id]");
        if (!card) return;
        selectedCardId = card.getAttribute("data-card-id") || "";
        renderGrid();
        const found = RESOURCE_CARDS.find((c) => c.id === selectedCardId);
        if (found) palette.showToast("success", `Selected ${found.title}`, found.category);
      }

      function onTriggerClick() {
        palette.open(elTrigger);
      }

      const quickHandlers = [];
      quickBtns.forEach((btn) => {
        const fn = () => {
          const id = btn.getAttribute("data-quick-res");
          if (id) {
            selectResource(id);
            const found = RESOURCE_CARDS.find((c) => c.id === id);
            if (found) palette.showToast("success", `Jumped to ${found.title}`, "Saved");
          }
        };
        quickHandlers.push([btn, fn]);
        btn.addEventListener("click", fn);
      });

      elNav.addEventListener("click", onNavClick);
      elGrid.addEventListener("click", onGridClick);
      elTrigger.addEventListener("click", onTriggerClick);

      renderSidebar();
      renderGrid();

      /* Open scoped Command Palette over Resource Lab on mount so In Context immediately matches visual spec */
      palette.open(elTrigger);
      if (String(p.initialView || "root") === "submenu") {
        palette.enterSubmenuById("export-code");
      } else if (String(p.initialView || "root") === "empty") {
        palette.setQuery("qzx-unknown");
      }

      return {
        setParam(key, val) {
          if (key === "openDuration") palette.setOptions({ openDuration: val });
          else if (key === "closeDuration") palette.setOptions({ closeDuration: val });
          else if (key === "easing") palette.setOptions({ easing: val });
          else if (key === "globalShortcut") {
            if (String(val) === "enabled") palette.enableShortcut();
            else palette.disableShortcut();
          } else if (key === "initialView") {
            if (!palette.isOpen()) palette.open(elTrigger);
            palette.resetNavigation();
            if (String(val) === "submenu") palette.enterSubmenuById("export-code");
            else if (String(val) === "empty") palette.setQuery("qzx-unknown");
          }
          syncState(palette.getState());
        },
        reset() {
          activeCategory = "All Resources";
          selectedCardId = "res-ai-composer";
          renderSidebar();
          renderGrid();
          palette.clearRecent();
          palette.resetNavigation();
          palette.open(elTrigger);
          syncState(palette.getState());
        },
        getStateSummary() {
          return contextStateText;
        },
        destroy() {
          elNav.removeEventListener("click", onNavClick);
          elGrid.removeEventListener("click", onGridClick);
          elTrigger.removeEventListener("click", onTriggerClick);
          quickHandlers.forEach(([btn, fn]) => btn.removeEventListener("click", fn));
          palette.destroy();
        }
      };
    }
  });
})();
