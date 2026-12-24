'use strict';
/* V2-ZC 玩家的樣子（SPEC-V2-LOOK 第 6 節）。
 * plook()：P.look（開局選的 head／hair／skin／sex／build／cloth；舊存檔沒有＝render.js 的 PLOOK 紅圍巾藍衣）＋ 身上的裝備＋禁術（WU_ST，art_forbid.js）
 *   推出這一刻的 look。輸入沒變就回同一個物件（不每格新建）。裝備推出來的不存檔。
 *   頭盔帽笠換 head、胸甲換 body、主手：Q 握緊時在手上（hand），收起來在背上或腰間（back／waist）、盾在背上（正面看在身側）。品級（良品以上）：腰帶、帽、盔纓用品級色。
 * 開局選樣子：只在玩家真的開新局（開場面板 helpPanel(true)，不是測試：ACT_FAST／NO_TUT）時出現；之後才接教學或醒來面板。
 * 銅鏡：老窯客棧大堂北牆、溪口客店北牆（物件 1660），撞上去或 F 開同一個面板，只能改髮式與髮色。
 * V2-AA：背上有長兵時盾掛左臂（arm）、良品以上的兵器帶一點品級色（gc）、女身形換了甲衣肩窄一格帽盔下露馬尾（fem）。 */

const PL_GC = { blue: '#5ea4ff', rare: '#b984ff', legend: '#f2b53c' };   // 品級色，同 index.html 的 .q-blue／.q-rare／.q-legend
const PL_HEAD = { cap: 'cap', hat: 'douli', straw: 'douli', helm: 'helmet' };
const PL_BODY = { cotton: 'gown', leather: 'leather', qiu: 'furcoat', mail: 'plate' };   // 布衣（robe）照原本的身體
// 主手：[握緊時手上拿的, 收起來放哪, 放的樣子]；沒列的看兵器類別
const PL_MAIN = { blade_rust: ['sword', 'waist', 'knife'], blade_short: ['sword', 'waist', 'knife'], xk_stick: ['staff', 'back', 'pl_staff'], hammer: ['hammer', 'back', 'pl_hammer'] };
const PL_WT = { dao: ['saber', 'back', 'sword'], qiang: ['spear', 'back', 'spear'], fu: ['axe', 'back', 'pl_axe'], gong: ['bow', 'back', 'bow'] };

function plookOf(L, E, Q, armed) {
  const o = Object.assign({}, PLOOK), gc = (s) => E[s] && PL_GC[gradeOf({ id: E[s], q: Q[s] })];
  if (L) { o.head = L.head; o.hair = L.hair; o.skin = L.skin; if (L.sex === 'f') o.body = 'dress'; o.cloth = L.cloth; if (L.race) o.race = L.race; if (L.build) o.build = L.build; }
  if (PL_HEAD[E.head]) o.head = PL_HEAD[E.head];
  if (E.head === 'mask') o.mask = 1;
  if (gc('head')) { if (o.head === 'helmet') o.plume = 1; else if (o.head === 'cap') o.hat = gc('head'); }
  if (PL_BODY[E.chest]) o.body = PL_BODY[E.chest];
  if (E.head === 'straw' && o.body !== 'plate') o.body = 'suoyi';   // 蓑衣斗笠
  if (gc('chest')) o.sash = gc('chest');
  const I = E.main && ITEMS[E.main], m = I && (PL_MAIN[E.main] || PL_WT[I.wtype]);
  if (m) { if (armed) o.hand = m[0]; else o[m[1]] = m[2]; if (gc('main')) o.gc = gc('main'); }   // 良品以上的兵器：刃或柄上一點品級色（art_char.js CH_GC）
  const F = E.off && ITEMS[E.off];
  if (F && F.shield) { if (!o.back && !armed) o.back = 'shield'; else o.arm = 'shield'; } else if (F && !o.waist) o.waist = 'knife';   // 背上有長兵、或動武時：盾在左臂；副刃插在腰上
  if (L && L.sex === 'f' && o.body !== 'dress') o.fem = 1;   // 換了甲衣的女身形：肩窄一格、帽盔下露馬尾（art_char.js）
  if (WU_ST.w) o.hair = WU_HAIR;
  if (WU_ST.hl) o.hl = WU_ST.hl;
  if (WU_ST.hr) o.hr = WU_ST.hr;
  return o;
}
// 輸入逐項比對（不建陣列、不拼字串），有一項變了才重算
const PL_V = [], PL_KEYS = ['head', 'hair', 'skin', 'sex', 'build', 'cloth', 'race'], PL_SLOTS = ['head', 'chest', 'main', 'off'], PL_NO = {};
let PL_I = 0, PL_D = 0, PL_LK = PLOOK;
function plv(v) { if (PL_V[PL_I] !== v) { PL_V[PL_I] = v; PL_D = 1; } PL_I++; }
function plook() {
  if (typeof P === 'undefined' || !P) return PLOOK;
  const L = P.look, E = P.eq || PL_NO, Q = P.eqq || PL_NO; PL_I = 0; PL_D = 0;
  plv(L); for (let i = 0; i < PL_KEYS.length; i++) plv(L ? L[PL_KEYS[i]] : undefined);
  for (let i = 0; i < PL_SLOTS.length; i++) { plv(E[PL_SLOTS[i]]); plv(Q[PL_SLOTS[i]]); }
  plv(!!P.stance); plv(WU_ST.w); plv(WU_ST.hl); plv(WU_ST.hr);
  if (PL_D) PL_LK = plookOf(L, E, Q, P.stance);
  return PL_LK;
}

/* ---------- 背上的長柄（art_char.js 的 CH_BACK 沒有棍、斧、鎚）：柄斜過背，頭露在右肩上 ---------- */
CH_BACK.pl_staff = { bk: (g) => chLine(g, 13, -3, 3, 14, WOOD[2]), bb: (g) => chLine(g, 13, -3, 3, 14, WOOD[2]) };
{ const axe = (g) => { chLine(g, 12, 0, 4, 14, WOOD[1]); R(g, OUT, 10, -4, 6, 6); R(g, STEEL[1], 11, -3, 4, 4); R(g, STEEL[2], 14, -3, 1, 4); R(g, STEEL[0], 11, 0, 3, 1); };
  const ham = (g) => { chLine(g, 11, 1, 4, 14, WOOD[1]); R(g, OUT, 9, -3, 6, 5); R(g, STEEL[1], 10, -2, 4, 3); R(g, STEEL[2], 10, -2, 4, 1); R(g, STEEL[0], 10, 0, 4, 1); };
  CH_BACK.pl_axe = { bk: axe, bb: axe }; CH_BACK.pl_hammer = { bk: ham, bb: ham }; }
{ const st = [13, -3, 1, 1, 12, -2, 1, 1], ax = [14, -3, 1, 2], hm = [13, -2, 1, 1, 13, 0, 1, 1];
  Object.assign(CH_GC.back, { pl_staff: { f: st, b: st }, pl_axe: { f: ax, b: ax }, pl_hammer: { f: hm, b: hm } }); }

/* ---------- 畫一個完整的小人（主體＋往上多出的）：自畫像、選樣子的預覽 ---------- */
// 畫在 (x, y)：主體的左上在 (x, y + 6·sc)，往上多出的貼在它正上方
function plDraw(g, look, back, x, y, sc) {
  g.imageSmoothingEnabled = false; const top = charTop(look, back);
  if (top) g.drawImage(top, x, y + (6 - top.h) * sc, 16 * sc, top.h * sc);
  g.drawImage(charSprite(look, back), x, y + 6 * sc, 16 * sc, 16 * sc);
}
const PL_URL = new Map();
function plSprURL(look, back, sc) {
  const k = (back ? 'B' : 'F') + sc + JSON.stringify(look); let u = PL_URL.get(k);
  if (!u) { const [c, g] = mkc(16 * sc, 22 * sc); plDraw(g, look, back, 0, 0, sc); u = c.toDataURL(); if (PL_URL.size > 200) PL_URL.clear(); PL_URL.set(k, u); }
  return u;
}
/* ---------- 選樣子的面板：開局（全部）、銅鏡（只有髮式、髮色） ---------- */
const PL_PICK = {
  head: ['short', 'topknot', 'long', 'bun', 'pony', 'braid', 'band', 'wild'],
  hair: ['#5a3a28', '#1e1a1e', '#3a2a22', '#7a4a2a', '#a8743a', '#4a3a4a', '#8a8480'],
  skin: [0, 3, 1, 2],
  body: [['m', ''], ['m', 'thin'], ['m', 'stout'], ['f', ''], ['f', 'thin'], ['f', 'stout']],
  cloth: ['#2f6f8f', '#2f4a6a', '#8a3a34', '#5d7a3a', '#5a3a6a', '#7a5a3a', '#3a3a4a', '#c8a040', '#e8e2d0']
};
const PL_DEF = () => ({ head: PLOOK.head, hair: PLOOK.hair, skin: PLOOK.skin, sex: 'm', cloth: PLOOK.cloth });
function plPanel(mirror, then) {
  const L0 = P.look || Object.assign(PL_DEF(), P.race && { race: P.race });
  openPanel({ locked: !mirror, c: Object.assign({}, L0), back: 0,
    render() {
      const c = this.c, E = Object.assign({}, P.eq, { head: null }), pv = (k) => plookOf(k, E, P.eqq || PL_NO, 0), alt = (k, v) => Object.assign({}, c, { [k]: v });   // 預覽不戴帽盔，看得到頭髮
      const btn = (arg, on, inner, t) => `<button class="lkc${on ? ' on' : ''}" type="button" data-act="set" data-arg="${arg}" title="${t || ''}">${inner}</button>`;
      const sw = (col) => `<i style="background:${col}"></i>`;
      const rows = [['髮', PL_PICK.head.map(h => btn('head:' + h, c.head === h, `<img src="${bustURL(pv(alt('head', h)), 'calm', 1)}" alt="">`))],
        ['色', xjrHairOf(c.race) ? [`<button class="lkc on" type="button" disabled title="生來就是這個髮色">${sw(xjrHairOf(c.race))}</button>`] : c.race === 'maomin' ? XJR_MAO.map(h => btn('hair:' + h, xjrMao(c.hair) === h, sw(h))) : PL_PICK.hair.map(h => btn('hair:' + h, c.hair === h, sw(h)))]];
      if (!mirror) rows.push(['膚', PL_PICK.skin.map(s => btn('skin:' + s, c.skin === s, sw(xjrSkin({ skin: s, race: c.race }))))],
        ['身', PL_PICK.body.map(([x, b]) => btn('body:' + x + ':' + b, (c.sex || 'm') === x && (c.build || '') === b, `<img class="tall" src="${plSprURL(pv(Object.assign({}, c, { sex: x, build: b })), 0, 2)}" alt="">`, (x === 'f' ? '女' : '男') + ({ thin: '・瘦', stout: '・壯' }[b] || '')))],
        ['衣', PL_PICK.cloth.map(h => btn('cloth:' + h, c.cloth === h, sw(h)))]);
      const lk = pv(c);
      return { title: mirror ? '銅鏡' : '你的樣子', cls: 'wide lkp-pan', body: `<div class="lkp">
<div class="lkp-pv"><img class="lkp-big" src="${plSprURL(lk, this.back, 6)}" alt="">
<div class="lkp-side"><img class="lkp-bust" src="${bustURL(lk, 'smile', 3)}" alt=""><button class="lkc lkp-turn" type="button" data-act="turn" title="轉身">↻</button></div></div>
<div class="lkp-rows">${rows.map(([n, b]) => `<div class="lkp-row"><span>${n}</span>${b.join('')}</div>`).join('')}</div></div>
<div class="opts">${optHTML({ act: 'ok', label: '就這樣' })}</div>` };
    },
    on: {
      set(a) { const [k, v, b] = a.split(':'); if (k === 'body') { this.c.sex = v; if (b) this.c.build = b; else delete this.c.build; } else this.c[k] = k === 'skin' ? +v : v; },
      turn() { this.back = this.back ? 0 : 1; },
      ok() { const c = this.c; P.look = { head: c.head, hair: c.hair, skin: c.skin, sex: c.sex || 'm', cloth: c.cloth }; if (c.build) P.look.build = c.build; const xr = P.race || c.race; if (xr && xr !== 'human') P.look.race = xr;
        if (mirror && (c.head !== L0.head || c.hair !== L0.hair)) log('你對著銅鏡把頭髮重新打理了一番。');
        save(); closePanel(); UI.refresh(); if (then) then(); }
    }
  });
}
const plWant = () => !window.ACT_FAST && !window.NO_TUT && S && P && !P.look && S.t === 480 && !S.turn;
{ const hp0 = helpPanel; helpPanel = function (first) { if (first && plWant() && !tutWant()) return plPanel(0, () => hp0(first)); return hp0(first); }; }   // 要走教學的：tut.js tutOpen 到了西山道才問樣子
// 重開一局（教學開局、死後重來、跳過教學）：選過的樣子跟著；說明頁的「重新開始」是真的從頭來（panels.js 清掉 P.look，再問一次）
{ const NG0 = newGame; newGame = function (o) { const L = P && P.look, r = NG0(o); if (L && P && !P.look) P.look = L; return r; }; }

/* ---------- 銅鏡（老窯客棧大堂，北牆下） ---------- */
Object.assign(O, { MIRROR: 1660 });
const PL_MIRROR = [101, 14];   // 兩間客房的門中間；(97,14) 會把底下那格夾成一格寬的夾道（tests/town.js）
ODEF[O.MIRROR] = { n: '銅鏡', b: true, s: false, l: 0, t: '木架上一面磨亮的銅鏡，住店的客人出門前在這裡整整頭髮。', mini: '#c8a050',
  use() { plPanel(1); }, hint() { return { how: '撞上去', act: '照鏡子', t: '', st: '改髮式、髮色', off: false }; } };
// 溪口村（新手村）的客店也一面：北牆下、木桶左邊；門前、櫃子都不擋，也不夾出一格寬的夾道
const PL_MIRROR_XK = [51, 43];
{ const B0 = MAPS.xikou.build; MAPS.xikou.build = function () { const r = B0.apply(this, arguments); OB[K(PL_MIRROR_XK[0], PL_MIRROR_XK[1])] = O.MIRROR; return r; }; }
// 開局叫 buildWorld、換回灰窯叫 MAPS.wild.build（renlu.js 另包了一層），兩條都放（放兩次無妨）
{ const put = () => { OB[K(PL_MIRROR[0], PL_MIRROR[1])] = O.MIRROR; };
  const B0 = buildWorld; buildWorld = function () { const r = B0.apply(this, arguments); put(); return r; };
  const W0 = MAPS.wild.build; MAPS.wild.build = function () { const r = W0.apply(this, arguments); put(); return r; }; }
{ const b0 = buildObjSprites; buildObjSprites = function () { b0();
  // 木架上一面圓銅鏡（俯視、左上受光）：圓鏡面亮黃銅，左上一道反光
  defObj(O.MIRROR, 16, 22, 1, 1, (g) => {
    R(g, 'rgba(20,16,30,.25)', 3, 19, 11, 3);
    R(g, OUT, 3, 17, 10, 4); R(g, '#5e3e28', 4, 18, 8, 2); R(g, '#7e5638', 4, 18, 8, 1);   // 底座
    R(g, OUT, 7, 12, 2, 6); R(g, '#7e5638', 7, 13, 1, 4);   // 柱
    R(g, OUT, 4, 1, 8, 12); R(g, OUT, 3, 2, 10, 10); R(g, OUT, 2, 4, 12, 6);
    R(g, '#8a5a24', 4, 2, 8, 10); R(g, '#8a5a24', 3, 4, 10, 6);   // 銅框
    R(g, '#d8b060', 5, 3, 6, 8); R(g, '#d8b060', 4, 5, 8, 4); R(g, '#b88a3a', 9, 8, 2, 2); R(g, '#b88a3a', 6, 9, 4, 1);   // 鏡面
    R(g, '#fff2c0', 5, 4, 2, 1); R(g, '#fff2c0', 5, 5, 1, 2); R(g, '#f6dc8a', 7, 4, 1, 1);   // 反光
  });
}; }

document.head.insertAdjacentHTML('beforeend', `<style>
.panel.lkp-pan { width: min(720px, 100%); }
.lkp { display: grid; grid-template-columns: auto 1fr; gap: 18px; align-items: start; }
.lkp-pv { display: flex; gap: 10px; align-items: flex-end; padding: 10px; background: #0f1a20; box-shadow: 0 0 0 1px var(--line); }
.lkp-big { width: 96px; height: 132px; image-rendering: pixelated; }
.lkp-side { display: grid; gap: 8px; justify-items: center; }
.lkp-bust { width: 96px; height: 96px; image-rendering: pixelated; background: #1a2830; box-shadow: 0 0 0 1px var(--line); }
.lkp-rows { display: grid; gap: 8px; }
.lkp-row { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.lkp-row > span { width: 20px; font: 600 13px var(--f-ui); color: var(--muted); }
.lkc { width: 40px; height: 40px; padding: 0; display: grid; place-items: center; background: #0f1a20; border: 1px solid #2a3d47; }
.lkc:hover { border-color: var(--accent); }
.lkc.on { outline: 2px solid var(--accent); background: #1c2c35; }
.lkc img { width: 32px; height: 32px; image-rendering: pixelated; object-fit: contain; }
.lkc img.tall { width: 28px; height: 38px; }
.lkc i { width: 24px; height: 24px; box-shadow: 0 0 0 1px #070b0e; }
.lkp-turn { font: 700 20px var(--f-ui); color: var(--paper); }
</style>`);
