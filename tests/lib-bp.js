/* 測試共用：建築面板（DEV-UI2-f）。舊面板（?bp=0）與攤開模式（?bp=flat）拿掉之後，既有測試照「玩家怎麼點」走到那顆鈕：
 *   reach(page, tid)：鈕不在畫面上時，先切到它所在的子頁（SHL_BP.go）或打開掌櫃的圖示環、切到那一層（UI-D：人情、打點、交易、服務、下手），再回來點。
 *   tap(page, tid)：reach 之後真的點（page.click）。
 *   enter(page, bid, sub)：進建築（G.setTab）、切到子頁（可省略）。
 *   openBench(page, bid)：進建築、點工作台卡（原本那顆「打開」鈕）。
 *   talk(page, who)：建築裡＝打開對話面板；街上＝點那個人（npc-<who>）。
 *   hash(s)：結算結果的指紋（舊面板拿掉後，「新舊結算一樣」改成對固定的期望值）。
 *   bld-*（街上的建築框）：鎮上只有斜視角，框藏著；點它改成走到門口進去（door）。灰窯的店在斜視角下用買賣視窗：點 shop-<i>／btn-buy 改點 trade-good-<i>／trade-deal（trade）。
 *   patch(page)：既有測試一行接上——page.click／waitForSelector／$eval…遇到 data-testid 時先 reach（不改斷言，只改走法）。
 * 子頁只是畫面狀態，切子頁不改規則；查表找不到時才逐頁找（逐頁會留下門路的「看見」，所以先查表）。 */
'use strict';
// testid → 所在子頁（照 SPEC-UI2 5.1 的入口定義）；'talk'＝對話面板
const WHERE = [
  [/^(shop-|buyback-|trade$|trade-qty$|btn-buy$|btn-sell$|btn-identify$|shrine-shop$)/, 'shop'],
  [/^svc-(heal|cleanse)$/, 'heal'],
  [/^svc-diag$/, 'diag|heal'],
  [/^(inn-rest|inn-soup|svc-tea|svc-nap|svc-lodge|lodge-note|svc-bunk)$/, 'stay'],
  [/^(inn-rumor|black-ask|svc-report|svc-wxask|btn-judge-)/, 'hear'],
  [/^(mg-learn|svc-yaying)/, 'learn'],
  [/^(drill-|svc-pozhen$)/, 'drill'],
  [/^svc-offer$/, 'pray'], [/^svc-look$/, 'look'],
  [/^(black-|hand-loose-|evil-confess-|hs-)/, 'dark'],
  [/^favor-/, 'place'],
  [/^(furnace|fout|fpreview|fknown|fest|fwarn|btn-brew|btn-fclear|btn-teach|btn-repair|btn-collect|fpick-free)$|^(frec-|fslot-|fherb-|flead|fmethod-|taste-|flearn-)/, 'bench'], // 工作台本體：點這棟的工作台卡
  [/^btn-forge-sign$/, 'bench:duan'], [/^btn-tan$/, 'bench:pi'], [/^btn-dilute$/, 'bench:yao'], // 落款、硝皮、摻水在工作台裡（點工作台卡）
  [/^(rel-|gd-|ev-b2:|talk-)/, 'talk'],
  [/^ev-/, 'dyn'],
];
const REACH = `(([tid, hint]) => {
  const G = window.SHL, BP = window.SHL_BP, TK = window.SHL_TALK, S = G && G.state;
  const vis = () => { const e = document.querySelector('[data-testid="' + tid + '"]'); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  if (vis()) return 'here';
  if (!S || S.scene !== 'town' || !S.townTab || !BP || !BP.on(G.bld())) return null;
  if (S.overlay) { const BN = window.SHL_BENCH; if (!(S.overlay === 'route' || S.overlay === 'law' || (BN && BN.sk(S)))) return null; G.setOverlay(null); if (vis()) return 'here'; } // 工作台、行會、官府開著：先收起（Esc）
  const go = (id) => { BP.go(id); if (!vis() && S.overlay === 'trade' && window.SHL_TRADE) window.SHL_TRADE.close(true); };   // 斜視角下「買賣」子頁＝開買賣視窗；要找的鈕不在裡面就關掉，別蓋著
  const subs = BP.entries().filter((id) => !BP.ENTRY[id.split(':')[0]].av).concat(['place', 'dyn']);
  const tryTalk = () => { TK.open(); if (vis()) return true; for (const lv of ['talk', 'tip', 'trade', 'svc', 'hand']) { TK.act('lv:' + lv); if (vis()) return true; } TK.act('back'); return false; }; // UI-D：人情、打點、交易、服務、下手在掌櫃圖示環的第二層
  for (let h of (hint || '').split('|').filter(Boolean)) { if (h === 'talk') { if (tryTalk()) return 'talk'; continue; } if (h === 'bench') h = BP.entries().find((id) => /^bench:/.test(id)) || h; if (/^bench:/.test(h)) { go(h); if (vis()) return h; continue; } if (subs.includes(h)) { go(h); if (vis()) return h; } }
  go(null); if (vis()) return 'home';
  for (const id of subs) { go(id); if (vis()) return id; }
  go(null); return tryTalk() ? 'talk' : null;
})`;
const hintOf = (tid) => { const r = WHERE.find(([re]) => re.test(tid)); return r ? r[1] : ''; };
// 2026-12-06 平面街景拿掉：鎮上只有斜視角，街上的建築框（bld-*）藏著、不能點；照玩家的走法＝走到那棟的門口按 E（出口 gate 一樣）。回 'door'＝已經進去，不用再點
const DOOR = `((bid) => {
  const S = window.SHL.state, I = window.SHL_ISO, e = document.querySelector('[data-testid="bld-' + bid + '"]');
  if (S.scene !== 'town' || S.townTab || !I || !I.on() || (e && e.getClientRects().length)) return null;
  const T = I._t, t = T.near(true).find((x) => x.door && x.id === bid); if (!t) return null;
  T.place(t.to[0], t.to[1]); t.go(); return 'door';   // 站到門口＝走進去（js/ui_localiso.js walkIn → 門的 go）；按 E 會先給旁邊的路人
})`;
async function door(page, tid) {
  if (!/^bld-/.test(tid) || !(await page.evaluate(() => !!(window.SHL_ISO && window.SHL_ISO.on() && window.SHL.state.scene === 'town' && !window.SHL.state.townTab && document.querySelector('[data-testid=town].lci'))))) return null;
  await page.waitForSelector('[data-testid=isostage]');
  return page.evaluate(DOOR + '(' + JSON.stringify(tid.slice(4)) + ')');
}
// 斜視角開著時灰窯的店用買賣視窗（js/ui_bp.js tavOn）：舊店面的 shop-<i>（選一列）＋btn-buy（買）＝玩家在買賣視窗點 trade-good-<i>（放進籃子，同一個 shopRows 序號）＋trade-deal（成交）
async function trade(page, tid) {
  const m = /^shop-(\d+)$/.exec(tid), to = m ? 'trade-good-' + m[1] : tid === 'btn-buy' ? 'trade-deal' : null;
  if (!to || !(await page.evaluate(() => { const S = window.SHL.state, T = window.SHL_TRADE, I = window.SHL_ISO; if (!S.townTab || !T || !T.has(S.townTab) || !I || !I.on()) return false; if (S.overlay !== 'trade') T.open(); return true; }))) return null;
  return to;
}
const reach = (page, tid) => page.evaluate(REACH + '(' + JSON.stringify([tid, hintOf(tid)]) + ')').catch((e) => (/context|navigat|Target|closed/i.test(String(e)) ? null : Promise.reject(e))); // 換頁中（goto 還沒載完）就當不用走；其他錯照丟
// 點買賣視窗那一顆（大筆的「再按一次成交」照按）；不是店的鈕回 false
async function viaTrade(page, tid, click) { const t = await trade(page, tid); if (!t) return false; await click('[data-testid="' + t + '"]'); if (await page.$('.tw-deal.armed')) await click('[data-testid="' + t + '"]'); return true; }
async function tap(page, tid, opt) { if ((await door(page, tid)) || (await viaTrade(page, tid, (sel) => page.click(sel, opt)))) return; await reach(page, tid); return page.click('[data-testid="' + tid + '"]', opt); }
const enter = (page, bid, sub) => page.evaluate(([bid, sub]) => {
  const G = window.SHL; if (G.state.townTab !== bid) { G.setTab(null); G.setTab(bid); }
  if (sub) window.SHL_BP.go(sub); return G.state.townTab;
}, [bid, sub || null]);
const BENCH_TID = { yao: 'btn-open-furnace', duan: 'btn-open-forge', pi: 'btn-open-leather', fu: 'btn-open-fu', peng: 'inn-stove' };
async function openBench(page, bid, sk) {
  await enter(page, bid);
  sk = sk || await page.evaluate(() => (window.SHL_BP.entries().find((id) => /^bench:/.test(id)) || '').slice(6));
  return tap(page, BENCH_TID[sk]); // UI-D：工作台的入口在掌櫃圖示環「服務」那一層
}
async function talk(page, who) {
  const inBld = await page.evaluate(() => !!window.SHL.state.townTab);
  if (inBld) return page.evaluate(() => window.SHL_TALK.open());
  return page.click('[data-testid="npc-' + who + '"]');
}
// 既有測試一行接上：page.click('[data-testid=x]')、waitForSelector、$eval…之前先 reach（其他選擇器照舊；頁面裡自己 querySelector 的另外改）
const TID = /\[data-testid="?([^"\]]+)"?\]/;
function patch(page) {
  for (const fn of ['click', 'dblclick', 'hover', 'waitForSelector', '$', '$eval', 'textContent', 'innerText', 'isVisible', 'isDisabled', 'getAttribute', 'dragAndDrop']) {
    const orig = page[fn].bind(page);
    page[fn] = async (sel, ...rest) => {
      const m = typeof sel === 'string' && TID.exec(sel);
      if (m && fn === 'click') {
        if (m[1] === 'btn-street') await page.evaluate(() => { if (window.SHL.state.overlay === 'trade') window.SHL_TRADE.close(true); });   // 買賣視窗蓋著「回街上」：先關掉（玩家按 ✕）
        if ((await door(page, m[1])) || (await viaTrade(page, m[1], (sel) => orig(sel, ...rest)))) return;
      }
      if (m) await reach(page, m[1]); return orig(sel, ...rest);
    };
  }
  return page;
}
function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0') + ':' + s.length; }
module.exports = { reach, door, tap, enter, openBench, talk, hash, hintOf, patch };
