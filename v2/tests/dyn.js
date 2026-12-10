// V2-CB：動態地點（生成每一類、擺上地圖不擋路、清營、市集時段、遺跡進出、到期收掉格子復原、上限與冷卻、傳聞）、路上的事六種、存讀檔。
// 用法：node v2/tests/dyn.js [截圖資料夾]
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const at = (d, h) => { S.t = (d - 1) * 1440 + h * 60; };
    const far = () => { P.x = 84; P.y = 40; };   // 鎮裡，離每個空位都遠
    const L = (s) => DY_SLOTS[s.slot];
    const kill = (e) => killEnt(e, P);
    // 從南門外走得到的格子數（不管人）
    const reach = () => { const seen = new Uint8Array(MW * MH), q = [K(84, 46)]; seen[q[0]] = 1; let n = 0;
      while (q.length) { const k = q.pop(); n++; const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && passable(nx, ny)) { seen[nk] = 1; q.push(nk); } } }
      return { n, seen }; };

    // ---- 每個空位、每種能放的類型：不壓路、採集點、水、窩、鎮；放上去不截斷別處（走得到的格子只少了被擋住的那幾格），擋路的物件旁邊走得到 ----
    const lairK = new Set(LAIRS.map(l => K(l.x, l.y))), base = reach(); out.base = base.n;
    DY_SLOTS.forEach((Ls, i) => {
      for (const kind of Ls.k.concat(['ruin'])) {
        const cells = DY_TPL[kind].map(([dx, dy, o, v]) => [K(Ls.x + dx, Ls.y + dy), O[o]]);
        for (const [k] of cells) { const x = k % MW, y = (k / MW) | 0; ok(!ROAD[k] && !NODE_AT[k] && GR[k] !== G.WATER && !lairK.has(k) && ZN[k] < 0 && !inTown(x, y), `空位 ${i} 的${kind}壓到路、採集點、水、窩或鎮 (${x},${y})`); }
        const old = cells.map(([k]) => OB[k]); for (const [k, o] of cells) OB[k] = o;
        const r2 = reach(), blocked = cells.filter(([k, o]) => ODEF[o].b && base.seen[k]).length;
        ok(r2.n >= base.n - blocked, `空位 ${i} 的${kind}擋住了路（少了 ${base.n - r2.n - blocked} 格）`);
        for (const [k, o] of cells) if (ODEF[o].b && o !== O.WIDE) ok(DIRS.some(([dx, dy]) => r2.seen[k + dx + dy * MW]), `空位 ${i} 的${kind}有物件走不到旁邊`);
        cells.forEach(([k], j) => { OB[k] = old[j]; });
      }
    });

    // ---- 強制生成每一類：地圖上有東西、格子記得原本的樣子 ----
    at(3, 9); far();
    const before = {}; DY_SLOTS.forEach((Ls, i) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) before[K(Ls.x + dx, Ls.y + dy)] = OB[K(Ls.x + dx, Ls.y + dy)]; });
    const got = {};
    for (const k of ['camp', 'den', 'fair', 'relic', 'ruin', 'altar']) got[k] = dynSpawn(k, k === 'camp' ? { goods: 1, big: 0 } : {});
    dynSync();
    for (const k in got) {
      ok(got[k], `生不出${k}`); if (!got[k]) continue;
      const s = got[k], Ls = L(s);
      ok(DY_TPL[k].every(([dx, dy, o]) => OB[K(Ls.x + dx, Ls.y + dy)] === O[o]), `${k}的擺設沒放上地圖`);
    }
    out.slots = Object.fromEntries(Object.entries(got).map(([k, s]) => [k, s && [L(s).x, L(s).y]]));
    ok(S.ents.filter(e => e.site === got.camp.id).length === 2 && S.ents.filter(e => e.site === got.den.id).length >= 1, '營、巢沒有人');
    ok(LIGHTS.some(l => l.dyn && l.x === L(got.camp).x), '營火沒有光');
    ok(S.quests.some(q => q.site === got.ruin.id && q.reward === 20), '廢墟沒貼收拾單');
    { const rq = S.quests.find(q => q.site === got.ruin.id); ok(questWhere(rq) === rq.where && rq.where !== '亂葬古窯', '廢墟委託的地點寫錯'); }
    ok(objHint(K(L(got.relic).x, L(got.relic).y)).act === '下去看看', '遺跡洞口沒有說明');

    // ---- 市集只在 07–17 開 ----
    const fe = () => S.ents.find(e => e.def === 'dyfair' + got.fair.slot);
    at(3, 10); dynSync(); ok(fe() && canTrade(fe()) === '', '市集白天沒人或不能買賣 ' + (fe() && canTrade(fe())));
    ok(S.shops['dyfair' + got.fair.slot].length === 6, '市集的貨不是六樣');
    at(3, 18); dynSync(); ok(!fe(), '市集晚上還開著');
    at(3, 6); dynSync(); ok(!fe(), '市集清晨就開了');
    at(3, 6); S.t += 50; dynSync(); passTime(20, { safe: 1 }); ok(fe(), '市集七點沒在時間跳過去的當下開（要每小時同步）');
    at(3, 9); dynSync();

    // ---- 清營：中善、好感、箱裡的天星貨帶記号；剿匪單 ----
    const camp = got.camp; camp.born = day() - 3; dyPost(camp); const cq = S.quests.find(q => q.site === camp.id); questTake(Object.assign(cq, {})); if (cq.status !== 'active') cq.status = 'active';
    const k0 = P.karma, fv0 = fvState().v;
    for (const e of S.ents.filter(e => e.site === camp.id)) kill(e);
    ok(camp.st === 'cleared' && P.karma > k0, '清營不算善行 ' + camp.st + ' ' + P.karma);
    ok(fvState().v > fv0, '清營沒加地方好感');
    ok(cq.status === 'done', '剿匪單沒達成');
    const ck = K(L(camp).x - 2, L(camp).y + 1), box = S.cont[ck];
    ok(box && box.items.some(it => it.st === 'star'), '營箱裡沒有帶天星記號的貨');
    out.box = box && box.items;

    // ---- 遺跡：進得去、下得去、出得來 ----
    const rel = got.relic; addItem('lantern', 1);
    dyEnter(rel); ok(mapId() === 'dynd1' && !outdoors(), '進不去遺跡');
    out.dun1 = S.ents.filter(e => e.dun).map(e => e.mon);
    ok(S.ents.some(e => e.dun), '遺跡第一層沒有怪');
    const F1 = dyLayout(1); ok(OB[K(...cellXY(F1.down))] === O.DYDN && OB[K(...cellXY(F1.up))] === O.DYUP, '遺跡第一層沒有上下樓梯');
    gotoMap('dynd2', ...cellXY(dyLayout(2).up)); ok(S.ents.some(e => e.mon === 'corpse_king'), '遺跡第二層沒有王');
    renderGround(); dunSee(); for (let i = 0; i < 3; i++) npcTurn(S.ents.find(e => e.dun && !e.dead));
    gotoMap('dynd1', ...cellXY(F1.down));
    dunRecall(); ok(onWild() && P.x === L(rel).x && P.y === L(rel).y + 1, '從遺跡出不來或出來的位置不對');
    ok(OB[K(L(rel).x, L(rel).y)] === O.DHOLE || (dynSync(), OB[K(L(rel).x, L(rel).y)] === O.DHOLE), '出來後洞口不見了');
    dyEnter(rel); const again = S.ents.filter(e => e.dun).length; dyOut(); ok(again > 0 && onWild(), '第二次進遺跡不對');
    // 廢墟：地窖一層、翻找、收屍
    dyEnter(got.ruin); ok(mapId() === 'dynd1' && !OB.includes(O.DYDN), '廢墟地窖不是一層'); dyOut(); dynSync();
    const beam = K(L(got.ruin).x - 2, L(got.ruin).y - 1); ACT_AT = null; P.x = L(got.ruin).x - 2; P.y = L(got.ruin).y; interactObj(L(got.ruin).x - 2, L(got.ruin).y - 1);
    ok(HEAD && HEAD.opts.length === 2, '廢墟的樑柱沒有選單'); HEAD.opts[1].fn(); ok(got.ruin.buried, '收屍沒做成'); headClose();
    // 野壇
    addItem('incense', 3); P.x = L(got.altar).x; P.y = L(got.altar).y + 1; const kk = P.karma; interactObj(L(got.altar).x, L(got.altar).y); HEAD.opts[0].fn();
    ok(got.altar.help && countItem('incense') === 1 && P.karma >= kk, '野壇幫忙不對');

    // ---- 發現：走近跳一行字、小地圖與大地圖畫記號 ----
    const den = got.den; den.known = 0; P.x = L(den).x; P.y = L(den).y + 5; dySee();
    ok(den.known === 2 && S.log.some(l => l.t.includes('你看見了') && l.t.includes('獸巢')), '走近獸巢沒發現');

    // ---- 到期：消失、格子復原、冷卻 ----
    far(); den.until = day() - 1; dynDawn(); dynSync();
    ok(!S.dyn.sites.includes(den), '到期的獸巢沒收掉');
    const Ld = L(den); let same = true; for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (OB[K(Ld.x + dx, Ld.y + dy)] !== before[K(Ld.x + dx, Ld.y + dy)]) same = false;
    ok(same, '收掉後格子沒復原');
    ok(!S.ents.some(e => e.site === den.id && !e.dead), '收掉後巢裡的獸還在');
    ok(!dySlotOk(den.slot, 'den') && S.dyn.slotCd[den.slot] >= day() + 4, '收掉後空位沒有冷卻');

    // ---- 上限：營最多三座、同區同類一個、全圖八個 ----
    S.dyn.sites.slice().forEach(s => dyRemove(s)); S.dyn.slotCd = {}; S.dyn.baits = [];
    const c = []; for (const bk of DY_BLOCKS) { const s = dynSpawn('camp', { block: bk }); if (s) c.push(s); }
    ok(S.dyn.sites.filter(s => s.kind === 'camp').length === 5 || c.length >= 3, '營生不出來');
    ok(!dyCapOk('camp', 'sj'), '營的上限沒擋 ' + S.dyn.sites.filter(s => s.kind === 'camp').length);
    S.dyn.sites.slice().forEach(s => dyRemove(s)); S.dyn.slotCd = {};
    dynSpawn('den', { block: 'yj' }); ok(!dyCapOk('den', 'yj'), '同區同類沒擋');
    for (let i = 0; i < 20; i++) { const kd = ['camp', 'den', 'relic'][i % 3]; if (dyCapOk(kd, DY_BLOCKS[i % 5])) dynSpawn(kd, { block: DY_BLOCKS[i % 5] }); }
    out.capN = S.dyn.sites.length; ok(S.dyn.sites.length <= 8, '超過全圖八個');
    // 每天擲骰：開關關掉就不生
    S.dyn.sites.slice().forEach(s => dyRemove(s)); S.dyn.slotCd = {};
    DYN_ON = false; for (let d = 0; d < 30; d++) { S.t += 1440; dynDawn(); } ok(!S.dyn.sites.length && !S.dyn.ev.length, '關掉生成還是生了');
    DYN_ON = true; const ids = new Set(); for (let d = 0; d < 60; d++) { S.t += 1440; dynDawn(); for (const s of S.dyn.sites) ids.add(s.id + s.kind); } const born = ids.size;
    out.born60 = born; out.sites60 = S.dyn.sites.map(s => s.kind).join(','); ok(born > 0, '六十天一個都沒生');
    for (const ev of S.dyn.ev.slice()) dyEvEnd(ev); S.dyn.sites.slice().forEach(s => dyRemove(s)); S.dyn.slotCd = {};

    // ---- 傳聞：對得上地點；營的傳聞兩成是餌 ----
    const rc = dynSpawn('camp', { block: 'yj' }), rr = dynSpawn('relic', { block: 'fz' });
    let hits = 0; for (let i = 0; i < 400; i++) { const x = rumorNew(); if (x && x.kind === 'dyn') { hits++; ok(DY_SLOTS.some(Ls => x.text.includes(Ls.n)), '傳聞沒提到地方'); } rc.known = 0; rr.known = 0; }
    out.rumorHits = hits; ok(hits > 10, '傳聞幾乎聽不到動態地點');
    ok(S.dyn.baits.length > 0, '四百次都沒有餌');
    const bait = S.dyn.baits[0], bL = DY_SLOTS[bait.slot]; P.x = bL.x; P.y = bL.y + 3; const n0 = S.ents.length; mapStepped();
    ok(S.ents.length === n0 + 2 && S.ents.slice(-2).every(e => e.mon === 'bandit' && e.aw), '餌沒有埋伏'); S.ents = S.ents.filter(e => !String(e.id).startsWith('dybait'));
    closePanel(); headClose();
    // 大地圖：聽說過的虛圈、去過的實點
    rc.known = 1; rr.known = 2; mapPanel(); ok(!!document.querySelector('.bigmap'), '大地圖打不開'); closePanel();

    // ---- 路上的事六種 ----
    far(); at(day(), 9);
    // 先回鎮裡再放：dynEvent 只挑離你 10 格以外的路格，官道那段（gd）只有十來格，人還站在上一件事旁邊就全被排掉、回 null
    const ev = (kind) => { far(); const v = dynEvent(kind); ok(v, `放不出${kind}`); if (!v) throw new Error(`放不出${kind}`); const e = dyEvEnt(v); ok(e && ROAD[K(v.x, v.y)] !== undefined, `${kind}的人不在路上`); P.x = e.x; P.y = e.y + 1; if (!passable(P.x, P.y)) P.y = e.y - 1; return [v, e]; };
    const btn = (act) => { HEAD.on[act].call(HEAD); };
    let [v, e] = ev('trader'); UI.interact(e); ok(HEAD && HEAD.e === e && HEAD.rows()[0].some(o => o.act === 'dv_help'), '商隊沒有頭上按鈕');
    for (const f of dyEvFoes(v)) kill(f); dynTick(); ok(v.won, '打跑劫匪沒算數'); UI.interact(e); let g0 = P.gold; btn('dv_thanks'); ok(P.gold === g0 + 20 && !S.dyn.ev.includes(v), '商隊謝禮不對');
    [v, e] = ev('biao'); ok(dyEvFoes(v).length === 3, '鏢車不是三個劫匪'); for (const f of dyEvFoes(v)) kill(f); dynTick(); UI.interact(e); g0 = P.gold; let k1 = P.karma; btn('dv_thanks'); ok(P.gold === g0 + 25 && P.karma > k1, '鏢車謝禮或善行不對');
    [v, e] = ev('herb'); UI.interact(e); btn('dv_go'); ok(e.follow && v.st === 'follow', '藥農沒跟著走');
    { const x0 = e.x, y0 = e.y; outBack(S.t); ok(e.x === x0 && e.y === y0, '回灰窯原後事件裡的人被送走了'); }
    for (let i = 0; i < 4; i++) { P.x = 31 - i; P.y = 57; e.x = P.x + 1; e.y = 57; } const h0 = countItem('herb_zx'); dynTick(); ok(countItem('herb_zx') === h0 + 2 && !S.dyn.ev.includes(v), '藥農送到了沒謝禮');
    [v, e] = ev('faint'); ok(e.down, '路倒的人沒躺著'); addItem('pot_hp', 1); const ph = countItem('pot_hp') + countItem('soup_qh'); UI.interact(e); btn('dv_med'); ok(!S.dyn.ev.includes(v) && countItem('pot_hp') + countItem('soup_qh') === ph - 1 && S.log.some(l => l.t.includes('緩過氣')), '給藥救人不對');
    [v, e] = ev('picker'); for (const f of dyEvFoes(v)) kill(f); dynTick(); UI.interact(e); btn('dv_thanks'); ok(S.dyn.sites.some(s => s.kind === 'relic' && s.b === 'sj' && s.known >= 1), '撿骨人沒說出獸徑的遺跡');
    [v, e] = ev('deserter'); UI.interact(e); btn('dv_seize'); ok(e.follow, '逃兵沒跟著走'); P.x = 84; P.y = 46; e.x = 84; e.y = 47; g0 = P.gold; dynTick(); ok(P.gold === g0 + 10, '逃兵押到南門沒賞錢');
    // 沒人管：傍晚照結局收掉；路倒的人可能死、隔天立墳
    [v, e] = ev('trader'); far(); at(day(), 18); dynTick(); ok(!S.dyn.ev.includes(v) && S.dyn.mods.some(m => m.k === 'fair' && m.v === .5), '沒人管的商隊沒收掉或沒記市集少開');
    at(day(), 9); [v, e] = ev('trader'); far(); at(day(), 17); dynTick(); ok(S.dyn.ev.includes(v), '商隊不到傍晚就收掉了'); S.t = day() * 1440 + 8 * 60; dynTick(); ok(!S.dyn.ev.includes(v), '時間跳過 18:00 沒收掉商隊');
    { const ap = S.ents.find(x => shopOf(x) === 'hy_apoth'), p0 = buyPrice(ap, 'herb_zx'); S.dyn.mods.push({ k: 'price:herb_zx', v: 1.2, until: day() + 2 }); const p1 = buyPrice(ap, 'herb_zx'); S.dyn.mods.pop();
      ok(p1 > p0, `止血草漲價沒接到藥鋪的價：${p0} → ${p1}`); }
    S.dyn.graves.push({ d: day(), why: 'world' }); const gN = S.npc.graves.length; dynDawn(); ok(S.npc.graves.length === gN + 1 && S.npc.graves[gN].cause === 'world', '路倒的人沒立墳');
    // 跟著走的人真的在地圖上跟著
    at(day(), 9); [v, e] = ev('deserter'); UI.interact(e); btn('dv_seize'); P.x = e.x; P.y = e.y; for (const o of S.ents) if (o !== e && isHostile(o)) o.dead = 1;   // 附近有敵人時同伴會先去打（followTurn），這裡只驗跟路
    for (let i = 0; i < 6; i++) { if (passable(P.x + 1, P.y)) P.x++; npcTurn(e); } for (let i = 0; i < 6; i++) npcTurn(e);   // 你停下來等他幾步（路上有東西擋著時他會繞）
    ok(mdist(e, P) <= 2, '跟著走的人沒跟上');

    // ---- 存讀檔後還在 ----
    S.dyn.baits = [];   // 上面的餌佔著空位
    const keep = dynSpawn('camp', { block: 'gd' }) || dynSpawn('camp', { block: 'fz' }); dynSync();
    const snap = JSON.stringify(S.dyn); ok(loadState(serialize()), '讀檔失敗'); dynSync();
    ok(JSON.stringify(S.dyn) === snap && OB[K(L(keep).x, L(keep).y)] === O.DFIRE && S.ents.some(x => x.site === keep.id), '讀檔後動態地點不見了');
    ok(S.ents.some(x => x.ev === v.id && x.follow), '讀檔後跟著走的人不見了');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('OK dyn');
  await b.close();
})();
