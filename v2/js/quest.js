'use strict';
/* V2-N 委託榜：鎮衙門口那塊榜（O.BOARD）。規則照舊版 js/game.js 的 fixedQuest、genQuests、questReward、questAct、questTick、questProgress、longDays，
 * 數字讀舊版 data.js 的 BOUNTIES、QUEST_GEN、TIME.LONGQUEST；好感的張數與倍率照舊版 favor.js 的 questMax、questMult、quest.claimed。
 * V2-DA 兩個鎮各有一塊榜（灰窯鎮衙、渡陰關破曉募兵處門口），q.town 是哪個鎮發的（舊存檔沒有＝灰窯）；送貨兩鎮之間（押金、包裹、到對面的榜交）。
 * 地圖上打不到的敵人與拿不到的物品都不上榜。地城清理只有亂葬古窯（dun.js）：殺了首領就算清完；祭窟還沒開，祭窟巫祝改成討伐洞口前那兩個。 */
const QG = SHL_DATA.QUEST_GEN, QL = SHL_DATA.TIME.LONGQUEST;
const Q_BOARD = { huiyao: 'hy_board', duyin: 'dy_board' }, Q_TOWNS = Object.keys(Q_BOARD);   // 有榜的鎮、榜在哪棟
const qTown = (q) => q.town || 'huiyao';
const hereTown = () => (townHere() || MAPS.wild.town).id;   // 人在哪個鎮的圖（沒有鎮的圖算灰窯）
const Q_HOURS = [SHL_DATA.TIME.HOURS.board[0], 20 * 60];   // 舊版委託板跟著鎮衙 08:00–17:00；第 37 批 7M 開到 20:00（白天採齊了天黑前交得到）
// 第二版拿得到的：採集點的產物（gather.js）、剝皮掉的獸皮與肉（beast.js）；打得到的：野外的窩（beast.js LAIRS）
// 每張戶外圖的窩都算（MAPS 在 maps.js，比這裡晚載入：第一次生成委託時才算）
let Q_ITEMS, Q_FOES, Q_POOL = null;
function qPool() {
  if (Q_POOL) return Q_POOL;
  Q_ITEMS = new Set(Object.values(GN).map(d => d.item).concat(['hide', 'meat'])); Q_FOES = new Set(Object.values(MAPS).flatMap(m => (m.lairs || []).map(l => l.m)));
  return (Q_POOL = { collect: QG.collect.pool.filter(([id]) => Q_ITEMS.has(id)), kill: QG.kill.pool.filter(([id]) => Q_FOES.has(id)) });
}
// 收集 45、討伐 35、送貨 20（舊版 QUEST_GEN.kinds）；固定懸賞兩鎮的都上（giver＝路人給的私人委託，不上榜）
const Q_FIXED = SHL_DATA.BOUNTIES.filter(b => Q_BOARD[b.town]);
const Q_FIX_MOD = { b_jiku: { where: '腐骨沼最南端・沉淵祭窟', dun: 'jiku' } };   // 清窟一次：打倒第三層的祭窟巫祝（e.clear，dun_abyss.js）；洞口看門的、深層的不算

/* ---------- 建立 ---------- */
const qFoeName = (id) => SHL_DATA.ENEMIES[id].name, qItemName = (id) => SHL_DATA.ITEMS[id].name;
// 舊版 fixedQuest；開局自動接的那張（start）也放在榜上等玩家自己接
function fixedQuest(b) { return Object.assign({ id: b.id, g: b.g, town: b.town, giver: b.giver, title: b.title, kind: b.kind, enemy: b.kind === 'clear' ? SHL_DATA.DUNGEONS[b.dungeon].boss.foes[0] : b.enemy, item: b.item, need: b.need, reward: b.reward, due: null, fixed: true, prog: 0, status: 'open', taken: null }, Q_FIX_MOD[b.id]); }
function pickWt(ws) { let r = rnd() * ws.reduce((s, [, w]) => s + w, 0); for (const [k, w] of ws) if ((r -= w) < 0) return k; return ws[0][0]; }
// 舊版 favor.js questMax：熟面以上每天多 1 張（上限 4），仇視只給 1 張
function questMax(town) { return favorTier(town) === 'hate' ? FV.QUEST_HATE : Math.min(FV.QUEST_MAX, QG.perTown + (favorAt(FV.QUEST_ADD, town) || 0)); }
// 每天自己生成幾張：市況冷清時少（quest3.js xqbAdj）；渡陰關只留一張，其餘照 qregion.js 的表
const questDaily = (town) => (town === 'duyin' ? 1 : Math.max(1, questMax(town) + Math.min(0, xqbAdj(town))));
function genQuests(town) {
  town = town || hereTown(); if (!Q_BOARD[town]) return;
  const d = day(), kinds = Object.entries(QG.kinds[town]); let n = S.quests.filter(q => qTown(q) === town && !q.fixed && !q.site && q.status === 'open').length, guard = 0;
  while (n < questDaily(town) && guard++ < 16) {
    const kind = pickWt(kinds), q = { id: 'q' + (++S.uid), town, kind, fixed: false, prog: 0, status: 'open' };
    if (kind === 'collect') {
      const [item, cnt] = pick(qPool().collect);
      if (S.quests.some(x => qTown(x) === town && x.kind === 'collect' && x.item === item && x.status !== 'claimed')) continue;
      Object.assign(q, { item, need: cnt, title: '收購' + qItemName(item) + ' ×' + cnt, reward: Math.round(SHL_DATA.PRICES[town][item] * cnt * 1.8) + 6, due: d + QG.collect.days });
    } else if (kind === 'kill') {
      const [enemy, cnt, reward] = pick(qPool().kill);
      if (S.quests.some(x => x.kind === 'kill' && x.enemy === enemy && (x.status === 'open' || x.status === 'active'))) continue;
      Object.assign(q, { enemy, need: cnt, title: '獵殺' + qFoeName(enemy) + ' ×' + cnt, reward, due: d + QG.kill.days });
    } else {   // 送貨：一個鎮同時一張；送到另一個鎮的榜，兩天內，押金 10
      if (S.quests.some(x => qTown(x) === town && x.kind === 'deliver' && x.status !== 'claimed')) continue;
      const to = Q_TOWNS.find(t => t !== town);
      Object.assign(q, { to, need: 1, title: '送貨至' + townName(to), reward: QG.deliver.reward, deposit: QG.deliver.deposit, due: d + QG.deliver.days });
    }
    S.quests.push(q); n++;
  }
  questMark();
}
// 開局與讀檔：沒有委託欄位的舊存檔補上；固定懸賞不見了就補回（舊版讀檔也這樣補）。回傳是不是剛補上欄位
function questFix() {
  const fresh = !S.quests; if (fresh) S.quests = [];
  for (const b of Q_FIXED) if (!S.quests.some(q => q.id === b.id)) S.quests.push(fixedQuest(b));
  for (const q of S.quests) if (Q_FIX_MOD[q.id] && !q.dun) { Object.assign(q, Q_FIX_MOD[q.id], { need: 1 }); if (q.status === 'open' || q.status === 'active') q.prog = 0; }   // 舊存檔：殺洞口兩個巫祝 → 清窟一次
  if (fresh) genQuests('huiyao'); else questMark();   // 渡陰關的榜第一次到那張圖才貼（duyin.js）
  return fresh;
}

/* ---------- 賞金、期限、地點 ---------- */
// 舊版 questMult：只算榜自己發的（收購、獵殺），接下時定在 q.fm
function questMult(q) { if (q.fm !== undefined) return q.fm; return q.fixed ? 1 : favorAt(FV.QUEST_PAY) || 1; }
// 舊版 questReward：議價 25 ×1.1、地方好感；破曉聲望 20 的 ×1.15 第二版沒有，略過
function questReward(q) { return Math.round(q.reward * (perk('yi', 25) ? 1.1 : 1) * questMult(q)); }
// 舊版 longDays：固定懸賞接下後的軟期限，賞金 <100 兩 30 天、≥100 兩 60 天
const longDays = (q) => q.fixed && !q.giver ? (q.reward < QL.cut ? QL.short : QL.long) : 0;
function questLeft(q) { const d = day(); return q.due ? q.due - d : q.status === 'active' && q.taken ? q.taken + longDays(q) - d : null; }
function questDueText(q) {
  const n = questLeft(q);
  if (q.status === 'done') return '已達成';
  if (!q.due) return n === null ? '長期' : `長期・剩 ${n} 天`;
  return n <= 0 ? '今日截止' : `剩 ${n} 天`;
}
// 舊版 questWhere：討伐寫出在哪裡打得到（QUEST_GEN.where），收集帶回灰窯鎮
const questWhere = (q) => q.where || (q.kind === 'deliver' ? '送到' + townName(q.to) + '的榜' : q.kind === 'clear' ? '亂葬古窯' : q.kind === 'kill' ? QG.where[q.enemy] || '荒野' : '帶回' + townName(qTown(q)));   // q.where：動態地點的委託（dyn.js）、祭窟洞口
const questHave = (q) => q.kind === 'collect' ? Math.min(q.need, countItem(q.item)) : q.kind === 'deliver' ? Math.min(1, countItem('parcel')) : q.prog;
// 能不能交：討伐、收集辦成了任何一塊委託榜都收（第 43 批 3A）；私人委託回發的鎮；送貨要站在目的地那塊榜的圖上（qboard.js qbTo、qbAt）
function questReady(q) {
  if (q.kind === 'deliver') return q.status === 'active' && !!qbAt() && qbTo(q) === qbAt() && countItem('parcel') > 0;
  return (!q.giver || qTown(q) === hereTown()) && (q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && countItem(q.item) >= q.need));
}
const activeQuests = () => S.quests.filter(q => q.status === 'active' || q.status === 'done');
// 這個鎮的榜：本地發的（私人委託不上）＋要送到這裡的
const boardQuests = () => { const t = hereTown(); return S.quests.filter(q => q.status !== 'claimed' && !q.giver && (qTown(q) === t || (q.kind === 'deliver' && q.to === t && q.status === 'active'))); };
const boardName = () => '委託榜';
const boardOpen = () => { const m = S.t % 1440; return m >= Q_HOURS[0] && m < Q_HOURS[1]; };
const hhmm = (m) => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/* ---------- 接、交、放棄 ---------- */
function questClosed() {
  if (boardOpen()) return false;
  log(SHL_DATA.TIME_STR.closedLine.replace('{name}', boardName()).replace('{time}', hhmm(Q_HOURS[0])), 'bad'); return true;
}
function questTake(q, giver) {
  if (q.status !== 'open' || (!giver && questClosed())) return;
  if (q.kind === 'deliver') {   // 舊版：先付押金、拿包裹
    if (P.gold < q.deposit) return log('押金不夠（' + q.deposit + ' 兩）。', 'bad');
    P.gold -= q.deposit; addItem('parcel', 1);
  }
  q.status = 'active'; q.taken = day(); q.fm = questMult(q);
  log('接下委託：' + q.title + (q.due ? '（第 ' + q.due + ' 日前）' : '') + (q.kind === 'deliver' ? '，押金 ' + q.deposit + ' 兩，包裹收進背包' : ''));
  UI.refresh();
}
function questClaim(q, giver) {
  if (!questReady(q) || (!giver && questClosed())) return;
  if (q.kind === 'collect') takeItems(q.item, q.need);   // 舊版 removeItem 不分贓物，先扣乾淨的
  if (q.kind === 'deliver') takeItems('parcel', 1);
  const r = questReward(q) + (q.deposit || 0);
  q.status = 'claimed'; P.gold += r; S.stats.bounties = (S.stats.bounties || 0) + 1;
  gainProf('yi', 4);
  log('交付委託「' + q.title + '」，得銀 ' + r + ' 兩' + (q.deposit ? '（含退還押金）' : ''), 'good');
  if (q.giver) favorAdd(FV.QUEST, 'quest'); else qbRepAdd(q);   // 舊版 quest.claimed → 地方好感 +1；榜上的加發榜那個鎮的（qboard.js）
  if (q.kind === 'deliver' && typeof facRep === 'function') facRep('star', 2, '送貨');   // 天星聲望（V2-DC）
  if (q.id === 'b_refugee' && DEED.return_tag_kin) lawDeed('return_tag_kin', true);   // 替遺屬找回軍牌（舊版重善）
  UI.refresh();
}
// 舊版沒有放棄：當作撕榜。固定懸賞放回榜上從頭算
function questDrop(q) {
  if (q.status !== 'active') return;
  log('你撕下了委託「' + q.title + '」。', 'bad'); xqbLose(q, XQB.drop);
  if (q.fixed) Object.assign(q, { status: 'open', prog: 0, taken: null }); else S.quests.splice(S.quests.indexOf(q), 1);
  UI.refresh();
}

/* ---------- 每天天亮（舊版 questTick；舊版在 00:00，第二版跟著 dawn 在 06:00） ---------- */
// town：這個鎮發的才結算（每張圖的換日各跑一次，見 game.js dawn）
function questTick(town) {
  const d = day(); town = town || hereTown();
  S.quests = S.quests.filter(q => {
    if (qTown(q) !== town) return true;
    if (q.status === 'active' && longDays(q) && d >= q.taken + longDays(q)) { log('長期委託「' + q.title + '」逾期，已被撕榜。', 'bad'); xqbLose(q, XQB.late); return false; }   // 舊版另扣破曉聲望 1，第二版沒有
    if (q.status === 'claimed' && !q.fixed) return false;
    if (q.due && d > q.due && (q.status === 'open' || q.status === 'active')) {
      if (q.status === 'active') { log('委託「' + q.title + '」逾期' + (q.kind === 'deliver' ? '，押金沒收。' : '，已被撕榜。'), 'bad'); if (q.kind === 'deliver') takeItems('parcel', 1); xqbLose(q, XQB.late); }
      return false;
    }
    return true;
  });
  genQuests(town);
}

/* ---------- 擊殺（舊版 questProgress）：只算接下之後、自己殺的 ---------- */
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  for (const q of S.quests) {
    if (q.status !== 'active' || q.site || (q.kind !== 'kill' && q.kind !== 'clear') || q.enemy !== (FOE[e.mon].base || e.mon)) continue;   // 精英也算本種
    if (q.dun && e.clear !== q.dun) continue;
    q.prog = Math.min(q.need, q.prog + 1);
    if (q.prog >= q.need) { q.status = 'done'; q.due = null; log('委託「' + q.title + '」已達成，' + (q.giver ? '回' + townName(qTown(q)) : '回任何一塊委託榜') + '交付。', 'good'); }
  }
});

/* ---------- 榜上的新委託標記：還沒看過的委託在，榜就換成插著小旗的樣子（art.js 第 2 種）；渡陰關的募兵榜 0 空、1 有貼單、2 有沒看過的（duyin.js） ---------- */
function questMark() {
  const l = boardQuests(), v = l.some(q => q.status === 'open' && !q.seen) ? 1 : 0;
  for (let k = 0; k < OB.length; k++) if (OB[k] === O.BOARD) OVAR[k] = v; else if (OB[k] === O.DBOARD) OVAR[k] = v ? 2 : l.length ? 1 : 0;
}
