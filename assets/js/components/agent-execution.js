/* Motion Lab Component — Agent Execution (Production V3 · Phase 05B Wave 1B)
 * Host-driven AI agent execution, risk-aware approval, and custom outcome preview
 * component. Strictly separates lifecycle states (running, proposed, writing,
 * verified, kept, published, reverted, rejected, stopped, failed), accepts generic
 * renderOutcome / renderProposalPreview host slots, preserves reading scroll anchor
 * on Layer 3 disclosure, and requires host-verified transitions after approval.
 */
(function () {
  "use strict";

  const VALID_STATES = [
    "running",
    "proposed",
    "writing",
    "verified",
    "kept",
    "published",
    "reverted",
    "rejected",
    "stopped",
    "failed"
  ];

  const STATE_META = {
    running: { pill: "执行中", pillCls: "running", surfaceCls: "is-running", glyph: "pulse" },
    proposed: { pill: "已提出修改", pillCls: "proposed", surfaceCls: "is-proposed", glyph: "warn" },
    writing: { pill: "已批准 · 写入中", pillCls: "writing", surfaceCls: "is-writing", glyph: "pulse" },
    verified: { pill: "已写入 · 已验证", pillCls: "verified", surfaceCls: "is-verified", glyph: "ok" },
    kept: { pill: "已保留 · 未发布", pillCls: "kept", surfaceCls: "is-kept", glyph: "kept" },
    published: { pill: "已发布", pillCls: "published", surfaceCls: "is-published", glyph: "published" },
    reverted: { pill: "已撤销", pillCls: "neutral", surfaceCls: "is-resolved", glyph: "neutral" },
    rejected: { pill: "已拒绝", pillCls: "neutral", surfaceCls: "is-resolved", glyph: "neutral" },
    stopped: { pill: "已停止", pillCls: "neutral", surfaceCls: "is-resolved", glyph: "neutral" },
    failed: { pill: "执行失败", pillCls: "failed", surfaceCls: "is-failed", glyph: "err" }
  };

  const FAILURE_PRESETS = {
    partial_rollback: {
      title: "结算校验未通过，已暂停后续操作",
      reason: "年付周期字段 billingCycle 未通过本地下单校验（422）。",
      executed: "已写入定价切换展示组件（PricingSection.tsx），尚未提交线上支付配置。",
      remainingRisk: "当前本地定价页已切换为月付/年付结构，若不回退将与旧结算参数不一致。",
      filesUntouched: false,
      canRollback: true,
      rollbackLabel: "回退已修改文件",
      errorLog: "checkout-validation.test.ts · exit 1 (simulated)\nError: billingCycle='annual' rejected by local schema"
    },
    untouched: {
      title: "写入前预检拦截，已中止修改",
      reason: "检测到 checkout-api.ts 存在未提交冲突，预检已阻止本次写入。",
      executed: "仅完成文件读取与改动规划，未写入任何项目文件。",
      remainingRisk: "根据宿主返回状态，工作区文件尚未改动，无需执行回退。",
      filesUntouched: true,
      canRollback: false,
      rollbackLabel: "",
      errorLog: "prewrite-guard · aborted before write (simulated)\nConflict detected in src/api/checkout-api.ts"
    },
    no_rollback: {
      title: "计费服务同步超时，需人工核对",
      reason: "本地文件已写入，但同步远端计费草稿时网关超时（504）。",
      executed: "已写入定价与结算本地文件，并向计费服务发出一次草稿同步请求。",
      remainingRisk: "宿主不支持自动回退远端草稿状态，请先前往支付后台核对实际状态后再决定是否重试。",
      filesUntouched: false,
      canRollback: false,
      rollbackLabel: "",
      errorLog: "billing-sync · HTTP 504 Gateway Timeout (simulated)\nhostState: { filesUntouched: false, canRollback: false }"
    }
  };

  const DEFAULT_STEPS = [
    { label: "读取定价区与结算配置", status: "done", duration: "0.3s" },
    { label: "准备月付 / 年付切换与 8 折计算", status: "done", duration: "0.5s" },
    { label: "确认结算参数后写入修改（2 个文件）", status: "done", duration: "0.4s" },
    { label: "执行价格计算与结算参数本地校验", status: "done", duration: "0.7s" }
  ];

  const DEFAULT_DIFF = {
    file: "src/api/checkout-api.ts",
    lines: [
      { kind: "del", text: "- return createCheckout({ planId, amount: plan.monthlyPrice });" },
      { kind: "add", text: "+ const annualTotal = Math.round(plan.monthlyPrice * 0.8 * 12);" },
      { kind: "add", text: "+ const amount = cycle === 'annual' ? annualTotal : plan.monthlyPrice;" },
      { kind: "add", text: "+ return createCheckout({ planId, billingCycle: cycle, amount });" }
    ]
  };

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function numOr(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function clamp(v, lo, hi) {
    return Math.min(hi, Math.max(lo, v));
  }

  function renderGlyph(kind) {
    if (kind === "pulse") {
      return '<span class="ae-glyph ae-glyph--pulse" aria-hidden="true"><span class="ae-pulse-dot"></span></span>';
    }
    if (kind === "ok" || kind === "published") {
      const cls = kind === "published" ? "ae-glyph--published" : "ae-glyph--ok";
      return `<span class="ae-glyph ${cls}" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.4l3 3 6-6.4"/></svg></span>`;
    }
    if (kind === "kept") {
      return '<span class="ae-glyph ae-glyph--kept" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.4l3 3 6-6.4"/></svg></span>';
    }
    if (kind === "warn") {
      return '<span class="ae-glyph ae-glyph--warn" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 4.4v4.2M8 11.4h.01"/></svg></span>';
    }
    if (kind === "err") {
      return '<span class="ae-glyph ae-glyph--err" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6"/></svg></span>';
    }
    return '<span class="ae-glyph ae-glyph--neutral" aria-hidden="true"><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4.5 8h7"/></svg></span>';
  }

  const CHEVRON_SVG = '<svg class="ae-l3-chevron" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg>';
  const CHECK_SM_SVG = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.4"/></svg>';

  /* ==========================================================================
   * DEFAULT DEMO SLOTS (Pricing Page Preview — Plugged in via Generic Host API)
   * ========================================================================== */
  function createDefaultPricingProposalSlot(slotEl) {
    slotEl.innerHTML = `
      <div class="ae-shift-strip" aria-label="价格改动业务预览">
        <div class="ae-shift-meta">
          <span class="ae-shift-kicker">业务改动预览 · 模拟数据</span>
          <span class="ae-shift-title">Pro 方案新增按年计费（8 折）</span>
        </div>
        <div class="ae-shift-values">
          <span class="ae-shift-old">月付 ¥120/月</span>
          <span class="ae-shift-arrow">→</span>
          <span class="ae-shift-new">年付 ¥96/月</span>
          <span class="ae-shift-annual">（每年支付 ¥1,152）</span>
          <span class="ae-shift-save">省 20%</span>
        </div>
      </div>
    `;
  }

  function createDefaultPricingOutcomeSlot(slotEl, ctx) {
    let billing = ctx.getSlotState("billing") || "annual";

    function paint() {
      const isAnnual = billing === "annual";
      const proAmount = isAnnual ? "¥96" : "¥120";
      const proSub = isAnnual
        ? "每年支付 <strong>¥1,152</strong>"
        : "按月结算 · 每月支付 ¥120";
      const proBtn = isAnnual ? "选择年付方案" : "选择月付方案";

      slotEl.innerHTML = `
        <div class="ae-pricing" aria-label="定价页修改结果预览">
          <div class="ae-pricing-head">
            <h3 class="ae-pricing-title">选择适合你的方案</h3>
            <div class="ae-billing-toggle" role="group" aria-label="切换计费周期">
              <button type="button" class="ae-billing-btn" data-ae-billing="monthly" aria-pressed="${!isAnnual}">月付</button>
              <button type="button" class="ae-billing-btn" data-ae-billing="annual" aria-pressed="${isAnnual}">
                <span>年付</span>
                <span class="ae-billing-save">省 20%</span>
              </button>
            </div>
          </div>

          <div class="ae-pricing-tiers">
            <div class="ae-tier">
              <div class="ae-tier-top">
                <span class="ae-tier-name">Starter</span>
              </div>
              <div class="ae-tier-price-row">
                <span class="ae-tier-amount">¥0</span>
                <span class="ae-tier-unit">/月</span>
              </div>
              <p class="ae-tier-sub">个人项目与基础体验</p>
              <button type="button" class="ae-tier-cta" data-ae-tier="starter">免费开始</button>
            </div>

            <div class="ae-tier is-featured">
              <div class="ae-tier-top">
                <span class="ae-tier-name">Pro</span>
              </div>
              <div class="ae-tier-price-row">
                <span class="ae-tier-amount">${proAmount}</span>
                <span class="ae-tier-unit">/月</span>
              </div>
              <p class="ae-tier-sub">${proSub}</p>
              <button type="button" class="ae-tier-cta" data-ae-tier="pro">${proBtn}</button>
            </div>
          </div>
        </div>
      `;

      slotEl.querySelectorAll("[data-ae-billing]").forEach((btn) => {
        btn.addEventListener("click", () => {
          billing = btn.dataset.aeBilling;
          ctx.setSlotState("billing", billing);
          paint();
          ctx.notifySlot(`已切换预览周期：${billing === "annual" ? "年付（¥96/月 · 每年支付 ¥1,152）" : "月付（¥120/月）"}`);
        });
      });

      const starterBtn = slotEl.querySelector('[data-ae-tier="starter"]');
      if (starterBtn) {
        starterBtn.addEventListener("click", () => {
          ctx.showNotice("Starter 为免费方案（¥0/月），无计费周期参数变动（模拟预览）。");
        });
      }

      const proCta = slotEl.querySelector('[data-ae-tier="pro"]');
      if (proCta) {
        proCta.addEventListener("click", () => {
          const msg = billing === "annual"
            ? "模拟结算参数检查：billingCycle = annual，月均 ¥96/月，每年支付 ¥1,152。"
            : "模拟结算参数检查：billingCycle = monthly，每月支付 ¥120。";
          ctx.showNotice(msg);
        });
      }
    }

    paint();
  }

  /* ==========================================================================
   * CORE REUSABLE INSTANCE FACTORY: window.MotionLabAgentExecution.create()
   * ========================================================================== */
  function create(container, userConfig) {
    if (!container) throw new Error("MotionLabAgentExecution.create requires a container element.");

    const cfg = Object.assign({
      state: "verified",
      theme: "auto",
      simulationLabel: "模拟结果",
      runningTitle: "正在更新定价页并准备结算参数",
      runningSummary: "正在整理月付 / 年付切换结构与 8 折计价，涉及敏感结算字段前会先向你确认。",
      writingTitle: "已批准，正在写入修改并运行校验…",
      writingSummary: "等待宿主写入文件并完成本地校验，结果返回前不会提前显示完成。",
      proposalTitle: "确认更新结算计费参数？",
      proposalSummary: "定价区界面已就绪，下一步将写入年付 8 折计价与支付周期字段，需要你的确认。",
      proposalScope: "影响定价页价格展示与结算提交参数（2 个文件）。",
      proposalRisk: "此修改会变更传给支付接口的 billingCycle 字段；若服务端尚未兼容该字段，年付下单可能失败。",
      proposalAfter: "批准后将先写入修改并自动运行本地结算校验，不会自动发布到线上。",
      verifiedTitle: "定价页已更新",
      verifiedSummary: "已添加月付和年付切换，年付享受 20% 优惠。结算参数的本地校验已通过。",
      verificationText: "价格计算与结算参数校验通过",
      keptSummary: "修改已保留在当前工作区（尚未发布到线上），随时可继续调整或撤销。",
      publishedSummary: "宿主已确认发布完成，定价页与年付结算配置现已在线生效。",
      revertedSummary: "已撤销本次修改，工作区已恢复到修改前状态。",
      rejectedSummary: "已按你的决定拒绝修改结算参数，未写入任何文件。",
      stoppedSummary: "已停止执行，当前未提交后续写入操作。",
      allowPublishAction: false,
      steps: DEFAULT_STEPS,
      diff: DEFAULT_DIFF,
      failure: FAILURE_PRESETS.partial_rollback,
      handoffDuration: 220,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
      scrollContainer: null,
      renderProposalPreview: null,
      renderOutcome: null,
      onApprove: null,
      onReject: null,
      onStop: null,
      onKeep: null,
      onRevert: null,
      onPublish: null,
      onRetry: null,
      onRollback: null,
      onToggleDetails: null,
      onStateChange: null
    }, userConfig || {});

    let currentState = VALID_STATES.includes(cfg.state) ? cfg.state : "verified";
    let detailsOpen = false;
    let noticeText = "";
    let destroyed = false;
    let shouldAnimateHandoff = false;
    const slotBag = {};
    const timers = new Set();

    const root = document.createElement("div");
    root.className = "ae-root";
    if (cfg.theme && cfg.theme !== "auto") {
      root.setAttribute("data-ae-theme", cfg.theme);
    }
    root.style.setProperty("--ae-dur", `${clamp(numOr(cfg.handoffDuration, 220), 80, 420)}ms`);
    root.style.setProperty("--ae-ease", String(cfg.easing || "cubic-bezier(0.22, 1, 0.36, 1)"));

    container.innerHTML = "";
    container.appendChild(root);

    function clearTimers() {
      timers.forEach((t) => window.clearTimeout(t));
      timers.clear();
    }

    function isReducedMotion() {
      if (root.closest && root.closest(".ml-reduced-motion")) return true;
      return Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }

    function emitStateChange(prev, next, reason) {
      if (typeof cfg.onStateChange === "function") {
        cfg.onStateChange({ prev, state: next, reason: reason || "update" });
      }
    }

    function setState(nextState, opts) {
      if (destroyed) return;
      if (!VALID_STATES.includes(nextState)) return;
      const prev = currentState;
      currentState = nextState;
      detailsOpen = Boolean(opts && opts.keepDetailsOpen ? detailsOpen : false);
      noticeText = (opts && typeof opts.notice === "string") ? opts.notice : "";
      shouldAnimateHandoff = !isReducedMotion() && prev !== nextState;
      render();
      emitStateChange(prev, nextState, opts && opts.reason);
    }

    function showNotice(msg) {
      if (destroyed) return;
      noticeText = String(msg || "");
      const existing = root.querySelector(".ae-notice");
      if (existing && noticeText) {
        const span = existing.querySelector("span");
        if (span) span.textContent = noticeText;
        return;
      }
      shouldAnimateHandoff = false;
      render();
    }

    function findScrollHost(el) {
      if (cfg.scrollContainer && cfg.scrollContainer.isConnected) return cfg.scrollContainer;
      let cur = el ? el.parentElement : null;
      while (cur && cur !== document.body) {
        const st = window.getComputedStyle(cur);
        if ((st.overflowY === "auto" || st.overflowY === "scroll") && cur.scrollHeight > cur.clientHeight + 4) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return document.scrollingElement || document.documentElement;
    }

    function toggleDetailsPreserveAnchor(btnEl) {
      const scroller = findScrollHost(btnEl);
      const beforeTop = btnEl.getBoundingClientRect().top;
      detailsOpen = !detailsOpen;
      btnEl.setAttribute("aria-expanded", String(detailsOpen));
      const drawer = root.querySelector(".ae-l3-drawer");
      if (drawer) drawer.classList.toggle("is-open", detailsOpen);
      if (typeof cfg.onToggleDetails === "function") {
        cfg.onToggleDetails(detailsOpen);
      }
      // Preserve reading anchor without jumping viewport
      window.requestAnimationFrame(() => {
        if (destroyed || !btnEl.isConnected) return;
        const delta = btnEl.getBoundingClientRect().top - beforeTop;
        if (scroller && Math.abs(delta) > 1) {
          scroller.scrollTop += delta;
        }
      });
    }

    function renderLayer3Html(labelText, includeDiff) {
      const steps = Array.isArray(cfg.steps) ? cfg.steps : [];
      const activeSteps = currentState === "running"
        ? steps.slice(0, 2).map((s, i) => ({
            label: s.label,
            status: i === 0 ? "done" : "active",
            duration: i === 0 ? s.duration : "进行中"
          }))
        : currentState === "writing"
          ? [
              { label: "写入定价配置 pricing.config.ts", status: "active", duration: "进行中" },
              { label: "写入结算参数 checkout-api.ts", status: "pending", duration: "排队中" },
              { label: "执行本地结算参数校验", status: "pending", duration: "待执行" }
            ]
          : steps;

      const stepsHtml = activeSteps.length
        ? `<div>
            <div class="ae-l3-sec-label">执行步骤与耗时</div>
            <div class="ae-step-list">
              ${activeSteps.map((s) => {
                const st = s.status || "done";
                const mark = st === "done" ? "✓" : st === "active" ? "●" : st === "failed" ? "✕" : "○";
                return `<div class="ae-step-row is-${esc(st)}"><span class="ae-step-main"><span class="ae-step-marker">${mark}</span><span>${esc(s.label)}</span></span><span class="ae-step-time">${esc(s.duration || "")}</span></div>`;
              }).join("")}
            </div>
          </div>`
        : "";

      const diffObj = cfg.diff;
      const diffHtml = includeDiff && diffObj && Array.isArray(diffObj.lines) && diffObj.lines.length
        ? `<div class="ae-diff-block">
            <div class="ae-l3-sec-label">代码改动（按需展开）</div>
            <div class="ae-diff-file">${esc(diffObj.file || "")}</div>
            ${diffObj.lines.map((ln) => `<div class="ae-diff-line is-${esc(ln.kind || "ctx")}">${esc(ln.text)}</div>`).join("")}
          </div>`
        : "";

      const failureLogHtml = currentState === "failed" && cfg.failure && cfg.failure.errorLog
        ? `<div class="ae-diff-block">
            <div class="ae-l3-sec-label">宿主错误详情</div>
            <div class="ae-diff-line is-del">${esc(cfg.failure.errorLog)}</div>
            <div class="ae-diff-line">hostState: { filesUntouched: ${Boolean(cfg.failure.filesUntouched)}, canRollback: ${Boolean(cfg.failure.canRollback)} }</div>
          </div>`
        : "";

      return `
        <div class="ae-l3">
          <div class="ae-l3-bar">
            <button type="button" class="ae-l3-toggle" data-ae-act="toggle-l3" aria-expanded="${detailsOpen}">
              ${CHEVRON_SVG}
              <span>${esc(labelText)}</span>
            </button>
            <span class="ae-meta-label">${esc(cfg.diff && cfg.diff.length ? `${cfg.diff.filter((d) => d.kind === "file").length || 2} 个文件` : `${(cfg.steps || []).length} 项记录`)}</span>
          </div>
          <div class="ae-l3-drawer ${detailsOpen ? "is-open" : ""}">
            <div class="ae-l3-inner">
              <div class="ae-l3-content">
                ${failureLogHtml || `${stepsHtml}${diffHtml}`}
              </div>
            </div>
          </div>
        </div>
      `;
    }

    function renderNoticeHtml() {
      if (!noticeText) return "";
      return `
        <div class="ae-notice" role="status" aria-live="polite">
          <span>${esc(noticeText)}</span>
          <button type="button" class="ae-notice-dismiss" data-ae-act="dismiss-notice" aria-label="关闭提示">关闭</button>
        </div>
      `;
    }

    function render() {
      if (destroyed) return;
      const meta = STATE_META[currentState] || STATE_META.verified;
      const handoffCls = shouldAnimateHandoff ? " is-handoff" : "";
      shouldAnimateHandoff = false;

      let inner = "";

      if (currentState === "running" || currentState === "writing") {
        const isWriting = currentState === "writing";
        const title = isWriting ? cfg.writingTitle : cfg.runningTitle;
        const summary = isWriting ? cfg.writingSummary : cfg.runningSummary;
        inner = `
          <div class="ae-surface ${meta.surfaceCls}${handoffCls}" data-ae-state="${currentState}" role="region" aria-label="${esc(title)}">
            <div class="ae-head">
              <div class="ae-head-left">
                ${renderGlyph(meta.glyph)}
                <div class="ae-title-wrap">
                  <div class="ae-title-line">
                    <h2 class="ae-title">${esc(title)}</h2>
                    <span class="ae-state-pill ae-state-pill--${meta.pillCls}">${esc(meta.pill)}</span>
                  </div>
                  <p class="ae-summary">${esc(summary)}</p>
                </div>
              </div>
              <div class="ae-head-right">
                <button type="button" class="ae-btn ae-btn--quiet" data-ae-act="stop">停止</button>
              </div>
            </div>
            <div class="ae-progress-track" aria-hidden="true"><div class="ae-progress-bar"></div></div>
            ${renderNoticeHtml()}
            ${renderLayer3Html("查看执行过程", false)}
          </div>
        `;
      } else if (currentState === "proposed") {
        inner = `
          <div class="ae-surface ${meta.surfaceCls}${handoffCls}" data-ae-state="proposed" role="region" aria-label="${esc(cfg.proposalTitle)}">
            <div class="ae-head">
              <div class="ae-head-left">
                ${renderGlyph(meta.glyph)}
                <div class="ae-title-wrap">
                  <div class="ae-title-line">
                    <h2 class="ae-title">${esc(cfg.proposalTitle)}</h2>
                    <span class="ae-state-pill ae-state-pill--proposed">${esc(meta.pill)}</span>
                  </div>
                  <p class="ae-summary">${esc(cfg.proposalSummary)}</p>
                </div>
              </div>
              ${cfg.simulationLabel ? `<div class="ae-head-right"><span class="ae-meta-label">${esc(cfg.simulationLabel)}</span></div>` : ""}
            </div>

            <div class="ae-proposal-slot" data-ae-proposal-slot></div>

            <p class="ae-scope-note">${esc(cfg.proposalScope)}</p>

            <div class="ae-risk-callout" role="note">
              <strong>需要确认的风险：</strong>${esc(cfg.proposalRisk)}
            </div>

            <p class="ae-after-note"><strong>批准后会发生什么：</strong>${esc(cfg.proposalAfter)}</p>

            <div class="ae-actions">
              <div class="ae-btn-group">
                <button type="button" class="ae-btn ae-btn--primary" data-ae-act="approve">批准并继续执行</button>
                <button type="button" class="ae-btn" data-ae-act="reject">暂不修改</button>
              </div>
            </div>

            ${renderNoticeHtml()}
            ${renderLayer3Html("查看代码改动与文件路径（Diff）", true)}
          </div>
        `;
      } else if (currentState === "verified" || currentState === "kept" || currentState === "published") {
        const summary = currentState === "kept"
          ? cfg.keptSummary
          : currentState === "published"
            ? cfg.publishedSummary
            : cfg.verifiedSummary;

        let actionsHtml = "";
        if (currentState === "verified") {
          actionsHtml = `
            <div class="ae-actions">
              <div class="ae-btn-group">
                <button type="button" class="ae-btn ae-btn--primary" data-ae-act="keep">保留修改</button>
                <button type="button" class="ae-btn" data-ae-act="revert">撤销本次修改</button>
                ${cfg.allowPublishAction ? '<button type="button" class="ae-btn ae-btn--ghost" data-ae-act="publish">发布到线上</button>' : ""}
              </div>
            </div>
          `;
        } else if (currentState === "kept") {
          actionsHtml = `
            <div class="ae-actions">
              <div class="ae-btn-group">
                ${cfg.allowPublishAction ? '<button type="button" class="ae-btn ae-btn--primary" data-ae-act="publish">发布到线上</button>' : ""}
                <button type="button" class="ae-btn ae-btn--quiet" data-ae-act="revert">撤销本次修改</button>
              </div>
            </div>
          `;
        }

        inner = `
          <div class="ae-surface ${meta.surfaceCls}${handoffCls}" data-ae-state="${currentState}" role="region" aria-label="${esc(cfg.verifiedTitle)}">
            <div class="ae-head">
              <div class="ae-head-left">
                ${renderGlyph(meta.glyph)}
                <div class="ae-title-wrap">
                  <div class="ae-title-line">
                    <h2 class="ae-title">${esc(cfg.verifiedTitle)}</h2>
                    <span class="ae-state-pill ae-state-pill--${meta.pillCls}">${esc(meta.pill)}</span>
                  </div>
                </div>
              </div>
              ${cfg.simulationLabel ? `<div class="ae-head-right"><span class="ae-meta-label">${esc(cfg.simulationLabel)}</span></div>` : ""}
            </div>

            <p class="ae-summary">${esc(summary)}</p>

            <div class="ae-outcome-stage" data-ae-outcome-slot></div>

            <div class="ae-verify-line">
              <span class="ae-verify-check">${CHECK_SM_SVG}</span>
              <span>${esc(cfg.verificationText)}</span>
            </div>

            ${actionsHtml}
            ${renderNoticeHtml()}
            ${renderLayer3Html("查看执行记录与代码改动（Diff）", true)}
          </div>
        `;
      } else if (currentState === "failed") {
        const fail = cfg.failure || FAILURE_PRESETS.partial_rollback;
        const safetyStatus = fail.filesUntouched
          ? "宿主状态：文件未改动"
          : (fail.canRollback ? "宿主状态：支持回退" : "宿主状态：不可自动回退");
        inner = `
          <div class="ae-surface ${meta.surfaceCls}${handoffCls}" data-ae-state="failed" role="region" aria-label="${esc(fail.title)}">
            <div class="ae-head">
              <div class="ae-head-left">
                ${renderGlyph(meta.glyph)}
                <div class="ae-title-wrap">
                  <div class="ae-title-line">
                    <h2 class="ae-title">${esc(fail.title)}</h2>
                    <span class="ae-state-pill ae-state-pill--failed">${esc(meta.pill)}</span>
                  </div>
                </div>
              </div>
              <div class="ae-head-right"><span class="ae-meta-label">${esc(safetyStatus)}</span></div>
            </div>

            <div class="ae-err-callout" role="alert">${esc(fail.reason)}</div>

            <div class="ae-facts">
              <div class="ae-fact-row">
                <span class="ae-fact-k">已执行操作</span>
                <span class="ae-fact-v">${esc(fail.executed)}</span>
              </div>
              <div class="ae-fact-row">
                <span class="ae-fact-k">剩余风险</span>
                <span class="ae-fact-v is-strong">${esc(fail.remainingRisk)}</span>
              </div>
            </div>

            <div class="ae-actions">
              <div class="ae-btn-group">
                <button type="button" class="ae-btn ae-btn--primary" data-ae-act="retry">重试这一步</button>
                ${fail.canRollback
                  ? `<button type="button" class="ae-btn" data-ae-act="rollback">${esc(fail.rollbackLabel || "回退已修改文件")}</button>`
                  : (!fail.filesUntouched ? '<button type="button" class="ae-btn" data-ae-act="manual-check">查看人工核对建议</button>' : "")}
              </div>
            </div>

            ${renderNoticeHtml()}
            ${renderLayer3Html("查看错误日志与宿主状态", false)}
          </div>
        `;
      } else {
        // rejected | stopped | reverted — explicitly calm & never mapped to failed or auto-restarted
        const titleMap = {
          rejected: "已暂不修改结算参数",
          stopped: "已停止当前执行",
          reverted: "已撤销本次修改"
        };
        const sumMap = {
          rejected: cfg.rejectedSummary,
          stopped: cfg.stoppedSummary,
          reverted: cfg.revertedSummary
        };
        inner = `
          <div class="ae-surface ${meta.surfaceCls}${handoffCls}" data-ae-state="${currentState}" role="region" aria-label="${esc(titleMap[currentState])}">
            <div class="ae-head">
              <div class="ae-head-left">
                ${renderGlyph(meta.glyph)}
                <div class="ae-title-wrap">
                  <div class="ae-title-line">
                    <h2 class="ae-title">${esc(titleMap[currentState])}</h2>
                    <span class="ae-state-pill ae-state-pill--neutral">${esc(meta.pill)}</span>
                  </div>
                  <p class="ae-summary">${esc(sumMap[currentState])}</p>
                </div>
              </div>
              ${cfg.simulationLabel ? `<div class="ae-head-right"><span class="ae-meta-label">${esc(cfg.simulationLabel)}</span></div>` : ""}
            </div>
            ${renderNoticeHtml()}
          </div>
        `;
      }

      root.innerHTML = inner;

      // Mount generic host slots (custom or default pricing preview)
      const slotCtx = {
        state: currentState,
        showNotice,
        getSlotState: (k) => slotBag[k],
        setSlotState: (k, v) => { slotBag[k] = v; },
        notifySlot: (msg) => {
          if (typeof cfg.onStateChange === "function") {
            cfg.onStateChange({ prev: currentState, state: currentState, reason: msg });
          }
        }
      };

      const propSlot = root.querySelector("[data-ae-proposal-slot]");
      if (propSlot) {
        if (typeof cfg.renderProposalPreview === "function") {
          cfg.renderProposalPreview(propSlot, slotCtx);
        } else {
          createDefaultPricingProposalSlot(propSlot, slotCtx);
        }
      }

      const outSlot = root.querySelector("[data-ae-outcome-slot]");
      if (outSlot) {
        if (typeof cfg.renderOutcome === "function") {
          cfg.renderOutcome(outSlot, slotCtx);
        } else {
          createDefaultPricingOutcomeSlot(outSlot, slotCtx);
        }
      }

      // Bind lifecycle actions cleanly (host-driven; approval NEVER jumps straight to verified!)
      const bind = (act, fn) => {
        const el = root.querySelector(`[data-ae-act="${act}"]`);
        if (el) el.addEventListener("click", fn);
      };

      bind("stop", () => {
        clearTimers();
        if (typeof cfg.onStop === "function") {
          cfg.onStop(api);
        } else {
          setState("stopped", { reason: "user-stopped" });
        }
      });

      bind("approve", () => {
        clearTimers();
        setState("writing", { reason: "user-approved-awaiting-host" });
        if (typeof cfg.onApprove === "function") {
          cfg.onApprove(api);
        }
      });

      bind("reject", () => {
        clearTimers();
        if (typeof cfg.onReject === "function") {
          cfg.onReject(api);
        } else {
          setState("rejected", { reason: "user-rejected" });
        }
      });

      bind("keep", () => {
        if (typeof cfg.onKeep === "function") {
          cfg.onKeep(api);
        } else {
          setState("kept", { reason: "user-kept" });
        }
      });

      bind("revert", () => {
        if (typeof cfg.onRevert === "function") {
          cfg.onRevert(api);
        } else {
          setState("reverted", { reason: "user-reverted" });
        }
      });

      bind("publish", () => {
        if (typeof cfg.onPublish === "function") {
          cfg.onPublish(api);
        } else {
          setState("published", { reason: "host-published" });
        }
      });

      bind("retry", () => {
        clearTimers();
        setState("writing", { reason: "user-retried-awaiting-host" });
        if (typeof cfg.onRetry === "function") {
          cfg.onRetry(api);
        }
      });

      bind("rollback", () => {
        clearTimers();
        if (typeof cfg.onRollback === "function") {
          cfg.onRollback(api);
        } else {
          setState("reverted", { reason: "host-rolled-back" });
        }
      });

      bind("manual-check", () => {
        showNotice("请前往支付后台核对最新草稿是否已生效，确认后再决定是否重试。");
      });

      bind("toggle-l3", (e) => toggleDetailsPreserveAnchor(e.currentTarget));
      bind("dismiss-notice", () => {
        noticeText = "";
        shouldAnimateHandoff = false;
        render();
      });
    }

    const api = {
      setState,
      setConfig(patch) {
        if (destroyed || !patch) return;
        Object.assign(cfg, patch);
        if (patch.theme) {
          if (patch.theme === "auto") root.removeAttribute("data-ae-theme");
          else root.setAttribute("data-ae-theme", patch.theme);
        }
        if (patch.handoffDuration != null) {
          root.style.setProperty("--ae-dur", `${clamp(numOr(patch.handoffDuration, 220), 80, 420)}ms`);
        }
        if (patch.easing) {
          root.style.setProperty("--ae-ease", String(patch.easing));
        }
        shouldAnimateHandoff = false;
        render();
      },
      setFailure(failObj) {
        cfg.failure = failObj;
        if (currentState === "failed") {
          shouldAnimateHandoff = false;
          render();
        }
      },
      expandDetails(open) {
        detailsOpen = Boolean(open);
        const btn = root.querySelector('[data-ae-act="toggle-l3"]');
        const drawer = root.querySelector(".ae-l3-drawer");
        if (btn) btn.setAttribute("aria-expanded", String(detailsOpen));
        if (drawer) drawer.classList.toggle("is-open", detailsOpen);
      },
      showNotice,
      getState: () => currentState,
      reset() {
        clearTimers();
        detailsOpen = false;
        noticeText = "";
        slotBag.billing = "annual";
        setState(VALID_STATES.includes(cfg.state) ? cfg.state : "verified", { reason: "reset" });
      },
      destroy() {
        destroyed = true;
        clearTimers();
        container.innerHTML = "";
      }
    };

    render();
    return api;
  }

  window.MotionLabAgentExecution = {
    create,
    STATES: VALID_STATES.slice(),
    FAILURE_PRESETS
  };

  /* ==========================================================================
   * MOTION LAB COMPONENT REGISTRY ENTRY (15 of 16)
   * ========================================================================== */
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "agent-execution",
    title: "Agent Execution",
    category: "AI Interface",
    sourceFile: "assets/js/components/agent-execution.js",
    tagline: "Human-centered AI agent execution surface with clear lifecycle states (proposed, writing, verified, kept, reverted, published, failed), risk-explicit approval, host-customizable outcome slots, and scroll-anchor-safe technical details.",
    triggers: "Approve / Reject · Stop · Keep / Revert · Toggle Outcome Preview · Expand Technical Diff · Retry / Rollback",
    tokens: "--ml-r-12; --ml-r-16; --ml-r-full; --ml-dur-quick: 150ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1); --ml-color-success; --ml-color-error; --ml-color-focus;",
    capabilities: { reset: true, replay: true, pause: false },
    controls: [
      {
        key: "demoState",
        label: "Lifecycle State",
        type: "select",
        value: "verified",
        options: [
          { value: "running", label: "Running (Unknown Total)" },
          { value: "proposed", label: "Proposed (Awaiting Approval)" },
          { value: "writing", label: "Writing & Verifying" },
          { value: "verified", label: "Verified (Outcome Ready)" },
          { value: "kept", label: "Kept (Unpublished)" },
          { value: "published", label: "Published" },
          { value: "reverted", label: "Reverted" },
          { value: "rejected", label: "Rejected" },
          { value: "stopped", label: "Stopped" },
          { value: "failed", label: "Failed (Host Policy)" }
        ]
      },
      {
        key: "approveOutcome",
        label: "Post-Approve Host Result",
        type: "select",
        value: "pass",
        options: [
          { value: "pass", label: "Verify Pass -> Verified" },
          { value: "fail", label: "Verify Fail -> Failed" }
        ]
      },
      {
        key: "failurePolicy",
        label: "Failure Host Policy",
        type: "select",
        value: "partial_rollback",
        options: [
          { value: "partial_rollback", label: "Partial Write (Rollback Ready)" },
          { value: "untouched", label: "Pre-Write Abort (Files Untouched)" },
          { value: "no_rollback", label: "Remote Timeout (No Auto-Rollback)" }
        ]
      },
      { key: "handoffDuration", label: "Handoff Duration", type: "range", min: 100, max: 380, step: 20, unit: "ms", value: 220 },
      { key: "easing", label: "Motion Easing", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    designDependencies: {
      primitives: [
        "Borderless recessed outcome slot (renderOutcome / renderProposalPreview host slots)",
        "Progressive Layer 3 disclosure drawer (grid-template-rows 0fr <-> 1fr with scroll-anchor compensation)",
        "Explicit lifecycle state badges & host-driven approval/recovery actions"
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
        "--ml-ease-in-out",
        "--ml-color-accent",
        "--ml-color-accent-soft",
        "--ml-color-success",
        "--ml-color-success-soft",
        "--ml-color-error",
        "--ml-color-focus",
        "--ml-color-focus-ring"
      ],
      localTokens: [
        "Single-Border Card & Recessed Outcome Canvas: --ae-surface / --ae-surface-soft / --ae-tier-bg / --ae-border / --ae-border-whisper",
        "Conversational Risk & Failure Callouts: --ae-warn-bg / --ae-warn-line / --ae-err-bg / --ae-err-border",
        "Explicit Lifecycle State Pills: --ae-kept-pill-bg / --ae-warn-pill-bg / --ae-neutral-pill-bg",
        "Live Motion Binding: --ae-dur / --ae-ease"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + native DOM & requestAnimationFrame scroll compensation)"
      ]
    },
    designNotes: {
      problem: "AI agent execution UIs routinely dump raw tool logs, millisecond timings, and nested bordered cards onto the default surface while blurring approval, writing, verification, and publication into ambiguous status badges.",
      states: [
        "Running — Natural-language summary with indeterminate hairline motion (never fakes a percentage when total steps are unknown) and a calm Stop control.",
        "Proposed (Awaiting Approval) — Conversational decision surface combining a lightweight business preview with explicit affected scope, unhidden warm-amber risk callout, post-approval consequence, and folded Diff.",
        "Writing & Verifying — Mandatory intermediate transition triggered on Approve; always waits for a real host event rather than faking instant completion.",
        "Verified — Makes the host-rendered outcome preview the unmistakable visual centerpiece, followed by a quiet verification confirmation and Keep / Revert controls.",
        "Kept vs Published vs Reverted vs Rejected vs Stopped — Distinct explicit lifecycle endpoints; rejecting or stopping never maps to failure or triggers automatic re-runs.",
        "Failed — Explains failure cause, already-executed operations, remaining risk, and dynamic recovery buttons governed strictly by host filesUntouched and canRollback flags."
      ],
      motionPrinciple: "Applies live-step-handoff discipline: crisp 160-240ms cubic-bezier(0.22, 1, 0.36, 1) surface transitions with zero decorative bounce or glow, plus deterministic scrollTop compensation whenever Layer 3 details expand inside a scrollable thread.",
      useWhen: [
        "AI coding assistants, web page builders, workflow copilots, and approval-gated automation threads where users need clear outcomes and safe risk decisions before trusting technical traces."
      ],
      avoidWhen: [
        "Low-level server log consoles or raw CI terminal viewers where engineers intentionally inspect uninterrupted streaming stdout."
      ],
      decisions: [
        "Removed redundant repetition across conversation lead copy, card titles, and summaries, and replaced nested dark borders with a single hairline container plus a borderless recessed outcome canvas.",
        "Required annual pricing previews to surface both monthly average (¥96/月) and actual annual payment (每年支付 ¥1,152) side-by-side for commercial transparency.",
        "Decoupled business outcome previews into generic renderOutcome / renderProposalPreview host slots so pricing previews remain a replaceable demo rather than hardcoded widget chrome.",
        "Bound failure recovery controls strictly to host-reported filesUntouched and canRollback states so the component never makes dishonest hardcoded safety promises."
      ],
      accessibility: [
        "Every state renders inside a labelled landmark region with semantic buttons, explicit aria-expanded toggles, role='alert' for failures, role='note' for risk disclosures, and aria-live='polite' status notices.",
        "Supports full keyboard operation across approval, billing preview toggle, and Layer 3 disclosure with clear --ml-color-focus rings.",
        "Honors both OS prefers-reduced-motion and Workbench .ml-reduced-motion by disabling transition/pulse animations while retaining full state clarity and scroll-anchor stability."
      ]
    },
    integrationGuide: {
      summary: "Mount one or multiple host-driven Agent Execution instances via window.MotionLabAgentExecution.create(container, config). Provide custom renderOutcome / renderProposalPreview slots for any domain (web pages, SQL migrations, emails, docs) and drive state transitions strictly from your real backend events.",
      configSchema: [
        "state ('running' | 'proposed' | 'writing' | 'verified' | 'kept' | 'published' | 'reverted' | 'rejected' | 'stopped' | 'failed')",
        "renderOutcome(slotEl, ctx) & renderProposalPreview(slotEl, ctx): generic host preview slots (not coupled to pricing UI)",
        "proposalTitle / proposalSummary / proposalScope / proposalRisk / proposalAfter — explicit approval decision copy",
        "failure ({ title, reason, executed, remainingRisk, filesUntouched, canRollback, rollbackLabel, errorLog }): honest host failure payload",
        "steps (Array<{ label, status, duration }>) & diff ({ file, lines }): folded Layer 3 technical inspection data",
        "allowPublishAction (boolean), scrollContainer (HTMLElement | null), theme ('auto' | 'light' | 'dark')"
      ],
      events: [
        "onApprove(api): fired after transitioning to 'writing' — resolve by calling api.setState('verified') or api.setState('failed')",
        "onReject(api): fired when user rejects proposed changes (never maps to failure)",
        "onStop(api): fired when user stops an active run (never auto-restarts)",
        "onKeep(api) / onRevert(api) / onPublish(api): explicit post-verification user decisions",
        "onRetry(api) / onRollback(api): failure recovery hooks respecting host canRollback",
        "onStateChange({ prev, state, reason }) & onToggleDetails(isOpen)"
      ],
      lifecycle: [
        "Instance methods: setState(next, opts), setConfig(patch), setFailure(payload), expandDetails(open), showNotice(msg), getState(), reset(), destroy()",
        "destroy() clears internal timers and unmounts DOM cleanly with zero leaked listeners."
      ],
      hostSnippet: "const cfg = {};\ncfg.state = 'proposed';\ncfg.proposalTitle = 'Confirm checkout billing update?';\ncfg.proposalRisk = 'Changes billingCycle sent to payment API; verify backend support first.';\ncfg.proposalAfter = 'Writes 2 files and runs local checks. Does not publish live.';\ncfg.renderOutcome = (slot) => {\n  slot.innerHTML = '<div>Your custom domain result preview</div>';\n};\ncfg.onApprove = async (api) => {\n  const res = await hostApplyAndVerify();\n  if (res.ok) api.setState('verified');\n  else {\n    api.setFailure(res.failurePayload);\n    api.setState('failed');\n  }\n};\nconst exec = window.MotionLabAgentExecution.create(document.getElementById('agent-slot'), cfg);"
    },
    getExportCode(p) {
      const demoState = String(p.demoState || "verified");
      const approveOutcome = String(p.approveOutcome || "pass");
      const failurePolicy = String(p.failurePolicy || "partial_rollback");
      const dur = clamp(numOr(p.handoffDuration, 220), 100, 380);
      const easing = String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)");
      const fp = FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback;

      const html = `<div class="ae-demo-frame">
  <div class="ae-demo-bar">
    <span class="ae-demo-kicker">Agent Execution · Standalone</span>
    <div class="ae-demo-btns">
      <button type="button" class="ae-demo-pill" data-set="proposed">等待审批</button>
      <button type="button" class="ae-demo-pill" data-set="verified">验证结果</button>
      <button type="button" class="ae-demo-pill" data-set="failed">失败恢复</button>
    </div>
  </div>
  <div id="ae-standalone-slot"></div>
</div>`;

      const css = `.ae-demo-frame { width: min(100%, 620px); display: flex; flex-direction: column; gap: 12px; font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", Inter, sans-serif; }
.ae-demo-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ae-demo-kicker { font-size: 12px; font-weight: 600; color: #5d6575; }
.ae-demo-btns { display: inline-flex; gap: 6px; }
.ae-demo-pill { height: 28px; padding: 0 10px; border-radius: 999px; border: 1px solid rgba(20,22,26,.14); background: #fff; color: #14161a; font-size: 12px; cursor: pointer; }
.ae-card { background: #fff; border: 1px solid rgba(20,22,26,.11); border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 2px 10px -4px rgba(15,23,42,.07); animation: aeIn ${dur}ms ${easing} both; }
@keyframes aeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
.ae-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.ae-title { margin: 0; font-size: 15.5px; font-weight: 600; color: #14161a; }
.ae-pill { font-size: 11.5px; padding: 3px 9px; border-radius: 999px; background: rgba(10,124,86,.10); color: #0a7c56; font-weight: 500; }
.ae-summary { margin: 0; font-size: 13.5px; line-height: 1.6; color: #3b4252; }
.ae-stage { background: #f6f7f9; border-radius: 12px; padding: 18px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.ae-toggle { display: inline-flex; padding: 3px; border-radius: 999px; background: rgba(20,22,26,.06); gap: 2px; }
.ae-toggle button { border: 0; height: 28px; padding: 0 12px; border-radius: 999px; background: transparent; font-size: 12.5px; cursor: pointer; color: #3b4252; }
.ae-toggle button[aria-pressed="true"] { background: #fff; color: #14161a; font-weight: 600; box-shadow: 0 1px 2px rgba(15,23,42,.09); }
.ae-tiers { width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.ae-tier { background: #fff; border: 1px solid rgba(20,22,26,.08); border-radius: 12px; padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
.ae-price { font-size: 24px; font-weight: 650; font-variant-numeric: tabular-nums; color: #14161a; }
.ae-sub { margin: 0; font-size: 12px; color: #5d6575; }
.ae-risk { background: #fffbeb; border-left: 2.5px solid #d97706; border-radius: 0 8px 8px 0; padding: 10px 12px; font-size: 13px; line-height: 1.55; color: #78350f; }
.ae-err { background: #fef2f2; border-left: 2.5px solid #c81e1e; border-radius: 0 8px 8px 0; padding: 10px 12px; font-size: 13px; color: #7f1d1d; }
.ae-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.ae-btn { height: 34px; padding: 0 14px; border-radius: 8px; border: 1px solid rgba(20,22,26,.18); background: #fff; color: #14161a; font-size: 13px; font-weight: 550; cursor: pointer; }
.ae-btn.primary { background: #14161a; border-color: #14161a; color: #fff; }
.ae-l3 { border-top: 1px solid rgba(20,22,26,.08); padding-top: 10px; font-size: 12.5px; color: #5d6575; }
@media (max-width: 520px) { .ae-tiers { grid-template-columns: 1fr; } }`;

      const js = `(function () {
  const slot = document.getElementById("ae-standalone-slot");
  let state = ${JSON.stringify(demoState)};
  let billing = "annual";
  let timer = null;
  const approveOutcome = ${JSON.stringify(approveOutcome)};
  const failInfo = ${JSON.stringify({ title: fp.title, reason: fp.reason, executed: fp.executed, remainingRisk: fp.remainingRisk, canRollback: fp.canRollback })};

  function render() {
    if (state === "writing") {
      slot.innerHTML = '<div class="ae-card"><div class="ae-head"><h3 class="ae-title">已批准，正在写入并运行校验…</h3><span class="ae-pill">写入中</span></div><p class="ae-summary">等待宿主返回校验结果，批准不会直接跳至成功。</p></div>';
      return;
    }
    if (state === "proposed") {
      slot.innerHTML = '<div class="ae-card"><div class="ae-head"><h3 class="ae-title">确认更新结算计费参数？</h3><span class="ae-pill">已提出修改</span></div><p class="ae-summary">Pro 方案将新增年付 8 折（¥96/月，每年支付 ¥1,152）。</p><div class="ae-risk"><strong>风险提示：</strong>会改动传给支付接口的 billingCycle 字段，需确认后端兼容。</div><div class="ae-actions"><button class="ae-btn primary" data-approve>批准并继续执行</button><button class="ae-btn" data-reject>暂不修改</button></div></div>';
      slot.querySelector("[data-approve]").onclick = () => {
        state = "writing"; render();
        clearTimeout(timer);
        timer = setTimeout(() => { state = approveOutcome === "fail" ? "failed" : "verified"; render(); }, 900);
      };
      slot.querySelector("[data-reject]").onclick = () => { state = "rejected"; render(); };
      return;
    }
    if (state === "failed") {
      slot.innerHTML = '<div class="ae-card"><div class="ae-head"><h3 class="ae-title">' + failInfo.title + '</h3><span class="ae-pill">执行失败</span></div><div class="ae-err">' + failInfo.reason + '</div><p class="ae-summary">剩余风险：' + failInfo.remainingRisk + '</p><div class="ae-actions"><button class="ae-btn primary" data-retry>重试这一步</button>' + (failInfo.canRollback ? '<button class="ae-btn" data-rb>回退已修改文件</button>' : '') + '</div></div>';
      slot.querySelector("[data-retry]").onclick = () => { state = "writing"; render(); clearTimeout(timer); timer = setTimeout(() => { state = "verified"; render(); }, 800); };
      const rb = slot.querySelector("[data-rb]");
      if (rb) rb.onclick = () => { state = "reverted"; render(); };
      return;
    }
    if (state === "rejected" || state === "reverted" || state === "stopped") {
      slot.innerHTML = '<div class="ae-card"><div class="ae-head"><h3 class="ae-title">' + (state === "rejected" ? "已拒绝修改" : state === "reverted" ? "已撤销修改" : "已停止执行") + '</h3><span class="ae-pill">模拟结果</span></div></div>';
      return;
    }
    const isAnn = billing === "annual";
    slot.innerHTML = '<div class="ae-card"><div class="ae-head"><h3 class="ae-title">定价页已更新</h3><span class="ae-pill">模拟结果</span></div><p class="ae-summary">已添加月付和年付切换，年付享受 20% 优惠。结算参数的本地校验已通过。</p><div class="ae-stage"><div class="ae-toggle"><button data-b="monthly" aria-pressed="' + (!isAnn) + '">月付</button><button data-b="annual" aria-pressed="' + isAnn + '">年付 · 省 20%</button></div><div class="ae-tiers"><div class="ae-tier"><strong>Starter</strong><div class="ae-price">¥0</div><p class="ae-sub">个人项目与基础体验</p></div><div class="ae-tier"><strong>Pro</strong><div class="ae-price">' + (isAnn ? "¥96" : "¥120") + '</div><p class="ae-sub">' + (isAnn ? "每年支付 ¥1,152（省 ¥288）" : "每月支付 ¥120") + '</p></div></div></div><div class="ae-actions"><button class="ae-btn primary" data-keep>保留修改</button><button class="ae-btn" data-rev>撤销本次修改</button></div><details class="ae-l3"><summary>查看执行记录与代码改动（Diff）</summary><pre style="margin:8px 0 0;font-size:11.5px;">src/api/checkout-api.ts: +billingCycle</pre></details></div>';
    slot.querySelectorAll("[data-b]").forEach((b) => { b.onclick = () => { billing = b.dataset.b; render(); }; });
    slot.querySelector("[data-keep]").onclick = () => { state = "kept"; render(); };
    slot.querySelector("[data-rev]").onclick = () => { state = "reverted"; render(); };
  }

  document.querySelectorAll("[data-set]").forEach((btn) => {
    btn.onclick = () => { clearTimeout(timer); state = btn.dataset.set; render(); };
  });
  render();
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const p = ctx.params || {};
      const wrap = document.createElement("div");
      wrap.className = "ae-standalone-wrap";
      container.innerHTML = "";
      container.appendChild(wrap);

      let approveOutcome = String(p.approveOutcome || "pass");
      let failurePolicy = String(p.failurePolicy || "partial_rollback");
      let hostTimer = null;

      function clearHostTimer() {
        if (hostTimer) {
          window.clearTimeout(hostTimer);
          hostTimer = null;
        }
      }

      function scheduleHostFinish(inst, forcePass) {
        clearHostTimer();
        const delay = ctx.isReducedMotion && ctx.isReducedMotion() ? 240 : 950;
        hostTimer = window.setTimeout(() => {
          hostTimer = null;
          if (!forcePass && approveOutcome === "fail") {
            inst.setFailure(FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback);
            inst.setState("failed", { reason: "host-verify-failed" });
          } else {
            inst.setState("verified", { reason: "host-verify-passed" });
          }
        }, delay);
      }

      const inst = create(wrap, {
        state: String(p.demoState || "verified"),
        failure: FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback,
        handoffDuration: numOr(p.handoffDuration, 220),
        easing: String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)"),
        allowPublishAction: true,
        onApprove(apiInst) { scheduleHostFinish(apiInst, false); },
        onRetry(apiInst) { scheduleHostFinish(apiInst, true); },
        onStop(apiInst) {
          clearHostTimer();
          apiInst.setState("stopped", { reason: "user-stopped" });
        },
        onReject(apiInst) {
          clearHostTimer();
          apiInst.setState("rejected", { reason: "user-rejected" });
        },
        onStateChange(ev) {
          if (ctx.syncParam && ev.reason !== "playground-param" && VALID_STATES.includes(ev.state)) {
            ctx.syncParam("demoState", ev.state);
          }
          if (ctx.emitState) ctx.emitState(ev.state);
        }
      });
      if (ctx.emitState) ctx.emitState(inst.getState());

      return {
        setParam(key, val) {
          if (key === "demoState") {
            clearHostTimer();
            inst.setState(String(val), { reason: "playground-param" });
          } else if (key === "approveOutcome") {
            approveOutcome = String(val);
          } else if (key === "failurePolicy") {
            failurePolicy = String(val);
            inst.setFailure(FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback);
          } else if (key === "handoffDuration") {
            inst.setConfig({ handoffDuration: numOr(val, 220) });
          } else if (key === "easing") {
            inst.setConfig({ easing: String(val) });
          }
        },
        replay() {
          clearHostTimer();
          inst.setState("running", { reason: "replay-start" });
          const delay = ctx.isReducedMotion && ctx.isReducedMotion() ? 280 : 1200;
          hostTimer = window.setTimeout(() => {
            hostTimer = null;
            if (inst.getState() === "running") {
              inst.setState("proposed", { reason: "host-requested-approval" });
            }
          }, delay);
        },
        reset() {
          clearHostTimer();
          inst.reset();
        },
        getStateSummary() {
          return inst.getState();
        },
        destroy() {
          clearHostTimer();
          inst.destroy();
        }
      };
    },
    mountContext(container, ctx) {
      const p = ctx.params || {};
      let approveOutcome = String(p.approveOutcome || "pass");
      let failurePolicy = String(p.failurePolicy || "partial_rollback");
      let hostTimer = null;

      container.innerHTML = `
        <section class="ae-ctx" aria-label="AI 编程协作对话场景">
          <header class="ae-ctx-header">
            <div class="ae-ctx-brand">
              <span class="ae-ctx-logo" aria-hidden="true">K</span>
              <span>定价页改版协作</span>
            </div>
            <span class="ae-ctx-sub">Web 应用 · 模拟演示</span>
          </header>
          <div class="ae-ctx-thread" data-ae-thread>
            <div class="ae-ctx-user">把定价页改成支持按月 / 按年切换（年付打 8 折），并同步更新结算按钮参数。</div>
            <div class="ae-ctx-turn">
              <div data-ae-slot></div>
            </div>
          </div>
          <div class="ae-ctx-footer">
            <form class="ae-ctx-form" data-ae-form>
              <input class="ae-ctx-input" type="text" placeholder="继续输入后续修改，例如“补充团队版方案”…" aria-label="输入后续修改要求" />
              <button type="submit" class="ae-ctx-send">发送</button>
            </form>
          </div>
        </section>
      `;

      const threadEl = container.querySelector("[data-ae-thread]");
      const slotEl = container.querySelector("[data-ae-slot]");
      const formEl = container.querySelector("[data-ae-form]");
      const inputEl = container.querySelector(".ae-ctx-input");

      function clearHostTimer() {
        if (hostTimer) {
          window.clearTimeout(hostTimer);
          hostTimer = null;
        }
      }

      function scheduleHostFinish(inst, forcePass) {
        clearHostTimer();
        const delay = ctx.isReducedMotion && ctx.isReducedMotion() ? 240 : 950;
        hostTimer = window.setTimeout(() => {
          hostTimer = null;
          if (!forcePass && approveOutcome === "fail") {
            inst.setFailure(FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback);
            inst.setState("failed", { reason: "host-verify-failed" });
          } else {
            inst.setState("verified", { reason: "host-verify-passed" });
          }
        }, delay);
      }

      const inst = create(slotEl, {
        state: String(p.demoState || "verified"),
        failure: FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback,
        handoffDuration: numOr(p.handoffDuration, 220),
        easing: String(p.easing || "cubic-bezier(0.22, 1, 0.36, 1)"),
        scrollContainer: threadEl,
        allowPublishAction: false,
        onApprove(apiInst) { scheduleHostFinish(apiInst, false); },
        onRetry(apiInst) { scheduleHostFinish(apiInst, true); },
        onStop(apiInst) {
          clearHostTimer();
          apiInst.setState("stopped", { reason: "user-stopped" });
        },
        onReject(apiInst) {
          clearHostTimer();
          apiInst.setState("rejected", { reason: "user-rejected" });
        },
        onStateChange(ev) {
          if (ctx.syncParam && ev.reason !== "playground-param" && VALID_STATES.includes(ev.state)) {
            ctx.syncParam("demoState", ev.state);
          }
          if (ctx.emitState) ctx.emitState(`In Context · ${ev.state}`);
        }
      });
      if (ctx.emitState) ctx.emitState(`In Context · ${inst.getState()}`);

      function startNaturalRun() {
        clearHostTimer();
        inst.setState("running", { reason: "followup-submitted" });
        const delay = ctx.isReducedMotion && ctx.isReducedMotion() ? 280 : 1200;
        hostTimer = window.setTimeout(() => {
          hostTimer = null;
          if (inst.getState() === "running") {
            inst.setState("proposed", { reason: "host-requested-approval" });
          }
        }, delay);
      }

      const onSubmit = (e) => {
        e.preventDefault();
        const text = (inputEl.value || "").trim();
        inputEl.value = "";
        if (text.includes("失败")) approveOutcome = "fail";
        startNaturalRun();
      };
      formEl.addEventListener("submit", onSubmit);

      return {
        setParam(key, val) {
          if (key === "demoState") {
            clearHostTimer();
            inst.setState(String(val), { reason: "playground-param" });
          } else if (key === "approveOutcome") {
            approveOutcome = String(val);
          } else if (key === "failurePolicy") {
            failurePolicy = String(val);
            inst.setFailure(FAILURE_PRESETS[failurePolicy] || FAILURE_PRESETS.partial_rollback);
          } else if (key === "handoffDuration") {
            inst.setConfig({ handoffDuration: numOr(val, 220) });
          } else if (key === "easing") {
            inst.setConfig({ easing: String(val) });
          }
        },
        replay: startNaturalRun,
        reset() {
          clearHostTimer();
          inst.reset();
        },
        getStateSummary() {
          return `In Context · ${inst.getState()}`;
        },
        destroy() {
          clearHostTimer();
          formEl.removeEventListener("submit", onSubmit);
          inst.destroy();
        }
      };
    }
  });
})();
