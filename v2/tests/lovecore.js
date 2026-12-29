// 第 52 批 情緣的共用入口（love.js）：讀不建檔、加減與上限、換一步與鉤子、有對象時別人的上限、分開的冷卻、開關、孩子不算
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.NO_TUT = 1; window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof lyAdd === 'function');
  const F = await p.evaluate(() => {
    const F = [], ok = (c, m) => { if (!c) F.push(m); };
    const kid = Object.keys(DEF).find(id => !childOk(id)), [a, b2] = Object.keys(DEF).filter(id => DEF[id].n && childOk(id) && !LY_WHO[id]);
    const had = Object.keys(LY_WHO); LY_WHO[a] = { n: DEF[a].n }; LY_WHO[b2] = { n: DEF[b2].n }; LY_WHO[kid] = { n: DEF[kid].n };
    delete S.ly; ok(lyPts(a) === 0 && lyHearts(a) === 0 && !lyCur() && lyStage(a) === 0 && lyFree() && !S.ly, '只讀就建了存檔欄位');
    ok(lyIs(a) && !lyIs(kid) && !lyIs('沒有這個人'), '誰是對象認錯（孩子不算）'); ok(lyAdd(kid, 50) === 0 && !S.ly, '孩子加得進去');
    const log = []; LY_HOOKS.add.push((d, n, p0, w) => log.push(['add', d, n, p0, w])); LY_HOOKS.stage.push((d, st, old, w) => log.push(['st', d, st, old, w]));
    ok(lyAdd(a, 250, 'gift') === 250 && lyHearts(a) === 2 && log.length === 1 && log[0][4] === 'gift', '加情不對');
    ok(lyAdd(a, 900) === 350 && lyPts(a) === 600, '沒在一起時上限不是六顆心 ' + lyPts(a)); ok(lyAdd(a, -1000) === -600 && lyPts(a) === 0, '會扣到負的');
    lyAdd(a, 600); ok(lySet(a, 1, 'tell') && lyCur() === a && lyStage(a) === 1 && lyCap(a) === 800 && !lyFree(), '交往沒記上');
    ok(lyAdd(b2, 900) === 500 && lySet(b2, 1) === false && lyCur() === a, '有對象時別人沒封頂、或被換掉');
    ok(lySet(a, 3) && lySpouse() === a && lyCap(a) === 1000, '成親沒記上');
    const t = log.filter(x => x[0] === 'st'); ok(t.length === 2 && t[1][2] === 3 && t[1][3] === 1, '換一步的鉤子不對 ' + JSON.stringify(t));
    ok(lySet(a, 0, 'part') && !lyCur() && !lySpouse() && S.ly.ex[a] === day() && !lyFree() && lyCap(a) === 600, '分開沒記上、沒冷卻');
    S.ly.cool = day(); ok(lyFree(), '冷卻過了還不能');
    DEF[a].n += '換人'; ok(!lyIs(a) && lyPts(a) === 0, '換了人還算'); DEF[a].n = LY_WHO[a].n;
    lySet(a, 1); window.LY_OFF = 1; ok(!lyIs(a) && !lyCur() && lyAdd(a, 10) === 0, 'LY_OFF 關不掉'); window.LY_OFF = 0;
    ok(!/"_/.test(JSON.stringify(S.ly)) && JSON.parse(serialize()).ly.cur === a, '存檔裡沒有'); delete S.ly;
    for (const k of Object.keys(LY_WHO)) if (!had.includes(k)) delete LY_WHO[k]; LY_HOOKS.add.pop(); LY_HOOKS.stage.pop(); return F;
  });
  const fails = F.concat(errs); console.log(fails.length ? 'FAIL\n' + fails.join('\n') : 'lovecore ok');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
