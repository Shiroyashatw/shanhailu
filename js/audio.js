/* 《山海錄》P-08 音樂播放（依據：mumi 21:54 決定與 P-08 方案）。設定與選曲規則在 js/audio_config.js；包的格式在 audio/README.md。
 * 只讀遊戲狀態（G.on 回呼＋每 250 毫秒看一次趕路演出有沒有播完），不改 S、不動存檔、不用 S.rng。
 * 任何失敗（沒有 AudioContext、fetch 404、包壞、解碼失敗）都靜默略過，遊戲照常。?audio=0＝整個關掉（不載包、不建 AudioContext）。 */
window.SHL_AUDIO = (function () {
  'use strict';
  if (typeof document === 'undefined') return null; // tools/sim_pit.js、sim_evil.js 在 Node 裡照 index.html 全部載入：沒有畫面就不做事
  const CFG = window.SHL_AUDIO_CONFIG, G = window.SHL, D = window.SHL_DATA, TM = window.SHL_TIME;
  const KEY = 'shl-audio', XOR = 'shanhailu-bgm-v1';
  const OFF = /[?&]audio=0(&|$)/.test(location.search);

  // ================= 音量（localStorage「shl-audio」） =================
  const vol = Object.assign({}, CFG.VOLUME);
  const num = (x, d) => (typeof x === 'number' && x >= 0 && x <= 1 ? x : d);
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) { vol.master = num(v.master, vol.master); vol.music = num(v.music, vol.music); vol.muted = !!v.muted; } } catch (e) { /* 私密視窗或內容壞了：照預設 */ }
  const eff = () => (vol.muted ? 0 : vol.master * vol.music);
  function setVol() { if (out) out.gain.value = eff(); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch (e) { /* 存不了就只在這次有效 */ } }

  let ctx = null, out = null;
  try { const AC = window.AudioContext || window.webkitAudioContext; if (!OFF && AC) { ctx = new AC(); out = ctx.createGain(); out.gain.value = eff(); out.connect(ctx.destination); } } catch (e) { ctx = null; }

  // ================= 載包、解混淆、解碼 =================
  const packs = {}; // 包名 → 'loading'｜'ready'｜'failed'
  const ogg = {};   // 曲目 id → 解混淆後的位元組（只在記憶體）
  const bufs = {};  // 曲目 id → AudioBuffer｜'wait'｜'bad'；只留目前與上一首（解開的 PCM 很大）
  const str4 = (u8, o) => String.fromCharCode(u8[o], u8[o + 1], u8[o + 2], u8[o + 3]);
  const jobs = {};  // 包名 → 載入中／載完的 Promise（預載與現抓共用，同一包不重抓）
  // pre＝背景預載：失敗就把這包清掉，交回現行流程到時再現抓一次（那次再失敗才標 failed，不無限重試）
  function loadPack(name, pre) {
    if (!ctx) return Promise.resolve();
    if (jobs[name]) return jobs[name];
    packs[name] = 'loading';
    return (jobs[name] = fetch('audio/bgm-' + name + '.bin').then((r) => { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }).then((ab) => {
      const u8 = new Uint8Array(ab), dv = new DataView(ab);
      if (str4(u8, 0) !== 'SHLB' || dv.getUint16(4, true) !== 1) throw new Error('fmt');
      const n = dv.getUint32(8, true), got = {};
      JSON.parse(new TextDecoder().decode(u8.subarray(12, 12 + n))).tracks.forEach((t) => {
        const b = u8.slice(12 + n + t.off, 12 + n + t.off + t.len);
        for (let i = 0; i < b.length; i++) b[i] ^= XOR.charCodeAt(i % XOR.length);
        if (b.length !== t.len || str4(b, 0) !== 'OggS') throw new Error('ogg');
        got[t.id] = b;
      });
      Object.assign(ogg, got); packs[name] = 'ready'; tick();
    }).catch(() => { if (pre) { delete packs[name]; delete jobs[name]; } else packs[name] = 'failed'; }));
  }
  // mumi 23:41：boot／town 載好、進遊戲之後，趁空檔依序預載其餘的包（一次一包），第一次進地圖、戰鬥、地城不再先安靜一下。
  // 只抓包、解混淆放進 ogg；不先解碼（解開的 PCM 一首可達 80 MB，bufs 本來就只留兩首）
  let preStarted = false;
  const idle = (f) => (window.requestIdleCallback ? window.requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 200));
  function preload() {
    CFG.PRELOAD.reduce((p, name) => p.then(() => new Promise(idle)).then(() => loadPack(name, true)), Promise.resolve());
  }
  function decode(id) {
    if (bufs[id] || !ogg[id]) return;
    bufs[id] = 'wait';
    const done = (b) => { bufs[id] = b || 'bad'; tick(); };
    // shortcut: 只用回傳 Promise 的 decodeAudioData；只支援回呼版的舊瀏覽器會沒有音樂，要支援時再補回呼
    Promise.resolve().then(() => ctx.decodeAudioData(ogg[id].slice().buffer)).then(done, () => done(null));
  }

  // ================= 播放：一首曲子＝一個 voice（自己的淡入淡出增益），裡面一段一段接 =================
  const curve = (f) => { const a = new Float32Array(33); for (let i = 0; i < 33; i++) a[i] = f((i / 32) * Math.PI / 2); return a; };
  const C_IN = curve(Math.sin), C_OUT = curve(Math.cos); // equal-power
  let cur = { id: null, voice: null, fade: null, due: 0 }; // 該播的曲；voice＝null 表示還沒出聲（沒解鎖、包還在載）
  let fading = [];   // 正在淡出的舊 voice
  const log = [];    // 最近的切換紀錄（給測試）
  const mem = {};    // CFG.pick 的記憶
  let unlocked = false, gestured = false;

  // 淡入淡出自己算（不讀 AudioParam.value：各瀏覽器在排程中回傳的值不一致）
  function level(v) { const f = v.f, t = ctx.currentTime; return t <= f.t0 ? f.a : t >= f.t1 ? f.b : f.a + (f.b - f.a) * (t - f.t0) / (f.t1 - f.t0); }
  function ramp(v, to, sec, delay) {
    const now = ctx.currentTime, a = level(v), t0 = now + (delay || 0), g = v.g.gain;
    v.f = { a, b: to, t0, t1: t0 + sec };
    g.cancelScheduledValues(now); g.setValueAtTime(a, now); g.setValueAtTime(a, t0); g.linearRampToValueAtTime(to, t0 + Math.max(sec, 0.01));
  }
  function spawn(v, buf, when, first) {
    when = Math.max(when, ctx.currentTime);
    const d = buf.duration, X = Math.min(v.mode === 'title' ? CFG.TITLE_TAIL : CFG.LOOP_XFADE, d * 0.45);
    const s = ctx.createBufferSource(), sg = ctx.createGain();
    s.buffer = buf; s.connect(sg); sg.connect(v.g);
    if (v.mode === 'loop') { if (!first) sg.gain.setValueCurveAtTime(C_IN, when, X); sg.gain.setValueCurveAtTime(C_OUT, when + d - X, X); } // 尾端重疊 X 秒接回開頭
    if (v.mode === 'title') { sg.gain.setValueAtTime(1, when + d - X); sg.gain.linearRampToValueAtTime(0, when + d); }                       // 尾端淡出到靜音再重播
    s.onended = () => { v.srcs.splice(v.srcs.indexOf(s), 1); sg.disconnect(); if (v.mode === 'once') v.done = true; };
    s.start(when); v.srcs.push(s); v.starts.push(when);
    if (v.mode === 'once') return;
    const next = when + d - (v.mode === 'loop' ? X : 0);
    v.timer = setTimeout(() => spawn(v, buf, next), Math.max(0, (next - ctx.currentTime - 2) * 1000)); // 提前 2 秒排下一段
  }
  function start(id, buf, fadeIn, delay) {
    const v = { id, g: ctx.createGain(), srcs: [], timer: 0, kill: 0, done: false, starts: [], mode: CFG.modeOf(id), f: { a: fadeIn > 0 ? 0 : 1, b: 0, t0: 0, t1: 0 } };
    v.f.b = v.f.a; v.g.gain.value = v.f.a; v.g.connect(out);
    if (fadeIn > 0) ramp(v, 1, fadeIn, delay);
    spawn(v, buf, ctx.currentTime + 0.03 + delay, true);
    return v;
  }
  function stop(v, sec) {
    clearTimeout(v.timer); clearTimeout(v.kill);
    ramp(v, 0, sec);
    if (fading.indexOf(v) < 0) fading.push(v);
    v.kill = setTimeout(() => { v.srcs.slice().forEach((s) => { try { s.stop(); } catch (e) { /* 還沒開始的 */ } }); v.g.disconnect(); fading.splice(fading.indexOf(v), 1); }, sec * 1000 + 80);
  }
  function change(id, f) {
    const now = ctx.currentTime;
    fading.forEach((v) => stop(v, Math.min(0.2, Math.max(0, v.f.t1 - now)))); // 淡到一半又切：更早的那軌 0.2 秒內收掉，不疊多軌
    log.push({ from: cur.id, to: id, out: f.out, in: f.in, delay: f.delay || 0, at: now, fromGain: cur.voice ? level(cur.voice) : 0 });
    if (log.length > 40) log.shift();
    if (cur.voice) stop(cur.voice, f.out); // 從目前音量接著淡
    cur = { id, voice: null, fade: f, due: now + (f.delay || 0) };
  }

  // ================= 讀遊戲狀態 → 該播哪首 =================
  function festOn(S) {
    const SE = window.SHL_SEASON; if (!SE || !SE.isOn() || !D.SEASON) return false;
    return CFG.FESTS.some((id) => {
      if (!SE.festSpan(id, S.t)) return false;
      const F = D.SEASON.FEST.find((x) => x.id === id);
      // where＝地點 id 或該地的建築 id：人在那個地點才蓋；認不出的 where 就當成「進行中就蓋」
      return !F || !F.where || F.where.some((w) => w === S.loc || (D.BUILDINGS[w] ? D.BUILDINGS[w].place === S.loc : !D.NODES[w]));
    });
  }
  function tick() {
    if (!ctx) return;
    const S = G.state; if (!S) return;
    try {
      const trip = !!(window.SHL_TRIP && window.SHL_TRIP.playing()); // 趕路演出中：狀態已經結算到終點，音樂先當成還在路上
      const c = { scene: trip ? 'map' : S.scene, dead: !trip && (!!S.dead || S.scene === 'dead'), night: TM.phaseOf(S.t) === 'night', day: TM.dayOf(S.t), loc: S.loc, fest: festOn(S) };
      if (c.dead || CFG.TITLE_SCENES.indexOf(c.scene) < 0) loadPack('town'); // 開局後才載鎮上的包
      if (!preStarted && packs.town === 'ready') { preStarted = true; preload(); }
      const id = CFG.pick(c, mem, Math.random);
      if (id && id !== cur.id) change(id, mem.fade);
      if (!cur.id || cur.voice) return;
      loadPack(CFG.byId(cur.id).pack); decode(cur.id);
      const b = bufs[cur.id];
      if (!unlocked || !b || b === 'wait' || b === 'bad') return;
      cur.voice = start(cur.id, b, cur.fade.in, Math.max(0, cur.due - ctx.currentTime));
      Object.keys(bufs).forEach((k) => { if (k !== cur.id && k !== log[log.length - 1].from) delete bufs[k]; });
    } catch (e) { /* 音樂出錯不影響遊戲 */ }
  }

  // ================= 解鎖：第一次 pointerdown／keydown 才出聲 =================
  let hintEl = null;
  function hint(on) {
    if (on && !hintEl) { hintEl = document.createElement('div'); hintEl.className = 'aud-hint'; hintEl.setAttribute('data-testid', 'audio-hint'); hintEl.textContent = '點一下開啟聲音'; document.body.appendChild(hintEl); }
    if (!on && hintEl) { hintEl.remove(); hintEl = null; }
  }
  function check() {
    if (unlocked || !gestured) return;
    if (ctx.state !== 'running') return hint(true);
    unlocked = true; hint(false);
    window.removeEventListener('pointerdown', gesture, true); window.removeEventListener('keydown', gesture, true);
    tick();
  }
  function gesture() {
    gestured = true;
    try { const p = ctx.resume(); if (p && p.then) p.then(check, check); } catch (e) { /* 照下面的檢查顯示提示 */ }
    setTimeout(check, 400);
  }
  if (ctx) {
    window.addEventListener('pointerdown', gesture, true); window.addEventListener('keydown', gesture, true);
    ctx.onstatechange = check;
    loadPack('boot');
    G.on(tick);
    setInterval(tick, 250);
  }

  // ================= 選單：音量、靜音、音樂署名 =================
  let creditsOpen = false;
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const linked = (s) => esc(s).replace(/https:\/\/[^\s()（）]+/g, (u) => '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>');
  const pct = (k) => Math.round(vol[k] * 100);
  const slider = (k, label) => '<label>' + label + ' <input type="range" min="0" max="100" step="1" value="' + pct(k) + '" data-audio="' + k + '" data-testid="audio-' + k + '"> <span class="aud-num" data-audio-num="' + k + '">' + pct(k) + '</span></label>';
  const muteTx = () => '靜音：' + (vol.muted ? '開' : '關');
  function menuHtml() {
    let h = '<div class="aud" data-testid="audio-menu"><p><b>音樂</b>　' + slider('master', '主音量') + '　' + slider('music', '音樂音量') + '</p>'
      + '<p><button class="btn" data-audio="mute" data-testid="audio-mute">' + muteTx() + '</button> <button class="btn" data-audio="credits" data-testid="audio-credits-btn">音樂署名</button></p>'
      + '<div class="aud-credits" data-testid="audio-credits"' + (creditsOpen ? '' : ' hidden') + '>';
    CFG.CREDITS.forEach((sec) => { h += '<h3>' + sec[0] + '</h3><ul>' + sec[1].map((id) => '<li>' + linked(CFG.byId(id).credit) + '</li>').join('') + '</ul>'; });
    return h + '</div></div>';
  }
  // 不走 G.emit：整頁重畫會把拖到一半的滑桿換掉
  document.addEventListener('input', (e) => {
    const k = e.target && e.target.getAttribute && e.target.getAttribute('data-audio'); if (k !== 'master' && k !== 'music') return;
    vol[k] = num(e.target.value / 100, vol[k]); setVol();
    const n = document.querySelector('[data-audio-num="' + k + '"]'); if (n) n.textContent = pct(k);
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button[data-audio]'); if (!b) return;
    if (b.getAttribute('data-audio') === 'mute') { vol.muted = !vol.muted; setVol(); b.textContent = muteTx(); }
    else { creditsOpen = !creditsOpen; const box = document.querySelector('.aud-credits'); if (box) box.hidden = !creditsOpen; }
  });

  return {
    menuHtml,
    // 唯讀，只給測試
    state: () => ({
      enabled: !!ctx, ctx: ctx ? ctx.state : null, unlocked, track: cur.id,
      playing: !!(cur.voice && !cur.voice.done), gain: cur.voice ? level(cur.voice) : 0, starts: cur.voice ? cur.voice.starts.slice(-4) : [], now: ctx ? ctx.currentTime : 0,
      fading: ctx ? fading.map((v) => ({ id: v.id, gain: level(v) })) : [],
      packs: Object.assign({}, packs), vol: Object.assign({}, vol), volume: eff(), out: out ? out.gain.value : 0, log: log.slice(),
    }),
  };
})();
