'use strict';
/* V2-O2 節與介面的小補（第 52 批）：狀態列的節名、擠在一起的名牌、開山祭毛民自己的好處。說書台、「走散」的句子改在原檔。字首 wq。 */

/* ---------- 開山祭：毛民自己的好處（race_fest2.js 交頭山第一次繫上草繩時叫） ---------- */
// S.wo.mk 到幾時；加成在 race_fest2.js affixSum，狀態列借 race_fest.js 的「節福」那一格
function wqKin() { woS().mk = S.t + 5 * 1440; log('長者抓一把山土抹在你手背的毛上：「山認得你。」（往後 5 天採集收成再 +10%）', 'good'); }
{ const F0 = wnrBless; wnrBless = function () { const L = F0(); if (woOn('mk')) L.push(`山認得你：採集收成 +10%（還有 ${Math.ceil((S.wo.mk - S.t) / 1440)} 天）`); return L; }; }

/* ---------- 狀態列：放不下時節名不能全不見 ---------- */
// 先收「明天的事」、風與天氣、這一趟的帳（只留圖示）；還不夠，正在發生的事一起縮成四個字（#info.wqs）；再不夠才收成圖示，
// 但一定留一個有名字的：這張圖上正在過的節優先，沒有就留最前面那個。整條的樣子由 hud2.js infoRender 快取，字沒變不重量
infoFit = function () {
  const max = Math.min(560, app.clientWidth / 2 - 60), segs = [...infoEl.querySelectorAll('.seg')], of = (re) => segs.filter(s => re.test(s.className)).reverse(), wide = () => infoEl.offsetWidth > max;
  infoEl.classList.remove('wqs'); for (const s of segs) s.classList.remove('ico');
  const soon = (s) => /^・?(明天|再 )/.test(s.textContent), ev = of(/\bev\b/).filter(s => !soon(s)), keep = ev.find(s => s.dataset.tip === 'fl:' + flHere()) || ev[ev.length - 1];
  const cut = (L) => { for (const s of L) if (wide()) infoIco(s); };
  // 晴天那一段沒有圖示，收了會變空白：不收
  cut(segs.filter(soon).reverse().concat(of(/\b(wxw|w|tp)\b/).filter(s => s.querySelector('img'))));
  if (ev.length && wide()) infoEl.classList.add('wqs');
  cut(ev.filter(s => s !== keep));
};
document.head.insertAdjacentHTML('beforeend', '<style>#info.wqs .seg.ev .tx { max-width: 4em; overflow: hidden; }</style>');
