/*
 * Motion Lab — Multi-select Actions (Formal Production Component 23 of 23)
 * Decoupled batch-selection & floating toolbar controller supporting:
 *   - Browse <-> Selection Mode transition + Shift contiguous visible range selection
 *   - 3-way select-all scope disambiguation (current page / all filtered / cross-filter)
 *   - Dynamic role & resource-type-aware toolbar (high-frequency upfront, low-frequency in More menu)
 *   - Explicit dangerous-action scope + partial-failure reconciliation + host-verified Undo (never faked)
 *   - Mobile 420ms touch long-press with >8px scroll gesture disambiguation
 *
 * Host contract:
 *   window.MotionLabMultiSelect.create(config)
 */
(function (global) {
  "use strict";

  const ICONS = {
    check: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3 3 6.6-6.8"/></svg>',
    minus: '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M3.5 8h9"/></svg>',
    more: '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="3.5" cy="8" r="1.15"/><circle cx="8" cy="8" r="1.15"/><circle cx="12.5" cy="8" r="1.15"/></svg>',
    close: '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>'
  };

  const DEFAULT_STRINGS = {
    zh: {
      selectPage: "全选当前页 ({n})",
      selectVisible: "全选当前可见 ({n})",
      selectAllFiltered: "全选全部筛选结果 ({n})",
      countOnly: "已选 {total} 项",
      countSplit: "已选 {total} 项（筛选内 {inFilter} · 筛选外 {hidden}）",
      viewSelected: "仅看已选",
      exitViewSelected: "返回筛选",
      actFav: "批量收藏",
      actUnfav: "取消收藏",
      actCollect: "加入合集",
      actMore: "更多",
      actExportMd: "导出 Markdown 清单",
      actExportJson: "导出 JSON 索引",
      actCopyCodeList: "复制源码资源清单",
      actRemove: "移除 ({n})",
      actRemoveZero: "移除",
      actCancel: "退出选择",
      collectHeading: "添加到合集",
      moreHeading: "更多操作",
      confirmTitle: "确认批量移除范围",
      confirmScope: "将对已选的 {total} 项资源执行移除（其中 {hidden} 项不在当前筛选视图内）。核心归档保护项将自动保留。",
      confirmCancel: "取消",
      confirmProceed: "确认移除 {total} 项",
      colFeatured: "主页精选",
      colMotion: "动效灵感",
      colWeekly: "本周待用",
      toastFav: "已收藏 {n} 项资源",
      toastUnfav: "已取消收藏 {n} 项资源",
      toastCollect: "已将 {n} 项加入「{col}」",
      toastExportMd: "已复制 {n} 项资源的 Markdown 清单",
      toastExportJson: "已复制 {n} 项资源的 JSON 索引",
      toastCopyCode: "已复制 {n} 项含源码资源的索引清单",
      toastRemovedAll: "已移除 {n} 项资源",
      toastPartial: "已移除 {ok} 项，{fail} 项因核心归档保护未移除",
      toastProtectedOnly: "{fail} 项均受核心归档保护，未执行移除",
      viewFailed: "仅看失败项",
      undo: "撤销",
      undone: "已撤销刚才的批量操作"
    },
    en: {
      selectPage: "Select page ({n})",
      selectVisible: "Select visible ({n})",
      selectAllFiltered: "Select all {n} matching",
      countOnly: "{total} selected",
      countSplit: "{total} selected ({inFilter} in filter · {hidden} outside)",
      viewSelected: "View selected",
      exitViewSelected: "Back to filter",
      actFav: "Save",
      actUnfav: "Remove from saved",
      actCollect: "Add to collection",
      actMore: "More",
      actExportMd: "Export Markdown list",
      actExportJson: "Export JSON manifest",
      actCopyCodeList: "Copy source assets list",
      actRemove: "Remove ({n})",
      actRemoveZero: "Remove",
      actCancel: "Exit selection",
      collectHeading: "Add to collection",
      moreHeading: "More actions",
      confirmTitle: "Confirm removal scope",
      confirmScope: "This will remove {total} selected items ({hidden} outside the active filter). Core protected items stay untouched.",
      confirmCancel: "Cancel",
      confirmProceed: "Remove {total} items",
      colFeatured: "Featured",
      colMotion: "Motion Picks",
      colWeekly: "Weekly Queue",
      toastFav: "Saved {n} resources",
      toastUnfav: "Removed {n} items from saved",
      toastCollect: "Added {n} items to “{col}”",
      toastExportMd: "Copied Markdown list for {n} items",
      toastExportJson: "Copied JSON manifest for {n} items",
      toastCopyCode: "Copied source list for {n} items",
      toastRemovedAll: "Removed {n} resources",
      toastPartial: "Removed {ok} items; {fail} protected item kept",
      toastProtectedOnly: "{fail} protected items could not be removed",
      viewFailed: "View failed",
      undo: "Undo",
      undone: "Batch action undone"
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

  function create(config) {
    const cfg = config || {};
    let barMountEl = cfg.barMountEl || null;
    let ownsBarMount = false;
    if (!barMountEl) {
      barMountEl = document.createElement("div");
      barMountEl.className = "ml-ms-root";
      document.body.appendChild(barMountEl);
      ownsBarMount = true;
    } else {
      barMountEl.classList.add("ml-ms-root");
    }

    const embedded = Boolean(cfg.embedded);
    const getItems = typeof cfg.getItems === "function" ? cfg.getItems : () => cfg.items || [];
    const getFilteredItems = typeof cfg.getFilteredItems === "function"
      ? cfg.getFilteredItems
      : (typeof cfg.getVisibleItems === "function" ? cfg.getVisibleItems : getItems);
    const getPageItems = typeof cfg.getPageItems === "function" ? cfg.getPageItems : getFilteredItems;
    const getCardEl = typeof cfg.getCardEl === "function" ? cfg.getCardEl : () => null;
    const getLang = typeof cfg.getLang === "function" ? cfg.getLang : () => cfg.lang || "zh";
    const getRole = typeof cfg.getRole === "function" ? cfg.getRole : () => cfg.role || "manager";
    const t = typeof cfg.t === "function" ? cfg.t : defaultFmt;
    const isBlockedByOverlay = typeof cfg.isBlockedByOverlay === "function" ? cfg.isBlockedByOverlay : () => false;
    const isViewingSelected = typeof cfg.isViewingSelected === "function" ? cfg.isViewingSelected : () => false;

    let selectMode = Boolean(cfg.initialSelectMode);
    let selectedIds = new Set(Array.isArray(cfg.initialSelectedIds) ? cfg.initialSelectedIds : []);
    let failedIds = new Set();
    let anchorId = null;
    let openPopover = null; // null | "collect" | "more" | "confirm-remove"
    let activeUndoFn = null;
    let destroyed = false;
    const activeTimers = new Set();
    const longPressCleanups = new Map();

    function scheduleTimer(fn, ms) {
      const id = setTimeout(() => {
        activeTimers.delete(id);
        if (!destroyed) fn();
      }, ms);
      activeTimers.add(id);
      return id;
    }

    function cancelTimer(id) {
      if (id == null) return;
      clearTimeout(id);
      activeTimers.delete(id);
    }

    function closePopovers() {
      openPopover = null;
    }

    function enterMode() {
      if (selectMode) return;
      selectMode = true;
      closePopovers();
      emitChange();
    }

    function exitMode(clearSel = true) {
      selectMode = false;
      closePopovers();
      if (clearSel) {
        selectedIds.clear();
        anchorId = null;
      }
      if (isViewingSelected() && typeof cfg.onToggleViewSelected === "function") {
        cfg.onToggleViewSelected(false);
      }
      emitChange();
    }

    function toggleMode() {
      if (selectMode) exitMode(true);
      else enterMode();
    }

    function pulseRange(orderedIds) {
      const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || orderedIds.length <= 1) return;
      const stepMs = Math.min(18, Math.floor(140 / orderedIds.length));
      orderedIds.forEach((id, i) => {
        const el = getCardEl(id);
        if (!el) return;
        scheduleTimer(() => {
          el.classList.add("is-range-pulse");
          scheduleTimer(() => el.classList.remove("is-range-pulse"), 240);
        }, i * stepMs);
      });
    }

    function toggleItem(id, opts) {
      const shiftKey = Boolean(opts && opts.shiftKey);
      if (!selectMode) selectMode = true;
      closePopovers();
      failedIds.delete(id);

      const pageList = getPageItems();
      const pageIds = pageList.map((it) => it.id);
      const targetIdx = pageIds.indexOf(id);

      if (shiftKey && anchorId && targetIdx >= 0) {
        const anchorIdx = pageIds.indexOf(anchorId);
        if (anchorIdx >= 0) {
          const lo = Math.min(anchorIdx, targetIdx);
          const hi = Math.max(anchorIdx, targetIdx);
          const slice = pageIds.slice(lo, hi + 1);
          const ordered = anchorIdx <= targetIdx ? slice : slice.slice().reverse();
          ordered.forEach((itemId) => selectedIds.add(itemId));
          anchorId = id;
          emitChange();
          pulseRange(ordered);
          return;
        }
      }

      if (selectedIds.has(id)) selectedIds.delete(id);
      else selectedIds.add(id);
      anchorId = id;
      emitChange();
    }

    function toggleSelectPage() {
      if (!selectMode) selectMode = true;
      closePopovers();
      const pageIds = getPageItems().map((it) => it.id);
      if (!pageIds.length) return;
      const allPageSel = pageIds.every((id) => selectedIds.has(id));
      if (allPageSel) {
        pageIds.forEach((id) => selectedIds.delete(id));
      } else {
        pageIds.forEach((id) => selectedIds.add(id));
      }
      emitChange();
    }

    function selectAllFiltered() {
      if (!selectMode) selectMode = true;
      closePopovers();
      getFilteredItems().forEach((it) => selectedIds.add(it.id));
      emitChange();
    }

    function getSelectedObjects() {
      const all = getItems();
      return all.filter((it) => selectedIds.has(it.id));
    }

    function runUndo() {
      if (typeof activeUndoFn !== "function") return;
      const fn = activeUndoFn;
      activeUndoFn = null;
      fn();
      const lang = getLang();
      if (typeof cfg.onToast === "function") {
        cfg.onToast({ message: t(lang, "undone"), durationMs: 2600 });
      }
    }

    async function invokeHostAction(kind, payload) {
      const chosen = getSelectedObjects();
      if (!chosen.length) return;
      const lang = getLang();
      closePopovers();

      if (kind === "favorite" || kind === "unfavorite") {
        const wantFav = kind === "favorite";
        let res = { canUndo: false };
        if (typeof cfg.onBatchFavorite === "function") {
          res = (await cfg.onBatchFavorite(chosen, wantFav)) || {};
        }
        activeUndoFn = res.canUndo && typeof res.undo === "function" ? res.undo : null;
        renderBar();
        if (typeof cfg.onToast === "function") {
          cfg.onToast({
            message: t(lang, wantFav ? "toastFav" : "toastUnfav", { n: chosen.length }),
            undoLabel: activeUndoFn ? t(lang, "undo") : "",
            onUndo: activeUndoFn ? runUndo : null,
            durationMs: activeUndoFn ? 7000 : 3200
          });
        }
        return;
      }

      if (kind === "collect") {
        let res = { canUndo: false };
        if (typeof cfg.onBatchCollect === "function") {
          res = (await cfg.onBatchCollect(chosen, payload)) || {};
        }
        activeUndoFn = res.canUndo && typeof res.undo === "function" ? res.undo : null;
        renderBar();
        if (typeof cfg.onToast === "function") {
          cfg.onToast({
            message: t(lang, "toastCollect", { n: chosen.length, col: payload }),
            undoLabel: activeUndoFn ? t(lang, "undo") : "",
            onUndo: activeUndoFn ? runUndo : null,
            durationMs: activeUndoFn ? 7000 : 3200
          });
        }
        return;
      }

      if (kind === "export-md" || kind === "export-json" || kind === "copy-code-list") {
        let target = chosen;
        if (kind === "copy-code-list") {
          target = chosen.filter((it) => it.mediaType === "demo" || it.mediaType === "skill");
        }
        const text =
          kind === "export-json"
            ? JSON.stringify(
                target.map((it) => ({
                  id: it.id,
                  code: it.code,
                  title: typeof it.title === "string" ? it.title : it.title[lang] || it.title.zh,
                  mediaType: it.mediaType,
                  license: it.license,
                  fileName: it.fileName
                })),
                null,
                2
              )
            : target
                .map(
                  (it) =>
                    `- ${it.code || it.id} ${typeof it.title === "string" ? it.title : it.title[lang] || it.title.zh} (${it.license || "MIT"} · ${it.fileName || it.mediaType})`
                )
                .join("\n");
        await copyClipboard(text);
        renderBar();
        if (typeof cfg.onToast === "function") {
          const msgKey =
            kind === "export-json"
              ? "toastExportJson"
              : kind === "copy-code-list"
              ? "toastCopyCode"
              : "toastExportMd";
          cfg.onToast({ message: t(lang, msgKey, { n: target.length }), durationMs: 3200 });
        }
        return;
      }

      if (kind === "remove") {
        // Explicit host-driven removal: never fabricate undo or fake success
        let res = null;
        if (typeof cfg.onBatchRemove === "function") {
          res = await cfg.onBatchRemove(chosen);
        }
        if (!res) return;

        const okIds = Array.isArray(res.succeededIds) ? res.succeededIds : [];
        const failedList = Array.isArray(res.failedItems) ? res.failedItems : [];
        const failIds = failedList.map((f) => (typeof f === "string" ? f : f.id));

        failedIds = new Set(failIds);
        selectedIds = new Set(failIds);
        if (failIds.length === 0) {
          selectMode = false;
          anchorId = null;
        }

        const prevUndo = res.canUndo && typeof res.undo === "function" ? res.undo : null;
        activeUndoFn = prevUndo
          ? () => {
              prevUndo();
              failedIds.clear();
              if (typeof cfg.onViewFailedOnly === "function") cfg.onViewFailedOnly(false);
              emitChange();
            }
          : null;

        emitChange();

        if (typeof cfg.onToast === "function") {
          if (failIds.length > 0 && okIds.length > 0) {
            cfg.onToast({
              partial: true,
              message: t(lang, "toastPartial", { ok: okIds.length, fail: failIds.length }),
              secondaryLabel: t(lang, "viewFailed"),
              onSecondary: () => typeof cfg.onViewFailedOnly === "function" && cfg.onViewFailedOnly(true),
              undoLabel: activeUndoFn ? t(lang, "undo") : "",
              onUndo: activeUndoFn ? runUndo : null,
              durationMs: 9000
            });
          } else if (failIds.length > 0 && okIds.length === 0) {
            cfg.onToast({
              partial: true,
              message: t(lang, "toastProtectedOnly", { fail: failIds.length }),
              secondaryLabel: t(lang, "viewFailed"),
              onSecondary: () => typeof cfg.onViewFailedOnly === "function" && cfg.onViewFailedOnly(true),
              durationMs: 6000
            });
          } else {
            cfg.onToast({
              message: t(lang, "toastRemovedAll", { n: okIds.length }),
              undoLabel: activeUndoFn ? t(lang, "undo") : "",
              onUndo: activeUndoFn ? runUndo : null,
              durationMs: activeUndoFn ? 8000 : 3200
            });
          }
        }
      }
    }

    function renderBar() {
      if (!barMountEl) return;
      const lang = getLang();
      const role = getRole();
      const isManager = role === "manager";
      const all = getItems();
      const allSet = new Set(all.map((it) => it.id));
      selectedIds.forEach((id) => {
        if (!allSet.has(id)) selectedIds.delete(id);
      });

      const filtered = getFilteredItems();
      const page = getPageItems();
      const filteredIds = filtered.map((it) => it.id);
      const pageIds = page.map((it) => it.id);

      const totalSel = selectedIds.size;
      const inFilterSel = filteredIds.filter((id) => selectedIds.has(id)).length;
      const pageSel = pageIds.filter((id) => selectedIds.has(id)).length;
      const hiddenSel = Math.max(0, totalSel - inFilterSel);
      const isPaginated = filtered.length > page.length;

      const allPageChecked = pageIds.length > 0 && pageSel === pageIds.length;
      const partialPage = pageSel > 0 && pageSel < pageIds.length;
      const canExpandToFiltered = isPaginated && allPageChecked && inFilterSel < filtered.length;
      const viewingSel = isViewingSelected();

      const chosen = all.filter((it) => selectedIds.has(it.id));
      const hasCodeItems = chosen.some((it) => it.mediaType === "demo" || it.mediaType === "skill");

      const showBar = embedded || selectMode || totalSel > 0;
      const scopeText =
        hiddenSel > 0
          ? t(lang, "countSplit", { total: totalSel, inFilter: inFilterSel, hidden: hiddenSel })
          : t(lang, "countOnly", { total: totalSel });

      const collections = [
        t(lang, "colFeatured"),
        t(lang, "colMotion"),
        t(lang, "colWeekly")
      ];

      barMountEl.innerHTML = `
        <div class="ml-ms-bar ${showBar ? "is-visible" : ""} ${embedded ? "is-embedded" : ""}" role="region" aria-label="${esc(scopeText)}" ${showBar ? "" : 'aria-hidden="true"'}>
          <div class="ml-ms-left">
            <button type="button" class="ml-ms-selectall" data-ms-select-page aria-pressed="${allPageChecked}">
              <span>${allPageChecked ? ICONS.check : partialPage ? ICONS.minus : ""}</span>
              <span>${esc(t(lang, isPaginated ? "selectPage" : "selectVisible", { n: pageIds.length }))}</span>
            </button>

            <span class="ml-ms-scope" data-ms-scope>${esc(scopeText)}</span>

            ${
              canExpandToFiltered
                ? `<button type="button" class="ml-ms-link" data-ms-select-filtered>${esc(
                    t(lang, "selectAllFiltered", { n: filtered.length })
                  )}</button>`
                : ""
            }

            ${
              hiddenSel > 0 || viewingSel
                ? `<button type="button" class="ml-ms-link" data-ms-toggle-view-sel>${esc(
                    viewingSel ? t(lang, "exitViewSelected") : t(lang, "viewSelected")
                  )}</button>`
                : ""
            }
          </div>

          <span class="ml-ms-divider" aria-hidden="true"></span>

          <div class="ml-ms-actions">
            <button type="button" class="ml-ms-btn" data-ms-fav ${totalSel ? "" : "disabled"}>${esc(t(lang, "actFav"))}</button>
            ${
              isManager
                ? `<button type="button" class="ml-ms-btn" data-ms-pop="collect" aria-expanded="${openPopover === "collect"}" ${totalSel ? "" : "disabled"}>${esc(t(lang, "actCollect"))}</button>`
                : ""
            }
            <button type="button" class="ml-ms-btn" data-ms-pop="more" aria-expanded="${openPopover === "more"}" aria-label="${esc(t(lang, "actMore"))}" ${totalSel ? "" : "disabled"}>${ICONS.more}<span>${esc(t(lang, "actMore"))}</span></button>
            ${
              isManager
                ? `<button type="button" class="ml-ms-btn is-danger" data-ms-remove ${totalSel ? "" : "disabled"}>${esc(
                    totalSel ? t(lang, "actRemove", { n: totalSel }) : t(lang, "actRemoveZero")
                  )}</button>`
                : ""
            }
            <button type="button" class="ml-ms-btn" data-ms-exit aria-label="${esc(t(lang, "actCancel"))}">${ICONS.close}</button>

            <div class="ml-ms-pop" data-ms-pop-panel="collect" ${openPopover === "collect" && totalSel ? "" : "hidden"}>
              <div class="ml-ms-pop-title">${esc(t(lang, "collectHeading"))}</div>
              ${collections
                .map((c) => `<button type="button" class="ml-ms-pop-item" data-ms-collect-pick="${esc(c)}">${esc(c)}</button>`)
                .join("")}
            </div>

            <div class="ml-ms-pop" data-ms-pop-panel="more" ${openPopover === "more" && totalSel ? "" : "hidden"}>
              <div class="ml-ms-pop-title">${esc(t(lang, "moreHeading"))}</div>
              <button type="button" class="ml-ms-pop-item" data-ms-more-act="export-md">${esc(t(lang, "actExportMd"))}</button>
              <button type="button" class="ml-ms-pop-item" data-ms-more-act="export-json">${esc(t(lang, "actExportJson"))}</button>
              ${
                hasCodeItems
                  ? `<button type="button" class="ml-ms-pop-item" data-ms-more-act="copy-code-list">${esc(t(lang, "actCopyCodeList"))}</button>`
                  : ""
              }
              <button type="button" class="ml-ms-pop-item" data-ms-more-act="unfavorite">${esc(t(lang, "actUnfav"))}</button>
            </div>

            <div class="ml-ms-pop is-confirm" data-ms-pop-panel="confirm-remove" ${openPopover === "confirm-remove" && totalSel ? "" : "hidden"}>
              <div class="ml-ms-pop-title" style="padding:0">${esc(t(lang, "confirmTitle"))}</div>
              <p class="ml-ms-confirm-copy">${esc(t(lang, "confirmScope", { total: totalSel, hidden: hiddenSel }))}</p>
              <div class="ml-ms-confirm-row">
                <button type="button" class="ml-ms-confirm-btn" data-ms-confirm-cancel>${esc(t(lang, "confirmCancel"))}</button>
                <button type="button" class="ml-ms-confirm-btn is-danger" data-ms-confirm-go>${esc(t(lang, "confirmProceed", { total: totalSel }))}</button>
              </div>
            </div>
          </div>
        </div>
      `;

      barMountEl.querySelector("[data-ms-select-page]")?.addEventListener("click", toggleSelectPage);
      barMountEl.querySelector("[data-ms-select-filtered]")?.addEventListener("click", selectAllFiltered);
      barMountEl.querySelector("[data-ms-toggle-view-sel]")?.addEventListener("click", () => {
        if (typeof cfg.onToggleViewSelected === "function") cfg.onToggleViewSelected(!viewingSel);
      });
      barMountEl.querySelector("[data-ms-fav]")?.addEventListener("click", () => invokeHostAction("favorite"));

      barMountEl.querySelectorAll("[data-ms-pop]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const target = btn.getAttribute("data-ms-pop");
          openPopover = openPopover === target ? null : target;
          renderBar();
        });
      });

      barMountEl.querySelectorAll("[data-ms-collect-pick]").forEach((b) => {
        b.addEventListener("click", () => invokeHostAction("collect", b.getAttribute("data-ms-collect-pick")));
      });

      barMountEl.querySelectorAll("[data-ms-more-act]").forEach((b) => {
        b.addEventListener("click", () => invokeHostAction(b.getAttribute("data-ms-more-act")));
      });

      barMountEl.querySelector("[data-ms-remove]")?.addEventListener("click", () => {
        // Require explicit scope confirmation when removing across hidden filter or large batches (>10)
        if (hiddenSel > 0 || totalSel > 10) {
          openPopover = openPopover === "confirm-remove" ? null : "confirm-remove";
          renderBar();
        } else {
          invokeHostAction("remove");
        }
      });

      barMountEl.querySelector("[data-ms-confirm-cancel]")?.addEventListener("click", () => {
        closePopovers();
        renderBar();
      });

      barMountEl.querySelector("[data-ms-confirm-go]")?.addEventListener("click", () => invokeHostAction("remove"));
      barMountEl.querySelector("[data-ms-exit]")?.addEventListener("click", () => exitMode(true));
    }

    function emitChange() {
      renderBar();
      if (typeof cfg.onSelectionChange === "function") {
        cfg.onSelectionChange({
          selectMode,
          selectedIds: new Set(selectedIds),
          failedIds: new Set(failedIds)
        });
      }
    }

    function bindLongPress(cardEl, id) {
      if (!cardEl) return () => {};
      const prevCleanup = longPressCleanups.get(cardEl);
      if (prevCleanup) prevCleanup();

      let timer = null;
      let consumedTimer = null;
      let startX = 0;
      let startY = 0;
      let triggered = false;

      const cancel = () => {
        if (timer != null) {
          cancelTimer(timer);
          timer = null;
        }
        cardEl.classList.remove("is-pressing");
      };

      const onPointerDown = (e) => {
        if (destroyed || selectMode) return;
        if (e.target.closest("button")) return;
        if (e.pointerType !== "touch" && e.pointerType !== "pen") return;
        triggered = false;
        startX = e.clientX;
        startY = e.clientY;
        cardEl.classList.add("is-pressing");
        timer = scheduleTimer(() => {
          timer = null;
          triggered = true;
          cardEl.classList.remove("is-pressing");
          cardEl.dataset.longPressConsumed = "1";
          selectMode = true;
          selectedIds.add(id);
          anchorId = id;
          emitChange();
          if (consumedTimer != null) cancelTimer(consumedTimer);
          consumedTimer = scheduleTimer(() => {
            consumedTimer = null;
            delete cardEl.dataset.longPressConsumed;
          }, 350);
        }, 420);
      };

      const onPointerMove = (e) => {
        if (timer == null) return;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) cancel();
      };

      const onContextMenu = (e) => {
        if (triggered) e.preventDefault();
      };

      cardEl.addEventListener("pointerdown", onPointerDown);
      cardEl.addEventListener("pointermove", onPointerMove);
      cardEl.addEventListener("pointerup", cancel);
      cardEl.addEventListener("pointercancel", cancel);
      cardEl.addEventListener("contextmenu", onContextMenu);

      const cleanup = () => {
        cancel();
        if (consumedTimer != null) {
          cancelTimer(consumedTimer);
          consumedTimer = null;
        }
        delete cardEl.dataset.longPressConsumed;
        cardEl.removeEventListener("pointerdown", onPointerDown);
        cardEl.removeEventListener("pointermove", onPointerMove);
        cardEl.removeEventListener("pointerup", cancel);
        cardEl.removeEventListener("pointercancel", cancel);
        cardEl.removeEventListener("contextmenu", onContextMenu);
        if (longPressCleanups.get(cardEl) === cleanup) {
          longPressCleanups.delete(cardEl);
        }
      };

      longPressCleanups.set(cardEl, cleanup);
      return cleanup;
    }

    function onDocKeyDown(e) {
      if (e.key === "Escape" && selectMode) {
        if (isBlockedByOverlay()) return;
        if (openPopover) {
          closePopovers();
          renderBar();
        } else {
          exitMode(true);
        }
      }
    }

    document.addEventListener("keydown", onDocKeyDown);
    renderBar();

    return {
      isSelectMode: () => selectMode,
      isSelected: (id) => selectedIds.has(id),
      getSelectedIds: () => new Set(selectedIds),
      getFailedIds: () => new Set(failedIds),
      setSelectedIds(ids) {
        selectedIds = new Set(ids || []);
        selectMode = selectedIds.size > 0;
        emitChange();
      },
      enterMode,
      exitMode,
      toggleMode,
      toggleItem,
      toggleSelectPage,
      selectAllFiltered,
      bindLongPress,
      clearFailed() {
        failedIds.clear();
        emitChange();
      },
      refresh: renderBar,
      destroy() {
        destroyed = true;
        activeTimers.forEach((t) => clearTimeout(t));
        activeTimers.clear();
        longPressCleanups.forEach((cleanup) => cleanup());
        longPressCleanups.clear();
        activeUndoFn = null;
        document.removeEventListener("keydown", onDocKeyDown);
        if (ownsBarMount && barMountEl && barMountEl.parentNode) {
          barMountEl.parentNode.removeChild(barMountEl);
        } else if (barMountEl) {
          barMountEl.innerHTML = "";
        }
      }
    };
  }

  global.MotionLabMultiSelect = { create };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (23 of 23)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  function buildDemo(container, ctx, opts) {
    let lang = (ctx.params && ctx.params.lang) || "zh";
    let role = (ctx.params && ctx.params.role) || "manager";
    let allowUndo = (ctx.params && ctx.params.hostUndo) !== "off";

    const seed = () => [
      { id: "ms-1", code: "#001", mediaType: "demo", license: "MIT", protected: true, favorite: true, collections: ["主页精选"], fileName: "liquid-tabs.html", title: { zh: "液态圆角标签页", en: "Liquid Tabs" } },
      { id: "ms-2", code: "#002", mediaType: "demo", license: "MIT", protected: false, favorite: false, collections: [], fileName: "pricing.html", title: { zh: "定价页切换器", en: "Pricing Switch" } },
      { id: "ms-3", code: "#003", mediaType: "video", license: "MIT", protected: false, favorite: false, collections: [], fileName: "tabs-reel.webm", title: { zh: "滑块动效实录", en: "Tabs Reel" } },
      { id: "ms-4", code: "#004", mediaType: "image", license: "CC0", protected: false, favorite: false, collections: [], fileName: "lamp.png", title: { zh: "陶瓷台灯静物", en: "Ceramic Lamp" } }
    ];
    let items = seed();

    const shell = document.createElement("div");
    shell.className = "ml-ms-demo-shell";
    shell.innerHTML = `
      <div class="ml-ms-demo-grid" data-ms-grid></div>
      <div class="ml-ms-demo-status" data-ms-status aria-live="polite"></div>
      <div data-ms-bar-slot></div>
    `;
    container.innerHTML = "";
    container.appendChild(shell);

    const gridEl = shell.querySelector("[data-ms-grid]");
    const statusEl = shell.querySelector("[data-ms-status]");

    function renderGrid() {
      const sel = ctrl.getSelectedIds();
      const fail = ctrl.getFailedIds();
      gridEl.innerHTML = items
        .map((it) => {
          const isSel = sel.has(it.id);
          const isFail = fail.has(it.id);
          return `
            <div class="ml-ms-demo-card ${isSel ? "is-selected" : ""} ${isFail ? "is-failed" : ""}" data-card="${it.id}" tabindex="0">
              <div class="ml-ms-demo-card-top">
                <span class="ml-ms-demo-chk">${isSel ? ICONS.check : ""}</span>
                <span>${it.protected ? (lang === "en" ? "Protected" : "受保护") : it.code}</span>
              </div>
              <div class="ml-ms-demo-title">${esc(it.title[lang] || it.title.zh)}</div>
            </div>`;
        })
        .join("");

      gridEl.querySelectorAll("[data-card]").forEach((el) => {
        el.addEventListener("click", (e) => ctrl.toggleItem(el.getAttribute("data-card"), { shiftKey: e.shiftKey }));
      });
    }

    const ctrl = create({
      barMountEl: shell.querySelector("[data-ms-bar-slot]"),
      embedded: true,
      initialSelectMode: true,
      initialSelectedIds: opts && opts.gallery ? ["ms-1", "ms-2"] : ["ms-1", "ms-2", "ms-3"],
      getItems: () => items,
      getCardEl: (id) => gridEl.querySelector(`[data-card="${id}"]`),
      getLang: () => lang,
      getRole: () => role,
      onSelectionChange: (st) => {
        renderGrid();
        if (ctx.emitState) ctx.emitState(`${st.selectedIds.size} selected (${role})`);
      },
      onBatchFavorite: (chosen, want) => {
        const prev = items.map((x) => ({ ...x }));
        const set = new Set(chosen.map((c) => c.id));
        items = items.map((x) => (set.has(x.id) ? { ...x, favorite: want } : x));
        return { canUndo: allowUndo, undo: allowUndo ? () => { items = prev; renderGrid(); } : null };
      },
      onBatchCollect: (chosen, col) => {
        const prev = items.map((x) => ({ ...x, collections: x.collections.slice() }));
        const set = new Set(chosen.map((c) => c.id));
        items = items.map((x) => (set.has(x.id) ? { ...x, collections: [...new Set([...x.collections, col])] } : x));
        return { canUndo: allowUndo, undo: allowUndo ? () => { items = prev; renderGrid(); } : null };
      },
      onBatchRemove: (chosen) => {
        const prev = items.map((x) => ({ ...x }));
        const ok = chosen.filter((c) => !c.protected).map((c) => c.id);
        const failed = chosen.filter((c) => c.protected).map((c) => ({ id: c.id, reason: "protected" }));
        const okSet = new Set(ok);
        items = items.filter((x) => !okSet.has(x.id));
        return {
          succeededIds: ok,
          failedItems: failed,
          canUndo: allowUndo && ok.length > 0,
          undo: allowUndo && ok.length > 0 ? () => { items = prev; renderGrid(); } : null
        };
      },
      onToast: (cfg) => {
        statusEl.innerHTML = `<span>${esc(cfg.message || "")}</span>${
          cfg.undoLabel ? ` <button type="button" class="ml-ms-confirm-btn" data-demo-undo style="margin-left:8px">${esc(cfg.undoLabel)}</button>` : ""
        }`;
        statusEl.querySelector("[data-demo-undo]")?.addEventListener("click", () => cfg.onUndo && cfg.onUndo());
      }
    });

    renderGrid();

    return {
      getStateSummary: () => `${ctrl.getSelectedIds().size} selected (${role})`,
      setParam(key, val) {
        if (key === "role") {
          role = val === "visitor" ? "visitor" : "manager";
          ctrl.refresh();
        } else if (key === "lang") {
          lang = val === "en" ? "en" : "zh";
          renderGrid();
          ctrl.refresh();
        } else if (key === "hostUndo") {
          allowUndo = val !== "off";
        }
      },
      reset() {
        items = seed();
        role = "manager";
        lang = "zh";
        allowUndo = true;
        statusEl.textContent = "";
        ctrl.clearFailed();
        ctrl.setSelectedIds(["ms-1", "ms-2"]);
        renderGrid();
      },
      destroy() {
        ctrl.destroy();
      }
    };
  }

  reg.register({
    id: "multi-select-actions",
    title: "Multi-select Actions",
    category: "Productivity",
    version: "2.3.0",
    sourceFile: "assets/js/components/multi-select-actions.js",
    tagline: "Batch curation controller and floating action bar with 1.5px shadow-free selection borders, 3-way select-all scope clarity, role/type-adaptive actions with More menu, and host-verified partial-failure Undo.",
    triggers: "Checkbox / Mode Toggle · Shift Range · Select Page / Filtered · Cross-Filter Persistence · More Menu · Partial Remove + Host Undo · Mobile 420ms Long-Press",
    tokens: "--ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-muted; --ml-color-accent; --ml-r-12; --ml-ease-smooth-out;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "role",
        label: "Host Role",
        type: "select",
        value: "manager",
        options: [
          { value: "manager", label: "Manager (Full Governance)" },
          { value: "visitor", label: "Visitor (Save & Export)" }
        ]
      },
      {
        key: "hostUndo",
        label: "Host Undo Capability",
        type: "select",
        value: "on",
        options: [
          { value: "on", label: "Supported by Host" },
          { value: "off", label: "Unsupported (No Fake Undo)" }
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
        "1.5px solid accent selection outline with zero unnecessary outer glow shadow",
        "Explicit 3-way scope clarity distinguishing Select Current Page, Select All Filtered Results, and Out-of-Filter selections",
        "Dynamic action toolbar keeping high-frequency actions upfront and folding low-frequency actions into an anchored More popover",
        "Host-driven partial failure reconciliation where Undo appears ONLY when the host returns canUndo=true and an executable rollback callback"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-color-surface",
        "--ml-color-surface-subtle",
        "--ml-color-border",
        "--ml-color-border-strong",
        "--ml-color-text",
        "--ml-color-text-secondary",
        "--ml-color-text-muted",
        "--ml-color-accent",
        "--ml-r-12",
        "--ml-ease-smooth-out"
      ],
      localTokens: [
        "Bar-scoped WCAG AA light/dark local tokens (--ms-bar-bg, --ms-bar-ink, --ms-bar-btn-ink, --ms-bar-accent, --ms-bar-danger, --ms-bar-border, --ms-bar-shadow) — Light #14161a and elevated Dark #1c212c with crisp 1px rim"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + PointerEvents 420ms/8px touch long-press disambiguator)"
      ]
    },
    designNotes: {
      problem: "Bulk curation breaks user trust when Select All silently targets hidden items, heavy blue shadows clutter grids, destructive removals fail silently on protected assets, or Undo buttons appear even when the backend cannot roll back.",
      states: [
        "Selection Mode — Clean 1.5px accent card borders, directional Shift range sweep capped at 140ms, and bottom floating bar.",
        "Paginated & Cross-Filter Scope — Explicitly separates Select Page (24), Select All Filtered (500), and Out-of-Filter counts with a View Selected toggle.",
        "Dynamic Actions & More Menu — Adapts available operations to host role and selected media types while keeping low-frequency exports inside More.",
        "Partial Failure & Honest Undo — Retains only failed items in selection with View Failed filtering; shows Undo strictly when the host provides a verified rollback."
      ],
      motionPrinciple: "220ms smooth-out toolbar entrance, 18ms/item capped directional Shift range feedback, and 420ms stationary touch long-press cancelled immediately on >8px vertical scroll.",
      useWhen: [
        "Resource management workspaces, media libraries, and collection tools where managers or curators process multiple items at once."
      ],
      avoidWhen: [
        "Read-only visitor pages where single-item preview and download are the only tasks."
      ],
      decisions: [
        "Tightened selected border from glowing multi-ring shadow to crisp 1.5px outline for calmer visual scanning.",
        "Required explicit scope confirmation popover before removing across hidden filters or batches larger than 10 items.",
        "Guarded Escape handling with isBlockedByOverlay() so dismissing an inspector or filter sheet never wipes active selections."
      ],
      accessibility: [
        "role=region live scope label, aria-pressed on checkboxes and select-all controls, aria-expanded on anchored menus, 40px+ mobile bar touch targets, and layered Escape handling."
      ]
    },
    integrationGuide: {
      summary: "Mount a batch curation controller via window.MotionLabMultiSelect.create(config). Wire getItems, getFilteredItems, getPageItems, getRole, and honest host mutation handlers (onBatchFavorite / onBatchCollect / onBatchRemove).",
      configSchema: [
        "barMountEl (Element, optional) / embedded (boolean)",
        "getItems (fn) / getFilteredItems (fn) / getPageItems (fn) / getCardEl (fn)",
        "getRole (fn returning 'manager' | 'visitor') / getLang (fn) / isBlockedByOverlay (fn)",
        "isViewingSelected (fn) / onToggleViewSelected(on) / onViewFailedOnly(on)"
      ],
      events: [
        "onSelectionChange(snapshot) — fires with selectMode, selectedIds Set, failedIds Set",
        "onBatchFavorite(items, wantFav) / onBatchCollect(items, collection) — return canUndo and undo()",
        "onBatchRemove(items) — return succeededIds, failedItems, canUndo, and undo()"
      ],
      lifecycle: [
        "Instance methods: isSelectMode() / isSelected(id) / getSelectedIds() / getFailedIds() / enterMode() / exitMode(clear) / toggleMode() / toggleItem(id, opts) / toggleSelectPage() / selectAllFiltered() / bindLongPress(cardEl, id) / clearFailed() / refresh() / destroy()",
        "destroy() removes Escape listener, unbinds all bindLongPress card handlers, clears active timers, and cleans up bar DOM."
      ],
      hostSnippet: "const cfg = {};\ncfg.getItems = () => catalog;\ncfg.getFilteredItems = () => filteredList;\ncfg.getPageItems = () => currentPageSlice;\ncfg.getRole = () => 'manager';\ncfg.onBatchRemove = (chosen) => removeFromStore(chosen);\nconst ms = window.MotionLabMultiSelect.create(cfg);"
    },
    getExportCode(p) {
      const roleVal = (p && p.role) === "visitor" ? "visitor" : "manager";
      const hostUndoVal = (p && p.hostUndo) !== "off";
      const langVal = (p && p.lang) === "en" ? "en" : "zh";
      const isEn = langVal === "en";
      const barAria = isEn ? "Batch selection toolbar" : "批量操作工具条";
      const html = `<div class="ms-demo">
  <div class="ms-grid" id="ms-grid"></div>
  <div class="ms-status" id="ms-status" aria-live="polite"></div>
  <div class="ms-bar" id="ms-bar" role="region" aria-label="${barAria}"></div>
</div>`;
      const css = `.ms-demo {
  --ms-bar-bg: #14161a;
  --ms-bar-ink: #f8f9fb;
  --ms-bar-btn-bg: rgba(255, 255, 255, 0.12);
  --ms-bar-btn-hover: rgba(255, 255, 255, 0.20);
  --ms-bar-accent: #93b4ff;
  --ms-bar-danger: #fca5a5;
  --ms-bar-danger-bg: rgba(248, 113, 113, 0.18);
  --ms-bar-border: rgba(255, 255, 255, 0.10);
  --ms-card-bg: #ffffff;
  --ms-card-ink: #14161a;
  --ms-card-muted: #5f6572;
  --ms-card-border: rgba(15, 23, 42, 0.12);
  max-width: 680px;
  font-family: system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
[data-theme="dark"] .ms-demo {
  --ms-bar-bg: #1c212c;
  --ms-bar-ink: #f5f6f8;
  --ms-bar-btn-bg: rgba(255, 255, 255, 0.10);
  --ms-bar-btn-hover: rgba(255, 255, 255, 0.18);
  --ms-bar-border: rgba(255, 255, 255, 0.16);
  --ms-card-bg: #161920;
  --ms-card-ink: #f3f4f6;
  --ms-card-muted: #9ca3af;
  --ms-card-border: rgba(255, 255, 255, 0.14);
}
@media (prefers-color-scheme: dark) {
  .ms-demo {
    --ms-bar-bg: #1c212c;
    --ms-bar-ink: #f5f6f8;
    --ms-bar-btn-bg: rgba(255, 255, 255, 0.10);
    --ms-bar-btn-hover: rgba(255, 255, 255, 0.18);
    --ms-bar-border: rgba(255, 255, 255, 0.16);
    --ms-card-bg: #161920;
    --ms-card-ink: #f3f4f6;
    --ms-card-muted: #9ca3af;
    --ms-card-border: rgba(255, 255, 255, 0.14);
  }
}
.ms-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.ms-card { padding: 12px; border-radius: 10px; border: 1px solid var(--ms-card-border); background: var(--ms-card-bg); color: var(--ms-card-ink); cursor: pointer; font-size: 13px; user-select: none; }
.ms-card.is-sel { border-color: #2257f2; box-shadow: 0 0 0 1.5px #2257f2; }
.ms-card.is-fail { border-color: #c2512d; box-shadow: 0 0 0 1.5px rgba(194, 81, 45, 0.55); }
.ms-status { min-height: 20px; font-size: 12px; color: var(--ms-card-muted); display: flex; align-items: center; gap: 8px; }
.ms-undo-btn { border: 1px solid var(--ms-card-border); background: var(--ms-card-bg); color: var(--ms-card-ink); height: 26px; padding: 0 9px; border-radius: 6px; font: inherit; cursor: pointer; }
.ms-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; padding: 8px 12px; border-radius: 12px; background: var(--ms-bar-bg); color: var(--ms-bar-ink); border: 1px solid var(--ms-bar-border); box-shadow: 0 18px 40px -14px rgba(0, 0, 0, 0.42); font-size: 12.5px; }
.ms-bar-acts { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.ms-bar button { border: 0; background: var(--ms-bar-btn-bg); color: var(--ms-bar-ink); height: 30px; padding: 0 10px; border-radius: 7px; font: inherit; cursor: pointer; }
.ms-bar button:hover:not(:disabled) { background: var(--ms-bar-btn-hover); }
.ms-bar button:disabled { opacity: 0.4; cursor: default; }
.ms-bar button.is-danger { color: var(--ms-bar-danger); background: transparent; }
.ms-bar button.is-danger:hover:not(:disabled) { background: var(--ms-bar-danger-bg); }`;
      const js = `const role = "${roleVal}";
const hostUndo = ${hostUndoVal};
const lang = "${langVal}";
const copy = lang === "en"
  ? { sel: (n, t) => n + " / " + t + " selected (" + role + ")", all: "Select page", remove: "Remove", clr: "Clear", undo: "Undo", undone: "Batch action undone", removed: (ok, fail) => fail ? ("Removed " + ok + "; " + fail + " protected kept") : ("Removed " + ok + " items") }
  : { sel: (n, t) => "已选 " + n + " / " + t + " 项（" + role + "）", all: "全选当前页", remove: "移除", clr: "清空", undo: "撤销", undone: "已撤销刚才的批量操作", removed: (ok, fail) => fail ? ("已移除 " + ok + " 项，" + fail + " 项受保护保留") : ("已移除 " + ok + " 项资源") };
const seed = () => lang === "en"
  ? [{ id: "1", name: "#001 Liquid Tabs (Protected)", protected: true }, { id: "2", name: "#002 Pricing Switch" }, { id: "3", name: "#003 Tabs Reel" }, { id: "4", name: "#004 Ceramic Lamp" }]
  : [{ id: "1", name: "#001 液态标签（受保护）", protected: true }, { id: "2", name: "#002 定价切换" }, { id: "3", name: "#003 滑块动效" }, { id: "4", name: "#004 台灯主图" }];
let items = seed();
let sel = new Set(["1", "2"]);
let failed = new Set();
let anchor = "2";
let undoFn = null;
function setStatus(msg) {
  const s = document.getElementById("ms-status");
  s.textContent = "";
  const span = document.createElement("span");
  span.textContent = msg;
  s.appendChild(span);
  if (undoFn) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ms-undo-btn";
    btn.textContent = copy.undo;
    btn.onclick = () => { const fn = undoFn; undoFn = null; fn(); setStatus(copy.undone); render(); };
    s.appendChild(btn);
  }
}
function render() {
  const g = document.getElementById("ms-grid");
  g.innerHTML = items.map((it) => '<div class="ms-card ' + (sel.has(it.id) ? "is-sel " : "") + (failed.has(it.id) ? "is-fail" : "") + '" data-id="' + it.id + '">' + it.name + "</div>").join("");
  g.querySelectorAll("[data-id]").forEach((el) => el.addEventListener("click", (e) => {
    const id = el.dataset.id;
    failed.delete(id);
    if (e.shiftKey && anchor) {
      const a = items.findIndex((x) => x.id === anchor), b = items.findIndex((x) => x.id === id);
      if (a >= 0 && b >= 0) items.slice(Math.min(a, b), Math.max(a, b) + 1).forEach((x) => sel.add(x.id));
    } else if (sel.has(id)) sel.delete(id); else sel.add(id);
    anchor = id; render();
  }));
  const bar = document.getElementById("ms-bar");
  const removeBtn = role === "manager" ? '<button type="button" class="is-danger" id="ms-rm"' + (sel.size ? "" : " disabled") + ">" + copy.remove + " (" + sel.size + ")</button>" : "";
  bar.innerHTML = '<span>' + copy.sel(sel.size, items.length) + '</span><div class="ms-bar-acts"><button type="button" id="ms-all">' + copy.all + "</button>" + removeBtn + '<button type="button" id="ms-clr">' + copy.clr + "</button></div>";
  document.getElementById("ms-all").onclick = () => { items.forEach((x) => sel.add(x.id)); render(); };
  document.getElementById("ms-clr").onclick = () => { sel.clear(); failed.clear(); render(); };
  const rm = document.getElementById("ms-rm");
  if (rm) rm.onclick = () => {
    const chosen = items.filter((x) => sel.has(x.id));
    const prev = items.map((x) => ({ ...x }));
    const ok = chosen.filter((x) => !x.protected).map((x) => x.id);
    const keepFail = chosen.filter((x) => x.protected).map((x) => x.id);
    items = items.filter((x) => !ok.includes(x.id));
    failed = new Set(keepFail);
    sel = new Set(keepFail);
    undoFn = hostUndo && ok.length > 0 ? () => { items = prev; failed.clear(); } : null;
    setStatus(copy.removed(ok.length, keepFail.length));
    render();
  };
}
render();`;
      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildDemo(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildDemo(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildDemo(container, ctx, { gallery: false, context: true });
    }
  });
})(window);
