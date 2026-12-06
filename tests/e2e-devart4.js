/* 《山海錄》DEV-ART4：斜視角場景（灰窯鎮、窯工棚戶；Node + Playwright，headless Chromium）。
 * 用法：node tests/e2e-devart4.js [--shots]
 *   --shots  另存截圖（1280×720）至 docs/evidence/shots-devart4-1204/
 * 涵蓋：不帶參數就是斜視角（平面街景與網址的 iso 開關已拿掉，mumi 2026-12-06）：底圖掛上、七棟建築與出口都在且點了照舊、站位與門口都走得到、
 *   主角走到房子後面被擋住／站在空地看得到、夜裡換夜景、走到門口再進屋（不帶 fx=0）、
 *   鎮內打通：棚戶併進鎮上（兩間矮屋直接點、空地的小選單，不換地點；世界地圖不列棚戶；人在棚戶的舊存檔照舊）、
 *   自己走：WASD／方向鍵、撞牆沿著滑、點空地走過去、不花時間、在建築裡不動；鎮上的店用新的買賣視窗、
 *   場景上沒有名牌、建築不能點：走到門口／攤前／人旁邊，頭上出現提示，按 E 或點提示才用；左下角是小地圖（建築名字、主角位置），勢力改從右下角的鈕看、
 *   走到有門的建築門口、走出鎮口：直接進去（剛出來站在門口不算，走開再回來才算）、
 *   進建築：首頁卡片底下墊那一棟的室內（屋頂拿掉、主角與掌櫃看得到）、子頁不墊、鎮衙（一進去就是委託榜）不墊、室內圖載不到只是不墊、
 *   委託板在鎮衙門樓外：點鎮衙走到板子前就看委託；早市（05:00–10:00）：攤子疊上去、多四個人、攤子佔的格子走不過去，過了十點收掉、
 *   世界地圖只剩灰窯鎮一個點（人在別處時不限制）、圖載不到街上只留空白底（不退回平面圖）；console 0 error。
 * DEV-ART4-in（截圖改存 docs/evidence/shots-devart4in-1205/）：在屋裡自己走（面板收著、室內佔滿、走不進牆與櫃台後面、走回門口出去）、
 *   五間有室內圖的建築從門內都走得到櫃台前；能互動的東西（街上、屋裡共用一份登記清單）：平常沒記號，走近或滑鼠指到描黃邊＋旁邊出名稱，
 *   點了（或 E＝最近的那一個）彈小窗：人＝SHL_PPL.acts 的清單（掌櫃多一項打開面板首頁）、貨架＝架上每樣東西（看、偷；偷跟從原本入口偷結果一樣）、
 *   其他家具＝名稱與一句說明；路人、巡邏兵、孩子、早市的人都點得到；每一個人、每一件登記的家具都指得到、有名稱。
 * DEV-ART4-in2（截圖存 docs/evidence/shots-devart4in2-1205/）：鎮衙走得進去（委託榜「委託榜 N 張」點了開原本那一頁、Esc 回到屋裡；里正、家具；原本能辦的事都在）、
 *   貨架小窗改成圖示格（滑鼠移上去出說明框＝行囊同一套、最下面偷的提示；點格子＝偷，跟原本入口同一個結果；不能偷的格子變暗沒反應；「跟掌櫃買」開買賣頁）。 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serve, ROOT } = require('./lib-serve');

const SHOTS = path.join(ROOT, 'docs/evidence/shots-devart4in-1205'), SHOTS2 = path.join(ROOT, 'docs/evidence/shots-devart4in2-1205');
const WANT_SHOTS = process.argv.includes('--shots');
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  console.log((ok ? 'PASS' : 'FAIL') + '  ' + name + (detail !== undefined && detail !== '' ? '  — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)) : ''));
}
const isoState = (page) => page.evaluate(() => window.SHL_ISO.state());
const waitIso = (page) => page.waitForSelector('[data-testid=isostage]', { timeout: 15000 });
// 走到那個東西旁邊（站位上）
const stand = (page, id, dc) => page.evaluate(([id, dc]) => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === id); T.place(t.to[0] + (dc || 0), t.to[1]); }, [id, dc]);
// 登記清單裡的一筆在螢幕上的中心；指它、點它
const pt = async (page, id, u, v) => { const q = await page.evaluate(([id, u, v]) => window.SHL_ISO._t.pt(id, u, v), [id, u, v]), b = await page.locator('[data-testid=isostage]').boundingBox(), k = b.width / 796; return q && [b.x + q[0] * k, b.y + q[1] * k]; };
const tap = async (page, id) => { const q = await pt(page, id); await page.mouse.click(q[0], q[1]); };
const use = async (page, id) => { await stand(page, id); await tap(page, id); };   // 沒有門的東西（攤子、委託板、矮屋）：點它就做原本那件事
const enter = async (page, id) => { await stand(page, id); await page.keyboard.press('e'); };   // 有門的建築、鎮口：站在門口按 E
// 畫面上出的名稱；開著的小窗（for＝誰的、name、items＝每一項的鍵）
const names = (page) => page.evaluate(() => Array.from(document.querySelectorAll('.isoname')).map((e) => e.textContent));
const menuOf = (page) => page.evaluate(() => { const m = document.querySelector('[data-testid=iso-menu]'); return m && { for: m.getAttribute('data-for'), name: (m.querySelector('[data-testid=iso-menu-name]') || {}).textContent, desc: (m.querySelector('[data-testid=iso-menu-desc]') || {}).textContent || '', items: Array.from(m.querySelectorAll(':scope > button, :scope > .isorow')).map((e) => e.getAttribute('data-testid').slice(9)), off: Array.from(m.querySelectorAll(':scope > button.off')).map((e) => e.getAttribute('data-testid').slice(9)) }; });
const ppl = (page, who, ctx) => page.evaluate(([who, ctx]) => window.SHL_PPL.acts(who, ctx).map((x) => x.tid), [who, ctx]);
// UI-D：點掌櫃＝圖示環（不再先跳小窗、攤開面板首頁）：走近、點他、等環出來
const openPanel = async (page) => { await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'keeper'); T.place(t.to[0], t.to[1]); }); await tap(page, 'keeper'); await page.waitForSelector('[data-testid=ring]'); };
const ringIds = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=ring-l1] .rgb')).map((e) => e.dataset.testid).join());
const at = (page, hour) => page.evaluate((hour) => { const G = window.SHL, S = G.state; S.t = Math.floor(S.t / 1440) * 1440 + hour * 60; G._k.emit(); }, hour);

(async () => {
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/index.html?seed=20261204&fresh=1&origin=drifter';
  const browser = await chromium.launch(), errs = [];
  // 世界地圖「只認做好的地點」在自動化測試（navigator.webdriver）照舊不限制（js/ui_localiso.js only）：這一套要驗它，裝成一般瀏覽器；立體場景照舊關著（跟以前一樣）
  const newPage = async () => { const p = await browser.newPage({ viewport: { width: 1280, height: 720 } }); await p.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); try { localStorage.setItem('shl-art3', '0'); } catch (e) { /* 照預設 */ } }); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message)); return p; };
  const shot = async (page, name) => { if (!WANT_SHOTS) return; const dir = /^devart4in2-/.test(name) ? SHOTS2 : SHOTS; fs.mkdirSync(dir, { recursive: true }); await page.screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 82 }); };
  // DEV-ART4-in2：說明框（中欄那一個）：顯示著沒有、名稱、素質那幾行、偷的提示、在不在 1280×720 裡
  const tipOf = (page) => page.evaluate(() => { const c = document.getElementById('tipc'), t = c && c.style.display !== 'none' ? c : document.getElementById('tip'); if (!t || t.style.display === 'none') return null; const r = t.getBoundingClientRect();
    return { id: t.id, name: (t.querySelector('.tip-name') || {}).textContent, lines: Array.from(t.querySelectorAll('.tip-aff, .tip-base, .sub')).map((e) => e.textContent), steal: (t.querySelector('[data-testid=tip-steal]') || {}).textContent || '', inView: r.left >= 0 && r.top >= 0 && r.right <= 1280 && r.bottom <= 720 }; });
  const hover = async (page, sel) => { await page.mouse.move(2, 2); await page.hover(sel); await page.waitForTimeout(30); return tipOf(page); };

  // ---- 1. 不帶參數（自動化測試也一樣）就是斜視角 ----
  let page = await newPage();
  await page.goto(base + '&fx=0'); await waitIso(page);
  const def = await page.evaluate(() => ({ on: window.SHL_ISO.on(), stage: !!document.querySelector('[data-testid=isostage]'), duyin: window.SHL.known('duyin'), stall: !!window.SHL_DATA.BUILDINGS.hy_butcher || !!document.querySelector('[data-testid=bld-hy_butcher]') }));
  check('預設（自動化測試、不帶參數）就是斜視角：底圖掛上、早市攤子登記成店、世界地圖只認做好的地點', def.on && def.stage && def.stall && !def.duyin, def);
  await page.close();

  // ---- 2. fx=0：場景、可點的東西、世界地圖 ----
  page = await newPage();
  await page.goto(base + '&fx=0&walk=0'); await waitIso(page);
  let st = await isoState(page);
  check('灰窯鎮換成斜視角底圖', st && st.area === 'huiyao' && st.view === 'town' && st.phase === 'day', st && { area: st.area, phase: st.phase, cam: st.cam });
  const ids = ['hy_market', 'hy_inn', 'hy_apoth', 'hy_smith', 'hy_board', 'hy_shrine', 'hy_leather', 'hy_butcher', 'hy_veg', 'hy_fish', 'gd12_0', 'gd12_1'];   // 開局是早上八點，早市三攤還在；棚戶的小攤、通鋪併在鎮上
  const have = await page.evaluate((ids) => ids.filter((id) => !!document.querySelector('[data-testid="bld-' + id + '"]')).length + (document.querySelector('[data-testid=bld-gate]') ? 1 : 0), ids);
  check('七棟建築、早市三攤、棚戶兩間與出口都在（規則照舊，只是場景上不顯示）', have === 13 && st.blds.length === 12, have);
  // 場景上沒有名牌；左下角是小地圖；勢力改從右下角的鈕看
  const ui0 = await page.evaluate((ids) => { const m = document.querySelector('[data-testid=minimap]'), r = m && m.getBoundingClientRect(), L = Array.from(m ? m.querySelectorAll('.mml') : []), R = L.map((e) => e.getBoundingClientRect());
    return { shown: Array.from(document.querySelectorAll('.plan .bld, .plan .isosite')).filter((e) => e.offsetParent).length, acts: document.querySelectorAll('.isoname, .isoacts').length, mini: !!m && Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height),
      miss: ids.concat('gate', 'gd12').filter((id) => !m.querySelector('[data-testid="mini-' + id + '"]')), names: L.map((e) => e.textContent).join(),
      out: R.filter((q) => q.left < r.left || q.right > r.right || q.top < r.top || q.bottom > r.bottom).length, lap: R.filter((a, i) => R.some((b, j) => j > i && a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5)).length,
      pc: !!document.querySelector('[data-testid=mini-pc]'), reps: !!document.querySelector('[data-testid=reps]'), fac: !!document.querySelector('[data-testid=sys-faction]') }; }, ids);
  check('場景上沒有名牌、沒有可點的建築框；還沒走近就沒有名稱、沒有頭上的提示', ui0.shown === 0 && ui0.acts === 0, ui0);
  check('左下角是小地圖：十四個名字都在框裡、互不相疊，有主角的點', ui0.mini === '13,555,228,124' && ui0.miss.length === 0 && /石記鐵鋪/.test(ui0.names) && /出口/.test(ui0.names) && ui0.out === 0 && ui0.lap === 0 && ui0.pc, ui0);
  await page.click('[data-testid=sys-faction]'); const fo = await page.evaluate(() => window.SHL.state.overlay); await page.keyboard.press('Escape');
  check('勢力從左下角搬走：右下角多一顆「勢力」鈕，點了看勢力總覽', !ui0.reps && ui0.fac && fo === 'faction', { reps: ui0.reps, fo });
  // 居民的小圖（img/iso/folk.png）：主角的框是一格 40×58，畫布上那一塊真的有畫出人
  const fk = await page.evaluate(() => { const F = window.SHL_ISO_DATA.folk, st = window.SHL_ISO.state().pc, d = document.querySelector('[data-testid=isostage] canvas').getContext('2d').getImageData(st.x, st.y, st.w, st.h).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++;
    return { w: st.w, h: st.h, n, rows: Object.keys(F.kinds).map((k) => F.kinds[k].length).join(), pc: F.who.pc }; });
  check('居民的小圖：主角的框 40×58、畫布上畫得出來；五種樣子都有模板', fk.w === 40 && fk.h === 58 && fk.n > 300 && fk.pc >= 0 && fk.rows.split(',').length === 5 && !/\b0\b/.test(fk.rows), fk);
  await shot(page, 'devart4-01-town-day');
  // 站位、門口、出口、人站的位置都在可走格上，而且從鎮中心走得到
  const reach = await page.evaluate(() => {
    const T = window.SHL_ISO._t, A = T.AREA.huiyao, bad = [], from = A.spots.huiyao.stand;
    const pts = Object.assign({ 出口: A.gate }, ...Object.keys(A.blds).map((b) => ({ [b]: A.at[b] || A.D.doors[A.blds[b][0]] })), ...Object.keys(A.spots).map((s) => ({ ['站位 ' + s]: A.spots[s].stand })), ...Object.keys(A.npcs).map((n) => ({ [n]: A.npcs[n] })), ...A.seats.map((s, i) => ({ ['備用位 ' + i]: s })));
    Object.keys(pts).forEach((k) => { const p = pts[k]; if (!p || !T.free(A, p[0], p[1])) { bad.push(k + ' 不在可走格'); return; } const P = T.pathOf(A, from, p); if ((p !== from && !(P.len > 0)) || P.pts.some((q) => !T.free(A, q[0], q[1]))) bad.push(k + ' 走不到'); });
    A.walks.forEach((w, i) => w.forEach((p) => { if (!T.free(A, p[0], p[1])) bad.push('路人路線 ' + i + ' 的 ' + p + ' 不在可走格'); }));
    return bad;
  });
  check('站位、門口、出口、人的位置都走得到', reach.length === 0, reach);
  // 遮擋：客棧正後方看不到、廣場上看得到
  const vis = await page.evaluate(() => { const T = window.SHL_ISO._t; return [T.place(43, 15.6), T.place(36, 28.5)]; });
  check('主角走到客棧後面被擋住、站在廣場看得到', vis[0] < 0.35 && vis[1] > 0.95, vis);
  const hid = await page.evaluate(() => { const T = window.SHL_ISO._t, A = T.AREA.huiyao, o = []; Object.keys(A.npcs).map((n) => [n, A.npcs[n]]).concat(A.seats.map((s, i) => ['備用位 ' + i, s]), Object.keys(A.spots).map((s) => ['站位 ' + s, A.spots[s].stand])).forEach(([k, p]) => { const v = T.place(p[0], p[1]); if (v < 0.9) o.push(k + ' ' + v.toFixed(2)); }); return o; });
  check('有名字的人與站位都沒被房子擋住', hid.length === 0, hid);
  await page.evaluate(() => { const T = window.SHL_ISO._t, s = T.AREA.huiyao.spots.huiyao.stand; T.place(s[0], s[1]); });
  // 建築不能點：點鎮衙的牆（那一棟正中間、離地 40 px 的那個像素），人不動、也不進去；隔得遠按 E 沒有用
  const rb = await page.evaluate(() => { const T = window.SHL_ISO._t, A = T.AREA.huiyao, b = A.blds.hy_board, c = (b[1] + b[2]) / 2, r = (b[3] + b[4]) / 2, q = T.mapXY(A, c, r, T.hAt(A, c, r) + 40), s = window.SHL_ISO.state(); return [q[0] - s.cam[0], q[1] - s.cam[1]]; });
  const sb0 = await page.locator('[data-testid=isostage]').boundingBox(), k0 = sb0.width / 796;
  await page.mouse.click(sb0.x + rb[0] * k0, sb0.y + rb[1] * k0); await page.keyboard.press('e');
  const far = await page.evaluate(() => ({ tab: window.SHL.state.townTab, at: window.SHL_ISO.state().at }));
  check('點建築、隔得遠按 E：人不動、不進去', !far.tab && rb[0] > 10 && rb[0] < 786 && rb[1] > 50 && rb[1] < 510 && Math.hypot(far.at[0] - 30, far.at[1] - 25.2) < 0.01, { far, rb });
  // 走到鐵鋪門口：小地圖上那個名字亮起來（有門的建築不描邊、不出名稱：走到就進去）；站著按 E 也進去
  await stand(page, 'hy_smith');
  const nr = await page.evaluate(() => ({ acts: Array.from(document.querySelectorAll('.isoname, .isoact')).map((e) => e.textContent), on: Array.from(document.querySelectorAll('[data-testid=minimap] .mml.on')).map((e) => e.textContent) }));
  check('走到鐵鋪門口：沒有頭上的提示，小地圖上的名字亮起來', nr.acts.length === 0 && nr.on.join() === '石記鐵鋪', nr);
  await shot(page, 'devart4-12-door');
  await page.keyboard.press('e');
  check('按 E：照舊進建築面板', await page.evaluate(() => window.SHL.state.townTab === 'hy_smith'));
  // 驗收 1：進鐵鋪＝在屋裡自己走：面板卡片沒有開、室內佔滿場景區、主角在門內
  await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 15000 }); st = await isoState(page);
  const ins = await page.evaluate(() => { const b = document.querySelector('.bpbody'), s = b.querySelector('[data-testid=isostage]'), r = s.getBoundingClientRect(), br = b.getBoundingClientRect(); return { pin: s.querySelector('.isoin').src.split('/').pop(), on: s.classList.contains('in'), cards: Array.from(b.querySelectorAll('.bpcard')).filter((e) => e.offsetParent).length, info: !!(b.querySelector('[data-testid=bp-info]') || {}).offsetParent, top: Math.round(r.top - br.top), h: Math.round(r.height), face: !!document.querySelector('[data-testid=bp-face]') }; });
  const door = await page.evaluate(() => { const A = window.SHL_ISO._t.AREA.huiyao; return A.D.doors[A.blds.hy_smith[0]]; });
  // UI-D：建築首頁不再有頭像說話列（bp-face），改驗它不在
  check('驗收1 進鐵鋪：卡片、說明收著，室內佔滿場景區（疊上打開的那一張），主角在門內', st.view === 'inside' && st.roam && !st.panel && ins.pin === 'huiyao_in_smithy_day.png' && ins.on && ins.cards === 0 && !ins.info && ins.top === 0 && ins.h >= 470 && !ins.face && st.at[1] < door[1] - 1 && Math.abs(st.at[0] - door[0]) < 0.6 && st.vis > 0.9, Object.assign({ at: st.at, door, vis: st.vis }, ins));
  check('掌櫃在場（早市的人在屋裡不畫）', st.figs === 1, { figs: st.figs });
  await shot(page, 'devart4in-01-smith-roam');
  // 點空地走（不演：直接站過去）；點牆、點櫃台後面：不動
  const gp0 = async (c, r) => { const s = await isoState(page), T = await page.evaluate(([c, r]) => { const T = window.SHL_ISO._t, A = T.room(T.AREA.huiyao, 'smithy'), q = T.mapXY(A, c, r, T.hAt(A, c, r)); return [q[0], q[1]]; }, [c, r]), b = await page.locator('[data-testid=isostage]').boundingBox(), k = b.width / 796; await page.mouse.click(b.x + (T[0] - s.cam[0]) * k, b.y + (T[1] - s.cam[1]) * k); return (await isoState(page)).at; };
  const gp0y = async (page, c, r) => { const s = await isoState(page), T = await page.evaluate(([c, r]) => { const T = window.SHL_ISO._t, A = T.room(T.AREA.huiyao, 'yamen'), q = T.mapXY(A, c, r, T.hAt(A, c, r)); return [q[0], q[1]]; }, [c, r]), b = await page.locator('[data-testid=isostage]').boundingBox(), k = b.width / 796; await page.mouse.click(b.x + (T[0] - s.cam[0]) * k, b.y + (T[1] - s.cam[1]) * k); return (await isoState(page)).at; };
  const q1 = await gp0(4.6, 19.6), q2 = await gp0(5.0, 17.5);   // UI-D：原本點的 (3.0, 17.9) 正是掌櫃腳下，點掌櫃＝走到櫃台前開圖示環；改點櫃台後面的木箱那裡（開木箱的小窗、人不動）
  check('屋裡點空地：走過去；點櫃台後面：不動（櫃台後面不是可走格）', Math.hypot(q1[0] - 4.6, q1[1] - 19.6) < 0.3 && Math.hypot(q2[0] - q1[0], q2[1] - q1[1]) < 0.01, { q1, q2 });
  // 驗收 3（UI-D）：走到掌櫃旁邊＝描邊＋名稱；按 E 直接開他的圖示環（小窗「店裡能辦的事／說話」、面板首頁、「回到店裡」都拆掉）
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'keeper'); T.place(t.to[0], t.to[1]); });
  await page.keyboard.press('Escape'); const kq = await pt(page, 'keeper'); await page.mouse.move(kq[0], kq[1]);   // 收掉木箱的小窗、滑鼠指著掌櫃
  const kN = await names(page); await page.keyboard.press('e'); await page.waitForSelector('[data-testid=ring]');
  const km = await menuOf(page), kr = await page.evaluate(() => window.SHL_TALK.state()), kw = await page.evaluate(() => window.SHL_DATA.BUILDINGS.hy_smith.npc), kp = await ppl(page, kw, { where: 'bld', bid: 'hy_smith' });
  check('驗收3 走到掌櫃旁邊：出名稱（DEV-FOLK：職位＋姓名）；按 E 開他的圖示環（UI-D：不再先跳小窗）', kN.some((n) => /閻樸實$/.test(n)) && !km && kr.open && kr.who === kw && kp.length > 0, { kN, km, kr, kp });
  await shot(page, 'devart4in-02-keeper-menu');
  st = await isoState(page);
  const pn = await page.evaluate(() => ({ cards: document.querySelectorAll('.bpbody .bpcard').length, back: !!document.querySelector('[data-testid=iso-back]') }));
  check('圖示環開著：底下照樣是屋裡（不攤開卡片、沒有「回到店裡」）；環上有對話／交易／服務／查看‖下手', st.inside === 'hy_smith' && pn.cards === 0 && !pn.back && (await ringIds(page)) === 'ring-talk,ring-trade,ring-svc,ring-look,ring-hand', Object.assign({ at: st.at }, pn));
  await shot(page, 'devart4in-03-keeper-panel');
  await page.click('[data-testid=ring-trade]'); await page.waitForSelector('[data-testid=trade-grid]');
  check('點「交易」：開新的買賣視窗（蓋在上面，底下還是室內）', (await page.evaluate(() => window.SHL.state.overlay)) === 'trade' && (await isoState(page)).inside === 'hy_smith');
  await page.keyboard.press('Escape'); await page.waitForSelector('[data-testid=trade-grid]', { state: 'detached' });
  check('關掉買賣視窗：還在屋裡', (await isoState(page)).inside === 'hy_smith');
  if (!(await page.$('[data-testid=ring]'))) await openPanel(page);
  await page.click('[data-testid=ring-svc]'); await page.click('[data-testid=ring-l2] .rgb[data-a=bp]'); await page.waitForSelector('[data-testid=bp-body]:not([data-sub=home])');
  check('「服務」裡點一項進子頁：照原本佔滿，不墊室內', !(await isoState(page)) && !(await page.$('[data-testid=isostage]')));
  await page.click('[data-testid=bp-home]'); await page.waitForSelector('.bpbody [data-testid=isostage]');
  check('回首頁：回到屋裡自己走', (await isoState(page)).inside === 'hy_smith' && (await isoState(page)).roam);
  await openPanel(page); for (let i = 0; i < 3 && (await page.$('[data-testid=ring]')); i++) await page.keyboard.press('Escape');   // UI-D：Esc＝退一層，最上層再按收起環
  await page.waitForSelector('[data-testid=ring]', { state: 'detached' }); st = await isoState(page);
  const g3 = await gp0(4.6, 19.6);
  check('圖示環開著按 Esc（一層一層退）：收起環、回到屋裡（不是出門），還能走', st.roam && (await page.evaluate(() => window.SHL.state.townTab)) === 'hy_smith' && Math.hypot(g3[0] - 4.6, g3[1] - 19.6) < 0.3, { at: g3 });
  // 驗收 4（改）：貨架＝「貨架 N 件」；小窗列架上每樣東西（看、偷）；看＝物品說明
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-shelf'); T.place(t.to[0], t.to[1]); });
  const sh = await page.evaluate(() => { const G = window.SHL; return { n: G.shopRows().reduce((s, r) => s + (r.it.k === 'eq' ? 1 : r.stock), 0), rows: G.shopRows().length, first: G.itemName(G.shopRows()[0].it) }; });
  await tap(page, 'f-shelf'); const sm = await menuOf(page);
  // DEV-ART4-in2 驗收 4：小窗是圖示格（格子數＝品項數，每格有圖示、數量），最下面「跟掌櫃買」
  const gc = await page.evaluate(() => { const G = window.SHL, g = document.querySelector('[data-testid=iso-menu-grid]'), C = g ? Array.from(g.children) : [];
    return { n: C.length, icon: C.every((c) => c.classList.contains('icell') && c.querySelector('.px')), num: G.shopRows().every((r, i) => r.it.k === 'eq' || r.stock < 2 || (C[i] && (C[i].querySelector('.n') || {}).textContent === String(r.stock))), buy: !!document.querySelector('[data-testid=iso-menu-buy]'), rows: document.querySelectorAll('[data-testid=iso-menu] .isorow').length }; });
  check('驗收4（in2）貨架：名稱「貨架 N 件」；小窗是圖示格（格子數＝架上的品項數，每格有圖示與數量），最下面「跟掌櫃買」', sm && sm.for === 'f-shelf' && sm.name === '貨架 ' + sh.n + ' 件' && gc.n === sh.rows && gc.icon && gc.num && gc.buy && gc.rows === 0, { sm, sh, gc });
  // UI-D（方案甲）：貨架預設「看」，hover 只出物品說明；切「下手」才出偷的提示，而且不寫成功率（UI-C C-9）
  const tp0 = await hover(page, '[data-testid=iso-menu-c0]');
  check('驗收4（in2）滑鼠移到格子上：出說明框（名稱、素質）；預設「看」不出偷的提示，不出 1280×720', tp0 && tp0.id === 'tipc' && tp0.name && tp0.name.indexOf(sh.first.replace(/^未鑑定的/, '')) >= 0 && tp0.lines.length > 0 && tp0.steal === '' && tp0.inView, { tp0, first: sh.first });
  await page.click('[data-testid=iso-menu-mode]'); const tp1 = await hover(page, '[data-testid=iso-menu-c0]');
  check('貨架切「下手」：格子的說明框最下面出偷的提示，不寫成功率', tp1 && tp1.steal.length > 0 && !/%|成功/.test(tp1.steal) && tp1.inView, tp1);
  await page.click('[data-testid=iso-menu-mode]');
  await shot(page, 'devart4in2-07-shelf-tip');
  await page.mouse.move(2, 2); await shot(page, 'devart4in-04-shelf');
  await page.click('[data-testid=iso-menu-buy]'); await page.waitForSelector('[data-testid=trade-grid]');
  check('驗收6（in2）「跟掌櫃買」：開買賣頁（買賣視窗）', (await page.evaluate(() => window.SHL.state.overlay)) === 'trade');
  await page.keyboard.press('Escape'); await page.waitForSelector('[data-testid=trade-grid]', { state: 'detached' });
  if (!(await isoState(page)).roam) { await page.keyboard.press('Escape'); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]'); }
  // 其他家具：名稱、一句說明，沒有規則就沒有項目；有工作台的照原本的入口
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-barrel'); T.place(t.to[0], t.to[1]); }); await tap(page, 'f-barrel'); const bm = await menuOf(page);
  check('其他家具（水桶）：小窗只有名稱與一句說明', bm && bm.name === '水桶' && bm.desc.length > 0 && bm.items.length === 0, bm);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-forge'); T.place(t.to[0], t.to[1]); }); await tap(page, 'f-forge'); const fm0 = await menuOf(page);
  const fb0 = await page.evaluate(() => window.SHL_BP.entries(window.SHL.state, window.SHL.bld()).some((x) => x.id === 'bench:duan'));
  check('有工作台的家具（打鐵爐）：小窗有「用打鐵爐」＝首頁那張工作台卡（沒有那張卡就沒有）', fm0 && fm0.name === '打鐵爐' && fm0.items.join() === (fb0 ? 'use' : ''), { fm0, fb0 });
  await page.keyboard.press('Escape');
  // 驗收 5：走回門口：人回到街上、站在門外
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'out'); T.place(t.to[0], t.to[1] - 1.2); });
  const o0 = await page.evaluate(() => window.SHL.state.townTab); await page.keyboard.down('s'); await page.waitForFunction(() => !window.SHL.state.townTab, null, { timeout: 4000 }); await page.keyboard.up('s'); await waitIso(page);
  st = await isoState(page);
  check('驗收5 往南走回門口：回到街上、站在鐵鋪門外', o0 === 'hy_smith' && st.view === 'town' && Math.hypot(st.at[0] - 3.9, st.at[1] - 22.45) < 0.6, st.at);
  await shot(page, 'devart4-02-smith-door');
  // DEV-ART4-in2 鎮衙：走進去（跟另外五間一樣），委託榜、里正、家具
  const qOld = await page.evaluate(() => { const G = window.SHL, I = window.SHL_ISO, w = I.walkable; I.walkable = () => false; G.state.townTab = 'hy_board'; G._k.emit(); window.SHL_BP.go('quest'); const b = document.querySelector('[data-testid=bp-body]'), o = { sub: b.dataset.sub, html: b.innerHTML, bar: !!document.querySelector('[data-testid=bp-home]') }; window.SHL_BP.go(null); I.walkable = w; G.state.townTab = null; G._k.emit(); return o; });   // 改之前進鎮衙的那一頁（UI-D：沒掌櫃但還有行會／地方／官府卡＝先出小面板，所以照點委託榜那張卡開）
  await waitIso(page); await enter(page, 'hy_board'); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]', { timeout: 15000 }); st = await isoState(page);
  const yi = await page.evaluate(() => { const b = document.querySelector('.bpbody'), s = b.querySelector('[data-testid=isostage]'), r = s.getBoundingClientRect(), br = b.getBoundingClientRect(), A = window.SHL_ISO._t.AREA.huiyao; return { pin: s.querySelector('.isoin').src.split('/').pop(), cards: Array.from(b.querySelectorAll('.bpcard')).filter((e) => e.offsetParent).length, top: Math.round(r.top - br.top), h: Math.round(r.height), door: A.D.doors[A.blds.hy_board[0]] }; });
  check('驗收1（in2）進鎮衙：卡片沒開、室內佔滿場景區（鎮衙的室內圖）、主角在門內', st.inside === 'hy_board' && st.roam && !st.panel && yi.pin === 'huiyao_in_yamen_day.png' && yi.cards === 0 && yi.top === 0 && yi.h >= 470 && st.at[1] < yi.door[1] - 1 && Math.abs(st.at[0] - yi.door[0]) < 0.6 && st.vis > 0.9, Object.assign({ at: st.at }, yi));
  const yw = await page.evaluate(() => { const T = window.SHL_ISO._t, H = T.AREA.huiyao, A = T.room(H, 'yamen'), I = H.inside.hy_board, d = H.D.doors[H.blds.hy_board[0]], s = [d[0], d[1] - 1.5], L = T.ents(), to = (id) => L.find((e) => e.id === id).to;
    const ok = (p) => { const P = T.pathOf(A, s, p); return T.free(A, p[0], p[1]) && P.len > 0 && P.pts.every((q) => T.free(A, q[0], q[1])); };
    return { board: ok(to('f-board')), keeper: ok(I[1]), behind: [[23.5, 28.6], [21, 29], [25, 29]].some((p) => T.free(A, p[0], p[1])), furn: H.furn.hy_board.filter((f) => T.free(A, (f[2] + f[3]) / 2, (f[4] + f[5]) / 2)).map((f) => f[0]), wall: T.free(A, 19.8, 30.5) || T.free(A, 23.5, 27.6) }; });
  check('驗收1（in2）從門內走得到委託榜與里正旁邊；公案後面、家具、牆走不進去', yw.board && yw.keeper && !yw.behind && yw.furn.length === 0 && !yw.wall, yw);
  await shot(page, 'devart4in2-01-yamen-roam');
  const ym0 = await gp0y(page, 22.4, 31.2);
  check('驗收1（in2）鎮衙裡點空地：走過去', Math.hypot(ym0[0] - 22.4, ym0[1] - 31.2) < 0.3, ym0);
  await page.evaluate(() => { const T = window.SHL_ISO._t; T.place(22.0, 31.6); }); const yt0 = await page.evaluate(() => window.SHL.state.t); await page.keyboard.down('d'); await page.waitForTimeout(250); await page.keyboard.up('d'); await page.waitForTimeout(60);
  const ym1 = (await isoState(page)).at;
  check('驗收1（in2）鎮衙裡按 D：往畫面右走（不花時間）', ym1[0] - 22.0 > 0.2 && ym1[1] < 31.6 && (await page.evaluate(() => window.SHL.state.t)) === yt0, ym1);
  // 驗收 2：委託榜
  const qn = await page.evaluate(() => window.SHL.questsHere().length);
  await stand(page, 'f-board'); const bN = await names(page);
  check('驗收2（in2）委託榜：走近出名稱「委託榜 N 張」（N＝榜上張數）', bN[0] === '委託榜 ' + qn + ' 張', { bN, qn });
  await shot(page, 'devart4in2-02-yamen-board');
  await tap(page, 'f-board'); await page.waitForSelector('[data-testid=bp-body][data-sub=quest]');
  const qNew = await page.evaluate(() => { const b = document.querySelector('[data-testid=bp-body]'); return { sub: b.dataset.sub, html: b.innerHTML, bar: !!document.querySelector('[data-testid=bp-home]') }; });
  check('驗收2（in2）點委託榜：開的那一頁跟改之前進鎮衙看到的一樣', qNew.sub === 'quest' && qOld.sub === 'quest' && qNew.html === qOld.html && qNew.bar === qOld.bar, // UI-D：鎮衙首頁是小面板，兩邊的委託頁都有「‹ 首頁」
 { sub: [qOld.sub, qNew.sub], same: qNew.html === qOld.html });
  await shot(page, 'devart4in2-03-yamen-quest');
  await page.keyboard.press('Escape'); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]'); st = await isoState(page);
  const ym2 = await gp0y(page, 22.4, 31.2);
  check('驗收2（in2）Esc 關掉：回到屋裡（不出門）、還能走', st.roam && st.inside === 'hy_board' && Math.hypot(ym2[0] - 22.4, ym2[1] - 31.2) < 0.3, { at: ym2 });
  // 驗收 3：原本能辦的事、屋裡每個人與家具
  await stand(page, 'keeper'); const yN = await names(page), zhou = await page.evaluate(() => window.SHL_TOWNSFOLK.nameOf('np_zhou'));
  // UI-D：點里正＝圖示環（不再先跳小窗「店裡能辦的事／說話」）；原本首頁的卡在環的「服務」那一層（買賣在「交易」）
  await tap(page, 'keeper'); await page.waitForSelector('[data-testid=ring]', { timeout: 3000 }).catch(() => {}); const ykm = await menuOf(page), ykr = await page.evaluate(() => window.SHL_TALK.state());
  check('驗收3（in2）鎮衙裡的人＝建築的人（里正）：名稱、點他開圖示環', yN[0] === zhou && !ykm && ykr.open && ykr.who === 'np_zhou', { yN, zhou, ykm, ykr });
  if (ykr.open) await page.click('[data-testid=ring-svc]');   // 環沒開：下面這項照樣記 FAIL，改從 SHL_BP.go 走到委託榜，讓後面的驗收照跑
  const ycards = await page.evaluate(() => { const G = window.SHL, B = G.bld(); return { shown: Array.from(document.querySelectorAll('[data-testid=ring-l2] .rgb')).map((e) => e.dataset.testid).filter((t) => !/^ring-/.test(t)).join(), want: window.SHL_BP.cards(G.state, B).filter((c) => c.k !== 'shop' && c.k !== 'hear').map((c) => c.tid).slice(0, 5).join() }; });
  check('驗收3（in2）「服務」：首頁的卡一張不少（跟 SHL_BP.cards 一樣）', ycards.shown === ycards.want && /quest/.test(ycards.shown), ycards);
  await shot(page, 'devart4in2-04-yamen-panel');
  if (ykr.open) await page.click('[data-testid=ring-l2] [data-v="go:quest"]'); else await page.evaluate(() => window.SHL_BP.go('quest'));
  await page.waitForSelector('[data-testid=bp-body][data-sub=quest]');
  await page.keyboard.press('Escape'); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]');
  check('驗收3（in2）從首頁的卡開委託榜、Esc 回到屋裡（跟另外五間的子頁一樣）', (await page.evaluate(() => window.SHL.state.townTab)) === 'hy_board' && (await isoState(page)).roam);
  // 驗收 1：走回門口回到街上
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'out'); T.place(t.to[0], t.to[1] - 1.2); });
  await page.keyboard.down('s'); await page.waitForFunction(() => !window.SHL.state.townTab, null, { timeout: 4000 }); await page.keyboard.up('s'); await waitIso(page); st = await isoState(page);
  check('驗收1（in2）走回門口：回到街上、站在鎮衙門外', st.view === 'town' && Math.hypot(st.at[0] - yi.door[0], st.at[1] - yi.door[1]) < 0.8, { at: st.at, vis: st.vis });
  await shot(page, 'devart4-08-board');
  // 早市：清晨到上午廣場南側多肉攤、菜攤、魚攤和五個人；三攤都是能買賣、能偷的店
  await at(page, 7); await page.waitForFunction(() => { const r = document.querySelector('[data-testid=isostage]'); return r && r.classList.contains('mk') && /in_morning_dusk\.png$/.test(r.querySelector('.isomk').src); }, null, { timeout: 15000 }); st = await isoState(page);
  const mk = await page.evaluate(() => { const T = window.SHL_ISO._t, A = T.AREA.huiyao, r = document.querySelector('[data-testid=isostage]'); return { src: r.querySelector('.isomk').src.split('/').pop(), on: r.classList.contains('mk'), stall: T.free(A, 33.4, 31.6), front: Object.keys(A.stalls).every((b) => T.free(A, A.at[b][0], A.at[b][1])), seen: A.morning.figs.map((f) => T.place(f[0], f[1])) }; });
  check('清晨七點：早市擺出來（清晨用黃昏那一張）、多五個人', st.market === 5 && mk.on && st.figs >= 5, Object.assign({ figs: st.figs }, mk));
  check('攤子佔的格子走不過去、攤子前面走得到；五個人站的地方都看得到', !mk.stall && mk.front && mk.seen.every((v) => v > 0.5), mk);
  await page.evaluate(() => { const T = window.SHL_ISO._t; T.place(36.3, 33.4); }); await shot(page, 'devart4-09-morning');
  await use(page, 'hy_fish'); await page.waitForSelector('[data-testid=ring]');   // UI-D：有掌櫃的攤子首頁＝圖示環；入口照 SHL_BP.entries
  const fs1 = await page.evaluate(() => ({ tab: window.SHL.state.townTab, who: document.querySelector('[data-testid=ring-name]').textContent, cards: window.SHL_BP.entries(), stock: ['hy_butcher', 'hy_veg', 'hy_fish'].map((b) => (window.SHL.state.shops[b] || []).length) }));
  check('魚攤：進買賣面板，有「買賣」和「暗處」，三攤都有貨', fs1.tab === 'hy_fish' && /老何/.test(fs1.who) && fs1.cards.join() === 'shop,dark' && fs1.stock.every((n) => n > 0), fs1);
  await page.click('[data-testid=ring-svc]'); await page.click('[data-testid=bp-card-dark]'); await page.click('[data-testid=bp-body] button:has-text("偷東西")'); await page.waitForSelector('[data-testid=overlay-black] [data-a=black]');
  check('攤子上的貨偷得到（偷東西的視窗列出河魚）', /河魚/.test(await page.evaluate(() => document.querySelector('[data-testid=overlay-black]').textContent)));
  await page.click('[data-testid=overlay-black] [data-a=overlay]'); await shot(page, 'devart4-10-stall');
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = null; G._k.emit(); }); await waitIso(page); st = await isoState(page);
  check('出來站在魚攤前', Math.hypot(st.at[0] - 38.75, st.at[1] - 32.55) < 0.3 && st.vis > 0.9, { at: st.at, vis: st.vis });
  await at(page, 9); await page.waitForFunction(() => /in_morning_day\.png$/.test(document.querySelector('.isomk').src), null, { timeout: 15000 });
  await at(page, 10); await page.waitForFunction(() => { const s = window.SHL_ISO.state(); return s && !s.market && !document.querySelector('[data-testid=isostage]').classList.contains('mk'); });
  const off = await page.evaluate(() => { const T = window.SHL_ISO._t, r = document.querySelector('[data-testid=isostage]'); return { on: r.classList.contains('mk'), stall: T.free(T.AREA.huiyao, 33.4, 31.6), bld: !!document.querySelector('[data-testid=bld-hy_butcher]'), near: window.SHL_ISO.stalls(window.SHL.state).length }; });
  check('九點換白天那一張；十點收攤：攤子、人、可點的框都不在，格子又能走（街上多出來的只剩棚戶兩間）', !off.on && off.stall && !off.bld && off.near === 2, off);
  await page.evaluate(() => { const T = window.SHL_ISO._t, s = T.AREA.huiyao.spots.huiyao.stand; T.place(s[0], s[1]); });
  // 夜景
  await at(page, 22); await page.waitForFunction(() => { const s = window.SHL_ISO.state(); return s && s.phase === 'night'; }, null, { timeout: 15000 });
  check('夜裡換成夜景底圖', await page.evaluate(() => /huiyao_night\.png$/.test(document.querySelector('[data-testid=isostage] img').src)));
  await shot(page, 'devart4-03-town-night');
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = 'hy_inn'; G._k.emit(); }); await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 15000 });
  check('夜裡進客棧：室內用夜裡那一張', await page.evaluate(() => /huiyao_in_inn_night\.png$/.test(document.querySelector('.isoin').src)));
  await shot(page, 'devart4-07-inside-inn-night');
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = 'hy_board'; G._k.emit(); }); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]', { timeout: 15000 });
  check('夜裡進鎮衙（in2）：在屋裡自己走、室內用夜裡那一張', await page.evaluate(() => /huiyao_in_yamen_night\.png$/.test(document.querySelector('.isoin').src)));
  await shot(page, 'devart4in2-05-yamen-night');
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = null; G._k.emit(); }); await waitIso(page);
  await at(page, 10); await page.waitForFunction(() => window.SHL_ISO.state().phase === 'day');
  // 世界地圖只剩做好的地點
  const kn = await page.evaluate(() => { const G = window.SHL; return { huiyao: G.known('huiyao'), gd12: G.known('gd12'), gd11: G.known('gd11'), duyin: G.known('duyin'), chakou: G.known('chakou') }; });
  check('只認灰窯鎮（棚戶併進鎮上、不是另一個目的地；東口稅卡拿掉）', kn.huiyao && !kn.gd12 && !kn.gd11 && !kn.duyin && !kn.chakou, kn);
  await page.click('[data-testid=btn-leave]'); await page.waitForSelector('[data-testid=node-huiyao]');
  const nodes = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid^=node-]')).map((e) => e.getAttribute('data-testid').slice(5)));
  check('世界地圖上只有灰窯鎮一個點（棚戶是鎮裡的一塊，不另外畫）', nodes.join() === 'huiyao', nodes);
  await shot(page, 'devart4-04-worldmap');
  await page.evaluate(() => { const G = window.SHL; G.enterHere(); }); await waitIso(page);
  // 鎮內打通：棚戶是鎮上的一塊，不換地點
  const S0 = () => page.evaluate(() => { const S = window.SHL.state; return { loc: S.loc, scene: S.scene, tab: S.townTab, ov: S.overlay, t: S.t, home: S.siteHome && S.siteHome.home, wood: window.SHL.countItem('wood') }; });
  await stand(page, 'gd12');
  const tags = { spots: await page.evaluate(() => document.querySelectorAll('.plan [data-a=spot]').length), near: await page.evaluate(() => window.SHL_ISO._t.near().map((e) => e.id).sort().join()), names: await names(page) };
  check('鎮上沒有換地點的牌子；走到棚戶的空地：空地、小攤、通鋪三個都走得到，名稱出在最近的空地', tags.spots === 0 && tags.near === 'gd12,gd12_0,gd12_1' && tags.names.join() === '窯工棚戶', tags);
  await page.keyboard.press('e'); await page.waitForSelector('[data-testid=iso-camp]');
  st = await isoState(page); let g0 = await S0();
  const menu = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=iso-camp] button')).map((e) => e.getAttribute('data-testid').slice(9) + (e.classList.contains('off') ? '-' : '')));
  check('棚戶的空地：按 E 開小選單（開著時名稱收起來），人還在灰窯鎮', (await names(page)).length === 0 && menu.join() === 'lightFire,cook-,campSleep,wood,look,track' && g0.loc === 'huiyao' && g0.scene === 'town' && Math.hypot(st.at[0] - 8.7, st.at[1] - 13.3) < 0.3, { menu, at: st.at, loc: g0.loc });
  await shot(page, 'devart4-05-shacks');
  await page.click('[data-testid=iso-camp-wood]'); let g1 = await S0();
  check('撿柴：照棚戶原本的規則花一小時、拿到柴，做完人還在鎮上', g1.t === g0.t + 60 && g1.wood > g0.wood && g1.loc === 'huiyao' && g1.scene === 'town' && !g1.home && !(await page.$('[data-testid=iso-camp]')), g1);
  await use(page, 'gd12_0'); await page.waitForSelector('[data-testid=bp-body], [data-testid=ring]'); g1 = await S0();
  check('棚戶小攤：直接開它的面板（借棚戶的情境，沒有趕路）', g1.tab === 'gd12_0' && g1.home === 'huiyao' && g1.t === g0.t + 60, g1);
  await page.click('[data-testid=ring-trade], .bpcard[data-a=trade], .bpsm[data-a=trade]'); await page.waitForSelector('[data-testid=trade-grid]');   // UI-D：有掌櫃＝環上的「交易」
  check('棚戶小攤用新的買賣視窗', (await S0()).ov === 'trade');
  await shot(page, 'devart4-11-trade');
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await waitIso(page);
  g1 = await S0(); st = await isoState(page);
  check('關掉面板：回到鎮上，站在棚戶的空地上', g1.loc === 'huiyao' && g1.scene === 'town' && !g1.tab && !g1.home && Math.hypot(st.at[0] - 8.4, st.at[1] - 13.3) < 0.3 && st.vis > 0.9, { g1, at: st.at, vis: st.vis });
  // 鎮上的店也用新的買賣視窗（先跟掌櫃說話打開面板）
  await enter(page, 'hy_market'); await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 15000 }); await openPanel(page);
  await page.click('[data-testid=ring-trade]'); await page.waitForSelector('[data-testid=trade-grid]');   // UI-D：買賣卡改成環上的「交易」
  check('天星分號：「交易」開新的買賣視窗', (await S0()).ov === 'trade' && (await page.$$('[data-testid^=trade-good-]')).length > 5);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await waitIso(page);   // 買賣視窗 → 圖示環 → 屋裡 → 街上
  // 不演（fx=0）時點空地：直接站過去
  await page.evaluate(() => window.SHL_ISO._t.place(34, 26));
  const gp = async (dx, dy) => { const s = await isoState(page), b = await page.locator('[data-testid=isostage]').boundingBox(), k = b.width / 796; await page.mouse.click(b.x + (s.pc.x + s.pc.w / 2 + dx) * k, b.y + (s.pc.y + s.pc.h + dy) * k); };
  await gp(96, 0); st = await isoState(page);
  check('不演時點空地：直接站到那一點（往畫面右邊 96 px＝東 1.5 格、北 1.5 格）', Math.hypot(st.at[0] - 35.5, st.at[1] - 24.5) < 0.3, st.at);
  // 有名字的人（晚上七點老礦工在街上）：隔得遠點他＝走到他那裡、在他旁邊彈小窗（SHL_PPL.acts）；點「閒談」＝原本的閒談
  await at(page, 19); await page.waitForSelector('.plan [data-testid=npc-np_miner]');
  const np = await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'np_miner'); T.place(t.to[0] + 3, t.to[1] + 0.5); return t.to; });
  // DEV-FOLK：人的小窗＝他的對話面板（街上、斜視角同一個）：隔得遠點他＝走到他那裡、開面板（原本點他那一下：打招呼）
  // UI-D：點人＝圖示環（對話｜交易｜查看‖下手），對話面板拆掉；原本的「閒談」在「對話」→「閒聊」
  const dlg = () => page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'); return d && { who: d.getAttribute('data-who'), items: Array.from(d.querySelectorAll('[data-testid=ring-l1] .rgb')).map((e) => e.getAttribute('data-testid')), menu: !!document.querySelector('[data-testid=iso-menu]') }; });
  await page.click('[data-testid=npc-np_miner]'); await page.waitForTimeout(100); const n1 = await page.evaluate(() => ({ street: window.SHL.state.street || null, at: window.SHL_ISO.state().at })), nm = await dlg(), npp = await ppl(page, 'np_miner', { where: 'street' });
  check('隔得遠點老礦工：人走到他那裡，開他的圖示環（UI-D），有「對話」（SHL_PPL.acts 有閒談）', n1.street === 'np_miner' && Math.hypot(n1.at[0] - np[0], n1.at[1] - np[1]) < 1.6 && nm && nm.who === 'np_miner' && !nm.menu && nm.items[0] === 'ring-talk' && npp.includes('btn-talk'), { n1, nm, npp });
  await shot(page, 'devart4in-05-npc-menu');
  await page.keyboard.press('Escape'); await page.evaluate(() => { const G = window.SHL; G.state.street = null; G._k.emit(); }); await page.waitForTimeout(80); await page.keyboard.press('e'); await page.waitForTimeout(100); const nm2 = await dlg();
  check('在旁邊按 E：開最近的那一個（老礦工）的圖示環', nm2 && nm2.who === 'np_miner', nm2);
  const t19 = await page.evaluate(() => window.SHL.state.t); await page.click('[data-testid=ring-talk]'); await page.click('[data-testid=ring-chat]'); const n2 = await page.evaluate(() => ({ street: window.SHL.state.street, say: window.SHL.state.say && window.SHL.state.say.npc, t: window.SHL.state.t, bub: !!document.querySelector('[data-testid=bubble-npc]') }));
  check('點「對話」→「閒聊」：照原本搭上話（環開著、他回了話，泡泡顯示）', n2.street === 'np_miner' && n2.say === 'np_miner' && n2.bub, Object.assign({ t19 }, n2));
  await page.evaluate(() => { const G = window.SHL; G.state.street = null; G._k.emit(); }); await at(page, 11);
  await enter(page, 'gate'); const gt = await page.evaluate(() => window.SHL.state.scene);
  check('走到鎮口按提示：出鎮看地圖', gt === 'map', gt);
  await page.evaluate(() => { const G = window.SHL; G.enterHere(); }); await waitIso(page);
  // 走到門口就直接進去（不用按 E）：從鐵鋪門口東南邊按 W 走過去
  const key = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(120); };
  const tabOf = () => page.evaluate(() => window.SHL.state.townTab || null), outOf = async () => { await page.evaluate(() => { const G = window.SHL; G.state.townTab = null; G._k.emit(); }); await waitIso(page); };
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'hy_smith'); T.place(t.to[0] + 0.7, t.to[1] + 0.7); });
  const d0 = await tabOf(); await key('w', 500); const d1 = await tabOf();
  check('走到鐵鋪門口：直接進去（還沒走到不會進）', !d0 && d1 === 'hy_smith', { d0, d1 });
  await outOf(); await page.waitForTimeout(300); const d2 = await tabOf();
  check('出來站在門口：不會馬上又進去', !d2, { d2, at: (await isoState(page)).at });
  await key('s', 300); const d4 = await tabOf(); await key('w', 700); const d5 = await tabOf();
  check('走開再走回門口：又進去', !d4 && d5 === 'hy_smith', { d4, d5 });
  await outOf();
  await at(page, 8); await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'hy_fish'); T.place(t.to[0] + 0.3, t.to[1] + 0.3); });
  await key('w', 300); const d6 = await tabOf();
  check('攤子（沒有門）：走過去不會自己開；描邊＋名稱，要點它或按 E', !d6 && (await names(page)).join() === '魚攤', d6);
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'hy_board'); T.place(t.to[0], t.to[1] + 1.2); });
  await key('w', 700); const d6b = await tabOf();
  check('鎮衙（in2）：有門了，走到門口就直接進去', d6b === 'hy_board', d6b);
  await outOf(); await at(page, 11);
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'gate'); T.place(t.to[0] - 0.6, t.to[1] - 0.6); });
  await key('s', 500); const d7 = await page.evaluate(() => window.SHL.state.scene);
  check('走出鎮口：直接到世界地圖', d7 === 'map', d7);
  await page.evaluate(() => { const G = window.SHL; G.enterHere(); }); await waitIso(page);
  // 人已經在棚戶裡的舊存檔：照原本那一套（棚戶畫面、認得棚戶、回得了鎮上）
  const old = await page.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'gd12'; S.scene = 'wild'; G._k.emit(); const s = window.SHL_ISO.state(); return { here: s && s.here, view: s && s.view, at: s && s.at, known: G.known('gd12'), back: !!document.querySelector('[data-testid=spot-huiyao]') }; });
  check('舊存檔人在棚戶：照舊是棚戶的畫面、站在北坡，回鎮上的牌子還在', old.here === 'gd12' && old.view === 'wild' && Math.hypot(old.at[0] - 8.7, old.at[1] - 13.3) < 0.6 && old.known && old.back, old);
  // 人不在做好的區裡：不限制（舊存檔、被押去別處不會卡住）
  const out = await page.evaluate(() => { const G = window.SHL, S = G.state; S.loc = 'duyin'; S.townTab = null; G.enterHere(); return { only: window.SHL_ISO.only(), chakou: G.known('chakou'), stage: !!document.querySelector('[data-testid=isostage]') }; });
  check('人在渡陰關：世界地圖不限制、畫面照原本那一套', !out.only && out.chakou && !out.stage, out);
  await page.close();

  // ---- 3. 不帶 fx=0：走到門口再進屋 ----
  page = await newPage();
  await page.goto(base + ''); await waitIso(page);
  await stand(page, 'hy_fish', 1); await tap(page, 'hy_fish');   // 站在魚攤旁邊一格（DEV-ART4-in2：委託板搬進鎮衙，改用攤子驗）
  const w0 = await page.evaluate(() => ({ walking: window.SHL_ISO.walking(), tab: window.SHL.state.townTab }));
  await page.waitForFunction(() => window.SHL.state.townTab === 'hy_fish', null, { timeout: 8000 });
  check('在魚攤旁邊一格點它：主角先走到攤前，走到才開', w0.walking && !w0.tab, w0);
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = null; G._k.emit(); }); await waitIso(page);
  await stand(page, 'hy_inn'); await page.waitForSelector('.bpbody [data-testid=isostage]', { timeout: 10000 });   // 站到門口就自己進去
  const i0 = (await isoState(page)).at, idr = await page.evaluate(() => { const A = window.SHL_ISO._t.AREA.huiyao; return A.D.doors[A.blds.hy_inn[0]][1]; });
  await page.waitForFunction((r0) => { const s = window.SHL_ISO.state(); return s && s.roam && s.at[1] < r0 - 1.2; }, idr, { timeout: 5000 }); await page.waitForTimeout(300);   // 從門口算（i0 可能已經是走到一半的位置）
  const i1 = (await isoState(page)).at;
  check('客棧：從門口走進門內（不擋操作）', i0[1] >= i1[1] && i1[1] < idr - 1.2 && !(await page.evaluate(() => window.SHL_ISO.walking())), { i0, i1 });
  // 自己走：WASD／方向鍵、點空地
  const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(80); return (await isoState(page)).at; };
  const inPos = await hold('d', 300);
  const inWall = []; for (const k of ['w', 'a', 'd', 'w']) inWall.push(await hold(k, 1500));
  const inOk = await page.evaluate((L) => { const T = window.SHL_ISO._t, A = T.room(T.AREA.huiyao, 'inn'); return L.every((p) => T.free(A, p[0], p[1])) && L.every((p) => p[1] > 17.5); }, inWall);   // 櫃台後面（掌櫃那一條，r < 17.5）走不進去
  check('驗收1 在客棧裡按 D：往畫面右走；一直走撞牆、家具就停或沿著滑，到不了櫃台後面', inPos[0] - i1[0] > 0.3 && inOk, { i1, inPos, inWall });
  await shot(page, 'devart4in-06-inn-roam');
  // 驗收 5（演的時候）：走回門口出去
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'out'); T.place(t.to[0], t.to[1] - 1.2); });
  await page.keyboard.down('s'); await page.waitForFunction(() => !window.SHL.state.townTab, null, { timeout: 4000 }); await page.keyboard.up('s'); await waitIso(page);
  const io = await isoState(page), idoor = await page.evaluate(() => { const A = window.SHL_ISO._t.AREA.huiyao; return A.D.doors[A.blds.hy_inn[0]]; });
  check('客棧裡往南走回門口：回到街上、站在門外', io.view === 'town' && Math.hypot(io.at[0] - idoor[0], io.at[1] - idoor[1]) < 0.8, { at: io.at, idoor });
  await page.evaluate(() => window.SHL_ISO._t.place(30, 25.2));
  const t0 = await page.evaluate(() => window.SHL.state.t), p0 = [30, 25.2], pd = await hold('d', 500), pw = await hold('w', 500), pa = await hold('ArrowLeft', 500), ps = await hold('ArrowDown', 500);
  const mv = (a, b) => [+(b[0] - a[0]).toFixed(2), +(b[1] - a[1]).toFixed(2)], m = [mv(p0, pd), mv(pd, pw), mv(pw, pa), mv(pa, ps)];
  check('D 往畫面右（東北）、W 往上（西北）、← 往左（西南）、↓ 往下（東南）；不花時間', m[0][0] > 0.8 && m[0][1] < -0.8 && m[1][0] < -0.8 && m[1][1] < -0.8 && m[2][0] < -0.8 && m[2][1] > 0.8 && m[3][0] > 0.8 && m[3][1] > 0.8 && (await page.evaluate(() => window.SHL.state.t)) === t0, m);
  const wall = await hold('w', 5000), okw = await page.evaluate((p) => { const T = window.SHL_ISO._t; return T.free(T.AREA.huiyao, p[0], p[1]); }, wall), wall2 = await hold('w', 300);
  check('一直往上走：被北坡的擋土牆擋住（不會穿過去），沿著牆往西滑，人還在可走格上', okw && wall[1] > 14.4 && wall[1] < 14.7 && Math.abs(wall2[1] - wall[1]) < 0.08 && wall2[0] < wall[0], { wall, wall2 });
  await page.evaluate(() => window.SHL_ISO._t.place(34, 26));
  const sg = await isoState(page), bb = await page.locator('[data-testid=isostage]').boundingBox(), kk = bb.width / 796;
  await page.mouse.click(bb.x + (sg.pc.x + sg.pc.w / 2 + 128) * kk, bb.y + (sg.pc.y + sg.pc.h) * kk);
  const mid = await page.evaluate(() => new Promise((res) => setTimeout(() => res(window.SHL_ISO.state().at), 150)));
  await page.waitForFunction(() => { const s = window.SHL_ISO.state(); return s && Math.hypot(s.at[0] - 36, s.at[1] - 24) < 0.2; }, null, { timeout: 5000 });
  check('點空地：一步一步走過去（不是瞬間到）、沒有擋操作的遮罩', mid[0] > 34.05 && mid[0] < 35.8 && !(await page.$('[data-testid=local-veil]')), mid);
  await page.close();

  // ---- DEV-ART4-in：室內的可走格（驗收 2）、偷（驗收 4）、路人與早市的人（驗收 7、8）、登記清單逐一指得到（新增）、版面（驗收 10） ----
  page = await newPage();
  await page.goto(base + '&fx=0&walk=0'); await waitIso(page);
  // 驗收 2：五間有室內圖的建築（鎮衙沒有室內圖）：門內走得到櫃台前、掌櫃站的地方（櫃台後面）走不進去、家具佔的格子走不進去
  const rooms = await page.evaluate(() => {
    const T = window.SHL_ISO._t, H = T.AREA.huiyao, o = {};
    Object.keys(H.inside).forEach((b) => {
      const I = H.inside[b], A = T.room(H, I[0]), d = H.D.doors[H.blds[b][0]], s = d[1] > H.blds[b][4] ? [d[0], d[1] - 1.5] : [d[0] - 1.3, d[1]], P = T.pathOf(A, s, I[1]);
      o[b] = { room: I[0], has: !!A.D.walk, door: T.free(A, s[0], s[1]), front: T.free(A, I[1][0], I[1][1]), path: P.len > 0 && P.pts.every((q) => T.free(A, q[0], q[1])), keeper: !T.free(A, I[2][0], I[2][1]),
        furn: (H.furn[b] || []).filter((f) => T.free(A, (f[2] + f[3]) / 2, (f[4] + f[5]) / 2)).map((f) => f[0]) };
    });
    return o;
  });
  const rb2 = Object.keys(rooms).filter((b) => { const x = rooms[b]; return !(x.has && x.door && x.front && x.path && x.keeper && x.furn.length === 0); });
  check('驗收2 六間有室內圖的建築（in2：含鎮衙）：門內走得到櫃台前，櫃台後面、家具走不進去', Object.keys(rooms).length === 6 && rb2.length === 0, rb2.length ? rb2.map((b) => [b, rooms[b]]) : Object.keys(rooms).join());
  // 驗收 4：偷＝現有的偷竊流程：從貨架偷、從原本的入口（跟掌櫃說話打開面板、暗處、「偷東西」）偷，同一個種子結果一樣；不能偷的店的架子沒有「偷」
  const snap = (p) => p.evaluate(() => { const S = window.SHL.state; return JSON.stringify({ t: S.t, silver: S.silver, pack: S.pack, shop: S.shops.hy_smith, black: S.black, law: S.law, log: S.log.slice(-3).map((l) => l.text), rng: S.rng }); });
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = 'hy_smith'; G._k.emit(); }); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]', { timeout: 15000 });
  const p2 = await newPage(); await p2.goto(base + '&fx=0&walk=0'); await waitIso(p2);
  await p2.evaluate(() => { const G = window.SHL; G.state.townTab = 'hy_smith'; G._k.emit(); }); await p2.waitForSelector('.bpbody.isoroam [data-testid=isostage]', { timeout: 15000 });
  const same0 = (await snap(page)) === (await snap(p2));
  await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-shelf'); T.place(t.to[0], t.to[1]); }); await tap(page, 'f-shelf'); await page.click('[data-testid=iso-menu-mode]');   // UI-D：切「下手」才能挑
  const si = await page.evaluate(() => { const b = document.querySelector('[data-testid=iso-menu-grid] .icell:not(.dis)'); return b ? +b.getAttribute('data-testid').slice(10) : -1; });
  const sItem = await page.evaluate((i) => { const it = window.SHL.shopRows()[i].it; return { k: it.k, eq: it.k === 'eq' ? it.eq.name : null }; }, si);
  const sTip = await hover(page, '[data-testid=iso-menu-c' + si + ']');
  await page.click('[data-testid=iso-menu-c' + si + ']'); await page.click('[data-testid=confirm-ok]'); await page.waitForTimeout(200);   // UI-D：先出確認條
  await openPanel(p2); await p2.click('[data-testid=ring-svc]'); await p2.click('[data-testid=bp-card-dark]'); await p2.click('[data-testid=bp-body] button:has-text("偷東西")'); await p2.waitForSelector('[data-testid=black-steal-' + si + ']'); await p2.click('[data-testid=black-steal-' + si + ']'); await p2.click('[data-testid=confirm-ok]'); await p2.waitForTimeout(200);   // UI-D：暗處在掌櫃圖示環的「服務」裡
  const sa = await snap(page), sb = await snap(p2), sj = JSON.parse(sa);
  check('驗收5（in2）點格子偷、從原本的入口偷：同一個種子同一個結果（花的時間、得手與否、被看見的後果、存檔狀態）', same0 && si >= 0 && sa === sb && sj.log.length > 0, { si, same0, log: sj.log, eq: sa === sb });
  // 偷完小窗留著、格子跟著更新；偷到手的那一樣在行囊裡的說明跟貨架上那一格一樣
  const after = await page.evaluate((x) => { const g = document.querySelector('[data-testid=iso-menu-grid]'), R = window.SHL.shopRows(), S = window.SHL.state, pi = S.pack.findIndex((it) => it && it.k === x.k && (!x.eq || it.eq.name === x.eq) && (it.mark || (it.eq && it.eq.mark))); return { menu: !!g && document.querySelector('[data-testid=iso-menu]').getAttribute('data-for') === 'f-shelf', n: g ? g.children.length : -1, rows: R.length, pi, free: !S.event && !S.combat && !S.overlay }; }, sItem);
  check('驗收5（in2）偷完：小窗留著，格子跟著貨架更新（被盤查、開了事件就不留）', after.free ? after.menu && after.n === after.rows : !after.menu, after);
  if (after.pi >= 0) { const pTip = await hover(page, '[data-testid=pack-' + after.pi + ']'); check('驗收4（in2）貨架那一格的說明跟偷到行囊裡的同一樣東西一致（名稱、素質那幾行）', sTip && pTip && sTip.name === pTip.name && JSON.stringify(sTip.lines.filter((l) => !/^數量/.test(l))) === JSON.stringify(pTip.lines.filter((l) => !/^數量/.test(l))), { sTip, pTip }); }
  else check('驗收4（in2）這一下沒偷到手，說明一致那一項跳過（同一個種子會一直是這樣）', false, sItem);
  await page.mouse.move(2, 2);
  await shot(page, 'devart4in-07-steal');
  await p2.close();
  await page.evaluate(() => { const G = window.SHL, S = G.state; S.overlay = null; S.event = null; S.combat = null; S.townTab = 'hy_inn'; G._k.emit(); }); await page.waitForSelector('.bpbody.isoroam [data-testid=isostage]', { timeout: 15000 });
  const innShelf = await page.evaluate(() => (window.SHL_ISO._t.ents().find((e) => e.id === 'f-shelf') || {}).kind);
  if (innShelf === 'shelf') { await page.evaluate(() => { const T = window.SHL_ISO._t, t = T.near(true).find((x) => x.id === 'f-shelf'); T.place(t.to[0], t.to[1]); }); await tap(page, 'f-shelf'); }
  const im = await menuOf(page), icells = await page.evaluate(() => Array.from(document.querySelectorAll('[data-testid=iso-menu-grid] .icell')).map((c) => c.classList.contains('dis')));
  const it0 = await page.evaluate(() => window.SHL.state.t); if (icells.length) await page.click('[data-testid=iso-menu-c0]'); const it1 = await page.evaluate(() => window.SHL.state.t), icf = !!(await page.$('[data-testid=confirm-bar]'));
  // UI-D：貨架預設「看」（格子不變暗）；不能偷的店「下手」那一項停用，點格子沒反應（不出確認條）
  check('不能偷的店（客棧）：「下手」停用，點格子沒反應', innShelf !== 'shelf' || (icells.length > 0 && im.off.includes('mode') && !icf && it0 === it1), { innShelf, im, icells, icf });
  await page.keyboard.press('Escape');
  // 新增：屋裡每一個人、每一件登記的家具都指得到、有名稱（五間逐一）
  const miss = [];
  for (const b of ['hy_smith', 'hy_inn', 'hy_apoth', 'hy_leather', 'hy_market', 'hy_board']) {
    await page.evaluate((b) => { const G = window.SHL; G.state.townTab = b; G._k.emit(); }, b); await page.waitForFunction((b) => { const s = window.SHL_ISO.state(); return s && s.inside === b && s.roam; }, b, { timeout: 15000 });
    await page.evaluate(() => { const T = window.SHL_ISO._t, A = T.AREA.huiyao; T.place(...A.D.doors[A.blds[window.SHL.state.townTab][0]].map((v, i) => v - (i ? 1.5 : 0))); });
    const L = await page.evaluate(() => window.SHL_ISO._t.ents().filter((e) => !e.door));
    const want = await page.evaluate((b) => 1 + window.SHL_ISO._t.AREA.huiyao.furn[b].length, b);
    if (L.length !== want) miss.push(b + ' 登記 ' + L.length + '／應有 ' + want);
    for (const e of L) {
      const q = await pt(page, e.id); await page.mouse.move(q[0], q[1]);
      const nm = await page.evaluate((id) => { const s = document.querySelector('.isoname[data-v="' + id + '"]'); return s ? s.textContent : null; }, e.id);
      if (!nm || nm !== e.name) miss.push(b + ' ' + e.id + ' ' + e.name + ' → ' + nm);
    }
    if (b === 'hy_apoth') await shot(page, 'devart4in-08-apoth-hover');
    if (b === 'hy_board') await shot(page, 'devart4in2-06-yamen-hover');
  }
  check('新增 屋裡：掌櫃與每一件登記的家具都指得到、有名稱（六間，in2 含鎮衙）', miss.length === 0, miss);
  await page.evaluate(() => { const G = window.SHL; G.state.townTab = null; G._k.emit(); }); await waitIso(page);
  await page.close();

  // 路人、巡邏兵、孩子、早市的人（帶路人；清晨八點早市還在）
  page = await newPage();
  await page.goto(base + '&fx=0'); await waitIso(page);
  await page.waitForFunction(() => window.SHL_ISO._t.ents().some((e) => e.kind === 'walker' && !/^mk/.test(e.id)), null, { timeout: 8000 });
  const kinds = await page.evaluate(() => { const o = {}; window.SHL_ISO._t.ents().forEach((e) => { o[e.kind] = (o[e.kind] || 0) + 1; }); return o; });
  // 新增：街上每一個人、每一件能互動的東西都指得到、有名稱
  const tm = [];
  for (const e of await page.evaluate(() => window.SHL_ISO._t.ents().filter((e) => !e.door))) {
    let nm = null;   // 先走到它旁邊（在畫面裡）；指它身上幾個點（前面站著人的攤子指人以外的地方；人會走：指不到再指一次）
    for (const [u, v] of [[0.5, 0.55], [0.5, 0.3], [0.3, 0.45], [0.7, 0.45], [0.5, 0.8], [0.5, 0.55]]) {
      await page.evaluate((id) => { const T = window.SHL_ISO._t, x = T.ents().find((y) => y.id === id); if (x) T.place(x.to[0] + 0.8, x.to[1] + 0.8); }, e.id);
      const q = await pt(page, e.id, u, v); if (!q) break; await page.mouse.move(q[0], q[1]); nm = await page.evaluate((id) => { const s = document.querySelector('.isoname[data-v="' + id + '"]'); return s ? s.textContent : null; }, e.id); if (nm === e.name) break;
    }
    if (!e.name || nm !== e.name) tm.push(e.id + ' ' + e.kind + ' ' + e.name + ' → ' + nm);
  }
  check('新增 街上：每一個人（有名字的、路人、巡邏兵、孩子、早市的人）與每一件能互動的東西都指得到、有名稱', tm.length === 0 && kinds.walker > 0 && kinds.patrol > 0 && kinds.npc > 0 && kinds.obj > 0, { tm, kinds });
  await shot(page, 'devart4in-09-hover-walker');
  // 驗收 7、8（DEV-FOLK 改）：路人、巡邏兵、孩子、早市的人都是有名字的人：點他＝開他的對話面板（姓名與身分、背包、搭話）；不再彈另一個小選單
  // UI-D：點人＝圖示環；名字在 ring-name，「下手」→「偷」那一層才是他身上的格子（bag＝有下手、steal＝偷那一項沒停用）
  const pnl = () => page.evaluate(() => { const d = document.querySelector('[data-testid=ring]'), TK = window.SHL_TALK; if (!d) return null; const o = { who: d.getAttribute('data-who'), name: (d.querySelector('[data-testid=ring-name]') || {}).textContent || '', bag: !!d.querySelector('[data-testid=ring-hand]'), steal: 0, talk: !!d.querySelector('[data-testid=ring-talk]'), menu: !!document.querySelector('[data-testid=iso-menu]') };
    if (o.bag) { TK.act('lv:hand'); const s = document.querySelector('[data-testid=ring-steal]'); o.steal = s && !s.classList.contains('off') ? 1 : 0; TK.act('back'); } return o; });
  const shut = () => page.evaluate(() => { const G = window.SHL; G.state.street = null; G.state.say = null; G._k.emit(); });
  const openOf = async (kind) => { await page.keyboard.press('Escape'); await shut(); await page.waitForTimeout(60); const id = await page.evaluate((kind) => { const T = window.SHL_ISO._t, e = T.ents().find((x) => x.kind === kind && !/^mk/.test(x.id)); if (e) T.place(e.to[0] + 0.8, e.to[1] + 0.8); return e && e.id; }, kind); if (!id) return null; await tap(page, id); await page.waitForTimeout(80); return Object.assign({ id, want: await page.evaluate((id) => window.SHL_TOWNSFOLK.nameOf(id), id) }, await pnl()); };
  const wm = await openOf('walker');
  check('驗收7 點路人：開他的圖示環（姓名與身分、下手→偷、對話），不另彈小選單', wm && wm.who === wm.id && wm.name === wm.want && wm.bag && wm.steal > 0 && wm.talk && !wm.menu, wm);
  await shot(page, 'devart4in-10-walker-menu');
  await page.click('[data-testid=ring-hand]'); await page.click('[data-testid=ring-steal]');
  const wt = await hover(page, '[data-testid=ring-bag] .icell[data-testid^=bag-]');
  // UI-D：偷的格子 hover 只寫東西本身（d6），不再加偷的提示
  check('驗收7、9（in2）斜視角的圖示環：「偷」那一層的格子滑鼠移上去出說明框，不出 1280×720', wt && wt.id === 'tipc' && wt.name && wt.inView, wt);
  await shot(page, 'devart4in2-09-iso-bag-tip'); await page.mouse.move(2, 2);
  const pk0 = await page.evaluate(() => window.SHL.state.t); await page.click('[data-testid=ring-bag] [data-testid^=bag-][data-a=black]'); await page.click('[data-testid=confirm-ok]'); await page.waitForTimeout(150);   // UI-D：先出確認條
  const pk1 = await page.evaluate(() => { const s = document.querySelector('[data-testid=ring-steal]'), w = window.SHL.state.street; return { t: window.SHL.state.t, log: window.SHL.state.log.slice(-2).map((l) => l.text), off: !w || !s || s.classList.contains('off') }; });   // UI-D：今天對他下過手＝「偷」那一項停用
  check('偷：照現有規則（花半個時辰、有結果）；今天對他下過手，他其餘的格子變暗', pk1.t === pk0 + 30 && pk1.off, { pk0, pk1 });
  const pm = await openOf('patrol');
  check('巡邏兵：開他的面板，寫「巡邏兵　姓名」', pm && pm.who === pm.id && /^巡邏兵　/.test(pm.name) && pm.name === pm.want && pm.bag && !pm.menu, pm);
  const km2 = await openOf('kid');
  if (km2) check('孩子：開他的圖示環（照原本孩子的對話）；沒有「下手」、沒有「偷」', km2.who === (await page.evaluate(() => window.SHL_CHILD.NPC)) && km2.talk && !km2.bag && km2.steal === 0 && !km2.menu, km2);   // UI-D：孩子的環沒有下手
  else check('孩子：今天街上沒有可點的孩子（世界擲骰），這一項跳過', true, kinds);
  await page.keyboard.press('Escape'); await shut();
  await stand(page, 'np_hy_fish'); await tap(page, 'np_hy_fish'); await page.waitForTimeout(80); const fm = await pnl(), fp = await ppl(page, 'np_hy_fish', { where: 'street' });
  check('驗收8 早市的魚販：開他的圖示環（有對話、下手）', fm && fm.who === 'np_hy_fish' && fm.talk && fm.bag && !fm.menu && fp.includes('btn-talk'), { fm, fp });
  await shot(page, 'devart4in-11-market-menu');
  const ft0 = await page.evaluate(() => window.SHL.state.t); await page.click('[data-testid=ring-talk]'); await page.click('[data-testid=ring-chat]'); const fs2 = await page.evaluate(() => ({ t: window.SHL.state.t, say: window.SHL.state.say, shown: Array.from(document.querySelectorAll('[data-testid=bubble-npc] span')).map((e) => e.textContent).join('') }));
  // UI-D：回話出在泡泡（一行 ≤14 字、一頁 2 行），對照原句的開頭
  check('早市的魚販：點「閒聊」＝原本的閒談（他回一句，泡泡顯示；不花時間）', fs2.say && fs2.say.npc === 'np_hy_fish' && fs2.shown.length > 0 && fs2.say.text.replace(/／/g, '').startsWith(fs2.shown) && fs2.t === ft0, fs2);
  await shut();
  const mkc = await page.evaluate(() => { const M = window.SHL_TOWNSFOLK.market(5), L = window.SHL_ISO._t.ents(); return M.find((k) => L.some((e) => e.id === k)) || null; });   // DEV-FOLK：早市的客人是居民（鍵＝p＋編號）
  if (mkc) { await stand(page, mkc); await tap(page, mkc); await page.waitForTimeout(80); } const cm = await pnl(), cw = await page.evaluate(() => window.SHL.state.street);
  check('早市的客人：是有名字的居民，開他的圖示環', !!mkc && cm && cm.who === mkc && /^p\d+$/.test(cm.who || '') && cm.who === cw && cm.talk && !cm.menu, cm);
  // 驗收 10：1280×720 不出框：小窗、名稱都在場景裡，整頁沒有捲軸
  const lay = await page.evaluate(() => { const s = document.querySelector('[data-testid=isostage]').getBoundingClientRect(), L = Array.from(document.querySelectorAll('.isomenu, .isoname')).map((e) => e.getBoundingClientRect()); return { n: L.length, out: L.filter((r) => r.left < s.left - 1 || r.right > s.right + 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1).length, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight }; });
  check('驗收10 1280×720：小窗、名稱不出場景，整頁不出框', lay.n > 0 && lay.out === 0 && lay.sw <= 1280 && lay.sh <= 720, lay);
  await page.close();

  // ---- 4. 圖載不到：不退回平面圖，街上只留空白底（地名列、離開鈕照樣在） ----
  page = await newPage();
  await page.route('**/img/iso/**', (r) => r.abort());
  await page.goto(base + '&fx=0'); await page.waitForSelector('[data-testid=town]'); await page.waitForTimeout(1500);
  const fb = await page.evaluate(() => { const t = document.querySelector('[data-testid=town]'), bg = getComputedStyle(t).backgroundImage, vis = (sel) => Array.from(t.querySelectorAll(sel)).filter((e) => getComputedStyle(e).visibility === 'visible' && e.getClientRects().length).length;
    return { on: window.SHL_ISO.on(), stage: !!document.querySelector('[data-testid=isostage]'), wait: t.classList.contains('isowait'), cls: t.className, bg: bg.slice(0, 40), blds: vis('.bld'), figs: vis('.fig'), name: vis('.pnamew'), leave: vis('[data-testid=btn-leave]') }; });
  check('圖載不到：街上只留空白底（沒有平面圖、建築框、人），地名列與離開鈕在', fb.on && !fb.stage && fb.wait && !/sc-plan/.test(fb.cls) && !/data:image/.test(fb.bg) && fb.blds === 0 && fb.figs === 0 && fb.name === 1 && fb.leave === 1, fb);
  await page.click('[data-testid=btn-leave]');
  check('圖載不到：離開鈕照樣點得到（回到地圖）', await page.evaluate(() => window.SHL.state.scene !== 'town'));
  await page.close();

  // ---- 5. 只有室內的圖載不到：街上照舊，進建築只是不墊室內 ----
  page = await newPage();
  await page.route('**/img/iso/*_in_*', (r) => r.abort());
  await page.goto(base + '&fx=0&walk=0'); await waitIso(page);
  await enter(page, 'hy_inn'); await page.waitForSelector('[data-testid=bp-body]'); await page.waitForTimeout(400);
  const nb = await page.evaluate(() => ({ on: window.SHL_ISO.on(), stage: !!document.querySelector('[data-testid=isostage]'), ring: !!document.querySelector('[data-testid=ring]'), entries: window.SHL_BP.entries().length }));
  // UI-D：有掌櫃的建築首頁＝圖示環（卡片、說明拆掉）
  check('室內的圖載不到：建築首頁照原本（掌櫃的圖示環）、整套不關', nb.on && !nb.stage && nb.ring && nb.entries === 3, nb);
  await page.close();

  const real = errs.filter((e) => !/net::ERR_FAILED|Failed to load resource/.test(e));
  check('console 0 error', real.length === 0, real.slice(0, 5));
  await browser.close(); srv.close();
  const bad = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - bad.length) + '/' + results.length + ' 通過');
  process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
