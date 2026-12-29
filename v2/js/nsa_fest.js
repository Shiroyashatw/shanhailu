'use strict';
/* V2-UB 南山北半的三個節與一個活動（接在 fest_local.js 的 FLX 那一套上：擺設、節裡才來的人、聚人、節攤、日期卡）。
 *   狐嫁女（青丘，夏第 7 日夜 20:00–02:00）：20:30 狐的迎親隊從東北林子出發，打紅燈、抬轎，繞進堂庭村、出西口，走到林間空地擺喜宴。
 *     戴狐面（節攤買）走到隊尾就跟上了：不能超前、不能落後超過三格；隊頭回頭的時候（前一步有預兆）不能動；撞到狐、摘面具都會被趕出隊伍。
 *     一路跟到喜宴，喜婆給你一杯喜酒——狐的祝福：一年內青丘的店九折、夜裡的狐火不騙你。節後三天，空地上還掛著紅燈。
 *   祝火節（炎州，冬第 15 日 17:00–23:00）：18:00 全炎州熄火半個時辰（只剩岩漿亮），18:30 司火在大殿重點長明火，
 *     找司火接火把，把火傳到九個火盆；火把燒 60 分鐘（灰雨天快一倍），點著的火盆可以續火。22:00 結算：點得越多，炎祝部聲望與賞錢越多，
 *     點滿六盆以上，炎州的店一年九折。節後三天，點著的火盆還燒著。
 *   射日祭（甘淵，夏第 15 日 06:00–15:00）：觀日台前掛九個紙日，射日宗的人從早射到午，一個一個射下八個；
 *     找主祭射三箭（風更大、紙日晃），中一箭抽一次籤；三箭全中，主祭讓你摸巨弓（見聞、射日宗聲望）。節後三天，剩下那一個紙日還掛著。
 *   月射（甘淵箭場，每季第 15 日 14:00–18:00，活動不是節）：近、中、遠各一箭（分數 ×1、×2、×3），跟四個射手比，
 *     看板上有分數；前三名有賞；連三次第一，得「月射魁首」的名號（見聞錄、宗門的人另眼看待）。
 * 物件 6130–6139（畫在 art_nsa.js）；節攤 15–17。存檔 S.nsa：hj 狐嫁女 { y, st on/out/feast/done, lag, last }、fxb 狐的祝福 { until }、
 *   zh 祝火節 { y, tu 火把燒到, lit [盆], done }、zhb 祝火的折扣 { until }、sr 射日祭 { y, n 射過、hit, bow 摸過 }、ys 月射 { n 第幾回, sc 分數, win 連勝, last 上一次贏的回, title }。
 * 測試鉤：window.NSA_FORCE.shot＝[分數…]（射箭不玩小遊戲，照給的分數）；NSA_FORCE.hjStep（狐嫁女的隊伍走到第幾步）。 */

/* ---------- 共用：一組擺設寫回地圖，換圖就丟、不要了還原（跟 flDeco 一樣的做法） ---------- */
const NSA_DK = {};
function nsaDeco(ch, list) {
  const R0 = NSA_DK[ch], m = mapId(), sig = list ? m + JSON.stringify(list) : '';
  if (R0 && R0.sig === sig && R0.ks.every(([k, o]) => OB[k] === o)) return;
  if (R0 && R0.map === m) for (const [k, o, p, pv] of R0.ks) if (OB[k] === o) { OB[k] = p; if (pv === undefined) delete OVAR[k]; else OVAR[k] = pv; }
  for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].nsa === ch) LIGHTS.splice(i, 1);
  if (!list) { delete NSA_DK[ch]; return; }
  const ks = [], free = (x, y) => { const k = K(x, y); return inb(x, y) && (OB[k] === 0 || OB[k] === O.BUSH || OB[k] === O.FLOWER || OB[k] === O.ROCK) && !NODE_AT[k] && !entAt(x, y) && !(P.x === x && P.y === y); };
  for (const [x0, y0, o, v, l] of list) {
    const at = [[x0, y0], [x0, y0 + 1], [x0 - 1, y0], [x0 + 1, y0], [x0, y0 - 1]].find(([x, y]) => (OB[K(x, y)] === o) || free(x, y)); if (!at) continue;
    const k = K(at[0], at[1]); ks.push([k, o, OB[k] === o ? 0 : OB[k], OVAR[k]]); OB[k] = o; OVAR[k] = v | 0;
    if (l) LIGHTS.push({ x: at[0], y: at[1], r: l, o, nsa: ch });
  }
  // 用 null 不用 ''：'' 跟「不要擺設」同一個記號，沒擺齊的那組節後會收不掉
  NSA_DK[ch] = { sig: ks.length < list.length ? null : sig, map: m, ks };
}
const nsaNearFree = (x, y) => { for (let r = 0; r < 5; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (passable(x + dx, y + dy)) return [x + dx, y + dy]; return [x, y]; };
const nsaMin = () => SHL_TIME.minOfDay(S.t);
const nsaYear = () => flYear(S.t);

/* ---------- 三個節 ---------- */
const NSA_HJ_FEAST = [90, 33];
const NSA_ZH_BRAZ = [[80, 45], [70, 48], [60, 45], [57, 30], [66, 38], [50, 45], [43, 48], [40, 52], [44, 58]];
const NSA_SR_SUNS = [75, 76, 77, 78, 79, 80, 81, 82, 83].map(x => [x, 13]);
// 實際擺著的紙日（擺的時候那一格有人站著，會挪到旁邊一格）：由左到右
const nsaSunKs = () => { const ks = []; for (let y = 10; y <= 16; y++) for (let x = 70; x <= 88; x++) if (OB[K(x, y)] === O.NSA_PSUN) ks.push(K(x, y)); return ks.sort((a, b) => (a % MW) - (b % MW) || a - b); };
FLX.nsa_huj = { n: '狐嫁女', where: '青丘・狐火林', map: 'qingqiu', at: [1, 7], days: 1, night: 1, hours: [1200, 120], crowd: [93, 50, 3, 1230, 1380],
  who: (d) => d.map === 'qingqiu' && !d.patrol && !d.nsaProc,
  deco: [[NSA_HJ_FEAST[0], NSA_HJ_FEAST[1], O.NSA_HJFEAST], [88, 31, O.NSA_HJLAN], [92, 31, O.NSA_HJLAN], [88, 35, O.NSA_HJLAN], [92, 35, O.NSA_HJLAN], [101, 20, O.NSA_HJLAN], [85, 49, O.FL_STALL, 15]] };
FLX.nsa_zhuhuo = { n: '祝火節', where: '炎州・祝融山下', map: 'yanzhou', at: [3, 15], days: 1, hours: [1020, 1380], crowd: [62, 40, 4, 1050, 1350],
  who: (d) => d.map === 'yanzhou' && !d.patrol && !/^yzu_zq/.test(d.id) && d.id !== 'yzu_sihuo',
  deco: NSA_ZH_BRAZ.map(([x, y]) => [x, y, O.NSA_ZBRAZ, 0]).concat([[62, 30, O.FL_STALL, 16]]) };
FLX.nsa_sheri = { n: '射日祭', where: '甘淵・觀日台', map: 'ganyuan', at: [1, 15], days: 1, hours: [360, 900], crowd: [76, 17, 2, 380, 880],
  who: (d) => d.map === 'ganyuan' && !d.patrol && !d.shop,
  deco: NSA_SR_SUNS.map(([x, y]) => [x, y, O.NSA_PSUN, 0]).concat([[73, 16, O.FL_STALL, 17]]) };
for (const id of ['nsa_huj', 'nsa_zhuhuo', 'nsa_sheri']) { FL_IDS.push(id); flExtra(id); }
FL_LIT.set(O.NSA_HJLAN, 2.6);

/* ---------- 節裡才來的人 ---------- */
const nsaFox = (cloth, o) => flL(Object.assign({ spr: 'nsa', nsa: 'hjfox', head: 'hood', hair: '#e8a050', skin: 0, body: 'robe', cloth, trim: '#f0e0c0', mask: 1 }, o));
Object.assign(FL_NPC, {
  nsa_hjpo: ['nsa_huj', '喜婆', '狐嫁女・主宴的', 'drifter', 'mild', [91, 32], nsaFox('#c8302a', { nsa: 'hjpo' }), ['「跟了一路的？來，喝一杯。」', '「面具別摘，摘了我們就看不見你了。」', '「新娘子是林子東邊老槐家的閨女。」'], { nsaFeast: 1 }],
  nsa_hjbride: ['nsa_huj', '新娘', '狐嫁女', 'drifter', 'quiet', [101, 18], nsaFox('#e83a2a', { nsa: 'hjbride' }), ['「（紅蓋頭底下，一條白尾巴輕輕擺了一下）」'], { nsaProc: 4 }]
});
for (let i = 0; i < 7; i++) FL_NPC['nsa_hj' + i] = ['nsa_huj', ['打燈的狐', '打燈的狐', '吹嗩吶的狐', '抬轎的狐', '抬轎的狐', '送親的狐', '送親的狐'][i], '狐嫁女・迎親隊', 'drifter', 'quiet', [100 + (i % 3), 17 + (i >> 1)],
  nsaFox(['#c8302a', '#c8302a', '#a83028', '#8a2a24', '#8a2a24', '#b83a2a', '#b83a2a'][i], { nsa: i < 2 ? 'hjlamp' : 'hjfox' }), ['「（狐面底下一雙眼睛看著你，沒出聲）」', '「跟著走，別出聲。」'], { nsaProc: [0, 1, 2, 3, 5, 6, 7][i] + 1 }];
const NSA_ZH_APP = [['nsa_zhap0', '祝火學徒', [60, 41]], ['nsa_zhap1', '祝火學徒', [52, 44]], ['nsa_zhap2', '敲鼓的祝部人', [64, 36]]];
for (const [id, n, pos] of NSA_ZH_APP) FL_NPC[id] = ['nsa_zhuhuo', n, '祝火節', 'priest', 'frank', pos, flL({ head: 'topknot', hair: '#1a1416', skin: 3, body: 'robe', cloth: '#a83a1a', trim: '#e8a040', pants: '#3a2420', hand: 'torch', mask: 1 }),
  ['「火一盆接一盆，傳到村子裡去！」', '「灰落得厲害就跑快點，火把撐不久。」', '「熄火那半個時辰，誰也不許點燈。」']];
FL_NPC.nsa_srhost = ['nsa_sheri', '射日祭的主祭', '射日宗・主祭', 'soldier', 'alert', [74, 12], flL({ head: 'topknot', hair: '#2a2420', skin: 1, body: 'robe', cloth: '#f0e8d0', trim: '#d9b45a', pants: '#5a4a3a', hand: 'bow' }),
  ['「九日在天，射其八，留其一。」', '「外人也可以射三箭——紙日可不等人。」'], { brave: 1 }];
for (let i = 0; i < 4; i++) FL_NPC['nsa_sra' + i] = ['nsa_sheri', '射日宗的弟子', '射日祭', 'soldier', 'quiet', [75 + i, 15], flL({ head: 'topknot', hair: '#2a2420', skin: i % 4, body: 'tunic', cloth: '#e8dcc0', pants: '#5a4a3a', hand: 'bow' }), ['「（拉滿了弓，沒空理你）」'], { brave: 1 }];
for (const id of Object.keys(FL_NPC)) if (/^nsa_/.test(id) && !DEF[id]) flDefNpc(id);

/* ---------- 日誌、閒話、節攤 ---------- */
Object.assign(FL_STR.today, {
  nsa_huj: '今晚狐嫁女：入夜以後東北林子裡會亮起一串紅燈。戴著狐面跟在隊尾，別超前、別落後，牠們回頭時別動。',
  nsa_zhuhuo: '今天祝火節：傍晚六點全炎州熄火半小時，六點半司火在大殿重點長明火，接了火把往九個火盆傳。',
  nsa_sheri: '今天射日祭：觀日台前掛了九個紙日，射日宗的人從早射到午。外人也可以找主祭射三箭。' });
Object.assign(FL_STR.eve, { nsa_huj: '明晚狐嫁女。村裡的人說，那一夜別在林子裡亂走。', nsa_zhuhuo: '明天祝火節，祝部的人在擦火盆。', nsa_sheri: '明天射日祭，觀日台在搭紙日的架子。' });
Object.assign(FL_STR.talk, { nsa_huj: ['狐面在林口的攤子上有賣，一年就今晚。', '跟狐的隊伍走，千萬別回頭看——是牠們回頭的時候，你別動。'],
  nsa_zhuhuo: ['熄火那半小時，連菸都不許點。', '火盆點得越多，祝部越記你的好。'], nsa_sheri: ['射日宗的人射八個，留一個。', '三箭全中的外人，主祭讓他摸巨弓。'] });
Object.assign(UD_AT, { nsa_huj: '青丘', nsa_zhuhuo: '炎州', nsa_sheri: '甘淵' });
Object.assign(UD_DO, { nsa_huj: '戴狐面跟迎親隊走到喜宴，喝一杯喜酒（狐的祝福）', nsa_zhuhuo: '接火把傳火，點亮九個火盆', nsa_sheri: '找主祭射三箭，全中摸巨弓' });
Object.assign(ITEMS, {
  nsa_mask: { n: '狐面', t: 'tool', v: 12, w: 0, ic: 'nsa_mask', desc: '白底紅紋的紙狐面。狐嫁女那一夜戴上它（用一下戴上、再用一下摘下），才跟得進狐的隊伍。' },
  nsa_candy: { n: '喜糖', t: 'food', v: 3, w: 0, sat: 4, ic: 'nsa_candy', desc: '紅紙包的桂花糖，狐嫁女那一夜才有。' },
  nsa_zhcake: { n: '祝火餅', t: 'food', v: 4, w: 0, sat: 18, ic: 'nsa_zhcake', desc: '祝火節烙的餅，正中按一個火紋。吃了身上的熱退一些（−15）。' },
  nsa_fxiang: { n: '火紋香', t: 'tool', v: 8, w: 0, ic: 'nsa_fxiang', desc: '祝部做的香，香身纏一道紅線。點一支，身上的熱退一大截（−30）。' },
  nsa_suncake: { n: '日餅', t: 'food', v: 4, w: 0, sat: 16, ic: 'nsa_suncake', desc: '射日祭的餅，金黃的，掰開是九瓣。' },
  nsa_papersun: { n: '紙日', t: 'valuable', v: 15, w: 0, ic: 'nsa_papersun', desc: '射日祭射下來的紙日，中間一個箭孔。弓戶村的人掛在門上辟邪。' },
  nsa_torch: { n: '祝火把', t: 'quest', v: 0, w: 1, ic: 'nsa_torch', desc: '從長明火接下來的火把。撞火盆點火；燒完了到點著的火盆續火。' }
});
FL_GOODS[15] = [['nsa_mask', 6, 12], ['nsa_candy', 10, 3]]; FL_GOODS[16] = [['nsa_zhcake', 10, 4], ['nsa_fxiang', 4, 8]]; FL_GOODS[17] = [['nsa_suncake', 10, 4], ['nsa_papersun', 3, 15]];
FL_STALL_FOR[15] = 'nsa_huj'; FL_STALL_FOR[16] = 'nsa_zhuhuo'; FL_STALL_FOR[17] = 'nsa_sheri';
FL_STALL_N[15] = '狐面攤'; FL_STALL_N[16] = '祝火攤'; FL_STALL_N[17] = '日餅攤';
FL_STALL_T[15] = '燈籠匠的徒弟擺的攤：白底紅紋的紙狐面、紅紙包的喜糖。一年就今晚。'; FL_STALL_T[16] = '祝部的人擺的攤：祝火餅、火紋香。'; FL_STALL_T[17] = '弓戶村的人擺的攤：日餅、射下來的紙日。';
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], s = nsaS();
  if (it && it.id === 'nsa_mask') { s.mask = !s.mask; log(s.mask ? '你戴上了狐面。紙面貼在臉上，有一股桂花的香味。' : '你摘下了狐面。', 'sys'); if (!s.mask) nsaHjMaskOff(); UI.refresh(); return; }
  if (it && it.id === 'nsa_fxiang') { removeItem(idx, 1); const y = yzuS(); y.heat = Math.max(0, y.heat - 30); log('你點了一支火紋香。香煙是涼的，身上的熱退了一大截。', 'good'); UI.refresh(); return; }
  if (it && it.id === 'nsa_zhcake') { const y = yzuS(); y.heat = Math.max(0, y.heat - 15); }
  return U0(idx);
}; }
// 我的三張圖不是鎮（festDawn 只在鎮上說）：換日那一句自己說
{ const D0 = dawn; dawn = function () {
  D0(); if (!S || P._away || !outdoors()) return;
  for (const id of ['nsa_huj', 'nsa_zhuhuo', 'nsa_sheri']) { const F = FLX[id]; if (F.map !== mapId()) continue;
    const d0 = flDoy(S.t) - flStart(F); if (d0 === 0) log(FL_STR.today[id], 'good'); else if (d0 === -1) log(FL_STR.eve[id], 'sys'); }
  if (nsaYsDay(S.t) && mapId() === 'ganyuan') log('今天十五，箭場下午有月射：近、中、遠各一箭，跟宗門的射手比。', 'good');
}; }

/* ---------- 一、狐嫁女 ---------- */
const NSA_HJ = { t0: 1230, mv: 9, cyc: 12, gap: 2, lag: 3, lagMax: 3 };
let NSA_HJ_ROUTE = null;
const nsaHj = () => { const s = nsaS(); if (!s.hj || s.hj.y !== nsaYear()) s.hj = { y: nsaYear(), st: '', lag: 0, last: -1 }; return s.hj; };
// 迎親隊的路：東北林子 → 東口 → 堂庭村的路 → 西口 → 林間空地（第一次用時照地圖找路，存起來）
function nsaHjRoute() {
  if (NSA_HJ_ROUTE) return NSA_HJ_ROUTE;
  const wp = [[101, 17], [107, 44], [106, 49], [81, 47], [77, 40], [NSA_HJ_FEAST[0], NSA_HJ_FEAST[1] + 2]].map(([x, y]) => nsaNearFree(x, y)), out = [wp[0]];
  for (let i = 1; i < wp.length; i++) {
    const [ax, ay] = out[out.length - 1], p = findPath(null, ax, ay, wp[i][0], wp[i][1], 20000);
    if (!p) { out.push(wp[i]); continue; }
    for (let j = p.length - 1; j >= 0; j--) out.push([p[j] % MW, (p[j] / MW) | 0]);
  }
  return (NSA_HJ_ROUTE = out);
}
// 隊伍走到第幾步（20:30 起每 2 分鐘一步）；−1 還沒出發；每 12 步停 3 步（隊頭回頭），停之前那一步有預兆
function nsaHjStep() {
  const f = nsaF('hjStep'); if (f !== undefined) return f;
  if (!flOn('nsa_huj')) return -1; const mm = (nsaMin() - NSA_HJ.t0 + 1440) % 1440; return mm > 600 ? -1 : (mm / 2) | 0;
}
function nsaHjLead(step) {
  const R = nsaHjRoute(), full = Math.floor(step / NSA_HJ.cyc), r = step % NSA_HJ.cyc, idx = Math.min(R.length - 1, full * NSA_HJ.mv + Math.min(r, NSA_HJ.mv));
  const end = idx >= R.length - 1;
  return { idx, end, look: !end && r >= NSA_HJ.mv, warn: !end && r === NSA_HJ.mv - 1 };
}
// 第 n 個人站哪（n＝0 隊頭）；到了就圍著喜宴桌
function nsaHjPos(n, step) {
  const R = nsaHjRoute();
  if (step < 0) return R[0];
  const L = nsaHjLead(step);
  if (L.end) { const ring = [[-2, -1], [2, -1], [-2, 1], [2, 1], [-1, 2], [1, 2], [0, -2], [-1, -2], [1, -2]][n % 9]; return nsaNearFree(NSA_HJ_FEAST[0] + ring[0], NSA_HJ_FEAST[1] + ring[1]); }
  return R[Math.max(0, L.idx - n * NSA_HJ.gap)];
}
const nsaHjTail = (step) => nsaHjPos(7, step);
{ const NT0 = npcTurn; npcTurn = function (e) {
  const d = DEF[e.def]; if (!(d && d.nsaProc)) return NT0(e);
  const st = nsaHjStep(), [x, y] = nsaHjPos(d.nsaProc - 1, st);
  if ((e.x !== x || e.y !== y) && !(P.x === x && P.y === y)) { e.dir = Math.sign(x - e.x) || e.dir; e.x = x; e.y = y; }
  e._path = null;
}; }
// 跟隊：每一步看一次（青丘的 tick）
function nsaHjCheck() {
  const h = nsaHj(), st = nsaHjStep(); if (st < 0) return;
  const L = nsaHjLead(st), s = nsaS();
  if (h.st === '' && s.mask && st >= 0 && !L.end) {   // 戴著面具走到隊尾就跟上了
    const [tx, ty] = nsaHjTail(st); if (Math.max(Math.abs(P.x - tx), Math.abs(P.y - ty)) <= 1) { h.st = 'on'; h.lag = 0; h.last = K(P.x, P.y); log('你走到隊尾。最後那隻狐側過臉看了你一眼——狐面對著狐面——沒出聲，讓你跟上了。', 'good'); UI.float(P.x, P.y, '跟上了', '#ff9a8a'); }
    return;
  }
  if (h.st !== 'on') return;
  const R = nsaHjRoute(), [tx, ty] = nsaHjTail(st), moved = K(P.x, P.y) !== h.last; h.last = K(P.x, P.y);
  if (L.end) { h.st = 'feast'; log('隊伍走進林間空地，紅燈一盞一盞掛上樹。喜婆朝你招手：「跟了一路的，過來喝一杯。」', 'good'); UI.stopAuto(); return; }
  if (L.look && moved) return nsaHjOut('隊頭的狐正回過頭來——你一動，牠就看見了。');
  if (L.warn) { log('隊頭那盞紅燈停了一下，打燈的狐慢慢回過頭來——別動！', 'bad'); UI.float(P.x, P.y, '別動', '#ff9a8a'); UI.stopAuto(); }
  // 超前：離隊頭比隊尾近、站在隊尾前頭的路上
  const pi = R.findIndex(([x, y]) => x === P.x && y === P.y), ti = Math.max(0, L.idx - 7 * NSA_HJ.gap);
  if (pi > ti + 1 && pi <= L.idx + 3) return nsaHjOut('你走到隊伍裡頭去了。抬轎的狐腳一停，整隊都回頭看你。');
  // 回頭的那三步不准動，落後不能在這時候算
  if (L.look) return;
  if (Math.max(Math.abs(P.x - tx), Math.abs(P.y - ty)) > NSA_HJ.lag) { h.lag++; if (h.lag === 1) log('你落後了——跟緊隊尾（三格內）。', 'bad'); if (h.lag > NSA_HJ.lagMax) return nsaHjOut('紅燈拐過樹後就不見了。你跟丟了。', 1); }
  else h.lag = 0;
}
function nsaHjOut(why, lost) {
  const h = nsaHj(); h.st = 'out';
  log(why + (lost ? '' : '一陣風捲著紅葉撲過來，等你睜開眼，人已經在路邊，狐面掉在腳下。'), 'bad'); UI.stopAuto();
  if (!lost) { const [x, y] = nsaNearFree(93, 51); P.x = x; P.y = y; P._path = null; unstick(); nsaS().mask = false; }
  UI.refresh();
}
function nsaHjMaskOff() { const h = nsaHj(); if (h.st === 'on') nsaHjOut('你一摘下面具，前頭的狐全都停了。'); }
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  if (mapId() === 'qingqiu' && S.nsa && S.nsa.hj && S.nsa.hj.st === 'on') { const e = entAt(P.x + dx, P.y + dy); if (e && DEF[e.def] && DEF[e.def].nsaProc) { nsaHjOut('你撞上了抬轎的狐。'); return false; } }
  return TM0(dx, dy, atk);
}; }
// 喜酒：跟到喜宴的才有
const nsaFxOn = () => !!(S && S.nsa && S.nsa.fxb && S.t < S.nsa.fxb.until);
function nsaHjDrink() {
  const h = nsaHj(); if (h.st !== 'feast') { this.line = h.st === 'done' ? '「喝過了，再喝要醉了。」' : '「你不是一路跟來的。面具戴著也沒用，我認得。」'; return; }
  h.st = 'done'; nsaS().fxb = { until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440, y: nsaYear() }; addItem('nsa_candy', 2);
  loreAdd('c_nsa_huj', '狐嫁女');
  this.line = '喜婆斟了一杯酒給你，酒是桂花釀的，甜的。「喝了這一杯，林子就當你是自家人。」\n（狐的祝福：一年內青丘的店九折、夜裡的狐火不騙你。）';
  log('你喝了狐的喜酒。耳邊好像有很多人在笑，又好像只是風。', 'good'); UI.refresh();
}
PRICE_MULTS.push(() => (mapId() === 'qingqiu' && nsaFxOn() ? 0.9 : 1));
// 青丘每一步：跟隊、狐的祝福讓狐火不騙人
{ const T0 = MAPS.qingqiu.tick; MAPS.qingqiu.tick = function (o) {
  if (T0) T0(o); if (!S || P._away) return;
  nsaHjCheck();
  if (nsaFxOn() && typeof qq2S === 'function') { const st = qq2S(), nid = qq2NightId(); if (st.bless !== nid && qq2Night && qq2Night()) st.bless = nid; }
}; }
// 林間空地：讓出一塊擺喜宴（包 build，原檔不動）
{ const B0 = MAPS.qingqiu.build; MAPS.qingqiu.build = function () {
  B0(); NSA_HJ_ROUTE = null;
  for (let y = NSA_HJ_FEAST[1] - 3; y <= NSA_HJ_FEAST[1] + 3; y++) for (let x = NSA_HJ_FEAST[0] - 3; x <= NSA_HJ_FEAST[0] + 3; x++) { const k = K(x, y); if (OB[k] && !ODEF[OB[k]].s && OB[k] !== O.EXIT && !NODE_AT[k] && BIN[k] < 0) OB[k] = 0; }
}; }

/* ---------- 二、祝火節 ---------- */
const NSA_ZH = { dark: [1080, 1110], relay: [1110, 1320], torch: 60, fog: 2, rep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 10], gold: 4, deal: 6, keep: 3 };
const nsaZh = () => { const s = nsaS(); if (!s.zh || s.zh.y !== nsaYear()) s.zh = { y: nsaYear(), tu: -1, lit: [], done: 0 }; return s.zh; };
const nsaZhDark = () => flOn('nsa_zhuhuo') && nsaMin() >= NSA_ZH.dark[0] && nsaMin() < NSA_ZH.dark[1];
const nsaZhRelay = () => flOn('nsa_zhuhuo') && nsaMin() >= NSA_ZH.relay[0] && nsaMin() < NSA_ZH.relay[1];
const nsaTorchOn = () => !!(S.nsa && S.nsa.zh && S.nsa.zh.tu > S.t && countItem('nsa_torch'));
const nsaZhDeal = () => !!(S && S.nsa && S.nsa.zhb && S.t < S.nsa.zhb.until);
PRICE_MULTS.push(() => (mapId() === 'yanzhou' && nsaZhDeal() ? 0.9 : 1));
function nsaZhTorch(from) {
  const z = nsaZh(); if (!nsaZhRelay()) return log(nsaZhDark() ? '還在熄火的時辰，誰也不許點火。' : '傳火的時辰過了。', 'bad');
  if (!countItem('nsa_torch')) addItem('nsa_torch', 1);
  z.tu = S.t + NSA_ZH.torch; log(`你${from}接了火。火把呼呼地燒，撐不了多久（約 ${NSA_ZH.torch} 分鐘，灰雨天快一倍）。`, 'good'); UI.refresh();
}
Object.assign(ODEF[O.NSA_ZBRAZ], {
  use(x, y, k) {
    const z = nsaZh(), lit = z.lit.includes(k);
    if (!flIs('nsa_zhuhuo') && !lit) return UI.info('祝火盆', '一只銅火盆，盆底積著去年的灰。');
    if (lit) { if (nsaZhRelay() && countItem('nsa_torch') && !nsaTorchOn()) return nsaZhTorch('從火盆上'); return UI.info('祝火盆', '火盆燒得正旺，火舌一竄一竄的。' + (nsaZhRelay() ? '\n（火把燒完了可以在這裡續火。）' : '')); }
    if (!nsaZhRelay()) return UI.info('祝火盆', nsaZhDark() ? '四下漆黑，只有岩漿河那邊一片紅。火盆還冷著。' : '火盆還冷著。六點半司火點了長明火，才能傳火。');
    if (!nsaTorchOn()) return log(countItem('nsa_torch') ? '火把熄了。到點著的火盆或大殿的長明火續火。' : '手上沒有火。去大殿找司火接火把。', 'bad');
    z.lit.push(k); passTime(2, {}); nsaZhLights(); log(`火盆「轟」地點著了。（已點 ${z.lit.length}／${NSA_ZH_BRAZ.length}）`, 'good'); UI.float(x, y, '點著了', '#ffb04a');
    if (z.lit.length >= NSA_ZH_BRAZ.length) nsaZhSettle(); UI.refresh();
  },
  hint(k) { const z = S && S.nsa && S.nsa.zh, lit = z && z.y === nsaYear() && !!z.lit && z.lit.includes(k); return { how: '撞上去', act: lit ? (nsaZhRelay() ? '續火' : '看') : '點火', t: '', st: lit ? '點著了' : nsaTorchOn() ? '手上有火' : '要火把', off: !flIs('nsa_zhuhuo') && !lit }; }
});
// 長明火也能續火
{ const E = ODEF[O.YZU_ETERNAL]; if (E) { const U0 = E.use, H0 = E.hint;
  E.use = function (x, y, k) { if (mapId() === 'yanzhou' && nsaZhRelay()) return nsaZhTorch('在長明火上'); return U0 ? U0.call(this, x, y, k) : UI.info(E.n, E.t); };
  E.hint = function (k, x, y) { if (mapId() === 'yanzhou' && nsaZhRelay()) return { how: '撞上去', act: '接火把', t: '', st: '祝火節', off: false }; return H0 ? H0.call(this, k, x, y) : { how: '撞上去', act: '看', t: '', st: '', off: true }; };
} }
// 點著的盆照亮；節後三天還燒著
function nsaZhLights() { for (let i = LIGHTS.length - 1; i >= 0; i--) if (LIGHTS[i].nsa === 'zhl') LIGHTS.splice(i, 1); const z = S.nsa && S.nsa.zh; if (!z || !z.lit || mapId() !== 'yanzhou') return; for (const k of z.lit) if (OB[k] === O.NSA_ZBRAZ) { OVAR[k] = 1; LIGHTS.push({ x: k % MW, y: (k / MW) | 0, r: 3.4, o: O.NSA_ZBRAZ, nsa: 'zhl' }); } }
function nsaZhSettle() {
  const z = nsaZh(); if (z.done) return; z.done = 1; const n = z.lit.length; takeItems('nsa_torch', countItem('nsa_torch'));
  if (!n) return log('祝火節的火一盆也沒傳出去。', 'sys');
  const rep = NSA_ZH.rep[n], gold = n * NSA_ZH.gold; P.gold += gold; if (rep) facRep('yanzhu', rep, `祝火節傳火（${n} 盆）`);
  if (n >= NSA_ZH.deal) nsaS().zhb = { until: S.t + SHL_DATA.TIME.YEAR_DAYS * 1440, y: nsaYear() };
  loreAdd('c_nsa_zhuhuo', '祝火節');
  log(`祝火節的火傳到了 ${n} 盆。司火派人送來 ${gold} 兩${rep ? `，炎祝部記你一筆（+${rep}）` : ''}。${n >= NSA_ZH.deal ? '炎州的店這一年給你九折。' : ''}`, 'good'); UI.refresh();
}
// 炎州每一步：火把燒、灰壓火、熄火的時辰、結算
{ const T0 = MAPS.yanzhou.tick; MAPS.yanzhou.tick = function (o) {
  if (T0) T0(o); if (!S || P._away) return;
  const z = S.nsa && S.nsa.zh; if (!z || z.y !== nsaYear()) return;
  if (z.tu > S.t && SHL_TIME.weatherHere(S.t) === 'heavyfog') z.tu -= NSA_ZH.fog - 1;   // 灰雨：多燒一步
  if (countItem('nsa_torch') && z.tu > 0 && z.tu <= S.t && z.tu > S.t - 2) log('火把熄了。到點著的火盆或長明火續火。', 'bad');
  if (!z.done && flIs('nsa_zhuhuo') && nsaMin() >= NSA_ZH.relay[1]) nsaZhSettle();
}; }
// 熄火的那半個時辰：整張圖黑下來，只剩岩漿
{ const FX0 = MAPS.yanzhou.fx; MAPS.yanzhou.fx = function (now, x0, y0, x1, y1, na, layer) {
  if (FX0) FX0(now, x0, y0, x1, y1, na, layer);
  if (layer !== 1 || !S || !nsaZhDark()) return;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const k = K(x, y); if (OB[k] === O.YZU_LAVA || GR[k] === G.YZU_LAVAG) continue; R(vg, 'rgba(4,2,6,.9)', x * 16 - camx, y * 16 - camy, 16, 16); }
  R(vg, 'rgba(255,80,20,.06)', 0, 0, VW, VH);
}; }

/* ---------- 三、射日祭、月射：射箭的小遊戲（照射藝試煉的畫法，自己一套參數） ---------- */
let NSA_SH = null;   // 這一輪：{ kind sr/ys, stage [{n,d,wind,move,mul}], hits [[分, 偏]], w, ph, aim0, done, msg }
const NSA_V = 130;
const NSA_SR_ST = [{ n: '紙日', d: 104, wind: 1.2, move: 1, mul: 1, sun: 1 }];
const NSA_YS_ST = [{ n: '近', d: 40, wind: 0.5, move: 0, mul: 1 }, { n: '中', d: 72, wind: 1, move: 0, mul: 2 }, { n: '遠', d: 104, wind: 0.8, move: 1, mul: 3 }];
function nsaShotY(D, aim, tRel, w, ph) { const T = (D.d - 10) / NSA_V; return [aim + w * D.wind * 7 * (D.d / 104), 20 + (D.move ? 8 * Math.sin((tRel + T) * 2.6 + ph) : 0), T]; }
function nsaShotPts(D, aim, tRel, w, ph) { const [ay, ty] = nsaShotY(D, aim, tRel, w, ph), d = Math.abs(ay - ty); return d <= 1.5 ? 10 : d <= 3.5 ? 6 : d <= 6 ? 3 : 0; }
const nsaShStage = () => NSA_SH.stage[Math.min(NSA_SH.hits.length, NSA_SH.stage.length - 1)];
MGAME_KIND.nsa_shot = 'nsa_shot'; MGAME_TITLE.nsa_shot = '射箭'; MGAME_HINT.nsa_shot = '↑↓ 瞄準，空白鍵放箭（五秒內）';
MGK.nsa_shot = {
  init(g) { g.D = nsaShStage(); g.w = NSA_SH.w; g.ph = NSA_SH.ph; g.aim = NSA_SH.aim0; },
  tick(g, t) { if (g.rel == null) return; const T = (g.D.d - 10) / NSA_V; if (t >= g.rel + T || t > MGAME_LIMIT - 0.05) { g.pts = nsaShotPts(g.D, g.aim, g.rel, g.w, g.ph); g.te0 = t; g.res = g.pts >= 10 ? '好' : g.pts >= 3 ? '普' : '差'; } },
  key(g, code, t) {
    if (g.rel != null) return;
    if (code === 'ArrowUp' || code === 'KeyW') g.aim = Math.max(3, g.aim - 1); else if (code === 'ArrowDown' || code === 'KeyS') g.aim = Math.min(37, g.aim + 1); else if (code === 'Space' || code === 'Enter') g.rel = t;
  },
  draw(x, g, t) {
    const D = g.D || nsaShStage();
    eeLo(x, D.sun ? 'rangeS' : 'range0', (q) => eeMgRange(q, D.sun ? 2 : 0));
    const tt = g.idle ? 0 : g.res ? (g.te0 || t) : t, ty = 20 + (D.move ? 8 * Math.sin(tt * 2.6 + (g.ph || 0)) : 0);
    if (D.move) { R(x, OUT, D.d - 1, 0, 3, MGH); R(x, '#a87a4a', D.d, 0, 1, MGH); }
    if (D.sun) {   // 紙日：金色圓、九道光、紅心
      x.fillStyle = '#f0c040'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; R(x, OUT, Math.round(D.d + Math.cos(a) * 9) - 1, Math.round(ty + Math.sin(a) * 9) - 1, 3, 3); R(x, '#ffd84a', Math.round(D.d + Math.cos(a) * 9), Math.round(ty + Math.sin(a) * 9), 1, 1); }
      for (const [r, c] of [[7, OUT], [6, '#d8902a'], [5, '#ffc83a'], [3.5, '#fff0a0'], [1.5, '#e8402e']]) { x.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y))); x.fillRect(D.d - w, Math.round(ty + y), w * 2 + 1, 1); } }
    } else for (const [r, c] of [[7, OUT], [6, '#d8a860'], [5, '#fff8e4'], [3.5, '#e8402e'], [2.2, '#fff8e4'], [1.2, '#e8402e']]) { x.fillStyle = c; for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - y * y)) * .55); x.fillRect(D.d - w, Math.round(ty + y), w * 2 + 1, 1); } }
    const w = (g.w || 0) * D.wind, fx = Math.round(D.d / 2) + 4;
    R(x, OUT, fx - 1, 1, 3, 13); R(x, '#e8d8b0', fx, 2, 1, 11);
    if (Math.abs(w) > 0.05) { const len = 2 + Math.round(Math.min(1.2, Math.abs(w)) * 7), dir = w > 0 ? 1 : -1; for (let i = 0; i < len; i++) { R(x, OUT, fx + 1 + (i >> 1) % 2, 6 + dir * i, 4, 1); if (i === len - 1) R(x, OUT, fx + 1 + (i >> 1) % 2, 6 + dir * (i + 1), 3, 1); x.fillStyle = i % 3 < 2 ? '#e8402e' : '#fff4dc'; x.fillRect(fx + 1 + (i >> 1) % 2, 6 + dir * i, 3, 1); } }
    const ay = g.aim != null ? g.aim : 20;
    eeMgArcher(x, ay, g.rel == null);
    if (g.idle) return;
    if (g.rel == null) { for (let i = 14; i < D.d - 4; i += 4) { R(x, OUT, i, ay + 1, 2, 1); R(x, '#ffffff', i, ay, 2, 1); } return; }
    const T = (D.d - 10) / NSA_V, p = Math.min(1, (t - g.rel) / T), drift = w * 7 * (D.d / 104), xx = Math.round(10 + (D.d - 10) * p), yy = Math.round(ay + drift * p);
    R(x, OUT, xx - 7, yy - 1, 9, 3); R(x, '#d84a3a', xx - 6, yy, 1, 1); x.fillStyle = '#fffbe8'; x.fillRect(xx - 5, yy, 5, 1); x.fillStyle = '#9aa0aa'; x.fillRect(xx, yy, 1, 1);
  }
};
function nsaShNew() { const sh = NSA_SH, sgn = rnd() < 0.5 ? -1 : 1; sh.w = sgn * (0.45 + rnd() * 0.55); sh.ph = rnd() * 6.28; sh.aim0 = 20 + (rnd() < 0.5 ? -1 : 1) * ri(3, 7); }
// 開一輪：title、note、n 箭、stage、做完 done(hits)
function nsaShoot(o) {
  NSA_SH = { stage: o.stage, hits: [], n: o.n, done: 0, msg: '', fin: o.done }; nsaShNew();
  openPanel({ nsaSh: 1,
    render() {
      const sh = NSA_SH, g = MGAME && MGAME.panel === this ? MGAME : null, D = nsaShStage();
      const marks = Array.from({ length: sh.n }, (_, i) => { const h = sh.hits[i]; return `<b class="gy2-a${h ? (h[0] >= 10 ? ' r0' : h[0] ? ' r1' : ' r2') : ''}">${h ? h[0] : '－'}</b>`; }).join('');
      const wind = `風：${Math.abs(sh.w * D.wind) < 0.4 ? '小' : Math.abs(sh.w * D.wind) < 0.8 ? '中' : '大'}・往${sh.w > 0 ? '南（下）' : '北（上）'}吹`;
      const tip = g ? (g.res ? '' : g.first ? MGAME_HINT.nsa_shot : `${D.n}・${wind}`) : sh.done ? '' : `${D.n}・${wind}・按空白鍵搭箭`;
      const body = `<p class="note">${esc(o.note)}</p><div class="gy2-arr">${marks}</div>`
        + `<div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${esc(tip)}</p>`
        + (g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}">${g.pts === undefined ? '時間到' : g.pts ? g.pts + ' 分' : '脫靶'}</b>` : '') + '</div>'
        + (sh.msg ? `<p class="say me">${esc(sh.msg)}</p>` : '')
        + `<div class="acts">${sh.done ? '' : `<button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>搭箭（空白鍵）</button>`}<button class="btn ghost" type="button" data-act="close">${sh.done ? '好' : '收弓'}</button></div>`;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameDraw({ k: 'nsa_shot', idle: 1, D: nsaShStage(), w: NSA_SH.w, ph: NSA_SH.ph, aim: NSA_SH.aim0 }, 0); });
      return { title: o.title, cls: 'wide gy2-trial' + (g ? ' playing' : ''), body };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); }
      if ((code === 'Space' || code === 'Enter') && !NSA_SH.done) { this.on.go.call(this); renderPanel(); return true; }
      return false;
    },
    on: {
      go() {
        if (MGAME || NSA_SH.done || NSA_SH.hits.length >= NSA_SH.n) return;
        const f = nsaF('shot'); if (Array.isArray(f) && f.length) return void nsaShArrow(f.shift(), 0);
        NSA_SH.msg = '';
        const g = mgameStart('nsa_shot', profLv('gong'), () => { if (PANEL !== this) return; const y = g.pts === undefined ? null : nsaShotY(g.D, g.aim, g.rel, g.w, g.ph); nsaShArrow(g.pts || 0, y && y[0] - y[1]); renderPanel(); });
      }
    } });
  // 面板關了還沒射完：剩下的算脫靶（不能關了重來）
  const P0 = PANEL; P0.onClose = () => { while (NSA_SH && NSA_SH.hits.length < NSA_SH.n && !NSA_SH.done) nsaShArrow(0, null); };
}
function nsaShArrow(pts, dy) {
  const sh = NSA_SH; sh.hits.push([pts, dy]); gainProf('gong', 1);
  if (sh.hits.length < sh.n) { nsaShNew(); return; }
  sh.done = 1; passTime(10, {}); sh.msg = sh.fin(sh.hits.map(h => h[0])) || ''; UI.refresh();
}
{ const C0 = closePanel; closePanel = function () { const p = PANEL; C0.apply(this, arguments); if (p && p.nsaSh && p.onClose) p.onClose(); }; }

/* 射日祭 */
const NSA_SR = { from: 400, every: 40, max: 8, rep: 4, gifts: [['nsa_suncake', 2, '兩個日餅'], ['gy2_arrow', 3, '三支白羽箭'], ['nsa_papersun', 1, '一個紙日'], ['gold', 15, '15 兩'], ['gy2_whistle', 1, '一支鳴鏑']] };
const nsaSr = () => { const s = nsaS(); if (!s.sr || s.sr.y !== nsaYear()) s.sr = { y: nsaYear(), n: 0, hit: 0, bow: 0 }; return s.sr; };
const nsaSrDown = () => (flIs('nsa_sheri') ? clamp(Math.floor((nsaMin() - NSA_SR.from) / NSA_SR.every) + 1, 0, NSA_SR.max) : 0);
function nsaSrShoot() {
  const r = nsaSr(); if (!flOn('nsa_sheri')) { this.line = '「祭過了，明年請早。」'; return; }
  if (r.n) { this.line = r.hit >= 3 ? '「三箭全中的，去摸巨弓吧。」' : '「一人三箭，射過了。」'; return; }
  r.n = 1; this.line = '「三箭。風是崖上的風，紙日自己會晃——射中一箭抽一支籤。」';
  setTimeout(() => nsaShoot({ title: '射日祭<small>觀日台・三箭射紙日</small>', note: '紙日掛在崖邊，被風吹得上下晃，風比箭場大。中紅心 10、黃圈 6、外圈 3；中一箭抽一支籤，三箭全中可以摸巨弓。', n: 3, stage: NSA_SR_ST, done: nsaSrDone }), 0);
}
function nsaSrDone(pts) {
  const r = nsaSr(), hit = pts.filter(p => p > 0).length; r.hit = hit; const got = [];
  for (let i = 0; i < hit; i++) { const g = NSA_SR.gifts[Math.floor(wr('nsa:srgift', day() * 7 + i, nsaYear()) * NSA_SR.gifts.length)]; if (g[0] === 'gold') P.gold += g[1]; else addItem(g[0], g[1]); got.push(g[2]); }
  const msg = hit ? `中了 ${hit} 箭，抽了 ${hit} 支籤：${got.join('、')}。` + (hit >= 3 ? '主祭點頭：「三箭全中。去吧，巨弓讓你摸一下。」' : '') : '三箭都沒中。紙日在風裡晃，像在笑。';
  log('【射日祭】' + msg, hit ? 'good' : 'sys'); return msg;
}
{ const B = ODEF[O.GY2_BIGBOW], U0 = B.use, H0 = B.hint;
  B.use = function (x, y, k) {
    const r = S.nsa && S.nsa.sr; if (!(r && r.y === nsaYear() && r.hit >= 3 && !r.bow)) return U0.call(this, x, y, k);
    r.bow = 1; facRep('tiangong', NSA_SR.rep, '射日祭三箭全中，摸了巨弓'); loreAdd('c_nsa_bow', '射日祭');
    UI.info('巨弓', '你把手放在弓背上。漆是冷的，底下的木頭卻是溫的，像有什麼在裡面慢慢地跳。\n主祭在你背後說：「羿射九日，這張弓就是照他那一張做的。摸過的人，手會穩一輩子。」');
  };
  B.hint = function (k, x, y) { const r = S.nsa && S.nsa.sr; return r && r.y === nsaYear() && r.hit >= 3 && !r.bow ? { how: '撞上去', act: '摸巨弓', t: '', st: '三箭全中', off: false } : H0.call(this, k, x, y); };
}
Object.assign(ODEF[O.NSA_PSUN], {
  use(x, y, k) { UI.info('紙日', (OVAR[k] ? '紙日被射了下來，竹骨折了，掛在架子上晃。' : '竹骨糊金紙的紙日，碗口大，正中一點紅。') + (flIs('nsa_sheri') ? `\n\n（射下了 ${nsaSrDown()}／${NSA_SR.max}。射日宗留最後一個。外人找主祭射三箭。）` : '\n\n（射日祭留下的最後一個紙日。）')); },
  hint() { return { how: '撞上去', act: '看紙日', t: '', st: flIs('nsa_sheri') ? `射下 ${nsaSrDown()}／${NSA_SR.max}` : '', off: false }; }
});

/* 月射：每季第 15 日 14:00–18:00，甘淵箭場 */
const NSA_YS = { hours: [840, 1080], judge: [57, 50], board: [60, 50], prize: [[30, 'gy2_arrow', 5], [15, 'gy2_arrow', 3], [8, null, 0]], title: 3, rep: 2 };
const NSA_YS_RIV = [['nsa_ys0', '射日宗的大弟子', '#f0e8d0', .8], ['nsa_ys1', '弓戶村的獵戶', '#8a6a44', .55], ['nsa_ys2', '路過的遊俠', '#4a5a6a', .5], ['nsa_ys3', '射日宗的小弟子', '#e8dcc0', .4]];
const nsaYsDay = (t) => { const d = flDoy(t) % SHL_DATA.TIME.SEASON_DAYS; return d === 14; };
const nsaYsNo = (t) => Math.floor(flDoy(t) / SHL_DATA.TIME.SEASON_DAYS) + flYear(t) * 4;   // 第幾回（每季一回）
const nsaYsOn = () => !!S && nsaYsDay(S.t) && nsaMin() >= NSA_YS.hours[0] && nsaMin() < NSA_YS.hours[1];
const nsaYs = () => { const s = nsaS(); if (!s.ys) s.ys = { n: -1, sc: null, win: 0, last: -9, title: 0, got: -1 }; return s.ys; };
// 對手的分數：每回照世界骰子定（近、中、遠各一箭 ×1、×2、×3）
function nsaYsRiv(i, n) { const sk = NSA_YS_RIV[i][3]; return [1, 2, 3].reduce((a, m, j) => { const v = wr('nsa:ys', n * 8 + i, j); const p = v < sk * .35 ? 10 : v < sk * .8 ? 6 : v < .9 ? 3 : 0; return a + p * m; }, 0); }
function nsaYsBoard(n) {
  const y = nsaYs(), rows = NSA_YS_RIV.map(([, nm], i) => ({ n: nm, s: nsaYsRiv(i, n), me: 0 }));
  if (y.n === n && y.sc !== null) rows.push({ n: '你', s: y.sc, me: 1 });
  return rows.sort((a, b) => b.s - a.s || b.me - a.me);   // 同分算你贏（滿分就是魁首）
}
const nsaYsBoardTxt = (n) => nsaYsBoard(n).map((r, i) => `${i + 1}. ${r.n}　${r.s} 分`).join('\n');
function nsaYsShoot() {
  const y = nsaYs(), n = nsaYsNo(S.t);
  if (!nsaYsOn()) { this.line = '「月射是每季十五的下午。」'; return; }
  if (y.n === n) { this.line = '「你射過了。名次看板子。」'; return; }
  y.n = n; y.sc = null; this.line = '「近、中、遠各一箭。近的算一倍、中的兩倍、遠的三倍。」';
  setTimeout(() => nsaShoot({ title: '月射<small>甘淵箭場・近中遠各一箭</small>', note: '近靶 ×1、中靶 ×2、遠靶 ×3（遠靶會晃）。跟四個射手比總分，前三名有賞。', n: 3, stage: NSA_YS_ST, done: nsaYsDone }), 0);
}
function nsaYsDone(pts) {
  const y = nsaYs(), n = nsaYsNo(S.t); y.sc = pts.reduce((a, p, i) => a + p * NSA_YS_ST[i].mul, 0);
  const rank = nsaYsBoard(n).findIndex(r => r.me) + 1; let msg = `你射了 ${y.sc} 分，排第 ${rank}。`;
  if (rank <= 3) { const [g, it, c] = NSA_YS.prize[rank - 1]; P.gold += g; if (it) addItem(it, c); msg += `得了 ${g} 兩${it ? `、${ITEMS[it].n} ${c} 支` : ''}。`; facRep('tiangong', rank === 1 ? NSA_YS.rep : 1, '月射'); }
  if (rank === 1 && y.sc > 0) { y.win = y.last === n - 1 ? y.win + 1 : 1; y.last = n; if (y.win >= NSA_YS.title && !y.title) { y.title = 1; loreAdd('c_nsa_ys', '月射'); msg += '連三回第一！箭師把一塊刻著「月射魁首」的木牌掛在你名下。'; } else if (y.win > 1) msg += `連 ${y.win} 回第一。`; }
  else y.win = 0;
  log('【月射】' + msg, rank <= 3 ? 'good' : 'sys'); return msg + '\n\n' + nsaYsBoardTxt(n);
}
// 月射的人與看板：當天下午才在（不算節，不進「各地的節」）
for (const [id, n, cloth] of NSA_YS_RIV) DEF[id] = { id, n, role: '月射的射手', job: 'soldier', temper: 'quiet', lvl: 6, per: 4, look: flL({ head: 'topknot', hair: '#2a2420', skin: 1, body: 'tunic', cloth, pants: '#5a4a3a', hand: 'bow' }), pos: [58 + NSA_YS_RIV.findIndex(r => r[0] === id), 55], sched: [[0, 58 + NSA_YS_RIV.findIndex(r => r[0] === id), 55, 0]], lines: ['「（瞇著眼看風旗）」', '「這一季我非拿第一不可。」'], brave: 1, nsaYs: 1 };
DEF.nsa_ysj = { id: 'nsa_ysj', n: '月射的判官', role: '射日宗・箭場', job: 'soldier', temper: 'frank', lvl: 6, per: 4, look: flL({ head: 'beard', hair: '#8a847a', skin: 1, body: 'robe', cloth: '#e8dcc0', trim: '#d9b45a', pants: '#5a4a3a' }), pos: NSA_YS.judge, sched: [[0, NSA_YS.judge[0], NSA_YS.judge[1], 0]], lines: ['「月射，每季十五。誰都能射。」', '「連三回第一的，叫月射魁首。」'], nsaYs: 1 };
for (const id of [...NSA_YS_RIV.map(r => r[0]), 'nsa_ysj']) AFF_GIFT[id] = GIFT_JOB.soldier || GIFT_JOB.drifter;
function nsaYsSync() {
  const on = mapId() === 'ganyuan' && nsaYsOn();
  for (const id of [...NSA_YS_RIV.map(r => r[0]), 'nsa_ysj']) {
    const e = S.ents.find(x => x.def === id);
    if (on && !e) { const m = mkNpc(DEF[id]); placeNear(m, DEF[id].pos[0], DEF[id].pos[1]); S.ents.push(m); }
    else if (e && !on && !(PANEL && PANEL.e === e) && !(HEAD && HEAD.e === e)) S.ents.splice(S.ents.indexOf(e), 1);
  }
  nsaDeco('ys', on ? [[NSA_YS.board[0], NSA_YS.board[1], O.NSA_YSBOARD]] : null);
}
Object.assign(ODEF[O.NSA_YSBOARD], { use() { UI.info('月射的分數板', '木板上用炭寫著這一回的分數：\n\n' + nsaYsBoardTxt(nsaYsNo(S.t))); }, hint() { return { how: '撞上去', act: '看分數', t: '', st: '', off: false }; } });

/* ---------- 每格畫面：月射的人、紙日、火盆的光、節後留下的東西 ---------- */
function nsaFestSync() {
  if (!S || !P) return;
  nsaYsSync();
  if (mapId() !== 'yanzhou' && LIGHTS.some(L => L.nsa === 'zhl')) nsaZhLights();
  const m = mapId(), after = (id) => { const d = flDoy(S.t) - flStart(FLX[id]) - (FLX[id].night && nsaMin() < FLX[id].hours[1] ? 1 : 0); return flYear(S.t) === nsaYear() && d >= 0 && d <= NSA_ZH.keep && !flIs(id); };
  // 節後三天：喜宴的紅燈還掛著；點著的火盆還燒；最後一個紙日還在（S.nsa.zh 開檔時是 {}，沒有 lit：沒參加過祝火節的人節後三天在炎州會每格丟錯）
  nsaDeco('hjafter', m === 'qingqiu' && after('nsa_huj') ? [[88, 31, O.NSA_HJLAN, 1, 1.6], [92, 31, O.NSA_HJLAN, 1, 1.6]] : null);
  const z = S.nsa && S.nsa.zh;
  nsaDeco('zhafter', m === 'yanzhou' && after('nsa_zhuhuo') && z && z.lit && z.lit.length ? NSA_ZH_BRAZ.filter(([x, y]) => z.lit.some(k => Math.abs((k % MW) - x) <= 1 && Math.abs(((k / MW) | 0) - y) <= 1)).map(([x, y]) => [x, y, O.NSA_ZBRAZ, 1, 3]) : null);
  nsaDeco('srafter', m === 'ganyuan' && after('nsa_sheri') ? [[83, 13, O.NSA_PSUN, 0]] : null);
  if (m === 'ganyuan' && flIs('nsa_sheri')) { const n = nsaSrDown(); nsaSunKs().forEach((k, i) => { OVAR[k] = i < n ? 1 : 0; }); }
  if (m === 'yanzhou' && z && z.y === nsaYear() && flIs('nsa_zhuhuo')) { for (const k of z.lit) if (OB[k] === O.NSA_ZBRAZ && OVAR[k] !== 1) { OVAR[k] = 1; nsaZhLights(); } }
}
{ const fs0 = festSync; festSync = function () { fs0(); nsaFestSync(); }; }

/* ---------- 跟人：輪盤 ---------- */
Object.assign(HB, { nsa_hjdrink: ['nsa_candy', '喝喜酒'], nsa_zhtorch: ['nsa_torch', '接火把'], nsa_srshoot: ['gy2_arrow', '射紙日'], nsa_ysshoot: ['gy2_arrow', '月射'], nsa_ysboard: ['ui_rumor', '名次'] });
WK_TALK.push((e) => {
  const d = e.def, o = [];
  if (d === 'nsa_hjpo') { const h = nsaHj(); o.push({ act: 'nsa_hjdrink', label: '喝一杯喜酒', extra: h.st === 'feast' ? '狐的祝福・一年' : h.st === 'done' ? '喝過了' : '要一路跟隊來', dis: h.st !== 'feast' }); }
  if (d === 'yzu_sihuo' && flIs('nsa_zhuhuo')) o.push({ act: 'nsa_zhtorch', label: '接火把', extra: nsaZhRelay() ? `傳火・點了 ${nsaZh().lit.length}／${NSA_ZH_BRAZ.length}` : nsaZhDark() ? '熄火的時辰' : '18:30 起', dis: !nsaZhRelay() });
  if (d === 'nsa_srhost') { const r = nsaSr(); o.push({ act: 'nsa_srshoot', label: '射三箭', extra: r.n ? '射過了' : '一年一次・中一箭抽一籤', dis: !!r.n || !flOn('nsa_sheri') }); }
  if (d === 'nsa_ysj') { const y = nsaYs(), n = nsaYsNo(S.t); o.push({ act: 'nsa_ysshoot', label: '報名月射', extra: y.n === n ? '射過了' : '近中遠各一箭', dis: y.n === n }, { act: 'nsa_ysboard', label: '看名次', extra: y.title ? '你是月射魁首' : y.win ? `連 ${y.win} 回第一` : '' }); }
  return o;
});
Object.assign(WK_ON, {
  nsa_hjdrink() { nsaHjDrink.call(this); }, nsa_zhtorch() { nsaZhTorch('從司火手裡'); this.line = '司火把火把遞給你：「火不能落地。一盆一盆傳下去。」'; },
  nsa_srshoot() { nsaSrShoot.call(this); }, nsa_ysshoot() { nsaYsShoot.call(this); }, nsa_ysboard() { this.line = '「這一回的名次：\n' + nsaYsBoardTxt(nsaYsNo(S.t)) + '」'; }
});
// 狀態列：戴著狐面、跟隊、火把
{ const ST0 = stirTags; stirTags = function () {
  let r = ST0(); if (!S || !S.nsa) return r;
  const s = S.nsa;
  if (s.mask && countItem('nsa_mask')) r += `<span class="stirl" style="color:#ff9a8a" data-tip="狐嫁女那一夜戴著狐面，才跟得進迎親的隊伍。隊伍回頭時別動、別超前、別撞到狐、別落後太遠。">戴著狐面${s.hj && s.hj.st === 'on' && s.hj.y === nsaYear() ? '・跟隊中' : ''}</span>`;
  if (mapId() === 'yanzhou' && s.zh && s.zh.y === nsaYear() && countItem('nsa_torch')) { const m = Math.max(0, s.zh.tu - S.t); r += `<span class="stirl" style="color:${m ? '#ffb04a' : '#9a8a80'}" data-tip="祝火節的火把：碰火盆就點著。火把會燒完，起灰時燒得快；到司火那裡、長明火或點著的火盆續火。">${m ? `火把 ${m} 分` : '火把熄了'}</span>`; }
  return r;
}; }

/* ---------- 見聞、說明 ---------- */
Object.assign(SHL_LORE.CODEX, {
  c_nsa_huj: { cat: '異象', title: '狐嫁女', text: '夏天第七夜，青丘的狐嫁女兒。紅燈一串從林子裡出來，抬著轎、吹著嗩吶，繞過堂庭村，到林間空地擺宴。村裡的人那一夜關門不出，膽大的戴上狐面跟在隊尾——跟到底的，喝一杯喜酒，林子就當他是自家人。' },
  c_nsa_zhuhuo: { cat: '勢力', title: '祝火節', text: '冬天第十五日，炎州熄一次火。半小時裡天地只剩岩漿的紅，說是讓祝融看清楚誰還記得他。然後司火從長明火上接火，一盆一盆傳到村子裡。' },
  c_nsa_bow: { cat: '勢力', title: '射日祭的巨弓', text: '「羿焉彃日？烏焉解羽？」射日宗每年夏天十五射紙日，射八留一。三箭全中的外人可以摸供著的巨弓——弓背的漆是冷的，木頭是溫的。' },
  c_nsa_ys: { cat: '人物', title: '月射魁首', text: '甘淵箭場每季十五比一回月射。連三回第一，箭師在箭場的木牌上刻你的名字：月射魁首。' }
});
FL_HELP2.push(
  ['狐嫁女', '青丘狐火林，夏 7 日夜 20:30 起。戴狐面跟在迎親隊尾，回頭時別動；跟到空地喝喜酒，一年青丘九折'],
  ['祝火節', `炎州，冬 15 日 18:30–22 時。接司火的火把、撞火盆點火；每盆 ${NSA_ZH.gold} 兩，${NSA_ZH.deal} 盆以上一年九折`],
  ['射日祭', '甘淵觀日台，夏 15 日 06–15 時。找主祭射三箭，中一箭抽一籤；全中可摸巨弓']);
