// 第 40 批 V2-0D 零碎補完：勢力面板「天下」每家前面有徽、黑水總壇掛了黑水盟的建築件（不擋路）、白虎軍巡邊三根界樁與碰到的事、
// 秋操在白灰圈裡真打（不致死、大會用校場時不起）、火山悶響期間不起「火山異動」且炎祝牌上多一件送祝火、鬼市搖錢匣走共用面板（舊畫法拿掉）、
// 用字「祭旗捐」、官道鬼市事件的擺設格子有人路過也擺得上。
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, out = {};
    newGame(); closePanel();
    const calm = () => { P.hp = maxHp(); P.sat = 100; P.fat = 0; S.over = null; S.arrest = null; P.wanted = 0; closePanel(); headClose(); for (const e of S.ents) if (e.k === 'mon') e.dead = 1; };
    const finish = () => { for (let i = 0; i < 3 && ACT; i++) { const a = ACT; ACT = null; a.done(); } };
    const reachN = (sx, sy) => { const seen = new Uint8Array(MW * MH), q = [K(sx, sy)]; seen[q[0]] = 1; let n = 0;
      while (q.length) { const k = q.pop(); n++; const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, nk = K(nx, ny); if (inb(nx, ny) && !seen[nk] && passable(nx, ny)) { seen[nk] = 1; q.push(nk); } } } return n; };

    // 1. 勢力面板「天下」：FDS_SET 有的每一列有徽；沒有的（行會、地方）只有圓點、不多一格
    facPanel(); PANEL.on.pg.call(PANEL, 1); renderPanel();
    const rows = [...document.querySelectorAll('.fac .frow')];
    const withImg = rows.filter(r => r.querySelector('.fsl img')).map(r => r.dataset.arg), dotOnly = rows.filter(r => !r.querySelector('.fsl img'));
    out.flags = [withImg.length, dotOnly.length];
    ok(FDS_ORDER.every(f => !SHL_WORLD.FACTIONS[f] || withImg.includes(f)), '有徽的勢力列前面沒有徽：' + FDS_ORDER.filter(f => SHL_WORLD.FACTIONS[f] && !withImg.includes(f)).join(','));
    ok(dotOnly.length && dotOnly.every(r => r.querySelector('.fsl .fst') && r.querySelectorAll('.fsl > *').length === 1), '沒有徽的那幾列不是只有一顆圓點');
    { const xs = new Set(rows.map(r => Math.round(r.querySelector('.fsl').nextSibling ? r.querySelector('.fsl').getBoundingClientRect().right : 0))); ok(xs.size === 1, '名字沒有對齊（徽的格子寬度不一）'); }
    { const w = rows.find(r => r.dataset.arg === 'warlord'), img = w && w.querySelector('img'); ok(img && img.src.startsWith('data:image/png'), '白虎軍那一列沒畫徽'); }
    closePanel();

    // 2. 黑水總壇：前廳與跳板口各一組（旗或立牌都在）、擺了不少走得到的格子
    gotoMap('hstan', 28, 37); calm();
    const hs = (FDS_DONE.hstan || []).map(d => ({ tag: d.site.tag, put: Object.keys(d.put), plaque: d.plaque }));
    out.hstan = hs.map(h => h.tag + ':' + h.put.join(','));
    ok(hs.length === 2 && hs.every(h => h.plaque && h.put.includes('flag') && h.put.includes('lamp')), '黑水總壇的建築件沒擺齊 ' + JSON.stringify(hs));
    { const mine = []; for (let k = 0; k < MW * MH; k++) if (FDS_OF(OB[k])) mine.push([k, OB[k]]);
      for (const [k] of mine) OB[k] = 0; const n0 = reachN(28, 37); for (const [k, o] of mine) OB[k] = o; const n1 = reachN(28, 37);
      ok(n1 >= n0 - mine.length, `總壇擺了以後走得到的少了 ${n0 - n1}`); }

    try { P.x = 28; P.y = 36; mapStepped(); } catch (e) { fail.push('在總壇裡走一步就報錯：' + e.message); }   // 室內圖不是窯底（dun_room.js roomStepped）

    // 3a. 巡邊：三根樁、順序隨你、碰到的事有選擇與後果
    calm(); gotoMap('zhenxi', 30, 40); calm(); facS().warlord = 10;
    const X = fqS(); X.of.warlord = [{ k: 'w_patrol:' + X.d, id: 'w_patrol', t: FQ_T.w_patrol.gen() }]; X.took.warlord = [];
    fqTake('warlord', 'w_patrol:' + X.d, 'fq_wl'); const q = fqMine('warlord');
    ok(q && q.need === 3 && q.t.ss.length === 3, '巡邊不是三根樁');
    gotoMap('xibei', 60, 40); calm(); festSync();
    ok(fqMarks().filter(m => m[2] === O.FQ_MARK).length === 3, '北郊沒有三個界樁記號');
    const order = [2, 0, 1], g0 = q.t.bonus || 0; let r0 = fqRepOf('warlord');
    window.BW_EV = 'pull';
    for (const i of order) {
      const s = q.t.ss[i]; P.x = s.x; P.y = s.y + 1;
      const h = ODEF[O.FQ_MARK].hint(K(s.x, s.y), s.x, s.y); ok(h && /界樁 \d／3/.test(h.st), '界樁的提示沒寫第幾根');
      ODEF[O.FQ_MARK].use(s.x, s.y); finish();
      ok(s.done, `第 ${i} 根樁查了沒算`);
      if (window.BW_EV === 'pull') { ok(HEAD && HEAD.opts && HEAD.opts.length === 2, '碰到拔樁沒有選擇'); HEAD.opts[0].fn(); finish(); headClose(); window.BW_EV = 'fire'; }
      else if (window.BW_EV === 'fire') { ok(HEAD && HEAD.opts, '碰到流民沒有選擇'); HEAD.opts[0].fn(); headClose(); window.BW_EV = null; }
      else ok(!HEAD, '沒碰到事也跳了東西');
    }
    ok(q.ok && q.prog === 3, '三根都查了差事沒辦好');
    ok((q.t.bonus || 0) - g0 === 4 && fqRepOf('warlord') - r0 >= 1, '碰到的事沒有後果 ' + q.t.bonus);
    { gotoMap('zhenxi', 30, 40); calm(); const gp = P.gold; fqClaim(q, 'fq_wl'); out.patrolPay = P.gold - gp; ok(P.gold - gp === 16 + 4, '交差沒把多的賞錢一起給 ' + (P.gold - gp)); }
    delete window.BW_EV;

    // 3b. 秋操：下場在白灰圈裡打；贏了 20 兩；輸了不死；大會用校場時不起
    calm(); S.t = Math.floor(S.t / 1440) * 1440 + 10 * 60; gotoMap('zhenxi', 26, 33); calm();
    const ev = feStart('fe_wl_qiu', 'zhenxi'); festSync();
    { const [ax, ay] = FE.fe_wl_qiu.at.zhenxi; ok(FE.fe_wl_qiu.props.every(([dx, dy]) => Math.hypot(ax + dx - BW_RING[0], ay + dy - BW_RING[1]) > BW_RR + .6), '秋操的擺設擺在圈上'); }
    let wu = S.ents.find(e => e.def === 'fe_wlq_zhenxi'); interactPanel(wu);
    let row = headRows()[0].find(o => /^fe\d/.test(o.act) && /下場/.test(o.label)); ok(row && /白灰圈/.test(row.extra), '下場的鈕沒寫在圈裡打');
    HEAD.on[row.act].call(HEAD); headClose();
    ok(S.tourn.chalF && S.tourn.chalF.bw === ev.id && BW_OBJ.length >= 12, '下場沒畫圈、沒有對手');
    ok(!S.ents.some(e => e.k === 'npc' && !e.dead && e.bwHold && Math.hypot(e.bwHold[0] - BW_RING[0], e.bwHold[1] - BW_RING[1]) <= BW_RR + .5), '圈裡還站著看熱鬧的');
    P.x = BW_RING[0]; P.y = BW_RING[1] + 1; mapTick({}); ok(S.tourn.chalF && S.tourn.chalF.on, '進圈沒開打');
    P.hp = 1; playerDie('test'); ok(!S.over && P.hp >= 1 && ev.res === 'lose' && !S.tourn.chalF && !BW_OBJ.length, '輸了會死、或圈沒收 ' + ev.res);
    out.qiu = ev.res;
    feEnd(ev); calm();
    const ev2 = feStart('fe_wl_qiu', 'zhenxi'); festSync(); wu = S.ents.find(e => e.def === 'fe_wlq_zhenxi'); interactPanel(wu);
    row = headRows()[0].find(o => /下場/.test(o.label)); HEAD.on[row.act].call(HEAD); headClose();
    P.x = BW_RING[0]; P.y = BW_RING[1]; mapTick({}); const gq = P.gold; tnFightEnt().hp = 1; mapTick({});
    ok(ev2.res === 'win' && P.gold - gq === 20, '贏了沒賞 20 兩');
    feEnd(ev2);
    { const c0 = S.tourn.cur; S.tourn.cur = { D: day() + 2, tier: 'shan', over: 0 }; const busy = bwQiuBusy(), okd = FE.fe_wl_qiu.ok(61); S.tourn.cur = c0;   // 61：秋天的第一天
      ok(busy && !okd, '大會用校場那幾天秋操照起'); ok(FE.fe_wl_qiu.ok(61), '秋天沒大會也不起秋操'); }

    // 4. 火山：悶響在（或前後三天）不起火山異動；悶響那幾天炎祝牌上多一件送祝火，做了安山 +2
    calm(); S.fq = null;
    ok(!fqOffers('yanzhu').some(o => o.id === 'bw_fire'), '平常就有送祝火上山口');
    window.REVT_FORCE = { id: 'nsa_volc', day: 2 }; S.fq = null;
    ok(!FE.fe_nk_volcano.ok(day(), 'yanzhou'), '火山悶響的時候還會起火山異動');
    ok(fqOffers('yanzhu').some(o => o.id === 'bw_fire'), '悶響那幾天炎祝牌上沒有送祝火');
    gotoMap('yanzhou', 82, 36); calm(); facS().yanzhu = 5;
    ok(fqTake('yanzhu', 'bw_fire:' + fqS().d, 'fq_yz_hall') === '', '送祝火接不了');
    { const qv = fqMine('yanzhu'); festSync(); const a = qv.t.at, p0 = nsaVoRec().pts; ODEF[O.FQ_MARK].use(a.x, a.y); finish();
      ok(qv.ok && nsaVoRec().pts - p0 === 2, '送祝火沒算安山'); fqClaim(qv, 'fq_yz_hall'); }
    window.REVT_FORCE = null;
    { let d0 = 0; for (let d = 1; d < 600 && !d0; d++) { const e = revtAt('nanshan', d); if (e && e.id === 'nsa_volc' && e.day === 1) d0 = d; }
      if (d0) { const e = revtAt('nanshan', d0); ok(!FE.fe_nk_volcano.ok(e.end + 2, 'yanzhou'), '悶響剛過兩天還會起火山異動'); ok(FE.fe_nk_volcano.ok(e.end + 8, 'yanzhou') || !SHL_TIME.seasonOf, '悶響過了很久也不起'); }
      else fail.push('六百天裡排不到一次火山悶響'); }

    // 5. 鬼市搖錢匣：撞機台開共用面板；舊的畫法拿掉了；賠率照鬼市那三台
    ok(typeof slotDraw === 'undefined' && typeof SLA === 'undefined' && typeof slotGo === 'undefined', '舊的拉霸畫法還在');
    ok(slotPayOf('gm_dice') === SL.pay && BX.G.slot.pot('gm_dice') === casX().pot, '鬼市那台的賠率或累積獎變了');

    // 7. 官道鬼市事件：擺設那格有人路過也擺得上
    calm(); S.face = null; S.t = Math.floor(S.t / 1440) * 1440 + 21 * 60; gotoMap('guandao', 5, 5); calm(); festSync();
    const G = FE.fe_ghost, [gx, gy] = G.at.guandao, cells = G.props.filter(Boolean);
    const npc = S.ents.find(e => e.k === 'npc' && !e.dead && !FE_IDS.has(e.def)); npc.x = gx + cells[0][0]; npc.y = gy + cells[0][1];
    const evg = feStart('fe_ghost', 'guandao'); festSync();
    ok(cells.every(([dx, dy, o]) => OB[K(gx + dx, gy + dy)] === o), '有人站在格子上，鬼市的擺設沒全放上');
    feEnd(evg);
    return { fail, out };
  });
  // 6. 用字（讀檔案）
  const fs = require('fs'), src = fs.readFileSync(path.resolve(__dirname, '../js/fest_local2.js'), 'utf8');
  if (/祭旗捐輸/.test(src) || !/祭旗捐'/.test(src)) r.fail.push('fest_local2.js 還是「祭旗捐輸」');
  const pc = fs.readFileSync(path.resolve(__dirname, '../js/panel_casino.js'), 'utf8');
  if (/slotDraw|SLA\b/.test(pc)) r.fail.push('panel_casino.js 還留著舊的拉霸');
  console.log(JSON.stringify(r.out));
  if (errs.length) r.fail.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  if (r.fail.length) { console.log('FAIL\n' + r.fail.join('\n')); process.exitCode = 1; } else console.log('OK fix40');
  await b.close();
})();
