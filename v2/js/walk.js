'use strict';
/* V2-1B 人的動作：走路、站姿、手上的事。只是畫面：不改 S、P，不寫存檔，不用 rnd()；動作只看畫面那一圈的 now 與各人的 _seed。
 * render.js drawEnt 接四處：wklPose 算這一格（呼吸、轉頭、獸的小動作、走路的腳、白氣）、上面那張（斗笠）跟著頭、wklDraw 畫身體、wklPuff 畫白氣。
 * 手上的事：包 anim.js 的 taNpc——原本沒有動作的路人，白天站在作息的位置上就照行當（WKL_JOB）演 TA_ANIM 的一種；新加的動作種類也掛在 TA_ANIM。
 * 加一種行當：WKL_JOB 加一條 [職稱關鍵字, 動作]；加一種動作：TA_ANIM 加一條（工具圖在 art_walk.js）。
 * 測試要固定成靜止的一格：window.WKL_STILL = 1（只停呼吸、轉頭、獸的小動作與白氣；走路、手上的事照演）。 */

// 新的動作種類（格式見 anim.js 檔頭）。路人用，主角不會演到（TA_WORDS 沒加）
Object.assign(TA_ANIM, {
  sweep: { tool: () => ({ id: 'broom', tint: 'mu' }), f: [[5, 12, 13, 0, 1, 260], [4, 13, 13, 0, 1, 160], [3, 14, 13, 1, 1, 260], [4, 13, 13, 0, 1, 160]] },   // 掃帚左右掃
  pound: { tool: () => ({ id: 'pestle', tint: 'mu' }), held: ['mortar', 11, 13], f: [[4, 13, 5, 0, 0, 240], [4, 13, 8, 0, 1, 110], [4, 13, 7, 0, 1, 150]] },   // 一手扶臼、一手搗
  sew: { tool: () => ({ id: 'needle', tint: 'fe' }), held: ['cloth', 9, 12], f: [[2, 12, 12, 0, 1, 320], [1, 14, 9, 0, 1, 240], [2, 12, 12, 0, 1, 300], [1, 13, 10, 0, 1, 220]] },   // 針往上一拉
  wash: { f: [[null, 13, 14, 1, 2, 260], [null, 14, 13, 1, 2, 220], [null, 13, 14, 1, 2, 260], [null, 12, 14, 1, 2, 220]] },   // 彎腰搓
  wave: { f: [[null, 13, 6, 0, 0, 280], [null, 14, 5, 0, 0, 220], [null, 13, 6, 0, 0, 280], [null, 14, 5, 0, 0, 220], [null, 12, 12, 0, 0, 1600]] },   // 招手叫賣，停一下再招
  drill: { tool: () => ({ id: 'staff', tint: 'fe' }), f: [[0, 11, 11, 0, 0, 320], [2, 13, 10, 1, 0, 140], [2, 15, 10, 2, 0, 200], [1, 12, 10, 0, 0, 280]] },   // 收棍、往前戳
  fish: { tool: () => ({ id: 'rod', tint: 'fe' }), f: [[1, 13, 11, 0, 0, 1300], [1, 13, 12, 0, 0, 700]] },   // 竿子舉著，偶爾一抖
  fan: { tool: () => ({ id: 'fan', tint: 'fe' }), f: [[0, 13, 8, 0, 0, 340], [1, 14, 8, 0, 0, 340]] }
});

// 行當 → 動作：照 DEF 的 role（職稱）找第一個對上的；null＝不演（站崗、巡邏、看熱鬧、孩子、病人）。都沒對上、有店的就算帳
const WKL_JOB = [
  [/孩子|乞丐|守兵|守卒|門衛|衛兵|哨兵|烽燧|巡|差役|將軍|看客|來看|對手|病人|難民|路人|過路|逃|跪|信徒|拜|香期|迎親|閒逛|買菜|走散|跟著|朝聖|門房|門祝|守洞|守寨|守營|打手|跑腿|宗主|門主|堂主|當家|牢頭|被綁/, null],
  [/屠戶|皮匠|殮師|獵/, 'skin'],
  [/鐵匠|鐵鋪|爐頭|甲坊|銅器|匠|師傅|試機|車師/, 'forge'],
  [/老礦工/, 'fan'],   // 退下來的老礦工在廣場上歇著，不在石板上挖
  [/窯工|礦/, 'mine'],
  [/鹽工|屯田|種田|老農|藥農|媳婦/, 'dig'],
  [/藥師|藥鋪|大夫|醫|藥局|學徒/, 'pound'],
  [/洗衣|澡堂|浴場/, 'wash'],
  [/打水|井邊|水桶|水客/, 'water'],
  [/挑夫|腳夫|苦力|押貨|船工/, 'carry'],
  [/補網|織|縫|布販|繡|繅絲|燈籠|傀|女兒|婦|女人|婆婆/, 'sew'],
  [/漁|釣|撿魚石|撐篙/, 'fish'],
  [/粥|廚|炊餅|伙頭|熬|煉藥/, 'cook'],
  [/採藥|養蟲|餵/, 'pick'],
  [/廟祝|守墓|守莊|掃|夥計|僕役|知客|看籠|守祠|祀者|大祝/, 'sweep'],
  [/掌櫃|書吏|書辦|書記|卷宗|賬房|帳房|管事|執事|管糧|管圖|驗身|卜|倉官|軍需|典籍|市令|驛丞|算命|書生|經閣|書攤|里正|老闆|守糧/, 'write'],
  [/攤|販|貨郎|賣|魚婆|換貨|客商/, 'wave'],
  [/兵|操演|校尉|什長|都尉|伍長|百夫長|同袍|教頭|拳|弟子|箭師/, 'drill'],
  [/司火|守火|富家子|茶客|客人|閒坐|老漢|老人|圍爐|閒漢|村長|燻艾/, 'fan'],
  [/喝酒|擲骰|喝霧|坐霧|霧客|大母/, 'sit']
];
const WKL_ROLE = new Map();   // 職稱 → 動作（查過就記著）
function wklJob(d) {
  const r = d.role || ''; if (WKL_ROLE.has(r + '|' + !!d.shop)) return WKL_ROLE.get(r + '|' + !!d.shop);
  let a; for (const [re, x] of WKL_JOB) if (re.test(r)) { a = x; break; }
  if (a === undefined) a = d.shop ? 'write' : null;
  WKL_ROLE.set(r + '|' + !!d.shop, a); return a;
}
// 在不在自己做事的位置上：白天（6–19 時）、醒著、沒在追人逃跑、站在這個時辰作息那一格的活動範圍內。照 S.t 記著，一個時刻只算一次
const WKL_NIGHT = new Set(['wave', 'cook', 'sit', 'fan']);   // 夜裡也做的：夜市叫賣、灶上、閒坐
const WKL_AT = new WeakMap();
function wklAtWork(e) {
  let c = WKL_AT.get(e); if (c && c.t === S.t && c.x === e.x && c.y === e.y) return c.ok;
  let ok = false; const d = DEF[e.def], h = (S.t % 1440) / 60;
  if (d && d.sched && (h >= 6 && h < 19 || WKL_NIGHT.has(wklJob(d))) && e.st === 'n' && !e.follow && !e.down && !(d.sleep && inHours(h, d.sleep))) {
    const a = anchorOf(d, h); ok = !!a && Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]) <= a[3];
  }
  WKL_AT.set(e, c = { t: S.t, x: e.x, y: e.y, ok }); return ok;
}
// 有人跟他說話（頭上的按鈕開著）、被打中閃著：停手；說完再等三秒才接著做
const WKL_TALK = new WeakMap();
function wklBusy(e, now) {
  if ((typeof HEAD !== 'undefined' && HEAD && HEAD.e === e) || FLASH.has(e.id)) { WKL_TALK.set(e, now); return true; }
  const t = WKL_TALK.get(e); return t !== undefined && now - t < 3000;
}
const WKL_PX = new WeakMap();   // 每個人一個借殼（原型是那個人，只多一個 anim），交給原本的 taNpc 算動作與面向
{ const T0 = taNpc; window.WKL_TN0 = T0; taNpc = function (e) {   // WKL_TN0：測試量效能時換回原本的
  const now = performance.now(); if (wklBusy(e, now)) return null;
  const r = T0(e); if (r || e.k !== 'npc' || e.anim || !wklAtWork(e)) return r;
  const a = wklJob(DEF[e.def]); if (!a) return null;
  let q = WKL_PX.get(e); if (!q) WKL_PX.set(e, q = Object.create(e)); q.anim = a;
  return T0(q);
}; }

/* ---------- 站姿、走路、獸的小動作（drawEnt 叫） ---------- */
// 家畜的小動作：頭那一塊（x, y, w, h）往下點（雞啄地、貓舔爪），或尾巴那一塊上下甩（狗）。牛羊低頭吃草是 season3.js 的
const WKL_BEAST = { hen: ['peck', 7, 5, 9, 5], rooster: ['peck', 0, 0, 11, 8], cat: ['peck', 8, 5, 8, 6], dog: ['wag', 0, 6, 3, 5] };
const WKL = { b: 0, hx: 0, hc: 8, cut: 11, beast: 0, mv: -1, idle: null, ip: 0, puff: 0, kid: 0, sw: 0 };
let WKL_COLD = { t: -1, m: '', v: 0 };
function wklCold() {   // 冬天，或北山、崑崙（四季都冷）的戶外圖
  if (WKL_COLD.t !== S.t || WKL_COLD.m !== mapId()) { const M = MAPS[mapId()]; WKL_COLD = { t: S.t, m: mapId(), v: outdoors() && (TM.seasonOf(S.t) === 3 || COLD_HIGH.includes(M.region)) ? 1 : 0 }; }
  return WKL_COLD.v;
}
function wklPose(e, ap, now, spr, look) {
  const w = WKL, sd = e._seed || 0; w.b = w.hx = w.puff = w.ip = w.sw = 0; w.side = 0; w.mv = -1; w.idle = null;
  w.beast = !!look.spr; w.kid = look.kid ? 3 : 0; w.hc = 8 + w.kid; w.cut = w.beast ? 12 : 11 + (w.kid ? 1 : 0);
  if (look.mist || window.WKL_STILL) return w;
  // 白氣：冷天戶外的人，每三四秒一小團，從嘴邊往上飄、淡掉
  if (!w.beast && wklCold() && BIN[K(e.x, e.y)] < 0) { const per = 3200 + (sd * 17 % 1400), r = (now + sd * 41) % per; if (r < 700) w.puff = 1 - r / 700, w.pr = r / 700; }
  if (ap) return w;
  const mv = ANIM.get(e.id);
  if (mv) { if (mv.type === 'move' && w.beast) w.mv = ((now - mv.t0) / mv.dur < .5 ? 0 : 1) ^ ((e.x + e.y) & 1); return w; }   // 獸走一格：前後腳交替（人的腳 drawEnt 本來就會）
  if (e.st === 's') return w;
  const per = 1800 + (sd * 13 % 1100); w.b = (now + sd * 31) % per < per * .42 ? 1 : 0;   // 呼吸：每人一兩秒一次，照代號錯開
  if (!w.beast && e !== P) {   // 偶爾轉頭往旁邊看一下（七到十四秒一輪，六成的輪會轉）
    const P2 = 7000 + (sd * 7 % 7000), u = now + sd * 53, n = Math.floor(u / P2);
    if (u - n * P2 < 800 && h2(n, sd | 0, 977) < .6) w.hx = h2(n, sd | 0, 978) < .5 ? -1 : 1;
  }
  if (!w.beast) w.sw = (now + sd * 23) % (per * 2) < 420 ? 1 : 0;   // 側身站著：衣襬、髮尾動一下
  const B = e.k === 'ani' && WKL_BEAST[DEF[e.def] && DEF[e.def].spr];
  if (B && e.st === 'n') { const P3 = 3800 + (sd * 11 % 2400), r = (now + sd * 29) % P3; if (r < 1000) { w.idle = B; w.ip = ((r / 160) | 0) % 2; w.b = 0; } }
  return w;
}
// 從 s 的 (x, y, wd, ht) 那塊畫到偏移 (dx, dy) 的位置
// 人的方向：最後一步（或撞、出手）是橫的就側身，走上下就照舊正面背面；做事照對象在哪一邊。記在這裡，不寫進存檔
const CA_LAST = new WeakMap();
const caSide = (e) => !e.up && !!(e === P ? P.face && P.face[0] : CA_LAST.get(e));
// 回 charSprite 的 dir（art_char2.js 檔頭）；兩格地走完四格：跨、併、換腳跨、併，併腳那格上身高一格
function caPose(e, ap, mv, now, wk) {
  if (ap) { const t = ap.t; return t.up ? 1 : t.ty === e.y && t.tx !== e.x ? t.D.nohand ? 2 : 26 : 0; }
  if (mv && e !== P) CA_LAST.set(e, mv.type === 'move' ? mv.fx !== e.x && mv.fy === e.y : !!mv.dx);
  const d = e.up ? 1 : caSide(e) ? 2 : 0; if (d === 2) { wk.hx = 0; wk.side = 1; }
  if (mv && mv.type === 'move') { const f = ((now - mv.t0) / mv.dur < .5 ? 1 : 2) + ((e.x + e.y) & 1) * 2; if (!(f & 1)) { wk.b = 1; wk.cut = 14; wk.hc = 14; } return d + 4 * f; }
  return d === 2 && wk.sw ? 22 : d;
}
// 側身做事：肩膀到握著的手畫一截袖子（工具、手是 anim.js taDraw 畫的）
function caReach(ap, look) {
  const [, gx, gy, bx, by] = ap.fr;
  const t = caTone(look.body === 'bare' ? SKIN[look.skin || 0] : look.cloth || '#888'), y1 = gy + (ap.t.lift || 0), x0 = 8 + bx, y0 = 10 + by, n = Math.max(Math.abs(gx - 2 - x0), Math.abs(y1 - y0), 1), pt = [];
  for (let i = 0; i <= n; i++) pt.push([Math.round(x0 + (gx - 2 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n)]);
  while (pt.length > 1 && pt[pt.length - 1][1] < 9 + by) pt.pop();   // 舉過頭的只畫到肩，不蓋住臉
  for (const [x, y] of pt) if (x > 9) R(vg, OUT, x - 1, y - 1, 3, 4);
  for (const [x, y] of pt) { R(vg, t[2], x, y, 1, 1); R(vg, t[0], x, y + 1, 1, 1); }
}
const wklCut = (s, x, y, wd, ht, dx, dy) => { if (wd > 0 && ht > 0) vg.drawImage(s, x, y, wd, ht, x + dx, y + dy, wd, ht); };
function wklDraw(s, w) {
  if (w.mv >= 0) {   // 獸走路：腿那三列，前半、後半輪流抬一格
    wklCut(s, 0, 0, 16, 13, 0, 0); wklCut(s, 0, 13, 8, 3, 0, -(w.mv ? 1 : 0)); wklCut(s, 8, 13, 8, 3, 0, -(w.mv ? 0 : 1)); return;
  }
  if (w.idle) {   // 那一塊挖出來另外畫，其餘照舊
    const [k, x, y, wd, ht] = w.idle, dx = k === 'peck' ? 1 : 0, dy = k === 'peck' ? 1 + w.ip : w.ip ? -1 : 1;
    wklCut(s, 0, 0, x, 16, 0, 0); wklCut(s, x + wd, 0, 16 - x - wd, 16, 0, 0); wklCut(s, x, 0, wd, y, 0, 0); wklCut(s, x, y + ht, wd, 16 - y - ht, 0, 0);
    wklCut(s, x, y, wd, ht, dx, dy); return;
  }
  if (!w.b && !w.hx) { vg.drawImage(s, 0, 0); return; }
  const c = w.cut, h = w.beast ? -1 : w.hc;   // 腳那幾列不動；上身抬一格；頭再往旁邊偏一格
  wklCut(s, 0, c, 16, 16 - c, 0, 0);
  wklCut(s, 0, h + 1, 16, c + 1 - (h + 1), 0, -w.b);
  if (h >= 0) wklCut(s, 0, 0, 16, h + 1, w.hx, -w.b);
}
function wklPuff(w) {
  if (!w.puff) return;
  const x = 10 + w.side * 3 + Math.round(w.pr * 3), y = 8 + w.kid - Math.round(w.pr * 3);
  const a0 = vg.globalAlpha; vg.globalAlpha = a0 * .75 * w.puff; R(vg, '#eef3f8', x, y, 2, 1); R(vg, '#eef3f8', x + 1, y - 1, 1, 1); if (w.pr > .3) R(vg, '#eef3f8', x + 2, y, 1, 1); vg.globalAlpha = a0;
}
// 騎著往左右走：人也側身（art_mount.js 的 drawRider 只會要正面、背面，這裡換成側面）
{ const DR0 = drawRider; drawRider = function (p, now) {
  if (mtDir() > 1) return DR0(p, now);
  const cs = charSprite, ct = charTop; charSprite = (l) => cs(l, 2); charTop = (l) => ct(l, 2);
  try { return DR0(p, now); } finally { charSprite = cs; charTop = ct; }
}; }
