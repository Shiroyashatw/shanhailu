// V2-8Q 委託榜加深（quest3.js）：委託人真的在鎮上、是成人，不在了會換人、換任自動換名字；表的條數；連環三段走得完、二選一兩邊各有結局、每一步都拿得到；
// 信譽升降與酬勞、高階單；條數隨市況；市況只推一次；舊存檔（身上有進行中的舊委託）讀得進來；最後真鍵盤走一條連環的第一段（接、交、去見委託人）。
// 用法：node v2/tests/quest3.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };
const nextStep = ([x, y]) => {   // 避開人的 BFS；走到旁邊一格就停（照 qboard.js 測試），門走得過
  if (Math.abs(P.x - x) + Math.abs(P.y - y) <= 1) return { done: 1 };
  if (PANEL || HEAD) return { panel: 1 };
  const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      if (nx === x && ny === y) { let k = c; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; }
      if ((!passable(nx, ny) && OB[nk] !== O.DOOR) || entAt(nx, ny)) continue; prev[nk] = c; q.push(nk); } }
  return { nopath: 1 };
};
(async () => {
  const SHOT = process.argv[2] || '/tmp/quest3_shots'; fs.mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof newGame === 'function' && typeof xqbDone === 'function' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const fresh = () => ev(() => { newGame(); closePanel(); headClose(); SHL_TIME.weatherHere = () => 'clear'; S.t = 1440 * 4 + 600; P.hp = maxHp(); P.gold = 500; UI.refresh();
    window.at = (bid) => { const B = QB_BOARD[bid]; gotoMap(B.m, B.x, B.y + 1); S.t = Math.floor(S.t / 1440) * 1440 + 600; npcSync(); UI.refresh(); };
    window.chQ = (bid) => S.quests.find(q => q.ch !== undefined && q.bd === bid && q.status !== 'claimed');
    window.redo = (bid) => { delete qbS().d[bid]; return qbRows(bid); };
    window.qfill = (q) => { if (q.kind === 'collect') addItem(q.item, q.need); else if (q.kind !== 'deliver') { q.prog = q.need; q.status = 'done'; } }; });

  try {
  // 一、表：外區四塊榜各至少 18 條、三身國 8 條以上；每塊榜三條連環；連環每一步四季都拿得到、打得到，字數不超過
  await fresh();
  const tab = await ev(() => {
    const bad = [], n = (T) => T.k.length + T.c.length + T.d.length;
    for (const b of ['yx_zb', 'yx_zd', 'yx_zn', 'yx_dy']) if (n(QR[b]) < 18) bad.push(b + ' 只有 ' + n(QR[b]));
    if (n(QR.yx_ss) < 8) bad.push('三身國 ' + n(QR.yx_ss));
    for (const b in QB_BOARD) {
      const L = XQB_CH[b]; if (!L || L.length !== 3 || new Set(L.map(c => c[0])).size !== 3) { bad.push(b + ' 不是三條'); continue; }
      for (const [nm, who, s1, w1, ask, A, B] of L) {
        if (nm.length > 4 || ask.length > 24 || A[0] === B[0] || A[0].length > 4 || B[0].length > 4 || A[5] === B[5]) bad.push(nm + ' 字數或兩邊一樣');
        for (const [s, w] of [[s1, w1], [A[1], A[2]], [A[3], A[4]], [B[1], B[2]], [B[3], B[4]]]) {
          if (w.length > 24) bad.push(w); if (s[0] === 'd') { if (!wmRoute(QB_BOARD[b].m, QB_BOARD[s[1]].m)) bad.push(nm + ' 送不到'); continue; }
          if (qbQName(xqbStep(s, w, b, 5)).includes('…')) bad.push(nm + ' 名稱太長');
          const max = qrLairs(s[3], s[1]).reduce((a, l) => a + l.max, 0); if (s[0] === 'k') { if (max < s[2]) bad.push(nm + ' 窩不夠 ' + s); continue; }
          gotoMap(s[3], MW >> 1, MH >> 1);
          const node = Object.values(NODE_AT).some(d => GN[d.o] && GN[d.o].item === s[1] && !(GN[d.o].when && GN[d.o].when.season));
          if (!node && !qrFoeOf(s[3], s[1])) bad.push(nm + ' 拿不到 ' + s);
        } } }
    return bad;
  });
  ok(!tab.length, '表不對：' + tab.join('；'));

  // 二、每塊榜的每一張（含地城）都有委託人：在那張圖上、活著、成人；抬頭寫他的名字
  await fresh();
  const who = await ev(() => { const bad = [];
    for (const b in QB_BOARD) { at(b); const L = redo(b); for (const r of L.filter(r => r.type !== 'bounty')) { const e = S.ents.find(x => x.def === r.who); if (!e || e.dead || isKid(e)) bad.push(b + ' ' + r.name + ' ' + r.who); }
      for (const id of Object.values(XQB_WHO[b]).flat()) if (!xqbHere(id, b)) bad.push(b + ' 名單上的人不在 ' + id);
      for (const c of XQB_CH[b]) if (!xqbHere(c[1], b)) bad.push(b + ' 連環的人不在 ' + c[1]); }
    at('yx_zb'); boardPanel(); const w = panelEl.querySelector('.qbwho'); if (!w || !S.ents.some(e => DEF[e.def] && DEF[e.def].n === w.textContent)) bad.push('抬頭沒有委託人'); closePanel(); return bad; });
  ok(!who.length, '委託人不對：' + who.join('；'));

  // 三、委託人死了：換同行的人，照樣交得了，新的人記著；職位換了人：代號不變、名字是新的
  const swap = await ev(() => { const o = {}; at('yx_zb'); redo('yx_zb'); const q = chQ('yx_zb'), w0 = q.who; questTake(q); UI.refresh(); o.mark = XQB_MK.get(w0) === 'q';
    S.ents.find(e => e.def === w0).dead = 1; UI.refresh(); const w1 = q.who; o.changed = w1 !== w0 && xqbHere(w1, 'yx_zb') && XQB_MK.get(w1) === 'q' && !XQB_MK.has(w0);
    qfill(q); questClaim(q); o.claimed = q.status === 'claimed' && !!xqbTh(w1) && xqbCh('yx_zb').st === 2;
    // 全鎮名單都不在：榜照開、照交
    for (const id of Object.values(XQB_WHO.yx_zd).flat()) DEF[id]._x = 1; at('yx_zd'); S.ents = S.ents.filter(e => !DEF[e.def] || !DEF[e.def]._x); redo('yx_zd'); const z = chQ('yx_zd'); questTake(z); qfill(z); questClaim(z); o.nobody = z.status === 'claimed' && !z.who;
    // 西山的職位：名字是 DEF 上現在的人；記著的那一筆是前任的就不提
    at('yx_hy'); xqbS().th.np_baizhu = { n: DEF.np_baizhu.n, k: 'h', d: day() }; const n0 = DEF.np_baizhu.n; DEF.np_baizhu.n = '新來的'; o.name = xqbWhoHTML('np_baizhu').includes('新來的') && !xqbTh('np_baizhu'); DEF.np_baizhu.n = n0;
    const h0 = S.npc.seats.np_baizhu.p; S.npc.seats.np_baizhu.p = null; o.vacant = xqbWho({ id: 'x', who: 'np_baizhu' }, 'yx_hy', 'h') !== 'np_baizhu'; S.npc.seats.np_baizhu.p = h0; return o; });
  ok(Object.values(swap).every(Boolean), '換人不對 ' + JSON.stringify(swap));

  // 四、連環：每塊榜每一條、兩邊都走完三段；隔一兩天才出下一段；二選一有兩顆按鈕；兩邊的結尾、酬勞不同；走完換下一條
  await fresh();
  const chain = await ev(() => { const bad = [], gapSeen = new Set();
    for (const b in QB_BOARD) for (let i = 0; i < 3; i++) { const end = {}, sum = {};
      for (const side of ['a', 'b']) { at(b); S.quests = S.quests.filter(q => q.town !== 'qb'); S.xqb = undefined; xqbCh(b).i = i; P.inv = []; sum[side] = 0;
        for (let st = 1; st <= 3; st++) { redo(b); let q = chQ(b); const tag = b + i + side + st; if (!q || q.st !== st || q.ch !== i) { bad.push(tag + ' 沒貼'); break; }
          const r = qbRows(b).find(x => x.key === String(q.id)); if (!r.ch || !r.name.endsWith(st + '／3') || r.name.length > 8) bad.push(tag + ' 列 ' + r.name);
          P.gold = 5000; if (st === 2) { if (!r.btn2 || r.btn.label === r.btn2.label || r.cells.length !== 6 || r.cells.some(c => String(c.t).length > 12)) bad.push(tag + ' 二選一'); (side === 'a' ? r.btn : r.btn2).go(); if (q.opt || q.side !== side) bad.push(tag + ' 選了沒記'); } else r.btn.go();
          if (q.status !== 'active' || q.who === undefined) { bad.push(tag + ' 接不下 ' + lastLog()); break; }
          redo(b); if (S.quests.filter(x => x.ch !== undefined && x.status !== 'claimed').length !== 1) bad.push(tag + ' 手上做著又貼');
          const need = q.kind; qfill(q); if (q.kind === 'deliver') at(q.to); const g = P.gold; questClaim(q); if (q.status !== 'claimed') { bad.push(tag + ' 交不了 ' + need); break; } sum[side] += P.gold - g - (q.deposit || 0); at(b);
          const X = xqbCh(b); if (st < 3) { gapSeen.add(X.at - day()); if (X.st !== st + 1 || xqbChain(b, day()).length) bad.push(tag + ' 沒隔天'); S.t += (X.at - day()) * 1440; }
          else { end[side] = Object.values(xqbS().th).map(t => t.end).filter(Boolean)[0]; if (X.i !== (i + 1) % 3 || X.st !== 1) bad.push(tag + ' 沒換下一條'); } } }
      if (!end.a || !end.b || end.a === end.b || sum.a <= sum.b) bad.push(b + i + ' 兩邊的結局或酬勞 ' + JSON.stringify([end, sum])); }
    return { bad, gap: [...gapSeen].sort().join() }; });
  ok(!chain.bad.length && chain.gap === '1,2', '連環不對 ' + chain.gap + ' ' + chain.bad.slice(0, 10).join('；'));

  // 五、逾期：連環隔天同一段再貼；信譽升到三級、酬勞與高階單跟著；逾期、放棄會降；抬頭有小標
  await fresh();
  const rep = await ev(() => { const o = {}, B = 'yx_zn'; at(B); xaTier = () => 2; const q0 = { status: 'open', town: 'qb', bd: B, fm: 1, kind: 'kill', enemy: 'zn_snake', reward: 100 }, r0 = questReward(q0); redo(B); o.noHi = !S.quests.some(q => q.hi) && xqbLv(B) === 0;
    for (let i = 0; i < 15; i++) { const q = Object.assign({}, q0, { id: 'r' + i, title: '赤蛇 ×1', status: 'done', need: 1, prog: 1 }); S.quests.push(q); questClaim(q); if (i === 4) o.lv2 = xqbLv(B) === 1 && Math.abs(r0 * 1.05 - questReward(q0)) <= 1; }
    xqbS().rep[B] = 0; const r1 = questReward(q0); xqbS().rep[B] = 15; o.lv3 = xqbLv(B) === 2 && Math.abs(r1 * 1.1 - questReward(q0)) <= 1; redo(B); o.hi = S.quests.filter(q => q.hi && q.status === 'open' && q.bd === B).length === 2;
    boardPanel(); o.badge = panelEl.querySelector('h2 .qbrp').textContent === XQB_RN[2]; closePanel();
    const h = S.quests.find(q => q.hi); questTake(h); const lock = questReward(h); o.rm = h.rm === 1.1; xqbS().rep[B] = 15; questDrop(h); o.drop = xqbS().rep[B] === 13 && xqbLv(B) === 1 && lock > 0;
    const c = chQ(B); questTake(c); c.due = day(); S.t = day() * 1440 + 358; passTime(4, {}); o.late = xqbS().rep[B] === 10 && !S.quests.includes(c); at(B); redo(B); o.again = !!chQ(B) && chQ(B).st === 1 && chQ(B).ch === 0;
    // 地城委託、灰窯自己生成的也算；私人的不算
    at('yx_hy'); const y = yxOpen('yx_hy')[0]; yxTake('yx_hy', y.k); const yq = yxAll()[0]; yxDrop(yq); o.yx = (S.xqb.rep.yx_hy || 0) === 0; xqbS().rep.yx_hy = 5; const k = S.quests.find(q => q.id === 'b_wolf'); questTake(k); questDrop(k); o.fix = xqbS().rep.yx_hy === 3;
    o.giver = xqbBid({ giver: 'np_refugee', town: 'duyin', kind: 'kill' }) === null; return o; });
  ok(Object.values(rep).every(Boolean), '信譽不對 ' + JSON.stringify(rep));

  // 六、市況：冷清少兩張、鼎盛多兩張；沒有市集的鎮不變；交一張只推一次
  await fresh();
  const mk = await ev(() => { const o = {}, T0 = xaTier, n = {}; for (const b of ['yx_zb', 'yx_zn', 'yx_dy', 'yx_hy']) for (const t of [1, 2, 4]) { xaTier = () => t; at(b); S.quests = S.quests.filter(q => q.fixed); if (Q_TOWNS.includes(QB_BOARD[b].town)) genQuests(QB_BOARD[b].town); yxS().of = {}; redo(b); (n[b] = n[b] || []).push(qbRows(b).filter(r => r.type !== 'bounty' && !r.ch).length); }
    o.n = n; o.ok = Object.values(n).every(([a, c, d]) => a === c - 2 && d === c + 2); o.none = xqbAdj(null) === 0; xaTier = T0;
    const push = []; const P0 = xamPush; xamPush = (id, k) => { push.push(id); P0(id, k); };
    at('yx_zb'); redo('yx_zb'); const q = chQ('yx_zb'); questTake(q); qfill(q); questClaim(q); at('yx_hy'); const w = S.quests.find(x => x.id === 'b_wolf'); questTake(w); qfill(w); questClaim(w); xamPush = P0; o.push = push.filter(x => ['zhenbei', 'huiyao'].includes(x)).join() === 'zhenbei,huiyao'; return o; });
  ok(mk.ok && mk.none && mk.push, '市況不對 ' + JSON.stringify(mk));

  // 七、舊存檔：沒有 S.xqb、手上的舊委託沒有 who、x：讀得進來、有委託人、交得了；新的存讀檔後連環接得上
  await fresh();
  const save = await ev(() => { const o = {}; at('yx_zb'); redo('yx_zb'); const q = S.quests.find(x => x.town === 'qb' && x.kind === 'collect' && x.ch === undefined) || S.quests.find(x => x.town === 'qb' && x.ch === undefined); questTake(q); const y = yxOpen('yx_zb')[0]; yxTake('yx_zb', y.k);
    const old = JSON.parse(serialize()); delete old.xqb; for (const x of old.quests) { delete x.who; delete x.rm; } old.quests = old.quests.filter(x => x.ch === undefined); for (const L of Object.values(old.yx.of)) for (const x of L) delete x.who;
    loadState(old); at('yx_zb'); const q2 = S.quests.find(x => x.id === q.id); boardPanel(); o.row = !!panelEl.querySelector(`.qbr[data-arg="${q.id}"]`); closePanel(); qfill(q2); if (q2.kind === 'deliver') at(q2.to); questClaim(q2); o.claimed = q2.status === 'claimed' && !!q2.who; const yq = yxAll()[0]; yq.ok = 1; if (yq.yx === 'qu') addItem(yq.it, yq.need); at('yx_zb'); yxClaim(yq, 'yx_zb'); o.yx = !yxAll().length;
    redo('yx_zb'); xqbCh('yx_zb').st = 2; redo('yx_zb'); xqbPick(chQ('yx_zb'), 'b'); const id = chQ('yx_zb').id; loadState(serialize()); const c = S.quests.find(x => x.id === id); at('yx_zb'); qfill(c); if (c.kind === 'deliver') at(c.to); questClaim(c); o.chain = xqbCh('yx_zb').st === 3 && xqbCh('yx_zb').side === 'b'; return o; });
  ok(Object.values(save).every(Boolean), '存讀檔不對 ' + JSON.stringify(save));

  // 八、真鍵盤：鎮東城的榜，接連環第一段、備齊了回來交，走去見委託人，他提一句、好感加了、記號收掉；二選一那段按 2
  await fresh();
  await ev(() => { at('yx_zd'); redo('yx_zd'); P.x += 3; P.y += 2; S.ents = S.ents.filter(e => e.k !== 'mon'); UI.refresh(); });
  const walk = async (xy) => { for (let g = 0; g < 400; g++) { const s = await ev(nextStep, typeof xy === 'string' ? await ev((d) => { const e = S.ents.find(x => x.def === d); return [e.x, e.y]; }, xy) : xy); if (s.done) return true;
    if (s.panel) { await p.keyboard.press('Escape'); await ev(() => { headClose(); }); continue; } if (s.nopath) { await p.keyboard.press('Space'); continue; } await p.keyboard.press(KEY[s.dx + ',' + s.dy]); await p.waitForTimeout(40); } return false; };
  const B = await ev(() => [QB_BOARD.yx_zd.x, QB_BOARD.yx_zd.y]);
  const bump = async () => { await p.waitForTimeout(120); const d = await ev((b) => [b[0] - P.x, b[1] - P.y], B); await p.keyboard.press(KEY[d.join(',')]); await p.waitForFunction(() => PANEL && PANEL.bid); };
  const pickRow = async () => { for (let i = 0; i < 12; i++) { if (await ev(() => { const r = panelEl.querySelector('.qbr.sel'); return !!(r && r.querySelector('.qbch')); })) return true; await p.keyboard.press('ArrowDown'); } return false; };
  ok(await walk(B), '走不到榜'); await bump(); await p.screenshot({ path: `${SHOT}/board.png` });
  ok(await pickRow(), '選不到連環那一列'); await p.screenshot({ path: `${SHOT}/board_sel.png` });
  await p.keyboard.press('Digit1'); await p.waitForFunction(() => chQ('yx_zd').status === 'active'); await p.keyboard.press('Escape'); await p.waitForFunction(() => !PANEL);
  const w = await ev(() => { const q = chQ('yx_zd'); qfill(q); UI.refresh(); return q.who; });
  ok(await ev((w) => XQB_MK.get(w) === 'q', w), '接了頭上沒記號');
  await bump(); ok(await pickRow(), '選不到可交的那列'); await p.keyboard.press('Digit1'); await p.waitForFunction(() => xqbCh('yx_zd').st === 2); await p.keyboard.press('Escape'); await p.waitForFunction(() => !PANEL);
  const a0 = await ev((w) => { S.ents = S.ents.filter(e => e.k === 'npc'); if (S.pw) S.pw.list = S.pw.list.filter(q => !(q.m === mapId() && q.ps === 'stray')); return S.ents.find(e => e.def === w).aff || 0; }, w);   // 路上的野狗會上來攔路，先清掉
  ok(await walk(w), '走不到委託人'); await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/mark.png` });
  for (let i = 0; i < 6 && !(await ev((w) => !!HEAD && HEAD.e && HEAD.e.def === w, w)); i++) { await walk(w); const d = await ev((w) => { const e = S.ents.find(x => x.def === w); return [e.x - P.x, e.y - P.y]; }, w); if (KEY[d.join(',')]) await p.keyboard.press(KEY[d.join(',')]); await p.waitForTimeout(150); }
  const said = await ev(([w, a0]) => ({ line: HEAD && HEAD.line, hit: !!HEAD && Object.values(XQB_SAY).flat().includes(HEAD.line), aff: (S.ents.find(e => e.def === w).aff || 0) - a0, mk: XQB_MK.has(w) }), [w, a0]);
  await p.screenshot({ path: `${SHOT}/thanks.png` });
  ok(said.hit && said.aff >= 2 && !said.mk, '見面沒提起 ' + JSON.stringify(said)); await p.keyboard.press('Escape');
  await ev(() => { headClose(); closePanel(); S.t = (xqbCh('yx_zd').at - 1) * 1440 + 600; at('yx_zd'); redo('yx_zd'); P.gold = 500; UI.refresh(); });
  ok(await walk(B), '走不回榜'); await bump(); ok(await pickRow(), '選不到第二段'); await p.screenshot({ path: `${SHOT}/board_choice.png` });
  await p.keyboard.press('Digit2'); await p.waitForFunction(() => { const q = chQ('yx_zd'); return q.status === 'active' && q.side === 'b'; }); await p.keyboard.press('Escape');
  } catch (e) { fail.push('例外：' + e.message.split('\n')[0] + ' ' + JSON.stringify(await ev(() => ({ m: mapId(), x: P.x, y: P.y, panel: !!PANEL, head: !!HEAD, log: S.log.slice(-4).map(l => l.t) })))); }
  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : '');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'quest3 OK');
  await b.close();
  process.exit(fail.length || errs.length ? 1 : 0);
})();
