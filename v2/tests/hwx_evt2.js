// 第 36 批 VF：海內・海外的事補完——照真的排程（HWX_FORCE.live，不用 REVT_FORCE）事會上場；事情裡的人站到該站的地方
// （大潮：甄綺羅的魚攤搬上大街、巢長生在泡水的貨邊；火併：馬小雀、蕭阿拴、巢長生站黑水那頭，尉遲渡岸站天星那頭；機關失控：肱鐵；逃亡夜傍晚：老鍾、啞姑到碼頭）；
// 大潮後灘上撿得到鱔、鼓氣魚、水菱；逃亡夜是「有人不想再換了」：陪老鍾坐，沒人逼他，他自己回去；事後的話照結果說；同面日認人的線索是說話習慣，面具底下照習慣說話
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  const r = await p.evaluate(() => {
    const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); }; closePanel(); window.CHAT_OFF = 1;
    const T = (d, h) => (d - 1) * 1440 + Math.round(h * 60);
    const peace = () => { closePanel(); headClose(); S.over = 0; S.arrest = null; P.wanted = 0; P.hp = maxHp(); P.fat = 0; P.sat = 90; for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const go = (m, x, y, t) => { peace(); S.t = t; if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; S.t = t; festSync(); festSync(); peace(); };
    const npc = (id) => S.ents.find(e => e.def === id && !e.dead);
    const anc = (id) => anchorOf(DEF[id], hour()).slice(1, 3).join();
    const find = (R, id, dd) => { for (let d = 30; d < 2000; d++) { const e = revtAt(R, d); if (e && e.id === id && e.day === dd) return d; } return 0; };
    const btns = (e) => { let o = []; for (const f of WK_TALK) o = o.concat(f(e) || []); return o; };
    // 1. 照種子排到的事：ACT_FAST 下不上場，HWX_FORCE.live 才上場
    const dT = find('haine', 'hwx_tide', 1); ok(dT > 0, '排程裡找不到大潮');
    go('heishui', 50, 40, T(dT, 10)); ok(!hwxOn('hwx_tide'), 'ACT_FAST 下大潮也上場了');
    window.HWX_FORCE = { live: 1 }; festSync(); ok(hwxOn('hwx_tide') && hwxOn('hwx_tide').day === 1, 'HWX_FORCE.live 下大潮沒上場');
    out.tide = [anc('hs2_fish'), anc('hs2_porter')];
    ok(anc('hs2_fish') === '60,40' && anc('hs2_porter') === '51,62', '大潮那天魚攤沒搬上大街、苦力頭沒在貨邊 ' + out.tide);
    ok(lnLines(npc('hs2_fish'), lnCtx()).some(x => x.raw === LN_NP.hs2_fish['revt.hwx_tide.on'][0]), '甄綺羅大潮那天沒說攤子搬了');
    // 第二天：灘上撿得到海味
    go('heishui', 14, 56, T(dT + 1, 8)); const got = [];
    for (const [x, y] of HWX_TIDE.flot) { if (OB[K(x, y)] !== O.HWX_FLOT) continue; const inv = {}; for (const id of ['hwx_eel', 'hwx_puffer', 'hwx_caltrop']) inv[id] = countItem(id); ODEF[O.HWX_FLOT].use(x, y); for (const id in inv) if (countItem(id) > inv[id]) got.push(id); }
    out.flot = got; ok(['hwx_eel', 'hwx_puffer', 'hwx_caltrop'].every(id => got.includes(id)), '大潮後灘上撿不到海味 ' + got);
    // 2. 火併：誰站哪
    const dF = find('haine', 'hwx_feud', 1); go('heishui', 50, 40, T(dF, 10));
    out.feud = ['hs2_thug', 'hs2_gate', 'hs2_porter', 'hs2_star'].map(anc);
    ok(out.feud.join('|') === '42,59|46,61|47,59|70,59', '火併那天的人沒站到兩頭 ' + out.feud);
    // 事後的話照結果：說和了
    hwxEvSt('hwx_feud').done = 'peace'; go('heishui', 50, 40, T(dF + 3, 10)); out.feudPost = hwxPostLine('hs2_porter');
    ok(/說和/.test(out.feudPost || ''), '說和了以後苦力頭沒照結果說 ' + out.feudPost);
    ok(hwxPostLine('hs2_star') !== hwxPostLine('hs2_porter') && hwxPostLine('hs2_wine'), '事後的話不分人');
    // 3. 機關失控：肱鐵守在街上；沒人修的話跟修好的話不一樣
    const dH = find('haiwai', 'hwx_haywire', 1); go('qigong', 70, 40, T(dH, 10)); ok(anc('qg_test') === '80,37', '機關失控那天肱鐵沒到街上 ' + anc('qg_test'));
    go('qigong', 70, 40, T(dH + 3, 10)); const hy0 = hwxPostLine('qg_test');
    ok(/慢半拍/.test(hy0 || ''), '沒人修的事後的話不對 ' + hy0);
    // 4. 逃亡夜：傍晚老鍾、啞姑到碼頭；陪他坐，沒人逼他，他自己回去；事後他記得
    ok(/不想再換/.test(REVT.hwx_flee.what) && /沒有人攔/.test(REVT.hwx_flee.what) && REVT.hwx_flee.tag().includes('不想再換'), '逃亡夜的說法沒改');
    const dL = find('haiwai', 'hwx_flee', 1); go('sanshen', 57, 11, T(dL, 17));
    ok(anc('ss3_old') === '57,9' && anc('ss3_mute') === '59,10', '逃亡夜傍晚老鍾、啞姑沒到碼頭 ' + anc('ss3_old'));
    const old = npc('ss3_old'); old.x = 57; old.y = 9; ok(btns(old).some(o => o.act === 'hwx_sit'), '碼頭上的老鍾沒有「陪他坐一會」');
    const c = { line: '' }; WK_ON.hwx_sit.call(c, old); ok(/今天先不走/.test(c.line) && hwxEvSt('hwx_flee').sat, '陪坐不對 ' + c.line);
    S.t = T(dL, 12); ok(anc('ss3_old') !== '57,9', '中午老鍾也在碼頭');
    go('sanshen', 57, 11, T(dL + 3, 10)); ok(/陪我坐/.test(hwxPostLine('ss3_old') || ''), '事後老鍾不記得你陪他');
    // 5. 同面日：認人的線索是說話的習慣；面具底下照習慣說
    window.HWX_FORCE = null;
    ok(HWX_TMT.length >= 5 && HWX_TMT.every(t => /說|問|數|開口|句/.test(t.d) && LN_NP[t.id] && LN_NP[t.id]['fest.hwx_same.on']), '認人的線索不是說話習慣，或那人同面日沒話');
    const sd = (() => { for (let d = 1; d < 800; d++) { S.t = T(d, 12); if (flOn('hwx_same')) return d; } return 0; })();
    go('sanshen', 56, 34, T(sd, 12)); ok(hwxSame(), '同面日沒到');
    const inn = npc('ss3_inn'); let hit = 0; for (let i = 0; i < 40; i++) { S.t += 1; const l = talkLine(inn); if (LN_NP.ss3_inn['fest.hwx_same.on'].some(x => l.includes(x))) hit++; }
    out.same = hit; ok(hit >= 10, '同面日白嫂不照習慣說話 ' + hit);
    return { fail, out };
  });
  console.log(JSON.stringify(r.out)); const bad = r.fail.concat(errs);
  if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exitCode = 1; } else console.log('PASS hwx_evt2');
  await b.close();
})();
