#!/usr/bin/env python3
"""
Motion Lab — Design System V1 Generator (Single Source of Truth -> CSS + AI Spec JSON)

Reads:
  - design-system/tokens.json

Generates (deterministically):
  - assets/css/tokens.generated.css
  - design-system/spec.json

Usage:
  python3 scripts/build-design-system.py          # Generate files
  python3 scripts/build-design-system.py --check  # Verify disk files match SSOT byte-for-byte
"""
import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS_JSON = ROOT / "design-system" / "tokens.json"
OUT_CSS = ROOT / "assets" / "css" / "tokens.generated.css"
OUT_SPEC = ROOT / "design-system" / "spec.json"

REF_RE = re.compile(r"^\{([a-zA-Z0-9_.-]+)\}$")


def camel_to_kebab(s: str) -> str:
    s = s.replace("_", "-")
    return re.sub(r"([a-z0-9])([A-Z])", r"\1-\2", s).lower()


def resolve_ref(val, data):
    if not isinstance(val, str):
        return val
    m = REF_RE.match(val.strip())
    if not m:
        return val
    parts = m.group(1).split(".")
    cur = data
    for p in parts:
        if p not in cur:
            raise KeyError(f"Unresolved token reference: {val}")
        cur = cur[p]
    return resolve_ref(cur, data)


def ref_to_css_var(val, data):
    """Map `{primitives.X.Y}` to a CSS var reference so Tier 2 references Tier 1 cleanly."""
    if not isinstance(val, str):
        return str(val)
    m = REF_RE.match(val.strip())
    if not m:
        return val
    parts = m.group(1).split(".")
    if parts[0] == "primitives":
        cat = parts[1]
        key = parts[2]
        if cat == "spacing":
            return f"var(--ml-space-{key})"
        if cat == "radius":
            return f"var(--ml-r-{key})"
        if cat == "palette":
            return f"var(--ml-p-{key})"
    return str(resolve_ref(val, data))


def build_css(data: dict) -> str:
    p = data["primitives"]
    s = data["semantic"]
    c = data["componentTokens"]
    aliases = data["legacyAliases"]

    lines = [
        "/* AUTO-GENERATED FROM design-system/tokens.json BY scripts/build-design-system.py */",
        "/* DO NOT EDIT MANUALLY — edit design-system/tokens.json and re-run build-design-system.py */",
        "",
        ":root {",
        "  /* === TIER 1: PRIMITIVE TOKENS === */",
        "  /* Font Families (self-hosted Inter & Roboto Mono + CJK/system fallbacks; zero SF Pro) */",
        f"  --ml-font-sans: {p['fontFamily']['sans']};",
        f"  --ml-font-mono: {p['fontFamily']['mono']};",
        "",
        "  /* Spacing Scale (4px base grid, 2px micro step) */",
    ]
    for k, v in p["spacing"].items():
        lines.append(f"  --ml-space-{k}: {v};")

    lines.append("")
    lines.append("  /* Radius Scale (9 steps + concentric outer - inset rule) */")
    for k, v in p["radius"].items():
        lines.append(f"  --ml-r-{k}: {v};")

    lines.append("")
    lines.append("  /* Color Palette Primitives */")
    for k, v in p["palette"].items():
        lines.append(f"  --ml-p-{k}: {v};")

    lines.append("")
    lines.append("  /* Typography Scale (10 semantic levels) */")
    for k, spec in p["typography"].items():
        lines.append(f"  --ml-text-{k}-size: {spec['size']};")
        lines.append(f"  --ml-text-{k}-weight: {spec['weight']};")
        lines.append(f"  --ml-text-{k}-lh: {spec['lineHeight']};")
        lines.append(f"  --ml-text-{k}-track: {spec['tracking']};")

    lines.append("")
    lines.append("  /* Layout Foundations */")
    for k, v in p["layout"].items():
        lines.append(f"  --ml-layout-{camel_to_kebab(k)}: {v};")

    lines.append("")
    lines.append("  /* Iconography Foundations */")
    for k, v in p["icon"].items():
        lines.append(f"  --ml-icon-{camel_to_kebab(k)}: {v};")

    lines.append("")
    lines.append("  /* Motion Foundations (80 / 150 / 250 / 420 / 550ms + curves + transforms + layers) */")
    m = p["motion"]
    lines.append(f"  --ml-speed: {m['scale']};")
    lines.append(f"  --ml-motion-scale: {m['scale']};")
    for k, v in m["durations"].items():
        lines.append(f"  --ml-dur-{camel_to_kebab(k)}: {v};")
    for k, v in m["easings"].items():
        lines.append(f"  --ml-ease-{camel_to_kebab(k)}: {v};")
    for k, v in m["translate"].items():
        lines.append(f"  --ml-move-{k}: {v};")
    for k, v in m["scaleTransform"].items():
        lines.append(f"  --ml-scale-{camel_to_kebab(k)}: {v};")
    for k, v in m["opacity"].items():
        lines.append(f"  --ml-opacity-{k}: {v};")
    for k, v in m["zIndex"].items():
        lines.append(f"  --ml-z-{k}: {v};")

    lines.append("")
    lines.append("  /* === TIER 2: SEMANTIC TOKENS (LIGHT THEME DEFAULT) === */")
    for k, v in s["spacing"].items():
        lines.append(f"  --ml-space-{k}: {ref_to_css_var(v, data)};")
    for k, v in s["radius"].items():
        lines.append(f"  --ml-radius-{k}: {ref_to_css_var(v, data)};")
    for k, v in s["themes"]["light"].items():
        lines.append(f"  --ml-{k}: {ref_to_css_var(v, data)};")

    lines.append("")
    lines.append("  /* === TIER 3: COMPONENT TOKENS === */")
    for k, v in c.items():
        lines.append(f"  --ml-comp-{k}: {v};")

    lines.append("")
    lines.append("  /* === BACKWARD-COMPATIBLE LEGACY ALIASES === */")
    for k, v in aliases["light"].items():
        lines.append(f"  {k}: {v};")
    lines.append("}")
    lines.append("")
    lines.append('html[data-theme="dark"],')
    lines.append('[data-ml-theme="dark"] {')
    lines.append("  /* === TIER 2: SEMANTIC TOKENS (DARK THEME) === */")
    for k, v in s["themes"]["dark"].items():
        lines.append(f"  --ml-{k}: {ref_to_css_var(v, data)};")
    lines.append("  /* Re-bind Tier 3 component tokens so nested [data-ml-theme=\"dark\"] resolves dark semantic colors */")
    for k, v in c.items():
        lines.append(f"  --ml-comp-{k}: {v};")
    for k, v in aliases.get("dark", {}).items():
        lines.append(f"  {k}: {v};")
    lines.append("}")
    lines.append("")
    lines.append("/* Light-theme explicit scope helper (for side-by-side theme comparison) */")
    lines.append('[data-ml-theme="light"] {')
    for k, v in s["themes"]["light"].items():
        lines.append(f"  --ml-{k}: {ref_to_css_var(v, data)};")
    for k, v in c.items():
        lines.append(f"  --ml-comp-{k}: {v};")
    lines.append("}")
    lines.append("")
    lines.append("/* Apple HIG Accessibility: Reduced Transparency & Reduced Motion Guards */")
    lines.append("@media (prefers-reduced-transparency: reduce) {")
    lines.append("  :root, html[data-theme=\"dark\"], [data-ml-theme=\"dark\"], [data-ml-theme=\"light\"] {")
    lines.append("    --ml-material-translucent-bg: var(--ml-color-surface);")
    lines.append("    --ml-material-translucent-blur: 0px;")
    lines.append("  }")
    lines.append("}")
    lines.append("")
    lines.append("@media (prefers-reduced-motion: reduce) {")
    lines.append("  :root {")
    lines.append("    --ml-motion-scale: 0;")
    lines.append("    --ml-dur-instant: 0.01ms;")
    lines.append("    --ml-dur-quick: 0.01ms;")
    lines.append("    --ml-dur-base: 0.01ms;")
    lines.append("    --ml-dur-slow: 0.01ms;")
    lines.append("    --ml-dur-deliberate: 0.01ms;")
    lines.append("  }")
    lines.append("}")
    lines.append("")
    return "\n".join(lines)


def build_spec(data: dict) -> dict:
    # Flatten resolved semantic light/dark values for AI agents & audit scripts
    resolved_light = {f"--ml-{k}": resolve_ref(v, data) for k, v in data["semantic"]["themes"]["light"].items()}
    resolved_dark = {f"--ml-{k}": resolve_ref(v, data) for k, v in data["semantic"]["themes"]["dark"].items()}

    return {
        "name": data["name"],
        "version": data["version"],
        "namespace": data["namespace"],
        "sourceOfTruth": "design-system/tokens.json",
        "generatedCss": "assets/css/tokens.generated.css",
        "primitivesCss": "assets/css/primitives.css",
        "primitivesJs": "assets/js/primitives.js",
        "architecture": data["architecture"],
        "foundations": {
            "spacing": {f"--ml-space-{k}": v for k, v in data["primitives"]["spacing"].items()},
            "semanticSpacing": {f"--ml-space-{k}": resolve_ref(v, data) for k, v in data["semantic"]["spacing"].items()},
            "radius": {f"--ml-r-{k}": v for k, v in data["primitives"]["radius"].items()},
            "semanticRadius": {f"--ml-radius-{k}": resolve_ref(v, data) for k, v in data["semantic"]["radius"].items()},
            "concentricRadiusFormula": "innerRadius = max(2px, outerRadius - insetPadding)",
            "typography": data["primitives"]["typography"],
            "fontFamily": data["primitives"]["fontFamily"],
            "layout": data["primitives"]["layout"],
            "icon": data["primitives"]["icon"],
            "motion": data["primitives"]["motion"],
            "themes": {
                "light": resolved_light,
                "dark": resolved_dark,
            },
            "componentTokens": {f"--ml-comp-{k}": v for k, v in data["componentTokens"].items()},
        },
        "primitivesCount": len(data["primitiveComponents"]),
        "countsTowardShowcase30": False,
        "primitives": data["primitiveComponents"],
        "agentWorkflow": [
            "1. Read Motion Lab Design System spec (`design-system/spec.json` or MCP `get_design_system`).",
            "2. Check the 18 reusable Primitives (`assets/css/primitives.css` & `assets/js/primitives.js`) before writing custom controls.",
            "3. Reuse existing `--ml-*` Primitive/Semantic/Component tokens first.",
            "4. Extend `design-system/tokens.json` only for genuine cross-component needs and regenerate via `scripts/build-design-system.py`.",
            "5. For Expressive UI creative divergence, declare local tokens with an inline `/* @ml-local-token: <design reason> */` comment.",
            "6. Run `python3 scripts/audit-design-system.py` and verify Light/Dark contrast & browser rendering before delivery."
        ],
        "localTokenExtensionProtocol": {
            "syntax": "/* @ml-local-token: <concise visual/functional rationale> */\n--<slug>-<name>: <value>;",
            "allowedContexts": [
                "Original SVG illustrations and geometric plates",
                "Artistic palette accents in Expressive UI showcase components",
                "Calibrated motion timing/spring physics overrides",
                "Optical/spatial geometry required by an experimental widget"
            ],
            "forbiddenContexts": [
                "System UI headers, navbars, toolbars, forms, tables, or standard cards",
                "Undocumented hardcoded spacing/color/radius drift inside shared primitives"
            ]
        }
    }


def main():
    parser = argparse.ArgumentParser(description="Build Motion Lab Design System V1 artifacts.")
    parser.add_argument("--check", action="store_true", help="Verify generated files match disk without writing.")
    args = parser.parse_args()

    data = json.loads(TOKENS_JSON.read_text(encoding="utf-8"))
    css_out = build_css(data)
    spec_out = json.dumps(build_spec(data), indent=2, ensure_ascii=False) + "\n"

    targets = [(OUT_CSS, css_out), (OUT_SPEC, spec_out)]
    if args.check:
        mismatches = []
        for path, expected in targets:
            if not path.exists() or path.read_text(encoding="utf-8") != expected:
                mismatches.append(str(path.relative_to(ROOT)))
        if mismatches:
            print("DESIGN SYSTEM CHECK FAILED — out of sync:", mismatches, file=sys.stderr)
            sys.exit(1)
        print("DESIGN SYSTEM CHECK PASSED (tokens.generated.css & spec.json in sync with design-system/tokens.json)")
        for path, content in targets:
            h = hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]
            print(f"  {str(path.relative_to(ROOT)):36s} {len(content):6d} bytes  sha256={h}")
        return

    for path, content in targets:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        h = hashlib.sha256(content.encode("utf-8")).hexdigest()[:16]
        print(f"WROTE {str(path.relative_to(ROOT)):36s} {len(content):6d} bytes  sha256={h}")


if __name__ == "__main__":
    main()
