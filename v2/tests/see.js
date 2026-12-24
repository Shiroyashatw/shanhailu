// V2-RB 看得懂人與地圖：threatOf 對各種人獸、名牌文字與顯示規則（靠近／常開／關、Alt 全開）、小地圖標記與 hover、滑鼠說明第一行、說明頁
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; localStorage.removeItem('shanhailu2.see'); });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.t = 10 * 1440 + 10 * 60;
    const lv = (e) => { const t = threatOf(e); return t ? t.lv + (t.on ? '!' : '') : '-'; };
    const qian = S.ents.find(e => e.def === 'np_qian'), guard = S.ents.find(e => e.k === 'npc' && DEF[e.def].guard), kid = S.ents.find(e => isKid(e)), hen = S.ents.find(e => e.k === 'ani');
    const wolf = S.ents.find(e => e.k === 'mon' && !e.dead);

    // 1. threatOf
    ok(lv(qian) === '-', '鎮民不該有圈：' + lv(qian)); ok(lv(kid) === '-', '孩子不該有圈'); ok(lv(hen) === '-', '牲畜不該有圈');
    wolf.aw = 0; ok(lv(wolf) === 'red', '沒發現你的狼應是細紅圈：' + lv(wolf)); out.wolfTip = threatOf(wolf).why;
    wolf.aw = 1; ok(lv(wolf) === 'red!', '盯上你的狼應是粗紅圈：' + lv(wolf)); wolf.aw = 0;
    wolf.dead = 1; ok(lv(wolf) === '-', '屍體不該有圈'); wolf.dead = 0;
    const des = spawnFoe('deserter', wolf.x, wolf.y + 1) || S.ents[S.ents.length - 1]; ok(lv(des) === 'red', '逃兵應是紅圈：' + lv(des)); S.ents = S.ents.filter(e => e !== des);
    qian.st = 'h'; ok(lv(qian) === 'red!', '動手的鎮民應是粗紅圈'); qian.st = 'n';
    qian.follow = 1; ok(lv(qian) === '-', '同伴不該有圈'); qian.follow = 0;
    P.x = guard.x + 1; P.y = guard.y; ok(lv(guard) === '-', '沒案時差役不該有圈：' + lv(guard));
    const L = lawSt(); P.wanted = 2; out.g2 = threatOf(guard); ok(lv(guard) === 'yellow' && /罰金/.test(out.g2.why), '通緝二級的差役應是黃圈（罰金）：' + JSON.stringify(out.g2));
    guard._law = 1; ok(lv(guard) === 'yellow!' && /正朝你來/.test(threatOf(guard).why), '正在找你的差役應是粗黃圈'); guard._law = 0;
    P.wanted = 3; ok(/拿人/.test((threatOf(guard) || {}).why), '通緝三級應寫會拿人');
    P.wanted = 4; ok(lv(guard) === 'red', '死罪時差役應是紅圈：' + lv(guard));
    P.wanted = 0; L.resist = 1; ok(lv(guard) === 'red', '拒捕時差役應是紅圈'); L.resist = 0;
    sackS(); S.sack.bags.push({ id: 'tb', at: 'back', def: 'np_qian', t0: S.t }); out.sackVis = sackVisible();
    if (out.sackVis) ok(lv(guard) === 'yellow' && /麻布袋/.test(threatOf(guard).why), '背麻布袋時差役應是黃圈：' + lv(guard)); else fail.push('測試放的麻布袋沒被看見');
    S.sack.bags = S.sack.bags.filter(x => x.id !== 'tb');

    // 2. 名牌文字
    out.tq = tagText(qian); ok(out.tq.join('／') === '錢四海／天星分號掌櫃', '錢四海的名牌：' + out.tq);
    const pj = S.ents.find(e => e.def === 'np_pijiang'), pn = DEF.np_pijiang.n; DEF.np_pijiang.n = DEF.np_pijiang.role;   // 皮匠第 36 批取了名（龐六），借他裝回沒名字的
    out.tp = tagText(pj); DEF.np_pijiang.n = pn; ok(out.tp[0] === '皮匠' && !out.tp[1], '沒名字的只寫職位：' + out.tp);
    ok(tagText(wolf).join() === '灰髯狼,', '野獸只寫名字：' + tagText(wolf));
    ok(S.ents.filter(e => e.k === 'npc' && !e.dead).every(e => tagText(e)[0]), '有人名牌是空的');

    // 3. 顯示規則：靠近（預設）只畫 6 格內；常開畫面上的人；關不畫；Alt（SEE_ALL）全開連牲畜
    P.x = qian.x + 1; P.y = qian.y + 2; while (!passable(P.x, P.y) || entAt(P.x, P.y)) P.y++;
    const names = () => { draw(performance.now()); return TAG_SHOWN.map(t => t[0]); };
    ok(seeOpt().tag === 1, '預設應是名字常開・身分靠近才顯示');
    out.near = names(); ok(out.near.includes('錢四海'), '靠近時名牌不對：' + out.near);
    // 第 31 批 PA：人的名字常駐（畫面上看得到的都畫），身分那一行與敵人照舊 6 格內
    ok(tagList().every(e => e.k === 'npc' || mdist(e, P) <= SEE_NEAR), '預設畫了 6 格外的敵人');
    ok(TAG_SHOWN.every(([, sub], i) => !sub || mdist(tagList()[i], P) <= SEE_NEAR), '6 格外的人也寫了身分');
    seeSet(0); out.all = names(); ok(out.all.length >= out.near.length, '常開應不少於靠近');
    seeSet(2); out.off = names(); ok(!out.off.length, '關了還畫名牌：' + out.off);
    SEE_ALL = true; out.alt = names(); ok(out.alt.length >= out.near.length && out.alt.length > 0, 'Alt 沒有全開'); SEE_ALL = false;
    seeSet(1); ok(JSON.parse(localStorage.getItem('shanhailu2.see')).tag === 1, '設定沒存');
    say(qian, '測試'); ok(!names().includes('錢四海'), '說話時名牌沒讓開'); for (const s of SAYS.slice()) sayDrop(s);
    // 名牌不互相蓋住
    draw(performance.now());

    // 4. 滑鼠說明第一行
    out.tipWolf = tipText(wolf.x, wolf.y); ok(/^<b[^>]*>● 會主動攻擊你/.test(out.tipWolf), '狼的說明第一行不對：' + out.tipWolf);
    wolf.aw = 1; ok(/已經盯上你/.test(tipText(wolf.x, wolf.y)), '盯上你的說明不對'); wolf.aw = 0;
    ok(!/<b/.test(tipText(qian.x, qian.y)), '鎮民說明不該有敵意行');

    // 5. 暗處：夜裡離太遠的狼不畫圈
    S.t = 10 * 1440 + 23 * 60; P.x = wolf.x + 14; P.y = wolf.y; ok(!seeVis(wolf), '夜裡 14 格外的狼還看得到'); S.t = 10 * 1440 + 10 * 60;

    // 6. 小地圖標記
    out.marksWild = miniMarks().map(m => m[0]).join(''); ok(miniMarks().length === 10, '灰窯原小地圖應標 10 棟（七間店家＋第 38 批 8A 待售的宅子「售」＋第 48 批 8B 窯市的茶、陶）：' + out.marksWild);
    out.smith = bldTip(BLD[BIDX.hy_smith]); ok(out.smith === '石記鐵鋪：打造、修兵器、買兵器', '鐵鋪說明：' + out.smith);
    ok(bldTip(BLD[BIDX.hut1]) === '窯工棚戶：住家', '棚戶說明不對');
    ok(BLD.every(b => !/^(hy_|dy_|zx_)/.test(b.id) || BUSE[b.id] || /民居|棚|不掛牌/.test(b.n)), '有建築沒寫用途：' + BLD.filter(b => !BUSE[b.id] && !/民居|棚|不掛牌|hut/.test(b.n + b.id)).map(b => b.id));
    const lab = document.getElementById('minilab'); ok(lab && lab.width > 0, '小地圖的字沒畫');
    out.miniSize = [mini.clientWidth, mini.clientHeight]; ok(out.miniSize.join() === '136,96', '小地圖變大了：' + out.miniSize);
    return { fail, out };
  });
  // 小地圖 hover：滑到鐵鋪那格
  const box = await p.locator('#mini').boundingBox();
  const at = await p.evaluate(() => { const b = BLD[BIDX.hy_smith]; return [(b.x + b.w / 2) / mini.width * mini.clientWidth, (b.y + b.h / 2) / mini.height * mini.clientHeight]; });
  await p.mouse.move(box.x + at[0], box.y + at[1]); await p.waitForTimeout(100);
  r.out.hover = await p.evaluate(() => tipEl.style.display !== 'none' ? tipEl.textContent : '');
  if (!r.out.hover.startsWith('石記鐵鋪：打造')) r.fail.push('小地圖 hover 不對：' + r.out.hover);
  // Alt 真的按下去
  await p.keyboard.down('Alt'); const altOn = await p.evaluate(() => SEE_ALL); await p.keyboard.up('Alt'); const altOff = await p.evaluate(() => SEE_ALL);
  if (!altOn || altOff) r.fail.push('Alt 按住／放開不對');
  // 其他圖：渡陰關、鎮西的建築也標
  r.out.other = await p.evaluate(() => { const o = {}; for (const [m, x, y] of [['guandao', 20, 50], ['zhenxi', 60, 40]]) { gotoMap(m, x, y); buildMini(); o[m] = miniMarks().map(q => q[0]).join(''); } return o; });
  if (r.out.other.guandao.length < 8 || r.out.other.zhenxi.length < 10) r.fail.push('別張圖的建築沒標：' + JSON.stringify(r.out.other));
  // 說明頁：開始類裡有「看人與地圖」、切設定
  const hp = await p.evaluate(() => { closePanel(); helpPanel(); const t = [...panelEl.querySelectorAll('.tab')].find(x => x.textContent === '看人與地圖'); if (!t) return 'none'; t.click(); const bt = panelEl.querySelector('[data-act="seetag"][data-arg="0"]'); if (!bt) return 'nobtn'; bt.click(); const v = seeOpt().tag; closePanel(); return v; });
  if (hp !== 0) r.fail.push('說明頁的名牌設定不對：' + hp);
  console.log(JSON.stringify(r.out));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'see ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
