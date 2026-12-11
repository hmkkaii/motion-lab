#!/usr/bin/env node
/**
 * K motion (motion-lab) v3.0.0 — Zero-Dependency Stdio MCP Server (Node.js >= 18 ESM)
 *
 * Exposes K motion (motion-lab)'s 44 interactive motion studies, 30 interactive UI components,
 * 249 Design System V1 tokens, and 18 reusable UI primitives to Claude Code, Cursor,
 * Codex, Antigravity, and any MCP-compatible AI client over official MCP stdio
 * Newline-Delimited JSON (NDJSON, JSON-RPC 2.0), with fallback compatibility for
 * Content-Length framed clients.
 *
 * Tools (8):
 *   - list_motions(category?)
 *   - get_motion_spec(id)
 *   - list_components(category?)
 *   - get_component_code(id)
 *   - get_easing_tokens()
 *   - get_design_system(section?)
 *   - lookup_design_tokens(category?, query?)
 *   - get_primitive_spec(id?)
 *
 * Resources (4):
 *   - motion-lab://registry
 *   - motion-lab://tokens
 *   - motion-lab://llms
 *   - motion-lab://design-system
 */
import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");

const SERVER_INFO = {
  name: "motion-lab",
  version: "3.0.0"
};
const SUPPORTED_PROTOCOL_VERSIONS = [
  "2025-06-18",
  "2025-03-26",
  "2024-11-05"
];
const DEFAULT_PROTOCOL_VERSION = "2025-06-18";
const USER_AGENT = "motion-lab-mcp/3.0";

const REMOTE_REGISTRY_URL = "https://hmkkaii.github.io/motion-lab/registry.json";
const REMOTE_LLMS_URL = "https://hmkkaii.github.io/motion-lab/llms.txt";
const REMOTE_DS_SPEC_URL = "https://hmkkaii.github.io/motion-lab/design-system/spec.json";

const LOCAL_REGISTRY = process.env.MOTION_LAB_REGISTRY_PATH
  ? resolve(process.env.MOTION_LAB_REGISTRY_PATH)
  : resolve(REPO_ROOT, "registry.json");
const LOCAL_LLMS = process.env.MOTION_LAB_LLMS_PATH
  ? resolve(process.env.MOTION_LAB_LLMS_PATH)
  : resolve(REPO_ROOT, "llms.txt");
const LOCAL_DS_SPEC = process.env.MOTION_LAB_DS_SPEC_PATH
  ? resolve(process.env.MOTION_LAB_DS_SPEC_PATH)
  : resolve(REPO_ROOT, "design-system", "spec.json");

let registryCache = null;
let dsSpecCache = null;

function negotiateProtocolVersion(clientVersion) {
  if (typeof clientVersion === "string" && SUPPORTED_PROTOCOL_VERSIONS.includes(clientVersion)) {
    return clientVersion;
  }
  return DEFAULT_PROTOCOL_VERSION;
}

async function fetchRemoteText(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Failed to fetch ${url} (${res.status})`);
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function loadDesignSystem() {
  if (dsSpecCache !== null) return dsSpecCache;
  if (existsSync(LOCAL_DS_SPEC)) {
    dsSpecCache = JSON.parse(readFileSync(LOCAL_DS_SPEC, "utf8"));
    return dsSpecCache;
  }
  dsSpecCache = JSON.parse(await fetchRemoteText(REMOTE_DS_SPEC_URL));
  return dsSpecCache;
}

async function loadRegistry() {
  if (registryCache !== null) return registryCache;
  if (existsSync(LOCAL_REGISTRY)) {
    registryCache = JSON.parse(readFileSync(LOCAL_REGISTRY, "utf8"));
    return registryCache;
  }
  registryCache = JSON.parse(await fetchRemoteText(REMOTE_REGISTRY_URL));
  return registryCache;
}

async function loadLlmsTxt() {
  if (existsSync(LOCAL_LLMS)) return readFileSync(LOCAL_LLMS, "utf8");
  return await fetchRemoteText(REMOTE_LLMS_URL);
}

const TOOLS = [
  {
    name: "list_motions",
    description: "List K motion (motion-lab)'s 44 interactive UI motion studies with category, timing spec, triggers, easing curve, and live workbench URL. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category filter: Surfaces, Navigation, Feedback, Micro-Motion, Text Motion, Scroll Motion, Layout Motion, Micro Interaction, or Spatial Motion."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "get_motion_spec",
    description: "Get full implementation details for a specific K motion (motion-lab) motion study (exact CSS, Vanilla JS controller, tunable CSS variables, easing curve, rationale, and reduced-motion guard).",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Motion study slug, e.g. adaptive-card, origin-menu, scale-dialog, sliding-tabs, accordion-disclosure, page-transition, toast-stack, validation-shake, confirm-check, spring-like, drum-counter, hover-cluster, streaming-content-reveal, sheet-snap-detents, sidebar-rail-morph, drag-drop-placement."
        }
      },
      required: ["id"],
      additionalProperties: false
    }
  },
  {
    name: "list_components",
    description: "List K motion (motion-lab)'s 30 interactive UI components with category, triggers, motion tokens, and live preview URL. Optionally filter by category.",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category filter: Controls, Cards, Media, Creative, Productivity, Developer, AI Interface, Navigation, Overlay, or Feedback."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "get_component_code",
    description: "Get complete zero-dependency CSS (shared widget shell + component CSS), Vanilla JS + HTML implementation, controls, design notes, and design dependencies for one of K motion (motion-lab)'s 30 interactive UI components.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Component slug, e.g. pulse-climate, orbit-flight, tempo-audio, chroma-mesh, focus-timer, forge-deploy, ai-composer, streaming-response, command-palette, floating-toolbar, bottom-action-sheet, dynamic-status, morphing-sidebar, file-tree-explorer, voice-dictation-bar."
        }
      },
      required: ["id"],
      additionalProperties: false
    }
  },
  {
    name: "get_easing_tokens",
    description: "Return K motion (motion-lab)'s 6 core cubic-bezier easing curves, 7 semantic duration tokens, ready-to-paste :root CSS block, and 5 motion engineering principles.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "get_design_system",
    description: "Return K motion (motion-lab) Design System V1 foundations (249 --ml-* tokens, 18 primitives), System UI vs Expressive UI rules, local token extension protocol, and the 6-step Agent workflow.",
    inputSchema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          description: "Optional section: all, foundations, rules, workflow, or localTokenProtocol."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "lookup_design_tokens",
    description: "Query K motion (motion-lab) Design System V1's 249 three-tier --ml-* tokens (spacing, radius, typography, light, dark, layout, icon, motion, componentTokens).",
    inputSchema: {
      type: "object",
      properties: {
        category: {
          type: "string",
          description: "Optional category: spacing, radius, typography, light, dark, layout, icon, motion, or componentTokens."
        },
        query: {
          type: "string",
          description: "Optional substring filter matching token name or value (e.g. 'accent', 'focus', 'space', 'dur')."
        }
      },
      additionalProperties: false
    }
  },
  {
    name: "get_primitive_spec",
    description: "List K motion (motion-lab)'s 18 reusable zero-dependency UI Primitives (Button, Input, Slider, Toggle, Segmented Control, Dialog, etc.) or fetch full CSS/JS usage spec for one primitive ID.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Optional primitive ID (e.g. button, segmented-control, dialog, badge). Omit to list all 18."
        }
      },
      additionalProperties: false
    }
  }
];

const RESOURCES = [
  {
    uri: "motion-lab://registry",
    name: "K motion (motion-lab) Complete Registry (JSON)",
    description: "All 44 motion studies, 30 interactive UI components, and tokens in structured JSON.",
    mimeType: "application/json"
  },
  {
    uri: "motion-lab://tokens",
    name: "K motion (motion-lab) Core CSS Tokens",
    description: "Ready-to-paste :root CSS duration and cubic-bezier easing tokens.",
    mimeType: "text/css"
  },
  {
    uri: "motion-lab://llms",
    name: "K motion (motion-lab) llms.txt Index",
    description: "Concise Markdown index of K motion (motion-lab) endpoints, studies, and components.",
    mimeType: "text/markdown"
  },
  {
    uri: "motion-lab://design-system",
    name: "K motion (motion-lab) Design System V1 Spec (JSON)",
    description: "Single-source-of-truth 249 three-tier --ml-* tokens, 18 Primitives, System vs Expressive UI rules, and local token extension protocol.",
    mimeType: "application/json"
  }
];

async function callTool(name, rawArgs) {
  const args = rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs) ? rawArgs : {};

  if (name === "list_motions") {
    const reg = await loadRegistry();
    const cat = String(args.category || "").trim().toLowerCase();
    const list = reg.motions
      .filter((m) => !cat || cat === "all" || m.category.toLowerCase() === cat)
      .map((m) => ({
        id: m.id,
        title: m.title,
        category: m.category,
        specLabel: m.specLabel,
        defaultEasing: m.defaultEasing,
        triggers: m.triggers,
        tagline: m.tagline,
        workbenchUrl: m.workbenchUrl
      }));
    return { content: [{ type: "text", text: JSON.stringify({ count: list.length, motions: list }, null, 2) }] };
  }

  if (name === "get_motion_spec") {
    const reg = await loadRegistry();
    const mid = String(args.id || "").trim().toLowerCase();
    const match = reg.motions.find((m) => m.id.toLowerCase() === mid);
    if (!match) {
      return { isError: true, content: [{ type: "text", text: `Unknown motion study '${mid}'. Valid IDs: ${reg.motions.map((m) => m.id).join(", ")}` }] };
    }
    return {
      content: [{ type: "text", text: JSON.stringify({ ...match, tokensCss: reg.tokens.cssRootBlock, reducedMotionCss: reg.reducedMotionCss }, null, 2) }]
    };
  }

  if (name === "list_components") {
    const reg = await loadRegistry();
    const cat = String(args.category || "").trim().toLowerCase();
    const list = reg.components
      .filter((c) => !cat || cat === "all" || c.category.toLowerCase() === cat)
      .map((c) => ({
        id: c.id,
        title: c.title,
        category: c.category,
        triggers: c.triggers,
        tokens: c.tokens,
        tagline: c.tagline,
        previewUrl: c.previewUrl,
        detailUrl: c.detailUrl || c.previewUrl,
        sourceFile: c.sourceFile || "",
        standaloneCodeReady: Boolean(c.standaloneCodeReady)
      }));
    return { content: [{ type: "text", text: JSON.stringify({ count: list.length, components: list }, null, 2) }] };
  }

  if (name === "get_component_code") {
    const reg = await loadRegistry();
    const cid = String(args.id || "").trim().toLowerCase();
    const match = reg.components.find((c) => c.id.toLowerCase() === cid);
    if (!match) {
      return { isError: true, content: [{ type: "text", text: `Unknown component '${cid}'. Valid IDs: ${reg.components.map((c) => c.id).join(", ")}` }] };
    }
    return {
      content: [{ type: "text", text: JSON.stringify({ ...match, tokensCss: reg.tokens.cssRootBlock, reducedMotionCss: reg.reducedMotionCss }, null, 2) }]
    };
  }

  if (name === "get_easing_tokens") {
    const reg = await loadRegistry();
    return {
      content: [{
        type: "text",
        text: JSON.stringify({
          tokens: reg.tokens,
          principles: reg.principles,
          reducedMotionCss: reg.reducedMotionCss,
          curveLabUrl: `${reg.homepage}tokens.html`
        }, null, 2)
      }]
    };
  }

  if (name === "get_design_system") {
    const ds = await loadDesignSystem();
    const sec = String(args.section || "all").trim().toLowerCase();
    let payload;
    if (sec === "foundations") {
      payload = { version: ds.version, foundations: ds.foundations };
    } else if (sec === "rules") {
      payload = { architecture: ds.architecture, localTokenExtensionProtocol: ds.localTokenExtensionProtocol };
    } else if (sec === "workflow") {
      payload = { agentWorkflow: ds.agentWorkflow };
    } else if (sec === "localtokenprotocol") {
      payload = ds.localTokenExtensionProtocol;
    } else {
      payload = ds;
    }
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  }

  if (name === "lookup_design_tokens") {
    const ds = await loadDesignSystem();
    const f = ds.foundations || {};
    const layoutMap = {};
    for (const [k, v] of Object.entries(f.layout || {})) {
      layoutMap[`--ml-layout-${k}`] = v;
    }
    const iconMap = {};
    for (const [k, v] of Object.entries(f.icon || {})) {
      iconMap[`--ml-icon-${k}`] = v;
    }
    const motionMap = {};
    for (const [k, v] of Object.entries((f.motion && f.motion.durations) || {})) {
      motionMap[`--ml-dur-${k}`] = v;
    }
    for (const [k, v] of Object.entries((f.motion && f.motion.easings) || {})) {
      motionMap[`--ml-ease-${k}`] = v;
    }
    const buckets = {
      spacing: { ...(f.spacing || {}), ...(f.semanticSpacing || {}) },
      radius: { ...(f.radius || {}), ...(f.semanticRadius || {}) },
      light: (f.themes && f.themes.light) || {},
      dark: (f.themes && f.themes.dark) || {},
      layout: layoutMap,
      icon: iconMap,
      motion: motionMap,
      componentTokens: f.componentTokens || {}
    };
    const cat = String(args.category || "").trim().toLowerCase();
    const q = String(args.query || "").trim().toLowerCase();
    const out = {};
    for (const [bname, mapping] of Object.entries(buckets)) {
      if (cat && cat !== "all" && bname.toLowerCase() !== cat) continue;
      const matched = {};
      for (const [k, v] of Object.entries(mapping)) {
        if (!q || k.toLowerCase().includes(q) || String(v).toLowerCase().includes(q)) {
          matched[k] = v;
        }
      }
      if (Object.keys(matched).length > 0) {
        out[bname] = matched;
      }
    }
    if (cat === "typography" || (!cat && (!q || q.includes("text") || q.includes("type") || q.includes("font")))) {
      out.typography = f.typography || {};
    }
    return { content: [{ type: "text", text: JSON.stringify({ matches: out }, null, 2) }] };
  }

  if (name === "get_primitive_spec") {
    const ds = await loadDesignSystem();
    const prims = ds.primitives || [];
    const pid = String(args.id || "").trim().toLowerCase();
    if (!pid) {
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            count: prims.length,
            countsTowardShowcase30: false,
            primitivesCss: ds.primitivesCss,
            primitivesJs: ds.primitivesJs,
            primitives: prims
          }, null, 2)
        }]
      };
    }
    const match = prims.find((p) => p.id.toLowerCase() === pid);
    if (!match) {
      return { isError: true, content: [{ type: "text", text: `Unknown primitive '${pid}'. Valid IDs: ${prims.map((p) => p.id).join(", ")}` }] };
    }
    const payload = {
      ...match,
      includeFiles: [ds.generatedCss, ds.primitivesCss, ds.primitivesJs],
      exampleJs: `const inst = ${match.jsFactory}({ /* options */ });\ncontainer.appendChild(inst.el);\n// On unmount:\ninst.destroy();`
    };
    return { content: [{ type: "text", text: JSON.stringify(payload, null, 2) }] };
  }

  return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
}

async function readResource(uri) {
  if (uri === "motion-lab://registry") {
    const reg = await loadRegistry();
    return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(reg, null, 2) }] };
  }
  if (uri === "motion-lab://tokens") {
    const reg = await loadRegistry();
    return { contents: [{ uri, mimeType: "text/css", text: `${reg.tokens.cssRootBlock}\n\n${reg.reducedMotionCss}` }] };
  }
  if (uri === "motion-lab://llms") {
    return { contents: [{ uri, mimeType: "text/markdown", text: await loadLlmsTxt() }] };
  }
  if (uri === "motion-lab://design-system") {
    return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(await loadDesignSystem(), null, 2) }] };
  }
  return null;
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } };
  }
  const { method, id } = msg;
  const params = msg.params && typeof msg.params === "object" && !Array.isArray(msg.params) ? msg.params : {};

  // Notifications have no id and expect no response
  if (method === "notifications/initialized" || (id === undefined && typeof method === "string" && method.startsWith("notifications/"))) {
    return null;
  }

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: negotiateProtocolVersion(params.protocolVersion),
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false }
        },
        serverInfo: SERVER_INFO
      }
    };
  }

  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
  if (method === "tools/call") return { jsonrpc: "2.0", id, result: await callTool(params.name, params.arguments) };
  if (method === "resources/list") return { jsonrpc: "2.0", id, result: { resources: RESOURCES } };
  if (method === "resources/read") {
    const res = await readResource(params.uri);
    if (!res) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown resource URI: ${params.uri}` } };
    return { jsonrpc: "2.0", id, result: res };
  }

  if (id !== undefined) {
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
  }
  return null;
}

function writeResponse(resp, framed = false) {
  const payload = JSON.stringify(resp);
  if (framed) {
    const body = Buffer.from(payload, "utf8");
    const header = Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, "ascii");
    process.stdout.write(Buffer.concat([header, body]));
  } else {
    process.stdout.write(`${payload}\n`);
  }
}

let inputBuffer = Buffer.alloc(0);
let processQueue = Promise.resolve();

function enqueueRawMessage(rawText, framed) {
  processQueue = processQueue.then(async () => {
    let msg;
    try {
      msg = JSON.parse(rawText);
    } catch (err) {
      writeResponse(
        { jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${err.message}` } },
        framed
      );
      return;
    }
    try {
      const resp = await handleMessage(msg);
      if (resp !== null) {
        writeResponse(resp, framed);
      }
    } catch (err) {
      if (msg && typeof msg === "object" && msg.id !== undefined) {
        writeResponse(
          { jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: `Internal error: ${err.message}` } },
          framed
        );
      }
    }
  });
}

function drainBuffer(isEof = false) {
  while (inputBuffer.length > 0) {
    // Strip leading blank lines (\r or \n)
    let skip = 0;
    while (skip < inputBuffer.length && (inputBuffer[skip] === 0x0d || inputBuffer[skip] === 0x0a)) {
      skip += 1;
    }
    if (skip > 0) {
      inputBuffer = inputBuffer.subarray(skip);
      if (inputBuffer.length === 0) break;
    }

    const nlIdx = inputBuffer.indexOf(0x0a);
    if (nlIdx === -1) {
      if (isEof) {
        const trailing = inputBuffer.toString("utf8").trim();
        inputBuffer = Buffer.alloc(0);
        if (trailing && !trailing.toLowerCase().startsWith("content-length:")) {
          enqueueRawMessage(trailing, false);
        }
      }
      break;
    }

    const firstLine = inputBuffer.subarray(0, nlIdx).toString("utf8").trim();
    if (firstLine.toLowerCase().startsWith("content-length:")) {
      // Compatibility mode for Content-Length framed clients
      const crlfEnd = inputBuffer.indexOf("\r\n\r\n");
      const lfEnd = inputBuffer.indexOf("\n\n");
      let headerEnd = -1;
      let sepLen = 0;
      if (crlfEnd !== -1 && (lfEnd === -1 || crlfEnd < lfEnd)) {
        headerEnd = crlfEnd;
        sepLen = 4;
      } else if (lfEnd !== -1) {
        headerEnd = lfEnd;
        sepLen = 2;
      }
      if (headerEnd === -1) break;

      const headerBlock = inputBuffer.subarray(0, headerEnd).toString("ascii");
      const lengthMatch = headerBlock.match(/^content-length:\s*([^\r\n]+)/im);
      const contentLength = lengthMatch ? Number.parseInt(lengthMatch[1].trim(), 10) : Number.NaN;
      const bodyStart = headerEnd + sepLen;

      if (!Number.isInteger(contentLength) || contentLength < 0) {
        inputBuffer = inputBuffer.subarray(bodyStart);
        processQueue = processQueue.then(() => {
          writeResponse(
            { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: invalid Content-Length" } },
            true
          );
        });
        continue;
      }

      if (inputBuffer.length < bodyStart + contentLength) break;

      const bodyText = inputBuffer.subarray(bodyStart, bodyStart + contentLength).toString("utf8");
      inputBuffer = inputBuffer.subarray(bodyStart + contentLength);
      enqueueRawMessage(bodyText, true);
    } else {
      // Official MCP stdio transport: Newline-Delimited JSON (NDJSON)
      inputBuffer = inputBuffer.subarray(nlIdx + 1);
      if (firstLine) {
        enqueueRawMessage(firstLine, false);
      }
    }
  }
}

process.stdin.on("data", (chunk) => {
  inputBuffer = Buffer.concat([inputBuffer, chunk]);
  drainBuffer(false);
});

process.stdin.on("end", () => {
  drainBuffer(true);
});
