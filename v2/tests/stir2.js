// V2-JE 鎮上事件補齊（stir2.js）：九件事各強制開一次，走處理好的路與沒人管的路；孩子只有照顧類按鈕、從不受傷；
// 入了拜裂教不出守壇；大事件期間不起中事件；STIR2_RAND 才自己擲；城況、價錢、差事的牽連；存檔讀檔；說明頁；左上角一行。
// 截圖存到 /tmp/v2je/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2je'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; window.STIR_OFF = true; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${SHOT}/t_${n}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500;
    window.ENDS = []; STIR_END.push((v, r) => ENDS.push(v.id + ':' + r));
    window.T = {
      // 換圖、定時間（第 d 天 h 點），清掉所有鎮上動靜
      reset(map, x, y, d, h) {
        P.sat = 80; P.hp = maxHp(); headClose(); closePanel();
        if (S.stir) for (const v of S.stir.ev.slice()) stirEnd(v, 'x'); S.stir = null; S.ents = S.ents.filter(e => !e.sev);
        if (map && mapId() !== map) gotoMap(map, x, y);
        if (x != null) { P.x = x; P.y = y; }
        if (d != null) S.t = d * 1440 + (h ?? 10) * 60;
        S.ents = S.ents.filter(e => e.k !== 'mon'); stirSync(); ENDS.length = 0; window.STIR_ROLL = undefined; P.gold = 500;
      },
      ev: (id) => S.stir && S.stir.ev.find(v => v.id === id),
      who: (v, def) => S.ents.find(e => e.sev === v.key && e.def === def && !e.dead),
      all: (v, def) => S.ents.filter(e => e.sev === v.key && e.def === def && !e.dead),
      near(e) { for (const [dx, dy] of DIRS) { const x = e.x - dx, y = e.y - dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; return true; } } return false; },
      labels(e) { T.near(e); UI.interact(e); if (!HEAD) return []; const r = HEAD.rows()[0].map(o => o.label); return r; },
      press(e, re) {
        T.near(e); UI.interact(e); if (!HEAD) return 'nohead';
        const rows = HEAD.rows(), b = rows[0].find(o => re.test(o.label));
        if (!b) return 'nobtn:' + rows[0].map(o => o.label).join('|');
        if (b.dis) return 'dis:' + b.label;
        HEAD.on[b.act].call(HEAD); headClose(); return b.label;
      },
      expire(v) { v.until = day() - 1; stirDawn(); },
      // 季 s（0 春…3 冬）第 n 日是第幾天
      dayOf(s, n) { const y0 = TM.yearOf(S.t); let d = Math.floor(S.t / 1440); while (TM.seasonOf(d * 1440) !== s || TM.dayOfSeason(d * 1440) !== n || TM.yearOf(d * 1440) < y0) d++; return d; },
      kill(v) { for (const m of S.ents.filter(m => m.sev === v.key && m.k === 'mon' && !m.dead)) killEnt(m, P); },
      clean() { for (let i = 0; i < 90 && S.ents.some(e => e.sev && !e.dead); i++) passTime(1, { safe: 1 }); return !S.ents.some(e => e.sev && !e.dead); }
    };
  });
  const R = {};

  // 稅卡加徵（灰窯）：稅吏、四個排隊的人、稅卡桌；代繳當天撤；放著不管五天後自己撤，期間稅收 ×1.2、繁榮 −1
  R.levy = await ev(() => {
    T.reset('wild', 87, 23, 10); const v = stirStart('levy'), n = S.ents.filter(e => e.sev === v.key).length, desk = OB[K(87, 20)] === O.JTAX;
    return { n, desk, off: jeOff('huiyao') };
  });
  await shot('levy');
  R.levy2 = await ev(() => {
    const v = T.ev('levy'), g = P.gold, lab = T.press(T.who(v, 'je_tax'), /代繳/), paid = g - P.gold, e1 = ENDS.slice();
    T.reset('wild', 87, 23, 11); const v2 = stirStart('levy'), lab2 = T.press(T.who(v2, 'je_tax'), /說情/); T.expire(v2);
    return { lab, paid, e1, lab2, e2: ENDS.slice(), deskGone: OB[K(87, 20)] !== O.JTAX, clean: T.clean(), off: jeOff('huiyao') };
  });
  ok(R.levy.n === 5 && R.levy.desk && R.levy.off.P === -1 && R.levy.off.tax === 1.2, 'levy ' + JSON.stringify(R.levy));
  ok(R.levy2.paid === 40 && R.levy2.e1.includes('levy:ok') && /說情/.test(R.levy2.lab2) && R.levy2.e2.includes('levy:quiet') && R.levy2.deskGone && R.levy2.off.P === 0, 'levy2 ' + JSON.stringify(R.levy2));

  // 加徵中的城況日結：稅收比沒加徵時多
  R.levyTax = await ev(() => {
    T.reset('wild', 87, 23, 12); const W = twS(), s0 = JSON.stringify(W);
    twTick(day()); const t0 = twOf('huiyao').T, p0 = twOf('huiyao').P;
    Object.assign(W, JSON.parse(s0)); stirStart('levy'); twTick(day()); const t1 = twOf('huiyao').T, p1 = twOf('huiyao').P;
    return { t0, t1, p0, p1 };
  });
  ok(R.levyTax.t1 > R.levyTax.t0 && R.levyTax.p1 < R.levyTax.p0, 'levyTax ' + JSON.stringify(R.levyTax));

  // 窯稅之爭：查私礦（窯幫翻臉、五天沒差事）；放著不管收場
  R.kiln = await ev(() => {
    T.reset('wild', 86, 8, 14); const v = stirStart('kiln'), n = S.ents.filter(e => e.sev === v.key).length;
    return { n };
  });
  await shot('kiln');
  R.kiln2 = await ev(() => {
    const v = T.ev('kiln'), lab = T.press(T.who(v, 'je_acct'), /查私礦/), e1 = ENDS.slice(), offers = guildOffers('yaobang').length;
    T.reset('wild', 86, 8, 15); window.STIR_ROLL = 0; const v2 = stirStart('kiln'), lab2 = T.press(T.who(v2, 'je_mhead'), /調停/), e2 = ENDS.slice();
    T.reset('wild', 86, 8, 16); const v3 = stirStart('kiln'); T.expire(v3);
    return { lab, e1, offers, lab2, e2, e3: ENDS.slice(), clean: T.clean() };
  });
  ok(R.kiln.n === 5 && R.kiln2.e1.includes('kiln:ok') && R.kiln2.offers === 0 && R.kiln2.e2.includes('kiln:ok') && R.kiln2.e3.some(x => /kiln:(neglect|quiet)/.test(x)) && R.kiln2.clean, 'kiln ' + JSON.stringify([R.kiln, R.kiln2]));

  // 巡邏衝突：助巡邏 → 三個劫匪，打倒就成；通風報信是輕惡；放著不管兩點出門、打完照勝算收場
  R.patrol = await ev(() => { T.reset('wild', 84, 41, 20); const v = stirStart('patrol'); return { capt: !!T.who(v, 'je_capt'), band: T.all(v, 'je_band').length }; });
  await shot('patrol');
  R.patrol2 = await ev(() => {
    const v = T.ev('patrol'), lab = T.press(T.who(v, 'je_capt'), /助巡邏/), foes = S.ents.filter(m => m.sev === v.key && m.k === 'mon' && !m.dead).length; T.kill(v); const e1 = ENDS.slice();
    T.reset('wild', 84, 41, 21); const v2 = stirStart('patrol'), k0 = P.karma, lab2 = T.press(T.who(v2, 'je_band'), /通風報信/), e2 = ENDS.slice(), k1 = P.karma;
    T.reset('wild', 84, 41, 22, 13); const v3 = stirStart('patrol'); let n = 0; while (n++ < 600 && stEv(v3.key)) passTime(1, { safe: 1 });
    return { lab, foes, e1, lab2, e2, dk: k1 - k0, march: v3.d.march, clash: !!v3.d.clash, e3: ENDS.slice(), mins: n };
  });
  ok(R.patrol.capt && R.patrol.band === 3 && R.patrol2.foes === 3 && R.patrol2.e1.includes('patrol:ok') && R.patrol2.e2.includes('patrol:quiet') && R.patrol2.march && R.patrol2.clash && R.patrol2.e3.includes('patrol:quiet'), 'patrol ' + JSON.stringify([R.patrol, R.patrol2]));

  // 搶獵場：獸巢在三天以上才有；助山獵盟清巢（山獵盟聲望 +2）；助合獸門活捉（巢多留五天、山獵盟少一張差事）
  R.den = await ev(() => {
    T.reset('wild', 59, 61, 24); dynSpawn('den', { slot: 1 }); for (const x of dySites()) x.born -= 5; for (const m of S.ents) if (m.site) m.gone = m.dead = 1; const s = STIR.den.site() || {};
    const v = stirStart('den'); return { hunter: T.all(v, 'je_hunter').length, hes: T.all(v, 'je_hes').length, site: v.d.site === s.id };
  });
  await shot('den');
  R.den2 = await ev(() => {
    const v = T.ev('den'), r0 = gd('shanlie').rep, lab = T.press(T.who(v, 'je_hunter'), /助山獵盟/), foes = S.ents.filter(m => m.sev === v.key && m.k === 'mon' && !m.dead).length; T.kill(v);
    const e1 = ENDS.slice(), dr = (gd('shanlie').rep) - r0;
    T.reset('wild', 59, 61, 25); if (!dynSpawn('den', { block: 'sj' })) dynSpawn('den', { block: 'yj' }); for (const x of dySites()) x.born -= 5; for (const m of S.ents) if (m.site) m.gone = m.dead = 1; const s = STIR.den.site();
    const v2 = stirStart('den'), h = T.who(v2, 'je_hes'); if (h) placeNear(P, h.x - 1, h.y); const lab2 = h ? T.press(h, /活捉/) : 'nohes:' + JSON.stringify(dySites().map(x => [x.kind, x.st, x.b, x.held].join()));
    return { lab, foes, e1, dr, lab2, held: s && s.held, shStop: jeX().shStop >= day(), e2: ENDS.slice() };
  });
  ok(R.den.hunter === 2 && R.den.hes === 2 && R.den.site && R.den2.foes === 2 && R.den2.e1.includes('den:ok') && R.den2.dr === 2 && R.den2.held === 'hes' && R.den2.shStop && R.den2.e2.includes('den:quiet'), 'den ' + JSON.stringify([R.den, R.den2]));

  // 擾祭：白天守壇是灰的；夜裡有鬼祟的人；守壇（骰子不出事）→ 成；入了拜裂教不出守壇；不管收場
  R.rite = await ev(() => {
    T.reset('wild', 66, 30, 27, 10); const v = stirStart('rite'), day1 = T.press(T.who(v, 'je_keep'), /守壇/);
    S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; passTime(2, { safe: 1 });
    return { day1, lurk: T.all(v, 'je_cultl').length, censer: OB[K(64, 29)] === O.JCENSER };
  });
  await shot('rite');
  R.rite2 = await ev(() => {
    const v = T.ev('rite'); window.STIR_ROLL = 1; const lab = T.press(T.who(v, 'je_keep'), /守壇/), e1 = ENDS.slice();
    T.reset('wild', 66, 30, 28, 21); const v2 = stirStart('rite'); window.STIR_ROLL = 0; const lab2 = T.press(T.who(v2, 'je_keep'), /守壇/), foes = S.ents.filter(m => m.sev === v2.key && m.k === 'mon' && !m.dead).length; T.kill(v2); const e2 = ENDS.slice();
    T.reset('wild', 66, 30, 29, 21); const ci = evS().in; evS().in = 'cult'; const v3 = stirStart('rite'), labs = T.labels(T.who(v3, 'je_keep')); headClose(); evS().in = ci;
    T.expire(v3);
    return { lab, e1, lab2, foes, e2, labs, e3: ENDS.slice() };
  });
  ok(/^dis:/.test(R.rite.day1) && R.rite.lurk === 2 && R.rite.censer && R.rite2.e1.includes('rite:ok') && R.rite2.foes === 2 && R.rite2.e2.includes('rite:ok') && !R.rite2.labs.some(l => /守壇/.test(l)) && R.rite2.labs.some(l => /報鴉衛/.test(l)) && R.rite2.e3.some(x => /rite:(neglect|quiet)/.test(x)), 'rite ' + JSON.stringify([R.rite, R.rite2]));

  // 天星大集（官道驛站）：攤子、管事、趕集的；押貨一天一趟；騾車九折、收購加一成；散了灰窯繁榮 +1 五天
  R.fair = await ev(() => { T.reset('guandao', 72, 48, 30); const v = stirStart('fair'); return { stew: !!T.who(v, 'je_stew'), buy: S.ents.filter(e => e.sev === v.key).length, stalls: [[64, 45], [66, 45], [68, 45], [77, 46], [79, 46]].filter(([x, y]) => OB[K(x, y)] === O.JFSTALL).length }; });
  await shot('fair');
  R.fair2 = await ev(() => {
    const v = T.ev('fair'), g = P.gold, lab = T.press(T.who(v, 'je_stew'), /押貨/), dg = P.gold - g, again = T.press(T.who(v, 'je_stew'), /押貨/);
    const pd = S.ents.find(e => shopOf(e) === 'yz_peddler'), pm = pd ? PRICE_MULTS.reduce((m, f) => m * f(pd, 'bread'), 1) : null, sm = pd ? SELL_MULTS.reduce((m, f) => m * f(pd, 'bread'), 1) : null;
    T.expire(v); return { lab, dg, again, pm, sm, e: ENDS.slice(), fairP: jeX().fairP >= day(), off: jeOff('huiyao').P, clean: T.clean() };
  });
  ok(R.fair.stew && R.fair.buy === 5 && R.fair.stalls === 5 && R.fair2.dg === 15 && /^dis:/.test(R.fair2.again) && R.fair2.pm != null && Math.abs(R.fair2.pm - 0.9) < 0.2 && R.fair2.sm >= 1.1 && R.fair2.e.includes('fair:quiet') && R.fair2.fairP && R.fair2.off === 1 && R.fair2.clean, 'fair ' + JSON.stringify([R.fair, R.fair2]));

  // 偷魚的孩子（官道關市）：孩子頭上只有三個照顧類按鈕；帶他找大人 → 難民棚的娘；放他走；孩子從不受傷
  R.kid = await ev(() => { T.reset('guandao', 29, 40, 31); const v = stirStart('kid'); passTime(4, { safe: 1 }); return { kid: !!T.who(v, 'je_kid'), fm: !!T.who(v, 'je_fishm'), fish: OB[K(33, 37)] === O.JFISH }; });
  await ev(() => { const v = T.ev('kid'); T.near(T.who(v, 'je_kid')); UI.interact(T.who(v, 'je_kid')); UI.refresh(); });
  await shot('kid');
  R.kid2 = await ev(() => {
    headClose(); const v = T.ev('kid'), k = T.who(v, 'je_kid'), labs = T.labels(k); headClose();
    const lab = T.press(k, /找大人/), mom = !!v.d.mom, e1 = ENDS.slice();
    T.reset('guandao', 29, 40, 32); const v2 = stirStart('kid'), lab2 = T.press(T.who(v2, 'je_kid'), /放他走/), e2 = ENDS.slice();
    T.reset('guandao', 29, 40, 33); const v3 = stirStart('kid'), g = P.gold, lab3 = T.press(T.who(v3, 'je_fishm'), /付魚錢/), dg = g - P.gold, e3 = ENDS.slice();
    T.reset('guandao', 29, 40, 34); const v4 = stirStart('kid'); for (let i = 0; i < 60; i++) passTime(2, { safe: 1 }); const kd = T.who(v4, 'je_kid'); T.expire(v4);
    return { labs, lab, mom, e1, lab2, e2, lab3, dg, e3, alive: !!kd && !kd.down, e4: ENDS.slice(), hurt: (window.CHILD_HURT || []).slice() };
  });
  ok(R.kid.kid && R.kid.fm && R.kid.fish && R.kid2.labs.length === 3 && R.kid2.labs.every(l => /放他走|替他付錢|找大人/.test(l)) && R.kid2.mom && R.kid2.e1.includes('kid:ok') && R.kid2.e2.includes('kid:quiet') && R.kid2.dg === 2 && R.kid2.e3.includes('kid:ok') && R.kid2.alive && R.kid2.e4.includes('kid:quiet') && !R.kid2.hurt.length, 'kid ' + JSON.stringify([R.kid, R.kid2]));

  // 稅卡加徵（渡陰關樓門口）
  R.levyDy = await ev(() => { T.reset('guandao', 16, 40, 35); const v = stirStart('levyDy'); return { n: S.ents.filter(e => e.sev === v.key).length, desk: OB[K(15, 37)] === O.JTAX, off: jeOff('duyin').tax }; });
  await shot('levyDy');
  ok(R.levyDy.n === 5 && R.levyDy.desk && R.levyDy.off === 1.2, 'levyDy ' + JSON.stringify(R.levyDy));

  // 入冬囤糧：秋 26 日起兩鎮各一件；交糧一天最多五件、價 ×1.3；乾餅 ×1.2；收滿十件不鬧糧荒、冬天頭十天繁榮 +1
  R.stock = await ev(() => {
    const d = T.dayOf(2, 26); T.reset('wild', 82, 23, d); window.STIR_OFF = false; window.STIR2_RAND = 1; window.STIR_ROLL = 1; stirDawn(); window.STIR_OFF = true; window.STIR2_RAND = undefined; window.STIR_ROLL = undefined;
    const v = T.ev('stock'); addItem('bread', 7); const g = P.gold, lab = T.press(T.who(v, 'je_grain'), /交糧/), dg = P.gold - g, again = T.press(T.who(v, 'je_grain'), /交糧|收滿/);
    jeX().stock.got.huiyao = 10; const fam = STIR.famine.p();
    const mk = S.ents.find(e => shopOf(e) === 'hy_market'), pm = mk ? PRICE_MULTS.reduce((m, f) => m * f(mk, 'bread'), 1) : null;
    return { on: !!v, porters: v ? T.all(v, 'je_porter').length : 0, lab, dg, again, got: jeX().stock.day['huiyao@' + day()], fam, pm, grain: OB[K(79, 20)] === O.JGRAIN };
  });
  await shot('stock');
  R.stock2 = await ev(() => { const d = T.dayOf(3, 2); S.t = d * 1440 + 600; return { off: jeOff('huiyao').P }; });
  ok(R.stock.on && R.stock.porters === 2 && /交糧/.test(R.stock.lab) && R.stock.dg > 0 && R.stock.got === 5 && /^dis:/.test(R.stock.again) && R.stock.fam === 0 && R.stock.pm != null && R.stock.pm >= 1.19 && R.stock.grain && R.stock2.off === 1, 'stock ' + JSON.stringify([R.stock, R.stock2]));

  // 春耕缺人：春 1 日起；幫藥田 12 兩加止血草 ×2，藥田一段段下苗；十天沒幫到兩次，止血草貴到春天結束
  R.spring = await ev(() => {
    const d = T.dayOf(0, 1); T.reset('wild', 30, 63, d); window.STIR_OFF = false; window.STIR2_RAND = 1; window.STIR_ROLL = 1; stirDawn(); window.STIR_OFF = true; window.STIR2_RAND = undefined; window.STIR_ROLL = undefined;
    const v = T.ev('spring'); passTime(2, { safe: 1 });
    return { on: !!v, farmer: v && !!T.who(v, 'je_farmer'), furrow: OB[K(24, 64)] === O.JFURROW };
  });
  await shot('spring');
  R.spring2 = await ev(() => {
    const v = T.ev('spring'), g = P.gold, h = countItem('herb_zx'), lab = T.press(T.who(v, 'je_farmer'), /幫藥田/), dg = P.gold - g, dh = countItem('herb_zx') - h;
    const again = T.press(T.who(v, 'je_farmer'), /幫藥田/); T.expire(v);
    return { lab, dg, dh, again, n: jeX().spring.n, e: ENDS.slice(), herbUp: !!jeX().herbUp };
  });
  ok(R.spring.on && R.spring.farmer && R.spring.furrow && R.spring2.dg === 12 && R.spring2.dh === 2 && /^dis:/.test(R.spring2.again) && R.spring2.n === 1 && R.spring2.e.includes('spring:quiet') && R.spring2.herbUp, 'spring ' + JSON.stringify([R.spring, R.spring2]));

  // 大事件期間：同鎮不起新的中事件；ACT_FAST 下沒有 STIR2_RAND 不自己擲；有了就會擲
  R.busy = await ev(() => {
    T.reset('wild', 83, 42, 40); const eb = window.evtBusy; window.evtBusy = (t) => t === 'huiyao';
    const r = { kiln: canStart('kiln'), patrol: canStart('patrol'), fairJ: jeCanStart('fair') }; window.evtBusy = eb; r.kilnFree = canStart('kiln'); return r;
  });
  ok(!R.busy.kiln && !R.busy.patrol && R.busy.kilnFree, 'busy ' + JSON.stringify(R.busy));
  R.auto = await ev(() => {
    T.reset('guandao', 29, 40, 41); S.renlu = S.renlu || {}; const ppl0 = S.renlu.ppl; S.renlu.ppl = [{ at: 'camp' }, { at: 'camp' }, { at: 'camp' }, { at: 'camp' }];
    window.STIR_OFF = false; window.STIR_ROLL = 0; stir2Dawn(); const off = S.stir ? S.stir.ev.length : 0;
    window.STIR2_RAND = 1; stir2Dawn(); const on = S.stir ? S.stir.ev.map(v => v.id) : [];
    window.STIR_OFF = true; window.STIR2_RAND = undefined; S.renlu.ppl = ppl0; return { off, on };
  });
  ok(R.auto.off === 0 && R.auto.on.includes('kid'), 'auto ' + JSON.stringify(R.auto));

  // 存檔讀檔：事件、場上的人、je 欄位都留著；舊檔沒有 je 欄位也補得回來
  R.save = await ev(() => {
    T.reset('wild', 87, 23, 42); const v = stirStart('levy'); jeX().fairP = day() + 3; const ok1 = loadState(serialize());
    const v2 = stEv(v.key), r = { ok1, has: !!v2, ents: S.ents.filter(e => e.sev && !e.dead).length, fairP: jeX().fairP, v: S.v };
    delete S.stir.x.je; r.def = jeX().fairS && typeof jeX().fairS === 'object' && jeX().day && 1; return r;
  });
  ok(R.save.ok1 && R.save.has && R.save.ents === 5 && R.save.fairP > 0 && R.save.v === 3 && R.save.def === 1, 'save ' + JSON.stringify(R.save));

  // 說明頁、左上角一行
  R.ui = await ev(() => {
    const pg = helpPages().find(x => x[0] === '鎮上的事'); refreshHUD(); const el = document.querySelector('#tags .stirl');
    return { page: !!pg, cat: HELP_CAT['鎮上的事'], rows: pg ? (pg[1].match(/偷魚的孩子|天星大集|擾祭/g) || []).length : 0, tag: el && el.textContent };
  });
  ok(R.ui.page && R.ui.cat === 3 && R.ui.rows >= 3 && /稅卡加徵/.test(R.ui.tag || ''), 'ui ' + JSON.stringify(R.ui));

  console.log(JSON.stringify(R));
  console.log('ERRS', JSON.stringify(errs));
  if (fail.length || errs.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('OK');
  await b.close();
})();
