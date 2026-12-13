// Obsidian Prism for T3 Code — Procedural Live Wallpaper, Home Studio Plaque & Holiday Snow.
(function initT3WallpaperAndStudio(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};

  let cfg = runtime.getConfig();
  let wpHost = null;
  let snowCv = null;
  let snowRaf = 0;
  let flakes = [];
  let plaqueEl = null;
  let syncTimer = null;

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 6) return '夜深了，保持专注';
    if (h < 12) return '早安 · Obsidian Prism Studio';
    if (h < 18) return '午安 · Obsidian Prism Studio';
    return '晚上好 · Obsidian Prism Studio';
  }

  function disposeWallpaper() {
    if (wpHost && wpHost.parentNode) wpHost.parentNode.removeChild(wpHost);
    wpHost = null;
  }

  function syncWallpaper() {
    const mode = cfg.wallpaperMode || 'off';
    if (cfg.enabled === false || mode === 'off') {
      disposeWallpaper();
      return;
    }
    const chatCanvas = document.querySelector(SEL.chatCanvas || '[data-chat-canvas="true"]');
    if (!chatCanvas) return;
    if (wpHost && wpHost.parentNode !== chatCanvas) disposeWallpaper();
    if (!wpHost) {
      wpHost = document.createElement('div');
      wpHost.id = 't3-prism-wallpaper-host';
      chatCanvas.insertBefore(wpHost, chatCanvas.firstChild);
    }
    wpHost.setAttribute('data-wp-mode', mode);
    wpHost.style.opacity = String(Math.max(0.05, Math.min(0.9, Number(cfg.wallpaperOpacity ?? 28) / 100)));
    wpHost.style.filter = `blur(${Math.max(0, Number(cfg.wallpaperBlur ?? 12))}px)`;
  }

  function disposeSnow() {
    if (snowRaf) { cancelAnimationFrame(snowRaf); snowRaf = 0; }
    if (snowCv && snowCv.parentNode) snowCv.parentNode.removeChild(snowCv);
    snowCv = null;
    flakes = [];
  }

  function syncSnow() {
    if (cfg.enabled === false || !cfg.holidaySnow || cfg.motionLevel === 'off') {
      disposeSnow();
      return;
    }
    const chatCanvas = document.querySelector(SEL.chatCanvas || '[data-chat-canvas="true"]');
    if (!chatCanvas) return;
    if (snowCv && snowCv.parentNode !== chatCanvas) disposeSnow();
    if (!snowCv) {
      snowCv = document.createElement('canvas');
      snowCv.id = 't3-prism-snow-canvas';
      chatCanvas.appendChild(snowCv);
      flakes = Array.from({ length: 42 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: 1.2 + Math.random() * 2.2,
        vy: 0.0006 + Math.random() * 0.0014,
        vx: (Math.random() - 0.5) * 0.0005,
        a: 0.35 + Math.random() * 0.5,
      }));
      const step = () => {
        if (!snowCv || !snowCv.isConnected) { snowRaf = 0; return; }
        if (!document.hidden) {
          const rect = snowCv.getBoundingClientRect();
          const w = Math.max(1, Math.round(rect.width));
          const h = Math.max(1, Math.round(rect.height));
          if (snowCv.width !== w || snowCv.height !== h) { snowCv.width = w; snowCv.height = h; }
          const ctx = snowCv.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, w, h);
            const dark = runtime.isDark();
            for (const f of flakes) {
              f.y += f.vy;
              f.x += f.vx;
              if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
              if (f.x < -0.02) f.x = 1.02;
              if (f.x > 1.02) f.x = -0.02;
              ctx.fillStyle = dark ? `rgba(220, 236, 255, ${f.a})` : `rgba(37, 99, 235, ${f.a * 0.55})`;
              ctx.beginPath();
              ctx.arc(f.x * w, f.y * h, f.r, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
        snowRaf = requestAnimationFrame(step);
      };
      snowRaf = requestAnimationFrame(step);
    }
  }

  function disposePlaque() {
    if (plaqueEl && plaqueEl.parentNode) plaqueEl.parentNode.removeChild(plaqueEl);
    plaqueEl = null;
  }

  function syncHomePlaque() {
    const isHome = location.hash.includes('/draft/') || !document.querySelector('[data-message-role="user"], [data-message-role="assistant"]');
    if (cfg.enabled === false || cfg.homeStudio === false || !isHome) {
      disposePlaque();
      return;
    }
    const heroBox = document.querySelector('[data-chat-composer-stack="true"] > div.bottom-full > div');
    if (!heroBox) return;
    if (plaqueEl && plaqueEl.parentNode !== heroBox) disposePlaque();
    if (!plaqueEl) {
      plaqueEl = document.createElement('div');
      plaqueEl.id = 't3-prism-home-plaque';
      plaqueEl.className = 't3-prism-home-plaque';
      const dot = document.createElement('span');
      dot.className = 't3-prism-plaque-dot';
      const text = document.createElement('span');
      text.textContent = getGreeting();
      plaqueEl.appendChild(dot);
      plaqueEl.appendChild(text);
      heroBox.insertBefore(plaqueEl, heroBox.firstChild);
    }
  }

  function syncAll() {
    syncWallpaper();
    syncSnow();
    syncHomePlaque();
  }

  function start(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
    if (!syncTimer) syncTimer = setInterval(syncAll, 1600);
  }

  function updateConfig(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    syncAll();
  }

  function teardown() {
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    disposeWallpaper();
    disposeSnow();
    disposePlaque();
  }

  runtime.registerFeature({ start, updateConfig, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
