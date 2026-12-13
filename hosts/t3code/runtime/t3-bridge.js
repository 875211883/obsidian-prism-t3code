// Obsidian Prism for T3 Code — authentic core runtime bridge (Prism Rim 300Hz, Quad-Minis Mascot, WebGL2 Ripple/Horizon, Motion, Caret).
(function initT3PrismBridge(G) {
  'use strict';

  const boot = G.__t3PrismBootstrap || {};
  const SEL = boot.selectors || {};
  const pendingRpc = new Map();
  let rpcSeq = 0;

  G.__t3PrismRpcResolve = function resolveT3Rpc(id, result, error) {
    const item = pendingRpc.get(id);
    if (!item) return;
    pendingRpc.delete(id);
    clearTimeout(item.timer);
    if (error) item.reject(new Error(String(error)));
    else item.resolve(result);
  };

  function rpc(action, payload = {}) {
    if (typeof G.__t3PrismIpc === 'function') {
      const id = `r${++rpcSeq}_${Date.now()}`;
      return Promise.resolve(G.__t3PrismIpc(JSON.stringify({ id, action, ...payload }))).then((res) => {
        if (res && res.error) throw new Error(String(res.error));
        return res ? res.result : null;
      });
    }
    return new Promise((resolve, reject) => {
      if (typeof G.__t3PrismRpc !== 'function') {
        reject(new Error('t3-prism daemon binding unavailable'));
        return;
      }
      const id = `r${++rpcSeq}_${Date.now()}`;
      const timeoutMs = (action === 'getQuota' || action === 'enhancePrompt' || action === 'translateThought') ? 25000 : 6000;
      const timer = setTimeout(() => {
        pendingRpc.delete(id);
        reject(new Error(`RPC timeout: ${action}`));
      }, timeoutMs);
      pendingRpc.set(id, { resolve, reject, timer });
      try {
        G.__t3PrismRpc(JSON.stringify({ id, action, ...payload }));
      } catch (err) {
        pendingRpc.delete(id);
        clearTimeout(timer);
        reject(err);
      }
    });
  }

  function detectDarkMode(cfg) {
    if (cfg && cfg.themeOverride === 'dark') return true;
    if (cfg && cfg.themeOverride === 'light') return false;
    const html = document.documentElement;
    if (html.classList.contains('dark') || html.getAttribute('data-theme') === 'dark') return true;
    try {
      const pref = localStorage.getItem('t3code:theme-appearance-mode');
      if (pref === 'dark') return true;
      if (pref === 'light') return false;
    } catch {}
    return Boolean(G.matchMedia && G.matchMedia('(prefers-color-scheme: dark)').matches);
  }

  let currentConfig = boot.config || {};
  let destroyed = false;
  let motionBinding = null;
  let caretCtl = null;
  let prismRimCtl = null;
  let mascotRig = null;
  let mascotStageEl = null;
  let canvasStageEl = null;
  let horizonCtl = null;
  let convAuraCtl = null;
  let rippleField = null;
  let rippleWaves = null;
  let rippleSize = { w: 0, h: 0 };
  let rippleRaf = 0;
  let lastTideAt = 0;
  let wasStreaming = false;
  let syncTimer = null;
  let rootObserver = null;
  let streamObserver = null;
  let themeMq = null;
  let onThemeMq = null;
  let onEditorInput = null;
  let onPointerMove = null;
  let onPointerDown = null;
  let onSubmitKey = null;
  let onVisChange = null;
  let streamProbeAt = 0;
  let streamProbeVal = false;
  const featureModules = [];

  function registerFeature(mod) {
    if (mod && typeof mod === 'object') featureModules.push(mod);
  }

  function setAttrIfChanged(el, k, v) {
    if (!el) return;
    if (el.getAttribute(k) !== v) el.setAttribute(k, v);
  }

  function applyRootAttributes(cfg) {
    const html = document.documentElement;
    if (!html) return;
    const isDark = detectDarkMode(cfg);
    const ambScale = Math.max(0, Math.min(1, Number(cfg.ambientIntensity ?? 100) / 100));
    setAttrIfChanged(html, 'data-t3-prism', cfg.enabled === false ? '0' : '1');
    setAttrIfChanged(html, 'data-ag-cs-style', '1');
    setAttrIfChanged(html, 'data-ag-cs-theme', isDark ? 'dark' : 'light');
    setAttrIfChanged(html, 'data-ag-cs-palette', cfg.palette || 'obsidian');
    setAttrIfChanged(html, 'data-ag-cs-light-preset', cfg.lightPreset || 'crystal');
    setAttrIfChanged(html, 'data-ag-cs-accent', cfg.accentTone || 'follow');
    setAttrIfChanged(html, 'data-ag-cs-corners', cfg.cornerStyle || 'balanced');
    setAttrIfChanged(html, 'data-ag-cs-motion', cfg.motionLevel || 'ultra');
    setAttrIfChanged(html, 'data-ag-cs-ambient', String(ambScale));
    setAttrIfChanged(html, 'data-t3-prism-bubble', cfg.userBubbleStyle || 'classic');
    setAttrIfChanged(html, 'data-t3-prism-sidebar', cfg.sidebarRestyle === false ? '0' : '1');
    setAttrIfChanged(html, 'data-t3-prism-composer', cfg.composerRestyle === false ? '0' : '1');
    setAttrIfChanged(html, 'data-t3-prism-thought', cfg.thoughtEnhancer === false ? '0' : '1');
    setAttrIfChanged(html, 'data-t3-prism-stream', cfg.streamChoreography === false ? '0' : '1');
    setAttrIfChanged(html, 'data-t3-prism-chat-font', cfg.chatFont || 'default');
    setAttrIfChanged(html, 'data-t3-prism-code-font', cfg.codeFont || 'default');
    setAttrIfChanged(html, 'data-t3-prism-font-size', cfg.uiFontSize || 'default');
    html.style.setProperty('--t3-prism-ambient-opacity', String(ambScale));
  }

  function isDraftHomeView() {
    return location.hash.includes('/draft/') || !document.querySelector('[data-message-role="user"], [data-message-role="assistant"]');
  }

  function disposeCanvasStage() {
    if (rippleRaf) { cancelAnimationFrame(rippleRaf); rippleRaf = 0; }
    if (convAuraCtl && typeof convAuraCtl.unmount === 'function') {
      try { convAuraCtl.unmount(); } catch {}
    }
    convAuraCtl = null;
    if (rippleField && typeof rippleField.dispose === 'function') {
      try { rippleField.dispose(); } catch {}
    }
    rippleField = null;
    rippleWaves = null;
    rippleSize = { w: 0, h: 0 };
    if (horizonCtl && typeof horizonCtl.dispose === 'function') {
      try { horizonCtl.dispose(); } catch {}
    }
    horizonCtl = null;
    if (canvasStageEl && canvasStageEl.parentNode) {
      canvasStageEl.parentNode.removeChild(canvasStageEl);
    }
    canvasStageEl = null;
  }

  function detectStreamingNow() {
    const now = performance.now();
    if (now - streamProbeAt < 200) return streamProbeVal;
    streamProbeAt = now;
    const stopBtn = document.querySelector('[data-chat-composer-footer="true"] button[aria-label*="停止"], [data-chat-composer-footer="true"] button[aria-label*="Stop" i], [data-chat-composer-footer="true"] button[aria-label*="Cancel" i]');
    streamProbeVal = Boolean(stopBtn);
    return streamProbeVal;
  }

  function startCanvasLoop() {
    if (rippleRaf) return;
    const tick = (now) => {
      if (destroyed || !canvasStageEl || (!horizonCtl && !rippleField)) { rippleRaf = 0; return; }
      if (!document.hidden) {
        const dark = detectDarkMode(currentConfig);
        const amb = Math.max(0, Math.min(1, Number(currentConfig.ambientIntensity ?? 100) / 100));
        const streaming = detectStreamingNow();
        const isConv = canvasStageEl?.getAttribute('data-view') === 'conv';
        const spec = currentConfig.palette === 'warm' ? 'warm' : (currentConfig.accentTone || 'prism');
        if (streaming !== wasStreaming) {
          wasStreaming = streaming;
          setAttrIfChanged(document.documentElement, 'data-t3-prism-streaming', streaming ? '1' : '0');
          if (streaming) {
            try { convAuraCtl?.triggerStart?.(); } catch {}
            try { rippleField?.triggerLiftoffBurst?.(); } catch {}
          } else {
            try { convAuraCtl?.triggerLiftoffEbb?.(); } catch {}
            try { G.__t3PrismRuntime?.onTurnCompleted?.(); } catch {}
          }
          try { syncMascot(currentConfig); } catch {}
        }
        if (horizonCtl && typeof horizonCtl.draw === 'function') {
          const breath = Math.sin(now * 0.0018);
          const optics = streaming
            ? { dark, conv: isConv, strength: 0.86 + 0.06 * breath, reach: isConv ? 0.42 : 0.62, prism: 0.92, surge: 0.14 + 0.06 * breath, speed: 1.55, spectrum: spec, ambientIntensity: amb }
            : { dark, conv: isConv, strength: (isConv ? 0.56 : 0.78) + 0.04 * breath, reach: isConv ? 0.34 : 0.54, prism: isConv ? 0.78 : 0.88, surge: 0.03 * breath, speed: 0.78, spectrum: spec, ambientIntensity: amb };
          try { horizonCtl.draw(now, optics); } catch {}
        }
        if (rippleField) {
          if (now - lastTideAt > 6800 && currentConfig.motionLevel !== 'off') {
            lastTideAt = now;
            try { rippleField.triggerTideSwell?.(); } catch {}
          }
          try {
            if (typeof rippleField.needsDraw !== 'function' || rippleField.needsDraw(now, false)) {
              const ink = dark ? [146, 148, 156] : [85, 102, 130];
              const wave = dark ? [214, 218, 228] : [37, 99, 235];
              rippleField.draw(now, { dark, ink, wave, ambientIntensity: amb, conv: isConv, spectrum: spec, alphaScale: isConv ? 0.72 : 1 }, false);
            }
          } catch {}
        }
      }
      rippleRaf = requestAnimationFrame(tick);
    };
    rippleRaf = requestAnimationFrame(tick);
  }

  function syncCanvasStage(cfg) {
    if (cfg.enabled === false || (cfg.ambientGlow === false && cfg.homeRipple === false)) {
      disposeCanvasStage();
      return;
    }
    const chatCanvas = document.querySelector(SEL.chatCanvas || '[data-chat-canvas="true"]');
    if (!chatCanvas) return;
    if (canvasStageEl && canvasStageEl.parentNode !== chatCanvas) {
      disposeCanvasStage();
    }
    const rect = chatCanvas.getBoundingClientRect();
    const w = Math.max(0, Math.round(rect.width));
    const h = Math.max(0, Math.round(rect.height));
    if (w < 40 || h < 40) return;

    if (!canvasStageEl) {
      canvasStageEl = document.createElement('div');
      canvasStageEl.id = 't3-prism-canvas-stage';
      chatCanvas.insertBefore(canvasStageEl, chatCanvas.firstChild);
    }
    const isHome = isDraftHomeView();
    setAttrIfChanged(canvasStageEl, 'data-view', isHome ? 'home' : 'conv');

    const core = G.__agCsRippleCore;
    if (!core) return;

    if (cfg.ambientGlow !== false && !horizonCtl && typeof core.mountBrandHorizonGlow === 'function') {
      try {
        const glowCv = document.createElement('canvas');
        glowCv.className = 'ag-cs-brand-glow';
        canvasStageEl.appendChild(glowCv);
        horizonCtl = core.mountBrandHorizonGlow(glowCv, { width: w, height: h, conv: false });
        if (horizonCtl && typeof horizonCtl.resize === 'function') horizonCtl.resize(w, h);
      } catch {
        horizonCtl = null;
      }
    } else if (horizonCtl && (rippleSize.w !== w || rippleSize.h !== h)) {
      try { horizonCtl.resize?.(w, h); } catch {}
    }

    if (cfg.convAura !== false && G.__agPrismConvAura && typeof G.__agPrismConvAura.createConvAuraController === 'function') {
      if (!convAuraCtl) {
        try {
          convAuraCtl = G.__agPrismConvAura.createConvAuraController({
            isHomeRippleEnabled: () => Number(currentConfig.ambientIntensity ?? 100) > 0,
            isMotionStandardOrUltra: () => currentConfig.motionLevel !== 'off' && currentConfig.motionLevel !== 'reduced',
            getAmbientIntensity: () => Number(currentConfig.ambientIntensity ?? 100) / 100,
            getSpectrumMode: () => (currentConfig.palette === 'warm' ? 'warm' : 'prism'),
            isWindowFocused: () => !document.hidden,
            extPane: true,
            rippleCore: core,
          });
        } catch {
          convAuraCtl = null;
        }
      }
      if (convAuraCtl && typeof convAuraCtl.sync === 'function') {
        try { convAuraCtl.sync(chatCanvas); } catch {}
      }
    }

    const wantRipple = cfg.homeRipple !== false && (isHome || cfg.convAura !== false);
    if (wantRipple && (!rippleField || Math.abs(rippleSize.w - w) > 24 || Math.abs(rippleSize.h - h) > 24) && typeof core.createGlyphField === 'function') {
      if (rippleField) {
        try { rippleField.dispose(); } catch {}
        rippleField = null;
        const old = canvasStageEl.querySelector('.ag-cs-ripple-canvas');
        if (old && old.parentNode) old.parentNode.removeChild(old);
      }
      try {
        const rCv = document.createElement('canvas');
        rCv.className = 'ag-cs-ripple-canvas';
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const cellW = core.RIPPLE?.cellWidth || 7;
        const cellH = core.RIPPLE?.cellHeight || 13;
        const cols = Math.max(12, Math.floor(w / cellW));
        const rows = Math.max(8, Math.floor(h / cellH));
        rCv.width = Math.max(1, Math.round(cols * cellW * dpr));
        rCv.height = Math.max(1, Math.round(rows * cellH * dpr));
        canvasStageEl.appendChild(rCv);
        rippleWaves = core.createWaveField(cols, rows);
        rippleField = core.createGlyphField(rCv, cols, rows, rippleWaves, {});
        rippleField.triggerTideSwell?.();
      } catch {
        rippleField = null;
        rippleWaves = null;
      }
    } else if (!wantRipple && rippleField) {
      try { rippleField.dispose(); } catch {}
      rippleField = null;
      rippleWaves = null;
      const old = canvasStageEl.querySelector('.ag-cs-ripple-canvas');
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }

    rippleSize = { w, h };
    if (horizonCtl || rippleField) startCanvasLoop();
  }

  function disposePrismRim() {
    if (prismRimCtl && typeof prismRimCtl.teardown === 'function') {
      try { prismRimCtl.teardown(); } catch {}
    }
    prismRimCtl = null;
  }

  function syncPrismRim(cfg) {
    if (cfg.enabled === false || cfg.prismRim === false || cfg.motionLevel === 'off') {
      disposePrismRim();
      return;
    }
    const mod = G.__agPrismRimCanvas;
    if (!mod || typeof mod.createPrismRimCanvasController !== 'function') return;
    if (!prismRimCtl) {
      try {
        prismRimCtl = mod.createPrismRimCanvasController({
          isDestroyed: () => destroyed,
          isDarkTheme: () => detectDarkMode(currentConfig),
          motionReduced: () => currentConfig.motionLevel === 'reduced' || currentConfig.motionLevel === 'off',
          getMinFrameGapMs: () => (currentConfig.motionLevel === 'ultra' ? 0 : 16),
          getAmbientIntensity: () => Number(currentConfig.ambientIntensity ?? 100) / 100,
          getAccentTone: () => currentConfig.accentTone || 'follow',
          canMountRealCanvas: (el) => Boolean(el && el.isConnected),
          setAttrIfChanged,
          runGuardedMut: (fn) => fn(),
          onPointerActivity: () => {
            if (mascotRig && typeof mascotRig.notify === 'function') {
              try { mascotRig.notify('activity', {}); } catch {}
            }
          },
          onComposerRimUpdate: (info) => {
            if (mascotRig && typeof mascotRig.setRimLight === 'function') {
              try { mascotRig.setRimLight(info); } catch {}
            }
          },
        });
      } catch {
        prismRimCtl = null;
      }
    }
    const composer = document.querySelector(SEL.composerMainSurface || '[data-chat-composer-main-surface="true"]');
    if (composer) {
      setAttrIfChanged(composer, 'data-ag-cs-prism-box', '1');
      if (prismRimCtl && typeof prismRimCtl.mountNewBoxes === 'function') {
        try { prismRimCtl.mountNewBoxes(); } catch {}
      }
    }
  }

  function disposeMascot() {
    if (mascotRig) {
      try { (mascotRig.dispose || mascotRig.destroy)?.call(mascotRig); } catch {}
      mascotRig = null;
    }
    if (mascotStageEl && mascotStageEl.parentNode) {
      mascotStageEl.parentNode.removeChild(mascotStageEl);
    }
    mascotStageEl = null;
  }

  function syncMascot(cfg) {
    const mode = cfg.mascot || 'quad-minis';
    if (cfg.enabled === false || mode === 'off') {
      disposeMascot();
      return;
    }
    const rigMod = G.__agDualMascotRig;
    const mountFn = rigMod && (rigMod.mountDualMascotStage || rigMod.createDualMascotRig);
    if (!mountFn) return;
    const composer = document.querySelector(SEL.composerMainSurface || '[data-chat-composer-main-surface="true"]');
    if (!composer) return;
    if (mascotStageEl && mascotStageEl.parentNode !== composer) {
      disposeMascot();
    }
    if (!mascotStageEl) {
      mascotStageEl = document.createElement('div');
      mascotStageEl.id = 't3-prism-mascot-stage';
      composer.appendChild(mascotStageEl);
    }
    const picker = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    const modelStr = String(picker?.getAttribute('aria-label') || picker?.textContent || '').toLowerCase();
    const camp = /claude|opus|sonnet|haiku/i.test(modelStr) ? 'claude' : (/gpt|codex|openai/i.test(modelStr) ? 'codex' : 'gemini');
    const state = {
      camp,
      mascot: mode,
      streaming: wasStreaming,
      streamTier: wasStreaming ? 3 : 2,
      hasError: false,
      yieldMode: 'none',
      miniPileEnabled: /minis$|\+m$/.test(mode),
      orchestrator: false,
      reducedMotion: cfg.motionLevel === 'reduced' || cfg.motionLevel === 'off',
      winter: Boolean(cfg.holidaySnow),
      leftReserveWidth: 0,
      rightReserveWidth: 0,
      leapOffsetY: 0,
      popoverRightWidth: 0,
    };
    if (!mascotRig) {
      try {
        mascotRig = mountFn(mascotStageEl, state);
      } catch {
        mascotRig = null;
      }
    } else if (typeof mascotRig.setState === 'function') {
      try { mascotRig.setState(state); } catch {}
    }
  }

  function syncMotion(cfg) {
    if (motionBinding) { try { motionBinding.unbind(); } catch {} motionBinding = null; }
    if (cfg.enabled === false || cfg.motionLevel === 'off') return;
    const engine = G.__agMotionEngine;
    if (engine && typeof engine.bindMicroInteractions === 'function' && document.body) {
      try {
        motionBinding = engine.bindMicroInteractions(document.body, {
          reducedMotion: cfg.motionLevel === 'reduced',
          motionTier: cfg.motionLevel === 'ultra' ? 3 : 2,
        });
      } catch {}
    }
  }

  function syncSmoothCaret(cfg) {
    if (caretCtl) { try { caretCtl.dispose(); } catch {} caretCtl = null; }
    if (cfg.enabled === false || cfg.smoothCaret === false) return;
    const sc = G.__agPrismSmoothCaret;
    if (sc && typeof sc.createSmoothCaretController === 'function') {
      try {
        caretCtl = sc.createSmoothCaretController({
          isEnabled: () => currentConfig.enabled !== false && currentConfig.smoothCaret !== false,
          isInputEl: (el) => Boolean(el && typeof el.closest === 'function' && el.closest(SEL.composerEditor || '[data-testid="composer-editor"]')),
        });
        if (caretCtl && typeof caretCtl.start === 'function') caretCtl.start();
      } catch {
        caretCtl = null;
      }
    }
  }

  function setupObservers() {
    if (!streamObserver && document.body) {
      streamObserver = new MutationObserver((mutations) => {
        if (currentConfig.enabled === false || currentConfig.streamChoreography === false) return;
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (node.nodeType !== 1) continue;
            const msg = node.matches && node.matches('[data-message-role="assistant"]')
              ? node
              : (node.querySelector ? node.querySelector('[data-message-role="assistant"]') : null);
            if (msg && !msg.getAttribute('data-t3-prism-enter')) {
              msg.setAttribute('data-t3-prism-enter', '1');
            }
          }
        }
      });
      streamObserver.observe(document.body, { childList: true, subtree: true });
    }
    if (!rootObserver && document.documentElement) {
      let queued = false;
      rootObserver = new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
          queued = false;
          applyRootAttributes(currentConfig);
        });
      });
      rootObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-theme-id'],
      });
    }
    if (!themeMq && G.matchMedia) {
      themeMq = G.matchMedia('(prefers-color-scheme: dark)');
      onThemeMq = () => {
        applyRootAttributes(currentConfig);
        syncMascot(currentConfig);
      };
      themeMq.addEventListener('change', onThemeMq);
    }
    if (!onEditorInput) {
      onEditorInput = (ev) => {
        if (mascotRig && ev.target && ev.target.closest && ev.target.closest('[data-testid="composer-editor"]')) {
          try { mascotRig.notify?.('type', {}); } catch {}
        }
      };
      document.addEventListener('input', onEditorInput, true);
    }
    if (!onPointerMove) {
      let lastDisturb = 0;
      onPointerMove = (ev) => {
        if (prismRimCtl && typeof prismRimCtl.onPointerMove === 'function') {
          try { prismRimCtl.onPointerMove(ev); } catch {}
        }
        if (rippleWaves && canvasStageEl) {
          const now = performance.now();
          if (now - lastDisturb >= 28) {
            lastDisturb = now;
            const r = canvasStageEl.getBoundingClientRect();
            const core = G.__agCsRippleCore;
            if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
              const col = Math.floor((ev.clientX - r.left) / (core?.RIPPLE?.cellWidth || 7));
              const row = Math.floor((ev.clientY - r.top) / (core?.RIPPLE?.cellHeight || 13));
              try { rippleWaves.disturb(col, row, { amplitudeScale: 0.95, radiusScale: 1.45 }); } catch {}
            }
          }
        }
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }
    if (!onPointerDown) {
      onPointerDown = (ev) => {
        if (!rippleWaves || !canvasStageEl) return;
        const r = canvasStageEl.getBoundingClientRect();
        const core = G.__agCsRippleCore;
        if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
          const col = Math.floor((ev.clientX - r.left) / (core?.RIPPLE?.cellWidth || 7));
          const row = Math.floor((ev.clientY - r.top) / (core?.RIPPLE?.cellHeight || 13));
          try { rippleWaves.disturb(col, row, { amplitudeScale: 1.35, radiusScale: 2.2, duration: 0.6 }); } catch {}
          if (mascotRig && mascotStageEl) {
            const mr = mascotStageEl.getBoundingClientRect();
            try { mascotRig.notify?.('ripple', { x: ev.clientX - mr.left }); } catch {}
          }
        }
      };
      window.addEventListener('pointerdown', onPointerDown, { passive: true });
    }
    if (!onSubmitKey) {
      onSubmitKey = (ev) => {
        if (ev.key === 'Enter' && !ev.shiftKey && ev.target?.closest?.('[data-testid="composer-editor"]')) {
          try { rippleField?.triggerLiftoffBurst?.(); } catch {}
          try { convAuraCtl?.triggerStart?.(); } catch {}
        }
      };
      document.addEventListener('keydown', onSubmitKey, true);
    }
  }

  function syncDynamicMounts(force = false) {
    if (destroyed || (!force && document.hidden) || currentConfig.enabled === false) return;
    syncCanvasStage(currentConfig);
    syncPrismRim(currentConfig);
    syncMascot(currentConfig);
  }

  function start(cfg) {
    destroyed = false;
    currentConfig = { ...currentConfig, ...(cfg || {}) };
    applyRootAttributes(currentConfig);
    syncMotion(currentConfig);
    syncSmoothCaret(currentConfig);
    syncDynamicMounts(true);
    setupObservers();
    if (!onVisChange) {
      onVisChange = () => { if (!document.hidden) syncDynamicMounts(true); };
      document.addEventListener('visibilitychange', onVisChange);
    }
    if (!syncTimer) syncTimer = setInterval(syncDynamicMounts, 2500);
    for (const mod of featureModules) {
      if (typeof mod.start === 'function') { try { mod.start(currentConfig); } catch {} }
    }
  }

  function updateConfig(patchOrFull) {
    currentConfig = { ...currentConfig, ...(patchOrFull || {}) };
    applyRootAttributes(currentConfig);
    syncMotion(currentConfig);
    syncSmoothCaret(currentConfig);
    syncDynamicMounts();
    if (prismRimCtl && typeof prismRimCtl.markDirty === 'function') {
      try { prismRimCtl.markDirty(); } catch {}
    }
    for (const mod of featureModules) {
      if (typeof mod.updateConfig === 'function') { try { mod.updateConfig(currentConfig); } catch {} }
    }
  }

  async function saveConfigPatch(patch) {
    updateConfig(patch);
    try {
      const saved = await rpc('saveConfig', { patch });
      if (saved && typeof saved === 'object') currentConfig = saved;
      return currentConfig;
    } catch {
      return currentConfig;
    }
  }

  function teardown() {
    destroyed = true;
    if (syncTimer) { clearInterval(syncTimer); syncTimer = null; }
    for (const mod of featureModules) {
      if (typeof mod.teardown === 'function') { try { mod.teardown(); } catch {} }
    }
    disposeMascot();
    disposePrismRim();
    disposeCanvasStage();
    if (motionBinding) { try { motionBinding.unbind(); } catch {} motionBinding = null; }
    if (caretCtl) { try { caretCtl.dispose(); } catch {} caretCtl = null; }
    if (rootObserver) { rootObserver.disconnect(); rootObserver = null; }
    if (streamObserver) { streamObserver.disconnect(); streamObserver = null; }
    if (themeMq && onThemeMq) { themeMq.removeEventListener('change', onThemeMq); themeMq = null; onThemeMq = null; }
    if (onEditorInput) { document.removeEventListener('input', onEditorInput, true); onEditorInput = null; }
    if (onPointerMove) { window.removeEventListener('pointermove', onPointerMove); onPointerMove = null; }
    if (onPointerDown) { window.removeEventListener('pointerdown', onPointerDown); onPointerDown = null; }
    if (onSubmitKey) { document.removeEventListener('keydown', onSubmitKey, true); onSubmitKey = null; }
    if (onVisChange) { document.removeEventListener('visibilitychange', onVisChange); onVisChange = null; }
    for (const item of pendingRpc.values()) clearTimeout(item.timer);
    pendingRpc.clear();
  }

  G.__t3PrismRuntime = {
    version: boot.version || '1.0.9',
    codeHash: boot.codeHash || '',
    selectors: SEL,
    getConfig: () => ({ ...currentConfig }),
    isDark: () => detectDarkMode(currentConfig),
    rpc,
    registerFeature,
    start,
    updateConfig,
    saveConfigPatch,
    teardown,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
