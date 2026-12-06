/* 《山海錄》P-08 音樂接入 — 驗收（Node + Playwright，headless Chromium）
 * 用法：node tests/e2e-p08bgm.js [--shots]
 *   --shots  另存 1280×720 截圖至 docs/evidence/p08-bgm/（選單音量區塊、音樂署名展開）
 * 依據：mumi 21:54 決定與 P-08 方案。對照表、bin 解包、裸音檔檢查在 tests/unit-p08bgm.js（純 node）。
 * 做法：場景與淡入淡出那一頁把 decodeAudioData 換成回傳 4 秒靜音（不必真的解 12 MB；包照樣 fetch、解混淆、驗 OggS），
 *       用 SHL_AUDIO.state() 的切換紀錄與增益驗證；另一頁不 mock，驗真的解得開。解出的音訊只在瀏覽器記憶體，不落地。
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/p08-bgm');
const WANT_SHOTS = process.argv.includes('--shots');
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
const DUR = 4; // mock 的每首長度（秒）
const MOCK = 'AudioContext.prototype.decodeAudioData = function (ab) { if (new TextDecoder().decode(new Uint8Array(ab, 0, 4)) !== "OggS") return Promise.reject(new Error("not ogg")); return Promise.resolve(this.createBuffer(2, ' + DUR + ' * 8000, 8000)); };';
const st = (page) => page.evaluate(() => window.SHL_AUDIO.state());
const T = (s, d, m) => (s * 30 + d - 1) * 1440 + m; // 季（0 春）、季內第幾日、當日第幾分
// 直接改記憶體裡的狀態（不 emit、不存檔），等音樂自己 250 毫秒一次的檢查看到；回傳之後的 state()
async function set(page, patch, wait) {
  await page.evaluate((p) => { const S = window.SHL.state; Object.keys(p).forEach((k) => (S[k] = p[k])); }, patch);
  await page.waitForTimeout(wait === undefined ? 420 : wait);
  return st(page);
}
const last = (s) => s.log[s.log.length - 1];
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 0.02 : tol);
const fadeOf = (e) => [e.out, e.in, e.delay];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const BATTLE = ['battle_longtaiko', 'battle_thunder_road', 'battle_yuanyangdao'];
const PRE = ['travel', 'combat', 'dungeon'];
// 開局：先 boot、town，其後只會是依序預載的 travel→combat→dungeon（可能還沒抓完）
const preOrder = (b) => b[0] === 'boot' && b[1] === 'town' && eq(b.slice(2), PRE.slice(0, b.length - 2));
const once = (b) => b.length === new Set(b).size;

(async () => {
  const srv = await serve();
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch();
  const errs = [];
  const newPage = async (init) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage();
    if (init) await page.addInitScript(init);
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    page.on('pageerror', (e) => errs.push(String(e)));
    page._bins = []; page.on('request', (r) => { const m = /bgm-(\w+)\.bin/.exec(r.url()); if (m) page._bins.push(m[1]); });
    return page;
  };

  // ================= A. 不 mock：預設值、點擊前不出聲、真的解得開、音量與靜音、截圖 =================
  {
    const page = await newPage();
    await page.goto(base + 'index.html?seed=20261205&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().packs.town === 'ready');
    const a0 = await st(page), ls0 = await page.evaluate(() => localStorage.getItem('shl-audio'));
    check('[預設] 主音量 1、音樂 0.8、不靜音；有效音量 0.8；還沒動過設定時 localStorage 沒有 shl-audio', eq(a0.vol, { master: 1, music: 0.8, muted: false }) && near(a0.volume, 0.8, 1e-9) && near(a0.out, 0.8, 1e-6) && ls0 === null, [a0.vol, ls0]);
    check('[解鎖] ?origin= 開局、還沒點擊：AudioContext suspended、未解鎖、沒有曲目在播（該播的曲已選好：town_chugokucha）、沒有提示',
      a0.ctx === 'suspended' && !a0.unlocked && !a0.playing && a0.starts.length === 0 && a0.fading.length === 0 && a0.track === 'town_chugokucha' && (await page.locator('[data-testid=audio-hint]').count()) === 0, a0);
    check('[載包] 開局先載 boot 與 town；其餘只有 town 好了之後依序預載的 travel→combat→dungeon', a0.packs.boot === 'ready' && preOrder(page._bins), page._bins);
    await page.waitForTimeout(600);
    check('[解鎖] 放著不點（0.6 秒後）還是沒出聲', !(await st(page)).playing);
    await page.mouse.click(640, 700);
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing, null, { timeout: 20000 });
    const a1 = await st(page);
    check('[解鎖] 第一次點擊後：running、已解鎖、真的把 town_chugokucha 解出來開始播（未 mock 解碼），沒有提示', a1.ctx === 'running' && a1.unlocked && a1.playing && a1.track === 'town_chugokucha' && a1.starts.length === 1 && (await page.locator('[data-testid=audio-hint]').count()) === 0, a1);

    await page.click('[data-a=overlay][data-v=menu]'); await page.waitForSelector('[data-testid=audio-menu]');
    const ui0 = await page.evaluate(() => ({ m: document.querySelector('[data-testid=audio-master]').value, u: document.querySelector('[data-testid=audio-music]').value, mute: document.querySelector('[data-testid=audio-mute]').textContent, hid: document.querySelector('[data-testid=audio-credits]').hidden }));
    check('[選單] 「音樂」區塊：主音量 100、音樂音量 80、靜音：關、署名預設收起', eq(ui0, { m: '100', u: '80', mute: '靜音：關', hid: true }), ui0);
    await shot(page, '01-menu-volume.png');
    // 拖滑桿：input 事件；滑桿不能被重畫換掉
    const drag = (k, v) => page.evaluate(([k2, v2]) => { const el = document.querySelector('[data-testid=audio-' + k2 + ']'); el._keep = 1; el.value = v2; el.dispatchEvent(new Event('input', { bubbles: true })); const now = document.querySelector('[data-testid=audio-' + k2 + ']'); return { same: now === el && now._keep === 1, num: document.querySelector('[data-audio-num=' + k2 + ']').textContent, ls: localStorage.getItem('shl-audio') }; }, [k, v]);
    const d1 = await drag('master', 50), a2 = await st(page);
    check('[音量] 主音量拖到 50：shl-audio＝{master:0.5,music:0.8,muted:false}、有效音量 0.4、滑桿沒被重畫換掉、數字跟著變', d1.ls === '{"master":0.5,"music":0.8,"muted":false}' && d1.same && d1.num === '50' && near(a2.volume, 0.4, 1e-9) && near(a2.out, 0.4, 1e-6), [d1, a2.volume]);
    const d2 = await drag('music', 30), a3 = await st(page);
    check('[音量] 音樂音量拖到 30：shl-audio＝{master:0.5,music:0.3,muted:false}、有效音量 0.15', d2.ls === '{"master":0.5,"music":0.3,"muted":false}' && d2.same && near(a3.volume, 0.15, 1e-9) && near(a3.out, 0.15, 1e-6), [d2, a3.volume]);
    await page.click('[data-testid=audio-mute]');
    const a4 = await st(page), ls4 = await page.evaluate(() => localStorage.getItem('shl-audio'));
    check('[音量] 靜音：shl-audio＝{master:0.5,music:0.3,muted:true}、有效音量 0、按鈕寫「靜音：開」、曲子照播（只是沒聲音）', ls4 === '{"master":0.5,"music":0.3,"muted":true}' && a4.volume === 0 && a4.out === 0 && a4.playing && (await page.textContent('[data-testid=audio-mute]')) === '靜音：開', [ls4, a4.volume]);
    const save0 = await page.evaluate(() => localStorage.getItem(window.SHL.SAVE_KEY));
    await page.goto(base + 'index.html?fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    const a5 = await st(page);
    check('[音量] 重新載入後還原：master 0.5、music 0.3、靜音；有效音量 0；遊戲存檔沒被音樂動到', eq(a5.vol, { master: 0.5, music: 0.3, muted: true }) && a5.volume === 0 && a5.out === 0 && save0 !== null && (await page.evaluate(() => localStorage.getItem(window.SHL.SAVE_KEY))) === save0, a5.vol);
    await page.click('[data-a=overlay][data-v=menu]'); await page.waitForSelector('[data-testid=audio-menu]');
    await page.click('[data-testid=audio-mute]');
    const a6 = await st(page);
    check('[音量] 重新載入後選單顯示 50／30／靜音：開；解除靜音 → 有效音量回 0.15', near(a6.volume, 0.15, 1e-9) && !a6.vol.muted && (await page.inputValue('[data-testid=audio-master]')) === '50' && (await page.inputValue('[data-testid=audio-music]')) === '30', a6.vol);
    await page.evaluate(() => localStorage.setItem('shl-audio', '{"master":7,"music":"x","muted":0}')); await page.reload(); await page.waitForSelector('[data-testid=town]');
    check('[音量] shl-audio 內容不合法（超出 0–1、不是數字）→ 照預設 1／0.8／不靜音', eq((await st(page)).vol, { master: 1, music: 0.8, muted: false }));

    // 音樂署名
    await page.click('[data-a=overlay][data-v=menu]'); await page.waitForSelector('[data-testid=audio-menu]');
    await page.click('[data-testid=audio-credits-btn]');
    const cr = await page.evaluate(() => {
      const box = document.querySelector('[data-testid=audio-credits]'), ov = document.querySelector('[data-testid=overlay-menu]').getBoundingClientRect(), r = box.getBoundingClientRect(), btn = document.querySelector('[data-testid=btn-abandon]').getBoundingClientRect();
      return { hid: box.hidden, li: Array.from(box.querySelectorAll('li')).map((x) => x.textContent), h3: Array.from(box.querySelectorAll('h3')).map((x) => x.textContent), a: Array.from(box.querySelectorAll('a')).map((x) => x.getAttribute('href')),
        inside: r.left >= ov.left && r.right <= ov.right && r.top >= ov.top && btn.bottom <= ov.bottom && ov.right <= 1280 && ov.bottom <= 720, scroll: box.scrollHeight > box.clientHeight && getComputedStyle(box).overflowY === 'auto', noX: box.scrollWidth <= box.clientWidth };
    });
    const WANT = ['Liyan by elerya, licensed under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). 來源：OpenGameArt（https://opengameart.org/content/liyan）。',
      'Views From Atop the Jade Kings Throne by Hitctrl, licensed under CC BY 3.0 (https://creativecommons.org/licenses/by/3.0/). 來源：OpenGameArt（https://opengameart.org/content/views-from-atop-the-jade-kings-throne）。',
      '「中国茶」／Merry bad ending／OpenTracks（舊 DOVA-SYNDROME）', '「伽藍道」／かずち／OpenTracks（舊 DOVA-SYNDROME）', '「中華料理屋のハンさん」／MAKOOTO／OpenTracks（舊 DOVA-SYNDROME）', '「龍太鼓」／伊藤ケイスケ／OpenTracks（舊 DOVA-SYNDROME）',
      '「Chinese Thunder Road」／F3／OpenTracks（舊 DOVA-SYNDROME）', '「鴛鴦刀」／秦暁／OpenTracks（舊 DOVA-SYNDROME）', '「残念でした…」／のる／OpenTracks（舊 DOVA-SYNDROME）',
      '「Oriental」／Shadowfire452／OpenGameArt（CC0）', '「Dark Forest Theme」／cynicmusic／OpenGameArt（CC0）', '「Loopable Dungeon Ambience」／JaggedStone／OpenGameArt（CC0）', '「Chinese Traditional」／AtlasAudio／Pixabay Content License'];
    check('[署名] 展開後列出 13 首，文字與順序照方案（CC BY 3.0 兩首最前，寫明授權與授權連結）', !cr.hid && eq(cr.li, WANT) && eq(cr.h3, ['必須署名（CC BY 3.0）', 'OpenTracks', 'CC0／Pixabay']), cr.li.filter((x, i) => x !== WANT[i]));
    check('[署名] 連結只有授權頁與來源網頁（4 個），沒有音檔網址', eq(cr.a, ['https://creativecommons.org/licenses/by/3.0/', 'https://opengameart.org/content/liyan', 'https://creativecommons.org/licenses/by/3.0/', 'https://opengameart.org/content/views-from-atop-the-jade-kings-throne']), cr.a);
    check('[署名] 1280×720：署名框在選單框內、可上下捲動、沒有橫向溢出、「放棄此生並重開」仍在框內', cr.inside && cr.scroll && cr.noX, cr);
    await shot(page, '02-menu-credits.png');
    if (WANT_SHOTS) { await page.evaluate(() => { const b = document.querySelector('[data-testid=audio-credits]'); b.scrollTop = b.scrollHeight; }); await shot(page, '03-menu-credits-scrolled.png'); }
    await page.click('[data-testid=audio-credits-btn]');
    check('[署名] 再按一次收起', await page.evaluate(() => document.querySelector('[data-testid=audio-credits]').hidden));
    await page.context().close();
  }

  // ================= B. mock 解碼：標題流、場景切換、日夜、戰鬥、死亡、節慶 =================
  {
    const page = await newPage(MOCK);
    await page.goto(base + 'index.html?fresh=1&fx=0&walk=0'); await page.waitForSelector('[data-testid=origin-drifter]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().packs.boot === 'ready');
    await page.waitForTimeout(500);
    const b0 = await st(page);
    check('[標題] 一進頁面（origin）：只載 boot 包；該播 title_oriental；還沒點擊 → suspended、未解鎖、沒在播', eq(b0.packs, { boot: 'ready' }) && eq(page._bins, ['boot']) && b0.track === 'title_oriental' && b0.ctx === 'suspended' && !b0.unlocked && !b0.playing, b0);
    await page.click('[data-testid=origin-drifter]'); await page.waitForSelector('[data-testid=btn-name-confirm]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    const b1 = await st(page);
    check('[標題] 點身分卡（第一次點擊）→ 解鎖開始播 title_oriental；naming 頁沿用、不重來；town 包還沒載', b1.unlocked && b1.track === 'title_oriental' && b1.starts.length === 1 && b1.log.length === 1 && !b1.packs.town && (await page.evaluate(() => window.SHL.state.scene)) === 'naming', b1);
    await page.waitForTimeout(2600);
    const b2 = await st(page);
    check('[標題] 標題曲不硬接循環：下一輪排在整首播完之後（兩次起點差＝曲長 ' + DUR + ' 秒，不重疊）', b2.starts.length === 2 && near(b2.starts[1] - b2.starts[0], DUR, 1e-6), b2.starts);
    await page.click('[data-testid=btn-name-confirm]'); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => { const s = window.SHL_AUDIO.state(); return s.playing && s.track === 'town_chugokucha'; });
    const b3 = await st(page);
    check('[切換] 標題 → 開局進鎮（白天）：title_oriental → town_chugokucha，淡出 1.8／淡入 1.8；這時才載 town 包', last(b3).from === 'title_oriental' && last(b3).to === 'town_chugokucha' && eq(fadeOf(last(b3)), [1.8, 1.8, 0]) && b3.packs.town === 'ready' && preOrder(page._bins), [last(b3), page._bins]);
    await page.waitForTimeout(900);
    const b3m = await st(page);
    check('[切換] 交叉淡入淡出進行中：新曲增益在 0–1 之間往上、舊曲同時往下，兩軌相加不超過 1', b3m.gain > 0.1 && b3m.gain < 1 && b3m.fading.length <= 1 && b3m.gain + b3m.fading.reduce((a, v) => a + v.gain, 0) <= 1.001, [b3m.gain, b3m.fading]);
    await page.waitForTimeout(2600);
    const b4 = await st(page);
    check('[循環] 鎮上曲（中国茶，來源標非循環）尾端重疊 1.5 秒接回開頭：兩次起點差＝曲長 − 1.5；淡完後增益 1、舊軌已收掉', b4.starts.length >= 2 && near(b4.starts[1] - b4.starts[0], DUR - 1.5, 1e-6) && b4.gain === 1 && b4.fading.length === 0, [b4.starts, b4.gain]);

    // ---- 場景：town → map → wild → dungeon ----
    const day0 = await page.evaluate(() => window.SHL.dayOf(window.SHL.state.t));
    const NOON = (day0 - 1) * 1440 + 720;
    let s = await set(page, { t: NOON });
    check('[切換] 同一次停留、同一天改時間（白天內）不換曲', s.track === 'town_chugokucha' && s.log.length === b4.log.length);
    s = await set(page, { scene: 'map' });
    check('[切換] town → map（白天）：travel_jade_throne，1.8／1.8；travel 包只抓一次（預載或現抓）', s.track === 'travel_jade_throne' && eq(fadeOf(last(s)), [1.8, 1.8, 0]) && page._bins.indexOf('travel') >= 0 && once(page._bins), [last(s), page._bins]);
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    s = await set(page, { scene: 'wild', loc: 'qingwu' }); const n1 = s.log.length;
    check('[切換] map → wild（白天）：同一首 travel_jade_throne，不重播', s.track === 'travel_jade_throne' && last(s).to === 'travel_jade_throne' && s.playing);
    s = await set(page, { scene: 'event' }); const s2 = await set(page, { scene: 'loot' });
    check('[切換] event、loot 畫面不換曲、繼續播', s.track === 'travel_jade_throne' && s2.track === 'travel_jade_throne' && s2.log.length === n1 && s2.playing);
    await set(page, { scene: 'wild' });

    // ---- 日夜界線 20:00、05:00 ----
    s = await set(page, { t: NOON - 720 + 19 * 60 + 59 });
    check('[日夜] 19:59（黃昏）還是白天組：travel_jade_throne', s.track === 'travel_jade_throne' && s.log.length === n1);
    s = await set(page, { t: NOON - 720 + 20 * 60 });
    check('[日夜] 20:00 入夜：wild_night_darkforest，淡出 2.5／淡入 2.5', s.track === 'wild_night_darkforest' && last(s).from === 'travel_jade_throne' && eq(fadeOf(last(s)), [2.5, 2.5, 0]), last(s));
    s = await set(page, { t: NOON + 720 + 4 * 60 + 59 }); const n2 = s.log.length;
    check('[日夜] 隔天 04:59 還是黑夜（露宿過夜不換曲）', s.track === 'wild_night_darkforest');
    s = await set(page, { t: NOON + 720 + 5 * 60 });
    check('[日夜] 05:00 天亮：回 travel_jade_throne，2.5／2.5', s.track === 'travel_jade_throne' && s.log.length === n2 + 1 && eq(fadeOf(last(s)), [2.5, 2.5, 0]), last(s));
    s = await set(page, { scene: 'map', t: NOON + 720 + 20 * 60 });
    check('[日夜] 地圖上入夜也是 wild_night_darkforest（換場景同時入夜算一般切換 1.8）', s.track === 'wild_night_darkforest' && eq(fadeOf(last(s)), [1.8, 1.8, 0]), last(s));

    // ---- 鎮：進鎮、跨日、黑夜、小據點 ----
    s = await set(page, { scene: 'town', loc: 'huiyao', t: NOON + 1440 });
    check('[鎮] 出鎮再進鎮（白天）：換成另一首 town_garando', s.track === 'town_garando', last(s));
    s = await set(page, { t: NOON + 1440 + 8 * 60 });
    check('[鎮] 20:00 入夜：town_night_liyan，2.5／2.5', s.track === 'town_night_liyan' && eq(fadeOf(last(s)), [2.5, 2.5, 0]), last(s));
    s = await set(page, { t: NOON + 2 * 1440 - 12 * 60 + 5 * 60 });
    check('[鎮] 在鎮上過夜到隔天 05:00（跨日）：換回 town_chugokucha（不是昨天那首 town_garando），2.5／2.5', s.track === 'town_chugokucha' && eq(fadeOf(last(s)), [2.5, 2.5, 0]), last(s));
    s = await set(page, { t: NOON + 3 * 1440 });
    check('[鎮] 白天直接跨日（不出鎮）：換成 town_garando', s.track === 'town_garando', last(s));
    s = await set(page, { townTab: 'hy_inn' }); const n3 = s.log.length;
    check('[鎮] 進建築（townTab）沿用鎮上曲', s.track === 'town_garando');
    await set(page, { townTab: null });
    const small = [];
    for (const loc of ['yizhan', 'duyin', 'poxiao', 'shigu', 'yachao']) {
      await set(page, { scene: 'map' }, 320); const d = await set(page, { scene: 'town', loc }, 320); const n = await set(page, { t: NOON + 3 * 1440 + 9 * 60 }, 320); await set(page, { t: NOON + 3 * 1440 }, 320);
      small.push([loc, await page.evaluate((l) => window.SHL_DATA.NODES[l].kind, loc), d.track, n.track]);
    }
    check('[鎮] 小據點（D.NODES kind＝town 的 yizhan、duyin、poxiao、shigu、yachao）白天輪流兩首鎮曲、黑夜 town_night_liyan', small.every((x, i) => x[1] === 'town' && x[2] === ['town_chugokucha', 'town_garando'][i % 2] && x[3] === 'town_night_liyan'), small);

    // ---- 地城、窯外墳場 ----
    s = await set(page, { scene: 'dungeon' });
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    check('[地城] dungeon → dungeon_loopable，1.8／1.8；dungeon 包只抓一次', s.track === 'dungeon_loopable' && eq(fadeOf(last(s)), [1.8, 1.8, 0]) && page._bins.indexOf('dungeon') >= 0 && once(page._bins), [last(s), page._bins]);
    s = await set(page, { scene: 'wild', loc: 'guyao' }); const s3 = await set(page, { loc: 'fenchang' }); const s4 = await set(page, { t: NOON + 3 * 1440 + 10 * 60 });
    check('[地城] 亂葬古窯口是野外曲；走進窯外墳場（wild＋loc fenchang）用 dungeon_loopable，入夜也不換', s.track === 'travel_jade_throne' && s3.track === 'dungeon_loopable' && s4.track === 'dungeon_loopable', [s.track, s3.track, s4.track]);
    await set(page, { loc: 'qingwu', t: NOON + 3 * 1440 });
    await page.waitForFunction(() => { const x = window.SHL_AUDIO.state(); return x.playing && x.gain === 1 && !x.fading.length; });

    // ---- 戰鬥（真的開打，走 G.on） ----
    await page.evaluate(() => window.SHL._debug.startCombat(['wolf'], { type: 'wild', node: 'qingwu' })); await page.waitForTimeout(350);
    s = await st(page);
    const first = s.track;
    const rngA = await page.evaluate(() => window.SHL.state.rng); // 開打之後、到死亡之前，遊戲規則沒有再動（只有音樂在看狀態）
    check('[戰鬥] 開打（G._debug.startCombat → emit）：三首之一，淡出 0.7／淡入 0.5；五包都只抓過一次', BATTLE.indexOf(first) >= 0 && last(s).from === 'travel_jade_throne' && eq(fadeOf(last(s)), [0.7, 0.5, 0]) && eq(page._bins.slice().sort(), ['boot', 'combat', 'dungeon', 'town', 'travel']), [last(s), page._bins]);
    await page.waitForTimeout(1300);
    const n4 = (await st(page)).log.length; s = await set(page, { t: NOON + 3 * 1440 + 9 * 60 }); await set(page, { t: NOON + 3 * 1440 });
    check('[戰鬥] 場中不換曲（打到入夜也不換）、進場 0.5 秒淡入已完成', s.track === first && s.log.length === n4 && s.gain === 1 && s.playing);
    const fights = [first];
    for (let i = 0; i < 9; i++) {
      const mid = await set(page, { scene: i % 2 ? 'loot' : 'wild' }, 320);
      if (i === 0) check('[戰鬥] 打完回野外：淡出 1.2／淡入 1.2 回 travel_jade_throne', mid.track === 'travel_jade_throne' && eq(fadeOf(last(mid)), [1.2, 1.2, 0]), last(mid));
      if (i === 1) check('[戰鬥] 打完進 loot 畫面：不換曲，戰鬥曲繼續', mid.track === fights[fights.length - 1]);
      fights.push((await set(page, { scene: 'combat' }, 320)).track);
    }
    check('[戰鬥] 連打 10 場：每場都是三首之一、沒有連用同一首、三首都出現過', fights.every((x) => BATTLE.indexOf(x) >= 0) && fights.every((x, i) => !i || x !== fights[i - 1]) && new Set(fights).size === 3, fights);

    // ---- 淡到一半又切換 ----
    await page.evaluate(() => { const S = window.SHL.state; S.combat = null; S.scene = 'wild'; }); await page.waitForTimeout(2200);
    await set(page, { scene: 'town', loc: 'huiyao' }, 700);                    // wild → town（1.8 秒），0.7 秒後……
    await page.evaluate(() => { window.SHL.state.scene = 'dungeon'; });        // ……又切到地城
    const samples = []; let maxSum = 0, maxFading = 0;
    for (let i = 0; i < 16; i++) { await page.waitForTimeout(150); const x = await st(page); const sum = (x.track === 'dungeon_loopable' ? x.gain : 0) + x.fading.reduce((a, v) => a + v.gain, 0); samples.push(Math.round(sum * 100) / 100); maxSum = Math.max(maxSum, sum); maxFading = Math.max(maxFading, x.fading.length); }
    s = await st(page);
    check('[中途切換] town 淡入到一半（增益 ' + last(s).fromGain.toFixed(2) + '）又切地城：從目前音量接著淡（不是從 1 或 0 跳）', last(s).from && last(s).to === 'dungeon_loopable' && last(s).fromGain > 0.15 && last(s).fromGain < 0.75, last(s));
    check('[中途切換] 不爆音、不疊多軌：取樣 16 次各軌增益總和最大 ' + maxSum.toFixed(2) + '（≤ 1.01），同時淡出的舊軌最多 ' + maxFading + ' 條（≤ 2）', maxSum <= 1.01 && maxFading <= 2, samples);
    await page.waitForTimeout(1200);
    s = await st(page);
    check('[中途切換] 淡完後只剩地城曲一軌、增益 1', s.track === 'dungeon_loopable' && s.playing && s.gain === 1 && s.fading.length === 0, [s.gain, s.fading]);

    // ---- 節慶覆蓋 ----
    const yr = Math.ceil((NOON + 4 * 1440) / (120 * 1440)) * 120 * 1440; // 下一年春 1 日 00:00
    const FT = (se, d, m) => yr + T(se, d, m);
    const live = (id, t) => page.evaluate(([i, tt]) => !!window.SHL_SEASON.festSpan(i, tt) && window.SHL_SEASON.isOn(), [id, t]);
    s = await set(page, { scene: 'town', loc: 'huiyao', t: FT(3, 5, 470) }); const base1 = s.track;
    check('[節慶] 窯神祭當天 07:50（還沒開始）：照常是鎮上曲', (base1 === 'town_chugokucha' || base1 === 'town_garando') && !(await live('rit_kiln', FT(3, 5, 470))), base1);
    s = await set(page, { t: FT(3, 5, 480) });
    check('[節慶] 08:00 窯神祭開始（SHL_SEASON.festSpan 有值）：蓋成 event_han，1.8／1.8', s.track === 'event_han' && (await live('rit_kiln', FT(3, 5, 480))) && eq(fadeOf(last(s)), [1.8, 1.8, 0]), last(s));
    s = await set(page, { scene: 'map' }); const sw = await set(page, { scene: 'wild', loc: 'qingwu' });
    check('[節慶] 進行中：地圖、野外也蓋成 event_han（同一首不重播）', s.track === 'event_han' && sw.track === 'event_han' && last(sw).to === 'event_han' && sw.playing);
    s = await set(page, { scene: 'combat' }); const sd = await set(page, { scene: 'dungeon' }); const sg = await set(page, { scene: 'wild', loc: 'fenchang' });
    check('[節慶] 進行中：戰鬥、地城、窯外墳場不蓋', BATTLE.indexOf(s.track) >= 0 && sd.track === 'dungeon_loopable' && sg.track === 'dungeon_loopable', [s.track, sd.track, sg.track]);
    s = await set(page, { scene: 'town', loc: 'huiyao' }); const hanN = s.log.length;
    const se = await set(page, { t: FT(3, 5, 480 + 719) }); const se2 = await set(page, { t: FT(3, 5, 480 + 720) });
    check('[節慶] 19:59 還在蓋；20:00 祭結束 → 回鎮上曲（入夜了：town_night_liyan）', s.track === 'event_han' && se.track === 'event_han' && se.log.length === hanN && se2.track === 'town_night_liyan', [se.track, se2.track]);
    await set(page, { t: FT(0, 15, 600) }); s = await st(page); const s12 = await set(page, { t: FT(0, 16, 600) });
    check('[節慶] 十二神祭（春 15 日）進行中 event_han；隔天回鎮上白天曲', s.track === 'event_han' && (s12.track === 'town_chugokucha' || s12.track === 'town_garando'), [s.track, s12.track]);
    const w = {};
    w.nyH = (await set(page, { loc: 'huiyao', t: FT(3, 30, 1100) })).track; w.nyY = (await set(page, { loc: 'yizhan' })).track; w.nyD = (await set(page, { loc: 'duyin' })).track;
    w.gqD = (await set(page, { loc: 'duyin', t: FT(2, 22, 1100) })).track; w.gqH = (await set(page, { loc: 'huiyao' })).track;
    w.ssS = (await set(page, { scene: 'wild', loc: 'yj02', t: FT(2, 8, 600) })).track; w.ssQ = (await set(page, { loc: 'qingwu' })).track;
    w.node = await page.evaluate(() => [!!window.SHL_DATA.NODES.yj02, window.SHL_DATA.BUILDINGS.yj02_0.place, window.SHL_DATA.BUILDINGS.dy_tower.place]);
    check('[節慶] 有 where 的只在該地蓋：歲除（huiyao、duyin）在灰窯鎮、渡陰關蓋、官道驛站不蓋；關前祭（dy_tower）只在渡陰關；山神祭（yj02_0）只在岔口小祠',
      w.nyH === 'event_han' && w.nyD === 'event_han' && w.nyY !== 'event_han' && w.gqD === 'event_han' && w.gqH !== 'event_han' && w.ssS === 'event_han' && w.ssQ === 'travel_jade_throne' && eq(w.node, [true, 'yj02', 'duyin']), w);
    s = await page.evaluate(() => { window.SHL._debug.season(false); return null; }) || await set(page, { scene: 'town', loc: 'huiyao', t: FT(3, 5, 600) });
    check('[節慶] _debug.season(false)（季節表關掉，SHL_SEASON.isOn()＝false）：不蓋', s.track !== 'event_han' && !(await page.evaluate(() => window.SHL_SEASON.isOn())), s.track);
    await page.evaluate(() => window.SHL._debug.season(true));

    // ---- 死亡、重開 ----
    await set(page, { scene: 'town', loc: 'huiyao', t: NOON + 3 * 1440 });
    await page.waitForFunction(() => { const x = window.SHL_AUDIO.state(); return x.playing && x.gain === 1 && !x.fading.length; });
    const rng0 = await page.evaluate(() => window.SHL.state.rng);
    const beforeDie = await st(page);
    await page.evaluate(() => { window.SHL._debug.die('測試'); window.SHL._k.emit(); }); await page.waitForSelector('[data-testid=btn-restart]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    s = await st(page);
    check('[死亡] 死亡（G._debug.die＋emit）：0.3 秒淡出目前曲，death_zannen 晚 0.3 秒起、不淡入', s.track === 'death_zannen' && last(s).from === beforeDie.track && eq(fadeOf(last(s)), [0.3, 0, 0.3]) && s.starts.length === 1 && s.starts[0] - last(s).at >= 0.3 - 1e-6 && s.gain === 1, [last(s), s.starts]);
    await page.waitForTimeout(DUR * 1000 + 900);
    s = await st(page);
    check('[死亡] 死亡短曲只播一次：播完靜音留在墓誌銘畫面（沒有排第二次、沒有任何軌在播）', s.track === 'death_zannen' && !s.playing && s.starts.length === 1 && s.fading.length === 0 && (await page.evaluate(() => window.SHL.state.scene)) === 'dead', s.starts);
    await page.click('[data-testid=btn-restart]'); await page.waitForSelector('[data-testid=origin-drifter]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    s = await st(page);
    check('[死亡] 一鍵重開（scene 回 origin）：回到 title_oriental 並開始播', s.track === 'title_oriental' && s.playing && last(s).from === 'death_zannen' && eq(fadeOf(last(s)), [1.8, 1.8, 0]), last(s));
    check('[純讀] 從第一場開打到死亡前（含 9 場抽曲、節慶、日夜）S.rng 沒變；狀態上沒有多出音樂的欄位', rng0 === rngA && (await page.evaluate(() => Object.keys(window.SHL.state).filter((k) => /audio|bgm|music/i.test(k)).length)) === 0);
    await page.context().close();
  }

  // ================= C. 解不開 → 提示；之後解開 → 提示消失 =================
  {
    const page = await newPage(MOCK + 'window.__realResume = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { return Promise.resolve(); };');
    await page.goto(base + 'index.html?seed=3&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    await page.mouse.click(640, 700); await page.waitForSelector('[data-testid=audio-hint]');
    const h = await page.evaluate(() => { const el = document.querySelector('[data-testid=audio-hint]'); return { tx: el.textContent, pe: getComputedStyle(el).pointerEvents, st: window.SHL_AUDIO.state() }; });
    check('[解鎖] resume 後仍 suspended：出現「點一下開啟聲音」小提示（pointer-events:none，不擋互動），沒有出聲', h.tx === '點一下開啟聲音' && h.pe === 'none' && h.st.ctx === 'suspended' && !h.st.unlocked && !h.st.playing, h);
    await page.click('[data-a=overlay][data-v=menu]');
    check('[解鎖] 提示在的時候遊戲照常能點（選單打得開）', (await page.locator('[data-testid=overlay-menu]').count()) === 1);
    await page.evaluate(() => { AudioContext.prototype.resume = window.__realResume; });
    await page.keyboard.press('Shift');
    await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    const h2 = await st(page);
    check('[解鎖] 之後的操作（按鍵）解開了：提示消失、開始播', h2.unlocked && h2.ctx === 'running' && h2.playing && (await page.locator('[data-testid=audio-hint]').count()) === 0, h2.ctx);
    await page.context().close();
  }

  // ================= D. 失敗都靜默：404、包壞、解碼失敗、沒有 AudioContext、?audio=0 =================
  {
    const page = await newPage(MOCK);
    await page.route('**/audio/bgm-travel.bin', (r) => r.fulfill({ status: 404, body: 'nope' }));
    await page.route('**/audio/bgm-dungeon.bin', (r) => r.fulfill({ status: 200, contentType: 'application/octet-stream', body: Buffer.from('SHLBxxxxxxxxxxxxxxxxxxxx') }));
    await page.goto(base + 'index.html?seed=4&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    await page.mouse.click(640, 700); await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    errs.length = 0;
    await page.click('[data-testid=btn-leave]').catch(() => page.evaluate(() => { window.SHL.state.scene = 'map'; window.SHL._k.emit(); }));
    await page.waitForFunction(() => window.SHL_AUDIO.state().packs.travel === 'failed');
    let s = await st(page);
    const own = errs.filter((e) => !/Failed to load resource/.test(e)); // 404 那一行是瀏覽器自己記的網路錯誤，不是程式丟的
    check('[失敗] travel 包 404：標成 failed、地圖上沒有音樂、沒有丟錯、畫面照常（scene＝map）', s.packs.travel === 'failed' && s.track === 'travel_jade_throne' && !s.playing && own.length === 0 && (await page.evaluate(() => window.SHL.state.scene)) === 'map', own);
    s = await set(page, { scene: 'dungeon' }, 700);
    // 2026-12-06 鎮上只有斜視角：灰窯不再用 PixiJS，pixi.min.js 改成第一次出地圖才載；解析那一下（約 0.7 s）剛好落在這段，等包有結果再看，不只等固定 700 ms
    await page.waitForFunction(() => { const p = window.SHL_AUDIO.state().packs.dungeon; return p && p !== 'loading'; }, null, { timeout: 5000 }).catch(() => {}); s = await st(page);
    check('[失敗] dungeon 包格式不對（版本、目錄壞）：failed、靜默', s.packs.dungeon === 'failed' && !s.playing && errs.filter((e) => !/Failed to load resource/.test(e)).length === 0);
    await page.evaluate(() => { window.__dec = AudioContext.prototype.decodeAudioData; AudioContext.prototype.decodeAudioData = () => Promise.reject(new Error('decode')); });
    s = await set(page, { scene: 'combat' }, 900);
    check('[失敗] 解碼失敗（combat）：靜默、不丟錯', BATTLE.indexOf(s.track) >= 0 && !s.playing && s.packs.combat === 'ready' && errs.filter((e) => !/Failed to load resource/.test(e)).length === 0, errs);
    await page.evaluate(() => { AudioContext.prototype.decodeAudioData = window.__dec; });
    s = await set(page, { scene: 'town', loc: 'huiyao' }, 700);
    check('[失敗] 之後回到包沒壞、解得開的場景（鎮上）照常播', s.playing && /^town_/.test(s.track), s.track);
    await page.context().close();

    const p2 = await newPage('delete window.AudioContext; delete window.webkitAudioContext;');
    errs.length = 0;
    await p2.goto(base + 'index.html?seed=5&fresh=1&origin=drifter&fx=0&walk=0'); await p2.waitForSelector('[data-testid=town]');
    await p2.mouse.click(640, 700); await p2.click('[data-a=overlay][data-v=menu]'); await p2.waitForSelector('[data-testid=audio-menu]');
    s = await st(p2);
    check('[失敗] 沒有 AudioContext：不抓包、不丟錯、遊戲照常；選單的音量設定仍在', !s.enabled && s.ctx === null && !s.playing && p2._bins.length === 0 && errs.length === 0, [s, errs]);
    await p2.context().close();

    const p3 = await newPage();
    await p3.goto(base + 'index.html?seed=6&fresh=1&origin=drifter&fx=0&walk=0&audio=0'); await p3.waitForSelector('[data-testid=town]');
    await p3.mouse.click(640, 700); await p3.waitForTimeout(500);
    s = await st(p3);
    check('[開關] ?audio=0：整個關掉（不建 AudioContext、不抓包、不出聲、沒有提示）', !s.enabled && !s.playing && p3._bins.length === 0 && (await p3.locator('[data-testid=audio-hint]').count()) === 0, s);
    await p3.context().close();
  }

  // ================= E. 預載（mumi 23:41）：boot／town 好了、進遊戲後在空檔依序抓 travel→combat→dungeon =================
  {
    // 每次抓包時記下當下 town 包的狀態（在頁內記，不受 node 與瀏覽器之間的延遲影響）
    const page = await newPage(MOCK + 'window.__fx = []; const __f = window.fetch; window.fetch = function (u) { if (/bgm-/.test(u)) window.__fx.push([String(u).replace(/.*bgm-|\\.bin.*/g, ""), window.SHL_AUDIO ? window.SHL_AUDIO.state().packs.town || "-" : "-"]); return __f.apply(this, arguments); };');
    const ev = []; const t0 = Date.now(); const ms = () => Date.now() - t0;
    page.on('request', (r) => { const m = /bgm-(\w+)\.bin/.exec(r.url()); if (m) ev.push({ k: 'req', p: m[1], t: ms() }); });
    page.on('requestfinished', (r) => { const m = /bgm-(\w+)\.bin/.exec(r.url()); if (m) ev.push({ k: 'end', p: m[1], t: ms() }); });
    page.on('requestfailed', (r) => { const m = /bgm-(\w+)\.bin/.exec(r.url()); if (m) ev.push({ k: 'end', p: m[1], t: ms() }); });
    // 每個預載包慢 300 毫秒回：若有兩包同時抓，一定會重疊
    for (const p of PRE) await page.route('**/audio/bgm-' + p + '.bin', async (r) => { await new Promise((ok) => setTimeout(ok, 300)); r.continue(); });
    await page.goto(base + 'index.html?seed=7&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => { const p = window.SHL_AUDIO.state().packs; return p.travel === 'ready' && p.combat === 'ready' && p.dungeon === 'ready'; }, null, { timeout: 20000 });
    const reqs = ev.filter((e) => e.k === 'req').map((e) => e.p);
    let fly = 0, maxFly = 0; ev.forEach((e) => { if (PRE.indexOf(e.p) < 0) return; fly += e.k === 'req' ? 1 : -1; maxFly = Math.max(maxFly, fly); });
    check('[預載 a] 進遊戲後依序預載 travel→combat→dungeon，每包一次，同時最多一個請求', eq(reqs, ['boot', 'town'].concat(PRE)) && maxFly === 1, [reqs, maxFly]);
    const fx = await page.evaluate(() => window.__fx);
    const tEnd = (p) => ev.find((e) => e.k === 'end' && e.p === p).t, tReq = (p) => ev.find((e) => e.k === 'req' && e.p === p).t;
    check('[預載 c] 首次載入沒被拉長：boot、town 的請求都在預載之前發出，town 收完（' + tEnd('town') + ' ms）早於第一個預載請求（' + tReq('travel') + ' ms）；預載的每個 fetch 發出時 town 包都已是 ready',
      tReq('boot') < tReq('travel') && tReq('town') < tReq('travel') && tEnd('town') <= tReq('travel') && eq(fx.slice(2), PRE.map((p) => [p, 'ready'])), { townEnd: tEnd('town'), travel: tReq('travel'), fx });
    await page.mouse.click(640, 700); await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    const n0 = page._bins.length, wait = [];
    for (const [patch, want] of [[{ scene: 'map' }, /^travel_/], [{ scene: 'combat' }, /^battle_/], [{ scene: 'dungeon' }, /^dungeon_/]]) {
      await page.evaluate((p) => { const S = window.SHL.state; Object.keys(p).forEach((k) => (S[k] = p[k])); }, patch);
      const a = Date.now();
      await page.waitForFunction((w) => { const s = window.SHL_AUDIO.state(); return s.playing && new RegExp(w).test(s.track); }, want.source, { timeout: 3000 });
      wait.push(Date.now() - a);
      await page.waitForTimeout(150);
    }
    check('[預載 b] 預載完後第一次切到地圖、戰鬥、地城：不再發出包請求，下一個 250 毫秒檢查內就出聲（不等下載）', page._bins.length === n0 && wait.every((w) => w < 700), { wait, bins: page._bins.slice(n0) });
    await page.context().close();
  }
  {
    const page = await newPage(MOCK), hits = { travel: 0, combat: 0 };
    errs.length = 0;
    await page.route('**/audio/bgm-travel.bin', (r) => { hits.travel++; r.fulfill({ status: 404, body: 'nope' }); });                          // 一直 404
    await page.route('**/audio/bgm-combat.bin', (r) => { hits.combat++; return hits.combat === 1 ? r.abort() : r.continue(); });              // 只有第一次網路錯
    await page.goto(base + 'index.html?seed=8&fresh=1&origin=drifter&fx=0&walk=0'); await page.waitForSelector('[data-testid=town]');
    await page.waitForFunction(() => window.SHL_AUDIO.state().packs.dungeon === 'ready', null, { timeout: 20000 });
    let s = await st(page);
    check('[預載 d] travel 404、combat 網路錯：預載不丟錯、跳過接著抓下一包；失敗的包不標 failed（交回現行流程）', s.packs.travel === undefined && s.packs.combat === undefined && s.packs.dungeon === 'ready' && hits.travel === 1 && hits.combat === 1 && errs.filter((e) => !/Failed to load resource/.test(e)).length === 0, [s.packs, hits]);
    await page.mouse.click(640, 700); await page.waitForFunction(() => window.SHL_AUDIO.state().playing);
    s = await set(page, { scene: 'combat' }, 900);
    check('[預載 d] 之後第一次入戰照現行流程現抓 combat（第二次成功）並出聲', s.packs.combat === 'ready' && hits.combat === 2 && BATTLE.indexOf(s.track) >= 0 && s.playing, [s.packs, hits]);
    s = await set(page, { scene: 'map' }, 900); await page.waitForTimeout(1500); s = await st(page);
    check('[預載 d] travel 現抓再 404 → 標 failed、地圖沒音樂；總共只抓 2 次，不無限重試；全程沒丟錯', s.packs.travel === 'failed' && hits.travel === 2 && !s.playing && (await page.evaluate(() => window.SHL.state.scene)) === 'map' && errs.filter((e) => !/Failed to load resource/.test(e)).length === 0, [s.packs, hits, errs]);
    await page.context().close();
  }

  const stray = errs.filter((e) => !/Failed to load resource/.test(e));
  check('[整體] 全程沒有 console error／pageerror（故意做的 404 那一行除外）', stray.length === 0, stray.slice(0, 5));
  await browser.close(); srv.close();
  const fail = results.filter((r) => !r.ok).length;
  console.log('\n結果：' + (results.length - fail) + '/' + results.length + ' PASS' + (fail ? '，' + fail + ' FAIL' : ''));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
