'use strict';
/* V2-UD 東山的動態事件（revt.js 的框架，大區 dongshan）與路遇。
 *   東山大水（4 天，夏秋；鎮東城、扶桑坡）：鎮東城南的河堤邊堆沙包（扛一包一小時）、田裡搶收泡水的稻、第二天起撐船救困在對岸的人。
 *     最後一天過完：決不決堤照「這一回的運氣」與扛了幾包定（扛得越多越穩；不管它就看天）。決了：隔天城外矮橋、低處的田淹一天，這一季稻米漲價。
 *   神像走了（3 天；廢廟群、扶桑坡）：沒人管的三座廟之一，一尊神像不見了。每天腳印在不同地方（第一天廟前、第二天往東、第三天到扶桑坡），
 *     第二天起找得到神像。真相看這一回的運氣：神自己走的／拜裂教拖走的／村裡老人背回家替病妻求的。交給祀社、交給萬神堂、或由它去。
 *     不管它：那座廟從此少一尊神像，祀社冷了（祀社好感 −2）。
 *   香期（3 天，春秋；扶桑坡）：香客擠滿坡，萬神堂的通鋪住滿了（借宿不收）、粥不夠、有扒手。捐米或銀子給粥婆、幫忙維持秩序、抓扒手、
 *     幫找兒子的老婦找到兒子、擺攤賣乾糧給香客（價高）。都不管：第三天粥斷了，有人餓暈，萬神堂記著（大長老說起這事）。
 *   路遇（東山三張圖的野外，一天至多一件）：背著神像逃難的人、自稱神轉世的瘋子（三句話裡一句是真的）、雨裡撐傘的青龍兵（借你半邊傘兩個時辰）、
 *     偷供品的猴子、吵架的兩個祀社的人、剛掃乾淨的路邊小龕（放一樣東西，隔天回禮）。
 * 存檔：S.dsx.ev[id:start] 各回的作為；S.dsx.gone { 廟: 1 } 少了神像的廟；S.dsx.ry { d, k, done }、kan { d, k, gift }、umb 傘到何時。
 * 測試鉤：window.REVT_FORCE（框架的）；window.DSX_FORCE = { ry: '路遇種類', truth: 0／1／2, broke: true／false }。 */

const dsxEv = (e) => { const s = dsxS(), m = s.ev || (s.ev = {}), k = e.id + ':' + e.start; return m[k] || (m[k] = {}); };
// 最近一回（含正在進行的）某件事：往回找 40 天
function dsxLast(id) { for (let d = day(); d > day() - 40; d--) { const e = revtAt('dongshan', d); if (e && e.id === id) return e; } return null; }
Object.assign(ITEMS, { dsx_purse: { n: '香客的錢袋', t: 'goods', v: 0, w: 0, ic: 'dsx_purse', desc: '從扒手身上搜回來的錢袋，繡著一個「福」字。' } });
ICON_FIX.dsx_purse = dsxIcon((g) => { R(g, OUT, 4, 2, 8, 3); R(g, '#c83a2a', 5, 3, 6, 1); R(g, OUT, 2, 5, 12, 10); R(g, '#b8403a', 3, 6, 10, 8); R(g, '#d8604a', 3, 6, 3, 6); R(g, '#e8c860', 7, 8, 2, 3); R(g, '#e8c860', 6, 9, 4, 1); });

/* ---------- 共用：事件的擺設（寫回地圖、事件過了還原） ---------- */
let EVD_KS = [], EVD_KEY = '';
function dsxEvDeco(list, key) {
  if (key === EVD_KEY && EVD_KS.every(([k, o]) => OB[k] === o)) return;
  for (const [k, o, p, pv] of EVD_KS) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  EVD_KS = []; EVD_KEY = key;
  for (const [x, y, o, v] of list) { const k = K(x, y); if (OB[k] && OB[k] !== o && !(o === 0 && OB[k] === O.DS_IDOL)) continue; if ((!ODEF[o] || ODEF[o].b) && (entAt(x, y) || (P.x === x && P.y === y))) { EVD_KEY = ''; continue; }   /* 不擋路的（腳印）有人站著也照擺 */ EVD_KS.push([k, o, OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v || 0; }
}
// 事件裡臨時來的人
const EVN = {};
function dsxEvNpc(id, n, role, look, lines, o) { DEF[id] = Object.assign({ id, n, role, job: 'drifter', temper: 'mild', lvl: 3, per: 4, look, pos: [0, 0], sched: [[0, 0, 0, 0]], lines }, o); AFF_GIFT[id] = GIFT_JOB.drifter; EVN[id] = 1; }
function dsxEvEnts(want) {   // want: { id: [x, y] }
  for (let i = S.ents.length - 1; i >= 0; i--) { const e = S.ents[i]; if (EVN[e.def] && !want[e.def] && !(HEAD && HEAD.e === e) && !(PANEL && PANEL.e === e)) S.ents.splice(i, 1); }
  for (const id in want) if (!S.ents.some(e => e.def === id)) { const m = mkNpc(DEF[id]); m.dsxEv = 1; placeNear(m, ...want[id]); S.ents.push(m); m._path = null; DEF[id].pos = [m.x, m.y]; DEF[id].sched = [[0, m.x, m.y, 0]]; }
}

/* ===================== 東山大水 ===================== */
REVT.dsx_flood = { n: '東山大水', region: 'dongshan', maps: ['zhendong', 'fusang'], len: 4, season: [1, 2],
  tag: (e) => (e.day >= 3 ? '大水・堤要守不住了' : '大水・河漲了'), what: '連下了幾天的雨，城南的河漲到堤頂，屯田的人在堆沙包、搶收泡水的稻。', rumor: '鎮東城那邊鬧大水，河堤快守不住了。' };
const FLD = { bag: 60, maxBag: 6, base: 0.6, per: 0.1, rice: 20, boat: 90, price: 1.5,
  pile: [50, 59], boat_at: [47, 60], rice_at: [[10, 48], [14, 50], [18, 52], [22, 54], [26, 56], [8, 57], [28, 41], [12, 41]] };
const fldBroke = (e) => { const f = dsxF('broke'); if (f !== undefined) return !!f; const r = dsxEv(e); return wr('dsx:flood', e.start, 0) < Math.max(0.05, FLD.base - FLD.per * Math.min(FLD.maxBag, r.bags || 0)); };
// 決堤後的一天（事件結束那天）：矮橋與低處淹著
function fldDay() { const e = dsxLast('dsx_flood'); return !!(e && day() === e.end && fldBroke(e)) && e; }
// 這一季的稻米漲價：決了堤，到季末
function fldDear() { const e = dsxLast('dsx_flood'); if (!e || day() < e.end || !fldBroke(e)) return false; return SHL_TIME.seasonOf((day() - 1) * 1440) === SHL_TIME.seasonOf((e.end - 1) * 1440); }
PRICE_MULTS.push((e, id) => (id === 'zd_mi' && S && fldDear() ? FLD.price : 1));
// 決堤那天：矮橋淹著（跟下雨天一樣過不去）、田裡一片水
let FLD_ON = 0;
{ const Z0 = zdFloodSync; zdFloodSync = function (force) {
  Z0(force); if (!S || CUR_MAP !== 'zhendong') return;
  const on = fldDay() ? 1 : 0; if (on === FLD_ON && !force) return;
  FLD_ON = on; if (on) { for (let k = 0; k < MW * MH; k++) if (GR[k] === G.ZD_LOWBR && !OB[k] && !entAt(k % MW, (k / MW) | 0) && !(P.x === k % MW && P.y === ((k / MW) | 0))) OB[k] = O.ZD_FLOOD; if (!P._away) log('河堤昨夜決了口。城外的矮橋淹在水裡，低處的田一片汪洋。', 'bad'); }
  else { ZD_FL = -1; Z0(true); }
}; }
function fldDeco() {
  const e = revtOn('dsx_flood'); if (!e) return [];
  const r = dsxEv(e), L = [[FLD.pile[0], FLD.pile[1], O.DSX_SANDBAG, 0], [FLD.pile[0] + 1, FLD.pile[1], O.DSX_SANDBAG, 1]];
  for (let i = 0; i < Math.min(FLD.maxBag, r.bags || 0); i++) L.push([44 + i * 2, 60, O.DSX_SANDBAG, 1]);
  FLD.rice_at.forEach(([x, y], i) => { if (!(r.rice || {})[i]) L.push([x, y, O.DSX_RICE, 0]); });
  if (e.day >= 2) L.push([FLD.boat_at[0], FLD.boat_at[1], O.DSX_BOAT]);
  return L;
}
Object.assign(ODEF[O.DSX_SANDBAG], {
  use() {
    const e = revtOn('dsx_flood'); if (!e) return UI.info('沙包', '一堆沙包，水退了還沒收。');
    const r = dsxEv(e); if ((r.bags || 0) >= FLD.maxBag) return UI.info('沙包', '堤頂已經壘得夠高了。');
    actRing(FLD.bag, '扛沙包', () => { passTime(FLD.bag, { safe: 1, fat: 6 }); if (S.over) return; r.bags = (r.bags || 0) + 1; facRep('qinglong', 1, '守堤');
      log(`你扛著沙包在泥水裡來回，堤頂又高了一層。（壘了 ${r.bags}／${FLD.maxBag}）`, 'good'); UI.refresh(); });
  },
  hint() { const e = S && revtOn('dsx_flood'), r = e && dsxEv(e); return { how: '撞上去', act: '扛沙包', t: '1 小時', st: e ? `壘了 ${r.bags || 0}／${FLD.maxBag}・越多越不會決堤` : '', off: !e || (r.bags || 0) >= FLD.maxBag }; }
});
Object.assign(ODEF[O.DSX_RICE], {
  use(x, y) {
    const e = revtOn('dsx_flood'); if (!e) return; const r = dsxEv(e), i = FLD.rice_at.findIndex(p => p[0] === x && p[1] === y); if (i < 0) return;
    actRing(FLD.rice, '搶收', () => { passTime(FLD.rice, { safe: 1, fat: 3 }); if (S.over) return; (r.rice || (r.rice = {}))[i] = 1; addItem('zd_mi', 2); mapSet(K(x, y), 0);
      log('你彎腰在泥水裡把泡著的稻割下來，捆成一束扛上田埂。屯田的人分了你兩份米。（鎮東稻米 +2）', 'good'); UI.refresh(); });
  },
  hint() { return { how: '撞上去', act: '搶收', t: `${FLD.rice} 分`, st: '分兩份米', off: !(S && revtOn('dsx_flood')) }; }
});
Object.assign(ODEF[O.DSX_BOAT], {
  use() {
    const e = revtOn('dsx_flood'); if (!e) return UI.info('小船', '一條拴在岸邊的小木船。');
    const r = dsxEv(e); if (r.boat) return UI.info('小船', '對岸的人都接過來了。');
    UI.choice('小船', '對岸的田寮被水圍住了，屋頂上有人在揮衣服。', [['撐船過去救人（1.5 小時）', () => actRing(FLD.boat, '撐船', () => {
      passTime(FLD.boat, { safe: 1, fat: 8 }); if (S.over) return; r.boat = 1; lawDeed('alms', true); facRep('qinglong', 2, '撐船救人');
      log('你撐著船頂著急流過河，把屋頂上的一家四口一個一個拉上船。上岸時腿都軟了。（青龍軍聲望 +2）', 'good'); UI.refresh(); })]]);
  },
  hint() { const e = S && revtOn('dsx_flood'); return { how: '撞上去', act: '撐船救人', t: '1.5 小時', st: e && dsxEv(e).boat ? '救過了' : '', off: !e || !!dsxEv(e).boat }; }
});

/* ===================== 神像走了 ===================== */
REVT.dsx_idolgo = { n: '神像走了', region: 'dongshan', maps: ['miaoqun', 'fusang'], len: 3,
  tag: (e) => `${DS_TP[igTemple(e)].n}的神像不見了`, what: '一座沒人管的廟，一尊神像一夜之間不見了。地上一串腳印。', rumor: '東山的廢廟有尊神像自己走了。' };
const IG_TP = ['gaoshi', 'geshan', 'dufu'];
const igTemple = (e) => IG_TP[Math.floor(wr('dsx:ig', e.start, 0) * 3)];
const igTruth = (e) => { const f = dsxF('truth'); return f !== undefined ? f : Math.floor(wr('dsx:ig', e.start, 1) * 3); };
// 每天腳印的地方：[圖, x, y]；第二天起神像在那一天的盡頭
// 擺得下的格子（空地、走得到）：在那張圖上才找得準，不在就照原座標
function igFree(m, x, y, offRoad, noEnt) { if (CUR_MAP !== m) return [x, y]; for (let r = 0; r < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const a = x + dx, b = y + dy; const o = OB[K(a, b)], mine = o === O.DSX_PRINT || o === O.DSX_LOSTIDOL; if (inb(a, b) && (!o || mine) && (mine || passable(a, b)) && !inTown(a, b) && !(offRoad && ROAD[K(a, b)]) && !(noEnt && (entAt(a, b) || entAt(a + 1, b + 1) || (P.x === a && P.y === b)))) return [a, b]; } return offRoad ? null : [x, y]; }
// 第一次在那張圖上算出來的格子記進事件的存檔狀態（r.sp），之後都讀那個：不然擺下腳印、有人站過、節攤擺上去之後重算會換一格，
// 腳印擺在甲格、看腳印的卻找乙格。算的時候也避開當下站著人的格子（輪值神祭那天司祭就站在廟前）
const igSpots = (e) => { const T = DS_TP[igTemple(e)], r = dsxEv(e), sp = r.sp || (r.sp = []);
  return [['miaoqun', T.x0 + 5, T.y1 + 2], ['miaoqun', Math.min(104, T.x0 + 18), T.y0 + 12], ['fusang', 12, 44]].map(([m, x, y], i) => {
    if (sp[i]) return [m, sp[i][0], sp[i][1]];
    if (CUR_MAP !== m || mapId() !== m) return [m, ...igFree(m, x, y)];
    const q = igFree(m, x, y, 0, 1); sp[i] = [q[0], q[1]]; return [m, q[0], q[1]]; }); };
const igIdolAt = (e) => { const i = Math.min(2, e.day - 1), s = igSpots(e)[i], r = dsxEv(e), ia = r.ia || (r.ia = []);   // 神像的格子一樣算一次就記下
  if (ia[i]) return [s[0], ia[i][0], ia[i][1]]; const q = igFree(s[0], s[1] + 2, s[2] + 1, 0, 1); if (CUR_MAP === s[0] && mapId() === s[0] && r.sp && r.sp[i]) ia[i] = [q[0], q[1]]; return [s[0], q[0], q[1]]; };
const IG_TRUTH = ['它是自己走的：一路上只有神像底座的方印，沒有半個人的腳印，石頭的腳底磨亮了，像走了很遠的路。',
  '腳印旁邊有拖痕，還有拜裂教的黑繩子：是他們把神像拖出來的，想拿去「裂」。', '一個村裡的老人把它背回了家：他的老伴病了，他想讓神就近看著。神像前擺著一碗粥。'];
function igDeco() {
  const e = revtOn('dsx_idolgo'), L = []; const gone = dsxS().gone || {};
  for (const id of IG_TP) if (gone[id] && mapId() === 'miaoqun') L.push([DS_TP[id].x0 + 4, DS_TP[id].y0 + 1, 0, 0]);
  if (!e) return L; const r = dsxEv(e), T = DS_TP[igTemple(e)];
  if (mapId() === 'miaoqun' && !r.back) L.push([T.x0 + 4, T.y0 + 1, 0, 0]);
  const s = igSpots(e)[e.day - 1]; if (s[0] === mapId() && !r.res) L.push([s[1], s[2], O.DSX_PRINT, e.day % 2], [s[1] + 1, s[2] + 1, O.DSX_PRINT, (e.day + 1) % 2]);
  const a = igIdolAt(e); if (e.day >= 2 && a[0] === mapId() && !r.res) L.push([a[1], a[2], O.DSX_LOSTIDOL, igTruth(e) === 1 ? 1 : 0]);
  return L;
}
Object.assign(ODEF[O.DSX_PRINT], {
  use() {
    const e = revtOn('dsx_idolgo'); if (!e) return UI.info('腳印', '泥地上幾個方方的印子，被雨沖得快看不見了。');
    const sp = igSpots(e), nx = sp[Math.min(2, e.day)], dir = nx[0] !== mapId() ? '往東出了廢廟群，朝扶桑坡去' : nx[1] > P.x ? '往東' : '往西';
    dsxEv(e).seen = 1;
    UI.info('腳印', `方方正正的印子，一步隔得很開，像是石頭底座壓出來的。${e.day >= 2 ? `印子到前面就斷了——${regionName(...igIdolAt(e).slice(1))}那裡有東西。` : `印子${dir}。明天再來，印子會在別處。`}`);
  },
  hint() { return { how: '撞上去', act: '看腳印', t: '', st: '神像往哪走了', off: false }; }
});
Object.assign(ODEF[O.DSX_LOSTIDOL], {
  use() {
    const e = revtOn('dsx_idolgo'); if (!e) return; const r = dsxEv(e), T = DS_TP[igTemple(e)], tr = igTruth(e);
    r.truth = 1;
    UI.choice('走失的神像', `是${T.n}的神像。${IG_TRUTH[tr]}`, [
      ['抬回去交給祀社（2 小時）', () => igDone(e, 'ds')], ['送到萬神堂', () => igDone(e, 'ws')], ['由它去', () => igDone(e, 'go')]]);
  },
  hint() { return { how: '撞上去', act: '看神像', t: '', st: '交給祀社、萬神堂或由它去', off: false }; }
});
function igDone(e, how) {
  const r = dsxEv(e), T = DS_TP[igTemple(e)]; if (r.res) return; r.res = how;
  if (how === 'ds') { passTime(120, { safe: 1, fat: 8 }); r.back = 1; dsSt().rep += 3; log(`你把神像抬回${T.n}，祀社的人點了香把它安回座上。（祀社好感 +3）`, 'good'); }
  else if (how === 'ws') { facRep('wanshen', 3, '送神像'); dsSt().rep -= 1; (dsxS().gone || (dsxS().gone = {}))[T.id] = 1; log(`你把神像交給萬神堂的人，他們說會替它立個位子。祀社聽說了，臉色不好看。（萬神教聲望 +3、祀社好感 −1）`, 'sys'); }
  else { (dsxS().gone || (dsxS().gone = {}))[T.id] = 1; log(igTruth(e) === 2 ? '你沒驚動那老人。神像前那碗粥還冒著熱氣。' : '你看了它一會兒，轉身走了。', 'sys'); }
  UI.refresh();
}
// 沒人管：事件過了那座廟就空了、祀社冷了（到了廢廟群才結）
function igSettle() {
  const e = dsxLast('dsx_idolgo'); if (!e || day() < e.end) return; const r = dsxEv(e); if (r.res || r.cold) return;
  r.cold = 1; r.res = 'none'; (dsxS().gone || (dsxS().gone = {}))[igTemple(e)] = 1; dsSt().rep -= 2;
  if (!P._away) log(`${DS_TP[igTemple(e)].n}的神像沒有回來。座上空了一塊，祀社的人說起來直嘆氣。（祀社好感 −2）`, 'bad');
}

/* ===================== 香期 ===================== */
REVT.dsx_xiangqi = { n: '香期', region: 'dongshan', maps: ['fusang'], len: 3, season: [0, 2],
  tag: (e) => (e.day >= 3 ? '香期・粥快斷了' : '香期・香客擠滿坡'), what: '香期到了，四面的香客擠上扶桑坡，萬神堂的通鋪住滿了，粥也不夠分。', rumor: '扶桑坡香期，人擠得走不動。' };
const XQ = { don: { mi: 5, gold: 20 }, help: 90, sell: 1.6, thief: 30 };
dsxEvNpc('dsx_xqmom', '找兒子的老婦', '香期', flL({ head: 'bun', hair: '#d0ccc0', skin: 2, body: 'dress', cloth: '#7a6a5a' }), ['「你看見我家阿順沒有？這麼高，戴頂斗笠……」', '「他小時候也走丟過一回，在廟裡睡著了。」']);
dsxEvNpc('dsx_xqson', '戴斗笠的後生', '香期', flL({ head: 'hat', hat: '#b89a5c', skin: 2, cloth: '#6a5a3a' }), ['「我娘呢？說好在神木下等的……」', '「人太多了，我找了三圈。」']);
dsxEvNpc('dsx_xqthief', '擠來擠去的人', '香期', flL({ head: 'hood', hair: '#1a1a1a', skin: 3, cloth: '#4a4a44' }), ['「借過借過。」', '（眼睛一直盯著別人的腰）']);
dsxEvNpc('dsx_xqpil', '餓著肚子的香客', '香期', flL({ head: 'hat', hat: '#8a7a5a', skin: 1, cloth: '#8a8070' }), ['「走了三天，乾糧吃完了。」', '「有乾糧賣嗎？貴點也行。」']);
// 十個香客十種樣子：各有來處、各求各的（第 36 批）
const XQ_PIL = [['「走了兩天，就為燒這一炷。」', '「我求孫子的腿。去年求的，好了一半。」', '「香灰帶一包回去，泡水喝。」'],
  ['「我來還願的。去年求的，應了。」', '「供品擺哪？擠不進去啊。」', '「你也是來求的？求什麼？」'],
  ['「萬神堂的神多，總有一位管我。」', '「排了一個時辰，還在坡道口。」', '「粥我不喝，留給難民。」'],
  ['「我替我娘來的，她走不動了。」', '「娘說要在神木下繫一條布。」', '「布條繫上了，風一吹就響。」'],
  ['「人太多了，擠死了。」', '「錢袋捂好，聽說有扒手。」', '「下回香期我不來了。……每回都這麼說。」'],
  ['「萬神保佑，萬神保佑。」', '「我念錯了神的名字，要不要重燒？」', '「鎮東的兵在坡道口，凶得很。」'],
  ['「我是廢廟群來的，那邊的神也拜過了。」', '「十二位拜完再拜萬神，穩當。」', '「東方社正知道了要罵我。」'],
  ['「燒完香去摸神木，聽說能長壽。」', '「神木的葉子一片賣一兩，誰信。」', '「我信。我買了兩片。」'],
  ['「我家的牛病了，替牛求的。」', '「神管不管牛？管吧，牛也是命。」', '「下回帶牛來？哈，牛上不了坡。」'],
  ['「走散了，我家那口子呢？」', '「說好在粥棚邊等的。」', '「香期年年有人走散，年年都找得到。」']];
for (let i = 0; i < 10; i++) dsxEvNpc('dsx_xqc' + i, '香客', '香期', flL({ head: ['hat', 'bun', 'short'][i % 3], hat: '#8a7a5a', skin: i % 4, cloth: ['#8a8070', '#6a5a4a', '#7a6a5a'][i % 3], body: i % 2 ? 'dress' : 'tunic' }), XQ_PIL[i]);
function xqWant(e) {
  const r = dsxEv(e), w = {};
  for (let i = 0; i < 10; i++) w['dsx_xqc' + i] = [60 + (i % 5) * 5, 41 + (i % 3) * 2];
  if (!r.met) { w.dsx_xqmom = [76, 44]; w.dsx_xqson = [94, 26]; }
  if (!r.thief) w.dsx_xqthief = [70, 43];
  w.dsx_xqpil = [60, 41];
  if (e.day >= 3 && !r.don) w.dsx_xqfaint = [50, 46];
  return w;
}
dsxEvNpc('dsx_xqfaint', '餓暈的香客', '香期', flL({ head: 'short', skin: 1, cloth: '#8a8070' }), ['「……（嘴唇發白，說不出話）」']);
// 通鋪住滿了
{ const L0 = fzLodge; fzLodge = function (e) { if (e && e.def === 'fsg_guest' && revtOn('dsx_xiangqi')) { log('「香期，通鋪連地上都睡滿了。對不住。」', 'npc'); return false; } return L0(e); }; }
// 第三天：沒人捐，粥斷了
function xqDawn() {
  const e = revtOn('dsx_xiangqi'); if (!e || e.day < 3) return; const r = dsxEv(e); if (r.don || r.out) return;
  r.out = 1; dsxS().xqMem = 'bad'; if (!P._away) log('香期第三天，施粥棚的大鍋見了底。排隊的香客裡有人餓暈了，萬神堂的人抬著他去醫棚。', 'bad');
}
function xqAct(k) {
  const e = revtOn('dsx_xiangqi'); if (!e) return '「香期過了。」'; const r = dsxEv(e);
  if (k === 'mi' || k === 'gold') {
    if (k === 'mi') { if (countItem('zd_mi') < XQ.don.mi) return `「要 ${XQ.don.mi} 份米才夠一鍋。」`; takeItems('zd_mi', XQ.don.mi); } else { if (P.gold < XQ.don.gold) return '「……（你的錢袋不夠）」'; P.gold -= XQ.don.gold; }
    r.don = (r.don || 0) + 1; dsxS().xqMem = 'good'; facRep('wanshen', 2, '香期捐粥');
    log(k === 'mi' ? `你捐了 ${XQ.don.mi} 份米，粥婆當場又下了一鍋。（萬神教聲望 +2）` : `你捐了 ${XQ.don.gold} 兩，粥婆叫人下山去買米。（萬神教聲望 +2）`, 'good'); UI.refresh(); return '「好心人！今天這鍋夠了。」';
  }
  if (k === 'help') { if (r.help === day()) return '「今天已經幫過了，歇著吧。」';
    actRing(XQ.help, '維持秩序', () => { passTime(XQ.help, { safe: 1, fat: 5 }); if (S.over) return; r.help = day(); facRep('wanshen', 1, '香期幫忙'); log('你站在坡道口喊了 1.5 小時，讓香客一隊一隊上去，沒人被擠倒。（萬神教聲望 +1）', 'good'); UI.refresh(); });
    return '「坡道口最擠，你去那邊喊著點。」'; }
  return '';
}

/* ===================== 路遇 ===================== */
const RY_KINDS = ['refugee', 'mad', 'umbrella', 'monkey', 'argue', 'kan'];
const RY_MAPS = ['miaoqun', 'fusang', 'zhendong'];
dsxEvNpc('dsx_ryref', '背著神像的難民', '逃難的', flL({ head: 'short', hair: '#3a3430', skin: 2, cloth: '#6a5a4a', pants: '#4a4034' }), ['「村子淹了，什麼都沒帶，就帶了這尊神。」', '「神在，家就還在。」']);
dsxEvNpc('dsx_rymad', '披頭散髮的人', '自稱神轉世的', flL({ head: 'beard', hair: '#5a5048', skin: 3, cloth: '#5a4a3a' }), ['「我是第十三位神！你們都忘了我！」', '「哈哈哈……」']);
dsxEvNpc('dsx_ryumb', '撐傘的青龍兵', '路上的', flL({ head: 'helmet', hair: '#333', skin: 1, body: 'armor', cloth: '#3a6a5a' }), ['「雨大，一起走一段。」'], { job: 'soldier' });
dsxEvNpc('dsx_rymonk', '偷供品的猴子', '路上的', { dsx: 'xiao' }, ['（吱吱叫，懷裡抱著一串供果）']);
dsxEvNpc('dsx_rya', '祀社的老社員', '吵架的', flL({ head: 'beard', hair: '#c8c2b8', skin: 1, body: 'robe', cloth: '#7a3a2a' }), ['「廟門就該天天開！」']);
dsxEvNpc('dsx_ryb', '祀社的年輕社員', '吵架的', flL({ head: 'short', skin: 2, body: 'robe', cloth: '#8a4a3a' }), ['「天天開？賊都進去了！」']);
const ryS = () => { const s = dsxS(); if (!s.ry || s.ry.d !== day()) s.ry = { d: day(), k: null, done: 0, at: null }; return s.ry; };
// 今天這張圖遇不遇得到、遇哪一種（一天一件；下雨才有撐傘的兵）
function ryKind() {
  const f = dsxF('ry'); if (f) return f;
  if (!RY_MAPS.includes(mapId()) || wr('dsx:ry', day(), 0) > 0.45) return null;
  let k = RY_KINDS[Math.floor(wr('dsx:ry', day(), 1) * RY_KINDS.length)];
  if (k === 'umbrella' && !/rain|downpour|storm/.test(SHL_TIME.weatherHere(S.t))) k = 'refugee';
  return k;
}
function rySync() {
  if (!S || !P || !RY_MAPS.includes(mapId()) || CUR_MAP !== mapId()) return {};
  const r = ryS();
  if (!r.k) { const k = ryKind(); if (!k || inTown(P.x, P.y) || !outdoors() || dangerNear()) return {}; if (!dsxF('ry') && (S.t % 1440) < 420) return {};
    r.k = k; r.m = mapId(); const p = (k === 'kan' ? igFree(mapId(), P.x + 2, P.y + 2, 1) : null) || freeNear(P.x + 3, P.y) || [P.x, P.y + 2]; r.at = p;
    if (!P._away) log({ refugee: '路邊坐著一個背著神像的人，喘著氣。', mad: '前面有個披頭散髮的人在路中間大聲嚷嚷。', umbrella: '雨裡有個撐著油紙傘的青龍兵朝你招手。', monkey: '一隻猴子從路邊的小龕跳出來，懷裡抱著供果！', argue: '兩個穿祀社袍子的人在路邊吵得面紅耳赤。', kan: '路邊一座小龕，剛被人掃乾淨，供台上空空的。' }[k], 'sys'); }
  if (r.m !== mapId() || !r.at) return {};
  const [x, y] = r.at, w = {};
  if (r.k === 'refugee' && !r.done) w.dsx_ryref = [x, y]; if (r.k === 'mad') w.dsx_rymad = [x, y]; if (r.k === 'umbrella' && !r.done) w.dsx_ryumb = [x, y];
  if (r.k === 'monkey' && !r.done) w.dsx_rymonk = [x, y]; if (r.k === 'argue' && !r.done) { w.dsx_rya = [x, y]; w.dsx_ryb = [x + 1, y]; }
  return w;
}
// 小龕：放了東西，隔天回禮（擺在路遇那一格；放過的龕一直留到收了回禮）
const kanS = () => dsxS().kan || null;
function kanDeco() { const r = ryS(), k = kanS(), L = []; if (r.k === 'kan' && r.m === mapId() && r.at && !(k && k.d === day())) L.push([r.at[0], r.at[1], O.DSX_KAN, 0]); if (k && k.m === mapId() && !k.got) L.push([k.x, k.y, O.DSX_KAN, 1]); return L; }
Object.assign(ODEF[O.DSX_KAN], {
  use(x, y) {
    const k = kanS();
    if (k && k.x === x && k.y === y && !k.got) {
      if (day() <= k.d) return UI.info('路邊小龕', `你放的${ITEMS[k.item].n}還擺在供台上。明天再來看看。`);
      k.got = 1; const g = pick(['ds_xiang', 'ds_cake', 'dsx_charm']); addItem(g, g === 'ds_xiang' ? 2 : 1);
      log(`供台上你的${ITEMS[k.item].n}不見了，換成了${ITEMS[g].n}，底下壓著一張紙條：「謝」。`, 'good'); mapSet(K(x, y), 0); UI.refresh(); return;
    }
    const can = [...new Set(P.inv.filter(it => ITEMS[it.id] && ['food', 'goods', 'material'].includes(ITEMS[it.id].t)).map(it => it.id))].slice(0, 6);
    UI.choice('路邊小龕', '一座剛掃乾淨的小龕，香爐裡的灰也換過了。供台上空著。', can.map(id => [`放一份${ITEMS[id].n}`, () => {
      takeItems(id, 1); dsxS().kan = { d: day(), m: mapId(), x, y, item: id }; ryS().done = 1; mapSet(K(x, y), O.DSX_KAN, 1); log(`你在小龕上放了一份${ITEMS[id].n}，拜了拜。`, 'good'); UI.refresh(); }]));
  },
  hint() { return { how: '撞上去', act: '上供', t: '', st: '放一樣東西', off: false }; }
});
// 傘：兩個時辰裡雨不添寒意、不淋出風寒
const umbOn = () => S && S.dsx && S.dsx.umb > S.t;
{ const C0 = coldRate; coldRate = function () { const r = C0(); if (!umbOn() || exposure() !== 'outdoor') return r; const w = SHL_TIME.weatherHere(S.t); return Math.max(COLD.OUT_FLOOR, r - Math.max(0, COLD.WX[w] || 0)); }; }
{ const A0 = sickAcc; sickAcc = function (key, id, lim, base, how) { if (key === 'wet' && umbOn()) { P.sick.acc.wet = 0; return false; } return A0(key, id, lim, base, how); }; }
// 瘋子的三句話：兩句瘋話，一句真的（真的那句跟籤一樣從真事裡挑）
function madLines() {
  const crazy = ['「月亮是我吃剩的餅！」', '「天裂那天我在場，我用手把它捏上的！」', '「你的影子比你老三歲。」', '「十二個？十三個！十四個也說不定！」'];
  const L = lzLot(), t = L[Math.floor(wr('dsx:mad', day(), 0) * L.length)].replace(/^「|」$/g, ''), i = Math.floor(wr('dsx:mad', day(), 1) * 3);
  const out = [crazy[Math.floor(wr('dsx:mad', day(), 2) * 4)], crazy[(Math.floor(wr('dsx:mad', day(), 2) * 4) + 1) % 4]]; out.splice(i, 0, `「${t}」`); return { out, true: i };
}

/* ---------- 每格：擺設與臨時的人 ---------- */
function dsxEvSync() {
  if (!S || !P || CUR_MAP !== mapId()) return;
  const m = mapId(); if (!RY_MAPS.includes(m)) return;
  let L = [], want = {};
  if (m === 'zhendong') L = L.concat(fldDeco());
  if (m === 'miaoqun' || m === 'fusang') L = L.concat(igDeco());
  if (m === 'miaoqun') igSettle();
  const xq = m === 'fusang' && revtOn('dsx_xiangqi'); if (xq) { xqDawn(); Object.assign(want, xqWant(xq)); }
  Object.assign(want, rySync()); L = L.concat(kanDeco());
  dsxEvDeco(L, m + ':' + day() + ':' + JSON.stringify(L.map(q => q.join(','))));
  dsxEvEnts(want);
}
{ const FS0 = festSync; festSync = function () { FS0(); if (S && P) dsxEvSync(); }; }
// 新的一天：大水那天換矮橋的水
{ const D0 = dawn; dawn = function () { D0(); if (S && mapId() === 'zhendong' && typeof zdFloodSync === 'function') zdFloodSync(); }; }

/* ---------- 說話 ---------- */
Object.assign(HB, { dsx_xqdon: ['ui_coin', '捐粥'], dsx_xqhelp: ['ui_quest', '幫忙'], dsx_xqcatch: ['ui_quest', '抓扒手'], dsx_xqmeet: ['ui_quest', '帶他去'], dsx_xqsell: ['ui_coin', '賣乾糧'],
  dsx_xqmem: ['ui_rumor', '香期'], dsx_ry: ['ui_quest', '幫忙'], dsx_ry2: ['ui_quest', '幫忙'], dsx_ry3: ['ui_quest', '幫忙'] });
WK_TALK.push((e) => {
  const d = e.def, o = [], xq = revtOn('dsx_xiangqi'), r = xq && dsxEv(xq);
  if (xq && d === 'fsg_porridge') { o.push({ act: 'dsx_xqdon', arg: 'mi', label: `捐 ${XQ.don.mi} 份米`, extra: '萬神教聲望 +2', dis: countItem('zd_mi') < XQ.don.mi }, { act: 'dsx_xqdon', arg: 'gold', label: `捐 ${XQ.don.gold} 兩買米`, extra: '萬神教聲望 +2' }); }
  if (xq && d === 'fsg_guest') o.push({ act: 'dsx_xqhelp', label: '幫忙維持秩序', extra: r.help === day() ? '今天幫過了' : '1.5 小時・萬神教聲望 +1', dis: r.help === day() });
  if (xq && d === 'dsx_xqthief') o.push({ act: 'dsx_xqcatch', label: '抓住他的手', extra: '他是扒手？' });
  if (xq && d === 'dsx_xqson') o.push({ act: 'dsx_xqmeet', label: '「你娘在萬神堂前找你」', extra: '帶他過去' });
  if (xq && d === 'dsx_xqpil') { const n = countItem('bread') + countItem('ration'); o.push({ act: 'dsx_xqsell', label: '賣乾糧給他', extra: n ? `比平常貴六成` : '身上沒有乾餅、乾糧', dis: !n }); }
  if (d === 'fsg_elder' && S.dsx && S.dsx.xqMem) o.push({ act: 'dsx_xqmem', label: '說起香期', extra: S.dsx.xqMem === 'good' ? '萬神堂記著你' : '那一回粥斷了' });
  const ry = S.dsx && S.dsx.ry; if (ry && ry.d === day() && !ry.done) {
    if (d === 'dsx_ryref') o.push({ act: 'dsx_ry', arg: 'carry', label: '幫他背一段（1 小時）', extra: '善' }, { act: 'dsx_ry', arg: 'food', label: '給他一份乾餅', extra: '', dis: !countItem('bread') });
    if (d === 'dsx_ryumb') o.push({ act: 'dsx_ry', arg: 'umb', label: '跟他共一把傘', extra: '2 小時不淋雨' });
    if (d === 'dsx_rymonk') o.push({ act: 'dsx_ry', arg: 'chase', label: '追牠', extra: '半小時・不一定追得上' }, { act: 'dsx_ry', arg: 'berry', label: '丟野莓引開牠', extra: '野莓一份', dis: !countItem('berry') });
    if (d === 'dsx_rya' || d === 'dsx_ryb') o.push({ act: 'dsx_ry', arg: 'a', label: '幫老社員說話', extra: '' }, { act: 'dsx_ry2', arg: 'b', label: '幫年輕社員說話', extra: '' }, { act: 'dsx_ry3', arg: 'mid', label: '各退一步', extra: '祀社好感' });
  }
  if (d === 'dsx_rymad') o.push({ act: 'dsx_ry', arg: 'mad', label: '聽他說', extra: '三句裡有一句是真的' });
  return o;
});
function ryDo(e, k) {
  const r = ryS(); let line = '';
  if (k === 'mad') { const M = madLines(); r.mad = M; return M.out.join(' '); }
  if (r.done) return '';
  if (k === 'carry') { actRing(60, '背神像', () => { passTime(60, { safe: 1, fat: 8 }); if (S.over) return; r.done = 1; lawDeed('alms', true); addItem('ds_cake', 1); log('你替他背著神像走了一段山路。分手時他塞給你一塊祭餅：「神會記得你。」', 'good'); UI.refresh(); }); return '「真的？謝謝你……」'; }
  if (k === 'food') { takeItems('bread', 1); r.done = 1; e.aff = Math.min(100, (e.aff || 0) + 10); lawDeed('alms', true); return '他捧著乾餅，先掰了一角供在神像前，才自己吃。'; }
  if (k === 'umb') { r.done = 1; dsxS().umb = S.t + 120; passTime(30, { safe: 1 }); return '「走吧。這傘大，兩個人夠。」你們並肩走了一段，雨打在傘面上沙沙響。'; }
  if (k === 'chase' || k === 'berry') {
    const ok = k === 'berry' || wr('dsx:monk', day(), 0) < 0.5; if (k === 'berry') takeItems('berry', 1); else passTime(30, { safe: 1, fat: 4 });
    r.done = 1; if (ok) { addItem('ds_cake', 1); if (S.ds) S.ds.rep += 1; log(k === 'berry' ? '猴子丟下供果去搶野莓。你把供果撿起來，放回小龕上。（祀社好感 +1）' : '你追了半座山，猴子一慌把供果丟了。你撿回來放回小龕上。（祀社好感 +1）', 'good'); }
    else log('猴子三兩下竄上樹，朝你扮了個鬼臉，跑了。', 'bad');
    const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1); UI.refresh(); return '';
  }
  if (k === 'a' || k === 'b' || k === 'mid') { r.done = 1; if (S.ds) S.ds.rep += k === 'mid' ? 2 : -1; line = k === 'mid' ? '兩個人愣了一下，各自嘆口氣：「……也是。」（祀社好感 +2）' : '被你幫腔的那個得意了，另一個甩袖走了。（祀社好感 −1）'; log(line, k === 'mid' ? 'good' : 'bad'); UI.refresh(); return line; }
  return line;
}
Object.assign(WK_ON, {
  dsx_xqdon(e, k) { this.line = xqAct(k); },
  dsx_xqhelp() { this.line = xqAct('help'); },
  dsx_xqcatch(e) { const x = revtOn('dsx_xiangqi'); if (!x) return; const r = dsxEv(x); r.thief = 1; P.gold += XQ.thief; facRep('wanshen', 1, '抓扒手'); addItem('dsx_purse', 1); const i = S.ents.indexOf(e); if (i >= 0) S.ents.splice(i, 1);
    this.line = '你一把扣住他伸進別人腰間的手，一個繡著「福」字的錢袋掉了出來。他甩開你跑了。'; log(`你抓到一個扒手，搜回一個錢袋；失主謝了你 ${XQ.thief} 兩。（萬神教聲望 +1）`, 'good'); UI.refresh(); },
  dsx_xqmeet(e) { const x = revtOn('dsx_xiangqi'); if (!x) return; const r = dsxEv(x); r.met = 1; passTime(20, { safe: 1 }); facRep('wanshen', 1, '母子團圓'); addItem('fsg_tea', 1);
    this.line = '你帶他走到萬神堂前，老婦一看見他就哭了出來。她從包袱裡拿出一包茶塞給你。'; log('找兒子的老婦和兒子團圓了。（萬神教聲望 +1、一包茶）', 'good'); UI.refresh(); },
  dsx_xqsell() { const id = countItem('bread') ? 'bread' : 'ration', p = Math.round(ITEMS[id].v * XQ.sell) + 1; takeItems(id, 1); P.gold += p; this.line = `「${p} 兩？行行行，餓死了。」`; log(`你賣了一份${ITEMS[id].n}給香客，${p} 兩。`, 'good'); UI.refresh(); },
  dsx_xqmem() { this.line = S.dsx.xqMem === 'good' ? '「那年香期，你捐的那鍋粥，我們都記著。」' : '「那年香期粥斷了，有人餓暈在坡上。萬神堂不會忘的。」'; },
  dsx_ry(e, k) { this.line = ryDo(e, k); }, dsx_ry2(e, k) { this.line = ryDo(e, k); }, dsx_ry3(e, k) { this.line = ryDo(e, k); }
});

/* ---------- 說明 ---------- */
DSX_HELP.鎮東城.push(['東山大水', '夏秋偶有大水（四天）：鎮東城南河堤扛沙包（扛得越多越不會決堤）、田裡搶收泡水的稻、第二天起撐船救人。決了堤，隔天城外矮橋淹著，這一季米價漲五成']);
DSX_HELP['東山・廢廟群'].push(['神像走了', '沒人管的廟少了一尊神像（三天）。腳印每天換地方，第二天起找得到；交給祀社、萬神堂或由它去。不管它，廟就空了']);
DSX_HELP['東山・扶桑坡'].push(['香期', `扶桑坡春秋偶有香期（三天）：通鋪住滿；捐 ${XQ.don.mi} 份米或 ${XQ.don.gold} 兩給粥婆、找知客幫忙維持秩序、抓扒手、幫老婦找兒子、賣乾糧給香客。都不管，第三天粥斷了`]);
DSX_HELP['東山・廢廟群'].push(['路遇', '東山的野外偶爾遇到：背神像的難民、自稱神轉世的瘋子（三句話一句是真的）、雨裡撐傘的青龍兵、偷供品的猴子、吵架的祀社社員、剛掃乾淨的路邊小龕（放一樣東西，隔天回禮）']);

/* ---------- 大水時扶桑坡也有事做：搬棚、醫棚、下溝抬人（記在 dsxEv(e).fsg，過後有人提） ---------- */
const FLD_FSG = {
  shed: { who: 'fsg_elder', label: '把難民棚往高處搬（1 小時）', t: 60, fat: 8, log: '你跟著難民把棚子拆了，扛到坡上高處重搭。石延年在後頭數人頭，一個沒少。（萬神教聲望 +1）', line: '「好，好。先搬老人那邊，再說——你等一下，我數數人。」' },
  doc: { who: 'fsg_doc', label: '幫醫棚燒水換布（1 小時）', t: 60, fat: 5, log: '你在醫棚燒了一下午的水，換下來的布堆成一座小山。葉蘅頭也沒抬，說了句「好手」。（萬神教聲望 +1）', line: '「水要滾，布要燙過。換下來的別亂丟。去。」' },
  ditch: { who: 'fsg_team', label: '跟救苦隊下溝抬人（1.5 小時）', t: 90, fat: 12, log: '你跟韓直下到溝裡，泥水到腰，兩人抬一個，來回三趟。（萬神教聲望 +2）', line: '「好！綁繩子，跟緊我。腳下滑就喊！」' }
};
Object.assign(HB, { dsx_fldfsg: ['ui_quest', '幫忙'] });
WK_TALK.push((e) => {
  const x = revtOn('dsx_flood'); if (!x || mapId() !== 'fusang') return [];
  const k = Object.keys(FLD_FSG).find(k => FLD_FSG[k].who === e.def); if (!k) return [];
  const r = dsxEv(x), f = r.fsg || {};
  return [{ act: 'dsx_fldfsg', arg: k, label: FLD_FSG[k].label, extra: f[k] === day() ? '今天幫過了' : '萬神教聲望', dis: f[k] === day() }];
});
WK_ON.dsx_fldfsg = function (e, k) {
  const x = revtOn('dsx_flood'), F = FLD_FSG[k]; if (!x || !F) return; const r = dsxEv(x), f = r.fsg || (r.fsg = {});
  if (f[k] === day()) return; this.line = F.line;
  actRing(F.t, F.label.replace(/（.*/, ''), () => { passTime(F.t, { safe: 1, fat: F.fat }); if (S.over) return; f[k] = day(); r.fsgN = (r.fsgN || 0) + 1;
    facRep('wanshen', k === 'ditch' ? 2 : 1, '大水幫忙'); lawDeed('alms', true); log(F.log, 'good'); UI.refresh(); });
};
DSX_HELP['東山・扶桑坡'].push(['大水', '大水那幾天，找石延年搬棚、葉蘅燒水換布、韓直下溝抬人']);
