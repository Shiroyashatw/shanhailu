'use strict';
/* V2-P 露宿與營火：生火、添柴、營火物件（燒著 → 餘燼 → 灰，灰隔天天亮清掉）、火旁取暖、露宿、夜警。
 * 規則照舊版 js/game.js 的 lightInfo／lightFire、addWood、burnHours、campHours、sleepInfo、campSleep、campRisk、localBeast、tarpNeeded／pitchTarp 搬，
 * 數值讀 SHL_DATA.CAMP、CAMP_STR、WX.CAMP、WX.WET_WOOD、TIME.COLD.RELIEF.camp、TIME.CAMP_RISK。
 * 風、颶風、熱旱野火、雷陣雨與颶風澆熄的規則在 wx.js（V2-JB、V2-LC），這裡的天候段叫它。沒搬：紅霧妖、獸潮、調息與「鮮」的回復加成、會不會餓死凍死的預警。 */
Object.assign(O, { CAMPFIRE: 92, EMBERS: 93, ASHES: 94 });
ODEF[O.CAMPFIRE] = { n: '營火', b: true, s: false, l: 0, t: '' };   // 光由 fireSync 動態加進 LIGHTS
ODEF[O.EMBERS] = { n: '餘燼', b: false, s: false, l: 0, t: '' };
ODEF[O.ASHES] = { n: '灰燼', b: false, s: false, l: 0, t: '' };
const CP = SHL_DATA.CAMP, CX = SHL_DATA.CAMP_STR, WXD = SHL_DATA.WX;
const WARM_R = 2, EMBER_MIN = 60;   // 火旁幾格算取暖（工項文件定 2 格，取方形範圍）；餘燼留多久（舊版沒有餘燼，第二版自訂）
const clockOf = (t) => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
const wxHere = () => outdoors() ? SHL_TIME.weatherHere(S.t) : 'overcast';   // 地城裡沒有天候（休息房生火、睡覺不吃雨雪；dun_room.js）

/* ---------- 營火的狀態：S.fires = [{ x, y, until 燒到幾時, out 已報過熄火 }] ---------- */
const fires = () => S.fires || (S.fires = []);
const fireState = (f) => S.t < f.until ? 'fire' : S.t < f.until + EMBER_MIN ? 'ember' : 'ash';
const fireDay = (t) => Math.floor((t - 360) / 1440);   // 06:00 換日（同 gather.js 的採集日）
const fireLeftH = (f) => Math.floor((f.until - S.t) / 30) / 2;   // 舊版 fireInfo：往下取到半小時
function fireNear(x, y) { return fires().find(f => fireState(f) === 'fire' && Math.max(Math.abs(f.x - x), Math.abs(f.y - y)) <= WARM_R) || null; }
// 把 S.fires 寫回地圖物件與光源（地圖每次載入都重新生成，營火只存在存檔裡）
let FIRE_KS = [];
function fireSync() {
  for (const k of FIRE_KS) { if (OB[k] >= O.CAMPFIRE && OB[k] <= O.ASHES) OB[k] = 0; delete OVAR[k]; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].camp) LIGHTS.splice(i, 1);
  FIRE_KS = [];
  if (!S || !S.fires) return;
  S.fires = S.fires.filter(f => !(fireState(f) === 'ash' && fireDay(S.t) > fireDay(f.until + EMBER_MIN)));
  for (const f of S.fires) {
    const k = K(f.x, f.y), st = fireState(f), low = f.until - S.t < 60; FIRE_KS.push(k);
    OB[k] = st === 'fire' ? O.CAMPFIRE : st === 'ember' ? O.EMBERS : O.ASHES;
    if (st === 'fire') { OVAR[k] = low ? 1 : 0; LIGHTS.push({ x: f.x, y: f.y, r: low ? 3 : 4.2, o: O.CAMPFIRE, camp: 1 }); }
    else if (st === 'ember') LIGHTS.push({ x: f.x, y: f.y, r: 1.6, o: O.EMBERS, camp: 1 });
  }
}
// 每步（tickPlayer）：熄火、火邊烤乾濕柴（舊版 WET_WOOD.DRY_PER_H）、夜警叫來的野獸天亮沒追著你就散了
function campTick() {
  if (S.t % 1440 === 360) S.ents = S.ents.filter(e => !(e.camp && !e.aw));
  if (!S.fires || !S.fires.length) return;
  for (const f of S.fires) if (!f.out && S.t >= f.until) { f.out = 1; if (!P._away && mdist(f, P) <= 8) log(SHL_DATA.TIME_STR.fireOut); }
  for (const f of S.fires) if (fireState(f) === 'fire' && wxDoused(f)) {   // 雷陣雨、颶風把沒遮的火澆熄：直接剩一堆濕灰（wx.js）
    f.until = S.t - EMBER_MIN; f.out = 1;
    if (mdist(f, P) <= 8) { log(SHL_DATA.WX_STR.doused, 'bad'); UI.float(f.x, f.y, '火被澆熄了', '#9fc3e8'); }
  }
  fireSync();
  if (countItem('wood_wet') && fireNear(P.x, P.y)) {
    P.dry = (P.dry || 0) + WXD.WET_WOOD.DRY_PER_H * STEP_H;
    if (P.dry >= 1) { P.dry -= 1; takeItems('wood_wet', 1); addItem('wood', 1); S._dried = (S._dried || 0) + 1; }
  }
  if (S._dried && !P._camp && S.t % 60 === 0) flushDried();
}
function flushDried() { if (S._dried) log(SHL_DATA.WX_STR.dried.replace('{n}', S._dried)); S._dried = 0; }
// 營火旁的寒意（clime.js 的 coldRate 呼叫）：舊版 exposure 'camp'，晴霧陰 −4、雨雪 −2；不在火旁回 null
function campCold() { return fireNear(P.x, P.y) ? SHL_DATA.TIME.COLD.RELIEF.camp[wxHere()] : null; }

/* ---------- 能不能在這裡紮營、遮蔽 ---------- */
function campBan(x, y) {
  const k = K(x, y);
  if (inTown(x, y)) return '鎮裡不能生火紮營，要歇腳就去客棧。';
  if (BIN[k] >= 0 || ZN[k] >= 0 || GR[k] === G.FIELD) return '這是別人的地方，不能在這裡紮營。';
  if (GR[k] === G.WATER || GR[k] === G.BRIDGE || wetGround(GR[k])) return '這裡沒辦法生火。';
  if (GR[k] === G.BOARD) return '';   // 腐骨沼的棧道：架高的木板是乾的，可以生火
  const a = areaAt(x, y); if (a && a[5] && a[5].nocamp) return a[5].nocamp;   // 地點不能紮營（腐骨沼只有北岸與水寨可以）
  if (CUR_MAP === 'fuzhao' && !(a && (a[0] === '北岸' || a[0] === '水寨'))) return '腳下是泡水的爛泥，生不了火。找棧道、水寨或北岸。';   // 地點的雜訊邊緣之間的濕地
  return '';
}
// shortcut: 油布棚只記搭在哪一格（S.tarp），地圖上不畫；要畫等有帳篷類物件時再補
const hasTarp = () => countItem('tarp') > 0;
const tarpAt = (x, y) => hasTarp() && !!S.tarp && mdist(S.tarp, { x, y }) <= WARM_R;
// 遮蔽（舊版 TM.sheltered：天然遮蔽或油布棚）：f(x, y) 回遮蔽的名字，沒有回 ''。wx.js 加赤石廢礦的礦坑口，sites.js 加坑道口與十里亭
const SHELTER_AT = [];
const shelterAt = (x, y) => { for (const f of SHELTER_AT) { const n = f(x, y); if (n) return n; } return ''; };
const sheltered = () => tarpAt(P.x, P.y) || !!shelterAt(P.x, P.y);
const tarpNeeded = () => hasTarp() && !sheltered() && WXD.PRECIP.includes(wxHere());
// 舊版 harshWx（不含狂風）：大雨、大雪且沒有遮蔽（身上的油布棚會先搭起來，算有遮蔽）
const harshNow = () => (wxHere() === 'downpour' || wxHere() === 'blizzard') && !(sheltered() || hasTarp());
function pitchTarp() {
  const h = WXD.CAMP.TARP_H; if (!passTime(h * 60, { fat: 1 / h })) return false;
  S.tarp = { x: P.x, y: P.y }; log(SHL_DATA.WX_STR.tarpUp.replace('{h}', h)); return true;
}

/* ---------- 生火、添柴 ---------- */
const burnH = () => CP.BURN[wxHere()] * wxBurnMul();   // 風：大風 ×0.75、狂風 ×0.5，擋風處不算（wx.js）
// 舊版 lightInfo：柴 ×2（乾柴先用，不夠補濕柴）＋火折子 ×1；野營 10 以上沒火折子可鑽木（多 0.5 小時）；用到濕柴多 0.5 小時；大雨沒遮蔽生不起火；
// 大風以上多 0.5 小時、狂風沒遮蔽、颶風沒天然遮蔽生不起火（wx.js）
function lightInfo() {
  const L = CP.LIGHT, dry = countItem('wood'), wet = countItem('wood_wet'), useTinder = countItem('tinder') >= L.tinder, drill = !useTinder && perk('ying', L.drillLv);
  const lack = [];
  if (dry + wet < L.wood) lack.push(`柴 ${dry + wet}/${L.wood}`);
  if (!useTinder && !drill) lack.push('火折子');
  const useDry = Math.min(dry, L.wood), useWet = Math.min(wet, L.wood - useDry);
  const block = wxFireBlock() || (wxHere() === 'downpour' && !(sheltered() || hasTarp()) ? SHL_DATA.WX_STR.noFireRain : '');
  return { lack, block, useTinder, drill, useDry, useWet, hours: L.h + (drill ? L.drillH : 0) + (useWet ? WXD.WET_WOOD.LIGHT_H : 0) + wxLightH() };
}
// 火生在旁邊的空格：走得過去、沒人、不是路或橋、不在別人的地上；原本的餘燼與灰可以重新生
function fireSpot() {
  const dirs = [[P.fx || 1, 0], [0, P.up ? -1 : 1]].concat(DIRS);
  for (const [dx, dy] of dirs) {
    const x = P.x + dx, y = P.y + dy, k = K(x, y), o = inb(x, y) ? OB[k] : -1;
    if (!(o === 0 || o === O.EMBERS || o === O.ASHES) || !passable(x, y) || entAt(x, y) || corpseAt(x, y) || ROAD[k] || campBan(x, y)) continue;   // 屍體上不生火（skin.js）
    return [x, y];
  }
  return null;
}
function campLight() {
  if (S.over || S.arrest) return false;
  const ban = campBan(P.x, P.y); if (ban) { log(ban, 'bad'); return false; }
  if (fireNear(P.x, P.y)) { log('營火已經燒著了。'); return false; }
  if (dangerNear()) { foeLog('沒辦法生火'); return false; }
  const li = lightInfo(), L = CP.LIGHT;
  if (li.block) { log(li.block, 'bad'); return false; }
  if (li.lack.length) { log('生不了火：缺' + li.lack.join('、') + '。', 'bad'); return false; }
  if (!fireSpot()) { log('旁邊沒有空地可以生火。', 'bad'); return false; }
  if (tarpNeeded() && !pitchTarp()) return false;
  takeItems('wood', li.useDry); takeItems('wood_wet', li.useWet); if (li.useTinder) takeItems('tinder', L.tinder);
  passTime(li.hours * 60, { fat: 1 / li.hours });   // 舊版生火這段疲累共 +1；半路有東西靠近也照樣把火生起來
  if (S.over) return false;
  const sp = fireSpot();
  if (!sp) { addItem('wood', li.useDry); addItem('wood_wet', li.useWet); if (li.useTinder) addItem('tinder', L.tinder); log('旁邊的空地被佔了，火沒生成。', 'bad'); UI.refresh(); return false; }
  // 舊版 4.2：生火的 2 根柴也算，每根照當下天候燒（晴霧陰 2、雨雪 1 小時），濕柴 ×0.75，一堆最多 12 小時
  const h = Math.min(CP.CAP_H, (li.useDry + li.useWet * WXD.WET_WOOD.BURN) * burnH());
  S.fires = fires().filter(f => f.x !== sp[0] || f.y !== sp[1]);
  S.fires.push({ x: sp[0], y: sp[1], until: S.t + Math.round(h * 60) });
  gainProf('ying', 4);
  log((li.drill ? '鑽木取火，' : '') + (li.useWet ? '拿濕柴硬生，' : '') + '生起營火，能燒 ' + Math.round(h * 10) / 10 + ' 小時。', 'good');
  fireSync(); wxWildfire(sp); UI.refresh(); return true;   // 熱旱的林地：6% 燒成野火（wx.js）
}
// 舊版 addWood：不花時間；先添乾柴再添濕柴（濕柴 ×0.75），每根照當下天候；一堆最多蓄到 12 小時
function addWood(f, n) {
  if (S.over || S.arrest || fireState(f) !== 'fire') return;
  const dry = countItem('wood'), wet = countItem('wood_wet'), cap = S.t + CP.CAP_H * 60, per = burnH() * 60;
  if (dry + wet < 1) return log('身上沒有柴。', 'bad');
  if (f.until >= cap) return log(`火已經蓄滿 ${CP.CAP_H} 小時，不用再添。`);
  let used = 0, usedWet = 0;
  while (used + usedWet < n && f.until < cap) {
    if (used < dry) { f.until = Math.min(cap, f.until + Math.round(per)); used++; }
    else if (usedWet < wet) { f.until = Math.min(cap, f.until + Math.round(per * WXD.WET_WOOD.BURN)); usedWet++; }
    else break;
  }
  takeItems('wood', used); takeItems('wood_wet', usedWet);
  log(`添了 ${used + usedWet} 根柴${usedWet ? `（濕柴 ${usedWet}）` : ''}，營火還能燒 ${fireLeftH(f)} 小時${f.until >= cap ? '（已蓄滿）' : ''}。`);
  fireSync(); UI.refresh();
}
function firePrompt(x, y) {
  const f = fires().find(q => q.x === x && q.y === y); if (!f) return;
  const left = fireLeftH(f), fill = Math.max(1, Math.ceil((S.t + CP.CAP_H * 60 - f.until) / (burnH() * 60))), have = countItem('wood') + countItem('wood_wet');
  const opts = [['添一根柴', () => addWood(f, 1)]];
  if (fill > 1 && have > 1) opts.push([`添柴蓄滿（${Math.min(fill, have)} 根）`, () => addWood(f, fill)]);
  if (countItem('sweet_potato')) opts.push([`丟一個番薯進火裡烤（10 分鐘・身上 ${countItem('sweet_potato')} 個）`, () => ckRoast()]);   // cook.js
  opts.push(['烹食', () => craftPanel('peng', 'fire')], ['煉藥' + (!countItem('stove') ? '（要行腳藥爐）' : S.jw && S.jw.broken && S.jw.broken.stove ? '（行腳藥爐炸壞了，要到藥鋪修）' : ''), () => craftPanel('yao', 'fire')], ['離開']);   // craft.js、panel_craft.js
  UI.choice('營火', `${left < 1 ? CX.fireLow : CX.fireLeft.replace('{h}', left)}。身上有柴 ${have} 根。`, opts);
}

/* ---------- 露宿 ---------- */
// 舊版 campHours：睡到下一個 05:00，至少 6 小時；05:00 還在 12 小時以後（白天打盹）就睡 8 小時
function campHours(now) { let w = Math.floor(now / 1440) * 1440 + CP.WAKE; if (w < now) w += 1440; const h = (w - now) / 60; return h > CP.SLEEP_MAX ? CP.SLEEP_H : Math.max(CP.SLEEP_MIN, h); }
// 地城裡沒有天亮可等：照舊版 DUN_REST 睡 8 小時（原本照露宿睡到 05:00，試玩睡了 9.7 小時）
// 舊版 sleepInfo：疲累回復 50 × 野營 50（×1.25）× 沒火（×0.5）× 大雨大雪沒遮蔽（×0.5）× 鋪蓋（×1.25）；火撐不到起床還差幾根
function sleepInfo() {
  const hours = outdoors() ? campHours(S.t) : SHL_DATA.DUN_REST.sleepH, need = hours * 60, f = fireNear(P.x, P.y), harsh = harshNow(), bedroll = countItem('bedroll') > 0;
  const short = f && f.until - S.t < need ? Math.ceil((need - (f.until - S.t)) / (burnH() * 60)) : 0;
  const rec = 50 * (perk('ying', 50) ? 1.25 : 1) * (f ? 1 : CP.NOFIRE_REC) * (harsh ? WXD.CAMP.HARSH_REC : 1) * (bedroll ? WXD.CAMP.BEDROLL_REC : 1);
  return { hours, lit: !!f, short, rec, harsh, bedroll, wake: S.t + Math.round(need) };
}
// 舊版 campRisk：0.12 + 0.13 × 睡眠 8 小時的平均暗度，× 低險地 0.6 × 野營 25（0.6）× 睡眠期間最壞的天候 × 大雨大雪沒遮蔽 1.5，封頂 0.85。有火沒火一樣
function campRisk(t) {
  if (!outdoors()) return 0;   // 地城裡沒有天候與夜路；怪另外算
  const T = SHL_DATA.TIME, C = T.CAMP_RISK; let sum = 0, wx = 1;
  for (let m = 0; m < 480; m += 10) { sum += T.DARK[SHL_TIME.phaseOf(t + m)]; wx = Math.max(wx, T.WX_RISK[SHL_TIME.weatherHere(t + m)] || 1); }
  const a = areaAt(P.x, P.y), W = (a && SHL_DATA.WILDS[AREA_ID[a[0]]]) || {};
  const harsh = (wxHere() === 'downpour' || wxHere() === 'blizzard') && !sheltered(), ty = wxCampRisk();   // 颶風來襲沒天然遮蔽 ×3，取代 ×1.5（wx.js）
  return Math.min(SHL_DATA.WORLD.RISK_CAP, (C.lo + (C.hi - C.lo) * sum / 48) * (W.risk === '低' ? 0.6 : 1) * (perk('ying', 25) ? 0.6 : 1) * wx * (ty || (harsh ? WXD.CAMP.HARSH_RISK : 1)));
}
// 舊版 localBeast：這一帶當季有獸跡的野獸抽一種；沒有（廢礦、岔口、荒野）就是狼
function localBeast() {
  const a = areaAt(P.x, P.y), W = a && SHL_DATA.WILDS[AREA_ID[a[0]]], s = SHL_TIME.seasonOf(S.t), R = SHL_DATA.SEASON.REGION.default;
  const t = W ? W.points.filter(p => p.kind === 'track' && FOE[p.enemy].beast && p.max + R.YIELD.track[s] + (R.TRACK[p.enemy] || [0, 0, 0, 0])[s] > 0) : [];
  return t.length ? pick(t).enemy : 'wolf';
}
// 夜警擲中：在 6–8 步外、你看不到的地方放一隻，牠已經察覺你、正朝你走來
function nightFoe() {
  const hid = [], seen = [];
  for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
    const d = Math.abs(dx) + Math.abs(dy), x = P.x + dx, y = P.y + dy; if (d < 6 || d > 8 || !passMon(x, y) || entAt(x, y)) continue;
    (los(x, y, P.x, P.y) ? seen : hid).push([x, y]);
  }
  for (const pool of [hid, seen]) for (let i = 0; i < 12 && pool.length; i++) {
    const [x, y] = pool.splice(Math.floor(rnd() * pool.length), 1)[0], pth = findPath({ k: 'mon' }, x, y, P.x, P.y, 3000);
    if (!pth || pth.length > 14) continue;
    const e = spawnFoe(localBeast(), x, y); e.camp = 1; alertFoe(e, false); return e;
  }
  return null;
}
function campSleep() {
  if (S.over || S.arrest) return;
  const ban = campBan(P.x, P.y); if (ban) return log(ban, 'bad');
  if (dangerNear()) return foeLog('沒辦法睡');
  if (tarpNeeded() && !pitchTarp()) return;
  const si = sleepInfo(), mins = Math.round(si.hours * 60), hit = rnd() < campRisk(S.t);
  const at = hit ? 2 * ri(1, Math.max(1, (mins >> 1) - 1)) : mins;   // 夜警擲中：睡到半路某個時刻被驚醒
  const t0 = S.t, fat0 = P.fat;
  const lamp = lampSleep(); P._camp = 1; const ok = passTime(at, { fat: -si.rec / si.hours, food: 1 }); P._camp = 0; lampWake(lamp);   // 舊版露宿飽食每小時 2；V2-RE 睡著減半
  restQi(si.lit ? 'camp' : 'cold', (S.t - t0) / mins);   // 露宿回氣（magic.js）
  if (S.over) return;
  gainProf('ying', 8);
  const foe = ok && hit ? nightFoe() : null;
  log(`露宿 ${Math.round((S.t - t0) / 6) / 10} 小時，睡到 ${clockOf(S.t)}${si.lit ? '' : '（沒有火，睡得不安穩）'}，疲累 −${Math.round(fat0 - P.fat)}。`);
  flushDried();
  if (foe) log('夜警！' + (fireNear(P.x, P.y) ? '營火外' : '黑暗裡') + '有東西逼近。', 'bad');
  if (!ok || foe) { log('你被驚醒了。', 'bad'); UI.emote(P, '!'); UI.stopAuto(); }
  save(); UI.refresh();
}

/* ---------- 鎮外按「休息」：露宿選單 ---------- */
function campMenu() {
  openPanel({ live: 1,
    render() {
      const ban = campBan(P.x, P.y), f = fireNear(P.x, P.y), li = lightInfo(), si = sleepInfo(), wake = clockOf(si.wake % 1440);
      const lightNote = f ? '火已經燒著了' : li.block || (li.lack.length ? '缺' + li.lack.join('、') : `${li.hours} 小時・柴 ${li.useDry + li.useWet}${li.useWet ? `（濕柴 ${li.useWet}）` : ''}・${li.useTinder ? '火折子 1' : '鑽木取火'}`);
      const sleepNote = (si.lit ? CX.sleepTip.replace('{wake}', wake).replace('{h}', Math.round(si.hours * 10) / 10) : CX.sleepTipDark.replace('{wake}', wake))
        + `。疲累約 −${Math.round(si.rec)}${si.bedroll ? '（有鋪蓋）' : ''}${si.harsh ? '・沒遮蔽，回復減半' : shelterAt(P.x, P.y) ? `・${shelterAt(P.x, P.y)}底下淋不著雨` : ''}${si.short ? '。' + CX.shortWood.replace('{n}', si.short) : ''}`;
      const foe = dangerNear() ? '附近有敵人' : '';   // 有敵人：要花時間的幾樣先灰掉，上面那句說牠在哪，不用點了才知道
      const opts = [optHTML({ act: 'sit', label: '坐一會兒', extra: foe || '1 小時', dis: !!foe }),
        f ? optHTML({ act: 'feed', label: '添一根柴', extra: CX.fireLeft.replace('{h}', fireLeftH(f)), dis: !(countItem('wood') + countItem('wood_wet')) })
          : optHTML({ act: 'light', label: '生火', extra: ban || foe || lightNote, dis: !!(ban || foe || li.block || li.lack.length) }),
        optHTML({ act: 'sleep', label: CX.sleepTo.replace('{wake}', wake), extra: ban || foe, dis: !!(ban || foe) }), sickDrinkOpt(), skyOpt(), dryOpt(), optHTML({ act: 'close', label: '算了' })];   // 看天色（mist.js）   // 喝生水（sick.js）   // 搭曬架（dry.js）
      return { title: '露宿', body: `<p class="say me">${esc(regionName(P.x, P.y))}。${ban ? esc(ban) : foe ? esc(needFoe()) + '，才能坐下、生火、睡。' : esc(sleepNote) + '。'}</p><div class="opts">${opts.join('')}</div>` };
    },
    on: { sit() { closePanel(); rest(1); }, light() { closePanel(); campLight(); }, feed() { const f = fireNear(P.x, P.y); if (f) addWood(f, 1); }, sleep() { closePanel(); campSleep(); }, drink() { closePanel(); sickDrink(); }, sky() { closePanel(); skyRead(); }, rack() { closePanel(); dryBuild(); } } });
}
function campTags() { const f = S && fireNear(P.x, P.y); return f ? `<span class="tag" style="color:#f2b441"${tipAt('fire')}>${fireLeftH(f) < 1 ? CX.fireLow : CX.fireLeft.replace('{h}', fireLeftH(f))}</span>` : ''; }

/* ---------- 畫：營火（三格火焰；快燒完時火小）、餘燼（兩格，炭火明滅）、灰（冬天石頭積雪） ---------- */
function buildCampSprites() {
  // 一圈石頭（橢圓，中心 8,14）：後半圈先畫、前半圈蓋在柴與火上面
  const RING = [[1, 13], [3, 11], [7, 10], [11, 11], [13, 13], [11, 16], [7, 17], [3, 16]], BACK = [0, 1, 2, 3, 4], FRONT = [5, 6, 7];
  const stones = (g, idx, snow) => idx.forEach(i => { const [x, y] = RING[i];
    R(g, OUT, x, y + 1, 3, 2); R(g, OUT, x + 1, y, 1, 1); R(g, '#7c7985', x, y, 3, 2); R(g, '#a5a4b0', x, y, 2, 1); R(g, '#5f5c69', x + 2, y + 1, 1, 1);
    if (snow) R(g, '#eef3f6', x, y, 2, 1); });
  const scorch = (g) => { for (const [x, y, w] of [[4, 12, 8], [3, 13, 10], [3, 14, 10], [3, 15, 10], [4, 16, 8]]) R(g, 'rgba(40,28,26,.5)', x, y, w, 1); };
  // 兩根柴交叉成 X：2 格粗，上緣亮、下緣暗，切口淺色
  const logs = (g, c, hi, end) => {
    for (const [x0, y0, x1, y1] of [[4, 12, 11, 15], [4, 15, 11, 12]]) for (let i = 0; i <= 7; i++) {
      const x = x0 + i, y = Math.round(y0 + (y1 - y0) * i / 7);
      R(g, OUT, x, y + 2, 1, 1); R(g, c, x, y, 1, 2); R(g, hi, x, y, 1, 1);
    }
    for (const [x, y] of [[3, 12], [3, 15], [12, 12], [12, 15]]) { R(g, OUT, x, y, 1, 2); R(g, end, x, y, 1, 1); }
  };
  // 火焰：每一欄的高度（三格輪流），外紅、中橘、內黃、底心白
  const FL = [[2, 5, 8, 9, 6, 2], [3, 7, 9, 7, 8, 3], [2, 6, 7, 10, 7, 4]];
  defObj(O.CAMPFIRE, 16, 20, 2, 3, (g, v, f) => {
    scorch(g); stones(g, BACK); logs(g, '#6b4424', '#9a6a3a', '#e8a050');
    const base = 14;
    FL[f].forEach((h0, i) => {
      const h = Math.max(1, Math.round(h0 * (v ? .45 : 1))), x = 5 + i, top = base - h;
      R(g, '#c8381f', x, top, 1, h);
      if (h > 2) R(g, '#f0852a', x, top + 1, 1, h - 1);
      if (h > 4 && i > 0 && i < 5) R(g, '#f6c24a', x, top + 3, 1, h - 3);
      if (h > 6 && i > 1 && i < 4) R(g, '#fff1b0', x, base - 3, 1, 2);
    });
    if (!v) { const sp = [[6, 2], [10, 1], [8, 0]][f]; R(g, '#ffd76a', sp[0], sp[1], 1, 1); R(g, 'rgba(255,200,90,.6)', [10, 5, 4][f], [4, 5, 3][f], 1, 1); }
    stones(g, FRONT);
    for (const i of [0, 4, 5, 6, 7]) R(g, 'rgba(255,170,80,.6)', RING[i][0] + 1, RING[i][1], 1, 1);   // 石頭向火的那面被照亮
  });
  defObj(O.EMBERS, 16, 20, 1, 2, (g, v, f) => {
    scorch(g); stones(g, BACK); logs(g, '#2e2224', '#4a3430', '#6a4a3a');
    for (const [x, y, c] of [[6, 13, f ? '#ff9a3a' : '#e8672e'], [9, 13, f ? '#e8672e' : '#ff9a3a'], [7, 14, '#c8381f'], [10, 15, f ? '#c8381f' : '#ff9a3a'], [5, 15, f ? '#ff9a3a' : '#8a2a1a'], [8, 12, '#8a2a1a']]) R(g, c, x, y, 1, 1);
    R(g, 'rgba(200,200,210,.55)', 8 + f, 7 - f, 1, 2); R(g, 'rgba(200,200,210,.35)', 9 - f, 3 - f, 1, 2);   // 一縷青煙
    stones(g, FRONT);
  });
  const snow = SEASON === 3;
  defObj(O.ASHES, 16, 20, 1, 1, (g) => {
    scorch(g); stones(g, BACK, snow);
    for (const [x, y, w] of [[6, 12, 4], [5, 13, 6], [4, 14, 8], [5, 15, 6]]) R(g, '#9d9aa6', x, y, w, 1);
    R(g, '#c3c1cb', 6, 12, 3, 1); R(g, '#c3c1cb', 5, 13, 2, 1); R(g, '#76737f', 8, 15, 3, 1);
    R(g, '#2a2022', 4, 14, 2, 1); R(g, '#2a2022', 10, 13, 2, 1); R(g, '#2a2022', 7, 14, 1, 1);   // 燒剩的炭頭
    stones(g, FRONT, snow);
  });
}
