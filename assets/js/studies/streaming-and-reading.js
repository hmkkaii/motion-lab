/* Motion Lab Studies — Wave 1C Group A (streaming-content-reveal, reading-anchor-preservation, artifact-panel-transition) */
(function () {
  "use strict";
  const reg = window.MotionLabStudies;
  if (!reg) return;

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function readCssNumber(el, prop, fallback) {
    if (!el) return fallback;
    const inlineVal = el.style.getPropertyValue(prop);
    const raw = (inlineVal || getComputedStyle(el).getPropertyValue(prop) || "").trim();
    if (!raw) return fallback;
    const parsed = parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function getSpeedMultiplier(el) {
    const val = readCssNumber(el, "--ml-speed", 1);
    return val > 0 ? val : 1;
  }

  /* ==========================================================================
   * 19. Streaming Content Reveal (Text Motion)
   * ========================================================================== */
  const SR_CHUNKS = [
    { text: "Updated the billing toggle so " },
    { text: "annual plans save 20% " },
    { text: "and display both the monthly average " },
    { text: "and annual total before checkout." },
    { code: true, text: "const total = Math.round(monthly * 0.8 * 12);" }
  ];

  reg.register({
    id: "streaming-content-reveal",
    title: "Streaming Content Reveal",
    category: "Text Motion",
    tagline: "Soft leading-edge arrival for progressive AI text chunks and structured code blocks without layout jitter.",
    specLabel: "85ms chunk · soft reveal",
    hint: "Stream, stop mid-flight, or restart rapidly to test progressive chunk arrival, code-block stabilization, and clean cursor settle.",
    triggers: "Stream / Stop / Restart",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-chunk-ms", label: "Chunk Cadence", type: "range", min: 40, max: 220, step: 15, unit: "ms", value: 85 },
      { key: "--s-reveal-dur", label: "Reveal Softness", type: "range", min: 100, max: 420, step: 20, unit: "ms", value: 240 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Fades each arriving chunk with subtle blur-to-sharp entrance rather than hard per-character snapping. Stopping mid-stream immediately settles the active caret and preserves all already-rendered text without reflow.",
    useWhen: [
      "AI chat answers streaming Markdown paragraphs and inline code blocks",
      "Live transcription or assistant summaries arriving in uneven network chunks",
      "Progressive documentation explanations where users read while content generates"
    ],
    avoidWhen: [
      "Static UI labels or already-fetched responses artificially delayed with typewriter effects",
      "High-frequency log terminals where thousands of lines append per second"
    ],
    scenarios: [
      "Streaming an AI explanation followed by a structured code snippet",
      "Pressing Stop halfway through generation while preserving partial text cleanly",
      "Rapidly restarting a stream without leaving orphaned timers or duplicate chunks"
    ],
    getExportCode(params) {
      const p = params || {};
      const chunkMs = clamp(parseFloat(p["--s-chunk-ms"]) || 85, 40, 220);
      const revealDur = clamp(parseFloat(p["--s-reveal-dur"]) || 240, 100, 420);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="sr-demo" id="sr-demo">
  <div class="sr-card" data-card data-state="idle">
    <div class="sr-status"><span class="sr-dot"></span><span data-status>Ready to stream</span></div>
    <div class="sr-body" data-body></div>
  </div>
  <div class="sr-actions">
    <button type="button" class="sr-btn is-primary" data-act="stream">Stream</button>
    <button type="button" class="sr-btn" data-act="stop">Stop</button>
  </div>
</div>`;
      const css = `.sr-demo {
  --s-chunk-ms: ${chunkMs};
  --s-reveal-dur: ${revealDur}ms;
  --s-ease: ${ease};
  max-width: 420px;
  font-family: system-ui, sans-serif;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.sr-card { border: 1px solid #e2e5ec; border-radius: 12px; padding: 12px 14px; background: #fff; min-height: 112px; }
.sr-status { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #5b6270; margin-bottom: 8px; }
.sr-dot { width: 7px; height: 7px; border-radius: 99px; background: #cbd2df; }
.sr-card[data-state="streaming"] .sr-dot { background: #2257f2; }
.sr-card[data-state="done"] .sr-dot { background: #15803d; }
.sr-body { font-size: 13px; line-height: 1.6; color: #17191f; }
.sr-chunk { animation: sr-in var(--s-reveal-dur) var(--s-ease) both; }
.sr-chunk.is-code { display: block; margin-top: 6px; padding: 6px 9px; border-radius: 8px; background: #f4f6fa; font-family: ui-monospace, monospace; font-size: 11.5px; }
.sr-caret { display: inline-block; width: 2px; height: 13px; background: #2257f2; margin-left: 2px; vertical-align: -2px; }
@keyframes sr-in { from { opacity: 0; filter: blur(2px); } to { opacity: 1; filter: blur(0); } }
.sr-actions { display: flex; gap: 6px; }
.sr-btn { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
.sr-btn.is-primary { background: #14171f; color: #fff; border-color: #14171f; }
@media (prefers-reduced-motion: reduce) { .sr-chunk { animation: none; filter: none; } }`;
      const js = `const root = document.getElementById("sr-demo");
const card = root.querySelector("[data-card]");
const body = root.querySelector("[data-body]");
const statusEl = root.querySelector("[data-status]");
const chunks = [
  { text: "Updated the billing toggle so " },
  { text: "annual plans save 20% " },
  { text: "and show both monthly and annual totals." },
  { code: true, text: "const total = Math.round(monthly * 0.8 * 12);" }
];
let timer = null;
function stop(label) {
  if (timer) { clearTimeout(timer); timer = null; }
  const c = body.querySelector(".sr-caret");
  if (c) c.remove();
  card.dataset.state = label === "Completed" ? "done" : "stopped";
  statusEl.textContent = label;
}
function run() {
  stop("Streaming...");
  body.innerHTML = "";
  const caret = document.createElement("span");
  caret.className = "sr-caret";
  body.appendChild(caret);
  card.dataset.state = "streaming";
  statusEl.textContent = "Streaming...";
  let i = 0;
  function step() {
    if (i >= chunks.length) { stop("Completed"); return; }
    const item = chunks[i++];
    const el = document.createElement("span");
    el.className = "sr-chunk" + (item.code ? " is-code" : "");
    el.textContent = item.text;
    body.insertBefore(el, caret);
    timer = setTimeout(step, ${chunkMs});
  }
  step();
}
root.querySelector('[data-act="stream"]').addEventListener("click", run);
root.querySelector('[data-act="stop"]').addEventListener("click", () => stop("Stopped"));
run();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-sr-shell";
      shell.innerHTML = `
        <div class="st-sr-card" data-card data-state="idle">
          <div class="st-sr-top">
            <span class="st-sr-status"><span class="st-sr-dot" aria-hidden="true"></span><span data-status>Ready</span></span>
            <span class="st-wc-meta" data-count>0 / ${SR_CHUNKS.length} chunks</span>
          </div>
          <div class="st-sr-body" data-body></div>
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">
            <button type="button" class="st-wc-btn is-primary" data-act="stream">Stream</button>
            <button type="button" class="st-wc-btn" data-act="stop">Stop</button>
          </div>
          <span class="st-wc-meta" data-mode>soft-edge</span>
        </div>
      `;
      container.appendChild(shell);

      const card = shell.querySelector("[data-card]");
      const body = shell.querySelector("[data-body]");
      const statusEl = shell.querySelector("[data-status]");
      const countEl = shell.querySelector("[data-count]");
      let timer = null;
      let runId = 0;

      function clearTimer() {
        if (timer) {
          window.clearTimeout(timer);
          timer = null;
        }
      }

      function settle(state, label) {
        clearTimer();
        const caret = body.querySelector(".st-sr-caret");
        if (caret) caret.remove();
        card.dataset.state = state;
        statusEl.textContent = label;
      }

      function startStream() {
        runId += 1;
        const myRun = runId;
        clearTimer();
        body.innerHTML = "";
        const reduced = ctx.isReducedMotion();
        if (reduced) {
          SR_CHUNKS.forEach((item) => {
            const el = document.createElement("span");
            el.className = "st-sr-chunk" + (item.code ? " is-code" : "");
            el.textContent = item.text;
            body.appendChild(el);
          });
          countEl.textContent = `${SR_CHUNKS.length} / ${SR_CHUNKS.length} chunks`;
          settle("done", "Completed (instant)");
          ctx.emit("Streaming Content Reveal · reduced motion instant render");
          return;
        }

        const caret = document.createElement("span");
        caret.className = "st-sr-caret";
        caret.setAttribute("aria-hidden", "true");
        body.appendChild(caret);
        card.dataset.state = "streaming";
        statusEl.textContent = "Streaming";

        let idx = 0;
        function pushNext() {
          if (myRun !== runId) return;
          if (idx >= SR_CHUNKS.length) {
            settle("done", "Completed");
            ctx.emit("Streaming Content Reveal · stream settled");
            return;
          }
          const item = SR_CHUNKS[idx++];
          const el = document.createElement("span");
          el.className = "st-sr-chunk" + (item.code ? " is-code" : "");
          el.textContent = item.text;
          body.insertBefore(el, caret);
          countEl.textContent = `${idx} / ${SR_CHUNKS.length} chunks`;
          const baseMs = clamp(readCssNumber(shell, "--s-chunk-ms", 85), 40, 220);
          const speed = ctx.speedMultiplier ? (ctx.speedMultiplier() || 1) : getSpeedMultiplier(shell);
          const cadence = Math.round(baseMs * speed);
          timer = window.setTimeout(pushNext, cadence);
        }

        pushNext();
        ctx.emit("Streaming Content Reveal · streaming chunks");
      }

      const onStream = () => startStream();
      const onStop = () => {
        if (card.dataset.state === "streaming") {
          runId += 1;
          settle("stopped", "Stopped · text preserved");
          ctx.emit("Streaming Content Reveal · stopped cleanly");
        }
      };

      shell.querySelector('[data-act="stream"]').addEventListener("click", onStream);
      shell.querySelector('[data-act="stop"]').addEventListener("click", onStop);

      // Initial completed preview so card looks crisp on load
      SR_CHUNKS.forEach((item) => {
        const el = document.createElement("span");
        el.className = "st-sr-chunk" + (item.code ? " is-code" : "");
        el.textContent = item.text;
        body.appendChild(el);
      });
      countEl.textContent = `${SR_CHUNKS.length} / ${SR_CHUNKS.length} chunks`;
      settle("done", "Completed");

      ctx.onCleanup(() => {
        runId += 1;
        clearTimer();
      });

      return {
        target: shell,
        trigger: startStream,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 20. Reading Anchor Preservation (Scroll Motion)
   * ========================================================================== */
  const RA_SEED = [
    "1. Summary: Split monthly and annual pricing state cleanly.",
    "2. Anchor: Scroll up here while streaming continues below.",
    "3. Checkout API now receives billingCycle and annualTotal."
  ];
  const RA_INCOMING = [
    "4. Verified local subtotal matches Stripe annual invoice.",
    "5. Added fallback copy when discount metadata is omitted.",
    "6. Preserved keyboard navigation on billing toggle group.",
    "7. Ready for final visual review in desktop and mobile."
  ];

  reg.register({
    id: "reading-anchor-preservation",
    title: "Reading Anchor Preservation",
    category: "Scroll Motion",
    tagline: "Disengages auto-scroll the moment a reader scrolls upward and floats a Jump-to-Latest pill without yanking the viewport.",
    specLabel: "scroll-lock · jump pill",
    hint: "Click Read Top while chunks append below to verify zero viewport yank, then click the floating pill to resume live tracking.",
    triggers: "Read Top / Stream / Jump to Latest",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-pill-dur", label: "Pill Entrance", type: "range", min: 120, max: 380, step: 20, unit: "ms", value: 220 },
      { key: "--s-interval", label: "Append Interval", type: "range", min: 220, max: 760, step: 40, unit: "ms", value: 460 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Separates programmatic bottom-tracking from human upward scroll intent. Once detached, incoming items append off-screen below without disturbing scrollTop, while an unread counter pill offers one-click recovery to the live tail.",
    useWhen: [
      "Long AI chat responses where users scroll up to re-read an earlier paragraph or code block during generation",
      "Live collaborative feeds or build outputs where reading stability matters more than forced tail pinning"
    ],
    avoidWhen: [
      "Short single-screen cards that never overflow their container",
      "Modal dialogs where all content is static and known upfront"
    ],
    scenarios: [
      "Scrolling up to read paragraph 1 while paragraphs 4 to 7 continue streaming below",
      "Seeing the Jump-to-Latest pill badge increment as new chunks arrive",
      "Clicking the pill or scrolling back to bottom to smoothly re-engage live follow"
    ],
    getExportCode(params) {
      const p = params || {};
      const pillDur = clamp(parseFloat(p["--s-pill-dur"]) || 220, 120, 380);
      const interval = clamp(parseFloat(p["--s-interval"]) || 460, 220, 760);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ra-demo" id="ra-demo">
  <div class="ra-frame">
    <div class="ra-head"><span data-mode>Following live</span><span data-count>3 lines</span></div>
    <div class="ra-view" data-view></div>
    <button type="button" class="ra-jump" data-jump>↓ Jump to latest</button>
  </div>
  <div class="ra-actions">
    <button type="button" class="ra-btn" data-act="top">Read Top &amp; Stream</button>
    <button type="button" class="ra-btn" data-act="append">Append Chunk</button>
  </div>
</div>`;
      const css = `.ra-demo { --s-pill-dur: ${pillDur}ms; --s-ease: ${ease}; max-width: 420px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.ra-frame { position: relative; border: 1px solid #e2e5ec; border-radius: 12px; background: #fff; overflow: hidden; }
.ra-head { padding: 7px 12px; font-size: 12px; background: #f6f7fa; border-bottom: 1px solid #e2e5ec; display: flex; justify-content: space-between; color: #4b5260; }
.ra-view { height: 124px; overflow-y: auto; padding: 10px 12px 28px; display: flex; flex-direction: column; gap: 6px; font-size: 12.5px; }
.ra-item { padding: 6px 8px; border-radius: 8px; background: #f7f8fb; border: 1px solid #e7eaf0; }
.ra-jump { position: absolute; left: 50%; bottom: 8px; transform: translate(-50%, 10px); opacity: 0; pointer-events: none; border: 0; border-radius: 99px; background: #14171f; color: #fff; font-size: 11.5px; padding: 5px 12px; cursor: pointer; transition: transform var(--s-pill-dur) var(--s-ease), opacity var(--s-pill-dur) var(--s-ease); }
.ra-jump.is-visible { transform: translate(-50%, 0); opacity: 1; pointer-events: auto; }
.ra-actions { display: flex; gap: 6px; }
.ra-btn { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ra-jump { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("ra-demo");
const view = root.querySelector("[data-view]");
const jump = root.querySelector("[data-jump]");
const modeEl = root.querySelector("[data-mode]");
const countEl = root.querySelector("[data-count]");
let locked = false, unread = 0, n = 0;
function addLine(txt) {
  n++;
  const d = document.createElement("div");
  d.className = "ra-item";
  d.textContent = txt || ("Line " + n + " · Live streamed update appended below.");
  view.appendChild(d);
  countEl.textContent = n + " lines";
  if (!locked) { view.scrollTop = view.scrollHeight; }
  else { unread++; jump.textContent = "↓ Latest (" + unread + " new)"; jump.classList.add("is-visible"); }
}
view.addEventListener("scroll", () => {
  const nearBottom = view.scrollHeight - view.scrollTop - view.clientHeight < 18;
  locked = !nearBottom;
  modeEl.textContent = locked ? "Reading anchor locked" : "Following live";
  if (!locked) { unread = 0; jump.classList.remove("is-visible"); }
});
jump.addEventListener("click", () => {
  locked = false; unread = 0;
  jump.classList.remove("is-visible");
  const rm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  view.scrollTo({ top: view.scrollHeight, behavior: rm ? "auto" : "smooth" });
});
root.querySelector('[data-act="append"]').addEventListener("click", () => addLine());
root.querySelector('[data-act="top"]').addEventListener("click", () => {
  view.scrollTop = 0; locked = true; modeEl.textContent = "Reading anchor locked";
  setTimeout(() => addLine("Streamed while anchored at top."), ${interval});
});
addLine("1. Intro summary."); addLine("2. Reading anchor paragraph."); addLine("3. Details below.");`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-ra-shell";
      shell.innerHTML = `
        <div class="st-ra-frame">
          <div class="st-ra-head">
            <span class="st-ra-mode" data-mode>Following live</span>
            <span class="st-wc-meta" data-count>3 lines</span>
          </div>
          <div class="st-ra-viewport" data-view tabindex="0" aria-label="Streaming reading viewport"></div>
          <button type="button" class="st-ra-jump" data-jump>↓ Jump to latest</button>
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">
            <button type="button" class="st-wc-btn is-primary" data-act="demo">Read Top + Stream</button>
            <button type="button" class="st-wc-btn" data-act="append">+ Chunk</button>
          </div>
          <span class="st-wc-meta" data-pos>scrollTop: 0</span>
        </div>
      `;
      container.appendChild(shell);

      const view = shell.querySelector("[data-view]");
      const jumpBtn = shell.querySelector("[data-jump]");
      const modeEl = shell.querySelector("[data-mode]");
      const countEl = shell.querySelector("[data-count]");
      const posEl = shell.querySelector("[data-pos]");
      let locked = false;
      let unread = 0;
      let total = 0;
      let timer = null;
      let runToken = 0;

      function clearTimer() {
        if (timer) {
          window.clearTimeout(timer);
          timer = null;
        }
      }

      function updateMeta() {
        countEl.textContent = `${total} lines`;
        posEl.textContent = `scrollTop: ${Math.round(view.scrollTop)}`;
        modeEl.textContent = locked ? "Reading anchor locked" : "Following live";
        modeEl.classList.toggle("is-locked", locked);
      }

      function appendLine(text, isAnchor) {
        total += 1;
        const item = document.createElement("div");
        item.className = "st-ra-line" + (isAnchor ? " is-anchor" : "");
        item.textContent = text;
        view.appendChild(item);
        if (!locked) {
          view.scrollTop = view.scrollHeight;
        } else {
          unread += 1;
          jumpBtn.textContent = `↓ Jump to latest (${unread} new)`;
          jumpBtn.classList.add("is-visible");
        }
        updateMeta();
      }

      function seedInitial() {
        clearTimer();
        view.innerHTML = "";
        total = 0;
        unread = 0;
        locked = false;
        jumpBtn.classList.remove("is-visible");
        RA_SEED.forEach((t, i) => appendLine(t, i === 1));
      }

      function runAnchorDemo() {
        runToken += 1;
        const myRun = runToken;
        seedInitial();
        // Scroll reader up to top anchor, then stream incoming lines below without moving scrollTop
        view.scrollTop = 0;
        locked = true;
        updateMeta();
        let i = 0;
        function pushChunk() {
          if (myRun !== runToken || i >= RA_INCOMING.length) return;
          appendLine(RA_INCOMING[i++], false);
          const interval = clamp(readCssNumber(shell, "--s-interval", 460), 220, 760);
          const speed = ctx.speedMultiplier ? (ctx.speedMultiplier() || 1) : getSpeedMultiplier(shell);
          const delay = ctx.isReducedMotion() ? 120 : Math.round(interval * speed);
          timer = window.setTimeout(pushChunk, delay);
        }
        const initSpeed = ctx.speedMultiplier ? (ctx.speedMultiplier() || 1) : getSpeedMultiplier(shell);
        timer = window.setTimeout(pushChunk, ctx.isReducedMotion() ? 80 : Math.round(180 * initSpeed));
        ctx.emit("Reading Anchor Preservation · viewport locked at top while streaming below");
      }

      view.addEventListener("scroll", () => {
        const dist = view.scrollHeight - view.scrollTop - view.clientHeight;
        if (dist > 18) {
          locked = true;
        } else {
          locked = false;
          unread = 0;
          jumpBtn.classList.remove("is-visible");
        }
        updateMeta();
      });

      jumpBtn.addEventListener("click", () => {
        locked = false;
        unread = 0;
        jumpBtn.classList.remove("is-visible");
        view.scrollTo({ top: view.scrollHeight, behavior: ctx.isReducedMotion() ? "instant" : "smooth" });
        updateMeta();
        ctx.emit("Reading Anchor Preservation · resumed live bottom tracking");
      });

      shell.querySelector('[data-act="demo"]').addEventListener("click", runAnchorDemo);
      shell.querySelector('[data-act="append"]').addEventListener("click", () => {
        appendLine(`${total + 1}. Live chunk appended (${locked ? "viewport anchored" : "auto-followed"}).`, false);
      });

      seedInitial();
      ctx.onCleanup(() => {
        runToken += 1;
        clearTimer();
      });

      return {
        target: shell,
        trigger: runAnchorDemo,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });

  /* ==========================================================================
   * 21. Artifact Panel Transition (Layout Motion)
   * ========================================================================== */
  reg.register({
    id: "artifact-panel-transition",
    title: "Artifact Panel Transition",
    category: "Layout Motion",
    tagline: "Coordinated split-pane reveal that compresses conversation width smoothly as an artifact canvas opens, collapses to a card, or expands fullscreen.",
    specLabel: "280ms · split layout",
    hint: "Cycle Closed, Split, and Fullscreen or click the inline artifact chip to inspect coordinated two-column width reflow.",
    triggers: "Closed / Split / Fullscreen",
    defaultEasing: "cubic-bezier(0.22, 1, 0.36, 1)",
    controls: [
      { key: "--s-dur", label: "Duration", type: "range", min: 140, max: 480, step: 20, unit: "ms", value: 280 },
      { key: "--s-split", label: "Panel Ratio", type: "range", min: 44, max: 66, step: 2, unit: "%", value: 54 },
      { key: "--s-ease", label: "Easing Curve", type: "easing", value: "cubic-bezier(0.22, 1, 0.36, 1)" }
    ],
    notes: "Animates CSS grid-template-columns in sync with panel opacity and horizontal entry so chat and preview share space predictably instead of popping a detached modal overlay over the conversation.",
    useWhen: [
      "AI workspaces opening a side-by-side live webpage, document, or code preview beside chat",
      "Split-pane detail inspectors that collapse back into an inline card inside the feed"
    ],
    avoidWhen: [
      "Destructive confirmations that intentionally block background interaction via a modal dialog",
      "Simple vertical disclosures better handled by a single-column accordion"
    ],
    scenarios: [
      "Clicking an artifact card in chat to smoothly open the right-side preview canvas",
      "Expanding the preview to fullscreen focus while dimming the conversation column",
      "Collapsing the preview back down so chat immediately reclaims full width"
    ],
    getExportCode(params) {
      const p = params || {};
      const dur = clamp(parseFloat(p["--s-dur"]) || 280, 140, 480);
      const split = clamp(parseFloat(p["--s-split"]) || 54, 44, 66);
      const ease = String(p["--s-ease"] || "cubic-bezier(0.22, 1, 0.36, 1)");
      const html = `<div class="ap-demo" id="ap-demo">
  <div class="ap-ws" data-ws data-layout="split">
    <div class="ap-chat">
      <div class="ap-msg">Generated pricing page v2.</div>
      <button type="button" class="ap-chip" data-set="split">Pricing Page · Open ↗</button>
    </div>
    <div class="ap-panel">
      <div class="ap-head"><span>Preview</span><button type="button" data-set="closed">×</button></div>
      <div class="ap-canvas">Live Artifact Canvas</div>
    </div>
  </div>
  <div class="ap-bar">
    <button type="button" data-set="closed">Closed</button>
    <button type="button" data-set="split">Split</button>
    <button type="button" data-set="full">Fullscreen</button>
  </div>
</div>`;
      const css = `.ap-demo { --s-dur: ${dur}ms; --s-split: ${split}%; --s-ease: ${ease}; max-width: 460px; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 8px; }
.ap-ws { height: 150px; padding: 8px; border-radius: 12px; background: #f3f5f8; border: 1px solid #e2e5ec; display: grid; grid-template-columns: 100% 0%; gap: 0; overflow: hidden; transition: grid-template-columns var(--s-dur) var(--s-ease), gap var(--s-dur) var(--s-ease); }
.ap-ws[data-layout="split"] { grid-template-columns: calc(100% - var(--s-split, 54%) - 4px) calc(var(--s-split, 54%) - 4px); gap: 8px; }
.ap-ws[data-layout="full"] { grid-template-columns: 0% 100%; gap: 0; }
.ap-chat, .ap-panel { min-width: 0; overflow: hidden; border-radius: 8px; background: #fff; border: 1px solid #e2e5ec; }
.ap-chat { padding: 10px; display: flex; flex-direction: column; justify-content: space-between; font-size: 12px; transition: opacity var(--s-dur) var(--s-ease); }
.ap-ws[data-layout="full"] .ap-chat { opacity: 0; border-color: transparent; padding-inline: 0; }
.ap-chip { padding: 6px 8px; border-radius: 8px; border: 1px solid #d5dae3; background: #f8f9fc; text-align: left; font-size: 11.5px; cursor: pointer; }
.ap-panel { opacity: 0; border-color: transparent; transform: translateX(10px); transition: opacity var(--s-dur) var(--s-ease), transform var(--s-dur) var(--s-ease); }
.ap-ws[data-layout="split"] .ap-panel, .ap-ws[data-layout="full"] .ap-panel { opacity: 1; border-color: #e2e5ec; transform: translateX(0); }
.ap-head { padding: 6px 9px; border-bottom: 1px solid #e7eaf0; display: flex; justify-content: space-between; font-size: 11.5px; font-weight: 600; }
.ap-canvas { padding: 12px; font-size: 12px; color: #5b6270; }
.ap-bar { display: flex; gap: 6px; }
.ap-bar button { padding: 5px 10px; border-radius: 8px; border: 1px solid #d7dce5; background: #fff; font-size: 12px; cursor: pointer; }
@media (prefers-reduced-motion: reduce) { .ap-ws, .ap-chat, .ap-panel { transition-duration: 0.01ms !important; transition-delay: 0ms !important; } }`;
      const js = `const root = document.getElementById("ap-demo");
const ws = root.querySelector("[data-ws]");
root.querySelectorAll("[data-set]").forEach((btn) => {
  btn.addEventListener("click", () => { ws.dataset.layout = btn.dataset.set; });
});`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const shell = document.createElement("div");
      shell.className = "st-ap-shell";
      shell.innerHTML = `
        <div class="st-ap-workspace" data-ws data-layout="split">
          <div class="st-ap-chat">
            <div class="st-ap-bubble">Built the interactive landing page preview.</div>
            <button type="button" class="st-ap-chip" data-set="split">
              <span>Lumen Note · v2</span>
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          <div class="st-ap-panel">
            <div class="st-ap-panel-head">
              <span>Artifact Preview</span>
              <span class="st-wc-meta">sandbox</span>
            </div>
            <div class="st-ap-panel-body">
              <div class="st-ap-wire-hero"></div>
              <div class="st-ap-wire-row">
                <div class="st-ap-wire-box"></div>
                <div class="st-ap-wire-box"></div>
              </div>
            </div>
          </div>
        </div>
        <div class="st-sr-bar">
          <div class="st-sr-actions">
            <button type="button" class="st-wc-btn" data-set="closed">Closed</button>
            <button type="button" class="st-wc-btn is-active" data-set="split">Split</button>
            <button type="button" class="st-wc-btn" data-set="full">Fullscreen</button>
          </div>
          <span class="st-wc-meta" data-state>layout: split</span>
        </div>
      `;
      container.appendChild(shell);

      const ws = shell.querySelector("[data-ws]");
      const stateEl = shell.querySelector("[data-state]");
      const modes = ["closed", "split", "full"];
      let current = "split";

      function setLayout(next) {
        current = next;
        ws.dataset.layout = next;
        stateEl.textContent = `layout: ${next}`;
        shell.querySelectorAll(".st-sr-actions [data-set]").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.set === next);
        });
        ctx.emit(`Artifact Panel Transition · ${next}`);
      }

      shell.querySelectorAll("[data-set]").forEach((btn) => {
        btn.addEventListener("click", () => setLayout(btn.dataset.set));
      });

      function cycle() {
        const nextIdx = (modes.indexOf(current) + 1) % modes.length;
        setLayout(modes[nextIdx]);
      }

      return {
        target: shell,
        trigger: cycle,
        applyVar(name, val) {
          shell.style.setProperty(name, val);
        }
      };
    }
  });
})();
