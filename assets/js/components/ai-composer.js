/* Motion Lab Component — AI Composer
 * Production AI chat & coding input with smooth auto-grow, real local file previews
 * (URL.createObjectURL + leak-free revokeObjectURL), drag-and-drop validation,
 * origin-anchored tools/model/slash popovers, CJK IME composition safety,
 * configurable allowDraftWhileStreaming, calm neutral Stop state, and reusable
 * multi-instance API (window.MotionLabAIComposer.create).
 */
(function () {
  "use strict";

  let instanceSeq = 0;

  /* Crisp inline SVG data-URI thumbnail for the initial sample image (zero external network deps) */
  const SAMPLE_CHECKOUT_SVG = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84">',
    '<rect width="84" height="84" rx="10" fill="#F4F6FB"/>',
    '<rect x="8" y="10" width="68" height="12" rx="4" fill="#FFFFFF" stroke="#DCE2EE"/>',
    '<circle cx="15" cy="16" r="2.2" fill="#94A3B8"/>',
    '<rect x="22" y="14.5" width="24" height="3" rx="1.5" fill="#CBD5E1"/>',
    '<rect x="58" y="14" width="12" height="4" rx="2" fill="#2563EB"/>',
    '<rect x="8" y="28" width="40" height="44" rx="5" fill="#FFFFFF" stroke="#DCE2EE"/>',
    '<rect x="14" y="35" width="24" height="4" rx="2" fill="#1E293B"/>',
    '<rect x="14" y="43" width="28" height="3" rx="1.5" fill="#CBD5E1"/>',
    '<rect x="14" y="50" width="20" height="3" rx="1.5" fill="#CBD5E1"/>',
    '<rect x="14" y="59" width="28" height="7" rx="3.5" fill="#14161A"/>',
    '<rect x="52" y="28" width="24" height="44" rx="5" fill="#EEF3FF" stroke="#C7D7FE"/>',
    '<rect x="57" y="35" width="14" height="12" rx="3" fill="#3B82F6" opacity="0.22"/>',
    '<rect x="57" y="52" width="14" height="3" rx="1.5" fill="#64748B"/>',
    '<rect x="57" y="59" width="10" height="3" rx="1.5" fill="#94A3B8"/>',
    "</svg>"
  ].join("");

  const SAMPLE_IMAGE_URI = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(SAMPLE_CHECKOUT_SVG);

  const DEFAULT_BLOCKED_EXTENSIONS = [".exe", ".dmg", ".bat", ".cmd", ".msi", ".app", ".sh"];

  const DEFAULT_TOOLS = [
    { id: "web", label: "Web search", description: "Search live docs & references", active: true, icon: "globe" },
    { id: "codebase", label: "Search codebase", description: "Inspect repository symbols", active: false, icon: "code" },
    { id: "json", label: "Structured JSON", description: "Constrain response schema", active: false, icon: "braces" }
  ];

  const DEFAULT_MODELS = [
    { id: "kestrel-pro", label: "Kestrel 4.5 Pro", detail: "Deep reasoning" },
    { id: "kestrel-balanced", label: "Kestrel Balanced", detail: "Everyday coding" },
    { id: "kestrel-fast", label: "Kestrel Fast", detail: "Low latency" }
  ];

  const DEFAULT_SLASH_COMMANDS = [
    {
      id: "explain",
      command: "/explain",
      label: "Explain logic & edge cases",
      insertText: "Explain the control flow and edge cases in "
    },
    {
      id: "tests",
      command: "/tests",
      label: "Generate focused unit tests",
      insertText: "Write focused unit tests covering race conditions and error paths for "
    },
    {
      id: "refactor",
      command: "/refactor",
      label: "Simplify without behavior change",
      insertText: "Refactor for readability and lower branching complexity without changing behavior: "
    },
    {
      id: "summarize",
      command: "/summarize",
      label: "Summarize changes & risks",
      insertText: "Summarize the key changes, regressions to watch, and verification steps for "
    }
  ];

  const DEFAULT_LABELS = {
    inputAria: "Prompt message",
    upload: "Upload image or file",
    uploadHint: "Local",
    toolsHeading: "Tools & modes",
    slashHeading: "Prompt commands",
    modelsHeading: "Model",
    dropTitle: "Drop files to attach to this prompt",
    dropSub: "Images, code, PDF, CSV · Local preview (not uploaded)",
    dismiss: "Dismiss",
    streamingText: "Streaming simulated response · Esc to stop",
    sendAria: "Send message",
    stopAria: "Stop generation",
    toolsAria: "Open tools and upload menu",
    toolsTooltip: "Tools & upload (+)",
    slashAria: "Slash commands (/)",
    slashTooltip: "Slash commands (/)",
    modelAria: "Choose model",
    footnoteHint: "Enter to send · Shift+Enter new line · IME safe",
    simulationNotice: "Simulated response · Local preview (not uploaded)",
    unsupportedType: (name, ext) => `${name} (${ext}) is not allowed for local attachment. Draft preserved.`,
    fileTooLarge: (name, maxMB, sizeText) => `${name} exceeds the ${maxMB} MB limit (${sizeText}). Draft preserved.`,
    maxFilesExceeded: (maxFiles) => `Up to ${maxFiles} files can be attached per prompt. Draft preserved.`
  };

  function escapeHtml(str) {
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

  function formatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(b >= 100 * 1024 ? 0 : 1)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  function getExtension(name) {
    const clean = String(name || "").trim();
    const dot = clean.lastIndexOf(".");
    if (dot <= 0 || dot === clean.length - 1) return "";
    return clean.slice(dot).toLowerCase();
  }

  function classifyFile(name, mime) {
    const ext = getExtension(name);
    const m = String(mime || "").toLowerCase();
    if (m.startsWith("image/") || /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i.test(ext)) {
      return { kind: "image", badge: ext ? ext.slice(1).toUpperCase() : "IMG" };
    }
    if (/\.(ts|tsx|js|jsx|mjs|cjs|py|go|rs|java|kt|swift|css|scss|html|json|yml|yaml|md|sh|c|cpp|h)$/i.test(ext)) {
      return { kind: "code", badge: ext.slice(1).toUpperCase() };
    }
    if (/\.(csv|tsv|xls|xlsx|parquet|sql)$/i.test(ext)) {
      return { kind: "data", badge: ext.slice(1).toUpperCase() };
    }
    if (m === "application/pdf" || /\.(pdf|doc|docx|txt|rtf)$/i.test(ext)) {
      return { kind: "doc", badge: ext ? ext.slice(1).toUpperCase() : "DOC" };
    }
    return { kind: "file", badge: ext ? ext.slice(1).toUpperCase() : "FILE" };
  }

  function iconSvg(kind) {
    if (kind === "plus") {
      return '<svg class="aic-plus-svg" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>';
    }
    if (kind === "upload") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10.5V3M5 5.8L8 2.8l3 3"/><path d="M2.8 11.2v1.6a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.6"/></svg>';
    }
    if (kind === "globe") {
      return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="5.5"/><path d="M2.6 8h10.8M8 2.5c1.7 1.6 1.7 9.4 0 11M8 2.5c-1.7 1.6-1.7 9.4 0 11"/></svg>';
    }
    if (kind === "code") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4.8L2.4 8l3.1 3.2M10.5 4.8L13.6 8l-3.1 3.2M9.1 3.4L6.9 12.6"/></svg>';
    }
    if (kind === "braces") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.6 3.2c-1 0-1.4.6-1.4 1.5v1.8c0 .8-.4 1.5-1.2 1.5.8 0 1.2.7 1.2 1.5v1.8c0 .9.4 1.5 1.4 1.5M10.4 3.2c1 0 1.4.6 1.4 1.5v1.8c0 .8.4 1.5 1.2 1.5-.8 0-1.2.7-1.2 1.5v1.8c0 .9-.4 1.5-1.4 1.5"/></svg>';
    }
    if (kind === "doc") {
      return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.3h5.2L12.5 5.6v8.1H4V2.3z"/><path d="M9 2.3v3.5h3.5M6 8.5h4M6 11h2.8"/></svg>';
    }
    if (kind === "data") {
      return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="3" width="11" height="10" rx="1.6"/><path d="M2.5 6.5h11M6.3 6.5v6.5M10 6.5v6.5"/></svg>';
    }
    if (kind === "file") {
      return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.3h5.2L12.5 5.6v8.1H4V2.3z"/><path d="M9 2.3v3.5h3.5"/></svg>';
    }
    if (kind === "chevron") {
      return '<svg class="aic-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.6L6 7.4L9 4.6"/></svg>';
    }
    if (kind === "send") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 12.4V3.6"/><path d="M4.2 7.4L8 3.6l3.8 3.8"/></svg>';
    }
    if (kind === "stop") {
      return '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.2" y="3.2" width="9.6" height="9.6" rx="2.2"/></svg>';
    }
    if (kind === "check") {
      return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 8.3l3 3.1 6.2-6.5"/></svg>';
    }
    if (kind === "alert") {
      return '<svg class="aic-error-icon" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.8"/><path d="M8 5.1v3.4M8 10.9h.01"/></svg>';
    }
    if (kind === "close") {
      return '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>';
    }
    return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="8" cy="8" r="5"/></svg>';
  }

  function normalizeTools(tools) {
    const src = Array.isArray(tools) && tools.length ? tools : DEFAULT_TOOLS;
    return src.map((t, idx) => ({
      id: String(t.id || `tool-${idx}`),
      label: String(t.label || `Tool ${idx + 1}`),
      description: String(t.description || ""),
      active: Boolean(t.active),
      icon: String(t.icon || "globe")
    }));
  }

  function normalizeModels(models) {
    const src = Array.isArray(models) && models.length ? models : DEFAULT_MODELS;
    return src.map((m, idx) => ({
      id: String(m.id || `model-${idx}`),
      label: String(m.label || `Model ${idx + 1}`),
      detail: String(m.detail || "")
    }));
  }

  function normalizeSlashCommands(cmds) {
    const src = Array.isArray(cmds) && cmds.length ? cmds : DEFAULT_SLASH_COMMANDS;
    return src.map((c, idx) => ({
      id: String(c.id || `cmd-${idx}`),
      command: String(c.command || `/${c.id || idx}`),
      label: String(c.label || ""),
      insertText: String(c.insertText != null ? c.insertText : `${c.command || "/"} `)
    }));
  }

  function normalizeAttachment(item, idx) {
    const name = String((item && item.name) || `attachment-${idx + 1}`);
    const cls = classifyFile(name, item && item.mime);
    return {
      id: String((item && item.id) || `att-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`),
      name,
      size: Math.max(0, Number(item && item.size) || 0),
      kind: String((item && item.kind) || cls.kind),
      badge: String((item && item.badge) || cls.badge),
      mime: String((item && item.mime) || ""),
      previewUrl: item && item.previewUrl ? String(item.previewUrl) : "",
      isObjectUrl: Boolean(item && item.isObjectUrl)
    };
  }

  /* ==========================================================================
     REUSABLE EXTERNAL FACTORY: window.MotionLabAIComposer.create(el, config)
     ========================================================================== */
  function createAIComposer(container, userConfig) {
    if (!container) {
      throw new Error("MotionLabAIComposer.create requires a valid container element.");
    }

    const uid = `aic-${++instanceSeq}`;
    const cfg = Object.assign({}, userConfig || {});
    const labels = Object.assign({}, DEFAULT_LABELS, cfg.labels || {});
    const initialTools = normalizeTools(cfg.tools);
    const initialModels = normalizeModels(cfg.models);
    const initialSlash = normalizeSlashCommands(cfg.slashCommands);
    const initialSelectedModel = initialModels.some((m) => m.id === cfg.selectedModel)
      ? cfg.selectedModel
      : initialModels[0].id;
    const initialAttachments = Array.isArray(cfg.attachments)
      ? cfg.attachments.map((a, i) => normalizeAttachment(a, i))
      : [];

    const state = {
      value: String(cfg.value || ""),
      placeholder: String(cfg.placeholder || "Ask a follow-up or drop files…"),
      streamingPlaceholder: String(cfg.streamingPlaceholder || "Draft your next prompt while streaming…"),
      tools: initialTools.map((t) => Object.assign({}, t)),
      models: initialModels.map((m) => Object.assign({}, m)),
      selectedModel: initialSelectedModel,
      slashCommands: initialSlash.map((c) => Object.assign({}, c)),
      attachments: initialAttachments.map((a) => Object.assign({}, a)),
      maxFileSizeMB: clamp(numOr(cfg.maxFileSizeMB, 25), 1, 500),
      maxFiles: clamp(numOr(cfg.maxFiles, 6), 1, 20),
      blockedExtensions: Array.isArray(cfg.blockedExtensions)
        ? cfg.blockedExtensions.map((x) => String(x).toLowerCase())
        : DEFAULT_BLOCKED_EXTENSIONS.slice(),
      disabled: Boolean(cfg.disabled),
      status: cfg.status === "streaming" || cfg.status === "error" ? cfg.status : "idle",
      allowDraftWhileStreaming: cfg.allowDraftWhileStreaming !== false,
      theme: cfg.theme === "light" || cfg.theme === "dark" ? cfg.theme : "auto",
      durations: {
        menu: clamp(numOr(cfg.durations && cfg.durations.menu, 180), 80, 420),
        grow: clamp(numOr(cfg.durations && cfg.durations.grow, 200), 80, 420),
        easing: String((cfg.durations && cfg.durations.easing) || "cubic-bezier(0.22, 1, 0.36, 1)")
      },
      showFootnote: cfg.showFootnote !== false,
      footnoteHint: String(cfg.footnoteHint != null ? cfg.footnoteHint : labels.footnoteHint),
      simulationNotice: String(cfg.simulationNotice != null ? cfg.simulationNotice : labels.simulationNotice),
      error: cfg.error ? Object.assign({}, cfg.error) : null,
      openMenu: null,
      slashQuery: "",
      slashHighlight: 0,
      dragDepth: 0
    };

    const callbacks = {
      onSubmit: typeof cfg.onSubmit === "function" ? cfg.onSubmit : null,
      onStop: typeof cfg.onStop === "function" ? cfg.onStop : null,
      onAttachmentsChange: typeof cfg.onAttachmentsChange === "function" ? cfg.onAttachmentsChange : null,
      onModeChange: typeof cfg.onModeChange === "function" ? cfg.onModeChange : null,
      onError: typeof cfg.onError === "function" ? cfg.onError : null,
      onChange: typeof cfg.onChange === "function" ? cfg.onChange : null
    };

    const createdObjectUrls = new Set();
    const pendingTimers = new Set();
    let isDestroyed = false;
    let isComposing = false;
    let lastCompositionEndAt = 0;

    function trackTimer(fn, ms) {
      const id = window.setTimeout(() => {
        pendingTimers.delete(id);
        if (!isDestroyed) fn();
      }, ms);
      pendingTimers.add(id);
      return id;
    }

    function clearAllTimers() {
      pendingTimers.forEach((id) => window.clearTimeout(id));
      pendingTimers.clear();
    }

    function revokeObjectUrl(url) {
      if (!url || !createdObjectUrls.has(url)) return;
      if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
        try { URL.revokeObjectURL(url); } catch (_) {}
      }
      createdObjectUrls.delete(url);
    }

    function revokeAllObjectUrls() {
      createdObjectUrls.forEach((url) => {
        if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
          try { URL.revokeObjectURL(url); } catch (_) {}
        }
      });
      createdObjectUrls.clear();
    }

    function isReducedMotion() {
      if (root && root.closest && root.closest(".ml-reduced-motion")) return true;
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function getPublicAttachments() {
      return state.attachments.map((a) => ({
        id: a.id,
        name: a.name,
        size: a.size,
        kind: a.kind,
        badge: a.badge,
        previewUrl: a.previewUrl || null
      }));
    }

    function getActiveTools() {
      return state.tools.filter((t) => t.active).map((t) => t.id);
    }

    function isInputLocked() {
      return state.disabled || (state.status === "streaming" && !state.allowDraftWhileStreaming);
    }

    function canSubmit() {
      if (state.disabled || state.status === "streaming") return false;
      return state.value.trim().length > 0 || state.attachments.length > 0;
    }

    container.innerHTML = `
      <div class="aic-root" data-aic-root id="${uid}">
        <div class="aic-vessel" data-aic-vessel>
          <input class="aic-file-input" data-aic-file-input type="file" multiple tabindex="-1" aria-hidden="true" />

          <div class="aic-error-banner" data-aic-error role="alert" hidden>
            <div class="aic-error-body">
              ${iconSvg("alert")}
              <span class="aic-error-text" data-aic-error-text></span>
            </div>
            <button type="button" class="aic-error-dismiss" data-aic-error-dismiss>${escapeHtml(labels.dismiss)}</button>
          </div>

          <div class="aic-drag-banner" data-aic-drag-banner hidden aria-hidden="true">
            ${iconSvg("upload")}
            <div>
              <div class="aic-drag-title">${escapeHtml(labels.dropTitle)}</div>
              <div class="aic-drag-sub">${escapeHtml(labels.dropSub)}</div>
            </div>
          </div>

          <div class="aic-attach-row" data-aic-attachments hidden role="list" aria-label="Attached files"></div>

          <div class="aic-input-wrap" data-aic-input-wrap>
            <div class="aic-mirror" data-aic-mirror aria-hidden="true"></div>
            <textarea
              class="aic-textarea"
              data-aic-textarea
              rows="1"
              aria-label="${escapeHtml(labels.inputAria)}"
            ></textarea>
          </div>

          <div class="aic-toolbar">
            <div class="aic-toolbar-left">
              <button
                type="button"
                class="aic-ghost-btn"
                data-aic-tools-btn
                title="${escapeHtml(labels.toolsTooltip)}"
                data-aic-tooltip="${escapeHtml(labels.toolsTooltip)}"
                aria-label="${escapeHtml(labels.toolsAria)}"
                aria-haspopup="menu"
                aria-expanded="false"
                aria-controls="${uid}-tools-menu"
              >${iconSvg("plus")}</button>

              <button
                type="button"
                class="aic-ghost-btn"
                data-aic-slash-btn
                title="${escapeHtml(labels.slashTooltip)}"
                data-aic-tooltip="${escapeHtml(labels.slashTooltip)}"
                aria-label="${escapeHtml(labels.slashAria)}"
                aria-haspopup="listbox"
                aria-expanded="false"
                aria-controls="${uid}-slash-menu"
              ><span class="aic-slash-glyph" aria-hidden="true">/</span></button>

              <div class="aic-modes" data-aic-modes></div>

              <span class="aic-stream-status" data-aic-stream-status hidden role="status" aria-live="polite">
                <span class="aic-stream-dot" aria-hidden="true"></span>
                <span data-aic-stream-text>${escapeHtml(labels.streamingText)}</span>
              </span>
            </div>

            <div class="aic-toolbar-right">
              <button
                type="button"
                class="aic-model-trigger"
                data-aic-model-btn
                aria-label="${escapeHtml(labels.modelAria)}"
                aria-haspopup="listbox"
                aria-expanded="false"
                aria-controls="${uid}-model-menu"
              >
                <span class="aic-model-label" data-aic-model-label></span>
                ${iconSvg("chevron")}
              </button>

              <button
                type="button"
                class="aic-action-btn"
                data-aic-action-btn
                aria-label="${escapeHtml(labels.sendAria)}"
              >${iconSvg("send")}</button>
            </div>
          </div>

          <div class="aic-popover aic-popover--tools" id="${uid}-tools-menu" data-aic-tools-menu role="menu" aria-label="${escapeHtml(labels.toolsHeading)}"></div>
          <div class="aic-popover aic-popover--slash" id="${uid}-slash-menu" data-aic-slash-menu role="listbox" aria-label="${escapeHtml(labels.slashHeading)}"></div>
          <div class="aic-popover aic-popover--models" id="${uid}-model-menu" data-aic-model-menu role="listbox" aria-label="${escapeHtml(labels.modelsHeading)}"></div>
        </div>

        <div class="aic-footnote" data-aic-footnote${state.showFootnote ? "" : " hidden"}>
          <span data-aic-footnote-hint>${escapeHtml(state.footnoteHint)}</span>
          <span data-aic-footnote-notice>${escapeHtml(state.simulationNotice)}</span>
        </div>
      </div>
    `;

    const root = container.querySelector("[data-aic-root]");
    const vessel = root.querySelector("[data-aic-vessel]");
    const fileInput = root.querySelector("[data-aic-file-input]");
    const errorBanner = root.querySelector("[data-aic-error]");
    const errorTextEl = root.querySelector("[data-aic-error-text]");
    const errorDismissBtn = root.querySelector("[data-aic-error-dismiss]");
    const dragBanner = root.querySelector("[data-aic-drag-banner]");
    const attachRow = root.querySelector("[data-aic-attachments]");
    const inputWrap = root.querySelector("[data-aic-input-wrap]");
    const mirror = root.querySelector("[data-aic-mirror]");
    const textarea = root.querySelector("[data-aic-textarea]");
    const toolsBtn = root.querySelector("[data-aic-tools-btn]");
    const slashBtn = root.querySelector("[data-aic-slash-btn]");
    const modesWrap = root.querySelector("[data-aic-modes]");
    const streamStatusEl = root.querySelector("[data-aic-stream-status]");
    const modelBtn = root.querySelector("[data-aic-model-btn]");
    const modelLabelEl = root.querySelector("[data-aic-model-label]");
    const actionBtn = root.querySelector("[data-aic-action-btn]");
    const toolsMenu = root.querySelector("[data-aic-tools-menu]");
    const slashMenu = root.querySelector("[data-aic-slash-menu]");
    const modelMenu = root.querySelector("[data-aic-model-menu]");
    const footnoteEl = root.querySelector("[data-aic-footnote]");

    function applyThemeAndMotion() {
      if (state.theme === "light" || state.theme === "dark") {
        root.setAttribute("data-aic-theme", state.theme);
      } else {
        root.removeAttribute("data-aic-theme");
      }
      root.style.setProperty("--aic-dur-menu", `${state.durations.menu}ms`);
      root.style.setProperty("--aic-dur-grow", `${state.durations.grow}ms`);
      root.style.setProperty("--aic-ease", state.durations.easing);
    }

    function syncHeight() {
      if (isDestroyed) return;
      const val = textarea.value || "";
      mirror.textContent = val.length ? `${val}\n` : " ";
      const measured = Math.max(44, Math.ceil(mirror.scrollHeight));
      const clamped = Math.min(180, measured);
      textarea.style.height = `${clamped}px`;
      textarea.classList.toggle("is-scrollable", measured > 180);
    }

    function renderError() {
      if (state.error && state.error.message) {
        errorTextEl.textContent = state.error.message;
        errorBanner.hidden = false;
      } else {
        errorBanner.hidden = true;
        errorTextEl.textContent = "";
      }
    }

    function buildChipNode(att, animate) {
      const chip = document.createElement("span");
      chip.className = animate ? "aic-chip is-entering" : "aic-chip";
      chip.setAttribute("role", "listitem");
      chip.setAttribute("data-att-id", att.id);

      const isImageThumb = att.kind === "image" && Boolean(att.previewUrl);
      const thumbClass = isImageThumb
        ? "aic-chip-thumb aic-chip-thumb--image"
        : att.kind === "code"
          ? "aic-chip-thumb aic-chip-thumb--code"
          : att.kind === "data"
            ? "aic-chip-thumb aic-chip-thumb--data"
            : att.kind === "doc"
              ? "aic-chip-thumb aic-chip-thumb--doc"
              : "aic-chip-thumb";
      const thumbHtml = isImageThumb
        ? `<img class="aic-chip-img" src="${escapeHtml(att.previewUrl)}" alt="${escapeHtml(att.name)}" />`
        : iconSvg(att.kind === "image" ? "file" : att.kind);
      const meta = `${att.badge} · ${formatBytes(att.size)}`;

      chip.innerHTML = `
        <span class="${thumbClass}">${thumbHtml}</span>
        <span class="aic-chip-info">
          <span class="aic-chip-name" title="${escapeHtml(att.name)}">${escapeHtml(att.name)}</span>
          <span class="aic-chip-meta">${escapeHtml(meta)}</span>
        </span>
        <button
          type="button"
          class="aic-chip-rm"
          data-att-rm="${escapeHtml(att.id)}"
          aria-label="Remove ${escapeHtml(att.name)}"
          ${state.disabled ? "disabled" : ""}
        >${iconSvg("close")}</button>
      `;
      return chip;
    }

    function renderAttachments(animateNew) {
      const prevNodes = new Map();
      const prevRects = new Map();
      Array.from(attachRow.children).forEach((el) => {
        const id = el.getAttribute("data-att-id");
        if (id) {
          prevNodes.set(id, el);
          prevRects.set(id, el.getBoundingClientRect());
        }
      });

      if (!state.attachments.length) {
        attachRow.innerHTML = "";
        attachRow.hidden = true;
        return;
      }

      attachRow.hidden = false;
      const keepIds = new Set(state.attachments.map((a) => a.id));
      prevNodes.forEach((el, id) => {
        if (!keepIds.has(id)) el.remove();
      });

      const reduce = isReducedMotion();
      const flipCandidates = [];

      state.attachments.forEach((att) => {
        let node = prevNodes.get(att.id);
        if (!node) {
          node = buildChipNode(att, Boolean(animateNew) && !reduce);
          attachRow.appendChild(node);
        } else {
          node.classList.remove("is-entering", "is-leaving");
          const rmBtn = node.querySelector("[data-att-rm]");
          if (rmBtn) rmBtn.disabled = state.disabled;
          attachRow.appendChild(node);
          flipCandidates.push({ id: att.id, node });
        }
      });

      if (!reduce && flipCandidates.length) {
        flipCandidates.forEach(({ id, node }) => {
          const oldRect = prevRects.get(id);
          if (!oldRect || oldRect.width === 0) return;
          const newRect = node.getBoundingClientRect();
          const dx = oldRect.left - newRect.left;
          const dy = oldRect.top - newRect.top;
          if ((Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) && typeof node.animate === "function") {
            node.animate(
              [
                { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)` },
                { transform: "translate(0px, 0px)" }
              ],
              { duration: state.durations.menu, easing: state.durations.easing }
            );
          }
        });
      }
    }

    function renderModes(animateNew) {
      const active = state.tools.filter((t) => t.active);
      if (!active.length) {
        modesWrap.innerHTML = "";
        return;
      }
      const existing = new Set(
        Array.from(modesWrap.querySelectorAll("[data-mode-rm]")).map((el) => el.getAttribute("data-mode-rm"))
      );
      const reduce = isReducedMotion();
      modesWrap.innerHTML = active.map((tool) => {
        const isFresh = Boolean(animateNew) && !reduce && !existing.has(tool.id);
        return `
        <button
          type="button"
          class="aic-mode-pill${isFresh ? " is-entering" : ""}"
          data-mode-rm="${escapeHtml(tool.id)}"
          aria-label="Remove ${escapeHtml(tool.label)} mode"
          ${state.disabled ? "disabled" : ""}
        >
          ${iconSvg(tool.icon)}
          <span>${escapeHtml(tool.label)}</span>
          <span class="aic-mode-pill-x" aria-hidden="true">×</span>
        </button>`;
      }).join("");
    }

    function renderToolsMenu() {
      const itemsHtml = state.tools.map((tool) => `
        <button
          type="button"
          class="aic-pop-item"
          role="menuitemcheckbox"
          aria-checked="${String(tool.active)}"
          data-tool-toggle="${escapeHtml(tool.id)}"
        >
          <span class="aic-pop-item-main">
            <span class="aic-pop-icon">${iconSvg(tool.icon)}</span>
            <span class="aic-pop-text">
              <span class="aic-pop-label">${escapeHtml(tool.label)}</span>
              ${tool.description ? `<span class="aic-pop-desc">${escapeHtml(tool.description)}</span>` : ""}
            </span>
          </span>
          <span class="aic-pop-check" aria-hidden="true">${tool.active ? iconSvg("check") : ""}</span>
        </button>
      `).join("");

      toolsMenu.innerHTML = `
        <button type="button" class="aic-pop-item" role="menuitem" data-tool-upload>
          <span class="aic-pop-item-main">
            <span class="aic-pop-icon">${iconSvg("upload")}</span>
            <span class="aic-pop-text">
              <span class="aic-pop-label">${escapeHtml(labels.upload)}</span>
              <span class="aic-pop-desc">Max ${state.maxFileSizeMB} MB · Local preview</span>
            </span>
          </span>
          <span class="aic-kbd">${escapeHtml(labels.uploadHint)}</span>
        </button>
        <div class="aic-pop-sep" role="separator"></div>
        <div class="aic-pop-head">${escapeHtml(labels.toolsHeading)}</div>
        ${itemsHtml}
      `;
    }

    function getFilteredSlashCommands() {
      const q = state.slashQuery.toLowerCase();
      if (!q || q === "/") return state.slashCommands;
      return state.slashCommands.filter((c) => {
        return c.command.toLowerCase().includes(q) || c.label.toLowerCase().includes(q);
      });
    }

    function renderSlashMenu() {
      const list = getFilteredSlashCommands();
      if (!list.length) {
        slashMenu.innerHTML = `<div class="aic-pop-head">No matching slash commands</div>`;
        return;
      }
      if (state.slashHighlight >= list.length) state.slashHighlight = 0;
      slashMenu.innerHTML = `
        <div class="aic-pop-head">${escapeHtml(labels.slashHeading)}</div>
        ${list.map((cmd, idx) => `
          <button
            type="button"
            class="aic-pop-item${idx === state.slashHighlight ? " is-highlighted" : ""}"
            role="option"
            aria-selected="${String(idx === state.slashHighlight)}"
            data-slash-id="${escapeHtml(cmd.id)}"
          >
            <span class="aic-pop-text">
              <span class="aic-pop-cmd">${escapeHtml(cmd.command)}</span>
              <span class="aic-pop-desc">${escapeHtml(cmd.label)}</span>
            </span>
          </button>
        `).join("")}
      `;
    }

    function renderModelMenu() {
      const activeModel = state.models.find((m) => m.id === state.selectedModel) || state.models[0];
      modelLabelEl.textContent = activeModel ? activeModel.label : "";

      modelMenu.innerHTML = `
        <div class="aic-pop-head">${escapeHtml(labels.modelsHeading)}</div>
        ${state.models.map((m) => {
          const selected = m.id === state.selectedModel;
          return `
            <button
              type="button"
              class="aic-pop-item"
              role="option"
              aria-selected="${String(selected)}"
              data-model-id="${escapeHtml(m.id)}"
            >
              <span class="aic-pop-text">
                <span class="aic-pop-label">${escapeHtml(m.label)}</span>
                ${m.detail ? `<span class="aic-pop-desc">${escapeHtml(m.detail)}</span>` : ""}
              </span>
              <span class="aic-pop-check" aria-hidden="true">${selected ? iconSvg("check") : ""}</span>
            </button>
          `;
        }).join("")}
      `;
    }

    function renderMenusState() {
      const isTools = state.openMenu === "tools";
      const isSlash = state.openMenu === "slash";
      const isModels = state.openMenu === "models";

      toolsMenu.classList.toggle("is-open", isTools);
      slashMenu.classList.toggle("is-open", isSlash);
      modelMenu.classList.toggle("is-open", isModels);

      toolsBtn.setAttribute("aria-expanded", String(isTools));
      slashBtn.setAttribute("aria-expanded", String(isSlash));
      modelBtn.setAttribute("aria-expanded", String(isModels));
    }

    function renderControlsState() {
      const locked = isInputLocked();
      const streaming = state.status === "streaming";

      vessel.classList.toggle("is-disabled", state.disabled);
      vessel.classList.toggle("is-streaming", streaming);
      textarea.disabled = locked;
      textarea.placeholder = streaming && state.allowDraftWhileStreaming
        ? state.streamingPlaceholder
        : state.placeholder;

      toolsBtn.disabled = state.disabled || (streaming && !state.allowDraftWhileStreaming);
      slashBtn.disabled = locked;
      modelBtn.disabled = state.disabled || streaming;

      streamStatusEl.hidden = !streaming;
      modesWrap.hidden = streaming && !state.allowDraftWhileStreaming;

      if (streaming) {
        actionBtn.classList.add("is-stop");
        actionBtn.disabled = false;
        actionBtn.setAttribute("aria-label", labels.stopAria);
        actionBtn.innerHTML = iconSvg("stop");
      } else {
        actionBtn.classList.remove("is-stop");
        actionBtn.disabled = !canSubmit();
        actionBtn.setAttribute("aria-label", labels.sendAria);
        actionBtn.innerHTML = iconSvg("send");
      }

      if (footnoteEl) {
        footnoteEl.hidden = !state.showFootnote;
      }
    }

    function renderAll() {
      applyThemeAndMotion();
      if (textarea.value !== state.value) {
        textarea.value = state.value;
      }
      renderError();
      renderAttachments();
      renderModes();
      renderToolsMenu();
      renderSlashMenu();
      renderModelMenu();
      renderMenusState();
      renderControlsState();
      syncHeight();
    }

    function openMenu(which, focusFirstItem) {
      if (state.disabled) return;
      state.openMenu = which;
      if (which === "tools") renderToolsMenu();
      else if (which === "slash") renderSlashMenu();
      else if (which === "models") renderModelMenu();
      renderMenusState();

      if (focusFirstItem) {
        const menuEl = which === "tools" ? toolsMenu : which === "models" ? modelMenu : slashMenu;
        const first = menuEl.querySelector(".aic-pop-item");
        if (first) {
          try { first.focus({ preventScroll: true }); } catch (_) {}
        }
      }
    }

    function closeMenu(returnFocus) {
      const prev = state.openMenu;
      if (!prev) return;
      state.openMenu = null;
      renderMenusState();
      if (returnFocus) {
        const target = prev === "tools" ? toolsBtn : prev === "models" ? modelBtn : textarea;
        try { target.focus({ preventScroll: true }); } catch (_) {}
      }
    }

    function emitError(payload) {
      const errObj = {
        code: String((payload && payload.code) || "CUSTOM"),
        message: String((payload && payload.message) || "Unable to attach file."),
        file: (payload && payload.file) || null
      };
      state.error = errObj;
      if (state.status !== "streaming") {
        state.status = "error";
      }
      renderError();
      renderControlsState();
      if (callbacks.onError) callbacks.onError(Object.assign({}, errObj));
    }

    function clearError() {
      state.error = null;
      if (state.status === "error") {
        state.status = "idle";
      }
      renderError();
      renderControlsState();
    }

    function addFiles(fileList) {
      if (!fileList || !fileList.length || state.disabled) return;
      const incoming = Array.from(fileList);
      const maxBytes = state.maxFileSizeMB * 1024 * 1024;
      let addedCount = 0;
      let hadError = false;

      for (let i = 0; i < incoming.length; i++) {
        const f = incoming[i];
        const name = String((f && f.name) || "untitled");
        const size = Math.max(0, Number(f && f.size) || 0);
        const ext = getExtension(name);

        if (ext && state.blockedExtensions.indexOf(ext) !== -1) {
          hadError = true;
          const msg = typeof labels.unsupportedType === "function"
            ? labels.unsupportedType(name, ext)
            : `${name} (${ext}) is not allowed for local attachment. Draft preserved.`;
          emitError({
            code: "UNSUPPORTED_TYPE",
            message: msg,
            file: { name, size }
          });
          continue;
        }

        if (size > maxBytes) {
          hadError = true;
          const msg = typeof labels.fileTooLarge === "function"
            ? labels.fileTooLarge(name, state.maxFileSizeMB, formatBytes(size))
            : `${name} exceeds the ${state.maxFileSizeMB} MB limit (${formatBytes(size)}). Draft preserved.`;
          emitError({
            code: "FILE_TOO_LARGE",
            message: msg,
            file: { name, size }
          });
          continue;
        }

        if (state.attachments.length >= state.maxFiles) {
          hadError = true;
          const msg = typeof labels.maxFilesExceeded === "function"
            ? labels.maxFilesExceeded(state.maxFiles)
            : `Up to ${state.maxFiles} files can be attached per prompt. Draft preserved.`;
          emitError({
            code: "MAX_FILES_EXCEEDED",
            message: msg,
            file: { name, size }
          });
          break;
        }

        const cls = classifyFile(name, f && f.type);
        let previewUrl = "";
        let isObjectUrl = false;

        if (cls.kind === "image") {
          if (typeof Blob !== "undefined" && f instanceof Blob && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
            previewUrl = URL.createObjectURL(f);
            createdObjectUrls.add(previewUrl);
            isObjectUrl = true;
          } else if (f && f.previewUrl) {
            previewUrl = String(f.previewUrl);
          }
        }

        state.attachments.push({
          id: `att-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name,
          size,
          kind: cls.kind,
          badge: cls.badge,
          mime: String((f && f.type) || ""),
          previewUrl,
          isObjectUrl
        });
        addedCount += 1;
      }

      if (addedCount > 0) {
        if (!hadError && state.error && state.status === "error") {
          clearError();
        }
        renderAttachments(true);
        renderControlsState();
        if (callbacks.onAttachmentsChange) {
          callbacks.onAttachmentsChange(getPublicAttachments());
        }
      }
    }

    function removeAttachment(attId, immediate) {
      const idx = state.attachments.findIndex((a) => a.id === attId);
      if (idx === -1) return;
      const target = state.attachments[idx];

      const finalizeRemoval = () => {
        const curIdx = state.attachments.findIndex((a) => a.id === attId);
        if (curIdx === -1) return;
        const removed = state.attachments.splice(curIdx, 1)[0];
        if (removed && removed.isObjectUrl) {
          revokeObjectUrl(removed.previewUrl);
        }
        renderAttachments();
        renderControlsState();
        if (callbacks.onAttachmentsChange) {
          callbacks.onAttachmentsChange(getPublicAttachments());
        }
      };

      const chipEl = attachRow.querySelector(`[data-att-id="${attId.replace(/"/g, '\\"')}"]`);
      if (immediate || !chipEl || isReducedMotion()) {
        finalizeRemoval();
        return;
      }

      chipEl.classList.add("is-leaving");
      trackTimer(finalizeRemoval, Math.min(200, state.durations.menu));
    }

    function toggleTool(toolId) {
      const t = state.tools.find((item) => item.id === toolId);
      if (!t) return;
      const wasFocusedInTools = toolsMenu.contains(document.activeElement);
      t.active = !t.active;
      renderModes(true);
      renderToolsMenu();
      if (wasFocusedInTools) {
        const nextBtn = toolsMenu.querySelector(`[data-tool-toggle="${String(toolId).replace(/"/g, '\\"')}"]`);
        if (nextBtn) {
          try { nextBtn.focus({ preventScroll: true }); } catch (_) { nextBtn.focus(); }
        }
      }
      if (callbacks.onModeChange) {
        callbacks.onModeChange({
          activeTools: getActiveTools(),
          selectedModel: state.selectedModel
        });
      }
    }

    function selectModel(modelId) {
      if (!state.models.some((m) => m.id === modelId)) return;
      state.selectedModel = modelId;
      renderModelMenu();
      closeMenu(true);
      if (callbacks.onModeChange) {
        callbacks.onModeChange({
          activeTools: getActiveTools(),
          selectedModel: state.selectedModel
        });
      }
    }

    function applySlashCommand(cmd) {
      if (!cmd) return;
      state.value = cmd.insertText;
      textarea.value = state.value;
      state.slashQuery = "";
      closeMenu(false);
      syncHeight();
      renderControlsState();
      try {
        textarea.focus({ preventScroll: true });
        textarea.setSelectionRange(state.value.length, state.value.length);
      } catch (_) {}
      if (callbacks.onChange) callbacks.onChange(state.value);
    }

    function handleStop() {
      if (state.status !== "streaming") return;
      state.status = "idle";
      renderControlsState();
      if (callbacks.onStop) callbacks.onStop();
      try { textarea.focus({ preventScroll: true }); } catch (_) {}
    }

    function submitCurrent() {
      if (!canSubmit()) return;
      const submittedObjectUrls = state.attachments
        .filter((a) => a.isObjectUrl && a.previewUrl)
        .map((a) => a.previewUrl);
      const activeModelObj = state.models.find((m) => m.id === state.selectedModel) || state.models[0];
      const payload = {
        text: state.value.trim(),
        model: state.selectedModel,
        modelLabel: activeModelObj ? activeModelObj.label : state.selectedModel,
        activeTools: getActiveTools(),
        attachments: getPublicAttachments(),
        releaseObjectUrls() {
          submittedObjectUrls.forEach((url) => revokeObjectUrl(url));
        }
      };

      /* Keep submitted ObjectURLs alive for host rendering; host may call payload.releaseObjectUrls()
         and destroy() revokes any remaining owned URLs automatically. */
      state.attachments = [];
      state.value = "";
      textarea.value = "";
      state.slashQuery = "";
      closeMenu(false);
      clearError();
      renderAttachments();
      renderControlsState();
      syncHeight();

      if (callbacks.onAttachmentsChange && payload.attachments.length) {
        callbacks.onAttachmentsChange([]);
      }
      if (callbacks.onChange) callbacks.onChange("");
      if (callbacks.onSubmit) callbacks.onSubmit(payload);
    }

    /* Event handlers */
    function onTextareaInput() {
      state.value = textarea.value;
      syncHeight();
      renderControlsState();

      if (!isComposing && state.value.startsWith("/") && !/\s/.test(state.value)) {
        state.slashQuery = state.value;
        const matches = getFilteredSlashCommands();
        if (matches.length) {
          state.slashHighlight = 0;
          openMenu("slash", false);
        } else if (state.openMenu === "slash") {
          closeMenu(false);
        }
      } else if (state.openMenu === "slash") {
        state.slashQuery = "";
        closeMenu(false);
      }

      if (callbacks.onChange) callbacks.onChange(state.value);
    }

    function onCompositionStart() {
      isComposing = true;
    }

    function onCompositionEnd() {
      isComposing = false;
      lastCompositionEndAt = Date.now();
      state.value = textarea.value;
      syncHeight();
      renderControlsState();
    }

    function onTextareaKeyDown(e) {
      const composingNow = isComposing || Boolean(e.isComposing) || e.keyCode === 229 || (Date.now() - lastCompositionEndAt < 40);

      if (state.openMenu === "slash") {
        const list = getFilteredSlashCommands();
        if (e.key === "ArrowDown" && list.length) {
          e.preventDefault();
          state.slashHighlight = (state.slashHighlight + 1) % list.length;
          renderSlashMenu();
          return;
        }
        if (e.key === "ArrowUp" && list.length) {
          e.preventDefault();
          state.slashHighlight = (state.slashHighlight - 1 + list.length) % list.length;
          renderSlashMenu();
          return;
        }
        if ((e.key === "Enter" || e.key === "Tab") && !composingNow && list.length) {
          e.preventDefault();
          applySlashCommand(list[state.slashHighlight] || list[0]);
          return;
        }
      }

      if (e.key === "Enter") {
        if (composingNow) return;
        if (e.shiftKey) return;
        e.preventDefault();
        submitCurrent();
        return;
      }

      if (e.key === "Backspace" && !composingNow && !isInputLocked()) {
        if (textarea.value === "" && textarea.selectionStart === 0 && textarea.selectionEnd === 0 && state.attachments.length > 0) {
          e.preventDefault();
          removeAttachment(state.attachments[state.attachments.length - 1].id, false);
        }
        return;
      }

      if (e.key === "Escape") {
        if (state.openMenu) {
          e.preventDefault();
          closeMenu(true);
        } else if (state.status === "streaming") {
          e.preventDefault();
          handleStop();
        } else if (state.error) {
          e.preventDefault();
          clearError();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "u" && !state.disabled) {
        e.preventDefault();
        fileInput.click();
      }
    }

    function onMenuKeyDown(e) {
      const menuEl = e.currentTarget;
      const items = Array.from(menuEl.querySelectorAll(".aic-pop-item"));
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);

      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(idx + 1 + items.length) % items.length].focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (e.key === "Tab") {
        closeMenu(false);
      }
    }

    function onRootClick(e) {
      const rmAtt = e.target.closest("[data-att-rm]");
      if (rmAtt) {
        removeAttachment(rmAtt.getAttribute("data-att-rm"), false);
        return;
      }

      const rmMode = e.target.closest("[data-mode-rm]");
      if (rmMode) {
        toggleTool(rmMode.getAttribute("data-mode-rm"));
        return;
      }

      const uploadBtn = e.target.closest("[data-tool-upload]");
      if (uploadBtn) {
        closeMenu(false);
        fileInput.click();
        return;
      }

      const toggleBtn = e.target.closest("[data-tool-toggle]");
      if (toggleBtn) {
        toggleTool(toggleBtn.getAttribute("data-tool-toggle"));
        return;
      }

      const modelChoice = e.target.closest("[data-model-id]");
      if (modelChoice) {
        selectModel(modelChoice.getAttribute("data-model-id"));
        return;
      }

      const slashChoice = e.target.closest("[data-slash-id]");
      if (slashChoice) {
        const sid = slashChoice.getAttribute("data-slash-id");
        const found = state.slashCommands.find((c) => c.id === sid);
        if (found) applySlashCommand(found);
      }
    }

    function onToolsBtnClick() {
      if (state.openMenu === "tools") closeMenu(true);
      else openMenu("tools", true);
    }

    function onSlashBtnClick() {
      if (state.openMenu === "slash") {
        closeMenu(true);
      } else {
        state.slashQuery = "";
        state.slashHighlight = 0;
        openMenu("slash", false);
        try { textarea.focus({ preventScroll: true }); } catch (_) {}
      }
    }

    function onModelBtnClick() {
      if (state.openMenu === "models") closeMenu(true);
      else openMenu("models", true);
    }

    function onActionBtnClick() {
      if (state.status === "streaming") handleStop();
      else submitCurrent();
    }

    function onFileInputChange() {
      if (fileInput.files && fileInput.files.length) {
        addFiles(fileInput.files);
      }
      fileInput.value = "";
    }

    function hasDraggedFiles(e) {
      if (!e.dataTransfer) return false;
      if (!e.dataTransfer.types) return true;
      return Array.from(e.dataTransfer.types).indexOf("Files") !== -1;
    }

    function onDragEnter(e) {
      if (state.disabled || !hasDraggedFiles(e)) return;
      e.preventDefault();
      state.dragDepth += 1;
      vessel.classList.add("is-dragover");
      dragBanner.hidden = false;
    }

    function onDragOver(e) {
      if (state.disabled || !hasDraggedFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    }

    function onDragLeave(e) {
      if (state.disabled) return;
      state.dragDepth = Math.max(0, state.dragDepth - 1);
      if (state.dragDepth === 0) {
        vessel.classList.remove("is-dragover");
        dragBanner.hidden = true;
      }
    }

    function onDrop(e) {
      if (state.disabled) return;
      e.preventDefault();
      state.dragDepth = 0;
      vessel.classList.remove("is-dragover");
      dragBanner.hidden = true;
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        addFiles(e.dataTransfer.files);
      }
    }

    function onDocumentPointerDown(e) {
      if (!state.openMenu) return;
      if (!root.contains(e.target)) {
        closeMenu(false);
      }
    }

    function onDocumentKeyDown(e) {
      if (e.key === "Escape" && state.status === "streaming" && !state.openMenu && root.contains(document.activeElement)) {
        e.preventDefault();
        handleStop();
      }
    }

    textarea.addEventListener("input", onTextareaInput);
    textarea.addEventListener("compositionstart", onCompositionStart);
    textarea.addEventListener("compositionend", onCompositionEnd);
    textarea.addEventListener("keydown", onTextareaKeyDown);
    toolsMenu.addEventListener("keydown", onMenuKeyDown);
    modelMenu.addEventListener("keydown", onMenuKeyDown);
    root.addEventListener("click", onRootClick);
    toolsBtn.addEventListener("click", onToolsBtnClick);
    slashBtn.addEventListener("click", onSlashBtnClick);
    modelBtn.addEventListener("click", onModelBtnClick);
    actionBtn.addEventListener("click", onActionBtnClick);
    errorDismissBtn.addEventListener("click", clearError);
    fileInput.addEventListener("change", onFileInputChange);
    vessel.addEventListener("dragenter", onDragEnter);
    vessel.addEventListener("dragover", onDragOver);
    vessel.addEventListener("dragleave", onDragLeave);
    vessel.addEventListener("drop", onDrop);
    document.addEventListener("pointerdown", onDocumentPointerDown);
    document.addEventListener("keydown", onDocumentKeyDown);

    let resizeObserver = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => syncHeight());
      resizeObserver.observe(inputWrap);
    }

    renderAll();

    return {
      setValue(val) {
        state.value = String(val == null ? "" : val);
        textarea.value = state.value;
        syncHeight();
        renderControlsState();
      },
      getValue() {
        return state.value;
      },
      setStatus(nextStatus, opts) {
        const s = nextStatus === "streaming" || nextStatus === "error" ? nextStatus : "idle";
        state.status = s;
        if (s === "error" && opts && opts.message) {
          state.error = { code: opts.code || "CUSTOM", message: String(opts.message), file: opts.file || null };
        } else if (s !== "error") {
          state.error = null;
        }
        renderError();
        renderControlsState();
      },
      setDisabled(flag) {
        state.disabled = Boolean(flag);
        if (state.disabled) closeMenu(false);
        renderAttachments();
        renderModes();
        renderControlsState();
      },
      setModel(modelId) {
        if (!state.models.some((m) => m.id === modelId)) return;
        state.selectedModel = modelId;
        renderModelMenu();
      },
      setAttachments(list) {
        const nextList = Array.isArray(list) ? list.map((a, i) => normalizeAttachment(a, i)) : [];
        const keepUrls = new Set(nextList.map((a) => a.previewUrl).filter(Boolean));
        state.attachments.forEach((old) => {
          if (old.isObjectUrl && !keepUrls.has(old.previewUrl)) {
            revokeObjectUrl(old.previewUrl);
          }
        });
        state.attachments = nextList;
        renderAttachments(true);
        renderControlsState();
      },
      addFiles,
      triggerError(payload) {
        emitError(payload);
      },
      clearError,
      setConfig(partial) {
        if (!partial || typeof partial !== "object") return;
        if (typeof partial.allowDraftWhileStreaming === "boolean") {
          state.allowDraftWhileStreaming = partial.allowDraftWhileStreaming;
        }
        if (partial.theme === "auto" || partial.theme === "light" || partial.theme === "dark") {
          state.theme = partial.theme;
        }
        if (partial.durations) {
          if (partial.durations.menu !== undefined) state.durations.menu = clamp(numOr(partial.durations.menu, 180), 80, 420);
          if (partial.durations.grow !== undefined) state.durations.grow = clamp(numOr(partial.durations.grow, 200), 80, 420);
          if (partial.durations.easing) state.durations.easing = String(partial.durations.easing);
        }
        if (typeof partial.maxFileSizeMB === "number") {
          state.maxFileSizeMB = clamp(partial.maxFileSizeMB, 1, 500);
        }
        applyThemeAndMotion();
        renderToolsMenu();
        renderControlsState();
      },
      getState() {
        return {
          value: state.value,
          status: state.status,
          disabled: state.disabled,
          selectedModel: state.selectedModel,
          activeTools: getActiveTools(),
          attachments: getPublicAttachments(),
          allowDraftWhileStreaming: state.allowDraftWhileStreaming,
          error: state.error ? Object.assign({}, state.error) : null
        };
      },
      focus() {
        try { textarea.focus({ preventScroll: true }); } catch (_) {}
      },
      reset() {
        clearAllTimers();
        revokeAllObjectUrls();
        state.value = String(cfg.value || "");
        state.tools = initialTools.map((t) => Object.assign({}, t));
        state.selectedModel = initialSelectedModel;
        state.attachments = initialAttachments.map((a) => Object.assign({}, a));
        state.disabled = Boolean(cfg.disabled);
        state.status = "idle";
        state.error = null;
        state.openMenu = null;
        state.slashQuery = "";
        state.dragDepth = 0;
        vessel.classList.remove("is-dragover");
        dragBanner.hidden = true;
        renderAll();
      },
      destroy() {
        if (isDestroyed) return;
        isDestroyed = true;
        clearAllTimers();
        revokeAllObjectUrls();
        if (resizeObserver) resizeObserver.disconnect();
        textarea.removeEventListener("input", onTextareaInput);
        textarea.removeEventListener("compositionstart", onCompositionStart);
        textarea.removeEventListener("compositionend", onCompositionEnd);
        textarea.removeEventListener("keydown", onTextareaKeyDown);
        toolsMenu.removeEventListener("keydown", onMenuKeyDown);
        modelMenu.removeEventListener("keydown", onMenuKeyDown);
        root.removeEventListener("click", onRootClick);
        toolsBtn.removeEventListener("click", onToolsBtnClick);
        slashBtn.removeEventListener("click", onSlashBtnClick);
        modelBtn.removeEventListener("click", onModelBtnClick);
        actionBtn.removeEventListener("click", onActionBtnClick);
        errorDismissBtn.removeEventListener("click", clearError);
        fileInput.removeEventListener("change", onFileInputChange);
        vessel.removeEventListener("dragenter", onDragEnter);
        vessel.removeEventListener("dragover", onDragOver);
        vessel.removeEventListener("dragleave", onDragLeave);
        vessel.removeEventListener("drop", onDrop);
        document.removeEventListener("pointerdown", onDocumentPointerDown);
        document.removeEventListener("keydown", onDocumentKeyDown);
        container.innerHTML = "";
      }
    };
  }

  /* Expose standalone reusable factory globally */
  window.MotionLabAIComposer = {
    VERSION: "1.0.0",
    SAMPLE_IMAGE_URI,
    create: createAIComposer
  };

  /* Simulated response generator for honest Workbench & In Context demos */
  function resolveModelDisplayName(idOrLabel) {
    const found = DEFAULT_MODELS.find((m) => m.id === idOrLabel || m.label === idOrLabel);
    return found ? found.label : (idOrLabel || DEFAULT_MODELS[0].label);
  }

  function buildSimulatedReply(payload) {
    const model = payload.modelLabel || resolveModelDisplayName(payload.model);
    const files = (payload.attachments || []).map((a) => a.name);
    const tools = payload.activeTools || [];
    const fileNote = files.length ? `Referenced local previews (${files.join(", ")}) without uploading bytes. ` : "";
    const toolNote = tools.length ? `Active scope: ${tools.join(", ")}. ` : "";
    return `${fileNote}${toolNote}Simulated ${model} draft for "${payload.text.slice(0, 72)}${payload.text.length > 72 ? "…" : ""}":\n\n1. Share a single in-flight refresh promise across concurrent callers so duplicate 401 refreshes collapse into one network request.\n2. Clear the shared promise inside .finally() so a failed 401 rejection propagates to awaiting callers and lets the next attempt recover cleanly.`;
  }

  function defaultDemoAttachments() {
    return [
      {
        id: "demo-checkout-png",
        name: "checkout-flow.png",
        size: 190464,
        kind: "image",
        badge: "PNG",
        previewUrl: SAMPLE_IMAGE_URI
      },
      {
        id: "demo-session-ts",
        name: "session-guard.ts",
        size: 4301,
        kind: "code",
        badge: "TS"
      }
    ];
  }

  const DEFAULT_DRAFT = "Add unit tests covering two simultaneous expired calls and verify error propagation if the refresh endpoint returns 401.";

  /* Kestrel Workspace preset threads for In Context view */
  const CONTEXT_THREADS = [
    {
      id: "auth-refresh",
      title: "Auth token refresh guard",
      repo: "web-app / main",
      userPrompt: "Check session-guard.ts for duplicate refresh requests when multiple tabs wake up at once, and suggest a minimal mutex fix.",
      assistantLead: "Multiple concurrent callers can enter requestRefresh() before the first promise settles. Deduplicating with a shared in-flight promise prevents race revocations without adding external locks:",
      codePath: "src/auth/session-guard.ts",
      codeMeta: "TypeScript · 11 lines",
      codeHtml: `<span class="aic-tok-kw">let</span> inflight: Promise&lt;TokenPair&gt; | <span class="aic-tok-kw">null</span> = <span class="aic-tok-kw">null</span>;\n\n<span class="aic-tok-kw">export async function</span> <span class="aic-tok-fn">getFreshToken</span>(store: TokenStore) {\n  <span class="aic-tok-kw">const</span> current = <span class="aic-tok-kw">await</span> store.read();\n  <span class="aic-tok-kw">if</span> (!isExpiringSoon(current)) <span class="aic-tok-kw">return</span> current.accessToken;\n  inflight ??= requestRefresh(current.refreshToken)\n    .then(<span class="aic-tok-kw">async</span> (next) =&gt; { <span class="aic-tok-kw">await</span> store.write(next); <span class="aic-tok-kw">return</span> next; })\n    .finally(() =&gt; { inflight = <span class="aic-tok-kw">null</span>; });\n  <span class="aic-tok-kw">return</span> (<span class="aic-tok-kw">await</span> inflight).accessToken;\n}`
    },
    {
      id: "checkout-polish",
      title: "Checkout layout polish",
      repo: "storefront / ui",
      userPrompt: "Review checkout-flow.png spacing on 375px screens and tighten summary card hierarchy.",
      assistantLead: "Reducing the summary card inner padding from 20px to 14px on narrow viewports keeps the primary pay CTA above the fold while preserving 44px tap height.",
      codePath: "src/checkout/SummaryCard.css",
      codeMeta: "CSS · 7 lines",
      codeHtml: `<span class="aic-tok-kw">@media</span> (max-width: 480px) {\n  <span class="aic-tok-fn">.checkout-summary</span> {\n    padding: 14px;\n    gap: 10px;\n  }\n}`
    },
    {
      id: "tokens-audit",
      title: "Design tokens audit",
      repo: "design-system / v3",
      userPrompt: "Verify light and dark focus rings stay distinct from default resting borders.",
      assistantLead: "Default resting borders stay at 13% ink opacity in Light mode and 11% white in Dark mode, reserving the 3px cobalt focus ring strictly for :focus-within and :focus-visible.",
      codePath: "tokens/focus.css",
      codeMeta: "CSS · 5 lines",
      codeHtml: `<span class="aic-tok-fn">.composer:focus-within</span> {\n  border-color: <span class="aic-tok-kw">var</span>(--focus-border);\n  box-shadow: 0 0 0 3px <span class="aic-tok-kw">var</span>(--focus-ring);\n}`
    }
  ];

  const WORKSPACE_FILES = [
    { id: "ws-session", name: "session-guard.ts", size: 4301, kind: "code", badge: "TS" },
    { id: "ws-checkout", name: "checkout-flow.png", size: 190464, kind: "image", badge: "PNG", previewUrl: SAMPLE_IMAGE_URI },
    { id: "ws-routes", name: "api-routes.md", size: 9318, kind: "code", badge: "MD" }
  ];

  /* ==========================================================================
     MOTION LAB REGISTRY REGISTRATION
     ========================================================================== */
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "ai-composer",
    title: "AI Composer",
    category: "AI Interface",
    sourceFile: "assets/js/components/ai-composer.js",
    tagline: "Production AI prompt composer with smooth auto-grow, real local image thumbnails via ObjectURL, drag-and-drop file validation, origin-anchored tools/model/slash menus, CJK IME safety, and calm neutral Stop control.",
    triggers: "Type or paste · Enter to send / Shift+Enter newline · Drop or upload files · Click + / slash / Model · Esc to close or stop",
    tokens: "--ml-r-16; --ml-r-full; --ml-dur-quick: 150ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --ml-color-focus-ring;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "menuDuration", label: "Popover Duration", type: "range", min: 120, max: 260, step: 20, unit: "ms", value: 180 },
      { key: "growDuration", label: "Auto-Grow Duration", type: "range", min: 120, max: 280, step: 20, unit: "ms", value: 200 },
      {
        key: "draftWhileStreaming",
        label: "Streaming Input",
        type: "select",
        value: "allow",
        options: [
          { value: "allow", label: "Allow next draft" },
          { value: "lock", label: "Lock while streaming" }
        ]
      },
      {
        key: "demoState",
        label: "State Preset",
        type: "select",
        value: "ready",
        options: [
          { value: "ready", label: "Ready (With Attachments)" },
          { value: "streaming", label: "Streaming (Stop Ready)" },
          { value: "error", label: "File Size Error" },
          { value: "disabled", label: "Disabled" }
        ]
      },
      { key: "easing", label: "Motion Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designDependencies: {
      primitives: [
        "Auto-growing multiline textarea synced via off-layout mirror (zero height-snap flicker)",
        "Origin-anchored ARIA menu & listbox popovers (Tools, Slash Commands, Model Selector)",
        "Native file picker (<input type='file' multiple>) + drag-and-drop dropzone with ObjectURL lifecycle"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-ease-smooth-out",
        "--ml-color-focus",
        "--ml-color-focus-ring",
        "--ml-color-success",
        "--ml-color-warning",
        "--ml-z-popover"
      ],
      localTokens: [
        "Vessel & Theme Hierarchy: --aic-surface / --aic-border / --aic-border-focus / --aic-ink / --aic-ink-muted (Light & #181B22 Dark)",
        "Borderless Chips & Ghost Controls: --aic-chip-bg / --aic-ghost-hover / --aic-accent-soft",
        "Circular Send & Calm Neutral Stop: --aic-send-bg / --aic-stop-bg / --aic-stop-ink",
        "Live Configurable Motion: --aic-dur-menu / --aic-dur-grow / --aic-ease"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + native File/ObjectURL API)"
      ]
    },
    designNotes: {
      problem: "AI chat and coding inputs routinely suffer from cramped single-line resizing, jarring focus/border clashes, accidental sends during Chinese/Japanese IME composition, leaked Object URLs on file previews, and overly alarming red stop controls.",
      states: [
        "Ready — Calm 1px light/dark hairline border, soft borderless attachment chips with genuine image thumbnails and unified 16px file icons, ghost toolbar triggers, quiet model selector, and circular Send button.",
        "Focused — Unmistakable slate-blue focus border paired with a 3px focus ring (0 0 0 3px var(--ml-color-focus-ring)) clearly separated from resting borders.",
        "Origin-Anchored Menus — Tools (+), Slash (/), and Model menus open smoothly from their trigger corners (160–220ms) with full arrow-key navigation and Escape focus return.",
        "Drag-Over — Explicit dashed boundary and inline drop guidance with zero heavy blur or flicker across child nodes.",
        "Streaming (Stop Ready) — Primary circular button switches to a calm neutral Stop square, supporting configurable draft-while-streaming or input locking plus Esc to stop.",
        "File Validation Error — Inline alert banner rejects oversized or blocked files while preserving draft text and existing attachments, with one-click Dismiss recovery."
      ],
      motionPrinciple: "Only exact layout and compositor properties animate (height on the textarea via a hidden mirror, transform + opacity on origin-anchored popovers, and smooth collapse on removed attachment chips — explicit properties only). Every animation collapses cleanly under prefers-reduced-motion.",
      useWhen: [
        "AI assistants, coding copilots, multimodal prompt bars, and collaborative note editors that combine multiline input, local file context, tool toggles, and streaming stop control."
      ],
      avoidWhen: [
        "Simple single-line search bars or form fields without attachments, model switching, or streaming response states."
      ],
      decisions: [
        "Replaced boxed icon squares and chunky bordered model buttons with lightweight ghost triggers and borderless soft-fill attachment chips to eliminate double borders and heavy dividers.",
        "Defaulted the Stop button to a calm neutral circle with a crisp centered square glyph rather than crimson red, keeping cancellation confident instead of alarming.",
        "Used a hidden width-matched mirror element to measure textarea height without resetting style.height = auto, allowing smooth 200ms CSS height transitions with zero cursor jump.",
        "Guarded Enter submission with compositionstart/compositionend, e.isComposing, e.keyCode === 229, and a 40ms Safari post-composition buffer so CJK candidate selection never misfires.",
        "Tracked every created URL.createObjectURL handle in an instance-scoped Set and revoked on remove, replace, reset, and destroy to prevent memory leaks."
      ],
      accessibility: [
        "Full keyboard coverage: Enter sends, Shift+Enter inserts a newline, Backspace on empty input removes the last attachment, Esc closes popovers or stops an active stream, and Cmd/Ctrl+U opens the file picker.",
        "Tools menu uses role='menu' with menuitemcheckbox state; Model and Slash menus use role='listbox' with aria-selected and arrow/Home/End navigation.",
        "Validation errors render in a role='alert' banner; streaming feedback uses role='status' with aria-live='polite'; simulated preview notices stay honest and explicit.",
        "Light and Dark themes maintain >= 4.5:1 text contrast and clean 375px narrow-screen ergonomics with 0px horizontal overflow."
      ]
    },
    integrationGuide: {
      summary: "Mount one or multiple independent AI Composer instances in any host product via window.MotionLabAIComposer.create(container, config). All copy, tools, models, slash commands, validation limits, and callbacks are externally configurable with zero hardcoded host assumptions.",
      configSchema: [
        "value (string) & placeholder (string): initial draft text and placeholder copy",
        "tools (Array<{ id, label, description?, active?, icon? }>): toggleable mode/tool items in the + popover",
        "models (Array<{ id, label, detail? }>) & selectedModel (string): quiet model picker choices",
        "attachments (Array<{ id?, name, size, kind?, previewUrl? }>), maxFileSizeMB (number, default 25), maxFiles (number, default 6)",
        "disabled (boolean), status ('idle' | 'streaming' | 'error'), allowDraftWhileStreaming (boolean, default true)",
        "theme ('auto' | 'light' | 'dark') & durations ({ menu, grow, easing })"
      ],
      events: [
        "onSubmit({ text, model, activeTools, attachments }): fired on valid Send or non-IME Enter",
        "onStop(): fired when clicking the neutral Stop button or pressing Esc while streaming",
        "onAttachmentsChange(attachments): fired after adding or removing local file previews",
        "onModeChange({ activeTools, selectedModel }): fired when toggling a tool mode or switching models",
        "onError({ code, message, file }): fired on FILE_TOO_LARGE, UNSUPPORTED_TYPE, or MAX_FILES_EXCEEDED",
        "onChange(value): fired on draft text updates"
      ],
      lifecycle: [
        "Instance methods: setValue, getValue, setStatus, setDisabled, setModel, setAttachments, addFiles, triggerError, clearError, setConfig, getState, focus, reset, destroy",
        "destroy() detaches all document listeners, disconnects ResizeObserver, clears timers, and calls URL.revokeObjectURL on every local image preview created by that instance."
      ],
      hostSnippet: "const cfg = {};\ncfg.placeholder = 'Ask anything or drop files...';\ncfg.models = [\n  ['spec-pro', 'Spec-Pro', 'Deep review'],\n  ['spec-lite', 'Spec-Lite', 'Fast draft']\n].map(([id, label, detail]) => ({ id, label, detail }));\ncfg.selectedModel = 'spec-pro';\ncfg.tools = [\n  ['docs', 'Cite design spec', true],\n  ['tests', 'Generate test cases', false]\n].map(([id, label, active]) => ({ id, label, active }));\ncfg.maxFileSizeMB = 25;\ncfg.allowDraftWhileStreaming = true;\ncfg.onSubmit = (payload) => {\n  composer.setStatus('streaming');\n  // Stream from your backend, then call composer.setStatus('idle')\n};\ncfg.onStop = () => {\n  // Abort your active request controller\n};\ncfg.onError = (err) => console.warn(err.code, err.message);\nconst composer = window.MotionLabAIComposer.create(document.getElementById('prompt-slot'), cfg);"
    },
    getExportCode(p) {
      const menuDur = clamp(numOr(p.menuDuration, 180), 120, 260);
      const growDur = clamp(numOr(p.growDuration, 200), 120, 280);
      const allowDraft = String(p.draftWhileStreaming || "allow") !== "lock";
      const demoState = String(p.demoState || "ready");
      const easing = String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="aic-demo-shell" data-demo-shell>
  <div class="aic-demo-bar">
    <span class="aic-demo-title">AI Composer · Standalone</span>
    <div class="aic-demo-actions">
      <button type="button" class="aic-demo-btn" data-demo-err>Test 42 MB Error</button>
      <button type="button" class="aic-demo-btn" data-demo-theme>Dark Theme</button>
    </div>
  </div>
  <div class="aic-sim-reply" data-demo-reply hidden>
    <div class="aic-sim-head">
      <span class="aic-sim-badge" data-demo-reply-title>Simulated response · No external API</span>
      <button type="button" class="aic-sim-close" data-demo-reply-close>Dismiss</button>
    </div>
    <div class="aic-sim-body" data-demo-reply-body></div>
  </div>
  <div id="ai-composer-mount"></div>
</div>`;

      const css = `body {
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", "Segoe UI", sans-serif;
  margin: 0;
  padding: 24px 16px;
  display: flex;
  justify-content: center;
  background: #f5f6f8;
  color: #14161a;
  -webkit-font-smoothing: antialiased;
}
.aic-demo-shell {
  width: 100%;
  max-width: 676px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.aic-demo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}
.aic-demo-title { font-size: 13px; font-weight: 600; opacity: 0.78; }
.aic-demo-actions { display: flex; gap: 8px; }
.aic-demo-btn {
  appearance: none;
  height: 30px;
  padding: 0 11px;
  border-radius: 8px;
  border: 1px solid rgba(20, 22, 26, 0.14);
  background: #ffffff;
  color: #14161a;
  font-family: inherit;
  font-weight: 500;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.aic-demo-btn:hover { background: #f3f4f7; }
body.is-dark { background: #0e1014; color: #f3f5f9; }
body.is-dark .aic-demo-btn { background: #1e222b; color: #f3f5f9; border-color: rgba(255,255,255,0.14); }
body.is-dark .aic-demo-btn:hover { background: #272c38; }

.aic-root {
  --aic-surface: #ffffff;
  --aic-surface-elevated: #ffffff;
  --aic-border: rgba(20, 22, 26, 0.13);
  --aic-border-hover: rgba(20, 22, 26, 0.21);
  --aic-border-focus: rgba(34, 87, 242, 0.58);
  --aic-focus-ring: rgba(34, 87, 242, 0.14);
  --aic-shadow: 0 2px 10px -3px rgba(20, 22, 26, 0.06), 0 1px 2px rgba(20, 22, 26, 0.035);
  --aic-shadow-focus: 0 5px 16px -8px rgba(20, 22, 26, 0.09), 0 1px 2px rgba(20, 22, 26, 0.035);
  --aic-shadow-popover: 0 14px 34px -10px rgba(20, 22, 26, 0.15), 0 2px 6px rgba(20, 22, 26, 0.05);
  --aic-ink: #14161a;
  --aic-ink-secondary: #374050;
  --aic-ink-muted: #5a6270;
  --aic-placeholder: #737b8c;
  --aic-chip-bg: #f3f4f7;
  --aic-chip-bg-hover: #eaedf3;
  --aic-thumb-bg: #ffffff;
  --aic-ghost-hover: rgba(20, 22, 26, 0.055);
  --aic-ghost-active: rgba(20, 22, 26, 0.095);
  --aic-divider-subtle: rgba(20, 22, 26, 0.08);
  --aic-kbd-bg: #f1f3f6;
  --aic-kbd-border: rgba(20, 22, 26, 0.12);
  --aic-accent: #1d4ed8;
  --aic-accent-soft: rgba(29, 78, 216, 0.09);
  --aic-accent-soft-hover: rgba(29, 78, 216, 0.15);
  --aic-drag-bg: #f5f8ff;
  --aic-drag-banner-bg: #ebf2ff;
  --aic-drag-ink: #1e3a8a;
  --aic-send-bg: #14161a;
  --aic-send-bg-hover: #282c34;
  --aic-send-ink: #ffffff;
  --aic-send-disabled-bg: #e7e9ee;
  --aic-send-disabled-ink: #9aa2b1;
  --aic-stop-bg: #e7e9ee;
  --aic-stop-bg-hover: #dadde5;
  --aic-stop-ink: #14161a;
  --aic-stop-border: rgba(20, 22, 26, 0.10);
  --aic-error-bg: #fef2f2;
  --aic-error-border: rgba(200, 30, 30, 0.22);
  --aic-error-ink: #b91c1c;
  --aic-error-btn-bg: #ffffff;
  --aic-disabled-bg: #f6f7f9;
  --aic-disabled-border: rgba(20, 22, 26, 0.09);
  --aic-dur-menu: ${menuDur}ms;
  --aic-dur-grow: ${growDur}ms;
  --aic-ease: ${easing};
  position: relative;
  width: 100%;
  color: var(--aic-ink);
}
.aic-root[data-aic-theme="dark"] {
  --aic-surface: #181b22;
  --aic-surface-elevated: #1e222b;
  --aic-border: rgba(255, 255, 255, 0.11);
  --aic-border-hover: rgba(255, 255, 255, 0.19);
  --aic-border-focus: #7aa0ff;
  --aic-focus-ring: rgba(122, 160, 255, 0.28);
  --aic-shadow: 0 4px 16px -6px rgba(0, 0, 0, 0.45);
  --aic-shadow-focus: 0 10px 26px -10px rgba(0, 0, 0, 0.62);
  --aic-shadow-popover: 0 18px 42px -12px rgba(0, 0, 0, 0.72);
  --aic-ink: #f3f5f9;
  --aic-ink-secondary: #c9d1e0;
  --aic-ink-muted: #949db0;
  --aic-placeholder: #7b8499;
  --aic-chip-bg: #232733;
  --aic-chip-bg-hover: #2a2f3d;
  --aic-thumb-bg: #151820;
  --aic-ghost-hover: rgba(255, 255, 255, 0.075);
  --aic-ghost-active: rgba(255, 255, 255, 0.13);
  --aic-divider-subtle: rgba(255, 255, 255, 0.09);
  --aic-kbd-bg: #252a36;
  --aic-kbd-border: rgba(255, 255, 255, 0.12);
  --aic-accent: #8fb2ff;
  --aic-accent-soft: rgba(122, 160, 255, 0.15);
  --aic-accent-soft-hover: rgba(122, 160, 255, 0.22);
  --aic-drag-bg: #1b2232;
  --aic-drag-banner-bg: rgba(94, 139, 255, 0.14);
  --aic-drag-ink: #c7d9ff;
  --aic-send-bg: #f3f5f9;
  --aic-send-bg-hover: #ffffff;
  --aic-send-ink: #11141b;
  --aic-send-disabled-bg: #262b37;
  --aic-send-disabled-ink: #646d82;
  --aic-stop-bg: #2a2f3c;
  --aic-stop-bg-hover: #353b4b;
  --aic-stop-ink: #f3f5f9;
  --aic-stop-border: rgba(255, 255, 255, 0.13);
  --aic-error-bg: rgba(248, 113, 113, 0.12);
  --aic-error-border: rgba(248, 113, 113, 0.28);
  --aic-error-ink: #fca5a5;
  --aic-error-btn-bg: rgba(255, 255, 255, 0.08);
  --aic-disabled-bg: #14171e;
  --aic-disabled-border: rgba(255, 255, 255, 0.07);
}
.aic-vessel {
  position: relative;
  background: var(--aic-surface);
  border: 1px solid var(--aic-border);
  border-radius: 16px;
  box-shadow: var(--aic-shadow);
  padding: 12px 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 150ms var(--aic-ease), box-shadow 150ms var(--aic-ease), background-color 150ms var(--aic-ease);
}
.aic-vessel:hover:not(.is-disabled):not(.is-dragover) { border-color: var(--aic-border-hover); }
.aic-vessel:focus-within:not(.is-disabled):not(.is-dragover) { border-color: var(--aic-border-focus); box-shadow: 0 0 0 2px var(--aic-focus-ring), var(--aic-shadow-focus); }
.aic-vessel.is-dragover { border-style: dashed; border-color: var(--aic-accent); background: var(--aic-drag-bg); box-shadow: 0 0 0 3px var(--aic-focus-ring); }
.aic-vessel.is-disabled { background: var(--aic-disabled-bg); border-color: var(--aic-disabled-border); box-shadow: none; }
.aic-file-input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.aic-error-banner { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 8px 10px; border-radius: 12px; background: var(--aic-error-bg); border: 1px solid var(--aic-error-border); color: var(--aic-error-ink); font-size: 12.5px; }
.aic-error-banner[hidden], .aic-drag-banner[hidden], .aic-attach-row[hidden], .aic-stream-status[hidden], .aic-sim-reply[hidden] { display: none; }
.aic-error-dismiss { appearance: none; height: 26px; padding: 0 9px; border-radius: 6px; border: 1px solid var(--aic-error-border); background: var(--aic-error-btn-bg); color: var(--aic-error-ink); font-family: inherit; font-weight: 500; font-size: 11.5px; line-height: 1; cursor: pointer; }
.aic-drag-banner { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 12px; background: var(--aic-drag-banner-bg); color: var(--aic-drag-ink); pointer-events: none; font-size: 13px; }
.aic-attach-row { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.aic-chip { display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 4px 6px 4px 5px; border-radius: 10px; background: var(--aic-chip-bg); overflow: hidden; transition: opacity var(--aic-dur-menu) var(--aic-ease), transform var(--aic-dur-menu) var(--aic-ease), max-width var(--aic-dur-menu) var(--aic-ease), background-color 80ms var(--aic-ease); }
.aic-chip:hover { background: var(--aic-chip-bg-hover); }
.aic-chip.is-leaving { opacity: 0; transform: scale(0.92); max-width: 0; padding: 0; }
.aic-chip-thumb { width: 28px; height: 28px; border-radius: 6px; background: var(--aic-thumb-bg); display: grid; place-items: center; overflow: hidden; flex: none; font: 600 10px/1 monospace; color: var(--aic-ink-muted); }
.aic-chip-img { width: 100%; height: 100%; object-fit: cover; display: block; }
.aic-chip-info { display: flex; flex-direction: column; line-height: 1.22; }
.aic-chip-name { font-size: 12px; font-weight: 500; max-width: 144px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.aic-chip-meta { font-family: ui-monospace, monospace; font-size: 10.5px; color: var(--aic-ink-muted); }
.aic-chip-rm { appearance: none; width: 22px; height: 22px; border: 0; border-radius: 9999px; background: transparent; color: var(--aic-ink-muted); cursor: pointer; display: grid; place-items: center; }
.aic-chip-rm:hover { background: var(--aic-ghost-active); color: var(--aic-ink); }
.aic-input-wrap { position: relative; }
.aic-textarea { display: block; width: 100%; height: 44px; min-height: 44px; max-height: 180px; padding: 2px 4px; border: 0; outline: 0; resize: none; background: transparent; color: var(--aic-ink); font-family: inherit; font-weight: 400; font-size: 14px; line-height: 1.54; overflow-y: hidden; transition: height var(--aic-dur-grow) var(--aic-ease); }
.aic-textarea.is-scrollable { overflow-y: auto; }
.aic-textarea::placeholder { color: var(--aic-placeholder); }
.aic-mirror { position: absolute; inset: 0; right: 0; visibility: hidden; pointer-events: none; z-index: -1; padding: 2px 4px; font-family: inherit; font-weight: 400; font-size: 14px; line-height: 1.54; white-space: pre-wrap; word-wrap: break-word; }
.aic-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding-top: 2px; }
.aic-toolbar-left, .aic-toolbar-right { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.aic-ghost-btn { appearance: none; width: 32px; height: 32px; border: 0; border-radius: 8px; background: transparent; color: var(--aic-ink-muted); display: inline-grid; place-items: center; cursor: pointer; transition: background-color 80ms var(--aic-ease), color 80ms var(--aic-ease), transform 80ms var(--aic-ease); }
.aic-ghost-btn:hover:not(:disabled) { background: var(--aic-ghost-hover); color: var(--aic-ink); }
.aic-ghost-btn[aria-expanded="true"] { background: var(--aic-ghost-active); color: var(--aic-ink); }
.aic-ghost-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.aic-modes { display: inline-flex; gap: 4px; flex-wrap: wrap; }
.aic-mode-pill { appearance: none; height: 28px; padding: 0 9px; border: 0; border-radius: 8px; background: var(--aic-accent-soft); color: var(--aic-accent); font-family: inherit; font-weight: 500; font-size: 12px; line-height: 1; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; transition: background-color 80ms var(--aic-ease); }
.aic-mode-pill:hover { background: var(--aic-accent-soft-hover); }
.aic-stream-status { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; color: var(--aic-ink-muted); padding: 0 6px; }
.aic-stream-dot { width: 7px; height: 7px; border-radius: 9999px; background: var(--aic-accent); }
.aic-model-trigger { appearance: none; height: 32px; padding: 0 8px; border: 0; border-radius: 8px; background: transparent; color: var(--aic-ink-muted); font-family: inherit; font-weight: 500; font-size: 12.5px; line-height: 1; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; transition: background-color 80ms var(--aic-ease), color 80ms var(--aic-ease); }
.aic-model-trigger:hover:not(:disabled) { background: var(--aic-ghost-hover); color: var(--aic-ink); }
.aic-action-btn { appearance: none; width: 32px; height: 32px; border-radius: 9999px; border: 1px solid transparent; background: var(--aic-send-bg); color: var(--aic-send-ink); display: inline-grid; place-items: center; cursor: pointer; transition: background-color 150ms var(--aic-ease), color 150ms var(--aic-ease), transform 80ms var(--aic-ease); }
.aic-action-btn:hover:not(:disabled) { background: var(--aic-send-bg-hover); }
.aic-action-btn:active:not(:disabled) { transform: scale(0.93); }
.aic-action-btn:disabled { background: var(--aic-send-disabled-bg); color: var(--aic-send-disabled-ink); cursor: not-allowed; }
.aic-action-btn.is-stop { background: var(--aic-stop-bg); color: var(--aic-stop-ink); border-color: var(--aic-stop-border); }
.aic-action-btn.is-stop:hover { background: var(--aic-stop-bg-hover); }
.aic-popover { position: absolute; bottom: 48px; z-index: 60; min-width: 224px; background: var(--aic-surface-elevated); border: 1px solid var(--aic-border); border-radius: 12px; box-shadow: var(--aic-shadow-popover); padding: 5px; opacity: 0; visibility: hidden; pointer-events: none; transform: translateY(6px) scale(0.96); transition: opacity var(--aic-dur-menu) var(--aic-ease), transform var(--aic-dur-menu) var(--aic-ease), visibility 0s linear var(--aic-dur-menu); }
.aic-popover.is-open { opacity: 1; visibility: visible; pointer-events: auto; transform: translateY(0) scale(1); transition: opacity var(--aic-dur-menu) var(--aic-ease), transform var(--aic-dur-menu) var(--aic-ease), visibility 0s linear 0s; }
.aic-popover--tools, .aic-popover--slash { left: 10px; transform-origin: bottom left; }
.aic-popover--models { right: 10px; transform-origin: bottom right; }
.aic-pop-head { padding: 5px 8px 4px; font-size: 11px; font-weight: 600; color: var(--aic-ink-muted); }
.aic-pop-sep { height: 1px; margin: 4px 6px; background: var(--aic-divider-subtle); }
.aic-pop-item { appearance: none; width: 100%; border: 0; background: transparent; border-radius: 8px; padding: 7px 9px; color: var(--aic-ink); font-family: inherit; font-weight: 500; font-size: 12.5px; line-height: 1.3; text-align: left; display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; transition: background-color 80ms var(--aic-ease); }
.aic-pop-item:hover, .aic-pop-item.is-highlighted { background: var(--aic-ghost-hover); }
.aic-pop-desc { display: block; font-size: 11px; font-weight: 400; color: var(--aic-ink-muted); }
.aic-footnote { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; padding: 7px 4px 0; font-size: 11.5px; color: var(--aic-ink-muted); }
.aic-sim-reply { border-radius: 12px; padding: 10px 12px; background: rgba(20,22,26,0.04); border: 1px solid rgba(20,22,26,0.10); font-size: 13px; line-height: 1.54; }
body.is-dark .aic-sim-reply { background: #161922; border-color: rgba(255,255,255,0.10); }
.aic-sim-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; font-size: 11.5px; opacity: 0.78; }
.aic-sim-close { appearance: none; border: 0; background: transparent; color: inherit; cursor: pointer; font-family: inherit; font-weight: 500; font-size: 11.5px; line-height: 1; }
.aic-sim-body { white-space: pre-wrap; }`;

      const js = `(function () {
  "use strict";
  const SAMPLE_IMG = ${JSON.stringify(SAMPLE_IMAGE_URI)};
  const BLOCKED = [".exe", ".dmg", ".bat", ".cmd", ".msi", ".app", ".sh"];
  const SLASH = ${JSON.stringify(DEFAULT_SLASH_COMMANDS)};

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmtBytes(b) {
    const n = Math.max(0, Number(b) || 0);
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(n >= 102400 ? 0 : 1) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  function createAIComposer(container, config) {
    const cfg = Object.assign({
      value: "",
      placeholder: "Ask a follow-up or drop files...",
      tools: [
        { id: "web", label: "Web search", description: "Search live docs", active: true },
        { id: "codebase", label: "Search codebase", description: "Inspect workspace symbols", active: false },
        { id: "json", label: "Structured JSON", description: "Constrain response schema", active: false }
      ],
      models: [
        { id: "kestrel-pro", label: "Kestrel 4.5 Pro", detail: "Deep reasoning" },
        { id: "kestrel-balanced", label: "Kestrel Balanced", detail: "Everyday coding" },
        { id: "kestrel-fast", label: "Kestrel Fast", detail: "Low latency" }
      ],
      selectedModel: "kestrel-pro",
      attachments: [],
      maxFileSizeMB: 25,
      maxFiles: 6,
      disabled: false,
      status: "idle",
      allowDraftWhileStreaming: ${allowDraft},
      theme: "light"
    }, config || {});

    const state = {
      value: String(cfg.value || ""),
      tools: cfg.tools.map((t) => Object.assign({}, t)),
      models: cfg.models.map((m) => Object.assign({}, m)),
      selectedModel: cfg.selectedModel,
      attachments: cfg.attachments.map((a) => Object.assign({}, a)),
      disabled: Boolean(cfg.disabled),
      status: cfg.status,
      allowDraftWhileStreaming: cfg.allowDraftWhileStreaming !== false,
      theme: cfg.theme,
      error: null,
      openMenu: null,
      slashHighlight: 0,
      dragDepth: 0
    };

    const objectUrls = new Set();
    let isComposing = false;
    let lastCompEnd = 0;

    function revokeUrl(url) {
      if (url && objectUrls.has(url)) {
        try { URL.revokeObjectURL(url); } catch (_) {}
        objectUrls.delete(url);
      }
    }
    function revokeAll() {
      objectUrls.forEach((u) => { try { URL.revokeObjectURL(u); } catch (_) {} });
      objectUrls.clear();
    }

    container.innerHTML = \`
      <div class="aic-root" data-aic-theme="\${esc(state.theme)}">
        <div class="aic-vessel" data-vessel>
          <input class="aic-file-input" data-file type="file" multiple tabindex="-1" aria-hidden="true" />
          <div class="aic-error-banner" data-err role="alert" hidden>
            <span data-err-text></span>
            <button type="button" class="aic-error-dismiss" data-err-dismiss>Dismiss</button>
          </div>
          <div class="aic-drag-banner" data-drag hidden>Drop files to attach · Local preview (not uploaded)</div>
          <div class="aic-attach-row" data-attach hidden></div>
          <div class="aic-input-wrap">
            <div class="aic-mirror" data-mirror aria-hidden="true"></div>
            <textarea class="aic-textarea" data-ta rows="1" aria-label="Prompt message"></textarea>
          </div>
          <div class="aic-toolbar">
            <div class="aic-toolbar-left">
              <button type="button" class="aic-ghost-btn" data-tools-btn title="Tools & upload (+)" aria-label="Tools and upload" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg></button>
              <button type="button" class="aic-ghost-btn" data-slash-btn title="Slash commands (/)" aria-label="Slash commands (/)" aria-expanded="false"><svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M10.4 3.2L5.6 12.8"/></svg></button>
              <div class="aic-modes" data-modes></div>
              <span class="aic-stream-status" data-stream hidden><span class="aic-stream-dot"></span>Streaming simulated response · Esc to stop</span>
            </div>
            <div class="aic-toolbar-right">
              <button type="button" class="aic-model-trigger" data-model-btn aria-expanded="false"><span data-model-label></span><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.2 6.2L8 10l3.8-3.8"/></svg></button>
              <button type="button" class="aic-action-btn" data-action aria-label="Send message"></button>
            </div>
          </div>
          <div class="aic-popover aic-popover--tools" data-tools-menu role="menu"></div>
          <div class="aic-popover aic-popover--slash" data-slash-menu role="listbox"></div>
          <div class="aic-popover aic-popover--models" data-model-menu role="listbox"></div>
        </div>
        <div class="aic-footnote">
          <span>Enter to send · Shift+Enter new line · IME safe</span>
          <span>Simulated response · Local preview (not uploaded)</span>
        </div>
      </div>\`;

    const root = container.firstElementChild;
    const vessel = root.querySelector("[data-vessel]");
    const fileInput = root.querySelector("[data-file]");
    const errBox = root.querySelector("[data-err]");
    const errText = root.querySelector("[data-err-text]");
    const dragBox = root.querySelector("[data-drag]");
    const attachRow = root.querySelector("[data-attach]");
    const mirror = root.querySelector("[data-mirror]");
    const ta = root.querySelector("[data-ta]");
    const toolsBtn = root.querySelector("[data-tools-btn]");
    const slashBtn = root.querySelector("[data-slash-btn]");
    const modesWrap = root.querySelector("[data-modes]");
    const streamEl = root.querySelector("[data-stream]");
    const modelBtn = root.querySelector("[data-model-btn]");
    const modelLabel = root.querySelector("[data-model-label]");
    const actionBtn = root.querySelector("[data-action]");
    const toolsMenu = root.querySelector("[data-tools-menu]");
    const slashMenu = root.querySelector("[data-slash-menu]");
    const modelMenu = root.querySelector("[data-model-menu]");

    function syncHeight() {
      mirror.textContent = ta.value ? ta.value + "\\n" : " ";
      const h = Math.max(44, Math.ceil(mirror.scrollHeight));
      ta.style.height = Math.min(180, h) + "px";
      ta.classList.toggle("is-scrollable", h > 180);
    }

    function render() {
      root.setAttribute("data-aic-theme", state.theme);
      if (ta.value !== state.value) ta.value = state.value;
      const streaming = state.status === "streaming";
      const locked = state.disabled || (streaming && !state.allowDraftWhileStreaming);
      vessel.classList.toggle("is-disabled", state.disabled);
      ta.disabled = locked;
      ta.placeholder = streaming && state.allowDraftWhileStreaming ? "Draft your next prompt while streaming..." : cfg.placeholder;
      errBox.hidden = !(state.error && state.error.message);
      errText.textContent = state.error ? state.error.message : "";
      attachRow.hidden = !state.attachments.length;
      attachRow.innerHTML = state.attachments.map((a) => \`
        <span class="aic-chip" data-att="\${esc(a.id)}">
          <span class="aic-chip-thumb">\${a.kind === "image" && a.previewUrl ? '<img class="aic-chip-img" src="' + esc(a.previewUrl) + '" alt="' + esc(a.name) + '" />' : '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.6 5.2L2.8 8l2.8 2.8M10.4 5.2L13.2 8l-2.8 2.8"/></svg>'}</span>
          <span class="aic-chip-info"><span class="aic-chip-name">\${esc(a.name)}</span><span class="aic-chip-meta">\${esc(a.badge || "FILE")} · \${fmtBytes(a.size)}</span></span>
          <button type="button" class="aic-chip-rm" data-rm="\${esc(a.id)}" aria-label="Remove \${esc(a.name)}">×</button>
        </span>\`).join("");
      modesWrap.innerHTML = state.tools.filter((t) => t.active).map((t) => \`<button type="button" class="aic-mode-pill" data-mode-rm="\${esc(t.id)}">\${esc(t.label)} ×</button>\`).join("");
      const activeModel = state.models.find((m) => m.id === state.selectedModel) || state.models[0];
      modelLabel.textContent = activeModel ? activeModel.label : "";
      streamEl.hidden = !streaming;
      actionBtn.classList.toggle("is-stop", streaming);
      actionBtn.disabled = streaming ? false : (state.disabled || (!state.value.trim() && !state.attachments.length));
      actionBtn.innerHTML = streaming
        ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><rect x="3.2" y="3.2" width="9.6" height="9.6" rx="2.2"/></svg>'
        : '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round"><path d="M8 12.4V3.6"/><path d="M4.2 7.4L8 3.6l3.8 3.8"/></svg>';
      actionBtn.setAttribute("aria-label", streaming ? "Stop generation" : "Send message");
      toolsMenu.innerHTML = \`<button type="button" class="aic-pop-item" role="menuitem" data-upload><span>Upload image or file<span class="aic-pop-desc">Max \${cfg.maxFileSizeMB} MB · Local preview</span></span><span>Local</span></button><div class="aic-pop-sep"></div>\` +
        state.tools.map((t) => \`<button type="button" class="aic-pop-item" role="menuitemcheckbox" aria-checked="\${String(t.active)}" data-toggle="\${esc(t.id)}"><span>\${esc(t.label)}<span class="aic-pop-desc">\${esc(t.description || "")}</span></span><span>\${t.active ? "✓" : ""}</span></button>\`).join("");
      modelMenu.innerHTML = state.models.map((m) => \`<button type="button" class="aic-pop-item" role="option" aria-selected="\${String(m.id === state.selectedModel)}" data-pick-model="\${esc(m.id)}"><span>\${esc(m.label)}<span class="aic-pop-desc">\${esc(m.detail || "")}</span></span><span>\${m.id === state.selectedModel ? "✓" : ""}</span></button>\`).join("");
      slashMenu.innerHTML = SLASH.map((c, idx) => \`<button type="button" class="aic-pop-item\${idx === state.slashHighlight ? " is-highlighted" : ""}" data-slash="\${esc(c.id)}"><span>\${esc(c.command)}<span class="aic-pop-desc">\${esc(c.label)}</span></span></button>\`).join("");
      toolsMenu.classList.toggle("is-open", state.openMenu === "tools");
      slashMenu.classList.toggle("is-open", state.openMenu === "slash");
      modelMenu.classList.toggle("is-open", state.openMenu === "models");
      toolsBtn.setAttribute("aria-expanded", String(state.openMenu === "tools"));
      slashBtn.setAttribute("aria-expanded", String(state.openMenu === "slash"));
      modelBtn.setAttribute("aria-expanded", String(state.openMenu === "models"));
      syncHeight();
    }

    function addFiles(files) {
      const maxBytes = cfg.maxFileSizeMB * 1024 * 1024;
      Array.from(files || []).forEach((f, i) => {
        const dot = f.name.lastIndexOf(".");
        const ext = dot > 0 ? f.name.slice(dot).toLowerCase() : "";
        if (BLOCKED.includes(ext)) {
          state.error = { code: "UNSUPPORTED_TYPE", message: f.name + " is not supported. Draft preserved." };
          if (cfg.onError) cfg.onError(state.error);
          return;
        }
        if (f.size > maxBytes) {
          state.error = { code: "FILE_TOO_LARGE", message: f.name + " exceeds " + cfg.maxFileSizeMB + " MB limit (" + fmtBytes(f.size) + "). Draft preserved." };
          if (cfg.onError) cfg.onError(state.error);
          return;
        }
        const isImg = (f.type && f.type.startsWith("image/")) || /\\.(png|jpe?g|gif|webp|svg)$/i.test(ext);
        let url = "";
        let owned = false;
        if (isImg && typeof Blob !== "undefined" && f instanceof Blob) {
          url = URL.createObjectURL(f);
          objectUrls.add(url);
          owned = true;
        }
        state.attachments.push({ id: "a-" + Date.now() + "-" + i, name: f.name, size: f.size, kind: isImg ? "image" : "file", badge: ext ? ext.slice(1).toUpperCase() : "FILE", previewUrl: url, isObjectUrl: owned });
      });
      render();
      if (cfg.onAttachmentsChange) cfg.onAttachmentsChange(state.attachments.slice());
    }

    function submit() {
      if (state.disabled || state.status === "streaming" || (!state.value.trim() && !state.attachments.length)) return;
      const handedUrls = state.attachments.filter((a) => a.isObjectUrl && a.previewUrl).map((a) => a.previewUrl);
      const activeModel = state.models.find((m) => m.id === state.selectedModel) || state.models[0];
      const payload = {
        text: state.value.trim(),
        model: state.selectedModel,
        modelLabel: activeModel ? activeModel.label : state.selectedModel,
        activeTools: state.tools.filter((t) => t.active).map((t) => t.id),
        attachments: state.attachments.slice(),
        releaseObjectUrls() { handedUrls.forEach((u) => revokeUrl(u)); }
      };
      state.attachments = [];
      state.value = "";
      state.error = null;
      state.openMenu = null;
      render();
      if (cfg.onSubmit) cfg.onSubmit(payload);
    }

    function onMenuKey(e) {
      const menu = e.currentTarget;
      const items = Array.from(menu.querySelectorAll("button.aic-pop-item"));
      if (!items.length) return;
      const cur = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); items[(cur + 1) % items.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); items[(cur - 1 + items.length) % items.length].focus(); }
      else if (e.key === "Home") { e.preventDefault(); items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); items[items.length - 1].focus(); }
      else if (e.key === "Escape") { e.preventDefault(); const prev = state.openMenu; state.openMenu = null; render(); (prev === "models" ? modelBtn : toolsBtn).focus(); }
    }

    ta.addEventListener("input", () => {
      state.value = ta.value;
      if (!isComposing && state.value.startsWith("/") && !/\\s/.test(state.value)) state.openMenu = "slash";
      else if (state.openMenu === "slash") state.openMenu = null;
      render();
    });
    ta.addEventListener("compositionstart", () => { isComposing = true; });
    ta.addEventListener("compositionend", () => { isComposing = false; lastCompEnd = Date.now(); });
    ta.addEventListener("keydown", (e) => {
      const comp = isComposing || e.isComposing || e.keyCode === 229 || (Date.now() - lastCompEnd < 40);
      if (e.key === "Enter" && !e.shiftKey && !comp) {
        e.preventDefault();
        if (state.openMenu === "slash") {
          const picked = SLASH[state.slashHighlight] || SLASH[0];
          state.value = picked.insertText;
          state.openMenu = null;
          render();
        } else submit();
      } else if (e.key === "Backspace" && !comp && ta.value === "" && state.attachments.length) {
        const last = state.attachments.pop();
        if (last && last.isObjectUrl) revokeUrl(last.previewUrl);
        render();
      } else if (e.key === "Escape") {
        if (state.openMenu) { state.openMenu = null; render(); }
        else if (state.status === "streaming") { state.status = "idle"; render(); if (cfg.onStop) cfg.onStop(); }
      }
    });

    root.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-rm]");
      if (rm) {
        const idx = state.attachments.findIndex((a) => a.id === rm.dataset.rm);
        if (idx !== -1) { const [del] = state.attachments.splice(idx, 1); if (del.isObjectUrl) revokeUrl(del.previewUrl); render(); }
        return;
      }
      if (e.target.closest("[data-err-dismiss]")) { state.error = null; render(); return; }
      if (e.target.closest("[data-upload]")) { state.openMenu = null; render(); fileInput.click(); return; }
      const tog = e.target.closest("[data-toggle],[data-mode-rm]");
      if (tog) {
        const id = tog.dataset.toggle || tog.dataset.modeRm;
        const wasInTools = toolsMenu.contains(document.activeElement);
        const found = state.tools.find((t) => t.id === id);
        if (found) found.active = !found.active;
        render();
        if (wasInTools) { const nb = toolsMenu.querySelector('[data-toggle="' + id + '"]'); if (nb) nb.focus(); }
        return;
      }
      const pm = e.target.closest("[data-pick-model]");
      if (pm) { state.selectedModel = pm.dataset.pickModel; state.openMenu = null; render(); modelBtn.focus(); return; }
      const sl = e.target.closest("[data-slash]");
      if (sl) { const c = SLASH.find((x) => x.id === sl.dataset.slash); if (c) { state.value = c.insertText; state.openMenu = null; render(); ta.focus(); } return; }
    });
    toolsMenu.addEventListener("keydown", onMenuKey);
    modelMenu.addEventListener("keydown", onMenuKey);
    toolsBtn.addEventListener("click", () => { state.openMenu = state.openMenu === "tools" ? null : "tools"; render(); if (state.openMenu === "tools") { const first = toolsMenu.querySelector("button.aic-pop-item"); if (first) first.focus(); } });
    slashBtn.addEventListener("click", () => { state.openMenu = state.openMenu === "slash" ? null : "slash"; render(); ta.focus(); });
    modelBtn.addEventListener("click", () => { state.openMenu = state.openMenu === "models" ? null : "models"; render(); if (state.openMenu === "models") { const sel = modelMenu.querySelector('[aria-selected="true"]') || modelMenu.querySelector("button.aic-pop-item"); if (sel) sel.focus(); } });
    actionBtn.addEventListener("click", () => { if (state.status === "streaming") { state.status = "idle"; render(); if (cfg.onStop) cfg.onStop(); } else submit(); });
    fileInput.addEventListener("change", () => { addFiles(fileInput.files); fileInput.value = ""; });
    vessel.addEventListener("dragenter", (e) => { e.preventDefault(); state.dragDepth += 1; vessel.classList.add("is-dragover"); dragBox.hidden = false; });
    vessel.addEventListener("dragover", (e) => { e.preventDefault(); });
    vessel.addEventListener("dragleave", () => { state.dragDepth = Math.max(0, state.dragDepth - 1); if (!state.dragDepth) { vessel.classList.remove("is-dragover"); dragBox.hidden = true; } });
    vessel.addEventListener("drop", (e) => { e.preventDefault(); state.dragDepth = 0; vessel.classList.remove("is-dragover"); dragBox.hidden = true; addFiles(e.dataTransfer && e.dataTransfer.files); });
    const onDocDown = (e) => { if (state.openMenu && !root.contains(e.target)) { state.openMenu = null; render(); } };
    document.addEventListener("pointerdown", onDocDown);
    render();

    return {
      setStatus(s) { state.status = s; render(); },
      setTheme(t) { state.theme = t; render(); },
      triggerError(msg) { state.error = { code: "FILE_TOO_LARGE", message: msg }; render(); },
      destroy() { revokeAll(); document.removeEventListener("pointerdown", onDocDown); container.innerHTML = ""; }
    };
  }

  let streamTimer = 0;
  const replyBox = document.querySelector("[data-demo-reply]");
  const replyBody = document.querySelector("[data-demo-reply-body]");
  const composer = createAIComposer(document.getElementById("ai-composer-mount"), {
    value: ${JSON.stringify(DEFAULT_DRAFT)},
    attachments: [
      { id: "sample-img", name: "checkout-flow.png", size: 190464, kind: "image", badge: "PNG", previewUrl: SAMPLE_IMG },
      { id: "sample-ts", name: "session-guard.ts", size: 4301, kind: "code", badge: "TS" }
    ],
    disabled: ${demoState === "disabled"},
    status: ${JSON.stringify(demoState === "streaming" ? "streaming" : "idle")},
    onSubmit(payload) {
      clearInterval(streamTimer);
      composer.setStatus("streaming");
      replyBox.hidden = false;
      const full = "Simulated " + payload.model + " response for \\"" + payload.text.slice(0, 64) + "\\": deduplicate concurrent refresh calls with one shared promise and clear it inside .finally().";
      const words = full.split(" ");
      let i = 0;
      replyBody.textContent = "";
      streamTimer = setInterval(() => {
        i += 1;
        replyBody.textContent = words.slice(0, i).join(" ");
        if (i >= words.length) { clearInterval(streamTimer); composer.setStatus("idle"); }
      }, 95);
    },
    onStop() {
      clearInterval(streamTimer);
      if (replyBody.textContent) replyBody.textContent += " [Stopped]";
    }
  });
  if (${JSON.stringify(demoState)} === "error") {
    composer.triggerError("diagram-raw.psd exceeds 25 MB limit (42.8 MB). Draft preserved.");
  }
  document.querySelector("[data-demo-err]").addEventListener("click", () => {
    composer.triggerError("diagram-raw.psd exceeds 25 MB limit (42.8 MB). Draft preserved.");
  });
  document.querySelector("[data-demo-reply-close]").addEventListener("click", () => { replyBox.hidden = true; });
  const themeBtn = document.querySelector("[data-demo-theme]");
  let isDark = false;
  themeBtn.addEventListener("click", () => {
    isDark = !isDark;
    document.body.classList.toggle("is-dark", isDark);
    composer.setTheme(isDark ? "dark" : "light");
    themeBtn.textContent = isDark ? "Light Theme" : "Dark Theme";
  });
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      container.innerHTML = `
        <div class="aic-standalone-wrap">
          <div class="aic-sim-reply" data-sim-reply hidden>
            <div class="aic-sim-head">
              <span class="aic-sim-badge" data-sim-badge>Simulated response · No external API</span>
              <button type="button" class="aic-sim-close" data-sim-close>Dismiss</button>
            </div>
            <div class="aic-sim-prompt" data-sim-prompt></div>
            <div class="aic-sim-body" data-sim-body></div>
          </div>
          <div data-aic-slot></div>
        </div>
      `;

      const simReply = container.querySelector("[data-sim-reply]");
      const simBadge = container.querySelector("[data-sim-badge]");
      const simPrompt = container.querySelector("[data-sim-prompt]");
      const simBody = container.querySelector("[data-sim-body]");
      const simClose = container.querySelector("[data-sim-close]");
      const slot = container.querySelector("[data-aic-slot]");

      let streamInterval = 0;

      function stopStreamTimer() {
        if (streamInterval) {
          ctx.clearInterval(streamInterval);
          streamInterval = 0;
        }
      }

      const stateParams = {
        menuDuration: clamp(numOr(ctx.params.menuDuration, 180), 120, 260),
        growDuration: clamp(numOr(ctx.params.growDuration, 200), 120, 280),
        draftWhileStreaming: String(ctx.params.draftWhileStreaming || "allow"),
        demoState: String(ctx.params.demoState || "ready"),
        easing: String(ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)")
      };

      function startSimulatedStream(payload) {
        stopStreamTimer();
        composer.setStatus("streaming");
        simReply.hidden = false;
        simBadge.textContent = `Simulated ${payload.modelLabel || resolveModelDisplayName(payload.model)} · No external API`;
        simPrompt.textContent = payload.text ? `Prompt: ${payload.text}` : "Prompt with local attachments";
        const fullText = buildSimulatedReply(payload);
        const tokens = fullText.split(" ");
        let idx = 0;

        if (ctx.isReducedMotion()) {
          simBody.textContent = fullText;
          streamInterval = ctx.setInterval(() => {
            stopStreamTimer();
            composer.setStatus("idle");
            emitSummary();
          }, 1800);
          emitSummary();
          return;
        }

        simBody.innerHTML = '<span class="aic-cursor" aria-hidden="true"></span>';
        streamInterval = ctx.setInterval(() => {
          idx += 2;
          const partial = tokens.slice(0, idx).join(" ");
          if (idx >= tokens.length) {
            stopStreamTimer();
            simBody.textContent = fullText;
            composer.setStatus("idle");
            emitSummary();
          } else {
            simBody.innerHTML = `${escapeHtml(partial)}<span class="aic-cursor" aria-hidden="true"></span>`;
          }
        }, 90);
        emitSummary();
      }

      const composer = createAIComposer(slot, {
        value: DEFAULT_DRAFT,
        attachments: defaultDemoAttachments(),
        allowDraftWhileStreaming: stateParams.draftWhileStreaming !== "lock",
        durations: {
          menu: stateParams.menuDuration,
          grow: stateParams.growDuration,
          easing: stateParams.easing
        },
        onSubmit(payload) {
          startSimulatedStream(payload);
        },
        onStop() {
          stopStreamTimer();
          if (!simReply.hidden) {
            const plain = simBody.textContent || "";
            simBody.textContent = plain ? `${plain} · Stopped by user` : "Generation stopped by user.";
          }
          emitSummary();
        },
        onAttachmentsChange() {
          emitSummary();
        },
        onModeChange() {
          emitSummary();
        },
        onError() {
          emitSummary();
        },
        onChange() {
          emitSummary();
        }
      });

      function emitSummary() {
        const snap = composer.getState();
        const modeLabel = snap.disabled
          ? "Disabled"
          : snap.status === "streaming"
            ? (snap.allowDraftWhileStreaming ? "Streaming (Draft Enabled)" : "Streaming (Input Locked)")
            : snap.error
              ? `Error (${snap.error.code})`
              : "Ready";
        ctx.emitState(`${modeLabel} · ${snap.selectedModel} · ${snap.attachments.length} attachment${snap.attachments.length === 1 ? "" : "s"}`);
      }

      function applyDemoState(preset) {
        stopStreamTimer();
        stateParams.demoState = preset;
        if (preset === "ready") {
          simReply.hidden = true;
          composer.setDisabled(false);
          composer.clearError();
          composer.setStatus("idle");
          if (!composer.getValue()) composer.setValue(DEFAULT_DRAFT);
          if (!composer.getState().attachments.length) composer.setAttachments(defaultDemoAttachments());
        } else if (preset === "streaming") {
          composer.setDisabled(false);
          composer.clearError();
          startSimulatedStream({
            text: composer.getValue() || DEFAULT_DRAFT,
            model: composer.getState().selectedModel,
            activeTools: composer.getState().activeTools,
            attachments: composer.getState().attachments
          });
        } else if (preset === "error") {
          simReply.hidden = true;
          composer.setDisabled(false);
          composer.setStatus("idle");
          if (!composer.getValue()) {
            composer.setValue("Review the checkout spacing and suggest mobile breakpoint adjustments.");
          }
          composer.triggerError({
            code: "FILE_TOO_LARGE",
            message: "diagram-raw.psd exceeds the 25 MB limit (42.8 MB). Draft preserved.",
            file: { name: "diagram-raw.psd", size: 44879052 }
          });
        } else if (preset === "disabled") {
          simReply.hidden = true;
          composer.clearError();
          composer.setStatus("idle");
          composer.setDisabled(true);
        }
        emitSummary();
      }

      function onSimClose() {
        stopStreamTimer();
        composer.setStatus("idle");
        simReply.hidden = true;
        emitSummary();
      }

      simClose.addEventListener("click", onSimClose);
      applyDemoState(stateParams.demoState);

      ctx.onCleanup(() => {
        stopStreamTimer();
        simClose.removeEventListener("click", onSimClose);
        composer.destroy();
      });

      return {
        getStateSummary() {
          const snap = composer.getState();
          return `${snap.disabled ? "Disabled" : snap.status} · ${snap.selectedModel} · ${snap.attachments.length} files`;
        },
        setParam(key, val) {
          if (key === "menuDuration") {
            stateParams.menuDuration = clamp(numOr(val, 180), 120, 260);
            composer.setConfig({ durations: { menu: stateParams.menuDuration } });
          } else if (key === "growDuration") {
            stateParams.growDuration = clamp(numOr(val, 200), 120, 280);
            composer.setConfig({ durations: { grow: stateParams.growDuration } });
          } else if (key === "easing") {
            stateParams.easing = String(val || "cubic-bezier(0.22, 1, 0.36, 1)");
            composer.setConfig({ durations: { easing: stateParams.easing } });
          } else if (key === "draftWhileStreaming") {
            stateParams.draftWhileStreaming = String(val || "allow");
            composer.setConfig({ allowDraftWhileStreaming: stateParams.draftWhileStreaming !== "lock" });
            emitSummary();
          } else if (key === "demoState") {
            applyDemoState(String(val || "ready"));
          }
        },
        reset() {
          stopStreamTimer();
          simReply.hidden = true;
          composer.reset();
          composer.setConfig({
            allowDraftWhileStreaming: stateParams.draftWhileStreaming !== "lock",
            durations: {
              menu: stateParams.menuDuration,
              grow: stateParams.growDuration,
              easing: stateParams.easing
            }
          });
          emitSummary();
        },
        destroy() {
          stopStreamTimer();
          composer.destroy();
        }
      };
    },
    mountContext(container, ctx) {
      let activeThreadId = CONTEXT_THREADS[0].id;
      let streamInterval = 0;

      const stateParams = {
        menuDuration: clamp(numOr(ctx.params.menuDuration, 180), 120, 260),
        growDuration: clamp(numOr(ctx.params.growDuration, 200), 120, 280),
        draftWhileStreaming: String(ctx.params.draftWhileStreaming || "allow"),
        demoState: String(ctx.params.demoState || "ready"),
        easing: String(ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)")
      };

      container.innerHTML = `
        <section class="aic-ctx" aria-label="Kestrel Workspace interactive context">
          <aside class="aic-ctx-sidebar">
            <div class="aic-ctx-brand">
              <span class="aic-ctx-brand-mark"><span class="aic-ctx-brand-sq" aria-hidden="true">K</span><span>Kestrel</span></span>
              <span class="aic-kbd">⌘K</span>
            </div>
            <button type="button" class="aic-ctx-new" data-ctx-new>
              <span>+ New thread</span>
              <span class="aic-kbd">⌘N</span>
            </button>
            <div class="aic-ctx-section">Threads</div>
            <div data-ctx-threads></div>
            <div class="aic-ctx-section">Workspace Context</div>
            <div data-ctx-files></div>
          </aside>

          <div class="aic-ctx-main">
            <header class="aic-ctx-header">
              <div class="aic-ctx-title">
                <span data-ctx-title></span>
                <span class="aic-ctx-repo" data-ctx-repo></span>
              </div>
              <span class="aic-ctx-meta">Simulated workspace · No external API</span>
            </header>

            <div class="aic-ctx-thread" data-ctx-thread>
              <div class="aic-ctx-thread-inner" data-ctx-messages></div>
            </div>

            <div class="aic-ctx-dock">
              <div class="aic-ctx-dock-inner" data-ctx-composer-slot></div>
            </div>
          </div>
        </section>
      `;

      const threadsWrap = container.querySelector("[data-ctx-threads]");
      const filesWrap = container.querySelector("[data-ctx-files]");
      const titleEl = container.querySelector("[data-ctx-title]");
      const repoEl = container.querySelector("[data-ctx-repo]");
      const threadScroll = container.querySelector("[data-ctx-thread]");
      const messagesWrap = container.querySelector("[data-ctx-messages]");
      const newThreadBtn = container.querySelector("[data-ctx-new]");
      const composerSlot = container.querySelector("[data-ctx-composer-slot]");

      function stopStreamTimer() {
        if (streamInterval) {
          ctx.clearInterval(streamInterval);
          streamInterval = 0;
        }
      }

      let activeStreamBodyEl = null;

      function renderSidebar() {
        threadsWrap.innerHTML = CONTEXT_THREADS.map((t) => `
          <button type="button" class="aic-ctx-nav-btn${t.id === activeThreadId ? " is-active" : ""}" data-thread-id="${escapeHtml(t.id)}">
            <span class="aic-ctx-nav-label">${escapeHtml(t.title)}</span>
          </button>
        `).join("");

        filesWrap.innerHTML = WORKSPACE_FILES.map((f) => `
          <button type="button" class="aic-ctx-nav-btn" data-attach-ws="${escapeHtml(f.id)}" title="Attach ${escapeHtml(f.name)} to prompt">
            <span class="aic-ctx-nav-label">${escapeHtml(f.name)}</span>
            <span class="aic-ctx-file-meta">${escapeHtml(formatBytes(f.size))}</span>
          </button>
        `).join("");
      }

      function renderBaseThread(thread) {
        titleEl.textContent = thread.title;
        repoEl.textContent = thread.repo;
        messagesWrap.innerHTML = `
          <div class="aic-ctx-user">${escapeHtml(thread.userPrompt)}</div>
          <div class="aic-ctx-assistant">
            <div class="aic-ctx-assistant-meta"><span>Kestrel 4.5 Pro</span><span>·</span><span>Simulated thread</span></div>
            <div>${escapeHtml(thread.assistantLead)}</div>
            <div class="aic-ctx-code">
              <div class="aic-ctx-code-head"><span>${escapeHtml(thread.codePath)}</span><span>${escapeHtml(thread.codeMeta)}</span></div>
              <pre>${thread.codeHtml}</pre>
            </div>
          </div>
        `;
        threadScroll.scrollTop = 0;
      }

      function appendStreamedTurn(payload) {
        stopStreamTimer();
        composer.setStatus("streaming");

        const userBubble = document.createElement("div");
        userBubble.className = "aic-ctx-user";
        const tags = (payload.attachments || []).map((a) => `<span class="aic-ctx-user-tag">${escapeHtml(a.name)}</span>`).join("");
        userBubble.innerHTML = `${tags ? `<div class="aic-ctx-user-tags">${tags}</div>` : ""}${escapeHtml(payload.text || "Attached workspace files for review.")}`;
        messagesWrap.appendChild(userBubble);

        const replyWrap = document.createElement("div");
        replyWrap.className = "aic-ctx-assistant";
        replyWrap.innerHTML = `
          <div class="aic-ctx-assistant-meta">
            <span>${escapeHtml(payload.modelLabel || resolveModelDisplayName(payload.model))}</span>
            <span>·</span>
            <span>Simulated response · No external API</span>
          </div>
          <div data-live-reply></div>
        `;
        messagesWrap.appendChild(replyWrap);
        activeStreamBodyEl = replyWrap.querySelector("[data-live-reply]");
        threadScroll.scrollTop = threadScroll.scrollHeight;

        const fullText = buildSimulatedReply(payload);
        const words = fullText.split(" ");
        let idx = 0;

        if (ctx.isReducedMotion()) {
          activeStreamBodyEl.textContent = fullText;
          streamInterval = ctx.setInterval(() => {
            stopStreamTimer();
            composer.setStatus("idle");
            activeStreamBodyEl = null;
            emitSummary();
          }, 1600);
          emitSummary();
          return;
        }

        activeStreamBodyEl.innerHTML = '<span class="aic-cursor" aria-hidden="true"></span>';
        streamInterval = ctx.setInterval(() => {
          idx += 2;
          if (!activeStreamBodyEl) {
            stopStreamTimer();
            return;
          }
          if (idx >= words.length) {
            stopStreamTimer();
            activeStreamBodyEl.textContent = fullText;
            activeStreamBodyEl = null;
            composer.setStatus("idle");
            emitSummary();
          } else {
            activeStreamBodyEl.innerHTML = `${escapeHtml(words.slice(0, idx).join(" "))}<span class="aic-cursor" aria-hidden="true"></span>`;
            threadScroll.scrollTop = threadScroll.scrollHeight;
          }
        }, 88);
        emitSummary();
      }

      const composer = createAIComposer(composerSlot, {
        value: DEFAULT_DRAFT,
        attachments: defaultDemoAttachments(),
        allowDraftWhileStreaming: stateParams.draftWhileStreaming !== "lock",
        durations: {
          menu: stateParams.menuDuration,
          grow: stateParams.growDuration,
          easing: stateParams.easing
        },
        onSubmit(payload) {
          appendStreamedTurn(payload);
        },
        onStop() {
          stopStreamTimer();
          if (activeStreamBodyEl) {
            const plain = activeStreamBodyEl.textContent || "";
            activeStreamBodyEl.textContent = plain ? `${plain} · Stopped by user` : "Generation stopped by user.";
            activeStreamBodyEl = null;
          }
          emitSummary();
        },
        onAttachmentsChange() { emitSummary(); },
        onModeChange() { emitSummary(); },
        onError() { emitSummary(); },
        onChange() { emitSummary(); }
      });

      function emitSummary() {
        const snap = composer.getState();
        ctx.emitState(`In Context (${activeThreadId}) · ${snap.disabled ? "Disabled" : snap.status} · ${snap.selectedModel}`);
      }

      function applyDemoState(preset) {
        stopStreamTimer();
        stateParams.demoState = preset;
        if (preset === "ready") {
          composer.setDisabled(false);
          composer.clearError();
          composer.setStatus("idle");
        } else if (preset === "streaming") {
          composer.setDisabled(false);
          composer.clearError();
          appendStreamedTurn({
            text: composer.getValue() || DEFAULT_DRAFT,
            model: composer.getState().selectedModel,
            activeTools: composer.getState().activeTools,
            attachments: composer.getState().attachments
          });
        } else if (preset === "error") {
          composer.setDisabled(false);
          composer.setStatus("idle");
          composer.triggerError({
            code: "FILE_TOO_LARGE",
            message: "diagram-raw.psd exceeds the 25 MB limit (42.8 MB). Draft preserved.",
            file: { name: "diagram-raw.psd", size: 44879052 }
          });
        } else if (preset === "disabled") {
          composer.clearError();
          composer.setStatus("idle");
          composer.setDisabled(true);
        }
        emitSummary();
      }

      function onSidebarClick(e) {
        const thBtn = e.target.closest("[data-thread-id]");
        if (thBtn) {
          const nextId = thBtn.getAttribute("data-thread-id");
          const found = CONTEXT_THREADS.find((t) => t.id === nextId);
          if (found) {
            stopStreamTimer();
            composer.setStatus("idle");
            activeThreadId = found.id;
            renderSidebar();
            renderBaseThread(found);
            emitSummary();
          }
          return;
        }
        const wsBtn = e.target.closest("[data-attach-ws]");
        if (wsBtn) {
          const fileObj = WORKSPACE_FILES.find((f) => f.id === wsBtn.getAttribute("data-attach-ws"));
          if (fileObj) {
            const cur = composer.getState().attachments;
            if (!cur.some((a) => a.name === fileObj.name)) {
              composer.setAttachments(cur.concat([Object.assign({}, fileObj, { id: `ws-${Date.now()}` })]));
              emitSummary();
            }
            composer.focus();
          }
        }
      }

      function onNewThread() {
        stopStreamTimer();
        composer.setStatus("idle");
        composer.clearError();
        composer.setValue("");
        titleEl.textContent = "New coding thread";
        repoEl.textContent = "web-app / main";
        messagesWrap.innerHTML = `<div class="aic-ctx-assistant"><div class="aic-ctx-assistant-meta"><span>Kestrel Workspace</span><span>·</span><span>Simulated session</span></div><div>Ready for a new prompt. Drop files below, attach workspace files from the sidebar, or type <code>/</code> for quick commands.</div></div>`;
        composer.focus();
        emitSummary();
      }

      threadsWrap.addEventListener("click", onSidebarClick);
      filesWrap.addEventListener("click", onSidebarClick);
      newThreadBtn.addEventListener("click", onNewThread);

      renderSidebar();
      renderBaseThread(CONTEXT_THREADS[0]);
      applyDemoState(stateParams.demoState);

      ctx.onCleanup(() => {
        stopStreamTimer();
        threadsWrap.removeEventListener("click", onSidebarClick);
        filesWrap.removeEventListener("click", onSidebarClick);
        newThreadBtn.removeEventListener("click", onNewThread);
        composer.destroy();
      });

      return {
        getStateSummary() {
          const snap = composer.getState();
          return `In Context · ${snap.disabled ? "Disabled" : snap.status} · ${snap.selectedModel}`;
        },
        setParam(key, val) {
          if (key === "menuDuration") {
            stateParams.menuDuration = clamp(numOr(val, 180), 120, 260);
            composer.setConfig({ durations: { menu: stateParams.menuDuration } });
          } else if (key === "growDuration") {
            stateParams.growDuration = clamp(numOr(val, 200), 120, 280);
            composer.setConfig({ durations: { grow: stateParams.growDuration } });
          } else if (key === "easing") {
            stateParams.easing = String(val || "cubic-bezier(0.22, 1, 0.36, 1)");
            composer.setConfig({ durations: { easing: stateParams.easing } });
          } else if (key === "draftWhileStreaming") {
            stateParams.draftWhileStreaming = String(val || "allow");
            composer.setConfig({ allowDraftWhileStreaming: stateParams.draftWhileStreaming !== "lock" });
            emitSummary();
          } else if (key === "demoState") {
            applyDemoState(String(val || "ready"));
          }
        },
        reset() {
          stopStreamTimer();
          activeThreadId = CONTEXT_THREADS[0].id;
          renderSidebar();
          renderBaseThread(CONTEXT_THREADS[0]);
          composer.reset();
          emitSummary();
        },
        destroy() {
          stopStreamTimer();
          composer.destroy();
        }
      };
    }
  });
})();
