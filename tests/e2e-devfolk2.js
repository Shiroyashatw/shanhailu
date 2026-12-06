/* DEV-FOLK2 驗收（docs/specs/handoff/DEV-FOLK2.md 第 3 節 1–9）：沒有姓名的人全部改成「有名字的人＋頭銜」
 * 用法：node tests/e2e-devfolk2.js
 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, FO = window.SHL_TOWNSFOLK, N = window.SHL_NPC, TK = window.SHL_TALK; let S = G.state;'
  + 'const SKIP = ["np_bone", "np_gd23_0", "np_yj02_0"]; const full = (p) => p.sur + p.given;'
  + 'const at = (loc, d, h) => { S.combat = null; S.event = null; S.overlay = null; S.townTab = null; S.street = null; S.say = null; S.t = d * 1440 + h * 60; K.enterNode(loc); K.emit(); };'
  + 'const q = (t) => document.querySelector("[data-testid=\\"" + t + "\\"]");'
  + 'const names = () => { const o = {}; Object.keys(D.NPCS).forEach((id) => { o[id] = N.labelText(id); }); return o; };'
  + 'G._debug.calmWx(true);';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=1&origin=drifter&fx=0';
  const browser = await chromium.launch(), errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await page.goto(base + '&fresh=1'); await page.waitForSelector('[data-testid=town]');

  // ---- 1：新局每一筆的名牌＝「頭銜　姓名」，姓名是系統產生的全名；同一個地點不重複 ----
  // 2026-12-06 鎮上只有斜視角：早市三攤的攤主是斜視角自己登記的（js/ui_localiso.js AREA.stalls，名字寫死在攤子上），不是系統產生的居民，不算
  const a1 = await ev(page, `const ISO = window.SHL_ISO ? Object.values(window.SHL_ISO._t.AREA).flatMap((a) => Object.keys(a.stalls || {})).map((b) => 'np_' + b) : [], bad = [], by = {};
    Object.keys(D.NPCS).forEach((id) => { if (SKIP.includes(id) || ISO.includes(id)) return; const s = N.seatOf(id), p = N.holderOf(id);
      if (!s || !p || !p.sur || !p.given || N.labelText(id) !== s.title + '　' + full(p)) { bad.push([id, N.labelText(id)]); return; }
      const k = s.place + '|' + full(p); by[k] = (by[k] || 0) + 1; });
    const dup = Object.keys(by).filter((k) => by[k] > 1);
    return { n: Object.keys(D.NPCS).length - ISO.length, bad, dup, folk2: Object.keys(D.SEATS).filter((x) => D.SEATS[x].byJob).length, places: SKIP.slice(1).map((id) => [D.NPCS[id].name, N.seatOf(id), FO.who(id)]) };`);
  check('驗收1 D.NPCS 每一筆（撿骨師、烽台、小祠除外）的名牌都是「頭銜　姓名」，同一個地點姓名不重複', a1.n === 72 && a1.folk2 === 32 && !a1.bad.length && !a1.dup.length, a1);
  check('驗收1 烽台、小祠是地方：沒有職位、名稱照舊、不當成人（沒有性情、背包）', a1.places.every((x) => x[1] === null && x[2] === null) && a1.places[0][0] === '烽台' && a1.places[1][0] === '小祠', a1.places);

  // ---- 2：開局那一位的頭像、年紀、性別、同姓 ----
  const a2 = await ev(page, `const out = { face: [], old: [], fem: [], kin: null };
    Object.keys(D.SEATS).filter((x) => D.SEATS[x].byJob || D.SEATS[x].anon || !D.SEATS[x].takesSurname).forEach((sid) => { const s = D.SEATS[sid]; if (s.fixed) return; const p = N.holderOf(s.npc);
      if (!p || !p.og || N.faceId(s.npc) !== s.npc) out.face.push(sid);
      if (/老/.test(s.title) && !/老礦工/.test(s.title) && N.ageOf(p) < 55) out.old.push([s.title, N.ageOf(p)]);
      if (/婆|婦|媳|娘|女兒/.test(s.title) && p.pres !== 'f') out.fem.push(s.title); });
    const a = N.holderOf('np_fz06_0'), b = N.holderOf('np_fz06_1'); out.kin = [full(a), full(b), N.ageOf(b)];
    out.ages = Object.keys(D.SEATS).filter((x) => D.SEATS[x].byJob && /老/.test(D.SEATS[x].title)).map((x) => D.SEATS[x].title + N.ageOf(N.holderOf(D.SEATS[x].npc)));
    return out;`);
  check('驗收2 開局那一位用原本的頭像（faceId＝npc id）；稱呼有「老」的 55 歲以上；女性稱呼是女性；寨主的女兒跟寨主同姓', !a2.face.length && !a2.old.length && !a2.fem.length && a2.kin[0][0] === a2.kin[1][0] && a2.kin[2] < 25, a2);

  // ---- 3：原本只有稱呼的七個 ----
  const a3 = await ev(page, `return ['np_miner', 'np_chiya', 'np_diye', 'np_ma', 'np_refugee', 'np_wounded', 'np_recruit'].map((id) => [id, N.labelText(id), full(N.holderOf(id))]);`);
  check('驗收3 老礦工、鴉首、骰爺、天星行商、尋人難民、傷兵、新兵：名牌有姓名', a3.every((x) => x[1].includes('　' + x[2])), a3);

  // 重畫不補人：開局之後畫面重畫、算名稱，人事表不動
  const a0 = await ev(page, `at('huiyao', 2, 10); const n0 = N._t.np().next, j0 = JSON.stringify(N._t.np().seats), r0 = S.rng; for (let i = 0; i < 3; i++) K.emit(); names(); return { same: N._t.np().next === n0 && JSON.stringify(N._t.np().seats) === j0 && S.rng === r0 };`);
  check('重畫、算名稱不補人、不動人事表', a0.same, a0);

  // ---- 4：三個人點開（UI-D：大對話面板改成圖示環；名字在 ring-name、頭銜在鈕的 hover、外貌性情在「查看」、背包在「下手→偷」）----
  // ring：開著的環讀出 姓名、頭銜、外貌、性情、背包（偷不到＝ring-steal 停用）；再「對話→閒聊」回一句（泡泡）
  const RING = `const ring = (npc) => { const d = q('ring'); if (!d) return null;
      const r = { name: q('ring-name').textContent, role: q('ring-talk').getAttribute('data-hov') };
      TK.act('lv:look'); const c = (q('ring-card') || {}).textContent || ''; r.look = c.includes(D.FOLK.STR.look); r.temper = (c.split(D.FOLK.STR.temper)[1] || '').trim();
      TK.act('lv:hand'); const st = q('ring-steal'); r.bag = !!st; r.steal = !!st && st.getAttribute('aria-disabled') === 'true';
      TK.act('lv:talk'); TK.act('chat'); const b = q('bubble-npc'); r.say = b ? Array.from(b.querySelectorAll('span')).map((e) => e.textContent).join('') : null;
      r.want = N.labelText(npc).split('　'); r.wantT = FO.temperText(FO.who(npc)); return r; };`;
  const talkIn = async (loc, bid, npc) => ev(page, RING + `at('${loc}', 3, 10); const o0 = FO.who('${npc}'), t0 = FO.temperText(o0); G.setTab('${bid}'); TK.open(); K.emit();
    const r = ring('${npc}'); if (!r) return { none: true, scene: S.scene, tab: S.townTab }; r.t0 = t0; TK.act('close'); G.setTab(null); return r;`);
  for (const [loc, bid, npc, what] of [['liepeng', 'liepeng_0', 'np_lietou', '野外分店（山獵盟獵棚）'], ['zz16', 'zz16_1', 'np_zz16_1', '村子（瘴口村村長）']]) {
    const r = await talkIn(loc, bid, npc);
    check('驗收4 ' + what + '：環上看得到頭銜與姓名、外貌、性情（沒見過面是「？」）、背包（偷不到）；閒聊回一句', r && !r.none && r.role.includes(r.want[0]) && r.name.includes(r.want[1]) && r.t0 === '？' && r.temper === r.wantT && r.temper !== '？' && r.look && r.bag && r.steal && r.say && r.say !== '……', r);
  }
  const r4 = await ev(page, RING + `at('huiyao', 3, 18); const t0 = FO.temperText(FO.who('np_miner')); G.streetTalk('np_miner'); K.emit();
    const r = ring('np_miner'); if (!r) return null; r.t0 = t0; r.fig = (q('npc-np_miner') || {}).textContent; r.full = N.labelText('np_miner'); G.streetClose(); return r;`);
  check('驗收4 鎮上原本匿名的（老礦工）：街上的名牌與環上都有姓名；外貌、性情、背包；閒聊回一句', r4 && r4.fig.includes(r4.full) && r4.name.includes(r4.want[1]) && r4.t0 === '？' && r4.temper !== '？' && r4.look && r4.bag && r4.say && r4.say !== '……', r4);

  // ---- 5：人不在了 ----
  const a5 = await ev(page, `const d = K.dayOf(S.t), out = {};
    [['np_zz16_1', 'pool'], ['np_miner', 'pool'], ['np_fz06_1', 'pool']].forEach(([npc, rule]) => { const s = N.seatOf(npc), p0 = N.holderOf(npc), n0 = full(p0);
      N._t.leave(s, p0, 'migrate', d); N.settle(s.town, d + 40); const p1 = N.holderOf(npc);
      out[npc] = { rule: s.succession, before: n0, after: p1 ? full(p1) : null, label: N.labelText(npc), vacant: N.vacant(npc) }; });
    out.chron = S.world.chron.slice(-6).map((r) => r.name).join('、'); return out;`);
  const ok5 = ['np_zz16_1', 'np_miner', 'np_fz06_1'].every((k) => a5[k].rule === 'pool' && a5[k].after && a5[k].after !== a5[k].before && a5[k].label.startsWith(a5[k].label.split('　')[0]) && a5[k].label.endsWith(a5[k].after) && !a5[k].vacant);
  check('驗收5 人遷走：村長、老礦工、寨主的女兒 40 天內從居民池補上新的人（新姓名、頭銜不變；親屬稱呼也補，店不會永久關門）', ok5, a5);

  // ---- 7：存檔、讀檔前後每個人的姓名一樣 ----
  const n7 = await ev(page, `K.save(); return names();`);
  await page.goto(base); await page.waitForSelector('[data-testid=town], [data-testid=map], [data-testid=wild]');
  const n7b = await ev(page, `return names();`);
  check('驗收7 存檔、讀檔前後每個人的名牌一樣', JSON.stringify(n7) === JSON.stringify(n7b), Object.keys(n7).filter((k) => n7[k] !== n7b[k]));

  // ---- 6：舊存檔（把新職位從存檔裡刪掉）讀進來：不報錯、當場補人、名牌都有姓名 ----
  await ev(page, `K.save(); const key = G.SAVE_KEY, w = JSON.parse(localStorage.getItem(key)), pp = JSON.parse(localStorage.getItem(key + '.people'));
    const NEW = Object.keys(D.SEATS).filter((x) => D.SEATS[x].byJob); NEW.forEach((x) => delete w.state.world.np.seats[x]);
    pp.list = pp.list.filter((o) => !NEW.includes(o.se)); localStorage.setItem(key, JSON.stringify(w)); localStorage.setItem(key + '.people', JSON.stringify(pp)); return NEW.length;`);
  const e0 = errs.length;
  await page.goto(base); await page.waitForSelector('[data-testid=town], [data-testid=map], [data-testid=wild]');
  const a6 = await ev(page, `const bad = Object.keys(D.SEATS).filter((x) => D.SEATS[x].byJob).filter((x) => !S.world.np.seats[x] || !N.holderOf(x) || !N.labelText(D.SEATS[x].npc).includes('　'));
    return { bad, sample: N.labelText('np_gd12_1') };`);
  check('驗收6 舊存檔（沒有新職位）讀進來不報錯；讀檔時就補上人，名牌都有姓名', !a6.bad.length && errs.length === e0, a6);

  // ---- 8：句子裡的稱呼 ----
  const a8 = await ev(page, `const bad = [];
    Object.keys(D.SEATS).forEach((sid) => { const s = D.SEATS[sid]; if (!s.npc || s.fixed || !D.NPCS[s.npc]) return; const nm = D.NPCS[s.npc].name, named = s.takesSurname && !s.anon;
      if (/undefined/.test(nm + N.labelText(s.npc)) || (!named && nm !== s.title) || (named && N.holderOf(s.npc) && nm !== full(N.holderOf(s.npc)))) bad.push([sid, nm]);
      const L = N.labelText(s.npc), f = N.holderOf(s.npc) ? full(N.holderOf(s.npc)) : ''; if (f && L.split(f).length > 2) bad.push([sid, L]); });
    const qs = { giver: 'np_miner' }, find = '找' + D.NPCS[qs.giver].name;
    const ch = S.world.chron.map((r) => r.name).filter((x) => !x || /undefined/.test(x));
    at('huiyao', 4, 18); G.streetTalk('np_miner'); G.talk('np_miner'); const lg = S.say && S.say.text; G.streetClose();
    return { bad, find, ch, lg, journal: /undefined/.test(N.journalHtml()) };`);
  check('驗收8 句子裡照舊寫頭銜（「找老礦工」、D.NPCS[*].name）；不出現 undefined、姓名不重複；世間誌沒有 undefined', !a8.bad.length && a8.find === '找老礦工' && !a8.ch.length && !a8.journal, a8);

  check('驗收9 全程沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  await browser.close(); srv.close();
  process.exit(fail ? 1 : 0);
})();
