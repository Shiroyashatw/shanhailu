/* 測試共用：建築面板（DEV-UI2-f）。舊面板（?bp=0）與攤開模式（?bp=flat）拿掉之後，既有測試照「玩家怎麼點」走到那顆鈕：
 *   reach(page, tid)：鈕不在畫面上時，先切到它所在的子頁（SHL_BP.go）或打開對話面板（人情、打點、門路回話），再回來點。
 *   tap(page, tid)：reach 之後真的點（page.click）。
 *   enter(page, bid, sub)：進建築（G.setTab）、收起自己打開的對話面板、切到子頁（可省略）。
 *   openBench(page, bid)：進建築、點工作台卡（原本那顆「打開」鈕）。
 *   talk(page, who)：建築裡＝打開對話面板；街上＝點那個人（npc-<who>）。
 *   hash(s)：結算結果的指紋（舊面板拿掉後，「新舊結算一樣」改成對固定的期望值）。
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
  if (TK && TK.state().open) { TK.act('close'); if (vis()) return 'here'; }
  const subs = BP.entries().filter((id) => !BP.ENTRY[id.split(':')[0]].av).concat(['place', 'dyn']);
  const tryTalk = () => { TK.open(); if (vis()) return true; TK.act('close'); return false; };
  for (let h of (hint || '').split('|').filter(Boolean)) { if (h === 'talk') { if (tryTalk()) return 'talk'; continue; } if (h === 'bench') h = BP.entries().find((id) => /^bench:/.test(id)) || h; if (/^bench:/.test(h)) { BP.go(h); if (vis()) return h; continue; } if (subs.includes(h)) { BP.go(h); if (vis()) return h; } }
  BP.go(null); if (vis()) return 'home';
  for (const id of subs) { BP.go(id); if (vis()) return id; }
  BP.go(null); return tryTalk() ? 'talk' : null;
})`;
const hintOf = (tid) => { const r = WHERE.find(([re]) => re.test(tid)); return r ? r[1] : ''; };
const reach = (page, tid) => page.evaluate(REACH + '(' + JSON.stringify([tid, hintOf(tid)]) + ')').catch((e) => (/context|navigat|Target|closed/i.test(String(e)) ? null : Promise.reject(e))); // 換頁中（goto 還沒載完）就當不用走；其他錯照丟
async function tap(page, tid, opt) { await reach(page, tid); return page.click('[data-testid="' + tid + '"]', opt); }
const enter = (page, bid, sub) => page.evaluate(([bid, sub]) => {
  const G = window.SHL; if (G.state.townTab !== bid) { G.setTab(null); G.setTab(bid); }
  if (window.SHL_TALK && window.SHL_TALK.state().open) window.SHL_TALK.act('close');
  if (sub) window.SHL_BP.go(sub); return G.state.townTab;
}, [bid, sub || null]);
const BENCH_TID = { yao: 'btn-open-furnace', duan: 'btn-open-forge', pi: 'btn-open-leather', fu: 'btn-open-fu', peng: 'inn-stove' };
async function openBench(page, bid, sk) {
  await enter(page, bid);
  sk = sk || await page.evaluate(() => (window.SHL_BP.entries().find((id) => /^bench:/.test(id)) || '').slice(6));
  return page.click('[data-testid="' + BENCH_TID[sk] + '"]');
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
    page[fn] = async (sel, ...rest) => { const m = typeof sel === 'string' && TID.exec(sel); if (m) await reach(page, m[1]); return orig(sel, ...rest); };
  }
  return page;
}
function hash(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0') + ':' + s.length; }
// DEV-FOLK：街上的人都有名有姓（巡邏兵、孩子、早市的客人補成居民）、S.folk 記當天名單：結算指紋另比一份去掉這些的
//   （S.folk、孩子 ch、人名冊 world.people、人口帳與職位（world.np 只留關係 rel）、人事紀事 chron、人路 renlu（記 pid，補了人之後序號往後挪））
function noFolk(json) { const o = typeof json === 'string' ? JSON.parse(json) : json; delete o.folk; delete o.ch; if (o.world) { delete o.world.people; if (o.world.np) o.world.np = { rel: o.world.np.rel }; delete o.world.chron; delete o.world.renlu; } return JSON.stringify(o); }
module.exports = { reach, tap, enter, openBench, talk, hash, hintOf, patch, noFolk };
