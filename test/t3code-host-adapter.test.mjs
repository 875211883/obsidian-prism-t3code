import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { normalizeConfig, DEFAULT_CONFIG } = require('../hosts/t3code/config.cjs');
const { buildT3Bundle, buildT3TeardownExpression } = require('../hosts/t3code/bundle.cjs');
const { isT3CodeShortcut, appendT3CdpFlag, stripT3CdpFlag } = require('../hosts/t3code/install.cjs');
const { isT3CodeTarget } = await import('../hosts/t3code/daemon.mjs');
const { parseAcpHttpPort, parseAcpEmail } = await import('../hosts/t3code/t3-quota.mjs');
const { packAsarWithReplacements, readAsarFile, parseAsarHeader } = require('../hosts/t3code/asar-patch.cjs');

test('t3code config normalizes valid values and rejects invalid input', () => {
  const cfg = normalizeConfig({
    palette: 'warm',
    lightPreset: 'alabaster',
    mascot: 'quad-minis',
    ambientIntensity: 150,
    motionLevel: 'invalid',
    effortSlider: false,
    effortByModel: { 'Gemini 4 Hydrogen': 'High' },
  });
  assert.equal(cfg.palette, 'warm');
  assert.equal(cfg.lightPreset, 'alabaster');
  assert.equal(cfg.mascot, 'quad-minis');
  assert.equal(cfg.ambientIntensity, 100);
  assert.equal(cfg.motionLevel, DEFAULT_CONFIG.motionLevel);
  assert.equal(cfg.effortSlider, false);
  assert.deepEqual(cfg.effortByModel, { 'Gemini 4 Hydrogen': 'High' });
});

test('t3code bundle compiles valid JS syntax and teardown expression', () => {
  const bundle = buildT3Bundle(DEFAULT_CONFIG);
  assert.ok(bundle.bytes > 20000);
  assert.ok(bundle.codeHash.length >= 8);
  assert.doesNotThrow(() => new vm.Script(bundle.expression));
  assert.doesNotThrow(() => new vm.Script(buildT3TeardownExpression()));
});

test('t3code target & shortcut filters match T3 Code and reject Antigravity/DevTools', () => {
  assert.equal(isT3CodeTarget({ type: 'page', url: 't3code://app/#/draft/1', webSocketDebuggerUrl: 'ws://127.0.0.1:9333/devtools/page/1' }), true);
  assert.equal(isT3CodeTarget({ type: 'page', url: 'devtools://devtools/bundled/inspector.html', webSocketDebuggerUrl: 'ws://127.0.0.1:9333/devtools/page/2' }), false);
  assert.equal(isT3CodeTarget({ type: 'page', url: 'vscode-file://vscode-app/index.html', webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/page/3' }), false);
  assert.equal(isT3CodeShortcut({ lnkPath: 'C:\\Users\\x\\Desktop\\T3 Code (Beta).lnk', targetPath: 'C:\\Users\\x\\AppData\\Local\\Programs\\t3code\\T3 Code (Beta).exe' }), true);
  assert.equal(isT3CodeShortcut({ lnkPath: 'C:\\Users\\x\\Desktop\\Antigravity.lnk', targetPath: 'C:\\Program Files\\Antigravity\\Antigravity.exe' }), false);
  assert.equal(appendT3CdpFlag('', 9333), '--remote-debugging-port=9333');
  assert.equal(appendT3CdpFlag('--foo --remote-debugging-port=9222', 9333), '--foo --remote-debugging-port=9333');
  assert.equal(stripT3CdpFlag('--foo --remote-debugging-port=9333 --bar'), '--foo --bar');
});

test('t3code quota ACP log parser extracts plain HTTP port (ignoring HTTPS) and account email', () => {
  const sample = [
    'I1212 16:50:01.999 Language server listening on random port at 56173 for HTTPS (gRPC)',
    'I1212 16:50:02.000 Language server listening on random port at 56174 for HTTP',
    'I1212 16:50:02.614 applyAuthResult: email=alice@example.com, authMethod=consumer, quotaProject=',
  ].join('\n');
  assert.equal(parseAcpHttpPort(sample), 56174);
  assert.equal(parseAcpEmail(sample), 'alice@example.com');
  assert.equal(parseAcpHttpPort('listening on random port at 56173 for HTTPS (gRPC)'), null);
});

test('t3code pure-Node ASAR patcher round-trips replaced files and recalculates integrity', () => {
  const payloadA = Buffer.from('console.log("orig");', 'utf8');
  const payloadB = Buffer.from('keep-me', 'utf8');
  const meta = {
    files: {
      'a.cjs': { size: payloadA.length, offset: '0', integrity: { algorithm: 'SHA256', hash: 'old', blockSize: 4194304, blocks: ['old'] } },
      'b.txt': { size: payloadB.length, offset: String(payloadA.length) },
    },
  };
  const jsonBuf = Buffer.from(JSON.stringify(meta), 'utf8');
  const pad = (4 - (jsonBuf.length % 4)) % 4;
  const aligned = jsonBuf.length + pad;
  const hdr = Buffer.alloc(16 + aligned, 0);
  hdr.writeUInt32LE(4, 0);
  hdr.writeUInt32LE(8 + aligned, 4);
  hdr.writeUInt32LE(4 + aligned, 8);
  hdr.writeUInt32LE(jsonBuf.length, 12);
  jsonBuf.copy(hdr, 16);
  const orig = Buffer.concat([hdr, payloadA, payloadB]);

  const patched = packAsarWithReplacements(orig, { 'a.cjs': '/* hook */\nconsole.log("orig");' });
  const parsed = parseAsarHeader(patched);
  assert.equal(readAsarFile(patched, 'a.cjs').toString('utf8'), '/* hook */\nconsole.log("orig");');
  assert.equal(readAsarFile(patched, 'b.txt').toString('utf8'), 'keep-me');
  assert.notEqual(parsed.meta.files['a.cjs'].integrity.hash, 'old');
});
