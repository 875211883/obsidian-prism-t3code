// CLI installer / uninstaller / status tool for Obsidian Prism on T3 Code (native Electron app.asar injection).
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {
  getDefaultWindowsShortcutDirs,
  runWindowsShortcutAdapter,
} = require('../../src/platform/win-lnk.cjs');
const { hasRemoteDebuggingPortSwitch } = require('../../src/platform/shortcut-flags.cjs');
const {
  T3_PRISM_DIR,
  PID_FILE,
  SHORTCUT_BACKUP_FILE,
  ensurePrismDir,
  readConfig,
  writeConfig,
} = require('./config.cjs');
const {
  findT3AsarPath,
  getBackupPath,
  isAsarPatched,
  patchT3Asar,
  restoreT3Asar,
} = require('./asar-patch.cjs');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const INSTALLED_APP_DIR = path.join(T3_PRISM_DIR, 'app');
const HOOK_SHIM_PATH = path.join(T3_PRISM_DIR, 'electron-hook.cjs');
const DESKTOP_LAUNCHER_NAME = 'T3 Code (Obsidian Prism).cmd';

function isT3CodeShortcut(entry) {
  const target = String(entry && entry.targetPath ? entry.targetPath : '').toLowerCase();
  const lnkName = path.basename(String(entry && entry.lnkPath ? entry.lnkPath : '')).toLowerCase();
  return target.includes('t3 code') || target.includes('\\t3code\\') || lnkName.includes('t3 code');
}

function appendT3CdpFlag(rawArgs, port) {
  const cleaned = stripT3CdpFlag(rawArgs);
  return cleaned ? `${cleaned} --remote-debugging-port=${port}` : `--remote-debugging-port=${port}`;
}

function stripT3CdpFlag(rawArgs) {
  return String(rawArgs || '').replace(/(?:^|\s)--remote-debugging-port(?:=|\s+)\d+/gi, '').replace(/\s+/g, ' ').trim();
}

function getStartupLauncherPath() {
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  return path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup', 'ObsidianPrism-T3Code.cmd');
}

function getDesktopLauncherPath() {
  const dirs = getDefaultWindowsShortcutDirs();
  const desktop = dirs.find((d) => /desktop/i.test(path.basename(d))) || path.join(os.homedir(), 'Desktop');
  return path.join(desktop, DESKTOP_LAUNCHER_NAME);
}

function cleanupLegacyLaunchers() {
  if (process.platform === 'win32') {
    try { fs.unlinkSync(getStartupLauncherPath()); } catch {}
    try { fs.unlinkSync(getDesktopLauncherPath()); } catch {}
  }
}

function restoreT3Shortcuts() {
  if (process.platform !== 'win32') return { restored: [] };
  const dirs = getDefaultWindowsShortcutDirs();
  const adapter = runWindowsShortcutAdapter(dirs);
  const t3Entries = adapter.entries.filter(isT3CodeShortcut);
  const updates = [];
  for (const entry of t3Entries) {
    const curArgs = String(entry.arguments || '');
    if (hasRemoteDebuggingPortSwitch(curArgs) || curArgs === '[object Object]') {
      const cleaned = curArgs === '[object Object]' ? '' : stripT3CdpFlag(curArgs);
      updates.push({ lnkPath: entry.lnkPath, arguments: cleaned });
    }
  }
  if (updates.length) adapter.applyUpdates(updates);
  try { fs.unlinkSync(SHORTCUT_BACKUP_FILE); } catch {}
  return { restored: updates.map((u) => u.lnkPath) };
}

function stopLegacyDaemon() {
  try {
    const pid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (Number.isInteger(pid) && pid > 0) process.kill(pid, 'SIGTERM');
  } catch {}
  try { fs.unlinkSync(PID_FILE); } catch {}
}

function installRuntimeFiles() {
  ensurePrismDir();
  if (fs.existsSync(INSTALLED_APP_DIR)) {
    fs.rmSync(INSTALLED_APP_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(INSTALLED_APP_DIR, { recursive: true });
  const copyList = [
    'package.json',
    'LICENSE',
    'motion-engine.js',
    'smooth-caret.js',
    'vial-core.js',
    'ripple-core.js',
    'conv-aura.js',
    'prism-rim-canvas.js',
    'dual-mascot-rig.js',
    'hosts',
    'src',
    'vendor',
  ];
  for (const item of copyList) {
    const src = path.join(REPO_ROOT, item);
    if (!fs.existsSync(src)) continue;
    fs.cpSync(src, path.join(INSTALLED_APP_DIR, item), { recursive: true, force: true });
  }
  const shim = [
    '// Auto-generated Obsidian Prism for T3 Code Electron hook loader.',
    "'use strict';",
    'module.exports = require("./app/hosts/t3code/electron-hook.cjs");',
    '',
  ].join('\n');
  fs.writeFileSync(HOOK_SHIM_PATH, shim, 'utf8');
  return { appDir: INSTALLED_APP_DIR, hookShim: HOOK_SHIM_PATH };
}

function removeRuntimeFiles() {
  try { fs.unlinkSync(HOOK_SHIM_PATH); } catch {}
  try { fs.rmSync(INSTALLED_APP_DIR, { recursive: true, force: true }); } catch {}
}

async function runCli() {
  const args = process.argv.slice(2);
  const asarPath = findT3AsarPath();

  if (args.includes('--remove') || args.includes('--uninstall')) {
    stopLegacyDaemon();
    cleanupLegacyLaunchers();
    const shortcuts = restoreT3Shortcuts();
    const asar = restoreT3Asar(asarPath);
    removeRuntimeFiles();
    console.log(JSON.stringify({ ok: true, action: 'remove', asar, shortcuts }, null, 2));
    return;
  }

  if (args.includes('--status')) {
    console.log(JSON.stringify({
      mode: 'asar-native',
      asarPath: asarPath || null,
      asarPatched: asarPath ? isAsarPatched(asarPath) : false,
      backupExists: asarPath ? fs.existsSync(getBackupPath(asarPath)) : false,
      hookInstalled: fs.existsSync(HOOK_SHIM_PATH),
      configDir: T3_PRISM_DIR,
      config: readConfig(),
    }, null, 2));
    return;
  }

  // Default: --install
  stopLegacyDaemon();
  cleanupLegacyLaunchers();
  const shortcuts = restoreT3Shortcuts();
  writeConfig(readConfig());
  const runtime = installRuntimeFiles();
  let asar;
  try {
    asar = patchT3Asar(asarPath);
  } catch (err) {
    const code = err && err.code;
    if (code === 'EBUSY' || code === 'EPERM') {
      throw new Error('app.asar 正在被 T3 Code 占用，请先完全关闭 T3 Code 后再运行 install.bat。');
    }
    throw err;
  }
  console.log(JSON.stringify({
    ok: true,
    action: 'install',
    mode: 'asar-native',
    asar,
    runtime,
    shortcutsRestored: shortcuts.restored.length,
  }, null, 2));
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error('[t3-prism install error]', err && err.message ? err.message : err);
    process.exit(1);
  });
}

module.exports = {
  isT3CodeShortcut,
  appendT3CdpFlag,
  stripT3CdpFlag,
  restoreT3Shortcuts,
};
