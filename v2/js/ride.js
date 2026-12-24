'use strict';
/* V2-0B 騎術：一項新的熟練（行走組，靠身法），id 'qima'，存在 P.prof.qima（跟別的熟練一樣；舊存檔讀檔時 game.js 照 SHL_DATA.PROFS 補 0）。
 * 怎麼長：騎著趕路（離上一個記號 RD_RIDE.dist 格算一段，一段 +xp，一天最多 RD_RIDE.cap；原地來回刷不上去）、跑馬場自己下場（跑完 +5、頭馬 +10，boxi_race.js）、摔馬 +2（mount.js）。
 * 有什麼用：每十點一檔（rideFx）——摔馬機率、上下馬的分鐘、口哨叫得多遠、自己下場時馬的快與穩。熟練頁的說明欄寫「現在」與「下一個十點」。
 * 對外：rideLv() 0–100（沒有馬也回數字）；rideFx(lv) 那一檔的數字；rdHorse(n) 自己下場那一匹的底（給 boxi_race.js 與大賽用）。
 * 存檔：P.rd { a [圖, x, y] 上一個記號, d 哪一天, n 今天騎著長了多少 }，缺了補。 */
const RD_RIDE = { dist: 12, xp: 2, cap: 24 };   // 主線：一天 12 段（原本 20 段，熟得太快）
PROF.qima = { id: 'qima', grp: 'xing', attr: 'shen', name: '騎術', how: '騎馬趕路、跑馬場下場', perks: {} };
if (!SHL_DATA.PROFS.find(p => p.id === 'qima')) SHL_DATA.PROFS.push(PROF.qima);
skHow('qima', `騎著馬趕路（每離開 ${RD_RIDE.dist} 格算一段，一天最多 ${RD_RIDE.cap / RD_RIDE.xp} 段）`); skHow('qima', '跑馬場自己下場（贏了長得多）'); skHow('qima', '摔馬也長一點');
skPk('qima', 25, 'qima_25', '人馬相熟', '上馬只要 2 分鐘；被打到比較不會摔下來。');
skPk('qima', 50, 'qima_50', '鞍上穩當', '下馬不花時間；自己下場時馬跑得穩，起伏小。');
skPk('qima', 75, 'qima_75', '縱馬如風', '口哨叫得到 51 格外的馬；自己下場馬快 +3。');

function rideLv() { return P && P.prof && P.prof.qima ? P.prof.qima.lv : 0; }
// 每十點一檔：t＝第幾檔（0–10）；生手那一檔就是 mount.js MOUNT 的數字（時間兩分鐘一步，所以上下馬只分兩檔）
function rideFx(lv) {
  const t = Math.floor((lv === undefined ? rideLv() : lv) / 10);
  return { t, fall: Math.round((MOUNT.fall - 0.02 * t) * 100) / 100, on: t >= 2 ? MOUNT.onMins / 2 : MOUNT.onMins, off: t >= 5 ? 0 : MOUNT.offMins, whistle: MOUNT.whistle + 3 * t, spd: Math.floor(t / 2), tmp: Math.max(0, 2 - Math.floor(t / 4)) };
}
const rdNow = (f) => `被打到摔馬 ${Math.round(f.fall * 100)}%・上馬 ${f.on} 分、下馬${f.off ? ` ${f.off} 分` : '不花時間'}・口哨 ${f.whistle} 格・自己下場馬快 +${f.spd}${f.tmp < 2 ? `、起伏 −${2 - f.tmp}` : ''}`;
// 自己下場的那一匹：底跟原本的 RC_ME 一樣，騎術加快、減性子；那一匹的腳力、耐力、膽子照算（3 是平常，mount2.js）
const rdHorse = (n) => { const f = rideFx(), X = xrCur(), a = X ? X.a : [3, 3, 3]; return Object.assign({}, RC_ME, { n: n || RC_ME.n, spd: RC_ME.spd + f.spd + a[0] - 3, sta: RC_ME.sta + a[1] - 3, tmp: f.tmp + (a[2] < 3 ? 1 : 0) }); };

/* ---------- 騎著趕路長騎術 ---------- */
function rdStep() {
  const r = P.rd || (P.rd = {}), m = mapId();
  if (r.d !== day()) { r.d = day(); r.n = 0; }
  if (!r.a || r.a[0] !== m) { r.a = [m, P.x, P.y]; return; }
  if (Math.abs(P.x - r.a[1]) + Math.abs(P.y - r.a[2]) < RD_RIDE.dist) return;
  r.a = [m, P.x, P.y]; if (r.n >= RD_RIDE.cap) return;
  r.n += RD_RIDE.xp; gainProf('qima', RD_RIDE.xp);
}
{ const J0 = jiaoStep; jiaoStep = function () { J0(); if (mountRiding()) rdStep(); }; }   // game.js tryMove 走一步都會叫

/* ---------- 熟練頁的說明欄：現在這一檔、下一檔 ---------- */
{ const W0 = wbInfoOver; wbInfoOver = function (pn) {
  const h = W0(pn); if (pn.sp !== 'qima') return h;
  const lv = rideLv(), nx = lv >= 100 ? '' : `<dt>到 ${(Math.floor(lv / 10) + 1) * 10}</dt><dd>${esc(rdNow(rideFx(lv + 10 - lv % 10)))}</dd>`;
  return h.replace('</dl>', `<dt>現在</dt><dd>${esc(rdNow(rideFx(lv)))}</dd>${nx}</dl>`);
}; }

/* ---------- 圖示：馬頭 ---------- */
WB_ART.horse = (d) => {
  d.poly([[2, 5], [7, 1], [10, 1], [13, 6], [14, 15], [7, 15], [7, 10], [3, 9], [1, 7]], 'K');
  d.poly([[7, 1], [8, -1], [9, 1]], 'k'); d.line(10, 1, 14, 9, 'w'); d.line(11, 1, 14, 7, 'w'); d.line(13, 9, 14, 14, 'w');
  d.px(6, 4, 'Z'); d.px(2, 7, 'k'); d.line(3, 8, 6, 9, 'k'); d.line(7, 11, 13, 11, 'T');
};
WB_PROF_ART.qima = 'horse';

/* ---------- 驛丞、馬夫看你騎得怎樣說一句（有馬才說；一半的時候照常打招呼） ---------- */
const RD_TALK = [[10, ['「韁繩別勒那麼死，馬會慌。」', '「腳跟踩實了鐙，上馬才不會手忙腳亂。」']],
  [30, ['「坐得穩些了。多跑遠路，人跟馬就熟了。」', '「挨打的時候夾緊馬肚子，不容易摔。」']],
  [60, ['「看你上馬那一下，是騎慣了的人。」', '「去跑馬場自己下場試試，留著力氣到最後直道。」']],
  [101, ['「你這騎術，當驛卒都夠了。」', '「人馬一條心，口哨一吹老遠就過來。」']]];
const rdTalk = () => pick(RD_TALK.find(([lv]) => rideLv() < lv)[1]);
{ const G0 = greetLine; greetLine = function (e) {
  const d = e && e.k === 'npc' && DEF[e.def];
  return d && (d.coach || e.def === 'zx_groom') && S.mount && S.mount.own && rnd() < 0.5 ? rdTalk() : G0(e);
}; }
