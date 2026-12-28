// V2-IC 鎮西北郊：進圖、南緣路口（鎮西城還沒有時說路還沒通）、動線（人站的格子、攤、鍋、遺骸、營碑、關門都走得到）、
// 村民白天下田傍晚回屋、孩童保護、兩個攤的貨與價（粗鹽 3 兩）、借宿 5 兩、幫忙熬鹽（跑條、工錢、一天一次）、
// 劫道口伏擊（XIBEI_FORCE 固定擲骰；嘍囉從瞭望台衝下來；巡路的兵在附近不伏擊）、遺骸翻找與營碑的見聞、守關兵問北邊、
// 路上的事（窮奇嘍囉攔路、瘴蟾）、敵人代號的退路、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, d) => { S.t = (d === undefined ? Math.floor(S.t / 1440) : d) * 1440 + hour * 60; SHL_TIME._force({ wx: 'clear' }); };
    const who = (id) => S.ents.find(e => e.def === id && !e.dead);
    const rest = () => { P.fat = 0; P.sat = 100; P.thirst = 0; P.hp = maxHp(); };
    rest(); at(9, 2); P.gold = 500;

    // 1. 進圖：人、攤都在；南緣路口在，鎮西城還沒有時說路還沒通
    gotoMap('xibei', 56, 78);
    ok(mapId() === 'xibei' && XB_NPCS.every(d => who(d.id)), '鎮西北郊的人不齊：' + XB_NPCS.filter(d => !who(d.id)).map(d => d.id));
    ok(OB[K(56, MH - 1)] === O.EXIT, '南緣沒有路口');
    if (typeof MAPS.zhenxi !== 'object') {
      const h = objHint(K(56, MH - 1)); ok(h && h.st === '路還沒通' && h.off, '鎮西城還沒有，路口卻沒說路還沒通');
      ACT_AT = [56, MH - 1]; exitAsk(56, MH - 1); ACT_AT = null; ok(mapId() === 'xibei', '路還沒通卻走掉了');
    } else ok(MAPS.xibei.exits.some(e => e.to === 'zhenxi' && e.x === 56 && e.y === MH - 1), '有鎮西城了，出口卻不通');   // 西緣另有往崑崙丘的山徑（map_kunlun.js）、北口關另有往單狐的出口（map_danhu.js）
    ok(regionName(76, 62).includes('枯柳村') && regionName(30, 40).includes('鹽井村') && regionName(56, 18).includes('北坡劫道口') && regionName(94, 18).includes('遠征軍舊營') && regionName(56, 6).includes('北口關'), '地名不對');

    ok(S.ents.some(e => e.lair !== undefined && e.mon === xbFoe('toad')), '蟾跡沒有瘴蟾');

    // 2. 動線：人站的格子、攤、鍋、遺骸、營碑、關門前都走得到
    const W = { k: 'npc' }, from = XB_ENTRY;
    const lost = XB_NPCS.flatMap(d => [d.pos, d.bed].concat(d.sched.map(s => [s[1], s[2]])).filter(q => q && !findPath(W, from[0], from[1], q[0], q[1], 40000)).map(q => d.id + '@' + q));
    ok(!lost.length, '人站的格子走不到：' + lost.join(' '));
    const near = (x, y) => DIRS.some(([dx, dy]) => findPath(null, from[0], from[1], x + dx, y + dy, 40000));
    const objs = []; for (let k = 0; k < MW * MH; k++) if ([O.XB_STALL, O.XB_PAN, O.XB_REMAINS, O.XB_STELE, O.XB_GATE, O.XB_WELLFRAME, O.TRACK].includes(OB[k])) objs.push(k);
    const unreach = objs.filter(k => !near(k % MW, (k / MW) | 0)).map(k => ODEF[OB[k]].n + '@' + (k % MW) + ',' + ((k / MW) | 0));
    ok(objs.length >= 20 && !unreach.length, '物件走不到：' + unreach.join(' '));
    // 嘍囉從瞭望台下衝得到路上
    ok(XB_AMB_AT.every(([x, y]) => findPath({ k: 'mon' }, x, y, 57, 20, 40000)), '瞭望台下走不到路上');

    // 3. 村民白天下田、晚上回屋；孩子照孩童保護
    at(10); outBack(S.t);
    out.field = ['xb_f1', 'xb_f2', 'xb_f3'].map(id => [who(id).x, who(id).y]);
    // 下田的作息是「田邊三格內」，人可能剛好站在田埂上：三格內有龜裂的田就算
    const inField = (x, y) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) + Math.abs(j) <= 3 && GR[K(x + i, y + j)] === G.XBCRACK) return true; return false; };
    ok(out.field.every(([x, y]) => inField(x, y) || x >= 90), '白天村民沒在田裡 ' + JSON.stringify(out.field));
    at(22); outBack(S.t);
    const inHouse = (e) => Object.values(XB_HOUSES).some(([x, y, w, h]) => e.x > x && e.x < x + w - 1 && e.y > y && e.y < y + h - 1);
    out.night = ['xb_f1', 'xb_f2', 'xb_f3', 'xb_kid1', 'xb_kid2', 'xb_salt'].filter(id => !inHouse(who(id)));
    ok(!out.night.length, '晚上沒回屋：' + out.night);
    for (const id of ['xb_kid1', 'xb_kid2']) { const k = who(id); ok(childIs(k), id + ' 不是孩子'); at(10); ok(!talkOpts(k, 0).some(o => o.act === 'crime'), id + ' 頭上有下手'); }

    // 4. 兩個攤：雜糧、乾菜；粗鹽 3 兩（舊版井邊鹽攤）
    at(10); outBack(S.t);
    const gr = who('xb_grain'), sa = who('xb_salt');
    ok(talkOpts(gr, 0).some(o => o.act === 'trade') && talkOpts(sa, 0).some(o => o.act === 'trade'), '攤主沒有買賣');
    ok(['bread', 'food_yan', 'ye_cai'].every(i => S.shops.xb_grain.some(r => r.id === i)), '雜糧攤沒有雜糧乾菜');
    out.salt = buyPrice(sa, 'salt');
    ok(out.salt <= 3, '粗鹽不是全區最低價 ' + out.salt);

    // 5. 借宿 5 兩（通鋪睡到天亮）
    let g0 = P.gold; at(20); outBack(S.t); const wf = who('xb_wife');
    ok(talkOpts(wf, 0).some(o => o.act === 'lodge'), '村婦沒有借宿');
    fzLodge(wf); out.lodge = g0 - P.gold; ok(out.lodge === 5 && hour() >= 5 && hour() <= 8, '借宿不對 ' + out.lodge + ' ' + hour());

    // 6. 幫忙熬鹽：跑條兩個時辰、工錢 6 兩、一天一次；晚上不開工
    rest(); at(9); outBack(S.t); const s0 = who('xb_salt'); P.x = s0.x - 1; P.y = s0.y + 1;
    ok(talkOpts(s0, 0).some(o => o.act === 'xb_boil' && !o.dis), '鹽頭沒有幫忙熬鹽');
    S.ents = S.ents.filter(e => !e.xbEv); g0 = P.gold; const t0 = S.t; xbBoil(s0);   // 先清掉清晨擲到的路上劫匪（會走過來打斷），這裡只驗工本身
    out.boil = { gold: P.gold - g0, mins: S.t - t0 };
    ok(out.boil.gold === XB.boil.pay && out.boil.mins === XB.boil.mins, '熬鹽不對 ' + JSON.stringify(out.boil));
    g0 = P.gold; xbBoil(s0); ok(P.gold === g0 && talkOpts(s0, 0).find(o => o.act === 'xb_boil').dis, '一天熬了兩次');
    at(20, 4); ok(xbBoilWhy(), '晚上還能熬鹽');

    // 7. 劫道口：擲到 0 就伏擊（兩三個嘍囉從瞭望台底下衝下來），擲到 0.9 不伏擊，巡路的兵在附近不伏擊
    const amb = () => S.ents.filter(e => e.xbAmb && !e.dead);
    const walkIn = () => { P.x = 57; P.y = 30; MAPS.xibei.tick({}); P.x = 57; P.y = 20; P._path = null; MAPS.xibei.tick({}); };
    rest(); at(23, 5); outBack(S.t);   // 夜裡巡路的兵睡了
    window.XIBEI_FORCE = 0.9; walkIn(); ok(!amb().length, '擲到 0.9 也伏擊');
    window.XIBEI_FORCE = 0; walkIn();
    const a = amb(); out.amb = a.map(e => [e.mon, e.x, e.y, e.aw]);
    ok(a.length >= 2 && a.length <= 3 && a.every(e => e.aw && e.y <= 19 && e.x >= 61) && a[0].mon === xbFoe('bandit'), '伏擊不對 ' + JSON.stringify(out.amb));
    const d0 = Math.min(...a.map(e => mdist(e, P))); P._away = 0; for (let i = 0; i < 3; i++) for (const e of a) monTurn(e);
    ok(Math.min(...a.map(e => mdist(e, P))) < d0, '嘍囉沒有衝下來');
    S.ents = S.ents.filter(e => !e.xbAmb);
    at(13, 6); outBack(S.t); const pt = who('xb_p1'); pt.x = 56; pt.y = 22; pt.st = 'n';
    walkIn(); ok(!amb().length, '巡路的兵在旁邊還伏擊');
    delete window.XIBEI_FORCE;

    // 8. 遠征軍舊營：營碑記一條見聞；遺骸翻一具給軍牌，翻過就沒了
    S.ents = S.ents.filter(e => e.k !== 'mon');
    const st = Object.keys(CONT_INIT).length >= 0 && [...Array(MW * MH).keys()].find(k => OB[k] === O.XB_STELE);
    ACT_AT = [st % MW, (st / MW) | 0]; ODEF[O.XB_STELE].use(); ACT_AT = null;
    ok((S.codex || []).includes('c_zz_camp'), '看營碑沒記見聞');
    const rk = [...Array(MW * MH).keys()].find(k => OB[k] === O.XB_REMAINS), n0 = countItem('dogtag');
    ok(canGather(rk), '沒翻過的遺骸不閃星');
    P.x = rk % MW; P.y = ((rk / MW) | 0) + 1; ODEF[O.XB_REMAINS].use(rk % MW, (rk / MW) | 0, rk);
    ok(countItem('dogtag') === n0 + 1 && S.xb.ruin[rk] && !canGather(rk), '翻遺骸沒拿到軍牌');
    ODEF[O.XB_REMAINS].use(rk % MW, (rk / MW) | 0, rk); ok(countItem('dogtag') === n0 + 1, '同一具翻了兩次');

    // 9. 北口關：守關兵能問北邊；關門只能看
    const g1 = who('xb_g1'); ok(talkOpts(g1, 0).some(o => o.act === 'xb_north'), '守關兵不能問北邊');
    interactPanel(g1); HEAD.on.xb_north.call(HEAD); ok(HEAD.line.includes('北邊'), '問北邊沒回答'); headClose();
    ok(objHint([...Array(MW * MH).keys()].find(k => OB[k] === O.XB_GATE)).off, '關門不是只能看');

    // 10. 路上的事與獸跡：攔路的是窮奇嘍囉、獸跡是瘴蟾（代號不在時退回劫匪、沼蛭）
    const rob = xbRoadEvent('rob', 40), toad = xbRoadEvent('toad', 44);
    ok(rob.length === 2 && rob.every(e => e.mon === xbFoe('bandit')) && toad.every(e => e.mon === xbFoe('toad')), '路上的事換表不對');
    ok(xbFoe('bandit') === (FOE.zz_bandit ? 'zz_bandit' : 'bandit') && xbFoe('toad') === (FOE.zz_toad ? 'zz_toad' : 'leech'), '敵人代號的退路不對');
    ok(LAIRS.every(l => l.m === xbFoe('toad')), '蟾跡不是瘴蟾');

    // 11. 說明頁、大地圖
    ok(helpPages().some(x => x[0] === '鎮西北郊') && HELP_CAT['鎮西北郊'] === 4, '說明沒有鎮西北郊');
    ok(bigMapURL().startsWith('data:image'), '大地圖畫不出來');

    // 12. 存讀檔：還在北郊、翻過的遺骸還是翻過
    P.x = 56; P.y = 50; save(); const ents = S.ents.length;
    loadState(localStorage.getItem(SAVE_KEY));
    ok(mapId() === 'xibei' && P.x === 56 && P.y === 50 && S.ents.length === ents && OVAR[rk] === 1 && S.xb.ruin[rk], '讀檔後不對');
    return { out, fail };
  });
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 5)));
  if (r.fail.length || errs.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exit(1); }
  console.log('xibei ok');
  await b.close();
})();
