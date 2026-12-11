// V2-KC 小地點模板：場景擺上去不擋路、人在旁邊做事、分店（收價、本地貨、上限、貨表、借宿）、施粥棚、十里亭、五種「看」、採集小點、
// 岔口小祠、獵棚的「獵」「守一夜」與對頭、引薦（馴獸棚、沼蠱草棚）、本地事件不管的後果、主打期間提一句、風物頁、說明、存讀檔。
// 截圖存到 /tmp/v2kc/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT || '/tmp/v2kc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(450); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; S.t = 3 * 1440 + 11 * 60;
    window.T = {
      at(map, x, y) { headClose(); closePanel(); if (CUR_MAP !== map) gotoMap(map, x, y); P.x = x; P.y = y; P._path = null; S.ents = S.ents.filter(e => e.k !== 'mon' || e.wjk); mapTick(); },
      noon() { S.t = Math.floor(S.t / 1440) * 1440 + 11 * 60; },
      day() { S.t += 1440; mapTick(); },   // 往後一天要跑每日的結算：主打、本地事件是存起來的狀態，不跑的話木牌照舊的狀態算，之後一跑就換掉（獵棚的「守」偶爾不見的根因）
      settle() { for (let i = 0; i < 8; i++) for (const e of S.ents) if (e.ksid) npcTurn(e); },
      who: (id) => S.ents.find(e => e.ksid === id && !e.dead),
      press(e, re) { headClose(); UI.interact(e); if (!HEAD) return 'nohead'; const r = HEAD.rows()[0], bt = r.find(o => re.test(o.label)); if (!bt) return 'nobtn:' + r.map(o => o.label).join('|'); if (bt.dis) return 'dis'; HEAD.on[bt.act].call(HEAD); return HEAD ? HEAD.line || 'ok' : 'closed'; },
      obj(x, y) { headClose(); ACT_AT = [x, y]; interactObj(x, y); ACT_AT = null; },
      sp(id, it) { const e = T.who(id); return sellPrice(e, typeof it === 'string' ? { id: it, n: 1 } : it); },
      last: (n) => S.log.slice(-(n || 4)).map(l => l.t || l.text || String(l)).join('／'),
      cnt: (id) => countItem(id)
    };
  });

  // 1. 四張圖都擺上去了；擋路的東西不在路上、不壓獸窩、不壓別人站的格子；拿掉擺設前後走得到的格子一樣（不截路）
  let r = await ev(() => {
    const out = {};
    for (const m of ['wild', 'guandao', 'fuzhao', 'nanhuang']) {
      T.at(m, MAPS[m].entry ? MAPS[m].entry[0] : 112 - 16, MAPS[m].entry ? MAPS[m].entry[1] : 40);
      const B = ksBuilt[m], bad = [];
      const blocks = B.cells.filter(([k, o]) => ODEF[o].b);
      for (const [k] of blocks) { const x = k % MW, y = (k / MW) | 0;
        if (ROAD[k]) bad.push('road' + x + ',' + y);
        for (const l of LAIRS) for (const c of [l.tr, l.shed, [l.x, l.y]]) if (c && Math.abs(c[0] - x) <= 1 && Math.abs(c[1] - y) <= 1) bad.push('lair' + x + ',' + y);
        for (const d of Object.values(DEF)) if ((d.map || 'wild') === m && !d.ks && d.pos && !d.wjp && [d.pos, d.bed].concat((d.sched || []).map(s => [s[1], s[2]])).some(c => c && c[0] === x && c[1] === y)) bad.push(d.id + '@' + x + ',' + y);
      }
      const reach = () => { const st = MAPS[m].entry || [GATE_X, TOWN[3] + 1], seen = new Uint8Array(MW * MH), q = [K(st[0], st[1])]; seen[q[0]] = 1; let n = 0;
        while (q.length) { const c = q.pop(); n++; const x = c % MW, y = (c / MW) | 0; for (const [dx, dy] of DIRS) { const a = x + dx, b2 = y + dy; if (!inb(a, b2)) continue; const k = K(a, b2); if (seen[k]) continue; const o = OB[k]; if (o && ODEF[o].b && o !== O.DOOR) continue; if (GR[k] === G.WATER || GR[k] === G.DEEP) continue; seen[k] = 1; q.push(k); } }
        return [n, seen]; };
      const [n1, s1] = reach(); const save = blocks.map(([k]) => [k, OB[k]]); for (const [k] of save) OB[k] = 0; const [n0, s0] = reach(); for (const [k, o] of save) OB[k] = o;
      let cut = 0, cutAt = []; for (let k = 0; k < MW * MH; k++) if (s0[k] && !s1[k] && !save.some(s => s[0] === k)) { cut++; cutAt.push((k % MW) + ',' + ((k / MW) | 0)); }
      const near = (x, y) => DIRS.some(([dx, dy]) => s1[K(x + dx, y + dy)]);
      const unreach = B.looks.concat(B.picks).filter(([x, y]) => !near(x, y)).map(c => c.join(','));
      const npc = (KS_NPCS[m] || []).filter(d => !s1[K(d.pos[0], d.pos[1])]).map(d => d.id);
      out[m] = { blocks: blocks.length, bad, cut, cutAt: cutAt.slice(0, 8), unreach, npc, ents: S.ents.filter(e => e.ksid).length, want: (KS_NPCS[m] || []).length };
    }
    return out;
  });
  for (const m in r) { const x = r[m]; ok(x.blocks > 0 && !x.bad.length && x.cut === 0 && !x.unreach.length && !x.npc.length && x.ents === x.want, m + ' 擺設擋路或少人 ' + JSON.stringify(x)); }

  // 2. 截圖：每個小地點
  const scenes = [['01_yaonong', 'wild', 24, 53], ['02_kuanghu', 'wild', 54, 71], ['03_shrine', 'wild', 98, 53], ['04_liepeng', 'wild', 22, 72], ['05_xunshou', 'wild', 33, 70],
    ['06_tanpu', 'guandao', 105, 48], ['07_zhou', 'guandao', 77, 51], ['08_pavilion', 'guandao', 96, 35], ['09_gucao', 'fuzhao', 32, 13]];
  for (const [n, m, x, y] of scenes) { await ev(([m, x, y]) => { T.noon(); T.at(m, x, y); T.settle(); }, [m, x, y]); await shot(n); }

  // 3. 藥農棚：收草 ×0.9、本地貨 ×1.3、每天 60 兩為止；借宿 5 兩睡到天亮
  r = await ev(() => { T.noon(); T.at('wild', 24, 51); const e = T.who('ks_yaonong'), it = { id: 'herb_zx', n: 1 }, base = Math.floor(ITEMS.herb_zx.v * priceBonus());
    return { zx: T.sp('ks_yaonong', 'herb_zx'), base, ore: T.sp('ks_yaonong', 'ore_fe'), local: ksLocalList('yj15_0'), m: ksLocalM('yj15_0'), btn: T.press(e, /買賣/) }; });
  ok(r.ore === 0 && r.local.length > 3, '藥農棚收了礦或沒有本地貨 ' + JSON.stringify(r));
  r = await ev(() => { closePanel(); const e = T.who('ks_yaonong'); addItem('mint', 40); const g0 = P.gold, i = P.inv.findIndex(x => x.id === 'mint'); sell(e, i, 40); return { got: P.gold - g0, left: ksCapLeft('yj15_0'), still: T.cnt('mint'), msg: sell(e, P.inv.findIndex(x => x.id === 'mint'), 1) }; });
  ok(r.got > 0 && r.got <= 60 && r.left < 60 && r.still > 0 && /收夠/.test(r.msg), '藥農棚的收購上限不對 ' + JSON.stringify(r));
  r = await ev(() => { S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; const d0 = day(), g = P.gold, l = T.press(T.who('ks_yaoniang'), /借宿/); return { l, paid: g - P.gold, h: hour(), next: day() - d0 }; });
  ok(r.paid === 5 && r.next === 1 && r.h === 6, '藥農棚借宿不對 ' + JSON.stringify(r));

  // 4. 礦戶只收礦；棚戶小攤賣鹽餅柴；施粥棚的茶、打聽、施捨；十里亭歇腳
  r = await ev(() => { T.noon(); T.at('wild', 55, 68); return { fe: T.sp('ks_kuangfu', 'ore_fe'), herb: T.sp('ks_kuangfu', 'herb_zx') }; });
  ok(r.fe > 0 && r.herb === 0, '礦戶收的不對 ' + JSON.stringify(r));
  r = await ev(() => { T.at('guandao', 105, 47); const e = T.who('ks_tanpo'); restock(); const s = S.shops.gd12_0.map(x => x.id).join(), g = P.gold, n0 = T.cnt('salt'), i = S.shops.gd12_0.findIndex(x => x.id === 'salt'); buy(e, i, 1); return { s, paid: g - P.gold, got: T.cnt('salt') - n0, lodge: T.press(T.who('ks_tanlao'), /借宿/) }; });
  ok(r.s.startsWith('salt,bread,wood') && r.got === 1 && r.paid >= 3 && r.paid <= 8 && r.lodge === 'closed', '棚戶小攤不對 ' + JSON.stringify(r));
  r = await ev(() => { T.noon(); T.at('guandao', 76, 50); P.fat = 50; const e = T.who('ks_zhoulao'), g = P.gold; T.press(e, /粗茶/); const tea = { paid: g - P.gold, fat: P.fat };
    const k0 = P.karma, a = T.press(e, /施捨/), again = T.press(e, /施捨/); T.press(e, /過路人/); const rp = !!PANEL; closePanel(); return { tea, a, again, karma: P.karma - k0, rp }; });
  ok(r.tea.paid === 1 && r.tea.fat <= 42 && /舀/.test(r.a) && r.again === 'dis' && r.rp, '施粥棚不對 ' + JSON.stringify(r));
  await ev(() => { T.at('guandao', 76, 50); UI.interact(T.who('ks_zhoulao')); });
  await shot('10_zhou_buttons');
  r = await ev(() => { headClose(); T.at('guandao', 96, 32); P.fat = 60; const t0 = S.t, h = objHint(K(96, 31)); T.obj(96, 31); return { h: h && h.act, mins: S.t - t0, fat: P.fat, gold: P.gold }; });
  ok(/歇腳/.test(r.h) && r.mins === 120 && r.fat <= 40, '十里亭歇腳不對 ' + JSON.stringify(r));

  // 5. 五種「看」：半小時；看石三處、看碑記見聞、看蹄痕報獸潮、看霧牆侵蝕 +2、看標竿半小時
  const looks = await ev(() => { const o = {}; for (const m of ['guandao', 'wild', 'nanhuang']) for (const [x, y, k] of ksBuilt[m].looks) o[k] = [m, x, y]; return o; });
  r = await ev((L) => {
    const out = {};
    for (const k of ['ways', 'read', 'tracks', 'mist']) { const [m, x, y] = L[k]; T.noon(); T.at(m, x, y + 1); closePanel(); const c0 = P.corrupt || 0, t0 = S.t; T.obj(x, y); out[k] = { mins: S.t - t0, t: T.last(2), dc: (P.corrupt || 0) - c0, info: !!PANEL }; if (k !== 'mist') closePanel(); }
    out.codex = ['c_warlord', 'c_mist'].every(c => jwCx().includes(c));
    return out;
  }, looks);
  ok(r.ways.mins === 30 && (r.ways.t.split('／').pop().match(/小時/g) || []).length === 3, '看石不對 ' + JSON.stringify(r.ways));
  ok(r.read.mins === 30 && r.codex, '看碑沒記見聞 ' + JSON.stringify(r.read));
  ok(r.tracks.mins === 30 && /天後|獸潮/.test(r.tracks.t), '看蹄痕不對 ' + JSON.stringify(r.tracks));
  ok(r.mist.mins === 30 && r.mist.dc === 2 && /霧牆/.test(r.mist.t), '看霧牆不對 ' + JSON.stringify(r.mist));
  await shot('11_look_mist');
  await ev((L) => { closePanel(); const [m, x, y] = L.ways; T.at(m, x, y + 1); T.obj(x, y); }, looks);
  await shot('12_look_ways');
  r = await ev(() => { closePanel(); T.noon(); T.at('fuzhao', 56, 4); let pk = null; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.POLE) pk = k; const x = pk % MW, y = (pk / MW) | 0; T.at('fuzhao', x, y + 1); S.ents = S.ents.filter(e => e.k !== 'mon'); const dn = dangerNear; dangerNear = () => false; const t0 = S.t; S.flags.pole = 0; T.obj(x, y); dangerNear = dn; closePanel(); return { mins: S.t - t0, pole: S.flags.pole === day() }; });
  ok(r.mins === 30 && r.pole, '看標竿不對 ' + JSON.stringify(r));

  // 6. 採集小點：每天上限；神骨堆十五天補一次；狼跡追到就打
  r = await ev(() => {
    closePanel(); T.noon(); const [x, y] = ksBuilt.wild.picks.find(p => KS_PICKS[p[2]].id === 'YJ-11'); T.at('wild', x, y + 1);
    const n0 = T.cnt('herb_zx'), spark = canGather(K(x, y)); T.obj(x, y); T.obj(x, y); const got = T.cnt('herb_zx') - n0, l3 = (T.obj(x, y), T.last(1)), v = OVAR[K(x, y)];
    S.t += 1440; mapTick(); return { got, l3, v, spark, after: ksLeft(KS_PICKS.findIndex(p => p.id === 'YJ-11')) };
  });
  ok(r.got >= 2 && /採過/.test(r.l3) && r.v === 8 && r.spark && r.after === 2, '止血草小點不對 ' + JSON.stringify(r));
  await ev(() => { const [x, y] = ksBuilt.wild.picks.find(p => KS_PICKS[p[2]].id === 'YJ-13'); T.at('wild', x + 1, y + 1); });
  await shot('13_pick_ore');
  r = await ev(() => {
    T.noon(); const i = KS_PICKS.findIndex(p => p.id === 'SJ-10'), [x, y] = ksBuilt.nanhuang.picks.find(p => p[2] === i); T.at('nanhuang', x, y + 1);
    const n0 = T.cnt('bone_relic'); T.obj(x, y); const got = T.cnt('bone_relic') - n0; S.t += 1440; const l1 = ksLeft(i); S.t += 15 * 1440; return { got, l1, l15: ksLeft(i) };
  });
  ok(r.got >= 1 && r.l1 === 0 && r.l15 === 1, '神骨堆的補法不對 ' + JSON.stringify(r));
  await ev(() => { T.noon(); const i = KS_PICKS.findIndex(p => p.id === 'SJ-10'), [x, y] = ksBuilt.nanhuang.picks.find(p => p[2] === i); T.at('nanhuang', x + 1, y + 1); });
  await shot('14_pick_bone');
  r = await ev(() => { const i = KS_PICKS.findIndex(p => p.id === 'SJ-05'), [x, y] = ksBuilt.nanhuang.picks.find(p => p[2] === i); T.at('nanhuang', x, y + 1); const n0 = S.ents.filter(e => e.k === 'mon' && !e.dead && e.mon === 'wolf').length; T.obj(x, y); return S.ents.filter(e => e.k === 'mon' && !e.dead && e.mon === 'wolf').length - n0; });
  ok(r === 1, '狼跡沒追到狼 ' + r);

  // 7. 岔口小祠：生面討不到香、熟面每天一炷；上香要線香、記見聞
  r = await ev(() => {
    T.noon(); T.at('wild', 97, 51); const e = T.who('ks_cipo'), a = T.press(e, /討一炷香/);
    S.wj.fav.yj02_0 = 15; const n0 = T.cnt('incense'); T.press(e, /討一炷香/); const got = T.cnt('incense') - n0, again = T.press(e, /討一炷香/);
    T.obj(98, 48); const menu = HEAD && HEAD.kind === 'obj' ? HEAD.opts.map(o => o.label).join('|') : ''; headClose();
    ksPray(); return { a, got, again, menu, left: T.cnt('incense') - n0, codex: jwCx().includes('c_question') };
  });
  ok(r.a === 'dis' && r.got === 1 && r.again === 'dis' && /上香/.test(r.menu) && r.left === 0 && r.codex, '小祠不對 ' + JSON.stringify(r));
  await ev(() => { T.at('wild', 97, 51); UI.interact(T.who('ks_cipo')); });
  await shot('15_shrine_buttons');
  await ev(() => headClose());

  // 8. 獵棚：獸類收、本地貨上限 120；木牌有「獵」「守」；獵狼交差、對頭好感降；守一夜來一波、打退辦好
  r = await ev(() => {
    T.noon(); T.at('wild', 22, 71); window.WILDX_FORCE = {};
    const hide = T.sp('ks_lietou', 'hide'), herb = T.sp('ks_lietou', 'herb_zx'), shop = S.shops.liepeng_0.map(x => x.id).join();
    let r0 = null; for (let d = 0; d < 120 && !r0; d++) { const l = wjBoard('liepeng_0'); if (l.some(s => s.kind === 'wkill') && l.some(s => s.kind === 'wguard')) r0 = l.map(s => s.kind + ':' + s.title); else T.day(); }
    return { hide, herb, shop, board: r0, cap: ksCapOf('liepeng_0') };
  });
  ok(r.hide > 0 && r.herb === 0 && r.shop === 'trap,beast_brain,hunt_knife' && r.board && r.cap === 120, '獵棚不對 ' + JSON.stringify(r));
  r = await ev(() => {
    T.noon(); mapTick(); let sp = null; for (let d = 0; d < 120 && !(sp = wjBoard('liepeng_0').find(s => s.kind === 'wkill')); d++) T.day(); wjTake('liepeng_0', sp.key); const q = S.quests[S.quests.length - 1];
    for (let i = 0; i < q.need; i++) { const e = spawnFoe(q.enemy, 21, 74); killEnt(e, P); }
    S.wj.fav.xunshou_0 = 5; ksX().fv.xunshou_0 = 5; ksX().fv.liepeng_0 = S.wj.fav.liepeng_0 || 0; const g = P.gold; wjClaim(q);
    return { st: q.status, prog: q.prog, need: q.need, pay: P.gold - g, lp: S.wj.fav.liepeng_0, xs: S.wj.fav.xunshou_0 };
  });
  ok(r.st === 'claimed' && r.prog === r.need && r.pay > 0 && r.lp > 0 && r.xs < 5, '獵的委託或對頭不對 ' + JSON.stringify(r));
  await ev(() => { for (let d = 0; d < 120 && !wjBoard('liepeng_0').some(s => s.kind === 'wguard'); d++) T.day(); wjBoardPanel('liepeng_0'); const l = PANEL.list(), g = l.find(x => x.sp && x.sp.kind === 'wguard'); if (g) PANEL.sel = g.sp.key; renderPanel(); });
  await shot('16_liepeng_board');
  r = await ev(() => { const txt = document.body.innerText; closePanel(); return /守/.test(txt) && !/undefined/.test(txt) ? 1 : txt.slice(0, 600); });
  ok(r === 1, '獵棚木牌上「守」的字樣不對 ' + r);
  r = await ev(() => {
    T.noon(); let sp = null; for (let d = 0; d < 120 && !sp; d++) { sp = wjBoard('liepeng_0').find(s => s.kind === 'wguard'); if (!sp) T.day(); }
    T.at('wild', 22, 71); P.fat = 0; P.sat = 100; P.hp = P.hpMax || P.hp; const nq = S.quests.length; wjTake('liepeng_0', sp.key); const q = S.quests[S.quests.length - 1], btn = T.press(T.who('ks_lietou'), /守一夜/);
    const wave = S.ents.filter(e => e.ksq === q.id && !e.dead), h = hour(); for (const e of wave) killEnt(e, P);
    return { sp: sp.key + sp.kind, nq, nq2: S.quests.length, shut: ksShut('liepeng_0'), btn, n: wave.length, h, st: q.status };
  });
  ok(r.n >= 1 && r.h === 3 && r.st === 'done', '守一夜不對 ' + JSON.stringify(r));

  // 9. 本地事件不管：獸群夜襲 → 獵棚關門；勒索藥農 → 藥農棚本地貨 ×0.9（JC 的回春藥鋪 ×0.9 拿掉了）
  r = await ev(() => {
    T.noon(); window.WILDX_FORCE = {}; wjEvStart('kugu'); S.wj.ev.kugu.heard = 1; wjNeglect('kugu', day()); mapTick();   // 直接當作沒人管（JC 的天數另有 wildx 測） T.at('wild', 22, 71);
    const shut = ksShut('liepeng_0'), why = canTrade(T.who('ks_lietou')), board = wjBoard('liepeng_0').length, fence = OB[K(24, 69)] === O.ST_BROKEN;
    wjEvStart('qingwu'); S.wj.ev.qingwu.heard = 1; wjNeglect('qingwu', day()); mapTick(); const m = ksLocalM('yj15_0'), apo = SELL_MULTS.some(f => /hy_apoth/.test(String(f)) && /qingwu/.test(String(f)));
    return { shut, why, board, fence, m, apo };
  });
  ok(r.shut && /柵欄/.test(r.why) && r.board === 0 && r.fence, '獵棚沒關門 ' + JSON.stringify(r));
  ok(r.m === 0.9 && !r.apo, '勒索藥農的後果不對 ' + JSON.stringify(r));
  await ev(() => { T.noon(); T.at('wild', 22, 72); UI.interact(T.who('ks_lietou')); });
  await shot('17_liepeng_shut');
  await ev(() => { headClose(); for (const l of ['kugu', 'qingwu']) S.wj.ev[l].bad = 0; mapTick(); });

  // 10. 主打期間店主提一句
  r = await ev(() => { T.noon(); wjFlagSet('kugu', 'omen'); T.at('wild', 22, 71); T.settle(); UI.interact(T.who('ks_lietou')); const l = HEAD && HEAD.line; headClose(); wjFlagSet('kugu', 'cool'); return l; });
  ok(/提了一句/.test(r || ''), '主打期間獵頭沒提 ' + r);

  // 10b. 熟面多賣一樣（V2-LC，舊版 extraRow）：生面沒有；熟面那天頭一次開買賣多一樣（獵棚獸筋 ×3、7 兩），同一天再開不會再多
  r = await ev(() => {
    T.noon(); T.at('wild', 22, 71); T.settle(); const e = T.who('ks_lietou'), ex = ksExtra('liepeng_0'), has = () => (S.shops.liepeng_0.find(x => x.id === ex[0]) || { n: 0 }).n;
    restock(); S.wj.fav.liepeng_0 = 0; ksX().xr = {}; tradePanel(e); const plain = has(); closePanel();
    S.wj.fav.liepeng_0 = FV.TIERS.find(t => t[0] === 'known')[1]; ksX().fv.liepeng_0 = S.wj.fav.liepeng_0; tradePanel(e); const known = has(), price = buyPrice(e, ex[0]);
    return { ex, plain, known, price, said: /熟面/.test(S.log.slice(-3).map(l => l.t).join()) };
  });
  await shot('20_familiar_extra');
  r.again = await ev(() => { closePanel(); tradePanel(T.who('ks_lietou')); const n = S.shops.liepeng_0.find(x => x.id === 'sinew').n; closePanel(); restock(); return [n, S.shops.liepeng_0.some(x => x.id === 'sinew')]; });
  ok(r.ex[0] === 'sinew' && r.plain === 0 && r.known === 3 && r.price > 0 && r.said && r.again[0] === 3 && !r.again[1], '熟面多賣一樣不對 ' + JSON.stringify(r));

  // 11. 引薦：馴獸棚收籠中獸要引薦（黑攤成交三次）；沼蠱草棚要在水寨打聽〈沼蠱師〉
  r = await ev(() => {
    T.noon(); T.at('wild', 32, 69); const e = T.who('ks_xunshou'); addItem('live_wolf', 1); gkX().cage.push({ id: 'wolf', d: day() });
    const why0 = GKL.xs_live.need(); blk().deals = 3; mapTick(); const intro = ksIntro('xunshou');
    const g = P.gold, i = P.inv.findIndex(x => x.id === 'live_wolf'), ok2 = gkDeal(e, 'xs_live', i);
    return { why0, intro, ok2, paid: P.gold - g, cage: gkX().cage.length, buys: T.sp('ks_xunshou', 'herb_zx') > 0, live: T.sp('ks_xunshou', { id: 'live_wolf', n: 1 }) };
  });
  ok(r.why0 && r.intro && r.ok2 && r.paid === 36 && r.cage === 0 && r.buys && r.live === 0, '馴獸棚引薦或籠中獸不對 ' + JSON.stringify(r));
  await ev(() => { UI.interact(T.who('ks_xunshou')); });
  await shot('18_xunshou_buttons');
  r = await ev(() => {
    headClose(); T.noon(); T.at('fuzhao', 32, 13); const e = T.who('ks_gumu'), no = canTrade(e);
    T.at('fuzhao', 56, 45); const d = S.ents.find(x => x.def === 'fz_daughter' && !x.dead); d.x = P.x + 1; d.y = P.y; const l = T.press(d, /沼蠱師/);
    T.at('fuzhao', 32, 13); return { no, l, intro: ksIntro('gucao'), yes: canTrade(T.who('ks_gumu')), vine: GKL.gu.price.vine_du };
  });
  ok(/引薦/.test(r.no) && r.intro && r.yes === '' && r.vine > 0, '沼蠱草棚引薦不對 ' + JSON.stringify(r));

  // 12. 風物頁有新分店與「路邊的小地方」；說明頁
  await ev(() => { headClose(); for (const s of KS_SCENES) ksX().seen[s.id] = day(); S.wj.seen.kugu = S.wj.seen.kugu || day(); S.wj.seen.qingwu = S.wj.seen.qingwu || day(); facPanel('wild'); });
  await shot('19_fengwu');
  r = await ev(() => { const t = document.body.innerText + panelEl.innerHTML; closePanel();   // 分店名在格子的說明卡裡（V2-LE）
 return { side: t.includes('路邊的小地方'), lp: t.includes('山獵盟獵棚'), yn: t.includes('藥農棚'), help: helpPages().some(p => p[0] === '路邊的小地方') && HELP_CAT['路邊的小地方'] === 1 }; });
  ok(r.side && r.lp && r.yn && r.help, '風物頁或說明不對 ' + JSON.stringify(r));

  // 13. 存讀檔：S.sites 留著；舊存檔沒有 S.sites 補上
  r = await ev(() => {
    const s = serialize(), o = JSON.parse(s); delete o.sites; loadState(JSON.stringify(o)); mapTick(); const fresh = !!S.sites && !S.sites.intro.gucao;
    loadState(s); mapTick(); return { fresh, v: S.v, intro: ksIntro('gucao') && ksIntro('xunshou'), npc: S.ents.filter(e => e.ksid).length };
  });
  ok(r.fresh && r.v === 3 && r.intro && r.npc > 0, '存讀檔不對 ' + JSON.stringify(r));

  console.log(errs.length ? 'ERRORS:\n' + errs.join('\n') : 'no console errors');
  console.log(fail.length ? 'FAIL:\n' + fail.join('\n') : 'sites: all ok');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
