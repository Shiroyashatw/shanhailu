'use strict';
/* V2-9H 外區三座鎮城的人情與仇：接任的人接下前任的一部分（ties.js 的 S.ties.p 照代號記，換人時由 tyInherit 搬），開口第一句會提；
 * 玩家在外區能坐的兩個位子：鎮東茶行管事、鎮南驛站副手。每十天辦一件事、領一次錢，隨時能辭；連兩期沒辦就換人。
 * 存檔 S.yho.me = { k 哪個位子, since, due 這一期最後一天, ok 這一期辦了, miss 連著幾期沒辦 }。職位的表與交棒的日子在 npcs_out.js。 */
// 人情接一半、仇接六成（都去尾）；前任死在你手上：人情不認，仇全接
const YHO_INH = { q: 0.5, c: 0.6 };
{ const F0 = tyInherit; tyInherit = function (id) {
  if (!YHO[id]) return F0(id);
  const T = tyS(), n = DEF[id].n, r = T.p[id]; delete T.dirt[id]; delete T.debt[id]; if (!r || r.n === n) return;
  const G = S.npc.graves, by = G.some(g => g.n === r.n && g.cause === 'player');
  const q = by ? Math.min(0, r.q) : Math.trunc(r.q * YHO_INH.q), c = by ? r.c : Math.floor(r.c * YHO_INH.c);
  if (q || c) T.p[id] = { n, q, c, cd: day(), of: r.n }; else delete T.p[id];
}; }
// 新任的頭一句：前任交代過什麼（npcs_out.js 的 greetLine 叫）
function yhoHello(id) {
  const r = tyPeek(id), p = yhoSt(id).p; if (!r || !r.of) return '';
  const who = p.rel === 't' ? '師父' : p.rel === 'k' ? '家裡長輩' : '前一位';
  if (r.c) return `${who}說起過你。不是什麼好話，我記著。`;
  return r.q > 0 ? `${who}交代過，你幫過我們。這份情我認。` : `${who}說你還欠著一份情。我可沒忘。`;
}
{ const F0 = rwHeart; rwHeart = function (e) { return yhoNew(e.def) ? '看不出有什麼心事' : F0(e); }; }

/* ---------- 玩家坐的位子 ---------- */
const YHO_JOB = {
  tea: { n: '鎮東茶行管事', boss: 'zd_tea', t: 'zhendong', pay: 60, what: '每十天收雲霧茶 4 份交來', give: ['zd_cha', 4], hi: '茶行缺個看貨的人。你來，我放心。', ok: '這批葉子捲得好。工錢收著。' },
  post: { n: '鎮南驛站副手', boss: 'coach_nan', t: 'zhennan', pay: 45, what: '每十天來院子刷馬、添草 2 小時', mins: 120, hi: '院子裡就缺一雙手。馬喜歡你，那就行。', ok: '馬都亮了一圈。工錢收著。' }
};
const YHO_JN = { every: 10, favor: 1, need: 15, miss: 2, lose: -2 };
Object.assign(HB, { yho_job: ['dogtag', '差使'] });
const yhoMe = () => (S.yho && S.yho.me) || null;
const yhoJobOf = (e) => Object.keys(YHO_JOB).find(k => YHO_JOB[k].boss === (e && e.def)) || null;
// 還差什麼才肯讓你坐
function yhoJobNeed(k) {
  const J = YHO_JOB[k], L = [];
  if (yhoMe()) L.push(`你已經是${YHO_JOB[yhoMe().k].n}`); else if (spLead()) L.push('你已經有位子了');
  if (tyC(J.boss)) L.push('他跟你有仇');
  if (!tyKnown(J.boss)) L.push(`跟${tyName(J.boss)}要熟人以上`);
  if (fvState(J.t).v < YHO_JN.need) L.push(`${townName(J.t)}人緣 ${YHO_JN.need}（現在 ${Math.round(fvState(J.t).v)}）`);
  if (P.wanted || P.karma <= -30) L.push('名聲太差');
  return L;
}
const yhoChron = (k, ev) => { const J = YHO_JOB[k]; S.npc.chron.push({ d: day(), n: P.name, seat: J.n, ev, cause: null, town: J.t }); if (S.npc.chron.length > NPCD.CHRON_KEEP) S.npc.chron.shift(); };
function yhoTake(k) {
  if (yhoJobNeed(k).length) return; const J = YHO_JOB[k];
  yhoS().me = { k, since: day(), due: day() + YHO_JN.every, ok: 0, miss: 0 }; yhoChron(k, 'appoint');
  log(`你接下了${J.n}。${J.what}，工錢 ${J.pay} 兩。`, 'good'); if (typeof facBanner === 'function') facBanner(J.n, 'town'); UI.refresh();
}
function yhoQuit(k, why) {
  delete S.yho.me; yhoChron(k, 'resign'); log(why || `你辭掉了${YHO_JOB[k].n}。`, why ? 'bad' : 'sys'); UI.refresh();
}
function yhoWhyNot(k) {
  const J = YHO_JOB[k]; if (yhoMe().ok) return '這一期辦完了';
  return J.give && countItem(J.give[0]) < J.give[1] ? `${ITEMS[J.give[0]].n} ${countItem(J.give[0])}/${J.give[1]}` : '';
}
function yhoWork(e, k, go) {
  const J = YHO_JOB[k], M = yhoMe(); if (!M || M.k !== k || yhoWhyNot(k)) return;
  if (J.mins && !go) return actRing(J.mins, J.act || '刷馬、添草', () => yhoWork(e, k, 1));
  if (J.give) takeItems(J.give[0], J.give[1]); else passTime(J.mins, { safe: 1 });
  if (S.over) return; M.ok = 1; M.miss = 0; P.gold += J.pay; log(`${J.n}這一期的事辦完了，工錢 ${J.pay} 兩。`, 'good');
  favorAdd(YHO_JN.favor, '差使辦得好', J.t); say(e, `「${J.ok}」`); UI.refresh();
}
WK_TALK.push((e) => {
  const k = yhoJobOf(e); if (!k) return []; const M = yhoMe(), mine = M && M.k === k;
  return [{ act: 'yho_job', label: '差使', extra: mine ? (M.ok ? '這一期辦完了' : `第 ${M.due} 天前要辦`) : `${YHO_JOB[k].n}${yhoJobNeed(k).length ? '・還不行' : '・缺人'}` }];
});
WK_ON.yho_job = function (e) {
  const k = yhoJobOf(e), J = YHO_JOB[k], M = yhoMe(), mine = M && M.k === k, opts = [];
  if (mine) {
    const w = yhoWhyNot(k); if (!w) opts.push([J.give ? `交${ITEMS[J.give[0]].n} ×${J.give[1]}` : `${J.act || '刷馬、添草'}（2 小時）`, () => yhoWork(e, k)]);
    opts.push(['辭掉這份差使', () => yhoQuit(k)], ['離開']);
    headClose(); ACT_AT = [e.x, e.y]; UI.choice(J.n, `${J.what}。${M.ok ? `這一期辦完了，下一期從第 ${M.due + 1} 天起。` : `第 ${M.due} 天前要辦。${w ? `還差：${w}。` : ''}`}工錢 ${J.pay} 兩。`, opts); ACT_AT = null; return;
  }
  const L = yhoJobNeed(k); if (!L.length) opts.push([`接下${J.n}`, () => yhoTake(k)]); opts.push(['離開']);
  headClose(); ACT_AT = [e.x, e.y]; UI.choice(J.n, `${L.length ? '還差：' + L.join('、') + '。' : `「${J.hi}」`}\n${J.what}，工錢 ${J.pay} 兩。隨時能辭；連兩期沒辦就換人。`, opts); ACT_AT = null;
};
// 一期到了：辦了就開下一期；沒辦記一次，連兩次換人（管事的位子正空著的話順延）
{ const F0 = yhoDawn; yhoDawn = function () {
  F0(); const M = yhoMe(); if (!M || day() <= M.due) return; const J = YHO_JOB[M.k];
  if (!M.ok && tyHeld(J.boss)) {
    if (++M.miss >= YHO_JN.miss) { favorAdd(YHO_JN.lose, '差使沒人做', J.t); return yhoQuit(M.k, `${J.n}連兩期沒人做事，位子給了別人。`); }
    log(`${J.n}這一期的事沒辦。再漏一期就換人了。`, 'bad');
  }
  M.ok = 0; while (M.due < day()) M.due += YHO_JN.every;
}; }
// 人事頁：你坐的位子列在那座城的最後
{ const F0 = chronTabHTML; chronTabHTML = function () {
  const h = F0(), M = yhoMe(); if (!M) return h; const J = YHO_JOB[M.k], t = document.createElement('template'); t.innerHTML = h;
  const box = t.content.querySelector(`[data-testid="npc-seats-${J.t}"]`);
  if (box) box.insertAdjacentHTML('beforeend', `<div class="me" data-testid="yho-me"><b>${esc(J.n)}</b>${esc(P.name)}（你）　<small>${M.ok ? '這一期辦完了' : `第 ${M.due} 天前要辦`}</small></div>`);
  return t.innerHTML;
}; }
