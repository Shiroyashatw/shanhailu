// 天下圖：地圖面板第二頁。沒去過的鄰圖暗著、去過的亮著、不相鄰的不畫；Tab 換頁；線上有路程；水路另外登記
const { chromium } = require('playwright');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const SHOT = process.env.SHOT_DIR || '/tmp/claude-0/s/256272881378/scratchpad/wm';
(async () => {
  require('fs').mkdirSync(SHOT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], F = [], ok = (c, m) => { if (!c) F.push(m); };
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  await p.evaluate(() => { if (mapId() !== 'wild') gotoMap('wild', 80, 50); headClose(); closePanel(); });
  let r = await p.evaluate(() => { S.maps = {}; const G = wmGraph(); return { n: G.nodes.map(n => n.id + (n.been ? '+' : '-')).sort(), l: G.links.length }; });
  ok(r.n.includes('wild+') && r.n.includes('guandao-') && r.n.includes('fuzhao-'), '起點：灰窯原亮、官道與腐骨沼暗 ' + r.n);
  ok(!r.n.some(x => x.startsWith('zhenxi')), '沒去過官道就不該看到鎮西城 ' + r.n);
  await p.keyboard.press('KeyM'); await p.waitForFunction(() => PANEL && panelEl.querySelector('img.bigmap'));
  ok(await p.evaluate(() => PANEL.pg === 0 && panelEl.querySelectorAll('.tab').length === 2), '地圖面板應該有兩個頁籤');
  await p.keyboard.press('Tab');
  ok(await p.evaluate(() => PANEL.pg === 1 && panelEl.querySelector('h2').textContent === '天下圖'), 'Tab 沒換到天下圖');
  await p.evaluate(() => panelEl.querySelector('.tab').click());
  ok(await p.evaluate(() => PANEL.pg === 0), '點頁籤沒換回來');
  await p.keyboard.press('KeyM'); ok(await p.evaluate(() => !PANEL), 'M 沒關掉');
  // 走到官道、鎮西城：看得到更遠
  r = await p.evaluate(() => { gotoMap('guandao', 60, 40); gotoMap('zhenxi', 60, 40); const G = wmGraph(); return G.nodes.map(n => n.id + (n.been ? '+' : '-')).sort(); });
  ok(r.includes('wild+') && r.includes('guandao+') && r.includes('zhenxi+') && r.includes('xibei-') && r.includes('zhangze-'), '到鎮西城後 ' + r);
  r = await p.evaluate(() => { WM.LINKS.push(['zhangze', 'wild', '水路 8 小時']); const G = wmGraph(); WM.LINKS.pop(); return G.links.filter(l => l[3]).length; });
  ok(r === 1, '另外登記的水路沒畫出來');
  // 打聽「更遠的地方」：隔一張圖以外、沒去過的；問到的在天下圖上暗著出現
  r = await p.evaluate(() => { S.heard = {}; const e = S.ents.find(q => q.k === 'npc' && !q.dead && DEF[q.def] && DEF[q.def].shop);
    const far = wmFar(3).map(x => x.id), L = tcFar(e), G = wmGraph();
    return { far, t: L.map(x => x.t), go: L.some(x => x.go), heard: Object.keys(S.heard), dim: G.nodes.filter(n => !n.been).map(n => n.id), near: far.includes('xibei') || far.includes('guandao') }; });
  ok(r.far.includes('danhu') && r.far.includes('heishui') && !r.near && !r.heard.includes('wild'), '遠方該是隔一張圖以外、沒去過的 ' + r.far + '｜' + r.heard);
  ok(r.t.length >= 2 && r.t.every(t => /個時辰/.test(t)) && r.go && r.heard.length === r.t.length && r.heard.every(id => r.dim.includes(id)), '打聽遠方：' + JSON.stringify(r));
  await p.evaluate(() => { S.heard = {}; });
  // 新五區都擺在圖上；全去過之後每一區都連得到，黑水渡走水路（虛線）
  r = await p.evaluate(() => { for (const id in WM.POS) if (MAPS[id]) S.maps[id] = S.maps[id] || { left: 0 }; const G = wmGraph(); return { n: G.nodes.map(n => n.id), l: G.links.map(l => l[0] + '>' + l[1] + (l[3] ? '~' : '')) }; });
  for (const id of ['danhu', 'qingqiu', 'miaoqun', 'kunlun', 'heishui']) ok(r.n.includes(id) && r.l.some(l => l.includes(id)), '天下圖上沒有 ' + id + ' 或沒連線');
  ok(r.l.some(l => l.endsWith('~') && l.includes('heishui') && l.includes('zhangze')), '瘴澤到黑水渡的水路沒畫 ' + r.l);
  // 第 37 批 7I：路程字（含水路）不壓到地名牌子，也不出圖
  r = await p.evaluate(() => { for (const k in FERRY_STOPS) delete FERRY_STOPS[k].shut; const got = [], mk0 = mkc;
    mkc = function () { const a = mk0.apply(this, arguments), g = a[1], f0 = g.fillText; g.fillText = function (t, x, y) { if (/小時/.test(t)) got.push([t, x, y, g.measureText(t).width]); return f0.apply(this, arguments); }; return a; };
    try { worldMapURL(); } finally { mkc = mk0; }
    const nodes = wmGraph().nodes, bad = got.filter(([t, x, y, w]) => x - w / 2 < 0 || x + w / 2 > 700 || nodes.some(n => Math.abs(x - n.x) < 42 + w / 2 && Math.abs(y - n.y) < 13 + 6));
    return { n: got.length, bad: bad.map(b => b[0] + '@' + Math.round(b[1]) + ',' + Math.round(b[2])) }; });
  ok(r.n > 20 && !r.bad.length, '天下圖的路程字壓到牌子或出圖 ' + JSON.stringify(r));
  await p.evaluate(() => mapPanel(1));
  await p.waitForTimeout(200); await p.screenshot({ path: `${SHOT}/world.png` });
  await p.evaluate(() => { for (const id in S.maps) if (S.maps[id].left === 0 && Object.keys(S.maps[id]).length === 1) delete S.maps[id]; closePanel(); });
  // 第 37 批 7F：隔好幾張圖也找得到路（出口＋水路），追蹤指第一步；每張有路口的圖來回都通；別的出口過去不帶正門的說明
  r = await p.evaluate(() => {
    const o = {}, R = wmRoute('guandao', 'qingqiu'), H = wmRoute('wild', 'heishui');
    o.gq = R && [R.steps[0].to, R.hours]; o.hs = H && [H.steps.some(s => s.f), H.fare];
    o.lost = Object.keys(MAPS).filter(id => MAPS[id].out && !['xikou', 'xishan', 'front'].includes(id) && id !== 'wild' && (!wmRoute('wild', id) || !wmRoute(id, 'wild')));
    gotoMap('guandao', 110, 39); closePanel(); headClose();
    o.at = gdMapAt({ m: 'qingqiu', x: 10, y: 10, n: '紅葉林' }); o.lair = gdMapAt({ m: 'yangzhai', x: 5, y: 5, n: '殃宅' });
    gotoMap('yanzhou', 56, 1); o.descBack = exitDesc(MAPS.yanzhou.exits.find(e => e.to === 'qingqiu'));
    gotoMap('zhenxi', 50, 78); o.descFront = exitDesc(MAPS.zhenxi.exits.find(e => e.to === 'qingqiu'));
    gotoMap('wild', 80, 50); drawMini(); o.tags = $('c-exits').querySelectorAll('span').length;
    P.x = 6; P.y = 38; o.hint = hintText();
    return o; });
  ok(r.gq && r.gq[0] === 'zhenxi' && r.gq[1] === 15, '官道往青丘該先往鎮西城、15 小時 ' + JSON.stringify(r.gq));
  ok(r.hs && r.hs[0] && r.hs[1] >= 25, '灰窯原往黑水渡該走水路、要船資 ' + JSON.stringify(r.hs));
  ok(!r.lost.length, '從灰窯原去不了或回不來：' + r.lost);
  ok(r.at && r.at[0] === 48 && r.at[1] === 0 && r.at[2].includes('鎮西城'), '官道上追蹤青丘的事該指往鎮西城的路口 ' + JSON.stringify(r.at));
  ok(r.lair && r.lair[2].includes('鎮西城'), '據點裡的目標該指往據點那張圖的方向 ' + JSON.stringify(r.lair));
  ok(r.descBack === '' && r.descFront.length > 10, '從炎州往青丘不該帶「往南十二小時」的說明');
  ok(r.tags === 4, '灰窯原小地圖底下該列四個出口 ' + r.tags);
  ok(/前面路口：往官道西段/.test(r.hint), '靠近路口時提示列沒講通哪 ' + r.hint);
  await p.keyboard.press('KeyM'); await p.keyboard.press('Tab'); await p.waitForTimeout(150);
  await p.evaluate(() => { S.maps.guandao = S.maps.guandao || { left: 0 }; renderPanel(); });
  if (await p.$('.wm-at[data-arg="guandao"]')) await p.click('.wm-at[data-arg="guandao"]');
  ok(await p.evaluate(() => /往官道西段：先往官道西段.*全程約 1 小時/.test(panelEl.textContent)), '天下圖點地名沒說怎麼走：' + await p.evaluate(() => panelEl.querySelector('.note').textContent.slice(0, 80)));
  await p.evaluate(() => { closePanel(); for (const id in S.maps) if (!S.maps[id].ents) delete S.maps[id]; });
  for (const m of F.concat(errs)) console.log('FAIL ' + m);
  console.log(F.length + errs.length ? '失敗：' + (F.length + errs.length) : 'worldmap 全過');
  await b.close(); process.exit(F.length + errs.length ? 1 : 0);
})();
