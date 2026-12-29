// V2-P2 捏人的畫（art_pc.js）：每一種髮式、臉、配飾、衣款、甲、種族、方向、走路格都畫得出來且兩兩不同；鎮民 30 個 DEF 與舊存檔的主角跟改前逐像素一樣。
// 用法：node pcart.js [出圖資料夾]；node pcart.js --save 重存 pcart_base.json（V2=/改前的/v2 指到沒有 art_pc.js 的版本）
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = path.join(__dirname, 'pcart_base.json'), SAVE = process.argv.includes('--save'), OUT = !SAVE && process.argv[2];
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
  await p.addInitScript(() => { window.ACT_FAST = true; let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; });
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(process.env.V2 || path.join(__dirname, '..'), 'index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  // 沒變的那一半：鎮民、舊存檔的主角
  const now = await p.evaluate(() => {
    closePanel(); const H = (c) => { if (!c) return '-'; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261; for (const v of d) h = Math.imul(h ^ v, 16777619); return (h >>> 0).toString(36); };
    const one = (l) => [0, 1, 2, 4, 5, 6, 12, 14, 22].map(d => H(charSprite(l, d)) + H(charTop(l, d))).concat(['calm', 'smile', 'angry', 'calm~'].map(m => H(bustCanvas(l, m)))).join(), o = {};
    const ids = Object.keys(DEF).filter(k => DEF[k].look && !DEF[k].look.spr && DEF[k].look.head).sort(); for (let i = 0; i < 30; i++) { const id = ids[(i * ids.length / 30) | 0]; o[id] = one(DEF[id].look); }
    for (const [n, L] of [['none', undefined], ['m', { head: 'short', hair: '#5a3a28', skin: 0, sex: 'm', cloth: '#2f6f8f' }], ['f', { head: 'pony', hair: '#7a4a2a', skin: 2, sex: 'f', cloth: '#8a3a34', build: 'thin' }]])
      for (const E of [{}, { head: 'helm', chest: 'mail', main: 'spear' }, { head: 'cap', chest: 'leather' }]) o['old ' + n + ' ' + (E.chest || '')] = one(plookOf(L, E, {}, 1));
    return o;
  });
  if (SAVE) { fs.writeFileSync(BASE, JSON.stringify(now, null, 1)); console.log('存了', Object.keys(now).length, '筆', errs.length ? errs : ''); return b.close(); }
  const base = JSON.parse(fs.readFileSync(BASE)), fails = Object.keys(base).filter(k => now[k] !== base[k]).map(k => k + ' 的樣子變了');
  const r = await p.evaluate(() => {
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); }, A = PC_ART; let n = 0;
    const px = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 7, k = 0; for (let i = 0; i < d.length; i++) { h = Math.imul(h ^ d[i], 16777619); if (i % 4 === 3 && d[i]) k++; } return [h, k]; };
    const see = (o, dirs, E = {}) => { const l = plookOf(o, E, {}, 0), s = []; for (const d of dirs) { n++; const [h, k] = px(charSprite(l, d)), t = charTop(l, d); ok(k > 60, JSON.stringify(o) + ' dir' + d + ' 是空的'); ok(!t || t.h <= 6, JSON.stringify(o) + ' 太高'); s.push(h + (t ? '/' + px(t)[0] : '')); } const q = px(bustCanvas(l, 'calm')); ok(q[1] > 250, JSON.stringify(o) + ' 頭像是空的'); return [s, q[0]]; };
    const D3 = [0, 1, 2], RA = ['', ...Object.keys(XJR)], hairs = (x) => A.hair[x].concat(A.hair.any).map(v => v[0]);
    const diff = (name, list) => { const a = new Map(), u = new Map(); for (const [id, [s, q]] of list) { const k = s.join(); ok(!a.has(k), `${name} ${id} 小人跟 ${a.get(k)} 一樣`); a.set(k, id); ok(!u.has(q), `${name} ${id} 頭像跟 ${u.get(q)} 一樣`); u.set(q, id); } };
    for (const h of Object.keys(CH_HEADS)) for (const rows of [CH_HEADS[h].f, CH_HEADS[h].ov, CA_HB[h], CA_HS[h], CA_HBOV[h], CA_HSOV[h]]) if (rows) ok(rows.every(x => x.length === 16), h + ' 有一列不是 16 寬：' + rows.filter(x => x.length !== 16));
    for (const h of Object.keys(CH_BODIES)) for (const rows of [CH_BODIES[h].f, CA_BBK[h], CA_BSD[h].r]) ok(rows.every(x => x.length === 16), h + ' 有一列不是 16 寬：' + rows.filter(x => x.length !== 16));
    for (const x of ['m', 'f']) {
      const L = (o) => Object.assign({ sex: x, head: hairs(x)[0], hair: '#5a3a28', skin: 0, cloth: '#2f6f8f', face: 0, acc: '', outfit: A.outfit[x][0][0] }, o);
      ok(hairs(x).length === 8 && A.outfit[x].length === 3 && A.face.length === 6 && A.acc.length === 6, x + ' 的清單數目不對');
      diff(x + ' 髮', hairs(x).map(h => [h, see(L({ head: h }), D3)])); diff(x + ' 臉', A.face.map(([v]) => [v, see(L({ face: v }), D3)]));
      diff(x + ' 配飾', A.acc.map(([v]) => [v, see(L({ acc: v }), D3)])); diff(x + ' 衣', A.outfit[x].map(([v]) => [v, see(L({ outfit: v }), D3)]));
      // 髮 × 臉 × 配飾 × 衣款；髮 × 種族 × 身形 × 帽甲；走路每一格
      for (const h of hairs(x)) {
        for (const [f] of A.face) for (const [a] of A.acc) for (const [o] of A.outfit[x]) see(L({ head: h, face: f, acc: a, outfit: o }), D3);
        for (const race of RA) for (const build of ['', 'thin', 'stout']) for (const E of [{}, { head: 'helm', chest: 'mail', main: 'spear' }, { head: 'straw' }]) see(L(Object.assign({ head: h, acc: 'band' }, race && { race }, build && { build })), D3, E);
      }
      for (const [o] of A.outfit[x]) { const l = plookOf(L({ outfit: o }), {}, {}, 0), w = [4, 8, 12, 16].map(q => D3.map(d => px(charSprite(l, q + d))[0])); ok(new Set(w.map(v => v[2])).size === 4 && w[0][0] !== w[2][0] && w[0][1] !== w[2][1], `${x} ${o} 走路的格有重複`); }
      const arm = plookOf(L({}), { chest: 'mail', head: 'helm' }, {}, 0); ok(arm.body === 'plate' && arm.head === 'helmet', '穿甲沒換甲');
      // 神情與閉眼
      const l = plookOf(L({}), {}, {}, 0); ok(new Set(BST_MOODS.concat('calm~').map(m => px(bustCanvas(l, m))[0])).size === 9, x + ' 神情有重複');
      ok(px(charSprite(Object.assign({ eye: 'closed' }, l), 0))[0] !== px(charSprite(l, 0))[0], x + ' 閉眼沒變');
    }
    const T = (sex) => see({ sex, head: 'long', hair: '#5a3a28', skin: 0, cloth: '#2f6f8f', face: 0, acc: '', outfit: 'jin' }, D3), m = T('m'), f = T('f'); ok(D3.every(d => m[0][d] !== f[0][d]) && m[1] !== f[1], '同髮同衣，男女一樣');
    // 真的主角：改 P.look 會重算、存讀檔還在
    P.eq.chest = null; P.look = { sex: 'f', head: 'pc_two', hair: '#5a3a28', skin: 0, cloth: '#8a3a34', face: 0, acc: '', outfit: 'ru' }; const a = plook(); P.look.face = 3; const c = plook(); ok(a !== c && c.face === 3 && plook() === c, 'plook 沒跟著 face 重算'); P.look.acc = 'mole'; ok(plook().mole === 1, 'plook 沒跟著 acc 重算'); P.look.outfit = 'jin'; ok(plook().body === 'pc_fjin', 'plook 沒跟著 outfit 重算');
    loadState(serialize()); ok(P.look.outfit === 'jin' && plook().face === 3, '存讀檔後掉了'); draw(performance.now());
    return { fail, n };
  });
  fails.push(...r.fail, ...errs);
  if (OUT) {
    fs.mkdirSync(OUT, { recursive: true });
    const pics = await p.evaluate(() => {
      const A = PC_ART, out = {}, HAIR = ['#5a3a28', '#1e1a1e', '#a8743a', '#7a4a2a'], CL = { m: '#2f6f8f', f: '#8a3a34' };
      const L = (x, o) => Object.assign({ sex: x, head: x === 'f' ? 'pc_two' : 'short', hair: '#5a3a28', skin: 0, cloth: CL[x], face: 0, acc: '', outfit: A.outfit[x][0][0] }, o);
      // 一格：[字, 圖…]；['s', look, dir] 小人、['b', look, mood] 頭像
      const sheet = (rows, cw, ch) => { const cols = Math.max(...rows.map(r => r.length)), [c, g] = mkc(cw * cols, ch * rows.length); g.fillStyle = '#5f8a54'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; g.font = '700 14px sans-serif';
        rows.forEach((r, j) => r.forEach(([t, ...im], i) => { let x = i * cw + 4; const y = j * ch + 2; for (const [k, l, d] of im) if (k === 's') { plDraw(g, l, d, x, y, 4); x += 66; } else { g.drawImage(bustCanvas(l, d), x, y, 128, 128); x += 130; } g.fillStyle = '#fff'; g.fillText(t, i * cw + 6, j * ch + ch - 6); })); return c.toDataURL(); };
      const pk = (o, E = {}, Q = {}, a = 0) => plookOf(o, E, Q, a), sp = (l) => [0, 2, 1].map(d => ['s', l, d]);
      for (const x of ['m', 'f']) out['hair_' + x] = sheet([0, 4].map(q => A.hair[x].concat(A.hair.any).slice(q, q + 4).map(([h, n], i) => { const l = pk(L(x, { head: h, hair: HAIR[i] })); return [n, ...sp(l), ['b', l, 'calm']]; })), 336, 150);
      out.face = sheet(['m', 'f'].map(x => A.face.map(([v, n]) => { const l = pk(L(x, { face: v })); return [n, ['s', l, 0], ['b', l, 'calm']]; })), 204, 150);
      out.acc = sheet(['m', 'f'].map(x => A.acc.map(([v, n]) => { const l = pk(L(x, { acc: v })); return [n, ['s', l, 0], ['s', l, 2], ['b', l, 'smile']]; })), 270, 150);
      out.outfit = sheet(['m', 'f'].map(x => A.outfit[x].map(([v, n]) => { const l = pk(L(x, { outfit: v })); return [n, ...sp(l), ['b', l, 'calm']]; })), 336, 150);
      out.race = sheet(['m', 'f'].flatMap(x => [0, 4].map(q => ['', ...Object.keys(XJR)].slice(q, q + 4).map((race, i) => { const l = pk(L(x, Object.assign({ head: x === 'f' ? ['pc_two', 'pc_loop', 'pc_bob', 'long'][i] : ['short', 'pc_half', 'pc_crop', 'pony'][i], outfit: A.outfit[x][i % 3][0] }, race && { race }))); return [race || 'human', ...sp(l), ['b', l, 'calm']]; }))), 336, 150);
      out.armor = sheet(['m', 'f'].flatMap(x => [L(x), L(x, { head: x === 'f' ? 'long' : 'pony' })].map(o => [['皮甲 小帽', { chest: 'leather', head: 'cap' }], ['鐵甲 盔 槍', { chest: 'mail', head: 'helm', main: 'spear' }], ['皮襖 斗笠 刀', { chest: 'qiu', head: 'hat', main: 'saber' }]].map(([n, E]) => { const l = pk(o, E, {}, 1); return [n, ...sp(l), ['b', l, 'calm']]; }))), 336, 150);
      out.walk = sheet(['m', 'f'].flatMap(x => A.outfit[x].map(([v]) => [0, 2, 1].map(d => [v, ...[4, 8, 12, 16].map(q => ['s', pk(L(x, { outfit: v, acc: 'scarf' })), q + d])]))), 276, 112);
      return out;
    });
    for (const k in pics) fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(pics[k].split(',')[1], 'base64'));
  }
  for (const f of fails.slice(0, 30)) console.log('FAIL', f);
  console.log(fails.length ? `${fails.length} 條沒過` : `全過：畫了 ${r.n} 張，鎮民與舊存檔 ${Object.keys(base).length} 筆照舊`);
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
