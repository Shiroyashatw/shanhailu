// V2-O4 舊存檔：fixtures/save50.json 是第 50 批（de830fce）開的新局，玩了五天、去過青丘、西北郊、寒淵。
// 現在的版本讀它：不丟錯、該在的人都在；七張異族的圖各過一天，沒有人卡住、進牆、出界；存了再讀，一樣。
// 用法：node oldsave.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const RAW = fs.readFileSync(path.join(__dirname, 'fixtures/save50.json'), 'utf8'), OLD = JSON.parse(RAW);
const RACE_MAPS = { qingqiu: '狐', hanyuan: '夸父', xibei: '白民', yanzhou: '厭火', heishui: '羽民', qigong: '奇肱', miaoqun: '毛民' };
let fail = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fail++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (sv) => { const p = await b.newPage({ viewport: { width: 1280, height: 800 } }); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.addInitScript((sv) => { window.NO_TUT = 1; if (sv) localStorage.setItem('shanhailu2.save.v2', sv); }, sv); await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); return p; };
  // 對照：這一版開新局，同一刻走進同樣的圖，圖上有誰
  const who = (p, t) => p.evaluate(([L, t]) => { const o = {}; for (const m of L) { S.t = t; gotoMap(m, ...(MAPS[m].entry || [40, 40])); o[m] = S.ents.filter(e => e.k === 'npc' && !e.dead && DEF[e.def] && DEF[e.def].map === m).map(e => e.def); } return o; }, [Object.keys(RACE_MAPS), t]);
  const n = await open(''), want = await who(n, OLD.t); await n.close();

  const p = await open(RAW), r0 = await p.evaluate(() => ({ t: S.t, seed: S.seed, bad: !!localStorage.getItem(SAVE_KEY + '.bad'), map: mapId(), gold: P.gold, inv: P.inv.map(i => i.id + '×' + i.n).join(), ents: S.ents.filter(e => !e.dead).map(e => e.def || e.mon) }));
  ok(!r0.bad && r0.t === OLD.t && r0.seed === OLD.seed, `舊存檔讀進來了（${OLD.t} 分、種子 ${r0.seed}）`);
  ok(r0.map === OLD.map && r0.gold === OLD.player.gold && r0.inv === OLD.player.inv.map(i => i.id + '×' + i.n).join(), `人在 ${r0.map}、${r0.gold} 兩、背包 ${OLD.player.inv.length} 樣都沒變`);
  const lost = OLD.ents.filter(e => !e.dead && e.def && !r0.ents.includes(e.def)).map(e => e.def); ok(!lost.length, '存檔那張圖的人都在 ' + lost);
  ok(!errs.length, '讀檔沒有丟錯 ' + errs.slice(0, 3));
  const got = await who(p, OLD.t); for (const m in RACE_MAPS) { const L = want[m].filter(d => !got[m].includes(d)); ok(want[m].length > 3 && !L.length, `${RACE_MAPS[m]}（${m}）該在的 ${want[m].length} 人都在 ${L}`); }
  await p.close();

  /* ---------- 一週：每族的圖各過一天 ---------- */
  const q = await open(RAW); await q.evaluate(() => { REVT_CFG.p = -1; window.TRIED = new Set(); const F0 = stepTo; stepTo = function (e, x, y) { if (e.k === 'npc' && Math.abs(e.x - x) + Math.abs(e.y - y) > 1) TRIED.add(e); return F0.apply(this, arguments); }; });
  for (const m in RACE_MAPS) { const e0 = errs.length, r = await q.evaluate((m) => {
    gotoMap(m, ...(MAPS[m].entry || [40, 40])); const t0 = S.t, run = new Map(), stuck = {}, wall = {}; let guard = 0;
    while (S.t < t0 + 1440 && guard++ < 900) {
      if (PANEL) { PANEL.locked = 0; closePanel(); } headClose(); S.arrest = null; P.hp = maxHp(); P.sat = 90; P.fat = P.cold = 0; S.ents = S.ents.filter(e => e.k !== 'mon');   // 只看鎮上的人
      const at = new Map(S.ents.map(e => [e, e.x + ',' + e.y])); TRIED.clear(); passTime(2, {});
      for (const e of S.ents) { if (e.dead || e.k !== 'npc') continue; const nm = (DEF[e.def] || {}).n || e.def, o = inb(e.x, e.y) ? OB[K(e.x, e.y)] : -1; if (o < 0 || (o >= O.WALL_H && o <= O.WALL_R) || o === O.DWALL) wall[nm + '@' + e.x + ',' + e.y] = 1;
        if (TRIED.has(e) && at.get(e) === e.x + ',' + e.y) { const v = (run.get(e) || 0) + 2; run.set(e, v); if (v >= 120) stuck[nm] = `${e.x},${e.y}→${e._pt % MW},${(e._pt / MW) | 0}`; } else run.set(e, 0); }
    }
    return { days: (S.t - t0) / 1440, map: mapId(), over: !!S.over, stuck, wall, n: S.ents.filter(e => e.k === 'npc' && !e.dead).length };
  }, m); ok(r.days >= 1 && r.map === m && !r.over && !Object.keys(r.stuck).length && !Object.keys(r.wall).length && errs.length === e0, `${RACE_MAPS[m]}（${m}）過了一天，${r.n} 人 ${JSON.stringify(r.stuck)}${JSON.stringify(r.wall)}${errs.slice(e0, e0 + 3)}`); }

  /* ---------- 存了再讀，一樣 ---------- */
  const [s1, s1b] = await q.evaluate(() => { const a = serialize(); loadState(a); return [a, serialize()]; }), w = await open(s1), s2 = await w.evaluate(() => serialize());
  const diff = (a, b, at, out) => { if (out.length > 5) return out; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], at + '.' + k, out); } else if (a !== b) out.push(`${at}：${JSON.stringify(a)}→${JSON.stringify(b)}`.slice(0, 140)); return out; };
  const D = diff(JSON.parse(s1), JSON.parse(s1b), 'S', []); ok(!D.length, `存了再讀一樣（${s1.length} 字） ${D.join('｜')}`);
  // 重開網頁：畫面跑起來會補幾張空表（大事件、好感），只比時間、所在、你、圖上的人
  const cut = (s) => { const { t, map, seed, player, ents } = JSON.parse(s); return { t, map, seed, player, ents }; }, E = diff(cut(s1), cut(s2), 'S', []); ok(!E.length, '重開網頁再讀，時間、所在、你、圖上的人都一樣 ' + E.join('｜')); ok(!errs.length, '全程沒有錯誤 ' + errs.slice(0, 3));
  await b.close(); console.log(fail ? `oldsave ${fail} 項沒過` : 'oldsave 全過'); process.exit(fail ? 1 : 0);
})();
