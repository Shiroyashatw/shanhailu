// 第 34 批 TD 寒淵（hanyuan）：鎮北城東關的木欄（腰牌／聲望／過關錢）與八個時辰的路、圖上的人與地點、寒淵碰不得、冷（野外最冷、火塘、皮衣）、
// 天星收貨棧（buyPrice、遠地行情）、以物易物、生人進不了營帳與見面禮、冰下獵（海獸、斷線、拉上淵影）、冰試三件事、冰窟（進出、白紋、冰匠、深層的冰中影）、
// 鯨脂橇（玄武記仇）、供品、新敵人打十回合不出 NaN、聲望卡、說明頁、存讀檔
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  const SEED = await require('./hold')(p);   // 定住：不然每次走的不一樣（SEED=數字 換一局）
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    const at = (hour, wx) => { P.sat = 100; P.fat = 0; P.cold = 0; P.hp = maxHp(); S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; SHL_TIME._force(wx ? { wx } : {}); };
    const go = (x, y) => { P.x = x; P.y = y; P._path = null; };
    const peace = () => { for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    // 冰試要過兩夜：雪原上的精怪會找過來把人咬死，這裡只測冰試，走時間前先清掉
    { const T0 = passTime; passTime = function () { if (S.hyn && S.hyn.trial && S.hyn.trial.st === 'on' && mapId() === 'hanyuan') peace(); return T0.apply(this, arguments); }; }
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const take = (id) => { const n = countItem(id); if (n) takeItems(id, n); };
    const talk = (id, act) => { const e = npc(id); interactPanel(e); const f = HEAD.on[act]; ok(f, id + ' 沒有 ' + act); if (f) f.call(HEAD); const l = HEAD.line; closePanel(); return l; };
    const opt = (id, act) => talkOpts(npc(id)).find(x => x.act === act);
    let picks = null, pickT = ''; const c0 = UI.choice; UI.choice = (t, x, o) => { picks = o; pickT = t; };
    const choose = (re) => { const o = picks && picks.find(q => re.test(q[0])); ok(o && o[1], '選單沒有 ' + re + ' ' + JSON.stringify((picks || []).map(q => q[0]))); picks = null; if (o && o[1]) o[1](); };
    P.fat = 0; P.sat = 100; P.gold = 300; at(9, 'clear');

    // 1. 鎮北城東關：拒馬挪走、路通到圖邊、木欄要腰牌／聲望／過關錢；八個時辰
    gotoMap('zhenbei', 100, 35); peace(); take('zb_yaopai');
    const ex = MAPS.zhenbei.exits.find(e => e.to === 'hanyuan');
    ok(ex && ex.hours === 8 && OB[K(MW - 1, 35)] === O.EXIT && OB[K(106, 35)] === O.HYN_BAR && passable(106, 35), '鎮北城東邊沒有往寒淵的出口');
    ok(findPath(null, 100, 35, MW - 2, 35, 20000), '鎮北城走不到東關出口');
    ok(/寒淵/.test(SIGNS[K(103, 33)]) && /8 小時/.test(SIGNS[K(103, 33)]), '東關路牌沒寫時辰');
    const rx0 = repOf('xuanwu'); if (rx0 >= 10) facRep('xuanwu', 9 - rx0, 'test');
    exitAsk(MW - 1, 35); ok(mapId() === 'zhenbei' && picks, '沒腰牌也沒交錢就過了東關');
    let g0 = P.gold, t0 = S.t, d0 = day(); choose(/交 10 兩/); ok(P.gold === g0 - 10 && S.hyn.toll === d0, '過關錢沒扣');   // 7F：交了錢直接動身
    if (mapId() !== 'hanyuan') exitGo(ex); out.trip = [mapId(), Math.round((S.t - t0) / 60), P.x, P.y];
    ok(mapId() === 'hanyuan' && S.t - t0 >= 480 && passable(P.x, P.y), '進不了寒淵 ' + JSON.stringify(out.trip));
    t0 = S.t; exitGo(MAPS.hanyuan.exits[0]); ok(mapId() === 'zhenbei' && S.t - t0 >= 480 && P.x >= MW - 3, '回鎮北城不對 ' + [mapId(), P.x, P.y]);
    S.hyn.toll = -1; addItem('zb_yaopai', 1); pickT = ''; exitAsk(MW - 1, 35); ok(pickT !== '東關的木欄', '有腰牌還被攔'); picks = null; exitGo(ex); ok(mapId() === 'hanyuan', '去不了寒淵 ' + mapId());
    take('zb_yaopai');
    at(10, 'clear'); go(2, 56); peace();

    // 2. 人、地點、物件、敵人窩
    const npcs = S.ents.filter(e => e.k === 'npc' && /^hyn_/.test(e.def));
    out.npcs = npcs.length; ok(npcs.length >= 11 && npcs.every(e => eName(e)), '寒淵的人不夠 ' + npcs.length);
    out.region = [regionName(54, 20), regionName(84, 37), regionName(75, 31), regionName(78, 54), regionName(101, 48), regionName(34, 64), regionName(5, 50), regionName(30, 18), regionName(60, 75)];
    ok(out.region.every(x => /^寒淵/.test(x)) && /祭壇/.test(out.region[0]) && /裂口/.test(out.region[1]) && /漁場/.test(out.region[2]) && /營帳/.test(out.region[3]) && /冰窟/.test(out.region[4]) && /蔓聯村/.test(out.region[5]) && /西口/.test(out.region[6]) && /冰原/.test(out.region[8]), '地點名不對 ' + out.region);
    ok(regionName(24, 51) === '換貨屋' && regionName(24, 61) === '火塘屋', '屋子名不對 ' + [regionName(24, 51), regionName(24, 61)]);
    ok(MAPS.hanyuan.region === 'beishan' && MAPS.hanyuan.spec.length >= 5 && MW === 112 && MH === 80, 'MAPS.hanyuan 欄位不齊');
    ok(['hyn_shuhu', 'hyn_yao', 'hyn_yuan'].every(m => LAIRS.some(l => l.m === m)), '窩不齊');
    for (const id of Object.keys(HYN_ITEMS)) ok(ITEMS[id] && ICON_FIX[id], id + ' 沒有圖示');
    for (const id of MAPS.hanyuan.spec) ok(specHome(id) === 'beishan', id + ' 不是北山特產');
    ok(FAC.beihai && FAC.beihai.name === '北海冰部' && FAC_PERK.beihai.length >= 3 && facCardHTML('beihai').includes('北海冰部'), '北海冰部的聲望卡不對');
    ok(HYN_HOLES.every(([x, y]) => OB[K(x, y)] === O.HYN_HOLE) && OB[K(...HYN_DEN)] === O.HYN_DEN && OB[K(...HYN_VIGIL)] === O.HYN_VIGIL && OB[K(...HYN_MOUTH)] === O.HYN_MOUTH, '冰洞／雪窩／冰石／洞口沒擺');

    // 3. 寒淵碰不得
    const sx = 30, sy = hynShore(sx); go(sx, sy); ok(GR[K(sx, sy - 1)] === G.DEEP, '岸北邊不是黑水');
    tryMove(0, -1); ok(P.y === sy, '走進了寒淵');
    S.hyn.near = 0; const f0 = P.fat; for (let i = 0; i < 25; i++) MAPS.hanyuan.tick({});
    ok(S.hyn.voice >= 1 && P.fat > f0, '岸邊待久了沒聽見聲音 ' + [S.hyn.voice, P.fat]);

    // 4. 新敵人：有圖、打十回合不出 NaN
    peace(); go(30, 70); out.fight = {};
    for (const m of ['hyn_shuhu', 'hyn_yao', 'hyn_yuan', 'hyn_frozen', 'hyn_lord']) {
      const e = spawnFoe(m, 31, 70); ok(e && e.hp > 0 && charSprite(FOE_SPR[m]), m + ' 生不出來或沒圖'); if (!e) continue;
      alertFoe(e, false); let bad = 0;
      // 生命給足：這裡只看數字會不會壞；滿血 64 挨一記重擊 65 就倒了，S.over 以後每一項都跟著錯（原本十次敗一到三次）
      for (let i = 0; i < 10; i++) { e.x = 31; e.y = 70; P.hp = 9999; e.hp = Math.max(e.hp, 5); playerAttack(e); foeAct(e); if (!Number.isFinite(P.hp) || !Number.isFinite(e.hp)) bad++; }
      out.fight[m] = [P.hp, e.hp]; ok(!bad, m + ' 打出 NaN ' + out.fight[m]); e.dead = 1;
    }
    P.hp = maxHp(); ok(!S.over, '打怪打死了');

    // 5. 冷：野外最冷、村裡擋風、屋裡挨著火塘回暖；海獸皮衣越過禦寒上限
    at(12, 'clear'); peace(); go(60, 40); const wild = coldRate(), mc = MAPS.hanyuan.cold; go(40, 56); const town = coldRate(), mt = MAPS.hanyuan.cold; go(22, 52); const fire = coldRate();
    out.cold = [wild, town, fire, mc, mt]; ok(mc === 6 && mt === 3 && wild - town >= 3 && fire <= HYN.hearthIn, '冷得不對 ' + out.cold);
    go(60, 40); const w0 = warmPts(); P.eq.chest = 'hyn_coat'; const w1 = warmPts(); P.eq.chest = null;
    ok(w1 - w0 >= 1, '海獸皮衣不暖 ' + [w0, w1]);

    // 6. 天星收貨棧：收銀子；黑石往南越遠越貴
    go(34, 52); MAPS.hanyuan.tick({}); const star = npc('hyn_star'); ok(star, '收貨人不在 ' + JSON.stringify(S.ents.filter(e => e.def === 'hyn_star').map(e => [e.dead, e.x, e.y, e.hp])) + mapId());
    if (star) {
    const si = S.shops.hyn_star.findIndex(s => s.id === 'hyn_fat'), fp = buyPrice(star, 'hyn_fat'); g0 = P.gold; buy(star, si, 1);
    ok(countItem('hyn_fat') >= 1 && P.gold === g0 - fp, '收貨棧買不到鯨脂 ' + [fp, g0, P.gold]);
    ok(farMult('hyn_stone') === FAR.MULT[0], '寒淵黑石在本地不是本地價');
    }

    // 7. 以物易物：生人也能跟婆子換；生人進不了營帳；見面禮
    take('dh_zun'); addItem('dh_zun', 3); go(24, 52); const r0 = repOf('beihai');
    ok(opt('hyn_barter', 'hyn_t0') && !opt('hyn_barter', 'hyn_t0').dis, '婆子不換冰鱒');
    const nf = countItem('hyn_fat'); talk('hyn_barter', 'hyn_t0'); ok(countItem('hyn_fat') === nf + 1 && !countItem('dh_zun') && repOf('beihai') === r0 + 1, '換鯨脂不對');
    ok(opt('hyn_barter', 'hyn_t4') === undefined, '婆子那裡出現了營帳女人的貨');
    elOff(P);   // 第 44 批：前面打過冰裡的東西，人可能還凍著（凍住走不動），先清掉再試營門
    facRep('beihai', -repOf('beihai'), 'test'); go(66, 56); tryMove(1, 0); ok(P.x === 66, '生人進了營帳');
    take('dh_bone'); addItem('dh_bone', 1); ok(opt('hyn_guard', 'hyn_gift') && !opt('hyn_guard', 'hyn_gift').dis, '守營門的人沒有見面禮選項');
    talk('hyn_guard', 'hyn_gift'); ok(repOf('beihai') >= HYN.regular && !countItem('dh_bone'), '見面禮沒用 ' + repOf('beihai'));
    tryMove(1, 0); ok(P.x === 67, '有交情還進不了營帳');

    // 8. 冰下獵：獵頭的差事；拉上海獸（剝皮割脂）；斷線被拖到冰邊；拉上淵影；一洞一天兩回
    go(76, 54); talk('hyn_hunter', 'hyn_q1'); ok(S.hyn.q1 && S.hyn.q1.st === 'on', '獵頭沒給冰下獵');
    const [hx, hy] = HYN_HOLES[0], hk = K(hx, hy); go(hx, hy + 1); take('hyn_fat'); addItem('hyn_fat', 4);
    window.HYN_FORCE = { catch: 'hyn_seal' }; let fp0 = null; const fF = fishFight; fishFight = (id, sp) => { fp0 = id; };
    ODEF[O.HYN_HOLE].use(hx, hy, hk); fishFight = fF; ok(fp0 === 'hyn_seal' && countItem('hyn_fat') === 3, '冰洞拉不上海獸 ' + fp0);
    fishLand('hyn_seal', null); ok(countItem('hyn_hide') >= 1 && countItem('hyn_fat') === 5 && !countItem('hyn_seal') && S.hyn.q1.got, '海獸沒剝皮割脂');
    const c1 = P.cold, hp1 = P.hp; fishTurn({ F: { id: 'hyn_seal', act: 'dash', t: 9, lim: 10, d: 4, r: 0, rMax: 12, i: 0 } }, 'reel');
    out.snap = [Math.round(P.cold - c1), P.hp - hp1]; ok(P.cold - c1 >= 14 && P.hp < hp1, '海獸斷線沒把人拖到冰邊 ' + out.snap);
    window.HYN_FORCE = { catch: 'thing' }; ODEF[O.HYN_HOLE].use(hx, hy, hk);
    ok(S.ents.some(e => e.mon === 'hyn_yuan' && !e.dead && mdist(e, P) <= 3), '冰洞拉不上淵影');
    peace(); const h0 = countItem('hyn_fat'); ODEF[O.HYN_HOLE].use(hx, hy, hk); ok(countItem('hyn_fat') === h0, '一洞一天超過兩回');
    window.HYN_FORCE = null;
    go(76, 54); const rq = repOf('beihai'); talk('hyn_hunter', 'hyn_q1'); ok(S.hyn.q1.st === 'done' && repOf('beihai') === rq + 3, '冰下獵交差不對');

    // 9. 鯨脂橇：去鎮北城東關拿回來（玄武記仇）
    go(76, 54); talk('hyn_hunter', 'hyn_q2'); ok(S.hyn.q2 && S.hyn.q2.st === 'on', '獵頭沒提鯨脂橇');
    gotoMap('zhenbei', 104, 37); peace(); ok(OB[K(...HYN_SLED_AT)] === O.HYN_SLED, '東關沒有鯨脂橇');
    facRep('xuanwu', 10 - repOf('xuanwu'), 'test'); const xw0 = repOf('xuanwu'); ODEF[O.HYN_SLED].use(); ok(countItem('hyn_cargo') && repOf('xuanwu') === xw0 - 3 && !OB[K(...HYN_SLED_AT)], '拿鯨脂橇不對 ' + [repOf('xuanwu'), xw0]);
    gotoMap('hanyuan', 76, 54); peace(); const rq2 = repOf('beihai'); talk('hyn_hunter', 'hyn_q2'); ok(S.hyn.q2.st === 'done' && repOf('beihai') === rq2 + 4 && !countItem('hyn_cargo'), '交還鯨脂桶不對');

    // 10. 供品
    go(52, 25); talk('hyn_priest', 'hyn_q3'); ok(countItem('hyn_offer'), '祀者沒給供品');
    go(HYN_OFFER_AT[0], HYN_OFFER_AT[1] + 1); ODEF[O.HYN_OFFER].use(HYN_OFFER_AT[0], HYN_OFFER_AT[1], K(...HYN_OFFER_AT)); ok(S.hyn.q3.st === 'placed', '供品擺不上');
    go(52, 25); const st0 = countItem('hyn_stone'); talk('hyn_priest', 'hyn_q3'); ok(S.hyn.q3.st === 'done' && countItem('hyn_stone') === st0 + 2, '供品交差不對');

    // 11. 冰試：聲望不夠不給；三件事；守夜退了不算
    go(100, 48); if (repOf('beihai') < HYN.trialRep) facRep('beihai', HYN.trialRep - repOf('beihai'), 'test');
    talk('hyn_keeper', 'hyn_trial'); ok(S.hyn.trial && S.hyn.trial.st === 'on', '守窟人沒給冰試');
    sflDoor('hyn'); ok(picks && !picks[0][1], '沒過冰試就進得了冰窟'); picks = null;
    at(20, 'clear'); go(HYN_DEN[0], HYN_DEN[1] + 1); P.sat = 100; P.cold = 0; ODEF[O.HYN_DEN].use(); choose(/躺下/);
    out.den = [S.hyn.trial.night, hour(), Math.round(P.cold), P.hp]; ok(S.hyn.trial.night && hour() === 6 && !S.over, '雪窩過一夜不對 ' + out.den);
    S.hyn.trial.hunt = 1;
    at(22, 'clear'); P.cold = 0; go(54, 23); ODEF[O.HYN_VIGIL].use(); ok(HYN_VIG && HYN_VIG.st === 0, '守夜沒開始'); choose(/往後退/); ok(!S.hyn.trial.vigil && !HYN_VIG, '退了還算數');
    at(22, 'clear'); P.cold = 0; ODEF[O.HYN_VIGIL].use(); choose(/看回去/); ok(HYN_VIG && HYN_VIG.st === 1, '守夜第二段沒來'); choose(/不應/); choose(/天亮/);
    ok(S.hyn.trial.vigil && hour() === 6 && !S.over, '淵邊站到天亮不對 ' + hour());
    at(10, 'clear'); go(100, 48); const rt = repOf('beihai'); talk('hyn_keeper', 'hyn_trial'); ok(S.hyn.member && repOf('beihai') === rt + 5 && hynTier() === 2, '冰試交差不對');

    // 12. 冰窟：進出、冷、白紋、冰匠換皮衣、冰室口糧、深層的冰中影、大母教雪臥
    sflDoor('hyn'); choose(/進冰窟/); ok(mapId() === 'hyn_cave' && passable(P.x, P.y), '進不了冰窟 ' + mapId());
    ok(['hyn_mother', 'hyn_smith', 'hyn_store'].every(npc), '冰窟裡的人不齊');
    ok(coldRate() < 0, '冰窟裡也冷 ' + coldRate());
    ok(findPath(null, P.x, P.y, 30, 20, 20000) && findPath(null, P.x, P.y, 10, 32, 20000) && findPath(null, P.x, P.y, 51, 31, 20000) && findPath(null, P.x, P.y, HYN_STAIR_AT[0], HYN_STAIR_AT[1] + 1, 20000), '冰窟裡走不通');
    go(30, 20); talk('hyn_mother', 'hyn_mark'); ok(S.hyn.mark && countItem('hyn_token'), '大母沒畫白紋');
    go(51, 31); take('hyn_hide'); take('hyn_fat'); addItem('hyn_hide', 3); addItem('hyn_fat', 2); talk('hyn_smith', 'hyn_t7'); ok(countItem('hyn_coat') === 1 && !countItem('hyn_hide'), '冰匠不換皮衣');
    go(10, 32); const u0 = countItem('hyn_urchin'); talk('hyn_store', 'hyn_food'); talk('hyn_store', 'hyn_food'); ok(countItem('hyn_urchin') === u0 + 1, '冰室口糧一天不只一份');
    go(HYN_STAIR_AT[0], HYN_STAIR_AT[1] + 1); ODEF[O.HYN_STAIR].use(); ok(P.y <= 8, '下不了冰階 ' + [P.x, P.y]);
    const lord = S.ents.find(e => e.mon === 'hyn_lord' && !e.dead); ok(lord && FOE[lord.mon].boss, '深層沒有冰中影');
    if (lord) { lord.hp = 0; lord.dead = 1; for (const f of KILL_HOOKS) f(lord); }
    ok(S.hyn.deep === 1, '打倒冰中影沒記上');
    ODEF[O.HYN_STAIRUP].use(); go(30, 20); const rd = repOf('beihai'); talk('hyn_mother', 'hyn_deep'); ok(S.hyn.deep === 2 && repOf('beihai') === rd + 5, '深層回報不對');
    ok(SKT.hyn_xuewo, '沒有雪臥');
    go(29, 41); ODEF[O.HYN_CEXIT].use(); ok(mapId() === 'hanyuan', '出不了冰窟 ' + mapId());

    // 13. 北山不下雨；說明頁
    let rain = 0; for (let d = 1; d < 400; d++) { if (/rain|downpour/.test(SHL_TIME.weatherHere(d * 1440 + 600, 'hanyuan'))) rain++; }
    ok(!rain, '寒淵下雨 ' + rain);
    ok(helpPages().some(x => x && x[0] === '寒淵') && HELP_CAT['寒淵'], '說明頁沒有寒淵');
    UI.choice = c0;

    // 14. 存檔
    at(12, 'clear'); peace(); go(34, 57); save();
    return { fail, out };
  });
  await p.reload(); await p.waitForTimeout(500);
  const r2 = await p.evaluate(() => { closePanel(); const okk = loadState(localStorage.getItem(SAVE_KEY)); return { okk, map: mapId(), at: [P.x, P.y], npcs: S.ents.filter(e => e.k === 'npc' && /^hyn_/.test(e.def)).length, hyn: S.hyn }; });
  if (!(r2.okk && r2.map === 'hanyuan' && r2.at[0] === 34 && r2.at[1] === 57 && r2.npcs >= 11 && r2.hyn && r2.hyn.member && r2.hyn.deep === 2)) r.fail.push('讀檔後不對 ' + JSON.stringify(r2).slice(0, 300));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'SEED=' + SEED + ' FAIL ' + JSON.stringify(fail, null, 1) : 'hanyuan ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
