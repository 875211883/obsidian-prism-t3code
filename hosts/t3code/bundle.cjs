// T3 Code Obsidian Prism bundle compiler: reuses Prism core engines + T3 Code host runtime.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { minifyCss } = require('../../src/compiler/css-pack.cjs');
const { sha256Text, readPkgVersionSafe } = require('../../src/utils/fs-safe.cjs');
const { T3_SELECTORS } = require('./selectors.cjs');
const { readConfig } = require('./config.cjs');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const HOST_RUNTIME_DIR = path.join(__dirname, 'runtime');
const STYLE_ID = 't3-obsidian-prism-style';

const REUSED_ENGINES = Object.freeze([
  'motion-engine.js',
  'smooth-caret.js',
  'vial-core.js',
  'ripple-core.js',
  'conv-aura.js',
  'prism-rim-canvas.js',
  'dual-mascot-rig.js',
]);

const HOST_RUNTIME_PARTS = Object.freeze([
  't3-bridge.js',
  't3-features.js',
  't3-pulse-panel.js',
  't3-periodic-picker.js',
  't3-wallpaper.js',
  't3-mascot-bond.js',
  't3-ai-tools.js',
  't3-settings.js',
]);

function readFileLf(filePath) {
  return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
}

// Memoize the compiled bundle: the daemon polls every ~2s, so skip re-reading and re-minifying
// sources unless the config or any source file mtime actually changed.
let bundleMemo = { sig: '', value: null };

function bundleSignature(cfg) {
  const files = [
    path.join(HOST_RUNTIME_DIR, 't3-style.css'),
    path.join(HOST_RUNTIME_DIR, 't3-modules.css'),
    ...REUSED_ENGINES.map((rel) => path.join(REPO_ROOT, rel)),
    ...HOST_RUNTIME_PARTS.map((rel) => path.join(HOST_RUNTIME_DIR, rel)),
  ];
  let mt = '';
  for (const f of files) {
    try { mt += `${fs.statSync(f).mtimeMs},`; } catch { mt += '0,'; }
  }
  return `${JSON.stringify(cfg)}|${mt}`;
}

function buildT3Bundle(configOverride = null) {
  const cfg = configOverride && typeof configOverride === 'object' ? configOverride : readConfig();
  const sig = bundleSignature(cfg);
  if (bundleMemo.value && bundleMemo.sig === sig) return bundleMemo.value;
  const value = compileT3Bundle(cfg);
  bundleMemo = { sig, value };
  return value;
}

function compileT3Bundle(cfg) {
  const version = readPkgVersionSafe(REPO_ROOT);
  const rawCss = `${readFileLf(path.join(HOST_RUNTIME_DIR, 't3-style.css'))}\n${readFileLf(path.join(HOST_RUNTIME_DIR, 't3-modules.css'))}`;
  const minCss = minifyCss(rawCss);

  const engineChunks = REUSED_ENGINES.map((rel) => {
    const abs = path.join(REPO_ROOT, rel);
    return `/* engine:${rel} */\n${readFileLf(abs)}`;
  });

  const hostChunks = HOST_RUNTIME_PARTS.map((rel) => {
    const abs = path.join(HOST_RUNTIME_DIR, rel);
    return `/* host:${rel} */\n${readFileLf(abs)}`;
  });

  const codeSource = `${minCss}\n${engineChunks.join('\n')}\n${hostChunks.join('\n')}`;
  const codeHash = sha256Text(codeSource).slice(0, 16);

  const expression = `(() => {
  try {
    const PREV = window.__t3PrismRuntime;
    const NEXT_HASH = ${JSON.stringify(codeHash)};
    const NEXT_CFG = ${JSON.stringify(cfg)};
    const STYLE_ID = ${JSON.stringify(STYLE_ID)};
    const VERSION = ${JSON.stringify(version)};
    const SELECTORS = ${JSON.stringify(T3_SELECTORS)};
    if (PREV && PREV.codeHash === NEXT_HASH && typeof PREV.updateConfig === 'function') {
      PREV.updateConfig(NEXT_CFG);
      return { status: 'updated', version: VERSION, codeHash: NEXT_HASH };
    }
    if (PREV && typeof PREV.teardown === 'function') {
      try { PREV.teardown(); } catch {}
    }
    let styleEl = document.getElementById(STYLE_ID);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = STYLE_ID;
      (document.head || document.documentElement).appendChild(styleEl);
    }
    styleEl.textContent = ${JSON.stringify(minCss)};
    window.__t3PrismBootstrap = {
      version: VERSION,
      codeHash: NEXT_HASH,
      styleId: STYLE_ID,
      config: NEXT_CFG,
      selectors: SELECTORS,
    };
${engineChunks.join('\n')}
${hostChunks.join('\n')}
    if (window.__t3PrismRuntime && typeof window.__t3PrismRuntime.start === 'function') {
      window.__t3PrismRuntime.start(NEXT_CFG);
    }
    return { status: 'injected', version: VERSION, codeHash: NEXT_HASH };
  } catch (err) {
    return { status: 'error', message: String(err && err.stack ? err.stack : err) };
  }
})()`;

  return {
    version,
    codeHash,
    expression,
    bytes: Buffer.byteLength(expression, 'utf8'),
  };
}

function buildT3TeardownExpression() {
  return `(() => {
  try {
    if (window.__t3PrismRuntime && typeof window.__t3PrismRuntime.teardown === 'function') {
      window.__t3PrismRuntime.teardown();
    }
    const st = document.getElementById(${JSON.stringify(STYLE_ID)});
    if (st && st.parentNode) st.parentNode.removeChild(st);
    const root = document.documentElement;
    if (root) {
      for (const attr of Array.from(root.attributes)) {
        if (attr.name.startsWith('data-t3-prism') || attr.name.startsWith('data-ag-cs-')) {
          root.removeAttribute(attr.name);
        }
      }
    }
    delete window.__t3PrismRuntime;
    delete window.__t3PrismBootstrap;
    return { status: 'removed' };
  } catch (err) {
    return { status: 'error', message: String(err && err.message ? err.message : err) };
  }
})()`;
}

module.exports = {
  STYLE_ID,
  REUSED_ENGINES,
  HOST_RUNTIME_PARTS,
  buildT3Bundle,
  buildT3TeardownExpression,
};
