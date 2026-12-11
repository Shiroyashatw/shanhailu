// 第 36 批 VB：南山北半的吃的。每樣食材拿得到（釣、打、採各走一次）、九道菜在三家客店的灶上做得出來、
// 吃了效果上身（涼石粉退熱、烤灌灌看得穿、日斑魚眼睛亮）、圖示是自己的、特產跨區價有算；羊圈、根床跟著事情變樣
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const RAW = ['nsa_lu', 'nsa_riban', 'nsa_xia', 'nsa_guanrou', 'nsa_shurou', 'nsa_jiaorou', 'nsa_goose', 'nsa_baigao', 'nsa_genroot', 'nsa_huojiao', 'nsa_rzsun'];
    const DISH = ['r_nsa_zuiru', 'r_nsa_yangeng', 'r_nsa_kaoguan', 'r_nsa_menshu', 'r_nsa_liangfen', 'r_nsa_jiaoxia', 'r_nsa_banzun', 'r_nsa_etang', 'r_nsa_jiaokao'];
    const at = (m, x, y, hr) => { gotoMap(m, x, y); S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; headClose(); P.hp = maxHp(); P.fat = 0; P.sat = 60; };
    const url = (id) => itemIcon16(id).toDataURL(); ITEMS.__fb = { n: '', ic: '__none' }; const fb = url('__fb'); delete ITEMS.__fb;
    // 1. 物品、圖示、說明
    const seen = {};
    for (const id of RAW.concat(DISH)) {
      const I = ITEMS[id]; ok(I && I.desc && I.desc.length >= 12, id + ' 沒有物品或說明');
      ok(ICON_FIX[id] && url(id) !== fb, id + ' 沒有自己的 16×16 圖示'); ok(!seen[url(id)], id + ' 跟 ' + seen[url(id)] + ' 同圖'); seen[url(id)] = id;
    }
    for (const id of DISH) ok(ICONS[ITEMS[id].ic] && ICONS[ITEMS[id].ic][0].length === 8, id + ' 沒有 8×8 圖示');
    // 2. 釣：鯥只在青丘夏天、日斑魚只在甘淵晨昏；真的下竿釣一尾日斑魚
    const fits = (m, hr, se) => { at(m, 50, 50, hr); const c = fishCtx({}); c.se = se; return Object.entries(FISH_KINDS).filter(([, d]) => !d.ok || d.ok(c)).map(([id]) => id); };
    ok(fits('qingqiu', 10, 1).includes('nsa_lu') && !fits('qingqiu', 10, 3).includes('nsa_lu') && !fits('ganyuan', 10, 1).includes('nsa_lu'), '鯥的條件不對');
    ok(fits('ganyuan', 6, 1).includes('nsa_riban') && !fits('ganyuan', 12, 1).includes('nsa_riban') && !fits('qingqiu', 6, 1).includes('nsa_riban'), '日斑魚的條件不對');
    ok(!fits('wild', 6, 1).some(id => id.startsWith('nsa_')), '西山釣得到南山的魚');
    at('ganyuan', 50, 50, 6); addItem('rod_bamboo', 1); addItem('worm', 3);
    const sp = fishSpots()[0]; ok(sp, '甘淵沒有釣點');
    if (sp) {
      const st = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => [sp.x + dx, sp.y + dy, -dx, -dy]).find(([x, y]) => passable(x, y));
      S.ents = S.ents.filter(x => x.k !== 'mon' || x.dead);   // 旁邊的活獸會讓人下不了竿
      P.x = st[0]; P.y = st[1]; window.FISH_FORCE = { bite: 1, id: 'nsa_riban' }; const n0 = countItem('nsa_riban'); fishCast(st[2], st[3], 1); window.FISH_FORCE = null;
      ok(countItem('nsa_riban') === n0 + 1, '下竿沒釣到日斑魚');
    }
    // 3. 打：四種獸剝得出自己的肉
    for (const [mon, id] of [['qq2_guan', 'nsa_guanrou'], ['yzu_rat', 'nsa_shurou'], ['gy2_jiao', 'nsa_jiaorou'], ['gy2_diao', 'nsa_goose']]) {
      const got = {}; for (let i = 0; i < 12; i++) beastLoot(FOE[mon], (k, n) => { if (n) got[k] = (got[k] || 0) + n; });
      ok(got[id] > 0 && !got.meat, mon + ' 剝不出' + ITEMS[id].n + ' ' + JSON.stringify(got));
    }
    // 4. 採：每張圖找到採集點，真的採一次
    for (const [m, o, id] of [['qingqiu', O.NSA_GN_BAIGAO, 'nsa_baigao'], ['yanzhou', O.NSA_GN_ROOT, 'nsa_genroot'], ['yanzhou', O.NSA_GN_JIAO, 'nsa_huojiao'], ['yanzhou', O.NSA_GN_XIA, 'nsa_xia'], ['ganyuan', O.NSA_GN_SUN, 'nsa_rzsun'], ['ganyuan', O.NSA_GN_BAIGAO, 'nsa_baigao']]) {
      at(m, 50, 50, 10); S.t = Math.floor(S.t / (1440 * 90)) * 1440 * 90 + 1440 * 5 + 600;   // 春天，採集點都長著
      const ks = Object.keys(NODE_AT).map(Number).filter(k => NODE_AT[k].o === o && nodeShown(k));
      ok(ks.length >= 1 && OBJSPR[o], m + ' 沒有' + ITEMS[id].n + '的採集點或沒有畫');
      if (!ks.length) continue; const n0 = countItem(id); doGather(ks[0], 1); ok(countItem(id) > n0, m + ' 採不到' + ITEMS[id].n);
    }
    // 5. 做菜：三家客店的灶，照方子做
    const stoveOf = (m) => { for (let k = 0; k < OB.length; k++) if (OB[k] === O.STOVE && BLD[ZN[k]] && NSA_STOVE[BLD[ZN[k]].id]) return [k % MW, (k / MW) | 0, NSA_STOVE[BLD[ZN[k]].id]]; };
    const keeper = (sh) => { const d = Object.values(DEF).find(q => q.shop === sh), e = S.ents.find(q => q.def === d.id); if (e) { e.x = P.x + 1; e.y = P.y; e.st = 'n'; e.ko = 0; } };
    const cook = (place, input, method) => { const c = craftNew('peng', place); c.input = input; c.method = method; c.lead = c.lead || 'none'; const pl = craftPlan(c); return { pl, c }; };
    const PLAN = {
      qingqiu: [['r_nsa_zuiru', { qq2_ru: 1, qq2_wine: 1 }, 'zhu'], ['r_nsa_yangeng', { qq2_fruit: 2, nsa_baigao: 1 }, 'zhu'], ['r_nsa_kaoguan', { nsa_guanrou: 1, qq2_leaf: 1 }, 'kao']],
      yanzhou: [['r_nsa_menshu', { nsa_shurou: 1, nsa_genroot: 1 }, 'kao'], ['r_nsa_liangfen', { nsa_genroot: 2 }, 'zhu'], ['r_nsa_jiaoxia', { nsa_xia: 2, nsa_huojiao: 1 }, 'kao']],
      ganyuan: [['r_nsa_banzun', { nsa_riban: 1, nsa_rzsun: 1 }, 'zhu'], ['r_nsa_etang', { nsa_goose: 1, nsa_baigao: 1 }, 'zhu'], ['r_nsa_jiaokao', { nsa_jiaorou: 1, nsa_huojiao: 1 }, 'kao']]
    };
    for (const m in PLAN) {
      at(m, 50, 50, 10); const sv = stoveOf(m); ok(sv, m + ' 客店沒有灶'); if (!sv) continue;
      P.x = sv[0]; P.y = sv[1] + 1; keeper(sv[2]); P.gold = 500;
      ok(craftSkAt(sv[0], sv[1], O.STOVE) === 'peng', m + ' 客店的灶不能烹食');
      const st = craftStation({ sk: 'peng', place: sv[2], method: 'zhu' }); ok(st.name.includes('的灶') && !st.why, m + ' 灶借不了：' + st.name + ' ' + st.why);
      for (const [id, input, method] of PLAN[m]) {
        for (const k in input) addItem(k, input[k]);
        const x = cook(sv[2], input, method); ok(x.pl.out === id && !x.pl.why.length, m + ' ' + id + ' 做不出來：' + x.pl.out + ' ' + x.pl.why);
        const n0 = countItem(id); P.hp = maxHp(); P.fat = 0; craftMake(x.c); ok(countItem(id) > n0, m + ' ' + id + ' 沒有進背包');
        ok(SHOPS[sv[2]].stock.some(r => r[0] === id) || Object.values(SHOPS).some(S0 => S0.stock && S0.stock.some(r => r[0] === id)) || ['r_nsa_kaoguan', 'r_nsa_jiaokao'].includes(id), id + ' 本地沒有店賣');
      }
    }
    // 6. 吃了效果上身
    const eat = (id) => { addItem(id, 1); useItem(P.inv.findIndex(i => i.id === id)); };
    at('yanzhou', 50, 26, 13); yzuS().heat = 80; eat('r_nsa_liangfen'); ok(yzuS().heat <= 45, '涼石粉沒退熱 ' + yzuS().heat);
    at('qingqiu', 72, 40, 22); for (const it of P.inv.filter(i => i.id === QQ2.see)) takeItems(QQ2.see, it.n || 1); const see0 = qq2See(); eat('r_nsa_kaoguan'); ok(!see0 && qq2See(), '烤灌灌吃了看不穿');
    at('ganyuan', 50, 50, 8); P.gy2Sun = 0; const h0 = hitChance(); eat('r_nsa_banzun'); ok(P.gy2Sun > S.t, '日照筍燜日斑魚沒加命中');
    P.sat = 20; const s0 = P.sat; eat('r_nsa_etang'); ok(P.sat > s0, '鵝湯不頂飽');
    ok(SICK_MED.r_nsa_zuiru && SICK_MED.r_nsa_liangfen && SICK_MED.r_nsa_etang, '菜沒接上治病');
    // 7. 特產：本區登記、到西山賣得貴
    const spec = MAPS.qingqiu.spec.concat(MAPS.yanzhou.spec, MAPS.ganyuan.spec);
    for (const id of ['nsa_lu', 'nsa_riban', 'nsa_xia', 'nsa_guanrou', 'nsa_shurou', 'nsa_jiaorou', 'nsa_goose', 'nsa_genroot', 'nsa_huojiao', 'nsa_rzsun', 'nsa_baigao']) {
      ok(spec.includes(id), id + ' 沒登記特產'); ok(specHome(id) === 'nanshan', id + ' 特產的大區不對');
    }
    at('qingqiu', 50, 50, 10); const mh = farMult('nsa_lu'); gotoMap('wild', 50, 50); const mx = farMult('nsa_lu'); ok(mx > mh, '鯥帶到西山沒賣得貴 ' + [mh, mx]);
    // 8. 羊圈、根床：事情過後看得出來
    const vars = (o) => { const a = []; for (let k = 0; k < OB.length; k++) if (OB[k] === o) a.push(OVAR[k] | 0); return a; };
    window.REVT_FORCE = null; nsaS().ro = {}; at('qingqiu', 72, 40, 10); festSync();
    const pen0 = vars(O.NSA_PEN).reduce((s, v) => s + v, 0); ok(vars(O.NSA_PEN).length === 3 && pen0 === 5, '平常的羊圈不是五頭 ' + vars(O.NSA_PEN));
    window.NSA_FORCE = { after: { id: 'nsa_fox', start: day() - 3, end: day() - 1 } }; nsaS().ro = {}; festSync();
    ok(vars(O.NSA_PEN).reduce((s, v) => s + v, 0) === 3, '狐火沒守住，羊圈沒少兩頭 ' + vars(O.NSA_PEN));
    window.NSA_FORCE = {}; nsaS().ro = {}; at('yanzhou', 50, 26, 10); festSync();
    ok(vars(O.NSA_ROOTBED).length === 4 && vars(O.NSA_ROOTBED).every(v => v === 0), '基山村的根床不對 ' + vars(O.NSA_ROOTBED));
    window.NSA_FORCE = { after: { id: 'nsa_volc', start: day() - 3, end: day() - 1 }, volc: false }; nsaS().ro = {}; festSync();
    ok(vars(O.NSA_ROOTBED).every(v => v === 1) && vars(O.NSA_ASHPILE).length > 0, '火山噴了根床沒埋 ' + vars(O.NSA_ROOTBED));
    window.NSA_FORCE = {}; nsaS().ro = {};
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS nsa_food'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
