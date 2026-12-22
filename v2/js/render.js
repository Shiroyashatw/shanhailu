'use strict';
/* 繪圖、HUD、面板、輸入與啟動 */
const $ = (id) => document.getElementById(id);
const app = $('app'), cv = $('cv'), ctx = cv.getContext('2d'), modal = $('modal'), panelEl = $('panel'), tipEl = $('tip'), logEl = $('log');
const mini = $('mini'), mctx = mini.getContext('2d');
let view, vg, lightC, lg, VW = 320, VH = 180, zoom = 3, userZoom = 0, dpr = 1, camx = 0, camy = 0, NOW = 0;
let GROUND = [], MINI_BASE = null, FLOATS = [];
const ANIM = new Map(), FLASH = new Map();
const LIT = [], FLOWERS = [], FIREFLY = [];
let NIGHT = false;
let PANEL = null, held = null, heldAtk = false, heldCode = '', lastAct = 0, auto = null, hover = null;
const PLOOK = { head: 'short', hair: '#5a3a28', skin: 0, body: 'tunic', cloth: '#2f6f8f', pants: '#3a3550', scarf: 1 };
const FONT = '"LXGW WenKai TC","Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lastLog = () => (S.log.length ? S.log[S.log.length - 1].t : '');

/* ---------- 季節與天候 ---------- */
// 日期、季節、天候一律問舊版的 SHL_TIME(S.t 與舊版 t 同義:開局起算的分鐘,第 1 日 00:00 為 0)。
// 天候只看世界種子與時刻;舊存檔沒有種子就補一個,之後跟著存檔走
const TM = SHL_TIME;
TM.setSeedSource(() => { if (!S) return 0; if (S.seed == null) S.seed = (Math.random() * 4294967296) >>> 0; return S.seed; });
let GSEASON = -1, WXT = -1, WXNOW = 'clear';
const wxNow = () => { if (S.t !== WXT) { WXT = S.t; WXNOW = TM.weatherHere(S.t); } return WXNOW; };
// 預覽(只供檢查畫面):?season=0–3 或 春夏秋冬、?wx=天況代號(clear、overcast、rain、downpour、fog、heavyfog、snow、blizzard)、?hour=0–23。預覽時不存檔
function applyPreview() {
  const q = new URLSearchParams(location.search); if (!['season', 'wx', 'hour'].some((k) => q.has(k))) return;
  save = () => {};
  const se = q.get('season'), si = se == null ? -1 : '春夏秋冬'.includes(se) ? '春夏秋冬'.indexOf(se) : +se, hr = q.has('hour') ? +q.get('hour') : (S.t % 1440) / 60;
  const d = si >= 0 && si < 4 ? si * SHL_DATA.TIME.SEASON_DAYS + 14 : Math.floor(S.t / 1440);
  S.t = d * 1440 + Math.round(hr * 60);
  if (SHL_DATA.TIME.WX_ORDER.includes(q.get('wx'))) TM._force({ wx: q.get('wx') });
}

/* ---------- 預繪 ---------- */
const GCACHE = new Map();   // 換地圖不重畫地表（一張要 0.4 秒）：地圖＋地城這一輪＋季節 → [c, c2]
function renderGround() {
  if (!S) return;   // 季節要看存檔;讀檔後第一格畫面再畫
  WALLC.clear();
  GSEASON = SEASON;
  const M = MAPS[CUR_MAP], key = (M.out ? CUR_MAP + (M.gkey ? ':' + M.gkey() : '') : CUR_MAP + ':' + (M.key ? M.key() : S.dun.s + ':' + S.dun.c)) + ':' + SEASON;   // M.gkey：同一張戶外圖地表有幾種樣子（黑水渡的潮，7L）   // M.key：小地城（dyn.js）
  if (GCACHE.has(key)) { GROUND = GCACHE.get(key); return; }
  const [c, g] = mkc(MW * 16, MH * 16), [c2, g2] = mkc(MW * 16, MH * 16);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = GR[K(x, y)], nb = [y > 0 ? GR[K(x, y - 1)] : t, x < MW - 1 ? GR[K(x + 1, y)] : t, y < MH - 1 ? GR[K(x, y + 1)] : t, x > 0 ? GR[K(x - 1, y)] : t];
    drawGround(g, t, x * 16, y * 16, x, y, nb);
  }
  groundPass(g, 0); if (M.ground) M.ground(g);   // 腐骨沼的地（art_swamp.js）
  floorPass(g);   // 室內地上的磨損、門檻、地毯、煤灰（art_floor.js）
  g2.drawImage(c, 0, 0); groundPass(g2, 1);
  const tall = (k) => OB[k] >= O.WALL_H && OB[k] <= O.WIN_S && OB[k] !== O.DOOR;   // 門洞不投影
  for (const gg of [g, g2]) for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = K(x, y), px = x * 16, py = y * 16;
    groundDeco(gg, GR[k], px, py, x, y);
    if (tall(k) || OB[k] === O.DOOR) continue;   // 牆的影子：北牆腳下 3px 由深到淺、西牆右邊 2px
    if (y > 0 && tall(k - MW)) { R(gg, 'rgba(24,18,40,.36)', px, py, 16, 1); R(gg, 'rgba(24,18,40,.22)', px, py + 1, 16, 1); R(gg, 'rgba(24,18,40,.1)', px, py + 2, 16, 1); }
    if (x > 0 && tall(k - 1)) { R(gg, 'rgba(24,18,40,.22)', px, py, 1, 16); R(gg, 'rgba(24,18,40,.1)', px + 1, py, 1, 16); }
  }
  GROUND = [c, c2];
  GCACHE.set(key, GROUND); if (GCACHE.size > 4) GCACHE.delete(GCACHE.keys().next().value);   // 留兩張戶外圖＋兩層
}
// 換了地圖（maps.js mapArrays）：動畫歸零、換地表與小地圖
function mapRedraw() { ANIM.clear(); FLASH.clear(); auto = null; if (GSEASON < 0) return; renderGround(); buildMini(); }
const GC = ['#4f8745', '#b89a6a', '#8d8a94', '#3f86bf', '#a9744a', '#a5a4b0', '#7a5536', '#a87446', '#a23b3b', '#d9c58c', '#3f6f40', '#8a5a44', '#6d645b', '#1a1418',
  '#4a3a2b', '#7d7552', '#887f6e', '#3b4c3a', '#14241f', '#7a684f',   // 腐骨沼：泥、枯草、骨丘土、淺水、深水、棧道
  '#d2b070', '#8a8558', '#6e6458', '#6c7078', '#5a4440', '#5e8ea8'];   // 官道西段：黃土官道、荒坡、夯土、石板、亂石灘、淺灘
let MINI_G = null;
function miniCol(k) {
  const o = OB[k]; if (o && ODEF[o] && ODEF[o].mini) return ODEF[o].mini;   // 物件自己帶小地圖的顏色（官道的山崖、關牆的門）
  if ((o >= O.WALL_H && o <= O.WALL_R) || o === O.WIN_H || o === O.WIN_S || o === O.PALISADE || o === O.CLIFF || o === O.OLDKILN || o === O.BIGKILN) return '#241d2c';
  const dm = !outdoors() && dunMini(o); if (dm) return dm;   // 事件房、休息房、察覺的陷阱（dun_room.js）
  if (o === O.DWALL) return '#3b2621'; if (o === O.SLOPE) return '#6b5a44';
  if (o === O.DOOR || o === O.KMOUTH || (o >= O.DSTAIR_OUT && o <= O.DSTAIR_UP)) return '#e8c45a';
  if (o === O.TREE || o === O.PINE) return '#2c5f38';
  return GC[GR[k]];
}
// 小地圖：地表整張；地城只畫左上 DMW×DMH、只畫見過的格子（dun.js SEEN）
function buildMini() {
  const dn = !MAPS[CUR_MAP].out, w = dn ? DMW : MW, h = dn ? DMH : MH, [c, g] = mkc(w, h);
  GC[G.GRASS] = GHEX[G.GRASS][1]; GC[G.DGRASS] = GHEX[G.DGRASS][1];   // 草地跟著季節
  if (dn) { g.fillStyle = '#0d0a0c'; g.fillRect(0, 0, w, h); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = K(x, y); if (dn && !SEEN[k]) continue; g.fillStyle = miniCol(k); g.fillRect(x, y, 1, 1); }
  MINI_BASE = c; MINI_G = g; if (mini.width !== w || mini.height !== h) { mini.width = w; mini.height = h; }
  if (S && P) drawMini();   // 換了底圖馬上補畫，不等下一次 HUD
}
function miniPaint(k) { if (!MINI_G) return; MINI_G.fillStyle = miniCol(k); MINI_G.fillRect(k % MW, (k / MW) | 0, 1, 1); }
function drawMini() {
  mctx.drawImage(MINI_BASE, 0, 0); miniExits(mctx);   // 出口箭頭（maps.js）
  const dn = !outdoors();
  for (const e of S.ents) { if (e.dead || (dn && !VIS[K(e.x, e.y)])) continue; if (e.k === 'mon') { const m = miniMon(e); if (m) { mctx.fillStyle = m[0]; mctx.fillRect(e.x - (m[1] >> 1), e.y - (m[1] >> 1), m[1], m[1]); } continue; } mctx.fillStyle = e.k === 'mon' || e.st === 'h' ? '#ff5a4a' : e.follow ? '#8fd07f' : e.k === 'ani' ? '#f4f0e6' : DEF[e.def].guard ? '#7fb8ff' : '#f6dc6a'; mctx.fillRect(e.x, e.y, 1, 1); }
  mctx.fillStyle = '#0d141a'; mctx.fillRect(P.x - 2, P.y - 2, 5, 5); mctx.fillStyle = '#fff'; mctx.fillRect(P.x - 1, P.y - 1, 3, 3);   // 你：黑框白點，小地圖上一眼找得到
}
// 大地圖（V2-UC）：按 M 或點小地圖打開；整張圖放大，標出鎮、各地點、古窯入口與你的位置；地城照小地圖只畫走過的
function bigMapURL() {
  const dn = !outdoors(), w = MINI_BASE.width, h = MINI_BASE.height, sc = Math.max(1, Math.floor(Math.min(700 / w, 480 / h))), [c, g] = mkc(w * sc, h * sc);
  g.imageSmoothingEnabled = false; g.drawImage(MINI_BASE, 0, 0, w * sc, h * sc);
  const placed = [];   // 已寫上的字框：地名夾在圖內，撞到先寫的就往下挪
  const label = (t, x, y, size, col) => {
    if (t[0] === '往' && placed.some(r => r[4] === t)) return;   // 同一個去處只寫一次（北郊的地標與出口都寫了「往鎮西城」）
    g.font = `700 ${size}px "Noto Sans TC", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3; g.strokeStyle = 'rgba(9,14,18,.9)';
    const hw = g.measureText(t).width / 2 + 2, hh = size / 2 + 1, H = c.height - hh - 1; x = clamp(x, hw + 1, c.width - hw - 1); y = clamp(y, hh + 1, H);
    for (let i = 0; i < 8; i++) { const r = placed.find(r => Math.abs(r[0] - x) < r[2] + hw && Math.abs(r[1] - y) < r[3] + hh); if (!r) break; y = r[1] + r[3] + hh + 1; if (y > H) { y = H; break; } }
    placed.push([x, y, hw, hh, t]); g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
  };
  const at = (x, y) => [(x + .5) * sc, (y + .5) * sc];
  const T = townHere();
  if (T) {
    for (const b of BLD) if (bldOn(b)) label(b.id.startsWith('hut') ? '棚戶' : b.n, ...at(b.x + (b.w - 1) / 2, b.y + (b.h - 1) / 2), 11, '#efe6cf');
    label(T.name, ...(T.label ? at(...T.label) : at((T.rect[0] + T.rect[2]) / 2, T.rect[3] + 2)), 15, '#f2b441');
  }
  for (const [t, x, y] of MAPS[CUR_MAP].marks || []) label(t, ...at(x, y), 12, '#f0a04a');   // 地點以外的地標（官道的十里亭、石橋、乘黃車）
  if (onWild()) label('亂葬古窯入口', ...at(GY_MOUTH[0], GY_MOUTH[1] + 2), 13, '#f0a04a');
  if (!dn) {
    for (const a of AREAS) if (a[0] !== '亂葬古窯') label(a[0], ...at(a[1], a[2]), 14, '#f2b441');
    for (const e of MAPS[CUR_MAP].exits || []) label('往' + MAPS[e.to].name, ...at(Math.min(w - 6, Math.max(5, e.x + 9)), Math.min(h - 3, Math.max(1, e.y))), 12, '#ffd84a');   // 往旁邊挪 9 格，不壓到出口邊的地名
  }
  for (const [x, y, col] of oreMiniDots()) { const [cx, cy] = at(x, y), r = Math.max(2, sc * .8); g.fillStyle = '#0d141a'; g.fillRect(cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2); g.fillStyle = col; g.fillRect(cx - r, cy - r, r * 2, r * 2); }   // 看過的礦（art_ore.js）
  if (typeof dynBigMap === 'function' && !dn) dynBigMap(g, at, sc, label);   // 動態地點：聽說過的虛圈、去過的實點（dyn.js）
  const [px, py] = at(P.x, P.y), R = Math.max(7, sc * 2);   // 你：白圈加黑邊，遠看也找得到
  for (const [lw, col] of [[5, '#0d141a'], [2, '#fff']]) { g.lineWidth = lw; g.strokeStyle = col; g.beginPath(); g.arc(px, py, R, 0, 7); g.stroke(); }
  g.fillStyle = '#0d141a'; g.fillRect(px - sc, py - sc, sc * 2, sc * 2); g.fillStyle = '#fff'; g.fillRect(px - sc / 2, py - sc / 2, sc, sc);
  label('你', px, py - R - 10, 15, '#fff');
  return c.toDataURL();
}
function mapPanel() {
  openPanel({ render() { return { title: outdoors() ? '地圖' : '地圖 <small>只畫走過的地方</small>', cls: 'wide map', body: `<img class="bigmap" src="${bigMapURL()}" alt="地圖"><p class="note">M 或 Esc 關閉。</p>` }; },
    key(c) { if (c === 'KeyM') { closePanel(); return true; } return false; } });
}
mini.addEventListener('click', () => { if (canAct()) mapPanel(); });
function resize() {
  dpr = window.devicePixelRatio || 1; const w = app.clientWidth || 800, h = app.clientHeight || 600;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const base = clamp(Math.floor(Math.min(w / (16 * 11), h / (16 * 14.5))), 2, 4) + userZoom;
  zoom = Math.max(1, Math.round(clamp(base, 1, 6) * dpr));
  VW = Math.ceil(cv.width / zoom); VH = Math.ceil(cv.height / zoom);
  [view, vg] = mkc(VW, VH); [lightC, lg] = mkc(VW, VH);
}

/* ---------- 繪製 ---------- */
function rpos(e, now) {
  const a = ANIM.get(e.id); let x = e.x, y = e.y, hop = 0;
  if (a) {
    const t = (now - a.t0) / a.dur;
    if (t >= 1) ANIM.delete(e.id);
    else if (a.type === 'move') { x = a.fx + (e.x - a.fx) * t; y = a.fy + (e.y - a.fy) * t; hop = Math.sin(t * Math.PI) * 2; }
    else { const s = Math.sin(t * Math.PI) * .4; x += a.dx * s; y += a.dy * s; }
  }
  return [x, y, hop];
}
const wallish = (o) => o === O.WALL_H || o === O.WALL_S || o === O.WALL_T || o === O.DOOR || o === O.WIN_H || o === O.WIN_S;
function variantOf(o, x, y, k) {
  if (NODE_AT[k]) return nodeVar(k);   // 採集點：可採／採過（gather.js）
  if (k in OVAR) return OVAR[k];
  const h = h2(x, y, 21);
  switch (o) {
    case O.TREE: return (inTown(x, y) ? [0, 2, 0, 1, 0] : [1, 3, 1, 4, 3])[(h * 5) | 0];
    case O.CHEST: return CONT_INIT[k] && CONT_INIT[k].v ? 1 : 0;
    case O.STALL: return x % 2;
    case O.SHELF: { const z = ZN[k]; return z === BIDX.hy_market || z === BIDX.dy_market ? 2 : z === BIDX.hy_apoth ? 1 : 0; }
    default: return (h * 16) | 0;
  }
}
function drawObj(o, x, y, k, fr) {
  const sx = x * 16 - camx + taJolt(k), sy = y * 16 - camy;   // 被做動作的那一格擊中時晃一下（anim.js）
  if (o === O.DWALL) { drawDunWall(vg, sx, sy, x, y, k); return; }   // 地城窯磚牆（art_dun.js）
  if (o <= O.WALL_R || o === O.WIN_H || o === O.WIN_S) { vg.drawImage(wallSprite(o, x, y, k, y < MH - 1 && wallish(OB[k + MW]), !NIGHT ? 0 : LIT[BIN[k]] ? 1 : 2), sx, sy - 12); return; }
  if (o === O.DOOR) { const ds = S.doors[k], open = !!(ds && ds.o); const dd = DOORS[k], b = BLD[dd.b]; drawDoor(vg, sx, sy, open, x, y, b.wall, !open && lockFor(k) > 0, !dd.inner && BSIGN[b.id]); return; }
  if (o === O.BLOCK || nodeHidden(k)) return;
  if (S.plants[k] > S.t) { if (o === O.BERRY) o = O.BUSH; else if (o === O.CROP || o === O.HERB || o === O.MUSHROOM) return; }
  const s = OBJSPR[o]; if (!s) return;
  const f = s.v[variantOf(o, x, y, k) % s.v.length];
  const im = f[(s.ms ? ((NOW / s.ms) | 0) + (h2(x, y, 53) * 8 | 0) : f.length > 2 ? (NOW / 150) | 0 : fr) % f.length];   // 三格的（營火）跑快一點；有 ms 的（地標，art_land2.js）照自己的快慢、按格子錯開
  if (canGather(k)) {   // 採得到的：閃星（draw 最後畫，夜裡也看得到）；走到兩格內描黃邊
    SPARKS.push(k);
    if (Math.abs(x - P.x) <= 2 && Math.abs(y - P.y) <= 2) { const e = edgeOf(im); for (const [dx, dy] of DIRS) vg.drawImage(e, sx + s.ox + dx, sy + s.oy + dy); }
  } else { const a = o === O.BIGKILN ? hintEdge(GY_MOUTH[0], GY_MOUTH[1], K(GY_MOUTH[0], GY_MOUTH[1])) : hintEdge(x, y, k); if (a) { const e = edgeOf(im); vg.globalAlpha = a; for (const [dx, dy] of DIRS) vg.drawImage(e, sx + s.ox + dx, sy + s.oy + dy); vg.globalAlpha = 1; } }   // 貼身、撞上去有事做的描黃邊、不閃星（hint.js）；窯口沒有自己的圖，描在大窯上
  vg.drawImage(im, sx + s.ox, sy + s.oy); taFlash(k, im, sx + s.ox, sy + s.oy);
}
// 牆一格畫一次就留著（一格要畫上百筆）；換圖、換季時 renderGround 清掉
const WALLC = new Map();
function wallSprite(o, x, y, k, south, win) {
  const key = ((k * 8 + o) * 2 + (south ? 1 : 0)) * 3 + win; let c = WALLC.get(key);
  if (!c) { if (WALLC.size > 6000) WALLC.clear(); let g; [c, g] = mkc(16, 28); drawWall(g, o, 0, 12, x, y, south, win); WALLC.set(key, c); }
  return c;
}
const SPARKS = [], EDGE = new WeakMap();
function edgeOf(im) {   // 同形狀的黃色剪影，往四邊各偏一格畫就是描邊
  let c = EDGE.get(im);
  if (!c) { c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffd84a'; g.fillRect(0, 0, c.width, c.height); EDGE.set(im, c); }
  return c;
}
function drawSparks(now, dn) {
  oreGlints(now, dn);   // 礦脈上的反光（art_ore.js）
  for (const k of SPARKS) {
    if (dn && !VIS[k]) continue;
    const t = now + (k * 577) % 1300, ph = t % 1300; if (ph > 560) continue;
    const n = (t / 1300) | 0, x = (k % MW) * 16 - camx + 3 + ((k * 7 + n * 5) % 10), y = ((k / MW) | 0) * 16 - camy + 1 + ((k * 13 + n * 3) % 9);
    if (ph > 120 && ph < 440) R(vg, '#ffe27a', x - 2, y, 5, 1), R(vg, '#ffe27a', x, y - 2, 1, 5);
    R(vg, '#fffbe6', x, y, 1, 1);
  }
  SPARKS.length = 0;
}
function drawEnt(e, p, now) {
  const isP = e === P, sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy), look = isP ? plook() : eLook(e);
  if (!isP && e.down && OB[K(e.x, e.y)] !== O.BED) { vg.save(); R(vg, 'rgba(20,16,30,.28)', sx + 1, sy + 12, 14, 2); vg.translate(sx + 8, sy + 5); vg.rotate(-Math.PI / 2); vg.drawImage(charSprite(look), -8, -8); vg.restore(); return; }   // V2-I：被打倒的橫躺在地上
  if (!isP && e.st === 's' && (OB[K(e.x, e.y)] === O.BED || OB[K(e.x, e.y)] === O.BEDROLL || OB[K(e.x, e.y)] === O.MAT)) { vg.drawImage(charSprite(look), 0, 0, 16, 9, sx, sy + (OB[K(e.x, e.y)] === O.BED ? -5 : 1), 16, 9); return; }   // 睡著只露出頭（鋪蓋是 stall.js 的）
  if (e._seed === undefined) e._seed = Math.random() * 1000;
  const ap = taPose(e, now);   // 做事的動作：拿工具、前傾下蹲（anim.js）
  const bl = ap && look.hand ? chNoHand(look) : look;   // 做事時手上的工具由 taDraw 畫，不畫 hand（SPEC-V2-LOOK 3.3）
  const spr = look.mist ? mistSprite(look.mist, now / 240 + (e._seed || 0)) : charSprite(bl, ap ? ap.t.up : e.up), top = look.mist ? null : charTop(bl, ap ? ap.t.up : e.up);   // 紅霧妖會飄（art_mist.js）；top：斗笠、髮髻、槍尖這些高過一格的（art_char.js）
  if (!isP) seeRing(e, sx, sy, now);   // 腳下的敵意圈（see.js）
  R(vg, 'rgba(20,16,30,.28)', sx + 3, sy + 13, 10, 2); R(vg, 'rgba(20,16,30,.28)', sx + 4, sy + 15, 8, 1);
  const bob = 0, wk = wklPose(e, ap, now, spr, look);   // 呼吸、轉頭、獸的小動作、白氣（walk.js；原本整個人上下一格的換成只抬上身）
  const fl = FLASH.get(e.id); if (fl) { if (fl < now) FLASH.delete(e.id); else if (((now / 55) | 0) % 2) return; }
  const dy = sy - 3 - Math.round(p[2]) - bob;
  if (isP && P.shadow > 0) vg.globalAlpha = .55;
  const mv = ANIM.get(e.id), L = spr.legs;
  vg.save(); if ((ap ? ap.t.fx : e.fx) < 0) { vg.translate(sx + 16, dy); vg.scale(-1, 1); } else vg.translate(sx, dy);
  if (top) vg.drawImage(top, (ap ? ap.fr[3] : 0) + wk.hx, (ap ? ap.fr[4] : 0) - top.h - wk.b);
  if (L && mv && mv.type === 'move') {   // 走路:左右腳交替抬起
    const ph = ((now - mv.t0) / mv.dur < .5 ? 0 : 1) ^ ((e.x + e.y) & 1);
    vg.drawImage(spr, 0, 0, 16, L, 0, 0, 16, L);
    vg.drawImage(spr, 3, L, 5, 16 - L, 3, L - (ph ? 0 : 1), 5, 16 - L); vg.drawImage(spr, 8, L, 5, 16 - L, 8, L - (ph ? 1 : 0), 5, 16 - L);
    vg.drawImage(spr, 0, L, 3, 16 - L, 0, L, 3, 16 - L); vg.drawImage(spr, 13, L, 3, 16 - L, 13, L, 3, 16 - L);   // 兩側（手上的桿子、腰上掛的）不跟著腳抬
  } else if (ap && !look.mist && !look.spr) taDraw(spr, ap, look); else wklDraw(spr, wk);
  wklPuff(wk); vg.restore();
  vg.globalAlpha = 1;
  if (isP) return;
  if (e.follow) R(vg, '#8fd07f', sx + 7, dy - 4, 2, 2);
  else if (e.k !== 'mon' && e.st === 'h') { R(vg, '#ff5a4a', sx + 7, dy - 7, 2, 4); R(vg, '#ff5a4a', sx + 7, dy - 2, 2, 1); }
  else if (e.st === 'f') R(vg, '#f2b441', sx + 7, dy - 4, 2, 2);
  if (e.k === 'mon') { foeMarks(e, sx, dy, now); seeBang(e, sx, dy, now); return; }
  actMarks(e, sx, dy, now);   // 眼睛、黃「？」、紅「！」、灰「…」（act.js）
  if (e.hp < e.mhp && e.st !== 's') { R(vg, '#0d141a', sx + 2, sy + 17, 12, 2); R(vg, e.hp / e.mhp > .4 ? '#8fd07f' : '#ee6a5c', sx + 2, sy + 17, Math.max(1, Math.round(12 * e.hp / e.mhp)), 2); }
}
// 野外敵人頭上（V2-K）：受傷的生命條、下一手的意圖圖示、失衡的星星。圖示 5×5，外圈描深色
const MARK = {
  atk: [['.#.#.', '.#.#.', '#.#.#', '#.#.#', '.#.#.'], '#efe6cf'],
  heavy: [['.##..', '.##..', '.##..', '.....', '.##..'], '#ff4a3a'],
  charge: [['.##..', '.##..', '.##..', '.....', '.##..'], '#f2b441'],
  bleed: [['..#..', '.###.', '#####', '#####', '.###.'], '#e0443a'],
  drain: [['..#..', '.###.', '#####', '#####', '.###.'], '#b05ad0'],
  poison: [['..#..', '.###.', '#####', '#####', '.###.'], '#7fd04a'],
  corrupt: [['#...#', '.#.#.', '..#..', '.#.#.', '#...#'], '#e07ab0'],
  guard: [['#####', '#####', '#####', '.###.', '..#..'], '#9fc3e8'],
  chant: [['.###.', '#...#', '#.#.#', '#...#', '.###.'], '#c79bff'],   // 下一手要唸咒；唸完是施術（V2-CC）
  spell: [['#.#.#', '.###.', '##.##', '.###.', '#.#.#'], '#e0a0ff']
};
function mark5(rows, col, x, y) {
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) rows.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') R(vg, '#0d141a', x + i + ox, y + j + oy, 1, 1); });
  rows.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') R(vg, col, x + i, y + j, 1, 1); });
}
function foeMarks(e, sx, dy, now) {
  const hurt = e.hp < e.mhp, by = dy - 3;
  if (hurt) { R(vg, '#0d141a', sx + 1, by - 1, 14, 4); R(vg, '#3a2226', sx + 2, by, 12, 2); R(vg, e.hp / e.mhp > .4 ? '#8fd07f' : '#ee6a5c', sx + 2, by, Math.max(1, Math.round(12 * e.hp / e.mhp)), 2); }
  const iy = (hurt ? by : dy) - 7;
  if (e.sb) {   // 失衡：三顆星繞頭轉
    for (let i = 0; i < 3; i++) { const a = now / 260 + i * 2.09, x = Math.round(sx + 8 + Math.cos(a) * 6), y = Math.round(iy + 3 + Math.sin(a) * 2); R(vg, '#0d141a', x - 1, y - 1, 3, 3); R(vg, '#f6dc6a', x, y, 1, 1); R(vg, '#fff6b0', x, y - 1, 1, 1); }
    return;
  }
  const k = foeIntent(e), m = MARK[k]; if (!m) return;
  mark5(m[0], k === 'heavy' && ((now / 220) | 0) % 2 ? '#ffd2c4' : m[1], sx + 6, iy);   // 蓄力後的重擊：驚嘆號紅白閃
}
// 地城的黑：每格一個暗度（看得到的照距離漸暗、見過的蓋深、沒見過全黑），小圖放大時開平滑，邊緣自然暈開；有燈再疊一圈暖光
let DKC = null, DKG = null;
function dunDark(now, pp, x0, y0, x1, y1) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1, r = 1 + lightVal() + .5;
  if (!DKC || DKC.width !== w || DKC.height !== h) [DKC, DKG] = mkc(w, h);
  const img = DKG.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = K(x0 + x, y0 + y), i = (y * w + x) * 4, dd = Math.hypot(x0 + x - P.x, y0 + y - P.y) / r;
    d[i] = 6; d[i + 1] = 4; d[i + 2] = 8; d[i + 3] = VIS[k] ? Math.min(150, dd * dd * 170) : SEEN[k] ? 222 : 255;
  }
  DKG.putImageData(img, 0, 0);
  vg.imageSmoothingEnabled = true; vg.drawImage(DKC, x0 * 16 - camx, y0 * 16 - camy, w * 16, h * 16); vg.imageSmoothingEnabled = false;
  const lv = lightVal(); if (!lv) return;
  const cx = pp[0] * 16 + 8 - camx, cy = pp[1] * 16 + 6 - camy, rr = (1.5 + lv) * 16 * (1 + Math.sin(now / 150) * .03), gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr);
  gr.addColorStop(0, 'rgba(255,160,60,.2)'); gr.addColorStop(1, 'rgba(255,160,60,0)');
  vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); vg.globalCompositeOperation = 'source-over';
}
function nightAlpha() { const h = (S.t % 1440) / 60; if (h >= 21 || h < 4.5) return .68; if (h >= 19) return (h - 19) / 2 * .68; if (h < 6.5) return (6.5 - h) / 2 * .68; return 0; }
function lighting(now, pp) {
  const a = nightAlpha(), hh = (S.t % 1440) / 60;
  if (a > .01) {
    lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, VW, VH); lg.fillStyle = `rgba(8,12,40,${a})`; lg.fillRect(0, 0, VW, VH);
    lg.globalCompositeOperation = 'destination-out';
    const hole = (cx, cy, r) => { const gr = lg.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(.55, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); lg.fillStyle = gr; lg.fillRect(cx - r, cy - r, r * 2, r * 2); };
    const vis = [];
    for (const L of LIGHTS) { const s = OBJSPR[L.o], cx = L.x * 16 + (s && s.w > 16 && OB[L.y * MW + L.x] === L.o ? s.ox + s.w / 2 : 8) - camx, cy = L.y * 16 + (L.o === O.LAMP ? -8 : 4) - camy, r = L.r * 16 * (1 + Math.sin(now / 170 + L.x * 3) * .035); if (cx < -r || cy < -r || cx > VW + r || cy > VH + r) continue; hole(cx, cy, r); vis.push([cx, cy, r, L.c]); }   // 寬的物件從正中亮，不是從左邊那格；L.c：燈自己的光色 'r,g,b'（勢力的燈，facdress.js）
    BLD.forEach((b, bi) => { if (!LIT[bi]) return; for (const w of b.wins) { const cx = w[0] * 16 + 8 - camx, cy = w[1] * 16 + 10 - camy, r = 34; if (cx < -r || cy < -r || cx > VW + r || cy > VH + r) continue; hole(cx, cy, r); vis.push([cx, cy, r]); } });
    hole(pp[0] * 16 + 8 - camx, pp[1] * 16 + 6 - camy, (3.1 + lightVal()) * 16);   // 提燈、火把照得遠一點（dun.js）
    vg.drawImage(lightC, 0, 0);
    vg.globalCompositeOperation = 'lighter';
    for (const [cx, cy, r, c] of vis) { const rr = r * .75, gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr), lc = c || '255,170,70'; gr.addColorStop(0, `rgba(${lc},${(c ? .34 : .2) * a})`); gr.addColorStop(1, `rgba(${lc},0)`); vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    vg.globalCompositeOperation = 'source-over';
  }
  if (hh >= 17.5 && hh < 20) R(vg, `rgba(255,120,50,${.11 * (1 - Math.abs(hh - 18.75) / 1.25)})`, 0, 0, VW, VH);
  else if (hh >= 5 && hh < 7.5) R(vg, `rgba(255,190,130,${.1 * (1 - Math.abs(hh - 6.25) / 1.25)})`, 0, 0, VW, VH);
}
function critters(now, hh, na, wx) {
  if (hh >= 7 && hh < 18.5 && SEASON < 3 && (wx === 'clear' || wx === 'overcast') && onWild()) FLOWERS.forEach((f, i) => {   // 白天:花叢邊的蝴蝶
    const t = now / 1000 + i * 2.3, sx = Math.round(f[0] * 16 + 8 + Math.sin(t * .9) * 12 + Math.sin(t * 2.3) * 4 - camx), sy = Math.round(f[1] * 16 - 2 + Math.cos(t * .7) * 7 - camy);
    if (sx < 0 || sy < 0 || sx > VW || sy > VH) return; const c = ['#f4f0e6', '#f2c94d', '#e9a0b8', '#8fc7f0'][i % 4];
    if (((now / 110 + i) | 0) % 2) { R(vg, c, sx - 1, sy, 1, 1); R(vg, c, sx + 1, sy, 1, 1); } else { R(vg, c, sx - 1, sy - 1, 1, 2); R(vg, c, sx + 1, sy - 1, 1, 2); }
    R(vg, '#2a2233', sx, sy, 1, 1);
  });
}
// 天候:陰雨雪先用 multiply 壓暗(不糊、不髒),粒子畫在光影之後、一律整數像素
const WXTINT = { overcast: '#c9ced8', rain: '#b6bfcd', downpour: '#a0abbd', snow: '#d3d9e1', blizzard: '#c3cbd5' };
function wxTint(wx) {
  if (!WXTINT[wx]) return;
  vg.globalCompositeOperation = 'multiply'; R(vg, WXTINT[wx], 0, 0, VW, VH); vg.globalCompositeOperation = 'source-over';
}
function wxParticles(now, na, wx) {
  const rain = wx === 'rain' || wx === 'downpour', snow = wx === 'snow' || wx === 'blizzard'; if (!rain && !snow) return;
  const big = wx === 'downpour' || wx === 'blizzard', n = rain ? (big ? 260 : 120) : (big ? 340 : 140), dim = 1 - na * .5;
  const SW = VW + 32, SH = VH + 32, wrap = (v, m) => ((v % m) + m) % m - 16;
  const slant = (rain ? (big ? .3 : .18) : (big ? .9 : .15)) * (typeof wxSlant === 'function' ? wxSlant() : 1);   // 正＝往西斜；風向與風級在 wx.js
  for (let i = 0; i < n; i++) {
    const near = h2(i, 4, 81) < .3, sp = rain ? (.17 + h2(i, 3, 81) * .08) * (near ? 1.3 : 1) : (big ? .07 : .022) * (.7 + h2(i, 3, 81) * .6) * (near ? 1.4 : 1);
    const fy = h2(i, 2, 81) * SH + now * sp - camy, y = Math.round(wrap(fy, SH));
    const sway = snow ? Math.sin(now / 900 + i * 1.7) * 3 : 0, x = Math.round(wrap(h2(i, 1, 81) * SW - camx - fy * slant + sway, SW));
    if (rain) {
      const a = (near ? .62 : .4) * dim, c = `rgba(196,214,238,${a})`, L = big ? 3 : 2;
      R(vg, c, x, y, 1, L); R(vg, c, x - (Math.abs(slant) > .2 ? Math.sign(slant) : 0), y + L, 1, L);
    } else {
      const c = `rgba(255,255,255,${(near ? 1 : .8) * dim})`;
      if (near) R(vg, c, x, y, 2, 2); else R(vg, c, x, y, 1, 1);
    }
  }
  if (wx === 'downpour') for (let i = 0; i < 40; i++) {   // 大雨打在地上的水花
    const b = ((now / 140) | 0) + i * 7, x = Math.round(h2(b, i, 82) * VW), y = Math.round(h2(i, b, 83) * VH);
    R(vg, `rgba(214,228,244,${.55 * dim})`, x - 1, y, 1, 1); R(vg, `rgba(214,228,244,${.55 * dim})`, x + 1, y, 1, 1); R(vg, `rgba(214,228,244,${.4 * dim})`, x, y - 1, 1, 1);
  }
}
function nightLife(now, hh, na, wx) {
  if (na > .3 && SEASON < 2 && !WXTINT[wx] && onWild()) for (let i = 0; i < FIREFLY.length; i++) {   // 夜裡的螢火蟲
    const f = FIREFLY[i], t = now / 1400 + i * 1.7, al = Math.max(0, Math.sin(now / 520 + i * 2.1)) * na * 1.3; if (al < .05) continue;
    const sx = Math.round(f[0] + Math.sin(t) * 9 + Math.sin(t * 2.7) * 3 - camx), sy = Math.round(f[1] + Math.cos(t * .8) * 6 - camy); if (sx < 0 || sy < 0 || sx > VW || sy > VH) continue;
    R(vg, `rgba(214,255,140,${al * .22})`, sx - 1, sy - 1, 3, 3); R(vg, `rgba(232,255,170,${Math.min(1, al)})`, sx, sy, 1, 1);
  }
  // 青霧藥林:林子裡終年飄著一層青色薄霧,清晨最濃(跟天候無關)
  const ma = AREAS.find(a => a[0] === '青霧藥林'), mal = hh >= 4 && hh < 9 ? .55 : .36;
  if (ma) for (let i = 0; i < 10; i++) {
    const r = 56 + h2(i, 4, 71) * 44, cx = (ma[1] + (h2(i, 1, 71) - .5) * 1.7 * ma[3]) * 16 + Math.sin(now / 9000 + i * 1.9) * 36 - camx, cy = (ma[2] + (h2(i, 2, 71) - .5) * 1.6 * ma[4]) * 16 + Math.cos(now / 11000 + i) * 12 - camy;
    if (cx < -r * 1.7 || cx > VW + r * 1.7 || cy < -r || cy > VH + r) continue;
    vg.save(); vg.translate(cx, cy); vg.scale(1.7, .6); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(168,232,222,${mal})`); gr.addColorStop(1, 'rgba(168,232,222,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
  }
  // 霧:天候是霧或大霧時才起(SHL_TIME 的霧只在 05:00–10:00,大霧整日);大雪時帶一點白茫
  const amt = (wx === 'heavyfog' ? .42 : wx === 'fog' ? .27 : wx === 'blizzard' ? .14 : 0) * (MAPS[CUR_MAP].fog || 1); if (amt <= .01) return;   // 腐骨沼的霧比灰窯原濃
  R(vg, `rgba(222,232,240,${amt * .45})`, 0, 0, VW, VH);
  const span = MW * 16 + 400;
  for (let i = 0; i < 26; i++) {
    const r = 70 + h2(i, 4, 60) * 70, cx = ((h2(i, 1, 60) * span + now * (.004 + h2(i, 2, 60) * .005)) % span) - 200 - camx, cy = h2(i, 3, 60) * MH * 16 - camy;
    if (cx < -r * 1.7 || cx > VW + r * 1.7 || cy < -r || cy > VH + r) continue;
    vg.save(); vg.translate(cx, cy); vg.scale(1.7, .55); const gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(228,236,242,${amt})`); gr.addColorStop(1, 'rgba(228,236,242,0)'); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
  }
}
function draw(now) {
  actPre(now);   // 跑條到了就出結果、誰看得到你、頭上按鈕該不該收（act.js）
  const se = TM.seasonOf(S.t); if (se !== GSEASON) { setSeason(se); buildObjSprites(); buildTownSprites(); buildWildSprites(); buildCampSprites(); buildSwampSprites(); buildMistSprites(); buildRoadSprites(); renderGround(); buildMini(); }   // 換季才重畫
  festSync();   // 節慶擺設（fest.js）
  stirSync();   // 鎮上動靜的臨時擺設、頭上的「！」（stir.js）
  npcSync();   // 墳、傳聞的富脈（npcs.js）
  const wx = wxNow();
  const fr = ((now / 500) | 0) % 2, pp = rpos(P, now), mw = MW * 16, mh = MH * 16, hh = (S.t % 1440) / 60, na = nightAlpha();
  camx = VW >= mw ? -((VW - mw) >> 1) : clamp(Math.round(pp[0] * 16 + 8 - VW / 2), 0, mw - VW);
  camy = VH >= mh ? -((VH - mh) >> 1) : clamp(Math.round(pp[1] * 16 + 8 - VH / 2), 0, mh - VH);
  NIGHT = na > .25; LIT.length = 0;   // 窗戶:夜裡屋內有人醒著才亮
  if (NIGHT) for (const e of S.ents) { if (e.dead || e.k !== 'npc' || e.st === 's') continue; const bi = BIN[K(e.x, e.y)]; if (bi >= 0) LIT[bi] = 1; }
  if (typeof atLitFix === 'function') atLitFix(hh);   // 窗一家一家亮、深夜一家一家熄（amb_town.js）
  vg.fillStyle = '#0d141a'; vg.fillRect(0, 0, VW, VH);
  vg.drawImage(GROUND[fr], -camx, -camy);
  amGround(now);   // 水面、風吹過的草、冰的亮點、地城的滴水（amb.js）
  const x0 = Math.max(0, (camx >> 4) - 1), x1 = Math.min(MW - 1, ((camx + VW) >> 4) + 1), y0 = Math.max(0, (camy >> 4) - 1), y1 = Math.min(MH - 1, ((camy + VH) >> 4) + 2);
  const dn = !outdoors();
  for (const g of S.gitems) { if (dn && !VIS[K(g.x, g.y)]) continue; if (g.x < x0 || g.x > x1 || g.y < y0 || g.y > y1) continue; const sx = g.x * 16 - camx, sy = g.y * 16 - camy; R(vg, 'rgba(20,16,30,.3)', sx + 4, sy + 13, 8, 1); vg.drawImage(itemIcon(g.id), sx + 4, sy + 5 - (((now / 600 + g.x) | 0) % 2)); }
  if (auto && auto.path.length) { const tk = auto.path[0], tx = tk % MW, ty = (tk / MW) | 0; vg.strokeStyle = `rgba(242,180,65,${.5 + Math.sin(now / 120) * .3})`; vg.strokeRect(tx * 16 - camx + 2.5, ty * 16 - camy + 2.5, 11, 11); }
  const rows = new Array(y1 - y0 + 1);
  const addE = (e, p) => { const r = Math.ceil(p[1] - .001) - y0; if (r < 0 || r > y1 - y0 || p[0] < x0 - 1 || p[0] > x1 + 1) return; (rows[r] || (rows[r] = [])).push([e, p]); };
  for (const e of S.ents) if ((!e.dead || isCorpse(e)) && (!dn || VIS[K(e.x, e.y)])) addE(e, rpos(e, now));   // 屍體（skin.js）
  addE(P, pp); if (typeof pwDrawList === 'function') for (const e of pwDrawList()) addE(e, rpos(e, now));   // 寵物（pet.js，不在 S.ents）
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) { const k = y * MW + x, o = OB[k]; if (o) drawObj(o, x, y, k, fr); }
    const r = rows[y - y0]; if (r) for (const [e, p] of r) (e.dead ? drawCorpse : drawEnt)(e, p, now);
  }
  { const ox = Math.round(pp[0]), oy = Math.ceil(pp[1] - .001) + 1; if (inb(ox, oy) && OB[K(ox, oy)] && !(dn && !VIS[K(ox, oy)])) { vg.globalAlpha = .45; drawEnt(P, pp, now); vg.globalAlpha = 1; } }   // 走到樹、牆後面：人再淡淡疊一層在上面，不會整個不見（第 37 批 7I）
  taFx(now);   // 做事飛出的碎屑（anim.js）
  if (dn) dunDark(now, pp, x0, y0, x1, y1);
  else { const M = MAPS[CUR_MAP]; critters(now, hh, na, wx); wxTint(wx); if (M.fx) M.fx(now, x0, y0, x1, y1, na, 0); stirFx(now, x0, y0, x1, y1); heroFx(now, x0, y0, x1, y1, na); lighting(now, pp); if (M.fx) M.fx(now, x0, y0, x1, y1, na, 1); wxParticles(now, na, wx); nightLife(now, hh, na, wx); mistFx(now, hh, na); }   // 紅霧潮（mist.js）   // M.fx：這張圖自己的特效，光影前、後各畫一次（腐骨沼的油光、磷火）
  drawSparks(now, dn);
  if (AIM) for (const e of AIM.cands) if (!e.dead) {   // 瞄準：可選的敵人描邊（深框＋閃的金框）
    const p = rpos(e, now), x = Math.round(p[0] * 16 - camx), y = Math.round(p[1] * 16 - camy) - 4;
    vg.strokeStyle = '#0d141a'; vg.strokeRect(x - .5, y - .5, 17, 20); vg.strokeStyle = ((now / 260) | 0) % 2 ? '#f2b441' : '#fff1b0'; vg.strokeRect(x + .5, y + .5, 15, 18);
  }
  if (hover && !PANEL) { vg.strokeStyle = 'rgba(255,255,255,.6)'; vg.strokeRect(hover[0] * 16 - camx + .5, hover[1] * 16 - camy + .5, 15, 15); }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(view, 0, 0, VW * zoom, VH * zoom);
  seeTags(now);   // 腳下的名牌（see.js）
  oreTags(now);   // 礦頭上的鎬子記號（art_ore.js），避開名牌
  drawFloats(now);
  foeRings(now);   // 敵人唸咒、蓄力的光環（mist.js）
  actPost(now);   // 頭上的按鈕、泡泡、跑條的圓圈、拿到東西的飄字（act.js）
  hintBar();   // 技能欄上方的提示列（hint.js）
}
function drawFloats(now) {
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.textBaseline = 'alphabetic';
  const fs = Math.max(12, Math.round(zoom * 4.8));
  FLOATS = FLOATS.filter(f => now - f.t0 < f.dur);
  for (const f of FLOATS) {
    const t = (now - f.t0) / f.dur; if (t < 0) continue; let x = f.x, y = f.y; if (f.ent && !f.ent.dead) { const p = rpos(f.ent, now); x = p[0]; y = p[1]; }
    // 同一個人（或同一格）同時飄好幾行（升級＋拿到的東西）：第一次畫時分到一條空的「道」，往上錯開一行，不疊在一起
    if (f.lane === undefined) { const at = (g) => (g.ent && !g.ent.dead ? g.ent.x + ',' + g.ent.y : g.x + ',' + g.y), k = at(f), used = FLOATS.filter(g => g !== f && g.lane !== undefined && !g.bubble && at(g) === k).map(g => g.lane); f.lane = 0; while (used.includes(f.lane)) f.lane++; }
    const sx = (x * 16 + 8 - camx) * zoom, sy = (y * 16 - 6 - camy) * zoom - (f.bubble ? 0 : t * zoom * 10) - (f.bubble ? 0 : f.lane * fs * 1.35);
    ctx.globalAlpha = t > .75 ? (1 - t) / .25 : 1;
    if (f.bubble && f.text.length > 1) {
      ctx.font = `700 ${fs * .92}px ${FONT}`; const w = ctx.measureText(f.text).width + fs;
      ctx.fillStyle = 'rgba(9,14,18,.9)'; ctx.fillRect(sx - w / 2, sy - fs * 1.55, w, fs * 1.6); ctx.fillStyle = '#efe6cf'; ctx.fillText(f.text, sx, sy - fs * .42);
    } else {
      ctx.font = `700 ${fs * (f.sm ? .95 : f.big ? 1.5 : 1.15)}px ${FONT}`; ctx.lineWidth = Math.max(3, zoom); ctx.strokeStyle = '#0d141a';
      const iw = f.ic ? fs * 1.3 : 0, tw = ctx.measureText(f.text).width; let tx = sx + iw / 2;   // 拿到的東西：圖示在字的左邊（act.js gainFloats）
      for (const r of SAY_RECTS) {   // 撞到旁邊人的泡泡（act.js）：挪到泡泡右邊，放不下就左邊
        const L = (tx - tw / 2 - iw) / dpr, R = (tx + tw / 2) / dpr, T = (sy - fs * 1.2) / dpr, B = (sy + fs * .3) / dpr;
        if (L < r[0] + r[2] && r[0] < R && T < r[1] + r[3] && r[1] < B) tx = (r[0] + r[2] + 4) * dpr + iw + tw / 2 < cv.width ? (r[0] + r[2] + 4) * dpr + iw + tw / 2 : (r[0] - 4) * dpr - tw / 2;
      }
      if (f.ic) ctx.drawImage(itemIcon16(f.ic), tx - tw / 2 - iw - 2, sy - iw * .9, iw, iw);
      ctx.strokeText(f.text, tx, sy); ctx.fillStyle = f.color; ctx.fillText(f.text, tx, sy);
    }
  }
  ctx.globalAlpha = 1; ctx.font = `700 ${fs * .8}px ${FONT}`;
  for (const e of S.ents) {
    if (e.dead || e.st !== 's') continue; const sx = (e.x * 16 + 13 - camx) * zoom, sy = (e.y * 16 - 4 - camy) * zoom; if (sx < 0 || sy < 0 || sx > cv.width || sy > cv.height) continue;
    const ph = ((now / 700 + e.x) % 1); ctx.globalAlpha = 1 - ph; ctx.lineWidth = 3; ctx.strokeStyle = '#0d141a'; ctx.fillStyle = '#bcd7f5';
    ctx.strokeText('z', sx + ph * zoom * 3, sy - ph * zoom * 6); ctx.fillText('z', sx + ph * zoom * 3, sy - ph * zoom * 6);
  }
  ctx.globalAlpha = 1;
}
