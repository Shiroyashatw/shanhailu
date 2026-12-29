// V2-P3 捏人收尾：同一句稱呼男女主角讀到的不同（頭上的話、面板、日誌）、NPC 互相叫的不變、表裡每一句在台詞裡都還在、
// 名字真的用上、六座鎮城與溪口都有銅鏡（走得到、撞得開、改了存得住）、舊存檔樣子不變、狐與羽的雙環髻露得出來、八族×男女真鍵盤開新局不丟錯。
// 用法：node v2/tests/pccall.js（設 SHOTS=資料夾 另外出圖）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), JS = path.resolve(__dirname, '../js'), SHOTS = process.env.SHOTS;
(async () => {
  const b = await chromium.launch(), errs = []; let fails = 0;
  const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
  const open = async (fast) => {
    const x = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await x.newPage(); p.on('pageerror', e => errs.push(e.message));
    if (fast) await p.addInitScript(() => { window.ACT_FAST = true; });
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && (PANEL || S.turn || window.ACT_FAST), null, { timeout: 180000 }); return p;
  };
  const shot = async (p, n) => { if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: SHOTS + '/' + n + '.png' }); } };
  let p = await open(1);

  // 1. 稱呼
  let r = await p.evaluate(() => {
    closePanel(); const out = {}, e = S.ents.find(q => q.k === 'npc' && !q.dead); P.x = e.x; P.y = e.y + 1;
    const txt = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
    out.F = PCY_F; out.M = PCY_M;
    for (const s of ['m', 'f']) {
      P.look = Object.assign(PL_DEF(), { sex: s }); const o = out[s] = {};
      o.f = PCY_F.map(q => txt(hl(q[0]))); o.m = PCY_M.map(q => txt(hl(q[0]))); o.html = txt(hlHTML('<b>「多謝好漢！」</b>'));
      log('伍長拍拍你：「敢下場就是好漢。」'); o.log = S.log[S.log.length - 1].t;
      interactPanel(e); HEAD.line = '「軍爺，您走前頭。」'; headRender(); o.head = hmEl.querySelector('.rgt').textContent; closePanel();
      say(e, '得救了！多謝好漢！'); const q = SAYS.find(x => /多謝/.test([x.text].concat(x.next || []).join())); o.say = q && hl(q.text + (q.next || []).join(''), q.cls).replace(/<[^>]+>/g, '');
      // NPC 互相叫的、旁白講別人的
      o.npc = ['蕭大哥說站這兒，我就站這兒。', '江大哥，赤鱬到底長什麼樣？', '諸葛大哥，你天天賣剩……', '唉，自家姊妹也要錢。', '「兄弟們，抄傢伙！」', '兩個漢子揪著領子', '換防這幾天，客房全讓軍爺佔了。', '兩個車夫是親兄弟，更不肯讓。', '北坡的兄弟就認得你。'].filter(t => txt(hl(t)) !== t);
    }
    P.look = null; out.none = pcyFix('多謝好漢！') === '多謝好漢！' && pcyFix(5) === 5 && pcyFix(undefined) === undefined; return out;
  });
  const n = r.F.length;
  ok(r.F.every((q, i) => r.m.f[i] === q[0] && r.f.f[i] === q[1] && q[0] !== q[1]), `女主角 ${n} 句換掉、男主角照原樣 ` + r.F.filter((q, i) => r.f.f[i] !== q[1] || r.m.f[i] !== q[0]).join('；'));
  ok(r.M.every((q, i) => r.f.m[i] === q[0] && r.m.m[i] === q[1]), `反過來：男主角 ${r.M.length} 句換掉`);
  ok(/就是好漢/.test(r.m.log) && /女中豪傑/.test(r.f.log), '日誌：' + r.f.log);
  ok(r.m.head.includes('軍爺，') && r.f.head.includes('官長，'), '對話框：' + r.m.head + '／' + r.f.head);
  ok(/多謝好漢/.test(r.m.say) && /多謝女俠/.test(r.f.say) && /多謝女俠/.test(r.f.html), '頭上的話：' + r.m.say + '／' + r.f.say);
  ok(!r.m.npc.length && !r.f.npc.length, 'NPC 互相叫的、旁白講別人的沒動 ' + r.m.npc.concat(r.f.npc));
  ok(r.none, '沒選過樣子的舊存檔照男主角念');
  // 表裡每一句都還在台詞裡（有人改了台詞，這裡就提醒把表也改掉）
  const src = [...fs.readFileSync(path.join(JS, '../index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(f => !/pc_call/.test(f)).map(f => fs.readFileSync(path.join(JS, '..', f), 'utf8')).join('\n');
  const gone = r.F.concat(r.M).map(q => q[0]).filter(k => !src.includes(k)); ok(!gone.length, '每一句原句都在台詞裡 ' + gone);

  // 2. 名字
  r = await p.evaluate(() => {
    P.look = Object.assign(PL_DEF(), { sex: 'f' }); P.name = '石阿山'; UI.refresh(); const o = { bar: document.getElementById('s-name').textContent };
    charPanel(); o.ch = panelEl.querySelector('h2').textContent; closePanel();
    o.save = JSON.parse(serialize()).P ? JSON.parse(serialize()).P.name : (serialize().match(/石阿山/) || [])[0]; return o;
  });
  ok(r.bar === '石阿山' && r.ch.includes('石阿山') && r.save === '石阿山', '左上名牌、角色面板、存檔都用取的名字 ' + JSON.stringify(r));

  // 3. 銅鏡：六座鎮城＋溪口，走得到、撞得開、改了存得住
  const T = await p.evaluate(() => [['xikou', ...PL_MIRROR_XK], ['wild', ...PL_MIRROR]].concat(Object.entries(PCY_MIRROR).map(([m, q]) => [m, ...q])));
  ok(T.length === 7, '七個地方有銅鏡 ' + T.map(q => q[0]));
  for (const [m, x, y] of T) {
    const q = await p.evaluate(([m, x, y]) => {
      closePanel(); S.t = Math.floor(S.t / 1440) * 1440 + 600; gotoMap(m, x, y + 1); closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); for (const e of S.ents) if (e.x === x && e.y === y + 1) e.x += 1;
      const z = BLD[ZN[K(x, y)]], d = z.doors[0], out = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => [d[0] + a, d[1] + b]).find(([a, b]) => passable(a, b) && ZN[K(a, b)] !== ZN[K(x, y)]);
      // 四鄰走得到的空格都還通到門外
      const near = [[-1, 0], [1, 0], [0, 1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => !OB[K(a, b)]);
      return { on: OB[K(x, y)] === O.MIRROR, n: z.n || z.id, wall: !passable(x, y - 1) || !passable(x, y + 1) || !passable(x - 1, y), cut: near.filter(([a, b]) => !findPath(null, a, b, ...out, 20000)), out };
    }, [m, x, y]);
    await p.keyboard.press('ArrowUp'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => PANEL ? panelEl.querySelector('h2').textContent : ''); if (m === 'zhennan' || m === 'zhendong') await shot(p, 'mirror_' + m);
    await p.evaluate(() => closePanel()); if (SHOTS) { await p.evaluate(() => { zoom = 4; resize(); }); await shot(p, 'room_' + m); }
    ok(q.on && q.wall && !q.cut.length && t === '銅鏡', `${m} ${q.n}：銅鏡在、不擋路、鍵盤撞得開 ` + JSON.stringify([q, t]));
  }
  const help = await p.evaluate(() => { const h = helpPages().find(q => q[0] === '樣子'); return h && h[1].replace(/<[^>]+>/g, ' '); });
  ok(help && ['溪口村', '灰窯鎮', '渡陰關', '鎮西城', '鎮北城', '鎮東城', '鎮南城', '三面鏡'].every(k => help.includes(k)), '說明頁「樣子」寫了每一處');
  if (SHOTS) { await p.evaluate(() => { helpPanel(); PANEL.pg = helpPages().findIndex(q => q[0] === '樣子'); PANEL.render ? renderPanel() : 0; }); await shot(p, 'help'); await p.evaluate(() => closePanel()); }

  // 4. 舊存檔：沒有 face／acc／outfit，讀進來樣子一樣；照銅鏡改髮式，存了再讀還在
  const hash = () => { const H = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7; for (const v of d) h = Math.imul(h ^ v, 16777619); return h; }; return [0, 1, 2].map(d => H(charSprite(plook(), d))).concat(H(bustCanvas(plook(), 'calm'))).join(); };
  const OLD = { head: 'pony', hair: '#7a4a2a', skin: 2, sex: 'f', cloth: '#8a3a34' };
  const reload = async () => { await p.evaluate(() => { save(); }); await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); };
  await p.evaluate((L) => { gotoMap('wild', PL_MIRROR[0], PL_MIRROR[1] + 1); closePanel(); P.look = L; }, OLD);
  const h0 = await p.evaluate(hash); await reload(); r = await p.evaluate(() => P.look);
  ok(JSON.stringify(r) === JSON.stringify(OLD) && await p.evaluate(hash) === h0, '舊存檔讀進來：欄位與畫都一樣');
  await p.evaluate(() => { closePanel(); P.x = PL_MIRROR[0]; P.y = PL_MIRROR[1] + 1; }); await p.keyboard.press('ArrowUp'); await p.waitForTimeout(500); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
  r = await p.evaluate(() => ({ L: P.look, pan: !!PANEL })); const h1 = await p.evaluate(hash);
  ok(!r.pan && r.L.head !== OLD.head && r.L.sex === 'f' && h1 !== h0, '舊存檔照銅鏡換髮式 ' + r.L.head); await reload();
  ok(JSON.stringify(await p.evaluate(() => P.look)) === JSON.stringify(r.L) && await p.evaluate(hash) === h1, '存了再讀，新樣子還在');

  // 5. 髮式與耳朵、羽冠：狐的環在兩耳之間、頭像看得穿環中間；鎮民不換
  r = await p.evaluate(() => {
    const L = (o) => plookOf(Object.assign({ sex: 'f', head: 'pc_loop', hair: '#1e1a1e', skin: 0, cloth: '#2f6f8f', face: 0, acc: '', outfit: PC_ART.outfit.f[0][0] }, o), {}, {}, 0);
    const hole = (l, xs) => { const g = bustCanvas(l, 'calm').getContext('2d'); return xs.map(([x, y]) => g.getImageData(x, y, 1, 1).data[3]); };
    return { hum: hole(L({}), [[7, 3], [24, 3]]), fox: hole(L({ race: 'fox' }), [[12, 3], [19, 3]]), yu: hole(L({ race: 'yumin' }), [[7, 3], [24, 3]]), h: [L({}).head, L({ race: 'fox' }).head, L({ race: 'fox', head: 'twin' }).head, L({ race: 'yumin', head: 'pc_two' }).head],
      npc: plookOf({ head: 'twin', sex: 'f', hair: '#1e1a1e', skin: 0, cloth: '#2f6f8f', race: 'fox' }, {}, {}, 0).head };
  });
  ok([r.hum, r.fox, r.yu].every(a => a.every(v => !v)), '黑髮雙環髻的頭像：環中間是空的（人、狐、羽）' + JSON.stringify(r));
  ok(r.h.join() === 'pc_loop,pc_loopf,pc_twinf,pc_twoi' && r.npc === 'twin', '狐、羽換排法；沒有新欄位的不換 ' + r.h + ' ' + r.npc);
  await p.context().close();

  // 6. 八族×男女：真鍵盤開新局走到出門
  for (let i = 0; i < 8; i++) for (const s of ['m', 'f']) {
    p = await open(0); for (let k = 0; k < i; k++) await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter'); if (s === 'f') await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    const a = await p.evaluate(() => { const bd = panelEl.querySelector('.body'); return { t: panelEl.querySelector('h2').textContent, fit: bd.scrollHeight <= bd.clientHeight && bd.scrollWidth <= bd.clientWidth }; });
    await p.keyboard.press('Enter'); await p.waitForTimeout(100); await p.keyboard.press('Enter');
    for (let k = 0; k < 40 && await p.evaluate(() => !!document.getElementById('intro')); k++) { await p.keyboard.press('Space'); await p.waitForTimeout(120); }
    await p.keyboard.press('Digit1'); await p.waitForTimeout(100); const x0 = await p.evaluate(() => P.x); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    const z = await p.evaluate(() => ({ x: P.x, race: P.race || 'human', L: P.look, pan: !!PANEL }));
    ok(a.t === '你的樣子' && a.fit && z.L && z.L.sex === s && !z.pan && z.x === x0 + 1, `${z.race} ${s} 開新局走得出門`); await p.context().close();
  }
  ok(!errs.length, '沒有頁面錯誤 ' + errs.slice(0, 3)); await b.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL OK'); process.exitCode = fails ? 1 : 0;
})();
