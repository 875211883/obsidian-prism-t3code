// Obsidian Prism for T3 Code — native feature modules (Effort Slider, Telemetry Vial, Prompt Enhancer, Context Menu).
(function initT3PrismFeatures(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};

  const EFFORT_LEVELS = [
    { id: 'Low', short: 'L', re: /\blow\b/i },
    { id: 'Medium', short: 'M', re: /\bmed(?:ium)?\b/i },
    { id: 'High', short: 'H', re: /\bhigh\b/i },
    { id: 'Extra', short: 'X', re: /\b(?:extra|max|xhigh)\b/i },
  ];

  let cfg = runtime.getConfig();
  let mountTimer = null;
  let usageTimer = null;
  let vialCtl = null;
  let lastUsage = { totalTokens: 0, cacheHitPct: 0, tokens5h: 0, tokens7d: 0, sessions: 0 };
  let speedObs = null;
  let lastChars = 0;
  let lastCharAt = 0;
  let currentTokPerSec = 0;
  let ctxMenuEl = null;
  let onContextMenu = null;
  let onDocClick = null;
  let switchingEffort = false;
  let optimisticEffort = '';
  let optimisticUntil = 0;

  function formatCompactTokens(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
    return String(Math.round(v));
  }

  function detectCurrentEffort() {
    const trigger = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    if (!trigger) return { model: '', effort: '' };
    const aria = String(trigger.getAttribute('aria-label') || trigger.textContent || '');
    const model = aria.split(',')[0].trim();
    for (const lvl of EFFORT_LEVELS) {
      if (lvl.re.test(aria)) return { model, effort: lvl.id };
    }
    return { model, effort: '' };
  }

  async function applyEffortLevel(targetLevel) {
    if (switchingEffort) return;
    const trigger = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    if (!trigger) return;
    switchingEffort = true;
    optimisticEffort = targetLevel;
    optimisticUntil = Date.now() + 1800;
    syncEffortPillState();
    const html = document.documentElement;
    const wasExpanded = trigger.getAttribute('aria-expanded') === 'true';
    if (!wasExpanded && html) html.setAttribute('data-t3-prism-silent-pick', '1');
    try {
      if (!wasExpanded) trigger.click();
      let group = null;
      for (let i = 0; i < 14; i++) {
        group = document.querySelector(SEL.thinkingRadioGroup || '[role="radiogroup"][aria-label*="Thinking" i]');
        if (group) break;
        await new Promise((r) => setTimeout(r, 30));
      }
      if (group) {
        const candidates = Array.from(group.querySelectorAll('[role="radio"], button, [data-slot="radio"]'));
        const lvlObj = EFFORT_LEVELS.find((l) => l.id === targetLevel);
        const match = candidates.find((el) => {
          const txt = `${el.textContent || ''} ${el.getAttribute('aria-label') || ''}`.trim();
          return lvlObj ? lvlObj.re.test(txt) : txt.toLowerCase().includes(targetLevel.toLowerCase());
        });
        if (match) match.click();
      }
      if (!wasExpanded) {
        await new Promise((r) => setTimeout(r, 40));
        for (let k = 0; k < 4 && trigger.getAttribute('aria-expanded') === 'true'; k++) {
          const pop = document.querySelector('[data-slot="popover-popup"]') || document.activeElement || document;
          const esc = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true });
          pop.dispatchEvent(esc);
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true }));
          const bd = document.querySelector('[data-slot="popover-backdrop"]');
          if (bd && trigger.getAttribute('aria-expanded') === 'true') {
            bd.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
            bd.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
            bd.click();
          }
          await new Promise((r) => setTimeout(r, 45));
        }
      }
      if (cfg.effortMemory) {
        const info = detectCurrentEffort();
        if (info.model) {
          const nextMap = { ...(cfg.effortByModel || {}), [info.model]: targetLevel };
          void runtime.saveConfigPatch({ effortByModel: nextMap });
        }
      }
    } finally {
      await new Promise((r) => setTimeout(r, 40));
      if (html) html.removeAttribute('data-t3-prism-silent-pick');
      switchingEffort = false;
      setTimeout(syncEffortPillState, 160);
    }
  }

  function syncEffortPillState() {
    const pill = document.getElementById('t3-prism-effort-pill');
    if (!pill) return;
    const info = detectCurrentEffort();
    const active = Date.now() < optimisticUntil && optimisticEffort ? optimisticEffort : info.effort;
    for (const btn of pill.querySelectorAll('.t3-prism-effort-btn')) {
      btn.setAttribute('data-active', btn.getAttribute('data-level') === active ? '1' : '0');
    }
  }

  function ensureEffortSlider() {
    const existing = document.getElementById('t3-prism-effort-pill');
    if (cfg.enabled === false || cfg.effortSlider === false) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    const controls = document.querySelector(SEL.composerFooterControls || '[data-chat-composer-footer-controls="true"]');
    const picker = controls && controls.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    if (!controls || !picker) return;
    if (!existing) {
      const pill = document.createElement('div');
      pill.id = 't3-prism-effort-pill';
      pill.className = 't3-prism-effort-pill';
      pill.title = 'Obsidian Prism Effort Slider';
      for (const lvl of EFFORT_LEVELS) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 't3-prism-effort-btn';
        b.setAttribute('data-level', lvl.id);
        b.textContent = lvl.short;
        b.title = `Thinking Level: ${lvl.id}`;
        b.addEventListener('click', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          void applyEffortLevel(lvl.id);
        });
        pill.appendChild(b);
      }
      controls.insertBefore(pill, picker);
    }
    syncEffortPillState();
  }

  function getComposerEditor() {
    return document.querySelector(SEL.composerEditor || '[data-testid="composer-editor"]');
  }

  function setComposerText(text) {
    const editor = getComposerEditor();
    if (!editor) return false;
    editor.focus();
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editor);
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('insertText', false, text);
      return true;
    } catch {
      editor.textContent = text;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
  }

  function appendComposerQuote(text) {
    const editor = getComposerEditor();
    if (!editor) return;
    const current = (editor.innerText || '').trim();
    const quoted = text.split(/\r?\n/).map((l) => `> ${l}`).join('\n');
    const next = current ? `${current}\n\n${quoted}\n\n` : `${quoted}\n\n`;
    setComposerText(next);
  }

  function ensurePromptEnhancer() {
    const existing = document.getElementById('t3-prism-enhance-btn');
    if (cfg.enabled === false || cfg.promptEnhancer === false) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    const controls = document.querySelector(SEL.composerFooterControls || '[data-chat-composer-footer-controls="true"]');
    if (!controls) return;
    if (existing && existing.parentNode === controls) return;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    const btn = document.createElement('button');
    btn.id = 't3-prism-enhance-btn';
    btn.type = 'button';
    btn.className = 't3-prism-enhance-btn';
    btn.textContent = '✦';
    btn.title = 'Obsidian Prism Prompt Enhancer';
    btn.addEventListener('click', async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const editor = getComposerEditor();
      const raw = editor ? (editor.innerText || '').trim() : '';
      if (!raw) return;
      btn.disabled = true;
      btn.textContent = '…';
      try {
        const res = await runtime.rpc('enhancePrompt', { text: raw });
        if (res && typeof res.text === 'string' && res.text.trim()) {
          setComposerText(res.text.trim());
        }
      } catch {
      } finally {
        btn.disabled = false;
        btn.textContent = '✦';
      }
    });
    controls.insertBefore(btn, controls.firstChild);
  }

  // textContent avoids the forced layout of innerText; cached so all modules share one read per 1.5s.
  let tokEstCache = { at: 0, val: 0 };
  function estimateThreadTokens() {
    const now = performance.now();
    if (now - tokEstCache.at < 1500) return tokEstCache.val;
    const conv = document.querySelector(SEL.conversationArea || '[data-workspace-area="conversation"]');
    const val = conv ? Math.round((conv.textContent || '').length / 3.2) : 0;
    tokEstCache = { at: now, val };
    return val;
  }
  runtime.estimateThreadTokens = estimateThreadTokens;

  function drawFallbackVial(canvas, ratio) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = 24;
    const h = 36;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const fillH = Math.max(4, Math.min(26, Math.round(26 * Math.max(0.06, Math.min(1, ratio)))));
    ctx.strokeStyle = 'rgba(124, 140, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(4, 3, 16, 30, 7);
    ctx.stroke();
    const grad = ctx.createLinearGradient(0, 32 - fillH, 0, 32);
    grad.addColorStop(0, '#7c8cff');
    grad.addColorStop(1, '#b68cff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(6, 31 - fillH, 12, fillH, 5);
    ctx.fill();
  }

  function updateVialDisplay() {
    const sub = document.getElementById('t3-prism-vial-sub');
    const cv = document.getElementById('t3-prism-vial-canvas');
    const ctxTokens = estimateThreadTokens();
    const ratio = Math.max(0.06, Math.min(1, ctxTokens / 1000000));
    if (sub) {
      const cacheStr = lastUsage.cacheHitPct > 0 ? ` · 缓存${lastUsage.cacheHitPct}%` : '';
      const totalStr = lastUsage.totalTokens > 0 ? ` · ${formatCompactTokens(lastUsage.totalTokens)}` : '';
      sub.textContent = `Ctx ${formatCompactTokens(ctxTokens)}${cacheStr}${totalStr}`;
    }
    if (vialCtl && typeof vialCtl.setLevel === 'function') {
      try { vialCtl.setLevel(ratio); } catch {}
    } else if (cv) {
      drawFallbackVial(cv, ratio);
    }
    updateTelemetryStrip(ctxTokens, ratio);
  }

  function ensureTelemetryStrip() {
    const existing = document.getElementById('t3-prism-telemetry-strip');
    if (cfg.enabled === false || cfg.telemetryVial === false) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return null;
    }
    const shell = document.querySelector(SEL.composerShell || '[data-slot="composer-shell"]');
    const host = shell && shell.querySelector(SEL.composerHost || '[data-slot="composer-host"]');
    if (!shell || !host) return null;
    if (existing && existing.parentNode === shell) return existing;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);

    const bar = document.createElement('div');
    bar.id = 't3-prism-telemetry-strip';
    bar.className = 't3-prism-telemetry-strip';

    const left = document.createElement('div');
    left.className = 't3-prism-tel-group';

    const ctxChip = document.createElement('span');
    ctxChip.className = 't3-prism-tel-chip';
    const ctxLbl = document.createElement('span');
    ctxLbl.textContent = '上下文';
    const track = document.createElement('span');
    track.className = 't3-prism-tel-bar';
    const fill = document.createElement('span');
    fill.id = 't3-prism-tel-fill';
    fill.className = 't3-prism-tel-fill';
    track.appendChild(fill);
    const ctxVal = document.createElement('span');
    ctxVal.id = 't3-prism-tel-ctx';
    ctxVal.textContent = '0 / 1M (0%)';
    ctxChip.appendChild(ctxLbl);
    ctxChip.appendChild(track);
    ctxChip.appendChild(ctxVal);

    const speedEl = document.createElement('span');
    speedEl.id = 't3-prism-tel-speed';
    speedEl.className = 't3-prism-tel-speed';
    speedEl.textContent = '⚡ 待机';

    const turnsEl = document.createElement('span');
    turnsEl.id = 't3-prism-tel-turns';
    turnsEl.textContent = '0轮';

    left.appendChild(ctxChip);
    left.appendChild(speedEl);
    left.appendChild(turnsEl);

    const right = document.createElement('div');
    right.className = 't3-prism-tel-group';

    const cacheEl = document.createElement('span');
    cacheEl.id = 't3-prism-tel-cache';
    cacheEl.className = 't3-prism-tel-chip';
    cacheEl.textContent = '缓存 --';

    const quotaEl = document.createElement('span');
    quotaEl.id = 't3-prism-tel-quota';
    quotaEl.className = 't3-prism-tel-chip';
    quotaEl.title = '点击打开 Antigravity Pulse 5h / 周额度面板';
    quotaEl.textContent = '5h -- · 周 --';
    const openPulse = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (runtime.togglePulsePopover) runtime.togglePulsePopover(bar);
    };
    ctxChip.addEventListener('click', openPulse);
    cacheEl.addEventListener('click', openPulse);
    quotaEl.addEventListener('click', openPulse);

    right.appendChild(cacheEl);
    right.appendChild(quotaEl);
    bar.appendChild(left);
    bar.appendChild(right);
    host.insertAdjacentElement('afterend', bar);
    return bar;
  }

  function updateTelemetryStrip(ctxTokens, ratio) {
    const bar = ensureTelemetryStrip();
    if (!bar) return;
    const pct = Math.min(100, Math.round((ctxTokens / 1000000) * 100));
    const fill = document.getElementById('t3-prism-tel-fill');
    if (fill) fill.style.width = `${Math.max(2, pct)}%`;
    const ctxVal = document.getElementById('t3-prism-tel-ctx');
    if (ctxVal) ctxVal.textContent = `${formatCompactTokens(ctxTokens)}/1M · ${pct}%`;
    const speedEl = document.getElementById('t3-prism-tel-speed');
    if (speedEl) {
      speedEl.textContent = currentTokPerSec > 0 ? `⚡ ${currentTokPerSec} tok/s` : '⚡ 就绪';
    }
    const turnsEl = document.getElementById('t3-prism-tel-turns');
    if (turnsEl) {
      const turns = document.querySelectorAll('[data-message-role="user"]').length;
      const folds = document.querySelectorAll('[data-timeline-row-kind="turn-fold"]').length;
      turnsEl.textContent = folds > 0 ? `${turns}轮 · ${folds}步` : `${turns}轮`;
    }
    const cacheEl = document.getElementById('t3-prism-tel-cache');
    if (cacheEl) {
      cacheEl.textContent = lastUsage.cacheHitPct > 0
        ? `缓存 ${lastUsage.cacheHitPct}%`
        : '缓存 0%';
    }
    const quotaEl = document.getElementById('t3-prism-tel-quota');
    if (quotaEl) {
      const q = runtime.getQuotaState ? runtime.getQuotaState() : null;
      const groups = q && Array.isArray(q.groups) ? q.groups : [];
      const curModel = detectCurrentEffort().model.toLowerCase();
      const is3p = /claude|opus|sonnet|haiku|gpt|codex|openai/i.test(curModel);
      const grp = groups.find((g) => (is3p ? g.id === '3p' : g.id === 'gemini')) || groups[0];
      const w5 = grp?.windows?.['5h'];
      const ww = grp?.windows?.weekly;
      if (w5?.available || ww?.available) {
        const p5 = w5?.available ? Math.round(w5.remaining * 100) : null;
        const pw = ww?.available ? Math.round(ww.remaining * 100) : null;
        const s5 = p5 !== null ? `${p5}%` : '--';
        const sw = pw !== null ? `${pw}%` : '--';
        quotaEl.textContent = `5h ${s5} · 周 ${sw} ▾`;
        const low = Math.min(p5 ?? 100, pw ?? 100);
        quotaEl.style.color = low <= 20 ? '#f87171' : (low <= 45 ? '#f59e0b' : '');
      } else {
        const h5 = formatCompactTokens(lastUsage.tokens5h || 0);
        const d7 = formatCompactTokens(lastUsage.tokens7d || 0);
        quotaEl.textContent = `5h ${h5} · 周 ${d7} ▾`;
        quotaEl.style.color = '';
      }
    }
  }

  function setupSpeedObserver() {
    if (speedObs) return;
    speedObs = new MutationObserver(() => {
      if (document.hidden || cfg.enabled === false) return;
      const msgs = document.querySelectorAll('[data-message-role="assistant"]');
      const last = msgs[msgs.length - 1];
      if (!last) return;
      const len = (last.textContent || '').length;
      const now = performance.now();
      if (lastCharAt > 0 && len > lastChars) {
        const dt = (now - lastCharAt) / 1000;
        if (dt >= 0.12 && dt <= 4.0) {
          const inst = ((len - lastChars) / 3.2) / dt;
          if (inst > 1 && inst < 2000) {
            currentTokPerSec = currentTokPerSec > 0
              ? Math.round(currentTokPerSec * 0.65 + inst * 0.35)
              : Math.round(inst);
            const speedEl = document.getElementById('t3-prism-tel-speed');
            if (speedEl) speedEl.textContent = `⚡ ${currentTokPerSec} tok/s`;
          }
        }
      }
      lastChars = len;
      lastCharAt = now;
    });
    if (document.body) speedObs.observe(document.body, { childList: true, characterData: true, subtree: true });
  }

  function disposeVial() {
    if (vialCtl && typeof vialCtl.dispose === 'function') {
      try { vialCtl.dispose(); } catch {}
    }
    vialCtl = null;
    const el = document.getElementById('t3-prism-vial-wrap');
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function ensureTelemetryVial() {
    if (cfg.enabled === false || cfg.telemetryVial === false) {
      disposeVial();
      return;
    }
    const footer = document.querySelector(SEL.sidebarFooter || '[data-sidebar="footer"]');
    if (!footer) return;
    if (!document.getElementById('t3-prism-vial-wrap')) {
      const wrap = document.createElement('div');
      wrap.id = 't3-prism-vial-wrap';
      wrap.className = 't3-prism-vial-wrap';
      wrap.title = 'Obsidian Prism Telemetry Vial (click to open Usage)';
      const cv = document.createElement('canvas');
      cv.id = 't3-prism-vial-canvas';
      cv.className = 't3-prism-vial-canvas';
      const meta = document.createElement('div');
      meta.className = 't3-prism-vial-meta';
      const title = document.createElement('div');
      title.className = 't3-prism-vial-title';
      title.textContent = 'Prism Telemetry';
      const sub = document.createElement('div');
      sub.id = 't3-prism-vial-sub';
      sub.className = 't3-prism-vial-sub';
      sub.textContent = 'Ctx ~0';
      meta.appendChild(title);
      meta.appendChild(sub);
      wrap.appendChild(cv);
      wrap.appendChild(meta);
      wrap.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        if (runtime.togglePulsePopover) runtime.togglePulsePopover(wrap);
      });
      footer.insertBefore(wrap, footer.firstChild);
      if (G.__agVialCore && typeof G.__agVialCore.mountPhysicalWaterVial === 'function') {
        try {
          vialCtl = G.__agVialCore.mountPhysicalWaterVial(cv, { compact: true, isDark: () => runtime.isDark() });
        } catch {
          vialCtl = null;
        }
      }
    }
    updateVialDisplay();
  }

  async function refreshUsage() {
    try {
      const u = await runtime.rpc('getUsage');
      if (u && typeof u === 'object') lastUsage = u;
    } catch {}
    updateVialDisplay();
  }

  function closeCtxMenu() {
    if (ctxMenuEl && ctxMenuEl.parentNode) ctxMenuEl.parentNode.removeChild(ctxMenuEl);
    ctxMenuEl = null;
  }

  function bindContextMenu() {
    if (onContextMenu) return;
    onContextMenu = (ev) => {
      if (cfg.enabled === false || cfg.contextMenu === false || ev.shiftKey) return;
      const inConv = ev.target && typeof ev.target.closest === 'function' && ev.target.closest(SEL.conversationArea || '[data-workspace-area="conversation"]');
      if (!inConv) return;
      const selected = String(window.getSelection ? window.getSelection().toString() : '').trim();
      if (!selected) return;
      ev.preventDefault();
      closeCtxMenu();
      const menu = document.createElement('div');
      menu.className = 't3-prism-ctx-menu';
      const x = Math.min(window.innerWidth - 196, Math.max(8, ev.clientX));
      const y = Math.min(window.innerHeight - 140, Math.max(8, ev.clientY));
      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;

      const items = [
        { label: 'Quote to Composer', run: () => appendComposerQuote(selected) },
        { label: 'Copy Text', run: () => { try { navigator.clipboard.writeText(selected); } catch {} } },
        {
          label: 'Enhance as Prompt',
          run: async () => {
            try {
              const res = await runtime.rpc('enhancePrompt', { text: selected });
              setComposerText((res && res.text) || selected);
            } catch {
              setComposerText(selected);
            }
          },
        },
      ];
      for (const item of items) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 't3-prism-ctx-item';
        b.textContent = item.label;
        b.addEventListener('click', () => {
          closeCtxMenu();
          void item.run();
        });
        menu.appendChild(b);
      }
      document.body.appendChild(menu);
      ctxMenuEl = menu;
    };
    onDocClick = (ev) => {
      if (ctxMenuEl && !ctxMenuEl.contains(ev.target)) closeCtxMenu();
    };
    document.addEventListener('contextmenu', onContextMenu);
    document.addEventListener('click', onDocClick, true);
  }

  function unbindContextMenu() {
    closeCtxMenu();
    if (onContextMenu) { document.removeEventListener('contextmenu', onContextMenu); onContextMenu = null; }
    if (onDocClick) { document.removeEventListener('click', onDocClick, true); onDocClick = null; }
  }

  function syncAll() {
    if (document.hidden) return;
    ensureEffortSlider();
    ensurePromptEnhancer();
    ensureTelemetryVial();
  }

  function start(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
    bindContextMenu();
    setupSpeedObserver();
    void refreshUsage();
    if (!mountTimer) mountTimer = setInterval(syncAll, 2500);
    if (!usageTimer) usageTimer = setInterval(() => { if (!document.hidden) void refreshUsage(); }, 30000);
  }

  function updateConfig(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
  }

  function teardown() {
    if (mountTimer) { clearInterval(mountTimer); mountTimer = null; }
    if (usageTimer) { clearInterval(usageTimer); usageTimer = null; }
    if (speedObs) { speedObs.disconnect(); speedObs = null; }
    unbindContextMenu();
    disposeVial();
    for (const id of ['t3-prism-effort-pill', 't3-prism-enhance-btn', 't3-prism-telemetry-strip']) {
      const el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }
  }

  runtime.getTelemetrySnapshot = () => ({
    ctxTokens: estimateThreadTokens(),
    maxTokens: 1000000,
    tps: currentTokPerSec,
    cacheHitPct: lastUsage.cacheHitPct || 0,
    tokens5h: lastUsage.tokens5h || 0,
    tokens7d: lastUsage.tokens7d || 0,
    totalTokens: lastUsage.totalTokens || 0,
  });
  runtime.onQuotaUpdated = () => updateVialDisplay();
  runtime.registerFeature({ start, updateConfig, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
