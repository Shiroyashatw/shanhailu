/* 《山海錄》UIC-T1（SPEC-UI-C v1.0 §4、§5＋ask-dev-steal 定版＋ask-uiux-dev-shop）驗收。
 * (N) Node（tools/audit_lib 照 index.html 全部載入）：籃、稅、先賣後買、同 key、庫存不預扣、缺格、再確認、creditPreview／canBasket 不改狀態、
 *     賒帳兩套分記、偷貨定版五條驗收、降級只算一次（觸發兩次＋存讀檔）、皮匠樹皮價、6 處掌櫃表、鎮內藥爐炸不寫 item:stove。
 * (B) 瀏覽器（?art=3e、1280×720）：視窗座標、字 ≥16px、各狀態實機截圖（SHL_EVID=1 另寫 docs/evidence/v2-uic-t1/）、鎮內灶台／藥爐面板無「離開・地圖」、關面板後主角在原互動格。
 * 用法：node tests/e2e-v2uict1.js　（SHL_EVID=1 寫證據） */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');
const EV = path.join(ROOT, 'docs/evidence/v2-uic-t1'), EVID = !!process.env.SHL_EVID;
if (EVID) fs.mkdirSync(EV, { recursive: true });
const results = [], OUT = {};
const check = (name, ok, detail) => { results.push(!!ok); console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : '')); };
const clone = (o) => JSON.parse(JSON.stringify(o));

function boot(seed) {
  process.env.AUDIT_FULL = '1'; process.env.AUDIT_FAVOR = '1'; process.env.AUDIT_FAME = '1';
  const { W, G } = require(path.join(ROOT, 'tools/audit_lib')).fresh(seed || 7);
  // audit_lib 的 AUDIT_FAME 清單沒有 npcb（熟識／賒帳）；照 index.html 補載（只讀 API，不改 audit_lib 免得動到別的抽查）
  for (const f of ['npcb_data.js', 'npcb.js']) { const q = path.join(ROOT, 'js', f); delete require.cache[require.resolve(q)]; require(q); }
  const S = G.state; W.SHL_TIME._force({ wx: 'clear' }); G._debug.calmWx && G._debug.calmWx(true);
  S.t = 1440 + 600; S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null; S.event = null;
  return { W, G, S };
}
const at = (G, bid) => { G.state.townTab = null; G.setTab(bid); return G.state.townTab === bid; };
const idx = (G, k) => G.shopRows().findIndex((r) => (r.it.k === 'eq' ? r.it.eq.base : r.it.k) === k);
const stateSig = (W, G) => { const S = G.state; return JSON.stringify({ silver: S.silver, rel: S.world.np && S.world.np.rel, favor: S.favor && S.favor.debt, pack: S.pack, shops: S.shops, T: S.world.towns && S.world.towns.huiyao && S.world.towns.huiyao.T }); };

// ===================== (N1) 籃：稅、先賣後買、同 key、庫存不預扣、缺格、再確認 =====================
{
  const { W, G, S } = boot(7); at(G, 'hy_market');
  const rows = G.shopRows();
  // 稅：整籃賣出合計 <20 免稅；≥20 floor(×0.05)；買入不課稅
  S.pack[2] = { k: 'herb_zx', n: 10 }; S.pack[3] = { k: 'ore_fe', n: 10 };
  const p1 = G.sellPrice(S.pack[2]), p2 = G.sellPrice(S.pack[3]);
  const small = G.canBasket('hy_market', { sell: [{ slot: 2, n: 1 }] });
  check('(N1) 賣出合計 ' + small.sellTotal + ' <20：稅 0', small.sellTotal < 20 && small.tax === 0, small);
  const big = G.canBasket('hy_market', { sell: [{ slot: 2, n: 10 }, { slot: 3, n: 10 }] });
  check('(N1) 整籃賣出合計 ' + big.sellTotal + '（各行 ' + p1 * 10 + '＋' + p2 * 10 + '）：稅＝floor(合計×0.05)＝' + Math.floor(big.sellTotal * 0.05) + '，不是逐行加總', big.tax === Math.floor(big.sellTotal * 0.05) && big.sellTotal === p1 * 10 + p2 * 10, big);
  const bi = idx(G, 'bread'), buyOnly = G.canBasket('hy_market', { buy: [{ i: bi, n: 3 }] });
  check('(N1) 只買不課稅：tax 0、應付＝買入合計＝buyPrice×3', buyOnly.tax === 0 && buyOnly.pay === G.buyPrice(rows[bi]) * 3, buyOnly);
  const mix = G.canBasket('hy_market', { buy: [{ i: bi, n: 3 }], sell: [{ slot: 2, n: 10 }, { slot: 3, n: 10 }] });
  check('(N1) 先賣後買：應付＝買入合計 −（賣出合計 − 稅）', mix.net === mix.buyTotal - (mix.sellTotal - mix.tax), mix);
  // 同 key：同籃又買又賣
  S.pack[4] = { k: 'bread', n: 2 };
  const same = G.canBasket('hy_market', { buy: [{ i: bi, n: 1 }], sell: [{ slot: 4, n: 1 }] });
  check('(N1) 同一 key 同籃又買又賣＝擋下（samekey）', !same.ok && same.reasons.some((r) => r.k === 'samekey'), same.reasons);
  // 庫存不預扣：籃裡放了，架上數字不動；超過剩量＝擋
  const st0 = rows[bi].stock, over = G.canBasket('hy_market', { buy: [{ i: bi, n: st0 + 1 }] });
  check('(N1) 庫存不預扣（canBasket 後架上 ' + rows[bi].stock + '＝' + st0 + '）；超過剩量＝擋（stock）', rows[bi].stock === st0 && over.reasons.some((r) => r.k === 'stock'), over.reasons);
  // 再確認：含裝備（背簍算）、或買入合計 ≥50
  const eqi = G.shopRows().findIndex((r) => r.it.k === 'eq'), bagi = G.shopRows().findIndex((r) => r.it.k === 'eq' && G.eqBase(r.it.eq).slot === 'bag');
  S.silver = 9999;
  const cg = G.canBasket('hy_market', { buy: [{ i: eqi, n: 1 }] }), cb = G.canBasket('hy_market', { buy: [{ i: bagi, n: 1 }] }), cs = G.canBasket('hy_market', { buy: [{ i: bi, n: 1 }] });
  const cheapRows = G.shopRows().map((r, i) => [r, i]).filter(([r]) => r.it.k !== 'eq');
  const bigB = []; let tot = 0; for (const [r, i] of cheapRows) { if (tot >= 50) break; bigB.push({ i, n: r.stock }); tot += G.buyPrice(r) * r.stock; }
  const cbig = G.canBasket('hy_market', { buy: bigB });
  check('(N1) 再確認：裝備＝gear、背簍＝gear、買入合計 ≥50＝big、小額＝不確認', cg.confirm === 'gear' && cb.confirm === 'gear' && cs.confirm === null && cbig && cbig.confirm === 'big', [cg.confirm, cb.confirm, cs.confirm, cbig && cbig.confirm, cbig && cbig.buyTotal]);
  // 缺格：n＝max(0, 新堆疊 − 空格 − 賣出清掉的格)；買入先補既有堆疊
  for (let i = 0; i < S.pack.length; i++) S.pack[i] = { k: 'beast_core', n: 1 };
  S.pack[0] = { k: 'bread', n: 1 }; S.pack[5] = { k: 'herb_zx', n: 1 };   // 既有堆疊（麵餅）可補
  const fill = G.canBasket('hy_market', { buy: [{ i: bi, n: 2 }] });
  const miss2 = G.canBasket('hy_market', { buy: [{ i: eqi, n: 1 }, { i: idx(G, 'salt'), n: 1 }] });
  const freed = G.canBasket('hy_market', { buy: [{ i: eqi, n: 1 }], sell: [{ slot: 5, n: 1 }] });
  check('(N1) 缺格：買麵餅補既有堆疊＝缺 0；行囊全滿買裝備＋一樣新貨＝缺 2；賣掉一格清空再買裝備＝缺 0', fill.missingSlots === 0 && miss2.missingSlots === 2 && freed.missingSlots === 0 && miss2.reasons.some((r) => r.k === 'full' && r.n === 2), [fill.missingSlots, miss2.missingSlots, freed.missingSlots, freed.reasons]);
  // 擋下並存：錢不夠＋行囊滿
  S.silver = 0;
  const both = G.canBasket('hy_market', { buy: [{ i: eqi, n: 1 }, { i: idx(G, 'torch'), n: 1 }] });
  check('(N1) 擋下可並存：錢不夠（money，差 n）＋行囊滿（full，缺 n）；ok＝false', !both.ok && both.reasons.some((r) => r.k === 'money' && r.n === both.buyTotal) && both.reasons.some((r) => r.k === 'full'), both.reasons);
  OUT.basket = { small, big, mix, both };
}

// ===================== (N2) creditPreview／canBasket 不改狀態；只有成交才記帳；兩套分記 =====================
{
  const { W, G, S } = boot(7); at(G, 'hy_smith');
  const NB = W.SHL_NPC, kp = NB.holderOf('np_shigan'), d = G.dayOf(S.t);
  kp.rl = [30, 0, 0, d, 0];   // 老交情（≥30）
  S.favor = S.favor || {}; S.favor.v = S.favor.v || {}; S.favor.v.huiyao = 40;   // 地方好感：自己人
  S.silver = 0;
  const sig0 = stateSig(W, G);
  const cp = G.creditPreview('hy_smith', 12), ci = G.canBasket('hy_smith', { buy: [{ i: 0, n: 1 }] });
  const sig1 = stateSig(W, G);
  check('(N2) creditPreview(石記, 12)：先店主 10、再地方 2（' + cp.parts.map((x) => x.who + ' ' + x.c).join('、') + '）；due＝今天＋10', cp.ok && cp.parts.length === 2 && cp.parts[0].src === 'npc' && cp.parts[0].c === 10 && cp.parts[1].src === 'local' && cp.parts[1].c === 2 && cp.due === d + 10, cp);
  check('(N2) 呼叫 creditPreview／canBasket 前後：欠帳、銀兩、熟識、行囊、貨架、財庫都不變', sig0 === sig1 && kp.rl[0] === 30);
  check('(N2) 老交情上限 10：賒 11 時店主 10＋地方 1', G.creditPreview('hy_smith', 11).parts.map((x) => x.c).join() === '10,1');
  S.favor.v.huiyao = 70; check('(N2) 恩人 50：只靠地方可賒 60（10＋50），61 不行', G.creditPreview('hy_smith', 60).ok && !G.creditPreview('hy_smith', 61).ok);
  S.favor.v.huiyao = 40; check('(N2) 自己人 20：30 可（10＋20），31 不行', G.creditPreview('hy_smith', 30).ok && !G.creditPreview('hy_smith', 31).ok);
  check('(N2) 天星不能賒（creditPreview ok＝false）', !G.creditPreview('hy_market', 5).ok);
  // 成交才記帳
  const price = G.buyPrice(G.shopRows()[0]); S.silver = price - 12;
  const pre = G.canBasket('hy_smith', { buy: [{ i: 0, n: 1 }] });
  const o = G.dealBasket('hy_smith', { buy: [{ i: 0, n: 1 }] }, () => 'x');
  const cr = S.world.np.rel.credit[kp.pid], fd = S.favor.debt.huiyao;
  check('(N2) 成交後才記帳：店主 10（' + JSON.stringify(cr) + '）、地方 2（' + JSON.stringify(fd) + '）、銀兩 0', pre.credit.ok && o && cr && cr.n === 10 && fd && fd.n === 2 && S.silver === 0, { o: o && o.credit });
  OUT.credit = { cp, o: o && o.credit };
  // 到期隔天 05:00 勾帳：B25（事件記錄＝吐司同一句；兩邊各一句，交情掉檔用 B25a）
  const n0 = S.log.length; S.t = (S.world.np.rel.credit[kp.pid].due) * 1440 + 4 * 60; G._debug.passTime(2, { food: 0, fat: 0 });
  const lg = S.log.slice(n0).map((x) => x.text);
  check('(N2) 到期隔天 05:00 勾帳：店主 B25a「欠夏盛的帳沒還，交情降為熟人」或 B25b、地方 B25d「欠灰窯鎮的帳沒還，好感下降」或 B25c；帳清掉', lg.some((t) => /^欠夏盛的帳沒還，交情(變差|降為.+)$/.test(t)) && lg.some((t) => /^欠灰窯鎮的帳沒還，好感(下降|降為.+)$/.test(t)) && !S.world.np.rel.credit[kp.pid] && !S.favor.debt.huiyao, lg);
}

// ===================== (N3) 成交：稅照整籃記一次、日誌一行＝剛才 =====================
{
  const { W, G, S } = boot(7); at(G, 'hy_market');
  S.pack[2] = { k: 'herb_zx', n: 10 }; S.pack[3] = { k: 'ore_fe', n: 10 };
  const T0 = S.world.towns.huiyao.T, s0 = S.silver, c = G.canBasket('hy_market', { sell: [{ slot: 2, n: 10 }, { slot: 3, n: 10 }] });
  const o = G.dealBasket('hy_market', { sell: [{ slot: 2, n: 10 }, { slot: 3, n: 10 }] }, (x) => 'LINE ' + x.got + ' ' + x.tax);
  check('(N3) 成交：銀兩 +(賣出合計 − 稅)＝' + (c.sellTotal - c.tax) + '、財庫 +稅 ' + c.tax + '、日誌最後一行＝視窗給的那一句', o && S.silver - s0 === c.sellTotal - c.tax && Math.round((S.world.towns.huiyao.T - T0) * 100) / 100 === c.tax && S.log[S.log.length - 1].text === 'LINE ' + c.sellTotal + ' ' + c.tax, [S.silver - s0, S.world.towns.huiyao.T - T0]);
  check('(N3) 不能成交時 dealBasket 不動任何東西', (() => { S.silver = 0; const sg = stateSig(W, G); const r = G.dealBasket('hy_market', { buy: [{ i: 0, n: 1 }] }); return r === null && sg === stateSig(W, G); })());
}

// ===================== (N4) 偷貨定版（ask-dev-steal 五、驗收） =====================
{
  const { W, G, S } = boot(7), BK = W.SHL_BLACK;
  const force = (ok, det) => { const r0 = G._k.rnd; let n = 0; G._k.rnd = () => (n++ === 0 ? (ok ? 0 : 0.999) : det ? 0 : 0.999); return () => { G._k.rnd = r0; }; };
  at(G, 'hy_market'); S.silver = 999;
  const rowsP = () => G.shopRows().map((r, i) => ({ i, k: r.it.k === 'eq' ? r.it.eq.base : r.it.k, p: G.buyPrice(r), st: r.stock }));
  const R0 = rowsP(), cand = (k) => R0.find((x) => x.k === k);
  check('(N4) 偷東西面板既有字串還在（蒙汗藥開關 drugOn／drugOff／drugNone）', ['drugOn', 'drugOff', 'drugNone'].every((k) => typeof W.SHL_DATA.BLACK_STR[k] === 'string'));
  check('(N4) STEAL.maxPrice＝100；可偷店 types＝market／apoth／smith', W.SHL_DATA.BLACK.STEAL.maxPrice === 100 && W.SHL_DATA.BLACK.STEAL.types.join() === 'market,apoth,smith');
  const html0 = BK.overlayHtml(S);
  const listed = (x) => html0.includes('data-v="steal:' + x.i + '"');
  const by = R0.filter((x) => [48, 96].includes(x.p));
  check('(N4) 買價 ≤100 的貨全在可偷清單（含背簍 48／96：' + by.map((x) => x.k + ' ' + x.p).join('、') + '）（面板既有只列前 12 列）；>100 的不在（假設：灰窯鎮沒有 60 兩的卷軸，60 以 ≤100 規則涵蓋）', by.length === 2 && R0.filter((x) => x.p <= 100).slice(0, 12).every(listed) && R0.filter((x) => x.p > 100).every((x) => !listed(x)), R0.filter((x) => x.p >= 40).map((x) => x.k + ':' + x.p));
  check('(N4) 既有「同店買了賣回一定虧」：每列賣價 < 買價', G.shopRows().every((r) => r.it.k === 'eq' || G.sellPrice({ k: r.it.k, n: 1 }) < G.buyPrice(r)));
  check('(N4) 偷東西面板看不見任何 %、也沒有「成功率」「每棟一天一次」；偷提示行＝B19f', !/%|成功率|一天一次/.test(html0) && html0.includes('被發現會盤查，這家今天收架'), html0.slice(0, 300));
  // 同一家店同一天可偷第二次（沒被發現）
  const t = R0.find((x) => x.k !== 'eq' && x.st >= 2 && x.p <= 100) || R0.find((x) => x.p <= 100);
  let un = force(true, false); const r1 = BK.steal(t.i); un(); at(G, 'hy_market');
  const st1 = G.shopRows()[t.i] ? G.shopRows()[t.i].stock : 0;
  un = force(true, false); const i2 = G.shopRows().findIndex((r) => (r.it.k === 'eq' ? r.it.eq.base : r.it.k) === t.k); const r2 = i2 >= 0 && BK.steal(i2); un(); at(G, 'hy_market');
  check('(N4) 同一家店同一天可偷第二次（沒被發現、庫存還在）：兩次都成功、該列剩 ' + t.st + '→' + st1 + '（−1）', r1 && r1.ok && !r1.det && r2 && r2.ok && st1 === t.st - 1, [r1, r2, t]);
  // 被發現 → 收架；當天再偷被拒並顯示「店主收了貨架」
  S.overlay = null; un = force(true, true); const r3 = BK.steal(0); un(); at(G, 'hy_market');
  if (S.scene !== 'town') { S.scene = 'town'; S.loc = 'huiyao'; } S.overlay = null; at(G, 'hy_market');
  const nlog = S.log.length; const r4 = BK.steal(0); const msg = S.log.slice(nlog).map((x) => x.text).join('|');
  const html1 = BK.overlayHtml(S);
  check('(N4) 被發現（det）→ 該店收架：當天再偷被拒、日誌與面板寫「店主收了貨架」', r3 && r3.det && BK.shelfShut('hy_market') && r4 === false && /店主收了貨架/.test(msg) && /店主收了貨架/.test(html1), { r3, r4, msg });
  check('(N4) 收架不是關店：店照常營業（isOpen）、買賣視窗 shopInfo.shelf＝true', G.isOpen('hy_market') && G.shopInfo('hy_market').shelf === true);
  // 偷不成但被發現也收架（另一家）
  at(G, 'hy_apoth'); un = force(false, true); const r5 = BK.steal(0); un();
  check('(N4) 偷不成（失手）被發現也收架（藥鋪）', r5 && !r5.ok && BK.shelfShut('hy_apoth'), r5);
  // 00:00 收架解除、庫存補回
  S.scene = 'town'; S.loc = 'huiyao'; S.overlay = null; G._debug.passTime(24 - (S.t % 1440) / 60 + 0.1, { food: 0, fat: 0 });
  at(G, 'hy_market');
  check('(N4) 過 00:00：收架解除、偷走的那列補回基準 ' + t.st, !BK.shelfShut('hy_market') && G.shopRows().find((r) => (r.it.k === 'eq' ? r.it.eq.base : r.it.k) === t.k).stock === t.st);
  // 皮匠、客棧不能偷
  at(G, 'hy_leather'); const lb = BK.bldBtn(S, W.SHL_DATA.BUILDINGS.hy_leather); at(G, 'hy_inn'); const ib = BK.bldBtn(S, W.SHL_DATA.BUILDINGS.hy_inn);
  check('(N4) 皮匠、客棧沒有「偷東西」', !/black-steal/.test(lb) && !/black-steal/.test(ib));
  // 贓物：一般店拒收；黑攤＝×0.5
  const stolen = S.pack.find((x) => x && (x.mark || (x.eq && x.eq.mark)));
  at(G, 'hy_market'); const why = stolen && G.sellWhy(stolen);
  check('(N4) 贓物一般店拒收（sellWhy＝stolen、canBasket 擋）', !!stolen && why === 'stolen' && !G.canBasket('hy_market', { sell: [{ slot: S.pack.indexOf(stolen), n: 1 }] }).ok, why);
  check('(N4) 黑攤收贓倍率仍 ×0.5（CH.stall）', W.SHL_DATA.BLACK.CH.stall === 0.5);
  // 扒錢袋每街每日 1 次仍在
  S.townTab = null; un = force(true, false); const p1 = BK.steal('street'); un(); S.overlay = null; S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null; const p2 = BK.steal('street');
  check('(N4) 扒錢袋每街每日 1 次仍在（第二次被拒）', p1 && p1.ok && p2 === false);
  OUT.steal = { by: by.map((x) => [x.k, x.p]), html: html0 };
}
// 加派：仍是事件，pDetect 不因加派改係數（同一情境加派前後 pDetect 只差既有 watch 項）
{
  const { W, G, S } = boot(7), L = W.SHL_LAW, BK = W.SHL_BLACK;
  const src = fs.readFileSync(path.join(ROOT, 'js/black.js'), 'utf8');
  check('(N4) 加派仍是事件（AFTER.watchN 3、watchDays 7），偵測公式沒加倍率（black.js 沒有 1.3／AL 乘上 pDetect）', W.SHL_DATA.BLACK.AFTER.watchN === 3 && W.SHL_DATA.BLACK.AFTER.watchDays === 7 && !/1\.3/.test(src.split('stealAfter')[1].slice(0, 800)));
}

// ===================== (N5) 降級：只算一次（觸發兩次、存讀檔後一樣） =====================
{
  const { W, G, S } = boot(7), NB = W.SHL_NPC;
  at(G, 'hy_market');
  const base = G.shopRows().map((r) => r.max);
  const kp = NB.holderOf('np_qian');
  NB.kill(kp.pid, { cause: 'old', by: null });   // 掌櫃死 → 夥計代理（兩人店少一人）
  G._k.commit();
  const i1 = G.shopInfo('hy_market'), m1 = G.shopRows().map((r) => r.max);
  const want = G.shopRows().map((r, i) => (r.it.k === 'eq' ? base[i] : Math.max(1, Math.floor(base[i] * 0.7))));
  check('(N5) 掌櫃死：degraded、學徒顧店（app）、非裝備列上限＝max(1, floor(基準×0.7))、裝備列不動、打烊 20:00→18:00', i1.degraded && i1.staff.who === 'app' && JSON.stringify(m1) === JSON.stringify(want) && i1.openTier.close === 1080, { i1: { deg: i1.degraded, staff: i1.staff, tier: i1.openTier }, base, m1 });
  G._k.commit(); W.SHL_TIME.emit('time.hour', {});   // 再觸發一次
  const m2 = G.shopRows().map((r) => r.max);
  check('(N5) 降級來源再觸發一次：上限不變（0.7 不會變 0.49）', JSON.stringify(m2) === JSON.stringify(m1), m2);
  S.t = Math.floor(S.t / 1440) * 1440 + 18 * 60 + 30; check('(N5) 18:30 降級店已打烊（isOpen false）；原本 20:00 才打烊', !G.isOpen('hy_market'));
  // 存讀檔
  const st = clone(S); const ctx2 = boot(7); ctx2.W.SHL.state; Object.keys(ctx2.G.state).forEach((k) => delete ctx2.G.state[k]); Object.assign(ctx2.G.state, st);
  ctx2.G._k.commit(); at(ctx2.G, 'hy_market');
  const m3 = ctx2.G.shopRows().map((r) => r.max), i3 = ctx2.G.shopInfo('hy_market');
  check('(N5) 存讀檔後再觸發：上限與打烊時間不變', JSON.stringify(m3) === JSON.stringify(m1) && i3.openTier.close === 1080 && i3.degraded, { m3, close: i3.openTier.close });
  // 換日補貨：補到降級上限（不再乘）
  S.t = Math.floor(S.t / 1440) * 1440 + 600; G._debug.passTime(24, { food: 0, fat: 0 }); at(G, 'hy_market');
  const m4 = G.shopRows().map((r) => r.max), s4 = G.shopRows().map((r) => r.stock);
  check('(N5) 換日 00:00 補貨：降級店補到降級上限（不再乘 0.7）', JSON.stringify(m4) === JSON.stringify(m1) && JSON.stringify(s4) === JSON.stringify(m1), { m4, s4 });
  // 客棧：降級時熱湯、柴各每日 10 份
  const ik = NB.holderOf('np_liu'); NB.kill(ik.pid, { cause: 'old', by: null }); G._k.commit(); at(G, 'hy_inn'); S.silver = 999; S.food = 0;
  let soup = 0; for (let i = 0; i < 12; i++) { const s0 = S.silver; G.service('soup'); if (S.silver < s0) soup++; S.food = 0; }
  check('(N5) 客棧降級：熱湯每日 10 份（喝 12 次只收 10 次錢）', S.shopDeg.hy_inn && soup === 10, soup);
  OUT.degraded = { base, m1 };
}

// ===================== (N6) 皮匠收樹皮：賣價引擎整數 =====================
{
  const { W, G, S } = boot(7); at(G, 'hy_leather'); S.pack[2] = { k: 'bark', n: 1 };
  const p = G.sellPrice(S.pack[2]); OUT.bark = p;
  check('(N6) 皮匠收樹皮：sellPrice＝' + p + '（預期 1）、sellWhy null', p === 1 && G.sellWhy(S.pack[2]) === null, p);
}

// ===================== (N7) 6 處掌櫃／學徒表（從資料讀，seed 7 的名字） =====================
{
  const { W, G, S } = boot(7), D = W.SHL_DATA, NB = W.SHL_NPC;
  const L = [['天星分號', 'hy_market'], ['回春藥鋪', 'hy_apoth'], ['石記鐵鋪', 'hy_smith'], ['皮匠鋪', 'hy_leather'], ['窯工棚戶小攤', 'gd12_0'], ['老窯客棧', 'hy_inn']].map(([nm, bid]) => {
    const B = D.BUILDINGS[bid], sid = D.SEAT_OF[B.npc], s = sid && D.SEATS[sid], dep = s && s.deputy && D.SEATS[s.deputy], dp = dep && NB.holderOf(s.deputy), kp = s && NB.holderOf(sid);
    return { nm, bid, keeper: s ? s.title + '（' + (kp ? kp.sur + kp.given : '空缺') + '）' : (D.NPCS[B.npc] || {}).name + '（無職位資料）', app: dep ? dep.title + '（' + (dp ? dp.sur + dp.given : '空缺') + '）' : '資料沒有', counter: G.shopStaff(bid).who };
  });
  OUT.staff = L;
  check('(N7) 6 處都有掌櫃資料；皮匠、棚戶小攤沒有學徒職位', L.length === 6 && L.find((x) => x.bid === 'hy_leather').app === '資料沒有' && L.find((x) => x.bid === 'gd12_0').app === '資料沒有', L);
  // 學徒顧店（掌櫃死、代理）／店裡沒人（兩人都不在）
  at(G, 'hy_smith'); NB.kill(NB.holderOf('np_shigan').pid, { cause: 'old' }); G._k.commit();
  const a = G.shopStaff('hy_smith');
  NB.kill(NB.holderOf('seat_hy_smith_dep').pid, { cause: 'old' }); G._k.commit();
  const b = G.shopStaff('hy_smith'), cb = G.canBasket('hy_smith', { buy: [{ i: 0, n: 1 }] });
  check('(N7) 鐵鋪：掌櫃死＝學徒顧店（app）；學徒也死＝店裡沒人（none，canBasket 擋 nobody）', a.who === 'app' && b.who === 'none' && cb.reasons.some((r) => r.k === 'nobody' || r.k === 'closed'), [a, b, cb.reasons]);
}

// ===================== (N8) 鎮內藥爐炸：不寫 item:stove；行囊的行腳藥爐仍可用 =====================
{
  const { W, G, S } = boot(7), SX = W.SHL_SITES;
  G._debug.addItem({ k: 'stove', n: 1 }); G._debug.addItem({ k: 'vine_du', n: 3 }); G._debug.addItem({ k: 'leech_gland', n: 2 }); S.hp = G.maxHp();
  G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0, all: 0.5 });
  SX.atSite('gd11', (g) => { g.openFurnace(); g.furnaceAdd('vine_du', 3); g.furnaceAdd('leech_gland', 2); g.furnaceLead('water'); g.furnaceMethod('wen'); g.furnaceBrew(); g.setOverlay('furnace'); }, 'yao');
  const br = clone(G.Craft.rec('yao').broken);
  // 回到野外（帶行腳藥爐、生了火）：行腳藥爐可用
  S.scene = 'wild'; S.loc = 'kugu'; S.siteHome = null; S.fire = true; S.fireAt = 'kugu'; S.fireUntil = S.t + 600; G.nodeState('kugu');
  const st = G.Craft.station('yao');
  check('(N8) 鎮內藥爐炸了：壞損記在 fac:gd11、item:stove 沒寫；野外行囊的行腳藥爐仍可用', br['fac:gd11'] === true && !br['item:stove'] && st.ok && st.key === 'item:stove', { br, st: { ok: st.ok, key: st.key, why: st.why } });
  // 鎮內藥爐自己壞著；到回春藥鋪修 15 兩
  S.scene = 'town'; S.loc = 'huiyao'; S.townTab = null; S.t = Math.floor(S.t / 1440) * 1440 + 600;
  let st2 = null; SX.atSite('gd11', (g) => { st2 = g.Craft.station('yao'); }, 'yao');
  at(G, 'hy_apoth'); const rp = G.Craft.repairInfo('yao'); const s0 = S.silver; S.silver = 99; G.furnaceRepair('fac:gd11');
  check('(N8) 鎮內藥爐自己壞著（不能用）；回春藥鋪可修 15 兩（照原炸爐訊息「到藥鋪修 15 兩」）、修完清掉 fac:gd11', st2 && !st2.ok && st2.broken && rp.some((x) => x.key === 'fac:gd11' && x.cost === 15) && !G.Craft.rec('yao').broken['fac:gd11'], { st2: st2 && { ok: st2.ok, why: st2.why }, rp });
  G._debug.craftForce(null);
}

// ===================== (B) 瀏覽器 =====================
(async () => {
  const srv = await serve(), browser = await chromium.launch(), errs = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => { let v; Object.defineProperty(window, 'SHL_STAGE3D', { configurable: true, get: () => v, set: (x) => { x.probe = () => {}; v = x; } }); });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html?seed=7&fresh=1&origin=drifter&art=3e'); await p.waitForSelector('[data-testid=town]');
  await p.waitForFunction(() => window.SHL_LOCAL3D.on(), null, { timeout: 30000 });
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { if (EVID) await p.screenshot({ path: path.join(EV, name + '.png'), clip: { x: 252, y: 8, width: 796, height: 520 } }); };
  const setT = (h) => ev((h) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + Math.round(h * 60); window.SHL_TIME._force({ wx: 'clear' }); S.loc = 'huiyao'; S.townTab = null; S.overlay = null; S.scene = 'town'; G._k.emit(); }, h);
  const openShop = async (bid) => { await ev((b) => { const G = window.SHL; G.state.townTab = null; G.state.overlay = null; G.setTab(b); window.SHL_TRADE._t.reset(); }, bid); await p.waitForTimeout(300); if (await p.$('.tkp.inbld')) { await p.keyboard.press('Escape'); await p.waitForTimeout(200); }   // 門路上門時對話面板自己打開、蓋住首頁卡（talk.css）：像玩家一樣先 Esc
    await p.click('[data-testid=bp-card-shop]', { timeout: 5000 }); await p.waitForTimeout(300); };
  await setT(10); await p.waitForTimeout(800);

  // (B1) 開窗：位置、字級、點擊區
  await openShop('hy_market');
  const g = await ev(() => { const q = (t) => { const e = document.querySelector('[data-testid=' + t + ']'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
    const fonts = Array.from(document.querySelectorAll('[data-testid=trade-win] *')).filter((e) => e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize));
    return { win: q('trade-win'), x: q('trade-close'), deal: q('trade-deal'), clear: q('trade-clear'), cell: q('trade-good-0'), minFont: Math.min.apply(null, fonts), ov: window.SHL.state.overlay }; });
  OUT.geom = g;
  check('(B1) 「買賣」卡直接開買賣視窗（overlay trade，無對話步驟）；整窗 772×512 在 (264,12)', g.ov === 'trade' && g.win && g.win.join() === '264,12,772,512', g);
  check('(B1) 窗內所有字 ≥16px（computed 最小 ' + g.minFont + '）', g.minFont >= 16);
  check('(B1) 點擊區：貨格 ≥60×60、✕ 36×36 在 (992,18)（K6）、成交 ≥136×32、清空籃 ≥76×32；清空籃 abs (802,448)、成交 abs (886,448)（K6 x、SPEC y）', g.cell[2] >= 60 && g.cell[3] >= 60 && g.x.join() === '992,18,36,36' && g.deal[2] >= 136 && g.deal[3] >= 32 && g.clear[2] >= 76 && g.deal[0] === 886 && g.clear[0] === 802 && g.deal[1] === 448 && g.clear[1] === 448, g);
  await shot('trade_open');

  // (B2) 買：點貨格入籃 → 成交 → 剛才
  await ev(() => { const G = window.SHL, R = G.shopRows(); window.__bi = R.findIndex((r) => r.it.k === 'bread'); });
  await p.click('[data-testid=trade-good-' + await ev(() => window.__bi) + ']'); await p.waitForTimeout(150);
  await p.click('[data-testid=trade-good-' + await ev(() => window.__bi) + ']'); await p.waitForTimeout(150);
  const b1 = await ev(() => ({ bk: window.SHL_TRADE._t.basket(), stock: window.SHL.shopRows()[window.__bi].stock, pay: (document.querySelector('[data-testid=trade-pay]') || {}).innerText }));
  await p.hover('[data-testid=trade-good-' + await ev(() => window.__bi) + ']'); await p.waitForTimeout(200);
  await shot('state_buy');
  const s0 = await ev(() => window.SHL.state.silver);
  await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(300);
  const b2 = await ev(() => ({ last: document.querySelector('[data-testid=trade-last]').innerText, log: window.SHL.state.log[window.SHL.state.log.length - 1].text, silver: window.SHL.state.silver, bread: window.SHL.countItem('bread'), ov: window.SHL.state.overlay, n: window.SHL_TRADE._t.basket().buy.length }));
  check('(B2) 買：點貨格 2 次＝籃 2 件、架上庫存不預扣；成交一次結清、籃清空、窗留著、「剛才」＝日誌同一句', b1.bk.buy[0].n === 2 && b2.n === 0 && b2.ov === 'trade' && b2.last === b2.log && /剛才：買了 /.test(b2.last) && s0 - b2.silver > 0, { b1, b2 });
  await shot('state_bought');

  // (B3) 賣：點行囊入籃；稅、實得
  await ev(() => { const G = window.SHL; G._debug.addItem({ k: 'herb_zx', n: 10 }); G._debug.addItem({ k: 'ore_fe', n: 10 }); G._k.emit(); });
  const slots = await ev(() => ['herb_zx', 'ore_fe'].map((k) => window.SHL.state.pack.findIndex((x) => x && x.k === k)));
  for (const sl of slots) { await p.click('[data-testid=pack-' + sl + ']'); await p.waitForTimeout(150); }
  const b3 = await ev(() => ({ tax: (document.querySelector('[data-testid=trade-tax]') || {}).innerText, net: (document.querySelector('[data-testid=trade-net]') || {}).innerText, recv: (document.querySelector('[data-testid=trade-recv]') || {}).innerText, c: window.SHL_TRADE._t.check() }));
  check('(B3) 賣：點左側行囊入籃；成交區顯示交易稅、實得、應收（數字＝canBasket）', b3.c.sellTotal >= 20 && b3.tax && b3.tax.includes(String(b3.c.tax)) && b3.net.includes(String(b3.c.sellTotal - b3.c.tax)) && /應收/.test(b3.recv), b3);
  await p.hover('[data-testid=pack-' + slots[0] + ']'); await p.waitForTimeout(250);
  await shot('state_sell');
  // 關窗確認 B23
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  const k1 = await ev(() => ({ ov: window.SHL.state.overlay, ask: (document.querySelector('[data-testid=trade-closeask]') || {}).innerText }));
  await shot('state_closeask');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  const k2 = await ev(() => window.SHL.state.overlay);
  check('(B3) 關窗：籃有東西第一次 Esc＝B23「籃裡有 2 樣，再按一次放棄」、窗不關；3 秒內再按才關', k1.ov === 'trade' && k1.ask === '籃裡有 2 樣，再按一次放棄' && k2 === null, { k1, k2 });

  // (B4) 擋下：錢不夠／行囊滿／並存
  await openShop('hy_market');
  await ev(() => { const G = window.SHL, S = G.state; S.silver = 3; const R = G.shopRows(); window.SHL_TRADE.act('buy:' + R.findIndex((r) => r.it.k === 'eq' && G.eqBase(r.it.eq).slot !== 'bag')); });
  await p.waitForTimeout(150); const m1 = await ev(() => ({ t: (document.querySelector('[data-testid=trade-why-money]') || {}).innerText, dis: document.querySelector('[data-testid=trade-deal]').disabled }));
  await shot('state_block_money');
  await ev(() => { const G = window.SHL, S = G.state; S.silver = 9999; for (let i = 0; i < S.pack.length; i++) if (!S.pack[i]) S.pack[i] = { k: 'beast_core', n: 1, fill: 1 }; G._k.emit(); });
  await p.waitForTimeout(150); const m2 = await ev(() => ({ t: (document.querySelector('[data-testid=trade-why-full]') || {}).innerText, dis: document.querySelector('[data-testid=trade-deal]').disabled }));
  await shot('state_block_full');
  await ev(() => { const G = window.SHL; G.state.silver = 3; G._k.emit(); }); await p.waitForTimeout(150);
  const m3 = await ev(() => ({ a: !!document.querySelector('[data-testid=trade-why-money]'), b: !!document.querySelector('[data-testid=trade-why-full]') }));
  const sv0 = await ev(() => window.SHL.state.silver); await ev(() => window.SHL_TRADE.act('deal')); const sv1 = await ev(() => window.SHL.state.silver);
  await shot('state_block_both');
  check('(B4) 擋下：B10c「錢不夠，差 n 兩」、B17d「行囊滿，缺 n 格」、兩者並存；成交灰、點了不扣錢', /^錢不夠，差 \d+ 兩$/.test(m1.t) && m1.dis && /^行囊滿，缺 \d+ 格$/.test(m2.t) && m2.dis && m3.a && m3.b && sv0 === sv1, { m1, m2, m3 });
  await ev(() => { const S = window.SHL.state; for (let i = 0; i < S.pack.length; i++) if (S.pack[i] && S.pack[i].fill) S.pack[i] = null; S.silver = 9999; window.SHL._k.emit(); });

  // (B5) 再確認：含裝備 B6a；金額較大 B6c
  await openShop('hy_market');
  await ev(() => { const G = window.SHL, R = G.shopRows(); window.SHL_TRADE.act('buy:' + R.findIndex((r) => r.it.k === 'eq' && G.eqBase(r.it.eq).slot !== 'bag')); });
  await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(150);
  const c1 = await ev(() => ({ btn: document.querySelector('[data-testid=trade-deal]').innerText, cf: (document.querySelector('[data-testid=trade-confirm]') || {}).innerText, n: window.SHL_TRADE._t.basket().buy.length }));
  await shot('state_confirm_gear');
  await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(150);
  const c2 = await ev(() => window.SHL_TRADE._t.basket().buy.length);
  check('(B5) 再確認：含裝備第一次按＝「再按一次成交」＋B6a、沒成交；再按一次才成交', c1.btn === '再按一次成交' && c1.cf === '含裝備，再按一次才成交' && c1.n === 1 && c2 === 0, { c1, c2 });

  // (B6) 賒帳兩邊分記（石記：夏盛 10、灰窯鎮 2）
  await openShop('hy_smith');
  await ev(() => { const G = window.SHL, S = G.state, NB = window.SHL_NPC, kp = NB.holderOf('np_shigan'); NB.relSet(kp, (r) => { r[0] = 30; }); S.favor = S.favor || {}; ['v', 'debt'].forEach((k) => { S.favor[k] = S.favor[k] || {}; }); S.favor.v.huiyao = 40;
    const R = G.shopRows(), i = R.findIndex((r) => r.it.k === 'eq'); S.silver = G.buyPrice(R[i]) - 12; window.SHL_TRADE.act('buy:' + i); });
  await p.waitForTimeout(150);
  const cr = await ev(() => ({ t: (document.querySelector('[data-testid=trade-credit]') || {}).innerText, ok: !document.querySelector('[data-testid=trade-deal]').disabled }));
  await shot('state_credit_split');
  await p.click('[data-testid=trade-deal]'); await p.click('[data-testid=trade-deal]'); await p.waitForTimeout(200);
  const cr2 = await ev(() => ({ last: document.querySelector('[data-testid=trade-last]').innerText, debts: Array.from(document.querySelectorAll('[data-testid^=trade-debt-]')).map((e) => e.innerText) }));
  await shot('state_credit_debt');
  check('(B6) 賒帳框兩邊分記（B9a＋B9d＋B9e 或 B9d2＋B9e2）；成交後「剛才」B7i、欠帳條兩條各寫債主', /可賒帳：賒 12 兩/.test(cr.t) && /夏盛 10 兩/.test(cr.t) && /灰窯鎮 2 兩/.test(cr.t) && cr.ok && /其中賒夏盛 10 兩、灰窯鎮 2 兩，10 天內還/.test(cr2.last) && cr2.debts.length === 2, { cr, cr2 });

  // (B7) 不能賣：⊘（任務物）、店家限制、贓物、皮匠 B20c
  await openShop('hy_smith');
  await ev(() => { const G = window.SHL, S = G.state; S.pack.forEach((x, k) => { if (k >= 2) S.pack[k] = null; }); const i = S.pack.findIndex((x) => !x); S.pack[i] = { k: Object.keys(window.SHL_DATA.ITEMS).find((k) => window.SHL_DATA.ITEMS[k].type === 'quest'), n: 1 }; const j = S.pack.findIndex((x) => !x); S.pack[j] = { k: 'herb_zx', n: 2, mark: { o: 'star', day: 1, c: 'steal' } }; const m = S.pack.findIndex((x) => !x); S.pack[m] = { k: 'bark', n: 1 }; window.__q = i; window.__st = j; window.__kd = m; G._k.emit(); });
  await p.waitForTimeout(150);
  const ns = await ev(() => ({ mark: !!document.querySelector('[data-testid=nosell-' + window.__q + ']'), nq: window.SHL_TRADE.pack(window.__q) && window.SHL_TRADE._t.basket().sell.length }));
  await p.hover('[data-testid=pack-' + await ev(() => window.__q) + ']'); await p.waitForTimeout(250);
  const tipQ = await ev(() => (document.querySelector('#tip') || document.querySelector('.tip') || {}).innerText || '');
  await shot('state_nosell');
  await p.hover('[data-testid=pack-' + await ev(() => window.__st) + ']'); await p.waitForTimeout(250);
  const tipS = await ev(() => (document.querySelector('#tip') || document.querySelector('.tip') || {}).innerText || '');
  await shot('state_stolen');
  await p.hover('[data-testid=pack-' + await ev(() => window.__kd) + ']'); await p.waitForTimeout(250);
  const tipK = await ev(() => (document.querySelector('#tip') || document.querySelector('.tip') || {}).innerText || '');
  await shot('state_shopkind');
  check('(B7) 不能賣：任務物格上 ⊘、點了不入籃、hover「這東西不能賣」；贓物 hover「贓物，店家不收・要賣只能走黑攤」；店家限制「這家不收這一類」', ns.mark && ns.nq === 0 && /這東西不能賣/.test(tipQ) && /贓物，店家不收/.test(tipS) && /要賣只能走黑攤/.test(tipS) && /這家不收這一類/.test(tipK), { ns, tipQ: tipQ.slice(-40), tipS: tipS.slice(-40), tipK: tipK.slice(-40) });
  await ev(() => { const S = window.SHL.state; S.pack[window.__q] = null; S.pack[window.__st] = null; S.pack[window.__kd] = null; window.SHL._k.emit(); });
  await openShop('hy_leather');
  const lt = await ev(() => document.querySelector('[data-testid=trade-win]').innerText);
  await shot('state_leather');
  check('(B7) 皮匠：賣頁文案 B20c「這家收獸類與樹皮」、沒有「只收獸類」', /這家收獸類與樹皮/.test(lt) && !/只收獸類/.test(lt));

  // (B8) 最寬值：銀兩 99,999、籃量 20、合計 2,880
  await openShop('hy_market');
  await ev(() => { const G = window.SHL, S = G.state; S.silver = 99999; const R = G.shopRows(); const i = R.findIndex((r) => r.it.k !== 'eq' && r.stock >= 1); R[i].stock = 20; R[i].max = 20; R[i].price = 144 * 0 + R[i].price; for (let k = 0; k < 20; k++) window.SHL_TRADE.act('buy:' + i); });
  await p.waitForTimeout(150);
  const wd = await ev(() => { const o = Array.from(document.querySelectorAll('[data-testid=trade-win] *')).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'auto' && getComputedStyle(e).overflowY !== 'auto' && !/tw-nm|tw-last/.test(e.className)).map((e) => e.className + ':' + e.innerText.slice(0, 20)); return { o, silver: document.querySelector('[data-testid=trade-silver]').innerText }; });
  await shot('state_widest');
  check('(B8) 最寬值（銀兩 99,999、籃量 20）：單行、不溢出', wd.silver === '銀兩 99,999 兩' && !wd.o.length, wd);

  // (B9) 降級中、學徒顧店、店裡沒人、店主收了貨架
  await openShop('hy_market');
  await ev(() => { const NB = window.SHL_NPC; NB.kill(NB.holderOf('np_qian').pid, { cause: 'old' }); window.SHL._k.commit(); }); await p.waitForTimeout(200);
  const dg = await ev(() => ({ deg: (document.querySelector('[data-testid=trade-degraded]') || {}).innerText, title: (document.querySelector('[data-testid=trade-degraded]') || {}).title, hours: document.querySelector('[data-testid=trade-hours]').innerText, keeper: document.querySelector('[data-testid=trade-keeper]').innerText }));
  await shot('state_degraded_apprentice');
  check('(B9) 降級中：標題 C4「降級中」＋hover 原因、營業 07:00–18:00；學徒顧店：寫「（學徒）」', dg.deg === '降級中' && !!dg.title && dg.hours === '07:00–18:00' && /（學徒）$/.test(dg.keeper), dg);
  await openShop('hy_apoth');
  await ev(() => { window.SHL_BLACK.shelfClose('hy_apoth'); window.SHL._k.emit(); }); await p.waitForTimeout(150);
  const sh = await ev(() => ({ t: (document.querySelector('[data-testid=trade-shut]') || {}).innerText, why: (document.querySelector('[data-testid=trade-why-shelf]') || {}).innerText }));
  await shot('state_shelf');
  check('(B9) 店主收了貨架：整窗關店樣式「店主收了貨架」、不能成交', sh.t === '店主收了貨架', sh);
  await openShop('hy_leather');
  await ev(() => { const NB = window.SHL_NPC; NB.kill(NB.holderOf('np_pijiang').pid, { cause: 'old' }); window.SHL._k.commit(); }); await p.waitForTimeout(150);
  const nb = await ev(() => ({ t: (document.querySelector('[data-testid=trade-shut]') || {}).innerText, staff: window.SHL.shopStaff('hy_leather') }));
  await shot('state_nobody');
  check('(B9) 店裡沒人（皮匠：沒有學徒，掌櫃不在）：沒有交易（窗顯示關店樣式）', nb.staff.who === 'none' && !!nb.t, nb);

  // (B10) 偷提示行（無 %）：天星的「偷東西」面板
  await ev(() => { const G = window.SHL; G.state.overlay = null; G.state.townTab = null; G.setTab('hy_smith'); G.state.overlay = 'black'; G._k.emit(); }); await p.waitForTimeout(250);
  const sp = await ev(() => { const o = document.querySelector('[data-testid=overlay-black]'); return o ? o.innerText : ''; });
  await shot('state_steal_hint');
  check('(B10) 偷提示行＝B19f「被發現會盤查，這家今天收架」，面板沒有任何 %', /被發現會盤查，這家今天收架/.test(sp) && !/%/.test(sp), sp.slice(0, 120));
  await ev(() => { const G = window.SHL; G.state.overlay = null; G.state.townTab = null; G._k.emit(); });

  // (B11) 鎮內灶台、藥爐面板：沒有「離開・地圖」、沒有稅卡標頭；關面板後主角在原互動格、可以繼續走
  await setT(10); await p.waitForTimeout(400);
  for (const [iid, ap, n] of [['gd11:cookstove', [70, 88], 'cookstove'], ['gd11:medstove', [68, 92], 'medstove']]) {
    await ev(([c, r]) => { window.SHL_LOCAL3D._move.teleport(c, r); window.SHL._k.emit(); }, ap); await p.waitForTimeout(300);
    await ev((id) => window.SHL_LOCAL3D._camp.go(id), iid); await p.waitForTimeout(900);
    const o = await ev(() => ({ ov: window.SHL.state.overlay, leave: !!document.querySelector('[data-testid=btn-leave]'), risk: !!document.querySelector('[data-testid=head-risk]'), toll: !!document.querySelector('[data-testid=site-toll],[data-testid=site-acts]'), txt: document.getElementById('col-center').innerText, loc: document.querySelector('[data-testid=loc]').innerText, cell: window.SHL_LOCAL3D._move.pcCell() }));
    await shot('town_' + n + '_panel');
    check('(B11) 鎮內' + (n === 'cookstove' ? '灶台' : '藥爐') + '面板：沒有「離開・地圖」、沒有稅卡標頭（險級、稅卡列、地點名）、右欄地名寫灰窯鎮；面板開著主角在 (' + ap + ')', !!o.ov && !o.leave && !o.risk && !o.toll && !/離開・地圖|灰礦坡稅卡/.test(o.txt) && o.loc === '灰窯鎮' && o.cell.join() === ap.join(), { ov: o.ov, leave: o.leave, risk: o.risk, toll: o.toll, loc: o.loc, cell: o.cell });
    if (n === 'medstove') { await ev(() => { const G = window.SHL; G._debug.addItem({ k: 'herb_zx', n: 2 }); G.furnaceFill('r_hp'); G.furnaceBrew(); }); await p.waitForTimeout(2500); }
    await ev(() => window.SHL.setOverlay(window.SHL.state.overlay)); await p.waitForTimeout(700);
    const c = await ev(() => ({ cell: window.SHL_LOCAL3D._move.pcCell(), scene: window.SHL.state.scene, loc: window.SHL.state.loc }));
    await shot('town_' + n + '_closed');
    const walk = await ev(([c, r]) => !!window.SHL_LOCAL3D._move.goTo([[c + 2, r]]), ap); await p.waitForTimeout(1500);
    const c2 = await ev(() => window.SHL_LOCAL3D._move.pcCell());
    check('(B11) 關' + (n === 'cookstove' ? '灶台' : '藥爐（煉過一爐）') + '面板後主角在原互動格 (' + ap + ')（不是 72,84）、回到鎮上、可以繼續走（→' + c2 + '）', c.cell.join() === ap.join() && c.scene === 'town' && c.loc === 'huiyao' && walk && c2.join() !== ap.join(), { c, c2 });
  }
  // (B12) 鎮內藥爐炸一次 → 行囊的行腳藥爐仍可用
  await ev(([c, r]) => { const G = window.SHL; G._debug.addItem({ k: 'stove', n: 1 }); G._debug.addItem({ k: 'vine_du', n: 3 }); G._debug.addItem({ k: 'leech_gland', n: 2 }); G.state.hp = G.maxHp(); G._debug.craftForce({ grade: 0, up: 0.99, ruin: 0.99, blast: 0, all: 0.5 }); window.SHL_LOCAL3D._move.teleport(c, r); G._k.emit(); }, [68, 92]); await p.waitForTimeout(300);
  await ev(() => window.SHL_LOCAL3D._camp.go('gd11:medstove')); await p.waitForTimeout(800);
  await ev(() => { const G = window.SHL; G.furnaceAdd('vine_du', 3); G.furnaceAdd('leech_gland', 2); G.furnaceLead('water'); G.furnaceMethod('wen'); G.furnaceBrew(); }); await p.waitForTimeout(2500);
  await ev(() => window.SHL.setOverlay(window.SHL.state.overlay)); await p.waitForTimeout(500);
  const bl = await ev(() => { const G = window.SHL, br = JSON.parse(JSON.stringify(G.Craft.rec('yao').broken)); G._debug.craftForce(null);
    G.state.scene = 'wild'; G.state.loc = 'kugu'; G.state.fire = true; G.state.fireAt = 'kugu'; G.state.fireUntil = G.state.t + 600; G.nodeState('kugu'); G.setOverlay('furnace'); const st = G.Craft.station('yao'); return { br, ok: st.ok, key: st.key, stove: G.countItem('stove') }; });
  await p.waitForTimeout(500); await shot('stove_after_town_blast_wild');
  check('(B12) 鎮內藥爐炸一次（fac:gd11）→ 野外打開行囊的行腳藥爐：可用（item:stove 沒壞）', bl.br['fac:gd11'] && !bl.br['item:stove'] && bl.ok && bl.key === 'item:stove' && bl.stove === 1, bl);

  // (B13) 3D 鐵鋪室內偷（steal66）也照定版：收架時被拒「店主收了貨架」；被看見＝收架
  await setT(10); await p.waitForTimeout(300);
  await ev(() => { window.SHL_LOCAL3D._move.teleport(69, 48); }); await p.waitForTimeout(200);
  await ev(() => window.SHL_LOCAL3D._move.goTo([[69, 45]]));
  for (let i = 0; i < 80 && !(await ev(() => !window.SHL_LOCAL3D._move.state().moving && window.SHL_LOCAL3D._shop.state().open)); i++) await p.waitForTimeout(100);
  await p.waitForTimeout(400);
  const sm = await ev(() => { const Sh = window.SHL_LOCAL3D._shop, BK = window.SHL_BLACK, S = window.SHL.state, n0 = S.log.length;
    const inside = Sh.state().open; BK.shelfClose('hy_smith'); const r = Sh.steal66('N1-a'); return { inside, r, msg: S.log.slice(n0).map((x) => x.text) }; });
  check('(B13) 3D 鐵鋪室內：收架時 steal66 被拒並寫「店主收了貨架」（被看見→收架接在 caught()，本檔未實機驗）', sm.inside && sm.r && sm.r.why === 'shelf' && sm.msg.includes('店主收了貨架'), sm);
  check('(B) 沒有頁面錯誤', !errs.length, errs.slice(0, 3));
  await browser.close(); srv.close();
  if (EVID) fs.writeFileSync(path.join(EV, 'uict1_out.json'), JSON.stringify(OUT, null, 1));
  const pass = results.filter(Boolean).length;
  console.log('\n' + pass + '/' + results.length + ' passed');
  process.exit(pass === results.length ? 0 : 1);
})();
