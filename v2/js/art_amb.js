'use strict';
/* V2-1C 天地的動態的貼圖（amb.js 用）：軟邊的大塊（雲影、雲海、雪霧、水霧、飛車影）、鳥（兩格拍翅）、滾草（四格轉）。
 * 第一次用到才畫，之後留著。 */
const AM_ART = {};
// 一塊軟邊的團：幾個圓形漸層疊在一起，邊不規則。rgb 'r,g,b'，a 中心的不透明度
function amBlob(w, h, rgb, a, seed) {
  const [c, g] = mkc(w, h);
  for (let i = 0; i < 6; i++) {
    const cx = w * (.25 + h2(i, 1, seed) * .5), cy = h * (.35 + h2(i, 2, seed) * .3), r = Math.min(w, h * 1.8) * (.22 + h2(i, 3, seed) * .18);
    g.save(); g.translate(cx, cy); g.scale(1, h / w * 1.6);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(.6, `rgba(${rgb},${a * .55})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
  }
  return c;
}
// 鳥：5×3，兩格（翅膀抬起、壓下）
function amBirdArt(col) {
  const F = [['#...#', '.#.#.', '..#..'], ['.....', '##.##', '..#..']];
  return F.map((rows) => { const [c, g] = mkc(5, 3); PX(g, rows, { '#': col }, 0, 0); return c; });
}
// 鷹：9×4，滑翔
function amHawkArt() {
  const [c, g] = mkc(9, 4); PX(g, ['.##...##.', '#..###..#', '....#....', '...#.#...'], { '#': '#2e2620' }, 0, 0); return c;
}
// 滾草：7×6，四格轉
function amTumbleArt() {
  return [0, 1, 2, 3].map((r) => {
    const [c, g] = mkc(7, 6), pal = { a: '#8a6a3a', b: '#b0905a', c: '#6a5030' };
    const rows = [['.abab..', 'b.c.ab.', 'a.bca.b', 'bca.c.a', '.b.ab.b', '..aba..'], ['..bab..', '.a.cba.', 'bac.b.a', 'a.b.acb', '.bca.a.', '..aba..'], ['..aba..', '.bc.a.b', 'a.acb.a', 'b.c.ba.', '.ab.cb.', '..bab..'], ['..bab..', 'a.bc.b.', 'b.a.cab', '.cab.b.', 'b.a.ca.', '..aba..']][r];
    PX(g, rows, pal, 0, 0); return c;
  });
}
// 奇肱的飛車影子：一個淡淡的長身、兩片翼、後頭一圈槳
function amCartArt() {
  const [c, g] = mkc(48, 22), s = 'rgba(16,20,30,.2)';
  g.fillStyle = s; g.beginPath(); g.ellipse(24, 11, 13, 4, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.moveTo(17, 9); g.lineTo(28, 1); g.lineTo(31, 2); g.lineTo(24, 10); g.fill();
  g.beginPath(); g.moveTo(17, 13); g.lineTo(28, 21); g.lineTo(31, 20); g.lineTo(24, 12); g.fill();
  g.beginPath(); g.arc(40, 11, 5, 0, Math.PI * 2); g.fillStyle = 'rgba(16,20,30,.1)'; g.fill();
  return c;
}
function amArt(k) {
  if (AM_ART[k]) return AM_ART[k];
  const mk = {
    cloud: () => amBlob(240, 130, '14,18,40', .5, 4501),   // 雲影（畫的時候再乘一個很小的不透明度）
    cloud2: () => amBlob(180, 100, '14,18,40', .5, 4502),
    sea: () => amBlob(220, 60, '246,244,240', .9, 4503),   // 雲海：亮、扁
    fog: () => amBlob(260, 70, '236,242,248', .9, 4504),   // 雪霧
    mist: () => amBlob(84, 24, '232,238,242', .7, 4505),   // 水面的薄霧
    bird: () => amBirdArt('#3a3030'), gull: () => amBirdArt('#f2f2ec'), crow: () => amBirdArt('#14121a'),
    hawk: amHawkArt, tumble: amTumbleArt, cart: amCartArt
  };
  return (AM_ART[k] = mk[k]());
}
