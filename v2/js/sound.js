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
  let lastGold = null;
  function tick() {
    if (OFF || !S || !P) return;
    try {
      if (lastGold !== null && P.gold !== lastGold) sfx('coin');   // 銀兩進出：不管哪一條路，看數字變了就響
      lastGold = P.gold;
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

  /* ---------- 音效：程式合成（不另放音檔） ---------- */
  // 一段：[波形, 起頻, 終頻, 長度秒, 音量, 晚幾秒]；波形 'noise' 是白噪音（過帶通，起頻＝中心頻）
  const FX = {
    swing: [['noise', 1800, 600, 0.12, 0.5]],
    hit: [['noise', 900, 300, 0.09, 0.8], ['square', 160, 70, 0.08, 0.35]],
    hurt: [['sawtooth', 220, 90, 0.18, 0.5], ['noise', 500, 200, 0.12, 0.5]],
    pick: [['triangle', 660, 990, 0.07, 0.5]],
    coin: [['square', 1320, 1320, 0.05, 0.25], ['square', 1760, 1760, 0.12, 0.25, 0.05]],
    door: [['noise', 300, 150, 0.2, 0.5], ['triangle', 110, 80, 0.15, 0.4]],
    seen: [['square', 880, 880, 0.08, 0.3], ['square', 660, 660, 0.12, 0.3, 0.09]],
    up: [['triangle', 523, 523, 0.1, 0.45], ['triangle', 659, 659, 0.1, 0.45, 0.09], ['triangle', 784, 784, 0.22, 0.45, 0.18]],
    open: [['triangle', 440, 620, 0.06, 0.3]],
    close: [['triangle', 620, 420, 0.06, 0.3]],
    thunder: [['noise', 140, 45, 1.8, 0.9], ['noise', 320, 90, 0.7, 0.45, 0.05], ['sine', 58, 34, 1.5, 0.5, 0.02]],   // 遠處滾過來的悶雷
    bolt: [['noise', 2600, 500, 0.12, 1], ['noise', 200, 45, 1.6, 1, 0.06], ['square', 72, 38, 0.5, 0.4, 0.04]],         // 劈在身邊：先一聲脆響再滾
    // 做事擊中的那一下（anim.js 在動作的擊中格叫）：砍＝篤、敲礦打鐵＝叮、挖＝沙、割＝唰、採＝窸窣、剝＝輕刮、澆＝滴
    chop: [['noise', 650, 260, 0.07, 0.7], ['triangle', 190, 95, 0.09, 0.5]],
    clink: [['triangle', 2300, 2100, 0.14, 0.3], ['square', 3400, 3300, 0.05, 0.12], ['noise', 3000, 1600, 0.03, 0.35]],
    dig: [['noise', 1300, 450, 0.13, 0.5]],
    swish: [['noise', 3800, 1600, 0.11, 0.45]],
    rustle: [['noise', 2800, 2000, 0.07, 0.25], ['noise', 2400, 1800, 0.05, 0.2, 0.06]],
    tap: [['noise', 1800, 1200, 0.04, 0.25]],
    drip: [['sine', 900, 1500, 0.06, 0.3], ['sine', 1100, 1700, 0.05, 0.2, 0.08]]
  };
  let last = ''; const cnt = {};   // cnt：每種響過幾次（測試看）
  let noiseBuf = null;
  function sfx(name) {
    const L = FX[name]; if (L) { last = name; cnt[name] = (cnt[name] || 0) + 1; } if (!L || !ctx || !unlocked || vol.muted || !vol.sfx) return;
    try {
      const t0 = ctx.currentTime + 0.005;
      for (const [w, f0, f1, d, v, dl] of L) {
        const t = t0 + (dl || 0), g = ctx.createGain(); g.connect(fxg);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        let src;
        if (w === 'noise') {
          if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
          src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;   // 雷聲比噪音緩衝長
          const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(bp); bp.connect(g);
        } else { src = ctx.createOscillator(); src.type = w; src.frequency.setValueAtTime(f0, t); src.frequency.exponentialRampToValueAtTime(f1, t + d); src.connect(g); }
        src.onended = () => g.disconnect();
        src.start(t); src.stop(t + d + 0.02);
      }
    } catch (e) { /* 出不了聲就算了 */ }
  }

  /* ---------- 說明面板的「聲音」頁：三條滑桿、靜音、署名（事件委派，不經面板重畫） ---------- */
  const pct = (k) => Math.round(vol[k] * 100);
  const slider = (k, label) => `<label class="snd-row"><span>${label}</span><input type="range" min="0" max="100" step="1" value="${pct(k)}" data-snd="${k}" aria-label="${label}"><b data-snd-n="${k}">${pct(k)}</b></label>`;
  const escH = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const linked = (s) => escH(s).replace(/https:\/\/[^\s()（）]+/g, u => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  function pageHTML() {
    const note = OFF ? '這次開啟時關掉了聲音（網址帶 ?audio=0 或在測試裡）。' : NOPACK ? '直接開檔（file://）時瀏覽器不讓讀音樂包，只有音效；用網頁伺服器開才有音樂。' : !unlocked ? '點一下畫面或按任一鍵之後才會出聲。' : '';
    return `<div class="snd">${slider('master', '總音量')}${slider('music', '音樂')}${slider('sfx', '音效')}
<p class="snd-btns"><button class="opt" type="button" data-snd="mute">${vol.muted ? '取消靜音' : '靜音'}</button><button class="opt" type="button" data-snd="test">試聽音效</button></p>${note ? `<p class="note">${note}</p>` : ''}
<h3>音樂署名</h3><div class="snd-cr" tabindex="0">${CFG ? CFG.CREDITS.map(([h, ids]) => `<h4>${h}</h4><ul>${ids.map(id => `<li>${linked(CFG.byId(id).credit)}</li>`).join('')}</ul>`).join('') : ''}</div></div>`;
  }
  document.addEventListener('input', (e) => {
    const k = e.target && e.target.dataset && e.target.dataset.snd; if (!['master', 'music', 'sfx'].includes(k)) return;
    vol[k] = num(e.target.value / 100, vol[k]); setVol(true);
    const n = document.querySelector(`[data-snd-n="${k}"]`); if (n) n.textContent = pct(k);
  });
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

  return { sfx, pageHTML, vol, state: () => ({ off: OFF, nopack: NOPACK, ctx: ctx ? ctx.state : null, unlocked, track: cur.id, playing: !!(cur.voice && !cur.voice.done), packs: Object.assign({}, packs), vol: Object.assign({}, vol), hist: hist.slice(), last, cnt: Object.assign({}, cnt), fx: Object.keys(FX) }) };
})();
const sfx = SND.sfx;
{ const HP0 = helpPages; helpPages = function () { return HP0().concat([['聲音', SND.pageHTML()]]); }; }

/* ---------- 音效掛在最常見的地方（包一層） ---------- */
{ const ST0 = strike; strike = function (e, o) { sfx('swing'); return ST0(e, o); }; }                         // 揮擊（打中的聲音在 UI.flash）
{ const FL0 = UI.flash; UI.flash = (e) => { if (e === P || (e && mdist(e, P) <= 8)) sfx(e === P ? 'hurt' : 'hit'); return FL0(e); }; }               // 受擊、打中
{ const PU0 = pickup; pickup = function () { const n = P.inv.length, g = P.gold, r = PU0(); if (P.inv.length !== n || P.gold !== g) sfx('pick'); return r; }; }   // 撿起
{ const TF0 = takeFrom; takeFrom = function (k, i, go) { const n = countAll(), r = TF0(k, i, go); if (countAll() !== n) sfx('pick'); return r; }; }
const countAll = () => P.inv.reduce((a, x) => a + x.n, 0);
{ const ME0 = moveEnt; moveEnt = function (e, nx, ny) { const k = K(nx, ny); if (e === P && OB[k] === O.DOOR && !(S.doors[k] && S.doors[k].o)) sfx('door'); return ME0(e, nx, ny); }; }   // 開門
{ const MO0 = markOn; markOn = function (e, c, ms) { if (c === 'warn' && !(e._mk && e._mk.c === 'warn' && e._mk.until > performance.now())) sfx('seen'); return MO0(e, c, ms); }; }   // 被看見（頭上紅「！」）
{ const AU0 = attrUp; attrUp = function (id, why) { sfx('up'); return AU0(id, why); }; }                      // 素質升一點（熟練到門檻也在這裡）
{ const OP0 = openPanel; openPanel = function (def) { if (!PANEL) sfx('open'); return OP0(def); }; }           // 面板開關
{ const CP0 = closePanel; closePanel = function () { if (PANEL) sfx('close'); return CP0(); }; }
