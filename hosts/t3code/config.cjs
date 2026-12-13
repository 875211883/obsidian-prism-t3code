// T3 Code Obsidian Prism config store, read-only T3 usage/model readers, and custom CSS loader.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const T3_HOME_DIR = path.join(os.homedir(), '.t3');
const T3_PRISM_DIR = path.join(T3_HOME_DIR, 'obsidian-prism');
const CONFIG_PATH = path.join(T3_PRISM_DIR, 'config.json');
const CUSTOM_CSS_PATH = path.join(T3_PRISM_DIR, 'custom.css');
const PORT_FILE = path.join(T3_PRISM_DIR, '.cdp-port');
const PID_FILE = path.join(T3_PRISM_DIR, '.daemon.pid');
const SHORTCUT_BACKUP_FILE = path.join(T3_PRISM_DIR, 'shortcut-backups.json');
const ANTIGRAVITY_LLM_PROFILES_PATH = path.join(
  os.homedir(), '.gemini', 'config', 'plugins', 'obsidian-prism', 'llm-profiles.json'
);
const DEFAULT_CDP_PORT = 9333;

const DEFAULT_CONFIG = Object.freeze({
  enabled: true,
  palette: 'obsidian',
  lightPreset: 'crystal',
  themeOverride: 'auto',
  accentTone: 'follow',
  motionLevel: 'ultra',
  ambientGlow: true,
  homeRipple: true,
  convAura: true,
  homeStudio: true,
  prismRim: true,
  holidaySnow: false,
  wallpaperMode: 'off',
  wallpaperBlur: 12,
  wallpaperOpacity: 28,
  mascot: 'quad-minis',
  mascotBond: true,
  bondHearts: 0,
  ambientIntensity: 100,
  cornerStyle: 'balanced',
  userBubbleStyle: 'classic',
  sidebarRestyle: true,
  composerRestyle: true,
  smoothCaret: true,
  streamChoreography: true,
  periodicPicker: '2d',
  effortSlider: true,
  effortMemory: true,
  telemetryVial: true,
  promptEnhancer: true,
  thoughtTranslate: true,
  thoughtEnhancer: true,
  composerDrafts: true,
  contextGuard: true,
  compactThreshold: 80,
  contextMenu: true,
  customCssEnabled: false,
  chatFont: 'default',
  codeFont: 'default',
  uiFontSize: 'default',
  effortByModel: {},
  favoriteModels: [],
});

const ENUM_VALIDATORS = Object.freeze({
  palette: new Set(['obsidian', 'warm', 'host']),
  lightPreset: new Set(['crystal', 'alabaster']),
  themeOverride: new Set(['auto', 'dark', 'light']),
  accentTone: new Set(['follow', 'cobalt', 'iris', 'amber', 'mono']),
  motionLevel: new Set(['ultra', 'balanced', 'reduced', 'off']),
  wallpaperMode: new Set(['off', 'aurora', 'prism-blinds', 'nebula']),
  mascot: new Set(['quad-minis', 'dual', 'clawd', 'cat', 'off']),
  periodicPicker: new Set(['2d', '3d', 'off']),
  cornerStyle: new Set(['sharp', 'balanced', 'soft']),
  userBubbleStyle: new Set(['classic', 'glass', 'minimal']),
  chatFont: new Set(['default', 'google-sans', 'inter', 'serif']),
  codeFont: new Set(['default', 'jetbrains', 'cascadia', 'fira']),
  uiFontSize: new Set(['compact', 'default', 'large']),
});

const BOOL_KEYS = new Set([
  'enabled', 'ambientGlow', 'homeRipple', 'convAura', 'homeStudio', 'prismRim',
  'holidaySnow', 'mascotBond', 'sidebarRestyle', 'composerRestyle', 'smoothCaret',
  'streamChoreography', 'effortSlider', 'effortMemory', 'telemetryVial',
  'promptEnhancer', 'thoughtTranslate', 'thoughtEnhancer', 'composerDrafts',
  'contextGuard', 'contextMenu', 'customCssEnabled',
]);

function normalizeConfig(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const out = { ...DEFAULT_CONFIG, effortByModel: {}, favoriteModels: [] };
  for (const [k, allowed] of Object.entries(ENUM_VALIDATORS)) {
    if (typeof src[k] === 'string' && allowed.has(src[k])) out[k] = src[k];
  }
  for (const k of BOOL_KEYS) {
    if (typeof src[k] === 'boolean') out[k] = src[k];
  }
  if (typeof src.ambientIntensity === 'number' && Number.isFinite(src.ambientIntensity)) {
    out.ambientIntensity = Math.max(0, Math.min(100, Math.round(src.ambientIntensity)));
  }
  if (typeof src.wallpaperBlur === 'number' && Number.isFinite(src.wallpaperBlur)) {
    out.wallpaperBlur = Math.max(0, Math.min(40, Math.round(src.wallpaperBlur)));
  }
  if (typeof src.wallpaperOpacity === 'number' && Number.isFinite(src.wallpaperOpacity)) {
    out.wallpaperOpacity = Math.max(5, Math.min(90, Math.round(src.wallpaperOpacity)));
  }
  if (typeof src.bondHearts === 'number' && Number.isFinite(src.bondHearts)) {
    out.bondHearts = Math.max(0, Math.min(99999, Math.round(src.bondHearts)));
  }
  if (typeof src.compactThreshold === 'number' && Number.isFinite(src.compactThreshold)) {
    out.compactThreshold = Math.max(40, Math.min(98, Math.round(src.compactThreshold)));
  }
  if (src.effortByModel && typeof src.effortByModel === 'object' && !Array.isArray(src.effortByModel)) {
    const clean = {};
    for (const [m, lvl] of Object.entries(src.effortByModel).slice(0, 64)) {
      if (typeof m === 'string' && m.length > 0 && m.length <= 120 && typeof lvl === 'string' && lvl.length <= 24) {
        clean[m] = lvl;
      }
    }
    out.effortByModel = clean;
  }
  if (Array.isArray(src.favoriteModels)) {
    out.favoriteModels = src.favoriteModels
      .filter((s) => typeof s === 'string' && s.length > 0 && s.length <= 120)
      .slice(0, 40);
  }
  return out;
}

function ensurePrismDir() {
  fs.mkdirSync(T3_PRISM_DIR, { recursive: true });
}

function readConfig() {
  try {
    const txt = fs.readFileSync(CONFIG_PATH, 'utf8').replace(/^\uFEFF/, '');
    return normalizeConfig(JSON.parse(txt));
  } catch {
    return normalizeConfig({});
  }
}

function writeConfig(patch) {
  ensurePrismDir();
  const merged = normalizeConfig({ ...readConfig(), ...(patch && typeof patch === 'object' ? patch : {}) });
  const tmp = `${CONFIG_PATH}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(merged, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmp, CONFIG_PATH);
  return merged;
}

function readCustomCss() {
  try {
    if (!fs.existsSync(CUSTOM_CSS_PATH)) return '';
    const st = fs.statSync(CUSTOM_CSS_PATH);
    if (st.size > 256 * 1024) return '';
    return fs.readFileSync(CUSTOM_CSS_PATH, 'utf8');
  } catch {
    return '';
  }
}

function writeCustomCss(cssText) {
  ensurePrismDir();
  const safe = String(cssText || '').slice(0, 256 * 1024);
  fs.writeFileSync(CUSTOM_CSS_PATH, safe, { encoding: 'utf8', mode: 0o600 });
  return safe;
}

function readCdpPort() {
  const envPort = Number(process.env.T3_PRISM_CDP_PORT);
  if (Number.isInteger(envPort) && envPort >= 1024 && envPort <= 65535) return envPort;
  try {
    const raw = Number(fs.readFileSync(PORT_FILE, 'utf8').trim());
    if (Number.isInteger(raw) && raw >= 1024 && raw <= 65535) return raw;
  } catch {}
  return DEFAULT_CDP_PORT;
}

function writeCdpPort(port) {
  const p = Number(port);
  if (!Number.isInteger(p) || p < 1024 || p > 65535) throw new RangeError(`Invalid CDP port: ${port}`);
  ensurePrismDir();
  fs.writeFileSync(PORT_FILE, `${p}\n`, { encoding: 'utf8', mode: 0o600 });
  return p;
}

function readT3UsageSummary() {
  const userDataDir = path.join(T3_HOME_DIR, 'userdata');
  const out = {
    totalTokens: 0,
    inputTokens: 0,
    cacheReadTokens: 0,
    outputTokens: 0,
    cacheHitPct: 0,
    tokens5h: 0,
    tokens7d: 0,
    sessions: 0,
    source: 'none',
    updatedAt: null,
  };
  try {
    if (!fs.existsSync(userDataDir)) return out;
    const files = fs.readdirSync(userDataDir).filter((f) => /^usage-scan-cache.*\.json$/i.test(f)).sort().reverse();
    if (!files.length) return out;
    const target = path.join(userDataDir, files[0]);
    const st = fs.statSync(target);
    if (st.size > 16 * 1024 * 1024) return out;
    const data = JSON.parse(fs.readFileSync(target, 'utf8'));
    out.source = files[0];
    out.updatedAt = st.mtime.toISOString();

    const now = Date.now();
    const win5h = 5 * 3600 * 1000;
    const win7d = 7 * 86400 * 1000;
    const fileMap = data && typeof data.files === 'object' && !Array.isArray(data.files) ? data.files : null;
    if (fileMap) {
      for (const entry of Object.values(fileMap)) {
        const rows = Array.isArray(entry?.r) ? entry.r : [];
        if (rows.length) out.sessions += 1;
        for (const row of rows) {
          if (!Array.isArray(row) || row.length < 7) continue;
          const ts = Number(row[0]) || 0;
          const inp = Number(row[3]) || 0;
          const cacheR = Number(row[4]) || 0;
          const cacheW = Number(row[5]) || 0;
          const outp = Number(row[6]) || 0;
          const tot = inp + cacheR + cacheW + outp;
          if (tot <= 0) continue;
          out.inputTokens += inp;
          out.cacheReadTokens += cacheR;
          out.outputTokens += outp;
          out.totalTokens += tot;
          if (ts > 0) {
            const age = now - ts;
            if (age >= -60000 && age <= win5h) out.tokens5h += tot;
            if (age >= -60000 && age <= win7d) out.tokens7d += tot;
          }
        }
      }
      const denom = out.inputTokens + out.cacheReadTokens;
      out.cacheHitPct = denom > 0 ? Math.round((out.cacheReadTokens / denom) * 100) : 0;
      return out;
    }
  } catch {}
  return out;
}

function readT3ModelManifest() {
  const manifestPath = path.join(T3_HOME_DIR, 'userdata', 'model-manifest.json');
  try {
    if (!fs.existsSync(manifestPath)) return [];
    const st = fs.statSync(manifestPath);
    if (st.size > 2 * 1024 * 1024) return [];
    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const providers = raw?.manifest?.providers || raw?.providers || {};
    const models = [];
    for (const [provKey, provObj] of Object.entries(providers)) {
      const list = Array.isArray(provObj?.models) ? provObj.models : [];
      for (const m of list) {
        if (!m || typeof m !== 'object') continue;
        const id = String(m.slug || m.id || '').trim();
        const name = String(m.name || m.label || id).trim();
        if (!id || !name) continue;
        models.push({
          id,
          name,
          provider: provKey,
          status: String(m.status || 'current'),
          contextWindow: Number(m.contextWindow || m.context_window || m.maxInputTokens || 0) || (provKey === 'antigravity' ? 1000000 : 200000),
        });
      }
    }
    models.sort((a, b) => (a.status === 'current' ? 0 : 1) - (b.status === 'current' ? 0 : 1));
    return models.slice(0, 80);
  } catch {
    return [];
  }
}

function readActiveLlmProfileSummary() {
  const candidates = [
    path.join(T3_PRISM_DIR, 'llm-profiles.json'),
    ANTIGRAVITY_LLM_PROFILES_PATH,
  ];
  for (const p of candidates) {
    try {
      if (!fs.existsSync(p)) continue;
      const raw = JSON.parse(fs.readFileSync(p, 'utf8'));
      const list = Array.isArray(raw.profiles) ? raw.profiles.filter((x) => x && x.enabled !== false && x.baseUrl && x.apiKey) : [];
      if (!list.length) continue;
      const primary = list[0];
      return {
        available: true,
        source: path.basename(path.dirname(p)),
        name: String(primary.name || 'LLM Profile'),
        model: String(primary.defaultModel || ''),
        protocol: String(primary.protocol || 'openai-compat'),
        _profile: primary,
      };
    } catch {}
  }
  return { available: false, source: 'none', name: '', model: '', protocol: '', _profile: null };
}

module.exports = {
  T3_HOME_DIR,
  T3_PRISM_DIR,
  CONFIG_PATH,
  CUSTOM_CSS_PATH,
  PORT_FILE,
  PID_FILE,
  SHORTCUT_BACKUP_FILE,
  DEFAULT_CDP_PORT,
  DEFAULT_CONFIG,
  normalizeConfig,
  ensurePrismDir,
  readConfig,
  writeConfig,
  readCustomCss,
  writeCustomCss,
  readCdpPort,
  writeCdpPort,
  readT3UsageSummary,
  readT3ModelManifest,
  readActiveLlmProfileSummary,
};
