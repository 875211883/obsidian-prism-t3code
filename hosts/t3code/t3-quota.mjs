// Obsidian Prism for T3 Code — isolated T3 Code Antigravity account quota fetcher.
// Queries ONLY T3 Code's own managed antigravity-acp provider (never Antigravity Desktop IDE's account).
// A single ACP session is reused across refreshes and shut down after an idle window to free memory.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { quotaMetrics } from '../../vendor/pulse-dashboard/sidecars/panel/metrics.mjs';

const SERVICE = '/exa.language_server_pb.LanguageServerService/';
const HTTP_PORT_RE = /listening on random port at (\d+) for HTTP(?:\r?\n|$)/;
const AUTH_EMAIL_RE = /applyAuthResult:\s*email=([^\s,]+)/;
const SESSION_IDLE_MS = 90000;

export function parseAcpHttpPort(logText) {
  const m = String(logText || '').match(HTTP_PORT_RE);
  if (!m) return null;
  const p = Number(m[1]);
  return Number.isInteger(p) && p > 0 && p <= 65535 ? p : null;
}

export function parseAcpEmail(logText) {
  const m = String(logText || '').match(AUTH_EMAIL_RE);
  return m && m[1] ? m[1].trim() : '';
}

export function resolveT3AgyBinary(t3Root = path.join(os.homedir(), '.t3')) {
  const platKey = `${process.platform}-${process.arch}`;
  const exeName = process.platform === 'win32' ? 'agy.exe' : 'agy';
  const toolBase = path.join(t3Root, 'tools', 'antigravity-acp', platKey);
  try {
    const activePath = path.join(toolBase, 'active.json');
    if (fs.existsSync(activePath)) {
      const parsed = JSON.parse(fs.readFileSync(activePath, 'utf8'));
      const rel = parsed && typeof parsed.releaseId === 'string' ? parsed.releaseId.trim() : '';
      if (rel) {
        const candidate = path.join(toolBase, 'versions', rel, exeName);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {}
  try {
    const versDir = path.join(toolBase, 'versions');
    if (fs.existsSync(versDir)) {
      const entries = fs.readdirSync(versDir, { withFileTypes: true }).filter((e) => e.isDirectory());
      for (const e of entries) {
        const candidate = path.join(versDir, e.name, exeName);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {}
  return '';
}

function newestActivityMs(acpDir) {
  let best = 0;
  const tok = path.join(acpDir, 'antigravity-oauth-token');
  try { best = Math.max(best, fs.statSync(tok).mtimeMs || 0); } catch {}
  const authState = path.join(acpDir, 'cache', 'acp-auth-state.json');
  try { best = Math.max(best, fs.statSync(authState).mtimeMs || 0); } catch {}
  const logDir = path.join(acpDir, 'log');
  try {
    const logs = fs.readdirSync(logDir).filter((n) => n.endsWith('.log'));
    for (const name of logs) {
      try { best = Math.max(best, fs.statSync(path.join(logDir, name)).mtimeMs || 0); } catch {}
    }
  } catch {}
  return best;
}

export function discoverT3AntigravityProviders(t3Root = path.join(os.homedir(), '.t3')) {
  const root = path.join(t3Root, 'userdata', 'providers', 'antigravity');
  if (!fs.existsSync(root)) return [];
  const results = [];
  let entries = [];
  try { entries = fs.readdirSync(root, { withFileTypes: true }); } catch { return []; }
  for (const ent of entries) {
    if (!ent.isDirectory()) continue;
    const provDir = path.join(root, ent.name);
    const acpDir = path.join(provDir, 'antigravity-acp');
    const hasToken = fs.existsSync(path.join(acpDir, 'antigravity-oauth-token'));
    const hasAuthState = fs.existsSync(path.join(acpDir, 'cache', 'acp-auth-state.json'));
    if (!hasToken && !hasAuthState) continue;
    results.push({ id: ent.name, provDir, acpDir, mtimeMs: newestActivityMs(acpDir) });
  }
  results.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return results;
}

function postLoopbackRpc(port, method, body = {}, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method: 'POST',
        path: SERVICE + method,
        headers: {
          'Content-Type': 'application/json',
          'Connect-Protocol-Version': '1',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        let text = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          text += chunk;
          if (text.length > 4 * 1024 * 1024) { req.destroy(new Error('T3 ACP 响应超限')); }
        });
        res.on('end', () => {
          if (res.statusCode !== 200) {
            reject(Object.assign(new Error(`T3 ACP ${method} HTTP ${res.statusCode}`), { status: res.statusCode }));
            return;
          }
          try { resolve(JSON.parse(text)); }
          catch { reject(new Error(`T3 ACP ${method} 返回无效 JSON`)); }
        });
      }
    );
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`T3 ACP ${method} 超时`)));
    req.end(data);
  });
}

// Boot one T3-scoped ACP language server and return its loopback HTTP port + account info.
async function startAcpSession(agyBin, provDir) {
  const logFile = path.join(os.tmpdir(), `t3-prism-quota-${process.pid}-${Date.now()}.log`);
  const cleanEnv = { ...process.env, SSH_CONNECTION: '1' };
  delete cleanEnv.ANTIGRAVITY_LS_ADDRESS;
  delete cleanEnv.ANTIGRAVITY_CSRF_TOKEN;

  const child = spawn(
    agyBin,
    ['acp', '--app_data_dir', 'antigravity-acp', '--gemini_dir', provDir, '--log-file', logFile, '--disable_telemetry'],
    { env: cleanEnv, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true }
  );

  const pending = new Map();
  let nextId = 1;
  let stdoutBuf = '';
  let exited = false;
  const failAll = (err) => {
    for (const item of pending.values()) { clearTimeout(item.timer); item.reject(err); }
    pending.clear();
  };
  child.on('exit', () => { exited = true; failAll(new Error('T3 ACP 进程已退出')); });
  child.on('error', (err) => { exited = true; failAll(err); });
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdoutBuf += chunk;
    if (stdoutBuf.length > 1024 * 1024) stdoutBuf = stdoutBuf.slice(-65536);
    for (;;) {
      const idx = stdoutBuf.indexOf('\n');
      if (idx < 0) break;
      const line = stdoutBuf.slice(0, idx).trim();
      stdoutBuf = stdoutBuf.slice(idx + 1);
      if (!line) continue;
      try {
        const msg = JSON.parse(line);
        if (msg && msg.id && pending.has(msg.id)) {
          const item = pending.get(msg.id);
          pending.delete(msg.id);
          clearTimeout(item.timer);
          if (msg.error) item.reject(new Error(msg.error.message || 'ACP error'));
          else item.resolve(msg.result);
        }
      } catch {}
    }
  });

  const rpc = (method, params, timeoutMs = 12000) => new Promise((resolve, reject) => {
    if (exited) { reject(new Error('T3 ACP 进程已退出')); return; }
    const id = nextId++;
    const timer = setTimeout(() => {
      if (pending.has(id)) { pending.delete(id); reject(new Error(`ACP ${method} 超时`)); }
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer });
    try {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    } catch (err) {
      pending.delete(id);
      clearTimeout(timer);
      reject(err);
    }
  });

  const close = () => {
    try { child.kill(); } catch {}
    failAll(new Error('T3 ACP 会话已关闭'));
    try { if (fs.existsSync(logFile)) fs.unlinkSync(logFile); } catch {}
  };

  try {
    await rpc('initialize', {
      protocolVersion: 1,
      clientCapabilities: {},
      clientInfo: { name: 'obsidian-prism-t3code', version: '1.0.9' },
    });
    const authRes = await rpc('authenticate', { methodId: 'oauth-personal' });
    let port = null;
    let logEmail = '';
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      if (fs.existsSync(logFile)) {
        const logText = fs.readFileSync(logFile, 'utf8');
        port = parseAcpHttpPort(logText);
        logEmail = parseAcpEmail(logText);
        if (port) break;
      }
      await new Promise((r) => setTimeout(r, 80));
    }
    if (!port) throw new Error('未能解析 T3 Antigravity ACP 本地端口');
    const plan = authRes?._meta?.antigravity?.tier?.name || '';
    return { provDir, port, logEmail, plan, isAlive: () => !exited, close };
  } catch (err) {
    close();
    throw err;
  }
}

async function querySessionQuota(session, force) {
  const quotaReq = force ? { forceRefresh: true } : {};
  const [statusRaw, quotaRaw] = await Promise.all([
    postLoopbackRpc(session.port, 'GetUserStatus', {}).catch(() => null),
    postLoopbackRpc(session.port, 'RetrieveUserQuotaSummary', quotaReq).catch((err) => (
      force ? postLoopbackRpc(session.port, 'RetrieveUserQuotaSummary', {}) : Promise.reject(err)
    )),
  ]);
  const now = Date.now();
  const groups = quotaMetrics(quotaRaw, now);
  const email = statusRaw?.userStatus?.email || session.logEmail || '';
  const plan = session.plan || statusRaw?.userStatus?.planStatus?.planInfo?.planName || '';
  return { groups, account: { email, plan }, fetchedAt: now };
}

export class T3QuotaClient {
  constructor({ t3Root = path.join(os.homedir(), '.t3'), cacheTtlMs = 15000, idleMs = SESSION_IDLE_MS } = {}) {
    this.t3Root = t3Root;
    this.cacheTtlMs = cacheTtlMs;
    this.idleMs = idleMs;
    this.cache = { at: 0, groups: [], account: null, error: null };
    this._inFlight = null;
    this._session = null;
    this._idleTimer = null;
  }

  _armIdle() {
    if (this._idleTimer) clearTimeout(this._idleTimer);
    this._idleTimer = setTimeout(() => this.dispose(), this.idleMs);
    this._idleTimer.unref?.();
  }

  dispose() {
    if (this._idleTimer) { clearTimeout(this._idleTimer); this._idleTimer = null; }
    if (this._session) { this._session.close(); this._session = null; }
  }

  async _ensureSession() {
    const agyBin = resolveT3AgyBinary(this.t3Root);
    if (!agyBin) throw new Error('未找到 T3 Code 内置 antigravity-acp 工具');
    const providers = discoverT3AntigravityProviders(this.t3Root);
    if (!providers.length) throw new Error('T3 Code 尚未登录 Antigravity 账号');
    const provDir = providers[0].provDir;
    if (this._session && (!this._session.isAlive() || this._session.provDir !== provDir)) {
      this._session.close();
      this._session = null;
    }
    if (!this._session) this._session = await startAcpSession(agyBin, provDir);
    return this._session;
  }

  async _queryOnce(force) {
    const session = await this._ensureSession();
    try {
      return await querySessionQuota(session, force);
    } catch (err) {
      // Stale or crashed session: rebuild once and retry.
      if (this._session === session) { session.close(); this._session = null; }
      const fresh = await this._ensureSession();
      return querySessionQuota(fresh, force);
    }
  }

  async fetchQuota(force = false) {
    const now = Date.now();
    if (!force && this.cache.groups.length > 0 && now - this.cache.at < this.cacheTtlMs) {
      return { ok: true, groups: this.cache.groups, account: this.cache.account, fetchedAt: this.cache.at, cached: true };
    }
    if (this._inFlight) return this._inFlight;

    this._inFlight = (async () => {
      try {
        const res = await this._queryOnce(force);
        this.cache = { at: res.fetchedAt, groups: res.groups, account: res.account, error: null };
        return { ok: true, groups: res.groups, account: res.account, fetchedAt: res.fetchedAt, cached: false };
      } catch (err) {
        const msg = String(err && err.message ? err.message : err);
        this.cache.error = msg;
        return { ok: this.cache.groups.length > 0, groups: this.cache.groups, account: this.cache.account, fetchedAt: this.cache.at, error: msg };
      } finally {
        this._armIdle();
        this._inFlight = null;
      }
    })();

    return this._inFlight;
  }
}
