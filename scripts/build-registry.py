#!/usr/bin/env python3
"""
Motion Lab — Single-Source-of-Truth Registry Automation & Validator (Python 3, Zero External Deps)

Reads directly from real modular JS & CSS source files:
  - assets/js/studies/*.js   + assets/css/studies.css
  - assets/js/components/*.js + assets/css/components.css
  - assets/css/design-system.css

Validates:
  1. Unique IDs across all Motion Studies and UI Components
  2. Valid category membership
  3. Real source file existence and non-empty CSS / JS extraction
  4. Valid detail page URLs (study.html?id=<slug>, component.html?id=<slug>)
  5. Parameter control schema types and min/max/step/default ranges
  6. Required metadata & Design Notes completeness
  7. Prohibition of unimplemented / placeholder entries
  8. Repeat-build byte-for-byte determinism (--check mode)

Auto-generates / synchronizes:
  - registry.json
  - llms.txt
  - llms-full.txt
  - Auto-managed catalog index inside skills/motion-lab/SKILL.md
"""
import argparse
import hashlib
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE_URL = "https://hmkkaii.github.io/motion-lab"
REPO_URL = "https://github.com/hmkkaii/motion-lab"

STUDY_FILES = [
    "assets/js/studies/surfaces.js",
    "assets/js/studies/navigation.js",
    "assets/js/studies/feedback.js",
    "assets/js/studies/micro-motion.js",
    "assets/js/studies/layout-and-flow.js",
    "assets/js/studies/contextual-and-live.js",
    "assets/js/studies/streaming-and-reading.js",
    "assets/js/studies/artifact-and-continuity.js",
    "assets/js/studies/upload-workflows.js",
    "assets/js/studies/commerce-interactions.js",
    "assets/js/studies/resource-workflows.js",
    "assets/js/studies/review-workspace.js",
    "assets/js/studies/mobile-and-status.js",
    "assets/js/studies/workspace-and-voice.js",
]

COMPONENT_FILES = [
    "assets/js/components/pulse-climate.js",
    "assets/js/components/orbit-flight.js",
    "assets/js/components/tempo-audio.js",
    "assets/js/components/chroma-mesh.js",
    "assets/js/components/focus-timer.js",
    "assets/js/components/forge-deploy.js",
    "assets/js/components/shelf-books.js",
    "assets/js/components/relay-triage.js",
    "assets/js/components/luma-control.js",
    "assets/js/components/atlas-gallery.js",
    "assets/js/components/optical-control.js",
    "assets/js/components/telemetry-matrix.js",
    "assets/js/components/ai-composer.js",
    "assets/js/components/command-palette.js",
    "assets/js/components/agent-execution.js",
    "assets/js/components/floating-toolbar.js",
    "assets/js/components/streaming-response.js",
    "assets/js/components/artifact-preview.js",
    "assets/js/components/smart-upload.js",
    "assets/js/components/product-card.js",
    "assets/js/components/resource-filter.js",
    "assets/js/components/media-inspector.js",
    "assets/js/components/multi-select-actions.js",
    "assets/js/components/inline-diff-viewer.js",
    "assets/js/components/morphing-sidebar.js",
    "assets/js/components/bottom-action-sheet.js",
    "assets/js/components/dynamic-status.js",
    "assets/js/components/file-tree-explorer.js",
    "assets/js/components/voice-dictation-bar.js",
    "assets/js/components/ai-context-picker.js",
]

VALID_STUDY_CATEGORIES = {
    "Surfaces", "Navigation", "Feedback", "Micro-Motion",
    "Text Motion", "Layout Motion", "Micro Interaction",
    "Scroll Motion", "Spatial Motion", "Fluid Motion", "Generative Motion",
}

VALID_COMPONENT_CATEGORIES = {
    "Controls", "Cards", "Media", "Creative", "Productivity", "Developer",
    "Navigation", "Overlay", "Feedback", "AI Interface",
}

STUDY_CSS_ANCHORS = {
    "adaptive-card": ("/* 1. Adaptive Card Resize */", "/* 2. Origin-Aware Action Menu */"),
    "origin-menu": ("/* 2. Origin-Aware Action Menu */", "/* 3. Focal Scale Dialog */"),
    "scale-dialog": ("/* 3. Focal Scale Dialog */", "/* 4. Measured Sliding Tabs */"),
    "sliding-tabs": ("/* 4. Measured Sliding Tabs */", "/* 5. Grid-Row Accordion */"),
    "accordion-disclosure": ("/* 5. Grid-Row Accordion */", "/* 6. Directional View Slide */"),
    "page-transition": ("/* 6. Directional View Slide */", "/* 7. Stacked Notification Banners */"),
    "toast-stack": ("/* 7. Stacked Notification Banners */", "/* 8. Segmented Validation Shake */"),
    "validation-shake": ("/* 8. Segmented Validation Shake */", "/* 9. Composed Success Check */"),
    "confirm-check": ("/* 9. Composed Success Check */", "/* 10. Spring Heart & Particle Burst */"),
    "spring-like": ("/* 10. Spring Heart & Particle Burst */", "/* 11. 3D Drum Counter */"),
    "drum-counter": ("/* 11. 3D Drum Counter */", "/* 12. Magnetic Avatar Wave & 3D Tilt */"),
    "hover-cluster": ("/* 12. Magnetic Avatar Wave & 3D Tilt */", "/* Reduced-motion guard"),
}

STUDY_CSS_FILES = {
    "auto-grow-input": ("assets/css/studies/wave1b-group-a.css", "/* 13. Auto-Grow Input */", "/* 14. Attachment Reflow */"),
    "attachment-reflow": ("assets/css/studies/wave1b-group-a.css", "/* 14. Attachment Reflow */", "/* 15. Command Selection */"),
    "command-selection": ("assets/css/studies/wave1b-group-a.css", "/* 15. Command Selection */", "/* Group A Reduced-Motion Guard */"),
    "edge-aware-anchor": ("assets/css/studies/wave1b-group-b.css", "/* 16. Edge-Aware Anchor */", "/* 17. Live Step Handoff */"),
    "live-step-handoff": ("assets/css/studies/wave1b-group-b.css", "/* 17. Live Step Handoff */", "/* 18. Contextual Morph */"),
    "contextual-morph": ("assets/css/studies/wave1b-group-b.css", "/* 18. Contextual Morph */", "/* Group B Reduced-Motion Guard */"),
    "streaming-content-reveal": ("assets/css/studies/wave1c-group-a.css", "/* 19. Streaming Content Reveal */", "/* 20. Reading Anchor Preservation */"),
    "reading-anchor-preservation": ("assets/css/studies/wave1c-group-a.css", "/* 20. Reading Anchor Preservation */", "/* 21. Artifact Panel Transition */"),
    "artifact-panel-transition": ("assets/css/studies/wave1c-group-a.css", "/* 21. Artifact Panel Transition */", "/* Group A Reduced-Motion Guard */"),
    "responsive-preview-resize": ("assets/css/studies/wave1c-group-b.css", "/* 22. Responsive Preview Resize */", "/* 23. Code Focus Spotlight */"),
    "code-focus-spotlight": ("assets/css/studies/wave1c-group-b.css", "/* 23. Code Focus Spotlight */", "/* 24. Content Replacement Continuity */"),
    "content-replacement-continuity": ("assets/css/studies/wave1c-group-b.css", "/* 24. Content Replacement Continuity */", "/* Group B Reduced-Motion Guard */"),
    "drop-intent": ("assets/css/studies/phase06b-upload-studies.css", "/* 25. Drop Intent */", "/* 26. Progress Continuity */"),
    "progress-continuity": ("assets/css/studies/phase06b-upload-studies.css", "/* 26. Progress Continuity */", "/* 27. Queue Reconciliation */"),
    "queue-reconciliation": ("assets/css/studies/phase06b-upload-studies.css", "/* 27. Queue Reconciliation */", "/* Phase 06B Upload Reduced-Motion Guard */"),
    "product-media-swap": ("assets/css/studies/phase06b-commerce-studies.css", "/* 28. Product Media Swap */", "/* 29. Cart Spatial Handoff */"),
    "cart-spatial-handoff": ("assets/css/studies/phase06b-commerce-studies.css", "/* 29. Cart Spatial Handoff */", "/* 30. Variant Availability */"),
    "variant-availability": ("assets/css/studies/phase06b-commerce-studies.css", "/* 30. Variant Availability */", "/* Phase 06B Commerce Reduced-Motion Guard */"),
    "selection-mode-transition": ("assets/css/studies/phase07b-resource-studies.css", "/* 31. Selection Mode Transition */", "/* 32. Selection Range Feedback */"),
    "selection-range-feedback": ("assets/css/studies/phase07b-resource-studies.css", "/* 32. Selection Range Feedback */", "/* 33. Partial Batch Reconciliation */"),
    "partial-batch-reconciliation": ("assets/css/studies/phase07b-resource-studies.css", "/* 33. Partial Batch Reconciliation */", "/* 34. Viewport Restoration */"),
    "viewport-restoration": ("assets/css/studies/phase07b-resource-studies.css", "/* 34. Viewport Restoration */", "/* Phase 07B Resource Reduced-Motion Guard */"),
    "diff-hunk-resolve": ("assets/css/studies/phase08a-review-studies.css", "/* 35. Diff Hunk Resolve */", "/* 36. Sidebar Rail Morph */"),
    "sidebar-rail-morph": ("assets/css/studies/phase08a-review-studies.css", "/* 36. Sidebar Rail Morph */", "/* 37. Sticky Section Handoff */"),
    "sticky-section-handoff": ("assets/css/studies/phase08a-review-studies.css", "/* 37. Sticky Section Handoff */", "/* Phase 08A Review Reduced-Motion Guard */"),
    "sheet-snap-detents": ("assets/css/studies/phase08b-gesture-status-studies.css", "/* 38. Sheet Snap Detents */", "/* 39. Drawer Backdrop Scale */"),
    "drawer-backdrop-scale": ("assets/css/studies/phase08b-gesture-status-studies.css", "/* 39. Drawer Backdrop Scale */", "/* 40. Task Stack Aggregation */"),
    "task-stack-aggregation": ("assets/css/studies/phase08b-gesture-status-studies.css", "/* 40. Task Stack Aggregation */", "/* Phase 08B Gesture & Status Reduced-Motion Guard */"),
    "tree-branch-disclosure": ("assets/css/studies/phase08c-workspace-studies.css", "/* 41. Tree Branch Disclosure */", "/* 42. Drag Drop Placement */"),
    "drag-drop-placement": ("assets/css/studies/phase08c-workspace-studies.css", "/* 42. Drag Drop Placement */", "/* 43. Voice Activity Envelope */"),
    "voice-activity-envelope": ("assets/css/studies/phase08c-workspace-studies.css", "/* 43. Voice Activity Envelope */", "/* 44. Caret Text Insertion */"),
    "caret-text-insertion": ("assets/css/studies/phase08c-workspace-studies.css", "/* 44. Caret Text Insertion */", "/* Phase 08C Workspace Reduced-Motion Guard */"),
}

COMPONENT_CSS_ANCHORS = {
    "pulse-climate": ("/* 1. PULSE CLIMATE DIAL */", "/* 2. ORBIT FLIGHT PASS */"),
    "orbit-flight": ("/* 2. ORBIT FLIGHT PASS */", "/* 3. TEMPO SPATIAL AUDIO DECK */"),
    "tempo-audio": ("/* 3. TEMPO SPATIAL AUDIO DECK */", "/* 4. CHROMA PALETTE STUDIO */"),
    "chroma-mesh": ("/* 4. CHROMA PALETTE STUDIO */", "/* 5. FOCUS DEEP WORK TIMER */"),
    "focus-timer": ("/* 5. FOCUS DEEP WORK TIMER */", "/* 6. FORGE EDGE DEPLOY */"),
    "forge-deploy": ("/* 6. FORGE EDGE DEPLOY */", "/* 7. SHELF 3D BOOK DECK */"),
    "shelf-books": ("/* 7. SHELF 3D BOOK DECK */", "/* 8. RELAY ISSUE TRIAGE */"),
    "relay-triage": ("/* 8. RELAY ISSUE TRIAGE */", "/* 9. LUMA CONTROL */"),
    "luma-control": ("/* 9. LUMA CONTROL */", "/* 10. ATLAS GALLERY */"),
    "atlas-gallery": ("/* 10. ATLAS GALLERY */", "/* Global Toast & Code Drawer */"),
}

COMPONENT_CSS_FILES = {
    "optical-control": "assets/css/components/optical-control.css",
    "telemetry-matrix": "assets/css/components/telemetry-matrix.css",
    "ai-composer": "assets/css/components/ai-composer.css",
    "command-palette": "assets/css/components/command-palette.css",
    "agent-execution": "assets/css/components/agent-execution.css",
    "floating-toolbar": "assets/css/components/floating-toolbar.css",
    "streaming-response": "assets/css/components/streaming-response.css",
    "artifact-preview": "assets/css/components/artifact-preview.css",
    "smart-upload": "assets/css/components/smart-upload.css",
    "product-card": "assets/css/components/product-card.css",
    "resource-filter": "assets/css/components/resource-filter.css",
    "media-inspector": "assets/css/components/media-inspector.css",
    "multi-select-actions": "assets/css/components/multi-select-actions.css",
    "inline-diff-viewer": "assets/css/components/inline-diff-viewer.css",
    "morphing-sidebar": "assets/css/components/morphing-sidebar.css",
    "bottom-action-sheet": "assets/css/components/bottom-action-sheet.css",
    "dynamic-status": "assets/css/components/dynamic-status.css",
    "file-tree-explorer": "assets/css/components/file-tree-explorer.css",
    "voice-dictation-bar": "assets/css/components/voice-dictation-bar.css",
    "ai-context-picker": "assets/css/components/ai-context-picker.css",
}

TOKENS = {
    "durations": [
        {"name": "--duration-stagger", "value": "40ms", "role": "Column/list item stagger step"},
        {"name": "--duration-micro", "value": "80ms", "role": "Tiny stroke delay or hover press"},
        {"name": "--duration-quick", "value": "150ms", "role": "Asymmetric close, dismiss, color hover"},
        {"name": "--duration-fast", "value": "250ms", "role": "Primary UI open, tabs, accordion, view slide"},
        {"name": "--duration-medium", "value": "350ms", "role": "Notification stack, heart spring pop"},
        {"name": "--duration-slow", "value": "400ms", "role": "Mesh crossfade, larger surface reveal"},
        {"name": "--duration-very-slow", "value": "500ms", "role": "Celebration check, drum digit settle"},
    ],
    "easings": [
        {"id": "smooth-out", "token": "--ease-smooth-out", "name": "Smooth Out (Primary)", "value": "cubic-bezier(0.22, 1, 0.36, 1)", "points": [0.22, 1, 0.36, 1], "use": "Default architectural deceleration for surfaces, tabs, dialogs, accordions"},
        {"id": "bounce", "token": "--ease-bounce", "name": "Bounce Pop", "value": "cubic-bezier(0.34, 1.36, 0.64, 1)", "points": [0.34, 1.36, 0.64, 1], "use": "Subtle tactile spring for segmented pills, dials, badges, and drum digits"},
        {"id": "pop", "token": "--ease-pop", "name": "Like Overshoot", "value": "cubic-bezier(0.34, 1.96, 0.64, 1)", "points": [0.34, 1.96, 0.64, 1], "use": "Playful positive-toggle emphasis (heart burst, reactions)"},
        {"id": "bounce-strong", "token": "--ease-bounce-strong", "name": "Strong Spring Return", "value": "cubic-bezier(0.34, 3.85, 0.64, 1)", "points": [0.34, 3.85, 0.64, 1], "use": "Lively elastic return for magnetic hover stacks"},
        {"id": "in-out", "token": "--ease-in-out", "name": "Ease In-Out", "value": "cubic-bezier(0.42, 0, 0.58, 1)", "points": [0.42, 0, 0.58, 1], "use": "Symmetric ambient loops and continuous background fades"},
        {"id": "sharp-out", "token": "--ease-out", "name": "Sharp Ease Out", "value": "cubic-bezier(0, 0, 0.2, 1)", "points": [0, 0, 0.2, 1], "use": "Fast utilitarian entrances where zero overshoot is desired"},
    ],
    "cssRootBlock": """:root {
  --ml-speed: 1;
  --duration-stagger: 40ms;
  --duration-micro: 80ms;
  --duration-quick: 150ms;
  --duration-fast: 250ms;
  --duration-medium: 350ms;
  --duration-slow: 400ms;
  --duration-very-slow: 500ms;

  --ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);
  --ease-pop: cubic-bezier(0.34, 1.96, 0.64, 1);
  --ease-bounce-strong: cubic-bezier(0.34, 3.85, 0.64, 1);
  --ease-in-out: cubic-bezier(0.42, 0, 0.58, 1);
  --ease-out: cubic-bezier(0, 0, 0.2, 1);
}""",
}

PRINCIPLES = [
    "Use asymmetric open/close durations (e.g., 250ms open / 150ms close) so UI feels snappy yet never abrupt.",
    "Default to architectural smooth-out cubic-bezier(0.22, 1, 0.36, 1); reserve bounce/pop overshoot strictly for small tactile feedback.",
    "Always support mid-flight interruption by transitioning CSS properties or clearing pending timers on re-trigger.",
    "Respect prefers-reduced-motion: reduce on both CSS transitions/animations and JS pointer/timer effects.",
    "Use tabular-nums (font-variant-numeric: tabular-nums) on animated counters, timers, temperatures, and percentages to prevent layout jitter.",
]


def slice_between(text: str, start_marker: str, end_marker: str) -> str:
    s = text.find(start_marker)
    if s == -1:
        raise ValueError(f"CSS start marker not found: {start_marker}")
    e = text.find(end_marker, s + len(start_marker)) if end_marker else len(text)
    if e == -1:
        e = len(text)
    return text[s:e].strip()


def find_balanced(text: str, open_idx: int, open_ch: str, close_ch: str) -> int:
    depth = 0
    in_str = None
    esc = False
    i = open_idx
    n = len(text)
    while i < n:
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == in_str:
                in_str = None
        else:
            if ch in ('"', "'", "`"):
                in_str = ch
            elif ch == "/" and i + 1 < n and text[i + 1] == "/":
                nl = text.find("\n", i)
                i = n if nl == -1 else nl
            elif ch == "/" and i + 1 < n and text[i + 1] == "*":
                end_c = text.find("*/", i + 2)
                i = n if end_c == -1 else end_c + 1
            elif ch == open_ch:
                depth += 1
            elif ch == close_ch:
                depth -= 1
                if depth == 0:
                    return i
        i += 1
    raise ValueError(f"Unbalanced {open_ch}{close_ch} starting at {open_idx}")


def js_literal_to_json(snippet: str):
    """Convert a clean JS metadata object literal (no functions) into Python dicts/lists."""
    # Remove single-line // comments outside strings
    out = []
    in_str = None
    esc = False
    i = 0
    n = len(snippet)
    while i < n:
        ch = snippet[i]
        if in_str:
            out.append(ch)
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == in_str:
                in_str = None
            i += 1
        else:
            if ch in ('"', "'"):
                in_str = ch
                out.append('"')
                i += 1
            elif ch == "/" and i + 1 < n and snippet[i + 1] == "/":
                nl = snippet.find("\n", i)
                i = n if nl == -1 else nl
            else:
                out.append(ch)
                i += 1
    cleaned = "".join(out)
    # Quote bare JS object keys: { key: ... } or , key: ...
    cleaned = re.sub(r'([{\[,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:', r'\1"\2":', cleaned)
    # Remove trailing commas before } or ]
    cleaned = re.sub(r',\s*([}\]])', r'\1', cleaned)
    return json.loads(cleaned)


def extract_register_blocks(js_text: str):
    """Extract every reg.register({ ... }) block from a modular JS file."""
    blocks = []
    for m in re.finditer(r'\breg\.register\s*\(\s*\{', js_text):
        brace_start = js_text.find("{", m.start())
        brace_end = find_balanced(js_text, brace_start, "{", "}")
        obj_text = js_text[brace_start:brace_end + 1]
        # Split metadata portion (before getExportCode( or mount()
        method_match = re.search(r'\n\s*(getExportCode|mount)\s*\(', obj_text)
        if not method_match:
            raise ValueError("register() block missing mount() method")
        meta_raw = obj_text[:method_match.start()].rstrip().rstrip(",") + "\n}"
        meta = js_literal_to_json(meta_raw)
        blocks.append((meta, obj_text))
    return blocks


def validate_control(item_id: str, ctrl: dict, errors: list):
    ctype = ctrl.get("type")
    key = ctrl.get("key")
    label = ctrl.get("label")
    if not key or not label or ctype not in ("range", "easing", "select"):
        errors.append(f"[{item_id}] Invalid control schema: {ctrl}")
        return
    if ctype == "range":
        for field in ("min", "max", "step", "value"):
            if not isinstance(ctrl.get(field), (int, float)):
                errors.append(f"[{item_id}] Range control '{key}' missing numeric '{field}'")
                return
        if not (ctrl["min"] < ctrl["max"]):
            errors.append(f"[{item_id}] Range control '{key}' has min >= max")
        if ctrl["step"] <= 0:
            errors.append(f"[{item_id}] Range control '{key}' has non-positive step")
        if not (ctrl["min"] <= ctrl["value"] <= ctrl["max"]):
            errors.append(f"[{item_id}] Range control '{key}' default {ctrl['value']} outside [{ctrl['min']}, {ctrl['max']}]")
    elif ctype == "easing":
        val = str(ctrl.get("value", ""))
        if not val.startswith("cubic-bezier(") and val not in ("ease-in-out", "ease-out", "linear"):
            errors.append(f"[{item_id}] Easing control '{key}' has invalid curve '{val}'")
    elif ctype == "select":
        opts = ctrl.get("options") or []
        if not opts:
            errors.append(f"[{item_id}] Select control '{key}' has no options")
        valid_vals = {str(o.get("value")) for o in opts}
        if str(ctrl.get("value")) not in valid_vals:
            errors.append(f"[{item_id}] Select control '{key}' default '{ctrl.get('value')}' not in options")


def check_no_placeholders(item_id: str, text_blobs: list, errors: list):
    patterns = (
        r"\bTODO\b",
        r"\bFIXME\b",
        r"\bTBD\b",
        r"coming\s+soon",
        r"placeholder\s+(demo|component|study|only)",
        r"stub\s+only",
        r"not\s+yet\s+implemented",
    )
    for blob in text_blobs:
        for pat in patterns:
            if re.search(pat, blob, re.IGNORECASE):
                errors.append(f"[{item_id}] Forbidden unimplemented/placeholder marker matching '{pat}' detected")


def build_artifacts():
    errors = []
    studies_css = (ROOT / "assets/css/studies.css").read_text(encoding="utf-8")
    comp_css = (ROOT / "assets/css/components.css").read_text(encoding="utf-8")
    reduced_motion_css = slice_between(studies_css, "/* Reduced-motion guard", "")
    shared_widget_css = slice_between(comp_css, "/* Shared Interactive Widget Card Shell", "/* 1. PULSE CLIMATE DIAL */")

    # Verify detail page HTML shells exist
    for html_page in ("study.html", "component.html", "index.html", "components.html", "tokens.html", "ai.html"):
        if not (ROOT / html_page).exists():
            errors.append(f"Missing required page: {html_page}")

    seen_ids = set()
    motions = []
    for rel in STUDY_FILES:
        p = ROOT / rel
        if not p.exists():
            errors.append(f"Missing study source file: {rel}")
            continue
        js_text = p.read_text(encoding="utf-8")
        for meta, raw_block in extract_register_blocks(js_text):
            sid = meta.get("id", "")
            if not sid:
                errors.append(f"{rel}: missing study id")
                continue
            if sid in seen_ids:
                errors.append(f"Duplicate ID detected: '{sid}'")
            seen_ids.add(sid)

            cat = meta.get("category", "")
            if cat not in VALID_STUDY_CATEGORIES:
                errors.append(f"[{sid}] Invalid study category '{cat}'")

            for req in ("title", "tagline", "specLabel", "triggers", "defaultEasing", "notes"):
                if not str(meta.get(req, "")).strip():
                    errors.append(f"[{sid}] Missing required study field '{req}'")

            controls = meta.get("controls") or []
            if not controls:
                errors.append(f"[{sid}] Study must declare at least 1 control")
            for c in controls:
                validate_control(sid, c, errors)

            if sid in STUDY_CSS_FILES:
                css_rel, s_mark, e_mark = STUDY_CSS_FILES[sid]
                css_path = ROOT / css_rel
                if not css_path.exists():
                    errors.append(f"[{sid}] Missing isolated study CSS file: {css_rel}")
                    css_block = ""
                else:
                    css_block = slice_between(css_path.read_text(encoding="utf-8"), s_mark, e_mark)
                    if len(css_block) < 100:
                        errors.append(f"[{sid}] Extracted isolated study CSS block unexpectedly short ({len(css_block)} chars)")
            elif sid not in STUDY_CSS_ANCHORS:
                errors.append(f"[{sid}] Missing CSS anchor mapping in build-registry.py")
                css_block = ""
            else:
                css_block = slice_between(studies_css, *STUDY_CSS_ANCHORS[sid])
                if len(css_block) < 100:
                    errors.append(f"[{sid}] Extracted CSS block unexpectedly short ({len(css_block)} chars)")

            if len(raw_block) < 250:
                errors.append(f"[{sid}] Study JS implementation too short ({len(raw_block)} chars)")
            check_no_placeholders(sid, [meta.get("title", ""), meta.get("tagline", ""), meta.get("notes", ""), raw_block], errors)

            # Normalized control descriptors compatible with v2.0 registry schema + full range info
            norm_controls = []
            for c in controls:
                entry = {"key": c["key"], "label": c["label"], "type": c["type"]}
                if c["type"] == "range":
                    entry["default"] = f"{c['value']}{c.get('unit', '')}"
                    entry["range"] = [c["min"], c["max"]]
                    entry["step"] = c["step"]
                else:
                    entry["default"] = str(c["value"])
                norm_controls.append(entry)

            motion_entry = {
                "id": sid,
                "title": meta["title"],
                "category": cat,
                "tagline": meta["tagline"],
                "specLabel": meta["specLabel"],
                "triggers": meta["triggers"],
                "defaultEasing": meta["defaultEasing"],
                "notes": meta["notes"],
                "sourceFile": rel,
                "controls": norm_controls,
                "workbenchUrl": f"{BASE_URL}/study.html?id={sid}",
                "css": css_block,
                "js": raw_block,
            }
            for opt_key in ("useWhen", "avoidWhen", "scenarios"):
                if meta.get(opt_key):
                    motion_entry[opt_key] = meta[opt_key]
            motions.append(motion_entry)

    components = []
    for rel in COMPONENT_FILES:
        p = ROOT / rel
        if not p.exists():
            errors.append(f"Missing component source file: {rel}")
            continue
        js_text = p.read_text(encoding="utf-8")
        for meta, raw_block in extract_register_blocks(js_text):
            cid = meta.get("id", "")
            if not cid:
                errors.append(f"{rel}: missing component id")
                continue
            if cid in seen_ids:
                errors.append(f"Duplicate ID detected: '{cid}'")
            seen_ids.add(cid)

            cat = meta.get("category", "")
            if cat not in VALID_COMPONENT_CATEGORIES:
                errors.append(f"[{cid}] Invalid component category '{cat}'")

            if meta.get("sourceFile") != rel:
                errors.append(f"[{cid}] sourceFile '{meta.get('sourceFile')}' does not match actual file '{rel}'")

            for req in ("title", "tagline", "triggers", "tokens"):
                if not str(meta.get(req, "")).strip():
                    errors.append(f"[{cid}] Missing required component field '{req}'")

            controls = meta.get("controls") or []
            if not controls:
                errors.append(f"[{cid}] Component must declare at least 1 playground control")
            for c in controls:
                validate_control(cid, c, errors)

            dn = meta.get("designNotes") or {}
            for dn_req in ("problem", "states", "motionPrinciple", "useWhen", "avoidWhen", "decisions", "accessibility"):
                val = dn.get(dn_req)
                if not val:
                    errors.append(f"[{cid}] Missing required designNotes.{dn_req}")

            if "getExportCode(" not in raw_block:
                errors.append(f"[{cid}] Component missing standalone getExportCode() implementation")

            if cid in COMPONENT_CSS_FILES:
                css_path = ROOT / COMPONENT_CSS_FILES[cid]
                if not css_path.exists():
                    errors.append(f"[{cid}] Missing component CSS file: {COMPONENT_CSS_FILES[cid]}")
                    css_block = ""
                else:
                    css_block = css_path.read_text(encoding="utf-8").strip()
                    if len(css_block) < 100:
                        errors.append(f"[{cid}] Extracted component CSS unexpectedly short")
            elif cid not in COMPONENT_CSS_ANCHORS:
                errors.append(f"[{cid}] Missing component CSS anchor mapping")
                css_block = ""
            else:
                css_block = slice_between(comp_css, *COMPONENT_CSS_ANCHORS[cid])
                if len(css_block) < 100:
                    errors.append(f"[{cid}] Extracted component CSS unexpectedly short")

            if len(raw_block) < 400:
                errors.append(f"[{cid}] Component implementation too short")
            check_no_placeholders(cid, [meta.get("title", ""), meta.get("tagline", ""), raw_block], errors)

            comp_css_rel = COMPONENT_CSS_FILES.get(cid, "assets/css/components.css")
            comp_entry = {
                "id": cid,
                "title": meta["title"],
                "category": cat,
                "tagline": meta["tagline"],
                "triggers": meta["triggers"],
                "tokens": meta["tokens"],
                "sourceFile": rel,
                "cssFile": comp_css_rel,
                "sourceUrl": f"{BASE_URL}/{rel}",
                "cssUrl": f"{BASE_URL}/{comp_css_rel}",
                "hasFactory": bool(meta.get("integrationGuide")),
                "capabilities": meta.get("capabilities", {"reset": True, "replay": False, "pause": False}),
                "controls": controls,
                "designNotes": dn,
                "standaloneCodeReady": True,
                "previewUrl": f"{BASE_URL}/components.html#{cid}",
                "detailUrl": f"{BASE_URL}/component.html?id={cid}",
                "sharedShellCss": shared_widget_css,
                "css": css_block,
                "js": js_text.strip(),
            }
            if meta.get("designDependencies"):
                comp_entry["designDependencies"] = meta["designDependencies"]
            if meta.get("integrationGuide"):
                comp_entry["integrationGuide"] = meta["integrationGuide"]
            components.append(comp_entry)

    if errors:
        return None, errors

    registry = {
        "schemaVersion": "2.1.0",
        "brand": "K motion",
        "name": "motion-lab",
        "title": "K motion (Motion Lab)",
        "description": f"Zero-dependency interactive UI motion studies ({len(motions)}) and tactile UI components ({len(components)}) with dedicated detail playgrounds, standalone code exports, Design System V1 (249 tokens, 18 primitives), Agent Skill, and MCP server.",
        "homepage": f"{BASE_URL}/",
        "repository": REPO_URL,
        "catalogIndex": f"{BASE_URL}/catalog-index.json",
        "designSystemSpec": f"{BASE_URL}/design-system/spec.json",
        "llmsTxt": f"{BASE_URL}/llms.txt",
        "llmsFullTxt": f"{BASE_URL}/llms-full.txt",
        "skillUrl": f"{REPO_URL}/blob/main/skills/motion-lab/SKILL.md",
        "counts": {
            "motions": len(motions),
            "components": len(components),
            "totalBlocks": len(motions) + len(components),
            "easings": len(TOKENS["easings"]),
            "durations": len(TOKENS["durations"]),
        },
        "principles": PRINCIPLES,
        "tokens": TOKENS,
        "reducedMotionCss": reduced_motion_css,
        "motions": motions,
        "components": components,
    }
    registry_str = json.dumps(registry, indent=2, ensure_ascii=False) + "\n"

    # Build lightweight catalog-index.json (~30 KB) for fast Home / Gallery / Cmd+K / on-demand loading
    compact_ids = {
        "luma-control", "pulse-climate", "optical-control", "orbit-flight",
        "tempo-audio", "focus-timer", "telemetry-matrix", "chroma-mesh",
        "forge-deploy", "shelf-books", "relay-triage", "dynamic-status",
        "voice-dictation-bar", "floating-toolbar",
    }
    catalog_index = {
        "schemaVersion": "3.0.0",
        "brand": "K motion",
        "name": "motion-lab",
        "counts": registry["counts"],
        "easings": TOKENS["easings"],
        "durations": TOKENS["durations"],
        "motions": [
            {
                "id": m["id"],
                "title": m["title"],
                "category": m["category"],
                "specLabel": m["specLabel"],
                "tagline": m["tagline"],
                "triggers": m["triggers"],
                "defaultEasing": m["defaultEasing"],
                "sourceFile": m["sourceFile"],
                "cssFile": STUDY_CSS_FILES[m["id"]][0] if m["id"] in STUDY_CSS_FILES else "assets/css/studies.css",
                "workbenchUrl": f"study.html?id={m['id']}",
            }
            for m in motions
        ],
        "components": [
            {
                "id": c["id"],
                "title": c["title"],
                "category": c["category"],
                "tagline": c["tagline"],
                "triggers": c["triggers"],
                "tokens": c["tokens"],
                "sourceFile": c["sourceFile"],
                "cssFile": COMPONENT_CSS_FILES.get(c["id"], "assets/css/components.css"),
                "detailUrl": f"component.html?id={c['id']}",
                "presentationMode": "compact" if c["id"] in compact_ids else "context",
                "hasFactory": bool(c.get("integrationGuide")),
            }
            for c in components
        ],
    }
    catalog_index_str = json.dumps(catalog_index, separators=(",", ":"), ensure_ascii=False) + "\n"

    # Build llms.txt
    llms_lines = [
        "# K motion (motion-lab)",
        "",
        f"> Zero-dependency interactive UI motion laboratory and component catalog ({len(motions)} live motion studies + {len(components)} interactive UI components + 249 design tokens + 18 reusable primitives + {len(TOKENS['easings'])} easing curves), ready for humans and AI coding agents (Claude Code, Cursor, Codex, Antigravity) via `catalog-index.json`, `llms.txt`, `registry.json`, Agent Skill, or stdio MCP server.",
        "",
        "## Machine-Readable Endpoints",
        f"- [Lightweight Catalog Index (~50 KB, Recommended First Fetch)]({BASE_URL}/catalog-index.json): Compact JSON with all {len(components)} components and {len(motions)} studies, categories, `sourceFile`/`cssFile` URLs, `hasFactory`, and `presentationMode`.",
        f"- [Design System V1 Spec (249 Tokens & 18 Primitives)]({BASE_URL}/design-system/spec.json): Structured tokens, semantic Light/Dark themes, and primitive specs (CSS: `{BASE_URL}/assets/css/tokens.generated.css`, `{BASE_URL}/assets/css/primitives.css`).",
        f"- [Complete Registry JSON (Full Source)]({BASE_URL}/registry.json): Full structured JSON containing complete CSS and untruncated JS source, controls, design notes, and integration guides.",
        f"- [Full Single-File Reference]({BASE_URL}/llms-full.txt): Complete Markdown dump of every token, motion study, and interactive component.",
        f"- [Agent Skill (SKILL.md)]({REPO_URL}/blob/main/skills/motion-lab/SKILL.md): Installable skill instructions for Claude Code, Cursor, Codex, and Antigravity.",
        f"- [MCP Server & Setup Guide]({BASE_URL}/ai.html): Copy-paste NDJSON stdio MCP setup for Python (`mcp/motion-lab-mcp.py`) and Node.js (`mcp/motion-lab-mcp.mjs`).",
        "",
        "## Live Interactive Pages",
        f"- [K motion Home (Curated Live Showcase)]({BASE_URL}/index.html): Live interactive editorial showcase with direct access to components, studies, and design foundations.",
        f"- [Interactive UI Components ({len(components)} Components)]({BASE_URL}/components.html): 4:3 gallery linking to adaptive detail playgrounds (`component.html?id=<slug>`).",
        f"- [Motion Studies Gallery ({len(motions)} Studies)]({BASE_URL}/studies.html): 4:3 gallery across all 9 motion categories linking to `study.html?id=<slug>`.",
        f"- [Motion Workbench]({BASE_URL}/study.html?id=sheet-snap-detents): Live parameter sliders, dynamic-Y cubic-bezier plot, slow-motion (`1x` / `0.5x` / `0.25x`), rapid interrupt, and reduced-motion simulator.",
        f"- [Design System Browser & Curve Lab]({BASE_URL}/tokens.html): Live 249 tokens browser, 18 interactive primitives, and synchronized 6-curve race track (`tokens.html#curves`).",
        "",
        f"## {len(motions)} Motion Studies",
    ]
    for m in motions:
        llms_lines.append(f"- [{m['title']}]({m['workbenchUrl']}) (`{m['id']}` · {m['category']} · {m['specLabel']}): {m['tagline']}")

    llms_lines += ["", f"## {len(components)} Interactive UI Components"]
    for c in components:
        llms_lines.append(f"- [{c['title']}]({c['detailUrl']}) (`{c['id']}` · {c['category']}): {c['tagline']}")

    llms_lines += [
        "",
        "## Core Motion Tokens",
        "```css",
        TOKENS["cssRootBlock"],
        "```",
        "",
        "## MCP Tools & Resources (`mcp/motion-lab-mcp.py` / `mcp/motion-lab-mcp.mjs` — 8 Tools / 4 Resources)",
        "- `list_motions(category?)`: List all 44 motion studies with specs and workbench URLs.",
        "- `get_motion_spec(id)`: Return exact tokens, rationale, CSS, and JS implementation for one study.",
        "- `list_components(category?)`: List all 30 interactive UI components with triggers, tokens, and detail URLs.",
        "- `get_component_code(id)`: Return complete CSS, untruncated JS, controls, and design notes for one component.",
        "- `get_easing_tokens()`: Return all 6 cubic-bezier curves, 7 durations, and `:root` CSS block.",
        "- `get_design_system(section?)`: Return Design System V1 architecture, foundations, and 18 primitives catalog.",
        "- `lookup_design_tokens(category?, query?)`: Search 249 three-tier `--ml-*` design tokens.",
        "- `get_primitive_spec(id?)`: Return specification, states, and `.ml-p-*` usage for any of the 18 UI primitives.",
        "- Resources: `motion-lab://registry`, `motion-lab://tokens`, `motion-lab://llms`, `motion-lab://design-system`.",
        "",
    ]
    llms_str = "\n".join(llms_lines)

    # Build llms-full.txt
    full_lines = [
        "# K motion (motion-lab) — Complete AI Reference",
        "",
        f"- Live Site: {BASE_URL}/",
        f"- Lightweight Catalog Index (~50 KB): {BASE_URL}/catalog-index.json",
        f"- Design System V1 Spec: {BASE_URL}/design-system/spec.json",
        f"- Registry JSON: {BASE_URL}/registry.json",
        f"- Repository: {REPO_URL}",
        f"- Inventory: {len(motions)} interactive motion studies + {len(components)} interactive UI components + {len(TOKENS['easings'])} easing curves + {len(TOKENS['durations'])} duration tokens (zero runtime dependencies).",
        "",
        "## Design Principles",
    ]
    for p in PRINCIPLES:
        full_lines.append(f"- {p}")
    full_lines += [
        "",
        "## Core CSS Tokens",
        "```css",
        TOKENS["cssRootBlock"],
        "```",
        "",
        "## Reduced-Motion Guard",
        "```css",
        reduced_motion_css,
        "```",
        "",
        "---",
        "",
        f"## {len(motions)} Interactive Motion Studies",
        "",
    ]
    for m in motions:
        full_lines += [
            f"### {m['title']} (`{m['id']}`)",
            f"- **Category**: {m['category']} | **Spec**: {m['specLabel']} | **Triggers**: {m['triggers']}",
            f"- **Default Easing**: `{m['defaultEasing']}` | **Source**: `{m['sourceFile']}`",
            f"- **Workbench**: {m['workbenchUrl']}",
            f"- **Rationale**: {m['notes']}",
            "",
            "#### CSS",
            "```css",
            m["css"],
            "```",
            "",
            "#### JS Module",
            "```js",
            m["js"],
            "```",
            "",
        ]

    full_lines += [
        "---",
        "",
        f"## {len(components)} Interactive UI Components",
        "",
        "### Shared Widget Shell CSS",
        "```css",
        shared_widget_css,
        "```",
        "",
    ]
    for c in components:
        dn = c["designNotes"]
        full_lines += [
            f"### {c['title']} (`{c['id']}`)",
            f"- **Category**: {c['category']} | **Triggers**: {c['triggers']}",
            f"- **Tokens**: `{c['tokens']}` | **Source**: `{c['sourceFile']}`",
            f"- **Detail Playground**: {c['detailUrl']}",
            f"- **Problem Solved**: {dn['problem']}",
            f"- **Motion Principle**: {dn['motionPrinciple']}",
            "",
            "#### CSS",
            "```css",
            c["css"],
            "```",
            "",
            "#### JS Module (Includes Standalone Exporter)",
            "```js",
            c["js"],
            "```",
            "",
        ]
    llms_full_str = "\n".join(full_lines)

    # Sync auto-managed catalog index inside skills/motion-lab/SKILL.md
    skill_path = ROOT / "skills/motion-lab/SKILL.md"
    skill_orig = skill_path.read_text(encoding="utf-8")
    start_tag = "<!-- AUTO-GENERATED:CATALOG:START -->"
    end_tag = "<!-- AUTO-GENERATED:CATALOG:END -->"
    if start_tag not in skill_orig or end_tag not in skill_orig:
        errors.append("skills/motion-lab/SKILL.md missing AUTO-GENERATED:CATALOG markers")
        return None, errors

    by_m_cat = defaultdict(list)
    for m in motions:
        by_m_cat[m["category"]].append(f"`{m['id']}` ([workbench]({m['workbenchUrl']}), {m['specLabel']})")
    by_c_cat = defaultdict(list)
    for c in components:
        factory_tag = ", factory" if c.get("hasFactory") else ""
        by_c_cat[c["category"]].append(f"`{c['id']}` ([detail]({c['detailUrl']}){factory_tag})")

    cat_block = [
        start_tag,
        f"## 3. Catalog Index ({len(motions) + len(components)} Live Building Blocks)",
        "",
        f"### {len(motions)} Motion Studies (`get_motion_spec(id)` via MCP or `registry.json`)",
    ]
    for cat, items in by_m_cat.items():
        cat_block.append(f"- **{cat}**: {', '.join(items)}")
    cat_block += ["", f"### {len(components)} Interactive UI Components (`get_component_code(id)` via MCP or `registry.json`)"]
    for cat, items in by_c_cat.items():
        cat_block.append(f"- **{cat}**: {', '.join(items)}")
    cat_block.append(end_tag)

    s_idx = skill_orig.index(start_tag)
    e_idx = skill_orig.index(end_tag) + len(end_tag)
    skill_new = skill_orig[:s_idx] + "\n".join(cat_block) + skill_orig[e_idx:]

    return {
        "registry.json": registry_str,
        "catalog-index.json": catalog_index_str,
        "llms.txt": llms_str,
        "llms-full.txt": llms_full_str,
        "skills/motion-lab/SKILL.md": skill_new,
        "_meta": registry["counts"],
    }, []


def sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]


def main():
    parser = argparse.ArgumentParser(description="Build & validate Motion Lab registry and AI discovery files.")
    parser.add_argument("--check", action="store_true", help="Validate consistency and determinism without modifying files.")
    parser.add_argument("--staging-dir", type=str, default="", help="Write generated files to an isolated staging directory for pre-acceptance verification.")
    args = parser.parse_args()

    out1, errors = build_artifacts()
    if errors:
        print("VALIDATION FAILED:", file=sys.stderr)
        for err in errors:
            print("  -", err, file=sys.stderr)
        sys.exit(1)

    # Repeat-build determinism check
    out2, _ = build_artifacts()
    targets = ["registry.json", "catalog-index.json", "llms.txt", "llms-full.txt", "skills/motion-lab/SKILL.md"]
    for t in targets:
        if out1[t] != out2[t]:
            print(f"DETERMINISM FAILURE: repeat build differed for {t}", file=sys.stderr)
            sys.exit(1)

    if args.staging_dir:
        stage_root = Path(args.staging_dir)
        for t in targets:
            dest = stage_root / t
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(out1[t], encoding="utf-8")
        print("STAGING REGISTRY BUILD PASSED (formal repo untouched):", out1["_meta"])
        for t in targets:
            print(f"  {t:30s} {len(out1[t].encode('utf-8')):8d} bytes  sha256={sha256(out1[t])}")
        return

    if args.check:
        stale = []
        for t in targets:
            disk = (ROOT / t).read_text(encoding="utf-8") if (ROOT / t).exists() else ""
            if disk != out1[t]:
                stale.append(t)
        if stale:
            print(f"CHECK FAILED — out-of-sync files: {', '.join(stale)}", file=sys.stderr)
            sys.exit(1)
        print("REGISTRY CHECK PASSED (all validations + determinism + disk sync OK):", out1["_meta"])
        for t in targets:
            print(f"  {t:30s} {len(out1[t].encode('utf-8')):8d} bytes  sha256={sha256(out1[t])}")
        return

    for t in targets:
        (ROOT / t).write_text(out1[t], encoding="utf-8")

    print("REGISTRY BUILD PASSED (all validations + repeat-build determinism OK):", out1["_meta"])
    for t in targets:
        print(f"  {t:30s} {len(out1[t].encode('utf-8')):8d} bytes  sha256={sha256(out1[t])}")


if __name__ == "__main__":
    main()
