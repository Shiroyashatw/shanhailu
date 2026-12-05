/* 《山海錄》v2 大關②（只在 ?art=3e、66×54 佈局；&lay=44 舊版面回歸模式不生效）：設定常數表＋即時時鐘＋暫停規則＋右鍵選單慢動作。
 * 依據：ALIGN-v2 §14 ②-1／②-2／②-3／②-9／②-11、§15.5；uiux.md §9.2–§9.10（2026-12-02）。
 * ・時鐘：5 遊戲分＝8 現實秒（r＝37.5 遊戲秒／現實秒），模擬連續；HUD 的 HH:MM 每 5 遊戲分跳一格；每 30 遊戲分批次呼叫一次 passTime(0.5)（②-11，不是每 5 分）。
 * ・暫停：固定對話（P1 泡泡、事件）、彈窗（overlay）、面板（建築面板）、戰鬥、G2、P 鍵；閒話泡泡不暫停。暫停＝時鐘不走、路人實際停下（js/stage3d_folk.js worldScale）。
 * ・慢動作：右鍵選單開著時世界 0.2×（額度內）、額度用完 0.5×；額度 +1 s／10 s、上限 6 s、起始滿；回到 0.2× 需額度 ≥1 s；切換那一刻邊框閃 150 ms。
 * 所有數值走 CFG（下面），之後只改這裡。 */
'use strict';

(function () {
  const L3 = window.SHL_LOCAL3D, X = L3 && L3._x, SD = window.SHL_STAGE3D_DATA;
  if (!X || !X.E3 || !SD || !SD.AREA.huiyao.lay66) return;
  const G = () => window.SHL, K = () => window.SHL && window.SHL._k, now = () => performance.now();

  // ================== 設定常數表（ALIGN-v2 §14／§15.5、uiux 9.4 參數化清單；待定項也保留入口） ==================
  const CFG = {
    clock: { gameMinPerStep: 5, realSecPerStep: 8, displayStepMin: 5, batchMin: 30, tickMs: 50 },   // ②-1／②-2／②-11
    move: { secPerCell: 0.22, diagCost: 1.414, animFrameMs: 110, wasdStartMs: 100, menuHoldMs: 150 },   // ②-4、9.7、9.10
    pathing: { dwellMs: 150, dwellRecalcMs: 100, replanMs: 250, blockedMs: 1000, markerFadeMs: 150, unreachFlashMs: 300 },   // 9.2.1 M2／M4／M6／M7
    buy: { directCells: 2, readyIdleSec: 10, readyPulseHz: 1 },   // Q10（9.2.3）
    crime: { confirmTimeoutSec: 5, previewRecalcMs: 100, farCells: 2, flashMs: 150 },   // Q11（9.2.4）
    slow: { menu: 0.2, spent: 0.5, budgetMax: 6, budgetStart: 6, regenSec: 1, regenEverySec: 10, reenterMin: 1, flashMs: 150, auto: 0.25, autoSec: 2.0, autoCooldownSec: 10 },   // ②-9
    g2: { putbackCells: 2, putbackSus: 0.30, leaveMaxCells: 4.0, advanceGameSec: 15, susFloor: 0.30, qHideBelow: 0.15, desat: 0.15, qScale: 1.25 },   // ②-6／②-7（衰減照 detect：視線內 −0.02、斷視線 −0.04／遊戲分；「？」在 SUS＜0.15 消失）
    detect: { susDecayPerGameMin: 0.02, susDecayBrokenPerGameMin: 0.04, omenMinSec: 1.0, robOmenSec: 1.5 },   // ②-8（V2 已驗；本輪只放入口）
    shop: { warnMin: 30, urgeMin: 5, stayGraceMin: 5 },   // ②-10
    crowd: { N_NORMAL: 14, N_HARD: 24, bandGuard: 8, bandAdult: 6, cullBandCells: 6 },   // §15.5：一屏常態／硬上限（舊 24／40 作廢）；人數規則屬③，本輪只集中成常數
    map: SD.AREA.huiyao.lay80 ? { walkable: 6159, w: 80, h: 96, whistleR: 18, doorToCounter: 7, guardToCounterSec: 6.74 } : { walkable: 2140, w: 66, h: 54, whistleR: 18, doorToCounter: 7, guardToCounterSec: 6.74 },   // gdtown2：可走 6,159（v2.0.6 occupancy 的 . 與 s；town-v2-validate.json walkable_cells。JSON self_check.walkable 仍寫 6161、沒跟著更新，已回報 TA）   // ②-12（驗收對照值）
    pace: { walker: 0.75, patrol: 0.92, chase: 5.0, alert: 2.2 },   // ②-4 路人／巡邏／追擊／警戒 格／秒（③④ 用；本輪只宣告）
    // 9.7 W6：移動與互動鍵集中一張表（之後設定頁可重綁）
    KEYMAP: { up: ['w', 'arrowup'], down: ['s', 'arrowdown'], left: ['a', 'arrowleft'], right: ['d', 'arrowright'], interact: ['e'], menu: ['f'], cycle: ['tab', 'q'], pause: ['p'], confirm: ['enter', '1'], cancel: ['escape', '2'], g2: { '1': 'putback', '2': 'leave', '3': 'other' } },
    txt: { blocked: '被擋住了', unreach: '過不去', paused: '暫停', ready: '點一下買 {price} 文', timeout: '已取消', ok: '確認', cancel: '取消',
      intent: { buy: '買 {price} 文', talk: '說話', door: '開門', steal: '偷', rob: '搶', hit: '下手' },
      grace: { title: '被盯上了', putback: '放回', leave: '離開視線', other: '不處理', hint: '不處理會被發現', leavePrev: '走 {L} 格，約 {s} 秒；{who}會起疑',
        why: { victim: '被偷者在場', none4: '4 格內沒有全擋處', blocked: '路被擋住了', half: '只有半遮擋，躲不掉', forbid: '只能躲進禁區', far: '離原處太遠' } },
      void: { gone: '貨沒了', price: '價錢變了', short: '錢不夠', closed: '打烊了', far: '目標走遠了' } },
  };
  CFG.clock.rate = CFG.clock.gameMinPerStep * 60 / CFG.clock.realSecPerStep;   // 37.5 遊戲秒／現實秒
  X.v2 = { CFG };

  // ================== 暫停規則（②-3） ==================
  const ST = { pend: 0, last: now(), pauseKey: false, g2: false, slow: { mode: 'off', budget: CFG.slow.budgetStart, regenAcc: 0, autoUntil: 0, autoNext: 0, flashes: 0, lastFlash: 0 }, scale: 1, shown: '', why: [] };
  const C3 = () => { const C = X.cur(); return C && C.W && C.W.a === 'huiyao' && C.W.A.lay66 ? C : null; };
  function pauseWhy() {
    const S = G() && G().state, w = []; if (!S) return ['nostate'];
    if (ST.pauseKey) w.push('key');
    if (ST.g2) w.push('g2');
    if (S.combat) w.push('combat');
    if (S.event) w.push('dialog');
    if (L3._hint && L3._hint.p1open && L3._hint.p1open()) w.push('dialog');
    if (S.overlay) w.push('popup');
    if (S.townTab) w.push('panel');
    return w;
  }
  const menuOpen = () => !!document.querySelector('.o3menu, .e3s-menu');

  // ================== 慢動作（②-9、9.10） ==================
  function flash() {
    const C = C3(); ST.slow.flashes++; ST.slow.lastFlash = now(); if (!C) return;
    let e = C.el.querySelector('.e3v-edge'); if (!e) { e = document.createElement('div'); e.className = 'e3v-edge'; e.setAttribute('data-testid', 'e3v-edge'); C.el.appendChild(e); }
    e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('on'), CFG.slow.flashMs);
  }
  function slowStep(dt) {
    const L = ST.slow, Q = CFG.slow, m0 = L.mode;
    if (menuOpen()) {
      if (L.mode === 'off') L.mode = L.budget > 0 ? 'menu' : 'spent';
      else if (L.mode === 'menu' && L.budget <= 0) { L.budget = 0; L.mode = 'spent'; }
      else if (L.mode === 'spent' && L.budget >= Q.reenterMin) L.mode = 'menu';
    } else L.mode = 'off';
    if (L.mode === 'menu') L.budget = Math.max(0, L.budget - dt);
    else { L.regenAcc += dt; while (L.regenAcc >= Q.regenEverySec) { L.regenAcc -= Q.regenEverySec; L.budget = Math.min(Q.budgetMax, L.budget + Q.regenSec); } }
    if (L.mode !== m0) flash();
  }
  const slowScale = () => { const L = ST.slow, Q = CFG.slow, m = L.mode === 'menu' ? Q.menu : L.mode === 'spent' ? Q.spent : 1, a = now() < L.autoUntil ? Q.auto : 1; return Math.min(m, a); };
  // 自動減速 ×0.25（2 s、冷卻 10 s；與選單取較慢者；G2 開著時不疊加）。觸發來源（目擊預兆）屬 V 系列，這裡只給入口
  function autoSlow() { const L = ST.slow, t = now(); if (ST.g2 || t < L.autoNext) return false; L.autoUntil = t + CFG.slow.autoSec * 1000; L.autoNext = t + (CFG.slow.autoSec + CFG.slow.autoCooldownSec) * 1000; return true; }

  // ================== 時鐘（②-1、②-2、②-11） ==================
  const tNow = () => { const S = G() && G().state; return S ? S.t + Math.floor(ST.pend / 60 / CFG.clock.displayStepMin) * CFG.clock.displayStepMin : 0; };   // 顯示用：S.t＋已累積的整 5 分
  function hud() {
    const g = G(), el = document.querySelector('[data-testid=clock] .ckm'); if (!g || !el) return;
    const t = tNow(), s = ' ' + g.fmtClock(t); if (el.textContent !== s) el.textContent = s;
    const ph = document.querySelector('[data-testid=phase]'); if (ph && g.fmtPhase) { const p = g.fmtPhase(t); if (ph.textContent !== p) ph.textContent = p; }
    let b = document.querySelector('[data-testid=e3v-pause]'); const on = ST.pauseKey;
    if (on && !b) { b = document.createElement('div'); b.className = 'e3v-pause'; b.setAttribute('data-testid', 'e3v-pause'); b.textContent = CFG.txt.paused; const C = C3(); if (C) C.el.appendChild(b); }
    if (!on && b) b.remove();
  }
  function tick() {
    const t = now(), dt = Math.min(0.25, (t - ST.last) / 1000); ST.last = t;
    const C = C3(); if (!C) { if (X.folk.worldScale) X.folk.worldScale(1); return; }
    const sc0 = ST.scale;   // 這段經過的時間照「上一刻」的倍率算（剛解除暫停的那一下不補算暫停期間）
    const why = ST.why = pauseWhy(); slowStep(why.length ? 0 : dt);
    let sc = ST.scale = why.length ? 0 : slowScale();
    if (ST.adv) { sc = ST.scale = 1; const g = Math.min(ST.adv.left, dt * CFG.clock.rate); ST.adv.left -= g; ST.pend += g; X.folk.worldScale(1); hud(); if (ST.adv.left <= 1e-9) { const f = ST.adv.cb; ST.adv = null; if (f) f(); } return; }   // G2 ③：世界 1× 推進剛好 N 遊戲秒（不吃暫停）
    X.folk.worldScale(sc);
    ST.pend += dt * sc0 * CFG.clock.rate;
    const B = CFG.clock.batchMin * 60;
    if (ST.pend >= B && !menuOpen() && !ST.g2 && !document.querySelector('.e3m-confirm')) { ST.pend -= B; const k = K(); if (k) { k.passTime(CFG.clock.batchMin / 60); k.commit(); } }   // 批次結算（選單、確認條、G2 開著時延後到關掉，免得重畫把它們關掉）
    hud();
  }
  setInterval(tick, CFG.clock.tickMs);

  window.addEventListener('keydown', (e) => {
    if (!C3() || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return;
    const k = (e.key || '').toLowerCase();
    if (CFG.KEYMAP.pause.includes(k) && !ST.g2) { ST.pauseKey = !ST.pauseKey; hud(); e.preventDefault(); }   // P：暫停（G2 中無效）
  });

  // 對外：hint 模組（閒話計時凍結、倍率）、移動模組、測試
  window.SHL_CLOCK = { paused: () => ST.why.length > 0, rate: () => ST.scale, scale: () => ST.scale, now: tNow, pending: () => ST.pend };
  X.v2.clock = {
    scale: () => ST.scale, paused: () => ST.why.length > 0, why: () => ST.why.slice(), now: tNow, pending: () => ST.pend,
    setG2: (on) => { ST.g2 = !!on; tick(); }, g2: () => ST.g2, pauseKey: () => ST.pauseKey,
    advance: (gs, cb) => { ST.adv = { left: gs, cb }; },   // G2 ③：世界 1× 推進 gs 遊戲秒後回呼
    slow: () => Object.assign({}, ST.slow), autoSlow, tick, menuOpen,
    _set: (o) => { Object.assign(ST.slow, o.slow || {}); if (o.pend !== undefined) ST.pend = o.pend; if (o.pauseKey !== undefined) ST.pauseKey = o.pauseKey; },
  };
})();
