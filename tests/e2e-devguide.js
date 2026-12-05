/* 《山海錄》DEV-GUIDE-a 引導框架與門路頁 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devguide.js [--shots]
 *   --shots  另存截圖（1280×720）存到 docs/evidence/shots-devguide-a/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-GUIDE.md 第 3、4 節、第 8 節驗收 3、4（規則逐條）、5、6、7（跨局鑰匙）、9、11；4.6「登記即出現」與載入檢查給之後的包沿用。
 * 跨局鑰匙 localStorage「shanhailu.guide」：測完清掉。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const WANT_SHOTS = process.argv.includes('--shots'); // DEV-FIX-PLAY：不帶就不覆寫版控裡的截圖（照 e2e-worldmap.js）
const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devguide-a');
const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, S = G.state, K = G._k, D = window.SHL_DATA, GD = window.SHL_GUIDE, TM = G.Time, W = D.GUIDE.WAYS;'
  + 'const at = (d, h) => { S.t = (d - 1) * 1440 + (h === undefined ? 10 : h) * 60; };'
  + 'const clean = () => { delete S.guide; S.event = null; S.scene = "town"; S.townTab = null; S.say = null; GD.X(); };'
  + 'const town = (id) => { S.combat = null; S.event = null; K.enterNode(id); K.commit(); };'
  + 'const mute = () => Object.keys(W).forEach((k) => { S.guide.h[k] = S.guide.h[k] || [1, "self"]; });' // 現有條目都當聽說過：只剩測試臨時加的會被講
  + 'const way = (id) => document.querySelector("[data-testid=gd-way-" + id + "]");'
  + 'const lastLog = (n) => S.log.slice(-(n || 1)).map((l) => l.text).join("｜");'
  + 'const tip = () => { const TK = window.SHL_TALK; TK.open(); TK.act("lv:talk"); TK.act("lv:tip"); K.commit(); };'; // UI-D：「說來聽聽」「沒興趣」在掌櫃圖示環 對話 → 打點 那一層
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  if (WANT_SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = (n) => (WANT_SHOTS ? page.screenshot({ path: path.join(SHOTS, n) }) : null);
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  await page.goto(URL);
  await page.waitForSelector('[data-testid=town]');

  // ================= 1. 載入檢查（4.5）＋別包的登記接得上（4.6） =================
  const a1 = await ev(page, `const r = {};
    r.err = GD.check(W); r.ids = Object.keys(W).join();
    r.casino = ['an_bj', 'an_seat', 'an_slot'].every((k) => W[k] === D.CASINO_WAYS[k]);
    r.bad = GD.check({
      g_kid: { life: 'an', dark: true, text: '找個孩子帶路。', done: { ev: 'x' } },
      g_preach: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { rumor: ['做這種事沒良心。'] } },
      g_nine: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { visit: { who: '路人', at: 'road', line: '九尾樓在收人。' } } },
      g_sys: { life: 'roam', text: '聲望 +1。', done: { ev: 'x' } },
      g_miss: { life: 'roam', done: { ev: 'x' } },
      g_seat: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { visit: { who: 'seat_nobody', line: '嗯。' } } },
      g_ref: { life: 'roam', text: '一句話。', done: { ev: 'x' }, next: ['g_none'] },
      g_c1: { life: 'roam', text: '一句話。', done: { ev: 'x' }, next: ['g_c2'] }, g_c2: { life: 'roam', text: '一句話。', done: { ev: 'x' }, next: ['g_c1'] },
    });
    return r;`);
  check('[4.5] 載入檢查：第一批 56 條（DEV-GUIDE-c，含 a 包的 5 條）＋骰坊 3 條全部通過；主控台 0 錯', a1.err.length === 0 && errs.length === 0, { err: a1.err, errs });
  check('[4.6] 骰坊 D.CASINO_WAYS（an_bj、an_seat、an_slot）在載入時自動併進 D.GUIDE.WAYS（guide_data.js 在 casino_data.js 之前）', a1.casino && ['yi_cai', 'yi_lu', 'yi_hei', 'jiang_ore', 'jiang_kiln'].every((k) => a1.ids.split(',').includes(k)), a1.ids);
  const bad = a1.bad.join('\n');
  check('[8.9] 故意違規各自報錯：暗路含「孩」、台詞含「良心」、台詞含「九尾樓」、系統用語、缺欄位、職位不存在、指到不存在、有環',
    /g_kid.*孩/.test(bad) && /g_preach.*良心/.test(bad) && /g_nine.*九尾樓/.test(bad) && /g_sys.*聲望/.test(bad) && /g_miss.*缺/.test(bad) && /g_seat.*職位不存在/.test(bad) && /g_ref.*g_none/.test(bad) && /有環/.test(bad), a1.bad);

  // ================= 2. 登記即出現（8.3）：臨時 add 一條只有 life、text、done、how.rumor 的 =================
  const a2 = await ev(page, `clean(); at(2); const r = {};
    r.err = GD.add({ t_new: { life: 'roam', text: '鎮西有條小路通到河邊。', done: { ev: 'guide.test' }, how: { rumor: ['聽說鎮西那條小路走到底是河，有人在那裡撈東西。'] } } });
    town('huiyao'); G.setTab('hy_inn'); r.tries = 0;
    while (!S.guide.h.t_new && r.tries < 30) { r.tries++; S.freeRumor = {}; S.silver = 100; S.rumors = []; G.hearRumor(); }
    r.h = S.guide.h.t_new; r.log = S.log.slice(-3).map((l) => l.text).join('｜'); r.say = S.say && S.say.text; r.slots = S.rumors.length;
    G.setJournalTab('way'); G.setOverlay('journal'); r.row = !!way('t_new'); r.rowTxt = way('t_new') && way('t_new').textContent;
    TM.emit('guide.test', {}); K.commit(); r.done = way('t_new') && way('t_new').classList.contains('done'); r.d = S.guide.d.t_new;
    r.again = GD.rumorOf(); G.setOverlay('journal');
    return r;`);
  check('[8.3] 登記即出現：客棧聽傳聞聽得到它（日誌「聽來一則門路傳聞」、說話框照舊），記成聽說、來源是客棧老闆', a2.err.length === 0 && a2.h && /^rumor:/.test(a2.h[1]) && /聽來一則門路傳聞：聽說鎮西/.test(a2.log) && /鎮西/.test(a2.say), a2);
  check('[3.3] 門路傳聞不佔 3 格', a2.slots === 0 || a2.tries > 1, { slots: a2.slots, tries: a2.tries });
  check('[8.3] 門路頁出現它（一句話＋客棧老闆說的＋第 2 日）；做到 done 會打勾', a2.row && /鎮西有條小路/.test(a2.rowTxt) && /說的・第 2 日/.test(a2.rowTxt) && a2.done && a2.d === 2, a2.rowTxt);
  check('[3.3] 已經聽說、做過的不再講（rumorOf 回 null）', a2.again === null, a2.again);

  // ================= 3. 傳聞：權重、滿格照賣、暗路、只留頁、spread 接口 =================
  const a3 = await ev(page, `const r = {}; clean(); delete W.t_new; mute();
    GD.add({ t_r: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { rumor: ['一句傳聞。'] } } });
    at(5); r.w5 = GD.rumorOf(); at(11); r.w11 = GD.rumorOf();
    GD.add({ t_dark: { life: 'an', dark: true, text: '暗一句。', done: { ev: 'x' }, how: { rumor: ['暗的傳聞。'] } } }); delete W.t_r;
    at(6); r.dark6 = GD.rumorOf(); at(12); r.dark12 = GD.rumorOf();
    // 滿 3 格時照樣賣門路
    at(12); town('huiyao'); G.setTab('hy_inn'); S.freeRumor = {}; S.silver = 100; while (S.rumors.length < 3) K.addRumor('cache', 'guyao', 'true');
    G.hearRumor(); r.full = !!S.guide.h.t_dark; r.slots = S.rumors.length; delete W.t_dark;
    S.freeRumor = {}; const n = S.log.length; G.hearRumor(); r.fullNo = /太多/.test(lastLog());
    // 只留頁：不帶路
    GD.add({ t_r2: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { rumor: ['一句傳聞。'] } } });
    GD.uiAct('opt:2'); r.opt2 = GD.rumorOf(); GD.uiAct('opt:0'); r.opt0 = !!GD.rumorOf(); delete W.t_r2;
    // spread（給別包：例 骰坊大贏）
    S.rumors = []; GD.spread('骰坊昨夜有人開了飛車，整條巷子都聽見了。', 10, 'houxiang'); r.sp = GD.rumorOf();
    let k = 0; while (S.guide.sp.length && k++ < 30) { S.freeRumor = {}; S.silver = 100; S.rumors = []; G.hearRumor(); } r.spLog = S.log.slice(-k).map((l) => l.text).join('｜'); S.rumors = []; r.spAfter = GD.rumorOf(); r.spSlots = S.say.text === '骰坊昨夜有人開了飛車，整條巷子都聽見了。' ? 0 : -1;
    GD.spread('過期的。', 2); at(15); r.spGone = GD.rumorOf();
    return r;`);
  check('[3.3] 權重：第 1–10 日 70、之後 35', a3.w5 && a3.w5.w === 70 && a3.w11 && a3.w11.w === 35, [a3.w5, a3.w11]);
  check('[3.3、Q7 乙] 暗路門路：第 7 日以前不講；之後權重再乘 0.5', a3.dark6 === null && a3.dark12 && a3.dark12.w === 17.5, [a3.dark6, a3.dark12]);
  check('[3.3] 傳聞滿 3 格：有可講的門路照樣賣（不佔格）；沒有時照舊說「記得太多」', a3.full && a3.slots === 3 && a3.fullNo, a3);
  check('[3.7] 選單「只留頁」：傳聞不帶路（rumorOf 回 null，題材抽法跟沒有門路時一樣）；切回全開又有', a3.opt2 === null && a3.opt0, a3);
  check('[接口] SHL_GUIDE.spread(text, days, node)：之後幾日可從「門路」題材講出來一次，不佔格；過期就沒了', a3.sp && /骰坊昨夜/.test(a3.spLog) && a3.spAfter === null && a3.spSlots === 0 && a3.spGone === null, a3);

  // 只留頁＝題材分布跟沒有門路題材時逐則相同（同種子兩頁比）
  const seq = async (opt2) => {
    const p = await browser.newPage(); await p.goto(URL); await p.waitForSelector('[data-testid=town]');
    const out = await ev(p, `${opt2 ? 'GD.uiAct("opt:2");' : 'GD.rumorOf = () => null;'} GD.add({ t_q: { life: 'roam', text: '一句話。', done: { ev: 'x' }, how: { rumor: ['一句傳聞。'] } } });
      town('huiyao'); G.setTab('hy_inn'); const o = []; for (let i = 0; i < 20; i++) { S.freeRumor = {}; S.silver = 100; S.rumors = []; G.hearRumor(); o.push(S.say.text); } GD.uiAct('opt:0'); return o.join('｜');`);
    await p.close(); return out;
  };
  const sq2 = await seq(true), sq0 = await seq(false);
  check('[8.5] 關掉引導（只留頁）時，20 則傳聞與沒有門路題材時逐則相同（同種子）', sq2 === sq0 && sq2.length > 0, sq2.slice(0, 60));

  // ================= 4. 閒談（4.7）：既有第 i 句、插句 =================
  const a4 = await ev(page, `const r = {}; clean(); at(3); town('huiyao'); G.setTab('hy_apoth'); S.talk.np_baizhu = 0;
    r.see = S.guide.h.yi_cai && S.guide.h.yi_cai[1]; delete S.guide.h.yi_cai;
    G.talk('np_baizhu'); r.talk0 = S.guide.h.yi_cai && S.guide.h.yi_cai[1];
    GD.add({ t_talk: { life: 'yi', text: '藥鋪後院在曬藥。', done: { ev: 'x' }, how: { talk: { npc: 'np_baizhu', line: '後院的藥在曬，你幫我翻一翻，晚點分你兩株。', need: { day: 3 } } } } });
    const i0 = S.talk.np_baizhu; G.talk('np_baizhu'); r.ins = S.say.text; r.idx = S.talk.np_baizhu === i0; r.insH = S.guide.h.t_talk && S.guide.h.t_talk[1];
    G.talk('np_baizhu'); r.back = S.say.text; r.idx2 = S.talk.np_baizhu === i0 + 1; delete W.t_talk;
    return r;`);
  check('[3.1、2.3] 看見：第一次進藥鋪＝採藥（自己看見的）', a4.see === 'see', a4.see);
  check('[4.7] 閒談既有句：藥師第 1 句講到就記成聽說（talk:np_baizhu）', a4.talk0 === 'talk:np_baizhu', a4.talk0);
  check('[4.7] 插句：條件成立時插在那人閒談最前面（不推進原本的輪替），講過一次就回到原本的輪替', /後院的藥在曬/.test(a4.ins) && a4.idx && a4.insH === 'talk:np_baizhu' && !/後院/.test(a4.back) && a4.idx2, a4);

  // ================= 5. 建築上門（3.2）：說話框、兩顆鈕、回絕、15 日後再來、兩次回絕不再來 =================
  const a5 = await ev(page, `const r = {}; clean(); at(4); town('huiyao'); S.pack.forEach((x, i) => { if (x && x.k === 'herb_zx') S.pack[i] = null; });
    G.setTab('hy_apoth'); r.none = !S.guide.pv; G.setTab(null);
    G._debug.addItem({ k: 'herb_zx', n: 2 }); G.setTab('hy_apoth'); tip();
    r.say = S.say.text; r.btns = Array.from(document.querySelectorAll('[data-a=guide]')).map((b) => b.textContent).join('|'); r.log = lastLog();
    return r;`);
  await shot('devguide-01-bld-visit.png');
  const a5b = await ev(page, `const r = {}; tip(); document.querySelector('[data-testid=gd-no]').click(); r.no = S.guide.no.yi_lu; r.h = !!S.guide.h.yi_lu; r.say = S.say.text; r.btn = !!document.querySelector('[data-testid=gd-no]');
    G.setTab(null); at(10); G.setTab('hy_apoth'); r.d10 = !!S.guide.pv; G.setTab(null);
    at(19, 10); G.setTab('hy_apoth'); r.d19 = S.guide.pv && S.say.text; tip(); document.querySelector('[data-testid=gd-no]').click(); G.setTab(null);
    at(40, 10); G.setTab('hy_apoth'); r.d40 = !!S.guide.pv; r.no2 = S.guide.no.yi_lu;
    G.setJournalTab('way'); G.setOverlay('journal'); r.mark = way('yi_lu') && /回絕過/.test(way('yi_lu').textContent); G.setOverlay('journal');
    return r;`);
  check('[3.2] 沒帶兩株止血草不來；帶了走進藥鋪：說話框先說藥師的話，多兩顆「說來聽聽」「沒興趣」，日誌寫名字與那句話', a5.none && /爐子空著/.test(a5.say) && a5.btns === '說來聽聽|沒興趣' && /邵|藥師/.test(a5.log) && /爐子空著/.test(a5.log), a5);
  check('[3.2] 「沒興趣」：照樣記成聽說、記回絕；15 日內不再來；滿 15 日換第二句；第二次回絕後不再來（同一條最多 2 次）；頁上標「回絕過」',
    a5b.h && a5b.no && a5b.no[1] === 1 && !a5b.btn && !a5b.d10 && a5b.d19 === '爐子還空著。' && !a5b.d40 && a5b.no2[1] === 2 && a5b.mark, a5b);

  // 說來聽聽：設目的地；節流
  const a6 = await ev(page, `const r = {}; clean(); mute(); at(5, 9); town('huiyao');
    GD.add({ t_v: { life: 'yi', text: '藥林深處有毒藤。', done: { ev: 'x' }, go: { node: 'qingwu' }, gift: { item: ['herb_zx', 1] }, how: { visit: { who: 'seat_hy_apoth', line: '毒藤值錢，袖口紮緊。' } } },
    });
    S.guide.d.yi_lu = 1; S.guide.h.yi_lu = [1, 'self'];
    const herb = K.countItem('herb_zx'); G.setTab('hy_apoth'); r.first = S.guide.pv && S.guide.pv.id; GD.uiAct('yes'); r.dest = S.dest; r.yes = S.say.text; r.gift = K.countItem('herb_zx') - herb;
    GD.add({ t_v2: { life: 'yi', text: '藥鋪收清心葉。', done: { ev: 'x' }, how: { visit: { who: 'seat_hy_apoth', line: '清心葉也收。' } } },
      t_v3: { life: 'yi', text: '藥鋪收毒藤。', done: { ev: 'x' }, how: { visit: { who: 'seat_hy_apoth', line: '毒藤也收。' } } } });
    G.setTab(null); S.t += 60; G.setTab('hy_apoth'); r.gap = !!S.guide.pv; G.setTab(null);
    S.t += 8 * 60; G.setTab('hy_apoth'); r.day1 = !!S.guide.pv; G.setTab(null);
    at(6, 9); G.setTab('hy_apoth'); r.next = !!S.guide.pv; G.setTab(null);
    ['t_v', 't_v2', 't_v3'].forEach((k) => delete W[k]); S.dest = null; S.destBld = null;
    return r;`);
  check('[3.2] 「說來聽聽」：記成聽說、把目的地設到指向（玩家自己決定走不走）、附一次小東西（Q6 乙）', a6.first && a6.dest === 'qingwu' && /目的地設在青霧藥林/.test(a6.yes) && a6.gift === 1, a6);
  check('[3.2] 節流：兩次之間至少隔 8 小時；第 4 日以後每日最多 1 次', !a6.gap && !a6.day1 && a6.next, a6);
  const a6b = await ev(page, `const r = {}; clean(); at(2, 6); town('huiyao');
    GD.add({ t_e1: { life: 'yi', text: '一。', done: { ev: 'x' }, how: { visit: { who: 'seat_hy_apoth', line: '一。' } } }, t_e2: { life: 'yi', text: '二。', done: { ev: 'x' }, how: { visit: { who: 'seat_hy_apoth', line: '二。' } } }, t_e3: { life: 'yi', text: '三。', done: { ev: 'x' }, how: { visit: { who: 'seat_hy_apoth', line: '三。' } } } });
    let n = 0; for (let h = 6; h < 22; h += 1) { at(2, h); G.setTab('hy_apoth'); if (S.guide.pv) n++; G.setTab(null); } r.early = n;
    at(3, 23); G.setTab('hy_apoth'); r.night = !!S.guide.pv; G.setTab(null);
    // 出缺、有仇不來
    const N = window.SHL_NPC; at(8, 10); const p = N.holderOf('seat_hy_apoth'); N.relSet(p, (x) => { x[2] = 60; }, 'test'); G.setTab('hy_apoth'); r.chou = !!S.guide.pv; G.setTab(null); N.relSet(p, (x) => { x[2] = 0; }, 'test');
    r.adult = D.NPC.ACT.guide_visit;
    ['t_e1', 't_e2', 't_e3'].forEach((k) => delete W[k]);
    return r;`);
  check('[3.2] 第 1–3 日每日最多 2 次；22:00–05:00 不來', a6b.early === 2 && !a6b.night, a6b);
  check('[3.2、SPEC-CHILD] 有仇的人不來；上門登記成 adult 動作（過 SHL_NPC.pickable）', !a6b.chou && a6b.adult === 'adult', a6b);

  // ================= 6. 進鎮上門（事件面板）與路上上門（路上事件池） =================
  const a7 = await ev(page, `const r = {}; clean(); at(9, 9); town('qingwu');
    TM.emit('gather.done', { loc: 'chishi', kind: 'ore', item: 'ore_fe', n: 1 }); r.ore = S.guide.d.jiang_ore; K.commit();
    town('huiyao'); r.scene = S.scene; r.ev = S.event && S.event.dyn && [S.event.dyn.title, S.event.dyn.text].join('｜');
    return r;`);
  await shot('devguide-02-town-visit.png');
  const a7b = await ev(page, `const r = {}; G.eventChoose('yes'); r.res = S.event && S.event.result; G.eventDone(); r.back = S.scene + ':' + S.townTab; r.h = S.guide.h.jiang_kiln && S.guide.h.jiang_kiln[1]; return r;`);
  check('[3.2] 做過「挖礦」（gather.done kind ore）就算做過；回到灰窯進鎮：事件面板，標題是老礦工，兩個選項', a7.ore === 9 && a7.scene === 'event' && /老礦工/.test(a7.ev) && /窯幫缺人/.test(a7.ev), a7);
  check('[3.2] 面板選「說來聽聽」→ 結果一句；「繼續」回到街上；記成聽說（visit:seat_hy_miner）', /記下/.test(a7b.res) && a7b.back === 'town:null' && a7b.h === 'visit:seat_hy_miner', a7b);
  const a8 = await ev(page, `const r = {}; clean(); mute(); delete S.guide.h.yi_hei; at(12, 9); town('chakou'); const DY = window.SHL_DYN;
    r.pool0 = (DY.roadPool([], 'duyin') || []).some((p) => p.key === 'guide');
    S.guide.d.yi_lu = 1; S.guide.h.yi_lu = [1, 'self']; G._debug.addItem({ k: 'pot_hp', n: 3 });
    r.pool1 = (DY.roadPool([], 'duyin') || []).find((p) => p.key === 'guide');
    DY.startRoad([{ key: 'guide', w: 1 }], 'duyin', []); K.emit(); r.ev = S.event && [S.event.dyn.title, S.event.dyn.text, S.event.dyn.opts.map((o) => o.label).join('/')].join('｜'); r.dk = S.guide.dk;
    return r;`);
  await shot('devguide-03-road-visit.png');
  const a8b = await ev(page, `const r = {}; G.eventChoose('no'); r.res = S.event.result; G.eventDone(); r.loc = S.loc; r.no = S.guide.no.yi_hei;
    at(15, 9); r.dark7 = (window.SHL_DYN.roadPool([], 'duyin') || []).some((p) => p.key === 'guide'); return r;`);
  check('[3.2] 路上：條件不成立時路上事件池裡沒有它；成立（做過煉藥、身上 3 瓶金創藥水、第 7 日後）時有，權重 2', !a8.pool0 && a8.pool1 && a8.pool1.w === 2, a8);
  check('[3.2] 路上上門用事件面板：標題是那個人（沒名字的寫身分）、一段話、兩個選項；記下暗路上門的日', /攤主的夥計/.test(a8.ev) && /多給三成/.test(a8.ev) && /說來聽聽\/沒興趣/.test(a8.ev) && a8.dk === 12, a8);
  check('[3.2、Q7 乙] 回絕後照常抵達；暗路上門 7 日內不再來', /搖搖頭/.test(a8b.res) && a8b.loc === 'duyin' && a8b.no[1] === 1 && !a8b.dark7, a8b);

  // ================= 7. 門路頁（3.4）與記事小點、圖譜 =================
  const a9 = await ev(page, `const r = {}; clean(); at(2); town('huiyao');
    r.dot0 = !!document.querySelector('[data-testid=gd-dot]');
    GD.hear('yi_cai', 'talk:np_baizhu'); GD.hear('jiang_ore', 'see'); K.commit(); r.dot1 = !!document.querySelector('[data-testid=gd-dot]');
    GD.done('jiang_ore'); K.commit();
    G.setJournalTab('way'); G.setOverlay('journal'); K.emit(); r.dot2 = !!document.querySelector('[data-testid=gd-dot]');
    r.groups = Array.from(document.querySelectorAll('.gd-grp h3')).map((x) => x.textContent).join(); r.an = !!document.querySelector('[data-testid=gd-grp-an]');
    r.hintYi = (document.querySelector('[data-testid=gd-hint-yi]') || {}).textContent || '';
    return r;`);
  await shot('devguide-04-ways-nodark.png');
  const a9b = await ev(page, `const r = {}; GD.hear('yi_lu', 'self'); GD.hear('yi_hei', 'rumor:np_liu'); GD.done('yi_cai'); K.emit();
    r.an = !!document.querySelector('[data-testid=gd-grp-an]'); r.anHint = !!document.querySelector('[data-testid=gd-hint-an]');
    r.order = Array.from(document.querySelectorAll('[data-testid=gd-grp-yi] .gd-way')).map((x) => x.dataset.testid.slice(7)).join();
    r.groups = Array.from(document.querySelectorAll('.gd-grp h3')).map((x) => x.textContent).join();
    document.querySelector('[data-testid=gd-go-yi_hei]') && document.querySelector('[data-testid=gd-go-yi_hei]').click(); r.dest = S.dest;
    const q = document.querySelector('[data-testid=gd-go-yi_cai]'); if (q) q.click(); r.dest2 = S.dest;
    const bs = Array.from(document.querySelectorAll('.jtabs button')).map((b) => b.getBoundingClientRect()), box = document.querySelector('.overlay').getBoundingClientRect();
    r.tabs = Array.from(document.querySelectorAll('.jtabs button')).map((b) => b.dataset.testid.slice(5)).join();
    r.oneRow = bs.every((b) => Math.abs(b.top - bs[0].top) < 1) && bs.every((b, i) => !i || b.left >= bs[i - 1].right - 0.5) && bs[bs.length - 1].right <= box.right;
    return r;`);
  await shot('devguide-05-ways-dark.png');
  check('[3.4] 記事小點：有新門路的那一刻出現，開過門路頁就消失', !a9.dot0 && a9.dot1 && !a9.dot2, a9);
  check('[3.4] 依活法分組、空的組不顯示；做過一條的組排前面（匠作在行醫前）；暗路組在第一條暗路聽說前不出現', a9.groups === '匠作,行醫' && !a9.an, a9);
  check('[3.4、Q4 乙] 還有沒聽說的（need 已成立）：組底一行模糊字、不給數字', /門路沒聽人說起|不少門道/.test(a9.hintYi) && !/\d/.test(a9.hintYi), a9.hintYi);
  check('[3.4] 暗路聽說後整組出現、永遠不顯示「還有」；打勾的沉到組底', a9b.an && !a9b.anHint && /,yi_cai$/.test(a9b.order) && /暗路/.test(a9b.groups), a9b);
  check('[3.4] 點地點名＝把地圖目的地設到那裡（不自動走）', a9b.dest2 === 'qingwu', a9b);
  check('[3.4、8.6] 記事分頁 9 個：委託・傳聞・門路・見聞錄・圖譜・病・世間誌・地方・風物（DEV-WILD-a）；1280×720 一行不換行、不重疊', a9b.tabs === 'quest,rumor,way,codex,dex,sick,npc,favor,wild' && a9b.oneRow, a9b);

  const a10 = await ev(page, `const r = {}; G.setJournalTab('dex_peng'); K.emit(); r.subs = Array.from(document.querySelectorAll('.dextabs button')).map((b) => b.dataset.testid).join(); r.on = document.querySelector('[data-testid=jtab-dex]').className;
    G.Craft.knownList('fu').push('r_dingpo'); G.setJournalTab('dex_fu'); K.emit(); r.fu = !!document.querySelector('.jbody [data-testid=fu-dex]'); r.subs2 = Array.from(document.querySelectorAll('.dextabs button')).map((b) => b.textContent).join('|');
    G.setOverlay('char'); r.char = !!document.querySelector('[data-testid=fu-dex]'); G.setOverlay('char');
    return r;`);
  check('[3.4、Q2 甲] 藥典、食單、兵譜、皮譜併成「圖譜」一頁，頁內一排小鈕切換', a10.subs === 'jtab-dex_yao,jtab-dex_peng,jtab-dex_duan,jtab-dex_pi' && /on/.test(a10.on), a10);
  await ev(page, `G.setJournalTab('dex_fu'); G.setOverlay('journal'); return 1;`);
  await shot('devguide-06-dex-fu.png');
  await ev(page, `G.setOverlay('journal'); return 1;`);
  check('[handoff 2] 符譜從人物頁搬進圖譜（會符譜後多一顆「符譜」小鈕）；人物頁不再有符譜', a10.fu && /符譜/.test(a10.subs2) && !a10.char, a10);

  // ================= 8. 做過的各種寫法、骰坊的事件接上 =================
  const a11 = await ev(page, `const r = {}; clean(); at(20); town('huiyao');
    TM.emit('casino.bj', {}); r.bj = S.guide.d.an_bj && S.guide.h.an_bj[1];
    TM.emit('craft.done', { sk: 'yao', out: 'r_hp', q: 'white', signed: false }); K.commit(); r.lu = S.guide.d.yi_lu;
    TM.emit('law.deed', { id: 'fence_sell', loc: 'heitan' }); r.hei = S.guide.d.an_stall; r.deeds = S.guide.deeds.fence_sell;
    r.key = JSON.parse(localStorage.getItem('shanhailu.guide')); return r;`);
  check('[4.3] 做過：聽事件（骰坊 casino.bj、煉藥 craft.done）、law.deed（岔口收贓成交）；沒聽說就做到記「自己摸到的」', a11.bj === 'self' && a11.lu === 20 && a11.hei === 20 && a11.deeds === 1, a11);
  check('[3.7] 跨局鑰匙 shanhailu.guide 記下做過的條目', a11.key && a11.key.done.an_bj === 1 && a11.key.done.an_stall === 1, a11.key);

  // ================= 9. 存檔：舊檔補欄位、跨局鑰匙在 wipeSave 之後還在、lives、存檔大小 =================
  const a12 = await ev(page, `const r = {}; G.save(); const w = G.readRaw(); delete w.state.guide; localStorage.setItem(G.SAVE_KEY, JSON.stringify(w)); r.lives = GD.key().lives; return r;`);
  await page.goto(base + 'index.html?fx=0&walk=0');
  await page.waitForSelector('[data-testid=town]');
  const a12b = await ev(page, `const r = {}; r.before = !!S.guide; K.commit(); r.after = !!(S.guide && S.guide.h && S.guide.d); r.livesSame = GD.key().lives;
    G.wipeSave(); r.keyKept = !!localStorage.getItem('shanhailu.guide'); r.opt = (GD.uiAct('opt:1'), JSON.parse(localStorage.getItem('shanhailu.guide')).opt);
    G.restart(${SEED}, 'drifter'); K.commit(); r.lives2 = GD.key().lives; r.opt2 = GD.opt(); GD.uiAct('opt:0');
    // 待驗算 7：56 條全聽說全做過、40 筆里程碑、回絕 20 條
    // 編號照 5.2 的長度（roam_explore 這類 6–12 字）；來源照 5.2 的比例：上門 23（職位 id）、傳聞 14、閒談 16、其餘看見／自己
    const g = GD.X(), src = (i) => (i < 23 ? 'visit:seat_hy_apoth' : i < 37 ? 'rumor:np_liu' : i < 53 ? 'talk:np_baizhu' : 'see');
    for (let i = 0; i < 56; i++) { const id = ['yi_', 'roam_', 'jiang_', 'an_'][i % 4] + 'way' + i; g.h[id] = [120 + i, src(i)]; g.d[id] = 130 + i; if (i < 20) g.no[id] = [100 + i, 2]; }
    g.mile = {}; for (let i = 0; i < 40; i++) g.mile[Object.keys(D.GUIDE.LIFE)[i % 8] + '_' + (Math.floor(i / 8) + 1)] = 100 + i; // 里程碑編號照 4.4 的 yi_1
    r.size = JSON.stringify(g).length; return r;`);
  check('[4.4] 缺 S.guide 的舊存檔讀得進來、第一次結算補空的（不算新的一輩子）', !a12b.before && a12b.after && a12b.livesSame === a12.lives, [a12, a12b]);
  check('[3.7、8.7] wipeSave() 之後鑰匙還在；選單三檔存在鑰匙裡、跨局保留；重開一局 lives +1', a12b.keyKept && a12b.opt === 1 && a12b.opt2 === 1 && a12b.lives2 === a12.lives + 1, a12b);
  check('[待驗算 7] 56 條全聽說全做過、40 筆里程碑、回絕 20 條：JSON.stringify(S.guide).length ≤ 4,000', a12b.size <= 4000, a12b.size);
  console.log('INFO  待驗算 7：S.guide 大小 ' + a12b.size + ' 字元');

  // 選單三檔
  await ev(page, `G.setOverlay('menu'); return 1;`);
  const a13 = await ev(page, `return Array.from(document.querySelectorAll('[data-testid^=gd-opt-]')).map((b) => b.textContent + (b.classList.contains('gold') ? '*' : '')).join('|');`);
  check('[3.7、Q8 甲] 選單多一列「引導」三檔：全開（預設）／安靜／只留頁', a13 === '全開*|安靜|只留頁', a13);
  await ev(page, `G.setOverlay('menu'); return 1;`);

  check('console 0 error', errs.length === 0, errs.slice(0, 5));
  await page.evaluate(() => localStorage.removeItem('shanhailu.guide'));
  await browser.close(); srv.close();
  const pass = results.filter((r) => r.ok).length;
  console.log('\n結果：' + pass + '/' + results.length + ' PASS');
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
