'use strict';
/* V2-P1 捏人：流程與面板（docs/specs/batch52/b52_P1.md）。
 * 開新局：族（race.js xiPanel）→ 男／女 → 樣子 → 名字，每一步 Esc 或退格回上一步。銅鏡、三面鏡開同一頁「樣子」（族與男女不能改）。
 * 存在 P.look（head hair skin sex build cloth race，加 face acc outfit）與 P.name；怎麼變成畫面上的人看 plook.js 的 plookOf。
 * 可以選的清單：art_pc.js 的 PC_ART（沒有那個檔、或那一排是空的就不顯示那一排；髮式改用 PL_PICK.head）。
 * pcCall(k)：別人怎麼叫你。'you' 你、'title' 公子／姑娘、'young' 小哥／姑娘、'hero' 少俠／女俠。 */

const PC_CALL = { you: ['你', '你'], title: ['公子', '姑娘'], young: ['小哥', '姑娘'], hero: ['少俠', '女俠'] };
const pcCall = (k) => PC_CALL[k][P.look && P.look.sex === 'f' ? 1 : 0];

/* ---------- 清單 ---------- */
// 一排可以選的：[[代號, 名字], …]
function pcArt(k, sex) {
  const a = (typeof PC_ART === 'undefined' ? {} : PC_ART)[k] || [];
  return Array.isArray(a) ? a : (a[sex] || []).concat(a.any || []);
}
const pcHairs = (sex) => { const a = pcArt('hair', sex); return a.length ? a : PL_PICK.head.map(h => [h, '']); };
// 沒選過配飾的（舊存檔、剛開局）戴著原本那條紅圍巾
const pcScarf = () => (pcArt('acc').find(a => a[1].includes('圍巾')) || [])[0];
function pcNew(sex) {
  const c = PL_DEF(), f = pcArt('face')[0], a = pcScarf(), o = pcArt('outfit', sex)[0];
  c.sex = sex;
  if (pcArt('hair', sex).length) c.head = pcArt('hair', sex)[0][0]; else if (sex === 'f') c.head = 'pony';
  if (sex === 'f') c.cloth = '#5a3a6a';
  if (f) c.face = f[0]; if (a !== undefined) c.acc = a; if (o) c.outfit = o[0];
  return c;
}
// 每一排：k 欄位、n 標題、v 值與名字、cur 現在是哪個值、pic 怎麼畫（bust 頭像、man 小人、sw 色塊）、full 佔整排
function pcRows(c) {
  const fix = xjrHairOf(c.race), mao = c.race === 'maomin', col = (l) => l.map(h => [h, '']);
  return [
    { k: 'head', n: '髮式', v: pcHairs(c.sex), pic: 'bust', full: 1 },
    { k: 'hair', n: '髮色', v: fix ? [[fix, '天生的']] : col(mao ? XJR_MAO : PL_PICK.hair), cur: fix || (mao ? xjrMao(c.hair) : c.hair), fix, pic: 'sw' },
    { k: 'skin', n: '膚色', v: col(PL_PICK.skin), pic: 'sw' },
    { k: 'face', n: '臉', v: pcArt('face'), cur: c.face || 0, pic: 'bust', full: 1 },
    { k: 'acc', n: '配飾', v: pcArt('acc'), cur: c.acc === undefined ? pcScarf() : c.acc, pic: 'bust', full: 1 },
    { k: 'outfit', n: '衣款', v: pcArt('outfit', c.sex), pic: 'man' },
    { k: 'build', n: '身形', v: [['', '平常'], ['thin', '瘦'], ['stout', '壯']], cur: c.build || '', pic: 'man' },
    { k: 'cloth', n: '衣色', v: col(PL_PICK.cloth), pic: 'sw', full: 1 }
  ].filter(r => r.v.length).map(r => Object.assign({ cur: c[r.k] }, r));
}
const pcWith = (c, k, v) => Object.assign({}, c, { [k]: v });
// 預覽不戴帽盔、不穿甲：看得到頭髮與衣款
const pcLook = (c) => plookOf(c, Object.assign({}, P.eq, { head: null, chest: null }), P.eqq || PL_NO, 0);

/* ---------- 名字：1–6 個字，去掉空白與符號 ---------- */
const pcClean = (s) => [...String(s).replace(/[^\p{L}\p{N}]/gu, '')].slice(0, 6).join('');
const pcPick = (a) => a[Math.random() * a.length | 0];
// 姓名表跟 NPC_GEN.nameOf 同一份，但不記進它的 used：記了會改到之後產生的人的名字
function pcName(sex) {
  const N = SHL_NPC_NAMES, L = ['hunter', 'herb', 'soldier', 'trader'].flatMap(j => N.GIVEN[j][sex]);
  for (;;) { const n = pcPick(N.SUR) + pcPick(L); if (!NPC_GEN.used.has(n) && !N.BAN_FULL.includes(n) && !N.BAN_IN.some(w => n.includes(w))) return n; }
}

/* ---------- 會走路的預覽 ---------- */
// 一張 16×22 的畫布，CSS 放大；d：0 正 1 背 2 右 3 左
function pcWalk(cv, look, d, now) {
  const g = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 16, 22);
  if (d === 3) { g.translate(16, 0); g.scale(-1, 1); }
  plDraw(g, look, (d === 3 ? 2 : d) + (still ? 0 : 4 * (1 + (now / 170 | 0) % 4)), 0, 0, 1);
}
const PC_TURN = [0, 2, 1, 3];
function pcAnim(pan) {
  const tick = (now) => {
    if (PANEL !== pan) return;
    panelEl.querySelectorAll('.pc-cv').forEach((cv, i) => pcWalk(cv, pan.show[i], PC_TURN[pan.step ? pan.dir : (now / 2400 | 0) % 4], now));
    const el = pan.foc && pcInput(); pan.foc = 0; if (el) { el.focus(); el.select(); }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- 面板 ---------- */
const pcInput = () => document.getElementById('pc-name');
const PC_CV = '<canvas class="pc-cv" width="16" height="22"></canvas>';
const pcBust = (lk, mood, sc) => `<img class="pc-bust" src="${bustURL(lk, mood, sc)}" alt="">`;
function pcSexHTML(pan) {
  pan.show = ['m', 'f'].map(s => pcLook(pan.d[s]));
  return `<div class="pc-two">${['m', 'f'].map((s, i) => `<button class="pc-sex${pan.sex === s ? ' on' : ''}" type="button" data-act="sex" data-arg="${s}" aria-pressed="${pan.sex === s}">${PC_CV}${pcBust(pan.show[i], 'smile', 4)}<b>${i ? '女' : '男'}</b></button>`).join('')}</div>`;
}
function pcStyleHTML(pan) {
  const c = pan.d[pan.sex], rows = pcRows(c); pan.show = [pcLook(c)]; pan.row = Math.min(pan.row, rows.length - 1);
  const cell = (r, v) => {
    if (r.pic === 'sw') return `<i style="background:${r.k === 'skin' ? xjrSkin({ skin: v, race: c.race }) : v}"></i>`;
    const lk = pcLook(pcWith(c, r.k, v)); return `<img src="${r.pic === 'bust' ? bustURL(lk, 'calm', 2) : plSprURL(lk, 0, 3)}" alt="">`;
  };
  const row = (r, i) => {
    const on = r.v.find(v => v[0] === r.cur);
    return `<div class="lkp-row${r.full ? ' full' : ''}${i === pan.row ? ' at' : ''}"><span>${r.n}<small>${on ? on[1] : ''}</small></span>${r.v.map(([v, t]) => `<button class="lkc ${r.pic}${v === r.cur ? ' on' : ''}" type="button" data-act="set" data-arg="${r.k}:${v}" title="${t}"${r.fix ? ' disabled' : ''}>${cell(r, v)}</button>`).join('')}</div>`;
  };
  return `<div class="lkp"><div class="lkp-pv">${PC_CV}${pcBust(pan.show[0], 'smile', 4)}<button class="btn" type="button" data-act="turn">↻ 轉身</button></div>
<div class="lkp-rows">${rows.map(row).join('')}</div></div>`;
}
function pcNameHTML(pan) {
  pan.show = [pcLook(pan.d[pan.sex])]; pan.foc = 1;
  return `<div class="lkp"><div class="lkp-pv">${PC_CV}${pcBust(pan.show[0], 'smile', 4)}</div>
<div class="pc-nm"><p class="note">${RACES[raceOf(P)].n}・${pan.sex === 'f' ? '女' : '男'}</p>
<div><input id="pc-name" type="text" autocomplete="off" spellcheck="false" aria-label="名字" value="${esc(pan.nm[pan.sex])}"><button class="btn" type="button" data-act="dice" title="換一個名字">⚄</button></div>
<p class="${pan.bad ? 'warn' : 'note'}">1 到 6 個字</p></div></div>`;
}
// o：{ d: { m, f } 兩邊各記各的樣子, nm, sex, mirror（只有樣子那一頁）, title, back 第一步再往回, done }
function pcOpen(o) {
  const M = o.mirror;
  const pan = Object.assign({}, o, { locked: !M, step: M ? 1 : 0, row: 0, dir: 0, show: [], bad: 0, foc: 0,
    render() {
      const s = this.step; this.nokbd = s === 2;
      const opts = [optHTML({ act: 'ok', label: ['就選這個', '就這樣', '就叫這個名字，上路'][s] })];
      if (!M) opts.push(optHTML({ act: 'back', label: '上一步' }));
      if (s === 1) opts.push(optHTML({ act: 'rand', label: '隨機' }));
      const keys = [['←→', '選'], ['↑↓', '換一排'], ['Q', '轉身'], ['Enter', '確定'], ['Esc', M ? '不改了' : '上一步']].filter((k, i) => s === 1 || i > 2 || (!s && !i));
      return { title: ['你是男是女', M ? o.title : '你的樣子', '你的名字'][s], cls: 'wide lkp-pan' + (s === 1 ? '' : ' small'), body: `${[pcSexHTML, pcStyleHTML, pcNameHTML][s](this)}
<div class="opts" style="grid-template-columns:repeat(${opts.length},1fr)">${opts.join('')}</div><p class="keyl">${keys.map(k => `<b>${k[0]}</b> ${k[1]}`).join('・')}</p>` };
    },
    key(c) {
      const s = this.step, go = (f, a) => { this.on[f].call(this, a); if (PANEL === this) renderPanel(); return true; };
      // 按住 Enter、Esc 不放不連跳好幾頁
      const rep = window.event && window.event.repeat;
      if (c === 'Enter' || c === 'NumpadEnter') return rep || go('ok');
      if (!M && (c === 'Escape' || c === 'Backspace')) return rep || go('back');
      if (s === 1 && c === 'KeyQ') return go('turn');
      const d = KEYDIR[c]; if (!d || s === 2) return false;
      // 數字鍵盤的 1–9 是選項，不是方向
      if (/^Numpad/.test(c)) return false;
      if (!s) return d[0] ? go('sex', d[0] < 0 ? 'm' : 'f') : true;
      const rows = pcRows(this.d[this.sex]), n = rows.length;
      if (d[1]) { this.row = (this.row + d[1] + n) % n; renderPanel(); return true; }
      const r = rows[this.row], i = Math.max(r.v.findIndex(v => v[0] === r.cur), d[0] < 0 ? 0 : -1), v = r.v[(i + d[0] + r.v.length) % r.v.length];
      return r.fix ? true : go('set', r.k + ':' + v[0]);
    },
    on: {
      sex(s) { this.sex = s; },
      set(a) {
        const i = a.indexOf(':'), k = a.slice(0, i), v = a.slice(i + 1), c = this.d[this.sex];
        this.row = pcRows(c).findIndex(r => r.k === k);
        if (k === 'build' && !v) delete c.build; else c[k] = k === 'skin' || k === 'face' ? +v : v;
      },
      turn() { this.dir = (this.dir + 1) % 4; },
      rand() { const c = this.d[this.sex]; for (const r of pcRows(c)) if (!r.fix) c[r.k] = pcPick(r.v)[0]; if (!c.build) delete c.build; },
      dice() { this.nm[this.sex] = pcName(this.sex); this.bad = 0; },
      back() { if (this.step) this.step--; else { o.sex = this.sex; closePanel(); o.back(); } },
      ok() {
        if (!M && this.step < 2) { this.step++; return; }
        if (!M) { const n = pcClean(this.nm[this.sex]); if (!n) { this.bad = 1; return; } P.name = n; }
        const c = this.d[this.sex], L = { head: c.head, hair: c.hair, skin: c.skin, sex: c.sex || 'm', cloth: c.cloth }, xr = P.race || c.race;
        for (const k of ['build', 'face', 'acc', 'outfit']) if (c[k] !== undefined) L[k] = c[k];
        if (xr && xr !== 'human') L.race = xr;
        P.look = L; save(); closePanel(); UI.refresh(); if (o.done) o.done();
      }
    }
  });
  openPanel(pan); pcAnim(pan);
}
// 名字那一格自己收鍵盤：打字時的數字、方向鍵、退格不當成面板的鍵；注音選字的 Enter、Esc 是輸入法的
panelEl.addEventListener('keydown', (ev) => {
  if (ev.target.id !== 'pc-name') return;
  ev.stopPropagation();
  if (ev.isComposing || ev.keyCode === 229 || ev.repeat || !PANEL) return;
  if (ev.code === 'Enter' || ev.code === 'NumpadEnter' || ev.code === 'Escape') { ev.preventDefault(); PANEL.key(ev.code); }
});
const pcType = (ev) => {
  const el = ev.target; if (el.id !== 'pc-name' || ev.isComposing || !PANEL || !PANEL.nm) return;
  const v = pcClean(el.value); if (v !== el.value) el.value = v; PANEL.nm[PANEL.sex] = v;
};
panelEl.addEventListener('input', pcType); panelEl.addEventListener('compositionend', pcType);

/* ---------- 進來的地方 ---------- */
function pcNewGame(done) {
  const o = { sex: 'm', d: { m: pcNew('m'), f: pcNew('f') }, nm: { m: pcName('m'), f: pcName('f') }, done };
  o.back = () => xiPanel(() => { for (const s of ['m', 'f']) if (P.race) o.d[s].race = P.race; else delete o.d[s].race; pcOpen(o); });
  o.back();
}
// mirror：1 銅鏡；0 是真的開新局，或家裡的三面鏡（home_dongshan.js）
function plPanel(mirror, then) {
  if (!mirror && !P.look && !S.turn && !window.ACT_FAST && !window.NO_TUT) return pcNewGame(then);
  const c = Object.assign(PL_DEF(), P.race && { race: P.race }, P.look), was = JSON.stringify(c);
  pcOpen({ mirror: 1, title: mirror ? '銅鏡' : '你的樣子', sex: c.sex, d: { [c.sex]: c },
    done: then || (() => { if (JSON.stringify(c) !== was) log('你對著銅鏡把自己重新打理了一番。'); }) });
}

document.head.insertAdjacentHTML('beforeend', `<style>
.panel.lkp-pan { width: min(900px, 100%); } .panel.lkp-pan.small { width: min(680px, 100%); }
.pc-cv { width: 160px; height: 220px; image-rendering: pixelated; }
.pc-bust { width: 128px; height: 128px; image-rendering: pixelated; background: #1a2830; box-shadow: 0 0 0 1px var(--line); }
.pc-two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.pc-sex { display: grid; grid-template-columns: auto auto; justify-content: center; align-items: end; gap: 4px 0; padding: 14px 6px 10px; background: #0f1a20; border: 1px solid #2a3d47; color: var(--paper); }
.pc-sex b { grid-column: 1 / -1; font: 700 26px var(--f-story); }
.pc-sex:hover, .lkc:hover:not(:disabled) { border-color: var(--accent); }
.pc-sex.on, .lkc.on { outline: 2px solid var(--accent); background: #1c2c35; }
.lkp { display: grid; grid-template-columns: auto 1fr; gap: 16px; align-items: start; }
.lkp-pv { display: grid; gap: 8px; justify-items: center; padding: 6px 10px 10px; background: #0f1a20; box-shadow: 0 0 0 1px var(--line); }
.lkp-rows { display: flex; flex-wrap: wrap; gap: 8px 26px; }
.lkp-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; } .lkp-row.full { flex-basis: 100%; }
.lkp-row > span { width: 44px; font: 600 14px/1.3 var(--f-ui); color: var(--muted); } .lkp-row > span small { display: block; font-size: 11px; font-weight: 500; }
.lkp-row.at > span { color: var(--accent); }
.lkc { padding: 0; display: grid; place-items: center; background: #0f1a20; border: 1px solid #2a3d47; }
.lkc.bust { width: 68px; height: 68px; } .lkc.man { width: 56px; height: 72px; } .lkc.sw { width: 34px; height: 34px; }
.lkc img { image-rendering: pixelated; } .lkc i { width: 24px; height: 24px; box-shadow: 0 0 0 1px #070b0e; }
.pc-nm { min-width: 0; display: grid; gap: 10px; align-content: center; height: 100%; } .pc-nm p { margin: 0; } .pc-nm .warn { color: #f2d45c; }
.pc-nm > div { display: flex; gap: 8px; }
#pc-name { flex: 1; width: 0; min-width: 0; padding: 8px 12px; background: #0f1a20; border: 1px solid var(--line); color: var(--paper); font: 700 24px var(--f-story); user-select: text; } #pc-name:focus { outline: 2px solid var(--accent); }
.pc-nm .btn { font-size: 26px; width: 52px; }
</style>`);
