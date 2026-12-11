// 第 36 批 VE：崑崙丘・三危的吃的（klx_food.js、art_klx.js、map_sanwei.js 的雪水溪）。
// 每樣食材走一次真的流程拿到（溪邊下竿、打死剝取、走到採集點採）；四道菜在伙房的灶、寮房的茶灶做得出來（伙頭不在借不了）；
// 吃了效果上身（沙棠蜜餞抗紅霧）；圖示不是替代圖；特產在本區便宜、遠處貴。用法：node v2/tests/klx_food.js [--shots]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const SHOTS = process.argv.includes('--shots'), DIR = '/tmp/claude-0/s/256272881378/scratchpad/ve';
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const fail = [];
  const ev = async (fn) => { const r = await p.evaluate(fn); if (Array.isArray(r)) fail.push(...r); return r; };
  const shot = async (n) => { if (!SHOTS) return; fs.mkdirSync(DIR, { recursive: true }); await p.waitForTimeout(250); await p.screenshot({ path: path.join(DIR, n + '.png') }); };
  const RAW = ['klx_wuzun', 'klx_banyu', 'klx_sao', 'klx_tulou', 'klx_bao', 'klx_ao', 'klx_shatang', 'klx_pincao', 'klx_danmu', 'klx_yaer'];
  const DISH = ['r_klx_tang', 'r_klx_mijian', 'r_klx_dun', 'r_klx_paofan'];
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); };
    DYN_ON = false; newGame(); closePanel(); headClose(); window.CHAT_OFF = 1; SHL_TIME._force({ wx: 'clear' }); P.gold = 500;
    window.T = { clear: () => { S.ents = S.ents.filter(e => e.k !== 'mon'); }, keep: () => { P.sat = 50; P.fat = 0; P.hp = maxHp(); P.cold = 0; }, at: (h) => { S.t = Math.floor(S.t / 1440) * 1440 + 1440 + h * 60; } };
    // 1. 釣：三危的雪水溪有魚影，三種魚各自的時辰
    T.at(10); gotoMap('sanwei', 50, 40); T.clear(); FS_C = null;
    const sp = fishSpotsLive(); ok(sp.length >= 2 && sp.length <= 5, '三危溪的魚影數 ' + sp.length);
    const s = sp[0], d = DIRS.find(([dx, dy]) => passable(s.x + dx, s.y + dy) && !fishWaterAt(s.x + dx, s.y + dy)); ok(d, '魚影旁站不了人');
    P.x = s.x + d[0]; P.y = s.y + d[1]; const face = [-d[0], -d[1]];
    const can = (id) => FISH_KINDS[id].ok(fishCtx(s));
    ok(can('klx_wuzun') && can('klx_banyu') && !can('klx_sao'), '白天晴天：霧鱒、石斑上鉤，鰠魚不上');
    T.at(23); ok(can('klx_sao') && !can('klx_banyu'), '夜裡：鰠魚上鉤、石斑不上'); T.at(10);
    gotoMap('wild', 50, 40); ok(!can('klx_wuzun') && !can('klx_sao'), '灰窯原也釣得到三危的魚'); gotoMap('sanwei', P.x, P.y); P.x = s.x + d[0]; P.y = s.y + d[1]; T.clear();
    addItem('rod_bamboo', 1); addItem('worm', 6);
    for (const id of ['klx_wuzun', 'klx_banyu']) { window.FISH_FORCE = { bite: 1, id }; tryMove(face[0], face[1]); ok(countItem(id) === 1, '溪邊釣不上 ' + id); }
    window.FISH_FORCE = { bite: 1, id: 'klx_sao', acts: ['rest', 'rest', 'rest', 'rest', 'rest', 'rest'] }; tryMove(face[0], face[1]);
    ok(PANEL && PANEL.F && PANEL.F.id === 'klx_sao', '鰠魚不用拉竿');
    for (let i = 0; i < 8 && PANEL && PANEL.F && !PANEL.F.end; i++) fishTurn(PANEL, 'reel'); ok(countItem('klx_sao') === 1, '鰠魚拉不上來：' + (PANEL && PANEL.F && PANEL.F.end));
    closePanel(); window.FISH_FORCE = null;
    // 2. 打、剝：土螻、雪豹、披蓑獸剝下來是本地的肉
    addItem('hunt_knife', 1);
    for (const [mp, foe, meat] of [['kunlun', 'kl_tulou', 'klx_tulou'], ['sanwei', 'sw3_bao', 'klx_bao'], ['sanwei', 'sw3_ao', 'klx_ao']]) {
      gotoMap(mp, mp === 'kunlun' ? 104 : 40, mp === 'kunlun' ? 44 : 36); T.clear(); T.keep();   // 離獸窩遠一點：血腥味引來的會打斷剝皮
      const e = spawnFoe(foe, P.x + 2, P.y); placeNear(e, P.x + 2, P.y); killEnt(e, P); P.x = e.x - 1; P.y = e.y; if (!passable(P.x, P.y)) { P.x = e.x; P.y = e.y - 1; }
      const got = () => countItem(meat) + S.gitems.filter(g => g.id === meat).reduce((t, g) => t + g.n, 0);   // 拿不動的留在地上
      S.ents = S.ents.filter(x => x === e || x.k !== 'mon' || x.dead);   // 旁邊的活獸會打斷剝皮
      const n0 = got(), m0 = countItem('meat'); for (let i = 0; i < 5 && got() === n0; i++) { if (!isCorpse(e)) break; skinAt(e); }
      ok(got() > n0 && countItem('meat') === m0, foe + ' 剝下來不是 ' + meat + '：' + S.log.slice(-2).map(l => l.t));
    }
    ok(FOE[klxMist('kl_tulou')].meatId === 'klx_tulou', '霧裡的土螻剝下來不是土螻肉');
    // 3. 採：走到採集點，跑一次採集
    const pick = (mp, o, id) => {
      if (mapId() !== mp) gotoMap(mp, 50, 40); T.clear();
      let k = null; for (let i = 0; i < 12 && k === null; i++) { const ks = Object.keys(NODE_AT).filter(q => NODE_AT[q].o === o && nodeShown(+q) && !nodePicked(+q)); if (ks.length) k = +ks[0]; else T.at(10); }
      ok(k !== null, mp + ' 沒有 ' + id + ' 的採集點'); if (k === null) return;
      const x = k % MW, y = (k / MW) | 0, dd = DIRS.find(([dx, dy]) => passable(x + dx, y + dy)); ok(dd, id + ' 的採集點四面都站不了人'); if (!dd) return;
      P.x = x + dd[0]; P.y = y + dd[1]; T.keep(); const n0 = countItem(id); gatherAt(k); ok(countItem(id) > n0, '採不到 ' + id);
    };
    pick('kunlun', O.GN_KLX_SHATANG, 'klx_shatang'); pick('kunlun', O.GN_KLX_PINCAO, 'klx_pincao'); pick('kunlun', O.GN_KLX_DANMU, 'klx_danmu'); pick('sanwei', O.GN_KLX_YAER, 'klx_yaer');
    return f;
  });
  await p.evaluate(() => { closePanel(); invPanel(); });
  await shot('food_bag');
  // 4. 下廚：伙房的灶（詹雲帆在）、寮房的茶灶（老岑在）
  await ev(() => {
    const f = [], ok = (c, m) => { if (!c) f.push(m); }; closePanel();
    const RECIPE = { r_klx_tang: { klx_tulou: 1, klx_pincao: 1 }, r_klx_mijian: { klx_shatang: 2, sw3_honey: 1 }, r_klx_dun: { klx_bao: 1, klx_yaer: 1 }, r_klx_paofan: { kl_ration: 1, sw3_tea: 1 } };
    const stock = () => { addItem('klx_tulou', 2); addItem('klx_pincao', 2); addItem('klx_shatang', 4); addItem('sw3_honey', 2); addItem('klx_bao', 2); addItem('klx_yaer', 2); addItem('kl_ration', 2); addItem('sw3_tea', 2); };
    const cook = (pl, id) => { const c = craftNew('peng', pl); c.input = Object.assign({}, RECIPE[id]); c.lead = 'none'; c.method = 'zhu'; const plan = craftPlan(c); return { c, plan }; };
    for (const [mp, pl, sx, sy, who] of [['kunlun', 'klx_mess', 70, 33, 'kl_cook'], ['sanwei', 'klx_tea', 24, 24, 'sw3_cook']]) {
      T.at(10); gotoMap(mp, sx, sy + 1); T.clear(); npcSync(); const k = S.ents.find(e => e.def === who);
      k.x = DEF[who].pos[0]; k.y = DEF[who].pos[1]; k.st = 'n'; P.x = sx; P.y = sy + 1; if (!passable(P.x, P.y)) P.y = sy - 1; stock();
      closePanel(); ok(craftObj(sx, sy, OB[K(sx, sy)]) && PANEL, mp + ' 撞灶沒開烹食'); closePanel();
      { const h = objHint(K(sx, sy)); ok(h && h.act === '烹食' && !h.need, mp + ' 灶的提示不是烹食：' + JSON.stringify(h)); }
      for (const id of Object.keys(RECIPE)) {
        const { c, plan } = cook(pl, id); ok(plan.out === id && !plan.why.length && !plan.fee, `${mp} 做不出 ${id}：${plan.out} ${plan.why}`);
        const n0 = countItem(id); T.keep(); craftMake(c); ok(countItem(id) > n0, `${mp} ${id} 沒做出來`);
      }
      ok(learned().includes('r_klx_tang'), '做過一次沒記進食單');
      k.x = 1; k.y = 1; const { plan } = cook(pl, 'r_klx_tang'); ok(plan.why.length, mp + ' 伙頭不在也借得到灶');
      k.x = DEF[who].pos[0]; k.y = DEF[who].pos[1];
    }
    ok(countItem('r_klx_mijian') >= 4, '沙棠蜜餞一次不是兩份');
    // 5. 吃了：效果上身
    const eat = (id) => { T.keep(); P.sat = 20; P.fat = 60; P.cold = 50; const s0 = [P.sat, P.fat, P.cold]; useItem(P.inv.findIndex(i => i.id === id)); return [P.sat - s0[0], P.fat - s0[1], P.cold - s0[2]]; };
    let r = eat('r_klx_tang'); ok(r[0] > 40 && r[1] <= -25, '土螻湯沒解乏 ' + r);
    r = eat('r_klx_dun'); ok(r[0] > 40 && r[2] <= -30, '崖耳燉雪豹沒禦寒 ' + r);
    r = eat('r_klx_paofan'); ok(r[0] > 40 && r[1] < 0, '雪茶泡軍糧不頂飽 ' + r);
    klSt().ward = 0; r = eat('r_klx_mijian'); ok(klSt().ward >= S.t + 100, '沙棠蜜餞沒有抗紅霧');
    gotoMap('kunlun', 72, 30); ok(klMistMul() <= 0.25, '吃了蜜餞紅霧侵蝕沒減 ' + klMistMul());
    r = eat('klx_danmu'); ok(r[0] >= 35, '丹木實不頂飽');
    // 6. 店、特產、價差、去處
    ok(SHOPS.kl_mess.stock.some(q => q[0] === 'r_klx_paofan') && SHOPS.sw3_mess.stock.some(q => q[0] === 'r_klx_dun') && SHOPS.sw3_honeyshop.stock.some(q => q[0] === 'r_klx_mijian'), '本地的店沒賣菜');
    restock(); ok(!S.shops.kl_mess.some(q => q.id === 'r_klx_tang'), '心事沒了伙房就賣土螻湯');
    const home = farMult('klx_shatang'); gotoMap('xishan' in MAPS ? 'xishan' : 'wild', 50, 40); const far = farMult('klx_shatang');
    ok(home < 1 && far > 1, `沙棠果的價差沒算：本地 ${home}、西山 ${far}`);
    for (const id of ['klx_shatang', 'klx_danmu', 'klx_tulou', 'klx_sao', 'klx_yaer', 'klx_banyu']) ok(specHome(id) === 'kunlun', id + ' 沒登記成崑崙特產');
    const uses = (id) => CK.peng.recipes.filter(R => R.items && R.items[id] || (R.anyOf || []).some(g => g.includes(id))).length + Object.values(HEART).filter(H => { for (let h = H; h; h = h.next) if (h.want.give === id) return true; return false; }).length + (specHome(id) ? 1 : 0) + (FISH_KINDS[id] ? 1 : 0) + (ITEMS[id].sat ? 1 : 0);
    for (const id of ['klx_wuzun', 'klx_banyu', 'klx_sao', 'klx_tulou', 'klx_bao', 'klx_ao', 'klx_shatang', 'klx_pincao', 'klx_danmu', 'klx_yaer']) ok(uses(id) >= 2, id + ' 去處不到兩個');
    // 7. 圖示：16×16 自己畫的、8×8 不是空的
    const opaque = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n; };
    const ids = ['klx_wuzun', 'klx_banyu', 'klx_sao', 'klx_tulou', 'klx_bao', 'klx_ao', 'klx_shatang', 'klx_pincao', 'klx_danmu', 'klx_yaer', 'r_klx_tang', 'r_klx_mijian', 'r_klx_dun', 'r_klx_paofan'];
    const pics = new Set();
    for (const id of ids) { ok(ICON_FIX[id] && ITEMS[id] && ITEMS[id].ic && ITEMS[id].desc, id + ' 沒有自己的圖示或說明'); const c = itemIcon16(id); ok(c.width === 16 && opaque(c) >= 8, id + ' 16×16 是空的'); ok(opaque(itemIcon(id)) >= 8, id + ' 8×8 是空的'); pics.add(c.toDataURL()); }
    ok(pics.size === ids.length, '有兩樣的圖示一樣');
    ok(['klx_wuzun', 'klx_banyu', 'klx_sao'].every(id => CK_FISH.includes(id) && SICK_RAW[id] && FISH_SELL.has(id)) && ['klx_tulou', 'klx_bao', 'klx_ao'].every(id => CK_MEAT.includes(id) && SICK_RAW[id]), '魚、肉沒登記魚湯、燉肉、生吃');
    return f;
  });
  // 料理畫面：伙房的灶，土螻湯
  await p.evaluate(() => { closePanel(); T.at(10); gotoMap('kunlun', 70, 34); T.clear(); npcSync(); const k = S.ents.find(e => e.def === 'kl_cook'); k.x = 71; k.y = 34; P.x = 70; P.y = 34; addItem('klx_tulou', 1); addItem('klx_pincao', 1);
    craftObj(70, 33, O.STOVE); const c = PANEL.c; c.input = { klx_tulou: 1, klx_pincao: 1 }; c.lead = 'none'; c.method = 'zhu'; UI.refresh && UI.refresh(); PANEL.render && renderPanel && renderPanel(); });
  await shot('food_cook');
  const bad = fail.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS klx_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
