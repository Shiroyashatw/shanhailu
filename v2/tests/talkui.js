// V2-RC 互動卡與路人泡泡：卡上的名字、職位、好感、按鈕與說明、灰掉的原因、數字鍵與 Esc、危險動作另一排、按鈕很多也排得下、卡不蓋住人；
// 路人泡泡的節流、情境句子（固定亂數）、不進日誌、事件的話一來就讓路、一搭一唱。截圖存到 /tmp/v2rc/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2rc'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a), key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(80); };
  const shot = async (n) => { await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60; SHL_TIME._force({ ev: null });
    window.T = {
      who: (id) => S.ents.find(e => e.def === id),
      open(id, pref) { const e = T.who(id); e.st = 'n'; for (const [dx, dy] of [pref || [0, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = e.x + dx, y = e.y + dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; break; } } interactPanel(e); return e; },
      txt: (sel) => { const el = hmEl.querySelector(sel); return el ? el.textContent : null; },
      rect: (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }
    };
  });

  // 1. 店主：名字、職位與所屬、好感、狀態；按鈕有說明；危險的另一排
  await ev(() => T.open('np_qian'));
  await p.waitForTimeout(150);
  const c1 = await ev(() => ({ cls: hmEl.className, nm: T.txt('.tc-who .nm'), rl: T.txt('.tc-who .rl'), fv: T.txt('.tc-who .fv'), fv2: T.txt('.tc-who .fv2'), st: T.txt('.tc-who .st'), img: !!hmEl.querySelector('.tc-who img[src^="data:"]'),
    bub: T.txt('.bub'), trade: T.txt('.hb[data-act="trade"] small'), gift: T.txt('.hb[data-act="gift"] small'), ident: [T.txt('.hb[data-act="ident"] small'), hmEl.querySelector('.hb[data-act="ident"]').disabled],
    dz: [...hmEl.querySelectorAll('.dz .hb')].map(x => x.dataset.act).join(), g: [...hmEl.querySelectorAll('.row.g .hb')].map(x => x.dataset.act).join(),
    kbd: [...hmEl.querySelectorAll('.hb')].map(x => (x.querySelector('kbd') || {}).textContent).join(), active: headActive().map(o => o.act).join() }));
  ok(c1.cls === 'tc' && c1.nm === '錢四海' && /天星分號掌櫃/.test(c1.rl) && /天星商會/.test(c1.rl) && c1.img, '店主的卡沒有名字、職位、所屬或頭像 ' + JSON.stringify(c1));
  ok(/♥/.test(c1.fv) && /\d/.test(c1.fv) && c1.fv2 && c1.st && c1.bub, '卡上沒有好感、等級、狀態或他說的話 ' + JSON.stringify(c1));
  ok(/收/.test(c1.trade) && /現在好感 \d+/.test(c1.gift) && c1.ident[1] && /沒有未鑑定/.test(c1.ident[0]), '按鈕的說明或灰掉的原因不對 ' + JSON.stringify(c1));
  ok(c1.dz === 'crime' && !/crime/.test(c1.g) && c1.active.endsWith('crime') && c1.kbd === c1.active.split(',').map((_, i) => i + 1).join(), '下手沒有分到最後一排，或數字不對 ' + JSON.stringify(c1));
  const cov = await ev(() => { const r = T.rect(hmEl), now = performance.now(), hit = (at) => { const [x, y, t] = placeAt(at, now); return x < r[2] && r[0] < x + t && y < r[3] && r[1] < y + t; };
    return { view: r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight, w: r[2] - r[0], e: hit(HEAD.e), p: hit(P) }; });
  ok(cov.view && cov.w >= 620 && !cov.e && !cov.p, '卡跑出畫面、太窄或蓋住人 ' + JSON.stringify(cov));
  await shot('1_shop');

  // 2. 數字鍵：1 交談；最後一個數字是下手，展開成紅色那一排，數字鍵改按那一排；Esc 先收那一排再關
  const t0 = await ev(() => { T.who('np_qian').talkDay = 0; return HEAD.line; });
  await key('Digit1');
  ok(await ev(() => T.who('np_qian').talkDay === day() && !!HEAD), '數字鍵 1 沒交談');
  await key('Digit' + await ev(() => headActive().findIndex(x => x.act === 'crime') + 1));   // 別的檔會加按鈕，下手排第幾個用找的
  const c2 = await ev(() => ({ sub: HEAD.sub, red: !!hmEl.querySelector('.row.sub.red'), steal: !!hmEl.querySelector('.row.sub [data-act="steal"] kbd'), act: headActive()[0].act, gHidden: getComputedStyle(hmEl.querySelector('.row.g')).display === 'none' }));
  ok(c2.sub === 1 && c2.red && c2.steal && c2.act === 'steal' && c2.gHidden, '下手沒有展開成紅色的一排 ' + JSON.stringify(c2));
  await shot('2_crime');
  await key('Escape'); ok(await ev(() => HEAD && !HEAD.sub), 'Esc 沒先收起下手');
  await key('Escape'); ok(await ev(() => !HEAD), 'Esc 沒關卡');

  // 3. 打烊：買賣灰掉並寫幾點開門；滑過按鈕有回饋（最下一行寫完整說明）
  await ev(() => { S.t = 10 * 1440 + 23 * 60; T.open('np_qian'); });
  const c3 = await ev(() => { const b = hmEl.querySelector('.hb[data-act="trade"]'); return { dis: b.disabled, why: b.querySelector('small').textContent }; });
  ok(c3.dis && /開門/.test(c3.why), '打烊時買賣沒灰掉或沒寫原因 ' + JSON.stringify(c3));
  await p.keyboard.press('Digit2'); ok(await ev(() => !PANEL), '灰掉的買賣按數字鍵還是開了');
  await p.hover('#onmap .hb[data-act="gift"]'); await p.waitForTimeout(80);
  ok(/送禮/.test(await ev(() => T.txt('.tl'))), '滑過按鈕最下一行沒寫說明');
  await shot('3_closed');
  await ev(() => { headClose(); S.t = 10 * 1440 + 10 * 60; });

  // 4. 按鈕很多的人（再加 8 個）：都在卡裡、卡在畫面裡；數字只標到 9
  await ev(() => { const e = T.open('np_liu'); const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); for (let i = 0; i < 8; i++) r[0].splice(2, 0, { act: 'x' + i, label: '多一個' + i, extra: '測試用的選項' }); return r; }; headRender(); });
  await p.waitForTimeout(150);
  const c4 = await ev(() => { const r = T.rect(hmEl), bs = [...hmEl.querySelectorAll('.hb')]; return { n: bs.length, inside: bs.every(x => { const q = T.rect(x); return q[0] >= r[0] && q[2] <= r[2] && q[3] <= r[3]; }), view: r[1] >= 0 && r[3] <= innerHeight, kbd: bs.filter(x => x.querySelector('kbd')).length, last: bs[bs.length - 1].dataset.act }; });
  ok(c4.n >= 15 && c4.inside && c4.view && c4.kbd === 9 && c4.last === 'crime', '按鈕很多時排不下 ' + JSON.stringify(c4));
  await shot('4_many');
  await ev(() => headClose());

  // 5. 好感變動：送禮後卡上顯示 +n
  await ev(() => { const e = T.open('np_baizhu'); addItem('bread', 1); giveGift(e, P.inv.findIndex(i => i.id === 'bread')); interactPanel(e, lastLog()); });
  ok(/\+\d/.test(await ev(() => T.txt('.tc-who .fv b') || '')), '送禮後好感沒顯示 +n');
  // 6. 走開就關（方向鍵）
  const away = await ev(() => DIRS.find(([dx, dy]) => passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)));
  await key({ '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' }[away.join(',')]);
  ok(await ev(() => !HEAD), '走開了卡還在');

  // 7. 路人泡泡：亂數固定；附近的人說一句、不寫日誌、節流（間隔、同一人、最多兩個）
  await ev(() => { const e = T.who('np_qian'); P.x = e.x + 2; P.y = e.y + 3; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++; });
  await p.waitForTimeout(300);   // 鏡頭跟上
  const c7 = await ev(() => {
    window.CHAT_OFF = 0; window.CHAT_RNG = () => 0.9 * 0.5; const n0 = S.log.length, now = performance.now(); CH_T = -1e9; CH_STEP = 9;
    const r1 = chatTick(now), bub = [...onmap.querySelectorAll(':scope > .bub.chat')].map(x => x.textContent);
    const r2 = chatTick(now + 100);   // 間隔不夠
    CH_STEP = 0; const r3 = chatTick(now + CH.GAP + 10);   // 沒走路、也沒站夠久
    CH_STEP = 9; for (const s of SAYS.slice()) sayDrop(s); const r4 = chatTick(now + CH.GAP + 20);   // 同一個人還在冷卻
    return { who: r1 && r1.map(eName), bub, log: S.log.length - n0, r2: !!r2, r3: !!r3, r4: r4 ? r4.map(eName) : null };
  });
  ok(c7.who && c7.bub.length === 1 && /^[「（]/.test(c7.bub[0]) && c7.log === 0, '附近的人沒說話、或寫進了日誌 ' + JSON.stringify(c7));
  ok(!c7.r2 && !c7.r3 && !(c7.r4 && c7.r4.includes(c7.who[0])), '路人泡泡沒節流 ' + JSON.stringify(c7));
  await shot('7_chat');
  // 最多兩個；事件的話一出來，閒聊的泡泡全收、而且不再冒
  const c8 = await ev(() => {
    const now = performance.now() + 1e6, e = T.who('np_qian'); for (const s of SAYS.slice()) sayDrop(s);
    for (const x of S.ents) if (x.k === 'npc') say(x, '「測試」', { chat: 1 });
    CH_T = -1e9; CH_STEP = 9; const many = chatTick(now);
    say(e, '「抓賊啊！」'); const left = SAYS.filter(s => s.chat).length, r = chatTick(now + 1e5);
    return { many: !!many, left, r: !!r, main: SAYS.filter(s => !s.chat).length };
  });
  ok(!c8.many && c8.left === 0 && !c8.r && c8.main === 1, '閒聊沒讓路給事件的話，或超過兩個 ' + JSON.stringify(c8));
  // 8. 情境句子
  const c9 = await ev(() => {
    const e = T.who('np_qian'), aff0 = e.aff, base = { stir: [] };
    const rain = chatLines(e, { rain: 1, stir: [] }), night = chatLines(e, { night: 1, stir: [] }), fire = chatLines(e, { stir: ['fire'] });
    e.aff = 40; const warm = chatLines(e, base); e.aff = aff0;
    P.wanted = 2; const wanted = chatLines(e, base); P.wanted = 0;
    P.stance = 1; const armed = chatLines(e, base); P.stance = 0;
    S.t = 10 * 1440 + 23 * 60; const ctxN = chatCtx().night; S.t = 10 * 1440 + 6 * 60; const ctxD = chatCtx().dawn; S.t = 10 * 1440 + 10 * 60;
    return { rain: rain.some(s => CHAT.rain.includes(s)), night: night.some(s => CHAT.night.includes(s)), fire: fire.some(s => CHAT.stir.fire.includes(s)),
      warm: warm.some(s => s.includes(P.name)), wanted: wanted.length && wanted.every(s => CHAT.wanted.includes(s)), armed: armed.some(s => CHAT.armed.includes(s)), ctxN: !!ctxN, ctxD: !!ctxD };
  });
  ok(Object.values(c9).every(Boolean), '情境句子不對 ' + JSON.stringify(c9));
  // 9. 一搭一唱：兩個人站得近，A 說一句 B 回一句
  const c10 = await ev(() => {
    for (const s of SAYS.slice()) sayDrop(s);
    const a = T.who('np_qian'), b = S.ents.find(x => x.k === 'npc' && x !== a && !isKid(x) && !DEF[x.def].guard && !x.dead);
    b.x = a.x + 1; b.y = a.y; b.st = 'n'; if (!passable(b.x, b.y)) { b.x = a.x - 1; }
    const now = performance.now() + 5e6; CH_T = -1e9; CH_STEP = 9; window.CHAT_RNG = () => 0.1;
    const r = chatTick(now); return { r: r && r.map(eName), bubs: SAYS.filter(s => s.chat).map(s => [eName(s.at), s.el.textContent]) };
  });
  ok(c10.r && c10.r.length === 2 && c10.bubs.length === 2 && c10.bubs[0][0] !== c10.bubs[1][0], '一搭一唱沒有兩個人各說一句 ' + JSON.stringify(c10));
  await shot('9_duo');

  console.log(JSON.stringify({ c1, c2, c3, c4, c7, c8, c9, c10 }));
  if (errs.length) console.log('ERRS', errs.slice(0, 5));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'ALL OK');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
