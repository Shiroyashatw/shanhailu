// V2-YE 對話泡泡不壓介面：node v2/tests/bubble.js
// 1280×800 與 1024×768：說話的人在畫面內靠四角、在畫面外、兩人同時說、互動輪盤在右上角——
// 每個泡泡（.bub，輪盤的泡泡也是）都不跟介面框（act.js UI_BOX）相交、泡泡彼此不疊、都在畫面裡；畫面外的人縮成貼邊的一小條（.edge，帶方向箭頭與名字）
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const [W, H] of [[1280, 800], [1024, 768]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } });
    await p.addInitScript(() => { window.ACT_FAST = true; window.CHAT_OFF = 1; });
    p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + require('path').resolve(__dirname, '../index.html'));
    await p.waitForTimeout(500);
    await p.evaluate(() => {
      closePanel(); save = () => {}; newGame(); S.t = 14 * 1440 + 600; window.GUIDE_FORCE = 1; refreshHUD();
      window.T = {
        put(e, fx, fy) { const ts = 16 * zoom / dpr; e.x = Math.floor(fx * app.clientWidth / ts + camx / 16); e.y = Math.floor(fy * app.clientHeight / ts + camy / 16); ANIM.clear(); },
        npc: (i) => S.ents.filter(e => e.k === 'npc' && !e.dead)[i],
        clear() { for (const s of SAYS.slice()) sayDrop(s); headClose(); closePanel(); },
        // 量：泡泡的矩形、介面框的矩形、相交的組合
        check() {
          const a = app.getBoundingClientRect(), R = (el) => { const r = el.getBoundingClientRect(); return [r.left - a.left, r.top - a.top, r.width, r.height]; };
          const hit = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
          const bubs = [...onmap.querySelectorAll('.bub')].map(el => ({ r: R(el), edge: el.classList.contains('edge'), t: el.textContent.slice(0, 8) }));
          const ui = uiRects(), bad = [];
          bubs.forEach((x, i) => {
            ui.forEach((u, j) => { if (hit(x.r, u)) bad.push(`${x.t} 壓到 ${UI_BOX.filter(id => { const el = document.getElementById(id); return el && !el.hidden && el.offsetHeight; })[j]}`); });
            bubs.slice(i + 1).forEach(y => { if (hit(x.r, y.r)) bad.push(`${x.t} 疊到 ${y.t}`); });
            if (x.r[0] < 0 || x.r[1] < 0 || x.r[0] + x.r[2] > app.clientWidth || x.r[1] + x.r[3] > app.clientHeight) bad.push(`${x.t} 出畫面`);
          });
          return { n: bubs.length, edge: bubs.filter(x => x.edge).length, bad };
        }
      };
    });
    const line = '「有點樣子了。」「聽——林子邊那隻，昨天被我的夾子夾瘸了腿，你去看看。」';
    const cases = [
      ['右下角', `T.put(T.npc(0), .93, .9); say(T.npc(0), ${JSON.stringify(line)}, { ms: 60000 })`, 1, 0],
      ['右上角', `T.put(T.npc(0), .9, .12); say(T.npc(0), ${JSON.stringify(line)}, { ms: 60000 })`, 1, 0],
      ['左下角', `T.put(T.npc(0), .08, .88); say(T.npc(0), ${JSON.stringify(line)}, { ms: 60000 })`, 1, 0],
      ['左上角兩人', `const a = T.npc(0), c = T.npc(1); T.put(a, .08, .1); c.x = a.x + 1; c.y = a.y; say(a, ${JSON.stringify(line)}, { ms: 60000 }); say(c, '我也聽說了，那隻狼兇得很。', { ms: 60000 })`, 2, 0],
      ['畫面外', `const a = T.npc(0), c = T.npc(1), d = T.npc(2); T.put(a, 1.15, 1.2); T.put(c, .4, -.3); T.put(d, -.2, .5); say(a, ${JSON.stringify(line)}, { ms: 60000 }); say(c, '喂——那邊的，等一下！', { ms: 60000 }); say(d, '誰在那裡？', { ms: 60000 })`, 3, 3],
      ['輪盤右上角', `const e = S.ents.find(x => x.k === 'npc' && DEF[x.def].inn); e.st = 'n'; P.x = MW - 5; P.y = 9; e.x = MW - 5; e.y = 8; ANIM.clear(); interactPanel(e)`, 1, 0]
    ];
    for (const [name, code, n, edge] of cases) {
      await p.evaluate(`T.clear(); ${code}`); await p.waitForTimeout(250);
      const r = await p.evaluate(() => T.check());
      assert.deepStrictEqual({ n: r.n, edge: r.edge, bad: r.bad }, { n, edge, bad: [] }, `${W} 寬・${name}：${JSON.stringify(r)}`);
      if (edge) {   // 貼邊那條看得出誰、往哪個方向
        const strip = await p.evaluate(() => [...onmap.querySelectorAll('.bub.edge')].map(el => [el.dataset.arr, el.textContent]));
        assert.ok(strip.every(([a, t]) => /^[↖↑↗←→↙↓↘]$/.test(a) && /：/.test(t)), '貼邊的條沒有方向或名字 ' + JSON.stringify(strip));
      }
    }
    await p.close();
  }
  await b.close();
  assert.deepStrictEqual(errs, [], '頁面錯誤 ' + errs.join(' | '));
  console.log('bubble ok');
})().catch(e => { console.error(e); process.exit(1); });
