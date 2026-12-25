'use strict';
/* V2-9M 六鎮以外的地磚、街道與院子（第 48 批）：外區聚落一處一套地，六鎮補上市集地、院子、戲台、斷牆。只換畫法，GR、OB 一格都不動。
 * 畫地的程式還是 art_house2.js 的 yjFloor：這支給它外區的用料表（YM_T）、幾種新花樣，再包一層補它沒有的（木台、冬雪、檯邊）。
 * 用料表的欄位跟 YJ_T 一樣，多三樣：by 屋裡的地（照地的種類；0＝照房子的用途）、flat 整塊鋪到邊的（木台、石階、沒有建築表的屋子）、earth 土；rooms 是 [x0, y0, x1, y1, 花樣]。 */

/* ---------- 新花樣 ---------- */
// 整張轉九十度：橫的板變直的
function ymTurn(T) {
  const px = T.px.slice(), id = T.id.slice(); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { T.px[x * 128 + y] = px[y * 128 + x]; T.id[x * 128 + y] = id[y * 128 + x]; }
  [T.cx, T.cy] = [T.cy, T.cx]; return T;
}
// 碼頭的寬板：兩頭各兩顆釘、一兩筆木紋
const ymDeck = (c, sd) => yjTex(128, 128, shade(c[0], .56), (T) => yjRows(T, { hs: [8], mn: 34, va: 22, gap: 1, cs: c, sd, r: 0, more: (T, x, y, w, h, C, a, b) => {
  for (const e of [2, w - 3]) for (const j of [1, 5]) { yjDot(T, x + e, y + j, shade(C[0], .62)); yjDot(T, x + e, y + j - 1, C[2]); }
  const n = 8 + (a * 9 | 0), s = 6 + (b * (w - n - 12) | 0); yjBar(T, x + s, y + 2 + (a * 3 | 0), n, 1, C[0]); if (b > .5) yjBar(T, x + 8, y + 5, 6, 1, C[0]);
} }));
Object.assign(YJ_PAT, {
  deck: (c) => ymDeck(c, 9600),
  deckv: (c) => ymTurn(ymDeck(c, 9605)),
  // 貝殼：淡色的石板裡嵌著扇貝與珊瑚枝（c 的最後兩個）
  shell: (c) => { const n = c.length - 2, S1 = ramp(c[n]), S2 = ramp(c[n + 1]); return yjTex(128, 128, shade(c[0], .78), (T) => yjRows(T, { hs: [11, 9, 12, 10], mn: 12, va: 10, gap: 1, cs: c.slice(0, n), sd: 9620, r: 2, more: (T, x, y, w, h, C, a, b) => {
    const u = x + (w >> 1) - 2, v = y + (h >> 1) - 2;
    if (a < .1) { const n = [3, 5, 7, 7, 5, 1]; for (let j = 0; j < 6; j++) for (let i = 0; i < n[j]; i++) { const q = i - (n[j] >> 1); yjDot(T, u + 2 + q, v - 1 + j, j === 5 || Math.abs(q) === (n[j] >> 1) ? S1[1] : j && j < 4 && q % 2 === 0 ? S1[2] : S1[4]); } }
    else if (a < .22) { yjBar(T, u + 2, v, 1, 5, S2[2]); yjBar(T, u, v + 1, 1, 2, S2[2]); yjBar(T, u, v + 2, 3, 1, S2[2]); yjBar(T, u + 4, v, 1, 3, S2[3]); yjBar(T, u + 2, v + 3, 3, 1, S2[3]); }
    else if (b > .7) yjBar(T, x + 3, y + 2, 4, 1, C[2]); else if (b < .2) yjBar(T, x + w - 7, y + h - 3, 3, 1, C[0]);
  } })); },
  // 冰磚：大塊、圓角，一道斜斜的反光
  ice: (c) => yjTex(128, 128, shade(c[0], .8), (T) => yjRows(T, { hs: [11, 10, 12, 10], mn: 14, va: 9, gap: 1, cs: c, sd: 9630, r: 2, more: (T, x, y, w, h, C, a, b) => {
    yjBar(T, x + 2, y + 1, w - 5, 1, '#f2fafd'); if (a < .6) { const s = 3 + (b * (w - 9) | 0); for (let i = 0; i < h - 5; i++) { yjDot(T, x + s + h - 5 - i, y + 2 + i, '#e6f4fa'); if (b > .4) yjDot(T, x + s + h - 3 - i, y + 2 + i, C[2]); } }
  } })),
  // 獸皮：夯土上一張疊一張的毛皮，看得到四隻腳的形狀（c 的第一個是底下的土）
  hide: (c) => yjTex(128, 128, c[0], (T) => {
    for (let i = 0; i < 60; i++) yjBar(T, h2(i, 0, 9640) * 128 | 0, h2(i, 1, 9640) * 128 | 0, 3, 1, shade(c[0], i & 1 ? .9 : 1.08));
    for (let n = 0; n < 20; n++) {
      const a = n % 5, b = (n / 5) | 0, cx = (a + .5 + (b & 1) * .5) * 25.6 + h2(n, 2, 9641) * 6, cy = (b + .5) * 32 + h2(n, 3, 9641) * 6, z = h2(n, 4, 9641) < .5, C = ramp(c[1 + n % (c.length - 1)]);
      T.cx.push(cx); T.cy.push(cy); const L = z ? 17 : 13, M = z ? 12 : 15;
      const inn = (x, y) => (x / L) ** 2 + (y / M) ** 2 < 1 || [[-1, -1], [1, -1], [-1, 1], [1, 1]].some(([u, v]) => (x - u * L * .78) ** 2 + (y - v * M * .8) ** 2 < 16);
      for (let y = -20; y <= 20; y++) for (let x = -22; x <= 22; x++) { if (!inn(x, y)) continue; const e = !inn(x - 1, y) || !inn(x, y - 1) ? 4 : !inn(x + 1, y) || !inn(x, y + 1) ? 0 : (x / L) ** 2 + (y / M) ** 2 > .62 ? 3 : h2(x + n * 50, y >> 2, 9643) > .9 ? 1 : 2, q = yjAt(T, Math.round(cx) + x, Math.round(cy) + y); T.px[q] = yjC(C[e]); T.id[q] = n + 1; }
    }
  }),
  // 銅板：大小兩種，四角鉚釘，一道擦亮的光；c 的最後一個是銅綠
  plate: (c) => { const G1 = c[c.length - 1]; return yjTex(128, 128, shade(c[0], .6), (T) => yjRows(T, { hs: [16], mn: 16, va: 14, gap: 1, cs: c.slice(0, -1), sd: 9650, r: 1, more: (T, x, y, w, h, C, a, b) => {
    for (const i of [2, w - 4]) for (const j of [2, h - 4]) { yjBar(T, x + i, y + j, 2, 2, shade(C[0], .78)); yjDot(T, x + i, y + j, '#fff0c4'); }
    for (let i = 0; i < 6; i++) yjBar(T, x + 6 + i, y + 9 - i, 2, 1, C[2]); if (a < .22) { yjBar(T, x + 6, y + h - 5, 6, 2, G1); yjBar(T, x + 7, y + h - 6, 3, 1, ramp(G1)[3]); }
  } })); },
  // 長青苔的石板：縫是綠的，石角上趴著一小團苔
  mossy: (c) => { const g = c[c.length - 1], M = ramp(g); return yjTex(128, 128, M[1], (T) => yjRows(T, { hs: [9, 11, 8, 10, 12], mn: 13, va: 11, gap: 1, cs: c.slice(0, -1), sd: 9660, r: 2, more: (T, x, y, w, h, C, a, b) => {
    if (a < .3) { const e = b > .5 ? x + w - 5 : x; yjBar(T, e, y + h - 3, 5, 3, M[2]); yjBar(T, e + 1, y + h - 4, 3, 1, M[3]); yjBar(T, e + 1, y + h - 3, 2, 1, M[3]); } else if (b > .65) yjBar(T, x + 3, y + 2, 4, 1, C[2]); else if (b < .25) yjBar(T, x + 4, y + h - 3, 3, 1, C[0]);
  } })); },
  // 石階：一階 8 高，前緣亮、下面一道影
  step: (c) => yjTex(128, 128, shade(c[0], .68), (T) => yjRows(T, { hs: [8], mn: 22, va: 16, gap: 0, cs: c, sd: 9670, r: 0, more: (T, x, y, w, h, C) => { yjBar(T, x, y, w, 2, ramp(C[1])[4]); yjBar(T, x, y + 5, w, 1, C[0]); yjBar(T, x, y + 6, w, 2, shade(C[0], .76)); yjBar(T, x + w - 1, y, 1, 6, shade(C[0], .84)); } })),
  // 踏腳石：一塊一塊分開，中間露出底下的地
  stones: (c) => Object.assign(yjTex(128, 128, c[0], (T) => yjRows(T, { hs: [12, 11, 13, 11], mn: 14, va: 8, gap: 4, cs: c, sd: 9680, r: 3, more: (T, x, y, w, h, C, a, b) => { yjBar(T, x + 3, y + 1, Math.max(1, w - 7), 1, C[2]); if (a < .4) yjBar(T, x + 3, y + 3 + (b * 2 | 0), w - 6, 1, C[0]); } })), { open: 1 }),
  // 雪上的墊板：一條一條橫著，中間露出踩實的雪
  duck: (c) => Object.assign(yjTex(128, 128, c[0], (T) => yjRows(T, { hs: [7], mn: 24, va: 14, gap: 2, cs: c, sd: 9690, r: 1, more: (T, x, y, w, h, C, a, b) => { for (const e of [2, w - 3]) yjDot(T, x + e, y + 2, shade(C[0], .66)); yjBar(T, x + 6 + (a * 6 | 0), y + 2, 8, 1, C[0]); if (b > .55) yjBar(T, x + (b > .8 ? w - 9 : 4), y, 5, 2, '#eef5fa'); } })), { open: 1 }),
  // 細磁磚：對得整整齊齊，偶爾一塊帶一點顏色（c 的最後一個）
  neat: (c) => yjTex(128, 128, shade(c[0], .88), (T) => { for (let b = 0; b < 16; b++) for (let a = 0; a < 16; a++) { const q = h2(a, b, 9700); yjBlk(T, a * 8, b * 8, 7, 7, yj3(q > .93 ? c[c.length - 1] : c[(q * (c.length - 1)) | 0]), 1); } }),
  // 大方石：一塊佔一格，對得一絲不差，角上嵌一顆小方石
  plaza: (c) => yjTex(128, 128, shade(c[0], .84), (T) => { for (let b = 0; b < 8; b++) for (let a = 0; a < 8; a++) { const q = h2(a, b, 9710), C = yj3(c[(q * (c.length - 1)) | 0]), x = a * 16, y = b * 16; yjBlk(T, x, y, 15, 15, C, 2); if (q > .55) yjBar(T, x + 4, y + 2, 5, 1, C[2]); if (h2(a, b, 9711) < .3) yjBar(T, x + 6, y + 11, 4, 1, C[0]); } for (let b = 0; b < 8; b += 2) for (let a = 0; a < 8; a += 2) yjBlk(T, a * 16 - 3, b * 16 - 3, 5, 5, yj3(c[c.length - 1]), 1); }),
  // 耙過的細砂：一道道波紋（波長 128 的約數，四邊接得上）
  // 一段一段的：有的地方被踩平了，還有散落的砂粒
  rake: (c) => yjTex(128, 128, c[0], (T) => { for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const w = y + Math.round(Math.sin(x * Math.PI / 32) * 1.6 + Math.sin((x + (y >> 5) * 40) * Math.PI / 64) * 1.4), m = ((w % 8) + 8) % 8; T.px[y * 128 + x] = yjC(m < 2 && h2((x + (w >> 3) * 5) >> 4 & 7, w >> 3 & 15, 9771) > .2 ? c[m + 1] : h2(x, y, 9772) > .985 ? c[1 + (x & 1)] : c[0]); } })
});

/* ---------- 外區的用料 ---------- */
const YM_T = {
  // 招搖：貝殼沙色的石街嵌珊瑚，屋裡沙金與海藍
  zhaoyao: { by: { ZY_FLOOR: 0 }, step: '#d8cdb4',
    fl: { house: ['plank', ['#cfae82', '#c4a276', '#d9ba90']], shop: ['herring', ['#e0c49c', '#d6b88e', '#e8d0ac']], room: ['mat', ['#dccb92', '#4a7a9a']], store: ['deck', ['#bc9668', '#b08a5c', '#c8a274']], forge: ['sbrick', ['#c8beaa', '#bcb29e']], cook: ['sbrick', ['#d8ccb6', '#e0b0a0', '#ccc0aa']], hall: ['slab', ['#d4cab4', '#c8bea8', '#dcd4c0']],
      zy_starb: ['tile', ['#e6d8b8', '#7aa8b8', '#f6eed4', '#f0a088']], zy_taxb: ['basket', ['#d8c09a', '#ccb48e', '#e0caa6']], zy_postb: ['plank', ['#c89c6a', '#bc905e', '#d2a876']], zy_wineb: ['basket', ['#dcb084', '#d0a478', '#e4bc92']] },
    pave: { ZY_STEP: ['shell', ['#d6ccb6', '#ccc2ac', '#dfd6c2', '#e4d2bc', '#f0b4a4', '#ee9c8c']] }, flat: { ZY_PLANK: ['deckv', ['#c0925e', '#b48654', '#cc9e6a']] }, earth: { ZY_YARD: ['#97805a', '#a68e68', '#b49c74', '#c2ac86'] },
  },
  // 三身：白石城，對得整整齊齊；碼頭是泡過水的灰棧板，外村是夯土
  sanshen: { by: { SS3_TILE: ['neat', ['#f2f5f2', '#eaf0ec', '#e4ede8', '#a8d8cc']], SS3_WORK: ['sbrick', ['#a4aeb2', '#98a4a8', '#aeb8ba']], SS3_STONE: ['slab', ['#dfe2dc', '#d4d8d2', '#e8eae4']], SS3_DIRT: ['earth', ['#827a6c', '#92897a', '#a29888', '#b2a898']] }, step: '#dde2de',
    fl: { house: ['plank', ['#c8b498', '#bca88c', '#d2c0a6']], shop: ['plank', ['#ccb48e', '#c0a882', '#d6c09c']], room: ['mat', ['#d8d4a8', '#6aa498']], cook: ['sbrick', ['#d0dad6', '#c4d0cc', '#dce4e0']], hall: ['slab', ['#dfe2dc', '#d4d8d2', '#e8eae4']] },
    flat: { SS3_STONE: ['plaza', ['#eeefe8', '#e6e8e0', '#f3f3ed', '#a4d0c6']], SS3_PLANK: ['deck', ['#8e9a98', '#82908e', '#9aa6a2', '#96988a']] }, pave: { SS3_WARM: ['mossy', ['#cca878', '#c09c6c', '#d6b486', '#b8906a', '#7c9c58']] }, earth: { SS3_DIRT: ['#827a6c', '#92897a', '#a29888', '#b2a898'] } },
  // 炎州：黑曜石的街摻紅岩，屋裡暖紅的石板；祝火大殿是黑金花磚
  yanzhou: { by: {}, step: '#8c7674',
    fl: { house: ['slab', ['#a8786a', '#9c6e60', '#b48476']], shop: ['slab', ['#b07a62', '#a47058', '#bc866e']], room: ['mat', ['#d4b47c', '#8a3a34']], store: ['slab', ['#94807c', '#887470', '#a08c86']], forge: ['basket', ['#b86e50', '#ac6448', '#9a8480']], cook: ['sbrick', ['#a4867c', '#98786e', '#b0948a']], hall: ['slab', ['#94807c', '#887470', '#a08c86']],
      yzu_hall: ['tile', ['#7c686c', '#5a464e', '#e8a040', '#fce08a']], yzu_inn: ['herring', ['#b87c60', '#ac7056', '#c4886c']], yzu_waterb: ['basket', ['#9a8c94', '#8e8088', '#a6989e']], yzu_camp: ['earth', ['#7c5a4a', '#8c6854', '#9a7660', '#aa866e']] },
    pave: { YZU_FLAG: ['flag', ['#6c5c66', '#61525c', '#776670', '#a85c44']] }, flat: { YZU_STEP: ['step', ['#7c6a72', '#72606a', '#867480']] },
    medal: { at: [68, 34.7], r: 46, c: ['#b85a3e', '#8a5450', '#5a4a54', '#e09a5c'], n: 8, k: 'flame' } },
  // 寒淵：村裡的街是冰磚，屋裡夯土鋪獸皮
  hanyuan: { by: { HYN_FLOOR: 0 }, step: '#b4c8d4',
    fl: { house: ['hide', ['#8c7462', '#a8886a', '#8c705c', '#c4aa88', '#b09a8a']], shop: ['hide', ['#8c7462', '#a08474', '#c0a88c', '#8a7468', '#b49478']], room: ['hide', ['#8c7462', '#c4aa88', '#a8886a', '#d8c8b0']], store: ['rough', ['#94806e', '#887464']], forge: ['sbrick', ['#8e9ca8', '#8290a0']], cook: ['sbrick', ['#9aa8b2', '#8c9ca8', '#a8b4bc']], hall: ['ice', ['#a8c4d4', '#9cbaca', '#b4ceda']],
      hyn_b_star: ['ice', ['#a4bccc', '#98b2c4', '#b0c6d4']], hyn_b_trade: ['rough', ['#a08c78', '#94806c']], hyn_b_oil: ['sbrick', ['#9098a4', '#848e9c', '#9ca4ae']] },
    pave: { HYN_PACK: ['ice', ['#a6c2d2', '#9ab8ca', '#b2ccda'], [0, 44, 67, 66]] }, earth: { HYN_SOIL: ['#5a606a', '#686e78', '#767c86', '#8a909a'] } },
  // 三危：風化的赭灰石板，街是一塊塊踏腳石
  sanwei: { by: { SW3_FLOOR: 0 }, step: '#b4aca4',
    fl: { house: ['slab', ['#a49888', '#988c7e', '#b0a494']], shop: ['slab', ['#a0968c', '#948a80', '#aca298']], room: ['mat', ['#c4b890', '#5a5e78']], cook: ['sbrick', ['#a8a098', '#9c948c', '#b4aca4']], hall: ['slab', ['#8e8c98', '#82808e', '#9a98a2']],
      sw3_roost: ['rough', ['#8e8288', '#82767e']], sw3_arch: ['basket', ['#8c8a98', '#807e8e', '#9896a2']], sw3_cell: ['mat', ['#c4b890', '#5a5e78']], sw3_dorm: ['plank', ['#a08a78', '#947e6c', '#ac9684']], sw3_teah: ['mat', ['#d0c494', '#7a6a8a']] },
    flat: { SW3_FLOOR: ['slab', ['#8e8c98', '#82808e', '#9a98a2']], SW3_BRIDGE: ['deck', ['#a07c58', '#94704e', '#ac8862']] }, pave: { SW3_PATH: ['stones', ['#b8a894', '#ac9c8a', '#c4b4a0', '#a8a4a8'], [18, 47, 66, 62]] } },
  // 青丘：長青苔的青石街，屋裡是楓木、花磚與竹
  qingqiu: { by: {}, step: '#a4b2ae',
    fl: { house: ['bamboo', ['#cdb37c', '#c2a872', '#d7bf8a']], shop: ['plank', ['#b87a54', '#ac704c', '#c48660']], room: ['mat', ['#d0c88c', '#b8543c']], cook: ['sbrick', ['#a8b0a8', '#b88a74', '#9ca49e']], hall: ['slab', ['#9aaaa4', '#8e9e98', '#a6b4ae']],
      qq2_jadeb: ['tile', ['#c8d4c4', '#88b0a0', '#eef6e6', '#f0c060']], qq2_wineb: ['basket', ['#c08a62', '#b47e58', '#cc966e']], qq2_pawnb: ['herring', ['#b07c60', '#a47056', '#bc886c']] },
    pave: { QK_SLATE: ['mossy', ['#8ba09e', '#7f9492', '#97aba6', '#879a90', '#789a54']] },
    medal: { at: [52.5, 30.5], r: 44, c: ['#c8684a', '#a4bcae', '#e4d8b4', '#f6e6b8'], n: 9, k: 'lotus' } },
  // 扶桑：祭壇與屋裡是暖木棧板，街是白沙土
  fusang: { by: {}, step: '#c8b898', fl: { house: ['plank', ['#b08656', '#a47c4e', '#bc9262']], hall: ['slab', ['#c0b49c', '#b4a890']] },
    flat: { FSG_FLOOR: ['deck', ['#b08656', '#a47c4e', '#bc9262']] }, earth: { FSG_DIRT: ['#bca474', '#ccb686', '#d8c496', '#e4d2a8'], FSG_STRAW: ['#b09858', '#bea868', '#cab678', '#d8c690'] } },
  // 廢廟群：長滿青苔的舊石板；村屋鋪竹排，院子是夯土
  miaoqun: { by: {}, step: '#a8aca0', fl: { house: ['bamboo', ['#c8b078', '#bca66e', '#d2bc86']], hall: ['slab', ['#a4a89c', '#989c90']] },
    pave: { DSFLAG: ['mossy', ['#a0a698', '#949a8c', '#acb0a2', '#a89c8a', '#6e9a50']] }, flat: { WOOD: ['bamboo', ['#c8b078', '#bca66e', '#d2bc86']], DSSTEP: ['step', ['#a8ac9e', '#9ca092', '#b2b6a8']] } },
  // 單狐：雪街上鋪墊板，屋裡是淡色松木
  danhu: { by: {}, step: '#a8b4be',
    fl: { house: ['rough', ['#b8946c', '#ac8860']], shop: ['plank', ['#c49e74', '#b89268', '#d0aa80']], room: ['mat', ['#d0c090', '#4a6a8a']], store: ['rough', ['#a88a6a', '#9c7e5e']], cook: ['sbrick', ['#a4b0ba', '#98a4b0', '#b0bac2']], hall: ['slab', ['#a4b0bc', '#98a4b2']],
      dh_fur: ['hide', ['#8c7462', '#b08c68', '#947458', '#ccb08c', '#a89484']], dh_fish: ['ice', ['#a8bcc8', '#9cb2c0', '#b4c6d0']], dh_yi: ['deck', ['#b08a62', '#a47e58', '#bc966e']] },
    pave: { DH_PACK: ['duck', ['#a88a6e', '#9c7e64', '#b4967a'], [8, 40, 111, 79]] }, earth: { DH_SOIL: ['#5e5a62', '#6e6a70', '#7c787c', '#8e8a8c'] } },
  // 黑水渡：黑木棧板釘油布；水牢與廟是青黑的石板
  heishui: { by: { BOARD: 0 }, step: '#7c8a88', fl: { house: ['plank', ['#8a6a50', '#7e6048', '#96765a']], hall: ['slab', ['#84908e', '#788684']] },
    flat: { BOARD: ['deckv', ['#6e5846', '#64503f', '#79624e']], WOOD: ['plank', ['#8a6a50', '#7e6048', '#96765a']], STONE: ['slab', ['#84908e', '#788684', '#909c98', '#7c8490']] } },
  // 甘淵：崖上的礁石鋪街，嵌暖金的石頭；大殿是日輪花磚
  ganyuan: { by: { GY2_PAVE: 0 }, step: '#dccfae',
    fl: { house: ['plank', ['#c89c62', '#bc9058', '#d2a870']], shop: ['plank', ['#cca068', '#c0945c', '#d6ac76']], room: ['mat', ['#dccb8a', '#c07a34']], store: ['rough', ['#b88e5c', '#ac8252']], cook: ['sbrick', ['#d4c6a6', '#c8ba9a']], hall: ['slab', ['#e0d6ba', '#d4caae']],
      gy2_hall: ['tile', ['#ece0c2', '#dfb878', '#fff6d8', '#d8603c']], gy2_shrineb: ['tile', ['#ece0c2', '#d8b878', '#fff4d0', '#e08040']], gy2_bowb: ['herring', ['#d0a470', '#c49864', '#dab07e']], gy2_innb: ['basket', ['#cea26c', '#c29660', '#d8ae7a']] },
    pave: { GY2_PAVE: ['flag', ['#e2d8be', '#d8ceb2', '#eae2cb', '#e4cc9c']] }, flat: { GY2_STEP: ['step', ['#d8cba8', '#cec09c', '#e0d4b4']] } },
  // 奇肱：石街釘銅釘，廣場一圈圈銅板，工坊鋪銅板
  qigong: { by: {}, step: '#c4bca8',
    fl: { house: ['plank', ['#b88e60', '#ac8256', '#c49a6c']], shop: ['plank', ['#bc9062', '#b08456', '#c89c6e']], room: ['mat', ['#d4c48a', '#4a7a6a']], cook: ['sbrick', ['#c0b6a4', '#b4aa98', '#ccc2b0']], hall: ['slab', ['#c0b8a4', '#b4ac98']],
      qg_work: ['plate', ['#cc905a', '#c0844e', '#d69c66', '#7cb49c']], qg_partsb: ['plate', ['#bca078', '#b0946c', '#c8ac84', '#7cb49c']], qg_birdb: ['tile', ['#d4c4a0', '#7cae9c', '#f0e6c4', '#d8823c']], qg_food: ['sbrick', ['#d0b48c', '#c4a880', '#dac098']] },
    pave: { QG_SLATE: ['flag', ['#c0bbaa', '#b5b09f', '#cac5b5', '#ccb090']] }, flat: { QG_PLANK: ['deck', ['#c09a68', '#b48e5c', '#cca674']], QG_COPPER: ['plate', ['#cc905a', '#c0844e', '#d69c66', '#7cb49c']], QG_RUNWAY: ['slab', ['#d0c8b0', '#c6bea6', '#d8d0ba']] } },
  // 崑崙：碎了的白玉磚；大營踩實的土，帳裡鋪皮
  kunlun: { by: {}, step: '#c8ccbc', fl: { house: ['plank', ['#a88a68', '#9c7e5c']], hall: ['slab', ['#d8dece', '#ccd2c2']] },
    pave: { KLJADE: ['flag', ['#dbe2d2', '#cfd8c8', '#e6ebdf', '#b4d0bc']] }, earth: { KLCAMP: ['#7a6248', '#8a7054', '#987e60', '#a88e70'] },
    rooms: [[68, 22, 73, 25, ['hide', ['#8c7462', '#a8886a', '#c4aa88', '#8c705c', '#b86a54']]], [76, 22, 81, 25, ['hide', ['#8c7462', '#a8886a', '#c4aa88', '#8c705c', '#b86a54']]], [84, 22, 88, 27, ['rough', ['#a48462', '#987856']]], [71, 46, 85, 54, ['slab', ['#a89c8c', '#9c9080', '#b4a898']]]] }
};
for (const m in YM_T) { const T = YM_T[m]; T.kind = () => 'shop'; T.fl.shop = T.fl.shop || T.fl.house; T.fl.store = T.fl.store || T.fl.shop; T.fl.forge = T.fl.forge || T.fl.cook || T.fl.hall; T.fl.cook = T.fl.cook || T.fl.hall; T.fl.room = T.fl.room || T.fl.house; T.pave = T.pave || {}; T.soil = {}; }

/* ---------- 六鎮補上的 ---------- */
// 市集地用淡一點、花紋小的磚，讓攤子跳出來
Object.assign(YJ_T.zhendong.pave, { XD_DN: ['basket', ['#aab8b0', '#9fada5', '#b4c0b8']] });
Object.assign(YJ_T.zhennan.pave, { XD_NS: ['herring', ['#cc8a68', '#c28060', '#d49674']] });
YJ_T.zhendong.flat = { ZD_YARD: ['rake', ['#dcd4b8', '#c4ba9a', '#ece6ce']] };
YJ_T.zhennan.flat = { ZN2_STAGE: ['plank', ['#b04a36', '#a44230', '#bc5640']] }; YJ_T.zhennan.earth = { ZN2_YARD: ['#9c5638', '#ac6442', '#ba7250', '#ca8662'] };
YJ_T.zhenbei.flat = { ZB_PLAT: ['slab', ['#7e889c', '#747e94', '#8892a4']], ZB_PLANK: ['deck', ['#94806e', '#887464', '#a08c78']] }; YJ_T.zhenbei.earth = { ZB_YARD: ['#a8b6c6', '#bac6d4', '#cad4de', '#dce4ec'] };
// 院子、草棚地跟外面的交界一起畫圓（art_ground2.js）
['ZB_YARD', 'ZN2_YARD', 'FSG_STRAW', 'KLCAMP', 'KLSCREE KLCRACK KLPATH KLDEEP KLTRACK'].forEach((r, i) => dcIds(r).forEach((t) => DC_NAT.set(t, 90 + i)));

/* ---------- 接到 yjFloor ---------- */
// 露出底下的地的花樣
const YM_OPEN = new Set(['stones', 'duck']);
const ymHere = () => YM_T[CUR_MAP], ymIds = (o) => new Map(Object.keys(o || {}).map((n) => [G[n], o[n]])), ymAny = { has: () => true };
{ const R0 = yjRooms; yjRooms = function (plan, T, set) {
  const by = ymIds(T && T.by); for (const t of by.keys()) set.add(t); R0(plan, T, set); if (!T) return;
  const spec = (s) => (s[0] === 'earth' ? { earth: yjPal(s[1]) } : { t: yjPat(s[0], s[1]) }), cook = yjPat(...T.fl.cook), flat = ymIds(T.flat), bs = ymIds(T.by); for (const [t, s] of by) bs.set(t, spec(s || T.fl.shop)); for (const [t, s] of flat) flat.set(t, spec(s));
  for (let k = 0; k < MW * MH; k++) {
    // 屋裡：指定了花樣的地、宅子的地；灶邊那一圈照舊
    if (BIN[k] >= 0) { if (plan[k] && by.has(GR[k]) && plan[k].t !== cook && (by.get(GR[k]) || /^home_/.test(BLD[BIN[k]].id))) plan[k] = bs.get(GR[k]); }
    else if (flat.has(GR[k])) plan[k] = flat.get(GR[k]);
  }
  for (const [x0, y0, x1, y1, s] of T.rooms || []) { const q = spec(s); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!isWallObj(OB[K(x, y)])) plan[K(x, y)] = q; }
}; }
{ const M0 = yjSoilMap; yjSoilMap = function (T) { const L = M0(T); for (const [t, p] of ymIds(T && T.earth)) L.set(t, { old: ymAny, pal: yjPal(p) }); return L; }; }
{ const F0 = yjFloorTop; yjFloorTop = function (g, T) { if (T && (T.flat || T.by)) ymTop(g, T); return F0.call(this, g, T); }; }
// 鋪了磚的雪路、鳥道在圓邊那一步當成人造的地，磚才不會被切成波浪
{ const D0 = dcGround; dcGround = function () {
  const T = ymHere(), put = []; if (T) for (const [t, s] of ymIds(T.pave)) if (DC_NAT.has(t)) for (let k = 0; k < MW * MH; k++) if (GR[k] === t && ymIn(s, k)) put.push([k, t]);
  for (const [k] of put) GR[k] = G.STONE; try { return D0.apply(this, arguments); } finally { for (const [k, t] of put) GR[k] = t; }
}; }
// 只在村裡鋪的（第三欄是範圍）
function ymIn(s, k) { const r = s[2], x = k % MW, y = (k / MW) | 0; return !r || (x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]); }

// 等一下整格都會蓋掉的地（八個鄰格也是），各圖逐像素的畫法就不用畫：先當成石板，畫完換回來（render.js 只重畫一塊時也這樣做）
// raw 是沒省的那一支，tests/house3.js 拿來比對兩邊畫出來一樣
for (const m of Object.keys(YM_T).concat(Object.keys(YJ_T))) { const M0 = MAPS[m].ground; if (M0) (MAPS[m].ground = function () {
  const T = ymHere() || yjTown(), full = [T.pave, T.flat, T.by, T.earth].map(ymIds), old = GR.slice(), cov = new Uint8Array(MW * MH); if (yjTown()) full[2] = new Set([G.ZB_FLOOR, G.ZD_FLOOR, G.ZN2_FLOOR]);
  // 1＝會整格蓋掉；2＝在牆底下，看不到
  for (let k = 0; k < MW * MH; k++) { const t = GR[k], o = OB[k], s = full[0].get(t); cov[k] = isWallObj(o) && o !== O.WALL_R ? 2 : BIN[k] >= 0 ? (full[2].has(t) ? 1 : 0) : full[1].has(t) || full[3].has(t) || (s && !YM_OPEN.has(s[0]) && ymIn(s, k)) ? 1 : 0; }
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { const k = y * MW + x; if (cov[k] === 1 && cov[k - 1] && cov[k + 1] && cov[k - MW] && cov[k + MW] && cov[k - MW - 1] && cov[k - MW + 1] && cov[k + MW - 1] && cov[k + MW + 1]) GR[k] = G.STONE; }
  try { return M0.apply(this, arguments); } finally { GR.set(old); }
}).raw = M0; }

// 崑崙巡行路線：離路線遠的整格不用一個像素一個像素量（那邊只問「近不近 1.1 格」，99 就是遠）
{ const D0 = klRouteD; let far = null; klRouteD = function (X, Y) {
  if (!far) { far = new Uint8Array(MW * MH); for (let k = 0; k < MW * MH; k++) far[k] = D0(k % MW + .5, ((k / MW) | 0) + .5) > 2.2 ? 1 : 0; }
  return X >= 0 && Y >= 0 && X < MW && Y < MH && far[(Y | 0) * MW + (X | 0)] ? 99 : D0(X, Y);
}; }
// 這些地在外區由各圖自己逐像素整格蓋過去（草是 groundPass 蓋），先畫的那一格底色看不到，不用畫
{ const D0 = drawGround, own = new Set(Object.keys(G).filter((n) => /^((ZY|SS3|YZU|HYN|SW3|QK|FSG|DH|GY2|QG)_|KL)|^(DEEP|SHALLOW|BOARD|MUD|D?GRASS)$/.test(n)).map((n) => G[n]));
  drawGround = function (g, t) { if (!own.has(t) || !ymHere()) return D0.apply(this, arguments); }; drawGround.raw = D0; }
// 沒有草、土路、沙、水的圖，那一步一個像素也不會改：不讀整張圖
{ const G0 = groundPass, any = new Set([G.GRASS, G.DGRASS, G.PATH, G.SAND, G.WATER]); groundPass = function () { if (GR.some((t) => any.has(t))) return G0.apply(this, arguments); }; }
/* ---------- 地上那一層：木台的邊、擂台的金線、銅廣場的圈、冬天的薄雪 ---------- */
function ymTop(g, T) {
  const W = MW * 16, flat = ymIds(T.flat), pave = ymIds(T.pave), soil = new Set(ymIds(T.earth).keys()), hard = (k) => flat.has(GR[k]) || pave.has(GR[k]);
  const snow = SEASON === 3 && MAPS[CUR_MAP].region !== 'nanshan' && !yjTown();
  // 沒有建築表的屋子裡不積雪：帳篷，還有三面以上八格內就碰到牆的木地板
  const roofed = (x, y, s) => (T.rooms || []).some((r) => x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3]) || (s && /^(deck|plank|bamboo)/.test(s[0]) && DIRS.filter(([a, b]) => { for (let i = 1; i < 9; i++) if (inb(x + a * i, y + b * i) && isWallObj(OB[K(x + a * i, y + b * i)])) return true; return false; }).length > 2);
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = K(tx, ty), t = GR[k], s = flat.get(t); if (BIN[k] >= 0 || (!s && !(snow && (pave.has(t) || soil.has(t))))) continue; const px = tx * 16, py = ty * 16;
    const open = (a, b) => { if (!inb(tx + a, ty + b)) return false; const n = k + a + b * MW; return GR[n] !== t && BIN[n] < 0 && !isWallObj(OB[n]) && !isWallObj(OB[k]); };
    if (t === G.QG_COPPER) ymRings(g, px, py, tx, ty);
    if (t === G.QG_RUNWAY && ty === 12) { R(g, '#fbf4dc', px + (tx & 1 ? 0 : 2), py + 7, tx & 1 ? 6 : 14, 2); R(g, '#b0a68c', px + (tx & 1 ? 0 : 2), py + 9, tx & 1 ? 6 : 14, 1); }
    if (t === G.ZN2_STAGE) {   // 擂台：黑漆框、金線、四角銅釘
      const n = open(0, -1), e = open(1, 0), o = open(0, 1), w = open(-1, 0);
      if (n) { R(g, '#4a201c', px, py, 16, 2); R(g, '#f4cc66', px, py + 2, 16, 2); R(g, '#c08a34', px, py + 4, 16, 1); } if (w) { R(g, '#4a201c', px, py, 2, 16); R(g, '#f4cc66', px + 2, py, 2, 16); R(g, '#c08a34', px + 4, py + (n ? 4 : 0), 1, 16 - (n ? 4 : 0)); } if (e) { R(g, '#c08a34', px + 11, py + (n ? 4 : 0), 1, 16 - (n ? 4 : 0)); R(g, '#f4cc66', px + 12, py, 2, 16); R(g, '#4a201c', px + 14, py, 2, 16); }
      if (o) { R(g, '#c08a34', px + (w ? 4 : 0), py + 8, 16 - (w ? 4 : 0) - (e ? 4 : 0), 1); R(g, '#f4cc66', px + (w ? 2 : 0), py + 9, 16 - (w ? 2 : 0) - (e ? 2 : 0), 2); R(g, '#7a2e26', px, py + 11, 16, 4); R(g, '#4a201c', px, py + 15, 16, 1); for (const a of [3, 11]) { R(g, '#f4cc66', px + a, py + 12, 2, 2); R(g, '#fff0b4', px + a, py + 12, 1, 1); } }
      if (n && w) R(g, '#fff0b4', px + 2, py + 2, 2, 2); if (n && e) R(g, '#fff0b4', px + 12, py + 2, 2, 2);
    } else if (s && /^deck/.test(s[0])) {   // 木台：一圈壓邊的橫木，南邊看得到側面與樁
      const C = ramp(s[1][0]);
      if (open(-1, 0)) { R(g, C[1], px, py, 3, 16); R(g, C[3], px, py, 2, 16); R(g, C[0], px + 3, py, 1, 16); } if (open(1, 0)) { R(g, C[3], px + 13, py, 2, 16); R(g, C[0], px + 12, py, 1, 16); R(g, C[0], px + 15, py, 1, 16); }
      if (open(0, -1)) { R(g, C[3], px, py, 16, 2); R(g, C[4], px, py, 16, 1); R(g, C[0], px, py + 2, 16, 1); }
      if (open(0, 1)) { R(g, C[4], px, py + 10, 16, 1); R(g, C[3], px, py + 11, 16, 1); R(g, C[1], px, py + 12, 16, 3); R(g, C[0], px, py + 15, 16, 1); if (tx % 2 === 0) { R(g, C[0], px + 5, py + 10, 6, 6); R(g, C[2], px + 6, py + 10, 4, 5); R(g, C[4], px + 6, py + 10, 4, 1); } }
    } else if (s && s[0] === 'step') { if (open(-1, 0) && !hard(k - 1)) { R(g, ramp(s[1][0])[3], px, py, 3, 16); R(g, ramp(s[1][0])[1], px + 3, py, 1, 16); } if (open(1, 0) && !hard(k + 1)) { R(g, ramp(s[1][0])[3], px + 13, py, 3, 16); R(g, ramp(s[1][0])[1], px + 12, py, 1, 16); } }
    if (snow && !roofed(tx, ty, s)) for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = yjN((px + i) >> 1, (py + j) >> 1) + (soil.has(t) ? .1 : 0); if (n > .68) R(g, n > .71 ? '#f4f8fb' : '#cad8e4', px + i, py + j, 2, 2); }   // 薄雪：一片一片圓的
  }
  // 黑水渡：棧板上東一塊西一塊的油布，擋漏
  if (CUR_MAP === 'heishui') for (let ty = 1; ty < MH - 1; ty++) for (let tx = 1; tx < MW - 2; tx++) {
    const H = (i) => h2(tx, ty, 9750 + i); if (H(0) > .022 || ![-1, 0, 1, 2].every((a) => [-1, 0, 1].every((b) => GR[K(tx + a, ty + b)] === G.BOARD && BIN[K(tx + a, ty + b)] < 0))) continue;
    const C = ramp(['#5a8074', '#a8824c', '#7a6a86'][(H(1) * 3) | 0]), w = 14 + (H(2) * 10 | 0), h = 10 + (H(3) * 5 | 0), x = tx * 16 + (H(4) * 6 | 0), y = ty * 16 + (H(5) * 3 | 0);
    R(g, 'rgba(30,18,30,.35)', x + 1, y + h, w - 1, 1); R(g, C[1], x, y + 1, w, h - 2); R(g, C[1], x + 1, y, w - 2, h); R(g, C[2], x + 1, y + 1, w - 2, h - 2); R(g, C[3], x + 1, y + 1, w - 2, 1); R(g, C[3], x + 4, y + 3, w >> 1, 1); R(g, C[1], x + (w >> 1), y + h - 4, (w >> 1) - 3, 1); for (const [a, b] of [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]]) R(g, '#f0dca4', x + a, y + b, 1, 1);
  }
}
// 奇肱的銅廣場：一圈圈弧形銅板，隔圈錯縫；每塊左上亮、右下暗、中間一顆鉚釘
const YM_RING = new Map();
function ymRings(g, px, py, tx, ty) {
  const key = ty * MW + tx, had = YM_RING.get(key); if (had) return g.putImageData(had, px, py);
  const C = QG_CENTER.reduce((a, b) => (Math.hypot(tx - a[0], ty - a[1]) <= Math.hypot(tx - b[0], ty - b[1]) ? a : b)), cx = C[0] * 16 + 8, cy = C[1] * 16 + 8, B = 13;
  const P = [['#a86c3e', '#cc8c56', '#e8b47c'], ['#b47846', '#d89c64', '#f2c490'], ['#5e9482', '#84b8a0', '#b4dcc4']];
  const im = g.createImageData(16, 16), d = new Uint32Array(im.data.buffer);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
    const dx = px + i + .5 - cx, dy = py + j + .5 - cy, r = Math.hypot(dx, dy), b = Math.floor(r / B), f = r - b * B, n = Math.max(1, Math.round(b * 2.2) * 2), a = (Math.atan2(dy, dx) / (Math.PI * 2) + 1) * n + (b & 1) * .5, u = a - Math.floor(a), L = r * Math.PI * 2 / n, p = u * L, q = h2(b, Math.floor(a) % n, 9720), c = P[b % 4 === 3 ? 2 : q > .5 ? 1 : 0], lit = dx + dy < 0;
    let v; if (f < 1 || (b && p < 1)) v = '#7a4a2c'; else if (f < 2) v = lit ? c[0] : c[2]; else if (f > B - 1.2) v = lit ? c[2] : c[0]; else { const e = b ? Math.hypot(f - B / 2, p - L / 2) : 9; v = e < 1.6 ? (e < .8 ? '#fff0c4' : c[0]) : c[1]; }
    d[j * 16 + i] = yjC(v);
  }
  YM_RING.set(key, im); g.putImageData(im, px, py);
}

/* ---------- 斷牆 ---------- */
// 石色照地方；兩塊兩塊往上疊，頂上高高低低，長苔，腳下掉一兩塊
const YM_RUIN = { guandao: ['#a49c90', '#968e84', '#b2aa9c'], miaoqun: ['#a4aa9c', '#989e90', '#b4a898'] };
function ymRuin(g, sx, sy, tx, ty, south) {
  const c = YM_RUIN[CUR_MAP] || ['#8c9688', '#808a7e', '#9aa292'], H = (i) => h2(tx, ty, 9730 + i), k = K(tx, ty), L = tx > 0 && isWallObj(OB[k - 1]), Rt = tx < MW - 1 && isWallObj(OB[k + 1]), P = ramp(SEASON === 3 ? '#8c9a84' : '#76a052');
  // 四欄的頂：接著牆的那一邊高，斷口低下去
  const top = [0, 1, 2, 3].map((i) => { const e = (i < 2 ? L : Rt) || south; return sy + (e ? -9 : -3) + (H(i) * (e ? 6 : 9) | 0); });
  for (let i = 0; i < 4; i++) { const x = sx + i * 4, y = top[i]; R(g, OUT, x, y - 1, 4, sy + 17 - y); }
  for (let r = 0; r < 5; r++) for (let i = -1; i < 2; i++) {   // 一皮 5 高，隔皮錯縫
    const x0 = Math.max(0, i * 8 + (r & 1) * 4), x1 = Math.min(16, i * 8 + 8 + (r & 1) * 4), y0 = sy + 10 - r * 5; if (x1 <= x0) continue; const C = yj3(c[(h2(tx * 2 + i, ty * 4 + r, 9740) * 3) | 0]);
    for (let x = x0; x < x1; x++) { const t0 = top[x >> 2], a = Math.max(y0, t0), h = y0 + 5 - a; if (h <= 0) continue; const e = x === x1 - 1; R(g, e ? shade(c[0], .66) : C[1], sx + x, a, 1, h); if (!e) { R(g, C[2], sx + x, a, 1, 1); R(g, shade(c[0], .66), sx + x, y0 + 4, 1, 1); if (x === x0 && h > 2) R(g, C[2], sx + x, a, 1, h - 1); } }
  }
  if (!L) R(g, OUT, sx, top[0], 1, sy + 16 - top[0]); if (!Rt) R(g, OUT, sx + 15, top[3], 1, sy + 16 - top[3]);
  // 頂面與苔
  for (let i = 0; i < 4; i++) { const m = H(6 + i) < .55, y = top[i]; R(g, m ? P[2] : ramp(c[2])[4], sx + i * 4, y, 4, 2); R(g, m ? P[4] : '#fbf8ea', sx + i * 4, y, 3, 1); if (m && H(10 + i) < .6) R(g, P[2], sx + i * 4 + 1, y + 2, 2, 1 + (H(14 + i) * 3 | 0)); if (SEASON === 3) R(g, '#f4f8fb', sx + i * 4, y - 1, 4, 2); }
  if (south) return;
  R(g, 'rgba(40,26,60,.3)', sx, sy + 15, 16, 1); const a = sx + (H(20) * 9 | 0); R(g, P[1], a, sy + 13, 5, 3); R(g, P[3], a + 1, sy + 12, 1, 3); R(g, P[4], a + 3, sy + 11, 1, 3);
}
{ const D0 = drawWall; drawWall = function (g, type, sx, sy, tx, ty, southWall) { return type === O.WALL_R ? ymRuin(g, sx, sy, tx, ty, southWall) : D0.apply(this, arguments); }; }
