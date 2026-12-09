'use strict';
/* V2-IB 瘴氣（舊版 SPEC-REGION2 第 7 節、js/sick.js 的 zhangLv／zhangMul、sick_data.js 的 zhangH、zhangFog）：
 * 每一格有濃度 0／1／2（miasmaAt；每張圖用 MAPS[id].miasma(x, y) 自己說，沒有就是 0）。在有瘴氣的格子醒著待著，累積往一次瘴病擲骰走：
 * 濃度 1 每 6 小時、濃度 2 每 3 小時擲一次 sick.js 的瘴病（同腐骨沼的擲法）；霧天累積 ×1.5、戴蒙面巾 ×0.5、吃祛瘴丸 4 小時內不累積。
 * 睡覺不累積；在瘴氣裡露宿，醒來另擲一次（祛瘴丸的藥力還在就不擲）。離開瘴氣 10 分鐘以上，累積歸零。
 * 畫面：左上「瘴氣」牌子（累積幾成、滑鼠停留有說明）、畫面邊緣泛黃綠（越濃越重）、角色頭上偶爾咳嗽；進更濃的地方記一行。
 * 存檔 S.zz = { p 累積（0–1，到 1 擲一次）, off 離開瘴氣幾分鐘, ward 祛瘴丸藥力到幾時, night 露宿時待的最高濃度, lv 現在這格的濃度 }（舊存檔沒有就補）。
 * 對外：miasmaAt(x, y)、mzSt()。 */
const MZ = { H: SKC.zhangH || [0, 6, 3], FOG: SKC.zhangFog || 1.5, MASK: SHL_DATA.BASES.mask.zhangMask, WARD: 240, COUGH: 0.012, RESET: 10 };
const MZ_STR = {
  in: ['', '瘴氣貼著地面，吸一口就頭昏。（瘴氣：沼邊，6 小時擲一次瘴病）', '瘴氣濃得化不開，吸一口就頭昏。（瘴氣：深處，3 小時擲一次瘴病）'],
  out: '吸進來的氣乾淨了些。', pill: ['', '瘴氣・沼邊', '瘴氣・深處'], cough: ['咳咳……', '咳！咳咳……', '……咳。'], edge: ['', 'rgba(170,196,60,.32)', 'rgba(176,204,48,.55)']
};
function mzSt() { if (!S.zz) S.zz = {}; return Object.assign(S.zz, Object.assign({ p: 0, off: 0, ward: 0, night: 0, lv: 0 }, S.zz)); }
function miasmaAt(x, y) { const m = MAPS[mapId()]; return m && m.out && m.miasma ? m.miasma(x, y) : 0; }
const mzMask = () => !!(P.eq && P.eq.head === 'mask');
const mzWard = () => mzSt().ward > S.t;
const mzFog = () => /fog/.test(wxHere());
const mzMul = () => (mzFog() ? MZ.FOG : 1) * (mzMask() ? MZ.MASK : 1);

/* ---------- 每步（包在 mapTick 後面：每張圖都跑） ---------- */
function miasmaTick(o) {
  if (!P || S.over) return;
  const z = mzSt(), lv = miasmaAt(P.x, P.y);
  if (lv !== z.lv) { if (!P._away && !(o && o.sleep)) { if (lv > z.lv) log(MZ_STR.in[lv], 'bad'); else if (!lv) log(MZ_STR.out); } z.lv = lv; mzEdge(); }
  if (!lv) { z.off += 2; if (z.off > MZ.RESET) z.p = 0; return; }
  z.off = 0;
  if (P._camp) { if (!mzWard()) z.night = Math.max(z.night, lv); return; }   // 露宿：睡醒另擲一次（campSleep）
  if (P._away || (o && o.sleep) || mzWard()) return;   // 趕路、睡通鋪不算；祛瘴丸藥力內不累積
  z.p += STEP_H * mzMul() / MZ.H[lv];
  sickFix(); const x = P.sick, c = x.cur.zhang;
  if (z.p >= SKC.omenAt && !(c && c.sev === 'severe') && !(x.imm.zhang >= day())) sickOmen('zhang');
  if (z.p >= 1 - 1e-6) { z.p = 0; if (!sickCatch('zhang', SKL.zhang.base, 'swamp')) x.om.zhang = false; }
  if (rnd() < MZ.COUGH * lv) FLOATS.push({ ent: P, x: P.x, y: P.y, text: pick(MZ_STR.cough), color: '#d8e08a', t0: performance.now(), dur: 1300, bubble: 1 });
}
{ const MT0 = mapTick; mapTick = function (o) { MT0(o); miasmaTick(o); }; }
// 露宿醒來：睡的地方有瘴氣（祛瘴丸沒蓋住）就擲一次（舊版 sick.js：在沼地過夜）
{ const CS0 = campSleep; campSleep = function () {
  const z = mzSt(); z.night = 0; CS0();
  if (z.night && !S.over) { sickFix(); if (!sickCatch('zhang', SKL.zhang.base, 'swampNight')) P.sick.om.zhang = false; z.p = 0; }
  z.night = 0;
}; }
// 吃祛瘴丸：之後 4 小時不累積
{ const U0 = useItem; useItem = function (idx) {
  const it = P.inv[idx], n0 = it && it.id === 'pill_zhang' ? countItem('pill_zhang') : -1; U0(idx);
  if (n0 >= 0 && countItem('pill_zhang') < n0) { mzSt().ward = S.t + MZ.WARD; log('藥丸化開，一股涼氣從喉嚨沉到肚子裡：4 小時內瘴氣不累積。', 'good'); UI.refresh(); }
}; }

/* ---------- 畫面：畫面邊緣泛黃綠、狀態牌、說明卡 ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
#mzvig { position: absolute; inset: 0; pointer-events: none; opacity: 0; transition: opacity 1.2s, box-shadow 1.2s; }
#mzvig.on { opacity: 1; animation: mzBreath 5s ease-in-out infinite; }
@keyframes mzBreath { 0%, 100% { opacity: .8; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { #mzvig.on { animation: none; } }
</style>`);
{ const v = document.createElement('div'); v.id = 'mzvig'; v.setAttribute('aria-hidden', 'true'); $('vig').after(v); }
function mzEdge() {
  const v = $('mzvig'), lv = S && P && !S.over ? miasmaAt(P.x, P.y) : 0; if (!v) return;
  v.classList.toggle('on', lv > 0); if (lv) v.style.boxShadow = `inset 0 0 ${lv > 1 ? 150 : 110}px ${lv > 1 ? 44 : 26}px ${MZ_STR.edge[lv]}`;
}
function mzTag() {
  if (!S || !P) return ''; const z = mzSt(), lv = miasmaAt(P.x, P.y); if (!lv && !(z.p > 0)) return '';
  const pc = Math.floor(z.p * 100), w = mzWard();
  return `<span class="tag" style="color:${lv > 1 ? '#d4e04a' : '#b8c870'}"${tipAt('miasma')}>${lv ? MZ_STR.pill[lv] : '瘴氣'}・${w ? '藥力' : pc + '%'}</span>`;
}
{ const ST0 = stirTags; stirTags = function () { mzEdge(); return ST0() + mzTag(); }; }
TIPS.miasma = () => {
  const z = mzSt(), lv = miasmaAt(P.x, P.y), m = mzMul(), w = mzWard(), sev = P.sick && P.sick.cur.zhang;
  const rate = lv ? STEP_H * 30 * m / MZ.H[lv] : 0;   // 每小時累積多少
  return { t: `${lv ? MZ_STR.pill[lv] : '瘴氣（已離開）'}・累積 ${Math.floor(z.p * 100)}%`,
    what: '瘴澤一帶貼著地面的毒氣。待著會一點一點吸進去，累積滿了擲一次瘴病（沼邊 6 小時、深處 3 小時滿一次）。睡著不累積，在瘴氣裡露宿醒來擲一次。',
    now: w ? `祛瘴丸的藥力還在：不累積（還有 ${tDur(z.ward - S.t)}）。` : lv ? `每小時累積 ${Math.round(rate * 100)}%${mzFog() ? '（起霧 ×1.5）' : ''}${mzMask() ? '（蒙面巾 ×0.5）' : '（沒戴蒙面巾）'}。${sev ? '你已經染上瘴病。' : ''}` : '這裡沒有瘴氣；離開 10 分鐘以上累積歸零。',
    left: lv && !w && rate ? `照現在的速度，再 ${tDur((1 - z.p) / rate * 60)}擲一次瘴病。` : '',
    fix: '戴蒙面巾（瘴口村 8 兩，頭部）累積減半；吃祛瘴丸 4 小時內不累積；走出木柵或到瘴澤渡就沒有瘴氣。得了瘴病吃祛瘴丸或去藥鋪看診。' };
};
