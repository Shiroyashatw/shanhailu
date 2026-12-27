// V2-B3 地圖面板（第 50 批）：node v2/tests/map50.js
// 「這一帶」的底是真的地面（顏色數）、進圖後自己先畫好、第二次開不重畫、東西變了只補那幾塊、借 drawObj 之後鏡頭還原；
// 同名地名 12 格內一次、字不相疊；溪口村有店名、交通那句；「天下」全開不用捲、點選照舊、節慶點到才寫、每個地方小圖不同；VC_OFF 畫回原樣
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.setDefaultTimeout(300000);
  await p.addInitScript(() => { window.ACT_FAST = true; window.NO_TUT = 1; window.STIR_OFF = true; window.EVT_OFF = true; window.CHAT_OFF = 1; });
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
  await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof vcArea === 'function');
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    closePanel(); save = () => {}; newGame(); closePanel(); S.t = 5 * 1440 + 660; SHL_TIME._force({ wx: 'clear' }); WXT = -1;
    window.T = {
      go(m, x = 56, y = 40) { closePanel(); if (mapId() !== m) gotoMap(m, x, y); P.x = x; P.y = y; closePanel(); headClose(); draw(performance.now()); },
      // 畫的時候寫了哪些字：[字, x, y, 半寬, 字高]
      words(f) { const got = [], m0 = mkc; mkc = function () { const a = m0.apply(this, arguments), g = a[1], f0 = g.fillText; g.fillText = function (t, x, y) { got.push([t, x, y, g.measureText(t).width / 2, +/(\d+)px/.exec(g.font)[1]]); return f0.apply(this, arguments); }; return a; }; try { f(); } finally { mkc = m0; } return got; },
      // 底圖有幾種顏色（不含字）
      colors(off) { const [c, g] = mkc(672, 480); if (off) g.drawImage(MINI_BASE, 0, 0, 112, 80, 0, 0, 112, 80); else vcArea(g); const d = new Uint32Array(g.getImageData(0, 0, 672, 480).data.buffer); return new Set(d).size; }
    };
  });

  // 進圖後不用開面板，自己先畫好；真的按 M 打開時一塊都不用畫
  await ev(() => T.go('wild', 84, 40)); await p.waitForFunction(() => { const s = VC_MAPS.get(GROUND); return s && !s.todo.size && VCW_BASE; });
  const n0 = await ev(() => VC.n);
  await p.keyboard.press('KeyM'); await p.waitForFunction(() => PANEL && panelEl.querySelector('img.bigmap').naturalWidth === 672);
  await p.keyboard.press('KeyM'); await p.waitForFunction(() => !PANEL); await p.keyboard.press('KeyM'); await p.waitForFunction(() => PANEL);
  assert.strictEqual(await ev(() => VC.n), n0, '開面板又重畫了底圖');
  const re = await ev(() => {
    closePanel(); const cam = [camx, camy, vg === view.getContext('2d'), NIGHT, SPARKS.length, hintEdge, canGather];
    const k = K(60, 60), o = OB[k], n = VC.n; OB[k] = o === O.TREE ? 0 : O.TREE; bigMapURL(); const one = VC.n - n; OB[k] = o; bigMapURL();
    const same = [camx, camy, vg === view.getContext('2d'), NIGHT, SPARKS.length, hintEdge, canGather].every((v, i) => v === cam[i]) && cam[2]; return { one, same };
  });
  assert.ok(re.one > 0 && re.one <= 6, '多一棵樹該只補那幾塊 ' + re.one); assert.ok(re.same, '畫完鏡頭、畫布沒還原');

  // 顏色數；字不重複、不相疊（全部戶外圖）
  const all = await ev(() => Object.keys(MAPS).filter(m => MAPS[m].out).map(m => {
    T.go(m); const W = T.words(bigMapURL).filter(w => w[0] !== '？' && w[0].length > 1 || w[0] === '你'), bad = [];
    W.forEach((a, i) => W.slice(0, i).forEach(c => {
      if (a[0] === c[0] && Math.max(Math.abs(a[1] - c[1]), Math.abs(a[2] - c[2])) <= 72) bad.push('重複 ' + a[0]);
      if (Math.abs(a[1] - c[1]) < a[3] + c[3] && Math.abs(a[2] - c[2]) < (a[4] + c[4]) / 2) bad.push('相疊 ' + a[0] + '／' + c[0]);
    }));
    const miss = (MAPS[m].exits || []).filter(e => !W.some(w => w[0][0] === '往' && w[0].endsWith(MAPS[e.to].name.split('・').pop()))).map(e => e.to);
    return { m, n: W.length, bad, miss, col: T.colors(), old: T.colors(1), names: m === 'xikou' ? W.map(w => w[0]) : 0, here: wmHere() };
  }));
  for (const r of all) {
    assert.deepStrictEqual(r.bad, [], r.m + ' 的地名'); assert.deepStrictEqual(r.miss, [], r.m + ' 有出口沒寫');
    assert.ok(r.col > 2000 && r.col > r.old * 20, `${r.m} 的底圖還是平色塊 ${r.old} → ${r.col}`);
  }
  console.log(all.map(r => `${r.m} ${r.old}→${r.col} 色 ${r.n} 字`).join('、'));
  const at = Object.fromEntries(all.map(r => [r.m, r]));
  for (const n of ['獵戶木屋', '雜貨棚', '藥婆草屋', '村長家', '溪口客店', '車棚']) assert.ok(at.xikou.names.includes(n), '溪口村沒標 ' + n);
  assert.strictEqual(at.xikou.names.filter(n => n === '北林').length, 1);
  assert.ok(/乘黃車/.test(at.xikou.here) && /乘黃車/.test(at.xishan.here) && /渡船/.test(at.heishui.here) && !/渡船|乘黃車/.test(at.front.here), '交通那句 ' + [at.xikou, at.xishan, at.heishui, at.front].map(r => r.here));

  // 天下：開局有霧；全開沒有霧、不用捲；點選照舊；記號的說明點到才寫
  const w0 = await ev(() => { T.go('wild', 84, 40); S.maps = {}; S.heard = {}; const fog = () => { const d = VCW_FOG.c.getContext('2d').getImageData(0, 0, 350, 240).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n / 84000; };
    worldMapURL(); const a = fog(); for (const m in WM.POS) if (MAPS[m]) S.heard[m] = 1; for (const k in FERRY_STOPS) delete FERRY_STOPS[k].shut; worldMapURL(); const z = fog();
    const pics = Object.keys(WM.POS).map(id => { const [c, g] = mkc(16, 16); vcPlace(g, id, 0, 0); return c.toDataURL(); }); return { a, z, pics: new Set(pics).size, n: pics.length }; });
  assert.ok(w0.a > .4 && w0.z === 0, '霧 ' + JSON.stringify(w0)); assert.strictEqual(w0.pics, w0.n, '有地方的小圖一樣或沒畫');
  await p.keyboard.press('KeyM'); await p.keyboard.press('Tab'); await p.waitForFunction(() => PANEL.pg === 1);
  const fit = () => ev(async () => { await panelEl.querySelector('img.bigmap').decode(); const b = panelEl.querySelector('.body'); return b.scrollHeight - b.clientHeight; });
  assert.ok(await fit() <= 0, '全部地點開出來還要捲');
  const nodes = await ev(() => wmGraph().nodes.map(n => ({ id: n.id, n: MAPS[n.id].name, mk: wmMarks(n.id).map(k => k.n) }))), mk = nodes.filter(n => n.mk.length);
  assert.ok(nodes.length >= 23 && mk.length > 0, '該有地方有記號'); const note = () => ev(() => panelEl.querySelector('.note').textContent);
  const first = await note(); for (const n of mk) for (const t of n.mk) assert.ok(!first.includes(t), '沒點也寫出來了 ' + t);
  for (const n of nodes) { await p.click(`.wm-at[data-arg="${n.id}"]`); const t = await note(); assert.ok(t.includes(n.n) && n.mk.every(k => t.includes(k)), `點${n.n}：${t}`); assert.ok(await fit() <= 0, `點${n.n}要捲`); await p.click(`.wm-at[data-arg="${n.id}"]`); }
  await p.keyboard.press('Escape');

  // 開關
  const off = await ev(() => { window.VC_OFF = 1; const n = VC.n, a = bigMapURL(), w = worldMapURL(); window.VC_OFF = 0; return { n: VC.n - n, d: a !== bigMapURL() && w !== worldMapURL() }; });
  assert.deepStrictEqual(off, { n: 0, d: true });
  await b.close();
  assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join(' | '));
  console.log('map50 ok');
})().catch(e => { console.error(e); process.exit(1); });
