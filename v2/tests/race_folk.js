// V2-8O 鎮民分種族：指定的人都在、要角沒動、比例、同一個代號每次同一族、孩子只有外觀；奇肱的機關臂不畫兩次；閒話、自己人招呼、名字旁的族名、說明頁；舊存檔讀得進來。
// 用法：node v2/tests/race_folk.js
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
    await p.addInitScript(() => { window.ACT_FAST = true; });
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('file://' + path.resolve(__dirname, '../index.html'), { timeout: 180000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P, null, { timeout: 180000 }); return p;
  };
  // 全部鎮民、路人、攤主的種族表
  const table = () => {
    for (const t of Object.keys(XO_MIX)) { for (const s of XAM_TYPES) for (const n of [0, 1]) xamDef(t, s + n); for (let i = 0; i < 15; i++) xamWalkDef(t, i); for (let i = 0; i < 4; i++) xamHawkDef(t, i); }
    return Object.fromEntries(Object.keys(DEF).filter(i => DEF[i].look && raceOf(DEF[i]) !== 'human').sort().map(i => [i, raceOf(DEF[i])]));   // 每一類攤主都建：只建常設的話，今天剛好擺出來的那幾個在兩局裡不一樣
  };
  const p = await open(), ev = (f, a) => p.evaluate(f, a), A = await ev(table);
  const p2 = await open(), B = await p2.evaluate(() => { newGame(); return 0; }).then(() => p2.evaluate(table)); await p2.close();
  ok(JSON.stringify(A) === JSON.stringify(B) && Object.keys(A).length > 100, `兩個頁面、不同的局，分到的族一樣（${Object.keys(A).length} 人）`);

  let r = await ev(() => {
    const L = Object.entries(XO_FOLK).flatMap(([r, s]) => s.split(' ').map(id => [id, r])), ids = L.map(x => x[0]);
    const rate = (m, race) => { const a = Object.keys(DEF).filter(i => DEF[i].map === m && DEF[i].look && !DEF[i].look.spr && /^(qq2_(?!zx|fox)|dh_|hyn_|xk_|xb_|yzu_|ds_|qg_)/.test(i)); return Math.round(100 * a.filter(i => raceOf(DEF[i]) === race).length / a.length); };
    const cross = {}; for (const t of Object.keys(XO_MIX)) { const all = Array.from({ length: 400 }, (_, i) => xoMixed(t, 'x' + t + i)); cross[t] = [Math.round(all.filter(Boolean).length / 4), all.filter(x => x === XO_MIX[t][0]).length >= all.filter(x => x === 'yumin').length]; }
    return { miss: L.filter(([i, r]) => !DEF[i] || raceOf(DEF[i]) !== r || DEF[i].look.race !== r).map(x => x[0]), dup: ids.filter((x, i) => ids.indexOf(x) !== i), key: ids.filter(i => SEAT[i] || SHL_LORE.NPC[i] || LOOK_SIG[i]), sigR: Object.keys(LOOK_SIG).filter(i => DEF[i] && DEF[i].race && !XO_FOLK.qigong.split(' ').includes(i)), big: ['np_qian', 'np_liu', 'np_baizhu', 'hyn_mother', 'hyn_priest', 'yzu_dazhu', 'zx_star', 'zb_general', 'zd_general', 'zn_general', 'xk_chief', 'fsg_elder'].filter(i => !DEF[i] || raceOf(DEF[i]) !== 'human'),
      rate: { qingqiu: rate('qingqiu', 'fox'), danhu: rate('danhu', 'kuafu'), hanyuan: rate('hanyuan', 'kuafu'), xikou: rate('xikou', 'baimin'), xibei: rate('xibei', 'baimin'), yanzhou: rate('yanzhou', 'yanhuo'), miaoqun: rate('miaoqun', 'maomin') }, qg: rate('qigong', 'qigong'), cross,
      far: Object.keys(XO_MIX).map(t => [t, xamHawkDef(t, 3).race]), farBad: Object.keys(XO_MIX).filter(t => { const f = xamHawkDef(t, 3).race; return !f || f === XO_MIX[t][0]; }) };
  });
  ok(!r.miss.length && !r.dup.length, '名單上的人都在、都分到了、沒有重複 ' + r.miss + r.dup);
  ok(!r.key.length && !r.sigR.length && !r.big.length, '有固定樣子的要角、換人的職位沒動 ' + r.key + r.sigR + r.big);
  ok(Object.values(r.rate).every(v => v >= 40 && v <= 60) && r.qg >= 60, '本族地方四到六成是那一族（奇肱國本來就幾乎都是） ' + JSON.stringify(r.rate) + r.qg);
  ok(Object.values(r.cross).every(v => v[0] >= 7 && v[0] <= 17 && v[1]), '六座鎮的路人約一成外族，當地常見的不比少見的少 ' + JSON.stringify(r.cross));
  ok(!r.farBad.length, '外地客商都是外族、不是當地最多的那一族 ' + JSON.stringify(r.far));

  // 奇肱：遊戲裡畫出來的樣子就是種族的畫，上面沒有另外疊東西
  r = await ev(() => {
    closePanel(); gotoMap('qigong', 45, 23); S.t = 14 * 1440 + 720; const L = S.ents.filter(e => e.k === 'npc' && DEF[e.def] && DEF[e.def].qgx), bad = [], V = vg, cu = new Set(QG_CU.slice(1));
    let n = 0; const cop = (e) => { let k = 0; const fs = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'fillStyle'), R0 = V.fillRect; V.fillRect = function () { if (cu.has(fs.get.call(V))) k++; return R0.apply(V, arguments); }; drawEnt(e, [e.x, e.y], 1000); delete V.fillRect; return k; };
    // 人物動作那層（anim2.js）會照時間逐格補畫衣襬，銅色筆數跟著變；這裡比的是機關臂有沒有多疊一次，先關掉
    window.YA_OFF = 1;
    for (const e of L) { const d = DEF[e.def], q = d.qgx, a = cop(e); delete d.qgx; const c = cop(e); d.qgx = q; n++; if (a !== c) bad.push(e.def); }
    window.YA_OFF = 0;
    const px = (l) => { const d = charSprite(l, 0).getContext('2d').getImageData(0, 0, 16, 16).data.join(); return d; }, bl = lookOf(S.ents.find(e => e.def === 'qg_boss'));
    return { n, bad, look: L.filter(e => lookOf(e).race !== 'qigong').map(e => e.def), two: px(bl) !== px(Object.assign({}, bl, { arm2: 0 })), wing: !DEF.hs2_yu.hs2x };
  });
  ok(r.n >= 9 && !r.bad.length && !r.look.length && r.two && r.wing, '奇肱的機關臂只畫一次、閣主兩隻；羽民客不再疊羽翼 ' + JSON.stringify(r));

  // 孩子：只有外觀
  r = await ev(() => { const L = Object.keys(DEF).filter(i => DEF[i].race && DEF[i].look && (DEF[i].look.kid || DEF[i].job === 'kid')).map(i => ({ k: 'npc', def: i, x: 1, y: 1, id: 7 })); return { n: L.length, bad: L.filter(e => !childIs(e) || raceMod(e, 'food') !== 1 || raceMod(e, 'dodge') !== 0 || lnLines(e, chatCtx()).some(x => Object.values(XO_SAY).some(B => Object.values(B).flat().includes(x.raw)))).map(e => e.def) }; });
  ok(r.n >= 6 && !r.bad.length, `孩子 ${r.n} 個只有外觀：沒有長短處、不說各族的話 ` + r.bad);

  // 閒話：每族 10–12 句、看天氣季節、說得出來；自己人招呼只一次；名字旁的族名
  r = await ev(() => {
    gotoMap('qingqiu', 45, 23); closePanel(); P.karma = 0; P.wanted = 0; const e = S.ents.find(x => x.def === 'qq2_inn'), h = S.ents.find(x => x.def === 'qq2_scholar'), o = {};
    o.n = Object.values(XO_SAY).map(B => Object.values(B).flat().length); o.long = Object.values(XO_SAY).flatMap(B => Object.values(B).flat()).filter(s => s.length > LN.MAX);
    const wx = SHL_TIME.weatherHere, has = (e, s) => xoSay(raceOf(e)).includes(s);
    o.home = has(e, XO_SAY.fox.home[0]) && !has(e, XO_SAY.fox.away[0]); SHL_TIME.weatherHere = () => 'rain'; S.t++; o.rain = has(e, XO_SAY.fox.rain[0]); SHL_TIME.weatherHere = () => 'clear'; S.t++; o.dry = !has(e, XO_SAY.fox.rain[0]); SHL_TIME.weatherHere = wx; S.t++; o.hum = lnLines(h, chatCtx()).some(x => XO_SAY.fox.any.includes(x.raw));
    P.wanted = 1; o.want = lnLines(e, chatCtx()).some(x => xoSay('fox').includes(x.raw)); P.wanted = 0;
    o.share = S.ents.filter(x => x.k === 'npc' && !childIs(x) && raceOf(x) === 'fox').map(x => { const L = lnLines(x, chatCtx()), xs = new Set(xoSay('fox')), sum = (f) => L.filter(f).reduce((n, q) => n + q.w, 0); return Math.round(100 * sum(q => xs.has(q.raw)) / sum(() => 1)); });
    o.tag = talkCardWho(e); o.noTag = !/xo-r/.test(talkCardWho(h)); xiSet('fox'); delete e.xiM; const kin = () => { P.x = e.x; P.y = e.y + 1; interactPanel(e); const g = HEAD ? HEAD.line : ''; headClose(); return XI_KIN.fox.some(s => g.includes(s)); }; o.kin = [kin(), kin(), kin()]; xiSet('human');
    o.kn = XI_IDS.filter(i => i !== 'human').map(i => XI_KIN[i].length).join(); return o;
  });
  ok(r.n.every(n => n >= 10 && n <= 12) && !r.long.length && r.home && r.rain && r.dry && !r.hum && !r.want, '各族的話：十到十二句，看地方與天氣，通緝時不說 ' + JSON.stringify(r));
  ok(r.share.length > 3 && r.share.every(v => v >= 10 && v <= 50), '各族的話約佔三成 ' + r.share + '%');
  ok(/・青丘狐民/.test(r.tag) && r.noTag && r.kin.filter(Boolean).length === 1 && r.kn === '3,3,3,3,3,3,3', '名字旁的族名、自己人招呼只一次');

  // 說明頁
  r = await ev(() => { const h = helpPages().find(x => x[0] === '種族'); return { t: h && XI_IDS.every(i => h[1].includes(RACES[i].n) && h[1].includes(RACES[i].pro) && h[1].includes(RACES[i].con)), l: /不能改/.test(HELP_LEAD['種族']), g: HELP_GROUP.some(g => g.includes('種族')) }; });
  ok(r.t && r.l && r.g, '說明頁「種族」八族都在、寫了選了不能改 ' + JSON.stringify(r));

  // 舊存檔：沒有 race 的人讀進來照名單
  r = await ev(() => { const s = JSON.parse(serialize()); delete s.player.race; if (s.player.look) delete s.player.look.race; closePanel(); loadState(JSON.stringify(s)); const e = S.ents.find(x => x.def === 'qq2_inn'); return [raceOf(P), raceOf(e), lookOf(e).race, JSON.parse(serialize()).ents.some(x => 'race' in x)]; });
  ok(r[0] === 'human' && r[1] === 'fox' && r[2] === 'fox' && !r[3], '舊存檔讀得進來，種族不進存檔 ' + r);
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  await b.close(); console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();
