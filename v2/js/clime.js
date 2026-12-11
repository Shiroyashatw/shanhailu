'use strict';
/* V2-M 季節與天候對野外的影響：鎮外每步的耗時（舊版 WX_SPEED）、寒意 P.cold 0–100（舊版 coldRate、SURVIVAL_STAGES.cold）。
 * 寒意每小時變化：野外 max(−2, 季節 + 時段 + 天候 + 地點 + 風與天象 − 禦寒)；鎮上 −3、屋內 −6。風、寒流見 wx.js wxColdAdd（V2-JB）；蓑衣還沒搬。
 * 寒意的疲累倍率、不回血、扣血在 tickBody；速度與命中由戰鬥（V2-K）讀 P.cold。 */
const COLD = SHL_DATA.TIME.COLD;
function exposure() { return !outdoors() || BIN[K(P.x, P.y)] >= 0 ? 'indoor' : inTown(P.x, P.y) ? 'town' : 'outdoor'; }
// 禦寒點數：身上裝備的 warm 加總，上限 4（舊版 warmPts；目前只有棉襖 warm 1，第二版還買不到）
function warmPts() { let w = 0; for (const s of EQ_SLOTS) { const B = P.eq[s] && SHL_DATA.BASES[P.eq[s]]; if (B && B.warm) w += B.warm; } return Math.min(COLD.WARM_MAX, w) + festWarm(); }   // 年夜飯暖身（fest.js）
// 各地的冷暖（V2 世界拓展）：地圖帶 cold（每小時寒意加減；北山的雪原正的、南山的火山帶負的），沒寫就是 0
const mapCold = () => (MAPS[mapId()] && MAPS[mapId()].cold) || 0;
function coldRate() {
  const ex = exposure(); if (ex !== 'outdoor') return COLD.RELIEF[ex];
  const fire = campCold(); if (fire !== null) return fire;   // 營火旁（camp.js）
  const T = SHL_TIME, t = S.t;
  return Math.max(COLD.OUT_FLOOR, T.sEff(t) + COLD.PHASE[T.phaseOf(t)] + COLD.WX[T.weatherHere(t)] + SHL_DATA.SEASON.REGION.default.COLD_OFFSET + mapCold() + wxColdAdd() - warmPts());
}
// 7H（製作人定案）：溫和的天氣不該凍死人。春夏秋的白天（清晨到黃昏，夜裡以外）、沒雨雪、沒寒流颶風、不在高寒的圖（北山、崑崙、本來就冷的圖）→ 寒意不累積、慢慢退；
// 夜裡、雨雪、冬天、高寒地照原本算法。濕身（泡水等）由各圖自己的 coldRate 包裝在後面加回去
const COLD_MILD = COLD.OUT_FLOOR, COLD_HIGH = ['beishan', 'kunlun'];
function coldMild() {
  const T = SHL_TIME, t = S.t, M = MAPS[mapId()] || {};
  if (T.seasonOf(t) === 3 || T.phaseOf(t) === 'night' || mapCold() > 0 || COLD_HIGH.includes(M.region)) return false;
  if (/rain|snow|downpour|blizzard|storm|sleet|hail/.test(T.weatherHere(t))) return false;
  return !(typeof wxIs === 'function' && (wxIs('cold', 'strike') || wxIs('typhoon', 'strike')));
}
{ const C0 = coldRate; coldRate = function () { const r = C0(); return exposure() === 'outdoor' && campCold() === null && coldMild() ? Math.min(r, COLD_MILD) : r; }; }
const coldStage = (v) => stageOf('cold', v === undefined ? P.cold || 0 : v);
// 每步（2 分鐘）結算一次；回傳這一步開始時的寒意效果（舊版：疲累倍率、扣血看切片起點）
function coldTick() {
  const c0 = P.cold || 0, fx = coldStage(c0).fx || {};
  P.cold = clamp(c0 + coldRate() * STEP_H, 0, 100);
  const a = coldStage(c0), b = coldStage(P.cold);
  if (a !== b && !P._away) log(P.cold > c0 ? `${SHL_DATA.TIME_STR.stat.cold}上來了：${b.name}。` : `身子暖回來了：${b.name}。`, P.cold > c0 ? 'bad' : 'good');
  return fx;
}
// 鎮外遇到雪、大雨、大霧、大雪，每步多花時間（走在路上懲罰較輕）；颶風來襲、大雪隔天的積雪再乘 wxPaceMul（wx.js）
// 腳下的地表另乘 GPACE（腐骨沼的淺水：涉水一步兩倍時間；map_fuzhao.js 填）
const GPACE = {};
function wxPace() {
  if (inTown(P.x, P.y) || !outdoors()) return 1;
  const s = SHL_DATA.TIME.WX_SPEED[SHL_TIME.weatherHere(S.t)], road = !!ROAD[K(P.x, P.y)];
  return (s ? (road ? s.road : s.wild) : 1) * wxPaceMul(road) * (GPACE[GR[K(P.x, P.y)]] || 1);
}
