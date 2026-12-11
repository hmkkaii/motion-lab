#!/usr/bin/env python3
"""
K motion (motion-lab) v3.0.0 — Zero-Dependency Stdio MCP Server (Python 3)

Exposes K motion (motion-lab)'s 44 interactive motion studies, 30 interactive UI components,
249 Design System V1 tokens, and 18 reusable UI primitives to Claude Code, Cursor,
Codex, Antigravity, and any MCP-compatible AI client over official MCP stdio
Newline-Delimited JSON (NDJSON, JSON-RPC 2.0), with fallback compatibility for
Content-Length framed clients.

Tools (8):
  - list_motions(category?)
  - get_motion_spec(id)
  - list_components(category?)
  - get_component_code(id)
  - get_easing_tokens()
  - get_design_system(section?)
  - lookup_design_tokens(category?, query?)
  - get_primitive_spec(id?)

Resources (4):
  - motion-lab://registry
  - motion-lab://tokens
  - motion-lab://llms
  - motion-lab://design-system
"""
import json
import os
import sys
import urllib.request
from pathlib import Path

SERVER_INFO = {
    "name": "motion-lab",
    "version": "3.0.0",
}
SUPPORTED_PROTOCOL_VERSIONS = (
    "2025-06-18",
    "2025-03-26",
    "2024-11-05",
)
DEFAULT_PROTOCOL_VERSION = "2025-06-18"
USER_AGENT = "motion-lab-mcp/3.0"

REMOTE_REGISTRY_URL = "https://hmkkaii.github.io/motion-lab/registry.json"
REMOTE_LLMS_URL = "https://hmkkaii.github.io/motion-lab/llms.txt"
REMOTE_DS_SPEC_URL = "https://hmkkaii.github.io/motion-lab/design-system/spec.json"

REPO_ROOT = Path(__file__).resolve().parent.parent
LOCAL_REGISTRY = (
    Path(os.environ["MOTION_LAB_REGISTRY_PATH"])
    if os.environ.get("MOTION_LAB_REGISTRY_PATH")
    else REPO_ROOT / "registry.json"
)
LOCAL_LLMS = (
    Path(os.environ["MOTION_LAB_LLMS_PATH"])
    if os.environ.get("MOTION_LAB_LLMS_PATH")
    else REPO_ROOT / "llms.txt"
)
LOCAL_DS_SPEC = (
    Path(os.environ["MOTION_LAB_DS_SPEC_PATH"])
    if os.environ.get("MOTION_LAB_DS_SPEC_PATH")
    else REPO_ROOT / "design-system" / "spec.json"
)

_REGISTRY_CACHE = None
_DS_SPEC_CACHE = None


def negotiate_protocol_version(client_version):
    if isinstance(client_version, str) and client_version in SUPPORTED_PROTOCOL_VERSIONS:
        return client_version
    return DEFAULT_PROTOCOL_VERSION


def fetch_remote_text(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=10) as resp:
        return resp.read().decode("utf-8")


def load_design_system():
    global _DS_SPEC_CACHE
    if _DS_SPEC_CACHE is not None:
        return _DS_SPEC_CACHE
    if LOCAL_DS_SPEC.exists():
        _DS_SPEC_CACHE = json.loads(LOCAL_DS_SPEC.read_text(encoding="utf-8"))
        return _DS_SPEC_CACHE
    _DS_SPEC_CACHE = json.loads(fetch_remote_text(REMOTE_DS_SPEC_URL))
    return _DS_SPEC_CACHE


def load_registry():
    global _REGISTRY_CACHE
    if _REGISTRY_CACHE is not None:
        return _REGISTRY_CACHE
    if LOCAL_REGISTRY.exists():
        _REGISTRY_CACHE = json.loads(LOCAL_REGISTRY.read_text(encoding="utf-8"))
        return _REGISTRY_CACHE
    _REGISTRY_CACHE = json.loads(fetch_remote_text(REMOTE_REGISTRY_URL))
    return _REGISTRY_CACHE


def load_llms_txt():
    if LOCAL_LLMS.exists():
        return LOCAL_LLMS.read_text(encoding="utf-8")
    return fetch_remote_text(REMOTE_LLMS_URL)


TOOLS = [
    {
        "name": "list_motions",
        "description": "List K motion (motion-lab)'s 44 interactive UI motion studies with category, timing spec, triggers, easing curve, and live workbench URL. Optionally filter by category.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {
                    "type": "string",
                    "description": "Optional category filter: Surfaces, Navigation, Feedback, Micro-Motion, Text Motion, Scroll Motion, Layout Motion, Micro Interaction, or Spatial Motion."
                }
            },
            "additionalProperties": False
        }
    },
    {
        "name": "get_motion_spec",
        "description": "Get full implementation details for a specific K motion (motion-lab) motion study (exact CSS, Vanilla JS controller, tunable CSS variables, easing curve, rationale, and reduced-motion guard).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {
                    "type": "string",
                    "description": "Motion study slug, e.g. adaptive-card, origin-menu, scale-dialog, sliding-tabs, accordion-disclosure, page-transition, toast-stack, validation-shake, confirm-check, spring-like, drum-counter, hover-cluster, streaming-content-reveal, sheet-snap-detents, sidebar-rail-morph, drag-drop-placement."
                }
            },
            "required": ["id"],
            "additionalProperties": False
        }
    },
    {
        "name": "list_components",
        "description": "List K motion (motion-lab)'s 30 interactive UI components with category, triggers, motion tokens, and live preview URL. Optionally filter by category.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {
                    "type": "string",
                    "description": "Optional category filter: Controls, Cards, Media, Creative, Productivity, Developer, AI Interface, Navigation, Overlay, or Feedback."
                }
            },
            "additionalProperties": False
        }
    },
    {
        "name": "get_component_code",
        "description": "Get complete zero-dependency CSS (shared widget shell + component CSS), Vanilla JS + HTML implementation, controls, design notes, and design dependencies for one of K motion (motion-lab)'s 30 interactive UI components.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {
                    "type": "string",
                    "description": "Component slug, e.g. pulse-climate, orbit-flight, tempo-audio, chroma-mesh, focus-timer, forge-deploy, ai-composer, streaming-response, command-palette, floating-toolbar, bottom-action-sheet, dynamic-status, morphing-sidebar, file-tree-explorer, voice-dictation-bar."
                }
            },
            "required": ["id"],
            "additionalProperties": False
        }
    },
    {
        "name": "get_easing_tokens",
        "description": "Return K motion (motion-lab)'s 6 core cubic-bezier easing curves, 7 semantic duration tokens, ready-to-paste :root CSS block, and 5 motion engineering principles.",
        "inputSchema": {
            "type": "object",
            "properties": {},
            "additionalProperties": False
        }
    },
    {
        "name": "get_design_system",
        "description": "Return K motion (motion-lab) Design System V1 foundations (249 --ml-* tokens, 18 primitives), System UI vs Expressive UI rules, local token extension protocol, and the 6-step Agent workflow.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "section": {
                    "type": "string",
                    "description": "Optional section: all, foundations, rules, workflow, or localTokenProtocol."
                }
            },
            "additionalProperties": False
        }
    },
    {
        "name": "lookup_design_tokens",
        "description": "Query K motion (motion-lab) Design System V1's 249 three-tier --ml-* tokens (spacing, radius, typography, light, dark, layout, icon, motion, componentTokens).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "category": {
                    "type": "string",
                    "description": "Optional category: spacing, radius, typography, light, dark, layout, icon, motion, or componentTokens."
                },
                "query": {
                    "type": "string",
                    "description": "Optional substring filter matching token name or value (e.g. 'accent', 'focus', 'space', 'dur')."
                }
            },
            "additionalProperties": False
        }
    },
    {
        "name": "get_primitive_spec",
        "description": "List K motion (motion-lab)'s 18 reusable zero-dependency UI Primitives (Button, Input, Slider, Toggle, Segmented Control, Dialog, etc.) or fetch full CSS/JS usage spec for one primitive ID.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "id": {
                    "type": "string",
                    "description": "Optional primitive ID (e.g. button, segmented-control, dialog, badge). Omit to list all 18."
                }
            },
            "additionalProperties": False
        }
    }
]

RESOURCES = [
    {
        "uri": "motion-lab://registry",
        "name": "K motion (motion-lab) Complete Registry (JSON)",
        "description": "All 44 motion studies, 30 interactive UI components, and tokens in structured JSON.",
        "mimeType": "application/json"
    },
    {
        "uri": "motion-lab://tokens",
        "name": "K motion (motion-lab) Core CSS Tokens",
        "description": "Ready-to-paste :root CSS duration and cubic-bezier easing tokens.",
        "mimeType": "text/css"
    },
    {
        "uri": "motion-lab://llms",
        "name": "K motion (motion-lab) llms.txt Index",
        "description": "Concise Markdown index of K motion (motion-lab) endpoints, studies, and components.",
        "mimeType": "text/markdown"
    },
    {
        "uri": "motion-lab://design-system",
        "name": "K motion (motion-lab) Design System V1 Spec (JSON)",
        "description": "Single-source-of-truth 249 three-tier --ml-* tokens, 18 Primitives, System vs Expressive UI rules, and local token extension protocol.",
        "mimeType": "application/json"
    }
]


def call_tool(name, args):
    args = args if isinstance(args, dict) else {}

    if name == "list_motions":
        reg = load_registry()
        cat = str(args.get("category") or "").strip().lower()
        items = reg["motions"]
        if cat and cat != "all":
            items = [m for m in items if m["category"].lower() == cat]
        summary = [
            {
                "id": m["id"],
                "title": m["title"],
                "category": m["category"],
                "specLabel": m["specLabel"],
                "defaultEasing": m["defaultEasing"],
                "triggers": m["triggers"],
                "tagline": m["tagline"],
                "workbenchUrl": m["workbenchUrl"],
            }
            for m in items
        ]
        return {"content": [{"type": "text", "text": json.dumps({"count": len(summary), "motions": summary}, indent=2, ensure_ascii=False)}]}

    if name == "get_motion_spec":
        reg = load_registry()
        mid = str(args.get("id") or "").strip().lower()
        match = next((m for m in reg["motions"] if m["id"].lower() == mid), None)
        if not match:
            valid = ", ".join(m["id"] for m in reg["motions"])
            return {"isError": True, "content": [{"type": "text", "text": f"Unknown motion study '{mid}'. Valid IDs: {valid}"}]}
        payload = dict(match)
        payload["tokensCss"] = reg["tokens"]["cssRootBlock"]
        payload["reducedMotionCss"] = reg["reducedMotionCss"]
        return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}

    if name == "list_components":
        reg = load_registry()
        cat = str(args.get("category") or "").strip().lower()
        items = reg["components"]
        if cat and cat != "all":
            items = [c for c in items if c["category"].lower() == cat]
        summary = [
            {
                "id": c["id"],
                "title": c["title"],
                "category": c["category"],
                "triggers": c["triggers"],
                "tokens": c["tokens"],
                "tagline": c["tagline"],
                "previewUrl": c["previewUrl"],
                "detailUrl": c.get("detailUrl", c["previewUrl"]),
                "sourceFile": c.get("sourceFile", ""),
                "standaloneCodeReady": bool(c.get("standaloneCodeReady", False)),
            }
            for c in items
        ]
        return {"content": [{"type": "text", "text": json.dumps({"count": len(summary), "components": summary}, indent=2, ensure_ascii=False)}]}

    if name == "get_component_code":
        reg = load_registry()
        cid = str(args.get("id") or "").strip().lower()
        match = next((c for c in reg["components"] if c["id"].lower() == cid), None)
        if not match:
            valid = ", ".join(c["id"] for c in reg["components"])
            return {"isError": True, "content": [{"type": "text", "text": f"Unknown component '{cid}'. Valid IDs: {valid}"}]}
        payload = dict(match)
        payload["tokensCss"] = reg["tokens"]["cssRootBlock"]
        payload["reducedMotionCss"] = reg["reducedMotionCss"]
        return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}

    if name == "get_easing_tokens":
        reg = load_registry()
        payload = {
            "tokens": reg["tokens"],
            "principles": reg["principles"],
            "reducedMotionCss": reg["reducedMotionCss"],
            "curveLabUrl": f"{reg['homepage']}tokens.html",
        }
        return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}

    if name == "get_design_system":
        ds = load_design_system()
        sec = str(args.get("section") or "all").strip().lower()
        if sec == "foundations":
            payload = {"version": ds.get("version"), "foundations": ds.get("foundations")}
        elif sec == "rules":
            payload = {"architecture": ds.get("architecture"), "localTokenExtensionProtocol": ds.get("localTokenExtensionProtocol")}
        elif sec == "workflow":
            payload = {"agentWorkflow": ds.get("agentWorkflow")}
        elif sec == "localtokenprotocol":
            payload = ds.get("localTokenExtensionProtocol")
        else:
            payload = ds
        return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}

    if name == "lookup_design_tokens":
        ds = load_design_system()
        f = ds.get("foundations", {})
        buckets = {
            "spacing": {**f.get("spacing", {}), **f.get("semanticSpacing", {})},
            "radius": {**f.get("radius", {}), **f.get("semanticRadius", {})},
            "light": f.get("themes", {}).get("light", {}),
            "dark": f.get("themes", {}).get("dark", {}),
            "layout": {f"--ml-layout-{k}": v for k, v in f.get("layout", {}).items()},
            "icon": {f"--ml-icon-{k}": v for k, v in f.get("icon", {}).items()},
            "motion": {
                **{f"--ml-dur-{k}": v for k, v in f.get("motion", {}).get("durations", {}).items()},
                **{f"--ml-ease-{k}": v for k, v in f.get("motion", {}).get("easings", {}).items()},
            },
            "componentTokens": f.get("componentTokens", {}),
        }
        cat = str(args.get("category") or "").strip().lower()
        q = str(args.get("query") or "").strip().lower()
        out = {}
        for bname, mapping in buckets.items():
            if cat and cat != "all" and bname.lower() != cat:
                continue
            matched = {k: v for k, v in mapping.items() if not q or q in k.lower() or q in str(v).lower()}
            if matched:
                out[bname] = matched
        if cat == "typography" or (not cat and (not q or "text" in q or "type" in q or "font" in q)):
            out["typography"] = f.get("typography", {})
        return {"content": [{"type": "text", "text": json.dumps({"matches": out}, indent=2, ensure_ascii=False)}]}

    if name == "get_primitive_spec":
        ds = load_design_system()
        prims = ds.get("primitives", [])
        pid = str(args.get("id") or "").strip().lower()
        if not pid:
            payload = {
                "count": len(prims),
                "countsTowardShowcase30": False,
                "primitivesCss": ds.get("primitivesCss"),
                "primitivesJs": ds.get("primitivesJs"),
                "primitives": prims,
            }
            return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}
        match = next((p for p in prims if p["id"].lower() == pid), None)
        if not match:
            valid = ", ".join(p["id"] for p in prims)
            return {"isError": True, "content": [{"type": "text", "text": f"Unknown primitive '{pid}'. Valid IDs: {valid}"}]}
        payload = dict(match)
        payload["includeFiles"] = [ds.get("generatedCss"), ds.get("primitivesCss"), ds.get("primitivesJs")]
        payload["exampleJs"] = f"const inst = {match['jsFactory']}({{ /* options */ }});\ncontainer.appendChild(inst.el);\n// On unmount:\ninst.destroy();"
        return {"content": [{"type": "text", "text": json.dumps(payload, indent=2, ensure_ascii=False)}]}

    return {"isError": True, "content": [{"type": "text", "text": f"Unknown tool: {name}"}]}


def read_resource(uri):
    if uri == "motion-lab://registry":
        reg = load_registry()
        return {"contents": [{"uri": uri, "mimeType": "application/json", "text": json.dumps(reg, indent=2, ensure_ascii=False)}]}
    if uri == "motion-lab://tokens":
        reg = load_registry()
        return {"contents": [{"uri": uri, "mimeType": "text/css", "text": reg["tokens"]["cssRootBlock"] + "\n\n" + reg["reducedMotionCss"]}]}
    if uri == "motion-lab://llms":
        return {"contents": [{"uri": uri, "mimeType": "text/markdown", "text": load_llms_txt()}]}
    if uri == "motion-lab://design-system":
        return {"contents": [{"uri": uri, "mimeType": "application/json", "text": json.dumps(load_design_system(), indent=2, ensure_ascii=False)}]}
    return None


def handle_message(msg):
    if not isinstance(msg, dict):
        return {"jsonrpc": "2.0", "id": None, "error": {"code": -32600, "message": "Invalid Request"}}

    method = msg.get("method")
    req_id = msg.get("id")
    params = msg.get("params") if isinstance(msg.get("params"), dict) else {}

    # Notifications have no id and expect no response
    if method == "notifications/initialized" or (req_id is None and isinstance(method, str) and method.startswith("notifications/")):
        return None

    if method == "initialize":
        negotiated = negotiate_protocol_version(params.get("protocolVersion"))
        return {
            "jsonrpc": "2.0",
            "id": req_id,
            "result": {
                "protocolVersion": negotiated,
                "capabilities": {
                    "tools": {"listChanged": False},
                    "resources": {"subscribe": False, "listChanged": False},
                },
                "serverInfo": SERVER_INFO,
            },
        }

    if method == "ping":
        return {"jsonrpc": "2.0", "id": req_id, "result": {}}

    if method == "tools/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}}

    if method == "tools/call":
        result = call_tool(params.get("name"), params.get("arguments"))
        return {"jsonrpc": "2.0", "id": req_id, "result": result}

    if method == "resources/list":
        return {"jsonrpc": "2.0", "id": req_id, "result": {"resources": RESOURCES}}

    if method == "resources/read":
        uri = params.get("uri")
        res = read_resource(uri)
        if res is None:
            return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32602, "message": f"Unknown resource URI: {uri}"}}
        return {"jsonrpc": "2.0", "id": req_id, "result": res}

    if req_id is not None:
        return {"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}
    return None


def write_response(resp, framed=False):
    payload = json.dumps(resp, ensure_ascii=False, separators=(",", ":"))
    data = payload.encode("utf-8")
    if framed:
        header = f"Content-Length: {len(data)}\r\n\r\n".encode("ascii")
        sys.stdout.buffer.write(header + data)
    else:
        sys.stdout.buffer.write(data + b"\n")
    sys.stdout.buffer.flush()


def read_exact(stream, length):
    chunks = []
    remaining = length
    while remaining > 0:
        chunk = stream.read(remaining)
        if not chunk:
            break
        chunks.append(chunk)
        remaining -= len(chunk)
    return b"".join(chunks)


def main():
    stdin = sys.stdin.buffer
    while True:
        line = stdin.readline()
        if not line:
            break
        stripped = line.strip()
        if not stripped:
            continue

        framed = False
        raw = None
        if stripped.lower().startswith(b"content-length:"):
            framed = True
            try:
                length = int(stripped.split(b":", 1)[1].strip())
                if length < 0:
                    raise ValueError("negative Content-Length")
            except Exception as exc:
                write_response(
                    {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Parse error: invalid Content-Length ({exc})"}},
                    framed=True,
                )
                continue
            # Read remaining headers until blank line
            while True:
                h = stdin.readline()
                if not h or h in (b"\r\n", b"\n"):
                    break
            raw = read_exact(stdin, length)
            if len(raw) < length:
                break
        else:
            raw = stripped

        try:
            msg = json.loads(raw.decode("utf-8"))
        except Exception as exc:
            write_response(
                {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Parse error: {exc}"}},
                framed=framed,
            )
            continue

        try:
            resp = handle_message(msg)
            if resp is not None:
                write_response(resp, framed=framed)
        except Exception as exc:
            if isinstance(msg, dict) and msg.get("id") is not None:
                write_response(
                    {"jsonrpc": "2.0", "id": msg.get("id"), "error": {"code": -32603, "message": f"Internal error: {exc}"}},
                    framed=framed,
                )


if __name__ == "__main__":
    main()
