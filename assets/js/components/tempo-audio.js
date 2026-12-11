/* Motion Lab Component — Tempo Spatial Audio Deck */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  reg.register({
    id: "tempo-audio",
    title: "Tempo Spatial Audio Deck",
    category: "Media",
    sourceFile: "assets/js/components/tempo-audio.js",
    darkStandaloneBg: true,
    tagline: "Obsidian hi-fi vinyl player with 18-bar animated harmonic equalizer and Studio / Warm / Spatial sound presets.",
    triggers: "Play / Pause · Arrow keys on Preset Tabs · Switch Studio / Warm / Spatial",
    tokens: "--c-eq-dur: 140ms; --ease-bounce: cubic-bezier(0.34, 1.36, 0.64, 1);",
    capabilities: { reset: true, replay: false, pause: true },
    controls: [
      { key: "eqSpeed", label: "EQ Refresh Cadence", type: "range", min: 80, max: 320, step: 20, unit: "ms", value: 140 },
      { key: "gain", label: "Equalizer Gain", type: "range", min: 0.4, max: 1.25, step: 0.05, unit: "×", value: 1.0 },
      { key: "preset", label: "Default Sound Preset", type: "select", value: "0", options: [
        { value: "0", label: "Studio (Balanced)" },
        { value: "1", label: "Warm (Bass Tilt)" },
        { value: "2", label: "Spatial (360° Wide)" }
      ] }
    ],
    designNotes: {
      problem: "Audio mini-players often show static placeholder bars or jarring random heights that fail to convey playback state or tonal EQ character.",
      states: [
        "Playing — continuous deterministic harmonic wave across 18 bars + rotating vinyl label.",
        "Paused — bars settle calmly to a quiet resting baseline (`14px`) and timer stops cleanly.",
        "Sound Preset Switch (`Studio` / `Warm` / `Spatial`) — reshapes frequency bias, bar spectrum gradient, and top ambient glow."
      ],
      motionPrinciple: "Harmonic sine composition drives smooth frequency envelopes without random jitter; linear `140ms` bar transitions keep CPU overhead negligible while pausing clears the interval cleanly.",
      useWhen: [
        "Podcast, voice-note, sound-design preview, or ambient audio widgets.",
        "Dark media surfaces where playback state and audio profile need immediate visual feedback."
      ],
      avoidWhen: [
        "Real Web Audio spectrum analyzers that require FFT data from an actual audio buffer (use `AnalyserNode` for true audio sync).",
        "Pages already containing multiple continuous animations where ambient motion competes with reading."
      ],
      decisions: [
        "Kept `96kHz FLAC` wrapped inside a `white-space: nowrap` span so narrow mobile widths (390px) never break `FLAC` onto an orphan line.",
        "Honors `prefers-reduced-motion: reduce` by rendering a static sculpted EQ silhouette instead of running the continuous timer.",
        "Preserved obsidian dark chassis intentionally so spectral bars retain high contrast in both Light and Dark site themes."
      ],
      accessibility: [
        "Play/Pause toggle updates `aria-pressed` and `aria-label` ('Pause audio' / 'Play audio').",
        "Sound preset selector uses `role='tablist'` with roving `tabindex` and Left/Right/Home/End keyboard navigation.",
        "Interval is automatically cleared on pause and on component `destroy()` to prevent background CPU leaks."
      ]
    },
    getExportCode(p) {
      const speed = Number(p.eqSpeed);
      const gain = Number(p.gain);
      const initPreset = Number(p.preset);

      const html = `<div class="tempo-card" id="tempo-audio-demo">
  <div class="tempo-glow" data-glow></div>
  <div class="tempo-head">
    <div class="tempo-meta">
      <div class="tempo-vinyl" data-vinyl></div>
      <div style="min-width:0">
        <div class="tempo-title">Midnight Tape</div>
        <div class="tempo-sub" data-sub>Analog Sessions · <span style="white-space:nowrap">96kHz FLAC</span></div>
      </div>
    </div>
    <button type="button" class="tempo-play" data-play aria-pressed="true" aria-label="Pause audio">❚❚</button>
  </div>
  <div class="tempo-eq" data-eq aria-hidden="true"></div>
  <div class="tempo-seg" role="tablist" aria-label="Audio preset">
    <div class="tempo-thumb" data-thumb></div>
    <button type="button" class="tempo-tab" role="tab" aria-selected="${initPreset === 0}" tabindex="${initPreset === 0 ? 0 : -1}" data-p="0">Studio</button>
    <button type="button" class="tempo-tab" role="tab" aria-selected="${initPreset === 1}" tabindex="${initPreset === 1 ? 0 : -1}" data-p="1">Warm</button>
    <button type="button" class="tempo-tab" role="tab" aria-selected="${initPreset === 2}" tabindex="${initPreset === 2 ? 0 : -1}" data-p="2">Spatial</button>
  </div>
</div>`;

      const css = `.tempo-card {
  --t-eq-dur: ${speed}ms;
  position: relative;
  width: 100%;
  max-width: 388px;
  padding: 20px 22px;
  border-radius: 24px;
  overflow: clip;
  background: #131317;
  color: #f4f4f6;
  border: 1px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 22px 50px -12px rgba(0, 0, 0, 0.48);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tempo-glow { position: absolute; top: -40px; left: 50%; width: 260px; height: 130px; transform: translateX(-50%); border-radius: 50%; filter: blur(40px); opacity: 0.35; pointer-events: none; transition: background 380ms ease; }
.tempo-head { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.tempo-meta { display: flex; align-items: center; gap: 12px; min-width: 0; }
.tempo-vinyl { width: 50px; height: 50px; border-radius: 50%; flex-shrink: 0; background: radial-gradient(circle at 50% 50%, #f4f4f6 0 11%, #18181b 11.5% 15%, #27272e 15.5% 32%, #18181d 32.5% 48%, #24242b 48.5% 100%); box-shadow: 0 8px 18px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.14); }
.tempo-title { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.tempo-sub { font-size: 12px; color: #9696a2; margin-top: 2px; }
.tempo-play { width: 40px; height: 40px; border-radius: 50%; border: 0; background: #f4f4f6; color: #111114; display: grid; place-items: center; flex-shrink: 0; cursor: pointer; transition: transform 140ms cubic-bezier(0.34, 1.36, 0.64, 1); }
.tempo-play:active { transform: scale(0.9); }
.tempo-eq { position: relative; z-index: 2; height: 126px; padding: 14px; border-radius: 16px; background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: flex-end; gap: 5px; }
.tempo-bar { flex: 1; border-radius: 99px; min-height: 8px; transition: height var(--t-eq-dur) linear, background 260ms ease; }
.tempo-seg { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(3, 1fr); padding: 4px; border-radius: 13px; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); }
.tempo-thumb { position: absolute; top: 4px; left: 4px; width: calc((100% - 8px) / 3); height: calc(100% - 8px); border-radius: 10px; background: #262630; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.14); transition: transform 300ms cubic-bezier(0.34, 1.36, 0.64, 1); }
.tempo-tab { position: relative; z-index: 1; height: 32px; border: 0; border-radius: 9px; background: transparent; font-size: 12px; font-weight: 600; color: #8b8b96; cursor: pointer; }
.tempo-tab[aria-selected="true"] { color: #ffffff; }`;

      const js = `(function () {
  const root = document.getElementById("tempo-audio-demo");
  if (!root) return;
  const presets = [
    { grad: "linear-gradient(180deg,#e4e4e7,#71717a)", glow: "radial-gradient(circle,#a1a1aa,transparent 70%)", sub: 'Analog Sessions · <span style="white-space:nowrap">96kHz FLAC</span>', bias: 0 },
    { grad: "linear-gradient(180deg,#fbbf24,#f97316)", glow: "radial-gradient(circle,#f97316,transparent 70%)", sub: 'Warm Tube · <span style="white-space:nowrap">+3dB Low Shelf</span>', bias: 1 },
    { grad: "linear-gradient(180deg,#67e8f9,#3b82f6,#818cf8)", glow: "radial-gradient(circle,#38bdf8,transparent 70%)", sub: 'Spatial Atmos · <span style="white-space:nowrap">360° Stage</span>', bias: 2 }
  ];
  const eq = root.querySelector("[data-eq]");
  const bars = [];
  for (let i = 0; i < 18; i++) {
    const b = document.createElement("div");
    b.className = "tempo-bar";
    eq.appendChild(b);
    bars.push(b);
  }
  const vinyl = root.querySelector("[data-vinyl]");
  const playBtn = root.querySelector("[data-play]");
  const glow = root.querySelector("[data-glow]");
  const sub = root.querySelector("[data-sub]");
  const thumb = root.querySelector("[data-thumb]");
  const tablist = root.querySelector('[role="tablist"]');
  const tabs = Array.from(root.querySelectorAll("[data-p]"));
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playing = true, preset = ${initPreset}, phase = 0, timer = null;
  function renderFrame() {
    const pr = presets[preset];
    glow.style.background = pr.glow;
    sub.innerHTML = pr.sub;
    thumb.style.transform = "translateX(" + (preset * 100) + "%)";
    tabs.forEach((b, i) => { b.setAttribute("aria-selected", String(i === preset)); b.setAttribute("tabindex", i === preset ? "0" : "-1"); });
    bars.forEach((b, i) => {
      b.style.background = pr.grad;
      if (!playing) { b.style.height = "14px"; return; }
      const n = i / 17;
      let env = Math.sin(n * Math.PI);
      if (pr.bias === 1) env = Math.max(0.2, 1.15 - n * 0.7);
      if (pr.bias === 2) env = 0.45 + 0.55 * Math.abs(Math.cos(n * Math.PI));
      const wave = 0.45 + 0.35 * Math.sin(phase * 1.4 + i * 0.55) + 0.2 * Math.cos(phase * 2.1 - i * 0.4);
      const h = Math.max(12, Math.min(92, Math.round(14 + 74 * env * wave * ${gain})));
      b.style.height = h + "px";
    });
    if (playing && !reduced) {
      phase += 0.38;
      vinyl.style.transform = "rotate(" + ((phase * 28) % 360).toFixed(1) + "deg)";
    }
  }
  function syncTimer() {
    clearInterval(timer);
    if (playing && !reduced) timer = setInterval(renderFrame, ${speed});
    renderFrame();
  }
  playBtn.addEventListener("click", () => {
    playing = !playing;
    playBtn.textContent = playing ? "❚❚" : "▶";
    playBtn.setAttribute("aria-pressed", String(playing));
    playBtn.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
    syncTimer();
  });
  tabs.forEach((b, i) => b.addEventListener("click", () => { preset = i; renderFrame(); }));
  tablist.addEventListener("keydown", (e) => {
    let next = null;
    if (e.key === "ArrowRight") next = (preset + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (preset - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next !== null) { e.preventDefault(); preset = next; renderFrame(); tabs[next].focus(); }
  });
  syncTimer();
})();`;
      return { html, css, js };
    },
    mount(container, ctx) {
      const barsHtml = Array.from({ length: 18 }, () => '<div class="uiw-eq-bar"></div>').join("");
      container.innerHTML = `
        <div class="uiw is-dark uiw-tempo" data-root>
          <div class="uiw-tempo-glow" data-glow></div>
          <div class="uiw-head">
            <div style="display:flex;align-items:center;gap:12px;min-width:0">
              <div class="uiw-vinyl" data-vinyl></div>
              <div style="min-width:0">
                <div class="uiw-h-title">Midnight Tape</div>
                <div class="uiw-h-sub" data-sub>Analog Sessions · <span class="uiw-nowrap">96kHz FLAC</span></div>
              </div>
            </div>
            <button type="button" class="uiw-play-btn" data-play aria-pressed="true" aria-label="Pause audio">❚❚</button>
          </div>
          <div class="uiw-eq-stage" data-eq aria-hidden="true">${barsHtml}</div>
          <div class="uiw-seg" role="tablist" aria-label="Audio preset">
            <div class="uiw-seg-thumb" data-thumb></div>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="true" data-p="0">Studio</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-p="1">Warm</button>
            <button type="button" class="uiw-seg-btn" role="tab" aria-selected="false" data-p="2">Spatial</button>
          </div>
        </div>
      `;

      const presets = [
        { name: "Studio", grad: "linear-gradient(180deg,#e4e4e7,#71717a)", glow: "radial-gradient(circle,#a1a1aa,transparent 70%)", sub: 'Analog Sessions · <span class="uiw-nowrap">96kHz FLAC</span>', bias: 0 },
        { name: "Warm", grad: "linear-gradient(180deg,#fbbf24,#f97316)", glow: "radial-gradient(circle,#f97316,transparent 70%)", sub: 'Warm Tube · <span class="uiw-nowrap">+3dB Low Shelf</span>', bias: 1 },
        { name: "Spatial", grad: "linear-gradient(180deg,#67e8f9,#3b82f6,#818cf8)", glow: "radial-gradient(circle,#38bdf8,transparent 70%)", sub: 'Spatial Atmos · <span class="uiw-nowrap">360° Stage</span>', bias: 2 }
      ];

      const root = container.querySelector("[data-root]");
      const bars = Array.from(container.querySelectorAll(".uiw-eq-bar"));
      const vinyl = container.querySelector("[data-vinyl]");
      const playBtn = container.querySelector("[data-play]");
      const glow = container.querySelector("[data-glow]");
      const sub = container.querySelector("[data-sub]");
      const thumb = container.querySelector("[data-thumb]");
      const tablist = container.querySelector('[role="tablist"]');
      const pBtns = Array.from(container.querySelectorAll("[data-p]"));

      let playing = true;
      let preset = Number(ctx.params.preset || 0);
      let phase = 0;
      let intervalId = null;

      const kb = window.MotionLabApp && window.MotionLabApp.bindTablistKeys
        ? window.MotionLabApp.bindTablistKeys(tablist, () => pBtns, () => preset, (i) => { preset = i; renderFrame(); })
        : null;
      if (kb) ctx.onCleanup(() => kb.destroy());

      function stateSummary() {
        return `${playing ? "Playing" : "Paused"} · ${presets[preset].name} preset`;
      }

      function renderFrame() {
        const pr = presets[preset];
        const gain = Number(ctx.params.gain || 1);
        const reduced = ctx.isReducedMotion();
        glow.style.background = pr.glow;
        sub.innerHTML = pr.sub;
        thumb.style.transform = `translateX(${preset * 100}%)`;
        pBtns.forEach((b, i) => b.setAttribute("aria-selected", String(i === preset)));
        if (kb) kb.sync(preset);
        bars.forEach((b, i) => {
          b.style.background = pr.grad;
          if (!playing) {
            b.style.height = "14px";
            return;
          }
          const n = i / 17;
          let env = Math.sin(n * Math.PI);
          if (pr.bias === 1) env = Math.max(0.2, 1.15 - n * 0.7);
          if (pr.bias === 2) env = 0.45 + 0.55 * Math.abs(Math.cos(n * Math.PI));
          const wave = reduced
            ? 0.65
            : 0.45 + 0.35 * Math.sin(phase * 1.4 + i * 0.55) + 0.2 * Math.cos(phase * 2.1 - i * 0.4);
          const h = Math.max(12, Math.min(92, Math.round(14 + 74 * env * wave * gain)));
          b.style.height = `${h}px`;
        });
        if (playing && !reduced) {
          phase += 0.38;
          vinyl.style.transform = `rotate(${((phase * 28) % 360).toFixed(1)}deg)`;
        }
      }

      function syncPlayback() {
        if (intervalId !== null) {
          ctx.clearInterval(intervalId);
          intervalId = null;
        }
        root.style.setProperty("--c-eq-dur", `${ctx.params.eqSpeed}ms`);
        playBtn.textContent = playing ? "❚❚" : "▶";
        playBtn.setAttribute("aria-pressed", String(playing));
        playBtn.setAttribute("aria-label", playing ? "Pause audio" : "Play audio");
        if (playing) {
          intervalId = ctx.setInterval(renderFrame, Number(ctx.params.eqSpeed || 140));
        }
        renderFrame();
        ctx.emitState(stateSummary());
      }

      playBtn.addEventListener("click", () => {
        playing = !playing;
        syncPlayback();
      });
      pBtns.forEach((b, i) => b.addEventListener("click", () => {
        preset = i;
        renderFrame();
        ctx.emitState(stateSummary());
      }));

      syncPlayback();

      return {
        getStateSummary: stateSummary,
        setParam(key, val) {
          if (key === "preset") preset = Number(val);
          syncPlayback();
        },
        setPaused(isPaused) {
          playing = !isPaused;
          syncPlayback();
        },
        reset() {
          playing = true;
          preset = Number(ctx.params.preset || 0);
          phase = 0;
          syncPlayback();
        }
      };
    }
  });
})();
