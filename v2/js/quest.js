'use strict';
/* V2-N 委託榜：鎮衙門口那塊榜（O.BOARD）。規則照舊版 js/game.js 的 fixedQuest、genQuests、questReward、questAct、questTick、questProgress、longDays，
 * 數字讀舊版 data.js 的 BOUNTIES、QUEST_GEN、TIME.LONGQUEST；好感的張數與倍率照舊版 favor.js 的 questMax、questMult、quest.claimed。
 * 只有灰窯鎮一個鎮：別鎮的固定懸賞、送貨（目的地都在別鎮）、地圖上打不到的敵人與拿不到的物品都不上榜。
 * 地城清理只有亂葬古窯（dun.js）：殺了首領就算清完。 */
const QG = SHL_DATA.QUEST_GEN, QL = SHL_DATA.TIME.LONGQUEST, Q_TOWN = 'huiyao';
const Q_HOURS = SHL_DATA.TIME.HOURS.board;   // 舊版委託板跟著鎮衙 08:00–17:00 開門
// 第二版拿得到的：採集點的產物（gather.js）、剝皮掉的獸皮與肉（beast.js）；打得到的：野外的窩（beast.js LAIRS）
// 每張戶外圖的窩都算（MAPS 在 maps.js，比這裡晚載入：第一次生成委託時才算）
let Q_ITEMS, Q_FOES, Q_POOL = null;
function qPool() {
  if (Q_POOL) return Q_POOL;
  Q_ITEMS = new Set(Object.values(GN).map(d => d.item).concat(['hide', 'meat'])); Q_FOES = new Set(Object.values(MAPS).flatMap(m => (m.lairs || []).map(l => l.m)));
  return (Q_POOL = { collect: QG.collect.pool.filter(([id]) => Q_ITEMS.has(id)), kill: QG.kill.pool.filter(([id]) => Q_FOES.has(id)) });
}
// 送貨的目的地都在別鎮，不生成：照舊版權重抽，抽到送貨就重抽（等於只在收集、討伐之間照 45：35 分）
const Q_KINDS = Object.entries(QG.kinds[Q_TOWN]).filter(([k]) => k !== 'deliver');
const Q_FIXED = SHL_DATA.BOUNTIES.filter(b => b.town === Q_TOWN && !b.giver);

/* ---------- 建立 ---------- */
const qFoeName = (id) => SHL_DATA.ENEMIES[id].name, qItemName = (id) => SHL_DATA.ITEMS[id].name;
// 舊版 fixedQuest；開局自動接的那張（start）也放在榜上等玩家自己接
function fixedQuest(b) { return { id: b.id, g: b.g, title: b.title, kind: b.kind, enemy: b.kind === 'clear' ? SHL_DATA.DUNGEONS[b.dungeon].boss.foes[0] : b.enemy, item: b.item, need: b.need, reward: b.reward, due: null, fixed: true, prog: 0, status: 'open', taken: null }; }
function pickWt(ws) { let r = rnd() * ws.reduce((s, [, w]) => s + w, 0); for (const [k, w] of ws) if ((r -= w) < 0) return k; return ws[0][0]; }
// 舊版 favor.js questMax：熟面以上每天多 1 張（上限 4），仇視只給 1 張
function questMax() { return favorTier() === 'hate' ? FV.QUEST_HATE : Math.min(FV.QUEST_MAX, QG.perTown + (favorAt(FV.QUEST_ADD) || 0)); }
function genQuests() {
  const d = day(); let n = S.quests.filter(q => !q.fixed && !q.site && q.status === 'open').length, guard = 0;
  while (n < questMax() && guard++ < 16) {
    const kind = pickWt(Q_KINDS), q = { id: 'q' + (++S.uid), kind, fixed: false, prog: 0, status: 'open' };
    if (kind === 'collect') {
      const [item, cnt] = pick(qPool().collect);
      if (S.quests.some(x => x.kind === 'collect' && x.item === item && x.status !== 'claimed')) continue;
      Object.assign(q, { item, need: cnt, title: '收購' + qItemName(item) + ' ×' + cnt, reward: Math.round(SHL_DATA.PRICES[Q_TOWN][item] * cnt * 1.8) + 6, due: d + QG.collect.days });
    } else {
      const [enemy, cnt, reward] = pick(qPool().kill);
      if (S.quests.some(x => x.kind === 'kill' && x.enemy === enemy && (x.status === 'open' || x.status === 'active'))) continue;
      Object.assign(q, { enemy, need: cnt, title: '獵殺' + qFoeName(enemy) + ' ×' + cnt, reward, due: d + QG.kill.days });
    }
    S.quests.push(q); n++;
  }
  questMark();
}
// 開局與讀檔：沒有委託欄位的舊存檔補上；固定懸賞不見了就補回（舊版讀檔也這樣補）。回傳是不是剛補上欄位
function questFix() {
  const fresh = !S.quests; if (fresh) S.quests = [];
  for (const b of Q_FIXED) if (!S.quests.some(q => q.id === b.id)) S.quests.push(fixedQuest(b));
  if (fresh) genQuests(); else questMark();
  return fresh;
}

/* ---------- 賞金、期限、地點 ---------- */
// 舊版 questMult：只算榜自己發的（收購、獵殺），接下時定在 q.fm
function questMult(q) { if (q.fm !== undefined) return q.fm; return q.fixed ? 1 : favorAt(FV.QUEST_PAY) || 1; }
// 舊版 questReward：議價 25 ×1.1、地方好感；破曉聲望 20 的 ×1.15 第二版沒有，略過
function questReward(q) { return Math.round(q.reward * (perk('yi', 25) ? 1.1 : 1) * questMult(q)); }
// 舊版 longDays：固定懸賞接下後的軟期限，賞金 <100 兩 30 天、≥100 兩 60 天
const longDays = (q) => q.fixed ? (q.reward < QL.cut ? QL.short : QL.long) : 0;
function questLeft(q) { const d = day(); return q.due ? q.due - d : q.status === 'active' && q.taken ? q.taken + longDays(q) - d : null; }
function questDueText(q) {
  const n = questLeft(q);
  if (q.status === 'done') return '已達成';
  if (!q.due) return n === null ? '長期' : `長期・剩 ${n} 天`;
  return n <= 0 ? '今日截止' : `剩 ${n} 天`;
}
// 舊版 questWhere：討伐寫出在哪裡打得到（QUEST_GEN.where），收集帶回灰窯鎮
const questWhere = (q) => q.where || (q.kind === 'clear' ? '亂葬古窯' : q.kind === 'kill' ? QG.where[q.enemy] || '荒野' : '帶回' + TOWN_NAME);   // q.where：動態地點的委託（dyn.js）
const questHave = (q) => q.kind === 'collect' ? Math.min(q.need, countItem(q.item)) : q.prog;
function questReady(q) { return q.status === 'done' || (q.status === 'active' && q.kind === 'collect' && countItem(q.item) >= q.need); }
const activeQuests = () => S.quests.filter(q => q.status === 'active' || q.status === 'done');
const boardQuests = () => S.quests.filter(q => q.status !== 'claimed');
const boardOpen = () => { const m = S.t % 1440; return m >= Q_HOURS[0] && m < Q_HOURS[1]; };
const hhmm = (m) => String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

/* ---------- 接、交、放棄 ---------- */
function questClosed() {
  if (boardOpen()) return false;
  log(SHL_DATA.TIME_STR.closedLine.replace('{name}', BLD[BIDX.hy_board].n).replace('{time}', hhmm(Q_HOURS[0])), 'bad'); return true;
}
function questTake(q) {
  if (q.status !== 'open' || questClosed()) return;
  q.status = 'active'; q.taken = day(); q.fm = questMult(q);
  log('接下委託：' + q.title + (q.due ? '（第 ' + q.due + ' 日前）' : ''));
  UI.refresh();
}
function questClaim(q) {
  if (!questReady(q) || questClosed()) return;
  if (q.kind === 'collect') takeItems(q.item, q.need);   // 舊版 removeItem 不分贓物，先扣乾淨的
  const r = questReward(q);
  q.status = 'claimed'; P.gold += r; S.stats.bounties = (S.stats.bounties || 0) + 1;
  gainProf('yi', 4);
  log('交付委託「' + q.title + '」，得銀 ' + r + ' 兩', 'good');
  favorAdd(FV.QUEST, 'quest');   // 舊版 quest.claimed → 地方好感 +1
  UI.refresh();
}
// 舊版沒有放棄：當作撕榜。固定懸賞放回榜上從頭算
function questDrop(q) {
  if (q.status !== 'active') return;
  log('你撕下了委託「' + q.title + '」。', 'bad');
  if (q.fixed) Object.assign(q, { status: 'open', prog: 0, taken: null }); else S.quests.splice(S.quests.indexOf(q), 1);
  UI.refresh();
}

/* ---------- 每天天亮（舊版 questTick；舊版在 00:00，第二版跟著 dawn 在 06:00） ---------- */
function questTick() {
  const d = day();
  S.quests = S.quests.filter(q => {
    if (q.status === 'active' && longDays(q) && d >= q.taken + longDays(q)) { log('長期委託「' + q.title + '」逾期，已被撕榜。', 'bad'); return false; }   // 舊版另扣破曉聲望 1，第二版沒有
    if (q.status === 'claimed' && !q.fixed) return false;
    if (q.due && d > q.due && (q.status === 'open' || q.status === 'active')) {
      if (q.status === 'active') log('委託「' + q.title + '」逾期，已被撕榜。', 'bad');
      return false;
    }
    return true;
  });
  genQuests();
}

/* ---------- 擊殺（舊版 questProgress）：只算接下之後、自己殺的 ---------- */
KILL_HOOKS.push((e) => {
  if (e.k !== 'mon') return;
  for (const q of S.quests) {
    if (q.status !== 'active' || q.site || (q.kind !== 'kill' && q.kind !== 'clear') || q.enemy !== (FOE[e.mon].base || e.mon)) continue;   // 精英也算本種
    q.prog = Math.min(q.need, q.prog + 1);
    if (q.prog >= q.need) { q.status = 'done'; q.due = null; log('委託「' + q.title + '」已達成，回' + TOWN_NAME + '交付。', 'good'); }
  }
});

/* ---------- 榜上的新委託標記：還沒看過的委託在，榜就換成插著小旗的樣子（art.js 第 2 種） ---------- */
function questMark() {
  const v = S.quests.some(q => q.status === 'open' && !q.seen) ? 1 : 0;
  for (let k = 0; k < OB.length; k++) if (OB[k] === O.BOARD) OVAR[k] = v;
}
