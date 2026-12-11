'use strict';
/* V2-SC 東山・扶桑坡與萬神堂的畫：地（暖綠的坡、踩實的黃土路、桑田壟、神木樹蔭（暗綠帶金斑；秋天一地金葉）、萬神堂的木地板、樹根盤結的地、難民棚的乾草地），
 * 物件（神木的樹幹與樹洞、樹根、布條繩、路邊各式小神龕、掛布條的樹、萬神堂的柱子（每根刻不同的神）、四壁各地搬來的神像、無名神位、新立的牌位架、
 * 施粥的大鍋與長桌、功德箱、糧袋、難民草棚、晾破衣的繩、救苦隊帳篷、擔架、藥箱、鐘樓、抄經桌、晾紙架、藥櫃、門額、五色布條旗、桑樹、蠶架、繅絲鍋、
 * 桑葉、神木落枝、青龍軍拒馬、樹洞裡的刻字與出口），四種敵人（犰狳、獙獙、蠪蛭；饑民是人形，走 charSprite），八樣物品圖示，
 * 萬神教的徽記（米白底，一圈各色小點圍著一個空心圓），畫面特效（神木的樹冠罩在上頭，人走到底下變淡；秋天飄金葉；清早坡上一層薄霧）。
 * 物件編號 3400–3449；地 180–187（第 33 批 SC 的段落）。 */
Object.assign(G, { FSG_DIRT: 180, FSG_MULB: 181, FSG_SHADE: 182, FSG_FLOOR: 183, FSG_ROOTG: 184, FSG_STRAW: 185 });
Object.assign(GC, { [G.FSG_DIRT]: '#b89a62', [G.FSG_MULB]: '#5a8a3a', [G.FSG_SHADE]: '#3e5a2e', [G.FSG_FLOOR]: '#8a6a44', [G.FSG_ROOTG]: '#5a4630', [G.FSG_STRAW]: '#a8925a' });
Object.assign(O, { FSG_TRUNK: 3400, FSG_ROOT: 3401, FSG_HOLLOW: 3402, FSG_STRIP: 3403, FSG_SHRINE: 3404, FSG_BIGSHRINE: 3405, FSG_RIBTREE: 3406, FSG_POLE: 3407,
  FSG_IDOLS: 3408, FSG_NAMELESS: 3409, FSG_TABLETS: 3410, FSG_POT: 3411, FSG_LTABLE: 3412, FSG_BOX: 3413, FSG_GRAIN: 3414, FSG_HUT: 3415, FSG_RAGS: 3416,
  FSG_TENT: 3417, FSG_STRETCH: 3418, FSG_MEDBOX: 3419, FSG_BELLT: 3420, FSG_DESK: 3421, FSG_PAPERRACK: 3422, FSG_HERBS: 3423, FSG_PLAQUE: 3424, FSG_FLAG: 3425,
  FSG_MULB: 3426, FSG_RACK: 3427, FSG_REEL: 3428, GN_FSGLEAF: 3429, GN_FSGTWIG: 3430, FSG_BARRIER: 3431, FSG_CARVE: 3432, FSG_OUT: 3433 });
(function () {
  const d = (id, n, b, l, t, mini) => { ODEF[id] = { n, b: !!b, s: false, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.FSG_TRUNK, '扶桑神木', 1, 0, '', '#4a3424'); d(O.FSG_ROOT, '樹根', 0, 0, '比人腰還粗的根，從土裡拱出來又鑽回去。根上磨得發亮，是坐的人多。');
  d(O.FSG_HOLLOW, '樹洞', 1, 0, '', '#1a1410'); d(O.FSG_STRIP, '布條繩', 1, 0, '', '#c8402a');
  d(O.FSG_SHRINE, '小神龕', 1, 0, '', '#a89a7a'); d(O.FSG_BIGSHRINE, '神龕', 1, 0, '', '#8a8a7a');
  d(O.FSG_RIBTREE, '掛布條的樹', 1, 0, '一棵小樹，枝上繫滿了布條。每一條上頭都寫著一句話，字跡都不一樣。', '#3a6a34');
  d(O.FSG_POLE, '殿柱', 1, 0, '', '#8a6a44'); d(O.FSG_IDOLS, '各地的神像', 1, 0, '', '#a8987a');
  d(O.FSG_NAMELESS, '無名神位', 1, 0, '', '#e8e0c8'); d(O.FSG_TABLETS, '新立的牌位', 1, 0, '', '#c8a868');
  d(O.FSG_POT, '施粥的大鍋', 1, 1, '', '#4a4440'); d(O.FSG_LTABLE, '長桌', 1, 0, '長條的木桌，桌面坑坑疤疤，擺著一摞粗碗。', '#86603e');
  d(O.FSG_BOX, '功德箱', 1, 0, '', '#8a3a2a'); d(O.FSG_GRAIN, '糧袋', 1, 0, '', '#c8b088');
  d(O.FSG_HUT, '難民棚', 1, 0, '草和破布搭的棚子，矮得要彎腰才進得去。門口晾著一雙磨穿的鞋。', '#a8925a');
  d(O.FSG_RAGS, '晾衣繩', 1, 0, '兩根竹竿拉一條繩，晾著補了又補的衣裳，什麼顏色都有。');
  d(O.FSG_TENT, '救苦隊的帳篷', 1, 0, '白布帳篷，簷上縫一圈五色布條。門簾捲起來，裡頭整整齊齊疊著被褥。', '#e8e2d0');
  d(O.FSG_STRETCH, '擔架', 1, 0, '兩根竹竿繃一塊厚布，布上的血洗不乾淨了。', '#c8b088'); d(O.FSG_MEDBOX, '藥箱', 1, 0, '', '#6a4a30');
  d(O.FSG_BELLT, '鐘樓', 1, 0, '', '#6a4a30'); d(O.FSG_DESK, '抄經桌', 1, 0, '', '#6a4a30');
  d(O.FSG_PAPERRACK, '晾紙架', 1, 0, '竹架上一張張桑皮紙在晾，透著光，看得見裡頭的纖維。', '#e8e0c8'); d(O.FSG_HERBS, '藥櫃', 1, 0, '', '#86603e');
  d(O.FSG_PLAQUE, '門額', 0, 0, '', '#e8e0c8'); d(O.FSG_FLAG, '五色布條旗', 1, 0, '', '#c8402a');
  d(O.FSG_MULB, '桑樹', 1, 0, '剪得矮矮的桑樹，好讓人站著就摘得到葉子。', '#4a7a34'); d(O.FSG_RACK, '蠶架', 1, 0, '', '#c8b880'); d(O.FSG_REEL, '繅絲鍋', 1, 1, '', '#8a6a44');
  d(O.GN_FSGLEAF, '桑葉', 1); d(O.GN_FSGTWIG, '神木落枝', 0);
  d(O.FSG_BARRIER, '拒馬', 1, 0, '', '#2e7a78'); d(O.FSG_CARVE, '刻字', 1, 0, '', '#6a5038'); d(O.FSG_OUT, '洞口', 0, 0, '', '#e8d8a0');
})();
const FSG_FIVE = ['#c8402a', '#e0b040', '#3a8a4a', '#3a5a9a', '#f0ece0'];   // 五色：赤、黃、青、藍、白

/* ---------- 萬神教的徽記：米白底，一圈各色小點圍著一個空心圓（facOpen 的 emblem、旗、門額、功德箱都用它） ---------- */
const FSG_EMB = (function () {
  const rows = [], dots = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 2; dots.push([7.5 + Math.cos(a) * 5, 7.5 + Math.sin(a) * 5, '12345123'[i]]); }
  for (let y = 0; y < 16; y++) { let s = ''; for (let x = 0; x < 16; x++) {
    const r = Math.hypot(x - 7.5, y - 7.5), dot = dots.find(([dx, dy]) => Math.hypot(x - dx, y - dy) < 1.05);
    s += r > 7.6 ? '.' : r > 6.8 ? 'o' : dot ? dot[2] : r > 1.6 && r < 2.9 ? 'k' : 'w';
  } rows.push(s); }
  return [rows, { o: '#8a7a5a', w: '#ece4cc', k: '#5a4a38', 1: FSG_FIVE[0], 2: FSG_FIVE[1], 3: FSG_FIVE[2], 4: FSG_FIVE[3], 5: '#8a6aa0' }];
})();
const fsgEmb = (g, x, y, s) => { s = s || 1; const [rows, pal] = FSG_EMB; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const c = rows[j][i]; if (c !== '.') R(g, pal[c], x + i * s, y + j * s, s, s); } };
const fsgEmbSmall = (g, x, y) => {   // 8×8 的小徽記：一圈點圍空心圓
  R(g, '#ece4cc', x + 1, y, 6, 8); R(g, '#ece4cc', x, y + 1, 8, 6);
  const P8 = [[3, 0], [6, 1], [7, 4], [6, 6], [3, 7], [1, 6], [0, 3], [1, 1]]; P8.forEach(([a, b], i) => R(g, FSG_FIVE[i % 4], x + a, y + b, 1, 1));
  R(g, '#5a4a38', x + 3, y + 2, 2, 1); R(g, '#5a4a38', x + 3, y + 5, 2, 1); R(g, '#5a4a38', x + 2, y + 3, 1, 2); R(g, '#5a4a38', x + 5, y + 3, 1, 2);
};

/* ---------- 地 ---------- */
const FSGG = {
  [G.FSG_DIRT]: ['#8a7044', '#a08452', '#b89a62', '#ccb078'],
  [G.FSG_MULB]: ['#4a3a24', '#5e4a2e', '#6e5838', '#7e6642'],
  [G.FSG_FLOOR]: ['#5a4228', '#6e5232', '#86643e', '#9a784c'],
  [G.FSG_ROOTG]: ['#3a2c1e', '#4a3826', '#5a4630', '#6e5638'],
  [G.FSG_STRAW]: ['#7a6a40', '#94804c', '#a8925a', '#c0aa6e']
};
const FSG_SH = [['#2e4a26', '#36552c', '#3e5a2e', '#486a34'], ['#24401e', '#2a4a24', '#33552a', '#3c6030'], ['#5a4a1e', '#7a6224', '#9a7a2a', '#c09a34'], ['#4a4a40', '#58584c', '#666658', '#747464']];   // 樹蔭：春、夏、秋（金葉）、冬
function fsgGround(g) {
  const W = MW * 16, img = g.getImageData(0, 0, W, MH * 16), dd = img.data, col = {}, C = (h) => col[h] || (col[h] = rgb(h));
  const put = (o, c) => { const v = C(c); dd[o] = v[0]; dd[o + 1] = v[1]; dd[o + 2] = v[2]; dd[o + 3] = 255; };
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t0 = GR[K(tx, ty)];
    const pri = (v) => (v === G.FSG_ROOTG ? 2 : v === G.FSG_SHADE ? 1 : v === G.GRASS || v === G.DGRASS ? 0 : -9), p0 = pri(t0);   // 草＜樹蔭＜樹根地：交界照雜訊咬進低的那一邊，不是方塊
    const edge = p0 >= 0 && DIRS.some(([dx, dy]) => inb(tx + dx, ty + dy) && pri(GR[K(tx + dx, ty + dy)]) > p0);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
      const px = tx * 16 + i, py = ty * 16 + j, o = (py * W + px) * 4;
      let t = t0;
      if (edge) for (const [dx, dy] of DIRS) { const tn = inb(tx + dx, ty + dy) ? GR[K(tx + dx, ty + dy)] : t0; if (pri(tn) <= pri(t)) continue; const d = dy < 0 ? j : dy > 0 ? 15 - j : dx < 0 ? i : 15 - i, a = dy ? px : py; if (d < vnoise(a / 11, dy ? ty * 2 + dy : tx * 2 + dx + 500, 3417) * 22 - 4) t = tn; }
      const own = FSGG[t];
      if (t === G.FSG_SHADE) {   // 樹蔭：暗綠，光從葉縫漏下來是金斑；秋天整片金黃落葉
        const pal = FSG_SH[SEASON], n = vnoise(px / 5, py / 5, 3401), sp = vnoise(px / 9 + 3, py / 9, 3402);
        let q = n < .3 ? 0 : n < .55 ? 1 : n < .8 ? 2 : 3;
        if (SEASON === 2 && h2(px >> 1, py >> 1, 3403) > .72) q = 3;
        let c = pal[q];
        if (sp > .6 && SEASON !== 3 && h2(px >> 1, py >> 1, 3415) > .8) c = SEASON === 2 ? '#d8b048' : h2(px, py, 3416) > .5 ? '#7c9640' : '#6a8638';   // 葉縫漏下的光斑：細碎、成片的地方多一點
        if (SEASON === 2 && h2(px, py, 3404) > .97) c = '#c85a2a';
        put(o, c); continue;
      }
      if (own) {
        let q;
        if (t === G.FSG_DIRT) { const n = vnoise(px / 4, py / 4, 3405); q = n < .25 ? 0 : n < .55 ? 1 : n < .85 ? 2 : 3; if (h2(px, py, 3406) > .96) q = 0; if (SEASON === 2 && h2(px >> 1, py >> 1, 3407) > .93) { put(o, h2(px, py, 3) > .5 ? '#e0a838' : '#c87a28'); continue; } }
        else if (t === G.FSG_MULB) { const row = py % 16; q = row < 3 ? 0 : row < 6 ? 1 : row < 13 ? 2 : 3; if (row >= 5 && row <= 11) { const c = SEASON === 3 ? '#8a8a70' : SEASON === 2 ? '#a89a3a' : '#4f8a3a'; if (h2(px, py >> 1, 3408) > .35) { put(o, h2(px >> 1, py, 3409) > .7 ? (SEASON === 0 ? '#9ac85a' : '#6aa048') : c); continue; } } }
        else if (t === G.FSG_FLOOR) { const ex = px % 16, plank = (py >> 2) % 4; q = ex === 0 || py % 4 === 0 ? 0 : plank === 0 ? 3 : plank === 2 ? 1 : 2; if (h2(px >> 3, py >> 2, 3410) > .9) q = 1; }
        else if (t === G.FSG_ROOTG) { const n = vnoise(px / 3, py / 6, 3411), r = Math.abs(Math.sin(px / 7 + vnoise(px / 13, py / 13, 3412) * 6)); q = r > .85 ? 3 : r > .7 ? 2 : n < .4 ? 0 : 1; }
        else { const n = vnoise(px / 2, py / 2, 3413); q = n < .3 ? 0 : n < .6 ? 1 : n < .85 ? 2 : 3; }
        put(o, own[q]); continue;
      }
      if (SEASON === 3 || BIN[K(tx, ty)] >= 0) continue;
      if (t === G.GRASS || t === G.DGRASS) {   // 暖綠的坡：草往黃綠偏；春天嫩綠、秋天轉黃
        const warm = SEASON === 2 ? .22 : SEASON === 0 ? -.05 : .08;
        dd[o] = Math.min(255, dd[o] * (1 + warm) + 10); dd[o + 1] = Math.min(255, dd[o + 1] * (1 + warm * .4) + 6); dd[o + 2] = dd[o + 2] * (1 - warm * .5);
      }
    }
  }
  g.putImageData(img, 0, 0);
  // 路上的車轍、樹蔭裡的落枝影、桑田壟頭的小苗、木地板的釘
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = GR[K(tx, ty)], px = tx * 16, py = ty * 16, H = (i) => h2(tx, ty, 3420 + i);
    if (t === G.FSG_DIRT && H(0) < .2) { R(g, '#7a6038', px + (H(1) * 12 | 0), py + (H(2) * 14 | 0), 3, 1); }
    if (t === G.FSG_DIRT && SEASON === 3 && H(3) < .4) R(g, '#e4e8ec', px + (H(4) * 10 | 0), py + (H(5) * 12 | 0), 5, 2);
    if (t === G.FSG_SHADE && H(6) < .15) { const x = px + 2 + (H(7) * 10 | 0), y = py + 4 + (H(8) * 8 | 0); R(g, '#3a2a1a', x, y, 5, 1); R(g, '#3a2a1a', x + 3, y - 1, 2, 1); }
    if (t === G.FSG_FLOOR && H(9) < .3) R(g, '#3a2a1a', px + 2 + (H(10) * 12 | 0), py + 1 + (H(11) * 3 | 0) * 4, 1, 1);
    if (t === G.FSG_STRAW && H(12) < .35) for (let i = 0; i < 3; i++) R(g, '#d8c288', px + (H(13 + i) * 14 | 0), py + (H(16 + i) * 14 | 0), 2, 1);
    if ((t === G.GRASS || t === G.DGRASS) && SEASON === 2 && H(20) < .3) { R(g, H(21) < .5 ? '#d8a030' : '#c86a28', px + (H(22) * 13 | 0), py + (H(23) * 13 | 0), 2, 2); }   // 秋天坡上也落葉
  }
}

/* ---------- 物件 ---------- */
function buildFusangSprites() {
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,16,10,.22)', x + 1, y, w - 2, 1); R(g, 'rgba(20,16,10,.28)', x, y + 1, w, 1); };
  const WOOD = ['#4a3424', '#6a4a30', '#86603e', '#a07a52'], BARK = ['#2e2218', '#44321f', '#5a4228', '#745838'], STONE = ['#5a5c56', '#7a7c74', '#9a9c92', '#b8b8ac'];
  const CLOTH = ['#e8e2d0', '#c8c0aa', '#a89e88'], LEAF = [['#3e7a2e', '#5a9a3a', '#7ab84a', '#a8d868'], ['#1e4a24', '#2a6a30', '#3a8a3c', '#58a84e'], ['#8a4a1a', '#c07a22', '#e0a838', '#f4d060'], ['#5a4434', '#6b4a2f', '#7a6048', '#8a7058']][SEASON];
  const strip = (g, x, y, c, h) => { R(g, OUT, x - 1, y, 3, h + 1); R(g, c, x, y, 1, h); };
  // 神木的樹幹：底下一大片板根，往上收窄；樹皮一道道直溝、青苔；腰上繞一圈白繩，垂著五色布條（樹冠另外畫在畫面特效上）
  defObj(O.FSG_TRUNK, 160, 176, 1, 1, (g) => {
    const H = 176, cx = 80;
    for (let y = 0; y < H; y++) {
      const t = y / H, half = t > .78 ? 34 + (t - .78) / .22 * 46 : 30 + Math.sin(t * 9) * 2 + (1 - t) * 8;
      for (let x = Math.floor(cx - half); x <= Math.ceil(cx + half); x++) {
        const e = (x - (cx - half)) / (half * 2), groove = Math.abs(Math.sin(x * .55 + vnoise(x / 4, y / 22, 3430) * 4)), mossy = vnoise(x / 9, y / 7, 3431);
        let q = e < .18 ? 3 : e < .45 ? 2 : e < .8 ? 1 : 0; if (groove > .86) q = Math.max(0, q - 1);
        let c = BARK[q]; if (mossy > .74 && t > .25) c = SEASON === 3 ? '#6a7a6a' : '#4a6a34';
        if (x === Math.floor(cx - half) || x === Math.ceil(cx + half)) c = OUT;
        R(g, c, x, y, 1, 1);
      }
    }
    // 板根：往兩邊斜出去的根
    for (const [x0, dir] of [[18, -1], [44, -1], [116, 1], [142, 1]]) for (let i = 0; i < 22; i++) { const x = x0 + dir * (i >> 1), y = H - 22 + i; R(g, OUT, x - 2, y, 6, 1); R(g, BARK[2], x - 1, y, 4, 1); R(g, BARK[3], x - 1, y, 1, 1); }
    // 白繩與五色布條
    const ry = 86; for (let x = 44; x <= 116; x++) { const y = ry + Math.round(Math.sin((x - 44) / 72 * Math.PI) * 5); R(g, OUT, x, y - 1, 1, 4); R(g, '#f0ece0', x, y, 1, 2); }
    for (let i = 0; i < 12; i++) { const x = 48 + i * 6, y = ry + Math.round(Math.sin((x - 44) / 72 * Math.PI) * 5) + 2; strip(g, x, y, FSG_FIVE[i % 5], 8 + (i * 7) % 6); }
    // 釘在樹上的小牌、繫的小鈴
    for (let i = 0; i < 9; i++) { const x = 50 + ((i * 37) % 60), y = 110 + ((i * 23) % 34); R(g, OUT, x - 1, y - 1, 5, 7); R(g, '#c8a868', x, y, 3, 5); R(g, '#6a4a30', x + 1, y + 1, 1, 3); }
    for (let i = 0; i < 6; i++) { const x = 46 + i * 13, y = ry + 14 + (i % 2) * 3; R(g, OUT, x, y, 3, 3); R(g, '#e0b040', x, y, 2, 2); }
  });
  OBJSPR[O.FSG_TRUNK].ox = -72;
  // 樹根：從土裡拱起的一段，四個方向
  defObj(O.FSG_ROOT, 16, 12, 4, 1, (g, v) => {
    const pts = [[[0, 9], [6, 4], [12, 6], [16, 3]], [[0, 4], [5, 7], [10, 3], [16, 8]], [[0, 8], [8, 3], [16, 8]], [[2, 10], [7, 5], [14, 9]]][v];
    for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, bx - ax); for (let s = 0; s <= n; s++) { const x = ax + s, y = Math.round(ay + (by - ay) * s / n); R(g, OUT, x, y - 1, 1, 5); R(g, BARK[2], x, y, 1, 3); R(g, BARK[3], x, y, 1, 1); } }
  });
  // 樹洞：板根之間一個黑洞，洞口磨得光滑，兩邊掛兩條布
  defObj(O.FSG_HOLLOW, 16, 28, 1, 1, (g) => {
    R(g, OUT, 1, 4, 14, 24); R(g, BARK[2], 2, 5, 12, 23); R(g, '#120e0a', 4, 8, 8, 20); R(g, '#120e0a', 5, 6, 6, 2); R(g, BARK[3], 3, 6, 1, 20); R(g, '#3a2a1a', 11, 8, 1, 20);
    R(g, '#e8c060', 7, 18, 2, 2); R(g, 'rgba(255,200,100,.35)', 5, 16, 6, 6);   // 裡頭一盞燈
    strip(g, 2, 6, FSG_FIVE[0], 10); strip(g, 13, 6, FSG_FIVE[1], 9);
  });
  // 布條繩：兩根矮樁拉一條繩，掛滿寫了字的布條；1＝當中有一條是你繫的（新、帶一個小木牌）
  defObj(O.FSG_STRIP, 16, 26, 2, 2, (g, v, f) => {
    shadow(g, 0, 24, 16);
    for (const x of [0, 14]) { R(g, OUT, x, 6, 2, 19); R(g, WOOD[2], x, 7, 1, 17); }
    R(g, OUT, 1, 6, 14, 2); R(g, '#e8e0c8', 1, 6, 14, 1);
    for (let i = 0; i < 6; i++) { const x = 2 + i * 2, w = f && i % 2 ? 1 : 0; strip(g, x + w, 8, FSG_FIVE[(i + v) % 5], 7 + (i * 3) % 5); R(g, 'rgba(40,30,20,.5)', x + w, 10, 1, 2); }
    if (v) { R(g, OUT, 6, 8, 4, 13); R(g, '#f04a2a', 7, 8, 2, 12); R(g, '#ffe08a', 7, 8, 2, 1); R(g, '#c8a868', 6, 18, 4, 3); R(g, '#6a4a30', 7, 19, 2, 1); }
  });
  // 路邊的小神龕：六種樣子（石龕、木龕蓋紅布、一堆石頭頂一塊畫了眼睛的卵石、泥捏的小屋、刻了臉的木樁、木框裡一塊牌）；前面一只碗
  defObj(O.FSG_SHRINE, 16, 22, 6, 1, (g, v) => {
    shadow(g, 1, 20, 14);
    const bowl = () => { R(g, OUT, 5, 17, 6, 3); R(g, '#c8c0aa', 6, 17, 4, 2); R(g, '#e8e0c8', 6, 17, 4, 1); };
    if (v === 0) { R(g, OUT, 2, 4, 12, 15); R(g, STONE[1], 3, 5, 10, 13); R(g, STONE[2], 3, 5, 3, 13); R(g, '#2a2a2a', 5, 8, 6, 7); R(g, OUT, 1, 2, 14, 3); R(g, STONE[2], 2, 3, 12, 1); R(g, '#c8a868', 7, 10, 2, 4); R(g, '#e8c060', 7, 10, 2, 1); }
    if (v === 1) { R(g, OUT, 3, 5, 10, 13); R(g, WOOD[1], 4, 6, 8, 11); R(g, WOOD[2], 4, 6, 2, 11); R(g, OUT, 2, 3, 12, 3); R(g, '#b8402a', 2, 3, 12, 2); R(g, '#b8402a', 3, 5, 3, 6); R(g, '#b8402a', 10, 5, 3, 4); R(g, '#e0b040', 7, 9, 2, 3); }
    if (v === 2) { for (const [x, y, w] of [[2, 14, 12], [4, 10, 8], [5, 7, 6]]) { R(g, OUT, x, y, w, 5); R(g, STONE[1 + (x % 2)], x + 1, y + 1, w - 2, 3); } R(g, OUT, 6, 3, 4, 5); R(g, '#d8d0c0', 7, 4, 2, 3); R(g, '#2a2233', 7, 5, 1, 1); R(g, '#b8402a', 8, 5, 1, 1); }
    if (v === 3) { R(g, OUT, 3, 8, 10, 10); R(g, '#a86a3a', 4, 9, 8, 8); R(g, '#c88a52', 4, 9, 2, 8); R(g, OUT, 2, 5, 12, 4); R(g, '#8a4a2a', 3, 5, 10, 3); R(g, '#1a1410', 6, 12, 4, 5); R(g, '#3a8a4a', 7, 4, 1, 2); }
    if (v === 4) { R(g, OUT, 5, 1, 6, 18); R(g, WOOD[2], 6, 2, 4, 16); R(g, WOOD[3], 6, 2, 1, 16); R(g, OUT, 6, 5, 1, 1); R(g, OUT, 9, 5, 1, 1); R(g, '#8a2a1a', 7, 8, 2, 1); R(g, '#3a5a9a', 5, 12, 6, 2); }
    if (v === 5) { R(g, OUT, 3, 3, 10, 15); R(g, WOOD[1], 4, 4, 8, 13); R(g, '#e8d8a8', 5, 5, 6, 11); for (let y = 6; y < 15; y += 2) R(g, '#3a2a1a', 7, y, 2, 1); R(g, '#b8402a', 6, 3, 4, 2); }
    bowl();
  });
  // 大神龕（坡下、山腰）：石砌的龕，一張祭案，案上的香插著，從來沒點著過
  defObj(O.FSG_BIGSHRINE, 16, 30, 1, 1, (g) => {
    shadow(g, 0, 28, 16);
    R(g, OUT, 1, 6, 14, 22); R(g, STONE[1], 2, 7, 12, 20); R(g, STONE[2], 2, 7, 4, 20); R(g, '#2a2a2a', 4, 10, 8, 10); R(g, OUT, 0, 3, 16, 4); R(g, STONE[3], 1, 4, 14, 2);
    R(g, '#a8987a', 6, 12, 4, 7); R(g, '#c8b898', 6, 12, 2, 4); R(g, OUT, 7, 13, 1, 1);
    R(g, OUT, 0, 21, 16, 4); R(g, WOOD[1], 1, 22, 14, 2);
    for (const x of [5, 8, 11]) { R(g, '#6a3a2a', x, 16, 1, 6); R(g, '#3a3a3a', x, 16, 1, 1); }   // 香頭是黑的：沒點著
    for (const x of [2, 13]) strip(g, x, 7, FSG_FIVE[x % 3], 8);
  });
  // 掛布條的樹：一棵小樹，枝上布條垂下來
  defObj(O.FSG_RIBTREE, 16, 34, 3, 2, (g, v, f) => {
    shadow(g, 2, 32, 12);
    R(g, OUT, 6, 18, 4, 15); R(g, WOOD[1], 7, 18, 2, 14); R(g, WOOD[2], 7, 18, 1, 14);
    if (SEASON === 3) bareCrown(g, v); else blob(g, 8, 10, 7.5, 9, 3440 + v, LEAF, 1);
    for (let i = 0; i < 4 + v; i++) { const x = 2 + ((i * 5 + v * 3) % 12), y = 10 + ((i * 7) % 8); strip(g, x + (f && i % 2 ? 1 : 0), y, FSG_FIVE[(i + v) % 5], 5 + (i % 3) * 2); }
  });
  // 殿柱：木柱，柱身上刻著或貼著一位神（八種：狐、龍、日、山面、魚、牌字、符紙、鳥），每根都不一樣
  defObj(O.FSG_POLE, 16, 34, 8, 1, (g, v) => {
    shadow(g, 2, 32, 12);
    R(g, OUT, 2, 28, 12, 5); R(g, STONE[1], 3, 29, 10, 3); R(g, STONE[2], 3, 29, 10, 1);
    R(g, OUT, 4, 0, 8, 29); R(g, WOOD[1], 5, 0, 6, 29); R(g, WOOD[2], 5, 0, 2, 29); R(g, WOOD[0], 10, 0, 1, 29);
    const y = 9;
    if (v === 0) { R(g, '#e07a2a', 5, y, 6, 5); R(g, OUT, 5, y - 2, 1, 2); R(g, OUT, 10, y - 2, 1, 2); R(g, '#fff', 6, y + 2, 1, 1); R(g, '#fff', 9, y + 2, 1, 1); }   // 狐
    if (v === 1) { for (let i = 0; i < 12; i++) R(g, '#2e7a78', 5 + (i % 2 ? 4 : 1), y - 3 + i, 2, 1); R(g, '#e0b040', 6, y - 4, 3, 2); }   // 龍
    if (v === 2) { R(g, '#e8a030', 5, y, 6, 6); R(g, '#f4d060', 6, y + 1, 4, 4); for (const [a, b] of [[4, y + 2], [11, y + 2], [7, y - 2], [7, y + 7]]) R(g, '#e8a030', a, b, 2, 1); }   // 日
    if (v === 3) { R(g, '#5a6a5a', 5, y, 6, 7); R(g, '#7a8a7a', 5, y, 2, 7); R(g, OUT, 6, y + 2, 1, 1); R(g, OUT, 9, y + 2, 1, 1); R(g, OUT, 7, y + 5, 2, 1); }   // 山面
    if (v === 4) { R(g, '#5a8ab8', 5, y + 1, 5, 3); R(g, '#5a8ab8', 10, y, 1, 5); R(g, OUT, 6, y + 2, 1, 1); }   // 魚
    if (v === 5) { R(g, '#e8d8a8', 5, y - 3, 6, 12); for (let i = 0; i < 4; i++) R(g, '#2a2233', 7, y - 2 + i * 3, 2, 2); }   // 牌字
    if (v === 6) { R(g, '#e8c050', 5, y - 2, 6, 11); R(g, '#c8402a', 6, y - 1, 4, 1); for (let i = 0; i < 3; i++) R(g, '#c8402a', 7, y + 1 + i * 3, 2, 2); }   // 符紙
    if (v === 7) { R(g, '#c8402a', 6, y, 4, 4); R(g, '#c8402a', 4, y + 1, 2, 2); R(g, '#c8402a', 10, y + 1, 2, 2); R(g, '#e0b040', 10, y, 1, 1); }   // 鳥
    strip(g, 3, 1, FSG_FIVE[v % 5], 5); strip(g, 12, 2, FSG_FIVE[(v + 2) % 5], 4);
  });
  // 各地的神像：一塊木台上的一尊（八種：灰石、木雕、紅陶、鍍金、藍臉面具、一疊小牌、包紅布的石頭、木鳥）
  defObj(O.FSG_IDOLS, 16, 26, 8, 1, (g, v) => {
    shadow(g, 0, 24, 16); R(g, OUT, 0, 18, 16, 7); R(g, WOOD[1], 1, 19, 14, 5); R(g, WOOD[2], 1, 19, 14, 1);
    const fig = (c1, c2, face) => { R(g, OUT, 3, 5, 10, 14); R(g, c1, 4, 6, 8, 12); R(g, c2, 4, 6, 3, 12); R(g, OUT, 5, 1, 6, 6); R(g, face, 6, 2, 4, 4); R(g, OUT, 7, 3, 1, 1); R(g, OUT, 9, 3, 1, 1); };
    if (v === 0) fig('#7a7c74', '#9a9c92', '#a8aaa0');
    if (v === 1) fig('#6a4a30', '#86603e', '#a07a52');
    if (v === 2) fig('#a8482a', '#c8603a', '#d8885a');
    if (v === 3) { fig('#b8862a', '#e8c050', '#f4d870'); R(g, '#fff6c8', 5, 7, 1, 4); }
    if (v === 4) { fig('#3a4a6a', '#4a5a8a', '#3a7ab8'); R(g, '#e8e0c8', 6, 4, 4, 1); R(g, '#c8402a', 7, 5, 2, 1); }
    if (v === 5) for (let i = 0; i < 4; i++) { const x = 2 + i * 3, h = 10 + (i % 2) * 3; R(g, OUT, x, 18 - h, 3, h); R(g, ['#c8a868', '#e8d8a8', '#8a3a2a', '#d8c088'][i], x, 19 - h, 2, h - 1); R(g, '#3a2a1a', x + 1, 21 - h, 1, 3); }
    if (v === 6) { R(g, OUT, 2, 8, 12, 11); R(g, STONE[1], 3, 9, 10, 9); R(g, '#b8402a', 3, 12, 10, 4); R(g, '#e0b040', 7, 12, 2, 4); }
    if (v === 7) { R(g, OUT, 4, 6, 9, 9); R(g, WOOD[2], 5, 7, 7, 7); R(g, WOOD[3], 5, 7, 3, 3); R(g, '#e0a030', 12, 9, 3, 2); R(g, OUT, 7, 9, 1, 1); R(g, WOOD[1], 6, 15, 1, 4); R(g, WOOD[1], 10, 15, 1, 4); }
  });
  // 無名神位：當中一座空的石座，座上立一塊沒寫字的白木牌；前面一張空蒲團
  defObj(O.FSG_NAMELESS, 16, 32, 1, 1, (g) => {
    shadow(g, 0, 30, 16);
    R(g, OUT, 0, 22, 16, 9); R(g, STONE[2], 1, 23, 14, 7); R(g, STONE[3], 1, 23, 14, 1); R(g, STONE[1], 1, 29, 14, 1);
    R(g, OUT, 4, 2, 8, 21); R(g, '#f0ead8', 5, 3, 6, 19); R(g, '#ffffff', 5, 3, 2, 19); R(g, '#d8d0bc', 10, 4, 1, 18);
    R(g, OUT, 3, 0, 10, 3); R(g, '#e8e0c8', 4, 1, 8, 1);
  });
  // 新立的牌位架：一層木架，照立了幾塊排著（0～3）
  defObj(O.FSG_TABLETS, 16, 26, 4, 1, (g, v) => {
    shadow(g, 0, 24, 16); R(g, OUT, 0, 18, 16, 7); R(g, WOOD[1], 1, 19, 14, 5); R(g, WOOD[2], 1, 19, 14, 1);
    if (!v) { R(g, 'rgba(232,224,200,.35)', 3, 10, 10, 8); return; }
    for (let i = 0; i < v; i++) { const x = 1 + i * 5; R(g, OUT, x, 6, 5, 13); R(g, '#e8d8a8', x + 1, 7, 3, 11); R(g, '#c8402a', x + 1, 6, 3, 2); R(g, '#2a2233', x + 2, 9, 1, 2); R(g, '#2a2233', x + 2, 12, 1, 2); }
  });
  // 施粥的大鍋（兩格寬）：鐵鍋架在土灶上，灶口有火，鍋口冒白氣
  defObj(O.FSG_POT, 32, 26, 1, 2, (g, v, f) => {
    shadow(g, 1, 24, 30);
    R(g, OUT, 2, 14, 28, 11); R(g, '#8a6a4a', 3, 15, 26, 9); R(g, '#a8825a', 3, 15, 26, 2); R(g, '#1a1410', 12, 18, 8, 6); R(g, '#e8672e', 13, 20 + f, 6, 4 - f); R(g, '#f6b23c', 14, 21, 4, 2);
    R(g, OUT, 1, 6, 30, 10); R(g, '#3a3632', 2, 7, 28, 8); R(g, '#5a5650', 2, 7, 28, 2); R(g, '#e8e0c8', 4, 7, 24, 2); R(g, '#d8ccaa', 6, 7, 10, 1);
    R(g, OUT, 22, 0, 2, 9); R(g, WOOD[2], 22, 1, 1, 7);   // 大勺
    for (let i = 0; i < 4; i++) R(g, 'rgba(240,240,244,.55)', 6 + i * 6 + (f ? 1 : 0), 2 - (i % 2) + f, 2, 3);
  });
  OBJSPR[O.FSG_POT].ox = 0;
  // 長桌（兩格寬）：一摞粗碗、一個大木桶
  defObj(O.FSG_LTABLE, 32, 16, 1, 1, (g) => {
    shadow(g, 1, 14, 30); R(g, OUT, 1, 3, 30, 9); R(g, WOOD[1], 2, 4, 28, 7); R(g, WOOD[2], 2, 4, 28, 2); for (const x of [3, 27]) { R(g, OUT, x, 11, 2, 4); R(g, WOOD[0], x, 11, 1, 3); }
    for (let i = 0; i < 4; i++) { R(g, OUT, 4 + i * 4, 1 - (i % 2), 4, 4); R(g, '#c8c0aa', 5 + i * 4, 2 - (i % 2), 2, 2); }
    R(g, OUT, 21, 0, 7, 7); R(g, WOOD[2], 22, 1, 5, 5); R(g, '#e8e0c8', 22, 1, 5, 1); R(g, WOOD[0], 22, 3, 5, 1);
  });
  OBJSPR[O.FSG_LTABLE].ox = 0;
  // 功德箱：朱紅木箱，箱面嵌萬神教的小徽記，頂上一道縫
  defObj(O.FSG_BOX, 16, 20, 1, 1, (g) => {
    shadow(g, 1, 18, 14); R(g, OUT, 1, 4, 14, 15); R(g, '#8a3a2a', 2, 5, 12, 13); R(g, '#a8482a', 2, 5, 3, 13); R(g, '#5a2018', 2, 17, 12, 1);
    R(g, OUT, 0, 2, 16, 3); R(g, '#6a2a1e', 1, 3, 14, 1); R(g, '#1a1410', 5, 3, 6, 1); fsgEmbSmall(g, 4, 8);
  });
  // 糧袋：兩三袋米靠在一起（1＝見底了，只剩一袋癟的）
  defObj(O.FSG_GRAIN, 16, 18, 2, 1, (g, v) => {
    shadow(g, 0, 16, 16);
    const sack = (x, y, w, h) => { R(g, OUT, x, y, w, h); R(g, '#c8b088', x + 1, y + 1, w - 2, h - 2); R(g, '#e0cca0', x + 1, y + 1, 2, h - 3); R(g, '#a08860', x + 1, y + h - 3, w - 2, 1); R(g, OUT, x + (w >> 1) - 1, y - 1, 3, 2); };
    if (v) { sack(4, 9, 9, 8); return; } sack(0, 6, 8, 11); sack(7, 4, 9, 13); sack(3, 1, 7, 8); R(g, '#b8402a', 10, 8, 3, 3);
  });
  // 難民棚（兩格寬）：竹架子上鋪草、蓋破布，補丁什麼顏色都有
  defObj(O.FSG_HUT, 32, 28, 3, 1, (g, v) => {
    shadow(g, 1, 26, 30);
    for (let y = 4; y < 26; y++) { const half = 4 + (y - 4) * .55; for (let x = 16 - half; x < 16 + half; x++) { const n = h2(x | 0, y, 3450 + v); R(g, x <= 16 - half + 1 || x >= 16 + half - 1 ? OUT : n > .7 ? '#c0aa6e' : n > .3 ? '#a8925a' : '#8a7444', x | 0, y, 1, 1); } }
    const patch = [['#6a5a8a', 6, 14, 6, 5], ['#8a3a2a', 18, 10, 5, 6], ['#3a5a6a', 20, 18, 7, 4], ['#7a6a4a', 9, 20, 5, 4]];
    for (let i = 0; i < 2 + v; i++) { const [c, x, y, w, h] = patch[(i + v) % 4]; R(g, OUT, x - 1, y - 1, w + 2, h + 2); R(g, c, x, y, w, h); R(g, shade(c, 1.2), x, y, w, 1); }
    R(g, '#1a1410', 13, 18, 6, 8); R(g, OUT, 12, 17, 8, 1);
    R(g, OUT, 15, 0, 2, 6); R(g, WOOD[2], 15, 1, 1, 4);
  });
  OBJSPR[O.FSG_HUT].ox = 0;
  // 晾衣繩：兩根竹竿一條繩，掛著破衣裳
  defObj(O.FSG_RAGS, 16, 24, 2, 2, (g, v, f) => {
    for (const x of [0, 15]) { R(g, OUT, x, 2, 1, 21); R(g, '#9aba6a', x, 3, 1, 19); }
    R(g, '#e8e0c8', 1, 4, 14, 1);
    const cl = [['#6a5a8a', 2, 5, 4, 7], ['#8a6a3a', 7, 5, 3, 9], ['#a8482a', 11, 5, 3, 6]];
    for (const [c, x, y, w, h] of cl) { const s = f ? 1 : 0; R(g, OUT, x - 1 + s, y, w + 2, h + 1); R(g, v ? shade(c, .9) : c, x + s, y, w, h); R(g, shade(c, .7), x + s, y + h - 2, w, 1); }
  });
  // 救苦隊的帳篷（兩格寬）：白布帳，簷邊縫五色布條，門簾上縫著萬神教的徽記
  defObj(O.FSG_TENT, 32, 28, 1, 1, (g) => {
    shadow(g, 1, 26, 30);
    for (let y = 2; y < 26; y++) { const half = 2 + (y - 2) * .58; R(g, OUT, 16 - half - 1, y, half * 2 + 2, 1); R(g, y < 8 ? '#f0ece0' : '#e8e2d0', 16 - half, y, half, 1); R(g, '#c8c0aa', 16, y, half, 1); }
    for (let i = 0; i < 10; i++) R(g, FSG_FIVE[i % 5], 3 + i * 2.6, 24, 2, 2);
    R(g, '#2a2420', 13, 14, 6, 11); fsgEmbSmall(g, 12, 6);
  });
  OBJSPR[O.FSG_TENT].ox = 0;
  // 擔架、藥箱
  defObj(O.FSG_STRETCH, 16, 12, 1, 1, (g) => { for (const y of [2, 9]) { R(g, OUT, 0, y - 1, 16, 3); R(g, '#c8b880', 0, y, 16, 1); } R(g, OUT, 2, 3, 12, 6); R(g, '#d8ccaa', 3, 3, 10, 5); R(g, '#8a3a2a', 9, 5, 3, 2); });
  defObj(O.FSG_MEDBOX, 16, 16, 1, 1, (g) => { shadow(g, 1, 14, 14); R(g, OUT, 1, 3, 14, 12); R(g, WOOD[1], 2, 4, 12, 10); R(g, WOOD[2], 2, 4, 12, 2); R(g, OUT, 5, 1, 6, 3); R(g, '#e8e2d0', 6, 7, 4, 4); R(g, '#3a8a4a', 7, 8, 2, 2); });
  // 鐘樓（兩格寬）：四根木柱撐一個頂架，吊一口青銅鐘，柱上纏五色布
  defObj(O.FSG_BELLT, 32, 52, 1, 1, (g) => {
    shadow(g, 2, 50, 28);
    for (const x of [3, 26]) { R(g, OUT, x, 6, 4, 45); R(g, WOOD[2], x + 1, 7, 2, 43); R(g, WOOD[3], x + 1, 7, 1, 43); for (let y = 14; y < 44; y += 9) R(g, FSG_FIVE[(y + x) % 5], x, y, 4, 2); }
    R(g, OUT, 0, 2, 32, 6); R(g, WOOD[1], 1, 3, 30, 4); R(g, WOOD[2], 1, 3, 30, 1); R(g, OUT, 8, 0, 16, 3); R(g, WOOD[0], 9, 1, 14, 1);
    R(g, OUT, 15, 7, 2, 6); R(g, OUT, 9, 12, 14, 18); R(g, '#4a6a5a', 10, 13, 12, 16); R(g, '#6a8a72', 10, 13, 4, 15); R(g, '#3a4e42', 19, 14, 3, 15); R(g, OUT, 8, 28, 16, 2); R(g, '#a8b890', 15, 18, 2, 2);
    R(g, OUT, 2, 38, 28, 3); R(g, WOOD[1], 3, 39, 26, 1);
  });
  OBJSPR[O.FSG_BELLT].ox = 0;
  // 抄經桌：矮桌、硯台、筆、一張寫到一半的桑皮紙
  defObj(O.FSG_DESK, 16, 16, 1, 1, (g) => {
    shadow(g, 0, 14, 16); R(g, OUT, 0, 4, 16, 8); R(g, WOOD[1], 1, 5, 14, 6); R(g, WOOD[2], 1, 5, 14, 1); for (const x of [1, 13]) R(g, OUT, x, 12, 2, 3);
    R(g, '#f0e8d0', 3, 3, 7, 6); for (let y = 4; y < 8; y++) R(g, '#3a2a1a', 4 + ((y * 3) % 4), y, 2, 1); R(g, '#2a2a2a', 11, 4, 3, 3); R(g, '#5a3a2a', 11, 1, 1, 5);
  });
  defObj(O.FSG_PAPERRACK, 16, 26, 1, 1, (g) => {
    shadow(g, 0, 24, 16); for (const x of [0, 14]) { R(g, OUT, x, 1, 2, 24); R(g, '#9aba6a', x, 2, 1, 22); }
    for (const y of [3, 13]) { R(g, OUT, 0, y, 16, 1); for (let i = 0; i < 3; i++) { R(g, '#e8e0c8', 2 + i * 4, y + 1, 3, 8); R(g, '#d8ccaa', 2 + i * 4, y + 6, 3, 1); } }
  });
  // 藥櫃：一格一格的小抽屜，抽屜上貼紅籤
  defObj(O.FSG_HERBS, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 26, 16); R(g, OUT, 0, 2, 16, 25); R(g, WOOD[1], 1, 3, 14, 23); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { R(g, WOOD[2], 2 + x * 4, 4 + y * 4, 3, 3); R(g, '#c8402a', 3 + x * 4, 5 + y * 4, 1, 1); }
    R(g, OUT, 2, 0, 5, 3); R(g, '#5a8a3a', 3, 0, 3, 2);
  });
  // 門額（兩格寬、走得過去）：兩根柱子撐一塊米白的匾，匾上萬神教的徽記，兩頭垂五色布條
  defObj(O.FSG_PLAQUE, 32, 48, 1, 2, (g, v, f) => {
    for (const x of [1, 27]) { R(g, OUT, x, 10, 4, 38); R(g, WOOD[2], x + 1, 11, 2, 36); R(g, WOOD[3], x + 1, 11, 1, 36); }
    R(g, OUT, 0, 0, 32, 4); R(g, WOOD[1], 1, 1, 30, 2); R(g, OUT, 6, 3, 20, 13); R(g, '#ece4cc', 7, 4, 18, 11); fsgEmbSmall(g, 8, 6); R(g, '#3a2a1a', 18, 6, 5, 2); R(g, '#3a2a1a', 18, 10, 5, 2);
    for (let i = 0; i < 5; i++) strip(g, 3 + i * 6 + (i > 2 ? 2 : 0), 4, FSG_FIVE[i], 6 + (f && i % 2 ? 2 : 0) + (i % 3));
  });
  OBJSPR[O.FSG_PLAQUE].ox = 0;
  // 五色布條旗：竹竿上一面徽記旗，底下五條布在風裡飄
  defObj(O.FSG_FLAG, 16, 40, 1, 2, (g, v, f) => {
    shadow(g, 3, 38, 8); R(g, OUT, 2, 0, 2, 39); R(g, '#9aba6a', 2, 1, 1, 37);
    R(g, OUT, 4, 1, 12, 11); R(g, '#ece4cc', 4, 2, 11, 9); fsgEmbSmall(g, 6, 3);
    for (let i = 0; i < 5; i++) strip(g, 5 + i * 2 + (f && i % 2 ? 1 : 0), 12, FSG_FIVE[i], 9 + ((i + f) % 3) * 2);
  });
  // 桑樹：剪矮的桑，枝頭一蓬寬葉（冬天光枝）
  defObj(O.FSG_MULB, 16, 24, 2, 1, (g, v) => {
    shadow(g, 3, 22, 10); R(g, OUT, 6, 12, 4, 11); R(g, WOOD[1], 7, 12, 2, 10); R(g, WOOD[2], 7, 12, 1, 10);
    if (SEASON === 3) { for (const [a, b] of [[3, 3], [12, 2], [8, 1], [2, 8], [14, 8]]) { const n = 8; for (let i = 0; i <= n; i++) R(g, '#5a4434', Math.round(8 + (a - 8) * i / n), Math.round(12 + (b - 12) * i / n), 1, 1); } return; }
    blob(g, 8, 8, 7, 6.5, 3460 + v, LEAF, 1);
    if (SEASON === 1 && v) for (const [a, b] of [[4, 9], [10, 6], [7, 11]]) { R(g, '#3a1a2a', a, b, 2, 2); R(g, '#6a2a4a', a, b, 1, 1); }   // 夏天的桑葚
  });
  // 蠶架：竹架上幾層扁籮，籮裡白白的蠶與繭
  defObj(O.FSG_RACK, 16, 28, 1, 1, (g) => {
    shadow(g, 0, 26, 16); for (const x of [0, 14]) { R(g, OUT, x, 1, 2, 25); R(g, '#9aba6a', x, 2, 1, 23); }
    for (const y of [4, 12, 20]) { R(g, OUT, 1, y, 14, 4); R(g, '#c8b880', 2, y + 1, 12, 2); for (let i = 0; i < 5; i++) R(g, i % 2 ? '#f4f0e0' : '#e8e0c8', 3 + i * 2, y + 1, 2, 1); R(g, '#5a8a3a', 4, y + 2, 2, 1); R(g, '#5a8a3a', 10, y + 2, 2, 1); }
  });
  // 繅絲鍋：一口熱水鍋，鍋上架一個木輪，絲從鍋裡拉上輪
  defObj(O.FSG_REEL, 16, 26, 1, 2, (g, v, f) => {
    shadow(g, 1, 24, 14); R(g, OUT, 1, 14, 14, 10); R(g, '#8a6a4a', 2, 15, 12, 8); R(g, '#1a1410', 5, 19, 6, 4); R(g, '#e8672e', 6, 21, 4, 2);
    R(g, OUT, 0, 11, 16, 4); R(g, '#3a3632', 1, 12, 14, 2); R(g, '#e8e0c8', 3, 12, 6, 1);
    R(g, OUT, 7, 0, 9, 9); R(g, WOOD[2], 8, 1, 7, 7); R(g, '#1a1410', 10, 3, 3, 3); R(g, WOOD[3], 8 + f * 4, 1, 3, 1); R(g, '#f4f0e0', 6, 4, 1, 9);
    R(g, 'rgba(240,240,244,.5)', 3 + f, 9 - f, 2, 2);
  });
  // 桑葉（採集點）：一叢寬葉的嫩桑；採過只剩枝
  defObj(O.GN_FSGLEAF, 16, 18, 2, 1, (g, v) => {
    shadow(g, 2, 16, 12); R(g, OUT, 7, 9, 2, 8); R(g, WOOD[1], 7, 9, 1, 7);
    if (v) { for (const [a, b] of [[4, 6], [11, 5]]) R(g, WOOD[1], a, b, 4, 1); return; }
    for (const [a, b] of [[2, 5], [9, 3], [5, 0], [10, 9], [1, 10]]) { R(g, OUT, a, b, 6, 5); R(g, '#5a9a3a', a + 1, b + 1, 4, 3); R(g, '#8ac85a', a + 1, b + 1, 2, 1); R(g, '#3e7a2e', a + 3, b + 2, 1, 2); }
  });
  // 神木落枝（採集點）：地上一截帶葉的枝；撿過只剩幾片葉子
  defObj(O.GN_FSGTWIG, 16, 12, 2, 1, (g, v) => {
    if (v) { for (const [a, b] of [[4, 8], [10, 6]]) R(g, LEAF[2], a, b, 2, 1); return; }
    for (let i = 0; i < 13; i++) { const x = 1 + i, y = 8 - Math.round(i * .3); R(g, OUT, x, y - 1, 1, 4); R(g, BARK[3], x, y, 1, 2); }
    for (const [a, b] of [[4, 4], [8, 3], [12, 2]]) { R(g, LEAF[1], a, b, 3, 2); R(g, LEAF[3], a, b, 1, 1); }
  });
  // 拒馬：青龍軍的木拒馬，交叉的尖木，綁一面青旗
  defObj(O.FSG_BARRIER, 16, 24, 1, 2, (g, v, f) => {
    shadow(g, 0, 22, 16);
    for (const [ax, bx] of [[0, 14], [14, 0]]) for (let i = 0; i <= 14; i++) { const x = ax + (bx - ax) * i / 14, y = 8 + i; R(g, OUT, x | 0, y - 1, 3, 3); R(g, WOOD[2], (x | 0) + 1, y, 1, 1); }
    R(g, OUT, 0, 14, 16, 3); R(g, WOOD[1], 0, 15, 16, 1);
    R(g, OUT, 6, 0, 2, 12); R(g, OUT, 8, 1, 7, 6); R(g, '#2e7a78', 8, 2, 6 - f, 4); R(g, '#3e9a94', 8, 2, 2, 4);
  });
  // 樹洞裡：牆上一片刻字（各地來的人刻的名字）；洞口一片光
  defObj(O.FSG_CARVE, 16, 16, 2, 1, (g, v) => { R(g, BARK[1], 0, 0, 16, 16); for (let i = 0; i < 7; i++) { const x = 1 + ((i * 5 + v * 3) % 13), y = 1 + ((i * 7 + v) % 13); R(g, '#8a6a4a', x, y, 1, 2); R(g, '#8a6a4a', x + 1, y + 1, 1, 1); R(g, BARK[0], x + 2, y, 1, 2); } });
  defObj(O.FSG_OUT, 16, 16, 1, 1, (g) => { R(g, '#3a2a1a', 0, 0, 16, 16); R(g, '#e8d8a0', 3, 0, 10, 16); R(g, '#fff4c8', 5, 0, 6, 14); R(g, 'rgba(255,240,180,.4)', 1, 12, 14, 4); });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildFusangSprites(); }; }

/* ---------- 敵人（16×16，朝右）：犰狳（兔身鳥喙、鴟目蛇尾；1 是裝死）、獙獙（有翼的狐）、蠪蛭（九尾九首虎爪） ---------- */
const FSG_SPR = {
  qiu: [[
    '................', '................', '................', '.....ooo........', '....oEeo...oo...', '...obbbbo.oWWo..', '..obBbBbbbbWwyo.', '.obbbbbbbbbbbyyo',
    '.obBbBbBbbbbboo.', 'osobbbbbbbbbbo..', 'oso.obbbbbbbo...', '.ssoo.ooo.oo....', '..ss.ob..ob.....', '...s.oo..oo.....', '................', '................'], [
    '................', '................', '................', '................', '................', '.......ooo..oo..', '...ooooobbooWWo.', '.ooBbBbBbbbbWwyo',
    'osbbbbbbbbbbbbyo', 'osobBbBbBbbbboo.', '.ss.obbbbbbbo...', '..ssoob.oob.o...', '...s.oo..oo.....', '................', '................', '................']],
  bi: [[
    '................', '...ooo..........', '..oWWWo.........', '..oWWWWo...o.o..', '...oWWWo..oRoRo.', '....oooooorrrro.', '...........orero', '.oo.ooooooorrrno',
    'oRRoorrrrrrrrro.', '.oooorrrrrrrro..', '....orRooooorRo.', '....oro.....oro.', '....oo......oo..', '................', '................', '................'], [
    '................', '................', '................', '...........o.o..', '..........oRoRo.', '..ooooooo.orrrro', '.oWWWWWWWoorerro', 'oWWWWWWWoorrrrno',
    'oRRoooooorrrrro.', '.oooorrrrrrrro..', '....orRooooorRo.', '...oro......oro.', '...oo.......oo..', '................', '................', '................']],
  long: [[
    '.....o.o.o......', '....oeoeoeo.....', '...oeYeYeYeo....', 'oo.oyyyyyyyo....', 'oyoyyoyyoyyyoo..', '.oyyyyyyyyyyyyoo', 'oyoyyyyyyyyyyyyo', '.oyyyyyyyyyyyyyo',
    'oyoyyyykyykyyyyo', '.ooyyyyyyyyyyyo.', 'oyoyyyyyyyyyyyo.', '.o.oyooooooyo...', '...oyo.....oyo..', '..oowo.....owoo.', '..o.o.......o.o.', '................'], [
    '.....o.o.o......', '....oeoeoeo.....', '...oeYeYeYeo....', '.o.oyyyyyyyo....', 'oyoyyoyyoyyyoo..', 'oyoyyyyyyyyyyyoo', '.oyyyyyyyyyyyyyo', 'oyoyyyyyyyyyyyyo',
    '.oyyyyykyykyyyyo', 'oyoyyyyyyyyyyyo.', '.o.oyyyyyyyyyyo.', '...oyooooooyo...', '..oyo.......oyo.', '.oowo.......owoo', '.o.o.........o.o', '................']]
};
const FSG_PAL = {
  qiu: { o: OUT, b: '#a89070', B: '#c8b090', E: '#e8c040', e: '#1a1410', W: '#e8e0c8', w: '#c8c0a8', y: '#d8a030', s: '#6a7a5a' },
  bi: { o: OUT, r: '#d88a3a', R: '#f0b868', W: '#e8e4dc', e: '#1a1410', n: '#2a1a14' },
  long: { o: OUT, y: '#c89a3a', Y: '#f0d070', e: '#1a1410', k: '#3a2a1a', w: '#e8e0c8' }
};
const FSG_SPRC = {};
function fsgSprite(id, now) {
  const fs = FSG_SPR[id], f = fs.length > 1 ? ((now / 420) | 0) % fs.length : 0, key = id + f;
  if (!FSG_SPRC[key]) { const [c, g] = mkc(16, 16); PX(g, fs[f].map(r => r.slice(0, 16)), FSG_PAL[id], 0, 0); FSG_SPRC[key] = c; }
  return FSG_SPRC[key];
}
Object.assign(FOE_SPR, { fsg_qiuyu: { fsg: 'qiu' }, fsg_bibi: { fsg: 'bi' }, fsg_longzhi: { fsg: 'long' },
  fsg_hungry: { head: 'wild', hair: '#3a3028', skin: 2, body: 'rag', cloth: '#6a5a44', pants: '#3a3430', hand: 'club', build: 'thin' } });
{ const CS0 = charSprite; charSprite = function (look, back) { return look && look.fsg ? fsgSprite(look.fsg, performance.now()) : CS0(look, back); }; }

/* ---------- 物品圖示（16×16；字母照舊版 SHL_ICONS 的調色盤，另帶幾個自己的色） ---------- */
const FSG_ICON = {
  // 扶桑葉茶：一小包油紙，口上紮紅繩，露出幾片焙乾的扶桑葉
  fsg_tea: [['................', '.....kl..lk.....', '....kLlkklLk....', '.....kllllk.....', '......rRRr......', '.....nttttn.....', '....ntTtTttn....', '...ntTtttTttn...', '...nttTttttTn...', '...ntttTtTttn...', '...ntTtttttTn...', '...nttttTtttn...', '....ntttttttn...', '.....nnnnnnn....', '................', '................'], { T: '#e8d0a0' }],
  // 桑皮紙：一疊米黃的紙，最上頭一張透著纖維
  fsg_paper: [['................', '................', '...nnnnnnnnnn...', '..nWWWwWWWWWwn..', '..nWwWWWWwWWWn..', '..nWWWWwWWWwWn..', '..nwWWwWWWWWWn..', '..nWWWWWWwWWWn..', '..nWwWWWWWWwWn..', '..nWWWwWWWWWWn..', '..ntttttttttttn.', '..ntttttttttttn.', '...nnnnnnnnnnnn.', '................', '................', '................'], {}],
  // 生絲：一絞白亮的絲，繞成束、中間紮一道
  fsg_silk: [['................', '................', '....aaaaaaa.....', '...aWWWWWWWa....', '..aWW5WWW5WWa...', '..aW5WWW5WWWa...', '..aWWW5WWW5Wa...', '..aaarrrrraaa...', '..aW5WWW5WWWa...', '..aWWW5WWW5Wa...', '..aWW5WWWWWWa...', '...aWWWWWWWa....', '....aaaaaaa.....', '................', '................', '................'], {}],
  // 平安符：黃紙紅字，對折掛一條五色繩
  fsg_fu: [['......r.........', '.....rYr........', '......g.........', '......b.........', '...oooooooo.....', '...oYYYYYYo.....', '...oYrrrrYo.....', '...oYYrYYYo.....', '...oYrrrrYo.....', '...oYYrYYYo.....', '...oYrYrYYo.....', '...oYYrYYYo.....', '...oYrrrrYo.....', '...oYYYYYYo.....', '...oooooooo.....', '................'], {}],
  // 藥粥：一只粗碗，稠粥上幾片綠葉與紅棗
  fsg_zhou: [['................', '.....S..S.......', '......S..S......', '.....S..S.......', '...aaaaaaaaaa...', '..aWWWlWWrWWWa..', '..aWwWWWLWWwWa..', '..aaWrWWwWWlaa..', '...aAAAAAAAAa...', '...aA5A5A5AAa...', '....aAAAAAAa....', '.....aAAAAa.....', '......aaaa......', '................', '................', '................'], {}],
  // 願鈴：一只小銅鈴，鈴下垂一條寫了字的紅布
  fsg_bell: [['................', '.......o........', '......oyo.......', '......oyo.......', '.....oYYyo......', '....oYYyyyo.....', '....oYyyyyo.....', '...oYyyyyyyo....', '...ooooooooo....', '......oeo.......', '.......rr.......', '.......Rr.......', '.......rr.......', '.......Wr.......', '.......rr.......', '................'], {}],
  // 神木落枝：一截帶葉的深褐樹枝，皮上一道金紋
  fsg_twig: [['................', '..........kl....', '.........kLlk...', '....kl..kLlk....', '...kLlk.nbn.....', '....klknbn......', '......nbYn......', '.....nbYbn......', '....nbbYn.......', '...nbYbn........', '..nbbbn.........', '.nbYbn..........', '.nbbn...........', '..nn............', '................', '................'], {}],
  // 桑葉：一片寬大的心形葉，葉脈清楚
  fsg_leaf: [['................', '................', '.....kk..kk.....', '....kLlkklLk....', '...kLllkkllLk...', '...kLlllkllllk..', '...klLlLklLlLk..', '...kllllkllllk..', '....klLlkllLk...', '....kllLkLllk...', '.....kllkllk....', '......kllkk.....', '.......kk.......', '.......n........', '........n.......', '................'], {}]
};
for (const id in FSG_ICON) ICON_FIX[id] = () => fixPX(FSG_ICON[id][0], FSG_ICON[id][1]);

/* ---------- 畫面特效：神木的樹冠罩在上頭（人走到底下就淡）、秋天飄金葉、清早坡上的薄霧 ---------- */
const FSG_CROWN = { cx: 96, cy: 8, rx: 17, ry: 9 };   // 下緣停在樹幹腰上，樹根、樹洞露出來
const fsgUnderCrown = (x, y) => ((x + .5 - FSG_CROWN.cx) / FSG_CROWN.rx) ** 2 + ((y + .5 - FSG_CROWN.cy) / FSG_CROWN.ry) ** 2 < 1;
const FSG_CROWNC = {};
function fsgCrownCanvas() {
  if (FSG_CROWNC[SEASON]) return FSG_CROWNC[SEASON];
  const W = FSG_CROWN.rx * 2 * 16 / 2 + 8, H = FSG_CROWN.ry * 2 * 16 / 2 + 8, [c, g] = mkc(W, H), cx = W / 2, cy = H / 2, rx = W / 2 - 4, ry = H / 2 - 4;   // 半解析度畫，放大兩倍貼上（像素顆粒跟地圖一樣）
  const LV = [['#2e5a24', '#4a8a34', '#6aaa44', '#9ccc5a'], ['#163a1c', '#24562a', '#347a36', '#4e9a44'], ['#7a3a14', '#b0661e', '#d89a30', '#f0cc58'], null][SEASON];
  if (LV) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry, r = Math.sqrt(dx * dx + dy * dy) + (vnoise(x / 6, y / 6, 3470) - .5) * .3;
    if (r > 1) continue;
    const clump = vnoise(x / 5, y / 4, 3471), fine = vnoise(x / 1.6, y / 1.6, 3476), lit = -dx * .5 - dy * .6, v = clump * .7 + fine * .3 + lit * .45;   // 一團一團的葉簇，左上受光
    let q = r > .94 ? 0 : v > .78 ? 3 : v > .52 ? 2 : v > .3 ? 1 : 0;
    g.fillStyle = LV[q]; g.fillRect(x, y, 1, 1);
  }
  // 枝：從樹幹往外的幾條大枝（冬天只剩這些；有葉子時不畫，零星的枝段看起來像磚）
  const trunkX = cx, trunkY = H - 4;
  for (let i = 0; i < 11; i++) { const a = -Math.PI * (.12 + .76 * i / 10), len = (.75 + h2(i, 0, 3473) * .25), ex = cx + Math.cos(a) * rx * len, ey = cy + Math.sin(a) * ry * len * 1.3 + ry * .3;
    const n = 40; for (let s = 0; s <= n; s++) { const x = trunkX + (ex - trunkX) * s / n, y = trunkY + (ey - trunkY) * s / n - Math.sin(s / n * Math.PI) * 6; if (LV) continue; g.fillStyle = s < 14 ? '#3a2a1a' : '#5a4434'; g.fillRect(x | 0, y | 0, s < 14 ? 3 : 2, 2); } }
  // 布條與小鈴：滿樹都是，下緣最多
  for (let i = 0; i < 70; i++) { const x = (cx + (h2(i, 1, 3475) - .5) * 2 * rx * .85) | 0, y = (cy + ry * (.15 + h2(i, 2, 3475) * .7)) | 0, dx = (x - cx) / rx, dy = (y - cy) / ry;   // 布條與小鈴：掛在下半圈
    if (dx * dx + dy * dy > .8) continue;
    if (i % 5 === 0) { g.fillStyle = '#e8c040'; g.fillRect(x, y, 1, 1); g.fillStyle = '#8a6a20'; g.fillRect(x, y + 1, 1, 1); }
    else { g.fillStyle = '#3a2a1a'; g.fillRect(x, y, 1, 1); g.fillStyle = FSG_FIVE[i % 5]; g.fillRect(x, y + 1, 1, 2 + (i % 3)); } }
  return (FSG_CROWNC[SEASON] = c);
}
function fsgFx(now, x0, y0, x1, y1, na, post) {
  if (post) return;
  // 清早（4～7 點）坡上一層暖白的霧，往東南慢慢飄
  const h = (S.t / 60) % 24;
  if (h >= 4 && h < 8) { const a = (h < 6 ? (h - 4) / 2 : (8 - h) / 2) * .16; for (let i = 0; i < 14; i++) {
    const r = 70 + h2(i, 4, 3480) * 60, cx = ((h2(i, 1, 3480) * (MW * 16 + 400) + now * .004) % (MW * 16 + 400)) - 200 - camx, cy = h2(i, 3, 3480) * MH * 16 - camy;
    if (cx < -r * 2 || cx > VW + r * 2 || cy < -r || cy > VH + r) continue;
    vg.save(); vg.translate(cx, cy); vg.scale(2.2, .5); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(250,240,220,${a})`); gr.addColorStop(1, 'rgba(250,240,220,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore(); } }
  // 樹冠
  const C = fsgCrownCanvas(), sx = (FSG_CROWN.cx - FSG_CROWN.rx) * 16 - 8 - camx, sy = (FSG_CROWN.cy - FSG_CROWN.ry) * 16 - 8 - camy;
  if (sx < VW && sy < VH && sx + C.width * 2 > 0 && sy + C.height * 2 > 0) {
    const under = fsgUnderCrown(P.x, P.y), sway = Math.round(Math.sin(now / 2400) * 1);
    vg.save(); vg.imageSmoothingEnabled = false; vg.globalAlpha = under ? .24 : .94; vg.drawImage(C, sx + sway, sy, C.width * 2, C.height * 2); vg.restore();
  }
  // 秋天：金葉從樹冠飄下來，一路飄到坡下
  if (SEASON === 2) for (let i = 0; i < 40; i++) {
    const t = ((now / 9000 + h2(i, 1, 3481)) % 1), lx = (FSG_CROWN.cx - FSG_CROWN.rx + h2(i, 2, 3481) * FSG_CROWN.rx * 2) * 16 - t * 260 - camx + Math.sin(now / 700 + i) * 6, ly = (FSG_CROWN.cy + h2(i, 3, 3481) * 8) * 16 + t * 220 - camy;
    if (lx < -4 || lx > VW || ly < -4 || ly > VH) continue; R(vg, i % 3 ? '#e8b440' : '#c86a28', lx | 0, ly | 0, 2, 1 + ((now / 300 + i) | 0) % 2);
  }
}
