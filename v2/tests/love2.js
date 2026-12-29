// 第 52 批 M2 外族與外地八位對象（love_who2.js）：資料齊全、道具存在而且拿得到、邀約地點走得到、那個時段肯去、兩小時內走得完、
// 四段場景播得出、喜事找得到台子與客人、婚後給的東西存在、同行一天 +10；八位各用真鍵盤走一次：撞人 → 場景 → 邀約走到 → 六心場景 → 表白
// 用法：node love2.js [--shot 資料夾]；ONLY=代號 只走一位的鍵盤
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html'), SHOT = process.argv.includes('--shot') ? process.argv[process.argv.indexOf('--shot') + 1] : '';
const WHO = { qq2_inn: 'fox', hyn_hunter: 'kuafu', zx_v3: 'baimin', yzu_cakewife: 'yanhuo', hs2_yu: 'yumin', qg_pilot: 'qigong', ds_cutter: 'maomin', qq2_scholar: 'human' };
const init = () => { window.NO_TUT = 1; window.ACT_FAST = true; window.CHAT_OFF = 1; };
(async () => {
  const b = await chromium.launch(), errs = [], F = []; let p;
  const boot = async () => {
    if (p) await p.context().close(); p = await (await b.newContext({ viewport: { width: 1280, height: 800 } })).newPage(); await p.addInitScript(init);
    p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push('CONSOLE ' + m.text()); });
    await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lypMain === 'function');
    await p.evaluate(() => {
      npcDawn = () => {}; lnFests = () => []; SHL_TIME.weatherHere = () => 'clear';
      window.calm = () => { S.ents = S.ents.filter(e => e.k !== 'mon'); if (S.pw && S.pw.list) S.pw.list = []; P.hp = maxHp(); P.sat = 90; P.fat = 0; P.wanted = 0; };
      // 那個時辰他在作息表上的位子，站到他旁邊
      window.at = (def, h) => {
        headClose(); closePanel(); const d = DEF[def]; if (mapId() !== d.map) gotoMap(d.map, d.pos[0], d.pos[1] + 1); S.t = Math.floor(S.t / 1440) * 1440 + h * 60; calm();
        const e = lyEnt(def), s = d.sched.filter(q => q[0] <= h).pop() || d.sched[0]; Object.assign(e, { st: 'n', down: null, anger: 0, follow: 0, _path: null, _whC: null, _whW: null, _whF: null, _wkr: null, x: s[1], y: s[2] });
        const q = DIRS.map(([x, y]) => [e.x + x, e.y + y]).find(([x, y]) => passable(x, y) && !entAt(x, y)); if (!q) throw new Error('站不到 ' + def); P.x = q[0]; P.y = q[1]; return e;
      };
      window.HR = { any: 17.5, day: 10, dusk: 17.5, night: 20 };
      window.nextDay = () => { S.t += 1440; };
      window.step1 = (a) => { const q = findPath(P, P.x, P.y, a[0], a[1], 20000); if (!q || !q.length) return null; const k = q[q.length - 1]; return [k % MW, (k / MW) | 0]; };
    });
  };
  await boot();
  if (!process.env.ONLY) F.push(...await p.evaluate((WHO) => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); }, ids = Object.keys(WHO);
    // 不上架的：採、釣、打、差事拿得到的，寫出是哪一支檔給的
    const got = new Set(['lyp_hua', 's3_feather', 'fubi']); for (const s in SHOPS) for (const r of SHOPS[s].stock || []) got.add(r[0]);
    for (const [x, n] of [['m', 3], ['f', 5]]) ok(ids.filter(d => LY_WHO[d] && LY_WHO[d].sex === x).length === n, '男三女五不對'); ok(!LY_WHO.xb_f2 && !LY_WHO.hyn_priest, '卓柚、寒衣不該在表上');
    const born = Object.keys(LY_WHO).map(d => LY_WHO[d].born.join()); ok(new Set(born).size === born.length, '有人同一天生辰');
    for (const id of ids) {
      const W = LY_WHO[id], D = DEF[id]; if (!W) { ok(0, '少了 ' + id); continue; }
      ok(lyIs(id) && hunRace(id) === WHO[id], `${id} 不是對象或族不對 ${hunRace(id)}`); ok(W.map === D.map, id + ' map 不對'); { const L = lookOf(at(id, 10)); ok(!L.wrinkle && L.beardStyle !== 'long' && L.head !== 'beard' && (W.sex === 'f') === !!(lwFemOf({ def: id }) || DEF[id].look.fem), id + ' 看起來像老人家或男女跟畫的不一樣 ' + JSON.stringify(L)); }
      ok(W.love.length === 3 && W.like.length === 4 && W.hate.length === 2 && new Set([...W.love, ...W.like, ...W.hate]).size === 9, id + ' 喜好數目不對或重複');
      for (const i of [...W.love, ...W.like, ...W.hate, ...W.give]) ok(ITEMS[i], id + ' 沒有這樣東西 ' + i); for (const i of [...W.love, ...W.like]) ok(got.has(i), id + ' 買不到 ' + i);
      for (const k of ['0', '4', 'dating', 'engaged', 'wed']) ok(W.say[k].length >= 3 && W.say[k].length <= 5, id + ' say.' + k);
      for (const k of [2, 4, 6, 8]) ok(W.ev[k] && W.ev[k].t && W.ev[k].lines.length <= 6 && W.ev[k].pick.length === 2 && W.ev[k].pick[0][1] === 20 && W.ev[k].pick[1][1] === 0, id + ' ev.' + k);
      ok(W.spot.length === 2 && W.dp.length === 2 && W.dp.every(q => q.length === 2 && q[0][1] === 20) && W.date.length === 3 && ['love', 'like', 'plain', 'hate'].every(k => W.gift[k]) && W.tell.yes && W.tell.no && ['yes', 'no', 'vow', 'feast'].every(k => W.wed[k]) && ['morn', 'eve', 'back', 'miss'].every(k => W.home[k].length === 2), id + ' 欄位沒寫滿');
      ok(!/公子|姑娘|郎君|娘子|相公|夫君|妻子|丈夫|老婆/.test(JSON.stringify(W)), id + ' 的話假定了男女');
      // 邀約兩處：那個時段肯去、從他身邊走過去兩小時內到、到了播得出
      W.spot.forEach((s, i) => {
        delete S.ly; const e = at(id, HR[s[3]]); lyAdd(id, 400); lyRec(id).lypT = day(); ok(!lypWhy(e, i), `${id} ${s[2]} 婉拒：${lypWhy(e, i)}`); lypGo(e, i); const t0 = S.t; let g = 0;
        for (; g < 90 && lypOut() && !lypOut().at; g++) { calm(); const n = step1(s); if (n) { const o = entAt(n[0], n[1]); if (o) swapEnt(P, o); else { P.x = n[0]; P.y = n[1]; } } endTurn(); }
        ok(HEAD && lypOut() && lypOut().at && headRows()[0][0].label === W.dp[i][0][0], `${id} 沒走到 ${s[2]}：${g} 步 ${S.t - t0} 分 ${lastLog()}`); if (HEAD) headDo('lyp_p0'); ok(lyPts(id) === 460, `${id} ${s[2]} 走完不是 +60`); headClose();
      });
      // 四段場景
      for (const k of [2, 4, 6, 8]) { delete S.ly; const e = at(id, 10); lyAdd(id, 600); if (k === 8) { lySet(id, 1); lyAdd(id, 200); } lyRec(id).lypT = day(); lyRec(id).lypE = {}; for (const j of [2, 4, 6, 8]) if (j !== k) lyRec(id).lypE[j] = 1; interactPanel(e); ok(HEAD && HEAD._src.includes(W.ev[k].lines[0]) && headRows()[0].slice(0, 2).map(o => o.act).join() === 'lyp_p0,lyp_p1', `${id} ${k} 心的場景沒播：${HEAD && HEAD._src} 忙 ${whmBusy(e)}`); if (HEAD) headDo('lyp_p1'); ok(lyRec(id).lypE[k] === 1, `${id} ${k} 心沒記`); headClose(); }
      // 喜事：台子、毯子擺得出，主事人在，客人幾位
      { delete S.ly; lyAdd(id, 600); lySet(id, 1); lySet(id, 2); Object.assign(hunS(), { d: id, day: day(), lv: 2, map: W.map, st: 0, n: 0, to: [], kd: [], miss: 0 }, hunSite(id)); S.t = (S.hun.day - 1) * 1440 + (WHO[id] === 'fox' ? 1100 : 600); P.x = S.hun.door[0]; P.y = S.hun.door[1];
        const L = hunList(S.hun), n = (o) => L.filter(q => q[2] === o).length; ok(hunHere() && n(O.HUN_ALTAR) === 1 && n(O.HUN_MAT) === 8 && n(O.HUN_TABLE) >= 3, `${id} 喜事的台子擺不出 ${n(O.HUN_ALTAR)} ${n(O.HUN_MAT)} ${n(O.HUN_TABLE)}`); ok(!!hunHost(id), id + ' 沒有主事人');
        const G = hunGuests(); (window.OUT = window.OUT || []).push(`${W.n}：台子 ${S.hun.at}、桌 ${n(O.HUN_TABLE)}、主事 ${DEF[hunHost(id)].n}、客人 ${[...G.at.keys()].filter(q => q !== hunHost(id)).length}`); delete S.hun; delete S.ly; }
    }
    // 同行一天 +10（真的邀他一起走）
    S.heart = S.heart || {};
    { const e = at('qg_pilot', 10); S.heart.qg_pilot = { st: 2 }; e.aff = 40; while (!yfFree(e)) nextDay(); S.ly = { h: {}, cur: null, st: 0, since: 0, ex: {}, cool: 0, lypDay: day() }; yfJoin(e); ok(yfCur() === e, '肱燕沒跟來'); nextDay(); lypDaily(); lypDaily(); yfHome(e); ok(lyPts('qg_pilot') === LYP.BUDDY, '同行一天不是 +10 ' + lyPts('qg_pilot')); }
    return F;
  }, WHO));
  if (!process.env.ONLY) console.log((await p.evaluate(() => window.OUT)).join('\n'));
  if (F.length) console.log('資料：\n' + F.join('\n'));
  // ---- 真鍵盤：一位一位從兩顆心走到交往（日子與心數直接撥，按鍵都是真的） ----
  await boot();
  const shot = async (n) => { if (!SHOT) return; await p.waitForTimeout(400); await p.screenshot({ path: `${SHOT}/${n}.jpg`, type: 'jpeg', quality: 80 }); };
  const DIR = { '1,0': 'ArrowRight', '-1,0': 'ArrowLeft', '0,1': 'ArrowDown', '0,-1': 'ArrowUp' };
  for (const id of process.env.ONLY ? [process.env.ONLY] : Object.keys(WHO)) {
    const bad = (m) => F.push(`鍵盤 ${id}：${m}`);
    const wait = async () => { for (let i = 0; i < 12 && await p.evaluate(() => headWait()); i++) { await p.keyboard.press('Space'); await p.waitForTimeout(420); } };
    const press = async (act, arg) => { await p.waitForTimeout(60); await wait(); const i = await p.evaluate(([a, g]) => (HEAD ? headActive().findIndex(o => o.act === a && (g === undefined || o.arg === g)) : -1), [act, arg]); if (i < 0) return bad(`沒有 ${act}，有 ` + await p.evaluate(() => (HEAD ? headActive().map(o => o.act).join() : '沒開'))); await p.keyboard.press(String((i + 1) % 10)); await p.waitForTimeout(80); };
    const open = async () => { for (let i = 0; i < 4 && !(await p.evaluate(() => !!HEAD)); i++) { await p.keyboard.press(DIR[await p.evaluate((d) => { const e = lyEnt(d); return [Math.sign(e.x - P.x), e.x === P.x ? Math.sign(e.y - P.y) : 0].join(); }, id)]); await p.waitForTimeout(160); } };
    const day2 = (h, pts, ev) => p.evaluate(([d, h, n, ev]) => { nextDay(); at(d, h); const r = lyRec(d); if (n) r.p = n; if (ev) r.lypE = ev; }, [id, h, pts, ev]);
    await p.evaluate((d) => { delete S.ly; at(d, 10); }, id);
    await day2(10, 200); await open(); await wait(); await shot(id + '_1scene'); await press('lyp_p0'); await p.keyboard.press('Escape');
    // 邀約：挑第一處，照它的時段去
    // （路上撞到別人會開他的話，收掉、跟他換位子再走）
    const s0 = await p.evaluate((d) => HR[LY_WHO[d].spot[0][3]], id); await day2(s0, 400, { 2: 1, 4: 1 }); await open(); await press('lyp_go'); await press('lyp_date', 0);
    for (let i = 0; i < 110; i++) { const k = await p.evaluate((d) => { calm(); const o = lypOut(); if (HEAD && HEAD.e && HEAD.e.def !== d) { const q = HEAD.e; headClose(); swapEnt(P, q); } if (!o || o.at || HEAD) return null; const n = step1(LY_WHO[d].spot[0]); return n ? [n[0] - P.x, n[1] - P.y].join() : 'wait'; }, id); if (!k) break; await p.keyboard.press(DIR[k] || '.'); await p.waitForTimeout(110); }
    await wait(); await shot(id + '_2date'); await press('lyp_p0'); if (await p.evaluate((d) => !!lypOut() || lyPts(d) < 460, id)) bad('邀約沒走完 ' + await p.evaluate(() => lastLog())); await p.keyboard.press('Escape');
    // 六心場景 → 同心結 → 表白
    await day2(10, 600); await open(); await press('lyp_p0'); await p.keyboard.press('Escape');
    await p.evaluate(() => addItem('lyp_knot', 1)); await day2(10); await open(); await press('lyp_tell'); await wait(); await shot(id + '_3yes');
    const r = await p.evaluate((d) => [lyStage(d), HEAD && HEAD._src, LY_WHO[d].tell.yes], id); if (r[0] !== 1 || !r[1] || !r[1].includes(r[2])) bad('沒有交往 ' + r); await p.keyboard.press('Escape');
  }
  const fails = F.concat(errs); console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'love2 ok');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
