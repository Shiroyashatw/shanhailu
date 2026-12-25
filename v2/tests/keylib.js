// V2-LF 真按鍵測試共用的手腳（keys2.js、keys3.js）：照 keys.js 的寫法——只用 page.keyboard／page.mouse 操作，evaluate 只讀狀態（找路、看面板、量數字）。
// 不開 ACT_FAST；Math.random 固定種子。等畫面一律等狀態（跑條、走路動畫、面板），不等固定毫秒。
const { chromium } = require('playwright');
const fs = require('fs');
const URL = 'file://' + require('path').resolve(__dirname, '../index.html');
const KEY = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };

// 下一步往哪走：避開人的 BFS；near：走到相鄰就算到。牆（不能走）就停在旁邊
const nextStep = ([x, y, near, thru]) => {   // thru：不把人當牆（給「被鎮民堵住就按住方向鍵換位」用）
  if (PANEL) return { panel: panelEl.querySelector('h2').textContent };
  const d = Math.abs(P.x - x) + Math.abs(P.y - y); if (d === 0 || (near && d <= 1)) return { done: 1 };
  // 先把人和怪都當牆找路；找不到再只把身邊 3 格內的當牆（窯裡一格寬的過道被遠處守點的怪佔著，玩家照樣往前走到牠面前）
  for (const far of thru ? [-1] : [99, 3]) { const prev = new Int32Array(MW * MH).fill(-2), s = K(P.x, P.y), q = [s]; prev[s] = -1;
  for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % MW, cy = (c / MW) | 0;
    for (const dd of DIRS) { const nx = cx + dd[0], ny = cy + dd[1]; if (!inb(nx, ny)) continue; const nk = K(nx, ny); if (prev[nk] !== -2) continue;
      const first = () => { let k = nk; while (prev[k] !== s) k = prev[k]; return { dx: k % MW - P.x, dy: ((k / MW) | 0) - P.y }; };
      if (!near && nx === x && ny === y) { prev[nk] = c; return first(); }
      if (!(passable(nx, ny) || (OB[nk] === O.DOOR && !lockFor(nk))) || (entAt(nx, ny) && Math.abs(nx - P.x) + Math.abs(ny - P.y) <= far)) continue; prev[nk] = c; q.push(nk);
      if (near && Math.abs(nx - x) + Math.abs(ny - y) <= 1) return first(); } } }
  return { nopath: 1 };
};

function mk(tag, dir) {
  let fail = 0, n = 0, page = null, checks = 0;
  const SHOTS = process.env.SHOTS !== '0';
  const t0 = Date.now(), ok = (c, m) => { checks++; console.log((c ? 'ok   ' : 'FAIL ') + m + (process.env.VERBOSE ? `　［${((Date.now() - t0) / 1000) | 0} 秒］` : '')); if (!c) fail++; return c; };
  const T = {
    ok, KEY, get fail() { return fail; }, get checks() { return checks; }, get shots() { return SHOTS ? n : 0; },
    async open(o) {   // o.tut：照真的開新局走溪口村的教學（不給就照舊從灰窯鎮開始，window.NO_TUT）
      const b = await chromium.launch(), errs = [];
      fs.mkdirSync(dir, { recursive: true }); if (SHOTS) for (const f of fs.readdirSync(dir)) if (f.startsWith(tag + '_')) fs.unlinkSync(dir + '/' + f);
      const p = page = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: SHOTS ? 2 : 1 });
      // 亂數分兩條：畫面（render、art_*、sound…）每格都在抽，機器忙的時候畫面抽幾次不一定；規則的亂數另一條，才每次走一樣的路。
      // 呼叫的人看堆疊第三行（第一行 Error、第二行這個函式本身）
      await p.addInitScript(() => {
        const lcg = (s) => () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648), rule = lcg(12345), draw = lcg(777);
        const DRAW = /\/(render|anim2|art_\w+|sound|panel_casino|audio_config|icons\w*)\.js:/;
        Math.random = function () { return DRAW.test((new Error().stack || '').split('\n')[2] || '') ? draw() : rule(); };
      });
      if (!(o && o.tut)) await p.addInitScript(() => { window.NO_TUT = 1; });
      p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      await p.goto(URL); await p.waitForFunction(() => typeof S !== 'undefined' && S && P && typeof PANEL !== 'undefined');
      T.b = b; T.errs = errs; return p;
    },
    async shot(name) { n++; if (!SHOTS) return; await page.waitForTimeout(200); await page.screenshot({ path: `${dir}/${tag}_${String(n).padStart(2, '0')}_${name}.png` }); },
    st: () => page.evaluate(() => ({ x: P.x, y: P.y, t: S.t, day: day(), hh: hhmm(S.t % 1440), hp: Math.round(P.hp), mhp: maxHp(), gold: P.gold, sat: Math.round(P.sat), fat: Math.round(P.fat), map: mapId(), act: !!ACT, head: !!HEAD, panel: PANEL ? panelEl.querySelector('h2').textContent : '', over: !!S.over })),
    title: () => page.evaluate(() => PANEL ? panelEl.querySelector('h2').textContent : ''),
    count: (id) => page.evaluate((id) => P.inv.filter(i => i.id === id).reduce((a, i) => a + i.n, 0), id),
    lastLog: () => page.evaluate(() => S.log.slice(-6).map(l => l.t).join('｜')),
    // 等跑條、走路動畫、自動走路跑完（狀態，不是毫秒）
    async idle() { await page.waitForFunction(() => !ACT && !auto && !playerBusy(performance.now()), null, { timeout: 30000, polling: 50 }).catch(() => {}); },
    async esc() { for (let i = 0; i < 4 && (await T.title() || await page.evaluate(() => !!HEAD)); i++) { await page.keyboard.press('Escape'); await page.waitForFunction(() => true); } },
    async opt(txt) { const l = page.locator('#panel .opt:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); return true; },
    async hb(txt) { for (let i = 0; i < 12 && await page.evaluate(() => headWait()); i++) await page.keyboard.press('Space');   // 話還沒講完：圓鈕藏著，先按到最後一句
      const l = page.locator('#onmap .hb:not([disabled])', { hasText: txt }).first(); if (!await l.count()) return false; await l.click(); return true; },
    async press(k) { await page.keyboard.press(k); await T.idle(); },
    // 倒下（S.over）就不用再走了：整支判失敗並結束（等待迴圈都經過這裡）
    async alive() { if (await page.evaluate(() => !!S.over)) { if (process.env.VERBOSE) console.log(await page.evaluate(() => S.log.slice(-40).map(l => '     · ' + l.t).join('\n'))); ok(false, '你倒下了：' + await T.lastLog()); throw new Error('倒下'); } },
    async walkTo(xy, near, each) {
      let stuckPanel = 0, panels = 0, waits = 0;   // waits：路被堵住連等 40 回合就放棄（別在原地等上兩天）
      for (let g = 0; g < 1500; g++) {
        await T.alive(); if (g % 20 === 0) await T.care();
        const s = await page.evaluate(nextStep, [xy[0], xy[1], near]); if (s.done) return true;
        if (s.panel) {
          console.log('     （路上開了面板：' + s.panel + '）'); if (each && await each('panel') === 'stop') return false;
          if (++stuckPanel > 2) {   // 關不掉的面板（差役盤查）：玩家只能選一個選項——照規矩受查
            console.log('     　面板內容：' + await page.evaluate(() => panelEl.textContent.replace(/\s+/g, ' ').slice(0, 300)));
            let picked = false; for (const re of [/接受搜查/, /受查/, /繳|補/]) if (!picked) picked = await T.opt(re); if (!picked) await T.opt(''); stuckPanel = 0; await T.idle(); if (++panels > 6) return false; continue;
          }
          await page.keyboard.press('Escape'); continue;
        }
        stuckPanel = 0;
        if (s.nopath) { if (process.env.VERBOSE && !waits) console.log('     （找不到路）' + await page.evaluate((xy) => JSON.stringify({ at: [P.x, P.y], to: xy, map: mapId(), near: S.ents.filter(e => !e.dead && mdist(e, P) <= 8).map(e => [eName(e), e.x, e.y, e.aw ? 'aw' : '', isHostile(e) ? 'H' : '']), log: S.log.slice(-2).map(l => l.t) }), xy));
          if (++waits > 40) return false;
          // 一格寬的走道被鎮民堵住（他要出來、你要進去，誰也不讓）：玩家會按住方向鍵跟他換位
          if (waits > 3) { const t = await page.evaluate(nextStep, [xy[0], xy[1], near, 1]);
            if (t.dx !== undefined && await page.evaluate(([dx, dy]) => { const e = entAt(P.x + dx, P.y + dy); return !!(e && e.k === 'npc' && !isHostile(e)); }, [t.dx, t.dy])) {
              const k = KEY[t.dx + ',' + t.dy]; for (let j = 0; j < 22; j++) { await page.keyboard.down(k); await page.waitForTimeout(50); } await page.keyboard.up(k); await T.idle();
              if (await page.evaluate(() => !!HEAD)) await page.keyboard.press('Escape'); continue; } }
          await T.press('Space'); if (each && await each('wait') === 'stop') return false; continue; }
        if (each) { const r = await each('step'); if (r === 'stop') return false; if (r) continue; }   // each：回 true 表示這一步它處理了（打怪、喝藥），重新找路；回 'stop' 不走了
        waits = 0; await page.keyboard.press(KEY[s.dx + ',' + s.dy]); await T.idle();
      }
      return false;
    },
    // 走到某人旁邊、用方向鍵撞他，他頭上冒出按鈕。who：S.ents 裡的 id
    async bumpEnt(id) {
      for (let i = 0; i < 12; i++) {
        const xy = await page.evaluate((id) => { const e = S.ents.find(e => e.id === id); return e && !e.dead ? [e.x, e.y] : null; }, id); if (!xy) return false;
        await T.walkTo(xy, 1);
        const d = await page.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], xy);
        if (KEY[d.join(',')]) { await page.keyboard.press(KEY[d.join(',')]); await T.idle(); }
        if (await page.evaluate((id) => !!(HEAD && HEAD.e && HEAD.e.id === id), id)) return true;
        await T.esc();
      }
      return false;
    },
    // 撞一格物件（走到相鄰再按方向鍵）
    async bumpObj(xy) {
      if (!await T.walkTo(xy, 1)) return false;
      if (await page.evaluate((xy) => P.x === xy[0] && P.y === xy[1], xy)) {   // 站在它上面（剛下樓就站在樓梯上）：先讓開一格再撞回來
        const off = await page.evaluate(() => { for (const [dx, dy] of DIRS) if (inb(P.x + dx, P.y + dy) && passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy)) return [dx, dy]; });
        if (off) await T.press(KEY[off.join(',')]);
      }
      const d = await page.evaluate((xy) => [xy[0] - P.x, xy[1] - P.y], xy);
      if (!KEY[d.join(',')]) return false; await page.keyboard.press(KEY[d.join(',')]); await T.idle(); return true;
    },
    // 等到條件成立：每次按一下鍵（等一回合或歇一個時辰），最多 n 次
    // key：預設空白鍵（等一回合）；鎮上可以給 'KeyR'（坐下歇一個時辰）
    async waitFor(fn, n, arg, key) { for (let i = 0; i < n; i++) { if (await page.evaluate(fn, arg)) return true; await T.alive(); if (await T.title()) await page.keyboard.press('Escape'); await T.press(key || 'Space'); } return page.evaluate(fn, arg); },
    // 照顧自己（玩家會做的）：餓了吃乾糧、血少喝金創藥
    async care() {
      const s = await T.st(); if (s.panel) return;
      if (s.sat < 30) { const f = await page.evaluate(() => (P.inv.find(i => ITEMS[i.id].t === 'food' && !SICK_RAW[i.id]) || {}).id); if (f) await T.useItem(f, '吃'); }   // 背包裡隨便一樣能吃的（不生吃）
      if (s.hp < s.mhp * .35 && await T.count('pot_hp')) await T.useItem('pot_hp', '用');
    },
    // 打附近的野獸：握緊武器、撞上去；血少先喝金創藥。打完（或 n 步）回 true／false。range：幾格內算附近
    // all：連沒發現你的也打（遊戲的 dangerNear 不管牠有沒有發現你，6 格內看得到就不給撿柴、生火、睡）
    // flee：血少又沒藥就不打了（交給呼叫的人撤退）
    async fight(range, n, all, flee) {
      const foe = () => page.evaluate(([r, all]) => { const e = S.ents.filter(e => !e.dead && isHostile(e) && (all || e.aw) && mdist(e, P) <= r).sort((a, b) => mdist(a, P) - mdist(b, P))[0]; return e ? [e.x, e.y, mdist(e, P)] : null; }, [range, !!all]);
      if (!await foe()) return 0;
      if (!await page.evaluate(() => P.stance === 1)) await T.press('KeyQ');
      let acted = 0;
      for (let i = 0; i < (n || 300); i++, acted++) {
        await T.alive(); const f = await foe(); if (!f) break;
        const s = await T.st(); if (s.hp < s.mhp * (flee ? .45 : .35) && await T.count('pot_hp')) { await T.useItem('pot_hp', '用'); continue; }
        if (s.sat < 15) await T.care();   // 打太久會餓倒
        if (flee && s.hp < s.mhp * .45) break;
        if (await T.title()) { await page.keyboard.press('Escape'); continue; }
        const st = await page.evaluate(nextStep, [f[0], f[1], f[2] > 1 ? 1 : 0]);
        if (f[2] === 1) { await T.press(KEY[(f[0] - s.x) + ',' + (f[1] - s.y)]); continue; }
        if (st.dx === undefined) break;   // 走不過去（隔著水、牆）：不追
        await T.press(KEY[st.dx + ',' + st.dy]);
      }
      if (await page.evaluate(() => P.stance === 1)) await T.press('KeyQ');
      return acted;   // 0＝走不過去沒打：走路回呼要回 false，照常走，不要原地空轉
    },
    // 開背包、點一格東西、按選項（吃、用）
    async useItem(name, verb) {
      await page.keyboard.press('KeyI'); await page.waitForFunction(() => !!PANEL);
      const ri = await page.evaluate((name) => { const r = Array.from(panelEl.querySelectorAll('.gc[data-act="sel"]')).find(b => b.getAttribute('aria-label') === name || P.inv.some(i => i.id === name && itemName(i) === b.getAttribute('aria-label'))); return r && r.dataset.arg; }, name);   // name 也可以是物品 id（金創藥水各品級名字不同）
      if (ri === undefined || ri === null) { await page.keyboard.press('Escape'); return false; }
      await page.click(`#panel .gc[data-arg="${ri}"]`); const did = await T.opt(verb); await T.idle();
      if (await T.title()) await page.keyboard.press('Escape'); return did;   // 沒有這個選項（例如缺火折子點不了火把）就回 false
    },
    // 整支的總時限：到了印失敗、結束碼 1（別讓一個卡住的迴圈拖住整套測試）
    limit(sec) { setTimeout(() => { console.log(`FAIL ${tag} 超過總時限 ${sec} 秒，停在：` + n + ' 張截圖之後'); process.exit(1); }, sec * 1000); },
    async close() { await T.b.close(); }
  };
  return T;
}
module.exports = { mk, nextStep, KEY };
