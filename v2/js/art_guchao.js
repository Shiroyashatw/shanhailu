'use strict';
/* 第 33 批 SF 蠱巢（蠱母堂總壇）的畫：暗紫、膿黃、濕綠；沒有直線，全是弧。牆面是活的（光影時兩格蠕動）。
 * 外面：瘴澤毒沼巨蟾骨架下的洞口、一圈掛滿陶罐的枯樹。物件 3720–3739；地 214–216。 */
Object.assign(G, { GC_FLESH: 214, GC_SLIME: 215, GC_POOL: 216 });
Object.assign(GC, { [G.GC_FLESH]: '#4a2e44', [G.GC_SLIME]: '#8a8a3a', [G.GC_POOL]: '#1e3a2a' });
Object.assign(O, { GC_WALL: 3720, GC_EXIT: 3721, GC_HOLE: 3722, GC_JARTREE: 3723, GC_CURTAIN: 3724, GC_POOLB: 3725, GC_COCOON: 3726, GC_JAR: 3727,
  GC_BENCH: 3728, GC_INNER: 3729, GC_LAMP: 3730, GC_BANNER: 3731 });
(function () {
  const d = (id, n, b, l, t, mini, s) => { ODEF[id] = { n, b: !!b, s: !!s, l: l || 0, t: t || '' }; if (mini) ODEF[id].mini = mini; };
  d(O.GC_WALL, '洞壁', 1, 0, '', '#1e1020', 1);
  d(O.GC_EXIT, '洞口', 1, 0, '', '#e8c45a');
  d(O.GC_HOLE, '骨架下的洞', 1, 0, '', '#d8c050');
  d(O.GC_JARTREE, '掛罐的枯樹', 1, 0, '枯樹上綁滿了小陶罐，罐口用油紙封著。走近了，罐子裡沙沙地響。', '#5a2e5e');
  d(O.GC_CURTAIN, '簾子', 1, 0, '', '#8a5a8e');
  d(O.GC_POOLB, '母池', 1, 2, '一池墨綠的水，水面一層油光，底下有東西慢慢地翻身。', '#1e3a2a');
  d(O.GC_COCOON, '蟲繭', 1, 0, '一人高的繭，黏在洞壁上，裡頭有東西在動。', '#d8cc9a');
  d(O.GC_JAR, '陶罐', 1, 0, '一摞陶罐，罐口封著油紙，紙上寫著小字：「金蠶」「青蛉」「七日」……', '#7a5a3a');
  d(O.GC_BENCH, '毒案', 1, 0, '', '#5a3a2a');
  d(O.GC_INNER, '肉膜', 1, 0, '', '#8a3a5a');
  d(O.GC_LAMP, '螢蟲燈', 1, 3, '一隻大葫蘆，裡頭養滿了螢蟲，透出一團綠光。', '#9ad070');
  d(O.GC_BANNER, '蠱母堂的幡', 1, 0, '一條暗紫的長幡，繡著一隻陶罐，罐口爬出一條黃蜈蚣。', '#5a2e5e');
})();

/* ---------- 地與牆：肉色的地、膿黃的黏液、墨綠的母池；牆是一圈一圈的肉壁，嵌著繭與罐 ---------- */
const GCC = { flesh: ['#4a2e44', '#52344a', '#432840', '#5a3a50'], vein: '#6a3a5a', slime: ['#7a7a30', '#8a8a3a', '#a0a048'], pool: ['#16301f', '#1e3a2a', '#24442f'] };
// 弧：照像素點到一組圓心的距離畫環，不出直線
const gcArc = (px, py, s) => { const cx = Math.floor(px / 24) * 24 + 12 + (h2(Math.floor(px / 24), Math.floor(py / 24), s) - .5) * 16, cy = Math.floor(py / 24) * 24 + 12 + (h2(Math.floor(py / 24), Math.floor(px / 24), s + 1) - .5) * 16; return Math.hypot(px - cx, py - cy); };
function gcGround(g) {
  sflPaint(g, { wall: O.GC_WALL, void: '#0c060c',
    floor: {
      [G.GC_FLESH]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 9, (py + j) / 9, 2201); R(g, GCC.flesh[Math.min(3, (n * 4) | 0)], px + i, py + j, 2, 2); }
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const a = gcArc(px + i, py + j, 2202); if (Math.abs(a % 9 - 4.5) < .5) R(g, GCC.vein, px + i, py + j, 1, 1); }   // 一圈圈的皺褶
      },
      [G.GC_SLIME]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 7, (py + j) / 7, 2203); R(g, n < .45 ? GCC.flesh[1] : GCC.slime[Math.min(2, ((n - .45) * 6) | 0)], px + i, py + j, 2, 2); }
        if (h2(tx, ty, 2204) < .5) { const x = px + 3 + (h2(tx, ty, 2205) * 8 | 0), y = py + 3 + (h2(tx, ty, 2206) * 8 | 0); R(g, '#e0e080', x, y, 2, 1); R(g, '#c8c860', x - 1, y + 1, 1, 1); }   // 油亮的反光
      },
      [G.GC_POOL]: (g, px, py, tx, ty) => {
        for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const n = vnoise((px + i) / 11, (py + j) / 11, 2207); R(g, GCC.pool[Math.min(2, (n * 3) | 0)], px + i, py + j, 2, 2); }
        for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (Math.abs(gcArc(px + i, py + j, 2208) % 11 - 5.5) < .45) R(g, 'rgba(120,180,110,.22)', px + i, py + j, 1, 1);
      }
    },
    top: (g, px, py, tx, ty, W) => {   // 牆頂：暗紫的肉，一圈圈的弧紋
      for (let j = 0; j < 16; j += 2) for (let i = 0; i < 16; i += 2) { const a = gcArc(px + i, py + j, 2209); R(g, a % 6 < 3 ? '#2a1626' : '#361c30', px + i, py + j, 2, 2); }
    },
    face: (g, px, py, tx, ty) => {   // 南面：一棱一棱的肉壁，上面嵌著繭或罐
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i += 2) { const w = Math.sin((px + i) / 3 + Math.sin((py + j) / 5) * 1.5); R(g, w > .3 ? '#6a3a60' : w > -.4 ? '#5a3050' : '#3e2038', px + i, py + j, 2, 1); }
      R(g, 'rgba(10,4,10,.5)', px, py + 14, 16, 2);
      const r = h2(tx, ty, 2210);
      if (r < .18) { R(g, OUT, px + 4, py + 2, 8, 11); R(g, '#d8cc9a', px + 5, py + 3, 6, 9); R(g, '#b8ac78', px + 9, py + 3, 2, 9); for (let y = 4; y < 12; y += 2) R(g, '#a89c68', px + 5, py + y, 6, 1); }
      else if (r < .32) { R(g, OUT, px + 3, py + 4, 10, 9); R(g, '#7a5a3a', px + 4, py + 5, 8, 7); R(g, '#9a7a52', px + 4, py + 5, 3, 7); R(g, '#e8dcb0', px + 5, py + 4, 6, 2); }
      else if (r < .42) R(g, 'rgba(200,200,80,.5)', px + 6, py + 6, 2, 6);   // 往下淌的黏液
    }
  });
}

/* ---------- 物件 ---------- */
function buildGcSprites() {
  const sh = (g, x, y, w) => { R(g, 'rgba(10,4,10,.28)', x + 1, y, w - 2, 1); R(g, 'rgba(10,4,10,.34)', x, y + 1, w, 1); };
  const PU = '#5a2e5e', PU2 = '#8a5a8e', YE = '#d8c050', GR_ = '#4a8a3a';
  // 洞口（裡面看）：一圈肉壁收口，外頭透進灰白的天光
  defObj(O.GC_EXIT, 32, 26, 1, 1, (g) => {
    for (let y = 0; y < 26; y++) for (let x = 0; x < 32; x++) { const d = ((x - 16) / 16) ** 2 + ((y - 16) / 14) ** 2; if (d < 1) R(g, d < .45 ? '#c8ccb8' : d < .7 ? '#7a7a6a' : d < .85 ? '#5a3050' : OUT, x, y, 1, 1); }
    R(g, '#e8c45a', 13, 23, 6, 2);
  });
  OBJSPR[O.GC_EXIT].ox = 0;
  // 骨架下的洞（毒沼上）：一圈黃白的肋骨圍著一個黑洞，洞口一圈膿黃的黏液，插著一面暗紫的小幡
  defObj(O.GC_HOLE, 32, 30, 1, 2, (g, v, f) => {
    for (let y = 8; y < 30; y++) for (let x = 0; x < 32; x++) { const d = ((x - 16) / 14) ** 2 + ((y - 20) / 9) ** 2; if (d < 1) R(g, d < .45 ? '#0a060a' : d < .7 ? '#24121e' : d < .85 ? YE : OUT, x, y, 1, 1); }
    for (const [x, h] of [[3, 14], [8, 18], [13, 20], [19, 20], [24, 18], [29, 14]]) { R(g, OUT, x - 1, 22 - h, 3, h); R(g, '#e0d8b8', x, 23 - h, 1, h - 2); }
    R(g, YE, 12, 25 + f, 2, 2); R(g, YE, 20, 24 - f, 1, 3);
    R(g, OUT, 27, 0, 2, 16); R(g, '#7a6a4a', 27, 1, 1, 14); R(g, OUT, 28, 1, 4, 8); R(g, PU, 29, 2, 3, 6); R(g, YE, 30, 4, 1, 2);
  });
  OBJSPR[O.GC_HOLE].ox = 0;
  // 掛罐的枯樹：彎的枯枝上吊著七八個小陶罐，罐子兩格輕輕晃
  defObj(O.GC_JARTREE, 16, 32, 2, 2, (g, v, f) => {
    sh(g, 3, 30, 10); R(g, OUT, 6, 12, 4, 19); R(g, '#4a3a2e', 7, 13, 2, 17);
    for (let i = 0; i < 12; i++) { const a = i / 11 * Math.PI; R(g, '#4a3a2e', Math.round(8 - Math.cos(a) * 7), Math.round(12 - Math.sin(a) * 9), 1, 1); }
    for (const [x, y] of v ? [[2, 8], [5, 4], [11, 4], [14, 8], [8, 2]] : [[1, 10], [4, 5], [12, 5], [14, 10]]) { const s = (f + x) % 2; R(g, '#2a2020', x, y + 1, 1, 2); R(g, OUT, x - 1 + s, y + 3, 3, 4); R(g, '#7a5a3a', x + s, y + 4, 1, 2); R(g, '#e8dcb0', x - 1 + s, y + 3, 3, 1); }
  });
  // 簾子：寬兩格；一道暗紫的厚簾，簾後透出一團影子；簾腳一圈黃蜈蚣繡紋
  defObj(O.GC_CURTAIN, 32, 34, 1, 2, (g, v, f) => {
    R(g, OUT, 0, 0, 32, 34); R(g, '#6a4a2e', 0, 0, 32, 3);
    for (let x = 1; x < 31; x++) { const w = Math.sin(x / 2.2 + f * .8); R(g, w > .3 ? PU2 : w > -.3 ? PU : '#3a1a3e', x, 3, 1, 30); }
    R(g, 'rgba(10,4,10,.55)', 10, 8, 12, 22); R(g, 'rgba(10,4,10,.55)', 12, 5, 8, 6);   // 簾後的影子
    for (let x = 2; x < 30; x++) R(g, YE, x, 29 + Math.round(Math.sin(x / 1.5) * 1.2), 1, 1);
  });
  OBJSPR[O.GC_CURTAIN].ox = 0;
  // 蟲繭：一人高的繭（變體：黃白、灰綠），兩格：繭面一鼓一縮
  defObj(O.GC_COCOON, 16, 28, 2, 2, (g, v, f) => {
    const c = v ? ['#a8b090', '#889070', '#c8d0b0'] : ['#d8cc9a', '#b8ac78', '#efe4b8'];
    sh(g, 3, 26, 10);
    for (let y = 2; y < 27; y++) { const w = Math.round(Math.sin((y - 2) / 25 * Math.PI) * (5 + (f && y > 10 && y < 18 ? 1 : 0))); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, c[0], 8 - w, y, w * 2, 1); R(g, c[2], 8 - w, y, 2, 1); R(g, c[1], 8 + w - 2, y, 2, 1); if (y % 3 === 0) R(g, c[1], 8 - w, y, w * 2, 1); }
  });
  // 陶罐：一摞圓肚陶罐，封口油紙
  defObj(O.GC_JAR, 16, 22, 2, 1, (g, v) => {
    sh(g, 1, 20, 14);
    const jar = (x, y, s) => { for (let j = 0; j < s; j++) { const w = Math.round(Math.sin((j + 1) / (s + 1) * Math.PI) * s / 2); R(g, OUT, x - w - 1, y + j, w * 2 + 2, 1); R(g, '#7a5a3a', x - w, y + j, w * 2, 1); R(g, '#9a7a52', x - w, y + j, 1, 1); } R(g, '#e8dcb0', x - 2, y - 1, 4, 2); };
    jar(5, 11, 9); jar(11, 12, 8); if (v) jar(8, 3, 8);
  });
  // 毒案：寬兩格；彎木的矮案，案上幾隻小碗、一隻蟾、研缽
  defObj(O.GC_BENCH, 32, 20, 1, 1, (g) => {
    sh(g, 1, 18, 30);
    for (let x = 1; x < 31; x++) { const y = 8 + Math.round(Math.sin(x / 31 * Math.PI) * -2); R(g, OUT, x, y - 1, 1, 8); R(g, '#5a3a2a', x, y, 1, 6); R(g, '#7a5a3a', x, y, 1, 1); }
    for (const [x, c] of [[4, '#4a8a3a'], [10, YE], [16, '#8a3a5a']]) { R(g, OUT, x - 1, 3, 6, 5); R(g, '#c8b898', x, 4, 4, 3); R(g, c, x, 4, 4, 1); }
    R(g, OUT, 22, 1, 8, 6); R(g, '#6f7a3a', 23, 2, 6, 4); R(g, '#d84a2a', 27, 2, 1, 1);
  });
  OBJSPR[O.GC_BENCH].ox = 0;
  // 肉膜：一道濕紅的肉膜封住通道，中間一條縫
  defObj(O.GC_INNER, 16, 26, 1, 2, (g, v, f) => {
    for (let y = 0; y < 26; y++) { const w = 7 - Math.round(Math.abs(y - 13) / 13 * 2); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, '#8a3a5a', 8 - w, y, w * 2, 1); R(g, '#a85a78', 8 - w, y, 2, 1); }
    R(g, '#3a0e22', 7 + f, 4, 1, 18); R(g, 'rgba(230,220,120,.5)', 4, 6 + f * 3, 1, 4);
  });
  // 螢蟲燈：葫蘆裡養滿螢蟲，兩格：光點換位置
  defObj(O.GC_LAMP, 16, 26, 1, 2, (g, v, f) => {
    sh(g, 4, 24, 8); R(g, OUT, 7, 14, 2, 11); R(g, '#4a3a2e', 7, 15, 1, 9);
    for (let y = 0; y < 15; y++) { const w = y < 5 ? 2 + (y >> 1) : Math.round(Math.sin((y - 4) / 11 * Math.PI) * 5); R(g, OUT, 8 - w - 1, y, w * 2 + 2, 1); R(g, 'rgba(150,210,120,.85)', 8 - w, y, w * 2, 1); }
    for (let i = 0; i < 6; i++) R(g, '#f0ff9a', 5 + ((h2(i, f, 2220) * 6) | 0), 3 + ((h2(i, f, 2221) * 10) | 0), 1, 1);
  });
  // 蠱母堂的幡：彎竿上一條暗紫長幡，繡著徽記
  defObj(O.GC_BANNER, 16, 36, 1, 2, (g, v, f) => {
    sh(g, 4, 34, 8); R(g, OUT, 2, 2, 2, 33); R(g, '#4a3a2e', 2, 3, 1, 31);
    for (let x = 2; x < 15; x++) R(g, '#4a3a2e', x, 2 + Math.round(Math.sin(x / 14 * Math.PI) * -1), 1, 1);
    for (let y = 3; y < 30; y++) { const s = Math.round(Math.sin(y / 5 + f) * 1); R(g, OUT, 3 + s, y, 13, 1); R(g, PU, 4 + s, y, 11, 1); }
    PX(g, SFL_EMB.gumu[0].slice(1, 14).map(r => r.slice(1, 14)), SFL_EMB.gumu[1], 3, 8);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildGcSprites(); }; }

/* ---------- 小怪：蠱蟲群（一團會發光的肥蟲）、母池之物（池裡翻出來的大蟲口）、蠱母（簾後只有影子和一隻手） ---------- */
Object.assign(ZZ_SPR, {
  gc_swarm: [[
    '................', '................', '................', '................', '................', '.......y........', '....oyo..oyo....', '...oyYyo.yYo....',
    '...oyyyooyyyo...', '..oyYyyyyYyyo...', '..oyyyyyyyyo.oyo', '...oyyoyyyo.oyYo', '....oo.ooo..oyyo', '.............oo.', '................', '................'], [
    '................', '................', '................', '................', '......y.........', '.....oyo..oyo...', '....oyYyooyYo...', '...oyyyyoyyyo...',
    '..oyYyyyyYyyo...', '.oyyyyyyyyyo....', '..oyyoyyyyo..oyo', '...oo.oyyyo.oyYo', '.......ooo..oyyo', '.............oo.', '................', '................']],
  gc_thing: [[
    '................', '..o.o....o.o....', '.oGoGo..oGoGo...', '.oggggooggggo...', 'oggpppppppppggo.', 'ogppkkkkkkkppgo.', 'opkkrrrrrrrkkpo.', 'opkrRwrRwrRrkpo.',
    'opkrrrrrrrrrkpo.', 'opkkrrrrrrrkkpo.', 'ogppkkkkkkkppgo.', 'oggpppppppppggo.', '.oggggggggggggo.', '..ossssssssss...', '...osssssssso...', '....oooooooo....'], [
    '................', '...o.o...o.o....', '..oGoGo.oGoGo...', '.oggggooggggo...', 'oggpppppppppggo.', 'ogppkkkkkkkppgo.', 'opkkrRwrRwrkkpo.', 'opkrrrrrrrrrkpo.',
    'opkrrrrrrrrrkpo.', 'opkrRwrRwrRrkpo.', 'ogppkkkkkkkppgo.', 'oggpppppppppggo.', '.oggggggggggggo.', '..ossssssssss...', '...osssssssso...', '....oooooooo....']],
  gc_shadow: [[
    '................', '.....oooooo.....', '....okkkkkko....', '...okkkkkkkko...', '...okkkkkkkko...', '....okkkkkko....', '.....okkkko.....', '...okkkkkkkko...',
    '..okkkkkkkkkko..', '..okkkkkkkkkkhh.', '..okkkkkkkkkohhh', '..okkkkkkkkko.h.', '..okkkkkkkkko...', '..okkkkkkkkko...', '..okkkkkkkkko...', '..oooooooooooo..']]
});
Object.assign(ZZ_PAL, {
  gc_swarm: { o: '#1e1220', y: '#b8a840', Y: '#f0e070' },
  gc_thing: { o: '#0e1a10', g: '#3a6a3a', G: '#9ad070', p: '#5a2e5e', k: '#1a0a14', r: '#8a2a3a', R: '#d84a5a', w: '#f0ece0', s: '#24442f' },
  gc_shadow: { o: 'rgba(20,8,20,.5)', k: 'rgba(16,6,18,.82)', h: '#e8dcc8' }
});

/* ---------- 物品圖示 ---------- */
Object.assign(ICON_FIX, {
  // 蠱毒油：細頸的黑瓷瓶，瓶口淌出一滴黃綠的油
  gc_oil: ['................', '.......nn.......', '......nbbn......', '.......11.......', '.......11.......', '......1q11......', '.....1qq111.....', '....1qq11111....', '....1q111111....', '....1q11L111....', '....1111LL11....', '....111lLl11....', '.....111l11.....', '......1111......', '........l.......', '........L.......'],
  // 引蟲香：三支紫黑的粗香，香頭一縷青煙
  gc_xiang: ['.......S........', '......S.S.......', '.....S...S......', '......S.S.......', '.....F.F.F......', '.....v.v.v......', '.....p.p.p......', '.....v.v.v......', '.....p.p.p......', '.....v.v.v......', '.....p.p.p......', '....yyyyyyy.....', '....ooooooo.....', '.....v.v.v......', '.....v.v.v......', '................'],
  // 解瘴丹：一顆墨綠的丹丸，裹著一層黃蠟，放在油紙上
  gc_dan: ['................', '................', '................', '.......oo.......', '.....oYYyyo.....', '....oYjjjjyo....', '...oYjGgjjjyo...', '...oyjgjjjjyo...', '...oyjjjjjjyo...', '....oyjjjjyo....', '.....ooyyoo.....', '..tttttttttttt..', '.tWWWWWWWWWWWWt.', '..tttttttttttt..', '................', '................'],
  // 解瘴方：一張摺起來的黃紙，蓋著一個紫印
  gc_fang: ['................', '..oooooooooooo..', '..oYYYYYYYYYYo..', '..oY1Y1Y1YYYYo..', '..oYYYYYYYYYYo..', '..oY1Y11Y1YYYo..', '..oYYYYYYYYYYo..', '..oY11Y1YYvvYo..', '..oYYYYYYvpPvo..', '..oY1Y1YYvppvo..', '..oYYYYYYYvvYo..', '..oyyyyyyyyyyo..', '..oooooooooooo..', '................', '................', '................']
});
