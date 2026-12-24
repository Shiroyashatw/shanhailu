'use strict';
/* V2-SB 大事件・旱年（SPEC-V2-CAL 第 2 節第 2 列）。共用的 ev2* 在 evt_flood.js。
 * 時節：夏天；熱旱連著來兩次（這個夏天的熱旱過去了，而且同一個夏天還有一次、或去年夏天也有；排程照 wx.js 的 SHL_TIME.yearSchedule），之後每天擲 6%；一年最多一次。
 * 階段：井水降 4 日 → 限水 5 日 → 祈雨 4 日 → 落雨 2 日（約 15 日）。
 *   看得到的：灰窯鎮井邊排一列水桶與人龍；鎮外的草枯黃、地乾裂；小溪縮窄露出河床；窯神廟前搭祈雨壇；藥鋪門外躺著中暑的人。
 *   正路：南邊空地挖新井（兩小時一次，三次挖成，鎮衙出錢；挖成的井往後一直在）；小溪邊的運水車運水進鎮；替懸壺社收治中暑的人（薄荷一份）；祈雨壇上香。
 *   求雨（限水起窯神廟前就有壇）：會祝術的自己站上壇念祝（一小時、氣與成數照枯柳村祈雨 fest_local2.js 的 FLQ、flRainOdds；一天一次，失敗耗氣、累）；
 *     不會的請壇邊的遊方術士（DRO.HIRE 兩、一小時、成數 DRO.HIRE_P，失敗錢不退）。成了：沿用 S.fl.rain（m: 'wild'）灰窯原下三天雨、算兩車水、直接進「落雨」。
 *     一場旱只求得下一次雨：枯柳村祈雨在這場旱裡求成過（或這裡先求成、旱已到落雨），另一邊就不再加成。
 *   暗路：運水車裝自己的水、偷人家門口水缸的水（偷竊），再到井邊人龍高價賣（發災財）。
 *   不管：旱期糧價 ×1.3、採集點產量減半、林子裡生火更容易引起野火、中暑的人一天比一天多；結局「赤地」時這些撐到這一季結束。
 * 結局：甘井（新井挖成、水也運夠）、熬過、赤地。
 * 存檔：S.evt.cur.d；S.evt.x.dr = { yr 哪一年發過, until 赤地的後果到哪天, well 新井挖成了, at { dig, altar, cart } 擺在哪格 }。 */
const DRO = {
  ST: [['low', '井水降', 4], ['ration', '限水', 5], ['pray', '祈雨', 4], ['rain', '落雨', 2]],
  P: 0.06, PRICE: 1.3, WELL: 3, PAY: { dig: 8, haul: 6, cure: 3 }, SELL: 8, HEAT_MAX: 4, HIRE: 30, HIRE_P: 0.55, FAIL_FAT: 20
};
const DRO_AT = {
  buckets: [[85, 25], [86, 25], [87, 25], [88, 25], [89, 25]], queue: [[85, 26], [87, 26], [89, 26]], dig: [104, 33], altar: [80, 22], cart: [30, 40],
  cots: [[63, 39], [65, 39], [69, 39], [71, 39]], jars: [[91, 41], [99, 41], [63, 41]]
};
ITEMS.ev2_water = { n: '一桶水', t: 'goods', v: 2, w: 3, ic: 'parcel', desc: '一桶清水。旱年裡，井邊排隊的人什麼價錢都肯出。' };
const droEv = () => ev2Ev('drought');
const droSt = (e) => DRO.ST[e.st][0];
const droX = () => ev2X('dr', { yr: -1, until: 0, well: 0, at: {} });
// 新井、祈雨壇、運水車的格子：第一次擺時在預定處附近找空地，記進存檔（挖成的井往後一直在那裡）
const droAt = (n) => { const A = droX().at; return A[n] || (A[n] = ev2Free(DRO_AT[n][0], DRO_AT[n][1], 4) || DRO_AT[n]); };
const droDry = () => { const e = droEv(); return !!(e && e.st < 3) || !!(S && S.evt && droX().until >= day()); };   // 旱期（與赤地的那一季）

// 熱旱「連著來兩次」：這個夏天的熱旱過去了，而且這個夏天還有另一次、或去年夏天也來過（照 wx.js 的天象排程；排程一個夏天多半只排一次）
function droTwice(t) {
  const SD = SHL_DATA.TIME.SEASON_DAYS, wd = SHL_TIME.wdayOf(t), y = Math.floor(wd / (SD * 4)), se = Math.floor(wd / SD);
  const sum = (yy, s) => yy < 0 ? [] : SHL_TIME.yearSchedule(S.seed, yy).filter(e => e.kind === 'drought' && Math.floor(e.strikeStart / SD) === s);
  const now = sum(y, se), past = now.filter(e => e.strikeEnd < wd).length;
  return past >= 1 && (now.length >= 2 || sum(y - 1, se - 4).length >= 1);
}
function droTry(d) {
  if (SHL_TIME.seasonOf(S.t) !== 1 || droX().yr === SHL_TIME.yearOf(S.t) || !droTwice(S.t)) return null;
  return ev2R('drought', d) < DRO.P ? 'huiyao' : null;
}
function droEnter(ev, i, d) {
  const k = DRO.ST[i][0], X = droX();
  if (k === 'low') { X.yr = SHL_TIME.yearOf(S.t); evtLog('【旱年】熱旱接連兩回，灰窯鎮的井水一天比一天低，井邊排起了水桶。鎮衙在南邊空地招人挖新井。', 'bad'); }
  if (k === 'ration') evtLog('【旱年】鎮衙貼出告示：一戶一天兩桶水。小溪縮得只剩中間一線，運水車在河邊等人推。', 'bad');
  if (k === 'ration') evtLog('【旱年】窯神廟前搭起了祈雨壇，一個遊方術士在壇邊擺了攤：「求雨，三十兩。」會祝術的也可以自己上壇。');
  if (k === 'pray') evtLog('【旱年】鎮民在祈雨壇前跪了一片。');
  if (k === 'rain') evtLog('【旱年】天邊起了雲，落雨了。井水慢慢回升。', 'good');
}
function droDay(ev, d) {
  const x = ev.d, k = droSt(ev);
  if (k === 'rain') return;
  x.heat = Math.min(x.cured + DRO.HEAT_MAX, x.heat + 1);   // 中暑的人一天多一個（藥鋪門外最多躺四個）
  if (k !== 'low') { x.thirst++; if (!X_DR_WELL(x)) twShift('P', -0.5, 'huiyao'); }
}
const X_DR_WELL = (x) => x.wellP >= DRO.WELL;
function droEnd(ev, d) {
  const x = ev.d, X = droX(), sc = (X_DR_WELL(x) ? 2 : 0) + Math.min(2, Math.floor(x.water / 2)) + Math.min(2, Math.floor(x.cured / 2));
  const res = sc >= 4 && X_DR_WELL(x) ? 'held' : sc >= 2 ? 'hard' : 'grim', name = { held: '甘井', hard: '熬過', grim: '赤地' }[res];
  if (X_DR_WELL(x)) X.well = 1;
  if (res === 'grim') { X.until = d + SHL_DATA.TIME.SEASON_DAYS - SHL_TIME.dayOfSeason(S.t); ev2Hurt('huiyao', 2); }
  if (res === 'held') favorAdd(3, 'drought', 'huiyao');
  ev2Chron(`灰窯鎮鬧旱年，${{ held: '南邊挖出了一口新井，熬過了旱季', hard: '一戶兩桶水，總算撐到落雨', grim: '地裂了，糧價漲了一整季' }[res]}。`);
  return { res, name, line: `灰窯鎮旱年過去了（${name}）。新井挖了 ${x.wellP}／${DRO.WELL} 回、你運水 ${x.water} 車、收治中暑的 ${x.cured} 人${x.stolen ? `；偷水 ${x.stolen} 回` : ''}${x.hoard ? `；高價賣水 ${x.hoard} 桶` : ''}。` };
}
EVT_DEFS.drought = {
  n: '旱年', stages: DRO.ST.map(([k, n, days]) => ({ k, n, days })),
  roll: droTry,
  start(ev) { Object.assign(ev.d, { wellP: 0, water: 0, cured: 0, heat: 1, thirst: 0, prayed: 0, stolen: 0, hoard: 0, jar: [] }); },
  enter: droEnter, day: droDay, end: droEnd,
  towns: () => ['huiyao', 'duyin'],
  tag: (ev) => `灰窯旱年・${DRO.ST[ev.st][1]}`,
  what: (ev) => ({ low: '井水在降：南邊空地挖新井、小溪邊運水進鎮。', ration: '限水了：一戶一天兩桶。中暑的人躺在藥鋪門外。窯神廟前的壇可以求雨（會祝術自己上，或請術士）。', pray: '鎮民在窯神廟前祈雨。', rain: '落雨了，旱快過去了。' })[droSt(ev)] + (ev.st < 3 ? `旱期糧價 ×${DRO.PRICE}、採集少一半、林子裡生火易起野火。` : ''),
  rumor(ev) { return { low: '聽說灰窯的井水降得厲害，井邊一早就排了水桶。', ration: '灰窯限水了，一戶一天兩桶。窯神廟前來了個遊方術士，說給錢就求得來雨。', pray: '灰窯的人在窯神廟前跪著祈雨。', rain: '灰窯總算落雨了。' }[droSt(ev)]; },
  notice: (ev) => ev.st < 3 ? ['灰窯旱年', `挖新井（2 小時，鎮衙 ${DRO.PAY.dig} 兩，三回挖成）；小溪邊推運水車進鎮（1.5 小時，${DRO.PAY.haul} 兩）；藥鋪門外收治中暑的人（薄荷一份）。${ev.st ? '窯神廟前設壇求雨。' : ''}囤水高價賣者，鎮衙記名。`] : null,
  view(ev) {
    const x = ev.d;
    return ev2Num([['ui_explore', '新井', X_DR_WELL(x) ? '挖成了' : `${x.wellP}／${DRO.WELL}`], ['parcel', '你運的水', x.water], ['antidote', '你收治', x.cured], ['bedroll', '躺著中暑的', Math.max(0, x.heat - x.cured)], ['incense', '祈雨', x.prayed], ['ui_talk', '求雨', droRained(ev) ? '求成了' : '還沒']])
      + `<p class="note">新井挖成、運水與收治加起來夠多是「甘井」；做了一些是「熬過」；不然是「赤地」：糧價 ×${DRO.PRICE}、採集少一半、野火多，撐到這一季結束。</p>`;
  }
};

/* ---------- 看得到的：水桶人龍、新井、祈雨壇、運水車、中暑的人、水缸；枯草、乾裂、河床 ---------- */
EV2_OBJ.push(() => {
  const ev = droEv(), out = []; if (mapId() !== 'wild') return out;
  if (droX().well || (ev && X_DR_WELL(ev.d))) out.push([...droAt('dig'), O.EV2_DIG, 1]);
  if (!ev) return out;
  const x = ev.d, k = droSt(ev);
  if (k === 'rain') { out.push([...droAt('altar'), O.EV2_ALTAR]); return out; }
  DRO_AT.buckets.slice(0, k === 'low' ? 3 : 5).forEach(([a, b]) => out.push([a, b, O.EV2_BUCKET]));
  if (!X_DR_WELL(x)) out.push([...droAt('dig'), O.EV2_DIG, 0]);
  out.push([...droAt('cart'), O.EV2_WCART]);
  if (k !== 'low') out.push([...droAt('altar'), O.EV2_ALTAR]);
  DRO_AT.cots.slice(0, Math.max(0, Math.min(DRO.HEAT_MAX, x.heat - x.cured))).forEach(([a, b]) => out.push([a, b, O.EV2_COT]));
  DRO_AT.jars.forEach(([a, b], i) => { if (!x.jar.includes(i)) out.push([a, b, O.EV2_JAR]); });
  return out;
});
const DRO_LOOK = [{ head: 'bun', hair: '#4a3a2a', skin: 1, body: 'dress', cloth: '#7a6e5e' }, { head: 'short', hair: '#2a2622', skin: 2, body: 'tunic', cloth: '#6a7a8a', pants: '#3a3430' }, { head: 'hat', hair: '#3a3028', skin: 2, body: 'apron', cloth: '#8a6a4a', hat: '#a8885a' }];
DRO_LOOK.forEach((l, i) => ev2Def('dr_q' + i, '排隊打水的人', '提著水桶的鎮民', l, ['一戶才兩桶，怎麼夠……', '前頭的快點！', '井底都見泥了。'], { lvl: 1 }));
EV2_ENT.push(() => {
  const ev = droEv(), w = {}; if (!ev || mapId() !== 'wild' || droSt(ev) === 'rain') return w;
  DRO_AT.queue.slice(0, droSt(ev) === 'low' ? 2 : 3).forEach((at, i) => (w['drq' + i] = { def: 'dr_q' + i, at }));
  return w;
});
EV2_FX.push((now, x0, y0, x1, y1) => {
  if (mapId() !== 'wild' || !(droDry() || (droEv() && droSt(droEv()) !== 'rain'))) return;
  const ev = droEv(), bed = !ev || droSt(ev) !== 'low', busy = (a, b) => (P.x === a && P.y === b) || S.ents.some(e => !e.dead && e.x === a && e.y === b);
  for (let b = y0; b <= y1; b++) for (let a = x0; a <= x1; a++) {
    const k = K(a, b), g = GR[k];
    if (g === G.WATER) { if (bed && Math.abs(a - creekX(b)) === 1) ev2Bed(a, b); continue; }
    if ((g !== G.GRASS && g !== G.DGRASS) || inTown(a, b) || BIN[k] >= 0) continue;
    ev2Dry(a, b, !OB[k] && !busy(a, b) && h2(a, b, 1177) < .35);
  }
});

/* ---------- 撞上去：挖井、運水、收治、祈雨、偷水；人龍裡賣水、送水 ---------- */
ODEF[O.EV2_DIG].hint = (k) => OVAR[k] ? ({ how: '撞上去', act: '看', t: '', st: '旱年挖成的新井', off: true, need: '' }) : ev2H('挖新井', '2 小時', `挖了 ${(droEv() || { d: { wellP: 0 } }).d.wellP}／${DRO.WELL} 回・鎮衙 ${DRO.PAY.dig} 兩`);
ODEF[O.EV2_DIG].go = (a, b) => { const ev = droEv(); if (!ev || OVAR[K(a, b)] || X_DR_WELL(ev.d)) return; ev2Work(120, '挖井', () => {
  ev.d.wellP++; const p = ev2Pay('huiyao', DRO.PAY.dig); favorAdd(0.5, 'drought', 'huiyao');
  if (X_DR_WELL(ev.d)) { evtLog('【旱年】南邊的新井挖出水來了！井邊的人龍散了一半。', 'good'); twShift('P', 1, 'huiyao'); } else log(`你挖了 2 小時的井（${ev.d.wellP}／${DRO.WELL}）。鎮衙付了 ${p} 兩。`, 'good');
}); };
ODEF[O.EV2_WCART].hint = () => ev2H('運水', '1.5 小時', `運進鎮：鎮衙 ${DRO.PAY.haul} 兩・或裝自己的水`);
ODEF[O.EV2_WCART].go = () => { const ev = droEv(); if (!ev) return;
  UI.choice('運水車', '三個大木桶。推進鎮裡交給鎮衙，還是裝自己的？', [
    ['推進鎮（1.5 小時）', () => ev2Work(90, '運水', () => { ev.d.water++; const p = ev2Pay('huiyao', DRO.PAY.haul); favorAdd(0.5, 'drought', 'huiyao'); log(`你把一車水推進了灰窯鎮（${ev.d.water} 車）。鎮衙付了 ${p} 兩。`, 'good'); })],
    ['裝自己的（半小時・兩桶）', () => ev2Work(30, '裝水', () => { addItem('ev2_water', 2); log('你裝了兩桶水。井邊排隊的人什麼價錢都肯出。'); })]]);
};
ODEF[O.EV2_COT].hint = () => ev2H('收治中暑', '半小時', guildRank('xuanhu') >= 1 ? '懸壺社：聲望與診金' : `鎮衙 ${DRO.PAY.cure} 兩`, countItem('mint') ? '' : needItem('mint', '青霧藥林採得到'));
ODEF[O.EV2_COT].go = (a, b) => { const ev = droEv(); if (!ev || !countItem('mint')) return; ev2Work(30, '收治', () => {
  takeItems('mint', 1); ev.d.cured++; lawDeed('give_potion', true); favorAdd(1, 'drought', 'huiyao');
  let pay; if (guildRank('xuanhu') >= 1) { const g = gd('xuanhu'); g.rep = r2(g.rep + 1); P.gold += DRO.PAY.cure + 2; tally('xuanhu', 'cure', 1); pay = `懸壺社聲望 +1、診金 ${DRO.PAY.cure + 2} 兩`; } else pay = `鎮衙付了 ${ev2Pay('huiyao', DRO.PAY.cure)} 兩`;
  say([a, b], '……涼快點了，多謝。'); log(`你把那人扶到陰處，薄荷水灌下去，濕布換了三回，他緩過來了（${pay}）。`, 'good');
}); };
ODEF[O.EV2_ALTAR].hint = () => { const ev = droEv(); return ev && ev.st < 3 ? ev2H(droSt(ev) === 'pray' ? '上香・求雨' : '求雨', '', droRained(ev) ? '這場旱的雨求下來過了' : flZhu() ? `會祝術：自己上壇・成數 ${Math.round(flRainOdds() * 100)}%` : '不會祝術：請壇邊的遊方術士') : { how: '撞上去', act: '看', t: '', st: '雨落下來了，壇還沒拆', off: true, need: '' }; };
ODEF[O.EV2_ALTAR].go = (a, b) => {
  const ev = droEv(); if (!ev || ev.st >= 3) return;
  const pray = droSt(ev) === 'pray', w = droSelfWhy(ev);
  headOpen({ kind: 'obj', at: [a, b], title: '祈雨壇', text: '供桌上一碗清水、一束柳枝，插著一面黑旗。', opts: [
    { label: pray ? `上香（半小時）${countItem('incense') ? '' : '・' + needItem('incense')}` : '上香（祈雨那幾天鎮民才跪壇）', dis: !pray || !countItem('incense'), fn: () => droIncense(ev) },
    { label: `站上壇求雨（1 小時・氣 ${FLQ.qi}・成數 ${Math.round(flRainOdds() * 100)}%）${w ? '・' + w : ''}`, dis: !!w, fn: () => droSelf(ev) },
    { label: '離開', fn: () => headClose() }] });
};
function droIncense(ev) { if (droSt(ev) !== 'pray' || !countItem('incense')) return; ev2Work(30, '祈雨', () => { takeItems('incense', 1); ev.d.prayed++; favorAdd(1, 'drought', 'huiyao'); log('你在祈雨壇前上了一炷香，跟著鎮民跪了一陣。'); }); }

/* ---------- 求雨：自己上壇（祝術）或請遊方術士；成了沿用枯柳村祈雨的 S.fl.rain，灰窯原下三天雨 ---------- */
// 這場旱的雨求下來過沒有：這裡求成的，或枯柳村祈雨在這場旱開始之後求成的（那邊已經給過旱年加成）
function droRained(ev) { const r = S.fl && S.fl.rain; return !!(ev.d.rainBy || (r && !r.m && r.until - FLQ.days * 1440 >= (ev.born - 1) * 1440)); }
const droSelfWhy = (ev) => droRained(ev) ? '這場旱的雨已經求下來過了' : !flZhu() ? '要會祝術' : ev.d.selfD === day() ? '今天上過壇了' : (P.qi || 0) < FLQ.qi ? `氣不夠（要 ${FLQ.qi}）` : '';
function droSelf(ev) {
  if (droSelfWhy(ev)) return log(droSelfWhy(ev) + '。', 'bad');
  ev2Work(FLQ.mins, '求雨', () => {
    ev.d.selfD = day(); addQi(-FLQ.qi);
    const ok = ev2U() < flRainOdds(); gainProf('zhufa', ok ? 3 : 1);
    if (ok) return droRain(ev, 'self');
    P.fat = Math.min(100, P.fat + DRO.FAIL_FAT); favorAdd(-0.5, 'drought', 'huiyao');
    log(`你在壇上念了 1 小時的祝，氣都耗盡了，天上一絲雲也沒有。跪著的人散了，有人嘀咕「又是個騙子」（疲累 +${DRO.FAIL_FAT}；明天可以再試）。`, 'bad');
  });
}
function droRain(ev, by) {
  const s = flS(); s.rain = { until: S.t + FLQ.days * 1440, m: 'wild' }; WXT = -1;
  ev.d.rainBy = by; ev.d.water += 2; ev.d.prayed++; favorAdd(by === 'self' ? 3 : 1, 'drought', 'huiyao');
  evtLog(by === 'self' ? '【旱年】你在窯神廟前的壇上念祝，念到一半西邊起了雲——落雨了！' : '【旱年】遊方術士在壇上搖鈴念咒，1 小時後西邊起了雲——落雨了！', 'good');
  ev2Chron(by === 'self' ? `灰窯鎮鬧旱，${P.name || '一個外地人'}站上窯神廟前的壇念祝，求來了三天雨。` : '灰窯鎮鬧旱，有人出錢請遊方術士設壇，求來了三天雨。');
  if (ev.st < 3) { ev.st = 2; evtNext(ev, day()); }   // 直接進「落雨」
  UI.refresh();
}
// 遊方術士：限水、祈雨那幾天在壇邊；雨求下來了就走
ev2Def('dr_mage', '遊方術士', '雲遊的祝師', { head: 'hat', hair: '#5a5a5a', skin: 1, body: 'robe', cloth: '#3a4a5a', trim: '#c8b060', hat: '#2a2a30' }, ['求雨？三十兩，成不成看老天爺給不給面子。', '我在南邊求下來過三回。'], { lvl: 6 });
EV2_ENT.push(() => { const ev = droEv(); if (!ev || mapId() !== 'wild' || ev.st < 1 || ev.st >= 3 || droRained(ev)) return {}; const A = droAt('altar'); return { drmage: { def: 'dr_mage', at: [A[0] + 1, A[1] + 1] } }; });
HB.dr_hire = ['incense', '請他求雨']; HB.dr_ask = ['ui_talk', '問成數'];
DEF.dr_mage.head = (e) => {
  const ev = droEv(), why = !ev ? '' : droRained(ev) ? '雨已經求下來了' : ev.d.hireD === day() ? '今天作過法了' : P.gold < DRO.HIRE ? '銀兩不夠' : '';
  headOpen({ kind: 'ent', e, line: `「求雨？${DRO.HIRE} 兩，一個時辰。成不成看老天爺，錢是不退的。」`,
    rows() { return [[{ act: 'dr_hire', label: '請他求雨', extra: why || `${DRO.HIRE} 兩・1 小時・不成不退錢`, dis: !!why }, { act: 'dr_ask', label: '問成數' }, { act: 'ev2_bye', label: '走開' }]]; },
    on: {
      dr_hire() { const ev = droEv(); if (!ev || why) return; headClose(); P.gold -= DRO.HIRE; ev.d.hireD = day(); ev.d.paid = (ev.d.paid || 0) + DRO.HIRE;
        ev2Work(60, '看術士作法', () => { if (ev2U() < DRO.HIRE_P) return droRain(ev, 'hire'); say(e, '……今天天意不在。'); log(`術士在壇上搖了 1 小時的鈴，天還是那樣藍。${DRO.HIRE} 兩不退。明天可以再請。`, 'bad'); }); },
      dr_ask() { this.line = `「十回裡五、六回吧。會祝術的人自己上壇，念得好比我準。」`; headRender(); },
      ev2_bye() { headClose(); }
    } });
};
ODEF[O.EV2_JAR].hint = () => ({ how: '撞上去', act: '偷水', t: '20 分', st: '人家的水缸，拿了算偷', off: false, need: '' });
ODEF[O.EV2_JAR].go = (a, b) => { const ev = droEv(); if (!ev) return; const i = DRO_AT.jars.findIndex(([p, q]) => p === a && q === b); if (i < 0 || ev.d.jar.includes(i)) return;
  ev2Steal('偷水', 20, 4, (seen) => { ev.d.jar.push(i); ev.d.stolen++; addItem('ev2_water', 2, 1); log(`你把人家缸裡的水舀了兩桶${seen ? '——被看見了' : ''}。`, 'crime'); }); };
ODEF[O.EV2_BUCKET].hint = () => ({ how: '撞上去', act: '看', t: '', st: '排隊打水的桶', off: true, need: '' });
HB.dr_sell = ['ui_coin', '高價賣水']; HB.dr_give = ['parcel', '送水'];
DRO_LOOK.forEach((l, i) => (DEF['dr_q' + i].head = (e) => {
  const n = countItem('ev2_water');
  headOpen({ kind: 'ent', e, line: '「一戶兩桶，家裡還有老人孩子……誰有水，賣我一桶也好。」',
    rows() { return [[{ act: 'dr_sell', label: '高價賣水', extra: n ? `${DRO.SELL} 兩一桶・發災財` : '身上沒有水（河邊運水車裝）', dis: !n, cls: 'crime' }, { act: 'dr_give', label: '送水', extra: n ? '一桶・算你運的水' : '身上沒有水', dis: !n }, { act: 'ev2_bye', label: '走開' }]]; },
    on: {
      dr_sell() { const ev = droEv(); if (!ev || !countItem('ev2_water')) return; headClose(); takeItems('ev2_water', 1); P.gold += DRO.SELL; ev.d.hoard++; const seen = ev2Gouge('huiyao'); say(e, '……八兩一桶，你也真敢。'); log(`你以 ${DRO.SELL} 兩賣了一桶水${seen ? '，人龍裡的人都看著' : ''}。`, 'crime'); UI.refresh(); },
      dr_give() { const ev = droEv(); if (!ev || !countItem('ev2_water')) return; headClose(); takeItems('ev2_water', 1); ev.d.water++; lawDeed('alms', true); favorAdd(1, 'drought', 'huiyao'); say(e, '好人吶……'); log('你把一桶水給了排隊的人。', 'good'); UI.refresh(); },
      ev2_bye() { headClose(); }
    } });
}));

/* ---------- 不管的後果：糧價、採集、野火 ---------- */
// 放在最前面：時疫的測試讀最後一個倍率
PRICE_MULTS.unshift((e, id) => (S && S.evt && droDry() && ITEMS[id] && ITEMS[id].t === 'food' ? DRO.PRICE : 1));
{ const hc0 = herbCap; herbCap = function (n) { const c = hc0(n); return S && S.evt && droDry() ? Math.floor(c / 2) : c; }; }
// 野火：旱期在林地生火，跟熱旱來襲時一樣擲（wx.js wxWildfire 只看天象，這裡補上旱年）
{ const W0 = wxWildfire; wxWildfire = function (sp) {
  if (W0(sp)) return true;
  if (!droDry() || wxIs('drought', 'strike') || wxArea(sp[0], sp[1]).wood !== '多' || !wxRoll(WXJ.DROUGHT.FIRE_P)) return false;
  const cells = [[sp[0], sp[1]]];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]]) { const x = sp[0] + dx, y = sp[1] + dy; if (inb(x, y) && !(x === P.x && y === P.y) && GR[K(x, y)] !== G.WATER && GR[K(x, y)] !== G.PATH) cells.push([x, y]); }
  S.fires = fires().filter(f => f.x !== sp[0] || f.y !== sp[1]); fireSync();
  wxS().blaze = { m: CUR_MAP, c: cells, until: S.t + 120 }; WX_BLAZE0 = performance.now();
  const [a, b] = WXJ.DROUGHT.FIRE_DMG, d = xiFire(ri(a, b)); P.hp -= d; UI.float(P.x, P.y, '-' + d, '#ff8a4a'); edgeFlash('rgba(255,120,40,.7)');
  log(wxFill(WXST.wildfire, { d }) + '（旱年，草都乾透了）', 'bad'); if (P.hp <= 0) playerDie('野火');
  return true;
}; }
