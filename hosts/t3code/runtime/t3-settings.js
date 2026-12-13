// Obsidian Prism for T3 Code — Full Multi-Tab Studio Control Center (Shadow DOM, zero innerHTML).
(function initT3PrismSettings(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};

  const PANEL_CSS = `
    :host { all: initial; font-family: "Google Sans Flex", "Google Sans", Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
    .backdrop {
      position: fixed; inset: 0; z-index: 2147483645;
      background: rgba(9, 9, 11, 0.52); backdrop-filter: blur(10px);
      display: flex; align-items: center; justify-content: center;
    }
    .shell {
      width: min(680px, calc(100vw - 32px)); height: min(560px, calc(100vh - 48px));
      border-radius: 16px; overflow: hidden; display: flex;
      color-scheme: dark;
      background: #131419; color: #f2f2f5;
      border: 1px solid rgba(218, 228, 255, 0.14);
      box-shadow: 0 28px 70px -12px rgba(0, 0, 0, 0.70), inset 0 1px 0 rgba(255, 255, 255, 0.10);
    }
    .shell.light {
      color-scheme: light;
      background: #f8fafd; color: #0f172a; border-color: rgba(15, 23, 42, 0.14);
      box-shadow: 0 24px 54px -16px rgba(15, 23, 42, 0.24), inset 0 1px 0 #ffffff;
    }
    .nav {
      width: 176px; flex-shrink: 0; padding: 16px 10px;
      background: rgba(0, 0, 0, 0.22); border-right: 1px solid rgba(148, 163, 184, 0.14);
      display: flex; flex-direction: column; gap: 4px;
    }
    .shell.light .nav { background: #e8eef6; border-right-color: rgba(15, 23, 42, 0.10); }
    .brand { padding: 4px 10px 12px; font-weight: 700; font-size: 14px; display: flex; flex-direction: column; gap: 2px; }
    .ver { font-size: 10.5px; opacity: 0.6; font-weight: 500; }
    .nav-btn {
      appearance: none; border: 0; background: transparent; color: inherit; opacity: 0.74;
      text-align: left; padding: 8px 10px; border-radius: 9px; font-size: 12.5px; font-weight: 500; cursor: pointer;
    }
    .nav-btn:hover { opacity: 1; background: rgba(148, 163, 184, 0.12); }
    .nav-btn[data-active="1"] { opacity: 1; background: rgba(37, 99, 235, 0.18); color: #669df6; font-weight: 600; }
    .shell.light .nav-btn[data-active="1"] { background: #ffffff; color: #2563eb; box-shadow: 0 1px 4px rgba(15, 23, 42, 0.10); }
    .body { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    .head {
      padding: 14px 18px; border-bottom: 1px solid rgba(148, 163, 184, 0.14);
      display: flex; align-items: center; justify-content: space-between;
    }
    .head-title { font-size: 14.5px; font-weight: 700; }
    .close {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.28); background: transparent;
      color: inherit; width: 28px; height: 28px; border-radius: 8px; cursor: pointer; font-size: 15px;
    }
    .pane {
      flex: 1; overflow-y: auto; padding: 16px 18px; display: flex; flex-direction: column; gap: 11px;
      scrollbar-width: thin; scrollbar-color: rgba(148, 163, 184, 0.32) transparent;
    }
    .sec { font-size: 11px; font-weight: 700; letter-spacing: 0.04em; opacity: 0.58; margin-top: 4px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .chip {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.24); background: rgba(148, 163, 184, 0.08);
      color: inherit; padding: 8px 10px; border-radius: 10px; cursor: pointer;
      display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 500;
    }
    .chip[data-active="1"] { border-color: #2563eb; background: rgba(37, 99, 235, 0.16); }
    .dot { width: 10px; height: 10px; border-radius: 999px; flex-shrink: 0; }
    .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 2px 0; font-size: 12.5px; }
    select, input[type="range"] {
      color-scheme: dark;
      background: #1c1e28; color: #f2f2f5;
      border: 1px solid rgba(218, 228, 255, 0.20); border-radius: 8px; padding: 5px 9px; font-size: 12px;
    }
    select option {
      background: #181a24; color: #f2f2f5;
    }
    .shell.light select, .shell.light input[type="range"] {
      color-scheme: light;
      background: #ffffff; color: #0f172a; border-color: rgba(15, 23, 42, 0.18);
    }
    .shell.light select option {
      background: #ffffff; color: #0f172a;
    }
    textarea {
      width: 100%; box-sizing: border-box; min-height: 92px; border-radius: 10px; padding: 8px 10px;
      background: rgba(148, 163, 184, 0.09); color: inherit; border: 1px solid rgba(148, 163, 184, 0.26);
      font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; resize: vertical;
    }
    .toggle {
      appearance: none; width: 36px; height: 20px; border-radius: 999px; cursor: pointer;
      background: rgba(148, 163, 184, 0.30); position: relative; border: 0; transition: background 0.18s;
    }
    .toggle[data-on="1"] { background: #2563eb; }
    .toggle::after {
      content: ""; position: absolute; top: 2px; left: 2px; width: 16px; height: 16px;
      border-radius: 999px; background: #fff; transition: transform 0.18s;
    }
    .toggle[data-on="1"]::after { transform: translateX(16px); }
    .info-box {
      padding: 10px 12px; border-radius: 10px; font-size: 12px; line-height: 1.5;
      background: rgba(148, 163, 184, 0.10); border: 1px solid rgba(148, 163, 184, 0.20);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .btn {
      appearance: none; border: 1px solid rgba(37, 99, 235, 0.35); background: #2563eb;
      color: #ffffff; padding: 5px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer;
    }
    .btn.ghost { background: transparent; color: inherit; border-color: rgba(148, 163, 184, 0.32); }
  `;

  const TABS = [
    { id: 'appearance', label: '外观与材质' },
    { id: 'optics', label: '壁纸与光影' },
    { id: 'mascot', label: '桌宠与羁绊' },
    { id: 'models', label: '模型与推理' },
    { id: 'ai', label: 'AI 与系统' },
  ];

  let modalHost = null;
  let ensureTimer = null;
  let onKeyDown = null;

  function createCrystalSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    const poly = document.createElementNS(ns, 'polygon');
    poly.setAttribute('points', '12 2 20 9 12 22 4 9 12 2');
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', '4');
    line.setAttribute('y1', '9');
    line.setAttribute('x2', '20');
    line.setAttribute('y2', '9');
    svg.appendChild(poly);
    svg.appendChild(line);
    return svg;
  }

  function closePanel() {
    if (modalHost && modalHost.parentNode) modalHost.parentNode.removeChild(modalHost);
    modalHost = null;
  }

  function openPanel(initialTab = 'appearance') {
    if (modalHost) { closePanel(); return; }
    let activeTab = initialTab;
    modalHost = document.createElement('div');
    modalHost.id = 't3-prism-settings-host';
    const shadow = modalHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = PANEL_CSS;
    shadow.appendChild(style);

    const backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) closePanel(); });

    const shell = document.createElement('div');
    shell.className = runtime.isDark() ? 'shell' : 'shell light';

    const nav = document.createElement('div');
    nav.className = 'nav';
    const brand = document.createElement('div');
    brand.className = 'brand';
    const b1 = document.createElement('span');
    b1.textContent = 'Obsidian Prism';
    const b2 = document.createElement('span');
    b2.className = 'ver';
    b2.textContent = `T3 Code 完整版 v${runtime.version || '1.0.9'}`;
    brand.appendChild(b1);
    brand.appendChild(b2);
    nav.appendChild(brand);

    const body = document.createElement('div');
    body.className = 'body';
    const head = document.createElement('div');
    head.className = 'head';
    const headTitle = document.createElement('span');
    headTitle.className = 'head-title';
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closePanel);
    head.appendChild(headTitle);
    head.appendChild(closeBtn);
    const pane = document.createElement('div');
    pane.className = 'pane';
    body.appendChild(head);
    body.appendChild(pane);

    const renderTab = () => {
      const cfg = runtime.getConfig();
      const tabObj = TABS.find((t) => t.id === activeTab) || TABS[0];
      headTitle.textContent = tabObj.label;
      for (const b of nav.querySelectorAll('.nav-btn')) {
        b.setAttribute('data-active', b.getAttribute('data-tab') === activeTab ? '1' : '0');
      }
      const frag = document.createDocumentFragment();

      const addSec = (t) => { const s = document.createElement('div'); s.className = 'sec'; s.textContent = t; frag.appendChild(s); };
      const addToggle = (label, key) => {
        const r = document.createElement('div'); r.className = 'row';
        const s = document.createElement('span'); s.textContent = label;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'toggle';
        b.setAttribute('data-on', cfg[key] === false ? '0' : '1');
        b.addEventListener('click', () => {
          const next = b.getAttribute('data-on') !== '1';
          b.setAttribute('data-on', next ? '1' : '0');
          void runtime.saveConfigPatch({ [key]: next });
        });
        r.appendChild(s); r.appendChild(b); frag.appendChild(r);
      };
      const addSelect = (label, key, opts) => {
        const r = document.createElement('div'); r.className = 'row';
        const s = document.createElement('span'); s.textContent = label;
        const sel = document.createElement('select');
        for (const [val, txt] of opts) {
          const o = document.createElement('option'); o.value = val; o.textContent = txt;
          if (cfg[key] === val) o.selected = true;
          sel.appendChild(o);
        }
        sel.addEventListener('change', () => void runtime.saveConfigPatch({ [key]: sel.value }));
        r.appendChild(s); r.appendChild(sel); frag.appendChild(r);
      };
      const addRange = (label, key, min, max, unit = '%') => {
        const r = document.createElement('div'); r.className = 'row';
        const s = document.createElement('span'); s.textContent = `${label} (${cfg[key]}${unit})`;
        const inp = document.createElement('input'); inp.type = 'range'; inp.min = String(min); inp.max = String(max); inp.value = String(cfg[key]);
        inp.addEventListener('input', () => {
          const v = Number(inp.value);
          s.textContent = `${label} (${v}${unit})`;
          void runtime.saveConfigPatch({ [key]: v });
        });
        r.appendChild(s); r.appendChild(inp); frag.appendChild(r);
      };

      if (activeTab === 'appearance') {
        addSec('调色板');
        const grid = document.createElement('div'); grid.className = 'grid';
        for (const p of [
          { id: 'obsidian', label: '黑曜 Obsidian', color: '#2563eb' },
          { id: 'warm', label: '暖陶 Warm', color: '#d97757' },
          { id: 'host', label: '跟随宿主', color: '#64748b' },
        ]) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
          b.setAttribute('data-active', cfg.palette === p.id ? '1' : '0');
          const d = document.createElement('span'); d.className = 'dot'; d.style.background = p.color;
          const l = document.createElement('span'); l.textContent = p.label;
          b.appendChild(d); b.appendChild(l);
          b.addEventListener('click', () => {
            for (const x of grid.querySelectorAll('.chip')) x.setAttribute('data-active', '0');
            b.setAttribute('data-active', '1');
            void runtime.saveConfigPatch({ palette: p.id });
          });
          grid.appendChild(b);
        }
        frag.appendChild(grid);
        addSelect('明暗模式', 'themeOverride', [['auto', '跟随系统/T3'], ['dark', '暗色黑曜 Noir'], ['light', '亮色水晶 Crystal']]);
        addSelect('亮色预设', 'lightPreset', [['crystal', '日光水晶 Crystal'], ['alabaster', '暖白雪花石 Alabaster']]);
        addSelect('棱镜光边色相', 'accentTone', [['follow', '四色棱镜虹彩'], ['cobalt', '钴蓝 Cobalt'], ['iris', '鸢尾 Iris'], ['amber', '琥珀 Amber'], ['mono', '极简单色 Mono']]);
        addSelect('圆角风格', 'cornerStyle', [['sharp', '锐利 Sharp'], ['balanced', '平衡 Balanced'], ['soft', '柔和 Soft']]);
        addSelect('用户气泡样式', 'userBubbleStyle', [['classic', '经典 Crystal'], ['glass', '棱镜毛玻璃'], ['minimal', '极简左线']]);
        addSec('字体');
        addSelect('正文字体', 'chatFont', [['default', '默认'], ['google-sans', 'Google Sans'], ['inter', 'Inter'], ['serif', '衬线 Serif']]);
        addSelect('代码字体', 'codeFont', [['default', '默认'], ['jetbrains', 'JetBrains Mono'], ['cascadia', 'Cascadia Code'], ['fira', 'Fira Code']]);
        addSelect('界面字号', 'uiFontSize', [['compact', '紧凑'], ['default', '默认'], ['large', '大号']]);
      } else if (activeTab === 'optics') {
        addSec('实时动态壁纸');
        addSelect('动态着色器场景', 'wallpaperMode', [['off', '关闭'], ['aurora', '黑曜极光 Aurora'], ['prism-blinds', '棱镜百叶窗 Blinds'], ['nebula', '星云 Nebula']]);
        addRange('壁纸透明度', 'wallpaperOpacity', 5, 90, '%');
        addRange('壁纸模糊度', 'wallpaperBlur', 0, 40, 'px');
        addSec('光学特效与动效');
        addSelect('动效等级', 'motionLevel', [['ultra', 'Ultra (300Hz 弹簧)'], ['balanced', 'Balanced'], ['reduced', '减弱'], ['off', '关闭']]);
        addRange('环境光强度', 'ambientIntensity', 0, 100, '%');
        addToggle('300Hz GPU 棱镜光边', 'prismRim');
        addToggle('首页 WebGL2 字符涟漪海', 'homeRipple');
        addToggle('地平线光学光晕', 'ambientGlow');
        addToggle('首页 Studio 问候铭牌', 'homeStudio');
        addToggle('冬季飘雪粒子特效', 'holidaySnow');
        addToggle('顺滑弹簧光标 Smooth Caret', 'smoothCaret');
        addToggle('流式回复入场动效', 'streamChoreography');
      } else if (activeTab === 'mascot') {
        addSec('桌宠设置');
        addSelect('桌宠阵容', 'mascot', [['quad-minis', '四小只 Quad-Minis'], ['dual', '经典双宠 Dual'], ['clawd', 'Clawd'], ['cat', 'Cat'], ['off', '关闭']]);
        addToggle('点击抚摸羁绊系统', 'mascotBond');
        const bond = runtime.getBondInfo ? runtime.getBondInfo() : { hearts: 0, level: 1, title: '初遇棱镜' };
        const box = document.createElement('div'); box.className = 'info-box';
        const txt = document.createElement('span');
        txt.textContent = `当前羁绊：Lv.${bond.level} ${bond.title}（♥ ${bond.hearts}）`;
        const petBtn = document.createElement('button'); petBtn.type = 'button'; petBtn.className = 'btn';
        petBtn.textContent = '摸摸头 ♥';
        petBtn.addEventListener('click', () => {
          if (runtime.petMascot) runtime.petMascot();
          const b = runtime.getBondInfo ? runtime.getBondInfo() : bond;
          txt.textContent = `当前羁绊：Lv.${b.level} ${b.title}（♥ ${b.hearts}）`;
        });
        box.appendChild(txt); box.appendChild(petBtn); frag.appendChild(box);
      } else if (activeTab === 'models') {
        addSec('元素周期表模型选择器');
        addSelect('模型选择器模式', 'periodicPicker', [['2d', '2D 元素周期表'], ['3d', '3D 透视水晶键盘'], ['off', '关闭']]);
        const box = document.createElement('div'); box.className = 'info-box';
        const txt = document.createElement('span'); txt.textContent = '快捷键 Ctrl+Shift+M 或点输入框底栏 ⚛ 图标打开';
        const openBtn = document.createElement('button'); openBtn.type = 'button'; openBtn.className = 'btn';
        openBtn.textContent = '立即打开 ⚛';
        openBtn.addEventListener('click', () => { closePanel(); if (runtime.openPeriodicPicker) void runtime.openPeriodicPicker(); });
        box.appendChild(txt); box.appendChild(openBtn); frag.appendChild(box);
        addSec('推理强度与遥测');
        addToggle('输入框内联 Effort 滑条', 'effortSlider');
        addToggle('按模型记忆推理强度', 'effortMemory');
        addToggle('侧栏 512K 液态水位瓶', 'telemetryVial');
      } else if (activeTab === 'ai') {
        addSec('AI 增强模块（复用 Antigravity llm-profiles.json）');
        const llmBox = document.createElement('div'); llmBox.className = 'info-box';
        const llmTxt = document.createElement('span'); llmTxt.textContent = '正在检测 LLM 配置...';
        llmBox.appendChild(llmTxt); frag.appendChild(llmBox);
        runtime.rpc('ping').then((r) => {
          llmTxt.textContent = r && r.llm && r.llm.available
            ? `已直连 LLM Profile：${r.llm.name} (${r.llm.model}) · 守护 PID ${r.pid}`
            : `未检测到可用 LLM Profile（提示词增强将走本地模式）· PID ${r?.pid || '-'}`;
        }).catch(() => { llmTxt.textContent = '守护进程未响应'; });
        addToggle('思考折叠卡 AI 翻译按钮 (译)', 'thoughtTranslate');
        addToggle('提示词一键 AI 润色 (✦)', 'promptEnhancer');
        addToggle('上下文超限护盾 Context Guard', 'contextGuard');
        addRange('上下文预警阈值', 'compactThreshold', 40, 98, '%');
        addToggle('输入框按会话自动存草稿', 'composerDrafts');
        addToggle('光学右键菜单', 'contextMenu');
        addSec('自定义 CSS (~/.t3/obsidian-prism/custom.css)');
        addToggle('启用自定义 CSS', 'customCssEnabled');
        const ta = document.createElement('textarea');
        ta.placeholder = '/* 在此写入自定义 CSS，点击保存立即热生效 */';
        runtime.rpc('getCustomCss').then((r) => { if (r && typeof r.css === 'string') ta.value = r.css; }).catch(() => {});
        const saveRow = document.createElement('div'); saveRow.className = 'row';
        const hint = document.createElement('span'); hint.textContent = '支持任意 T3 Code 选择器覆写';
        const saveBtn = document.createElement('button'); saveBtn.type = 'button'; saveBtn.className = 'btn';
        saveBtn.textContent = '保存并生效';
        saveBtn.addEventListener('click', async () => {
          await runtime.rpc('saveCustomCss', { css: ta.value }).catch(() => {});
          if (runtime.refreshCustomCss) void runtime.refreshCustomCss();
          saveBtn.textContent = '已生效 ✓';
          setTimeout(() => { saveBtn.textContent = '保存并生效'; }, 1200);
        });
        saveRow.appendChild(hint); saveRow.appendChild(saveBtn);
        frag.appendChild(ta); frag.appendChild(saveRow);
      }

      pane.replaceChildren(frag);
    };

    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'nav-btn';
      b.setAttribute('data-tab', t.id);
      b.textContent = t.label;
      b.addEventListener('click', () => { activeTab = t.id; renderTab(); });
      nav.appendChild(b);
    }

    renderTab();
    shell.appendChild(nav);
    shell.appendChild(body);
    backdrop.appendChild(shell);
    shadow.appendChild(backdrop);
    document.body.appendChild(modalHost);
  }

  function ensureNavButton() {
    if (document.getElementById('t3-prism-nav-item')) return;
    const menu = document.querySelector(SEL.sidebarFooterMenu || '[data-sidebar="footer"] ul[data-sidebar="menu"]');
    if (!menu) return;
    const li = document.createElement('li');
    li.id = 't3-prism-nav-item';
    li.style.listStyle = 'none';
    li.style.flexShrink = '0';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 't3-prism-nav-btn';
    btn.title = 'Obsidian Prism 控制中心 (Ctrl+Shift+Alt+P)';
    btn.setAttribute('aria-label', 'Obsidian Prism 控制中心');
    btn.appendChild(createCrystalSvg());
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openPanel();
    });
    li.appendChild(btn);
    menu.appendChild(li);
  }

  function start() {
    ensureNavButton();
    if (!ensureTimer) ensureTimer = setInterval(ensureNavButton, 2000);
    if (!onKeyDown) {
      onKeyDown = (ev) => {
        if (ev.key === 'Escape' && modalHost) closePanel();
        if (ev.ctrlKey && ev.shiftKey && ev.altKey && ev.key.toLowerCase() === 'p') {
          ev.preventDefault();
          openPanel();
        }
      };
      document.addEventListener('keydown', onKeyDown);
    }
  }

  function teardown() {
    closePanel();
    if (ensureTimer) { clearInterval(ensureTimer); ensureTimer = null; }
    if (onKeyDown) { document.removeEventListener('keydown', onKeyDown); onKeyDown = null; }
    const nav = document.getElementById('t3-prism-nav-item');
    if (nav && nav.parentNode) nav.parentNode.removeChild(nav);
  }

  runtime.openSettings = openPanel;
  runtime.registerFeature({ start, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
