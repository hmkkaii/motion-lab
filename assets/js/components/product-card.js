/* ==========================================================================
 * Motion Lab — Product Card (Formal Production Component 20 of 20)
 * Photo-first dual-mode commerce card (Browse Mode default / Configurable Mode)
 *
 * Exposes:
 *   window.MotionLabProductCard.create(mountEl, options)
 *   window.MotionLabProductCard.createDefaultProducts(assetBase)
 *
 * Registers component "product-card" in window.MotionLabComponents (v2.2.0).
 * ========================================================================== */
(function (global) {
  "use strict";

  const DEFAULT_CURRENCY = "¥";
  const DEFAULT_ASSET_BASE = "./assets/media/phase06";
  const SVG_CHECK =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.2 8.4L6.4 11.6L12.8 4.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SVG_PLUS =
    '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 2.2v7.6M2.2 6h7.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  const SVG_CHEVRON_UP =
    '<svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.6 7.4L6 4l3.4 3.4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SVG_BAG =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>';

  let attemptSeq = 0;

  function makeIdempotencyKey(sku) {
    attemptSeq += 1;
    return `ik_${sku}_${Date.now().toString(36)}_${attemptSeq.toString(36)}`;
  }

  function formatPrice(amount, currency) {
    return `${currency}${Number(amount).toLocaleString("zh-CN")}`;
  }

  function trimTrailingSlash(str) {
    return String(str || DEFAULT_ASSET_BASE).replace(/\/+$/, "");
  }

  function sanitizeImageUrl(url) {
    const raw = String(url == null ? "" : url).trim();
    if (!raw) return "";
    // Reject dangerous URI schemes (javascript:, vbscript:, data:text/html, etc.)
    const lower = raw.replace(/[\u0000-\u001f\s]+/g, "").toLowerCase();
    if (/^(?:javascript|vbscript|file):/.test(lower)) return "";
    if (lower.startsWith("data:") && !/^data:image\/(?:png|jpeg|jpg|gif|webp|avif);base64,/i.test(lower)) {
      return "";
    }
    return raw;
  }

  function createDefaultProducts(assetBase) {
    const base = trimTrailingSlash(assetBase || DEFAULT_ASSET_BASE);
    return [
      {
        id: "arc-01-lamp",
        category: "lighting",
        type: "桌面照明",
        title: "Arc 01 便携无线台灯",
        skuPrefix: "SR-L01",
        badge: "新品",
        price: 1280,
        delivery: "现货 · 48 小时发出",
        defaultColorId: "sage",
        defaultSpecId: "std",
        colors: [
          { id: "chalk", name: "暖瓷白", code: "CK", hex: "#eae5db", image: `${base}/prod-lamp-chalk.png` },
          { id: "sage", name: "苔灰绿", code: "SG", hex: "#7c907b", image: `${base}/prod-lamp-sage.png` },
          { id: "obsidian", name: "哑光曜石", code: "OB", hex: "#2a2d32", image: `${base}/prod-lamp-obsidian.png` }
        ],
        specs: [
          { id: "std", label: "标准版", code: "STD", price: 1280 },
          { id: "gift", label: "礼盒装", code: "GFT", price: 1460 }
        ],
        variants: {
          "chalk::std": { stock: 12 },
          "chalk::gift": { stock: 5 },
          "sage::std": { stock: 9 },
          "sage::gift": { stock: 3 },
          "obsidian::std": { stock: 6 },
          "obsidian::gift": { stock: 0 }
        }
      },
      {
        id: "kama-02-carafe",
        category: "objects",
        type: "手冲器具",
        title: "Kama 02 手作粗陶手冲壶",
        skuPrefix: "SR-C02",
        price: 398,
        compareAt: 460,
        delivery: "现货 · 含匹配滤杯",
        defaultColorId: "clay",
        defaultSpecId: "400ml",
        colors: [
          { id: "clay", name: "暖砂陶", code: "CL", hex: "#d4c4ae", image: `${base}/prod-carafe-clay.png` },
          { id: "slate", name: "铁灰釉", code: "SL", hex: "#4b5056", image: `${base}/prod-carafe-slate.png` }
        ],
        specs: [
          { id: "400ml", label: "400ml", code: "400", price: 398, compareAt: 460 },
          { id: "600ml", label: "600ml", code: "600", price: 468, compareAt: 540 }
        ],
        variants: {
          "clay::400ml": { stock: 14 },
          "clay::600ml": { stock: 7 },
          "slate::400ml": { stock: 4 },
          "slate::600ml": { stock: 0 }
        }
      },
      {
        id: "slab-03-tray",
        category: "objects",
        type: "桌面收纳",
        title: "Slab 03 CNC 阳极氧化收纳盘",
        skuPrefix: "SR-T03",
        price: 390,
        delivery: "现货 · 48 小时发出",
        defaultColorId: "silver",
        defaultSpecId: "tray",
        colors: [
          { id: "silver", name: "原生银", code: "SV", hex: "#cfd3d7", image: `${base}/prod-tray-silver.png` },
          { id: "bronze", name: "烟熏古铜", code: "BZ", hex: "#635345", image: `${base}/prod-tray-bronze.png` }
        ],
        specs: [
          { id: "tray", label: "单盘", code: "ONE", price: 390 },
          { id: "set", label: "含配重笔套装", code: "SET", price: 520 }
        ],
        variants: {
          "silver::tray": { stock: 18 },
          "silver::set": { stock: 9 },
          "bronze::tray": { stock: 6 },
          "bronze::set": { stock: 2 }
        }
      },
      {
        id: "tone-04-speaker",
        category: "audio",
        type: "声学设备",
        title: "Tone 04 紧凑声学蓝牙音箱",
        skuPrefix: "SR-A04",
        badge: "限量补货",
        price: 1680,
        delivery: "现货 · 2 年质保",
        defaultColorId: "oat",
        defaultSpecId: "std",
        colors: [
          { id: "oat", name: "燕麦铝", code: "OT", hex: "#ddd5c7", image: `${base}/prod-speaker-oat.png` },
          { id: "graphite", name: "石墨黑", code: "GR", hex: "#2e3136", image: `${base}/prod-speaker-graphite.png`, soldOut: true }
        ],
        specs: [
          { id: "std", label: "标准版", code: "STD", price: 1680 },
          { id: "duo", label: "双机立体声", code: "DUO", price: 3180, compareAt: 3360 }
        ],
        variants: {
          "oat::std": { stock: 5 },
          "oat::duo": { stock: 2 },
          "graphite::std": { stock: 0 },
          "graphite::duo": { stock: 0 }
        }
      }
    ];
  }

  function parseStockResult(res, fallback) {
    if (typeof res === "number" && Number.isFinite(res)) return Math.max(0, Math.floor(res));
    if (typeof res === "boolean") return res ? Math.max(1, fallback || 1) : 0;
    if (res && typeof res === "object" && typeof res.stock === "number" && Number.isFinite(res.stock)) {
      return Math.max(0, Math.floor(res.stock));
    }
    return fallback;
  }

  function create(mountEl, options) {
    if (!mountEl) throw new Error("MotionLabProductCard: mountEl is required");
    const rawOpts = options || {};
    const opts = Object.assign(
      {
        products: null,
        assetBase: DEFAULT_ASSET_BASE,
        mode: "browse",
        showSku: "auto",
        columns: null,
        currency: DEFAULT_CURRENCY,
        cartAnchorSelector: null,
        cartAnchorEl: null,
        simulatedLatencyMs: 220,
        confirmDurationMs: 750,
        isReducedMotion: null,
        onVariantChange: null,
        onCheckStock: null,
        onAddToCart: null,
        onCartChange: null,
        onQuickBuyToggle: null,
        onModeChange: null
      },
      rawOpts
    );

    let mode = opts.mode === "configurable" ? "configurable" : "browse";
    let showSkuPref =
      opts.showSku === true ? true : opts.showSku === false ? false : "auto";
    let activeCategory = "all";
    let destroyed = false;
    let nextSimulatedError = null;

    const products = Array.isArray(opts.products) && opts.products.length
      ? opts.products.slice()
      : createDefaultProducts(opts.assetBase);

    const cardState = new Map();
    const cardNodes = new Map();
    const cart = new Map();
    const stockCache = new Map(); // sku -> live resolved stock integer
    const activeTimers = new Set();
    const activeChips = new Set();

    function trackTimeout(fn, ms) {
      const id = global.setTimeout(() => {
        activeTimers.delete(id);
        if (!destroyed) fn();
      }, ms);
      activeTimers.add(id);
      return id;
    }

    function untrackTimeout(id) {
      if (!id) return;
      global.clearTimeout(id);
      activeTimers.delete(id);
    }

    function isReducedMotion() {
      if (typeof opts.isReducedMotion === "function") {
        return Boolean(opts.isReducedMotion());
      }
      if (mountEl.closest && mountEl.closest('[data-reduced-motion="true"]')) {
        return true;
      }
      return Boolean(
        global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    }

    function shouldShowSku() {
      if (showSkuPref === true) return true;
      if (showSkuPref === false) return false;
      return mode === "configurable";
    }

    function resolveAnchorEl() {
      if (opts.cartAnchorEl && opts.cartAnchorEl.isConnected) return opts.cartAnchorEl;
      if (opts.cartAnchorSelector) return document.querySelector(opts.cartAnchorSelector);
      return null;
    }

    function animateSpatialHandoff(sourceEl, targetEl, imageSrc) {
      if (!sourceEl || !targetEl || isReducedMotion()) return;
      const sr = sourceEl.getBoundingClientRect();
      const tr = targetEl.getBoundingClientRect();
      if (!sr.width || !tr.width) return;

      const chip = document.createElement("div");
      chip.className = "ml-pc-fly-chip";
      const img = document.createElement("img");
      img.src = sanitizeImageUrl(imageSrc);
      img.alt = "";
      chip.appendChild(img);
      document.body.appendChild(chip);
      activeChips.add(chip);

      const startX = sr.left + sr.width * 0.5 - 20;
      const startY = sr.top + sr.height * 0.44 - 25;
      const endX = tr.left + tr.width * 0.5 - 20;
      const endY = tr.top + tr.height * 0.5 - 25;
      const ctrlX = (startX + endX) * 0.5;
      const ctrlY = Math.min(startY, endY) - 48;

      const dur = 360;
      const t0 = performance.now();

      function step(now) {
        if (destroyed) {
          chip.remove();
          activeChips.delete(chip);
          return;
        }
        const p = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - p, 3);
        const inv = 1 - e;
        const x = inv * inv * startX + 2 * inv * e * ctrlX + e * e * endX;
        const y = inv * inv * startY + 2 * inv * e * ctrlY + e * e * endY;
        const scale = 1 - 0.54 * e;
        const opacity = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        chip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        chip.style.opacity = opacity.toFixed(3);
        if (p < 1) {
          global.requestAnimationFrame(step);
        } else {
          chip.remove();
          activeChips.delete(chip);
          targetEl.classList.remove("is-bag-pulse");
          void targetEl.offsetWidth;
          targetEl.classList.add("is-bag-pulse");
        }
      }
      global.requestAnimationFrame(step);
    }

    const grid = document.createElement("div");
    grid.className = "ml-pc-grid";
    if (opts.columns === 1) grid.classList.add("is-cols-1");
    else if (opts.columns === 2) grid.classList.add("is-cols-2");
    mountEl.innerHTML = "";
    mountEl.appendChild(grid);

    function resolveSku(product, colorId, specId) {
      const color = product.colors.find((c) => c.id === colorId) || product.colors[0];
      const spec = product.specs.find((s) => s.id === specId) || product.specs[0];
      const key = `${color.id}::${spec.id}`;
      const override = (product.variants && product.variants[key]) || {};
      const defaultStock = typeof override.stock === "number" ? override.stock : (color.soldOut ? 0 : 8);
      const price = typeof override.price === "number" ? override.price : (spec.price !== undefined ? spec.price : product.price);
      const compareAt =
        typeof override.compareAt === "number"
          ? override.compareAt
          : (spec.compareAt !== undefined ? spec.compareAt : product.compareAt);
      const sku = override.sku || `${product.skuPrefix}-${color.code}-${spec.code}`;
      const stock = stockCache.has(sku) ? stockCache.get(sku) : defaultStock;
      return { color, spec, stock, defaultStock, price, compareAt, sku };
    }

    let stockCheckerIsAsync = false;

    function getStockSync(product, colorId, specId) {
      const info = resolveSku(product, colorId, specId);
      if (stockCache.has(info.sku)) return stockCache.get(info.sku);
      if (typeof opts.onCheckStock === "function" && !stockCheckerIsAsync) {
        try {
          const maybe = opts.onCheckStock({
            product,
            colorId: info.color.id,
            specId: info.spec.id,
            sku: info.sku
          });
          if (maybe && typeof maybe.then === "function") {
            // Async stock checker detected: avoid calling it in sync render loops;
            // suppress unhandled rejection on probe and delegate strictly to runStockCheck().
            stockCheckerIsAsync = true;
            maybe.then(
              (resolved) => {
                if (destroyed) return;
                stockCache.set(info.sku, parseStockResult(resolved, info.defaultStock));
              },
              () => {}
            );
            return info.defaultStock;
          }
          const parsed = parseStockResult(maybe, info.defaultStock);
          stockCache.set(info.sku, parsed);
          return parsed;
        } catch (_) {
          return info.defaultStock;
        }
      }
      return info.defaultStock;
    }

    function runStockCheck(product, state, seq) {
      if (typeof opts.onCheckStock !== "function") return;
      const info = resolveSku(product, state.colorId, state.specId);
      let result;
      try {
        result = opts.onCheckStock({
          product,
          colorId: info.color.id,
          specId: info.spec.id,
          sku: info.sku
        });
      } catch (_) {
        return;
      }
      if (result && typeof result.then === "function") {
        state.checkingStockSeq = seq;
        updateCard(product.id, false);
        result
          .then((resolved) => {
            // Monotonic variantSeq race guard: discard stale async responses
            if (destroyed || state.variantSeq !== seq) return;
            const parsed = parseStockResult(resolved, info.defaultStock);
            stockCache.set(info.sku, parsed);
            if (state.checkingStockSeq === seq) state.checkingStockSeq = 0;
            updateCard(product.id, false);
          })
          .catch(() => {
            if (destroyed || state.variantSeq !== seq) return;
            if (state.checkingStockSeq === seq) state.checkingStockSeq = 0;
            updateCard(product.id, false);
          });
      } else {
        const parsed = parseStockResult(result, info.defaultStock);
        stockCache.set(info.sku, parsed);
      }
    }

    function colorHasAnyStock(product, colorId) {
      return product.specs.some((s) => getStockSync(product, colorId, s.id) > 0);
    }

    function findAvailableAlternative(product, colorId, specId) {
      for (let i = 0; i < product.specs.length; i += 1) {
        const s = product.specs[i];
        if (s.id !== specId && getStockSync(product, colorId, s.id) > 0) {
          return { colorId, specId: s.id, label: `切换「${s.label}」` };
        }
      }
      for (let i = 0; i < product.colors.length; i += 1) {
        const c = product.colors[i];
        if (c.id === colorId) continue;
        if (getStockSync(product, c.id, specId) > 0) {
          return { colorId: c.id, specId, label: `切换「${c.name}」` };
        }
        for (let j = 0; j < product.specs.length; j += 1) {
          const s = product.specs[j];
          if (getStockSync(product, c.id, s.id) > 0) {
            return { colorId: c.id, specId: s.id, label: `切换「${c.name}」` };
          }
        }
      }
      return null;
    }

    function swapImage(state, nodes, nextSrc, nextAlt, expectedVariantSeq) {
      const safeSrc = sanitizeImageUrl(nextSrc);
      const currentBase = nodes.baseImg;
      if (currentBase.dataset.src === safeSrc) {
        nodes.media.querySelectorAll(".ml-pc-media-img.is-incoming").forEach((el) => el.remove());
        return;
      }

      state.swapSeq += 1;
      const mySwapSeq = state.swapSeq;
      const myVariantSeq = expectedVariantSeq;

      nodes.media.querySelectorAll(".ml-pc-media-img.is-incoming").forEach((el) => el.remove());

      const preloader = new Image();
      preloader.src = safeSrc;

      const commit = () => {
        // Race guard: discard if a newer colorway/variant or swap was initiated
        if (destroyed || state.swapSeq !== mySwapSeq || state.variantSeq !== myVariantSeq) return;
        if (isReducedMotion()) {
          currentBase.src = safeSrc;
          currentBase.dataset.src = safeSrc;
          currentBase.alt = nextAlt;
          return;
        }
        const incoming = document.createElement("img");
        incoming.className = "ml-pc-media-img is-incoming";
        incoming.src = safeSrc;
        incoming.alt = nextAlt;
        nodes.media.appendChild(incoming);
        void incoming.offsetWidth;
        incoming.classList.add("is-visible");

        let settled = false;
        const settle = () => {
          if (settled) return;
          settled = true;
          if (destroyed || state.swapSeq !== mySwapSeq || state.variantSeq !== myVariantSeq) {
            incoming.remove();
            return;
          }
          currentBase.src = safeSrc;
          currentBase.dataset.src = safeSrc;
          currentBase.alt = nextAlt;
          incoming.remove();
        };
        incoming.addEventListener("transitionend", settle, { once: true });
        trackTimeout(settle, 300);
      };

      if (typeof preloader.decode === "function") {
        preloader.decode().then(commit).catch(commit);
      } else {
        preloader.onload = commit;
        preloader.onerror = commit;
      }
    }

    function emitCartChange(lastAdded) {
      const items = Array.from(cart.values()).map((it) => Object.assign({}, it));
      const totalQty = items.reduce((sum, it) => sum + it.qty, 0);
      const subtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
      if (typeof opts.onCartChange === "function") {
        opts.onCartChange({ items, totalQty, subtotal, lastAdded: lastAdded || null });
      }
    }

    function applyVariantChange(product, nextColorId, nextSpecId, emitCallback) {
      const state = cardState.get(product.id);
      if (!state) return;
      const prevInfo = resolveSku(product, state.colorId, state.specId);
      if (nextColorId) state.colorId = nextColorId;
      if (nextSpecId) state.specId = nextSpecId;
      state.variantSeq += 1;
      const seq = state.variantSeq;
      state.errorMsg = "";
      state.errorSku = null;
      state.qty = 1;
      const nextInfo = resolveSku(product, state.colorId, state.specId);
      if (state.confirmedSku && state.confirmedSku !== nextInfo.sku) {
        untrackTimeout(state.confirmedTimer);
        state.confirmedTimer = null;
        state.confirmedSku = null;
      }
      if (prevInfo.sku !== nextInfo.sku) {
        runStockCheck(product, state, seq);
      }
      updateCard(product.id, true);
      if (emitCallback && typeof opts.onVariantChange === "function") {
        opts.onVariantChange(resolveSku(product, state.colorId, state.specId));
      }
    }

    function updateCard(productId, shouldSwapMedia) {
      const product = products.find((p) => p.id === productId);
      const state = cardState.get(productId);
      const nodes = cardNodes.get(productId);
      if (!product || !state || !nodes) return;

      const info = resolveSku(product, state.colorId, state.specId);
      const liveStock = getStockSync(product, state.colorId, state.specId);
      const inBagQty = (cart.get(info.sku) && cart.get(info.sku).qty) || 0;
      const remainingStock = Math.max(0, liveStock - inBagQty);
      const available = liveStock > 0;
      const atCeiling = available && remainingStock === 0;
      const isPending = state.pendingSkus.has(info.sku);
      const isConfirmed = !isPending && state.confirmedSku === info.sku;
      const isCheckingStock = state.checkingStockSeq === state.variantSeq && state.variantSeq > 0;
      const panelExpanded = mode === "configurable" || state.quickOpen;
      const skuVisible = shouldShowSku();

      // Clamp quantity cleanly into [1, Math.max(1, remainingStock)]
      const maxSelectable = Math.max(1, remainingStock);
      if (state.qty > maxSelectable) state.qty = maxSelectable;
      if (state.qty < 1) state.qty = 1;

      nodes.card.classList.toggle("is-mode-browse", mode === "browse");
      nodes.card.classList.toggle("is-mode-configurable", mode === "configurable");
      nodes.card.classList.toggle("is-quick-open", mode === "browse" && state.quickOpen);
      nodes.card.classList.toggle("is-unavailable", !available);
      nodes.card.dataset.mode = mode;
      nodes.card.dataset.sku = info.sku;
      nodes.card.dataset.available = String(available);
      nodes.card.dataset.pending = String(isPending);

      if ("inert" in nodes.configClip) {
        nodes.configClip.inert = !panelExpanded;
      }
      nodes.configShell.setAttribute("aria-hidden", String(!panelExpanded));

      // Decode-gated media swap (true-to-color photograph preserved even when unavailable)
      if (shouldSwapMedia !== false) {
        swapImage(
          state,
          nodes,
          info.color.image,
          `${product.title} — ${info.color.name}`,
          state.variantSeq
        );
      }

      // Editorial badge: only render when genuinely meaningful (zero empty tags)
      if (!available) {
        nodes.tag.textContent = "暂时缺货";
        nodes.tag.className = "ml-pc-tag is-soldout";
        nodes.tag.hidden = false;
      } else if (info.compareAt && info.compareAt > info.price) {
        const pct = Math.round((1 - info.price / info.compareAt) * 100);
        nodes.tag.textContent = `季末 -${pct}%`;
        nodes.tag.className = "ml-pc-tag is-offer";
        nodes.tag.hidden = false;
      } else if (product.badge) {
        nodes.tag.textContent = product.badge;
        nodes.tag.className = "ml-pc-tag";
        nodes.tag.hidden = false;
      } else {
        nodes.tag.hidden = true;
      }

      // Price & compare-at
      nodes.price.textContent = formatPrice(info.price, opts.currency);
      if (info.compareAt && info.compareAt > info.price) {
        nodes.compare.textContent = formatPrice(info.compareAt, opts.currency);
        nodes.compare.hidden = false;
      } else {
        nodes.compare.hidden = true;
      }

      // Active colorway label + SKU visibility
      nodes.colorName.textContent = info.color.name;
      nodes.metaVariant.textContent = `${info.color.name} · ${info.spec.label}`;
      nodes.metaSku.textContent = info.sku;
      nodes.metaSku.hidden = !skuVisible;

      // Also show quiet SKU in browse row ONLY when showSku is true AND panel is collapsed
      nodes.browseSku.textContent = info.sku;
      nodes.browseSku.hidden = !(skuVisible && !panelExpanded);

      // Update swatches
      nodes.swatchBtns.forEach((btn) => {
        const cid = btn.dataset.colorId;
        const active = cid === info.color.id;
        const soldOut = !colorHasAnyStock(product, cid);
        btn.classList.toggle("is-active", active);
        btn.classList.toggle("is-soldout", soldOut);
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute(
          "aria-label",
          soldOut ? `配色：${btn.dataset.colorName}（暂时缺货）` : `配色：${btn.dataset.colorName}`
        );
      });

      // Browse Mode Quick Buy / Collapse trigger
      const colorSoldOut = !colorHasAnyStock(product, info.color.id);
      nodes.quickTrigger.setAttribute("aria-expanded", String(state.quickOpen));
      nodes.quickTrigger.classList.toggle("is-soldout-trigger", !state.quickOpen && (!available || colorSoldOut));
      if (state.quickOpen) {
        nodes.quickTrigger.innerHTML = `${SVG_CHEVRON_UP}<span>收起</span>`;
        nodes.quickTrigger.setAttribute("aria-label", `收起 ${product.title} 快速选购面板`);
      } else if (!available) {
        nodes.quickTrigger.innerHTML = `<span>查看规格</span>`;
        nodes.quickTrigger.setAttribute("aria-label", `展开 ${product.title} 查看可选规格`);
      } else {
        nodes.quickTrigger.innerHTML = `${SVG_PLUS}<span>快速选购</span>`;
        nodes.quickTrigger.setAttribute("aria-label", `快速选购 ${product.title}`);
      }

      // Quiet Browse Mode inline recovery line when collapsed & currently selected variant is unavailable
      nodes.browseNotice.innerHTML = "";
      if (mode === "browse" && !state.quickOpen && !available) {
        nodes.browseNotice.hidden = false;
        const txt = document.createElement("span");
        txt.textContent = colorSoldOut
          ? `${info.color.name}暂时缺货`
          : `${info.color.name} · ${info.spec.label}暂缺`;
        nodes.browseNotice.appendChild(txt);
        const alt = findAvailableAlternative(product, info.color.id, info.spec.id);
        if (alt) {
          const recBtn = document.createElement("button");
          recBtn.type = "button";
          recBtn.className = "ml-pc-hint-action";
          recBtn.textContent = alt.label;
          recBtn.addEventListener("click", () => {
            applyVariantChange(product, alt.colorId, alt.specId, true);
          });
          nodes.browseNotice.appendChild(recBtn);
        }
      } else {
        nodes.browseNotice.hidden = true;
      }

      // Update Spec / Edition pills (Variant Availability Matrix)
      nodes.specBtns.forEach((btn) => {
        const sid = btn.dataset.specId;
        const active = sid === info.spec.id;
        const specStock = getStockSync(product, info.color.id, sid);
        btn.classList.toggle("is-active", active);
        btn.classList.toggle("is-soldout", specStock <= 0);
        btn.setAttribute("aria-pressed", String(active));
        btn.setAttribute(
          "aria-label",
          specStock > 0 ? btn.dataset.specLabel : `${btn.dataset.specLabel}（当前配色暂时缺货）`
        );
      });

      // Live Stock & Recovery Hint Line inside Quick-Configure / Configurable Panel
      nodes.hint.className = "ml-pc-hint";
      nodes.hint.innerHTML = "";
      if (isCheckingStock) {
        const msg = document.createElement("span");
        msg.textContent = "正在确认库存…";
        nodes.hint.appendChild(msg);
      } else if (!available) {
        nodes.hint.classList.add("is-warning");
        const msg = document.createElement("span");
        msg.textContent = `${info.color.name} · ${info.spec.label}暂时缺货`;
        nodes.hint.appendChild(msg);
        const alt = findAvailableAlternative(product, info.color.id, info.spec.id);
        if (alt) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-pc-hint-action";
          btn.textContent = alt.label;
          btn.addEventListener("click", () => {
            applyVariantChange(product, alt.colorId, alt.specId, true);
          });
          nodes.hint.appendChild(btn);
        }
      } else if (atCeiling) {
        const msg = document.createElement("span");
        msg.textContent = `购物袋已有 ${inBagQty} 件（已达当前库存上限）`;
        nodes.hint.appendChild(msg);
      } else if (remainingStock <= 3) {
        nodes.hint.classList.add("is-low");
        const msg = document.createElement("span");
        msg.textContent = inBagQty > 0
          ? `仅余 ${remainingStock} 件可加购（袋中 ${inBagQty} 件）`
          : `仅余 ${liveStock} 件`;
        nodes.hint.appendChild(msg);
      } else {
        const msg = document.createElement("span");
        msg.textContent = inBagQty > 0
          ? `${product.delivery || "现货 · 48 小时发出"} · 袋中 ${inBagQty} 件`
          : (product.delivery || "现货 · 48 小时发出");
        nodes.hint.appendChild(msg);
      }

      // Quantity Stepper (stock-aware)
      const stepperDisabled = !available || atCeiling || isPending;
      nodes.stepper.classList.toggle("is-disabled", stepperDisabled);
      nodes.stepVal.textContent = String(available && !atCeiling ? state.qty : 0);
      nodes.stepDec.disabled = stepperDisabled || state.qty <= 1;
      nodes.stepInc.disabled = stepperDisabled || state.qty >= remainingStock;
      nodes.stepInc.title = state.qty >= remainingStock && available ? `最多可选 ${remainingStock} 件` : "增加数量";

      // Primary CTA Button State (restrained transient confirmation, real async pending)
      nodes.cta.classList.remove("is-pending", "is-confirmed");
      nodes.cta.removeAttribute("aria-busy");
      if (!available) {
        nodes.cta.disabled = true;
        nodes.cta.setAttribute("aria-disabled", "true");
        nodes.cta.textContent = "暂时缺货";
      } else if (isPending) {
        nodes.cta.disabled = true;
        nodes.cta.setAttribute("aria-disabled", "true");
        nodes.cta.setAttribute("aria-busy", "true");
        nodes.cta.classList.add("is-pending");
        nodes.cta.innerHTML = '<span class="ml-pc-spinner" aria-hidden="true"></span><span>加入中…</span>';
      } else if (atCeiling) {
        nodes.cta.disabled = true;
        nodes.cta.setAttribute("aria-disabled", "true");
        nodes.cta.textContent = "已达库存上限";
      } else if (isConfirmed) {
        // Brief restrained confirmation (~750ms) — NOT disabled so intentional re-add is never blocked!
        nodes.cta.disabled = false;
        nodes.cta.removeAttribute("aria-disabled");
        nodes.cta.classList.add("is-confirmed");
        nodes.cta.innerHTML = `${SVG_CHECK}<span>已加入</span>`;
      } else {
        nodes.cta.disabled = false;
        nodes.cta.removeAttribute("aria-disabled");
        nodes.cta.textContent = state.qty > 1 ? `加入购物袋 (${state.qty})` : "加入购物袋";
      }

      // Calm Inline Error + Immediate Retry Row
      if (state.errorMsg && (!state.errorSku || state.errorSku === info.sku)) {
        nodes.errorText.textContent = state.errorMsg;
        nodes.errorRow.hidden = false;
      } else {
        nodes.errorRow.hidden = true;
      }
    }

    function syncAllCards(shouldSwapMedia) {
      cardNodes.forEach((_, pid) => updateCard(pid, shouldSwapMedia));
    }

    function handleAddToCart(product) {
      const state = cardState.get(product.id);
      const nodes = cardNodes.get(product.id);
      if (!state || !nodes || destroyed) return Promise.resolve(false);

      const info = resolveSku(product, state.colorId, state.specId);
      const liveStock = getStockSync(product, state.colorId, state.specId);
      const inBagQty = (cart.get(info.sku) && cart.get(info.sku).qty) || 0;
      const remainingStock = Math.max(0, liveStock - inBagQty);
      if (liveStock <= 0 || remainingStock <= 0) return Promise.resolve(false);

      // Duplicate submission guard strictly via real in-flight pending SKU map
      if (state.pendingSkus.has(info.sku)) {
        return Promise.resolve(false);
      }

      const reqQty = Math.max(1, Math.min(state.qty, remainingStock));
      const idempotencyKey = makeIdempotencyKey(info.sku);

      state.pendingSkus.set(info.sku, idempotencyKey);
      state.errorMsg = "";
      state.errorSku = null;
      if (state.confirmedSku === info.sku) {
        untrackTimeout(state.confirmedTimer);
        state.confirmedTimer = null;
        state.confirmedSku = null;
      }
      updateCard(product.id, false);

      const payload = {
        productId: product.id,
        title: product.title,
        type: product.type || "",
        sku: info.sku,
        colorId: info.color.id,
        colorName: info.color.name,
        colorHex: info.color.hex,
        specId: info.spec.id,
        specLabel: info.spec.label,
        image: info.color.image,
        price: info.price,
        qty: reqQty,
        maxStock: liveStock,
        idempotencyKey
      };

      const latency = Math.max(0, Number(opts.simulatedLatencyMs) || 0);
      let requestPromise;

      if (nextSimulatedError !== null) {
        const errMessage = nextSimulatedError;
        nextSimulatedError = null;
        requestPromise = new Promise((_, reject) => {
          trackTimeout(() => reject(new Error(errMessage)), latency);
        });
      } else if (typeof opts.onAddToCart === "function") {
        try {
          requestPromise = Promise.resolve(opts.onAddToCart(payload, { idempotencyKey }));
        } catch (syncErr) {
          requestPromise = Promise.reject(syncErr);
        }
      } else {
        requestPromise = new Promise((resolve) => {
          trackTimeout(() => resolve({ ok: true, idempotencyKey }), latency);
        });
      }

      return requestPromise
        .then((res) => {
          if (destroyed) return false;
          if (res === false || (res && typeof res === "object" && res.ok === false)) {
            throw new Error((res && res.error) || "加入购物袋失败，请重试");
          }

          state.pendingSkus.delete(info.sku);

          // Commit cleanly to cart respecting live stock ceiling
          const latestStock = getStockSync(product, info.color.id, info.spec.id);
          const existing = cart.get(info.sku);
          const prevQty = existing ? existing.qty : 0;
          const committedTotal = Math.min(latestStock, prevQty + reqQty);
          const actualAdded = Math.max(0, committedTotal - prevQty);

          if (actualAdded > 0) {
            if (existing) {
              existing.qty = committedTotal;
              existing.maxStock = latestStock;
            } else {
              cart.set(info.sku, Object.assign({}, payload, { qty: committedTotal, maxStock: latestStock }));
            }
          }

          // Reset stepper qty back to 1 cleanly after commit
          state.qty = 1;

          // Restrained transient confirmation (~750ms)
          untrackTimeout(state.confirmedTimer);
          state.confirmedSku = info.sku;
          state.confirmedTimer = trackTimeout(() => {
            if (state.confirmedSku === info.sku) {
              state.confirmedSku = null;
              state.confirmedTimer = null;
              updateCard(product.id, false);
            }
          }, opts.confirmDurationMs);

          updateCard(product.id, false);

          const anchorEl = resolveAnchorEl();
          animateSpatialHandoff(nodes.media, anchorEl, info.color.image);
          emitCartChange(Object.assign({}, payload, { qty: actualAdded || reqQty }));
          return true;
        })
        .catch((err) => {
          if (destroyed) return false;
          // Rollback cleanly: release pending, DO NOT mutate bag, preserve variant & qty!
          state.pendingSkus.delete(info.sku);
          state.errorMsg = (err && err.message) ? String(err.message) : "加入购物袋失败，请重试";
          state.errorSku = info.sku;
          updateCard(product.id, false);
          return false;
        });
    }

    function renderAll(list) {
      grid.innerHTML = "";
      cardNodes.clear();

      list.forEach((product) => {
        if (!cardState.has(product.id)) {
          cardState.set(product.id, {
            colorId: product.defaultColorId || product.colors[0].id,
            specId: product.defaultSpecId || product.specs[0].id,
            qty: 1,
            quickOpen: false,
            variantSeq: 0,
            swapSeq: 0,
            checkingStockSeq: 0,
            pendingSkus: new Map(),
            confirmedSku: null,
            confirmedTimer: null,
            errorMsg: "",
            errorSku: null
          });
        }
        const state = cardState.get(product.id);
        const initial = resolveSku(product, state.colorId, state.specId);

        const card = document.createElement("article");
        card.className = "ml-pc-card";
        card.dataset.productId = product.id;

        // 1. Photo-First 4:5 Studio Media Well
        const media = document.createElement("div");
        media.className = "ml-pc-media";

        const baseImg = document.createElement("img");
        baseImg.className = "ml-pc-media-img";
        const initialSafeImg = sanitizeImageUrl(initial.color.image);
        baseImg.src = initialSafeImg;
        baseImg.dataset.src = initialSafeImg;
        baseImg.alt = `${product.title} — ${initial.color.name}`;
        baseImg.loading = "eager";
        media.appendChild(baseImg);

        const tag = document.createElement("span");
        tag.className = "ml-pc-tag";
        tag.hidden = true;
        media.appendChild(tag);
        card.appendChild(media);

        // 2. Editorial Body
        const body = document.createElement("div");
        body.className = "ml-pc-body";

        const head = document.createElement("div");
        head.className = "ml-pc-head";

        const titleWrap = document.createElement("div");
        titleWrap.className = "ml-pc-title-wrap";
        const title = document.createElement("h3");
        title.className = "ml-pc-title";
        title.textContent = product.title;
        titleWrap.appendChild(title);

        if (product.type) {
          const typeEl = document.createElement("span");
          typeEl.className = "ml-pc-type";
          typeEl.textContent = product.type;
          titleWrap.appendChild(typeEl);
        }

        const priceGroup = document.createElement("div");
        priceGroup.className = "ml-pc-price-group";
        const compare = document.createElement("span");
        compare.className = "ml-pc-compare";
        compare.hidden = true;
        const price = document.createElement("span");
        price.className = "ml-pc-price";
        priceGroup.append(compare, price);

        head.append(titleWrap, priceGroup);

        // 3. Swatch Row + Understated Quick Buy Trigger
        const swatchBar = document.createElement("div");
        swatchBar.className = "ml-pc-swatch-bar";

        const swatchesWrap = document.createElement("div");
        swatchesWrap.className = "ml-pc-swatches-wrap";

        const swatchesRow = document.createElement("div");
        swatchesRow.className = "ml-pc-swatches";
        swatchesRow.setAttribute("role", "group");
        swatchesRow.setAttribute("aria-label", `${product.title} 颜色选择`);

        const swatchBtns = product.colors.map((c) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-pc-swatch";
          btn.dataset.colorId = c.id;
          btn.dataset.colorName = c.name;
          btn.title = c.name;
          const dot = document.createElement("span");
          dot.className = "ml-pc-swatch-dot";
          dot.style.backgroundColor = c.hex;
          btn.appendChild(dot);

          btn.addEventListener("click", () => {
            applyVariantChange(product, c.id, state.specId, true);
          });
          swatchesRow.appendChild(btn);
          return btn;
        });

        const colorName = document.createElement("span");
        colorName.className = "ml-pc-color-name";
        swatchesWrap.append(swatchesRow, colorName);

        const browseSku = document.createElement("span");
        browseSku.className = "ml-pc-sku";
        browseSku.hidden = true;

        const panelId = `ml-pc-cfg-${product.id}-${Math.random().toString(36).slice(2, 6)}`;
        const quickTrigger = document.createElement("button");
        quickTrigger.type = "button";
        quickTrigger.className = "ml-pc-quick-trigger";
        quickTrigger.setAttribute("aria-controls", panelId);
        quickTrigger.setAttribute("aria-expanded", "false");
        quickTrigger.addEventListener("click", () => {
          state.quickOpen = !state.quickOpen;
          updateCard(product.id, false);
          if (typeof opts.onQuickBuyToggle === "function") {
            opts.onQuickBuyToggle({ productId: product.id, open: state.quickOpen });
          }
        });

        swatchBar.append(swatchesWrap, browseSku, quickTrigger);

        // Quiet Browse-Mode unavailable notice (shown only when collapsed & unavailable)
        const browseNotice = document.createElement("div");
        browseNotice.className = "ml-pc-browse-notice";
        browseNotice.hidden = true;
        browseNotice.setAttribute("aria-live", "polite");

        // 4. Smooth Inline Quick-Configure Panel (Zero heavy box-in-box, clean hairline top divider)
        const configShell = document.createElement("div");
        configShell.className = "ml-pc-config-shell";
        configShell.id = panelId;
        const configClip = document.createElement("div");
        configClip.className = "ml-pc-config-clip";
        const configInner = document.createElement("div");
        configInner.className = "ml-pc-config-inner";

        const metaRow = document.createElement("div");
        metaRow.className = "ml-pc-meta-row";
        const metaVariant = document.createElement("span");
        metaVariant.className = "ml-pc-meta-variant";
        const metaSku = document.createElement("span");
        metaSku.className = "ml-pc-sku";
        metaSku.hidden = true;
        metaRow.append(metaVariant, metaSku);

        const specsRow = document.createElement("div");
        specsRow.className = "ml-pc-specs";
        specsRow.setAttribute("role", "group");
        specsRow.setAttribute("aria-label", `${product.title} 规格选择`);

        const specBtns = product.specs.map((s) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ml-pc-spec";
          btn.dataset.specId = s.id;
          btn.dataset.specLabel = s.label;
          btn.textContent = s.label;

          btn.addEventListener("click", () => {
            const st = getStockSync(product, state.colorId, s.id);
            if (st <= 0) {
              btn.classList.remove("is-detent");
              void btn.offsetWidth;
              btn.classList.add("is-detent");
            }
            applyVariantChange(product, state.colorId, s.id, true);
          });
          specsRow.appendChild(btn);
          return btn;
        });

        const hint = document.createElement("div");
        hint.className = "ml-pc-hint";
        hint.setAttribute("aria-live", "polite");

        // Quantity Stepper + Focused Primary Add-to-Bag CTA
        const buyRow = document.createElement("div");
        buyRow.className = "ml-pc-buy-row";

        const stepper = document.createElement("div");
        stepper.className = "ml-pc-stepper";
        stepper.setAttribute("role", "group");
        stepper.setAttribute("aria-label", `${product.title} 购买数量`);

        const stepDec = document.createElement("button");
        stepDec.type = "button";
        stepDec.className = "ml-pc-step-btn";
        stepDec.textContent = "−";
        stepDec.setAttribute("aria-label", "减少数量");
        stepDec.addEventListener("click", () => {
          if (state.qty > 1) {
            state.qty -= 1;
            updateCard(product.id, false);
          }
        });

        const stepVal = document.createElement("span");
        stepVal.className = "ml-pc-step-val";
        stepVal.textContent = "1";
        stepVal.setAttribute("aria-live", "polite");

        const stepInc = document.createElement("button");
        stepInc.type = "button";
        stepInc.className = "ml-pc-step-btn";
        stepInc.textContent = "+";
        stepInc.setAttribute("aria-label", "增加数量");
        stepInc.addEventListener("click", () => {
          const curInfo = resolveSku(product, state.colorId, state.specId);
          const stock = getStockSync(product, state.colorId, state.specId);
          const inBag = (cart.get(curInfo.sku) && cart.get(curInfo.sku).qty) || 0;
          const remain = Math.max(0, stock - inBag);
          if (state.qty < remain) {
            state.qty += 1;
            updateCard(product.id, false);
          }
        });

        stepper.append(stepDec, stepVal, stepInc);

        const cta = document.createElement("button");
        cta.type = "button";
        cta.className = "ml-pc-cta";
        cta.addEventListener("click", () => {
          handleAddToCart(product);
        });

        buyRow.append(stepper, cta);

        // Calm Inline Error + Immediate Retry Row
        const errorRow = document.createElement("div");
        errorRow.className = "ml-pc-error-row";
        errorRow.setAttribute("role", "alert");
        errorRow.hidden = true;
        const errorText = document.createElement("span");
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "ml-pc-retry-btn";
        retryBtn.textContent = "重试";
        retryBtn.addEventListener("click", () => {
          handleAddToCart(product);
        });
        errorRow.append(errorText, retryBtn);

        configInner.append(metaRow, specsRow, hint, buyRow, errorRow);
        configClip.appendChild(configInner);
        configShell.appendChild(configClip);

        // Escape inside card collapses quick-configure panel cleanly in Browse Mode
        card.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && mode === "browse" && state.quickOpen) {
            state.quickOpen = false;
            updateCard(product.id, false);
            quickTrigger.focus();
            if (typeof opts.onQuickBuyToggle === "function") {
              opts.onQuickBuyToggle({ productId: product.id, open: false });
            }
          }
        });

        body.append(head, swatchBar, browseNotice, configShell);
        card.appendChild(body);
        grid.appendChild(card);

        cardNodes.set(product.id, {
          card,
          media,
          baseImg,
          tag,
          price,
          compare,
          colorName,
          browseSku,
          quickTrigger,
          browseNotice,
          configShell,
          configClip,
          metaVariant,
          metaSku,
          swatchBtns,
          specBtns,
          hint,
          stepper,
          stepDec,
          stepVal,
          stepInc,
          cta,
          errorRow,
          errorText,
          retryBtn
        });

        updateCard(product.id, true);
      });
    }

    renderAll(products);

    function findProductBySku(sku) {
      for (let i = 0; i < products.length; i += 1) {
        const p = products[i];
        for (let c = 0; c < p.colors.length; c += 1) {
          for (let s = 0; s < p.specs.length; s += 1) {
            const info = resolveSku(p, p.colors[c].id, p.specs[s].id);
            if (info.sku === sku) {
              return { product: p, colorId: p.colors[c].id, specId: p.specs[s].id, info };
            }
          }
        }
      }
      return null;
    }

    return {
      setMode(nextMode) {
        const normalized = nextMode === "configurable" ? "configurable" : "browse";
        if (mode === normalized) return;
        mode = normalized;
        if (mode === "browse") {
          cardState.forEach((st) => {
            st.quickOpen = false;
          });
        }
        syncAllCards(false);
        if (typeof opts.onModeChange === "function") {
          opts.onModeChange(mode);
        }
      },
      getMode() {
        return mode;
      },
      setShowSku(val) {
        if (val === "auto") showSkuPref = "auto";
        else showSkuPref = val === true || val === "true";
        syncAllCards(false);
      },
      setCategory(category) {
        activeCategory = category || "all";
        const filtered =
          activeCategory === "all"
            ? products
            : products.filter((p) => p.category === activeCategory);
        renderAll(filtered);
        return filtered.length;
      },
      setQuickOpen(productId, open) {
        const state = cardState.get(productId);
        if (!state) return;
        state.quickOpen = Boolean(open);
        updateCard(productId, false);
      },
      selectVariant(productId, colorId, specId) {
        const product = products.find((p) => p.id === productId);
        if (!product) return;
        applyVariantChange(product, colorId, specId, false);
      },
      setQuantity(productId, qty) {
        const state = cardState.get(productId);
        if (!state) return;
        state.qty = Math.max(1, Math.floor(Number(qty) || 1));
        updateCard(productId, false);
      },
      simulateNextError(message) {
        nextSimulatedError =
          message || "模拟网络波动：未能加入购物袋，已保留所选规格与数量";
      },
      updateCartQty(sku, delta) {
        const item = cart.get(sku);
        if (!item) return;
        const found = findProductBySku(sku);
        const stockCap = found
          ? getStockSync(found.product, found.colorId, found.specId)
          : (item.maxStock || 99);
        const nextQty = item.qty + Number(delta || 0);
        if (nextQty <= 0) {
          cart.delete(sku);
        } else {
          item.qty = Math.min(stockCap, nextQty);
          item.maxStock = stockCap;
        }
        syncAllCards(false);
        emitCartChange(null);
      },
      removeFromCart(sku) {
        if (!cart.has(sku)) return;
        cart.delete(sku);
        syncAllCards(false);
        emitCartChange(null);
      },
      clearCart() {
        cart.clear();
        syncAllCards(false);
        emitCartChange(null);
      },
      getCart() {
        const items = Array.from(cart.values()).map((it) => Object.assign({}, it));
        return {
          items,
          totalQty: items.reduce((s, it) => s + it.qty, 0),
          subtotal: items.reduce((s, it) => s + it.price * it.qty, 0)
        };
      },
      getState(productId) {
        if (productId) {
          const product = products.find((p) => p.id === productId);
          const st = cardState.get(productId);
          if (!product || !st) return null;
          const info = resolveSku(product, st.colorId, st.specId);
          return {
            mode,
            showSku: shouldShowSku(),
            productId,
            colorId: st.colorId,
            specId: st.specId,
            sku: info.sku,
            qty: st.qty,
            quickOpen: st.quickOpen,
            pending: st.pendingSkus.has(info.sku),
            error: st.errorMsg || null
          };
        }
        return {
          mode,
          showSku: shouldShowSku(),
          category: activeCategory,
          cartTotalQty: Array.from(cart.values()).reduce((s, it) => s + it.qty, 0)
        };
      },
      destroy() {
        destroyed = true;
        activeTimers.forEach((id) => global.clearTimeout(id));
        activeTimers.clear();
        activeChips.forEach((chip) => chip.remove());
        activeChips.clear();
        mountEl.innerHTML = "";
        cardNodes.clear();
      }
    };
  }

  global.MotionLabProductCard = {
    create,
    createDefaultProducts
  };

  /* ==========================================================================
   * MOTION LAB COMPONENT REGISTRY ENTRY (Component 20 of 20)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "product-card",
    title: "Product Card",
    category: "Cards",
    version: "2.2.0",
    sourceFile: "assets/js/components/product-card.js",
    tagline:
      "Photo-first dual-mode commerce card featuring an editorial Browse Mode with inline Quick-Configure disclosure, a high-density Configurable Mode, true-color unavailable variant handling, stock-aware quantity stepping, and async idempotent add-to-bag.",
    triggers:
      "Colorway Swatch · Quick Buy Disclosure · Spec Pill · Qty Stepper · Async Add to Bag · Unavailable Recovery",
    tokens:
      "--ml-color-surface; --ml-color-surface-subtle; --ml-color-text; --ml-color-text-secondary; --ml-color-text-muted; --ml-color-border; --ml-color-border-strong; --ml-color-warning; --ml-color-error; --ml-color-error-soft; --ml-r-4; --ml-r-8; --ml-r-full; --ml-dur-quick; --ml-dur-base; --ml-dur-slow; --ml-ease-smooth-out; --ml-ease-bounce;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "mode",
        label: "Card Mode",
        type: "select",
        value: "browse",
        options: [
          { value: "browse", label: "Browse Mode (Editorial Default)" },
          { value: "configurable", label: "Configurable Mode (Merchandising)" }
        ]
      },
      {
        key: "showSku",
        label: "SKU Readout",
        type: "select",
        value: "false",
        options: [
          { value: "false", label: "Hidden (Default)" },
          { value: "true", label: "Visible (Mono SKU)" }
        ]
      },
      {
        key: "demoState",
        label: "Preview State",
        type: "select",
        value: "default",
        options: [
          { value: "default", label: "Default Resting" },
          { value: "quick-buy-open", label: "Quick-Configure Expanded" },
          { value: "unavailable-variant", label: "Unavailable Variant & Recovery" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Borderless 4:5 studio media well with decode-gated crossfade and scoped hover zoom",
        "Inline CSS grid-row Quick-Configure disclosure separated by a single hairline divider",
        "Dual-tone diagonal slash swatches, animated strike-draw spec pills, and stock-aware quantity stepper"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-warning",
        "--ml-color-error",
        "--ml-color-error-soft",
        "--ml-color-focus",
        "--ml-color-disabled-bg",
        "--ml-color-disabled-text",
        "--ml-color-disabled-border",
        "--ml-r-4",
        "--ml-r-8",
        "--ml-r-full",
        "--ml-comp-btn-height-md",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-dur-base",
        "--ml-dur-slow",
        "--ml-ease-smooth-out",
        "--ml-ease-bounce",
        "--ml-scale-press",
        "--ml-elevation-md",
        "--ml-z-toast"
      ],
      localTokens: [
        "Decode-gated media swap transition (250ms smooth-out) and 360ms quadratic Bezier spatial handoff arc",
        "Restrained 750ms transient confirmation state (calm neutral surface + hairline border)"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + Promise-based async cart and stock hooks)"
      ]
    },
    designNotes: {
      problem:
        "Crowded commerce cards stack four heavy dark CTA blocks across a storefront grid, dim or wash out product photography when one SKU sells out, flash permanent neon-green buttons after add-to-bag, and corrupt state under rapid variant clicks or double-submissions.",
      states: [
        "Browse Mode Resting — Shows only crisp 4:5 photography, optional editorial tag, product title and type, price, colorway swatches, and one understated ghost Quick Buy pill.",
        "Quick-Configure Expanded — Smoothly discloses spec pills, live availability copy, quantity stepper, and a single focused Add-to-Bag CTA under a clean hairline divider with a 收起 toggle.",
        "Configurable Mode — High-density merchandising shelf that exposes specs, stock, stepper, optional mono SKU, and direct Add-to-Bag immediately.",
        "Unavailable Variant — Preserves 100% true-color studio photography while communicating unavailability via struck-out spec pills, dual-tone slashed swatches, press detent, calm warning text, disabled CTA, and one-click recovery.",
        "Async Pending & Restrained Confirmation — Guards duplicate requests with real in-flight pending state and per-attempt idempotency keys, confirms briefly for 750ms in calm ink before returning to idle, and rolls back cleanly with inline retry on network failure."
      ],
      motionPrinciple:
        "Combines asymmetric grid-row disclosure (250ms open / 150ms close), decode-gated image crossfade with scoped hover zoom, tactile non-shake press detent (scale 0.96) for unavailable specs, and GPU-composited micro-thumbnail arc handoff with full Reduced Motion fallbacks.",
      useWhen: [
        "Editorial storefronts, multi-colorway consumer hardware catalogs, and high-density procurement grids that need inline variant switching without forcing full-page navigation."
      ],
      avoidWhen: [
        "Deeply customizable B2B configurators with dozens of dependent dimensions better served by a dedicated product detail page."
      ],
      decisions: [
        "Defaulted to Browse Mode with an understated ghost Quick Buy trigger so resting grids stay breathable and never line up heavy solid CTA blocks side by side.",
        "Preserved full color and full opacity on product photos for sold-out variants so shoppers can still evaluate materials accurately while switching to an in-stock alternative.",
        "Replaced fixed cooldown lockouts with real in-flight pending state plus per-attempt idempotency keys so intentional multi-quantity buying works immediately after a request resolves.",
        "Guarded both image decoding and async stock checks behind a monotonic variantSeq token so rapid swatch switching never suffers out-of-order overwrites."
      ],
      accessibility: [
        "Uses semantic article containers, grouped aria-pressed swatches and spec pills, aria-expanded disclosure controls with inert collapse and Escape-to-close, aria-live stock and error alerts, 36px+ mobile touch targets, and strict Reduced Motion guards."
      ]
    },
    integrationGuide: {
      summary:
        "Mount a responsive storefront grid via window.MotionLabProductCard.create(mountEl, config). Switch modes live with setMode(), pass async onAddToCart(payload, meta) with idempotency keys, and optionally wire sync or async onCheckStock().",
      configSchema: [
        "mode ('browse' | 'configurable', default 'browse') — editorial resting mode vs immediate merchandising shelf",
        "showSku ('auto' | boolean, default 'auto') — hidden in browse mode and shown in configurable mode unless pinned",
        "products (Array) / assetBase (string) — product catalog and studio photography folder path",
        "cartAnchorSelector (string) / cartAnchorEl (HTMLElement) — target anchor for spatial thumbnail handoff",
        "simulatedLatencyMs (number, default 220) / confirmDurationMs (number, default 750)"
      ],
      events: [
        "onAddToCart(payload, meta) — async Promise receiving qty, sku, variant details, and per-attempt meta.idempotencyKey; rejecting rolls back cleanly and displays inline retry",
        "onCheckStock(query) — sync or async stock lookup automatically guarded against out-of-order variant switching",
        "onVariantChange(variantInfo) / onCartChange(cartSnapshot) / onQuickBuyToggle(ev) / onModeChange(mode)"
      ],
      lifecycle: [
        "Instance methods: setMode() / getMode() / setShowSku() / setCategory() / setQuickOpen() / selectVariant() / setQuantity() / simulateNextError() / updateCartQty() / removeFromCart() / clearCart() / getCart() / getState() / destroy()",
        "destroy() clears pending timers, removes in-flight flying thumbnails, and unmounts cleanly."
      ],
      hostSnippet:
        "const cfg = {};\ncfg.mode = 'browse';\ncfg.showSku = false;\ncfg.assetBase = './assets/media/phase06';\ncfg.cartAnchorSelector = '#bagTrigger';\ncfg.onAddToCart = async (payload, meta) => {\n  const headers = new Headers();\n  headers.set('Content-Type', 'application/json');\n  headers.set('Idempotency-Key', meta.idempotencyKey);\n  const req = {};\n  req.method = 'POST';\n  req.headers = headers;\n  req.body = JSON.stringify(payload);\n  const res = await fetch('/api/bag/items', req);\n  if (!res.ok) throw new Error('未能加入购物袋，请稍后重试');\n};\nconst shelf = window.MotionLabProductCard.create(document.getElementById('grid'), cfg);\nshelf.setMode('configurable');"
    },
    getExportCode(p) {
      const modeVal = p.mode === "configurable" ? "configurable" : "browse";
      const showSkuVal = p.showSku === "true" || p.showSku === true;
      const demoStateVal = String(p.demoState || "default");
      const openInit = modeVal === "configurable" || demoStateVal === "quick-buy-open" || demoStateVal === "unavailable-variant";
      const initColor = demoStateVal === "unavailable-variant" ? "obsidian" : "sage";
      const initSpec = demoStateVal === "unavailable-variant" ? "gift" : "std";

      const html = `<div class="pc-demo-shell">
  <div class="pc-demo-bar">
    <span>SORA OBJECTS · 素岚器物</span>
    <span id="pc-demo-bag" class="pc-demo-bag">购物袋 <strong id="pc-demo-count">0</strong></span>
  </div>
  <article class="pc-card ${modeVal === "configurable" ? "is-configurable" : "is-browse"} ${openInit ? "is-open" : ""}" id="pc-card">
    <div class="pc-media">
      <div class="pc-photo" id="pc-photo" aria-hidden="true"></div>
      <span class="pc-tag" id="pc-tag">新品</span>
    </div>
    <div class="pc-head">
      <div>
        <h3 class="pc-title">Arc 01 便携无线台灯</h3>
        <div class="pc-type">桌面照明</div>
      </div>
      <div class="pc-price" id="pc-price">¥1,280</div>
    </div>
    <div class="pc-swatch-bar">
      <div class="pc-swatches" role="group" aria-label="配色选择">
        <button type="button" class="pc-sw" data-c="chalk" title="暖瓷白" aria-label="暖瓷白"><span style="background:#eae5db"></span></button>
        <button type="button" class="pc-sw" data-c="sage" title="苔灰绿" aria-label="苔灰绿"><span style="background:#7c907b"></span></button>
        <button type="button" class="pc-sw" data-c="obsidian" title="哑光曜石" aria-label="哑光曜石"><span style="background:#2a2d32"></span></button>
      </div>
      <button type="button" class="pc-qbtn" id="pc-qbtn" aria-expanded="${openInit}">+ 快速选购</button>
    </div>
    <div class="pc-cfg-shell"><div class="pc-cfg-clip"><div class="pc-cfg-in">
      <div class="pc-meta"><span id="pc-vmeta"></span><code id="pc-sku" ${showSkuVal ? "" : "hidden"}></code></div>
      <div class="pc-specs" role="group" aria-label="规格选择">
        <button type="button" class="pc-sp" data-s="std">标准版</button>
        <button type="button" class="pc-sp" data-s="gift">礼盒装</button>
      </div>
      <div class="pc-hint" id="pc-hint" aria-live="polite"></div>
      <div class="pc-buy-row">
        <div class="pc-stepper">
          <button type="button" id="pc-dec" aria-label="减少数量">−</button>
          <span id="pc-qty">1</span>
          <button type="button" id="pc-inc" aria-label="增加数量">+</button>
        </div>
        <button type="button" class="pc-cta" id="pc-cta">加入购物袋</button>
      </div>
    </div></div></div>
  </article>
</div>`;

      const css = `.pc-demo-shell { width: min(320px, 100%); display: flex; flex-direction: column; gap: 14px; }
.pc-demo-bar { display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: #5f6572; padding-bottom: 10px; border-bottom: 1px solid rgba(20,22,26,.12); }
.pc-demo-bag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; border: 1px solid rgba(20,22,26,.14); background: #fff; color: #14161a; }
.pc-card { display: flex; flex-direction: column; gap: 8px; }
.pc-media { position: relative; aspect-ratio: 4/5; border-radius: 8px; overflow: hidden; background: #efeee8; margin-bottom: 4px; }
.pc-photo { width: 100%; height: 100%; transition: transform 420ms cubic-bezier(.22,1,.36,1); }
.pc-media:hover .pc-photo { transform: scale(1.022); }
.pc-tag { position: absolute; top: 12px; left: 12px; height: 22px; padding: 0 8px; border-radius: 4px; font-size: 11px; font-weight: 500; display: inline-flex; align-items: center; background: rgba(255,255,255,.88); color: #14161a; }
.pc-tag.is-soldout { background: rgba(20,22,26,.78); color: #fff; }
.pc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
.pc-title { margin: 0; font-size: 15px; font-weight: 600; }
.pc-type { font-size: 12px; color: #5f6572; margin-top: 2px; }
.pc-price { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
.pc-swatch-bar { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.pc-swatches { display: flex; gap: 6px; }
.pc-sw { width: 26px; height: 26px; padding: 0; border: 1.5px solid transparent; border-radius: 999px; background: transparent; display: grid; place-items: center; cursor: pointer; }
.pc-sw.is-active { border-color: #14161a; }
.pc-sw span { width: 16px; height: 16px; border-radius: 999px; box-shadow: inset 0 0 0 1px rgba(20,22,26,.16); }
.pc-qbtn { height: 30px; padding: 0 11px; border-radius: 999px; border: 1px solid rgba(20,22,26,.14); background: transparent; font-size: 12px; font-weight: 500; cursor: pointer; }
.pc-card.is-configurable .pc-qbtn { display: none; }
.pc-cfg-shell { display: grid; grid-template-rows: 0fr; opacity: 0; transition: grid-template-rows 250ms cubic-bezier(.22,1,.36,1), opacity 150ms ease; }
.pc-card.is-open .pc-cfg-shell, .pc-card.is-configurable .pc-cfg-shell { grid-template-rows: 1fr; opacity: 1; }
.pc-cfg-clip { overflow: hidden; min-height: 0; }
.pc-cfg-in { display: flex; flex-direction: column; gap: 10px; margin-top: 6px; padding-top: 12px; border-top: 1px solid rgba(20,22,26,.12); }
.pc-meta { display: flex; justify-content: space-between; font-size: 12px; color: #5f6572; }
.pc-specs { display: flex; gap: 6px; }
.pc-sp { position: relative; height: 30px; padding: 0 11px; border-radius: 4px; border: 1px solid rgba(20,22,26,.14); background: transparent; font-size: 12px; font-weight: 500; cursor: pointer; overflow: hidden; }
.pc-sp.is-active { background: #14161a; border-color: #14161a; color: #fff; }
.pc-sp::after { content: ""; position: absolute; left: 6px; right: 6px; top: 50%; height: 1.25px; background: currentColor; transform-origin: left center; transform: translateY(-50%) rotate(-12deg) scaleX(0); transition: transform 250ms cubic-bezier(.22,1,.36,1); }
.pc-sp.is-soldout { color: #7b818e; border-color: rgba(20,22,26,.08); }
.pc-sp.is-soldout::after { transform: translateY(-50%) rotate(-12deg) scaleX(1); }
.pc-sp.is-soldout.is-active { background: #efeee8; color: #4b505b; border-color: rgba(20,22,26,.22); }
.pc-hint { font-size: 12px; color: #5f6572; display: flex; justify-content: space-between; align-items: center; }
.pc-hint.is-warn { color: #a15307; }
.pc-hint button { border: 0; background: none; padding: 0; color: #14161a; text-decoration: underline; font-size: 12px; cursor: pointer; }
.pc-buy-row { display: flex; gap: 8px; }
.pc-stepper { display: inline-flex; align-items: center; height: 36px; border: 1px solid rgba(20,22,26,.14); border-radius: 8px; }
.pc-stepper button { width: 30px; height: 100%; border: 0; background: transparent; cursor: pointer; }
.pc-stepper span { min-width: 24px; text-align: center; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.pc-cta { flex: 1; height: 36px; border-radius: 8px; border: 1px solid #14161a; background: #14161a; color: #fff; font-size: 13px; font-weight: 500; cursor: pointer; transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease; }
.pc-cta.is-confirmed { background: #efeee8; border-color: rgba(20,22,26,.22); color: #14161a; }
.pc-cta:disabled { background: #efeee8; border-color: rgba(20,22,26,.08); color: #7b818e; cursor: not-allowed; }`;

      const js = `const colors = { chalk: { name: "暖瓷白", code: "CK", body: "#eae5db", shade: "#d8d1c4" }, sage: { name: "苔灰绿", code: "SG", body: "#7c907b", shade: "#657864" }, obsidian: { name: "哑光曜石", code: "OB", body: "#2a2d32", shade: "#1b1d21" } };
const specs = { std: { label: "标准版", code: "STD", price: 1280 }, gift: { label: "礼盒装", code: "GFT", price: 1460 } };
const stockMap = { "chalk::std": 12, "chalk::gift": 5, "sage::std": 9, "sage::gift": 3, "obsidian::std": 6, "obsidian::gift": 0 };
let c = "${initColor}", s = "${initSpec}", qty = 1, bag = 0, pending = false, confirmed = false, open = ${openInit};
const $ = (id) => document.getElementById(id);
function lampSvg(col) { return '<svg viewBox="0 0 320 400" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><rect width="320" height="400" fill="#efeee8"/><ellipse cx="160" cy="326" rx="74" ry="12" fill="rgba(20,22,26,.11)"/><path d="M98 156C98 122 126 98 160 98C194 98 222 122 222 156L230 198H90L98 156Z" fill="'+col.body+'"/><rect x="153" y="198" width="14" height="108" rx="7" fill="'+col.shade+'"/><ellipse cx="160" cy="308" rx="52" ry="13" fill="'+col.body+'"/></svg>'; }
function render() {
  const stock = stockMap[c+"::"+s], avail = stock > 0, sku = "SR-L01-"+colors[c].code+"-"+specs[s].code;
  $("pc-card").classList.toggle("is-open", open);
  $("pc-photo").innerHTML = lampSvg(colors[c]);
  $("pc-tag").textContent = avail ? "新品" : "暂时缺货";
  $("pc-tag").className = "pc-tag" + (avail ? "" : " is-soldout");
  $("pc-price").textContent = "¥" + specs[s].price.toLocaleString("zh-CN");
  $("pc-vmeta").textContent = colors[c].name + " · " + specs[s].label;
  $("pc-sku").textContent = sku;
  $("pc-qbtn").textContent = open ? "收起" : "+ 快速选购";
  $("pc-qbtn").setAttribute("aria-expanded", String(open));
  document.querySelectorAll(".pc-sw").forEach((b) => b.classList.toggle("is-active", b.dataset.c === c));
  document.querySelectorAll(".pc-sp").forEach((b) => { b.classList.toggle("is-active", b.dataset.s === s); b.classList.toggle("is-soldout", stockMap[c+"::"+b.dataset.s] <= 0); });
  $("pc-qty").textContent = String(avail ? qty : 0);
  $("pc-dec").disabled = !avail || pending || qty <= 1;
  $("pc-inc").disabled = !avail || pending || qty >= stock;
  const hint = $("pc-hint"); hint.className = "pc-hint" + (avail ? "" : " is-warn");
  hint.innerHTML = avail ? (stock <= 3 ? "仅余 " + stock + " 件" : "现货 · 48 小时发出") : (colors[c].name + " · " + specs[s].label + '暂时缺货 <button type="button" id="pc-rec">切换「标准版」</button>');
  const rec = $("pc-rec"); if (rec) rec.onclick = () => { s = "std"; qty = 1; render(); };
  const cta = $("pc-cta"); cta.classList.toggle("is-confirmed", confirmed);
  cta.disabled = !avail || pending;
  cta.textContent = !avail ? "暂时缺货" : pending ? "加入中…" : confirmed ? "✓ 已加入" : (qty > 1 ? "加入购物袋 ("+qty+")" : "加入购物袋");
  $("pc-demo-count").textContent = String(bag);
}
document.querySelectorAll(".pc-sw").forEach((b) => b.onclick = () => { c = b.dataset.c; qty = 1; confirmed = false; render(); });
document.querySelectorAll(".pc-sp").forEach((b) => b.onclick = () => { s = b.dataset.s; qty = 1; confirmed = false; render(); });
$("pc-qbtn").onclick = () => { open = !open; render(); };
$("pc-dec").onclick = () => { if (qty > 1) { qty -= 1; render(); } };
$("pc-inc").onclick = () => { if (qty < stockMap[c+"::"+s]) { qty += 1; render(); } };
$("pc-cta").onclick = () => {
  if (pending || stockMap[c+"::"+s] <= 0) return;
  pending = true; render();
  setTimeout(() => { pending = false; bag += qty; qty = 1; confirmed = true; render(); setTimeout(() => { confirmed = false; render(); }, 750); }, 220);
};
render();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const p = ctx.params || {};
      const isGallery = Boolean(container.closest(".ml-comp-stage"));
      const allProducts = createDefaultProducts(DEFAULT_ASSET_BASE);

      // Gallery: single crisp flagship card inside .ml-comp-stage
      if (isGallery) {
        const wrap = document.createElement("div");
        wrap.className = "ml-pc-gallery-wrap";
        container.appendChild(wrap);
        const inst = create(wrap, {
          products: [allProducts[0]],
          columns: 1,
          mode: "browse",
          showSku: false,
          isReducedMotion: () => Boolean(ctx.isReducedMotion && ctx.isReducedMotion())
        });
        return {
          setParam() {},
          reset() {
            inst.setMode("browse");
            inst.setQuickOpen("arc-01-lamp", false);
            inst.selectVariant("arc-01-lamp", "sage", "std");
            inst.clearCart();
          },
          getStateSummary: () => "Browse Mode · Arc 01",
          destroy: () => inst.destroy()
        };
      }

      // Component Detail Preview: interactive 2-card editorial showcase with live bag pill anchor
      const stage = document.createElement("div");
      stage.className = "ml-pc-preview-stage";
      stage.innerHTML = `
        <div class="ml-pc-stage-bar">
          <div class="ml-pc-stage-brand">
            <strong>SORA OBJECTS</strong>
            <span>素岚器物 · 精选 2 款</span>
          </div>
          <div class="ml-pc-stage-tools">
            <button type="button" class="ml-pc-bag-pill" data-pc-bag-anchor aria-label="查看当前购物袋数量">
              ${SVG_BAG}
              <span>购物袋</span>
              <span class="ml-pc-bag-pill-count is-empty" data-pc-bag-count>0</span>
            </button>
          </div>
        </div>
        <div data-pc-preview-mount></div>
      `;
      container.appendChild(stage);

      const bagAnchor = stage.querySelector("[data-pc-bag-anchor]");
      const bagCountEl = stage.querySelector("[data-pc-bag-count]");
      const gridSlot = stage.querySelector("[data-pc-preview-mount]");

      let currentMode = p.mode === "configurable" ? "configurable" : "browse";
      let currentShowSku = p.showSku === "true" || p.showSku === true;
      let currentDemoState = String(p.demoState || "default");

      const emitSummary = () => {
        if (!ctx.emitState) return;
        const cartSnap = inst.getCart();
        const modeText = currentMode === "configurable" ? "Configurable" : "Browse";
        ctx.emitState(`${modeText} · Bag ${cartSnap.totalQty} (${formatPrice(cartSnap.subtotal, DEFAULT_CURRENCY)})`);
      };

      const inst = create(gridSlot, {
        products: allProducts.slice(0, 2),
        columns: 2,
        mode: currentMode,
        showSku: currentShowSku,
        cartAnchorEl: bagAnchor,
        isReducedMotion: () => Boolean(ctx.isReducedMotion && ctx.isReducedMotion()),
        onVariantChange: emitSummary,
        onQuickBuyToggle: emitSummary,
        onCartChange(cartData) {
          bagCountEl.textContent = String(cartData.totalQty);
          bagCountEl.classList.toggle("is-empty", cartData.totalQty === 0);
          emitSummary();
        }
      });

      function applyDemoState(st) {
        currentDemoState = st;
        if (st === "default") {
          inst.selectVariant("arc-01-lamp", "sage", "std");
          inst.selectVariant("kama-02-carafe", "clay", "400ml");
          inst.setQuickOpen("arc-01-lamp", false);
          inst.setQuickOpen("kama-02-carafe", false);
        } else if (st === "quick-buy-open") {
          inst.selectVariant("arc-01-lamp", "sage", "std");
          inst.setQuickOpen("arc-01-lamp", true);
          inst.setQuickOpen("kama-02-carafe", false);
        } else if (st === "unavailable-variant") {
          inst.selectVariant("arc-01-lamp", "obsidian", "gift");
          inst.setQuickOpen("arc-01-lamp", true);
        }
        emitSummary();
      }

      if (currentDemoState !== "default") applyDemoState(currentDemoState);
      emitSummary();

      return {
        setParam(key, val) {
          if (key === "mode") {
            currentMode = val === "configurable" ? "configurable" : "browse";
            inst.setMode(currentMode);
            const autoSku = currentMode === "configurable";
            currentShowSku = autoSku;
            inst.setShowSku(autoSku);
            if (ctx.syncParam) ctx.syncParam("showSku", String(autoSku));
            emitSummary();
          } else if (key === "showSku") {
            currentShowSku = val === "true" || val === true;
            inst.setShowSku(currentShowSku);
            emitSummary();
          } else if (key === "demoState") {
            applyDemoState(String(val));
          }
        },
        reset() {
          currentMode = "browse";
          currentShowSku = false;
          inst.setMode("browse");
          inst.setShowSku(false);
          inst.clearCart();
          applyDemoState("default");
        },
        getStateSummary() {
          const cartSnap = inst.getCart();
          return `${currentMode === "configurable" ? "Configurable" : "Browse"} · Bag ${cartSnap.totalQty}`;
        },
        destroy: () => inst.destroy()
      };
    },
    mountContext(container, ctx) {
      const p = ctx.params || {};
      const allProducts = createDefaultProducts(DEFAULT_ASSET_BASE);

      const stage = document.createElement("div");
      stage.className = "ml-pc-ctx-stage";
      stage.innerHTML = `
        <div class="ml-pc-stage-bar">
          <div class="ml-pc-stage-brand">
            <strong>SORA OBJECTS</strong>
            <span>素岚器物 · 4 款在售</span>
          </div>
          <div class="ml-pc-ctx-cats" role="group" aria-label="商品分类">
            <button type="button" class="ml-pc-ctx-cat is-active" data-cat="all">全部作品</button>
            <button type="button" class="ml-pc-ctx-cat" data-cat="lighting">桌面照明</button>
            <button type="button" class="ml-pc-ctx-cat" data-cat="objects">器物与收纳</button>
            <button type="button" class="ml-pc-ctx-cat" data-cat="audio">声学设备</button>
          </div>
          <div class="ml-pc-stage-tools">
            <button type="button" class="ml-pc-bag-pill" data-ctx-bag-toggle aria-expanded="false">
              ${SVG_BAG}
              <span>购物袋</span>
              <span class="ml-pc-bag-pill-count is-empty" data-ctx-bag-count>0</span>
            </button>
          </div>
        </div>
        <div data-ctx-grid></div>
        <div class="ml-pc-ctx-bag-tray" data-ctx-bag-tray hidden></div>
      `;
      container.appendChild(stage);

      const bagToggle = stage.querySelector("[data-ctx-bag-toggle]");
      const bagCountEl = stage.querySelector("[data-ctx-bag-count]");
      const bagTray = stage.querySelector("[data-ctx-bag-tray]");
      const gridMount = stage.querySelector("[data-ctx-grid]");
      const catBtns = Array.from(stage.querySelectorAll(".ml-pc-ctx-cat"));

      let currentMode = p.mode === "configurable" ? "configurable" : "browse";
      let currentShowSku = p.showSku === "true" || p.showSku === true;

      function renderBagTray(cartData) {
        bagCountEl.textContent = String(cartData.totalQty);
        bagCountEl.classList.toggle("is-empty", cartData.totalQty === 0);
        if (!cartData.items.length) {
          bagTray.innerHTML =
            '<div class="ml-pc-ctx-bag-foot"><span>购物袋为空 · 模拟商品数据与本地购物袋</span><strong>¥0</strong></div>';
          return;
        }
        bagTray.textContent = "";
        cartData.items.forEach((it) => {
          const row = document.createElement("div");
          row.className = "ml-pc-ctx-bag-row";

          const meta = document.createElement("div");
          meta.className = "ml-pc-ctx-bag-meta";

          const thumb = document.createElement("img");
          thumb.className = "ml-pc-ctx-bag-thumb";
          thumb.src = sanitizeImageUrl(it.image);
          thumb.alt = String(it.title == null ? "" : it.title);

          const desc = document.createElement("span");
          const titleStrong = document.createElement("strong");
          titleStrong.textContent = String(it.title == null ? "" : it.title);
          const colorText = String(it.colorName == null ? "" : it.colorName);
          const specText = String(it.specLabel == null ? "" : it.specLabel);
          const qtyNum = Number.isFinite(Number(it.qty)) ? Number(it.qty) : 0;
          desc.appendChild(titleStrong);
          desc.appendChild(document.createTextNode(` · ${colorText} / ${specText} × ${qtyNum}`));

          meta.append(thumb, desc);

          const priceSpan = document.createElement("span");
          priceSpan.textContent = formatPrice(it.price * it.qty, DEFAULT_CURRENCY);

          row.append(meta, priceSpan);
          bagTray.appendChild(row);
        });
        const foot = document.createElement("div");
        foot.className = "ml-pc-ctx-bag-foot";
        const footHint = document.createElement("span");
        footHint.textContent = "模拟商品数据与本地购物袋 · 不连接真实支付";
        const footTotal = document.createElement("strong");
        footTotal.textContent = `小计 ${formatPrice(cartData.subtotal, DEFAULT_CURRENCY)}`;
        foot.append(footHint, footTotal);
        bagTray.appendChild(foot);
      }

      const emitSummary = () => {
        if (!ctx.emitState) return;
        const c = inst.getCart();
        ctx.emitState(`In Context · ${currentMode === "configurable" ? "Configurable" : "Browse"} · Bag ${c.totalQty}`);
      };

      const inst = create(gridMount, {
        products: allProducts,
        mode: currentMode,
        showSku: currentShowSku,
        cartAnchorEl: bagToggle,
        isReducedMotion: () => Boolean(ctx.isReducedMotion && ctx.isReducedMotion()),
        onVariantChange: emitSummary,
        onCartChange(cartData) {
          renderBagTray(cartData);
          emitSummary();
        }
      });

      renderBagTray(inst.getCart());

      catBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
          catBtns.forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          inst.setCategory(btn.dataset.cat);
        });
      });

      bagToggle.addEventListener("click", () => {
        const nextOpen = bagTray.hidden;
        bagTray.hidden = !nextOpen;
        bagToggle.setAttribute("aria-expanded", String(nextOpen));
      });

      function applyDemoState(st) {
        if (st === "quick-buy-open") {
          inst.setQuickOpen("arc-01-lamp", true);
        } else if (st === "unavailable-variant") {
          inst.selectVariant("arc-01-lamp", "obsidian", "gift");
          inst.setQuickOpen("arc-01-lamp", true);
        } else {
          inst.selectVariant("arc-01-lamp", "sage", "std");
          inst.setQuickOpen("arc-01-lamp", false);
        }
      }

      if (p.demoState && p.demoState !== "default") applyDemoState(String(p.demoState));
      emitSummary();

      return {
        setParam(key, val) {
          if (key === "mode") {
            currentMode = val === "configurable" ? "configurable" : "browse";
            inst.setMode(currentMode);
            const autoSku = currentMode === "configurable";
            currentShowSku = autoSku;
            inst.setShowSku(autoSku);
            if (ctx.syncParam) ctx.syncParam("showSku", String(autoSku));
            emitSummary();
          } else if (key === "showSku") {
            currentShowSku = val === "true" || val === true;
            inst.setShowSku(currentShowSku);
            emitSummary();
          } else if (key === "demoState") {
            applyDemoState(String(val));
          }
        },
        reset() {
          currentMode = "browse";
          currentShowSku = false;
          inst.setMode("browse");
          inst.setShowSku(false);
          inst.setCategory("all");
          catBtns.forEach((b) => b.classList.toggle("is-active", b.dataset.cat === "all"));
          inst.clearCart();
          applyDemoState("default");
          emitSummary();
        },
        getStateSummary() {
          const c = inst.getCart();
          return `In Context · ${currentMode === "configurable" ? "Configurable" : "Browse"} · Bag ${c.totalQty}`;
        },
        destroy: () => inst.destroy()
      };
    }
  });
})(window);
