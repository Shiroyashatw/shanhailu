'use strict';
/* PB 抬頭資訊重排（製作人回饋 5、9、10）
 * 1. 左上一條資訊列 #info：時段・時刻｜天氣｜風｜日期｜正在發生的大事（紅）｜明天的事（黃），每段一個小圖示。
 *    字照舊由 panels.js hudClock 與包它的各檔（fest3、meet2、wx 的 refreshHUD）寫進 #c-time／#c-date；這裡在它們寫完後排成一段一段。
 *    一列放不下：從後面的段落起只留圖示（字在提示框）。右上 #clock 只留地名與小地圖。
 * 2. 動作列改成一排圖示鈕：圖示＋角落的按鍵字，名稱說明在提示框（TIPS.btn）；情境鈕（自首、上下馬）排最左、另上色。 */

/* ---------- 小圖示：12×12（資訊列，畫成 24px）、16×16（動作鈕，畫成 32px） ---------- */
const HU_PAL = { o: OUT, y: '#f6dc6a', Y: '#f0a030', w: '#e8eef2', g: '#9bb0ab', G: '#5d7682', b: '#7fc0f0', B: '#3c6a9a', r: '#e5604f', R: '#8a2a22',
  k: '#8a5c34', K: '#c99562', s: '#f0c8a0', m: '#c3c7d4', M: '#8e92a3', h: '#d9b45a', n: '#2b4a6a', p: '#f4e6a8' };
const HU_ART = {
  sun: ['.....yy.....', '.y...yy...y.', '..y......y..', '....yyyy....', '...yyyyyy...', 'yy.yyyyyy.yy', 'yy.yyyyyy.yy', '...yyyyyy...', '....yyyy....', '..y......y..', '.y...yy...y.', '.....yy.....'],
  moon: ['....ppp.....', '..ppp.......', '.ppp........', '.pp.........', 'ppp.........', 'ppp.........', 'ppp.........', 'ppp.......p.', '.ppp.....pp.', '.pppp..ppp..', '..ppppppp...', '....ppp.....'],
  dawn: ['............', '.....yy.....', '..y..yy..y..', '...y....y...', '....yyyy....', '..yyyyyyyy..', '.yyyyyyyyyy.', 'GGGGGGGGGGGG', '............', '.GGGG..GGGG.', '............', '...GGGGGG...'],
  dusk: ['............', '.....YY.....', '..Y..YY..Y..', '...Y....Y...', '....YYYY....', '..YYYYYYYY..', '.YYYYYYYYYY.', 'GGGGGGGGGGGG', '............', '.GGGG..GGGG.', '............', '...GGGGGG...'],
  cloud: ['............', '............', '............', '....www.....', '...wwwww....', '.wwwwwwwww..', 'wwwwwwwwwwww', 'wwwwwwwwwwww', '.gggggggggg.', '............', '............', '............'],
  rain: ['....ggg.....', '...ggggg....', '.ggggggggg..', 'gggggggggggg', 'gggggggggggg', '.GGGGGGGGGG.', '............', '.b...b...b..', 'b...b...b...', '............', '..b...b...b.', '.b...b...b..'],
  snow: ['....ggg.....', '...ggggg....', '.ggggggggg..', 'gggggggggggg', 'gggggggggggg', '.GGGGGGGGGG.', '............', '.w...w...w..', 'www.www.www.', '.w...w...w..', '............', '...w...w....'],
  fog: ['............', '.gggggggg...', '............', '...gggggggg.', '............', 'gggggggggg..', '............', '..gggggggggg', '............', '.gggggggg...', '............', '............'],
  storm: ['....GGG.....', '...GGGGG....', '.GGGGGGGGG..', 'GGGGGGGGGGGG', 'GGGGGGGGGGGG', '.GGGGyyGGGG.', '.....yy.....', '....yy......', '...yyyyy....', '.....yy.....', '....yy......', '...y........'],
  arrow: ['............', '............', '.......w....', '.......ww...', '.......www..', '.wwwwwwwwww.', '.wwwwwwwwww.', '.......www..', '.......ww...', '.......w....', '............', '............'],
  calm: ['............', '............', '.wwwwww.....', '.......w....', '.wwwwwww....', '............', '..wwwwwwww..', '..........w.', '..wwwwwwww..', '............', '............', '............'],
  cal: ['..o....o....', '.oooooooooo.', '.orrrrrrrro.', '.oooooooooo.', '.owwwwwwwwo.', '.owGwGwGwwo.', '.owwwwwwwwo.', '.owGwGwGwwo.', '.owwwwwwwwo.', '.owGwGwwwwo.', '.oooooooooo.', '............'],
  paw: ['............', '..rr....rr..', '..rr....rr..', 'rr........rr', 'rr..rrrr..rr', '...rrrrrr...', '..rrrrrrrr..', '..rrrrrrrr..', '...rrr.rrr..', '............', '............', '............'],
  flag: ['.o..........', '.oyyyyyyy...', '.oyyyyyyyy..', '.oyyyyyyy...', '.oyyyyyy....', '.oyyyyyyy...', '.o..........', '.o..........', '.o..........', '.o..........', 'ooo.........', '............'],
  // 動作鈕 16×16
  pack: ['................', '......oooo......', '.....oo..oo.....', '...oooooooooo...', '..okkkkkkkkkko..', '..okKKKKKKKKko..', '..okKKKKKKKKko..', '..okkkkkkkkkko..', '..okKKohhoKKko..', '..okKKohhoKKko..', '..okKKKooKKKko..', '..okKKKKKKKKko..', '..okKKKKKKKKko..', '..okkkkkkkkkko..', '...oooooooooo...', '................'],
  who: ['................', '.....oooooo.....', '....okkkkkko....', '...okkkkkkkko...', '...okssssssko...', '...osoossoosso..', '...ossssssssso..', '...osssoossso...', '....osssssso....', '.....oossoo.....', '...oooossoooo...', '..oBBBBooBBBBo..', '.oBBBBBBBBBBBBo.', '.oBBBBBBBBBBBBo.', '.oBBBBBBBBBBBBo.', '.oooooooooooooo.'],
  ask: ['................', '..oooooooooooo..', '..onnnnnnnnnnoo.', '..onnnwwwwnnnoo.', '..onnwnnnnwnnoo.', '..onnnnnnnwnnoo.', '..onnnnnnwnnnoo.', '..onnnnnwnnnnoo.', '..onnnnnwnnnnoo.', '..onnnnnnnnnnoo.', '..onnnnnwnnnnoo.', '..onnnnnnnnnnoo.', '..onnnnnnnnnnoo.', '..owwwwwwwwwwoo.', '..oooooooooooo..', '................'],
  glass: ['................', '...oooooooooo...', '...oKKKKKKKKo...', '....oyyyyyyo....', '....oyyyyyyo....', '.....oyyyyo.....', '......oyyo......', '.......oo.......', '.......oo.......', '......o.yo......', '.....o..yyo.....', '....o..yyyyo....', '....oyyyyyyo....', '...oKKKKKKKKo...', '...oooooooooo...', '................'],
  lens: ['................', '....oooooo......', '...owwwwwwo.....', '..owbbbbbbwo....', '..owbwbbbbwo....', '..owbbbbbbwo....', '..owbbbbbbwo....', '..owbbbbbbwo....', '...owwwwwwo.....', '....ooooookko...', '..........okkko.', '...........okkko', '............okko', '.............oo.', '................', '................'],
  blade: ['................', '............oo..', '...........omwo.', '..........omwo..', '.........omwo...', '........omwo....', '.......omwo.....', '......omwo......', '..oo.omwo.......', '..ohoowo........', '...ohoo.........', '....ohho........', '...okohho.......', '..okko.oho......', '..ooo...oo......', '................'],
  wflag: ['................', '..o.............', '..owwwwwwwww....', '..owwwwwwwwww...', '..owwwwwwwwwww..', '..owwwwwwwwww...', '..owwwwwwwww....', '..owwwwwwwwww...', '..o.............', '..o.............', '..o.............', '..o.............', '..o.............', '..o.............', '.ooo............', '................']
};
const HU_URL = {};
function huIco(k, rot) {   // rot：轉幾個 90°（風向箭頭）
  const id = k + (rot || ''); if (HU_URL[id]) return HU_URL[id];
  const rows = HU_ART[k], n = rows.length, [c, g] = mkc(n, n);
  if (rot) { g.translate(n / 2, n / 2); g.rotate(rot * Math.PI / 2); g.translate(-n / 2, -n / 2); }
  PX(g, rows, HU_PAL, 0, 0); return (HU_URL[id] = c.toDataURL());
}
const huImg = (k, rot) => `<img class="hi" src="${huIco(k, rot)}" alt="">`;

/* ---------- 左上資訊列 ---------- */
const infoEl = $('info');
const HU_WX = { clear: 0, overcast: 'cloud', rain: 'rain', downpour: 'rain', snow: 'snow', blizzard: 'snow', fog: 'fog', heavyfog: 'fog' };
const HU_PH = { dawn: 'dawn', day: 'sun', dusk: 'dusk', night: 'moon' };
const HU_ROT = { E: 0, S: 1, W: 2, N: 3 };   // 風從哪邊吹來，箭頭指向吹去的那邊（西風 → 指東）
const huSeg = (cls, ic, tx, tip) => `<span class="seg ${cls}"${tip ? tipAt(tip) : ''}>${ic}<span class="tx">${tx}</span></span>`;
function infoTime() {
  const TS = SHL_DATA.TIME_STR, t = S.t, ph = TM.phaseOf(t), wx = wxNow(), w = SHL_TIME.windAt(t);
  const hm = `${String(hour()).padStart(2, '0')}:${String(clockT() % 60).padStart(2, '0')}`;
  $('c-time').innerHTML = huSeg('t', huImg(HU_PH[ph]), `${TS.phase[ph]} <span>${hm}</span>`)
    + huSeg('w', HU_WX[wx] ? huImg(HU_WX[wx]) : '', TS.weather[wx])   // 晴天不再畫第二顆太陽／月亮（時段那一格已經有了）
    + huSeg('wxw l' + w.level, w.level ? huImg('arrow', (HU_ROT[w.dir] + 2) % 4) : huImg('calm'), WXW.NAMES[w.level] + (w.level ? WXW.DIR_NAMES[w.dir] : ''), 'wind');
}
// #c-date：開頭的字是日期，後面每個 .fest／.wxe 是一件事；包成一段一段（已經包過的不再包）
function infoDate() {
  const cd = $('c-date');
  for (const nd of [...cd.childNodes]) {
    if (nd.nodeType === 3) { if (nd.textContent.trim()) { const s = document.createElement('span'); s.className = 'seg d'; s.innerHTML = huImg('cal') + `<span class="tx">${esc(nd.textContent)}</span>`; cd.replaceChild(s, nd); } else nd.remove(); continue; }
    if (nd.classList.contains('seg')) continue;
    const soon = nd.classList.contains('soon'), ic = nd.classList.contains('tide') ? 'paw' : nd.classList.contains('wxe') ? 'storm' : soon ? 'flag' : null;
    const tx = nd.textContent.replace(/^・/, '');
    nd.classList.add('seg', soon ? 'nx' : 'ev');
    nd.innerHTML = (ic ? huImg(ic) : `<img class="hi" src="${icoURL('ui_explore')}" alt="">`) + `<span class="tx">${nd.textContent.startsWith('・') ? '<i class="dot">・</i>' : ''}${esc(tx)}</span>`;
  }
}
// 一列放不下：從最後一段起只留圖示（時刻與日期不縮）
function infoFit() {
  const max = Math.min(560, app.clientWidth / 2 - 60), segs = [...infoEl.querySelectorAll('.seg')];
  for (const s of segs) s.classList.remove('ico');
  const order = segs.filter(s => s.classList.contains('nx')).reverse().concat(segs.filter(s => s.classList.contains('ev')).reverse(), segs.filter(s => /\b(wxw|w)\b/.test(s.className)).reverse());
  for (const s of order) {
    if (infoEl.offsetWidth <= max) break; s.classList.add('ico');
    if (!s.dataset.tip || !statTip(s.dataset.tip)) s.dataset.tip = 'seg:' + s.textContent.replace(/^・/, '').replace(/:/g, '：');   // 沒有自己說明的段，縮掉的字放進提示框
  }
}
TIPS.seg = (t) => t ? { t, what: '' } : null;
function infoRender() { if (!S) return; infoTime(); infoDate(); infoFit(); }
{ const H0 = hudClock; hudClock = function () { H0(); infoRender(); }; }
{ const rh0 = refreshHUD; refreshHUD = function () { rh0(); infoRender(); }; }
UI_BOX.push('info');   // 泡泡也讓開這一條（act.js）

/* ---------- 右下動作列：一排圖示鈕 ---------- */
const BTN = {
  yield: ['wflag', '向差役自首', '被通緝時才有：走到差役面前自首，罪責從輕，但要進牢。'],
  mount: ['mt_horse', '', '有自己的馬時才有：騎上、跳下，或吹口哨叫馬過來。'],
  inv: ['pack', '背包', '打開背包：看身上的東西、吃喝、裝備。'],
  char: ['who', '角色', '看自己的素質、本事、病況與名聲。'],
  help: ['ask', '說明', '操作與遊戲說明。'],
  wait: ['glass', '等待', '原地等一會兒（一手）。'],
  rest: ['ui_fire', '休息', '鎮外露宿、生火；屋裡睡覺。'],
  explore: ['lens', '探查', '在野外地點花一小時四處翻找。'],
  stance: ['blade', '動武', '拔出兵器準備動手；再按一次收起。動武中鈕是紅的。']
};
const BTN_KEY = { yield: '', mount: 'V', inv: 'I', char: 'C', help: 'H', wait: '空白', rest: 'R', explore: 'E', stance: 'Q' };
TIPS.btn = (a) => { const B = BTN[a]; if (!B) return null; const b = document.querySelector(`#bar [data-a="${a}"]`), n = B[1] || (b && b.dataset.n) || '';
  return { t: n + (BTN_KEY[a] ? `（${BTN_KEY[a] === '空白' ? '空白鍵' : BTN_KEY[a]}）` : ''), what: B[2] }; };
function btnDress(b) {
  const a = b.dataset.a, B = BTN[a]; if (!B) return;
  const url = /^[a-z]+$/.test(B[0]) && HU_ART[B[0]] ? huIco(B[0]) : icoURL(B[0]);
  b.innerHTML = `<img src="${url}" alt=""><kbd>${BTN_KEY[a] === '空白' ? '空' : BTN_KEY[a]}</kbd>`; b.dataset.tip = 'btn:' + a; b.setAttribute('aria-label', (B[1] || b.dataset.n || '') + (BTN_KEY[a] ? `（${BTN_KEY[a]}）` : ''));
  if (a === 'yield' || a === 'mount') b.classList.add('ctx');
}
{ const bar = $('bar'); for (const a of ['mount', 'yield']) { const b = bar.querySelector(`[data-a="${a}"]`); if (b) bar.prepend(b); }
  for (const b of bar.querySelectorAll('button')) btnDress(b); }
// 上馬鈕的字（下馬／上馬／口哨）每回合由 mount.js 寫回：記下來當提示框的名字，再換回圖示
{ const ms0 = mtBtnSync; mtBtnSync = function () {
  ms0(); const b = $('a-mount'); if (!b.querySelector('small')) return;
  b.dataset.n = b.textContent.replace(/V$/, ''); btnDress(b);
}; }
