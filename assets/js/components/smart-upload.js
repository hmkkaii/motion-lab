/*
 * Motion Lab — Smart Upload (Formal Production Component 19 of 20)
 * Decoupled, embeddable upload controller + whole-canvas drop-intent overlay
 * + 3-mode non-blocking queue surface (expanded / minimized / completed-summary).
 *
 * Host contract:
 *   window.MotionLabSmartUpload.create(container, config)
 *   Zero hardcoded host workspace chrome, folders, or demo media paths inside create().
 */
(function (global) {
  "use strict";

  const DEFAULT_MAX_BYTES = 25 * 1024 * 1024; // 25 MB
  const DEFAULT_ALLOWED = [".png", ".jpg", ".jpeg", ".webp", ".svg", ".pdf"];
  const DEFAULT_SIM_LABEL = "本地模拟上传 · 不发往远端服务器";

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function numOr(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBytes(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b < 1024) return `${Math.round(b)} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  function extOf(name) {
    const s = String(name || "");
    const idx = s.lastIndexOf(".");
    return idx >= 0 ? s.slice(idx).toLowerCase() : "";
  }

  function normalizeExts(list) {
    if (!Array.isArray(list) || !list.length) return DEFAULT_ALLOWED.slice();
    const out = [];
    list.forEach((raw) => {
      const cleaned = String(raw || "").trim().toLowerCase();
      if (!cleaned) return;
      const withDot = cleaned.startsWith(".") ? cleaned : `.${cleaned}`;
      if (!out.includes(withDot)) out.push(withDot);
    });
    return out.length ? out : DEFAULT_ALLOWED.slice();
  }

  function makeUniqueName(name, existingNames) {
    const ext = extOf(name);
    const stem = ext ? name.slice(0, -ext.length) : name;
    let n = 2;
    let candidate = `${stem} (${n})${ext}`;
    while (existingNames.has(candidate.toLowerCase())) {
      n += 1;
      candidate = `${stem} (${n})${ext}`;
    }
    return candidate;
  }

  const ICON_UPLOAD =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>';
  const ICON_WARN =
    '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  const ICON_CHECK =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8.5L6.2 11.5L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /**
   * Default explicit local simulated upload transport.
   * Never sends bytes to any remote server.
   * Supports determinate byte ticks, unknown-duration verifying handoff,
   * single-file failure simulation, and AbortSignal cancellation.
   */
  function defaultLocalMockAdapter(ctx) {
    const { item, signal, onProgress, onPhase } = ctx;
    return new Promise((resolve, reject) => {
      if (signal && signal.aborted) {
        reject(Object.assign(new Error("已取消上传"), { code: "ABORTED" }));
        return;
      }

      const shouldFailOnce = Boolean(item.mockFailOnce) && item.attempts === 1;
      const failAt = clamp(numOr(item.mockFailAt, 58), 12, 92);
      const unknownDuration = Boolean(item.mockUnknownVerify);
      const speedStep = clamp(numOr(item.mockStep, 12), 4, 34);
      const tickMs = clamp(numOr(item.mockTickMs, 150), 50, 500);
      const verifyMs = clamp(numOr(item.mockVerifyMs, 1150), 250, 4000);
      let pct = 0;
      let timer = null;

      function cleanup() {
        if (timer) {
          global.clearTimeout(timer);
          timer = null;
        }
      }

      function onAbort() {
        cleanup();
        reject(Object.assign(new Error("已取消上传"), { code: "ABORTED" }));
      }

      if (signal) {
        signal.addEventListener("abort", onAbort, { once: true });
      }

      onPhase("uploading");

      function tick() {
        if (signal && signal.aborted) return;
        pct = Math.min(100, pct + speedStep + Math.round(Math.random() * 5));
        if (shouldFailOnce && pct >= failAt) {
          onProgress(failAt);
          cleanup();
          if (signal) signal.removeEventListener("abort", onAbort);
          reject(Object.assign(new Error("模拟传输超时，未影响队列其余文件"), { code: "NETWORK_TIMEOUT" }));
          return;
        }
        onProgress(pct);
        if (pct < 100) {
          timer = global.setTimeout(tick, tickMs);
        } else if (unknownDuration) {
          // Bytes done -> enter unknown-duration verifying phase (ZERO fake percentages!)
          onPhase("verifying");
          timer = global.setTimeout(() => {
            if (signal && signal.aborted) return;
            if (signal) signal.removeEventListener("abort", onAbort);
            resolve({ ok: true, simulated: true });
          }, verifyMs);
        } else {
          timer = global.setTimeout(() => {
            if (signal && signal.aborted) return;
            if (signal) signal.removeEventListener("abort", onAbort);
            resolve({ ok: true, simulated: true });
          }, 160);
        }
      }

      timer = global.setTimeout(tick, 110);
    });
  }

  /**
   * Decoupled, embeddable Smart Upload controller.
   * Mounts ONLY hidden file input, drop-intent overlay, and 3-mode upload queue surface.
   */
  function create(container, config) {
    if (!container) {
      throw new Error("MotionLabSmartUpload.create requires a valid container element");
    }

    const rawCfg = config || {};
    const presentation = rawCfg.presentation === "embedded" ? "embedded" : "floating";
    const contained = Boolean(rawCfg.contained) && presentation === "floating";
    const uploadAdapter = typeof rawCfg.uploadAdapter === "function" ? rawCfg.uploadAdapter : defaultLocalMockAdapter;
    const isSimulated = rawCfg.isSimulated !== undefined ? Boolean(rawCfg.isSimulated) : uploadAdapter === defaultLocalMockAdapter;

    const opts = {
      targetLabel: String(rawCfg.targetLabel || "当前目录"),
      presentation,
      contained,
      dropTarget: rawCfg.dropTarget !== undefined
        ? rawCfg.dropTarget
        : (presentation === "floating" && !contained ? global : container),
      maxFileSizeBytes: Math.max(1024, numOr(rawCfg.maxFileSizeBytes, DEFAULT_MAX_BYTES)),
      allowedExts: normalizeExts(rawCfg.allowedExts),
      concurrency: clamp(Math.round(numOr(rawCfg.concurrency, 2)), 1, 8),
      autoSummaryOnComplete: rawCfg.autoSummaryOnComplete !== false,
      uploadAdapter,
      isSimulated,
      simulationLabel: String(rawCfg.simulationLabel || DEFAULT_SIM_LABEL),
      getExistingNames: typeof rawCfg.getExistingNames === "function" ? rawCfg.getExistingNames : null,
      existingNames: Array.isArray(rawCfg.existingNames) ? rawCfg.existingNames.slice() : [],
      defaultCategory: String(rawCfg.defaultCategory || "general"),
      isReducedMotion: typeof rawCfg.isReducedMotion === "function" ? rawCfg.isReducedMotion : null,
      onAssetCommitted: typeof rawCfg.onAssetCommitted === "function" ? rawCfg.onAssetCommitted : null,
      onLocateAsset: typeof rawCfg.onLocateAsset === "function" ? rawCfg.onLocateAsset : null,
      onQueueChange: typeof rawCfg.onQueueChange === "function" ? rawCfg.onQueueChange : null,
      onDisplayModeChange: typeof rawCfg.onDisplayModeChange === "function" ? rawCfg.onDisplayModeChange : null
    };

    const allowedAccept = opts.allowedExts.join(",");
    const allowedHint = opts.allowedExts.map((e) => e.replace(/^\./, "").toUpperCase()).join(" / ");
    const maxSizeLabel = formatBytes(opts.maxFileSizeBytes);

    // State
    let destroyed = false;
    let seq = 1;
    let batchSeq = 1;
    let currentBatchId = 1;
    let dragDepth = 0;
    let queueOpen = presentation === "embedded" ? rawCfg.open !== false : Boolean(rawCfg.open);
    let displayMode = ["expanded", "minimized", "completed-summary"].includes(rawCfg.displayMode)
      ? rawCfg.displayMode
      : "expanded";
    let conflictExpanded = Boolean(rawCfg.conflictExpanded);
    let applyPolicyToAll = false;
    let batchConflictPolicy = null;
    let autoSummaryTimer = null;
    let autoSummaryToken = 0;
    let userExpandedAfterFinish = false;

    const queue = [];
    const pendingConflicts = [];
    const rowNodes = new Map(); // id -> DOM refs for in-place patching
    const ownedObjectUrls = new Map(); // item.id -> { url, committed }
    let staticExistingNames = opts.existingNames.slice();

    let lastHeadActionSig = "";
    let lastConflictSig = "";
    let lastMiniActionSig = "";

    // Build controller-only DOM
    const hostEl = document.createElement("div");
    hostEl.className = `ml-su-host${presentation === "embedded" ? " is-embedded-host" : ""}`;

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.multiple = true;
    fileInput.hidden = true;
    fileInput.accept = allowedAccept;
    fileInput.setAttribute("aria-label", "选择上传文件");

    const dropOverlay = document.createElement("div");
    dropOverlay.className = `ml-su-drop-overlay${(presentation === "embedded" || contained) ? " is-scoped" : ""}`;
    dropOverlay.setAttribute("aria-hidden", "true");
    dropOverlay.innerHTML = `
      <div class="ml-su-drop-pill">
        ${ICON_UPLOAD}
        <span data-su-drop-target></span>
      </div>
      <div class="ml-su-drop-hint" data-su-drop-hint></div>
    `;
    const dropTargetLabelEl = dropOverlay.querySelector("[data-su-drop-target]");
    const dropHintEl = dropOverlay.querySelector("[data-su-drop-hint]");

    function syncDropCopy() {
      dropTargetLabelEl.textContent = `松开即可导入至「${opts.targetLabel}」`;
      dropHintEl.textContent = `支持 ${allowedHint} · 单文件上限 ${maxSizeLabel} · 自动检测重名`;
    }
    syncDropCopy();

    const queueEl = document.createElement("section");
    queueEl.className = [
      "ml-su-queue",
      presentation === "embedded" ? "is-embedded" : "is-floating",
      contained ? "is-contained" : "",
      `is-mode-${displayMode}`,
      queueOpen ? "is-open" : ""
    ].filter(Boolean).join(" ");
    queueEl.setAttribute("aria-label", "上传任务队列");
    queueEl.setAttribute("aria-live", "polite");

    queueEl.innerHTML = `
      <div class="ml-su-sheet-handle" aria-hidden="true"></div>

      <!-- Expanded Mode Panel -->
      <div class="ml-su-panel-expanded" data-su-panel-expanded>
        <div class="ml-su-queue-head">
          <div class="ml-su-queue-head-top">
            <div class="ml-su-queue-title-wrap">
              <div class="ml-su-queue-title-row">
                <span class="ml-su-status-dot" data-su-head-dot></span>
                <div class="ml-su-queue-title" data-su-head-title>上传队列</div>
              </div>
              <div class="ml-su-counts" data-su-head-counts></div>
            </div>
            <div class="ml-su-queue-head-actions" data-su-head-actions></div>
          </div>
          <div class="ml-su-global-prog" data-su-global-prog hidden>
            <div class="ml-su-global-prog-meta" data-su-global-meta></div>
            <div class="ml-su-progress-track" data-su-global-track>
              <div class="ml-su-progress-fill" data-su-global-fill></div>
            </div>
          </div>
        </div>

        <div class="ml-su-queue-body" data-su-body>
          <div class="ml-su-conflict-task" data-su-conflict-task hidden></div>
          <div class="ml-su-queue-empty" data-su-empty>拖入文件或点击上传按钮开始队列传输</div>
        </div>

        <div class="ml-su-queue-foot">
          <span data-su-sim-label></span>
          <span data-su-foot-right>单文件失败不阻塞其余队列</span>
        </div>
      </div>

      <!-- Minimized Mode Bar / Mobile Bottom Bar -->
      <div class="ml-su-panel-minimized" data-su-panel-minimized>
        <div class="ml-su-mini-inner">
          <div class="ml-su-mini-left">
            <span class="ml-su-status-dot" data-su-mini-dot></span>
            <div class="ml-su-mini-copy">
              <div class="ml-su-mini-title" data-su-mini-title>上传进行中</div>
              <div class="ml-su-mini-sub" data-su-mini-sub></div>
            </div>
          </div>
          <div class="ml-su-mini-actions" data-su-mini-actions></div>
        </div>
        <div class="ml-su-progress-track ml-su-mini-track" data-su-mini-track hidden>
          <div class="ml-su-progress-fill" data-su-mini-fill></div>
        </div>
      </div>

      <!-- Completed Summary Strip -->
      <div class="ml-su-panel-summary" data-su-panel-summary>
        <div class="ml-su-summary-inner">
          <div class="ml-su-summary-left">
            <span class="ml-su-summary-icon">${ICON_CHECK}</span>
            <div class="ml-su-summary-copy">
              <div class="ml-su-summary-title" data-su-summary-title>全部导入完成</div>
              <div class="ml-su-summary-sub" data-su-summary-sub></div>
            </div>
          </div>
          <div class="ml-su-summary-actions">
            <button type="button" class="ml-su-q-btn is-accent" data-su-act="details">查看明细</button>
            <button type="button" class="ml-su-q-btn" data-su-act="clear">清除</button>
            <button type="button" class="ml-su-q-btn" data-su-act="close" aria-label="关闭队列面板">关闭</button>
          </div>
        </div>
      </div>
    `;

    hostEl.append(fileInput, dropOverlay, queueEl);
    container.appendChild(hostEl);

    // Cached refs
    const headDotEl = queueEl.querySelector("[data-su-head-dot]");
    const headTitleEl = queueEl.querySelector("[data-su-head-title]");
    const headCountsEl = queueEl.querySelector("[data-su-head-counts]");
    const headActionsEl = queueEl.querySelector("[data-su-head-actions]");
    const globalProgEl = queueEl.querySelector("[data-su-global-prog]");
    const globalMetaEl = queueEl.querySelector("[data-su-global-meta]");
    const globalTrackEl = queueEl.querySelector("[data-su-global-track]");
    const globalFillEl = queueEl.querySelector("[data-su-global-fill]");
    const bodyEl = queueEl.querySelector("[data-su-body]");
    const conflictTaskEl = queueEl.querySelector("[data-su-conflict-task]");
    const emptyEl = queueEl.querySelector("[data-su-empty]");
    const simLabelEl = queueEl.querySelector("[data-su-sim-label]");
    const footRightEl = queueEl.querySelector("[data-su-foot-right]");

    const miniDotEl = queueEl.querySelector("[data-su-mini-dot]");
    const miniTitleEl = queueEl.querySelector("[data-su-mini-title]");
    const miniSubEl = queueEl.querySelector("[data-su-mini-sub]");
    const miniActionsEl = queueEl.querySelector("[data-su-mini-actions]");
    const miniTrackEl = queueEl.querySelector("[data-su-mini-track]");
    const miniFillEl = queueEl.querySelector("[data-su-mini-fill]");

    const summaryTitleEl = queueEl.querySelector("[data-su-summary-title]");
    const summarySubEl = queueEl.querySelector("[data-su-summary-sub]");

    simLabelEl.textContent = opts.isSimulated ? opts.simulationLabel : "已接入宿主上传通道";

    // Summary strip static button bindings
    queueEl.querySelector('[data-su-act="details"]').addEventListener("click", () => {
      userExpandedAfterFinish = true;
      setDisplayMode("expanded");
    });
    queueEl.querySelector('[data-su-act="clear"]').addEventListener("click", () => {
      clearFinished(true);
    });
    queueEl.querySelector('[data-su-act="close"]').addEventListener("click", () => {
      closeQueue();
    });

    function isReducedMotionNow() {
      if (opts.isReducedMotion) return Boolean(opts.isReducedMotion());
      if (container.closest && container.closest(".ml-reduced-motion")) return true;
      return Boolean(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function cancelAutoSummary() {
      autoSummaryToken += 1;
      if (autoSummaryTimer) {
        global.clearTimeout(autoSummaryTimer);
        autoSummaryTimer = null;
      }
    }

    function revokeItemUrl(itemId, force) {
      const rec = ownedObjectUrls.get(itemId);
      if (!rec) return;
      if (rec.committed && !force) return;
      try {
        URL.revokeObjectURL(rec.url);
      } catch (_) {}
      ownedObjectUrls.delete(itemId);
    }

    function buildExistingNameSet() {
      const set = new Set();
      const source = opts.getExistingNames ? opts.getExistingNames() : staticExistingNames;
      if (source && typeof source[Symbol.iterator] === "function") {
        for (const name of source) {
          if (name) set.add(String(name).toLowerCase());
        }
      }
      queue.forEach((q) => {
        if (q.status !== "cancelled" && q.status !== "failed") {
          set.add(q.name.toLowerCase());
        }
      });
      pendingConflicts.forEach((c) => set.add(c.name.toLowerCase()));
      return set;
    }

    function validateEntry(entry) {
      const ext = extOf(entry.name);
      if (!opts.allowedExts.includes(ext)) {
        return `不支持 ${ext || "该"} 格式，仅允许 ${allowedHint}`;
      }
      if (entry.size > opts.maxFileSizeBytes) {
        return `文件大小 ${formatBytes(entry.size)} 超出 ${maxSizeLabel} 上限`;
      }
      return null;
    }

    function createQueueItem(raw, batchId) {
      const id = `q-${seq++}`;
      const name = String(raw.name || "untitled");
      const isImage = /\.(png|jpg|jpeg|webp|svg)$/i.test(name);
      let previewUrl = raw.previewUrl || null;
      if (!previewUrl && raw.file && isImage && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        previewUrl = URL.createObjectURL(raw.file);
        ownedObjectUrls.set(id, { url: previewUrl, committed: false });
      }
      return {
        id,
        batchId,
        file: raw.file || null,
        name,
        originalName: name,
        size: Math.max(0, numOr(raw.size, 0)),
        category: raw.category || opts.defaultCategory,
        dimensions: raw.dimensions || (isImage ? "本地图像" : "文档资源"),
        previewUrl,
        fit: raw.fit || null,
        status: raw.presetStatus || "queued", // queued | uploading | verifying | completed | failed | cancelled
        progress: clamp(numOr(raw.presetProgress, 0), 0, 100),
        errorMsg: String(raw.presetError || ""),
        unrecoverableValidation: Boolean(raw.unrecoverableValidation),
        attempts: numOr(raw.presetAttempts, 0),
        runToken: 0,
        controller: null,
        conflictAction: raw.conflictAction || null,
        replaceExisting: raw.conflictAction === "replace",
        committedAssetId: raw.committedAssetId || null,
        // Local simulation hints (ignored by custom host uploadAdapters)
        mockFailOnce: Boolean(raw.mockFailOnce),
        mockFailAt: raw.mockFailAt || 58,
        mockUnknownVerify: Boolean(raw.mockUnknownVerify),
        mockTickMs: raw.mockTickMs || 150,
        mockVerifyMs: raw.mockVerifyMs || 1150,
        mockStep: raw.mockStep || 12
      };
    }

    function computeMetrics() {
      let done = 0;
      let queued = 0;
      let uploading = 0;
      let verifying = 0;
      let failed = 0;
      let retryableFailed = 0;
      let cancelled = 0;

      let activeTransferTotalBytes = 0;
      let activeTransferLoadedBytes = 0;
      let batchTransferTotalBytes = 0;
      let batchTransferLoadedBytes = 0;

      queue.forEach((q) => {
        if (q.status === "completed") {
          done += 1;
          if (q.batchId === currentBatchId && q.size > 0) {
            batchTransferTotalBytes += q.size;
            batchTransferLoadedBytes += q.size;
          }
        } else if (q.status === "queued") {
          queued += 1;
          if (q.size > 0) {
            activeTransferTotalBytes += q.size;
            batchTransferTotalBytes += q.size;
          }
        } else if (q.status === "uploading") {
          uploading += 1;
          if (q.size > 0) {
            const loaded = (q.size * q.progress) / 100;
            activeTransferTotalBytes += q.size;
            activeTransferLoadedBytes += loaded;
            batchTransferTotalBytes += q.size;
            batchTransferLoadedBytes += loaded;
          }
        } else if (q.status === "verifying") {
          verifying += 1;
        } else if (q.status === "failed") {
          failed += 1;
          if (!q.unrecoverableValidation) retryableFailed += 1;
        } else if (q.status === "cancelled") {
          cancelled += 1;
        }
      });

      const processing = queued + uploading + verifying;
      const conflicts = pendingConflicts.length;
      const attention = failed + conflicts;
      const total = queue.length + conflicts;

      // Honest global progress:
      // - Never fabricate % during exclusively unknown-duration verifying phase!
      // - When determinate transfer & verifying coexist, show determinate transfer % separately from verifying count!
      let globalProgress;
      if (processing === 0) {
        globalProgress = { mode: "idle", percent: null, loadedBytes: 0, totalBytes: 0, verifyingCount: 0 };
      } else if (uploading === 0 && queued === 0 && verifying > 0) {
        globalProgress = { mode: "indeterminate", percent: null, loadedBytes: 0, totalBytes: 0, verifyingCount: verifying };
      } else if (verifying > 0 && activeTransferTotalBytes > 0) {
        const pct = clamp(Math.round((activeTransferLoadedBytes / activeTransferTotalBytes) * 100), 0, 100);
        globalProgress = {
          mode: "determinate",
          percent: pct,
          loadedBytes: Math.round(activeTransferLoadedBytes),
          totalBytes: Math.round(activeTransferTotalBytes),
          verifyingCount: verifying
        };
      } else if (batchTransferTotalBytes > 0) {
        const pct = clamp(Math.round((batchTransferLoadedBytes / batchTransferTotalBytes) * 100), 0, 100);
        globalProgress = {
          mode: "determinate",
          percent: pct,
          loadedBytes: Math.round(batchTransferLoadedBytes),
          totalBytes: Math.round(batchTransferTotalBytes),
          verifyingCount: verifying
        };
      } else {
        globalProgress = { mode: "indeterminate", percent: null, loadedBytes: 0, totalBytes: 0, verifyingCount: verifying };
      }

      return {
        total,
        done,
        queued,
        uploading,
        verifying,
        processing,
        failed,
        retryableFailed,
        cancelled,
        pendingConflicts: conflicts,
        attention,
        globalProgress
      };
    }

    function buildSnapshot(m) {
      const metrics = m || computeMetrics();
      return {
        open: queueOpen,
        displayMode,
        concurrency: opts.concurrency,
        conflictExpanded,
        counts: {
          total: metrics.total,
          done: metrics.done,
          processing: metrics.processing,
          uploading: metrics.uploading,
          verifying: metrics.verifying,
          queued: metrics.queued,
          failed: metrics.failed,
          retryableFailed: metrics.retryableFailed,
          cancelled: metrics.cancelled,
          pendingConflicts: metrics.pendingConflicts,
          attention: metrics.attention
        },
        globalProgress: Object.assign({}, metrics.globalProgress),
        items: queue.map((q) => ({
          id: q.id,
          name: q.name,
          size: q.size,
          status: q.status,
          progress: q.progress,
          errorMsg: q.errorMsg,
          conflictAction: q.conflictAction,
          committedAssetId: q.committedAssetId
        })),
        pendingConflicts: pendingConflicts.map((c) => ({ id: c.id, name: c.name, size: c.size }))
      };
    }

    function setDisplayMode(nextMode, silent) {
      const valid = nextMode === "minimized" || nextMode === "completed-summary" ? nextMode : "expanded";
      const changed = displayMode !== valid;
      displayMode = valid;
      if (valid === "expanded") cancelAutoSummary();
      renderQueue();
      if (changed && !silent && opts.onDisplayModeChange) {
        opts.onDisplayModeChange(displayMode, buildSnapshot());
      }
    }

    function openQueue(mode) {
      queueOpen = true;
      if (mode) displayMode = mode;
      renderQueue();
    }

    function closeQueue() {
      cancelAutoSummary();
      queueOpen = false;
      renderQueue();
    }

    function resolveConflictItem(item, policy) {
      if (policy === "skip") {
        item.status = "cancelled";
        item.errorMsg = "已跳过重名文件";
        item.conflictAction = "skip";
        revokeItemUrl(item.id, false);
        queue.push(item);
      } else if (policy === "keep-both") {
        const names = buildExistingNameSet();
        item.name = makeUniqueName(item.name, names);
        item.conflictAction = "keep-both";
        item.replaceExisting = false;
        queue.push(item);
      } else if (policy === "replace") {
        // SAFE REPLACE SEMANTICS:
        // Never delete or alter the existing asset here!
        // Only tag conflictAction='replace'; host replaces ONLY if upload succeeds.
        item.conflictAction = "replace";
        item.replaceExisting = true;
        queue.push(item);
      }
      pumpQueue();
      renderQueue();
      if (policy === "skip") maybeScheduleAutoSummary();
    }

    function resolveConflict(policy, applyAll) {
      if (!pendingConflicts.length) return;
      if (applyAll !== undefined) applyPolicyToAll = Boolean(applyAll);
      if (applyPolicyToAll) batchConflictPolicy = policy;
      const current = pendingConflicts.shift();
      resolveConflictItem(current, policy);
      if (applyPolicyToAll && pendingConflicts.length) {
        while (pendingConflicts.length) {
          resolveConflictItem(pendingConflicts.shift(), batchConflictPolicy);
        }
      }
      if (!pendingConflicts.length) {
        conflictExpanded = false;
      }
      renderQueue();
    }

    function enqueueEntries(entries) {
      if (!entries || !entries.length || destroyed) return;
      cancelAutoSummary();
      userExpandedAfterFinish = false;

      // Start fresh batch id when queue had no active items
      const hadActive = queue.some((q) => q.status === "queued" || q.status === "uploading" || q.status === "verifying");
      if (!hadActive) {
        batchSeq += 1;
        currentBatchId = batchSeq;
        applyPolicyToAll = false;
        batchConflictPolicy = null;
      }

      queueOpen = true;
      // Preserve minimized mode if user intentionally minimized during active background work;
      // only pop out of completed-summary into expanded when new files arrive!
      if (displayMode === "completed-summary") {
        displayMode = "expanded";
      }

      const seenNames = buildExistingNameSet();
      entries.forEach((raw) => {
        const item = createQueueItem(raw, currentBatchId);
        const validationErr = validateEntry(item);
        if (validationErr) {
          item.status = "failed";
          item.errorMsg = validationErr;
          item.unrecoverableValidation = true;
          revokeItemUrl(item.id, false);
          queue.push(item);
          return;
        }
        const key = item.name.toLowerCase();
        if (seenNames.has(key)) {
          if (applyPolicyToAll && batchConflictPolicy) {
            resolveConflictItem(item, batchConflictPolicy);
            seenNames.add(item.name.toLowerCase());
          } else {
            pendingConflicts.push(item);
          }
        } else {
          seenNames.add(key);
          queue.push(item);
        }
      });

      pumpQueue();
      renderQueue();
    }

    function enqueueFiles(fileList, extraMeta) {
      const list = Array.from(fileList || []);
      if (!list.length) return;
      const meta = extraMeta || {};
      enqueueEntries(
        list.map((f) =>
          Object.assign(
            {
              file: f,
              name: f.name,
              size: f.size,
              category: opts.defaultCategory
            },
            meta
          )
        )
      );
    }

    function startItem(item) {
      if (destroyed) return;
      item.runToken += 1;
      const token = item.runToken;
      item.attempts += 1;
      item.status = "uploading";
      item.progress = 0;
      item.errorMsg = "";

      const controller = new AbortController();
      item.controller = controller;
      renderQueue();

      Promise.resolve()
        .then(() =>
          opts.uploadAdapter({
            file: item.file,
            item,
            signal: controller.signal,
            onProgress(pct) {
              if (destroyed || item.runToken !== token || item.status !== "uploading") return;
              item.progress = Math.max(item.progress, clamp(Math.round(numOr(pct, 0)), 0, 100));
              renderQueue();
            },
            onPhase(phase) {
              if (destroyed || item.runToken !== token || item.status === "cancelled") return;
              if (phase === "uploading" || phase === "verifying") {
                item.status = phase;
                renderQueue();
              }
            }
          })
        )
        .then((result) => {
          if (destroyed || item.runToken !== token || item.status === "cancelled") return;
          item.status = "completed";
          item.progress = 100;
          item.controller = null;

          // Mark owned object URL as committed so clearFinished() does not break live host thumbnails
          const urlRec = ownedObjectUrls.get(item.id);
          if (urlRec) urlRec.committed = true;

          // Safe commit: emit ONLY after upload + verify succeeds!
          const assetPayload = {
            id: `asset-${item.id}`,
            name: item.name,
            originalName: item.originalName,
            size: item.size,
            category: item.category,
            dimensions: item.dimensions,
            previewUrl: item.previewUrl,
            fit: item.fit,
            replaceExisting: Boolean(item.replaceExisting),
            conflictAction: item.conflictAction,
            updatedAt: "刚刚",
            result: result || null
          };

          if (opts.onAssetCommitted) {
            const returned = opts.onAssetCommitted(assetPayload, item);
            if (typeof returned === "string" && returned) {
              item.committedAssetId = returned;
            } else if (returned && typeof returned.id === "string") {
              item.committedAssetId = returned.id;
            } else {
              item.committedAssetId = assetPayload.id;
            }
          } else {
            item.committedAssetId = assetPayload.id;
          }

          pumpQueue();
          renderQueue();
          maybeScheduleAutoSummary();
        })
        .catch((err) => {
          if (destroyed || item.runToken !== token) return;
          item.controller = null;
          if (item.status === "cancelled" || (err && err.code === "ABORTED")) {
            item.status = "cancelled";
            item.errorMsg = "已取消上传";
          } else {
            // Safe Replace-Existing: on failure, onAssetCommitted is NEVER called -> original asset stays untouched!
            item.status = "failed";
            item.errorMsg = (err && err.message) || "上传失败，可单独重试";
          }
          // Single-file failure NEVER blocks sibling uploads in the queue!
          pumpQueue();
          renderQueue();
        });
    }

    function pumpQueue() {
      if (destroyed) return;
      const running = queue.filter((q) => q.status === "uploading" || q.status === "verifying").length;
      let slots = Math.max(0, opts.concurrency - running);
      for (const item of queue) {
        if (slots <= 0) break;
        if (item.status === "queued") {
          startItem(item);
          slots -= 1;
        }
      }
    }

    function maybeScheduleAutoSummary() {
      if (!opts.autoSummaryOnComplete || userExpandedAfterFinish || destroyed) return;
      const m = computeMetrics();
      if (m.processing === 0 && m.failed === 0 && m.pendingConflicts === 0 && m.done > 0) {
        if (displayMode === "expanded" || displayMode === "minimized") {
          cancelAutoSummary();
          const token = ++autoSummaryToken;
          const delay = isReducedMotionNow() ? 20 : 480;
          autoSummaryTimer = global.setTimeout(() => {
            if (destroyed || token !== autoSummaryToken) return;
            const latest = computeMetrics();
            if (
              latest.processing === 0 &&
              latest.failed === 0 &&
              latest.pendingConflicts === 0 &&
              latest.done > 0 &&
              (displayMode === "expanded" || displayMode === "minimized")
            ) {
              setDisplayMode("completed-summary");
            }
          }, delay);
        }
      }
    }

    function retryItem(id) {
      const item = queue.find((q) => q.id === id);
      if (!item || item.unrecoverableValidation) return;
      cancelAutoSummary();
      userExpandedAfterFinish = false;
      item.runToken += 1;
      if (item.controller) {
        item.controller.abort();
        item.controller = null;
      }
      item.status = "queued";
      item.progress = 0;
      item.errorMsg = "";
      pumpQueue();
      renderQueue();
    }

    function cancelItem(id) {
      const item = queue.find((q) => q.id === id);
      if (!item) return;
      item.runToken += 1;
      item.status = "cancelled";
      item.errorMsg = item.replaceExisting ? "已取消替换（原文件未改动）" : "已取消上传";
      if (item.controller) {
        item.controller.abort();
        item.controller = null;
      }
      revokeItemUrl(item.id, false);
      pumpQueue();
      renderQueue();
      maybeScheduleAutoSummary();
    }

    function retryAllFailed() {
      cancelAutoSummary();
      userExpandedAfterFinish = false;
      let retried = 0;
      queue.forEach((item) => {
        if (item.status === "failed" && !item.unrecoverableValidation) {
          item.runToken += 1;
          item.status = "queued";
          item.progress = 0;
          item.errorMsg = "";
          retried += 1;
        }
      });
      if (retried > 0) {
        pumpQueue();
        renderQueue();
      }
    }

    function cancelAllActive() {
      cancelAutoSummary();
      queue.forEach((item) => {
        if (item.status === "queued" || item.status === "uploading" || item.status === "verifying") {
          item.runToken += 1;
          item.status = "cancelled";
          item.errorMsg = item.replaceExisting ? "已取消替换（原文件未改动）" : "已批量取消";
          if (item.controller) {
            item.controller.abort();
            item.controller = null;
          }
          revokeItemUrl(item.id, false);
        }
      });
      renderQueue();
    }

    function removeRowDom(id) {
      const refs = rowNodes.get(id);
      if (refs && refs.row && refs.row.parentNode) {
        refs.row.parentNode.removeChild(refs.row);
      }
      rowNodes.delete(id);
    }

    function clearFinished(closeIfEmpty) {
      cancelAutoSummary();
      for (let i = queue.length - 1; i >= 0; i -= 1) {
        const q = queue[i];
        if (q.status === "completed" || q.status === "cancelled" || q.status === "failed") {
          revokeItemUrl(q.id, false);
          removeRowDom(q.id);
          queue.splice(i, 1);
        }
      }
      if (closeIfEmpty && queue.length === 0 && pendingConflicts.length === 0) {
        if (presentation === "floating") queueOpen = false;
        displayMode = "expanded";
      }
      renderQueue();
    }

    function reset() {
      cancelAutoSummary();
      cancelAllActive();
      queue.forEach((q) => {
        revokeItemUrl(q.id, false);
        removeRowDom(q.id);
      });
      pendingConflicts.forEach((c) => revokeItemUrl(c.id, false));
      queue.length = 0;
      pendingConflicts.length = 0;
      conflictExpanded = false;
      applyPolicyToAll = false;
      batchConflictPolicy = null;
      userExpandedAfterFinish = false;
      lastConflictSig = "";
      lastHeadActionSig = "";
      lastMiniActionSig = "";
      if (presentation === "floating") queueOpen = false;
      displayMode = "expanded";
      renderQueue();
    }

    /**
     * Hydrate deterministic queue snapshot (for preview states or restored sessions).
     * Items without presetStatus start live; items with presetStatus stay at that exact state until interacted with.
     */
    function seedState(snapshot) {
      reset();
      const snap = snapshot || {};
      batchSeq += 1;
      currentBatchId = batchSeq;
      if (Array.isArray(snap.pendingConflicts)) {
        snap.pendingConflicts.forEach((raw) => {
          pendingConflicts.push(createQueueItem(raw, currentBatchId));
        });
      }
      if (Array.isArray(snap.items)) {
        snap.items.forEach((raw) => {
          queue.push(createQueueItem(raw, currentBatchId));
        });
      }
      conflictExpanded = Boolean(snap.conflictExpanded);
      queueOpen = snap.open !== false;
      if (snap.displayMode) displayMode = snap.displayMode;
      if (snap.userExpandedAfterFinish) userExpandedAfterFinish = true;
      pumpQueue();
      renderQueue();
    }

    // ---- Render: Grouped Duplicate Conflict Task (Expand-on-Demand, Restrained Surface) ----
    function renderConflictTask() {
      const count = pendingConflicts.length;
      const sig = count
        ? `${pendingConflicts[0].id}:${count}:${conflictExpanded}:${applyPolicyToAll}`
        : "none";
      if (sig === lastConflictSig) return;
      lastConflictSig = sig;

      if (!count) {
        conflictTaskEl.hidden = true;
        conflictTaskEl.innerHTML = "";
        return;
      }

      const next = pendingConflicts[0];
      const moreCount = count - 1;
      const checkboxLabel = moreCount > 0
        ? `对剩余 ${moreCount} 项重名应用相同策略`
        : "对剩余重名应用相同策略";

      conflictTaskEl.hidden = false;
      conflictTaskEl.innerHTML = `
        <div class="ml-su-conflict-row">
          <div class="ml-su-conflict-icon" aria-hidden="true">${ICON_WARN}</div>
          <div class="ml-su-conflict-meta">
            <div class="ml-su-conflict-title">
              <span class="ml-su-tag-warn">需处理任务</span>
              <span>${count} 项重名待确认</span>
            </div>
            <div class="ml-su-conflict-sub" title="${esc(next.name)}">
              ${esc(next.name)}${moreCount > 0 ? ` 等 ${count} 项` : ""} · 其余上传不受影响
            </div>
          </div>
          <div class="ml-su-q-actions">
            <button type="button" class="ml-su-q-btn is-warning" data-su-conflict-toggle aria-expanded="${conflictExpanded ? "true" : "false"}">
              ${conflictExpanded ? "收起" : "展开处理"}
            </button>
          </div>
        </div>
        <div class="ml-su-conflict-drawer" ${conflictExpanded ? "" : "hidden"}>
          <div class="ml-su-conflict-file-desc">
            目标「${esc(opts.targetLabel)}」已存在同名文件 <strong>${esc(next.name)}</strong>（${esc(formatBytes(next.size))}），请选择处理策略：
          </div>
          <div class="ml-su-conflict-actions">
            <button type="button" class="ml-su-q-btn is-solid" data-cact="keep-both">保留两者（自动重命名）</button>
            <button type="button" class="ml-su-q-btn is-outlined" data-cact="replace">替换现有</button>
            <button type="button" class="ml-su-q-btn is-outlined" data-cact="skip">跳过</button>
          </div>
          <div class="ml-su-conflict-safe-note">选择「替换现有」仅在新文件上传成功后才覆盖原文件；失败或取消时原文件保持不变。</div>
          <label class="ml-su-conflict-all">
            <input type="checkbox" data-su-conflict-all ${applyPolicyToAll ? "checked" : ""} />
            <span>${esc(checkboxLabel)}</span>
          </label>
        </div>
      `;

      const toggleBtn = conflictTaskEl.querySelector("[data-su-conflict-toggle]");
      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          conflictExpanded = !conflictExpanded;
          renderConflictTask();
        });
      }

      const chk = conflictTaskEl.querySelector("[data-su-conflict-all]");
      if (chk) {
        chk.addEventListener("change", () => {
          applyPolicyToAll = chk.checked;
        });
      }

      conflictTaskEl.querySelectorAll("[data-cact]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const policy = btn.dataset.cact;
          const useAll = chk ? chk.checked : applyPolicyToAll;
          resolveConflict(policy, useAll);
        });
      });
    }

    // ---- Render: In-Place Queue Row Patching (NEVER wipes innerHTML on progress ticks!) ----
    function ensureQueueRow(item) {
      let refs = rowNodes.get(item.id);
      if (refs) return refs;

      const row = document.createElement("div");
      row.className = "ml-su-q-row";
      row.dataset.queueId = item.id;

      const thumb = document.createElement("div");
      thumb.className = "ml-su-q-thumb";
      if (item.previewUrl) {
        const img = document.createElement("img");
        img.src = item.previewUrl;
        img.alt = "";
        thumb.appendChild(img);
      } else {
        thumb.textContent = extOf(item.name).slice(1).toUpperCase() || "FILE";
      }

      const info = document.createElement("div");
      info.className = "ml-su-q-info";

      const top = document.createElement("div");
      top.className = "ml-su-q-top";
      const nameEl = document.createElement("span");
      nameEl.className = "ml-su-q-name";
      const sizeEl = document.createElement("span");
      sizeEl.className = "ml-su-q-size";
      top.append(nameEl, sizeEl);

      const track = document.createElement("div");
      track.className = "ml-su-progress-track";
      const fill = document.createElement("div");
      fill.className = "ml-su-progress-fill";
      track.appendChild(fill);

      const statusEl = document.createElement("div");
      statusEl.className = "ml-su-q-status";
      const statusDot = document.createElement("span");
      statusDot.className = "ml-su-q-status-dot";
      statusDot.setAttribute("aria-hidden", "true");
      const statusText = document.createElement("span");
      statusText.className = "ml-su-q-status-text";
      statusEl.append(statusDot, statusText);

      info.append(top, track, statusEl);

      const actions = document.createElement("div");
      actions.className = "ml-su-q-actions";

      row.append(thumb, info, actions);
      bodyEl.appendChild(row);

      refs = { row, thumb, nameEl, sizeEl, track, fill, statusEl, statusDot, statusText, actions, lastActionMode: "" };
      rowNodes.set(item.id, refs);
      return refs;
    }

    function patchQueueRow(item) {
      const refs = ensureQueueRow(item);
      refs.row.className = `ml-su-q-row is-${item.status}`;
      refs.nameEl.textContent = item.name;
      refs.nameEl.title = item.name;
      refs.sizeEl.textContent = formatBytes(item.size);

      if (item.status === "queued") {
        refs.track.hidden = false;
        refs.track.classList.remove("is-indeterminate");
        refs.fill.style.transform = "scaleX(0)";
        refs.statusEl.className = "ml-su-q-status is-queued";
        refs.statusText.textContent = item.replaceExisting
          ? "等待队列槽位（成功后覆盖原文件）"
          : "等待队列槽位";
      } else if (item.status === "uploading") {
        refs.track.hidden = false;
        refs.track.classList.remove("is-indeterminate");
        refs.fill.style.transform = `scaleX(${(item.progress / 100).toFixed(3)})`;
        const loaded = formatBytes(Math.round((item.size * item.progress) / 100));
        refs.statusEl.className = "ml-su-q-status is-uploading";
        refs.statusText.textContent = `上传中 ${item.progress}% · ${loaded} / ${formatBytes(item.size)}`;
      } else if (item.status === "verifying") {
        refs.track.hidden = false;
        if (!refs.track.classList.contains("is-indeterminate")) {
          refs.fill.style.transform = "";
          refs.track.classList.add("is-indeterminate");
        }
        refs.statusEl.className = "ml-su-q-status is-verifying";
        // STRICTLY ZERO fake percentages in verifying phase!
        refs.statusText.textContent = "已传输 · 正在校验并生成缩略图（耗时未知）";
      } else if (item.status === "completed") {
        refs.track.hidden = true;
        refs.track.classList.remove("is-indeterminate");
        refs.statusEl.className = "ml-su-q-status is-completed";
        refs.statusText.textContent = item.replaceExisting
          ? `已覆盖更新至「${opts.targetLabel}」`
          : `已同步至「${opts.targetLabel}」`;
      } else if (item.status === "failed") {
        refs.track.hidden = true;
        refs.track.classList.remove("is-indeterminate");
        refs.statusEl.className = "ml-su-q-status is-failed";
        const suffix = item.replaceExisting ? "（原文件保持不变）" : "";
        refs.statusText.textContent = `${item.errorMsg || "上传失败"}${suffix}`;
      } else if (item.status === "cancelled") {
        refs.track.hidden = true;
        refs.track.classList.remove("is-indeterminate");
        refs.statusEl.className = "ml-su-q-status is-cancelled";
        refs.statusText.textContent = item.errorMsg || "已取消";
      }

      // Rebuild per-row button ONLY when action mode changes (preserves keyboard focus!)
      let actionMode = "none";
      if (item.status === "queued" || item.status === "uploading" || item.status === "verifying") {
        actionMode = "cancel";
      } else if (item.status === "failed" && !item.unrecoverableValidation) {
        actionMode = "retry";
      } else if (item.status === "cancelled" && item.conflictAction !== "skip") {
        actionMode = "reupload";
      } else if (item.status === "completed" && item.committedAssetId && opts.onLocateAsset) {
        actionMode = `locate:${item.committedAssetId}`;
      }

      if (refs.lastActionMode !== actionMode) {
        refs.lastActionMode = actionMode;
        refs.actions.innerHTML = "";
        if (actionMode === "cancel") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn is-danger";
          btn.textContent = "取消";
          btn.addEventListener("click", () => cancelItem(item.id));
          refs.actions.appendChild(btn);
        } else if (actionMode === "retry") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn is-accent";
          btn.textContent = "重试";
          btn.addEventListener("click", () => retryItem(item.id));
          refs.actions.appendChild(btn);
        } else if (actionMode === "reupload") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn is-accent";
          btn.textContent = "重传";
          btn.addEventListener("click", () => retryItem(item.id));
          refs.actions.appendChild(btn);
        } else if (actionMode.startsWith("locate:")) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn";
          btn.textContent = "定位";
          btn.addEventListener("click", () => {
            if (opts.onLocateAsset) opts.onLocateAsset(item.committedAssetId, item);
          });
          refs.actions.appendChild(btn);
        }
      }
    }

    function applyProgressTrack(trackEl, fillEl, gp) {
      if (gp.mode === "idle") {
        trackEl.hidden = true;
        trackEl.classList.remove("is-indeterminate");
        return;
      }
      trackEl.hidden = false;
      if (gp.mode === "indeterminate") {
        if (!trackEl.classList.contains("is-indeterminate")) {
          fillEl.style.transform = "";
          trackEl.classList.add("is-indeterminate");
        }
      } else {
        trackEl.classList.remove("is-indeterminate");
        fillEl.style.transform = `scaleX(${((gp.percent || 0) / 100).toFixed(3)})`;
      }
    }

    function renderQueue() {
      if (destroyed) return;
      const m = computeMetrics();
      const gp = m.globalProgress;

      queueEl.classList.toggle("is-open", queueOpen);
      queueEl.classList.toggle("is-mode-expanded", displayMode === "expanded");
      queueEl.classList.toggle("is-mode-minimized", displayMode === "minimized");
      queueEl.classList.toggle("is-mode-completed-summary", displayMode === "completed-summary");

      // Determine global status tone & headline
      let tone = "idle";
      let headline = "上传队列";
      if (m.processing > 0) {
        tone = "active";
        headline = m.attention > 0 ? "正在上传 · 有待处理项" : "正在上传";
      } else if (m.pendingConflicts > 0 && m.failed > 0) {
        tone = "error";
        headline = "上传已暂停 · 需确认与重试";
      } else if (m.pendingConflicts > 0) {
        tone = "warning";
        headline = "待确认重名文件";
      } else if (m.failed > 0) {
        tone = "error";
        headline = m.done > 0 ? "部分文件上传失败" : "上传未完成";
      } else if (m.done > 0) {
        tone = "success";
        headline = "全部上传完成";
      } else if (m.cancelled > 0) {
        tone = "idle";
        headline = "上传已取消";
      }

      headDotEl.className = `ml-su-status-dot${tone !== "idle" ? ` is-${tone}` : ""}`;
      headTitleEl.textContent = headline;

      // Clear global count summary: Completed / Processing / Needs Attention
      const attentionClass = m.failed > 0 ? "is-attention" : (m.pendingConflicts > 0 ? "is-warning" : "");
      headCountsEl.innerHTML = `
        <span class="ml-su-count-chip${m.done > 0 ? " is-done" : ""}">已完成 <strong>${m.done}</strong></span>
        <span class="ml-su-count-chip${m.processing > 0 ? " is-active" : ""}">处理中 <strong>${m.processing}</strong></span>
        <span class="ml-su-count-chip ${attentionClass}">待处理 <strong>${m.attention}</strong></span>
      `;

      // Honest global progress bar inside expanded header
      if (gp.mode === "idle") {
        globalProgEl.hidden = true;
      } else {
        globalProgEl.hidden = false;
        applyProgressTrack(globalTrackEl, globalFillEl, gp);
        if (gp.mode === "indeterminate") {
          globalMetaEl.className = "ml-su-global-prog-meta is-verifying";
          globalMetaEl.innerHTML = `
            <span>字节已传完 · ${gp.verifyingCount || m.processing} 项校验处理中</span>
            <span>耗时未知</span>
          `;
        } else if (gp.verifyingCount > 0) {
          globalMetaEl.className = "ml-su-global-prog-meta";
          globalMetaEl.innerHTML = `
            <span>传输中 ${gp.percent}%（另有 ${gp.verifyingCount} 项校验中，耗时未知）</span>
            <span>${esc(formatBytes(gp.loadedBytes))} / ${esc(formatBytes(gp.totalBytes))}</span>
          `;
        } else {
          globalMetaEl.className = "ml-su-global-prog-meta";
          globalMetaEl.innerHTML = `
            <span>总体传输 ${gp.percent}%</span>
            <span>${esc(formatBytes(gp.loadedBytes))} / ${esc(formatBytes(gp.totalBytes))}</span>
          `;
        }
      }

      // Expanded header actions (only rebuild when signature changes -> keeps focus!)
      const canClose = m.processing === 0 && m.pendingConflicts === 0;
      const headSig = `${m.retryableFailed > 0}:${m.processing > 0}:${canClose}:${presentation}`;
      if (headSig !== lastHeadActionSig) {
        lastHeadActionSig = headSig;
        headActionsEl.innerHTML = "";
        if (m.retryableFailed > 0) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn is-accent";
          btn.textContent = "全部重试";
          btn.addEventListener("click", retryAllFailed);
          headActionsEl.appendChild(btn);
        }
        if (m.processing > 0) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-su-q-btn is-danger";
          btn.textContent = "全部取消";
          btn.addEventListener("click", cancelAllActive);
          headActionsEl.appendChild(btn);
        }
        const minBtn = document.createElement("button");
        minBtn.type = "button";
        minBtn.className = "ml-su-q-btn";
        minBtn.setAttribute("aria-label", "最小化上传队列");
        minBtn.textContent = "最小化";
        minBtn.addEventListener("click", () => setDisplayMode("minimized"));
        headActionsEl.appendChild(minBtn);

        if (canClose && presentation === "floating") {
          const closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.className = "ml-su-q-btn";
          closeBtn.setAttribute("aria-label", "关闭队列面板");
          closeBtn.textContent = "✕";
          closeBtn.addEventListener("click", closeQueue);
          headActionsEl.appendChild(closeBtn);
        }
      }

      // Conflict task + rows
      emptyEl.hidden = queue.length > 0 || pendingConflicts.length > 0;
      renderConflictTask();
      queue.forEach(patchQueueRow);

      // Footer right side status or Clear link
      const finishedCount = m.done + m.cancelled + m.failed;
      if (m.processing === 0 && finishedCount > 0) {
        if (!footRightEl.querySelector("[data-su-clear-link]")) {
          footRightEl.innerHTML = '<button type="button" class="ml-su-foot-link" data-su-clear-link>清除已完成记录</button>';
          footRightEl.querySelector("[data-su-clear-link]").addEventListener("click", () => clearFinished(false));
        }
      } else {
        footRightEl.textContent = `并发 ${opts.concurrency} · 单文件失败不阻塞其余队列`;
      }

      // ---- Render Minimized Bar (Desktop Pill / Mobile Full-Width 52px Bar) ----
      miniDotEl.className = `ml-su-status-dot${tone !== "idle" ? ` is-${tone}` : ""}`;
      if (gp.mode === "determinate") {
        miniTitleEl.textContent = gp.verifyingCount > 0
          ? `传输 ${gp.percent}% · ${gp.verifyingCount} 项校验中`
          : `正在上传 ${gp.percent}%`;
      } else if (gp.mode === "indeterminate") {
        miniTitleEl.textContent = `校验处理中（耗时未知）`;
      } else if (m.attention > 0) {
        miniTitleEl.textContent = `需处理 ${m.attention} 项`;
      } else if (m.done > 0) {
        miniTitleEl.textContent = `已完成 ${m.done} 项导入`;
      } else {
        miniTitleEl.textContent = "上传队列";
      }
      miniSubEl.textContent = `已完成 ${m.done} · 处理中 ${m.processing} · 待处理 ${m.attention}`;
      applyProgressTrack(miniTrackEl, miniFillEl, gp);

      const miniSig = `${m.processing === 0 && m.pendingConflicts === 0}:${presentation}`;
      if (miniSig !== lastMiniActionSig) {
        lastMiniActionSig = miniSig;
        miniActionsEl.innerHTML = "";
        const expBtn = document.createElement("button");
        expBtn.type = "button";
        expBtn.className = "ml-su-q-btn is-accent";
        expBtn.textContent = "展开";
        expBtn.addEventListener("click", () => {
          userExpandedAfterFinish = true;
          setDisplayMode("expanded");
        });
        miniActionsEl.appendChild(expBtn);

        if (m.processing === 0 && m.pendingConflicts === 0 && presentation === "floating") {
          const closeBtn = document.createElement("button");
          closeBtn.type = "button";
          closeBtn.className = "ml-su-q-btn";
          closeBtn.setAttribute("aria-label", "关闭队列");
          closeBtn.textContent = "✕";
          closeBtn.addEventListener("click", closeQueue);
          miniActionsEl.appendChild(closeBtn);
        }
      }

      // ---- Render Completed Summary Strip ----
      summaryTitleEl.textContent = m.done > 0
        ? `已完成 ${m.done} 项导入至「${opts.targetLabel}」`
        : "队列处理已完成";
      const extraNote = m.cancelled > 0 ? ` · 已跳过/取消 ${m.cancelled} 项` : "";
      summarySubEl.textContent = `${opts.isSimulated ? "本地模拟上传" : "已同步至工作空间"}${extraNote}`;

      if (opts.onQueueChange) {
        opts.onQueueChange(buildSnapshot(m));
      }
    }

    // ---- File picker & Ref-counted Drop Intent listeners ----
    function onFileInputChange() {
      const files = Array.from(fileInput.files || []);
      fileInput.value = "";
      if (files.length) enqueueFiles(files);
    }
    fileInput.addEventListener("change", onFileInputChange);

    function hasFiles(e) {
      return Boolean(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files"));
    }

    function setDropIntentPreview(active) {
      const on = Boolean(active);
      dropOverlay.classList.toggle("is-active", on);
      dropOverlay.setAttribute("aria-hidden", String(!on));
    }

    function onDragEnter(e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth += 1;
      setDropIntentPreview(true);
    }

    function onDragOver(e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    }

    function onDragLeave(e) {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) setDropIntentPreview(false);
    }

    function onDrop(e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth = 0;
      setDropIntentPreview(false);
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) enqueueFiles(files);
    }

    const dropEl = opts.dropTarget;
    if (dropEl && typeof dropEl.addEventListener === "function") {
      dropEl.addEventListener("dragenter", onDragEnter);
      dropEl.addEventListener("dragover", onDragOver);
      dropEl.addEventListener("dragleave", onDragLeave);
      dropEl.addEventListener("drop", onDrop);
    }

    renderQueue();

    return {
      openFilePicker() {
        fileInput.click();
      },
      enqueueFiles,
      enqueueEntries,
      retryItem,
      retryAllFailed,
      cancelItem,
      cancelAllActive,
      resolveConflict,
      clearFinished,
      reset,
      seedState,
      openQueue,
      closeQueue,
      setDisplayMode,
      setConflictExpanded(expanded) {
        conflictExpanded = Boolean(expanded);
        renderConflictTask();
      },
      setConcurrency(n) {
        opts.concurrency = clamp(Math.round(numOr(n, 2)), 1, 8);
        pumpQueue();
        renderQueue();
      },
      setExistingNames(names) {
        staticExistingNames = Array.isArray(names) ? names.slice() : [];
      },
      setTargetLabel(label) {
        opts.targetLabel = String(label || "当前目录");
        syncDropCopy();
        renderQueue();
      },
      setDropIntentPreview,
      getState: () => buildSnapshot(),
      destroy() {
        if (destroyed) return;
        destroyed = true;
        cancelAutoSummary();
        queue.forEach((item) => {
          item.runToken += 1;
          if (item.controller) {
            item.controller.abort();
            item.controller = null;
          }
        });
        ownedObjectUrls.forEach((rec) => {
          try {
            URL.revokeObjectURL(rec.url);
          } catch (_) {}
        });
        ownedObjectUrls.clear();
        fileInput.removeEventListener("change", onFileInputChange);
        if (dropEl && typeof dropEl.removeEventListener === "function") {
          dropEl.removeEventListener("dragenter", onDragEnter);
          dropEl.removeEventListener("dragover", onDragOver);
          dropEl.removeEventListener("dragleave", onDragLeave);
          dropEl.removeEventListener("drop", onDrop);
        }
        rowNodes.clear();
        if (hostEl.parentNode) hostEl.parentNode.removeChild(hostEl);
      }
    };
  }

  global.MotionLabSmartUpload = {
    create,
    defaultLocalMockAdapter,
    formatBytes,
    makeUniqueName
  };

  /* ==========================================================================
   * MOTION LAB STUDIO VAULT CONTEXT BUILDER (Used strictly by mountContext)
   * ========================================================================== */
  function buildStudioVaultDemoData(assetBase) {
    const base = String(assetBase || "./assets/media/phase06").replace(/\/+$/, "");
    const initialAssets = [
      {
        id: "sv-1",
        name: "arc01-sage-studio.png",
        size: Math.round(3.1 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        updatedAt: "12 分钟前",
        fit: "contain",
        previewUrl: `${base}/prod-lamp-sage.png`
      },
      {
        id: "sv-2",
        name: "arc01-obsidian-studio.png",
        size: Math.round(3.2 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        updatedAt: "38 分钟前",
        fit: "contain",
        previewUrl: `${base}/prod-lamp-obsidian.png`
      },
      {
        id: "sv-3",
        name: "kama02-clay-pour.png",
        size: Math.round(2.8 * 1024 * 1024),
        category: "lifestyle",
        dimensions: "1440×1800",
        updatedAt: "2 小时前",
        fit: "contain",
        previewUrl: `${base}/prod-carafe-clay.png`
      },
      {
        id: "sv-4",
        name: "slab03-bronze-top.png",
        size: Math.round(3.6 * 1024 * 1024),
        category: "lifestyle",
        dimensions: "1440×1800",
        updatedAt: "昨天",
        fit: "contain",
        previewUrl: `${base}/prod-tray-bronze.png`
      },
      {
        id: "sv-5",
        name: "slab03-silver-detail.png",
        size: Math.round(2.9 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        updatedAt: "2 天前",
        fit: "contain",
        previewUrl: `${base}/prod-tray-silver.png`
      },
      {
        id: "sv-6",
        name: "sora-packaging-dieline-v2.pdf",
        size: Math.round(4.2 * 1024 * 1024),
        category: "spec",
        dimensions: "PDF · 6 页",
        updatedAt: "4 天前",
        previewUrl: null
      }
    ];

    const demoBatch = [
      {
        name: "arc01-chalk-hero-4k.png",
        size: Math.round(3.4 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        fit: "contain",
        previewUrl: `${base}/prod-lamp-chalk.png`,
        mockUnknownVerify: true,
        mockStep: 15,
        mockTickMs: 150,
        mockVerifyMs: 1250
      },
      {
        name: "tone04-oat-front-raw.png",
        size: Math.round(4.8 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        fit: "contain",
        previewUrl: `${base}/prod-speaker-oat.png`,
        mockFailOnce: true,
        mockFailAt: 58,
        mockStep: 13,
        mockTickMs: 165
      },
      {
        name: "arc01-sage-studio.png",
        size: Math.round(3.3 * 1024 * 1024),
        category: "studio",
        dimensions: "1440×1800",
        fit: "contain",
        previewUrl: `${base}/prod-lamp-sage.png`,
        mockStep: 16,
        mockTickMs: 145
      },
      {
        name: "kama02-slate-detail.png",
        size: Math.round(2.1 * 1024 * 1024),
        category: "lifestyle",
        dimensions: "1440×1800",
        fit: "contain",
        previewUrl: `${base}/prod-carafe-slate.png`,
        mockStep: 15,
        mockTickMs: 150
      }
    ];

    return { base, initialAssets, demoBatch };
  }

  /* ==========================================================================
   * MOTION LAB COMPONENT REGISTRY ENTRY (19 of 20)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "smart-upload",
    title: "Smart Upload",
    category: "Productivity",
    version: "2.2.0",
    sourceFile: "assets/js/components/smart-upload.js",
    tagline: "Decoupled non-blocking upload controller with whole-canvas drop-intent overlay, honest determinate-to-indeterminate verifying handoff, restrained semantic status markers, grouped expand-on-demand duplicate resolution, three display modes, and a dedicated mobile bottom bar and sheet.",
    triggers: "Drag & Drop · File Picker · Cancel / Retry · Grouped Conflict Drawer · Minimize / Expand · Completed Summary · Explicit Locate",
    tokens: "--ml-color-elevated; --ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-accent; --ml-color-success; --ml-color-warning; --ml-color-error; --ml-r-8; --ml-r-12; --ml-r-16; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: true, pause: false },
    controls: [
      {
        key: "demoState",
        label: "Queue State",
        type: "select",
        value: "workspace",
        options: [
          { value: "workspace", label: "Interactive Workspace" },
          { value: "active-recovery", label: "Active + Failure & Conflict" },
          { value: "minimized", label: "Minimized Background Pill" },
          { value: "completed-summary", label: "Completed Summary Strip" }
        ]
      },
      {
        key: "concurrency",
        label: "Concurrency",
        type: "range",
        min: 1,
        max: 4,
        step: 1,
        unit: "x",
        value: 2
      }
    ],
    designDependencies: {
      primitives: [
        "Decoupled headless-friendly upload controller mounting only drop-intent overlay and queue surface",
        "Restrained 2.5px semantic left-stripe file rows without heavy full-row warning or error background washes",
        "Grouped expand-on-demand duplicate conflict task with safe post-success replacement semantics",
        "Three-mode responsive queue (desktop floating card or embedded panel plus dedicated 680px mobile bottom bar and sheet)"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-elevated",
        "--ml-color-stage-bg",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-color-accent-hover",
        "--ml-color-accent-soft",
        "--ml-color-accent-contrast",
        "--ml-color-success",
        "--ml-color-success-soft",
        "--ml-color-warning",
        "--ml-color-warning-soft",
        "--ml-color-error",
        "--ml-color-error-soft",
        "--ml-color-focus",
        "--ml-material-translucent-bg",
        "--ml-material-translucent-blur",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-dur-base",
        "--ml-ease-smooth-out",
        "--ml-elevation-md",
        "--ml-elevation-lg"
      ],
      localTokens: [
        "Determinate 140ms linear scaleX progress continuity -> indeterminate verifying shimmer without fake percentages"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + AbortController + ref-counted DragEvent guard + pluggable uploadAdapter)"
      ]
    },
    designNotes: {
      problem: "Default giant dashed upload boxes waste primary canvas space, modal blockers freeze browsing during transfers, fake 99% bars mislead users during unknown-duration server checks, and loud red or yellow full-row washes overwhelm queues when single files fail or collide.",
      states: [
        "Drop Intent — Hidden by default; ref-counted dragenter reveals a crisp translucent canvas border and pill without child dragleave flicker.",
        "Expanded Queue — Shows global summary counts (completed / processing / needs-attention), honest byte progress separated from unknown-duration verifying, grouped duplicate conflict drawer, and in-place patched file rows.",
        "Minimized Background Pill — Collapses to a compact floating bar (52px full-width bottom bar on mobile) while active uploads continue running uninterrupted.",
        "Completed Summary — Calm strip summarizing finished imports with Details / Clear / Close actions.",
        "Safe Failure & Conflict Recovery — Single-file failures never halt siblings; choosing Replace Existing never mutates or deletes the original asset until the replacement upload actually succeeds."
      ],
      motionPrinciple: "Applies drop-intent, progress-continuity, and queue-reconciliation discipline: 150ms smooth-out drop overlay, 140ms linear monotonic scaleX transfer bars transitioning seamlessly into calm indeterminate shimmer during verifying, and full Reduced Motion compliance.",
      useWhen: [
        "Asset libraries, cloud drives, media workspaces, and document portals where users upload multiple files while continuing to browse, filter, or select existing items."
      ],
      avoidWhen: [
        "Single required form-field file attachments inside a short linear submission form where no persistent workspace exists."
      ],
      decisions: [
        "Decoupled upload controller and queue surface completely from host workspace layout so any page can embed or float it via presentation mode and callbacks.",
        "Replaced full-row error tints and large yellow conflict banners with crisp 2.5px left semantic stripes and an expand-on-demand Needs Attention conflict task.",
        "Separated determinate byte transfer percentages strictly from unknown-duration verifying phases so users never see fabricated progress numbers.",
        "Enforced explicit user-triggered asset location via onLocateAsset while prohibiting forced host scroll on background completions."
      ],
      accessibility: [
        "Uses aria-live polite queue announcements, keyboard-focusable controls preserved across in-place progress patches, explicit aria-expanded toggles on the conflict drawer, 36px+ mobile touch targets, and complete prefers-reduced-motion guards."
      ]
    },
    integrationGuide: {
      summary: "Mount a decoupled upload controller via window.MotionLabSmartUpload.create(container, config). Provide your own uploadAdapter for S3 / Tus / XHR uploads and wire getExistingNames / onAssetCommitted / onLocateAsset to integrate cleanly with any host list or grid.",
      configSchema: [
        "presentation ('floating' | 'embedded') / contained (boolean) / dropTarget (EventTarget | null)",
        "targetLabel (string) / concurrency (1..8) / maxFileSizeBytes (number) / allowedExts (string array)",
        "displayMode ('expanded' | 'minimized' | 'completed-summary') / autoSummaryOnComplete (boolean)",
        "uploadAdapter (async fn receiving file / item / signal / onProgress / onPhase) / isSimulated (boolean) / simulationLabel (string)",
        "getExistingNames (fn returning existing filename strings for collision detection)"
      ],
      events: [
        "onAssetCommitted(assetPayload / item) — fires ONLY after upload and verification succeed (safe replaceExisting flag)",
        "onLocateAsset(assetId / item) — fires ONLY when user explicitly clicks Locate on a completed row",
        "onQueueChange(snapshot) / onDisplayModeChange(mode / snapshot)"
      ],
      lifecycle: [
        "Instance methods: openFilePicker() / enqueueFiles(files) / enqueueEntries(entries) / retryItem(id) / retryAllFailed() / cancelItem(id) / cancelAllActive() / resolveConflict(policy / applyAll) / setDisplayMode(mode) / setConcurrency(n) / clearFinished() / reset() / getState() / destroy()",
        "destroy() aborts active AbortControllers, invalidates in-flight runTokens, removes drop listeners, and revokes owned ObjectURLs."
      ],
      hostSnippet: "const cfg = {};\ncfg.targetLabel = 'Studio Assets';\ncfg.presentation = 'floating';\ncfg.concurrency = 2;\ncfg.getExistingNames = () => library.map((a) => a.name);\ncfg.uploadAdapter = myUploadTransport;\ncfg.onAssetCommitted = (asset) => commitIntoLibrary(asset);\ncfg.onLocateAsset = (id) => scrollToAndHighlight(id);\nconst uploader = window.MotionLabSmartUpload.create(document.getElementById('upload-root'), cfg);"
    },
    getExportCode(p) {
      const conc = clamp(Math.round(numOr(p && p.concurrency, 2)), 1, 4);
      const validStates = ["workspace", "active-recovery", "minimized", "completed-summary"];
      const initState = p && validStates.includes(p.demoState) ? p.demoState : "workspace";
      const startMin = initState === "minimized";
      const html = `<div class="su-demo">
  <div class="su-bar">
    <strong>Smart Upload · Standalone Queue</strong>
    <div class="su-btns">
      <button type="button" id="su-add">模拟批量上传</button>
      <button type="button" id="su-mode">${startMin ? "展开队列" : "切换最小化"}</button>
    </div>
  </div>
  <section class="su-queue${startMin ? " is-min" : ""}" id="su-q" data-init-state="${initState}" aria-live="polite">
    <div class="su-head">
      <div>
        <div class="su-title" id="su-title">上传队列</div>
        <div class="su-counts" id="su-counts">已完成 0 · 处理中 0 · 待处理 0</div>
      </div>
      <button type="button" class="su-link" id="su-retry-all" hidden>全部重试</button>
    </div>
    <div class="su-conflict" id="su-conflict" hidden></div>
    <div class="su-list" id="su-list"></div>
    <div class="su-foot">本地模拟上传 · 不发往远端服务器 · 并发 ${conc}x</div>
  </section>
</div>`;
      const css = `.su-demo { width: 100%; max-width: 440px; font-family: system-ui, sans-serif; color: #14161a; display: flex; flex-direction: column; gap: 12px; }
.su-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 13px; }
.su-btns { display: flex; gap: 6px; }
.su-btns button, .su-link { height: 30px; padding: 0 10px; border-radius: 8px; border: 1px solid rgba(20,22,26,.16); background: #fff; color: #14161a; font: inherit; font-size: 12px; cursor: pointer; }
.su-queue { border-radius: 14px; border: 1px solid rgba(20,22,26,.18); background: #fff; box-shadow: 0 14px 36px -14px rgba(20,22,26,.18); overflow: hidden; }
.su-head { padding: 12px 14px; border-bottom: 1px solid rgba(20,22,26,.10); display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.su-title { font-size: 13px; font-weight: 600; }
.su-counts { font-size: 11.5px; color: #5f6572; font-variant-numeric: tabular-nums; margin-top: 2px; }
.su-conflict { position: relative; padding: 10px 14px; border-bottom: 1px solid rgba(20,22,26,.10); font-size: 12px; }
.su-conflict::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2.5px; background: #a15307; }
.su-row { position: relative; padding: 10px 14px; border-bottom: 1px solid rgba(20,22,26,.08); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.su-row::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 2.5px; background: transparent; }
.su-row.is-failed::before { background: #c81e1e; }
.su-row.is-uploading::before, .su-row.is-verifying::before { background: #2257f2; }
.su-row.is-completed::before { background: #0a7c56; }
.su-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.su-name { font-size: 12px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.su-status { font-size: 11px; color: #5f6572; }
.su-row.is-failed .su-status { color: #c81e1e; }
.su-row.is-completed .su-status { color: #0a7c56; }
.su-row.is-verifying .su-status { color: #2257f2; }
.su-track { height: 3.5px; border-radius: 99px; background: #efeee8; overflow: hidden; position: relative; }
.su-fill { position: absolute; inset: 0; background: #2257f2; transform-origin: left center; transform: scaleX(0); transition: transform 140ms linear; }
.su-track.is-indet .su-fill { width: 44%; transform: none; animation: suIndet 1.2s ease-in-out infinite; }
@keyframes suIndet { 0% { transform: translateX(-45%); } 50% { transform: translateX(140%); } 100% { transform: translateX(-45%); } }
.su-foot { padding: 8px 14px; font-size: 11px; color: #5f6572; background: #faf9f6; border-top: 1px solid rgba(20,22,26,.08); }
.su-queue.is-min .su-list, .su-queue.is-min .su-conflict, .su-queue.is-min .su-foot { display: none; }`;
      const js = `const CONCURRENCY = ${conc};
const INIT_STATE = "${initState}";
const listEl = document.getElementById("su-list");
const countsEl = document.getElementById("su-counts");
const titleEl = document.getElementById("su-title");
const conflictEl = document.getElementById("su-conflict");
const retryAllBtn = document.getElementById("su-retry-all");
const modeBtn = document.getElementById("su-mode");
const queueEl = document.getElementById("su-q");
const items = [];
let conflict = null;
let seq = 1;

function render() {
  const done = items.filter((i) => i.status === "completed").length;
  const active = items.filter((i) => ["queued", "uploading", "verifying"].includes(i.status)).length;
  const failed = items.filter((i) => i.status === "failed").length;
  titleEl.textContent = active ? "正在上传" : failed ? "部分文件上传失败" : done ? "全部上传完成" : "上传队列";
  countsEl.textContent = "已完成 " + done + " · 处理中 " + active + " · 待处理 " + (failed + (conflict ? 1 : 0));
  retryAllBtn.hidden = failed === 0;
  conflictEl.hidden = !conflict;
  if (conflict) {
    conflictEl.innerHTML = '<div><strong>需处理任务</strong> · 重名文件 ' + conflict.name + '</div><div style="margin-top:6px;display:flex;gap:6px;"><button type="button" class="su-link" id="c-keep">保留两者</button><button type="button" class="su-link" id="c-rep">替换现有</button><button type="button" class="su-link" id="c-skip">跳过</button></div>';
    conflictEl.querySelector("#c-keep").onclick = () => { items.push({ ...conflict, name: conflict.name.replace(".png", " (2).png"), status: "queued" }); conflict = null; pump(); render(); };
    conflictEl.querySelector("#c-rep").onclick = () => { items.push({ ...conflict, status: "queued" }); conflict = null; pump(); render(); };
    conflictEl.querySelector("#c-skip").onclick = () => { conflict = null; render(); };
  }
  items.forEach((it) => {
    let row = listEl.querySelector('[data-id="' + it.id + '"]');
    if (!row) {
      row = document.createElement("div");
      row.className = "su-row";
      row.dataset.id = it.id;
      row.innerHTML = '<div class="su-info"><div class="su-name"></div><div class="su-track"><div class="su-fill"></div></div><div class="su-status"></div></div><button type="button" class="su-link" hidden>重试</button>';
      row.querySelector("button").onclick = () => { it.status = "queued"; it.progress = 0; pump(); render(); };
      listEl.appendChild(row);
    }
    row.className = "su-row is-" + it.status;
    row.querySelector(".su-name").textContent = it.name;
    const track = row.querySelector(".su-track");
    const fill = row.querySelector(".su-fill");
    const st = row.querySelector(".su-status");
    const btn = row.querySelector("button");
    btn.hidden = it.status !== "failed";
    track.hidden = it.status === "completed" || it.status === "failed";
    track.classList.toggle("is-indet", it.status === "verifying");
    if (it.status === "uploading") {
      fill.style.transform = "scaleX(" + (it.progress / 100).toFixed(3) + ")";
      st.textContent = "上传中 " + it.progress + "%";
    } else if (it.status === "verifying") {
      fill.style.transform = "";
      st.textContent = "已传输 · 正在校验（耗时未知）";
    } else if (it.status === "completed") st.textContent = "已同步至素材库";
    else if (it.status === "failed") st.textContent = "模拟传输超时，未影响其余文件";
    else st.textContent = "等待队列槽位";
  });
}

function run(it) {
  it.attempts += 1;
  it.status = "uploading";
  const timer = setInterval(() => {
    it.progress = Math.min(100, it.progress + 18);
    if (it.failOnce && it.attempts === 1 && it.progress >= 54) {
      clearInterval(timer);
      it.status = "failed";
      pump(); render(); return;
    }
    if (it.progress >= 100) {
      clearInterval(timer);
      if (it.verify) {
        it.status = "verifying"; render();
        setTimeout(() => { it.status = "completed"; pump(); render(); }, 1000);
      } else { it.status = "completed"; pump(); render(); }
    } else render();
  }, 160);
}

function pump() {
  const active = items.filter((i) => i.status === "uploading" || i.status === "verifying").length;
  let slots = Math.max(0, CONCURRENCY - active);
  items.forEach((it) => { if (slots > 0 && it.status === "queued") { slots -= 1; run(it); } });
}

function triggerBatch() {
  items.push(
    { id: "q" + seq++, name: "arc01-chalk-hero-4k.png", status: "queued", progress: 0, attempts: 0, verify: true },
    { id: "q" + seq++, name: "tone04-oat-front-raw.png", status: "queued", progress: 0, attempts: 0, failOnce: true },
    { id: "q" + seq++, name: "kama02-slate-detail.png", status: "queued", progress: 0, attempts: 0 }
  );
  conflict = { id: "q" + seq++, name: "arc01-sage-studio.png", progress: 0, attempts: 0 };
  pump(); render();
}

function seedInitialState() {
  if (INIT_STATE === "completed-summary") {
    items.push(
      { id: "q" + seq++, name: "arc01-chalk-hero-4k.png", status: "completed", progress: 100, attempts: 1 },
      { id: "q" + seq++, name: "tone04-oat-front-raw.png", status: "completed", progress: 100, attempts: 1 },
      { id: "q" + seq++, name: "kama02-slate-detail.png", status: "completed", progress: 100, attempts: 1 }
    );
    render();
    return;
  }
  if (INIT_STATE === "active-recovery") {
    items.push(
      { id: "q" + seq++, name: "arc01-chalk-hero-4k.png", status: "completed", progress: 100, attempts: 1 },
      { id: "q" + seq++, name: "tone04-oat-front-raw.png", status: "failed", progress: 54, attempts: 1, failOnce: true },
      { id: "q" + seq++, name: "kama02-slate-detail.png", status: "verifying", progress: 100, attempts: 1 }
    );
    conflict = { id: "q" + seq++, name: "arc01-sage-studio.png", progress: 0, attempts: 0 };
    render();
    return;
  }
  triggerBatch();
}

document.getElementById("su-add").onclick = triggerBatch;
modeBtn.onclick = () => {
  const isMin = queueEl.classList.toggle("is-min");
  modeBtn.textContent = isMin ? "展开队列" : "切换最小化";
};
retryAllBtn.onclick = () => { items.forEach((i) => { if (i.status === "failed") { i.status = "queued"; i.progress = 0; } }); pump(); render(); };
seedInitialState();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const p = ctx.params || {};
      const isGallery = Boolean(container.closest(".ml-comp-stage"));
      const mediaBase = "./assets/media/phase06";
      let concurrency = clamp(Math.round(numOr(p.concurrency, 2)), 1, 4);

      if (isGallery) {
        const wrap = document.createElement("div");
        wrap.className = "ml-su-gallery-stage";
        wrap.innerHTML = `
          <div class="ml-su-gallery-bar">
            <span class="ml-su-gallery-hint">非阻塞队列 · 拖拽即传</span>
            <button type="button" class="ml-su-btn is-sm" data-su-gal-run>模拟队列</button>
          </div>
          <div data-su-gal-slot></div>
        `;
        container.appendChild(wrap);

        const uploader = create(wrap.querySelector("[data-su-gal-slot]"), {
          targetLabel: "成品视觉",
          presentation: "embedded",
          dropTarget: null,
          concurrency,
          autoSummaryOnComplete: false,
          existingNames: ["arc01-sage-studio.png"],
          isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion(),
          onQueueChange(snap) {
            if (ctx.emitState) {
              ctx.emitState(`Done ${snap.counts.done} · Active ${snap.counts.processing} · Attention ${snap.counts.attention}`);
            }
          }
        });

        function seedGallery() {
          uploader.seedState({
            open: true,
            displayMode: "expanded",
            conflictExpanded: false,
            pendingConflicts: [
              {
                name: "arc01-sage-studio.png",
                size: Math.round(3.3 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-lamp-sage.png`
              }
            ],
            items: [
              {
                name: "arc01-chalk-hero-4k.png",
                size: Math.round(3.4 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-lamp-chalk.png`,
                presetStatus: "verifying",
                presetProgress: 100
              },
              {
                name: "tone04-oat-front-raw.png",
                size: Math.round(4.8 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-speaker-oat.png`,
                presetStatus: "failed",
                presetProgress: 58,
                presetError: "模拟传输超时，未影响其余文件",
                presetAttempts: 1
              },
              {
                name: "kama02-slate-detail.png",
                size: Math.round(2.1 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-carafe-slate.png`,
                presetStatus: "completed",
                presetProgress: 100,
                committedAssetId: "gal-done"
              }
            ]
          });
        }

        seedGallery();
        wrap.querySelector("[data-su-gal-run]").addEventListener("click", () => {
          uploader.reset();
          uploader.enqueueEntries(buildStudioVaultDemoData(mediaBase).demoBatch);
        });

        return {
          setParam(key, val) {
            if (key === "concurrency") {
              concurrency = clamp(Math.round(numOr(val, 2)), 1, 4);
              uploader.setConcurrency(concurrency);
            }
          },
          reset: seedGallery,
          replay() {
            uploader.reset();
            uploader.enqueueEntries(buildStudioVaultDemoData(mediaBase).demoBatch);
          },
          getStateSummary() {
            const s = uploader.getState();
            return `${s.displayMode} · done ${s.counts.done}`;
          },
          destroy: () => uploader.destroy()
        };
      }

      // Component Detail Isolated Workbench
      const wb = document.createElement("div");
      wb.className = "ml-su-workbench";
      wb.innerHTML = `
        <div class="ml-su-wb-actions">
          <div class="ml-su-wb-btn-group">
            <button type="button" class="ml-su-btn is-sm is-primary" data-wb-pick>选择本地文件</button>
            <button type="button" class="ml-su-btn is-sm" data-wb-batch>体验混合队列</button>
            <button type="button" class="ml-su-btn is-sm" data-wb-drop>预览拖拽投放</button>
          </div>
          <div class="ml-su-wb-btn-group">
            <button type="button" class="ml-su-btn is-sm" data-wb-mode="minimized">最小化</button>
            <button type="button" class="ml-su-btn is-sm" data-wb-mode="completed-summary">完成摘要</button>
          </div>
        </div>
        <div data-wb-slot style="width:100%;display:flex;justify-content:center;"></div>
        <div class="ml-su-wb-note">
          <span>支持将真实本地文件拖入此区域测试校验与重名策略</span>
          <span data-wb-event>就绪</span>
        </div>
      `;
      container.appendChild(wb);

      const eventEl = wb.querySelector("[data-wb-event]");
      const existingLibraryNames = new Set(["arc01-sage-studio.png", "arc01-obsidian-studio.png"]);
      let dropPreviewActive = false;

      const uploader = create(wb.querySelector("[data-wb-slot]"), {
        targetLabel: "成品视觉",
        presentation: "embedded",
        dropTarget: wb,
        concurrency,
        autoSummaryOnComplete: true,
        getExistingNames: () => existingLibraryNames,
        isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion(),
        onAssetCommitted(asset) {
          existingLibraryNames.add(asset.name.toLowerCase());
          eventEl.textContent = asset.replaceExisting
            ? `已安全覆盖更新：${asset.name}`
            : `已回调宿主入库：${asset.name}`;
        },
        onLocateAsset(assetId, item) {
          eventEl.textContent = `触发显式定位：${item.name} (${assetId})`;
          if (ctx.emitState) ctx.emitState(`Locate requested · ${item.name}`);
        },
        onQueueChange(snap) {
          if (ctx.emitState) {
            ctx.emitState(`${snap.displayMode} · done ${snap.counts.done} · active ${snap.counts.processing} · attention ${snap.counts.attention}`);
          }
        }
      });

      function applyDemoState(st) {
        dropPreviewActive = false;
        uploader.setDropIntentPreview(false);
        const demo = buildStudioVaultDemoData(mediaBase);

        if (st === "active-recovery") {
          uploader.seedState({
            open: true,
            displayMode: "expanded",
            conflictExpanded: true,
            pendingConflicts: [
              {
                name: "arc01-sage-studio.png",
                size: Math.round(3.3 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-lamp-sage.png`
              }
            ],
            items: [
              {
                name: "arc01-chalk-hero-4k.png",
                size: Math.round(3.4 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-lamp-chalk.png`,
                presetStatus: "verifying",
                presetProgress: 100
              },
              {
                name: "tone04-oat-front-raw.png",
                size: Math.round(4.8 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-speaker-oat.png`,
                presetStatus: "failed",
                presetProgress: 58,
                presetError: "模拟传输超时，未影响队列其余文件",
                presetAttempts: 1
              },
              {
                name: "kama02-slate-detail.png",
                size: Math.round(2.1 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-carafe-slate.png`,
                presetStatus: "completed",
                presetProgress: 100,
                committedAssetId: "wb-slate"
              }
            ]
          });
          eventEl.textContent = "校验态（零假%）· 单文件失败 · 重名任务已展开";
        } else if (st === "minimized") {
          uploader.reset();
          uploader.enqueueEntries(demo.demoBatch);
          uploader.setDisplayMode("minimized");
          eventEl.textContent = "已切换最小化：后台传输持续运行";
        } else if (st === "completed-summary") {
          uploader.seedState({
            open: true,
            displayMode: "completed-summary",
            items: [
              {
                name: "arc01-chalk-hero-4k.png",
                size: Math.round(3.4 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-lamp-chalk.png`,
                presetStatus: "completed",
                presetProgress: 100,
                committedAssetId: "wb-1"
              },
              {
                name: "tone04-oat-front-raw.png",
                size: Math.round(4.8 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-speaker-oat.png`,
                presetStatus: "completed",
                presetProgress: 100,
                committedAssetId: "wb-2"
              },
              {
                name: "kama02-slate-detail.png",
                size: Math.round(2.1 * 1024 * 1024),
                previewUrl: `${mediaBase}/prod-carafe-slate.png`,
                presetStatus: "completed",
                presetProgress: 100,
                committedAssetId: "wb-3"
              }
            ]
          });
          eventEl.textContent = "全部完成摘要态：可点「查看明细」展开或「清除」";
        } else {
          uploader.reset();
          existingLibraryNames.clear();
          existingLibraryNames.add("arc01-sage-studio.png");
          existingLibraryNames.add("arc01-obsidian-studio.png");
          uploader.enqueueEntries(demo.demoBatch);
          eventEl.textContent = "实时模拟混合队列运行中";
        }
      }

      wb.querySelector("[data-wb-pick]").addEventListener("click", () => uploader.openFilePicker());
      wb.querySelector("[data-wb-batch]").addEventListener("click", () => {
        existingLibraryNames.add("arc01-sage-studio.png");
        uploader.enqueueEntries(buildStudioVaultDemoData(mediaBase).demoBatch);
      });
      wb.querySelector("[data-wb-drop]").addEventListener("click", () => {
        dropPreviewActive = !dropPreviewActive;
        uploader.setDropIntentPreview(dropPreviewActive);
        eventEl.textContent = dropPreviewActive ? "全画布 Drop Intent 激活态预览中" : "已关闭拖拽预览";
      });
      wb.querySelectorAll("[data-wb-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const targetMode = btn.dataset.wbMode;
          if (targetMode === "completed-summary") applyDemoState("completed-summary");
          else uploader.setDisplayMode(targetMode);
        });
      });

      applyDemoState(String(p.demoState || "workspace"));

      return {
        setParam(key, val) {
          if (key === "demoState") applyDemoState(String(val));
          else if (key === "concurrency") {
            concurrency = clamp(Math.round(numOr(val, 2)), 1, 4);
            uploader.setConcurrency(concurrency);
          }
        },
        replay() {
          applyDemoState("workspace");
        },
        reset() {
          applyDemoState(String(p.demoState || "workspace"));
        },
        getStateSummary() {
          const s = uploader.getState();
          return `${s.displayMode} · done ${s.counts.done} · active ${s.counts.processing}`;
        },
        destroy: () => uploader.destroy()
      };
    },
    mountContext(container, ctx) {
      const p = ctx.params || {};
      const assetBase = (ctx && ctx.assetBase) || "./assets/media/phase06";
      const demo = buildStudioVaultDemoData(assetBase);
      let concurrency = clamp(Math.round(numOr(p.concurrency, 2)), 1, 4);
      let assets = demo.initialAssets.map((a) => Object.assign({}, a));
      let activeCategory = "all";
      const selectedAssetIds = new Set();
      const arrivalTimers = new Set();

      container.innerHTML = `
        <div class="ml-su-vault is-embedded-ctx" data-sv-shell>
          <aside class="ml-su-vault-sidebar" aria-label="素材目录导航">
            <div class="ml-su-vault-brand">
              <span class="ml-su-vault-mark">SV</span>
              <span class="ml-su-vault-brand-name">Studio Vault</span>
            </div>
            <div>
              <div class="ml-su-vault-nav-label">工作空间</div>
              <div class="ml-su-vault-nav-list">
                <button type="button" class="ml-su-vault-nav-item is-active" data-sv-nav="all"><span>成品视觉</span><span class="ml-su-vault-nav-count" data-sv-count="all">0</span></button>
                <button type="button" class="ml-su-vault-nav-item" data-sv-nav="studio"><span>产品影棚</span><span class="ml-su-vault-nav-count" data-sv-count="studio">0</span></button>
                <button type="button" class="ml-su-vault-nav-item" data-sv-nav="lifestyle"><span>陈列细节</span><span class="ml-su-vault-nav-count" data-sv-count="lifestyle">0</span></button>
                <button type="button" class="ml-su-vault-nav-item" data-sv-nav="spec"><span>包装与规范</span><span class="ml-su-vault-nav-count" data-sv-count="spec">0</span></button>
              </div>
            </div>
            <div class="ml-su-vault-storage">
              <div class="ml-su-vault-storage-row"><span>团队空间</span><span>18.4 / 50 GB</span></div>
              <div class="ml-su-vault-storage-bar"><div class="ml-su-vault-storage-fill"></div></div>
              <div class="ml-su-vault-tip">拖入任意本地文件到右侧画布即可上传，不中断浏览与筛选。</div>
            </div>
          </aside>

          <div class="ml-su-vault-main">
            <header class="ml-su-vault-topbar">
              <div class="ml-su-vault-crumb">
                <span>品牌资产</span><span>/</span><span>2026 秋季</span><span>/</span><strong>成品视觉</strong>
              </div>
              <div class="ml-su-vault-actions">
                <button type="button" class="ml-su-btn is-sm" data-sv-demo>体验批量队列</button>
                <button type="button" class="ml-su-btn is-sm is-primary" data-sv-upload>${ICON_UPLOAD}<span>上传素材</span></button>
              </div>
            </header>

            <div class="ml-su-vault-content">
              <div class="ml-su-vault-header">
                <div>
                  <h2 class="ml-su-vault-title">成品视觉</h2>
                  <p class="ml-su-vault-sub">后台上传完成自动更新网格计数，绝不强制打断当前筛选或滚动位置。</p>
                </div>
                <span class="ml-su-vault-sim-tag">${esc(DEFAULT_SIM_LABEL)}</span>
              </div>

              <div class="ml-su-vault-toolbar">
                <div class="ml-su-vault-filters" role="tablist" aria-label="素材分类筛选">
                  <button type="button" class="ml-su-filter-tab is-active" data-sv-filter="all">全部 <span data-sv-fcount="all"></span></button>
                  <button type="button" class="ml-su-filter-tab" data-sv-filter="studio">产品影棚 <span data-sv-fcount="studio"></span></button>
                  <button type="button" class="ml-su-filter-tab" data-sv-filter="lifestyle">陈列细节 <span data-sv-fcount="lifestyle"></span></button>
                  <button type="button" class="ml-su-filter-tab" data-sv-filter="spec">包装规范 <span data-sv-fcount="spec"></span></button>
                </div>
                <div class="ml-su-vault-batch" data-sv-batch></div>
              </div>

              <section class="ml-su-vault-grid" data-sv-grid aria-label="素材资源列表"></section>
            </div>
          </div>

          <div data-sv-uploader-slot></div>
        </div>
      `;

      const shellEl = container.querySelector("[data-sv-shell]");
      const gridEl = container.querySelector("[data-sv-grid]");
      const batchEl = container.querySelector("[data-sv-batch]");

      function updateCounts() {
        const counts = {
          all: assets.length,
          studio: assets.filter((a) => a.category === "studio").length,
          lifestyle: assets.filter((a) => a.category === "lifestyle").length,
          spec: assets.filter((a) => a.category === "spec").length
        };
        Object.keys(counts).forEach((k) => {
          const n = container.querySelector(`[data-sv-count="${k}"]`);
          const f = container.querySelector(`[data-sv-fcount="${k}"]`);
          if (n) n.textContent = String(counts[k]);
          if (f) f.textContent = String(counts[k]);
        });
      }

      function setFilter(cat) {
        activeCategory = cat;
        container.querySelectorAll("[data-sv-filter]").forEach((b) => b.classList.toggle("is-active", b.dataset.svFilter === cat));
        container.querySelectorAll("[data-sv-nav]").forEach((b) => b.classList.toggle("is-active", b.dataset.svNav === cat));
        renderGrid(false);
      }

      function renderBatchBar(snap) {
        const selCount = selectedAssetIds.size;
        if (selCount > 0) {
          batchEl.innerHTML = `
            <span>已选 ${selCount} 项</span>
            <button type="button" class="ml-su-btn is-sm" data-sv-clear-sel>取消选择</button>
          `;
          batchEl.querySelector("[data-sv-clear-sel]").addEventListener("click", () => {
            selectedAssetIds.clear();
            renderGrid(false);
          });
          return;
        }
        const st = snap || uploader.getState();
        if (!st.open && st.counts.total > 0) {
          batchEl.innerHTML = `<button type="button" class="ml-su-btn is-sm" data-sv-reopen>查看上传队列 (${st.counts.total})</button>`;
          batchEl.querySelector("[data-sv-reopen]").addEventListener("click", () => uploader.openQueue("expanded"));
        } else {
          batchEl.textContent = st.counts.processing > 0 ? "上传期间可自由筛选与勾选素材" : "勾选左上角可批量管理素材";
        }
      }

      function renderGrid(animateFlip) {
        const prevRects = new Map();
        const rm = ctx.isReducedMotion && ctx.isReducedMotion();
        if (animateFlip && !rm) {
          gridEl.querySelectorAll(".ml-su-asset").forEach((el) => {
            prevRects.set(el.dataset.assetId, el.getBoundingClientRect());
          });
        }

        updateCounts();
        renderBatchBar();
        const visible = activeCategory === "all" ? assets : assets.filter((a) => a.category === activeCategory);
        const prevHeight = gridEl.offsetHeight;
        if (prevHeight > 0) gridEl.style.minHeight = `${prevHeight}px`;

        const frag = document.createDocumentFragment();
        const createdCards = [];

        visible.forEach((asset) => {
          const card = document.createElement("article");
          card.className = "ml-su-asset";
          card.dataset.assetId = asset.id;
          if (selectedAssetIds.has(asset.id)) card.classList.add("is-selected");
          if (asset.justArrived) card.classList.add("is-arrived");

          const thumb = document.createElement("div");
          thumb.className = `ml-su-thumb${asset.fit === "contain" || asset.category === "studio" ? " is-contain" : ""}`;
          if (asset.previewUrl) {
            const img = document.createElement("img");
            img.src = asset.previewUrl;
            img.alt = asset.name;
            thumb.appendChild(img);
          } else {
            const doc = document.createElement("div");
            doc.className = "ml-su-thumb-doc";
            doc.innerHTML = `<span>${esc(extOf(asset.name).slice(1).toUpperCase() || "FILE")}</span>`;
            thumb.appendChild(doc);
          }

          const check = document.createElement("button");
          check.type = "button";
          check.className = "ml-su-asset-check";
          check.setAttribute("aria-label", `选择 ${asset.name}`);
          check.setAttribute("aria-pressed", String(selectedAssetIds.has(asset.id)));
          check.innerHTML = selectedAssetIds.has(asset.id) ? ICON_CHECK : "";
          check.addEventListener("click", (e) => {
            e.stopPropagation();
            if (selectedAssetIds.has(asset.id)) selectedAssetIds.delete(asset.id);
            else selectedAssetIds.add(asset.id);
            renderGrid(false);
          });
          thumb.appendChild(check);

          if (asset.justArrived) {
            const pill = document.createElement("span");
            pill.className = "ml-su-new-pill";
            pill.textContent = asset.replaced ? "已更新" : "新导入";
            thumb.appendChild(pill);
          }

          const meta = document.createElement("div");
          meta.className = "ml-su-asset-meta";
          meta.innerHTML = `
            <div class="ml-su-asset-name" title="${esc(asset.name)}">${esc(asset.name)}</div>
            <div class="ml-su-asset-sub">
              <span>${esc(formatBytes(asset.size))}</span>
              <span>·</span>
              <span>${esc(asset.dimensions || "资源文件")}</span>
              <span>·</span>
              <span>${esc(asset.updatedAt)}</span>
            </div>
          `;
          card.append(thumb, meta);
          frag.appendChild(card);
          createdCards.push({ card, id: asset.id });
        });

        gridEl.replaceChildren(frag);
        gridEl.style.minHeight = "";

        if (animateFlip && !rm && prevRects.size) {
          const toAnimate = [];
          createdCards.forEach(({ card, id }) => {
            if (!prevRects.has(id)) return;
            const prev = prevRects.get(id);
            const next = card.getBoundingClientRect();
            const dx = prev.left - next.left;
            const dy = prev.top - next.top;
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
              card.style.transition = "none";
              card.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
              toAnimate.push(card);
            }
          });
          if (toAnimate.length) {
            void gridEl.offsetWidth;
            global.requestAnimationFrame(() => {
              toAnimate.forEach((c) => {
                c.style.transition = "";
                c.style.transform = "";
              });
            });
          }
        }
      }

      const uploader = create(container.querySelector("[data-sv-uploader-slot]"), {
        targetLabel: "成品视觉",
        presentation: "floating",
        contained: true,
        dropTarget: shellEl,
        concurrency,
        autoSummaryOnComplete: true,
        defaultCategory: "studio",
        getExistingNames: () => assets.map((a) => a.name),
        isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion(),
        onAssetCommitted(payload) {
          // NEVER force-scroll or hijack activeCategory on background completion!
          const existingIdx = assets.findIndex((a) => a.name.toLowerCase() === payload.name.toLowerCase());
          const committed = {
            id: payload.replaceExisting && existingIdx >= 0 ? assets[existingIdx].id : payload.id,
            name: payload.name,
            size: payload.size,
            category: payload.category || "studio",
            dimensions: payload.dimensions || "本地图像",
            updatedAt: "刚刚",
            fit: payload.fit || "contain",
            previewUrl: payload.previewUrl,
            justArrived: true,
            replaced: Boolean(payload.replaceExisting && existingIdx >= 0)
          };
          if (payload.replaceExisting && existingIdx >= 0) {
            assets.splice(existingIdx, 1, committed);
          } else {
            assets.unshift(committed);
          }
          renderGrid(true);

          const t = global.setTimeout(() => {
            arrivalTimers.delete(t);
            committed.justArrived = false;
            const el = gridEl.querySelector(`[data-asset-id="${committed.id}"]`);
            if (el) {
              el.classList.remove("is-arrived");
              const pill = el.querySelector(".ml-su-new-pill");
              if (pill) pill.remove();
            }
          }, 3000);
          arrivalTimers.add(t);
          return committed.id;
        },
        onLocateAsset(assetId) {
          // Explicit user Locate click: switch filter only if needed, then scroll & highlight
          const target = assets.find((a) => a.id === assetId);
          if (!target) return;
          if (activeCategory !== "all" && target.category !== activeCategory) {
            setFilter("all");
          }
          const el = gridEl.querySelector(`[data-asset-id="${assetId}"]`);
          if (!el) return;
          const rm = ctx.isReducedMotion && ctx.isReducedMotion();
          el.scrollIntoView({ behavior: rm ? "auto" : "smooth", block: "center" });
          el.classList.remove("is-arrived");
          void el.offsetWidth;
          el.classList.add("is-arrived");
          const t = global.setTimeout(() => {
            arrivalTimers.delete(t);
            el.classList.remove("is-arrived");
          }, 2200);
          arrivalTimers.add(t);
        },
        onQueueChange(snap) {
          renderBatchBar(snap);
          if (ctx.emitState) {
            ctx.emitState(`In Context · ${snap.displayMode} · done ${snap.counts.done} · active ${snap.counts.processing}`);
          }
        }
      });

      container.querySelectorAll("[data-sv-filter]").forEach((b) => b.addEventListener("click", () => setFilter(b.dataset.svFilter)));
      container.querySelectorAll("[data-sv-nav]").forEach((b) => b.addEventListener("click", () => setFilter(b.dataset.svNav)));
      container.querySelector("[data-sv-upload]").addEventListener("click", () => uploader.openFilePicker());
      container.querySelector("[data-sv-demo]").addEventListener("click", () => uploader.enqueueEntries(demo.demoBatch));

      function applyContextState(st) {
        if (st === "active-recovery") {
          uploader.seedState({
            open: true,
            displayMode: "expanded",
            conflictExpanded: false,
            pendingConflicts: [demo.demoBatch[2]],
            items: [
              Object.assign({}, demo.demoBatch[0], { presetStatus: "verifying", presetProgress: 100 }),
              Object.assign({}, demo.demoBatch[1], {
                presetStatus: "failed",
                presetProgress: 58,
                presetError: "模拟传输超时，未影响队列其余文件",
                presetAttempts: 1
              })
            ]
          });
        } else if (st === "minimized") {
          uploader.reset();
          uploader.enqueueEntries(demo.demoBatch);
          uploader.setDisplayMode("minimized");
        } else if (st === "completed-summary") {
          uploader.seedState({
            open: true,
            displayMode: "completed-summary",
            items: [
              Object.assign({}, demo.demoBatch[0], { presetStatus: "completed", presetProgress: 100, committedAssetId: "sv-1" }),
              Object.assign({}, demo.demoBatch[3], { presetStatus: "completed", presetProgress: 100, committedAssetId: "sv-3" })
            ]
          });
        } else {
          uploader.reset();
        }
      }

      renderGrid(false);
      if (p.demoState && p.demoState !== "workspace") {
        applyContextState(String(p.demoState));
      }

      return {
        setParam(key, val) {
          if (key === "demoState") applyContextState(String(val));
          else if (key === "concurrency") {
            concurrency = clamp(Math.round(numOr(val, 2)), 1, 4);
            uploader.setConcurrency(concurrency);
          }
        },
        replay() {
          uploader.enqueueEntries(demo.demoBatch);
        },
        reset() {
          assets = demo.initialAssets.map((a) => Object.assign({}, a));
          selectedAssetIds.clear();
          setFilter("all");
          uploader.reset();
        },
        getStateSummary() {
          const s = uploader.getState();
          return `In Context · ${assets.length} assets · ${s.displayMode}`;
        },
        destroy() {
          arrivalTimers.forEach((t) => global.clearTimeout(t));
          arrivalTimers.clear();
          uploader.destroy();
          container.innerHTML = "";
        }
      };
    }
  });
})(window);
