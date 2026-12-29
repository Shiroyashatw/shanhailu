// V2-ZA 小人零件與畫法（SPEC-V2-LOOK 第 3 節）：每一種頭、身體、手上背上、身形與附加、狀態層各畫一個（正面、背面、側面），
// 斷言畫得出來、不丟例外、不是空的、同類兩兩不同、往上多出的不超過 6 列、走路的腳設對；側身畫得出來、跟正面不同，走路四格兩兩不同；
// 只有舊欄位的 look 的輸出與 looks_base.json 逐像素相同（第 45 批 5A 重畫了人，基準重收過）。刻意改了人的畫法就重收：REBASE=1 node tests/looks.js
// 另出總覽圖（放大 4 倍、底下標 id）與 40 個像真人的組合、12 個人放進灰窯鎮水井廣場的截圖。
// 用法：node tests/looks.js [輸出資料夾，預設 /tmp/claude-0/s/256272881378/scratchpad/za]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const url = 'file://' + path.resolve(__dirname, '../index.html');
const OUT = process.argv[2] || '/tmp/claude-0/s/256272881378/scratchpad/za';
const BASE = JSON.parse(fs.readFileSync(path.join(__dirname, 'looks_base.json'), 'utf8'));

// 40 個像真的人
const PEOPLE = [
  ['農夫', { head: 'douli', hair: '#3a2a22', skin: 1, body: 'short', cloth: '#7a8a5a', pants: '#4a4438', hand: 'hoe', beardStyle: 'stubble' }],
  ['雨天農夫', { head: 'douli', hair: '#3a2a22', skin: 2, body: 'suoyi', cloth: '#7a8a5a', pants: '#4a4438', wet: 1 }],
  ['漁夫', { head: 'douli', hair: '#2a2622', skin: 2, body: 'vest', cloth: '#d8d0b8', trim: '#3a5a7a', pants: '#3a4a5a', hand: 'rod' }],
  ['獵戶', { head: 'furcap', hair: '#3a2a1a', skin: 1, body: 'leather', cloth: '#5a6a3a', pants: '#4a3a2a', back: 'bow', beardStyle: 'full', brow: 'thick' }],
  ['礦工', { head: 'kerchief', hat: '#5a5450', hair: '#2a2420', skin: 2, body: 'bare', pants: '#3a3a44', sash: '#6a4a2a', hand: 'hammer', dirty: 1 }],
  ['窯工', { head: 'kerchief', hat: '#8e3a2a', hair: '#2a2420', skin: 1, body: 'short', cloth: '#6a5a4a', pants: '#3a3430', back: 'basket', dirty: 1 }],
  ['掌櫃', { head: 'cap', hair: '#2a2420', skin: 0, body: 'gown', cloth: '#6a4a3a', hand: 'abacus', beardStyle: 'mustache', waist: 'keys' }],
  ['郎中', { head: 'topknot', hair: '#3a3430', skin: 0, body: 'gown', cloth: '#d8d4c4', back: 'box', beardStyle: 'goatee' }],
  ['書生', { head: 'topknot', hair: '#1e1a1e', skin: 3, body: 'gown', cloth: '#7a9ab0', hand: 'book', build: 'thin', brow: 'thin' }],
  ['差役', { head: 'futou', hair: '#2a2420', skin: 1, body: 'tunic', cloth: '#3a3a4a', pants: '#2a2a34', sash: '#c2402e', waist: 'token', hand: 'club' }],
  ['兵', { head: 'helmet', hair: '#2a2420', skin: 1, body: 'armor', cloth: '#8e2c22', pants: '#3a3430', hand: 'spear' }],
  ['軍官', { head: 'helmet', hair: '#2a2420', skin: 1, body: 'plate', cloth: '#8e2c22', plume: 1, hand: 'saber', beardStyle: 'full', build: 'tall' }],
  ['鏢師', { head: 'band', hat: '#c2402e', hair: '#2a2420', skin: 2, body: 'leather', cloth: '#4a5a6a', pants: '#3a3430', back: 'sword', scar: 1 }],
  ['僧', { head: 'tonsure', skin: 0, hair: '#000000', body: 'kasaya', cloth: '#b0a890', trim: '#b84a2e', hand: 'staff' }],
  ['乞丐', { head: 'wild', hair: '#4a4038', skin: 2, body: 'rag', cloth: '#7a6a5a', pants: '#5a5048', hand: 'bowl', dirty: 1, beardStyle: 'stubble' }],
  ['說書人', { head: 'cap', hat: '#2a2a3a', hair: '#8a8480', skin: 0, body: 'gown', cloth: '#5a3a5a', hand: 'fan', beardStyle: 'long', wrinkle: 1 }],
  ['更夫', { head: 'kerchief', hat: '#3a3a4a', hair: '#5a5450', skin: 1, body: 'short', cloth: '#4a4a5a', pants: '#2a2a34', hand: 'lantern', wrinkle: 1 }],
  ['挑夫', { head: 'douli', hair: '#2a2420', skin: 2, body: 'short', cloth: '#8a7a5a', pants: '#4a4438', back: 'pole' }],
  ['樵夫', { head: 'band', hat: '#6a5a3a', hair: '#3a2a22', skin: 2, body: 'vest', cloth: '#8a7a5a', trim: '#5a4a3a', back: 'bundle', hand: 'axe', beardStyle: 'stubble' }],
  ['廚子', { head: 'kerchief', hat: '#f1ead8', hair: '#2a2420', skin: 0, body: 'apron', cloth: '#7a6a5a', hand: 'ladle', build: 'stout', beardStyle: 'mustache' }],
  ['大戶', { head: 'crown', hair: '#2a2420', skin: 3, body: 'silk', cloth: '#8a2a3a', trim: '#e0b040', sash: '#e0b040', build: 'stout', waist: 'pouch', beardStyle: 'goatee' }],
  ['官', { head: 'futou', hair: '#2a2420', skin: 0, body: 'silk', cloth: '#3a5a8a', trim: '#e0b040', sash: '#2a2630', beardStyle: 'long', waist: 'token' }],
  ['巫', { head: 'nuo', hair: '#2a1a1a', skin: 2, body: 'robe', cloth: '#6a2a2a', trim: '#e0a040', hand: 'staff' }],
  ['鬼市商人', { head: 'veil', hat: '#6a4a7a', hair: '#1e1a22', skin: 3, body: 'cloak', cloth: '#3a2a4a', trim: '#1e1a26', pants: '#1e1a22', hand: 'lantern', eye: 'narrow' }],
  ['西口商旅', { head: 'turban', hair: '#2a2420', skin: 2, body: 'furcoat', cloth: '#a8784a', pants: '#5a4a3a', back: 'pack', beardStyle: 'full', earring: 1 }],
  ['南荒人', { head: 'braid', hair: '#1e1a1e', skin: 2, body: 'short', cloth: '#2e4a7a', pants: '#8a3a2a', paint: '#c84a2a', earring: 1, hand: 'spear' }],
  ['南荒女子', { head: 'veil', hat: '#2e4a7a', hair: '#1e1a1e', skin: 2, body: 'skirt', cloth: '#2e4a7a', pants: '#8a3a2a', paint: '#c84a2a', earring: 1 }],
  ['老人', { head: 'bald', hair: '#c8c4bc', skin: 0, body: 'robe', cloth: '#6a6458', build: 'stoop', hand: 'cane', beardStyle: 'long', wrinkle: 1, eye: 'closed' }],
  ['小孩', { head: 'twin', hair: '#2a2018', skin: 0, body: 'kid', cloth: '#c85a4a', kid: 1 }],
  ['村姑', { head: 'braid', hair: '#2a2018', skin: 0, body: 'skirt', cloth: '#c8a0a0', pants: '#5a7a5a', hand: 'basket', flower: '#e86a8a' }],
  ['洗衣婦', { head: 'kerchief', hat: '#7a9ab0', hair: '#2a2018', skin: 1, body: 'dress', cloth: '#8a8a6a', back: 'basket', wet: 1 }],
  ['老闆娘', { head: 'bun', hair: '#1e1a1e', skin: 0, body: 'silk', cloth: '#a83a4a', trim: '#e0b040', sash: '#2a2630', hairpin: '#e0b040', earring: 1, hand: 'fan' }],
  ['藥婆', { head: 'bun', hair: '#d8d4cc', skin: 1, body: 'dress', cloth: '#4a6a4a', build: 'stoop', hand: 'cane', wrinkle: 1, mole: 1 }],
  ['匪', { head: 'band', hat: '#3a3430', hair: '#2a2420', skin: 2, body: 'leather', cloth: '#5a4a3a', pants: '#3a3430', hand: 'axe', mask: 1, scar: 1 }],
  ['囚', { head: 'wild', hair: '#2a2420', skin: 1, body: 'rag', cloth: '#a8a090', pants: '#7a7468', blood: 1, pale: 1 }],
  ['行旅', { head: 'douli', hair: '#2a2420', skin: 1, body: 'cloak', cloth: '#5a6a5a', trim: '#4a3a2a', back: 'pack', hand: 'staff' }],
  ['琴師', { head: 'topknot', hair: '#1e1a1e', skin: 3, body: 'gown', cloth: '#e0dccc', back: 'qin', brow: 'thin' }],
  ['拳師', { head: 'band', hat: '#e0d8c0', hair: '#2a2420', skin: 2, body: 'bare', pants: '#2a2a34', sash: '#c2402e', build: 'stout', brow: 'thick' }],
  ['旗手', { head: 'helmet', hair: '#2a2420', skin: 1, body: 'armor', cloth: '#3a5a7a', pants: '#3a3430', hand: 'flag', back: 'shield' }],
  ['雪中獵戶', { head: 'furcap', hair: '#3a2a1a', skin: 1, body: 'furcoat', cloth: '#6a4a3a', pants: '#4a3a2a', hand: 'bow', snowy: 1, beardStyle: 'full' }]
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const r = await p.evaluate(({ BASE, PEOPLE, REBASE }) => {
    closePanel();
    const fail = [], ok = (c, m) => { if (!c) fail.push(m); };
    const px = (c) => c ? Array.from(c.getContext('2d').getImageData(0, 0, c.width, c.height).data).join(',') : '';
    const filled = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; };
    // 一個人：主體＋往上多出的，畫成 16×22
    const full = (look, back) => { const [c, g] = mkc(16, 22), s = charSprite(look, back), t = charTop(look, back); if (t) g.drawImage(t, 0, 6 - t.h); g.drawImage(s, 0, 6); return c; };
    const B0 = { head: 'short', hair: '#4a3020', skin: 0, body: 'tunic', cloth: '#5a7a9a', pants: '#4a4458' };
    // 總覽：每格正面＋背面放大 4 倍，底下一行字
    const sheet = (cells, cols, title) => {
      const cw = 222, ch = 112, rows = Math.ceil(cells.length / cols), [c, g] = mkc(cw * cols, ch * rows + 30);
      g.fillStyle = '#3c4a3c'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
      g.fillStyle = '#fff'; g.font = '700 18px sans-serif'; g.fillText(title, 8, 21);
      cells.forEach(([lab, look], i) => {
        const x = (i % cols) * cw, y = 30 + ((i / cols) | 0) * ch;
        g.fillStyle = (i + ((i / cols) | 0)) & 1 ? '#5a6a50' : '#62725a'; g.fillRect(x, y, cw, ch);
        g.drawImage(full(look, 0), x + 6, y + 2, 64, 88); g.drawImage(full(look, 1), x + 78, y + 2, 64, 88); g.drawImage(full(look, 2), x + 150, y + 2, 64, 88);
        g.fillStyle = '#fff'; g.font = '700 13px sans-serif'; g.fillText(lab, x + 6, y + ch - 6);
      });
      return c.toDataURL();
    };
    const out = {};
    const NEWH = Object.keys(CH_HEADS), OLDH = Object.keys(HEADS), NEWB = Object.keys(CH_BODIES), OLDB = Object.keys(BODIES).filter(k => k !== 'kid');
    const HANDS = Object.keys(CH_HAND), BACKS = Object.keys(CH_BACK), WAISTS = Object.keys(CH_WAIST);
    const groups = {
      head: NEWH.map(h => [h, Object.assign({}, B0, { head: h })]),
      body: NEWB.map(bd => [bd, Object.assign({}, B0, { body: bd, trim: '#8a5a3a' })]),
      hand: HANDS.map(h => [h, Object.assign({}, B0, { hand: h })]),
      back: BACKS.map(h => [h, Object.assign({}, B0, { back: h })]),
      beardStyle: ['stubble', 'mustache', 'goatee', 'full', 'long'].map(v => [v, Object.assign({}, B0, { beardStyle: v })]),
      eye: ['narrow', 'wide', 'closed'].map(v => [v, Object.assign({}, B0, { eye: v, head: 'bald' })]),
      brow: ['thick', 'thin'].map(v => [v, Object.assign({}, B0, { brow: v, head: 'bald' })]),
      build: ['thin', 'stout', 'tall', 'stoop'].map(v => [v, Object.assign({}, B0, { build: v })]),
      waist: WAISTS.map(v => [v, Object.assign({}, B0, { waist: v })]),
      mark: [['scar', { scar: 1 }], ['mole', { mole: 1 }], ['wrinkle', { wrinkle: 1 }], ['paint', { paint: '#c84a2a' }], ['earring', { earring: 1 }], ['hairpin', { hairpin: '#e0b040' }], ['flower', { flower: '#e86a8a' }], ['sash', { sash: '#c2402e' }]].map(([k, v]) => [k, Object.assign({}, B0, v)]),
      state: ['wet', 'snowy', 'dirty', 'blood', 'pale'].map(v => [v, Object.assign({}, B0, { [v]: 1 })])
    };
    // 規格裡的 id 全都有
    for (const h of ['topknot', 'pony', 'braid', 'twin', 'kerchief', 'douli', 'cap', 'futou', 'crown', 'furcap', 'turban', 'veil', 'nuo', 'band', 'tonsure', 'wild']) ok(CH_HEADS[h], `少了頭 ${h}`);
    for (const h of ['short', 'gown', 'vest', 'furcoat', 'leather', 'plate', 'kasaya', 'rag', 'silk', 'bare', 'skirt', 'cloak', 'suoyi']) ok(CH_BODIES[h], `少了身體 ${h}`);
    for (const h of ['staff', 'cane', 'fan', 'lantern', 'pipe', 'broom', 'hoe', 'hammer', 'ladle', 'book', 'abacus', 'spear', 'sword', 'saber', 'axe', 'bow', 'club', 'flag', 'bowl', 'rod', 'basket']) ok(CH_HAND[h], `少了 hand ${h}`);
    for (const h of ['basket', 'pack', 'pole', 'bow', 'sword', 'spear', 'shield', 'box', 'bundle', 'qin']) ok(CH_BACK[h], `少了 back ${h}`);
    for (const h of ['gourd', 'pouch', 'keys', 'token', 'knife']) ok(CH_WAIST[h], `少了 waist ${h}`);
    // 每一個畫得出來、不丟例外、不是空的、往上不超過 6 列；同類兩兩不同（正面或背面至少一面）
    out.n = 0;
    for (const [grp, list] of Object.entries(groups)) {
      const seen = new Map(), base = px(full(B0, 0)) + '|' + px(full(B0, 1));
      for (const [id, look] of list) {
        let f, k;
        try { f = full(look, 0); k = full(look, 1); } catch (e) { fail.push(`${grp} ${id} 丟例外：${e.message}`); continue; }
        out.n++;
        ok(filled(f) > 60 && filled(k) > 60, `${grp} ${id} 畫出來是空的`);
        const t0 = charTop(look, 0), t1 = charTop(look, 1); ok((!t0 || t0.h <= 6) && (!t1 || t1.h <= 6), `${grp} ${id} 往上超過 6 列`);
        const sig = px(f) + '|' + px(k);
        ok(sig !== base, `${grp} ${id} 跟沒加一樣`);
        if (seen.has(sig)) fail.push(`${grp} ${id} 跟 ${seen.get(sig)} 一模一樣`); else seen.set(sig, id);
      }
    }
    // 側身：每一樣都畫得出來、跟正面不同、往上不超過 6 列；'side' 跟 2 是同一張；走路的四格兩兩不同（正背面併腳的兩格就是站著那張）
    for (const [grp, list] of Object.entries(Object.assign({ oldHead: OLDH.map(h => [h, Object.assign({}, B0, { head: h })]), oldBody: OLDB.map(h => [h, Object.assign({}, B0, { body: h })]), kid: [['kid', Object.assign({}, B0, { kid: 1, body: 'kid', head: 'twin' })]], people: PEOPLE }, groups))) for (const [id, look] of list) {
      let sd, w; try { sd = full(look, 2); w = [0, 1, 2].map(d => [1, 2, 3, 4].map(f => px(charSprite(look, d + 4 * f)))); } catch (e) { fail.push(`${grp} ${id} 側身或走路丟例外：${e.message}`); continue; }
      ok(filled(sd) > 60, `${grp} ${id} 側身是空的`); ok(px(sd) !== px(full(look, 0)) && px(sd) !== px(full(look, 1)), `${grp} ${id} 側身跟正面或背面一樣`);
      const t = charTop(look, 2); ok(!t || t.h <= 6, `${grp} ${id} 側身往上超過 6 列`); ok(charSprite(look, 'side') === charSprite(look, 2), `${grp} ${id} 'side' 不是側面`);
      ok(new Set(w[2]).size === 4, `${grp} ${id} 側身走路的四格有重複`); if (!look.back) for (const d of [0, 1]) ok(w[d][0] !== w[d][2] && w[d][0] !== w[d][1], `${grp} ${id} ${d ? '背面' : '正面'}走路兩隻腳一樣`);
    }
    // 大人的 look 寫了 body: 'kid'（官道的跑單人）：照短衣畫，走路、側身都不能丟例外
    for (let d = 0; d < 28; d++) try { charSprite(Object.assign({}, B0, { body: 'kid' }), d); } catch (e) { fail.push(`大人穿 kid 身體 dir ${d} 丟例外：${e.message}`); break; }
    for (const [n, a, b] of [['頭', NEWH.concat(OLDH), 'head'], ['身體', NEWB.concat(OLDB), 'body'], ['手上', HANDS, 'hand'], ['背上', BACKS, 'back']]) { const m = new Map(); for (const id of a) { if (id === 'pc_twoi') continue; const s = px(full(Object.assign({}, B0, { [b]: id }), 2)); if (m.has(s)) fail.push(`側身的${n} ${id} 跟 ${m.get(s)} 一模一樣`); m.set(s, id); } }
    // 走路的腳：長衫、裙、袍、袈裟、錦袍沒有分開的腿
    for (const bd of NEWB) ok(!!charSprite(Object.assign({}, B0, { body: bd })).legs === !!CH_BODIES[bd].legs, `${bd} 的 legs 不對`);
    for (const bd of ['gown', 'skirt', 'kasaya', 'silk']) ok(!charSprite(Object.assign({}, B0, { body: bd })).legs, `${bd} 不該有分開的腿`);
    for (const bd of ['short', 'vest', 'leather', 'plate', 'rag', 'bare', 'cloak', 'suoyi', 'furcoat']) ok(charSprite(Object.assign({}, B0, { body: bd })).legs === 14, `${bd} 走路腳不會動`);
    ok(charSprite(Object.assign({}, B0, { kid: 1, body: 'kid', head: 'twin' })).legs === 15, '小孩的腳');
    // 舊 look：跟改動前逐像素相同（looks_base.json 是改動前收的）
    const H = (c) => { const d = c.getContext('2d').getImageData(0, 0, 16, 16).data; let h = 2166136261; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619); return (h >>> 0).toString(36) + '.' + (c.legs || 0); };
    out.old = 0; out.oldDiff = [];
    for (const [k, v] of Object.entries(BASE)) {
      const l = JSON.parse(k); out.old++;
      const got = [H(charSprite(l, 0)), H(charSprite(l, 1))];
      if (REBASE) v.splice(0, 2, ...got);
      if (got[0] !== v[0] || got[1] !== v[1]) out.oldDiff.push(k);
      ok(charTop(l, 0) === null && charTop(l, 1) === null, `舊 look 有了往上的圖：${k}`);
    }
    ok(out.old > 300, '舊 look 收得太少');
    ok(!out.oldDiff.length, `舊 look 變了 ${out.oldDiff.length} 個：${out.oldDiff.slice(0, 3).join(' ')}`);
    // 動物、紅霧不受影響
    ok(charTop({ spr: 'wolf' }, 0) === null && charTop({ mist: 'yao' }, 0) === null, '動物或紅霧有往上的圖');
    // 快取：同一個 look 回同一張
    const L1 = Object.assign({}, B0, { head: 'douli', hand: 'hoe' });
    ok(charSprite(L1) === charSprite(Object.assign({}, L1)) && charTop(L1) === charTop(Object.assign({}, L1)), '沒有快取');
    // 做事的動畫：drawEnt 畫的那張不帶 hand
    {
      const e = S.ents.find(x => x.k === 'npc' && DEF[x.def] && DEF[x.def].look && !x.dead), d = DEF[e.def], l0 = d.look;
      d.look = Object.assign({}, l0, { hand: 'hoe' });
      const seen = [], cs = charSprite; charSprite = function (look, back) { seen.push(look); return cs(look, back); };
      const tp = taPose; taPose = () => ({ t: { up: 0, fx: 1, D: { nohand: 1 }, tool: null }, fr: [null, 8, 8, 0, 0, 0, 0, 0] });
      try { drawEnt(e, [e.x, e.y, 0], performance.now()); } catch (x) { fail.push('做事中 drawEnt 丟例外：' + x.message); }
      taPose = tp; charSprite = cs; d.look = l0;
      ok(seen.length && seen.every(l => !l.hand), '做事時手上還畫著 hand');
    }
    // 總覽圖
    out.heads = sheet(OLDH.map(h => ['(舊) ' + h, Object.assign({}, B0, { head: h })]).concat(groups.head), 9, '頭（正面、背面、側面）：前 9 個是原有的');
    out.bodies = sheet(OLDB.map(h => ['(舊) ' + h, Object.assign({}, B0, { body: h })]).concat(groups.body).concat(groups.build.map(([k, v]) => ['build ' + k, v])).concat([['kid', Object.assign({}, B0, { kid: 1, body: 'kid' })]]), 9, '身體與身形 build');
    out.items = sheet(groups.hand.map(([k, v]) => ['hand ' + k, v]).concat(groups.back.map(([k, v]) => ['back ' + k, v])), 8, '手上 hand（21）與背上 back（10）');
    out.extras = sheet(groups.beardStyle.map(([k, v]) => ['鬍 ' + k, v]).concat(groups.eye.map(([k, v]) => ['eye ' + k, v]), groups.brow.map(([k, v]) => ['brow ' + k, v]), groups.mark, groups.waist.map(([k, v]) => ['waist ' + k, v]), groups.state), 8, '頭的附加、腰、狀態層');
    out.people = sheet(PEOPLE, 8, '像真的人（40）');
    // 正常大小的一排（1 倍與 2 倍），看縮小後分不分得出
    {
      const [c, g] = mkc(40 * 20 + 20, 22 * 3 + 60); g.fillStyle = '#5a7a4a'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
      PEOPLE.forEach(([, l], i) => { g.drawImage(full(l, 0), 10 + i * 20, 6); g.drawImage(full(l, 0), 10 + (i % 20) * 40, 34 + ((i / 20) | 0) * 46, 32, 44); });
      out.small = c.toDataURL();
    }
    if (REBASE) out.base = BASE;
    return { fail, out };
  }, { BASE, PEOPLE, REBASE: !!process.env.REBASE });
  if (r.out.base) fs.writeFileSync(path.join(__dirname, 'looks_base.json'), JSON.stringify(r.out.base));
  const save = (f, d) => fs.writeFileSync(path.join(OUT, f), Buffer.from(d.split(',')[1], 'base64'));
  for (const k of ['heads', 'bodies', 'items', 'extras', 'people', 'small']) save(k + '.png', r.out[k]);
  // 12 個人放進灰窯鎮水井廣場
  const town = await p.evaluate((PEOPLE) => {
    closePanel(); if (mapId() !== 'wild') gotoMap('wild', 84, 20);
    let wk = -1, best = 1e9; for (let k = 0; k < MW * MH; k++) if (OB[k] === O.WELL) { const x = k % MW, y = (k / MW) | 0, d = Math.abs(x - 84) + Math.abs(y - 20); if (inTown(x, y) && d < best) { best = d; wk = k; } }
    const wx = wk % MW, wy = (wk / MW) | 0;
    S.t = 14 * 1440 + 720; SHL_TIME._force({}); P.x = wx; P.y = wy + 2; P._path = null;
    const tmpl = S.ents.find(e => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].look);
    const pick = [0, 2, 4, 6, 9, 12, 13, 14, 17, 20, 29, 31], spots = [];
    for (let dy = -3; dy <= 4 && spots.length < 12; dy++) for (let dx = -5; dx <= 5 && spots.length < 12; dx++) { const x = wx + dx, y = wy + dy; if ((dx + dy) % 2 === 0 && passable(x, y) && !entAt(x, y) && !(x === P.x && y === P.y)) spots.push([x, y]); }
    pick.forEach((i, j) => { if (!spots[j]) return; const id = 'za_look_' + j; DEF[id] = Object.assign({}, DEF[tmpl.def], { look: PEOPLE[i][1], n: PEOPLE[i][0], role: PEOPLE[i][0], lookAsIs: 1 }); S.ents.push(Object.assign({}, tmpl, { id: 900000 + j, def: id, x: spots[j][0], y: spots[j][1], st: 'w', down: 0, follow: 0, fx: j % 2 ? -1 : 1, up: j % 3 === 2 ? 1 : 0, _path: null })); });
    headClose(); hover = null; ANIM.clear(); draw(performance.now());
    return { wx, wy, n: spots.length };
  }, PEOPLE.map(x => [x[0], x[1]]));
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, 'in_town.png') });
  // 小人不重畫：同一段六秒連畫兩遍，第二遍一張都不能新建（第一遍會有人剛好第一次換到飄動、眨眼的那一格）
  const perf = await p.evaluate(() => { const t = performance.now(), cyc = () => { for (let d = 0; d <= 6000; d += 250) draw(t + d); }; cyc(); const n0 = CH_SPR.size; cyc(); return CH_SPR.size - n0; });
  const fail = r.fail.slice(); if (perf > 0) fail.push(`重畫時多建了 ${perf} 張小人圖`);
  if (errs.length) fail.push('頁面錯誤：' + errs.slice(0, 3).join(' | '));
  console.log(`畫了 ${r.out.n} 種；舊 look ${r.out.old} 個，變了 ${r.out.oldDiff.length} 個；水井 ${JSON.stringify(town)}；圖存在 ${OUT}`);
  await b.close();
  if (fail.length) { console.log('FAIL\n' + fail.join('\n')); process.exit(1); }
  console.log('PASS');
})();
