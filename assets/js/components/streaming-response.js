/*
 * Motion Lab — Streaming Response (Formal Production Component 17 of 18)
 * External API: window.MotionLabStreamingResponse.create(container, config)
 * Borderless unified-canvas reading flow, incremental Markdown + open-air metric blocks,
 * integer-cent precision code sample, scroll-anchor preservation, stop/retry/copy, Reduced Motion.
 */
(function () {
  "use strict";

  const COPY_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.6"/><path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/></svg>';
  const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5"/></svg>';
  const STOP_SVG = '<svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="2" width="8" height="8" rx="1.5"/></svg>';
  const REFRESH_SVG = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.8v2.7h-2.7"/></svg>';
  const DOWN_SVG = '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v10M4 9.5L8 13.5l4-4"/></svg>';
  const CODE_ICON = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 4.5L2.2 8l3.3 3.5M10.5 4.5L13.8 8l-3.3 3.5M8.8 3.2L7.2 12.8"/></svg>';

  const DEFAULT_CHUNKS = [
    "## 定价周期计算方案\n\n",
    "建议以最小货币单位（分）统一计算展示月均价与实际扣款总额，避免浮点误差导致展示金额与结算金额不一致。\n\n",
    ":::metrics\n",
    "月付 | ¥120 | /月 | 每月实付 ¥120.00 |\n",
    "年付 | ¥96 | /月 | 每年实付 ¥1,152.00 | 省 20%\n",
    ":::\n\n",
    "可通过以下整数分计算函数保证展示与扣款严格一致：\n\n",
    "```typescript\n",
    "export function calcPricingCents(monthlyCents: number, annual: boolean) {\n",
    "  // 整数分显式舍入，保证 展示月均 × 12 === 年度实付\n",
    "  const perMonth = annual ? Math.round(monthlyCents * 0.8) : monthlyCents;\n",
    "  return {\n",
    "    billingCycle: annual ? \"annual\" : \"monthly\",\n",
    "    displayMonthlyCents: perMonth,\n",
    "    chargeTotalCents: annual ? perMonth * 12 : perMonth\n",
    "  };\n",
    "}\n",
    "```\n\n",
    "- 结算接口同时接收 `billingCycle` 与 `chargeTotalCents`，后端按相同整数规则二次校验。\n",
    "- 切换计费周期仅更新价格与说明行，保持卡片布局高度稳定。"
  ];

  const GALLERY_MD = [
    "## 定价周期计算方案\n\n",
    ":::metrics\n",
    "月付 | ¥120 | /月 | 每月实付 ¥120 |\n",
    "年付 | ¥96 | /月 | 每年实付 ¥1,152 | 省 20%\n",
    ":::\n\n",
    "```typescript\n",
    "const billedMonthlyCents = Math.round(12000 * 0.8); // 9600\n",
    "const chargeTotalCents = billedMonthlyCents * 12;   // 115200\n",
    "```"
  ].join("");

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function numOr(v, fb) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fb;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function renderInline(text) {
    let s = esc(text);
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s;
  }

  function highlightCode(raw) {
    let out = esc(raw);
    out = out.replace(/(\/\/[^\n]*)/g, '<span class="sr-tok-cmt">$1</span>');
    out = out.replace(/(&quot;[^&]*?&quot;|'[^']*?')/g, '<span class="sr-tok-str">$1</span>');
    out = out.replace(/\b(export|type|function|const|let|if|return|boolean|number|string)\b/g, '<span class="sr-tok-kw">$1</span>');
    out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="sr-tok-num">$1</span>');
    return out;
  }

  function parseMarkdownIncremental(md, isStreaming) {
    const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
    const blocks = [];
    let i = 0;
    let codeIdx = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (line.trim() === ":::metrics") {
        i += 1;
        const items = [];
        while (i < lines.length && lines[i].trim() !== ":::") {
          const parts = lines[i].split("|").map((s) => s.trim());
          if (parts.length >= 2 && parts[0]) {
            const [label, val, unit, sub, tag] = parts;
            items.push(`
              <div class="sr-metric-item">
                <div class="sr-metric-label"><span>${esc(label)}</span>${tag ? `<span class="sr-metric-tag">${esc(tag)}</span>` : ""}</div>
                <div class="sr-metric-val-row"><span class="sr-metric-val">${esc(val)}</span>${unit ? `<span class="sr-metric-unit">${esc(unit)}</span>` : ""}</div>
                ${sub ? `<div class="sr-metric-sub">${esc(sub)}</div>` : ""}
              </div>
            `);
          }
          i += 1;
        }
        if (i < lines.length && lines[i].trim() === ":::") i += 1;
        if (items.length) {
          blocks.push({ type: "metrics", html: `<div class="sr-metrics">${items.join("")}</div>` });
        }
        continue;
      }

      const fenceMatch = line.match(/^```([a-zA-Z0-9_-]*)\s*$/);
      if (fenceMatch) {
        const rawLang = fenceMatch[1] || "text";
        const displayLang = rawLang.toLowerCase() === "typescript" ? "TypeScript" : rawLang;
        i += 1;
        const codeLines = [];
        while (i < lines.length && !lines[i].match(/^```\s*$/)) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length && lines[i].match(/^```\s*$/)) i += 1;
        const codeText = codeLines.join("\n");
        const curCodeIdx = codeIdx++;
        blocks.push({
          type: "code",
          html: `
            <div class="sr-code-block" data-code-idx="${curCodeIdx}">
              <div class="sr-code-head">
                <span class="sr-code-lang">${esc(displayLang)}</span>
                <button type="button" class="sr-code-copy" data-sr-copy-code="${curCodeIdx}" aria-label="复制 ${esc(displayLang)} 代码">${COPY_SVG}<span>复制</span></button>
              </div>
              <pre class="sr-code-pre"><code class="sr-code-el">${highlightCode(codeText)}</code></pre>
            </div>
          `,
          rawCode: codeText
        });
        continue;
      }

      if (!line.trim()) { i += 1; continue; }

      const h2Match = line.match(/^##\s+(.+)$/);
      if (h2Match) {
        blocks.push({ type: "heading", html: `<h2>${renderInline(h2Match[1])}</h2>` });
        i += 1;
        continue;
      }
      const h3Match = line.match(/^###\s+(.+)$/);
      if (h3Match) {
        blocks.push({ type: "heading", html: `<h3>${renderInline(h3Match[1])}</h3>` });
        i += 1;
        continue;
      }

      if (line.match(/^[-*]\s+/)) {
        const items = [];
        while (i < lines.length && lines[i].match(/^[-*]\s+/)) {
          items.push(`<li>${renderInline(lines[i].replace(/^[-*]\s+/, ""))}</li>`);
          i += 1;
        }
        blocks.push({ type: "ul", html: `<ul>${items.join("")}</ul>` });
        continue;
      }

      if (line.match(/^\d+\.\s+/)) {
        const items = [];
        while (i < lines.length && lines[i].match(/^\d+\.\s+/)) {
          items.push(`<li>${renderInline(lines[i].replace(/^\d+\.\s+/, ""))}</li>`);
          i += 1;
        }
        blocks.push({ type: "ol", html: `<ol>${items.join("")}</ol>` });
        continue;
      }

      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        lines[i].trim() !== ":::metrics" &&
        !lines[i].match(/^```/) &&
        !lines[i].match(/^#{2,3}\s+/) &&
        !lines[i].match(/^[-*]\s+/) &&
        !lines[i].match(/^\d+\.\s+/)
      ) {
        pLines.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: "p", html: `<p>${renderInline(pLines.join(" "))}</p>` });
    }

    const codeStore = blocks.filter((b) => b.type === "code").map((b) => b.rawCode);
    let html = blocks.map((b) => b.html).join("");
    if (isStreaming) {
      if (html.endsWith("</p>")) {
        html = html.slice(0, -4) + '<span class="sr-caret" aria-hidden="true"></span></p>';
      } else if (html.endsWith("</li></ul>")) {
        html = html.slice(0, -10) + '<span class="sr-caret" aria-hidden="true"></span></li></ul>';
      } else if (html.endsWith("</li></ol>")) {
        html = html.slice(0, -10) + '<span class="sr-caret" aria-hidden="true"></span></li></ol>';
      } else {
        html += '<p><span class="sr-caret" aria-hidden="true"></span></p>';
      }
    }
    return { html, codeStore };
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

  /* ==========================================================================
   * REUSABLE EXTERNAL FACTORY: window.MotionLabStreamingResponse.create()
   * ========================================================================== */
  function create(container, userConfig) {
    const cfg = Object.assign({
      markdown: "",
      status: "idle",
      errorMessage: "",
      maxHeight: null,
      unbounded: false,
      simulationLabel: "",
      resourceLink: null,
      extraActions: [],
      isReducedMotion: () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onStop: null,
      onRegenerate: null,
      onCopyCode: null,
      onCopyAll: null,
      onStateChange: null
    }, userConfig || {});

    const isUnbounded = Boolean(cfg.unbounded || !cfg.maxHeight);
    let rawMd = String(cfg.markdown || "");
    let status = cfg.status;
    let errorMessage = String(cfg.errorMessage || "");
    let codeStore = [];
    let userScrolledUp = false;
    let programmaticScroll = false;
    let unreadChunks = 0;
    let feedbackText = "";
    let feedbackTimer = null;
    let streamTimer = null;
    let streamToken = 0;
    let destroyed = false;

    const root = document.createElement("article");
    root.className = "sr-root" + (isUnbounded ? " is-unbounded" : "");
    root.setAttribute("aria-label", "AI 流式回答");
    if (!isUnbounded && cfg.maxHeight) {
      root.style.setProperty("--sr-max-height", `${cfg.maxHeight}px`);
    }

    root.innerHTML = `
      <div class="sr-scroll-wrap">
        <div class="sr-viewport" data-sr-viewport${isUnbounded ? "" : ' tabindex="0"'} aria-label="回答正文阅读区">
          <div class="sr-prose" data-sr-prose></div>
          <div class="sr-jump-wrap">
            <button type="button" class="sr-jump-pill" data-sr-jump aria-label="回到底部查看最新内容">
              ${DOWN_SVG}
              <span data-sr-jump-label>回到底部</span>
            </button>
          </div>
        </div>
      </div>
      <div data-sr-error-slot></div>
      <div data-sr-resource-slot></div>
      <div class="sr-actions" data-sr-actions></div>
    `;
    container.innerHTML = "";
    container.appendChild(root);

    const viewport = root.querySelector("[data-sr-viewport]");
    const proseEl = root.querySelector("[data-sr-prose]");
    const jumpBtn = root.querySelector("[data-sr-jump]");
    const jumpLabel = root.querySelector("[data-sr-jump-label]");
    const errorSlot = root.querySelector("[data-sr-error-slot]");
    const resourceSlot = root.querySelector("[data-sr-resource-slot]");
    const actionsEl = root.querySelector("[data-sr-actions]");

    const activeTimers = new Set();
    let scrollResetTimer = null;

    function scheduleTimer(fn, ms) {
      const tid = window.setTimeout(() => {
        activeTimers.delete(tid);
        if (!destroyed) fn();
      }, ms);
      activeTimers.add(tid);
      return tid;
    }

    function clearTrackedTimers() {
      if (scrollResetTimer) {
        window.clearTimeout(scrollResetTimer);
        scrollResetTimer = null;
      }
      activeTimers.forEach((tid) => window.clearTimeout(tid));
      activeTimers.clear();
    }

    function clearStreamTimer() {
      if (streamTimer) { window.clearTimeout(streamTimer); streamTimer = null; }
    }

    function showBriefFeedback(msg) {
      feedbackText = msg;
      const noteEl = actionsEl.querySelector("[data-sr-fb]");
      if (noteEl) noteEl.textContent = msg;
      if (feedbackTimer) window.clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(() => {
        feedbackText = "";
        const n = actionsEl.querySelector("[data-sr-fb]");
        if (n) n.textContent = "";
      }, 1600);
    }

    function isNearBottom() {
      if (isUnbounded) return true;
      return viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 24;
    }

    function updateJumpPill() {
      const hasOverflow = !isUnbounded && viewport.scrollHeight > viewport.clientHeight + 28;
      const show = hasOverflow && userScrolledUp && (status === "streaming" || unreadChunks > 0);
      jumpBtn.classList.toggle("is-visible", show);
      if (show) {
        jumpLabel.textContent = status === "streaming" ? "回到底部 · 持续生成中" : "回到底部";
      }
    }

    function scrollToBottom(smooth) {
      if (isUnbounded) return;
      programmaticScroll = true;
      const reduced = typeof cfg.isReducedMotion === "function" && cfg.isReducedMotion();
      viewport.scrollTo({
        top: viewport.scrollHeight,
        behavior: smooth && !reduced ? "smooth" : "auto"
      });
      if (scrollResetTimer) window.clearTimeout(scrollResetTimer);
      scrollResetTimer = window.setTimeout(() => {
        scrollResetTimer = null;
        programmaticScroll = false;
      }, smooth ? 260 : 30);
    }

    function emitState(reason) {
      if (typeof cfg.onStateChange === "function") {
        cfg.onStateChange({ status, userScrolledUp, length: rawMd.length, reason: reason || "update" });
      }
    }

    function renderError() {
      if (status !== "error" || !errorMessage) {
        errorSlot.innerHTML = "";
        return;
      }
      errorSlot.innerHTML = `
        <div class="sr-error-bar" role="alert">
          <span>${esc(errorMessage)}</span>
          <div class="sr-error-actions">
            <button type="button" class="sr-stop-btn" data-sr-act="retry">${REFRESH_SVG}<span>重试</span></button>
            <button type="button" class="sr-icon-act" data-sr-act="dismiss-err" style="width:auto;padding:0 9px;">保留已有内容</button>
          </div>
        </div>
      `;
    }

    function renderResource() {
      if (status === "streaming") {
        resourceSlot.innerHTML = "";
        return;
      }
      const link = cfg.resourceLink || (cfg.extraActions && cfg.extraActions[0] ? {
        title: cfg.extraActions[0].label.replace(/\s*→|\s*↗/g, ""),
        meta: cfg.extraActions[0].meta || "在工作空间打开",
        onClick: cfg.extraActions[0].onClick
      } : null);
      if (!link) {
        resourceSlot.innerHTML = "";
        return;
      }
      resourceSlot.innerHTML = `
        <button type="button" class="sr-resource-link" data-sr-resource>
          <span class="sr-res-icon">${CODE_ICON}</span>
          <span class="sr-res-text">
            <span class="sr-res-title">${esc(link.title)}</span>
            ${link.meta ? `<span class="sr-res-meta">${esc(link.meta)}</span>` : ""}
          </span>
          <span class="sr-res-arrow" aria-hidden="true">↗</span>
        </button>
      `;
    }

    function renderActions() {
      const simHtml = cfg.simulationLabel ? `<span class="sr-sim-tag">${esc(cfg.simulationLabel)}</span>` : "";
      if (status === "streaming") {
        actionsEl.innerHTML = `
          <div class="sr-actions-left">
            <span class="sr-live-note" role="status" aria-live="polite">
              <span class="sr-live-dot" aria-hidden="true"></span>
              <span>正在生成…</span>
            </span>
          </div>
          <div class="sr-actions-right">
            ${simHtml}
            <button type="button" class="sr-stop-btn" data-sr-act="stop">${STOP_SVG}<span>停止生成</span></button>
          </div>
        `;
        return;
      }

      const stoppedNote = status === "stopped"
        ? '<span class="sr-live-note is-stopped" role="status"><span class="sr-live-dot" aria-hidden="true"></span><span>已停止</span></span>'
        : "";

      actionsEl.innerHTML = `
        <div class="sr-actions-left">
          <button type="button" class="sr-icon-act" data-sr-act="copy-all" data-tip="复制全文" aria-label="复制全文">${COPY_SVG}</button>
          <button type="button" class="sr-icon-act" data-sr-act="regen" data-tip="重新生成" aria-label="重新生成">${REFRESH_SVG}</button>
          ${stoppedNote}
          <span class="sr-feedback-note" data-sr-fb role="status" aria-live="polite">${esc(feedbackText)}</span>
        </div>
        <div class="sr-actions-right">${simHtml}</div>
      `;
    }

    function renderProse() {
      const parsed = parseMarkdownIncremental(rawMd, status === "streaming");
      codeStore = parsed.codeStore;
      proseEl.innerHTML = parsed.html;
      if (status === "streaming") {
        if (!userScrolledUp) scrollToBottom(false);
        else unreadChunks += 1;
      }
      updateJumpPill();
    }

    function renderAll(reason) {
      if (destroyed) return;
      root.dataset.srStatus = status;
      renderProse();
      renderError();
      renderResource();
      renderActions();
      emitState(reason);
    }

    const onWheel = (e) => {
      if (e.deltaY < 0 && !isNearBottom()) {
        userScrolledUp = true;
        updateJumpPill();
        emitState("user-scroll-up");
      }
    };
    const onScroll = () => {
      if (programmaticScroll) return;
      const near = isNearBottom();
      if (!near) {
        if (!userScrolledUp) {
          userScrolledUp = true;
          updateJumpPill();
          emitState("user-scroll-up");
        }
      } else if (userScrolledUp) {
        userScrolledUp = false;
        unreadChunks = 0;
        updateJumpPill();
        emitState("user-resumed-bottom");
      }
    };
    viewport.addEventListener("wheel", onWheel, { passive: true });
    viewport.addEventListener("scroll", onScroll, { passive: true });

    jumpBtn.addEventListener("click", () => {
      userScrolledUp = false;
      unreadChunks = 0;
      updateJumpPill();
      scrollToBottom(true);
      emitState("jump-to-latest");
    });

    root.addEventListener("click", (e) => {
      const copyCodeBtn = e.target.closest("[data-sr-copy-code]");
      if (copyCodeBtn) {
        const idx = Number(copyCodeBtn.dataset.srCopyCode);
        const code = codeStore[idx] || "";
        copyText(code);
        copyCodeBtn.classList.add("is-copied");
        copyCodeBtn.innerHTML = `${CHECK_SVG}<span>已复制</span>`;
        if (typeof cfg.onCopyCode === "function") cfg.onCopyCode({ index: idx, code });
        scheduleTimer(() => {
          if (copyCodeBtn.isConnected) {
            copyCodeBtn.classList.remove("is-copied");
            copyCodeBtn.innerHTML = `${COPY_SVG}<span>复制</span>`;
          }
        }, 1500);
        return;
      }

      const resBtn = e.target.closest("[data-sr-resource]");
      if (resBtn) {
        const handler = (cfg.resourceLink && cfg.resourceLink.onClick) || (cfg.extraActions && cfg.extraActions[0] && cfg.extraActions[0].onClick);
        if (typeof handler === "function") handler(api);
        return;
      }

      const actBtn = e.target.closest("[data-sr-act]");
      if (actBtn) {
        const act = actBtn.dataset.srAct;
        if (act === "stop") {
          stop();
        } else if (act === "copy-all") {
          copyText(rawMd);
          actBtn.classList.add("is-copied");
          actBtn.innerHTML = CHECK_SVG;
          showBriefFeedback("已复制全文");
          if (typeof cfg.onCopyAll === "function") cfg.onCopyAll(rawMd);
          scheduleTimer(() => {
            if (actBtn.isConnected) {
              actBtn.classList.remove("is-copied");
              actBtn.innerHTML = COPY_SVG;
            }
          }, 1500);
        } else if (act === "regen" || act === "retry") {
          if (typeof cfg.onRegenerate === "function") cfg.onRegenerate(api);
        } else if (act === "dismiss-err") {
          errorMessage = "";
          status = "stopped";
          renderAll("dismiss-error");
        }
      }
    });

    function setMarkdown(md, nextStatus) {
      clearStreamTimer();
      streamToken += 1;
      rawMd = String(md || "");
      if (nextStatus) status = nextStatus;
      errorMessage = "";
      renderAll("set-markdown");
    }

    function appendChunk(chunk) {
      if (destroyed) return;
      if (status !== "streaming") status = "streaming";
      rawMd += String(chunk || "");
      renderProse();
      emitState("chunk");
    }

    function stop() {
      if (status !== "streaming") return;
      clearStreamTimer();
      streamToken += 1;
      status = "stopped";
      renderAll("user-stop");
      if (typeof cfg.onStop === "function") cfg.onStop(api);
    }

    function complete() {
      clearStreamTimer();
      status = "completed";
      errorMessage = "";
      renderAll("stream-complete");
    }

    function setError(msg) {
      clearStreamTimer();
      streamToken += 1;
      status = "error";
      errorMessage = String(msg || "流式连接中断，已保留以上内容。");
      renderAll("stream-error");
    }

    function startStream(chunksOrIterable, opts) {
      const o = opts || {};
      clearStreamTimer();
      streamToken += 1;
      const myToken = streamToken;
      rawMd = "";
      errorMessage = "";
      status = "streaming";
      userScrolledUp = false;
      unreadChunks = 0;
      renderAll("stream-start");

      const reduced = typeof cfg.isReducedMotion === "function" && cfg.isReducedMotion();
      if (chunksOrIterable && typeof chunksOrIterable[Symbol.asyncIterator] === "function") {
        (async () => {
          try {
            for await (const chunk of chunksOrIterable) {
              if (destroyed || myToken !== streamToken) return;
              appendChunk(chunk);
            }
            if (!destroyed && myToken === streamToken) complete();
          } catch (err) {
            if (!destroyed && myToken === streamToken) {
              setError((err && err.message) || "外部流式接口返回异常，已保留已有内容。");
            }
          }
        })();
        return;
      }

      const list = Array.isArray(chunksOrIterable) ? chunksOrIterable : [String(chunksOrIterable || "")];
      const cadence = reduced ? 16 : Math.max(24, Number(o.cadenceMs) || 70);
      const failAt = typeof o.failAtChunk === "number" ? o.failAtChunk : -1;
      let idx = 0;

      function next() {
        if (destroyed || myToken !== streamToken) return;
        if (failAt >= 0 && idx === failAt) {
          setError(o.errorMessage || "模拟网络中断：连接中途断开，上方已输出内容已完整保留。");
          return;
        }
        if (idx >= list.length) { complete(); return; }
        appendChunk(list[idx++]);
        streamTimer = window.setTimeout(next, cadence);
      }
      streamTimer = window.setTimeout(next, reduced ? 10 : 60);
    }

    function scrollToTopForReading() {
      if (isUnbounded) return;
      viewport.scrollTop = 0;
      userScrolledUp = true;
      updateJumpPill();
      emitState("user-scroll-up");
    }

    function setResourceLink(nextLink) {
      cfg.resourceLink = nextLink || null;
      renderResource();
    }

    const api = {
      root,
      viewport,
      setMarkdown,
      appendChunk,
      startStream,
      stop,
      complete,
      setError,
      scrollToTopForReading,
      setResourceLink,
      setMaxHeight(px) {
        if (px) root.style.setProperty("--sr-max-height", `${px}px`);
      },
      getState: () => ({ status, userScrolledUp, markdown: rawMd, unreadChunks }),
      destroy() {
        destroyed = true;
        clearStreamTimer();
        clearTrackedTimers();
        if (feedbackTimer) {
          window.clearTimeout(feedbackTimer);
          feedbackTimer = null;
        }
        streamToken += 1;
        viewport.removeEventListener("wheel", onWheel);
        viewport.removeEventListener("scroll", onScroll);
        container.innerHTML = "";
      }
    };

    renderAll("init");
    return api;
  }

  window.MotionLabStreamingResponse = {
    create,
    parseMarkdownIncremental,
    DEFAULT_CHUNKS
  };

  /* ==========================================================================
   * MOTION LAB COMPONENT REGISTRY ENTRY (17 of 18)
   * ========================================================================== */
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "streaming-response",
    title: "Streaming Response",
    category: "AI Interface",
    sourceFile: "assets/js/components/streaming-response.js",
    tagline: "Borderless content-driven AI reading surface with incremental Markdown and code rendering, scroll-anchor preservation when reading upward, non-blocking jump-to-latest pill, stop, copy, and partial-error recovery.",
    triggers: "Stream / Stop · Scroll Up Anchor Lock · Jump to Latest · Copy Code · Copy All · Regenerate · Error Recovery",
    tokens: "--ml-color-surface; --ml-color-surface-subtle; --ml-color-text; --ml-color-text-secondary; --ml-color-accent; --ml-color-success; --ml-color-error; --ml-r-8; --ml-r-12; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: true, pause: false },
    controls: [
      {
        key: "demoState",
        label: "Reading State",
        type: "select",
        value: "completed",
        options: [
          { value: "completed", label: "Completed (Natural Reading)" },
          { value: "streaming", label: "Live Streaming" },
          { value: "anchor-locked", label: "Scroll-Up Anchor Locked" },
          { value: "stopped", label: "Stopped Mid-Stream" },
          { value: "error", label: "Mid-Stream Error Recovery" }
        ]
      },
      { key: "cadenceMs", label: "Chunk Cadence", type: "range", min: 35, max: 180, step: 5, unit: "ms", value: 85 },
      { key: "maxHeight", label: "Viewport Cap", type: "range", min: 280, max: 620, step: 20, unit: "px", value: 480 }
    ],
    designDependencies: {
      primitives: [
        "Borderless unified-canvas Markdown reading flow (no nested outer answer card)",
        "Incremental unclosed-fence-safe code surface with horizontal scroll and copy action",
        "Bottom-right scroll-anchor Jump-to-Latest pill and tooltipped post-prose action icons"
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
        "--ml-color-success",
        "--ml-color-error",
        "--ml-color-error-soft",
        "--ml-color-focus",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-16",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-ease-smooth-out",
        "--ml-elevation-sm"
      ],
      localTokens: [
        "Syntax Highlighting Palette: --sr-kw / --sr-str / --sr-num / --sr-cmt",
        "Scroll Viewport Cap & Reveal Timing: --sr-max-height / --sr-reveal-dur"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + incremental Markdown parser + AsyncIterable stream support)"
      ]
    },
    designNotes: {
      problem: "Naive AI answer cards trap reading inside bordered boxes with noisy token counters, yank the scroll position back to the bottom whenever a user tries to read earlier paragraphs, and lose partial text on network hiccups.",
      states: [
        "Completed — Pure typography, open-air metric comparison, single clean code surface, lightweight Artifact link, and tooltipped copy/regenerate icons.",
        "Streaming — Incremental Markdown & safe open-fence code rendering with soft caret and compact Stop control without a thick bordered footer bar.",
        "Anchor Locked — Scrolling upward immediately disengages auto-scroll and floats a non-obscuring Jump-to-Latest pill at bottom-right.",
        "Stopped — Preserves all already-streamed prose and marks state quietly without erasing text.",
        "Error Recovery — Keeps every streamed paragraph intact above an inline alert line with Retry and Keep Partial Content actions."
      ],
      motionPrinciple: "Applies streaming-content-reveal and reading-anchor-preservation discipline: calm caret pulse and 200ms cubic-bezier(0.22, 1, 0.36, 1) pill arrival, zero layout jump, and instant settle under Reduced Motion.",
      useWhen: [
        "AI chat threads, coding assistants, and side-by-side workspaces where long structured answers stream progressively."
      ],
      avoidWhen: [
        "Static documentation blocks or pre-loaded responses that should appear immediately without simulated typing."
      ],
      decisions: [
        "Removed outer answer cards, borders, and shadows so AI answers read directly on the unified conversation canvas.",
        "Positioned the Jump-to-Latest pill at the bottom-right corner so center prose and code lines remain unobstructed while reading upward.",
        "Used integer minor currency units (cents) with explicit rounding in the pricing code sample so displayed monthly averages and annual charges never diverge."
      ],
      accessibility: [
        "Uses article semantics, keyboard-focusable scroll viewport, aria-live status announcements, role='alert' error bar, explicit aria-label tooltips on icon actions, and full Reduced Motion compliance."
      ]
    },
    integrationGuide: {
      summary: "Mount one or multiple Streaming Response instances via window.MotionLabStreamingResponse.create(container, config). Feed chunks incrementally with appendChunk() or stream any AsyncIterable via startStream().",
      configSchema: [
        "markdown (string) / status ('idle' | 'streaming' | 'completed' | 'stopped' | 'error')",
        "maxHeight (number | null) / unbounded (boolean) — enable scroll-anchor lock or unbounded document flow",
        "resourceLink (object | null) — lightweight borderless Artifact link with title / meta / onClick",
        "simulationLabel (string) / isReducedMotion (() => boolean)"
      ],
      events: [
        "onStop(api) / onRegenerate(api) / onCopyCode(payload) / onCopyAll(rawMarkdown) / onStateChange(snapshot)"
      ],
      lifecycle: [
        "Instance methods: startStream(chunksOrAsyncIterable, opts) / appendChunk(chunk) / setMarkdown(md, status) / stop() / complete() / setError(msg) / scrollToTopForReading() / setResourceLink(link) / getState() / destroy()",
        "destroy() cancels active stream timers and removes wheel/scroll listeners cleanly."
      ],
      hostSnippet: "const cfg = {};\nconst link = {};\nlink.title = 'Pricing page';\nlink.meta = 'HTML · v2';\nlink.onClick = () => openPreview();\ncfg.maxHeight = 460;\ncfg.resourceLink = link;\ncfg.onStop = () => abortController.abort();\ncfg.onRegenerate = (api) => api.startStream(fetchMyAsyncStream());\nconst sr = window.MotionLabStreamingResponse.create(document.getElementById('answer-slot'), cfg);\nsr.startStream(myAsyncIterable);"
    },
    getExportCode(p) {
      const cadence = clamp(numOr(p && p.cadenceMs, 85), 35, 180);
      const maxH = clamp(numOr(p && p.maxHeight, 480), 280, 620);
      const validStates = ["completed", "streaming", "anchor-locked", "stopped", "error"];
      const initState = p && validStates.includes(p.demoState) ? p.demoState : "completed";
      const viewCap = initState === "anchor-locked" ? Math.min(maxH, 300) : maxH;
      const html = `<div class="sr-standalone">
  <div class="sr-stand-user">帮我整理定价页月付 / 年付的计算逻辑，年付打八折，并给出整数分 TypeScript 函数。</div>
  <div class="sr-stage-wrap">
    <div id="sr-demo-slot"></div>
    <button type="button" class="sr-jump" id="sr-jump" hidden>回到底部</button>
  </div>
  <div id="sr-status-slot"></div>
  <div class="sr-stand-bar">
    <button type="button" id="sr-run">流式重放</button>
    <button type="button" id="sr-stop">停止生成</button>
    <button type="button" id="sr-anchor">上滑锚点演示</button>
  </div>
</div>`;
      const css = `.sr-standalone { max-width: 680px; margin: 24px auto; font-family: system-ui, sans-serif; color: #171a21; display: flex; flex-direction: column; gap: 14px; }
.sr-stand-user { align-self: flex-end; max-width: 82%; padding: 10px 15px; border-radius: 16px; background: #f3f4f6; font-size: 14px; line-height: 1.55; }
.sr-stage-wrap { position: relative; }
.sr-view { max-height: ${viewCap}px; overflow-y: auto; line-height: 1.72; font-size: 14.5px; position: relative; }
.sr-view h2 { margin: 0 0 10px; font-size: 20px; letter-spacing: -0.02em; }
.sr-metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 16px 0; }
.sr-val { font-size: 30px; font-weight: 700; font-variant-numeric: tabular-nums; }
.sr-code { background: #f6f7f9; border-radius: 12px; padding: 12px 14px; overflow-x: auto; font-family: ui-monospace, monospace; font-size: 12.5px; line-height: 1.65; white-space: pre; }
.sr-jump { position: absolute; right: 10px; bottom: 10px; padding: 6px 12px; border-radius: 999px; border: 1px solid #d7dce5; background: rgba(255,255,255,.94); color: #171a21; font: inherit; font-size: 12px; font-weight: 500; box-shadow: 0 6px 16px rgba(15,23,42,.12); cursor: pointer; }
.sr-jump[hidden] { display: none; }
.sr-note { font-size: 12.5px; color: #5f6572; display: flex; align-items: center; gap: 8px; }
.sr-err { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; padding: 10px 12px; border-radius: 10px; border: 1px solid rgba(200,30,30,.28); background: rgba(200,30,30,.06); color: #991b1b; font-size: 12.5px; }
.sr-err-acts { display: flex; gap: 6px; }
.sr-stand-bar { display: flex; gap: 8px; flex-wrap: wrap; }
.sr-stand-bar button, .sr-err button { padding: 5px 11px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; color: #171a21; font: inherit; font-size: 12.5px; cursor: pointer; }`;
      const js = `const INIT_STATE = "${initState}";
const CADENCE_MS = ${cadence};
const slot = document.getElementById("sr-demo-slot");
const statusSlot = document.getElementById("sr-status-slot");
const jumpBtn = document.getElementById("sr-jump");
const chunks = [
  "<h2>定价周期计算方案</h2>",
  "<p>使用最小货币单位（分）统一计算展示月均价与年度实付总额，避免浮点误差导致账单与界面不一致。</p>",
  "<div class=\\"sr-metrics\\"><div><div>月付</div><div class=\\"sr-val\\">¥120</div></div><div><div>年付 省20%</div><div class=\\"sr-val\\">¥96</div></div></div>",
  "<pre class=\\"sr-code\\">export function calcPricingCents(monthlyCents: number, annual: boolean) {\\n  const billed = annual ? Math.round(monthlyCents * 0.8) : monthlyCents;\\n  return { displayMonthlyCents: billed, chargeTotalCents: annual ? billed * 12 : billed };\\n}</pre>",
  "<p>所有折算均保留整数分输出，并在展示层统一格式化为货币字符串。</p>"
];
let timer = null, status = INIT_STATE, anchorLocked = false;

function renderStatus() {
  if (status === "streaming") {
    statusSlot.innerHTML = '<div class="sr-note" role="status">正在生成…</div>';
  } else if (status === "stopped") {
    statusSlot.innerHTML = '<div class="sr-note" role="status">已停止 · 以上已生成内容已完整保留</div>';
  } else if (status === "error") {
    statusSlot.innerHTML = '<div class="sr-err" role="alert"><span>模拟网络中断：连接中途断开，以上已输出内容已完整保留。</span><div class="sr-err-acts"><button type="button" id="sr-retry">重试</button><button type="button" id="sr-keep">保留已有内容</button></div></div>';
    document.getElementById("sr-retry").onclick = () => play(false);
    document.getElementById("sr-keep").onclick = () => { status = "stopped"; renderStatus(); };
  } else {
    statusSlot.innerHTML = '<div class="sr-note" role="status">生成完成</div>';
  }
}

function mountView(initialHtml) {
  slot.innerHTML = '<div class="sr-view" id="sr-v">' + (initialHtml || "") + "</div>";
  const v = document.getElementById("sr-v");
  v.addEventListener("scroll", () => {
    const nearBottom = v.scrollHeight - v.scrollTop - v.clientHeight <= 24;
    if (!nearBottom) { anchorLocked = true; jumpBtn.hidden = false; }
    else { anchorLocked = false; jumpBtn.hidden = true; }
  }, { passive: true });
  return v;
}

function play(lockAnchor) {
  if (timer) clearTimeout(timer);
  anchorLocked = Boolean(lockAnchor);
  jumpBtn.hidden = !anchorLocked;
  status = "streaming";
  renderStatus();
  const v = mountView("");
  let i = 0;
  function step() {
    if (i >= chunks.length) {
      status = "completed";
      renderStatus();
      if (!anchorLocked) jumpBtn.hidden = true;
      return;
    }
    v.insertAdjacentHTML("beforeend", chunks[i++]);
    if (anchorLocked) { v.scrollTop = 0; jumpBtn.hidden = false; }
    else { v.scrollTop = v.scrollHeight; }
    timer = setTimeout(step, lockAnchor ? Math.max(120, CADENCE_MS) : CADENCE_MS);
  }
  step();
}

function applyInitialState() {
  if (INIT_STATE === "streaming") { play(false); return; }
  if (INIT_STATE === "anchor-locked") { play(true); return; }
  if (INIT_STATE === "stopped") { mountView(chunks.slice(0, 2).join("")); status = "stopped"; renderStatus(); return; }
  if (INIT_STATE === "error") { mountView(chunks.slice(0, 2).join("")); status = "error"; renderStatus(); return; }
  mountView(chunks.join("")); status = "completed"; renderStatus();
}

document.getElementById("sr-run").addEventListener("click", () => play(false));
document.getElementById("sr-stop").addEventListener("click", () => {
  if (timer) { clearTimeout(timer); timer = null; }
  if (status === "streaming") { status = "stopped"; renderStatus(); }
});
document.getElementById("sr-anchor").addEventListener("click", () => {
  const v = document.getElementById("sr-v");
  if (v) { v.scrollTop = 0; anchorLocked = true; jumpBtn.hidden = false; }
});
jumpBtn.addEventListener("click", () => {
  const v = document.getElementById("sr-v");
  anchorLocked = false; jumpBtn.hidden = true;
  if (v) v.scrollTop = v.scrollHeight;
});
applyInitialState();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const p = ctx.params || {};
      const isGallery = Boolean(container.closest(".ml-comp-stage"));
      if (isGallery) {
        const wrap = document.createElement("div");
        wrap.className = "sr-gallery-wrap";
        container.appendChild(wrap);
        const inst = create(wrap, {
          markdown: GALLERY_MD,
          status: "completed",
          unbounded: true,
          isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion()
        });
        return {
          setParam() {},
          reset() { inst.setMarkdown(GALLERY_MD, "completed"); },
          replay() { inst.startStream([GALLERY_MD], { cadenceMs: 60 }); },
          getStateSummary: () => inst.getState().status,
          destroy: () => inst.destroy()
        };
      }

      const wrap = document.createElement("div");
      wrap.className = "sr-ctx-stage";
      container.appendChild(wrap);
      let cadenceMs = clamp(numOr(p.cadenceMs, 85), 35, 180);
      let maxHeight = clamp(numOr(p.maxHeight, 480), 280, 620);

      const inst = create(wrap, {
        markdown: DEFAULT_CHUNKS.join(""),
        status: "completed",
        maxHeight,
        simulationLabel: "模拟流式数据",
        resourceLink: {
          title: "Pricing page",
          meta: "HTML · v2 · 可联动右侧 Artifact Preview",
          onClick() {
            if (ctx.emitState) ctx.emitState("Opened Artifact link");
          }
        },
        isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion(),
        onRegenerate(apiInst) { apiInst.startStream(DEFAULT_CHUNKS, { cadenceMs }); },
        onStateChange(ev) {
          if (ctx.emitState) ctx.emitState(ev.userScrolledUp ? `${ev.status} · anchor locked` : ev.status);
        }
      });

      let anchorTimer = null;
      function clearAnchorTimer() {
        if (anchorTimer) {
          window.clearTimeout(anchorTimer);
          anchorTimer = null;
        }
      }

      function applyState(st) {
        clearAnchorTimer();
        if (st === "completed") {
          inst.setMaxHeight(maxHeight);
          inst.setMarkdown(DEFAULT_CHUNKS.join(""), "completed");
        } else if (st === "streaming") {
          inst.setMaxHeight(maxHeight);
          inst.startStream(DEFAULT_CHUNKS, { cadenceMs });
        } else if (st === "anchor-locked") {
          inst.setMaxHeight(300);
          inst.startStream(DEFAULT_CHUNKS, { cadenceMs: Math.max(120, cadenceMs) });
          anchorTimer = window.setTimeout(() => {
            anchorTimer = null;
            inst.scrollToTopForReading();
          }, 680);
        } else if (st === "stopped") {
          inst.setMarkdown(DEFAULT_CHUNKS.slice(0, 10).join(""), "stopped");
        } else if (st === "error") {
          inst.setMarkdown(DEFAULT_CHUNKS.slice(0, 10).join(""), "stopped");
          inst.setError("模拟网络中断：连接中途断开，以上已输出内容已完整保留。");
        }
      }

      if (p.demoState && p.demoState !== "completed") applyState(String(p.demoState));
      if (ctx.emitState) ctx.emitState(inst.getState().status);

      return {
        setParam(key, val) {
          if (key === "demoState") applyState(String(val));
          else if (key === "cadenceMs") cadenceMs = clamp(numOr(val, 85), 35, 180);
          else if (key === "maxHeight") {
            maxHeight = clamp(numOr(val, 480), 280, 620);
            inst.setMaxHeight(maxHeight);
          }
        },
        replay() { applyState("streaming"); },
        reset() { applyState("completed"); },
        getStateSummary: () => inst.getState().status,
        destroy() {
          clearAnchorTimer();
          inst.destroy();
        }
      };
    },
    mountContext(container, ctx) {
      const p = ctx.params || {};
      let cadenceMs = clamp(numOr(p.cadenceMs, 85), 35, 180);
      let maxHeight = clamp(numOr(p.maxHeight, 480), 280, 620);

      container.innerHTML = `
        <div class="sr-ctx-stage">
          <div class="sr-ctx-user">帮我整理定价页月付 / 年付的计算逻辑，年付打八折，并给出整数分 TypeScript 函数。</div>
          <div data-sr-ctx-slot></div>
        </div>
      `;
      const inst = create(container.querySelector("[data-sr-ctx-slot]"), {
        markdown: DEFAULT_CHUNKS.join(""),
        status: "completed",
        maxHeight,
        simulationLabel: "模拟流式数据",
        resourceLink: {
          title: "Pricing page",
          meta: "HTML · v2 · 在工作空间打开预览",
          onClick() {
            if (ctx.emitState) ctx.emitState("In Context · Artifact link clicked");
          }
        },
        isReducedMotion: () => ctx.isReducedMotion && ctx.isReducedMotion(),
        onRegenerate(apiInst) { apiInst.startStream(DEFAULT_CHUNKS, { cadenceMs }); },
        onStateChange(ev) {
          if (ctx.emitState) ctx.emitState(`In Context · ${ev.userScrolledUp ? `${ev.status} (anchor locked)` : ev.status}`);
        }
      });

      let ctxAnchorTimer = null;
      function clearCtxAnchorTimer() {
        if (ctxAnchorTimer) {
          window.clearTimeout(ctxAnchorTimer);
          ctxAnchorTimer = null;
        }
      }

      function applyState(st) {
        clearCtxAnchorTimer();
        if (st === "completed") { inst.setMaxHeight(maxHeight); inst.setMarkdown(DEFAULT_CHUNKS.join(""), "completed"); }
        else if (st === "streaming") { inst.setMaxHeight(maxHeight); inst.startStream(DEFAULT_CHUNKS, { cadenceMs }); }
        else if (st === "anchor-locked") {
          inst.setMaxHeight(300);
          inst.startStream(DEFAULT_CHUNKS, { cadenceMs: Math.max(120, cadenceMs) });
          ctxAnchorTimer = window.setTimeout(() => {
            ctxAnchorTimer = null;
            inst.scrollToTopForReading();
          }, 680);
        } else if (st === "stopped") { inst.setMarkdown(DEFAULT_CHUNKS.slice(0, 10).join(""), "stopped"); }
        else if (st === "error") {
          inst.setMarkdown(DEFAULT_CHUNKS.slice(0, 10).join(""), "stopped");
          inst.setError("模拟网络中断：连接中途断开，以上已输出内容已完整保留。");
        }
      }
      if (p.demoState && p.demoState !== "completed") applyState(String(p.demoState));
      if (ctx.emitState) ctx.emitState(`In Context · ${inst.getState().status}`);

      return {
        setParam(key, val) {
          if (key === "demoState") applyState(String(val));
          else if (key === "cadenceMs") cadenceMs = clamp(numOr(val, 85), 35, 180);
          else if (key === "maxHeight") {
            maxHeight = clamp(numOr(val, 480), 280, 620);
            inst.setMaxHeight(maxHeight);
          }
        },
        replay() { applyState("streaming"); },
        reset() { applyState("completed"); },
        getStateSummary: () => `In Context · ${inst.getState().status}`,
        destroy() {
          clearCtxAnchorTimer();
          inst.destroy();
        }
      };
    }
  });
})();
