// V2-AC 看得出什麼能互動：委託榜貼身描邊、走開就不描；滑鼠說明寫出動作與狀態；腳下有東西、面前有物件時提示列出現，面板開著時不出現；說明面板兩層
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });   // 跑條立刻完成（act.js）
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
    S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60;   // 白天十點，委託榜開著
    const find = (o) => { for (let k = 0; k < MW * MH; k++) if (OB[k] === o) return k; };
    const stand = (k) => { const x = k % MW, y = (k / MW) | 0; for (const [dx, dy] of DIRS) if (passable(x + dx, y + dy) && !entAt(x + dx, y + dy)) { P.x = x + dx; P.y = y + dy; return true; } return false; };
    // 畫一格，記下 render 這一格真的描邊的物件
    const edged = () => { const got = new Set(), f = hintEdge; hintEdge = (x, y, k) => { const v = f(x, y, k); if (v) got.add(k); return v; }; draw(performance.now()); hintEdge = f; return got; };

    // 1. 委託榜：貼身描邊，走開就不描
    const bk = find(O.BOARD); ok(stand(bk), '委託榜旁站不了人');
    ok(edged().has(bk), '站在委託榜旁沒描邊');
    P.x += (P.x - bk % MW) * 3 || 0; P.y += (P.y - ((bk / MW) | 0)) * 3 || 0;
    ok(!edged().has(bk), '走開了委託榜還在描邊');
    // 門不描、鎮上的樹不描（沒事做）
    const dk = find(O.DOOR); stand(dk); ok(!edged().has(dk), '門被描邊了');

    // 2. 滑鼠說明：動作與狀態
    out.board = tipText(bk % MW, (bk / MW) | 0); ok(/撞上去：看委託/.test(out.board), '委託榜說明沒寫動作：' + out.board);
    S.t = 10 * 1440 + 20 * 60; out.boardShut = tipText(bk % MW, (bk / MW) | 0); ok(/打烊・08:00 開門/.test(out.boardShut), '委託榜打烊沒寫：' + out.boardShut);
    S.t = 10 * 1440 + 10 * 60;
    const zk = +Object.keys(NODE_AT).find(k => NODE_AT[k].o === O.GN_ZX && nodeShown(+k)), zx = zk % MW, zy = (zk / MW) | 0;
    out.herb = tipText(zx, zy); ok(/撞上去：採止血草（半小時）<\/small>$/.test(out.herb), '採集點說明不對：' + out.herb);
    (S.nodes || (S.nodes = {}))[zk] = gday(); out.herbDone = tipText(zx, zy); ok(/今天採過了/.test(out.herbDone), '採過沒寫：' + out.herbDone);
    let tk = -1; for (let k = 0; k < MW * MH && tk < 0; k++) if (OB[k] === O.TREE && !inTown(k % MW, (k / MW) | 0)) tk = k;
    out.tree = tipText(tk % MW, (tk / MW) | 0); ok(out.tree.includes('撞上去：撿柴（1 小時）'), '樹說明不對：' + out.tree);
    const qian = S.ents.find(e => e.def === 'np_qian'); out.qian = tipText(qian.x, qian.y); ok(/顧店中|在路上|打烊/.test(out.qian), '店主沒寫在做什麼：' + out.qian);
    S.t = 10 * 1440 + 23 * 60; out.qianNight = doingOf(qian); ok(/打烊|回家睡覺|睡著/.test(out.qianNight), '店主夜裡狀態不對：' + out.qianNight); S.t = 10 * 1440 + 10 * 60;
    const wolf = spawnFoe(Object.keys(FOE)[0], tk % MW, ((tk / MW) | 0) + 1) || S.ents[S.ents.length - 1]; wolf.hp = Math.ceil(wolf.mhp * 0.2);
    out.foe = tipText(wolf.x, wolf.y); ok(out.foe.includes('垂死'), '敵人沒寫傷勢：' + out.foe); wolf.hp = wolf.mhp; ok(doingOf(wolf).includes('無傷'), '滿血敵人應是無傷'); S.ents = S.ents.filter(e => e !== wolf);
    // 上鎖的箱子寫難度
    const ck = Object.keys(S.cont).find(k => S.cont[k].lock > 0);
    if (ck) { out.chest = tipText(ck % MW, (ck / MW) | 0); ok(/上鎖（撬鎖 \d）/.test(out.chest), '上鎖箱子沒寫難度：' + out.chest); }

    // 3. 提示列：腳下有東西、面前有委託榜時出現；面板開著時不出現
    stand(bk); P.face = [bk % MW - P.x, ((bk / MW) | 0) - P.y]; S.gitems.push({ id: 'bread', n: 1, x: P.x, y: P.y, z: -1 }); hintBar();   // 面前是委託榜：F 看榜，撿腳下的寫 G（V2-RD）
    out.bar = $('hintbar').textContent; ok(!$('hintbar').hidden && out.bar.includes('G 撿起：乾餅') && out.bar.includes('面前：委託榜（看委託）'), '提示列不對：' + out.bar);
    ok(getComputedStyle($('hintbar')).pointerEvents === 'none', '提示列會擋滑鼠');
    openPanel({ render: () => ({ title: 'x', body: 'y' }) }); hintBar(); ok($('hintbar').hidden, '面板開著時提示列還在'); closePanel();
    S.gitems.pop(); P.x = 30; P.y = 60; while (!passable(P.x, P.y) || DIRS.some(([dx, dy]) => OB[K(P.x + dx, P.y + dy)] || entAt(P.x + dx, P.y + dy) || !passable(P.x + dx, P.y + dy))) P.x++;   // 四周都是陸地（水邊可能有魚影）
    hintBar(); ok($('hintbar').hidden, '空地上提示列應該不出現：' + $('hintbar').textContent);

    // 4. 說明面板兩層：八個大類都在、每頁第一行寫這是什麼去哪裡做；方向鍵換頁；歡迎只有一頁和「開始冒險」（頁名不寫死，別項加頁不用改這裡）
    helpPanel(); out.cats = [...panelEl.querySelectorAll('.hcat')].map(t => t.textContent);
    ok(out.cats.join() === HELP_CATS.join() && out.cats.length === 8, '說明的大類不對：' + out.cats);
    ok(panelEl.querySelector('.tab.on').textContent === '基本操作' && [...panelEl.querySelectorAll('.tab:not([hidden])')].every(t => helpCatOf(t.textContent) === 0), '開始類底下的頁不對');
    PANEL.key('ArrowRight'); ok(panelEl.querySelector('.tab.on').textContent !== '基本操作', '方向鍵沒換頁'); closePanel();
    helpPanel(true); ok(!panelEl.querySelector('.tab') && [...panelEl.querySelectorAll('.opt')].map(b => b.textContent).join() === '1開始冒險', '歡迎面板不對'); closePanel();
    return { fail, out };
  });
  // 1280×800：點每個大類、再點那一類底下的每一頁，都點得開；內容長了可以捲（第 37 批 7C），但不可以有字被切掉、擠出框（helpClip）
  const scroll = [], seen = [];
  await p.evaluate(() => helpPanel());
  for (let c = 0; c < 8; c++) {
    await p.click(`#panel .hcat[data-arg="${c}"]`);
    const ids = await p.evaluate(() => [...panelEl.querySelectorAll('.tab:not([hidden])')].map(t => t.dataset.arg));
    if (!ids.length) r.fail.push('大類 ' + c + ' 底下沒有頁');
    for (const i of ids) {
      await p.click(`#panel .tab[data-arg="${i}"]`);
      const s = await p.evaluate(() => { const b = panelEl.querySelector('.body'), pr = b.getBoundingClientRect(), bad = [];
        for (const el of b.querySelectorAll('*')) { if (el.closest('[hidden]')) continue; const cs = getComputedStyle(el), q = el.getBoundingClientRect(); if (!q.width) continue;
          if (q.right > pr.right + 1 || q.left < pr.left - 1) bad.push('出框「' + el.textContent.trim().slice(0, 8) + '」');
          if ((cs.overflowX === 'hidden' || cs.overflowY === 'hidden') && cs.textOverflow !== 'ellipsis' && el.tagName !== 'IMG' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)) bad.push('切掉「' + el.textContent.trim().slice(0, 8) + '」'); }
        if (b.scrollHeight > b.clientHeight + 1 && getComputedStyle(b).overflowY !== 'auto') bad.push('捲不到');
        return [panelEl.querySelector('.tab.on').textContent, [...new Set(bad)].slice(0, 3).join(''), !!b.querySelector('.hlead')]; });
      if (!s[2]) r.fail.push(s[0] + ' 沒有第一行說明');
      seen.push(s[0]); if (s[1]) scroll.push(s[0] + ':' + s[1]);
    }
  }
  const total = await p.evaluate(() => helpPages().length);
  if (seen.length !== total) r.fail.push(`有頁沒歸到任何大類：${seen.length}/${total}`);
  await p.evaluate(() => { closePanel(); helpPanel(true); }); { const s = await p.evaluate(() => { const b = panelEl.querySelector('.body'); return [b.scrollHeight, b.clientHeight]; }); if (s[0] > s[1] + 1) scroll.push('歡迎:' + s); }
  if (scroll.length) r.fail.push('說明頁有字被切掉：' + scroll.join(' '));
  console.log(JSON.stringify(r.out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const fail = r.fail.concat(errs);
  console.log(fail.length ? 'FAIL ' + JSON.stringify(fail, null, 1) : 'hint ok');
  await b.close();
  process.exit(fail.length ? 1 : 0);
})();
