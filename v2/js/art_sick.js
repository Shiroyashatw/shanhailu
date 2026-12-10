'use strict';
/* 第 31 批 PD：病況、狀態、素質的像素圖示（畫法同 art_skill.js 的 16×16 圖樣，登記在 WB_ART，名字前加 sick_／st_）。
 * 介面（共用：角色面板用，左下 HUD 的病況小籤之後也可以直接拿）：
 *   sickIcon(id)   病或狀態的圖網址（48×48）：fenghan 風寒、fuji 腹疾、zhang 瘴病、nong 化膿、re 熱症、zhoushang 咒傷、yi 時疫、dong 凍傷、
 *                  wound 傷口沒處理、cold 發冷、poison 中毒、bleed 流血、well 安好；沒有這個圖回 null
 *   sickDots(sev)  輕重的點：輕一點橙、重兩點紅（回 HTML）
 *   statIcon(k)    狀態條、素質用的圖網址（hp sat fat cold load qi，素質 id），沒有回 null */
const thermo = (d, fill, top) => {   // 溫度計：玻璃管、刻度、水銀到 top
  d.rect(6, 1, 4, 10, 'L'); d.rect(7, 2, 2, 9, 'F'); d.disc(8, 12, 3, 'L'); d.disc(8, 12, 2, fill); d.rect(7, top, 2, 12 - top, fill);
  for (const y of [3, 5, 7, 9]) d.px(10, y, 'D');
};
const skinCut = (d) => { d.disc(8, 8, 6, 'S'); d.ell(8, 12, 5, 1, 's'); };
Object.assign(WB_ART, {
  sick_cold(d) { thermo(d, 'B', 9); d.line(12, 2, 14, 4, 'C'); d.line(14, 2, 12, 4, 'C'); d.line(13, 1, 13, 5, 'C'); d.line(11, 3, 15, 3, 'C'); },
  sick_re(d) { thermo(d, 'R', 2); for (const x of [2, 13]) { d.px(x, 3, 'O'); d.px(x + 1, 4, 'O'); d.px(x, 5, 'O'); d.px(x + 1, 6, 'O'); d.px(x, 7, 'Y'); } },
  sick_fenghan(d) {
    d.disc(8, 7, 6, 'S'); d.ell(8, 10, 5, 2, 's'); d.disc(8, 8, 1, 'E'); d.line(4, 6, 6, 6, 'k'); d.line(10, 6, 12, 6, 'k');
    d.px(8, 10, 'B'); d.px(8, 11, 'C'); d.px(9, 12, 'C');   // 鼻水
    d.rect(1, 13, 14, 3, 'B'); d.rect(1, 13, 14, 1, 'C'); d.rect(11, 12, 3, 4, 'b');   // 圍巾
    d.line(0, 2, 2, 2, 'C'); d.line(0, 4, 1, 4, 'C');
  },
  sick_fuji(d) {
    d.ell(8, 10, 6, 5, 'S'); d.ell(9, 12, 5, 2, 's'); d.px(8, 10, 'k');   // 肚子、肚臍
    d.line(4, 8, 7, 10, 'R'); d.line(7, 10, 5, 12, 'R'); d.line(10, 7, 12, 9, 'R'); d.line(12, 9, 11, 11, 'R');   // 絞痛
    for (const x of [3, 7, 11]) { d.px(x, 3, 'G'); d.px(x + 1, 2, 'G'); d.px(x, 1, 'g'); d.px(x + 1, 4, 'g'); }   // 臭氣
  },
  sick_zhang(d) {
    d.disc(5, 9, 3, 'g'); d.disc(9, 7, 4, 'G'); d.disc(12, 10, 3, 'g'); d.rect(3, 10, 11, 3, 'g'); d.disc(9, 7, 2, 'G');
    d.rect(6, 7, 2, 2, 'Z'); d.rect(10, 7, 2, 2, 'Z'); d.line(7, 11, 11, 11, 'p');
    d.px(4, 14, 'P'); d.px(9, 15, 'P'); d.px(13, 14, 'P');
  },
  sick_nong(d) {
    skinCut(d); d.poly([[1, 6], [5, 2], [15, 10], [11, 14]], 'F'); d.line(5, 2, 15, 10, 'L'); d.line(1, 6, 11, 14, 'N');   // 繃帶
    d.disc(8, 8, 2, 'Y'); d.disc(8, 8, 1, 'G'); d.px(10, 7, 'y'); d.px(6, 10, 'y'); d.disc(4, 13, 1, 'Y'); d.px(4, 15, 'G');   // 滲出的膿
  },
  sick_wound(d) { skinCut(d); d.line(3, 10, 12, 4, 'r'); d.line(4, 11, 13, 5, 'R'); d.px(6, 12, 'R'); d.px(6, 13, 'R'); d.px(10, 10, 'R'); d.px(10, 11, 'r'); },
  sick_zhoushang(d) {
    d.rect(5, 1, 6, 14, 'T'); d.rect(5, 1, 6, 1, 't'); d.rect(5, 14, 6, 1, 't');
    d.line(8, 3, 8, 7, 'R'); d.line(6, 5, 10, 5, 'R'); d.px(7, 9, 'R'); d.px(9, 9, 'R');
    d.line(5, 8, 7, 10, 'p'); d.line(7, 10, 6, 12, 'p'); d.line(6, 12, 9, 14, 'p');   // 裂痕
    for (const [x, y] of [[2, 3], [13, 6], [2, 10], [14, 12], [3, 14]]) d.px(x, y, 'P');
  },
  sick_yi(d) { d.disc(8, 7, 5, 'F'); d.rect(5, 11, 6, 3, 'F'); d.rect(5, 6, 2, 2, 'Z'); d.rect(9, 6, 2, 2, 'Z'); d.px(8, 9, 'Z'); for (const x of [6, 8, 10]) d.px(x, 12, 'N'); d.px(2, 2, 'G'); d.px(13, 3, 'G'); },
  sick_dong(d) { d.rect(3, 3, 10, 10, 'C'); d.rect(3, 3, 10, 1, 'L'); d.rect(3, 3, 1, 10, 'L'); d.rect(12, 4, 1, 9, 'B'); d.rect(4, 12, 9, 1, 'B'); d.line(5, 5, 7, 5, 'F'); d.line(5, 6, 5, 7, 'F'); d.px(14, 1, 'C'); d.px(1, 14, 'C'); },
  sick_poison(d) { d.disc(8, 10, 4, 'G'); d.poly([[8, 1], [4, 9], [12, 9]], 'G'); d.ell(9, 12, 3, 1, 'g'); d.px(6, 8, 'F'); d.px(6, 9, 'F'); d.px(7, 11, 'Z'); d.px(10, 11, 'Z'); },
  sick_bleed(d) { for (const [x, y, r] of [[5, 9, 3], [12, 11, 2]]) { d.disc(x, y, r, 'R'); d.poly([[x, y - r - 4], [x - r, y], [x + r, y]], 'R'); d.px(x - 1, y - 1, 'E'); d.px(x + 1, y + r, 'r'); } },
  sick_well(d) { d.disc(5, 6, 3, 'G'); d.disc(11, 6, 3, 'G'); d.poly([[1.5, 7], [14.5, 7], [8, 14.5]], 'G'); d.line(4, 12, 8, 14, 'g'); d.px(4, 5, 'F'); d.px(5, 4, 'F'); d.px(14, 1, 'Y'); d.px(13, 2, 'Y'); d.px(15, 2, 'Y'); d.px(14, 3, 'Y'); },
  // 書與人：熟練樹上「要讀書」「要人教」的小記號
  st_bowl(d) { d.line(3, 0, 9, 6, 'W'); d.line(5, 0, 10, 6, 'w'); d.ell(8, 8, 6, 2, 'F'); d.rect(2, 8, 13, 1, 'L'); d.poly([[1.5, 9], [14.5, 9], [11, 14], [5, 14]], 'B'); d.line(3, 10, 13, 10, 'C'); d.rect(5, 14, 6, 1, 'b'); },
  st_book(d) { d.rect(2, 3, 12, 10, 'W'); d.rect(3, 3, 5, 9, 'F'); d.rect(8, 3, 5, 9, 'T'); d.line(8, 3, 8, 12, 'w'); for (const y of [5, 7, 9]) { d.line(4, y, 6, y, 'N'); d.line(9, y, 11, y, 'N'); } },
  st_man(d) { d.disc(8, 4, 3, 'S'); d.rect(5, 1, 7, 2, 'Z'); d.poly([[2, 15], [4, 9], [12, 9], [14, 15]], 'B'); d.rect(7, 9, 2, 6, 'b'); d.px(7, 4, 'Z'); d.px(9, 4, 'Z'); }
});
const SICK_ART = ['fenghan', 'fuji', 'zhang', 'nong', 're', 'zhoushang', 'yi', 'dong', 'wound', 'cold', 'poison', 'bleed', 'well'];
const sickIcon = (id) => (SICK_ART.includes(id) ? wbIcoURL('sk_sick_' + id) : null);
const sickDots = (sev) => `<i class="sdots ${sev}">${'<b></b>'.repeat(sev === 'severe' ? 2 : 1)}</i>`;
// 狀態條與素質的圖：沿用本事圖樣
const ST_ART = { hp: 'heart', sat: 'st_bowl', fat: 'moon', cold: 'snow', load: 'pack', qi: 'wind', book: 'st_book', man: 'st_man', karma: 'scale', favor: 'hand', wanted: 'mask',
  ti: 'armor_h', li: 'fist', shen: 'dodge', ling: 'eye', xin: 'pray', wu: 'star', kou: 'mouth' };
const statIcon = (k) => (ST_ART[k] ? wbIcoURL('sk_' + ST_ART[k]) : null);

/* ---------- 說明卡（stip.js TIPS 的格式）：傷口、安好 ---------- */
TIPS.wound = () => {
  const w = P.sick && P.sick.wound; if (!w) return null;
  return { t: '傷口沒處理', what: '打完一場掉了不少血，傷口還敞著。', now: '現在還沒有影響。', left: `${tDur(w.until - S.t)}內不處理，可能化膿。`,
    fix: `用止血或生肌的藥（${SICK_WOUND_MED.filter(k => ITEMS[k]).map(k => ITEMS[k].n).join('、')}），或到藥鋪看診。` };
};
TIPS.well = () => ({ t: '安好', what: '沒病、沒傷。', now: '', left: '', fix: '吃飽、睡好、別在雨雪裡待太久，就不容易生病。' });
