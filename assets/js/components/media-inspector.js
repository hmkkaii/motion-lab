/*
 * Motion Lab — Media Inspector (Formal Production Component 22 of 23)
 * Independent cross-media catalog inspector (Image / Video / Interactive Demo / Skill Doc)
 * with lighter editorial backdrop, adaptive natural-size preview, Visitor-first progressive
 * sidebar (collapsed technical attributes; Manager fields isolated to role="manager"),
 * CSP-hardened iframe sandbox, Blob-cached seekable video, keyboard stepping, and exact
 * viewport & focus restoration on close.
 *
 * Host contract:
 *   window.MotionLabMediaInspector.create(config)
 */
(function (global) {
  "use strict";

  const ICONS = {
    close: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
    prev: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3.5L5.5 8l4.5 4.5"/></svg>',
    next: '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
    play: '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4.5 3.2L12.8 8l-8.3 4.8V3.2z"/></svg>',
    pause: '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3.2" width="3" height="9.6" rx="0.8"/><rect x="9" y="3.2" width="3" height="9.6" rx="0.8"/></svg>',
    ext: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5H3.5v9h9v-3M9.5 3.5h3v3M7 9l5.5-5.5"/></svg>',
    bookmark: '<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 3.8h9a1 1 0 0 1 1 1v11.7l-5.5-3.4-5.5 3.4V4.8a1 1 0 0 1 1-1Z"/></svg>',
    bookmarkFill: '<svg width="13" height="13" viewBox="0 0 20 20" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 3.8h9a1 1 0 0 1 1 1v11.7l-5.5-3.4-5.5 3.4V4.8a1 1 0 0 1 1-1Z"/></svg>'
  };

  const FALLBACK_CSP =
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';";

  const ALLOWED_SANDBOX_TOKENS = new Set(["allow-scripts", "allow-forms"]);
  const DEFAULT_SANDBOX_TOKENS = "allow-scripts";
  let instanceSeq = 0;

  function sanitizeSandboxTokens(raw) {
    if (global.MotionLabArtifactPreview && typeof global.MotionLabArtifactPreview.sanitizeSandboxTokens === "function") {
      return global.MotionLabArtifactPreview.sanitizeSandboxTokens(raw);
    }
    if (raw == null) return DEFAULT_SANDBOX_TOKENS;
    const str = Array.isArray(raw) ? raw.join(" ") : String(raw);
    const trimmed = str.trim();
    if (!trimmed) return DEFAULT_SANDBOX_TOKENS;
    const seen = new Set();
    const kept = [];
    trimmed.split(/\s+/).forEach((tok) => {
      const normalized = tok.toLowerCase();
      if (ALLOWED_SANDBOX_TOKENS.has(normalized) && !seen.has(normalized)) {
        seen.add(normalized);
        kept.push(normalized);
      }
    });
    return kept.length ? kept.join(" ") : DEFAULT_SANDBOX_TOKENS;
  }

  function sanitizeCssColor(hex) {
    const val = String(hex == null ? "" : hex).trim();
    if (/^(?:#[0-9a-fA-F]{3,8}|(?:rgb|rgba|hsl|hsla)\([0-9.,%\s/]+\)|[a-zA-Z]{3,20})$/.test(val)) {
      return val;
    }
    return "transparent";
  }

  function sanitizeMediaUrl(url) {
    const raw = String(url == null ? "" : url).trim();
    if (!raw) return "";
    const lower = raw.replace(/[\u0000-\u001f\s]+/g, "").toLowerCase();
    if (/^(?:javascript|vbscript|file):/.test(lower)) return "";
    if (lower.startsWith("data:") && !/^data:(?:image|video)\//i.test(lower)) return "";
    return raw;
  }

  const DEFAULT_STRINGS = {
    zh: {
      close: "关闭",
      prev: "上一项",
      next: "下一项",
      tabPreview: "交互预览",
      tabCode: "源码",
      tabGuide: "使用清单",
      tabSkillSrc: "SKILL.md",
      viewportNatural: "自然尺寸",
      viewportMobile: "390px 预览",
      openFullDemo: "完整演示",
      exitFullDemo: "退出全屏",
      zoomIn: "2× 细节",
      zoomOut: "适应画布",
      play: "播放",
      pause: "暂停",
      mute: "静音",
      unmute: "取消静音",
      usageTitle: "使用方式",
      techSummary: "查看技术参数",
      mgrTitle: "资源管理",
      copySource: "复制源码",
      copyAiPrompt: "复制 AI 集成指令",
      copySkillDoc: "复制 SKILL.md",
      downloadAsset: "下载资源",
      downloadImage: "下载高清原图",
      downloadVideo: "下载视频素材",
      downloadCode: "下载源码",
      copyLink: "复制直链",
      favAdd: "收藏",
      favSaved: "已收藏",
      selectAdd: "加入批量选择",
      selectDone: "已在批量选择中",
      typeImage: "高清图片",
      typeVideo: "动效视频",
      typeDemo: "交互 Demo",
      typeSkill: "AI Skill 文档",
      metaFormat: "规格与格式",
      metaLicense: "开源协议",
      metaUpdated: "更新时间",
      metaPalette: "主色板",
      metaRuntime: "运行依赖",
      metaDuration: "时长与帧率",
      metaCompat: "适用工具",
      metaCollection: "所属合集",
      metaProtection: "归档保护",
      protectedYes: "核心示范资源（批量移除时自动保留）",
      protectedNo: "可自由整理或移除",
      toastCopiedSource: "已复制完整源码到剪贴板",
      toastCopiedAi: "已复制 AI 集成指令到剪贴板",
      toastCopiedLink: "已复制资源直链",
      toastDownload: "已开始下载 {file}",
      toastFullDemo: "已在安全隔离全屏视图中打开完整演示（按 Esc 退出）"
    },
    en: {
      close: "Close",
      prev: "Previous",
      next: "Next",
      tabPreview: "Live Preview",
      tabCode: "Source",
      tabGuide: "Checklist",
      tabSkillSrc: "SKILL.md",
      viewportNatural: "Natural Size",
      viewportMobile: "390px Mobile",
      openFullDemo: "Full Demo",
      exitFullDemo: "Exit Full Demo",
      zoomIn: "2× Inspect",
      zoomOut: "Fit Canvas",
      play: "Play",
      pause: "Pause",
      mute: "Mute",
      unmute: "Unmute",
      usageTitle: "How to Use",
      techSummary: "Technical specs",
      mgrTitle: "Management",
      copySource: "Copy Source",
      copyAiPrompt: "Copy AI Prompt",
      copySkillDoc: "Copy SKILL.md",
      downloadAsset: "Download Asset",
      downloadImage: "Download Original Image",
      downloadVideo: "Download Video Clip",
      downloadCode: "Download Code",
      copyLink: "Copy Link",
      favAdd: "Save",
      favSaved: "Saved",
      selectAdd: "Add to Selection",
      selectDone: "Selected",
      typeImage: "Studio Image",
      typeVideo: "Motion Video",
      typeDemo: "Interactive Demo",
      typeSkill: "AI Agent Skill",
      metaFormat: "Specs",
      metaLicense: "License",
      metaUpdated: "Updated",
      metaPalette: "Palette",
      metaRuntime: "Runtime",
      metaDuration: "Timing",
      metaCompat: "Works With",
      metaCollection: "Collections",
      metaProtection: "Archive Lock",
      protectedYes: "Core reference item (kept during batch removal)",
      protectedNo: "Editable and removable",
      toastCopiedSource: "Source code copied to clipboard",
      toastCopiedAi: "AI integration prompt copied",
      toastCopiedLink: "Resource link copied",
      toastDownload: "Downloading {file}",
      toastFullDemo: "Opened full demo in isolated fullscreen view (press Esc to exit)"
    }
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function defaultFmt(lang, key, vars) {
    const dict = DEFAULT_STRINGS[lang] || DEFAULT_STRINGS.zh;
    let out = dict[key] || DEFAULT_STRINGS.zh[key] || key;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        out = out.replace(new RegExp(`\\{${k}\\}`, "g"), String(vars[k]));
      });
    }
    return out;
  }

  function pickText(field, lang) {
    if (field == null) return "";
    if (typeof field === "string") return field;
    return field[lang] || field.zh || field.en || "";
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function stripUntrustedCspAndBaseRegex(raw) {
    return String(raw || "")
      .replace(/<meta\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi, (tag) =>
        /content-security-policy/i.test(tag) ? "" : tag
      )
      .replace(/<base\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi, "");
  }

  function stripCspAndBaseInRoot(root) {
    if (!root || typeof root.querySelectorAll !== "function") return;
    root.querySelectorAll("meta, base").forEach((node) => {
      const tag = node.tagName ? node.tagName.toLowerCase() : "";
      if (tag === "base") {
        node.remove();
        return;
      }
      const httpEquiv = (node.getAttribute("http-equiv") || "").trim().toLowerCase();
      if (httpEquiv === "content-security-policy" || httpEquiv === "content-security-policy-report-only") {
        node.remove();
      }
    });
    root.querySelectorAll("noscript").forEach((ns) => {
      if (ns.textContent && /content-security-policy|<base\b/i.test(ns.textContent)) {
        ns.textContent = stripUntrustedCspAndBaseRegex(ns.textContent);
      }
    });
    root.querySelectorAll("template").forEach((tpl) => {
      if (tpl.content) stripCspAndBaseInRoot(tpl.content);
    });
  }

  function enforceCsp(html) {
    if (global.MotionLabArtifactPreview && typeof global.MotionLabArtifactPreview.enforceSandboxCsp === "function") {
      return global.MotionLabArtifactPreview.enforceSandboxCsp(html);
    }
    const raw = String(html == null ? "" : html);
    const metaTag = `<meta http-equiv="Content-Security-Policy" content="${FALLBACK_CSP}" />`;

    if (typeof DOMParser === "function") {
      try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(raw, "text/html");
        if (doc && doc.documentElement) {
          let head = doc.head;
          if (!head) {
            head = doc.createElement("head");
            doc.documentElement.insertBefore(head, doc.documentElement.firstChild);
          }
          stripCspAndBaseInRoot(doc);
          const meta = doc.createElement("meta");
          meta.setAttribute("http-equiv", "Content-Security-Policy");
          meta.setAttribute("content", FALLBACK_CSP);
          head.insertBefore(doc.createTextNode("\n  "), head.firstChild);
          head.insertBefore(meta, head.firstChild);
          head.insertBefore(doc.createTextNode("\n  "), head.firstChild);
          return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
        }
      } catch (_) {
        // Fall through to regex fallback
      }
    }

    const cleaned = stripUntrustedCspAndBaseRegex(raw);
    let injected = false;
    const withHead = cleaned.replace(
      /<!--[\s\S]*?-->|(<head\b(?:"[^"]*"|'[^']*'|[^>"'])*>)/gi,
      (match, headOpen) => {
        if (headOpen && !injected) {
          injected = true;
          return `${headOpen}\n  ${metaTag}`;
        }
        return match;
      }
    );
    if (injected) return withHead;

    const withHtml = cleaned.replace(
      /<!--[\s\S]*?-->|(<html\b(?:"[^"]*"|'[^']*'|[^>"'])*>)/gi,
      (match, htmlOpen) => {
        if (htmlOpen && !injected) {
          injected = true;
          return `${htmlOpen}\n<head>\n  ${metaTag}\n</head>`;
        }
        return match;
      }
    );
    if (injected) return withHtml;

    return `<!DOCTYPE html><html><head>\n  ${metaTag}\n</head><body>${cleaned}</body></html>`;
  }

  async function copyClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (_) {}
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;left:-9999px;";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    ta.remove();
    return true;
  }

  function triggerDownloadBlobOrUrl(contentOrUrl, fileName, isRawText) {
    const a = document.createElement("a");
    let objUrl = null;
    if (isRawText) {
      objUrl = URL.createObjectURL(new Blob([contentOrUrl], { type: "text/plain;charset=utf-8" }));
      a.href = objUrl;
    } else {
      const safeHref = sanitizeMediaUrl(contentOrUrl);
      if (!safeHref) return;
      a.href = safeHref;
    }
    a.download = fileName || "resource";
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (objUrl) setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
  }

  function defaultAiPrompt(item, lang) {
    const title = pickText(item.title, lang);
    if (lang === "en") {
      return `Integrate Resource Lab asset ${item.code || ""} "${title}" (${item.mediaType}).\nLicense: ${item.license || "MIT"}\nFile: ${item.fileName || "index.html"}\nKeep accessibility, keyboard navigation, and prefers-reduced-motion compliance intact.`;
    }
    return `请将 Resource Lab 资源 ${item.code || ""}「${title}」（${item.mediaType}）集成到当前项目中。\n协议：${item.license || "MIT"} · 文件：${item.fileName || "index.html"}\n请保持原有视觉层级、键盘无障碍与 prefers-reduced-motion 降级策略。`;
  }

  function defaultUsageText(item, lang) {
    if (item.usage) return pickText(item.usage, lang);
    if (item.mediaType === "demo") {
      return lang === "en"
        ? "Interact with the component directly at natural size, open Full Demo, or copy the self-contained source / AI integration prompt."
        : "直接在左侧自然尺寸下试玩交互，可切换源码或打开完整演示，一键复制代码或 AI 集成指令。";
    }
    if (item.mediaType === "skill") {
      return lang === "en"
        ? "Copy the AI integration prompt into Cursor / Claude Code / Codex, or download SKILL.md into your local skills directory."
        : "复制 AI 集成指令直接发给编程助手，或下载 SKILL.md 放入本地技能目录复用。";
    }
    if (item.mediaType === "video") {
      return lang === "en"
        ? "Scrub the timeline or switch to 0.5× speed to inspect easing curves and timing before downloading the WebM reference."
        : "可拖拽时间轴或切换 0.5× 慢速逐帧拆解缓动节奏，支持直接下载 WebM 动效参考文件。";
    }
    return lang === "en"
      ? "Click the image or 2× Inspect to examine lighting and surface detail, then download the original high-resolution asset."
      : "点击图片或「2× 细节」查看材质与光影纹理，确认后可直接下载原尺寸高清素材。";
  }

  function create(config) {
    const cfg = config || {};
    const instanceId = ++instanceSeq;
    const titleId = `mlMiTitle-${instanceId}`;
    const fullDemoTitleId = `mlMiFullDemoTitle-${instanceId}`;
    const safeSandbox = sanitizeSandboxTokens(cfg.sandbox);

    let mountEl = cfg.mountEl || null;
    let ownsMount = false;
    if (!mountEl) {
      mountEl = document.createElement("div");
      mountEl.className = "ml-mi-root";
      mountEl.hidden = true;
      document.body.appendChild(mountEl);
      ownsMount = true;
    } else {
      mountEl.classList.add("ml-mi-root");
    }

    const appRootEl = cfg.appRootEl || null;
    const getVisibleItems = typeof cfg.getVisibleItems === "function" ? cfg.getVisibleItems : () => cfg.items || [];
    const getCardEl = typeof cfg.getCardEl === "function" ? cfg.getCardEl : () => null;
    const getLang = typeof cfg.getLang === "function" ? cfg.getLang : () => cfg.lang || "zh";
    const getRole = typeof cfg.getRole === "function" ? cfg.getRole : () => cfg.role || "visitor";
    const t = typeof cfg.t === "function" ? cfg.t : defaultFmt;
    const isSelected = typeof cfg.isSelected === "function" ? cfg.isSelected : () => false;

    const videoBlobCache = new Map(); // srcUrl -> Promise<string>
    const videoBlobUrls = new Map(); // srcUrl -> blobUrl
    const activeTimers = new Set();
    const activeRafs = new Set();

    let destroyed = false;
    let openId = null;
    let openedId = null;
    let savedScrollY = 0;
    let activeTab = "preview"; // "preview" | "code"
    let demoViewport = "natural"; // "natural" | "mobile"
    let imageZoomed = false;
    let videoSlow = false;
    let techExpanded = false;
    let activeVideoEl = null;
    let fullDemoEl = null;
    let fullDemoReturnFocusEl = null;

    function trackTimeout(fn, ms) {
      const id = window.setTimeout(() => {
        activeTimers.delete(id);
        if (!destroyed) fn();
      }, ms);
      activeTimers.add(id);
      return id;
    }

    function trackRaf(fn) {
      const id = window.requestAnimationFrame((ts) => {
        activeRafs.delete(id);
        if (!destroyed) fn(ts);
      });
      activeRafs.add(id);
      return id;
    }

    function clearVideoBlobCache() {
      videoBlobUrls.forEach((blobUrl) => {
        try { URL.revokeObjectURL(blobUrl); } catch (_) {}
      });
      videoBlobUrls.clear();
      videoBlobCache.clear();
    }

    function resolveSeekableVideoUrl(url) {
      const safeUrl = sanitizeMediaUrl(url);
      if (!safeUrl || destroyed) return Promise.resolve("");
      if (videoBlobCache.has(safeUrl)) return videoBlobCache.get(safeUrl);
      const p = fetch(safeUrl)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.blob();
        })
        .then((blob) => {
          if (destroyed) return "";
          const blobUrl = URL.createObjectURL(blob);
          if (videoBlobUrls.size >= 16) {
            const oldestKey = videoBlobUrls.keys().next().value;
            if (oldestKey !== undefined && oldestKey !== safeUrl) {
              const oldestBlobUrl = videoBlobUrls.get(oldestKey);
              if (!activeVideoEl || activeVideoEl.src !== oldestBlobUrl) {
                try { URL.revokeObjectURL(oldestBlobUrl); } catch (_) {}
                videoBlobUrls.delete(oldestKey);
                videoBlobCache.delete(oldestKey);
              }
            }
          }
          videoBlobUrls.set(safeUrl, blobUrl);
          return blobUrl;
        })
        .catch(() => (destroyed ? "" : safeUrl));
      videoBlobCache.set(safeUrl, p);
      return p;
    }

    function closeFullDemo(restoreFocus) {
      if (!fullDemoEl) return false;
      fullDemoEl.remove();
      fullDemoEl = null;
      const backdropEl = mountEl.querySelector("[data-mi-bg]");
      if (backdropEl) {
        backdropEl.removeAttribute("aria-hidden");
        backdropEl.inert = false;
      }
      if (restoreFocus && !destroyed && fullDemoReturnFocusEl && fullDemoReturnFocusEl.isConnected) {
        fullDemoReturnFocusEl.focus({ preventScroll: true });
      }
      fullDemoReturnFocusEl = null;
      return true;
    }

    function openFullDemo(item, triggerEl) {
      if (destroyed) return;
      closeFullDemo(false);
      const lang = getLang();
      const title = pickText(item.title, lang);
      const htmlStr = typeof item.demoHtml === "function" ? item.demoHtml() : item.sourceCode || "";
      const hardenedHtml = enforceCsp(htmlStr);

      fullDemoReturnFocusEl = triggerEl || mountEl.querySelector("[data-mi-fulldemo]") || document.activeElement;

      const overlay = document.createElement("div");
      overlay.className = "ml-mi-fulldemo-overlay";
      overlay.setAttribute("data-mi-fulldemo-overlay", "");
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", fullDemoTitleId);
      overlay.tabIndex = -1;
      overlay.style.cssText =
        "position:fixed;inset:0;z-index:96;display:flex;flex-direction:column;background:var(--ml-color-surface,var(--uiw-bg,#ffffff));color:var(--ml-color-text,var(--ml-ink,#14171f));font-family:var(--ml-font-sans,system-ui,sans-serif);";

      const bar = document.createElement("header");
      bar.className = "ml-mi-fulldemo-bar";
      bar.style.cssText =
        "height:48px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--ml-color-border,var(--uiw-border,rgba(15,23,42,0.12)));background:var(--ml-color-surface,var(--uiw-bg,#ffffff));flex-shrink:0;";

      const titleGroup = document.createElement("div");
      titleGroup.style.cssText = "display:flex;align-items:center;gap:10px;min-width:0;";

      const heading = document.createElement("h2");
      heading.id = fullDemoTitleId;
      heading.textContent = title;
      heading.style.cssText =
        "margin:0;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";

      const badge = document.createElement("span");
      badge.className = "ml-mi-stage-meta";
      badge.textContent = `sandbox="${safeSandbox}"`;
      badge.style.cssText = "flex-shrink:0;";

      titleGroup.append(heading, badge);

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "ml-mi-tool-btn";
      closeBtn.setAttribute("data-mi-fulldemo-close", "");
      closeBtn.setAttribute("aria-label", `${t(lang, "exitFullDemo")} (Esc)`);
      closeBtn.title = `${t(lang, "exitFullDemo")} (Esc)`;
      closeBtn.innerHTML = ICONS.close;
      const closeLabel = document.createElement("span");
      closeLabel.textContent = t(lang, "exitFullDemo");
      closeBtn.appendChild(closeLabel);
      closeBtn.addEventListener("click", () => closeFullDemo(true));

      bar.append(titleGroup, closeBtn);

      const iframe = document.createElement("iframe");
      iframe.className = "ml-mi-fulldemo-iframe";
      iframe.setAttribute("data-mi-fulldemo-iframe", "");
      iframe.setAttribute("sandbox", safeSandbox);
      iframe.setAttribute("referrerpolicy", "no-referrer");
      iframe.title = `${title} — ${t(lang, "openFullDemo")}`;
      iframe.style.cssText = "flex:1;width:100%;height:100%;border:0;background:#ffffff;display:block;";
      iframe.srcdoc = hardenedHtml;

      overlay.append(bar, iframe);

      const backdropEl = mountEl.querySelector("[data-mi-bg]");
      if (backdropEl) {
        backdropEl.setAttribute("aria-hidden", "true");
        backdropEl.inert = true;
      }

      mountEl.appendChild(overlay);
      fullDemoEl = overlay;
      closeBtn.focus({ preventScroll: true });

      if (typeof cfg.onToast === "function") cfg.onToast(t(lang, "toastFullDemo"));
    }

    function lockBodyScroll() {
      savedScrollY = window.scrollY;
      const scrollbarW = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.overflow = "hidden";
      if (scrollbarW > 0) document.body.style.paddingRight = `${scrollbarW}px`;
      if (appRootEl) {
        appRootEl.setAttribute("aria-hidden", "true");
        appRootEl.inert = true;
      }
    }

    function unlockBodyScroll() {
      document.documentElement.style.overflow = "";
      document.body.style.paddingRight = "";
      if (appRootEl) {
        appRootEl.removeAttribute("aria-hidden");
        appRootEl.inert = false;
      }
    }

    function findIndexById(id) {
      const list = getVisibleItems();
      return { list, index: list.findIndex((it) => it.id === id) };
    }

    function runEnterFlip(sourceRect) {
      if (!sourceRect || reducedMotion()) return;
      const target = mountEl.querySelector("[data-mi-media-wrap]");
      if (!target) return;
      const targetRect = target.getBoundingClientRect();
      if (!targetRect.width || !targetRect.height) return;
      const sx = sourceRect.width / targetRect.width;
      const sy = sourceRect.height / targetRect.height;
      const scale = Math.max(0.32, Math.min(1.08, Math.min(sx, sy)));
      const dx = sourceRect.left - targetRect.left + (sourceRect.width - targetRect.width * scale) / 2;
      const dy = sourceRect.top - targetRect.top + (sourceRect.height - targetRect.height * scale) / 2;
      target.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0) scale(${scale})`, opacity: 0.72 },
          { transform: "translate3d(0px, 0px, 0) scale(1)", opacity: 1 }
        ],
        { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }

    function buildTechRows(item, lang) {
      const rows = [];
      if (item.mediaType === "image") {
        rows.push([t(lang, "metaFormat"), pickText(item.specs, lang)]);
        if (item.palette && item.palette.length) {
          rows.push([
            t(lang, "metaPalette"),
            `<span class="ml-mi-palette">${item.palette
              .map((hex) => `<span class="ml-mi-swatch" style="background:${esc(sanitizeCssColor(hex))}" title="${esc(hex)}"></span>`)
              .join("")}</span>`,
            true
          ]);
        }
        rows.push([t(lang, "metaLicense"), item.license || "CC0"]);
        rows.push([t(lang, "metaUpdated"), item.updatedAt || "—"]);
      } else if (item.mediaType === "video") {
        rows.push([t(lang, "metaDuration"), pickText(item.specs, lang)]);
        rows.push([t(lang, "metaLicense"), item.license || "MIT"]);
        rows.push([t(lang, "metaUpdated"), item.updatedAt || "—"]);
      } else if (item.mediaType === "skill") {
        rows.push([t(lang, "metaCompat"), lang === "en" ? "Claude Code · Cursor · Codex · Antigravity" : "Claude Code · Cursor · Codex · Antigravity"]);
        rows.push([t(lang, "metaFormat"), pickText(item.specs, lang)]);
        rows.push([t(lang, "metaLicense"), item.license || "MIT"]);
        rows.push([t(lang, "metaUpdated"), item.updatedAt || "—"]);
      } else {
        rows.push([t(lang, "metaRuntime"), pickText(item.specs, lang)]);
        rows.push([t(lang, "metaLicense"), item.license || "MIT"]);
        rows.push([t(lang, "metaUpdated"), item.updatedAt || "—"]);
      }
      return rows;
    }

    function render(item, index, total, sourceRect) {
      const lang = getLang();
      const role = getRole();
      const isManager = role === "manager";
      const title = pickText(item.title, lang);
      const summary = pickText(item.summary, lang);
      const usage = defaultUsageText(item, lang);
      const selected = isSelected(item.id);
      const typeLabelMap = {
        image: t(lang, "typeImage"),
        video: t(lang, "typeVideo"),
        demo: t(lang, "typeDemo"),
        skill: t(lang, "typeSkill")
      };

      let barLeft = "";
      let barRight = "";
      let canvasClass = "ml-mi-canvas";
      let stageHtml = "";

      if (item.mediaType === "demo") {
        canvasClass += demoViewport === "mobile" && activeTab === "preview" ? " is-demo-mobile" : " is-edge-to-edge";
        barLeft = `
          <div class="ml-mi-tabs" role="tablist">
            <button type="button" role="tab" class="ml-mi-tab ${activeTab === "preview" ? "is-active" : ""}" aria-selected="${activeTab === "preview"}" data-mi-tab="preview">${esc(t(lang, "tabPreview"))}</button>
            <button type="button" role="tab" class="ml-mi-tab ${activeTab === "code" ? "is-active" : ""}" aria-selected="${activeTab === "code"}" data-mi-tab="code">${esc(t(lang, "tabCode"))}</button>
          </div>`;
        barRight = `
          ${
            activeTab === "preview"
              ? `<button type="button" class="ml-mi-tool-btn ${demoViewport === "natural" ? "is-active" : ""}" data-mi-vp="natural">${esc(t(lang, "viewportNatural"))}</button>
                 <button type="button" class="ml-mi-tool-btn ${demoViewport === "mobile" ? "is-active" : ""}" data-mi-vp="mobile">${esc(t(lang, "viewportMobile"))}</button>`
              : `<span class="ml-mi-stage-meta">${esc(item.fileName || "")}</span>`
          }
          <button type="button" class="ml-mi-tool-btn" data-mi-fulldemo>${esc(t(lang, "openFullDemo"))} ${ICONS.ext}</button>
        `;
        if (activeTab === "preview") {
          const htmlStr = typeof item.demoHtml === "function" ? item.demoHtml() : item.sourceCode || "";
          stageHtml = `<iframe class="ml-mi-iframe ${demoViewport === "mobile" ? "is-mobile-frame" : ""}" sandbox="${esc(safeSandbox)}" referrerpolicy="no-referrer" title="${esc(title)}" srcdoc="${esc(enforceCsp(htmlStr))}"></iframe>`;
        } else {
          stageHtml = `<div class="ml-mi-code-wrap"><pre class="ml-mi-code"><code>${esc(item.sourceCode || "")}</code></pre></div>`;
        }
      } else if (item.mediaType === "skill") {
        canvasClass += " is-edge-to-edge";
        barLeft = `
          <div class="ml-mi-tabs" role="tablist">
            <button type="button" role="tab" class="ml-mi-tab ${activeTab === "preview" ? "is-active" : ""}" aria-selected="${activeTab === "preview"}" data-mi-tab="preview">${esc(t(lang, "tabGuide"))}</button>
            <button type="button" role="tab" class="ml-mi-tab ${activeTab === "code" ? "is-active" : ""}" aria-selected="${activeTab === "code"}" data-mi-tab="code">${esc(t(lang, "tabSkillSrc"))}</button>
          </div>`;
        barRight = `<span class="ml-mi-stage-meta">${esc(item.fileName || "SKILL.md")}</span>`;
        if (activeTab === "preview") {
          const steps = (item.skillSteps && (item.skillSteps[lang] || item.skillSteps.zh)) || [
            lang === "en" ? "Verify primary visual hierarchy and focal contrast above the fold." : "核查首屏核心卖点、价格层级与视觉焦点清晰度。",
            lang === "en" ? "Check SKU / filter state clarity without dimming product media." : "核查规格/筛选状态反馈清晰，避免将素材主图整体压灰。",
            lang === "en" ? "Confirm mobile 44px touch targets and rollback safety on actions." : "核查移动端 44px 触控热区与关键操作的可回退保护。"
          ];
          stageHtml = `
            <div class="ml-mi-skill-sheet">
              <div>
                <div class="ml-mi-skill-kicker">Agent Skill · ${esc(item.fileName || "SKILL.md")}</div>
                <h3 class="ml-mi-skill-h">${esc(title)}</h3>
              </div>
              <div class="ml-mi-skill-steps">
                ${steps
                  .map(
                    (st, i) => `
                  <label class="ml-mi-skill-step">
                    <input type="checkbox" ${i === 0 ? "checked" : ""} data-mi-skill-chk />
                    <span>${esc(st)}</span>
                  </label>`
                  )
                  .join("")}
              </div>
              <div class="ml-mi-skill-prompt">${esc(item.aiPrompt ? pickText(item.aiPrompt, lang) : defaultAiPrompt(item, lang))}</div>
            </div>`;
        } else {
          stageHtml = `<div class="ml-mi-code-wrap"><pre class="ml-mi-code"><code>${esc(item.sourceCode || "")}</code></pre></div>`;
        }
      } else if (item.mediaType === "video") {
        barLeft = `<span class="ml-mi-stage-meta">${esc(typeLabelMap.video)} · ${esc(pickText(item.specs, lang))}</span>`;
        barRight = `<button type="button" class="ml-mi-tool-btn ${videoSlow ? "is-active" : ""}" data-mi-speed>${videoSlow ? "0.5×" : "1.0×"}</button>`;
        stageHtml = `
          <div class="ml-mi-video-shell">
            <video class="ml-mi-video" data-mi-video poster="${esc(sanitizeMediaUrl(item.thumb))}" playsinline loop muted autoplay></video>
            <div class="ml-mi-video-bar">
              <button type="button" class="ml-mi-vbtn" data-mi-play aria-label="${esc(t(lang, "pause"))}">${ICONS.pause}</button>
              <input type="range" class="ml-mi-vrange" data-mi-seek min="0" max="100" step="0.5" value="0" aria-label="Timeline" />
              <span class="ml-mi-vtime" data-mi-time>00:00 / ${esc(item.duration || "00:03")}</span>
              <button type="button" class="ml-mi-vbtn" data-mi-mute>${esc(t(lang, "unmute"))}</button>
            </div>
          </div>`;
      } else {
        if (imageZoomed) canvasClass += " is-zoomed-stage";
        barLeft = `<span class="ml-mi-stage-meta">${esc(typeLabelMap.image)} · ${esc(pickText(item.specs, lang))}</span>`;
        barRight = `<button type="button" class="ml-mi-tool-btn ${imageZoomed ? "is-active" : ""}" data-mi-zoom>${esc(imageZoomed ? t(lang, "zoomOut") : t(lang, "zoomIn"))}</button>`;
        stageHtml = `<img class="ml-mi-img ${imageZoomed ? "is-zoomed" : ""}" data-mi-img src="${esc(sanitizeMediaUrl(item.imageSrc || item.thumb))}" alt="${esc(title)}" />`;
      }

      // Role & Media-Type Tailored Acquire Buttons
      let primaryBtnHtml = "";
      let secondaryRowHtml = "";
      const favBtn = `
        <button type="button" class="ml-mi-btn" data-mi-fav aria-pressed="${Boolean(item.favorite)}">
          ${item.favorite ? ICONS.bookmarkFill : ICONS.bookmark}
          <span>${esc(item.favorite ? t(lang, "favSaved") : t(lang, "favAdd"))}</span>
        </button>`;

      if (item.mediaType === "demo") {
        primaryBtnHtml = `<button type="button" class="ml-mi-btn is-primary" data-mi-act="copy-source">${esc(t(lang, "copySource"))}</button>`;
        secondaryRowHtml = `
          <button type="button" class="ml-mi-btn" data-mi-act="copy-ai">${esc(t(lang, "copyAiPrompt"))}</button>
          <div class="ml-mi-btn-row">
            <button type="button" class="ml-mi-btn" data-mi-act="download">${esc(t(lang, "downloadCode"))}</button>
            ${favBtn}
          </div>`;
      } else if (item.mediaType === "skill") {
        primaryBtnHtml = `<button type="button" class="ml-mi-btn is-primary" data-mi-act="copy-ai">${esc(t(lang, "copyAiPrompt"))}</button>`;
        secondaryRowHtml = `
          <button type="button" class="ml-mi-btn" data-mi-act="copy-source">${esc(t(lang, "copySkillDoc"))}</button>
          <div class="ml-mi-btn-row">
            <button type="button" class="ml-mi-btn" data-mi-act="download">${esc(t(lang, "downloadAsset"))}</button>
            ${favBtn}
          </div>`;
      } else if (item.mediaType === "video") {
        primaryBtnHtml = `<button type="button" class="ml-mi-btn is-primary" data-mi-act="download">${esc(t(lang, "downloadVideo"))}</button>`;
        secondaryRowHtml = `
          <button type="button" class="ml-mi-btn" data-mi-act="copy-ai">${esc(t(lang, "copyAiPrompt"))}</button>
          <div class="ml-mi-btn-row">
            <button type="button" class="ml-mi-btn" data-mi-act="copy-link">${esc(t(lang, "copyLink"))}</button>
            ${favBtn}
          </div>`;
      } else {
        primaryBtnHtml = `<button type="button" class="ml-mi-btn is-primary" data-mi-act="download">${esc(t(lang, "downloadImage"))}</button>`;
        secondaryRowHtml = `
          <div class="ml-mi-btn-row">
            <button type="button" class="ml-mi-btn" data-mi-act="copy-link">${esc(t(lang, "copyLink"))}</button>
            ${favBtn}
          </div>`;
      }

      const techRows = buildTechRows(item, lang);
      const managerSectionHtml = isManager
        ? `
          <div class="ml-mi-mgr" data-mi-mgr-section>
            <div class="ml-mi-section-label">${esc(t(lang, "mgrTitle"))}</div>
            <dl class="ml-mi-dl" style="margin-top:0">
              <div class="ml-mi-dl-row">
                <dt>${esc(t(lang, "metaCollection"))}</dt>
                <dd>${esc(item.collections && item.collections.length ? item.collections.join(" · ") : "—")}</dd>
              </div>
              <div class="ml-mi-dl-row">
                <dt>${esc(t(lang, "metaProtection"))}</dt>
                <dd>${esc(item.protected ? t(lang, "protectedYes") : t(lang, "protectedNo"))}</dd>
              </div>
            </dl>
            <button type="button" class="ml-mi-btn" data-mi-select aria-pressed="${selected}">${esc(
              selected ? t(lang, "selectDone") : t(lang, "selectAdd")
            )}</button>
          </div>`
        : "";

      closeFullDemo(false);
      mountEl.hidden = false;
      mountEl.innerHTML = `
        <div class="ml-mi-backdrop is-open" data-mi-bg>
          <div class="ml-mi-dialog" role="dialog" aria-modal="true" aria-labelledby="${titleId}" tabindex="-1">
            <div class="ml-mi-stage-col">
              <div class="ml-mi-stage-bar">
                <div>${barLeft}</div>
                <div class="ml-mi-stage-tools">${barRight}</div>
              </div>
              <div class="${canvasClass}" data-mi-canvas>
                <div class="ml-mi-media-wrap" data-mi-media-wrap>
                  ${stageHtml}
                </div>
              </div>
            </div>

            <aside class="ml-mi-side">
              <div class="ml-mi-side-top">
                <span class="ml-mi-stage-meta">${index + 1} / ${total}</span>
                <div class="ml-mi-nav">
                  <button type="button" class="ml-mi-icon-btn" data-mi-prev title="${esc(t(lang, "prev"))} (←)" aria-label="${esc(t(lang, "prev"))}" ${total <= 1 ? "disabled" : ""}>${ICONS.prev}</button>
                  <button type="button" class="ml-mi-icon-btn" data-mi-next title="${esc(t(lang, "next"))} (→)" aria-label="${esc(t(lang, "next"))}" ${total <= 1 ? "disabled" : ""}>${ICONS.next}</button>
                  <button type="button" class="ml-mi-icon-btn" data-mi-close title="${esc(t(lang, "close"))} (Esc)" aria-label="${esc(t(lang, "close"))}">${ICONS.close}</button>
                </div>
              </div>

              <div class="ml-mi-side-body">
                <div>
                  <div class="ml-mi-kicker">
                    <span class="ml-mi-code-tag">${esc(item.code || "")}</span>
                    <span>·</span>
                    <span>${esc(typeLabelMap[item.mediaType] || item.mediaType)}</span>
                  </div>
                  <h2 class="ml-mi-title" id="${titleId}">${esc(title)}</h2>
                </div>

                <p class="ml-mi-summary">${esc(summary)}</p>

                <div class="ml-mi-usage">
                  <div class="ml-mi-section-label">${esc(t(lang, "usageTitle"))}</div>
                  <p class="ml-mi-usage-text">${esc(usage)}</p>
                </div>

                <div class="ml-mi-acquire">
                  ${primaryBtnHtml}
                  ${secondaryRowHtml}
                </div>

                <details class="ml-mi-details" data-mi-details ${techExpanded ? "open" : ""}>
                  <summary>${esc(t(lang, "techSummary"))}</summary>
                  <dl class="ml-mi-dl">
                    ${techRows
                      .map(([k, v, rawHtml]) => `<div class="ml-mi-dl-row"><dt>${esc(k)}</dt><dd>${rawHtml ? v : esc(v)}</dd></div>`)
                      .join("")}
                  </dl>
                </details>

                ${managerSectionHtml}
              </div>
            </aside>
          </div>
        </div>
      `;

      // Bind navigation & dismissal
      mountEl.querySelector("[data-mi-bg]")?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) close(true);
      });
      mountEl.querySelector("[data-mi-close]")?.addEventListener("click", () => close(true));
      mountEl.querySelector("[data-mi-prev]")?.addEventListener("click", () => step(-1));
      mountEl.querySelector("[data-mi-next]")?.addEventListener("click", () => step(1));

      mountEl.querySelector("[data-mi-details]")?.addEventListener("toggle", (e) => {
        techExpanded = Boolean(e.currentTarget.open);
      });

      mountEl.querySelectorAll("[data-mi-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeTab = btn.getAttribute("data-mi-tab") || "preview";
          rerenderCurrent();
        });
      });

      mountEl.querySelectorAll("[data-mi-vp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          demoViewport = btn.getAttribute("data-mi-vp") || "natural";
          rerenderCurrent();
        });
      });

      mountEl.querySelector("[data-mi-fulldemo]")?.addEventListener("click", (e) => {
        openFullDemo(item, e.currentTarget);
      });

      mountEl.querySelectorAll("[data-mi-skill-chk]").forEach((chk) => {
        const sync = () => chk.closest(".ml-mi-skill-step")?.classList.toggle("is-done", chk.checked);
        chk.addEventListener("change", sync);
        sync();
      });

      // Image 2x zoom with safe scroll centering
      const imgEl = mountEl.querySelector("[data-mi-img]");
      const canvasEl = mountEl.querySelector("[data-mi-canvas]");
      const zoomBtn = mountEl.querySelector("[data-mi-zoom]");
      const toggleZoom = () => {
        imageZoomed = !imageZoomed;
        if (imgEl) imgEl.classList.toggle("is-zoomed", imageZoomed);
        if (canvasEl) {
          canvasEl.classList.toggle("is-zoomed-stage", imageZoomed);
          if (imageZoomed) {
            trackRaf(() => {
              canvasEl.scrollTop = Math.max(0, Math.round((canvasEl.scrollHeight - canvasEl.clientHeight) / 2));
              canvasEl.scrollLeft = Math.max(0, Math.round((canvasEl.scrollWidth - canvasEl.clientWidth) / 2));
            });
          } else {
            canvasEl.scrollTop = 0;
            canvasEl.scrollLeft = 0;
          }
        }
        if (zoomBtn) {
          zoomBtn.textContent = imageZoomed ? t(lang, "zoomOut") : t(lang, "zoomIn");
          zoomBtn.classList.toggle("is-active", imageZoomed);
        }
      };
      imgEl?.addEventListener("click", toggleZoom);
      zoomBtn?.addEventListener("click", toggleZoom);

      // Blob-cached seekable video player
      activeVideoEl = mountEl.querySelector("[data-mi-video]");
      if (activeVideoEl) {
        const videoRef = activeVideoEl;
        const itemIdForVideo = item.id;
        resolveSeekableVideoUrl(item.videoSrc).then((blobUrl) => {
          if (!blobUrl || openId !== itemIdForVideo || activeVideoEl !== videoRef) return;
          if (videoRef.src !== blobUrl) {
            const prevRate = videoRef.playbackRate;
            videoRef.src = blobUrl;
            videoRef.load();
            videoRef.playbackRate = prevRate;
            videoRef.play().catch(() => {});
          }
        });
        activeVideoEl.playbackRate = videoSlow ? 0.5 : 1.0;

        const playBtn = mountEl.querySelector("[data-mi-play]");
        const seekEl = mountEl.querySelector("[data-mi-seek]");
        const timeEl = mountEl.querySelector("[data-mi-time]");
        const muteBtn = mountEl.querySelector("[data-mi-mute]");
        const speedBtn = mountEl.querySelector("[data-mi-speed]");

        const syncPlayBtn = () => {
          if (!playBtn || !activeVideoEl) return;
          playBtn.innerHTML = activeVideoEl.paused ? ICONS.play : ICONS.pause;
          playBtn.setAttribute("aria-label", activeVideoEl.paused ? t(lang, "play") : t(lang, "pause"));
        };
        const togglePlay = () => {
          if (!activeVideoEl) return;
          if (activeVideoEl.paused) activeVideoEl.play().catch(() => {});
          else activeVideoEl.pause();
        };
        activeVideoEl.addEventListener("click", togglePlay);
        playBtn?.addEventListener("click", togglePlay);
        activeVideoEl.addEventListener("play", syncPlayBtn);
        activeVideoEl.addEventListener("pause", syncPlayBtn);
        activeVideoEl.addEventListener("timeupdate", () => {
          if (!activeVideoEl) return;
          const dur = Number.isFinite(activeVideoEl.duration) && activeVideoEl.duration > 0 ? activeVideoEl.duration : 3.2;
          if (seekEl) seekEl.value = String(Math.min(100, (activeVideoEl.currentTime / dur) * 100));
          if (timeEl) timeEl.textContent = `${formatSec(activeVideoEl.currentTime)} / ${formatSec(dur)}`;
        });
        seekEl?.addEventListener("input", () => {
          if (!activeVideoEl) return;
          const dur = Number.isFinite(activeVideoEl.duration) && activeVideoEl.duration > 0 ? activeVideoEl.duration : 3.2;
          activeVideoEl.currentTime = (Number(seekEl.value) / 100) * dur;
        });
        muteBtn?.addEventListener("click", () => {
          if (!activeVideoEl) return;
          activeVideoEl.muted = !activeVideoEl.muted;
          muteBtn.textContent = activeVideoEl.muted ? t(lang, "unmute") : t(lang, "mute");
        });
        speedBtn?.addEventListener("click", () => {
          videoSlow = !videoSlow;
          if (activeVideoEl) activeVideoEl.playbackRate = videoSlow ? 0.5 : 1.0;
          speedBtn.textContent = videoSlow ? "0.5×" : "1.0×";
          speedBtn.classList.toggle("is-active", videoSlow);
        });
      }

      // Acquire actions
      mountEl.querySelectorAll("[data-mi-act]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const act = btn.getAttribute("data-mi-act");
          if (act === "copy-source") {
            await copyClipboard(item.sourceCode || "");
            if (typeof cfg.onToast === "function") cfg.onToast(t(lang, "toastCopiedSource"));
          } else if (act === "copy-ai") {
            const promptText = item.aiPrompt ? pickText(item.aiPrompt, lang) : defaultAiPrompt(item, lang);
            await copyClipboard(promptText);
            if (typeof cfg.onToast === "function") cfg.onToast(t(lang, "toastCopiedAi"));
          } else if (act === "copy-link") {
            const u = new URL(window.location.href);
            u.searchParams.set("item", item.id);
            await copyClipboard(u.toString());
            if (typeof cfg.onToast === "function") cfg.onToast(t(lang, "toastCopiedLink"));
          } else if (act === "download") {
            if (item.mediaType === "demo" || item.mediaType === "skill") {
              triggerDownloadBlobOrUrl(item.sourceCode || "", item.fileName || "resource.txt", true);
            } else {
              const href = item.mediaType === "video" ? item.videoSrc : item.imageSrc || item.thumb;
              triggerDownloadBlobOrUrl(href, item.fileName || "asset", false);
            }
            if (typeof cfg.onToast === "function") {
              cfg.onToast(t(lang, "toastDownload", { file: item.fileName || title }));
            }
          }
        });
      });

      mountEl.querySelector("[data-mi-fav]")?.addEventListener("click", () => {
        if (typeof cfg.onToggleFavorite === "function") cfg.onToggleFavorite(item.id);
        rerenderCurrent();
      });

      mountEl.querySelector("[data-mi-select]")?.addEventListener("click", () => {
        if (typeof cfg.onToggleSelect === "function") cfg.onToggleSelect(item.id);
        rerenderCurrent();
      });

      mountEl.querySelector(".ml-mi-dialog")?.focus({ preventScroll: true });
      if (sourceRect) runEnterFlip(sourceRect);
    }

    function open(id, opts) {
      const o = opts || {};
      const { list, index } = findIndexById(id);
      if (index < 0) return false;
      const wasClosed = !openId;
      let sourceRect = null;
      if (wasClosed) {
        const cardEl = getCardEl(id);
        const mediaEl = cardEl && (cardEl.querySelector(".rw-card-media") || cardEl);
        if (mediaEl) sourceRect = mediaEl.getBoundingClientRect();
        lockBodyScroll();
        openedId = id;
      }
      openId = id;
      activeTab = "preview";
      demoViewport = "natural";
      imageZoomed = false;
      videoSlow = false;
      techExpanded = false;
      render(list[index], index, list.length, sourceRect);
      if (!o.fromPopState && typeof cfg.onItemUrlSync === "function") {
        cfg.onItemUrlSync(id, wasClosed);
      }
      if (typeof cfg.onOpenChange === "function") cfg.onOpenChange(true, id);
      return true;
    }

    function step(delta) {
      if (!openId) return;
      const { list, index } = findIndexById(openId);
      if (index < 0 || list.length <= 1) return;
      const nextIdx = (index + delta + list.length) % list.length;
      openId = list[nextIdx].id;
      activeTab = "preview";
      demoViewport = "natural";
      imageZoomed = false;
      render(list[nextIdx], nextIdx, list.length, null);
      if (typeof cfg.onItemUrlSync === "function") cfg.onItemUrlSync(openId, false);
    }

    function rerenderCurrent() {
      if (!openId) return;
      const { list, index } = findIndexById(openId);
      if (index < 0) {
        close(false);
        return;
      }
      render(list[index], index, list.length, null);
    }

    function close(syncHistory = true) {
      if (!openId) return;
      const closingId = openId;
      const sameItem = closingId === openedId;

      if (activeVideoEl) {
        try { activeVideoEl.pause(); } catch (_) {}
        activeVideoEl = null;
      }

      closeFullDemo(false);
      openId = null;
      mountEl.hidden = true;
      mountEl.innerHTML = "";
      unlockBodyScroll();

      window.scrollTo(0, savedScrollY);
      const targetCard = getCardEl(closingId);
      if (targetCard && !destroyed) {
        if (!sameItem) {
          const rect = targetCard.getBoundingClientRect();
          const safeTop = 96;
          const safeBottom = window.innerHeight - 96;
          if (rect.top < safeTop || rect.bottom > safeBottom) {
            targetCard.scrollIntoView({
              behavior: reducedMotion() ? "auto" : "smooth",
              block: "center"
            });
          }
        }
        targetCard.focus({ preventScroll: true });
        targetCard.classList.remove("is-arrival");
        void targetCard.offsetWidth;
        targetCard.classList.add("is-arrival");
        trackTimeout(() => targetCard.classList.remove("is-arrival"), 1150);
      }

      if (syncHistory && typeof cfg.onItemUrlSync === "function") {
        cfg.onItemUrlSync("", true);
      }
      if (typeof cfg.onOpenChange === "function") cfg.onOpenChange(false, closingId);
    }

    function onDocKeyDown(e) {
      if (!openId) return;
      if (fullDemoEl) {
        if (e.key === "Escape") {
          e.preventDefault();
          closeFullDemo(true);
          return;
        }
        if (e.key === "Tab") {
          const focusables = Array.from(
            fullDemoEl.querySelectorAll('button:not(:disabled), iframe, [tabindex]:not([tabindex="-1"])')
          );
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
        return;
      }

      const tag = (e.target && e.target.tagName) || "";
      const isInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
        return;
      }
      if (isInput) return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        step(-1);
      } else if (e.key === " " && activeVideoEl) {
        e.preventDefault();
        if (activeVideoEl.paused) activeVideoEl.play().catch(() => {});
        else activeVideoEl.pause();
      } else if (e.key === "Tab") {
        const dialog = mountEl.querySelector(".ml-mi-dialog");
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), summary, [tabindex]:not([tabindex="-1"])')
        );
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

    document.addEventListener("keydown", onDocKeyDown);

    return {
      open,
      close,
      step,
      isOpen: () => Boolean(openId),
      getOpenId: () => openId,
      refresh: rerenderCurrent,
      destroy() {
        destroyed = true;
        closeFullDemo(false);
        document.removeEventListener("keydown", onDocKeyDown);
        activeTimers.forEach((id) => window.clearTimeout(id));
        activeTimers.clear();
        activeRafs.forEach((id) => window.cancelAnimationFrame(id));
        activeRafs.clear();
        if (openId) close(false);
        clearVideoBlobCache();
        if (ownsMount && mountEl && mountEl.parentNode) mountEl.parentNode.removeChild(mountEl);
        else if (mountEl) mountEl.innerHTML = "";
      }
    };
  }

  global.MotionLabMediaInspector = { create, enforceCsp, sanitizeSandboxTokens };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (22 of 23)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  const SAMPLE_DEMO_HTML = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"/><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f4f5f8;color:#14171f}.bar{display:inline-flex;gap:4px;padding:6px;background:#e9ecf2;border-radius:12px}button{border:0;background:transparent;padding:8px 14px;border-radius:8px;font:inherit;font-size:13px;cursor:pointer}button.on{background:#fff;font-weight:600;box-shadow:0 2px 8px rgba(15,23,42,.1)}</style></head><body><div class="bar"><button class="on">液态圆角</button><button>弹簧曲线</button><button>无障碍</button></div><script>document.querySelectorAll('button').forEach(b=>b.onclick=()=>{document.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));});</script></body></html>`;

  function buildDemoCatalog(base) {
    const p7 = `${base}/media/phase07`;
    const p6 = `${base}/media/phase06`;
    return [
      {
        id: "mi-1",
        code: "#001",
        mediaType: "demo",
        license: "MIT",
        updatedAt: "2026-12-04",
        protected: true,
        favorite: true,
        collections: ["主页精选"],
        fileName: "liquid-fillet-tabs.html",
        thumb: `${p7}/demo-liquid-tabs.png`,
        title: { zh: "液态圆角拖拽标签页", en: "Liquid Fillet Tabs" },
        summary: { zh: "零依赖浏览器标签组件，自然尺寸试玩并可直接复制源码与 AI 集成指令。", en: "Zero-dependency tab component with natural-size preview, source copy, and AI prompt." },
        specs: { zh: "HTML / CSS / JS · 4.2 KB · 零依赖", en: "HTML / CSS / JS · 4.2 KB · Zero deps" },
        demoHtml: () => SAMPLE_DEMO_HTML,
        sourceCode: SAMPLE_DEMO_HTML
      },
      {
        id: "mi-2",
        code: "#003",
        mediaType: "video",
        license: "MIT",
        updatedAt: "2026-12-04",
        protected: false,
        favorite: false,
        collections: ["动效灵感"],
        duration: "00:03",
        fileName: "motion-spring-tabs.webm",
        thumb: `${p7}/motion-spring-tabs.png`,
        videoSrc: `${p7}/motion-spring-tabs.webm`,
        title: { zh: "测量滑块标签动效实录", en: "Measured Sliding Tabs Reel" },
        summary: { zh: "支持 0.5× 慢放与任意位置时间轴拖拽拆解缓动细节。", en: "Blob-cached seekable motion reel with 0.5× study playback." },
        specs: { zh: "WebM VP9 · 800×600 · 30fps · 3.2s", en: "WebM VP9 · 800×600 · 30fps · 3.2s" }
      },
      {
        id: "mi-3",
        code: "#004",
        mediaType: "image",
        license: "CC0",
        updatedAt: "2026-12-02",
        protected: false,
        favorite: false,
        collections: ["本周待用"],
        palette: ["#f3f2ef", "#dcd7ce", "#706b63", "#232220"],
        fileName: "prod-lamp-chalk.png",
        thumb: `${p6}/prod-lamp-chalk.png`,
        imageSrc: `${p6}/prod-lamp-chalk.png`,
        title: { zh: "哑光陶瓷台灯棚拍主图", en: "Chalk Ceramic Lamp Shot" },
        summary: { zh: "支持无裁切 2× 细节检视与主色板查看的高清棚拍素材。", en: "High-res studio asset with scroll-safe 2× inspection and color palette." },
        specs: { zh: "PNG · 1024×1280 · 4:5 · sRGB", en: "PNG · 1024×1280 · 4:5 · sRGB" }
      },
      {
        id: "mi-4",
        code: "#006",
        mediaType: "skill",
        license: "MIT",
        updatedAt: "2026-12-01",
        protected: true,
        favorite: true,
        collections: ["主页精选"],
        fileName: "ecommerce-pdp-skill.md",
        thumb: `${p7}/demo-ux-skill.png`,
        title: { zh: "电商详情页 UX 拆解技能包", en: "E-commerce PDP Audit Skill" },
        summary: { zh: "面向编程助手的结构化核查技能，提供交互清单与 SKILL.md 源码切换。", en: "Structured Agent Skill featuring interactive checklist and copyable SKILL.md." },
        specs: { zh: "SKILL.md · 2.1 KB · Agent Skill", en: "SKILL.md · 2.1 KB · Agent Skill" },
        sourceCode: "# E-commerce PDP UX Audit Skill\n1. Check primary hero & pricing hierarchy.\n2. Verify SKU availability clarity.\n3. Audit 44px mobile touch targets."
      }
    ];
  }

  function mountShowcase(container, ctx, opts) {
    let role = (ctx.params && ctx.params.role) || "visitor";
    let lang = (ctx.params && ctx.params.lang) || "zh";
    const items = buildDemoCatalog("./assets");
    const selectedSet = new Set();

    const grid = document.createElement("div");
    grid.className = "ml-mi-preview-grid";
    container.innerHTML = "";
    container.appendChild(grid);

    const insp = create({
      getVisibleItems: () => items,
      getCardEl: (id) => Array.from(grid.querySelectorAll("[data-mi-card]")).find((el) => el.getAttribute("data-mi-card") === id) || null,
      getLang: () => lang,
      getRole: () => role,
      isSelected: (id) => selectedSet.has(id),
      onToggleFavorite: (id) => {
        const it = items.find((x) => x.id === id);
        if (it) it.favorite = !it.favorite;
      },
      onToggleSelect: (id) => {
        if (selectedSet.has(id)) selectedSet.delete(id);
        else selectedSet.add(id);
      },
      onOpenChange: (open, id) => {
        if (ctx.emitState) ctx.emitState(open ? `inspecting ${id} (${role})` : `closed (${role})`);
      }
    });

    function renderCards() {
      grid.innerHTML = items
        .map(
          (it) => `
        <button type="button" class="ml-mi-preview-card" data-mi-card="${esc(it.id)}">
          <img class="ml-mi-preview-thumb" src="${esc(it.thumb)}" alt="${esc(pickText(it.title, lang))}" loading="lazy" />
          <div class="ml-mi-preview-cap">
            <span class="ml-mi-preview-title">${esc(pickText(it.title, lang))}</span>
            <span class="ml-mi-preview-meta">${esc(it.code)} · ${esc(it.mediaType)}</span>
          </div>
        </button>`
        )
        .join("");
      grid.querySelectorAll("[data-mi-card]").forEach((btn) => {
        btn.addEventListener("click", () => insp.open(btn.getAttribute("data-mi-card")));
      });
    }

    renderCards();
    if (opts && opts.autoOpen && ctx.emitState) {
      ctx.emitState(`ready (${role} · 4 media types)`);
    }

    return {
      getStateSummary: () => (insp.isOpen() ? `inspecting ${insp.getOpenId()} (${role})` : `idle (${role})`),
      setParam(key, val) {
        if (key === "role") {
          role = val === "manager" ? "manager" : "visitor";
          if (insp.isOpen()) insp.refresh();
        } else if (key === "lang") {
          lang = val === "en" ? "en" : "zh";
          renderCards();
          if (insp.isOpen()) insp.refresh();
        }
      },
      reset() {
        insp.close(false);
        role = "visitor";
        lang = "zh";
        renderCards();
      },
      destroy() {
        insp.destroy();
      }
    };
  }

  reg.register({
    id: "media-inspector",
    title: "Media Inspector",
    category: "Media",
    version: "2.3.0",
    sourceFile: "assets/js/components/media-inspector.js",
    tagline: "Cross-media catalog overlay inspector adapting preview chrome and progressive sidebars across Images, Blob-seekable Videos, natural-size Interactive Demos, and AI Skills with exact viewport & focus restoration.",
    triggers: "Card Click · ArrowLeft/ArrowRight · Escape · 2x Zoom · Video Scrub / 0.5x · Preview/Code · Full Demo · Role-Aware Acquire",
    tokens: "--ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-accent; --ml-r-8; --ml-r-16; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "role",
        label: "Host Role",
        type: "select",
        value: "visitor",
        options: [
          { value: "visitor", label: "Visitor (Acquire-first)" },
          { value: "manager", label: "Manager (+ Governance)" }
        ]
      },
      {
        key: "lang",
        label: "Language",
        type: "select",
        value: "zh",
        options: [
          { value: "zh", label: "中文" },
          { value: "en", label: "English" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Lighter editorial backdrop (32% tint + 2px blur) keeping host workspace gently visible instead of opaque modal heaviness",
        "Four differentiated media previewers (Image scroll-safe 2x zoom, Blob-cached seekable Video, natural-size + 390px + Full Demo iframe reusing Artifact Preview CSP, Skill interactive checklist)",
        "Visitor-first progressive sidebar collapsing technical specs behind native <details> while isolating management fields to role=manager",
        "Scrollbar-compensated viewport lock with exact scrollY & cross-item target card focus restoration on close"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-r-8",
        "--ml-r-16",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Zero new global tokens; reuses Artifact Preview enforceSandboxCsp() when loaded"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + Web Animations API + Blob URL video caching + strict iframe CSP)"
      ]
    },
    designNotes: {
      problem: "Atlas Gallery is built as a fixed 4-print Swiss editorial spread with in-container SVG overlays and cannot serve 100–500 item searchable catalogs mixing images, videos, interactive HTML demos, and AI Skills. Generic modal lightboxes also overload visitors with technical metadata tables and management controls.",
      states: [
        "Interactive Demo — Natural-size CSP-hardened iframe with 390px mobile preview toggle, in-page strictly sandboxed Full Demo fullscreen overlay (Escape exit + focus return), and Source tab.",
        "AI Agent Skill — Editorial checklist sheet + copyable AI integration prompt + SKILL.md source view.",
        "Playable Video — Blob-cached seekable WebM player with 0.5x study speed and Space play/pause.",
        "Studio Image — Fit view + scroll-reachable 2x detail zoom (zero top clipping) with palette swatches.",
        "Role Separation — Visitors see name, short summary, usage, acquire buttons, and collapsed technical specs; Managers additionally see collections, archive lock, and selection toggle."
      ],
      motionPrinciple: "Reuses aspect-locked shared-element FLIP entry (280ms smooth-out) and Viewport Restoration on exit (exact scrollY + cross-item safe-zone scroll + 1.15s arrival focus ring), honoring prefers-reduced-motion.",
      useWhen: [
        "Multi-media resource catalogs, design asset workspaces, and component directories where users inspect heterogeneous items without losing scroll orientation."
      ],
      avoidWhen: [
        "Fixed small editorial art spreads of homogeneous prints (use Atlas Gallery) or inline chat side-by-side HTML generation (use Artifact Preview)."
      ],
      decisions: [
        "Registered as an independent component rather than bloating Atlas Gallery because Media Inspector requires page-level independent mounting, 4 heterogeneous media renderers, role-aware sidebars, and 500-item catalog scroll/focus restoration.",
        "Reduced backdrop opacity to 0.32 and blur to 2px to remove heavy modal fatigue while preserving focal contrast.",
        "Cached short video files as local Blob URLs so timeline scrubbing works reliably even on static HTTP/1.0 servers lacking Accept-Ranges."
      ],
      accessibility: [
        "role=dialog, aria-modal=true, background inert toggle, Tab focus trap, ArrowLeft/ArrowRight stepping (suppressed inside inputs), Escape dismissal, and focus restoration to the current card."
      ]
    },
    integrationGuide: {
      summary: "Mount a catalog-wide cross-media inspector via window.MotionLabMediaInspector.create(config). Pass getVisibleItems(), getCardEl(id), getRole() ('visitor' | 'manager'), and acquisition callbacks.",
      configSchema: [
        "mountEl (Element, optional) / appRootEl (Element for inert background lock)",
        "getVisibleItems (fn returning active filtered catalog array) / getCardEl (fn returning trigger card Element)",
        "getRole (fn returning 'visitor' | 'manager') / getLang (fn returning 'zh' | 'en') / isSelected (fn)",
        "onToggleFavorite(id) / onToggleSelect(id) / onToast(msg) / onItemUrlSync(id, push) / onOpenChange(isOpen, id)"
      ],
      events: [
        "onItemUrlSync(itemId, push) — synchronizes ?item= deep link with browser history",
        "onOpenChange(isOpen, itemId) — notifies host when inspector opens or dismisses"
      ],
      lifecycle: [
        "Instance methods: open(id, opts) / close(syncHistory) / step(delta) / isOpen() / getOpenId() / refresh() / destroy()",
        "destroy() removes document keydown listeners, unlocks body scroll, and cleans owned mount nodes."
      ],
      hostSnippet: "const cfg = {};\ncfg.appRootEl = document.getElementById('workspace-root');\ncfg.getVisibleItems = () => visibleResources;\ncfg.getCardEl = (id) => document.querySelector('[data-id=\"' + id + '\"]');\ncfg.getRole = () => currentRole;\ncfg.onToggleFavorite = (id) => toggleFav(id);\nconst inspector = window.MotionLabMediaInspector.create(cfg);"
    },
    getExportCode(p) {
      const roleVal = (p && p.role) === "manager" ? "manager" : "visitor";
      const langVal = (p && p.lang) === "en" ? "en" : "zh";
      const isEn = langVal === "en";
      const isMgr = roleVal === "manager";
      const copy = isEn
        ? {
            openLabel: `Inspect Resource (${roleVal})`,
            tabPreview: "Live Preview",
            tabCode: "Source",
            fullDemo: "Full Demo",
            exitFullDemo: "Exit Full Demo",
            close: "Close",
            title: "Liquid Fillet Tabs",
            desc: "Self-contained HTML/CSS/JS demo rendered inside an opaque-origin sandboxed iframe with strict CSP.",
            copyBtn: "Copy Source",
            copiedBtn: "Source Copied",
            techSummary: "Technical specs",
            techText: "MIT · 4.2 KB · Zero deps · sandbox=\"allow-scripts\"",
            mgrTitle: "Management",
            mgrMeta: "Collection: Featured · Archive Lock: Protected"
          }
        : {
            openLabel: `打开资源详情 (${roleVal})`,
            tabPreview: "交互预览",
            tabCode: "源码",
            fullDemo: "完整演示",
            exitFullDemo: "退出全屏",
            close: "关闭",
            title: "液态圆角拖拽标签页",
            desc: "单文件 HTML/CSS/JS 组件，在独立不透明源沙箱与严格 CSP 下安全预览，可直接复制源码。",
            copyBtn: "复制源码",
            copiedBtn: "已复制源码",
            techSummary: "查看技术参数",
            techText: "MIT · 4.2 KB · 零依赖 · sandbox=\"allow-scripts\"",
            mgrTitle: "资源管理",
            mgrMeta: "所属合集：主页精选 · 归档保护：核心示范资源"
          };

      const mgrHtml = isMgr
        ? `\n        <div class="mi-mgr"><strong>${esc(copy.mgrTitle)}</strong><span>${esc(copy.mgrMeta)}</span></div>`
        : "";

      const html = `<div class="mi-demo" data-lang="${langVal}" data-role="${roleVal}">
  <button type="button" class="mi-open" id="mi-open">${esc(copy.openLabel)}</button>
  <div class="mi-bg" id="mi-bg" hidden>
    <div class="mi-dlg" role="dialog" aria-modal="true" aria-labelledby="mi-h">
      <div class="mi-stage-col">
        <div class="mi-bar">
          <div class="mi-tabs" role="tablist">
            <button type="button" role="tab" class="mi-tab is-on" data-mi-tab="preview" aria-selected="true">${esc(copy.tabPreview)}</button>
            <button type="button" role="tab" class="mi-tab" data-mi-tab="code" aria-selected="false">${esc(copy.tabCode)}</button>
          </div>
          <button type="button" class="mi-tool" id="mi-full-btn">${esc(copy.fullDemo)}</button>
        </div>
        <div class="mi-stage">
          <iframe id="mi-ifr" sandbox="allow-scripts" referrerpolicy="no-referrer" title="${esc(copy.title)}"></iframe>
          <pre id="mi-code" hidden></pre>
        </div>
      </div>
      <aside class="mi-side">
        <div class="mi-top"><span>1 / 4 · ${langVal.toUpperCase()}</span><button type="button" id="mi-close" aria-label="${esc(copy.close)}">×</button></div>
        <h3 id="mi-h">${esc(copy.title)}</h3>
        <p class="mi-p">${esc(copy.desc)}</p>
        <button type="button" class="mi-cta" id="mi-copy">${esc(copy.copyBtn)}</button>
        <details class="mi-det"><summary>${esc(copy.techSummary)}</summary><p>${esc(copy.techText)}</p></details>${mgrHtml}
      </aside>
    </div>
  </div>
  <div class="mi-full" id="mi-full" role="dialog" aria-modal="true" aria-labelledby="mi-full-h" hidden>
    <div class="mi-full-bar">
      <strong id="mi-full-h">${esc(copy.title)} · sandbox="allow-scripts"</strong>
      <button type="button" class="mi-tool" id="mi-full-close">${esc(copy.exitFullDemo)}</button>
    </div>
    <iframe id="mi-full-ifr" sandbox="allow-scripts" referrerpolicy="no-referrer" title="${esc(copy.title)} (${esc(copy.fullDemo)})"></iframe>
  </div>
</div>`;
      const css = `[hidden] { display: none !important; }
.mi-open { height: 36px; padding: 0 14px; border-radius: 8px; border: 1px solid rgba(15,23,42,.16); background: #fff; font: inherit; cursor: pointer; }
.mi-bg { position: fixed; inset: 0; z-index: 80; background: rgba(15,18,26,.32); backdrop-filter: blur(2px); display: grid; place-items: center; padding: 20px; }
.mi-dlg { width: min(920px, 100%); height: min(560px, 90vh); background: #fff; border-radius: 16px; display: grid; grid-template-columns: minmax(0, 1fr) 300px; overflow: hidden; box-shadow: 0 24px 60px -22px rgba(15,23,42,.28); font-family: system-ui, sans-serif; }
.mi-stage-col { display: flex; flex-direction: column; min-width: 0; border-right: 1px solid #eceef2; }
.mi-bar { height: 44px; padding: 0 12px; border-bottom: 1px solid #eceef2; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.mi-tabs { display: inline-flex; gap: 4px; }
.mi-tab, .mi-tool { border: 0; background: transparent; height: 28px; padding: 0 10px; border-radius: 7px; font: inherit; font-size: 12px; color: #5b6373; cursor: pointer; }
.mi-tab.is-on, .mi-tool:hover { background: #f2f4f8; color: #14171f; font-weight: 600; }
.mi-stage { flex: 1; min-height: 0; background: #f4f5f8; display: flex; }
#mi-ifr, #mi-full-ifr { width: 100%; height: 100%; border: 0; background: #fff; display: block; }
#mi-code { margin: 0; padding: 16px; width: 100%; overflow: auto; background: #fff; font: 12px/1.6 ui-monospace, monospace; box-sizing: border-box; }
.mi-side { padding: 18px; display: flex; flex-direction: column; gap: 12px; overflow: auto; }
.mi-top { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #646c7b; }
.mi-top button { border: 0; background: transparent; font-size: 18px; cursor: pointer; }
.mi-p { margin: 0; font-size: 13px; color: #565f70; line-height: 1.55; }
.mi-cta { height: 38px; border: 0; border-radius: 8px; background: #14171f; color: #fff; font: inherit; cursor: pointer; }
.mi-det { border-top: 1px solid #eceef2; padding-top: 10px; font-size: 12.5px; color: #646c7b; }
.mi-mgr { border-top: 1px solid #eceef2; padding-top: 10px; display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #565f70; }
.mi-full { position: fixed; inset: 0; z-index: 96; background: #fff; display: flex; flex-direction: column; font-family: system-ui, sans-serif; }
.mi-full-bar { height: 48px; padding: 0 16px; border-bottom: 1px solid #eceef2; display: flex; align-items: center; justify-content: space-between; font-size: 13px; }`;
      const js = `const STRICT_CSP = ${JSON.stringify(FALLBACK_CSP)};
function stripCspRegex(s) {
  return String(s || "")
    .replace(/<meta\\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi, (t) => (/content-security-policy/i.test(t) ? "" : t))
    .replace(/<base\\b(?:"[^"]*"|'[^']*'|[^>"'])*>/gi, "");
}
function stripCspRoot(root) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  root.querySelectorAll("meta, base").forEach((n) => {
    if (n.tagName.toLowerCase() === "base") { n.remove(); return; }
    const eq = (n.getAttribute("http-equiv") || "").trim().toLowerCase();
    if (eq === "content-security-policy" || eq === "content-security-policy-report-only") n.remove();
  });
  root.querySelectorAll("noscript").forEach((ns) => {
    if (ns.textContent && /content-security-policy|<base\\b/i.test(ns.textContent)) {
      ns.textContent = stripCspRegex(ns.textContent);
    }
  });
  root.querySelectorAll("template").forEach((tpl) => {
    if (tpl.content) stripCspRoot(tpl.content);
  });
}
function enforceCsp(html) {
  const raw = String(html == null ? "" : html);
  const metaTag = '<meta http-equiv="Content-Security-Policy" content="' + STRICT_CSP + '" />';
  if (typeof DOMParser === "function") {
    try {
      const doc = new DOMParser().parseFromString(raw, "text/html");
      if (doc && doc.documentElement) {
        let head = doc.head;
        if (!head) {
          head = doc.createElement("head");
          doc.documentElement.insertBefore(head, doc.documentElement.firstChild);
        }
        stripCspRoot(doc);
        const meta = doc.createElement("meta");
        meta.setAttribute("http-equiv", "Content-Security-Policy");
        meta.setAttribute("content", STRICT_CSP);
        head.insertBefore(meta, head.firstChild);
        return "<!DOCTYPE html>\\n" + doc.documentElement.outerHTML;
      }
    } catch (_) {}
  }
  const cleaned = stripCspRegex(raw);
  let injected = false;
  const withHead = cleaned.replace(/<!--[\\s\\S]*?-->|(<head\\b(?:"[^"]*"|'[^']*'|[^>"'])*>)/gi, (m, open) => {
    if (open && !injected) { injected = true; return open + "\\n  " + metaTag; }
    return m;
  });
  if (injected) return withHead;
  const withHtml = cleaned.replace(/<!--[\\s\\S]*?-->|(<html\\b(?:"[^"]*"|'[^']*'|[^>"'])*>)/gi, (m, open) => {
    if (open && !injected) { injected = true; return open + "\\n<head>\\n  " + metaTag + "\\n</head>"; }
    return m;
  });
  return injected ? withHtml : "<!DOCTYPE html><html><head>" + metaTag + "</head><body>" + cleaned + "</body></html>";
}
const demoSource = ${JSON.stringify(SAMPLE_DEMO_HTML)};
const safeDemoDoc = enforceCsp(demoSource);
const bg = document.getElementById("mi-bg");
const openBtn = document.getElementById("mi-open");
const ifr = document.getElementById("mi-ifr");
const codeEl = document.getElementById("mi-code");
const fullEl = document.getElementById("mi-full");
const fullBtn = document.getElementById("mi-full-btn");
const fullClose = document.getElementById("mi-full-close");
const fullIfr = document.getElementById("mi-full-ifr");
const copyBtn = document.getElementById("mi-copy");
ifr.srcdoc = safeDemoDoc;
codeEl.textContent = demoSource;
let savedY = 0;
function closeFullDemo() {
  if (fullEl.hidden) return;
  fullEl.hidden = true;
  fullIfr.removeAttribute("srcdoc");
  fullBtn.focus({ preventScroll: true });
}
function close() {
  closeFullDemo();
  bg.hidden = true;
  document.documentElement.style.overflow = "";
  window.scrollTo(0, savedY);
  openBtn.focus({ preventScroll: true });
}
openBtn.onclick = () => { savedY = window.scrollY; document.documentElement.style.overflow = "hidden"; bg.hidden = false; };
document.getElementById("mi-close").onclick = close;
bg.onclick = (e) => { if (e.target === bg) close(); };
fullBtn.onclick = () => { fullIfr.srcdoc = safeDemoDoc; fullEl.hidden = false; fullClose.focus({ preventScroll: true }); };
fullClose.onclick = closeFullDemo;
document.querySelectorAll("[data-mi-tab]").forEach((btn) => {
  btn.onclick = () => {
    const isCode = btn.getAttribute("data-mi-tab") === "code";
    ifr.hidden = isCode;
    codeEl.hidden = !isCode;
    document.querySelectorAll("[data-mi-tab]").forEach((x) => {
      const on = x === btn;
      x.classList.toggle("is-on", on);
      x.setAttribute("aria-selected", String(on));
    });
  };
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!fullEl.hidden) { e.preventDefault(); closeFullDemo(); }
  else if (!bg.hidden) { e.preventDefault(); close(); }
});
copyBtn.onclick = () => {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(demoSource).catch(() => {});
  copyBtn.textContent = ${JSON.stringify(copy.copiedBtn)};
  setTimeout(() => { copyBtn.textContent = ${JSON.stringify(copy.copyBtn)}; }, 1200);
};`;
      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return mountShowcase(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return mountShowcase(container, ctx, { autoOpen: true });
    },
    mountContext(container, ctx) {
      return mountShowcase(container, ctx, { context: true });
    }
  });
})(window);
