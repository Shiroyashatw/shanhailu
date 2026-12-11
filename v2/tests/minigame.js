// PF 製作小遊戲：五種製作面板開得起來、左邊是背包材料格、配方格亮暗、三檔結果接到規則、做多份只玩一次、得心應手三次出老手鈕、時間照舊走；
// 真的按鍵玩煉藥（空白鍵）與皮件（方向鍵）。截圖到 /tmp/pf_mg/（給 SHOT=資料夾 換地方）
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const SHOT = (process.env.SHOT || '/tmp/pf_mg') + '/'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  const errs = [];
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => { window.FT = 0; window.MG_NOW = () => window.FT; });   // 小遊戲的時鐘由測試控制
  await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const fail = [], ok = (c, m) => { if (!c) fail.push(m); return c; };
  await ev(() => {
    window.prep = () => {
      newGame(); closePanel(); mgameStop(); S.ents = S.ents.filter(e => e.k !== 'mon'); P.gold = 500; takeItems('pot_hp', 9); delete window.MG_TEST; window.ACT_FAST = true;
      ['herb_zx', 'leaf_qx', 'meat', 'yam', 'ore_fe', 'huangzhi', 'zhusha', 'ink', 'ye_vine', 'leather_t', 'salt'].forEach(k => addItem(k, 8)); addItem('bread', 3);
      P.learned = ['r_dingpo', 'v_leather', 'r_ck_stew']; gd('pijiang').rank = 1;
    };
    window.cells = (sel) => [...panelEl.querySelectorAll(sel)].map(b => ({ arg: b.dataset.arg, dim: b.classList.contains('dim'), name: b.getAttribute('aria-label') }));
  });

  // 1. 五種面板：左邊是背包格子（只列這種製作的料），右邊配方格子亮暗、選了顯示「材料 → 成品」、小遊戲畫布
  const P5 = [['yao', 'hy_apoth', 'r_hp'], ['peng', 'hy_inn', 'r_ck_stew'], ['duan', 'hy_smith', 'p_pickaxe'], ['pi', 'hy_leather', 'v_leather'], ['fu', 'hy_shrine', 'r_dingpo']];
  for (const [sk, place, rid] of P5) {
    const r = await ev(([sk, place, rid]) => {
      prep(); craftPanel(sk, place); const mats = cells('.cp > div:first-child .grid .gc[data-act="add"]'), recs = cells('[data-act="rec"]');
      PANEL.on.rec.call(PANEL, rid); renderPanel();
      return { mats, recs, bread: mats.some(m => m.arg === 'pick' || m.arg === 'bread' && sk !== 'peng'), fml: panelEl.querySelectorAll('.fml .gc').length, cv: !!panelEl.querySelector('canvas.mgc'), sel: !!panelEl.querySelector(`.gc.sel[data-act="rec"][data-arg="${rid}"]`), make: !panelEl.querySelector('[data-act="make"]').disabled, why: craftPlan(PANEL.c).why };
    }, [sk, place, rid]);
    ok(r.mats.length > 0 && !r.bread, `${sk}：左邊不是材料格 ` + JSON.stringify(r.mats));
    ok(r.recs.some(x => x.arg === rid && !x.dim), `${sk}：${rid} 該亮 ` + JSON.stringify(r.recs));
    ok(r.fml >= 2 && r.cv && r.sel && r.make, `${sk}：選了配方沒有材料→成品、畫布或開始鈕 ` + JSON.stringify(r));
  }
  // 缺料的暗：煉藥的提神湯藥沒料、打造的鐵鎚粗鐵不夠
  const dim = await ev(() => {
    prep(); takeItems('leaf_qx', 8); craftPanel('yao', 'hy_apoth'); const y = cells('[data-act="rec"]');
    takeItems('ore_fe', 7); closePanel(); craftPanel('duan', 'hy_smith'); const d = cells('[data-act="rec"]');
    PANEL.on.rec.call(PANEL, 'p_hammer'); renderPanel(); const lack = panelEl.querySelectorAll('.fml .gc.lack').length;
    return { y, d, lack };
  });
  ok(dim.y.find(x => x.arg === 'r_hp' && !x.dim) && dim.y.find(x => x.arg === 'r_ft' && x.dim), '煉藥：缺料的方子沒變暗 ' + JSON.stringify(dim.y));
  ok(dim.d.find(x => x.arg === 'p_hammer' && x.dim) && dim.lack >= 1, '打造：粗鐵不夠的圖樣沒變暗、沒標紅 ' + JSON.stringify(dim));

  // 2. 三檔接到規則：做的那一刻成功率、品級機率往好／壞推一小步；普通＝原樣；預覽不動
  const fx = await ev(() => {
    prep(); const c = craftNew('yao', 'hy_apoth'), c2 = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp'); craftFill(c2, 'r_hp'); c.input = { herb_zx: 6 };   // 料多：有失手的機會；照方子兩份：品級有兩檔
    const at = (t) => { MGAME_CUR = t; try { return { ok: craftPlan(c).pOk, o: craftPlan(c2).odds }; } finally { MGAME_CUR = null; } };
    return { base: at(null), good: at('好'), norm: at('普'), bad: at('差'), after: craftPlan(c).pOk };
  });
  const lo = (o) => o[Object.keys(o)[0]];
  ok(Math.abs(fx.good.ok - Math.min(1, fx.base.ok + 0.05)) < 1e-9 && Math.abs(fx.bad.ok - (fx.base.ok - 0.05)) < 1e-9 && fx.norm.ok === fx.base.ok && fx.after === fx.base.ok, '成功率沒照三檔加減 ' + JSON.stringify(fx));
  ok(JSON.stringify(fx.norm.o) === JSON.stringify(fx.base.o) && Object.keys(fx.base.o).length >= 2 && fx.good.o.white < fx.base.o.white && fx.bad.o.white > fx.base.o.white - 1e-9, '品級機率沒照三檔挪 ' + JSON.stringify(fx));
  // 本來就 100% 成功的不會因為手忙腳亂失敗；只有一檔品級的不挪（不破封頂）
  const sure = await ev(() => { prep(); const c = craftNew('yao', 'hy_apoth'); craftFill(c, 'r_hp'); MGAME_CUR = '差'; try { return craftPlan(c).pOk; } finally { MGAME_CUR = null; } });
  ok(sure === 1, '100% 的方子手忙腳亂變成會失手 ' + sure);
  ok(JSON.stringify(await ev(() => mgameShift({ white: 1 }, 0.15))) === '{"white":1}', '只有凡品也往上挪了');
  // 做的時候真的帶著那一檔（MG_TEST 直接給結果）
  const tiers = await ev(() => {
    const out = {};
    for (const t of ['好', '普', '差']) {
      prep(); window.ACT_FAST = false; window.MG_TEST = t; const seen = [], M0 = craftMake; craftMake = function (c) { seen.push(MGAME_CUR); return M0(c); };
      try { craftPanel('yao', 'hy_apoth'); PANEL.on.rec.call(PANEL, 'r_hp'); window.ACT_FAST = true; PANEL.on.make.call(PANEL); renderPanel(); } finally { craftMake = M0; }
      out[t] = { seen, pot: countItem('pot_hp'), last: PANEL && PANEL.last, res: (panelEl.querySelector('.mg-res') || {}).textContent, cur: MGAME_CUR };
    }
    return out;
  });
  for (const t of ['好', '普', '差']) ok(tiers[t].seen.join() === t && tiers[t].pot === 1 && tiers[t].last === t && tiers[t].res === { 好: '得心應手', 普: '普通', 差: '手忙腳亂' }[t] && tiers[t].cur === null, `「${t}」沒接到規則 ` + JSON.stringify(tiers[t]));

  // 3. 每種玩法的判定（時鐘由測試給）
  const games = await ev(() => {
    const PL = { yao: 'hy_apoth', peng: 'hy_inn', duan: 'hy_smith', pi: 'hy_leather', fu: 'hy_shrine' }, play = (sk, fn) => { prep(); craftPanel(sk, PL[sk]); FT = 0; const g = mgameStart(sk, 0, (t) => { g.got = t; }); fn(g); return g.res; };
    const sec = (s) => { FT = s * 1000; };
    return {
      fireGood: play('yao', (g) => { sec(g.c * 0.75); mgameKey('Space'); }), fireBad: play('yao', () => { sec(0); mgameKey('Space'); }),
      fireWide: (() => { const a = { lv: 0 }, z = { lv: 50 }; MGK.fire.init(a); MGK.fire.init(z); return z.w > a.w; })(),
      flipGood: play('peng', (g) => { sec((g.a + g.w / 2) * 3.4); mgameKey('Space'); }), flipRaw: play('peng', () => { sec(0.3); mgameKey('Space'); }),
      flipBurnt: play('peng', (g) => { sec(4.2); MGK.flip.tick(g, 4.2); }),
      hamGood: play('duan', (g) => { for (let i = 0; i < 3; i++) { sec(g.ts + 0.7 * 1.1); mgameKey('Space'); } }),
      hamBad: play('duan', (g) => { for (let i = 0; i < 3; i++) { sec(g.ts + 0.05); mgameKey('Space'); } }),
      cutGood: play('pi', (g) => { const K = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']; g.seq.forEach(d => mgameKey(K[d])); }),
      cutMid: play('pi', (g) => { const K = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']; mgameKey(K[(g.seq[0] + 1) % 4]); g.seq.forEach(d => mgameKey(K[d])); }),
      strokeBad: play('fu', (g) => { const K = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']; for (let i = 0; i < 3; i++) mgameKey(K[(g.seq[0] + 2) % 4]); g.seq.forEach(d => mgameKey(K[d])); }),
      strokeHide: play('fu', (g) => { sec(0.5); g.shownA = MGK.stroke.shown(g, 0.5); sec(2); g.shownB = MGK.stroke.shown(g, 2); g.res = g.shownA && !g.shownB ? 'ok' : 'no'; }),
      timeout: (() => { prep(); craftPanel('fu', 'hy_shrine'); FT = 0; const g = mgameStart('fu', 0, () => {}); FT = 5200; mgameLoop(); const r = g.res; mgameStop(); return r; })()
    };
  });
  ok(games.fireGood === '好' && games.fireBad === '差' && games.fireWide, '看火候判定不對 ' + JSON.stringify(games));
  ok(games.flipGood === '好' && games.flipRaw === '差' && games.flipBurnt === '差', '翻面判定不對 ' + JSON.stringify(games));
  ok(games.hamGood === '好' && games.hamBad === '差', '三錘判定不對 ' + JSON.stringify(games));
  ok(games.cutGood === '好' && games.cutMid === '普' && games.strokeBad === '差' && games.strokeHide === 'ok', '方向鍵玩法判定不對 ' + JSON.stringify(games));
  ok(games.timeout === '差', '超過五秒沒算手忙腳亂 ' + games.timeout);

  // 4. 真的按鍵：煉藥（空白鍵）做 3 份只玩一次；玩的時候時間不走；做完照原本的時間走（3 × 1 小時）、開回同一個面板
  await ev(() => { prep(); window.ACT_FAST = false; P.x = 66; P.y = 32; craftPanel('yao', 'hy_apoth'); PANEL.on.rec.call(PANEL, 'r_hp'); PANEL.on.qty.call(PANEL, 1); PANEL.on.qty.call(PANEL, 1); renderPanel();
    window.NSTART = 0; const S0 = mgameStart; mgameStart = function () { NSTART++; return S0.apply(this, arguments); }; window.T0 = S.t; window.PN0 = PANEL; FT = 0; });
  await p.keyboard.press('Space'); await p.waitForTimeout(100);
  const mid = await ev(() => ({ on: !!MGAME, dt: S.t - T0, c: MGAME && MGAME.c }));
  ok(mid.on && mid.dt === 0, '按空白鍵沒開始小遊戲，或時間先走了 ' + JSON.stringify(mid));
  await ev(() => { FT = MGAME.c * 750; }); await p.waitForTimeout(60);
  await p.screenshot({ path: SHOT + 'yao_play.png' });
  await p.keyboard.press('Space'); await p.waitForTimeout(100);
  const hit = await ev(() => ({ res: MGAME && MGAME.res, dt: S.t - T0, word: (panelEl.querySelector('.mg-res') || {}).textContent }));
  ok(hit.res === '好' && hit.dt === 0 && hit.word === '得心應手', '綠區按空白鍵不是得心應手 ' + JSON.stringify(hit));
  await p.screenshot({ path: SHOT + 'result_good.png' });
  await ev(() => { FT += 1000; });
  await p.waitForFunction(() => !MGAME && !ACT && PANEL, null, { timeout: 8000 }).catch(() => {});
  const end = await ev(() => ({ n: countItem('pot_hp'), herb: countItem('herb_zx'), dt: S.t - T0, starts: NSTART, same: PANEL === PN0, last: PANEL && PANEL.last, ace: (P.mgAce || {}).r_hp }));
  ok(end.n === 3 && end.herb === 2 && end.dt === 180 && end.starts === 1 && end.same && end.last === '好' && end.ace === 1, '做三份：只玩一次、三份、三小時、開回面板 ' + JSON.stringify(end));
  await p.screenshot({ path: SHOT + 'batch_done.png' });

  // 5. 真的按鍵：皮件照著裁（方向鍵）；按錯一次＝普通
  await ev(() => { prep(); window.ACT_FAST = false; craftPanel('pi', 'hy_leather'); PANEL.on.rec.call(PANEL, 'v_leather'); renderPanel(); FT = 0; window.T1 = S.t; });
  await p.keyboard.press('Enter'); await p.waitForTimeout(60);
  const seq = await ev(() => MGAME && MGAME.seq);
  if (ok(seq && seq.length === 4, '皮件沒開始 ' + JSON.stringify(seq))) {
    const K = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
    await p.keyboard.press(K[(seq[0] + 1) % 4]); await p.keyboard.press(K[seq[0]]); await p.keyboard.press(K[seq[1]]);
    await p.screenshot({ path: SHOT + 'pi_play.png' });
    await p.keyboard.press(K[seq[2]]); await p.keyboard.press(K[seq[3]]); await p.waitForTimeout(60);
    ok(await ev(() => MGAME && MGAME.res) === '普', '按錯一次不是普通 ' + await ev(() => MGAME && MGAME.res));
    await p.screenshot({ path: SHOT + 'result_norm.png' });
    await ev(() => { FT += 1000; }); await p.waitForFunction(() => !MGAME && !ACT && PANEL, null, { timeout: 8000 }).catch(() => {});
    ok(await ev(() => countItem(craftOut('pi', CK.pi.recipes.find(R => R.id === 'v_leather'))) > 0 && S.t > T1 && PANEL.last === '普'), '皮件沒做出來或時間沒走 ' + await ev(() => lastLog()));
  }
  // Esc 放棄這一局：不做、不扣料
  const esc = await ev(() => { prep(); window.ACT_FAST = false; craftPanel('yao', 'hy_apoth'); PANEL.on.rec.call(PANEL, 'r_hp'); PANEL.on.make.call(PANEL); renderPanel(); const on = !!MGAME;
    PANEL.key('Escape'); return { on, off: !MGAME, panel: !!PANEL, herb: countItem('herb_zx') }; });
  ok(esc.on && esc.off && esc.panel && esc.herb === 8, 'Esc 沒放棄這一局 ' + JSON.stringify(esc));

  // 6. 「直接做（普通）」一開始就有（7H：不想玩不用先得心應手三次），按了不玩、用普通那一檔；得心應手三次配方格標星
  const vet = await ev(() => {
    prep(); window.MG_TEST = '好'; craftPanel('peng', 'hy_inn'); PANEL.on.rec.call(PANEL, 'r_ck_stew');
    const has = []; for (let i = 0; i < 3; i++) { renderPanel(); has.push(!!panelEl.querySelector('[data-act="vet"]')); PANEL.on.make.call(PANEL); }
    renderPanel(); delete window.MG_TEST; window.ACT_FAST = false;
    const btn = panelEl.querySelector('[data-act="vet"]'), seen = [], M0 = craftMake; craftMake = function (c) { seen.push(MGAME_CUR); return M0(c); };
    window.ACT_FAST = true; try { btn && btn.click(); } finally { craftMake = M0; }
    return { has, btn: !!btn, seen, game: !!MGAME, n: countItem('r_ck_stew'), star: !!panelEl.querySelector('[data-act="rec"][data-arg="r_ck_stew"] .br') };
  });
  ok(vet.has.join() === 'true,true,true' && vet.btn && vet.seen.join() === '普' && !vet.game && vet.n === 4 && vet.star, '老手鈕不對 ' + JSON.stringify(vet));
  await ev(() => { closePanel(); craftPanel('peng', 'hy_inn'); PANEL.on.rec.call(PANEL, 'r_ck_stew'); renderPanel(); });
  await p.waitForTimeout(80); await p.screenshot({ path: SHOT + 'veteran.png' });

  // 截圖：五種面板選好配方＋小遊戲進行中、手忙腳亂、做多份
  for (const [sk, place, rid, t] of [['yao', 'hy_apoth', 'r_hp', 0.5], ['peng', 'hy_inn', 'r_ck_stew', 1.9], ['duan', 'hy_smith', 'p_pickaxe', 0.4], ['pi', 'hy_leather', 'v_leather', 0.6], ['fu', 'hy_shrine', 'r_dingpo', 0.6]]) {
    await ev(([sk, place, rid]) => { prep(); window.ACT_FAST = false; craftPanel(sk, place); PANEL.on.rec.call(PANEL, rid); renderPanel(); FT = 0; PANEL.on.make.call(PANEL); renderPanel(); }, [sk, place, rid]);
    await ev((t) => { FT = t * 1000; }, t); await p.waitForTimeout(80); await p.screenshot({ path: SHOT + 'play_' + sk + '.png' });
    const over = await ev(() => document.documentElement.scrollWidth <= innerWidth && panelEl.getBoundingClientRect().bottom <= innerHeight && panelEl.scrollWidth <= panelEl.clientWidth + 1);
    ok(over, sk + '：1280×800 跑版');
    await ev(() => { mgameStop(); closePanel(); });
  }
  await ev(() => { prep(); window.ACT_FAST = false; craftPanel('duan', 'hy_smith'); PANEL.on.rec.call(PANEL, 'p_pickaxe'); renderPanel(); FT = 0; PANEL.on.make.call(PANEL); renderPanel(); FT = 4000; });
  await p.waitForTimeout(120); ok(await ev(() => MGAME && MGAME.res) === '差', '三錘都沒按不是手忙腳亂');
  await p.screenshot({ path: SHOT + 'result_bad.png' });
  await ev(() => { mgameStop(); prep(); craftPanel('yao', 'hy_apoth'); PANEL.on.rec.call(PANEL, 'r_hp'); for (let i = 0; i < 3; i++) PANEL.on.qty.call(PANEL, 1); renderPanel(); });
  await p.waitForTimeout(80); await p.screenshot({ path: SHOT + 'batch.png' });
  ok(await ev(() => /4 份/.test(panelEl.querySelector('.qty').textContent)), '做幾份沒有變');

  ok(!errs.length, 'console 有錯 ' + errs.slice(0, 3).join(' | '));
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'minigame ok');
  await b.close(); process.exit(fail.length ? 1 : 0);
})();
