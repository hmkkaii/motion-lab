/* ============================================================================
 * K motion (Motion Lab V3) · Formal Shared Product Shell & On-Demand Loader
 * - Single formal product top navigation (K motion + kingkai.work icon)
 * - Fast ~49 KB catalog-index.json loading (vs 2.84 MB registry.json)
 * - On-demand dynamic CSS/JS loader for single components & studies
 * - Global Cmd+K search across 30 Components + 44 Studies + Design System
 * - Capture-phase Escape isolation on mobile drawer & Cmd+K dialog
 * ============================================================================ */
(function () {
  "use strict";

  const THEME_KEY = "kmotion-theme";
  const LEGACY_THEME_KEY = "ml-hifi-theme";
  const BOOKMARK_KEY = "ml-hifi-bookmarks-v1";

  const COMPACT_IDS = new Set([
    "luma-control",
    "pulse-climate",
    "orbit-flight",
    "tempo-audio",
    "chroma-mesh",
    "focus-timer",
    "forge-deploy",
    "shelf-books",
    "relay-triage",
    "optical-control",
    "telemetry-matrix",
    "floating-toolbar",
    "dynamic-status",
    "voice-dictation-bar"
  ]);

  const SEARCH_ALIASES = {
    "product-card": "商品 电商 货架 规格 sku 色板 shop store lamp",
    "luma-control": "调光 灯光 色温 kelvin dimmer light ambient",
    "pulse-climate": "温控 空调 旋钮 thermostat dial climate",
    "orbit-flight": "航班 登机牌 轨迹 flight board card",
    "dynamic-status": "状态 胶囊 后台任务 上传 灵动岛 toast island status",
    "voice-dictation-bar": "语音 听写 麦克风 声纹 转写 wispr dictation mic",
    "inline-diff-viewer": "代码 diff 审阅 对比 变更 review patch",
    "bottom-action-sheet": "抽屉 底部面板 筛选 手势 sheet drawer mobile",
    "ai-composer": "输入框 对话 提示词 prompt chat composer",
    "artifact-preview": "沙箱 预览 代码 网页 preview sandbox iframe",
    "command-palette": "命令 快捷键 搜索 cmdk palette",
    "file-tree-explorer": "文件树 目录 拖拽 explorer tree sidebar",
    "morphing-sidebar": "侧边栏 折叠 导航 sidebar rail",
    "streaming-response": "流式 输出 打字机 ai response stream",
    "smart-upload": "上传 文件 队列 重试 upload queue",
    "resource-filter": "筛选 过滤 分面 标签 filter facet",
    "media-inspector": "媒体 灯箱 放大 视频 预览 inspector lightbox",
    "multi-select-actions": "批量 多选 悬浮栏 操作 select batch",
    "floating-toolbar": "划词 工具栏 选区 文本 toolbar inline",
    "agent-execution": "智能体 步骤 推理 时间线 agent trace",
    "ai-context-picker": "上下文 引用 @ 文件 context mention",
    "optical-control": "相机 曝光 焦距 镜头 camera ev dial",
    "tempo-audio": "音频 均衡器 节奏 audio eq",
    "chroma-mesh": "色彩 渐变 调色板 color mesh",
    "focus-timer": "番茄 计时器 专注 timer clock",
    "forge-deploy": "部署 构建 发布 deploy pipeline",
    "shelf-books": "书架 卡片 收藏 shelf books",
    "relay-triage": "收件箱 分流 列表 triage inbox",
    "atlas-gallery": "画廊 作品集 网格 gallery atlas",
    "telemetry-matrix": "遥测 监控 指标 仪表 matrix telemetry",
    "toast-stack": "通知 轻提示 弹窗 堆叠 toast notification",
    "sheet-snap-detents": "抽屉 吸附 惯性 手势 sheet snap detent",
    "drawer-backdrop-scale": "背景 缩放 景深 抽屉 backdrop scale",
    "task-stack-aggregation": "任务 聚合 胶囊 状态 stack capsule",
    "diff-hunk-resolve": "差异 折叠 审阅 接受 diff hunk",
    "voice-activity-envelope": "声纹 波形 语音 包络 voice wave",
    "caret-text-insertion": "光标 插入 撤回 文本 caret insert",
    "artifact-panel-transition": "分栏 面板 过渡 预览 split panel",
    "sliding-tabs": "标签页 滑块 导航 tabs indicator",
    "spring-like": "弹簧 回弹 过冲 spring bounce",
    "scale-dialog": "弹窗 对话框 缩放 modal dialog",
    "accordion-disclosure": "手风琴 折叠 展开 accordion"
  };

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function loadBookmarks() {
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveBookmarks(set) {
    try {
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  const bookmarks = loadBookmarks();

  function toggleBookmark(key) {
    if (bookmarks.has(key)) {
      bookmarks.delete(key);
      saveBookmarks(bookmarks);
      return false;
    }
    bookmarks.add(key);
    saveBookmarks(bookmarks);
    return true;
  }

  function isBookmarked(key) {
    return bookmarks.has(key);
  }

  function getComponentHref(id) {
    return `./component.html?id=${encodeURIComponent(id)}`;
  }

  function getStudyHref(id) {
    return `./study.html?id=${encodeURIComponent(id)}`;
  }

  // ---- On-demand deduplicated CSS & JS asset loader ----
  const loadedCss = new Map();
  const loadedJs = new Map();

  function normalizePath(p) {
    if (!p) return "";
    if (/^(https?:|\/|\.)/.test(p)) return p;
    return "./" + p;
  }

  function ensureCss(href) {
    const url = normalizePath(href);
    if (!url) return Promise.resolve();
    if (loadedCss.has(url)) return loadedCss.get(url);
    const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).find(
      (l) => l.getAttribute("href") === url || l.href.endsWith(url.replace(/^\.\//, "/"))
    );
    if (existing) {
      const p = Promise.resolve();
      loadedCss.set(url, p);
      return p;
    }
    const p = new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = url;
      link.onload = () => resolve();
      link.onerror = () => reject(new Error("Failed to load CSS: " + url));
      document.head.appendChild(link);
    });
    loadedCss.set(url, p);
    return p;
  }

  function ensureJs(src) {
    const url = normalizePath(src);
    if (!url) return Promise.resolve();
    if (loadedJs.has(url)) return loadedJs.get(url);
    const existing = Array.from(document.querySelectorAll("script[src]")).find(
      (s) => s.getAttribute("src") === url || s.src.endsWith(url.replace(/^\.\//, "/"))
    );
    if (existing) {
      const p = Promise.resolve();
      loadedJs.set(url, p);
      return p;
    }
    const p = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = url;
      script.async = false;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Failed to load JS: " + url));
      document.body.appendChild(script);
    });
    loadedJs.set(url, p);
    return p;
  }

  async function loadComponentRuntime(id, catalogOpt) {
    const cat = catalogOpt || (await loadCatalog());
    const entry = (cat.components || []).find((c) => c.id === id);
    if (!entry) return null;
    await ensureJs("./assets/js/components/registry.js");
    const cssJobs = [ensureCss("./assets/css/components.css")];
    if (entry.cssFile && entry.cssFile !== "assets/css/components.css") {
      cssJobs.push(ensureCss(entry.cssFile));
    }
    const jsJobs = [ensureJs(entry.sourceFile)];
    // Compound full-context AI split workspace pairs ai-composer + artifact-preview
    if (id === "ai-composer") {
      cssJobs.push(ensureCss("./assets/css/components/artifact-preview.css"));
      jsJobs.push(ensureJs("./assets/js/components/artifact-preview.js"));
    }
    await Promise.all([...cssJobs, ...jsJobs]);
    return window.MotionLabComponents ? window.MotionLabComponents.getById(id) : null;
  }

  async function loadStudyRuntime(id, catalogOpt) {
    const cat = catalogOpt || (await loadCatalog());
    const entry = (cat.motions || []).find((m) => m.id === id);
    if (!entry) return null;
    await ensureJs("./assets/js/studies/registry.js");
    const cssJobs = [ensureCss("./assets/css/studies.css")];
    if (entry.cssFile && entry.cssFile !== "assets/css/studies.css") {
      cssJobs.push(ensureCss(entry.cssFile));
    }
    await Promise.all([...cssJobs, ensureJs(entry.sourceFile)]);
    return window.MotionLabStudies ? window.MotionLabStudies.getById(id) : null;
  }

  // ---- Toast & Clipboard ----
  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("hf-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "hf-toast";
      el.className = "hf-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = String(msg || "");
    el.classList.add("is-open");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), 2200);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      showToast(successMsg || "已复制到剪贴板");
      return true;
    } catch (_) {
      showToast("复制失败，请手动选中复制");
      return false;
    }
  }

  // ---- Theme ----
  function getTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem(THEME_KEY, t);
      localStorage.setItem(LEGACY_THEME_KEY, t);
    } catch (_) {}
    document.querySelectorAll("[data-hf-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(t === "dark"));
      btn.setAttribute("aria-label", t === "dark" ? "切换至浅色模式" : "切换至深色模式");
      btn.innerHTML =
        t === "dark"
          ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/></svg>`
          : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>`;
    });
  }

  function initTheme() {
    const qp = new URLSearchParams(window.location.search).get("theme");
    if (qp === "dark" || qp === "light") {
      applyTheme(qp);
      return;
    }
    try {
      const saved = localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY);
      if (saved === "dark" || saved === "light") {
        applyTheme(saved);
        return;
      }
    } catch (_) {}
    applyTheme("light");
  }

  function getSearchHaystack(item, kind) {
    const alias = SEARCH_ALIASES[item.id] || "";
    const parts = [
      item.title || "",
      item.id || "",
      (item.id || "").replace(/-/g, " "),
      item.category || "",
      item.tagline || "",
      alias,
      kind === "component" ? "组件 component" : "动效 study motion"
    ];
    return parts.join(" ").toLowerCase();
  }

  // ---- Fast lightweight catalog-index.json (~49 KB) ----
  let catalogPromise = null;
  function loadCatalog() {
    if (catalogPromise) return catalogPromise;
    catalogPromise = fetch("./catalog-index.json")
      .then((resp) => {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .catch(() => fetch("./registry.json").then((r) => r.json()))
      .then((json) => ({
        counts: json.counts || { motions: 44, components: 30, totalBlocks: 74, easings: 6, durations: 7 },
        easings: json.easings || (json.tokens && json.tokens.easings) || [],
        durations: json.durations || (json.tokens && json.tokens.durations) || [],
        components: json.components || [],
        motions: json.motions || []
      }));
    return catalogPromise;
  }

  let fullRegistryPromise = null;
  function loadFullRegistry() {
    if (fullRegistryPromise) return fullRegistryPromise;
    fullRegistryPromise = fetch("./registry.json").then((r) => r.json());
    return fullRegistryPromise;
  }

  // ---- Global Cmd+K Palette ----
  function openCmdPalette(triggerEl) {
    if (document.getElementById("hf-cmd-backdrop")) return;
    const returnFocus = triggerEl || document.activeElement;
    const bd = document.createElement("div");
    bd.id = "hf-cmd-backdrop";
    bd.className = "hf-cmd-backdrop";
    bd.innerHTML = `
      <div class="hf-cmd-dialog" role="dialog" aria-modal="true" aria-label="全局检索组件与动效">
        <div class="hf-cmd-head">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" class="hf-cmd-input" id="hf-cmd-input" placeholder="搜索 30 个组件、44 项动效或中英文场景（如 toast、调光、抽屉）…" autocomplete="off" />
          <span class="hf-kbd">ESC</span>
        </div>
        <div class="hf-cmd-list" id="hf-cmd-list" role="listbox"></div>
      </div>
    `;
    document.body.appendChild(bd);
    const input = bd.querySelector("#hf-cmd-input");
    const list = bd.querySelector("#hf-cmd-list");
    let items = [];
    let activeIdx = 0;

    function close() {
      bd.remove();
      document.removeEventListener("keydown", onKey, true);
      if (returnFocus && typeof returnFocus.focus === "function") {
        returnFocus.focus();
      }
    }

    function scoreItem(it, needle) {
      const id = (it.id || "").toLowerCase();
      const title = (it.title || "").toLowerCase();
      const cat = (it.category || "").toLowerCase();
      if (id === needle || title === needle) return 0;
      if (id.startsWith(needle) || title.startsWith(needle)) return 1;
      if (id.includes(needle) || title.includes(needle)) return 2;
      if (cat.includes(needle)) return 3;
      return 4;
    }

    function render(q) {
      const needle = (q || "").trim().toLowerCase();
      const filtered = !needle
        ? items.slice(0, 14)
        : items
            .filter((it) => it.haystack.includes(needle))
            .sort((a, b) => scoreItem(a, needle) - scoreItem(b, needle))
            .slice(0, 18);
      activeIdx = 0;
      if (!filtered.length) {
        list.innerHTML = `<div style="padding:24px 14px;text-align:center;color:var(--ml-color-text-muted);font-size:13px;">没有匹配「${esc(q)}」的作品，试试 luma、product、toast 或 diff。</div>`;
        return;
      }
      list.innerHTML = filtered
        .map(
          (it, idx) => `
          <button type="button" class="hf-cmd-row${idx === 0 ? " is-active" : ""}" role="option" data-href="${esc(it.href)}">
            <div>
              <div class="hf-cmd-row-title">${esc(it.title)}</div>
              <div style="font-size:11.5px;color:var(--ml-color-text-muted);">${esc(it.kindLabel)} · ${esc(it.category)}</div>
            </div>
            <span class="hf-cmd-row-meta">${esc(it.id)} ↗</span>
          </button>`
        )
        .join("");
      list.querySelectorAll(".hf-cmd-row").forEach((btn, idx) => {
        btn.addEventListener("mouseenter", () => {
          activeIdx = idx;
          list.querySelectorAll(".hf-cmd-row").forEach((b, j) => b.classList.toggle("is-active", j === idx));
        });
        btn.addEventListener("click", () => {
          window.location.href = btn.dataset.href;
        });
      });
    }

    function onKey(e) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
        return;
      }
      const rows = list.querySelectorAll(".hf-cmd-row");
      if (!rows.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIdx = (activeIdx + 1) % rows.length;
        rows.forEach((b, j) => b.classList.toggle("is-active", j === activeIdx));
        rows[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIdx = (activeIdx - 1 + rows.length) % rows.length;
        rows.forEach((b, j) => b.classList.toggle("is-active", j === activeIdx));
        rows[activeIdx].scrollIntoView({ block: "nearest" });
      } else if (e.key === "Enter" && rows[activeIdx]) {
        e.preventDefault();
        window.location.href = rows[activeIdx].dataset.href;
      }
    }

    bd.addEventListener("click", (e) => {
      if (e.target === bd) close();
    });
    document.addEventListener("keydown", onKey, true);
    input.addEventListener("input", () => render(input.value));
    input.focus();

    loadCatalog().then((cat) => {
      items = [
        ...cat.components.map((c) => ({
          id: c.id,
          title: c.title,
          category: c.category,
          kindLabel: "组件",
          href: getComponentHref(c.id),
          haystack: getSearchHaystack(c, "component")
        })),
        ...cat.motions.map((s) => ({
          id: s.id,
          title: s.title,
          category: s.category,
          kindLabel: "动效",
          href: getStudyHref(s.id),
          haystack: getSearchHaystack(s, "study")
        })),
        {
          id: "design-system",
          title: "Design System · 249 Tokens & 18 Primitives",
          category: "Foundations",
          kindLabel: "系统",
          href: "./tokens.html",
          haystack: "design system tokens primitives 249 18 设计系统 规范"
        },
        {
          id: "curve-lab",
          title: "Curve Lab · 6 Core Easing Curves",
          category: "Foundations",
          kindLabel: "系统",
          href: "./tokens.html#curves",
          haystack: "curve lab easing bezier 缓动 曲线 赛跑"
        },
        {
          id: "skill-mcp",
          title: "Skill & MCP · AI Agent Integration",
          category: "Integration",
          kindLabel: "接入",
          href: "./ai.html",
          haystack: "skill mcp agent claude cursor codex ai 接入"
        }
      ];
      render("");
    });
  }

  function brandMarkHtml() {
    return `<span class="hf-brand-mark" aria-hidden="true"><img src="./assets/media/brand/favicon-64.png" srcset="./assets/media/brand/apple-touch-icon.png 2x" alt="" width="28" height="28" decoding="async" /></span>`;
  }

  let cmdShortcutBound = false;

  function mountShell(activeNav) {
    initTheme();
    const headerEl = document.getElementById("hf-header");
    if (headerEl) {
      const links = [
        { key: "home", label: "首页", href: "./index.html" },
        { key: "components", label: "组件", count: "30", href: "./components.html" },
        { key: "studies", label: "动效", count: "44", href: "./studies.html" },
        { key: "curves", label: "Curve Lab", href: "./tokens.html#curves" },
        { key: "design-system", label: "设计系统", href: "./tokens.html" },
        { key: "ai", label: "Skill & MCP", href: "./ai.html" }
      ];
      headerEl.className = "hf-header";
      headerEl.innerHTML = `
        <div class="hf-wrap hf-header-inner">
          <div style="display:flex;align-items:center;gap:24px;min-width:0;">
            <a class="hf-brand" href="./index.html" aria-label="K motion 首页">
              ${brandMarkHtml()}
              <span>K motion</span>
            </a>
            <nav class="hf-nav" aria-label="主导航">
              ${links
                .map(
                  (l) => `
                  <a class="hf-nav-link" href="${l.href}"${activeNav === l.key ? ' aria-current="page"' : ""}>
                    <span>${l.label}</span>${l.count ? `<span class="hf-nav-count">${l.count}</span>` : ""}
                  </a>`
                )
                .join("")}
            </nav>
          </div>
          <div class="hf-header-actions">
            <button type="button" class="hf-cmd-trigger" id="hf-cmd-open" aria-label="全局检索">
              <span class="hf-cmd-left">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
                <span class="hf-cmd-label">搜索作品…</span>
              </span>
              <span class="hf-kbd">⌘K</span>
            </button>
            <button type="button" class="hf-icon-btn" data-hf-theme-toggle aria-label="切换主题"></button>
            <button type="button" class="hf-icon-btn hf-menu-btn" id="hf-mobile-menu-open" aria-label="打开导航菜单" aria-expanded="false">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
          </div>
        </div>
      `;

      headerEl.querySelector("#hf-cmd-open")?.addEventListener("click", (e) => openCmdPalette(e.currentTarget));

      const menuBtn = headerEl.querySelector("#hf-mobile-menu-open");
      menuBtn?.addEventListener("click", () => {
        if (document.querySelector(".hf-mobile-drawer")) return;
        const drawer = document.createElement("div");
        drawer.className = "hf-mobile-drawer";
        drawer.innerHTML = `
          <div class="hf-mobile-drawer-panel" role="dialog" aria-modal="true" aria-label="站点导航">
            <div class="hf-mobile-drawer-head">
              <span class="hf-brand">${brandMarkHtml()}<span>K motion</span></span>
              <button type="button" class="hf-icon-btn" id="hf-mobile-menu-close" aria-label="关闭菜单">×</button>
            </div>
            ${links
              .map(
                (l) => `
                <a class="hf-mobile-nav-link" href="${l.href}"${activeNav === l.key ? ' aria-current="page"' : ""}>
                  <span>${l.label}</span>
                  ${l.count ? `<span class="hf-nav-count">${l.count}</span>` : ""}
                </a>`
              )
              .join("")}
            <a class="hf-mobile-nav-link" href="./about.html"${activeNav === "about" ? ' aria-current="page"' : ""}>
              <span>关于与许可</span>
            </a>
          </div>
        `;
        const onEscKey = (ev) => {
          if (ev.key === "Escape") {
            ev.preventDefault();
            ev.stopImmediatePropagation();
            closeDrawer();
          }
        };
        const closeDrawer = () => {
          document.removeEventListener("keydown", onEscKey, true);
          drawer.remove();
          menuBtn.setAttribute("aria-expanded", "false");
          menuBtn.focus();
        };
        drawer.addEventListener("click", (e) => {
          if (e.target === drawer) closeDrawer();
        });
        drawer.querySelector("#hf-mobile-menu-close").addEventListener("click", closeDrawer);
        document.addEventListener("keydown", onEscKey, true);
        document.body.appendChild(drawer);
        menuBtn.setAttribute("aria-expanded", "true");
        drawer.querySelector("#hf-mobile-menu-close").focus();
      });
    }

    // Bind ALL [data-hf-theme-toggle] controls idempotently
    applyTheme(getTheme());
    document.querySelectorAll("[data-hf-theme-toggle]").forEach((btn) => {
      if (btn.dataset.hfThemeBound === "1") return;
      btn.dataset.hfThemeBound = "1";
      btn.addEventListener("click", () => {
        applyTheme(getTheme() === "dark" ? "light" : "dark");
      });
    });

    const footerEl = document.getElementById("hf-footer");
    if (footerEl) {
      footerEl.className = "hf-footer";
      footerEl.innerHTML = `
        <div class="hf-wrap hf-footer-inner">
          <div>K motion v3.0 · 零依赖原创交互组件与动效实验室（30 Components · 44 Studies · 249 Tokens · 18 Primitives）</div>
          <div class="hf-footer-links">
            <a href="./components.html">组件</a>
            <a href="./studies.html">动效</a>
            <a href="./tokens.html">设计系统</a>
            <a href="./ai.html">Skill & MCP</a>
            <a href="./about.html">关于与许可</a>
          </div>
        </div>
      `;
    }

    if (!cmdShortcutBound) {
      cmdShortcutBound = true;
      document.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          openCmdPalette(document.activeElement);
        }
      });
    }
  }

  const api = {
    BRAND_NAME: "K motion",
    esc,
    COMPACT_IDS,
    SEARCH_ALIASES,
    mountShell,
    brandMarkHtml,
    loadCatalog,
    loadFullRegistry,
    ensureCss,
    ensureJs,
    loadComponentRuntime,
    loadStudyRuntime,
    getComponentHref,
    getStudyHref,
    getSearchHaystack,
    toggleBookmark,
    isBookmarked,
    showToast,
    copyText,
    openCmdPalette,
    applyTheme,
    getTheme
  };

  window.KMotionSite = api;
  window.MotionLabHiFi = api;
})();
