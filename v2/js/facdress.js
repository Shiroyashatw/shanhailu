'use strict';
/* V2-9C 勢力建築共用件的套用：facDressAdd 登記一處（哪張圖、門在哪、哪一家），那張圖每次蓋好就在門的兩側擺旗、標誌物、燈，
 * 門楣畫門額（門那格不是 O.DOOR 就改擺立牌），門前鋪一塊 3×3 的徽紋，朝南的屋子牆腳畫一條色帶。
 * 擺之前每一格都查：空的、不是水、不在屋裡、不是門口那條路、不是鎮民站的地方、擺了不會把走得到的地方隔開；不行就換下一格，都不行就跳過那件。
 * 圖在 art_facdress.js；介面寫在 docs/specs/batch39/api_9C.md。 */
const FDS_SITES = [];   // { fac, map, door:[x,y], face:'n'|'s'|'e'|'w', b:BLD 代號?, skip:[件]?, tag? }
const FDS_DONE = {};    // 圖 → [{ site, put:{件:[x,y]}, plaque:bool }]（測試與回報看的）
const FDS_PLQ_AT = new Map();   // '圖:門那格' → 勢力（drawDoor 畫門額）
const FDS_DIR = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
// 各件想擺的位置：[往外幾格, 往旁邊幾格]（旁邊正負兩邊都試，先左後右）
// 門外那一排的左右兩格（[1, ±1]）不擺：門口三格要空著
const FDS_SLOT = { flag: [[1, -2], [1, 2], [1, -3], [1, 3], [2, -2], [2, 2], [1, -4], [1, 4], [1, -5], [1, 5]], mark: [[1, 2], [1, -2], [1, 3], [1, -3], [2, 2], [2, -2], [1, 4], [1, -4]],
  mark2: [[1, -3], [1, 3], [2, -3], [2, 3], [1, -4], [1, 4], [2, -2], [2, 2]], lamp: [[1, 3], [1, -3], [2, 2], [2, -2], [1, 4], [1, -4], [2, 3], [2, -3]], post: [[2, -2], [2, 2], [1, -2], [1, 2], [3, -2], [3, 2], [2, -3], [2, 3]] };
const FDS_FLAGS = new Set(), FDS_MARKS = new Set(); FDS_ORDER.forEach(f => { FDS_FLAGS.add(FDS_ID[f].flag); FDS_MARKS.add(FDS_ID[f].mark); });

// 登記一處（slots：{ 件: [[往外, 往旁邊]…] } 換掉預設的位置；往旁邊的正向：朝南的門往西、朝北往東、朝東往南、朝西往北）。b 給了就照屋子算朝向（門在哪面牆）；沒給、門那格是 O.DOOR 就找它的屋子；都沒有就要給 face
function facDressAdd(s) {
  if (!FDS_SET[s.fac]) throw new Error('facDressAdd：沒有這一家 ' + s.fac);
  if (!MAPS[s.map]) throw new Error('facDressAdd：沒有這張圖 ' + s.map);
  FDS_SITES.push(s); fdsHook(s.map); return s;
}
function fdsFace(s) {
  if (s.face) return s.face;
  const B = s.b && BLD[BIDX[s.b]]; if (!B) return 's';
  const [x, y] = s.door; return y === B.y ? 'n' : y === B.y + B.h - 1 ? 's' : x === B.x ? 'w' : 'e';
}
// 單擺一件（第二波佈置總壇用；在圖的 build 裡、或 facDress 之後叫）：v 是標誌物的哪一種（0／1）；燈順便加光
function facDressPut(fac, piece, x, y, v) {
  const o = FDS_ID[fac][piece], k = K(x, y); OB[k] = o;
  if (piece === 'mark') OVAR[k] = v ? 1 : 0;
  if (piece === 'lamp') LIGHTS.push({ x, y, r: ODEF[o].l, o, c: FDS_SET[fac].light, fds: 1 });
  return k;
}

/* ---------- 蓋圖之後擺上 ---------- */
// 走得通的格子（門一律當開的；不管人）
const fdsWalk = (k) => { const o = OB[k], gr = GR[k]; return gr !== G.WATER && gr !== G.DEEP && (!o || o === O.DOOR || (ODEF[o] && !ODEF[o].b)); };
// 割點（站一格就把走得通的地方分成兩半的格子）：擺東西不能擺在割點上，擺了也不能多出新的割點（不把路擠成一格寬）
function fdsCuts() {
  const N = MW * MH, wk = new Uint8Array(N), disc = new Int32Array(N), low = new Int32Array(N), cut = new Uint8Array(N), nb = new Int32Array(4); let t = 0; for (let k = 0; k < N; k++) wk[k] = fdsWalk(k) ? 1 : 0;
  const nbs = (c) => { let n = 0; const x = c % MW, y = (c / MW) | 0; if (x > 0) nb[n++] = c - 1; if (x < MW - 1) nb[n++] = c + 1; if (y > 0) nb[n++] = c - MW; if (y < MH - 1) nb[n++] = c + MW; return n; };
  for (let r = 0; r < N; r++) {
    if (disc[r] || !wk[r]) continue;
    const st = [[r, -1, 0]]; disc[r] = low[r] = ++t; let kids = 0;
    while (st.length) {
      const f = st[st.length - 1], c = f[0], n = nbs(c);
      if (f[2] < n) { const v = nb[f[2]++]; if (!wk[v]) continue; if (!disc[v]) { disc[v] = low[v] = ++t; if (c === r) kids++; st.push([v, c, 0]); } else if (v !== f[1]) low[c] = Math.min(low[c], disc[v]); continue; }
      st.pop(); if (!st.length) break; const p = st[st.length - 1][0]; low[p] = Math.min(low[p], low[c]); if (p !== r && low[c] >= disc[p]) cut[p] = 1;
    }
    if (kids > 1) cut[r] = 1;
  }
  return cut;
}
// 擺在 (x, y) 會不會把旁邊哪一格夾成一格寬的縫（左右都擋、上下通，或反過來）
function fdsSqueeze(x, y) {
  const k0 = K(x, y), blk = (a, b, t) => !inb(a, b) || (t && K(a, b) === k0) || !fdsWalk(K(a, b)), nar = (a, b, t) => (blk(a - 1, b, t) && blk(a + 1, b, t)) !== (blk(a, b - 1, t) && blk(a, b + 1, t));
  for (const [dx, dy] of DIRS) { const a = x + dx, b = y + dy; if (blk(a, b, 1) || ZN[K(a, b)] >= 0) continue; if (nar(a, b, 1) && !nar(a, b, 0)) return true; }
  return false;
}
function fdsApply(m) {
  for (const r of FDS_DONE[m] || []) for (const p in r.put) { const k = K(r.put[p][0], r.put[p][1]); if (FDS_OF(OB[k])) OB[k] = 0; }   // 同一張圖蓋兩次（開局 buildWorld 與 MAPS.wild.build 都接了）：先收掉自己上次擺的（別人用 facDressPut 擺的不動）
  const old = new Set((FDS_DONE[m] || []).map(r => r.put.lamp && K(r.put.lamp[0], r.put.lamp[1])));
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].fds && old.has(K(LIGHTS[i].x, LIGHTS[i].y))) LIGHTS.splice(i, 1);
  for (const k of [...FDS_PLQ_AT.keys()]) if (k.startsWith(m + ':')) FDS_PLQ_AT.delete(k);
  const done = FDS_DONE[m] = [];
  const sites = FDS_SITES.filter(s => s.map === m); if (!sites.length) return;
  // 不能擺的格子：每個門外那一格、鎮民平常站的格子（pos、床、作息表）
  const ban = new Set();
  for (let k = 0; k < MW * MH; k++) if (OB[k] === O.DOOR || OB[k] === O.HM_SHUT) for (const [dx, dy] of DIRS) { const x = k % MW + dx, y = ((k / MW) | 0) + dy; if (inb(x, y)) ban.add(K(x, y)); }
  for (const id in DEF) { const d = DEF[id]; if ((d.map || 'wild') !== m) continue; for (const s of [d.pos, d.bed].concat((d.sched || []).map(s => [s[1], s[2]]))) if (s && inb(s[0], s[1])) ban.add(K(s[0], s[1])); }
  for (const t in TN_LAY) { const L = TN_LAY[t]; if (L.rmap === m) for (const c of [L.cboard, L.mat, L.bai, L.med].concat(L.flags)) ban.add(K(c[0], c[1])); if (L.fmap === m) ban.add(K(L.board[0], L.board[1])); }   // 大會要擺榜、彩旗、墊子的格子
  let cuts = fdsCuts();
  for (const s of sites) {
    const face = fdsFace(s), [ox, oy] = FDS_DIR[face], sx = -oy, sy = ox, [dx0, dy0] = s.door, front = K(dx0 + ox, dy0 + oy);
    const r = { site: s, face, put: {}, plaque: false }; done.push(r);
    const lane = new Set([1, 2, 3].map(i => K(dx0 + ox * i, dy0 + oy * i)));   // 門口直直出去那三格留著
    const free = (x, y) => { if (!inb(x, y) || x < 1 || y < 1 || x > MW - 2 || y > MH - 2) return false; const k = K(x, y); return !OB[k] && GR[k] !== G.WATER && GR[k] !== G.DEEP && ZN[k] < 0 && !ban.has(k) && !lane.has(k); };
    const open = (x, y) => inb(x, y) && ZN[K(x, y)] < 0 && fdsWalk(K(x, y));
    const tryPut = (piece, slots, v) => {
      for (const [a, b] of slots) {
        const x = dx0 + ox * a + sx * b, y = dy0 + oy * a + sy * b; if (!free(x, y) || !open(x + ox, y + oy) || !open(x + ox * 2, y + oy * 2)) continue;   // 前面至少留兩格寬的路
        if (cuts[K(x, y)] || fdsSqueeze(x, y)) continue;
        const k = facDressPut(s.fac, piece, x, y, v), c2 = fdsCuts();
        let more = false; for (let i = 0; i < c2.length && !more; i++) if (c2[i] && !cuts[i]) more = true;
        if (!more) { cuts = c2; r.put[piece + (v ? '2' : '')] = [x, y]; return true; }
        OB[k] = 0; delete OVAR[k]; if (piece === 'lamp') LIGHTS.pop();   // 擋路了：收回來換下一格
      }
      return false;
    };
    const skip = new Set(s.skip || []), sl = (p) => (s.slots && s.slots[p]) || FDS_SLOT[p];
    if (OB[K(dx0, dy0)] === O.DOOR) { FDS_PLQ_AT.set(m + ':' + K(dx0, dy0), s.fac); r.plaque = true; } else if (!skip.has('post')) r.plaque = tryPut('post', sl('post'));
    if (!skip.has('flag')) tryPut('flag', sl('flag'));
    if (!skip.has('mark')) tryPut('mark', sl('mark'), 0);
    if (!skip.has('lamp')) tryPut('lamp', sl('lamp'));
    if (!skip.has('mark2')) tryPut('mark', sl('mark2'), 1);
    if (!skip.has('flag2') && s.flags === 2) tryPut('flag', FDS_SLOT.flag);
  }
}
// 每張圖只包一次：開局 buildWorld、換圖 MAPS[id].build
const FDS_HOOKED = new Set();
function fdsHook(m) {
  if (FDS_HOOKED.has(m)) return; FDS_HOOKED.add(m);
  const B0 = MAPS[m].build; MAPS[m].build = function () { const r = B0.apply(this, arguments); fdsApply(m); return r; };
  if (m === 'wild') { const W0 = buildWorld; buildWorld = function () { const r = W0.apply(this, arguments); fdsApply('wild'); return r; }; }
}

/* ---------- 畫：門額、起風的旗、燈色、地上的徽紋與色帶 ---------- */
{ const D0 = drawDoor; drawDoor = function (g, sx, sy, open, tx, ty) { const r = D0.apply(this, arguments); const f = FDS_PLQ_AT.get(CUR_MAP + ':' + K(tx, ty)); if (f) g.drawImage(fdsPlaque(f), sx, sy - 13); return r; }; }
// 起風（二級以上）、下大雨大雪：旗擺得大
function fdsWindy() { if (!S) return false; const w = SHL_TIME.windAt(S.t), wx = typeof wxNow === 'function' ? wxNow() : ''; return (w && w.level >= 2) || wx === 'downpour' || wx === 'blizzard'; }
{ const V0 = variantOf; variantOf = function (o, x, y, k) { if (FDS_FLAGS.has(o)) return fdsWindy() ? 1 : 0; return V0.apply(this, arguments); }; }
// 標誌物撞上去：照擺的是哪一種說
for (const f of FDS_ORDER) Object.assign(ODEF[FDS_ID[f].mark], { use(x, y, k) { const t = FDS_MARK[f][2][OVAR[k] ? 1 : 0]; log(`${FDS_SET[f].n}的${t[0]}：${t[1]}`); } });
// 地上：門前 3×3 的徽紋（石框、這家的底色、徽放大兩倍淡淡嵌進去）；朝南的屋子沿牆腳一條這家的色帶
function fdsFloor(g) {
  const tileOk = (x, y) => inb(x, y) && ZN[K(x, y)] < 0 && !isWallObj(OB[K(x, y)]) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.DEEP;
  for (const r of FDS_DONE[CUR_MAP] || []) {
    const s = r.site, S0 = FDS_SET[s.fac], [ox, oy] = FDS_DIR[r.face], cx = s.door[0] + ox * 2, cy = s.door[1] + oy * 2, px = (cx - 1) * 16, py = (cy - 1) * 16;
    g.save(); g.beginPath(); for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (tileOk(x, y)) g.rect(x * 16, y * 16, 16, 16); g.clip();
    R(g, 'rgba(30,26,36,.55)', px + 3, py + 3, 42, 42); R(g, '#8a8894', px + 4, py + 4, 40, 40); R(g, '#a8a6b0', px + 4, py + 4, 40, 1);
    R(g, S0.trim, px + 6, py + 6, 36, 36); R(g, S0.cloth, px + 7, py + 7, 34, 34);
    for (let i = 0; i < 4; i++) R(g, 'rgba(255,255,255,.08)', px + 7, py + 15 + i * 8, 34, 1);   // 石板的縫
    g.globalAlpha = .85; g.imageSmoothingEnabled = false; g.drawImage(fdsEmb(s.fac, 16), px + 8, py + 8, 32, 32); g.globalAlpha = 1;
    g.restore();
    const B = s.b && BLD[BIDX[s.b]];
    if (B && r.face === 's') { const y = B.y + B.h; for (let x = B.x; x < B.x + B.w; x++) if (tileOk(x, y)) for (let i = 0; i < 16; i += 4) R(g, ((x * 4 + i / 4) % 2) ? S0.trim : S0.cloth, x * 16 + i, y * 16 + 3, 4, 2); }
  }
}
{ const F0 = floorPass; floorPass = function (g) { const r = F0.apply(this, arguments); fdsFloor(g); return r; }; }

/* ---------- 先套好：跨區三家的分號分營與點、四象軍的營門 ---------- */
[
  ['star', 'guandao', [20, 36], 'dy_market'], ['dawn', 'guandao', [26, 48], 'dy_board'],
  ['star', 'zhenxi', [77, 37], 'zx_market'], ['star', 'zhenbei', [48, 40], 'zb_b_star'], ['dawn', 'zhenbei', [77, 51], 'zb_b_dawn'],
  ['star', 'zhennan', [74, 22], 'zn_b_star'], ['dawn', 'zhennan', [77, 37], 'zn_b_dawn'], ['star', 'zhendong', [49, 33], 'zd_b_star'], ['dawn', 'zhendong', [40, 39], 'zd_b_dawn'],
  ['star', 'zhaoyao', [67, 44], 'zy_starb'], ['star', 'hanyuan', [34, 54], 'hyn_b_star'],
  ['zhuque', 'zhennan', [64, 62], 'zn_b_ars'], ['qinglong', 'zhendong', [71, 20], 'zd_b_bar']
].forEach(([fac, map, door, b]) => facDressAdd({ fac, map, door, b }));
facDressAdd({ fac: 'star', map: 'wild', door: [67, 16], b: 'hy_market', slots: { flag: [[3, -4], [3, -5], [2, -4]], mark: [[3, -5], [4, -5], [2, -5]], lamp: [[3, -6], [4, -6]], mark2: [[3, -7], [5, -5]] } });   // 灰窯天星分號門前那條街只有兩格寬：旗擺到東南邊的空地
facDressAdd({ fac: 'dawn', map: 'zhenxi', door: [19, 31], face: 'n' });   // 鎮西破曉分營是帆布圍子（門開在東邊一格寬的縫上），擺在北面朝校場那邊
facDressAdd({ fac: 'warlord', map: 'zhenxi', door: [34, 27], face: 'w', flags: 2, slots: { flag: [[1, 5], [1, -1], [4, -3]], mark: [[3, 2], [3, -1]], lamp: [[1, -6], [4, -1]], mark2: [[3, 1], [5, 1]] } });   // 白虎營營房朝校場的西牆（營房的門都朝一格寬的巷子，不擺）
facDressAdd({ fac: 'xuanwu', map: 'zhenbei', door: [42, 25], face: 'e', b: 'zb_b_bar', slots: { flag: [[4, -1], [6, 1]], mark: [[4, 2], [2, 4]], lamp: [[1, 1], [8, -2]], mark2: [[4, 4], [3, 6]] } });   // 玄武營兵舍朝校場的東牆（門朝一格寬的巷子）
facDressAdd({ fac: 'dawn', map: 'guandao', door: [74, 26], face: 'n', flags: 2, slots: { flag: [[3, -2], [5, 2], [4, -3]], mark: [[4, -1], [3, -1]], lamp: [[2, -5]], mark2: [[5, -1], [5, -2]] } });   // 破曉營的轅門（門外是官道，擺在門裡）
facDressAdd({ fac: 'heishui', map: 'guandao', door: [31, 55], face: 's' });   // 渡陰後巷鬼市口：巷口北邊那塊空地，朝巷子
facDressAdd({ fac: 'heishui', map: 'zhaoyao', door: [78, 58], b: 'zy_wareb', slots: { flag: [[3, 2], [3, -3]], mark: [[3, -3], [3, 3]], lamp: [[4, 2]], mark2: [[4, -2]] } });   // 招搖後碼頭倉房（晚潮後的南山鬼市）：門前一排貨箱，擺到貨箱外面
facDressAdd({ fac: 'heishui', map: 'heishui', door: [40, 57], face: 's' });   // 黑水渡碼頭：苦力頭那排泊位的棧橋邊（往西挪開，不擋待售那間宅子的門面）
facDressAdd({ fac: 'star', map: 'heishui', door: [95, 41], face: 's' });   // 天星水路碼頭
