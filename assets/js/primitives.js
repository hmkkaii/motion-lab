/* Motion Lab Design System V1 — Zero-Dependency Primitive Factories (Vanilla JS)
 * Every interactive primitive supports keyboard, touch, ARIA semantics, and clean destroy().
 */
(function (global) {
  "use strict";

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="M5 12.5 9.5 17 19 7.5"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    copy: '<rect x="9" y="9" width="10" height="10" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
    sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
    arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 18 9 5 9-5"/>'
  };

  function escapeHtml(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeClassToken(val, fallback) {
    const cleaned = String(val == null ? "" : val).replace(/[^a-zA-Z0-9_-]/g, "");
    return cleaned || fallback;
  }

  function iconSvg(name, sizeClass, strokeWidth) {
    const body = ICONS[name] || ICONS.info;
    const safeSize = sizeClass ? safeClassToken(sizeClass, "") : "";
    const cls = safeSize ? `ml-p-icon ml-p-icon--${safeSize}` : "ml-p-icon";
    const swStr = String(strokeWidth == null ? "1.75" : strokeWidth).trim();
    const sw = /^[0-9]+(?:\.[0-9]+)?$/.test(swStr) ? swStr : "1.75";
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  /**
   * Trust-boundary content renderer for Popover / Dialog / CardSurface:
   * - Plain text props (`body`, `content`, `text`, `message`) and legacy `bodyHtml` / `contentHtml`
   *   are rendered strictly as escaped plain text via `textContent` to prevent DOM XSS.
   * - Rich content is ONLY rendered when the caller explicitly passes:
   *   1) A DOM Node (`bodyNode` / `contentNode`), OR
   *   2) An explicit `trustedHtml` string (must be static or host-sanitized markup; never untrusted input), OR
   *   3) `trustedHtml: true` explicitly opting a legacy `bodyHtml` / `contentHtml` string into trusted HTML rendering.
   */
  function applySafeContent(targetEl, opts, cfg) {
    targetEl.textContent = "";
    const nodeVal = opts[cfg.nodeKey];
    if (typeof Node !== "undefined" && nodeVal instanceof Node) {
      targetEl.appendChild(nodeVal);
      return;
    }
    if (typeof opts.trustedHtml === "string") {
      // Explicit caller-trusted rich HTML boundary (never pass untrusted user input).
      targetEl.innerHTML = opts.trustedHtml;
      return;
    }
    if (opts.trustedHtml === true && typeof opts[cfg.legacyHtmlKey] === "string") {
      // Explicit opt-in trust flag for legacy HTML option.
      targetEl.innerHTML = opts[cfg.legacyHtmlKey];
      return;
    }
    for (let i = 0; i < cfg.textKeys.length; i += 1) {
      const k = cfg.textKeys[i];
      if (opts[k] != null && opts[k] !== "") {
        targetEl.textContent = String(opts[k]);
        return;
      }
    }
    if (opts[cfg.legacyHtmlKey] != null && opts[cfg.legacyHtmlKey] !== "") {
      targetEl.textContent = String(opts[cfg.legacyHtmlKey]);
    }
  }

  let uid = 0;
  const nextId = (prefix) => `ml-p-${prefix}-${++uid}`;

  function createButton(opts) {
    const o = Object.assign({ label: "Action", variant: "secondary", size: "md", disabled: false, onClick: null }, opts);
    const variant = safeClassToken(o.variant, "secondary");
    const size = safeClassToken(o.size, "md");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ml-p-btn${variant !== "secondary" ? " ml-p-btn--" + variant : ""}${size !== "md" ? " ml-p-btn--" + size : ""}`;
    btn.disabled = Boolean(o.disabled);
    if (o.icon) {
      btn.insertAdjacentHTML("afterbegin", iconSvg(o.icon, size === "sm" ? "xs" : "sm"));
    }
    const labelSpan = document.createElement("span");
    labelSpan.textContent = String(o.label == null ? "" : o.label);
    btn.appendChild(labelSpan);
    const onClick = (e) => { if (typeof o.onClick === "function") o.onClick(e); };
    btn.addEventListener("click", onClick);
    return { el: btn, destroy() { btn.removeEventListener("click", onClick); } };
  }

  function createIconButton(opts) {
    const o = Object.assign({ icon: "sliders", ariaLabel: "Action", variant: "default", size: "md", disabled: false, onClick: null }, opts);
    const variant = safeClassToken(o.variant, "default");
    const size = safeClassToken(o.size, "md");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `ml-p-icon-btn${variant !== "default" ? " ml-p-icon-btn--" + variant : ""}${size !== "md" ? " ml-p-icon-btn--" + size : ""}`;
    btn.setAttribute("aria-label", String(o.ariaLabel == null ? "" : o.ariaLabel));
    btn.disabled = Boolean(o.disabled);
    btn.innerHTML = iconSvg(o.icon, size === "sm" ? "xs" : "sm");
    const onClick = (e) => { if (typeof o.onClick === "function") o.onClick(e); };
    btn.addEventListener("click", onClick);
    return { el: btn, destroy() { btn.removeEventListener("click", onClick); } };
  }

  function createInput(opts) {
    const o = Object.assign({ placeholder: "", value: "", size: "md", error: false, disabled: false, onInput: null }, opts);
    const size = safeClassToken(o.size, "md");
    const input = document.createElement("input");
    input.type = o.type || "text";
    input.className = `ml-p-input${size !== "md" ? " ml-p-input--" + size : ""}${o.error ? " is-error" : ""}`;
    input.placeholder = String(o.placeholder == null ? "" : o.placeholder);
    input.value = String(o.value == null ? "" : o.value);
    input.disabled = Boolean(o.disabled);
    const handler = (e) => { if (typeof o.onInput === "function") o.onInput(e.target.value, e); };
    input.addEventListener("input", handler);
    return { el: input, destroy() { input.removeEventListener("input", handler); } };
  }

  function createSearchInput(opts) {
    const o = Object.assign({ placeholder: "Search tokens or primitives…", value: "", onInput: null }, opts);
    const placeholderText = String(o.placeholder == null ? "" : o.placeholder);
    const initialValue = String(o.value == null ? "" : o.value);
    const wrap = document.createElement("div");
    wrap.className = "ml-p-search" + (initialValue ? " has-value" : "");

    const iconWrap = document.createElement("span");
    iconWrap.className = "ml-p-search-icon";
    iconWrap.innerHTML = iconSvg("search", "sm");

    const input = document.createElement("input");
    input.type = "search";
    input.className = "ml-p-input";
    input.placeholder = placeholderText;
    input.value = initialValue;
    input.setAttribute("aria-label", placeholderText);

    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "ml-p-search-clear";
    clear.setAttribute("aria-label", "Clear search");
    clear.innerHTML = iconSvg("close", "xs");

    wrap.append(iconWrap, input, clear);
    const sync = () => {
      wrap.classList.toggle("has-value", input.value.length > 0);
      if (typeof o.onInput === "function") o.onInput(input.value);
    };
    const onClear = () => { input.value = ""; sync(); input.focus(); };
    const onKey = (e) => { if (e.key === "Escape" && input.value) { e.preventDefault(); onClear(); } };
    input.addEventListener("input", sync);
    input.addEventListener("keydown", onKey);
    clear.addEventListener("click", onClear);
    return {
      el: wrap,
      destroy() {
        input.removeEventListener("input", sync);
        input.removeEventListener("keydown", onKey);
        clear.removeEventListener("click", onClear);
      }
    };
  }

  function createSlider(opts) {
    const o = Object.assign({ label: "Duration", min: 80, max: 550, step: 10, value: 250, unit: "ms", onChange: null }, opts);
    const id = nextId("slider");
    const unitText = String(o.unit == null ? "" : o.unit);
    const wrap = document.createElement("div");
    wrap.className = "ml-p-slider";

    const head = document.createElement("div");
    head.className = "ml-p-slider-head";

    const labelEl = document.createElement("label");
    labelEl.htmlFor = id;
    labelEl.textContent = String(o.label == null ? "" : o.label);

    const valEl = document.createElement("span");
    valEl.className = "ml-p-slider-val";
    valEl.setAttribute("data-val", "");
    valEl.textContent = `${o.value}${unitText}`;

    head.append(labelEl, valEl);

    const input = document.createElement("input");
    input.id = id;
    input.type = "range";
    input.className = "ml-p-slider-input";
    input.min = String(o.min);
    input.max = String(o.max);
    input.step = String(o.step);
    input.value = String(o.value);

    wrap.append(head, input);

    const onInput = () => {
      const v = Number(input.value);
      valEl.textContent = `${v}${unitText}`;
      if (typeof o.onChange === "function") o.onChange(v);
    };
    input.addEventListener("input", onInput);
    return {
      el: wrap,
      setValue(v) { input.value = String(v); valEl.textContent = `${v}${unitText}`; },
      destroy() { input.removeEventListener("input", onInput); }
    };
  }

  /* Shared accessible range-slider pointer + keyboard behavior reused by custom visual sliders */
  function attachRangeBehavior(inputEl, trackEl, opts) {
    const o = Object.assign({
      min: 0,
      max: 100,
      step: 1,
      largeStep: 10,
      dragThresholdPx: 3,
      measureEl: null,
      onDragStart: null,
      onInput: null,
      onCommit: null,
      onCancel: null,
      onFocusVisibleChange: null
    }, opts);

    const clamp = (val) => {
      const snapped = Math.round((val - o.min) / o.step) * o.step + o.min;
      return Math.max(o.min, Math.min(o.max, snapped));
    };

    const valueFromX = (clientX) => {
      const rect = (o.measureEl || trackEl).getBoundingClientRect();
      const ratio = rect.width > 0 ? Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) : 0;
      return clamp(o.min + ratio * (o.max - o.min));
    };

    let activePointerId = null;
    let downX = 0;
    let dragging = false;

    const onPointerDown = (e) => {
      if (inputEl.disabled || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      activePointerId = e.pointerId;
      downX = e.clientX;
      dragging = false;
      try { trackEl.setPointerCapture(e.pointerId); } catch (_) {}
      try { inputEl.focus({ preventScroll: true }); } catch (_) {}
      if (typeof o.onFocusVisibleChange === "function") o.onFocusVisibleChange(false);
      const targetVal = valueFromX(e.clientX);
      if (typeof o.onDragStart === "function") o.onDragStart(targetVal);
      if (e.pointerType === "touch") {
        dragging = true;
        inputEl.value = String(targetVal);
        if (typeof o.onInput === "function") o.onInput(targetVal, { mode: "drag" });
      }
    };

    const onPointerMove = (e) => {
      if (activePointerId !== e.pointerId || inputEl.disabled) return;
      if (!dragging && Math.abs(e.clientX - downX) >= o.dragThresholdPx) {
        dragging = true;
      }
      if (!dragging) return;
      const nextVal = valueFromX(e.clientX);
      inputEl.value = String(nextVal);
      if (typeof o.onInput === "function") o.onInput(nextVal, { mode: "drag" });
    };

    const endPointer = (e, cancelled) => {
      if (activePointerId !== e.pointerId) return;
      const wasDragging = dragging;
      activePointerId = null;
      dragging = false;
      try {
        if (trackEl.hasPointerCapture && trackEl.hasPointerCapture(e.pointerId)) {
          trackEl.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}
      if (cancelled || inputEl.disabled) {
        if (typeof o.onCancel === "function") o.onCancel({ cancelled, disabled: Boolean(inputEl.disabled) });
        return;
      }
      const finalVal = valueFromX(e.clientX);
      inputEl.value = String(finalVal);
      if (!wasDragging) {
        if (typeof o.onInput === "function") o.onInput(finalVal, { mode: "click" });
        if (typeof o.onCommit === "function") o.onCommit(finalVal, { mode: "click" });
      } else if (typeof o.onCommit === "function") {
        o.onCommit(finalVal, { mode: "drag-end" });
      }
    };

    const onPointerUp = (e) => endPointer(e, false);
    const onPointerCancel = (e) => endPointer(e, true);

    const onKeyDown = (e) => {
      if (inputEl.disabled) return;
      const cur = clamp(Number(inputEl.value));
      let next = null;
      const delta = e.shiftKey ? o.largeStep : o.step;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") next = clamp(cur + delta);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = clamp(cur - delta);
      else if (e.key === "PageUp") next = clamp(cur + o.largeStep);
      else if (e.key === "PageDown") next = clamp(cur - o.largeStep);
      else if (e.key === "Home") next = o.min;
      else if (e.key === "End") next = o.max;
      if (next === null) return;
      e.preventDefault();
      if (typeof o.onFocusVisibleChange === "function") o.onFocusVisibleChange(true);
      inputEl.value = String(next);
      if (typeof o.onInput === "function") o.onInput(next, { mode: "keyboard" });
      if (typeof o.onCommit === "function") o.onCommit(next, { mode: "keyboard" });
    };

    const onNativeInput = () => {
      if (inputEl.disabled) return;
      const next = clamp(Number(inputEl.value));
      if (typeof o.onInput === "function") o.onInput(next, { mode: "keyboard" });
      if (typeof o.onCommit === "function") o.onCommit(next, { mode: "keyboard" });
    };

    const onFocus = () => {
      const vis = Boolean(inputEl.matches && inputEl.matches(":focus-visible"));
      if (typeof o.onFocusVisibleChange === "function") o.onFocusVisibleChange(vis);
    };
    const onBlur = () => {
      if (typeof o.onFocusVisibleChange === "function") o.onFocusVisibleChange(false);
    };

    trackEl.addEventListener("pointerdown", onPointerDown);
    trackEl.addEventListener("pointermove", onPointerMove);
    trackEl.addEventListener("pointerup", onPointerUp);
    trackEl.addEventListener("pointercancel", onPointerCancel);
    inputEl.addEventListener("keydown", onKeyDown);
    inputEl.addEventListener("input", onNativeInput);
    inputEl.addEventListener("focus", onFocus);
    inputEl.addEventListener("blur", onBlur);

    return {
      destroy() {
        trackEl.removeEventListener("pointerdown", onPointerDown);
        trackEl.removeEventListener("pointermove", onPointerMove);
        trackEl.removeEventListener("pointerup", onPointerUp);
        trackEl.removeEventListener("pointercancel", onPointerCancel);
        inputEl.removeEventListener("keydown", onKeyDown);
        inputEl.removeEventListener("input", onNativeInput);
        inputEl.removeEventListener("focus", onFocus);
        inputEl.removeEventListener("blur", onBlur);
      }
    };
  }

  function createToggle(opts) {
    const o = Object.assign({ label: "Reduced Motion", checked: false, disabled: false, onChange: null }, opts);
    const wrap = document.createElement("label");
    wrap.className = "ml-p-toggle-wrap";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ml-p-toggle";
    btn.setAttribute("role", "switch");
    btn.setAttribute("aria-checked", String(Boolean(o.checked)));
    btn.disabled = Boolean(o.disabled);
    btn.innerHTML = '<span class="ml-p-toggle-thumb"></span>';
    const text = document.createElement("span");
    text.textContent = o.label;
    wrap.append(btn, text);
    let checked = Boolean(o.checked);
    const onClick = () => {
      if (btn.disabled) return;
      checked = !checked;
      btn.setAttribute("aria-checked", String(checked));
      if (typeof o.onChange === "function") o.onChange(checked);
    };
    btn.addEventListener("click", onClick);
    return {
      el: wrap,
      setChecked(v) { checked = Boolean(v); btn.setAttribute("aria-checked", String(checked)); },
      destroy() { btn.removeEventListener("click", onClick); }
    };
  }

  function createCheckbox(opts) {
    const o = Object.assign({ label: "Option", checked: false, disabled: false, onChange: null }, opts);
    const label = document.createElement("label");
    label.className = "ml-p-check-label";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.className = "ml-p-checkbox";
    input.checked = Boolean(o.checked);
    input.disabled = Boolean(o.disabled);
    const span = document.createElement("span");
    span.textContent = o.label;
    label.append(input, span);
    const onChange = () => { if (typeof o.onChange === "function") o.onChange(input.checked); };
    input.addEventListener("change", onChange);
    return { el: label, destroy() { input.removeEventListener("change", onChange); } };
  }

  function createRadioGroup(opts) {
    const o = Object.assign({ name: nextId("radio"), options: [], value: "", onChange: null }, opts);
    const group = document.createElement("div");
    group.className = "ml-p-radio-group";
    group.setAttribute("role", "radiogroup");
    const listeners = [];
    o.options.forEach((opt) => {
      const label = document.createElement("label");
      label.className = "ml-p-radio-label";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = o.name;
      input.value = opt.value;
      input.className = "ml-p-radio";
      input.checked = opt.value === o.value;
      input.disabled = Boolean(opt.disabled);
      const span = document.createElement("span");
      span.textContent = opt.label;
      label.append(input, span);
      const handler = () => { if (input.checked && typeof o.onChange === "function") o.onChange(opt.value); };
      input.addEventListener("change", handler);
      listeners.push([input, handler]);
      group.appendChild(label);
    });
    return {
      el: group,
      destroy() { listeners.forEach(([el, fn]) => el.removeEventListener("change", fn)); }
    };
  }

  function createSegmentedControl(opts) {
    const o = Object.assign({ options: [], value: "", ariaLabel: "Mode", onChange: null }, opts);
    const el = document.createElement("div");
    el.className = "ml-p-segmented";
    el.setAttribute("role", "tablist");
    el.setAttribute("aria-label", o.ariaLabel);
    let current = o.value || (o.options[0] && o.options[0].value) || "";
    const btns = o.options.map((opt) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ml-p-seg-item";
      b.setAttribute("role", "tab");
      b.dataset.value = opt.value;
      b.textContent = opt.label;
      const active = opt.value === current;
      b.setAttribute("aria-selected", String(active));
      b.tabIndex = active ? 0 : -1;
      el.appendChild(b);
      return b;
    });

    function select(val, focusBtn) {
      current = val;
      btns.forEach((b) => {
        const on = b.dataset.value === val;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && focusBtn) b.focus();
      });
      if (typeof o.onChange === "function") o.onChange(val);
    }

    const onClick = (e) => {
      const b = e.target.closest(".ml-p-seg-item");
      if (b) select(b.dataset.value, false);
    };
    const onKey = (e) => {
      const idx = btns.findIndex((b) => b.dataset.value === current);
      if (idx < 0) return;
      if (e.key === "ArrowRight") { e.preventDefault(); select(btns[(idx + 1) % btns.length].dataset.value, true); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); select(btns[(idx - 1 + btns.length) % btns.length].dataset.value, true); }
      else if (e.key === "Home") { e.preventDefault(); select(btns[0].dataset.value, true); }
      else if (e.key === "End") { e.preventDefault(); select(btns[btns.length - 1].dataset.value, true); }
    };
    el.addEventListener("click", onClick);
    el.addEventListener("keydown", onKey);
    return {
      el,
      setValue(v) { select(v, false); },
      destroy() {
        el.removeEventListener("click", onClick);
        el.removeEventListener("keydown", onKey);
      }
    };
  }

  function createSelect(opts) {
    const o = Object.assign({ options: [], value: "", ariaLabel: "Select option", onChange: null }, opts);
    const wrap = document.createElement("div");
    wrap.className = "ml-p-select-wrap";
    const select = document.createElement("select");
    select.className = "ml-p-select";
    select.setAttribute("aria-label", o.ariaLabel);
    o.options.forEach((opt) => {
      const option = document.createElement("option");
      option.value = opt.value;
      option.textContent = opt.label;
      if (opt.value === o.value) option.selected = true;
      select.appendChild(option);
    });
    const chev = document.createElement("span");
    chev.className = "ml-p-select-chevron";
    chev.innerHTML = iconSvg("chevronDown", "xs");
    wrap.append(select, chev);
    const handler = () => { if (typeof o.onChange === "function") o.onChange(select.value); };
    select.addEventListener("change", handler);
    return { el: wrap, destroy() { select.removeEventListener("change", handler); } };
  }

  function createBadge(opts) {
    const o = Object.assign({ label: "Status", variant: "neutral", dot: false }, opts);
    const variant = safeClassToken(o.variant, "neutral");
    const el = document.createElement("span");
    el.className = `ml-p-badge${variant !== "neutral" ? " ml-p-badge--" + variant : ""}`;
    if (o.dot) {
      const dot = document.createElement("span");
      dot.className = "ml-p-badge-dot";
      dot.setAttribute("aria-hidden", "true");
      el.appendChild(dot);
    }
    const labelSpan = document.createElement("span");
    labelSpan.textContent = String(o.label == null ? "" : o.label);
    el.appendChild(labelSpan);
    return { el, destroy() {} };
  }

  function attachTooltip(targetEl, text) {
    const anchor = document.createElement("span");
    anchor.className = "ml-p-tooltip-anchor";
    const tip = document.createElement("span");
    const id = nextId("tip");
    tip.id = id;
    tip.className = "ml-p-tooltip";
    tip.setAttribute("role", "tooltip");
    tip.textContent = String(text == null ? "" : text);
    targetEl.setAttribute("aria-describedby", id);
    anchor.append(targetEl, tip);
    const show = () => tip.classList.add("is-open");
    const hide = () => tip.classList.remove("is-open");
    const onKey = (e) => { if (e.key === "Escape") hide(); };
    targetEl.addEventListener("mouseenter", show);
    targetEl.addEventListener("mouseleave", hide);
    targetEl.addEventListener("focus", show);
    targetEl.addEventListener("blur", hide);
    targetEl.addEventListener("keydown", onKey);
    return {
      el: anchor,
      destroy() {
        targetEl.removeEventListener("mouseenter", show);
        targetEl.removeEventListener("mouseleave", hide);
        targetEl.removeEventListener("focus", show);
        targetEl.removeEventListener("blur", hide);
        targetEl.removeEventListener("keydown", onKey);
      }
    };
  }

  function createPopover(opts) {
    const o = Object.assign(
      { triggerLabel: "Inspect", content: "", text: "", message: "", contentNode: null, trustedHtml: null, contentHtml: "", translucent: false },
      opts
    );
    const wrap = document.createElement("div");
    wrap.className = "ml-p-popover-wrap";
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ml-p-btn";
    trigger.setAttribute("aria-expanded", "false");
    trigger.textContent = String(o.triggerLabel == null ? "" : o.triggerLabel);
    const pop = document.createElement("div");
    pop.className = "ml-p-popover" + (o.translucent ? " ml-p-popover--translucent" : "");
    applySafeContent(pop, o, {
      nodeKey: "contentNode",
      textKeys: ["content", "text", "message", "body"],
      legacyHtmlKey: "contentHtml"
    });
    wrap.append(trigger, pop);
    let open = false;
    function setOpen(next) {
      open = next;
      trigger.setAttribute("aria-expanded", String(open));
      pop.classList.toggle("is-open", open);
    }
    const onTrigger = (e) => { e.stopPropagation(); setOpen(!open); };
    const onDocClick = (e) => { if (open && !wrap.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (open && e.key === "Escape") { setOpen(false); trigger.focus(); } };
    trigger.addEventListener("click", onTrigger);
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return {
      el: wrap,
      open() { setOpen(true); },
      close() { setOpen(false); },
      destroy() {
        trigger.removeEventListener("click", onTrigger);
        document.removeEventListener("click", onDocClick);
        document.removeEventListener("keydown", onKey);
      }
    };
  }

  function createDialog(opts) {
    const o = Object.assign(
      { title: "Dialog", body: "", text: "", message: "", bodyNode: null, trustedHtml: null, bodyHtml: "", confirmLabel: "Done" },
      opts
    );
    const backdrop = document.createElement("div");
    backdrop.className = "ml-p-dialog-backdrop";
    const titleId = nextId("dlg-title");

    const dialogEl = document.createElement("div");
    dialogEl.className = "ml-p-dialog";
    dialogEl.setAttribute("role", "dialog");
    dialogEl.setAttribute("aria-modal", "true");
    dialogEl.setAttribute("aria-labelledby", titleId);

    const headEl = document.createElement("div");
    headEl.className = "ml-p-dialog-head";

    const titleEl = document.createElement("h3");
    titleEl.className = "ml-t-h3";
    titleEl.id = titleId;
    titleEl.style.margin = "0";
    titleEl.textContent = String(o.title == null ? "" : o.title);

    const closeIconBtn = document.createElement("button");
    closeIconBtn.type = "button";
    closeIconBtn.className = "ml-p-icon-btn ml-p-icon-btn--sm ml-p-icon-btn--ghost";
    closeIconBtn.setAttribute("data-close", "");
    closeIconBtn.setAttribute("aria-label", "Close dialog");
    closeIconBtn.innerHTML = iconSvg("close", "sm");

    headEl.append(titleEl, closeIconBtn);

    const bodyEl = document.createElement("div");
    bodyEl.className = "ml-t-body";
    bodyEl.style.color = "var(--ml-color-text-secondary)";
    applySafeContent(bodyEl, o, {
      nodeKey: "bodyNode",
      textKeys: ["body", "text", "message"],
      legacyHtmlKey: "bodyHtml"
    });

    const footEl = document.createElement("div");
    footEl.className = "ml-p-dialog-foot";

    const confirmBtn = document.createElement("button");
    confirmBtn.type = "button";
    confirmBtn.className = "ml-p-btn ml-p-btn--primary";
    confirmBtn.setAttribute("data-close", "");
    confirmBtn.textContent = String(o.confirmLabel == null ? "" : o.confirmLabel);

    footEl.appendChild(confirmBtn);
    dialogEl.append(headEl, bodyEl, footEl);
    backdrop.appendChild(dialogEl);

    let returnEl = null;
    function open(triggerEl) {
      returnEl = triggerEl || document.activeElement;
      if (!backdrop.isConnected) document.body.appendChild(backdrop);
      requestAnimationFrame(() => backdrop.classList.add("is-open"));
      const closeBtn = backdrop.querySelector("[data-close]");
      if (closeBtn) closeBtn.focus();
    }
    function close() {
      backdrop.classList.remove("is-open");
      if (returnEl && typeof returnEl.focus === "function") returnEl.focus();
    }
    const onBackdrop = (e) => { if (e.target === backdrop || e.target.closest("[data-close]")) close(); };
    const onKey = (e) => { if (backdrop.classList.contains("is-open") && e.key === "Escape") { e.preventDefault(); close(); } };
    backdrop.addEventListener("click", onBackdrop);
    document.addEventListener("keydown", onKey);
    return {
      el: backdrop,
      open,
      close,
      destroy() {
        backdrop.removeEventListener("click", onBackdrop);
        document.removeEventListener("keydown", onKey);
        if (backdrop.isConnected) backdrop.remove();
      }
    };
  }

  function createProgress(opts) {
    const o = Object.assign({ label: "Progress", value: 64, variant: "accent" }, opts);
    const variant = safeClassToken(o.variant, "accent");
    const clampPct = (v) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
    };
    const initialVal = clampPct(o.value);

    const el = document.createElement("div");
    el.className = `ml-p-progress${variant !== "accent" ? " ml-p-progress--" + variant : ""}`;

    const head = document.createElement("div");
    head.className = "ml-p-progress-head";
    const labelSpan = document.createElement("span");
    labelSpan.textContent = String(o.label == null ? "" : o.label);
    const pct = document.createElement("span");
    pct.setAttribute("data-pct", "");
    pct.textContent = `${initialVal}%`;
    head.append(labelSpan, pct);

    const bar = document.createElement("div");
    bar.className = "ml-p-progress-track";
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", "100");
    bar.setAttribute("aria-valuenow", String(initialVal));

    const fill = document.createElement("div");
    fill.className = "ml-p-progress-fill";
    fill.setAttribute("data-fill", "");
    fill.style.width = `${initialVal}%`;

    bar.appendChild(fill);
    el.append(head, bar);

    return {
      el,
      setValue(v) {
        const clamped = clampPct(v);
        pct.textContent = `${clamped}%`;
        bar.setAttribute("aria-valuenow", String(clamped));
        fill.style.width = `${clamped}%`;
      },
      destroy() {}
    };
  }

  function createCardSurface(opts) {
    const o = Object.assign(
      { variant: "default", content: "", text: "", message: "", contentNode: null, trustedHtml: null, contentHtml: "" },
      opts
    );
    const variant = safeClassToken(o.variant, "default");
    const el = document.createElement("div");
    el.className = `ml-p-card${variant !== "default" ? " ml-p-card--" + variant : ""}`;
    applySafeContent(el, o, {
      nodeKey: "contentNode",
      textKeys: ["content", "text", "message", "body"],
      legacyHtmlKey: "contentHtml"
    });
    return { el, destroy() {} };
  }

  function createDivider(opts) {
    const o = Object.assign({ orientation: "horizontal", label: "" }, opts);
    const el = document.createElement(o.label ? "div" : "hr");
    el.className = o.label ? "ml-p-divider ml-p-divider--labeled" : `ml-p-divider${o.orientation === "vertical" ? " ml-p-divider--vertical" : ""}`;
    if (o.label) el.textContent = String(o.label);
    return { el, destroy() {} };
  }

  function createSkeleton(opts) {
    const o = Object.assign({ variant: "text", width: "" }, opts);
    const variant = safeClassToken(o.variant, "text");
    const el = document.createElement("span");
    el.className = `ml-p-skeleton ml-p-skeleton--${variant}`;
    el.setAttribute("aria-hidden", "true");
    if (o.width) el.style.width = String(o.width);
    return { el, destroy() {} };
  }

  global.MotionLabPrimitives = {
    version: "1.0.0",
    icons: ICONS,
    escapeHtml,
    iconSvg,
    createButton,
    createIconButton,
    createInput,
    createSearchInput,
    createSlider,
    attachRangeBehavior,
    createToggle,
    createCheckbox,
    createRadioGroup,
    createSegmentedControl,
    createSelect,
    createBadge,
    attachTooltip,
    createPopover,
    createDialog,
    createCardSurface,
    createDivider,
    createProgress,
    createSkeleton
  };
})(window);
