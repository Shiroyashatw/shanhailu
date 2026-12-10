'use strict';
/* V2-WC 請教（SPEC-V2-SKILL 5.3）：會教的人輪盤多一格「請教」（捲軸），點了出小卡，他會教的本事各一列（夠不夠、差什麼）；請教一次四個時辰、一天一次；
 * 門檻到了、條件也夠時那人頭上一個捲軸記號；skLack 的去處字；teach.js 的機制教學教完接一句「再往上，我能教你的是…」。
 *
 * 誰會教：登記表裡 teach[].who 是他（用到時才掃 SKT；條數變了重掃）。who 是 'role:…' 的當成還沒有這個人：不出請教，skLack 寫 whoN・at。
 * teach[] 的欄位：who、fee 學費、why() 回 '' 或差什麼、hrs 時辰（預設 4）、fat 疲累（破陣 15）、take {物品id: 數量} 請教要交的東西（學成才扣，放棄不扣；V2-XA）。
 * 舊的三套（教頭教〈破陣〉、鴉衛教〈鴉影〉、啞伯／老礦工／白朮教祝）入口都併到這一格；條件與價錢照登記（skill_wu.js、skill_shu.js）。
 * 同一個人也教機制（teach.js 的「請教」tc_ask）：輪盤只留這一格，小卡底下多一列「問做法」轉過去。
 * 存檔：P.skAsk { 師父的 def: 最後請教的那天 }（V2-XA 改成每位師父一天一次；舊檔是一個數字、缺了都當沒請教過）。 */
const WC_HRS = 4;
// 開口與教完的話：[開口, 教完]（教祝的照原本 panel_magic.js 的 ZHU_SAY）
const WC_SAY = {
  np_yabo: ['（啞伯不說話，拿炭條在供桌的木板上寫：）\n「祝，是對窯神說的話。氣從心裡來，唸得誠，火就肯出來。」', '（啞伯一筆一筆寫給你看，你照著唸了幾遍。）'],
  np_miner: ['「窯裡的火是求來的。窯幫的人，進坑前都要唸那幾句。」', '（老礦工壓低嗓子唸了三遍，要你跟著唸。）'],
  np_baizhu: ['「止血的祝是社裡傳下來的，手到之前，話先到。」', '（白朮大夫按著你的手腕，教你一句一句唸。）'],
  np_huo: ['「破陣不是蠻打。先看準了誰在蓄勢，一槍掃過去，陣腳就亂了。」', '（霍青拿木槍跟你對練了四個時辰，掃、挑、收，一遍一遍。）'],
  yc_crow: ['「想學？烏鴉怎麼躲鷹，你就怎麼躲刀。」', '「看好了。影子往哪邊走，你就往另一邊。」']
};
document.head.insertAdjacentHTML('beforeend', `<style>
.wc-ask .opt { padding: 6px 10px; } .wc-ask .opt:disabled { opacity: .85; }
.wc-ask .opt > span { display: flex; align-items: center; gap: 8px; min-width: 0; }
.wc-ask .opt .wc-ic { width: 32px; height: 32px; image-rendering: pixelated; flex: none; }
.wc-ask .opt .wc-n { min-width: 6.5em; }
.wc-ask .opt.wc-on { box-shadow: inset 0 0 0 2px #ffe08a; }
.wc-ask .wc-cs { display: flex; flex-wrap: wrap; gap: 4px; }
.wc-ask .wc-c { display: inline-flex; align-items: center; gap: 3px; padding: 1px 6px 1px 2px; background: #0f1a20; border: 1px solid var(--line); font: 600 12px var(--f-ui); color: var(--good); }
.wc-ask .wc-c img { width: 20px; height: 20px; image-rendering: pixelated; }
.wc-ask .wc-c.bad { color: var(--danger); border-color: #6a2a24; background: #1e1214; }
.wc-ask .opt em { font-weight: 700; } .wc-ask .opt em.ok { color: var(--good); } .wc-ask .opt em.bad { color: var(--danger); }
.wc-ask .wc-desc { min-height: 2.6em; }
</style>`);

/* ---------- 誰教什麼 ---------- */
let WC_TI = {}, WC_TN = -1;
function wcTeachIx() {
  const n = Object.keys(SKT).length; if (n === WC_TN) return WC_TI;
  WC_TI = {}; WC_TN = n;
  for (const D of Object.values(SKT)) for (const t of D.teach || []) if (t.who && !/^role:/.test(t.who)) (WC_TI[t.who] || (WC_TI[t.who] = [])).push([D, t]);
  return WC_TI;
}
const wcTeaches = (def) => wcTeachIx()[def] || [];
const wcAsked = (def) => !!P.skAsk && typeof P.skAsk === 'object' && P.skAsk[def] === day();
// 要交的東西：[[物品id, 數量, 身上幾件]]；差的寫「瘴艾 1／3」
const wcTake = (t) => Object.entries(t.take || {}).map(([id, n]) => [id, n, countItem(id)]);
const wcTakeTxt = (t) => wcTake(t).map(([id, n]) => `${ITEMS[id] ? ITEMS[id].n : id} ×${n}`).join('、');
const wcTakeLack = (t) => wcTake(t).filter(([, n, h]) => h < n).map(([id, n, h]) => `${ITEMS[id] ? ITEMS[id].n : id} ${h}／${n}`).join('、');
// 這一列夠不夠：st 'have' 已會｜'lv' 差門檻｜'cond' 差條件（why、錢）｜'ok'；why 寫差什麼（幾樣都差就都寫）
function wcRow(D, t) {
  if (hasSk(D.id)) return { st: 'have', why: '已經會了' };
  const d = D.lv - profLv(D.prof), w = t.why ? t.why() || '' : '', g = t.fee && P.gold < t.fee ? `還差 ${t.fee - P.gold} 兩` : '', k = wcTakeLack(t);
  const why = [d > 0 ? `${PROF[D.prof].name}還差 ${d} 級` : '', w, g, k ? `要帶${k}` : ''].filter(Boolean).join('・');
  return { st: d > 0 ? 'lv' : why ? 'cond' : 'ok', why };
}
const wcReadyFor = (def) => !wcAsked(def) && wcTeaches(def).some(([D, t]) => wcRow(D, t).st === 'ok');
// skLack 的去處：「找霍青・破曉營教頭・要破曉聲望 10・30 兩」；還沒有這個人的寫在哪裡；有 at 的也寫；要交東西的寫「帶瘴艾 ×3」
SK_TEACH_HOOK = (t, D) => [/^role:/.test(t.who) ? t.at || '' : [(DEF[t.who] && DEF[t.who].role) || '', t.at || ''].filter(Boolean).join('，'), t.why ? t.why() || '' : '', t.take ? `帶${wcTakeTxt(t)}` : ''].filter(Boolean).join('・');

/* ---------- 輪盤上的「請教」 ---------- */
HB.wc_ask = ['scroll', '請教'];
function wcRing(e, row) {
  const left = wcTeaches(e.def).filter(([D]) => !hasSk(D.id)).map(([D]) => `〈${D.n}〉`);
  const o = { act: 'wc_ask', label: '請教', extra: (left.length ? left.join('・') : '他會的你都學了') + (wcAsked(e.def) ? '・今天請教過了' : '') };
  const t = row.findIndex(x => x.act === 'tc_ask');   // 也教機制：併成一格
  if (t >= 0) { row[t] = o; return row; }
  const i = row.findIndex(x => x.act === 'gift' || isDanger(x));
  row.splice(i < 0 ? row.length : i, 0, o); return row;
}
{ const ho0 = headOpen; headOpen = function (def) {
  const e = def.e;
  if (def.kind === 'ent' && e && e.k === 'npc' && def.rows && wcTeaches(e.def).length) {
    const r0 = def.rows;
    def.rows = function () { const r = r0.call(this); if (r[0] && e.st !== 's' && !e.down && !isHostile(e)) r[0] = wcRing(e, r[0]); return r; };
    def.on = def.on || {}; def.on.wc_ask = () => wcAskPanel(e);
  }
  return ho0(def);
}; }

/* ---------- 小卡 ---------- */
// 一列的條件：熟練門檻、學費、時辰、要交的東西、其他條件（夠的亮、不夠的紅）；滑過去的說明卡寫全名（grid.js 的 #gtip）
function wcChips(D, t) {
  const tip = (x) => ` data-g="${GTIP.push([null, x]) - 1}"`, c = (bad, ic, txt, x) => `<span class="wc-c${bad ? ' bad' : ''}"${tip(x)}>${ic ? `<img src="${ic}" alt="">` : ''}${txt}</span>`;
  const d = D.lv - profLv(D.prof), w = t.why ? t.why() || '' : '';
  return [c(d > 0, wbProfIco(D.prof), D.lv, `${PROF[D.prof].name} ${D.lv} 級${d > 0 ? `<br>還差 ${d} 級` : ''}`),
    c(t.fee && P.gold < t.fee, wbIcoURL('sk_coin'), t.fee ? t.fee : '不收', t.fee ? `學費 ${t.fee} 兩${P.gold < t.fee ? `<br>還差 ${t.fee - P.gold} 兩` : ''}` : '不收學費'),
    c(false, wbIcoURL('sk_moon'), t.hrs || WC_HRS, `請教一次 ${t.hrs || WC_HRS} 個時辰${t.fat ? `・疲累 +${t.fat}` : ''}`),
    ...wcTake(t).map(([id, n, h]) => c(h < n, itemIconURL(id), `${h}/${n}`, `要交 ${esc(ITEMS[id] ? ITEMS[id].n : id)} ×${n}（身上 ${h}）・學成才扣`)),
    w ? c(true, '', esc(w), esc(w)) : ''].join('');
}
const wcDesc = (pr) => (pr ? `〈${esc(pr[0].n)}〉${esc(pr[0].d)}` : '');
// 滑鼠移到哪一列，底下就換成那一條的說明（不重畫，免得滑鼠下的按鈕被換掉）
panelEl.addEventListener('mouseover', (ev) => {
  const b = PANEL && PANEL.cls === 'wc-ask' && ev.target.closest('.opt[data-act="learn"]'); if (!b) return;
  const k = PANEL.list().findIndex(([D]) => D.id === b.dataset.arg); if (k < 0 || k === PANEL.sel) return;
  PANEL.sel = k; panelEl.querySelectorAll('.wc-ask .opt.wc-on').forEach(x => x.classList.remove('wc-on')); b.classList.add('wc-on');
  const d = panelEl.querySelector('.wc-desc'); if (d) d.innerHTML = wcDesc(PANEL.list()[k]);
});
function wcAskPanel(e) {
  const say = WC_SAY[e.def] || [`「想學什麼？先說好，學費照規矩。」`];
  openPanel({ live: 1, e, msg: '', sel: 0, cls: 'wc-ask',
    list() { return wcTeaches(e.def); },
    render() {
      const L = this.list(), asked = wcAsked(e.def); this.sel = Math.min(this.sel, Math.max(0, L.length - 1));
      const rows = L.map(([D, t], k) => {
        const r = wcRow(D, t), st = r.st === 'have' ? ['', '已會'] : asked ? ['bad', '今天請教過了'] : r.st === 'ok' ? ['ok', '可以學'] : ['bad', '還不行'];
        const lbl = `<img class="wc-ic" src="${wbSkIco(D)}" alt=""><b class="wc-n">〈${esc(D.n)}〉</b>${r.st === 'have' ? '' : `<span class="wc-cs">${wcChips(D, t)}</span>`}`;
        return optHTML({ act: 'learn', arg: D.id, label: lbl, extra: st[1], dis: r.st !== 'ok' || asked, cls: k === this.sel ? 'wc-on' : '' })
          .replace('<em>', `<em class="${st[0]}">`).replace('<button ', `<button data-why="${esc(r.why)}" `);   // data-why：差什麼的全文（測試對字；畫面上是紅色的小圖示）
      }).join('');
      const mech = typeof tcOf === 'function' && tcOf(e).length ? optHTML({ act: 'mech', label: '問做法', extra: tcOf(e).map(id => GW[id].t).join('・') }) : '';
      return { title: whoHTML(e), cls: 'wc-ask', body: `<p class="say">${esc(this.msg || say[0])}</p><div class="opts">${rows}${mech}${optHTML({ act: 'back', label: '回去' })}</div><p class="note wc-desc">${wcDesc(L[this.sel])}</p>` };
    },
    key(c) {
      const n = this.list().length, d = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[c];
      if (d && n) { this.sel = (this.sel + d + n) % n; renderPanel(); return true; }
      if ((c === 'Enter' || c === 'NumpadEnter') && n) { this.on.learn.call(this, this.list()[this.sel][0].id); if (PANEL === this) renderPanel(); return true; }
      return false;
    },
    on: {
      learn(id) { this.sel = Math.max(0, this.list().findIndex(([D]) => D.id === id)); const why = wcTeach(e, id); if (why) this.msg = why; },
      mech() { tcAskPanel(e); },
      back() { interactPanel(e); }
    } });
}
// 請教一次：兩人對站跑條，過四個時辰；成了扣學費與要交的東西、學會、該項熟練一筆經驗、記今天請教過這位了。回 '' 或不能學的理由
TA_ANIM.wc_teach = { f: TA_BARE };   // 空手比劃
let WC_TA = null;   // 跑條中那位師父（放棄時把他的動作收回來）
function wcTeach(e, id) {
  const pr = wcTeaches(e.def).find(([D]) => D.id === id); if (!pr) return '他不教這個。';
  const [D, t] = pr, r = wcRow(D, t), hrs = t.hrs || WC_HRS;
  if (wcAsked(e.def)) return '今天已經請教過了，明天再來。';
  if (r.st !== 'ok') return r.st === 'have' ? `〈${D.n}〉你已經會了。` : `還不行：${r.why}。`;
  P.face = [Math.sign(e.x - P.x), Math.sign(e.y - P.y)]; if (P.face[0]) P.fx = P.face[0]; e.fx = P.x < e.x ? -1 : 1;
  WC_TA = [e, e.anim]; e.anim = 'wc_teach';
  actRing(hrs * 60, '請教', () => {
    e.anim = WC_TA ? WC_TA[1] : undefined; WC_TA = null;
    if (t.fee) { P.gold -= t.fee; const sh = DEF[e.def].shop; if (sh && SHOPS[sh]) S.cash[sh] = shopCash(sh) + t.fee; }
    for (const [id, n] of wcTake(t)) takeItems(id, n);
    if (!P.skAsk || typeof P.skAsk !== 'object') P.skAsk = {};
    P.skAsk[e.def] = day(); passTime(hrs * 60, { safe: 1 }); if (S.over) return;
    if (t.fat) P.fat = clamp(P.fat + t.fat, 0, 100);
    const done = (WC_SAY[e.def] || [])[1];
    learnSk(D.id, 'teach', `${done ? done + '\n' : ''}${eName(e)}傳你〈${D.n}〉：${D.d}${t.fee || t.take ? `（${[t.fee ? `學費 ${t.fee} 兩` : '', t.take ? `交了${wcTakeTxt(t)}` : ''].filter(Boolean).join('，')}）` : ''}`);
    gainProf(D.prof, WC_XP); e.aff = Math.min(100, (e.aff || 0) + 1); UI.refresh();
  }, { anim: 'wc_teach' });
  return '';
}
{ const c0 = actCancel; actCancel = function () { if (WC_TA) { WC_TA[0].anim = WC_TA[1]; WC_TA = null; } return c0(); }; }

/* ---------- 頭上的捲軸記號：門檻到了、條件也夠（同放牲人的「！」那一套，act.js actMarks） ---------- */
GLYPH.wc_ask = [['#######', '.#ooo#.', '.#####.', '.#ooo#.', '#######'], '#ecd38a'];
let WC_RDY = { k: '', s: null };
function wcReadySet() {
  const k = [S.t, P.gold, JSON.stringify(P.skAsk || 0), Object.keys(P.sk || {}).length, WC_TN].join('|');
  if (WC_RDY.k !== k) { WC_RDY = { k, s: new Set(Object.keys(wcTeachIx()).filter(wcReadyFor)) }; }
  return WC_RDY.s;
}
{ const am0 = actMarks; actMarks = function (e, sx, dy, now) {
  if (e.k === 'npc' && !e.dead && e.st !== 's' && e.st !== 'h' && !e.down && !(e._mk && e._mk.until > now) && !(EYES && EYES.includes(e)) && !(HEAD && HEAD.e === e) && !e._rep
    && wcReadySet().has(e.def)) { const [rows, col] = GLYPH.wc_ask; glyph(rows, col, sx + 8 - (rows[0].length >> 1), dy - rows.length - 3); return; }
  return am0(e, sx, dy, now);
}; }

/* ---------- 機制教學教完：再往上，我能教你的是… ---------- */
{ const p0 = tcPraise; tcPraise = function (e, id) {
  const r = p0(e, id), left = wcTeaches(e.def).filter(([D]) => !hasSk(D.id));
  if (!left.length) return r;
  const t = `再往上，我能教你的是${left.map(([D]) => `〈${D.n}〉`).join('、')}。想學就來「請教」。`;
  log(`${eName(e)}：「${t}」`, 'npc'); return r;   // 輪盤泡泡照舊是稱讚那句（teach.js 測試對字），這句接在日誌
}; }
