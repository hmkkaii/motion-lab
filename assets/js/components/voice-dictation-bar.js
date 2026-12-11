/*
 * Motion Lab — Voice Dictation Bar (Formal Production Component 29)
 * Continuous 7-state spatial-morphing voice dictation controller with replaceable
 * speech adapter contract, 12-bar asymmetric VAD envelope (35ms attack / 180ms release),
 * capability-gated pause, locked insertion target, high-risk overwrite protection,
 * and exact single-step caret/selection undo.
 *
 * Host Factory: window.MotionLabVoiceDictationBar = { create, createSimulatedAdapter }
 * Registry ID:  voice-dictation-bar
 */
(function (global) {
  "use strict";

  let instanceSeq = 0;
  const activeInstanceOrder = [];
  const internalControllers = new WeakMap();

  const VAD_WEIGHTS = [0.36, 0.56, 0.78, 0.68, 0.98, 0.84, 1.0, 0.74, 0.9, 0.64, 0.48, 0.34];
  const VAD_FLOOR = 0.16;
  const VAD_NOISE_GATE = 0.06;
  const DISCLOSURE_DEFAULT = "模拟语音识别 · 未调用真实麦克风或外部 ASR";

  const DEFAULT_SCENARIOS = {
    composer: {
      interimStages: [
        "正在聆听口述指令…",
        "嗯，请按最新设计规范…",
        "嗯，请按最新设计规范，那个，把顶部工具栏收拢成单行…",
        "请按最新设计规范，把顶部工具栏收拢成单行，保留键盘快捷键提示。"
      ],
      transcript:
        "嗯，请按最新设计规范，那个，把顶部工具栏收拢成单行，就是保留键盘快捷键提示，并在窄屏下自动折叠次级操作。"
    },
    editor: {
      interimStages: [
        "正在聆听文档内容…",
        "嗯，补充一条交互约定：那个…",
        "补充一条交互约定：所有浮层卡片阴影仅用于瞬态层…",
        "补充一条交互约定：所有浮层卡片阴影仅用于瞬态层，静态分区以 1px 细线分隔。"
      ],
      transcript:
        "嗯，补充一条交互约定：那个，所有浮层卡片阴影仅用于瞬态层，就是静态分区之间保持 1px 细线分隔，避免多层嵌套边框。"
    }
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
    if (v === "" || v === null || v === undefined) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function formatClock(sec) {
    const safe = Math.max(0, Math.floor(Number(sec) || 0));
    const m = String(Math.floor(safe / 60)).padStart(2, "0");
    const s = String(safe % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function cleanSpokenFillers(text) {
    return String(text || "")
      .replace(/(^|[，。；：:、！？,\s])(嗯+|呃+|啊+|那个|就是说|就是|然后呢|然后)[，,\s]*/g, "$1")
      .replace(/\b(um+|uh+|er+|you know)\b[,\s]*/gi, "")
      .replace(/[，,]{2,}/g, "，")
      .replace(/([：:])[，,\s]+/g, "$1")
      .replace(/^[，,、\s]+/, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function isTextControlEl(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = String(el.tagName || "").toUpperCase();
    if (tag === "TEXTAREA") return true;
    if (tag === "INPUT") {
      const type = String(el.type || "text").toLowerCase();
      return (
        type === "text" ||
        type === "search" ||
        type === "url" ||
        type === "email" ||
        type === "tel" ||
        type === ""
      );
    }
    return false;
  }

  function normalizeTargetDestination(label, targetKey) {
    const raw = String(label || "").trim();
    if (raw) {
      return raw.replace(/^(将插入|已插入|插入到|插入)\s*/, "") || raw;
    }
    return targetKey === "editor" ? "文档光标处" : "当前输入框";
  }

  function iconSvg(kind) {
    if (kind === "mic") {
      return '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.6" y="2.1" width="4.8" height="7.4" rx="2.4"/><path d="M3.4 7.7a4.6 4.6 0 0 0 9.2 0"/><path d="M8 12.3v2"/></svg>';
    }
    if (kind === "pause") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.8" y="3" width="3" height="10" rx="1"/><rect x="9.2" y="3" width="3" height="10" rx="1"/></svg>';
    }
    if (kind === "play") {
      return '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 3.1l8.4 4.9-8.4 4.9V3.1z"/></svg>';
    }
    if (kind === "stop") {
      return '<svg width="11" height="11" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="3.3" y="3.3" width="9.4" height="9.4" rx="2.2"/></svg>';
    }
    if (kind === "close") {
      return '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>';
    }
    if (kind === "spinner") {
      return '<svg class="ml-vdb-spinner-svg" viewBox="0 0 16 16" fill="none" aria-hidden="true"><circle class="ml-vdb-spinner-track" cx="8" cy="8" r="5.6" stroke-width="1.9"/><circle class="ml-vdb-spinner-arc" cx="8" cy="8" r="5.6" stroke-width="1.9" stroke-dasharray="11.5 24"/></svg>';
    }
    if (kind === "check") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.2" stroke-width="1.35" opacity="0.34"/><path d="M5.2 8.2l2 2 3.7-4"/></svg>';
    }
    if (kind === "alert") {
      return '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.1"/><path d="M8 4.8v3.6"/><circle cx="8" cy="11.1" r="0.8" fill="currentColor" stroke="none"/></svg>';
    }
    return "";
  }

  function resolveSimulatedFault(spec) {
    if (!spec || spec === "none") return null;
    if (typeof spec === "object" && spec.message) {
      return {
        code: String(spec.code || "adapter-error"),
        message: String(spec.message)
      };
    }
    if (spec === "permission-denied") {
      return {
        code: "permission-denied",
        message: "麦克风权限未开启（模拟故障），请检查浏览器或系统音频权限。"
      };
    }
    if (spec === "empty-audio") {
      return {
        code: "empty-audio",
        message: "未检测到有效语音输入，请靠近麦克风后重新口述。"
      };
    }
    if (spec === "timeout") {
      return {
        code: "timeout",
        message: "转写服务响应超时，原草稿与选区未改动。"
      };
    }
    return {
      code: String(spec),
      message: "语音转写未能完成，原草稿与选区未改动。"
    };
  }

  /* ==========================================================================
   * DEFAULT ZERO-DEPENDENCY SIMULATED ADAPTER
   * Conforms strictly to the Replaceable Voice Adapter Contract.
   * ========================================================================== */
  function createSimulatedAdapter(options) {
    const cfg = Object.assign({}, options || {});
    let supportsPause = cfg.supportsPause !== false;
    let simulateError = cfg.simulateError || null;
    const recoverOnRetry = cfg.recoverOnRetry !== false;
    const transcribeDelayMs = clamp(numOr(cfg.transcribeDelayMs, 640), 120, 3000);
    const scenarios = Object.assign({}, DEFAULT_SCENARIOS, cfg.scenarios || {});

    let running = false;
    let paused = false;
    let currentHooks = null;
    let currentCtx = null;
    let levelRaf = null;
    let interimTimer = null;
    let stopTimer = null;
    let permTimer = null;
    let phaseTime = 0;
    let lastTs = 0;
    let stageIdx = 0;

    function pickScenario(targetKey) {
      if (targetKey && typeof targetKey === "string" && scenarios[targetKey]) {
        return scenarios[targetKey];
      }
      if (scenarios.default) return scenarios.default;
      return scenarios.composer || DEFAULT_SCENARIOS.composer;
    }

    function clearLoopTimers() {
      if (levelRaf) {
        global.cancelAnimationFrame(levelRaf);
        levelRaf = null;
      }
      if (interimTimer) {
        global.clearInterval(interimTimer);
        interimTimer = null;
      }
      if (stopTimer) {
        global.clearTimeout(stopTimer);
        stopTimer = null;
      }
      if (permTimer) {
        global.clearTimeout(permTimer);
        permTimer = null;
      }
    }

    function runSpeechEnergyLoop(ts) {
      if (!running || paused || !currentHooks) {
        levelRaf = null;
        return;
      }
      const dt = lastTs ? Math.min(64, ts - lastTs) : 16;
      lastTs = ts;
      phaseTime += dt / 1000;

      // Natural spoken phrase bursts separated by clean breath / silence gates
      const phraseCycle = phaseTime % 3.1;
      const inSilenceGate = phraseCycle > 2.28;
      let energy = 0.025;
      if (!inSilenceGate) {
        const syllable = Math.abs(Math.sin(phaseTime * 5.6));
        const cadence = 0.65 + 0.35 * Math.cos(phaseTime * 2.25);
        const microAccent = 0.14 * Math.abs(Math.sin(phaseTime * 11.4 + 0.7));
        energy = clamp(0.28 + 0.58 * syllable * cadence + microAccent, 0.08, 0.98);
      }
      if (typeof currentHooks.onLevel === "function") {
        currentHooks.onLevel(energy);
      }
      levelRaf = global.requestAnimationFrame(runSpeechEnergyLoop);
    }

    function startInterimTicker(scenario) {
      const stages =
        Array.isArray(scenario.interimStages) && scenario.interimStages.length
          ? scenario.interimStages
          : ["正在聆听…"];
      if (currentHooks && typeof currentHooks.onInterim === "function") {
        currentHooks.onInterim(stages[Math.min(stageIdx, stages.length - 1)]);
      }
      interimTimer = global.setInterval(() => {
        if (!running || paused || !currentHooks) return;
        stageIdx = Math.min(stages.length - 1, stageIdx + 1);
        if (typeof currentHooks.onInterim === "function") {
          currentHooks.onInterim(stages[stageIdx]);
        }
      }, 1700);
    }

    const adapter = {
      name: String(cfg.name || "模拟语音识别"),
      isSimulated: cfg.isSimulated !== false,
      disclosureText: String(cfg.disclosureText || DISCLOSURE_DEFAULT),
      get supportsPause() {
        return supportsPause;
      },
      setSimulateError(nextErr) {
        simulateError = nextErr || null;
      },
      setSupportsPause(flag) {
        supportsPause = Boolean(flag);
      },
      start(ctx, hooks) {
        clearLoopTimers();
        currentCtx = ctx || {};
        currentHooks = hooks || {};
        running = true;
        paused = false;
        phaseTime = 0;
        lastTs = 0;
        stageIdx = 0;

        const fault = resolveSimulatedFault(simulateError);
        if (fault && fault.code === "permission-denied") {
          permTimer = global.setTimeout(() => {
            permTimer = null;
            if (!running) return;
            running = false;
            if (currentHooks && typeof currentHooks.onError === "function") {
              currentHooks.onError(fault.message, fault.code);
            }
          }, 140);
          return;
        }

        const scenario = pickScenario(currentCtx.target);
        startInterimTicker(scenario);
        levelRaf = global.requestAnimationFrame(runSpeechEnergyLoop);
      },
      pause() {
        if (!supportsPause || !running || paused) return;
        paused = true;
        if (levelRaf) {
          global.cancelAnimationFrame(levelRaf);
          levelRaf = null;
        }
        if (interimTimer) {
          global.clearInterval(interimTimer);
          interimTimer = null;
        }
        if (currentHooks && typeof currentHooks.onLevel === "function") {
          currentHooks.onLevel(0);
        }
      },
      resume() {
        if (!supportsPause || !running || !paused) return;
        paused = false;
        lastTs = 0;
        const scenario = pickScenario(currentCtx && currentCtx.target);
        startInterimTicker(scenario);
        levelRaf = global.requestAnimationFrame(runSpeechEnergyLoop);
      },
      stop() {
        if (!currentHooks) return;
        const hooksRef = currentHooks;
        const ctxRef = currentCtx || {};
        clearLoopTimers();
        running = false;
        paused = false;
        if (typeof hooksRef.onLevel === "function") {
          hooksRef.onLevel(0);
        }

        const scenario = pickScenario(ctxRef.target);
        const delay = ctxRef.reducedMotion ? 160 : transcribeDelayMs;
        stopTimer = global.setTimeout(() => {
          stopTimer = null;
          const fault = resolveSimulatedFault(simulateError);
          if (fault && fault.code !== "permission-denied") {
            if (typeof hooksRef.onError === "function") {
              hooksRef.onError(fault.message, fault.code);
            }
            return;
          }
          if (typeof hooksRef.onTranscript === "function") {
            hooksRef.onTranscript(scenario.transcript);
          }
        }, delay);
      },
      retry(ctx, hooks) {
        clearLoopTimers();
        currentCtx = ctx || currentCtx || {};
        currentHooks = hooks || currentHooks || {};
        running = false;
        paused = false;
        const hooksRef = currentHooks;
        const scenario = pickScenario(currentCtx.target);
        const delay = currentCtx.reducedMotion ? 160 : Math.max(240, Math.round(transcribeDelayMs * 0.78));
        stopTimer = global.setTimeout(() => {
          stopTimer = null;
          const fault = resolveSimulatedFault(simulateError);
          if (fault && !recoverOnRetry) {
            if (typeof hooksRef.onError === "function") {
              hooksRef.onError(fault.message, fault.code);
            }
            return;
          }
          if (typeof hooksRef.onTranscript === "function") {
            hooksRef.onTranscript(scenario.transcript);
          }
        }, delay);
      },
      cancel() {
        clearLoopTimers();
        running = false;
        paused = false;
        currentHooks = null;
      },
      destroy() {
        clearLoopTimers();
        running = false;
        paused = false;
        currentHooks = null;
        currentCtx = null;
      }
    };

    return adapter;
  }

  /* ==========================================================================
   * DECOUPLED PRODUCTION FACTORY: window.MotionLabVoiceDictationBar.create()
   * ========================================================================== */
  function create(container, config) {
    if (!container || container.nodeType !== 1) {
      throw new Error("MotionLabVoiceDictationBar.create requires a valid container element.");
    }

    const cfg = Object.assign({}, config || {});
    const uid = ++instanceSeq;
    const textareaId = `ml-vdb-ta-${uid}`;

    const opts = {
      variant: cfg.variant === "composer-dock" ? "composer-dock" : "standalone",
      align: cfg.align === "start" ? "start" : "center",
      theme: cfg.theme === "light" || cfg.theme === "dark" ? cfg.theme : "auto",
      morphDurationMs: clamp(numOr(cfg.morphDurationMs, 260), 120, 600),
      reviewMaxWidth: clamp(numOr(cfg.reviewMaxWidth, 560), 300, 760),
      cleanFillers: cfg.cleanFillers !== false,
      showDisclosure: cfg.showDisclosure !== false,
      target: typeof cfg.target === "string" ? cfg.target : "composer",
      targetEl: isTextControlEl(cfg.targetEl)
        ? cfg.targetEl
        : isTextControlEl(cfg.target)
          ? cfg.target
          : null,
      targetLabel: String(cfg.targetLabel || ""),
      insertMode:
        cfg.insertMode === "replace" || cfg.insertMode === "append" ? cfg.insertMode : "insert",
      manageTargetEl: cfg.manageTargetEl !== false,
      isReducedMotion: typeof cfg.isReducedMotion === "function" ? cfg.isReducedMotion : null,
      onInsert: typeof cfg.onInsert === "function" ? cfg.onInsert : null,
      onUndo: typeof cfg.onUndo === "function" ? cfg.onUndo : null,
      onStateChange: typeof cfg.onStateChange === "function" ? cfg.onStateChange : null,
      onError: typeof cfg.onError === "function" ? cfg.onError : null
    };

    let adapter = null;
    let ownsAdapter = false;
    if (cfg.adapter && typeof cfg.adapter.start === "function") {
      adapter = cfg.adapter;
      ownsAdapter = false;
    } else {
      adapter = createSimulatedAdapter(cfg.simulatedOptions || {});
      ownsAdapter = true;
    }

    // State
    let phase = "idle"; // idle | listening | paused | transcribing | review | inserted | error
    let elapsedSec = 0;
    let interimText = "";
    let rawTranscript = "";
    let editedText = "";
    let preCleanSnapshot = "";
    let userEditedInReview = false;
    let cleanFillers = Boolean(opts.cleanFillers);
    let errorState = null;

    // Session locked target & selection snapshot
    let sessionId = 0;
    let sessionTarget = opts.target;
    let sessionTargetEl = opts.targetEl;
    let sessionTargetLabel = normalizeTargetDestination(opts.targetLabel, opts.target);
    let sessionSelectionText = "";
    let sessionSelStart = 0;
    let sessionSelEnd = 0;
    let sessionInsertMode = opts.insertMode;
    let sessionReplaceRisk = false;
    let sessionReplaceCharCount = 0;
    let overwritePromptOpen = false;
    let triggerEl = null;

    // Undo state
    let undoRecord = null;
    let lastInsertMode = "insert";
    let lastInsertSummary = "";

    // Audio VAD envelope state (12 bars, 35ms attack / 180ms release)
    const barLevels = VAD_WEIGHTS.map(() => VAD_FLOOR);
    let adapterLevel = 0;
    let lastLevelAt = 0;
    let vadTime = 0;
    let lastVadTs = 0;
    let vadRaf = null;
    let vadBarEls = [];

    // Timers & morph handles
    let clockInterval = null;
    let morphSettleTimer = null;
    let contentEnterRaf = null;
    let dockEnterRaf = null;
    let destroyed = false;
    let lastMeasuredW = 0;
    let lastMeasuredH = 0;
    let lastAnnounced = "";

    // Build root DOM
    const rootEl = document.createElement("div");
    rootEl.className = "ml-vdb-root";
    rootEl.setAttribute("data-vdb-variant", opts.variant);
    rootEl.setAttribute("data-vdb-align", opts.align);
    rootEl.setAttribute("data-vdb-phase", "idle");
    rootEl.setAttribute("data-vdb-theme", opts.theme);
    rootEl.innerHTML = `
      <div class="ml-vdb-vessel-wrap">
        <section class="ml-vdb-vessel" data-vdb-vessel data-phase="idle" aria-label="语音听写输入条">
          <div class="ml-vdb-content" data-vdb-content></div>
        </section>
      </div>
      <div class="ml-vdb-subline" data-vdb-subline hidden>
        <div class="ml-vdb-whisper" data-vdb-interim hidden></div>
        <div class="ml-vdb-disclosure" data-vdb-disclosure hidden></div>
      </div>
    `;

    const vesselEl = rootEl.querySelector("[data-vdb-vessel]");
    const contentEl = rootEl.querySelector("[data-vdb-content]");
    const sublineEl = rootEl.querySelector("[data-vdb-subline]");
    const interimEl = rootEl.querySelector("[data-vdb-interim]");
    const disclosureEl = rootEl.querySelector("[data-vdb-disclosure]");

    const srEl = document.createElement("div");
    srEl.className = "ml-vdb-sr-only";
    srEl.setAttribute("aria-live", "polite");
    srEl.setAttribute("aria-atomic", "true");

    const measurerEl = document.createElement("div");
    measurerEl.className = "ml-vdb-measurer";
    measurerEl.setAttribute("data-vdb-theme", opts.theme);
    measurerEl.setAttribute("aria-hidden", "true");

    container.appendChild(rootEl);
    container.appendChild(srEl);
    document.body.appendChild(measurerEl);

    function markActiveInstance() {
      const idx = activeInstanceOrder.indexOf(uid);
      if (idx !== -1) activeInstanceOrder.splice(idx, 1);
      if (phase !== "idle") activeInstanceOrder.push(uid);
    }

    function removeActiveInstance() {
      const idx = activeInstanceOrder.indexOf(uid);
      if (idx !== -1) activeInstanceOrder.splice(idx, 1);
    }

    function adapterSupportsPause() {
      return Boolean(adapter && adapter.supportsPause === true);
    }

    function adapterIsSimulated() {
      return Boolean(adapter && adapter.isSimulated === true);
    }

    function getDisclosureText() {
      if (adapter && typeof adapter.disclosureText === "string" && adapter.disclosureText.trim()) {
        return adapter.disclosureText.trim();
      }
      return DISCLOSURE_DEFAULT;
    }

    function prefersReducedMotion() {
      if (opts.isReducedMotion) return Boolean(opts.isReducedMotion());
      if (rootEl.closest && rootEl.closest(".ml-reduced-motion")) return true;
      if (document.documentElement.classList.contains("ml-reduced-motion")) return true;
      return Boolean(
        global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    }

    function announce(msg) {
      if (!msg || msg === lastAnnounced) return;
      lastAnnounced = msg;
      srEl.textContent = msg;
    }

    function applyBaseVars() {
      rootEl.setAttribute("data-vdb-variant", opts.variant);
      rootEl.setAttribute("data-vdb-align", opts.align);
      rootEl.setAttribute("data-vdb-theme", opts.theme);
      measurerEl.setAttribute("data-vdb-theme", opts.theme);
      rootEl.style.setProperty("--vdb-morph-dur", `${opts.morphDurationMs}ms`);
      rootEl.style.setProperty("--vdb-review-max-w", `${opts.reviewMaxWidth}px`);
    }

    function stopClock() {
      if (clockInterval) {
        global.clearInterval(clockInterval);
        clockInterval = null;
      }
    }

    function startClock() {
      stopClock();
      clockInterval = global.setInterval(() => {
        if (destroyed || phase !== "listening") {
          stopClock();
          return;
        }
        elapsedSec += 1;
        const timerEl = contentEl.querySelector("[data-vdb-timer]");
        if (timerEl) timerEl.textContent = formatClock(elapsedSec);
      }, 1000);
    }

    function stopVadLoop() {
      if (vadRaf) {
        global.cancelAnimationFrame(vadRaf);
        vadRaf = null;
      }
    }

    function renderStaticReducedVad(level) {
      const lvl = level < VAD_NOISE_GATE ? 0 : clamp(level, 0, 1);
      for (let i = 0; i < barLevels.length; i += 1) {
        const val = lvl === 0 ? VAD_FLOOR : clamp(VAD_FLOOR + lvl * VAD_WEIGHTS[i] * 0.72, VAD_FLOOR, 0.92);
        barLevels[i] = val;
        if (vadBarEls[i]) {
          vadBarEls[i].style.transform = `scaleY(${val.toFixed(3)})`;
        }
      }
    }

    function runVadLoop(ts) {
      if (destroyed || phase !== "listening") {
        vadRaf = null;
        return;
      }
      const reduced = prefersReducedMotion();
      if (reduced) {
        renderStaticReducedVad(adapterLevel);
        vadRaf = null;
        return;
      }

      const dt = lastVadTs ? Math.min(60, ts - lastVadTs) : 16;
      lastVadTs = ts;
      vadTime += dt / 1000;

      // Decay honestly to 0 if adapter stops emitting audio levels
      const now = global.performance ? global.performance.now() : Date.now();
      const stale = lastLevelAt > 0 && now - lastLevelAt > 420;
      const effectiveLevel = stale ? 0 : adapterLevel;
      const gated = effectiveLevel < VAD_NOISE_GATE;

      for (let i = 0; i < barLevels.length; i += 1) {
        let targetVal = VAD_FLOOR;
        if (!gated) {
          const mod = 0.8 + 0.2 * Math.sin(vadTime * (7.1 + i * 0.62) + i * 1.15);
          targetVal = clamp(VAD_FLOOR + effectiveLevel * VAD_WEIGHTS[i] * mod * 0.88, VAD_FLOOR, 1.0);
        }
        const tau = targetVal > barLevels[i] ? 35 : 180; // Fast attack 35ms / smooth release 180ms
        const alpha = 1 - Math.exp(-dt / tau);
        barLevels[i] += (targetVal - barLevels[i]) * alpha;
        if (vadBarEls[i]) {
          vadBarEls[i].style.transform = `scaleY(${barLevels[i].toFixed(3)})`;
        }
      }

      vadRaf = global.requestAnimationFrame(runVadLoop);
    }

    function startVadLoop() {
      stopVadLoop();
      vadBarEls = Array.from(contentEl.querySelectorAll("[data-vdb-vad-bar]"));
      lastVadTs = 0;
      if (prefersReducedMotion()) {
        renderStaticReducedVad(adapterLevel);
        return;
      }
      vadRaf = global.requestAnimationFrame(runVadLoop);
    }

    function updateDisclosure() {
      const showInterim = phase === "listening" && Boolean(interimText);
      const showDisc = opts.showDisclosure && phase !== "idle" && adapterIsSimulated();
      if (interimEl) {
        interimEl.hidden = !showInterim;
        interimEl.textContent = showInterim ? interimText : "";
      }
      if (disclosureEl) {
        disclosureEl.hidden = !showDisc;
        if (showDisc) {
          disclosureEl.innerHTML = `<span class="ml-vdb-disclosure-dot" aria-hidden="true"></span><span>${esc(getDisclosureText())}</span>`;
        } else {
          disclosureEl.innerHTML = "";
        }
      }
      if (sublineEl) {
        sublineEl.hidden = !(showInterim || showDisc);
      }
    }

    function buildPhaseMarkup(targetPhase) {
      if (targetPhase === "idle") {
        if (opts.variant === "composer-dock") return "";
        return `
          <button type="button" class="ml-vdb-idle-trigger" data-vdb-act="start" aria-label="开始语音听写" title="语音听写">
            ${iconSvg("mic")}
          </button>
        `;
      }

      const simBadge = adapterIsSimulated()
        ? `<span class="ml-vdb-sim-tag" title="${esc(getDisclosureText())}">模拟</span>`
        : "";

      if (targetPhase === "listening") {
        const barsHtml = VAD_WEIGHTS.map(() => '<span class="ml-vdb-vad-bar" data-vdb-vad-bar></span>').join("");
        const pauseBtnHtml = adapterSupportsPause()
          ? `<button type="button" class="ml-vdb-dark-icon-btn is-soft" data-vdb-act="pause" aria-label="暂停听写" title="暂停">${iconSvg("pause")}</button>`
          : "";
        return `
          <div class="ml-vdb-pill-row">
            <div class="ml-vdb-pill-left">
              <div class="ml-vdb-vad" aria-hidden="true">${barsHtml}</div>
              <span class="ml-vdb-timer ml-vdb-tabular" data-vdb-timer>${formatClock(elapsedSec)}</span>
              ${simBadge}
            </div>
            <div class="ml-vdb-pill-actions">
              ${pauseBtnHtml}
              <button type="button" class="ml-vdb-dark-icon-btn" data-vdb-act="cancel" aria-label="取消听写" title="取消（Esc）">${iconSvg("close")}</button>
              <button type="button" class="ml-vdb-stop-btn" data-vdb-act="stop" aria-label="结束听写并转写" title="结束并转写">${iconSvg("stop")}</button>
            </div>
          </div>
        `;
      }

      if (targetPhase === "paused") {
        const barsHtml = VAD_WEIGHTS.map(() => '<span class="ml-vdb-vad-bar" data-vdb-vad-bar></span>').join("");
        return `
          <div class="ml-vdb-pill-row">
            <div class="ml-vdb-pill-left">
              <div class="ml-vdb-vad is-paused" aria-hidden="true">${barsHtml}</div>
              <span class="ml-vdb-paused-label ml-vdb-tabular">已暂停 · ${formatClock(elapsedSec)}</span>
              ${simBadge}
            </div>
            <div class="ml-vdb-pill-actions">
              <button type="button" class="ml-vdb-dark-pill-btn" data-vdb-act="resume">${iconSvg("play")}<span>继续</span></button>
              <button type="button" class="ml-vdb-dark-pill-btn is-primary" data-vdb-act="stop">完成转写</button>
              <button type="button" class="ml-vdb-dark-icon-btn" data-vdb-act="cancel" aria-label="取消听写" title="取消（Esc）">${iconSvg("close")}</button>
            </div>
          </div>
        `;
      }

      if (targetPhase === "transcribing") {
        return `
          <div class="ml-vdb-trans-row" role="status">
            <div class="ml-vdb-trans-left">
              <span class="ml-vdb-spinner" aria-hidden="true">${iconSvg("spinner")}</span>
              <span class="ml-vdb-trans-label">正在转写语音…</span>
            </div>
            <button type="button" class="ml-vdb-trans-cancel" data-vdb-act="cancel">取消</button>
          </div>
        `;
      }

      if (targetPhase === "review") {
        const targetNotice = sessionReplaceRisk
          ? `将插入 ${sessionTargetLabel}（已选中 ${sessionReplaceCharCount} 字）`
          : `将插入 ${sessionTargetLabel}`;
        const overwriteLabel =
          sessionSelectionText.length > 0
            ? `将替换当前选中内容（${sessionReplaceCharCount} 字）`
            : `将替换当前目标内容（${sessionReplaceCharCount} 字）`;
        const overwriteHtml = overwritePromptOpen
          ? `
            <div class="ml-vdb-overwrite-guard" data-vdb-overwrite-guard role="alert">
              <span class="ml-vdb-overwrite-msg">${iconSvg("alert")}<span>${esc(overwriteLabel)}</span></span>
              <div class="ml-vdb-overwrite-actions">
                <button type="button" class="ml-vdb-guard-btn is-confirm" data-vdb-act="confirm-replace">确认替换</button>
                <button type="button" class="ml-vdb-guard-btn" data-vdb-act="confirm-append">改为追加</button>
                <button type="button" class="ml-vdb-guard-btn is-ghost" data-vdb-act="cancel-overwrite">取消</button>
              </div>
            </div>
          `
          : "";

        return `
          <div class="ml-vdb-review">
            <div class="ml-vdb-review-editor-wrap">
              <textarea
                class="ml-vdb-review-textarea"
                id="${textareaId}"
                data-vdb-textarea
                rows="2"
                aria-label="审阅并编辑转写文本"
                placeholder="编辑转写结果…"
              >${esc(editedText)}</textarea>
            </div>
            <div class="ml-vdb-review-foot">
              <div class="ml-vdb-review-meta">
                <span class="ml-vdb-edit-hint">可直接编辑</span>
                <span class="ml-vdb-meta-dot" aria-hidden="true">·</span>
                <button
                  type="button"
                  class="ml-vdb-clean-btn"
                  data-vdb-act="toggle-clean"
                  aria-pressed="${String(cleanFillers)}"
                >
                  <span class="ml-vdb-clean-dot" aria-hidden="true"></span>
                  <span>去口语词</span>
                </button>
                <span class="ml-vdb-meta-dot" aria-hidden="true">·</span>
                <span class="ml-vdb-target-lock${sessionReplaceRisk ? " is-risk" : ""}">${esc(targetNotice)}</span>
              </div>
              <div class="ml-vdb-review-actions">
                <button type="button" class="ml-vdb-btn-ghost" data-vdb-act="cancel">取消</button>
                <button type="button" class="ml-vdb-btn-primary" data-vdb-act="insert"${editedText.trim() ? "" : " disabled"}>插入文本</button>
              </div>
            </div>
            ${overwriteHtml}
          </div>
        `;
      }

      if (targetPhase === "inserted") {
        const summary = lastInsertSummary || `已插入${sessionTargetLabel}`;
        const undoHtml = undoRecord
          ? `<button type="button" class="ml-vdb-undo-btn" data-vdb-act="undo">撤回</button>`
          : "";
        return `
          <div class="ml-vdb-inserted-row" role="status">
            <div class="ml-vdb-inserted-left">
              <span class="ml-vdb-ok-icon" aria-hidden="true">${iconSvg("check")}</span>
              <span class="ml-vdb-inserted-text">${esc(summary)}</span>
            </div>
            <div class="ml-vdb-inserted-actions">
              ${undoHtml}
              <button type="button" class="ml-vdb-close-btn" data-vdb-act="dismiss" aria-label="关闭已插入提示">${iconSvg("close")}</button>
            </div>
          </div>
        `;
      }

      // error phase
      const errMsg = (errorState && errorState.message) || "语音转写失败，请重试。";
      return `
        <div class="ml-vdb-error-row" role="alert">
          <div class="ml-vdb-error-left">
            <span class="ml-vdb-err-icon" aria-hidden="true">${iconSvg("alert")}</span>
            <div class="ml-vdb-err-copy">
              <span class="ml-vdb-err-title">${esc(errMsg)}</span>
              <span class="ml-vdb-err-note">原有草稿与选区未改动</span>
            </div>
          </div>
          <div class="ml-vdb-error-actions">
            <button type="button" class="ml-vdb-err-btn" data-vdb-act="retry">重试转写</button>
            <button type="button" class="ml-vdb-err-btn" data-vdb-act="rerecord">重新口述</button>
            <button type="button" class="ml-vdb-err-btn is-ghost" data-vdb-act="cancel">关闭</button>
          </div>
        </div>
      `;
    }

    function getAvailableWidth() {
      const vw = Math.max(260, global.innerWidth || 1024);
      const cw = rootEl.clientWidth || (container && container.clientWidth) || vw;
      return Math.max(240, Math.min(cw, vw - 24));
    }

    function syncReviewTextareaHeight(ta) {
      if (!ta) return;
      ta.style.height = "auto";
      const nextH = clamp(Math.ceil(ta.scrollHeight), 50, 168);
      ta.style.height = `${nextH}px`;
    }

    function measurePhaseGeometry(targetPhase, htmlStr) {
      const availW = getAvailableWidth();
      if (targetPhase === "idle") {
        if (opts.variant === "composer-dock") {
          return { w: 0, h: 0, morphRadius: 20, restRadius: "999px", autoHeightAfter: false };
        }
        return { w: 38, h: 38, morphRadius: 19, restRadius: "999px", autoHeightAfter: false };
      }

      const isCard = targetPhase === "review" || targetPhase === "error";
      const cardW =
        opts.variant === "composer-dock"
          ? availW
          : Math.min(opts.reviewMaxWidth, availW);

      measurerEl.innerHTML = "";
      const box = document.createElement("div");
      box.className = `ml-vdb-measurer-box${isCard ? " is-card" : ""}`;
      if (isCard) {
        box.style.width = `${cardW}px`;
      } else {
        box.style.maxWidth = `${availW}px`;
      }
      box.innerHTML = htmlStr;
      measurerEl.appendChild(box);

      const cloneTa = box.querySelector("[data-vdb-textarea]");
      if (cloneTa) {
        cloneTa.value = editedText;
        syncReviewTextareaHeight(cloneTa);
      }

      const rect = box.getBoundingClientRect();
      measurerEl.innerHTML = "";

      const w = isCard
        ? cardW
        : clamp(Math.ceil(rect.width), targetPhase === "transcribing" ? 210 : 244, availW);
      const h = Math.max(targetPhase === "inserted" ? 40 : 44, Math.ceil(rect.height));

      if (targetPhase === "review") {
        return { w, h, morphRadius: 16, restRadius: "16px", autoHeightAfter: true };
      }
      if (targetPhase === "error") {
        return { w, h, morphRadius: 14, restRadius: "14px", autoHeightAfter: true };
      }
      return {
        w,
        h,
        morphRadius: Math.round(h / 2),
        restRadius: "999px",
        autoHeightAfter: false
      };
    }

    function applyRender(prevPhase, renderOpts) {
      if (destroyed) return;
      const rCfg = renderOpts || {};
      const reduced = prefersReducedMotion();
      const instant = Boolean(rCfg.instant) || reduced;

      if (morphSettleTimer) {
        global.clearTimeout(morphSettleTimer);
        morphSettleTimer = null;
      }
      if (contentEnterRaf) {
        global.cancelAnimationFrame(contentEnterRaf);
        contentEnterRaf = null;
      }
      if (dockEnterRaf) {
        global.cancelAnimationFrame(dockEnterRaf);
        dockEnterRaf = null;
      }

      const comingFromDockIdle = opts.variant === "composer-dock" && prevPhase === "idle" && phase !== "idle";
      const goingToDockIdle = opts.variant === "composer-dock" && phase === "idle";

      // Capture live visual geometry mid-flight before replacing content
      let liveRect = null;
      let liveRadius = 20;
      if (!instant && !comingFromDockIdle && !goingToDockIdle && lastMeasuredW > 0 && lastMeasuredH > 0) {
        liveRect = vesselEl.getBoundingClientRect();
        const computedR = parseFloat(global.getComputedStyle(vesselEl).borderRadius);
        liveRadius = Number.isFinite(computedR)
          ? Math.min(computedR, liveRect.height / 2)
          : Math.min(22, liveRect.height / 2);
      }

      rootEl.setAttribute("data-vdb-phase", phase);
      vesselEl.setAttribute("data-phase", phase);

      if (goingToDockIdle) {
        vesselEl.inert = true;
        vesselEl.setAttribute("aria-hidden", "true");
        contentEl.innerHTML = "";
        vesselEl.style.transition = "none";
        vesselEl.style.width = "";
        vesselEl.style.height = "";
        vesselEl.style.borderRadius = "999px";
        lastMeasuredW = 0;
        lastMeasuredH = 0;
        updateDisclosure();
        removeActiveInstance();
        return;
      }

      vesselEl.inert = false;
      vesselEl.removeAttribute("aria-hidden");

      const htmlStr = buildPhaseMarkup(phase);
      const targetGeo = measurePhaseGeometry(phase, htmlStr);

      contentEl.innerHTML = htmlStr;
      const ta = contentEl.querySelector("[data-vdb-textarea]");
      if (ta) {
        ta.value = editedText;
        syncReviewTextareaHeight(ta);
      }

      if (!instant && prevPhase !== phase) {
        contentEl.classList.add("is-entering");
      } else {
        contentEl.classList.remove("is-entering");
      }

      if (instant || comingFromDockIdle || !liveRect) {
        vesselEl.style.transition = "none";
        vesselEl.style.width = `${targetGeo.w}px`;
        vesselEl.style.height = `${targetGeo.h}px`;
        vesselEl.style.borderRadius = targetGeo.restRadius;
        if (comingFromDockIdle && !reduced) {
          vesselEl.classList.add("is-dock-entering");
        } else {
          vesselEl.classList.remove("is-dock-entering");
        }
        lastMeasuredW = targetGeo.w;
        lastMeasuredH = targetGeo.h;
        void vesselEl.offsetWidth;
        vesselEl.style.transition = "";
        if (comingFromDockIdle && !reduced) {
          dockEnterRaf = global.requestAnimationFrame(() => {
            dockEnterRaf = null;
            vesselEl.classList.remove("is-dock-entering");
          });
        }
        if (targetGeo.autoHeightAfter) {
          vesselEl.style.height = "auto";
        }
      } else {
        vesselEl.style.transition = "none";
        vesselEl.style.width = `${liveRect.width.toFixed(1)}px`;
        vesselEl.style.height = `${liveRect.height.toFixed(1)}px`;
        vesselEl.style.borderRadius = `${liveRadius.toFixed(1)}px`;
        void vesselEl.offsetWidth;

        vesselEl.style.transition = "";
        vesselEl.style.width = `${targetGeo.w}px`;
        vesselEl.style.height = `${targetGeo.h}px`;
        vesselEl.style.borderRadius = `${targetGeo.morphRadius}px`;
        lastMeasuredW = targetGeo.w;
        lastMeasuredH = targetGeo.h;

        morphSettleTimer = global.setTimeout(() => {
          morphSettleTimer = null;
          if (destroyed) return;
          vesselEl.style.borderRadius = targetGeo.restRadius;
          if (targetGeo.autoHeightAfter) {
            vesselEl.style.height = "auto";
          }
        }, opts.morphDurationMs + 24);
      }

      if (!instant && prevPhase !== phase) {
        contentEnterRaf = global.requestAnimationFrame(() => {
          contentEnterRaf = null;
          contentEl.classList.remove("is-entering");
        });
      }

      updateDisclosure();
      markActiveInstance();

      if (phase === "listening") {
        startVadLoop();
      } else {
        stopVadLoop();
        if (phase === "paused") {
          for (let i = 0; i < barLevels.length; i += 1) barLevels[i] = VAD_FLOOR;
        }
      }
    }

    function getState() {
      return {
        phase,
        variant: opts.variant,
        elapsedSec,
        level: adapterLevel,
        interimText,
        rawTranscript,
        editedText,
        cleanFillers,
        target: sessionTarget,
        targetLabel: sessionTargetLabel,
        selectionText: sessionSelectionText,
        replaceRisk: sessionReplaceRisk,
        overwritePromptOpen,
        insertMode: sessionInsertMode,
        lastInsertMode,
        canUndo: Boolean(undoRecord),
        supportsPause: adapterSupportsPause(),
        isSimulated: adapterIsSimulated(),
        adapterName: (adapter && adapter.name) || "语音适配器",
        error: errorState ? Object.assign({}, errorState) : null
      };
    }

    function notifyStateChange() {
      if (opts.onStateChange) {
        opts.onStateChange(getState());
      }
    }

    function restoreFocusAfterExit() {
      const targetFocus =
        opts.variant === "standalone"
          ? contentEl.querySelector("[data-vdb-act='start']") || triggerEl
          : triggerEl;
      if (targetFocus && typeof targetFocus.focus === "function" && document.contains(targetFocus)) {
        try {
          targetFocus.focus();
        } catch (_) {}
      }
    }

    function captureSessionTarget(startOpts) {
      const so = startOpts || {};
      const hasExplicitTargetEl = Object.prototype.hasOwnProperty.call(so, "targetEl");
      const explicitEl = hasExplicitTargetEl
        ? (isTextControlEl(so.targetEl) ? so.targetEl : null)
        : isTextControlEl(so.target)
          ? so.target
          : opts.targetEl;

      sessionTargetEl = explicitEl || null;
      sessionTarget =
        typeof so.target === "string" && so.target
          ? so.target
          : opts.target || "composer";

      const rawLabel =
        so.targetLabel != null
          ? so.targetLabel
          : opts.targetLabel || (sessionTarget === "editor" ? "文档光标处" : "当前输入框");
      sessionTargetLabel = normalizeTargetDestination(rawLabel, sessionTarget);

      sessionInsertMode =
        so.insertMode === "replace" || so.insertMode === "append" || so.insertMode === "insert"
          ? so.insertMode
          : opts.insertMode;

      let targetHasContent = Boolean(so.targetHasContent);
      let fullLen = numOr(so.replaceCharCount, 0);

      if (sessionTargetEl) {
        const val = String(sessionTargetEl.value || "");
        sessionSelStart =
          typeof sessionTargetEl.selectionStart === "number"
            ? sessionTargetEl.selectionStart
            : val.length;
        sessionSelEnd =
          typeof sessionTargetEl.selectionEnd === "number"
            ? sessionTargetEl.selectionEnd
            : sessionSelStart;
        sessionSelectionText =
          so.selectionText != null
            ? String(so.selectionText)
            : val.slice(sessionSelStart, sessionSelEnd);
        targetHasContent = val.trim().length > 0;
        fullLen = val.length;
      } else {
        sessionSelStart = 0;
        sessionSelEnd = 0;
        sessionSelectionText = String(so.selectionText || "");
        if (sessionSelectionText.length > 0) targetHasContent = true;
      }

      sessionReplaceRisk =
        Boolean(so.replaceRisk) ||
        sessionSelectionText.length > 0 ||
        (sessionInsertMode === "replace" && targetHasContent);

      sessionReplaceCharCount =
        sessionSelectionText.length > 0
          ? sessionSelectionText.length
          : fullLen || sessionSelectionText.length;

      if (so.triggerEl && so.triggerEl.nodeType === 1) {
        triggerEl = so.triggerEl;
      } else if (
        document.activeElement &&
        document.activeElement !== document.body &&
        !rootEl.contains(document.activeElement)
      ) {
        triggerEl = document.activeElement;
      }
    }

    function createSessionHooks(sid) {
      return {
        onLevel(lvl) {
          if (destroyed || sid !== sessionId || phase !== "listening") return;
          adapterLevel = clamp(Number(lvl) || 0, 0, 1);
          lastLevelAt = global.performance ? global.performance.now() : Date.now();
          if (prefersReducedMotion()) {
            renderStaticReducedVad(adapterLevel);
          }
        },
        onInterim(text) {
          if (destroyed || sid !== sessionId || phase !== "listening") return;
          interimText = String(text || "");
          updateDisclosure();
        },
        onTranscript(text) {
          if (destroyed || sid !== sessionId) return;
          if (phase !== "transcribing" && phase !== "listening" && phase !== "paused") return;
          stopClock();
          stopVadLoop();
          const prev = phase;
          rawTranscript = String(text || "").trim();
          if (!rawTranscript) {
            errorState = {
              code: "empty-audio",
              message: "未检测到有效语音输入，请靠近麦克风后重新口述。"
            };
            phase = "error";
            applyRender(prev);
            announce(`语音听写失败：${errorState.message}`);
            if (opts.onError) opts.onError(Object.assign({ phase: "error" }, errorState));
            notifyStateChange();
            return;
          }
          userEditedInReview = false;
          preCleanSnapshot = rawTranscript;
          editedText = cleanFillers ? cleanSpokenFillers(rawTranscript) : rawTranscript;
          overwritePromptOpen = false;
          errorState = null;
          phase = "review";
          applyRender(prev);
          announce(`转写完成，可编辑并插入${sessionTargetLabel}。`);
          notifyStateChange();

          const ta = contentEl.querySelector("[data-vdb-textarea]");
          if (ta) {
            ta.focus();
            ta.setSelectionRange(ta.value.length, ta.value.length);
          }
        },
        onError(message, code) {
          if (destroyed || sid !== sessionId) return;
          stopClock();
          stopVadLoop();
          const prev = phase;
          errorState = {
            code: String(code || "transcribe-error"),
            message: String(message || "语音转写失败，原草稿与选区未改动。")
          };
          phase = "error";
          overwritePromptOpen = false;
          applyRender(prev);
          announce(`语音听写异常：${errorState.message}`);
          if (opts.onError) {
            opts.onError(Object.assign({ phase: "error" }, errorState));
          }
          notifyStateChange();
        }
      };
    }

    function start(startOpts) {
      if (destroyed) return false;
      if (adapter && typeof adapter.cancel === "function") {
        try {
          adapter.cancel();
        } catch (_) {}
      }
      stopClock();
      stopVadLoop();

      captureSessionTarget(startOpts);

      const prev = phase;
      sessionId += 1;
      const sid = sessionId;
      elapsedSec = 0;
      interimText = "";
      errorState = null;
      overwritePromptOpen = false;
      undoRecord = null;
      adapterLevel = 0;
      lastLevelAt = 0;
      for (let i = 0; i < barLevels.length; i += 1) barLevels[i] = VAD_FLOOR;

      phase = "listening";
      applyRender(prev);
      startClock();
      announce("已开始语音听写。按 Esc 可取消。");
      notifyStateChange();

      const hooks = createSessionHooks(sid);
      try {
        adapter.start(
          {
            target: sessionTarget,
            targetLabel: sessionTargetLabel,
            selectionText: sessionSelectionText,
            reducedMotion: prefersReducedMotion()
          },
          hooks
        );
      } catch (err) {
        hooks.onError(
          (err && err.message) || "无法启动语音识别适配器，原草稿未改动。",
          "adapter-start-failed"
        );
      }
      return true;
    }

    function pause() {
      if (destroyed || phase !== "listening") return false;
      if (!adapterSupportsPause()) return false;
      stopClock();
      stopVadLoop();
      adapterLevel = 0;
      if (adapter && typeof adapter.pause === "function") {
        try {
          adapter.pause();
        } catch (_) {}
      }
      const prev = phase;
      phase = "paused";
      applyRender(prev);
      announce(`语音听写已暂停，已录制 ${formatClock(elapsedSec)}。`);
      notifyStateChange();
      return true;
    }

    function resume() {
      if (destroyed || phase !== "paused") return false;
      if (!adapterSupportsPause()) return false;
      const prev = phase;
      phase = "listening";
      applyRender(prev);
      startClock();
      if (adapter && typeof adapter.resume === "function") {
        try {
          adapter.resume();
        } catch (_) {}
      }
      announce("已继续语音听写。");
      notifyStateChange();
      return true;
    }

    function stop() {
      if (destroyed || (phase !== "listening" && phase !== "paused")) return false;
      stopClock();
      stopVadLoop();
      adapterLevel = 0;
      const prev = phase;
      phase = "transcribing";
      applyRender(prev);
      announce("正在转写语音。");
      notifyStateChange();
      if (adapter && typeof adapter.stop === "function") {
        try {
          adapter.stop();
        } catch (err) {
          const hooks = createSessionHooks(sessionId);
          hooks.onError(
            (err && err.message) || "停止录音并转写失败，原草稿未改动。",
            "adapter-stop-failed"
          );
        }
      }
      return true;
    }

    function retry() {
      if (destroyed || phase !== "error") return false;
      const prevCode = errorState && errorState.code;
      if (prevCode === "permission-denied") {
        return start({
          target: sessionTarget,
          targetEl: sessionTargetEl,
          targetLabel: sessionTargetLabel,
          selectionText: sessionSelectionText,
          insertMode: sessionInsertMode,
          replaceRisk: sessionReplaceRisk,
          triggerEl
        });
      }

      sessionId += 1;
      const sid = sessionId;
      const prev = phase;
      errorState = null;
      phase = "transcribing";
      applyRender(prev);
      announce("正在重试转写语音。");
      notifyStateChange();

      const hooks = createSessionHooks(sid);
      if (adapter && typeof adapter.retry === "function") {
        try {
          adapter.retry(
            {
              target: sessionTarget,
              targetLabel: sessionTargetLabel,
              selectionText: sessionSelectionText,
              reducedMotion: prefersReducedMotion(),
              isRetry: true
            },
            hooks
          );
        } catch (err) {
          hooks.onError(
            (err && err.message) || "重试转写失败，请重新口述。",
            "retry-failed"
          );
        }
      } else {
        // Fallback when custom adapter does not provide retry(): start a fresh capture
        start({
          target: sessionTarget,
          targetEl: sessionTargetEl,
          targetLabel: sessionTargetLabel,
          selectionText: sessionSelectionText,
          insertMode: sessionInsertMode,
          replaceRisk: sessionReplaceRisk,
          triggerEl
        });
      }
      return true;
    }

    function cancel() {
      if (destroyed) return false;
      if (phase === "idle") return false;
      sessionId += 1;
      stopClock();
      stopVadLoop();
      if (adapter && typeof adapter.cancel === "function") {
        try {
          adapter.cancel();
        } catch (_) {}
      }
      const prev = phase;
      phase = "idle";
      elapsedSec = 0;
      interimText = "";
      errorState = null;
      overwritePromptOpen = false;
      adapterLevel = 0;
      undoRecord = null;
      applyRender(prev);
      announce("已取消语音听写。");
      notifyStateChange();
      restoreFocusAfterExit();
      return true;
    }

    function toggle(toggleOpts) {
      if (destroyed) return false;
      if (phase === "idle" || phase === "error" || phase === "inserted") {
        return start(toggleOpts);
      }
      if (phase === "listening" || phase === "paused") {
        return stop();
      }
      return cancel();
    }

    function applyDirectTargetInsertion(text, mode) {
      if (!sessionTargetEl || !opts.manageTargetEl || !isTextControlEl(sessionTargetEl)) {
        return null;
      }
      const el = sessionTargetEl;
      const oldVal = String(el.value || "");
      const maxLen = oldVal.length;
      const startPos = clamp(sessionSelStart, 0, maxLen);
      const endPos = clamp(sessionSelEnd, startPos, maxLen);

      const snapshot = {
        el,
        value: oldVal,
        selectionStart: startPos,
        selectionEnd: endPos
      };

      let nextVal = oldVal;
      let nextCaret = startPos + text.length;

      if (mode === "replace") {
        if (endPos > startPos) {
          nextVal = oldVal.slice(0, startPos) + text + oldVal.slice(endPos);
          nextCaret = startPos + text.length;
        } else {
          nextVal = text;
          nextCaret = text.length;
        }
      } else if (mode === "append") {
        if (endPos > startPos) {
          const needSpace = endPos > 0 && !/[\s\n]$/.test(oldVal.slice(0, endPos)) && /^[A-Za-z0-9]/.test(text);
          const sep = needSpace ? " " : "";
          nextVal = oldVal.slice(0, endPos) + sep + text + oldVal.slice(endPos);
          nextCaret = endPos + sep.length + text.length;
        } else {
          const needBreak = oldVal.length > 0 && !/[\s\n]$/.test(oldVal);
          const sep = needBreak ? "\n" : "";
          nextVal = oldVal + sep + text;
          nextCaret = nextVal.length;
        }
      } else {
        // standard caret insert
        nextVal = oldVal.slice(0, startPos) + text + oldVal.slice(endPos);
        nextCaret = startPos + text.length;
      }

      el.value = nextVal;
      if (typeof el.setSelectionRange === "function") {
        try {
          el.setSelectionRange(nextCaret, nextCaret);
        } catch (_) {}
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      return snapshot;
    }

    function confirmInsert(explicitMode) {
      if (destroyed || phase !== "review") return false;
      const ta = contentEl.querySelector("[data-vdb-textarea]");
      const finalText = String(ta ? ta.value : editedText).trim();
      if (!finalText) return false;
      editedText = finalText;

      // High-risk overwrite protection: never silently replace non-empty selection or replace-target content
      if (!explicitMode && sessionReplaceRisk && !overwritePromptOpen) {
        overwritePromptOpen = true;
        applyRender(phase);
        announce(`注意：继续将替换已有内容（${sessionReplaceCharCount} 字），请选择确认替换、改为追加或取消。`);
        notifyStateChange();
        const confirmBtn = contentEl.querySelector("[data-vdb-act='confirm-replace']");
        if (confirmBtn) confirmBtn.focus();
        return false;
      }

      const mode =
        explicitMode === "replace" || explicitMode === "append" || explicitMode === "insert"
          ? explicitMode
          : sessionReplaceRisk
            ? "replace"
            : sessionInsertMode;

      const domSnapshot = applyDirectTargetInsertion(finalText, mode);
      let hostUndoToken = undefined;
      let hostUndoFn = null;

      if (opts.onInsert) {
        const res = opts.onInsert({
          text: finalText,
          target: sessionTarget,
          targetLabel: sessionTargetLabel,
          targetEl: sessionTargetEl,
          mode,
          selectionText: sessionSelectionText,
          appliedToTargetEl: Boolean(domSnapshot)
        });
        if (typeof res === "function") {
          hostUndoFn = res;
        } else if (res && typeof res === "object") {
          if (typeof res.undo === "function") hostUndoFn = res.undo;
          if ("undoToken" in res) hostUndoToken = res.undoToken;
        }
      }

      undoRecord =
        domSnapshot || hostUndoFn || hostUndoToken !== undefined || opts.onUndo
          ? {
              domSnapshot,
              hostUndoFn,
              hostUndoToken
            }
          : null;

      lastInsertMode = mode;
      if (mode === "replace" && sessionSelectionText.length > 0) {
        lastInsertSummary = `已替换${sessionTargetLabel}选中内容`;
      } else if (mode === "append") {
        lastInsertSummary = `已追加至${sessionTargetLabel}`;
      } else {
        lastInsertSummary = `已插入${sessionTargetLabel}`;
      }

      const prev = phase;
      overwritePromptOpen = false;
      phase = "inserted";
      applyRender(prev);
      announce(`${lastInsertSummary}，可点击撤回恢复原内容。`);
      notifyStateChange();
      return true;
    }

    function undo() {
      if (destroyed || !undoRecord) return false;
      const rec = undoRecord;
      undoRecord = null;

      if (rec.domSnapshot && rec.domSnapshot.el && document.contains(rec.domSnapshot.el)) {
        const el = rec.domSnapshot.el;
        el.value = rec.domSnapshot.value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        if (typeof el.focus === "function") {
          try {
            el.focus();
          } catch (_) {}
        }
        if (typeof el.setSelectionRange === "function") {
          try {
            el.setSelectionRange(rec.domSnapshot.selectionStart, rec.domSnapshot.selectionEnd);
          } catch (_) {}
        }
      }

      if (typeof rec.hostUndoFn === "function") {
        rec.hostUndoFn();
      }
      if (opts.onUndo && (rec.hostUndoToken !== undefined || !rec.hostUndoFn)) {
        opts.onUndo(rec.hostUndoToken);
      }

      const prev = phase;
      phase = "idle";
      lastInsertSummary = "";
      applyRender(prev);
      announce("已撤回本次语音插入，原文本与选区已恢复。");
      notifyStateChange();
      const activeEl = document.activeElement;
      const hostRetainedFocus = Boolean(
        activeEl && activeEl !== document.body && activeEl !== document.documentElement && !rootEl.contains(activeEl)
      );
      if (!rec.domSnapshot && !hostRetainedFocus) restoreFocusAfterExit();
      return true;
    }

    function clearInserted() {
      if (destroyed || phase !== "inserted") return false;
      const prev = phase;
      undoRecord = null;
      lastInsertSummary = "";
      phase = "idle";
      applyRender(prev);
      notifyStateChange();
      return true;
    }

    function setAdapter(nextAdapter) {
      if (destroyed) return false;
      if (!nextAdapter || typeof nextAdapter.start !== "function") {
        throw new Error("VoiceDictationBar.setAdapter requires an adapter implementing start(ctx, hooks).");
      }
      if (phase === "listening" || phase === "paused" || phase === "transcribing") {
        cancel();
      }
      if (ownsAdapter && adapter && typeof adapter.destroy === "function") {
        try {
          adapter.destroy();
        } catch (_) {}
      }
      adapter = nextAdapter;
      ownsAdapter = false;
      updateDisclosure();
      notifyStateChange();
      return true;
    }

    function setOptions(patch) {
      if (destroyed || !patch || typeof patch !== "object") return;
      if (patch.variant === "standalone" || patch.variant === "composer-dock") {
        opts.variant = patch.variant;
      }
      if (patch.align === "start" || patch.align === "center") {
        opts.align = patch.align;
      }
      if (patch.theme === "light" || patch.theme === "dark" || patch.theme === "auto") {
        opts.theme = patch.theme;
      }
      if (patch.morphDurationMs !== undefined) {
        opts.morphDurationMs = clamp(numOr(patch.morphDurationMs, opts.morphDurationMs), 120, 600);
      }
      if (patch.reviewMaxWidth !== undefined) {
        opts.reviewMaxWidth = clamp(numOr(patch.reviewMaxWidth, opts.reviewMaxWidth), 300, 760);
      }
      if (typeof patch.cleanFillers === "boolean") {
        opts.cleanFillers = patch.cleanFillers;
        cleanFillers = patch.cleanFillers;
      }
      if (typeof patch.showDisclosure === "boolean") {
        opts.showDisclosure = patch.showDisclosure;
      }
      if (typeof patch.target === "string") {
        opts.target = patch.target;
      }
      if (patch.targetEl !== undefined) {
        opts.targetEl = isTextControlEl(patch.targetEl) ? patch.targetEl : null;
      }
      if (patch.targetLabel !== undefined) {
        opts.targetLabel = String(patch.targetLabel || "");
      }
      if (patch.insertMode === "insert" || patch.insertMode === "replace" || patch.insertMode === "append") {
        opts.insertMode = patch.insertMode;
      }
      if (phase === "paused" && !adapterSupportsPause()) {
        phase = "listening";
        if (adapter && typeof adapter.resume === "function") {
          try {
            adapter.resume();
          } catch (_) {}
        }
        startClock();
        startVadLoop();
      }
      applyBaseVars();
      applyRender(phase, { instant: true });
      notifyStateChange();
    }

    // Internal preview-jump helper used exclusively by Motion Lab Playground / Gallery
    function inspectPhase(targetPhase, previewOpts) {
      if (destroyed) return;
      const po = previewOpts || {};
      sessionId += 1;
      stopClock();
      stopVadLoop();
      if (adapter && typeof adapter.cancel === "function") {
        try {
          adapter.cancel();
        } catch (_) {}
      }

      if (targetPhase === "idle") {
        const prev = phase;
        phase = "idle";
        elapsedSec = 0;
        interimText = "";
        errorState = null;
        overwritePromptOpen = false;
        undoRecord = null;
        applyRender(prev);
        notifyStateChange();
        return;
      }

      if (targetPhase === "listening") {
        start(po);
        return;
      }

      captureSessionTarget(po);
      const prev = phase;
      const scen =
        DEFAULT_SCENARIOS[sessionTarget] || DEFAULT_SCENARIOS.composer;

      if (targetPhase === "paused") {
        if (!adapterSupportsPause()) {
          start(po);
          return;
        }
        elapsedSec = numOr(po.elapsedSec, 8);
        interimText = "";
        errorState = null;
        phase = "paused";
        applyRender(prev);
        notifyStateChange();
        return;
      }

      if (targetPhase === "transcribing") {
        elapsedSec = numOr(po.elapsedSec, 6);
        errorState = null;
        phase = "transcribing";
        applyRender(prev);
        notifyStateChange();
        return;
      }

      if (targetPhase === "review") {
        rawTranscript = String(po.rawTranscript || scen.transcript);
        userEditedInReview = false;
        preCleanSnapshot = rawTranscript;
        editedText = cleanFillers ? cleanSpokenFillers(rawTranscript) : rawTranscript;
        overwritePromptOpen = Boolean(po.overwritePromptOpen && sessionReplaceRisk);
        errorState = null;
        phase = "review";
        applyRender(prev);
        notifyStateChange();
        return;
      }

      if (targetPhase === "inserted") {
        rawTranscript = String(po.rawTranscript || scen.transcript);
        editedText = cleanFillers ? cleanSpokenFillers(rawTranscript) : rawTranscript;
        phase = "review";
        overwritePromptOpen = false;
        sessionReplaceRisk = false;
        confirmInsert("insert");
        return;
      }

      if (targetPhase === "error") {
        const fault = resolveSimulatedFault(po.fault || "timeout") || {
          code: "timeout",
          message: "转写服务响应超时，原草稿与选区未改动。"
        };
        errorState = fault;
        overwritePromptOpen = false;
        phase = "error";
        applyRender(prev);
        notifyStateChange();
      }
    }

    // Event delegation
    function onContentClick(e) {
      const btn = e.target.closest("[data-vdb-act]");
      if (!btn || btn.disabled) return;
      const act = btn.getAttribute("data-vdb-act");
      if (act === "start") {
        triggerEl = btn;
        start();
      } else if (act === "pause") {
        pause();
      } else if (act === "resume") {
        resume();
      } else if (act === "stop") {
        stop();
      } else if (act === "cancel") {
        cancel();
      } else if (act === "dismiss") {
        clearInserted();
        restoreFocusAfterExit();
      } else if (act === "undo") {
        undo();
      } else if (act === "retry") {
        retry();
      } else if (act === "rerecord") {
        start({
          target: sessionTarget,
          targetEl: sessionTargetEl,
          targetLabel: sessionTargetLabel,
          selectionText: sessionSelectionText,
          insertMode: sessionInsertMode,
          replaceRisk: sessionReplaceRisk,
          triggerEl
        });
      } else if (act === "toggle-clean") {
        const ta = contentEl.querySelector("[data-vdb-textarea]");
        const currentVal = ta ? ta.value : editedText;
        cleanFillers = !cleanFillers;
        if (cleanFillers) {
          preCleanSnapshot = currentVal;
          editedText = userEditedInReview
            ? cleanSpokenFillers(currentVal)
            : cleanSpokenFillers(rawTranscript || currentVal);
        } else {
          editedText = userEditedInReview ? preCleanSnapshot || currentVal : rawTranscript || currentVal;
        }
        btn.setAttribute("aria-pressed", String(cleanFillers));
        if (ta) {
          ta.value = editedText;
          syncReviewTextareaHeight(ta);
        }
        const insertBtn = contentEl.querySelector("[data-vdb-act='insert']");
        if (insertBtn) insertBtn.disabled = !editedText.trim();
        notifyStateChange();
      } else if (act === "insert") {
        confirmInsert();
      } else if (act === "confirm-replace") {
        confirmInsert("replace");
      } else if (act === "confirm-append") {
        confirmInsert("append");
      } else if (act === "cancel-overwrite") {
        overwritePromptOpen = false;
        applyRender(phase);
        const insertBtn = contentEl.querySelector("[data-vdb-act='insert']");
        if (insertBtn) insertBtn.focus();
        notifyStateChange();
      }
    }

    function onContentInput(e) {
      if (!e.target.matches("[data-vdb-textarea]")) return;
      editedText = e.target.value;
      userEditedInReview = true;
      syncReviewTextareaHeight(e.target);
      const insertBtn = contentEl.querySelector("[data-vdb-act='insert']");
      if (insertBtn) insertBtn.disabled = !editedText.trim();
    }

    function onRootKeyDown(e) {
      if (phase === "review" && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        if (!overwritePromptOpen) {
          confirmInsert();
        }
      }
    }

    function onWindowKeyDown(e) {
      if (destroyed || e.key !== "Escape" || phase === "idle") return;
      const activeEl = document.activeElement;
      const focusInsideSelf =
        rootEl.contains(activeEl) ||
        (sessionTargetEl && sessionTargetEl === activeEl) ||
        (triggerEl && triggerEl === activeEl);
      const focusInsideOtherVdb =
        activeEl && activeEl.closest && activeEl.closest(".ml-vdb-root") && !rootEl.contains(activeEl);
      if (focusInsideOtherVdb) return;

      const isTopmostActive =
        activeInstanceOrder.length > 0 && activeInstanceOrder[activeInstanceOrder.length - 1] === uid;
      if (!focusInsideSelf && !isTopmostActive) return;

      e.preventDefault();
      if (phase === "review" && overwritePromptOpen) {
        overwritePromptOpen = false;
        applyRender(phase);
        const insertBtn = contentEl.querySelector("[data-vdb-act='insert']");
        if (insertBtn) insertBtn.focus();
        notifyStateChange();
        return;
      }
      cancel();
    }

    function onWindowResize() {
      if (destroyed || phase === "idle") return;
      applyRender(phase, { instant: true });
    }

    contentEl.addEventListener("click", onContentClick);
    contentEl.addEventListener("input", onContentInput);
    rootEl.addEventListener("keydown", onRootKeyDown);
    global.addEventListener("keydown", onWindowKeyDown);
    global.addEventListener("resize", onWindowResize);

    applyBaseVars();
    applyRender("idle", { instant: true });

    const instance = {
      start,
      toggle,
      pause,
      resume,
      stop,
      cancel,
      retry,
      confirmInsert,
      undo,
      clearInserted,
      setAdapter,
      setOptions,
      getState,
      destroy() {
        if (destroyed) return;
        destroyed = true;
        sessionId += 1;
        stopClock();
        stopVadLoop();
        removeActiveInstance();
        if (morphSettleTimer) global.clearTimeout(morphSettleTimer);
        if (contentEnterRaf) global.cancelAnimationFrame(contentEnterRaf);
        if (dockEnterRaf) global.cancelAnimationFrame(dockEnterRaf);

        if (adapter) {
          try {
            if (typeof adapter.cancel === "function") adapter.cancel();
            if (ownsAdapter && typeof adapter.destroy === "function") adapter.destroy();
          } catch (_) {}
        }

        contentEl.removeEventListener("click", onContentClick);
        contentEl.removeEventListener("input", onContentInput);
        rootEl.removeEventListener("keydown", onRootKeyDown);
        global.removeEventListener("keydown", onWindowKeyDown);
        global.removeEventListener("resize", onWindowResize);

        if (rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
        if (srEl.parentNode) srEl.parentNode.removeChild(srEl);
        if (measurerEl.parentNode) measurerEl.parentNode.removeChild(measurerEl);
      }
    };

    internalControllers.set(instance, { inspectPhase });
    return instance;
  }

  global.MotionLabVoiceDictationBar = {
    create,
    createSimulatedAdapter
  };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (#29)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildStageWorkbench(container, ctx, stageOpts) {
    const isGallery = Boolean(stageOpts && stageOpts.gallery);
    const initParams = (ctx && ctx.params) || {};

    let supportsPause = initParams.supportsPause !== "off";
    let simulateFault = initParams.simulateFault || "none";
    let initialPhase = isGallery ? "listening" : initParams.initialPhase || "idle";
    let morphDurationMs = clamp(numOr(initParams.morphDuration, 260), 160, 420);
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";

    const DEFAULT_DRAFT =
      "当前文档约束：组件在静默状态不得占用多余纵向空间，所有瞬态操作条保持单一平面层级。";

    const stage = document.createElement("div");
    stage.className = `ml-vdb-stage${isGallery ? " is-gallery" : ""}`;
    stage.innerHTML = isGallery
      ? `
        <div class="ml-vdb-stage-bar">
          <div class="ml-vdb-stage-pills" role="group" aria-label="快捷预览状态">
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="idle">待机</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="listening">听写</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="transcribing">转写</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="review">审阅</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="inserted">已插入</button>
          </div>
        </div>
        <div class="ml-vdb-stage-body">
          <div class="ml-vdb-stage-center" data-vdb-mount></div>
          <div class="ml-vdb-target-box">
            <div class="ml-vdb-target-head">
              <span class="ml-vdb-target-label">目标输入框（实时光标插入 &amp; 单步撤回）</span>
            </div>
            <textarea class="ml-vdb-target-textarea" data-vdb-demo-target aria-label="目标输入框">${esc(DEFAULT_DRAFT)}</textarea>
          </div>
        </div>
      `
      : `
        <div class="ml-vdb-stage-bar">
          <div class="ml-vdb-stage-pills" role="group" aria-label="连续 7 态切换">
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="idle">01 待机</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="listening">02 听写</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="paused">03 暂停</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="transcribing">04 转写</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="review">05 审阅</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="inserted">06 已插入</button>
            <button type="button" class="ml-vdb-stage-btn" data-vdb-jump="error">07 异常</button>
          </div>
        </div>
        <div class="ml-vdb-stage-body">
          <div class="ml-vdb-stage-center" data-vdb-mount></div>
          <div class="ml-vdb-target-box">
            <div class="ml-vdb-target-head">
              <span class="ml-vdb-target-label">目标文本域（直接验证光标插入、选区覆盖保护与单步撤回）</span>
              <div class="ml-vdb-target-tools">
                <button type="button" class="ml-vdb-stage-btn" data-vdb-demo-select>选中一段正文（测覆盖保护）</button>
                <button type="button" class="ml-vdb-stage-btn" data-vdb-demo-clear>清空</button>
              </div>
            </div>
            <textarea class="ml-vdb-target-textarea" data-vdb-demo-target aria-label="目标文本域">${esc(DEFAULT_DRAFT)}</textarea>
          </div>
          <div class="ml-vdb-stage-log">
            <span class="ml-vdb-stage-log-dot" aria-hidden="true"></span>
            <span data-vdb-log>点击圆形麦克风开始口述，或选中下方文本测试高风险覆盖确认。</span>
          </div>
        </div>
      `;

    container.innerHTML = "";
    container.appendChild(stage);

    const mountHost = stage.querySelector("[data-vdb-mount]");
    const targetTa = stage.querySelector("[data-vdb-demo-target]");
    const logEl = stage.querySelector("[data-vdb-log]");

    function setLog(msg) {
      if (logEl) logEl.textContent = msg;
    }

    function applyStageTheme() {
      stage.classList.toggle("is-theme-light", theme === "light");
      stage.classList.toggle("is-theme-dark", theme === "dark");
    }

    function syncJumpButtons(activePhase) {
      stage.querySelectorAll("[data-vdb-jump]").forEach((btn) => {
        btn.classList.toggle("is-active", btn.getAttribute("data-vdb-jump") === activePhase);
      });
    }

    const simAdapter = createSimulatedAdapter({
      supportsPause,
      simulateError: simulateFault === "none" ? null : simulateFault,
      recoverOnRetry: true
    });

    const vdb = create(mountHost, {
      variant: "standalone",
      theme,
      morphDurationMs,
      reviewMaxWidth: isGallery ? 448 : 540,
      adapter: simAdapter,
      target: "composer",
      targetEl: targetTa,
      targetLabel: "当前输入框",
      isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
      onInsert(payload) {
        const modeText =
          payload.mode === "replace"
            ? "已确认替换选区"
            : payload.mode === "append"
              ? "已安全改为追加（原选区保留）"
              : "已在光标处插入";
        setLog(`${modeText}（${payload.text.length} 字），可点击「撤回」精确还原原文本与选区。`);
      },
      onUndo() {
        setLog("已执行单步撤回，原文本内容与光标选区已精确恢复。");
      },
      onError(err) {
        setLog(`异常拦截（${err.code}）：${err.message}`);
      },
      onStateChange(snap) {
        syncJumpButtons(snap.phase);
        if (!isGallery && ctx && typeof ctx.syncParam === "function" && snap.phase !== initialPhase) {
          initialPhase = snap.phase;
          ctx.syncParam("initialPhase", snap.phase);
        }
        emitSummary(snap);
      }
    });

    const ctrl = internalControllers.get(vdb);

    function emitSummary(snap) {
      if (ctx && typeof ctx.emitState === "function") {
        const s = snap || vdb.getState();
        ctx.emitState(`${s.phase} · pause=${s.supportsPause ? "on" : "off"} · ${morphDurationMs}ms`);
      }
    }

    function jumpToPhase(nextPhase) {
      if (nextPhase === "paused" && !supportsPause) {
        setLog("当前适配器 supportsPause=false，已按能力门控跳过暂停态并保持监听。");
        ctrl.inspectPhase("listening", { targetEl: targetTa, targetLabel: "当前输入框" });
        return;
      }
      ctrl.inspectPhase(nextPhase, {
        targetEl: targetTa,
        targetLabel: "当前输入框",
        fault: simulateFault === "none" ? "timeout" : simulateFault
      });
      if (nextPhase === "idle") {
        setLog("待机态：38px 克制圆形麦克风按钮（零发光球、零装饰波纹）。");
      } else if (nextPhase === "listening") {
        setLog("听写态：12 根非对称 VAD 微条（35ms 快攻 / 180ms 释放）实时响应音频能量。");
      } else if (nextPhase === "paused") {
        setLog("暂停态：VAD 定格低平，仅在适配器 supportsPause=true 时开启。");
      } else if (nextPhase === "transcribing") {
        setLog("转写态：平滑形变为中性灰胶囊条，仅展示克制旋转指示器（绝不伪造百分比）。");
      } else if (nextPhase === "review") {
        setLog("审阅态：单平面可直接编辑，支持一键去口语词与高风险选区覆盖保护。");
      } else if (nextPhase === "inserted") {
        setLog("已插入态：紧凑单行反馈条 + 一键撤回，精确恢复原文本与原选区。");
      } else if (nextPhase === "error") {
        setLog("异常恢复态：明示错误原因并保留原草稿，支持重试转写或重新口述。");
      }
    }

    stage.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-vdb-jump]");
      if (jumpBtn) {
        jumpToPhase(jumpBtn.getAttribute("data-vdb-jump"));
        return;
      }
      if (e.target.closest("[data-vdb-demo-select]")) {
        if (!targetTa.value.trim()) targetTa.value = DEFAULT_DRAFT;
        targetTa.focus();
        const startIdx = Math.min(7, targetTa.value.length);
        const endIdx = Math.min(25, targetTa.value.length);
        targetTa.setSelectionRange(startIdx, endIdx);
        ctrl.inspectPhase("review", {
          targetEl: targetTa,
          targetLabel: "当前输入框",
          selectionText: targetTa.value.slice(startIdx, endIdx)
        });
        setLog("已选中目标文本片段并进入审阅态：点击「插入文本」将触发展开内联覆盖确认行。");
        return;
      }
      if (e.target.closest("[data-vdb-demo-clear]")) {
        targetTa.value = "";
        targetTa.focus();
        setLog("已清空目标文本域，可直接测试无覆盖风险的光标插入。");
      }
    });

    applyStageTheme();
    if (initialPhase !== "idle") {
      jumpToPhase(initialPhase);
    } else {
      syncJumpButtons("idle");
      emitSummary();
    }

    return {
      getStateSummary() {
        const s = vdb.getState();
        return `${s.phase} · pause=${s.supportsPause ? "on" : "off"} · ${morphDurationMs}ms`;
      },
      setParam(key, val) {
        if (key === "supportsPause") {
          supportsPause = val !== "off";
          simAdapter.setSupportsPause(supportsPause);
          const cur = vdb.getState().phase;
          if (!supportsPause && cur === "paused") {
            ctrl.inspectPhase("listening", { targetEl: targetTa, targetLabel: "当前输入框" });
          } else {
            vdb.setOptions({});
          }
          emitSummary();
        } else if (key === "simulateFault") {
          simulateFault = String(val || "none");
          simAdapter.setSimulateError(simulateFault === "none" ? null : simulateFault);
          if (vdb.getState().phase === "error") {
            jumpToPhase("error");
          }
        } else if (key === "initialPhase" && !isGallery) {
          initialPhase = String(val || "idle");
          jumpToPhase(initialPhase);
        } else if (key === "morphDuration") {
          morphDurationMs = clamp(numOr(val, 260), 160, 420);
          vdb.setOptions({ morphDurationMs });
          emitSummary();
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          applyStageTheme();
          vdb.setOptions({ theme });
        }
      },
      reset() {
        supportsPause = true;
        simulateFault = "none";
        initialPhase = isGallery ? "listening" : "idle";
        morphDurationMs = 260;
        theme = "auto";
        simAdapter.setSupportsPause(true);
        simAdapter.setSimulateError(null);
        targetTa.value = DEFAULT_DRAFT;
        applyStageTheme();
        vdb.setOptions({ theme: "auto", morphDurationMs: 260 });
        jumpToPhase(initialPhase);
      },
      destroy() {
        vdb.destroy();
        simAdapter.destroy();
      }
    };
  }

  function buildContextWorkspace(container, ctx) {
    const initParams = (ctx && ctx.params) || {};
    let supportsPause = initParams.supportsPause !== "off";
    let simulateFault = initParams.simulateFault || "none";
    let morphDurationMs = clamp(numOr(initParams.morphDuration, 260), 160, 420);
    let theme = initParams.theme === "light" || initParams.theme === "dark" ? initParams.theme : "auto";

    const DOC_INITIAL =
      "一、设计原则\n所有瞬态浮层仅在明确触发后出现，待机状态下保持 0px 占位，不干扰正文阅读。\n\n二、待补充约定\n";

    const shell = document.createElement("div");
    shell.className = "ml-vdb-ctx-shell";
    if (theme === "light" || theme === "dark") {
      shell.setAttribute("data-ml-theme", theme);
    }
    shell.innerHTML = `
      <header class="ml-vdb-ctx-nav">
        <div class="ml-vdb-ctx-brand">
          <span class="ml-vdb-ctx-mark" aria-hidden="true">K</span>
          <span>Kuro Studio · 产品设计说明</span>
        </div>
        <button type="button" class="ml-vdb-ctx-btn" data-ctx-doc-mic>
          ${iconSvg("mic")}
          <span>文档光标听写</span>
        </button>
      </header>
      <div class="ml-vdb-ctx-doc">
        <div class="ml-vdb-ctx-doc-head">
          <h3 class="ml-vdb-ctx-doc-title">surface-hierarchy.md</h3>
        </div>
        <textarea class="ml-vdb-ctx-editor" data-ctx-doc-editor aria-label="文档编辑区">${esc(DOC_INITIAL)}</textarea>
        <div class="ml-vdb-ctx-sent" data-ctx-sent>待机状态下听写条占位 0px；点击输入框麦克风自动锁定「当前输入框」，点击右上角按钮锁定「文档光标处」。</div>
      </div>
      <div class="ml-vdb-ctx-dock">
        <div data-ctx-vdb-host></div>
        <div class="ml-vdb-ctx-composer">
          <textarea class="ml-vdb-ctx-input" data-ctx-prompt-input rows="2" placeholder="输入或口述给 AI 的指令…"></textarea>
          <div class="ml-vdb-ctx-composer-foot">
            <span class="ml-vdb-ctx-hint">提交指令后将自动清空「已插入」状态条</span>
            <div class="ml-vdb-ctx-composer-acts">
              <button type="button" class="ml-vdb-ctx-mic" data-ctx-composer-mic aria-label="开始语音听写" aria-pressed="false" title="语音听写">
                ${iconSvg("mic")}
              </button>
              <button type="button" class="ml-vdb-ctx-send" data-ctx-send disabled>发送指令</button>
            </div>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = "";
    container.appendChild(shell);

    const docEditor = shell.querySelector("[data-ctx-doc-editor]");
    const docMicBtn = shell.querySelector("[data-ctx-doc-mic]");
    const promptInput = shell.querySelector("[data-ctx-prompt-input]");
    const composerMicBtn = shell.querySelector("[data-ctx-composer-mic]");
    const sendBtn = shell.querySelector("[data-ctx-send]");
    const sentEl = shell.querySelector("[data-ctx-sent]");
    const vdbHost = shell.querySelector("[data-ctx-vdb-host]");

    function syncSendDisabled() {
      sendBtn.disabled = !promptInput.value.trim();
    }

    const simAdapter = createSimulatedAdapter({
      supportsPause,
      simulateError: simulateFault === "none" ? null : simulateFault,
      recoverOnRetry: true
    });

    const vdb = create(vdbHost, {
      variant: "composer-dock",
      theme,
      morphDurationMs,
      adapter: simAdapter,
      target: "composer",
      targetEl: promptInput,
      targetLabel: "当前输入框",
      isReducedMotion: () => Boolean(ctx && ctx.isReducedMotion && ctx.isReducedMotion()),
      onInsert(payload) {
        syncSendDisabled();
        sentEl.textContent = `已通过语音${payload.mode === "replace" ? "替换" : payload.mode === "append" ? "追加" : "插入"}至「${payload.targetLabel}」，可随时点击撤回。`;
      },
      onUndo() {
        syncSendDisabled();
        sentEl.textContent = "已撤回语音插入，原文本与光标选区已精确恢复。";
      },
      onStateChange(snap) {
        const active = snap.phase === "listening" || snap.phase === "paused" || snap.phase === "transcribing";
        composerMicBtn.setAttribute("aria-pressed", String(active && snap.target === "composer"));
        if (ctx && typeof ctx.emitState === "function") {
          ctx.emitState(`context · ${snap.phase} · target=${snap.target}`);
        }
      }
    });

    promptInput.addEventListener("input", syncSendDisabled);

    composerMicBtn.addEventListener("click", () => {
      const snap = vdb.getState();
      if ((snap.phase === "listening" || snap.phase === "paused") && snap.target === "composer") {
        vdb.stop();
        return;
      }
      vdb.start({
        target: "composer",
        targetEl: promptInput,
        targetLabel: "当前输入框",
        triggerEl: composerMicBtn
      });
    });

    docMicBtn.addEventListener("click", () => {
      vdb.start({
        target: "editor",
        targetEl: docEditor,
        targetLabel: "文档光标处",
        triggerEl: docMicBtn
      });
    });

    sendBtn.addEventListener("click", () => {
      const text = promptInput.value.trim();
      if (!text) return;
      promptInput.value = "";
      syncSendDisabled();
      vdb.clearInserted();
      sentEl.textContent = `已提交指令：「${text.length > 42 ? `${text.slice(0, 42)}…` : text}」（已自动清空语音插入反馈条）。`;
    });

    syncSendDisabled();
    if (ctx && typeof ctx.emitState === "function") {
      ctx.emitState("context · idle · 0px dock");
    }

    return {
      getStateSummary() {
        const s = vdb.getState();
        return `context · ${s.phase} · target=${s.target}`;
      },
      setParam(key, val) {
        if (key === "supportsPause") {
          supportsPause = val !== "off";
          simAdapter.setSupportsPause(supportsPause);
          vdb.setOptions({});
        } else if (key === "simulateFault") {
          simulateFault = String(val || "none");
          simAdapter.setSimulateError(simulateFault === "none" ? null : simulateFault);
        } else if (key === "morphDuration") {
          morphDurationMs = clamp(numOr(val, 260), 160, 420);
          vdb.setOptions({ morphDurationMs });
        } else if (key === "theme") {
          theme = val === "light" || val === "dark" ? val : "auto";
          if (theme === "auto") shell.removeAttribute("data-ml-theme");
          else shell.setAttribute("data-ml-theme", theme);
          vdb.setOptions({ theme });
        }
      },
      reset() {
        supportsPause = true;
        simulateFault = "none";
        morphDurationMs = 260;
        theme = "auto";
        shell.removeAttribute("data-ml-theme");
        simAdapter.setSupportsPause(true);
        simAdapter.setSimulateError(null);
        vdb.cancel();
        vdb.setOptions({ theme: "auto", morphDurationMs: 260 });
        docEditor.value = DOC_INITIAL;
        promptInput.value = "";
        syncSendDisabled();
        sentEl.textContent = "待机状态下听写条占位 0px；点击输入框麦克风自动锁定「当前输入框」，点击右上角按钮锁定「文档光标处」。";
      },
      destroy() {
        vdb.destroy();
        simAdapter.destroy();
      }
    };
  }

  reg.register({
    id: "voice-dictation-bar",
    title: "Voice Dictation Bar",
    category: "AI Interface",
    version: "2.5.0",
    sourceFile: "assets/js/components/voice-dictation-bar.js",
    tagline:
      "Continuous 7-state spatial-morphing voice dictation controller with replaceable ASR adapter contract, 12-bar asymmetric VAD micro-envelope, capability-gated pause, high-risk overwrite guard, and exact single-step undo.",
    triggers:
      "Mic Trigger -> Obsidian VAD Capsule -> Capability-Gated Pause -> Neutral Transcribing Pill -> Single-Surface Editable Review -> Overwrite Guard -> Single-Step Undo -> Esc Cancel",
    tokens:
      "--ml-font-sans; --ml-font-mono; --ml-color-stage-bg; --ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-color-accent-soft; --ml-color-success; --ml-color-warning; --ml-color-warning-soft; --ml-color-error; --ml-color-error-soft; --ml-color-focus; --ml-r-8; --ml-r-12; --ml-r-16; --ml-r-full; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "supportsPause",
        label: "Pause Capability",
        type: "select",
        value: "on",
        options: [
          { value: "on", label: "Supported (显示暂停/继续)" },
          { value: "off", label: "Unsupported (隐藏暂停入口)" }
        ]
      },
      {
        key: "simulateFault",
        label: "Fault Simulation",
        type: "select",
        value: "none",
        options: [
          { value: "none", label: "正常转写" },
          { value: "timeout", label: "转写超时" },
          { value: "empty-audio", label: "空音频" },
          { value: "permission-denied", label: "权限被拒" }
        ]
      },
      {
        key: "initialPhase",
        label: "Stage Phase",
        type: "select",
        value: "idle",
        options: [
          { value: "idle", label: "01 待机 (Idle)" },
          { value: "listening", label: "02 听写中 (Listening)" },
          { value: "paused", label: "03 已暂停 (Paused)" },
          { value: "transcribing", label: "04 转写中 (Transcribing)" },
          { value: "review", label: "05 审阅确认 (Review)" },
          { value: "inserted", label: "06 已插入撤回 (Inserted)" },
          { value: "error", label: "07 异常恢复 (Error)" }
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
        value: 260
      },
      {
        key: "theme",
        label: "Surface Theme",
        type: "select",
        value: "auto",
        options: [
          { value: "auto", label: "Auto" },
          { value: "light", label: "Light Host" },
          { value: "dark", label: "Dark Host" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Single continuous DOM vessel (.ml-vdb-vessel) interpolating width / height / border-radius / luminance across all 7 states via off-screen clone measurement (.ml-vdb-measurer)",
        "12-bar asymmetric VAD micro-envelope driven strictly by adapter onLevel(0..1) with 35ms attack / 180ms release and silence noise gate",
        "Single-surface review confirmation sheet with transparent auto-growing textarea and 1px hairline footer (zero nested box-in-box)",
        "Inline high-risk overwrite protection bar preventing silent replacement of non-empty selections or replace-mode fields"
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
        "--ml-color-warning",
        "--ml-color-warning-soft",
        "--ml-color-error",
        "--ml-color-error-soft",
        "--ml-color-focus",
        "--ml-elevation-sm",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-quick",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Continuous phase surface tokens: --vdb-idle-bg / --vdb-dark-bg (#14161a light / #1d222b dark) / --vdb-trans-bg (#f4f5f7 light / #222630 dark) / --vdb-review-bg / --vdb-inserted-bg",
        "VAD bar & morph timing tokens: --vdb-vad-bar / --vdb-vad-bar-paused / --vdb-morph-dur / --vdb-morph-ease / --vdb-review-max-w"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + SVG icons + CSS transitions; pluggable external Web Speech / Whisper / custom ASR adapter)"
      ]
    },
    designNotes: {
      problem:
        "Voice dictation in AI workspaces often breaks user trust through decorative looping waveforms, fabricated transcribing percentages, repeated target-selection prompts, silent selection overwrites, or lingering banners after submission.",
      states: [
        "01 Idle — 38px circular mic trigger with zero glow/ripple in standalone mode, or strict 0px vertical retraction in composer-dock mode.",
        "02 Listening — Smoothly morphs into a matte obsidian capsule (#14161a light / #1d222b + 1px border dark) showing 12 asymmetric VAD bars (35ms attack / 180ms release), tabular-nums elapsed timer, honest simulated badge when applicable, capability-gated Pause, Cancel, and high-contrast circular Stop.",
        "03 Paused — Preserves obsidian capsule continuity with flattened VAD bars and elapsed duration; rendered and enabled strictly when adapter.supportsPause === true.",
        "04 Transcribing — Morphs into a soft neutral-gray capsule (#f4f5f7 light / #222630 dark) with restrained spinner and honest processing label without fabricated percentage.",
        "05 Review — Expands into a clean single-surface editable confirmation card with 1px hairline footer, filler-word cleanup toggle, automatically locked insertion destination, and inline high-risk overwrite guard whenever replacing non-empty text.",
        "06 Inserted — Collapses into a compact single-line confirmation pill with one-click exact-snapshot Undo restoring prior text and selection range; clears automatically on host submission or new dictation.",
        "07 Error / Cancelled — Restrained inline failure recovery keeping host draft and selection intact with Retry Transcribe, Re-dictate, and Close; Esc cancels safely and restores focus to trigger."
      ],
      motionPrinciple:
        "260ms cubic-bezier(0.22, 1, 0.36, 1) continuous single-vessel geometry and luminance morphing (circle -> obsidian pill -> neutral gray pill -> white review card -> compact inserted pill) with live mid-flight getBoundingClientRect interruption and prefers-reduced-motion instant settling.",
      useWhen: [
        "AI prompt composers, document editors, comment inputs, and multi-target drafting workspaces where voice dictation should accelerate entry without occluding primary content or risking accidental overwrites."
      ],
      avoidWhen: [
        "Always-on live conversational voice calls, audio track editing timelines, or ambient music equalizers."
      ],
      decisions: [
        "Decoupled speech capture behind a minimal replaceable adapter contract so hosts can swap between the honest zero-dependency simulated adapter and real browser Web Speech / MediaRecorder + Whisper backends without changing UI code.",
        "Locked insertion destination automatically at start() time from the triggering surface so users confirm and insert in one step instead of re-picking targets on every utterance.",
        "Gated pause UI strictly by adapter.supportsPause so non-pausable streaming ASR adapters never expose broken pause buttons.",
        "Protected existing user text with an inline overwrite guard (Confirm Replace / Switch to Append / Cancel) plus exact single-step Undo snapshot restoration."
      ],
      accessibility: [
        "Esc safely cancels listening / transcribing / review / error states (or dismisses an open overwrite prompt first) and restores focus to the trigger control; Cmd/Ctrl + Enter confirms insertion in review; polite live region announces phase milestones without per-second timer spam."
      ]
    },
    integrationGuide: {
      summary:
        "Mount Voice Dictation Bar via window.MotionLabVoiceDictationBar.create(container, config), bind either a real DOM textarea/input or onInsert / onUndo host callbacks, and inject any real ASR backend via config.adapter or setAdapter(adapter).",
      configSchema: [
        "variant ('standalone' | 'composer-dock'; default 'standalone')",
        "adapter (replaceable object implementing start / stop / cancel plus optional pause / resume / retry / destroy / supportsPause / isSimulated)",
        "target (string destination key) / targetEl (optional textarea or input element) / targetLabel (destination display label) / insertMode ('insert' | 'replace' | 'append')",
        "morphDurationMs (number; default 260) / reviewMaxWidth (number; default 560) / cleanFillers (boolean; default true) / theme ('auto' | 'light' | 'dark')"
      ],
      events: [
        "onInsert(payload) — receives text / target / targetLabel / mode ('insert' | 'replace' | 'append') / selectionText; may return an undo function or an object carrying undoToken",
        "onUndo(undoToken) — invoked when the user clicks Undo in the inserted confirmation bar",
        "onStateChange(snapshot) — fires on phase and configuration updates",
        "onError(err) — fires on timeout / empty-audio / permission-denied or adapter errors"
      ],
      lifecycle: [
        "Instance methods: start(opts) / toggle(opts) / pause() / resume() / stop() / cancel() / retry() / confirmInsert(mode) / undo() / clearInserted() / setAdapter(adapter) / setOptions(patch) / getState() / destroy()",
        "destroy() clears all timers and requestAnimationFrame loops, removes window listeners, cancels the active adapter, and removes root / live-region / off-screen measurer nodes."
      ],
      hostSnippet:
        "const adapter = window.MotionLabVoiceDictationBar.createSimulatedAdapter();\nconst cfg = {};\ncfg.variant = 'composer-dock';\ncfg.adapter = adapter;\ncfg.targetEl = document.querySelector('#prompt-input');\ncfg.targetLabel = '当前输入框';\ncfg.onInsert = (res) => console.log('inserted', res.mode, res.text);\nconst dictation = window.MotionLabVoiceDictationBar.create(document.querySelector('#vdb-slot'), cfg);\ndocument.querySelector('#mic-btn').addEventListener('click', (e) => {\n  const opts = {};\n  opts.target = 'composer';\n  opts.targetEl = document.querySelector('#prompt-input');\n  opts.targetLabel = '当前输入框';\n  opts.triggerEl = e.currentTarget;\n  dictation.toggle(opts);\n});"
    },
    getExportCode(p) {
      const dur = clamp(numOr(p && p.morphDuration, 260), 160, 420);
      const pauseSupported = !(p && p.supportsPause === "off");
      const faultMode = (p && p.simulateFault) || "none";
      const initPhase = (p && p.initialPhase) || "idle";
      const themeMode = p && (p.theme === "light" || p.theme === "dark") ? p.theme : "auto";
      const darkTheme = themeMode === "dark";
      const autoDarkCss =
        themeMode === "auto"
          ? `\n@media (prefers-color-scheme: dark) {\n  .vdb-chip { border-color: rgba(255,255,255,.16); background: #1d222b; color: #d1d5db; }\n  .vdb-chip.is-active { background: #f3f4f6; color: #0e1014; border-color: transparent; }\n  .vdb-vessel { border-color: rgba(255,255,255,.16); background: #1d222b; color: #f3f4f6; }\n  .vdb-vessel[data-phase="listening"], .vdb-vessel[data-phase="paused"] { background: #1d222b; border-color: rgba(255,255,255,.16); color: #f5f6f8; }\n  .vdb-vessel[data-phase="transcribing"] { background: #222630; border-color: rgba(255,255,255,.14); color: #f3f4f6; }\n  .vdb-vessel[data-phase="review"] { background: #161920; border-color: rgba(255,255,255,.16); color: #f3f4f6; }\n  .vdb-vessel[data-phase="inserted"] { background: #1d222b; }\n  .vdb-vessel[data-phase="error"] { background: #27171a; color: #fca5a5; }\n  .vdb-review-foot { border-top-color: rgba(255,255,255,.1); }\n  .vdb-guard { background: #271f13; color: #fcd38d; }\n  .vdb-lbtn { border-color: rgba(255,255,255,.16); }\n  .vdb-lbtn.is-primary { background: #f3f4f6; color: #0e1014; border-color: transparent; }\n  .vdb-target-card { border-color: rgba(255,255,255,.14); background: #161920; color: #f3f4f6; }\n  .vdb-target-head { border-bottom-color: rgba(255,255,255,.08); }\n}`
          : "";

      const html = `<div class="vdb-demo" data-theme="${themeMode}">
  <div class="vdb-jump-bar" role="group" aria-label="7 态演示">
    <button type="button" class="vdb-chip" data-jump="idle">01 待机</button>
    <button type="button" class="vdb-chip" data-jump="listening">02 听写</button>
    <button type="button" class="vdb-chip" data-jump="paused">03 暂停</button>
    <button type="button" class="vdb-chip" data-jump="transcribing">04 转写</button>
    <button type="button" class="vdb-chip" data-jump="review">05 审阅</button>
    <button type="button" class="vdb-chip" data-jump="inserted">06 已插入</button>
    <button type="button" class="vdb-chip" data-jump="error">07 异常</button>
  </div>

  <div class="vdb-stage">
    <section class="vdb-vessel" id="vdbVessel" data-phase="idle" aria-label="语音听写输入条">
      <div class="vdb-content" id="vdbContent"></div>
    </section>
    <div class="vdb-disclosure" id="vdbDisclosure" hidden>模拟语音识别 · 未调用真实麦克风或外部 ASR</div>
  </div>

  <div class="vdb-target-card">
    <div class="vdb-target-head">
      <span>目标输入框（支持光标插入、选区覆盖保护与单步撤回）</span>
      <button type="button" class="vdb-chip" id="vdbSelectDemo">选中正文测覆盖保护</button>
    </div>
    <textarea class="vdb-target-input" id="vdbTarget" rows="3">当前文档约束：组件待机不占多余纵向空间，瞬态条保持单一平面层级。</textarea>
  </div>
</div>
<div class="vdb-measurer" id="vdbMeasurer" aria-hidden="true"></div>`;

      const css = `.vdb-demo { width: min(560px, 100%); display: flex; flex-direction: column; gap: 16px; }
.vdb-jump-bar { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.vdb-chip { height: 26px; padding: 0 10px; border-radius: 999px; border: 1px solid ${darkTheme ? "rgba(255,255,255,.16)" : "rgba(20,22,26,.15)"}; background: ${darkTheme ? "#1d222b" : "#fff"}; color: ${darkTheme ? "#d1d5db" : "#4b505b"}; font: inherit; font-size: 12px; cursor: pointer; }
.vdb-chip.is-active { background: ${darkTheme ? "#f3f4f6" : "#14161a"}; color: ${darkTheme ? "#0e1014" : "#fff"}; border-color: transparent; }
.vdb-stage { min-height: 92px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; }
.vdb-vessel { max-width: 100%; overflow: hidden; border-radius: 999px; border: 1px solid ${darkTheme ? "rgba(255,255,255,.16)" : "rgba(20,22,26,.16)"}; background: ${darkTheme ? "#1d222b" : "#fff"}; color: ${darkTheme ? "#f3f4f6" : "#14161a"}; transition: width ${dur}ms cubic-bezier(.22,1,.36,1), height ${dur}ms cubic-bezier(.22,1,.36,1), border-radius ${dur}ms cubic-bezier(.22,1,.36,1), background-color ${dur}ms cubic-bezier(.22,1,.36,1), border-color ${dur}ms cubic-bezier(.22,1,.36,1); }
.vdb-vessel[data-phase="listening"], .vdb-vessel[data-phase="paused"] { background: ${darkTheme ? "#1d222b" : "#14161a"}; border-color: ${darkTheme ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.09)"}; color: #f5f6f8; }
.vdb-vessel[data-phase="transcribing"] { background: ${darkTheme ? "#222630" : "#f4f5f7"}; border-color: ${darkTheme ? "rgba(255,255,255,.14)" : "rgba(20,22,26,.1)"}; color: ${darkTheme ? "#f3f4f6" : "#14161a"}; }
.vdb-vessel[data-phase="review"] { background: ${darkTheme ? "#161920" : "#fff"}; border-color: ${darkTheme ? "rgba(255,255,255,.16)" : "rgba(20,22,26,.16)"}; color: ${darkTheme ? "#f3f4f6" : "#14161a"}; box-shadow: 0 14px 34px -14px rgba(20,22,26,.18); }
.vdb-vessel[data-phase="inserted"] { background: ${darkTheme ? "#1d222b" : "#f4f5f7"}; }
.vdb-vessel[data-phase="error"] { background: ${darkTheme ? "#27171a" : "#fdf2f2"}; border-color: rgba(200,30,30,.28); color: ${darkTheme ? "#fca5a5" : "#b91c1c"}; }
.vdb-mic-btn { width: 36px; height: 36px; border: 0; border-radius: 999px; background: transparent; color: inherit; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.vdb-row { min-height: 44px; padding: 6px 8px 6px 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.vdb-left { display: inline-flex; align-items: center; gap: 9px; min-width: 0; }
.vdb-acts { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
.vdb-vad { display: inline-flex; align-items: center; gap: 2.5px; height: 20px; }
.vdb-bar { width: 2.2px; height: 18px; border-radius: 999px; background: #f5f6f8; transform: scaleY(.16); }
.vdb-vad.is-paused .vdb-bar { background: rgba(245,246,248,.38); transform: scaleY(.16) !important; }
.vdb-time { font-family: ui-monospace, SFMono-Regular, monospace; font-size: 12.5px; font-variant-numeric: tabular-nums; }
.vdb-sim { font-size: 10.5px; padding: 1px 6px; border-radius: 999px; background: rgba(255,255,255,.1); color: rgba(245,246,248,.68); }
.vdb-ibtn { width: 30px; height: 30px; border: 0; border-radius: 999px; background: rgba(255,255,255,.1); color: #f5f6f8; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.vdb-ibtn.is-ghost { background: transparent; color: rgba(245,246,248,.68); }
.vdb-stop { width: 30px; height: 30px; border: 0; border-radius: 999px; background: #fff; color: #14161a; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; }
.vdb-pbtn { height: 28px; padding: 0 11px; border-radius: 999px; border: 1px solid rgba(255,255,255,.15); background: rgba(255,255,255,.1); color: #f5f6f8; font: inherit; font-size: 12px; cursor: pointer; }
.vdb-pbtn.is-hi { background: #fff; color: #14161a; border-color: transparent; font-weight: 600; }
.vdb-spin { width: 15px; height: 15px; border-radius: 999px; border: 2px solid rgba(128,136,152,.28); border-top-color: currentColor; animation: vdbSpin .9s linear infinite; }
@keyframes vdbSpin { to { transform: rotate(360deg); } }
.vdb-review-ta { width: 100%; min-height: 54px; padding: 13px 16px 10px; border: 0; outline: none; resize: none; background: transparent; color: inherit; font: inherit; font-size: 14.5px; line-height: 1.56; }
.vdb-review-foot { padding: 9px 12px 9px 16px; border-top: 1px solid ${darkTheme ? "rgba(255,255,255,.1)" : "rgba(20,22,26,.09)"}; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; }
.vdb-guard { padding: 9px 12px 10px 16px; border-top: 1px solid rgba(161,83,7,.26); background: ${darkTheme ? "#271f13" : "#fef7ed"}; color: ${darkTheme ? "#fcd38d" : "#92400e"}; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-size: 12px; }
.vdb-lbtn { height: 28px; padding: 0 12px; border-radius: 999px; border: 1px solid ${darkTheme ? "rgba(255,255,255,.16)" : "rgba(20,22,26,.16)"}; background: transparent; color: inherit; font: inherit; font-size: 12px; cursor: pointer; }
.vdb-lbtn.is-primary { background: ${darkTheme ? "#f3f4f6" : "#14161a"}; color: ${darkTheme ? "#0e1014" : "#fff"}; border-color: transparent; font-weight: 600; }
.vdb-disclosure { font-size: 11px; color: #7b818e; }
.vdb-target-card { border-radius: 12px; border: 1px solid ${darkTheme ? "rgba(255,255,255,.14)" : "rgba(20,22,26,.12)"}; background: ${darkTheme ? "#161920" : "#fff"}; overflow: hidden; }
.vdb-target-head { padding: 8px 12px; border-bottom: 1px solid ${darkTheme ? "rgba(255,255,255,.08)" : "rgba(20,22,26,.08)"}; display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #7b818e; }
.vdb-target-input { width: 100%; padding: 10px 12px; border: 0; outline: none; background: transparent; color: inherit; font: inherit; font-size: 13.5px; line-height: 1.55; }
.vdb-measurer { position: fixed; left: -9999px; top: -9999px; visibility: hidden; pointer-events: none; }
@media (prefers-reduced-motion: reduce) { .vdb-vessel, .vdb-spin { transition-duration: .01ms !important; animation: none !important; } }${autoDarkCss}`;

      const js = `const vessel = document.getElementById("vdbVessel");
const content = document.getElementById("vdbContent");
const disclosure = document.getElementById("vdbDisclosure");
const targetEl = document.getElementById("vdbTarget");
const measurer = document.getElementById("vdbMeasurer");

const SUPPORTS_PAUSE = ${pauseSupported ? "true" : "false"};
const FAULT_MODE = "${faultMode}";
const WEIGHTS = [0.36, 0.56, 0.78, 0.68, 0.98, 0.84, 1.0, 0.74, 0.9, 0.64, 0.48, 0.34];
const RAW_TEXT = "嗯，请按最新设计规范，那个，把顶部工具栏收拢成单行，就是保留键盘快捷键提示。";

let phase = "idle", elapsed = 0, cleanFillers = true, editedText = "";
let selStart = 0, selEnd = 0, replaceRisk = false, overwriteOpen = false, undoSnap = null;
let clockId = null, transId = null, rafId = null, vadT = 0, lastTs = 0;
const levels = WEIGHTS.map(() => 0.16);

function cleanText(s) {
  return s.replace(/(^|[，。；：:,\s])(嗯+|呃+|那个|就是|然后)[，,\s]*/g, "$1").replace(/[，,]{2,}/g, "，").replace(/^[，,\s]+/, "").trim();
}
function fmt(sec) { return String(Math.floor(sec / 60)).padStart(2, "0") + ":" + String(sec % 60).padStart(2, "0"); }
function stopLoops() { clearInterval(clockId); clearTimeout(transId); cancelAnimationFrame(rafId); clockId = transId = rafId = null; }

function runVad(ts) {
  if (phase !== "listening") return;
  const dt = lastTs ? Math.min(60, ts - lastTs) : 16;
  lastTs = ts; vadT += dt / 1000;
  const silent = (vadT % 3.1) > 2.28;
  const energy = silent ? 0.02 : 0.32 + 0.58 * Math.abs(Math.sin(vadT * 5.6));
  const bars = content.querySelectorAll("[data-bar]");
  for (let i = 0; i < levels.length; i++) {
    const tgt = energy < 0.06 ? 0.16 : Math.min(1, 0.16 + energy * WEIGHTS[i] * (0.82 + 0.18 * Math.sin(vadT * 8 + i)));
    const tau = tgt > levels[i] ? 35 : 180;
    levels[i] += (tgt - levels[i]) * (1 - Math.exp(-dt / tau));
    if (bars[i]) bars[i].style.transform = "scaleY(" + levels[i].toFixed(3) + ")";
  }
  rafId = requestAnimationFrame(runVad);
}

function render(nextPhase, instant) {
  phase = nextPhase;
  vessel.setAttribute("data-phase", phase);
  disclosure.hidden = phase === "idle";
  document.querySelectorAll("[data-jump]").forEach((b) => b.classList.toggle("is-active", b.dataset.jump === phase));

  let html = "";
  if (phase === "idle") {
    html = '<button type="button" class="vdb-mic-btn" data-act="start" aria-label="开始语音听写"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><rect x="5.6" y="2.1" width="4.8" height="7.4" rx="2.4"/><path d="M3.4 7.7a4.6 4.6 0 0 0 9.2 0M8 12.3v2"/></svg></button>';
  } else if (phase === "listening") {
    const bars = WEIGHTS.map(() => '<span class="vdb-bar" data-bar></span>').join("");
    const pBtn = SUPPORTS_PAUSE ? '<button type="button" class="vdb-ibtn" data-act="pause" aria-label="暂停">⏸</button>' : "";
    html = '<div class="vdb-row"><div class="vdb-left"><div class="vdb-vad">' + bars + '</div><span class="vdb-time" data-time>' + fmt(elapsed) + '</span><span class="vdb-sim">模拟</span></div><div class="vdb-acts">' + pBtn + '<button type="button" class="vdb-ibtn is-ghost" data-act="cancel" aria-label="取消">×</button><button type="button" class="vdb-stop" data-act="stop" aria-label="停止">⏹</button></div></div>';
  } else if (phase === "paused") {
    const bars = WEIGHTS.map(() => '<span class="vdb-bar"></span>').join("");
    html = '<div class="vdb-row"><div class="vdb-left"><div class="vdb-vad is-paused">' + bars + '</div><span class="vdb-time">已暂停 · ' + fmt(elapsed) + '</span><span class="vdb-sim">模拟</span></div><div class="vdb-acts"><button type="button" class="vdb-pbtn" data-act="resume">继续</button><button type="button" class="vdb-pbtn is-hi" data-act="stop">完成转写</button><button type="button" class="vdb-ibtn is-ghost" data-act="cancel">×</button></div></div>';
  } else if (phase === "transcribing") {
    html = '<div class="vdb-row"><div class="vdb-left"><span class="vdb-spin"></span><span>正在转写语音…</span></div><button type="button" class="vdb-lbtn" data-act="cancel">取消</button></div>';
  } else if (phase === "review") {
    const guard = overwriteOpen ? '<div class="vdb-guard"><span>将替换当前选中内容（' + (selEnd - selStart) + ' 字）</span><div class="vdb-acts"><button type="button" class="vdb-lbtn is-primary" data-act="replace">确认替换</button><button type="button" class="vdb-lbtn" data-act="append">改为追加</button><button type="button" class="vdb-lbtn" data-act="close-guard">取消</button></div></div>' : "";
    html = '<textarea class="vdb-review-ta" id="vdbReviewTa">' + editedText + '</textarea><div class="vdb-review-foot"><span>可直接编辑 · <button type="button" class="vdb-lbtn" data-act="clean">' + (cleanFillers ? "去口语词: 开" : "去口语词: 关") + '</button> · 将插入当前输入框</span><div class="vdb-acts"><button type="button" class="vdb-lbtn" data-act="cancel">取消</button><button type="button" class="vdb-lbtn is-primary" data-act="insert">插入文本</button></div></div>' + guard;
  } else if (phase === "inserted") {
    html = '<div class="vdb-row"><div class="vdb-left"><span>✓ 已插入当前输入框</span></div><div class="vdb-acts"><button type="button" class="vdb-lbtn" data-act="undo">撤回</button><button type="button" class="vdb-lbtn" data-act="cancel">×</button></div></div>';
  } else {
    html = '<div class="vdb-row"><div class="vdb-left"><span>转写超时，原草稿与选区未改动</span></div><div class="vdb-acts"><button type="button" class="vdb-lbtn" data-act="retry">重试转写</button><button type="button" class="vdb-lbtn" data-act="start">重新口述</button><button type="button" class="vdb-lbtn" data-act="cancel">关闭</button></div></div>';
  }

  const live = vessel.getBoundingClientRect();
  const isCard = phase === "review" || phase === "error";
  measurer.innerHTML = '<div style="display:' + (isCard ? "block;width:min(540px,calc(100vw - 40px))" : "inline-block") + '">' + html + '</div>';
  const targetR = measurer.firstChild.getBoundingClientRect();
  measurer.innerHTML = "";
  const tw = phase === "idle" ? 38 : Math.ceil(targetR.width) + 2;
  const th = phase === "idle" ? 38 : Math.max(44, Math.ceil(targetR.height) + 2);
  const tr = phase === "review" ? "16px" : phase === "error" ? "14px" : "999px";

  content.innerHTML = html;
  if (instant || !live.width) {
    vessel.style.transition = "none";
    vessel.style.width = tw + "px"; vessel.style.height = isCard ? "auto" : th + "px"; vessel.style.borderRadius = tr;
    void vessel.offsetWidth; vessel.style.transition = "";
  } else {
    vessel.style.transition = "none";
    vessel.style.width = live.width + "px"; vessel.style.height = live.height + "px";
    void vessel.offsetWidth; vessel.style.transition = "";
    vessel.style.width = tw + "px"; vessel.style.height = th + "px"; vessel.style.borderRadius = tr;
    if (isCard) setTimeout(() => { if (phase === nextPhase) vessel.style.height = "auto"; }, ${dur + 20});
  }
  if (phase === "listening") { lastTs = 0; rafId = requestAnimationFrame(runVad); }
}

function startSession() {
  stopLoops();
  selStart = targetEl.selectionStart || 0; selEnd = targetEl.selectionEnd || selStart;
  replaceRisk = selEnd > selStart; overwriteOpen = false; elapsed = 0;
  render("listening");
  clockId = setInterval(() => { elapsed++; const el = content.querySelector("[data-time]"); if (el) el.textContent = fmt(elapsed); }, 1000);
}

function stopAndTranscribe(isRetry) {
  stopLoops(); render("transcribing");
  transId = setTimeout(() => {
    if (!isRetry && FAULT_MODE !== "none") { render("error"); return; }
    editedText = cleanFillers ? cleanText(RAW_TEXT) : RAW_TEXT;
    render("review");
  }, 600);
}

function doInsert(mode) {
  const ta = document.getElementById("vdbReviewTa");
  const txt = (ta ? ta.value : editedText).trim();
  if (!txt) return;
  if (!mode && replaceRisk && !overwriteOpen) { overwriteOpen = true; render("review"); return; }
  undoSnap = { value: targetEl.value, start: selStart, end: selEnd };
  const val = targetEl.value;
  if (mode === "append") {
    targetEl.value = val.slice(0, selEnd) + txt + val.slice(selEnd);
    targetEl.setSelectionRange(selEnd + txt.length, selEnd + txt.length);
  } else {
    targetEl.value = val.slice(0, selStart) + txt + val.slice(selEnd);
    targetEl.setSelectionRange(selStart + txt.length, selStart + txt.length);
  }
  overwriteOpen = false;
  render("inserted");
}

content.addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act;
  if (act === "start") startSession();
  else if (act === "pause" && SUPPORTS_PAUSE) { stopLoops(); render("paused"); }
  else if (act === "resume" && SUPPORTS_PAUSE) { render("listening"); clockId = setInterval(() => { elapsed++; const el = content.querySelector("[data-time]"); if (el) el.textContent = fmt(elapsed); }, 1000); }
  else if (act === "stop") stopAndTranscribe(false);
  else if (act === "retry") stopAndTranscribe(true);
  else if (act === "clean") { cleanFillers = !cleanFillers; editedText = cleanFillers ? cleanText(RAW_TEXT) : RAW_TEXT; render("review", true); }
  else if (act === "insert") doInsert();
  else if (act === "replace") doInsert("replace");
  else if (act === "append") doInsert("append");
  else if (act === "close-guard") { overwriteOpen = false; render("review"); }
  else if (act === "undo" && undoSnap) { targetEl.value = undoSnap.value; targetEl.focus(); targetEl.setSelectionRange(undoSnap.start, undoSnap.end); undoSnap = null; render("idle"); }
  else if (act === "cancel") { stopLoops(); overwriteOpen = false; render("idle"); }
});

document.getElementById("vdbSelectDemo").addEventListener("click", () => {
  targetEl.focus(); targetEl.setSelectionRange(7, 24);
  selStart = 7; selEnd = 24; replaceRisk = true; overwriteOpen = false;
  editedText = cleanFillers ? cleanText(RAW_TEXT) : RAW_TEXT;
  render("review");
});
document.querySelectorAll("[data-jump]").forEach((b) => b.addEventListener("click", () => {
  const j = b.dataset.jump; stopLoops(); overwriteOpen = false;
  if (j === "listening") startSession();
  else if (j === "review") { editedText = cleanFillers ? cleanText(RAW_TEXT) : RAW_TEXT; render("review"); }
  else if (j === "paused" && !SUPPORTS_PAUSE) startSession();
  else render(j);
}));
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && phase !== "idle") { stopLoops(); overwriteOpen = false; render("idle"); }
  if (phase === "review" && (e.metaKey || e.ctrlKey) && e.key === "Enter" && !overwriteOpen) doInsert();
});

editedText = cleanText(RAW_TEXT);
render("${initPhase === "paused" && !pauseSupported ? "listening" : initPhase}", true);
if ("${initPhase}" === "listening") startSession();`;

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
