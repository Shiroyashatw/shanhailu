// V2-8F 小遊戲、賭局、賽事、大賽的實玩腳本（不是回歸測試：run_all.sh 不跑它，要單獨跑）。
// 用法：node v2/tests/_mgplay.js [款式代號…]　　不給代號＝全部；給 list＝只列代號
//   SHOT=資料夾（預設 /tmp/v2mgplay）　每款截「開始／進行中／結算」，檔名 代號_1.png…
// 按鍵一律走 page.keyboard。時間用 page.clock 控著走（機器忙也不會按歪），所以看得準游標再按；進場前把人放到桌子旁邊、給足銀兩。
// 結果的檢查：面板寫的輸贏和身上的錢對得上；演出還沒完不能先看到結果；跑完沒有 JS 錯誤。
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = process.env.SHOT || '/tmp/v2mgplay'; fs.mkdirSync(SHOT, { recursive: true });
let p, errs = [], bad = 0, cur = '';
const ev = (f, a) => p.evaluate(f, a), run = (ms) => p.clock.runFor(ms);
const key = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await p.keyboard.press(k); await run(20); } };
const shot = async (n) => { await run(40); await p.screenshot({ path: `${SHOT}/${cur}_${n}.png` }); };
const ok = (c, m) => { if (!c) bad++; console.log(`${c ? '  ok  ' : '  FAIL'} ${cur}：${m}`); return c; };
const text = () => ev(() => (PANEL ? panelEl.innerText.replace(/\s+/g, ' ') : '（沒有面板）'));
const gold = () => ev(() => bxR2(P.gold));
const say = (m) => console.log(`        ${m}`);

async function boot() {
  const b = await chromium.launch(); p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on('pageerror', e => { errs.push(cur + '：' + e.message); }); p.on('console', m => { if (m.type() === 'error') errs.push(cur + '：' + m.text()); });
  await p.addInitScript(() => { window.NO_TUT = 1; let s = 4242; Math.random = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); });
  await p.clock.install({ time: new Date('2026-01-01T08:00:00') });
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => typeof S !== 'undefined' && S && S.ents);
  await p.clock.pauseAt(new Date('2026-01-01T08:01:00')); return b;
}
// 站到 (x,y) 旁邊（at 有給就站那一格）、時刻 h、第 d 天，往它走過去（真的按方向鍵），直到開出東西
async function go(map, x, y, h, o) {
  o = o || {};
  const { pre, ...o1 } = o;
  const k = await ev(([map, x, y, h, o]) => {
    if (PANEL) { PANEL.locked = 0; closePanel(); } if (HEAD) headClose();
    P.gold = o.gold || 500; P.hp = maxHp(); P.sat = 100; P.fat = 0; P.stance = 0; S.wanted = 0; S.over = 0;
    const d = o.d === undefined ? day() : o.d; S.t = Math.round(d * 1440 + h * 60); SHL_TIME._force({ wx: 'clear' });
    const D = [['ArrowUp', 0, 1], ['ArrowDown', 0, -1], ['ArrowRight', -1, 0], ['ArrowLeft', 1, 0]];
    if (mapId() !== map) gotoMap(map, x, y + 1);
    S.ents = S.ents.filter(e => e.k !== 'mon');
    const c = o.at ? D.filter(q => q[1] + x === o.at[0] && q[2] + y === o.at[1]) : D.filter(q => passable(x + q[1], y + q[2]));
    if (!c.length) return null; const q = c.find(q => !entAt(x + q[1], y + q[2])) || c[0], e = entAt(x + q[1], y + q[2]); if (e && e !== P) S.ents.splice(S.ents.indexOf(e), 1);
    P.x = x + q[1]; P.y = y + q[2]; P._path = null; mapTick({}); npcSync(); UI.refresh(); return q[0];
  }, [map, x, y, h, o1]);
  if (!k) { ok(0, `(${x},${y}) 旁邊沒有能站的格子`); return false; }
  await run(600);
  if (pre) { await ev(pre); await run(100); }
  const n0 = await ev(() => SAY_N);
  for (let i = 0; i < 4 && !await ev(() => !!(PANEL || HEAD)); i++) { await p.keyboard.press(k); await run(450); }
  if (o.bub && await ev(() => !(PANEL || HEAD))) return ok(await ev((n) => SAY_N > n, n0), '走過去撞上，頭上冒出說明泡泡（還不能選）');
  return ok(await ev(() => !!(PANEL || HEAD)), `走過去撞上，${await ev(() => (PANEL ? '開出「' + panelEl.querySelector('h2').innerText.replace(/\s+/g, ' ') + '」' : HEAD ? '頭上冒出按鈕' : '沒反應：' + S.log.slice(-2).map(l => l.t).join('｜')))}`);
}
// 共用面板開一局：回淨輸贏。n 有給就截「進行中」「結算」
const bxr = (x) => Math.round(x * 100) / 100;
async function bxRound(o, n) {
  o = o || {}; if (o.fix) await ev((f) => { window.BOXI_FIX = [f]; }, o.fix); if (o.reels) await ev((f) => { window.CAS_REELS = [f]; }, o.reels);
  if (o.pick) { await p.locator(`#panel [data-act="pick"][data-arg="${o.pick}"]`).click(); await p.mouse.move(5, 5); await run(40); }
  const s0 = await ev(() => ({ g: bxR2(P.gold), net: bxSt(PANEL.boxi.s).net, bet: BXA.bet, log: S.log.length && S.log[S.log.length - 1].t }));
  await key('Enter'); await run(o.mid || 500);
  const m = await ev(() => { const m = /身上 ([\d.]+) 兩・今天這裡 (\S+) 兩/.exec(panelEl.innerText); return { busy: bxBusy(), g: m && +m[1], net: m && m[2], hud: +document.getElementById('s-gold').textContent, log: S.log.slice(-3).map(l => l.t).join('｜'), res: BXA.res && BXA.res.txt }; });
  if (n) await shot(n);
  const leak = [m.g !== bxr(s0.g - s0.bet) && '標題的錢', m.net !== await ev((x) => bxSign(x), s0.net) && '今天淨贏', m.hud !== bxr(s0.g - s0.bet) && '底下的錢', m.res && m.log.includes(m.res) && m.log.includes('拿回') && !s0.log.includes(m.res) && '訊息列'].filter(Boolean);
  if (n && m.busy) ok(!leak.length, `演到一半沒有先露結果${leak.length ? '（露了：' + leak.join('、') + '）' : ''}`);
  for (let i = 0; i < 80 && await ev(() => PANEL && PANEL.boxi && bxBusy()); i++) await run(250);
  if (n) { await run(700); await shot(n + 1); } const r = await ev(() => ({ ret: BXA.res.ret, txt: BXA.res.txt, t: panelEl.innerText, g: bxR2(P.gold), hud: +document.getElementById('s-gold').textContent }));
  if (n) ok(Math.abs(r.g - (s0.g - s0.bet + r.ret)) < 0.02 && r.hud === r.g && r.t.includes(r.txt), `押 ${s0.bet}：${r.txt}；拿回 ${r.ret}；身上 ${s0.g} → ${r.g}`);
  return bxr(r.ret - s0.bet);
}
// 玩到贏過一次、輸過一次為止（最多 24 局）；有給 win／lose 的塞結果
async function both(win, lose) {
  const a = await bxRound(win, 2); let got = a > 0 ? 'w' : 'l', n = 1;
  if (lose) { await bxRound(lose, 4); return; }
  for (; n < 24; n++) { const d = await bxRound(win); if ((d > 0) !== (got === 'w')) { await shot(4); ok(1, `${d > 0 ? '贏' : '輸'}的那一局也看到了（第 ${n + 1} 局，${d > 0 ? '+' : ''}${d}）：${await ev(() => BXA.res.txt)}`); return; } }
  say(`玩了 ${n} 局都${got === 'w' ? '贏' : '輸'}，另一種沒碰到`);
}
const G = {};
const bx = (id, map, x, y, h, win, lose, o) => { G[id] = async () => { if (!await go(map, x, y, h, o)) return; await shot(1); await both(win, lose); await key('Escape'); ok(!await ev(() => !!PANEL), 'Esc 關得掉'); }; };

/* ---------- 賭桌 ---------- */
bx('sicbo', 'wild', 100, 18, 19, { pick: 'big', fix: [4, 5, 6] }, { fix: [1, 2, 3] });
bx('slot', 'zhenxi', 91, 23, 10);
bx('hlslot', 'zhennan', 67, 38, 20);
bx('fantan', 'zhennan', 67, 42, 20);
bx('cric', 'zhaoyao', 48, 43, 18);
bx('fire', 'yanzhou', 37, 22, 20);
bx('cock', 'zhenxi', 69, 54, 11);
bx('foot', 'guandao', 64, 36, 10);
bx('gearslot', 'qigong', 94, 46, 10);
// 飛車賽一天兩場，同一場重押結果一樣：贏的那次往後挑日子
G.feiche = async () => {
  let got = 0; for (let i = 0; i < 14 && got !== 3; i++) { if (!await go('qigong', 32, 18, 11, { d: 40 + i })) return; if (!i) await shot(1); got |= (await bxRound({}, i ? 0 : 2)) > 0 ? 1 : 2; if (got === 3 && i) await shot(4); await key('Escape'); }
  ok(!await ev(() => !!PANEL), 'Esc 關得掉'); ok(got === 3, `贏、輸都看到了（${got}）`);
};
bx('yayu', 'heishui', 62, 37, 10);
bx('diaobi', 'danhu', 30, 38, 10);

/* ---------- 看準了再按的（賭桌裡的手藝玩法） ---------- */
const wait = async (f, a, step, max) => { for (let i = 0; i < (max || 400); i++) { const r = await ev(f, a); if (r) return r; await run(step || 50); } return null; };
const note = () => ev(() => { const e = panelEl.querySelector('.bxres') || panelEl.querySelector('.say.me') || panelEl.querySelector('.note'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
const opt = async (act, arg) => { const l = p.locator(`#panel [data-act="${act}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`).first(); if (!await l.count() || await l.isDisabled()) return false; await l.click(); await p.mouse.move(5, 5); await run(40); return true; };
// 頭上的圓鈕：照圓鈕的順序按數字鍵；話還沒講完先按空白鍵
const wheel = async (txt) => { for (let i = 0; i < 12 && await ev(() => HEAD && typeof headWait === 'function' && headWait()); i++) await key('Space'); await run(300);
  const n = await ev((t) => { const L = [...document.querySelectorAll('#onmap .hb')], i = L.findIndex(b => b.innerText.replace(/\s/g, '').includes(t) || (b.getAttribute('aria-label') || b.title || '').includes(t)); return i < 0 ? L.map(b => b.innerText + (b.disabled ? '×' : '')).join('／') : i + 1; }, txt);
  if (typeof n !== 'number') { ok(0, `圓鈕裡沒有「${txt}」：${n}`); return false; } await key('Digit' + (n % 10)); await run(400); return true; };

// 投壺：看著力道條、準星按
const thThrow = async (good) => {
  for (let k = 0; k < 9; k++) {
    if (!await wait(() => { const L = PANEL && (PANEL.cdTh ? !CDT.fin && CDT.L : BXA.live); return !L ? 'end' : L.ph === 'pow' ? 1 : 0; }, null, 100)) return;
    if (await ev(() => (PANEL.cdTh ? CDT.fin : !BXA.live))) return;
    const d = await ev(() => { const L = PANEL.cdTh ? CDT.L : BXA.live; return L.ts + TH.pow * TH.pp / 2 - performance.now(); }); if (good) await run(Math.max(0, Math.round(d < 0 ? d + TH.pp : d)));
    await key('Space'); if (k === 1) await shot(good ? 2 : 5);
    const e = await ev(() => { const L = PANEL.cdTh ? CDT.L : BXA.live; return L.ts + TH.ap / 4 - performance.now(); }); if (good) await run(Math.max(0, Math.round(e))); await key('Space'); await run(600); if (k === 0) await shot(good ? 6 : 7);
  }
};
G.touhu = async () => { if (!await go('zhendong', 38, 48, 12)) return; await shot(1);
  for (const good of [1, 0]) { await key('Enter'); await thThrow(good); await run(300); await shot(good ? 3 : 4); const r = await ev(() => BXA.res && [BXA.res.txt, BXA.res.ret, BXA.rb]); ok(r && (good ? r[1] > r[2] : r[1] <= r[2]), `${good ? '看準了投' : '亂投'}：${r && r.join('・')}；${await note()}`); } await key('Escape'); };
G.shefu = async () => { if (!await go('zhendong', 40, 26, 10)) return; await shot(1);
  for (const good of [1, 0]) { await key('Enter'); await run(200); if (!good) { await key('Space', 2); } await shot(good ? 2 : 5); const a = await ev(() => BXA.live.opts.indexOf(SF_Q[BXA.live.q][0])); await key('Digit' + ((good ? a : (a + 1) % 4) + 1)); await run(300); await shot(good ? 3 : 4); const r = await ev(() => BXA.res); ok(r && (r.ret > 0) === !!good, `猜${good ? '對' : '錯'}：${await note()}`); } await key('Escape'); };
const jdFight = async (good, n) => { let s = 0; for (let i = 0; i < 1500; i++) { const st = await ev(() => (!BJDA.done && BJDA.st ? { tell: BJDA.st.tell, tz: BJDA.st.tz, pause: BJDA.st.pause } : null)); if (!st) return; if (st.tell > 0 && !st.pause) { if (!s++) await shot(n); if (good) await p.keyboard.press({ push: 'ArrowLeft', trip: 'ArrowDown', pull: 'ArrowRight' }[st.tz]); else await p.keyboard.press({ push: 'Digit3', trip: 'Digit1', pull: 'Digit2' }[st.tz]); await run(70); } else await run(30); } };
G.jiaodi = async () => { if (!await go('zhenbei', 50, 28, 16)) return; await shot(1);
  for (const good of [1, 0]) { await key('Enter'); await jdFight(good, good ? 2 : 5); await run(400); await shot(good ? 3 : 4); ok(await ev((g) => BJDA.done && (BJDA.st.sc[0] >= 2) === !!g, good), `${good ? '借力' : '按錯'}：${await note()}`); } await key('Escape'); };
const cuGame = async (good, n) => { let s = 0; for (let i = 0; i < 400; i++) { const ph = await ev(() => (BCUA.done ? 'done' : BCUA.ph)); if (ph === 'done') return; if (ph === 'aim') {
  const a = await ev(() => { const L = BCUA.st.stones.filter(x => !x.out && cuDist(x) <= BCU.hr + BCU.r).sort((a, b) => cuDist(a) - cuDist(b)); return L[0] && !L[0].mine ? { p: cuP(L[0].x + 14), ay: L[0].y * BCU.hx / Math.max(20, L[0].x), now: BCUA.aim } : { p: cuP(80), ay: 0, now: BCUA.aim }; });
  const d = Math.round((a.ay - a.now) / 0.5); if (good) await key(d < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(d)); else if (a.now > -6) await key('ArrowLeft', 12);
  await p.keyboard.down('Space'); await run(good ? Math.round(Math.min(1, a.p) * 850) : 60); if (!s++) await shot(n); await p.keyboard.up('Space'); } await run(150); } };
G.bingshi = async () => { if (!await go('hanyuan', 20, 43, 11, { pre: () => { for (const [id, n] of CU_STAKE) addItem(id, n * 4); UI.refresh(); } })) return; await shot(1);
  for (const good of [1, 0]) { let w; for (let k = 0; k < (good ? 5 : 1); k++) { await key('Enter'); await cuGame(good, good ? 2 : 5); w = await ev(() => BCUA.who); if (!good || w === 'me') break; } await run(300); await shot(good ? 3 : 4); ok(good ? w === 'me' : w !== 'me', `${good ? '瞄準了擲' : '亂擲'}：${await note()}`); } await key('Escape'); };
// 射箭（射藝試煉、賭箭、射日祭、月射、大比）：照箭飛的時間與風算好瞄點，上下鍵挪過去再放
const arrow = async (good) => {
  await key('Space'); await run(60);
  const a = await ev(() => { const g = MGAME; if (!g) return null; const Y = g.k === 'gy2_shot' ? (t, a) => gy2ShotY(g.st, a, t, g.w, g.ph) : (t, a) => nsaShotY(g.D, a, t, g.w, g.ph), t0 = (mgNow() - g.t0) / 1000; let best = null;
    for (let t = t0 + 0.9; t < 3.6; t += 0.02) { const [ay, ty] = Y(t, 0), aim = Math.round(ty - ay), e = Math.abs(ty - ay - aim); if (aim < 4 || aim > 36) continue; if (!best || e < best.e - 0.02) best = { e, aim, t }; if (e < 0.15) break; } return { aim: best.aim, t: best.t, now: g.aim }; });
  if (!a) return; const d = good ? a.aim - a.now : -30; await key(d < 0 ? 'ArrowUp' : 'ArrowDown', Math.min(30, Math.abs(d)));
  if (good) { const left = await ev((t) => t * 1000 - (mgNow() - MGAME.t0), a.t); if (left > 0) await run(Math.round(left)); } await key('Space');
};
const mgDone = () => wait(() => !MGAME, null, 100);
const arrows = async (n, good, sn) => { for (let i = 0; i < n; i++) { await arrow(good); if (i === 1) { await run(200); await shot(sn); } await mgDone(); await run(60); } };
G.gy2 = async () => { const pos = await (async () => { await ev(() => { if (mapId() !== 'ganyuan') gotoMap('ganyuan', 58, 53); }); return ev(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.GY2_POST || (ODEF[OB[k]] && /射位樁/.test(ODEF[OB[k]].n || ''))) return [k % MW, (k / MW) | 0]; }); })(); if (!pos) return ok(0, '找不到射位樁');
  if (!await go('ganyuan', pos[0], pos[1], 10)) return; if (await ev(() => !!PANEL && !PANEL.gy2)) await opt('c', 0); await shot(1);
  await key('Digit1'); for (let st = 0; st < 3; st++) { await arrows(3, 1, 2); await shot(3); ok(await ev((i) => gy2S().pass[i], st), `第 ${st + 1} 關：${await note()}`); if (st < 2) await key('Digit' + (st + 2)); }
  await key('Space'); await arrows(3, 0, 5); await shot(4); say('亂射：' + await note()); await key('Escape'); };
G.arch = async () => { for (const good of [1, 0]) { if (!await go('ganyuan', 58, 52, good ? 10 : 12)) return; if (good) await shot(1); await arrows(3, good, good ? 2 : 5); await shot(good ? 3 : 4); const t = await note(); ok(good ? /你贏了|平手/.test(t) : /你輸了/.test(t), t); await key('Escape'); } };
// 賽馬、放鴉賽：押、看、結算
G.race = async () => { if (!await go('zhenxi', 93, 23, 9.5)) return; await shot(1); let w = 0, l = 0;
  for (let k = 0; k < 4 && !(w && l); k++) { const g0 = await gold(); await key('Enter'); await key('KeyW'); await run(3000); const m = await ev(() => ({ t: panelEl.innerText, hud: +document.getElementById('s-gold').textContent, log: S.log.slice(-2).map(x => x.t).join('') })); if (!k) { await shot(2); ok(!/頭馬/.test(m.log) && m.hud === g0 - 5, `跑到一半沒露結果（底下的錢 ${m.hud}）`); } await wait(() => RCA.done, null, 300); await run(300); const g1 = await gold(); if (g1 > g0) { w++; await shot(4); } else { l++; await shot(3); } say(`第 ${k + 1} 場 ${g0} → ${g1}：${await note()}`); await key('Enter'); } await key('Escape'); };
G.ride = async () => { if (!await go('zhenxi', 93, 23, 9.6, { pre: () => { S.mount = { own: 1, k: 'horse', n: '小紅', map: mapId(), x: P.x, y: P.y, d: 3, ride: 1, tie: 0, since: S.t, lost: null, acc: 0 }; if (typeof mountSync === 'function') mountSync(); } })) return;
  await key('KeyR'); await run(200); await shot(1); say(await note()); await key('KeyR'); await run(300);
  for (let i = 0; i < 400 && await ev(() => RCA.mode === 'ride' && !RCA.done); i++) { if (i > 40) await p.keyboard.press('Space'); await run(80); if (i === 60) await shot(2); } await run(300); await shot(3); ok(await ev(() => RCA.done), await note()); await key('Escape'); await key('Escape'); };
G.crow = async () => { let w = 0, l = 0; for (let k = 0; k < 20 && !(w && l); k++) { if (!await go('sanwei', 40, 58, 15, { d: 40 + k })) return; if (!k) await shot(1); const g0 = await gold(); await key('Enter'); await key('KeyW'); await run(3000); if (!k) { await shot(2); const m = await ev(() => ({ net: /今天這裡 (\S+) 兩/.exec(panelEl.innerText)[1], hud: +document.getElementById('s-gold').textContent })); ok(m.net === '0' && m.hud === g0 - 5, `飛到一半沒露結果（今天這裡 ${m.net}、底下的錢 ${m.hud}）`); } await wait(() => BCRA.done, null, 300); await run(300); const g1 = await gold(); if (g1 > g0) { if (!w++) await shot(4); } else if (!l++) await shot(3); say(`${g0} → ${g1}：${await note()}`); await key('Escape'); await key('Escape'); } };

/* ---------- 製作：撞工作台 → 點配方 → 空白鍵 ---------- */
const DK = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
const mgLeft = (f) => ev(f).then(ms => (ms > 0 ? run(Math.round(ms)) : null));
const mgPlay = async (good, sn) => {   // 正在玩的那一局（MGAME）照種類按
  const k = await ev(() => MGAME && MGAME.k); if (!k) return ok(0, '小遊戲沒開始');
  await run(300); await shot(sn);
  if (!good) { if (k === 'cut' || k === 'stroke') { for (let i = 0; i < 3; i++) await key(await ev((D) => D[(MGAME.seq[MGAME.i] + 1) % 4], DK)); for (const d of await ev(() => MGAME.seq.slice(MGAME.i))) await key(DK[d]); } /* 錯三下再補對 */ else if (k === 'zq_tame') await key('Digit' + (await ev(() => (MGAME.a + 1) % 3) + 1)); else await key('Space', k === 'fire' || k === 'flip' ? 1 : 3); await wait(() => !MGAME || MGAME.res, null, 200, 150); }
  else if (k === 'fire') { await mgLeft(() => MGAME.t0 + MGAME.c * 750 - mgNow()); await key('Space'); }
  else if (k === 'flip') { await mgLeft(() => MGAME.t0 + (MGAME.a + MGAME.w / 2) * 3400 - mgNow()); await key('Space'); }
  else if (k === 'hammer' || k === 'bsx_lift') { for (let i = 0; i < 3 && await ev(() => MGAME && !MGAME.res); i++) { await mgLeft(() => MGAME.t0 + (MGAME.ts + 0.77) * 1000 - mgNow()); await key('Space'); } }
  else if (k === 'cut' || k === 'stroke') { for (const d of await ev(() => MGAME.seq.slice())) await key(DK[d]); }
  else if (k === 'nsb_row') { for (const b of await ev(() => MGAME.beats.slice())) { await run(Math.max(0, Math.round(b * 1000 - await ev(() => mgNow() - MGAME.t0)))); await key('Space'); } }
  else if (k === 'dsx_tea') { for (let i = 0; i < 3; i++) { await mgLeft(() => { const g = MGAME, t = (mgNow() - g.t0) / 1000; for (let u = t + 0.05; u < t + 6; u += 0.01) if (Math.abs(MGK.dsx_tea.pos(g, u) - g.c[g.i]) < 0.02) return (u - t) * 1000; return 0; }); await key('Space'); } }
  else if (k === 'hwx_race') { for (let i = 0; i < 300 && await ev(() => MGAME && !MGAME.res); i++) { if (await ev(() => { const G0 = MGAME.gates.find(q => !q.done); return G0 && MGAME.y > G0.y + 1.5 && MGAME.vy > -8; })) await p.keyboard.press('ArrowUp'); await run(30); } }
  else if (k === 'zq_tame') await key('Digit' + (await ev(() => MGAME.a) + 1));
  await run(150);
};
const craft = (id, bld, objs, rid, mats) => { G[id] = async () => {
  const at = await ev(([bld, objs]) => { if (mapId() !== 'wild') gotoMap('wild', 66, 40); for (let k = 0; k < MW * MH; k++) if (ZN[k] === BIDX[bld] && objs.some(o => OB[k] === O[o])) return [k % MW, (k / MW) | 0]; }, [bld, objs]);
  if (!at) return ok(0, '找不到工作台'); await ev(([m, r]) => { for (const [i, n] of m) addItem(i, n); P.learned = [...(P.learned || []), r]; gd('pijiang').rank = 1; }, [mats, rid]);
  if (!await go('wild', at[0], at[1], 10)) return; if (id === 'fu') { await key('Digit2'); await run(200); } 
  if (!await opt('rec', rid)) return ok(0, '配方點不到'); await shot(1);
  for (const good of [1, 0]) { await key('Space'); await mgPlay(good, good ? 2 : 5); await shot(good ? 3 : 4); const r = await ev(() => MGAME && MGAME.res); ok(good ? r === '好' : r === '差', `${good ? '看準了' : '亂按'}：${{ 好: '得心應手', 普: '普通', 差: '手忙腳亂' }[r]}`); await run(1200); await wait(() => !MGAME && !ACT && PANEL, null, 200, 60); await run(200); if (good) { say(await ev(() => S.log.slice(-2).map(l => l.t).join('｜'))); await shot(6); } }
  // 玩到一半按 Esc：放掉這一局、不扣料，面板還在
  const n0 = await ev((i) => countItem(i), mats[0][0]); await key('Space'); await run(300); const on = await ev(() => !!MGAME); await key('Escape'); ok(on && await ev(() => !MGAME && !!PANEL) && n0 === await ev((i) => countItem(i), mats[0][0]), '玩到一半 Esc：放掉這一局、不扣料'); await key('Escape');
}; };
craft('yao', 'hy_apoth', ['TABLE'], 'r_hp', [['herb_zx', 20]]);
craft('peng', 'hy_inn', ['FURNACE'], 'r_ck_stew', [['meat', 9], ['yam', 9], ['salt', 9], ['wood', 9]]);
craft('duan', 'hy_smith', ['ANVIL'], 'p_pickaxe', [['ore_fe', 20], ['wood', 9]]);
craft('pi', 'hy_leather', ['HIDERACK'], 'v_leather', [['leather_t', 20], ['bark', 9]]);
craft('fu', 'hy_shrine', ['ALTAR'], 'r_dingpo', [['huangzhi', 20], ['zhusha', 20], ['ink', 20]]);

/* ---------- 節慶：撞東西、跟人說話 ---------- */
// 走到人旁邊撞他說話，按頭上第幾顆鈕
const talk = async (map, def, d, h, txt, pre) => {
  await ev(([map, d, h]) => { if (PANEL) { PANEL.locked = 0; closePanel(); } if (HEAD) headClose(); S.t = d * 1440 + Math.round(h * 60); SHL_TIME._force({ wx: 'clear' }); gotoMap(map, 5, 5); S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); festSync(); }, [map, d, h]);
  for (let i = 0; i < 6 && !await ev((def) => S.ents.some(e => e.def === def && !e.dead), def); i++) await ev(() => { passTime(1, { safe: 1 }); });
  const at = await ev((def) => { const e = S.ents.find(q => q.def === def && !q.dead); return e && [e.x, e.y]; }, def); if (!at) { ok(0, `${def} 沒來`); return false; }
  if (!await go(map, at[0], at[1], h, { d, pre })) return false; await shot(1); return txt ? wheel(txt) : true;
};
const dOf = (id) => ev((id) => { const [q, d] = FLX[id].at; return q * 30 + d - 1; }, id);
const fest = async (good, sn) => { await key('Space'); await mgPlay(good, sn); await shot(sn + 1); const r = await ev(() => (MGAME ? MGAME.res : '')); await run(1500); say(`${good ? '看準' : '亂按'}：${r}；${await ev(() => S.log.slice(-1)[0].t)}`); return r; };
G.lift = async () => { const d = await dOf('bsx_dayue'); for (const good of [1, 0]) { if (!await go('zhenbei', 74, 60, 10, { d: d + (good ? 0 : 120) })) return; if (good) await shot(1); ok(await fest(good, good ? 2 : 4) === (good ? '好' : '差'), good ? '舉起來了' : '沒舉起來'); if (good) await shot(6); await key('Escape'); } };
G.row = async () => { const d = await dOf('nsb_kaiy'); for (const good of [0, 1]) { if (!await talk('zhaoyao', 'nsb_kyrow', d + (good ? 120 : 0), 10, '龍舟')) return; await shot(6); ok(await fest(good, good ? 2 : 4) === (good ? '好' : '差'), good ? '划贏' : '划輸'); await key('Escape'); } };
G.fly = async () => { const d = await dOf('hwx_feiche'); for (const good of [1, 0]) { if (!await talk('qigong', 'hwx_fcoff', d + (good ? 0 : 120), 10, '競速')) return; const r = await fest(good, good ? 2 : 4); ok(good ? r !== '差' : r !== '好', `飛完了（${r}）`); await shot(good ? 6 : 7); await key('Escape'); } };
G.tea = async () => { for (const good of [1, 0]) { if (!await go('zhendong', 11, 32, 14, { d: good ? 9 : 19, pre: () => addItem('zd_cha', 1) })) return; if (good) await shot(1); await key('Digit1'); await run(200); const r = await fest(good, good ? 2 : 4); ok(r === (good ? '好' : '差') || r === '普', `三段：${r}`); } };
G.worm = async () => { const d = await dOf('dsx_shaijing'); if (!await talk('zhendong', 'dsx_sjm', d, 9, '挑蛀書', () => { sjS().carry = DSX_SJ.trips; })) return; await run(100); await shot(2); const L = await ev(() => [...SJ_G.bad]); for (const i of L) await key(i < 9 ? 'Digit' + (i + 1) : ['Digit0', 'Minus', 'Equal'][i - 9]); ok(await ev(() => sjS().worm === 1), `用鍵盤挑出第 ${L.map(i => i + 1).join('、')} 本`); await shot(3); await key('Escape'); };
G.sheri = async () => { const d = await dOf('nsa_sheri'); if (!await talk('ganyuan', 'nsa_srhost', d, 8, '射')) return; await shot(6); await arrows(3, 1, 2); await run(200); await shot(3); ok(/抽了 3 支籤/.test(await note()), await note()); await key('Escape'); };
G.yueshe = async () => { if (!await talk('ganyuan', 'nsa_ysj', 74, 15, '射')) return; await run(200); await arrows(3, 1, 2); await run(200); await shot(3); ok(/排第/.test(await note()), await note()); await key('Escape'); };
G.pickcrow = async () => { const d = await dOf('klx_fangya'); if (!await talk('sanwei', 'klx_fyold', d, 9, '選鴉')) return; await run(200); await shot(2); for (let r = 0; r < 3; r++) await key('Digit' + (await ev((r) => klxPickRounds()[r].good, r) + 1)); await run(100); ok(/挑對 3 隻/.test(await text()), await text()); await shot(3); await key('Escape'); };
G.saiya = async () => { let w = 0, l = 0; for (let q = 1; q < 9 && !(w && l); q++) { if (!await talk('sanwei', 'klx_bookie', q * 30 + 19, 14, '押注')) return; await run(300); if (q === 1) await shot(2); const g0 = await gold(); await key('Digit1'); await run(200); await ev(() => { closePanel(); if (HEAD) headClose(); passTime(200, { safe: 1 }); }); await run(300); const g1 = await gold(), t = await text(); if (g1 > g0) { if (!w++) await shot(4); } else if (!l++) await shot(3); say(`${g0} → ${g1}：${t.slice(-60)}`); await key('Escape'); } ok(w && l, '押中、沒中都看到了'); };
G.catch = async () => { for (const good of [1, 0]) { const at = await ev((g) => { S.t = 65 * 1440 + 1260; window.BXN_CATCH = !!g; gotoMap('zhaoyao', 48, 45); const L = crSpots('zhaoyao', crNight()); const k = L[g ? 0 : 1]; return [k % MW, (k / MW) | 0]; }, good); if (!at) return ok(0, '沒有草地'); await ev(() => { addItem('bxn_jar', 2); });
  await ev(([x, y]) => { S.t = 65 * 1440 + 1260; SHL_TIME._force({ wx: 'clear' }); const q = DIRS.map(([a, b]) => [x + a, y + b]).find(c => passable(...c)); P.x = q[0]; P.y = q[1]; window._to = [x, y]; S.ents = S.ents.filter(e => e.k !== 'mon'); mapTick({}); UI.refresh(); }, at); await run(500); await shot(good ? 1 : 4);
  const k = await ev(() => { const dx = _to[0] - P.x, dy = _to[1] - P.y; return dx > 0 ? 'ArrowRight' : dx < 0 ? 'ArrowLeft' : dy > 0 ? 'ArrowDown' : 'ArrowUp'; }), n0 = await ev(() => bxnS().cric.length); for (let i = 0; i < 2; i++) { await key(k); await run(400); if (!i && good) await shot(2); } await run(3000); const n1 = await ev(() => bxnS().cric.length); ok(n1 - n0 === good, `${good ? '抓到' : '跑了'}：${await ev(() => S.log.slice(-1)[0].t)}`); if (good) await shot(3); } await ev(() => { delete window.BXN_CATCH; }); };
G.tame = async () => { for (const good of [1, 0]) { await ev(() => { if (PANEL) { PANEL.locked = 0; closePanel(); } gotoMap('wild', 60, 40); S.t = day() * 1440 + 600; S.ents = S.ents.filter(e => e.k !== 'mon'); S.mount = null; P.fat = 0; const p0 = [[60, 38], [62, 40], [58, 40], [60, 42]].find(q => passable(...q)); const e = zqSpawn(ZQ_CATCH.yema, p0); e.eat = S.t + 99; window.ZQ_HIT = 1; P.inv = P.inv.filter(i => i.id !== 'zq_lasso'); addItem('zq_lasso', 1); const i = P.inv.findIndex(q => q.id === 'zq_lasso'); useItem(i); }); await run(100); if (!await ev(() => PANEL && PANEL.zq)) return ok(0, '沒進馴服：' + await ev(() => S.log.slice(-1)[0].t)); if (good) await shot(1);
  await key('Space'); for (let i = 0; i < 9 && await ev(() => ZQ_T && !ZQ_T.res); i++) { if (!await wait(() => (MGAME && !MGAME.res) || (ZQ_T && ZQ_T.res), null, 100, 60)) break; if (await ev(() => !!(ZQ_T && ZQ_T.res))) break; await mgPlay(good, good ? 2 : 5); await run(900); } await run(500); await shot(good ? 3 : 4); ok(await ev(() => ZQ_T && ZQ_T.res) === (good ? 'ok' : 'no'), await ev(() => ZQ_T && ZQ_T.msg)); await key('Enter'); await run(100); } };

/* ---------- 鬥坑：名冊牌、押注、生死狀、下場 ---------- */
const pitIn = () => ev(() => { if (PANEL) { PANEL.locked = 0; closePanel(); } if (mapId() !== 'guandao') { gotoMap('wild', 100, 40); exitGo(MAPS.wild.exits.find(e => e.to === 'guandao')); } S.t = 3 * 1440 + 1260; blk().intro = 2; for (let sd = 1; [2, 3, 4, 9].some(n => raidAt(n) !== null); sd++) S.seed = sd; dyTick(); dyMapSync(); P.x = 20; P.y = 64; P.hp = maxHp(); P.fat = 0; P.gold = 500; MAPS.guandao.tick({}); UI.refresh(); });
const bump = async (tx, ty) => { const k = await ev(([x, y]) => { const D = [['ArrowUp', 0, 1], ['ArrowDown', 0, -1], ['ArrowRight', -1, 0], ['ArrowLeft', 1, 0]].filter(q => passable(x + q[1], y + q[2]) && !entAt(x + q[1], y + q[2])); if (!D.length) return null; P.x = x + D[0][1]; P.y = y + D[0][2]; P._path = null; return D[0][0]; }, [tx, ty]); await run(400); for (let i = 0; i < 3 && k && !await ev(() => !!(PANEL || HEAD)); i++) { await p.keyboard.press(k); await run(400); } return ok(await ev(() => !!(PANEL || HEAD)), '撞上去開得出來：' + (await text()).slice(0, 40)); };
G.pit = async () => { await pitIn(); if (await bump(21, 62)) { await run(300); await shot(1); await key('Escape'); ok(!await ev(() => !!PANEL), '名冊 Esc 關得掉'); }
  if (await bump(25, 63)) { await run(200); await shot(2); const t0 = await gold(); say(await ev(() => [...panelEl.querySelectorAll('.opt')].map(b => b.innerText.replace(/\s+/g, ' ')).join('／'))); await key('Digit1'); await run(200); await shot(3); say(`按 1：${t0} → ${await gold()}；${await ev(() => S.log.slice(-1)[0].t)}`); await key('Escape'); }
  await ev(() => { P.x = 20; P.y = 65; while (S.t % 1440 < 1318) passTime(2, { safe: 1 }); }); await ev(() => { for (let i = 0; i < 40 && !(S.eb.pit.live && pitEnts().length === 2); i++) passTime(2, { safe: 1 }); }); await run(500); await shot(4); for (let i = 0; i < 90 && await ev(() => !!S.eb.pit.live); i++) { await ev(() => { passTime(2, { safe: 1 }); }); await run(100); } say('打完：' + await ev(() => S.log.slice(-3).map(l => l.t).join('｜')) + '；' + await gold());
  const b = await ev(() => { const e = pitBoss(); return e && [e.x, e.y]; }); if (!b || !await bump(...b)) return; await shot(5); if (!await wheel('生死狀')) return; await run(300); await shot(6); say(await ev(() => [...panelEl.querySelectorAll('.opt')].map(b => b.innerText.replace(/\s+/g, ' ')).join('／'))); await key('Digit1'); await run(300); if (await ev(() => S.eb.pit.oath === null)) await key('Digit1'); await run(300); await shot(7); ok(await ev(() => S.eb.pit.oath !== null), '簽了生死狀'); await key('Escape'); };
// 比武榜與對戰表
G.tn = async () => {
  const D = await ev(() => { tnUse('local'); return tnNextD(day() + 6, 'local'); }), [x, y] = await ev(() => TN.cboard);
  if (!await go('guandao', x, y, 10, { d: D - 3, bub: 1 })) return; await shot(1); await key('Escape');
  const d = await ev((D) => { const d0 = D + TN.after - 1; S.t = d0 * 1440 + 480; mapTick({}); for (let i = 0; i < 60 && !(tnNow() && tnNow().br); i++) passTime(5, { safe: 1 }); return d0; }, D);
  if (!await go('guandao', x, y, 10, { d })) return; await key('Digit1'); await run(400); await shot(2); ok(/對戰表/.test(await text()), (await text()).slice(0, 80)); await key('Escape'); ok(!await ev(() => !!PANEL), 'Esc 關得掉');
};

/* ---------- 玩到一半：Esc、換面板（C 角色）、存讀檔 ---------- */
G.mid = async () => {
  for (const [n, map, x, y, h, pre] of [['骰寶', 'wild', 100, 18, 19], ['番攤', 'zhennan', 67, 42, 20], ['賽馬', 'zhenxi', 93, 23, 9.5], ['鬥雞', 'zhenxi', 69, 54, 11], ['放鴉賽', 'sanwei', 40, 58, 15], ['投壺', 'zhendong', 38, 48, 12], ['射覆', 'zhendong', 40, 26, 10], ['角抵', 'zhenbei', 50, 28, 16], ['冰上擲石', 'hanyuan', 20, 43, 11, () => { for (const [id, k] of CU_STAKE) addItem(id, k * 4); }], ['划拳', 'wild', 97, 16, 19]]) {
    for (const how of ['Esc', 'C 鍵', '存讀檔']) {
      if (!await go(map, x, y, h, { pre })) return; const g0 = await gold(); await key('Enter'); await run(300); if (/賽馬|放鴉賽/.test(n)) await key('KeyW'); await run(700);
      const g1 = await gold();
      if (how === 'Esc') await key('Escape'); else if (how === 'C 鍵') await key('KeyC'); else await ev(() => loadState(serialize()));
      await run(9000); const g2 = await gold(), t = await ev(() => S.log.slice(-1)[0].t);
      await ev(() => { if (PANEL) { PANEL.locked = 0; closePanel(); } }); await run(1500);
      ok(Math.abs(g2 - g1) < 0.02 || how !== '存讀檔', `${n}・${how}：${g0} → 開局 ${g1} → 之後 ${g2}；${t}`);
      ok(!await ev(() => (PANEL ? '面板還在' : ACT ? '動作還卡著' : '')), `${n}・${how}：收得乾淨`);
    }
  }
};

/* ---------- 十三場大賽：撞榜報名 → 每一輪撞場子上場 → 結算、看榜 ---------- */
const CP = {
  hq: async () => { for (let i = 0; i < 60 && await ev(() => PANEL && !CUPH.fin); i++) { await key('Digit' + (i % 4)); if (i % 3 === 0) await key('ArrowDown'); await key('Enter'); await run(800); if (i === 1) await shot(4); await wait(() => CUPH.done, null, 200, 30); } },
  jiaodi: async () => { await jdFight(1, 4); }, bingshi: async () => { await cuGame(1, 4); }, arch: async () => { await arrows(3, 1, 4); },
  touhu: async () => { await thThrow(1); for (let i = 0; i < 6 && await ev(() => !!(CDT.sf && PANEL && !/回去|看榜/.test(''))); i++) { await run(200); const a = await ev(() => { const Q = CDT.sf; return Q && Q.opts && SF_Q[Q.q] ? Q.opts.indexOf(SF_Q[Q.q][0]) : -1; }); if (a < 0) break; await shot(7); await key('Digit' + (a + 1)); await run(500); break; } },
  cric: async () => { for (let i = 0; i < 4 && await ev(() => PANEL && !CNQ.fin); i++) { await key('Enter'); await run(900); if (!i) { await shot(4); say('咬到一半的標題：' + (await text()).slice(0, 60)); } await wait(() => CNQ.done, null, 250, 60); } },
  cock: async () => { await key('Enter'); await run(1500); await shot(4); say('打到一半訊息列：' + await ev(() => S.log.slice(-1)[0].t)); await wait(() => CXK.done, null, 250, 80); },
  foot: async () => { let n = 0; for (let i = 0; i < 400 && await ev(() => PANEL && !CUPR.fin); i++) { await p.keyboard.press('Space'); await run(i % 3 ? 90 : 160); if (++n === 40) await shot(4); } },
  crow: async () => { await run(3000); await shot(4); const t = await note(); ok(!/第 \d 個/.test(t), `飛到一半先不寫名次（${t}）`); await wait(() => CBY.fin, null, 300, 200); }
}; CP.race = CP.foot;
const cupPre = { foot: () => { if (S.mount) S.mount.ride = 0; }, bingshi: () => { for (const [i, n] of CU_STAKE) addItem(i, n * 4); }, race: () => { S.mount = { own: 1, n: '棗兒', map: mapId(), x: P.x, y: P.y, d: 0, ride: 1 }; }, cric: () => { bxnS().cric = [{ n: '青頭', ya: 9, li: 9, dan: 9, col: '#4a6a3a', hd: '#2a4a2a' }]; }, crow: () => { if (!countItem('sw3_raven')) addItem('sw3_raven', 1); klxRS().fed = 9; }, cock: () => { xsS('ck').mine = { n: '鐵嘴', pw: 9, gt: 6, w: 0, l: 0, hurt: 0, fought: -1, bought: day() }; if (!countItem('xs_cock')) addItem('xs_cock', 1); } };
const cup = (id) => { G['cup_' + id] = async () => {
  const D = await ev((id) => { const D = CUP[id]; if (D.map !== mapId()) gotoMap(D.map, D.board[0], D.board[1] + 1); S.cup = undefined; cupGo(id, 'post'); mapTick({}); cupS().cur[id].chk = 1; /* 這一帶剛好出事會停辦：實玩時不擲 */ const s = BX.S[D.site]; return { map: D.map, board: D.board, rounds: D.rounds, fmt: D.fmt, game: D.game, site: (s.at && s.at[0]) || D.board, d: Math.floor(S.t / 1440) }; }, id);
  if (cupPre[D.game]) await ev(cupPre[D.game]); if (!await go(D.map, ...D.board, 10, { d: D.d, pre: cupPre[D.game] })) return; await shot(1);
  const g0 = await gold(); await key('Enter'); await run(100); const sg = await ev((id) => !!cupS().cur[id].sign, id); if (id !== 'cdfc') ok(sg, `報名（${g0} → ${await gold()}）：${await note()}`); else { await opt('gobet'); ok(await ev((id) => !!cupS().cur[id].bet, id), `只押不下場：${await note()}`); } await shot(2); await key('Escape');
  const kids = await ev(([id]) => { cupGo(id, 0); S.t -= 30; if (typeof LC_T !== 'undefined') LC_T = S.t; mapTick({}); for (let i = 0; i < 12; i++) passTime(2, { safe: 1 }); return S.ents.filter(e => e.k === 'npc' && DEF[e.def] && (DEF[e.def].look.kid || DEF[e.def].job === 'kid') && Math.max(Math.abs(e.x - CUP[id].board[0]), Math.abs(e.y - CUP[id].board[1])) < 7).map(e => DEF[e.def].n); }, [id]); ok(!kids.length, `場邊沒有孩子${kids.length ? '：' + kids.join('、') : ''}`);
  if (id === 'cdfc') { await ev((id) => { cupGo(id, 0); S.t += 70; mapTick({}); }, id); if (!await go(D.map, ...D.site, 0, { d: await ev(() => S.t / 1440), h: 0 })) return; await run(2500); await shot(4); const t = await note(); ok(!/先過紅旗/.test(t), `飛到一半先不寫頭名（${t}）`); await wait(() => CDW.end, null, 300, 200); await run(200); await shot(5); ok(/先過紅旗/.test(await note()), await note()); await key('Escape'); }
  for (let r = 0; r < (D.fmt === 'chip' ? 1 : id === 'cdfc' ? 0 : 3); r++) {
    const T = await ev(([id, r]) => { cupGo(id, r); S.t -= 5; return S.t / 1440; }, [id, r]); if (!await ev((id) => { cupStep(CUP[id], cupS().cur[id]); return !!cupTurn(CUP[id]); }, id)) { say(`第 ${r + 1} 輪沒輪到你（${await ev((id) => cupNext(CUP[id], cupS().cur[id]) || '別組的場，或已出局', id)}）`); if (D.fmt === 'race') continue; break; }
    if (!await go(D.map, ...D.site, 0, { d: T, pre: cupPre[D.game] })) return; if (!r) await shot(3); 
    if (D.fmt === 'chip') { for (let i = 0; i < 12 && await ev(() => PANEL && !panelEl.querySelector('[data-act="go"]').disabled); i++) { const n0 = await ev((id) => { const c = cupS().cur[id]; return c.ch.n[c.E.indexOf('me')]; }, id); await key('Enter'); await run(500); const t = await ev(() => /你的籌碼 (\d+)/.exec(panelEl.innerText)[1]); if (!i) { await shot(4); ok(+t === n0, `搖盅的時候籌碼還是 ${n0}（面板寫 ${t}）`); } await wait(() => CUPA.done, null, 250, 60); await run(100); if (!i) await shot(5); } }
    else { await CP[D.game](); await run(400); if (!r) await shot(5); }
    say(`${['第一輪', '第二輪', '決賽'][r]}：${await note()}｜${await ev(() => S.log.slice(-1)[0].t)}`); if (r === 2) await shot(8); await key('Enter'); await run(100); if (await ev(() => !!PANEL)) await key('Escape');
  }
  await ev((id) => { const D = CUP[id]; cupGo(id, D.rounds.length - 1); S.t = Math.min(S.t + 150, Math.floor(S.t / 1440) * 1440 + 1435); mapTick({}); }, id); if (!await go(D.map, ...D.board, 0, { d: await ev(() => S.t / 1440) })) return; await shot(6); ok(await ev((id) => !!cupS().cur[id].done, id), '榜上收場：' + await note()); await key('Escape'); }; };
['jw', 'dw', 'yz', 'cb_jd', 'cb_cu', 'cb_cy', 'cxbh', 'cxck', 'cdsj', 'cdfc', 'cnft', 'cnsr', 'cnqx'].forEach(cup);

(async () => {
  const want = process.argv.slice(2); if (want[0] === 'list') return console.log(Object.keys(G).join(' '));
  const b = await boot();
  for (const id of want.length ? want : Object.keys(G)) { cur = id; console.log(`【${id}】`); if (!G[id]) { ok(0, '沒有這一款'); continue; } const e0 = errs.length; try { await G[id](); } catch (e) { ok(0, '跑到一半斷了：' + e.message.split('\n')[0]); } ok(errs.length === e0, '沒有 JS 錯誤' + (errs.length > e0 ? '：' + errs.slice(e0).join('｜') : '')); }
  await b.close(); console.log(bad ? `有 ${bad} 項不對` : '都對'); process.exit(bad ? 1 : 0);
})();
