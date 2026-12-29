// V2-8A：市集（四級市況的攤數、出攤收攤、撞攤子買賣、補貨與當天買走的量、行商客商、逛街的人、玩家推市況、舊存檔、沒有 market 的鎮不變）。用法：node v2/tests/market.js
// 地圖那邊還沒擺 market 也測得了：自己在灰窯鎮的廣場插一段。
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    const T = MAPS.wild.town, real = T.market;
    const slots = [], spots = [], tags = ['food', 'goods', 'fresh', 'any'];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) slots.push([74 + i * 3, 22 + j * 4, 1 + (j * 4 + i >> 1), tags[(i + j) % 4]]);
    for (let i = 0; i < 12; i++) spots.push([74 + (i % 6) * 2, 23 + (i / 6 | 0) * 4]);
    const M = window.TESTM = { rect: [73, 20, 87, 28], slots, spots, night: [0, 1] };
    const mine = () => S.ents.filter(e => e.xam && !e.dead), stands = () => mine().filter(e => e.xam.i !== undefined && !e.xam.bye), walk = () => mine().filter(e => /_w\d+$/.test(e.def) && !e.xam.bye), hawk = () => mine().filter(e => /_h\d$/.test(e.def) && !e.xam.bye);
    const objs = () => slots.map(([x, y]) => OB[K(x, y)]), set = (d, h, v) => { S.t = (d - 1) * 1440 + h * 60; twOf('huiyao').P = v; S.ents = S.ents.slice(); npcSync(); };
    window.TESTO = { set, stands, slots };

    // 沒有 market：照舊（沒有臨時的人，小攤照 towns.js）
    delete T.market; newGame(); closePanel(); set(3, 10, 75);
    ok(!mine().length && !objs().some(xamMine), '沒有 market 的鎮多了人或攤架');
    ok(TW_STALL.huiyao.every(([x, y]) => OB[K(x, y)] === O.TWSTALL), '沒有 market 時兩個小攤沒擺');
    ok(!('xam' in JSON.parse(serialize())), '沒有 market 還建了存檔欄位');

    // 四級的攤數（每一級多兩攤）
    T.market = M; newGame(); closePanel(); P.x = 90; P.y = 40;
    SHL_TIME.weatherHere = () => 'clear'; out.tiers = {};
    for (const [v, tier] of [[25, 1], [45, 2], [62, 3], [72, 4]]) {
      delete S.xam; set(3, 10, v); const n = stands().length;
      out.tiers[tier] = [n, walk().length, hawk().length];
      ok(xaTier('huiyao') === tier && n === tier * 2, `P ${v}：市況 ${xaTier('huiyao')}、攤 ${n}`);
      ok(objs().filter(o => o === O.XAM_S0).length === n && objs().filter(o => o === O.XAM_RACK).length === 8 - n, `市況 ${tier}：攤子與空架子不對`);
      ok(slots.every(([x, y]) => OB[K(x + 1, y)] === O.WIDE), '攤子的右半格沒擋住');
      ok(new Set(stands().map(e => e.def)).size === n, '同一個攤主擺了兩攤');
      ok(stands().every(e => e.x === slots[e.xam.i][0] && e.y === slots[e.xam.i][1] - 1), '攤主沒站在攤子後面');
    }
    ok(out.tiers[1][1] >= 2 && out.tiers[1][1] <= 3 && out.tiers[4][1] >= 10 && out.tiers[1][2] === 0 && out.tiers[2][2] === 0 && out.tiers[3][2] >= 1 && out.tiers[4][2] >= 2, '逛街的或行商人數不對 ' + JSON.stringify(out.tiers));
    ok(!TW_STALL.huiyao.some(([x, y]) => OB[K(x, y)] === O.TWSTALL), '有市集了還擺臨時小攤');
    ok(stands().every(e => { const X = XAM[e.def.replace(/^.*_|\d$/g, '')], t = slots[e.xam.i][3]; return t === 'any' || X.tag === t; }), '攤種跟位子的類別不合');
    // 雨、大霧少人；夜裡收攤，夜攤留到 23:00
    SHL_TIME.weatherHere = () => 'heavyfog'; set(3, 11, 72); const wet = walk().length; SHL_TIME.weatherHere = () => 'clear';
    ok(wet < out.tiers[4][1] / 2, '大霧裡逛街的沒少 ' + wet);
    set(3, 6.5, 72); ok(!stands().length && objs().every(o => o === O.XAM_RACK), '七點前就出攤');
    set(3, 7, 72); ok(stands().length === 8, '七點沒出攤');
    set(3, 18.9, 72); ok(stands().length === 8, '七點前就收攤');
    set(3, 19, 72); ok(stands().length === 2 && LIGHTS.filter(l => l.xam).length === 2, '夜攤不對 ' + stands().length);
    set(3, 23, 72); ok(!stands().length && !LIGHTS.some(l => l.xam), '二十三點沒收');
    set(3, 20, 45); ok(!stands().length, '市況平常不該有夜攤');
    const by = mine().find(e => e.xam.bye); if (by) ok(/收攤/.test(canTrade(by)), '收了攤還做買賣');
    // 同一天、第二天：人固定，不會天天換位子
    set(12, 10, 72); const a = stands().map(e => e.xam.i + e.def).sort().join(), list = []; S.ents = S.ents.filter(e => !e.xam); set(12, 12, 72); ok(stands().map(e => e.xam.i + e.def).sort().join() === a, '同一天換了攤主');
    let same = 0, all = 0; for (let d = 13; d < 19; d++) { set(d, 10, 72); for (const e of stands()) { all++; if (a.includes(e.xam.i + e.def.slice(0, -1))) same++; } } ok(same === all, '一旬裡貨種換了位子');

    // 趕集日（V2-8V）：灰窯逢五，平常的市況也多開一級、客商一定來；市況本身不變
    delete S.xam.lv.huiyao; set(25, 10, 45); ok(stands().length === 6 && xaTier('huiyao') === 2 && hawk().some(e => e.def.endsWith('_h3')), '趕集日沒多開一級或客商沒來 ' + stands().length);
    set(26, 10, 45); ok(stands().length === 4, '隔天沒收回來');

    // 貨：六鎮十六種攤、行商、客商都建得起來；標價不低於行情，買進再賣不賺
    out.shops = 0;
    for (const tn of XAM_TOWNS) {
      const ids = XAM_TYPES.flatMap(t => [xamDef(tn, t + 0), xamDef(tn, t + 1)]).concat([0, 1, 2, 3].map(i => xamHawkDef(tn, i)));
      ok(new Set(ids.map(d => d.n)).size === ids.length, tn + ' 攤主同名');
      for (const d of ids) { out.shops++; const sh = SHOPS[d.id]; ok(sh.stock.length >= 4, d.id + ' 貨太少');
        for (const [id, n, pr] of sh.stock) { ok(ITEMS[id] && n > 0 && pr > 0, d.id + ' 的貨不對 ' + id); if (tn === 'duyin') ok(id !== 'salt', '渡陰的攤子賣鹽'); const e = { def: d.id, k: 'npc' }; P.gold = 0; ok(sellPrice(e, { id, n: 1 }) <= buyPrice(e, id), d.id + ' 買進再賣會賺 ' + id); } }
    }
    ok(XAM_TYPES.length >= 14, '攤種不到 14');
    for (const id of Object.keys(ITEMS).filter(i => i.startsWith('xam_'))) ok(itemIcon16(id) && ITEMS[id].desc, id + ' 沒圖或沒說明');

    // 玩家推市況：灰窯走 twShift、鎮北自己記；一天有上限
    set(20, 10, 60); const T0 = JSON.stringify(S.towns.pulse); xamPush('huiyao', 1); ok(JSON.stringify(S.towns.pulse) !== T0, '推不動灰窯的繁榮');
    xamPush('zhenbei', 1); xamPush('zhenbei', 1); ok(S.xam.pu.zhenbei === XAM_CAP, '一天推過頭 ' + S.xam.pu.zhenbei);
    const v0 = xamP('zhenbei'); S.t += 1440; const v1 = xamP('zhenbei'), L = Object.assign({}, S.xam.p.zhenbei); S.xam.p.zhenbei = { v: v0, d: day() - 1 }; S.xam.pu.zhenbei = 0; ok(Math.abs(v1 - xamP('zhenbei') - XAM_CAP) < .02, '推的量沒算進鎮北');
    // 三個小繁榮的鎮四級都走得到
    for (const id in XAM_P) { const seen = new Set(); for (const v of [30, 50, 64, 75]) { S.xam.p[id] = { v, d: day() }; delete S.xam.lv[id]; seen.add(xaTier(id)); } ok(seen.size === 4, id + ' 四級沒走全'); }
    // 天災壓市況
    const bad = xamS().p.zhenbei = { v: 50, d: day() }, R0 = revtAt; revtAt = (g) => (g === MAPS.zhenbei.region ? { id: 'bsx_grain', start: 1, end: 99 } : null); S.t += 1440 * 8; ok(xamP('zhenbei') < 30, '糧荒八天市面還沒冷 ' + xamP('zhenbei')); revtAt = R0;

    // 升降那天一行、告示
    set(30, 10, 45); const n0 = S.log.length; set(31, 10, 72); ok(S.log.slice(-6).some(l => /市集鼎盛/.test(l.t || l.text || l)), '升級沒有訊息'); ok(S.xam.lv.huiyao === 4, '沒記住市況');
    // 客商五天來一回
    let rare = 0; for (let d = 40; d < 50; d++) { set(d, 10, 75); if (hawk().some(e => e.def.endsWith('_h3'))) rare++; } ok(rare === 2, '十天裡客商來了 ' + rare + ' 回');
    ok(!S.ents.some(e => e.xam && isKid(e) && DEF[e.def].shop), '孩子在做買賣');
    return { out, fail };
  });

  // 真鍵盤：走到攤前往上撞，買一樣、賣一樣
  const info = await p.evaluate(() => {
    newGame(); closePanel(); S.tut = null; SHL_TIME.weatherHere = () => 'clear'; TESTO.set(5, 10, 72); P.gold = 300; P.inv = [];
    S.ents = S.ents.filter(e => e.xam && e.xam.i !== undefined);   // 路上清空，才不會有人剛好擋著
    const [x, y] = TESTO.slots[0]; P.x = x - 1; P.y = y + 1; return { t: S.t, e: S.ents.find(e => e.xam.i === 0).def };
  });
  const st = () => p.evaluate(() => ({ x: P.x, y: P.y, gold: P.gold, inv: P.inv.map(i => i.id + ':' + i.n).join(), e: PANEL && PANEL.e ? PANEL.e.def : '' }));
  const F = r.fail, ck = (c, m) => { if (!c) F.push(m); };
  // 機器忙的時候第一下按鍵可能沒吃到：按到有動靜為止
  const until = async (k, f) => { for (let i = 0; i < 12; i++) { await p.keyboard.press(k); for (let j = 0; j < 5; j++) { await p.waitForTimeout(100); const s = await st(); if (f(s)) return s; } } return st(); };
  const x0 = (await st()).x; await until('ArrowRight', s => s.x !== x0);
  let s = await until('ArrowUp', s => s.e); ck(s.e === info.e, '撞攤子沒開店 ' + JSON.stringify([s, info]));
  const press = async (...ks) => { for (const k of ks) { await p.keyboard.press(k); await p.waitForTimeout(200); } return st(); };
  await until('ArrowRight', () => true); s = await until('Enter', s => s.gold < 300); await press('Enter'); s = await st(); const g1 = s.gold; ck(g1 < 300 && s.inv, '鍵盤沒買到 ' + JSON.stringify(s)); r.out.bought = s.inv;
  await press('Tab', 'ArrowRight'); s = await until('Enter', s => s.gold > g1); ck(s.gold > g1, '鍵盤沒賣掉 ' + JSON.stringify([g1, s])); r.out.sold = s;
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  if (!s.inv) { console.log(JSON.stringify(r, null, 1), errs); process.exit(1); }
  const r2 = await p.evaluate((def) => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, sh = def, left = () => S.shops[sh].reduce((a, i) => a + i.n, 0), full = left(), id = P.inv[0].id;
    const e = S.ents.find(q => q.def === def); buy(e, 0, 1); const was = left(); ok(was === full - 1, '買了貨沒少');
    S.t += 60; npcSync(); ok(left() === was, '同一天又補貨了');
    // 存讀檔：臨時的人不進檔、讀回來重擺、買走的量記得
    const txt = serialize(); ok(!JSON.parse(txt).ents.some(q => q.def.startsWith('xam_')), '攤販進了存檔'); ok(Object.keys(JSON.parse(txt).shops).filter(k => k.startsWith('xam_')).length <= 12, '存檔裡留了別天的攤子'); ok(loadState(txt), '讀不回存檔'); npcSync();
    ok(S.ents.filter(q => q.def === def).length === 1 && left() === was, '讀檔後攤主或貨不對');
    delete S.shops[sh]; S.xam.sd[sh] = 0; let back = false; for (let i = 0; i < 20 && !back; i++) { S.t += 1440; npcSync(); back = S.ents.some(q => q.def === def && !q.xam.bye); } ok(back && S.xam.sd[sh] === day() && left() > 0, '攤主再來那天沒補貨 ' + JSON.stringify([back, S.xam.sd[sh], day(), xaTier(townHere().id), SHL_TIME.weatherHere(S.t), hour(), xamOut(def)]));
    // 舊存檔：沒有 S.xam
    const o = JSON.parse(serialize()); delete o.xam; ok(loadState(JSON.stringify(o)), '舊存檔讀不進來'); npcSync(); ok(S.ents.some(q => q.xam) && S.xam, '舊存檔沒有市集');
    // 換圖再回來
    gotoMap('guandao', 60, 40); npcSync(); ok(!S.ents.some(q => q.xam && q.def.includes('huiyao')), '灰窯的攤販跟到關道'); gotoMap('wild', 84, 40); TESTO.set(8, 10, 72); ok(TESTO.stands().length === 8, '回到鎮上攤子沒擺回來');
    // 攤子賣一樣：找收吃的那一攤
    const f = TESTO.stands().find(q => SHOPS[q.def].only && SHOPS[q.def].only.includes('bread')); ok(f, '沒有收吃的攤');
    if (f) { P.inv = []; addItem('xam_bing', 3); const g = P.gold; P.x = TESTO.slots[f.xam.i][0]; P.y = TESTO.slots[f.xam.i][1] + 1; ok(sell(f, 0, 1) === '' && P.gold > g && countItem('xam_bing') === 2, '賣不掉燒餅'); tryMove(0, -1); ok(PANEL && PANEL.e === f, '撞第二攤沒開店'); closePanel(); }
    // 攤主出了事：十天不來
    const v = TESTO.stands()[0], i = v.xam.i; v.dead = 1; for (const h of KILL_HOOKS) if (h.toString().includes('xam')) h(v); S.ents = S.ents.filter(q => q !== v); S.t += 60; npcSync(); ok(!TESTO.stands().some(q => q.xam.i === i) && OB[K(...TESTO.slots[i])] === O.XAM_RACK, '死了的攤主又來了');
    return fail;
  }, info.e);
  F.push(...r2);
  console.log(JSON.stringify(r, null, 1)); console.log('ERRS', JSON.stringify(errs));
  if (F.length || errs.length) process.exit(1);
  console.log('market ok'); await b.close();
})();
