/*
 * Motion Lab — Resource Filter (Formal Production Component 21 of 23)
 * Decoupled 3-tier persistent discovery controller:
 *   Tier 1: Primary Search + Live Count
 *   Tier 2: Independent Primary Category Navigation
 *   Tier 3: Auxiliary Facets (Media Type, Scope/License, Sort) + Mobile Sheet + Zero-Results Recovery + URL History Sync
 *
 * Host contract:
 *   window.MotionLabResourceFilter.create(container, config)
 */
(function (global) {
  "use strict";

  const ICON_SEARCH =
    '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="6"/><path d="M13.6 13.6L17.5 17.5"/></svg>';
  const ICON_X =
    '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6"/></svg>';
  const ICON_SLIDERS =
    '<svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 5h14M6 10h8M8.5 15h3"/></svg>';

  const DEFAULT_STRINGS = {
    zh: {
      searchPlaceholder: "搜索资源名称、#编号、标签或用途…",
      searchClear: "清空搜索",
      catAll: "全部",
      catInteractive: "交互组件",
      catMotion: "交互动效",
      catVisual: "视觉素材",
      catAi: "AI 工具",
      mediaLabel: "类型",
      mediaAll: "全部类型",
      mediaImage: "图片",
      mediaVideo: "视频",
      mediaDemo: "交互 Demo",
      mediaSkill: "Skill 文档",
      accessLabel: "范围",
      accessAll: "全部范围",
      accessMit: "MIT 开源",
      accessCc0: "CC0 商用",
      accessFav: "我的收藏",
      sortLabel: "排序",
      sortFeatured: "默认推荐",
      sortUpdated: "最近更新",
      sortCode: "编号升序",
      resultTotal: "共 {n} 项资源",
      resultFiltered: "显示 {shown} / {total} 项",
      clearFilters: "清除筛选",
      mobileFilterBtn: "筛选与排序",
      mobileSheetTitle: "筛选与排序",
      mobileSheetReset: "重置",
      mobileSheetApply: "查看 {n} 项结果",
      chipMedia: "类型：{v}",
      chipAccess: "范围：{v}",
      chipOnlySelected: "仅看已选",
      chipOnlyFailed: "仅看未完成项",
      emptyTitle: "当前筛选条件下暂无匹配资源",
      emptyConflict: "已启用条件：{conds}。",
      emptyRelax: "移除「{label}」可查看 {n} 项",
      emptyClear: "清除全部筛选",
      close: "关闭"
    },
    en: {
      searchPlaceholder: "Search title, #code, tags, or use case…",
      searchClear: "Clear search",
      catAll: "All",
      catInteractive: "Components",
      catMotion: "Motion",
      catVisual: "Visuals",
      catAi: "AI Tools",
      mediaLabel: "Media",
      mediaAll: "All media",
      mediaImage: "Image",
      mediaVideo: "Video",
      mediaDemo: "Live Demo",
      mediaSkill: "Skill Doc",
      accessLabel: "Scope",
      accessAll: "All scopes",
      accessMit: "MIT Open Source",
      accessCc0: "CC0 Studio",
      accessFav: "Saved only",
      sortLabel: "Sort",
      sortFeatured: "Recommended",
      sortUpdated: "Recently updated",
      sortCode: "Code ascending",
      resultTotal: "{n} resources",
      resultFiltered: "Showing {shown} of {total}",
      clearFilters: "Clear filters",
      mobileFilterBtn: "Filter & Sort",
      mobileSheetTitle: "Filter & Sort",
      mobileSheetReset: "Reset",
      mobileSheetApply: "Show {n} results",
      chipMedia: "Media: {v}",
      chipAccess: "Scope: {v}",
      chipOnlySelected: "Selected only",
      chipOnlyFailed: "Failed items only",
      emptyTitle: "No resources match the current filters",
      emptyConflict: "Active criteria: {conds}.",
      emptyRelax: "Remove “{label}” to see {n} items",
      emptyClear: "Clear all filters",
      close: "Close"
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

  function defaultCategories(lang, t) {
    return [
      { key: "all", label: t(lang, "catAll") },
      { key: "interactive", label: t(lang, "catInteractive") },
      { key: "motion", label: t(lang, "catMotion") },
      { key: "visual", label: t(lang, "catVisual") },
      { key: "ai-tool", label: t(lang, "catAi") }
    ];
  }

  function defaultMediaOptions(lang, t) {
    return [
      { key: "all", label: t(lang, "mediaAll") },
      { key: "image", label: t(lang, "mediaImage") },
      { key: "video", label: t(lang, "mediaVideo") },
      { key: "demo", label: t(lang, "mediaDemo") },
      { key: "skill", label: t(lang, "mediaSkill") }
    ];
  }

  function defaultAccessOptions(lang, t) {
    return [
      { key: "all", label: t(lang, "accessAll") },
      { key: "mit", label: t(lang, "accessMit") },
      { key: "cc0", label: t(lang, "accessCc0") },
      { key: "fav", label: t(lang, "accessFav") }
    ];
  }

  function defaultSortOptions(lang, t) {
    return [
      { key: "featured", label: t(lang, "sortFeatured") },
      { key: "updated", label: t(lang, "sortUpdated") },
      { key: "code", label: t(lang, "sortCode") }
    ];
  }

  function create(container, config) {
    if (!container) throw new Error("MotionLabResourceFilter.create requires a container element");
    const cfg = config || {};

    let staticItems = Array.isArray(cfg.items) ? cfg.items.slice() : [];
    const getItems = typeof cfg.getItems === "function" ? cfg.getItems : () => staticItems;
    const getLang = typeof cfg.getLang === "function" ? cfg.getLang : () => cfg.lang || "zh";
    const t = typeof cfg.t === "function" ? cfg.t : defaultFmt;
    const getSelectedIds = typeof cfg.getSelectedIds === "function" ? cfg.getSelectedIds : () => new Set();
    const getFailedIds = typeof cfg.getFailedIds === "function" ? cfg.getFailedIds : () => new Set();
    const customFilterItem = typeof cfg.filterItem === "function" ? cfg.filterItem : null;
    const syncUrlEnabled = cfg.syncUrl !== false;
    let showCounts = cfg.showCounts !== false;
    let compact = Boolean(cfg.compact);

    const emptyEl = cfg.emptyEl || null;
    let sheetWrapEl = cfg.sheetMountEl || null;
    let ownsSheetWrap = false;
    if (!sheetWrapEl) {
      sheetWrapEl = document.createElement("div");
      sheetWrapEl.className = "ml-rf-sheet-wrap";
      sheetWrapEl.hidden = true;
      document.body.appendChild(sheetWrapEl);
      ownsSheetWrap = true;
    }

    const rootEl = document.createElement("div");
    rootEl.className = `ml-rf${compact ? " is-compact" : ""}`;
    container.innerHTML = "";
    container.appendChild(rootEl);

    const state = {
      q: "",
      cat: "all",
      media: "all",
      access: "all",
      sort: "featured",
      onlySelected: false,
      onlyFailed: false,
      sheetOpen: false
    };

    let searchDebounce = null;
    let lastFilterMs = 0;

    function getCatList() {
      const lang = getLang();
      return typeof cfg.getCategories === "function" ? cfg.getCategories(lang) : defaultCategories(lang, t);
    }

    function getMediaList() {
      const lang = getLang();
      return typeof cfg.getMediaOptions === "function" ? cfg.getMediaOptions(lang) : defaultMediaOptions(lang, t);
    }

    function getAccessList() {
      const lang = getLang();
      return typeof cfg.getAccessOptions === "function" ? cfg.getAccessOptions(lang) : defaultAccessOptions(lang, t);
    }

    function getSortList() {
      const lang = getLang();
      return typeof cfg.getSortOptions === "function" ? cfg.getSortOptions(lang) : defaultSortOptions(lang, t);
    }

    function readFromUrl() {
      if (!syncUrlEnabled) return "";
      const sp = new URLSearchParams(window.location.search);
      const validCats = getCatList().map((c) => c.key);
      const validMedias = getMediaList().map((m) => m.key);
      const validAccess = getAccessList().map((a) => a.key);
      const validSorts = getSortList().map((s) => s.key);

      state.q = sp.get("q") || "";
      state.cat = validCats.includes(sp.get("cat")) ? sp.get("cat") : "all";
      state.media = validMedias.includes(sp.get("media")) ? sp.get("media") : "all";
      state.access = validAccess.includes(sp.get("access")) ? sp.get("access") : "all";
      state.sort = validSorts.includes(sp.get("sort")) ? sp.get("sort") : "featured";
      state.onlySelected = sp.get("view") === "selected";
      state.onlyFailed = sp.get("view") === "failed";
      return sp.get("item") || "";
    }

    function syncUrl(mode, overrideItem) {
      if (!syncUrlEnabled) return;
      const sp = new URLSearchParams(window.location.search);
      const setOrDel = (k, v, def) => {
        if (!v || v === def) sp.delete(k);
        else sp.set(k, v);
      };
      setOrDel("q", state.q.trim(), "");
      setOrDel("cat", state.cat, "all");
      setOrDel("media", state.media, "all");
      setOrDel("access", state.access, "all");
      setOrDel("sort", state.sort, "featured");
      if (state.onlyFailed) sp.set("view", "failed");
      else if (state.onlySelected) sp.set("view", "selected");
      else sp.delete("view");

      if (overrideItem !== undefined) {
        if (overrideItem) sp.set("item", overrideItem);
        else sp.delete("item");
      }

      const qs = sp.toString();
      const nextUrl = window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash;
      const curUrl = window.location.pathname + window.location.search + window.location.hash;
      if (nextUrl === curUrl) return;
      try {
        if (mode === "push") window.history.pushState({ mlResourceFilter: true }, "", nextUrl);
        else window.history.replaceState({ mlResourceFilter: true }, "", nextUrl);
      } catch (_) {}
    }

    function buildSearchHaystack(item) {
      if (item._searchHay) return item._searchHay;
      const titleZh = typeof item.title === "string" ? item.title : (item.title && item.title.zh) || "";
      const titleEn = typeof item.title === "object" && item.title ? item.title.en || "" : "";
      const sumZh = typeof item.summary === "string" ? item.summary : (item.summary && item.summary.zh) || "";
      const sumEn = typeof item.summary === "object" && item.summary ? item.summary.en || "" : "";
      item._searchHay = [
        item.code || "",
        item.id || "",
        titleZh,
        titleEn,
        sumZh,
        sumEn,
        item.license || "",
        item.mediaType || "",
        item.category || "",
        ...(item.tags || []),
        ...(item.collections || [])
      ]
        .join(" ")
        .toLowerCase();
      return item._searchHay;
    }

    function matchesState(item, st) {
      if (st.onlyFailed) {
        return getFailedIds().has(item.id);
      }
      if (st.onlySelected) {
        return getSelectedIds().has(item.id);
      }
      if (customFilterItem) {
        return Boolean(customFilterItem(item, st));
      }
      if (st.cat !== "all" && item.category !== st.cat) return false;
      if (st.media !== "all" && item.mediaType !== st.media) return false;
      if (st.access === "mit" && item.licenseKey !== "mit") return false;
      if (st.access === "cc0" && item.licenseKey !== "cc0") return false;
      if (st.access === "fav" && !item.favorite) return false;

      const q = st.q.trim().toLowerCase();
      if (q && !buildSearchHaystack(item).includes(q)) return false;
      return true;
    }

    function applyFilter(items, customState) {
      const st = customState || state;
      const filtered = items.filter((it) => matchesState(it, st));
      filtered.sort((a, b) => {
        if (st.sort === "updated") return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
        if (st.sort === "code") return String(a.code || "").localeCompare(String(b.code || ""), undefined, { numeric: true });
        return (a.featuredRank ?? 9999) - (b.featuredRank ?? 9999);
      });
      return filtered;
    }

    function hasAnyActiveConstraint() {
      return Boolean(
        state.q.trim() ||
          state.cat !== "all" ||
          state.media !== "all" ||
          state.access !== "all" ||
          state.onlySelected ||
          state.onlyFailed
      );
    }

    // Secondary chips ONLY (never duplicates search input text or active category tab)
    function getSecondaryChips() {
      const lang = getLang();
      const mediaMap = Object.fromEntries(getMediaList().map((m) => [m.key, m.label]));
      const accessMap = Object.fromEntries(getAccessList().map((a) => [a.key, a.label]));
      const chips = [];
      if (state.media !== "all") {
        chips.push({ key: "media", label: t(lang, "chipMedia", { v: mediaMap[state.media] || state.media }), shortLabel: mediaMap[state.media] || state.media });
      }
      if (state.access !== "all") {
        chips.push({ key: "access", label: t(lang, "chipAccess", { v: accessMap[state.access] || state.access }), shortLabel: accessMap[state.access] || state.access });
      }
      if (state.onlySelected) {
        chips.push({ key: "onlySelected", label: t(lang, "chipOnlySelected"), shortLabel: t(lang, "chipOnlySelected") });
      }
      if (state.onlyFailed) {
        chips.push({ key: "onlyFailed", label: t(lang, "chipOnlyFailed"), shortLabel: t(lang, "chipOnlyFailed") });
      }
      return chips;
    }

    // Full constraints list for zero-results conflict explanation
    function getAllConstraintsForEmpty() {
      const lang = getLang();
      const catMap = Object.fromEntries(getCatList().map((c) => [c.key, c.label]));
      const list = [];
      if (state.q.trim()) list.push({ key: "q", label: `「${state.q.trim()}」`, shortLabel: state.q.trim() });
      if (state.cat !== "all") list.push({ key: "cat", label: catMap[state.cat] || state.cat, shortLabel: catMap[state.cat] || state.cat });
      getSecondaryChips().forEach((c) => list.push(c));
      return list;
    }

    function countMobileAuxActive() {
      let n = 0;
      if (state.media !== "all") n += 1;
      if (state.access !== "all") n += 1;
      if (state.sort !== "featured") n += 1;
      return n;
    }

    function clearSingleConstraint(key) {
      if (key === "q") state.q = "";
      else if (key === "cat") state.cat = "all";
      else if (key === "media") state.media = "all";
      else if (key === "access") state.access = "all";
      else if (key === "onlySelected") state.onlySelected = false;
      else if (key === "onlyFailed") state.onlyFailed = false;
      notify("push");
    }

    function clearAll(pushHistory = true) {
      state.q = "";
      state.cat = "all";
      state.media = "all";
      state.access = "all";
      state.onlySelected = false;
      state.onlyFailed = false;
      notify(pushHistory ? "push" : "replace");
    }

    function renderBar(visibleCount, totalCount) {
      const lang = getLang();
      const allItems = getItems();
      const cats = getCatList();
      const medias = getMediaList();
      const accesses = getAccessList();
      const sorts = getSortList();
      const chips = getSecondaryChips();
      const anyActive = hasAnyActiveConstraint();
      const auxActiveCount = countMobileAuxActive();

      // Count per category in single O(N) pass for 500-item speed
      const catCounts = {};
      cats.forEach((c) => { catCounts[c.key] = 0; });
      const failedSet = state.onlyFailed ? getFailedIds() : null;
      const selectedSet = state.onlySelected ? getSelectedIds() : null;
      const baseTrial = { ...state, cat: "all" };
      for (let i = 0; i < allItems.length; i++) {
        const it = allItems[i];
        if (failedSet) {
          if (!failedSet.has(it.id)) continue;
        } else if (selectedSet) {
          if (!selectedSet.has(it.id)) continue;
        } else if (!matchesState(it, baseTrial)) {
          continue;
        }
        catCounts.all = (catCounts.all || 0) + 1;
        if (it.category && catCounts[it.category] !== undefined) {
          catCounts[it.category] += 1;
        }
      }

      const prevInp = rootEl.querySelector("[data-rf-search]");
      const wasFocused = prevInp && document.activeElement === prevInp;
      const selStart = wasFocused ? prevInp.selectionStart : null;
      const selEnd = wasFocused ? prevInp.selectionEnd : null;

      rootEl.className = `ml-rf${compact ? " is-compact" : ""}`;
      rootEl.innerHTML = `
        <div class="ml-rf-primary-row">
          <div class="ml-rf-search-wrap">
            <span class="ml-rf-search-ico">${ICON_SEARCH}</span>
            <input
              type="search"
              class="ml-rf-search-input"
              data-rf-search
              value="${esc(state.q)}"
              placeholder="${esc(t(lang, "searchPlaceholder"))}"
              aria-label="${esc(t(lang, "searchPlaceholder"))}"
              autocomplete="off"
              spellcheck="false"
            />
            <button type="button" class="ml-rf-search-clear" data-rf-clear-q aria-label="${esc(t(lang, "searchClear"))}" ${state.q ? "" : "hidden"}>${ICON_X}</button>
          </div>

          <div class="ml-rf-count-wrap" aria-live="polite" data-rf-count>
            <span>${esc(
              anyActive
                ? t(lang, "resultFiltered", { shown: visibleCount, total: totalCount })
                : t(lang, "resultTotal", { n: totalCount })
            )}</span>
            ${anyActive ? `<button type="button" class="ml-rf-clear-inline" data-rf-clear-all>${esc(t(lang, "clearFilters"))}</button>` : ""}
          </div>
        </div>

        <div class="ml-rf-nav-row">
          <div class="ml-rf-cats" role="tablist" aria-label="${esc(t(lang, "catAll"))}">
            ${cats
              .map(
                (c) => `
              <button
                type="button"
                role="tab"
                class="ml-rf-cat ${state.cat === c.key && !state.onlySelected && !state.onlyFailed ? "is-active" : ""}"
                aria-selected="${state.cat === c.key && !state.onlySelected && !state.onlyFailed}"
                data-rf-cat="${esc(c.key)}"
              >
                <span>${esc(c.label)}</span>
                ${showCounts ? `<span class="ml-rf-cat-num">${catCounts[c.key] || 0}</span>` : ""}
              </button>`
              )
              .join("")}
          </div>
        </div>

        <div class="ml-rf-aux-row">
          <div class="ml-rf-aux-group">
            <div class="ml-rf-pills" role="group" aria-label="${esc(t(lang, "mediaLabel"))}">
              ${medias
                .map(
                  (m) => `
                <button
                  type="button"
                  class="ml-rf-pill ${state.media === m.key ? "is-active" : ""}"
                  aria-pressed="${state.media === m.key}"
                  data-rf-media="${esc(m.key)}"
                >${esc(m.label)}</button>`
                )
                .join("")}
            </div>

            <label class="ml-rf-field">
              <span>${esc(t(lang, "accessLabel"))}</span>
              <select class="ml-rf-select" data-rf-access aria-label="${esc(t(lang, "accessLabel"))}">
                ${accesses
                  .map((a) => `<option value="${esc(a.key)}" ${state.access === a.key ? "selected" : ""}>${esc(a.label)}</option>`)
                  .join("")}
              </select>
            </label>

            <label class="ml-rf-field">
              <span>${esc(t(lang, "sortLabel"))}</span>
              <select class="ml-rf-select" data-rf-sort aria-label="${esc(t(lang, "sortLabel"))}">
                ${sorts
                  .map((s) => `<option value="${esc(s.key)}" ${state.sort === s.key ? "selected" : ""}>${esc(s.label)}</option>`)
                  .join("")}
              </select>
            </label>
          </div>

          <button type="button" class="ml-rf-mobile-btn" data-rf-open-sheet>
            ${ICON_SLIDERS}
            <span>${esc(t(lang, "mobileFilterBtn"))}${auxActiveCount > 0 ? ` (${auxActiveCount})` : ""}</span>
          </button>

          <div class="ml-rf-chips" data-rf-chips ${chips.length ? "" : "hidden"}>
            ${chips
              .map(
                (ch) => `
              <button type="button" class="ml-rf-chip" data-rf-remove-chip="${esc(ch.key)}">
                <span>${esc(ch.label)}</span>
                <span class="ml-rf-chip-x">${ICON_X}</span>
              </button>`
              )
              .join("")}
          </div>
        </div>
      `;

      const inp = rootEl.querySelector("[data-rf-search]");
      if (inp) {
        if (wasFocused) {
          inp.focus({ preventScroll: true });
          if (selStart !== null) inp.setSelectionRange(selStart, selEnd);
        }
        inp.addEventListener("input", () => {
          state.onlySelected = false;
          state.onlyFailed = false;
          state.q = inp.value;
          clearTimeout(searchDebounce);
          notify("replace");
          searchDebounce = setTimeout(() => syncUrl("replace"), 260);
        });
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && state.q) {
            e.preventDefault();
            state.q = "";
            notify("push");
          } else if (e.key === "Enter") {
            syncUrl("push");
          }
        });
      }

      rootEl.querySelector("[data-rf-clear-q]")?.addEventListener("click", () => {
        state.q = "";
        notify("push");
        rootEl.querySelector("[data-rf-search]")?.focus();
      });

      rootEl.querySelectorAll("[data-rf-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.onlySelected = false;
          state.onlyFailed = false;
          state.cat = btn.getAttribute("data-rf-cat") || "all";
          notify("push");
        });
      });

      rootEl.querySelectorAll("[data-rf-media]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.onlySelected = false;
          state.onlyFailed = false;
          state.media = btn.getAttribute("data-rf-media") || "all";
          notify("push");
        });
      });

      rootEl.querySelector("[data-rf-access]")?.addEventListener("change", (e) => {
        state.onlySelected = false;
        state.onlyFailed = false;
        state.access = e.target.value || "all";
        notify("push");
      });

      rootEl.querySelector("[data-rf-sort]")?.addEventListener("change", (e) => {
        state.sort = e.target.value || "featured";
        notify("push");
      });

      rootEl.querySelectorAll("[data-rf-remove-chip]").forEach((btn) => {
        btn.addEventListener("click", () => clearSingleConstraint(btn.getAttribute("data-rf-remove-chip")));
      });

      rootEl.querySelector("[data-rf-clear-all]")?.addEventListener("click", () => clearAll(true));

      rootEl.querySelector("[data-rf-open-sheet]")?.addEventListener("click", () => {
        if (typeof cfg.onOpenSheet === "function") cfg.onOpenSheet();
        state.sheetOpen = true;
        renderSheet(visibleCount);
      });

      if (state.sheetOpen) renderSheet(visibleCount);
    }

    function renderEmpty(visibleCount) {
      if (!emptyEl) return;
      if (visibleCount > 0) {
        emptyEl.hidden = true;
        emptyEl.innerHTML = "";
        return;
      }

      const lang = getLang();
      const allItems = getItems();
      const activeConstraints = getAllConstraintsForEmpty();

      let bestRelax = null;
      activeConstraints.forEach((ch) => {
        const trial = { ...state };
        if (ch.key === "q") trial.q = "";
        else if (ch.key === "cat") trial.cat = "all";
        else if (ch.key === "media") trial.media = "all";
        else if (ch.key === "access") trial.access = "all";
        else if (ch.key === "onlySelected") trial.onlySelected = false;
        else if (ch.key === "onlyFailed") trial.onlyFailed = false;
        const count = applyFilter(allItems, trial).length;
        if (count > 0 && (!bestRelax || count > bestRelax.count)) {
          bestRelax = { key: ch.key, label: ch.shortLabel, count };
        }
      });

      const condText = activeConstraints.map((c) => c.label).join(" · ");
      emptyEl.hidden = false;
      emptyEl.innerHTML = `
        <div class="ml-rf-empty" role="status">
          <h2 class="ml-rf-empty-title">${esc(t(lang, "emptyTitle"))}</h2>
          ${condText ? `<p class="ml-rf-empty-desc">${esc(t(lang, "emptyConflict", { conds: condText }))}</p>` : ""}
          <div class="ml-rf-empty-actions">
            ${
              bestRelax
                ? `<button type="button" class="ml-rf-action-btn is-primary" data-rf-relax="${esc(bestRelax.key)}">${esc(
                    t(lang, "emptyRelax", { label: bestRelax.label, n: bestRelax.count })
                  )}</button>`
                : ""
            }
            <button type="button" class="ml-rf-action-btn ${bestRelax ? "" : "is-primary"}" data-rf-empty-clear>${esc(t(lang, "emptyClear"))}</button>
          </div>
        </div>
      `;

      emptyEl.querySelector("[data-rf-relax]")?.addEventListener("click", (e) => {
        clearSingleConstraint(e.currentTarget.getAttribute("data-rf-relax"));
      });
      emptyEl.querySelector("[data-rf-empty-clear]")?.addEventListener("click", () => clearAll(true));
    }

    function renderSheet(visibleCount) {
      if (!sheetWrapEl) return;
      if (!state.sheetOpen) {
        sheetWrapEl.hidden = true;
        sheetWrapEl.innerHTML = "";
        return;
      }

      const lang = getLang();
      const medias = getMediaList();
      const accesses = getAccessList();
      const sorts = getSortList();

      sheetWrapEl.hidden = false;
      sheetWrapEl.innerHTML = `
        <div class="ml-rf-sheet-backdrop" data-rf-sheet-bg>
          <div class="ml-rf-sheet" role="dialog" aria-modal="true" aria-label="${esc(t(lang, "mobileSheetTitle"))}">
            <div class="ml-rf-sheet-head">
              <h2 class="ml-rf-sheet-title">${esc(t(lang, "mobileSheetTitle"))}</h2>
              <button type="button" class="ml-rf-sheet-close" data-rf-sheet-close aria-label="${esc(t(lang, "close"))}">${ICON_X}</button>
            </div>
            <div class="ml-rf-sheet-body">
              <div>
                <div class="ml-rf-sheet-label">${esc(t(lang, "mediaLabel"))}</div>
                <div class="ml-rf-sheet-pills">
                  ${medias
                    .map(
                      (m) =>
                        `<button type="button" class="ml-rf-sheet-pill ${state.media === m.key ? "is-active" : ""}" data-sheet-media="${esc(m.key)}">${esc(m.label)}</button>`
                    )
                    .join("")}
                </div>
              </div>
              <div>
                <div class="ml-rf-sheet-label">${esc(t(lang, "accessLabel"))}</div>
                <div class="ml-rf-sheet-pills">
                  ${accesses
                    .map(
                      (a) =>
                        `<button type="button" class="ml-rf-sheet-pill ${state.access === a.key ? "is-active" : ""}" data-sheet-access="${esc(a.key)}">${esc(a.label)}</button>`
                    )
                    .join("")}
                </div>
              </div>
              <div>
                <div class="ml-rf-sheet-label">${esc(t(lang, "sortLabel"))}</div>
                <div class="ml-rf-sheet-pills">
                  ${sorts
                    .map(
                      (s) =>
                        `<button type="button" class="ml-rf-sheet-pill ${state.sort === s.key ? "is-active" : ""}" data-sheet-sort="${esc(s.key)}">${esc(s.label)}</button>`
                    )
                    .join("")}
                </div>
              </div>
            </div>
            <div class="ml-rf-sheet-foot">
              <button type="button" class="ml-rf-action-btn" data-rf-sheet-reset>${esc(t(lang, "mobileSheetReset"))}</button>
              <button type="button" class="ml-rf-action-btn is-primary" data-rf-sheet-apply>${esc(
                t(lang, "mobileSheetApply", { n: visibleCount })
              )}</button>
            </div>
          </div>
        </div>
      `;

      const close = () => {
        state.sheetOpen = false;
        renderSheet(visibleCount);
      };

      sheetWrapEl.querySelector("[data-rf-sheet-bg]")?.addEventListener("click", (e) => {
        if (e.target === e.currentTarget) close();
      });
      sheetWrapEl.querySelector("[data-rf-sheet-close]")?.addEventListener("click", close);
      sheetWrapEl.querySelector("[data-rf-sheet-apply]")?.addEventListener("click", close);
      sheetWrapEl.querySelector("[data-rf-sheet-reset]")?.addEventListener("click", () => {
        state.media = "all";
        state.access = "all";
        state.sort = "featured";
        notify("push");
      });

      sheetWrapEl.querySelectorAll("[data-sheet-media]").forEach((b) => {
        b.addEventListener("click", () => {
          state.onlySelected = false;
          state.onlyFailed = false;
          state.media = b.getAttribute("data-sheet-media") || "all";
          notify("push");
        });
      });
      sheetWrapEl.querySelectorAll("[data-sheet-access]").forEach((b) => {
        b.addEventListener("click", () => {
          state.onlySelected = false;
          state.onlyFailed = false;
          state.access = b.getAttribute("data-sheet-access") || "all";
          notify("push");
        });
      });
      sheetWrapEl.querySelectorAll("[data-sheet-sort]").forEach((b) => {
        b.addEventListener("click", () => {
          state.sort = b.getAttribute("data-sheet-sort") || "featured";
          notify("push");
        });
      });
    }

    function notify(urlMode) {
      const t0 = performance.now();
      if (urlMode) syncUrl(urlMode);
      const allItems = getItems();
      const visible = applyFilter(allItems);
      lastFilterMs = Math.max(0.1, Number((performance.now() - t0).toFixed(1)));
      renderBar(visible.length, allItems.length);
      renderEmpty(visible.length);
      if (typeof cfg.onChange === "function") cfg.onChange(visible, { ...state, filterMs: lastFilterMs });
      return visible;
    }

    function onPopState() {
      const itemId = readFromUrl();
      notify(null);
      if (typeof cfg.onUrlItemChange === "function") cfg.onUrlItemChange(itemId);
    }

    function onKeyDown(e) {
      if (e.key === "Escape" && state.sheetOpen) {
        e.preventDefault();
        state.sheetOpen = false;
        renderSheet(0);
      }
    }

    if (syncUrlEnabled) window.addEventListener("popstate", onPopState);
    document.addEventListener("keydown", onKeyDown);

    const initialItemId = readFromUrl();

    return {
      getState: () => ({ ...state, filterMs: lastFilterMs }),
      isSheetOpen: () => Boolean(state.sheetOpen),
      getInitialItemId: () => initialItemId,
      getVisibleItems: () => applyFilter(getItems()),
      setItems(next) {
        staticItems = Array.isArray(next) ? next.slice() : [];
        return notify(null);
      },
      setOptions(patch) {
        if (patch && patch.showCounts !== undefined) showCounts = Boolean(patch.showCounts);
        if (patch && patch.compact !== undefined) compact = Boolean(patch.compact);
        return notify(null);
      },
      refresh: () => notify(null),
      setFilter(patch, push = true) {
        Object.assign(state, patch || {});
        return notify(push ? "push" : "replace");
      },
      clearAll,
      syncItemParam(itemId, push = true) {
        syncUrl(push ? "push" : "replace", itemId || "");
      },
      focusSearch() {
        rootEl.querySelector("[data-rf-search]")?.focus();
      },
      destroy() {
        clearTimeout(searchDebounce);
        if (syncUrlEnabled) window.removeEventListener("popstate", onPopState);
        document.removeEventListener("keydown", onKeyDown);
        if (ownsSheetWrap && sheetWrapEl && sheetWrapEl.parentNode) {
          sheetWrapEl.parentNode.removeChild(sheetWrapEl);
        }
        container.innerHTML = "";
      }
    };
  }

  global.MotionLabResourceFilter = { create };

  /* ==========================================================================
   * MOTION LAB FORMAL COMPONENT REGISTRY ENTRY (21 of 23)
   * ========================================================================== */
  const reg = global.MotionLabComponents;
  if (!reg) return;

  const SAMPLE_ITEMS = [
    { id: "rf-1", code: "#001", category: "interactive", mediaType: "demo", license: "MIT", licenseKey: "mit", updatedAt: "2026-12-03", featuredRank: 1, favorite: true, title: { zh: "液态圆角拖拽标签页", en: "Liquid Fillet Tabs" }, summary: { zh: "反向圆角桥接与弹簧阻尼标签页", en: "Inverse fillet tabs with spring physics" }, tags: ["弹簧", "标签页", "tabs"] },
    { id: "rf-2", code: "#002", category: "interactive", mediaType: "demo", license: "MIT", licenseKey: "mit", updatedAt: "2026-12-04", featuredRank: 2, favorite: false, title: { zh: "定价页月付/年付切换器", en: "Pricing Billing Switcher" }, summary: { zh: "无边框排版与精确年付折扣", en: "Editorial pricing billing toggle" }, tags: ["定价页", "SaaS", "pricing"] },
    { id: "rf-3", code: "#003", category: "motion", mediaType: "video", license: "MIT", licenseKey: "mit", updatedAt: "2026-12-04", featuredRank: 3, favorite: true, title: { zh: "测量滑块标签动效实录", en: "Measured Sliding Tabs Reel" }, summary: { zh: "动态测量宽度的弹簧滑块实录", en: "Width-measured tab slider study" }, tags: ["弹簧", "动效实录", "video"] },
    { id: "rf-4", code: "#004", category: "visual", mediaType: "image", license: "CC0", licenseKey: "cc0", updatedAt: "2026-12-02", featuredRank: 4, favorite: false, title: { zh: "哑光陶瓷台灯棚拍主图", en: "Ceramic Lamp Studio Shot" }, summary: { zh: "高清晰棚拍静物参考图", en: "Studio ceramic lamp photography" }, tags: ["棚拍", "静物", "lamp"] },
    { id: "rf-5", code: "#005", category: "ai-tool", mediaType: "skill", license: "MIT", licenseKey: "mit", updatedAt: "2026-12-01", featuredRank: 5, favorite: true, title: { zh: "电商详情页 UX 拆解技能包", en: "E-commerce PDP Audit Skill" }, summary: { zh: "面向 AI 编程助手的结构化核查技能", en: "Structured Agent Skill for PDP audits" }, tags: ["AI 工具", "Agent Skill", "UX"] },
    { id: "rf-6", code: "#006", category: "motion", mediaType: "video", license: "CC0", licenseKey: "cc0", updatedAt: "2026-11-29", featuredRank: 6, favorite: false, title: { zh: "空间弧线飞入动效拆解", en: "Spatial Bezier Arc Handoff" }, summary: { zh: "二次贝塞尔空间飞入 GPU 路径", en: "Quadratic Bezier spatial handoff" }, tags: ["弧线", "动效", "bezier"] }
  ];

  function buildDemoWorkbench(container, ctx, opts) {
    const isContext = Boolean(opts && opts.context);
    let lang = (ctx.params && ctx.params.lang) || "zh";
    let showCounts = (ctx.params && ctx.params.showCounts) !== "off";
    let compact = (ctx.params && ctx.params.density) === "compact" || Boolean(opts && opts.gallery);

    const shell = document.createElement("div");
    shell.className = "ml-rf-demo-shell";
    shell.innerHTML = `
      <div data-rf-mount></div>
      <div class="ml-rf-demo-grid" data-rf-grid></div>
      <div data-rf-empty hidden></div>
    `;
    container.innerHTML = "";
    container.appendChild(shell);

    const gridEl = shell.querySelector("[data-rf-grid]");
    const emptyEl = shell.querySelector("[data-rf-empty]");
    let latestCount = SAMPLE_ITEMS.length;

    function renderCards(list) {
      latestCount = list.length;
      gridEl.hidden = list.length === 0;
      gridEl.innerHTML = list
        .slice(0, opts && opts.gallery ? 3 : 6)
        .map(
          (it) => `
        <div class="ml-rf-demo-card">
          <div class="ml-rf-demo-card-title">${esc(it.title[lang] || it.title.zh)}</div>
          <div class="ml-rf-demo-card-meta">${esc(it.code)} · ${esc(it.mediaType)} · ${esc(it.license)}</div>
        </div>`
        )
        .join("");
    }

    const inst = create(shell.querySelector("[data-rf-mount]"), {
      items: SAMPLE_ITEMS,
      emptyEl,
      syncUrl: false,
      showCounts,
      compact,
      getLang: () => lang,
      onChange: (filtered, st) => {
        renderCards(filtered);
        if (ctx.emitState) {
          ctx.emitState(`${filtered.length}/${SAMPLE_ITEMS.length} · cat=${st.cat} · media=${st.media}`);
        }
      }
    });

    if (isContext) {
      inst.setFilter({ access: "mit" }, false);
    } else {
      inst.refresh();
    }

    return {
      getStateSummary: () => `${latestCount}/${SAMPLE_ITEMS.length} items (${lang})`,
      setParam(key, val) {
        if (key === "lang") {
          lang = val === "en" ? "en" : "zh";
          inst.refresh();
        } else if (key === "showCounts") {
          showCounts = val !== "off";
          inst.setOptions({ showCounts });
        } else if (key === "density") {
          compact = val === "compact";
          inst.setOptions({ compact });
        }
      },
      reset() {
        lang = "zh";
        showCounts = true;
        compact = Boolean(opts && opts.gallery);
        inst.setOptions({ showCounts, compact });
        inst.clearAll(false);
      },
      destroy() {
        inst.destroy();
      }
    };
  }

  reg.register({
    id: "resource-filter",
    title: "Resource Filter",
    category: "Navigation",
    version: "2.3.0",
    sourceFile: "assets/js/components/resource-filter.js",
    tagline: "Persistent 3-tier resource discovery bar separating primary search, consistent category navigation, and auxiliary facets with URL history restoration, zero-results relaxation, and mobile bottom filter sheet.",
    triggers: "Search Input · Category Tabs · Media Pills · License/Sort Select · Active Chips · Zero-Results Relax · URL Back/Forward · Mobile Sheet",
    tokens: "--ml-color-surface; --ml-color-surface-subtle; --ml-color-border; --ml-color-border-strong; --ml-color-text; --ml-color-text-muted; --ml-color-accent; --ml-r-8; --ml-r-12; --ml-r-full; --ml-dur-quick;",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      {
        key: "density",
        label: "Density",
        type: "select",
        value: "default",
        options: [
          { value: "default", label: "Default Editorial" },
          { value: "compact", label: "Compact Toolbar" }
        ]
      },
      {
        key: "showCounts",
        label: "Category Counts",
        type: "select",
        value: "on",
        options: [
          { value: "on", label: "Show Live Counts" },
          { value: "off", label: "Hide Counts" }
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
        "3-tier visual hierarchy: Primary Search + Live Count -> Dedicated Category Tab Strip -> Auxiliary Facet Row",
        "Zero duplicate filter chips (search input and active category tab hold their own clear state; chips surface secondary constraints only)",
        "Single-constraint conflict analyzer computing the highest-yield zero-results recovery button",
        "Mobile-first search + category header with deferred bottom sheet showing live matching count CTA"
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
        "--ml-r-8",
        "--ml-r-12",
        "--ml-r-full",
        "--ml-dur-quick"
      ],
      localTokens: [
        "Zero new global tokens; uses --uiw-cta-bg and --uiw-cta-ink for active mobile sheet pills and recovery CTA"
      ],
      runtimeDependencies: [
        "Zero external dependencies (Vanilla JS + URLSearchParams + History API popstate)"
      ]
    },
    designNotes: {
      problem: "Single-row category tabs break down once resource libraries mix components, videos, images, and AI skills; jamming search, tabs, and 5 dropdowns on one line blurs hierarchy, while repeating the typed search query in a chip row below wastes vertical space.",
      states: [
        "Default Browse — Prominent search field with total resource count, dedicated underline category navigation, and quiet auxiliary media/scope/sort strip.",
        "Active Multi-Facet Narrowing — Category counts update in a single O(N) pass, secondary constraints appear as removable chips without duplicating the search field, and URL query params stay shareable and history-restorable.",
        "Zero-Results Conflict Recovery — Identifies active conflicting constraints and surfaces a one-click relaxation CTA pointing to the highest-yield fallback.",
        "Mobile Filter Sheet — Keeps search and scrollable category navigation upfront at 390px while deferring low-frequency media/scope/sort controls into a bottom sheet with live result count."
      ],
      motionPrinciple: "Restrained 140–150ms transitions on focus rings, tab underlines, and segmented facet pills without noisy bounce; honors prefers-reduced-motion.",
      useWhen: [
        "Public resource catalogs, design asset libraries, component directories, and inspiration indexes where visitors browse continuously and combine search with multi-facet filters."
      ],
      avoidWhen: [
        "Instant one-shot navigation or keyboard action launching — use Command Palette (Cmd/Ctrl+K) instead."
      ],
      decisions: [
        "Separated search discovery, primary category browsing, and secondary filtering into three distinct quiet bands rather than wrapping all controls inside a heavy filter card.",
        "Removed redundant search-query chips so users clear text inside the search input and clear secondary filters via chips or one inline Clear Filters trigger.",
        "Added O(N) single-pass category counting and cached lowercase haystacks so filtering 500+ items stays under 10ms without lag.",
        "Isolated cross-filter inspection views (onlySelected / onlyFailed) so multi-select hosts can inspect out-of-filter items without losing prior filter criteria."
      ],
      accessibility: [
        "ARIA tablist/tab semantics on categories, aria-live polite result counter, aria-pressed on media toggles, dialog/aria-modal on mobile filter sheet, and Escape dismissal."
      ]
    },
    integrationGuide: {
      summary: "Mount a reusable multi-facet resource filter via window.MotionLabResourceFilter.create(container, config). Pass external items or a getItems() callback, optional custom filterItem(item, state), and listen to onChange(filteredItems, state).",
      configSchema: [
        "items (array) or getItems (fn returning array)",
        "emptyEl (Element) / sheetMountEl (Element, optional)",
        "syncUrl (boolean, default true) / showCounts (boolean, default true) / compact (boolean)",
        "getLang (fn) / t (fn) / getCategories (fn) / getMediaOptions (fn) / getAccessOptions (fn) / getSortOptions (fn)",
        "filterItem (optional custom predicate) / getSelectedIds (fn) / getFailedIds (fn)"
      ],
      events: [
        "onChange(filteredItems, stateSnapshot) — fires on every search, facet, sort, or popstate change",
        "onUrlItemChange(itemId) — fires on browser Back/Forward when ?item= query parameter changes",
        "onOpenSheet() — fires when mobile filter sheet opens so host can dismiss overlapping toasts"
      ],
      lifecycle: [
        "Instance methods: getState() / getVisibleItems() / isSheetOpen() / setItems(list) / setOptions(patch) / setFilter(patch, push) / clearAll(push) / syncItemParam(id, push) / refresh() / focusSearch() / destroy()",
        "destroy() removes popstate and keydown listeners, cleans up owned mobile sheet container, and clears mount DOM."
      ],
      hostSnippet: "const cfg = {};\ncfg.getItems = () => catalog;\ncfg.emptyEl = document.getElementById('empty-state');\ncfg.syncUrl = true;\ncfg.onChange = (filtered, state) => renderGrid(filtered, state);\nconst filter = window.MotionLabResourceFilter.create(document.getElementById('filter-bar'), cfg);"
    },
    getExportCode(p) {
      const compactVal = (p && p.density) === "compact";
      const showCounts = !(p && p.showCounts === "off");
      const lang = (p && p.lang) === "en" ? "en" : "zh";
      const isEn = lang === "en";
      const html = `<section class="rf-standalone" id="rf-standalone" data-lang="${lang}" data-show-counts="${showCounts}">
  <div class="rf-row">
    <input type="search" id="rf-q" class="rf-input" placeholder="${isEn ? "Search resource title, #code, or tag…" : "搜索资源标题、#编号或标签…"}" aria-label="${isEn ? "Search resources" : "搜索资源"}" />
    <span id="rf-count" class="rf-count" aria-live="polite"></span>
  </div>
  <div class="rf-tabs" id="rf-cats" role="tablist"></div>
  <div class="rf-aux" id="rf-media"></div>
  <div class="rf-list" id="rf-list"></div>
</section>`;
      const css = `.rf-standalone { max-width: 720px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 12px; color: #14171f; }
.rf-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.rf-input { flex: 1 1 280px; height: ${compactVal ? 36 : 40}px; padding: 0 12px; border-radius: 10px; border: 1px solid rgba(15,23,42,0.16); font: inherit; font-size: 13.5px; }
.rf-count { font-size: 12.5px; color: #646c7b; font-variant-numeric: tabular-nums; }
.rf-tabs { display: flex; gap: 6px; border-bottom: 1px solid rgba(15,23,42,0.09); flex-wrap: wrap; }
.rf-tab { display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; padding: 8px 10px; font: inherit; font-size: 13px; color: #646c7b; cursor: pointer; border-bottom: 2px solid transparent; }
.rf-tab.is-active { color: #14171f; font-weight: 600; border-bottom-color: #14171f; }
.rf-tab-cnt { font-size: 11px; color: #646c7b; font-variant-numeric: tabular-nums; }
.rf-aux { display: flex; gap: 6px; flex-wrap: wrap; }
.rf-pill { border: 1px solid rgba(15,23,42,0.12); background: #fff; border-radius: 8px; padding: 5px 10px; font: inherit; font-size: 12px; cursor: pointer; }
.rf-pill.is-active { background: #14171f; color: #fff; border-color: #14171f; }
.rf-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; }
.rf-card { padding: 12px; border: 1px solid rgba(15,23,42,0.09); border-radius: 10px; background: #fff; font-size: 13px; }`;
      const js = `const SHOW_COUNTS = ${showCounts};
const LANG = "${lang}";
const items = [
  { id: "1", code: "#001", cat: "interactive", media: "demo", title: LANG === "en" ? "Liquid Pill Sliding Tabs" : "液态圆角拖拽标签页" },
  { id: "2", code: "#002", cat: "motion", media: "video", title: LANG === "en" ? "Measured Pill Motion Study" : "测量滑块标签动效实录" },
  { id: "3", code: "#003", cat: "visual", media: "image", title: LANG === "en" ? "Matte Ceramic Lamp Studio Plate" : "哑光陶瓷台灯棚拍主图" },
  { id: "4", code: "#004", cat: "ai-tool", media: "skill", title: LANG === "en" ? "E-Commerce PDP UX Audit Skill" : "电商详情页 UX 拆解技能包" }
];
const state = { q: "", cat: "all", media: "all" };
const cats = LANG === "en"
  ? [["all", "All"], ["interactive", "Components"], ["motion", "Motion"], ["visual", "Visuals"], ["ai-tool", "AI Tools"]]
  : [["all", "全部"], ["interactive", "交互组件"], ["motion", "交互动效"], ["visual", "视觉素材"], ["ai-tool", "AI 工具"]];
const medias = LANG === "en"
  ? [["all", "All Media"], ["image", "Image"], ["video", "Video"], ["demo", "Live Demo"], ["skill", "Skill"]]
  : [["all", "全部类型"], ["image", "图片"], ["video", "视频"], ["demo", "交互 Demo"], ["skill", "Skill"]];
function matchesBase(it, q) {
  return (state.media === "all" || it.media === state.media) && (!q || (it.code + " " + it.title).toLowerCase().includes(q));
}
function render() {
  const q = state.q.trim().toLowerCase();
  const baseList = items.filter((it) => matchesBase(it, q));
  const counts = { all: baseList.length };
  baseList.forEach((it) => { counts[it.cat] = (counts[it.cat] || 0) + 1; });
  const list = baseList.filter((it) => state.cat === "all" || it.cat === state.cat);
  document.getElementById("rf-count").textContent = LANG === "en"
    ? "Showing " + list.length + " / " + items.length + " items"
    : "显示 " + list.length + " / " + items.length + " 项";
  document.getElementById("rf-cats").innerHTML = cats.map(([k, l]) => {
    const cntHtml = SHOW_COUNTS ? '<span class="rf-tab-cnt">' + (counts[k] || 0) + "</span>" : "";
    return '<button type="button" class="rf-tab ' + (state.cat === k ? "is-active" : "") + '" role="tab" aria-selected="' + (state.cat === k) + '" data-c="' + k + '">' + l + cntHtml + "</button>";
  }).join("");
  document.getElementById("rf-media").innerHTML = medias.map(([k, l]) => '<button type="button" class="rf-pill ' + (state.media === k ? "is-active" : "") + '" aria-pressed="' + (state.media === k) + '" data-m="' + k + '">' + l + "</button>").join("");
  const emptyText = LANG === "en" ? "No matching resources" : "暂无匹配资源";
  document.getElementById("rf-list").innerHTML = list.length ? list.map((it) => '<div class="rf-card"><strong>' + it.title + '</strong><div style="color:#646c7b;font-size:12px;margin-top:4px">' + it.code + " · " + it.media + "</div></div>").join("") : '<div style="font-size:13px;color:#646c7b">' + emptyText + "</div>";
  document.querySelectorAll("[data-c]").forEach((b) => b.addEventListener("click", () => { state.cat = b.dataset.c; render(); }));
  document.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { state.media = b.dataset.m; render(); }));
}
document.getElementById("rf-q").addEventListener("input", (e) => { state.q = e.target.value; render(); });
render();`;
      return { html, css, js };
    },
    mountGallery(container, ctx) {
      return buildDemoWorkbench(container, ctx, { gallery: true });
    },
    mount(container, ctx) {
      return buildDemoWorkbench(container, ctx, { gallery: false });
    },
    mountContext(container, ctx) {
      return buildDemoWorkbench(container, ctx, { context: true });
    }
  });
})(window);
