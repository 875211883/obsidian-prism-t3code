// Obsidian Prism for T3 Code — on-demand launcher (starts hidden daemon + T3 Code with CDP, zero boot startup).
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { DEFAULT_CDP_PORT, PID_FILE, readCdpPort } = require('./config.cjs');

const DAEMON_SCRIPT = path.join(__dirname, 'daemon.mjs');

function findT3Executable() {
  const localApp = process.env.LOCALAPPDATA || '';
  const candidates = [
    path.join(localApp, 'Programs', 't3code', 'T3 Code (Beta).exe'),
    path.join(localApp, 'Programs', 't3code', 'T3 Code.exe'),
    path.join(localApp, 'Programs', 'T3 Code', 'T3 Code.exe'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  return '';
}

function isDaemonRunning() {
  try {
    const pid = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (!Number.isInteger(pid) || pid <= 0) return false;
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function launch() {
  const port = readCdpPort() || DEFAULT_CDP_PORT;
  if (!isDaemonRunning()) {
    const d = spawn(process.execPath, [DAEMON_SCRIPT, '--auto-exit'], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    });
    d.unref();
  }
  const exe = findT3Executable();
  if (!exe) {
    console.error('[t3-prism] 未找到 T3 Code 可执行文件，请检查安装路径。');
    process.exit(1);
  }
  const app = spawn(exe, [`--remote-debugging-port=${port}`], {
    detached: true,
    stdio: 'ignore',
    cwd: path.dirname(exe),
  });
  app.unref();
}

if (require.main === module) {
  launch();
}

module.exports = { findT3Executable, launch };
