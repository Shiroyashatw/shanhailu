'use strict';
/* V2-HD 音樂與音效。曲目表、署名、選曲規則讀舊版 js/audio_config.js（window.SHL_AUDIO_CONFIG，不修改），包的格式照 audio/README.md；
 * 播放的做法照舊版 js/audio.js（一首曲子一個 voice、尾端 equal-power 交疊接回、換情境淡入淡出）。
 * 音效是程式合成的短音，全部走 sfx(name)；掛在別人的函式外面包一層（最下面），不在別的檔裡插。
 * 第一次點擊或按鍵後才建 AudioContext、才出聲。任何失敗（沒有 Web Audio、讀不到包、解碼失敗）都安靜地略過。
 * 不出聲的情況：網址 ?audio=0（整個關掉）；測試（window.ACT_FAST）預設不建 AudioContext、不抓包，除非 window.SND_TEST 為真；
 * file:// 底下瀏覽器不准讀旁邊的檔，不抓包（只有音效），網址加 ?audio=1 硬要抓。 */
const SND = (() => {
  const CFG = window.SHL_AUDIO_CONFIG, KEY = 'shl-audio', XOR = 'shanhailu-bgm-v1', qs = location.search;
  const OFF = /[?&]audio=0(&|$)/.test(qs) || !CFG || (window.ACT_FAST && !window.SND_TEST);
  const NOPACK = location.protocol === 'file:' && !/[?&]audio=1(&|$)/.test(qs);
  const vol = { master: 1, music: 0.8, sfx: 0.35, muted: false };   // 音效預設偏小
  const num = (x, d) => (typeof x === 'number' && x >= 0 && x <= 1 ? x : d);
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v) { for (const k of ['master', 'music', 'sfx']) vol[k] = num(v[k], vol[k]); vol.muted = !!v.muted; } } catch (e) { /* 私密視窗或內容壞了：照預設 */ }
  let ctx = null, mus = null, fxg = null, unlocked = false;
  function setVol(save) {
    if (ctx) { mus.gain.value = vol.muted ? 0 : vol.master * vol.music; fxg.gain.value = vol.muted ? 0 : vol.master * vol.sfx; }
    if (save) try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch (e) { /* 存不了就只在這次有效 */ }
  }

  /* ---------- 載包、解混淆、解碼（舊版 loadPack、decode） ---------- */
  const packs = {}, ogg = {}, bufs = {};
  const str4 = (u, o) => String.fromCharCode(u[o], u[o + 1], u[o + 2], u[o + 3]);
  function loadPack(name) {
    if (packs[name]) return; if (NOPACK) { packs[name] = 'skip'; return; }
    packs[name] = 'loading';
    let p; try { p = fetch('../audio/bgm-' + name + '.bin'); } catch (e) { packs[name] = 'failed'; return; }
    p.then(r => { if (!r.ok) throw new Error('http'); return r.arrayBuffer(); }).then(ab => {
      const u8 = new Uint8Array(ab), dv = new DataView(ab);
      if (str4(u8, 0) !== 'SHLB' || dv.getUint16(4, true) !== 1) throw new Error('fmt');
      const n = dv.getUint32(8, true), got = {};
      for (const t of JSON.parse(new TextDecoder().decode(u8.subarray(12, 12 + n))).tracks) {
        const b = u8.slice(12 + n + t.off, 12 + n + t.off + t.len);
        for (let i = 0; i < b.length; i++) b[i] ^= XOR.charCodeAt(i % XOR.length);
        if (b.length !== t.len || str4(b, 0) !== 'OggS') throw new Error('ogg');
        got[t.id] = b;
      }
      Object.assign(ogg, got); packs[name] = 'ready'; tick();
    }).catch(() => { packs[name] = 'failed'; });
  }
  function decode(id) {
    if (bufs[id] || !ogg[id]) return; bufs[id] = 'wait';
    const done = (b) => { bufs[id] = b || 'bad'; tick(); };
    Promise.resolve().then(() => ctx.decodeAudioData(ogg[id].slice().buffer)).then(done, () => done(null));
  }

  /* ---------- 播放（舊版 audio.js 的 voice：淡入淡出自己算、循環尾端交疊） ---------- */
  const curve = (f) => { const a = new Float32Array(33); for (let i = 0; i < 33; i++) a[i] = f((i / 32) * Math.PI / 2); return a; };
  let C_IN, C_OUT, cur = { id: null, voice: null, fade: null, due: 0 }, fading = [];
  const mem = {}, hist = [];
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
    if (v.mode === 'loop') { if (!first) sg.gain.setValueCurveAtTime(C_IN, when, X); sg.gain.setValueCurveAtTime(C_OUT, when + d - X, X); }
    if (v.mode === 'title') { sg.gain.setValueAtTime(1, when + d - X); sg.gain.linearRampToValueAtTime(0, when + d); }
    s.onended = () => { v.srcs.splice(v.srcs.indexOf(s), 1); sg.disconnect(); if (v.mode === 'once') v.done = true; };
    s.start(when); v.srcs.push(s);
    if (v.mode === 'once') return;
    const next = when + d - (v.mode === 'loop' ? X : 0);
    v.timer = setTimeout(() => spawn(v, buf, next), Math.max(0, (next - ctx.currentTime - 2) * 1000));   // 提前 2 秒排下一段
  }
  function start(id, buf, fadeIn, delay) {
    const v = { id, g: ctx.createGain(), srcs: [], timer: 0, kill: 0, done: false, mode: CFG.modeOf(id), f: { a: fadeIn > 0 ? 0 : 1, b: 0, t0: 0, t1: 0 } };
    v.f.b = v.f.a; v.g.gain.value = v.f.a; v.g.connect(mus);
    if (fadeIn > 0) ramp(v, 1, fadeIn, delay);
    spawn(v, buf, ctx.currentTime + 0.03 + delay, true);
    return v;
  }
  function stop(v, sec) {
    clearTimeout(v.timer); clearTimeout(v.kill); ramp(v, 0, sec);
    if (!fading.includes(v)) fading.push(v);
    v.kill = setTimeout(() => { for (const s of v.srcs.slice()) try { s.stop(); } catch (e) { /* 還沒開始的 */ } v.g.disconnect(); fading.splice(fading.indexOf(v), 1); }, sec * 1000 + 80);
  }
  function change(id, f) {
    const now = ctx ? ctx.currentTime : 0;
    if (ctx) for (const v of fading) stop(v, Math.min(0.2, Math.max(0, v.f.t1 - now)));
    hist.push({ from: cur.id, to: id }); if (hist.length > 40) hist.shift();
    if (cur.voice) stop(cur.voice, f.out);
    cur = { id, voice: null, fade: f, due: now + (f.delay || 0) };
  }

  /* ---------- 情境：讀第二版的狀態，交給舊版的選曲 CFG.pick（標題、城鎮日夜、野外日夜、戰鬥、地城與墳場、節慶、死亡） ---------- */
  let dangerT = -1e9;
  function scene() {
    const now = performance.now();
    if (typeof dangerNear === 'function' && dangerNear()) dangerT = now;
    const title = !!PANEL && !!panelEl.querySelector('.title-art');   // 開局的歡迎頁（panels.js helpPanel(true)）
    const grave = typeof regionName === 'function' && regionName(P.x, P.y) === '窯外墳場';
    const out = MAPS[mapId()].out, town = inTown(P.x, P.y);
    const sc = S.over ? 'dead' : title ? 'origin' : now - dangerT < 3000 ? 'combat' : !out ? 'dungeon' : town ? 'town' : 'wild';   // 戰鬥：附近有看得到你的敵人，離開 3 秒才算打完
    const fest = town && typeof festOf === 'function' && !!festOf(S.t) && festOf(S.t).F.id !== 'fest_shenzhui';   // 神墜日不奏樂（fest2.js）
    return { scene: sc, dead: sc === 'dead', night: SHL_TIME.phaseOf(S.t) === 'night', day: day(), loc: grave ? 'fenchang' : '', fest };
  }
  // 看數字變了就響的（不管哪一條路）：銀兩進出、委託與心事了結、清晨與黃昏（雞鳴、暮鼓）。換了一局（S 換了）先記下來不響
  let was = null;
  const doneN = () => (S.quests || []).filter(q => q.status === 'done' || q.status === 'claimed').length + Object.values(S.heart || {}).reduce((a, h) => a + (h.st === 2 ? 1 : 0) + (h.i || 0), 0);
  function watch() {
    const now = { S, gold: P.gold, done: doneN(), ph: SHL_TIME.phaseOf(S.t) };
    if (was && was.S === S) {
      if (now.gold !== was.gold) sfx('coin');
      if (now.done > was.done) sfx('done');
      if (now.ph !== was.ph && MAPS[mapId()].out && (now.ph === 'dawn' || now.ph === 'dusk')) sfx(now.ph);
    }
    was = now;
  }
  function tick() {
    if (OFF || !S || !P) return;
    try {
      watch();
      if (ctx && unlocked) ambient();
      const c = scene(), id = CFG.pick(c, mem, Math.random);
      if (id && id !== cur.id) change(id, mem.fade);
      if (!cur.id || cur.voice) return;
      loadPack(CFG.byId(cur.id).pack);
      if (!ctx || !unlocked) return;
      decode(cur.id);
      const b = bufs[cur.id]; if (!b || b === 'wait' || b === 'bad') return;
      cur.voice = start(cur.id, b, cur.fade.in, Math.max(0, cur.due - ctx.currentTime));
      const prev = hist.length ? hist[hist.length - 1].from : null;
      for (const k of Object.keys(bufs)) if (k !== cur.id && k !== prev) delete bufs[k];   // 解開的 PCM 很大：只留目前與上一首
    } catch (e) { /* 音樂出錯不影響遊戲 */ }
  }

  /* ---------- 解鎖：第一次點擊、按鍵才建 AudioContext ---------- */
  function gesture() {
    if (OFF || unlocked) return;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        ctx = new AC(); mus = ctx.createGain(); fxg = ctx.createGain(); mus.connect(ctx.destination); fxg.connect(ctx.destination); setVol();
        C_IN = curve(Math.sin); C_OUT = curve(Math.cos);
      }
      const p = ctx.resume(), ok = () => { if (ctx.state === 'running') { unlocked = true; tick(); } };
      if (p && p.then) p.then(ok, () => {}); else ok();
    } catch (e) { ctx = null; }
  }
  if (!OFF) { addEventListener('pointerdown', gesture, true); addEventListener('keydown', gesture, true); setInterval(tick, 250); }
  // 分頁切到背景：整個停（音樂、環境音），回來再接著放
  document.addEventListener('visibilitychange', () => { if (!ctx || !unlocked) return; try { document.hidden ? ctx.suspend() : ctx.resume(); } catch (e) { /* 不支援就照放 */ } });

  /* ---------- 音效：程式合成（不另放音檔） ---------- */
  // 一段：[波形, 起頻, 終頻, 長度秒, 音量, 晚幾秒]；波形 'noise' 是白噪音（過帶通，起頻＝中心頻）。
  // 音量已經照離線量的響度對齊過（最響的 50 毫秒 RMS 都在同一個目標 ±6 dB 內，tests/sound.js 會量）；好事往上走、壞事往下走
  const FX = {
    swing: [['noise', 1800, 600, 0.12, 1.3]],
    hit: [['noise', 900, 300, 0.09, 0.721], ['square', 160, 70, 0.08, 0.316]],
    hurt: [['sawtooth', 220, 90, 0.18, 0.446], ['noise', 500, 200, 0.12, 0.446]],
    pick: [['triangle', 660, 990, 0.07, 0.536]],
    coin: [['square', 1320, 1320, 0.05, 0.274], ['square', 1760, 1760, 0.12, 0.274, 0.05]],
    door: [['noise', 300, 150, 0.2, 0.435], ['triangle', 110, 80, 0.15, 0.348]],
    seen: [['square', 880, 880, 0.08, 0.274], ['square', 660, 660, 0.12, 0.274, 0.09]],
    up: [['triangle', 523, 523, 0.1, 0.383], ['triangle', 659, 659, 0.1, 0.383, 0.09], ['triangle', 784, 784, 0.22, 0.383, 0.18]],
    open: [['triangle', 440, 620, 0.06, 0.44]],
    close: [['triangle', 620, 420, 0.06, 0.435]],
    thunder: [['noise', 140, 45, 1.8, 0.397], ['noise', 320, 90, 0.7, 0.199, 0.05], ['sine', 58, 34, 1.5, 0.221, 0.02]],   // 遠處滾過來的悶雷
    bolt: [['noise', 2600, 500, 0.12, 0.575], ['noise', 200, 45, 1.6, 0.575, 0.06], ['square', 72, 38, 0.5, 0.23, 0.04]],         // 劈在身邊：先一聲脆響再滾
    // 做事擊中的那一下（anim.js 在動作的擊中格叫）：砍＝篤、敲礦打鐵＝叮、挖＝沙、割＝唰、採＝窸窣、剝＝輕刮、澆＝滴
    chop: [['noise', 650, 260, 0.07, 0.631], ['triangle', 190, 95, 0.09, 0.451]],
    clink: [['triangle', 2300, 2100, 0.14, 0.341], ['square', 3400, 3300, 0.05, 0.136], ['noise', 3000, 1600, 0.03, 0.397]],
    dig: [['noise', 1300, 450, 0.13, 1.545]],
    swish: [['noise', 3800, 1600, 0.11, 0.984]],
    rustle: [['noise', 2800, 2000, 0.07, 1.168], ['noise', 2400, 1800, 0.05, 0.934, 0.06]],
    tap: [['noise', 1800, 1200, 0.04, 1.838]],
    drip: [['sine', 900, 1500, 0.06, 0.365], ['sine', 1100, 1700, 0.05, 0.243, 0.08]],
    // V2-7K 補的：撞到、落空、閃開、擋下、打倒、倒下、穿戴、做不成、吃喝、學會、了結、睡、換地方、釣魚、小遊戲、生火、雞鳴、暮鼓
    bump: [['triangle', 150, 70, 0.07, 0.505], ['noise', 350, 180, 0.05, 0.337]],
    miss: [['triangle', 420, 240, 0.09, 0.414]],
    dodge: [['triangle', 500, 820, 0.07, 0.446], ['noise', 1600, 3200, 0.07, 0.382]],
    block: [['triangle', 2200, 2000, 0.12, 0.358], ['square', 1100, 1000, 0.04, 0.205], ['noise', 3000, 2000, 0.04, 0.358]],
    kill: [['noise', 600, 120, 0.22, 0.334], ['sine', 140, 50, 0.25, 0.334]],
    die: [['sawtooth', 330, 110, 0.5, 0.325], ['sawtooth', 220, 55, 0.8, 0.325, 0.35]],
    equip: [['noise', 2600, 1800, 0.04, 0.504], ['triangle', 900, 1250, 0.07, 0.441, 0.03]],
    no: [['square', 220, 185, 0.06, 0.273], ['square', 175, 150, 0.09, 0.273, 0.07]],
    eat: [['sine', 260, 180, 0.07, 0.415], ['sine', 240, 160, 0.08, 0.415, 0.11]],
    learn: [['sine', 880, 1760, 0.3, 0.305], ['triangle', 1320, 1320, 0.2, 0.218, 0.1]],
    done: [['sine', 784, 784, 0.15, 0.297], ['sine', 1175, 1175, 0.4, 0.297, 0.12], ['triangle', 1568, 1568, 0.3, 0.099, 0.12]],
    sleep: [['sine', 523, 392, 0.3, 0.187], ['sine', 392, 330, 0.45, 0.187, 0.25]],
    go: [['noise', 500, 1400, 0.22, 1.4]],
    bite: [['sine', 400, 1000, 0.05, 0.518], ['noise', 1500, 600, 0.08, 0.414, 0.02]],
    good: [['triangle', 660, 660, 0.06, 0.395], ['triangle', 880, 880, 0.06, 0.395, 0.06], ['triangle', 1320, 1320, 0.16, 0.395, 0.12]],
    ok: [['triangle', 660, 660, 0.07, 0.444], ['triangle', 660, 660, 0.1, 0.444, 0.09]],
    bad: [['triangle', 440, 330, 0.1, 0.379], ['triangle', 294, 220, 0.18, 0.379, 0.1]],
    tick: [['triangle', 1200, 1200, 0.03, 0.636]],
    wrong: [['square', 160, 140, 0.1, 0.262]],
    fire: [['noise', 800, 2400, 0.3, 1.197], ['noise', 3000, 2500, 0.05, 0.798, 0.1], ['noise', 2800, 2200, 0.04, 0.798, 0.22]],
    crackle: [['noise', 3200, 2600, 0.03, 1.38]],   // 營火旁偶爾爆一下（環境）
    dawn: [['triangle', 700, 1100, 0.12, 0.236], ['triangle', 1100, 1300, 0.1, 0.236, 0.12], ['triangle', 1300, 800, 0.4, 0.236, 0.22]],   // 雞鳴
    dusk: [['sine', 110, 60, 0.35, 0.284], ['noise', 220, 120, 0.08, 0.189], ['sine', 110, 60, 0.35, 0.284, 0.55], ['noise', 220, 120, 0.08, 0.189, 0.55], ['sine', 110, 60, 0.5, 0.284, 1.1], ['noise', 220, 120, 0.08, 0.189, 1.1]]   // 暮鼓三聲
  };
  const GAP = 80, GAPS = { bump: 250, crackle: 0 };   // 同一個音多久內不重發（毫秒）：一回合裡五隻狼同時咬你只響一聲；撞牆按住不放不會連響
  let last = ''; const cnt = {}, lastAt = {}, calls = [];   // cnt：每種叫過幾次；calls：最近叫的 [名字, 毫秒, 有沒有真的發]（測試看）
  function noiseOf(c) { if (!c._nz) { const b = c._nz = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; } return c._nz; }
  function voice(c, out, L) {   // 在 c（AudioContext 或離線的）上排一個音效，接到 out
    const t0 = c.currentTime + 0.005;
    for (const [w, f0, f1, d, v, dl] of L) {
      const t = t0 + (dl || 0), g = c.createGain(); g.connect(out);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      let src;
      if (w === 'noise') {
        src = c.createBufferSource(); src.buffer = noiseOf(c); src.loop = true;   // 雷聲比噪音緩衝長
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(bp); bp.connect(g);
      } else { src = c.createOscillator(); src.type = w; src.frequency.setValueAtTime(f0, t); src.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(g); }
      src.onended = () => g.disconnect();
      src.start(t); src.stop(t + d + 0.02);
    }
  }
  function sfx(name) {
    const L = FX[name]; if (!L) return;
    const now = performance.now(), dup = now - (lastAt[name] || -1e9) < (GAPS[name] !== undefined ? GAPS[name] : GAP);
    last = name; cnt[name] = (cnt[name] || 0) + 1; if (!dup) lastAt[name] = now;
    calls.push([name, Math.round(now), !dup]); if (calls.length > 200) calls.shift();
    if (dup || !ctx || !unlocked || vol.muted || !vol.sfx) return;
    try { voice(ctx, fxg, L); } catch (e) { /* 出不了聲就算了 */ }
  }
  const hush = (name) => { lastAt[name] = performance.now(); };   // 接下來 80 毫秒內不響這一個（學會本事時不再響「素質 +1」）
  // 離線算一個音效（測試量長度、峰值、響度用）：不用解鎖、不出聲
  function offline(name) {
    const L = FX[name], d = Math.max(...L.map(s => s[3] + (s[5] || 0))) + 0.05, c = new OfflineAudioContext(1, Math.ceil(44100 * d), 44100);
    voice(c, c.destination, L); return c.startRendering();
  }

  /* ---------- 環境音：雨、風（合成的雜訊，很小聲），營火旁偶爾爆一下；走音效那條音量 ---------- */
  let amb = null;
  function ambBuild(c, out) {   // 一條循環雜訊分兩路：雨（高頻沙沙）、風（低頻、頻率慢慢飄）
    const src = c.createBufferSource(); src.buffer = noiseOf(c); src.loop = true;
    const mk = (type, f, q) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    const rain = c.createGain(), wind = c.createGain(), rb = mk('bandpass', 2800, 0.5), wb = mk('lowpass', 420, 6);
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 180; lfo.connect(lg); lg.connect(wb.frequency);
    rain.gain.value = wind.gain.value = 0;
    src.connect(rb); rb.connect(rain); rain.connect(out); src.connect(wb); wb.connect(wind); wind.connect(out);
    src.start(); lfo.start();
    return { rain, wind };
  }
  const AMB = { rain: 0.05, wind: 0.12 };   // 滿格時的大小（量過：雨、風都比音效的目標響度小 12 dB 以上；一直在響，要比一下一下的音小很多）
  function ambLevels() {
    if (S.over || typeof wxLive !== 'function' || !wxLive() || !outdoors()) return { rain: 0, wind: 0, fire: false };
    const w = SHL_TIME.weatherHere(S.t), open = exposure() !== 'indoor';
    return { rain: open ? ({ rain: 0.5, downpour: 1 }[w] || 0) : 0, wind: open ? Math.min(1, wxWindLv() / 3 + (w === 'blizzard' ? 0.5 : 0)) : 0, fire: typeof fireNear === 'function' && !!fireNear(P.x, P.y) };
  }
  function ambient() {
    const a = ambLevels();
    if (a.fire && Math.random() < 0.3) sfx('crackle');
    if (!amb && !a.rain && !a.wind) return;
    if (!amb) amb = ambBuild(ctx, fxg);
    const t = ctx.currentTime; amb.rain.gain.setTargetAtTime(a.rain * AMB.rain, t, 0.8); amb.wind.gain.setTargetAtTime(a.wind * AMB.wind, t, 1.2);
  }
  function ambOffline(kind) {   // 測試：離線算兩秒滿格的雨或風
    const c = new OfflineAudioContext(1, 88200, 44100), n = ambBuild(c, c.destination); n[kind].gain.value = AMB[kind]; return c.startRendering();
  }

  /* ---------- 說明面板的「聲音」頁：三條滑桿、靜音、署名（事件委派，不經面板重畫） ---------- */
  const pct = (k) => Math.round(vol[k] * 100);
  const slider = (k, label) => `<label class="snd-row"><span>${label}</span><input type="range" min="0" max="100" step="1" value="${pct(k)}" data-snd="${k}" aria-label="${label}"><b data-snd-n="${k}">${pct(k)}</b></label>`;
  const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const linked = (s) => escH(s).replace(/https:\/\/[^\s()（）]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  function pageHTML() {
    const note = OFF ? '這次開啟時關掉了聲音（網址帶 ?audio=0 或在測試裡）。' : NOPACK ? '直接開檔（file://）時瀏覽器不讓讀音樂包，只有音效；用網頁伺服器開才有音樂。' : !unlocked ? '點一下畫面或按任一鍵之後才會出聲。' : '';
    return `<div class="snd">${slider('master', '總音量')}${slider('music', '音樂')}${slider('sfx', '音效')}
<p class="snd-btns"><button class="opt" type="button" data-snd="mute">${vol.muted ? '取消靜音' : '靜音'}</button><button class="opt" type="button" data-snd="test">試聽音效</button></p>
<p class="note">按 Tab 選到滑桿，再按方向鍵調大小。</p>${note ? `<p class="note">${note}</p>` : ''}
<h3>音樂署名</h3><div class="snd-cr" tabindex="0">${CFG ? CFG.CREDITS.map(([h, ids]) => `<h4>${h}</h4><ul>${ids.map(id => `<li>${linked(CFG.byId(id).credit)}</li>`).join('')}</ul>`).join('') : ''}</div></div>`;
  }
  document.addEventListener('input', (e) => {
    const k = e.target && e.target.dataset && e.target.dataset.snd; if (!['master', 'music', 'sfx'].includes(k)) return;
    vol[k] = num(e.target.value / 100, vol[k]); setVol(true);
    const n = document.querySelector(`[data-snd-n="${k}"]`); if (n) n.textContent = pct(k);
  });
  // 焦點在滑桿上時方向鍵調音量：不讓說明面板拿去換頁（input.js 的鍵盤在 window 上，這裡在 document 先攔）
  document.addEventListener('keydown', (e) => { if (e.target && e.target.matches && e.target.matches('input[data-snd]') && /^(Arrow|Home$|End$|Page)/.test(e.key)) e.stopPropagation(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('button[data-snd]'); if (!b) return;
    if (b.dataset.snd === 'mute') { vol.muted = !vol.muted; setVol(true); if (PANEL) renderPanel(); }
    else if (b.dataset.snd === 'test') sfx('coin');
  });
  document.head.insertAdjacentHTML('beforeend', `<style>
.snd-row { display: grid; grid-template-columns: 5em 1fr 3em; align-items: center; gap: 10px; margin: 6px 0; max-width: 460px; }
.snd-row input { accent-color: var(--accent); } .snd-row b { text-align: right; font-variant-numeric: tabular-nums; }
.snd-btns { display: flex; gap: 8px; } .snd-btns .opt { width: auto; }
.snd-cr { max-height: 180px; overflow-y: auto; border: 1px solid var(--line, #3a3a3a); padding: 2px 8px; }   /* 署名很長：自己捲，整頁不捲 */
.snd h4 { margin: 8px 0 2px; color: var(--accent); font-size: 13px; } .snd ul { margin: 0; padding-left: 18px; font-size: 12px; line-height: 1.6; } .snd a { color: #8ac8ff; }
</style>`);

  return { sfx, hush, offline, ambOffline, pageHTML, vol, state: () => ({ off: OFF, nopack: NOPACK, ctx: ctx ? ctx.state : null, unlocked, track: cur.id, playing: !!(cur.voice && !cur.voice.done), packs: Object.assign({}, packs), vol: Object.assign({}, vol), hist: hist.slice(), last, cnt: Object.assign({}, cnt), calls: calls.slice(), fx: Object.keys(FX), amb: amb ? { rain: amb.rain.gain.value, wind: amb.wind.gain.value } : null }) };
})();
const sfx = SND.sfx;
{ const HP0 = helpPages; helpPages = function () { return HP0().concat([['聲音', SND.pageHTML()]]); }; }

/* ---------- 音效掛在最常見的地方（包一層） ---------- */
{ const ST0 = strike; strike = function (e, o) { sfx('swing'); return ST0(e, o); }; }                         // 揮擊（打中的聲音在 UI.flash）
{ const FL0 = UI.flash; UI.flash = (e) => { if (e === P || (e && mdist(e, P) <= 8)) sfx(e !== P ? 'hit' : P.defend ? 'block' : 'hurt'); return FL0(e); }; }               // 受擊（防禦著＝擋下）、打中
{ const PU0 = pickup; pickup = function () { const n = P.inv.length, g = P.gold, r = PU0(); if (P.inv.length !== n || P.gold !== g) sfx('pick'); return r; }; }   // 撿起
{ const TF0 = takeFrom; takeFrom = function (k, i, go) { const n = countAll(), r = TF0(k, i, go); if (countAll() !== n) sfx('pick'); return r; }; }
const countAll = () => P.inv.reduce((a, x) => a + x.n, 0);
{ const ME0 = moveEnt; moveEnt = function (e, nx, ny) { const k = K(nx, ny); if (e === P && OB[k] === O.DOOR && !(S.doors[k] && S.doors[k].o)) sfx('door'); return ME0(e, nx, ny); }; }   // 開門
{ const MO0 = markOn; markOn = function (e, c, ms) { if (c === 'warn' && !(e._mk && e._mk.c === 'warn' && e._mk.until > performance.now())) sfx('seen'); return MO0(e, c, ms); }; }   // 被看見（頭上紅「！」）
{ const AU0 = attrUp; attrUp = function (id, why) { sfx('up'); return AU0(id, why); }; }                      // 素質升一點（熟練到門檻也在這裡）
{ const OP0 = openPanel; openPanel = function (def) { if (!PANEL && !S.over) sfx('open'); return OP0(def); }; }   // 倒下那一頁不響（有自己的 die）           // 面板開關
{ const CP0 = closePanel; closePanel = function () { if (PANEL) sfx('close'); return CP0(); }; }
{ const FT0 = UI.float; UI.float = function (x, y, t, c) { if (t === '落空' && mdist({ x, y }, P) <= 8) sfx('miss'); else if (t === '閃開' && x === P.x && y === P.y) sfx('dodge'); else if (t === '擋下') sfx('block'); return FT0.apply(this, arguments); }; }   // 落空、你閃開、護身符擋下
{ const KE0 = killEnt; killEnt = function (e, by) { if (!e.dead && (by === P || (by && by.follow))) sfx('kill'); return KE0(e, by); }; }   // 你（或同伴）打倒的
{ const PD0 = playerDie; playerDie = function (c) { sfx('die'); return PD0(c); }; }
/* 下面這些函式有的在 sound.js 之後才載入（fish.js、minigame.js、forbid.js 再包的 equip）：整頁載完再包，包在最外層 */
document.addEventListener('DOMContentLoaded', () => {
  const wrap = (n, f) => { if (typeof window[n] === 'function') window[n] = f(window[n]); };   // 頂層 function 宣告就是 window 上的屬性，換掉它就換掉全域那個名字
  wrap('tryMove', (o) => function (dx, dy, atk) {   // 撞牆、撞水（沒動、沒開面板、沒有跑條、面前不是人或門）
    const x = P.x, y = P.y, h = HEAD, r = o.apply(this, arguments);
    if (!r && P.x === x && P.y === y && !PANEL && !ACT && HEAD === h && !S.over && !S.arrest && inb(x + dx, y + dy) && !entAt(x + dx, y + dy) && OB[K(x + dx, y + dy)] !== O.DOOR) sfx('bump');
    return r;
  });
  wrap('equip', (o) => function () { const r = o.apply(this, arguments); sfx(r ? 'equip' : 'no'); return r; });
  wrap('unequip', (o) => function (slot) { const had = P.eq[slot], r = o.apply(this, arguments); if (had && !P.eq[slot]) sfx('equip'); return r; });
  wrap('useItem', (o) => function (idx) {   // 吃喝、服藥：東西少了一件才響
    const it = P.inv[idx], I = it && itemOf(it), n = countAll(), r = o.apply(this, arguments);
    if (I && countAll() < n && (I.sat || I.heal || I.fat || I.cure || I.buff || I.cold || I.anshen)) sfx('eat');
    return r;
  });
  wrap('learnSk', (o) => function (id, how) { SND.hush('up'); const r = o.apply(this, arguments); if (r && how !== 'old') sfx('learn'); return r; });   // 學會時順帶的素質 +1 不另響
  wrap('learnSpell', (o) => function () { SND.hush('up'); const n = (P.spells || []).length, r = o.apply(this, arguments); if ((P.spells || []).length > n) sfx('learn'); return r; });
  wrap('sleepUntilMorning', (o) => function () { sfx('sleep'); return o.apply(this, arguments); });
  wrap('gotoMap', (o) => function () { const m = mapId(), r = o.apply(this, arguments); if (mapId() !== m) sfx('go'); return r; });
  wrap('campLight', (o) => function () { const r = o.apply(this, arguments); sfx(fireNear(P.x, P.y) && r !== false ? 'fire' : 'no'); return r; });
  // 釣魚：咬鉤（大魚）、釣上來、拉竿每一回合、線斷或脫鉤
  wrap('fishFight', (o) => function () { sfx('bite'); return o.apply(this, arguments); });
  wrap('fishLand', (o) => function (id) { sfx(FISH_KINDS[id] ? 'good' : 'pick'); return o.apply(this, arguments); });
  wrap('fishTurn', (o) => function (p) { const e0 = p.F.end, r = o.apply(this, arguments), e = p.F.end; if (!e0) sfx(!e ? 'tick' : e === 'land' ? 'good' : 'bad'); return r; });
  // 製作小遊戲：按對一下、按錯、每一錘（準、偏、空），結果三檔（得心應手往上、手忙腳亂往下）
  const MG_RES = { 好: 'good', 普: 'ok', 差: 'bad' };
  const mgSnd = (g, b) => {
    if (!g) return;
    if (g.res && !b.res) return sfx(MG_RES[g.res]);
    if (g.sc && g.sc.length > b.sc) return sfx(['wrong', 'tap', 'clink'][g.sc[g.sc.length - 1]]);
    if (g.err > b.err) return sfx('wrong');
    if (g.i > b.i) sfx('tick');
  };
  const mgSnap = (g) => g && { res: g.res, sc: g.sc ? g.sc.length : 0, err: g.err || 0, i: g.i || 0 };
  wrap('mgameKey', (o) => function () { const g = MGAME, b = mgSnap(g), r = o.apply(this, arguments); mgSnd(g, b); return r; });
  wrap('mgameLoop', (o) => function () { const g = MGAME, b = mgSnap(g), r = o.apply(this, arguments); mgSnd(g, b); return r; });   // 超時、沒按的那一錘
});
