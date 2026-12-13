// Obsidian Prism for T3 Code — Periodic Table Model Picker (2D Bento & 3D Crystal Tilt, Shadow DOM, zero innerHTML).
(function initT3PeriodicPicker(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};

  const FAMILY_META = {
    antigravity: { sym: 'Ag', color: '#4285f4', label: 'Antigravity' },
    gemini: { sym: 'Ge', color: '#38bdf8', label: 'Gemini' },
    claude: { sym: 'Cl', color: '#d97757', label: 'Claude' },
    anthropic: { sym: 'Cl', color: '#d97757', label: 'Claude' },
    codex: { sym: 'Cx', color: '#10b981', label: 'Codex' },
    openai: { sym: 'Ox', color: '#10b981', label: 'OpenAI' },
    deepseek: { sym: 'Ds', color: '#6366f1', label: 'DeepSeek' },
    glm: { sym: 'Gl', color: '#a855f7', label: 'GLM' },
    zcode: { sym: 'Zc', color: '#a855f7', label: 'ZCode' },
    workbuddy: { sym: 'Wb', color: '#f59e0b', label: 'WorkBuddy' },
    muse: { sym: 'Mu', color: '#ec4899', label: 'Muse' },
    other: { sym: 'Ai', color: '#64748b', label: 'Other' },
  };

  const PICKER_CSS = `
    :host { all: initial; font-family: "Google Sans Flex", "Google Sans", Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
    .backdrop {
      position: fixed; inset: 0; z-index: 2147483646;
      background: rgba(8, 9, 14, 0.56); backdrop-filter: blur(12px);
      display: flex; align-items: center; justify-content: center; perspective: 1200px;
    }
    .deck {
      width: min(820px, calc(100vw - 40px)); max-height: min(620px, calc(100vh - 56px));
      border-radius: 18px; padding: 18px 20px; display: flex; flex-direction: column; gap: 12px;
      background: rgba(15, 16, 22, 0.94); color: #f2f2f5;
      border: 1px solid rgba(218, 228, 255, 0.14);
      box-shadow: 0 28px 70px -14px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.12);
      transition: transform 0.14s ease-out; transform-style: preserve-3d;
    }
    .deck.light {
      background: rgba(248, 250, 254, 0.96); color: #0f172a;
      border-color: rgba(15, 23, 42, 0.14);
      box-shadow: 0 28px 64px -16px rgba(15, 23, 42, 0.25), inset 0 1px 0 #ffffff;
    }
    .top { display: flex; align-items: center; gap: 10px; justify-content: space-between; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; }
    .badge { font-size: 10.5px; padding: 2px 7px; border-radius: 999px; background: rgba(66, 133, 244, 0.18); color: #669df6; font-weight: 600; }
    .search {
      flex: 1; max-width: 280px; padding: 6px 11px; border-radius: 9px; font-size: 12.5px;
      border: 1px solid rgba(148, 163, 184, 0.28); background: rgba(148, 163, 184, 0.10); color: inherit; outline: none;
    }
    .close {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.26); background: transparent;
      color: inherit; width: 28px; height: 28px; border-radius: 8px; cursor: pointer; font-size: 15px;
    }
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .tab {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(148, 163, 184, 0.08);
      color: inherit; padding: 4px 10px; border-radius: 999px; font-size: 11.5px; cursor: pointer; opacity: 0.78;
    }
    .tab[data-active="1"] { opacity: 1; border-color: #4285f4; background: rgba(66, 133, 244, 0.18); font-weight: 600; }
    .grid {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)); gap: 9px;
      overflow-y: auto; padding: 2px 4px 4px 2px; scrollbar-width: thin;
      scrollbar-color: rgba(148, 163, 184, 0.32) transparent;
    }
    .elem {
      position: relative; text-align: left; cursor: pointer; color: inherit;
      border-radius: 12px; padding: 10px 10px 9px;
      border: 1px solid rgba(148, 163, 184, 0.22);
      background: linear-gradient(155deg, rgba(255, 255, 255, 0.06), rgba(255, 255, 255, 0.015));
      display: flex; flex-direction: column; gap: 4px;
      transition: transform 0.18s cubic-bezier(0.34, 1.4, 0.64, 1), border-color 0.16s ease, box-shadow 0.18s ease;
    }
    .deck.light .elem { background: #ffffff; border-color: rgba(15, 23, 42, 0.12); }
    .elem:hover { transform: translateY(-2px) scale(1.02); border-color: var(--el-col, #4285f4); box-shadow: 0 8px 20px -8px var(--el-col, #4285f4); }
    .elem-head { display: flex; justify-content: space-between; align-items: center; font-size: 10px; opacity: 0.68; }
    .elem-sym { font-size: 21px; font-weight: 800; letter-spacing: -0.03em; color: var(--el-col, #669df6); line-height: 1.1; }
    .elem-name { font-size: 11.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .elem-sub { font-size: 10px; opacity: 0.62; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .foot { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; opacity: 0.72; padding-top: 4px; border-top: 1px solid rgba(148, 163, 184, 0.16); }
    .eff-row { display: flex; gap: 4px; }
    .eff-btn {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.26); background: transparent;
      color: inherit; padding: 3px 9px; border-radius: 999px; font-size: 11px; cursor: pointer;
    }
    .eff-btn:hover { border-color: #4285f4; color: #669df6; }
  `;

  let modalHost = null;
  let cachedModels = [];
  let ensureTimer = null;
  let onKeyDown = null;

  function familyFor(m) {
    const key = `${m.provider || ''} ${m.id || ''} ${m.name || ''}`.toLowerCase();
    for (const [k, meta] of Object.entries(FAMILY_META)) {
      if (k !== 'other' && key.includes(k)) return { key: k, ...meta };
    }
    return { key: 'other', ...FAMILY_META.other };
  }

  function formatCtx(n) {
    const v = Number(n) || 0;
    if (!v) return '';
    if (v >= 1000000) return `${Math.round(v / 1000000)}M`;
    if (v >= 1000) return `${Math.round(v / 1000)}K`;
    return String(v);
  }

  async function selectModelInT3(modelObj) {
    closePicker();
    const trigger = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    if (!trigger) return;
    if (trigger.getAttribute('aria-expanded') !== 'true') trigger.click();
    await new Promise((r) => setTimeout(r, 240));
    const input = document.querySelector('[data-slot="combobox-input"]');
    if (input) {
      input.focus();
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      if (setter) setter.call(input, modelObj.name);
      else input.value = modelObj.name;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 220));
    }
    const opts = Array.from(document.querySelectorAll('[role="option"][data-slot="combobox-item"]'));
    const needle = modelObj.name.toLowerCase();
    const match = opts.find((o) => (o.textContent || '').toLowerCase().includes(needle)) || opts[0];
    if (match) match.click();
  }

  function closePicker() {
    if (modalHost && modalHost.parentNode) modalHost.parentNode.removeChild(modalHost);
    modalHost = null;
  }

  async function loadModels() {
    try {
      const res = await runtime.rpc('getModels');
      if (res && Array.isArray(res.models) && res.models.length > 0) {
        cachedModels = res.models;
        return cachedModels;
      }
    } catch {}
    if (!cachedModels.length) {
      const trigger = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
      const label = trigger ? (trigger.getAttribute('aria-label') || trigger.textContent || 'Current Model').split(',')[0].trim() : 'Current Model';
      cachedModels = [{ id: label, name: label, provider: 'antigravity', contextWindow: 1000000 }];
    }
    return cachedModels;
  }

  async function openPicker() {
    if (modalHost) { closePicker(); return; }
    const cfg = runtime.getConfig();
    if (cfg.periodicPicker === 'off') return;
    const models = await loadModels();
    const is3d = cfg.periodicPicker === '3d';

    modalHost = document.createElement('div');
    modalHost.id = 't3-prism-periodic-host';
    const shadow = modalHost.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = PICKER_CSS;
    shadow.appendChild(style);

    const backdrop = document.createElement('div');
    backdrop.className = 'backdrop';
    backdrop.addEventListener('click', (ev) => { if (ev.target === backdrop) closePicker(); });

    const deck = document.createElement('div');
    deck.className = runtime.isDark() ? 'deck' : 'deck light';

    if (is3d) {
      backdrop.addEventListener('pointermove', (ev) => {
        const r = deck.getBoundingClientRect();
        const nx = ((ev.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
        const ny = ((ev.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
        deck.style.transform = `rotateY(${(nx * 5).toFixed(2)}deg) rotateX(${(-ny * 4).toFixed(2)}deg)`;
      });
    }

    const top = document.createElement('div');
    top.className = 'top';
    const brand = document.createElement('div');
    brand.className = 'brand';
    const bTxt = document.createElement('span');
    bTxt.textContent = '元素周期表模型控制台';
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = is3d ? '3D Crystal' : '2D Periodic';
    brand.appendChild(bTxt);
    brand.appendChild(badge);

    const search = document.createElement('input');
    search.className = 'search';
    search.placeholder = '搜索模型或提供方...';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'close';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closePicker);

    top.appendChild(brand);
    top.appendChild(search);
    top.appendChild(closeBtn);
    deck.appendChild(top);

    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    const grid = document.createElement('div');
    grid.className = 'grid';

    let activeFam = 'all';
    const famSet = new Set(['all']);
    for (const m of models) famSet.add(familyFor(m).key);

    const renderGrid = () => {
      const q = (search.value || '').trim().toLowerCase();
      const filtered = models.filter((m) => {
        const fam = familyFor(m);
        if (activeFam !== 'all' && fam.key !== activeFam) return false;
        if (!q) return true;
        return `${m.name} ${m.id} ${m.provider}`.toLowerCase().includes(q);
      });
      const frag = document.createDocumentFragment();
      filtered.forEach((m, idx) => {
        const fam = familyFor(m);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'elem';
        btn.style.setProperty('--el-col', fam.color);
        const h = document.createElement('div');
        h.className = 'elem-head';
        const num = document.createElement('span');
        num.textContent = String(idx + 1).padStart(2, '0');
        const ctx = document.createElement('span');
        ctx.textContent = formatCtx(m.contextWindow);
        h.appendChild(num);
        h.appendChild(ctx);
        const sym = document.createElement('div');
        sym.className = 'elem-sym';
        sym.textContent = fam.sym;
        const nm = document.createElement('div');
        nm.className = 'elem-name';
        nm.textContent = m.name;
        const sub = document.createElement('div');
        sub.className = 'elem-sub';
        sub.textContent = fam.label;
        btn.appendChild(h);
        btn.appendChild(sym);
        btn.appendChild(nm);
        btn.appendChild(sub);
        btn.addEventListener('click', () => void selectModelInT3(m));
        frag.appendChild(btn);
      });
      grid.replaceChildren(frag);
    };

    for (const fk of famSet) {
      const tb = document.createElement('button');
      tb.type = 'button';
      tb.className = 'tab';
      tb.setAttribute('data-active', fk === activeFam ? '1' : '0');
      tb.textContent = fk === 'all' ? `全部 (${models.length})` : (FAMILY_META[fk]?.label || fk);
      tb.addEventListener('click', () => {
        activeFam = fk;
        for (const el of tabs.querySelectorAll('.tab')) el.setAttribute('data-active', el === tb ? '1' : '0');
        renderGrid();
      });
      tabs.appendChild(tb);
    }
    search.addEventListener('input', renderGrid);
    renderGrid();

    deck.appendChild(tabs);
    deck.appendChild(grid);

    const foot = document.createElement('div');
    foot.className = 'foot';
    const hint = document.createElement('span');
    hint.textContent = '快捷键 Ctrl+Shift+M · 点击元素切换 T3 模型';
    const effRow = document.createElement('div');
    effRow.className = 'eff-row';
    for (const lvl of ['Low', 'Medium', 'High', 'Extra']) {
      const eb = document.createElement('button');
      eb.type = 'button';
      eb.className = 'eff-btn';
      eb.textContent = lvl;
      eb.addEventListener('click', () => {
        closePicker();
        const pillBtn = document.querySelector(`#t3-prism-effort-pill [data-level="${lvl}"]`);
        if (pillBtn) pillBtn.click();
      });
      effRow.appendChild(eb);
    }
    foot.appendChild(hint);
    foot.appendChild(effRow);
    deck.appendChild(foot);

    backdrop.appendChild(deck);
    shadow.appendChild(backdrop);
    document.body.appendChild(modalHost);
    search.focus();
  }

  function ensureTriggerButton() {
    const cfg = runtime.getConfig();
    const existing = document.getElementById('t3-prism-periodic-btn');
    if (cfg.enabled === false || cfg.periodicPicker === 'off') {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    const controls = document.querySelector(SEL.composerFooterControls || '[data-chat-composer-footer-controls="true"]');
    if (!controls) return;
    if (existing && existing.parentNode === controls) return;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    const btn = document.createElement('button');
    btn.id = 't3-prism-periodic-btn';
    btn.type = 'button';
    btn.className = 't3-prism-enhance-btn';
    btn.textContent = '⚛';
    btn.title = 'Obsidian Prism 元素周期表模型选择器 (Ctrl+Shift+M)';
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      void openPicker();
    });
    controls.insertBefore(btn, controls.firstChild);
  }

  function start() {
    ensureTriggerButton();
    if (!ensureTimer) ensureTimer = setInterval(ensureTriggerButton, 1800);
    if (!onKeyDown) {
      onKeyDown = (ev) => {
        if (ev.key === 'Escape' && modalHost) closePicker();
        if (ev.ctrlKey && ev.shiftKey && !ev.altKey && ev.key.toLowerCase() === 'm') {
          ev.preventDefault();
          void openPicker();
        }
      };
      document.addEventListener('keydown', onKeyDown);
    }
  }

  function updateConfig() { ensureTriggerButton(); }

  function teardown() {
    closePicker();
    if (ensureTimer) { clearInterval(ensureTimer); ensureTimer = null; }
    if (onKeyDown) { document.removeEventListener('keydown', onKeyDown); onKeyDown = null; }
    const btn = document.getElementById('t3-prism-periodic-btn');
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
  }

  runtime.openPeriodicPicker = openPicker;
  runtime.registerFeature({ start, updateConfig, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
