/* 《山海錄》鬥坑的畫面（DEV-ARENA-b；SPEC-ARENA 6.5 生死狀與下場確認、6.3 三個對手、6.6 排名、第 7 節觀戰與收屍）
 * overlay 'pit'（js/ui.js 只多兩行：畫面一行、按鈕一行）。規則在 js/pit.js。
 * 「按兩次」：第一次按下去換成紅底的確認鈕，1.5 秒內再按不算（按了也不理），之後再按才成立。計時只在畫面這一層，不存檔。 */
'use strict';

window.SHL_PITUI = (function () {
  const G = window.SHL, D = window.SHL_DATA, PIT = window.SHL_PIT;
  if (!G || !PIT) return null;
  const K = G._k, STR = D.PIT_STR, P = D.PITS.dy;
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tx = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] !== undefined ? v[k] : m));
  const WAIT = 1500;
  let arm = null, pick = null;   // arm：{ k: 'oath'|'go', at }；pick：選了第幾個對手（確認畫面）
  let stake = 10, mine = 0;      // DEV-ARENA-c：押別人的一注幾兩；確認畫面押自己幾兩（0＝不押）。只在畫面這一層
  const armed = (k) => arm && arm.k === k;
  const ready = () => arm && Date.now() - arm.at >= WAIT;
  function press(k) { arm = { k, at: Date.now() }; setTimeout(() => { if (armed(k)) K.emit(); }, WAIT + 30); K.emit(); }

  const opt = (v, label, note, tid, cls) => '<button class="evopt' + (cls ? ' ' + cls : '') + '" data-a="pit" data-v="' + v + '" data-testid="' + tid + '">' + label + '<span>' + esc(note || '') + '</span></button>';
  const twice = (k, label, again, tid, note) => armed(k)
    ? '<button class="evopt' + (ready() ? '' : ' dis') + '" style="background:#7a1c14;color:#fff" data-a="pit" data-v="' + k + '2" data-testid="' + tid + '-confirm">' + again + '<span>' + (ready() ? '' : '……') + '</span></button>'
    : opt(k, label, note, tid, 'gold');
  function foeLine(o) {
    if (o.kind === 'beast') return tx('{name}・強度 {s}・' + STR.tag.beast, { name: D.ENEMIES[o.beast].name, s: o.s });
    const r = PIT.entry(o.pid), F = window.SHL_FAME, A = r && r.eq.sign && F ? F.author({ sign: r.eq.sign }) : null;
    const eq = r ? D.BASES[r.eq.b].name + (r.eq.r === 'blue' ? '（良品）' : r.eq.r === 'rare' ? '（稀有）' : '') + (A ? '・' + A.line : '') : '';
    return PIT.nameOf(o.pid) + '・強度 ' + Math.floor(o.s) + '・勝 ' + (r ? r.w : 0) + '・殺 ' + (r ? r.k : 0) + (eq ? '・' + eq : '') + (r ? '・' + STR.why[r.why] : '') + (o.kind !== 'man' ? '・' + STR.tag[o.kind] : '') + (o.kind === 'big' ? '・' + tx(STR.bigNote, { name: PIT.nameOf(o.other) }) : '');
  }
  // ================= 押注（DEV-ARENA-c；6.7） =================
  // 押自己：上限＝出場費（不押／一半／滿）；押對手的鈕不存在
  function selfBets(o, od) {
    const cap = PIT.fee(o.kind === 'beast' ? o.s : Math.floor(o.s), o.kind === 'beast'), full = PIT.betCount() >= P.bet.perNight;
    const L = [0].concat([Math.floor(cap / 2), cap].filter((v, i, a) => v >= 1 && a.indexOf(v) === i));
    if (full || !L.includes(mine)) mine = 0;
    return '<div class="lawacts" data-testid="pit-self">' + (full ? '<p class="sub">' + STR.betFull + '</p>' : L.map((v) => opt('self:' + v, v ? tx(STR.selfBtn, { amt: v }) : STR.selfNo, v ? tx(STR.selfSub, { back: PIT.back(v, od.ret) }) : '', 'pit-self-' + v, v === mine ? 'gold' : '')).join('')) + '</div>';
  }
  function betHtml(S, x) {
    const c = PIT.card(), n = PIT.betCount(), cap = c ? c.cap : P.bet.cap.night;
    let h = '<h3>' + STR.betHead + '</h3><p class="sub" data-testid="pit-bet-note">' + tx(STR.betNote, { n, max: P.bet.perNight, cap }) + '</p>';
    if (!c || !c.bouts.length) h += '<p class="sub">' + STR.betNone + '</p>';
    else if (n >= P.bet.perNight) h += '<p class="sub">' + STR.betFull + '</p>';
    else {
      const amts = [5, 10, 20, 60].filter((v) => v <= cap); if (!amts.includes(stake)) stake = amts[amts.length - 1];
      h += '<div class="lawacts">' + amts.map((v) => opt('stake:' + v, tx(STR.betStake, { amt: v }), '', 'pit-stake-' + v, v === stake ? 'gold' : '')).join('') + '</div><div class="lawacts" data-testid="pit-bets">';
      c.bouts.forEach((o) => ['a', 'b'].forEach((k) => {
        const side = o[k], od = PIT.odds(o.id, side);
        h += opt('bet:' + o.id + ':' + k, tx(STR.betBtn, { name: esc(PIT.who(side)) }) + '（' + esc(PIT.who(o.a)) + ' 對 ' + esc(PIT.who(o.b)) + '）', tx(STR.betSub, { amt: stake, back: PIT.back(stake, od.ret) }), 'pit-bet-' + o.id + '-' + k, S.silver < stake ? 'dis' : '');
      }));
      h += '</div>';
    }
    if (x.bets && x.bets.length) h += '<p class="sub" data-testid="pit-mybets">' + STR.myBets + '：' + x.bets.map((b) => esc(PIT.who(b.bout === 'self' ? 0 : b.side)) + ' ' + b.amt + ' 兩').join('、') + '</p>';
    return h;
  }
  function html(S) {
    const x = PIT.X(); if (!x) return '<h2>' + STR.title + '</h2>';
    const me = x.me, boss = D.NPCS.np_pitboss.name;
    let h = '<h2 data-testid="pit-title">' + STR.title + '・' + STR.boss + ' ' + esc(boss) + '</h2><div class="jbody lawpanel">';
    const ri = x.rank.indexOf(0);
    h += '<p data-testid="pit-me">勝 ' + me.w + '・殺 ' + me.k + '・連勝 ' + me.streak + '・鬥分 ' + me.score + (ri >= 0 ? '・排第 ' + (ri + 1) : '') + (x.king === 0 ? '・<b class="red">' + STR.king + '</b>' : '') + '</p>';
    if (x.oath === null) {
      h += '<h3>' + STR.oathTitle + '</h3><div data-testid="pit-oath-text">' + STR.oathLines.map((l) => '<p class="red"><b>' + l + '</b></p>').join('') + '<p class="sub">' + STR.oathNote + '</p></div>';
      h += '<div class="lawacts">' + twice('oath', STR.oathBtn, STR.oathConfirm, 'pit-oath') + opt('no', STR.oathNo, '', 'pit-oath-no') + '</div>';
    } else {
      const L = PIT.offer(), o = pick !== null ? L[pick] : null;
      if (o) {
        const od = PIT.selfOdds(o), hp = S.hp, mx = G.maxHp();
        h += '<h3>' + STR.goTitle + '</h3><div data-testid="pit-confirm"><p>對手：' + esc(foeLine(o)) + '</p><p>你：生命 ' + hp + '／' + mx + (hp < 0.7 * mx ? '　<b class="red">' + STR.hurt + '</b>' : '') + '</p>';
        h += '<p class="sub" data-testid="pit-odds">莊家的賠率：押你，押 10 兩、贏了拿回 ' + od.back10 + ' 兩（坑主看人很準，你藏不了招）</p>';
        h += selfBets(o, od);
        h += '<p class="red"><b>' + STR.oathLines[0] + STR.oathLines[1] + '</b></p><p class="red"><b>' + STR.goWarn + '</b></p></div>';
        h += '<div class="lawacts">' + twice('go', STR.goBtn, STR.goConfirm, 'pit-go', '出場費 ' + PIT.fee(o.kind === 'beast' ? o.s : Math.floor(o.s), o.kind === 'beast') + ' 兩（贏了才拿）') + opt('cancel', STR.goNo, '', 'pit-cancel') + '</div>';
      } else {
        const fin = L.some((q) => q.kind === 'semi' || q.kind === 'final');
        h += '<h3>' + (fin ? STR.finalsHead : STR.offerHead) + (x.fought === PIT.night() && !fin ? '・' + STR.fought : '') + '</h3><div class="lawacts" data-testid="pit-offers">';
        L.forEach((q, i) => (h += opt('pick:' + i, q.kind === 'beast' ? STR.tag.beast : STR.tag[q.kind] || STR.tag.man, foeLine(q), 'pit-offer-' + i)));
        h += '</div>' + (x.king === 0 && L.some((q) => q.kind === 'big') ? '<p class="sub red">' + STR.kingMust + '</p>' : '');
      }
    }
    if (pick === null) h += betHtml(S, x);   // 確認畫面只押自己
    // 看與收
    const T = x.hist.filter((q) => q[0] === PIT.night());
    h += '<h3>' + STR.boutsHead + '</h3><div data-testid="pit-tonight">' + (T.length ? T.map((q) => '<p class="sub">' + esc(PIT.who(q[2])) + ' 對 ' + esc(PIT.who(q[3])) + '：' + esc(PIT.who(q[4])) + '贏</p>').join('') : '<p class="sub">還沒開打。</p>') + '</div>';
    const nb = x.bodies.d === PIT.night() ? x.bodies.list.length : 0;
    h += '<div class="lawacts">' + opt('watch', STR.watch, STR.watchNote, 'pit-watch') + (nb ? opt('bury', STR.bury + '（' + nb + '）', tx(STR.buryNote, { n: P.bury.pay }), 'pit-bury') : '') + '</div>';
    // 名冊（6.6 排名）
    h += '<h3>' + STR.rosterHead + '</h3><div data-testid="pit-roster" style="display:grid;grid-template-columns:1fr 1fr;column-gap:12px">';
    x.rank.forEach((q, i) => {
      const r = q === 0 ? null : PIT.entry(q);
      h += '<p class="sub" style="margin:2px 0" data-testid="pit-rank-' + i + '">' + (i + 1) + '. ' + esc(q === 0 ? STR.you : PIT.nameOf(q)) + (r ? '・強度 ' + Math.floor(r.s) + '・勝 ' + r.w + '・殺 ' + r.k : '') + (x.king === q ? '・' + STR.king : '') + '</p>';
    });
    return h + '</div></div>';
  }
  function act(v) {
    const [a, b] = String(v).split(':');
    switch (a) {
      case 'oath': return press('oath');
      case 'oath2': if (!ready()) return; arm = null; return PIT.sign();
      case 'no': arm = null; return G.setOverlay('pit');
      case 'pick': pick = +b; arm = null; return K.emit();
      case 'go': return press('go');
      case 'go2': { if (!ready()) return; const i = pick, m = mine; arm = null; pick = null; mine = 0; return m > 0 ? PIT.betSelf(i, m) : PIT.fight(i); }
      case 'cancel': arm = null; pick = null; mine = 0; return K.emit();
      case 'self': mine = +b; return K.emit();
      case 'stake': stake = +b; return K.emit();
      case 'bet': { const [, id, sd] = String(v).split(':'), o = (PIT.card() || { bouts: [] }).bouts.find((q) => q.id === id); return o && PIT.bet(id, sd === 'a' ? o.a : o.b, stake); }
      case 'watch': return PIT.watch();
      case 'bury': return PIT.bury();
    }
  }
  return { html, act };
})();
