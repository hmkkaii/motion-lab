/*
 * Motion Lab — Artifact Preview (Formal Production Component 18 of 18)
 * External API:
 *   window.MotionLabArtifactPreview.create(container, config)
 *   window.MotionLabArtifactPreview.bindSplitResizer(options)
 *   window.MotionLabArtifactPreview.enforceSandboxCsp(html)
 *   window.MotionLabArtifactPreview.sanitizeSandboxTokens(raw)
 *   window.MotionLabArtifactPreview.buildLumenPageHtml(version)
 */
(function () {
  "use strict";

  const ICONS = {
    desktop: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="2.5" width="12.4" height="8.5" rx="1.4"/><path d="M5.5 13.5h5M8 11v2.5"/></svg>',
    mobile: '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="1.8" width="7" height="12.4" rx="1.5"/><path d="M7.4 11.8h1.2"/></svg>',
    refresh: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.8v2.7h-2.7"/></svg>',
    copy: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/><path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/></svg>',
    expand: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5L9.5 6.5M2.5 13.5l4-4"/></svg>',
    shrink: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 6H10V2.5M2.5 10H6v3.5M10 6l3.5-3.5M6 10l-3.5 3.5"/></svg>',
    more: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.15"/><circle cx="8" cy="8" r="1.15"/><circle cx="12.5" cy="8" r="1.15"/></svg>',
    close: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>'
  };

  const SANDBOX_CSP =
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';";

  const ALLOWED_SANDBOX_TOKENS = new Set(["allow-scripts", "allow-forms"]);
  const DEFAULT_SANDBOX_TOKENS = "allow-scripts";

  /**
   * Enforces a strict allowlist on iframe sandbox tokens so callers can never widen
   * isolation with allow-same-origin, allow-top-navigation, allow-popups, allow-modals,
   * allow-downloads, or any other privilege-escalating token.
   */
  function sanitizeSandboxTokens(raw) {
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

  /**
   * Structurally strips any caller-supplied CSP <meta> tags (case-insensitive, anywhere in doc)
   * and <base> tags, then injects the single authoritative strict CSP <meta> at the start of <head>.
   * Uses DOMParser when available and falls back to quoted-attribute-safe regex sanitization.
   */
  function enforceSandboxCsp(html) {
    const raw = String(html == null ? "" : html);
    const metaTag = `<meta http-equiv="Content-Security-Policy" content="${SANDBOX_CSP}" />`;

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
          meta.setAttribute("content", SANDBOX_CSP);
          head.insertBefore(doc.createTextNode("\n  "), head.firstChild);
          head.insertBefore(meta, head.firstChild);
          head.insertBefore(doc.createTextNode("\n  "), head.firstChild);
          return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
        }
      } catch (_) {
        // Fall through to regex sanitization fallback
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

  /**
   * Elevated original editorial webpage ("Lumen."):
   * Botanical geometric SVG floats directly on the clean white canvas (no outer decorative box),
   * clear editorial typography, borderless billing switch, and open-air pricing separated by hairline.
   */
  function buildLumenPageHtml(version) {
    const isV2 = version === "v2";
    const circleOuter = isV2 ? "#dce4da" : "#ecefe6";
    const leafFill = isV2 ? "#4c6e54" : "#9db195";
    const circleInner = isV2 ? "#c7d4c4" : "#d9e2d2";
    const stemStroke = isV2 ? "#1e3224" : "#4e6952";
    const kickerText = isV2 ? "A calmer workspace · v2" : "A little more clarity.";
    const teamStrip = isV2
      ? `<p class="team-line">v2 新增 · Pro 方案现已包含团队共享空间、无限协作成员与 90 天历史版本。</p>`
      : "";

    return enforceSandboxCsp(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Lumen. — Pricing (${version})</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "PingFang SC", sans-serif;
      color: #16191e;
      background: #ffffff;
      -webkit-font-smoothing: antialiased;
    }
    .page {
      max-width: 680px;
      margin: 0 auto;
      padding: 20px 30px 32px;
    }
    .nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }
    .brand {
      font-size: 16px;
      font-weight: 720;
      letter-spacing: -0.03em;
      color: #16191e;
    }
    .nav-link { font-size: 13px; color: #7c838f; text-decoration: none; }
    /* section:hero */
    .hero { text-align: center; margin-bottom: 14px; }
    .kicker { font-size: 13.5px; color: #737b87; margin: 0 0 8px; }
    .hero h1 {
      margin: 0 0 8px;
      font-size: clamp(26px, 4.6vw, 34px);
      font-weight: 720;
      line-height: 1.18;
      letter-spacing: -0.035em;
      color: #13161b;
    }
    .hero-sub { margin: 0; font-size: 13.5px; color: #78808c; }
    /* Original Botanical SVG Directly on Page Surface (Zero Decorative Box Frame) */
    .art-figure {
      margin: 18px auto 16px;
      display: flex;
      justify-content: center;
    }
    .art-svg { width: 196px; height: 146px; display: block; }
    /* section:pricing */
    .billing-bar {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 14px;
      margin-bottom: 18px;
    }
    .b-tab {
      appearance: none;
      border: 0;
      background: transparent;
      padding: 4px 2px;
      font: inherit;
      font-size: 13px;
      color: #828a96;
      cursor: pointer;
    }
    .b-tab.is-on { color: #15191f; font-weight: 640; }
    .b-save { color: #1e5f3d; font-weight: 600; }
    .plans {
      border-top: 1px solid #eceef2;
      padding-top: 20px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 28px;
    }
    .plan {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .plan-name { font-size: 13px; color: #5b6370; font-weight: 560; }
    .price-line { display: flex; align-items: baseline; gap: 4px; }
    .amount {
      font-size: 30px;
      font-weight: 720;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      color: #14181d;
    }
    .unit { font-size: 13px; color: #7c838f; }
    .meta { margin: 0 0 8px; font-size: 12.5px; color: #7c838f; min-height: 17px; }
    .cta {
      width: 100%;
      padding: 9px 12px;
      border-radius: 8px;
      border: 0;
      background: #f2f3f0;
      color: #20262b;
      font: inherit;
      font-size: 13px;
      font-weight: 560;
      cursor: pointer;
    }
    .cta:hover { background: #e8eae5; }
    .plan.is-pro .cta { background: #1f3326; color: #ffffff; }
    .plan.is-pro .cta:hover { background: #17271c; }
    .team-line {
      margin: 16px 0 0;
      padding-top: 12px;
      border-top: 1px solid #f0f2f5;
      text-align: center;
      font-size: 12.5px;
      color: #425949;
    }
    .toast {
      margin-top: 10px;
      text-align: center;
      font-size: 12px;
      color: #1e5f3d;
      min-height: 16px;
    }
    @media (max-width: 440px) {
      .page { padding: 16px 18px 26px; }
      .plans { grid-template-columns: 1fr; gap: 20px; }
      .art-svg { width: 168px; height: 126px; }
    }
  </style>
</head>
<body>
  <div class="page">
    <nav class="nav">
      <span class="brand">Lumen.</span>
      <a class="nav-link" href="#pricing">Pricing</a>
    </nav>

    <header class="hero">
      <p class="kicker">${kickerText}</p>
      <h1>让知识自然生长。</h1>
      <p class="hero-sub">为每一个创造中的团队。</p>
    </header>

    <figure class="art-figure" aria-label="Lumen 植物几何图形">
      <svg class="art-svg" viewBox="0 0 196 146" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
        <circle cx="102" cy="76" r="54" fill="${circleOuter}"/>
        <path d="M40 112C35 84 64 42 114 26C138 18 152 25 149 42C145 72 111 116 58 122C47 123 42 119 40 112Z" fill="${leafFill}" fill-opacity="0.9"/>
        <circle cx="118" cy="68" r="29" fill="${circleInner}"/>
        <path d="M68 128C70 80 96 38 142 22" stroke="${stemStroke}" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M52 80L78 90M92 78L124 72" stroke="${stemStroke}" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.55"/>
      </svg>
    </figure>

    <section id="pricing" aria-label="方案与计费">
      <div class="billing-bar" role="group" aria-label="切换月付或年付">
        <button type="button" class="b-tab" id="btn-m">月付</button>
        <button type="button" class="b-tab is-on" id="btn-a">年付 · <span class="b-save">省20%</span></button>
      </div>
      <div class="plans">
        <div class="plan">
          <div class="plan-name">Starter</div>
          <div class="price-line"><span class="amount">¥0</span><span class="unit">/月</span></div>
          <p class="meta">个人笔记与基础多端同步</p>
          <button type="button" class="cta" data-pick="Starter">开始使用</button>
        </div>
        <div class="plan is-pro">
          <div class="plan-name">Pro</div>
          <div class="price-line"><span class="amount" id="pro-amt">¥96</span><span class="unit">/月</span></div>
          <p class="meta" id="pro-sub">每年支付 ¥1,152</p>
          <button type="button" class="cta" id="pro-cta" data-pick="Pro">选择方案</button>
        </div>
      </div>
      ${teamStrip}
      <div class="toast" id="pick-toast" role="status" aria-live="polite"></div>
    </section>
  </div>

  <!-- section:script -->
  <script>
    let cycle = "annual";
    const btnM = document.getElementById("btn-m");
    const btnA = document.getElementById("btn-a");
    const amt = document.getElementById("pro-amt");
    const sub = document.getElementById("pro-sub");
    const toast = document.getElementById("pick-toast");
    function sync() {
      const annual = cycle === "annual";
      btnM.classList.toggle("is-on", !annual);
      btnA.classList.toggle("is-on", annual);
      amt.textContent = annual ? "¥96" : "¥120";
      sub.textContent = annual ? "每年支付 ¥1,152" : "按月结算 · 每月支付 ¥120";
    }
    btnM.addEventListener("click", () => { cycle = "monthly"; sync(); });
    btnA.addEventListener("click", () => { cycle = "annual"; sync(); });
    document.querySelectorAll("[data-pick]").forEach((b) => {
      b.addEventListener("click", () => {
        toast.textContent = "已选择 " + b.dataset.pick + "（" + (cycle === "annual" ? "年付 ¥1,152/年" : "月付 ¥120/月") + "）";
      });
    });
  <\/script>
</body>
</html>`);
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0;pointer-events:none;";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    } catch (_) {}
  }

  /**
   * Reusable Desktop Split-Pane Resizer (Pointer Drag + Keyboard Arrows + Double-Click Reset).
   * Keeps iframe completely alive and prevents iframe pointer swallowing during drag.
   */
  function bindSplitResizer(opts) {
    const o = Object.assign({
      workspaceEl: null,
      resizerEl: null,
      defaultPct: 44,
      minLeftPx: 280,
      minRightPx: 340,
      cssVar: "--ap-left-pct",
      onChange: null
    }, opts || {});

    const ws = o.workspaceEl;
    const handle = o.resizerEl;
    if (!ws || !handle) return { destroy() {} };

    let currentPct = o.defaultPct;
    let dragging = false;

    function applyPct(nextPct) {
      const totalW = ws.getBoundingClientRect().width || 1000;
      const minPct = Math.min(48, (o.minLeftPx / totalW) * 100);
      const maxPct = Math.max(52, 100 - (o.minRightPx / totalW) * 100);
      currentPct = Math.min(maxPct, Math.max(minPct, nextPct));
      ws.style.setProperty(o.cssVar, `${currentPct.toFixed(2)}%`);
      handle.setAttribute("aria-valuenow", String(Math.round(currentPct)));
      if (typeof o.onChange === "function") o.onChange(currentPct);
    }

    handle.setAttribute("role", "separator");
    handle.setAttribute("aria-orientation", "vertical");
    handle.setAttribute("tabindex", "0");
    handle.setAttribute("aria-label", "拖拽或使用左右方向键调整对话与预览宽度");
    handle.setAttribute("aria-valuemin", "24");
    handle.setAttribute("aria-valuemax", "72");
    ws.style.setProperty(o.cssVar, `${currentPct}%`);
    handle.setAttribute("aria-valuenow", String(Math.round(currentPct)));

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      dragging = true;
      ws.classList.add("ap-is-resizing");
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      }
      e.preventDefault();
    };

    const onPointerMove = (e) => {
      if (!dragging) return;
      const rect = ws.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      applyPct(pct);
    };

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      ws.classList.remove("ap-is-resizing");
      if (handle.releasePointerCapture && e && e.pointerId != null) {
        try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
      }
    };

    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); applyPct(currentPct - 4); }
      else if (e.key === "ArrowRight") { e.preventDefault(); applyPct(currentPct + 4); }
      else if (e.key === "Home") { e.preventDefault(); applyPct(28); }
      else if (e.key === "End") { e.preventDefault(); applyPct(68); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); applyPct(o.defaultPct); }
    };

    const onDblClick = () => applyPct(o.defaultPct);

    handle.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    handle.addEventListener("keydown", onKeyDown);
    handle.addEventListener("dblclick", onDblClick);

    return {
      setPct: applyPct,
      getPct: () => currentPct,
      destroy() {
        handle.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", endDrag);
        window.removeEventListener("pointercancel", endDrag);
        handle.removeEventListener("keydown", onKeyDown);
        handle.removeEventListener("dblclick", onDblClick);
      }
    };
  }

  /* ==========================================================================
   * REUSABLE EXTERNAL FACTORY: window.MotionLabArtifactPreview.create()
   * Persistent iframe DOM: NEVER destroys/reloads iframe on resize, fullscreen,
   * mode toggle, or menu interactions.
   * ========================================================================== */
  function create(container, userConfig) {
    const cfg = Object.assign({
      title: "Pricing page",
      version: "v1",
      html: buildLumenPageHtml("v1"),
      status: "ready",
      mode: "preview",
      viewport: "desktop",
      collapsed: false,
      fullscreen: false,
      embedded: true,
      allowCollapse: true,
      sandbox: "allow-scripts", // Strict isolation: never allow-same-origin
      onCollapseChange: null,
      onReload: null,
      onCopySource: null,
      onStateChange: null
    }, userConfig || {});

    let title = cfg.title;
    let version = cfg.version;
    let htmlSrc = enforceSandboxCsp(cfg.html);
    let status = cfg.status;
    let mode = cfg.mode === "code" ? "code" : "preview";
    let viewport = cfg.viewport === "mobile" ? "mobile" : "desktop";
    let collapsed = Boolean(cfg.collapsed);
    let fullscreen = Boolean(cfg.fullscreen);
    const safeSandbox = sanitizeSandboxTokens(cfg.sandbox);
    let moreOpen = false;
    let focusSection = "all";
    let chipTimer = null;
    let updateTimer = null;
    let destroyed = false;

    // Build persistent DOM skeleton ONCE so iframe never gets torn down
    container.innerHTML = `
      <section class="ap-root${cfg.embedded ? "" : " is-standalone"}" aria-label="${esc(title)} 预览工作区">
        <header class="ap-head">
          <div class="ap-head-left">
            <div class="ap-tabs" role="group" aria-label="切换预览或代码">
              <button type="button" class="ap-tab-btn" data-ap-mode="preview" aria-pressed="${mode === "preview"}">Preview</button>
              <button type="button" class="ap-tab-btn" data-ap-mode="code" aria-pressed="${mode === "code"}">Code</button>
            </div>
            <span class="ap-status-chip" data-ap-chip role="status" aria-live="polite"></span>
          </div>
          <div class="ap-head-controls">
            <button type="button" class="ap-icon-btn" data-ap-vp="desktop" data-tip="桌面端" aria-label="桌面端视图" aria-pressed="${viewport === "desktop"}">${ICONS.desktop}</button>
            <button type="button" class="ap-icon-btn" data-ap-vp="mobile" data-tip="移动端 375px" aria-label="移动端 375px 视图" aria-pressed="${viewport === "mobile"}">${ICONS.mobile}</button>
            <span class="ap-sep" data-ap-vp-sep aria-hidden="true"></span>
            <button type="button" class="ap-icon-btn" data-ap-act="fullscreen" data-tip="全屏查看" aria-label="全屏查看">${ICONS.expand}</button>
            <button type="button" class="ap-icon-btn" data-ap-act="more" data-tip="更多操作" aria-label="更多操作" aria-haspopup="menu" aria-expanded="false">${ICONS.more}</button>
            ${cfg.allowCollapse ? `<button type="button" class="ap-icon-btn" data-ap-act="collapse" data-tip="收起预览" aria-label="收起预览">${ICONS.close}</button>` : ""}
            <div class="ap-more-menu" data-ap-menu role="menu" hidden>
              <button type="button" class="ap-menu-item" role="menuitem" data-ap-act="copy">
                <span class="ap-menu-left">${ICONS.copy}<span>复制源码</span></span>
                <span class="ap-menu-meta">HTML</span>
              </button>
              <button type="button" class="ap-menu-item" role="menuitem" data-ap-act="reload">
                <span class="ap-menu-left">${ICONS.refresh}<span>重新加载预览</span></span>
                <span class="ap-menu-meta" data-ap-ver-meta>${esc(version)}</span>
              </button>
              <div class="ap-menu-sep" role="separator"></div>
              <div class="ap-sandbox-box">
                <strong>独立沙箱隔离运行</strong>
                <span>启用 <code>sandbox="${esc(safeSandbox)}"</code> 与严格 CSP（禁止外部请求、弹窗与同源访问）。</span>
              </div>
            </div>
          </div>
        </header>
        <div class="ap-stage">
          <div class="ap-preview-canvas" data-ap-preview-wrap data-vp="${viewport}"${mode !== "preview" ? " hidden" : ""}>
            <div class="ap-frame-shell" data-ap-frame-shell data-vp="${viewport}">
              <iframe
                class="ap-iframe"
                data-ap-iframe
                sandbox="${esc(safeSandbox)}"
                referrerpolicy="no-referrer"
                title="${esc(title)} 安全沙箱预览"
              ></iframe>
              <div class="ap-state-overlay" data-ap-gen hidden role="status" aria-live="polite">
                <div class="ap-skel">
                  <div class="ap-skel-bar" style="width:44%;margin:0 auto;"></div>
                  <div class="ap-skel-box"></div>
                  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                    <div class="ap-skel-box" style="height:102px"></div>
                    <div class="ap-skel-box" style="height:102px"></div>
                  </div>
                </div>
                <span style="font-size:13px;color:var(--ap-ink-2)">正在构建页面预览…</span>
              </div>
              <div class="ap-state-overlay" data-ap-err hidden role="alert">
                <div class="ap-err-card">
                  <h3 class="ap-err-title">预览未能正常加载</h3>
                  <p class="ap-err-desc">沙箱渲染遇到模拟异常。你可以重新加载预览，或切换到 Code 查看当前源码。</p>
                  <button type="button" class="ap-cta" data-ap-act="reload">重新加载</button>
                </div>
              </div>
            </div>
            <div class="ap-update-pill" data-ap-updating role="status" aria-live="polite">
              <span class="ap-spinner" aria-hidden="true"></span>
              <span>正在更新预览…</span>
            </div>
          </div>

          <div class="ap-code-view" data-ap-code-wrap${mode === "code" ? "" : " hidden"}>
            <div class="ap-code-subbar">
              <div class="ap-code-jumps" role="group" aria-label="代码区域聚焦">
                <button type="button" class="ap-jump-chip is-active" data-ap-sec="all">全部源码</button>
                <button type="button" class="ap-jump-chip" data-ap-sec="hero">Hero 版式</button>
                <button type="button" class="ap-jump-chip" data-ap-sec="pricing">定价区块</button>
                <button type="button" class="ap-jump-chip" data-ap-sec="script">切换逻辑</button>
              </div>
              <span data-ap-line-meta style="font-size:11.5px;color:var(--ap-ink-3);font-family:var(--ml-font-mono)"></span>
            </div>
            <div class="ap-code-scroll" data-ap-code-scroll></div>
          </div>
        </div>
      </section>
    `;

    const rootEl = container.querySelector(".ap-root");
    const chipEl = container.querySelector("[data-ap-chip]");
    const menuEl = container.querySelector("[data-ap-menu]");
    const moreBtn = container.querySelector('[data-ap-act="more"]');
    const fsBtn = container.querySelector('[data-ap-act="fullscreen"]');
    const verMeta = container.querySelector("[data-ap-ver-meta]");
    const previewWrap = container.querySelector("[data-ap-preview-wrap]");
    const frameShell = container.querySelector("[data-ap-frame-shell]");
    const iframeEl = container.querySelector("[data-ap-iframe]");
    const genOverlay = container.querySelector("[data-ap-gen]");
    const errOverlay = container.querySelector("[data-ap-err]");
    const updatingPill = container.querySelector("[data-ap-updating]");
    const codeWrap = container.querySelector("[data-ap-code-wrap]");
    const codeScroll = container.querySelector("[data-ap-code-scroll]");
    const lineMeta = container.querySelector("[data-ap-line-meta]");

    function emitState(reason) {
      if (typeof cfg.onStateChange === "function") {
        cfg.onStateChange({ title, version, status, mode, viewport, collapsed, fullscreen, reason });
      }
    }

    function flashChip(msg) {
      chipEl.textContent = msg;
      chipEl.classList.add("is-visible");
      if (chipTimer) window.clearTimeout(chipTimer);
      chipTimer = window.setTimeout(() => {
        chipEl.classList.remove("is-visible");
      }, 1700);
    }

    function syncCodeView() {
      const lines = htmlSrc.split("\n");
      lineMeta.textContent = `index.html · ${lines.length} 行`;
      let range = null;
      if (focusSection === "hero") {
        const idx = lines.findIndex((l) => l.includes("section:hero"));
        if (idx >= 0) range = [idx, Math.min(lines.length - 1, idx + 15)];
      } else if (focusSection === "pricing") {
        const idx = lines.findIndex((l) => l.includes("section:pricing"));
        if (idx >= 0) range = [idx, Math.min(lines.length - 1, idx + 18)];
      } else if (focusSection === "script") {
        const idx = lines.findIndex((l) => l.includes("section:script"));
        if (idx >= 0) range = [idx, Math.min(lines.length - 1, idx + 16)];
      }
      codeScroll.classList.toggle("has-focus", Boolean(range));
      codeScroll.innerHTML = lines.map((line, i) => {
        const focused = range ? (i >= range[0] && i <= range[1]) : false;
        return `<div class="ap-code-line${focused ? " is-focused" : ""}"><span class="ap-ln">${i + 1}</span><span class="ap-src">${esc(line)}</span></div>`;
      }).join("");
      container.querySelectorAll("[data-ap-sec]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.apSec === focusSection);
      });
      if (range) {
        const firstFocused = codeScroll.querySelector(".ap-code-line.is-focused");
        if (firstFocused) firstFocused.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }

    function syncUi(reloadIframe) {
      if (destroyed) return;
      rootEl.dataset.apStatus = status;
      rootEl.classList.toggle("is-collapsed", collapsed);
      rootEl.classList.toggle("is-fullscreen", fullscreen);

      container.querySelectorAll("[data-ap-mode]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.apMode === mode));
      });
      const showVp = mode === "preview";
      container.querySelectorAll("[data-ap-vp], [data-ap-vp-sep]").forEach((el) => {
        el.style.display = showVp ? "" : "none";
      });
      container.querySelectorAll("[data-ap-vp]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.apVp === viewport));
      });

      fsBtn.innerHTML = fullscreen ? ICONS.shrink : ICONS.expand;
      fsBtn.setAttribute("data-tip", fullscreen ? "退出全屏" : "全屏查看");
      fsBtn.setAttribute("aria-label", fullscreen ? "退出全屏" : "全屏查看");
      moreBtn.setAttribute("aria-expanded", String(moreOpen));
      menuEl.hidden = !moreOpen;
      verMeta.textContent = version;

      previewWrap.hidden = mode !== "preview";
      codeWrap.hidden = mode !== "code";
      previewWrap.dataset.vp = viewport;
      frameShell.dataset.vp = viewport;

      genOverlay.hidden = status !== "generating";
      errOverlay.hidden = status !== "error";
      updatingPill.classList.toggle("is-visible", status === "updating");

      if (reloadIframe) {
        iframeEl.srcdoc = htmlSrc;
      }
      if (mode === "code") syncCodeView();
    }

    const onClick = (e) => {
      const modeBtn = e.target.closest("[data-ap-mode]");
      if (modeBtn) {
        mode = modeBtn.dataset.apMode;
        moreOpen = false;
        syncUi(false);
        emitState("mode-change");
        return;
      }
      const vpBtn = e.target.closest("[data-ap-vp]");
      if (vpBtn) {
        viewport = vpBtn.dataset.apVp;
        moreOpen = false;
        syncUi(false);
        emitState("viewport-change");
        return;
      }
      const secBtn = e.target.closest("[data-ap-sec]");
      if (secBtn) {
        focusSection = secBtn.dataset.apSec;
        syncCodeView();
        emitState("code-section-focus");
        return;
      }
      const actBtn = e.target.closest("[data-ap-act]");
      if (actBtn) {
        const act = actBtn.dataset.apAct;
        if (act === "more") {
          moreOpen = !moreOpen;
          syncUi(false);
        } else if (act === "copy") {
          copyText(htmlSrc);
          moreOpen = false;
          syncUi(false);
          flashChip("已复制源码");
          if (typeof cfg.onCopySource === "function") cfg.onCopySource(htmlSrc);
        } else if (act === "reload") {
          moreOpen = false;
          status = "updating";
          syncUi(false);
          if (updateTimer) window.clearTimeout(updateTimer);
          updateTimer = window.setTimeout(() => {
            if (destroyed) return;
            status = "ready";
            syncUi(true);
            flashChip("已重新加载");
            if (typeof cfg.onReload === "function") cfg.onReload(api);
            emitState("reloaded");
          }, 260);
        } else if (act === "fullscreen") {
          fullscreen = !fullscreen;
          moreOpen = false;
          syncUi(false);
          emitState("fullscreen-toggle");
        } else if (act === "collapse") {
          setCollapsed(true);
        }
        return;
      }
      if (moreOpen && !e.target.closest("[data-ap-menu]")) {
        moreOpen = false;
        syncUi(false);
      }
    };

    const onDocKeyDown = (e) => {
      if (e.key === "Escape") {
        if (moreOpen) { moreOpen = false; syncUi(false); return; }
        if (fullscreen) { fullscreen = false; syncUi(false); emitState("fullscreen-esc"); }
      }
    };

    container.addEventListener("click", onClick);
    document.addEventListener("keydown", onDocKeyDown);

    function setCollapsed(next) {
      collapsed = Boolean(next);
      if (collapsed) { fullscreen = false; moreOpen = false; }
      syncUi(false);
      if (typeof cfg.onCollapseChange === "function") cfg.onCollapseChange(collapsed);
      emitState(collapsed ? "collapsed" : "expanded");
    }

    function setArtifact(nextObj, opts) {
      const o = opts || {};
      if (nextObj.title) title = nextObj.title;
      if (nextObj.version) version = nextObj.version;
      if (typeof nextObj.html === "string") htmlSrc = enforceSandboxCsp(nextObj.html);
      if (o.continuousUpdate) {
        status = "updating";
        syncUi(false);
        if (updateTimer) window.clearTimeout(updateTimer);
        updateTimer = window.setTimeout(() => {
          if (destroyed) return;
          status = "ready";
          syncUi(true);
          flashChip(`已更新至 ${version}`);
          emitState("host-updated");
        }, 320);
      } else {
        status = "ready";
        syncUi(true);
        emitState("artifact-set");
      }
    }

    const api = {
      rootEl,
      iframeEl,
      setArtifact,
      setStatus(next) { status = next; syncUi(false); emitState("status-change"); },
      setMode(next) { mode = next; syncUi(false); emitState("mode-change"); },
      setViewport(next) { viewport = next; syncUi(false); emitState("viewport-change"); },
      setCollapsed,
      setFullscreen(next) { fullscreen = Boolean(next); syncUi(false); emitState("fullscreen-change"); },
      getState: () => ({ title, version, status, mode, viewport, collapsed, fullscreen }),
      destroy() {
        destroyed = true;
        if (chipTimer) window.clearTimeout(chipTimer);
        if (updateTimer) window.clearTimeout(updateTimer);
        container.removeEventListener("click", onClick);
        document.removeEventListener("keydown", onDocKeyDown);
        container.innerHTML = "";
      }
    };

    syncUi(true);
    return api;
  }

  window.MotionLabArtifactPreview = {
    create,
    bindSplitResizer,
    enforceSandboxCsp,
    sanitizeSandboxTokens,
    buildLumenPageHtml
  };

  /* ==========================================================================
   * MOTION LAB COMPONENT REGISTRY ENTRY (18 of 18)
   * ========================================================================== */
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "artifact-preview",
    title: "Artifact Preview",
    category: "AI Interface",
    sourceFile: "assets/js/components/artifact-preview.js",
    tagline: "Unified AI workspace preview pane with strict iframe sandbox isolation, clear Preview/Code switching, frequency-ordered toolbar, draggable desktop split-pane handle that preserves live iframe state, and responsive mobile viewports.",
    triggers: "Preview / Code · Desktop / Mobile · Drag Split Divider · Fullscreen · More Menu (Copy / Reload / Sandbox Info) · Collapse / Restore",
    tokens: "--ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-accent; --ml-color-success; --ml-r-8; --ml-r-12; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: true, pause: false },
    controls: [
      {
        key: "mode",
        label: "Active View",
        type: "select",
        value: "preview",
        options: [
          { value: "preview", label: "Preview (Live Sandbox)" },
          { value: "code", label: "Code (Read-Only Spotlight)" }
        ]
      },
      {
        key: "viewport",
        label: "Preview Width",
        type: "select",
        value: "desktop",
        options: [
          { value: "desktop", label: "Desktop (Edge-to-Edge)" },
          { value: "mobile", label: "Mobile (375px Frame)" }
        ]
      },
      {
        key: "version",
        label: "Artifact Version",
        type: "select",
        value: "v1",
        options: [
          { value: "v1", label: "v1 · Lumen Light Botanical" },
          { value: "v2", label: "v2 · Lumen Deep Botanical + Team" }
        ]
      },
      {
        key: "demoState",
        label: "Lifecycle State",
        type: "select",
        value: "ready",
        options: [
          { value: "ready", label: "Ready" },
          { value: "generating", label: "Generating Skeleton" },
          { value: "updating", label: "Continuous Host Update" },
          { value: "error", label: "Load Failure Recovery" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Unified edge-to-edge workspace right pane (zero nested outer gray/white cards in Desktop mode)",
        "Frequency-ordered toolbar with soft-pill Preview/Code state and tucked More menu",
        "Pointer & keyboard draggable 1px split-pane separator preserving persistent sandbox iframe state"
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
        "--ml-color-accent-soft",
        "--ml-color-success",
        "--ml-color-focus",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-ease-smooth-out",
        "--ml-elevation-sm",
        "--ml-elevation-md"
      ],
      localTokens: [
        "Split-Pane Width Coordination: --ap-left-pct",
        "Responsive Viewport Frame Boundary: --ap-bg / --ap-subtle"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + persistent sandboxed iframe + CSP meta injection)"
      ]
    },
    designNotes: {
      problem: "Preview panels often bury generated webpages inside four nested frames, crowd the top bar with equal-weight developer buttons, destroy and reload the iframe during layout resizes, or grant dangerous allow-same-origin permissions.",
      states: [
        "Ready (Desktop / Mobile) — Edge-to-edge desktop filling or hairline-bounded 375px mobile frame inside a persistent iframe.",
        "Code View — Unified read-only source inspector with section focus spotlights (Hero / Pricing / Script) without destroying the hidden live iframe.",
        "Generating & Continuous Update — Calm skeleton during initial build, and non-blocking bottom-right spinner plus brief toolbar chip when host pushes v2 updates.",
        "Error Recovery — Clean reload card when rendering fails, keeping Code inspection accessible.",
        "Collapsed & Fullscreen — Collapse restores full conversation width while keeping a clickable Artifact resource link in chat; Fullscreen fills viewport with Esc exit."
      ],
      motionPrinciple: "Applies artifact-panel-transition, responsive-preview-resize, and code-focus-spotlight discipline: smooth 260ms width morphs, instant zero-lag pointer split dragging, and complete motion suppression under Reduced Motion.",
      useWhen: [
        "AI webpage builders, HTML/SVG artifact viewers, and dual-pane coding workspaces where users evaluate generated visual output beside conversation."
      ],
      avoidWhen: [
        "Plain markdown chat replies without a visual artifact or code preview."
      ],
      decisions: [
        "Removed outer gray padding, white card bezels, and permanent bottom sandbox bars from Desktop preview so the generated webpage reads naturally.",
        "Ordered toolbar controls by frequency: Preview/Code soft-pill tabs left, Desktop/Mobile + Fullscreen + tucked More menu (Copy / Reload / Sandbox Info) + Close right.",
        "Kept the iframe DOM node persistent across drag resize, viewport toggle, Code tab switch, and Fullscreen so user interaction state inside the generated webpage is never lost.",
        "Hardened isolation via sandbox='allow-scripts' (no allow-same-origin, no popups, no top navigation) plus injected strict CSP blocking external network requests."
      ],
      accessibility: [
        "Implements ARIA separator semantics on the split divider (ArrowLeft / ArrowRight / Home / End / Enter), role='menu' with Esc dismissal on More menu, tooltipped keyboard-focusable icon buttons, and Reduced Motion support."
      ]
    },
    integrationGuide: {
      summary: "Mount an isolated Artifact Preview pane via window.MotionLabArtifactPreview.create(container, config) and optionally wire a draggable split handle via bindSplitResizer(options).",
      configSchema: [
        "title (string) / version (string) / html (string — automatically wrapped with strict sandbox CSP)",
        "mode ('preview' | 'code') / viewport ('desktop' | 'mobile') / status ('ready' | 'generating' | 'updating' | 'error')",
        "embedded (boolean — true removes outer border for unified split shells) / allowCollapse (boolean)",
        "sandbox (string default 'allow-scripts' — never grant allow-same-origin for untrusted AI HTML)"
      ],
      events: [
        "onCollapseChange(collapsed) / onReload(api) / onCopySource(html) / onStateChange(snapshot)"
      ],
      lifecycle: [
        "Instance methods: setArtifact(payload, opts) / setStatus(s) / setMode(m) / setViewport(vp) / setCollapsed(b) / setFullscreen(b) / getState() / destroy()",
        "bindSplitResizer returns handle API (setPct / getPct / destroy) and cleanly unbinds pointer & keyboard listeners."
      ],
      hostSnippet: "const cfg = {};\ncfg.title = 'Pricing page';\ncfg.version = 'v1';\ncfg.html = generatedHtmlString;\ncfg.embedded = true;\ncfg.onCollapseChange = (c) => splitEl.classList.toggle('is-collapsed', c);\nconst preview = window.MotionLabArtifactPreview.create(document.getElementById('preview-pane'), cfg);\nconst splitCfg = {};\nsplitCfg.workspaceEl = splitEl;\nsplitCfg.resizerEl = dividerEl;\nsplitCfg.defaultPct = 44;\nconst split = window.MotionLabArtifactPreview.bindSplitResizer(splitCfg);"
    },
    getExportCode(p) {
      const params = p || {};
      const mode = params.mode === "code" ? "code" : "preview";
      const vp = params.viewport === "mobile" ? "mobile" : "desktop";
      const ver = params.version === "v2" ? "v2" : "v1";
      const allowedStates = ["ready", "generating", "updating", "error"];
      const demoState = allowedStates.includes(params.demoState) ? params.demoState : "ready";
      const isCode = mode === "code";

      const html = `<div class="ap-mini-shell" id="ap-shell">
  <div class="ap-mini-bar">
    <div class="ap-mini-tabs" role="group" aria-label="Switch preview or code">
      <button type="button" data-m="preview" class="${!isCode ? "is-on" : ""}" aria-pressed="${!isCode}">Preview</button>
      <button type="button" data-m="code" class="${isCode ? "is-on" : ""}" aria-pressed="${isCode}">Code</button>
    </div>
    <div class="ap-mini-tools">
      <div class="ap-mini-vp" id="ap-vp-bar"${isCode ? " hidden" : ""}>
        <button type="button" data-vp="desktop" class="${vp === "desktop" ? "is-on" : ""}" aria-pressed="${vp === "desktop"}">Desktop</button>
        <button type="button" data-vp="mobile" class="${vp === "mobile" ? "is-on" : ""}" aria-pressed="${vp === "mobile"}">Mobile 375px</button>
      </div>
      <button type="button" id="ap-reload">Reload</button>
      <button type="button" id="ap-copy">Copy HTML</button>
    </div>
  </div>
  <div class="ap-mini-stage" id="ap-stage" data-vp="${vp}" data-state="${demoState}">
    <div class="ap-mini-preview" id="ap-preview"${isCode ? " hidden" : ""}>
      <iframe id="ap-ifr" sandbox="allow-scripts" referrerpolicy="no-referrer" title="Sandboxed Artifact Preview"${isCode ? " hidden" : ""}></iframe>
      <div class="ap-mini-overlay" id="ap-gen"${demoState === "generating" ? "" : " hidden"} role="status" aria-live="polite">
        <div class="ap-mini-skel"></div>
        <span>正在构建页面预览…</span>
      </div>
      <div class="ap-mini-overlay" id="ap-err"${demoState === "error" ? "" : " hidden"} role="alert">
        <p style="margin:0 0 10px;font-weight:600;">预览未能正常加载</p>
        <button type="button" id="ap-err-retry" class="ap-mini-cta">重新加载</button>
      </div>
      <div class="ap-mini-pill" id="ap-upd"${demoState === "updating" ? "" : " hidden"} role="status" aria-live="polite">正在更新预览…</div>
    </div>
    <pre id="ap-code"${isCode ? "" : " hidden"}></pre>
  </div>
</div>`;
      const css = `[hidden] { display: none !important; }
.ap-mini-shell { max-width: 780px; margin: 20px auto; border: 1px solid #e2e5ec; border-radius: 12px; overflow: hidden; font-family: system-ui, sans-serif; background: #fff; color: #16191e; }
.ap-mini-bar { min-height: 44px; padding: 6px 14px; border-bottom: 1px solid #e2e5ec; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.ap-mini-tabs, .ap-mini-tools, .ap-mini-vp { display: flex; align-items: center; gap: 6px; }
.ap-mini-bar button { border: 0; background: transparent; padding: 5px 10px; border-radius: 7px; font: inherit; font-size: 12.5px; cursor: pointer; color: #667085; }
.ap-mini-bar button:hover { background: #f6f7f9; color: #111318; }
.ap-mini-bar button.is-on { background: #f2f4f7; color: #111318; font-weight: 600; }
.ap-mini-stage { min-height: 420px; position: relative; background: #fff; }
.ap-mini-preview { position: relative; min-height: 420px; display: flex; justify-content: center; background: #fff; }
.ap-mini-stage[data-vp="mobile"] .ap-mini-preview { background: #f6f7f9; padding: 16px; }
#ap-ifr { width: 100%; min-height: 420px; border: 0; background: #fff; transition: width 260ms cubic-bezier(0.22, 1, 0.36, 1); }
.ap-mini-stage[data-vp="mobile"] #ap-ifr { width: 375px; border: 1px solid #d5dae3; border-radius: 12px; }
.ap-mini-overlay { position: absolute; inset: 0; background: rgba(255,255,255,0.94); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; font-size: 13px; color: #5b6370; }
.ap-mini-skel { width: 220px; height: 96px; border-radius: 10px; background: linear-gradient(90deg, #eff1f5 25%, #e5e8ef 50%, #eff1f5 75%); }
.ap-mini-cta { border: 0; border-radius: 8px; padding: 8px 14px; background: #14171f; color: #fff; font: inherit; font-size: 12.5px; cursor: pointer; }
.ap-mini-pill { position: absolute; right: 14px; bottom: 14px; padding: 6px 12px; border-radius: 999px; background: #14171f; color: #fff; font-size: 12px; }
#ap-code { width: 100%; min-height: 420px; margin: 0; padding: 14px; box-sizing: border-box; font-family: ui-monospace, monospace; font-size: 12px; line-height: 1.6; overflow: auto; }`;
      const js = `const STRICT_CSP = ${JSON.stringify(SANDBOX_CSP)};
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
function enforceStrictCsp(html) {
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
const version = ${JSON.stringify(ver)};
const rawDoc = '<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><style>body{font-family:system-ui,sans-serif;text-align:center;padding:36px 20px;color:#16191e;background:#fff;}h1{font-size:28px;margin:8px 0;}.meta{color:#737b87;font-size:13px;}</style></head><body><p class="meta">Lumen. · ' + version + '</p><h1>让知识自然生长。</h1><p class="meta">sandbox="allow-scripts" · Strict CSP</p></body></html>';
const src = enforceStrictCsp(rawDoc);
let mode = ${JSON.stringify(mode)};
let vp = ${JSON.stringify(vp)};
let state = ${JSON.stringify(demoState)};
const stage = document.getElementById("ap-stage");
const preview = document.getElementById("ap-preview");
const vpBar = document.getElementById("ap-vp-bar");
const ifr = document.getElementById("ap-ifr");
const code = document.getElementById("ap-code");
const genEl = document.getElementById("ap-gen");
const errEl = document.getElementById("ap-err");
const updEl = document.getElementById("ap-upd");
ifr.srcdoc = src;
code.textContent = src;
function sync() {
  const isCode = mode === "code";
  preview.hidden = isCode;
  ifr.hidden = isCode;
  vpBar.hidden = isCode;
  code.hidden = !isCode;
  stage.dataset.vp = vp;
  stage.dataset.state = state;
  genEl.hidden = state !== "generating";
  errEl.hidden = state !== "error";
  updEl.hidden = state !== "updating";
  document.querySelectorAll("[data-m]").forEach((b) => {
    const on = b.dataset.m === mode;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-pressed", String(on));
  });
  document.querySelectorAll("[data-vp]").forEach((b) => {
    const on = b.dataset.vp === vp;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-pressed", String(on));
  });
}
function reloadPreview() {
  state = "updating";
  sync();
  setTimeout(() => {
    state = "ready";
    ifr.srcdoc = src;
    sync();
  }, 240);
}
document.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.m; sync(); }));
document.querySelectorAll("[data-vp]").forEach((b) => b.addEventListener("click", () => { vp = b.dataset.vp; sync(); }));
document.getElementById("ap-reload").addEventListener("click", reloadPreview);
document.getElementById("ap-err-retry").addEventListener("click", reloadPreview);
document.getElementById("ap-copy").addEventListener("click", (e) => {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(src).catch(() => {});
  const btn = e.currentTarget;
  btn.textContent = "Copied";
  setTimeout(() => { btn.textContent = "Copy HTML"; }, 1200);
});
sync();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const p = ctx.params || {};
      const isGallery = Boolean(container.closest(".ml-comp-stage"));
      if (isGallery) {
        container.innerHTML = `
          <div class="ap-gallery-card">
            <div class="ap-gallery-head">
              <span style="font-weight:620;">Preview <span style="color:var(--ml-color-text-muted);font-weight:400;margin-left:8px;">Code</span></span>
              <span style="color:var(--ml-color-text-muted);font-family:var(--ml-font-mono);">sandbox</span>
            </div>
            <div class="ap-gallery-body">
              <div class="ap-gallery-h">让知识自然生长。</div>
              <svg width="112" height="76" viewBox="0 0 196 146" fill="none" aria-hidden="true">
                <circle cx="102" cy="76" r="54" fill="#ecefe6"/>
                <path d="M40 112C35 84 64 42 114 26C138 18 152 25 149 42C145 72 111 116 58 122C47 123 42 119 40 112Z" fill="#9db195" fill-opacity="0.9"/>
                <circle cx="118" cy="68" r="29" fill="#d9e2d2"/>
                <path d="M68 128C70 80 96 38 142 22" stroke="#4e6952" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </div>
          </div>
        `;
        return { setParam() {}, reset() {}, replay() {}, getStateSummary: () => "ready", destroy() { container.innerHTML = ""; } };
      }

      const wrap = document.createElement("div");
      wrap.style.width = "100%";
      container.appendChild(wrap);
      const inst = create(wrap, {
        title: "Pricing page",
        version: String(p.version || "v1"),
        html: buildLumenPageHtml(String(p.version || "v1")),
        mode: String(p.mode || "preview"),
        viewport: String(p.viewport || "desktop"),
        status: String(p.demoState || "ready"),
        embedded: false,
        allowCollapse: false,
        onStateChange(st) {
          if (ctx.emitState) ctx.emitState(`${st.mode} · ${st.viewport} · ${st.version}`);
        }
      });
      if (ctx.emitState) ctx.emitState(`${inst.getState().mode} · ${inst.getState().viewport} · ${inst.getState().version}`);

      return {
        setParam(key, val) {
          if (key === "mode") inst.setMode(String(val));
          else if (key === "viewport") inst.setViewport(String(val));
          else if (key === "demoState") inst.setStatus(String(val));
          else if (key === "version") {
            const v = String(val);
            inst.setArtifact({ title: "Pricing page", version: v, html: buildLumenPageHtml(v) }, { continuousUpdate: true });
          }
        },
        replay() {
          const nextV = inst.getState().version === "v1" ? "v2" : "v1";
          inst.setArtifact({ title: "Pricing page", version: nextV, html: buildLumenPageHtml(nextV) }, { continuousUpdate: true });
        },
        reset() {
          inst.setMode("preview");
          inst.setViewport("desktop");
          inst.setArtifact({ title: "Pricing page", version: "v1", html: buildLumenPageHtml("v1") });
        },
        getStateSummary: () => `${inst.getState().mode} · ${inst.getState().viewport} · ${inst.getState().version}`,
        destroy: () => inst.destroy()
      };
    },
    mountContext(container, ctx) {
      const p = ctx.params || {};
      container.innerHTML = `
        <section class="ap-split-shell" aria-label="Lumen Studio 一体化预览工作空间">
          <header class="ap-split-top">
            <span class="ap-split-brand">Lumen Studio</span>
            <div class="ap-mobile-switch" role="group" aria-label="移动端单视图切换">
              <button type="button" class="ap-mobile-tab" data-mob-v="chat" aria-pressed="false">对话</button>
              <button type="button" class="ap-mobile-tab" data-mob-v="preview" aria-pressed="true">预览</button>
            </div>
            <span style="font-size:12px;color:var(--ml-color-text-muted);" data-ctx-draft>Draft 01 · 模拟预览</span>
          </header>
          <div class="ap-split-body" data-ctx-split data-mobile-view="preview">
            <div class="ap-split-left">
              <span style="font-size:12px;color:var(--ml-color-text-muted);">今天</span>
              <div style="padding:10px 13px;border-radius:12px;background:var(--ml-color-surface-subtle);font-size:13.5px;line-height:1.55;">生成产品定价页面，支持月付与年付切换。</div>
              <p style="margin:0;font-size:13.5px;line-height:1.6;color:var(--ml-color-text);">已生成页面，支持拖拽分栏线与移动端切换。</p>
              <button type="button" class="sr-resource-link" data-ctx-restore style="margin-top:2px;">
                <span class="sr-res-text">
                  <span class="sr-res-title">&lt;/&gt; Pricing page</span>
                  <span class="sr-res-meta" data-ctx-sub>HTML · v1</span>
                </span>
                <span class="sr-res-arrow" aria-hidden="true">↗</span>
              </button>
            </div>
            <div class="ap-resizer" data-ctx-resizer></div>
            <div class="ap-split-right" data-ctx-ap-slot></div>
          </div>
        </section>
      `;

      const splitEl = container.querySelector("[data-ctx-split]");
      const resizerEl = container.querySelector("[data-ctx-resizer]");
      const subEl = container.querySelector("[data-ctx-sub]");
      const draftEl = container.querySelector("[data-ctx-draft]");
      const resizer = bindSplitResizer({ workspaceEl: splitEl, resizerEl, defaultPct: 36, minLeftPx: 240, minRightPx: 320 });

      const inst = create(container.querySelector("[data-ctx-ap-slot]"), {
        title: "Pricing page",
        version: String(p.version || "v1"),
        html: buildLumenPageHtml(String(p.version || "v1")),
        mode: String(p.mode || "preview"),
        viewport: String(p.viewport || "desktop"),
        status: String(p.demoState || "ready"),
        embedded: true,
        allowCollapse: true,
        onCollapseChange(c) {
          splitEl.classList.toggle("is-collapsed", c);
          subEl.textContent = c ? `HTML · ${inst.getState().version} · 点击恢复预览` : `HTML · ${inst.getState().version}`;
        },
        onStateChange(st) {
          draftEl.textContent = `Draft ${st.version === "v2" ? "02" : "01"} · 模拟预览`;
          subEl.textContent = st.collapsed ? `HTML · ${st.version} · 点击恢复预览` : `HTML · ${st.version}`;
          if (ctx.emitState) ctx.emitState(`In Context · ${st.mode} · ${st.viewport} · ${st.version}`);
        }
      });

      container.querySelector("[data-ctx-restore]").addEventListener("click", () => {
        inst.setCollapsed(false);
        splitEl.dataset.mobileView = "preview";
        container.querySelectorAll("[data-mob-v]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mobV === "preview")));
      });
      container.querySelectorAll("[data-mob-v]").forEach((btn) => {
        btn.addEventListener("click", () => {
          splitEl.dataset.mobileView = btn.dataset.mobV;
          container.querySelectorAll("[data-mob-v]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        });
      });

      if (ctx.emitState) ctx.emitState(`In Context · ${inst.getState().mode} · ${inst.getState().viewport}`);

      return {
        setParam(key, val) {
          if (key === "mode") inst.setMode(String(val));
          else if (key === "viewport") inst.setViewport(String(val));
          else if (key === "demoState") inst.setStatus(String(val));
          else if (key === "version") {
            const v = String(val);
            inst.setCollapsed(false);
            inst.setArtifact({ title: "Pricing page", version: v, html: buildLumenPageHtml(v) }, { continuousUpdate: true });
          }
        },
        replay() {
          const nextV = inst.getState().version === "v1" ? "v2" : "v1";
          inst.setCollapsed(false);
          inst.setArtifact({ title: "Pricing page", version: nextV, html: buildLumenPageHtml(nextV) }, { continuousUpdate: true });
        },
        reset() {
          inst.setCollapsed(false);
          resizer.setPct(36);
          inst.setMode("preview");
          inst.setViewport("desktop");
          inst.setArtifact({ title: "Pricing page", version: "v1", html: buildLumenPageHtml("v1") });
        },
        getStateSummary: () => `In Context · ${inst.getState().mode} · ${inst.getState().viewport}`,
        destroy() {
          resizer.destroy();
          inst.destroy();
        }
      };
    }
  });
})();
