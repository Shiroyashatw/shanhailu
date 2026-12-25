'use strict';
/* V2-9A 人物動作第二輪：坐臥吃睡、天氣反應、打鬥的姿勢、各族的小動作、撞上熟人與看熱鬧的反應、頭上的表情泡泡。
 * 只是畫面：不改 S、P、不寫存檔、不用 rnd()；照 now、各人的 _seed、S.t（天氣、作息）決定。人的狀態記在 WeakMap，換圖就散。
 * 接線：render.js drawEnt 三處（yaLook 換樣子、yaRest 躺著坐倒的、名牌與泡泡之外都在原本的變換裡畫）；其餘包一層：
 *   taPose／taDraw（坐姿、吃喝）、wklPose（這一格的狀態）、wklDraw（頂風）、wklPuff（身體畫完後的手與小東西）、caPose（雨中小跑）、
 *   drawEnt（位移與面向）、UI.bump／cdHit（出手、挨打、閃、擋）、UI.interact（打招呼）、seeTags（泡泡）、xeLamps（霧裡的提燈）、rpos（夸父的腳步）。
 * window.YA_OFF = 1 整層不演（量效能、比對用）；window.WKL_STILL = 1 固定成靜止的一格（坐臥照坐臥，不動）。
 * 小圖與零件在 art_anim2.js。 */
const YA = { SEAT: 1, GREET: 1100, HIT: 300, SWING: 300, DODGE: 320, BLOCK: 380, NEAR: 7, STEP: 5, BMAX: 4, BMS: 1700, BGAP: 14000, WET: 120, ANGRY: 4, ANGRY_MS: 8000 };
const yaStill = () => !!window.WKL_STILL;

/* ---------- 天氣：同一刻只算一次 ---------- */
let YA_WX = { k: '' }, YA_WXF = 0;   // YA_WXF：這一圈畫面已經核對過了（seeTags 每圈清一次）
function yaWx() {
  if (YA_WXF && YA_WX.k) return YA_WX; YA_WXF = 1;
  const k = S.t + '|' + CUR_MAP + '|' + wxNow(); if (YA_WX.k === k) return YA_WX;
  const wx = wxNow(), out = outdoors(), h = (S.t % 1440) / 60, w = SHL_TIME.windAt(S.t), wet = (x) => x === 'rain' || x === 'downpour', rain = out && wet(wx);
  let after = rain; for (let i = 30; out && !after && i <= YA.WET; i += 30) after = wet(SHL_TIME.weatherHere(S.t - i));
  return (YA_WX = { k, rain, after, snow: out && (wx === 'snow' || wx === 'blizzard'), hot: out && wx === 'clear' && h >= 10 && h < 17 && (SEASON === 1 || CUR_MAP === 'yanzhou') && !COLD_HIGH.includes(MAPS[CUR_MAP].region),
    wind: out && w.level >= 2 ? ({ E: -1, W: 1 }[w.dir] || 1) : 0 });
}
const yaOpen = (e) => BIN[K(e.x, e.y)] < 0;

/* ---------- 坐：照作息站在椅凳上、挨著長椅，或在茶攤酒肆閒坐的人 ----------
 * 回 { kind chair／floor, dx, dy 往椅子挪幾像素, stool 自己帶小凳, tx, ty 面前的桌子, eat 吃喝什麼 } 或 null。同一刻同一格只算一次 */
const YA_SEATS = new Map(), YA_CUSH = new Set([O.MAT, O.QQ_MAT, O.FR_MAT, O.DS_MAT, O.ZD_MAT]), YA_AT = new WeakMap();
for (const n of ['CHAIR', 'BENCH', 'STOOL', 'SE_STOOL', 'YBCHAIR', 'SS3_PEW', 'HM_CHAIR', 'HM_BENCH', 'WG3_SIT']) if (O[n] !== undefined) YA_SEATS.set(O[n], 1);
const YA_OWN = /茶棚的老人|茶客|喝酒|酒客|喝霧/;   // 這幾種人手邊沒桌子也自己搬張小凳坐著喝
const YA_LEISURE = /茶客|客人|閒坐|老漢|老人|圍爐|閒漢|富家子|喝酒|酒客|擲骰|喝霧|病人|候診|聽書|老婦|村長/, YA_DRINK = /茶|酒|壺|缸/, YA_TABLE = /桌|案板|茶|酒|食|粥|湯/;
const yaObN = (x, y) => { const o = inb(x, y) && OB[K(x, y)]; return o && ODEF[o] ? ODEF[o].n || '' : ''; };
function yaSeat(e) {
  const c0 = YA_AT.get(e); if (c0 && c0.t === S.t && c0.x === e.x && c0.y === e.y && c0.st === e.st && c0.m === CUR_MAP) return c0.r;
  const r = yaSeatOf(e); YA_AT.set(e, { t: S.t, x: e.x, y: e.y, st: e.st, m: CUR_MAP, r }); return r;
}
function yaSeatOf(e) {
  const d = DEF[e.def]; if (e.k !== 'npc' || !d || e.st !== 'n' || e.follow || e.down || e.dead || isHostile(e) || !(d.look || d.job)) return null;
  const k = K(e.x, e.y), role = d.role || '', kid = childIs(e), h = (S.t % 1440) / 60, lazy = YA_LEISURE.test(role);
  let r = null;
  if (YA_SEATS.has(OB[k])) r = { kind: 'chair', dx: 0, dy: -1 };
  else if (YA_CUSH.has(OB[k])) r = { kind: 'floor', dx: 0, dy: 0 };
  else if (!d.guard && d.sched && yaHome(e, d, h)) {
    const free = !d.shop && (lazy || !wklJob(d) || wklJob(d) === 'sew' || wklJob(d) === 'fan' || yaMeal(h));
    if (free) for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]]) {   // 椅子在南邊的不坐：會被椅子擋住
      const x = e.x + dx, y = e.y + dy; if (!inb(x, y) || !YA_SEATS.has(OB[K(x, y)]) || entAt(x, y) || (P.x === x && P.y === y)) continue;
      if (S.ents.some(o => o !== e && !o.dead && Math.abs(o.x - x) + Math.abs(o.y - y) === 1 && String(o.id) < String(e.id) && o.st === 'n' && o.k === 'npc')) continue;   // 一張椅子一個人：旁邊還有人就讓代號小的坐
      r = { kind: 'chair', dx: dx * 13, dy: dy * 11 }; break;
    }
    if (!r && lazy && (YA_OWN.test(role) || DIRS.some(([dx, dy]) => YA_TABLE.test(yaObN(e.x + dx, e.y + dy))))) r = { kind: 'chair', dx: 0, dy: 0, stool: 1 };
  }
  if (!r) return null;
  let tn = ''; r.tx = e.x; r.ty = e.y;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = yaObN(e.x + dx, e.y + dy); if (YA_TABLE.test(n)) { r.tx = e.x + dx; r.ty = e.y + dy; tn = n; break; } }
  // 吃喝：桌上有東西才吃。孩子只吃饅頭；飯點吃飯，其餘時候喝（茶、酒看不出分別，都是一隻杯子）
  if (YA_OWN.test(role) && !tn) r.eat = kid ? 'bun' : 'cup';
  else if (tn && (lazy || yaMeal(h) || /酒|茶/.test(role))) r.eat = kid ? 'bun' : yaMeal(h) && !YA_DRINK.test(tn) ? ((e._seed || 0) & 1 ? 'bowl' : 'bun') : 'cup';
  return r;
}
const yaMeal = (h) => (h >= 6 && h < 8) || (h >= 11 && h < 13) || (h >= 17 && h < 19.5);
function yaHome(e, d, h) { const a = anchorOf(d, h); return !!a && Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]) <= a[3] && !(d.sleep && inHours(h, d.sleep)); }

// 你自己：跑條是歇、等、釣魚，或拉竿的面板開著，或在營火邊停了三秒不動
// 按 R 歇一小時、露宿是一下子過完的，沒有跑條：歇完還坐著 2.5 秒，走開就站起來
let YA_SITTO = [-1, -1, 0];
const yaSitted = (t0) => { if (S.t > t0 && !S.over) YA_SITTO = [P.x, P.y, performance.now() + 2500]; };
{ const R0 = rest; rest = function () { const t = S.t, r = R0.apply(this, arguments); yaSitted(t); return r; }; }
{ const C0 = campSleep; campSleep = function () { const t = S.t, r = C0.apply(this, arguments); yaSitted(t); return r; }; }
let YA_ME = { x: -1, y: -1, t: 0 };
function yaMeSeat(now) {
  const t = ACT && ACT.ta;
  if (ACT && (t ? t.a === 'sit' : /釣|等|睡|露宿/.test(ACT.label || ''))) return yaMeSpot(/釣/.test(ACT.label || '') ? 1 : 0);
  if (PANEL && PANEL.F && PANEL.F.lim) return yaMeSpot(1);
  if (now < YA_SITTO[2] && YA_SITTO[0] === P.x && YA_SITTO[1] === P.y && !P.stance) return yaMeSpot(0);
  if (YA_ME.x !== P.x || YA_ME.y !== P.y || ACT || ANIM.has(P.id) || PANEL && !P._camp) { YA_ME = { x: P.x, y: P.y, t: now }; return null; }
  return now - YA_ME.t > 3000 && !P.stance && fireNear(P.x, P.y) && !dangerNear() ? yaMeSpot(0) : null;
}
function yaMeSpot(rod) { const f = P.face || [1, 0]; return { kind: YA_SEATS.has(OB[K(P.x, P.y)]) ? 'chair' : 'floor', dx: 0, dy: 0, tx: P.x + f[0], ty: P.y + f[1], rod }; }

/* ---------- 坐著的那一格：接在 anim.js 的 taPose、taDraw ---------- */
const yaBowish = (h) => /^(bow|yq_lb|yq_xb)/.test(h);   // 弓弩揮的時候不轉（後兩種在 art_weapon2.js）
const YA_SITD = { nohand: 1 }, yaBy = (look) => (look.kid ? 1 : 3);
const YA_RODF = [[1, 13, 11, 0, 0, 1300], [1, 13, 12, 0, 0, 700]];
{ const T0 = taPose; taPose = function (e, now) {
  if (window.YA_OFF || e.k === 'mon' || e.k === 'ani') return T0(e, now);
  if (e !== P && yaLookAt(e, now)) { T0(e, now); return null; }   // 看熱鬧、跟你打招呼：手上的事先停（照舊叫一次，它要記幾時說完話）
  const s = e === P ? yaMeSeat(now) : ANIM.has(e.id) ? null : yaSeat(e); if (!s) return T0(e, now);
  if (e === P && typeof mountRiding === 'function' && mountRiding()) return T0(e, now);
  const look = e === P ? plook() : eLook(e); if (look.spr || look.mist) return T0(e, now);
  const p = e === P || s.eat ? null : T0(e, now), by = yaBy(look);
  const w = e !== P && !p && wklBusy(e, now), lat = s.ty === e.y && s.tx !== e.x, up = !lat && s.ty < e.y && !s.eat && s.tx === e.x ? 1 : 0;
  // 坐著做事（記帳、縫補、搧風）：照原本的動作，往下移就好
  if (p && /^(write|sew|fan|pound)$/.test(p.t.a)) return { t: p.t, fr: yaDown(p.fr, by), ya: s };
  const sd = e._seed || 0, u = (now + sd * 37) % 4200, up2 = !w && !yaStill() && s.eat && (u < 700 || (u >= 1100 && u < 1800)), b = !yaStill() && (now + sd * 31) % 2600 < 1000 ? 1 : 0;
  let rod = null, g = null; if (s.rod) { rod = { id: 'rod', tint: 'fe' }; g = YA_RODF[!yaStill() && now % 2000 >= 1300 ? 1 : 0]; }
  const fx = lat ? Math.sign(s.tx - e.x) : e.fx < 0 ? -1 : 1;
  return { t: { a: 'yasit', D: YA_SITD, tool: rod, tx: s.tx, ty: s.ty, fx, up, lift: 0 }, fr: g ? yaDown(g, by) : [null, 0, 0, 0, by, 0], ya: s, eat: s.eat ? (up2 ? 2 : 1) : 0, b: s.eat || s.rod ? 0 : b };
}; }
const YA_DOWN = new Map();
function yaDown(fr, by) { const k = by, M = YA_DOWN.get(fr) || (YA_DOWN.set(fr, []), YA_DOWN.get(fr)); return M[k] || (M[k] = Object.assign(fr.slice(), { 2: fr[2] + by, 4: by })); }
{ const D0 = taDraw; taDraw = function (spr, pose, look) {
  const s = pose.ya; if (!s) return D0(spr, pose, look);
  const t = pose.t, by = pose.fr[4], d = t.up ? 1 : t.ty === YA_C.e.y && t.tx !== YA_C.e.x ? 2 : 0, sit = yaSitSpr(spr, look, d, s.kind);
  if (s.stool) yaStool(1, 12);
  if (t.a !== 'yasit') return D0(sit, pose, look);
  vg.drawImage(sit, 0, by);
  if (pose.b) { vg.drawImage(spr, 0, 0, 16, look.kid ? 12 : 10, 0, by - 1, 16, look.kid ? 12 : 10); }   // 呼吸：上身抬一格
  if (t.tool) { yaArm(look, 9, 10 + by, 12, pose.fr[2]); const ts = taSpr('rod', 'fe', pose.fr[0]); vg.drawImage(ts.c, 13 - ts.gx, pose.fr[2] - ts.gy); yaFist(look, 12, pose.fr[2]); return; }
  if (!pose.eat || t.up) return;
  const m = pose.eat === 2, X = d === 2 ? (m ? 12 : 13) : m ? 8 : 12, Y = (look.kid ? 11 : m ? 8 : 10) + by;
  yaArm(look, d === 2 ? 8 : 11, (look.kid ? 12 : 10) + by, d === 2 ? X - 2 : X + 1, Y + 2);
  yaFood(s.eat, X - (s.eat === 'cup' ? 1 : 2), Y - 1);
}; }

/* ---------- 床上的、睡著的、被打倒的（render.js drawEnt 叫；畫了就回 true） ---------- */
const YA_COL = new Map();
function yaBedCol(e) {   // 被子的顏色照床的小圖取
  const k = K(e.x, e.y), s = OBJSPR[O.BED], im = s.v[variantOf(O.BED, e.x, e.y, k) % s.v.length][0]; let c = YA_COL.get(im);
  if (!c) { const n = {}, d = im.getContext('2d').getImageData(3, 12, im.width - 6, 5).data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) { const q = '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''); n[q] = (n[q] || 0) + 1; } YA_COL.set(im, c = caTone(Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '#6a7aa8')); }
  return c;
}
const YA_SHUT = new WeakMap();
function yaShut(look) { let v = YA_SHUT.get(look); if (!v) { v = Object.assign({}, look, { eye: 'closed' }); delete v.hand; delete v.back; YA_SHUT.set(look, v); } return v; }
function yaRest(e, look, sx, sy, now) {
  if (window.YA_OFF || e === P || look.spr || look.mist || !(look.head || look.body)) return false;
  const o = OB[K(e.x, e.y)], sleep = e.st === 's';
  if (e.down && o !== O.BED) {   // 打架輸的：坐在地上暈圈圈；迷昏、敲昏、路倒的照舊躺著
    if (e.down.how !== 'fight') return false;
    const L = yaShut(look), dy = sy - 3; R(vg, 'rgba(20,16,30,.28)', sx + 2, sy + 13, 12, 2);
    yaSitDraw(L, sx, dy, e.fx); yaDizzy(sx + 8, dy + (look.kid ? 4 : 2) + xjrDy(look), yaStill() ? 0 : now); return true;
  }
  if (!sleep) return false;
  let L = yaShut(look);
  if (o === O.BED) { if (XJR_HATS.test(L.head || '')) L = yaVar(L, 'nohat', { head: 'short' });   // 睡覺脫帽
     yaBedDraw(charSprite(L, 0), charTop(L, 0), sx, sy - 4 - (look.kid ? 2 : xjrDy(look)), yaBedCol(e), !yaStill() && (now + (e._seed || 0) * 31) % 3200 < 1400 ? 1 : 0); return true;
  }
  if (o === O.BEDROLL || YA_CUSH.has(o)) return false;   // 鋪蓋、草蓆：照舊只露出頭
  R(vg, 'rgba(20,16,30,.28)', sx + 2, sy + 13, 12, 2); yaSitDraw(L, sx, sy - 3, e.fx); return true;   // 沒有床的：靠著坐著睡
}
function yaSitDraw(L, sx, dy, fx) {
  const by = yaBy(L), s = charSprite(L, 0), t = charTop(L, 0);
  vg.save(); if (fx < 0) { vg.translate(sx + 16, dy); vg.scale(-1, 1); } else vg.translate(sx, dy);
  if (t) vg.drawImage(t, 0, by - t.h); vg.drawImage(yaSitSpr(s, L, 0, 'floor'), 0, by); vg.restore();
}

/* ---------- 這一刻的樣子：雨天的斗笠、各族小動作的格、出手時手上的兵器另外畫 ---------- */
const YA_VAR = new WeakMap();
function yaVar(look, k, o) { let M = YA_VAR.get(look); if (!M) YA_VAR.set(look, M = {}); return M[k] || (M[k] = Object.assign({}, look, o)); }
const yaCover = (e, look) => { const h = (e._seed || 0) * 7 | 0; return XJR_HATS.test(look.head || '') || look.kid ? h % 2 : h % 10 < 6 ? 2 : 1; };   // 2 戴斗笠、1 舉手遮頭、0 不管（戴著帽的一半、孩子一半）
function yaPhase(e, look, now) {   // 狐尾、狐耳、羽翼、機關臂、白民的袖
  const u = now + (e._seed || 0) * 41;
  if (look.race === 'fox') return u % 7300 < 260 ? 3 : [0, 1, 0, 2][(u / 420 | 0) % 4];
  if (look.race === 'yumin') { const r = u % 5200; return r < 720 ? [1, 2, 1, 2, 1, 0][r / 120 | 0] : 0; }
  if (look.race === 'qigong') { const r = u % 4600; return r < 1100 ? [1, 2, 2, 1, 0][r / 220 | 0] : 0; }
  if (look.race === 'baimin') return yaOpen(e) ? [0, 1, 2, 1][(u / (yaWx().wind ? 170 : 380) | 0) % 4] : 0;
  return 0;
}
function yaLook(e, look, now) {
  if (window.YA_OFF || look.spr || look.mist || !(look.head || look.body)) return look;
  let L = look; YA_C.arm = null;
  if (e !== P && e.k === 'npc' && yaWx().rain && yaOpen(e) && e.st === 'n' && yaCover(e, look) === 2) L = yaVar(L, 'hat', { head: 'douli' });
  if (L.race && !yaStill() && e.st !== 's') { const q = yaPhase(e, L, now); if (q) L = yaVar(L, 'q' + q, { yq: q }); }
  if (e === P ? P.defend : e.guard) if (L.arm === 'shield' || L.back === 'shield') L = yaVar(L, 'gd', { arm: null, back: L.back === 'shield' ? null : L.back });   // 盾由 yaGuard 舉到身前
  const a = L.hand && !yaBowish(L.hand) && CH_HAND[L.hand] && yaAct(e, now); if (a && a.k === 'swing') { YA_C.arm = L; L = chNoHand(L); }   // 記著原本那一身：兵器由 yaActHand 畫
  return L;
}

/* ---------- 打鬥：出手、挨打、閃、擋。記一筆 { k, t0, dx, dy 對方在哪一邊 } ---------- */
const YA_ACT = new WeakMap(), YA_MS = { swing: YA.SWING, hit: YA.HIT, dodge: YA.DODGE, block: YA.BLOCK, greet: YA.GREET };
const yaPut = (e, k, dx, dy, t0) => { if (e && !e.dead) YA_ACT.set(e, { k, t0: t0 || performance.now(), dx: Math.sign(dx || 0), dy: Math.sign(dy || 0) }); };
function yaAct(e, now) { const a = YA_ACT.get(e); return !a || window.YA_OFF || now >= a.t0 + YA_MS[a.k] || now < a.t0 - 400 ? null : now < a.t0 ? null : a; }
{ const B0 = UI.bump; UI.bump = function (e, dx, dy) { yaPut(e, 'swing', dx, dy); return B0.apply(this, arguments); }; }
{ const H0 = cdHit; cdHit = function (k, a, b, hit) {   // 每一手的結果都會經過這裡（art_fx2.js）：打中、落空都看得出來
  const at = H0.apply(this, arguments), e = P.x === b.x && P.y === b.y ? P : entAt(b.x, b.y); if (!e || P._away) return at;
  const f = FLOATS[FLOATS.length - 1], held = e === P ? P.defend || (f && f.text === '擋下') : e.guard;
  yaPut(e, held ? 'block' : hit ? 'hit' : 'dodge', a.x - b.x, a.y - b.y, at); yaScare(e); return at;
}; }
// 打起來了：附近不相干的人冒一個「！」
function yaScare(who) { for (const e of S.ents) if (e !== who && yaCiv(e) && e.st === 'n' && mdist(e, who) <= 5 && yaEmote(e, 'bang')) return; }
const yaCiv = (e) => !e.dead && e.k === 'npc' && !DEF[e.def].guard && !isHostile(e) && !e.follow && !e.down;
// 這一手讓整個人挪幾像素
function yaActOff(a, now) {
  const u = (now - a.t0) / YA_MS[a.k];
  if (a.k === 'hit') { const s = (u < .35 ? 3 : u < .7 ? 2 : 1); return [-a.dx * s + (u > .35 && u < .85 ? ((now / 45 | 0) % 2 ? 1 : 0) : 0), -a.dy * s]; }
  if (a.k === 'dodge') { const s = Math.round(Math.sin(Math.min(1, u * 1.15) * Math.PI) * 6); return a.dx ? [-a.dx * (s >> 1), -s] : [s, -a.dy * (s >> 1)]; }
  if (a.k === 'block') return u < .3 ? [-a.dx, -a.dy] : [0, 0];
  if (a.k === 'swing' && u < .22) return [-a.dx * 2, -a.dy];   // 先往後收一下，再照原本的往前一小步
  return [0, 0];
}

/* ---------- 看哪裡：跟你說話、鎮上的動靜、你亮出兵器 ---------- */
let YA_STIR = { k: '', a: [] };
function yaStirs() {
  const k = S.t + CUR_MAP; if (YA_STIR.k !== k) YA_STIR = { k, a: S.stir && S.stir.ev && S.stir.ev.length ? S.ents.filter(e => e.sev && !e.dead && e.sr !== 'crowd').map(e => [e.x, e.y]) : [] };
  return YA_STIR.a;
}
// 該朝哪一邊：[dx, dy] 或 null。動靜：每八秒看三秒
function yaLookAt(e, now) {
  if (e.k !== 'npc' || e.st !== 'n' || e.sev || ANIM.has(e.id) || yaStill()) return null;
  if (HEAD && HEAD.e === e) return [P.x - e.x, P.y - e.y];
  const a = yaAct(e, now); if (a) return a.k === 'greet' ? [a.dx, a.dy] : null;
  const A = yaStirs(); if (!A.length || DEF[e.def].guard && e._law || (now + (e._seed || 0) * 29) % 8000 > 3000) return null;
  let b = null, bd = YA.NEAR + 1; for (const [x, y] of A) { const d = Math.abs(x - e.x) + Math.abs(y - e.y); if (d && d < bd) { bd = d; b = [x - e.x, y - e.y]; } }
  if (b) yaEmote(e, 'bang'); return b;
}
const YA_OFF2 = new WeakMap();   // 每個人現在挪了幾像素：慢慢挪過去，不跳
function yaSlide(e, x, y, now) {
  let o = YA_OFF2.get(e); if (!o) { if (!x && !y) return [0, 0]; YA_OFF2.set(e, o = { x: 0, y: 0, t: now }); }
  const n = Math.min(1, Math.max(0, now - o.t) / 120); o.t = now; o.x += (x - o.x) * n; o.y += (y - o.y) * n; if (Math.abs(x - o.x) + Math.abs(y - o.y) < .3) { o.x = x; o.y = y; }
  if (!x && !y && !o.x && !o.y) YA_OFF2.delete(e); return [Math.round(o.x), Math.round(o.y)];
}
let YA_QUAKE = 0;
const YA_FEET = new WeakMap();
{ const D0 = drawEnt; drawEnt = function (e, p, now) {
  const vx = p[0] * 16 - camx, vy = p[1] * 16 - camy;   // 看不到的不必算
  if (window.YA_OFF || vx < -32 || vy < -32 || vx > VW + 16 || vy > VH + 32 || e.dead || e.k === 'ani' || e.pw || (e === P && typeof mountRiding === 'function' && mountRiding())) return D0.apply(this, arguments);
  if (e._seed === undefined) e._seed = Math.random() * 1000;
  let ox = 0, oy = 0; const a = yaAct(e, now), mv = ANIM.has(e.id);
  if (a) [ox, oy] = yaActOff(a, now);
  if (e === P || e.k !== 'npc') return D0.call(this, e, ox || oy ? [p[0] + ox / 16, p[1] + oy / 16, p[2]] : p, now);
  const s = mv || e.st !== 'n' ? null : yaSeat(e);
  if (s) { ox += s.dx; oy += s.dy; }
  else if (e.st === 'n') {
    const back = P.stance && yaCiv(e) && !mv && mdist(e, P) <= 2 && !(HEAD && HEAD.e === e), q = yaStill() ? [0, 0] : yaSlide(e, back ? Math.sign(e.x - P.x) * YA.STEP : 0, back ? Math.sign(e.y - P.y) * YA.STEP : 0, now); ox += q[0]; oy += q[1];
    if (mv && e.race !== 'x' && DEF[e.def].race === 'kuafu') yaStomp(e, now);
    // 毛民抖毛：下雨時與雨停後兩小時內，每六秒抖半秒
    if (!mv && !yaStill() && DEF[e.def].race === 'maomin' && yaWx().after && yaShake(e, now)) ox += (now / 50 | 0) % 2 ? 1 : -1;
  }
  const f = yaLookAt(e, now) || (P.stance && !s && yaCiv(e) && !mv && e.st === 'n' && mdist(e, P) <= 2 ? [P.x - e.x, P.y - e.y] : null), fx = e.fx, up = e.up, la = CA_LAST.get(e);
  if (f && (f[0] || f[1])) { const lat = Math.abs(f[0]) >= Math.abs(f[1]); if (f[0]) e.fx = Math.sign(f[0]); e.up = !lat && f[1] < 0 ? 1 : 0; CA_LAST.set(e, lat); }
  try { return D0.call(this, e, ox || oy ? [p[0] + ox / 16, p[1] + oy / 16, p[2]] : p, now); } finally { if (f) { e.fx = fx; e.up = up; CA_LAST.set(e, la); } }
}; }
const yaShake = (e, now) => (now + (e._seed || 0) * 43) % 6000 < 520;
// 夸父走一步：腳邊揚一點塵，你在三格內時地面往下一沉
function yaStomp(e, now) {
  const m = ANIM.get(e.id); if (!m || m.type !== 'move' || yaStill() || (now - m.t0) / m.dur < .5 || YA_FEET.get(e) === m.t0) return; YA_FEET.set(e, m.t0);
  for (const s of [-1, 1]) if (TA_PT.length < 80) TA_PT.push({ x: e.x * 16 + 8 + s * 5, y: e.y * 16 + 13, vx: s * .02, vy: -.012, g: .00004, life: 320, t0: now, c: '#d8c8a8', s: 2 });
  if (Math.max(Math.abs(e.x - P.x), Math.abs(e.y - P.y)) <= 3 && now - YA_QUAKE > 900) YA_QUAKE = now;
}
// 只往上挪：列的順序是照 y 取整往上進位的，往下會跳一列
{ const R0 = rpos; rpos = function (e, now) { const p = R0(e, now); if (e === P && YA_QUAKE && now - YA_QUAKE < 70 && now >= YA_QUAKE && !window.YA_OFF && !yaStill()) p[1] -= 1 / 16; return p; }; }

/* ---------- 身體畫完之後的手、汗、水花（座標：臉朝右的小人；wklPuff 是 drawEnt 變換裡的最後一筆） ---------- */
const YA_C = { e: null, ap: null, look: null, now: 0, dir: 0, fire: 0, arm: null };
{ const W0 = wklPose; wklPose = function (e, ap, now, spr, look) {
  const w = W0.apply(this, arguments); YA_C.e = e; YA_C.ap = ap; YA_C.look = look; YA_C.now = now; YA_C.dir = 0; YA_C.fire = 0;
  if (window.YA_OFF || yaStill() || w.beast || look.mist) return w;
  if (look.race === 'yanhuo') { const r = (now + (e._seed || 0) * 41) % 2900; YA_C.fire = r < 800 ? 1 + r / 800 : 0; w.puff = 0; }   // 厭火人呼的是火星子
  if (ap) return w;
  const a = yaAct(e, now);
  if (a) { const u = (now - a.t0) / YA_MS[a.k]; if (a.k === 'greet') w.b = u < .5 && (u * 8 | 0) % 2 ? -1 : 0; if (a.k === 'hit') { w.b = -1; w.hx = u < .6 ? -1 : 0; } }
  else if (e.k === 'npc' && yaWx().snow && yaOpen(e) && !ANIM.has(e.id)) { w.b = -1; w.hx = 0; }   // 縮著脖子
  else if (yaWx().wind && yaOpen(e) && w.mv < 0 && !ANIM.has(e.id)) w.b = w.hx = 0;   // 頂著風：不照平常那樣一起一伏，讓下襬去飄
  return w;
}; }
{ const C0 = caPose; caPose = function (e, ap, mv, now, wk) {
  let d = C0.apply(this, arguments);
  if (!window.YA_OFF && mv && mv.type === 'move' && e !== P && e.k === 'npc' && yaWx().rain && yaOpen(e)) {   // 小跑：一格地走完四格腿，頭往前探
    d = (d & 3) + 4 * (1 + Math.max(0, Math.min(3, (now - mv.t0) / mv.dur * 4 | 0))); const f = d >> 2; wk.hx = f & 1; if (!(f & 1)) { wk.b = 1; wk.cut = 14; wk.hc = 14; } else wk.b = 0;
  }
  const a = !ap && yaAct(e, now); if (a && a.k !== 'greet' && (a.dx || a.dy)) { d = a.dy ? (a.dy < 0 ? 1 : 0) : 2; wk.side = d === 2 ? 1 : 0; }   // 面向對方
  YA_C.dir = d & 3; return d;
}; }
{ const D0 = wklDraw; wklDraw = function (s, w) {
  const e = YA_C.e, wd = !window.YA_OFF && !yaStill() && e && !w.beast && w.mv < 0 && yaWx().wind && yaOpen(e) ? yaWx().wind * (e.fx < 0 ? -1 : 1) : 0;
  const u = e ? (YA_C.now / 150 + (e._seed || 0) | 0) % 4 : 0; if (!wd || w.b || w.hx || !u) return D0(s, w);
  vg.drawImage(yaWindSpr(s, wd, u === 2), -2, 0);
}; }
{ const P0 = wklPuff; wklPuff = function (w) {
  P0(w); const { e, ap, look, now, dir } = YA_C; if (!e || window.YA_OFF || w.beast || look.mist || !(look.head || look.body)) return;
  const by = ap && ap.ya ? ap.fr[4] : 0, ky = look.kid ? 3 : 0, ty = xjrDy(look), side = dir === 2;
  if (YA_C.fire && dir !== 1) { const r = YA_C.fire - 1, x = (side ? 13 : 9) + Math.round(r * 4), y = 8 + ky + by + ty - Math.round(r * 6); R(vg, r < .5 ? '#ffe08a' : '#ff9a3a', x, y, r < .6 ? 2 : 1, 1); R(vg, '#ff6a2a', x + 1, y + 1, 1, 1); if (r > .25) R(vg, '#ffc23e', x - 2, y + 2, 1, 1); }
  if (ap) return;
  const a = yaAct(e, now); if (a) return yaActHand(a, e, look, now, dir, ky, ty);
  if (e === P ? P.defend : e.guard) return yaGuard(e, look, dir, ky);
  if (e.k !== 'npc' || e.st !== 'n' || yaStill()) return;
  const W = yaWx(), out = yaOpen(e), u = now + (e._seed || 0) * 47;
  if (out && W.rain) {
    if (yaCover(e, look) === 1) { const y = (u / 300 | 0) % 2; yaArm(look, side ? 10 : 13, 11 + ky, 11, 3 + ky + ty + y); }   // 手擋在額頭上
    if (ANIM.has(e.id)) for (const s of [2, 12]) if ((u / 60 + s | 0) % 3) { R(vg, '#cfe4f6', s, 15, 1, 1); R(vg, '#cfe4f6', s + 1, 14, 1, 1); }   // 腳邊的水花
    if (DEF[e.def].race === 'maomin' && yaShake(e, now)) yaDrops(now);
  } else if (out && W.snow) {
    if (dir !== 1) { const q = (u / 180 | 0) % 2, x = side ? 10 : 6; R(vg, OUT, x - 1, 10 + ky, 6, 4); R(vg, xjrFist(look), x, 11 + ky + q, 2, 2 - q); R(vg, xjrFist(look), x + 2, 12 + ky - q, 2, 1 + q); }   // 搓手
  } else if (out && W.hot && dir !== 1) {
    const r = u % 6400; if (r < 1100) { const x = (r / 220 | 0) % 2; yaArm(look, side ? 9 : 13, 11 + ky, (side ? 11 : 11) + x, 5 + ky + ty); }   // 抹一把額頭
    else if (r < 3600) { const y = 5 + ky + ty + ((r - 1100) / 700 | 0); R(vg, '#3a82c4', 13, y, 2, 2); R(vg, '#dff4ff', 13, y - 1, 1, 2); }
  } else if (DEF[e.def].race === 'maomin' && W.after && yaShake(e, now)) yaDrops(now);
  if (look.hand === 'lantern') YA_LAN.push([e.x, e.y]);
}; }
function yaDrops(now) { const r = (now / 70 | 0) % 4; for (const [x, y] of [[-2, 4], [16, 4], [-3, 9], [17, 9]]) { R(vg, '#5aa2d6', x + (x < 8 ? -r : r), y + r, 1, 2); R(vg, '#dff4ff', x + (x < 8 ? -r : r), y + r, 1, 1); } }
// 架住：盾舉到身前；沒盾就兩手交叉擋在胸前
function yaGuard(e, look, dir, ky) {
  if (look.kid || dir === 1) return; const L = e === P ? plook() : eLook(e);
  const x = dir === 2 ? 9 : 5;
  if (L.arm === 'shield' || L.back === 'shield') { vg.save(); vg.translate(x + 1, -2); CH_ARM.shield(vg); vg.restore(); return; }
  yaArm(look, x - 2, 11 + ky, x + 4, 7 + ky); yaArm(look, x + 5, 11 + ky, x, 7 + ky);
}
function yaActHand(a, e, look, now, dir, ky, ty) {
  const u = (now - a.t0) / YA_MS[a.k];
  if (a.k === 'block') { yaGuard(e, look, dir, ky); return; }
  if (a.k === 'greet') { if ((e.aff || 0) >= 20 && dir !== 1) { const q = (u * 8 | 0) % 2; yaArm(look, 13, 11 + ky, 13 + q, 5 + ky + ty); } return; }   // 熟人才揮手，不熟的點個頭
  if (a.k === 'hit') { if (u < .75) for (const [x, y, s] of [[1, -1, 1], [13, 1, 0]]) { const Y = y + ky + ty - (u * 5 | 0); R(vg, OUT, x - 1, Y, 5, 3); R(vg, OUT, x, Y - 1, 3, 5); R(vg, '#ffd84a', x, Y + 1, 3, 1); R(vg, '#ffd84a', x + 1, Y, 1, 3); } return; }
  if (a.k !== 'swing' || look.kid) return;
  const wind = u < .3; if (yaBowish(look.hand)) return;
  if (YA_C.arm) {   // 舉起來 → 往前劈平
    const W = yaWpn(YA_C.arm);
    if (dir === 1) { vg.drawImage(W.up, -3, wind ? -5 : -9); return; }
    if (wind) { vg.drawImage(W.up, -5, -9); return; }
    if (dir === 0) { yaArm(look, 11, 10, 9, 13); vg.save(); vg.translate(9, 13); vg.rotate(Math.PI / 2); vg.drawImage(W.fwd, -16, -16); vg.restore(); return; }
    const X = 13; yaArm(look, 8, 10, X - 1, 10); vg.drawImage(W.fwd, X - 16, 10 - 16);
    return;
  }
  if (dir === 1) yaArm(look, 12, 11, 12, wind ? 9 : 3); else if (dir === 0) yaArm(look, 11, 10, wind ? 13 : 9, wind ? 8 : 13); else yaArm(look, 8, 10, wind ? 6 : 14, wind ? 11 : 9);
}

/* ---------- 起霧：提燈的人燈外面一圈暈 ---------- */
const YA_LAN = [];
{ const X0 = xeLamps; xeLamps = function (now, na, d) {
  X0.apply(this, arguments); if (!window.YA_OFF) { vg.globalCompositeOperation = 'lighter'; vg.globalAlpha = Math.min(1, .75 + d * .25);
    for (const [x, y] of YA_LAN) vg.drawImage(xeHalo('255,180,90', 24), x * 16 - camx - 12, y * 16 - camy - 14); vg.globalAlpha = 1; vg.globalCompositeOperation = 'source-over'; }
}; }

/* ---------- 泡泡：同時最多 YA.BMAX 個、同一人隔 YA.BGAP 毫秒；不擋名牌、不搶原本頭上的記號 ---------- */
let YA_BB = [], YA_BT = 0, YA_BMAP = '';
const YA_BN = new WeakMap(), YA_BUMP = new WeakMap(), YA_WAS = { stance: 0 };
const yaMarked = (e) => (HEAD && HEAD.e === e) || (e._mk && e._mk.until > performance.now()) || (EYES && EYES.includes(e)) || e._rep > S.t || heartMark(e) || SAYS.some(s => s.at === e) || (e.el && Object.keys(e.el).some(k => k !== 'wet' && k !== 'rw'));
// 冒一個；force：你撞他惹出來的，不管隔多久，滿了就擠掉最舊的。回有沒有冒
function yaEmote(e, k, force) {
  if (window.YA_OFF || yaStill() || P._away) return false;
  const now = performance.now(); if (!force && (YA_BB.length >= YA.BMAX || (YA_BN.get(e) || 0) > now || yaMarked(e))) return false;
  YA_BB = YA_BB.filter(b => b.e !== e); if (YA_BB.length >= YA.BMAX) YA_BB.shift();
  YA_BB.push({ e, k, t0: now, hold: force ? now + 8000 : 0 }); YA_BN.set(e, now + YA.BGAP + (e._seed || 0) * 6); return true;
}
// 閒著時冒什麼：照優先序；沒有就回 ''
function yaMood(e, now) {
  const d = DEF[e.def], W = yaWx(), h = (S.t % 1440) / 60, near = mdist(e, P), s = yaSeat(e);
  if ((e.aff || 0) >= 40 && near <= 3) return 'heart';
  if (near <= 2 && now - YA_ME2.t > 5000) return 'ask';   // 你在旁邊站了好一會兒
  if (W.rain && yaOpen(e)) return 'rain';
  if (W.hot && yaOpen(e)) return 'sweat';
  if (s && s.eat) return 'note';
  if (yaMeal(h)) return 'hungry';
  if (h >= 21 || h < 5) return d.guard || d.shop ? '' : 'zzz';
  return childIs(e) || (e.aff || 0) >= 20 ? 'note' : '';
}
let YA_ME2 = { x: 0, y: 0, t: 0 };
function yaBubbles(now) {
  if (YA_BMAP !== CUR_MAP) { YA_BMAP = CUR_MAP; YA_BB = []; YA_BT = now + 1500; }
  if (YA_ME2.x !== P.x || YA_ME2.y !== P.y) YA_ME2 = { x: P.x, y: P.y, t: now };
  if (P.stance && !YA_WAS.stance) { let n = 0; for (const e of S.ents) if (n < 2 && yaCiv(e) && e.st === 'n' && mdist(e, P) <= 3 && yaEmote(e, 'bang')) n++; }
  YA_WAS.stance = P.stance ? 1 : 0;
  if (now >= YA_BT || YA_BT - now > 9000) {   // 每 1.3 秒挑一個人
    YA_BT = now + 1300;
    const L = S.ents, n0 = h2(now / 1300 | 0, 5, 4901) * L.length | 0;
    if (YA_BB.length < YA.BMAX) for (let i = 0, t = 0; i < L.length && t < 4; i++) {   // 從隨便一個人數起，看得到又合適的試四個
      const e = L[(n0 + i) % L.length]; if (e.st !== 'n' || Math.abs(e.x * 16 - camx - VW / 2) > VW / 2 - 16 || Math.abs(e.y * 16 - camy - VH / 2) > VH / 2 - 16 || !yaCiv(e) || e.sev || DEF[e.def].stir || (YA_BN.get(e) || 0) > now) continue;
      const lk = eLook(e); if (lk.spr || !(lk.head || lk.body) || !seeVis(e) || yaMarked(e)) continue;
      t++; const k = yaMood(e, now); if (k) { yaEmote(e, k); break; }
    }
  }
  YA_BB = YA_BB.filter(b => now - b.t0 < YA.BMS && !b.e.dead && b.e.st !== 's' && S.ents.includes(b.e));
  for (const b of YA_BB) {
    const r = yaBubRect(b, now); b.r = null; if (!r || yaMarked(b.e)) { if (b.hold && now < b.hold) b.t0 = now; continue; }   // 你惹出來的：他話說完再冒
    b.hold = 0;
    const u = (now - b.t0) / YA.BMS, im = yaBub(b.k), z = zoom; b.r = r;
    const up = u < .06 ? 2 : u < .12 ? -1 : 0;   // 冒出來彈一下
    ctx.globalAlpha = u > .88 ? (1 - u) / .12 : 1; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1] + up * z, r[2], r[3]); ctx.globalAlpha = 1;
  }
}
// 泡泡擺在頭頂偏右；壓到名牌、說話的泡泡就換左邊，兩邊都壓到就先不畫
function yaBubRect(b, now) {
  const p = rpos(b.e, now), look = eLook(b.e), s = !ANIM.has(b.e.id) && yaSeat(b.e), z = zoom, w = 13 * z, h = 15 * z, top = b.top === undefined ? (b.top = charTop(look, 0)) : b.top;
  const x = (p[0] * 16 - camx + (s ? s.dx : 0)) * z, y = Math.round((p[1] * 16 - camy + (s ? s.dy + 3 : 0) - 3 + (look.kid ? 2 : 0) - Math.min(4, top ? top.h : 0) - 13) * z);
  const hit = (r, q, X) => X < (r[0] + r[2]) * q && r[0] * q < X + w && y < (r[1] + r[3]) * q && r[1] * q < y + h;
  for (const dx of b.e.el ? [-5, 8] : [8, -5]) {   // 身上濕著的右上角已經有一滴水，換左邊
    const X = Math.round(x + dx * z), R1 = [X, y, w, h]; if (X < 0 || y < 0 || X + w > cv.width) continue; if (!TAG_RECTS.some(r => hit(r, 1, X)) && !SAY_RECTS.some(r => hit(r, dpr, X)) && !YA_BB.some(o => o !== b && o.r && X < o.r[0] + w && o.r[0] < X + w && y < o.r[1] + h && o.r[1] < y + h)) return R1; }
  return null;
}
{ const T0 = seeTags; seeTags = function (now) { T0.apply(this, arguments); YA_LAN.length = YA_WXF = 0; if (S && !S.over && !window.YA_OFF && !yaStill()) yaBubbles(now); }; }

/* ---------- 撞上他：轉過來、點頭（熟人揮手）；短時間撞太多次就惱了 ---------- */
{ const I0 = UI.interact; UI.interact = function (e) {
  if (e && e.k === 'npc' && !e.dead && e.st === 'n' && !e.down && !isHostile(e) && !window.YA_OFF) {
    const now = performance.now(), L = (YA_BUMP.get(e) || []).filter(t => now - t < YA.ANGRY_MS); L.push(now); YA_BUMP.set(e, L);
    yaPut(e, 'greet', P.x - e.x, P.y - e.y);
    if (L.length >= YA.ANGRY) yaEmote(e, 'angry', 1);
  }
  return I0.apply(this, arguments);
}; }
