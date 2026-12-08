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
  await p.goto(url); await p.waitForTimeout(500);
  const ev = (f, a) => p.evaluate(f, a);
  const shot = async (name) => { await p.waitForTimeout(120); await p.screenshot({ path: `${SHOT}/${name}.png` }); };
  const key = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(60); };
  // 頁面裡的小工具：白天十點、清掉敵人；把玩家放到某格旁邊（回傳從玩家到那格的方向）
  await ev(() => {
    closePanel(); S.ents = S.ents.filter(e => e.k !== 'mon'); S.t = 10 * 1440 + 10 * 60;
    window.T = {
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
  out.tree = await ev((t) => ({ panel: !!PANEL, head: !!HEAD, got: countItem('wood') + countItem('wood_wet') - t.w0, mins: S.t - t.t0 }), tree);
  ok(!out.tree.panel && !out.tree.head && out.tree.mins === 60, '撞樹沒有直接撿柴 ' + JSON.stringify(out.tree));

  // 2. 跑條中按移動鍵：放棄，不花時間、不移動、沒拿到東西
  await ev(() => { window.ACT_FAST = false; });
  const r0 = await ev(() => ({ t: S.t, x: P.x, y: P.y, w: countItem('wood') + countItem('wood_wet') }));
  await key('KeyF'); out.ringOn = await ev(() => !!ACT && ACT.label);
  await shot('5_ring');
  await key('ArrowDown');
  out.ringCancel = await ev((r) => ({ act: !!ACT, dt: S.t - r.t, moved: P.x !== r.x || P.y !== r.y, dw: countItem('wood') + countItem('wood_wet') - r.w, log: lastLog() }), r0);
  ok(out.ringOn === '撿柴', 'F 對著樹沒有開始跑條 ' + out.ringOn);
  ok(!out.ringCancel.act && out.ringCancel.dt === 0 && !out.ringCancel.moved && out.ringCancel.dw === 0, '跑條中按移動鍵沒放棄 ' + JSON.stringify(out.ringCancel));
  // 不按就會自己跑完
  await key('KeyF'); await p.waitForTimeout(1300);
  out.ringDone = await ev((r) => ({ act: !!ACT, dt: S.t - r.t }), r0); ok(!out.ringDone.act && out.ringDone.dt === 60, '跑條沒有自己跑完 ' + JSON.stringify(out.ringDone));
  await ev(() => { window.ACT_FAST = true; });

  // 3. 撞人：頭上一排按鈕；數字鍵有用；走開就收；再走一步換位置
  const d1 = await ev(() => { const e = T.who('np_qian'); e.st = 'n'; const d = T.next(e.x, e.y, [0, -1]); return d; });
  await key(DK[d1.join(',')]);
  out.shop = await ev(() => ({ head: !!HEAD && HEAD.e.def, n: hmEl.querySelectorAll('.hb').length, acts: [...hmEl.querySelectorAll('.hb')].map(b => b.dataset.act).join(), panel: !!PANEL, view: T.inView(), h: hmEl.querySelector('.hb').getBoundingClientRect().height }));
  ok(out.shop.head === 'np_qian' && !out.shop.panel && /trade/.test(out.shop.acts) && out.shop.acts.endsWith('crime'), '撞店主沒出頭上按鈕 ' + JSON.stringify(out.shop));
  ok(out.shop.view && out.shop.h >= 28, '頭上按鈕跑出畫面或太小 ' + JSON.stringify(out.shop));
  await p.hover('#onmap .hb[data-act="trade"]'); await shot('1b_head_shop');
  // 「下手」展開成第二排，數字鍵按的是第二排
  await p.click('#onmap .hb[data-act="crime"]');
  out.sub = await ev(() => ({ rows: hmEl.querySelectorAll('.row').length, steal: !!hmEl.querySelector('[data-act="steal"]') }));
  ok(out.sub.rows === 2 && out.sub.steal, '下手沒展開成第二排 ' + JSON.stringify(out.sub));
  await shot('1c_head_crime');
  await key('Escape'); ok(await ev(() => HEAD && !HEAD.sub), 'Esc 沒先收起下手那一排');
  await key('Escape'); ok(await ev(() => !HEAD), 'Esc 沒收起頭上按鈕');

  // 一般人：數字鍵 1＝交談（對話泡泡）；走開就收
  const d2 = await ev(() => { const e = T.who('stall_veg') || S.ents.find(x => x.k === 'npc' && !DEF[x.def].shop && !DEF[x.def].guard && !isKid(x)); e.st = 'n'; e.talkDay = 0; window.T.e = e; return T.next(e.x, e.y, [1, 0]); });
  await key(DK[d2.join(',')]);
  const line0 = await ev(() => HEAD && HEAD.line);
  await shot('1a_head_folk');
  await key('Digit1');
  out.talk = await ev((l0) => ({ head: !!HEAD, talked: T.e.talkDay === day(), bub: hmEl.querySelector('.bub') && hmEl.querySelector('.bub').textContent, l0 }), line0);
  ok(out.talk.head && out.talk.talked && out.talk.bub, '數字鍵 1 沒有交談 ' + JSON.stringify(out.talk));
  await shot('2_talk_bubble');
  // 再朝他走一步：換位置
  const sw = await ev(() => ({ px: P.x, py: P.y, ex: T.e.x, ey: T.e.y, t: S.t }));
  await key(DK[d2.join(',')]);
  out.swap = await ev((s) => ({ p: [P.x, P.y], e: [T.e.x, T.e.y], head: !!HEAD, ok: P.x === s.ex && P.y === s.ey && T.e.x === s.px && T.e.y === s.py }), sw);
  ok(out.swap.ok && !out.swap.head, '再走一步沒換位置 ' + JSON.stringify(out.swap));
  // 再撞一次開按鈕，然後往別的方向走開：收起來
  await ev(() => { const e = T.e; const d = T.next(e.x, e.y, [1, 0]); window.T.d = d; });
  const d3 = await ev(() => T.d); await p.waitForTimeout(200); await key(DK[d3.join(',')]); ok(await ev(() => !!HEAD), '第二次撞人沒出按鈕');
  const away = await ev(() => DIRS.find(([dx, dy]) => passable(P.x + dx, P.y + dy) && !entAt(P.x + dx, P.y + dy) && !(P.x + dx === T.e.x && P.y + dy === T.e.y)));
  await key(DK[away.join(',')]); ok(await ev(() => !HEAD), '走開了頭上按鈕還在');

  // 4. F 互動：面前的人出按鈕；Q 切換動武
  const d4 = await ev(() => { const e = T.e; return T.next(e.x, e.y, [0, 1]); });
  await ev((d) => { P.face = d; }, d4); await key('KeyF');
  ok(await ev(() => HEAD && HEAD.e === T.e), 'F 對面前的人沒有出按鈕');
  await key('Escape');
  const st0 = await ev(() => P.stance); await key('KeyQ'); ok(await ev((s) => P.stance !== s, st0), 'Q 沒有切換動武'); await key('KeyQ');
  // F 對空地：說明身邊沒東西
  await ev(() => { P.x = 30; P.y = 60; while (!passable(P.x, P.y) || DIRS.some(([dx, dy]) => OB[K(P.x + dx, P.y + dy)] || entAt(P.x + dx, P.y + dy))) P.x++; });
  await key('KeyF'); ok(/身邊沒有可以互動的東西/.test(await ev(() => lastLog())), 'F 對空地沒有說明');

  // 5. 物件旁的小選單（窯神廟香案：祈禱、畫符兩件事）與說明泡泡（路牌）
  const fo = await ev(() => { for (let k = 0; k < MW * MH; k++) if (OB[k] === O.ALTAR && ZN[k] === BIDX.hy_shrine) { const x = k % MW, y = (k / MW) | 0, d = T.next(x, y, [0, -1]); if (d) return d; } });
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
    T.calm(); const vic = T.who('np_qian'), w = S.ents.find(e => e.k === 'npc' && e !== vic && !DEF[e.def].guard && !DEF[e.def].fence && !isKid(e) && !e.dead);
    const d = T.next(vic.x, vic.y, [0, -1]); w.x = P.x - d[0] * 0 + 2; w.y = P.y; if (!passable(w.x, w.y) || entAt(w.x, w.y)) { w.x = P.x - 2; }
    w.st = 'n'; w._path = null; window.T.w = w; window.T.vic = vic;
    return { d, wn: eName(w), inWs: witnesses().includes(w) };
  });
  await key(DK[setup.d.join(',')]); await p.click('#onmap .hb[data-act="crime"]');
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
  await shot('6b_guard_coming');
  // 沒被看見
  await ev(() => { T.calm(); for (const e of S.ents) e._rep = 0; actRing(2, '偷拿', () => crime('steal', { value: 30, seenBy: [] }), { crime: 1 }); });
  out.unseen = await ev(() => ({ red: S.ents.some(e => e._rep > S.t || (e._mk && e._mk.c === 'warn' && e._mk.until > performance.now())), log: lastLog() }));
  ok(!out.unseen.red && /沒有人注意到/.test(out.unseen.log), '沒被看見時還有紅記號或沒寫「沒有人注意到」 ' + JSON.stringify(out.unseen));
  await ev(() => T.calm());

  // 7. 拿到東西、得錢：人物頭上飄圖示與數量
  await ev(() => { P.gold += 25; addItem('herb_zx', 3); });
  await p.waitForTimeout(80);
  out.floats = await ev(() => FLOATS.filter(f => f.ic).map(f => f.text).join());
  ok(/\+25 兩/.test(out.floats) && /\+3/.test(out.floats), '拿到東西沒有飄字 ' + out.floats);
  await p.waitForTimeout(260); await p.screenshot({ path: `${SHOT}/7_gain_float.png` });

  // 8. 頭上按鈕在畫面最上面的人：往下放，不出畫面
  out.top = await ev(() => {
    const e = T.e; let spot = null; for (let x = 3; x < MW - 3 && !spot; x++) if (passable(x, 1) && passable(x, 2) && !entAt(x, 1) && !entAt(x, 2)) spot = x;
    e.x = spot; e.y = 1; P.x = spot; P.y = 2; e.st = 'n'; interactPanel(e); return true;
  });
  await p.waitForTimeout(150);
  out.topView = await ev(() => ({ view: T.inView(), below: hmEl.classList.contains('below') }));
  ok(out.topView.view, '畫面最上面的人，頭上按鈕跑出畫面 ' + JSON.stringify(out.topView));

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
