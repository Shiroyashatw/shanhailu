// V2-RG 互動輪盤：頭上泡泡的抬頭（名字、職位、五顆心）與細節小卡、圓鈕圍著人排成弧且不蓋住人與玩家、不出畫面不壓技能列、標籤平常藏著（滑過、Alt 才出來）、
// 數字鍵（第 10 顆是 0）、危險的在正下方、按了換一圈、Esc 先退回、做不了的變暗看得到原因、同一圈沒有重複的圖示（各種人）、很多顆排第二圈；
// V2-RC
// 路人泡泡的節流、情境句子（固定亂數）、不進日誌、事件的話一來就讓路、一搭一唱。截圖存到 /tmp/v2rc/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2rg'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
  const errs = [], fail = [], ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a), key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(80); };
  // 等畫面停下來（不是等固定毫秒）：圓鈕彈完（rgPop，開了 150ms 內重畫也會再彈）、鏡頭跟上玩家。機器忙時固定的 300–400ms 不夠，量到的是還在彈的鈕（車把式那段的 hitP）
  const settle = () => ev(async () => {
    for (let i = 0; i < 300; i++) {
      const c0 = camx + ',' + camy; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (!((HEAD && performance.now() - (HEAD._popT || 0) < 200) || hmEl.getAnimations({ subtree: true }).some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity) || camx + ',' + camy !== c0)) return;
    }
  });
  const shot = async (n) => { await p.waitForTimeout(150); await p.screenshot({ path: `${SHOT}/${n}.png` }); };
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60; SHL_TIME._force({ ev: null });
    S.flags.hbSeen = Object.fromEntries(Object.keys(HB).map(a => [a, 1]));   // 第 37 批 7D：頭一回見到的圓鈕會帶字；這支測的是見過之後的樣子
    window.T = {
      who: (id) => S.ents.find(e => e.def === id),
      skip: () => { while (headWait()) headNext(); },   // 第 31 批 PA：話超過一句要一句一句翻完，圓鈕才出來（等於多按幾下空白）
      open(id, pref) { const e = T.who(id); e.st = 'n'; for (const [dx, dy] of [pref || [0, 1], [0, 1], [0, -1], [1, 0], [-1, 0]]) { const x = e.x + dx, y = e.y + dy; if (passable(x, y) && !entAt(x, y)) { P.x = x; P.y = y; break; } } interactPanel(e); T.skip(); return e; },
      txt: (sel) => { const el = hmEl.querySelector(sel); return el ? el.textContent : null; },
      rect: (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }
    };
  });

  // 輪盤的幾何：每顆鈕的中心（相對他的中心）、跟他與玩家那一格有沒有疊到、整組在不在畫面裡、有沒有壓到技能列
  await ev(() => {
    T.geo = () => {
      const now = performance.now(), a = app.getBoundingClientRect(), box = (at) => { const [x, y, t] = placeAt(at, now); return [a.left + x, a.top + y, a.left + x + t, a.top + y + t]; };
      const hit = (r, q) => r[0] < q[2] && q[0] < r[2] && r[1] < q[3] && q[1] < r[3], E = box(HEAD.e), Pb = box(P), cx = (E[0] + E[2]) / 2, cy = (E[1] + E[3]) / 2;
      const bs = [...hmEl.querySelectorAll('.hb')].map(b => ({ b, r: T.rect(b) })), bub = T.rect(hmEl.querySelector('.rgs')), sk = T.rect($('status')), bar = T.rect($('bar'));
      const all = bs.map(x => x.r).concat([bub]), inView = all.every(r => r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight);
      const ang = bs.map(({ r }) => Math.round(Math.atan2((r[1] + r[3]) / 2 - cy, (r[0] + r[2]) / 2 - cx) * 180 / Math.PI));
      const dist = bs.map(({ r }) => Math.round(Math.hypot((r[1] + r[3]) / 2 - cy, (r[0] + r[2]) / 2 - cx)));
      return { n: bs.length, size: bs.map(x => Math.round(x.r[2] - x.r[0])), ang, dist, top: ang.filter(d => d < -25 && d > -155).length,
        hitE: bs.some(x => hit(x.r, E)) || hit(bub, E), hitP: bs.some(x => hit(x.r, Pb)) || hit(bub, Pb), inView, onBar: all.some(r => hit(r, sk) || hit(r, bar)),
        bubAbove: bub[3] <= E[1] + 2, acts: bs.map(x => x.b.dataset.act) };
    };
    T.vis = (b) => getComputedStyle(b.querySelector('.lb')).display !== 'none';
    T.icons = () => [...hmEl.querySelectorAll('.hb')].map(b => hbIcon(headActive().find(o => o.act === b.dataset.act) || { act: b.dataset.act }));
  });

  // 1. 店主：泡泡的抬頭有名字、職位、五顆心；細節小卡（所屬、好感數字與等級、在做什麼）；圓鈕的名字與小字在 DOM 裡、aria-label；危險的在正下方
  await ev(() => T.open('np_qian'));
  await settle();   // 圓鈕彈出去的動畫
  const c1 = await ev(() => ({ cls: hmEl.className, hd: T.txt('.rgh'), nm: T.txt('.rgh b'), hearts: T.txt('.rgh .hearts'), card: T.txt('.rgc'), cardHidden: getComputedStyle(hmEl.querySelector('.rgc')).display === 'none',
    bub: T.txt('.rgt'), trade: T.txt('.hb[data-act="trade"] small'), aria: hmEl.querySelector('.hb[data-act="trade"]').getAttribute('aria-label'), gift: T.txt('.hb[data-act="gift"] small'),
    portrait: !!hmEl.querySelector('.rgs img.rgp'),
    kbd: [...hmEl.querySelectorAll('.hb')].map(x => [x.dataset.act, (x.querySelector('kbd') || {}).textContent]), active: headActive().map(o => o.act), img: [...hmEl.querySelectorAll('.hb img')].every(i => i.width === 32 && getComputedStyle(i).imageRendering === 'pixelated') }));
  // 事情多的店主，鑑定收在「其他」那一圈（batch51 wb51_more）：不在頭一圈就點開看，看完退回來
  c1.ident = await ev(() => {
    const get = () => { const b = hmEl.querySelector('.hb[data-act="ident"]'); return b && [b.querySelector('small').textContent, b.disabled]; };
    let r = get(); if (!r && headActive().some(o => o.act === 'wb51_more')) { headDo('wb51_more'); r = get(); headDo('ring_back'); } return r || [];
  });
  await settle();
  ok(/^rg/.test(c1.cls) && c1.nm === '錢四海' && /天星分號掌櫃/.test(c1.hd) && (c1.hearts.match(/♥/g) || []).length === 5 && c1.portrait, '泡泡的抬頭沒有名字、職位、五顆心或半身像（SPEC-V2-LOOK 第 5 節：對話環上方放半身像） ' + JSON.stringify(c1));
  ok(/天星商會/.test(c1.card) && /\d/.test(c1.card) && c1.cardHidden && c1.bub, '細節小卡不對或平常就開著 ' + JSON.stringify(c1));
  ok(/收/.test(c1.trade) && /買賣/.test(c1.aria) && /現在好感 \d+/.test(c1.gift) && c1.ident[1] && /沒有未鑑定/.test(c1.ident[0]) && c1.img, '圓鈕的說明、灰掉的原因或圖示不對 ' + JSON.stringify(c1));
  ok(c1.active[c1.active.length - 1] === 'crime' && c1.kbd.every(([a, k]) => k === String((c1.active.indexOf(a) + 1) % 10)), '數字不照 headActive 的順序 ' + JSON.stringify(c1));
  await p.hover('#onmap .rgh'); await p.waitForTimeout(80);
  ok(await ev(() => getComputedStyle(hmEl.querySelector('.rgc')).display !== 'none'), '滑過抬頭沒出細節小卡');
  await p.mouse.move(2, 2);
  const g1 = await ev(() => T.geo());
  const di = g1.acts.indexOf('crime');
  ok(g1.n === c1.active.length && g1.size.every(w => w >= 42 && w <= 46) && g1.top === 0 && g1.bubAbove, '圓鈕不是排在他身邊的弧上（頭頂留給泡泡） ' + JSON.stringify(g1));
  ok(Math.abs(g1.ang[di] - 90) <= 3 && Math.max(...g1.dist) - Math.min(...g1.dist) <= 2, '危險的不在正下方，或不在同一圈 ' + JSON.stringify(g1));
  ok(!g1.hitE && !g1.hitP && g1.inView && !g1.onBar, '輪盤蓋住人或玩家、出畫面或壓到技能列 ' + JSON.stringify(g1));
  // 標籤：平常藏著；滑過那顆出來；按住 Alt 全部出來
  ok(await ev(() => [...hmEl.querySelectorAll('.hb')].every(b => !T.vis(b))), '平常就看得到標籤');
  await p.hover('#onmap .hb[data-act="trade"]'); await p.waitForTimeout(80);
  ok(await ev(() => { const bs = [...hmEl.querySelectorAll('.hb')]; return bs.filter(T.vis).map(b => b.dataset.act).join() === 'trade'; }), '滑過一顆沒出它的標籤（或別顆也出來了）');
  const lbOut = await ev(() => { const b = hmEl.querySelector('.hb[data-act="trade"]'), r = T.rect(b), l = T.rect(b.querySelector('.lb')), [x, y, t] = placeAt(HEAD.e, performance.now()), a = app.getBoundingClientRect(), cx = a.left + x + t / 2;
    return (l[0] + l[2]) / 2 < (r[0] + r[2]) / 2 === (r[0] + r[2]) / 2 < cx; });
  ok(lbOut, '標籤不是放在鈕的外側');
  await p.mouse.move(2, 2); await p.keyboard.down('Alt'); await p.waitForTimeout(120);
  ok(await ev(() => [...hmEl.querySelectorAll('.hb')].every(T.vis)), '按住 Alt 沒出全部的標籤');
  await p.keyboard.up('Alt'); await p.waitForTimeout(120);
  ok(await ev(() => [...hmEl.querySelectorAll('.hb')].every(b => !T.vis(b))), '放開 Alt 標籤沒收');
  await shot('1_shop');

  // 2. 數字鍵：1 交談；下手（正下方那顆）換成紅色那一圈，原位是「返回」；數字鍵改按那一圈；Esc 先退回再關
  const t0 = await ev(() => { T.who('np_qian').talkDay = 0; S.npc.cday = day(); return HEAD.line; });   // 今天的傳聞算聽過了：一成機率的閒聊傳聞不走 talkLine，talkDay 不會記
  await key('Digit1');
  while (await ev(() => headWait())) await key('Space');   // 閒聊的話超過一句：一句一句按完
  ok(await ev(() => T.who('np_qian').talkDay === day() && !!HEAD), '數字鍵 1 沒交談');
  await p.click('#onmap .hb[data-act="crime"]'); await p.mouse.move(2, 2); await settle();
  const c2 = await ev(() => ({ sub: HEAD.sub, red: hmEl.classList.contains('red'), steal: !!hmEl.querySelector('[data-act="steal"] kbd'), act: headActive()[0].act, noTalk: !hmEl.querySelector('[data-act="talk"]'), geo: T.geo() }));
  const bi = c2.geo.acts.indexOf('back');
  ok(c2.sub === 1 && c2.red && c2.steal && c2.act === 'steal' && c2.noTalk && bi >= 0 && Math.abs(c2.geo.ang[bi] - 90) <= 3, '下手沒有換成紅色的一圈、或返回不在原位 ' + JSON.stringify(c2));
  ok(!c2.geo.hitE && !c2.geo.hitP && c2.geo.inView, '下手那一圈蓋住人或出畫面 ' + JSON.stringify(c2.geo));
  await shot('2_crime');
  await key('Escape'); ok(await ev(() => HEAD && !HEAD.sub && !!hmEl.querySelector('[data-act="talk"]')), 'Esc 沒先退回上一圈');
  await key('Escape'); ok(await ev(() => !HEAD), 'Esc 沒關輪盤');
  // 人情那一圈：「收手」在原位；展開的那一圈沒有自己的返回（別的檔加的）：輪盤補一顆，按了退回
  await ev(() => { T.open('np_qian'); headDo('ties'); }); await settle();
  const tb = await ev(() => T.geo()), ti = tb.acts.indexOf('back');
  ok(ti >= 0 && Math.abs(tb.ang[ti] - 90) <= 3, '人情那一圈的收手不在正下方 ' + JSON.stringify(tb));
  await ev(() => { const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); r[r.length - 1] = r[r.length - 1].filter(o => o.act !== 'back'); return r; }; headRender(); });
  const c2b = await ev(() => ({ sub: HEAD.sub, back: !!hmEl.querySelector('[data-act="ring_back"]') }));
  await p.click('#onmap .hb[data-act="ring_back"]');
  ok(c2b.sub === 3 && c2b.back && await ev(() => HEAD && !HEAD.sub), '人情那一圈沒有返回 ' + JSON.stringify(c2b));
  await ev(() => headClose());

  // 3. 打烊：買賣變暗、角上一個叉，滑過看得到幾點開門；數字鍵按不動
  await ev(() => { S.t = 10 * 1440 + 23 * 60; T.open('np_qian'); }); await settle();
  const c3 = await ev(() => { const b = hmEl.querySelector('.hb[data-act="trade"]'); return { dis: b.disabled, why: b.querySelector('small').textContent, x: getComputedStyle(b, '::after').content, op: +getComputedStyle(b.querySelector('img')).opacity }; });
  ok(c3.dis && /開門/.test(c3.why) && c3.x !== 'none' && c3.op < 1, '打烊時買賣沒變暗、沒叉或沒寫原因 ' + JSON.stringify(c3));
  await p.keyboard.press('Digit2'); ok(await ev(() => !PANEL), '灰掉的買賣按數字鍵還是開了');
  { const bb = await p.locator('#onmap .hb[data-act="trade"]').boundingBox(); await p.mouse.move(bb.x + 22, bb.y + 22); await p.waitForTimeout(80); }   // 灰掉的鈕：直接移過去
  ok(await ev(() => T.vis(hmEl.querySelector('.hb[data-act="trade"]'))), '滑過做不了的鈕看不到原因');
  await shot('3_closed');
  await ev(() => { headClose(); S.t = 10 * 1440 + 10 * 60; });

  // 4. 按鈕很多的人（再加 20 個）：頭一圈最多八顆、多的收在「其他」（batch51 wb51_more）；點開那一圈照樣二十顆以上：排第二圈、不縮小、不出畫面；數字標到第 10 顆（0）
  await ev(() => { const e = T.open('np_liu'); const r0 = HEAD.rows; HEAD.rows = function () { const r = r0.call(this); for (let i = 0; i < 20; i++) r[0].splice(2, 0, { act: 'x' + i, label: '多一個' + i, extra: '測試用的選項' }); return r; }; headRender(); });
  await settle();
  const n4 = await ev(() => { const n = headActive().length; headDo('wb51_more'); return n; }); ok(n4 === 8, '按鈕很多時頭一圈不是八顆 ' + n4);
  await settle();
  const c4 = await ev(() => { const g = T.geo(), bs = [...hmEl.querySelectorAll('.hb')]; return { g, kbd: bs.filter(x => x.querySelector('kbd')).map(x => x.querySelector('kbd').textContent).sort().join(''), rings: new Set(g.dist.map(d => Math.round(d / 20))).size }; });
  ok(c4.g.n >= 20 && c4.g.size.every(w => w >= 42) && c4.g.inView && !c4.g.hitE && !c4.g.hitP && c4.rings >= 2 && c4.kbd === '0123456789', '按鈕很多時排不下 ' + JSON.stringify(c4));
  await ev(() => headKey(9));   // 第 10 顆
  await shot('4_many');
  await ev(() => headClose());

  // 5. 好感變動：送禮後抬頭上顯示 +n
  await ev(() => { const e = T.open('np_baizhu'); addItem('bread', 1); giveGift(e, P.inv.findIndex(i => i.id === 'bread')); interactPanel(e, lastLog()); T.skip(); });
  ok(/\+\d/.test(await ev(() => T.txt('.rgh .fd') || '')), '送禮後好感沒顯示 +n');
  // 6. 走開就關（方向鍵）
  const away = await ev(() => DIRS.find(([dx, dy]) => passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)));
  await key({ '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' }[away.join(',')]);
  ok(await ev(() => !HEAD), '走開了輪盤還在');

  // 6b. 同一圈沒有重複的圖示：掌櫃、客棧老闆娘、差役、路人、里正（各一般那圈、下手那圈、人情那圈）
  const dup = await ev(() => {
    const bad = [];
    for (const id of ['np_qian', 'np_liu', 'guard_g1', 'tw_huiyao0', 'np_zhou', 'np_baizhu', 'np_yabo', 'coach_hy']) {
      const e = T.who(id); if (!e) { bad.push(id + ' 不在'); continue; } T.open(id);
      for (const sub of [0, 1, 3]) {
        if (sub === 3 && !HEAD.rows()[0].some(o => o.act === 'ties')) continue;
        HEAD.sub = sub; headRender(); const ic = T.icons(), d = ic.filter((x, i) => ic.indexOf(x) !== i);
        if (d.length) bad.push(`${id}/${sub}: ${d.join()}`);
      }
      headClose();
    }
    return bad;
  });
  ok(!dup.length, '同一圈有重複的圖示 ' + JSON.stringify(dup));

  // 6c. 人站在畫面邊上：整組平移進畫面、不壓技能列
  const edge = await ev(() => {
    const e = T.who('tw_huiyao0'), W = app.clientWidth; let best = null;
    for (let y = 2; y < MH - 2 && !best; y++) for (let x = 1; x < 4 && !best; x++) if (passable(x, y) && passable(x + 1, y) && !entAt(x, y) && !entAt(x + 1, y)) best = [x, y];
    e.x = best[0]; e.y = best[1]; e.st = 'n'; P.x = best[0] + 1; P.y = best[1]; interactPanel(e); T.skip(); return best;
  });
  await settle();
  const g6 = await ev(() => T.geo());
  ok(g6.inView && !g6.onBar, '人在畫面邊上時輪盤出畫面 ' + JSON.stringify(g6));
  await shot('6_edge');
  await ev(() => headClose());

  // 7. 路人泡泡：亂數固定；附近的人說一句、不寫日誌、節流（間隔、同一人、最多兩個）
  await ev(() => { const e = T.who('np_qian'); P.x = e.x + 2; P.y = e.y + 3; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++; });
  await settle();   // 鏡頭跟上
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

  // 10. 新手村的車把式：「上車」那顆、同一圈沒有重複圖示
  const tut = await ev(() => {
    newGame({ tut: 1 }); tutToVillage(); for (const s of SAYS.slice()) sayDrop(s); const e = S.ents.find(x => x.def === 'xk_driver'); e.st = 'n';   // 教學先在西山道：搭車進村再看
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) if (passable(e.x + dx, e.y + dy) && !entAt(e.x + dx, e.y + dy)) { P.x = e.x + dx; P.y = e.y + dy; break; }
    interactPanel(e); T.skip(); const ic = T.icons();
    return { go: !!hmEl.querySelector('.hb[data-act="xk_go"]'), dup: ic.filter((x, i) => ic.indexOf(x) !== i), hd: T.txt('.rgh') };
  });
  await settle();
  const g10 = await ev(() => T.geo());
  ok(tut.go && !tut.dup.length && /車/.test(tut.hd) && g10.inView && !g10.hitE && !g10.hitP, '新手村車把式的輪盤不對 ' + JSON.stringify({ tut, g10 }));
  await shot('10_tut');

  console.log(JSON.stringify({ c1, c2, c3, c4, c7, c8, c9, c10, dup, edge }));
  if (errs.length) console.log('ERRS', errs.slice(0, 5));
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'ALL OK');
  await b.close(); process.exit(fail.length || errs.length ? 1 : 0);
})();
