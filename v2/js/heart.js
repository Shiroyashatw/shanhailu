'use strict';
/* V2 第 36 批 心事：熟了才肯說的私事。各區在自己的檔登記，這裡統一做「開口、記著、了結、回報」。
   HEART.<npc def id> = {
     t: '短題（右欄與紀錄用，八個字內）',
     aff: 15,                       // 交情到這個數才開口（可省，預設 HT.AFF；聊天最多累到 10，所以要送過禮、做過買賣或幫過忙）
     say: '開口說的話',
     want: 四種挑一種
       { give: 'item id', n: 2 }                              帶東西給他（背包裡有就能交，交了就沒了）
       { tell: 'npc def id', line: '那個人聽了說的話' }           替他帶一句話給另一個人（那個人頭上多一個「帶話」），再回來說一聲
       { kill: 'enemy id', n: 3 }                             聽他說完之後，親手打倒幾隻，再回來說一聲
       { at: ['map id', x, y], r: 2, line: '到了那裡看見的（紀錄裡的一句）' }   替他去一個地方看一眼（走到 r 格內就算），再回來說一聲
     hint: '右欄的一句提示（可省，照 want 生一句）',
     done: '了結時他說的話',
     gift: { gold: 30, item: ['item id', n] }（可省；交情固定 +HT.DONE）,
     fn(e) {}（可省：了結時多做的事，例如記一筆讓他的店便宜一點）,
     next: { …同樣的格式，第二段；可省，前一段了結之後交情到了再開口 }
   }
   心事放著、了結之後他平常多說的話，寫在 lines.js 的 LN_NP.<def>：'heart.wait'、'heart.done'（跟著「時辰」那一層出現）。
   存檔：S.heart[def] = { st: 1 聽了／2 整條了結, i 第幾段（0 起）, k 殺了幾隻, ok 話帶到了／地方到過了 }。
   小孩不登記（child.js 會把選項濾掉）。 */
const HEART = {}, HT = { AFF: 15, DONE: 15 };
Object.assign(HB, { ht_hear: ['ui_heart', '心事'], ht_done: ['ui_heart', '回報'], ht_tell: ['ui_rumor', '帶話'] });
// 圖示：對話泡泡裡一顆心（跟「交談」分得開）
{ const r0 = SHL_ICONS.raw, ROWS = ['................', '..1111111111....', '.1WWWWWWWWWw1...', '1WWwwwwwwwwww1..', '1Wwrrwwwrrwww1..', '1WrRrrwrrrrww1..', '1WrRrrrrrrrww1..', '1Wwrrrrrrrwww1..', '1Wwwrrrrrwww41..', '.1wwwrrrwww41...', '..111wr41111....', '....1w41........', '...1w41.........', '...141..........', '...11...........', '................'];
  SHL_ICONS.raw = (id) => { if (id !== 'ui_heart') return r0(id); const b = r0('ui_talk'); return Object.assign({}, b, { rows: ROWS, size: 16, palette: Object.assign({}, b.palette, { r: '#e0506a', R: '#f8b0c0' }) }); }; }
GLYPH.heart = [['.#.#.', '#####', '#####', '.###.', '..#..'], '#f08aa0'];

const htS = () => S.heart || (S.heart = {});
// 這個人現在到第幾段：{ H 那一段的設定, s 存檔（沒聽過是 null） }；整條了結或沒登記回 null
function htCur(def) {
  let H = HEART[def]; const s = htS()[def]; if (!H || (s && s.st === 2)) return null;
  for (let i = 0; i < ((s && s.i) || 0) && H; i++) H = H.next;
  return H ? { H, s: s && s.st === 1 ? s : null } : null;
}
const heartSt = (def) => { const s = htS()[def]; return !HEART[def] || !s ? '' : s.st === 2 ? 'done' : s.st === 1 ? 'wait' : s.i ? 'part' : ''; };   // lines.js 用
function htReady(def) {   // 聽了，而且可以回報了
  const c = htCur(def); if (!c || !c.s) return false; const w = c.H.want;
  return w.give ? countItem(w.give) >= (w.n || 1) : w.kill ? (c.s.k || 0) >= (w.n || 1) : !!c.s.ok;
}
const htOpen = (e) => { const c = htCur(e.def); return !!c && !c.s && (e.aff || 0) >= (c.H.aff || HT.AFF); };   // 肯開口了
const htTellFor = (def) => Object.keys(htS()).find(k => { const c = htCur(k); return c && c.s && !c.s.ok && c.H.want.tell === def; });
function htHint(def) {
  const c = htCur(def); if (!c || !c.s) return ''; const w = c.H.want, n = w.n || 1;
  if (htReady(def)) return '回去找' + DEF[def].n;
  return c.H.hint || (w.give ? `${ITEMS[w.give].n} ${countItem(w.give)}/${n}` : w.kill ? `${FOE[w.kill].name} ${c.s.k || 0}/${n}` : w.tell ? '帶話給' + DEF[w.tell].n : '去' + MAPS[w.at[0]].name + '看一眼');
}
const heartMark = (e) => e.k === 'npc' && !e.dead && (HEART[e.def] ? htOpen(e) || htReady(e.def) : false) || (e.k === 'npc' && !!htTellFor(e.def));   // 頭上的小紅心（act.js actMarks）
// 右欄一列指上去：誰的心事、去哪、做什麼、給什麼（7D）
TIPS.ht = (k) => {
  const c = htCur(k); if (!c || !c.s) return null; const w = c.H.want, g = c.H.gift || {}, n = w.n || 1;
  const what = w.give ? `交給他 ${ITEMS[w.give].n} ×${n}（身上 ${countItem(w.give)}）` : w.kill ? `打 ${FOE[w.kill].name} ×${n}（${c.s.k || 0}／${n}）` : w.tell ? '帶話給' + DEF[w.tell].n : w.at ? '去' + MAPS[w.at[0]].name + '看一眼' : htHint(k);
  const gift = [g.gold ? g.gold + ' 兩' : '', g.item ? `${ITEMS[g.item[0]].n} ×${g.item[1] || 1}` : ''].filter(Boolean).join('、');
  return { t: c.H.t, rows: [['誰的', DEF[k].n + (DEF[k].role ? '・' + DEF[k].role : '')], ['去哪', w.at ? MAPS[w.at[0]].name : w.tell ? '找' + DEF[w.tell].n : w.give ? '東西帶齊回去找他' : '在外頭打'],
    ['做什麼', what], ['給什麼', (gift ? gift + '，' : '') + '交情加深']], fix: htReady(k) ? '可以回報了：回去找' + DEF[k].n + '。' : '' };
};
{ const q = $('qhud'); q.addEventListener('focusin', (ev) => { const el = ev.target.closest('[data-tip]'); if (el) stipShow(el); }); q.addEventListener('focusout', () => stipHide()); }   // 鍵盤 Tab 到右欄一列也出說明
// 右欄：委託下面接著列（panel_quest.js renderQuestHUD）
function heartHUD() {
  const L = Object.keys(htS()).filter(k => htCur(k) && htCur(k).s);
  return (L.length ? '<div class="qhh">心事</div>' : '') + L.map(k => `<div class="qh ht${htReady(k) ? ' ok' : ''}" tabindex="0"${tipAt('ht:' + k)}><span>${trkBox(trkHGo(k) ? 'h' + k : null)}${esc(DEF[k].n)}：${esc(htCur(k).H.t)}</span><b>${esc(htHint(k) + trkAway(trkHGo(k)))}</b></div>`).join('');
}

/* ---------- 頭上的選項 ---------- */
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk); if (sub || e.k !== 'npc' || e.st === 's') return o;
  const add = [], c = htCur(e.def), i = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), from = htTellFor(e.def);
  if (c && !c.s && htOpen(e)) add.push({ act: 'ht_hear', label: '聽他說', extra: '像是有話想說' });
  if (c && c.s) add.push({ act: 'ht_done', label: c.H.want.give ? '交給他' : '回報', extra: htHint(e.def), dis: !htReady(e.def) });
  if (from) add.push({ act: 'ht_tell', label: '帶話', extra: '替' + DEF[from].n + '帶一句' });
  o.splice(i < 0 ? o.length : i, 0, ...add); return o;
}; }
const HT_ON = {
  ht_hear(e) {
    const c = htCur(e.def); if (!c || c.s || !htOpen(e)) return;
    htS()[e.def] = { st: 1, i: (htS()[e.def] || {}).i || 0, k: 0 }; this.line = c.H.say;
    log(`${eName(e)}跟你說了心事：「${c.H.t}」。`, 'good'); renderQuestHUD();
  },
  ht_tell(e) {
    const from = htTellFor(e.def); if (!from) return; const c = htCur(from);
    c.s.ok = 1; this.line = c.H.want.line; log(`話帶到了。回去跟${DEF[from].n}說一聲。`, 'good'); renderQuestHUD();
  },
  ht_done(e) {
    const c = htCur(e.def); if (!c || !c.s || !htReady(e.def)) return; const H = c.H, w = H.want, g = H.gift || {}, s = c.s;
    if (w.give) takeItems(w.give, w.n || 1);
    if (H.next) { delete s.st; s.i = (s.i || 0) + 1; s.k = 0; delete s.ok; } else s.st = 2;
    e.aff = (e.aff || 0) + HT.DONE; if (g.gold) P.gold += g.gold; if (g.item) addItem(g.item[0], g.item[1] || 1);
    this.line = H.done; UI.emote(e, '♥');
    log(`了了${eName(e)}的心事「${H.t}」${g.gold ? `，他塞給你 ${g.gold} 兩` : ''}${g.item ? `，送你${ITEMS[g.item[0]].n}${(g.item[1] || 1) > 1 ? ' ×' + g.item[1] : ''}` : ''}。`, 'good');
    if (H.fn) H.fn(e); renderQuestHUD();
  }
};
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line);
  if (HEAD && HEAD.e === e && HEAD.on) for (const k in HT_ON) HEAD.on[k] = function () { HT_ON[k].call(this, e); };
}; }

/* ---------- 進度：打倒、走到 ---------- */
KILL_HOOKS.push((e) => {
  if (e.k === 'npc' && htCur(e.def) && htCur(e.def).s) { delete htS()[e.def]; log(`${DEF[e.def].n}的心事，再也沒有人可以回報了。`, 'bad'); renderQuestHUD(); return; }
  if (e.k !== 'mon') return; const m = FOE[e.mon].base || e.mon;
  for (const k in htS()) { const c = htCur(k); if (c && c.s && c.H.want.kill === m && (c.s.k || 0) < (c.H.want.n || 1)) { c.s.k = (c.s.k || 0) + 1; if (htReady(k)) log(`夠數了。回去跟${DEF[k].n}說一聲。`, 'good'); renderQuestHUD(); } }
});
{ const pt0 = passTime; passTime = function (mins, o) {
  const r = pt0(mins, o); if (!S || S.over) return r;
  for (const k in htS()) { const c = htCur(k), w = c && c.s && !c.s.ok && c.H.want.at;
    if (w && w[0] === mapId() && Math.abs(P.x - w[1]) + Math.abs(P.y - w[2]) <= (c.H.want.r || 2)) { c.s.ok = 1; log(c.H.want.line || `到了。回去跟${DEF[k].n}說一聲。`, 'good'); renderQuestHUD(); } }
  return r;
}; }
