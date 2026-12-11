/* ============================================================================
 * Motion Lab V3 · Unified 4:3 Preview Cover System (30 Components + 44 Studies)
 * Rules enforced:
 *  - ZERO whole-page CSS transform scaling (keeps type & proportions crisp).
 *  - Differentiated surfaces (Plinth / Canvas / Obsidian / Dot strictly for Motion).
 *  - Meaningful active states (never blank idle mic or empty stage).
 *  - Zero heavy 74-runtime eager mount in galleries.
 * ============================================================================ */
(function () {
  "use strict";

  const MEDIA_P6 = "./assets/media/phase06";
  const MEDIA_P7 = "./assets/media/phase07";

  const STUDY_ZH_SUBTITLE = {
    "adaptive-card": "内容高度自适应容器过渡与结构稳态",
    "origin-menu": "跟随触发锚点展开与非对称收起菜单",
    "scale-dialog": "焦距缩放进场、遮罩分层与焦点回落",
    "sliding-tabs": "实测几何宽度滑动指示器与可打断切页",
    "accordion-disclosure": "CSS Grid 0fr↔1fr 固有高度展开折叠",
    "page-transition": "方向感知视图滑动与非激活页键盘隔离",
    "toast-stack": "多通知堆叠、悬停展开与自然退场队列",
    "validation-shake": "克制分段错误轻震与语义边框提示",
    "confirm-check": "圆形路径与对勾组合绘制的完成反馈",
    "spring-like": "弹簧过冲心形切换与同步倍速粒子爆发",
    "drum-counter": "三位滚筒数字错峰翻转与高速去重",
    "hover-cluster": "磁吸头像波浪抬升、3D 倾角与静音退化",
    "auto-grow-input": "镜像测高平滑增高并无缝移交内部滚动",
    "attachment-reflow": "附件增删时的 2D FLIP 平滑重排",
    "command-selection": "0ms 键盘高亮瞬移与鼠标/键盘意图仲裁",
    "edge-aware-anchor": "视口边缘自适应翻转、侧移与箭头跟锚",
    "live-step-handoff": "多阶段智能体步骤交接与诚实校验态",
    "contextual-morph": "中心锁定容器形态变形与文字防折行闪烁",
    "streaming-content-reveal": "渐进式 AI 文本流显与中途停止恢复",
    "reading-anchor-preservation": "上方插入内容时零跳变锁住阅读锚点",
    "artifact-panel-transition": "双栏创作工作区拆分、全屏与覆盖态过渡",
    "responsive-preview-resize": "容器查询驱动的桌面/移动端预览宽变",
    "code-focus-spotlight": "代码行聚光带平滑跟焦与上下文降噪",
    "content-replacement-continuity": "高度桥接与落点高光的版本连续替换",
    "drop-intent": "引用计数防抖落区与拖拽意图反馈",
    "progress-continuity": "阻尼单调进度条与零虚假百分比校验态",
    "queue-reconciliation": "并发上传队列的 2D FLIP 归档与就地重试",
    "product-media-swap": "decode() 门控切图与零白闪材质切换",
    "cart-spatial-handoff": "二次贝塞尔入袋弧线与幂等防重入锁",
    "variant-availability": "规格缺货斜线绘制与无晃屏轻抵反馈",
    "selection-mode-transition": "多选态切换、长按消歧与操作栏进退场",
    "selection-range-feedback": "Shift 区间波浪选中与封顶交错节奏",
    "partial-batch-reconciliation": "部分失败分流处理、退场过渡与原子撤回",
    "viewport-restoration": "列表与详情往返后的精准滚动位置恢复",
    "diff-hunk-resolve": "代码审阅块中段高度桥接与零下推跳变",
    "sidebar-rail-morph": "侧栏收展 0px 图标轴稳定与悬停 Peek",
    "sticky-section-handoff": "滚动 1:1 推送吸顶分组标题零漂移交接",
    "sheet-snap-detents": "速度投影三档吸附、橡皮筋过拖与滚顶交接",
    "drawer-backdrop-scale": "手势 1:1 背景景深缩放与 Non-Modal 分流",
    "task-stack-aggregation": "底部单容器多任务聚合与异常提权变形",
    "tree-branch-disclosure": "文件树子树高度包络展开与祖先引导线",
    "drag-drop-placement": "520ms 驻留展开、三区落点判定与锁定回弹",
    "voice-activity-envelope": "35ms 快攻 / 180ms 缓释声纹包络与噪声门限",
    "caret-text-insertion": "光标处语音片段插入、柔光落定与单步撤回"
  };

  const COMP_CURATED_ORDER = [
    "luma-control",
    "product-card",
    "dynamic-status",
    "voice-dictation-bar",
    "inline-diff-viewer",
    "bottom-action-sheet",
    "ai-composer",
    "artifact-preview",
    "pulse-climate",
    "command-palette",
    "file-tree-explorer",
    "streaming-response",
    "orbit-flight",
    "media-inspector",
    "multi-select-actions",
    "morphing-sidebar",
    "optical-control",
    "resource-filter",
    "smart-upload",
    "floating-toolbar",
    "ai-context-picker",
    "agent-execution",
    "atlas-gallery",
    "tempo-audio",
    "focus-timer",
    "telemetry-matrix",
    "chroma-mesh",
    "forge-deploy",
    "shelf-books",
    "relay-triage"
  ];

  const STUDY_CURATED_ORDER = [
    "sheet-snap-detents",
    "drawer-backdrop-scale",
    "task-stack-aggregation",
    "diff-hunk-resolve",
    "voice-activity-envelope",
    "caret-text-insertion",
    "artifact-panel-transition",
    "streaming-content-reveal",
    "toast-stack",
    "spring-like",
    "sliding-tabs",
    "contextual-morph",
    "drag-drop-placement",
    "tree-branch-disclosure",
    "scale-dialog",
    "adaptive-card"
  ];

  const COMP_ZH_SUBTITLE = {
    "luma-control": "光学色温与 7 层材质解耦调光器",
    "product-card": "四列器物货架、色板切换与无阻断加购",
    "dynamic-status": "底部单容器连续变形多任务状态胶囊",
    "voice-dictation-bar": "12 段声纹包络听写、转写审阅与光标插入",
    "inline-diff-viewer": "意图优先的代码变更审阅与宿主应用闭环",
    "bottom-action-sheet": "三档惯性吸附、滚顶交接与橡皮筋阻尼面板",
    "ai-composer": "附件、指令与流式生成的统一 AI 输入容器",
    "artifact-preview": "CSP 隔离沙箱预览、双视口与代码切页工作区",
    "pulse-climate": "温控圆环旋钮与舒适区间微反馈表盘",
    "command-palette": "⌘K 模糊检索、分组命令与键盘即时跳转",
    "file-tree-explorer": "键盘导航、三态落点拖拽与稳定 ID 同步目录树",
    "streaming-response": "AI 流式输出、阅读锚点锁定与停止恢复",
    "orbit-flight": "深蓝光学质感登机牌与实时航程曲线",
    "media-inspector": "2× 平滑缩放、视频检索与安全全屏演示灯箱",
    "multi-select-actions": "跨筛选持久勾选、高对比悬浮栏与部分失败撤回",
    "morphing-sidebar": "展开工作栏与窄图标轨的连续空间变形",
    "optical-control": "1/3 EV 曝光刻度与微距对焦光学滚轮",
    "resource-filter": "多维分面计数筛选、URL 同步与零结果放宽",
    "smart-upload": "并发队列、断点重试与收起态进度托盘",
    "floating-toolbar": "正文划词浮层工具条与原地 AI 改写",
    "ai-context-picker": "按 @ 检索引用文件并实时管理上下文预算",
    "agent-execution": "多步智能体工具调用链与可折叠执行轨迹",
    "atlas-gallery": "双视图作品索引与比例感知画廊排版",
    "tempo-audio": "五段谐波频谱与节拍律动音频控制器",
    "focus-timer": "极简计时表盘与节奏分段专注器",
    "telemetry-matrix": "高密度实时指标矩阵与静音采集模式",
    "chroma-mesh": "可调锚点与色相插值网格调色板",
    "forge-deploy": "流水线构建阶段追踪、暂停恢复与重新部署",
    "shelf-books": "三张扇形书封展陈与键盘切页",
    "relay-triage": "键盘单手分流、归档与延后处理收件箱"
  };

  function getCompCoverSpec(id) {
    switch (id) {
      case "luma-control":
        return {
          surface: "hf-surface-plinth",
          interactive: true,
          html: `
            <div style="width:100%;max-width:248px;background:var(--ml-color-surface);border-radius:16px;padding:15px 16px;border:1px solid var(--ml-color-border);box-shadow:0 8px 22px -12px rgba(14,16,20,0.16);display:flex;flex-direction:column;gap:12px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                <div>
                  <div style="font-size:12.5px;font-weight:600;color:var(--ml-color-text);">Ambient light</div>
                  <div style="font-size:10.5px;color:var(--ml-color-text-muted);">3,200 K · Warm</div>
                </div>
                <div data-cv-luma-val style="font-size:20px;font-weight:650;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;color:var(--ml-color-text);">68%</div>
              </div>
              <div data-cv-luma-track style="position:relative;height:30px;border-radius:8px;background:var(--ml-color-surface-subtle);border:1px solid var(--ml-color-border);overflow:hidden;cursor:ew-resize;">
                <div data-cv-luma-fill style="height:100%;width:68%;background:linear-gradient(90deg,#c98643 0%,#e9bb82 72%,#fff7eb 100%);border-right:2px solid #fff;box-shadow:0 0 12px rgba(201,134,67,0.35);"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:9.5px;color:var(--ml-color-text-muted);">
                <span>0</span><span>50</span><span>100</span>
              </div>
            </div>`
        };

      case "product-card":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="position:absolute;inset:0;overflow:hidden;background:linear-gradient(180deg,#e6e6e4 0%,#ececea 58%,#f1f1ef 100%);display:flex;align-items:center;justify-content:center;padding:6px 0 12px;">
              <img style="height:100%;width:auto;max-width:100%;display:block;-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 14%,#000 86%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0%,#000 14%,#000 86%,transparent 100%);" src="${MEDIA_P6}/prod-lamp-sage.png" alt="Arc 01 便携无线台灯" loading="lazy" decoding="async" />
              <div style="position:absolute;left:11px;right:11px;bottom:9px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;">
                <div style="display:inline-flex;align-items:center;gap:5px;padding:3px 6px;border-radius:99px;background:rgba(255,255,255,0.78);">
                  <span style="width:9px;height:9px;border-radius:50%;background:#e6e1d6;border:1px solid rgba(0,0,0,0.16);"></span>
                  <span style="width:9px;height:9px;border-radius:50%;background:#7c947e;box-shadow:0 0 0 1.5px #fff,0 0 0 2.5px #14161a;"></span>
                  <span style="width:9px;height:9px;border-radius:50%;background:#1e222b;"></span>
                </div>
                <span style="font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;color:#14161a;padding:2px 7px;border-radius:99px;background:rgba(255,255,255,0.78);">¥1,280</span>
              </div>
            </div>`
        };

      case "dynamic-status":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;">
              <div class="cv-pill-dark">
                <span class="cv-ring"></span>
                <span style="white-space:nowrap;">2 项任务处理中</span>
                <span style="color:#7aa0ff;font-family:var(--ml-font-mono);font-size:11.5px;font-variant-numeric:tabular-nums;">68%</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="m18 15-6-6-6 6"/></svg>
              </div>
              <div style="width:84%;max-width:214px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;overflow:hidden;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;min-width:0;font-size:10.5px;color:var(--ml-color-text-secondary);"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">motion-tokens.json</span><span style="flex-shrink:0;font-family:var(--ml-font-mono);color:var(--ml-color-success);">100%</span></div>
                <div style="height:3px;border-radius:99px;background:var(--ml-color-surface-subtle);overflow:hidden;"><div style="width:68%;height:100%;background:var(--ml-color-accent);"></div></div>
              </div>
            </div>`
        };

      case "voice-dictation-bar":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:244px;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div class="cv-pill-dark" style="width:100%;justify-content:space-between;padding:8px 12px;">
                <span class="cv-wave" style="color:#f3f4f6;">
                  <i style="height:7px"></i><i style="height:14px"></i><i style="height:19px"></i><i style="height:11px"></i><i style="height:17px"></i><i style="height:8px"></i><i style="height:15px"></i><i style="height:10px"></i>
                </span>
                <span style="font-family:var(--ml-font-mono);font-size:11px;color:#b0b6c3;">00:08</span>
                <span style="width:18px;height:18px;border-radius:50%;background:#fff;display:inline-flex;align-items:center;justify-content:center;"><span style="width:6px;height:6px;border-radius:1.5px;background:#14161a;"></span></span>
              </div>
              <div style="width:100%;padding:8px 10px;border-radius:9px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);font-size:11px;color:var(--ml-color-text-secondary);line-height:1.45;">
                收紧移动端画廊封面外框，保持双列首屏可见。
              </div>
            </div>`
        };

      case "inline-diff-viewer":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div class="cv-mini-window" style="border:0;padding:4px;background:transparent;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="font-size:11.5px;font-weight:600;color:var(--ml-color-text);">修复深色操作条对比度</span>
                <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:var(--ml-color-success-soft);color:var(--ml-color-success);font-weight:600;">已接受</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:4px;">
                <div class="cv-diff-line cv-diff-del">- background: var(--uiw-cta-bg);</div>
                <div class="cv-diff-line cv-diff-add">+ background: var(--ms-bar-bg);</div>
                <div class="cv-diff-line cv-diff-add">+ color: var(--ms-bar-fg);</div>
              </div>
              <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ml-color-text-muted);">
                <span>multi-select.css</span><span>+2 −1</span>
              </div>
            </div>`
        };

      case "bottom-action-sheet":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:176px;height:100%;border-radius:16px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border-strong);overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;position:relative;">
              <div style="position:absolute;top:10px;left:12px;right:12px;display:flex;gap:6px;opacity:0.45;">
                <span style="height:10px;width:44%;border-radius:4px;background:var(--ml-color-border-strong);"></span>
                <span style="height:10px;width:28%;border-radius:4px;background:var(--ml-color-border);"></span>
              </div>
              <div class="cv-motion-sheet" style="background:var(--ml-color-surface);border-top-left-radius:14px;border-top-right-radius:14px;border-top:1px solid var(--ml-color-border);padding:8px 12px 12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 -8px 20px rgba(14,16,20,0.08);">
                <div style="width:32px;height:3.5px;border-radius:99px;background:var(--ml-color-border-strong);margin:0 auto;"></div>
                <div style="font-size:11.5px;font-weight:600;color:var(--ml-color-text);">筛选条件</div>
                <div style="display:flex;gap:5px;">
                  <span style="font-size:10px;padding:3px 7px;border-radius:6px;background:var(--ml-color-text);color:var(--ml-color-surface);">全部</span>
                  <span style="font-size:10px;padding:3px 7px;border-radius:6px;border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);">照明</span>
                  <span style="font-size:10px;padding:3px 7px;border-radius:6px;border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);">声学</span>
                </div>
              </div>
            </div>`
        };

      case "pulse-climate":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:146px;height:146px;border-radius:50%;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);box-shadow:0 10px 24px -12px rgba(14,16,20,0.16);display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;">
              <svg viewBox="0 0 120 120" style="position:absolute;inset:6px;width:calc(100% - 12px);height:calc(100% - 12px);">
                <circle cx="60" cy="60" r="49" fill="none" stroke="var(--ml-color-surface-subtle)" stroke-width="6" stroke-dasharray="230 310" stroke-linecap="round" transform="rotate(135 60 60)"/>
                <circle cx="60" cy="60" r="49" fill="none" stroke="#2257f2" stroke-width="6" stroke-dasharray="140 310" stroke-linecap="round" transform="rotate(135 60 60)"/>
              </svg>
              <div style="font-size:24px;font-weight:650;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;color:var(--ml-color-text);">22.0°</div>
              <div style="font-size:10px;color:var(--ml-color-text-muted);margin-top:2px;">Balanced</div>
            </div>`
        };

      case "orbit-flight":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="width:100%;height:100%;border-radius:12px;background:linear-gradient(155deg,#183599 0%,#0f2268 100%);padding:14px 16px;color:#fff;display:flex;flex-direction:column;justify-content:space-between;">
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:10px;opacity:0.78;"><span>JL 002</span><span>On Time</span></div>
              <div style="display:flex;justify-content:space-between;align-items:baseline;">
                <span style="font-size:22px;font-weight:700;letter-spacing:-0.02em;">HND</span>
                <svg width="74" height="24" viewBox="0 0 80 26" fill="none"><path d="M4 20 Q40 0 76 20" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M4 20 Q28 7 50 11" stroke="#fff" stroke-width="2"/><circle cx="50" cy="11" r="3.5" fill="#fff"/></svg>
                <span style="font-size:22px;font-weight:700;letter-spacing:-0.02em;">SFO</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:10px;opacity:0.75;"><span>GATE B14</span><span>58%</span></div>
            </div>`
        };

      case "ai-composer":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:244px;border-radius:13px;border:1px solid var(--ml-color-border-strong);background:var(--ml-color-bg);padding:11px 12px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:flex;gap:5px;">
                <span style="font-size:10px;padding:2px 7px;border-radius:6px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);">@surface-spec.md</span>
              </div>
              <div style="font-size:12px;color:var(--ml-color-text);line-height:1.45;">将 4:3 画廊封面外框收敛至单一边界…</div>
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <div style="display:flex;gap:8px;color:var(--ml-color-text-muted);font-size:12px;font-weight:600;"><span>+</span><span>@</span><span>/</span></div>
                <span style="width:24px;height:24px;border-radius:50%;background:var(--ml-color-text);color:var(--ml-color-surface);display:inline-flex;align-items:center;justify-content:center;font-size:12px;">↑</span>
              </div>
            </div>`
        };

      case "artifact-preview":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div class="cv-mini-window" style="padding:0;overflow:hidden;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 11px 7px 9px;border-bottom:1px solid var(--ml-color-border);background:var(--ml-color-bg);">
                <div style="display:inline-flex;gap:2px;padding:2px;border-radius:6px;background:var(--ml-color-surface-subtle);min-width:0;">
                  <span style="font-size:9.5px;padding:2px 6px;border-radius:4px;background:var(--ml-color-surface);font-weight:600;color:var(--ml-color-text);white-space:nowrap;">Preview</span>
                  <span style="font-size:9.5px;padding:2px 6px;color:var(--ml-color-text-muted);white-space:nowrap;">Code</span>
                </div>
                <span style="font-family:var(--ml-font-mono);font-size:9.5px;color:var(--ml-color-success);white-space:nowrap;flex-shrink:0;padding-right:2px;">sandbox</span>
              </div>
              <div style="flex:1;padding:12px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;">
                <div style="font-size:13px;font-weight:650;letter-spacing:-0.02em;color:var(--ml-color-text);">Lumen Note · v2</div>
                <div style="width:68%;height:6px;border-radius:99px;background:var(--ml-color-surface-subtle);"></div>
                <div style="display:flex;gap:6px;margin-top:4px;width:80%;">
                  <div style="flex:1;height:30px;border-radius:7px;background:var(--ml-color-accent-soft);border:1px solid var(--ml-color-border);"></div>
                  <div style="flex:1;height:30px;border-radius:7px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);"></div>
                </div>
              </div>
            </div>`
        };

      case "command-palette":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:100%;max-width:238px;border-radius:12px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border-strong);box-shadow:var(--ml-elevation-md);overflow:hidden;">
              <div style="padding:8px 11px;border-bottom:1px solid var(--ml-color-border);display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--ml-color-text-muted);">
                <span>搜索命令与组件…</span><span class="hf-kbd" style="font-size:9.5px;">⌘K</span>
              </div>
              <div style="padding:5px;display:flex;flex-direction:column;gap:2px;">
                <div style="padding:6px 8px;border-radius:7px;background:var(--ml-color-accent-soft);color:var(--ml-color-accent);font-size:11.5px;font-weight:600;display:flex;justify-content:space-between;"><span>Luma Control</span><span>↵</span></div>
                <div style="padding:5px 8px;font-size:11px;color:var(--ml-color-text-secondary);display:flex;justify-content:space-between;"><span>Inline Diff Viewer</span><span style="opacity:.5;">G D</span></div>
                <div style="padding:5px 8px;font-size:11px;color:var(--ml-color-text-secondary);display:flex;justify-content:space-between;"><span>Switch Theme</span><span style="opacity:.5;">⌘D</span></div>
              </div>
            </div>`
        };

      case "file-tree-explorer":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:230px;display:flex;flex-direction:column;gap:5px;font-size:11.5px;">
              <div style="font-weight:600;color:var(--ml-color-text-secondary);">▾ design-system/</div>
              <div style="padding-left:14px;border-left:1px solid var(--ml-color-border);display:flex;flex-direction:column;gap:5px;">
                <div style="padding:4px 8px;border-radius:6px;background:var(--ml-color-accent-soft);color:var(--ml-color-accent);font-weight:600;display:flex;justify-content:space-between;"><span>surface-spec.md</span><span>@</span></div>
                <div style="padding:3px 8px;color:var(--ml-color-text-secondary);">tokens.json</div>
                <div style="padding:3px 8px;color:var(--ml-color-text-muted);display:flex;justify-content:space-between;"><span>sheet.ts</span><span>🔒</span></div>
              </div>
            </div>`
        };

      case "streaming-response":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:240px;display:flex;flex-direction:column;gap:8px;text-align:left;">
              <div style="font-size:11.5px;color:var(--ml-color-text);line-height:1.5;">
                已更新画廊容器规则，保留 4:3 视觉封面与外部元信息<span style="display:inline-block;width:6px;height:13px;background:var(--ml-color-accent);vertical-align:-2px;margin-left:3px;border-radius:1px;"></span>
              </div>
              <div style="padding:7px 9px;border-radius:7px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-text-secondary);">aspect-ratio: 4 / 3;</div>
            </div>`
        };

      case "media-inspector":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
              <div style="flex:1;min-height:0;border-radius:10px;overflow:hidden;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);display:flex;align-items:center;justify-content:center;padding:6px;">
                <img class="cv-photo" src="${MEDIA_P7}/demo-liquid-tabs.png" alt="Media Inspector 预览" loading="lazy" decoding="async" />
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-text-muted);">
                <span>2× ZOOM · SANDBOX</span><span>1 / 4</span>
              </div>
            </div>`
        };

      case "multi-select-actions":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:242px;display:flex;flex-direction:column;gap:10px;">
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
                <div style="height:46px;border-radius:8px;border:1.5px solid var(--ml-color-accent);background:var(--ml-color-accent-soft);padding:5px;"><span style="display:inline-flex;width:13px;height:13px;border-radius:4px;background:var(--ml-color-accent);color:#fff;font-size:9px;align-items:center;justify-content:center;">✓</span></div>
                <div style="height:46px;border-radius:8px;border:1.5px solid var(--ml-color-accent);background:var(--ml-color-accent-soft);padding:5px;"><span style="display:inline-flex;width:13px;height:13px;border-radius:4px;background:var(--ml-color-accent);color:#fff;font-size:9px;align-items:center;justify-content:center;">✓</span></div>
                <div style="height:46px;border-radius:8px;border:1px solid var(--ml-color-border);background:var(--ml-color-bg);"></div>
              </div>
              <div class="cv-pill-dark" style="width:100%;justify-content:space-between;padding:7px 12px;font-size:11px;">
                <span>已选 2 项</span>
                <span style="display:flex;gap:8px;"><span>收藏</span><span style="color:#fca5a5;">移除</span></span>
              </div>
            </div>`
        };

      case "morphing-sidebar":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;height:100%;border-radius:10px;border:1px solid var(--ml-color-border);overflow:hidden;display:grid;grid-template-columns:76px 1fr;">
              <div style="background:var(--ml-color-bg);border-right:1px solid var(--ml-color-border);padding:10px 8px;display:flex;flex-direction:column;gap:7px;">
                <div style="height:8px;width:70%;border-radius:4px;background:var(--ml-color-text);"></div>
                <div style="height:7px;width:88%;border-radius:4px;background:var(--ml-color-accent-soft);"></div>
                <div style="height:7px;width:64%;border-radius:4px;background:var(--ml-color-border);"></div>
                <div style="height:7px;width:78%;border-radius:4px;background:var(--ml-color-border);"></div>
              </div>
              <div style="padding:12px;display:flex;flex-direction:column;justify-content:center;gap:7px;">
                <div style="height:8px;width:54%;border-radius:4px;background:var(--ml-color-border-strong);"></div>
                <div style="height:7px;width:90%;border-radius:4px;background:var(--ml-color-surface-subtle);"></div>
                <div style="height:7px;width:72%;border-radius:4px;background:var(--ml-color-surface-subtle);"></div>
              </div>
            </div>`
        };

      case "optical-control":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;">
              <svg viewBox="0 0 210 144" style="width:100%;max-width:206px;height:auto;max-height:100%;display:block;" fill="none" aria-hidden="true">
                <defs>
                  <radialGradient id="cvOptAura" cx="50%" cy="48%" r="50%">
                    <stop offset="0%" stop-color="#4E7BF0" stop-opacity="0.24"/>
                    <stop offset="68%" stop-color="#7FA7FF" stop-opacity="0.09"/>
                    <stop offset="100%" stop-color="#7FA7FF" stop-opacity="0"/>
                  </radialGradient>
                  <radialGradient id="cvOptOrb" cx="35%" cy="30%" r="68%">
                    <stop offset="0%" stop-color="#EFF5FF"/>
                    <stop offset="28%" stop-color="#6B92F0"/>
                    <stop offset="72%" stop-color="#2850C8"/>
                    <stop offset="100%" stop-color="#132566"/>
                  </radialGradient>
                </defs>
                <circle cx="105" cy="70" r="64" fill="url(#cvOptAura)"/>
                <g stroke="rgba(24,36,68,0.22)" stroke-width="1.25" stroke-linecap="round">
                  ${Array.from({ length: 25 }, (_, i) => {
                    const deg = -132 + i * 11;
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const isMajor = i % 6 === 0;
                    const isActive = i >= 12 && i <= 16;
                    const r1 = isMajor ? 51 : 54;
                    const r2 = 59;
                    const x1 = (105 + r1 * Math.cos(rad)).toFixed(1);
                    const y1 = (70 + r1 * Math.sin(rad)).toFixed(1);
                    const x2 = (105 + r2 * Math.cos(rad)).toFixed(1);
                    const y2 = (70 + r2 * Math.sin(rad)).toFixed(1);
                    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${isActive ? ' stroke="#2D56D8" stroke-width="1.65"' : ""}/>`;
                  }).join("")}
                </g>
                <path d="M 105 19 A 51 51 0 0 1 140.5 33.4" stroke="#2D56D8" stroke-width="2" stroke-linecap="round"/>
                <circle cx="105" cy="70" r="34" fill="url(#cvOptOrb)"/>
                <circle cx="105" cy="70" r="34" stroke="rgba(255,255,255,0.45)" stroke-width="1"/>
                <ellipse cx="94" cy="56" rx="11" ry="6.5" transform="rotate(-24 94 56)" fill="#FFFFFF" fill-opacity="0.34"/>
                <circle cx="140.5" cy="33.4" r="4.6" fill="#E8EFFC" stroke="#2D56D8" stroke-width="1.6"/>
                <text x="105" y="135" text-anchor="middle" font-family="ui-monospace,monospace" font-size="11" font-weight="650" fill="#2D56D8">+0.7 EV</text>
              </svg>
            </div>`
        };

      case "resource-filter":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:240px;display:flex;flex-direction:column;gap:9px;">
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <span style="font-size:10.5px;padding:3px 9px;border-radius:99px;background:var(--ml-color-text);color:var(--ml-color-surface);font-weight:600;">全部 24</span>
                <span style="font-size:10.5px;padding:3px 9px;border-radius:99px;background:var(--ml-color-accent-soft);color:var(--ml-color-accent);font-weight:600;">交互 9</span>
                <span style="font-size:10.5px;padding:3px 9px;border-radius:99px;border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);">动效 15</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:5px;">
                <div style="height:24px;border-radius:6px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);padding:0 8px;display:flex;align-items:center;justify-content:space-between;font-size:10.5px;"><span>Spatial Detents</span><span style="color:var(--ml-color-text-muted);">UI</span></div>
                <div style="height:24px;border-radius:6px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);padding:0 8px;display:flex;align-items:center;justify-content:space-between;font-size:10.5px;"><span>Optical Dial</span><span style="color:var(--ml-color-text-muted);">Control</span></div>
              </div>
            </div>`
        };

      case "smart-upload":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:236px;display:flex;flex-direction:column;gap:8px;">
              <div style="padding:9px 10px;border-radius:9px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);display:flex;flex-direction:column;gap:6px;">
                <div style="display:flex;justify-content:space-between;font-size:11px;font-weight:550;"><span>motion-assets.zip</span><span style="font-family:var(--ml-font-mono);color:var(--ml-color-accent);">74%</span></div>
                <div style="height:4px;border-radius:99px;background:var(--ml-color-surface-subtle);overflow:hidden;"><div style="width:74%;height:100%;background:var(--ml-color-accent);"></div></div>
              </div>
              <div style="padding:7px 10px;border-radius:9px;border:1px solid var(--ml-color-border);display:flex;justify-content:space-between;font-size:10.5px;color:var(--ml-color-text-secondary);">
                <span>spec-v3.json</span><span style="color:var(--ml-color-success);font-weight:600;">已完成</span>
              </div>
            </div>`
        };

      case "floating-toolbar":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:238px;display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div class="cv-pill-dark" style="padding:6px 11px;font-size:11px;gap:10px;">
                <span style="color:#7aa0ff;">AI 改写</span><span>加粗</span><span>批注</span>
              </div>
              <div style="font-size:12px;color:var(--ml-color-text-secondary);line-height:1.55;text-align:left;">
                画廊封面采用<span style="background:var(--ml-color-accent-soft);color:var(--ml-color-text);padding:1px 4px;border-radius:4px;">统一 4:3 构图比例</span>，确保首屏扫视节奏清晰。
              </div>
            </div>`
        };

      case "ai-context-picker":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:236px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <span style="font-size:10.5px;padding:3px 8px;border-radius:6px;background:var(--ml-color-accent-soft);color:var(--ml-color-accent);font-weight:600;">@tokens.json ×</span>
                <span style="font-size:10.5px;padding:3px 8px;border-radius:6px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);">@spec.md ×</span>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-text-muted);">
                <span>CONTEXT BUDGET</span><span>1.4k / 8k</span>
              </div>
              <div style="height:4px;border-radius:99px;background:var(--ml-color-surface-subtle);overflow:hidden;"><div style="width:28%;height:100%;background:var(--ml-color-accent);"></div></div>
            </div>`
        };

      case "agent-execution":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:232px;display:flex;flex-direction:column;gap:7px;font-size:11.5px;">
              <div style="display:flex;justify-content:space-between;align-items:center;"><span style="color:var(--ml-color-success);">✓ 读取 tokens.json</span><span style="font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-text-muted);">0.3s</span></div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-weight:600;color:var(--ml-color-text);"><span style="color:var(--ml-color-accent);">● 生成补丁预览</span><span style="font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-accent);">running</span></div>
              <div style="display:flex;justify-content:space-between;align-items:center;color:var(--ml-color-text-muted);"><span>○ 运行回归校验</span><span style="font-family:var(--ml-font-mono);font-size:10px;">queued</span></div>
            </div>`
        };

      case "atlas-gallery":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:100%;height:100%;display:grid;grid-template-columns:1.08fr 1fr;gap:7px;">
              <div style="border-radius:9px;overflow:hidden;background:#F4F0E7;border:1px solid var(--ml-color-border);display:flex;flex-direction:column;justify-content:space-between;padding:5px;">
                <svg viewBox="0 0 120 132" style="width:100%;height:100%;display:block;" fill="none" aria-hidden="true">
                  <rect width="120" height="132" fill="#F4F0E7"/>
                  <g stroke="#141518" stroke-opacity="0.09" stroke-width="0.7">
                    <line x1="24" y1="0" x2="24" y2="132"/><line x1="60" y1="0" x2="60" y2="132"/><line x1="96" y1="0" x2="96" y2="132"/>
                    <line x1="0" y1="44" x2="120" y2="44"/><line x1="0" y1="84" x2="120" y2="84"/>
                  </g>
                  <path d="M 18 22 L 102 22 A 84 84 0 0 1 18 106 Z" fill="#D83820"/>
                  <rect x="18" y="84" width="42" height="38" fill="#141518"/>
                  <rect x="64" y="84" width="12" height="38" fill="#141518"/>
                  <rect x="80" y="96" width="22" height="26" fill="#DBD4C7"/>
                  <circle cx="90" cy="44" r="9" fill="#F4F0E7"/><circle cx="90" cy="44" r="3" fill="#141518"/>
                  <line x1="10" y1="84" x2="110" y2="84" stroke="#141518" stroke-width="1.2"/>
                </svg>
              </div>
              <div style="display:flex;flex-direction:column;gap:7px;min-height:0;">
                <div style="flex:1.05;min-height:0;border-radius:9px;overflow:hidden;background:#13161C;border:1px solid var(--ml-color-border);display:flex;">
                  <svg viewBox="0 0 140 86" style="width:100%;height:100%;display:block;" fill="none" aria-hidden="true">
                    <rect width="140" height="86" fill="#13161C"/>
                    <rect x="16" y="12" width="36" height="62" fill="#1D52B8"/>
                    <rect x="56" y="26" width="32" height="48" fill="#2A67D4"/>
                    <rect x="92" y="42" width="32" height="32" fill="#EAE6DC"/>
                    <circle cx="88" cy="30" r="14" fill="#DF9E22"/><circle cx="88" cy="30" r="5" fill="#13161C"/>
                    <line x1="16" y1="74" x2="124" y2="12" stroke="#F4F2EC" stroke-opacity="0.45" stroke-width="0.9"/>
                  </svg>
                </div>
                <div style="flex:0.95;min-height:0;border-radius:9px;overflow:hidden;background:#ECEEEB;border:1px solid var(--ml-color-border);display:flex;">
                  <svg viewBox="0 0 140 72" style="width:100%;height:100%;display:block;" fill="none" aria-hidden="true">
                    <rect width="140" height="72" fill="#ECEEEB"/>
                    <path d="M 18 52 A 24 24 0 0 1 66 52 Z" fill="#141619"/>
                    <path d="M 66 34 A 24 24 0 0 0 114 34 Z" fill="#B8C1BF"/>
                    <rect x="18" y="28" width="96" height="12" fill="#CC8A14"/>
                    <rect x="46" y="12" width="12" height="16" fill="#141619"/>
                    <circle cx="106" cy="18" r="6" stroke="#141619" stroke-width="1.4"/>
                  </svg>
                </div>
              </div>
            </div>`
        };

      case "tempo-audio":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;">
              <div class="cv-wave" style="height:42px;gap:5px;color:#5e8bff;">
                <i style="width:4px;height:14px"></i><i style="width:4px;height:28px"></i><i style="width:4px;height:40px"></i><i style="width:4px;height:22px"></i><i style="width:4px;height:34px"></i><i style="width:4px;height:16px"></i><i style="width:4px;height:26px"></i>
              </div>
              <div style="font-family:var(--ml-font-mono);font-size:11px;color:#b0b6c3;">118 BPM · HARMONIC</div>
            </div>`
        };

      case "focus-timer":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:6px;">
              <div style="font-size:32px;font-weight:700;letter-spacing:-0.04em;font-variant-numeric:tabular-nums;color:var(--ml-color-text);">24:50</div>
              <div style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);font-size:10.5px;color:var(--ml-color-text-secondary);">
                <span style="width:6px;height:6px;border-radius:50%;background:var(--ml-color-success);"></span>Deep Focus
              </div>
            </div>`
        };

      case "telemetry-matrix": {
        const heights = [3, 4, 4, 5, 4, 3, 5, 6, 5, 4, 5, 7, 5, 4, 5, 4];
        const dots = [];
        for (let c = 0; c < heights.length; c += 1) {
          const x = 9 + c * 12.8;
          for (let r = 0; r < 7; r += 1) {
            const y = 52 - r * 7.6;
            const active = r < heights[c];
            const elevated = active && r === 6;
            const rad = active ? 2.85 : 1.05;
            const fill = elevated ? "#e11d48" : active ? "#2f855a" : "rgba(20,22,26,0.16)";
            dots.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="${fill}"/>`);
          }
        }
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:100%;max-width:244px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);border-radius:14px;padding:11px 13px;box-shadow:0 8px 22px -12px rgba(14,16,20,0.12);display:flex;flex-direction:column;gap:6px;">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
                <span style="font-size:10px;color:var(--ml-color-text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Sound environment</span>
                <span style="font-size:15.5px;font-weight:600;letter-spacing:-0.025em;font-variant-numeric:tabular-nums;color:var(--ml-color-text);white-space:nowrap;">50.9 <span style="font-size:10px;font-weight:500;color:var(--ml-color-text-muted);">dB</span></span>
              </div>
              <svg viewBox="0 0 210 58" style="width:100%;height:54px;display:block;" fill="none" aria-hidden="true">
                <line x1="4" y1="11" x2="206" y2="11" stroke="rgba(225,29,72,0.28)" stroke-width="0.9" stroke-dasharray="3 3"/>
                ${dots.join("")}
              </svg>
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:9px;color:var(--ml-color-text-muted);">
                <span>−18s</span><span style="color:#2f855a;">Balanced</span><span>Now</span>
              </div>
            </div>`
        };
      }

      case "chroma-mesh":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="width:100%;height:100%;border-radius:10px;background:radial-gradient(circle at 26% 30%,#3b6cf5 0%,transparent 58%),radial-gradient(circle at 78% 72%,#0d9468 0%,transparent 55%),#14161a;display:flex;align-items:flex-end;justify-content:space-between;padding:12px;">
              <span style="font-family:var(--ml-font-mono);font-size:10.5px;color:rgba(255,255,255,0.86);">OKLAB MESH</span>
              <span style="width:16px;height:16px;border-radius:50%;border:2px solid #fff;"></span>
            </div>`
        };

      case "forge-deploy":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:232px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:12px;font-weight:600;">Production · v3.0</span>
                <span style="font-size:10px;padding:2px 7px;border-radius:99px;background:var(--ml-color-success-soft);color:var(--ml-color-success);font-weight:600;">Live</span>
              </div>
              <div style="display:flex;gap:4px;">
                <span style="flex:1;height:5px;border-radius:99px;background:var(--ml-color-success);"></span>
                <span style="flex:1;height:5px;border-radius:99px;background:var(--ml-color-success);"></span>
                <span style="flex:1;height:5px;border-radius:99px;background:var(--ml-color-accent);"></span>
              </div>
              <div style="font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-text-muted);">build 4.2s · edge verified</div>
            </div>`
        };

      case "shelf-books":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div class="cv-shelf-fan" style="position:relative;width:100%;height:122px;display:flex;align-items:center;justify-content:center;">
              <div class="cv-shelf-card" style="position:absolute;width:74px;height:102px;border-radius:7px 10px 10px 7px;background:linear-gradient(155deg,#2563eb,#1e3a8a);color:#fff;padding:8px 7px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;transform:translateX(-48px) scale(0.84) rotate(-8deg);opacity:0.9;box-shadow:0 8px 18px -8px rgba(15,23,42,0.28),inset 2px 0 0 rgba(255,255,255,0.22);">
                <span style="font-family:var(--ml-font-mono);font-size:6.5px;opacity:0.75;">ED 01</span>
                <div><div style="font-size:9.5px;font-weight:700;line-height:1.15;">Grid Systems</div><div style="width:14px;height:2px;border-radius:99px;background:#93c5fd;margin-top:4px;"></div></div>
                <span style="font-size:7px;opacity:0.78;">Swiss Archive</span>
              </div>
              <div class="cv-shelf-card" style="position:absolute;width:74px;height:102px;border-radius:7px 10px 10px 7px;background:linear-gradient(155deg,#334155,#0f172a);color:#fff;padding:8px 7px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;transform:translateX(48px) scale(0.84) rotate(8deg);opacity:0.9;box-shadow:0 8px 18px -8px rgba(15,23,42,0.28),inset 2px 0 0 rgba(255,255,255,0.22);">
                <span style="font-family:var(--ml-font-mono);font-size:6.5px;opacity:0.75;">ED 03</span>
                <div><div style="font-size:9.5px;font-weight:700;line-height:1.15;">Spatial Type</div><div style="width:14px;height:2px;border-radius:99px;background:#6ee7b7;margin-top:4px;"></div></div>
                <span style="font-size:7px;opacity:0.78;">Variable Sys</span>
              </div>
              <div class="cv-shelf-card is-front" style="position:relative;z-index:3;width:82px;height:112px;border-radius:8px 11px 11px 8px;background:linear-gradient(155deg,#ea580c,#9a3412);color:#fff;padding:9px 8px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;box-shadow:0 12px 24px -8px rgba(15,23,42,0.38),inset 2.5px 0 0 rgba(255,255,255,0.24);">
                <span style="font-family:var(--ml-font-mono);font-size:7px;opacity:0.78;">EDITION 02</span>
                <div><div style="font-size:11px;font-weight:700;line-height:1.15;letter-spacing:-0.02em;">Kinetic Craft</div><div style="width:16px;height:2.5px;border-radius:99px;background:#fed7aa;margin-top:5px;"></div></div>
                <span style="font-size:7.5px;opacity:0.84;">Interactive Motion</span>
              </div>
            </div>`
        };

      default: // relay-triage
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:242px;border-radius:12px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);padding:10px 11px;display:flex;flex-direction:column;gap:7px;text-align:left;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span style="font-family:var(--ml-font-mono);font-size:9.5px;font-weight:600;color:var(--ml-color-text-muted);">ENG-418</span>
                <span style="font-size:9.5px;padding:1.5px 7px;border-radius:99px;background:var(--ml-color-accent-soft);color:var(--ml-color-accent);font-weight:600;white-space:nowrap;">● In Review</span>
              </div>
              <div style="font-size:11.5px;font-weight:650;color:var(--ml-color-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Fluid shared-element morph</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:8px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);">
                <span style="font-size:9.5px;padding:2px 6px;border-radius:5px;background:rgba(234,88,12,0.12);color:#ea580c;font-weight:600;white-space:nowrap;">▲ Urgent</span>
                <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;">
                  <div style="font-size:9px;font-family:var(--ml-font-mono);color:var(--ml-color-text-muted);text-align:right;">11/12 QA</div>
                  <div style="height:3.5px;border-radius:99px;background:var(--ml-color-surface-subtle);overflow:hidden;"><div style="width:78%;height:100%;background:var(--ml-color-accent);"></div></div>
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <div style="display:inline-flex;gap:4px;">
                  <span style="font-size:9.5px;padding:2px 6px;border-radius:99px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);white-space:nowrap;">🔥 12</span>
                  <span style="font-size:9.5px;padding:2px 6px;border-radius:99px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);color:var(--ml-color-text-secondary);white-space:nowrap;">✨ 6</span>
                </div>
                <span style="font-size:9.5px;padding:3px 8px;border-radius:7px;background:var(--ml-color-text);color:var(--ml-color-surface);font-weight:600;white-space:nowrap;flex-shrink:0;">Ship PR</span>
              </div>
            </div>`
        };
    }
  }

  function getStudyCoverSpec(study) {
    const id = study.id;
    const cat = study.category || "";

    // 16+ bespoke, zero-duplicate motion illustrations for flagship & curated studies
    switch (id) {
      case "sheet-snap-detents":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="44" y="14" width="122" height="128" rx="16" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)" stroke-width="1.2"/>
              <line x1="174" y1="32" x2="188" y2="32" stroke="var(--ml-color-text-muted)" stroke-width="1.2"/>
              <line x1="174" y1="74" x2="194" y2="74" stroke="var(--ml-color-accent)" stroke-width="1.8"/>
              <line x1="174" y1="112" x2="188" y2="112" stroke="var(--ml-color-text-muted)" stroke-width="1.2"/>
              <line x1="54" y1="74" x2="156" y2="74" stroke="var(--ml-color-accent)" stroke-width="1" stroke-dasharray="3 3" opacity="0.65"/>
              <g class="cv-motion-sheet">
                <rect x="48" y="74" width="114" height="64" rx="12" fill="var(--ml-color-bg)" stroke="var(--ml-color-border-strong)" stroke-width="1.2"/>
                <rect x="90" y="81" width="30" height="3.5" rx="2" fill="var(--ml-color-text-muted)"/>
                <rect x="60" y="94" width="56" height="7" rx="3.5" fill="var(--ml-color-text)" opacity="0.72"/>
                <rect x="60" y="108" width="84" height="6" rx="3" fill="var(--ml-color-border-strong)"/>
              </g>
            </svg>`
        };

      case "drawer-backdrop-scale":
        return {
          surface: "hf-surface-plinth",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="48" y="12" width="124" height="96" rx="12" fill="var(--ml-color-surface-subtle)" stroke="var(--ml-color-border-strong)" stroke-dasharray="3 2" opacity="0.7"/>
              <rect x="38" y="24" width="144" height="98" rx="14" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)" stroke-width="1.2"/>
              <g class="cv-motion-sheet">
                <rect x="30" y="76" width="160" height="68" rx="15" fill="var(--ml-p-ink-900)" stroke="rgba(255,255,255,0.14)"/>
                <rect x="95" y="85" width="30" height="3.5" rx="2" fill="rgba(255,255,255,0.4)"/>
                <rect x="48" y="100" width="76" height="7" rx="3.5" fill="rgba(255,255,255,0.82)"/>
                <rect x="48" y="114" width="112" height="6" rx="3" fill="rgba(255,255,255,0.28)"/>
              </g>
            </svg>`
        };

      case "task-stack-aggregation":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:8px;width:100%;">
              <div style="width:168px;height:20px;border-radius:999px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);opacity:0.55;transform:scale(0.92);"></div>
              <div style="width:186px;height:24px;border-radius:999px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border-strong);opacity:0.82;transform:scale(0.96);"></div>
              <div class="cv-pill-dark" style="padding:8px 14px;font-size:11.5px;">
                <span class="cv-ring"></span><span>3 项任务合并</span><span style="color:#7aa0ff;font-family:var(--ml-font-mono);">72%</span>
              </div>
            </div>`
        };

      case "diff-hunk-resolve":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:214px;display:flex;flex-direction:column;gap:6px;">
              <div class="cv-diff-line cv-diff-del">- padding: 12px 10px;</div>
              <div class="cv-diff-line cv-diff-add">+ padding: var(--ml-space-4);</div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:4px;min-width:0;">
                <span style="font-size:10px;color:var(--ml-color-text-muted);font-family:var(--ml-font-mono);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">hunk #2 · 280ms</span>
                <span style="font-size:10px;padding:2px 8px;border-radius:99px;background:var(--ml-color-success-soft);color:var(--ml-color-success);font-weight:600;white-space:nowrap;flex-shrink:0;">✓ 已合并</span>
              </div>
            </div>`
        };

      case "voice-activity-envelope":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:12px;width:100%;">
              <div class="cv-wave" style="height:44px;gap:4px;color:#5e8bff;">
                <i style="width:3.5px;height:10px"></i><i style="width:3.5px;height:18px"></i><i style="width:3.5px;height:34px"></i><i style="width:3.5px;height:42px"></i><i style="width:3.5px;height:26px"></i><i style="width:3.5px;height:38px"></i><i style="width:3.5px;height:20px"></i><i style="width:3.5px;height:30px"></i><i style="width:3.5px;height:14px"></i><i style="width:3.5px;height:8px"></i>
              </div>
              <div style="font-family:var(--ml-font-mono);font-size:10px;color:#8f96a6;">35ms ATK · 180ms REL</div>
            </div>`
        };

      case "caret-text-insertion":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:214px;display:flex;flex-direction:column;gap:9px;text-align:left;">
              <div style="font-size:12px;line-height:1.55;color:var(--ml-color-text-secondary);">
                在光标处<span style="background:var(--ml-color-accent-soft);color:var(--ml-color-accent);padding:1px 5px;border-radius:4px;font-weight:550;">插入语音转写片段</span><span style="display:inline-block;width:2px;height:14px;background:var(--ml-color-accent);vertical-align:-2px;margin-left:1px;"></span>并支持单步撤回。
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <span style="font-size:10px;padding:2px 8px;border-radius:6px;border:1px solid var(--ml-color-border);color:var(--ml-color-text-muted);">⌘Z 撤回</span>
              </div>
            </div>`
        };

      case "artifact-panel-transition":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="18" y="26" width="76" height="104" rx="10" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)" stroke-width="1.2"/>
              <rect x="104" y="26" width="98" height="104" rx="10" fill="var(--ml-color-accent-soft)" stroke="var(--ml-color-accent)" stroke-width="1.3"/>
              <line x1="99" y1="62" x2="99" y2="94" stroke="var(--ml-color-text-muted)" stroke-width="2" stroke-linecap="round"/>
              <rect x="30" y="42" width="46" height="7" rx="3.5" fill="var(--ml-color-text)" opacity="0.65"/>
              <rect x="30" y="56" width="52" height="6" rx="3" fill="var(--ml-color-border-strong)"/>
              <rect x="118" y="42" width="56" height="8" rx="4" fill="var(--ml-color-accent)" opacity="0.82"/>
              <rect x="118" y="58" width="70" height="36" rx="6" fill="var(--ml-color-surface)" stroke="var(--ml-color-border)"/>
            </svg>`
        };

      case "streaming-content-reveal":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:100%;max-width:214px;display:flex;flex-direction:column;gap:8px;">
              <div style="height:8px;width:92%;border-radius:4px;background:var(--ml-color-text);opacity:0.8;"></div>
              <div style="height:8px;width:84%;border-radius:4px;background:linear-gradient(90deg,var(--ml-color-text) 0%,var(--ml-color-text) 58%,transparent 100%);opacity:0.65;"></div>
              <div style="padding:7px 9px;border-radius:7px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);font-family:var(--ml-font-mono);font-size:10px;color:var(--ml-color-accent);">const total = m * 12;</div>
            </div>`
        };

      case "toast-stack":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:190px;display:flex;flex-direction:column;align-items:center;gap:6px;">
              <div style="width:86%;height:22px;border-radius:8px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);opacity:0.5;"></div>
              <div style="width:94%;height:28px;border-radius:9px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);opacity:0.8;"></div>
              <div style="width:100%;padding:9px 11px;border-radius:10px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border-strong);box-shadow:var(--ml-elevation-sm);display:flex;justify-content:space-between;font-size:11px;font-weight:550;">
                <span>已保存变更</span><span style="color:var(--ml-color-accent);">撤回</span>
              </div>
            </div>`
        };

      case "spring-like":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <line x1="18" y1="126" x2="152" y2="126" stroke="rgba(255,255,255,0.16)" stroke-width="1"/>
              <line x1="18" y1="62" x2="152" y2="62" stroke="rgba(255,255,255,0.18)" stroke-width="1" stroke-dasharray="3 3"/>
              <path d="M18 126 C46 126, 54 32, 86 40 C106 45, 118 68, 150 62" stroke="#5e8bff" stroke-width="2.4" stroke-linecap="round"/>
              <circle class="cv-motion-dot" cx="84" cy="40" r="4.5" fill="#fff" stroke="#5e8bff" stroke-width="2.2"/>
              <g transform="translate(158 76)">
                <circle cx="0" cy="0" r="24" fill="rgba(244,63,94,0.14)" stroke="rgba(244,63,94,0.34)" stroke-width="1"/>
                <circle cx="-26" cy="-16" r="2.8" fill="#fb7185"/>
                <circle cx="-8" cy="-32" r="2.2" fill="#fda4af"/>
                <circle cx="16" cy="-28" r="2.6" fill="#f43f5e"/>
                <circle cx="31" cy="-10" r="2.4" fill="#fbbf24"/>
                <circle cx="29" cy="14" r="2.2" fill="#fb7185"/>
                <circle cx="12" cy="30" r="2.6" fill="#fda4af"/>
                <circle cx="-14" cy="29" r="2.2" fill="#f43f5e"/>
                <circle cx="-30" cy="10" r="2.4" fill="#fbbf24"/>
                <path d="M0 12.2l-1.9-1.7C-8.6 4.4-13 .4-13-4.5c0-4 3.1-7.1 7.1-7.1 2.2 0 4.4 1 5.9 2.7 1.5-1.7 3.7-2.7 5.9-2.7 4 0 7.1 3.1 7.1 7.1 0 4.9-4.4 8.9-11.1 15L0 12.2z" fill="#f43f5e"/>
              </g>
            </svg>`
        };

      case "sliding-tabs":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:198px;padding:5px;border-radius:11px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);display:grid;grid-template-columns:repeat(3,1fr);gap:4px;position:relative;">
              <div class="cv-motion-pill" style="position:absolute;top:5px;left:5px;width:60px;height:28px;border-radius:7px;background:var(--ml-color-text);"></div>
              <span style="position:relative;z-index:1;height:28px;display:flex;align-items:center;justify-content:center;font-size:10.5px;font-weight:600;color:var(--ml-color-surface);">All</span>
              <span style="position:relative;z-index:1;height:28px;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:var(--ml-color-text-secondary);">UI</span>
              <span style="position:relative;z-index:1;height:28px;display:flex;align-items:center;justify-content:center;font-size:10.5px;color:var(--ml-color-text-secondary);">Motion</span>
            </div>`
        };

      case "drag-drop-placement":
        return {
          surface: "hf-surface-dot",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:6px;">
              <div style="padding:6px 9px;border-radius:7px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);font-size:10.5px;color:var(--ml-color-text-secondary);">components/</div>
              <div style="height:2px;background:var(--ml-color-accent);border-radius:99px;position:relative;"><span style="position:absolute;left:-3px;top:-3px;width:8px;height:8px;border-radius:50%;background:var(--ml-color-accent);"></span></div>
              <div style="padding:6px 9px;border-radius:7px;background:var(--ml-color-surface);border:1.5px solid var(--ml-color-accent);box-shadow:var(--ml-elevation-md);font-size:10.5px;font-weight:600;transform:translateX(10px);">sheet.ts</div>
            </div>`
        };

      case "adaptive-card":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="40" y="24" width="140" height="58" rx="12" stroke="var(--ml-color-border-strong)" stroke-dasharray="4 3"/>
              <rect x="40" y="24" width="140" height="108" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-accent)" stroke-width="1.3"/>
              <rect x="54" y="40" width="76" height="8" rx="4" fill="var(--ml-color-text)" opacity="0.78"/>
              <rect x="54" y="56" width="108" height="6" rx="3" fill="var(--ml-color-border-strong)"/>
              <rect x="54" y="76" width="112" height="38" rx="7" fill="var(--ml-color-accent-soft)"/>
              <path d="M188 64 L188 122 M184 116 L188 122 L192 116" stroke="var(--ml-color-accent)" stroke-width="1.6" stroke-linecap="round"/>
            </svg>`
        };

      case "origin-menu":
        return {
          surface: "hf-surface-plinth",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <circle cx="164" cy="28" r="7" fill="var(--ml-color-accent)"/>
              <line x1="158" y1="34" x2="146" y2="44" stroke="var(--ml-color-accent)" stroke-width="1.4" stroke-dasharray="2 2"/>
              <rect x="64" y="42" width="106" height="88" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)" stroke-width="1.2"/>
              <rect x="76" y="56" width="72" height="9" rx="4.5" fill="var(--ml-color-accent-soft)"/>
              <rect x="76" y="74" width="82" height="7" rx="3.5" fill="var(--ml-color-border-strong)"/>
              <rect x="76" y="90" width="66" height="7" rx="3.5" fill="var(--ml-color-border-strong)"/>
              <rect x="76" y="106" width="52" height="7" rx="3.5" fill="var(--ml-color-error-soft)"/>
            </svg>`
        };

      case "scale-dialog":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="26" y="20" width="168" height="116" rx="14" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3"/>
              <rect x="46" y="34" width="128" height="88" rx="13" fill="#1d222e" stroke="rgba(255,255,255,0.28)" stroke-width="1.3"/>
              <rect x="62" y="50" width="66" height="8" rx="4" fill="#f3f4f6"/>
              <rect x="62" y="66" width="96" height="6" rx="3" fill="rgba(255,255,255,0.32)"/>
              <rect x="114" y="92" width="44" height="16" rx="6" fill="#5e8bff"/>
            </svg>`
        };

      case "accordion-disclosure":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:6px;">
              <div style="padding:6px 10px;border-radius:8px;border:1px solid var(--ml-color-border);display:flex;justify-content:space-between;font-size:10.5px;color:var(--ml-color-text-secondary);"><span>Token layers</span><span>+</span></div>
              <div style="padding:7px 10px;border-radius:8px;border:1px solid var(--ml-color-accent);background:var(--ml-color-accent-soft);display:flex;flex-direction:column;gap:4px;">
                <div style="display:flex;justify-content:space-between;font-size:10.5px;font-weight:600;color:var(--ml-color-text);"><span>Grid-row 0fr → 1fr</span><span style="color:var(--ml-color-accent);">−</span></div>
                <div style="font-size:9.5px;color:var(--ml-color-text-secondary);">Smooth intrinsic height</div>
              </div>
              <div style="padding:6px 10px;border-radius:8px;border:1px solid var(--ml-color-border);display:flex;justify-content:space-between;font-size:10.5px;color:var(--ml-color-text-secondary);"><span>Reduced motion</span><span>+</span></div>
            </div>`
        };

      case "page-transition":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="14" y="34" width="64" height="88" rx="10" fill="var(--ml-color-surface)" stroke="var(--ml-color-border)" opacity="0.5"/>
              <rect x="74" y="24" width="96" height="108" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-text)" stroke-width="1.3"/>
              <path d="M52 78 H68 M63 73 L68 78 L63 83" stroke="var(--ml-color-accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <rect x="88" y="42" width="52" height="8" rx="4" fill="var(--ml-color-text)" opacity="0.8"/>
              <rect x="88" y="58" width="68" height="44" rx="7" fill="var(--ml-color-bg)" stroke="var(--ml-color-border)"/>
              <rect x="178" y="34" width="28" height="88" rx="8" fill="var(--ml-color-surface)" stroke="var(--ml-color-border)" opacity="0.4"/>
            </svg>`
        };

      case "validation-shake":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:7px;">
              <div style="position:relative;">
                <div style="position:absolute;inset:0;transform:translateX(-6px);border-radius:8px;border:1px dashed var(--ml-color-error);opacity:0.35;"></div>
                <div style="position:relative;padding:8px 10px;border-radius:8px;border:1.5px solid var(--ml-color-error);background:var(--ml-color-error-soft);font-family:var(--ml-font-mono);font-size:10.5px;color:var(--ml-color-error);display:flex;justify-content:space-between;"><span>api_key_invalid</span><span>↔ 4×</span></div>
              </div>
              <div style="font-size:10px;color:var(--ml-color-error);padding-left:2px;">Damped lateral error impulse</div>
            </div>`
        };

      case "confirm-check":
        return {
          surface: "hf-surface-plinth",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <circle cx="110" cy="78" r="44" fill="var(--ml-color-success-soft)" stroke="var(--ml-color-success)" stroke-width="2.2" stroke-dasharray="240 40"/>
              <circle cx="110" cy="78" r="32" fill="var(--ml-color-surface)"/>
              <path d="M95 79 L105 89 L126 67" stroke="var(--ml-color-success)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`
        };

      case "drum-counter":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="display:flex;align-items:center;gap:8px;font-family:var(--ml-font-mono);">
              <div style="width:46px;height:66px;border-radius:10px;background:#1a1f2b;border:1px solid rgba(255,255,255,0.14);display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;">
                <span style="font-size:11px;color:#5a6274;">1</span>
                <span style="font-size:26px;font-weight:700;color:#fff;line-height:1;">2</span>
                <span style="font-size:11px;color:#5a6274;">3</span>
              </div>
              <div style="width:46px;height:66px;border-radius:10px;background:#1a1f2b;border:1px solid #5e8bff;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;">
                <span style="font-size:11px;color:#5a6274;">7</span>
                <span style="font-size:26px;font-weight:700;color:#7aa0ff;line-height:1;">8</span>
                <span style="font-size:11px;color:#5a6274;">9</span>
              </div>
            </div>`
        };

      case "hover-cluster":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="display:flex;align-items:center;justify-content:center;">
              <span style="width:34px;height:34px;border-radius:50%;background:#d8cbb8;border:2px solid var(--ml-color-surface);transform:translateX(8px);"></span>
              <span style="width:38px;height:38px;border-radius:50%;background:#7c947e;border:2px solid var(--ml-color-surface);transform:translateY(-6px);box-shadow:var(--ml-elevation-sm);z-index:2;"></span>
              <span style="width:42px;height:42px;border-radius:50%;background:#2257f2;border:2px solid var(--ml-color-surface);transform:translateY(-12px) scale(1.06);box-shadow:var(--ml-elevation-md);z-index:3;"></span>
              <span style="width:38px;height:38px;border-radius:50%;background:#c98643;border:2px solid var(--ml-color-surface);transform:translateY(-6px);box-shadow:var(--ml-elevation-sm);z-index:2;"></span>
              <span style="width:34px;height:34px;border-radius:50%;background:#566070;border:2px solid var(--ml-color-surface);transform:translateX(-8px);"></span>
            </div>`
        };

      case "auto-grow-input":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:198px;display:flex;flex-direction:column;gap:5px;">
              <div style="padding:9px 11px;border-radius:10px;border:1.3px solid var(--ml-color-accent);background:var(--ml-color-bg);display:flex;flex-direction:column;gap:5px;">
                <div style="height:6px;width:88%;border-radius:3px;background:var(--ml-color-text);opacity:0.7;"></div>
                <div style="height:6px;width:74%;border-radius:3px;background:var(--ml-color-text);opacity:0.55;"></div>
                <div style="height:6px;width:48%;border-radius:3px;background:var(--ml-color-accent);"></div>
              </div>
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:9.5px;color:var(--ml-color-text-muted);"><span>1 → 3 lines</span><span>44px → 84px</span></div>
            </div>`
        };

      case "attachment-reflow":
        return {
          surface: "hf-surface-dot",
          html: `
            <div style="width:200px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;gap:6px;align-items:center;">
                <span style="padding:4px 8px;border-radius:7px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border-strong);font-size:10px;">spec.md</span>
                <span style="padding:4px 8px;border-radius:7px;border:1px dashed var(--ml-color-error);color:var(--ml-color-error);font-size:10px;opacity:0.55;text-decoration:line-through;">old.png</span>
                <span style="padding:4px 8px;border-radius:7px;background:var(--ml-color-accent-soft);border:1px solid var(--ml-color-accent);color:var(--ml-color-accent);font-size:10px;">← slide</span>
              </div>
              <div style="height:4px;width:72%;border-radius:99px;background:var(--ml-color-border);"></div>
            </div>`
        };

      case "command-selection":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="width:196px;border-radius:10px;background:#161a23;border:1px solid rgba(255,255,255,0.14);padding:7px;display:flex;flex-direction:column;gap:4px;">
              <div style="padding:4px 7px;font-size:10px;color:#8a93a6;display:flex;justify-content:space-between;"><span>Jump to…</span><span style="font-family:var(--ml-font-mono);">⌘K</span></div>
              <div style="padding:6px 8px;border-radius:6px;background:rgba(94,139,255,0.22);border:1px solid rgba(94,139,255,0.5);color:#fff;font-size:10.5px;display:flex;justify-content:space-between;"><span>Open Workbench</span><span style="color:#7aa0ff;">↵</span></div>
              <div style="padding:5px 8px;font-size:10px;color:#8a93a6;">Toggle Dark Theme</div>
            </div>`
        };

      case "edge-aware-anchor":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <line x1="184" y1="16" x2="184" y2="140" stroke="var(--ml-color-error)" stroke-width="1.5" stroke-dasharray="4 3"/>
              <rect x="86" y="42" width="90" height="58" rx="10" fill="var(--ml-color-surface)" stroke="var(--ml-color-accent)" stroke-width="1.4"/>
              <path d="M168 106 L154 114 L154 100" fill="var(--ml-color-accent)"/>
              <path d="M174 71 H142 M148 66 L142 71 L148 76" stroke="var(--ml-color-accent)" stroke-width="1.8" stroke-linecap="round"/>
              <circle cx="170" cy="122" r="5" fill="var(--ml-color-text)"/>
            </svg>`
        };

      case "live-step-handoff":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:200px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--ml-color-text-muted);"><span style="width:16px;height:16px;border-radius:50%;background:var(--ml-color-success-soft);color:var(--ml-color-success);display:inline-flex;align-items:center;justify-content:center;font-size:9px;">✓</span><span>Read tokens.json</span></div>
              <div style="display:flex;align-items:center;gap:8px;font-size:11px;font-weight:600;color:var(--ml-color-text);"><span style="width:16px;height:16px;border-radius:50%;border:2px solid var(--ml-color-accent);border-top-color:transparent;display:inline-block;"></span><span>Applying patch</span><span style="margin-left:auto;font-family:var(--ml-font-mono);font-size:9.5px;color:var(--ml-color-accent);">live</span></div>
              <div style="display:flex;align-items:center;gap:8px;font-size:10.5px;color:var(--ml-color-text-muted);opacity:0.65;"><span style="width:16px;height:16px;border-radius:50%;border:1px solid var(--ml-color-border-strong);display:inline-block;"></span><span>Verify build</span></div>
            </div>`
        };

      case "contextual-morph":
        return {
          surface: "hf-surface-plinth",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="24" y="60" width="54" height="28" rx="14" fill="var(--ml-p-ink-900)"/>
              <path d="M84 74 H102 M96 68 L102 74 L96 80" stroke="var(--ml-color-accent)" stroke-width="1.8" stroke-linecap="round"/>
              <rect x="108" y="30" width="88" height="96" rx="16" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)" stroke-width="1.3"/>
              <rect x="122" y="48" width="52" height="8" rx="4" fill="var(--ml-color-text)" opacity="0.78"/>
              <rect x="122" y="64" width="60" height="22" rx="6" fill="var(--ml-color-bg)" stroke="var(--ml-color-border)"/>
              <rect x="122" y="96" width="38" height="14" rx="7" fill="var(--ml-color-accent)"/>
            </svg>`
        };

      case "reading-anchor-preservation":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:6px;position:relative;">
              <div style="padding:5px 8px;border-radius:6px;background:var(--ml-color-accent-soft);border:1px dashed var(--ml-color-accent);font-size:9.5px;color:var(--ml-color-accent);">+ inserted block above</div>
              <div style="padding:7px 9px;border-radius:7px;background:var(--ml-color-bg);border-left:3px solid var(--ml-color-text);font-size:10.5px;font-weight:600;color:var(--ml-color-text);display:flex;justify-content:space-between;"><span>Anchor paragraph</span><span style="font-family:var(--ml-font-mono);font-size:9.5px;color:var(--ml-color-success);">Δy = 0px</span></div>
              <div style="height:6px;width:78%;border-radius:3px;background:var(--ml-color-border-strong);"></div>
            </div>`
        };

      case "responsive-preview-resize":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="22" y="24" width="176" height="108" rx="10" stroke="var(--ml-color-border-strong)" stroke-dasharray="4 3"/>
              <rect x="64" y="24" width="92" height="108" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-accent)" stroke-width="1.5"/>
              <path d="M38 78 H56 M50 73 L56 78 L50 83" stroke="var(--ml-color-accent)" stroke-width="1.6" stroke-linecap="round"/>
              <path d="M182 78 H164 M170 73 L164 78 L170 83" stroke="var(--ml-color-accent)" stroke-width="1.6" stroke-linecap="round"/>
              <text x="110" y="82" text-anchor="middle" font-size="11" font-family="monospace" fill="var(--ml-color-text)">375px</text>
            </svg>`
        };

      case "code-focus-spotlight":
        return {
          surface: "hf-surface-obsidian",
          html: `
            <div style="width:198px;font-family:var(--ml-font-mono);font-size:10px;display:flex;flex-direction:column;gap:4px;">
              <div style="color:#525a6c;padding:2px 7px;">01  const cfg = init();</div>
              <div style="color:#fff;background:rgba(94,139,255,0.22);border-left:2px solid #5e8bff;padding:4px 7px;border-radius:0 5px 5px 0;">02  mount(el, opts);</div>
              <div style="color:#d6e0f5;background:rgba(94,139,255,0.12);border-left:2px solid #5e8bff;padding:4px 7px;border-radius:0 5px 5px 0;">03  syncExport(state);</div>
              <div style="color:#525a6c;padding:2px 7px;">04  return destroy;</div>
            </div>`
        };

      case "content-replacement-continuity":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:196px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="flex:1;padding:10px 8px;border-radius:9px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);opacity:0.55;text-align:center;font-family:var(--ml-font-mono);font-size:10.5px;">v1</div>
              <span style="color:var(--ml-color-accent);font-weight:700;">⇄</span>
              <div style="flex:1;padding:10px 8px;border-radius:9px;background:var(--ml-color-surface);border:1.5px solid var(--ml-color-accent);text-align:center;font-family:var(--ml-font-mono);font-size:10.5px;font-weight:700;color:var(--ml-color-accent);">v2</div>
            </div>`
        };

      case "drop-intent":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:196px;height:106px;border-radius:12px;border:1.5px dashed var(--ml-color-accent);background:var(--ml-color-accent-soft);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;">
              <div style="padding:4px 9px;border-radius:7px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border-strong);font-size:10px;font-weight:600;box-shadow:var(--ml-elevation-sm);">design-pack.zip</div>
              <span style="font-size:10px;color:var(--ml-color-accent);font-weight:600;">Drop to queue</span>
            </div>`
        };

      case "progress-continuity":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:198px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:flex;justify-content:space-between;font-family:var(--ml-font-mono);font-size:10.5px;">
                <span style="color:var(--ml-color-text);font-weight:600;">Uploading</span>
                <span style="color:var(--ml-color-accent);font-weight:600;">78%</span>
              </div>
              <div style="height:8px;border-radius:99px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);overflow:hidden;">
                <div style="width:78%;height:100%;border-radius:99px;background:linear-gradient(90deg,#2257f2,#5e8bff);"></div>
              </div>
              <div style="font-size:9.5px;color:var(--ml-color-text-muted);font-family:var(--ml-font-mono);">smoothed velocity · 0 jumps</div>
            </div>`
        };

      case "queue-reconciliation":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:198px;display:flex;flex-direction:column;gap:5px;">
              <div style="padding:5px 8px;border-radius:7px;background:var(--ml-color-success-soft);color:var(--ml-color-success);font-size:10px;display:flex;justify-content:space-between;"><span>hero.webp</span><span>✓ done</span></div>
              <div style="padding:6px 8px;border-radius:7px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border-strong);font-size:10px;display:flex;justify-content:space-between;"><span>kit.fig</span><span style="color:var(--ml-color-accent);font-family:var(--ml-font-mono);">↑ 62%</span></div>
              <div style="padding:6px 8px;border-radius:7px;background:var(--ml-color-bg);border:1px solid var(--ml-color-border);font-size:10px;color:var(--ml-color-text-muted);display:flex;justify-content:space-between;"><span>spec.pdf</span><span>queued</span></div>
            </div>`
        };

      case "product-media-swap":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <div style="width:54px;height:66px;border-radius:9px;background:#dce4dc;border:1.5px solid #7c947e;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;color:#2f4432;">Sage</div>
                <span style="font-size:12px;color:var(--ml-color-text-muted);">→</span>
                <div style="width:54px;height:66px;border-radius:9px;background:#ece6d8;border:1px solid var(--ml-color-border-strong);display:flex;align-items:center;justify-content:center;font-size:10px;color:#5a4d3a;">Sand</div>
              </div>
              <div style="display:flex;gap:6px;"><span style="width:10px;height:10px;border-radius:50%;background:#7c947e;box-shadow:0 0 0 2px var(--ml-color-text);"></span><span style="width:10px;height:10px;border-radius:50%;background:#d8cbb8;"></span><span style="width:10px;height:10px;border-radius:50%;background:#1e222b;"></span></div>
            </div>`
        };

      case "cart-spatial-handoff":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="26" y="96" width="66" height="28" rx="14" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)"/>
              <text x="59" y="114" text-anchor="middle" font-size="10.5" fill="var(--ml-color-text)">+ Bag</text>
              <path d="M62 92 C78 36, 134 28, 166 44" stroke="var(--ml-color-accent)" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>
              <circle cx="116" cy="40" r="6" fill="var(--ml-color-accent)"/>
              <rect x="150" y="34" width="44" height="30" rx="9" fill="var(--ml-p-ink-900)"/>
              <text x="172" y="53" text-anchor="middle" font-size="11" font-family="monospace" fill="#fff">+1</text>
            </svg>`
        };

      case "variant-availability":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="display:flex;flex-direction:column;align-items:center;gap:10px;">
              <div style="display:flex;gap:6px;">
                <span style="padding:6px 10px;border-radius:7px;border:1px solid var(--ml-color-border);font-size:11px;color:var(--ml-color-text-secondary);">S</span>
                <span style="padding:6px 10px;border-radius:7px;background:var(--ml-color-text);color:var(--ml-color-surface);font-size:11px;font-weight:600;">M</span>
                <span style="padding:6px 10px;border-radius:7px;border:1px dashed var(--ml-color-border-strong);font-size:11px;color:var(--ml-color-text-muted);text-decoration:line-through;opacity:0.55;">L</span>
                <span style="padding:6px 10px;border-radius:7px;border:1px solid var(--ml-color-border);font-size:11px;color:var(--ml-color-text-secondary);">XL</span>
              </div>
              <div style="font-size:10px;color:var(--ml-color-text-muted);">Disabled stock state handoff</div>
            </div>`
        };

      case "selection-mode-transition":
        return {
          surface: "hf-surface-plinth",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:8px;">
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">
                <div style="height:36px;border-radius:7px;background:var(--ml-color-surface);border:1.5px solid var(--ml-color-accent);padding:4px;"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--ml-color-accent);"></span></div>
                <div style="height:36px;border-radius:7px;background:var(--ml-color-surface);border:1.5px solid var(--ml-color-accent);padding:4px;"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;background:var(--ml-color-accent);"></span></div>
                <div style="height:36px;border-radius:7px;background:var(--ml-color-surface);border:1px solid var(--ml-color-border);padding:4px;"><span style="display:inline-block;width:11px;height:11px;border-radius:3px;border:1px solid var(--ml-color-border-strong);"></span></div>
              </div>
              <div class="cv-pill-dark" style="width:100%;justify-content:space-between;padding:5px 10px;font-size:10px;"><span>2 selected</span><span style="color:#7aa0ff;">Archive</span></div>
            </div>`
        };

      case "selection-range-feedback":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:196px;display:flex;flex-direction:column;gap:4px;">
              <div style="padding:5px 8px;border-radius:6px;font-size:10px;color:var(--ml-color-text-muted);">01 · button.css</div>
              <div style="padding:5px 8px;border-radius:6px;background:var(--ml-color-accent-soft);border:1px solid var(--ml-color-accent);font-size:10px;font-weight:600;display:flex;justify-content:space-between;"><span>02 · slider.css</span><span style="color:var(--ml-color-accent);">⇧</span></div>
              <div style="padding:5px 8px;border-radius:6px;background:var(--ml-color-accent-soft);font-size:10px;font-weight:600;display:flex;justify-content:space-between;"><span>03 · tabs.css</span><span style="color:var(--ml-color-accent);">3 项</span></div>
            </div>`
        };

      case "partial-batch-reconciliation":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:198px;display:flex;flex-direction:column;gap:7px;">
              <div style="display:flex;gap:6px;">
                <span style="flex:1;padding:6px 8px;border-radius:7px;background:var(--ml-color-success-soft);color:var(--ml-color-success);font-size:10px;font-weight:600;text-align:center;">✓ 2 成功</span>
                <span style="flex:1;padding:6px 8px;border-radius:7px;background:var(--ml-color-error-soft);color:var(--ml-color-error);font-size:10px;font-weight:600;text-align:center;">! 1 失败</span>
              </div>
              <div style="display:flex;justify-content:flex-end;gap:6px;font-size:10px;">
                <span style="padding:3px 8px;border-radius:6px;border:1px solid var(--ml-color-border);">撤回</span>
                <span style="padding:3px 8px;border-radius:6px;background:var(--ml-color-text);color:var(--ml-color-surface);">重试失败项</span>
              </div>
            </div>`
        };

      case "viewport-restoration":
        return {
          surface: "hf-surface-dot",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="48" y="18" width="124" height="120" rx="11" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)"/>
              <line x1="158" y1="30" x2="158" y2="126" stroke="var(--ml-color-border)" stroke-width="3" stroke-linecap="round"/>
              <line x1="158" y1="68" x2="158" y2="96" stroke="var(--ml-color-accent)" stroke-width="3.5" stroke-linecap="round"/>
              <rect x="62" y="68" width="84" height="28" rx="6" fill="var(--ml-color-accent-soft)" stroke="var(--ml-color-accent)"/>
              <text x="104" y="85" text-anchor="middle" font-size="10" font-family="monospace" fill="var(--ml-color-accent)">y: 420px</text>
            </svg>`
        };

      case "sidebar-rail-morph":
        return {
          surface: "hf-surface-plinth",
          html: `
            <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
              <rect x="28" y="24" width="164" height="108" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)"/>
              <rect x="34" y="30" width="38" height="96" rx="8" fill="var(--ml-color-bg)" stroke="var(--ml-color-accent)" stroke-width="1.3"/>
              <circle cx="53" cy="52" r="5" fill="var(--ml-color-accent)"/>
              <circle cx="53" cy="72" r="4" fill="var(--ml-color-border-strong)"/>
              <circle cx="53" cy="92" r="4" fill="var(--ml-color-border-strong)"/>
              <path d="M96 78 H78 M84 73 L78 78 L84 83" stroke="var(--ml-color-accent)" stroke-width="1.6" stroke-linecap="round"/>
              <rect x="108" y="42" width="68" height="72" rx="8" fill="var(--ml-color-surface-subtle)"/>
            </svg>`
        };

      case "sticky-section-handoff":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:194px;border-radius:10px;border:1px solid var(--ml-color-border-strong);overflow:hidden;background:var(--ml-color-bg);">
              <div style="padding:5px 10px;background:var(--ml-color-surface);border-bottom:1px solid var(--ml-color-border);font-size:10px;font-weight:650;color:var(--ml-color-text-muted);transform:translateY(-2px);">01 · Controls ↑</div>
              <div style="padding:6px 10px;background:var(--ml-color-accent-soft);border-bottom:1px solid var(--ml-color-accent);font-size:10.5px;font-weight:650;color:var(--ml-color-accent);">02 · AI Interface (pinned)</div>
              <div style="padding:10px;display:flex;flex-direction:column;gap:5px;">
                <div style="height:6px;width:80%;border-radius:3px;background:var(--ml-color-border-strong);"></div>
                <div style="height:6px;width:60%;border-radius:3px;background:var(--ml-color-border);"></div>
              </div>
            </div>`
        };

      case "tree-branch-disclosure":
        return {
          surface: "hf-surface-canvas",
          html: `
            <div style="width:194px;font-family:var(--ml-font-mono);font-size:10.5px;display:flex;flex-direction:column;gap:5px;text-align:left;">
              <div style="font-weight:650;color:var(--ml-color-text);">▾ motion-lab/</div>
              <div style="margin-left:10px;padding-left:10px;border-left:1.5px solid var(--ml-color-accent);display:flex;flex-direction:column;gap:4px;">
                <div style="color:var(--ml-color-accent);font-weight:600;">▾ components/</div>
                <div style="margin-left:10px;color:var(--ml-color-text-secondary);">luma-control.js</div>
                <div style="margin-left:10px;color:var(--ml-color-text-secondary);">dynamic-status.js</div>
              </div>
            </div>`
        };
    }

    // Category-differentiated & hash-varied covers so no two adjacent cards look duplicated
    let hash = 0;
    for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) | 0;
    const variant = Math.abs(hash) % 3;

    if (cat === "Scroll Motion") {
      return {
        surface: variant === 0 ? "hf-surface-dot" : "hf-surface-plinth",
        html: `
          <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
            <rect x="44" y="22" width="132" height="112" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)"/>
            <rect x="44" y="22" width="${56 + variant * 28}" height="4" rx="2" fill="var(--ml-color-accent)"/>
            <rect x="58" y="40" width="104" height="24" rx="6" fill="var(--ml-color-bg)" stroke="var(--ml-color-border)"/>
            <rect x="58" y="72" width="104" height="24" rx="6" fill="var(--ml-color-bg)" stroke="var(--ml-color-border)"/>
            <rect x="58" y="104" width="76" height="14" rx="4" fill="var(--ml-color-surface-subtle)"/>
          </svg>`
      };
    }

    if (cat === "Navigation") {
      return {
        surface: variant === 1 ? "hf-surface-canvas" : "hf-surface-plinth",
        html: `
          <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
            <rect x="28" y="48" width="164" height="60" rx="12" fill="var(--ml-color-surface)" stroke="var(--ml-color-border-strong)"/>
            <rect x="${38 + variant * 48}" y="58" width="48" height="40" rx="8" fill="var(--ml-color-accent-soft)" stroke="var(--ml-color-accent)"/>
            <circle cx="62" cy="78" r="5" fill="var(--ml-color-text)" opacity="${variant === 0 ? 1 : 0.35}"/>
            <circle cx="110" cy="78" r="5" fill="var(--ml-color-text)" opacity="${variant === 1 ? 1 : 0.35}"/>
            <circle cx="158" cy="78" r="5" fill="var(--ml-color-text)" opacity="${variant === 2 ? 1 : 0.35}"/>
          </svg>`
      };
    }

    if (cat === "Surfaces") {
      return {
        surface: variant === 2 ? "hf-surface-obsidian" : "hf-surface-plinth",
        html: `
          <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
            <rect x="38" y="28" width="144" height="100" rx="14" fill="${variant === 2 ? "#1c212c" : "var(--ml-color-surface)"}" stroke="${variant === 2 ? "rgba(255,255,255,0.16)" : "var(--ml-color-border-strong)"}" stroke-width="1.2"/>
            <rect x="54" y="46" width="${68 + variant * 14}" height="10" rx="5" fill="${variant === 2 ? "#f3f4f6" : "var(--ml-color-text)"}" opacity="0.78"/>
            <rect x="54" y="68" width="112" height="40" rx="8" fill="${variant === 2 ? "rgba(94,139,255,0.16)" : "var(--ml-color-bg)"}" stroke="${variant === 2 ? "#5e8bff" : "var(--ml-color-border)"}"/>
          </svg>`
      };
    }

    const curves = [
      "M24 122 C74 122, 76 34, 196 34",
      "M24 122 C60 122, 68 20, 114 28 C144 34, 152 46, 196 38",
      "M24 122 C90 122, 118 34, 196 34"
    ];
    const dots = [[86, 70], [110, 28], [134, 62]];
    const [dx, dy] = dots[variant];
    return {
      surface: variant === 1 ? "hf-surface-obsidian" : "hf-surface-dot",
      html: `
        <svg class="cv-motion-svg" viewBox="0 0 220 156" fill="none">
          <line x1="24" y1="122" x2="196" y2="122" stroke="${variant === 1 ? "rgba(255,255,255,0.2)" : "var(--ml-color-border-strong)"}" stroke-width="1"/>
          <line x1="24" y1="34" x2="196" y2="34" stroke="${variant === 1 ? "rgba(255,255,255,0.14)" : "var(--ml-color-border)"}" stroke-width="1" stroke-dasharray="3 3"/>
          <path d="${curves[variant]}" stroke="${variant === 1 ? "#5e8bff" : "var(--ml-color-accent)"}" stroke-width="2.6" stroke-linecap="round"/>
          <circle class="cv-motion-dot" cx="${dx}" cy="${dy}" r="5.5" fill="${variant === 1 ? "#fff" : "var(--ml-color-surface)"}" stroke="${variant === 1 ? "#5e8bff" : "var(--ml-color-accent)"}" stroke-width="2.5"/>
        </svg>`
    };
  }

  function wireInteractiveCovers(root) {
    // Allow direct tactile drag on Luma Control lightweight gallery covers without hijacking navigation
    root.querySelectorAll("[data-cv-luma-track]").forEach((track) => {
      if (track.dataset.wired) return;
      track.dataset.wired = "1";
      const card = track.closest(".hf-cover-scene");
      const fill = card.querySelector("[data-cv-luma-fill]");
      const valEl = card.querySelector("[data-cv-luma-val]");
      let dragging = false;
      const update = (clientX) => {
        const rect = track.getBoundingClientRect();
        const pct = Math.max(8, Math.min(100, Math.round(((clientX - rect.left) / rect.width) * 100)));
        fill.style.width = pct + "%";
        valEl.textContent = pct + "%";
      };
      track.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        dragging = true;
        track.setPointerCapture?.(e.pointerId);
        update(e.clientX);
      });
      track.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        update(e.clientX);
      });
      const stop = () => { dragging = false; };
      track.addEventListener("pointerup", stop);
      track.addEventListener("pointercancel", stop);
    });
  }

  function renderGalleryItemHtml(item, opts) {
    const o = opts || {};
    const kind = o.kind || "component";
    const compactMobile = Boolean(o.compactMobile);
    const esc = window.MotionLabHiFi.esc;
    const href = kind === "component"
      ? window.MotionLabHiFi.getComponentHref(item.id, compactMobile)
      : window.MotionLabHiFi.getStudyHref(item.id);
    const bmKey = `${kind}:${item.id}`;
    const saved = window.MotionLabHiFi.isBookmarked(bmKey);
    const cover = kind === "component" ? getCompCoverSpec(item.id) : getStudyCoverSpec(item);
    const desc = kind === "component"
      ? (COMP_ZH_SUBTITLE[item.id] || item.tagline || "")
      : (STUDY_ZH_SUBTITLE[item.id] || item.tagline || "");

    return `
      <article class="hf-item" id="${esc(item.id)}" data-item-id="${esc(item.id)}" data-item-kind="${esc(kind)}">
        <div class="hf-cover ${cover.surface}">
          <a class="hf-cover-link" href="${esc(href)}" aria-label="查看 ${esc(item.title)} 详情"></a>
          <div class="hf-cover-scene${cover.interactive && !compactMobile ? " is-interactive" : ""}">
            ${cover.html}
          </div>
          ${compactMobile ? "" : `
          <div class="hf-cover-actions${saved ? " has-saved" : ""}">
            <button type="button" class="hf-quick-btn" data-hf-bookmark="${esc(bmKey)}" aria-pressed="${saved}" aria-label="${saved ? "取消收藏" : "收藏"} ${esc(item.title)}">${saved ? "★" : "☆"}</button>
            <a class="hf-quick-btn" href="${esc(href)}" aria-label="打开 ${esc(item.title)}">详情 ↗</a>
          </div>`}
        </div>
        <div class="hf-meta">
          <div class="hf-meta-top">
            <a class="hf-item-title" href="${esc(href)}">${esc(item.title)}</a>
            ${compactMobile ? "" : `<span class="hf-item-cat">${esc(item.category)}</span>`}
          </div>
          ${compactMobile ? "" : `<p class="hf-item-desc">${esc(desc)}</p>`}
        </div>
      </article>
    `;
  }

  function bindBookmarkDelegates(container) {
    if (!container || container.dataset.bmBound) return;
    container.dataset.bmBound = "1";
    container.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hf-bookmark]");
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const key = btn.dataset.hfBookmark;
      const nowSaved = window.MotionLabHiFi.toggleBookmark(key);
      btn.setAttribute("aria-pressed", String(nowSaved));
      btn.textContent = nowSaved ? "★" : "☆";
      btn.closest(".hf-cover-actions")?.classList.toggle("has-saved", nowSaved);
      window.MotionLabHiFi.showToast(nowSaved ? "已加入本地收藏" : "已取消收藏");
    });
  }

  window.MotionLabCovers = {
    COMP_CURATED_ORDER,
    STUDY_CURATED_ORDER,
    COMP_ZH_SUBTITLE,
    STUDY_ZH_SUBTITLE,
    getCompCoverSpec,
    getStudyCoverSpec,
    renderGalleryItemHtml,
    wireInteractiveCovers,
    bindBookmarkDelegates
  };
})();
