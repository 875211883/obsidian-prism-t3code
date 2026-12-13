// Pure-Node Electron ASAR reader, patcher, backup & restore (zero external dependencies).
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const BOOT_MARKER = '/* __T3_OBSIDIAN_PRISM_BOOT__ */';
const PRELOAD_MARKER = '/* __T3_OBSIDIAN_PRISM_PRELOAD__ */';
const BLOCK_SIZE = 4 * 1024 * 1024;

function findT3AsarPath() {
  const localApp = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(localApp, 'Programs', 't3code', 'resources', 'app.asar'),
    path.join(localApp, 'Programs', 'T3 Code', 'resources', 'app.asar'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return '';
}

function getBackupPath(asarPath) {
  return `${asarPath}.obsidian-prism.bak`;
}

function parseAsarHeader(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) throw new Error('Invalid ASAR buffer');
  const headerBufSize = buf.readUInt32LE(4);
  const jsonLen = buf.readUInt32LE(12);
  if (16 + jsonLen > buf.length) throw new Error('Corrupt ASAR header length');
  const meta = JSON.parse(buf.subarray(16, 16 + jsonLen).toString('utf8'));
  const dataOffset = 8 + headerBufSize;
  return { meta, dataOffset };
}

function computeIntegrity(fileBuf) {
  const hash = crypto.createHash('sha256').update(fileBuf).digest('hex');
  const blocks = [];
  if (fileBuf.length === 0) {
    blocks.push(hash);
  } else {
    for (let off = 0; off < fileBuf.length; off += BLOCK_SIZE) {
      const slice = fileBuf.subarray(off, Math.min(fileBuf.length, off + BLOCK_SIZE));
      blocks.push(crypto.createHash('sha256').update(slice).digest('hex'));
    }
  }
  return { algorithm: 'SHA256', hash, blockSize: BLOCK_SIZE, blocks };
}

function getAsarEntry(meta, relPath) {
  const parts = String(relPath).split('/').filter(Boolean);
  let cur = meta;
  for (const part of parts) {
    if (!cur || !cur.files || !cur.files[part]) return null;
    cur = cur.files[part];
  }
  return cur;
}

function readAsarFile(buf, relPath) {
  const { meta, dataOffset } = parseAsarHeader(buf);
  const entry = getAsarEntry(meta, relPath);
  if (!entry || entry.files || entry.unpacked) return null;
  const off = dataOffset + Number(entry.offset || 0);
  return buf.subarray(off, off + Number(entry.size || 0));
}

function packAsarWithReplacements(origBuf, replacements) {
  const { meta, dataOffset } = parseAsarHeader(origBuf);
  const chunks = [];
  let cursor = 0;

  function rebuildNode(node, prefix = '') {
    if (!node || !node.files) return;
    for (const [name, child] of Object.entries(node.files)) {
      const rel = prefix ? `${prefix}/${name}` : name;
      if (child.files) {
        rebuildNode(child, rel);
      } else if (!child.unpacked && child.offset !== undefined) {
        let payload;
        if (Object.prototype.hasOwnProperty.call(replacements, rel)) {
          payload = Buffer.isBuffer(replacements[rel])
            ? replacements[rel]
            : Buffer.from(String(replacements[rel]), 'utf8');
        } else {
          const start = dataOffset + Number(child.offset || 0);
          const end = start + Number(child.size || 0);
          payload = origBuf.subarray(start, end);
        }
        child.offset = String(cursor);
        child.size = payload.length;
        if (child.integrity) child.integrity = computeIntegrity(payload);
        chunks.push(payload);
        cursor += payload.length;
      }
    }
  }

  rebuildNode(meta);
  const jsonBuf = Buffer.from(JSON.stringify(meta), 'utf8');
  const padLen = (4 - (jsonBuf.length % 4)) % 4;
  const alignedJsonLen = jsonBuf.length + padLen;
  const headerSize = 4 + 4 + alignedJsonLen;
  const header = Buffer.alloc(16 + alignedJsonLen, 0);
  header.writeUInt32LE(4, 0);
  header.writeUInt32LE(headerSize, 4);
  header.writeUInt32LE(4 + alignedJsonLen, 8);
  header.writeUInt32LE(jsonBuf.length, 12);
  jsonBuf.copy(header, 16);
  return Buffer.concat([header, ...chunks]);
}

function buildBootPatch(origText) {
  if (origText.includes(BOOT_MARKER)) return origText;
  const hookLine = [
    BOOT_MARKER,
    'try { require(require("path").join(require("os").homedir(), ".t3", "obsidian-prism", "electron-hook.cjs")); } catch {}',
  ].join('\n');
  return `${hookLine}\n${origText}`;
}

function buildPreloadPatch(origText) {
  if (origText.includes(PRELOAD_MARKER)) return origText;
  const snippet = [
    '',
    PRELOAD_MARKER,
    'try {',
    '  const __t3El = require("electron");',
    '  if (__t3El && __t3El.contextBridge && __t3El.ipcRenderer) {',
    '    __t3El.contextBridge.exposeInMainWorld("__t3PrismIpc", (payload) => __t3El.ipcRenderer.invoke("t3-prism:rpc", payload));',
    '  }',
    '} catch {}',
    '',
  ].join('\n');
  return `${origText}${snippet}`;
}

function isAsarPatched(asarPath) {
  try {
    const buf = fs.readFileSync(asarPath);
    const boot = readAsarFile(buf, 'apps/desktop/dist-electron/boot.cjs');
    const preload = readAsarFile(buf, 'apps/desktop/dist-electron/preload.cjs');
    return Boolean(boot && preload && boot.toString('utf8').includes(BOOT_MARKER) && preload.toString('utf8').includes(PRELOAD_MARKER));
  } catch {
    return false;
  }
}

function patchT3Asar(asarPath = findT3AsarPath()) {
  if (!asarPath || !fs.existsSync(asarPath)) {
    throw new Error('未找到 T3 Code 的 app.asar，请确认已安装 T3 Code 桌面版。');
  }
  const bakPath = getBackupPath(asarPath);
  const origBuf = fs.readFileSync(asarPath);
  const bootBuf = readAsarFile(origBuf, 'apps/desktop/dist-electron/boot.cjs');
  const preloadBuf = readAsarFile(origBuf, 'apps/desktop/dist-electron/preload.cjs');
  if (!bootBuf || !preloadBuf) {
    throw new Error('app.asar 内部结构不匹配（缺少 boot.cjs 或 preload.cjs）。');
  }
  const bootText = bootBuf.toString('utf8');
  const preloadText = preloadBuf.toString('utf8');

  if (!fs.existsSync(bakPath) && !bootText.includes(BOOT_MARKER)) {
    fs.copyFileSync(asarPath, bakPath);
  }

  const nextBoot = buildBootPatch(bootText);
  const nextPreload = buildPreloadPatch(preloadText);
  const patchedBuf = packAsarWithReplacements(origBuf, {
    'apps/desktop/dist-electron/boot.cjs': nextBoot,
    'apps/desktop/dist-electron/preload.cjs': nextPreload,
  });

  // Sanity-verify the newly packed ASAR header before replacing
  parseAsarHeader(patchedBuf);
  const tmpPath = `${asarPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, patchedBuf);
  fs.renameSync(tmpPath, asarPath);
  return { ok: true, asarPath, backupPath: bakPath, bytes: patchedBuf.length };
}

function restoreT3Asar(asarPath = findT3AsarPath()) {
  if (!asarPath) return { ok: true, restored: false, reason: 'asar-not-found' };
  const bakPath = getBackupPath(asarPath);
  if (!fs.existsSync(bakPath)) return { ok: true, restored: false, reason: 'backup-not-found' };
  fs.copyFileSync(bakPath, asarPath);
  try { fs.unlinkSync(bakPath); } catch {}
  return { ok: true, restored: true, asarPath };
}

module.exports = {
  BOOT_MARKER,
  PRELOAD_MARKER,
  findT3AsarPath,
  getBackupPath,
  parseAsarHeader,
  readAsarFile,
  packAsarWithReplacements,
  isAsarPatched,
  patchT3Asar,
  restoreT3Asar,
};
