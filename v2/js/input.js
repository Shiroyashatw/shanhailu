'use strict';
/* 輸入與啟動 */
/* ---------- 輸入 ---------- */
const canAct = () => S && !PANEL && !S.over && !S.arrest && !ACT;   // 跑條中（act.js）擋住其他動作
const KEYDIR = { ArrowUp: [0, -1], KeyW: [0, -1], Numpad8: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], Numpad2: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], Numpad4: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], Numpad6: [1, 0] };
function playerBusy(now) { const a = ANIM.get('player'); return a && (now - a.t0) < a.dur * .8; }
let heldT0 = 0;   // 方向鍵這一次按下去的時間（撞到人後按住換位用）
function doMove(d, atk) { lastAct = performance.now(); auto = null; tryMove(d[0], d[1], atk); }
function toggleStance() { P.stance = P.stance ? 0 : 1; log(P.stance ? '你握緊了武器。現在撞到誰就會攻擊誰。' : '你放鬆了架勢。'); refreshHUD(); }
function zoomBy(n) { userZoom = clamp(userZoom + n, -1, 2); resize(); }
function action(a) {
  if (!S) return;
  if (a === 'help') return PANEL ? 0 : helpPanel();
  if (!canAct()) return;
  switch (a) {
    case 'inv': invPanel(); break; case 'char': charPanel(); break;
    case 'pick': pickup(); break; case 'wait': waitTurn(); break; case 'rest': rest(); break;
    case 'stance': toggleStance(); break; case 'yield': surrender(); break; case 'use': interactKey(); break;
  }
}
addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || !S) return; const c = ev.code;
  if (ACT) { ev.preventDefault(); if ((KEYDIR[c] && !ev.repeat) || c === 'Escape') actCancel(); return; }   // 跑條中：移動鍵或 Esc 放棄，其他鍵不理
  if (PANEL) {
    if (PANEL.key && PANEL.key(c)) ev.preventDefault();
    else if (c === 'Tab') { ev.preventDefault(); panelTabKey(ev.shiftKey); }   // 不讓瀏覽器把焦點跳到底下的按鈕
    else if (c === 'Escape') { if (!PANEL.locked) closePanel(); ev.preventDefault(); }
    else if (/^(Digit|Numpad)[1-9]$/.test(c)) { const b = panelEl.querySelectorAll('.opt')[+c.slice(-1) - 1]; if (b && !b.disabled) b.click(); ev.preventDefault(); }
    return;
  }
  if (AIM) {   // 瞄準中（panel_bar.js）：方向鍵選、Esc 取消
    if (KEYDIR[c]) { ev.preventDefault(); if (!ev.repeat) aimDir(KEYDIR[c]); return; }
    if (c === 'Escape') { ev.preventDefault(); aimCancel(); return; }
  }
  if (PICKDIR) { ev.preventDefault(); PICKDIR = 0; if (KEYDIR[c]) bumpDir(KEYDIR[c]); return; }   // F 之後選方向（act.js）
  if (HEAD) {   // 頭上的按鈕、物件旁的小選單：數字鍵選、Esc 收（先收「下手」那一排）
    if (c === 'Escape') { ev.preventDefault(); headEsc(); return; }
    if (/^(Digit|Numpad)[0-9]$/.test(c)) { ev.preventDefault(); if (!ev.repeat) headKey((+c.slice(-1) + 9) % 10); return; }   // 第 10 顆是 0
  }
  const sk = /^(Digit|Numpad)[1-8]$/.test(c) ? +c.slice(-1) - 1 : c === 'KeyZ' ? 'z' : c === 'KeyX' ? 'x' : null;
  if (sk !== null) { ev.preventDefault(); if (!ev.repeat) skillPress(sk); return; }
  if (c === 'KeyF') { ev.preventDefault(); if (!ev.repeat) interactKey(); return; }   // F 互動（act.js）
  if (c === 'KeyQ') { ev.preventDefault(); if (!ev.repeat) qKey(); return; }   // Q 動武、弓弩射箭（panel_bar.js）
  if (KEYDIR[c]) { ev.preventDefault();
    // 撞到人停住了：同一個方向鍵按住超過 0.4 秒，就當成再按一次（他頭上的按鈕開著，tryMove 會換位）
    if (ev.repeat && noHold) { if (c === heldCode && HEAD && HEAD.e && performance.now() - heldT0 > 400 && canAct() && !playerBusy(performance.now())) { heldT0 = performance.now(); doMove(KEYDIR[c], ev.shiftKey); } return; }
    if (!ev.repeat) heldT0 = performance.now(); held = KEYDIR[c]; heldAtk = ev.shiftKey; heldCode = c; if (!ev.repeat && canAct() && !playerBusy(performance.now())) doMove(held, heldAtk); return; }
  const map = { Space: 'wait', Period: 'wait', Numpad5: 'wait', KeyG: 'pick', Comma: 'pick', KeyI: 'inv', KeyB: 'inv', KeyC: 'char', KeyR: 'rest', KeyH: 'help', Slash: 'help' };
  if (map[c]) { ev.preventDefault(); action(map[c]); }
  else if (c === 'KeyM') { ev.preventDefault(); if (canAct()) mapPanel(); }
  else if (c === 'KeyL') { logEl.classList.toggle('open'); UI.log(); }
  else if (c === 'Equal' || c === 'NumpadAdd') zoomBy(1); else if (c === 'Minus' || c === 'NumpadSubtract') zoomBy(-1);
});
addEventListener('keyup', (ev) => { if (ev.code === heldCode) held = null; if (KEYDIR[ev.code]) noHold = false; });
addEventListener('blur', () => { held = null; });
function tileAt(ev) { const r = cv.getBoundingClientRect(), px = (ev.clientX - r.left) * dpr / zoom + camx, py = (ev.clientY - r.top) * dpr / zoom + camy, tx = Math.floor(px / 16), ty = Math.floor(py / 16); return inb(tx, ty) ? [tx, ty] : null; }
cv.addEventListener('pointerdown', (ev) => {
  if (!canAct() || ev.button > 0) return; const t = tileAt(ev); if (!t) return; const [tx, ty] = t, d = Math.abs(tx - P.x) + Math.abs(ty - P.y);
  if (AIM) { const e = AIM.cands.find(x => x.x === tx && x.y === ty && !x.dead); if (e) aimPick(e); return; }   // 瞄準中：點敵人確定
  if (isBow() && d > 1) { const e = foesInReach().find(x => x.x === tx && x.y === ty); if (e) { lastAct = performance.now(); auto = null; playerShoot(e); return; } }   // 弓弩：點敵人就射
  if (d === 0) { pickup(); return; }
  if (d === 1) { if (!playerBusy(performance.now())) { BUMP_F = 1; try { doMove([tx - P.x, ty - P.y], ev.shiftKey); } finally { BUMP_F = 0; } } return; }   // 點旁邊那格是故意的：樹、屍體一下就做（act.js bumpAsk）
  if (!outdoors() && !SEEN[K(tx, ty)]) { log('那裡還沒去過。'); return; }
  let path = findPath(null, P.x, P.y, tx, ty, MW * MH);
  if (!path) {   // 走不到：走到離那裡最近、走得到的一格，並說為什麼（第 37 批 7F）
    const n = nearReach(tx, ty); path = n && findPath(null, P.x, P.y, n[0], n[1], MW * MH);
    const k = K(tx, ty), o = OB[k], why = GR[k] === G.WATER || GR[k] === G.DEEP ? '那裡是水' : o === O.DOOR ? '那扇門關著' : o && ODEF[o] && ODEF[o].n && !passable(tx, ty) ? `那裡是${ODEF[o].n}` : '那裡沒有路通過去';
    log(path && path.length ? `${why}，先走到最近的地方。` : `${why}，走不到。`); if (!path || !path.length) return;
  }
  auto = { path, danger: dangerNear(), wait: 0 };
});
cv.addEventListener('pointermove', (ev) => {
  if (ev.pointerType !== 'mouse' || PANEL || !S) { hover = null; tipEl.style.display = 'none'; return; }
  hover = tileAt(ev); const txt = hover ? tipText(hover[0], hover[1]) : '';
  if (!txt) { tipEl.style.display = 'none'; return; }
  tipEl.innerHTML = txt; tipEl.style.display = 'block';
  const r = app.getBoundingClientRect(); let x = ev.clientX - r.left + 16, y = ev.clientY - r.top + 18;
  if (x + tipEl.offsetWidth > r.width - 8) x = ev.clientX - r.left - tipEl.offsetWidth - 10; if (y + tipEl.offsetHeight > r.height - 8) y = ev.clientY - r.top - tipEl.offsetHeight - 8;
  tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
});
cv.addEventListener('pointerleave', () => { hover = null; tipEl.style.display = 'none'; });
cv.addEventListener('wheel', (ev) => { ev.preventDefault(); zoomBy(ev.deltaY < 0 ? 1 : -1); }, { passive: false });
cv.addEventListener('contextmenu', (ev) => ev.preventDefault());
function tipText(x, y) {
  if (x === P.x && y === P.y) { const t = unNeed(hintText()); return '你' + (t ? `\n<small>${esc(t)}</small>` : ''); }
  if (!outdoors() && !VIS[K(x, y)]) return '';   // 地城：看不見的格子不透露
  const e = entAt(x, y), k = K(x, y), out = [];
  if (e) { const st = doingOf(e); out.push(`${seeTip(e)}${esc(eName(e))} <small>${esc(eRole(e))}${st ? ' · ' + esc(st) : ''}${e.hp < e.mhp && !isHostile(e) ? ' · 受傷' : ''}</small>`); }   // 在做什麼、敵人傷勢（hint.js）
  else { const c = corpseAt(x, y); if (c) out.push(corpseTip(c)); }   // 屍體與鮮度（skin.js）
  const gs = S.gitems.filter(g => g.x === x && g.y === y); if (gs.length) out.push(gs.map(g => g.id === 'gold' ? `銀兩 ×${g.n}` : itemName(g) + (g.n > 1 ? ' ×' + g.n : '')).join('、') + (gs.some(g => g.z >= 0) ? ' <small>別人的</small>' : ''));
  const kw = wideRoot(k), o = OB[kw];   // 寬物件的其餘格：說本體那格的物件
  if (o && ODEF[o].n && !nodeHidden(kw) && !(S.plants[kw] > S.t && o !== O.BERRY)) {
    let n = ODEF[o].n;
    if (o === O.DOOR) {
      const ds = S.doors[k], L = lockFor(k), b = BLD[DOORS[k].b];
      if (!DOORS[k].inner && SHOPS[b.id] && !isOpen(b.id)) n += ` <small>${esc(b.n)} · ${esc(closedTag(b.id))}${!(ds && ds.o) && L > 0 ? ` · 撬鎖 ${L}` : ''}</small>`;   // 店關著：門鎖著也先寫幾點開（7N）
      else if (!(ds && ds.o) && L > 0) n += ` <small>上鎖（撬鎖 ${L}）</small>`;
      else if (!DOORS[k].inner && SHOPS[b.id]) n += ` <small>${esc(b.n)} · ${isOpen(b.id) ? '營業中' : esc(closedTag(b.id))}</small>`;   // 店門：打烊時寫開門時間
    } else { const h = objHint(k); if (h) n += `\n<small>${esc(hintLine(h))}</small>`; }   // 能做什麼與現在的狀態（hint.js）
    out.push(n);
  }
  return out.join('\n');
}
$('bar').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) { action(b.dataset.a); b.blur(); } });
$('dpad').addEventListener('pointerdown', (ev) => { const b = ev.target.closest('button'); if (!b) return; ev.preventDefault(); const d = b.dataset.d.split(',').map(Number); if (!d[0] && !d[1]) { action('wait'); return; } held = d; heldAtk = false; heldCode = 'pad'; if (canAct() && !playerBusy(performance.now())) doMove(d, false); });
for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('dpad').addEventListener(t, () => { if (heldCode === 'pad') held = null; });
logEl.addEventListener('click', () => { logEl.classList.toggle('open'); UI.log(); });
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(); });
addEventListener('pagehide', () => { if (S) save(); });

// 從你這裡走得到的格子裡，離 (tx, ty) 最近的一格（直線距離，一樣近挑路短的）
function nearReach(tx, ty) {
  const seen = new Set([K(P.x, P.y)]), q = [[P.x, P.y]]; let best = null, bd = 1e9;
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = Math.abs(x - tx) + Math.abs(y - ty); if (d < bd) { bd = d; best = q[i]; }
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy, k = K(nx, ny); if (!seen.has(k) && passable(nx, ny) && (outdoors() || SEEN[k])) { seen.add(k); q.push([nx, ny]); } } }
  return best;
}
function autoStep() {
  const a = auto; if (!a.path.length) { auto = null; return; }
  const nk = a.path[a.path.length - 1], nx = nk % MW, ny = (nk / MW) | 0, dx = nx - P.x, dy = ny - P.y;
  if (Math.abs(dx) + Math.abs(dy) !== 1) { auto = null; return; }
  const last = a.path.length === 1, e = entAt(nx, ny);
  if (e && !last && !e.follow && !a.wait) {   // 有人擋路：繞得過去就繞（多走八步以內）
    const t = a.path[0]; FP_AVOID = nk; const alt = findPath(null, P.x, P.y, t % MW, (t / MW) | 0, MW * MH); FP_AVOID = -1;
    if (alt && alt.length && alt.length <= a.path.length + 8) { a.path = alt; a.wait = 1; return; }
  }
  if (e && !last && !e.follow) { if (++a.wait > 3) { auto = null; log(`${eName(e)}擋在路上，停下了。`); return; } waitTurn(); return; }
  if (!a.danger && dangerNear()) { auto = null; log('附近有敵人，停下了。', 'bad'); return; }
  a.path.pop(); const moved = tryMove(dx, dy, false);
  if (auto === a && (!moved || !a.path.length)) auto = null;
}
function frame(now) {
  NOW = now; requestAnimationFrame(frame); if (!S) return;
  if (canAct() && !playerBusy(now) && now - lastAct >= (typeof stepGap === 'function' ? stepGap() : 118)) {   // 騎馬時連走得快（mount.js）
    if (held) { lastAct = now; auto = null; tryMove(held[0], held[1], heldAtk); }
    else if (auto) { lastAct = now; autoStep(); }
  }
  lvFrame(now);   // 世界鐘（live.js）
  draw(now);
}

/* ---------- 啟動 ---------- */
function start(data) {
  buildWorld(); mini.width = MW; mini.height = MH; buildObjSprites(); buildTownSprites(); buildWildSprites(); buildSwampSprites(); renderGround(); buildMini();
  FLOWERS.length = 0; FIREFLY.length = 0;
  for (let k = 0, n = 0; k < MW * MH; k++) if (OB[k] === O.FLOWER && n++ % 5 === 0 && FLOWERS.length < 22) FLOWERS.push([k % MW, (k / MW) | 0]);
  for (let i = 0; FIREFLY.length < 46 && i < 400; i++) { const x = (h2(i, 1, 70) * MW) | 0, y = (h2(i, 2, 70) * MH) | 0, k = K(x, y); if (BIN[k] < 0 && (GR[k] === G.GRASS || GR[k] === G.DGRASS || GR[k] === G.SAND)) FIREFLY.push([x * 16 + 8, y * 16 + 4]); }
  let fresh = false, bad = false;
  const tryLoad = (o) => { try { return loadState(o); } catch (e) { console.error('讀檔失敗', e); return false; } };   // 包著 loadState 的系統丟錯也不能讓開機停掉
  if (!(data && data.S && tryLoad(data.S))) { let sv = null; try { sv = localStorage.getItem(SAVE_KEY); } catch (e) { sv = null; }
    if (!(sv && tryLoad(sv))) { if (sv) { bad = true; try { localStorage.setItem(SAVE_KEY + '.bad', sv); console.warn(`讀不進來的存檔另存在 localStorage「${SAVE_KEY}.bad」`); } catch (e) { console.error('讀不進來的存檔另存失敗', e); } } newGame(); fresh = true; } }   // 讀不進來的存檔另存一份，不悄悄蓋掉（7L）
  applyPreview(); resize(); refreshHUD(); UI.log();
  if (S.over) UI.death();
  else if (P.law && P.law.case) UI.jail();
  else if (S.arrest) { const g = S.ents.find(e => e.id === S.arrest && !e.dead); if (g) UI.arrest(g); else S.arrest = null; }
  else if (fresh) helpPanel(true);
  else if (!P.look && !window.ACT_FAST && !window.NO_TUT && !S.flags.pcTip) { S.flags.pcTip = 1; log('想換男女、樣子、名字：按 H，選「開新局」。', 'sys'); }
  if (bad) log(`上次的存檔讀不進來（可能是版本太舊或檔案壞了），只好重新開始。原檔另外留了一份，沒有蓋掉。`, 'bad');
  requestAnimationFrame(frame);
}
if (window.claude && window.claude.hot && window.claude.hot.snapshot) window.claude.hot.snapshot(() => (S ? { S: JSON.parse(serialize()) } : {}));
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
