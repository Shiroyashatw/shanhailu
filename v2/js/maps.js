'use strict';
/* V2-Q 換地圖：一張圖＝一個 id＋一支生成函式（MAPS）。每張都是 MW×MH，用不到的地方填實心。
 * S.map 現在在哪張（沒有＝wild，舊存檔照讀）；S.maps 收著不在的那幾張的狀態（MAP_KEYS 那幾樣＋left 離開的時刻）。
 * 地圖陣列（GR、OB、ZN、BIN、ROAD、LIGHTS、DOORS、SIGNS、CONT_INIT、NODE_AT、OVAR）只放現在這張。
 * 不在的圖不跑回合；回地表時補跑錯過的換日（dawn 在地城裡不跑），鎮民直接站到作息表上的位置。 */
const MAPS = { wild: { build: buildWorld } };   // dun.js 登記 guyao1、guyao2：{ build, init, name }
const MAP_KEYS = ['ents', 'cont', 'gitems', 'doors', 'fires', 'seen'];
let CUR_MAP = 'wild';   // 地圖陣列現在是哪一張（start 先 buildWorld）
const mapId = () => (S && S.map) || 'wild';
const onWild = () => mapId() === 'wild';

// 把地圖陣列換成 id 那張
function mapArrays(id) {
  if (CUR_MAP === id) return;
  for (const o of [DOORS, CONT_INIT, SIGNS, OVAR, NODE_AT]) for (const k in o) delete o[k];
  MAPS[id].build(); CUR_MAP = id;
  if (typeof mapRedraw === 'function') mapRedraw();   // render.js：換地表畫面、小地圖
}
function gotoMap(id, x, y) {
  const from = mapId(); if (!S.maps) S.maps = {};
  const pals = S.ents.filter(e => e.follow && !e.dead);   // 同伴跟著走
  S.ents = S.ents.filter(e => !pals.includes(e));
  const fs = S.fires; S.fires = []; fireSync();   // 營火從這張圖的陣列上拿掉，狀態跟著這張圖收起來
  const st = S.maps[from] = { left: S.t }; for (const k of MAP_KEYS) st[k] = k === 'fires' ? fs : S[k];
  S.map = id; const m = S.maps[id]; delete S.maps[id];
  mapArrays(id);
  if (m) for (const k of MAP_KEYS) S[k] = m[k];
  else { S.ents = []; S.cont = {}; S.gitems = []; S.doors = {}; S.fires = []; delete S.seen; MAPS[id].init(); }
  P.x = x; P.y = y; P._path = null;
  for (const e of pals) {
    const p = DIRS.map(([dx, dy]) => [x + dx, y + dy]).find(([nx, ny]) => passable(nx, ny, e) && !entAt(nx, ny));
    if (p) { e.x = p[0]; e.y = p[1]; } else { e.x = x; e.y = y; }
    e._path = null; S.ents.push(e);
  }
  if (id === 'wild') wildBack(m ? m.left : S.t);
  fireSync(); if (id === 'wild') questMark();
  if (typeof dunArrive === 'function') dunArrive();
  unstick(); UI.refresh();
}
// 回到地表：補跑錯過的 06:00 換日；鎮民照作息表站好（睡覺時間就躺在床上）；野外的敵人回窩
function wildBack(t0) {
  P._away = 1;
  for (let d = Math.floor((t0 - 360) / 1440) + 1; d * 1440 + 360 <= S.t; d++) dawn();
  P._away = 0;
  const h = hour(), taken = new Set([K(P.x, P.y)]);
  for (const e of S.ents) {
    e._path = null;
    if (e.dead) continue;
    if (e.k === 'mon') { e.x = e.hx; e.y = e.hy; e.aw = e.ret = 0; }
    if (e.k !== 'npc' || e.follow || e.down) { taken.add(K(e.x, e.y)); continue; }
    const d = DEF[e.def], sl = d.sleep && inHours(h, d.sleep) && !(e.awake > S.t);
    const a = sl ? [0, ...(d.bed || d.pos)] : e.hurt >= day() ? [0, ...(d.bed || d.pos)] : anchorOf(d, h), k = K(a[1], a[2]);
    if (taken.has(k)) { taken.add(K(e.x, e.y)); continue; }   // 那一格已經有人：原地不動，自己會走過去
    e.x = a[1]; e.y = a[2]; taken.add(k);
    if (sl) { e.st = 's'; e._bed = k; } else if (e.st === 's') e.st = 'n';
  }
}
// 讀檔（loadState）：舊存檔沒有 S.map 就是在地表；地圖陣列換成存檔那張
function mapLoad() {
  if (!S.map) S.map = 'wild'; if (!S.maps) S.maps = {};
  if (S.map !== 'wild') CUR_MAP = null;   // 地城每輪格局不同：同一張 id 也要照這份存檔重蓋
  mapArrays(S.map); if (typeof dunArrive === 'function') dunArrive(); }
