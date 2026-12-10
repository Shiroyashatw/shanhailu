// V2-SE 四季的小事八件（season2.js）：春筍春茶、出蟄、納涼夜市、螢火、秋收、菌子季、圍爐、冰釣與鑿冰。
// 每件：只在那一季出現、看得到（物件或人）、做得了、有收穫、缺東西時提示說缺什麼；溪口村沒有；存檔讀檔；說明頁。
// 截圖存到 /home/user/wt/SE/shots/（夜市、螢火是夜裡）
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = path.resolve(__dirname, '../../shots'); fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; window.EVT_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await ev(() => { closePanel(); headClose(); UI.refresh(); }); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/se_${n}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; userZoom = 3; resize();
    window.T = {
      // 季 s（0 春…3 冬）第 n 日 h 點
      at(s, n, h) {
        let d = Math.floor(S.t / 1440); while (TM.seasonOf(d * 1440 + 720) !== s || TM.dayOfSeason(d * 1440 + 720) !== n) d++;
        S.t = d * 1440 + (h ?? 10) * 60; seSync();
      },
      // 從季 s 第 n 日起找一個（及前兩天）都沒下雨的日子
      dry(s, n, h, back) { for (let d = n; d < 30; d++) { T.at(s, d, h); const t = S.t; if (!SHL_DATA.WX.PRECIP.includes(TM.weatherHere(t)) && !(back && (seRain(1) || seRain(2)))) return d; } return -1; },
      go(map, x, y) { headClose(); closePanel(); if (mapId() !== map) gotoMap(map, x, y); P.x = x; P.y = y; S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = 90; P.hp = maxHp(); P.fat = 0; seSync(); },
      objs(o) { const r = []; for (let k = 0; k < OB.length; k++) if (OB[k] === o) r.push(k); return r; },
      // 站到物件旁邊（不站在物件上）
      near(k) { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy) && !OB[K(x + dx, y + dy)]) { P.x = x + dx; P.y = y + dy; return [x, y]; } return null; },
      nearE(e) { for (const [dx, dy] of DIRS) { const x = e.x - dx, y = e.y - dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; return true; } } return false; },
      labels(e) { T.nearE(e); UI.interact(e); if (!HEAD) return []; const r = HEAD.rows()[0].map(o => o.label); headClose(); return r; },
      press(e, re) {
        T.nearE(e); UI.interact(e); if (!HEAD) return 'nohead';
        const b = HEAD.rows()[0].find(o => re.test(o.label));
        if (!b) { const s = 'nobtn:' + HEAD.rows()[0].map(o => o.label).join('|'); headClose(); return s; }
        if (b.dis) { headClose(); return 'dis:' + b.label; }
        HEAD.on[b.act].call(HEAD); headClose(); return b.label;
      },
      hint(k) { return objHint(k) || {}; },
      logs: (n) => S.log.slice(-(n || 3)).map(l => l.t).join('／'),
      ent: (def) => S.ents.find(e => e.def === def && !e.dead),
      inn: () => S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def].inn && SE_INNS.includes(DEF[e.def].shop))
    };
  });
  const R = {};

  // 1 春筍與春茶：春天青霧藥林與岔口有點、夏天沒有；採得到；春茶客棧收得比雜貨店好；筍是烹食的料
  R.spring = await ev(() => {
    T.go('wild', 20, 55); T.at(0, 15, 10);
    const sh = T.objs(O.SE_SHOOT), te = T.objs(O.SE_TEA), seen = sh.filter(k => nodeShown(k)).length + te.filter(k => nodeShown(k)).length;
    const k = sh.find(k => NODE_AT[k].a === '青霧藥林'); T.near(k); const n0 = countItem('se_shoot'); gatherAt(k); const got = countItem('se_shoot') - n0;
    const k2 = te.find(k => NODE_AT[k].a === '青霧藥林'); S.ents = S.ents.filter(e => e.k !== 'mon'); T.near(k2); gatherAt(k2); const tea = countItem('se_tea'), tl = T.logs(2);
    const inn = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_inn'), mk = S.ents.find(e => e.k === 'npc' && DEF[e.def].shop === 'hy_market');
    const pin = inn && sellPrice(inn, { id: 'se_tea', n: 1 }), pmk = mk && sellPrice(mk, { id: 'se_tea', n: 1 });
    const fork = sh.concat(te).filter(k => NODE_AT[k].a === '野徑岔口').length;
    T.at(1, 5, 10); const summer = sh.concat(te).filter(k => nodeShown(k)).length;
    return { sh: sh.length, te: te.length, seen, got, tea, tl, pin, pmk, fork, summer, peng: !!CK.peng.mats.se_shoot, hint: T.hint(k).act };
  });
  ok(R.spring.sh >= 4 && R.spring.te >= 3 && R.spring.seen === R.spring.sh + R.spring.te && R.spring.got >= 1 && R.spring.tea >= 1 && R.spring.fork >= 2, 'spring nodes ' + JSON.stringify(R.spring));
  ok(R.spring.pin > R.spring.pmk && R.spring.pmk > 0 && R.spring.summer === 0 && R.spring.peng, 'spring price/summer ' + JSON.stringify(R.spring));
  await ev(() => { T.at(0, 15, 10); const k = T.objs(O.SE_SHOOT).find(k => NODE_AT[k].a === '青霧藥林' && !nodePicked(k)); T.near(k); });
  await shot('1_spring');

  // 2 出蟄：春第 3 日枯骨獸徑的獸看得遠、出手重；春第 15 日不會；剝下的皮是「厚」的、賣價高
  R.zhe = await ev(() => {
    const li = LAIRS.findIndex(l => l.src && l.src[0] === 'kugu' && FOE[l.m] && FOE[l.m].beast), L = LAIRS[li];
    T.go('wild', L.x + 2, L.y); T.at(0, 3, 10);
    const e = spawnFoe(L.m, L.x + 3, L.y); e.lair = li; e.hx = L.x; e.hy = L.y;
    const on = seZhe(e); P.x = e.x + seeRange() + 2; P.y = e.y; while (!passable(P.x, P.y)) P.x--;
    const far = mdist(e, P), sees = notices(e);
    T.at(0, 15, 10); const off = seZhe(e);
    T.at(0, 3, 10); P.x = e.x - 1; P.y = e.y; while (!passable(P.x, P.y)) P.y++;
    killEnt(e, P); P.x = e.x - 1; P.y = e.y; const h0 = P.inv.filter(i => i.hou).length; addItem('hunt_knife', 1); P.prof.bo.lv = 30; skinDone(e);
    const hou = P.inv.find(i => i.hou), mk = S.ents.find(x => x.k === 'npc' && buysMult(DEF[x.def].shop, { id: 'hide' }));
    const p1 = hou && mk ? sellPrice(mk, hou) : 0, p0 = hou && mk ? sellPrice(mk, { id: hou.id, n: 1, q: hou.q }) : 0;
    return { on, off, far, sees, zhe: !!e.zhe, hou: hou && afName(hou), h0, p1, p0, l: T.logs(2) };
  });
  ok(R.zhe.on && !R.zhe.off && R.zhe.sees && R.zhe.zhe && /^厚/.test(R.zhe.hou || '') && R.zhe.p1 > R.zhe.p0, 'zhe ' + JSON.stringify(R.zhe));
  await ev(() => { const L = LAIRS.find(l => l.src && l.src[0] === 'kugu'); T.go('wild', L.x + 3, L.y + 1); T.at(0, 3, 10); for (const e of S.ents) if (e.k === 'mon' && !e.dead) e.lair = LAIRS.indexOf(L); const li = LAIRS.indexOf(L); const e = spawnFoe(L.m, L.x + 1, L.y); e.lair = li; });
  await shot('2_zhe');

  // 3 納涼夜市：夏夜 19–23 灰窯水井廣場有攤子、說書、套圈與人；白天沒有；聽書、套圈、買小吃
  R.nm = await ev(() => {
    T.go('wild', 84, 30); T.at(1, 6, 13); const day0 = T.objs(O.SE_NSTALL).length + S.ents.filter(e => e.def === 'se_teller').length;
    T.at(1, 6, 20);
    const st = T.objs(O.SE_NSTALL).length, tale = T.objs(O.SE_TALE).length, ring = T.objs(O.SE_RING).length, ppl = S.ents.filter(e => e.seTag && e.seTag.startsWith('nm_')).length;
    const lab = T.labels(T.ent('se_snack')).join('|'), stock = (S.shops.se_snack || []).map(i => i.id);
    const g0 = P.gold, cx0 = jwCx().length, rn0 = (S.rumors || []).length;
    const t = T.press(T.ent('se_teller'), /坐下聽/), heard = jwCx().length - cx0 + ((S.rumors || []).length - rn0), paid = g0 - P.gold, t2 = T.press(T.ent('se_teller'), /坐下聽/);
    S.t = Math.floor(S.t / 1440) * 1440 + 20 * 60; seSync(); P.gold = 100; const g1 = P.gold;
    const r = T.press(T.ent('se_ringman'), /套圈/), pan = !!PANEL; window.rnd = ((r0) => () => 0)(rnd);
    const p0 = seRingP; seRingP = () => 1; PANEL.on.t0(); PANEL.on.t1(); PANEL.on.t2(); seRingP = p0; closePanel();
    const won = countItem('se_candy') + countItem('se_doll'), gold = P.gold - g1;
    P.gold = 0; const need = T.hint(T.objs(O.SE_RING)[0]).need; P.gold = 100;
    return { day0, st, tale, ring, ppl, lab, stock, t, heard, paid, t2, r, pan, won, gold, need };
  });
  ok(R.nm.day0 === 0 && R.nm.st >= 2 && R.nm.tale === 1 && R.nm.ring === 1 && R.nm.ppl >= 6, 'nm visible ' + JSON.stringify(R.nm));
  ok(/買|交易|看貨/.test(R.nm.lab) && R.nm.stock.includes('se_bingfen') && R.nm.paid === 2 && R.nm.heard >= 1 && /^dis/.test(R.nm.t2), 'nm tale/shop ' + JSON.stringify(R.nm));
  ok(R.nm.pan && R.nm.won === 2 && R.nm.gold === 12 - 2 && /銀兩/.test(R.nm.need), 'nm ring ' + JSON.stringify(R.nm));
  R.nm2 = await ev(() => { const o = {}; for (const m of ['guandao', 'zhenxi']) { const [x, y] = SE_PLAZA[m]; T.go(m, x, y + 4); T.at(1, 6, 21); o[m] = [T.objs(O.SE_NSTALL).length, T.objs(O.SE_TALE).length, S.ents.filter(e => e.seTag && e.seTag.startsWith('nm_')).length]; } return o; });
  ok(R.nm2.guandao[0] >= 2 && R.nm2.zhenxi[0] >= 2 && R.nm2.guandao[2] >= 5 && R.nm2.zhenxi[2] >= 5, 'nm towns ' + JSON.stringify(R.nm2));
  await ev(() => { T.go('wild', 84, 28); T.at(1, 7, 21); const ks = [O.SE_NSTALL, O.SE_TALE, O.SE_RING].flatMap(o => T.objs(o)); const cx = Math.round(ks.reduce((a, k) => a + k % MW, 0) / ks.length), cy = Math.round(ks.reduce((a, k) => a + ((k / MW) | 0), 0) / ks.length); for (let r = 0; r < 4; r++) for (const [dx, dy] of [[0, 0], ...DIRS].map(([a, b]) => [a * r, b * r])) if (passable(cx + dx, cy + dy) && !OB[K(cx + dx, cy + dy)] && !entAt(cx + dx, cy + dy)) { P.x = cx + dx; P.y = cy + dy; return; } });
  await shot('3_nightmarket');

  // 4 螢火：夏夜河邊、藥林有螢火；沒罐子說缺；抓得到；五隻做燈、點亮、天亮後過幾天死
  R.ff = await ev(() => {
    T.go('wild', 30, 46); const dd = window.FFD = T.dry(1, 3, 21);
    const ks = T.objs(O.SE_FFLY); if (!ks.length) return { n: 0, wx: TM.weatherHere(S.t) };
    T.near(ks[0]); for (let i = P.inv.length - 1; i >= 0; i--) if (P.inv[i].id === 'se_jar') P.inv.splice(i, 1);
    const need = T.hint(ks[0]).need; ODEF[O.SE_FFLY].use(ks[0] % MW, (ks[0] / MW) | 0, ks[0]); const nl = T.logs(1);
    addItem('se_jar', 2); const k = ks[0]; ODEF[O.SE_FFLY].use(k % MW, (k / MW) | 0, k); const got = countItem('se_firefly'), gone = OB[k] !== O.SE_FFLY;
    addItem('se_firefly', 5); const mk = seMakeLamp(), lamp = countItem('se_fflamp');
    useItem(P.inv.findIndex(i => i.id === 'se_fflamp')); const lit = !!(P.lights && P.lights.ffly && P.lights.ffly.until > S.t);
    T.at(1, dd + 1, 12); const day1 = T.objs(O.SE_FFLY).length;
    return { n: ks.length, need, nl, got, gone, mk, lamp, lit, day1, med: !!CK.yao.mats.se_firefly };
  });
  ok(R.ff.n >= 3 && /陶罐|罐/.test(R.ff.need) && /罐/.test(R.ff.nl) && R.ff.got >= 3 && R.ff.gone && R.ff.mk && R.ff.lamp === 1 && R.ff.lit && R.ff.day1 === 0 && R.ff.med, 'ff ' + JSON.stringify(R.ff));
  R.ff2 = await ev(() => { const d0 = window.FFD + 1; T.at(1, d0, 10); const n = countItem('se_fflamp'); for (let i = 1; i < 6; i++) { T.at(1, d0 + i, 5); passTime(120, { safe: 1 }); } return { n, after: countItem('se_fflamp') }; });
  ok(R.ff2.n === 1 && R.ff2.after === 0, 'ff lamp dies ' + JSON.stringify(R.ff2));
  await ev(() => { T.go('wild', 30, 46); T.dry(1, 16, 22); const ks = T.objs(O.SE_FFLY); if (ks[0]) { P.x = (ks[0] % MW) + 2; P.y = (ks[0] / MW) | 0; while (!passable(P.x, P.y)) P.x++; } P.lights = {}; });
  await shot('4_firefly');

  // 5 秋收：秋第 1–12 日稻田有莊頭、割稻打穀挑擔有工錢；做過的當天不能再做；之後糧價降
  R.hv = await ev(() => {
    T.go('wild', 100, 44); T.at(2, 3, 8);
    const pd = T.objs(O.SE_PADDY).length, th = T.objs(O.SE_THRESH).length, z = T.ent('se_zhuang'), reap = S.ents.filter(e => e.def === 'se_reap').length;
    const lab = T.labels(z).join('|'), g0 = P.gold;
    const a = T.press(T.ent('se_zhuang'), /割稻/), g1 = P.gold - g0, b2 = T.press(T.ent('se_zhuang'), /割稻/);
    T.press(T.ent('se_zhuang'), /打穀/); T.press(T.ent('se_zhuang'), /挑擔/); const g2 = P.gold - g0;
    const m3 = seasonMult('rice'); T.at(2, 14, 10); const m14 = seasonMult('rice'), pd14 = T.objs(O.SE_PADDY).length;
    T.go('xibei', 100, 58); T.at(2, 3, 10); const xb = [T.objs(O.SE_PADDY).length, !!T.ent('se_zhuang')];
    return { pd, th, reap, lab, a, g1, b2, g2, m3, m14, pd14, xb };
  });
  ok(R.hv.pd >= 6 && R.hv.th === 1 && R.hv.reap === 2 && /割稻/.test(R.hv.lab) && /打穀/.test(R.hv.lab) && /挑擔/.test(R.hv.lab), 'hv visible ' + JSON.stringify(R.hv));
  ok(R.hv.g1 === 18 && /dis/.test(R.hv.b2) && R.hv.g2 === 43 && R.hv.m14 < R.hv.m3 && R.hv.pd14 === 0 && R.hv.xb[0] >= 6 && R.hv.xb[1], 'hv work ' + JSON.stringify(R.hv));
  await ev(() => { T.go('wild', 100, 44); T.at(2, 4, 10); const z = T.ent('se_zhuang'); if (z) { P.x = z.x - 2; P.y = z.y - 2; while (!passable(P.x, P.y) || OB[K(P.x, P.y)]) P.x--; } });
  await shot('5_harvest');

  // 6 菌子季：雨後才有；採藥低時是「不認得的菌子」；藥鋪的人認得；吃到毒的會病
  R.mush = await ev(() => {
    T.go('wild', 20, 55); T.dry(2, 14, 10, 1); window.SE_MUSH_FORCE = false;
    const ks = T.objs(O.SE_MUSH), shown0 = ks.filter(k => nodeShown(k)).length;
    window.SE_MUSH_FORCE = true; const shown1 = ks.filter(k => nodeShown(k)).length;
    P.prof.cai.lv = 0; T.near(ks[0]); gatherAt(ks[0]); const unk = countItem('se_mush_unk'), nm = itemName(P.inv.find(i => i.id === 'se_mush_unk'));
    const ap = S.ents.find(e => e.k === 'npc' && SE_APOTH.includes(DEF[e.def].shop));
    let idd = 'noapoth'; if (ap) { const x = P.x, y = P.y; idd = T.press(ap, /認菌子/); P.x = x; P.y = y; }
    const known = countItem('se_mush_ok') + countItem('se_mush_med') + countItem('se_mush_bad');
    P.prof.cai.lv = 40; T.near(ks[1]); gatherAt(ks[1]); const direct = countItem('se_mush_unk');
    addItem('se_mush_bad', 1); useItem(P.inv.findIndex(i => i.id === 'se_mush_bad')); const sick = sickHas('fuji');
    const fz = MAPS.fuzhao && MAPS.fuzhao.layout.深沼.some(([o]) => o === O.SE_MUSH);
    P.prof.cai.lv = 0; window.SE_MUSH_FORCE = undefined;
    return { n: ks.length, shown0, shown1, unk, nm, idd, known, direct, sick, fz };
  });
  ok(R.mush.n >= 3 && R.mush.shown0 === 0 && R.mush.shown1 === R.mush.n && R.mush.unk >= 1 && /不認得/.test(R.mush.nm) && /認菌子/.test(R.mush.idd) && R.mush.known >= 1 && R.mush.direct === 0 && R.mush.sick && R.mush.fz, 'mush ' + JSON.stringify(R.mush));
  await ev(() => { window.SE_MUSH_FORCE = true; T.go('wild', 20, 55); T.at(2, 21, 10); const k = T.objs(O.SE_MUSH)[2]; T.near(k); });
  await shot('6_mushroom');
  await ev(() => { window.SE_MUSH_FORCE = undefined; });

  // 7 圍爐：冬夜客棧大堂有炭盆和客人；坐到清晨、不收錢、聽見聞、掌櫃好感+
  R.hearth = await ev(() => {
    const B = BLD.find(b => b.id === 'hy_inn'); T.go('wild', B.x + 3, B.y + 4); T.at(3, 10, 21);
    const ks = T.objs(O.SE_BRAZIER), g = S.ents.filter(e => e.seTag && e.seTag.startsWith('hr_')).length;
    const hint = ks[0] && T.hint(ks[0]); const k = T.inn(), a0 = k ? k.aff || 0 : 0, g0 = P.gold, cx0 = jwCx().length, rn0 = (S.rumors || []).length;
    if (ks[0]) { T.near(ks[0]); seHearth(); }
    const hr = hour(), heard = jwCx().length - cx0 + ((S.rumors || []).length - rn0), k2 = T.inn(), aff = k2 ? (k2.aff || 0) - a0 : 0, same = k2 === k, kn = k && [k.def, k.aff, a0, k2 && k2.def], paid = g0 - P.gold;
    const again = ks[0] && T.hint(ks[0]).st;
    T.at(3, 10, 13); const day = T.objs(O.SE_BRAZIER).length;
    const o = {}; for (const [m, id] of [['guandao', 'dy_inn'], ['zhenxi', 'zx_inn']]) { const b = BLD.find(x => x.id === id); T.go(m, b.x + 3, b.y + 3); T.at(3, 11, 22); o[m] = T.objs(O.SE_BRAZIER).length; }
    return { n: ks.length, g, same, kn, hint: hint && hint.act, hr, heard, aff, paid, again, day, o };
  });
  ok(R.hearth.n === 1 && R.hearth.g >= 2 && R.hearth.hr === 6 && R.hearth.heard >= 1 && (R.hearth.aff > 0 || !R.hearth.kn) && R.hearth.paid === 0 && R.hearth.day === 0 && R.hearth.o.guandao === 1 && R.hearth.o.zhenxi === 1, 'hearth ' + JSON.stringify(R.hearth));
  // 7b 圍爐講故事：客人輪流講（見聞、大事、世間誌、傳聞，記進聽過的消息）；撞炭盆時可以選講一段自己走過的路；講得好熟一點、好感、有人請酒；講過的再講沒人愛聽
  R.yarn = await ev(() => {
    const B = BLD.find(b => b.id === 'hy_inn'); T.go('wild', B.x + 3, B.y + 4); T.at(3, 13, 21);
    const g = gX(); g.mile.live_1 = 2; g.mile.lie_1 = 30; g.mile.an_1 = 40;
    const ev = evtS(); ev.hist.unshift({ key: Object.keys(EVT_DEFS)[0], town: 'huiyao', d0: day() - 9, d1: day() - 3, res: 'good', name: '過去了', line: '【大事】鎮上總算熬過來了。' });
    S.npc.chron.push({ d: day() - 2, n: '王二', seat: NPC_BASE[Object.keys(NPC_BASE)[0]].role, ev: 'appoint', cause: null });
    const k = T.objs(O.SE_BRAZIER)[0]; T.near(k); ODEF[O.SE_BRAZIER].use();
    const opts = HEAD ? HEAD.opts.map(o => o.label) : []; headClose();
    const h0 = S.npc.heard.length, f0 = fvState('huiyao').v, G = S.ents.filter(e => /^hr_g/.test(e.seTag || '')), a0 = G.map(e => e.aff || 0); window.SE_YARN_FORCE = true;
    seHearth(0, 'lie_1'); const heard = S.npc.heard.slice(h0).map(h => h.kind), told = seS().yarn.slice(), lg = T.logs(12);
    const tales = (lg.match(/講了一段/g) || []).length, wine = /熱酒/.test(lg), hist = S.npc.heard.some(h => /熬過來了/.test(h.text)), chr = S.npc.heard.some(h => /王二/.test(h.text));
    const gaff = G.map((e, i) => (e.aff || 0) - a0[i]), f1 = fvState('huiyao').v;
    T.at(3, 14, 21); const k2 = T.objs(O.SE_BRAZIER)[0]; T.near(k2); ODEF[O.SE_BRAZIER].use(); const opts2 = HEAD ? HEAD.opts.map(o => o.label) : []; headClose();
    window.SE_YARN_FORCE = false; const flat = seYarn('lie_1'); window.SE_YARN_FORCE = true; const dark = seYarn('an_1'); window.SE_YARN_FORCE = undefined;
    const again = (() => { const n = S.log.length; seHearth(0, null); return seS().hearth === seNight() ? 'ok' : 'no'; })();
    const p1 = seYarnP(false), p2 = seYarnP(true);
    const L = seYarnList(); return { opts, heard, told, tales, wine, hist, chr, gaff, fv: f1 - f0, opts2, last: L[L.length - 1], flat, dark, again, p1, p2 };
  });
  ok(R.yarn.opts.length >= 3 && /坐下來聽/.test(R.yarn.opts[0]) && R.yarn.opts.some(l => /走過|講一段/.test(l)) && R.yarn.tales >= 2 && R.yarn.hist && R.yarn.chr && R.yarn.heard.includes('evt') && R.yarn.heard.includes('people'), 'yarn tales ' + JSON.stringify(R.yarn));
  ok(R.yarn.told.includes('lie_1') && R.yarn.wine && R.yarn.gaff.length >= 2 && R.yarn.gaff.every(a => a >= 5) && R.yarn.fv > 0 && R.yarn.last === 'lie_1' && !R.yarn.opts2.some(l => /剝下第一張皮/.test(l)) && R.yarn.flat === 'flat' && R.yarn.dark === 'dark' && R.yarn.p2 < R.yarn.p1, 'yarn tell ' + JSON.stringify(R.yarn));
  await ev(() => { const B = BLD.find(b => b.id === 'hy_inn'); T.go('wild', B.x + 3, B.y + 4); T.at(3, 16, 22); const k = T.objs(O.SE_BRAZIER)[0]; if (k) T.near(k); });
  await shot('7_hearth');

  // 8 冰釣與鑿冰：冬第 5–28 日小溪有冰面；沒鎬說缺；鑿洞得冰、冰釣；存冰窖；沒存的隔天化；夏天賣得好；不動水的走法
  R.ice = await ev(() => {
    T.go('wild', 30, 44); T.at(3, 2, 10); const before = T.objs(O.SE_ICE).length;
    T.at(3, 10, 10); const ks = T.objs(O.SE_ICE), k = ks[0], x = k % MW, y = (k / MW) | 0, water = GR[k] === G.WATER;
    for (const id of ['pickaxe', 'hoe']) while (countItem(id)) takeItems(id, countItem(id));
    P.x = x - 1; P.y = y; const need = T.hint(k).need; tryMove(1, 0); const nl = T.logs(1), pass0 = passable(x, y);
    addItem('pickaxe', 1); tryMove(1, 0); const ice = countItem('se_ice'), hole = seHole(k), var1 = OVAR[k];
    addItem('rod_bamboo', 1); window.FISH_FORCE = { bite: 1, id: 'river_fish' }; const f0 = countItem('river_fish'); tryMove(1, 0); closePanel();
    const fish = countItem('river_fish') - f0; window.FISH_FORCE = undefined;
    // 存冰窖
    const B = BLD.find(b => b.id === 'hy_inn'); T.go('wild', B.x + 3, B.y + 4); const inn = T.inn(); const lab = T.labels(inn).join('|'); const r = T.press(inn, /存冰/);
    const cel = seS().ice.huiyao || seS().ice[townHere().id];
    addItem('se_ice', 1); T.at(3, 11, 5); passTime(120, { safe: 1 }); const melt = countItem('se_ice');
    const pW = sellPrice(inn, { id: 'se_ice', n: 1 }); T.at(1, 5, 10); passTime(30, { safe: 1 }); const pS = sellPrice(inn, { id: 'se_ice', n: 1 });
    let r2 = T.press(T.inn(), /取冰/); for (let d = 6; d < 12 && /^nobtn/.test(r2); d++) { T.at(1, d, 14); r2 = T.press(T.inn(), /取冰/); } const out = countItem('se_ice');
    T.go('wild', 30, 44); T.at(3, 29, 10); const after = T.objs(O.SE_ICE).length;
    return { before, n: ks.length, water, need, nl, pass0, ice, hole, var1, fish, lab, r, cel, melt, pW, pS, r2, out, after };
  });
  ok(R.ice.before === 0 && R.ice.n >= 2 && R.ice.water && !R.ice.pass0 && /鎬/.test(R.ice.need) && /鎬/.test(R.ice.nl), 'ice visible ' + JSON.stringify(R.ice));
  ok(R.ice.ice === 2 && R.ice.hole && R.ice.var1 === 1 && R.ice.fish === 1 && /存冰/.test(R.ice.lab) && R.ice.cel === 2 && R.ice.melt === 0, 'ice work ' + JSON.stringify(R.ice));
  ok(R.ice.pS > R.ice.pW && R.ice.out === 2 && R.ice.after === 0, 'ice sell ' + JSON.stringify(R.ice));
  // 8b 冰面每張有水的圖至少一處（官道河谷、西北郊、瘴澤、腐骨沼、鎮西池塘），灰窯原四處以上；冰面旁站得住、鑿得開；暴風雪後冰厚：鑿得久、多一塊、大魚多
  R.ice2 = await ev(() => {
    const o = {}; T.go('wild', 30, 44); T.at(3, 12, 10); o.wild = T.objs(O.SE_ICE).length;
    for (const [m, x, y] of [['guandao', 60, 40], ['xibei', 62, 64], ['zhangze', 75, 12], ['fuzhao', 56, 8], ['zhenxi', 50, 50]]) { T.go(m, x, y); T.at(3, 12, 10); const ks = T.objs(O.SE_ICE); o[m] = [ks.length, ks.every(k => DIRS.some(([a, b]) => passable(k % MW + a, ((k / MW) | 0) + b)))]; }
    T.go('guandao', 60, 40); T.at(3, 12, 10); const k = T.objs(O.SE_ICE)[0]; T.near(k); for (const id of ['pickaxe', 'hoe']) while (countItem(id)) takeItems(id, countItem(id)); addItem('pickaxe', 1);
    while (countItem('se_ice')) takeItems('se_ice', countItem('se_ice'));
    const t0 = S.t; seChisel(k, 1); const thin = [S.t - t0, countItem('se_ice')]; while (countItem('se_ice')) takeItems('se_ice', countItem('se_ice'));
    window.WX_FORCE = { event: 'blizzard', phase: 'after' }; const th = seThick(), hint = T.hint(k).st;
    T.at(3, 13, 10); window.WX_FORCE = { event: 'blizzard', phase: 'after' }; const t1 = S.t; seChisel(k, 1); const thick = [S.t - t1, countItem('se_ice')];
    window.WX_FORCE = undefined; const th0 = seThick(); while (countItem('se_ice')) takeItems('se_ice', countItem('se_ice'));
    const big = SE_ICE_FISH_THICK.find(q => q[0] === 'fish_carp')[1] > SE_ICE_FISH.find(q => q[0] === 'fish_carp')[1];
    return { o, thin, th, hint, thick, th0, big, map: mapId() };
  });
  ok(R.ice2.o.wild >= 4 && ['guandao', 'xibei', 'zhangze', 'fuzhao', 'zhenxi'].every(m => R.ice2.o[m][0] >= 1 && R.ice2.o[m][1]), 'ice maps ' + JSON.stringify(R.ice2));
  ok(R.ice2.thin[1] === 2 && R.ice2.th && /冰厚/.test(R.ice2.hint) && R.ice2.thick[0] > R.ice2.thin[0] && R.ice2.thick[1] === 3 && R.ice2.big, 'ice thick ' + JSON.stringify(R.ice2));
  await ev(() => { T.go('xibei', 62, 64); T.at(3, 15, 11); const k = T.objs(O.SE_ICE)[0]; T.near(k); });
  await shot('8b_ice_xibei');
  await ev(() => { T.go('wild', 30, 44); T.at(3, 15, 11); const ks = T.objs(O.SE_ICE); const k = ks[1] || ks[0]; addItem('pickaxe', 1); P.x = (k % MW) - 1; P.y = (k / MW) | 0; tryMove(1, 0); P.x -= 1; });
  await shot('8_ice');

  // 每個會碰的物件都有說明（燈籠是擺設，跟鎮上的燈一樣不給說明）、編號在 1250–1279；溪口村沒有；存檔讀檔（S.se 留著、舊檔補得回來）；說明頁
  R.misc = await ev(() => {
    let xk = null; if (MAPS.xikou && S.maps && S.maps.xikou !== undefined || MAPS.xikou) { try { gotoMap('xikou', 57, 50); T.at(1, 6, 20); xk = seWant(); } catch (e) { xk = 'err ' + e.message; } }
    T.go('wild', 84, 30); T.at(1, 6, 20);
    seS().ice.huiyao = 7; const ok1 = loadState(serialize()); const ice = seS().ice.huiyao;
    delete S.se; const s = seS(); const def = !!(s.ice && s.holes && s.lamps && s.told);
    seSync(); const st = T.objs(O.SE_NSTALL).length;
    const noHint = Object.keys(O).filter(n => n.startsWith('SE_') && n !== 'SE_NLAMP').filter(n => !(GN[O[n]] || typeof ODEF[O[n]].hint === 'function') || !(O[n] >= 1250 && O[n] <= 1279));
    const pg = helpPages().find(x => x[0] === '四季的事');
    return { noHint, xk: xk && (typeof xk === 'string' ? xk : xk.o.length + xk.p.length), xmap: mapId(), ok1, ice, def, st, page: !!pg, rows: pg ? (pg[1].match(/春筍與春茶|出蟄|納涼夜市|螢火|秋收|菌子季|圍爐|冰釣與鑿冰/g) || []).length : 0, cat: HELP_CAT['四季的事'] };
  });
  ok(!R.misc.noHint.length && R.misc.xk === 0 && R.misc.ok1 && R.misc.ice === 7 && R.misc.def && R.misc.st >= 2 && R.misc.page && R.misc.rows >= 8 && R.misc.cat === 1, 'misc ' + JSON.stringify(R.misc));

  console.log(JSON.stringify(R));
  console.log('ERRS', JSON.stringify(errs));
  await b.close();
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
})();
