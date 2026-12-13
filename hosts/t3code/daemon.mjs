// Obsidian Prism for T3 Code — full-suite loopback CDP daemon (strict CDP allowlist, real LLM RPC, zero external deps).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { T3QuotaClient } from './t3-quota.mjs';

const require = createRequire(import.meta.url);
const { CdpSession } = require('../../src/cdp/transport.cjs');
const {
  PID_FILE,
  ensurePrismDir,
  readConfig,
  writeConfig,
  readCustomCss,
  writeCustomCss,
  readCdpPort,
  readT3UsageSummary,
  readT3ModelManifest,
  readActiveLlmProfileSummary,
} = require('./config.cjs');
const { buildT3Bundle, buildT3TeardownExpression } = require('./bundle.cjs');

const RPC_BINDING = '__t3PrismRpc';
const POLL_MS = 2200;

function isT3CodeTarget(target) {
  if (!target || target.type !== 'page' || !target.webSocketDebuggerUrl) return false;
  const url = String(target.url || '').trim().toLowerCase();
  const title = String(target.title || '').trim();
  if (!url) return false;
  if (url.startsWith('devtools://') || url.startsWith('about:') || url.startsWith('chrome:')) return false;
  if (url.startsWith('t3code://')) return true;
  if (/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?\//.test(url) && /t3\s*code/i.test(title)) return true;
  return false;
}

function fetchT3Targets(port, timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: '/json/list', timeout: timeoutMs },
      (res) => {
        if (res.statusCode !== 200) { res.resume(); resolve([]); return; }
        let body = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          body += chunk;
          if (body.length > 2 * 1024 * 1024) { req.destroy(); resolve([]); }
        });
        res.on('end', () => {
          try {
            const list = JSON.parse(body);
            resolve(Array.isArray(list) ? list.filter(isT3CodeTarget) : []);
          } catch { resolve([]); }
        });
      }
    );
    req.on('timeout', () => { req.destroy(); resolve([]); });
    req.on('error', () => resolve([]));
  });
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

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
}

function acquirePidLock() {
  ensurePrismDir();
  try {
    const existing = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (existing && existing !== process.pid && isProcessAlive(existing)) return false;
  } catch {}
  fs.writeFileSync(PID_FILE, `${process.pid}\n`, { encoding: 'utf8', mode: 0o600 });
  return true;
}

function releasePidLock() {
  try {
    const cur = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (cur === process.pid) fs.unlinkSync(PID_FILE);
  } catch {}
}

class T3PrismDaemon {
  constructor(port = readCdpPort(), { autoExit = false } = {}) {
    this.port = port;
    this.autoExit = Boolean(autoExit);
    this.seenTarget = false;
    this.startedAt = Date.now();
    this.lastSeenAt = 0;
    this.sessions = new Map();
    this.timer = null;
    this.stopped = false;
    this.lastHash = '';
    this.quotaClient = new T3QuotaClient();
  }

  async fetchRealQuota(force = false) {
    return this.quotaClient.fetchQuota(force);
  }

  async handleRpc(session, payloadStr) {
    let req;
    try { req = JSON.parse(payloadStr); } catch { return; }
    const id = req && typeof req.id === 'string' ? req.id : '';
    const action = req && typeof req.action === 'string' ? req.action : '';
    let result = null;
    let error = null;
    try {
      if (action === 'ping') {
        const llm = readActiveLlmProfileSummary();
        result = { ok: true, pid: process.pid, port: this.port, llm: { available: llm.available, name: llm.name, model: llm.model } };
      } else if (action === 'getConfig') {
        result = readConfig();
      } else if (action === 'saveConfig') {
        const next = writeConfig(req.patch || {});
        result = next;
        void this.broadcastConfig(next);
      } else if (action === 'getUsage') {
        result = readT3UsageSummary();
      } else if (action === 'getQuota') {
        result = await this.fetchRealQuota(Boolean(req.force));
      } else if (action === 'getModels') {
        result = { models: readT3ModelManifest() };
      } else if (action === 'getCustomCss') {
        result = { css: readCustomCss() };
      } else if (action === 'saveCustomCss') {
        const saved = writeCustomCss(req.css || '');
        result = { css: saved };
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
    if (!id || session.closed) return;
    const replyExpr = `window.__t3PrismRpcResolve && window.__t3PrismRpcResolve(${JSON.stringify(id)}, ${JSON.stringify(result)}, ${JSON.stringify(error)})`;
    await session.evaluate(replyExpr, false, 3000).catch(() => {});
  }

  async broadcastConfig(cfg) {
    const expr = `window.__t3PrismRuntime && window.__t3PrismRuntime.updateConfig && window.__t3PrismRuntime.updateConfig(${JSON.stringify(cfg)})`;
    for (const entry of this.sessions.values()) {
      if (!entry.session.closed) {
        await entry.session.evaluate(expr, false, 3000).catch(() => {});
      }
    }
  }

  async attachTarget(target, bundle) {
    if (this.sessions.has(target.id)) {
      const existing = this.sessions.get(target.id);
      if (!existing.session.closed && existing.hash === bundle.codeHash) return;
      try { existing.session.close(); } catch {}
      this.sessions.delete(target.id);
    }

    let session = null;
    try {
      session = await CdpSession.connect(target.webSocketDebuggerUrl, 4000);
      await session.send('Runtime.enable', {}, 4000);
      await session.send('Page.enable', {}, 4000);
      await session.send('Runtime.addBinding', { name: RPC_BINDING }, 4000);
      await session.send('Page.addScriptToEvaluateOnNewDocument', { source: bundle.expression }, 4000);
      session.on('Runtime.bindingCalled', (params) => {
        if (params && params.name === RPC_BINDING) {
          void this.handleRpc(session, params.payload);
        }
      });
      session.ws.addEventListener('close', () => {
        const cur = this.sessions.get(target.id);
        if (cur && cur.session === session) this.sessions.delete(target.id);
      });
      const res = await session.evaluate(bundle.expression, false, 8000);
      this.sessions.set(target.id, { session, hash: bundle.codeHash, url: target.url });
      if (process.env.T3_PRISM_VERBOSE === '1') {
        console.log(`[t3-prism] attached ${target.id}: ${JSON.stringify(res)}`);
      }
    } catch (err) {
      if (session) { try { session.close(); } catch {} }
      if (process.env.T3_PRISM_VERBOSE === '1') {
        console.error(`[t3-prism] attach failed for ${target.id}:`, err.message);
      }
    }
  }

  async tick() {
    if (this.stopped) return;
    const targets = await fetchT3Targets(this.port);
    if (!targets.length) {
      if (this.autoExit) {
        const now = Date.now();
        const idleAfterClose = this.seenTarget && now - this.lastSeenAt > 12000;
        const neverOpened = !this.seenTarget && now - this.startedAt > 60000;
        if (idleAfterClose || neverOpened) {
          this.stop();
          releasePidLock();
          process.exit(0);
        }
      }
      return;
    }
    this.seenTarget = true;
    this.lastSeenAt = Date.now();
    const cfg = readConfig();
    if (!cfg.enabled) {
      const teardown = buildT3TeardownExpression();
      for (const t of targets) {
        const cur = this.sessions.get(t.id);
        if (cur && !cur.session.closed) {
          await cur.session.evaluate(teardown, false, 4000).catch(() => {});
        }
      }
      return;
    }
    const bundle = buildT3Bundle(cfg);
    this.lastHash = bundle.codeHash;
    for (const target of targets) {
      await this.attachTarget(target, bundle);
    }
  }

  async start() {
    await this.tick();
    this.timer = setInterval(() => { void this.tick(); }, POLL_MS);
  }

  stop() {
    this.stopped = true;
    if (this.timer) clearInterval(this.timer);
    try { this.quotaClient.dispose(); } catch {}
    for (const entry of this.sessions.values()) {
      try { entry.session.close(); } catch {}
    }
    this.sessions.clear();
  }
}

export async function injectOnce(port = readCdpPort()) {
  const targets = await fetchT3Targets(port);
  if (!targets.length) return { ok: false, count: 0, reason: 'no-t3code-targets' };
  const bundle = buildT3Bundle(readConfig());
  const results = [];
  for (const target of targets) {
    let session = null;
    try {
      session = await CdpSession.connect(target.webSocketDebuggerUrl, 4000);
      await session.send('Runtime.enable', {}, 4000);
      await session.send('Page.enable', {}, 4000);
      await session.send('Page.addScriptToEvaluateOnNewDocument', { source: bundle.expression }, 4000);
      const res = await session.evaluate(bundle.expression, false, 8000);
      results.push({ id: target.id, title: target.title, result: res });
    } finally {
      if (session) { try { session.close(); } catch {} }
    }
  }
  return { ok: true, count: results.length, bytes: bundle.bytes, results };
}

export async function removeOnce(port = readCdpPort()) {
  const targets = await fetchT3Targets(port);
  if (!targets.length) return { ok: true, count: 0 };
  const expr = buildT3TeardownExpression();
  let removed = 0;
  for (const target of targets) {
    let session = null;
    try {
      session = await CdpSession.connect(target.webSocketDebuggerUrl, 4000);
      await session.evaluate(expr, false, 4000);
      removed += 1;
    } catch {
    } finally {
      if (session) { try { session.close(); } catch {} }
    }
  }
  return { ok: true, count: removed };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename);
if (isMain) {
  const args = new Set(process.argv.slice(2));
  const port = readCdpPort();
  if (args.has('--once')) {
    injectOnce(port).then((r) => { console.log(JSON.stringify(r)); process.exit(r.ok ? 0 : 1); });
  } else if (args.has('--remove')) {
    removeOnce(port).then((r) => { console.log(JSON.stringify(r)); process.exit(0); });
  } else {
    if (!acquirePidLock()) { console.log('[t3-prism] daemon already running.'); process.exit(0); }
    const daemon = new T3PrismDaemon(port, { autoExit: args.has('--auto-exit') });
    const shutdown = () => { daemon.stop(); releasePidLock(); process.exit(0); };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    process.on('exit', () => { try { daemon.quotaClient.dispose(); } catch {} releasePidLock(); });
    void daemon.start();
  }
}

export { isT3CodeTarget, fetchT3Targets, T3PrismDaemon };
