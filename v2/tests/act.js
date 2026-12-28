// V2-UA 互動與回饋：撞樹直接撿柴、撞人頭上出按鈕（數字鍵、走開就收、再走一步換位置）、F 互動、Q 動武、
// 跑條中按移動鍵放棄不花時間、偷東西被看見時目擊者紅「！」與訊息列寫名字、沒被看見時沒有。截圖存到 /tmp/v2ua/
const { chromium } = require('playwright');
const fs = require('fs');
const url = 'file://' + require('path').resolve(__dirname, '../index.html');
const SHOT = '/tmp/v2ua'; fs.mkdirSync(SHOT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await p.addInitScript(() => { window.ACT_FAST = true; });
  const errs = [], fail = [], out = {}, ok = (c, m) => { if (!c) fail.push(m); };
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => typeof S !== 'undefined' && S && P);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(120); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(60); };
  // 頁面裡的小工具：白天十點、清掉敵人；把玩家放到某格旁邊（回傳從玩家到那格的方向）
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60;
    window.T = {
      // 把 e 帶到最近一塊四周兩格都空的地方
      open(e) {
        const free = (x, y) => { for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (!passable(x + i, y + j) || (entAt(x + i, y + j) && entAt(x + i, y + j) !== e)) return false; return true; };
        let best = null, bd = 1e9; for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) { const q = Math.abs(x - e.x) + Math.abs(y - e.y); if (q < bd && free(x, y)) { bd = q; best = [x, y]; } }
        [e.x, e.y] = best; e._path = null;
      },
      next(x, y, pref) { for (const [dx, dy] of pref ? [pref].concat(DIRS) : DIRS) { const px = x - dx, py = y - dy; if (passable(px, py) && !entAt(px, py)) { P.x = px; P.y = py; return [dx, dy]; } } return null; },
      who: (id) => S.ents.find(e => e.def === id),
      inView: () => { const r = hmEl.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; },
      calm() { for (const e of S.ents) { e._rep = 0; e._call = null; e._law = 0; e._mk = null; } clearW(0); S.arrest = null; }
    };
  });
  const DK = { '0,-1': 'ArrowUp', '0,1': 'ArrowDown', '-1,0': 'ArrowLeft', '1,0': 'ArrowRight' };

  // 1. 撞樹：不出面板、不出選單，直接撿柴（測試開了 ACT_FAST，跑條立刻完成）
  const tree = await ev(() => {
    let tk = -1; for (let k = 0; k < MW * MH && tk < 0; k++) { const x = k % MW, y = (k / MW) | 0; if (OB[k] === O.TREE && !inTown(x, y) && passable(x, y + 1) && !entAt(x, y + 1) && !dangerNear()) tk = k; }
    const x = tk % MW, y = (tk / MW) | 0; P.x = x; P.y = y + 1; return { x, y, w0: countItem('wood') + countItem('wood_wet'), t0: S.t };
  });
  await key('ArrowUp');
  out.tree1 = await ev((t) => ({ mins: S.t - t.t0, bub: SAYS.some(s => s.info && /再撞一下或按 F/.test(s.all)) }), tree);
  ok(!out.tree1.mins && out.tree1.bub, '撞樹第一下只冒說明（7Q）' + JSON.stringify(out.tree1));
  await p.waitForTimeout(300); await key('ArrowUp');
  out.tree = await ev((t) => ({ panel: !!PANEL, head: !!HEAD, got: countItem('wood') + countItem('wood_wet') - t.w0, mins: S.t - t.t0 }), tree);
  ok(!out.tree.panel && !out.tree.head && out.tree.mins === 60, '撞樹兩下沒有直接撿柴 ' + JSON.stringify(out.tree));
  // 7Q：滑鼠點旁邊那格的樹是故意的，點一下就撿
  await p.waitForTimeout(300);
  const t2 = await ev(() => {   // 離圖邊遠一點的樹（第一棵在圖的最上排，點下去會點到頂上的狀態列）
    let tk = -1; for (let k = MW * 30; k < MW * MH && tk < 0; k++) { const x = k % MW, y = (k / MW) | 0; if (x > 30 && OB[k] === O.TREE && !inTown(x, y) && passable(x, y + 1) && !entAt(x, y + 1) && !dangerNear()) tk = k; }
    const x = tk % MW, y = (tk / MW) | 0; P.x = x; P.y = y + 1; ANIM.clear(); UI.refresh(); return { x, y };
  });
  await p.waitForTimeout(600);
  const tc = await ev((t) => { const r = cv.getBoundingClientRect(); return { t0: S.t, xy: [r.left + (t.x * 16 + 8 - camx) * zoom / dpr, r.top + (t.y * 16 + 8 - camy) * zoom / dpr] }; }, t2);
  await p.mouse.click(tc.xy[0], tc.xy[1]); await p.waitForTimeout(100);
  out.treeClick = await ev((t0) => S.t - t0, tc.t0);
  ok(out.treeClick === 60, '滑鼠點旁邊的樹沒有一下就撿 ' + out.treeClick);

  // 2. 跑條中按移動鍵：放棄，不花時間、不移動、沒拿到東西
  await ev(() => { window.ACT_FAST = false; });
  const r0 = await ev(() => ({ t: S.t, x: P.x, y: P.y, w: countItem('wood') + countItem('wood_wet') }));
  await key('KeyF'); out.ringOn = await ev(() => { if (ACT) ACT.dur = 60000; return !!ACT && ACT.label; });   // 跑條真實時間只有 1 秒，機器忙時截圖就跑完了：拉長這一條再按
  await shot('5_ring');
  await key('ArrowDown');
  out.ringCancel = await ev((r) => ({ act: !!ACT, dt: S.t - r.t, moved: P.x !== r.x || P.y !== r.y, dw: countItem('wood') + countItem('wood_wet') - r.w, log: lastLog() }), r0);
  ok(out.ringOn === '撿柴', 'F 對著樹沒有開始跑條 ' + out.ringOn);
  // V2-RD：跑條期間世界照常走，放棄時已經過去的時間算數（不到一整段、兩分鐘一步）
  ok(!out.ringCancel.act && out.ringCancel.dt < 60 && out.ringCancel.dt % 2 === 0 && !out.ringCancel.moved && out.ringCancel.dw === 0, '跑條中按移動鍵沒放棄 ' + JSON.stringify(out.ringCancel));
  // 不按就會自己跑完
  const r1 = await ev(() => ({ t: S.t }));
  await key('KeyF'); await p.waitForFunction(() => !ACT, null, { timeout: 15000, polling: 50 }).catch(() => {});   // 跑條 1 秒，等它收而不是等固定毫秒
  out.ringDone = await ev((r) => ({ act: !!ACT, dt: S.t - r.t }), r1); ok(!out.ringDone.act && out.ringDone.dt === 60, '跑條沒有自己跑完 ' + JSON.stringify(out.ringDone));
  await ev(() => { window.ACT_FAST = true; });

  // 3. 撞人：頭上一排按鈕；數字鍵有用；走開就收；再走一步換位置
  const d1 = await ev(() => { const e = T.who('np_qian'); e.st = 'n'; const d = T.next(e.x, e.y, [0, -1]); return d; });
  await key(DK[d1.join(',')]);
  // 圓鈕是一顆顆彈出來的（rgPop，每顆延後 12ms）：機器忙時量到的是還在放大的那一格（量過 19.96），等彈完再量
  await ev(() => Promise.all(hmEl.getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  out.shop = await ev(() => ({ head: !!HEAD && HEAD.e.def, n: hmEl.querySelectorAll('.hb').length, acts: [...hmEl.querySelectorAll('.hb')].map(b => b.dataset.act).join(), panel: !!PANEL, view: T.inView(), h: hmEl.querySelector('.hb').getBoundingClientRect().height }));
  ok(out.shop.head === 'np_qian' && !out.shop.panel && /trade/.test(out.shop.acts) && out.shop.acts.endsWith('crime'), '撞店主沒出頭上按鈕 ' + JSON.stringify(out.shop));
  ok(out.shop.view && out.shop.h >= 28, '頭上按鈕跑出畫面或太小 ' + JSON.stringify(out.shop));
  while (await ev(() => headWait())) await key('Space');   // 第 31 批 PA：招呼超過一句要一句一句翻完，圓鈕才出來
  await p.hover('#onmap .hb[data-act="trade"]'); await shot('1b_head_shop');
  // 「下手」展開成第二排，數字鍵按的是第二排
  await p.click('#onmap .hb[data-act="crime"]');
  out.sub = await ev(() => ({ red: hmEl.classList.contains('red'), talk: !!hmEl.querySelector('[data-act="talk"]'), steal: !!hmEl.querySelector('[data-act="steal"]') }));
  ok(out.sub.red && !out.sub.talk && out.sub.steal, '下手沒換成紅色那一圈 ' + JSON.stringify(out.sub));   // 互動輪盤（V2-RG）
  await shot('1c_head_crime');
  await key('Escape'); ok(await ev(() => HEAD && !HEAD.sub), 'Esc 沒先收起下手那一排');
  await key('Escape'); ok(await ev(() => !HEAD), 'Esc 沒收起頭上按鈕');

  // 一般人：數字鍵 1＝交談（對話泡泡）；走開就收
  // 這一局那天偶爾本來就是紅霧潮或節慶：閒話換成那句（不記熟識），頭上那句又剛好一樣就分不出有沒有交談；這一段先關掉天候事件
  const d2 = await ev(() => { SHL_TIME._force({ ev: null }); const e = T.who('stall_veg') || S.ents.find(x => x.k === 'npc' && NPCS.some(d => d.id === x.def) && !DEF[x.def].shop && !DEF[x.def].guard && !isKid(x)); e.st = 'n'; e.talkDay = 0; window.T.e = e; T.open(e); return T.next(e.x, e.y, [1, 0]); });
  await key(DK[d2.join(',')]);
  const line0 = await ev(() => HEAD && HEAD.line);
  await shot('1a_head_folk');
  await key('Digit1');
  out.talk = await ev((l0) => ({ head: !!HEAD, talked: T.e.talkDay === day(), bub: hmEl.querySelector('.bub') && hmEl.querySelector('.bub').textContent, l0 }), line0);
  await ev(() => SHL_TIME._force({}));
  ok(out.talk.head && out.talk.bub && (out.talk.talked || out.talk.bub !== out.talk.l0), '數字鍵 1 沒有交談 ' + JSON.stringify(out.talk));
  await shot('2_talk_bubble');
  // 再朝他走一步：換位置
  const sw = await ev(() => ({ px: P.x, py: P.y, ex: T.e.x, ey: T.e.y, t: S.t }));
  await key(DK[d2.join(',')]);
  out.swap = await ev((s) => ({ p: [P.x, P.y], e: [T.e.x, T.e.y], head: !!HEAD, s, ok: P.x === s.ex && P.y === s.ey && mdist(T.e, { x: s.px, y: s.py }) <= 1 }), sw);   // 他換到你原本的格之後，同一刻可能又自己走一步
  ok(out.swap.ok && !out.swap.head, '再走一步沒換位置 ' + JSON.stringify(out.swap));
  // 按住方向鍵超過 0.4 秒也換（鍵盤連發）
  const dh = await ev(() => { T.e.st = 'n'; T.e.path = null; const d = T.next(T.e.x, T.e.y, [1, 0]); window.T.s0 = { px: P.x, py: P.y, ex: T.e.x, ey: T.e.y }; return d; });
  await p.waitForTimeout(250); const hk = DK[dh.join(',')];
  await p.keyboard.down(hk); for (let i = 0; i < 12; i++) { await p.waitForTimeout(60); await p.keyboard.down(hk); } await p.keyboard.up(hk);
  out.hold = await ev(() => { const s = T.s0; return { p: [P.x, P.y], s, swapped: P.x === s.ex && P.y === s.ey }; });   // 看玩家站到他原本的格（他換過去後可能又走開）
  ok(out.hold.swapped, '按住方向鍵沒換位置 ' + JSON.stringify(out.hold));
  // 再撞一次開按鈕，然後往別的方向走開：收起來
  // 先把他帶到四面都空的地方：在窄巷裡的話，你站的那格除了他就沒有別的出口
  await ev(() => { const e = T.e; T.open(e); const d = T.next(e.x, e.y, [1, 0]); window.T.d = d; });
  const d3 = await ev(() => T.d); await p.waitForTimeout(200); await key(DK[d3.join(',')]); ok(await ev(() => !!HEAD), '第二次撞人沒出按鈕');
  const away = await ev(() => { const f = () => DIRS.find(([dx, dy]) => passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy) && !(P.x + dx === T.e.x && P.y + dy === T.e.y));
    if (!f()) S.ents = S.ents.filter(o => o === T.e || Math.abs(o.x - P.x) + Math.abs(o.y - P.y) !== 1);   // 街上路人剛好把空格都站滿：請走再找
    return f(); });
  await key(DK[away.join(',')]); ok(await ev(() => !HEAD), '走開了頭上按鈕還在');

  // 4. F 互動：面前的人出按鈕；Q 切換動武
  const d4 = await ev(() => { const e = T.e; return T.next(e.x, e.y, [0, 1]); });
  await ev((d) => { P.face = d; }, d4); await key('KeyF');
  ok(await ev(() => HEAD && HEAD.e === T.e), 'F 對面前的人沒有出按鈕');
  await key('Escape');
  const st0 = await ev(() => P.stance); await key('KeyQ'); ok(await ev((s) => P.stance !== s, st0), 'Q 沒有切換動武'); await key('KeyQ');
  // F 對空地：說明身邊沒東西
  await ev(() => { P.x = 30; P.y = 60; while (!passable(P.x, P.y) || DIRS.some(([dx, dy]) => OB[K(P.x + dx, P.y + dy)] || entAt(P.x + dx, P.y + dy) || fishWaterAt(P.x + dx, P.y + dy))) P.x++; });
  await key('KeyF'); ok(/身邊沒有可以按 F 的東西/.test(await ev(() => lastLog())), 'F 對空地沒有說明');

  // 5. 物件旁的小選單（窯神廟香案：祈禱、畫符兩件事）與說明泡泡（路牌）
  const fo = await ev(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.ALTAR && ZN[k] === BIDX.hy_shrine) { const x = k % MW, y = (k / MW) | 0, o = entAt(x, y + 1); if (o) placeNear(o, x, y + 5); const d = T.next(x, y, [0, -1]); if (d) return d; } });   // 香案前只有一格能站：有人站著就請他讓開
  await key(DK[fo.join(',')]);
  out.om = await ev(() => ({ cls: hmEl.className, opts: [...hmEl.querySelectorAll('.opt')].map(b => b.textContent), panel: !!PANEL, view: T.inView() }));
  ok(out.om.cls === 'om' && out.om.opts.length === 2 && !out.om.panel && out.om.view, '香案沒出物件旁的小選單 ' + JSON.stringify(out.om));
  await shot('3_obj_menu');
  await key('Escape');
  const sg = await ev(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.SIGN) { const d = T.next(k % MW, (k / MW) | 0, [0, -1]); if (d) return d; } });
  await key(DK[sg.join(',')]);
  out.sign = await ev(() => ({ panel: !!PANEL, bub: [...onmap.querySelectorAll(':scope > .bub')].map(b => b.textContent).join() }));
  ok(!out.sign.panel && out.sign.bub.length > 2, '路牌沒有用說明泡泡 ' + JSON.stringify(out.sign));
  await shot('3b_sign_bubble');

  // 6. 偷東西：眼睛記號、被看見＝紅「！」＋名字、差役被叫來；沒被看見＝沒有紅記號、「沒有人注意到」
  const setup = await ev(() => {
    T.calm(); const vic = T.who('np_qian'), w = S.ents.find(e => e.k === 'npc' && e !== vic && NPCS.some(d => d.id === e.def) && !DEF[e.def].guard && !DEF[e.def].fence && !isKid(e) && !e.dead);   // 要有名有姓的鎮民：城況多出來的路人不算目擊者
    const d = T.next(vic.x, vic.y, [0, -1]); { const wx0 = w.x, wy0 = w.y; let okAt = false;   // 找一格站得住、真的看得到你的位置（牆後、被佔的格子不行）
      for (const [ax, ay] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, 1], [1, 2], [-1, 2], [2, -1], [-2, -1], [1, -2], [-1, -2]]) { const x = P.x + ax, y = P.y + ay; if (!passable(x, y) || entAt(x, y) || (x === vic.x && y === vic.y)) continue; w.x = x; w.y = y; w.st = 'n'; if (witnesses().includes(w)) { okAt = true; break; } }
      if (!okAt) { w.x = wx0; w.y = wy0; } }
    w.st = 'n'; w._path = null; window.T.w = w; window.T.vic = vic;
    return { d, wn: eName(w), inWs: witnesses().includes(w) };
  });
  await key(DK[setup.d.join(',')]); while (await ev(() => headWait())) await key('Space'); await p.click('#onmap .hb[data-act="crime"]');
  await p.waitForFunction(() => EYES && EYES.length, null, { timeout: 2000 }).catch(() => {});   // 眼睛記號在下一個畫面才更新（actPre）
  out.eyes = await ev(() => EYES && EYES.length);
  ok(out.eyes > 0, '展開下手時看得到你的人沒有眼睛記號');
  await shot('4_eyes');
  await key('Escape'); await key('Escape');
  // 被看見：用跑條包一件偷竊，目擊者確定看見（_saw）
  await ev(() => { T.w._saw = S.t; actRing(2, '偷拿', () => crime('steal', { value: 30, seenBy: [T.w] }), { crime: 1 }); });
  out.seen = await ev(() => { const g = S.ents.find(e => DEF[e.def] && DEF[e.def].guard && e._call); return { rep: T.w._rep > S.t, log: S.log.slice(-4).map(l => l.t).join('｜'), guard: !!g }; });
  ok(out.seen.rep && out.seen.log.includes(setup.wn), '被看見時目擊者沒有紅記號或訊息列沒寫他的名字 ' + JSON.stringify(out.seen));
  await shot('6a_seen_red');
  await ev(() => { for (let i = 0; i < 8; i++) passTime(2, {}); });
  out.guardCome = await ev(() => S.ents.filter(e => DEF[e.def] && DEF[e.def].guard && (e._call || e._law)).length);
  ok(out.guardCome > 0, '差役沒有被叫來（頭上紅「！」）');
  // 事情了結（付了罰金）：喊人的、被叫來的差役頭上的紅「！」都消
  out.settled = await ev(() => { clearW(0); return S.ents.filter(e => e._rep > S.t || (DEF[e.def] && DEF[e.def].guard && (e._call || e._law))).map(e => e.def); });
  ok(!out.settled.length, '了結後頭上還有紅「！」 ' + JSON.stringify(out.settled));
  await shot('6b_guard_coming');
  // 沒被看見
  await ev(() => { T.calm(); for (const e of S.ents) e._rep = 0; actRing(2, '偷拿', () => crime('steal', { value: 30, seenBy: [] }), { crime: 1 }); });
  out.unseen = await ev(() => ({ red: S.ents.some(e => e._rep > S.t || (e._mk && e._mk.c === 'warn' && e._mk.until > performance.now())), log: lastLog() }));
  ok(!out.unseen.red && /沒有人注意到/.test(out.unseen.log), '沒被看見時還有紅記號或沒寫「沒有人注意到」 ' + JSON.stringify(out.unseen));
  await ev(() => T.calm());

  // 7. 拿到東西、得錢：人物頭上飄圖示與數量
  await ev(() => { P.gold += 25; addItem('herb_zx', 3); });
  await p.waitForTimeout(400);   // 第 31 批 PA：一行一行排隊冒（間隔 250ms），字改成「＋幾兩」「＋名稱 ×幾」
  out.floats = await ev(() => FLOATS.filter(f => f.ic).map(f => f.text).join());
  ok(/＋25 兩/.test(out.floats) && /止血草 ×3/.test(out.floats), '拿到東西沒有飄字 ' + out.floats);
  await p.waitForTimeout(260); await p.screenshot({ path: `${SHOT}/7_gain_float.png` });

  // 8. 頭上按鈕在畫面最上面的人：往下放，不出畫面
  out.top = await ev(() => {
    const e = T.e; let spot = null; for (let x = 3; x < MW - 3 && !spot; x++) if (passable(x, 1) && passable(x, 2) && !entAt(x, 1) && !entAt(x, 2)) spot = x;
    e.x = spot; e.y = 1; P.x = spot; P.y = 2; e.st = 'n'; interactPanel(e); return true;
  });
  await p.waitForTimeout(400);
  out.topView = await ev(() => { const [px, py, ts] = scrOf(P.x, P.y), a = app.getBoundingClientRect();   // 輪盤圍著人：看每顆鈕與泡泡有沒有壓到主角
    return { view: T.inView(), hitP: [...hmEl.querySelectorAll('.hb, .rgs')].some(el => { const r = el.getBoundingClientRect(); return r.left < a.left + px + ts && a.left + px < r.right && r.top < a.top + py + ts && a.top + py < r.bottom; }) }; });
  ok(out.topView.view && !out.topView.hitP, '畫面最上面的人，頭上按鈕跑出畫面或壓到主角 ' + JSON.stringify(out.topView));
  if (process.env.DD_SHOT) await p.screenshot({ path: '/tmp/v2dd/04_head_top.png' });

  // 收了攤的（off）提示列本來就不寫，挑一個開著的
  // 8b. 寬兩格的物件（右半格放 O.WIDE）：站在右半格旁邊也能撞、F 也找得到
  out.wide = await ev(() => {
    headClose(); T.calm(); let k = -1;
    for (let i = 1; i < MW * MH && k < 0; i++) if (OB[i] === O.WIDE && objHint(i - 1) && objHint(i - 1).how === '撞上去' && !objHint(i - 1).off && passable(i % MW, ((i / MW) | 0) + 1) && !entAt(i % MW, ((i / MW) | 0) + 1)) k = i;
    if (k < 0) return { none: 1 };
    P.x = k % MW; P.y = ((k / MW) | 0) + 1; P.face = [0, -1]; const l0 = S.log.length, t0 = S.t;
    const r = { o: ODEF[OB[k - 1]].n, touch: touchable([0, -1], 1), hint: /F 面前/.test(hintText()), txt: hintText() };
    interactKey(); r.did = S.log.length > l0 || S.t !== t0 || !!HEAD || !!PANEL; closePanel(); headClose(); return r;
  });
  ok(out.wide.touch && out.wide.hint && out.wide.did, '寬物件的右半格不能互動 ' + JSON.stringify(out.wide));

  // 8c. F 之後選方向選到敵人：當成朝他走（打他），不開交談面板（亂走測試抓到：talkLine 讀不到敵人的 DEF 丟例外）
  out.foeDir = await ev(() => {
    headClose(); closePanel(); T.calm(); let d = null;
    for (const v of DIRS) if (passable(P.x + v[0], P.y + v[1]) && !entAt(P.x + v[0], P.y + v[1])) { d = v; break; }
    const f = spawnFoe('wolf', P.x + d[0], P.y + d[1]), hp0 = f.hp; PICKDIR = 1;
    let err = ''; try { bumpDir(d); } catch (e) { err = e.message; }
    const r = { err, head: !!(HEAD && HEAD.e === f), hit: f.hp < hp0 || !!f.aw || S.log.slice(-3).join('').length > 0 }; f.dead = 1; headClose(); closePanel(); return r;
  });
  ok(!out.foeDir.err && !out.foeDir.head, 'F 選到敵人那一邊出錯或開了交談 ' + JSON.stringify(out.foeDir));

  // 9. 從別人家的櫃子偷拿：跑完不能出錯，東西到手（曾經在這裡對 const 重新賦值而丟例外）
  out.take = await ev(() => {
    closePanel(); headClose();
    const k = Object.keys(S.cont).find(k => { const c = S.cont[k]; return c.z >= 0 && !c.free && !c.holy; }); if (!k) return { err: '找不到別人家的櫃子' };
    S.cont[k].items = [{ id: 'bread', n: 1 }]; const n0 = countItem('bread');
    try { takeFrom(+k, 0); } catch (e) { return { err: e.message }; }
    return { got: countItem('bread') - n0 };
  });
  ok(!out.take.err && out.take.got === 1, '偷拿別人櫃子裡的東西出錯 ' + JSON.stringify(out.take));

  console.log(JSON.stringify(out));
  console.log('ERRS', JSON.stringify(errs.slice(0, 8)));
  const all = fail.concat(errs);
  console.log(all.length ? 'FAIL ' + JSON.stringify(all, null, 1) : 'act ok');
  await b.close();
  process.exit(all.length ? 1 : 0);
})();
