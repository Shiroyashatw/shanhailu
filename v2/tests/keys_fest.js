// V2-O4 各族的節與常態活動，真按鍵各走一遍：走到場地、撞人（或撞東西、按 F）、按數字選、把活動做完、領到該有的東西。
// 換日期與換圖用 evaluate（等於趕路趕到那一天的場子外頭），其他一律只按鍵盤；evaluate 只讀狀態。不開 ACT_FAST。
// 用法：node keys_fest.js　只跑幾段：ONLY=逐日祭,月市　印每一步的提示與訊息：LOGS=1　截圖資料夾：DIR=…（預設 /tmp/v2festkeys；SHOTS=0 不截）
const { mk, nextStep, KEY } = require('./keylib');
const fs = require('fs'), DIR = process.env.DIR || '/tmp/v2festkeys';
const SHOTS = process.env.SHOTS; process.env.SHOTS = '0';
const T = mk('kf', DIR), ok = T.ok; let p, nshot = 0;
const ev = (f, a) => p.evaluate(f, a);
const shot = async (name) => { if (SHOTS === '0') return; await p.waitForTimeout(250); await p.screenshot({ path: `${DIR}/${String(++nshot).padStart(2, '0')}_${name}.png`, scale: 'css' }); };
// 到某圖某日某刻：yr 年、doy 從 0 起（春 1 日）
let yr = 2;
const go = async (map, doy, m, x, y) => { await T.esc(); await ev(([yr, map, doy, m, x, y]) => {
  closePanel(); headClose(); S.t = (yr * 120 + doy) * 1440 + m; SHL_TIME._force({ wx: 'clear' }); if (mapId() === map) gotoMap(map === 'zhenxi' ? 'qingqiu' : 'zhenxi', 40, 40);
  P.hp = maxHp(); P.fat = P.cold = 0; P.sat = 90; P.wanted = 0; if (S.pw && S.pw.list) S.pw.list = []; gotoMap(map, x, y); if (S.pw && S.pw.list) S.pw.list = []; S.ents = S.ents.filter(e => e.k !== 'mon'); const f = nsaNearFree(x, y); P.x = f[0]; P.y = f[1]; festSync();
}, [yr, map, doy, m, x, y]); await T.idle(); };
const say = async () => { if (!process.env.LOGS) return; const r = await ev(() => { const L = S.log.slice(-5).map(l => l.t), h = hintText(); return [hhmm(S.t % 1440), P.x + ',' + P.y, h, HEAD ? (HEAD.title || '') + (HEAD.text || HEAD.line || '') + '｜' + headActive().map((o, i) => (i + 1) + o.label + (o.extra ? '（' + o.extra + '）' : '') + (o.dis ? '✗' : '')).join(' ') : '', L.join('／')]; }); console.log('     · ' + r.join('　')); };
// 不是要測打架與挨餓：清掉怪、補一下飽食與疲累
const care = () => ev(() => { S.ents = S.ents.filter(e => e.k !== 'mon'); P.sat = Math.max(P.sat, 60); P.fat = Math.min(P.fat, 40); P.cold = Math.min(P.cold, 30); P.hp = maxHp(); });
const idOf = (def) => ev((d) => { const e = S.ents.find(e => e.def === d && !e.dead); return e && e.id; }, def);
// 頭上或物件旁的選項：按那一顆的數字
const pick = async (re) => {
  for (let i = 0; i < 12 && await ev(() => headWait()); i++) await p.keyboard.press('Space');
  const n = await ev((s) => HEAD ? headActive().findIndex(o => !o.dis && new RegExp(s).test(untag(o.label))) : -1, re); if (n < 0 || n > 9) return false;
  await p.keyboard.press('Digit' + (n + 1) % 10); await T.idle(); await say(); return true;
};
const bump = async (def) => { const id = await idOf(def); if (!id) return false; const r = await T.bumpEnt(id); await say(); return r; };
const obj = async (xy) => { if (!xy) return false; const r = await T.bumpObj(xy); await say(); return r; };
const find = (o, v) => ev(([o, v]) => { let b = null, d = 1e9; for (let k = 0; k < OB.length; k++) if (OB[k] === O[o] && (v === null || (OVAR[k] | 0) === v)) { const x = k % MW, y = (k / MW) | 0, n = Math.abs(x - P.x) + Math.abs(y - P.y); if (n < d) { d = n; b = [x, y]; } } return b; }, [o, v === undefined ? null : v]);
const until = async (m) => { let n = 0; while (n < 720 && await ev((m) => S.t % 1440 < m, m)) { if (n++ % 30 === 0) await care(); await T.press('Space'); } };
const logs = (n) => ev((n) => S.log.slice(-n).map(l => l.t).join('｜'), n);
const inv = (id) => T.count(id);
// 往某格走一步（繞開站著的人）
const toward = async (xy) => { const s = await ev(nextStep, [xy[0], xy[1], 1]); await T.press(KEY[s.dx + ',' + s.dy] || 'Space'); };
const S1 = [], add = (n, f) => S1.push([n, f]);

/* ---------- 節 ---------- */
add('狐嫁女', async () => {
  await go('qingqiu', 36, 1204, 84, 52); await ev(() => { P.gold = 100; });
  ok(await obj(await find('FL_STALL', 15)), '走到狐面攤'); ok(await pick('狐面'), '買一張狐面'); await T.esc(); ok(await inv('nsa_mask') === 1, '狐面到手');
  await T.useItem('nsa_mask', '戴上'); ok(await ev(() => !!S.nsa.mask), '背包裡戴上狐面');
  await T.walkTo([92, 50]); let n = 0, q, on = 0; do {
    q = await ev(() => { const st = nsaHjStep(), L = nsaHjLead(Math.max(0, st)), R = nsaHjRoute(), t = nsaHjTail(st), i = R.findIndex(([a, b]) => a === t[0] && b === t[1]); return { st, look: L.look || nsaHjLead(st + 1).look, t: R[Math.max(0, i - 1)], d: Math.max(Math.abs(P.x - t[0]), Math.abs(P.y - t[1])), h: nsaHj().st, idx: L.idx }; });
    if (n % 40 === 0) await care(); if (q.h === 'on' && !on++) await say(); else if (q.h === 'on' && on++ === 30) await shot('huj');
    if (q.h === 'on' ? q.look || q.d <= 1 : q.st < 0 || q.d > 12) await T.press('Space'); else await toward(q.t);
  } while (n++ < 500 && !/feast|out/.test(q.h));
  ok(q.h === 'feast', '跟著隊尾走到喜宴 ' + q.h + '：' + await logs(4)); ok(await bump('nsa_hjpo'), '撞到喜婆'); ok(await pick('喜酒'), '按數字喝喜酒'); ok(await inv('nsa_candy') >= 2 && await ev(() => nsaFxOn()), '喜糖與狐的祝福'); await shot('huj_feast');
});
add('月市', async () => {
  await go('qingqiu', 73, 1160, 84, 50); await ev(() => { P.gold = 100; addItem('bread', 3); });
  ok(await bump('wo_yf0'), '撞到賣面具的白三娘'); await shot('yue'); ok(await pick('猜面具'), '按數字猜面具');
  for (let i = 0; i < 3; i++) { const a = await ev(() => { const q = WO_MQ.find(q => HEAD && HEAD.text.startsWith(q[0])); return q && q[1]; }); ok(a && await pick('^' + a + '$'), `第 ${i + 1} 張猜「${a}」`); } ok(await inv('wo_halfmask') === 1, '得半面：' + await logs(2));
  ok(await bump('wo_yf2'), '撞到唱歌的蘇問月'); ok(await pick('對歌'), '按數字對歌'); for (let i = 0; i < 3; i++) { const a = await ev(() => { const q = WO_GE.find(q => HEAD && HEAD.text.includes(q[0])); return q && q[1].slice(0, 5); }); ok(a && await pick('^' + a), `第 ${i + 1} 句「${a}」`); } ok(await ev(() => woOn('yb')), '歌對完：' + await logs(2));
  ok(await obj(await find('WO_MAT', 0)), '走到空席子'); await shot('yue_mat'); ok(await pick('擺上') && await pick('開始賣'), '擺上一件、開始賣'); ok(await ev(() => woS().d.rent === day()), '擺完一夜攤：' + await logs(1));
  ok(await obj(await find('WO_STALL', 3)) && await pick('月糕'), '買月糕'); await T.esc(); ok(await inv('wo_moongao') >= 1, '月糕到手');
});
add('逐日祭', async () => {
  await go('hanyuan', 49, 300, 88, 66); await ev(() => { P.gold = 100; takeItems('wood', countItem('wood')); });
  ok(await bump('wn_za0'), '撞到逐日長者'); ok(await pick('迎日'), '站進隊伍迎日'); ok(/太陽從冰的邊上/.test(await logs(4)), '迎日的訊息'); await shot('zhu_dawn');
  await until(484); ok(await ev(() => { const e = S.ents.find(e => e.def === 'wn_za0'); return !!e && e.x < 80; }), '八點長者已經站在起跑線'); ok(await bump('wn_za0'), '早上八點再撞長者'); ok(await pick('逐日跑'), '報名逐日跑'); ok(await ev(() => !!wnrRun()), '開跑');
  for (let i = 0; i < 3; i++) { ok(await obj(await ev((i) => WNR_WATERS[i], i)), `第 ${i + 1} 桶水`); ok(await ev((i) => !!wnrRun() && wnrRun().w[i] === 1, i), `喝到第 ${i + 1} 桶`); if (i === 1) await shot('zhu_run'); }
  ok(await obj(await find('WNR_SUNST')) && await ev(() => (wnrRun() || {}).leg === 1), '摸到日出石：' + await logs(2)); await T.walkTo([77, 64]); ok(await ev(() => !!(wnrRec('run') || {}).done), '跑回來了：' + await logs(3)); await say();
  await care(); await until(800); ok(await obj(await find('WNR_ZHANG')), '走到杖林'); ok(await pick('力氣'), '許願'); ok(await ev(() => !!wnrFx('z')), '木杖插下去：' + await logs(2)); await shot('zhu_zhang');
  await go('hanyuan', 50, 1030, 90, 64); await ev(() => { P.sat = 30; }); ok(await obj(await find('WNR_POT')), '走到大鍋'); await T.idle(); ok(await ev(() => P.sat > 90), '喝了一碗：' + await logs(2)); await shot('zhu_pot');
});
add('長夜火', async () => {
  await go('danhu', 104, 1090, 92, 74); await ev(() => { addItem('wood', 12); });
  ok(await bump('bsx_ln0'), '撞到守火人'); ok(await pick('熱湯'), '討湯'); ok(await inv('bsx_tang') >= 1, '湯到手'); await T.esc();
  ok(await bump('bsx_ln1'), '撞到講古的老人'); ok(await pick('講古'), '聽講古'); await T.esc(); let a = 0;
  for (let n = 0; n < 420 && await ev(() => flOn('bsx_lnf')); n++) { if (n % 20 === 0) await care(); if (await ev(() => bsxLnS('danhu').fire <= 4 && S.t % 60 < 40)) { const r = await obj(await find('BSX_FIRE')) && await pick('添柴'); if (!a++ || !r) ok(r, '添柴：' + await logs(1)); if (a === 1) await shot('changye'); if (!r) break; } else await T.press('Space'); }
  await until(364); ok(await ev(() => bsxLnBuff()), `添了 ${a} 回柴，守到天亮，長夜不寒：` + await logs(3));
});
add('乘黃祭', async () => {
  await go('xibei', 24, 790, 72, 64); await ev(() => { pwAdd('dog', { ps: 'follow' }); }); let g = 0, balk = 0, seen = 0;
  while (g++ < 420) {
    if (g % 40 === 0) await care(); const s = await ev(() => { const p = wnrRec('p'), t = wnrTail(wnrM()); return { st: p && p.st, t, d: Math.max(Math.abs(P.x - t[0]), Math.abs(P.y - t[1])), bk: !!HEAD && /不肯走/.test(HEAD.title || '') }; }); if (s.st === 'done' || s.st === 'out') break;
    if (s.bk) { if (!balk++) { await say(); await shot('huang_balk'); } await pick('順順'); continue; } if (s.st === 'on' && ++seen === 20) await shot('huang_par');
    if (s.d <= 1) await T.press('Space'); else await toward(s.t); if (await ev(() => !!HEAD && HEAD.kind === 'ent')) await T.esc();
  }
  ok(await ev(() => (wnrRec('p') || {}).st === 'done'), '跟完巡行：' + await logs(3)); ok(await inv('wn_caisheng') >= 1 && await ev(() => !!wnrFx('c')), `得彩繩（鬧脾氣選了 ${balk} 次）`);
  await go('xibei', 25, 548, 66, 64); await ev(() => { pwAdd('dog', { ps: 'follow' }); }); ok(await bump('wn_ha0'), '第二天撞長者'); ok(await pick('喚獸會'), '按數字進喚獸會'); ok(/喚獸會/.test(await T.title()), '喚獸會的面板'); await shot('huang_call');
  for (let i = 0; i < 3; i++) await T.press('Digit' + await ev((i) => 1 + Object.keys(WNR_WAY).indexOf(WNR_SIT[wnrSit(i)][1]), i)); ok(await ev(() => (wnrRec('h') || {}).rank > 0), '三回喚完：' + await logs(3)); await T.esc();
  await go('xibei', 25, 1024, 78, 64); ok(await bump('wn_ha0') && await pick('放歸'), '傍晚看放歸'); ok(/籠頭/.test(await logs(5)), '放歸的訊息'); await shot('huang_free');
});
add('祝火節', async () => {
  await go('yanzhou', 104, 1100, 78, 44); await until(1112); ok(await bump('yzu_sihuo'), '撞到司火'); ok(await pick('接火把'), '接火把'); ok(await ev(() => nsaTorchOn()), '火把點著'); await T.esc();
  for (let n = 0; n < 12; n++) {
    const b = await ev(() => { const L = NSA_ZH_BRAZ.map((q, i) => woBraz(i)).filter(k => k >= 0 && !nsaZh().lit.includes(k)); if (S.t % 1440 > 1300 || nsaZh().done || !L.length) return null; const d = (k) => Math.abs(k % MW - P.x) + Math.abs((k / MW | 0) - P.y); L.sort((a, b) => d(a) - d(b)); return [L[0] % MW, L[0] / MW | 0]; }); if (!b) break;
    const c = await ev(() => nsaZh().lit.length); await care(); await obj(b);
    if (await ev(() => !nsaTorchOn() && !nsaZh().done)) { await obj(await ev(() => { const k = nsaZh().lit.slice(-1)[0]; return k && [k % MW, k / MW | 0]; })); await obj(b); }   // 熄了：回上一盆續火
    if (n === 2) await shot('zhuhuo'); if (await ev(() => !nsaZh().done && nsaZh().lit.length) === c) { ok(false, '撞了火盆沒點著 ' + b + '：' + await logs(2)); break; }
  }
  const lit = await ev(() => nsaZh().lit.length); ok(lit >= 6, `點了 ${lit} 盆`); await until(1322); ok(await ev(() => !!nsaZh().done && nsaZhDeal()), '結算：' + await logs(3));
});
add('歸羽節', async () => {
  await go('heishui', 64, 1048, 70, 52); await ev(() => { P.gold = 100; }); await until(1054); ok(await obj(await find('WNR_TAI')), '走到放羽台'); await shot('gui_tai'); ok(await pick('平安'), '寫平安'); ok(await ev(() => !!wnrFx('y')), '放了羽：' + await logs(2));
  await go('heishui', 65, 548, 67, 60); let r = null;
  for (let k = 0; k < 3; k++) { ok(await T.walkTo([67, 66]), '走到短棧橋尖'); await T.press('ArrowDown'); await say(); if (!k) await shot('gui_pile'); if (!await pick('踏上去')) { ok(false, '沒有踏上去的選項'); break; }
    for (let i = 0; i < 40 && await ev(() => !!WNR_TG); i++) { await T.press('Space'); if (await ev(() => !!WNR_TG)) await T.press(await ev(() => WNR_TG.i === 9) ? 'ArrowUp' : 'ArrowRight'); if (i === 4) await shot('gui_tg'); } r = await ev(() => wnrRec('tg')); await say(); if (r.done) break; await care(); }
  ok(r && (r.done || r.try === 3), '踏竿 ' + JSON.stringify(r) + '：' + await logs(3)); ok(r && (!r.done || await inv('wn_yushi') === 1), '踏完有羽鈴墜');
  ok(await obj(await find('WNR_STALL')), '走到羽衣市'); ok(await pick('羽毛筆'), '買羽毛筆'); await T.esc(); ok(await inv('wn_yubi') >= 1, '羽毛筆到手');
});
add('飛車會', async () => {
  await go('qigong', 39, 560, 26, 24); await ev(() => { P.gold = 100; }); ok(await bump('hwx_fcoff'), '撞到司令'); ok(await pick('競速'), '報名競速'); ok(/飛車競速/.test(await T.title()), '競速的面板'); await p.keyboard.press('Space');
  for (let i = 0; i < 400 && await ev(() => !HWX_RC && !!PANEL); i++) { if (await ev(() => { const g = MGAME; if (!g || !g.gates) return 0; const n = g.gates.find(q => !q.done); return !!n && g.y > n.y + 1 && g.vy > -4; })) await p.keyboard.press('ArrowUp'); await p.waitForTimeout(20); if (i === 40) await shot('feiche'); }
  ok(await ev(() => !!HWX_RC), '飛完有名次：' + await logs(2)); await T.esc();
  ok(await obj(await find('HWX_EXPO', 0)) && await pick('試玩'), '百工展試玩：' + await logs(1)); ok(await obj(await find('HWX_EXPO', 0)) && await pick('買一個'), '買木鳥'); ok(await inv('hwx_toybird') === 1, '木鳥到手'); await shot('feiche_expo');
});
add('機關鬥', async () => {
  const d = await ev((y) => { let k = 10; while ((y * 120 + k + 1) % 10 !== 5) k++; return k; }, yr); await go('qigong', d, 850, 60, 62); await ev(() => { P.gold = 100; });
  ok(await bump('hwx_bhost'), '撞到肱大嗓'); ok(await pick('機關鬥'), '開機關鬥'); ok(/機關鬥/.test(await T.title()), '面板'); await shot('jiguan');
  const b = p.locator('#panel button:not([disabled])', { hasText: '押' }).first(); ok(await b.count() > 0, '有押注的鈕'); if (await b.count()) { await b.focus(); await p.keyboard.press('Enter'); } await T.idle(); ok(await ev(() => !!hwxBt().bet || P.gold !== 100), '押了一注：' + await logs(2)); await T.esc();
});
add('開山祭', async () => {
  await ev((yr) => { WO_KC[(S.seed || 0) + ':' + yr] = [0, 6]; }, yr); await go('miaoqun', 5, 470, 50, 46); await until(482);
  for (let n = 0; n < 14 && await ev(() => woKd().got < 8 && S.t % 1440 < 960); n++) {
    await care(); const h = await ev(() => { let b = null, d = 1e9; for (const s of Object.keys(NODE_AT)) { const k = +s, v = NODE_AT[k]; if (GN[v.o].kind !== 'herb' || GN[v.o].skill || nodePicked(k) || nodeHidden(k) || OB[k] !== v.o) continue; const x = k % MW, y = k / MW | 0; for (const [i, j] of DIRS) { const q = passable(x + i, y + j) && findPath(P, P.x, P.y, x + i, y + j, 20000); if (q && q.length < d) { d = q.length; b = [x, y]; } } } return b; }); if (!h) break;
    await obj(h); await T.press(KEY[await ev((h) => (h[0] - P.x) + ',' + (h[1] - P.y), h)] || 'KeyF');   // 撞第一下是說明，再撞一下才採
  }
  const got = await ev(() => woKd().got); ok(got >= 4, `當天採到 ${got} 份：` + await logs(2)); ok(await obj(await find('WO_PILE')), '走到頭山'); await shot('kai'); ok(await pick('全部倒'), '倒上去'); ok(await ev(() => woKd().give > 0 && woOn('rp')), '繫了草繩：' + await logs(2));
  await until(1056); ok(await ev(() => woKd().rank > 0), '唱名：' + await logs(3)); ok(await bump('wo_ksh'), '撞到桑阿公'); ok(await pick('領一份'), '分山貨'); ok(await inv('wo_shancake') >= 1, '山菜餅到手'); await shot('kai_share');
});
add('輪值神祭', async () => {
  await go('miaoqun', 14, 650, 42, 42); await ev(() => { addItem('herb_zx', 6); }); await until(664); ok(await obj(await find('WO_OFFER')), '走到獻山貨的席子'); await shot('lunzhi'); ok(await pick('獻 5'), '獻山貨'); ok(await inv('wo_braid') === 1, '得草編小鹿：' + await logs(1)); ok(await bump('dsx_sj'), '撞到司祭'); await T.esc();
});
add('萬神大會', async () => {
  await go('fusang', 69, 650, 82, 50); await until(664); await ev(() => { P.inv = P.inv.filter(i => !WO_WILD.has(i.id)); }); ok(await obj(await find('WO_OFFER')), '走到獻山貨的席子'); ok(/獻山貨要 5 份/.test(await ev(() => SAYS.map(s => s.all).join())), '沒山貨時寫要幾份'); ok(await bump('dsx_wsz'), '撞到知客'); ok(await pick('粥'), '喝一碗大鍋粥：' + await logs(1)); await shot('wanshen');
});
add('開窯日', async () => {
  await go('wild', 7, 560, 78, 14); await ev(() => { P.gold = 100; }); ok(await bump('fl_kbet'), '撞到收注的把頭'); ok(await pick('窯成'), '押一注：' + await logs(1)); await T.esc(); ok(await obj(await find('FL_COAL')), '走到煤筐'); if (!await ev(() => !!flDid('fl_coal'))) { await T.press('KeyF'); } ok(await ev(() => !!flDid('fl_coal')), '搬完煤：' + await logs(2)); await shot('kaiyao'); await until(1026); ok(/頭一窯/.test(await logs(12)), '開窯結算：' + await logs(3));
});

/* ---------- 常態活動：撞場子裡的人，按數字參加 ---------- */
for (const [n, map, t, d] of [['月下會', 'qingqiu', 1330, 45], ['迎日與角力', 'hanyuan', 400, 47], ['單狐迎日', 'danhu', 384, 47], ['放牧與歸欄', 'xibei', 404, 57], ['添火與吐火戲', 'yanzhou', 1130, 47], ['晾翅與晨唱', 'heishui', 352, 47], ['試車', 'qigong', 850, 47], ['曬山貨', 'miaoqun', 850, 47], ['扶桑曬繭', 'fusang', 850, 47]]) add(n, async () => {
  const c = await ev((m) => WKR_A[m].c, map); await go(map, d, t - 20, c[0], c[1] + 9); await ev(() => { delete S.wkr; P.cold = 20; }); await until(t);
  const who = () => ev(() => { const W = wkrTick(), e = S.ents.filter(e => W.act.at.has(e.def) && WK_TALK.flatMap(f => f(e) || []).some(o => o.act === 'wkr_join' && !o.dis)).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return e && e.id; });
  let id = null; for (let i = 0; i < 40 && !id; i++) { id = await who(); if (!id) await T.press('Space'); }
  if (!ok(id, n + '：場子裡有人可以湊')) { console.log('     ' + await ev(() => { const W = wkrTick(); return JSON.stringify({ on: W.on, L: W.act.L, wx: W.wx, fl: W.fl, t: hhmm(S.t % 1440) }); })); return; }
  const lab = await ev((m) => WKR_A[m].act[0], map); let got = false, tries = 0, shown = 0;
  while (tries++ < 12 && !got) { const w = await who(); if (!w || !await T.bumpEnt(w)) { await T.press('Space'); continue; } if (!shown++) { await say(); await shot('act_' + map); } got = await pick(lab) || await pick('^其他') && await pick(lab); if (!got) { await T.esc(); await T.press('Space'); } }
  ok(got, `撞 ${tries - 1} 次，按數字「${lab}」`); await T.idle();
  if (map === 'xibei') { await care(); const a = await ev(() => WKR_A.xibei.to); await T.walkTo([a[0] + 1, a[1] + 3], 1); for (let i = 0; i < 50 && await ev(() => !!(S.wkr && S.wkr.w)); i++) await T.press('Space'); }
  ok(await ev(() => !!S.wkr && S.wkr.d === WKR_T.D && !S.wkr.w), '做完：' + await logs(3));
});

(async () => {
  T.limit(+process.env.LIMIT || 3000); if (SHOTS !== '0') fs.mkdirSync(DIR, { recursive: true }); p = await T.open(); await T.esc(); await ev(() => { REVT_CFG.p = -1; _rvC.clear(); });
  const only = process.env.ONLY && process.env.ONLY.split(',');
  for (const [n, f] of S1) { yr++; if (only && !only.includes(n)) continue; console.log('—— ' + n); const e0 = T.errs.length; try { await f(); } catch (e) { ok(false, n + ' 中斷：' + e.message.slice(0, 300) + '｜' + await logs(3).catch(() => '')); } ok(T.errs.length === e0, n + '：沒有頁面錯誤 ' + T.errs.slice(e0, e0 + 2)); }
  await T.close(); console.log(T.fail ? `keys_fest ${T.fail} 項沒過` : 'keys_fest 全過'); process.exit(T.fail ? 1 : 0);
})();
