/* 《山海錄》DEV-ART2-a 點位整合 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devart2a.js
 * 依據：docs/specs/SPEC-ART2.md 第 3 節、第 12 節驗收 1–5、7（點位整合不分水墨與否都生效）。
 *   第 3.2、3.3 節的歸屬表寫死在下面（AREA）；路網與時數用整合前（基準 5b4b6ac）的 70×70 指紋比對。 */
'use strict';
const { chromium } = require('playwright');
const { serve } = require('./lib-serve');

const SEED = 20261130;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
// 3.2、3.3：小地點 → 區（子場景、鎮內也在內）
const AREA = {
  yk11: 'chishi', yk12: 'chishi', yk06: 'chishi', yk08: 'chishi',
  yj13: 'qingwu', yj11: 'qingwu', yj12: 'qingwu', yj15: 'qingwu',
  fz02: 'fuzhao', fz04: 'fuzhao', fz06: 'fuzhao', fz07: 'fuzhao', gucao: 'fuzhao', fz03: 'fuzhao', dukou: 'fuzhao',
  liepeng: 'kugu', xunshou: 'kugu', sj05: 'kugu', sj02: 'kugu',
  sj10: 'liekou', sj15: 'liekou', yj02: 'chakou', heitan: 'chakou', gd21: 'chakou',
  gd12: 'huiyao', gd11: 'huiyao', gd19: 'yizhan', gd20: 'yizhan', gd22: 'yizhan',
  gd23: 'duyin', gd41: 'duyin', gd49: 'poxiao', fenchang: 'guyao', houxiang: 'duyin',
  zz21: 'zhangze', zz28: 'zhangze', zz31: 'zz16', zz19: 'zz13',
};
const HY_AREA = ['huiyao', 'yizhan', 'duyin', 'poxiao', 'shigu', 'yachao', 'chakou', 'qingwu', 'chishi', 'fuzhao', 'kugu', 'guyao', 'jiku', 'liekou', 'guzhong'];
const HY_GATE = ['gd40', 'yk09', 'luzhang'], HY_DARK = ['cangyan', 'yanlupeng', 'junpaizhan', 'shoupai'];
const HY_HEARD = ['duanluwo']; // DEV-EVIL-QQ：斷路幫窩（自成一區；不在整合前的 70 個地點裡）。DEV-WILD-a：不再隱藏，開局就在輿圖上
const ZZ_ON = ['zhenxi', 'zhangze', 'zz16', 'zz17', 'zz18', 'zz22', 'zz24', 'zz13', 'zz14', 'zz15'];
const ROUTE_FP = 1233514183; // 整合前（5b4b6ac）全部 70 個地點兩兩之間的路線（時數＋經過的點）指紋

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, ST = window.SHL_SITES, WM = window.SHL_WMAP; let S = G.state;'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.hp = G.maxHp(); S.food = 90; S.fat = 0; S.cold = 0; S.fire = false; S.dest = null; S.destBld = null; };'
  + 'const at = (loc) => { fresh(); S.townTab = null; K.enterNode(loc); };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const URL = base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0';
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');

  // ================= 驗收 2：歸屬（3.2、3.3 每一列） =================
  const a2 = await ev(page, `const AREA = ${JSON.stringify(AREA)}, bad = [];
    Object.keys(AREA).forEach((id) => { if (ST.areaOf(id) !== AREA[id]) bad.push(id + '→' + ST.areaOf(id)); });
    const self = ${JSON.stringify(HY_AREA.concat(HY_GATE, HY_DARK, HY_HEARD, ZZ_ON))}.filter((id) => ST.areaOf(id) !== id);
    const kinds = { gate: ${JSON.stringify(HY_GATE)}.concat(['zz13', 'zz14', 'zz15']).filter((id) => ST.areaKind(id) !== 'gate'), dark: ${JSON.stringify(HY_DARK)}.filter((id) => ST.areaKind(id) !== 'dark') };
    const all = Object.keys(D.NODES).filter((id) => !(id in AREA) && ST.areaOf(id) !== id);
    return { bad, self, kinds, all, n: Object.keys(D.NODES).filter((id) => !${JSON.stringify(HY_HEARD)}.includes(id)).length, heard: ${JSON.stringify(HY_HEARD)}.map((id) => !D.NODES[id].hidden && ST.areaKind(id)).join(), info: ST.INFO.yk11.area, town: ST.areaKind('houxiang') };`);
  check('[驗收 2] 3.2、3.3 的 39 個小地點（含子場景、後巷）歸屬照表', a2.bad.length === 0 && a2.info === 'chishi', a2.bad);
  check('[驗收 2] 區、關卡、暗路點自己就是一區（areaOf 回傳自己）；表外的 70 個地點沒有別的歸屬', a2.self.length === 0 && a2.all.length === 0 && a2.n === 70 && a2.heard === 'area', a2);
  check('[3.1] 關卡 6 個（灰窯原 3、第二區 3）、暗路點 4 個；後巷算鎮內', !a2.kinds.gate.length && !a2.kinds.dark.length && a2.town === 'town', a2.kinds);

  // ================= 驗收 1：輿圖上的點 =================
  const a1 = await ev(page, `S.loc = 'huiyao'; G.toMap(); const hy = () => WM.points().filter((p) => !D.NODES[p.id].reg).map((p) => p.id).sort();
    const r = { start: hy() };
    WM.setView({ cx: 157, cy: 150, z: 32 }, 0); r.z32 = Array.from(document.querySelectorAll('.mnode')).map((e) => e.dataset.v);
    r.spotDom = ['yk06', 'yk11', 'yk08', 'yk12'].filter((id) => document.querySelector('[data-testid=node-' + id + ']'));
    WM.setView({ cx: 152, cy: 136, z: 32 }, 0); r.alias = document.querySelectorAll('[data-testid^=snode-]').length;
    window.SHL_BLACK.unlockYanlu(); r.yanlu = hy();
    Object.keys(D.NODES).forEach((k) => { if (D.NODES[k].reg) S.known[k] = true; }); r.zz = WM.points().filter((p) => D.NODES[p.id].reg).map((p) => p.id).sort();
    r.wpt = Array.from(document.querySelectorAll('.wpt:not(.src)')).length;
    return r;`);
  check('[驗收 1] 灰窯原開局輿圖上 17 個點（15 區減鴉巢、古塚＋3 關卡＋斷路幫窩：DEV-WILD-a 不再隱藏）', a1.start.length === 17 && a1.start.includes('duanluwo') && HY_GATE.every((g) => a1.start.includes(g)) && !a1.start.includes('yachao'), a1.start);
  check('[驗收 1] 拉到最近一階（赤石廢礦）：小地點不再是輿圖上的點；鎮內別名不上輿圖', a1.spotDom.length === 0 && a1.z32.includes('chishi') && a1.alias === 0, a1);
  // 規格寫「多 2 個」；實際 black.js 的 unlockYanlu 把軍牌路照同一個條件一起解開（SPEC-03），所以是 4 個
  check('[驗收 1] 聽說鹽路後多 4 個暗路點（藏鹽谷、鹽驢棚＋軍牌路的軍牌路站、收牌攤，同一個條件）', a1.yanlu.length === 21 && HY_DARK.every((d) => a1.yanlu.includes(d)), a1.yanlu);
  check('[驗收 1] 第二區 10 個（鎮西城、瘴澤、三個村、瘴澤渡、亂葬崗、三道關）', JSON.stringify(a1.zz) === JSON.stringify(ZZ_ON.slice().sort()), a1.zz);

  // ================= 驗收 3：規則不變 =================
  const a3 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = 3 * 1440 + 600; const ids = Object.keys(D.NODES).filter((id) => !${JSON.stringify(HY_HEARD)}.includes(id)).sort(); ids.forEach((n) => (S.known[n] = true));
    let str = '', n = 0; ids.forEach((a) => { S.loc = a; ids.forEach((b) => { if (a === b) return; const e = G.route(a, b); n++; str += a + '>' + b + ':' + G.walkHours(e) + ':' + (e.stops || []).join(',') + ';'; }); });
    let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    const moved = Object.keys(D.NODE_AT).map((id) => [id, D.NODES[id].x, D.NODES[id].y, window.SHL_WORLD.POINTS[D.NODES[id].pt].x, window.SHL_WORLD.POINTS[D.NODES[id].pt].y]);
    return { n, h, moved: moved.filter((m) => m[1] !== m[3] || m[2] !== m[4]), nAt: moved.length };`);
  check('[驗收 3] 70 × 70 組路線與時數跟整合前完全相同（4,830 組指紋）', a3.n === 4830 && a3.h === ROUTE_FP, a3);
  check('[追加] 顯示位置另外指定（D.NODE_AT）的點，節點座標 x、y 照地圖點不動', a3.nAt >= 1 && a3.moved.length === 0, a3);
  // Q2 甲：區內走動不擲路上事件；跨區照舊（各 200 趟，同一時刻、同一天候）
  const q2 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); const trip = (from, to) => { let hit = 0, risk = 0; for (let i = 0; i < 200; i++) { at(from); S.t = 3 * 1440 + 600; S.silver = 999; S.scene = 'map'; G.selectDest(to); risk = G.travelPreview(to).risk; G.travel(); if (S.scene === 'event' || S.combat) hit++; } return { hit, risk: Math.round(risk * 1000) / 1000 }; };
    return { inA: trip('chishi', 'yk11'), inB: trip('huiyao', 'gd12'), cross: trip('chishi', 'yk09'), walk: ST.areaWalk('gd19', G.route('gd19', 'gd20')), crossWalk: ST.areaWalk('huiyao', G.route('huiyao', 'gd19')) };`);
  check('[驗收 3、Q2 甲] 區內走動（赤石廢礦→北坑、灰窯鎮→棚戶）200 趟一次路上事件都沒有；險值照舊算', q2.inA.hit === 0 && q2.inB.hit === 0 && q2.inA.risk > 0.1, q2);
  check('[驗收 3、Q2 甲] 跨區（赤石廢礦→礦坡稅卡）照舊擲：200 趟遇事次數落在險值的合理範圍', q2.cross.hit > 200 * q2.cross.risk * 0.5 && q2.cross.hit < 200 * q2.cross.risk * 1.6, q2.cross);
  check('[Q2 甲] 區內＝路線經過的點都在同一區（里碑→十里亭算；灰窯鎮→里碑跨到官道驛站不算）', q2.walk === true && q2.crossWalk === false, q2);

  // ================= 地方場景的小地點列、此地與目的地 =================
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const s1 = await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.t = 3 * 1440 + 600; at('chishi'); K.commit();
    const r = { btns: Array.from(document.querySelectorAll('[data-testid=spots] button')).map((b) => b.dataset.testid), on: (document.querySelector('[data-testid=spots] .on') || {}).dataset };
    const t0 = S.t, rng = K.rngState ? K.rngState() : null; document.querySelector('[data-testid=spot-yk11]').click(); r.loc = S.loc; r.dt = S.t - t0; r.scene = S.scene;
    r.btns2 = Array.from(document.querySelectorAll('[data-testid=spots] button')).map((b) => b.dataset.testid.slice(5) + (b.classList.contains('on') ? '*' : '')).join();
    at('huiyao'); K.commit(); r.town = Array.from(document.querySelectorAll('[data-testid=spots] button')).map((b) => b.dataset.testid.slice(5)).join();
    at('liekou'); K.commit(); r.dun = Array.from(document.querySelectorAll('[data-testid=spots] button')).map((b) => b.dataset.testid.slice(5)).join();
    at('fuzhao'); K.commit(); r.gucao0 = !!document.querySelector('[data-testid=spot-gucao]'); S.known.gucao = true; K.emit(); r.gucao1 = !!document.querySelector('[data-testid=spot-gucao]'); delete S.known.gucao;
    at('gd40'); K.commit(); r.gate = !!document.querySelector('[data-testid=spots]');
    return r;`);
  check('[4 地方場景] 赤石廢礦的小地點列：本區＋4 個小地點（spot-*），目前所在的亮著', s1.btns.join() === 'spot-chishi,spot-yk06,spot-yk08,spot-yk11,spot-yk12' && s1.on && s1.on.v === 'chishi', s1);
  check('[Q2 甲] 點小地點＝區內走動過去：花 0.5 小時、到了北坑、列裡換北坑亮', s1.loc === 'yk11' && s1.dt === 30 && s1.scene === 'wild' && /yk11\*/.test(s1.btns2), s1);
  check('[4] 城鎮（鎮外棚戶、東口稅卡）、地城門外（神骨堆、霧牆）也有小地點列；關卡沒有', s1.town === 'huiyao,gd11,gd12' && s1.dun === 'liekou,sj10,sj15' && !s1.gate, s1);
  check('[3.4] 沼蠱草棚（DEV-WILD-a 起不再隱藏）：還沒被引薦就在腐骨沼的小地點列裡，引薦後照舊', s1.gucao0 && s1.gucao1, s1);

  // ================= 驗收 4：存檔（人在礦道・北坑、目的地藥農棚） =================
  await ev(page, `at('yk11'); S.dest = 'yj15'; S.scene = 'map'; G.save();`);
  await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=worldmap]');
  const a4 = await ev(page, `WM.setView({ cx: 160, cy: 147, z: 16 }, 0);
    const cur = document.querySelector('.mnode.cur'), dst = document.querySelector('.mnode.dest'), lab = (id) => (document.querySelector('[data-testid=mlabel-' + id + ']') || {}).textContent || '';
    return { loc: S.loc, dest: S.dest, cur: cur && cur.dataset.testid, dst: dst && dst.dataset.testid, here: lab('chishi'), dl: lab('qingwu'), sub: (document.querySelector('[data-testid=mlabel-sub]') || {}).textContent, tags: Array.from(document.querySelectorAll('.here')).map((e) => e.textContent).join() };`);
  check('[驗收 4] 讀檔：人在北坑 → 「此地」標在赤石廢礦、名牌寫「赤石廢礦・礦道・北坑」', a4.loc === 'yk11' && a4.cur === 'node-chishi' && a4.here === '赤石廢礦・礦道・北坑' && /此地/.test(a4.tags), a4);
  check('[驗收 4] 目的地藥農棚 → 標在青霧藥林、名牌下一行「→藥農棚」', a4.dest === 'yj15' && a4.dst === 'node-qingwu' && a4.sub === '→藥農棚' && /青霧藥林/.test(a4.dl), a4);

  // ================= 驗收 5：門路（go.node 寫實際地點） =================
  await page.goto(URL); await page.waitForSelector('[data-testid=town]');
  const a5 = await ev(page, `const GD = window.SHL_GUIDE; D.GUIDE.WAYS.t_art2a = { life: Object.keys(D.GUIDE.LIFE)[0], text: '測試門路', go: { node: 'yk08' } };
    GD.hear('t_art2a', 'self'); G.setJournalTab('way'); G.setOverlay('journal'); K.emit();
    const a = document.querySelector('[data-testid=gd-go-t_art2a]'), r = { txt: a && a.textContent }; if (a) a.click(); r.dest = S.dest;
    r.plain = ST.fullName('chishi'); return r;`);
  check('[驗收 5] go.node: yk08 → goText「赤石廢礦・赤石礦戶」、點了目的地設成赤石礦戶；區本身照舊只寫區名', a5.txt === '→ 赤石廢礦・赤石礦戶' && a5.dest === 'yk08' && a5.plain === '赤石廢礦', a5);

  // ================= 3.4 動態地點：近點那一區旁的小旗 =================
  const d1 = await ev(page, `const DY = window.SHL_DYN; G.setOverlay(null); S.loc = 'huiyao'; G.toMap(); const s = DY.force('camp', Object.keys(DY.SLOTS).find((k) => DY.SLOTS[k].near === 'chishi')); s.known = 2; K.emit();
    WM.setView({ cx: 157, cy: 150, z: 24 }, 0); const f = document.querySelector('[data-testid=dflag-chishi]');
    const r = { flag: !!f, ids: f && f.dataset.ids, alone: !!document.querySelector('[data-testid=snode-' + s.id + ']'), id: s.id };
    if (f) f.click(); r.dest = S.dest; return r;`);
  check('[3.4] 已知的動態地點不再是獨立的點，改成赤石廢礦旁的小旗；點了設為目標、目的地是近點', d1.flag && d1.ids === d1.id && !d1.alone && d1.dest === 'chishi', d1);

  // ================= 驗收 7：不分水墨與否（只能看的點只留最高一級） =================
  const v7 = await ev(page, `G.setOverlay(null); S.dest = null; G.toMap(); WM.setView({ cx: 160, cy: 145, z: 16 }, 0);
    const pts = Array.from(document.querySelectorAll('.wpt:not(.src)')).map((e) => window.SHL_WORLD.POINTS[e.dataset.v].type);
    return { pts, bad: pts.filter((t) => !['大城', '城', '總壇'].includes(t)) };`);
  check('[驗收 7、3.4] 只能看的點只留城、總壇這一級', v7.bad.length === 0, v7);
  const ink = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await ink.goto(URL + '&ink=1'); await ink.waitForSelector('[data-testid=town]');
  const v7b = await ev(ink, `S.loc = 'huiyao'; G.toMap(); return new Promise((res) => setTimeout(() => { WM.setView({ cx: 160, cy: 145, z: 16 }, 0); res({ on: !!document.querySelector('.wmap.ink'), marks: Array.from(document.querySelectorAll('.mnode')).map((e) => e.dataset.v).sort(), pts: Array.from(document.querySelectorAll('.wpt:not(.src)')).length }); }, 1500));`);
  const v7a = await ev(page, `WM.setView({ cx: 160, cy: 145, z: 16 }, 0); return { marks: Array.from(document.querySelectorAll('.mnode')).map((e) => e.dataset.v).sort(), pts: Array.from(document.querySelectorAll('.wpt:not(.src)')).length };`);
  check('[驗收 7] 水墨開關不改點位：同一視野可點的點與只能看的點都一樣（水墨' + (v7b.on ? '開' : '載不起來、已退回') + '）', JSON.stringify(v7a.marks) === JSON.stringify(v7b.marks) && v7a.pts === v7b.pts, { v7a, v7b });
  await ink.close();

  check('沒有頁面錯誤', errs.length === 0, errs.slice(0, 3));
  await browser.close(); srv.close();
  const ok = results.filter((r) => r.ok).length;
  console.log('\n結果：' + ok + '/' + results.length + ' PASS');
  process.exit(ok === results.length ? 0 : 1);
})();
