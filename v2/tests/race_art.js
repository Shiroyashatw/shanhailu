// V2-8J 種族的畫：不帶 race 或 human 逐像素照舊；七族的正背側、走路、孩子、頭像八種神情＋閉眼都跟人族不同、不同族不共用；
// 頭×身全部組合畫得出來、往上不超過 6 列；神情之間、眨眼有差；夸父高三列；選樣子裡固定髮色不可選、種族不會掉；夜裡厭火人會亮。最後印每族 200 個 look 第一次畫的毫秒。
// 用法：node tests/race_art.js [出圖資料夾]（給了才出圖：每族走路格、頭像、組合、帽盔、實景）
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(() => {
    closePanel(); const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, RS = Object.keys(XJR);
    const px = (c) => c ? c.getContext('2d').getImageData(0, 0, c.width, c.height).data.join() : '', full = (l, d) => { const t = charTop(l, d); return px(charSprite(l, d)) + '|' + (t ? t.h + ':' + px(t) : ''); };
    const HE = Object.keys(HEADS).concat(Object.keys(CH_HEADS)), BO = Object.keys(BODIES).filter(k => k !== 'kid').concat(Object.keys(CH_BODIES));
    const B0 = { head: 'short', hair: '#4a3020', skin: 0, body: 'tunic', cloth: '#5a7a9a', pants: '#4a4458' }, W = (o) => Object.assign({}, B0, o);
    const KID = { kid: 1, body: 'kid', head: 'twin' }, ODD = [{}, KID, { hand: 'spear', back: 'basket' }, { arm: 'shield', back: 'sword' }, { build: 'stout' }, { build: 'thin' }, { build: 'tall' }, { build: 'stoop' }, { scarf: 1, snowy: 1, wet: 1, pale: 1 }, { beardStyle: 'long', brow: 'thin' }, { plume: 1, head: 'helmet', fem: 1 }];
    // 1. 人族照舊
    for (const o of ODD.concat(HE.map(head => ({ head })), BO.map(body => ({ body })))) {
      for (let d = 0; d < 27; d++) if ((d & 3) < 3) ok(full(W(o), d) === full(W(Object.assign({ race: 'human' }, o)), d), 'human 小人變了 ' + JSON.stringify(o) + d);
      for (const m of ['calm', 'smile', 'fear']) ok(px(bustCanvas(W(o), m)) === px(bustCanvas(W(Object.assign({ race: 'human' }, o)), m)), 'human 頭像變了 ' + JSON.stringify(o));
    }
    // 2. 七族：每向每格、孩子、頭像都看得出來，兩兩不同
    for (const o of [{}, KID]) {
      for (const d of [0, 1, 2, 4, 12, 6, 14, 22]) { const seen = new Map([[full(W(o), d), 'human']]); for (const race of RS) { const s = full(W(Object.assign({ race }, o)), d); ok(!seen.has(s), `${race} 跟 ${seen.get(s)} 同一張（${o.kid ? '孩子' : '大人'} dir ${d}）`); seen.set(s, race); } }
      for (const m of BST_MOODS.concat('calm~')) { const seen = new Map([[px(bustCanvas(W(o), m)), 'human']]); for (const race of RS) { const s = px(bustCanvas(W(Object.assign({ race }, o)), m)); ok(!seen.has(s), `${race} 頭像跟 ${seen.get(s)} 同一張（${m}）`); seen.set(s, race); } }
    }
    for (const race of RS) {
      ok(new Set(BST_MOODS.concat('calm~').map(m => px(bustCanvas(W({ race }), m)))).size === 9, race + ' 八種神情＋閉眼有重複');
      ok(new Set([0, 4, 12].map(d => full(W({ race }), d))).size === 3 && new Set([2, 6, 10, 14, 18].map(d => full(W({ race }), d))).size === 5, race + ' 走路格有重複');
      ok(charSprite(W({ race })) === charSprite(W({ race })) && charSprite(W({ race })).legs === charSprite(W({})).legs, race + ' 快取或腳不對');
      let n = 0;
      for (const head of HE) for (const body of BO) for (const d of [0, 1, 2]) { try { const l = W({ race, head, body, trim: '#c8a050' }), c = charSprite(l, d), t = charTop(l, d); n++; if (c.width !== 16 || c.height !== 16 || (t && t.h > 6)) fail.push(`${race} ${head} ${body} ${d} 大小不對`); } catch (e) { fail.push(`${race} ${head} ${body} ${d} ${e.message}`); } }
      ok(n === HE.length * BO.length * 3, race + ' 組合沒畫完');
      for (const o of ODD.concat(Object.keys(CH_HAND).map(hand => ({ hand })), Object.keys(CH_BACK).map(back => ({ back })))) for (let d = 0; d < 27; d++) if ((d & 3) < 3) try { charSprite(W(Object.assign({ race }, o)), d); } catch (e) { fail.push(`${race} ${JSON.stringify(o)} ${d} ${e.message}`); }
      ok(xjrPreview(race).length > 200 && xjrPreview(race) !== xjrPreview('human'), race + ' 預覽');
    }
    const topY = (l) => { const t = charTop(l, 0); if (t) return -t.h; const d = charSprite(l, 0).getContext('2d').getImageData(0, 0, 16, 16).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return (i >> 2) / 16 | 0; };
    ok(topY(W({})) - topY(W({ race: 'kuafu' })) === 3 && topY(W(KID)) - topY(W(Object.assign({ race: 'kuafu' }, KID))) === 2, '夸父沒有高三列、孩子沒有高兩列');
    // 3. 選樣子：固定髮色一格、不可選；存下來種族還在；plook 帶種族、換種族會換圖
    P.look = { head: 'short', hair: '#5a3a28', skin: 0, sex: 'm', cloth: '#2f6f8f', race: 'yanhuo' }; const a = plook(); ok(a.race === 'yanhuo', 'plook 沒帶 race'); P.look.race = 'fox'; ok(plook().race === 'fox' && plook() !== a, '換種族沒重算'); P.look.race = 'baimin';
    plPanel(0); const row = () => [...panelEl.querySelectorAll('.lkp-row')].find(x => /^髮色/.test(x.textContent)).querySelectorAll('button');
    ok(row().length === 1 && row()[0].disabled, '白民的髮色還能選'); const hd = [...panelEl.querySelectorAll('[data-arg^="head:"]')].pop().dataset.arg; panelEl.querySelector(`[data-arg="${hd}"]`).click(); panelEl.querySelector('[data-act="ok"]').click(); ok(P.look.race === 'baimin' && P.look.head === hd.slice(5), '選完樣子種族掉了');
    P.look.race = 'fox'; plPanel(1); ok(row().length === PL_PICK.hair.length, '狐民的髮色該能選'); closePanel();
    // 4. 夜裡微亮
    P.look.race = 'yanhuo'; draw(performance.now()); ok(XJR_GLOW.a.length >= 1, '厭火人沒有記下微光'); P.look.race = 'human'; draw(performance.now() + 9); const g1 = XJR_GLOW.a.length; draw(performance.now() + 20); ok(XJR_GLOW.a.length === g1 && g1 === 0, '微光的清單沒清掉');
    // 5. 速度：每族 200 個沒畫過的 look；整輪跑三次取中間
    const T = {}, B = {}; let z = 0; const med = (v) => v.sort((x, y) => x - y)[v.length >> 1].toFixed(0);
    for (let k = 0; k < 3; k++) for (const race of ['human'].concat(RS)) {
      const L = Array.from({ length: 200 }, (_, i) => W({ race, head: HE[i % HE.length], body: BO[i % BO.length], cloth: '#' + (0x300000 + ++z * 7).toString(16) }));
      let t = performance.now(); for (const l of L) { charSprite(l, 0); charTop(l, 0); } (T[race] = T[race] || []).push(performance.now() - t);
      t = performance.now(); for (const l of L) bustCanvas(l, 'calm'); (B[race] = B[race] || []).push(performance.now() - t);
    }
    return { fail, T: Object.keys(T).map(k => `${k} ${med(T[k])}/${med(B[k])}`).join('、'), RS };
  });
  if (OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    const pics = await p.evaluate((RS) => {
      const N = { human: '人族', fox: '青丘狐民', kuafu: '夸父遺民', baimin: '白民', yanhuo: '厭火人', yumin: '羽民', qigong: '奇肱人', maomin: '毛民' }, out = {}, HE = Object.keys(HEADS).filter(h => h !== 'skull').concat(Object.keys(CH_HEADS)), BO = Object.keys(BODIES).filter(k => k !== 'kid' && k !== 'bones').concat(Object.keys(CH_BODIES));
      const mk = (w, h) => { const q = mkc(w, h); q[1].fillStyle = '#5f9a50'; q[1].fillRect(0, 0, w, h); q[1].imageSmoothingEnabled = false; q[1].font = '700 15px sans-serif'; return q; }, tx = (g, t, x, y) => { g.fillStyle = '#fff'; g.fillText(t, x, y); }, kidOf = (o) => Object.assign({}, o, { kid: 1, body: 'kid', head: 'twin', hat: undefined });
      for (const r of RS) {
        const L = xjrSample(r);
        { const [c, g] = mk(7 * 84 + 70, 6 * 112 + 30); tx(g, N[r] + '：站、跨、併、換腳跨、併、衣襬動、做事　（左欄：正、背、側；下三列孩子）', 6, 20);
          [L, kidOf(L)].forEach((l, k) => [0, 1, 2].forEach(d => { tx(g, ['正', '背', '側'][d], 8, 90 + (k * 3 + d) * 112); for (let f = 0; f < 7; f++) plDraw(g, l, d + 4 * f, 40 + f * 88, 26 + (k * 3 + d) * 112, 5); })); out['walk_' + r] = c.toDataURL(); }
        { const M = BST_MOODS.concat('calm~'), [c, g] = mk(9 * 132 + 6, 2 * 152 + 6); M.forEach((m, i) => { g.drawImage(bustCanvas(L, m), 6 + i * 132, 4, 128, 128); tx(g, m, 10 + i * 132, 148); if (['calm', 'smile', 'surprise', 'sad', 'calm~'].includes(m)) { g.drawImage(bustCanvas(kidOf(L), m), 6 + i * 132, 156, 128, 128); tx(g, '孩子 ' + m, 10 + i * 132, 300); } }); out['bust_' + r] = c.toDataURL(); }
      }
      for (let k = 0; k < RS.length; k += 2) { const w = HE.length * 34 + 10, [c, g] = mk(w * 2, BO.length * 45 + 24); [0, 1].forEach(q => { const race = RS[k + q]; if (!race) return; tx(g, `${N[race]}：${HE.length} 種頭 × ${BO.length} 種身體（正背側輪著）`, q * w + 4, 16); HE.forEach((head, i) => BO.forEach((body, j) => plDraw(g, Object.assign({}, xjrSample(race), { head, body, hat: undefined, trim: '#c8a050' }), (i + j) % 3, q * w + 4 + i * 34, 22 + j * 45, 2))); }); out['combo_' + (k / 2 + 1)] = c.toDataURL(); }
      { const H = ['helmet', 'hat', 'douli', 'cap', 'futou', 'kerchief', 'furcap', 'turban', 'hood', 'crown', 'band', 'nuo'], [c, g] = mk(H.length * 104 + 90, 8 * 72 + 6); ['human'].concat(RS).forEach((race, i) => { tx(g, N[race], 4, i * 72 + 44); H.forEach((head, j) => { const l = Object.assign({}, xjrSample(race), { head, hat: undefined }); plDraw(g, l, 0, 90 + j * 104, i * 72 + 2, 3); plDraw(g, l, j & 1 ? 1 : 2, 140 + j * 104, i * 72 + 2, 3); }); }); out.hats = c.toDataURL(); }
      return out;
    }, r.RS);
    for (const k in pics) fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(pics[k].split(',')[1], 'base64'));
    const town = (night) => p.evaluate((night) => {
      closePanel(); if (mapId() !== 'wild') gotoMap('wild', 84, 20); const X = 83, Y = 24, N = { fox: '青丘狐民', kuafu: '夸父遺民', baimin: '白民', yanhuo: '厭火人', yumin: '羽民', qigong: '奇肱人', maomin: '毛民' };
      S.t = 14 * 1440 + (night ? 1320 : 720); SHL_TIME._force({ wx: 'clear' }); P.x = X; P.y = Y + 2; P._path = null; P.look = null; const tm = S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].look);
      S.ents = S.ents.filter(e => e === P || Math.abs(e.x - X) > 12 || Math.abs(e.y - Y) > 8);
      const mk = (id, look, x, y, up) => { DEF[id] = Object.assign({}, DEF[tm.def], { look, n: N[look.race] || '人族', role: '', lookAsIs: 1 }); S.ents.push(Object.assign({}, tm, { id: 910000 + S.ents.length, def: id, x, y, st: 'n', up, fx: 1 })); };
      ['human', 'fox', 'kuafu', 'baimin', 'yanhuo', 'yumin', 'qigong', 'maomin'].forEach((q, i) => { const L = xjrSample(q); mk('xj_' + q, L, X - 6 + i * 2, Y + 3, 0); mk('xjb_' + q, L, X - 6 + i * 2, Y - 2, 1); mk('xjk_' + q, Object.assign({}, L, { kid: 1, body: 'kid', head: i & 1 ? 'twin' : 'short', hat: undefined }), X - 5 + i * 2, Y + 5, 0); });
      headClose(); hover = null; ANIM.clear();
    }, night);
    for (const n of [0, 1]) { await town(n); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, n ? 'town_night.png' : 'town.png') }); }
    await p.evaluate(() => { P.look = { head: 'short', hair: '#5a3a28', skin: 0, sex: 'm', cloth: '#5a3a6a', race: 'yanhuo' }; plPanel(0); }); await p.waitForTimeout(200); await p.screenshot({ path: path.join(OUT, 'plook.png') });
  }
  await b.close(); if (errs.length) r.fail.push('頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log('200 個 look 第一次畫（小人／頭像，毫秒）：' + r.T);
  if (r.fail.length) { console.log('FAIL ' + r.fail.length + '\n' + r.fail.slice(0, 20).join('\n')); process.exit(1); } console.log('PASS');
})();
