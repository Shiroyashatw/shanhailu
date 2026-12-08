'use strict';
/* V2-FC 行會暗路的畫：私礦口（封坑木板、撬開、官封條）、鬥坑新收的獸籠（裡面的獸會動）、籠中獸的圖示、摻水的水滴、私礦的「私」字、除名的章、
 * 掌櫃拿藥水對著光看。規則在 guild_dark.js。物件編號 400–419。 */
document.head.insertAdjacentHTML('beforeend', `<style>
.gc .gk-drop { position: absolute; right: 3px; top: 2px; width: 7px; height: 9px; pointer-events: none; background: #5ab4e8; border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%; clip-path: polygon(50% 0, 100% 60%, 85% 100%, 15% 100%, 0 60%); box-shadow: inset -1px -1px 0 #2a6a9a; }
.gc .gk-drop::after { content: ''; position: absolute; left: 2px; top: 4px; width: 1px; height: 2px; background: #e8f6ff; }
.gk-dl .gk-drop { position: relative; display: inline-block; width: 8px; height: 10px; margin-right: 5px; vertical-align: -1px; background: #5ab4e8; clip-path: polygon(50% 0, 100% 60%, 85% 100%, 15% 100%, 0 60%); }
.gk-dw { color: #7ac8f0; }
.gc .mk s[data-m="si"] { width: 9px; height: 9px; border-radius: 0; background: #7a5a2a; box-shadow: 0 0 0 1px #000; text-decoration: none; position: relative; }
.gc .mk s[data-m="si"]::after { content: '私'; position: absolute; left: 0; top: -1px; font: 700 9px/11px var(--f-ui); color: #ffe2a0; }
.gk-x { margin: 0 0 8px; padding: 6px 10px; font-size: 13px; color: #f0c8c0; background: #2a1414; border-left: 3px solid var(--danger); }
.gk-x b { display: inline-block; margin-right: 10px; padding: 0 6px; font: 700 15px var(--f-story); color: #ffd8d0; border: 2px solid #c8402e; transform: rotate(-4deg); }
.gd-rk > div.gk-xd { border-color: var(--danger); } .gd-rk > div.gk-xd b { color: #ff9a8a; }
.panel.gkp .gk-ln { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 8px; }
.panel.gkp .gk-ln .opt img { width: 20px; height: 20px; image-rendering: pixelated; margin-right: 4px; vertical-align: -4px; }
.panel.gkp .gk-ln .opt.on { box-shadow: inset 0 0 0 1px var(--accent); background: #3a2547; }
</style>`);
Object.assign(O, { GK_PIT: 400, GK_CAGE: 401 });
ODEF[O.GK_PIT] = { n: '封坑木板', b: true, s: true, l: 0, t: '幾塊釘死的封坑木板。',
  use(x, y, k, go) { gkPitUse(x, y, k, go); },
  hint(k) {
    const st = gkX().pit.st;
    if (st === 2) return { how: '撞上去', act: '看', t: '', st: '貼著鎮衙的封條', off: true };
    if (guildRank('yaobang') < GDK.PIT.rank) return { how: '撞上去', act: '看', t: '', st: '封坑木板（窯頭才知道後面有什麼）', off: true };
    if (!st) return { how: '撞上去', act: '撬開木板', t: '1 小時', st: '窯幫的私礦口', off: false };
    const n = gkPitLeft(); return { how: '撞上去', act: '挖私礦', t: '1 小時', st: n > 0 ? `赤銅帶「私」字・今天還能挖 ${n}` : '今天挖夠了', off: n <= 0 };
  } };
ODEF[O.GK_CAGE] = { n: '新收的獸籠', b: true, s: false, l: 0, t: '粗木條釘的籠子，坑主新收的牲口關在裡頭。', hint: () => null };

function buildGdarkSprites() {
  const wood = ['#3a2618', '#5a3c26', '#7a5434', '#9a7048'];
  const plank = (g, x, y, w, c) => { R(g, OUT, x - 1, y - 1, w + 2, 4); R(g, c || wood[2], x, y, w, 2); R(g, wood[3], x, y, w, 1); R(g, '#c8c8d0', x + 1, y, 1, 1); R(g, '#c8c8d0', x + w - 2, y + 1, 1, 1); };
  // 私礦口：赤岩上一個坑洞；v0 木板釘死、v1 撬開（兩塊斜靠在一邊、裡頭赤銅閃）、v2 釘回去貼上封條
  defObj(O.GK_PIT, 16, 28, 3, 1, (g, v) => {
    if (OBJSPR[O.CLIFF]) g.drawImage(OBJSPR[O.CLIFF].v[1][0], 0, 0);
    // 下一排岩壁會蓋住本格下半，坑口畫在露出來的上半（岩壁面）
    R(g, OUT, 2, 1, 12, 15); R(g, '#120c0a', 3, 2, 10, 14); R(g, wood[1], 2, 1, 1, 15); R(g, wood[1], 13, 1, 1, 15); R(g, wood[2], 1, 0, 14, 2); R(g, wood[3], 1, 0, 14, 1);
    if (v === 1) {
      R(g, '#2a1a14', 4, 4, 8, 12); for (const [x, y] of [[5, 6], [9, 5], [7, 10], [10, 12], [4, 13]]) { R(g, '#d8784a', x, y, 2, 1); R(g, '#ffb070', x, y, 1, 1); }
      R(g, OUT, 13, 3, 3, 13); R(g, wood[2], 14, 4, 1, 11); R(g, OUT, 0, 5, 3, 11); R(g, wood[1], 1, 6, 1, 9);   // 撬下來的木板靠在兩邊
    } else {
      for (const y of [3, 7, 11]) plank(g, 3, y, 10, (y % 8) === 3 ? wood[2] : wood[1]);
      if (v === 2) { R(g, OUT, 5, 2, 6, 12); R(g, '#efe6cf', 6, 3, 4, 10); R(g, '#b8302a', 7, 4, 2, 2); for (const y of [8, 10]) R(g, '#5a5048', 6, y, 4, 1); }
    }
  });
  // 新收的獸籠：粗木條；v1 狼、v2 山豬、v3 赤鬃異豬；兩格：在籠裡踱步、低頭
  const beast = (g, v, f) => {
    const fur = ['', '#8a8a92', '#6e5444', '#6a2e26'][v], hi = ['', '#b8b8c0', '#8e7060', '#a84a34'][v], ox = f ? 1 : 0;
    R(g, OUT, 3 + ox, 9, 10, 7); R(g, fur, 4 + ox, 10, 8, 5); R(g, hi, 4 + ox, 10, 8, 1);                       // 身子
    R(g, OUT, 10 + ox - (f ? 0 : 1), 7 + f, 5, 5); R(g, fur, 11 + ox - (f ? 0 : 1), 8 + f, 3, 3);                 // 頭
    R(g, '#ffd84a', 12 + ox - (f ? 0 : 1), 9 + f, 1, 1);
    if (v === 1) { R(g, fur, 11 + ox, 6 + f, 1, 2); R(g, fur, 13 + ox, 6 + f, 1, 2); R(g, hi, 2 + ox, 10 - f, 2, 1); }   // 狼：尖耳、尾巴
    else { R(g, '#e8e0c8', 14 + ox - (f ? 0 : 1), 10 + f, 1, 1); if (v === 3) for (let x = 5; x < 11; x += 2) R(g, '#d8483a', x + ox, 8, 1, 2); }   // 獠牙、赤鬃
    R(g, OUT, 4 + ox, 15, 2, 2); R(g, OUT, 10 + ox, 15, 2, 2);
  };
  defObj(O.GK_CAGE, 16, 20, 4, 2, (g, v, f) => {
    R(g, 'rgba(20,16,30,.26)', 1, 18, 14, 2); R(g, OUT, 1, 2, 14, 16); R(g, '#1a1410', 2, 3, 12, 14); R(g, '#2a2018', 2, 14, 12, 3);
    if (v) beast(g, v, f);
    for (let x = 2; x < 15; x += 3) { R(g, wood[2], x, 3, 1, 14); R(g, wood[3], x, 3, 1, 1); }
    R(g, wood[2], 1, 2, 14, 2); R(g, wood[3], 1, 2, 14, 1); R(g, wood[1], 1, 16, 14, 2); R(g, '#c8c8d0', 7, 2, 2, 1);
  });
  // 籠中獸的圖示（16×16）：小木籠，籠裡露出那頭獸
  GDK.LIVE.forEach((m, i) => {
    const [c, g] = mkc(16, 16); R(g, OUT, 1, 3, 14, 12); R(g, '#1a1410', 2, 4, 12, 10);
    g.save(); g.translate(0, -2); beast(g, i + 1, 0); g.restore();
    for (let x = 2; x < 15; x += 3) R(g, wood[3], x, 4, 1, 10); R(g, wood[2], 1, 3, 14, 2); R(g, wood[1], 1, 13, 14, 2);
    ICON16.set('live_' + m, c); ICONC.delete('live_' + m); ICONURL.delete('live_' + m);
  });
}
{ const BR0 = buildRoadSprites; buildRoadSprites = function () { BR0(); buildGdarkSprites(); }; }

// 掌櫃把藥水舉到眼前對著光看（guild_dark.js gkSpot）：一小瓶藍水在頭邊，閃一下光
{ const DE0 = drawEnt; drawEnt = function (e, p, now) {
  DE0(e, p, now);
  if (!e.gkLook || now - e.gkLook > 2600) return;
  const sx = Math.round(p[0] * 16 - camx) + (e.fx < 0 ? -3 : 13), sy = Math.round(p[1] * 16 - camy) - 6 - Math.round(p[2] || 0), up = Math.min(3, ((now - e.gkLook) / 120) | 0);
  R(vg, OUT, sx - 1, sy - up - 1, 5, 8); R(vg, '#d8e8f0', sx, sy - up, 3, 6); R(vg, '#5ab4e8', sx, sy - up + 2, 3, 4); R(vg, '#8a6a4a', sx + 1, sy - up - 1, 1, 1);
  if (((now / 180) | 0) % 2) { R(vg, 'rgba(255,250,220,.85)', sx - 2, sy - up, 1, 1); R(vg, 'rgba(255,250,220,.85)', sx + 4, sy - up + 1, 1, 1); R(vg, 'rgba(255,250,220,.6)', sx + 1, sy - up - 3, 1, 1); }
}; }
