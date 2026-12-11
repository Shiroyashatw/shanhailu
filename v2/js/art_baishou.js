'use strict';
/* 第 34 批 TG 百獸窟（合獸門總壇）的畫：鐵鏽紅、獸皮褐、骨白；粗、重，鐵欄與鎖鏈的直條。
 * 洞裡的地與牆（sflPaint）、物件（鐵籠、鎖鏈、食槽、合獸台、骨堆、火盆、皮架、藥案；洞外的洞口、獸欄、欄裡的獸、欄門、旗）、
 * 徽記（一隻獸頭從中縫開，左半狼、右半虎）、小怪與跟著你的合獸（16×16，朝右，登記進 ZZ_SPR）、物品圖示。
 * 物件 4350–4369；地 280–282（照工項文件分到的段落）。 */
Object.assign(G, { BS3_DIRT: 280, BS3_STRAW: 281, BS3_STONE: 282 });
Object.assign(GC, { [G.BS3_DIRT]: '#5a3e2c', [G.BS3_STRAW]: '#8a6a3a', [G.BS3_STONE]: '#6a6058' });
Object.assign(O, { BS3_WALL: 4350, BS3_EXIT: 4351, BS3_INNER: 4352, BS3_CAGE: 4353, BS3_CHAIN: 4354, BS3_TROUGH: 4355, BS3_ALTAR: 4356, BS3_BONES: 4357,
  BS3_TORCH: 4358, BS3_RACK: 4359, BS3_BENCH: 4360, BS3_MOUTH: 4361, BS3_RAIL: 4362, BS3_PENBEAST: 4363, BS3_PENGATE: 4364, BS3_FLAG: 4365 });
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.BS3_WALL, '岩壁', 1, 0, '', '#241812', 1);
  d(O.BS3_EXIT, '洞口', 1, 0, '', '#e8c45a');
  d(O.BS3_INNER, '鐵柵門', 1, 0, '', '#b5502c');
  d(O.BS3_CAGE, '獸籠', 1, 0, '粗鐵條焊成的籠子，籠底一層爛草。裡頭的東西兩個頭朝不同方向看。', '#6a3a24');
  d(O.BS3_CHAIN, '拴獸樁', 1, 0, '一根粗木樁，三條鐵鍊拴在上頭，鍊子的另一頭磨得發亮。', '#4a3a30');
  d(O.BS3_TROUGH, '食槽', 1, 0, '石鑿的長槽，槽底結著一層黑血，蒼蠅嗡嗡的。', '#5a4a3a');
  d(O.BS3_ALTAR, '合獸台', 1, 2, '', '#8a3a28');
  d(O.BS3_BONES, '骨堆', 1, 0, '啃乾淨的骨頭堆成一堆，有牛的、狼的，還有幾根認不出是什麼的。', '#d8cfbd');
  d(O.BS3_TORCH, '火盆', 1, 3, '鐵盆裡燒著獸脂，一股焦油味，火苗竄得老高。', '#e07a2a');
  d(O.BS3_RACK, '皮架', 1, 0, '木架上繃著一張張剝下來的皮，有的皮上長著兩種顏色的毛。', '#8a5a32');
  d(O.BS3_BENCH, '藥案', 1, 0, '', '#6a4a2e');
  d(O.BS3_MOUTH, '百獸窟', 1, 0, '', '#3a2418');
  d(O.BS3_RAIL, '鐵欄', 1, 0, '一人高的鐵欄，欄條上全是抓痕。', '#5a3020');
  d(O.BS3_PENBEAST, '欄裡的獸', 1, 0, '', '#8a5a32');
  d(O.BS3_PENGATE, '欄門', 1, 0, '', '#b5502c');
  d(O.BS3_FLAG, '合獸門的旗', 1, 0, '鐵鏽紅的旗，正中一隻縫起來的獸頭：左半是狼，右半是虎。', '#b5502c');
})();

/* ---------- 徽記：一隻獸頭從正中縫開，左半灰狼、右半黃虎，縫線是骨白的 ---------- */
const BS3_EMB = [['................', '..g..........y..', '..gg........yy..', '..gGg..w..yYy...', '..gGGgwwwyYYy...', '...gGGgwyYYy....', '..gGGGGwYYYYy...', '..gkkGGwYYkky...', '..gGGGGwYYYYy...', '...gGGGwYYYy....', '...gGnGwYnYy....', '....gGGwYYy.....', '....gWgwyWy.....', '.....ggwyy......', '......www.......', '................'],
  { g: '#4a4a52', G: '#8a8a92', y: '#8a5a20', Y: '#d8a040', w: '#e8dcc0', k: '#1a1210', n: '#2a1a14', W: '#f0ece0' }];

/* ---------- 洞裡的地與牆 ---------- */
const BS3_C = { dirt: ['#5a3e2c', '#62442f', '#543a29', '#6a4a33'], straw: ['#8a6a3a', '#9a7a44', '#7a5a30'], stone: ['#6a6058', '#726860', '#625850'] };
function bs3Ground(g) {
  sflPaint(g, { wall: O.BS3_WALL, void: '#120c0a',
    floor: {
      [G.BS3_DIRT]: (g, px, py, tx, ty) => {   // 踩實的泥地，到處是爪痕、乾掉的血點
        R(g, BS3_C.dirt[(h2(tx, ty, 2801) * 4) | 0], px, py, 16, 16);
        if (h2(tx, ty, 2802) < .35) { const x = px + 2 + (h2(tx, ty, 2803) * 9 | 0), y = py + 3 + (h2(tx, ty, 2804) * 7 | 0); for (let i = 0; i < 3; i++) R(g, 'rgba(30,18,12,.45)', x + i * 2, y + i, 1, 5); }
        if (h2(tx, ty, 2805) < .12) R(g, '#5a1e14', px + (h2(tx, ty, 2806) * 13 | 0), py + (h2(tx, ty, 2807) * 13 | 0), 2, 2);
        if (h2(tx, ty, 2808) < .06) { R(g, '#d8cfbd', px + 4, py + 9, 6, 1); R(g, '#d8cfbd', px + 3, py + 8, 1, 3); R(g, '#d8cfbd', px + 10, py + 8, 1, 3); }   // 一根碎骨
      },
      [G.BS3_STRAW]: (g, px, py, tx, ty) => {   // 鋪在籠前的爛草
        R(g, BS3_C.straw[(h2(tx, ty, 2809) * 3) | 0], px, py, 16, 16);
        for (let i = 0; i < 7; i++) { const x = px + (h2(tx * 7 + i, ty, 2810) * 14 | 0), y = py + (h2(tx, ty * 7 + i, 2811) * 14 | 0); R(g, i % 2 ? '#b89a5a' : '#5a4224', x, y, 3, 1); }
      },
      [G.BS3_STONE]: (g, px, py, tx, ty) => {   // 一層層的石台：粗鑿的石塊，邊上一道深色的台階影
        R(g, BS3_C.stone[(h2(tx, ty, 2812) * 3) | 0], px, py, 16, 16); R(g, '#4a423c', px, py + 15, 16, 1); R(g, '#4a423c', px + (ty % 2 ? 7 : 0), py, 1, 16);
        R(g, 'rgba(255,240,220,.07)', px, py, 16, 1); if (h2(tx, ty, 2813) < .2) R(g, 'rgba(90,30,20,.35)', px + 5, py + 6, 4, 3);
      }
    },
    top: (g, px, py, tx, ty, W) => {   // 岩頂：粗大的褐色岩塊
      R(g, '#2e2018', px, py, 16, 16);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) if (h2(tx * 2 + i, ty * 2 + j, 2814) < .5) R(g, '#3a2a1e', px + i * 8 + 1, py + j * 8 + 1, 6, 6);
      if (!W(tx - 1, ty)) R(g, '#4a3424', px, py, 2, 16); if (!W(tx + 1, ty)) R(g, '#4a3424', px + 14, py, 2, 16); if (!W(tx, ty - 1)) R(g, '#4a3424', px, py, 16, 2);
    },
    face: (g, px, py, tx, ty) => {   // 南面：鏽紅的岩壁，一道道抓痕，牆腳堆著土
      R(g, '#6a3a24', px, py, 16, 13); R(g, '#7a4a2e', px, py, 16, 2);
      for (let i = 0; i < 3; i++) { const x = px + 2 + (h2(tx, ty + i, 2815) * 11 | 0); if (h2(tx, ty, 2816 + i) < .5) for (let j = 0; j < 4; j++) R(g, '#3a1e12', x + j, py + 4 + j * 2, 1, 2); }
      if (h2(tx, ty, 2820) < .25) { R(g, '#4a4a52', px + 7, py + 2, 2, 9); R(g, '#2a2a30', px + 6, py + 10, 4, 2); }   // 釘在牆上的鐵環
      R(g, '#3a2418', px, py + 13, 16, 3);
    }
  });
}

/* ---------- 合獸（16×16 朝右）：一副底，再縫上別的東西 ---------- */
// 底：犬身（狼）、豬身、虎身（大）；縫上去的：角、翅、龜甲、蛇尾、蠍尾、第二個頭
const BS3_BASE = {
  dog: ['................', '................', '................', '...........oo...', '..........obbo..', '.........obbbbo.', '..oooooooobbkbbo', '.obbbbbbbbbbbbWo', 'obbbbbbbbbbbbboo', '.oBBBbbbbbbbbo..', '..oBBbbbbbbbo...', '..obbooooobbo...', '..obo....obo....', '..obo....obo....', '..ooo....ooo....', '................'],
  boar: ['................', '................', '................', '................', '...oooooooo.....', '..obbbbbbbboo...', '.obbbbbbbbbbbo..', 'obbbbbbbbbbbkbo.', 'obbbbbbbbbbbbbWo', 'oBbbbbbbbbbbbbbo', '.oBBbbbbbbbbbbo.', '..obbooooobbbo..', '..obo....obo....', '..ooo....ooo....', '................', '................'],
  tiger: ['................', '................', '...........ooo..', '..........obbbo.', '.........obbkbbo', 'o.......obbbbbWo', 'oo.ooooobbbbbbo.', '.obbbbbbbbbbbbo.', 'obbbbbbbbbbbbo..', 'obBbBbBbBbbbbo..', 'obbbbbbbbbbbbo..', '.oBBBBBBBBBBBo..', '.obbo.obbo.obbo.', '.obbo.obbo.obbo.', '.oooo.oooo.oooo.', '................']
};
const BS3_GRAFT = {
  horn: ['...........cc...', '..........c..c..', '..........c.....'],   // 一對彎角（壓在頭頂）
  wing: ['................', '.....fff........', '....fFFFf.......', '...fFfFfFf......', '....ffffff......'],
  shell: ['................', '................', '................', '................', '...ssssss.......', '..sSsSsSss......', '..ssssssss......'],
  snake: ['................', '................', '................', '................', '................', '................', '................', '.vv.............', 'vVv.............', 'v...............', 'vv..............', '.vvv............'],
  sting: ['....rr..........', '...r..r.........', '...r............', '....r...........', '.....r..........', '......r.........'],
  head2: ['.......oo.......', '......obbo......', '.....obkbbo.....', '.....obbbWo.....', '......oooo......']
};
function bs3Rows(base, grafts) {
  const R0 = BS3_BASE[base].map(r => r.split(''));
  for (const k of grafts || []) BS3_GRAFT[k].forEach((r, y) => r.split('').forEach((c, x) => { if (c !== '.') R0[y][x] = c; }));
  return R0.map(r => r.join(''));
}
// 走路的第二格：腳往前錯一格
const bs3Step = (rows) => rows.map((r, y) => y >= 12 && y <= 14 ? r.replace(/o(b|B)o\.\.\.\./g, '.o$1o...') : r);
const bs3Spr = (base, grafts) => { const a = bs3Rows(base, grafts); return [a, bs3Step(a)]; };
const BS3_PALS = {
  hound: { b: '#6a5a4a', B: '#8a7a6a', k: '#e8c040', W: '#f0ece0', c: '#d8cfbd', s: '#4a5a3a', S: '#6a7a4a', f: '#3a3028', F: '#5a4a3a', v: '#4a6a2a', V: '#7a9a3a', r: '#b5382c' },
  maw: { b: '#7a4a3a', B: '#9a6a52', k: '#ff6a3a', W: '#f0ece0', c: '#d8cfbd', v: '#3a5a2a', V: '#6a8a3a', r: '#c84a2a' },
  qianjun: { b: '#b07a2a', B: '#3a2418', k: '#ff3a2a', W: '#f6f0e0', c: '#e8dcc0', r: '#d84a2a', f: '#5a2a1a', F: '#8a3a22' },
  p_wolf: { b: '#5a5a62', B: '#7a7a84', k: '#8ac0e8', W: '#f0ece0', f: '#3a3a44', F: '#6a6a7a' },
  p_boar: { b: '#6a4a32', B: '#8a6a4a', k: '#e8c040', W: '#f0ece0', s: '#4a5a42', S: '#7a8a6a' },
  p_snake: { b: '#7a6a4a', B: '#9a8a6a', k: '#c8e040', W: '#f0ece0', v: '#3a6a2a', V: '#7aa03a' },
  p_red: { b: '#a83a22', B: '#c85a32', k: '#fff0a0', W: '#f6f0e0', c: '#e8dcc0' }
};
Object.assign(ZZ_SPR, {
  bs3_hound: bs3Spr('boar', ['head2', 'snake']),   // 豕狼：豬身，背上又長出一個狼頭，屁股拖著蛇尾
  bs3_maw: bs3Spr('dog', ['horn', 'sting']),         // 角犬：狼身鹿角、蠍子尾
  bs3_qianjun: bs3Spr('tiger', ['horn', 'wing', 'sting']),   // 千鈞：門主的得意之作，虎身牛角、肉翅、蠍尾
  bs3_p_wolf: bs3Spr('dog', ['wing']), bs3_p_boar: bs3Spr('boar', ['shell']), bs3_p_snake: bs3Spr('dog', ['snake']), bs3_p_red: bs3Spr('boar', ['horn'])
});
for (const k of ['hound', 'maw', 'qianjun', 'p_wolf', 'p_boar', 'p_snake', 'p_red']) ZZ_PAL['bs3_' + k] = Object.assign({ o: OUT }, BS3_PALS[k]);
// 門主那條縫上去的獸臂：畫在人的右手邊，綠鱗、三根黃爪（人或敵人都畫）
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now); if (e.dead || !((e.k === 'npc' && e.def === 'bs3_lord') || (e.k === 'mon' && e.mon === 'bs3_lord'))) return;
  const x = Math.round(p[0] * 16 - camx) + 12, y = Math.round(p[1] * 16 - camy) + 6, f = ((now / 400) | 0) % 2;
  R(vg, '#1a1210', x - 1, y - 1, 5, 9); R(vg, '#3a6a3a', x, y, 3, 7); R(vg, '#5a9a4a', x, y + 1, 1, 1); R(vg, '#5a9a4a', x + 1, y + 3, 1, 1); R(vg, '#5a9a4a', x, y + 5, 1, 1);
  R(vg, '#e8c040', x - 1 + f, y + 7, 1, 2); R(vg, '#e8c040', x + 1, y + 7, 1, 2); R(vg, '#e8c040', x + 3 - f, y + 7, 1, 2);
}; }

/* ---------- 物件 ---------- */
function buildBs3Sprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(10,6,4,.26)', x + 1, y, w - 2, 1); R(g, 'rgba(10,6,4,.32)', x, y + 1, w, 1); };
  const IR = '#4a3a34', IR2 = '#6a5a50', RU = '#8a3a22', RU2 = '#b5502c', HD = '#75502f', HD2 = '#a57a4a', BN = '#e8dcc0', BN2 = '#c8bca0', WD = '#4a3020';
  const bars = (g, x0, x1, y0, y1) => { for (let x = x0; x <= x1; x += 3) { R(g, OUT, x, y0, 2, y1 - y0); R(g, IR2, x, y0, 1, y1 - y0); } R(g, OUT, x0 - 1, y0 - 1, x1 - x0 + 3, 3); R(g, RU, x0, y0, x1 - x0 + 1, 1); R(g, OUT, x0 - 1, y1 - 1, x1 - x0 + 3, 3); R(g, RU, x0, y1, x1 - x0 + 1, 1); };
  const beast = (g, id, f, x, y) => PX(g, ZZ_SPR[id][f % ZZ_SPR[id].length], ZZ_PAL[id], x, y);
  // 獸籠：粗鐵條，籠裡一頭合起來的獸（三種），兩格：獸換一個姿勢
  defObj(O.BS3_CAGE, 16, 26, 3, 2, (g, v, f) => {
    sh(g, 0, 24, 16); R(g, '#2a1a12', 1, 6, 14, 18); R(g, '#7a5a30', 1, 20, 14, 4);
    beast(g, ['bs3_hound', 'bs3_maw', 'bs3_p_boar'][v], f, 0, 6 + f);
    bars(g, 1, 14, 5, 24); R(g, '#8a8a92', 7, 13, 2, 3); R(g, '#3a3a40', 7, 15, 2, 1);   // 一把大鎖
  });
  // 拴獸樁：木樁，三條鐵鍊往地上垂
  defObj(O.BS3_CHAIN, 16, 30, 1, 1, (g) => {
    sh(g, 2, 28, 12); R(g, OUT, 6, 2, 5, 27); R(g, WD, 7, 3, 3, 25); R(g, '#6a4a30', 7, 3, 1, 25); R(g, OUT, 5, 1, 7, 3); R(g, '#5a3a24', 6, 2, 5, 1);
    for (const [dx, dy] of [[-5, 1], [5, 2], [-2, 4]]) for (let i = 0; i < 8; i++) R(g, i % 2 ? IR2 : IR, 8 + Math.round(dx * i / 8), 8 + i * 2 + dy, 2, 2);
  });
  // 食槽：寬兩格，石槽裡黑血與骨頭
  defObj(O.BS3_TROUGH, 32, 16, 1, 1, (g) => {
    sh(g, 1, 14, 30); R(g, OUT, 1, 4, 30, 10); R(g, '#7a6a5a', 2, 5, 28, 8); R(g, '#9a8a7a', 2, 5, 28, 1); R(g, '#2a0e0a', 4, 7, 24, 4); R(g, '#5a1e14', 5, 8, 22, 2);
    R(g, BN, 9, 7, 6, 2); R(g, BN, 8, 6, 2, 2); R(g, BN2, 19, 8, 5, 2);
  });
  OBJSPR[O.BS3_TROUGH].ox = 0;
  // 合獸台：寬兩格；血紅的石台，四角鐵環拴著鍊子，台上縫獸的針線與兩盆獸血，兩格火光
  defObj(O.BS3_ALTAR, 32, 26, 1, 2, (g, v, f) => {
    sh(g, 1, 24, 30); R(g, OUT, 1, 8, 30, 16); R(g, '#6a4a3a', 2, 9, 28, 14); R(g, '#8a5a44', 2, 9, 28, 2); R(g, '#5a1e14', 6, 12, 20, 6); R(g, RU, 7, 13, 18, 4);
    for (const x of [3, 27]) { R(g, IR2, x, 10, 2, 2); for (let i = 0; i < 5; i++) R(g, IR, x + (x < 10 ? -1 : 1) * (i >> 1), 12 + i * 2, 2, 1); }
    R(g, '#c8c8d0', 12, 14, 1, 3); R(g, BN, 14, 15, 6, 1);
    for (const x of [4, 24]) { R(g, OUT, x, 2, 5, 6); R(g, '#3a2418', x + 1, 3, 3, 4); flame(g, x + 1, 4 + f, f, 0); }
    PX(g, BS3_EMB[0].slice(3, 13).map(r => r.slice(2, 14)), BS3_EMB[1], 10, 0);
  });
  OBJSPR[O.BS3_ALTAR].ox = 0;
  // 骨堆：0 牛骨與頭骨，1 一堆長骨
  defObj(O.BS3_BONES, 16, 18, 2, 1, (g, v) => {
    sh(g, 1, 16, 14); R(g, OUT, 2, 8, 12, 8); R(g, BN2, 3, 9, 10, 6);
    for (let i = 0; i < 5; i++) { const x = 2 + (h2(i, v, 2830) * 10 | 0), y = 6 + (h2(v, i, 2831) * 7 | 0); R(g, OUT, x, y, 6, 3); R(g, BN, x + 1, y + 1, 4, 1); }
    if (!v) { R(g, OUT, 4, 2, 8, 7); R(g, BN, 5, 3, 6, 5); R(g, '#1a1210', 6, 4, 1, 2); R(g, '#1a1210', 9, 4, 1, 2); R(g, BN, 2, 1, 3, 2); R(g, BN, 11, 1, 3, 2); }
  });
  // 火盆：鐵盆上燒著獸脂，兩格火
  defObj(O.BS3_TORCH, 16, 24, 1, 2, (g, v, f) => {
    sh(g, 2, 22, 12); R(g, OUT, 7, 12, 3, 10); R(g, IR, 8, 13, 1, 9); R(g, OUT, 4, 19, 9, 3); R(g, IR, 5, 20, 7, 1);
    R(g, OUT, 2, 8, 13, 5); R(g, IR, 3, 9, 11, 3); R(g, RU, 3, 9, 11, 1); flame(g, 5, 9 - f, f, 1); flame(g, 9, 9, 1 - f, 0);
  });
  // 皮架：木框繃著兩張皮，一張兩種毛色
  defObj(O.BS3_RACK, 16, 30, 1, 1, (g) => {
    sh(g, 0, 28, 16); R(g, OUT, 0, 2, 2, 27); R(g, OUT, 14, 2, 2, 27); R(g, WD, 1, 3, 1, 25); R(g, WD, 14, 3, 1, 25); R(g, OUT, 0, 2, 16, 2);
    R(g, OUT, 2, 5, 12, 10); R(g, HD, 3, 6, 10, 8); R(g, HD2, 3, 6, 5, 8); R(g, '#3a2a1e', 5, 8, 1, 4);
    R(g, OUT, 3, 16, 10, 10); R(g, '#5a5a62', 4, 17, 4, 8); R(g, '#c8a040', 8, 17, 4, 8); for (let y = 18; y < 25; y += 2) R(g, '#3a2a1e', 9, y, 2, 1); R(g, BN, 8, 17, 1, 8);
  });
  // 藥案：寬兩格；案上一缽獸血、一堆暗紅藥丸、研杵
  defObj(O.BS3_BENCH, 32, 22, 1, 1, (g) => {
    sh(g, 1, 20, 30); R(g, OUT, 1, 8, 30, 8); R(g, WD, 2, 9, 28, 6); R(g, '#6a4a30', 2, 9, 28, 1); R(g, WD, 3, 15, 2, 6); R(g, WD, 27, 15, 2, 6);
    R(g, OUT, 4, 3, 9, 7); R(g, '#8a6a4a', 5, 4, 7, 5); R(g, '#6a1a12', 6, 4, 5, 2);
    for (const [x, y] of [[16, 6], [18, 5], [20, 6], [17, 7], [19, 7]]) { R(g, OUT, x, y, 3, 3); R(g, '#8a2a1e', x, y, 2, 2); }
    R(g, BN2, 24, 2, 2, 8); R(g, OUT, 22, 7, 6, 3); R(g, '#9a8a7a', 23, 8, 4, 1);
  });
  OBJSPR[O.BS3_BENCH].ox = 0;
  // 洞口（裡頭看）：寬兩格；洞外的天光，洞頂垂著兩副獸頭骨
  defObj(O.BS3_EXIT, 32, 32, 1, 1, (g) => {
    R(g, OUT, 0, 0, 32, 32); R(g, '#2a1a12', 1, 1, 30, 31); R(g, '#c8b8a0', 6, 10, 20, 22); R(g, '#e8dcc8', 9, 12, 14, 20); R(g, '#6a4a3a', 1, 1, 30, 7);
    for (const x of [5, 22]) { R(g, OUT, x, 6, 6, 6); R(g, BN, x + 1, 7, 4, 4); R(g, '#1a1210', x + 1, 8, 1, 1); R(g, '#1a1210', x + 4, 8, 1, 1); }
    R(g, '#e8c45a', 13, 29, 6, 2);
  });
  OBJSPR[O.BS3_EXIT].ox = 0;
  // 鐵柵門：粗鐵條，門閂上纏著鐵鍊；0 左扇、1 右扇
  defObj(O.BS3_INNER, 16, 30, 2, 1, (g, v) => {
    R(g, '#1a1210', 0, 0, 16, 30); bars(g, 1, 14, 2, 28);
    for (let i = 0; i < 6; i++) R(g, i % 2 ? IR2 : IR, v ? 0 + i : 10 + i, 12 + (i % 2), 2, 2); R(g, '#8a8a92', v ? 0 : 13, 11, 3, 4);
  });
  // 洞外的洞口：寬兩格、高；岩縫裡黑洞洞的，洞頂一排獸頭骨，兩邊骨堆，掛著合獸門的旗
  defObj(O.BS3_MOUTH, 32, 40, 1, 1, (g) => {
    R(g, OUT, 0, 4, 32, 36); R(g, '#4a3424', 1, 5, 30, 34); R(g, '#3a2418', 1, 5, 30, 6);
    R(g, OUT, 5, 14, 22, 26); R(g, '#0e0806', 6, 15, 20, 25); R(g, '#1e120c', 8, 17, 16, 23);
    for (let i = 0; i < 4; i++) { const x = 3 + i * 7; R(g, OUT, x, 7 + (i % 2), 6, 6); R(g, BN, x + 1, 8 + (i % 2), 4, 4); R(g, '#1a1210', x + 1, 9 + (i % 2), 1, 1); R(g, '#1a1210', x + 4, 9 + (i % 2), 1, 1); }
    for (const x of [1, 27]) { R(g, OUT, x, 30, 5, 9); R(g, BN2, x + 1, 31, 3, 7); R(g, BN, x + 1, 33, 3, 1); }
    PX(g, BS3_EMB[0].slice(1, 14).map(r => r.slice(2, 14)), BS3_EMB[1], 10, 0);
  });
  OBJSPR[O.BS3_MOUTH].ox = 0;
  // 鐵欄：0 橫、1 豎、2 轉角樁（帶鏽與抓痕）
  defObj(O.BS3_RAIL, 16, 26, 3, 1, (g, v) => {
    if (v === 0) { sh(g, 0, 24, 16); for (const x of [0, 4, 8, 12]) { R(g, OUT, x, 6, 3, 19); R(g, IR2, x + 1, 7, 1, 17); } R(g, OUT, 0, 8, 16, 3); R(g, RU, 0, 9, 16, 1); R(g, OUT, 0, 19, 16, 3); R(g, RU, 0, 20, 16, 1); R(g, '#c8bca0', 9, 12, 1, 4); }
    else if (v === 1) { sh(g, 5, 24, 6); R(g, OUT, 6, 0, 4, 25); R(g, IR, 7, 1, 2, 23); R(g, IR2, 7, 1, 1, 23); for (const y of [4, 12, 20]) { R(g, OUT, 5, y, 6, 3); R(g, RU, 6, y + 1, 4, 1); } }
    else { sh(g, 3, 24, 10); R(g, OUT, 5, 2, 6, 23); R(g, IR, 6, 3, 4, 21); R(g, RU2, 6, 3, 4, 2); R(g, OUT, 4, 1, 8, 3); R(g, RU, 5, 2, 6, 1); }
  });
  // 欄裡的獸：三種合起來的樣子，兩格：低頭、抬頭
  defObj(O.BS3_PENBEAST, 16, 18, 3, 2, (g, v, f) => { sh(g, 1, 16, 14); beast(g, ['bs3_hound', 'bs3_maw', 'bs3_p_snake'][v], f, 0, f ? 1 : 2); });
  // 欄門：0 關著（橫閂、掛鎖）、1 開著（門往外擺）
  defObj(O.BS3_PENGATE, 16, 26, 2, 1, (g, v) => {
    sh(g, 0, 24, 16);
    if (!v) { R(g, OUT, 0, 6, 16, 19); R(g, '#2a1a12', 1, 7, 14, 17); for (const x of [2, 6, 10]) { R(g, IR2, x, 7, 2, 17); } R(g, OUT, 0, 13, 16, 3); R(g, RU2, 1, 14, 14, 1); R(g, '#c8c8d0', 7, 15, 3, 4); }
    else { R(g, OUT, 0, 6, 3, 19); R(g, IR2, 1, 7, 1, 17); for (let i = 0; i < 4; i++) R(g, IR, 3 + i * 3, 8 + i, 1, 15); }
  });
  // 旗：鐵鏽紅的旗，畫徽記；兩格飄
  defObj(O.BS3_FLAG, 16, 34, 1, 2, (g, v, f) => {
    sh(g, 0, 32, 8); R(g, OUT, 1, 0, 3, 33); R(g, '#5a3a24', 2, 1, 1, 31);
    R(g, OUT, 3, 2, 13, 15 - f); R(g, RU, 4, 3, 11, 13 - f); R(g, RU2, 4, 3, 11, 1);
    PX(g, BS3_EMB[0].slice(2, 13).map(r => r.slice(3, 13)), BS3_EMB[1], 4, 4 - f);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildBs3Sprites(); }; }

/* ---------- 物品圖示（16×16） ---------- */
Object.assign(ICON_FIX, {
  // 獸哨：一截彎骨挖的哨子，繫一條紅繩
  bs3_whistle: ['................', '................', '...........rr...', '..........r..r..', '.........r......', '....aaaaar......', '...aWWWWWwa.....', '..aWw0wWWWwa....', '..awwwwwwwwwaa..', '...aawwwwwwwWa..', '.....aaawwwwa...', '........aaaa....', '................', '................', '................', '................'],
  // 鎮獸丸：一撮暗紅的藥丸，裝在獸皮小袋口
  bs3_pill: ['................', '................', '.....nnnn.......', '....nbBbbn......', '....nbbbbn......', '...nbBbbbbn.....', '...nbbbbbbn.....', '...nbbbbbbbn....', '....nnnnnnn.....', '..dd....dd......', '.dRrd..dRrd.dd..', '.drrd..drrd.dRd.', '..dd....dd..dd..', '.....dd.........', '....dRrd........', '.....dd.........'],
  // 獸引子：一包浸了獸血的爛肉，麻繩捆著，滲著黑血
  bs3_lure: ['................', '.......t........', '......t.t.......', '....nnnnnnn.....', '...nbBbbbbbn....', '..nbBbtbbbbbn...', '..nbbbtbbBbbn...', '..ntttttttttn...', '..nbbbtbbbbbn...', '..nbdbtbbbdbn...', '...ndddbbddn....', '....ndrdddn.....', '.....d.d.d......', '......d...d.....', '................', '................'],
  // 鱗山君的鱗：一片巴掌大的青綠鱗片，邊上帶血
  bs3_scale: ['................', '......jjjj......', '....jjgggGjj....', '...jgggGGggGj...', '..jggGGggggggj..', '..jgGggggGGggj..', '..jgggGGgggggj..', '..jggggggGGggj..', '...jgGGggggGj...', '...jggggGGggj...', '....jgggggjj....', '.....jgggjd.....', '......jjjdrd....', '.........ddd....', '................', '................']
});
