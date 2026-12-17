// V2-9K 南山的勢：朱雀軍、炎祝部、射日宗的差事牌都擺上了、門前走得通；地標（朱雀柱、長明火柱、水紋燈）在、不擋路；
// 改掛的舊玩法（巡街、護送祝火）接了牌上的差事會照舊開、做完算辦好；舊的人的鈕改成指路；
// 三個儀式（試炮、火卜、迎日）時辰到了有訊息、人站到位；火卜的火色真的改熱漲；八件事件都開得起來、有擺設有人；S.nk 存讀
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
    const walk = (k) => { const o = OB[k]; return GR[k] !== G.WATER && GR[k] !== G.DEEP && (!o || o === O.DOOR || !ODEF[o].b); };
    const nearWalk = (x, y) => DIRS.some(([dx, dy]) => inb(x + dx, y + dy) && walk(K(x + dx, y + dy)));
    const blank = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n < 20; };
    // 1. 圖：每一件都畫得出來
    for (const id of ['NK_PHOENIX', 'NK_FIRECOL', 'NK_BUBOARD', 'NK_CARGO', 'NK_WLAMP', 'NK_BOOM']) { const o = O[id], s = OBJSPR[o]; ok(o >= 7410 && o <= 7459, id + ' 代號不在 7410–7459'); ok(s && s.v[0] && !blank(s.v[0][0]), id + ' 是空白'); }
    // 2. 差事牌：三家都有牌；每塊牌（有定點的）擺上了、旁邊走得到
    for (const f of ['zhuque', 'yanzhu', 'sheri']) ok(fqBoardsOf(f).length > 0, f + ' 沒有差事牌');
    const go = (m) => { const e = MAPS[m].entry; gotoMap(m, e[0], e[1]); festSync(); };
    for (const B of Object.values(FQ_B).filter(B => /^fq_(zq|yz|sr)_/.test(B.id) && B.x != null)) { go(B.m); ok(OB[K(B.x, B.y)] === O.FQ_BOARD, B.id + ' 沒擺上'); ok(nearWalk(B.x, B.y), B.id + ' 旁邊走不到'); }
    // 3. 地標
    go('zhennan'); ok(OB[K(NK_ZQ.pillar[0], NK_ZQ.pillar[1])] === O.NK_PHOENIX && nearWalk(NK_ZQ.pillar[0], NK_ZQ.pillar[1]), '朱雀柱沒擺或圍死了');
    go('yanzhou'); ok(OB[K(NK_YZ.col[0], NK_YZ.col[1])] === O.NK_FIRECOL && LIGHTS.some(L => L.o === O.NK_FIRECOL), '長明火柱沒擺或不亮');
    go('zhaoyao'); out.wl = NK_WL.length; ok(NK_WL.length >= 4, '水紋燈不到四盞 ' + NK_WL.length);
    S.t = day() * 1440 + 12 * 60; festSync(); const lit12 = LIGHTS.filter(L => L.nkw).length;
    S.t += 9 * 60; festSync(); const lit21 = LIGHTS.filter(L => L.nkw).length; ok(lit12 === 0 && lit21 === NK_WL.length, `水紋燈白天/晚上 ${lit12}/${lit21}`);
    // 4. 舊的人：鈕改成指路（灰的）
    go('zhennan'); const sl = S.ents.find(e => e.def === 'zn_shiling'); const b1 = sl && talkOpts(sl).find(x => x.act === 'zn_q1');
    ok(b1 && b1.dis && /差事牌/.test(b1.extra), '市令的巡街鈕沒改成指路 ' + JSON.stringify(b1));
    // 5. 改掛：巡街
    const force = (id) => { const T = FQ_T[id], X = fqS(); X.of[T.f] = [{ k: id + ':' + X.d, id, t: T.gen({ f: T.f, d: X.d, r: (j) => wr('t:' + id, X.d, j), pick: (a) => a[0] }) }]; X.took[T.f] = []; for (const f of ['zhuque', 'yanzhu', 'sheri']) fqFac(f).rep = () => 30; return fqTake(T.f, id + ':' + X.d, fqBoardsOf(T.f)[0].id); };
    force('zq_patrol'); const qp = nkQ('zq_patrol'); ok(qp && S.zn.q1 && S.zn.q1.fq === qp.id && S.zn.q1.st === 'on', '巡街差事沒開夜市巡街');
    Object.assign(S.zn.q1, { pp: 1, brawl: 1 }); nkTick(); ok(qp && qp.ok, '抓了扒手勸了架，差事沒辦好');
    // 6. 改掛：護送祝火
    go('yanzhou'); force('yz_ember'); const qe = nkQ('yz_ember'); ok(qe && S.yzu.esc && S.yzu.esc.fq === qe.id && countItem('yzu_ember') === 1, '護送祝火沒給火種燈');
    yzuEscArrive(qe.t.to2); ok(qe.ok && !S.yzu.esc && countItem('yzu_ember') === 0, '火種送到了差事沒辦好');
    const g0 = P.gold; fqClaim(qe, 'fq_yz_hall'); ok(P.gold > g0, '交差沒拿到錢');
    force('yz_ember'); const qe2 = nkQ('yz_ember') && fqAll().filter(q => q.fq === 'yz_ember' && !q.ok)[0]; yzuEscFail('火滅了。'); ok(qe2 && !S.quests.includes(qe2), '火滅了差事沒算失敗');
    // 7. 儀式：火卜
    S.t = day() * 1440 + 6 * 60 + 5; nkS().bu = -1; const l0 = S.log.length; mapTick({}); ok(S.log.slice(l0).some(l => /火卜台/.test(l.t)), '06:00 沒有火卜');
    const yz = S.ents.find(e => e.def === 'yzu_sihuo'); ok(yz && anchorOf(DEF.yzu_sihuo, 6)[1] === 78, '司火沒站到火卜台');
    window.NK_BU = 0; const h0 = yzuHeatRate(); window.NK_BU = 2; const h2 = yzuHeatRate(); window.NK_BU = null; out.heat = [h0, h2];
    ok(!(h0 > 0) || h2 > h0, '白火沒比赤火熱得快 ' + out.heat);
    // 試炮
    go('zhennan'); S.t = day() * 1440 + 20 * 60 + 5; nkS().boom = -1; const l1 = S.log.length; mapTick({}); festSync();
    ok(S.log.slice(l1).some(l => /試炮/.test(l.t)), '20:00 沒試炮'); ok(OB[K(NK_ZQ.boom[0], NK_ZQ.boom[1])] === O.NK_BOOM, '試射場沒有火光');
    S.t += 60; festSync(); ok(OB[K(NK_ZQ.boom[0], NK_ZQ.boom[1])] !== O.NK_BOOM, '火光沒收');
    // 迎日
    go('ganyuan'); S.t = day() * 1440 + 5 * 60 + 35; nkS().sun = -1; const l2 = S.log.length; mapTick({}); ok(S.log.slice(l2).some(l => /迎日/.test(l.t)), '05:30 沒迎日');
    // 8. 事件：八件都開得起來、有人有擺設
    S.t = day() * 1440 + 12 * 60; out.ev = {};
    for (const id of Object.keys(FE).filter(k => k.startsWith('fe_nk_'))) {
      const D = FE[id], m = Object.keys(D.at)[0]; go(m); const ev = feStart(id, m); festSync();
      const crew = ev ? S.ents.filter(e => D.crew.some(c => e.def === `fe_${c[0]}_${m}`)).length : 0, props = Object.keys(FE_CELLS).length;
      out.ev[id] = [crew, props]; ok(ev && crew === D.crew.length && props > 0, `${id} 開了沒人或沒擺設 ${crew}/${props}`);
      if (ev) feEnd(ev); festSync();
    }
    // 9. 存讀
    const sv = JSON.parse(JSON.stringify(S)); delete sv.nk; S.nk = undefined; ok(nkS().boom === -1 && nkS().bu === -1, '舊檔沒有 S.nk 時沒補上');
    return { fail, out };
  });
  console.log(JSON.stringify(r.out, null, 1));
  const fail = r.fail.concat(errs);
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exitCode = 1; } else console.log('OK fach_nanshan');
  await b.close();
})();
