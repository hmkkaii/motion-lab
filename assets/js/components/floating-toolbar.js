/* Motion Lab Component — Floating Toolbar (Production V3 · Component 16 of 16)
 * Contextual AI text editing toolbar with host-configurable action hierarchy,
 * dual preview presentation (Compact Anchored Morph + In-Flow Inline Expansion
 * with scroll-anchor preservation and zero prose occlusion), real TreeWalker
 * selection capture across substrings and paragraphs, 3-variant rewrite cycling,
 * built-in + external editor Undo history, stale-async guard, error recovery,
 * and clean multi-instance lifecycle (window.MotionLabFloatingToolbar.create).
 */
(function () {
  "use strict";

  let instanceSeq = 0;

  /* ==========================================================================
   * 1. CRISP INLINE SVG ICONS (14px / 13px / 12px · Zero External Assets)
   * ========================================================================== */
  const ICONS = {
    sparkle:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l1.45 4.05L13.5 7l-4.05 1.45L8 12.5 6.55 8.45 2.5 7l4.05-1.45L8 1.5z"/><path d="M12.6 10.6l.65 1.75 1.75.65-1.75.65-.65 1.75-.65-1.75-1.75-.65 1.75-.65.65-1.75z" opacity="0.82"/></svg>',
    chevronDown:
      '<svg class="ft-chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 6.2L8 10l3.8-3.8"/></svg>',
    link:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.7 9.3l2.6-2.6"/><path d="M5.4 7.3L4.1 8.6a2.5 2.5 0 0 0 3.5 3.5l1.3-1.3"/><path d="M10.6 8.7l1.3-1.3a2.5 2.5 0 0 0-3.5-3.5L7.1 5.2"/></svg>',
    more:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.2" cy="8" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="12.8" cy="8" r="1.25"/></svg>',
    refresh:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.2 8a5.2 5.2 0 1 1-1.35-3.5"/><path d="M13.2 2.8v2.7h-2.7"/></svg>',
    back:
      '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.8 3.8L5.6 8l4.2 4.2"/></svg>',
    check:
      '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>'
  };

  /* ==========================================================================
   * 2. CONFIGURABLE DEFAULT TOOLBAR HIERARCHY & OPTIONAL CONTEXT PRESETS
   * ========================================================================== */
  const DEFAULT_PRIMARY_MENU_ACTIONS = [
    { id: "rewrite", label: "改写表达", sub: "重述" },
    {
      id: "tone_group",
      kind: "tone-group",
      label: "调整语气",
      items: [
        { id: "tone_natural", label: "更自然" },
        { id: "tone_formal", label: "更正式" },
        { id: "tone_direct", label: "更直接" }
      ]
    },
    { id: "sep_primary", kind: "separator" },
    { id: "expand", label: "扩写细节", sub: "补充" },
    { id: "translate", label: "翻译为英文", sub: "EN" }
  ];

  const DEFAULT_QUICK_ACTIONS = [{ id: "shorten", label: "精简" }];

  const DEFAULT_FORMAT_ACTIONS = [
    { id: "bold", label: "B", ariaLabel: "加粗", kind: "format" },
    { id: "link", ariaLabel: "添加链接", kind: "link" }
  ];

  const DEFAULT_MORE_ACTIONS = [
    { id: "italic", label: "斜体", sub: "I" },
    { id: "code", label: "行内代码", sub: "</>" },
    { id: "clear", label: "清除格式", sub: "Tx" }
  ];

  /* Optional external host presets (never mixed into the default AI text editing scene) */
  const CONTEXT_PRESETS = {
    text: {
      primaryMenuLabel: "AI 编辑",
      primaryMenuActions: DEFAULT_PRIMARY_MENU_ACTIONS,
      quickActions: DEFAULT_QUICK_ACTIONS,
      formatActions: DEFAULT_FORMAT_ACTIONS,
      moreActions: DEFAULT_MORE_ACTIONS
    },
    shape: {
      primaryMenuLabel: "AI 样式",
      primaryMenuActions: [
        { id: "rewrite", label: "匹配配色方案", sub: "Style" },
        { id: "expand", label: "生成标注说明", sub: "Note" }
      ],
      quickActions: [{ id: "shorten", label: "对齐" }],
      formatActions: [],
      moreActions: [{ id: "clear", label: "重置样式", sub: "Reset" }]
    },
    image: {
      primaryMenuLabel: "AI 图像",
      primaryMenuActions: [
        { id: "rewrite", label: "生成替代文本", sub: "Alt" },
        { id: "expand", label: "提取画面摘要", sub: "Caption" }
      ],
      quickActions: [{ id: "shorten", label: "裁剪" }],
      formatActions: [],
      moreActions: [{ id: "clear", label: "还原原图", sub: "Reset" }]
    }
  };

  const ACTION_META = {
    shorten: { label: "精简建议", generating: "正在精简表达…" },
    rewrite: { label: "改写建议", generating: "正在改写表达…" },
    tone_natural: { label: "更自然语气", generating: "正在调整为更自然语气…" },
    tone_formal: { label: "更正式语气", generating: "正在调整为更正式语气…" },
    tone_direct: { label: "更直接表达", generating: "正在调整为更直接表达…" },
    expand: { label: "扩写建议", generating: "正在扩写细节…" },
    translate: { label: "英文翻译", generating: "正在翻译为英文…" }
  };

  /* 3 distinct simulated variants per action (honestly labeled as simulated output) */
  const LONG_REWRITE_PRESETS = {
    shorten: [
      "新版本重构了同步引擎，减少了多端协作中的数据冲突，并提升了高并发编辑的流畅度。",
      "v2.4 重构底层同步引擎，降低多端协作冲突并提升高并发编辑体验。",
      "此次升级重写了同步架构，多端协同更稳定，高并发编辑响应也更快。"
    ],
    rewrite: [
      "此次更新彻底升级了同步引擎，多端同时编辑更稳定，高并发场景下的响应速度也明显提升。",
      "我们重写了底层同步架构，让多人协同编辑更少发生冲突，长文档并发输入更顺畅。",
      "新架构重构了实时同步链路，在多人并发编辑时能更可靠地合并改动并保持流畅体验。"
    ],
    tone_natural: [
      "这次把同步引擎重新做了一遍，多人一起改文档不容易撞车，高并发编辑也顺手多了。",
      "新版重写了同步引擎，多端一起写文档很少再撞冲突，操作手感明显更顺滑。",
      "我们重新打磨了同步底层，以后团队同时编辑同一篇稿子会稳很多，基本不卡顿。"
    ],
    tone_formal: [
      "本次发布的版本对底层同步引擎进行了系统性重构，显著降低了多端协同中的数据冲突率，并全面提升了高并发编辑性能。",
      "v2.4 版本完成了同步引擎架构升级，有效保障多端协作场景下的数据一致性与高并发处理能力。",
      "该更新全面优化了实时同步内核，进一步降低并发编辑冲突风险并提升团队协同稳定性。"
    ],
    tone_direct: [
      "同步引擎已重构：更少冲突，更高并发性能。",
      "同步底层已升级，直接降低冲突并提速编辑。",
      "重构同步引擎后，冲突更少、多人编辑更快。"
    ],
    expand: [
      "本次 v2.4 版本对底层同步引擎进行了全面重构，在多端实时协作中引入了更精细的增量合并策略，显著降低了数据冲突的概率，同时针对高并发编辑与大文档渲染做了系统性能优化。",
      "在 v2.4 中，我们从底层重建了同步引擎，不仅缩短了跨设备状态广播延迟、大幅减少并发冲突，还针对高频输入与多人同时编辑优化了内存调度与响应速度。",
      "新版同步架构采用更稳健的变更对齐机制，既能在弱网或多端切换时降低冲突概率，又能在高并发协同编辑下维持稳定的帧率与即时反馈。"
    ],
    translate: [
      "This release rebuilds the sync engine to reduce multi-device edit conflicts and improve responsiveness under concurrent editing.",
      "Version 2.4 overhauls the underlying sync architecture, lowering merge conflicts across devices while accelerating high-concurrency editing.",
      "We rewrote the core sync engine to minimize multi-device conflicts and deliver smoother performance during concurrent team editing."
    ]
  };

  const SHORT_PHRASE_PRESETS = {
    "状态延迟问题": {
      shorten: ["同步延迟", "状态不同步", "跨端延迟"],
      rewrite: ["多端同步延迟", "实时状态滞后", "协作状态延迟"],
      tone_natural: ["同步慢半拍的问题", "状态更新不及时的问题", "多端不同步的小毛病"],
      tone_formal: ["多端状态同步延迟问题", "跨端协作状态滞后现象", "实时协同延迟缺陷"],
      tone_direct: ["同步延迟", "多端卡顿", "状态滞后"],
      expand: [
        "跨设备协同编辑过程中反复出现的状态同步延迟与内容滞后问题",
        "多端在线协作时因增量广播滞后引发的文档状态不同步问题",
        "多人并发修改同一段落时的实时状态同步延迟问题"
      ],
      translate: ["sync latency issues", "multi-device state lag", "real-time sync delays"]
    },
    "自动合并": {
      shorten: ["自动合入", "无感合并", "自动对齐"],
      rewrite: ["自动完成合并", "无缝增量合并", "智能合并保存"],
      tone_natural: ["自动帮你合到一起", "连上网自动合进去", "顺手自动合并好"],
      tone_formal: ["系统自动执行增量合并", "自动完成变更归并", "系统自动对齐并合并"],
      tone_direct: ["自动合并", "即时合入", "无缝归并"],
      expand: [
        "在重新建立连接后自动校验版本并完成增量合并，无需手动处理冲突",
        "恢复网络后按时间线自动对齐离线修改并安全合并至最新文档",
        "自动比对本地缓存与云端修订记录并无缝合并，完整保留改动"
      ],
      translate: ["merge automatically", "auto-merge seamlessly", "reconcile changes automatically"]
    }
  };

  const VARIANT_TOTAL = 3;

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function simulateRewriteText(action, original, variantIndex) {
    const idx = ((variantIndex % VARIANT_TOTAL) + VARIANT_TOTAL) % VARIANT_TOTAL;
    const clean = String(original || "").trim();

    /* Exact short phrase match */
    if (SHORT_PHRASE_PRESETS[clean]) {
      const group = SHORT_PHRASE_PRESETS[clean][action] || SHORT_PHRASE_PRESETS[clean].shorten;
      return group[idx % group.length];
    }

    /* Main long release-note sentence match */
    if (clean.indexOf("重构了底层的同步引擎") !== -1 || clean.indexOf("同步引擎架构") !== -1) {
      const pool = LONG_REWRITE_PRESETS[action] || LONG_REWRITE_PRESETS.shorten;
      return pool[idx % pool.length];
    }

    /* Generic short phrase fallback (stays concise <= 26 chars for compact actions) */
    const noEndPunc = clean.replace(/[。！？.!?]+$/, "");
    const endPunc = /[。！？.!?]$/.test(clean) ? clean.slice(-1) : "";
    if (clean.length <= 24) {
      if (action === "shorten") {
        const trimmed = noEndPunc.replace(/不仅|从而|全方位|显著|逐步|进行|同时|全面/g, "");
        const variants = [
          trimmed.slice(0, Math.max(4, Math.ceil(trimmed.length * 0.72))) + endPunc,
          trimmed.slice(0, Math.max(4, Math.ceil(trimmed.length * 0.62))) + endPunc,
          (trimmed.length > 10 ? trimmed.slice(0, 10) : trimmed) + endPunc
        ];
        return variants[idx];
      }
      if (action === "tone_direct") {
        const variants = [
          `${noEndPunc.replace(/我们|可以|能够/g, "")}${endPunc}`,
          `直接处理：${noEndPunc.slice(0, 14)}${endPunc}`,
          `${noEndPunc.slice(0, 16)}（直述）`
        ];
        return variants[idx];
      }
      if (action === "tone_natural") {
        const variants = [
          `${noEndPunc}（更口语自然）`,
          `关于${noEndPunc}的顺畅表述`,
          `${noEndPunc}，表达更轻松`
        ];
        return variants[idx];
      }
      if (action === "tone_formal") {
        const variants = [
          `关于“${noEndPunc}”的规范表述`,
          `${noEndPunc}（正式公告版）`,
          `针对${noEndPunc}的正式说明`
        ];
        return variants[idx];
      }
      if (action === "expand") {
        const variants = [
          `围绕“${noEndPunc}”，我们在本次版本中补充了完整的状态校验与边缘容错策略，确保团队协作过程清晰可追踪。`,
          `针对${noEndPunc}场景，系统新增了细粒度变更记录与低延迟同步机制，进一步提升多人协同时的稳定性。`,
          `在${noEndPunc}环节中，新版提供了更直观的实时反馈与可回退保护，减少团队日常协作中的理解成本。`
        ];
        return variants[idx];
      }
      if (action === "translate") {
        const variants = [
          "Concise English rewrite",
          "Updated draft phrase",
          "Refined English wording"
        ];
        return variants[idx];
      }
      const rewriteVars = [
        `${noEndPunc}（精炼表述）`,
        `${noEndPunc}（清晰版本）`,
        `${noEndPunc}（优化表达）`
      ];
      return rewriteVars[idx];
    }

    /* Generic longer sentence fallback */
    if (action === "shorten") {
      const compact = noEndPunc.replace(/不仅|从而|全方位|显著|逐步|进行|同时|全面|重点/g, "");
      const variants = [
        `${compact.slice(0, Math.max(18, Math.round(compact.length * 0.72)))}。`,
        `${compact.slice(0, Math.max(16, Math.round(compact.length * 0.62)))}。`,
        `精简版：${compact.slice(0, Math.max(14, Math.round(compact.length * 0.56)))}。`
      ];
      return variants[idx];
    }
    if (action === "tone_direct") {
      const head = noEndPunc.split(/[，,；;]/)[0] || noEndPunc.slice(0, 18);
      const variants = [
        `${head.slice(0, 22)}。`,
        `核心结论：${head.slice(0, 17)}。`,
        `直接说明：${head.slice(0, 17)}。`
      ];
      return variants[idx];
    }
    if (action === "tone_natural") {
      const variants = [
        `${noEndPunc}，整体体验会更顺手一些。`,
        `简单来说，${noEndPunc.replace(/^我们/, "")}。`,
        `${noEndPunc}，日常协作时能直接感受到变化。`
      ];
      return variants[idx];
    }
    if (action === "tone_formal") {
      const variants = [
        `本次更新围绕“${noEndPunc.slice(0, 24)}”完成了系统性优化与稳定性保障。`,
        `特此说明：${noEndPunc}，以确保各工作区平稳运行。`,
        `该版本已正式落地相关能力：${noEndPunc}。`
      ];
      return variants[idx];
    }
    if (action === "expand") {
      const variants = [
        `${noEndPunc}。在此基础上，我们补充了跨设备一致性校验与静默合并机制，让团队在高频协作与弱网切换时都能保持稳定流畅的编辑体验。`,
        `${noEndPunc}。团队成员无需调整既有工作流，即可直接获得更低延迟的实时同步反馈与完整的历史版本可回溯保障。`,
        `${noEndPunc}。同时，本次升级对长文档渲染与并发输入队列进行了专项调优，进一步减少等待感并降低冲突率。`
      ];
      return variants[idx];
    }
    if (action === "translate") {
      const variants = [
        "This update streamlines multi-device collaboration, improves editing responsiveness, and keeps existing team workflows uninterrupted.",
        "The release upgrades real-time synchronization to reduce edit conflicts and deliver a steadier collaborative writing experience.",
        "We refined the underlying sync workflow so teams can edit concurrently with fewer conflicts and automatic offline recovery."
      ];
      return variants[idx];
    }

    const genericRewrites = [
      `${noEndPunc}，兼顾清晰表达与阅读节奏。`,
      `优化后的表述：${noEndPunc}。`,
      `${noEndPunc}，重点更突出且易于团队快速扫读。`
    ];
    return genericRewrites[idx];
  }

  /* ==========================================================================
   * 3. DOM TREEWALKER SELECTION & SCROLL-ANCHOR UTILITIES
   * ========================================================================== */
  function createEditorTextWalker(editorEl) {
    return document.createTreeWalker(editorEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (parent && parent.closest("[data-ft-inline-slot]")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
  }

  function getCharOffsetInEditor(editorEl, targetNode, targetOffset) {
    if (!editorEl || !targetNode) return 0;
    const endRange = document.createRange();
    try {
      endRange.setStart(targetNode, targetOffset);
      endRange.collapse(true);
    } catch (_) {
      return 0;
    }
    const walker = createEditorTextWalker(editorEl);
    let total = 0;
    let n = walker.nextNode();
    while (n) {
      if (n === targetNode) {
        total += Math.min(targetOffset, n.nodeValue.length);
        break;
      }
      const nodeRange = document.createRange();
      nodeRange.selectNodeContents(n);
      if (nodeRange.compareBoundaryPoints(Range.START_TO_START, endRange) >= 0) {
        break;
      }
      if (nodeRange.compareBoundaryPoints(Range.END_TO_START, endRange) <= 0) {
        total += n.nodeValue.length;
      } else {
        break;
      }
      n = walker.nextNode();
    }
    return total;
  }

  function unwrapNode(el) {
    if (!el || !el.parentNode) return;
    const parent = el.parentNode;
    while (el.firstChild) {
      parent.insertBefore(el.firstChild, el);
    }
    parent.removeChild(el);
    parent.normalize();
  }

  function findScrollContainer(el) {
    let cur = el ? el.parentElement : null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const style = window.getComputedStyle(cur);
      const oy = style.overflowY;
      if ((oy === "auto" || oy === "scroll") && cur.scrollHeight > cur.clientHeight + 2) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }

  function sanitizeUrl(raw) {
    const val = String(raw || "").trim();
    if (!val) return "";
    if (/^(https?:\/\/|mailto:|\/|#)/i.test(val)) return val;
    if (/^javascript:/i.test(val)) return "";
    return `https://${val}`;
  }

  /* ==========================================================================
   * 4. CORE REUSABLE FLOATING TOOLBAR ENGINE (Multi-Instance, Host-Agnostic)
   * ========================================================================== */
  function createFloatingToolbar(rawOptions) {
    const opts = rawOptions || {};
    const canvasEl = opts.canvasEl;
    const editorEl = opts.editorEl;
    if (!canvasEl || !editorEl) {
      throw new Error("MotionLabFloatingToolbar.create requires { canvasEl, editorEl }");
    }

    const uid = `ml-ft-${++instanceSeq}`;
    const preset = CONTEXT_PRESETS[opts.context] || CONTEXT_PRESETS.text;

    const config = {
      context: opts.context || "text",
      primaryMenuLabel: opts.primaryMenuLabel || preset.primaryMenuLabel,
      primaryMenuActions: Array.isArray(opts.primaryMenuActions) ? opts.primaryMenuActions : preset.primaryMenuActions,
      quickActions: Array.isArray(opts.quickActions) ? opts.quickActions : preset.quickActions,
      formatActions: Array.isArray(opts.formatActions) ? opts.formatActions : preset.formatActions,
      moreActions: Array.isArray(opts.moreActions) ? opts.moreActions : preset.moreActions,
      previewMode: opts.previewMode || "auto", /* "auto" | "inline" | "anchored" */
      compactThresholdChars: clamp(numOr(opts.compactThresholdChars, 28), 10, 80),
      morphDuration: clamp(numOr(opts.morphDuration, 200), 120, 320),
      asyncDelay: clamp(numOr(opts.asyncDelay, 440), 120, 1400),
      easing: String(opts.easing || "cubic-bezier(0.22, 1, 0.36, 1)"),
      theme: opts.theme || "auto",
      dismissOnOutsideClick: opts.dismissOnOutsideClick !== false,
      resultSourceLabel: opts.resultSourceLabel || "",
      onRewrite: typeof opts.onRewrite === "function" ? opts.onRewrite : null,
      onFormat: typeof opts.onFormat === "function" ? opts.onFormat : null,
      onApply: typeof opts.onApply === "function" ? opts.onApply : null,
      onUndo: typeof opts.onUndo === "function" ? opts.onUndo : null,
      onCancel: typeof opts.onCancel === "function" ? opts.onCancel : null,
      onStateChange: typeof opts.onStateChange === "function" ? opts.onStateChange : null,
      history: opts.history && typeof opts.history === "object" ? opts.history : null,
      simulateError: Boolean(opts.simulateError),
      isReducedMotion: typeof opts.isReducedMotion === "function" ? opts.isReducedMotion : null
    };

    canvasEl.classList.add("ft-host");
    if (window.getComputedStyle(canvasEl).position === "static") {
      canvasEl.style.position = "relative";
    }

    /* Create Floating Popover Shell */
    const popEl = document.createElement("div");
    popEl.className = "ft-popover";
    popEl.id = `${uid}-popover`;
    popEl.dataset.placement = "top";
    popEl.dataset.phase = "closed";
    popEl.setAttribute("role", "dialog");
    popEl.setAttribute("aria-label", "AI 上下文编辑工具栏");
    popEl.innerHTML = `<div class="ft-popover-content" data-ft-content></div><span class="ft-caret" data-ft-caret aria-hidden="true"></span>`;
    canvasEl.appendChild(popEl);

    const contentEl = popEl.querySelector("[data-ft-content]");
    const caretEl = popEl.querySelector("[data-ft-caret]");

    let destroyed = false;
    let phase = "closed"; /* closed | toolbar | link | generating | preview | error | stale | undo */
    let activeSpans = [];
    let savedOriginalText = "";
    let activeAction = "shorten";
    let variantIndex = 0;
    let previewText = "";
    let activePresentation = "inline"; /* "inline" | "anchored" */
    let openMenu = null; /* null | "ai" | "more" */
    let docVersion = 0;
    let reqToken = 0;
    let activeController = null;
    let pendingTimer = null;
    let staleSimTimer = null;
    let inlineRemoveTimer = null;
    let inlineSlotEl = null;
    let lastReplacedEl = null;
    let undoStack = [];
    let lastErrorMessage = "";
    let forcedPresentation = null;

    function isReduced() {
      if (config.isReducedMotion && config.isReducedMotion()) return true;
      if (canvasEl.closest(".ml-reduced-motion")) return true;
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function syncVisualTokens() {
      canvasEl.style.setProperty("--ft-morph-dur", `${config.morphDuration}ms`);
      canvasEl.style.setProperty("--ft-ease", config.easing);
      if (config.theme === "dark" || config.theme === "light") {
        canvasEl.setAttribute("data-ft-theme", config.theme);
      } else {
        canvasEl.removeAttribute("data-ft-theme");
      }
    }
    syncVisualTokens();

    function getStateSnapshot() {
      return {
        phase,
        activeAction,
        variantIndex,
        variantTotal: VARIANT_TOTAL,
        previewMode: config.previewMode,
        activePresentation,
        undoCount: undoStack.length,
        docVersion,
        selectedLength: savedOriginalText.length,
        isSimulated: !config.onRewrite
      };
    }

    function notifyState() {
      if (config.onStateChange && !destroyed) {
        config.onStateChange(getStateSnapshot());
      }
    }

    function cancelInFlight() {
      reqToken += 1;
      if (pendingTimer) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (staleSimTimer) {
        window.clearTimeout(staleSimTimer);
        staleSimTimer = null;
      }
      if (activeController) {
        try {
          activeController.abort();
        } catch (_) {}
        activeController = null;
      }
    }

    function hasConnectedActiveSpans() {
      return activeSpans.length > 0 && activeSpans.every((sp) => sp && sp.isConnected && editorEl.contains(sp));
    }

    function getActiveText() {
      if (!hasConnectedActiveSpans()) return savedOriginalText;
      let out = "";
      let prevBlock = null;
      activeSpans.forEach((sp) => {
        const blk = getContainingBlock(sp);
        if (prevBlock && blk && prevBlock !== blk) {
          out += "\n";
        }
        out += sp.textContent || "";
        prevBlock = blk;
      });
      return out;
    }

    function getContainingBlock(node) {
      let cur = node && node.nodeType === 3 ? node.parentElement : node;
      while (cur && cur.parentElement && cur.parentElement !== editorEl) {
        cur = cur.parentElement;
      }
      return cur && cur.parentElement === editorEl ? cur : null;
    }

    function getAnchorBlock() {
      if (!hasConnectedActiveSpans()) return null;
      return getContainingBlock(activeSpans[activeSpans.length - 1]);
    }

    function getAnchorRect() {
      if (hasConnectedActiveSpans()) {
        const firstRect = activeSpans[0].getBoundingClientRect();
        if (activeSpans.length === 1) return firstRect;
        let left = firstRect.left;
        let top = firstRect.top;
        let right = firstRect.right;
        let bottom = firstRect.bottom;
        for (let i = 1; i < activeSpans.length; i++) {
          const r = activeSpans[i].getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          left = Math.min(left, r.left);
          top = Math.min(top, r.top);
          right = Math.max(right, r.right);
          bottom = Math.max(bottom, r.bottom);
        }
        return {
          left,
          top,
          right,
          bottom,
          width: Math.max(0, right - left),
          height: Math.max(0, bottom - top)
        };
      }
      if (lastReplacedEl && lastReplacedEl.isConnected) {
        return lastReplacedEl.getBoundingClientRect();
      }
      const sel = window.getSelection();
      if (sel && sel.rangeCount && !sel.isCollapsed) {
        return sel.getRangeAt(0).getBoundingClientRect();
      }
      return null;
    }

    function withScrollAnchor(anchorEl, mutateFn) {
      const target = anchorEl && anchorEl.isConnected ? anchorEl : null;
      if (!target) {
        mutateFn();
        return;
      }
      const scrollParent = findScrollContainer(canvasEl);
      const beforeTop = target.getBoundingClientRect().top;
      mutateFn();
      const afterTop = target.getBoundingClientRect().top;
      const delta = Math.round(afterTop - beforeTop);
      if (Math.abs(delta) >= 1) {
        if (scrollParent) {
          scrollParent.scrollTop += delta;
        } else if (document.documentElement.scrollHeight > window.innerHeight) {
          window.scrollBy(0, delta);
        }
      }
    }

    function removeInlineSlot(immediate) {
      if (inlineRemoveTimer) {
        window.clearTimeout(inlineRemoveTimer);
        inlineRemoveTimer = null;
      }
      if (!inlineSlotEl) return;
      const slot = inlineSlotEl;
      inlineSlotEl = null;
      const anchor = activeSpans[0] || lastReplacedEl;

      if (immediate || isReduced() || !slot.isConnected) {
        withScrollAnchor(anchor, () => {
          if (slot.parentNode) slot.parentNode.removeChild(slot);
        });
        return;
      }

      slot.classList.remove("is-open");
      inlineRemoveTimer = window.setTimeout(() => {
        inlineRemoveTimer = null;
        withScrollAnchor(anchor, () => {
          if (slot.parentNode) slot.parentNode.removeChild(slot);
        });
      }, config.morphDuration + 25);
    }

    function unwrapActiveSpans() {
      const parents = new Set();
      activeSpans.forEach((sp) => {
        if (sp && sp.parentNode) {
          parents.add(sp.parentNode);
          unwrapNode(sp);
        }
      });
      parents.forEach((p) => {
        if (p && p.isConnected) p.normalize();
      });
      activeSpans = [];
    }

    function getCleanEditorHTML() {
      const clone = editorEl.cloneNode(true);
      clone.querySelectorAll("[data-ft-inline-slot]").forEach((el) => el.remove());
      clone.querySelectorAll(".ft-active-span").forEach((sp) => unwrapNode(sp));
      clone.querySelectorAll(".ft-replaced-span").forEach((sp) => unwrapNode(sp));
      return clone.innerHTML;
    }

    function wrapCharRange(startChar, endChar) {
      if (endChar <= startChar) return false;
      removeInlineSlot(true);
      unwrapActiveSpans();

      const walker = createEditorTextWalker(editorEl);
      const slices = [];
      let acc = 0;
      let node = walker.nextNode();
      while (node) {
        const len = node.nodeValue.length;
        const nodeStart = acc;
        const nodeEnd = acc + len;
        if (nodeEnd > startChar && nodeStart < endChar) {
          slices.push({
            node,
            localStart: Math.max(0, startChar - nodeStart),
            localEnd: Math.min(len, endChar - nodeStart)
          });
        }
        acc = nodeEnd;
        if (acc >= endChar) break;
        node = walker.nextNode();
      }
      if (!slices.length) return false;

      const created = [];
      for (let i = 0; i < slices.length; i++) {
        const item = slices[i];
        let targetText = item.node;
        if (item.localEnd < targetText.nodeValue.length) {
          targetText.splitText(item.localEnd);
        }
        if (item.localStart > 0) {
          targetText = targetText.splitText(item.localStart);
        }
        if (!targetText.nodeValue) continue;
        const span = document.createElement("span");
        span.className = "ft-active-span";
        targetText.parentNode.insertBefore(span, targetText);
        span.appendChild(targetText);
        created.push(span);
      }

      if (!created.length) return false;
      activeSpans = created;
      savedOriginalText = getActiveText();
      return Boolean(savedOriginalText.trim());
    }

    function captureCurrentSelection() {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
      const range = sel.getRangeAt(0);
      if (!editorEl.contains(range.commonAncestorContainer)) return false;
      const startEl = range.startContainer.nodeType === 3 ? range.startContainer.parentElement : range.startContainer;
      if (startEl && startEl.closest("[data-ft-inline-slot]")) return false;
      const rawText = sel.toString();
      if (!rawText.trim()) return false;

      /* Compute absolute char offsets BEFORE unwrapping any previous active spans */
      const startChar = getCharOffsetInEditor(editorEl, range.startContainer, range.startOffset);
      const endChar = getCharOffsetInEditor(editorEl, range.endContainer, range.endOffset);
      if (endChar <= startChar) return false;

      const ok = wrapCharRange(startChar, endChar);
      if (ok) {
        try {
          sel.removeAllRanges();
        } catch (_) {}
      }
      return ok;
    }

    function selectElement(el, selectOpts) {
      const sOpts = selectOpts || {};
      if (!el || !editorEl.contains(el)) return false;
      const startChar = getCharOffsetInEditor(editorEl, el, 0);
      const endChar = getCharOffsetInEditor(editorEl, el, el.childNodes.length);
      if (endChar <= startChar) return false;
      cancelInFlight();
      forcedPresentation = null;
      if (!wrapCharRange(startChar, endChar)) return false;
      openMenu = null;
      phase = "toolbar";
      renderPopover();
      openPopover("top", Boolean(sOpts.instant));
      notifyState();
      return true;
    }

    function resolvePreviewPresentation(text) {
      if (forcedPresentation === "inline" || forcedPresentation === "anchored") {
        return forcedPresentation;
      }
      if (config.previewMode === "inline") return "inline";
      if (config.previewMode === "anchored") return "anchored";

      const trimmed = String(text || "").trim();
      if (trimmed.length > config.compactThresholdChars) {
        return "inline";
      }
      const anchor = getAnchorRect();
      if (!anchor) return "inline";
      const hostRect = canvasEl.getBoundingClientRect();
      const relTop = anchor.top - hostRect.top;
      const relBottom = anchor.bottom - hostRect.top;
      const estCompactH = 140;
      const needed = estCompactH + 22;
      const anchorBlock = getAnchorBlock();
      const nextSib = anchorBlock ? anchorBlock.nextElementSibling : null;
      const hasProseBelow = Boolean(nextSib && !nextSib.matches("[data-ft-inline-slot]"));

      if (relTop >= needed) return "anchored";
      if (!hasProseBelow && hostRect.height - relBottom >= needed) return "anchored";
      return "inline";
    }

    function positionPopover(preferredPlacement, instant) {
      const anchor = getAnchorRect();
      if (!anchor || (anchor.width === 0 && anchor.height === 0)) return;
      const hostRect = canvasEl.getBoundingClientRect();
      if (hostRect.width <= 0) return;

      const pad = 10;
      const offset = 10;
      const popW = popEl.offsetWidth || 264;
      const popH = popEl.offsetHeight || 42;

      const relLeft = anchor.left - hostRect.left;
      const relTop = anchor.top - hostRect.top;
      const relBottom = anchor.bottom - hostRect.top;
      const anchorMidX = relLeft + anchor.width / 2;

      let placement = preferredPlacement || "top";
      const topRoom = relTop - offset - pad;
      const bottomRoom = hostRect.height - relBottom - offset - pad;

      if (placement === "top" && topRoom < popH && bottomRoom >= topRoom) {
        placement = "bottom";
      } else if (placement === "bottom" && bottomRoom < popH && topRoom >= bottomRoom) {
        placement = "top";
      }

      const maxLeft = Math.max(pad, hostRect.width - popW - pad);
      const left = clamp(anchorMidX - popW / 2, pad, maxLeft);
      const rawTop = placement === "top" ? relTop - popH - offset : relBottom + offset;
      const top = Math.max(pad, rawTop);
      const caretX = clamp(anchorMidX - left - 4.5, 16, Math.max(16, popW - 25));

      if (instant) {
        popEl.classList.add("is-instant");
      }
      popEl.dataset.placement = placement;
      popEl.dataset.phase = phase;
      popEl.style.left = `${Math.round(left)}px`;
      popEl.style.top = `${Math.round(top)}px`;
      caretEl.style.left = `${Math.round(caretX)}px`;

      if (instant) {
        void popEl.offsetWidth;
        popEl.classList.remove("is-instant");
      }

      /* Edge-check open dropdown vertical flip so menu never clips inside tight gallery stages */
      const openDd = contentEl.querySelector(".ft-dropdown.is-open");
      if (openDd) {
        openDd.classList.remove("is-drop-up");
        const ddRect = openDd.getBoundingClientRect();
        const clipHost = canvasEl.closest(".ml-comp-stage, .ml-detail-stage") || canvasEl;
        const clipRect = clipHost.getBoundingClientRect();
        if (ddRect.bottom > clipRect.bottom - 8 && ddRect.height < relTop + top) {
          openDd.classList.add("is-drop-up");
        }
      }
    }

    function openPopover(preferredPlacement, instant) {
      popEl.dataset.phase = phase;
      positionPopover(preferredPlacement, instant);
      popEl.classList.add("is-open");
    }

    function hidePopover() {
      popEl.classList.remove("is-open");
      popEl.dataset.phase = "closed";
    }

    function close(keepUndo) {
      cancelInFlight();
      openMenu = null;
      forcedPresentation = null;
      if (!keepUndo) {
        removeInlineSlot(false);
        unwrapActiveSpans();
        phase = "closed";
        hidePopover();
        notifyState();
      }
    }

    function getActionLabel(actionId) {
      return (ACTION_META[actionId] && ACTION_META[actionId].label) || "改写建议";
    }

    function getGeneratingLabel(actionId) {
      return (ACTION_META[actionId] && ACTION_META[actionId].generating) || "正在生成改写建议…";
    }

    function getVersionMetaText() {
      const ver = `版本 ${variantIndex + 1}/${VARIANT_TOTAL}`;
      if (config.resultSourceLabel) {
        return `${ver} · ${config.resultSourceLabel}`;
      }
      return config.onRewrite ? ver : `${ver} · 模拟结果`;
    }

    /* Render preview card HTML shared cleanly by Inline Expansion & Compact Anchored */
    function buildPreviewCardHtml(isAnchored) {
      return `
        <div class="ft-preview-card ${isAnchored ? "is-anchored" : ""}">
          <div class="ft-preview-top">
            <span class="ft-preview-title">${ICONS.sparkle}<span>${escapeHtml(getActionLabel(activeAction))}</span></span>
            <span class="ft-preview-meta">${escapeHtml(getVersionMetaText())}</span>
          </div>
          <div class="ft-preview-body" data-ft-preview-body>${escapeHtml(previewText)}</div>
          <div class="ft-preview-foot">
            <button type="button" class="ft-cta is-quiet" data-ft-act="retry-variant">${ICONS.refresh}<span>换一版</span></button>
            <div class="ft-preview-foot-right">
              <button type="button" class="ft-cta is-quiet" data-ft-act="cancel-preview">取消</button>
              <button type="button" class="ft-cta is-primary" data-ft-act="apply-preview">替换原文</button>
            </div>
          </div>
        </div>
      `;
    }

    function buildErrorCardHtml(isAnchored) {
      return `
        <div class="ft-preview-card ${isAnchored ? "is-anchored" : ""}">
          <div class="ft-preview-top">
            <span class="ft-preview-title">${ICONS.sparkle}<span>改写未完成</span></span>
            <span class="ft-preview-meta">原文未修改</span>
          </div>
          <div class="ft-preview-notice is-error" role="alert">${escapeHtml(lastErrorMessage || "改写请求暂时失败，选中的原文已原样保留。")}</div>
          <div class="ft-preview-foot">
            <button type="button" class="ft-cta is-quiet" data-ft-act="cancel-preview">取消</button>
            <div class="ft-preview-foot-right">
              <button type="button" class="ft-cta is-primary" data-ft-act="retry-same">重试</button>
            </div>
          </div>
        </div>
      `;
    }

    function buildStaleCardHtml(isAnchored) {
      return `
        <div class="ft-preview-card ${isAnchored ? "is-anchored" : ""}">
          <div class="ft-preview-top">
            <span class="ft-preview-title">${ICONS.sparkle}<span>已跳过过期改写结果</span></span>
            <span class="ft-preview-meta">保护已编辑文本</span>
          </div>
          <div class="ft-preview-notice is-stale" role="status">生成期间检测到原文已发生变化，已安全放弃过期结果以避免误覆盖。</div>
          <div class="ft-preview-foot">
            <span></span>
            <div class="ft-preview-foot-right">
              <button type="button" class="ft-cta is-primary" data-ft-act="cancel-preview">知道了</button>
            </div>
          </div>
        </div>
      `;
    }

    function bindSurfaceActions(rootNode) {
      rootNode.querySelectorAll("[data-ft-menu]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const m = btn.getAttribute("data-ft-menu");
          openMenu = openMenu === m ? null : m;
          renderPopover();
          positionPopover(popEl.dataset.placement || "top", true);
          if (openMenu) {
            const firstItem = contentEl.querySelector(`.ft-dropdown.is-open [role="menuitem"]`);
            if (firstItem) firstItem.focus();
          }
        });
      });

      rootNode.querySelectorAll("[data-ft-act]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const act = btn.getAttribute("data-ft-act");
          if (act === "open-link") {
            openMenu = null;
            phase = "link";
            renderPopover();
            openPopover("top", false);
            const inp = contentEl.querySelector("[data-ft-link-input]");
            if (inp) {
              inp.focus();
              inp.select();
            }
            notifyState();
          } else if (act === "back-toolbar") {
            phase = "toolbar";
            openMenu = null;
            renderPopover();
            openPopover("top", false);
            notifyState();
          } else if (act === "apply-link") {
            const inp = contentEl.querySelector("[data-ft-link-input]");
            applyFormat("link", inp ? inp.value.trim() : "");
          } else if (act === "apply-preview") {
            applyPreview();
          } else if (act === "retry-variant") {
            forcedPresentation = null;
            triggerRewrite(activeAction, (variantIndex + 1) % VARIANT_TOTAL);
          } else if (act === "retry-same") {
            triggerRewrite(activeAction, variantIndex);
          } else if (act === "cancel-preview") {
            const prevPhase = phase;
            close(false);
            if (config.onCancel) config.onCancel({ reason: "user-cancel", phase: prevPhase });
          } else if (act === "undo") {
            performUndo();
          } else {
            forcedPresentation = null;
            triggerRewrite(act, 0);
          }
        });
      });

      rootNode.querySelectorAll("[data-ft-fmt]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          applyFormat(btn.getAttribute("data-ft-fmt"));
        });
      });

      const linkInput = rootNode.querySelector("[data-ft-link-input]");
      if (linkInput) {
        linkInput.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            applyFormat("link", linkInput.value.trim());
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            phase = "toolbar";
            renderPopover();
            openPopover("top", false);
            notifyState();
          }
        });
      }

      /* Keyboard navigation inside open dropdown menus */
      rootNode.querySelectorAll(".ft-dropdown.is-open").forEach((menuEl) => {
        menuEl.addEventListener("keydown", (e) => {
          const items = Array.from(menuEl.querySelectorAll('[role="menuitem"]'));
          if (!items.length) return;
          const curIdx = items.indexOf(document.activeElement);
          if (e.key === "ArrowDown") {
            e.preventDefault();
            items[(curIdx + 1) % items.length].focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            items[(curIdx - 1 + items.length) % items.length].focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            items[0].focus();
          } else if (e.key === "End") {
            e.preventDefault();
            items[items.length - 1].focus();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            const closedName = openMenu;
            openMenu = null;
            renderPopover();
            const trigger = contentEl.querySelector(`[data-ft-menu="${closedName}"]`);
            if (trigger) trigger.focus();
          }
        });
      });
    }

    function renderPrimaryDropdownItems() {
      return config.primaryMenuActions
        .map((item) => {
          if (item.kind === "separator") {
            return '<div class="ft-dd-sep" role="separator"></div>';
          }
          if (item.kind === "tone-group") {
            const toneBtns = (item.items || [])
              .map(
                (t) =>
                  `<button type="button" class="ft-dd-tone-btn" role="menuitem" data-ft-act="${escapeHtml(t.id)}">${escapeHtml(t.label)}</button>`
              )
              .join("");
            return `<div class="ft-dd-label">${escapeHtml(item.label)}</div><div class="ft-dd-tone-row">${toneBtns}</div>`;
          }
          return `
            <button type="button" class="ft-dd-item" role="menuitem" data-ft-act="${escapeHtml(item.id)}">
              <span>${escapeHtml(item.label)}</span>
              ${item.sub ? `<span class="ft-dd-sub">${escapeHtml(item.sub)}</span>` : ""}
            </button>
          `;
        })
        .join("");
    }

    function renderPopover() {
      if (phase === "toolbar") {
        const isBold = hasConnectedActiveSpans() && activeSpans.every((sp) => Boolean(sp.querySelector("strong") || sp.closest("strong")));
        const quickHtml = config.quickActions
          .map(
            (q) =>
              `<button type="button" class="ft-btn ft-btn-quick" data-ft-act="${escapeHtml(q.id)}">${escapeHtml(q.label)}</button>`
          )
          .join("");
        const formatHtml = config.formatActions
          .map((f) => {
            if (f.kind === "link") {
              return `<button type="button" class="ft-btn is-icon" data-ft-act="open-link" aria-label="${escapeHtml(f.ariaLabel || "添加链接")}">${ICONS.link}</button>`;
            }
            if (f.id === "bold") {
              return `<button type="button" class="ft-btn is-icon ${isBold ? "is-active" : ""}" data-ft-fmt="bold" aria-label="${escapeHtml(f.ariaLabel || "加粗")}" aria-pressed="${String(isBold)}"><strong>${escapeHtml(f.label || "B")}</strong></button>`;
            }
            return `<button type="button" class="ft-btn is-icon" data-ft-fmt="${escapeHtml(f.id)}" aria-label="${escapeHtml(f.ariaLabel || f.label || f.id)}">${escapeHtml(f.label || f.id)}</button>`;
          })
          .join("");
        const moreItemsHtml = config.moreActions
          .map(
            (m) => `
              <button type="button" class="ft-dd-item" role="menuitem" data-ft-fmt="${escapeHtml(m.id)}">
                <span>${escapeHtml(m.label)}</span>
                ${m.sub ? `<span class="ft-dd-sub">${escapeHtml(m.sub)}</span>` : ""}
              </button>
            `
          )
          .join("");
        const hasFormatGroup = Boolean(formatHtml || moreItemsHtml);

        contentEl.innerHTML = `
          <div class="ft-action-row" role="toolbar" aria-label="AI 文本编辑工具栏">
            <div class="ft-menu-wrap">
              <button type="button" class="ft-btn ft-btn-hero" data-ft-menu="ai" aria-haspopup="menu" aria-expanded="${String(openMenu === "ai")}">
                ${ICONS.sparkle}
                <span>${escapeHtml(config.primaryMenuLabel)}</span>
                ${ICONS.chevronDown}
              </button>
              <div class="ft-dropdown ${openMenu === "ai" ? "is-open" : ""}" role="menu" aria-label="${escapeHtml(config.primaryMenuLabel)}菜单">
                ${renderPrimaryDropdownItems()}
              </div>
            </div>
            ${quickHtml}
            ${hasFormatGroup ? '<span class="ft-sep" aria-hidden="true"></span>' : ""}
            ${formatHtml}
            ${
              moreItemsHtml
                ? `
              <div class="ft-menu-wrap">
                <button type="button" class="ft-btn is-icon ${openMenu === "more" ? "is-active" : ""}" data-ft-menu="more" aria-label="更多格式" aria-haspopup="menu" aria-expanded="${String(openMenu === "more")}">
                  ${ICONS.more}
                </button>
                <div class="ft-dropdown is-right ${openMenu === "more" ? "is-open" : ""}" role="menu" aria-label="更多格式菜单">
                  ${moreItemsHtml}
                </div>
              </div>`
                : ""
            }
          </div>
        `;
      } else if (phase === "link") {
        contentEl.innerHTML = `
          <div class="ft-link-row ft-panel-in">
            <button type="button" class="ft-btn is-icon" data-ft-act="back-toolbar" aria-label="返回工具栏">${ICONS.back}</button>
            <input type="url" class="ft-link-input" data-ft-link-input value="https://motion-lab.dev/v2.4" placeholder="输入链接地址…" aria-label="链接地址" />
            <button type="button" class="ft-cta is-primary" data-ft-act="apply-link">应用</button>
          </div>
        `;
      } else if (phase === "generating") {
        contentEl.innerHTML = `
          <div class="ft-gen-panel ft-panel-in" role="status" aria-live="polite">
            <div class="ft-gen-left">
              <span class="ft-spinner" aria-hidden="true"></span>
              <span>${escapeHtml(getGeneratingLabel(activeAction))}</span>
            </div>
            <button type="button" class="ft-cta is-quiet" data-ft-act="cancel-preview">取消</button>
          </div>
        `;
      } else if (phase === "preview") {
        contentEl.innerHTML = `<div class="ft-panel-in">${buildPreviewCardHtml(true)}</div>`;
      } else if (phase === "error") {
        contentEl.innerHTML = `<div class="ft-panel-in">${buildErrorCardHtml(true)}</div>`;
      } else if (phase === "stale") {
        contentEl.innerHTML = `<div class="ft-panel-in">${buildStaleCardHtml(true)}</div>`;
      } else if (phase === "undo") {
        contentEl.innerHTML = `
          <div class="ft-undo-chip ft-panel-in" role="status" aria-live="polite">
            <span class="ft-undo-check" aria-hidden="true">${ICONS.check}</span>
            <span>已替换</span>
            <button type="button" class="ft-undo-btn" data-ft-act="undo">撤销 (⌘Z)</button>
          </div>
        `;
      }

      bindSurfaceActions(contentEl);
    }

    function ensureInlineSlot(cardInnerHtml, instant) {
      const anchorBlock = getAnchorBlock();
      const anchorSpan = activeSpans[0] || anchorBlock;

      if (!inlineSlotEl || !inlineSlotEl.isConnected) {
        if (inlineRemoveTimer) {
          window.clearTimeout(inlineRemoveTimer);
          inlineRemoveTimer = null;
        }
        const slot = document.createElement("div");
        slot.className = "ft-inline-slot";
        slot.setAttribute("contenteditable", "false");
        slot.setAttribute("data-ft-inline-slot", "true");
        slot.setAttribute("role", "region");
        slot.setAttribute("aria-label", "AI 改写建议预览");
        slot.innerHTML = `<div class="ft-inline-inner"><div class="ft-inline-card" data-ft-inline-card></div></div>`;
        slot.addEventListener("mousedown", (e) => {
          if (!e.target.closest("input, textarea")) {
            e.preventDefault();
          }
        });

        withScrollAnchor(anchorSpan, () => {
          if (anchorBlock && anchorBlock.parentNode === editorEl) {
            anchorBlock.insertAdjacentElement("afterend", slot);
          } else {
            editorEl.appendChild(slot);
          }
          inlineSlotEl = slot;
          const cardEl = slot.querySelector("[data-ft-inline-card]");
          cardEl.innerHTML = cardInnerHtml;
          bindSurfaceActions(cardEl);
          if (instant || isReduced()) {
            slot.style.transition = "none";
            slot.classList.add("is-open");
            void slot.offsetHeight;
            slot.style.transition = "";
          } else {
            void slot.offsetHeight;
            slot.classList.add("is-open");
          }
        });
      } else {
        const cardEl = inlineSlotEl.querySelector("[data-ft-inline-card]");
        withScrollAnchor(anchorSpan, () => {
          cardEl.innerHTML = cardInnerHtml;
          bindSurfaceActions(cardEl);
          inlineSlotEl.classList.add("is-open");
        });
      }
    }

    function renderActivePreview(instant) {
      activePresentation = resolvePreviewPresentation(previewText);
      if (activePresentation === "inline") {
        hidePopover();
        ensureInlineSlot(buildPreviewCardHtml(false), instant);
      } else {
        removeInlineSlot(true);
        renderPopover();
        openPopover("top", instant);
      }
      notifyState();
    }

    function triggerRewrite(actionId, nextVariant, runOpts) {
      const rOpts = runOpts || {};
      if (!hasConnectedActiveSpans()) {
        if (!captureCurrentSelection()) return;
      }

      cancelInFlight();
      activeAction = actionId || "shorten";
      variantIndex = typeof nextVariant === "number" ? ((nextVariant % VARIANT_TOTAL) + VARIANT_TOTAL) % VARIANT_TOTAL : 0;
      openMenu = null;
      if (rOpts.forcePresentation) {
        forcedPresentation = rOpts.forcePresentation;
      }

      const capturedVersion = docVersion;
      const capturedReq = ++reqToken;
      const sourceText = getActiveText();
      const stayInInline = Boolean(inlineSlotEl && inlineSlotEl.isConnected && activePresentation === "inline" && !rOpts.forcePresentation);

      phase = "generating";
      if (stayInInline) {
        hidePopover();
        ensureInlineSlot(
          `
            <div class="ft-inline-gen" role="status" aria-live="polite">
              <div class="ft-gen-left">
                <span class="ft-spinner" aria-hidden="true"></span>
                <span>正在生成第 ${variantIndex + 1} 版${escapeHtml(getActionLabel(activeAction))}…</span>
              </div>
              <button type="button" class="ft-cta is-quiet" data-ft-act="cancel-preview">取消</button>
            </div>
          `,
          false
        );
      } else {
        removeInlineSlot(true);
        renderPopover();
        openPopover("top", Boolean(rOpts.instant));
      }
      notifyState();

      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      activeController = controller;

      const handleSuccess = (result) => {
        if (destroyed || capturedReq !== reqToken) return;
        activeController = null;
        if (capturedVersion !== docVersion || !hasConnectedActiveSpans()) {
          phase = "stale";
          if (inlineSlotEl && inlineSlotEl.isConnected) {
            ensureInlineSlot(buildStaleCardHtml(false), false);
          } else {
            renderPopover();
            openPopover("top", false);
          }
          notifyState();
          return;
        }
        previewText = String(result || "").trim();
        if (!previewText) {
          lastErrorMessage = "未返回有效改写内容，原文已完整保留。";
          phase = "error";
          if (inlineSlotEl && inlineSlotEl.isConnected) {
            ensureInlineSlot(buildErrorCardHtml(false), false);
          } else {
            renderPopover();
            openPopover("top", false);
          }
          notifyState();
          return;
        }
        phase = "preview";
        renderActivePreview(Boolean(rOpts.instant));
      };

      const handleFailure = (err) => {
        if (destroyed || capturedReq !== reqToken) return;
        if (err && err.name === "AbortError") return;
        activeController = null;
        if (capturedVersion !== docVersion || !hasConnectedActiveSpans()) {
          phase = "stale";
          if (inlineSlotEl && inlineSlotEl.isConnected) {
            ensureInlineSlot(buildStaleCardHtml(false), false);
          } else {
            renderPopover();
            openPopover("top", false);
          }
          notifyState();
          return;
        }
        lastErrorMessage =
          (err && err.message) || "模型改写请求暂时失败（模拟错误），选中的原文未被修改。";
        phase = "error";
        if (inlineSlotEl && inlineSlotEl.isConnected) {
          ensureInlineSlot(buildErrorCardHtml(false), false);
        } else {
          renderPopover();
          openPopover("top", false);
        }
        notifyState();
      };

      if (config.onRewrite && !rOpts.forceError) {
        Promise.resolve()
          .then(() =>
            config.onRewrite({
              text: sourceText,
              action: activeAction,
              variantIndex,
              signal: controller ? controller.signal : undefined
            })
          )
          .then(handleSuccess, handleFailure);
        return;
      }

      const rawDelay = typeof rOpts.delayOverride === "number" ? rOpts.delayOverride : config.asyncDelay;
      const delay = rOpts.instant ? 0 : isReduced() ? Math.min(rawDelay, 120) : rawDelay;

      if (delay <= 0) {
        if (config.simulateError || rOpts.forceError) {
          handleFailure(new Error("模型改写请求暂时失败（模拟错误），选中的原文未被修改。"));
        } else {
          handleSuccess(simulateRewriteText(activeAction, sourceText, variantIndex));
        }
        return;
      }

      pendingTimer = window.setTimeout(() => {
        pendingTimer = null;
        if (config.simulateError || rOpts.forceError) {
          handleFailure(new Error("模型改写请求暂时失败（模拟错误），选中的原文未被修改。"));
        } else {
          handleSuccess(simulateRewriteText(activeAction, sourceText, variantIndex));
        }
      }, delay);
    }

    function applyPreview() {
      if (!hasConnectedActiveSpans() || !previewText) return false;
      cancelInFlight();

      const anchor = activeSpans[0];
      const beforeHTML = getCleanEditorHTML();
      const prevText = getActiveText();
      const nextText = previewText;
      const usedPresentation = activePresentation;

      withScrollAnchor(anchor, () => {
        removeInlineSlot(true);
        const touchedBlocks = new Set();
        activeSpans.forEach((sp) => {
          const blk = getContainingBlock(sp);
          if (blk) touchedBlocks.add(blk);
        });
        const replaced = document.createElement("span");
        replaced.className = "ft-replaced-span";
        replaced.textContent = nextText;
        activeSpans[0].parentNode.insertBefore(replaced, activeSpans[0]);
        activeSpans.forEach((sp) => {
          if (sp && sp.parentNode) sp.parentNode.removeChild(sp);
        });
        const keptBlock = getContainingBlock(replaced);
        touchedBlocks.forEach((blk) => {
          if (blk && blk !== keptBlock && blk.isConnected && blk.textContent === "") {
            blk.remove();
          }
        });
        activeSpans = [];
        lastReplacedEl = replaced;
      });

      docVersion += 1;
      const entry = {
        type: "rewrite",
        action: activeAction,
        beforeHTML,
        previousText: prevText,
        nextText
      };
      undoStack.push(entry);
      if (config.history && typeof config.history.push === "function") {
        try {
          config.history.push(entry);
        } catch (_) {}
      }

      phase = "undo";
      openMenu = null;
      forcedPresentation = null;
      renderPopover();
      openPopover("top", false);
      if (config.onApply) {
        config.onApply({
          action: activeAction,
          previousText: prevText,
          nextText,
          previewPresentation: usedPresentation
        });
      }
      notifyState();
      return true;
    }

    function performUndo() {
      if (!undoStack.length) {
        if (config.history && typeof config.history.undo === "function") {
          config.history.undo();
          return true;
        }
        return false;
      }
      cancelInFlight();
      removeInlineSlot(true);

      const snap = undoStack.pop();
      if (config.history && typeof config.history.undo === "function") {
        try {
          config.history.undo(snap);
        } catch (_) {}
      }

      editorEl.innerHTML = snap.beforeHTML;
      editorEl.querySelectorAll(".ft-active-span, .ft-replaced-span").forEach((sp) => unwrapNode(sp));
      editorEl.normalize();

      docVersion += 1;
      activeSpans = [];
      lastReplacedEl = null;
      phase = "closed";
      openMenu = null;
      forcedPresentation = null;
      hidePopover();
      if (config.onUndo) {
        config.onUndo({ restoredText: snap.previousText || "" });
      }
      notifyState();
      return true;
    }

    function applyFormat(cmd, value) {
      if (!hasConnectedActiveSpans()) return false;
      const beforeHTML = getCleanEditorHTML();
      const prevText = getActiveText();

      if (cmd === "bold") {
        const allBold = activeSpans.every((sp) => Boolean(sp.querySelector("strong") || sp.closest("strong")));
        activeSpans.forEach((sp) => {
          const innerStrong = sp.querySelector("strong");
          const outerStrong = sp.closest("strong");
          if (allBold) {
            if (innerStrong) {
              unwrapNode(innerStrong);
            } else if (outerStrong && outerStrong.textContent === sp.textContent) {
              unwrapNode(outerStrong);
            }
          } else if (!innerStrong && !outerStrong) {
            const strong = document.createElement("strong");
            while (sp.firstChild) strong.appendChild(sp.firstChild);
            sp.appendChild(strong);
          }
        });
      } else if (cmd === "italic") {
        const allItalic = activeSpans.every((sp) => Boolean(sp.querySelector("em") || sp.closest("em")));
        activeSpans.forEach((sp) => {
          const innerEm = sp.querySelector("em");
          if (allItalic && innerEm) {
            unwrapNode(innerEm);
          } else if (!innerEm) {
            const em = document.createElement("em");
            while (sp.firstChild) em.appendChild(sp.firstChild);
            sp.appendChild(em);
          }
        });
      } else if (cmd === "code") {
        const allCode = activeSpans.every((sp) => Boolean(sp.querySelector("code") || sp.closest("code")));
        activeSpans.forEach((sp) => {
          const innerCode = sp.querySelector("code");
          if (allCode && innerCode) {
            unwrapNode(innerCode);
          } else if (!innerCode) {
            const code = document.createElement("code");
            code.textContent = sp.textContent;
            sp.textContent = "";
            sp.appendChild(code);
          }
        });
      } else if (cmd === "clear") {
        activeSpans.forEach((sp) => {
          sp.textContent = sp.textContent;
        });
      } else if (cmd === "link") {
        const safeHref = sanitizeUrl(value);
        if (!safeHref) {
          phase = "toolbar";
          renderPopover();
          openPopover("top", false);
          return false;
        }
        activeSpans.forEach((sp) => {
          const a = document.createElement("a");
          a.href = safeHref;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = sp.textContent;
          sp.textContent = "";
          sp.appendChild(a);
        });
      }

      docVersion += 1;
      const entry = { type: "format", command: cmd, beforeHTML, previousText: prevText };
      undoStack.push(entry);
      if (config.history && typeof config.history.push === "function") {
        try {
          config.history.push(entry);
        } catch (_) {}
      }

      openMenu = null;
      phase = "toolbar";
      renderPopover();
      openPopover("top", false);
      if (config.onFormat) {
        config.onFormat({ command: cmd, value: value || "", text: prevText });
      }
      notifyState();
      return true;
    }

    function simulateStaleEdit(targetEl) {
      const target = targetEl || editorEl.querySelector("[data-ft-demo-sentence]") || editorEl.querySelector("p");
      if (!target) return;
      selectElement(target, { instant: true });
      triggerRewrite("shorten", 0, { delayOverride: 180 });
      staleSimTimer = window.setTimeout(() => {
        staleSimTimer = null;
        if (destroyed || phase !== "generating") return;
        /* Modify document version while rewrite is in-flight to verify stale-async guard */
        docVersion += 1;
        notifyState();
      }, 65);
    }

    function setConfig(patch) {
      if (!patch || typeof patch !== "object") return;
      if (patch.previewMode !== undefined) {
        config.previewMode = String(patch.previewMode);
        forcedPresentation = null;
      }
      if (patch.compactThresholdChars !== undefined) {
        config.compactThresholdChars = clamp(numOr(patch.compactThresholdChars, 28), 10, 80);
      }
      if (patch.morphDuration !== undefined) {
        config.morphDuration = clamp(numOr(patch.morphDuration, 200), 120, 320);
      }
      if (patch.asyncDelay !== undefined) {
        config.asyncDelay = clamp(numOr(patch.asyncDelay, 440), 120, 1400);
      }
      if (patch.easing !== undefined) {
        config.easing = String(patch.easing || "cubic-bezier(0.22, 1, 0.36, 1)");
      }
      if (patch.theme !== undefined) {
        config.theme = String(patch.theme || "auto");
      }
      if (patch.simulateError !== undefined) {
        config.simulateError = Boolean(patch.simulateError);
      }
      syncVisualTokens();

      if (phase === "preview" && previewText) {
        const nextPres = resolvePreviewPresentation(previewText);
        if (nextPres !== activePresentation) {
          renderActivePreview(false);
        } else if (activePresentation === "anchored") {
          positionPopover(popEl.dataset.placement || "top", false);
        }
      } else if (phase !== "closed" && popEl.classList.contains("is-open")) {
        positionPopover(popEl.dataset.placement || "top", false);
      }
    }

    /* Event Listeners (all tracked & removed in destroy()) */
    function onPopoverMouseDown(e) {
      if (!e.target.closest("input, textarea")) {
        e.preventDefault();
      }
    }

    let selCheckTimer = null;
    function scheduleSelectionCheck() {
      if (selCheckTimer) window.clearTimeout(selCheckTimer);
      selCheckTimer = window.setTimeout(() => {
        selCheckTimer = null;
        if (destroyed) return;
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed) {
          if (phase === "toolbar" || phase === "link" || phase === "undo") {
            close(false);
          }
          return;
        }
        if (!editorEl.contains(sel.anchorNode)) return;
        const anchorEl = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
        if (anchorEl && anchorEl.closest("[data-ft-inline-slot]")) return;

        if (captureCurrentSelection()) {
          cancelInFlight();
          forcedPresentation = null;
          openMenu = null;
          phase = "toolbar";
          renderPopover();
          openPopover("top", false);
          notifyState();
        }
      }, 12);
    }

    function onEditorMouseUp() {
      scheduleSelectionCheck();
    }

    function onEditorTouchEnd() {
      scheduleSelectionCheck();
    }

    function onEditorKeyUp(e) {
      if (e.shiftKey || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") {
        const sel = window.getSelection();
        if (sel && !sel.isCollapsed && editorEl.contains(sel.anchorNode)) {
          scheduleSelectionCheck();
        }
      }
    }

    function onEditorInput() {
      docVersion += 1;
      if (phase === "undo") {
        close(false);
      } else {
        notifyState();
      }
    }

    function isInstanceVisible() {
      return Boolean(canvasEl.isConnected && canvasEl.offsetParent !== null);
    }

    function onDocumentKeyDown(e) {
      if (destroyed || !isInstanceVisible()) return;
      if (e.key === "Escape" && phase !== "closed") {
        const focusedInside = canvasEl.contains(document.activeElement);
        if (!config.dismissOnOutsideClick && !focusedInside) return;
        e.preventDefault();
        if (openMenu) {
          const closedName = openMenu;
          openMenu = null;
          renderPopover();
          const trigger = contentEl.querySelector(`[data-ft-menu="${closedName}"]`);
          if (trigger) trigger.focus();
          return;
        }
        if (phase === "link") {
          phase = "toolbar";
          renderPopover();
          openPopover("top", false);
          notifyState();
          return;
        }
        const prevPhase = phase;
        close(false);
        if (config.onCancel) config.onCancel({ reason: "escape", phase: prevPhase });
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (!undoStack.length) return;
        const focusedInside = canvasEl.contains(document.activeElement);
        if (focusedInside || phase === "undo") {
          e.preventDefault();
          performUndo();
        }
      }
    }

    function onDocumentMouseDown(e) {
      if (destroyed || phase === "closed" || !isInstanceVisible()) return;
      const inPop = popEl.contains(e.target);
      const inInline = Boolean(inlineSlotEl && inlineSlotEl.contains(e.target));
      const inEditor = editorEl.contains(e.target);

      if (openMenu && !inPop) {
        openMenu = null;
        renderPopover();
      }
      if (!inPop && !inInline && !inEditor && config.dismissOnOutsideClick) {
        close(false);
      }
    }

    function onWindowResize() {
      if (destroyed || phase === "closed") return;
      if (popEl.classList.contains("is-open")) {
        positionPopover(popEl.dataset.placement || "top", true);
      }
    }

    popEl.addEventListener("mousedown", onPopoverMouseDown);
    editorEl.addEventListener("mouseup", onEditorMouseUp);
    editorEl.addEventListener("touchend", onEditorTouchEnd);
    editorEl.addEventListener("keyup", onEditorKeyUp);
    editorEl.addEventListener("input", onEditorInput);
    document.addEventListener("keydown", onDocumentKeyDown);
    document.addEventListener("mousedown", onDocumentMouseDown);
    window.addEventListener("resize", onWindowResize);

    let ro = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => {
        if (!destroyed && phase !== "closed" && popEl.classList.contains("is-open")) {
          positionPopover(popEl.dataset.placement || "top", true);
        }
      });
      ro.observe(canvasEl);
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelInFlight();
      if (selCheckTimer) {
        window.clearTimeout(selCheckTimer);
        selCheckTimer = null;
      }
      if (inlineRemoveTimer) {
        window.clearTimeout(inlineRemoveTimer);
        inlineRemoveTimer = null;
      }
      if (ro) {
        ro.disconnect();
        ro = null;
      }
      popEl.removeEventListener("mousedown", onPopoverMouseDown);
      editorEl.removeEventListener("mouseup", onEditorMouseUp);
      editorEl.removeEventListener("touchend", onEditorTouchEnd);
      editorEl.removeEventListener("keyup", onEditorKeyUp);
      editorEl.removeEventListener("input", onEditorInput);
      document.removeEventListener("keydown", onDocumentKeyDown);
      document.removeEventListener("mousedown", onDocumentMouseDown);
      window.removeEventListener("resize", onWindowResize);

      if (inlineSlotEl && inlineSlotEl.parentNode) {
        inlineSlotEl.parentNode.removeChild(inlineSlotEl);
      }
      inlineSlotEl = null;
      unwrapActiveSpans();
      if (popEl.parentNode) {
        popEl.parentNode.removeChild(popEl);
      }
      canvasEl.classList.remove("ft-host");
      canvasEl.removeAttribute("data-ft-theme");
    }

    return {
      selectElement,
      triggerRewrite,
      applyPreview,
      performUndo,
      applyFormat,
      close,
      simulateStaleEdit,
      setConfig,
      getState: getStateSnapshot,
      destroy
    };
  }

  window.MotionLabFloatingToolbar = {
    create: createFloatingToolbar,
    DEFAULT_PRIMARY_MENU_ACTIONS,
    DEFAULT_QUICK_ACTIONS,
    DEFAULT_FORMAT_ACTIONS,
    DEFAULT_MORE_ACTIONS,
    CONTEXT_PRESETS
  };

  /* ==========================================================================
   * 5. SHARED DEMO DRAFT MARKUP (Gallery · Component Preview · In Context)
   * ========================================================================== */
  const GALLERY_HTML = `
    <p>本周四将逐步推送 v2.4 更新，重点优化多端编辑时的<span data-ft-short-phrase>状态延迟问题</span>。</p>
    <p><span data-ft-demo-sentence>我们的新版本不仅全面重构了底层的同步引擎架构，从而在多端协作场景下显著降低了数据冲突的概率，同时还针对高并发编辑体验进行了全方位的性能优化。</span>欢迎团队尽快体验。</p>
  `;

  const PREVIEW_HTML = `
    <p>本周将推送 v2.4 版本。</p>
    <p><span data-ft-demo-sentence>我们的新版本不仅全面重构了底层的同步引擎架构，从而在多端协作场景下显著降低了数据冲突的概率，同时还针对高并发编辑体验进行了全方位的性能优化。</span>欢迎团队成员尽快升级体验。</p>
    <p>升级过程无需手动迁移历史文档，离线期间的编辑记录会在恢复联网后<span data-ft-short-phrase>自动合并</span>。</p>
  `;

  const CONTEXT_HTML = `
    <p>本周将推送 v2.4 版本。</p>
    <p><span data-ft-demo-sentence>我们的新版本不仅全面重构了底层的同步引擎架构，从而在多端协作场景下显著降低了数据冲突的概率，同时还针对高并发编辑体验进行了全方位的性能优化。</span>欢迎团队成员尽快升级体验。</p>
    <p>升级过程无需手动迁移历史文档，离线期间的编辑记录会在恢复联网后<span data-ft-short-phrase>自动合并</span>。</p>
    <p>如需查看本次更新的详细变更列表或兼容性说明，可直接在工作区右上角的更新日志中查阅。</p>
  `;

  function formatLiveSummary(snap, modePrefix) {
    const phaseLabels = {
      closed: "Idle (Drag-select text)",
      toolbar: "Toolbar Ready",
      link: "Inline Link Input",
      generating: "Generating…",
      preview: snap.activePresentation === "inline" ? "Inline Preview" : "Anchored Preview",
      error: "Error Recovery",
      stale: "Stale Guard",
      undo: "Replaced · Undo Ready"
    };
    const pText = phaseLabels[snap.phase] || snap.phase;
    const modeText = snap.previewMode;
    const verText = snap.phase === "preview" ? ` · v${snap.variantIndex + 1}/${snap.variantTotal}` : "";
    const undoText = snap.undoCount ? ` · undo:${snap.undoCount}` : "";
    return `${modePrefix ? `${modePrefix} · ` : ""}${pText}${verText} · mode:${modeText}${undoText}`;
  }

  /* ==========================================================================
   * 6. MOTION LAB REGISTRY REGISTRATION
   * ========================================================================== */
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "floating-toolbar",
    title: "Floating Toolbar",
    category: "Overlay",
    sourceFile: "assets/js/components/floating-toolbar.js",
    tagline: "Contextual AI text editing toolbar with solid primary AI pill, 1-click shortcut, dual preview presentation (Compact Anchored + In-Flow Inline Expansion with zero prose occlusion), real TreeWalker selection capture, 3-variant cycling, undo chip, and stale-async guard.",
    triggers: "Drag-select text · Click AI 编辑 / 精简 · B / Link / More · 换一版 / 替换原文 · ⌘Z Undo · Esc Cancel",
    tokens: "--ml-r-12; --ml-r-16; --ml-r-full; --ml-dur-instant: 80ms; --ml-dur-quick: 150ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --ml-z-popover;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "previewMode",
        label: "Preview Mode",
        type: "select",
        value: "auto",
        options: [
          { value: "auto", label: "Auto (Short Anchored / Long Inline)" },
          { value: "inline", label: "Inline Expansion (Zero Occlusion)" },
          { value: "anchored", label: "Compact Anchored Morph" }
        ]
      },
      {
        key: "demoState",
        label: "State Preset",
        type: "select",
        value: "toolbar",
        options: [
          { value: "toolbar", label: "Selection Toolbar" },
          { value: "inline-preview", label: "Inline Expansion Preview" },
          { value: "anchored-preview", label: "Compact Anchored Preview" },
          { value: "undo", label: "Replaced · Undo Chip" },
          { value: "stale-guard", label: "Stale-Async Guard" },
          { value: "error", label: "Error Recovery" }
        ]
      },
      { key: "morphDuration", label: "Morph Duration", type: "range", min: 120, max: 320, step: 20, unit: "ms", value: 200 },
      { key: "asyncDelay", label: "Simulated AI Delay", type: "range", min: 120, max: 1400, step: 80, unit: "ms", value: 440 },
      { key: "easing", label: "Motion Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designDependencies: {
      primitives: [
        "Edge-Aware Anchor (flip above/below, horizontal edge clamping, directional caret midpoint lock)",
        "Contextual Morph (smooth in-place surface transitions with mid-flight interruption safety)",
        "Live Step Handoff (grid-template-rows 0fr-to-1fr inline expansion with scroll-anchor preservation)"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-ease-smooth-out",
        "--ml-color-focus",
        "--ml-color-focus-ring",
        "--ml-z-popover",
        "--ml-z-tooltip"
      ],
      localTokens: [
        "Surface & Elevation Parity: --ft-canvas / --ft-surface / --ft-border-strong / --ft-shadow-pop / --ft-shadow-inline",
        "Primary Pill & Confirm CTA Contrast: --ft-hero-bg (#14161a Light / #f3f5f9 Dark) / --ft-hero-ink",
        "Readable Selection & Settling Highlight: --ft-sel-bg / --ft-ok-bg (zero strikethrough)",
        "Live Configurable Motion: --ft-morph-dur / --ft-ease"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + TreeWalker Selection API + AbortController + ResizeObserver)"
      ]
    },
    designNotes: {
      problem: "Floating AI rewrite popovers commonly cover the paragraphs below the selection, strike through or mutate original text before confirmation, break when drag-selecting substrings inside an active highlight, or silently overwrite newer edits when slow async responses return late.",
      states: [
        "Selection Toolbar — Solid high-contrast primary pill (AI 编辑 ⌄) paired with 1-click high-frequency 精简 shortcut, 1px hairline divider, and quiet secondary format group (B, Link, More). Action priority is a configurable default; hosts can override primaryMenuActions, quickActions, formatActions, moreActions, or supply shape/image context adapters.",
        "Generating — Hides unrelated format controls, displays a calm cancelable progress pill with AbortController cancellation on Cancel or Escape.",
        "Dual Preview Mode A (Compact Anchored) — Used when results are short (<= 28 chars) and headroom fits cleanly without covering prose below, morphing in place with edge-aware flip and directional caret.",
        "Dual Preview Mode B (In-Flow Inline Expansion) — Used for full-sentence rewrites or tight vertical headroom, smoothly expanding a grid-template-rows card directly beneath the active paragraph with scroll-anchor preservation so zero prose below is ever covered.",
        "Replaced & Undo Chip — Applies strictly to the selected substring with a gentle settling highlight and anchors a non-blocking Replaced · Undo (⌘Z) chip.",
        "Stale-Async Guard & Error Recovery — Discards late responses if docVersion changed during generation and preserves untouched original prose with Retry / Cancel on failure."
      ],
      motionPrinciple: "Combines edge-aware-anchor collision flipping, contextual-morph transition continuity, and live-step-handoff grid-row expansion with scroll-anchor compensation. Only explicit compositor and grid-row properties transition; zero gimmicky bounce, blur, or glow; every animation collapses under prefers-reduced-motion and .ml-reduced-motion.",
      useWhen: [
        "AI-assisted writing surfaces, release-note editors, document canvases, and email composers where users refine selected prose in place before committing edits."
      ],
      avoidWhen: [
        "Whole-document chat generation (use AI Composer), global command search (use Command Palette), or static read-only copy where editing is unavailable."
      ],
      decisions: [
        "Elevated the AI entry to a single high-contrast pill (AI 编辑 ⌄) next to a 1-click 精简 shortcut so primary intent reads immediately while keeping Bold, Link, and More visually secondary.",
        "Introduced automatic dual preview presentation (Compact Anchored <= 28 chars vs. In-Flow Inline Expansion > 28 chars) to eliminate prose occlusion without forcing heavy inline cards for 4-word tweaks.",
        "Computed TreeWalker absolute character offsets while filtering out [data-ft-inline-slot] subtrees so drag-selecting inside active spans or across multiple paragraphs never corrupts DOM structure.",
        "Kept original prose 100% crisp with a calm highlight tint (never strikethrough) until the user explicitly clicks 替换原文, backed by an internal + external host Undo stack."
      ],
      accessibility: [
        "Toolbar uses role='toolbar'; dropdowns use role='menu' with ArrowUp/ArrowDown/Home/End navigation and Escape focus return to triggers.",
        "Inline preview exposes role='region' with contenteditable='false' so screen readers and editor caret navigation treat suggestions separately from prose.",
        "Generating, Undo, and Stale notices use role='status' with aria-live='polite'; error recovery uses role='alert'.",
        "Full Light and Dark contrast parity (>= 4.5:1) and 0px horizontal overflow down to 390px mobile viewports."
      ]
    },
    integrationGuide: {
      summary: "Attach one or multiple independent Floating Toolbar instances to any editable document via window.MotionLabFloatingToolbar.create(options). The default AI 编辑 / 精简 / B / Link / More hierarchy is fully configurable through external action arrays and optional context adapters ('text' | 'shape' | 'image') without ever cramming unrelated tools into the default AI writing scene.",
      configSchema: [
        "canvasEl (HTMLElement) & editorEl (HTMLElement): positioned host container and editable prose root",
        "previewMode ('auto' | 'inline' | 'anchored', default 'auto') & compactThresholdChars (number, default 28)",
        "primaryMenuLabel, primaryMenuActions, quickActions, formatActions, moreActions, or context ('text' | 'shape' | 'image')",
        "morphDuration (ms, default 200), asyncDelay (ms, default 440), easing (CSS curve), theme ('auto' | 'light' | 'dark')",
        "history adapter (optional object with push and undo methods) for syncing with an external editor history stack"
      ],
      events: [
        "onRewrite(payload) => Promise<string>: external AI rewrite callback receiving text, action, variantIndex, and AbortSignal",
        "onApply(payload): fired after strictly replacing the selected substring with action, previousText, nextText, and previewPresentation",
        "onFormat(payload): fired when applying Bold, Link, Italic, Code, or Clear formatting",
        "onUndo(payload) & onCancel(payload): fired on Undo (⌘Z) or Escape/Cancel dismissal",
        "onStateChange(snapshot): fired whenever phase, variant, preview presentation, or undo depth changes"
      ],
      lifecycle: [
        "Instance methods are selectElement, triggerRewrite, applyPreview, performUndo, applyFormat, close, simulateStaleEdit, setConfig, getState, and destroy.",
        "destroy() aborts active AbortController requests, removes all document/window listeners and ResizeObserver, deletes inline preview nodes, and unwraps selection highlights."
      ],
      hostSnippet: "const cfg = {};\ncfg.canvasEl = document.getElementById('doc-canvas');\ncfg.editorEl = document.getElementById('doc-editor');\ncfg.previewMode = 'auto';\ncfg.compactThresholdChars = 28;\ncfg.context = 'text';\ncfg.onRewrite = async (req) => {\n  const res = await fetch('/api/rewrite', {\n    method: 'POST',\n    signal: req.signal,\n    body: JSON.stringify(req)\n  });\n  const data = await res.json();\n  return data.text;\n};\ncfg.history = hostEditorHistory;\nconst toolbar = window.MotionLabFloatingToolbar.create(cfg);"
    },
    getExportCode(p) {
      const previewMode = String(p.previewMode || "auto");
      const demoState = String(p.demoState || "toolbar");
      const morphDur = clamp(numOr(p.morphDuration, 200), 120, 320);
      const asyncDelay = clamp(numOr(p.asyncDelay, 440), 120, 1400);
      const easing = String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)");

      const html = `<div class="ft-demo-wrap" data-ft-demo>
  <div class="ft-demo-bar">
    <span class="ft-demo-title">Floating Toolbar · Standalone</span>
    <div class="ft-demo-actions">
      <button type="button" class="ft-demo-btn" data-ft-reset>重置示例</button>
      <button type="button" class="ft-demo-btn" data-ft-theme-btn>Dark Theme</button>
    </div>
  </div>
  <section class="ft-demo-card" aria-label="AI 文本二次编辑示例">
    <header class="ft-demo-head">
      <span class="ft-demo-meta"><span class="ft-demo-dot" aria-hidden="true"></span>v2.4 多端同步更新公告</span>
      <span class="ft-demo-hint">拖选任意文字 · 短句紧凑锚定 / 长句行内展开 · ⌘Z 撤销</span>
    </header>
    <div class="ft-demo-canvas" id="ft-standalone-canvas">
      <div class="ft-demo-editable" id="ft-standalone-editor" contenteditable="true" spellcheck="false">
        <p>本周四起，我们将向全部工作区逐步推送 v2.4 版本，重点解决团队成员同时编辑同一份文档时的状态延迟问题。</p>
        <p><span data-ft-demo-sentence>我们的新版本不仅全面重构了底层的同步引擎架构，从而在多端协作场景下显著降低了数据冲突的概率，同时还针对高并发编辑体验进行了全方位的性能优化。</span>欢迎团队成员尽快升级体验。</p>
        <p>升级过程无需手动迁移历史文档，离线期间的编辑记录会在恢复联网后<span data-ft-short-phrase>自动合并</span>。</p>
      </div>
    </div>
  </section>
</div>`;

      const css = `.ft-demo-wrap {
  --ft-canvas: #ffffff;
  --ft-canvas-subtle: #fafbfc;
  --ft-surface: #ffffff;
  --ft-surface-soft: #f6f7fa;
  --ft-border: rgba(20, 22, 26, 0.12);
  --ft-border-strong: rgba(20, 22, 26, 0.20);
  --ft-divider: rgba(20, 22, 26, 0.09);
  --ft-ink: #14161a;
  --ft-ink-prose: #232833;
  --ft-ink-secondary: #3b4252;
  --ft-ink-muted: #5b6373;
  --ft-hero-bg: #14161a;
  --ft-hero-bg-hover: #262b35;
  --ft-hero-ink: #ffffff;
  --ft-hover-bg: rgba(20, 22, 26, 0.055);
  --ft-active-bg: rgba(20, 22, 26, 0.10);
  --ft-accent: #1d4ed8;
  --ft-accent-soft: rgba(29, 78, 216, 0.10);
  --ft-sel-bg: rgba(34, 87, 242, 0.13);
  --ft-ok: #0a7c56;
  --ft-ok-bg: rgba(10, 124, 86, 0.13);
  --ft-warn: #92400e;
  --ft-warn-bg: #fffbeb;
  --ft-warn-border: rgba(180, 83, 9, 0.24);
  --ft-err: #b91c1c;
  --ft-err-bg: #fef2f2;
  --ft-err-border: rgba(185, 28, 28, 0.22);
  --ft-shadow-pop: 0 14px 34px -10px rgba(15, 23, 42, 0.18), 0 2px 6px -1px rgba(15, 23, 42, 0.06);
  --ft-morph-dur: ${morphDur}ms;
  --ft-ease: ${easing};
  width: 100%;
  max-width: 720px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: var(--ft-ink);
}
.ft-demo-wrap.is-dark {
  --ft-canvas: #14171f;
  --ft-canvas-subtle: #181c26;
  --ft-surface: #1b202b;
  --ft-surface-soft: #222836;
  --ft-border: rgba(255, 255, 255, 0.12);
  --ft-border-strong: rgba(255, 255, 255, 0.22);
  --ft-divider: rgba(255, 255, 255, 0.09);
  --ft-ink: #f3f5f9;
  --ft-ink-prose: #d7dde9;
  --ft-ink-secondary: #bcc5d6;
  --ft-ink-muted: #949eb2;
  --ft-hero-bg: #f3f5f9;
  --ft-hero-bg-hover: #ffffff;
  --ft-hero-ink: #11141b;
  --ft-hover-bg: rgba(255, 255, 255, 0.08);
  --ft-active-bg: rgba(255, 255, 255, 0.14);
  --ft-accent: #8cb0ff;
  --ft-accent-soft: rgba(122, 160, 255, 0.16);
  --ft-sel-bg: rgba(122, 160, 255, 0.22);
  --ft-ok: #5eead4;
  --ft-ok-bg: rgba(52, 211, 153, 0.18);
  --ft-warn: #fcd34d;
  --ft-warn-bg: rgba(245, 176, 65, 0.13);
  --ft-warn-border: rgba(245, 176, 65, 0.28);
  --ft-err: #fca5a5;
  --ft-err-bg: rgba(248, 113, 113, 0.13);
  --ft-err-border: rgba(248, 113, 113, 0.28);
  --ft-shadow-pop: 0 18px 42px -12px rgba(0, 0, 0, 0.72), 0 2px 8px rgba(0, 0, 0, 0.42);
}
body.is-dark { background: #0e1014; color: #f3f5f9; }
.ft-demo-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ft-demo-title { font-size: 13px; font-weight: 600; }
.ft-demo-actions { display: flex; gap: 8px; }
.ft-demo-btn { height: 30px; padding: 0 11px; border-radius: 8px; border: 1px solid var(--ft-border-strong); background: var(--ft-surface); color: var(--ft-ink); font: 500 12px inherit; cursor: pointer; }
.ft-demo-card { background: var(--ft-canvas); border: 1px solid var(--ft-border); border-radius: 16px; box-shadow: 0 12px 30px -16px rgba(15, 23, 42, 0.14); }
.ft-demo-head { padding: 12px 22px; border-bottom: 1px solid var(--ft-divider); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ft-demo-meta { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; }
.ft-demo-dot { width: 7px; height: 7px; border-radius: 999px; background: var(--ft-accent); }
.ft-demo-hint { font-size: 12px; color: var(--ft-ink-muted); }
.ft-demo-canvas { position: relative; padding: 64px 28px 36px; }
.ft-demo-editable { outline: 0; font-size: 15px; line-height: 1.85; color: var(--ft-ink-prose); }
.ft-demo-editable p { margin: 0 0 16px; }
.ft-demo-editable p:last-child { margin-bottom: 0; }
.ft-demo-editable a { color: var(--ft-accent); text-underline-offset: 3px; }
.ft-demo-editable code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.88em; background: var(--ft-surface-soft); padding: 1px 5px; border-radius: 5px; }
.ft-active-span { background: var(--ft-sel-bg); color: var(--ft-ink); border-radius: 4px; padding: 2px 1px; box-decoration-break: clone; -webkit-box-decoration-break: clone; }
.ft-replaced-span { background: var(--ft-ok-bg); border-radius: 4px; padding: 2px 1px; animation: ftSettle 1.6s var(--ft-ease) forwards; }
@keyframes ftSettle { 0% { background: var(--ft-ok-bg); } 100% { background: transparent; } }
.ft-popover { position: absolute; z-index: 60; left: 0; top: 0; max-width: calc(100% - 16px); background: var(--ft-surface); border: 1px solid var(--ft-border-strong); border-radius: 14px; box-shadow: var(--ft-shadow-pop); opacity: 0; pointer-events: none; visibility: hidden; transform: translate3d(0, 5px, 0) scale(0.985); transition: opacity var(--ft-morph-dur) var(--ft-ease), transform var(--ft-morph-dur) var(--ft-ease), left var(--ft-morph-dur) var(--ft-ease), top var(--ft-morph-dur) var(--ft-ease), border-radius var(--ft-morph-dur) var(--ft-ease); }
.ft-popover.is-open { opacity: 1; pointer-events: auto; visibility: visible; transform: translate3d(0, 0, 0) scale(1); }
.ft-popover[data-phase="undo"] { border-radius: 9999px; }
.ft-caret { position: absolute; width: 9px; height: 9px; background: var(--ft-surface); transform: rotate(45deg); pointer-events: none; transition: left var(--ft-morph-dur) var(--ft-ease); }
.ft-popover[data-placement="top"] .ft-caret { bottom: -5px; border-right: 1px solid var(--ft-border-strong); border-bottom: 1px solid var(--ft-border-strong); }
.ft-popover[data-placement="bottom"] .ft-caret { top: -5px; border-left: 1px solid var(--ft-border-strong); border-top: 1px solid var(--ft-border-strong); }
.ft-action-row { display: inline-flex; align-items: center; gap: 3px; height: 42px; padding: 5px 6px; white-space: nowrap; }
.ft-btn { appearance: none; border: 0; height: 30px; padding: 0 9px; border-radius: 8px; background: transparent; color: var(--ft-ink-secondary); font: 500 13px/1 inherit; display: inline-flex; align-items: center; justify-content: center; gap: 5px; cursor: pointer; }
.ft-btn:hover { background: var(--ft-hover-bg); color: var(--ft-ink); }
.ft-btn-hero { background: var(--ft-hero-bg); color: var(--ft-hero-ink); border-radius: 9999px; font-weight: 600; padding: 0 10px 0 9px; }
.ft-btn-hero:hover { background: var(--ft-hero-bg-hover); color: var(--ft-hero-ink); }
.ft-btn-quick { color: var(--ft-ink); font-weight: 550; }
.ft-btn.is-icon { width: 30px; padding: 0; }
.ft-btn.is-active { background: var(--ft-accent-soft); color: var(--ft-accent); }
.ft-sep { width: 1px; height: 18px; background: var(--ft-divider); margin: 0 3px; }
.ft-menu-wrap { position: relative; display: inline-flex; }
.ft-dropdown { position: absolute; top: calc(100% + 8px); left: 0; min-width: 172px; padding: 5px; border-radius: 12px; background: var(--ft-surface); border: 1px solid var(--ft-border-strong); box-shadow: var(--ft-shadow-pop); display: none; flex-direction: column; gap: 2px; z-index: 70; }
.ft-dropdown.is-right { left: auto; right: 0; min-width: 146px; }
.ft-dropdown.is-open { display: flex; }
.ft-dd-label { padding: 6px 9px 3px; font-size: 11px; font-weight: 600; color: var(--ft-ink-muted); }
.ft-dd-sep { height: 1px; background: var(--ft-divider); margin: 3px 6px; }
.ft-dd-item { appearance: none; border: 0; width: 100%; min-height: 31px; padding: 4px 9px; border-radius: 7px; background: transparent; color: var(--ft-ink); font: 500 13px inherit; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
.ft-dd-item:hover { background: var(--ft-hover-bg); }
.ft-dd-sub { font-size: 11px; color: var(--ft-ink-muted); }
.ft-dd-tone-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 2px 4px 4px; }
.ft-dd-tone-btn { appearance: none; border: 1px solid var(--ft-border); height: 28px; border-radius: 7px; background: var(--ft-surface-soft); color: var(--ft-ink-secondary); font: 500 12px inherit; cursor: pointer; }
.ft-dd-tone-btn:hover { color: var(--ft-ink); background: var(--ft-hover-bg); }
.ft-link-row { display: flex; align-items: center; gap: 6px; height: 44px; padding: 6px 7px; }
.ft-link-input { width: 210px; height: 30px; border: 1px solid var(--ft-border-strong); border-radius: 8px; padding: 0 9px; font: 12px ui-monospace, monospace; background: var(--ft-surface-soft); color: var(--ft-ink); }
.ft-gen-panel { min-width: 244px; padding: 9px 10px 9px 13px; display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13px; }
.ft-gen-left { display: flex; align-items: center; gap: 9px; }
.ft-spinner { width: 14px; height: 14px; border-radius: 999px; border: 2px solid var(--ft-border-strong); border-top-color: var(--ft-ink); animation: ftSpin 680ms linear infinite; }
@keyframes ftSpin { to { transform: rotate(360deg); } }
.ft-inline-slot { display: grid; grid-template-rows: 0fr; opacity: 0; margin: 0; transition: grid-template-rows var(--ft-morph-dur) var(--ft-ease), opacity var(--ft-morph-dur) var(--ft-ease), margin var(--ft-morph-dur) var(--ft-ease); }
.ft-inline-slot.is-open { grid-template-rows: 1fr; opacity: 1; margin: -4px 0 18px; }
.ft-inline-inner { overflow: hidden; min-height: 0; }
.ft-inline-card { background: var(--ft-surface); border: 1px solid var(--ft-border-strong); border-radius: 12px; overflow: hidden; }
.ft-preview-card.is-anchored { width: 340px; max-width: 100%; }
.ft-preview-top { padding: 12px 15px 8px; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ft-preview-title { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; }
.ft-preview-meta { font-size: 11.5px; color: var(--ft-ink-muted); }
.ft-preview-body { padding: 2px 15px 14px; font-size: 15px; line-height: 1.72; color: var(--ft-ink); }
.ft-preview-notice { margin: 0 15px 13px; padding: 10px 12px; border-radius: 8px; font-size: 13px; line-height: 1.55; }
.ft-preview-notice.is-error { color: var(--ft-err); background: var(--ft-err-bg); border: 1px solid var(--ft-err-border); }
.ft-preview-notice.is-stale { color: var(--ft-warn); background: var(--ft-warn-bg); border: 1px solid var(--ft-warn-border); }
.ft-preview-foot { padding: 10px 13px 11px; border-top: 1px solid var(--ft-divider); background: var(--ft-canvas-subtle); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ft-preview-foot-right { display: inline-flex; gap: 6px; margin-left: auto; }
.ft-cta { appearance: none; height: 30px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--ft-border-strong); background: var(--ft-surface); color: var(--ft-ink); font: 550 12.5px/1 inherit; display: inline-flex; align-items: center; gap: 5px; cursor: pointer; }
.ft-cta.is-primary { background: var(--ft-hero-bg); border-color: var(--ft-hero-bg); color: var(--ft-hero-ink); border-radius: 9999px; padding: 0 14px; }
.ft-cta.is-quiet { border-color: transparent; background: transparent; color: var(--ft-ink-muted); padding: 0 9px; }
.ft-cta.is-quiet:hover { color: var(--ft-ink); background: var(--ft-hover-bg); }
.ft-undo-chip { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 7px 0 13px; font-size: 12.5px; }
.ft-undo-check { color: var(--ft-ok); font-weight: 700; }
.ft-undo-btn { appearance: none; border: 0; height: 24px; padding: 0 10px; border-radius: 9999px; background: var(--ft-hover-bg); color: var(--ft-ink); font: 600 12px inherit; cursor: pointer; }`;

      const js = `(function () {
  const wrap = document.querySelector("[data-ft-demo]");
  const canvas = document.getElementById("ft-standalone-canvas");
  const editor = document.getElementById("ft-standalone-editor");
  const baseHTML = editor.innerHTML;
  const PREVIEW_MODE = ${JSON.stringify(previewMode)};
  const INIT_STATE = ${JSON.stringify(demoState)};
  const ASYNC_DELAY = ${asyncDelay};
  const THRESHOLD = 28;
  const SPARKLE = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l1.45 4.05L13.5 7l-4.05 1.45L8 12.5 6.55 8.45 2.5 7l4.05-1.45L8 1.5z"/></svg>';
  const CHEVRON = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.2 6.2L8 10l3.8-3.8"/></svg>';
  const LINK_ICO = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.7 9.3l2.6-2.6"/><path d="M5.4 7.3L4.1 8.6a2.5 2.5 0 0 0 3.5 3.5l1.3-1.3"/><path d="M10.6 8.7l1.3-1.3a2.5 2.5 0 0 0-3.5-3.5L7.1 5.2"/></svg>';
  const PRESETS = {
    shorten: [
      "新版本重构了同步引擎，减少了多端协作中的数据冲突，并提升了高并发编辑的流畅度。",
      "v2.4 重构底层同步引擎，降低多端协作冲突并提升高并发编辑体验。",
      "此次升级重写了同步架构，多端协同更稳定，高并发编辑响应也更快。"
    ],
    rewrite: [
      "此次更新彻底升级了同步引擎，多端同时编辑更稳定，高并发场景下的响应速度也明显提升。",
      "我们重写了底层同步架构，让多人协同编辑更少发生冲突，长文档并发输入更顺畅。",
      "新架构重构了实时同步链路，在多人并发编辑时能更可靠地合并改动并保持流畅体验。"
    ],
    tone_natural: [
      "这次把同步引擎重新做了一遍，多人一起改文档不容易撞车，高并发编辑也顺手多了。",
      "新版重写了同步引擎，多端一起写文档很少再撞冲突，操作手感明显更顺滑。",
      "我们重新打磨了同步底层，以后团队同时编辑同一篇稿子会稳很多，基本不卡顿。"
    ],
    tone_formal: [
      "本次发布的版本对底层同步引擎进行了系统性重构，显著降低了多端协同中的数据冲突率，并全面提升了高并发编辑性能。",
      "v2.4 版本完成了同步引擎架构升级，有效保障多端协作场景下的数据一致性与高并发处理能力。",
      "该更新全面优化了实时同步内核，进一步降低并发编辑冲突风险并提升团队协同稳定性。"
    ],
    tone_direct: [
      "同步引擎已重构：更少冲突，更高并发性能。",
      "同步底层已升级，直接降低冲突并提速编辑。",
      "重构同步引擎后，冲突更少、多人编辑更快。"
    ],
    expand: [
      "本次 v2.4 版本对底层同步引擎进行了全面重构，在多端实时协作中引入了更精细的增量合并策略，显著降低了数据冲突的概率，同时针对高并发编辑与大文档渲染做了系统性能优化。",
      "在 v2.4 中，我们从底层重建了同步引擎，不仅缩短了跨设备状态广播延迟、大幅减少并发冲突，还针对高频输入与多人同时编辑优化了内存调度与响应速度。",
      "新版同步架构采用更稳健的变更对齐机制，既能在弱网或多端切换时降低冲突概率，又能在高并发协同编辑下维持稳定的帧率与即时反馈。"
    ],
    translate: [
      "This release rebuilds the sync engine to reduce multi-device edit conflicts and improve responsiveness under concurrent editing.",
      "Version 2.4 overhauls the underlying sync architecture, lowering merge conflicts across devices while accelerating high-concurrency editing.",
      "We rewrote the core sync engine to minimize multi-device conflicts and deliver smoother performance during concurrent team editing."
    ]
  };
  const SHORT_MAP = {
    "自动合并": ["自动合入", "无感合并", "自动对齐"]
  };
  const LABELS = { shorten: "精简建议", rewrite: "改写建议", tone_natural: "更自然语气", tone_formal: "更正式语气", tone_direct: "更直接表达", expand: "扩写建议", translate: "英文翻译" };

  const pop = document.createElement("div");
  pop.className = "ft-popover";
  pop.dataset.placement = "top";
  pop.innerHTML = '<div data-c></div><span class="ft-caret" data-k></span>';
  canvas.appendChild(pop);
  const content = pop.querySelector("[data-c]");
  const caret = pop.querySelector("[data-k]");

  let phase = "closed", activeSpans = [], action = "shorten", variant = 0, preview = "", openMenu = null;
  let docVersion = 0, reqToken = 0, timer = null, inlineSlot = null, lastReplaced = null, undoStack = [];

  function walker() {
    return document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement && n.parentElement.closest("[data-ft-inline-slot]") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
    });
  }
  function offsetOf(node, off) {
    const r = document.createRange();
    r.setStart(node, off); r.collapse(true);
    const w = walker(); let total = 0, n = w.nextNode();
    while (n) {
      if (n === node) return total + Math.min(off, n.nodeValue.length);
      const nr = document.createRange(); nr.selectNodeContents(n);
      if (nr.compareBoundaryPoints(Range.START_TO_START, r) >= 0) break;
      if (nr.compareBoundaryPoints(Range.END_TO_START, r) <= 0) total += n.nodeValue.length;
      else break;
      n = w.nextNode();
    }
    return total;
  }
  function unwrap(el) { if (!el || !el.parentNode) return; const p = el.parentNode; while (el.firstChild) p.insertBefore(el.firstChild, el); p.removeChild(el); p.normalize(); }
  function clearSpans() { activeSpans.forEach(unwrap); activeSpans = []; }
  function closeInline() { if (inlineSlot && inlineSlot.parentNode) inlineSlot.parentNode.removeChild(inlineSlot); inlineSlot = null; }
  function wrapRange(s, e) {
    closeInline(); clearSpans();
    const w = walker(), slices = []; let acc = 0, n = w.nextNode();
    while (n) {
      const len = n.nodeValue.length;
      if (acc + len > s && acc < e) slices.push({ n, a: Math.max(0, s - acc), b: Math.min(len, e - acc) });
      acc += len; if (acc >= e) break; n = w.nextNode();
    }
    slices.forEach((it) => {
      let t = it.n;
      if (it.b < t.nodeValue.length) t.splitText(it.b);
      if (it.a > 0) t = t.splitText(it.a);
      const sp = document.createElement("span"); sp.className = "ft-active-span";
      t.parentNode.insertBefore(sp, t); sp.appendChild(t); activeSpans.push(sp);
    });
    return activeSpans.length > 0;
  }
  function anchorRect() {
    if (activeSpans[0] && activeSpans[0].isConnected) return activeSpans[0].getBoundingClientRect();
    return lastReplaced && lastReplaced.isConnected ? lastReplaced.getBoundingClientRect() : null;
  }
  function position(pref) {
    const a = anchorRect(); if (!a) return;
    const h = canvas.getBoundingClientRect(), pw = pop.offsetWidth || 260, ph = pop.offsetHeight || 42;
    const mid = a.left - h.left + a.width / 2, rTop = a.top - h.top, rBot = a.bottom - h.top;
    let pl = pref || "top";
    if (pl === "top" && rTop - ph - 12 < 10 && h.height - rBot > rTop) pl = "bottom";
    const left = Math.max(10, Math.min(mid - pw / 2, Math.max(10, h.width - pw - 10)));
    pop.dataset.placement = pl; pop.dataset.phase = phase;
    pop.style.left = Math.round(left) + "px";
    pop.style.top = Math.round(Math.max(10, pl === "top" ? rTop - ph - 10 : rBot + 10)) + "px";
    caret.style.left = Math.round(Math.max(16, Math.min(mid - left - 4.5, pw - 25))) + "px";
  }
  function simulate(act, txt, idx) {
    if (SHORT_MAP[txt.trim()]) return SHORT_MAP[txt.trim()][idx % 3];
    if (txt.includes("同步引擎")) return (PRESETS[act] || PRESETS.shorten)[idx % 3];
    return act === "shorten" ? txt.slice(0, Math.max(6, Math.ceil(txt.length * 0.7))) + "。" : txt.replace(/[。]$/, "") + "（模拟版本 " + (idx + 1) + "）。";
  }
  function cardHtml(anchored) {
    return '<div class="ft-preview-card ' + (anchored ? "is-anchored" : "") + '"><div class="ft-preview-top"><span class="ft-preview-title">' + SPARKLE + '<span>' + (LABELS[action] || "改写建议") + '</span></span><span class="ft-preview-meta">版本 ' + (variant + 1) + '/3 · 模拟结果</span></div><div class="ft-preview-body">' + preview + '</div><div class="ft-preview-foot"><button type="button" class="ft-cta is-quiet" data-a="next">↻ 换一版</button><div class="ft-preview-foot-right"><button type="button" class="ft-cta is-quiet" data-a="cancel">取消</button><button type="button" class="ft-cta is-primary" data-a="apply">替换原文</button></div></div></div>';
  }
  function bind(root) {
    root.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); openMenu = openMenu === b.dataset.m ? null : b.dataset.m; render(); }));
    root.querySelectorAll("[data-a]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation(); const a = b.dataset.a;
      if (a === "link") { phase = "link"; render(); position("top"); }
      else if (a === "back") { phase = "toolbar"; render(); position("top"); }
      else if (a === "apply-link") { const inp = root.querySelector("input"); if (inp && inp.value && activeSpans[0]) { const el = document.createElement("a"); el.href = inp.value; el.target = "_blank"; el.textContent = activeSpans[0].textContent; activeSpans[0].textContent = ""; activeSpans[0].appendChild(el); } phase = "toolbar"; render(); position("top"); }
      else if (a === "apply") apply();
      else if (a === "next") runRewrite(action, (variant + 1) % 3);
      else if (a === "retry") runRewrite(action, variant);
      else if (a === "cancel") closeAll();
      else if (a === "undo") undo();
      else runRewrite(a, 0);
    }));
    root.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", (e) => {
      e.stopPropagation(); const f = b.dataset.f;
      activeSpans.forEach((sp) => {
        if (f === "bold") { const s = sp.querySelector("strong"); if (s) unwrap(s); else { const n = document.createElement("strong"); n.textContent = sp.textContent; sp.textContent = ""; sp.appendChild(n); } }
        else if (f === "italic") { const n = document.createElement("em"); n.textContent = sp.textContent; sp.textContent = ""; sp.appendChild(n); }
        else if (f === "code") { const n = document.createElement("code"); n.textContent = sp.textContent; sp.textContent = ""; sp.appendChild(n); }
        else if (f === "clear") { sp.textContent = sp.textContent; }
      });
      openMenu = null; render(); position("top");
    }));
  }
  function render() {
    if (phase === "toolbar") {
      content.innerHTML = '<div class="ft-action-row" role="toolbar"><div class="ft-menu-wrap"><button type="button" class="ft-btn ft-btn-hero" data-m="ai">' + SPARKLE + '<span>AI 编辑</span>' + CHEVRON + '</button><div class="ft-dropdown ' + (openMenu === "ai" ? "is-open" : "") + '"><button type="button" class="ft-dd-item" data-a="rewrite"><span>改写表达</span><span class="ft-dd-sub">重述</span></button><div class="ft-dd-label">调整语气</div><div class="ft-dd-tone-row"><button type="button" class="ft-dd-tone-btn" data-a="tone_natural">更自然</button><button type="button" class="ft-dd-tone-btn" data-a="tone_formal">更正式</button><button type="button" class="ft-dd-tone-btn" data-a="tone_direct">更直接</button></div><div class="ft-dd-sep"></div><button type="button" class="ft-dd-item" data-a="expand"><span>扩写细节</span><span class="ft-dd-sub">补充</span></button><button type="button" class="ft-dd-item" data-a="translate"><span>翻译为英文</span><span class="ft-dd-sub">EN</span></button></div></div><button type="button" class="ft-btn ft-btn-quick" data-a="shorten">精简</button><span class="ft-sep"></span><button type="button" class="ft-btn is-icon" data-f="bold" aria-label="加粗"><strong>B</strong></button><button type="button" class="ft-btn is-icon" data-a="link" aria-label="添加链接">' + LINK_ICO + '</button><div class="ft-menu-wrap"><button type="button" class="ft-btn is-icon" data-m="more" aria-label="更多格式">···</button><div class="ft-dropdown is-right ' + (openMenu === "more" ? "is-open" : "") + '"><button type="button" class="ft-dd-item" data-f="italic"><span>斜体</span><span class="ft-dd-sub">I</span></button><button type="button" class="ft-dd-item" data-f="code"><span>行内代码</span><span class="ft-dd-sub">&lt;/&gt;</span></button><button type="button" class="ft-dd-item" data-f="clear"><span>清除格式</span><span class="ft-dd-sub">Tx</span></button></div></div></div>';
    } else if (phase === "link") {
      content.innerHTML = '<div class="ft-link-row"><button type="button" class="ft-btn is-icon" data-a="back">‹</button><input class="ft-link-input" value="https://motion-lab.dev/v2.4"/><button type="button" class="ft-cta is-primary" data-a="apply-link">应用</button></div>';
    } else if (phase === "generating") {
      content.innerHTML = '<div class="ft-gen-panel"><div class="ft-gen-left"><span class="ft-spinner"></span><span>正在生成建议…</span></div><button type="button" class="ft-cta is-quiet" data-a="cancel">取消</button></div>';
    } else if (phase === "preview") {
      content.innerHTML = cardHtml(true);
    } else if (phase === "error") {
      content.innerHTML = '<div class="ft-preview-card is-anchored"><div class="ft-preview-top"><span class="ft-preview-title">' + SPARKLE + '<span>改写未完成</span></span><span class="ft-preview-meta">原文未修改</span></div><div class="ft-preview-notice is-error">模型改写请求暂时失败（模拟错误），选中原文未被修改。</div><div class="ft-preview-foot"><button type="button" class="ft-cta is-quiet" data-a="cancel">取消</button><button type="button" class="ft-cta is-primary" data-a="retry">重试</button></div></div>';
    } else if (phase === "stale") {
      content.innerHTML = '<div class="ft-preview-card is-anchored"><div class="ft-preview-top"><span class="ft-preview-title">' + SPARKLE + '<span>已跳过过期改写结果</span></span><span class="ft-preview-meta">保护已编辑文本</span></div><div class="ft-preview-notice is-stale">生成期间检测到原文已变化，已安全丢弃旧结果。</div><div class="ft-preview-foot"><span></span><button type="button" class="ft-cta is-primary" data-a="cancel">知道了</button></div></div>';
    } else if (phase === "undo") {
      content.innerHTML = '<div class="ft-undo-chip"><span class="ft-undo-check">✓</span><span>已替换</span><button type="button" class="ft-undo-btn" data-a="undo">撤销 (⌘Z)</button></div>';
    }
    bind(content);
  }
  function closeAll() { clearTimeout(timer); reqToken++; openMenu = null; closeInline(); clearSpans(); phase = "closed"; pop.classList.remove("is-open"); }
  function runRewrite(act, idx, opts) {
    const o = opts || {}; clearTimeout(timer); action = act; variant = idx; openMenu = null;
    const capV = docVersion, capR = ++reqToken, src = activeSpans.map((s) => s.textContent).join("");
    phase = "generating"; closeInline(); render(); pop.classList.add("is-open"); position("top");
    timer = setTimeout(() => {
      if (capR !== reqToken) return;
      if (capV !== docVersion || !activeSpans.length) { phase = "stale"; render(); position("top"); return; }
      if (o.err) { phase = "error"; render(); position("top"); return; }
      preview = simulate(act, src, idx); phase = "preview";
      const useInline = o.pres ? o.pres === "inline" : PREVIEW_MODE === "inline" || (PREVIEW_MODE === "auto" && preview.length > THRESHOLD);
      if (useInline) {
        pop.classList.remove("is-open");
        const anchor = activeSpans[0];
        const beforeTop = anchor ? anchor.getBoundingClientRect().top : 0;
        const blk = activeSpans[activeSpans.length - 1].closest("p") || editor.lastElementChild;
        const slot = document.createElement("div"); slot.className = "ft-inline-slot"; slot.contentEditable = "false"; slot.dataset.ftInlineSlot = "true";
        slot.innerHTML = '<div class="ft-inline-inner"><div class="ft-inline-card">' + cardHtml(false) + '</div></div>';
        blk.insertAdjacentElement("afterend", slot); inlineSlot = slot; bind(slot);
        void slot.offsetHeight; slot.classList.add("is-open");
        if (anchor) { const d = Math.round(anchor.getBoundingClientRect().top - beforeTop); if (Math.abs(d) >= 1) window.scrollBy(0, d); }
      } else { render(); pop.classList.add("is-open"); position("top"); }
    }, typeof o.delay === "number" ? o.delay : ASYNC_DELAY);
  }
  function apply() {
    if (!activeSpans.length || !preview) return;
    closeInline();
    const snap = editor.cloneNode(true); snap.querySelectorAll(".ft-active-span").forEach(unwrap);
    undoStack.push(snap.innerHTML);
    const sp = document.createElement("span"); sp.className = "ft-replaced-span"; sp.textContent = preview;
    activeSpans[0].parentNode.insertBefore(sp, activeSpans[0]); activeSpans.forEach((x) => x.remove()); activeSpans = [];
    lastReplaced = sp; docVersion++; phase = "undo"; render(); pop.classList.add("is-open"); position("top");
  }
  function undo() {
    if (!undoStack.length) return;
    closeInline(); editor.innerHTML = undoStack.pop(); docVersion++; activeSpans = []; phase = "closed"; pop.classList.remove("is-open");
  }
  function selectEl(el) { if (!el) return; wrapRange(offsetOf(el, 0), offsetOf(el, el.childNodes.length)); phase = "toolbar"; render(); pop.classList.add("is-open"); position("top"); }

  pop.addEventListener("mousedown", (e) => { if (!e.target.closest("input")) e.preventDefault(); });
  editor.addEventListener("mouseup", () => setTimeout(() => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) { if (phase === "toolbar") closeAll(); return; }
    const r = sel.getRangeAt(0); if (!editor.contains(r.commonAncestorContainer)) return;
    const s = offsetOf(r.startContainer, r.startOffset), e = offsetOf(r.endContainer, r.endOffset);
    if (e > s && wrapRange(s, e)) { sel.removeAllRanges(); phase = "toolbar"; openMenu = null; render(); pop.classList.add("is-open"); position("top"); }
  }, 12));
  editor.addEventListener("input", () => { docVersion++; });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && phase !== "closed") closeAll();
    else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !e.shiftKey && undoStack.length) { e.preventDefault(); undo(); }
  });

  function initPreset(name) {
    closeAll(); editor.innerHTML = baseHTML; undoStack = [];
    const main = editor.querySelector("[data-ft-demo-sentence]");
    const shortEl = editor.querySelector("[data-ft-short-phrase]");
    if (name === "inline-preview") { selectEl(main); runRewrite("shorten", 0, { delay: 0, pres: "inline" }); }
    else if (name === "anchored-preview") { selectEl(shortEl); runRewrite("shorten", 0, { delay: 0, pres: "anchored" }); }
    else if (name === "undo") { selectEl(main); runRewrite("shorten", 0, { delay: 0, pres: "inline" }); setTimeout(apply, 20); }
    else if (name === "error") { selectEl(main); runRewrite("shorten", 0, { delay: 0, err: true }); }
    else if (name === "stale-guard") { selectEl(main); runRewrite("shorten", 0, { delay: 140 }); setTimeout(() => { docVersion++; }, 50); }
    else { selectEl(main); }
  }
  document.querySelector("[data-ft-reset]").addEventListener("click", () => initPreset(INIT_STATE));
  const tBtn = document.querySelector("[data-ft-theme-btn]");
  let dark = false;
  tBtn.addEventListener("click", () => { dark = !dark; wrap.classList.toggle("is-dark", dark); document.body.classList.toggle("is-dark", dark); tBtn.textContent = dark ? "Light Theme" : "Dark Theme"; });
  requestAnimationFrame(() => initPreset(INIT_STATE));
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const isGallery = Boolean(container.classList && container.classList.contains("ml-comp-stage"));
      const baseHTML = isGallery ? GALLERY_HTML : PREVIEW_HTML;

      const stateParams = {
        previewMode: String(ctx.params.previewMode || "auto"),
        demoState: String(ctx.params.demoState || "toolbar"),
        morphDuration: clamp(numOr(ctx.params.morphDuration, 200), 120, 320),
        asyncDelay: clamp(numOr(ctx.params.asyncDelay, 440), 120, 1400),
        easing: String(ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)")
      };

      container.innerHTML = `
        <div class="ft-scope ${isGallery ? "is-gallery" : "is-preview"}">
          <section class="ft-editor-card" aria-label="Floating Toolbar 交互预览">
            <header class="ft-editor-top">
              <span class="ft-doc-meta">
                <span class="ft-doc-dot" aria-hidden="true"></span>
                <span>${isGallery ? "v2.4 更新草稿" : "AI 文本二次编辑"}</span>
              </span>
              <span class="ft-doc-hint">${isGallery ? "点击精简或拖选文字" : "拖选任意文字 · 短句锚定 / 长句行内展开"}</span>
            </header>
            <div class="ft-editor-canvas" data-ft-canvas>
              <div class="ft-editable" data-ft-editor contenteditable="true" spellcheck="false" aria-label="可编辑 AI 草稿正文">${baseHTML}</div>
            </div>
          </section>
        </div>
      `;

      const canvasEl = container.querySelector("[data-ft-canvas]");
      const editorEl = container.querySelector("[data-ft-editor]");
      let presetTimer = null;

      function clearPresetTimer() {
        if (presetTimer) {
          ctx.clearTimeout(presetTimer);
          presetTimer = null;
        }
      }

      const toolbar = createFloatingToolbar({
        canvasEl,
        editorEl,
        previewMode: stateParams.previewMode,
        morphDuration: stateParams.morphDuration,
        asyncDelay: stateParams.asyncDelay,
        easing: stateParams.easing,
        dismissOnOutsideClick: !isGallery,
        isReducedMotion: () => ctx.isReducedMotion(),
        onStateChange(snap) {
          ctx.emitState(formatLiveSummary(snap, ""));
        }
      });

      function applyDemoState(presetName, instant) {
        clearPresetTimer();
        stateParams.demoState = presetName;
        toolbar.close(false);
        toolbar.setConfig({ simulateError: false, previewMode: stateParams.previewMode });
        editorEl.innerHTML = baseHTML;

        const mainSentence = editorEl.querySelector("[data-ft-demo-sentence]");
        const shortPhrase = editorEl.querySelector("[data-ft-short-phrase]");

        if (presetName === "toolbar") {
          toolbar.selectElement(mainSentence, { instant: Boolean(instant) });
        } else if (presetName === "inline-preview") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forcePresentation: "inline" });
        } else if (presetName === "anchored-preview") {
          toolbar.selectElement(shortPhrase || mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forcePresentation: "anchored" });
        } else if (presetName === "undo") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: true, delayOverride: 0, forcePresentation: "inline" });
          toolbar.applyPreview();
        } else if (presetName === "stale-guard") {
          toolbar.simulateStaleEdit(mainSentence);
        } else if (presetName === "error") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forceError: true });
        }
      }

      const initRaf = window.requestAnimationFrame(() => {
        applyDemoState(stateParams.demoState, true);
      });

      ctx.onCleanup(() => {
        window.cancelAnimationFrame(initRaf);
        clearPresetTimer();
        toolbar.destroy();
      });

      return {
        getStateSummary() {
          return formatLiveSummary(toolbar.getState(), "");
        },
        setParam(key, val) {
          if (key === "previewMode") {
            stateParams.previewMode = String(val || "auto");
            toolbar.setConfig({ previewMode: stateParams.previewMode });
          } else if (key === "morphDuration") {
            stateParams.morphDuration = clamp(numOr(val, 200), 120, 320);
            toolbar.setConfig({ morphDuration: stateParams.morphDuration });
          } else if (key === "asyncDelay") {
            stateParams.asyncDelay = clamp(numOr(val, 440), 120, 1400);
            toolbar.setConfig({ asyncDelay: stateParams.asyncDelay });
          } else if (key === "easing") {
            stateParams.easing = String(val || "cubic-bezier(0.22, 1, 0.36, 1)");
            toolbar.setConfig({ easing: stateParams.easing });
          } else if (key === "demoState") {
            applyDemoState(String(val || "toolbar"), false);
          }
        },
        reset() {
          applyDemoState(stateParams.demoState, false);
        },
        destroy() {
          window.cancelAnimationFrame(initRaf);
          clearPresetTimer();
          toolbar.destroy();
        }
      };
    },
    mountContext(container, ctx) {
      const stateParams = {
        previewMode: String(ctx.params.previewMode || "auto"),
        demoState: String(ctx.params.demoState || "toolbar"),
        morphDuration: clamp(numOr(ctx.params.morphDuration, 200), 120, 320),
        asyncDelay: clamp(numOr(ctx.params.asyncDelay, 440), 120, 1400),
        easing: String(ctx.params.easing || "cubic-bezier(0.22, 1, 0.36, 1)")
      };

      container.innerHTML = `
        <div class="ft-scope is-context">
          <section class="ft-editor-card" aria-label="AI 生成内容二次编辑场景">
            <header class="ft-editor-top">
              <div class="ft-doc-meta">
                <span class="ft-doc-dot" aria-hidden="true"></span>
                <span>v2.4 多端同步更新公告</span>
              </div>
              <span class="ft-doc-hint">拖选任意句子即可局部改写 · ⌘Z 撤销</span>
            </header>
            <div class="ft-editor-canvas" data-ft-ctx-canvas>
              <div class="ft-doc-eyebrow">AI 生成草稿 · 可直接选中文字进行二次编辑</div>
              <h2 class="ft-doc-h1">面向全部工作区的 v2.4 多端同步更新</h2>
              <div class="ft-editable" data-ft-ctx-editor contenteditable="true" spellcheck="false" aria-label="AI 生成的公告正文">${CONTEXT_HTML}</div>
            </div>
          </section>
        </div>
      `;

      const canvasEl = container.querySelector("[data-ft-ctx-canvas]");
      const editorEl = container.querySelector("[data-ft-ctx-editor]");

      const toolbar = createFloatingToolbar({
        canvasEl,
        editorEl,
        previewMode: stateParams.previewMode,
        morphDuration: stateParams.morphDuration,
        asyncDelay: stateParams.asyncDelay,
        easing: stateParams.easing,
        dismissOnOutsideClick: true,
        isReducedMotion: () => ctx.isReducedMotion(),
        onStateChange(snap) {
          ctx.emitState(formatLiveSummary(snap, "In Context"));
        }
      });

      function applyDemoState(presetName, instant) {
        stateParams.demoState = presetName;
        toolbar.close(false);
        toolbar.setConfig({ simulateError: false, previewMode: stateParams.previewMode });
        editorEl.innerHTML = CONTEXT_HTML;

        const mainSentence = editorEl.querySelector("[data-ft-demo-sentence]");
        const shortPhrase = editorEl.querySelector("[data-ft-short-phrase]");

        if (presetName === "toolbar") {
          toolbar.selectElement(mainSentence, { instant: Boolean(instant) });
        } else if (presetName === "inline-preview") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forcePresentation: "inline" });
        } else if (presetName === "anchored-preview") {
          toolbar.selectElement(shortPhrase || mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forcePresentation: "anchored" });
        } else if (presetName === "undo") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: true, delayOverride: 0, forcePresentation: "inline" });
          toolbar.applyPreview();
        } else if (presetName === "stale-guard") {
          toolbar.simulateStaleEdit(mainSentence);
        } else if (presetName === "error") {
          toolbar.selectElement(mainSentence, { instant: true });
          toolbar.triggerRewrite("shorten", 0, { instant: Boolean(instant), delayOverride: 0, forceError: true });
        }
      }

      const initRaf = window.requestAnimationFrame(() => {
        applyDemoState(stateParams.demoState, true);
      });

      ctx.onCleanup(() => {
        window.cancelAnimationFrame(initRaf);
        toolbar.destroy();
      });

      return {
        getStateSummary() {
          return formatLiveSummary(toolbar.getState(), "In Context");
        },
        setParam(key, val) {
          if (key === "previewMode") {
            stateParams.previewMode = String(val || "auto");
            toolbar.setConfig({ previewMode: stateParams.previewMode });
          } else if (key === "morphDuration") {
            stateParams.morphDuration = clamp(numOr(val, 200), 120, 320);
            toolbar.setConfig({ morphDuration: stateParams.morphDuration });
          } else if (key === "asyncDelay") {
            stateParams.asyncDelay = clamp(numOr(val, 440), 120, 1400);
            toolbar.setConfig({ asyncDelay: stateParams.asyncDelay });
          } else if (key === "easing") {
            stateParams.easing = String(val || "cubic-bezier(0.22, 1, 0.36, 1)");
            toolbar.setConfig({ easing: stateParams.easing });
          } else if (key === "demoState") {
            applyDemoState(String(val || "toolbar"), false);
          }
        },
        reset() {
          applyDemoState(stateParams.demoState, false);
        },
        destroy() {
          window.cancelAnimationFrame(initRaf);
          toolbar.destroy();
        }
      };
    }
  });
})();
