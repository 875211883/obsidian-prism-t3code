// CLI installer / uninstaller / status tool for Obsidian Prism on T3 Code.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const {
  getDefaultWindowsShortcutDirs,
  runWindowsShortcutAdapter,
} = require('../../src/platform/win-lnk.cjs');
const { hasRemoteDebuggingPortSwitch } = require('../../src/platform/shortcut-flags.cjs');
const {
  T3_PRISM_DIR,
  PID_FILE,
  SHORTCUT_BACKUP_FILE,
  DEFAULT_CDP_PORT,
  ensurePrismDir,
  readConfig,
  writeConfig,
  readCdpPort,
  writeCdpPort,
} = require('./config.cjs');

const DAEMON_SCRIPT = path.join(__dirname, 'daemon.mjs');
const LAUNCH_SCRIPT = path.join(__dirname, 'launch-t3code.cjs');
const DESKTOP_LAUNCHER_NAME = 'T3 Code (Obsidian Prism).cmd';

function isT3CodeShortcut(entry) {
  const target = String(entry && entry.targetPath ? entry.targetPath : '').toLowerCase();
  const lnkName = path.basename(String(entry && entry.lnkPath ? entry.lnkPath : '')).toLowerCase();
  return target.includes('t3 code') || target.includes('\\t3code\\') || lnkName.includes('t3 code');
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

function stripT3CdpFlag(rawArgs) {
  return String(rawArgs || '')
    .replace(/(?:^|\s)--remote-debugging-port(?:=\d+)?(?=\s|$)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function appendT3CdpFlag(rawArgs, port) {
  const cleaned = stripT3CdpFlag(rawArgs);
  const flag = `--remote-debugging-port=${Number(port) || DEFAULT_CDP_PORT}`;
  return cleaned ? `${cleaned} ${flag}` : flag;
}

function patchT3Shortcuts(port) {
  if (process.platform !== 'win32') return { patched: [], skipped: [] };
  const dirs = getDefaultWindowsShortcutDirs();
  const adapter = runWindowsShortcutAdapter(dirs);
  const t3Entries = adapter.entries.filter(isT3CodeShortcut);
  const updates = [];
  const backups = {};
  for (const entry of t3Entries) {
    const curArgs = String(entry.arguments || '');
    backups[entry.lnkPath] = curArgs;
    const nextArgs = appendT3CdpFlag(curArgs, port);
    if (nextArgs !== curArgs) {
      updates.push({ lnkPath: entry.lnkPath, arguments: nextArgs });
    }
  }
  ensurePrismDir();
  if (!fs.existsSync(SHORTCUT_BACKUP_FILE) && Object.keys(backups).length > 0) {
    fs.writeFileSync(SHORTCUT_BACKUP_FILE, JSON.stringify(backups, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  }
  const applied = updates.length ? adapter.applyUpdates(updates) : [];
  return {
    found: t3Entries.map((e) => e.lnkPath),
    patched: updates.map((u) => u.lnkPath),
    applied,
  };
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

function installDesktopLauncher() {
  if (process.platform !== 'win32') return null;
  const cmdPath = getDesktopLauncherPath();
  const nodeExe = process.execPath;
  const content = [
    '@echo off',
    `"${nodeExe}" "${LAUNCH_SCRIPT}"`,
    '',
  ].join('\r\n');
  fs.mkdirSync(path.dirname(cmdPath), { recursive: true });
  fs.writeFileSync(cmdPath, content, 'utf8');
  return cmdPath;
}

function removeDesktopLauncher() {
  if (process.platform !== 'win32') return;
  try { fs.unlinkSync(getDesktopLauncherPath()); } catch {}
}

function removeStartupLauncher() {
  if (process.platform !== 'win32') return;
  try { fs.unlinkSync(getStartupLauncherPath()); } catch {}
}

function getDaemonPid() {
  try {
    const pid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (!Number.isInteger(pid) || pid <= 0) return null;
    process.kill(pid, 0);
    return pid;
  } catch {
    return null;
  }
}

function stopDaemon() {
  const pid = getDaemonPid();
  if (!pid) return false;
  try {
    process.kill(pid, 'SIGTERM');
  } catch {}
  try { fs.unlinkSync(PID_FILE); } catch {}
  return true;
}

function startDaemonDetached() {
  const existing = getDaemonPid();
  if (existing) return existing;
  const child = spawn(process.execPath, [DAEMON_SCRIPT], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();
  return child.pid;
}

async function runCli() {
  const args = process.argv.slice(2);
  const portFlagIdx = args.indexOf('--port');
  const port = portFlagIdx >= 0 && args[portFlagIdx + 1] ? Number(args[portFlagIdx + 1]) : readCdpPort() || DEFAULT_CDP_PORT;

  if (args.includes('--remove') || args.includes('--uninstall')) {
    stopDaemon();
    removeStartupLauncher();
    removeDesktopLauncher();
    const shortcuts = restoreT3Shortcuts();
    const { removeOnce } = await import('./daemon.mjs');
    const cdp = await removeOnce(port);
    console.log(JSON.stringify({ ok: true, action: 'remove', shortcuts, cdp }, null, 2));
    return;
  }

  if (args.includes('--status')) {
    const { fetchT3Targets } = await import('./daemon.mjs');
    const targets = await fetchT3Targets(port);
    console.log(JSON.stringify({
      port,
      daemonPid: getDaemonPid(),
      configDir: T3_PRISM_DIR,
      config: readConfig(),
      desktopLauncher: fs.existsSync(getDesktopLauncherPath()),
      startupLauncher: fs.existsSync(getStartupLauncherPath()),
      liveTargets: targets.map((t) => ({ id: t.id, title: t.title, url: t.url })),
    }, null, 2));
    return;
  }

  if (args.includes('--start-daemon')) {
    const daemonPid = startDaemonDetached();
    console.log(JSON.stringify({ ok: Boolean(daemonPid), action: 'start-daemon', daemonPid }));
    return;
  }

  if (args.includes('--inject')) {
    const { injectOnce } = await import('./daemon.mjs');
    const res = await injectOnce(port);
    console.log(JSON.stringify(res, null, 2));
    process.exitCode = res.ok ? 0 : 1;
    return;
  }

  // Default: --install (on-demand T3 Code launcher; zero Windows boot startup)
  writeCdpPort(port);
  writeConfig(readConfig());
  removeStartupLauncher();
  const shortcuts = patchT3Shortcuts(port);
  const desktopLauncher = installDesktopLauncher();
  const { injectOnce } = await import('./daemon.mjs');
  const injected = await injectOnce(port);
  console.log(JSON.stringify({
    ok: true,
    action: 'install',
    port,
    desktopLauncher,
    startupRemoved: true,
    shortcuts,
    injected,
  }, null, 2));
}

if (require.main === module) {
  runCli().catch((err) => {
    console.error('[t3-prism install error]', err && err.stack ? err.stack : err);
    process.exit(1);
  });
}

module.exports = {
  isT3CodeShortcut,
  appendT3CdpFlag,
  stripT3CdpFlag,
  patchT3Shortcuts,
  restoreT3Shortcuts,
  getDaemonPid,
  stopDaemon,
  startDaemonDetached,
};
