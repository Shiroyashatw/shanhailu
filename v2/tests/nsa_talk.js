// 第 36 批 VB：南山北半（青丘、炎州、甘淵）的人。要角的份量（固定句、熟了的話、情境話各幾句、三件事各有立場）、
// 一般住戶與小孩、名字不重、句子不超長不重複；三件事進行中說自己的話、事後照結果說；炎州的天氣只說灰；
// 心事登記得對（四種都有、跨圖、兩段）、走得通一條；涂一滴的水九折；一搭一唱分圖、指名；狐面離開青丘就收
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }; headClose(); closePanel(); window.CHAT_OFF = 1;
    const MAPN = { qingqiu: 'qq2_', yanzhou: 'yzu_', ganyuan: 'gy2_' };
    const MAIN = { qingqiu: ['qq2_inn', 'qq2_scholar', 'qq2_winer', 'qq2_lamp', 'qq2_jader', 'qq2_pawner', 'qq2_oldw', 'qq2_fisher'],
      yanzhou: ['yzu_inn', 'yzu_waterman', 'yzu_jiaomei', 'yzu_minehead', 'yzu_cap', 'yzu_elder', 'yzu_dazhu', 'yzu_sihuo'],
      ganyuan: ['gy2_master', 'gy2_gate', 'gy2_coach', 'gy2_bowyer', 'gy2_disc', 'gy2_keeper', 'gy2_bowman', 'gy2_inn'] };
    const GUARD = ['yzu_zqg1', 'yzu_zqg2'], FOX = ['qq2_fox1', 'qq2_fox2', 'qq2_fox3'];
    const fill = (s) => String(s).replace('{fest}', '十二神祭・夏').replace('{why}', '替遺屬找回軍牌').replace('{who}', '王掌櫃').replace('{meet}', '冰釣會').replace('{name}', '某某');
    const keys = (id) => Object.keys(LN_NP[id] || {});
    // 1. 份量
    for (const m in MAPN) {
      const ids = Object.keys(DEF).filter(k => k.startsWith(MAPN[m]) && DEF[k].map === m), names = new Set(), said = new Map();
      for (const id of ids) {
        const d = DEF[id], kid = d.job === 'kid' || (d.look && d.look.kid), L = (d.lines || []).concat(d.warm || []);
        ok(!names.has(d.n), m + ' 名字重複 ' + d.n); names.add(d.n);
        ok(!/的(老闆娘|掌櫃|攤主)$/.test(d.n), id + ' 只有職稱沒有名字：' + d.n);
        for (const s of L.concat(keys(id).flatMap(k => LN_NP[id][k]))) {
          if (/^\$\{|\$\{/.test(s)) continue; const f = fill(s);
          ok(f.length <= 30, id + ' 句子太長：' + f); ok(!/——|undefined|OK|搞定|壓力/.test(f), id + ' 句子有禁用字：' + f);
          ok(!said.has(f) || said.get(f) === id, m + ' 同一句兩個人說：' + f + '（' + said.get(f) + '、' + id + '）'); said.set(f, id);
        }
        if (kid) { ok((d.lines || []).length >= 4 && !HEART[id] && !LN_NP[id], id + ' 小孩的話不對'); continue; }
        if (MAIN[m].includes(id)) {
          ok(d.lines.length >= 6 && d.lines.length <= 8 && (d.warm || []).length === 3, id + ' 要角的固定句／熟了的話份量不對 ' + [d.lines.length, (d.warm || []).length]);
          const k = keys(id);
          ok(k.length >= 10, id + ' 要角的情境話不到十個 ' + k.length);
          for (const ev of ['nsa_volc', 'nsa_fox', 'nsa_ecl']) ok(k.includes(`revt.${ev}.on`), id + ' 沒有 ' + ev + ' 的立場');
          ok(k.some(x => /^fest\.nsa_/.test(x)), id + ' 沒有本地節的話');
          ok(k.filter(x => x.startsWith('wx.')).length >= 2, id + ' 天氣的話不到兩種');
          ok(k.some(x => /^(dawn|open|noon|dusk|close|night|late)$/.test(x)), id + ' 沒有時辰的話');
          ok(k.filter(x => x.startsWith('you.')).length >= 2, id + ' 對你的話不到兩種');
          const vs = ['nsa_volc', 'nsa_fox', 'nsa_ecl'].map(ev => LN_NP[id][`revt.${ev}.on`][0]); ok(new Set(vs).size === 3, id + ' 三件事說同一句');
        } else if (GUARD.includes(id)) ok(new Set(d.lines).size >= 3, id + ' 兵的話不到三句');
        else if (FOX.includes(id)) ok(keys(id).includes('revt.nsa_fox.on') && keys(id).includes('night'), id + ' 狐面攤主沒有夜裡、狐火的話');
        else { ok(d.lines.length >= 4 && (d.warm || []).length >= 2 && keys(id).length >= 5, id + ' 一般住戶份量不對 ' + [d.lines.length, (d.warm || []).length, keys(id).length]); }
        if (HEART[id]) ok(keys(id).includes('heart.wait') && LN_NP[id]['heart.done'].length >= 2, id + ' 心事沒有 heart.wait／done 的話');
      }
      for (const k of ['spring', 'summer', 'autumn', 'winter']) ok(Object.keys(LN_REG[m]).some(x => x.startsWith(k)), m + ' 圖的話缺 ' + k);
    }
    // 2. 三件事：進行中說自己的立場；事後照結果
    const at = (m, x, y, hr) => { gotoMap(m, x, y); S.t = Math.floor(S.t / 1440) * 1440 + hr * 60; headClose(); };
    const raws = (id) => { const e = S.ents.find(q => q.def === id); return e ? lnLines(e, chatCtx()).map(x => x.raw) : []; };
    at('yanzhou', 50, 26, 10); SHL_TIME._force({ wx: 'fog' });
    window.REVT_FORCE = { id: 'nsa_volc', day: 2 };
    ok(raws('yzu_inn').includes(LN_NP.yzu_inn['revt.nsa_volc.on'][0]), '火山悶響時石嫂沒說她的話 ' + raws('yzu_inn').slice(0, 5));
    ok(!raws('yzu_inn').some(s => LN_GEN['revt.on'] && LN_GEN['revt.on'].includes(s)), '火山悶響借了通用的話');
    window.REVT_FORCE = { id: 'nsa_fox', day: 2 };
    ok(raws('yzu_waterman').includes(LN_NP.yzu_waterman['revt.nsa_fox.on'][0]), '狐火引路時炎州的涂一滴沒說青丘的事');
    window.REVT_FORCE = null;
    const rec0 = { start: day() - 3, end: day() - 1 }; nsaS().ro = {};
    window.NSA_FORCE = { after: Object.assign({ id: 'nsa_volc' }, rec0), volc: false };
    ok(nsaVoRes().res === 'erupt' && LN_REG.yanzhou['revt.nsa_volc.post'][0].includes('埋了'), '火山噴了之後的話不對 ' + LN_REG.yanzhou['revt.nsa_volc.post']);
    ok(LN_NP.yzu_villw['revt.nsa_volc.post'][0].includes('埋'), '紅葉嬸事後沒說根床埋了');
    nsaS().ro = {}; window.NSA_FORCE = { after: Object.assign({ id: 'nsa_volc' }, rec0), volc: true };
    ok(nsaVoRes().res === 'rumble' && !LN_REG.yanzhou['revt.nsa_volc.post'][0].includes('埋'), '只是悶響卻說埋了');
    nsaS().ro = {}; window.NSA_FORCE = { after: Object.assign({ id: 'nsa_fox' }, rec0) };
    ok(nsaFxRes().res === 'lost' && LN_NP.qq2_farmer['revt.nsa_fox.post'][0].includes('羊'), '狐火沒守住，果農沒說少了羊');
    window.NSA_FORCE = {}; nsaS().ro = {};
    // 3. 炎州的天氣：灰雨說自己的，平常的落灰不借通用的霧話
    const fogGen = new Set([].concat(LN_GEN['wx.fog'] || [], CHAT.fog || []));
    SHL_TIME._force({ wx: 'fog' }); ok(!raws('yzu_inn').some(s => fogGen.has(s)), '炎州說了通用的霧話');
    { let o = null; for (let y = 14; y < 40 && !o; y++) for (let x = 44; x < 70 && !o; x++) if (passable(x, y) && (P.x = x, P.y = y, outdoors()) && mdist({ x, y }, S.ents.find(q => q.def === 'yzu_inn')) > 0) o = [x, y]; const E = S.ents.find(q => q.def === 'yzu_inn'); if (o) { E.x = o[0] + 1; E.y = o[1]; } }
    SHL_TIME._force({ wx: 'heavyfog' }); ok(raws('yzu_inn').includes(LN_NP.yzu_inn['wx.heavyfog'][0]), '灰雨天石嫂沒說灰雨 ' + raws('yzu_inn').slice(0, 5));
    ok(!MAPS.yanzhou.noWxTalk, '炎州還是整層不說天氣');
    SHL_TIME._force({});
    // 4. 心事：四種都有、跨圖兩條以上、每圖一條兩段
    const H = Object.keys(HEART).filter(k => /^(qq2|yzu|gy2)_/.test(k)), kinds = new Set(), segs = (h) => { const a = []; for (let x = h; x; x = x.next) a.push(x); return a; };
    let cross = 0;
    for (const m in MAPN) {
      const hs = H.filter(k => k.startsWith(MAPN[m])), mk = new Set();
      ok(hs.length >= 4 && hs.length <= 6, m + ' 心事的數量不對 ' + hs.length); ok(hs.some(k => HEART[k].next), m + ' 沒有兩段的心事');
      for (const k of hs) for (const s of segs(HEART[k])) {
        const w = s.want, t = w.give ? 'give' : w.tell ? 'tell' : w.kill ? 'kill' : 'at'; mk.add(t); kinds.add(t);
        ok(s.t.length <= 8 && s.say && s.done, k + ' 心事的題太長或缺話');
        if (w.give) ok(ITEMS[w.give], k + ' 要的東西不存在 ' + w.give);
        if (w.kill) ok(FOE[w.kill], k + ' 要打的不存在 ' + w.kill);
        if (w.tell) ok(DEF[w.tell] && !(DEF[w.tell].look && DEF[w.tell].look.kid), k + ' 帶話的人不對 ' + w.tell);
        if (w.at) { gotoMap(w.at[0], w.at[1], w.at[2]); ok([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => passable(w.at[1] + a, w.at[2] + c)), k + ' 要去的地方走不到 ' + w.at); }
        if (s.gift && s.gift.item) ok(ITEMS[s.gift.item[0]], k + ' 謝禮不存在 ' + s.gift.item[0]);
        const other = w.at ? w.at[0] : w.tell ? DEF[w.tell].map : w.give ? (/^gy2_|r_nsa_zuiru/.test(w.give) && m !== 'ganyuan' ? 'x' : '') : '';
        if (other && other !== m) cross++;
      }
      ok(['give', 'tell', 'kill', 'at'].every(t => mk.has(t)), m + ' 心事四種沒到齊 ' + [...mk]);
    }
    ok(cross >= 2, '跨圖的心事不到兩條 ' + cross);
    // 走一條：涂一滴託看青丘的井，了結後水九折
    at('yanzhou', 50, 26, 10);
    const W = S.ents.find(e => e.def === 'yzu_waterman'); ok(W, '找不到涂一滴');
    if (W) {
      const ip = interactPanel; P.x = W.x; P.y = W.y + 1; W.aff = 15;
      const p0 = buyPrice(W, 'mask');
      interactPanel(W); headDo('ht_hear'); ok(S.heart.yzu_waterman && S.heart.yzu_waterman.st === 1, '涂一滴的心事沒聽到');
      headClose(); gotoMap('qingqiu', 68, 34); passTime(2, {}); ok(htReady('yzu_waterman'), '到了青丘的井不算');
      at('yanzhou', 50, 26, 10); const W2 = S.ents.find(e => e.def === 'yzu_waterman'); P.x = W2.x; P.y = W2.y + 1; interactPanel(W2); headDo('ht_done');
      ok(heartSt('yzu_waterman') === 'done' && buyPrice(W2, 'mask') < p0, '了結之後水鋪沒便宜 ' + [p0, buyPrice(W2, 'mask')]);
      ok(lnLines(W2, chatCtx()).some(x => LN_NP.yzu_waterman['heart.done'].includes(x.raw)), '了結之後沒有 heart.done 的話');
      headClose(); interactPanel = ip;
    }
    // 5. 一搭一唱
    const duo = CHAT_DUO.filter(d => ['qingqiu', 'yanzhou', 'ganyuan'].includes(d[4]));
    for (const m in MAPN) {
      const D = duo.filter(d => d[4] === m);
      ok(D.filter(d => d[3] && d[3].includes('>')).length >= 6, m + ' 指名的對子不到六組');
      ok(D.filter(d => !d[3] && ['any', 'rain', 'fog', 'wind', 'hot', 'cold', 'dawn', 'night', 'spring', 'summer', 'autumn', 'winter'].includes(d[0])).length >= 6, m + ' 本地家常不到六組');
      for (const d of D) { ok(d[1].length <= 18 && d[2].length <= 18, '一搭一唱太長 ' + d[1]); if (d[3] && d[3].includes('>')) for (const id of d[3].split('>')) ok(DEF[id] && DEF[id].map === m, '指名的人不在這張圖 ' + d[3]); }
    }
    for (const ev of ['nsa_volc', 'nsa_fox', 'nsa_ecl']) ok(duo.filter(d => d[0] === 'rv_' + ev).length >= 2, ev + ' 的一搭一唱不到兩組');
    at('ganyuan', 50, 50, 10); const A = S.ents.find(e => e.def === 'gy2_bowman'), B = S.ents.find(e => e.def === 'gy2_fletcher');
    const seen = new Set(); if (A && B) for (let i = 0; i < 80; i++) { const D = chatDuo(A, {}, B); if (D) seen.add(D[0]); }
    ok([...seen].some(s => s.includes('甘淵第二')), '弓鋪與箭匠的鬥嘴沒說出來 ' + [...seen]);
    // 6. 狐面離開青丘就收
    gotoMap('qingqiu', 72, 40); addItem('nsa_mask', 1); nsaS().mask = true; festSync(); ok(nsaS().mask, '青丘裡狐面被收了');
    gotoMap('yanzhou', 50, 26); festSync(); ok(!nsaS().mask && !stirTags().includes('戴著狐面'), '離開青丘還戴著狐面');
    return fail;
  });
  const bad = r.concat(errs.map(e => '頁面錯誤：' + e));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'PASS nsa_talk'); await b.close(); process.exit(bad.length ? 1 : 0);
})();
