'use strict';
/* V2-PG 開場：開新局選完樣子以後播五張程式畫的像素大圖，一張配兩三行字，一張一張淡入；空白鍵、Enter 或點一下換下一張，右下「跳過」直接結束。
 * 內容照遊戲既有的世界觀（../js/lore.js：天裂、神墜、廟香、紅霧、獸群東逃、灰窯鎮、渡陰關），不另立設定。
 * introPlay(done)：播完或跳過叫 done。開新局由 tut.js 的 tutOpen 叫（introWant：測試 ACT_FAST／NO_TUT 不播，window.INTRO_ON 強制播）；
 * 說明頁「開始」那一頁的「重看開場」也叫它（不帶 done）。重走教學、讀檔不播。
 * 畫布 240×135，CSS 放大四倍（image-rendering: pixelated）；人用 plook.js 的 plDraw（跟遊戲裡同一套人物畫）。 */

const INTRO_W = 240, INTRO_H = 135;
const introWant = () => !!window.INTRO_ON || (!window.ACT_FAST && !window.NO_TUT);
let INTRO = null;   // 播放中：{ i 第幾張, el, done, t 換張的時刻 }

// 天空：由上往下幾段顏色（像素畫不用漸層）
function inSky(g, cols, h) { const n = cols.length, b = Math.ceil(h / n); cols.forEach((c, i) => R(g, c, 0, i * b, INTRO_W, b)); }
// 山脊：一條起伏的剪影，從 y0 往下塗滿
function inRidge(g, c, y0, amp, f, seed) { for (let x = 0; x < INTRO_W; x++) { const y = Math.round(y0 + Math.sin(x / f + seed) * amp + Math.sin(x / (f * .37) + seed * 3) * amp * .4); R(g, c, x, y, 1, INTRO_H - y); } }
const inStars = (g, n, seed, c) => { for (let i = 0; i < n; i++) R(g, c || '#d8d4e8', Math.floor(h2(i, seed, 1) * INTRO_W), Math.floor(h2(seed, i, 2) * 60), 1, 1); };
// 一個人（plook.js 的 plDraw），站在 (x, y) 腳底，sc 倍
const inMan = (g, look, x, y, sc, back) => plDraw(g, look, back ? 1 : 0, Math.round(x - 8 * sc), Math.round(y - 22 * sc), sc);

const INTRO_SLIDES = [
  { lines: ['那一年秋天，天開了一道縫，紅得像血，從西邊裂到東邊，沒有一點雷聲。', '十二位生肖神化成十幾團火，從天上掉了下來。'],
    draw(g) {
      inSky(g, ['#07060f', '#0c0a1a', '#120e24', '#1a1030', '#24122e'], INTRO_H); inStars(g, 60, 7);
      // 天上的裂縫：西到東一道鋸齒，外面一圈暗紅的光
      let y = 22; const pts = []; for (let x = 0; x <= INTRO_W; x += 6) { y = 18 + Math.round(Math.sin(x / 17) * 6 + h2(x, 3, 9) * 6); pts.push([x, y]); }
      for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; for (let x = x0; x < x1; x++) { const yy = Math.round(y0 + (y1 - y0) * (x - x0) / (x1 - x0)); R(g, '#4a0e18', x, yy - 3, 1, 7); R(g, '#8a1424', x, yy - 1, 1, 3); R(g, '#ff5a4a', x, yy, 1, 1); } }
      // 掉下來的火：一團一個尾巴；往西那團是金色的
      const fall = [[30, 52, '#ffd84a', 1], [62, 40, '#ff8a3a'], [88, 64, '#ff6a4a'], [112, 46, '#ffb04a'], [138, 58, '#ff7a3a'], [160, 38, '#ff9a5a'], [182, 62, '#ff6a3a'], [204, 44, '#ffc06a'], [222, 56, '#ff7a4a'], [100, 80, '#ff8a4a'], [170, 84, '#ff9a3a']];
      for (const [x, y, c, gold] of fall) { for (let t = 0; t < (gold ? 16 : 11); t++) R(g, t < 3 ? c : shade(c, .55 - t * .02), x + t * (gold ? -0.4 : 0.5) | 0, y - t * 2, gold ? 2 : 1, 2); R(g, '#fff4c0', x, y, 2, 2); R(g, c, x - 1, y + 1, 4, 2); }
      inRidge(g, '#1a1424', 98, 6, 22, 1); inRidge(g, '#0e0b14', 110, 4, 14, 4);
      // 山神小廟的剪影
      R(g, '#0e0b14', 150, 96, 30, 14); for (let i = 0; i < 6; i++) R(g, '#0e0b14', 146 + i, 96 - i, 38 - i * 2, 1); R(g, '#3a2018', 162, 101, 6, 9);
    } },
  { lines: ['三年過去了。廟裡的香點不著，神像倒了大半。', '關外起了紅霧，風吹不散；山裡的野獸成群往東跑，往有人住的地方跑。', '神不管了，人還是得吃飯、過日子。'],
    draw(g) {
      inSky(g, ['#4a4a56', '#5a5a64', '#6a6870', '#7a7270', '#8a6a62'], INTRO_H);
      // 西邊（左）天邊的紅霧
      for (let x = 0; x < 120; x++) { const h = 30 + Math.round(Math.sin(x / 9) * 4 + h2(x, 1, 3) * 3) - (x >> 2); if (h > 0) { R(g, 'rgba(176,40,40,.35)', x, 90 - h, 1, h); R(g, 'rgba(200,60,50,.35)', x, 96 - (h >> 1), 1, h >> 1); } }
      inRidge(g, '#4a4248', 92, 5, 26, 2);
      R(g, '#5a5a3a', 0, 104, INTRO_W, 31); for (let x = 0; x < INTRO_W; x += 3) R(g, '#4a4a30', x, 104 + (h2(x, 5, 1) * 30 | 0), 2, 1);
      // 廢廟：屋頂塌了一角，門口倒著一尊泥像，香爐冷著
      R(g, '#2a2224', 150, 70, 60, 36); R(g, '#3a3034', 152, 72, 56, 32);
      for (let i = 0; i < 8; i++) R(g, '#1e1a1c', 144 + i * 2, 70 - i, 72 - i * 4 - (i > 4 ? 10 : 0), 1);
      R(g, '#1a1416', 172, 84, 14, 22); R(g, '#8a7a68', 186, 100, 16, 5); R(g, '#6a5a4a', 186, 104, 16, 1); R(g, '#9a8a74', 200, 98, 4, 4);   // 門、倒下的泥像
      R(g, '#4a4040', 160, 100, 8, 6); R(g, '#2a2222', 161, 99, 6, 1);   // 香爐
      // 往東跑的狼與山豬（右邊是東）
      const run = [[40, 112, 'wolf'], [62, 118, 'wolf'], [84, 110, 'boar'], [104, 121, 'wolf']];
      for (const [x, y, s] of run) g.drawImage(charSprite({ spr: s }), x, y - 16);
    } },
  { lines: ['灰窯鎮，十幾座窯只剩兩座還冒煙。街上的人走得很快，不看天。', '往西是官道與渡陰關；出了關，就是紅霧和前線。'],
    labels: [[22, 26, '渡陰關'], [12, 8, '紅霧・前線'], [82, 50, '灰窯鎮'], [48, 70, '官道']],
    draw(g) {
      inSky(g, ['#6a7a8a', '#7a8894', '#8a949a', '#9aa0a0'], INTRO_H);
      for (let x = 0; x < 70; x++) { const h = 40 - (x >> 1) + Math.round(h2(x, 2, 4) * 4); if (h > 0) R(g, 'rgba(170,40,40,.45)', x, 60 - h, 1, h + 20); }
      inRidge(g, '#5a6070', 62, 7, 18, 5); inRidge(g, '#4a5a48', 80, 3, 30, 2);
      R(g, '#5a7a48', 0, 88, INTRO_W, 47);
      // 渡陰關：山口一道城牆，城樓
      R(g, '#3a3638', 30, 58, 46, 22); R(g, '#4a4648', 32, 60, 42, 18); for (let x = 30; x < 76; x += 4) R(g, '#3a3638', x, 55, 2, 3);
      R(g, '#2a2628', 46, 46, 14, 12); for (let i = 0; i < 4; i++) R(g, '#1e1a1c', 43 + i, 46 - i, 20 - i * 2, 1); R(g, '#1a1416', 50, 68, 6, 10);
      // 官道：從關口彎彎往東到鎮上
      for (let x = 53; x < 175; x++) { const y = Math.round(80 + (x - 53) * .14 + Math.sin(x / 14) * 3); R(g, '#a89870', x, y, 1, 3); }
      // 灰窯鎮：一圈矮牆、屋頂、窯；兩座冒煙
      R(g, '#6a5a4a', 160, 88, 74, 2); R(g, '#6a5a4a', 160, 88, 2, 26); R(g, '#6a5a4a', 232, 88, 2, 26);
      for (let i = 0; i < 9; i++) { const x = 166 + (i % 5) * 13, y = 94 + ((i / 5) | 0) * 12; R(g, '#3a3030', x, y, 11, 4); R(g, '#8a7a64', x + 1, y + 4, 9, 5); }
      for (let i = 0; i < 6; i++) { const x = 168 + i * 11, y = 82 - (i % 2) * 3; R(g, '#5a4438', x, y, 6, 8); R(g, '#2a1e18', x + 2, y + 5, 2, 3);
        if (i === 1 || i === 4) for (let t = 0; t < 7; t++) R(g, t < 3 ? '#9a9a9a' : '#b4b4b4', x + 2 + Math.round(Math.sin(t) * 2), y - 3 - t * 4, 3, 3); }
    } },
  { lines: ['有人採藥救人，有人打鐵做買賣；有人投軍守關，有人揭榜闖地城。', '也有人偷，有人搶。', '怎麼活下去，沒有人替你決定。'],
    labels: [[8.3, 74, '行醫'], [25, 74, '做買賣'], [41.7, 74, '當兵'], [58.3, 74, '闖地城'], [75, 74, '偷'], [91.7, 74, '搶']],
    draw(g) {
      inSky(g, ['#3a2e2a', '#463830', '#524236'], INTRO_H);
      R(g, '#6a5a44', 0, 94, INTRO_W, 41); for (let x = 0; x < INTRO_W; x += 8) R(g, '#5a4a38', x, 94, 6, 1);
      for (let i = 0; i < 6; i++) { R(g, '#2a2220', i * 40 + 4, 30, 32, 64); R(g, 'rgba(255,216,140,.08)', i * 40 + 6, 32, 28, 60); }   // 六扇門框，一人一格
      const who = [
        { head: 'bun', hair: '#3a3028', skin: 1, body: 'dress', cloth: '#5a7a4a', hand: 'basket' },
        { head: 'short', hair: '#2a2420', skin: 2, body: 'apron', cloth: '#7a5a3a', hand: 'hammer' },
        { head: 'helmet', hair: '#2a2420', skin: 1, body: 'armor', cloth: '#5a6a7a', hand: 'spear' },
        { head: 'long', hair: '#3a2a22', skin: 0, body: 'tunic', cloth: '#2f6f8f', pants: '#3a3550', hand: 'sword' },
        { head: 'hood', hair: '#1a1a1e', skin: 1, body: 'tunic', cloth: '#26262e', pants: '#1e1e24', mask: 1 },
        { head: 'beard', hair: '#2a1e18', skin: 3, body: 'tunic', cloth: '#8a2e2a', pants: '#3a2a24', hand: 'saber' }];
      who.forEach((lk, i) => inMan(g, lk, i * 40 + 20, 92, 2));
    } },
  { lines: ['你從西邊山裡出來，要到灰窯鎮討生活。', '身上只有幾兩銀子、一個火折子。天快亮了，往東走吧。'],
    draw(g) {
      inSky(g, ['#2a2a4a', '#4a3a5a', '#7a4a5a', '#b0645a', '#e09060', '#f0b870'], 90);
      R(g, '#ffe0a0', 196, 76, 14, 6); R(g, '#fff0c8', 199, 74, 8, 2);   // 東邊天際剛露的太陽
      inRidge(g, '#4a3a52', 70, 8, 20, 3); inRidge(g, '#3a3044', 84, 6, 16, 6); inRidge(g, '#2a3a2e', 98, 4, 24, 1);
      R(g, '#2e4a30', 0, 104, INTRO_W, 31);
      for (let x = 0; x < INTRO_W; x++) { const y = Math.round(126 - x * .1 + Math.sin(x / 20) * 3); R(g, '#8a7a5a', x, y, 1, 4); }   // 山路往東
      for (const [x, y] of [[12, 104], [36, 100], [150, 102], [226, 100]]) { R(g, '#1e2e20', x, y - 14, 6, 14); R(g, '#24402a', x - 5, y - 26, 16, 14); R(g, '#2e4a30', x - 3, y - 32, 12, 8); }
      inMan(g, typeof plook === 'function' && P ? plook() : PLOOK, 92, 121, 1);
    } }
];

document.head.insertAdjacentHTML('beforeend', `<style>
#intro { position: absolute; inset: 0; z-index: 60; background: #050608; display: grid; place-items: center; cursor: pointer; }
#intro .ino-s { display: grid; gap: 18px; justify-items: center; opacity: 0; transition: opacity .9s; }
#intro .ino-s.on { opacity: 1; }
#intro .ino-c { position: relative; width: ${INTRO_W * 4}px; height: ${INTRO_H * 4}px; }
#intro canvas { width: 100%; height: 100%; image-rendering: pixelated; display: block; border: 2px solid #1e2228; }
#intro .ino-l { position: absolute; transform: translateX(-50%); font: 700 15px var(--f-ui); color: #ffe7a0; text-shadow: 0 0 3px #000, 0 1px 2px #000; white-space: nowrap; }
#intro .ino-t { width: ${INTRO_W * 4}px; min-height: 96px; font: 20px/1.7 var(--f-story); color: var(--paper); text-align: center; }
#intro .ino-t p { margin: 0; }
#intro .ino-n { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); font: 13px var(--f-ui); color: var(--muted); }
#intro .ino-k { position: absolute; right: 18px; bottom: 12px; font: 14px var(--f-ui); color: var(--paper); background: #1a1e24; border: 1px solid #3a4048; padding: 6px 14px; cursor: pointer; }
#intro .ino-k:hover { background: #2a3038; }
</style>`);

function introPlay(done) {
  if (INTRO) return;
  const el = document.createElement('section'); el.id = 'intro'; el.setAttribute('aria-label', '開場'); document.getElementById('app').appendChild(el);
  INTRO = { i: -1, el, done, t: 0 };
  el.addEventListener('click', (ev) => { if (ev.target.closest('.ino-k')) introEnd(); else introNext(); });
  introNext();
}
function introNext() {
  if (!INTRO) return;
  const now = performance.now(), cur = INTRO.el.querySelector('.ino-s');
  if (cur && !cur.classList.contains('shown') && now - INTRO.t < 900) { cur.style.transition = 'none'; cur.classList.add('shown'); INTRO.t = 0; return; }   // 還在淡入：先整張出來，再按才換
  if (++INTRO.i >= INTRO_SLIDES.length) return introEnd();
  const s = INTRO_SLIDES[INTRO.i], [c, g] = mkc(INTRO_W, INTRO_H); g.imageSmoothingEnabled = false; s.draw(g);
  INTRO.el.innerHTML = `<div class="ino-s"><div class="ino-c">${(s.labels || []).map(([x, y, t]) => `<span class="ino-l" style="left:${x}%;top:${y}%">${esc(t)}</span>`).join('')}</div>`
    + `<div class="ino-t">${s.lines.map(l => `<p>${hl(l)}</p>`).join('')}</div></div>`
    + `<div class="ino-n">${INTRO.i + 1}／${INTRO_SLIDES.length}　空白鍵或點一下：下一張</div><button class="ino-k" type="button">跳過 ▸</button>`;
  INTRO.el.querySelector('.ino-c').prepend(c);
  const box = INTRO.el.querySelector('.ino-s'); INTRO.t = now;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('on')));
  setTimeout(() => box.classList.add('shown'), 900);
}
function introEnd() {
  if (!INTRO) return;
  const { el, done } = INTRO; INTRO = null; el.remove();
  if (done) done();
}
// 播放中的按鍵：空白、Enter 下一張，Esc 跳過；其餘一律不給底下的遊戲
addEventListener('keydown', (ev) => {
  if (!INTRO) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  if (ev.repeat) return;
  if (ev.code === 'Escape') introEnd(); else if (ev.code === 'Space' || ev.code === 'Enter' || ev.code === 'NumpadEnter') introNext();
}, true);
HELP_ON.intro = function () { closePanel(); introPlay(); };
