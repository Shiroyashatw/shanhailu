/* 《山海錄》DEV-ATB-1 戰鬥行動條：規則層（SPEC-ATB v0.1.3＋重啟對照 2026-11-29）
 * 只放不碰遊戲狀態的規則：參數與行動表（D.ATB）、速度壓縮、誰先出手、推演順序、等待式推進、失衡換成條。
 * 出手效果（strike、enemyAct、持續傷害）仍在 game.js，由 advance() 的 H 掛點呼叫。
 * 單位：{ who: 'you'｜敵人 idx, no: 敵人編號（idx+1）, o: 帶條值 b 的物件, v: 有效速度 }；不寫死只有一個「你」以外的單位數。
 */
(function () {
  'use strict';
  const D = window.SHL_DATA;
  const A = (D.ATB = {
    K: 0.5, MIN: 6, MAX: 16, // 有效速度 = clamp(10 + (速度 − 10) × K, MIN, MAX)（§3.1）
    FULL: 100, BEAT: 10, // 條滿 100；1 拍＝10 刻（§5.1）
    START_MAX: 40, // 一般開場敵人起始條 ri(0, 40)（§4.2）
    STAG_B: -50, // 失衡：b = −50；多手失衡、昏睡 N 手＝−50 − 100×(N−1)（§5.3 第 9 列、R.2 第 12 項）
    FIRST_CUT: 25, FIRST_MIN: 50, // 長兵 25 先制：第 1 手的 W −25，最低 50（§4.3）
    FOE_W: 100, // 敵人所有意圖一律 W=100（Q-ATB-2 甲）
    // 行動表：w＝後搖（出手後 b = 100 − w）。use＝耗用（之後的 MP 等，例 { mp: 3 }）、cast＝吟唱（出手前再多等的條值、可被打斷）：
    // 兩欄給 SPEC-MAGIC 留位置，現有行動都不填＝不耗、不吟唱；沒列的行動＝w 100（§9.2 第 3 條）。
    ACT: {
      attack: { w: 100 }, wait: { w: 60 }, item: { w: 70 }, defend: { w: 80 }, retreat: { w: 120 }, // retreat＝撤退失敗
      t_grapple: { w: 80 }, t_bash: { w: 90 }, t_evade: { w: 70 }, yaying: { w: 70 },
      t_thrust: { w: 100 }, t_slash: { w: 100 }, t_sweep: { w: 100 }, t_aim: { w: 100 },
      t_quake: { w: 115 }, t_inner: { w: 115 }, pozhen: { w: 120 }, t_volley: { w: 120 }, t_execute: { w: 125 }, t_cleave: { w: 130 }, beng: { w: 140 },
    },
  });
  const EPS = 1e-9;
  const vOf = (raw) => Math.min(A.MAX, Math.max(A.MIN, 10 + (raw - 10) * A.K));
  function act(id) { const a = A.ACT[id] || {}; return { w: a.w === undefined ? 100 : a.w, use: a.use || {}, cast: a.cast || 0 }; }
  const tOf = (u) => Math.max(0, (A.FULL - u.o.b) / u.v);
  // 同刻平手：你先 → 有效速度高者 → 編號小者（§8.3；比的是真實 b 算出的時間，不夾 0）
  function before(a, b) {
    if (a.who === 'you' || b.who === 'you') return a.who === 'you' && b.who !== 'you';
    if (Math.abs(a.v - b.v) > EPS) return a.v > b.v;
    return a.no < b.no;
  }
  function next(us) {
    let k = 0;
    for (let i = 1; i < us.length; i++) { const ta = tOf(us[i]), tb = tOf(us[k]); if (ta < tb - EPS || (Math.abs(ta - tb) <= EPS && before(us[i], us[k]))) k = i; }
    return k;
  }
  // 條往前走 dt 刻；失衡的單位條回到 0 就算站穩
  function move(us, dt) { us.forEach((u) => { u.o.b += u.v * dt; if (u.o.sb && u.o.b >= -EPS) u.o.sb = false; }); }
  // 推演接下來的出手（§8.1）：至少 n 次，且延伸到你的下一次出現；你的下一手用 wYou，之後假設普攻
  function predict(us, wYou, n) {
    const st = us.map((u) => ({ who: u.who, no: u.no, v: u.v, o: { b: u.o.b } }));
    const out = []; let T = 0, yc = 0;
    for (let g = 0; g < 200 && st.length && (out.length < (n || 8) || yc < 2); g++) {
      const u = st[next(st)], dt = tOf(u);
      st.forEach((x) => (x.o.b += x.v * dt)); T += dt;
      out.push({ who: u.who, no: u.no, v: u.v, t: Math.round(T * 100) / 100 });
      if (u.who === 'you') { yc++; u.o.b = A.FULL - (yc === 1 ? wYou : 100); } else u.o.b = A.FULL - A.FOE_W;
    }
    return out;
  }
  // 等待式推進（§6.1 第 6 步）：跑到「你的條最先滿」或戰鬥結束。整拍邊界先於同刻出手（§5.3 第 16 列）。
  // H：units() 存活單位；beat() 結算一拍；act(u) 敵人出手；後兩者回傳 true＝戰鬥結束。回傳 true＝停在等你輸入。
  function advance(X, H) {
    for (let g = 0; g < 9999; g++) {
      const us = H.units(); if (us.length < 2) return true;
      const u = us[next(us)], dt = tOf(u), nb = (X.beats + 1) * A.BEAT;
      if (nb <= X.T + dt + EPS) { move(us, nb - X.T); X.T = nb; X.beats++; if (H.beat()) return false; continue; }
      move(us, dt); X.T += dt; u.o.b = A.FULL;
      if (u.who === 'you') return true;
      if (H.act(u)) return false;
    }
    return true; // shortcut: 防呆上限（9999 次出手），正常戰鬥碰不到
  }
  // 失衡換成條：e.stag＝待換的手數（招式、藥油、設陷照舊寫這個欄位）→ b，換完歸 0；e.sb＝失衡中（條回到 0 前）。
  // 開場疊在起始條上（Q-R2 甲：設陷＋追獵＝−150）；戰鬥中是「設定」，原本更低就維持
  function stagger(e, open) {
    if (!(e.stag > 0)) return false;
    const d = A.STAG_B - 100 * (e.stag - 1);
    e.b = open ? Math.min(e.b, 0) + d : Math.min(e.b, d);
    e.stag = 0; e.sb = true; return true;
  }
  window.SHL_ATB = { vOf, act, next, predict, advance, stagger };
})();
