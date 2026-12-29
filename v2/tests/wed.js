// V2-M3 提親、訂親、成親那一天（wed.js）：提親各條件與婉拒、玉佩訂做、訂日子避節與三種酒席、三步走完（八族各一次，其中一次真鍵盤）、
//   沒到改期與取消、通緝延期、退親、壞天氣、訂親中存讀檔、LY_OFF、沒有喜事時的那張圖每拍耗時。
// SHOTS=1 會把圖存到 docs/specs/batch52/shots_M3（平常不拍）
const { mk } = require('./keylib.js'); const path = require('path');
const DIR = path.resolve(__dirname, '../../docs/specs/batch52/shots_M3'), SH = process.env.SHOTS === '1'; if (!SH) process.env.SHOTS = '0';
const T = mk('wed', path.join(process.env.TMPDIR || '/tmp', 'wed_keys')), ok = T.ok;
const RACES = [['zd_doctor', 'human'], ['qq2_inn', 'fox'], ['hyn_hunter', 'kuafu'], ['xb_f2', 'baimin'], ['yzu_sihuo', 'yanhuo'], ['hs2_yu', 'yumin'], ['qg_pilot', 'qigong'], ['ds_cutter', 'maomin']];
(async () => {
  T.limit(900); const p = await T.open(); await p.keyboard.press('Escape');
  const shot = async (n, d) => { if (!SH) return; await p.waitForTimeout(d || 500); await p.screenshot({ path: `${DIR}/${n}.jpg`, type: 'jpeg', quality: 82 }); };
  await p.evaluate(() => {
    window.ACT_FAST = true;
    window.TW = {
      // 換一個對象，走到第 st 步；人放到他那張圖
      who(id, st, pts) { delete S.ly; delete S.hun; for (const k in LY_WHO) if (LY_WHO[k].tw) delete LY_WHO[k]; if (!lyIs(id)) LY_WHO[id] = { n: DEF[id].n, tw: 1 }; lyAdd(id, 600); lySet(id, 1); lyAdd(id, pts === undefined ? 200 : pts); Object.assign(lyRec(id), { lypE: { 2: 1, 4: 1, 6: 1, 8: 1 }, lypT: day() + 400 });   /* 情緣場景當作都看過、今天聊過（love_play.js）：撞人才不會先播一段 */ if (st > 1) { lySet(id, 2); }
        P.gold = 9000; P.wanted = 0; P.karma = 0; const m = hunHome(id); if (mapId() !== m) gotoMap(m, ...DEF[id].pos); unstick(); if (S.pw) S.pw.list = []; headClose(); },
      head(e) { const h = { e, line: '' }; return h; }, opt(e, act) { return [].concat(...WK_TALK.map(f => f(e))).find(o => o.act === act); },
      // 直接訂好：lv 酒席，明天辦；時間撥到那天 min 分
      book(id, lv, min) { Object.assign(hunS(), { d: id, day: day() + 1, lv, map: hunHome(id), st: 0, n: 0, to: [], kd: [], miss: 0 }, hunSite(id)); this.to(S.hun.day, min); },
      to(d, min) { S.t = (d - 1) * 1440 + min; }, calm() { S.ents = S.ents.filter(e => e.k !== 'mon'); P.hp = maxHp(); P.sat = 100; P.fat = 0; if (S.pw) S.pw.list = []; },
      tick(n) { for (let i = 0; i < n; i++) { this.calm(); passTime(2, { safe: 1 }); } },
      put(x, y) { const e = entAt(x, y); if (e && e !== P) placeNear(e, x, y + 2); P.x = x; P.y = y; }
    };
  });

  /* ---- 提親 ---- */
  const A = await p.evaluate(() => {
    const F = [], ck = (c, m) => { if (!c) F.push(m); }, id = 'np_yan'; TW.who(id, 1, 100); const e = S.ents.find(q => q.def === id), h = { line: '' }; delete S.home;
    ck(!TW.opt(e, 'hun_ask'), '七顆心就看得到提親'); ck(typeof lypMain === 'function' || !TW.opt(S.ents.find(q => q.def === 'np_ge'), 'hun_ask'), '別人頭上有提親');
    lyAdd(id, 100); ck(/再交往 10 天/.test(hunOpt(e).extra) && hunOpt(e).dis, '沒寫還差幾天：' + hunOpt(e).extra); S.ly.since = day() - 10;
    ck(/家/.test(hunOpt(e).extra), '沒寫差家：' + hunOpt(e).extra); S.home = { s: { t: {} } }; ck(/玉佩/.test(hunOpt(e).extra), '沒寫差玉佩'); hunAsk.call(h, e); ck(lyStage(id) === 1, '差東西也答應了');
    // 玉佩
    const j = S.ents.find(q => q.def === 'np_jia'); ck(!!TW.opt(j, 'hun_pei'), '賈掌櫃不收訂做'); hunPeiOrder.call(h, j); ck(!S.hun || !S.hun.pj, '沒帶玉也收了'); addItem('jade', 1); const g = P.gold; hunPeiOrder.call(h, j);
    ck(P.gold === g - 80 && !countItem('jade') && TW.opt(j, 'hun_take').dis, '訂做的錢、料不對'); hunPeiTake.call(h); ck(!countItem('hun_pei'), '當天就取到了'); S.t = S.hun.pj.t; hunPeiTake.call(h); ck(countItem('hun_pei') === 1 && !S.hun.pj, '隔天取不到');
    // 婉拒：不扣情、七天後才能再問
    P.wanted = 1; const q0 = lyPts(id); hunAsk.call(h, e); ck(lyStage(id) === 1 && lyPts(id) === q0 && /「/.test(h.line) && /再等 7 天/.test(hunOpt(e).extra), '通緝中提親沒有婉拒'); P.wanted = 0; S.hun.no = day();
    P.karma = -200; hunAsk.call(h, e); ck(lyStage(id) === 1 && S.hun.no === day() + 7, '凶名沒有婉拒'); P.karma = 0; S.hun.no = 0;
    ck(!hunOpt(e).dis, '條件都有了還灰著：' + hunOpt(e).extra); hunAsk.call(h, e); ck(lyStage(id) === 2 && !countItem('hun_pei') && countItem('hun_yu') === 1, '答應了沒記上'); ck(hunOpt(e).act === 'hun_info', '訂親後沒有喜事鈕'); return F;
  }); ok(!A.length, '提親：條件、玉佩、婉拒 ' + A.join('；'));

  /* ---- 訂日子、三種酒席、退親 ---- */
  const B = await p.evaluate(() => {
    const F = [], ck = (c, m) => { if (!c) F.push(m); }, id = 'np_yan', ge = S.ents.find(q => q.def === 'np_ge'); ck(!!TW.opt(ge, 'hun_date'), '老葛那裡沒有辦喜事');
    ck(hunFest('guandao', 120) && hunFest('wild', 120), '歲除沒避開'); for (const m of ['qingqiu', 'heishui']) { let n = 0; for (let d = 1; d <= 120; d++) if (hunFest(m, d)) n++; ck(n > 0 && n < 60, m + ' 一年避開 ' + n + ' 天'); }
    for (let lv = 0; lv < 3; lv++) { if (S.hun) hunClear(); P.gold = 1000; hunBook(ge); const o = HEAD.opts || HEAD.o || []; ck(o.length >= 1 && o.length <= 5, '日子的選項 ' + o.length); o[0].fn(); (HEAD.opts || HEAD.o)[lv].fn(); headClose();
      ck(hunOn() && S.hun.lv === lv && P.gold === 1000 - [60, 150, 400][lv] && S.hun.day >= day() + 3 && S.hun.day <= day() + 7 && !hunFest('guandao', S.hun.day), `酒席 ${lv} 沒訂好 ` + JSON.stringify(S.hun)); }
    hunClear(); P.gold = 100; hunBook(ge); HEAD.opts[0].fn(); ck(HEAD.opts[1].dis && HEAD.opts[2].dis && !HEAD.opts[0].dis && /銀兩不夠/.test(HEAD.opts[1].label), '錢不夠沒灰'); HEAD.opts[0].fn(); headClose(); ck(!TW.opt(ge, 'hun_date'), '訂過了還能再訂');
    // 退親
    const q0 = lyPts(id), g = P.gold; hunInfo(S.ents.find(q => q.def === id)); HEAD.opts[1].fn(); ck(lyStage(id) === 2, '沒再按一次就退了'); HEAD.opts[1].fn(); headClose(); ck(!lyCur() && !hunOn() && lyPts(id) === q0 - 300 && P.gold === g && !lyFree(), '退親沒記好 ' + lyPts(id)); return F;
  }); ok(!B.length, '訂日子：避節、三種酒席、錢不夠、退親 ' + B.join('；'));

  /* ---- 沒到、取消、通緝延期、存讀檔、LY_OFF、壞天氣 ---- */
  const C = await p.evaluate(() => {
    const F = [], ck = (c, m) => { if (!c) F.push(m); }, id = 'np_yan'; TW.who(id, 2); TW.book(id, 0, 480); const d0 = S.hun.day;
    const raw = serialize(), j = JSON.parse(raw); ck(j.hun && j.hun.day === d0 && !/"_/.test(JSON.stringify(j.hun)), '存檔裡沒有喜事'); loadState(raw); ck(hunOn() && S.hun.day === d0 && S.hun.d === id, '讀檔後日子不見了');
    window.LY_OFF = 1; ck(!hunOn() && !hunHere() && !hunRobed() && !TW.opt(S.ents.find(q => q.def === id), 'hun_info'), 'LY_OFF 關不掉'); TW.tick(2); ck(!HUN_D, 'LY_OFF 還有佈置'); window.LY_OFF = 0;
    festSync(); ck(HUN_D && OB[K(...S.hun.at)] === O.HUN_ALTAR, '讀檔後沒擺出來'); const q0 = lyPts(id); TW.to(d0, 1318); TW.tick(3); ck(S.hun.miss === 1 && S.hun.day > d0 && lyPts(id) === q0 - 100 && lyStage(id) === 2, '沒到沒改期 ' + JSON.stringify(S.hun));
    TW.to(S.hun.day, 500); P.wanted = 1; const d1 = S.hun.day; TW.tick(1); P.wanted = 0; ck(S.hun.day > d1 && lyPts(id) === q0 - 100 && S.hun.miss === 1, '通緝沒延期'); TW.to(S.hun.day, 1318); TW.tick(3); ck(!lyCur() && !hunOn() && lyPts(id) === q0 - 400, '第二次沒到沒取消 ' + lyPts(id)); festSync(); ck(!HUN_D, '取消了佈置還在');
    // 壞天氣：桌子撐棚，喜綢、喜燈收一半
    TW.who(id, 2); TW.book(id, 1, 540); const n = (wet) => { S.t += 2; window.WX_FORCE = { kind: wet ? 'rain' : 'clear' }; const L = hunList(S.hun); window.WX_FORCE = null; return [L.filter(q => q[2] === O.HUN_TABLE && q[3] > 7).length, L.filter(q => q[2] === O.HUN_SILK || q[2] === O.HUN_LAMP).length]; }, a = n(0), b = n(1); ck(!a[0] && b[0] >= 2 && b[1] < a[1], '壞天氣沒改 ' + a + '|' + b); return F;
  }); ok(!C.length, '沒到、取消、通緝、存讀檔、LY_OFF、壞天氣 ' + C.join('；'));

  /* ---- 八族走完三步 ---- */
  for (const [id, race] of RACES) {
    const r = await p.evaluate(([id, race]) => { TW.who(id, 2); const fox = race === 'fox'; TW.book(id, 2, fox ? 962 : 362); TW.put(...nsaNearFree(S.hun.door[0], S.hun.door[1] + 1)); TW.tick(62); const e = hunSpouse(), H = S.hun;
      if (!hunHere() || hunRace(id) !== race) return '不在那張圖 ' + race; if (e.x !== H.door[0] || e.y !== H.door[1]) return `沒在門口等 ${[e.x, e.y]} ${H.door}`; if (hunOpt(e).act !== 'hun_go') return '沒有迎親鈕 ' + hunOpt(e).act; hunGoHere(e); return H.st === 1 && lookOf(e).hunR && plook().hunR ? '' : '沒換喜服'; }, [id, race]);
    if (race === 'fox') await shot('fox_road');
    const r2 = await p.evaluate(() => { const H = S.hun, [x, y] = H.at; TW.put(x, y + 1); let n = 0; while (H.st < 2 && n++ < 60) TW.tick(1); if (H.st !== 2) return '到了沒開始行禮'; n = 0; const g = hunGuests(), sit = () => [...g.at].filter(([d, q]) => S.ents.some(e => e.def === d && e.x === q[0] && e.y === q[1])).length; while (sit() < g.at.size && n++ < 90) TW.tick(1);
      const e = hunSpouse(); if (sit() < Math.min(3, g.at.size)) return `客人只到 ${sit()}／${g.at.size}`; for (let i = 0; i < 2; i++) { if (H.po) { TW.put(H.po[i][0], H.po[i][1] + 1); TW.tick(1); yfNear(e); ODEF[O.HUN_POST].use(...H.po[i]); } else { TW.tick(1); ODEF[OB[K(x, y)]].use(x, y); } } hunSync(); return H.n === 2 ? '' : '行了兩禮 n=' + H.n; });
    await p.waitForTimeout(100); if (SH) await p.evaluate(() => { headClose(); for (const e of S.ents) delete e._say; }); await shot('rite_' + race, 1600);
    const r3 = await p.evaluate(() => { const H = S.hun, [x, y] = H.at, e = hunSpouse(); if (H.po) { TW.put(H.po[2][0], H.po[2][1] + 1); yfNear(e); ODEF[O.HUN_POST].use(...H.po[2]); } else ODEF[OB[K(x, y)]].use(x, y); if (H.st !== 3) return '三禮行完沒開席 ' + H.st; const need = hunNeed(), c = {}; let k = 0;
      for (const d of hunGuests().ad) { const g = S.ents.find(q => q.def === d); if (!g || H.st > 3) continue; hunToast.call(c, g); if (!/^「.+」$/.test(c.line || '')) return '沒有賀詞 ' + d; k++; } return H.st === 4 && lyStage(H.d) === 3 && H.wd === day() && k === need ? '' : `敬了 ${k}／${need}，st ${H.st}、步 ${lyStage(H.d)}`; });
    ok(!r && !r2 && !r3, `${race} ${id} 三步走完 ${r}${r2}${r3}`);
  }
  // 天黑放燈，隔天收攤、脫下喜服
  const D = await p.evaluate(() => { const H = S.hun; TW.put(H.at[0], H.at[1] + 3); TW.to(H.day, 1138); TW.tick(3); const a = HUN_FLY.length, l = S.log.slice(-12).some(q => /放起一盞燈/.test(q.t)); return [a, l]; }); ok(D[0] > 0 && D[1], '天黑放燈 ' + D); await shot('night', 2600);
  const D2 = await p.evaluate(() => { TW.to(S.hun.day + 1, 540); TW.tick(1); festSync(); return [!!HUN_D, hunRobed(), lyStage(S.hun.d)]; }); ok(!D2[0] && !D2[1] && D2[2] === 3, '隔天收攤 ' + D2);
  // 雨天、風光的一場各拍一張
  if (SH) { await p.evaluate(() => { TW.who('np_kushen', 2); TW.book('np_kushen', 2, 520); S.hun.st = 3; S.hun.n = 3; S.hun.rb = day(); window.WX_FORCE = { kind: 'clear' }; TW.put(S.hun.at[0], S.hun.at[1] + 3); TW.tick(40); hunSpouse() && yfNear(hunSpouse()); }); await shot('feast', 900);
    await p.evaluate(() => { window.WX_FORCE = { kind: 'rain' }; TW.tick(1); }); await shot('feast_rain', 900); await p.evaluate(() => { window.WX_FORCE = null; }); }

  /* ---- 真鍵盤：腐骨沼，從提親走到成親 ---- */
  await p.evaluate(() => { TW.who('fz_daughter', 1); S.ly.since = day() - 12; S.home = S.home || { s: { t: {} } }; if (!Object.keys(S.home.s || {}).length) S.home.s = { t: {} }; addItem('hun_pei', 1); TW.to(day() + 1, 600); TW.tick(3); window.ACT_FAST = false; window.KM = setInterval(() => TW.calm(), 200); });
  const bump = async (d) => T.bumpEnt(await p.evaluate((d) => S.ents.find(e => e.def === d).id, d)), hb = async (t) => { const r = await T.hb(t); await T.idle(); return r; };
  ok(await bump('fz_daughter') && (await shot('ask', 400), await hb('提親')), '真鍵盤：撞人、按提親'); ok(await p.evaluate(() => lyStage('fz_daughter')) === 2, '真鍵盤：訂親 ' + await T.lastLog()); await T.esc();
  ok(await bump('fz_keeper') && await hb('辦喜事'), '真鍵盤：找寨主訂日子'); const pick = async (n) => { await p.waitForFunction(() => HEAD && HEAD.opts); await shot('book_' + n, 300); await p.keyboard.press(String(n)); await T.idle(); }; await pick(1);
  // 腐骨沼只湊得到兩位客人：後兩檔灰掉（V2-M5）
  ok(await p.evaluate(() => !HEAD.opts[0].dis && HEAD.opts[1].dis && HEAD.opts[2].dis && /湊不到/.test(HEAD.opts[1].label)), '真鍵盤：湊不到人的兩檔灰掉'); await pick(1);
  ok(await p.evaluate(() => !!hunOn() && S.hun.lv === 0), '真鍵盤：日子與酒席 ' + await T.lastLog()); await T.esc();
  await p.evaluate(() => { TW.to(S.hun.day, 450); TW.tick(20); }); const at = await p.evaluate(() => S.hun.at);
  ok(await bump('fz_daughter') && (await shot('meet', 400), await hb('迎親')), '真鍵盤：迎親'); await T.esc(); await T.walkTo([at[0], at[1] + 1]); for (let i = 0; i < 12 && !await p.evaluate(() => { const e = hunSpouse(), H = S.hun; return H.st === 2 && e.y === H.at[1] + 1 && e.x === H.at[0] + 1; }); i++) await T.press('Space');
  for (let i = 0; i < 3; i++) { await p.keyboard.press(i ? 'KeyF' : 'ArrowUp'); await T.idle(); } ok(await p.evaluate(() => S.hun.st) >= 3, '真鍵盤：行禮三次 ' + await T.lastLog());
  const need = await p.evaluate(() => hunNeed()); for (let i = 0; i < 8 && await p.evaluate(() => S.hun.st) === 3; i++) { const d = await p.evaluate(() => hunGuests().ad.find(d => !S.hun.to.includes(d) && S.ents.some(e => e.def === d))); if (!d) break; await bump(d); if (!i) await shot('toast', 300); await hb('敬酒'); await T.esc(); }
  ok(await p.evaluate(() => lyStage('fz_daughter') === 3 && S.hun.st === 4), `真鍵盤：敬了 ${need} 位、成親 ` + await T.lastLog()); await p.evaluate(() => { clearInterval(window.KM); window.ACT_FAST = true; });

  /* ---- 耗時：喜宴中的每一拍 ---- */
  const M = await p.evaluate(() => { TW.who('zn_shiling', 2); TW.book('zn_shiling', 2, 600); S.hun.st = 3; S.hun.n = 3; S.hun.to = []; TW.put(S.hun.at[0], S.hun.at[1] + 3); TW.tick(60); const a = [];
    for (let i = 0; i < 150; i++) { TW.calm(); const t = performance.now(); passTime(2, { safe: 1 }); a.push(performance.now() - t); if (S.t % 1440 > 1200) TW.to(day(), 600); } return a.sort((x, y) => x - y)[15]; });
  ok(M <= 8, `喜宴每拍（第 10 百分位）${M.toFixed(2)} ms ≤8`);
  ok(!T.errs.length, '沒有錯誤 ' + T.errs.slice(0, 3).join('｜')); console.log(T.fail ? `FAIL ${T.fail} 項` : `wed ok（${T.checks} 項）`); await T.close(); process.exit(T.fail ? 1 : 0);
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
