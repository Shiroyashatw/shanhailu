'use strict';
/* V2-8S 外區地城的事件與陷阱：二十四件事件物件（五個歇腳的大人用 NPC 的畫法 charSprite）、六種看得出來的陷阱。只畫，規則在 dun_ev2.js。
 * 照 46–47 批定案的「可愛」：圓、亮、乾淨，外框 OUT，左上來光、三階色。樣子 0 沒做、1 做完、2 做完的另一種。 */
Object.assign(O, { XE_BASE: 8600, XT_ICE: 8630, XT_BAM: 8631, XT_FIRE: 8632, XT_GAS: 8633, XT_STEP: 8634, XT_ZAP: 8635 });
// 順序同 dun_ev2.js 的 XS_EV
['冰裡的小箱|冰裡凍著一口小箱', '避風的獵戶|靠著牆搓手，自己走進來避風的', '背風的雪窩|一堆乾淨的雪', '結霜的兵器架|鐵架上結著白霜',
  '倒下的青竹|竹節還是綠的', '石燈|小小一座，燈盞裡還有油', '躲雨的採藥人|揹著藥簍，等雨停', '石槽|接著滴水，滿到槽邊',
  '炭堆|還紅著，燙得很', '石狐|面前一只空碟', '冒熱氣的石縫|像灶口一樣暖', '一排陶罐|封著泥',
  '冒瘴氣的裂縫|黃霧後頭有一只錢袋', '歇腳的行商|坐在貨箱邊喘口氣', '受潮的火藥箱|畫著紅圈，離火遠一點', '吊著的貨網|繩子繃得緊緊的',
  '風口|對面的石台上有個布包', '引雷的銅柱|頂上劈啪作響', '歇腳的採玉人|繩索盤在腰上', '石磬|風一吹就嗡嗡地響',
  '空的大貝殼|卡在牆縫裡，塞著東西', '海水窪|底下有東西反光', '挑零件的匠人|挑夠一袋就上去', '轉著的機括|咔咔地響，濺著火星'
].forEach((s, i) => { const [n, t] = s.split('|'); ODEF[O.XE_BASE + i] = { n, b: true, s: false, l: 0, t: t + '。', mini: '#c88ae0' }; });
// trap：擋你（撞上去出選單），怪照走（game.js passable）
for (const [o, n] of [['XT_ICE', '薄冰坑'], ['XT_BAM', '彈竹'], ['XT_FIRE', '噴火口'], ['XT_GAS', '瘴囊'], ['XT_STEP', '鬆石階'], ['XT_ZAP', '帶電銅片']]) ODEF[O[o]] = { n, b: true, s: false, l: 0, t: '', mini: '#e0503a', trap: 1 };

{
  const SH = (g, x, y, w) => { R(g, 'rgba(20,16,30,.24)', x, y, w, 2); R(g, 'rgba(20,16,30,.16)', x + 1, y + 2, w - 2, 1); };
  // 圓角盒：外框、左上亮、右下暗；c＝[暗, 中, 亮]
  const box = (g, x, y, w, h, c) => { R(g, OUT, x + 1, y, w - 2, h); R(g, OUT, x, y + 1, w, h - 2); R(g, c[1], x + 1, y + 1, w - 2, h - 2); R(g, c[2], x + 1, y + 1, w - 3, 1); R(g, c[2], x + 1, y + 1, 1, h - 3); R(g, c[0], x + 2, y + h - 2, w - 3, 1); R(g, c[0], x + w - 2, y + 2, 1, h - 3); };
  // 圓塊：每列半寬 hw，置中在 cx
  const lump = (g, cx, y0, hw, c) => hw.forEach((w, j) => { const y = y0 + j; R(g, OUT, cx - w, y, w * 2, 1); if (!j || j === hw.length - 1) return; for (let x = cx - w + 1; x < cx + w - 1; x++) { const u = (x - cx) / w + (j / hw.length - .5) * 1.3; R(g, u < -.62 ? c[2] : u > .5 ? c[0] : c[1], x, y, 1, 1); } });
  const pat = (g, rows, p, x, y) => PX(g, rows, Object.assign({ k: OUT }, p), x, y);
  const D = (i, w, h, v, f, fn, ms) => { if (ms) fn.ms = ms; defObj(O.XE_BASE + i, w, h, v, f, fn); };
  const spark = (g, x, y, c) => { R(g, c, x - 1, y, 3, 1); R(g, c, x, y - 1, 1, 3); R(g, '#ffffff', x, y, 1, 1); };
  const ICE = ['#5ea6d0', '#8fd0f0', '#dcf4ff'], ST = ['#6c6880', '#9a96aa', '#cfccd8'], WD = ['#8a5a30', '#b87c42', '#e0aa68'], CU = ['#8a5224', '#c8843a', '#ffd890'], BAG = ['#8a6a3a', '#c89a54', '#f0cc88'];
  const bag = (g, x, y) => pat(g, ['..kkk..', '..krk..', '.kabbk.', 'kaabbck', 'kabbbck', '.kkkkk.'], { r: '#e0503a', a: BAG[2], b: BAG[1], c: BAG[0] }, x, y);

  /* ---- 北山 ---- */
  D(0, 16, 18, 2, 1, (g, v) => {
    SH(g, 1, 15, 14);
    if (v) { box(g, 3, 8, 10, 8, WD); R(g, OUT, 3, 7, 10, 3); R(g, '#3a2a34', 4, 8, 8, 1); for (const [x, y] of [[0, 14], [13, 13], [6, 15]]) { R(g, OUT, x, y, 3, 3); R(g, ICE[2], x, y, 2, 2); } return; }
    lump(g, 8, 1, [3, 5, 6, 7, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7], ICE);
    R(g, '#3e6e98', 4, 6, 8, 8); R(g, '#a8743e', 5, 7, 6, 6); R(g, '#d8a460', 5, 7, 6, 1); R(g, '#7a5230', 5, 9, 6, 1); R(g, '#ffd84a', 7, 9, 2, 2);
    for (let i = 0; i < 5; i++) R(g, '#f4fcff', 3 + i, 8 - i, 1, 2);
    spark(g, 12, 4, '#f4fcff');
  });
  const man = (i, look, prop) => D(i, 16, 20, 1, 2, (g, v, f) => { SH(g, 3, 17, 10); const c = charSprite(look, 0); g.drawImage(c, ((16 - c.width) / 2) | 0, 19 - c.height); prop(g, f); }, 620);
  man(1, { head: 'furcap', hat: '#8a5a3a', hair: '#3a2a22', skin: 2, body: 'furcoat', cloth: '#b07a48', pants: '#5a4a3a', beardStyle: 'short' }, (g, f) => { for (const x of [5, 9]) R(g, '#e8f4fa', x + f, 13 - f * 2, 1, 2); });
  D(2, 16, 14, 2, 1, (g, v) => {
    SH(g, 0, 11, 16); const W = ['#9ec4e0', '#d8ecf8', '#ffffff'];
    lump(g, 5, v ? 6 : 4, v ? [2, 4, 5, 5, 5, 5, 4] : [2, 4, 5, 5, 5, 5, 5, 5, 4], W); lump(g, 11, v ? 7 : 2, v ? [2, 4, 4, 4, 4, 3] : [2, 3, 4, 5, 5, 5, 5, 5, 5, 5, 4], W);
    if (v) { R(g, '#9ec4e0', 6, 9, 4, 2); return; }
    spark(g, 10, 5, '#bfe4fa'); R(g, '#bfe4fa', 4, 8, 1, 1); R(g, '#bfe4fa', 13, 9, 1, 1);
  });
  D(3, 18, 18, 2, 1, (g, v) => {
    SH(g, 1, 15, 16); for (const x of [1, 14]) { R(g, OUT, x, 2, 3, 15); R(g, '#7e8ca0', x + 1, 3, 1, 13); R(g, '#eef8ff', x, 1, 3, 2); }
    for (const y of [6, 12]) { R(g, OUT, 2, y, 14, 3); R(g, '#a8b8cc', 3, y + 1, 12, 1); R(g, '#eef8ff', 4, y, 4, 1); R(g, '#eef8ff', 10, y, 3, 1); }
    if (!v) for (let i = 0; i < 4; i++) { const x = 5 + i * 2; R(g, OUT, x - 1, 2, 3, 12); R(g, '#c89058', x, 5, 1, 9); R(g, '#e4eef6', x, 2, 1, 3); R(g, i % 2 ? '#e0503a' : '#4a9ae8', x, 12, 1, 2); }
    for (const [x, h] of [[4, 2], [8, 3], [12, 2]]) R(g, '#dcf4ff', x, 15, 1, h);
  });
  /* ---- 東山 ---- */
  D(4, 24, 14, 2, 1, (g, v) => {
    SH(g, 1, 11, 22); const B = ['#3e8a3c', '#6cbc4c', '#b8ec84'];
    for (const [x0, w, y] of v ? [[1, 7, 8], [17, 6, 8]] : [[0, 24, 7]]) { R(g, OUT, x0, y - 1, w, 6); R(g, B[1], x0 + 1, y, w - 2, 4); R(g, B[2], x0 + 1, y, w - 2, 1); R(g, B[0], x0 + 1, y + 3, w - 2, 1); for (let x = x0 + 5; x < x0 + w - 2; x += 6) { R(g, B[0], x, y, 1, 4); R(g, '#e4fcc0', x + 1, y, 1, 4); } }
    if (v) { R(g, OUT, 9, 9, 6, 3); R(g, '#e8f0b0', 10, 10, 4, 1); return; }
    const L = ['.kkk...', 'kabbkk.', '.kkabbk', '...kkk.']; pat(g, L, { a: B[2], b: B[1] }, 3, 2); pat(g, L.map(r => [...r].reverse().join('')), { a: B[2], b: B[1] }, 12, 3); pat(g, L, { a: B[2], b: B[0] }, 16, 1);
  });
  D(5, 16, 24, 3, 2, (g, v, f) => {
    SH(g, 2, 21, 12); const lit = v === 2;
    if (lit) for (const [r, a] of [[8, .12], [6, .2]]) for (let y = -r; y <= r; y++) { const w = Math.sqrt(r * r - y * y) | 0; R(g, `rgba(255,214,110,${a})`, 8 - w, 10 + y, w * 2, 1); }
    box(g, 3, 19, 10, 4, ST); box(g, 6, 13, 4, 7, ST); box(g, 2, 12, 12, 3, ST);
    box(g, 3, 6, 10, 7, ST); R(g, lit ? '#ffe28a' : '#3a3448', 5, 8, 6, 4); if (lit) { R(g, '#fff8d4', 7, 8 + f, 2, 3); R(g, '#ff9a3a', 7, 11, 2, 1); } else if (!v) { R(g, '#c89a54', 6, 11, 4, 1); R(g, '#f0dc9c', 7, 10, 1, 1); }
    pat(g, ['......kk......', '....kkaakk....', '..kkaabbbckk..', 'kkaabbbbbbcckk', '.kkkkkkkkkkkk.'], { a: ST[2], b: ST[1], c: ST[0] }, 1, 2); R(g, '#7cbc5c', 3, 5, 3, 1); R(g, '#7cbc5c', 5, 13, 3, 1);
  }, 260);
  man(6, { head: 'douli', hair: '#3a2a22', skin: 1, body: 'robe', cloth: '#5a9a5c', trim: '#e8dca0', pants: '#4a5a40' }, (g) => { pat(g, ['.k.k.k', 'kgkgkg', 'kkkkkk', 'kabbck', 'kabbck', '.kkkk.'], { g: '#7ccc54', a: BAG[2], b: BAG[1], c: BAG[0] }, 10, 13); });
  D(7, 24, 16, 3, 2, (g, v, f) => {
    SH(g, 1, 13, 22);
    if (v === 1) { R(g, 'rgba(90,172,236,.6)', 0, 11, 24, 4); R(g, 'rgba(200,236,255,.8)', 4, 12, 7, 1); box(g, 4, 3, 16, 8, ST); R(g, '#7a768c', 6, 5, 12, 3); return; }
    box(g, 1, 4, 22, 10, ST); R(g, OUT, 3, 5, 18, 4); R(g, '#3f8cd8', 4, 6, 16, 2); R(g, '#8fccf8', 4, 6, 16, 1); R(g, '#e4f6ff', 6 + f * 4, 6, 4, 1);
    if (!v) { R(g, '#8fccf8', 12, f ? 0 : 2, 1, 2); R(g, '#ffffff', 12, f ? 0 : 2, 1, 1); } R(g, '#7cbc5c', 2, 10, 4, 1); R(g, '#7cbc5c', 3, 11, 2, 1); R(g, ST[0], 9, 11, 6, 1);
  }, 420);
  /* ---- 南山北 ---- */
  D(8, 20, 16, 3, 3, (g, v, f) => {
    SH(g, 1, 13, 18); const cold = v === 1, C = cold ? ['#4a4654', '#6a6676', '#94909e'] : ['#4a2a30', '#8a3a30', '#e0603a'];
    lump(g, 6, 8, [3, 4, 5, 5, 5, 4], C); lump(g, 14, 8, [3, 4, 5, 5, 5, 4], C); lump(g, 10, 4, [3, 4, 5, 6, 6, 6, 5], C);
    if (cold) { for (let i = 0; i < 2; i++) R(g, 'rgba(230,240,246,.7)', 7 + i * 5, 2 - (f & 1) + i, 2, 2); return; }
    for (const [x, y] of [[5, 11], [9, 7], [12, 9], [14, 11], [8, 12]]) { R(g, (x + f) % 3 ? '#ff8a3a' : '#ffd84a', x, y, 2, 1); R(g, '#ffe89a', x, y, 1, 1); }
    R(g, '#ffb040', 8 + f, 2 - (f & 1), 1, 1); R(g, '#ff8a3a', 13 - f, 4 - f, 1, 1); if (v === 2) R(g, '#4a4654', 9, 12, 3, 2);
  }, 240);
  D(9, 20, 18, 3, 1, (g, v) => {
    SH(g, 1, 15, 18); const F2 = ['#a8583c', '#e08a58', '#ffc090'];
    box(g, 1, 13, 10, 4, ST); lump(g, 6, 6, [2, 3, 4, 4, 4, 4, 4, 4], F2); R(g, '#fff0dc', 5, 9, 3, 4);
    pat(g, ['k......k', 'kak..kak', 'kaakkaak', 'kabbbbck', 'kbkbbkbk', 'kwwbbwwk', '.kwkkwk.', '..kkkk..'], { a: F2[2], b: F2[1], c: F2[0], w: '#fff0dc' }, 2, 0); R(g, '#e0503a', 3, 8, 6, 1);
    R(g, OUT, 11, 13, 9, 3); R(g, '#f4f0f8', 12, 13, 7, 1); R(g, '#b8b4c8', 13, 14, 5, 1);
    if (!v) { R(g, '#ffd84a', 14, 12, 2, 1); R(g, '#ffd84a', 16, 13, 2, 1); } if (v === 1) { R(g, OUT, 12, 9, 7, 4); R(g, '#f0cc88', 13, 10, 5, 2); R(g, '#fff0c0', 13, 10, 3, 1); }
  });
  D(10, 18, 18, 2, 4, (g, v, f) => {
    SH(g, 1, 15, 16); lump(g, 9, 9, [4, 6, 8, 8, 8, 8, 7], ['#7a4a44', '#a86a58', '#dca088']);
    R(g, OUT, 4, 11, 10, 2); R(g, '#ff8a3a', 5, 11, 8, 1); R(g, '#ffd84a', 7, 11, 4, 1);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) { const x = 5 + i * 4 + Math.round(Math.sin((j + f * 1.6 + i) * .9)), y = 9 - j - (i % 2); if (y >= 0) R(g, `rgba(255,${236 - j * 8},${220 - j * 12},${.75 - j * .1})`, x, y, 2, 1); }
  }, 200);
  D(11, 26, 16, 2, 1, (g, v) => {
    SH(g, 0, 13, 26);
    [[0, ['#a8502c', '#e07c44', '#ffb884']], [9, ['#3a7a78', '#5cb4a8', '#a8ecdc']], [18, ['#8a6a2c', '#d0a040', '#ffe08c']]].forEach(([x, c], i) => {
      if (v && i !== 1) { for (const [a, b, w] of [[0, 13, 4], [4, 11, 3], [5, 14, 3]]) { R(g, OUT, x + a, b - 1, w, 3); R(g, c[1], x + a + 1, b - 1, w - 2, 1); R(g, c[2], x + a + 1, b - 1, 1, 1); } return; }
      lump(g, x + 4, 4, [3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 3], c); R(g, c[2], x + 1, 9, 6, 1); if (v) { R(g, OUT, x + 1, 3, 6, 3); R(g, '#3a2a34', x + 2, 4, 4, 1); } else { box(g, x + 1, 1, 6, 5, ['#a89878', '#d8c8a4', '#f8ecd0']); R(g, '#e0503a', x + 3, 3, 2, 1); }
    });
  });
  /* ---- 南山南 ---- */
  D(12, 18, 22, 2, 4, (g, v, f) => {
    SH(g, 1, 19, 16); box(g, 1, 3, 16, 18, ['#5c5468', '#84788c', '#b4a8b8']); for (const [x, y, w] of [[3, 7, 4], [11, 5, 4], [3, 15, 3], [12, 14, 3]]) R(g, '#5c5468', x, y, w, 1);
    pat(g, ['...kk...', '..kddk..', '..kddk..', '.kddddk.', '.kddddk.', 'kddddddk', 'kddddddk', 'kddddddk', '.kddddk.', '..kkkk..'], { d: '#2e2440' }, 5, 7);
    if (!v) { bag(g, 6, 11); for (let i = 0; i < 5; i++) { const t = (f + i * 1.3) % 4, x = 3 + ((i * 5 + f) % 11), y = 13 - i * 2 - t; const s = 3 + (i & 1); R(g, 'rgba(232,204,84,.7)', x, Math.max(0, y) | 0, s + 1, s - 1); R(g, 'rgba(255,240,150,.75)', x, Math.max(0, y) | 0, s - 1, 1); } }
  }, 260);
  man(13, { head: 'cap', hat: '#c8483a', hair: '#3a2a22', skin: 1, body: 'robe', cloth: '#d8903c', trim: '#fff0c8', pants: '#6a4a34', beardStyle: 'short' }, (g) => { box(g, 0, 12, 8, 7, WD); R(g, '#e0503a', 1, 15, 6, 1); R(g, '#ffd84a', 3, 14, 2, 3); });
  D(14, 18, 16, 2, 1, (g, v) => {
    R(g, 'rgba(74,154,232,.55)', 0, 12, 18, 3); R(g, 'rgba(200,236,255,.8)', 2, 13, 5, 1);
    if (v) { box(g, 2, 7, 14, 7, ['#6a4a34', '#8a6644', '#b08a5c']); R(g, '#3a2a34', 4, 8, 10, 3); R(g, OUT, 11, 3, 6, 5); R(g, '#b08a5c', 12, 4, 4, 1); return; }
    box(g, 1, 2, 16, 12, WD); R(g, WD[0], 2, 6, 14, 1); R(g, WD[0], 2, 10, 14, 1); for (const x of [2, 14]) { R(g, '#6a7484', x, 3, 2, 10); R(g, '#c8d4e0', x, 3, 1, 10); }
    lump(g, 9, 4, [2, 3, 4, 4, 4, 4, 3, 2], ['#c03428', '#e8503c', '#ff8a70']); PX(g, XN_FIRE8, { r: '#ffd84a', y: '#fff0a0', w: '#ffffff' }, 6, 5);
  });
  D(15, 18, 26, 2, 2, (g, v, f) => {
    SH(g, 3, 23, 12); R(g, OUT, 8, 0, 3, v ? 5 : 9); R(g, '#e0c088', 9, 0, 1, v ? 4 : 9);
    if (v) { for (const [x, y] of [[2, 20], [10, 21], [6, 18]]) { R(g, OUT, x, y, 6, 4); R(g, WD[1], x + 1, y + 1, 4, 2); R(g, WD[2], x + 1, y + 1, 3, 1); } return; }
    const s = f; lump(g, 9 + s, 8, [2, 4, 6, 7, 8, 8, 8, 8, 8, 8, 7, 6, 4], ['#8a6a3a', '#c89a54', '#ecc884']);   // 一網貨：鼓鼓的麻布包，露出一只紅匣、一罐青瓷
    R(g, OUT, 4 + s, 13, 6, 5); R(g, '#e0503a', 5 + s, 14, 4, 3); R(g, '#ff9a80', 5 + s, 14, 4, 1); R(g, '#ffd84a', 6 + s, 15, 2, 1);
    R(g, OUT, 11 + s, 11, 4, 7); R(g, '#5cb4a8', 12 + s, 12, 2, 5); R(g, '#c0f4e4', 12 + s, 12, 1, 4);
    for (const x of [6, 9, 12]) for (let y = 9; y < 20; y += 1) if ((y + x) % 3) R(g, '#fff0c4', x + s, y, 1, 1);
    for (const [y, x0, w] of [[10, 4, 10], [18, 3, 12]]) R(g, '#fff0c4', x0 + s, y, w, 1);
  }, 700);
  /* ---- 崑崙 ---- */
  D(16, 24, 18, 2, 4, (g, v, f) => {
    SH(g, 4, 15, 17); box(g, 4, 9, 17, 7, ['#8a86a8', '#b8b4d0', '#f0eefc']); R(g, '#8a86a8', 9, 12, 5, 1); if (!v) bag(g, 9, 4); else { R(g, '#f0cc88', 11, 8, 5, 1); }
    for (let i = 0; i < 4; i++) { const y = 2 + i * 4, x = (f * 6 + i * 7) % 24; R(g, 'rgba(240,250,255,.95)', x, y, 7, 1); R(g, 'rgba(170,214,240,.9)', x - 4, y + 1, 6, 1); if (i % 2) { R(g, 'rgba(240,250,255,.95)', x + 7, y - 1, 1, 1); R(g, 'rgba(240,250,255,.95)', x + 6, y - 2, 1, 1); } }
  }, 130);
  D(17, 16, 28, 3, 3, (g, v, f) => {
    SH(g, 2, 25, 12); box(g, 2, 21, 12, 6, ST); box(g, 5, 6, 6, 17, CU); R(g, OUT, 5, 11, 6, 1); lump(g, 8, 1, [2, 3, 4, 4, 4, 3, 2], CU);
    if (v !== 2) for (const y of [15, 17, 19]) { R(g, OUT, 4, y, 8, 2); R(g, '#ff9a50', 5, y, 6, 1); }
    if (v !== 1) { const P0 = [[[1, 1], [2, 2], [1, 3], [2, 4]], [[13, 2], [14, 3], [13, 4], [14, 5]], [[3, 0], [2, 1], [13, 0], [14, 1]]][f]; for (const [x, y] of P0) { R(g, '#ffe23a', x, y, 1, 1); R(g, '#ffffff', x, y, 1, 1); R(g, '#ffe23a', x + (x < 8 ? -1 : 1), y, 1, 1); } }
  }, 110);
  man(18, { head: 'kerchief', hat: '#4a8ac8', hair: '#3a2a22', skin: 2, body: 'robe', cloth: '#6a8ac0', trim: '#e8f0ff', pants: '#4a4a5a' }, (g) => { pat(g, ['.kkkk.', 'kaaaak', 'kakkbk', 'kbkkbk', '.kkkk.'], { a: '#f0d8a0', b: '#c09a5c' }, 10, 13); pat(g, ['.kk.', 'kggk', 'kGgk', '.kk.'], { g: '#c0f4d8', G: '#70cca0' }, 1, 15); });
  D(19, 20, 24, 2, 2, (g, v, f) => {
    SH(g, 1, 21, 18); for (const x of [1, 16]) { R(g, OUT, x, 3, 3, 20); R(g, '#d8604a', x + 1, 4, 1, 18); } R(g, OUT, 0, 1, 20, 4); R(g, '#e8785c', 1, 2, 18, 1); R(g, '#a83c34', 1, 3, 18, 1);
    const s = v ? 0 : f; R(g, '#f0dcae', 9 + s, 5, 1, 3); pat(g, ['.....kk.....', '...kkaakk...', '..kaaabbbk..', '.kaabbbbbbk.', 'kaabbkkbbbck', 'kabbk..kbbck', 'kbbk....kbck', '.kk......kk.'], { a: '#c8f0e0', b: '#7cc4b0', c: '#4a8c80' }, 4 + s, 8);
  }, 520);
  /* ---- 海外 ---- */
  D(20, 20, 18, 2, 1, (g, v) => {
    SH(g, 1, 15, 18); const c = ['#c87a94', '#f4b4c4', '#fff0f2'];
    lump(g, 10, v ? 0 : 3, [3, 6, 8, 9, 9, 9, 8, 7, 5], c); for (const x of [4, 7, 10, 13, 16]) for (let j = 2; j < 7; j++) R(g, j < 4 ? '#ffffff' : c[0], Math.round(x + (10 - x) * (j - 2) * .09), (v ? 0 : 3) + j, 1, 1);
    if (!v) { R(g, OUT, 3, 11, 14, 2); R(g, '#ffd84a', 7, 11, 2, 1); R(g, '#fff4b0', 11, 11, 2, 1); } else { R(g, '#6a3448', 4, 9, 12, 3); }
    lump(g, 10, 11 + (v ? 1 : 0), [9, 9, 8, 7, 5], c); if (!v) R(g, '#ffd84a', 8, 11, 4, 1);
  });
  D(21, 26, 14, 2, 3, (g, v, f) => {
    const L = [4, 8, 11, 12, 13, 13, 13, 12, 11, 8, 5]; L.forEach((w, j) => { R(g, '#2c5c94', 13 - w, 2 + j, w * 2, 1); if (j && j < 10) { R(g, v ? '#b8a07c' : '#3f8cd8', 14 - w, 2 + j, w * 2 - 2, 1); if (!v && j < 4) R(g, '#6cb8f0', 15 - w, 2 + j, w * 2 - 6, 1); } });
    if (v) { R(g, '#d8c49c', 5, 5, 9, 1); R(g, '#5cacec', 11, 9, 6, 1); return; }
    R(g, '#d8f0ff', 5 + f * 2, 4, 6, 1); R(g, '#d8f0ff', 14 - f, 9, 7, 1); R(g, '#ffd84a', 15, 6, 3, 2); R(g, '#fff4b0', 15, 6, 1, 1); if (f === 1) spark(g, 17, 5, '#fff4b0');
  }, 360);
  man(22, { head: 'cap', hat: '#e8dcc0', hair: '#3a2a22', skin: 1, body: 'robe', cloth: '#c8a878', trim: '#5a8a9c', pants: '#5a5a68' }, (g) => { box(g, 9, 13, 7, 6, BAG); pat(g, ['.kkk.', 'kaaak', 'kakbk', 'kbbbk', '.kkk.'], { a: '#fff0b0', b: '#d8a040' }, 10, 10); });
  D(23, 22, 20, 2, 4, (g, v, f) => {
    SH(g, 1, 17, 20);
    const gear = (cx, cy, r, ph, c) => { for (let i = 0; i < 8; i++) { const a = (i + ph) * Math.PI / 4, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); R(g, OUT, x - 1, y - 1, 3, 3); } for (let i = 0; i < 8; i++) { const a = (i + ph) * Math.PI / 4; R(g, c[1], Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); }
      for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d > r - .3) continue; R(g, d > r - 1.3 ? OUT : d < 1.2 ? OUT : x + y < -1 ? c[2] : x + y > 2 ? c[0] : c[1], cx + x, cy + y, 1, 1); } };
    const ph = v ? 0 : f / 4; if (!v) gear(7, 8, 6, ph, CU); gear(15, 13, 5, -ph + .5, ['#5c6c80', '#94a8bc', '#dce8f4']);
    if (v) { R(g, OUT, 2, 14, 8, 3); R(g, '#c8843a', 3, 15, 6, 1); return; }
    spark(g, 12 + (f & 1), 9 - (f >> 1), '#ffde5c'); if (f & 1) R(g, '#ff9a3a', 15, 6, 1, 1);
  }, 150);

  /* ---- 陷阱：四角的白灰記號（同 art_dun.js 的 chalk）＋一眼看得出是什麼 ---- */
  const mark = (g) => { for (const [x, y] of [[0, 1], [13, 1], [0, 15], [13, 15]]) { R(g, '#fff4d8', x, y, 3, 1); R(g, '#fff4d8', x + (x ? 2 : 0), y + (y > 8 ? -2 : 0), 1, 3); } };
  const T = (o, f, fn, ms) => { if (ms) fn.ms = ms; defObj(O[o], 16, 16, 1, f, (g, v, i) => { mark(g); fn(g, i); }); if (ms) OBJSPR[O[o]].ms = ms; };
  T('XT_ICE', 1, (g) => { lump(g, 8, 3, [3, 5, 6, 6, 6, 6, 6, 5, 4, 3], ICE); R(g, '#2c5c94', 6, 7, 4, 3); R(g, '#1e3c68', 7, 8, 3, 2); for (const [x, y] of [[5, 6], [4, 5], [10, 6], [11, 5], [6, 10], [5, 11], [10, 10], [11, 9]]) R(g, '#3e7eb0', x, y, 1, 1); R(g, '#ffffff', 5, 4, 3, 1); });
  T('XT_BAM', 1, (g) => { const L = [[2, 13], [3, 11], [4, 9], [5, 7], [7, 5], [9, 4], [11, 4], [12, 6], [13, 8]]; for (const [x, y] of L) R(g, OUT, x - 1, y - 1, 4, 4); for (const [x, y] of L) { R(g, '#6cbc4c', x, y, 2, 2); R(g, '#c8f490', x, y, 1, 1); } R(g, OUT, 10, 10, 5, 3); R(g, '#e0aa68', 11, 11, 3, 1); R(g, '#e0503a', 12, 9, 2, 2); });
  T('XT_FIRE', 3, (g, f) => { lump(g, 8, 8, [4, 6, 6, 6, 5, 4], ['#7a4a44', '#a86a58', '#e8b898']); R(g, OUT, 5, 9, 6, 3); R(g, '#ff8a3a', 6, 9, 4, 2); const h = [4, 6, 5][f]; R(g, '#ff6a2a', 6, 10 - h, 4, h); R(g, '#ffb83a', 6 + (f & 1), 9 - h, 2, h); R(g, '#fff0a0', 7, 11 - h + 1, 2, h - 2); }, 180);
  T('XT_GAS', 2, (g, f) => { lump(g, 8, 4 - f, [2, 4, 5, 6, 6, 6, 5, 4, 3].concat(f ? [2] : []), ['#8a6a98', '#c49ad0', '#f0d0f4']); for (const [x, y] of [[5, 7], [9, 6], [7, 9], [11, 9]]) { R(g, '#ffe87a', x, y - f, 2, 2); R(g, '#ffffc8', x, y - f, 1, 1); } R(g, 'rgba(232,204,84,.7)', 2, 4 - f, 2, 2); R(g, 'rgba(232,204,84,.7)', 12, 2 + f, 2, 2); }, 480);
  T('XT_STEP', 1, (g) => { const a = ['#8a86a8', '#b8b4d0', '#f0eefc']; R(g, '#3a3450', 2, 11, 12, 3); g.save(); for (let x = 0; x < 12; x++) { const y = 5 + (x >> 2); R(g, OUT, 2 + x, y, 1, 7); R(g, a[2], 2 + x, y + 1, 1, 1); R(g, a[1], 2 + x, y + 2, 1, 2); R(g, a[0], 2 + x, y + 4, 1, 2); } g.restore(); for (const [x, y] of [[7, 7], [6, 8], [7, 9], [8, 10]]) R(g, OUT, x, y, 1, 1); R(g, a[1], 12, 14, 2, 1); });
  T('XT_ZAP', 3, (g, f) => { box(g, 3, 5, 10, 8, CU); R(g, '#8a5224', 5, 7, 6, 4); PX(g, ['..yy.', '.yy..', 'yyyy.', '..yy.', '.y...'], { y: '#ffe23a' }, 6, 6); for (const [x, y] of [[[2, 4], [13, 12]], [[13, 4], [2, 11]], [[8, 3], [7, 14]]][f]) spark(g, x, y, '#ffe23a'); }, 120);
}
