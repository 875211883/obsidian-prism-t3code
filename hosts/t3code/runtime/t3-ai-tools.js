// Obsidian Prism for T3 Code — Thought Translator (LLM RPC), Context Guard, Composer Drafts & Custom CSS.
(function initT3AiTools(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};
  const CUSTOM_CSS_ID = 't3-prism-custom-css';
  const DRAFT_STORAGE_KEY = 't3-prism-drafts:v1';

  let cfg = runtime.getConfig();
  let syncTimer = null;
  let onInput = null;
  let onKeyDown = null;
  let onClickSubmit = null;
  let onFormSubmit = null;
  let lastDraftRoute = '';
  let lastSentAt = 0;

  function clearCurrentDraft() {
    lastSentAt = Date.now();
    const map = readDraftMap();
    const route = getRouteKey();
    let changed = false;
    if (route in map) { delete map[route]; changed = true; }
    if (changed) writeDraftMap(map);
  }

  function isAlreadyLastUserMessage(text) {
    const msgs = document.querySelectorAll('[data-message-role="user"]');
    if (!msgs.length) return false;
    const lastTxt = (msgs[msgs.length - 1].textContent || '').trim();
    return Boolean(lastTxt && text && lastTxt.includes(text));
  }

  function getRouteKey() {
    return String(location.hash || 'home').slice(0, 140);
  }

  function getEditor() {
    return document.querySelector(SEL.composerEditor || '[data-testid="composer-editor"]');
  }

  function readDraftMap() {
    try { return JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || '{}') || {}; } catch { return {}; }
  }

  function writeDraftMap(map) {
    try {
      const keys = Object.keys(map);
      if (keys.length > 30) {
        for (const k of keys.slice(0, keys.length - 30)) delete map[k];
      }
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(map));
    } catch {}
  }

  function syncDraftRestore() {
    if (cfg.enabled === false || cfg.composerDrafts === false) return;
    const route = getRouteKey();
    if (route === lastDraftRoute) return;
    lastDraftRoute = route;
    const editor = getEditor();
    if (!editor) return;
    const cur = (editor.innerText || '').trim();
    if (cur) return;
    const saved = readDraftMap()[route];
    if (typeof saved === 'string' && saved.trim()) {
      const clean = saved.trim();
      if (isAlreadyLastUserMessage(clean)) {
        const map = readDraftMap();
        delete map[route];
        writeDraftMap(map);
        return;
      }
      editor.focus();
      try { document.execCommand('insertText', false, saved); } catch {}
    }
  }

  function syncThoughtButtons() {
    if (cfg.enabled === false || cfg.thoughtTranslate === false) {
      for (const b of document.querySelectorAll('.t3-prism-tr-btn')) b.remove();
      return;
    }
    const folds = document.querySelectorAll(`${SEL.turnFoldRow || '[data-timeline-row-kind="turn-fold"]'}, [data-timeline-row-kind="work"]`);
    for (const row of folds) {
      if (row.querySelector('.t3-prism-tr-btn')) continue;
      const isFold = row.getAttribute('data-timeline-row-kind') === 'turn-fold';
      if (!isFold && row.getAttribute('data-t3-prism-tr-skip') === '1') continue;
      const rawTxt = (row.textContent || '').trim();
      if (!isFold) {
        const latinCount = (rawTxt.match(/[A-Za-z]/g) || []).length;
        if (/^任务\s+\d+\/\d+/.test(rawTxt)) { row.setAttribute('data-t3-prism-tr-skip', '1'); continue; }
        if (rawTxt.length < 24 || latinCount < 16) continue;
      }
      const host = row.querySelector('button')?.parentElement || row.firstElementChild || row;
      if (!host) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 't3-prism-tr-btn';
      btn.textContent = '译';
      btn.title = 'Obsidian Prism AI 翻译此段思考/步骤';
      btn.addEventListener('click', async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const existingBox = row.querySelector('.t3-prism-tr-box');
        if (existingBox) { existingBox.remove(); return; }
        const text = (row.innerText || '').trim();
        if (!text) return;
        btn.disabled = true;
        btn.textContent = '…';
        try {
          const res = await runtime.rpc('translateThought', { text });
          const box = document.createElement('div');
          box.className = 't3-prism-tr-box';
          box.textContent = (res && res.ok && res.text)
            ? res.text
            : '未检测到可用 LLM Profile（请检查 Antigravity 的 llm-profiles.json）。';
          row.appendChild(box);
        } catch {
        } finally {
          btn.disabled = false;
          btn.textContent = '译';
        }
      });
      host.appendChild(btn);
    }
  }

  function syncContextGuard() {
    const existing = document.getElementById('t3-prism-ctx-guard');
    if (cfg.enabled === false || cfg.contextGuard === false) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    const conv = document.querySelector(SEL.conversationArea || '[data-workspace-area="conversation"]');
    const controls = document.querySelector(SEL.composerFooterControls || '[data-chat-composer-footer-controls="true"]');
    if (!conv || !controls) return;
    const snap = runtime.getTelemetrySnapshot ? runtime.getTelemetrySnapshot() : null;
    const estTokens = snap ? snap.ctxTokens : Math.round((conv.textContent || '').length / 3.2);
    const maxTokens = snap && snap.maxTokens > 0 ? snap.maxTokens : 1000000;
    const pct = Math.min(100, Math.round((estTokens / maxTokens) * 100));
    const threshold = Number(cfg.compactThreshold) || 80;
    if (pct < threshold) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    let badge = existing;
    if (!badge) {
      badge = document.createElement('button');
      badge.id = 't3-prism-ctx-guard';
      badge.type = 'button';
      badge.className = 't3-prism-guard-badge';
      badge.title = '上下文接近阈值，点击插入 /compact';
      badge.addEventListener('click', (ev) => {
        ev.preventDefault();
        const ed = getEditor();
        if (ed) {
          ed.focus();
          try { document.execCommand('insertText', false, '/compact'); } catch {}
        }
      });
      controls.insertBefore(badge, controls.firstChild);
    }
    badge.textContent = `🛡 ${pct}%`;
  }

  async function syncCustomCss() {
    let el = document.getElementById(CUSTOM_CSS_ID);
    if (cfg.enabled === false || !cfg.customCssEnabled) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      return;
    }
    try {
      const res = await runtime.rpc('getCustomCss');
      const css = (res && typeof res.css === 'string') ? res.css : '';
      if (!el) {
        el = document.createElement('style');
        el.id = CUSTOM_CSS_ID;
        (document.head || document.documentElement).appendChild(el);
      }
      if (el.textContent !== css) el.textContent = css;
    } catch {}
  }

  function syncAll() {
    syncDraftRestore();
    syncThoughtButtons();
    syncContextGuard();
  }

  function start(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
    void syncCustomCss();
    if (!syncTimer) syncTimer = setInterval(syncAll, 2000);
    if (!onInput) {
      onInput = (ev) => {
        if (cfg.enabled === false || cfg.composerDrafts === false) return;
        if (Date.now() - lastSentAt < 800) return;
        const ed = ev.target && ev.target.closest ? ev.target.closest('[data-testid="composer-editor"]') : null;
        if (!ed) return;
        const map = readDraftMap();
        const txt = (ed.textContent || '').trim();
        const route = getRouteKey();
        if (txt) map[route] = txt;
        else delete map[route];
        writeDraftMap(map);
      };
      document.addEventListener('input', onInput, true);
    }
    if (!onKeyDown) {
      onKeyDown = (ev) => {
        if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing && ev.target?.closest?.('[data-testid="composer-editor"]')) {
          clearCurrentDraft();
        }
      };
      document.addEventListener('keydown', onKeyDown, true);
    }
    if (!onClickSubmit) {
      onClickSubmit = (ev) => {
        if (ev.target?.closest?.('[data-chat-composer-footer="true"] button[type="submit"]')) {
          clearCurrentDraft();
        }
      };
      document.addEventListener('click', onClickSubmit, true);
    }
    if (!onFormSubmit) {
      onFormSubmit = (ev) => {
        if (ev.target?.matches?.('[data-chat-composer-form="true"]')) {
          clearCurrentDraft();
        }
      };
      document.addEventListener('submit', onFormSubmit, true);
    }
  }

  function updateConfig(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
    void syncCustomCss();
  }

  function teardown() {
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    if (onInput) { document.removeEventListener('input', onInput, true); onInput = null; }
    if (onKeyDown) { document.removeEventListener('keydown', onKeyDown, true); onKeyDown = null; }
    if (onClickSubmit) { document.removeEventListener('click', onClickSubmit, true); onClickSubmit = null; }
    if (onFormSubmit) { document.removeEventListener('submit', onFormSubmit, true); onFormSubmit = null; }
    for (const b of document.querySelectorAll('.t3-prism-tr-btn, .t3-prism-tr-box')) b.remove();
    const g = document.getElementById('t3-prism-ctx-guard');
    if (g && g.parentNode) g.parentNode.removeChild(g);
    const c = document.getElementById(CUSTOM_CSS_ID);
    if (c && c.parentNode) c.parentNode.removeChild(c);
  }

  runtime.refreshCustomCss = syncCustomCss;
  runtime.registerFeature({ start, updateConfig, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
