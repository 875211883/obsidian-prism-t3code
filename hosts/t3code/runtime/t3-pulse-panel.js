// Obsidian Prism for T3 Code — 1:1 Antigravity Pulse 512K Water Vial & 5h/Weekly Quota Popover (Shadow DOM, zero innerHTML).
(function initT3PulsePanel(G) {
  'use strict';

  const runtime = G.__t3PrismRuntime;
  if (!runtime) return;
  const SEL = runtime.selectors || {};

  const POPOVER_CSS = `
    :host { all: initial; font-family: "Google Sans Flex", "Google Sans", Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; }
    .overlay {
      position: fixed; inset: 0; z-index: 2147483644; background: transparent;
    }
    .card {
      position: fixed; z-index: 2147483645;
      width: min(410px, calc(100vw - 24px));
      border-radius: 14px; padding: 14px 16px;
      color-scheme: dark;
      background: linear-gradient(160deg, rgba(18, 21, 31, 0.97), rgba(11, 13, 19, 0.98));
      color: #eef1f7;
      border: 1px solid rgba(218, 228, 255, 0.13);
      backdrop-filter: blur(22px) saturate(145%);
      -webkit-backdrop-filter: blur(22px) saturate(145%);
      box-shadow: 0 18px 46px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.10);
      display: flex; flex-direction: column; gap: 12px;
      font-variant-numeric: tabular-nums;
      animation: pvRise 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
    }
    .card.light {
      color-scheme: light;
      background: linear-gradient(165deg, rgba(255, 255, 255, 0.97), rgba(244, 247, 251, 0.98));
      color: #0f172a;
      border-color: rgba(15, 23, 42, 0.135);
      box-shadow: 0 14px 36px -8px rgba(30, 58, 138, 0.18), 0 2px 6px rgba(15, 23, 42, 0.07), inset 0 1px 0 #ffffff;
    }
    @keyframes pvRise {
      from { opacity: 0; transform: translateY(8px) scale(0.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .head-l { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .dot { width: 7px; height: 7px; border-radius: 999px; background: #34d399; box-shadow: 0 0 8px rgba(52, 211, 153, 0.7); flex-shrink: 0; }
    .dot.warn { background: #f59e0b; box-shadow: 0 0 8px rgba(245, 158, 11, 0.7); }
    .title { font-size: 13px; font-weight: 700; letter-spacing: -0.01em; }
    .model-pill {
      font-size: 10.5px; padding: 2px 7px; border-radius: 999px;
      background: rgba(49, 134, 255, 0.16); color: #5cc6fc; font-weight: 600;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 145px;
    }
    .card.light .model-pill { background: rgba(37, 99, 235, 0.10); color: #2563eb; }
    .head-r { display: flex; align-items: center; gap: 4px; }
    .icon-btn {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(148, 163, 184, 0.08);
      color: inherit; width: 25px; height: 25px; border-radius: 7px; cursor: pointer;
      display: inline-flex; align-items: center; justify-content: center; font-size: 12.5px;
    }
    .icon-btn:hover { border-color: #3186ff; color: #5cc6fc; }
    .hero {
      display: flex; align-items: center; gap: 14px; padding: 10px 12px; border-radius: 11px;
      background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(218, 228, 255, 0.08);
    }
    .card.light .hero { background: rgba(15, 23, 42, 0.03); border-color: rgba(15, 23, 42, 0.09); }
    .vial-box { width: 42px; height: 68px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .vial-cv { width: 40px; height: 66px; display: block; }
    .hero-stats { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .ctx-row { display: flex; align-items: baseline; justify-content: space-between; gap: 6px; }
    .ctx-big { font-size: 18px; font-weight: 700; letter-spacing: -0.02em; }
    .ctx-sub { font-size: 11px; opacity: 0.68; }
    .metrics-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
    .m-chip {
      padding: 5px 7px; border-radius: 8px;
      background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(218, 228, 255, 0.07);
      display: flex; flex-direction: column; gap: 1px;
    }
    .card.light .m-chip { background: #ffffff; border-color: rgba(15, 23, 42, 0.08); }
    .m-lbl { font-size: 10px; opacity: 0.6; }
    .m-val { font-size: 11.5px; font-weight: 700; }
    .m-val.accent { color: #5cc6fc; }
    .card.light .m-val.accent { color: #2563eb; }
    .sec-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .sec-title { font-size: 11px; font-weight: 700; opacity: 0.65; letter-spacing: 0.03em; }
    .acct-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 5px 9px; border-radius: 8px; font-size: 11px;
      background: rgba(49, 134, 255, 0.09); border: 1px solid rgba(92, 198, 252, 0.20);
      color: #cfe8ff;
    }
    .card.light .acct-bar { background: rgba(37, 99, 235, 0.07); border-color: rgba(37, 99, 235, 0.18); color: #1e3a8a; }
    .acct-email { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .acct-plan { font-size: 10px; opacity: 0.8; flex-shrink: 0; }
    .tabs { display: flex; gap: 4px; }
    .tab {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.20); background: transparent;
      color: inherit; opacity: 0.72; padding: 3px 9px; border-radius: 999px; font-size: 11px; font-weight: 600; cursor: pointer;
    }
    .tab[data-active="1"] { opacity: 1; background: rgba(49, 134, 255, 0.20); border-color: #3186ff; color: #5cc6fc; }
    .card.light .tab[data-active="1"] { background: #2563eb; border-color: #2563eb; color: #ffffff; }
    .q-list { display: flex; flex-direction: column; gap: 9px; }
    .q-card {
      padding: 9px 11px; border-radius: 10px;
      background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(218, 228, 255, 0.08);
      display: flex; flex-direction: column; gap: 6px;
    }
    .card.light .q-card { background: #ffffff; border-color: rgba(15, 23, 42, 0.09); }
    .q-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; }
    .q-name { font-weight: 600; }
    .q-pct { font-weight: 700; font-size: 13px; }
    .q-pct.ok { color: #34d399; }
    .q-pct.warn { color: #f59e0b; }
    .q-pct.crit { color: #f87171; }
    .card.light .q-pct.ok { color: #059669; }
    .card.light .q-pct.warn { color: #d97706; }
    .card.light .q-pct.crit { color: #dc2626; }
    .q-track { width: 100%; height: 6px; border-radius: 999px; background: rgba(148, 163, 184, 0.18); overflow: hidden; }
    .q-fill { height: 100%; border-radius: 999px; transition: width 0.28s cubic-bezier(0.22, 1, 0.36, 1); }
    .q-fill.ok { background: linear-gradient(90deg, #3186ff, #5cc6fc); }
    .q-fill.warn { background: linear-gradient(90deg, #d97706, #fbbf24); }
    .q-fill.crit { background: linear-gradient(90deg, #dc2626, #f87171); }
    .q-sub { font-size: 10.5px; opacity: 0.64; display: flex; justify-content: space-between; gap: 8px; }
    .foot {
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding-top: 8px; border-top: 1px solid rgba(148, 163, 184, 0.14); font-size: 11px; opacity: 0.72;
    }
    .foot-actions { display: flex; gap: 6px; }
    .act-btn {
      appearance: none; border: 1px solid rgba(148, 163, 184, 0.24); background: rgba(148, 163, 184, 0.10);
      color: inherit; padding: 3px 9px; border-radius: 7px; font-size: 11px; font-weight: 600; cursor: pointer;
    }
    .act-btn:hover { border-color: #3186ff; color: #5cc6fc; }
  `;

  let hostEl = null;
  let popVialCtl = null;
  let activeGroupId = '';
  let quotaState = { ok: false, groups: [], fetchedAt: 0, error: null };
  let isRefreshing = false;
  let pollTimer = null;
  let turnRefreshTimer = null;
  let onKeyDown = null;

  function formatResetCountdown(iso) {
    if (!iso) return '满额 / 未消耗';
    const diff = new Date(iso).getTime() - Date.now();
    if (!Number.isFinite(diff) || diff <= 0) return '即将刷新';
    const mins = Math.round(diff / 60000);
    const days = Math.floor(mins / 1440);
    const hrs = Math.floor((mins % 1440) / 60);
    const remMins = mins % 60;
    if (days > 0) return `${days}天 ${hrs}小时后重置`;
    if (hrs > 0) return `${hrs}小时 ${remMins}分后重置`;
    return `${remMins}分钟后重置`;
  }

  function formatCompact(n) {
    const v = Number(n) || 0;
    if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
    if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`;
    return String(Math.round(v));
  }

  function toneOf(frac) {
    if (frac <= 0.2) return 'crit';
    if (frac <= 0.45) return 'warn';
    return 'ok';
  }

  function detectActiveModel() {
    const trigger = document.querySelector(SEL.modelPickerTrigger || '[data-chat-provider-model-picker="true"]');
    if (!trigger) return 'Gemini';
    return String(trigger.getAttribute('aria-label') || trigger.textContent || 'Gemini').split(',')[0].trim();
  }

  function pickDefaultGroup(groups) {
    if (!groups || !groups.length) return null;
    if (activeGroupId) {
      const hit = groups.find((g) => g.id === activeGroupId);
      if (hit) return hit;
    }
    const model = detectActiveModel().toLowerCase();
    const is3p = /claude|opus|sonnet|haiku|gpt|codex|openai/i.test(model);
    return groups.find((g) => (is3p ? g.id === '3p' : g.id === 'gemini')) || groups[0];
  }

  async function refreshQuota(force = false) {
    if (isRefreshing && !force) return;
    isRefreshing = true;
    if (hostEl) renderPopoverContent();
    try {
      const res = await runtime.rpc('getQuota', { force });
      if (res && Array.isArray(res.groups)) {
        quotaState = res;
        if (runtime.onQuotaUpdated) runtime.onQuotaUpdated(quotaState);
      }
    } catch (err) {
      quotaState = { ...quotaState, error: String(err && err.message ? err.message : err) };
    } finally {
      isRefreshing = false;
      if (hostEl) renderPopoverContent();
    }
  }

  function closePopover() {
    if (popVialCtl && typeof popVialCtl.dispose === 'function') {
      try { popVialCtl.dispose(); } catch {}
    }
    popVialCtl = null;
    if (hostEl && hostEl.parentNode) hostEl.parentNode.removeChild(hostEl);
    hostEl = null;
  }

  function buildQuotaRow(label, winObj) {
    const card = document.createElement('div');
    card.className = 'q-card';
    const top = document.createElement('div');
    top.className = 'q-top';
    const nm = document.createElement('span');
    nm.className = 'q-name';
    nm.textContent = label;
    const pctEl = document.createElement('span');
    const avail = Boolean(winObj && winObj.available && typeof winObj.remaining === 'number');
    const frac = avail ? Math.max(0, Math.min(1, winObj.remaining)) : 0;
    const pct = Math.round(frac * 100);
    const tone = avail ? toneOf(frac) : 'warn';
    pctEl.className = `q-pct ${tone}`;
    pctEl.textContent = avail ? `${pct}% 剩余` : '暂无数据';
    top.appendChild(nm);
    top.appendChild(pctEl);

    const track = document.createElement('div');
    track.className = 'q-track';
    const fill = document.createElement('div');
    fill.className = `q-fill ${tone}`;
    fill.style.width = `${avail ? Math.max(2, pct) : 0}%`;
    track.appendChild(fill);

    const sub = document.createElement('div');
    sub.className = 'q-sub';
    const left = document.createElement('span');
    left.textContent = avail ? formatResetCountdown(winObj.resetAt) : (winObj?.reason || '未返回窗口');
    const right = document.createElement('span');
    right.textContent = avail ? `已用 ${100 - pct}%` : '';
    sub.appendChild(left);
    sub.appendChild(right);

    card.appendChild(top);
    card.appendChild(track);
    card.appendChild(sub);
    return card;
  }

  function renderPopoverContent() {
    if (!hostEl || !hostEl.shadowRoot) return;
    const shadow = hostEl.shadowRoot;
    const card = shadow.querySelector('.card');
    if (!card) return;
    if (popVialCtl && typeof popVialCtl.dispose === 'function') {
      try { popVialCtl.dispose(); } catch {}
      popVialCtl = null;
    }

    const stats = runtime.getTelemetrySnapshot ? runtime.getTelemetrySnapshot() : {
      ctxTokens: 0, maxTokens: 1000000, tps: 0, cacheHitPct: 0, tokens5h: 0, tokens7d: 0, totalTokens: 0,
    };
    const pct = Math.min(100, Math.round((stats.ctxTokens / Math.max(1, stats.maxTokens)) * 100));
    const frag = document.createDocumentFragment();

    // Header
    const head = document.createElement('div');
    head.className = 'head';
    const hl = document.createElement('div');
    hl.className = 'head-l';
    const dot = document.createElement('span');
    dot.className = quotaState.ok ? 'dot' : 'dot warn';
    const title = document.createElement('span');
    title.className = 'title';
    title.textContent = 'Pulse 遥测与额度';
    const mp = document.createElement('span');
    mp.className = 'model-pill';
    mp.textContent = detectActiveModel();
    hl.appendChild(dot);
    hl.appendChild(title);
    hl.appendChild(mp);

    const hr = document.createElement('div');
    hr.className = 'head-r';
    const refBtn = document.createElement('button');
    refBtn.type = 'button';
    refBtn.className = 'icon-btn';
    refBtn.title = '立即刷新 5h / 周额度';
    refBtn.disabled = isRefreshing;
    refBtn.textContent = isRefreshing ? '…' : '↻';
    refBtn.addEventListener('click', () => {
      void refreshQuota(true);
    });
    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'icon-btn';
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closePopover);
    hr.appendChild(refBtn);
    hr.appendChild(closeBtn);
    head.appendChild(hl);
    head.appendChild(hr);
    frag.appendChild(head);

    // Hero: 512K Physical Water Vial + Context & Speed & Cache
    const hero = document.createElement('div');
    hero.className = 'hero';
    const vbox = document.createElement('div');
    vbox.className = 'vial-box';
    const vcv = document.createElement('canvas');
    vcv.className = 'vial-cv';
    vbox.appendChild(vcv);

    const hs = document.createElement('div');
    hs.className = 'hero-stats';
    const crow = document.createElement('div');
    crow.className = 'ctx-row';
    const cbig = document.createElement('span');
    cbig.className = 'ctx-big';
    cbig.textContent = `${pct}%`;
    const csub = document.createElement('span');
    csub.className = 'ctx-sub';
    csub.textContent = `上下文 ${formatCompact(stats.ctxTokens)} / ${formatCompact(stats.maxTokens)}`;
    crow.appendChild(cbig);
    crow.appendChild(csub);

    const mgrid = document.createElement('div');
    mgrid.className = 'metrics-grid';
    const addMetric = (lbl, val, isAcc) => {
      const c = document.createElement('div');
      c.className = 'm-chip';
      const l = document.createElement('span');
      l.className = 'm-lbl';
      l.textContent = lbl;
      const v = document.createElement('span');
      v.className = isAcc ? 'm-val accent' : 'm-val';
      v.textContent = val;
      c.appendChild(l);
      c.appendChild(v);
      mgrid.appendChild(c);
    };
    addMetric('实时速率', stats.tps > 0 ? `${stats.tps} tok/s` : '就绪', true);
    addMetric('缓存命中', `${stats.cacheHitPct || 0}%`, false);
    addMetric('累计用量', formatCompact(stats.totalTokens || 0), false);
    hs.appendChild(crow);
    hs.appendChild(mgrid);
    hero.appendChild(vbox);
    hero.appendChild(hs);
    frag.appendChild(hero);

    // Quota Section (5h + Weekly)
    const secHead = document.createElement('div');
    secHead.className = 'sec-head';
    const secTitle = document.createElement('span');
    secTitle.className = 'sec-title';
    secTitle.textContent = 'T3 Code 账户订阅额度（5 小时 / 周）';
    secHead.appendChild(secTitle);

    const groups = quotaState.groups || [];
    const selected = pickDefaultGroup(groups);
    if (groups.length > 1) {
      const tabs = document.createElement('div');
      tabs.className = 'tabs';
      for (const g of groups) {
        const tb = document.createElement('button');
        tb.type = 'button';
        tb.className = 'tab';
        tb.setAttribute('data-active', selected && selected.id === g.id ? '1' : '0');
        tb.textContent = g.id === 'gemini' ? 'Gemini' : (g.id === '3p' ? 'Claude / GPT' : g.name);
        tb.addEventListener('click', () => {
          activeGroupId = g.id;
          renderPopoverContent();
        });
        tabs.appendChild(tb);
      }
      secHead.appendChild(tabs);
    }
    frag.appendChild(secHead);

    if (quotaState.account && quotaState.account.email) {
      const acct = document.createElement('div');
      acct.className = 'acct-bar';
      const em = document.createElement('span');
      em.className = 'acct-email';
      em.textContent = `当前账号 · ${quotaState.account.email}`;
      const pl = document.createElement('span');
      pl.className = 'acct-plan';
      pl.textContent = quotaState.account.plan || 'T3 Antigravity';
      acct.appendChild(em);
      acct.appendChild(pl);
      frag.appendChild(acct);
    }

    const qlist = document.createElement('div');
    qlist.className = 'q-list';
    if (selected && selected.windows) {
      qlist.appendChild(buildQuotaRow('5 小时额度 (5h)', selected.windows['5h']));
      qlist.appendChild(buildQuotaRow('周额度 (Weekly)', selected.windows.weekly));
    } else {
      const empty = document.createElement('div');
      empty.className = 'q-card';
      empty.textContent = quotaState.error
        ? `暂未获取到 T3 Code 账号额度：${quotaState.error}`
        : '正在获取 T3 Code 登录账号的 5 小时与周额度...';
      qlist.appendChild(empty);
    }
    frag.appendChild(qlist);

    // Footer
    const foot = document.createElement('div');
    foot.className = 'foot';
    const fInfo = document.createElement('span');
    const timeStr = isRefreshing
      ? '同步中...'
      : (quotaState.fetchedAt
        ? new Date(quotaState.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        : '--:--:--');
    const hasWinTok = (stats.tokens5h || 0) > 0 || (stats.tokens7d || 0) > 0;
    fInfo.textContent = hasWinTok
      ? `5h ${formatCompact(stats.tokens5h)} · 周 ${formatCompact(stats.tokens7d)} · ${isRefreshing ? timeStr : `更新 ${timeStr}`}`
      : `累计 ${formatCompact(stats.totalTokens || 0)} · 缓存 ${stats.cacheHitPct || 0}% · ${isRefreshing ? timeStr : `更新 ${timeStr}`}`;
    const fActs = document.createElement('div');
    fActs.className = 'foot-actions';
    const compactBtn = document.createElement('button');
    compactBtn.type = 'button';
    compactBtn.className = 'act-btn';
    compactBtn.textContent = '/compact';
    compactBtn.addEventListener('click', () => {
      closePopover();
      const ed = document.querySelector(SEL.composerEditor || '[data-testid="composer-editor"]');
      if (ed) { ed.focus(); try { document.execCommand('insertText', false, '/compact'); } catch {} }
    });
    fActs.appendChild(compactBtn);
    foot.appendChild(fInfo);
    foot.appendChild(fActs);
    frag.appendChild(foot);

    card.replaceChildren(frag);

    if (G.__agVialCore && typeof G.__agVialCore.mountPhysicalWaterVial === 'function') {
      try {
        popVialCtl = G.__agVialCore.mountPhysicalWaterVial(vcv, { compact: false, isDark: () => runtime.isDark() });
        if (popVialCtl && typeof popVialCtl.setLevel === 'function') {
          popVialCtl.setLevel(Math.max(0.08, Math.min(1, pct / 100)));
        }
      } catch {}
    }
  }

  function openPopover(anchorEl) {
    if (hostEl) { closePopover(); return; }
    hostEl = document.createElement('div');
    hostEl.id = 't3-prism-pulse-popover-host';
    const shadow = hostEl.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = POPOVER_CSS;
    shadow.appendChild(style);

    const overlay = document.createElement('div');
    overlay.className = 'overlay';
    overlay.addEventListener('click', closePopover);

    const card = document.createElement('div');
    card.className = runtime.isDark() ? 'card' : 'card light';

    const rect = anchorEl && typeof anchorEl.getBoundingClientRect === 'function' ? anchorEl.getBoundingClientRect() : null;
    if (rect && rect.left < 300) {
      card.style.left = `${Math.max(12, Math.round(rect.left))}px`;
      card.style.bottom = `${Math.max(54, Math.round(window.innerHeight - rect.top + 8))}px`;
    } else if (rect) {
      const rightOffset = Math.max(16, Math.round(window.innerWidth - rect.right));
      card.style.right = `${rightOffset}px`;
      card.style.bottom = `${Math.max(54, Math.round(window.innerHeight - rect.top + 8))}px`;
    } else {
      card.style.right = '24px';
      card.style.bottom = '72px';
    }

    shadow.appendChild(overlay);
    shadow.appendChild(card);
    document.body.appendChild(hostEl);
    renderPopoverContent();
    const stale = !quotaState.ok || (Date.now() - (quotaState.fetchedAt || 0) > 15000);
    void refreshQuota(stale);
  }

  function start() {
    void refreshQuota(false);
    // Background poll is light; turn-complete and popover-open refreshes keep quota fresh while chatting.
    if (!pollTimer) pollTimer = setInterval(() => { if (!document.hidden) void refreshQuota(false); }, 120000);
    runtime.onTurnCompleted = () => {
      if (turnRefreshTimer) clearTimeout(turnRefreshTimer);
      turnRefreshTimer = setTimeout(() => { void refreshQuota(true); }, 2500);
    };
    if (!onKeyDown) {
      onKeyDown = (ev) => { if (ev.key === 'Escape' && hostEl) closePopover(); };
      document.addEventListener('keydown', onKeyDown);
    }
  }

  function teardown() {
    closePopover();
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (turnRefreshTimer) { clearTimeout(turnRefreshTimer); turnRefreshTimer = null; }
    if (onKeyDown) { document.removeEventListener('keydown', onKeyDown); onKeyDown = null; }
    runtime.onTurnCompleted = null;
  }

  runtime.getQuotaState = () => quotaState;
  runtime.togglePulsePopover = openPopover;
  runtime.registerFeature({ start, teardown });
})(typeof globalThis !== 'undefined' ? globalThis : window);
