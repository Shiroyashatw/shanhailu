'use strict';
/* V2-C1 畫面收尾（第 51 批）。只換畫，不動規則與存檔。
 *   鎮民的淡影    包 see50.js 的 vbGhosts：被擋住的鎮民、差役、路人疊一層 .4；翻臉要打你的照怪的深淺。孩子、寵物、牲畜照舊
 *   waTags(html)  狀態列的牌子補小圖示（panels.js refreshHUD 叫）；WA_TAG 是「說明的鍵 → 圖示」
 *   waKing(look)  24×24 的王那張新圖：屍體在這支畫，水面的倒影、坐著的巫祝在 dun_abyss.js 叫
 *   懸賞令        擺在意圖記號正上方、置中，放大的也對得準
 *   怪的樣子      子鼠群前面那隻、鬥坑的號碼布（waCloth）、「大的」一圈鬃毛（waRuff）
 *   雨            有頂的物件（WA_ROOF）底下不落雨雪；屋簷邊滴水、濺一排水花（waDrip）
 * 開關 window.WA_OFF：畫回原樣。怪的樣子是載入時登記的，要在載入前設；其餘隨時切。 */
const WA = { NPC: .4, MS: 130 };

/* ---------- 鎮民的淡影 ---------- */
// 站著不動的，同一拍裡擋不擋得住只算一次
const WA_COV = new WeakMap();
function waCover(e, p) {
  const c = WA_COV.get(e); if (c && c[0] === p[0] && c[1] === p[1] && c[2] === S.t && c[3] === OB) return c[4];
  const r = vbCover(p); WA_COV.set(e, [p[0], p[1], S.t, OB, r]); return r;
}
// 一個人一張 48×52 的小圖（鎮民不放大，頭上留 34 格夠了），站著的每 MS 毫秒才重畫：鎮上一個畫面十幾個人都在牆後，每幀重畫太慢
const WA_GH = new WeakMap();
function waGhost(e, p, now) {
  const x = Math.round(p[0] * 16 - camx) - 16, y = Math.round(p[1] * 16 - camy) - 34; let G = WA_GH.get(e); if (!G) WA_GH.set(e, G = [...mkc(48, 52), -1e9]);
  if (ANIM.has(e.id) || FLASH.has(e.id) || !(now >= G[2] && now - G[2] < WA.MS)) {
    const g = G[1], v = vg; G[2] = now; g.clearRect(0, 0, 48, 52); g.save(); g.translate(-x, -y); vg = g; try { drawEnt(e, p, now); } finally { vg = v; g.restore(); }
  }
  vg.globalAlpha = WA.NPC; vg.drawImage(G[0], x, y); vg.globalAlpha = 1;
}
{ const F0 = vbGhosts; vbGhosts = function (now) {
  if (!window.WA_OFF) {
    const foe = [];
    for (const e of S.ents) {
      if (e.k !== 'npc' || e.dead || Math.abs(e.x * 16 + 8 - camx - VW / 2) > VW / 2 + 24 || Math.abs(e.y * 16 + 8 - camy - VH / 2) > VH / 2 + 24 || childIs(e)) continue;
      const p = rpos(e, now); if (!waCover(e, p) || !seeVis(e)) continue; if (e.st === 'h') foe.push([e, p]); else waGhost(e, p, now);
    }
    vbGhost(foe, now, VB.DIM);
  }
  return F0.apply(this, arguments);
}; }

/* ---------- 狀態列的小圖示：8×8，跟著火、流血那幾個同一套（art_elem.js elIco） ---------- */
Object.assign(EL_ICO_ROWS, {
  wa_wanted: [['.pppppp.', '.pprrpp.', '.pprrpp.', '.prrrrp.', '.prrrrp.', '.pppppp.', '.pkkkkp.', '.pppppp.'], { p: '#fdf0cc', r: '#e0402c', k: '#8a7460' }],
  wa_flee: [['....aa..', '....aa..', '.aaaab..', 'a..aabaa', '...aa...', '..aa.bb.', '.aa...b.', 'aa......'], { a: '#ffd890', b: '#c88a4a' }],
  wa_fight: [['w......w', 'ww....ww', '.ww..wa.', '..wwwa..', '...wa...', '.y.aw.y.', '..y..y..', '.b....b.'], { w: '#f4f8ff', a: '#a8b8d0', y: '#ffc83a', b: '#b0703a' }],
  wa_hide: [['..pppp..', '.pppppp.', '.pkkkkp.', '.pkekep.', '.pkkkkp.', '..pppp..', '.pppppp.', 'pppppppd'], { p: '#8a78c0', k: '#2c2444', e: '#ffe88a', d: '#5c4c90' }],
  wa_cold: [['aaaaaaaa', 'wbwbwbwb', 'wb.bwb.b', 'wb..wb..', '.b..wb..', '....wb..', '.....b..', '........'], { a: '#ffffff', w: '#d0f0ff', b: '#6ab4e8' }],
  wa_load: [['..kkkk..', '..k..k..', '.gggggg.', '.gwgggd.', 'gwgggggd', 'gwgggggd', 'gggggddd', '.dddddd.'], { k: '#d8a050', g: '#a8b0c8', w: '#f0f4ff', d: '#6c7290' }],
  wa_forbid: [['pppppppp', '.wwwwww.', '..wvvw..', '...vv...', '..w.vw..', '.w.vv.w.', '.wvvvvw.', 'pppppppp'], { p: '#e07ab0', w: '#ffe4f0', v: '#c04a90' }],
  wa_pal: [['..aa....', '.aaaa...', '.aaaabb.', '..aabbbb', '.aaa.bb.', 'aaaaabbb', 'aaaaabbb', 'aaaa.bbb'], { a: '#a8e890', b: '#5cb068' }],
  wa_corrupt: [['.pp..pp.', 'pwpk.ppp', 'ppkppppp', 'pppkpppd', '.pkpppd.', '..pkpd..', '...pd...', '........'], { p: '#ff6aa0', w: '#ffd8e8', k: '#5a1438', d: '#b83a70' }],
  wa_mist: [['...aaa..', '.aaaaaa.', 'aawwaaaa', 'aaaaaaad', '.ddddd..', '..aa.aaa', 'aaaaaad.', '.dd.dd..'], { a: '#f0606c', w: '#ffc8c0', d: '#a83048' }],
  wa_gas: [['...aaa..', '.aaaaaa.', 'aawwaaaa', 'aaaaaaad', '.ddddd..', '..aa.aaa', 'aaaaaad.', '.dd.dd..'], { a: '#b8d050', w: '#f4ffc0', d: '#74903a' }],
  wa_fog: [['...aaa..', '.aaaaaa.', 'aawwaaaa', 'aaaaaaad', '.ddddd..', '..aa.aaa', 'aaaaaad.', '.dd.dd..'], { a: '#d0d8f0', w: '#ffffff', d: '#8c98c0' }],
  wa_sick: [['..w..w..', '...w..w.', '..w..w..', 'bbbbbbbb', 'bkkkkkkb', '.bbbbbd.', '.bbbbdd.', '..dddd..'], { w: '#f0f8ff', b: '#f0b878', k: '#7a4830', d: '#b87840' }],
  wa_camp: [['...r....', '..rr.r..', '..roorr.', '.rroyor.', '.royyor.', '..oyyo..', 'bb.yy.bb', '.bbbbbb.'], { r: '#e8481f', o: '#ff962e', y: '#ffdc52', b: '#b0703a' }],
  wa_rest: [['..yy.www', '.yy....w', 'yyy...w.', 'yyy..www', 'yyyy....', '.yyyyyyo', '..yyyoo.', '........'], { y: '#ffe27a', o: '#e8a83a', w: '#d8e8ff' }],
  wa_ward: [['.yyyyyy.', '.yrrrry.', '.yyrryy.', '.yrrrry.', '.yyrryy.', '.yryryy.', '.yyyyyo.', '..y..o..'], { y: '#ffe070', r: '#e0402c', o: '#d89a30' }],
  wa_venom: [['......gg', '.....ggw', '....ggw.', '...ggw..', 'y.ggw...', '.yyw..g.', '.byy.ggg', 'b..y.ggd'], { g: '#8fe05a', w: '#f0f4ff', y: '#ffc83a', b: '#b0703a', d: '#4a9a3a' }],
  wa_guard: [['bbbbbbbb', 'bwaaaaab', 'bwayyaab', 'bwayyaab', 'baaaaadb', '.baaadb.', '..badb..', '...bb...'], { b: '#e4eef8', a: '#5a9ce0', w: '#b8dcff', y: '#ffd850', d: '#3a68a8' }],
  wa_rage: [['..r..r..', '..r..r..', 'rrr..rrr', '........', 'rrr..rrr', '..r..o..', '..o..o..', '........'], { r: '#ff5a4a', o: '#c83028' }],
  wa_chant: [['..yyyy..', '.y....y.', 'y..ww..y', 'y.wvvw.y', 'y.wvvw.y', 'y..ww..y', '.y....y.', '..yyyy..'], { y: '#ffe070', w: '#ffffff', v: '#c79bff' }],
  wa_back: [['...a....', '..aa....', '.aaaaaa.', '..aa..ab', '...a..ab', '......ab', '..aaaab.', '..bbbb..'], { a: '#ffa04a', b: '#c0602a' }],
  wa_lend: [['.rr..rr.', 'rrrwwrrr', 'rrwkwwrr', 'rrwkkwrr', '.rwwwwd.', '..rrrd..', '...rd...', '........'], { r: '#f0785a', w: '#fff4d8', k: '#5a3040', d: '#b84a3a' }],
  wa_lamp: [['...bb...', '..bbbb..', '.yyyyyy.', 'yywwwwyo', 'yywwwwyo', '.yyyyyo.', '..bbbb..', '...rr...'], { b: '#b0703a', y: '#ffc83a', w: '#fffbd8', o: '#e8902a', r: '#e0402c' }],
  wa_torch: [['....r...', '...rro..', '..rooor.', '..royor.', '...oyo..', '...bb...', '...bd...', '...bd...'], { r: '#e8481f', o: '#ff962e', y: '#ffe878', b: '#c88a4a', d: '#8a5430' }],
  wa_eye: [['........', '..aaaa..', '.awwwwa.', 'awwkbwwa', 'awwkkwwa', '.awwwwa.', '..aaaa..', '........'], { a: '#9bb0c8', w: '#f4f8ff', k: '#2c3850', b: '#7ab8f0' }],
  wa_ink: [['..kk....', '.kkkk.k.', '.kwkkk..', 'kkwkkkkk', '.kkkkkk.', '..kkkkk.', '.k.kk...', '...k..k.'], { k: '#7a68c8', w: '#e0dcff' }],
  wa_blind: [['d..d...d', '....d...', '.d....d.', 'a......a', '.aaaaaa.', '.a.aa.a.', 'a..a..a.', '...d..d.'], { a: '#f0e6d0', d: '#c8a870' }],
  wa_bless: [['...y....', '...y....', '..ywy...', 'yywwwyy.', '..ywy...', '...y...o', '...y....', '.o...o..'], { y: '#ffd050', w: '#fffbe0', o: '#ff9a4a' }],
  wa_mount: [['...b.b..', '..hbbbb.', '.hbbbkbb', '.hbbbbbb', 'hhbbb.dd', 'hbbbd...', 'hbbbbd..', 'bbbbbd..'], { b: '#d8924c', h: '#6a3c28', k: '#2a2030', d: '#a0643a' }],
  wa_boat: [['...w....', '...ww...', '...www..', '...wwww.', '...b....', 'bbbbbbbb', '.bbbbbb.', 'a.aaa.aa'], { w: '#fff4d8', b: '#c08048', a: '#6ab8f0' }],
  wa_tide: [['..www...', '.waaaw..', 'waa..aw.', 'aa......', 'aaa..www', 'baaaaaaa', 'bbbaaabb', '.bbbbbb.'], { w: '#ffffff', a: '#6ac8e0', b: '#3a88b8' }],
  wa_food: [['..wwww..', '.wwwwww.', 'wwwwwwww', 'rrrrrrrr', 'ryrryrrd', '.rrrrrd.', '..rrdd..', '..dddd..'], { w: '#fffaf0', r: '#e86a4a', y: '#ffe070', d: '#a83c30' }],
  wa_wind: [['..aaa...', '.....a..', 'aaaaaa..', '........', 'bbbbbbb.', '.......b', '.aaa..b.', '....ab..'], { a: '#f4fbff', b: '#a0d0e0' }],
  wa_wine: [['...bb...', '...rr...', '..gggg..', '..gwgg..', '...gd...', '.gggggd.', '.gwgggd.', '..gddd..'], { b: '#8a5430', r: '#e0402c', g: '#e8a050', w: '#ffe4b0', d: '#a86030' }],
  wa_bug: [['.k....k.', '..k..k..', '..pppp..', 'k.yppy.k', '.pppppp.', 'kpwppwpk', '.pppppp.', 'k.pppp.k'], { k: '#e0b0ff', p: '#9a6ae0', y: '#fff060', w: '#d8b8ff' }],
  wa_incense: [['..w.....', '...w....', '..w.....', '...r....', '...b....', '...b....', '.yyyyyo.', '..yyoo..'], { w: '#e8dcf0', r: '#ff6a3a', b: '#b08a60', y: '#c090d0', o: '#8a5aa0' }],
  wa_flag: [['b.......', 'brrrrrr.', 'brryyrr.', 'brryyrr.', 'brrrrro.', 'b.......', 'b.......', 'b.......'], { b: '#d8a050', r: '#e0503c', y: '#ffe070', o: '#a83028' }],
  wa_seal: [['..yyyy..', '..ywyo..', '...yo...', '..yyyo..', '.yywyyo.', 'yyyyyyoo', 'rrrrrrrr', '........'], { y: '#ffd050', w: '#fffbe0', o: '#d08a2a', r: '#e0402c' }],
  wa_medal: [['.r....r.', '.rr..rr.', '..rrrr..', '..yyyy..', '.yywwyo.', '.yywyyo.', '.yyyyoo.', '..oooo..'], { r: '#e0503c', y: '#ffd050', w: '#fffbe0', o: '#d08a2a' }],
  wa_trip: [['...bbb..', '...bbb..', '...bbb..', 'yyyyyyyy', '...bbbb.', '...bbbbb', '...ddddd', '........'], { b: '#c08048', y: '#ffe0a0', d: '#6a3c28' }],
  wa_break: [['bbb..bbb', 'baab.bab', 'baaab.ab', 'baab.aab', 'baaab.ab', '.bab.ab.', '..b.bb..', '........'], { b: '#f4e8d0', a: '#f2a030' }],
  wa_evil: [['.p....p.', '.pp..pp.', 'pppppppp', 'pyyppyyp', 'ppyppypp', 'pppppppd', '.pkwwkd.', '..pddd..'], { p: '#d84a4a', y: '#ffe070', k: '#3a1420', w: '#ffffff', d: '#982c38' }],
  wa_bow: [['...ww...', '.bbwwbb.', 'bb.ww.bb', 'bssssssb', '...dd...', '...dd...', '...dd...', '........'], { w: '#f0f4ff', b: '#c88a4a', s: '#e8e0d0', d: '#8a5430' }]
});
// 說明的鍵（stip.js tipAt）→ 圖示；同一個鍵有好幾種字的，用 [字, 圖示] 往下分。沒列到的給一顆星
const WA_TAG = [
  [/^wanted$/, 'wanted'], [/逃兵|^fugitive$/, 'flee'], [/^stance$/, 'fight'], [/^shadow$/, 'hide'], [/^stage:cold$/, 'cold'], [/^load$/, 'load'], [/^forbid$/, 'forbid'], [/^pal:/, 'pal'], [/^corrupt$/, 'corrupt'], [/^sick:/, 'sick'],
  [/^fire$/, 'camp'], [/^home:rest$/, 'rest'], [/^shield$/, 'ward'], [/^oil$/, 'venom'], [/^defend$/, 'guard'], [/^rage:/, 'rage'], [/^chant$/, 'chant'], [/^bk$/, 'back'], [/^lend$/, 'lend'], [/^light:torch$/, 'torch'], [/^(glow|light:.*)$|照明|銅燈/, 'lamp'], [/^dark$/, 'eye'],
  [/^ypink$/, 'ink'], [/^(fdlime|xl_mi)$/, 'blind'], [/^xl_man$/, 'trip'], [/^xl_brk$/, 'break'], [/^(cultbless|dsbless)$/, 'bless'], [/^mount$/, 'mount'], [/^hs2boat$/, 'boat'], [/^(hs2tide|nsbtide)$/, 'tide'], [/^yvfood$/, 'food'], [/^miasma$/, 'gas'],
  [/^(klmist|wg3floor)$|紅霧|清明台/, 'mist'], [/^(sw3gale|yc:wind)$|風・/, 'wind'], [/^wg3wine$/, 'wine'], [/^sflgu$/, 'bug'], [/^sflxiang$/, 'incense'], [/^mil(:|$)/, 'flag'], [/^seatp$/, 'seal'], [/^pgtitle$/, 'medal'], [/^evil$/, 'evil'], [/^yqload$/, 'bow'],
  [/^wnfx$/, 'lamp'], [/^wkr$/, 'flag'],
  [/^yc:(warm|icef|fire)$/, 'camp'], [/^yc:(eva|mist|clear)$/, 'fog'], [/^yc:eye$/, 'eye'], [/^yc:/, 'ward']
];
const waImg = (id) => `<img src="${elIcoURL(id)}" alt="" style="width:14px;height:14px;vertical-align:-2px;margin-right:1px;image-rendering:pixelated">`;
function waTagIco(key, text) {
  if (key === 'yqedge') return EX_ELICO[yqEdge()] || 'wa_venom';
  if (key === 'yc:block') return 'frz';
  const r = WA_TAG.find(([re]) => re.test(key) || re.test(text)); return 'wa_' + (r ? r[1] : 'bless');
}
function waTags(html) {
  return window.WA_OFF ? html : html.replace(/<span class=["]tag[^>]*>(?!<img)([^<]*)/g, (m, text) => {
    const key = (/data-tip="([^"]*)"/.exec(m) || [])[1] || ''; if (/^(jy|sack):/.test(key)) return m;
    return m.slice(0, m.length - text.length) + waImg(waTagIco(key, text)) + text;
  });
}

/* ---------- 24×24 的王：屍體 ---------- */
// 每一欄從上往下第一個有東西的像素（沒有的 999）
const WA_COL = new WeakMap();
function waCols(c) {
  let r = WA_COL.get(c); if (r) return r; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; WA_COL.set(c, r = new Array(c.width).fill(999));
  for (let x = 0; x < c.width; x++) for (let y = 0; y < c.height; y++) if (d[(y * c.width + x) * 4 + 3] > 127) { r[x] = y; break; }
  return r;
}
const waKing = (look, pose = 's0') => (!window.WA_OFF && look && VE24.has(cbKey(look)) ? cbImg(look, pose) : null);
{ const F0 = drawCorpse; drawCorpse = function (e, p) {
  const spr = waKing(eLook(e), 'z0'); if (!spr) return F0.apply(this, arguments);
  // 跟 skin.js 的同一個躺法（肚皮朝天、一攤血、兩格內描黃邊），圖本來就是一格半大，不用再放大
  const sx = Math.round(p[0] * 16 - camx), sy = Math.round(p[1] * 16 - camy);
  R(vg, 'rgba(60,10,10,.35)', sx - 1, sy + 12, 18, 3); vg.save(); vg.translate(sx + 8, sy + 15); vg.scale(e.fx < 0 ? -1 : 1, -1); vg.translate(-12, -Math.min(...waCols(spr)));
  if (Math.abs(e.x - P.x) <= 2 && Math.abs(e.y - P.y) <= 2) { const ed = edgeOf(spr); for (const [dx, dy] of DIRS) vg.drawImage(ed, dx, dy); }
  if (rotStage(e) === 2) vg.globalAlpha = .75;
  vg.drawImage(spr, 0, 0); vg.restore(); vg.globalAlpha = 1; SPARKS.push(K(e.x, e.y));
}; }

/* ---------- 懸賞令：貼在意圖記號上面、置中 ---------- */
// 放大有三種（王、大的、塊頭大的），各包在不同層：畫意圖記號時記下它的上緣落在畫布的哪裡，懸賞令照那裡擺、不跟著放大
let WA_TOP = null;
{ const F0 = foeMarks; foeMarks = function (e, sx, dy, now) {
  const r = F0.apply(this, arguments); if (!e.bt || e.btf) return r;
  const m = vg.getTransform(), N = VE_NOW, k = N ? N.k : 1, d = N ? Math.round(N.y - (N.y - dy) * k) : dy, top = d - (e.hp < e.mhp ? 10 : 7);
  WA_TOP = [Math.round(m.e + m.a * (sx + 8)), Math.round(m.f + m.d * (N ? N.y + (top - N.y) / k : top))]; return r;
}; }
{ const F0 = btMark; btMark = function (g, x, y) {
  const T = WA_TOP; WA_TOP = null; if (!T || g !== vg || window.WA_OFF) return F0.apply(this, arguments);
  const N = VE_NOW; VE_NOW = null; vg.save(); vg.setTransform(1, 0, 0, 1, 0, 0);
  try { F0.call(this, g, T[0] - 3, T[1] - 10 + (((NOW / 400) | 0) % 2)); } finally { vg.restore(); VE_NOW = N; }
}; }

/* ---------- 怪的樣子 ---------- */
if (!window.WA_OFF && !window.VE_OFF) {
  // 子鼠群：後面兩隻只探出一張臉，前面那隻大圓耳、白嘴、一條翹尾巴；疊到的地方先描一圈深色才分得開
  const face = ['p...p', 'paaap', 'aKaKa', 'awpwa', '.www.'];
  const big = [['.....aa...aa.', '.t...apa.apa.', 't....aaaaaaa.', 't..aaaaKaaKaa', 't.aaaaaeaaeaa', '.taaaawwppww.', '..aaaaawwwww.', '..pp.pp..pp..'], ['.....aa...aa.', '.....apa.apa.', '.t...aaaaaaa.', 't..aaaaKaaKaa', 't.aaaaaeaaeaa', '.taaaawwppww.', '..aaaaawwwww.', '.pp...pp.pp..']];
  VE.bsx_rats = Object.assign({}, VE.bsx_rats, { fur: '#9c84a8', pal: { e: '#ff5a4a', p: '#f8a8b4', t: '#f0a0a8', K: '#2a2030', w: '#fff4ec' }, draw(G, D, pose) {
    const f = cbF(pose) % 4, u = f % 2; for (const [B, x, y] of [[face, 1, 3 - u], [face, 9, 1 + u], [big[u], 1, 7]]) {
      B.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') for (const [a, b] of DIRS) if (G.c[(y + j + b) * 16 + x + i + a]) cbSet(G, x + i + a, y + j + b, 'K'); }); cbPut(G, B, x, y);
    }
  } });

  // 在原來的樣子上再加一樣：deco(G, 姿勢)
  const plus = (D, pal, deco) => Object.assign({}, D, { pal: Object.assign({}, D.pal, pal), draw(G, d, pose) { (D.draw || cbQuad)(G, D, pose); deco(G, pose); } });
  const topOf = (G, x, y0 = 0) => { for (let y = y0; y < 16; y++) if (G.c[y * 16 + x]) return y; return 16; };
  // 鬥坑的：背上一塊白號碼布、紅邊，一條紅肚帶；n 劃是幾號
  const waCloth = (D, x0, n) => plus(D, { n1: '#fffaf0', n2: '#e04434', n3: '#2a2030', n4: '#a82c34' }, (G) => {
    const y0 = Math.min(topOf(G, x0 + 1), topOf(G, x0 + 3)), on = { 1: [2], 2: [1, 3], 3: [0, 2, 4] }[n];
    for (let i = -1; i < 6; i++) for (let j = 0; j < 5; j++) cbSet(G, x0 + i, y0 + j, i < 0 || i > 4 || j === 4 || !j ? 'n2' : on.includes(i) ? 'n3' : 'n1');
    for (let y = y0 + 5; y < 12; y++) if (G.c[y * 16 + x0 + 2]) cbSet(G, x0 + 2, y, 'n4'), cbSet(G, x0 + 3, y, 'n4');
  });
  // 「大的」：脖子一圈蓬出來的淺色鬃毛（沒有脖子的長在身子上）；x 從哪一欄、w 幾欄、只在 y0–y1 這幾列找身子
  const waRuff = (D, fur, x, w, y1, y0 = 0) => plus(D, { r1: lwMix(fur, '#fff2d0', .78), r2: lwMix(fur, '#ffe0a8', .5), r3: lwMix(fur, '#8a6a5a', .5) }, (G, pose) => {
    const low = pose === 'z0' ? 14 : y1;
    for (let i = 0; i < w; i++) { const t = topOf(G, x + i, y0); if (t > low) continue; const u = t - (i % 2 ? 1 : 2); let b = t; while (b < low && G.c[(b + 1) * 16 + x + i]) b++; for (let y = Math.max(0, u); y <= b; y++) cbSet(G, x + i, y, y < t + 1 ? 'r1' : (y + i) % 3 === 0 ? 'r3' : y > b - 2 ? 'r3' : 'r' + (1 + (y + i) % 2)); }
  });
  // 怪 → [鬃毛從哪一欄, 幾欄, 到哪一列, 從哪一列]
  const RUFF = { wolf: [7, 3, 10], wolf_e: [7, 3, 10], boar: [7, 3, 11], redboar: [7, 3, 11], je_seam: [8, 2, 11], bug: [8, 3, 11], bug_e: [8, 3, 11], leech: [4, 3, 13], leech_e: [4, 3, 13], zz_toad: [5, 3, 13], zz_gu: [6, 3, 14, 10] };
  const PIT = { wolf: [4, 1], boar: [3, 2], redboar: [3, 3], xiao: [3, 1] };
  const WA_LOOK = {};
  const WA_CB = (m) => { const L = foeLook(m); return [L, CB[cbKey(L)]]; }, put = (m, k, L, D) => { CB['wa_' + k] = D; WA_LOOK[m] = Object.assign({}, L, { spr: 'wa_' + k }); for (const f of CB_FLD) if (f !== 'nsa') delete WA_LOOK[m][f]; };
  const L0 = {}; for (const m of [...Object.keys(RUFF), 'xiao', 'nsb_turtle']) L0[m] = WA_CB(m);
  const furOf = (m) => { const [L, D] = L0[m]; return D.own ? D.fur : L.fur || D.fur; };
  for (const m in PIT) put('pit_' + m, 'pit_' + m, L0[m][0], waCloth(L0[m][1], ...PIT[m]));
  for (const m in RUFF) { put('wjbig_' + m, 'big_' + m, L0[m][0], waRuff(L0[m][1], furOf(m), ...RUFF[m])); if (PIT[m]) put('wjbig_pit_' + m, 'big_pit_' + m, L0[m][0], waRuff(CB['wa_pit_' + m], furOf(m), ...RUFF[m])); }
  // 潮水漫上來的旋龜王：殼上的漩渦亮起來（nsb_dun.js 說「殼一下子亮了」）
  put('nsb_turtle_t', 'turtle_t', L0.nsb_turtle[0], Object.assign({}, L0.nsb_turtle[1], { fur: '#2c9ca8', pal: Object.assign({}, L0.nsb_turtle[1].pal, { s: '#e8fffa', v: '#8afff0', V: '#ffffff' }), shell: [['...s..aas.', '..aavvvaa.', '.aavaaavaa', 'aavaVvaava', 'aavavavava', 'aaavaavvaa', '1aavvva1a1', 'BBBBBBBBBB'], 1, 5] }));
  // 黑水的殺手：從蘆葦裡站起來的，戴一頂蘆葦斗笠；跟一般刺客分得出來
  WA_LOOK.hs_hunter = Object.assign({}, foeLook('hs_hunter'), { head: 'douli', hat: '#a89458' });
  { const F0 = foeLook; foeLook = function (mon) { return WA_LOOK[mon] || F0.apply(this, arguments); }; }
}

/* ---------- 有頂的物件：底下不落雨、雪、葉（art_fix50.js vdRoof 那幾樣一起） ---------- */
const WA_ROOF = new Set(('STALL MSTALL FSTALL QSTALL TWSTALL ZX_STALL XB_STALL JFSTALL FL_STALL SE_NSTALL WC_SHUTAN YU_STALL HS2_FSTALL HS2_YSTALL DS_STALL DH_STALL ZN2_STALL ZY_STALL HWX_EXPO XAM_S0 XAM_S1 XAM_S2 XAM_S3 XAM_S4 XAM_S5 XV_MY BSTALL '
  + 'SHED NH_SHED QQ_SHED QQ_HUT HS_SHED ZZ_TEASHED SN_SHED FEUD_SHED WH_SHED DS_TEASHED DS_BOOTH DH_SEIZE YZU_SHED ZY_STABLE ZD_TEA XC_SHADE XC_SHED XD_SHED XD_LEAF YB_TEASHED YB_SHELTER YG_BOARD YG_STALL YT_SHED YV_DS').split(' ').map((n) => O[n]).filter(Boolean));
// 畫面裡的那幾個，一幀找一次：[左, 上, 每一欄的頂, 高]。頂的斜邊、旁邊空著的地方照樣落雨
let WA_RF = null;
function waRoofs() {
  if (WA_RF && WA_RF.cx === camx && WA_RF.cy === camy) return WA_RF; const L = WA_RF = []; L.cx = camx; L.cy = camy;
  for (let y = Math.max(0, (camy >> 4) - 1), y1 = Math.min(MH - 1, ((camy + VH) >> 4) + 3); y <= y1; y++) for (let x = Math.max(0, (camx >> 4) - 3), x1 = Math.min(MW - 1, ((camx + VW) >> 4) + 1); x <= x1; x++) {
    const o = OB[y * MW + x]; if (!WA_ROOF.has(o) || !OBJSPR[o]) continue; const s = OBJSPR[o], c = s.v[0][0]; L.push([x * 16 - camx + s.ox, y * 16 - camy + s.oy, waCols(c), c.height]);
  }
  return L;
}
{ const F0 = xwShadows; xwShadows = function () { WA_RF = null; return F0.apply(this, arguments); }; }
{ const F0 = vdRoof; vdRoof = function (x, y, w = 1, h = 1) {
  if (F0.apply(this, arguments)) return true; if (window.VD_OFF || window.WA_OFF) return false;
  for (const [l, t, r, H] of waRoofs()) if (x < l + r.length && x + w > l && y < t + H && y + h > t) for (let i = Math.max(0, x - l); i < Math.min(r.length, x + w - l); i++) if (y + h > t + r[i]) return true;
  return false;
}; }
ODEF[O.NH_SHED].t = '長骨當柱、肋骨當樑，上頭蒙了幾張皮子，擋得住雨。';

/* ---------- 屋簷滴水：南面的簷口往下滴、牆腳濺一排水花；東西兩面濺在簷外 ---------- */
function waSplash(x, y, f, a) {
  vg.fillStyle = `rgba(226,240,252,${a})`;
  if (f === 0) { vg.fillRect(x, y - 1, 1, 1); vg.fillRect(x - 1, y, 3, 1); }
  else if (f === 1) { vg.fillRect(x - 2, y - 1, 1, 1); vg.fillRect(x + 2, y - 1, 1, 1); vg.fillRect(x, y - 2, 1, 1); vg.fillRect(x - 1, y, 3, 1); }
  else { vg.fillRect(x - 2, y, 1, 1); vg.fillRect(x + 2, y, 1, 1); }
}
function waDrip(now, na, wx) {
  const big = wx === 'downpour', T = big ? 620 : 1100, a = (big ? .9 : .7) * (1 - na * .5), V = vdBin();
  const open = (k) => V[k] < 0 && !OB[k];
  for (let y = Math.max(0, camy >> 4), y1 = Math.min(MH - 2, (camy + VH) >> 4); y <= y1; y++) for (let x = Math.max(1, camx >> 4), x1 = Math.min(MW - 2, (camx + VW) >> 4); x <= x1; x++) {
    const k = y * MW + x; if (V[k] < 0 || !wallish(OB[k])) continue; const sx = x * 16 - camx, sy = y * 16 - camy;
    if (open(k + MW)) for (let i = 0; i < 3; i++) {
      const h = h2(x * 3 + i, y, 10380), t = (now / T + h * 7) % 1, px = sx + 2 + i * 5 + ((h * 97 | 0) % 3);
      if (t < .4) { vg.fillStyle = `rgba(206,226,246,${a * .8})`; vg.fillRect(px, sy + 5 + Math.round(t * 27), 1, 2); } else if (t < .82) waSplash(px, sy + 18, ((t - .4) / .14) | 0, a);
    }
    for (const d of [-1, 1]) if (open(k + d)) for (let i = 0; i < 2; i++) {
      const h = h2(x * 5 + d, y * 2 + i, 10381), t = (now / T + h * 7) % 1; if (t < .42) waSplash(d < 0 ? sx - 6 : sx + 21, sy + 4 + i * 8 + ((h * 89 | 0) % 3), (t / .14) | 0, a * .85);
    }
  }
}
{ const F0 = wxParticles; wxParticles = function (now, na, wx) { const r = F0.apply(this, arguments); if ((wx === 'rain' || wx === 'downpour') && !window.WA_OFF && !window.VD_OFF && outdoors()) waDrip(now, na, wx); return r; }; }
