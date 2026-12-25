'use strict';
/* V2-TA 動作動畫：跑條（act.js actRing）的那段時間，主角拿出對應的工具朝著對象做動作，對象晃一下、飛出碎屑，擊中那一格配一個短音。
 * 動作照 actRing 第四個參數的 anim（{ anim: 'chop' }），沒給就照標籤的關鍵字推（TA_WORDS），推不出來就照舊站著。
 * 每一種是幾格的循環（TA_ANIM）；工具小圖在 art_anim.js，第一次用到才畫、之後留著。動畫只看 ACT 在不在：跑完、放棄、被打斷 ACT 一空就收。
 * 路人：e.anim 或 DEF[e.def].anim 有值就循環演同一套（不存檔）；鐵匠白天站在鐵砧邊自己敲。
 * 加一種新動作：TA_ANIM 加一條（工具、碎屑、音、各格），TA_WORDS 加關鍵字；新工具圖加在 art_anim.js TA_TOOL。 */

// held：[圖, 握把 x, y]：另一手一直提著的（採的籃子）。
// 一格：[工具轉向 r（每 45° 一檔，順時針：0 朝上、2 朝前、4 朝下、6 朝後；null＝空手）, 握把 x, y（身體座標，臉朝右）, 身體位移 bx（往前）, by（往下）, 毫秒, 擊中, 換工具]
const TA_BARE = [[null, 12, 12, 0, 0, 170], [null, 14, 11, 1, 0, 110, 1], [null, 13, 12, 1, 1, 130], [null, 12, 12, 0, 0, 120]];
const TA_ANIM = {
  chop: { npc: 'axe', tool: () => taHas(it => ITEMS[it.id] && ITEMS[it.id].wtype === 'fu' && ITEMS[it.id].ic === 'w_axe', 'axe') || taHas('hammer', 'hammer'),   // 斧頭；只有鐵鎚就拿鎚（stir.js 倒樹也認鎚）
    fx: 'wood', snd: 'chop',
    f: [[7, 9, 3, -1, -1, 200], [0, 11, 4, 0, -1, 60], [2, 12, 11, 1, 1, 90, 1], [3, 12, 12, 1, 1, 150], [2, 12, 10, 0, 0, 110]] },   // 舉過頭往後仰 → 劈下
  mine: { npc: 'pick', tool: () => taHas('pickaxe', 'pick'), fx: 'ore', snd: 'clink',
    f: [[7, 9, 3, -1, -1, 210], [0, 11, 4, 0, -1, 60], [3, 12, 11, 1, 1, 80, 1], [3, 12, 11, 1, 1, 110], [2, 12, 9, 0, 0, 120]] },
  // 採：另一手提著小籃（held），彎腰伸手 → 捏住一株 → 提起來 → 放進籃
  pick: { fx: 'leaf', snd: 'rustle', held: ['basket', 3, 9],
    f: [[null, 14, 13, 1, 2, 170], [0, 14, 14, 1, 2, 120, 1, 'sprig'], [0, 12, 10, 0, 1, 140, 0, 'sprig'], [0, 5, 8, 0, 0, 170, 0, 'sprig']] },
  dig: { npc: 'shovel', tool: () => taHas('shovel', 'shovel') || taHas('hoe', 'hoe'), fx: 'soil', snd: 'dig',
    fs: { hoe: [[1, 12, 8, 0, -1, 170], [3, 12, 12, 1, 1, 90, 1], [3, 12, 12, 1, 1, 130], [2, 12, 10, 0, 0, 130]],
      shovel: [[3, 11, 8, 0, -1, 160], [3, 12, 10, 1, 1, 100, 1], [2, 12, 10, 1, 1, 130], [1, 12, 9, 0, -1, 140]] } },
  reap: { tool: () => ({ id: 'sickle', tint: 'fe' }), fx: 'straw', snd: 'swish',   // 鐮刀：秋收的莊頭、自己的田邊都有，不查背包
    f: [[6, 10, 11, 0, 0, 150], [1, 12, 10, 0, 0, 80], [3, 13, 12, 1, 1, 90, 1], [3, 13, 12, 1, 1, 170]] },
  skin: { npc: 'knife', tool: () => taHas('hunt_knife', 'knife') || taHas(it => ITEMS[it.id] && ITEMS[it.id].wtype && ITEMS[it.id].t === 'weapon', 'knife'), fx: 'fur', snd: 'tap',
    f: [[2, 11, 11, 1, 2, 140], [3, 15, 14, 1, 2, 110, 1], [2, 11, 11, 1, 2, 140], [3, 15, 14, 1, 2, 110, 1]] },   // 刀往前下方一拉一收
  forge: { tool: () => ({ id: 'hammer', tint: 'fe' }), fx: 'spark', snd: 'clink',
    f: [[0, 11, 4, 0, -1, 180], [2, 12, 9, 1, 0, 80, 1], [2, 12, 9, 1, 0, 110], [1, 12, 7, 0, 0, 140]] },
  // 攪煮：鐵勺（亮色＋外框，暖色灶前才看得到）在鍋裡繞圈，兩下各冒一團蒸氣
  cook: { tool: () => ({ id: 'ladle', tint: 'fe' }), fx: 'steam',
    f: [[3, 11, 9, 0, 0, 140], [3, 14, 9, 1, 0, 140, 1], [3, 14, 11, 1, 1, 140], [3, 11, 11, 0, 1, 140, 1]] },
  write: { tool: () => ({ id: 'brush', tint: 'fe' }),   // 畫符：筆尖朝下，在案上一撇一捺
    f: [[3, 12, 4, 1, 1, 160], [3, 14, 5, 1, 1, 130], [4, 15, 2, 1, 1, 160], [3, 13, 4, 1, 1, 130]] },
  water: { tool: () => ({ id: 'bucket', tint: 'mu' }), fx: 'water', snd: 'drip',
    f: [[0, 13, 9, 0, 0, 180], [1, 13, 9, 1, 0, 120, 1], [2, 13, 9, 1, 0, 170], [0, 13, 9, 0, 0, 130]] },
  carry: { tool: () => ({ id: 'sack', tint: 'fe' }), nohand: 1,
    f: [[0, 15, 8, 0, 0, 220], [0, 15, 9, 0, 1, 160], [0, 15, 9, 0, 1, 160], [0, 15, 8, 0, 0, 220]] },
  sneak: { f: [[null, 12, 13, 0, 2, 160], [null, 13, 13, 0, 2, 120], [null, 12, 14, 0, 2, 160], [null, 13, 13, 0, 2, 120]] },
  sit: { nohand: 1, f: [[null, 0, 0, 0, 0, 700], [null, 0, 0, 0, 1, 700]] }
};
// 標籤 → 動作：照順序找第一個對上的；null＝不演（釣魚有自己的畫面、查帳不是挖礦）
const TA_WORDS = [
  [/釣|查|翻牆|帶孩子|搭騾|埋伏|帳/, null],
  [/礦|鑿|挖神骨|挖玄石/, 'mine'],
  [/畫符/, 'write'],
  [/砍|劈|伐|清路/, 'chop'],
  [/剝|硝皮|處理魚/, 'skin'],
  [/割|收成|打穀/, 'reap'],
  [/鏟|鋤|翻土|開荒|挖|清淤|掘|回填|埋/, 'dig'],
  [/拔毒|包紮|收治|下藥|驗|綁|補藥|裝袋/, 'sneak'],
  [/採|摘|撿|拔|抓螢|藥田|掀開草|蓋草|收陷|留陷/, 'pick'],
  [/打鐵|打造|修|搭|釘|敲|搬石/, 'forge'],
  [/烹|煮|熬|烤|煉|添炭/, 'cook'],
  [/澆|汲|打水|裝水|運水|潑水/, 'water'],
  [/扛|搬|挑|背人|運糧/, 'carry'],
  [/扒|撬|翻|搜|偷|摸|拆|找/, 'sneak'],
  [/歇|休息|聽書|說書|圍爐|祈|上香|供奉|默哀|守|坐|小睡|受/, 'sit']
];
function taGuess(label) { const s = String(label || ''); for (const [re, a] of TA_WORDS) if (re.test(s)) return a; return null; }

// 背包裡有沒有這樣工具：有就回 { id 工具圖, tint 成色 }；成色看那一把的品級（上品藍鋼、極品金）
function taHas(want, id) {
  const it = P.inv.find(typeof want === 'function' ? want : (x => x.id === want)); if (!it) return null;
  const g = gIdx(gradeOf(it)), top = GRADE_ORDER.length - 1;
  return { id, tint: g >= top ? 'jin' : g >= 2 ? 'gang' : 'fe' };
}
// 碎屑的顏色：對象是礦就用礦色、雪冰就白、樹就木與葉
const TA_COL = { wood: ['#c08a52', '#8a5a34', '#e0b880'], leaf: ['#d8f070', '#9ad04a', '#f0e080'], soil: ['#7a5536', '#a9744a', '#5a3f28'], snow: ['#f4f6fa', '#d6e0ea'],
  straw: ['#d9c58c', '#b89a5a'], fur: ['#8a7a6a', '#6a3a32'], spark: ['#ffd84a', '#fff6b0', '#ff9a3a'], steam: ['#ffffff', '#dfe8ee'], water: ['#8fc7f0', '#5aa2d6'], ore: ['#6e6878', '#544e5e'] };
function taCols(fx, k, label) {
  const o = k >= 0 ? OB[k] : 0, n = o && ODEF[o] ? ODEF[o].n : '';
  if ((fx === 'soil' || fx === 'ore') && /雪|冰/.test(label + n)) return TA_COL.snow;
  if (fx === 'ore' && k >= 0) {
    const N = NODE_AT[k], ok = N ? ORE_KEY()[N.o] : o === O.VEIN_FE ? 'fe' : null;
    if (ok) { const c = ORE_PAL[ok]; return [c.m, c.l, c.d]; }
    if (o === O.BONEDUST) return ['#e8e0c8', '#b8ae98'];
  }
  return TA_COL[fx] || TA_COL.soil;
}

/* ---------- 開始（act.js actRing 叫）：回傳掛在 ACT 上的狀態；推不出動作回 null ---------- */
function taStart(label, o, tgt) {
  const a = (o && o.anim) || taGuess(label), D = a && TA_ANIM[a]; if (!D) return null;
  const tl = D.tool ? D.tool() : null, f = (tl && D.fs && D.fs[tl.id]) || (D.tool && !tl ? TA_BARE : D.f || TA_BARE);
  let tx = P.x + ((P.face && (P.face[0] || P.face[1])) ? P.face[0] : P.fx || 1), ty = P.y + (P.face ? P.face[1] : 0);
  if (tgt) { if (tgt.length) [tx, ty] = tgt; else if (tgt.x !== undefined) { tx = tgt.x; ty = tgt.y; } }
  const dx = Math.sign(tx - P.x), dy = Math.sign(ty - P.y), k = inb(tx, ty) && OB[K(tx, ty)] && !(tx === P.x && ty === P.y) ? K(tx, ty) : -1;
  return { a, D, tool: tl, f, cyc: f.reduce((s, x) => s + x[5], 0), t0: performance.now(), tx, ty, k, fx: dx || P.fx || 1, up: !dx && dy < 0 ? 1 : 0,
    col: taCols(D.fx, k, label), last: -1, hits: 0, bare: !!(D.tool && !tl), lift: a === 'cook' && k >= 0 && OB[k] === O.FURNACE ? -6 : 0 };   // 灶台高：鍋在頭的高度，勺與蒸氣跟著抬
}
// 現在演的是什麼（給測試與別的檔問）：{ anim, tool, frame, hits } 或 null
function animNow() { const t = ACT && ACT.ta; if (!t) return null; const p = taFrame(t, performance.now()); return { anim: t.a, tool: t.tool ? t.tool.id : null, frame: p.i, hits: t.hits }; }

function taFrame(t, now) {
  const el = Math.max(0, now - t.t0), n = Math.floor(el / t.cyc); let r = el - n * t.cyc, i = 0;
  while (i < t.f.length - 1 && r >= t.f[i][5]) { r -= t.f[i][5]; i++; }
  return { i, n, fr: t.f[i] };
}
// 路人的動作：e.anim、DEF.anim；鐵匠白天站在鐵砧邊就敲
const TA_NPCS = new WeakMap();
function taNpc(e) {
  if (e.k === 'mon' || e.st === 's' || e.down || ANIM.has(e.id)) return null;
  let a = e.anim || (DEF[e.def] && DEF[e.def].anim);
  if (!a && e.k === 'npc' && e.st !== 'h') { const h = (S.t % 1440) / 60; if (h >= 7 && h < 18) for (const [dx, dy] of DIRS) if (inb(e.x + dx, e.y + dy) && OB[K(e.x + dx, e.y + dy)] === O.ANVIL) { a = 'forge'; break; } }
  const D = a && TA_ANIM[a]; if (!D) return null;
  let t = TA_NPCS.get(e);
  if (!t || t.a !== a) {
    const tl = D.tool ? (D.npc ? { id: D.npc, tint: 'fe' } : D.tool()) : null;   // 路人手上總有一把（不查他的背包）
    const f = (tl && D.fs && D.fs[tl.id]) || D.f;
    t = { a, D, tool: tl, f, cyc: f.reduce((s, x) => s + x[5], 0), t0: (e._seed || 0) * 7, k: -1, col: TA_COL[(DEF[e.def] && DEF[e.def].animCol) || D.fx] || TA_COL.soil, last: -1, hits: 0, npc: 1 };
    TA_NPCS.set(e, t);
  }
  const f = e.fx < 0 ? -1 : 1, ob = (d) => inb(e.x + d, e.y) && OB[K(e.x + d, e.y)];
  const ov = (d) => inb(e.x, e.y + d) && OB[K(e.x, e.y + d)], v = !ob(f) && !ob(-f) ? (ov(1) ? 1 : ov(-1) ? -1 : 0) : 0;
  t.fx = ob(f) || !ob(-f) ? f : -f; t.tx = v ? e.x : e.x + t.fx; t.ty = e.y + v; t.up = v < 0 ? 1 : 0;   // 面向旁邊有東西的那一邊（稻田、雪牆、鐵砧）
  return t;
}
// render.js drawEnt 叫：這個人這一格要不要演（主角看跑條、路人看 e.anim），要演就回 { t, fr }，擊中那一格的事也在這裡發
function taPose(e, now) {
  const t = e === P ? (ACT && ACT.ta) : (e.anim || e.k === 'npc' || (DEF[e.def] && DEF[e.def].anim)) ? taNpc(e) : null; if (!t) return null;
  if (e === P && ANIM.has(P.id) && ANIM.get(P.id).type === 'move') return null;   // 先演的那幾步：世界在走，人不動，但補間還沒走完就先別揮
  const p = taFrame(t, now);
  // 畫面慢的時候擊中那一格會整格跳過去，整段跑條沒有聲音與碎屑：主角的往回找最近經過的那一格補上
  let n = p.n, i = p.i; if (!t.npc) { while (i >= 0 && !t.f[i][6]) i--; if (i < 0 && n > 0) { n--; i = t.f.findLastIndex(f => f[6]); } }
  const id = n * 16 + i;
  if (i >= 0 && t.f[i][6] && t.last !== id) { t.last = id; t.hits++; taHit(t, e, now); }
  return { t, fr: p.fr };
}

/* ---------- 擊中：對象晃一下（礦閃一下）、碎屑、短音 ---------- */
let TA_JOLT = { k: -1, t: 0, dx: 0, flash: 0 };
const TA_PT = [];
function taHit(t, e, now) {
  const x = t.tx * 16 + 8 - t.fx * 3, y = t.ty * 16 + (({ wood: 9, spark: 6, steam: 4 })[t.D.fx] || 11), self = t.tx === e.x && t.ty === e.y;
  const hand = t.D.fx === 'water', sx = self || hand ? e.x * 16 + 8 + t.fx * (hand ? 11 : 7) : x, sy = hand ? e.y * 16 + 7 : self ? e.y * 16 + 13 : y;   // 水從桶口倒出來
  if (!t.npc) {
    if (t.k >= 0) TA_JOLT = { k: t.k, t: now, dx: t.up ? 0 : t.fx, flash: t.D.fx === 'ore' ? 1 : 0 };
    if (t.D.snd && typeof sfx === 'function') sfx(t.bare ? 'tap' : t.D.snd);   // 空手扳、空手挖：只有輕輕一聲
  } else if (Math.abs(sx - camx - VW / 2) > VW / 2 + 16 || Math.abs(sy - camy - VH / 2) > VH / 2 + 16) return;   // 畫面外的路人不撒碎屑
  const c = t.col, r = (i) => h2(t.hits, i, 1301), add = (vx, vy, g, life, col, s) => { if (TA_PT.length < 80) TA_PT.push({ x: sx, y: sy, vx, vy, g, life, t0: now, c: col, s: s || 1 }); };
  const back = -t.fx;   // 碎屑往主角這邊彈
  switch (t.D.fx) {
    case 'wood': for (let i = 0; i < 3; i++) add(back * (.015 + r(i) * .03), -.06 - r(i + 3) * .03, .0005, 420, c[i % c.length], i ? 1 : 2);
      if (!t.npc && r(9) < .45) TA_PT.push({ x: t.tx * 16 + 3 + r(8) * 10, y: t.ty * 16 - 8, vx: .006, vy: .012, g: 0, life: 900, t0: now, c: '#5f9a4a', s: 2, sway: 1 });   // 偶爾掉一片葉
      break;
    case 'ore': for (let i = 0; i < 3; i++) add(back * (.015 + r(i) * .035), -.06 - r(i + 3) * .03, .0005, 380, c[i % c.length], i ? 1 : 2);
      for (let i = 0; i < 2; i++) add((r(i + 6) - .5) * .12, -.05 - r(i + 7) * .06, .0002, 160, i ? '#fff6b0' : '#ffd84a'); break;
    case 'soil': for (let i = 0; i < 3; i++) add(back * (.02 + r(i) * .03), -.07 - r(i + 3) * .03, .0005, 420, c[i % c.length], i ? 1 : 2); break;
    case 'leaf': for (let i = 0; i < 3; i++) TA_PT.push({ x: sx + (i - 1) * 3, y: sy - 4, vx: (i - 1) * .012, vy: -.03, g: .00008, life: 800, t0: now + i * 50, c: c[i % c.length], s: 2, sway: 1, ol: 1 }); break;   // 描深框：草地上才看得見
    case 'straw': for (let i = 0; i < 3; i++) add(back * (.02 + r(i) * .03), -.05 - r(i + 3) * .04, .0003, 420, c[i % c.length]); break;
    case 'fur': add(back * .02, -.04, .0003, 300, c[0]); break;
    case 'spark': for (let i = 0; i < 4; i++) add((r(i) - .5) * .14, -.06 - r(i + 3) * .07, .0004, 260, c[i % c.length]); break;
    case 'steam': for (let i = 0; i < 4; i++) TA_PT.push({ x: t.tx * 16 + 4 + i * 3, y: t.ty * 16 + 3 + (t.lift || 0), vx: (i - 1.5) * .003, vy: -.022, g: 0, life: 1200, t0: now + i * 110, c: c[i & 1], s: 3, sway: 1, fade: 1 }); break;   // 鍋口一整排白氣
    case 'water': for (let i = 0; i < 4; i++) TA_PT.push({ x: sx, y: sy, vx: t.fx * (.01 + r(i) * .025), vy: .005, g: .0004, life: 300, t0: now + i * 40, c: c[i % c.length], s: i ? 1 : 2 }); break;
  }
}
// render.js drawObj 叫：被打中的那一格往旁邊晃 1 像素（只在擊中後一小段時間）
function taJolt(k) { return k === TA_JOLT.k && NOW - TA_JOLT.t < 110 ? TA_JOLT.dx : 0; }
function taFlash(k, im, x, y) { if (TA_JOLT.flash && k === TA_JOLT.k && NOW - TA_JOLT.t < 70) { vg.globalAlpha = .4; vg.drawImage(edgeOf(im), x, y); vg.globalAlpha = 1; } }

/* ---------- 畫：工具、手、身體位移（在 drawEnt 已經鏡射好的座標裡畫，臉朝右） ---------- */
function taDraw(spr, pose, look) {
  const [r, gx, gy, bx, by, , , alt] = pose.fr, t = pose.t, tool = alt ? { id: alt, tint: 'fe' } : r === null ? null : t.tool;
  const skin = xjrFist(look), up = (t.up ? -2 : 0) + (t.lift || 0);
  const ts = tool && taSpr(tool.id, tool.tint, r);
  const back = r === 6;   // 收到身後的那一格（割的起手）：工具在身體後面
  if (ts && back) vg.drawImage(ts.c, gx - ts.gx, gy - ts.gy + up);
  vg.drawImage(spr, bx, by);
  if (ts && !back) vg.drawImage(ts.c, gx - ts.gx, gy - ts.gy + up);
  const H = t.D.held; if (H) { const hs = taSpr(H[0], 'fe', 0); vg.drawImage(hs.c, H[1] - hs.gx + bx, H[2] - hs.gy + by + up); R(vg, OUT, H[1] - 1 + bx, H[2] - 1 + by + up, 3, 3); R(vg, skin, H[1] + bx, H[2] + by + up, 1, 1); }   // 另一手提的（採的籃子）跟著身體彎
  if (!t.D.nohand) { R(vg, OUT, gx - 1, gy - 1 + up, 3, 3); R(vg, skin, gx, gy + up, 1, 1); }   // 握著的手
}
// render.js draw 叫（人都畫完之後）：碎屑拋物線落下、時間到就消失
function taFx(now) {
  for (let i = TA_PT.length - 1; i >= 0; i--) {
    const p = TA_PT[i], t = now - p.t0; if (t > p.life) { TA_PT.splice(i, 1); continue; } if (t < 0) continue;
    const x = Math.round(p.x + p.vx * t + (p.sway ? Math.sin(t / 120) * 1.5 : 0) - camx), y = Math.round(p.y + p.vy * t + p.g * t * t / 2 - camy);
    if (p.fade) vg.globalAlpha = .85 * (1 - t / p.life);
    if (p.ol) R(vg, OUT, x - 1, y - 1, p.s + 2, p.s + 2);
    R(vg, p.c, x, y, p.s, p.s); vg.globalAlpha = 1;
  }
}

// 現成的路人：秋收割稻的人（season2.js）、雪封挖路的壯丁（evt_snow.js）。鐵匠不用設：白天站在鐵砧邊就敲（taNpc）
if (DEF.se_reap) DEF.se_reap.anim = 'reap';
for (const id in DEF) if (/^sn_d\d+$/.test(id)) Object.assign(DEF[id], { anim: 'dig', animCol: 'snow' });
