'use strict';
/* 第 44 批 4E 的畫：野外的寵物三種（貂、猴、鷹）的走、坐、睡、頭像，牠們的詞綴圖示（12×12），說明頁「元素」那張表的小圖。
 * 畫法照 art_pet.js（16×16，pwSpr 認 PW_DRAW 的 side、down、up、sit、sleep）；野外沒套住時借 ZQ_WSPR（tame.js 畫野外那一隻、馴服小遊戲都讀它）。規則在 beast_fix.js。 */

// 毛色：欄位照 PW_FUR（a 底、A 暗、b 亮、w 臉與肚子、e 眼睛）；h 鷹的頭色
const SY_FUR = {
  diao: [{ n: '褐', a: '#8a5a32', A: '#5e3a1e', b: '#a87444', w: '#e8d4b0', e: '#1a1210' },
    { n: '黑', a: '#3a302c', A: '#26201c', b: '#544640', w: '#d8c8a8', e: '#e8c060' },
    { n: '雪', a: '#ece8e0', A: '#c4bcb0', b: '#fffcf4', w: '#fffcf4', e: '#1a1210' }],
  hou: [{ n: '黃', a: '#9a6a3a', A: '#6e4a26', b: '#b8844c', w: '#e8c0a0', e: '#1a1210' },
    { n: '灰', a: '#7a7670', A: '#56524e', b: '#98948c', w: '#e0c4b0', e: '#1a1210' },
    { n: '金', a: '#d0962e', A: '#a0701e', b: '#ecb850', w: '#f0d0b0', e: '#1a1210' }],
  ying: [{ n: '褐', a: '#6a4a2a', A: '#4a321c', b: '#8a643a', w: '#c8a878', h: '#7a5a34', e: '#f0c030' },
    { n: '黑', a: '#2e2a2a', A: '#1c1a1a', b: '#4a4444', w: '#8a8078', h: '#3a3434', e: '#f0c030' },
    { n: '白頭', a: '#5a4028', A: '#3e2c1a', b: '#7a5a38', w: '#c8a878', h: '#f0ece0', e: '#f0c030' }]
};
/* ---------- 貂：長身子、短腿、蓬尾巴；坐著是後腳站起來張望 ---------- */
const SY_DIAOH = ['3....2', '333322', '3e22e2', '22ww21', '.wkkw.'];
const SY_DIAO = {
  side(G, F, pose) { cbQuad(G, Object.assign({}, CB['zz:klx_marten'], { top(H, q, dx, dy) { cbSet(H, 9, 10 + dy, 'C'); cbSet(H, 9, 11 + dy, 'C'); } }), pose); pwUp1(G); },
  down(G, F, pose) { cbPut(G, pose === 'w1' || pose === 'w2' ? ['.33', '332', '21.'] : ['33.', '332', '.21'], 10, 8); cbPut(G, ['.CCCC.', '32ww21', '32ww21', '2wwww1'], 5, 8); pwLegs(G, 5, 9, 12, pose, '1'); cbPut(G, SY_DIAOH, 5, 3); },
  up(G, F, pose) { pwLegs(G, 5, 9, 11, pose, '1'); cbPut(G, ['.CCCC.', '332221', '322221', '322221', '.2211.'], 5, 7); cbPut(G, ['3....2', '333322', '332222', '322221', '.2221.'], 5, 2); cbPut(G, pose === 'w1' || pose === 'w2' ? ['.33', '332', '221', '11.'] : ['33.', '332', '221', '.11'], 7, 10); },
  sit(G, F, pose) { cbPut(G, pose === 's1' ? ['..33', '.332', '221.'] : ['....', '.333', '2221'], 10, 11); cbPut(G, ['.CCCC.', '32ww21', '31ww11', '32ww21', '32ww21', '32ww21', '2wwww1', '11..11'], 5, 6); cbPut(G, SY_DIAOH.map((r, i) => i === 2 && pose === 'pat' ? '002200' : r), 5, 1); }
};
/* ---------- 猴：圓臉、彎腰、長尾巴捲上來 ---------- */
const SY_HOUH = ['..3333..', '.333322.', '33www222', 'wwewweww', '.wwkkww.', '..wwww..'];
const SY_HOUD = { floor: 14, body: [['..aaaaa', '.aaaaaaa', 'aaaaaaaa', 'aa11aaa.'], 4, 7], head: [['.aaa..', 'aa33a.', 'a3ww2.', 'wweww.', 'a2wwk.', '..ww..'], 9, 3],
  tail: [[['.33.', '3..3', '3...', '.3..', '..22'], 1, 4], [['33..', '3.3.', '3...', '32..', '..22'], 1, 4], [['33..', '..32'], 1, 7]], leg: { y: 11, n: 4, x: [4, 6, 9, 11], ft: 'w' } };
const SY_HOU = {
  side(G, F, pose) { cbQuad(G, Object.assign({}, SY_HOUD, { top(H, q, dx, dy) { cbSet(H, 9, 9 + dy, 'C'); cbSet(H, 10, 9 + dy, 'C'); cbSet(H, 11, 9 + dy, 'C'); } }), pose); pwUp1(G); },
  down(G, F, pose) { const u = PW_STEP[pose] || [0, 0]; cbPut(G, ['.33', '3.3', '..2', '.2.'], 11, 4 + u[0]); cbPut(G, ['..CCCC..', '332ww221', '3.2ww2.1', '3.2ww2.1', 'w.2221.w'], 4, 7); pwLegs(G, 6, 8, 12, pose, 'w'); cbPut(G, SY_HOUH, 4, 1); },
  up(G, F, pose) { const u = PW_STEP[pose] || [0, 0]; cbPut(G, ['..CCCC..', '33322221', '3.3222.1', '3.3222.1', 'w.2221.w'], 4, 7); pwLegs(G, 6, 8, 12, pose, 'w'); cbPut(G, ['..3333..', '.333322.', '33332222', 'w332222w', '.322222.', '..2222..'], 4, 1); cbPut(G, u[0] ? ['.33.', '3..3', '...2', '222.'] : ['33..', '3..3', '...2', '222.'], 9, 8); },
  sit(G, F, pose) { const f = pose === 's1'; cbPut(G, ['.33', '3.3', '..3', '222'], 11, f ? 9 : 10); cbPut(G, ['..CCCC..', '.32ww21.', '332ww221', '322ww221', '3w2222w1', 'ww1..1ww'], 4, 8); cbPut(G, SY_HOUH.map((r, i) => i === 3 && pose === 'pat' ? 'w00ww00w' : i === 4 && pose === 'pat' ? '.wkwwkw.' : r), 4, 2); if (f) cbPut(G, ['w', '3', '3', '2'], 3, 5); }   // 第二格舉手搔頭
};
/* ---------- 鷹：勾嘴、黃腳。停在地上；走的時候是貼地低飛 ---------- */
const syFlap = (pose) => ({ w0: 0, w1: 1, w2: 2, w3: 1 }[pose]);
const SY_WING = [['3.....', '33....', '233...', '.2233.', '..1122'], ['......', '333333', '222222', '1.1.11'], ['...333', '..3322', '.3221.', '221...', '11....']];   // 舉、平、壓
const syWings = (G, f) => { const W = SY_WING[f], y = f ? 4 + f : 3; cbPut(G, W, 0, y); cbPut(G, W.map(r => [...r].reverse().join('').replace(/3/g, '2')), 10, y); };
const SY_YINGH = ['.IIIH.', 'IIHHHH', 'IeHHeJ', 'IHyyHJ', '.HyYJ.', '..Y...'];
const SY_YING = { sh: [3, 9], fly: 1,
  side(G, F, pose) {
    const f = syFlap(pose);
    if (f === undefined) { for (const x of [7, 9]) { cbSet(G, x, 12, 'y'); cbSet(G, x, 13, 'y'); cbSet(G, x + 1, 13, 'y'); } cbPut(G, ['.....33..', '...333322', '..3332222', '.33322www', '1122222ww', '11.1222w.', '1...111..'], 2, 5); cbPut(G, ['3332.', '32212', '.2111', '..11.'], 3, 7); cbPut(G, ['.IIH..', 'IIHHH.', 'IHkeyy', '.HHH.Y', '.CC...'], 8, 2); return; }
    cbPut(G, ['1.........', '1123332222', '.112222ww2', '...11www..'], 1, 8); cbPut(G, ['.IIH.', 'IIkeyy', 'HHHH.Y', '.CC..'], 9, 6); cbSet(G, 6, 12, 'y'); cbSet(G, 5, 12, 'y');
    cbPut(G, [['33.....', '333....', '2333...', '12333..', '.12333.', '..12222'], ['33.....', '2333333', '1222222', '.1.1111'], ['..33333', '.333222', '33222..', '2221...', '11.....']][f], 2, [2, 6, 8][f]);
  },
  down(G, F, pose) {
    const f = syFlap(pose);
    if (f === undefined) { for (const x of [6, 9]) { cbSet(G, x, 12, 'y'); cbSet(G, x, 13, 'y'); } cbPut(G, ['.3wwww2.', '33wWwW21', '33wwww21', '32WwWw11', '3.wwww.1', '1..ww..1'], 4, 6); cbPut(G, SY_YINGH, 5, 1); return cbPut(G, ['CCCC'], 6, 6); }
    syWings(G, f);
    cbPut(G, ['3wwww2', '3wWWw1', '.wwww.', '..11..'], 5, 7); cbPut(G, SY_YINGH, 5, 2); cbSet(G, 6, 11, 'y'); cbSet(G, 9, 11, 'y');
  },
  up(G, F, pose) {
    const f = syFlap(pose);
    if (f === undefined) { for (const x of [6, 9]) cbSet(G, x, 13, 'y'); cbPut(G, ['.3CCCC1.', '33322221', '33221221', '32212211', '32.22.11', '1.1221.1', '..1111..'], 4, 6); return cbPut(G, ['.IIHH.', 'IIHHHH', 'IHHHHJ', 'IHHHJJ', '.HHHJ.'], 5, 1); }
    syWings(G, f);
    cbPut(G, ['332221', '322211', '.2211.', '.1111.', '1.11.1'], 5, 7); cbPut(G, ['.IIHH.', 'IIHHHH', 'IHHHHJ', '.CCCC.'], 5, 3);
  },
  sit(G, F, pose) { if (pose === 's0' || pose === 'pat') { SY_YING.down(G, F, 's0'); if (pose === 'pat') { cbPut(G, ['k'], 6, 3); cbPut(G, ['k'], 9, 3); cbSet(G, 5, 3, 'k'); cbSet(G, 10, 3, 'k'); } return; }   // 坐著＝停著；第二格抖一下翅膀
    cbPut(G, ['33.', '333', '232', '122', '.11'], 1, 5); cbPut(G, ['.22', '222', '222', '221', '11.'], 12, 5); SY_YING.down(G, F, 's0'); },
  sleep(G, F, pose) { const u = pose === 's1' ? 0 : 1; for (const x of [6, 9]) cbSet(G, x, 13, 'y'); cbPut(G, ['..3332..', '.333222.', '33322221', '33222221', '32222211', '32212211', '.221211.', '..1111..'].slice(u), 4, 5 + u); cbPut(G, ['.IIH.', 'IIHHH', 'IH00H', '.HHyH'], 6, 5 + u); }   // 頭縮進胸口
};
const SY_DRAW = { diao: SY_DIAO, hou: SY_HOU, ying: SY_YING };
// 剪影的頭像（貓狗攤「野外的」那一排，沒見過的）
const SY_SIL = {};
function syFaceURL(kind, sil) {
  if (!sil) return pwFaceURL(kind, 0, 0);
  if (SY_SIL[kind]) return SY_SIL[kind];
  const [cv, g] = mkc(64, 64); g.imageSmoothingEnabled = false; g.drawImage(pwSpr(kind, 0, 0).face, 0, 0, 64, 64);
  g.globalCompositeOperation = 'source-in'; R(g, '#4a5a66', 0, 0, 64, 64);
  return (SY_SIL[kind] = cv.toDataURL());
}
// 野外那一隻、馴服小遊戲：借 tame.js 的 ZQ_WSPR（24×21，0 朝左、1 朝右；兩步）
function syWildSpr(kind) {
  const s = pwSpr(kind, 0, 0);
  ZQ_WSPR[kind] = [0, 1].map(d => s.side.map(im => { const [cv, g] = mkc(24, 21); if (d) { g.translate(24, 0); g.scale(-1, 1); } g.drawImage(im, 4, 5); return cv; }));   // [站, 走四步]
}

/* ---------- 詞綴圖示（12×12，色盤照 PW_ICP） ---------- */
Object.assign(PW_ICONS, {
  pwa_sy_nj: ['............', '....oooo....', '...owwwwo...', '...owwwwo...', '..orrrrrro..', '.orprprprro.', '..orrrrrro..', '.....orro...', '.....orpo...', '.....orro...', '......oo....', '............'],
  pwa_sy_xx: ['.....c......', '..c..c..c...', '...c.c.c....', '....ccc.....', '.ccccwcccc..', '....ccc.....', '...c.c.c.oo.', '..c..c..obbo', '.....c...oo.', '......oo....', '.....obbo...', '......oo....'],
  pwa_sy_tun: ['............', '....oooo....', '...oyyyyo...', '..oooooooo..', '..obbbbbbo..', '.obbYbbYbbo.', '.obbbbbbbbo.', '.obYbbbbYbo.', '.obbbbbbbbo.', '..obbbbbbo..', '...oooooo...', '............'],
  pwa_sy_zd: ['............', '.ooooo......', 'ogggggo.....', '.ooo.ogo....', '.....oBo....', '......oBo...', '.......oBo..', '....oo..oBo.', '...occo..oo.', '..occcco....', '...occo.....', '....oo......'],
  pwa_sy_zg: ['............', '......oo....', '.....oGo....', '....oGGo....', '...ooooo....', '..orrrrro...', '.orprrrrro..', '.orprrrrro..', '.orrrrrrro..', '..orrrrro...', '...ooooo....', '............'],
  pwa_sy_xy: ['............', '.oooo..oooo.', '.owwwo.owwo.', '.owkwo.owwo.', '.owwwo.owko.', '.owkwo.owwo.', '.owwwo.owwo.', '.oooo..oooo.', '...o....o...', '....o..o....', '.....oo.....', '............'],
  pwa_sy_wf: ['............', '............', '....oooo....', '..oowwwwoo..', '.owwwkkwwwo.', 'owwwkuukwwwo', '.owwwkkwwwo.', '..oowwwwoo..', '....oooo....', '..oGGo.oGo..', '.oGGGGoGGGo.', 'oGGGGGGGGGGo'],
  pwa_sy_fb: ['............', '.....oo.....', '....oyyo....', '...ooooo....', '..obbbbbo...', '.obbbbbbbo..', '.obbyyybbo..', '.obbyYybbo..', '.obbyyybbo..', '.obbbbbbbo..', '..ooooooo...', '............'],
  pwa_sy_yy: ['............', '............', '..oooooooo..', '.oyyyyyyyyo.', 'oyyyooooyyyo', 'oyyokkkkoyyo', 'oyyokwkkoyyo', 'oyyyooooyyyo', '.oyyyyyyyyo.', '..oooooooo..', '............', '............'],
  pwa_sy_fc: ['.....oo.....', '....owwo....', '....owwo....', '....owwo....', '....owwo....', '....owwo....', '.oo.owwo.oo.', '.oyoowwooyo.', '..oyywwyyo..', '...oyyyyo...', '....oyyo....', '.....oo.....'],
  pwa_sy_bx: ['............', '.oooooooooo.', 'owwwwwwwwwwo', 'owkkkkwkkkwo', 'owwwwwwwwwwo', 'owkkwkkkkwwo', 'owwwwwwwwwwo', 'owkkkkwkkwwo', 'owwwwwwwwwwo', '.oooooooooo.', '..or........', '..orr.......'],
  pwa_sy_xt: ['............', 'o..........o', 'oo........oo', 'obo......obo', 'obbo.oo.obbo', 'obbbobbobbbo', '.obbbbbbbbo.', '..obbbbbbo..', '...oowwoo...', '.....oo.....', '............', '............']
});
// 說明頁「元素」那張表的小圖（12×12）：草、水面、雨、加號
const SY_HPIC = {
  grass: ['............', '..G...G.....', '..G..GG..G..', '.GG..G..GG..', '.G..GG..G...', '.GG.G..GG.G.', '..GGG..G..GG', '..G.GGGG.GG.', '.GG..GG..G..', 'BBBBBBBBBBBB', 'BbBBbBBbBBbB', '............'],
  water: ['............', '............', 'uuuuuuuuuuuu', 'ucuuuuucuuuu', 'uuuuuuuuuuuu', 'uuuucuuuuucu', 'uuuuuuuuuuuu', 'ucuuuuuucuuu', 'uuuuuuuuuuuu', 'uuuuucuuuuuu', 'uuuuuuuuuuuu', '............'],
  rain: ['............', '...gggg.....', '..gwwwwg....', '.gwwwwwwgg..', '.gwwwwwwwwg.', '..gggggggg..', '..u..u..u...', '.u..u..u....', '............', '...u..u..u..', '..u..u..u...', '............'],
  plus: ['............', '....oooo....', '....owwo....', '....owwo....', '.oooowwoooo.', '.owwwwwwwwo.', '.owwwwwwwwo.', '.oooowwoooo.', '....owwo....', '....owwo....', '....oooo....', '............']
};
const SY_HPU = {};
function syHpIco(k) { if (SY_HPU[k]) return SY_HPU[k]; const [c, g] = mkc(12, 12); PX(g, SY_HPIC[k], PW_ICP, 0, 0); return (SY_HPU[k] = c.toDataURL()); }

/* ---------- 第 45 批 5B 的接縫（這支在所有 art_*.js 之後：獸的樣子最外面換一層） ---------- */
// 野外還沒套住的貂、猴、鷹：走路換步
function cbPetWild(k, d, go, f) { const W = ZQ_WSPR[k][d]; return W[go ? 1 + f : 0] || W[0]; }
// 寵物的姿勢：走四步、被摸瞇眼（頭上冒心那一下）；其餘照 pet.js
{ const PP0 = pwPose; pwPose = function (e, now) {
  const a = ANIM.get(e.id), r = PP0(e, now); if (a && a.type === 'move') return [r[0], 1 + ((now - a.t0) / a.dur < 0.5 ? 0 : 1) + (((e.x + e.y) & 1) << 1)];
  return now - (e._ht || -9e9) < 1100 && r[0] !== 'sleep' ? ['pat', 0] : r;
}; }
// 圖鑑、屍體、頭像、劇情畫面這些直接要一張圖的：重畫過的獸給站著那一格；野外的坐騎給頭與前半身（16×16）
const CB_BUSTC = new Map();
function cbMountHead(k) {
  let c = CB_BUSTC.get(k); if (c) return c; let g; [c, g] = mkc(16, 16);
  const P0 = ZQ_CATCH[k] && ZQ_CATCH[k].spr || k;
  if (ZQ_LOOK[P0]) g.drawImage(mtFrame(P0, 1, 0, 's0', 1), -8, -1 - (ZQ_LOOK[P0].sk === 'ox' ? 3 : 0)); else { g.translate(16, 0); g.scale(-1, 1); g.drawImage(pwSpr(P0, 0, 0).side[0], 0, 0); }
  CB_BUSTC.set(k, c); return c;
}
{ const CS0 = charSprite; charSprite = function (look, back) {
  const g = look && CB_GRAZE[look.spr], c = look && cbImg(cbLook(look), g ? g[1] : 's0'); if (c) return c;
  if (look && typeof look.spr === 'string' && look.spr.startsWith('zq_')) return cbMountHead(look.spr.slice(3));
  return CS0(look, back);
}; }
// 野外的坐騎沒有登記 FOE_SPR，原本會畫成狼
{ const FL0 = foeLook, ZL = {}; foeLook = function (mon) { const k = typeof mon === 'string' && mon.startsWith('zq_') ? mon.slice(3) : ''; return k && ZQ_CATCH[k] && !FOE_SPR[mon] ? ZL[k] || (ZL[k] = { spr: mon }) : FL0(mon); }; }
// 拿牠去做頭像（懸賞卡、提示框）：側臉，跟驛站的卡同一張臉
{ const BU0 = bustURL, ZB = new Map(); bustURL = function (look, mood, sc = 2) {
  const k = look && typeof look.spr === 'string' && look.spr.startsWith('zq_') && ZQ_CATCH[look.spr.slice(3)] ? look.spr.slice(3) : ''; if (!k) return BU0.apply(this, arguments);
  const key = k + sc; if (ZB.has(key)) return ZB.get(key);
  const n = 32 * sc, q = ZQ_CATCH[k].spr || k, [c, g] = mkc(n, n); g.imageSmoothingEnabled = false;
  if (ZQ_LOOK[q]) g.drawImage(zqFace(q), 4 * sc, 7 * sc, 24 * sc, 21 * sc); else g.drawImage(pwSpr(q, 0, 0).face, 0, 0, n, n);
  const u = c.toDataURL(); ZB.set(key, u); return u;
}; }
// 路上的驢、駱駝、犛牛：走四步
{ const RD0 = rfPropDraw; rfPropDraw = function (k, px, py, fl, mv, now, sd) {
  const c = cbImg({ spr: 'rf_' + k, fur: RF_FUR[k] }, (mv ? 'w' : 's') + (((now / (mv ? 110 : 700) + sd) | 0) % (mv ? 4 : 2))); if (!c) return RD0(k, px, py, fl, mv, now, sd);
  R(vg, 'rgba(20,16,30,.26)', px + 1, py + 13, 14, 2); vg.save(); if (fl) { vg.translate(px + 16, py - 1); vg.scale(-1, 1); } else vg.translate(px, py - 1); vg.drawImage(c, 0, 0); vg.restore();
}; }
// 馴服小遊戲：牠的動作跟著預告（甩、衝、停各兩格）；預告一閃就沒了的那種，收掉以後動作也收掉，不洩漏
{ const D0 = MGK.zq_tame.draw; MGK.zq_tame.draw = function (x, g, t) {
  const k = g.spr || 'yema', W = ZQ_WSPR[k]; if (!W || !ZQ_LOOK[k]) return D0.apply(this, arguments);
  const q = !g.idle && (g.res || t < g.show) ? 'kch'[g.a] : 's', keep = W[0]; W[0] = [0, 1].map(f => mtFrame(k, 0, 0, q + f, 1));
  try { return D0.apply(this, arguments); } finally { W[0] = keep; }
}; }
