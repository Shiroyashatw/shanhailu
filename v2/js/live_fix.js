'use strict';
/* V2-1J 全區掛機巡檢：世界鐘（live.js）開著掛機時查到的問題在這裡修（docs/specs/batch41/b41_1J.md）。
 * 一、一拍裡的 HUD 只更新會變的：技能列、「眼下」卡、任務欄的位置這幾樣（量版面、重建整列）每 LJ_FULL 拍才重畫一次；時刻、各條、牌子照每拍更新。
 * 二、站著不動（世界鐘的拍）飽食、疲累只算一半（LJ_IDLE）；走路、做事、睡覺照舊。
 * 三、回不了床的人（床在牆裡、兩人同時睡一張、床被圍死）；四、疊在同一格的人每一步讓開；五、大賽站位在牆裡；六、1A 沒列到的快出事（宵禁、炎州的熱）；七、睡著的人擋走道；八、追不到你的野獸一再「甩掉」。 */
const LJ_FULL = 15;     // 一拍只輕畫；每 15 拍（中速 15 秒）整個重畫一次
const LJ_IDLE = 0.5;    // 站著不動的飽食、疲累倍率
let LJ_BEAT = 0, LJ_N = 0;
const LJ_NOP = () => {};
{ const T0 = lvTick; lvTick = function () { LJ_BEAT = 1; LJ_N++; try { return T0.apply(this, arguments); } finally { LJ_BEAT = 0; } }; }
// 輕畫：量版面、整列重建的那幾個先換成空的；其他包在 refreshHUD 上的（feelCheck、教學、天氣）照跑
{ const R0 = refreshHUD; refreshHUD = function () {
  if (!LJ_BEAT || LJ_N % LJ_FULL === 0) return R0.apply(this, arguments);
  const f = [renderSkillBar, gdRenderNow, qhudPlace]; renderSkillBar = gdRenderNow = qhudPlace = LJ_NOP;
  try { return R0.apply(this, arguments); } finally { [renderSkillBar, gdRenderNow, qhudPlace] = f; }
}; }
// 站著：飽食照醒著的一半、疲累 +1／時（再乘心志、負重這些）。這段本來就給了 food／fat／sleep 的（露宿、採集）不動
{ const B0 = tickBody; tickBody = function (o) {
  if (LJ_BEAT && o && o.food === undefined && o.fat === undefined && !o.sleep) o = Object.assign({}, o, { food: SAT_H.wake * LJ_IDLE, fat: 2 * LJ_IDLE });
  return B0.call(this, o);
}; }
/* 三、掛機巡出來、回不了床的人（live_soak 的床位檢查）：床在牆裡、跟同時睡的人搶一張床、床被圍死 */
// 渡陰關難民棚：賣餅的、賣柴的、苦參的草蓆就是難民（renlu.js RL.CAMP）睡的那幾張，難民來了兩人搶一張；改睡棚子兩邊的空地。
// 換人（npcs.js）會用 NPC_BASE 蓋回 DEF：兩份都改。窯首的床本來跟守墓人同一張（窯邊廬後來成了守墓人的屋），晚上坐的那格是牆
for (const [id, o] of [['dy_p1', { bed: [14, 20] }], ['zy_north', { bed: [57, 48] }], ['kl_sol4', { bed: [87, 25] }], ['yb_head', { bed: [56, 15], sched: [[5, 80, 4, 0], [19, 58, 17, 0]] }],
  ['dy_v1', { bed: [8, 20] }], ['dy_v2', { bed: [12, 20] }], ['np_kushen', { bed: [8, 26] }], ['zd_farm1', { bed: [75, 18] }],   // 鎮東城營房：程戈睡在兩張床中間的走道上，擋住賴恪勤的床
  ['gy2_gluew', { pos: [41, 49], sched: [[5, 41, 49, 2], [18, 36, 48, 1]] }]])   // 甘淵熬膠的魯嬸：白天站的那格是自己屋子的東牆，挪到牆外膠鍋旁
  for (const d of [DEF[id], typeof NPC_BASE !== 'undefined' && NPC_BASE[id]]) if (d) Object.assign(d, o);
// 破曉營營房：開口朝南，南邊那條被木籠的柵欄截斷、出不去；東牆開一格
{ const b0 = MAPS.guandao.build; MAPS.guandao.build = function () { b0.apply(this, arguments); const k = K(67, 22); if (OB[k] === O.CANVAS) { OB[k] = 0; delete OVAR[k]; } }; }
// 招搖鬼市：鬼七的床被兩個貨箱圍死；靠床那個挪開一格
{ const b0 = MAPS.zhaoyao.build; MAPS.zhaoyao.build = function () { b0.apply(this, arguments); const k = K(83, 63); if (OB[k] === O.ZY_CRATE && !OB[K(82, 63)]) { OB[K(82, 63)] = OB[k]; OVAR[K(82, 63)] = OVAR[k]; OB[k] = 0; delete OVAR[k]; } }; }
/* 四、疊在同一格的人（開局兩個人的站位同一格、生人擺上去時旁邊滿了、照時刻擺的驢隊）：每一步走完，能動的那個往旁邊讓一格 */
const ljFree = (e) => e.k !== 'mon' && !e.hsCar && !e.tnMe && !e.follow && e.st !== 's';
function ljUnstack() {
  const at = new Map();
  for (const e of S.ents) {
    if (e.dead) continue; const k = K(e.x, e.y), o = at.get(k); if (!o) { at.set(k, e); continue; }
    const v = ljFree(e) ? e : ljFree(o) ? o : null; if (!v) continue;
    for (const [dx, dy] of DIRS) {
      const nx = v.x + dx, ny = v.y + dy, nk = K(nx, ny);
      if (!passable(nx, ny, v) || OB[nk] === O.DOOR || at.has(nk) || entAt(nx, ny) || (P.x === nx && P.y === ny)) continue;
      v.x = nx; v.y = ny; v._path = null; at.set(nk, v); at.set(k, v === o ? e : o); break;
    }
  }
}
{ const W0 = worldStep; worldStep = function () { const r = W0.apply(this, arguments); hookRun(ljUnstack); return r; }; }
/* 五、驛傳大賽：腳夫等上場的一格（68,34）是驛站的牆，人會走進牆裡；挪到旁邊空著的 66,34 */
if (typeof CUP !== 'undefined' && CUP.yz) for (const w of CUP.yz.wait) if (w[0] === 68 && w[1] === 34) w[0] = 66;
/* 六、快出事前停（1A 沒列到的）：鎮北城宵禁時站在街上會被巡夜兵盤查犯夜 */
lvHoldAdd(function ljCurfew() {
  if (typeof zbHere !== 'function' || !zbHere() || !zbOnStreet() || zbPass() || !zbCurfew(S.t + 2)) return '';
  return '宵禁：鎮北城要宵禁了，你還在街上。進屋、住店拿憑條、或出城，世界鐘才往下走。';
});
// 炎州的熱：到了中暑那一檔每小時掉血（不會死）。跟太冷一樣說一句、按一下鍵照走（LV_SOFT）
LV_SOFT.push('太熱');
lvHoldAdd(function ljHeat() {
  if (typeof yzuHeatSt !== 'function' || mapId() !== 'yanzhou' || !outdoors()) return '';
  return lvSoft(yzuHeatSt(clamp(yzuS().heat + yzuHeatRate() * STEP_H, 0, 100)) <= 1, '太熱：熱得要掉血了。進屋、找陰涼、喝水退熱；按一下鍵時間照走。');
});
/* 七、找路：睡著的人擋在走道上（營帳兩排草蓆），把那一格當牆重找；路遠（鎮東城的農人從營房走回西南的田，找路的上限 3000 格不夠）找不到就放寬到整張圖再找一次，還是找不到一小時內不再試 */
let LJ_STEP = 0;   // 借過（byP）會再叫 stepTo：裡面那一次不重找，否則「避睡著的人」跟「避你」互相把路改回去、叫到堆疊爆掉
{ const S0 = stepTo; stepTo = function (e, tx, ty, maxN) {
  if (LJ_STEP) return S0.apply(this, arguments);
  LJ_STEP = 1; try { return ljStep.call(this, S0, arguments, e, tx, ty, maxN); } finally { LJ_STEP = 0; }
}; }
function ljStep(S0, args, e, tx, ty, maxN) {
  const p = e._path, tk = K(tx, ty);
  if (p && p.length && e._pt === tk) {
    const nk = p[p.length - 1], o = nk !== tk && entAt(nk % MW, (nk / MW) | 0);
    if (o && o !== e && (o.st === 's' || (o.k === 'mon' && e._wait && !(e._ljNo > S.t)))) {   // 睡著的人全當牆（findPath 的 _vis 先標成「下一次找路已走過」）：只避一格會在兩個睡著的人之間來回；站著不走的怪擋到第二回合也當牆
      for (const q of S.ents) if ((q.st === 's' || q === o) && !q.dead && q !== e && K(q.x, q.y) !== tk) _vis[K(q.x, q.y)] = _stamp + 1;
      const alt = findPath(e, e.x, e.y, tx, ty, maxN || 3000);
      // 前面是別的怪：繞遠超過 8 格就不繞，站著等補位
      if (alt && alt.length && (o.k !== 'mon' || window.WD_OFF || alt.length <= p.length + 8)) e._path = alt;
      else if (o.k === 'mon' && !window.WD_OFF) e._ljNo = S.t + 8;
    }
  } else if (!maxN || (maxN >= 3000 && !window.WD_OFF)) {
    // 記得走不到：下一個整點前不再找（城門都在整點開），也不往下叫（往下叫又會整張圖找一次）；人跟怪都一樣
    if (e._ljFar > S.t && e._ljFarK === tk) return window.WD_OFF ? S0.apply(this, args) : false;
    const q = findPath(e, e.x, e.y, tx, ty, maxN || 3000) || (maxN ? null : findPath(e, e.x, e.y, tx, ty, MW * MH));
    if (q && q.length) { e._path = q; e._pt = tk; } else { e._ljFar = S.t + 60 - S.t % 60; e._ljFarK = tk; if (!window.WD_OFF) return false; }
  }
  return S0.apply(this, args);
}
/* 八、追不到就放棄的野獸（炎州的畢方、灰屍：你站在牠拴繩外）回窩又看見你、又追、又「甩掉」：掛五天洗版、白拿腳力。
 * 放棄時記下你站的那格；你沒離開那格之前牠不再發覺你（挨了打照樣還手：beast.js monTurn 的 hit 那段不經過 notices） */
{ const M0 = monTurn; monTurn = function (e) { const aw = e.aw; const r = M0.apply(this, arguments); if (aw && !e.aw && e.ret) e._ljLost = K(P.x, P.y); return r; }; }
{ const N0 = notices; notices = function (e) { return e._ljLost !== K(P.x, P.y) && N0.apply(this, arguments); }; }
