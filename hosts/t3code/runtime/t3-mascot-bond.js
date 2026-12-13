// Obsidian Prism for T3 Code — Interactive Mascot Bond & Petting system (zero innerHTML).
(function initT3MascotBond(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;

  let cfg = runtime.getConfig();
  let onDocClick = null;

  function getBondLevel(hearts) {
    const h = Number(hearts) || 0;
    if (h >= 120) return { level: 5, title: '灵魂共振' };
    if (h >= 60) return { level: 4, title: '深度羁绊' };
    if (h >= 25) return { level: 3, title: '默契伙伴' };
    if (h >= 8) return { level: 2, title: '熟络同行' };
    return { level: 1, title: '初遇棱镜' };
  }

  function spawnHeartAt(x, y, text) {
    const el = document.createElement('div');
    el.className = 't3-prism-bond-float';
    el.textContent = text || '♥ +1';
    el.style.left = `${Math.round(x)}px`;
    el.style.top = `${Math.round(y)}px`;
    document.body.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 950);
  }

  function petAt(x, y) {
    if (cfg.enabled === false || cfg.mascotBond === false) return;
    const nextHearts = (Number(cfg.bondHearts) || 0) + 1;
    cfg = { ...cfg, bondHearts: nextHearts };
    const lv = getBondLevel(nextHearts);
    spawnHeartAt(x, y - 12, `♥ +1 · Lv.${lv.level}`);
    void runtime.saveConfigPatch({ bondHearts: nextHearts });
  }

  function start(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
    if (!onDocClick) {
      onDocClick = (ev) => {
        if (cfg.enabled === false || cfg.mascotBond === false) return;
        const actor = ev.target && typeof ev.target.closest === 'function'
          ? ev.target.closest('#t3-prism-mascot-stage .ag-v2-mascot-actor, #t3-prism-mascot-stage .ag-v2-mini-crab-canvas')
          : null;
        if (!actor) return;
        petAt(ev.clientX, ev.clientY);
      };
      document.addEventListener('click', onDocClick, true);
    }
  }

  function updateConfig(nextCfg) {
    cfg = nextCfg || runtime.getConfig();
  }

  function teardown() {
    if (onDocClick) { document.removeEventListener('click', onDocClick, true); onDocClick = null; }
  }

  runtime.getBondInfo = () => {
    const hearts = Number(runtime.getConfig().bondHearts) || 0;
    return { hearts, ...getBondLevel(hearts) };
  };
  runtime.petMascot = () => {
    const stage = document.getElementById('t3-prism-mascot-stage');
    if (stage) {
      const r = stage.getBoundingClientRect();
      petAt(r.left + r.width * 0.72, r.top + 24);
    } else {
      petAt(window.innerWidth * 0.5, window.innerHeight * 0.6);
    }
  };
  runtime.registerFeature({ start, updateConfig, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
