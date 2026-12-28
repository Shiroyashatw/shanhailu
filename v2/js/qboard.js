'use strict';
/* 第 43 批 3A 委託榜整合：一個面板、五種類型、一個上限（說明 docs/specs/batch43/b43_3A.md；給第二波的介面 api_3A.md）。
 * 十一塊榜一份登記表 QB_BOARD（鍵沿用 yuanxing.js YX_B 的代號：存檔的 S.yx、接了的地城委託 q.bd 都照舊）；撞任何一塊都開 boardPanel()（panel_quest.js → qbPanel）。
 * 五種類型 QB_TYPE；現成的每一種委託由 qbTypeOf 歸類。面板上一列＝一個「列」物件：quest.js 的委託、yuanxing.js 的地城委託、第二波 qbGenAdd 貼的委託、qbRowAdd 加的列。
 * 一個上限：手上的委託不分類型（懸賞不算）共用 questMax（沒有人緣系統的鎮 3 張）。交付：討伐、收購、地城任何一塊榜都收（quest.js questReady），送貨照舊送到指定那塊。
 * 存檔 S.qb = { d { 榜: 這塊榜的第二波委託是哪天貼的 } }；第二波貼的委託在 S.quests（town 'qb'、bd 哪塊榜）。 */

/* ---------- 十一塊榜 ---------- */
const QB = { fixMax: 3, early: 7 };   // 沒有人緣系統的鎮手上幾張；開局前幾天灰窯不貼凶險的
// [鎮名, 大區（yuanxing.js YX_R 的鍵；黑水渡是海內，沒有自己的地城）, 一塊榜最多貼幾張]
const QB_META = { yx_hy: ['灰窯鎮', 'xs', 6], yx_dy: ['渡陰關', 'xs', 6], yx_zx: ['鎮西城', 'xs', 6], yx_zb: ['鎮北城', 'bs', 6], yx_zd: ['鎮東城', 'ds', 6],
  yx_zn: ['鎮南城', 'ns', 6], yx_qq: ['青丘鎮', 'ns', 5], yx_kl: ['破曉前線', 'kl', 5], yx_hs: ['黑水渡', 'hn', 5], yx_qg: ['奇肱國', 'hw', 5], yx_ss: ['三身國', 'hw', 5] };
const QB_AT = { yx_hy: [81, 19], yx_dy: [23, 49] };   // 灰窯、渡陰關用現成的委託榜（world.js、map_guandao.js）
const QB_BOARD = {};
for (const b in QB_META) { const Y = YX_B[b], [n, region, cap] = QB_META[b], xy = QB_AT[b] || [Y.x, Y.y];
  QB_BOARD[b] = { m: Y.m, x: xy[0], y: xy[1], n, region, town: Y.town || null, fac: Y.fac || null, big: cap === 6 && !QB_AT[b], cap }; }
const qbAt = () => { const m = mapId(); return Object.keys(QB_BOARD).find(b => QB_BOARD[b].m === m) || null; };
const qbOfTown = (t) => Object.keys(QB_BOARD).find(b => QB_BOARD[b].town === t) || null;
const qbBoardOfQ = (q) => (QB_BOARD[q.bd] ? q.bd : qbOfTown(qTown(q)));
const qbTo = (q) => (QB_BOARD[q.to] ? q.to : qbOfTown(q.to));
// 辦成了指回哪塊榜：最近的一塊（哪一塊都收）。最近的就是發榜那塊（灰窯、渡陰）回 null，照 track.js 原本的指法（指到門口那塊榜）
function qbNear(q) {
  if (q.kind === 'deliver' || q.fq || q.town === 'poxiao') return null;
  let best = null, bh = Infinity;
  for (const b in QB_BOARD) { const B = QB_BOARD[b], r = B.m === mapId() ? { hours: 0 } : wmRoute(mapId(), B.m); if (r && r.hours < bh) { bh = r.hours; best = b; } }
  if (!best || Q_BOARD[QB_BOARD[best].town] && QB_BOARD[best].town === qTown(q)) return null;
  const B = QB_BOARD[best]; return { m: B.m, x: B.x, y: B.y, n: '委託榜（' + B.n + '）' };
}

/* ---------- 五種類型 ---------- */
const QB_TYPE = { kill: '討伐', bounty: '懸賞', collect: '收購', deliver: '送貨', dun: '地城' };
const QB_TABS = ['all'].concat(Object.keys(QB_TYPE));
// 地城・清：舊的固定清理（古窯清理、祭窟巫祝）。動態地點的清剿（dyn.js，有 site）是打一窩，算討伐
const qbDunOf = (q) => (q.yx ? q.dun : q.kind === 'clear' && q.fixed ? (TP_DUN[q.dun] ? q.dun : 'guyao') : null);
function qbTypeOf(q) {
  if (q.qbType) return q.qbType;   // 第二波自己標的
  if (q.yx || qbDunOf(q)) return 'dun';
  return q.kind === 'collect' || q.kind === 'deliver' || q.kind === 'bounty' ? q.kind : 'kill';   // kill、clear、pxkill、tide、鎮西的固定懸賞（瘴蟾 ×3 這種打幾隻的）
}

/* ---------- 一個上限 ---------- */
const qbHeld = () => S.quests.filter(q => (q.status === 'active' || q.status === 'done') && !q.giver && !q.fq && q.kind !== 'tide' && q.town !== 'poxiao' && qbTypeOf(q) !== 'bounty');
const qbMax = (bid) => { const B = QB_BOARD[bid]; return B && B.town ? questMax(B.town) : QB.fixMax; };
const qbFullWhy = (bid) => { const n = qbHeld().length, m = qbMax(bid); return n >= m ? `手上已滿 ${n}／${m}` : ''; };
{ const T0 = questTake; questTake = function (q, giver) {
  if (!giver && q && q.status === 'open') { const w = qbFullWhy(qbAt() || qbBoardOfQ(q)); if (w) { log(w + '。', 'bad'); return; } }
  return T0.apply(this, arguments);
}; }
// 交付加誰的人緣：發的那塊榜（沒有人緣系統的鎮加那一區勢力的聲望）
function qbRepAdd(q) { const B = QB_BOARD[qbBoardOfQ(q)]; if (B && !B.town && B.fac) return fqRepAdd(B.fac, FV.QUEST, '交委託'); favorAdd(FV.QUEST, 'quest', B ? B.town : undefined); }
const qbRepIc = (bid) => { const B = QB_BOARD[bid]; return B && !B.town && B.fac ? huIco('flag') : qbIco('heart'); };
const qbRepN = (bid) => { const B = QB_BOARD[bid]; return !B ? '人緣' : B.town ? `${townName(B.town)}人緣` : `${fqName(B.fac)}聲望`; };

/* ---------- 第二波：往榜上貼委託、加列 ---------- */
const QB_GEN = [], QB_ROWS = [];
function qbGenAdd(fn) { QB_GEN.push(fn); }   // fn(榜, 今天) → [委託…]：每塊榜每天清晨換（第一次看這塊榜時貼）
function qbRowAdd(fn) { QB_ROWS.push(fn); }  // fn(榜) → [列…]：不用接、另有按鈕的列（懸賞）、置頂的列
const qbS = () => S.qb || (S.qb = { d: {} });
const qbOpenQ = (bid) => S.quests.filter(q => q.status === 'open' && !q.giver && qbBoardOfQ(q) === bid);
// 地城委託這塊榜貼幾張：1–2 張，總數不超過這塊榜的上限
// 昨天貼的第二波（town 'qb'）等一下就換掉，不算
const qbDunN = (bid) => clamp(qbCap(bid) - qbOpenQ(bid).filter(q => q.town !== 'qb').length, 0, YX.per);
// 這塊榜今天最多貼幾張：市況冷清少兩張、鼎盛多兩張（quest3.js xqbAdj；委託帶 x 的是另外加的：連環、高階）
const qbCap = (bid) => QB_BOARD[bid].cap + xqbAdj(QB_BOARD[bid].town);
function qbGen(bid) {
  const X = qbS(), d = yxDay(); if (X.d[bid] === d) return; X.d[bid] = d;
  S.quests = S.quests.filter(q => !(q.town === 'qb' && q.bd === bid && q.status === 'open'));
  let room = qbCap(bid) - qbOpenQ(bid).length - yxOpen(bid).length;
  for (const fn of QB_GEN) for (const q of fn(bid, day()) || []) {
    if (!q.x && room-- <= 0) continue;
    S.quests.push(Object.assign({ prog: 0, fixed: false }, QB_BOARD[bid].town ? {} : { fm: 1 }, q, { id: 'qb' + (++S.uid), town: 'qb', bd: bid, status: 'open' }));
  }
}
// 每天清晨：第二波的委託逾期照 quest.js 的規矩撕（quest.js 的換日只看有人緣的鎮）
function qbDaily() {
  if (!S || !S.quests) return; const d = day();
  S.quests = S.quests.filter(q => {
    if (q.town !== 'qb' || q.status === 'open') return true;
    if (q.status === 'claimed') return false;
    if (q.status === 'active' && q.due && d > q.due) { log('委託「' + q.title + '」逾期' + (q.kind === 'deliver' ? '，押金沒收。' : '，已被撕榜。'), 'bad'); if (q.kind === 'deliver') takeItems('parcel', 1); xqbLose(q, XQB.late); return false; }
    return true;
  });
}
{ const D0 = dawn; dawn = function () { D0.apply(this, arguments); if (S && !S.over) qbDaily(); }; }
// 右欄滑上去：第二波的委託寫哪塊榜發的、送到哪塊榜（hud2.js 只認 quest.js 的鎮）
{ const T0 = TIPS.qh; TIPS.qh = (id) => {
  const r = T0(id), q = r && S.quests.find(x => String(x.id) === id); if (!q || q.town !== 'qb' || !r.rows) return r;
  r.rows[0][1] = '委託榜・' + QB_BOARD[q.bd].n; r.rows[1][1] = q.kind === 'deliver' ? `送到${QB_BOARD[qbTo(q)].n}的委託榜` : q.where || '—'; return r;
}; }
// 送貨送到另一塊榜（q.to 是榜的代號）：指路指到那塊榜
{ const G0 = gdQuestGo; gdQuestGo = function (q) { const B = q && q.kind === 'deliver' && QB_BOARD[q.to]; return B ? { m: B.m, x: B.x, y: B.y, n: '委託榜・' + B.n } : G0(q); }; }

/* ---------- 圖示：類型 16×16、格子 12×12（畫法照 hud2.js） ---------- */
const QB_PAL = Object.assign({}, HU_PAL, { p: '#efe3bf', v: '#8fd07f', a: '#6a7480', d: '#3d4652' });
const QB_ART = {
  all: ['................', '.oooooooooooooo.', '.okkkkkkkkkkkko.', '.okppppkpppppko.', '.okpaapkpaaapko.', '.okppppkpppppko.', '.okpaapkpppppko.', '.okppppkkkkkkko.', '.okkkkkkpppppko.', '.okppppkpaaapko.', '.okpaapkpppppko.', '.okppppkpppppko.', '.okkkkkkkkkkkko.', '.oooooooooooooo.', '...ok......ko...', '...oo......oo...'],
  bounty: ['................', '..oooooooooooo..', '..oppppppppppo..', '..opppddddpppo..', '..oppddddddppo..', '..oppddddddppo..', '..opppddddpppo..', '..oppppddppppo..', '..opddddddddpo..', '..opddddddddpo..', '..oppppppppppo..', '..opRRRRRRRRpo..', '..oppppppppppo..', '..opaaapaaaapo..', '..oooooooooooo..', '................'],
  collect: ['.......oo.......', '......ohho......', '.oooooohhoooooo.', '.ohhhhhhhhhhhho.', '.oooooohhoooooo.', '..o...ohho...o..', '.o.o..ohho..o.o.', 'o...o.ohho.o...o', 'ooooo.ohho.ooooo', '.ohho.ohho.ohho.', '..oo..ohho..oo..', '......ohho......', '....oohhhhoo....', '...ohhhhhhhho...', '...oooooooooo...', '................'],
  deliver: ['................', '................', '..oooooooooooo..', '..oKKKKwwKKKKo..', '..oKKKKwwKKKKo..', '..oooooooooooo..', '..okkkkwwkkkko..', '..okkkkwwkkkko..', '..owwwwwwwwwwo..', '..okkkkwwkkkko..', '..okkkkwwkkkko..', '..okkkkwwkkkko..', '..okkkkwwkkkko..', '..oooooooooooo..', '................', '................'],
  dun: ['................', '................', '...........yy...', 'ooooo......yy...', 'ommmo....yyyyyy.', 'oMMMooooo.yyyy..', 'oMMMMmmmo..yy...', 'oMMMMMMMooooo...', 'oMMMMMMMMmmmo...', 'oMMMMMMMMMMMoooo', 'oMMMMMMMMMMMMmmo', 'oMMMMMMMMMMMMMMo', 'oooooooooooooooo', '................', '................', '................'],
  // 格子：去哪、路程、期限、酬勞、押金、進度、人緣、打烊
  pin: ['....oooo....', '...orrrro...', '..orrwrrro..', '..orwwrrro..', '..orrrrrro..', '...orrrro...', '....orro....', '....orro....', '.....oo.....', '.....oo.....', '...oooooo...', '............'],
  road: ['.......oo...', '......oKKo..', '......oKKo..', '.......oo...', '..oo........', '.oKKo.......', '.oKKo...oo..', '..oo...oKKo.', '.......oKKo.', '..oo....oo..', '.oKKo.......', '..oo........'],
  due: ['.oooooooooo.', '..okkkkkko..', '..oyyyyyyo..', '...oyyyyo...', '....oyyo....', '.....oo.....', '.....oo.....', '....o.yo....', '...o.yyyo...', '..oyyyyyyo..', '..okkkkkko..', '.oooooooooo.'],
  pay: ['............', '...oooooo...', '..ohyyyyho..', '.ohyyyyyyho.', '.oyyyooyyyo.', '.oyyo..oyyo.', '.oyyo..oyyo.', '.oyyyooyyyo.', '.ohyyyyyyYo.', '..oYyyyyYo..', '...oooooo...', '............'],
  dep: ['............', '............', '............', 'oo........oo', 'owo......owo', 'owwoooooowwo', '.owwwmmwwwo.', '.owmmmmmmwo.', '..ommmmmmo..', '...oooooo...', '............', '............'],
  prog: ['............', '..........oo', '.........ovo', '........ovo.', '.oo....ovo..', '.ovo..ovo...', '..ovoovo....', '...ovvo.....', '....oo......', '............', '............', '............'],
  chain: ['............', '.oooooo.....', 'oyyyyyyo....', 'oyooooyo....', 'oyo..oyoooo.', 'oyoooMyMMMMo', 'oyyyyMyoooMo', '.ooooMo..oMo', '....oMooooMo', '....oMMMMMMo', '.....oooooo.', '............'],
  heart: ['............', '.ooo...ooo..', 'orrro.orrro.', 'orwrrorrrro.', 'orrrrrrrrro.', '.orrrrrrro..', '..orrrrro...', '...orrro....', '....oro.....', '.....o......', '............', '............'],
  lock: ['............', '....oooo....', '...oMooMo...', '...oM..Mo...', '...oM..Mo...', '..oooooooo..', '..ohhhhhho..', '..ohhoohho..', '..ohhoohho..', '..ohhhhhho..', '..oooooooo..', '............']
};
const QB_URL = {};
// 討伐：兩把交叉的刀（逐點畫：先描一圈外框，再上色）
function qbKill(g) {
  const pts = [];
  for (let i = 0; i < 8; i++) { pts.push([2 + i, 1 + i, '#e8eef2'], [13 - i, 1 + i, '#c3c7d4']); }
  for (let i = 0; i < 3; i++) { pts.push([10 + i, 9 + i, '#8a5c34'], [5 - i, 9 + i, '#8a5c34']); }
  pts.push([11, 8, '#d9b45a'], [9, 10, '#d9b45a'], [4, 8, '#d9b45a'], [6, 10, '#d9b45a'], [13, 12, '#f0a030'], [2, 12, '#f0a030']);
  for (const [x, y] of pts) R(g, OUT, x - 1, y - 1, 3, 3);
  for (const [x, y, c] of pts) R(g, c, x, y, 1, 1);
}
function qbIco(k) {
  if (QB_URL[k]) return QB_URL[k];
  const n = k === 'kill' ? 16 : QB_ART[k].length, [c, g] = mkc(n, n);
  if (k === 'kill') qbKill(g); else PX(g, QB_ART[k], QB_PAL, 0, 0);
  return (QB_URL[k] = c.toDataURL());
}

/* ---------- 列 ---------- */
// 列：{ key, type, sub 角標一字, ic 對象圖示, name 8 字內, risk 0–2／null, due, pay, why 由來一句, cells [{ ic|risk, t, n, tip, rep }], kb { id, hours }, btn, drop, held, ready, pin }
// btn／drop：{ label, act, dis, tip, go() → 新的選取鍵（可省） }
const qbCut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const qbDue = (n) => (n === null ? '長期' : n <= 0 ? '今天' : `${n} 天`);
const qbRisk = (id) => clamp(tpRisk(id) | 0, 0, 2);
// 路程：n 是連圖上走路一起估的總時數（fix51_ui.js wb51Road）；估不出來的只有路口之間的趕路
const qbRoad = (h, same, n) => (n ? `來回約 ${n} 小時` : `來回約 ${h} 小時，${same ? '同一張圖' : '圖上走路另算'}`);
const qbRoadCell = (h, same, n, more) => ({ ic: 'road', n: '路程', t: n ? `來回約 ${n} 小時` : `來回 ${h} 時起`, tip: qbRoad(h, same, n) + more });
const QB_RISK_TIP = '綠穩、黃吃力、紅凶險。行囊單照險度算傷藥。';
const qbClaimTip = (t) => (t === 'deliver' ? '' : '討伐、收購、地城：任何一塊委託榜都收。');
function qbYxName(o) { const n = yxDN(o.dun); return qbCut(o.kind === 'tan' ? `${n}・${o.N}層` : o.kind === 'qing' ? n : o.kind === 'qu' ? `${ITEMS[o.it].n}×${o.need}` : ITEMS[o.it].n, 8); }
const qbWhy = (s) => s.replace(/^[^：]*託的：/, '');   // 由來一句：「誰託的」放提示框
// 地城委託（yuanxing.js）：o 是榜上那張或接了的讀成的樣子，q 是接了的那張
function qbYxRow(o, q, bid) {
  const who = xqbWhoOf(q || o, bid), held = !!q, ready = held && yxReady(q), why = held ? '' : yxWhyNot(bid, o), D = TP_DUN[o.dun], due = held ? qbDue(questLeft(q)) : `${o.days} 天`;
  const env = [D.dark ? '暗' : '', D.cold ? '冷' : '', D.poison ? '有毒' : '', D.fog ? '有霧' : ''].filter(Boolean).join('、');
  return { key: held ? String(q.id) : o.k, type: 'dun', sub: YX_KN[o.kind], ic: yxIcon(o), name: qbYxName(o), risk: qbRisk(o.dun), due, pay: `${o.pay} 兩`, held, ready,
    who, why: qbWhy(yxWhy(o)), whyTip: who ? `${DEF[who].n}託的：${qbWhy(yxWhy(o))}` : yxWhy(o),
    cells: [{ ic: 'pin', n: '去哪', t: qbCut(D.n, 12), tip: `${D.n}（${yxMapN(o.dun)}）・${D.floors} 層${env ? '・' + env : ''}\n${yxGoal(o)}` },
      qbRoadCell(o.hrs, D.map === QB_BOARD[bid].m, wb51Road(bid, o.hrs, o, D.map), '\n在裡面的時候不算。'),
      { risk: qbRisk(o.dun), n: '險度', t: TP_RISK_N[qbRisk(o.dun)], tip: QB_RISK_TIP },
      { ic: 'due', n: '期限', t: due, tip: held ? `第 ${q.due} 日前交。過期撕榜。` : `接下後 ${o.days} 天內辦成、交付。過期撕榜。` },
      { ic: 'pay', n: '酬勞', t: `${o.pay} 兩`, rep: qbRepIc(bid), tip: `${o.pay} 兩・${qbRepN(bid)} +${YX.rep}（交在哪塊榜加哪裡的）` }]
      .concat(held && q.yx === 'qu' ? [{ ic: 'prog', n: '進度', t: `${Math.min(q.need, countItem(q.it))}／${q.need}`, tip: '交付時收走。' }] : []),
    kb: { id: o.dun, hours: o.hrs },
    btn: held ? { label: '交付', act: 'claim', dis: !ready || !boardOpen(), tip: !ready ? '還沒辦成。' : !boardOpen() ? `${hhmm(Q_HOURS[0])} 開榜。` : qbClaimTip('dun'), go: () => { yxClaim(q, bid); } }
      : { label: '接下', act: 'take', dis: !!why, tip: why ? why + '。' : `辦成了回任何一塊委託榜交。`, go: () => (yxTake(bid, o.k) ? null : String(S.quests[S.quests.length - 1].id)) },
    drop: held ? { label: '放棄', act: 'drop', tip: XQB_DROP, go: () => { yxDrop(q); } } : null };
}
// 名稱：類型圖示已經說了在做什麼，「獵殺」「收購」兩個字拿掉
const qbQName = (q) => qbCut(String(q.title).replace(/^(獵殺|收購|討伐)/, ''), 8);
// 收購的險度：採得到的算穩，要從獸身上割的照那種獸；都對不上回 null（不明）
function qbColRisk(it) { if (qrNode(it).length) return 0; const f = gdFoeOf(it); return f ? qrRisk(f) : null; }
// quest.js 的委託與第二波貼的（kill、collect、deliver、固定懸賞、固定清理、動態地點的清剿、獸潮、季節的囤貨）
function qbQRow(q, bid) {
  if (q.yx) return qbYxRow(yxO(q), q, bid);
  const t = qbTypeOf(q), dun = qbDunOf(q), held = q.status === 'active' || q.status === 'done', ready = held && questReady(q), open = boardOpen();
  const left = questLeft(q), due = q.status === 'done' ? '辦成' : qbDue(left), pay = questReward(q), m = questMult(q), rb = qbBoardOfQ(q) || bid;
  const risk = dun ? qbRisk(dun) : q.risk != null ? q.risk : q.kind === 'deliver' ? 0 : q.kind === 'kill' && FOE[q.enemy] ? qrRisk(q.enemy) : q.kind === 'collect' ? qbColRisk(q.item) : null, hrs = q.hrs || (dun ? yxHours(QB_BOARD[bid].m, dun) : null);
  const where = dun ? TP_DUN[dun].n : q.kind === 'deliver' ? QB_BOARD[qbTo(q)].n : q.kind === 'collect' && !q.where ? (gdWhere(gdQuestGo(q)) || { n: '' }).n : questWhere(q);
  const dueTip = q.fixed && !q.giver ? (q.status === 'open' ? `接下後 ${longDays(q)} 天內交付，逾期撕榜。` : '逾期撕榜。') : q.kind === 'deliver' ? '逾期押金沒收。' : '逾期撕榜。';
  const cells = [];
  if (where) cells.push({ ic: 'pin', n: '去哪', t: qbCut(where, 12), tip: where });
  if (hrs) { const m = dun ? TP_DUN[dun].map : q.gm; cells.push(qbRoadCell(hrs, m === QB_BOARD[bid].m, wb51Road(bid, hrs, dun ? { dun } : q, m), '')); }
  cells.push({ risk: risk != null ? risk : 3, n: '險度', t: TP_RISK_N[risk] || '不明', tip: QB_RISK_TIP });
  cells.push({ ic: 'due', n: '期限', t: due, tip: (q.due ? `第 ${q.due} 日前。` : '') + dueTip });
  cells.push({ ic: 'pay', n: '酬勞', t: `${pay} 兩`, rep: qbRepIc(rb), tip: `${pay} 兩・${qbRepN(rb)} +${FV.QUEST}${m !== 1 ? '・' + FV_STR.pay.replace('{m}', m) : ''}${q.kind === 'collect' ? '。贓物也收' : ''}` });
  if (q.deposit) cells.push({ ic: 'dep', n: '押金', t: `${q.deposit} 兩`, tip: `接下先付押金、拿包裹；送到${QB_BOARD[qbTo(q)].n}的委託榜交，押金一起退。逾期沒收。` });
  if (held && q.kind !== 'deliver') cells.push({ ic: 'prog', n: '進度', t: `${questHave(q)}／${q.need}`, tip: q.kind === 'collect' ? '交付時收走（乾淨的先扣）。' : '只算接下之後親手打倒的。' });
  if (q.ch !== undefined) cells.unshift({ img: q.ic || qIcon(q), n: QB_TYPE[t], t: qbQName(q), tip: '' });
  const full = !held && qbFullWhy(bid), poor = !held && q.deposit && P.gold < q.deposit;
  const takeTip = full ? full + '。' : !open ? `${hhmm(Q_HOURS[0])} 開榜。` : poor ? `押金 ${q.deposit} 兩，銀兩不夠。` : t === 'deliver' ? `先付押金 ${q.deposit} 兩、拿包裹。` : t === 'collect' ? '帶齊了回任何一塊委託榜交。' : '只算接下之後親手打倒的。辦成了回任何一塊委託榜交。';
  const claimTip = !ready ? (q.kind === 'deliver' ? `送到${QB_BOARD[qbTo(q)].n}的委託榜交。` : '還沒辦成。') : !open ? `${hhmm(Q_HOURS[0])} 開榜。` : qbClaimTip(t);
  if (q.opt) return xqbOptRow(q, bid);
  return { key: String(q.id), q, type: t, sub: dun ? '清' : q.hi ? '高' : '', ch: q.ch !== undefined, who: xqbWhoOf(q, bid), ic: q.ic || qIcon(q), name: q.ch !== undefined ? xqbName(q) : qbQName(q), risk, due, pay: `${pay} 兩`, held, ready, why: q.why || '', cells,
    kb: t === 'kill' || t === 'dun' ? { id: dun, hours: hrs || KB.mapH } : null,
    btn: held ? { label: '交付', act: 'claim', dis: !ready || !open, tip: claimTip, go: () => { questClaim(q); } }
      : { label: '接下', act: 'take', dis: !!full || !open || !!poor, tip: takeTip, go: () => { questTake(q); } },
    drop: held ? { label: '放棄', act: 'drop', tip: q.fixed ? '撕下放回榜上，進度從頭算。' + XQB_DROP : (q.deposit ? '押金不退。' : '') + XQB_DROP, go: () => { questDrop(q); } } : null };
}
// 這塊榜上的列：置頂的、手上的（哪塊榜發的都列，任何一塊都交得了）、這塊榜貼的、第二波加的
function qbRows(bid) {
  yxOffers(bid); qbGen(bid);
  const held = S.quests.filter(q => (q.status === 'active' || q.status === 'done') && !q.giver && !q.fq && q.town !== 'poxiao');
  let L = held.map(q => qbQRow(q, bid)).concat(qbOpenQ(bid).map(q => qbQRow(q, bid)), yxOpen(bid).map(o => qbYxRow(o, null, bid)));
  for (const fn of QB_ROWS) L = L.concat(fn(bid) || []);   // 第二波加的列（懸賞）排在委託後面；置頂、可交的照下面的排序往上
  return L.map((r, i) => [r, i]).sort((a, b) => (b[0].pin | 0) - (a[0].pin | 0) || (b[0].ready | 0) - (a[0].ready | 0) || (b[0].held | 0) - (a[0].held | 0) || a[1] - b[1]).map(x => x[0]);
}

/* ---------- 面板 ---------- */
const qbTip = (n, tip) => ` data-g="${GTIP.push([null, `<b>${n}</b>${tip ? '\n' + tip : ''}`]) - 1}"`;
function qbRowHTML(r, sel) {
  return `<button class="it qbr${sel ? ' sel' : ''}${r.held ? ' held' : ''}${r.ready ? ' rdy' : ''}${r.pin ? ' pin' : ''}" type="button" data-act="sel" data-arg="${esc(r.key)}">`
    + `<span class="qbti"><img src="${qbIco(r.type)}" alt="${QB_TYPE[r.type]}">${r.sub ? `<i>${r.sub}</i>` : ''}</span><img src="${r.ic}" alt=""><span class="nm">${r.ch ? `<img class="qbch" src="${qbIco('chain')}" alt="連環">` : ''}${esc(r.name)}</span>`
    + `<i class="qbrk${r.risk != null ? '' : ' no'}"${r.risk != null ? ` style="background:${YX_RC[r.risk]}"` : ''}></i><span class="q">${r.due}</span><span class="p">${r.pay}</span></button>`;
}
const qbBtnHTML = (b, cls) => (b ? `<button class="opt ${cls}${b.dis ? ' dim' : ''}" type="button" data-act="${b.act}" aria-disabled="${!!b.dis}"${qbTip(b.label, b.tip)}><span>${b.label}</span></button>` : '');
function qbCardHTML(r) {
  const cells = r.cells.map(c => `<span class="qbcl${String(c.t).length > 7 ? ' w' : ''}"${qbTip(c.n, c.tip)}>${c.risk != null ? `<i class="qbsw" style="background:${YX_RC[c.risk] || '#6a7a80'}"></i>` : `<img src="${c.img || qbIco(c.ic)}" alt="${c.n}">`}<b>${c.t}</b>${c.rep ? `<img class="rp" src="${c.rep}" alt="">` : ''}</span>`).join('');
  return `<div class="dt-h"><img src="${r.ic}" alt=""><b>${esc(r.name)}</b>${r.who ? xqbWhoHTML(r.who) : `<small>${QB_TYPE[r.type]}${r.sub ? '・' + r.sub : ''}</small>`}</div>`
    + (r.why ? `<p class="say"${r.whyTip ? qbTip('由來', r.whyTip) : ''}>${esc(r.why)}</p>` : '')
    + `<div class="qbcells">${cells}</div>${r.kb ? yxKbHTML(r.kb.id, r.kb.hours) : ''}<div class="acts">${qbBtnHTML(r.btn, 'main')}${qbBtnHTML(r.btn2, 'main')}${qbBtnHTML(r.drop, 'danger')}</div>`;
}
function qbPanel(bid) {
  bid = bid || qbAt() || qbOfTown(hereTown()) || 'yx_hy';
  for (const q of qbOpenQ(bid)) q.seen = 1;
  yxS().seen[bid] = yxS().d; yxDaily(); questMark(); yxMark();
  openPanel({ live: 1, bid, ty: 'all', sel: null,
    vis() { const L = qbRows(this.bid); return this.ty === 'all' ? L : L.filter(r => r.pin || r.type === this.ty); },
    cur(l) { return l.find(r => r.key === this.sel) || l[0] || null; },
    render() {
      const B = QB_BOARD[this.bid], all = qbRows(this.bid), l = this.ty === 'all' ? all : all.filter(r => r.pin || r.type === this.ty), c = this.cur(l), n = qbHeld().length, m = qbMax(this.bid);
      const tabs = QB_TABS.map(t => { const k = t === 'all' ? all.length : all.filter(r => r.type === t).length;
        return `<button class="tab qbtab${t === this.ty ? ' on' : ''}${k ? '' : ' dim'}" type="button" data-act="qbty" data-arg="${t}"><img src="${qbIco(t)}" alt=""><span>${t === 'all' ? '全部' : QB_TYPE[t]}</span><b>${k}</b></button>`; }).join('');
      const lock = boardOpen() ? '' : `<img class="qblk" src="${qbIco('lock')}" alt="打烊"${qbTip('打烊', `${hhmm(Q_HOURS[0])}–${hhmm(Q_HOURS[1])} 開榜。現在只能看，接、交等開門。`)}><span class="qbop">${hhmm(Q_HOURS[0])} 開</span>`;
      const t = `委託榜・${B.n}${xqbRepHTML(this.bid)}<small${qbTip('手上', '手上的委託不分類型共用這個數，人緣越好越多。懸賞不算。')}>手上 ${n}／${m}</small>${lock}`;
      const gid = B.town && TY_BOARD[B.town], g = gid && tyHeld(gid) && seatEnt(gid);   // 簽委託的人（ties.js TY_BOARD）在任、在這張圖：抬頭放他的半身像
      return { title: g && !g.dead ? `<div class="who"><img src="${portraitURL(g)}" alt="" title="${esc(eName(g))}"><div class="nm">${t}</div></div>` : t, cls: 'wide qbp',
        body: `<div class="tabs qbtabs">${tabs}</div><div class="qb"><div class="list">${l.map(r => qbRowHTML(r, r === c)).join('') || emptyHTML('明早換新的。')}</div><div class="detail qbc">${c ? qbCardHTML(c) : ''}</div></div>` };
    },
    key(code) {
      const h = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[code], v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
      if (h) {   // 換類型：跳過沒有的
        const all = qbRows(this.bid); let i = QB_TABS.indexOf(this.ty);
        for (let n = 0; n < QB_TABS.length; n++) { i = (i + h + QB_TABS.length) % QB_TABS.length; if (QB_TABS[i] === 'all' || all.some(r => r.type === QB_TABS[i])) break; }
        this.ty = QB_TABS[i]; this.sel = null; renderPanel(); return true;
      }
      if (!v) return false;
      const l = this.vis(); if (!l.length) return false;
      this.sel = l[clamp(l.indexOf(this.cur(l)) + v, 0, l.length - 1)].key; renderPanel(); return true;
    },
    run(w) {
      const r = this.cur(this.vis()), b = r && r[w]; if (!b) return;
      if (b.dis) return log(b.tip, 'bad');   // 變暗的按鈕按下去：說為什麼
      const k = b.go(); if (k) this.sel = k;
    },
    on: {
      sel(k) { this.sel = k; }, qbty(t) { this.ty = t; this.sel = null; },
      take() { this.run('btn'); }, claim() { this.run('btn'); }, main() { this.run('btn'); }, alt() { this.run('btn2'); }, drop() { this.run('drop'); }
    } });
}

document.head.insertAdjacentHTML('beforeend', `<style>
.qbp .qbtabs { margin-bottom: 8px; }
.qbtab { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; color: var(--paper); }
.qbtab img { width: 16px; height: 16px; image-rendering: pixelated; } .qbtab b { font: 700 11px var(--f-ui); color: var(--accent); }
.qbtab.on b { color: var(--ink); }
.it.qbr .nm .qbch { display: inline; width: 12px; height: 12px; image-rendering: pixelated; margin-right: 5px; vertical-align: -1px; }
.qbrp { font: 700 12px var(--f-ui); font-style: normal; margin-left: 8px; padding: 1px 6px; border: 1px solid currentColor; cursor: help; vertical-align: 2px; }
.qbc .dt-h .qbwho { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; cursor: help; } .qbc .dt-h .qbwho img { width: 24px; height: 24px; image-rendering: pixelated; }
.qbr { grid-template-columns: 18px 24px minmax(0, 1fr) 10px 40px 54px; white-space: nowrap; position: relative; }
.qbr .nm { overflow: hidden; text-overflow: ellipsis; } .qbr .q, .qbr .p { text-align: right; }
.qbti { position: relative; width: 16px; height: 16px; } .qbti img { width: 16px; height: 16px; image-rendering: pixelated; }
.qbti i { position: absolute; right: -6px; bottom: -6px; font: 700 10px/1 var(--f-ui); font-style: normal; color: #f2f2f2; background: #2f6a66; padding: 1px 2px; }
.qbrk { width: 10px; height: 10px; border-radius: 50%; } .qbrk.no { border: 1px solid #6a7a80; }
@media (min-width: 641px) { .qbp .list { max-height: 313px; } }   /* 八列半：露出半列，看得出下面還有 */
.qbop { font: 700 13px var(--f-ui); color: var(--accent); margin-left: 4px; }
.qbr.held { background: #1a2a33; box-shadow: inset 3px 0 0 var(--accent); }
.qbr.rdy { background: #17291f; box-shadow: inset 3px 0 0 var(--good); }
.qbr.rdy::after { content: ''; position: absolute; right: 0; top: 0; border: 5px solid var(--good); border-left-color: transparent; border-bottom-color: transparent; }
.qbr.pin { box-shadow: inset 3px 0 0 var(--danger); }
.qbc .dt-h img { width: 32px; height: 32px; }
.qbc .say { margin: 2px 0; font: 14px var(--f-story); color: var(--paper); }
.qbcells { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; margin: 4px 0; }
.qbcl { display: flex; align-items: center; gap: 6px; min-width: 0; padding: 2px 6px; background: #111c22; border: 1px solid #2a3d47; font-size: 13px; white-space: nowrap; overflow: hidden; cursor: help; }
.qbcl.w { grid-column: span 2; }   /* 字長的那格佔一整排，不截字 */
.qbcl img { width: 24px; height: 24px; image-rendering: pixelated; flex: none; } .qbcl img.rp { width: 18px; height: 18px; margin-left: auto; }
.qbcl b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.qbsw { flex: none; width: 16px; height: 16px; margin: 4px; box-shadow: 0 0 0 1px #000; }
.qbc .kbline { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 2px 0; }
.qbc .acts { margin-top: 4px; } .qbc .acts .main { flex: 1; } .opt.dim { opacity: .45; cursor: not-allowed; }
.qblk { width: 20px; height: 20px; margin-left: 8px; vertical-align: -4px; image-rendering: pixelated; cursor: help; }
</style>`);
