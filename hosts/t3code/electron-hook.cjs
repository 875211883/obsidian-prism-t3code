// Obsidian Prism for T3 Code — native Electron Main Process hook (zero CDP, zero daemon, zero boot startup).
'use strict';

const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { app, BrowserWindow, ipcMain } = require('electron');
const {
  readConfig,
  writeConfig,
  readCustomCss,
  writeCustomCss,
  readT3UsageSummary,
  readT3ModelManifest,
  readActiveLlmProfileSummary,
} = require('./config.cjs');
const { buildT3Bundle, buildT3TeardownExpression } = require('./bundle.cjs');

if (globalThis.__t3ObsidianPrismHookInstalled) {
  module.exports = { installed: true };
} else {
  globalThis.__t3ObsidianPrismHookInstalled = true;

  let quotaClientPromise = null;
  let quotaClientRef = null;

  function getQuotaClient() {
    if (!quotaClientPromise) {
      const modUrl = pathToFileURL(path.join(__dirname, 't3-quota.mjs')).href;
      quotaClientPromise = import(modUrl).then((m) => {
        quotaClientRef = new m.T3QuotaClient();
        return quotaClientRef;
      });
    }
    return quotaClientPromise;
  }

  function enhancePromptLocal(rawText) {
    const text = String(rawText || '').trim();
    if (!text || text.length < 8) return text;
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length >= 3 && /^[-*\d#]/.test(lines[0])) return text;
    const hasZh = /[\u4e00-\u9fff]/.test(text);
    if (hasZh) {
      return [
        `目标：${lines[0]}`,
        lines.length > 1 ? `上下文：\n${lines.slice(1).map((l) => `- ${l}`).join('\n')}` : '',
        '要求：',
        '- 先确认关键约束与边界条件，再给出清晰可执行的方案或修改',
        '- 保持改动最小化并验证结果',
      ].filter(Boolean).join('\n\n');
    }
    return [
      `Goal: ${lines[0]}`,
      lines.length > 1 ? `Context:\n${lines.slice(1).map((l) => `- ${l}`).join('\n')}` : '',
      'Requirements:',
      '- Confirm key constraints and edge cases before making changes',
      '- Keep edits minimal, clean, and verified',
    ].filter(Boolean).join('\n\n');
  }

  async function callConfiguredLlm(systemPrompt, userText, maxTokens = 800) {
    const info = readActiveLlmProfileSummary();
    const prof = info._profile;
    if (!info.available || !prof || !prof.baseUrl || !prof.apiKey) return null;
    const base = String(prof.baseUrl).replace(/\/+$/, '');
    if (!base.startsWith('https://') && !/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?/i.test(base)) {
      return null;
    }
    const endpoint = base.endsWith('/chat/completions') ? base : `${base}/v1/chat/completions`;
    const model = String(prof.defaultModel || 'deepseek-chat');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.min(25000, Number(prof.timeoutMs) || 18000));
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${prof.apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: String(userText || '').slice(0, 6000) },
          ],
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      return typeof content === 'string' && content.trim() ? content.trim() : null;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  function isT3WebContentsUrl(urlStr) {
    const url = String(urlStr || '').trim().toLowerCase();
    if (!url) return false;
    if (url.startsWith('devtools://') || url.startsWith('about:') || url.startsWith('chrome:')) return false;
    if (url.startsWith('t3code://')) return true;
    if (/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//.test(url)) return true;
    return false;
  }

  function injectWebContents(wc) {
    if (!wc || wc.isDestroyed()) return;
    if (!isT3WebContentsUrl(wc.getURL())) return;
    const cfg = readConfig();
    if (cfg.enabled === false) {
      wc.executeJavaScript(buildT3TeardownExpression(), false).catch(() => {});
      return;
    }
    const bundle = buildT3Bundle(cfg);
    wc.executeJavaScript(bundle.expression, false).catch(() => {});
  }

  function broadcastConfig(cfg) {
    const expr = cfg.enabled === false
      ? buildT3TeardownExpression()
      : `window.__t3PrismRuntime && window.__t3PrismRuntime.updateConfig && window.__t3PrismRuntime.updateConfig(${JSON.stringify(cfg)})`;
    for (const win of BrowserWindow.getAllWindows()) {
      const wc = win && win.webContents;
      if (wc && !wc.isDestroyed() && isT3WebContentsUrl(wc.getURL())) {
        wc.executeJavaScript(expr, false).catch(() => {});
      }
    }
  }

  ipcMain.handle('t3-prism:rpc', async (_event, payloadStr) => {
    let req;
    try { req = typeof payloadStr === 'string' ? JSON.parse(payloadStr) : payloadStr; } catch {
      return { id: '', result: null, error: 'Invalid RPC payload' };
    }
    const id = req && typeof req.id === 'string' ? req.id : '';
    const action = req && typeof req.action === 'string' ? req.action : '';
    let result = null;
    let error = null;
    try {
      if (action === 'ping') {
        const llm = readActiveLlmProfileSummary();
        result = { ok: true, mode: 'electron-native', pid: process.pid, llm: { available: llm.available, name: llm.name, model: llm.model } };
      } else if (action === 'getConfig') {
        result = readConfig();
      } else if (action === 'saveConfig') {
        const next = writeConfig(req.patch || {});
        result = next;
        broadcastConfig(next);
      } else if (action === 'getUsage') {
        result = readT3UsageSummary();
      } else if (action === 'getQuota') {
        const client = await getQuotaClient();
        result = await client.fetchQuota(Boolean(req.force));
      } else if (action === 'getModels') {
        result = { models: readT3ModelManifest() };
      } else if (action === 'getCustomCss') {
        result = { css: readCustomCss() };
      } else if (action === 'saveCustomCss') {
        result = { css: writeCustomCss(req.css || '') };
      } else if (action === 'enhancePrompt') {
        const raw = String(req.text || '').trim();
        const ai = await callConfiguredLlm(
          'You are a concise technical prompt refiner. Rewrite the user prompt to be clearer, structured, and actionable in the same language. Output ONLY the refined prompt.',
          raw,
          900
        );
        result = { text: ai || enhancePromptLocal(raw), mode: ai ? 'ai' : 'local' };
      } else if (action === 'translateThought') {
        const raw = String(req.text || '').trim();
        const ai = await callConfiguredLlm(
          'Translate the following AI reasoning/thinking notes into concise, natural Simplified Chinese. Preserve code, file paths, and technical terms verbatim. Output ONLY the translation.',
          raw,
          1200
        );
        result = { text: ai || '', ok: Boolean(ai) };
      } else {
        error = `Unknown action: ${action}`;
      }
    } catch (err) {
      error = String(err && err.message ? err.message : err);
    }
    return { id, result, error };
  });

  app.on('web-contents-created', (_ev, wc) => {
    wc.on('did-finish-load', () => injectWebContents(wc));
    wc.on('did-navigate', () => injectWebContents(wc));
  });

  app.on('before-quit', () => {
    try { quotaClientRef?.dispose?.(); } catch {}
  });

  module.exports = { installed: true };
}
