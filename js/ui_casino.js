/* 《山海錄》骰坊的畫面（DEV-CASINO-a；SPEC-CASINO 第 8 節）
 * 須在 js/ui.js 之前載入；ui.js 只做四件事：建築面板 type 'dice' 交給 panelHtml、浮層 casino_bj／casino_slot（DEV-CASINO-b 搖錢匣）交給 overlayHtml、
 * 點擊 data-a="casino" 交給 uiAct、浮層開著時按鍵交給 key。牌與座位都是方塊加字，不用新圖。
 */
'use strict';
window.SHL_CASINO_UI = (function () {
  const CS = window.SHL_CASINO, BJE = window.SHL_BJ, G = window.SHL, D = window.SHL_DATA;
  if (!CS || !G) return null;
  const STR = D.CASINO_STR, BJ = D.CASINO.dy.bj, SL = D.CASINO.dy.slot, SLT = window.SHL_SLOT, IC = window.SHL_ICONS || { has: () => false };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  let bet = 10; // 押注欄的值（只是畫面狀態；按發牌時才定）
  const clampBet = () => (bet = Math.max(BJ.bet[0], Math.min(CS.betMax(), bet)));
  const pit = () => window.SHL_PIT && typeof window.SHL_PIT.open === 'function';

  // ---------- 建築面板（骰爺坐鎮；牌桌、下樓・鬥坑） ----------
  function panelHtml(S) {
    const c = CS.X(), w = CS.why(), n = c.wd === G.Time.wdayOf(S.t) ? c.bj.n : 0;
    let h = '<div class="irow" style="left:0;top:8px">';
    h += '<div class="ibox' + (w ? ' dis' : '') + '" data-a="casino" data-v="table" data-testid="casino-table"><span class="ic">牌</span><span><b>' + STR.table + '</b>' + STR.tableNote + '・' + tx(STR.tonight, { n, max: BJ.hands }) + '</span></div>';
    const sn = c.wd === G.Time.wdayOf(S.t) ? c.slot.n : 0;
    h += '<div class="ibox' + (w ? ' dis' : '') + '" data-a="casino" data-v="slot" data-testid="casino-slot"><span class="ic">匣</span><span><b>' + STR.slot + '</b>' + STR.slotNote + '・' + tx(STR.slotTonight, { n: sn, max: SL.pulls }) + '</span></div>';
    if (pit()) h += '<div class="ibox" data-a="casino" data-v="pit" data-testid="casino-pit"><span class="ic">坑</span><span><b>' + STR.pit + '</b>' + STR.pitNote + '</span></div>';
    h += '</div><div class="note" style="top:84px" data-testid="casino-note">' + esc(w || tx(STR.rep, { rep: window.SHL_BLACK ? window.SHL_BLACK.X().rep : 0, max: CS.betMax() }) + '・' + STR.rules) + '</div>';
    return h;
  }

  // ---------- 牌桌浮層 ----------
  function card(c, hide, mr) {
    const st = 'display:inline-flex;flex-direction:column;align-items:center;justify-content:center;width:40px;height:56px;margin-right:' + mr + 'px;border:1px solid var(--ink-3);font-weight:700;font-size:16px;line-height:1.1;vertical-align:top;';
    if (hide) return '<span style="' + st + 'background:var(--hatch)" data-testid="bj-hole"></span>';
    const red = [0, 2].includes(Math.floor(c / 13));
    return '<span style="' + st + 'background:#e6dcc6;color:' + (red ? 'var(--red)' : '#1a1814') + '" title="' + BJE.name(c) + '">' + BJE.RANK[c % 13] + '<small style="font-size:12px">' + BJE.SUIT[Math.floor(c / 13)] + '</small></span>';
  }
  // 放不下就疊起來（w＝可用寬）
  const cards = (L, hideFrom, w) => { const mr = L.length > 1 ? Math.min(3, Math.floor(((w || 240) - 40) / (L.length - 1)) - 40) : 3; return '<div style="height:58px;white-space:nowrap">' + L.map((c, i) => card(c, hideFrom !== undefined && i >= hideFrom, mr)).join('') + '</div>'; };
  function face(o) {
    const p = o && o.p, id = !o ? 'fig_man' : !p ? (o.kind === 'road' && /兵/.test(o.label) ? 'fig_soldier' : 'fig_man')
      : window.SHL_NPC.ageOf(p) >= 55 ? 'fig_elder' : p.pres === 'f' ? 'fig_woman' : p.smell === 'soldier' ? 'fig_soldier' : 'fig_man';
    return IC.has(id) ? '<i class="px ic-' + id + '" style="width:28px;height:28px;flex:none"></i>' : '';
  }
  function overlayHtml(S) {
    if (S.overlay === 'casino_slot') return slotHtml(S);
    const c = CS.X(), wd = G.Time.wdayOf(S.t), live = c.wd === wd, hand = live ? c.bj.hand : null, v = hand ? CS.view(c) : null;
    const turn = !!(v && v.turn), busy = !!(hand && !hand.done), why = CS.why();
    clampBet();
    let h = '<h2 data-testid="bj-title">' + STR.title + '<span style="margin-left:16px;font-size:13px;color:var(--ink-2)" data-testid="bj-count">' + tx(STR.tonight, { n: live ? c.bj.n : 0, max: BJ.hands }) + '・' + tx(STR.net, { v: live ? (c.net > 0 ? '+' : '') + c.net : 0 }) + '</span></h2>';
    h += '<div style="position:relative;height:520px">';
    // 莊家
    const dt = v ? (turn ? BJE.val(v.D[0]) : BJE.tot(v.D).t) : '';
    h += '<div style="position:absolute;left:220px;top:0;width:240px;text-align:center" data-testid="bj-dealer"><div style="color:var(--ink-2);margin-bottom:4px">' + STR.dealer + (v ? '・' + (turn ? STR.up + ' ' : '') + dt + (v.done && BJE.tot(v.D).t > 21 ? ' ' + STR.res.bust : '') : '') + '</div>' + (v ? cards(v.D, turn ? 1 : undefined) : cards([])) + '</div>';
    // 四家
    const seats = hand ? hand.seats.map((s) => CS.seatOf(s, c.wd)) : live ? CS.seatList() : [null, null, null];
    [0, 1, 2, 3].forEach((pos) => {
      const me = pos === 2, o = me ? null : seats[pos > 2 ? 2 : pos], x = 4 + pos * 170;
      const H = v ? v.H[pos] : [], t = H.length ? BJE.tot(H).t : '';
      const res = v && v.done ? STR.res[v.how[pos]] || '' : '', b = me ? (hand ? hand.bet * (v && v.dbl[2] ? 2 : 1) : bet) : o ? o.bet * (v && v.dbl[pos] ? 2 : 1) : '';
      const who = me ? STR.seatName[pos] + '・' + STR.you : o ? esc(o.label) + ' ' + STR.style[o.style] : '';
      h += '<div style="position:absolute;left:' + x + 'px;top:110px;width:162px;height:170px;border:1px solid ' + (me ? 'var(--gold)' : 'var(--line)') + ';background:var(--cell);padding:6px" data-testid="bj-seat-' + pos + '">';
      h += '<div style="display:flex;align-items:center;gap:6px;height:30px">' + (me ? '' : face(o)) + '<span style="overflow:hidden;white-space:nowrap">' + (me ? '' : '<span class="sub">' + STR.seatName[pos] + '</span><br>') + who + '</span></div>';
      h += '<div style="margin-top:8px;overflow:hidden">' + cards(H, undefined, 148) + '</div>';
      h += '<div style="margin-top:6px">' + (t !== '' ? '<b>' + t + '</b>　' : '') + (b !== '' ? STR.bet + ' ' + b : '') + (res ? '　<b class="' + (/贏|天生/.test(res) ? 'gold' : /輸|爆/.test(res) ? 'red' : '') + '" data-testid="bj-res-' + pos + '">' + res + '</b>' : '') + (!me && o ? '<br><span class="sub">帶 ' + o.stack + ' 兩</span>' : '') + '</div>';
      h += '</div>';
    });
    // 押注與按鈕
    const b0 = (val, label, tid, dis) => '<button class="btn' + (dis ? ' dis' : ' gold') + '"' + (dis ? ' disabled' : '') + ' data-a="casino" data-v="' + val + '" data-testid="' + tid + '">' + label + '</button>';
    h += '<div style="position:absolute;left:4px;top:300px;display:flex;align-items:center;gap:8px">' + STR.silver + ' <b data-testid="bj-silver">' + S.silver + '</b>　' + STR.bet + ' '
      + b0('bet:-1', '−', 'bj-bet-minus', busy) + '<b style="width:28px;text-align:center" data-testid="bj-bet">' + (busy ? hand.bet : bet) + '</b>' + b0('bet:1', '+', 'bj-bet-plus', busy) + '<span class="sub">' + BJ.bet[0] + '–' + CS.betMax() + ' 兩（← →）</span></div>';
    const full = live && c.bj.n >= BJ.hands;
    h += '<div style="position:absolute;left:4px;top:340px;display:flex;gap:8px">' + b0('deal', STR.deal + ' Enter', 'bj-deal', busy || full || !!why || S.silver < bet)
      + b0('hit', STR.hit + ' H', 'bj-hit', !turn) + b0('stand', STR.stand + ' S', 'bj-stand', !turn) + b0('double', STR.double + ' D', 'bj-double', !(turn && v.H[2].length === 2 && S.silver >= hand.bet)) + '</div>';
    h += '<div class="sub" style="position:absolute;left:4px;top:384px" data-testid="bj-rules">' + (why || (full ? STR.full : STR.rules)) + '</div>';
    h += '<div class="olog" style="position:absolute;left:4px;top:410px;height:106px;width:668px;overflow:hidden">' + S.log.slice(-6).map((l) => '<div class="' + l.cls + '">' + esc(l.text) + '</div>').join('') + '</div>';
    return h + '</div>';
  }

  // ---------- 搖錢匣浮層（第 8 節：匣格 96×96、字 20px、金框，中獎框變金底） ----------
  const FX = new URLSearchParams(location.search).get('fx') !== '0';
  function slotHtml(S) {
    const c = CS.X(), live = c.wd === G.Time.wdayOf(S.t), n = live ? c.slot.n : 0, why = CS.why(), full = n >= SL.pulls;
    const r = n ? CS.reels(c.wd, n) : null, same = r && r[0] === r[1] && r[1] === r[2], win = !!r && (SLT.jack(r) || SLT.pay(r, SL, 0) > 0);
    let h = '<h2 data-testid="slot-title">' + STR.slotTitle + '<span style="margin-left:16px;font-size:13px;color:var(--ink-2)" data-testid="slot-count">' + tx(STR.slotTonight, { n, max: SL.pulls }) + '・' + tx(STR.net, { v: live ? (c.net > 0 ? '+' : '') + c.net : 0 }) + '</span></h2>';
    h += '<div style="position:relative;height:520px">';
    h += '<div class="gold" style="position:absolute;left:0;top:10px;width:676px;text-align:center;font-size:18px" data-testid="slot-pot">' + tx(STR.pot, { n: Math.floor(c.pot) }) + '</div>';
    [0, 1, 2].forEach((i) => {
      h += '<div data-testid="slot-reel-' + i + '" style="position:absolute;left:' + (150 + i * 108) + 'px;top:60px;width:96px;height:96px;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700;border:2px solid var(--gold);'
        + (same && win ? 'background:var(--gold);color:#131210' : 'background:var(--cell)') + '">' + (r ? STR.sym[r[i]] : '—') + '</div>';
    });
    const no = !!why || full || S.silver < SL.cost;
    // 拉桿（可點）
    h += '<div data-a="casino" data-v="pull" style="position:absolute;left:494px;top:58px;width:4px;height:64px;background:var(--ink-3);cursor:pointer"></div><div data-a="casino" data-v="pull" data-testid="slot-lever" title="' + STR.pull + '" style="position:absolute;left:484px;top:116px;width:24px;height:24px;border-radius:50%;background:var(--red);cursor:pointer"></div>';
    h += '<div class="sub" style="position:absolute;left:0;top:176px;width:676px;text-align:center">' + STR.payLine + '</div>';
    const what = !r ? '' : same ? tx(STR.three, { name: STR.sym[r[0]] }) + (win && !SLT.jack(r) ? '，' + tx(STR.back, { n: SL.pay[r[0]] }) : '') : win ? STR.mix + '，' + tx(STR.back, { n: SL.pay.mix }) : STR.none;
    const b0 = (val, label, tid) => '<button class="btn' + (no ? ' dis' : ' gold') + '"' + (no ? ' disabled' : '') + ' data-a="casino" data-v="' + val + '" data-testid="' + tid + '">' + label + '</button>';
    h += '<div style="position:absolute;left:4px;top:214px;display:flex;align-items:center;gap:8px">' + STR.silver + ' <b data-testid="slot-silver">' + S.silver + '</b>　'
      + b0('pull', STR.pull + ' Space', 'slot-pull') + b0('pull10', STR.pull10 + ' R', 'slot-pull10') + '<span data-testid="slot-last">' + (what ? tx(STR.lastPull, { what }) : '') + '</span></div>';
    h += '<div class="sub" style="position:absolute;left:4px;top:258px" data-testid="slot-rules">' + (why || (full ? STR.slotFull : '')) + '</div>';
    h += '<div class="olog" style="position:absolute;left:4px;top:290px;height:226px;width:668px;overflow:hidden">' + S.log.slice(-12).map((l) => '<div class="' + l.cls + '">' + esc(l.text) + '</div>').join('') + '</div>';
    return h + '</div>';
  }
  // 拉完的動畫：每格字換 6 次（每次 60 毫秒）依序停；?fx=0 不動。結果早已扣錢存檔，動畫只是畫面
  function spin() {
    if (!FX) return;
    const names = SL.reel.map((x) => STR.sym[x[0]]);
    [0, 1, 2].forEach((i) => {
      const el = document.querySelector('[data-testid=slot-reel-' + i + ']'); if (!el) return;
      const fin = el.textContent, steps = 6 * (i + 1);
      for (let j = 0; j < steps; j++) setTimeout(() => { el.textContent = names[(j + i * 2) % names.length]; }, j * 60);
      setTimeout(() => { el.textContent = fin; }, steps * 60);
    });
  }

  function uiAct(v) {
    const [a, b] = String(v).split(':');
    switch (a) {
      case 'table': if (CS.why()) { G._k.log(CS.why(), 'bad'); return G._k.emit(); } return G.setOverlay('casino_bj');
      case 'pit': return pit() && window.SHL_PIT.open();
      case 'slot': if (CS.why()) { G._k.log(CS.why(), 'bad'); return G._k.emit(); } CS.potSync(); return G.setOverlay('casino_slot');
      case 'pull': case 'pull10': { const ok = CS.pull(a === 'pull10' ? 10 : 1); if (ok) spin(); return ok; }
      case 'bet': bet += +b; clampBet(); return G._k.emit();
      case 'deal': return CS.deal(clampBet());
      case 'hit': return CS.hit();
      case 'stand': return CS.stand();
      case 'double': return CS.double();
    }
    return false;
  }
  // 浮層開著時的鍵（Esc 由 ui.js 現成處理）；回 true＝吃掉
  const KEYS = { Enter: 'deal', h: 'hit', H: 'hit', s: 'stand', S: 'stand', d: 'double', D: 'double', ArrowLeft: 'bet:-1', ArrowRight: 'bet:1' };
  const SKEYS = { ' ': 'pull', r: 'pull10', R: 'pull10' };
  function key(ev) { const k = (G.state.overlay === 'casino_slot' ? SKEYS : KEYS)[ev.key]; if (!k) return false; ev.preventDefault(); uiAct(k); return true; }

  return { panelHtml, overlayHtml, uiAct, key };
})();
