/* Motion Lab Component — Optical Control V2 (Direction A: Optical Sphere)
 * Digital-native coated optical lens sphere (-3.0 to +3.0 EV) with 37-tick precision
 * radial vernier, 4-channel EV optical linkage, authentic photographic shutter polarity,
 * integer sixth-stop EV math (LCM(3, 2, 1) = 6), unwrapped rotary pointer drag,
 * WAAPI damped hard-stop recoil, and 3 optical coatings (Sapphire, Achromatic, Fluorite).
 */
(function () {
  "use strict";
  const reg = window.MotionLabComponents;
  if (!reg) return;

  let seq = 0;

  const MIN_TICKS = -18;
  const MAX_TICKS = 18;
  const CX = 140;
  const CY = 130;
  const TRACK_R = 82;

  /* Authentic 1/3-stop photographic shutter table at f/4 · ISO 100
   * Index 0 (-3.0 EV) -> 1/1000s (darker/faster), Index 9 (0.0 EV) -> 1/125s, Index 18 (+3.0 EV) -> 1/15s (brighter/slower)
   */
  const THIRD_STOP_SHUTTER = [
    "1/1000", "1/800", "1/640", "1/500", "1/400", "1/320",
    "1/250", "1/200", "1/160", "1/125", "1/100", "1/80",
    "1/60", "1/50", "1/40", "1/30", "1/25", "1/20", "1/15"
  ];

  /* Authentic 1/2-stop intermediate shutter values for odd half-stop ticks */
  const HALF_STOP_SHUTTER = {
    "-15": "1/750",
    "-9": "1/350",
    "-3": "1/180",
    "3": "1/90",
    "9": "1/45",
    "15": "1/22"
  };

  function numOr(val, fallback) {
    if (val === "" || val === null || val === undefined) return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  }

  function parseStep(val) {
    const s = String(val === undefined || val === null ? "1/3" : val).trim();
    if (s === "1/2" || s === "3") return 3;
    if (s === "1" || s === "6") return 6;
    if (s === "1/3" || s === "2") return 2;
    const n = Math.round(numOr(val, 2));
    if (n === 3 || n === 6) return n;
    return 2;
  }

  /* Contemporary Optical Coatings with graceful legacy finish URL mapping */
  function parseFinish(val) {
    const s = String(val || "sapphire").toLowerCase().trim();
    if (s === "sapphire" || s === "auto") return "sapphire";
    if (s === "achromatic" || s === "silver" || s === "graphite") return "achromatic";
    if (s === "fluorite" || s === "titanium") return "fluorite";
    return "sapphire";
  }

  function clampTicks(t) {
    return Math.max(MIN_TICKS, Math.min(MAX_TICKS, Math.round(t)));
  }

  function snapTicks(rawTicks, stepTicks) {
    const step = parseStep(stepTicks);
    return clampTicks(Math.round(rawTicks / step) * step);
  }

  function evToTicks(evVal, stepTicks) {
    const clampedEv = Math.max(-3, Math.min(3, numOr(evVal, 0.7)));
    return snapTicks(clampedEv * 6, stepTicks);
  }

  function ticksToRoundedEv(ticks) {
    if (ticks === 0) return 0;
    const rounded = Number((ticks / 6).toFixed(1));
    return rounded === 0 ? 0 : rounded;
  }

  function stepLabel(stepTicks) {
    const s = parseStep(stepTicks);
    if (s === 6) return "1 EV";
    if (s === 3) return "1/2 EV";
    return "1/3 EV";
  }

  function formatEv(ticks) {
    const t = clampTicks(ticks);
    if (t === 0) {
      return {
        signChar: "+",
        signHidden: true,
        digits: "0.0",
        ascii: "0.0",
        label: "0.0 EV"
      };
    }
    const isNeg = t < 0;
    const digits = (Math.abs(t) / 6).toFixed(1);
    const ascii = (isNeg ? "-" : "+") + digits;
    return {
      signChar: isNeg ? "−" : "+",
      signHidden: false,
      digits,
      ascii,
      label: ascii + " EV"
    };
  }

  function shutterForTicks(ticks) {
    const t = clampTicks(ticks);
    const half = HALF_STOP_SHUTTER[String(t)];
    if (half) return half + "s";
    const idx = Math.max(0, Math.min(18, Math.round((t + 18) / 2)));
    return THIRD_STOP_SHUTTER[idx] + "s";
  }

  function normalizeAngleDelta(deltaRad) {
    let d = deltaRad;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function easeSmoothOut(t) {
    const inv = 1 - Math.max(0, Math.min(1, t));
    return 1 - inv * inv * inv;
  }

  function polar(cx, cy, r, degFromTop) {
    const rad = ((degFromTop - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }

  function arcPath(cx, cy, r, startDeg, endDeg) {
    if (Math.abs(endDeg - startDeg) < 0.05) return "";
    const s = polar(cx, cy, r, startDeg);
    const e = polar(cx, cy, r, endDeg);
    const sweep = endDeg > startDeg ? 1 : 0;
    const large = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} ${sweep} ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
  }

  /* 4-Channel Optical Coating Palette Engine (Sapphire, Achromatic Quartz, Fluorite AR) */
  function computeOpticalPalette(finish, isDark, norm, locked) {
    const highKey = Math.max(0, (norm - 0.5) * 2);
    const highKeySq = highKey * highKey;
    const satScale = locked ? 0.52 : 1;

    if (finish === "achromatic") {
      const h = 218 - norm * 4;
      const sTop = ((isDark ? 7 : 9) * satScale).toFixed(1);
      const sMid = ((isDark ? 9 : 10) * satScale).toFixed(1);
      const sDeep = ((isDark ? 10 : 11) * satScale).toFixed(1);
      return {
        cTop: `hsl(${h.toFixed(1)}, ${sTop}%, ${(isDark ? 32 + norm * 66 : 45 + norm * 54).toFixed(1)}%)`,
        cMid: `hsl(${(h + 2).toFixed(1)}, ${sMid}%, ${(isDark ? 18 + norm * 65 : 27 + norm * 60).toFixed(1)}%)`,
        cDeep: `hsl(${(h + 4).toFixed(1)}, ${sDeep}%, ${(isDark ? 8 + norm * 50 : 14 + norm * 53).toFixed(1)}%)`,
        caustic: "#FFFFFF",
        auraCore: isDark ? "#E6EEF9" : "#7B88A1",
        auraMid: isDark ? "#9AA8C2" : "#A6B2C8",
        haloRing: "#5E6B84",
        accent: isDark ? "#DCE3F0" : "#374257",
        accentSoft: isDark ? "#B8C4DA" : "#5A657A",
        rimMid: isDark ? "#C8D2E6" : "#8E9AB2",
        pearlMid: isDark ? "#F0F4FC" : "#ECEFF5",
        pearlBase: isDark ? "#9CA9C0" : "#BFC7D6",
        pearlRim: isDark ? "#CBD5E8" : "#374257",
        pearlHalo: isDark ? "#DCE5F5" : "#6D7A94",
        planeTint: isDark ? "rgba(232, 239, 250, 0.08)" : "rgba(255, 255, 255, 0.16)"
      };
    }

    if (finish === "fluorite") {
      const h = 194 - norm * 14;
      const sTop = ((isDark ? 44 + norm * 22 : 42 + norm * 22) * satScale).toFixed(1);
      const sMid = ((isDark ? 50 + norm * 16 : 48 + norm * 14) * satScale).toFixed(1);
      const sDeep = (((isDark ? 48 : 48) - highKeySq * 8) * satScale).toFixed(1);
      return {
        cTop: `hsl(${(h - 6).toFixed(1)}, ${sTop}%, ${(isDark ? 33 + norm * 64 : 45 + norm * 54).toFixed(1)}%)`,
        cMid: `hsl(${h.toFixed(1)}, ${sMid}%, ${(isDark ? 18 + norm * 64 : 26 + norm * 60).toFixed(1)}%)`,
        cDeep: `hsl(${(h + 6).toFixed(1)}, ${sDeep}%, ${(isDark ? 9 + norm * 48 : 13 + norm * 53).toFixed(1)}%)`,
        caustic: isDark ? "#C6F7FA" : "#FFFFFF",
        auraCore: isDark ? "#6FDDE6" : "#2297A5",
        auraMid: isDark ? "#2995A5" : "#66C8D3",
        haloRing: "#188594",
        accent: isDark ? "#68D2DC" : "#126E7C",
        accentSoft: isDark ? "#4AB6C2" : "#2E8F9D",
        rimMid: isDark ? "#8CE4EC" : "#5CBAC6",
        pearlMid: isDark ? "#E9FAFC" : "#E5F4F6",
        pearlBase: isDark ? "#76CCD6" : "#A7D4DB",
        pearlRim: isDark ? "#7FE2EC" : "#126E7C",
        pearlHalo: isDark ? "#68D2DC" : "#208E9E",
        planeTint: isDark ? "rgba(164, 240, 246, 0.08)" : "rgba(235, 252, 255, 0.16)"
      };
    }

    /* Default: Sapphire Coating (Cobalt-Indigo) */
    const h = 228 - norm * 16;
    const sTop = ((isDark ? 46 + norm * 24 : 44 + norm * 24) * satScale).toFixed(1);
    const sMid = ((isDark ? 48 + norm * 18 : 48 + norm * 16) * satScale).toFixed(1);
    const sDeep = (((isDark ? 48 : 48) - highKeySq * 8) * satScale).toFixed(1);
    return {
      cTop: `hsl(${(h - 6).toFixed(1)}, ${sTop}%, ${(isDark ? 34 + norm * 63 : 47 + norm * 52).toFixed(1)}%)`,
      cMid: `hsl(${h.toFixed(1)}, ${sMid}%, ${(isDark ? 19 + norm * 63 : 28 + norm * 58).toFixed(1)}%)`,
      cDeep: `hsl(${(h + 6).toFixed(1)}, ${sDeep}%, ${(isDark ? 9 + norm * 48 : 14 + norm * 52).toFixed(1)}%)`,
      caustic: isDark ? "#C4D8FF" : "#FFFFFF",
      auraCore: isDark ? "#8AB2FF" : "#4E7BF0",
      auraMid: isDark ? "#4B72E4" : "#7FA7FF",
      haloRing: "#3B69E6",
      accent: isDark ? "#8FB2FF" : "#2D56D8",
      accentSoft: isDark ? "#6B92F0" : "#4E74E6",
      rimMid: isDark ? "#9EB8FF" : "#7B9BF0",
      pearlMid: isDark ? "#EDF3FF" : "#E8EFFC",
      pearlBase: isDark ? "#8BA9F2" : "#B6C7EE",
      pearlRim: isDark ? "#96B8FF" : "#2D56D8",
      pearlHalo: isDark ? "#88AEFF" : "#3E6AE8",
      planeTint: isDark ? "rgba(186, 210, 255, 0.08)" : "rgba(242, 247, 255, 0.16)"
    };
  }

  /* Stationary Scale + Atmospheric Aura SVG (viewBox 0 0 280 260) */
  function buildScaleSvgMarkup(opts) {
    const { uid, prefix, visualTicks, snappedTicks, range, finish, isDark, locked, boundaryDir } = opts;
    const ev = visualTicks / 6;
    const norm = Math.max(0, Math.min(1, (ev + 3) / 6));
    const highKey = Math.max(0, (norm - 0.5) * 2);
    const highKeySq = highKey * highKey;
    const pal = computeOpticalPalette(finish, isDark, norm, locked);
    const lockAuraScale = locked ? 0.52 : 1;
    const sphereR = 55.5 + norm * 4.5;

    const auraR = (76 + norm * 48).toFixed(1);
    const auraPeak = ((isDark ? 0.055 + norm * 0.28 + highKeySq * 0.25 : 0.04 + norm * 0.15 + highKeySq * 0.17) * lockAuraScale).toFixed(3);
    const auraMidOp = (Number(auraPeak) * 0.42).toFixed(3);
    const auraTailOp = (Number(auraPeak) * 0.10).toFixed(3);

    /* Refined translucent coating-tinted atmospheric halo ring in Light mode for high-EV bloom visibility */
    const lightHaloStrength = !isDark && highKey > 0.02 ? Math.pow(highKey, 1.12) * (locked ? 0.46 : 1) : 0;
    const haloOuterR = (88 + highKey * 35).toFixed(1);
    const haloCoronaR = (sphereR + 5.5 + highKey * 7.5).toFixed(1);

    const tickInactive = isDark ? "rgba(220, 229, 248, 0.20)" : "rgba(24, 36, 68, 0.18)";
    const tickMajorInactive = isDark ? "rgba(228, 236, 252, 0.40)" : "rgba(24, 36, 68, 0.36)";
    const trackGuide = isDark ? "rgba(220, 229, 248, 0.09)" : "rgba(24, 36, 68, 0.08)";
    const trackSpan = isDark ? "rgba(220, 229, 248, 0.17)" : "rgba(24, 36, 68, 0.15)";
    const activeTickOpacity = locked ? "0.52" : "1";

    const litCutoff = Math.round(visualTicks);
    let ticksMarkup = "";
    for (let i = MIN_TICKS; i <= MAX_TICKS; i++) {
      const deg = (i / MAX_TICKS) * (range / 2);
      const isZero = i === 0;
      const isMajor = i % 6 === 0;
      const isThird = !isMajor && i % 2 === 0;
      const r1 = isZero ? 90.0 : isMajor ? 91.0 : isThird ? 92.0 : 92.8;
      const r2 = isZero ? 104.0 : isMajor ? 102.0 : isThird ? 98.5 : 96.5;
      const p1 = polar(CX, CY, r1, deg);
      const p2 = polar(CX, CY, r2, deg);
      const isLit = litCutoff === 0
        ? isZero
        : (litCutoff > 0 && i >= 0 && i <= litCutoff) || (litCutoff < 0 && i <= 0 && i >= litCutoff);
      const stroke = isLit ? pal.accent : (isMajor ? tickMajorInactive : tickInactive);
      const sw = isZero ? 2.0 : isMajor ? 1.55 : isThird ? 1.1 : 0.85;
      const opAttr = isLit ? ` opacity="${activeTickOpacity}"` : "";
      ticksMarkup += `<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${opAttr}/>`;
    }

    const rLabel = 115.5;
    const labelDefs = [
      { deg: -range / 2, text: "−3", active: snappedTicks === MIN_TICKS, flash: boundaryDir === -1 },
      { deg: 0, text: "0", active: snappedTicks === 0, flash: false },
      { deg: range / 2, text: "+3", active: snappedTicks === MAX_TICKS, flash: boundaryDir === 1 }
    ];
    const labelsMarkup = labelDefs.map((item) => {
      const p = polar(CX, CY, rLabel, item.deg);
      const cls = `${prefix}-scale-label${item.active ? " is-active" : ""}${item.flash ? " is-boundary-flash" : ""}`;
      return `<text class="${cls}" x="${p.x.toFixed(2)}" y="${p.y.toFixed(2)}">${item.text}</text>`;
    }).join("");

    const rangeArc = arcPath(CX, CY, TRACK_R, -range / 2, range / 2);
    const zeroDatum = polar(CX, CY, TRACK_R, 0);

    return `
      <defs>
        <radialGradient id="${uid}-aura" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stop-color="${pal.auraCore}" stop-opacity="${auraPeak}"/>
          <stop offset="46%" stop-color="${pal.auraMid}" stop-opacity="${auraMidOp}"/>
          <stop offset="82%" stop-color="${pal.auraMid}" stop-opacity="${auraTailOp}"/>
          <stop offset="100%" stop-color="${pal.auraMid}" stop-opacity="0"/>
        </radialGradient>
        ${lightHaloStrength > 0.01 ? `
        <radialGradient id="${uid}-halo-ring" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${pal.haloRing}" stop-opacity="0"/>
          <stop offset="44%" stop-color="${pal.haloRing}" stop-opacity="0"/>
          <stop offset="58%" stop-color="${pal.haloRing}" stop-opacity="${(lightHaloStrength * 0.32).toFixed(3)}"/>
          <stop offset="74%" stop-color="${pal.auraMid}" stop-opacity="${(lightHaloStrength * 0.18).toFixed(3)}"/>
          <stop offset="90%" stop-color="${pal.auraMid}" stop-opacity="${(lightHaloStrength * 0.05).toFixed(3)}"/>
          <stop offset="100%" stop-color="${pal.auraMid}" stop-opacity="0"/>
        </radialGradient>` : ""}
      </defs>

      <!-- Atmospheric optical aura (EV-linked, zero clipping inside 280x260) -->
      <circle cx="${CX}" cy="${CY}" r="${auraR}" fill="url(#${uid}-aura)"/>
      ${lightHaloStrength > 0.01 ? `
      <circle cx="${CX}" cy="${CY}" r="${haloOuterR}" fill="url(#${uid}-halo-ring)"/>
      <circle cx="${CX}" cy="${CY}" r="${haloCoronaR}" fill="none" stroke="${pal.haloRing}" stroke-width="1.15" stroke-opacity="${(lightHaloStrength * 0.28).toFixed(3)}"/>` : ""}

      <!-- 37 precision radial vernier ticks -->
      <g>${ticksMarkup}</g>

      <!-- Scale labels (-3, 0, +3) -->
      <g>${labelsMarkup}</g>

      <!-- Concentric hairline orbital track & 12 o'clock calibration anchor -->
      <circle cx="${CX}" cy="${CY}" r="${TRACK_R}" fill="none" stroke="${trackGuide}" stroke-width="0.9"/>
      <path d="${rangeArc}" fill="none" stroke="${trackSpan}" stroke-width="1.05" stroke-linecap="round"/>
      <circle cx="${zeroDatum.x.toFixed(2)}" cy="${zeroDatum.y.toFixed(2)}" r="2.0" fill="${pal.accent}" opacity="${locked ? "0.45" : "0.88"}"/>
    `;
  }

  /* Dynamic Coated Optical Sphere + Active Arc + Orbital Specular Pearl SVG (viewBox 0 0 280 260) */
  function buildOpticsSvgMarkup(opts) {
    const { uid, prefix, visualTicks, range, finish, isDark, locked } = opts;
    const ev = visualTicks / 6;
    const norm = Math.max(0, Math.min(1, (ev + 3) / 6));
    const highKey = Math.max(0, (norm - 0.5) * 2);
    const highKeySq = highKey * highKey;
    const angle = (visualTicks / MAX_TICKS) * (range / 2);
    const pal = computeOpticalPalette(finish, isDark, norm, locked);

    const sphereR = 55.5 + norm * 4.5;
    const lockScale = locked ? 0.68 : 1;

    /* 4-Channel Optical Linkage parameters */
    const specGradR = (42 + norm * 32).toFixed(1);
    const specOp = ((isDark ? 0.15 + norm * 0.34 + highKeySq * 0.28 : 0.28 + norm * 0.34 + highKeySq * 0.24) * lockScale).toFixed(3);
    const specMidOp = (Number(specOp) * 0.36).toFixed(3);
    const causticOp = ((0.05 + norm * 0.24 + highKeySq * 0.28) * lockScale).toFixed(3);
    const causticMidOp = (Number(causticOp) * 0.42).toFixed(3);

    const ringTilt = (-33 + norm * 24).toFixed(1);
    const ringRy = (18.5 + norm * 11.5).toFixed(1);
    const ringStrokeOp = ((isDark ? 0.28 + norm * 0.34 : 0.46 + norm * 0.34) * (locked ? 0.72 : 1)).toFixed(3);

    const counterTilt = (16 + norm * 10).toFixed(1);
    const counterRy = (13.0 + norm * 7.0).toFixed(1);
    const counterStrokeOp = ((isDark ? 0.06 + norm * 0.09 : 0.10 + norm * 0.11) * (locked ? 0.65 : 1)).toFixed(3);

    /* Curved upper-left convex optical sheen crescent */
    const sheenR = sphereR - 6.5;
    const sh1 = polar(CX, CY, sheenR, -62);
    const sh2 = polar(CX, CY, sheenR, -16);
    const sheenPath = `M ${sh1.x.toFixed(2)} ${sh1.y.toFixed(2)} A ${sheenR.toFixed(1)} ${sheenR.toFixed(1)} 0 0 1 ${sh2.x.toFixed(2)} ${sh2.y.toFixed(2)}`;
    const sheenOp = ((isDark ? 0.16 + norm * 0.44 : 0.30 + norm * 0.46) * lockScale).toFixed(3);

    const activeArc = arcPath(CX, CY, TRACK_R, 0, angle);
    const handlePos = polar(CX, CY, TRACK_R, angle);
    const hx = handlePos.x.toFixed(2);
    const hy = handlePos.y.toFixed(2);

    /* Tactile Pearl vs Locked Pinned Hollow Detent Marker */
    let handleMarkup = "";
    if (locked) {
      const hollowFill = isDark ? "#171B26" : "#F8FAFD";
      handleMarkup = `
        <g class="${prefix}-pearl-wrap is-detent">
          <circle cx="${hx}" cy="${hy}" r="6.0" fill="${hollowFill}" stroke="${pal.accentSoft}" stroke-width="1.85"/>
          <circle cx="${hx}" cy="${hy}" r="2.05" fill="${pal.accentSoft}"/>
        </g>
      `;
    } else if (isDark) {
      const gx = (handlePos.x - 1.9).toFixed(2);
      const gy = (handlePos.y - 2.0).toFixed(2);
      handleMarkup = `
        <g class="${prefix}-pearl-wrap">
          <circle class="${prefix}-pearl-halo" cx="${hx}" cy="${hy}" r="14.5" fill="url(#${uid}-pearl-halo)" opacity="0.86"/>
          <circle cx="${hx}" cy="${hy}" r="6.6" fill="url(#${uid}-pearl-body)" stroke="${pal.pearlRim}" stroke-width="1.25"/>
          <circle cx="${gx}" cy="${gy}" r="1.6" fill="#FFFFFF" opacity="0.94"/>
        </g>
      `;
    } else {
      const gx = (handlePos.x - 2.0).toFixed(2);
      const gy = (handlePos.y - 2.1).toFixed(2);
      const sy = (handlePos.y + 2.0).toFixed(2);
      handleMarkup = `
        <g class="${prefix}-pearl-wrap">
          <circle cx="${hx}" cy="${sy}" r="8.2" fill="url(#${uid}-pearl-drop)"/>
          <circle class="${prefix}-pearl-halo" cx="${hx}" cy="${hy}" r="12.5" fill="url(#${uid}-pearl-halo)" opacity="0.72"/>
          <circle cx="${hx}" cy="${hy}" r="6.8" fill="url(#${uid}-pearl-body)" stroke="${pal.pearlRim}" stroke-width="1.7"/>
          <circle cx="${gx}" cy="${gy}" r="1.75" fill="#FFFFFF" opacity="0.96"/>
        </g>
      `;
    }

    return `
      <defs>
        <radialGradient id="${uid}-ground" cx="50%" cy="54%" r="50%">
          <stop offset="62%" stop-color="${isDark ? "#05070D" : "#152242"}" stop-opacity="${isDark ? "0.42" : "0.14"}"/>
          <stop offset="100%" stop-color="${isDark ? "#05070D" : "#152242"}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${uid}-sphere" cx="34%" cy="26%" r="74%">
          <stop offset="0%" stop-color="${pal.cTop}"/>
          <stop offset="46%" stop-color="${pal.cMid}"/>
          <stop offset="100%" stop-color="${pal.cDeep}"/>
        </radialGradient>
        <radialGradient id="${uid}-caustic" cx="68%" cy="74%" r="56%">
          <stop offset="0%" stop-color="${pal.caustic}" stop-opacity="${causticOp}"/>
          <stop offset="56%" stop-color="${pal.caustic}" stop-opacity="${causticMidOp}"/>
          <stop offset="100%" stop-color="${pal.caustic}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${uid}-spec" cx="31%" cy="23%" r="${specGradR}%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${specOp}"/>
          <stop offset="48%" stop-color="#FFFFFF" stop-opacity="${specMidOp}"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="${uid}-rim" x1="14%" y1="10%" x2="86%" y2="90%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="${(isDark ? 0.54 + highKey * 0.24 : 0.86 + highKey * 0.12).toFixed(2)}"/>
          <stop offset="48%" stop-color="${pal.rimMid}" stop-opacity="${isDark ? "0.26" : "0.42"}"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="${(isDark ? 0.16 + highKey * 0.22 : 0.48 + highKey * 0.24).toFixed(2)}"/>
        </linearGradient>
        <radialGradient id="${uid}-pearl-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="${pal.pearlHalo}" stop-opacity="${isDark ? "0.52" : "0.30"}"/>
          <stop offset="58%" stop-color="${pal.pearlHalo}" stop-opacity="${isDark ? "0.18" : "0.10"}"/>
          <stop offset="100%" stop-color="${pal.pearlHalo}" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="${uid}-pearl-body" cx="33%" cy="27%" r="72%">
          <stop offset="0%" stop-color="#FFFFFF"/>
          <stop offset="52%" stop-color="${pal.pearlMid}"/>
          <stop offset="100%" stop-color="${pal.pearlBase}"/>
        </radialGradient>
        <radialGradient id="${uid}-pearl-drop" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#14203C" stop-opacity="0.24"/>
          <stop offset="60%" stop-color="#14203C" stop-opacity="0.09"/>
          <stop offset="100%" stop-color="#14203C" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${uid}-sphere-clip">
          <circle cx="${CX}" cy="${CY}" r="${sphereR.toFixed(2)}"/>
        </clipPath>
      </defs>

      <!-- Active EV sweep arc from 12 o'clock to current angle -->
      ${activeArc ? `<path d="${activeArc}" fill="none" stroke="${pal.accent}" stroke-width="2.1" stroke-linecap="round" opacity="${locked ? "0.46" : isDark ? "0.92" : "0.86"}"/>` : ""}

      <!-- Grounded sculptural ambient contact shadow -->
      <circle cx="${CX}" cy="${CY + 3.5}" r="${(sphereR + 4.5).toFixed(1)}" fill="url(#${uid}-ground)"/>

      <!-- Multi-coated translucent refractive optical sphere -->
      <circle cx="${CX}" cy="${CY}" r="${sphereR.toFixed(2)}" fill="url(#${uid}-sphere)"/>
      <circle cx="${CX}" cy="${CY}" r="${sphereR.toFixed(2)}" fill="url(#${uid}-caustic)"/>
      <circle cx="${CX}" cy="${CY}" r="${sphereR.toFixed(2)}" fill="url(#${uid}-spec)"/>

      <!-- Internal multi-element angled refractive planes & optical sheen -->
      <g clip-path="url(#${uid}-sphere-clip)">
        <ellipse cx="${CX}" cy="${CY + 3.5}" rx="${(sphereR * 0.99).toFixed(1)}" ry="${ringRy}"
          transform="rotate(${ringTilt} ${CX} ${CY + 3.5})"
          fill="${pal.planeTint}"
          stroke="#FFFFFF"
          stroke-opacity="${ringStrokeOp}"
          stroke-width="1.15"/>
        <ellipse cx="${CX}" cy="${CY - 5}" rx="${(sphereR * 0.92).toFixed(1)}" ry="${counterRy}"
          transform="rotate(${counterTilt} ${CX} ${CY - 5})"
          fill="none"
          stroke="#FFFFFF"
          stroke-opacity="${counterStrokeOp}"
          stroke-width="0.85"/>
        <path d="${sheenPath}" fill="none" stroke="#FFFFFF" stroke-width="1.65" stroke-linecap="round" opacity="${sheenOp}"/>
      </g>

      <!-- Fresnel glass rim sheen -->
      <circle cx="${CX}" cy="${CY}" r="${(sphereR - 0.55).toFixed(2)}" fill="none" stroke="url(#${uid}-rim)" stroke-width="1.25"/>

      <!-- Orbital tactile specular pearl handle / locked hollow detent marker -->
      ${handleMarkup}
    `;
  }

  function lockIconSvg(locked, prefix) {
    if (locked) {
      return `<svg class="${prefix}-lock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.6"/><path d="M5.5 7.25V5.2a2.5 2.5 0 0 1 5 0v2.05"/></svg>`;
    }
    return `<svg class="${prefix}-lock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.6"/><path d="M5.5 7.25V5.2a2.5 2.5 0 0 1 4.72-1.15"/></svg>`;
  }

  function resolveTheme(el) {
    if (el && typeof el.closest === "function") {
      const scoped = el.closest("[data-ml-theme], [data-theme]");
      if (scoped) {
        const val = scoped.getAttribute("data-ml-theme") || scoped.getAttribute("data-theme");
        if (val === "dark" || val === "light") return val;
      }
    }
    const docTheme = typeof document !== "undefined" && document.documentElement
      ? document.documentElement.getAttribute("data-theme")
      : "";
    return docTheme === "dark" ? "dark" : "light";
  }

  reg.register({
    id: "optical-control",
    title: "Optical Control",
    category: "Controls",
    sourceFile: "assets/js/components/optical-control.js",
    tagline: "Digital-native coated optical sphere exposure controller (-3.0 to +3.0 EV) with a 37-tick radial vernier, 4-channel luminance/refraction linkage, authentic shutter polarity, and orbital specular pearl.",
    triggers: "Drag sphere or pearl (rotary/vertical) · Arrow / PageUp / PageDown / Home / End / 0 · − / 0 / + segmented stepper · Lock pill",
    tokens: "--ml-r-24; --ml-r-full; --ml-dur-quick: 150ms; --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);",
    capabilities: { reset: true, replay: false, pause: false },
    controls: [
      { key: "ev", label: "EV Value", type: "range", min: -3, max: 3, step: 0.1, unit: " EV", value: 0.7 },
      {
        key: "evStep",
        label: "Step",
        type: "select",
        value: "1/3",
        options: [
          { value: "1/3", label: "1/3 EV (Fine)" },
          { value: "1/2", label: "1/2 EV (Half)" },
          { value: "1", label: "1 EV (Full)" }
        ]
      },
      { key: "rotationRange", label: "Rotation Range", type: "range", min: 180, max: 300, step: 15, unit: "°", value: 270 },
      { key: "duration", label: "Motion Duration", type: "range", min: 80, max: 360, step: 20, unit: "ms", value: 180 },
      {
        key: "finish",
        label: "Optical Coating",
        type: "select",
        value: "sapphire",
        options: [
          { value: "sapphire", label: "Sapphire Coating" },
          { value: "achromatic", label: "Achromatic Quartz" },
          { value: "fluorite", label: "Fluorite AR" }
        ]
      }
    ],
    designDependencies: {
      primitives: [
        "Custom ARIA rotary slider (role='slider') with unwrapped angular + near-center vertical pointer drag",
        "Accessible Lock pill toggle (aria-pressed) that stays enabled and keyboard-focusable while locking dial and stepper input"
      ],
      semanticTokens: [
        "--ml-font-sans",
        "--ml-font-mono",
        "--ml-r-24",
        "--ml-r-full",
        "--ml-dur-instant",
        "--ml-dur-quick",
        "--ml-ease-smooth-out",
        "--ml-color-focus"
      ],
      localTokens: [
        "2-Theme Optical Canvas: --opt-card-bg / --opt-card-border / --opt-card-rim / --opt-card-shadow (Obsidian Dark & Alabaster Light)",
        "Editorial Typography & Hairline Controls: --opt-ink / --opt-ink-secondary / --opt-ink-muted / --opt-divider / --opt-ctrl-bg / --opt-ctrl-border",
        "Optical Coating Accents: --opt-accent / --opt-accent-soft / --opt-accent-border (Sapphire Coating, Achromatic Quartz, Fluorite AR)",
        "Live Optical Motion: --opt-dur"
      ],
      runtimeDependencies: [
        "Zero external runtime dependencies (pure inline SVG coated optics + Web Animations API damped hard-stop recoil)"
      ]
    },
    designNotes: {
      problem: "Exposure compensation spans a bidirectional range (-3.0 to +3.0 EV) in fractional stops, yet traditional metallic dial replicas feel heavy and dated while plain sliders lack intuitive visual luminance feedback.",
      states: [
        "Underexposed (-3.0 EV) — Deep compressed shadow core, tightened specular glint, collapsed outer aura, active counter-clockwise arc from 12 o'clock, shutter at 1/1000s eq.",
        "Neutral Calibrated (0.0 EV) — Balanced translucent optical glass body, centered calm specular, illuminated 12 o'clock zero tick, shutter at 1/125s eq., hidden sign slot for zero jitter.",
        "Overexposed (+3.0 EV) — Entire sphere shadow floor lifted into high-key radiance, expanded specular bloom, dilated refractive plane, expanded atmospheric halo (with coating-tinted halo ring on Alabaster), shutter at 1/15s eq.",
        "Locked (Pill Engaged) — Aura dims ~45%, glowing pearl transforms into a pinned hollow detent marker, dial enters aria-disabled='true', stepper buttons disable, and the Lock pill remains fully interactive and keyboard-focusable."
      ],
      motionPrinciple: "Direct pointer manipulation blends unwrapped angular tracking with near-center vertical drag (r < 16px) so there is never an atan2 ±180° jump. Discrete button, keyboard, and reset steps smoothly interpolate across the circular arc and all 4 optical channels over duration ms; pushing past ±3.0 EV fires a 140ms ±3deg damped WAAPI recoil; Reduced Motion snaps all updates cleanly.",
      useWhen: [
        "Exposure compensation, optical luminance calibration, camera sensor controls, or bipolar light/gain tuning where real-time optical response clarifies the numeric readout."
      ],
      avoidWhen: [
        "Unbounded numeric inputs or cramped table cells without space for a circular optical instrument."
      ],
      decisions: [
        "Replaced hardware metal/LCD tropes with a single digital-native coated optical sphere flanked by 37 precision radial vernier ticks and a quiet hairline footer.",
        "Preserved exact integer sixth-stop EV math (ticks in [-18, +18], LCM(3, 2, 1) = 6) so 1/3, 1/2, and 1 EV steps never drift or emit -0.0.",
        "Paired every optical coating (Sapphire, Achromatic Quartz, Fluorite AR) with calibrated Obsidian (Dark) and Alabaster (Light) palettes, including a translucent coating-tinted halo ring on white so +3.0 EV bloom stays unmistakable.",
        "Kept a fixed-width sign slot with dynamic aria-hidden='true' at 0.0 EV so stepping across zero produces 0px horizontal shift and never announces +0.0 to screen readers."
      ],
      accessibility: [
        "Optical dial implements role='slider' with live aria-valuemin='-3', aria-valuemax='3', aria-valuenow, aria-valuetext (EV value, equivalent shutter, simulated state, lock state), and aria-disabled when locked.",
        "Full keyboard control: ArrowRight/ArrowUp (+1 step), ArrowLeft/ArrowDown (-1 step), PageUp/PageDown (±1.0 EV), Home (-3.0 EV), End (+3.0 EV), and 0/Backspace (reset to 0.0 EV).",
        "Lock pill uses aria-pressed and stays enabled and focusable in locked mode so keyboard users can never be trapped.",
        "All text labels maintain >= 4.5:1 WCAG AA contrast across Obsidian and Alabaster themes, with zero aria-live spam during drag and full prefers-reduced-motion support."
      ]
    },
    getExportCode(p) {
      const initStep = parseStep(p.evStep);
      const initTicks = evToTicks(p.ev, initStep);
      const initRange = Math.max(180, Math.min(300, Math.round(numOr(p.rotationRange, 270))));
      const initDuration = Math.max(80, Math.min(360, Math.round(numOr(p.duration, 180))));
      const initFinish = parseFinish(p.finish);
      const evFmt = formatEv(initTicks);
      const shutter = shutterForTicks(initTicks);
      const finishClass = initFinish !== "sapphire" ? ` opt-sphere--${initFinish}` : "";
      const initScaleSvg = buildScaleSvgMarkup({
        uid: "opt-standalone",
        prefix: "opt",
        visualTicks: initTicks,
        snappedTicks: initTicks,
        range: initRange,
        finish: initFinish,
        isDark: false,
        locked: false,
        boundaryDir: 0
      });
      const initOpticsSvg = buildOpticsSvgMarkup({
        uid: "opt-standalone",
        prefix: "opt",
        visualTicks: initTicks,
        range: initRange,
        finish: initFinish,
        isDark: false,
        locked: false
      });

      const html = `<div class="opt-demo-shell" id="optical-control-shell" data-theme="light">
  <div class="opt-demo-bar">
    <button type="button" class="opt-theme-toggle" data-theme-toggle aria-pressed="false">Switch to Obsidian</button>
  </div>

  <section class="opt-sphere${finishClass}" id="optical-control-demo" style="--opt-dur:${initDuration}ms" aria-label="Optical exposure compensation controller">
    <header class="opt-head">
      <span class="opt-title">Exposure</span>
      <span class="opt-mode">SIMULATION</span>
    </header>

    <div class="opt-stage">
      <div
        class="opt-dial"
        data-dial
        role="slider"
        tabindex="0"
        aria-label="Exposure compensation dial"
        aria-valuemin="-3"
        aria-valuemax="3"
        aria-valuenow="${ticksToRoundedEv(initTicks)}"
        aria-valuetext="${evFmt.label}, equivalent shutter ${shutter}, simulated"
        aria-disabled="false"
      >
        <div class="opt-layer" aria-hidden="true">
          <svg class="opt-svg" viewBox="0 0 280 260" data-scale-svg>${initScaleSvg}</svg>
        </div>
        <div class="opt-rotor" data-rotor aria-hidden="true">
          <svg class="opt-svg" viewBox="0 0 280 260" data-optics-svg>${initOpticsSvg}</svg>
        </div>
      </div>
    </div>

    <div class="opt-readout">
      <div class="opt-ev-line">
        <span class="opt-ev-sign${evFmt.signHidden ? " is-hidden" : ""}" data-ev-sign aria-hidden="${evFmt.signHidden ? "true" : "false"}">${evFmt.signChar}</span><span class="opt-ev-num" data-ev-num>${evFmt.digits}</span><span class="opt-ev-unit">EV</span>
      </div>
      <div class="opt-subtitle" data-subtitle>
        <span>Exposure compensation ·</span>
        <span class="opt-shutter" data-shutter>${shutter} eq.</span>
      </div>
    </div>

    <div class="opt-footer">
      <button type="button" class="opt-lock" data-lock aria-pressed="false" aria-label="Lock exposure dial">
        <span data-lock-icon>${lockIconSvg(false, "opt")}</span>
        <span data-lock-label>Lock</span>
      </button>

      <div class="opt-stepper" role="group" aria-label="Exposure step buttons">
        <button type="button" class="opt-step-btn" data-step="-1" aria-label="Decrease exposure compensation">−</button>
        <button type="button" class="opt-step-btn${initTicks !== 0 ? " is-nonzero" : ""}" data-reset-ev aria-label="Reset exposure to 0.0 EV">0</button>
        <button type="button" class="opt-step-btn" data-step="1" aria-label="Increase exposure compensation">+</button>
      </div>
    </div>
  </section>
</div>`;

      const css = `/* Standalone Optical Control V2 — Direction A: Optical Sphere (Zero External Dependencies) */
:root {
  --ml-font-sans: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --ml-font-mono: "Roboto Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  --ml-color-focus: #2257f2;
  --ml-r-24: 24px;
  --ml-r-full: 9999px;
  --ml-dur-instant: 80ms;
  --ml-dur-quick: 150ms;
  --ml-ease-smooth-out: cubic-bezier(0.22, 1, 0.36, 1);
}
html, body { width: 100%; }
body { transition: background-color 180ms ease, color 180ms ease; }
body[data-demo-theme="light"] { background: #eef1f7; color: #131826; --ml-color-focus: #2257f2; }
body[data-demo-theme="dark"] { background: #0c0e15; color: #f5f7fc; --ml-color-focus: #7aa0ff; }
.opt-demo-shell { width: min(calc(100vw - 32px), 380px); max-width: 380px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.opt-demo-bar { width: 100%; display: flex; justify-content: flex-end; }
.opt-theme-toggle { appearance: none; height: 28px; padding: 0 12px; border-radius: 9999px; border: 1px solid rgba(20, 30, 56, 0.14); background: rgba(255, 255, 255, 0.85); color: #3A4358; font: 500 11.5px/1 var(--ml-font-sans); cursor: pointer; transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease; }
.opt-demo-shell[data-theme="dark"] .opt-theme-toggle { background: rgba(30, 34, 46, 0.86); border-color: rgba(255, 255, 255, 0.14); color: #C2CBE0; }
.opt-sphere {
  --opt-card-bg: linear-gradient(180deg, #FFFFFF 0%, #F6F8FC 100%);
  --opt-card-border: rgba(20, 30, 56, 0.09);
  --opt-card-rim: inset 0 1px 0 rgba(255, 255, 255, 0.96);
  --opt-card-shadow: 0 18px 40px -22px rgba(20, 34, 68, 0.16), 0 2px 6px rgba(20, 34, 68, 0.05);
  --opt-ink: #131826; --opt-ink-secondary: #3A4358; --opt-ink-muted: #525C70;
  --opt-divider: rgba(20, 30, 56, 0.085);
  --opt-ctrl-bg: rgba(20, 30, 56, 0.032); --opt-ctrl-hover: rgba(20, 30, 56, 0.068);
  --opt-ctrl-active: rgba(20, 30, 56, 0.115); --opt-ctrl-border: rgba(20, 30, 56, 0.11);
  --opt-focus-bg: #FFFFFF;
  --opt-accent: #2D56D8; --opt-accent-soft: rgba(45, 86, 216, 0.10); --opt-accent-border: rgba(45, 86, 216, 0.34);
  --opt-dur: ${initDuration}ms;
  position: relative; width: 100%; max-width: 380px; min-width: 0;
  container-type: inline-size; container-name: opt;
  padding: 20px 22px 18px; border-radius: var(--ml-r-24);
  background: var(--opt-card-bg); color: var(--opt-ink);
  border: 1px solid var(--opt-card-border); box-shadow: var(--opt-card-rim), var(--opt-card-shadow);
  font-family: var(--ml-font-sans); display: flex; flex-direction: column; align-items: center;
  overflow: clip; isolation: isolate; -webkit-font-smoothing: antialiased;
}
.opt-sphere.opt-sphere--achromatic { --opt-accent: #374257; --opt-accent-soft: rgba(55, 66, 87, 0.095); --opt-accent-border: rgba(55, 66, 87, 0.34); }
.opt-sphere.opt-sphere--fluorite { --opt-accent: #126E7C; --opt-accent-soft: rgba(18, 110, 124, 0.10); --opt-accent-border: rgba(18, 110, 124, 0.36); }
[data-theme="dark"] .opt-sphere {
  --opt-card-bg: linear-gradient(180deg, #1E222E 0%, #131620 100%);
  --opt-card-border: rgba(255, 255, 255, 0.10); --opt-card-rim: inset 0 1px 0 rgba(255, 255, 255, 0.09);
  --opt-card-shadow: 0 22px 48px -20px rgba(0, 0, 0, 0.76), 0 2px 8px rgba(0, 0, 0, 0.44);
  --opt-ink: #F5F7FC; --opt-ink-secondary: #B7C1D6; --opt-ink-muted: #949FB5;
  --opt-divider: rgba(255, 255, 255, 0.09);
  --opt-ctrl-bg: rgba(255, 255, 255, 0.045); --opt-ctrl-hover: rgba(255, 255, 255, 0.095);
  --opt-ctrl-active: rgba(255, 255, 255, 0.145); --opt-ctrl-border: rgba(255, 255, 255, 0.11);
  --opt-focus-bg: #161A25;
  --opt-accent: #8FB2FF; --opt-accent-soft: rgba(122, 162, 255, 0.14); --opt-accent-border: rgba(143, 178, 255, 0.38);
}
[data-theme="dark"] .opt-sphere.opt-sphere--achromatic { --opt-accent: #DCE3F0; --opt-accent-soft: rgba(220, 227, 240, 0.13); --opt-accent-border: rgba(220, 227, 240, 0.34); }
[data-theme="dark"] .opt-sphere.opt-sphere--fluorite { --opt-accent: #68D2DC; --opt-accent-soft: rgba(104, 210, 220, 0.14); --opt-accent-border: rgba(104, 210, 220, 0.38); }
.opt-head { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 2px; position: relative; z-index: 2; }
.opt-title { font-size: 15px; font-weight: 500; line-height: 1.25; letter-spacing: -0.015em; color: var(--opt-ink); }
.opt-mode { font-size: 10.5px; font-weight: 500; line-height: 1.2; letter-spacing: 0.11em; text-transform: uppercase; color: var(--opt-ink-muted); white-space: nowrap; }
.opt-stage { position: relative; width: 100%; max-width: 280px; aspect-ratio: 280 / 260; margin: 0 auto; display: grid; place-items: center; z-index: 1; }
.opt-dial { position: relative; width: 100%; height: 100%; border-radius: var(--ml-r-full); cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; outline: none; }
.opt-dial:active { cursor: grabbing; }
.opt-dial:focus-visible::after { content: ""; position: absolute; inset: 1px 11px; border-radius: var(--ml-r-full); box-shadow: 0 0 0 2px var(--opt-focus-bg), 0 0 0 4px var(--ml-color-focus); pointer-events: none; }
.opt-layer, .opt-rotor { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.opt-rotor { transform-origin: 50% 50%; will-change: transform; }
.opt-svg { display: block; width: 100%; height: 100%; overflow: visible; }
.opt-scale-label { fill: var(--opt-ink-muted); font-family: var(--ml-font-mono); font-size: 10.5px; font-weight: 500; font-variant-numeric: tabular-nums; text-anchor: middle; dominant-baseline: central; }
.opt-scale-label.is-active, .opt-scale-label.is-boundary-flash { fill: var(--opt-accent); }
.opt-scale-label.is-boundary-flash { font-weight: 600; }
.opt-readout { position: relative; z-index: 2; margin-top: -6px; display: flex; flex-direction: column; align-items: center; gap: 5px; text-align: center; }
.opt-ev-line { display: inline-flex; align-items: baseline; justify-content: center; line-height: 0.96; font-variant-numeric: tabular-nums; white-space: nowrap; }
.opt-ev-sign { display: inline-block; width: 0.54em; margin-right: 0.03em; font-size: clamp(32px, 9.6cqi, 38px); font-weight: 300; text-align: right; color: var(--opt-ink); user-select: none; }
.opt-ev-sign.is-hidden { opacity: 0; }
.opt-ev-num { font-size: clamp(38px, 11.8cqi, 44px); font-weight: 300; letter-spacing: -0.042em; font-variant-numeric: tabular-nums; color: var(--opt-ink); }
.opt-ev-unit { font-size: 15px; font-weight: 400; letter-spacing: 0.02em; color: var(--opt-ink-muted); margin-left: 5px; }
.opt-subtitle { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 18px; font-size: 12.5px; font-weight: 400; line-height: 1.35; letter-spacing: -0.005em; color: var(--opt-ink-muted); white-space: nowrap; }
.opt-shutter { font-variant-numeric: tabular-nums; color: var(--opt-ink-secondary); font-weight: 500; }
.opt-locked-dot { width: 6px; height: 6px; border-radius: var(--ml-r-full); background: var(--opt-accent); flex: none; }
.opt-sphere.is-locked .opt-subtitle { color: var(--opt-accent); font-weight: 500; }
.opt-footer { position: relative; z-index: 2; width: 100%; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--opt-divider); display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.opt-lock { appearance: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: var(--ml-r-full); border: 1px solid var(--opt-ctrl-border); background: var(--opt-ctrl-bg); color: var(--opt-ink-secondary); font-family: var(--ml-font-sans); font-size: 12px; font-weight: 500; line-height: 1; cursor: pointer; white-space: nowrap; transition: background-color var(--ml-dur-instant) var(--ml-ease-smooth-out), border-color var(--ml-dur-instant) var(--ml-ease-smooth-out), color var(--ml-dur-instant) var(--ml-ease-smooth-out); }
.opt-lock:hover { background: var(--opt-ctrl-hover); color: var(--opt-ink); }
.opt-lock:focus-visible, .opt-step-btn:focus-visible { outline: 2px solid var(--ml-color-focus); outline-offset: 2px; }
.opt-lock[aria-pressed="true"] { background: var(--opt-accent-soft); border-color: var(--opt-accent-border); color: var(--opt-accent); }
.opt-lock-icon { width: 13px; height: 13px; flex: none; display: block; }
.opt-stepper { display: inline-flex; align-items: stretch; height: 32px; border-radius: var(--ml-r-full); border: 1px solid var(--opt-ctrl-border); background: var(--opt-ctrl-bg); overflow: hidden; flex: none; }
.opt-step-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; min-width: 36px; height: 100%; padding: 0 10px; border: 0; background: transparent; color: var(--opt-ink-secondary); font-family: var(--ml-font-mono); font-size: 13.5px; font-weight: 500; line-height: 1; cursor: pointer; transition: background-color var(--ml-dur-instant) var(--ml-ease-smooth-out), color var(--ml-dur-instant) var(--ml-ease-smooth-out); }
.opt-step-btn + .opt-step-btn { border-left: 1px solid var(--opt-divider); }
.opt-step-btn:hover:not(:disabled) { background: var(--opt-ctrl-hover); color: var(--opt-ink); }
.opt-step-btn:disabled { opacity: 0.38; cursor: not-allowed; }
.opt-step-btn.is-nonzero:not(:disabled) { color: var(--opt-accent); background: var(--opt-accent-soft); }
.opt-sphere.is-locked .opt-dial { cursor: not-allowed; }
.opt-sphere.is-locked .opt-stepper { opacity: 0.64; }
@media (prefers-reduced-motion: reduce) {
  .opt-sphere, .opt-sphere *, .opt-sphere *::before, .opt-sphere *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
}`;

      const js = `(function () {
  const shell = document.getElementById("optical-control-shell");
  const root = document.getElementById("optical-control-demo");
  if (!shell || !root) return;
  const cfg = {
    ticks: ${initTicks},
    evStep: ${initStep},
    rotationRange: ${initRange},
    duration: ${initDuration},
    finish: ${JSON.stringify(initFinish)}
  };
  const MIN_TICKS = -18, MAX_TICKS = 18, CX = 140, CY = 130, TRACK_R = 82;
  const THIRD_SHUTTER = ["1/1000","1/800","1/640","1/500","1/400","1/320","1/250","1/200","1/160","1/125","1/100","1/80","1/60","1/50","1/40","1/30","1/25","1/20","1/15"];
  const HALF_SHUTTER = { "-15": "1/750", "-9": "1/350", "-3": "1/180", "3": "1/90", "9": "1/45", "15": "1/22" };
  const themeBtn = shell.querySelector("[data-theme-toggle]");
  const dial = root.querySelector("[data-dial]");
  const rotor = root.querySelector("[data-rotor]");
  const scaleSvg = root.querySelector("[data-scale-svg]");
  const opticsSvg = root.querySelector("[data-optics-svg]");
  const signEl = root.querySelector("[data-ev-sign]");
  const numEl = root.querySelector("[data-ev-num]");
  const subEl = root.querySelector("[data-subtitle]");
  const lockBtn = root.querySelector("[data-lock]");
  const lockIconEl = root.querySelector("[data-lock-icon]");
  const lockLabelEl = root.querySelector("[data-lock-label]");
  const stepBtns = Array.from(root.querySelectorAll("[data-step]"));
  const resetBtn = root.querySelector("[data-reset-ev]");

  const reduced = () => Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const clamp = (t) => Math.max(MIN_TICKS, Math.min(MAX_TICKS, Math.round(t)));
  const snap = (t) => clamp(Math.round(t / cfg.evStep) * cfg.evStep);
  const normAngle = (d) => { let a = d; while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  const easeOut = (t) => { const inv = 1 - Math.max(0, Math.min(1, t)); return 1 - inv * inv * inv; };
  const shutterOf = (t) => (HALF_SHUTTER[String(t)] || THIRD_SHUTTER[Math.max(0, Math.min(18, Math.round((t + 18) / 2)))]) + "s";
  const polar = (cx, cy, r, deg) => { const rad = ((deg - 90) * Math.PI) / 180; return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }; };
  const arcPath = (cx, cy, r, a0, a1) => {
    if (Math.abs(a1 - a0) < 0.05) return "";
    const s = polar(cx, cy, r, a0), e = polar(cx, cy, r, a1);
    return "M " + s.x.toFixed(2) + " " + s.y.toFixed(2) + " A " + r + " " + r + " 0 " + (Math.abs(a1 - a0) > 180 ? 1 : 0) + " " + (a1 > a0 ? 1 : 0) + " " + e.x.toFixed(2) + " " + e.y.toFixed(2);
  };

  let ticks = cfg.ticks;
  let visualTicks = cfg.ticks;
  let locked = false;
  let isDark = document.documentElement.getAttribute("data-theme") === "dark" || (document.documentElement.getAttribute("data-theme") !== "light" && Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches));
  let boundaryDir = 0;
  let boundaryTimer = 0;
  let recoilAnim = null;
  let lastRecoilAt = 0;
  let rafId = 0;

  function paletteOf(norm) {
    const hi = Math.max(0, (norm - 0.5) * 2), hi2 = hi * hi, sat = locked ? 0.52 : 1;
    if (cfg.finish === "achromatic") {
      const h = 218 - norm * 4;
      return {
        cTop: "hsl(" + h.toFixed(1) + "," + ((isDark ? 7 : 9) * sat).toFixed(1) + "%," + (isDark ? 32 + norm * 66 : 45 + norm * 54).toFixed(1) + "%)",
        cMid: "hsl(" + (h + 2).toFixed(1) + "," + ((isDark ? 9 : 10) * sat).toFixed(1) + "%," + (isDark ? 18 + norm * 65 : 27 + norm * 60).toFixed(1) + "%)",
        cDeep: "hsl(" + (h + 4).toFixed(1) + "," + ((isDark ? 10 : 11) * sat).toFixed(1) + "%," + (isDark ? 8 + norm * 50 : 14 + norm * 53).toFixed(1) + "%)",
        caustic: "#FFFFFF", auraCore: isDark ? "#E6EEF9" : "#7B88A1", auraMid: isDark ? "#9AA8C2" : "#A6B2C8",
        haloRing: "#5E6B84", accent: isDark ? "#DCE3F0" : "#374257", accentSoft: isDark ? "#B8C4DA" : "#5A657A",
        rimMid: isDark ? "#C8D2E6" : "#8E9AB2", pearlMid: isDark ? "#F0F4FC" : "#ECEFF5",
        pearlBase: isDark ? "#9CA9C0" : "#BFC7D6", pearlRim: isDark ? "#CBD5E8" : "#374257",
        pearlHalo: isDark ? "#DCE5F5" : "#6D7A94", planeTint: isDark ? "rgba(232,239,250,0.08)" : "rgba(255,255,255,0.16)"
      };
    }
    if (cfg.finish === "fluorite") {
      const h = 194 - norm * 14;
      return {
        cTop: "hsl(" + (h - 6).toFixed(1) + "," + ((isDark ? 44 + norm * 22 : 42 + norm * 22) * sat).toFixed(1) + "%," + (isDark ? 33 + norm * 64 : 45 + norm * 54).toFixed(1) + "%)",
        cMid: "hsl(" + h.toFixed(1) + "," + ((isDark ? 50 + norm * 16 : 48 + norm * 14) * sat).toFixed(1) + "%," + (isDark ? 18 + norm * 64 : 26 + norm * 60).toFixed(1) + "%)",
        cDeep: "hsl(" + (h + 6).toFixed(1) + "," + ((48 - hi2 * 8) * sat).toFixed(1) + "%," + (isDark ? 9 + norm * 48 : 13 + norm * 53).toFixed(1) + "%)",
        caustic: isDark ? "#C6F7FA" : "#FFFFFF", auraCore: isDark ? "#6FDDE6" : "#2297A5", auraMid: isDark ? "#2995A5" : "#66C8D3",
        haloRing: "#188594", accent: isDark ? "#68D2DC" : "#126E7C", accentSoft: isDark ? "#4AB6C2" : "#2E8F9D",
        rimMid: isDark ? "#8CE4EC" : "#5CBAC6", pearlMid: isDark ? "#E9FAFC" : "#E5F4F6",
        pearlBase: isDark ? "#76CCD6" : "#A7D4DB", pearlRim: isDark ? "#7FE2EC" : "#126E7C",
        pearlHalo: isDark ? "#68D2DC" : "#208E9E", planeTint: isDark ? "rgba(164,240,246,0.08)" : "rgba(235,252,255,0.16)"
      };
    }
    const h = 228 - norm * 16;
    return {
      cTop: "hsl(" + (h - 6).toFixed(1) + "," + ((isDark ? 46 + norm * 24 : 44 + norm * 24) * sat).toFixed(1) + "%," + (isDark ? 34 + norm * 63 : 47 + norm * 52).toFixed(1) + "%)",
      cMid: "hsl(" + h.toFixed(1) + "," + ((isDark ? 48 + norm * 18 : 48 + norm * 16) * sat).toFixed(1) + "%," + (isDark ? 19 + norm * 63 : 28 + norm * 58).toFixed(1) + "%)",
      cDeep: "hsl(" + (h + 6).toFixed(1) + "," + ((48 - hi2 * 8) * sat).toFixed(1) + "%," + (isDark ? 9 + norm * 48 : 14 + norm * 52).toFixed(1) + "%)",
      caustic: isDark ? "#C4D8FF" : "#FFFFFF", auraCore: isDark ? "#8AB2FF" : "#4E7BF0", auraMid: isDark ? "#4B72E4" : "#7FA7FF",
      haloRing: "#3B69E6", accent: isDark ? "#8FB2FF" : "#2D56D8", accentSoft: isDark ? "#6B92F0" : "#4E74E6",
      rimMid: isDark ? "#9EB8FF" : "#7B9BF0", pearlMid: isDark ? "#EDF3FF" : "#E8EFFC",
      pearlBase: isDark ? "#8BA9F2" : "#B6C7EE", pearlRim: isDark ? "#96B8FF" : "#2D56D8",
      pearlHalo: isDark ? "#88AEFF" : "#3E6AE8", planeTint: isDark ? "rgba(186,210,255,0.08)" : "rgba(242,247,255,0.16)"
    };
  }

  function renderOptics() {
    const ev = visualTicks / 6, norm = Math.max(0, Math.min(1, (ev + 3) / 6));
    const hi = Math.max(0, (norm - 0.5) * 2), hi2 = hi * hi;
    const pal = paletteOf(norm), sphereR = 55.5 + norm * 4.5, lockAura = locked ? 0.52 : 1, lockScale = locked ? 0.68 : 1;
    const auraR = (76 + norm * 48).toFixed(1);
    const auraPeak = ((isDark ? 0.055 + norm * 0.28 + hi2 * 0.25 : 0.04 + norm * 0.15 + hi2 * 0.17) * lockAura).toFixed(3);
    const haloStr = !isDark && hi > 0.02 ? Math.pow(hi, 1.12) * (locked ? 0.46 : 1) : 0;
    const tickIn = isDark ? "rgba(220,229,248,0.20)" : "rgba(24,36,68,0.18)";
    const tickMaj = isDark ? "rgba(228,236,252,0.40)" : "rgba(24,36,68,0.36)";
    const cut = Math.round(visualTicks);
    let ticksSvg = "";
    for (let i = MIN_TICKS; i <= MAX_TICKS; i++) {
      const deg = (i / MAX_TICKS) * (cfg.rotationRange / 2);
      const isZ = i === 0, isM = i % 6 === 0, is3 = !isM && i % 2 === 0;
      const p1 = polar(CX, CY, isZ ? 90 : isM ? 91 : is3 ? 92 : 92.8, deg);
      const p2 = polar(CX, CY, isZ ? 104 : isM ? 102 : is3 ? 98.5 : 96.5, deg);
      const lit = cut === 0 ? isZ : (cut > 0 && i >= 0 && i <= cut) || (cut < 0 && i <= 0 && i >= cut);
      ticksSvg += '<line x1="' + p1.x.toFixed(2) + '" y1="' + p1.y.toFixed(2) + '" x2="' + p2.x.toFixed(2) + '" y2="' + p2.y.toFixed(2) + '" stroke="' + (lit ? pal.accent : (isM ? tickMaj : tickIn)) + '" stroke-width="' + (isZ ? 2 : isM ? 1.55 : is3 ? 1.1 : 0.85) + '" stroke-linecap="round"' + (lit ? ' opacity="' + (locked ? 0.52 : 1) + '"' : "") + "/>";
    }
    const labels = [
      { deg: -cfg.rotationRange / 2, t: "\\u22123", a: ticks === MIN_TICKS, f: boundaryDir === -1 },
      { deg: 0, t: "0", a: ticks === 0, f: false },
      { deg: cfg.rotationRange / 2, t: "+3", a: ticks === MAX_TICKS, f: boundaryDir === 1 }
    ].map((l) => {
      const p = polar(CX, CY, 115.5, l.deg);
      return '<text class="opt-scale-label' + (l.a ? " is-active" : "") + (l.f ? " is-boundary-flash" : "") + '" x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '">' + l.t + "</text>";
    }).join("");
    const zDot = polar(CX, CY, TRACK_R, 0);
    scaleSvg.innerHTML =
      '<defs><radialGradient id="s-aura" cx="50%" cy="46%" r="50%"><stop offset="0%" stop-color="' + pal.auraCore + '" stop-opacity="' + auraPeak + '"/><stop offset="46%" stop-color="' + pal.auraMid + '" stop-opacity="' + (Number(auraPeak) * 0.42).toFixed(3) + '"/><stop offset="82%" stop-color="' + pal.auraMid + '" stop-opacity="' + (Number(auraPeak) * 0.1).toFixed(3) + '"/><stop offset="100%" stop-color="' + pal.auraMid + '" stop-opacity="0"/></radialGradient>' +
      (haloStr > 0.01 ? '<radialGradient id="s-hring" cx="50%" cy="50%" r="50%"><stop offset="44%" stop-color="' + pal.haloRing + '" stop-opacity="0"/><stop offset="58%" stop-color="' + pal.haloRing + '" stop-opacity="' + (haloStr * 0.32).toFixed(3) + '"/><stop offset="74%" stop-color="' + pal.auraMid + '" stop-opacity="' + (haloStr * 0.18).toFixed(3) + '"/><stop offset="100%" stop-color="' + pal.auraMid + '" stop-opacity="0"/></radialGradient>' : "") +
      '</defs><circle cx="' + CX + '" cy="' + CY + '" r="' + auraR + '" fill="url(#s-aura)"/>' +
      (haloStr > 0.01 ? '<circle cx="' + CX + '" cy="' + CY + '" r="' + (88 + hi * 35).toFixed(1) + '" fill="url(#s-hring)"/><circle cx="' + CX + '" cy="' + CY + '" r="' + (sphereR + 5.5 + hi * 7.5).toFixed(1) + '" fill="none" stroke="' + pal.haloRing + '" stroke-width="1.15" stroke-opacity="' + (haloStr * 0.28).toFixed(3) + '"/>' : "") +
      "<g>" + ticksSvg + "</g><g>" + labels + "</g>" +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + TRACK_R + '" fill="none" stroke="' + (isDark ? "rgba(220,229,248,0.09)" : "rgba(24,36,68,0.08)") + '" stroke-width="0.9"/>' +
      '<path d="' + arcPath(CX, CY, TRACK_R, -cfg.rotationRange / 2, cfg.rotationRange / 2) + '" fill="none" stroke="' + (isDark ? "rgba(220,229,248,0.17)" : "rgba(24,36,68,0.15)") + '" stroke-width="1.05" stroke-linecap="round"/>' +
      '<circle cx="' + zDot.x.toFixed(2) + '" cy="' + zDot.y.toFixed(2) + '" r="2" fill="' + pal.accent + '" opacity="' + (locked ? "0.45" : "0.88") + '"/>';

    const ang = (visualTicks / MAX_TICKS) * (cfg.rotationRange / 2);
    const hp = polar(CX, CY, TRACK_R, ang), hx = hp.x.toFixed(2), hy = hp.y.toFixed(2);
    const specOp = ((isDark ? 0.15 + norm * 0.34 + hi2 * 0.28 : 0.28 + norm * 0.34 + hi2 * 0.24) * lockScale).toFixed(3);
    const caustOp = ((0.05 + norm * 0.24 + hi2 * 0.28) * lockScale).toFixed(3);
    const s1 = polar(CX, CY, sphereR - 6.5, -62), s2 = polar(CX, CY, sphereR - 6.5, -16);
    const actArc = arcPath(CX, CY, TRACK_R, 0, ang);
    const pearl = locked
      ? '<circle cx="' + hx + '" cy="' + hy + '" r="6" fill="' + (isDark ? "#171B26" : "#F8FAFD") + '" stroke="' + pal.accentSoft + '" stroke-width="1.85"/><circle cx="' + hx + '" cy="' + hy + '" r="2.05" fill="' + pal.accentSoft + '"/>'
      : isDark
        ? '<circle cx="' + hx + '" cy="' + hy + '" r="14.5" fill="url(#s-phalo)" opacity="0.86"/><circle cx="' + hx + '" cy="' + hy + '" r="6.6" fill="url(#s-pbody)" stroke="' + pal.pearlRim + '" stroke-width="1.25"/><circle cx="' + (hp.x - 1.9).toFixed(2) + '" cy="' + (hp.y - 2).toFixed(2) + '" r="1.6" fill="#FFFFFF" opacity="0.94"/>'
        : '<circle cx="' + hx + '" cy="' + (hp.y + 2).toFixed(2) + '" r="8.2" fill="url(#s-pdrop)"/><circle cx="' + hx + '" cy="' + hy + '" r="12.5" fill="url(#s-phalo)" opacity="0.72"/><circle cx="' + hx + '" cy="' + hy + '" r="6.8" fill="url(#s-pbody)" stroke="' + pal.pearlRim + '" stroke-width="1.7"/><circle cx="' + (hp.x - 2).toFixed(2) + '" cy="' + (hp.y - 2.1).toFixed(2) + '" r="1.75" fill="#FFFFFF" opacity="0.96"/>';
    opticsSvg.innerHTML =
      '<defs><radialGradient id="s-gnd" cx="50%" cy="54%" r="50%"><stop offset="62%" stop-color="' + (isDark ? "#05070D" : "#152242") + '" stop-opacity="' + (isDark ? "0.42" : "0.14") + '"/><stop offset="100%" stop-color="#05070D" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="s-sp" cx="34%" cy="26%" r="74%"><stop offset="0%" stop-color="' + pal.cTop + '"/><stop offset="46%" stop-color="' + pal.cMid + '"/><stop offset="100%" stop-color="' + pal.cDeep + '"/></radialGradient>' +
      '<radialGradient id="s-caust" cx="68%" cy="74%" r="56%"><stop offset="0%" stop-color="' + pal.caustic + '" stop-opacity="' + caustOp + '"/><stop offset="56%" stop-color="' + pal.caustic + '" stop-opacity="' + (Number(caustOp) * 0.42).toFixed(3) + '"/><stop offset="100%" stop-color="' + pal.caustic + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="s-spec" cx="31%" cy="23%" r="' + (42 + norm * 32).toFixed(1) + '%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="' + specOp + '"/><stop offset="48%" stop-color="#FFFFFF" stop-opacity="' + (Number(specOp) * 0.36).toFixed(3) + '"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="s-rim" x1="14%" y1="10%" x2="86%" y2="90%"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="' + (isDark ? 0.54 + hi * 0.24 : 0.86 + hi * 0.12).toFixed(2) + '"/><stop offset="48%" stop-color="' + pal.rimMid + '" stop-opacity="' + (isDark ? "0.26" : "0.42") + '"/><stop offset="100%" stop-color="#FFFFFF" stop-opacity="' + (isDark ? 0.16 + hi * 0.22 : 0.48 + hi * 0.24).toFixed(2) + '"/></linearGradient>' +
      '<radialGradient id="s-phalo" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + pal.pearlHalo + '" stop-opacity="' + (isDark ? "0.52" : "0.30") + '"/><stop offset="58%" stop-color="' + pal.pearlHalo + '" stop-opacity="' + (isDark ? "0.18" : "0.10") + '"/><stop offset="100%" stop-color="' + pal.pearlHalo + '" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="s-pbody" cx="33%" cy="27%" r="72%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="52%" stop-color="' + pal.pearlMid + '"/><stop offset="100%" stop-color="' + pal.pearlBase + '"/></radialGradient>' +
      '<radialGradient id="s-pdrop" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#14203C" stop-opacity="0.24"/><stop offset="60%" stop-color="#14203C" stop-opacity="0.09"/><stop offset="100%" stop-color="#14203C" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="s-clip"><circle cx="' + CX + '" cy="' + CY + '" r="' + sphereR.toFixed(2) + '"/></clipPath></defs>' +
      (actArc ? '<path d="' + actArc + '" fill="none" stroke="' + pal.accent + '" stroke-width="2.1" stroke-linecap="round" opacity="' + (locked ? "0.46" : isDark ? "0.92" : "0.86") + '"/>' : "") +
      '<circle cx="' + CX + '" cy="' + (CY + 3.5) + '" r="' + (sphereR + 4.5).toFixed(1) + '" fill="url(#s-gnd)"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + sphereR.toFixed(2) + '" fill="url(#s-sp)"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + sphereR.toFixed(2) + '" fill="url(#s-caust)"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + sphereR.toFixed(2) + '" fill="url(#s-spec)"/>' +
      '<g clip-path="url(#s-clip)"><ellipse cx="' + CX + '" cy="' + (CY + 3.5) + '" rx="' + (sphereR * 0.99).toFixed(1) + '" ry="' + (18.5 + norm * 11.5).toFixed(1) + '" transform="rotate(' + (-33 + norm * 24).toFixed(1) + " " + CX + " " + (CY + 3.5) + ')" fill="' + pal.planeTint + '" stroke="#FFFFFF" stroke-opacity="' + ((isDark ? 0.28 + norm * 0.34 : 0.46 + norm * 0.34) * (locked ? 0.72 : 1)).toFixed(3) + '" stroke-width="1.15"/>' +
      '<ellipse cx="' + CX + '" cy="' + (CY - 5) + '" rx="' + (sphereR * 0.92).toFixed(1) + '" ry="' + (13 + norm * 7).toFixed(1) + '" transform="rotate(' + (16 + norm * 10).toFixed(1) + " " + CX + " " + (CY - 5) + ')" fill="none" stroke="#FFFFFF" stroke-opacity="' + ((isDark ? 0.06 + norm * 0.09 : 0.10 + norm * 0.11) * (locked ? 0.65 : 1)).toFixed(3) + '" stroke-width="0.85"/>' +
      '<path d="M ' + s1.x.toFixed(2) + " " + s1.y.toFixed(2) + " A " + (sphereR - 6.5).toFixed(1) + " " + (sphereR - 6.5).toFixed(1) + " 0 0 1 " + s2.x.toFixed(2) + " " + s2.y.toFixed(2) + '" fill="none" stroke="#FFFFFF" stroke-width="1.65" stroke-linecap="round" opacity="' + ((isDark ? 0.16 + norm * 0.44 : 0.3 + norm * 0.46) * lockScale).toFixed(3) + '"/></g>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="' + (sphereR - 0.55).toFixed(2) + '" fill="none" stroke="url(#s-rim)" stroke-width="1.25"/>' + pearl;
  }

  function renderUI() {
    const themeName = isDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", themeName);
    shell.setAttribute("data-theme", themeName);
    document.body.setAttribute("data-demo-theme", themeName);
    themeBtn.setAttribute("aria-pressed", String(isDark));
    themeBtn.textContent = isDark ? "Switch to Alabaster" : "Switch to Obsidian";

    const isZero = ticks === 0;
    const digits = isZero ? "0.0" : (Math.abs(ticks) / 6).toFixed(1);
    const ascii = isZero ? "0.0" : (ticks < 0 ? "-" : "+") + digits;
    const shutter = shutterOf(ticks);
    signEl.textContent = ticks < 0 ? "\\u2212" : "+";
    signEl.classList.toggle("is-hidden", isZero);
    signEl.setAttribute("aria-hidden", String(isZero));
    numEl.textContent = digits;
    subEl.innerHTML = locked
      ? '<span class="opt-locked-dot" aria-hidden="true"></span><span>Locked \\u00b7 Drag &amp; keys paused</span>'
      : '<span>Exposure compensation \\u00b7</span><span class="opt-shutter">' + shutter + " eq.</span>";

    root.classList.toggle("is-locked", locked);
    dial.setAttribute("aria-valuenow", String(isZero ? 0 : Number((ticks / 6).toFixed(1))));
    dial.setAttribute("aria-valuetext", ascii + " EV, equivalent shutter " + shutter + ", simulated" + (locked ? ", locked" : ""));
    dial.setAttribute("aria-disabled", String(locked));
    lockBtn.disabled = false;
    lockBtn.setAttribute("aria-pressed", String(locked));
    lockLabelEl.textContent = locked ? "Locked" : "Lock";
    lockIconEl.innerHTML = locked
      ? '<svg class="opt-lock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.6"/><path d="M5.5 7.25V5.2a2.5 2.5 0 0 1 5 0v2.05"/></svg>'
      : '<svg class="opt-lock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.25" y="7.25" width="9.5" height="6.5" rx="1.6"/><path d="M5.5 7.25V5.2a2.5 2.5 0 0 1 4.72-1.15"/></svg>';
    stepBtns.forEach((b) => { b.disabled = locked; });
    resetBtn.disabled = locked;
    resetBtn.classList.toggle("is-nonzero", !isZero);
    renderOptics();
  }

  function animateTo(nextTicks, immediate) {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    ticks = clamp(nextTicks);
    if (immediate || reduced() || Math.abs(visualTicks - ticks) < 0.01) {
      visualTicks = ticks;
      renderUI();
      return;
    }
    const startVal = visualTicks, endVal = ticks, t0 = performance.now();
    renderUI();
    function frame(now) {
      const p = Math.min(1, (now - t0) / cfg.duration);
      visualTicks = startVal + (endVal - startVal) * easeOut(p);
      renderOptics();
      if (p < 1) rafId = requestAnimationFrame(frame);
      else { rafId = 0; visualTicks = endVal; renderOptics(); }
    }
    rafId = requestAnimationFrame(frame);
  }

  function hardStop(dir) {
    const now = performance.now();
    if (now - lastRecoilAt < 220) return;
    lastRecoilAt = now;
    clearTimeout(boundaryTimer);
    boundaryDir = dir;
    renderOptics();
    boundaryTimer = setTimeout(() => { boundaryDir = 0; renderOptics(); }, 220);
    if (!reduced() && typeof rotor.animate === "function") {
      if (recoilAnim) { try { recoilAnim.cancel(); } catch (_) {} }
      recoilAnim = rotor.animate([
        { transform: "rotate(0deg)" },
        { transform: "rotate(" + (dir * 3).toFixed(2) + "deg)", offset: 0.34 },
        { transform: "rotate(" + (-dir * 0.7).toFixed(2) + "deg)", offset: 0.72 },
        { transform: "rotate(0deg)" }
      ], { duration: 140, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  }

  function stepBy(delta) {
    if (locked) return;
    const raw = ticks + delta;
    if (raw > MAX_TICKS && ticks === MAX_TICKS) { hardStop(1); return; }
    if (raw < MIN_TICKS && ticks === MIN_TICKS) { hardStop(-1); return; }
    animateTo(snap(Math.max(MIN_TICKS, Math.min(MAX_TICKS, raw))), false);
  }

  let pid = null, cx = 0, cy = 0, prevAng = 0, prevY = 0, accumDeg = 0;
  dial.addEventListener("pointerdown", (e) => {
    if (locked || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    pid = e.pointerId;
    const r = dial.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    prevAng = Math.atan2(e.clientY - cy, e.clientX - cx);
    prevY = e.clientY;
    accumDeg = (ticks / MAX_TICKS) * (cfg.rotationRange / 2);
    try { dial.setPointerCapture(e.pointerId); } catch (_) {}
    try { dial.focus({ preventScroll: true }); } catch (_) {}
    root.classList.add("is-dragging");
  });
  dial.addEventListener("pointermove", (e) => {
    if (pid !== e.pointerId || locked) return;
    const dx = e.clientX - cx, dy = e.clientY - cy, rad = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const dAng = normAngle(ang - prevAng) * (180 / Math.PI);
    const dY = (prevY - e.clientY) * 1.6;
    const w = rad < 16 ? 0 : rad > 34 ? 1 : (rad - 16) / 18;
    const delta = dAng * w + dY * (1 - w);
    prevAng = ang; prevY = e.clientY;
    const half = cfg.rotationRange / 2;
    const raw = accumDeg + delta;
    if (raw > half + 4 && ticks === MAX_TICKS) { accumDeg = half; hardStop(1); return; }
    if (raw < -half - 4 && ticks === MIN_TICKS) { accumDeg = -half; hardStop(-1); return; }
    accumDeg = Math.max(-half - 4, Math.min(half + 4, raw));
    const next = snap((Math.max(-1, Math.min(1, accumDeg / half))) * MAX_TICKS);
    if (next !== ticks) animateTo(next, true);
  });
  const endDrag = (e) => {
    if (pid !== e.pointerId) return;
    pid = null; root.classList.remove("is-dragging");
    try { if (dial.hasPointerCapture(e.pointerId)) dial.releasePointerCapture(e.pointerId); } catch (_) {}
  };
  dial.addEventListener("pointerup", endDrag);
  dial.addEventListener("pointercancel", endDrag);
  dial.addEventListener("keydown", (e) => {
    if (locked) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); stepBy(cfg.evStep); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); stepBy(-cfg.evStep); }
    else if (e.key === "PageUp") { e.preventDefault(); stepBy(6); }
    else if (e.key === "PageDown") { e.preventDefault(); stepBy(-6); }
    else if (e.key === "Home") { e.preventDefault(); if (ticks === MIN_TICKS) hardStop(-1); else animateTo(MIN_TICKS, false); }
    else if (e.key === "End") { e.preventDefault(); if (ticks === MAX_TICKS) hardStop(1); else animateTo(MAX_TICKS, false); }
    else if (e.key === "0" || e.key === "Backspace") { e.preventDefault(); animateTo(0, false); }
  });
  stepBtns.forEach((btn) => btn.addEventListener("click", () => stepBy(Number(btn.dataset.step) * cfg.evStep)));
  resetBtn.addEventListener("click", () => { if (!locked) animateTo(0, false); });
  lockBtn.addEventListener("click", () => { locked = !locked; if (locked) { pid = null; root.classList.remove("is-dragging"); } renderUI(); });
  themeBtn.addEventListener("click", () => { isDark = !isDark; renderUI(); });
  renderUI();
})();`;

      return { html, css, js };
    },
    mount(container, ctx) {
      const uid = `opt-sp-${++seq}`;
      const defaultRange = 270;
      const defaultDuration = 180;
      const explicitContainerFinish = (container && container.dataset && container.dataset.optFinish)
        ? parseFinish(container.dataset.optFinish)
        : "sapphire";

      const initStep = parseStep(ctx.params.evStep);
      const initTicks = evToTicks(ctx.params.ev !== undefined ? ctx.params.ev : 0.7, initStep);

      const state = {
        evStep: initStep,
        ticks: initTicks,
        visualTicks: initTicks,
        rotationRange: Math.max(180, Math.min(300, Math.round(numOr(ctx.params.rotationRange, defaultRange)))),
        duration: Math.max(80, Math.min(360, Math.round(numOr(ctx.params.duration, defaultDuration)))),
        finish: ctx.params.finish ? parseFinish(ctx.params.finish) : explicitContainerFinish,
        locked: false
      };

      const initEv = formatEv(state.ticks);
      const initShutter = shutterForTicks(state.ticks);

      container.innerHTML = `
        <section class="uiw-opt" aria-label="Optical exposure compensation controller">
          <header class="uiw-opt-head">
            <span class="uiw-opt-title">Exposure</span>
            <span class="uiw-opt-mode">SIMULATION</span>
          </header>

          <div class="uiw-opt-stage">
            <div
              class="uiw-opt-dial"
              data-dial
              role="slider"
              tabindex="0"
              aria-label="Exposure compensation dial"
              aria-valuemin="-3"
              aria-valuemax="3"
              aria-valuenow="${ticksToRoundedEv(state.ticks)}"
              aria-valuetext="${initEv.label}, equivalent shutter ${initShutter}, simulated"
              aria-disabled="false"
            >
              <div class="uiw-opt-layer" aria-hidden="true">
                <svg class="uiw-opt-svg" viewBox="0 0 280 260" data-scale-svg></svg>
              </div>
              <div class="uiw-opt-rotor" data-rotor aria-hidden="true">
                <svg class="uiw-opt-svg" viewBox="0 0 280 260" data-optics-svg></svg>
              </div>
            </div>
          </div>

          <div class="uiw-opt-readout">
            <div class="uiw-opt-ev-line">
              <span class="uiw-opt-ev-sign${initEv.signHidden ? " is-hidden" : ""}" data-ev-sign aria-hidden="${initEv.signHidden ? "true" : "false"}">${initEv.signChar}</span><span class="uiw-opt-ev-num" data-ev-num>${initEv.digits}</span><span class="uiw-opt-ev-unit">EV</span>
            </div>
            <div class="uiw-opt-subtitle" data-subtitle>
              <span>Exposure compensation ·</span>
              <span class="uiw-opt-shutter" data-shutter>${initShutter} eq.</span>
            </div>
          </div>

          <div class="uiw-opt-footer">
            <button type="button" class="uiw-opt-lock" data-lock aria-pressed="false" aria-label="Lock exposure dial">
              <span data-lock-icon>${lockIconSvg(false, "uiw-opt")}</span>
              <span data-lock-label>Lock</span>
            </button>

            <div class="uiw-opt-stepper" role="group" aria-label="Exposure step buttons">
              <button type="button" class="uiw-opt-step-btn" data-step="-1" aria-label="Decrease exposure compensation">−</button>
              <button type="button" class="uiw-opt-step-btn" data-reset-ev aria-label="Reset exposure to 0.0 EV">0</button>
              <button type="button" class="uiw-opt-step-btn" data-step="1" aria-label="Increase exposure compensation">+</button>
            </div>
          </div>
        </section>
      `;

      const root = container.querySelector(".uiw-opt");
      const dialEl = root.querySelector("[data-dial]");
      const rotorEl = root.querySelector("[data-rotor]");
      const scaleSvg = root.querySelector("[data-scale-svg]");
      const opticsSvg = root.querySelector("[data-optics-svg]");
      const signEl = root.querySelector("[data-ev-sign]");
      const numEl = root.querySelector("[data-ev-num]");
      const subtitleEl = root.querySelector("[data-subtitle]");
      const lockBtn = root.querySelector("[data-lock]");
      const lockIconEl = root.querySelector("[data-lock-icon]");
      const lockLabelEl = root.querySelector("[data-lock-label]");
      const stepBtns = Array.from(root.querySelectorAll("[data-step]"));
      const resetEvBtn = root.querySelector("[data-reset-ev]");

      let isSyncing = false;
      let recoilAnim = null;
      let boundaryDir = 0;
      let boundaryTimer = 0;
      let lastRecoilAt = 0;
      let rafId = 0;

      function currentAngleDeg() {
        return (state.ticks / MAX_TICKS) * (state.rotationRange / 2);
      }

      function summaryText() {
        const fmt = formatEv(state.ticks);
        const shutter = shutterForTicks(state.ticks);
        const mode = state.locked ? "Locked" : stepLabel(state.evStep);
        return `${fmt.label} · ${shutter} · ${mode}`;
      }

      function syncHostParam(key, val) {
        if (typeof ctx.syncParam !== "function") return;
        isSyncing = true;
        try {
          ctx.syncParam(key, val);
        } finally {
          isSyncing = false;
        }
      }

      function cancelAnim() {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      }

      function cancelRecoil() {
        if (recoilAnim) {
          try { recoilAnim.cancel(); } catch (_) {}
          recoilAnim = null;
        }
        if (boundaryTimer) {
          ctx.clearTimeout(boundaryTimer);
          boundaryTimer = 0;
        }
        boundaryDir = 0;
      }

      function applyFinishClasses() {
        root.classList.toggle("uiw-opt--achromatic", state.finish === "achromatic");
        root.classList.toggle("uiw-opt--fluorite", state.finish === "fluorite");
      }

      function renderOpticalSvg() {
        const isDark = resolveTheme(root) === "dark";
        scaleSvg.innerHTML = buildScaleSvgMarkup({
          uid,
          prefix: "uiw-opt",
          visualTicks: state.visualTicks,
          snappedTicks: state.ticks,
          range: state.rotationRange,
          finish: state.finish,
          isDark,
          locked: state.locked,
          boundaryDir
        });
        opticsSvg.innerHTML = buildOpticsSvgMarkup({
          uid,
          prefix: "uiw-opt",
          visualTicks: state.visualTicks,
          range: state.rotationRange,
          finish: state.finish,
          isDark,
          locked: state.locked
        });
      }

      function render() {
        applyFinishClasses();

        const fmt = formatEv(state.ticks);
        const shutter = shutterForTicks(state.ticks);
        const isZero = state.ticks === 0;

        signEl.textContent = fmt.signChar;
        signEl.classList.toggle("is-hidden", fmt.signHidden);
        signEl.setAttribute("aria-hidden", String(isZero));
        numEl.textContent = fmt.digits;

        if (state.locked) {
          subtitleEl.innerHTML = `<span class="uiw-opt-locked-dot" aria-hidden="true"></span><span>Locked · Drag &amp; keys paused</span>`;
        } else {
          subtitleEl.innerHTML = `<span>Exposure compensation ·</span><span class="uiw-opt-shutter" data-shutter>${shutter} eq.</span>`;
        }

        root.style.setProperty("--opt-dur", `${state.duration}ms`);
        root.classList.toggle("is-locked", state.locked);

        dialEl.setAttribute("aria-valuenow", String(ticksToRoundedEv(state.ticks)));
        dialEl.setAttribute(
          "aria-valuetext",
          `${fmt.label}, equivalent shutter ${shutter}, simulated${state.locked ? ", locked" : ""}`
        );
        dialEl.setAttribute("aria-disabled", String(state.locked));

        /* Lock pill always stays enabled & focusable so users can unlock */
        lockBtn.disabled = false;
        lockBtn.setAttribute("aria-pressed", String(state.locked));
        lockIconEl.innerHTML = lockIconSvg(state.locked, "uiw-opt");
        lockLabelEl.textContent = state.locked ? "Locked" : "Lock";

        stepBtns.forEach((btn) => {
          btn.disabled = state.locked;
        });
        resetEvBtn.disabled = state.locked;
        resetEvBtn.classList.toggle("is-nonzero", !isZero);

        renderOpticalSvg();
      }

      function triggerHardStop(dir) {
        const now = performance.now();
        if (now - lastRecoilAt < 220) return;
        lastRecoilAt = now;

        if (boundaryTimer) ctx.clearTimeout(boundaryTimer);
        boundaryDir = dir;
        renderOpticalSvg();
        boundaryTimer = ctx.setTimeout(() => {
          boundaryDir = 0;
          boundaryTimer = 0;
          renderOpticalSvg();
        }, 220);

        if (!ctx.isReducedMotion() && typeof rotorEl.animate === "function") {
          if (recoilAnim) {
            try { recoilAnim.cancel(); } catch (_) {}
          }
          recoilAnim = rotorEl.animate(
            [
              { transform: "rotate(0deg)" },
              { transform: `rotate(${(dir * 3).toFixed(2)}deg)`, offset: 0.34 },
              { transform: `rotate(${(-dir * 0.7).toFixed(2)}deg)`, offset: 0.72 },
              { transform: "rotate(0deg)" }
            ],
            { duration: 140, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
          );
        }
      }

      function commitTicks(nextTicks, syncToHost, immediate) {
        cancelAnim();
        const clamped = clampTicks(nextTicks);
        const changed = clamped !== state.ticks;
        const startVisual = state.visualTicks;
        state.ticks = clamped;

        if (immediate || ctx.isReducedMotion() || Math.abs(startVisual - clamped) < 0.01) {
          state.visualTicks = clamped;
          render();
        } else {
          render();
          const t0 = performance.now();
          const dur = Math.max(40, state.duration);
          const tickFrame = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            state.visualTicks = startVisual + (clamped - startVisual) * easeSmoothOut(p);
            renderOpticalSvg();
            if (p < 1) {
              rafId = window.requestAnimationFrame(tickFrame);
            } else {
              rafId = 0;
              state.visualTicks = clamped;
              renderOpticalSvg();
            }
          };
          rafId = window.requestAnimationFrame(tickFrame);
        }

        if (changed) {
          ctx.emitState(summaryText());
          if (syncToHost) {
            syncHostParam("ev", ticksToRoundedEv(state.ticks));
          }
        }
      }

      function stepBy(deltaTicks) {
        if (state.locked) return;
        const raw = state.ticks + deltaTicks;
        if (raw > MAX_TICKS && state.ticks === MAX_TICKS) {
          triggerHardStop(1);
          return;
        }
        if (raw < MIN_TICKS && state.ticks === MIN_TICKS) {
          triggerHardStop(-1);
          return;
        }
        const target = snapTicks(Math.max(MIN_TICKS, Math.min(MAX_TICKS, raw)), state.evStep);
        commitTicks(target, true, false);
      }

      /* Unwrapped rotary pointer drag + near-center vertical drag blend */
      let activePointerId = null;
      let dialCx = 0;
      let dialCy = 0;
      let prevAngle = 0;
      let prevY = 0;
      let accumDeg = 0;

      function onDialPointerDown(e) {
        if (state.locked || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        cancelAnim();
        cancelRecoil();
        activePointerId = e.pointerId;
        const rect = dialEl.getBoundingClientRect();
        dialCx = rect.left + rect.width / 2;
        dialCy = rect.top + rect.height / 2;
        prevAngle = Math.atan2(e.clientY - dialCy, e.clientX - dialCx);
        prevY = e.clientY;
        accumDeg = currentAngleDeg();
        try { dialEl.setPointerCapture(e.pointerId); } catch (_) {}
        try { dialEl.focus({ preventScroll: true }); } catch (_) {}
        root.classList.add("is-dragging");
      }

      function onDialPointerMove(e) {
        if (activePointerId !== e.pointerId || state.locked) return;
        const dx = e.clientX - dialCx;
        const dy = e.clientY - dialCy;
        const radius = Math.hypot(dx, dy);
        const currAngle = Math.atan2(dy, dx);
        const dAngDeg = normalizeAngleDelta(currAngle - prevAngle) * (180 / Math.PI);
        const dYDeg = (prevY - e.clientY) * 1.6;
        const angleWeight = radius < 16 ? 0 : radius > 34 ? 1 : (radius - 16) / 18;
        const deltaDeg = dAngDeg * angleWeight + dYDeg * (1 - angleWeight);

        prevAngle = currAngle;
        prevY = e.clientY;

        const halfRange = state.rotationRange / 2;
        const rawAccum = accumDeg + deltaDeg;
        if (rawAccum > halfRange + 4 && state.ticks === MAX_TICKS) {
          accumDeg = halfRange;
          triggerHardStop(1);
          return;
        }
        if (rawAccum < -halfRange - 4 && state.ticks === MIN_TICKS) {
          accumDeg = -halfRange;
          triggerHardStop(-1);
          return;
        }
        accumDeg = Math.max(-halfRange - 4, Math.min(halfRange + 4, rawAccum));
        const normalized = Math.max(-1, Math.min(1, accumDeg / halfRange));
        const snapped = snapTicks(normalized * MAX_TICKS, state.evStep);
        if (snapped !== state.ticks) {
          commitTicks(snapped, true, true);
        }
      }

      function endDialDrag(e) {
        if (activePointerId !== e.pointerId) return;
        activePointerId = null;
        root.classList.remove("is-dragging");
        try {
          if (dialEl.hasPointerCapture && dialEl.hasPointerCapture(e.pointerId)) {
            dialEl.releasePointerCapture(e.pointerId);
          }
        } catch (_) {}
      }

      function onDialKeyDown(e) {
        if (state.locked) return;
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          stepBy(state.evStep);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          stepBy(-state.evStep);
        } else if (e.key === "PageUp") {
          e.preventDefault();
          stepBy(6);
        } else if (e.key === "PageDown") {
          e.preventDefault();
          stepBy(-6);
        } else if (e.key === "Home") {
          e.preventDefault();
          if (state.ticks === MIN_TICKS) triggerHardStop(-1);
          else commitTicks(MIN_TICKS, true, false);
        } else if (e.key === "End") {
          e.preventDefault();
          if (state.ticks === MAX_TICKS) triggerHardStop(1);
          else commitTicks(MAX_TICKS, true, false);
        } else if (e.key === "0" || e.key === "Backspace") {
          e.preventDefault();
          commitTicks(0, true, false);
        }
      }

      function onResetEvClick() {
        if (state.locked) return;
        commitTicks(0, true, false);
      }

      function onLockClick() {
        state.locked = !state.locked;
        if (state.locked) {
          activePointerId = null;
          root.classList.remove("is-dragging");
          cancelAnim();
          cancelRecoil();
          state.visualTicks = state.ticks;
        }
        render();
        ctx.emitState(summaryText());
      }

      const stepHandlers = stepBtns.map((btn) => {
        const fn = () => stepBy(Number(btn.dataset.step) * state.evStep);
        btn.addEventListener("click", fn);
        return [btn, fn];
      });

      dialEl.addEventListener("pointerdown", onDialPointerDown);
      dialEl.addEventListener("pointermove", onDialPointerMove);
      dialEl.addEventListener("pointerup", endDialDrag);
      dialEl.addEventListener("pointercancel", endDialDrag);
      dialEl.addEventListener("keydown", onDialKeyDown);
      resetEvBtn.addEventListener("click", onResetEvClick);
      lockBtn.addEventListener("click", onLockClick);

      /* Keep Obsidian <-> Alabaster SVG coatings synced immediately whenever host or scope switches theme */
      let themeObserver = null;
      if (typeof MutationObserver !== "undefined") {
        themeObserver = new MutationObserver(() => renderOpticalSvg());
        if (document.documentElement) {
          themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-ml-theme"] });
        }
        const scopedHost = root.closest && root.closest("[data-ml-theme], [data-theme]");
        if (scopedHost && scopedHost !== document.documentElement) {
          themeObserver.observe(scopedHost, { attributes: true, attributeFilter: ["data-theme", "data-ml-theme"] });
        }
      }

      ctx.onCleanup(() => {
        cancelAnim();
        cancelRecoil();
        if (themeObserver) themeObserver.disconnect();
        dialEl.removeEventListener("pointerdown", onDialPointerDown);
        dialEl.removeEventListener("pointermove", onDialPointerMove);
        dialEl.removeEventListener("pointerup", endDialDrag);
        dialEl.removeEventListener("pointercancel", endDialDrag);
        dialEl.removeEventListener("keydown", onDialKeyDown);
        resetEvBtn.removeEventListener("click", onResetEvClick);
        lockBtn.removeEventListener("click", onLockClick);
        stepHandlers.forEach(([btn, fn]) => btn.removeEventListener("click", fn));
      });

      render();
      ctx.emitState(summaryText());

      return {
        getStateSummary: summaryText,
        setParam(key, val) {
          if (key === "ev") {
            if (isSyncing) return;
            const next = evToTicks(val, state.evStep);
            commitTicks(next, false, false);
          } else if (key === "evStep") {
            state.evStep = parseStep(val);
            const nextStepAttr = state.evStep === 6 ? "1" : state.evStep === 3 ? "0.5" : "0.1";
            if (typeof document !== "undefined") {
              document.querySelectorAll('#pctrl-ev, input[type="range"][data-param-key="ev"]').forEach((evInput) => {
                if (evInput.type === "range") evInput.step = nextStepAttr;
              });
            }
            const resnapped = snapTicks(state.ticks, state.evStep);
            const changed = resnapped !== state.ticks;
            cancelAnim();
            state.ticks = resnapped;
            state.visualTicks = resnapped;
            render();
            ctx.emitState(summaryText());
            if (changed) {
              syncHostParam("ev", ticksToRoundedEv(state.ticks));
            }
          } else if (key === "rotationRange") {
            state.rotationRange = Math.max(180, Math.min(300, Math.round(numOr(val, defaultRange))));
            render();
          } else if (key === "duration") {
            state.duration = Math.max(80, Math.min(360, Math.round(numOr(val, defaultDuration))));
            render();
          } else if (key === "finish") {
            state.finish = parseFinish(val);
            render();
          }
        },
        reset() {
          cancelAnim();
          cancelRecoil();
          activePointerId = null;
          root.classList.remove("is-dragging");
          state.evStep = 2;
          state.ticks = evToTicks(0.7, 2);
          state.visualTicks = state.ticks;
          state.rotationRange = defaultRange;
          state.duration = defaultDuration;
          state.finish = explicitContainerFinish;
          state.locked = false;
          if (typeof document !== "undefined") {
            document.querySelectorAll('#pctrl-ev, input[type="range"][data-param-key="ev"]').forEach((evInput) => {
              if (evInput.type === "range") evInput.step = "0.1";
            });
          }
          render();
          ctx.emitState(summaryText());
          syncHostParam("evStep", "1/3");
          syncHostParam("ev", ticksToRoundedEv(state.ticks));
        },
        destroy() {
          cancelAnim();
          cancelRecoil();
          if (themeObserver) themeObserver.disconnect();
        }
      };
    }
  });
})();
