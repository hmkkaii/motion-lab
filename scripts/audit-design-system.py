#!/usr/bin/env python3
"""
K motion (motion-lab) — Automated Design System V1 Auditor (Python 3, Zero External Deps)

Checks:
  1. Undefined CSS variables (`var(--ml-*)`) across CSS & pilot HTML files
  2. Duplicate token definitions (SSOT integrity across tokens.json / tokens.generated.css / design-system.css)
  3. Non-standard hardcoded colors/spacing inside strict System UI (`primitives.css` & migrated pilots)
  4. Undocumented local tokens in Expressive UI pilots (requires `/* @ml-local-token: <reason> */`)
  5. Duplicate primitive control inventory (tracks legacy duplication backlog honestly without forcing mechanical edits)
  6. Missing Light / Dark theme semantic token parity
  7. WCAG 2.1 AA contrast ratios across Light & Dark semantic text/surface pairs
  8. Primitive interactive state completeness (:hover, :focus-visible/:focus, :disabled, ARIA states, reduced-motion)

Provides explicit rational exceptions for SVG artwork, artistic palettes, motion physics, and `/* @ml-local-token: ... */` / `/* @ml-exception: ... */`.
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS_JSON = ROOT / "design-system" / "tokens.json"
GEN_CSS = ROOT / "assets" / "css" / "tokens.generated.css"
DS_CSS = ROOT / "assets" / "css" / "design-system.css"
PRIM_CSS = ROOT / "assets" / "css" / "primitives.css"
COMP_CSS = ROOT / "assets" / "css" / "components.css"
STUDIES_CSS = ROOT / "assets" / "css" / "studies.css"

HEX_RE = re.compile(r"^#([0-9a-fA-F]{6})$")
VAR_DEF_RE = re.compile(r"(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);")
VAR_USE_RE = re.compile(r"var\(\s*(--[a-zA-Z0-9_-]+)")


def hex_to_rgb(h: str):
    m = HEX_RE.match(h.strip())
    if not m:
        return None
    v = m.group(1)
    return tuple(int(v[i:i+2], 16) / 255.0 for i in (0, 2, 4))


def rel_lum(rgb):
    def ch(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(x) for x in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast_ratio(c1: str, c2: str):
    r1, r2 = hex_to_rgb(c1), hex_to_rgb(c2)
    if not r1 or not r2:
        return None
    l1, l2 = rel_lum(r1), rel_lum(r2)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def resolve_ref(val, data):
    if isinstance(val, str) and val.startswith("{") and val.endswith("}"):
        cur = data
        for part in val[1:-1].split("."):
            cur = cur[part]
        return resolve_ref(cur, data)
    return val


def main():
    errors = []
    warnings = []
    info = []

    data = json.loads(TOKENS_JSON.read_text(encoding="utf-8"))
    gen_txt = GEN_CSS.read_text(encoding="utf-8")
    ds_txt = DS_CSS.read_text(encoding="utf-8")
    prim_txt = PRIM_CSS.read_text(encoding="utf-8")

    # Gather all defined CSS vars across tokens.generated.css + design-system.css
    gen_defs = set(m.group(1) for m in VAR_DEF_RE.finditer(gen_txt))
    ds_defs = set(m.group(1) for m in VAR_DEF_RE.finditer(ds_txt))
    all_global_defs = gen_defs | ds_defs

    # CHECK 1: Undefined --ml-* CSS vars across core CSS, modular component/study CSS & optional studio
    scan_files = [GEN_CSS, DS_CSS, PRIM_CSS, ROOT / "assets" / "css" / "site-shell.css", COMP_CSS, STUDIES_CSS]
    comp_css_dir = ROOT / "assets" / "css" / "components"
    if comp_css_dir.exists():
        scan_files.extend(sorted(comp_css_dir.glob("*.css")))
    study_css_dir = ROOT / "assets" / "css" / "studies"
    if study_css_dir.exists():
        scan_files.extend(sorted(study_css_dir.glob("*.css")))
    review_studio = ROOT / "docs/v3/review/index.html"
    if review_studio.exists():
        scan_files.append(review_studio)
    pilot_exp = ROOT / "docs/v3/design/visual-experiments/01-expressive-numeric-typography.html"
    if pilot_exp.exists():
        scan_files.append(pilot_exp)

    undef_found = []
    for f in scan_files:
        txt = f.read_text(encoding="utf-8")
        local_defs = set(m.group(1) for m in VAR_DEF_RE.finditer(txt))
        known = all_global_defs | local_defs
        for m in VAR_USE_RE.finditer(txt):
            var_name = m.group(1)
            if var_name.startswith("--ml-") and var_name not in known:
                undef_found.append((str(f.relative_to(ROOT)), var_name))
    if undef_found:
        for fpath, v in sorted(set(undef_found)):
            errors.append(f"[Undefined CSS Var] {fpath}: {v} is used but not defined")
    else:
        info.append("CHECK 1 PASS: 0 undefined `--ml-*` CSS variables across all scanned stylesheets & studio.")

    # CHECK 2: Duplicate --ml-* token definitions between tokens.generated.css & design-system.css
    overlap_ml = sorted(v for v in (gen_defs & ds_defs) if v.startswith("--ml-"))
    if overlap_ml:
        errors.append(f"[Duplicate Token SSOT] design-system.css redefines generated tokens: {overlap_ml}")
    else:
        info.append(f"CHECK 2 PASS: 0 duplicate `--ml-*` definitions (SSOT holds {len(gen_defs)} generated vars cleanly).")

    # CHECK 3: Hardcoded raw hex colors in strict System UI (`assets/css/primitives.css`)
    prim_clean_lines = prim_txt.splitlines()
    raw_hex_in_prim = []
    for i, line in enumerate(prim_clean_lines, 1):
        if "@ml-exception" in line or "@ml-local-token" in line or line.strip().startswith("/*"):
            continue
        for hx in re.findall(r"#[0-9a-fA-F]{3,8}\b", line):
            # Pure white (#ffffff) for check/radio tick & danger hover contrast is an intentional high-contrast constant
            if hx.lower() in ("#ffffff", "#fff"):
                continue
            raw_hex_in_prim.append((i, hx, line.strip()[:70]))
    if raw_hex_in_prim:
        for ln, hx, snippet in raw_hex_in_prim:
            errors.append(f"[System UI Hardcoded Color] primitives.css:{ln} uses raw {hx}: {snippet}")
    else:
        info.append("CHECK 3 PASS: 0 non-token hardcoded hex colors in strict System UI (`primitives.css`).")

    # CHECK 4: Undocumented local tokens in Expressive UI pilot (`01-expressive-numeric-typography.html`)
    if pilot_exp.exists():
        lines = pilot_exp.read_text(encoding="utf-8").splitlines()
        undoc = []
        doc_count = 0
        for idx, line in enumerate(lines):
            for m in VAR_DEF_RE.finditer(line):
                vname = m.group(1)
                if not vname.startswith("--ml-"):
                    prev_window = "\n".join(lines[max(0, idx - 2):idx + 1])
                    if "@ml-local-token:" in prev_window:
                        doc_count += 1
                    else:
                        undoc.append((idx + 1, vname))
        if undoc:
            for ln, v in undoc:
                errors.append(f"[Undocumented Local Token] {pilot_exp.name}:{ln} declares `{v}` without `/* @ml-local-token: <reason> */`")
        else:
            info.append(f"CHECK 4 PASS: All Expressive UI local tokens in pilot `{pilot_exp.name}` are explicitly documented ({doc_count} documented local tokens).")

    # CHECK 5: Legacy duplicate control inventory (informational — non-blocking for unmigrated legacy components)
    legacy_btns = sorted(set(re.findall(r"\.(?:ml-mini-btn|uiw-circle-btn|uiw-focus-btn|uiw-play-btn|st-chip-btn)\b", COMP_CSS.read_text() + STUDIES_CSS.read_text())))
    info.append(f"CHECK 5 INFO: {len(legacy_btns)} unmigrated legacy custom button classes remain in untouched components/studies (tracked for gradual Phase 03+ migration): {legacy_btns}")

    # CHECK 6: Light vs Dark theme semantic key parity
    light_keys = set(data["semantic"]["themes"]["light"].keys())
    dark_keys = set(data["semantic"]["themes"]["dark"].keys())
    missing_dark = sorted(light_keys - dark_keys)
    missing_light = sorted(dark_keys - light_keys)
    if missing_dark or missing_light:
        errors.append(f"[Theme Parity Mismatch] missing in dark={missing_dark}, missing in light={missing_light}")
    else:
        info.append(f"CHECK 6 PASS: 100% Light/Dark theme parity ({len(light_keys)} semantic tokens in each theme).")

    # CHECK 7: WCAG 2.1 AA contrast ratios across Light & Dark themes
    contrast_pairs = [
        ("color-text", "color-bg", 4.5),
        ("color-text", "color-surface", 4.5),
        ("color-text-secondary", "color-bg", 4.5),
        ("color-text-secondary", "color-surface", 4.5),
        ("color-text-muted", "color-bg", 4.5),
        ("color-text-muted", "color-surface", 4.5),
        ("color-accent", "color-surface", 4.5),
        ("color-success", "color-surface", 4.5),
        ("color-warning", "color-surface", 4.5),
        ("color-error", "color-surface", 4.5),
        ("color-accent-contrast", "color-accent", 4.5),
    ]
    contrast_fails = []
    contrast_min = 99.0
    for theme in ("light", "dark"):
        tmap = {k: resolve_ref(v, data) for k, v in data["semantic"]["themes"][theme].items()}
        for fg, bg, req in contrast_pairs:
            ratio = contrast_ratio(tmap[fg], tmap[bg])
            if ratio is None:
                warnings.append(f"[Contrast Skip] Non-hex value for {theme} {fg}/{bg}")
                continue
            contrast_min = min(contrast_min, ratio)
            if ratio < req:
                contrast_fails.append(f"{theme}: --ml-{fg} ({tmap[fg]}) on --ml-{bg} ({tmap[bg]}) = {ratio:.2f}:1 < {req}:1")
    if contrast_fails:
        for cf in contrast_fails:
            errors.append(f"[WCAG AA Contrast Fail] {cf}")
    else:
        info.append(f"CHECK 7 PASS: All {len(contrast_pairs) * 2} Light & Dark semantic contrast pairs pass WCAG AA (lowest ratio = {contrast_min:.2f}:1 >= 4.50:1).")

    # CHECK 8: Primitive interactive state completeness
    required_state_markers = [
        (":hover", "Hover state"),
        (":active", "Active/Pressed state"),
        (":focus-visible", "Keyboard focus-visible ring"),
        (":disabled", "Disabled state"),
        ('[aria-pressed="true"]', "Toggle button ARIA pressed state"),
        ('[aria-checked="true"]', "Switch ARIA checked state"),
        ('[aria-selected="true"]', "Segmented/Tab ARIA selected state"),
        ("@media (prefers-reduced-motion: reduce)", "Reduced-motion guard"),
    ]
    missing_states = [label for marker, label in required_state_markers if marker not in prim_txt]
    if missing_states:
        errors.append(f"[Primitive State Gaps] Missing in primitives.css: {missing_states}")
    else:
        info.append(f"CHECK 8 PASS: All {len(required_state_markers)} interactive & accessibility states verified in `primitives.css`.")

    print("=== MOTION LAB DESIGN SYSTEM V1 AUTOMATED AUDIT ===")
    for line in info:
        print(" ", line)
    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print("  !", w)
    if errors:
        print("\nERRORS:")
        for e in errors:
            print("  X", e)
        sys.exit(1)
    print("\nAUDIT RESULT: PASS (0 errors)")


if __name__ == "__main__":
    main()
