/* 《山海錄》UI-D 街上的泡泡與畫面外指標（docs/ui-d/RULES.md D1–D8、E3、E5；STRINGS U1a–j、U2a–f、U11）。
 * ① 路人邊走邊說（1 行 ≤ 12 字）、② 街上兩個人互相說話（輪流；前一句淡到 45%）；③ 玩家↔NPC 在圖示環裡（js/ui_talk.js）。
 * 同時 ≤ 3 個：① 1＋② 2（一實一淡）；環、確認條、小窗開著時 ①② 藏起來、計時停住（D7、D8）。
 * 距離（斜視角才有主角位置，SHL_ISO.dist）：≤ 6 格全文；7–10 格只出「…」小泡 24×24；> 10 格不畫。平面街景沒有主角位置，一律當近處。
 * 疊放：新的在原位，舊的往上 26px，最多疊 2 個；左右貼安全區 44px。說話的人頭上的記號先藏（E3）。
 * 畫面外的「！」「？」：安全區邊 40×40 指標，方向照實際方向，最多 3 個；hover「{name}・{n} 步」。
 * 只是畫面，不動遊戲狀態、不存檔。自動冒話在自動化瀏覽器裡預設關（同 js/ui_localiso.js 的作法），網址加 bub=1 打開。 */
'use strict';
window.SHL_BUBS = (function () {
  const CFG = { base: 1.5, perChar: 0.2, min: 2, max: 7, stackPx: 26, stackMax: 2, edge: 44, fadeMs: 150, near: 6, far: 10, idleGap: 4, talkGap: 8, line: 14, idleLine: 12, ptr: 40, ptrMax: 3 };
  const IDLE = ['今天窯口的煙又往東飄', '聽說北邊的路不太平', '這鍋粥再熬就糊了', '鐵鋪的火一夜沒熄', '石記的鐵鎚這兩天便宜', '稅卡今兒查得緊', '書院的燈還亮著', '灰礦坡風大得很', '窯上又缺人手了', '天星分號的貨到了'];
  const TALK = [['鐵價又漲了', '那你少買點'], ['稅卡今兒查得緊', '那就改天再送'], ['書院今晚還開著嗎', '燈還亮，先生沒走']];
  let AUTO = /[?&]bub=1/.test(location.search) || !navigator.webdriver;
  const B = [];          // { kind: 'idle'|'talk', who 元素選擇器, text, left 秒, born, dim }
  let clk = 0, prev = performance.now(), nextIdle = 2, nextTalk = 5, conv = null, LAY = null, n = 0;
  const stay = (t) => Math.max(CFG.min, Math.min(CFG.max, CFG.base + CFG.perChar * [...t].length));
  const host = () => document.querySelector('.plan[data-testid=town]');
  const paused = () => !!document.querySelector('.ring, .rg-conf, .o3menu');
  const dist = (el) => { const I = window.SHL_ISO; return I && I.dist ? I.dist(el) : 0; };
  const sel = (el) => (el.classList.contains('walker') ? '.walker[data-who="' + el.getAttribute('data-who') + '"]' : '.fig[data-v="' + el.getAttribute('data-v') + '"]');
  function say(kind, el, text) {
    if (!el) return null;
    const lim = kind === 'idle' ? CFG.idleLine : CFG.line * 2, b = { kind, who: sel(el), text: [...text].slice(0, lim).join(''), left: stay(text), born: n++, dim: false };
    if (kind === 'talk') B.forEach((o) => { if (o.kind === 'talk') o.dim = true; });
    B.push(b);
    // ② 只留一實一淡；① 只留 1 個
    const same = B.filter((o) => o.kind === kind); while (same.length > (kind === 'talk' ? 2 : 1)) B.splice(B.indexOf(same.shift()), 1);
    return b;
  }
  const onScreen = (H, el) => { const r = rel(H, el); return r && r.x + r.w > 0 && r.x < H.offsetWidth && r.y + r.h > 0 && r.y < H.offsetHeight; };
  function rel(H, el) { const a = H.getBoundingClientRect(), b = el.getBoundingClientRect(), k = a.width / H.offsetWidth || 1; return { x: (b.left - a.left) / k, y: (b.top - a.top) / k, w: b.width / k, h: b.height / k }; }
  const pick = (L) => L[Math.floor(Math.random() * L.length)];
  function auto(H) {
    if (clk >= nextIdle) {
      nextIdle = clk + CFG.idleGap;
      const L = Array.from(H.querySelectorAll('.walker[data-who]')).filter((e) => onScreen(H, e) && dist(e) <= CFG.far);
      if (L.length && !B.some((o) => o.kind === 'idle')) say('idle', pick(L), pick(IDLE));
    }
    if (conv && clk >= conv.at) { const e = H.querySelector(conv.b); if (e) say('talk', e, conv.a); conv = null; nextTalk = clk + CFG.talkGap; }
    if (!conv && clk >= nextTalk && !B.some((o) => o.kind === 'talk')) {
      const busy = B.map((o) => o.who), L = Array.from(H.querySelectorAll('.fig[data-a=street], .walker[data-who]')).filter((e) => onScreen(H, e) && dist(e) <= CFG.far && !busy.includes(sel(e)));   // 街上的路人也都是有名字的人（DEV-FOLK）
      if (L.length >= 2) { const i = Math.floor(Math.random() * L.length), j = (i + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length, q = pick(TALK); const b = say('talk', L[i], q[0]); conv = { at: clk + b.left, b: sel(L[j]), a: q[1] }; }
      else nextTalk = clk + CFG.talkGap;
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(0.25, (now - prev) / 1000); prev = now;
    const H = host();
    if (!H) { if (B.length) B.length = 0; conv = null; return; }
    if (!LAY || LAY.parentNode !== H) { LAY = document.createElement('div'); LAY.className = 'sbubs'; LAY.setAttribute('data-testid', 'street-bubbles'); H.appendChild(LAY); }
    const stop = paused(); LAY.hidden = stop;
    if (!stop) {
      clk += dt; B.forEach((o) => { o.left -= dt; });
      for (let i = B.length - 1; i >= 0; i--) if (B[i].left <= 0 || !H.querySelector(B[i].who)) B.splice(i, 1);
      if (AUTO) auto(H);
    }
    draw(H);
  }
  // 疊放：由新到舊排；跟已經擺好的重疊就往上 26px，疊到第 3 層的不畫
  function draw(H) {
    const W = H.offsetWidth, out = [], put = [];
    H.querySelectorAll('.bubon').forEach((e) => e.classList.remove('bubon'));
    B.slice().sort((a, b) => b.born - a.born).forEach((o) => {
      const el = H.querySelector(o.who); if (!el) return;
      const d = dist(el); if (d > CFG.far) return;
      const small = d > CFG.near, r = rel(H, el), w = small ? 24 : Math.min(248, [...o.text].length * 16 + 20), h = small ? 24 : Math.ceil([...o.text].length / CFG.line) * 22 + 12;
      const x = Math.max(CFG.edge, Math.min(W - CFG.edge - w, r.x + r.w / 2 - w / 2)), y0 = r.y - 12 - h;
      const lv = put.filter((p) => x < p.x + p.w && p.x < x + w && y0 < p.y + p.h && p.y < y0 + h).length; if (lv >= CFG.stackMax) return;   // 同一區已經有幾個（比原位）
      const y = y0 - lv * CFG.stackPx; put.push({ x, y: y0, w, h }); el.classList.add('bubon');
      out.push('<div class="sbub ' + o.kind + (small ? ' far' : '') + (o.dim ? ' dim' : '') + '" data-testid="sbub-' + o.kind + '" data-lv="' + lv + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;width:' + w + 'px">' + (small ? '…' : esc(o.text)) + '</div>');
    });
    const html = out.join('') + pointers(H);
    if (LAY.innerHTML !== html) LAY.innerHTML = html;
  }
  // 畫面外的「！」「？」（E5）：近的先，最多 3 個
  function pointers(H) {
    const W = H.offsetWidth, Hh = H.offsetHeight, P = CFG.ptr, e0 = CFG.edge, cx = W / 2, cy = Hh / 2;
    return Array.from(H.querySelectorAll('.fig[data-a=street]')).map((el) => {
      const m = el.querySelector('.hm[data-mark]'), k = m && m.getAttribute('data-mark'); if (k !== '！' && k !== '？') return null;
      const r = rel(H, el); if (onScreen(H, el)) return null;
      return { el, k, r, d: dist(el) };
    }).filter(Boolean).sort((a, b) => a.d - b.d).slice(0, CFG.ptrMax).map((o) => {
      const tx = o.r.x + o.r.w / 2, ty = o.r.y + o.r.h / 2, a = Math.atan2(ty - cy, tx - cx), id = o.el.getAttribute('data-v'), NP = (window.SHL_DATA.NPCS || {})[id];
      const s = Math.min((W / 2 - e0 - P / 2) / Math.abs(Math.cos(a) || 1e-9), (Hh / 2 - e0 - P / 2) / Math.abs(Math.sin(a) || 1e-9));
      const x = cx + Math.cos(a) * s - P / 2, y = cy + Math.sin(a) * s - P / 2, tip = (NP ? NP.name : id) + '・' + Math.round(o.d) + ' 步';
      return '<div class="sptr" data-testid="offptr-' + id + '" data-tip-text="' + esc(tip) + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px"><b>' + o.k + '</b><i style="transform:rotate(' + Math.round(a * 180 / Math.PI) + 'deg)">➤</i><span class="sptr-tip">' + esc(tip) + '</span></div>';
    }).join('');
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(frame);
  return {
    CFG, IDLE, TALK,
    _t: { say: (kind, el, text) => !!say(kind, el, text), auto: (on) => { AUTO = !!on; }, clear: () => { B.length = 0; conv = null; }, clock: () => clk, list: () => B.map((o) => ({ kind: o.kind, text: o.text, left: o.left, dim: o.dim })) },
  };
})();
