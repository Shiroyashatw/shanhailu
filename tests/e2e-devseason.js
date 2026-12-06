/* 《山海錄》DEV-SEASON-1 季節表、產出、市價、獸潮 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-devseason.js [--shots]
 *   --shots  另存 1280×720 實機截圖至 docs/evidence/shots-devseason-1129/（可用環境變數 SHOTS_DIR 覆寫）
 * 依據：docs/specs/SPEC-SEASON.md 第 10 節屬於 DEV-SEASON-1 的第 1–5、8 條，加上 5.2 寒流過後、6.3 獸跡單、7.5 換季日誌與價格小字、11 截圖（冬天的店）。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = process.env.SHOTS_DIR ? path.resolve(ROOT, process.env.SHOTS_DIR) : path.join(ROOT, 'docs/evidence/shots-devseason-1129');
const WANT_SHOTS = process.argv.includes('--shots');
const SEED = 20261129;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
async function shot(page, name) {
  if (!WANT_SHOTS) return;
  await page.waitForTimeout(150);
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, name), clip: { x: 0, y: 0, width: 1280, height: 720 } });
  console.log('SHOT  ' + path.relative(ROOT, path.join(SHOTS, name)));
}

const PRE = 'const G = window.SHL, D = window.SHL_DATA, K = G._k, SE = window.SHL_SEASON, TM = window.SHL_TIME; let S = G.state;'
  + 'const T = (s, d, m) => (s * 30 + d - 1) * 1440 + (m === undefined ? 600 : m);'
  + 'const fresh = () => { S.combat = null; S.event = null; S.overlay = null; S.hp = G.maxHp(); S.food = 80; S.fat = 0; S.cold = 0; S.dead = null; S.world.tide = null; };'
  + 'const town = (loc, bid, t) => { fresh(); S.t = t; S.loc = loc; S.scene = "town"; S.townTab = null; G.setTab(bid); };'
  + 'const caps = (id, t) => { S.t = t; S.nodes = {}; return G.nodeState(id).pts; };';
const ev = (page, body) => page.evaluate('(() => {' + PRE + body + '})()');

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); require('./lib-bp').patch(page); // DEV-UI2-f：沒有 bp=flat 了，點建築裡的鈕之前先走到它所在的子頁
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + 'index.html?seed=' + SEED + '&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
  await ev(page, `G._debug.calmWx(true); G._debug.forceWeather('clear'); S.silver = 5000; return true;`);

  // ================= 表的格式 =================
  const f0 = await ev(page, `return { food: D.TIME.FOOD_MULT === D.SEASON.FOOD_MULT && D.TIME.FOOD_MULT.join(), dyn: D.DYN.SEASON === D.SEASON.REGION.default.DYN && JSON.stringify(D.DYN.SEASON), yld: JSON.stringify(D.SEASON.REGION.default.YIELD) };`);
  check('[表] D.TIME.FOOD_MULT、D.DYN.SEASON 改成引用季節表，數字不變（糧耗 1/1/1/1.25；獸巢 1/0.8/2/0.5、市集 1/1/1.5/0.5、遺跡 1/1/1.5/1）',
    f0.food === '1,1,1,1.25' && f0.dyn === '{"den":[1,0.8,2,0.5],"fair":[1,1,1.5,0.5],"relic":[1,1,1.5,1]}' && f0.yld === '{"herb":[1,0,0,-1],"ore":[0,0,0,0],"track":[0,0,1,0]}', f0);

  // ================= 驗收 1：只留既有三條規則時，nodeState 跟改動前相同 =================
  // 改動前（023c558 起的 game.js nodeState）：藥叢 春 +1／冬 −1、獸跡 秋 +1；這裡用同一條式子當對照
  const a1 = await ev(page, `SE.set(false); const bad = []; let n = 0;
    [0, 1, 2, 3].forEach((s) => Object.keys(D.WILDS).forEach((id) => { const got = caps(id, T(s, 10)); D.WILDS[id].points.forEach((p) => {
      let m = p.max + (p.kind === 'herb' ? (s === 0 ? 1 : s === 3 ? -1 : 0) : 0) + (p.kind === 'track' && s === 2 ? 1 : 0);
      if (p.every) m = got[p.id]; n++; if (got[p.id] !== Math.max(0, m)) bad.push(s + ':' + id + ':' + p.id + '=' + got[p.id] + '≠' + m); }); }));
    SE.set(true); return { n, bad };`);
  check('[驗收 1] _debug.season(false)（只有春藥 +1、冬藥 −1、秋獸跡 +1）：' + a1.n + ' 個點四季的上限與改動前相同', a1.n > 100 && a1.bad.length === 0, a1.bad.slice(0, 6));
  const a1b = await ev(page, `G._debug.season(false); const off = { p: SE.priceMult('bread', 'huiyao', T(3, 10)), a: SE.ambushMul('bug', 'qingwu', T(1, 10)), g: SE.tideGap(T(2, 10)), y: SE.yieldAdd({ kind: 'track', enemy: 'boar', max: 1 }, 'kugu', T(3, 10)) }; G._debug.season(true); return off;`);
  check('[驗收 1] 關掉時其餘中性：冬天乾餅倍率 1、夏天毒蟲伏擊 ×1、秋天獸潮間隔 ×1、冬天豬跡不扣', a1b.p === 1 && a1b.a === 1 && a1b.g === 1 && a1b.y === 0, a1b);

  // ================= 驗收 2：產出照表（4.1） =================
  const W2 = { // 點位 → [地點, 點, [春, 夏, 秋, 冬]]
    'YJ-11 止血草叢': ['yj11', 's1', [3, 2, 2, 1]], 'YJ-12 清心葉坡': ['yj12', 's1', [3, 2, 2, 1]], 'YJ-13 藥林鐵脈': ['yj13', 's1', [2, 2, 2, 2]],
    'YK-06 玄石': ['yk06', 's1', [1, 1, 1, 1]], 'YK-06 粗鐵': ['yk06', 's2', [1, 1, 1, 1]], 'YK-11 北坑': ['yk11', 's1', [2, 2, 2, 2]],
    'YK-12 粗鐵': ['yk12', 's1', [1, 1, 1, 1]], 'YK-12 赤銅': ['yk12', 's2', [1, 1, 1, 1]], 'FZ-03 毒藤叢': ['fz03', 's1', [1, 2, 1, 0]],
    'FZ-04 蛭腺': ['fz04', 's1', [1, 1, 1, 0]], 'FZ-04 蛭跡': ['fz04', 's2', [1, 1, 2, 0]], 'GD-41 亂石灘': ['gd41', 's1', [1, 1, 1, 1]],
    'SJ-10 神骨堆': ['sj10', 's1', [1, 1, 1, 1]], 'SJ-05 獸潮道口': ['sj05', 's1', [1, 1, 2, 1]],
    '枯骨獸徑 豬跡': ['kugu', 't2', [1, 1, 2, 0]], '腐骨沼 蛭跡': ['fuzhao', 't1', [2, 2, 3, 1]],
  };
  const a2 = await ev(page, `const W2 = ${JSON.stringify(W2)}, bad = [];
    Object.keys(W2).forEach((nm) => { const [id, pt, want] = W2[nm]; [0, 1, 2, 3].forEach((s) => { const v = caps(id, T(s, 12))[pt]; if (v !== want[s]) bad.push(nm + ' 季' + s + '=' + v + '≠' + want[s]); }); });
    const w = caps('fz04', T(3, 12)); return { bad, fz04w: w.s1 + w.s2 };`);
  check('[驗收 2] 11 個新採集點（14 個點）與枯骨獸徑豬跡、腐骨沼蛭跡：四季上限照 4.1 的表', a2.bad.length === 0, a2.bad);
  check('[驗收 2] 冬天沼蛭淺灘兩個點都是 0（冬天這裡什麼都沒有）', a2.fz04w === 0, a2);
  const a2b = await ev(page, `S.t = T(1, 5); const q = D.WILDS.qingwu.ambush.p * SE.ambushMul('bug', 'qingwu', S.t); S.t = T(3, 5); const q3 = D.WILDS.qingwu.ambush.p * SE.ambushMul('bug', 'qingwu', S.t), f3 = D.WILDS.fuzhao.ambush.p * SE.ambushMul('leech', 'fuzhao', S.t);
    S.t = T(0, 5); const ore = D.WILDS.chishi.ambush.p * SE.ambushMul(D.WILDS.chishi.ambush.enemy, 'chishi', S.t); return { q: Math.round(q * 100) / 100, q3: Math.round(q3 * 100) / 100, f3: Math.round(f3 * 100) / 100, ore };`);
  check('[4.1] 伏擊：青霧藥林毒蟲 夏 0.18、冬 0.06；腐骨沼沼蛭 冬 0.1；礦坑落石不變（0.1）', a2b.q === 0.18 && a2b.q3 === 0.06 && a2b.f3 === 0.1 && a2b.ore === 0.1, a2b);
  // 伏擊實際生效（走 gather 的判定）：把青霧藥林的基本機率暫時調成 0.5，夏天 ×1.5＝0.75、冬天 ×0.5＝0.25，各採 60 次數遇襲
  const a2c = await ev(page, `const A0 = D.WILDS.qingwu.ambush.p; D.WILDS.qingwu.ambush.p = 0.5;
    const run = (s) => { let n = 0; for (let i = 0; i < 60; i++) { fresh(); S.t = T(s, 7); S.loc = 'qingwu'; S.scene = 'wild'; S.nodes = {}; S.pack = new Array(G.bagCap()).fill(null); G.gather('herb'); if (S.combat) n++; S.combat = null; } return n; };
    const r = { summer: run(1), winter: run(3) }; D.WILDS.qingwu.ambush.p = A0; return r;`);
  check('[4.1] 伏擊倍率實際生效：基本 0.5 時夏天 60 次遇襲明顯多於冬天', a2c.summer > a2c.winter + 15, a2c);

  // ================= 驗收 8：新分區只填表 =================
  const a8 = await ev(page, `const b = { qw: caps('qingwu', T(0, 12)).h1, cs: caps('chishi', T(0, 12)).h1, ck: caps('chakou', T(0, 12)).h1 };
    D.SEASON.REGION.yj = { YIELD: { herb: [2, 0, 0, -1] } }; const a = { qw: caps('qingwu', T(0, 12)).h1, cs: caps('chishi', T(0, 12)).h1, ck: caps('chakou', T(0, 12)).h1, kuguW: caps('kugu', T(3, 12)).h1 };
    delete D.SEASON.REGION.yj; return { b, a, region: [SE.region('qingwu'), SE.region('chishi'), SE.region('huiyao')].join() };`);
  check('[驗收 8] 臨時加 yj 分區覆寫（藥 春 +2）：青霧藥林、野徑岔口春天藥叢再 +1，赤石廢礦（yk）不變；不改程式',
    a8.a.qw === a8.b.qw + 1 && a8.a.ck === a8.b.ck + 1 && a8.a.cs === a8.b.cs && a8.region === 'yj,yk,gd', a8);

  // ================= 驗收 3：市價照表（5.1、5.2） =================
  const a3 = await ev(page, `const P = D.SEASON.REGION.default.PRICE, bad = [], out = {};
    const mOf = (c, s, d) => (d >= 26 ? (P[c][s] + P[c][(s + 1) % 4]) / 2 : P[c][s]);
    const BUY = [['hy_market', 'bread', 'food'], ['hy_market', 'wood', 'fuel'], ['hy_market', 'tinder', 'fuel'], ['hy_market', 'salt', 'salt'], ['hy_market', 'pig_iron', 'iron'], ['hy_apoth', 'pot_hp', 'med'], ['dy_market', 'yam', 'food'], ['dy_market', 'smoked', 'pelt']];
    const SELL = [['hy_leather', 'hide', 'pelt'], ['dy_apoth', 'herb_zx', 'med'], ['hy_smith', 'ore_fe', 'iron'], ['dy_market', 'salt', 'salt'], ['hy_market', 'meat', 'food']];
    [0, 1, 2, 3].forEach((s) => [10, 28].forEach((d) => {
      BUY.forEach(([bid, k, c]) => { town(D.BUILDINGS[bid].place, bid, T(s, d)); const row = G.shopRows().find((r) => r.it.k === k); if (!row) return bad.push('沒上架 ' + bid + ':' + k);
        const dm = window.SHL_DYN ? window.SHL_DYN.priceMult(bid, k) : 1, sm = mOf(c, s, d), m = sm === 1 ? dm : Math.min(1.5, Math.max(0.75, sm * dm)); // 跟事件（入冬囤糧天星乾餅 ×1.2）相乘後夾 0.75–1.5
        const want = Math.max(1, Math.round(row.price / K.priceBonus() * m)), got = G.buyPrice(row); out['買' + k + s + '-' + d] = got; if (got !== want) bad.push('買 ' + k + ' 季' + s + ' 日' + d + '=' + got + '≠' + want); });
      SELL.forEach(([bid, k, c]) => { town(D.BUILDINGS[bid].place, bid, T(s, d)); const it = { k, n: 1 }, listed = G.shopRows().some((r) => r.it.k === k);
        const want = Math.max(1, Math.floor(K.priceTable()[k] * K.priceBonus() * G.buysHere(it) * mOf(c, s, d))), got = G.sellPrice(it); out['賣' + k + s + '-' + d] = got; if (!listed && got !== want) bad.push('賣 ' + k + ' 季' + s + ' 日' + d + '=' + got + '≠' + want); });
    }));
    return { bad, wood3: out['買wood3-10'], bread3: out['買bread3-10'], bread2: out['買bread2-10'], hide3: out['賣hide3-10'], herb3: out['賣herb_zx3-10'], yam: [0, 1, 2, 3].map((s) => out['買yam' + s + '-10']).join('/') };`);
  check('[驗收 3] 六類各挑貨、四季第 10 日與第 28 日買賣：價格＝5.2 公式（買四捨五入、賣捨去、第 26–30 日兩季平均）', a3.bad.length === 0, a3.bad.slice(0, 6));
  check('[驗收 3] 柴冬天 2 兩；糧先不吃季節（製作人 2026-11-30）：乾餅冬、秋都是 3 兩，山藥 天星關市四季 5；冬天獸皮賣皮匠鋪 11、止血草賣藥攤 6（5.3 的表）',
    a3.wood3 === 2 && a3.bread3 === 3 && a3.bread2 === 3 && a3.yam === '5/5/5/5' && a3.hide3 === 11 && a3.herb3 === 6, a3);
  const a3b = await ev(page, `town('huiyao', 'hy_inn', T(3, 10)); const s0 = S.silver; G.service('wood'); const winter = s0 - S.silver; town('huiyao', 'hy_inn', T(1, 10)); const s1 = S.silver; G.service('wood'); const summer = s1 - S.silver;
    S.t = T(3, 10); S.loc = 'chakou'; const PD = window.SHL_PEDDLER, pw = PD.price('bread'), sw = PD.shopPrice('bread'); S.t = T(1, 10); const ps = PD.price('bread');
    return { winter, summer, pw, ps, want: [Math.round(sw * 1.4), Math.round(sw * 1.4)] };`);
  check('[5.2] 客棧買柴：冬天 2 兩、夏天 1 兩；流浪商人的乾餅照乘季節（糧現在四季 ×1）', a3b.winter === 2 && a3b.summer === 1 && a3b.pw === a3b.want[0] && a3b.ps === a3b.want[1], a3b);
  // 季節 × 事件夾 0.75–1.5；寒流過後 3 日柴、驅寒湯再 ×1.25
  const a3c = await ev(page, `const clamp = Math.round(SE.priceMult('wood', 'huiyao', T(3, 10), 1.3) * 1.3 * 1000) / 1000, low = Math.round(SE.priceMult('salt', 'huiyao', T(1, 10), 0.8) * 0.8 * 1000) / 1000;
    G._debug.calmWx(false); let e = null;
    for (let d = 1; d <= 240 && !e; d++) { const x = TM.wxEventAt(T(0, d, 720)); if (x && x.kind === 'cold') e = x; }
    if (!e) return { clamp, low, none: true };
    const tAt = (wd) => wd * 1440 + 300 + 360, r = { clamp, low, strikeEnd: e.strikeEnd };
    r.inStrike = SE.coldAfter(tAt(e.strikeEnd)); r.after1 = SE.coldAfter(tAt(e.strikeEnd + 1)); r.after3 = SE.coldAfter(tAt(e.strikeEnd + 3)); r.after4 = SE.coldAfter(tAt(e.strikeEnd + 4));
    r.soup = Math.round(SE.priceMult('soup_qh', 'huiyao', tAt(e.strikeEnd + 1)) * 1000) / 1000; r.soupBefore = SE.priceMult('soup_qh', 'huiyao', tAt(e.strikeEnd));
    r.bread = SE.priceMult('bread', 'huiyao', tAt(e.strikeEnd + 1)) === SE.priceMult('bread', 'huiyao', tAt(e.strikeEnd)); G._debug.calmWx(true); return r;`);
  check('[5.2] 季節 × 事件夾 0.75–1.5（冬柴 1.5 × 事件 1.3 → 1.5；夏鹽 0.9 × 0.8 → 0.75）', a3c.clamp === 1.5 && a3c.low === 0.75, a3c);
  check('[5.2] 寒流過後 3 日（過後第 1–3 日）驅寒湯 ×1.25（冬藥 1.1 → 1.375），第 4 日起、來襲當天不加；其他貨不受影響', !a3c.none && !a3c.inStrike && a3c.after1 && a3c.after3 && !a3c.after4 && a3c.soup === 1.375 && Math.round(a3c.soupBefore * 1000) / 1000 === 1.1 && a3c.bread, a3c);

  // ================= 驗收 4：同店上限（tools/audit_resale.js 四季與過渡日） =================
  const r4 = [];
  for (const d of [10, 28, 40, 58, 70, 88, 100, 118]) {
    const out = execFileSync('node', [path.join(ROOT, 'tools/audit_resale.js'), String(d)], { encoding: 'utf8' });
    const m = out.match(/賺錢的 (\d+) 組/); r4.push(d + ':' + (m ? m[1] : '?'));
  }
  check('[驗收 4] 四季第 10 日與第 28 日（過渡日）：同店買進賣回都是 0 組賺錢', r4.every((x) => /:0$/.test(x)), r4.join(' '));

  // ================= 驗收 5：獸潮 =================
  const a5 = await ev(page, `const W = S.world, DY = window.SHL_DYN, out = [];
    [0, 1, 2, 3].forEach((s) => [3, 17].forEach((d) => { const day = s * 30 + d; W.tide = { town: 'huiyao', start: day - 2, end: day - 1, kills: 4, need: 4 }; S.quests = S.quests.filter((q) => q.kind !== 'tide');
      G._debug.worldTick(day); const raw = K.wri('tide-gap', day, 0, D.TIDE.gap[0], D.TIDE.gap[1]), gm = D.SEASON.REGION.default.TIDE_GAP[s] * (DY ? DY.off().tideGap : 1);
      const want = gm === 1 ? raw : Math.max(3, Math.round(raw * gm)); out.push({ s, day, raw, gm, got: W.next - day, want }); }));
    W.tide = null; return out;`);
  check('[驗收 5] 強制季節：獸潮間隔＝max(3, round(raw × 倍率))（春 1、夏 1.2、秋 0.7、冬 1.5）', a5.every((r) => r.got === r.want) && a5.some((r) => r.s === 3 && r.got > r.raw) && a5.some((r) => r.s === 2 && r.got < r.raw), a5.map((r) => r.s + ':' + r.raw + '→' + r.got + '/' + r.want).join(' '));
  const a5b = await ev(page, `const pick = (s) => { S.t = T(s, 10); S.world.tide = { town: 'huiyao', start: s * 30 + 10, end: s * 30 + 11, kills: 0, need: 4 }; const o = {}; for (let i = 0; i < 300; i++) { const e = K.localBeast('kugu'); o[e] = (o[e] || 0) + 1; } return o; };
    const w = pick(3), a = pick(2); S.world.tide = null; const RT = window.SHL_ROUTE; return { w, a, markW: RT.hunt.markLocs('boar', T(3, 10)).length, markA: RT.hunt.markLocs('boar', T(2, 10)).length, wolfW: RT.hunt.markLocs('wolf', T(3, 10)).length };`);
  check('[驗收 5] 冬天獸潮期間枯骨獸徑只遇得到狼（300 次全是灰髯狼）；秋天狼、豬都有', Object.keys(a5b.w).join() === 'wolf' && a5b.a.wolf > 0 && a5b.a.boar > 0, a5b);
  check('[6.3] 山獵盟獸跡單：冬天沒有豬跡的地點（豬的獵單不出，一律是狼）；秋天有', a5b.markW === 0 && a5b.markA > 0 && a5b.wolfW > 0, a5b);

  // ================= 7.5：換季日誌、價格旁小字（UI-SEASON 沒做時的退路） =================
  const a75 = await ev(page, `fresh(); S.loc = 'huiyao'; S.scene = 'town'; S.townTab = null; S.t = T(2, 30, 1380); G._debug.passTime(2); const lines = S.log.slice(-30).map((l) => l.text);
    const line = lines.find((x) => /^入冬了/.test(x)); return { line, s: TM.seasonOf(S.t), spring: SE.changeLine(0), summer: SE.changeLine(1) };`);
  check('[7.5] 入冬（冬第 1 日 00:00、人在鎮上）寫一行：漲價的類、藥叢少了、山豬沒了蹤影', a75.s === 3 && /^入冬了：藥價、皮價、柴價漲了；藥叢少了，.*山豬沒了蹤影/.test(a75.line || ''), a75);
  await ev(page, `town('huiyao', 'hy_market', T(3, 10, 720)); window.SHL_BP.go('shop'); K.commit(); return true;`);
  const a75b = await page.evaluate(() => { const G = window.SHL, rows = G.shopRows(), i = rows.findIndex((r) => r.it.k === 'wood'), j = rows.findIndex((r) => r.it.k === 'bag_travel'), el = document.querySelector('[data-testid=trade-good-' + i + '] .tw-sea'); return { tag: el && el.title, eq: !!document.querySelector('[data-testid=trade-good-' + j + '] .tw-sea'), pr: (document.querySelector('[data-testid=trade-good-' + i + '] .tw-pr') || {}).textContent }; });   // 2026-12-06 鎮上只有斜視角：灰窯的店是買賣視窗，季節小字在貨格的 .tw-sea（title＝同一句），價在 .tw-pr
  check('[7.5] 冬天天星分號：柴格子上寫「冬貴」、價 2；裝備不標', a75b.tag === '冬貴' && a75b.pr === '2' && !a75b.eq, a75b);
  await shot(page, 'devseason-01-winter-market.png');
  await ev(page, `town('huiyao', 'hy_market', T(1, 10, 720)); window.SHL_BP.go('shop'); K.commit(); return true;`);
  const a75c = await page.evaluate(() => { const rows = window.SHL.shopRows(), i = rows.findIndex((r) => r.it.k === 'salt'); const el = document.querySelector('[data-testid=trade-good-' + i + '] .tw-sea'); return el && el.title; });   // 斜視角：買賣視窗貨格的季節小字
  check('[7.5] 夏天天星分號：鹽寫「夏便宜」（糧不吃季節後，剩鹽的夏季是便宜的）', a75c === '夏便宜', a75c);
  await shot(page, 'devseason-02-summer-market.png');

  // ================= 收尾 =================
  check('[全程] 沒有 console 錯誤', errs.length === 0, errs.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
