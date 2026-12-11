// V2-DD 亂走測試（7L 加外區十八張戶外圖、撞有名字的東西〔灶、鍋、榜〕、交情拉高開心事）：固定亂數種子，在灰窯原（V2-LF 加前線哨）、腐骨沼、官道西段、古窯、沉淵祭窟、南荒、酉神裂口（V2-KE 加鎮西城、瘴澤、鎮西北郊、無名古塚、小地城）裡亂走、撞、按 F/Q、開關面板、點頭上與面板的按鈕，中間存讀檔幾次。
// 只驗一件事：沒有例外（pageerror）、沒有 console.error。死了就讀檔或重來。出錯印種子、第幾步、最後 20 個動作。
// V2-KE：每段印每步平均毫秒（只記錄，機器快慢不一）與段末的存檔大小（超過 MAX_SAVE 算失敗）。
// SEED=7 node tests/monkey.js 只跑一個種子；STEPS 改每個種子的步數（預設 4000）
const { chromium } = require('playwright');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SEEDS = process.env.SEED ? [+process.env.SEED] : [1, 2, 3], STEPS = +process.env.STEPS || 4000, BATCH = 250;
// 第 37 批 7L：加上外區的戶外圖（直接換過去，站在出入口或城門內）
const OUTER = ['xikou', 'xishan', 'qingqiu', 'kunlun', 'miaoqun', 'danhu', 'heishui', 'yanzhou', 'fusang', 'ganyuan', 'zhenbei', 'qigong', 'zhaoyao', 'sanshen', 'zhendong', 'hanyuan', 'zhennan', 'sanwei'];
const PHASES = ['wild', 'fuzhao', 'guandao', 'guyao', 'jiku', 'nanhuang', 'rift', 'zhenxi', 'zhangze', 'xibei', 'tomb', 'dynd', ...OUTER, 'front'];   // front 放最後：押前線換了背包、案子還開著
const MAX_SAVE = 400 * 1024;   // 段末存檔的上限（位元組；V2-KE 量到一般一百 KB 上下）

// 頁面裡的猴子：自己的亂數（不吃遊戲的 Math.random），每步記一筆動作
function pageMonkey() {
  const mk = window.__mk;
  const r = () => { let t = (mk.s = (mk.s + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (a) => a[(r() * a.length) | 0];
  const key = (code, o) => { dispatchEvent(new KeyboardEvent('keydown', Object.assign({ code, bubbles: true }, o))); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const vis = (sel) => Array.from(document.querySelectorAll(sel)).filter(b => !b.disabled && b.getClientRects().length);
  const MOVES = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'];
  const KEYS = ['KeyF', 'KeyQ', 'KeyI', 'KeyC', 'KeyH', 'KeyG', 'KeyR', 'KeyM', 'KeyL', 'Space', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'KeyZ', 'KeyX', 'Equal', 'Minus'];
  // 換一張圖：先收乾淨，回灰窯原，再從出口或窯口過去
  mk.goPhase = (id) => {
    if (typeof ACT !== 'undefined' && ACT) actCancel();
    if (S.over) { closePanel(); revive(); }
    if (PANEL && !PANEL.locked) closePanel(); if (PANEL || S.arrest) return 'busy';
    headClose(); P.hp = maxHp(); P.sat = 100; P.fat = 0;
    if (mapId() !== 'wild') gotoMap('wild', GATE_X, TOWN[3] + 1);
    if (!countItem('lantern')) addItem('lantern', 1);
    if (id === 'fuzhao') exitGo(MAPS.wild.exits[0]); else if (id === 'guandao') exitGo(MAPS.wild.exits[1]); else if (id === 'guyao') dunEnter(); else if (id === 'jiku') { exitGo(MAPS.wild.exits[0]); P.x = JK_OUTAT[0]; P.y = JK_OUTAT[1]; jkEnter(); }   // V2-EC 沉淵祭窟
    else if (id === 'nanhuang' || id === 'rift') { exitGo(MAPS.wild.exits.find(e => e.to === 'nanhuang')); if (id === 'rift') rkEnter(); }   // V2-FA 南荒、酉神裂口
    else if (id === 'zhenxi' || id === 'zhangze' || id === 'xibei') {   // V2-KE 鎮西城（官道往北）、瘴澤、鎮西北郊（鎮西城的出口）
      const hop = (to) => { if (S.over || S.arrest) return; if (PANEL && !PANEL.locked) closePanel(); exitGo(MAPS[mapId()].exits.find(e => e.to === to)); };
      hop('guandao'); hop('zhenxi'); if (id !== 'zhenxi') hop(id);
    }
    else if (id === 'tomb') { exitGo(MAPS.wild.exits[0]); tombEnter(1); }   // V2-KE 無名古塚
    else if (id === 'dynd') { const s = dynSpawn('relic', {}); if (s) dyEnter(s); }   // V2-KE 小地城（遺跡）
    else if (MAPS[id] && MAPS[id].out && id !== 'front') {   // 外區（7L）：鎮的正中、出入口，或出口那格；站不住或四面被擋就往外找一格走得開的
      const M = MAPS[id], ex = (M.exits || [])[0], at = M.town ? [(M.town.rect[0] + M.town.rect[2]) >> 1, (M.town.rect[1] + M.town.rect[3]) >> 1] : M.entry || (ex ? [ex.x, ex.y] : [50, 50]);
      gotoMap(id, at[0], at[1]);
      const roomy = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && passable(x, y) && !entAt(x, y) && DIRS.filter(([dx, dy]) => passable(x + dx, y + dy)).length >= 3;
      if (!roomy(P.x, P.y)) for (let r = 1; r < 40; r++) { const c = []; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (roomy(at[0] + dx, at[1] + dy)) c.push([at[0] + dx, at[1] + dy]); if (c.length) { P.x = c[0][0]; P.y = c[0][1]; break; } }
    }
    else if (id === 'front') { const s = lawSt(); s.w = 40; s.felony = true; s.charges = ['kill_innocent']; P.wanted = 4; lawArrest({}); const C = lawSt().case; C.verdict = 'front'; frontStart(C); }   // V2-LF 前線哨：判押前線（judge.js 的做法），直接押過去
    if (PANEL && !PANEL.locked) closePanel();
    return mapId();
  };
  mk.step = () => {
    if (S.over) {   // 死了：一半睜開眼睛，一半讀檔
      if (r() < 0.5 || !localStorage.getItem(SAVE_KEY)) { const b = vis('#panel .opt')[0]; if (b) b.click(); return 'revive'; }
      loadState(localStorage.getItem(SAVE_KEY)); closePanel(); if (S.over) { revive(); } UI.refresh(); return 'die-load';
    }
    if (PANEL && !PANEL.locked && r() < 0.3) { key('Escape'); return 'Escape'; }   // 面板開著時方向鍵沒用：常常關掉
    const hb = vis('#app button.hb');
    if (hb.length && r() < 0.35) { const t = pick(hb); t.click(); return 'head:' + t.dataset.act; }   // 頭上的按鈕開著：常常點
    const x = r();
    if (x < 0.04 && canAct()) {   // 走到一個人旁邊撞他（亂走很少碰到人）
      const es = S.ents.filter(e => !e.dead && (e.k === 'npc' || r() < 0.2)), e = es.length && pick(es);
      const d = e && DIRS.find(([dx, dy]) => passable(e.x - dx, e.y - dy) && !entAt(e.x - dx, e.y - dy));
      if (d && e.k === 'npc' && r() < 0.3) e.aff = Math.max(e.aff || 0, 40);   // 7L：交情夠了才開口說心事
      if (d) { P.x = e.x - d[0]; P.y = e.y - d[1]; P._path = null; auto = null; ANIM.delete('player'); key(MOVES[[[0, -1], [0, 1], [-1, 0], [1, 0]].findIndex(v => v[0] === d[0] && v[1] === d[1])]); return 'meet:' + (e.def || e.mon); }
    }
    if (x < 0.06 && canAct()) {   // 7L：走到一樣有名字的東西旁邊撞上去（灶、鍋、桌、榜、井……外區各有各的，亂走很少碰到）
      const ks = []; for (let k = 0; k < MW * MH; k += 7) if (OB[k] && ODEF[OB[k]] && ODEF[OB[k]].n && !nodeHidden(k)) ks.push(k);
      const k = ks.length && pick(ks), ox = k % MW, oy = (k / MW) | 0, d = k && DIRS.find(([dx, dy]) => passable(ox - dx, oy - dy) && !entAt(ox - dx, oy - dy));
      if (d) { P.x = ox - d[0]; P.y = oy - d[1]; P._path = null; auto = null; ANIM.delete('player'); key(MOVES[[[0, -1], [0, 1], [-1, 0], [1, 0]].findIndex(v => v[0] === d[0] && v[1] === d[1])]); return 'obj:' + ODEF[OB[k]].n; }
    }
    if (x < 0.55) { const c = pick(MOVES); if (typeof ANIM !== 'undefined') ANIM.delete('player'); key(c, { shiftKey: r() < 0.05 }); return c; }   // 不等走路動畫，一步接一步
    if (x < 0.75) { const c = pick(KEYS); key(c); return c; }
    if (x < 0.83) { const b = vis('#panel button'); if (b.length) { const t = pick(b); t.click(); return 'panel:' + (t.dataset.act || t.textContent.trim().slice(0, 8)); } key('Escape'); return 'Escape'; }
    if (x < 0.90) { const b = vis('#app button.hb'); if (b.length) { const t = pick(b); t.click(); return 'head:' + t.dataset.act; } key('KeyF'); return 'KeyF'; }
    if (x < 0.95) { const b = vis('#bar button'); if (b.length) { const t = pick(b); t.click(); return 'bar:' + t.dataset.a; } return 'nobar'; }
    if (x < 0.985) {   // 點地圖：身邊幾格（走一格、撿、點遠一點自動走）
      const cv = document.getElementById('cv'), rc = cv.getBoundingClientRect(), tx = P.x + ((r() * 11) | 0) - 5, ty = P.y + ((r() * 11) | 0) - 5;
      const cx = rc.left + ((tx * 16 + 8 - camx) * zoom) / dpr, cy = rc.top + ((ty * 16 + 8 - camy) * zoom) / dpr;
      cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
      return `click:${tx},${ty}`;
    }
    if (r() < 0.6) { save(); loadState(localStorage.getItem(SAVE_KEY)); closePanel(); if (S.over) UI.death(); UI.refresh(); return 'save-load'; }
    save(); return 'save';
  };
  mk.run = async (from, n) => {
    for (let i = from; i < from + n; i++) {
      mk.i = i; let a;
      const pos = mapId() + P.x + ',' + P.y, t0 = performance.now();
      try { a = mk.step(); } catch (e) { a = 'THROW'; mk.errs.push(`step ${i}: ${e.stack || e}`); }
      mk.ms = (mk.ms || 0) + performance.now() - t0;
      mk.log.push(`${i} ${a} @${mapId()} ${P.x},${P.y}`); const m = mapId().replace(/\d$/, ''); mk.maps[m] = (mk.maps[m] || 0) + 1; if (pos !== mapId() + P.x + ',' + P.y) mk.moved = (mk.moved || 0) + 1; mk.acts[a.split(/[:-]/)[0]] = (mk.acts[a.split(/[:-]/)[0]] || 0) + 1; if (mk.log.length > 20) mk.log.shift();
      if (mk.errs.length) return;
      if (i % 6 === 0) await new Promise(res => requestAnimationFrame(res));   // 讓畫面、自動走路、跑條跑一下
    }
  };
}

(async () => {
  const b = await chromium.launch(), t0 = Date.now(), fails = [];
  for (const seed of SEEDS) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    await p.addInitScript((seed) => {
      window.ACT_FAST = true;
      let s = seed >>> 0;   // 遊戲用的 Math.random 換成固定種子
      Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      window.__mk = { s: (seed * 9973 + 17) | 0, log: [], errs: [], i: 0, maps: {}, acts: {} };
      const ce = console.error.bind(console); console.error = (...a) => { window.__mk.errs.push(`step ${window.__mk.i} console.error: ${a.join(' ')}`); ce(...a); };
      addEventListener('error', (e) => window.__mk.errs.push(`step ${window.__mk.i} pageerror: ${e.message}`));
      addEventListener('unhandledrejection', (e) => window.__mk.errs.push(`step ${window.__mk.i} rejection: ${e.reason && e.reason.stack || e.reason}`));
    }, seed);
    const nodeErrs = [];
    p.on('pageerror', e => nodeErrs.push('PAGEERR ' + (e.stack || e.message)));
    p.on('console', m => { if (m.type() === 'error') nodeErrs.push('CONSOLE ' + m.text()); });
    await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
    if (seed === SEEDS[0]) {   // 物件編號：不重複、都放得進 Uint8Array 的 OB
      const bad = await p.evaluate(() => { const v = Object.values(O), seen = new Set(), out = []; for (const [k, n] of Object.entries(O)) { if (!(Number.isInteger(n) && n >= 0 && n < 65536)) out.push(`${k}=${n} 超出 0–65535`); if (seen.has(n)) out.push(`${k}=${n} 重複`); seen.add(n); } return v.length ? out : ['O 是空的']; });
      if (bad.length) { console.log('FAIL 物件編號：' + bad.join('、')); fails.push('O'); }
    }
    const setup = async () => { await p.evaluate(pageMonkey); await p.evaluate(() => { closePanel(); }); };
    await setup();
    let step = 0, err = null, reloaded = false;
    for (let ph = 0; ph < PHASES.length && !err; ph++) {
      const want = PHASES[ph]; let got = 'busy';
      for (let k = 0; k < 2 && !err && !(got || '').startsWith(want); k++) {
        if (k) {   // 關在牢裡、被押著：重來一局（清存檔、重新整理；pagehide 會存檔（input.js），先讓 save 存不了）
          console.log(`seed ${seed} 第 ${step} 步卡在${await p.evaluate(() => P.law && P.law.case ? '牢裡' : S.arrest ? '被押' : '面板')}，重來一局`);
          const keep = await p.evaluate(() => { save = () => {}; localStorage.clear(); const { s, maps, acts, log, moved } = window.__mk; return { s, maps, acts, log, moved }; });
          await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); await setup(); await p.evaluate((k) => Object.assign(window.__mk, k), keep);
        }
        try { got = await p.evaluate((id) => window.__mk.goPhase(id), want); } catch (e) { err = `step ${step}: 換到 ${want} 時丟出 ${e.message}`; }
      }
      if (!err && !(got || '').startsWith(want)) err = `step ${step}: 重來之後還是換不到 ${want}（${got}）`;
      const end = Math.round(STEPS * (ph + 1) / PHASES.length), s0 = step;
      await p.evaluate(() => { window.__mk.ms = 0; });
      while (step < end && !err) {
        const n = Math.min(BATCH, end - step);
        try { await p.evaluate(([a, c]) => window.__mk.run(a, c), [step, n]); } catch (e) { err = `step ${step}: evaluate 丟出 ${e.message}`; break; }
        const st = await p.evaluate(() => ({ errs: window.__mk.errs, i: window.__mk.i }));
        if (st.errs.length) { await p.waitForTimeout(50); err = st.errs.concat(nodeErrs).join('\n'); break; }   // file:// 的腳本錯誤頁面裡只看得到 Script error.，堆疊在 Playwright 的 pageerror
        if (nodeErrs.length) { err = `step ${st.i}: ` + nodeErrs.join('\n'); break; }
        const hurt = await p.evaluate(() => (window.CHILD_HURT || []).concat(typeof childIs === 'function' ? S.ents.filter(e => childIs(e) && (e.dead || e.down || e.hp < e.mhp)).map(e => `${mapId()} ${e.def} 受傷或倒下`) : []));   // V2-GB：孩童不會受傷、死亡
        if (hurt.length) { err = `step ${st.i}: 孩童受傷：` + hurt.join('；'); break; }
        step += n;
        if (!reloaded && ph === 1 && step >= end - BATCH) {   // 重新整理頁面：從存檔接著玩
          reloaded = true; const keep = await p.evaluate(() => { save(); const { s, maps, acts, log, moved } = window.__mk; return { s, maps, acts, log, moved }; });
          await p.reload(); await p.waitForFunction(() => typeof S !== 'undefined' && S && P); await setup(); await p.evaluate((k) => Object.assign(window.__mk, k), keep);   // 猴子的亂數與計數接著用
        }
      }
      if (!err) {
        const m = await p.evaluate(() => ({ at: mapId() + ' 第 ' + day() + ' 天 ' + hhmm(S.t % 1440), ms: window.__mk.ms || 0, size: serialize().length }));
        console.log(`seed ${seed} ${want}: 到第 ${step} 步，現在在 ${m.at}｜每步 ${(m.ms / Math.max(1, step - s0)).toFixed(2)} ms、存檔 ${(m.size / 1024).toFixed(1)} KB`);
        if (m.size > MAX_SAVE) err = `step ${step}: 存檔 ${m.size} 位元組，超過 ${MAX_SAVE}`;
      }
    }
    if (process.env.VERBOSE) console.log(await p.evaluate(() => JSON.stringify({ moved: window.__mk.moved, maps: window.__mk.maps, acts: window.__mk.acts })));
    if (err) {
      const last = await p.evaluate(() => window.__mk && window.__mk.log).catch(() => []);
      console.log(`FAIL seed ${seed}\n${err}\n最後 20 個動作：\n  ${(last || []).join('\n  ')}`);
      fails.push(seed);
    }
    await ctx.close();
  }
  await b.close();
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(fails.length ? `monkey FAIL ${fails.join(', ')}（${sec} 秒）` : `monkey ok（${SEEDS.length} 個種子 × ${STEPS} 步，${sec} 秒）`);
  process.exit(fails.length ? 1 : 0);
})();
