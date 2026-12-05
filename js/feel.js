/* 《山海錄》DEV-FEEL 回饋與警示（規則見 docs/specs/SPEC-TIME.md 6.7）
 * 1. 飽食、疲累、寒意、生命跨過「留意」「危險」兩級時寫一行白話日誌（回到安全再跨才再寫），右欄條與狀態牌變明顯，危險級加畫面邊緣暈影。
 * 2. 危險行動先攔：game.js 的 guarded() 撤回會餓到扣生命或會死的那一下點擊，這裡出確認框（先吃再走／照走／算了）。
 * 3. 死於飢餓、寒冷、力竭時，墓誌銘多列死前的警示與「最後一次吃東西是 N 小時前」。
 * 4. 共用橫幅 banner()：委託達成（寫明去哪交）、交付委託、入會與升階、熟練度到整十、拿到稀有以上的東西。
 * 橫幅、確認框、暈影都放在 #app 外（固定在視窗上），不動三欄版面；?fx=0 時不做動畫，文字照出。
 * 存檔欄位 S.feel = { w: {food, fat, cold, hp}（已寫過的級）, f（上次看到的飽食）, ate（最後一次吃東西的時刻）, hist: [{t, text}] }；舊檔缺欄位時第一次結算補上。
 */
'use strict';
window.SHL_FEEL = (function () {
  const D = window.SHL_DATA, G = window.SHL, K = G._k, TM = G.Time;
  const FXON = new URLSearchParams(location.search).get('fx') !== '0';
  const STR = {
    food: ['你有點餓了。飽食低於 30 就不再自然回血。{eat}', '你餓得發慌。再不吃東西，飽食見底後每小時掉 3 點生命。{eat}'],
    fat: ['你累了，腳步發沉、出手不準。找客棧歇息或露宿睡一覺。', '你累到極限了，每小時掉 2 點生命。現在就歇息或露宿。'],
    cold: ['你冷得發抖，走得慢，也不再自然回血。生火、進城或穿暖些。', '你凍得手腳發僵，每小時都在掉生命。馬上生火或進屋。'],
    hp: ['你傷得不輕，生命只剩三成。用藥、吃飽歇息，別再硬闖。', '你命懸一線，再挨一下就可能死。立刻用藥或退回城裡。'],
    eat: '行囊裡有{name}，點它就能吃。', noFood: '行囊裡沒有吃的：客棧有熱湯，市集有乾糧。',
    ask: '先停一下', askDead: '走完這一趟你會撐不住：約 {h} 小時後{cause}。', askStarve: '走完這一趟你會斷糧：飽食 {food} → 0，生命 {hp} → {hp2}。',
    eatGo: '先吃{name}再走', go: '照走', no: '算了',
    ate: '你最後一次吃東西是 {h} 小時前。', why: '死前：',
    questDone: '委託達成：回{town}・{where}交付', claimed: '交付委託「{title}」，得銀 {n} 兩', join: '入會：{name}・{rank}', rank: '升階：{name}・{rank}',
    prof: '{name}熟練度到了 {lv}', rare: '得到{grade}：{name}', grade: { rare: '稀有', legend: '傳奇' },
    menuOn: '危險行動先提醒：開', menuOff: '危險行動先提醒：關（不再提醒）',
  };
  // 兩級門檻取 D.SURVIVAL_STAGES 裡已經有後果的階（6.1）：值＝該階的級（0 安全、1 留意、2 危險）
  const STAGE_LV = { food: { hungry: 1, starving: 2, out: 2 }, fat: { weary: 1, spent: 2 }, cold: { shiver: 1, numb: 2, frozen: 2 } };
  const HP_LV = [0.3, 0.15]; // 生命：右欄原有的紅字門檻三成＝留意；一成五＝危險
  const KEYS = ['food', 'fat', 'cold', 'hp'];
  const CAUSES = () => Object.values(D.TIME_STR.cause);
  const tx = (s, o) => s.replace(/\{(\w+)\}/g, (m, k) => (o[k] === undefined ? m : o[k]));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function level(S, k) {
    if (k === 'hp') { const r = S.hp / G.maxHp(); return r <= HP_LV[1] ? 2 : r <= HP_LV[0] ? 1 : 0; }
    return STAGE_LV[k][G.stageOf(k, k === 'cold' ? S.cold || 0 : S[k]).id] || 0;
  }
  function foodSlot(S) {
    let best = -1, f = 0;
    S.pack.forEach((it, i) => { const I = it && it.k !== 'eq' && D.ITEMS[it.k], u = I && I.type === 'use' && I.use && I.use.food; if (u > f) { f = u; best = i; } });
    return best;
  }
  function fields(S) {
    if (!S.feel) S.feel = { w: {}, f: S.food, ate: S.t, hist: [] };
    KEYS.forEach((k) => { if (S.feel.w[k] === undefined) S.feel.w[k] = 0; });
    return S.feel;
  }
  // 每次 commit 結算（game.js 的 EXT.after）：記最後一次吃東西的時刻、跨門檻寫日誌
  function after() {
    const S = K.S; if (!S || S.dead || !S.pack) return;
    const F = fields(S);
    if (S.food > F.f + 0.5) F.ate = S.t;
    F.f = S.food;
    KEYS.forEach((k) => {
      const l = level(S, k);
      if (!l) { F.w[k] = 0; return; }
      if (l <= F.w[k]) return;
      F.w[k] = l;
      const i = foodSlot(S);
      const text = tx(STR[k][l - 1], { eat: i >= 0 ? tx(STR.eat, { name: G.itemName(S.pack[i]) }) : STR.noFood });
      K.log(text, 'bad');
      F.hist.push({ t: S.t, k, text }); if (F.hist.length > 4) F.hist.shift();
    });
  }
  K.ext('feel', { after });

  // ---------- 畫面：條與牌的級、暈影 ----------
  function cls(S, k) { const l = S && S.scene !== 'naming' && S.scene !== 'title' && S.pack ? level(S, k) : 0; return l ? ' fl' + l : ''; }
  function vignette(S) {
    const on = !!(S && S.pack && !S.dead && S.scene !== 'title' && S.scene !== 'naming' && KEYS.some((k) => level(S, k) === 2));
    document.documentElement.classList.toggle('feel-danger', on);
  }
  if (FXON) document.documentElement.classList.add('feel-fx');

  // ---------- 橫幅 ----------
  let box = null; const shown = [];
  function banner(text, kind) {
    if (!box) { box = document.createElement('div'); box.id = 'feel-banners'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.className = 'feel-banner ' + (kind || 'good'); el.setAttribute('data-testid', 'feel-banner'); el.textContent = text;
    box.appendChild(el); shown.push(text);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 4500);
    return el;
  }
  // 委託「去哪交」：本地委託板（鎮衙、募兵處…）或給委託的人
  function handIn(q) {
    if (q.giver) return '找' + D.NPCS[q.giver].name;
    if (q.bid && D.BUILDINGS[q.bid]) return D.BUILDINGS[q.bid].name; // DEV-WILD-c：分店的本地委託在那間店交
    const b = Object.keys(D.BUILDINGS).find((id) => D.BUILDINGS[id].place === q.town && D.BUILDINGS[id].type === 'board');
    return b ? D.BUILDINGS[b].name : '委託板';
  }
  const ready = (q) => q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && G.countItem(q.item) >= q.need);
  function readyLine(q) { return tx(STR.questDone, { town: D.NODES[q.town].name, where: handIn(q) }); }

  // 熟練度、稀有物品、委託達成：每次畫面更新時跟上一次比（S 換了＝讀檔、重開、撤回，就重新記底不出橫幅）
  let seenS = null, seen = null;
  function snap(S) {
    return { q: new Set(S.quests.filter(ready).map((q) => q.id)), prof: Object.assign({}, ...Object.keys(S.prof).map((k) => ({ [k]: G.profLv(k) }))), items: new Set(S.pack.filter((it) => it && /rare|legend/.test(G.gradeOf(it)))) };
  }
  function diff(S) {
    if (!S || !S.pack || !S.prof || S.dead) { seenS = null; return; }
    if (seenS !== S) { seenS = S; seen = snap(S); return; }
    const now = snap(S);
    S.quests.forEach((q) => { if (now.q.has(q.id) && !seen.q.has(q.id) && q.status !== 'claimed') banner(readyLine(q), 'quest'); });
    D.PROFS.forEach((p) => { const a = seen.prof[p.id] || 0, b = now.prof[p.id] || 0; if (Math.floor(b / 10) > Math.floor(a / 10)) banner(tx(STR.prof, { name: p.name, lv: Math.floor(b / 10) * 10 })); });
    now.items.forEach((it) => { if (!seen.items.has(it)) banner(tx(STR.rare, { grade: STR.grade[G.gradeOf(it)], name: G.itemName(it) }), 'rare'); });
    seen = now;
  }
  G.on((S) => { diff(S); vignette(S); });
  TM.on('quest.claimed', (e) => { const q = K.S.quests.find((x) => x.id === e.id); banner(tx(STR.claimed, { title: q ? q.title.replace(/ ×\d+/, '') : '', n: e.reward })); });
  const RT = () => window.SHL_ROUTE;
  TM.on('route.join', (e) => { if (RT()) banner(tx(STR.join, { name: RT().fname(e.f), rank: RT().rankName(e.f, e.rank) })); });
  TM.on('route.rank', (e) => { if (RT()) banner(tx(STR.rank, { name: RT().fname(e.f), rank: RT().rankName(e.f, e.rank) })); });

  // ---------- 危險行動的確認框 ----------
  let ask = null;
  function closeAsk() { if (ask && ask.parentNode) ask.parentNode.removeChild(ask); ask = null; }
  function askHtml(trip, S) {
    const pv = trip.pv, i = foodSlot(S);
    const msg = pv.dead ? tx(STR.askDead, { h: Math.max(1, Math.ceil(pv.deathIn)), cause: pv.cause }) : tx(STR.askStarve, { food: trip.food, hp: trip.hp, hp2: pv.hp });
    return '<div class="fa-box"><h3>' + STR.ask + '</h3><p data-testid="feel-ask-text">' + esc(msg) + '</p><div class="fa-btns">' +
      (i >= 0 ? '<button class="btn" data-feel="eat" data-testid="feel-eat">' + esc(tx(STR.eatGo, { name: G.itemName(S.pack[i]) })) + '</button>' : '') +
      '<button class="btn" data-feel="go" data-testid="feel-go">' + STR.go + '</button><button class="btn" data-feel="no" data-testid="feel-no">' + STR.no + '</button></div></div>';
  }
  // ui.js 的點擊處理經過這裡：一次點擊＝一次行動；會出事就撤回並問，「照走」帶 ack 重跑同一個按鈕，同一趟不再問
  function click(ev, run) {
    if (ask) return;
    const el = ev.target && ev.target.closest ? ev.target.closest('[data-a]') : null;
    const n0 = shown.length;
    const trip = G.guarded(() => run(ev));
    if (!trip || !el) return;
    // 撤回的那一下出過的橫幅不算
    if (box) Array.from(box.children).slice(Math.max(0, box.children.length - (shown.length - n0))).forEach((x) => box.removeChild(x));
    shown.length = n0;
    const again = () => G.guarded(() => run({ target: el, preventDefault() {} }), true);
    ask = document.createElement('div'); ask.id = 'feel-ask'; ask.setAttribute('data-testid', 'feel-ask');
    ask.innerHTML = askHtml(trip, K.S);
    ask.addEventListener('click', (e) => {
      const b = e.target.closest('[data-feel]'); if (!b) return;
      const k = b.getAttribute('data-feel'); closeAsk();
      if (k === 'eat') { const i = foodSlot(K.S); if (i >= 0) G.useItem(i, false); K.commit(); }
      if (k === 'eat' || k === 'go') again();
    });
    document.body.appendChild(ask);
  }
  document.addEventListener('keydown', (e) => { if (ask && e.key === 'Escape') { e.stopImmediatePropagation(); closeAsk(); } }, true);

  // 選單裡的開關（存在 S.meta.noGuard；測試也可直接設）
  function menuHtml(S) { return '<p><button class="btn" data-feel="guard" data-testid="feel-guard">' + (S.meta.noGuard ? STR.menuOff : STR.menuOn) + '</button></p>'; }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-feel="guard"]'); if (!b) return;
    const S = K.S; S.meta.noGuard = !S.meta.noGuard; K.commit();
  });

  // ---------- 墓誌銘：為什麼死 ----------
  function deathHtml(S) {
    const d = S.dead, F = S.feel; if (!d || !F || !CAUSES().includes(d.cause)) return '';
    const lines = F.hist.slice(-2).map((x) => '第 ' + G.dayOf(x.t) + ' 日 ' + G.fmtClock(x.t) + '・' + x.text);
    lines.push(tx(STR.ate, { h: Math.max(0, Math.round((S.t - F.ate) / 60)) }));
    return '<div class="ep-line feel-why" data-testid="epitaph-why">' + lines.map((l) => '<div>' + esc(l) + '</div>').join('') + '</div>';
  }

  return { level, cls, banner, click, deathHtml, menuHtml, handIn, ready, readyLine, shown, STR, _t: { after, closeAsk } };
})();
