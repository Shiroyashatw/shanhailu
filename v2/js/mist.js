'use strict';
/* V2-CC 紅霧潮、侵蝕、會唸咒的敵人。
 * 紅霧潮的排程照舊版 SHL_TIME（time.js 3.5：連續西風，前兆一天、來襲最多三天、過後兩天、一年最多四次），直接問 wxEventAt；
 * 侵蝕照舊版 game.js addCorrupt（0–30、每點生命上限 −1、最低 10）。數字讀 SHL_DATA.WX.REDMIST、WX_STR。
 * 存檔欄位：P.corrupt 侵蝕、P.mistAcc 來襲時待在枯骨獸徑累積的分鐘、S.mistSaid 上一次說過的階段。
 * 對外：mistPhase(t)、corruptAdd(n, why)、corruptLost()；敵人頭上的光環 foeRings（render.js 叫）。 */
const RMIST = SHL_DATA.WX.REDMIST, RMS = SHL_DATA.WX_STR, CORRUPT_MAX = 30;

/* ---------- 紅霧潮 ---------- */
// 'omen' 前兆、'strike' 來襲、'after' 過後、'' 沒有（V2-CD 的戒嚴也問這支）。測試照天候的強制：SHL_TIME._force({ ev: { kind: 'redmist', phase } })
function mistPhase(t) { const ev = SHL_TIME.wxEventAt(t === undefined ? S.t : t); return ev && ev.kind === 'redmist' ? ev.phase : ''; }
const inMistZone = () => onWild() && (areaAt(P.x, P.y) || [])[0] === '枯骨獸徑';   // 舊版 REDMIST.WEST 第二版只有枯骨獸徑
const mistNight = () => Math.floor((S.t - 720) / 1440);   // 一夜（中午到中午）擲一次

/* ---------- 侵蝕 ---------- */
function mistFix() { if (P.corrupt === undefined) P.corrupt = 0; }
// 被侵蝕吃掉的生命上限（生命條上畫成暗紫紅那一段）
function corruptLost() { const b = 50 + attrVal('ti') * 3; return b - Math.max(10, b - (P.corrupt || 0)); }
// 統一入口：飄紫紅字、畫面邊緣閃一下；why 有給就寫一行訊息。回傳實際變了多少
function corruptAdd(n, why) {
  const a = P.corrupt || 0; P.corrupt = clamp(a + Math.round(n), 0, CORRUPT_MAX); const d = P.corrupt - a; if (!d) return 0;
  FLOATS.push({ ent: P, x: P.x, y: P.y, text: `侵蝕 ${d > 0 ? '+' : '−'}${Math.abs(d)}`, color: d > 0 ? '#ff5a9a' : '#d8b4f0', t0: performance.now(), dur: 1400 });
  edgeFlash(d > 0 ? 'rgba(176,24,70,.75)' : 'rgba(170,140,220,.5)');
  if (d > 0) P.hp = Math.min(P.hp, maxHp());
  if (why) log(d > 0 ? `${why}，侵蝕 +${d}（生命上限 −${corruptLost()}）。` : `${why}，侵蝕 −${-d}。`, d > 0 ? 'bad' : 'good');
  UI.refresh(); return d;
}
let EDGE_EL = null;
function edgeFlash(col) {
  if (!EDGE_EL) { EDGE_EL = document.createElement('div'); EDGE_EL.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;opacity:0'; $('app').appendChild(EDGE_EL); }
  EDGE_EL.style.boxShadow = `inset 0 0 90px 24px ${col}`;
  EDGE_EL.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 750, easing: 'ease-out' });
}
document.head.insertAdjacentHTML('beforeend', '<style>#b-hp i { position: relative; } #b-hp i s { position: absolute; right: 0; top: 0; bottom: 0; background: repeating-linear-gradient(135deg, #5a1630 0 3px, #44102a 3px 6px); box-shadow: inset 1px 0 0 #c04a78; }</style>');
// refreshHUD 叫：生命條右端被吃掉的一段
function hpBarEaten(lost) {
  const i = $('b-hp').querySelector('i'); let s = i.querySelector('s'); if (!s) { s = document.createElement('s'); i.appendChild(s); }
  s.style.width = lost ? (lost / (maxHp() + lost) * 100) + '%' : '0';
}
const corruptTags = () => P.corrupt > 0 ? `<span class="tag" style="color:#ff6aa0"${tipAt('corrupt')}>侵蝕 ${P.corrupt}</span>` : '';

/* ---------- 每步（tickPlayer）：換階段說一聲、來襲時待在獸徑每 4 小時 +1、瘴病重症每天 +1 ---------- */
const MIST_LOG = {
  omen: '天色有變：紅霧潮的前兆。傍晚西邊的天發紅，明天紅霧要往東漫，枯骨獸徑一帶別久待。',
  strike: '紅霧潮來了。' + RMS.wildWarn.redmist,
  after: '紅霧潮過去了。枯骨獸徑留下一叢血苔，這幾天採到好貨的機會大。'
};
function mistTick(o) {
  const ph = mistPhase();
  if (ph !== (S.mistSaid || '')) {
    S.mistSaid = ph;
    if (ph) { log(MIST_LOG[ph], ph === 'after' ? 'good' : 'bad'); if (!P._away) UI.float(P.x, P.y, { omen: '西天發紅', strike: '紅霧來了', after: '紅霧退了' }[ph], '#ff7a8a'); }
  }
  if (ph === 'strike' && inMistZone()) {
    if (!P._mistIn && !P._away) { P._mistIn = 1; log(RMS.wildWarn.redmist, 'bad'); }
    P.mistAcc = (P.mistAcc || 0) + 2;
    if (P.mistAcc >= RMIST.CORRUPT_H * 60) { P.mistAcc -= RMIST.CORRUPT_H * 60; corruptAdd(1, '紅霧漫過來'); }
  } else P._mistIn = 0;
  if (S.t % 1440 === 360) {   // 瘴病重症：每天侵蝕 +1（舊版 sick_data severe.corruptDay）
    const n = sickList().reduce((s, c) => s + (c.sev === 'severe' && SKL[c.id].severe.corruptDay || 0), 0);
    if (n) corruptAdd(n, SKL.zhang.name + '纏身');
  }
}
// 每小時（beast.js beastHour）：來襲的夜裡，枯骨獸徑的獸四成換成紅霧妖（舊版 WRAITH_P）；天亮或紅霧退了換回來。看得到的不換
function mistBeasts() {
  const on = mistPhase() === 'strike' && nightOut(), nt = mistNight();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || e.aw || e.lair === undefined) continue;
    const l = LAIRS[e.lair]; if (!l || !l.src || l.src[0] !== 'kugu') continue;
    if (mdist(e, P) < HIDE_R && los(e.x, e.y, P.x, P.y)) continue;
    if (on && !e.mon0 && e.mistN !== nt) { e.mistN = nt; if (rnd() < RMIST.WRAITH_P) { e.mon0 = e.mon; foeSwap(e, 'wraith'); } }
    else if (!on && e.mon0) { foeSwap(e, e.mon0); delete e.mon0; }
  }
}
function foeSwap(e, id) { e.mon = id; e.hp = e.mhp = FOE[id].hp; e.pi = 0; e.charged = 0; e.bar = 0; e._hp = e.hp; }

/* ---------- 紅霧潮過後的採集點：血苔（可採兩份）、霧蘭（舊版 cs_orchid：過後三天內，或平常 3%） ---------- */
Object.assign(GN, { [O.GN_MOSS]: { item: 'blood_moss', kind: 'herb', n: RMIST.MOSS.max, mist: 'after' }, [O.GN_ORCHID]: { item: 'mist_orchid', kind: 'herb', sp: 'cs_orchid' } });
GN[O.GN_ORCHID].when = SHL_CRAFT_DATA.SPAWNS.find(s => s.id === 'cs_orchid').when;
LAYOUT.枯骨獸徑.push([O.GN_MOSS, 1], [O.GN_ORCHID, 1]);

/* ---------- 祭窟巫祝：兩個，守在腐骨沼最南端沉淵祭窟封著的洞口前（洞口 51,77） ---------- */
FZ_LAIRS.push({ x: 51, y: 74, m: 'shaman', max: 2, label: '祭窟巫祝', rad: 2, fix: 1 });

/* ---------- 鎮上的人會提、看天色 ---------- */
const MIST_TALK = {
  omen: [RMS.omenTalk.redmist, '西邊天紅成那樣，明天紅霧怕是要漫過來。', '我家老頭說，天發紅就別往獸徑去。'],
  strike: ['紅霧壓在西邊，枯骨獸徑那頭夜裡有東西在霧裡走。', '貨郎都不出門了，等紅霧退了再說。', '霧裡待久了，人會被吃掉一截命。'],
  after: ['紅霧退了。獸徑那邊會冒出血苔，藥鋪收。', '紅霧剛退，這幾天採藥的都往西邊跑。']
};
function mistTalk(e) { const ph = mistPhase(); return ph && e.k === 'npc' && rnd() < (ph === 'after' ? .3 : .6) ? pick(MIST_TALK[ph]) : null; }
// 露宿選單的「看天色」（不花時間）：野營 50 看得出連日天象的前兆（舊版 WX_STR.skyTip）
const skyOpt = () => optHTML({ act: 'sky', label: RMS.sky, extra: '不花時間' });
function skyRead() {
  const lv = profLv('ying'), ev = SHL_TIME.wxEventAt(S.t), nx = SHL_TIME.wxEventAt(S.t + 1440), kn = (k) => RMS.kinds[k];
  let t = `抬頭看天：現在${SHL_DATA.TIME_STR.weather[wxNow()]}。`;
  if (lv < 50) t += `你看不出有沒有大變天。（野營 ${lv}／50）`;
  else if (ev && ev.phase === 'strike') t += RMS.skyStrike.replace('{kind}', kn(ev.kind));
  else if (ev && ev.phase === 'omen') t += RMS.skyOmen[ev.kind].replace('{kind}', kn(ev.kind));
  else if (nx && nx.phase === 'omen') t += RMS.skyOmen[nx.kind].replace('{kind}', kn(nx.kind));
  else t += RMS.skyNone;
  log(t); say(P, t, { ms: 4200 });
}

/* ---------- 畫面：前兆的西天、來襲時枯骨獸徑的紅霧、紅霧妖的光（render.js 光影之後叫） ---------- */
let MIST_BASE = null;   // 紅霧底層的小圖（mkc 的 [畫布, 筆]）
function mistFx(now, hh, na) {
  const ph = mistPhase(); if (!ph || ph === 'after') return;
  // 傍晚西邊天色發紅：畫面左邊壓一層紅（前兆最濃；來襲時淡一點）
  const dusk = hh >= 16 && hh < 21 ? 1 - Math.abs(hh - 18.5) / 2.5 : 0;
  if (dusk > 0) {
    const a = (ph === 'omen' ? .6 : .36) * dusk, gr = vg.createLinearGradient(0, 0, VW * .75, VH * .25);
    gr.addColorStop(0, `rgba(190,20,40,${a})`); gr.addColorStop(.45, `rgba(200,40,50,${a * .45})`); gr.addColorStop(1, 'rgba(200,40,50,0)');
    vg.fillStyle = gr; vg.fillRect(0, 0, VW, VH);
  }
  if (ph !== 'strike' || !onWild()) return;
  const A = AREAS.find(a => a[0] === '枯骨獸徑'); if (!A) return;
  const x0 = (A[1] - A[3] - 2) * 16, x1 = (A[1] + A[3] + 4) * 16, span = x1 - x0, dim = 1 - na * .35;
  if (x1 - camx < 0 || x0 - camx > VW || (A[2] - A[4] - 2) * 16 - camy > VH || (A[2] + A[4] + 2) * 16 - camy < 0) return;
  // 整區一層暗紅的底：每格兩點的小圖，橢圓的邊用雜訊咬出毛邊、整片慢慢往東飄，放大時抹平；再疊一團團從西往東流的濃霧
  const bx = A[1] - A[3] - 3, by = A[2] - A[4] - 3, bw = (A[3] + 3) * 4 + 2, bh = (A[4] + 3) * 4 + 2, drift = now / 9000;
  if (!MIST_BASE || MIST_BASE[0].width !== bw || MIST_BASE[0].height !== bh) MIST_BASE = mkc(bw, bh);
  const mg = MIST_BASE[1], im = mg.createImageData(bw, bh), dd = im.data;
  for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
    const tx = bx + i / 2, ty = by + j / 2, d = Math.hypot((tx - A[1]) / (A[3] + 1.5), (ty - A[2]) / (A[4] + 1.5));
    const m = 1 - d + (vnoise(tx / 3 - drift, ty / 3, 221) - .5) * .7 + (vnoise(tx / 1.3 - drift * 2, ty / 1.3, 222) - .5) * .22;
    if (m <= 0) continue;
    const k = (j * bw + i) * 4; dd[k] = 120; dd[k + 1] = 18; dd[k + 2] = 32; dd[k + 3] = 255 * dim * Math.min(.34, .08 + m * .6) * Math.min(1, m / .15);   // 邊上從 0 淡進來，不在 m＝0 處一下跳到 .08（放大後看得出一格一格）
  }
  mg.putImageData(im, 0, 0);
  vg.imageSmoothingEnabled = true; vg.drawImage(MIST_BASE[0], bx * 16 - camx, by * 16 - camy, bw * 8, bh * 8); vg.imageSmoothingEnabled = false;
  let gr;
  for (let i = 0; i < 34; i++) {
    const r = 34 + h2(i, 4, 220) * 40, cx = x0 + ((h2(i, 1, 220) * span + now * (.012 + h2(i, 2, 220) * .012)) % span) - camx, cy = (A[2] + (h2(i, 3, 220) - .5) * 2 * A[4]) * 16 + Math.sin(now / 3000 + i) * 6 - camy;
    const ex = ((cx + camx) / 16 - A[1]) / (A[3] + 2), ey = ((cy + camy) / 16 - A[2]) / (A[4] + 1), edge = 1 - Math.min(1, ex * ex + ey * ey); if (edge <= 0) continue;
    if (cx < -r * 1.8 || cx > VW + r * 1.8 || cy < -r || cy > VH + r) continue;
    const dark = i % 3 === 0, a = (dark ? .34 : .34) * edge * dim, c = dark ? '96,10,24' : '214,92,96';
    vg.save(); vg.translate(cx, cy); vg.scale(1.8, .6); gr = vg.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); vg.fillStyle = gr; vg.fillRect(-r, -r, r * 2, r * 2); vg.restore();
  }
  for (const e of S.ents) {   // 紅霧妖身上的光：夜裡也看得到一團紅
    if (e.dead || e.mon !== 'wraith') continue;
    const p = rpos(e, now), cx = p[0] * 16 + 8 - camx, cy = p[1] * 16 + 6 - camy, rr = 20 + Math.sin(now / 300 + e.x) * 2; if (cx < -rr || cy < -rr || cx > VW + rr || cy > VH + rr) continue;
    gr = vg.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, `rgba(255,70,80,${.22 + na * .2})`); gr.addColorStop(1, 'rgba(255,70,80,0)');
    vg.globalCompositeOperation = 'lighter'; vg.fillStyle = gr; vg.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); vg.globalCompositeOperation = 'source-over';
  }
}

/* ---------- 敵人頭上的光環：唸咒紫、蓄力橘；跟玩家的跑條同一套畫法（act.js ringDraw）。打斷時碎掉 ---------- */
// 打到失衡、正在唸咒或蓄力的那一手沒了（combat.js stagger 叫）
function foeBroke(e, spell) {
  e._brk = { t0: performance.now(), col: spell ? '#c79bff' : '#f2a03a', r: e._rt || 0 };
  FLOATS.push({ ent: e, x: e.x, y: e.y, text: '打斷！', color: '#fff1b0', t0: performance.now(), dur: 1200 });
  log(spell ? `${eName(e)}的〈${FOE[e.mon].spell.name}〉被打斷了！` : `${eName(e)}的蓄力被打斷了！`, 'good');
}
function foeRings(now) {
  const r = Math.max(9, zoom * 4.2), dn = !outdoors();
  for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || (dn && !VIS[K(e.x, e.y)])) continue;
    const b = e._brk && now - e._brk.t0 < 650 ? e._brk : null; if (!e.charged && !b) continue;
    const p = rpos(e, now), cx = (p[0] * 16 + 8 - camx) * zoom, cy = (p[1] * 16 - camy - 3 - (e.hp < e.mhp ? 3 : 0) - 5) * zoom;
    if (cx < -40 || cy < -40 || cx > cv.width + 40 || cy > cv.height + 40) continue;
    if (b) {   // 碎掉：八片弧往外飛、淡掉
      const t = (now - b.t0) / 650; ctx.lineWidth = Math.max(3, r * .32); ctx.strokeStyle = b.col; ctx.globalAlpha = 1 - t;
      for (let i = 0; i < 8; i++) { const a0 = i * Math.PI / 4 + t * .8, d = t * r * 1.6, ox = Math.cos(a0 + .4) * d, oy = Math.sin(a0 + .4) * d; ctx.beginPath(); ctx.arc(cx + ox, cy + oy, r, a0, a0 + .55); ctx.stroke(); }
      ctx.globalAlpha = 1; continue;
    }
    const want = clamp((e.bar || 0) / ATB.FULL, 0, 1); e._rt = (e._rt || 0) + (want - (e._rt || 0)) * .08;   // 照行動條慢慢填滿（每手只動一次，畫面上補成連續的）
    const spell = e.charged === 'spell';
    ringDraw(cx, cy, r, e._rt, spell ? '#c79bff' : '#f2a03a', spell || e.xlW ? FOE[e.mon].spell.name : '蓄力', .35);
  }
}
