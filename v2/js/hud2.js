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
    if (infoEl.offsetWidth <= max) break; infoIco(s);
  }
}
function infoIco(s) { s.classList.add('ico'); if (!s.dataset.tip || !statTip(s.dataset.tip)) s.dataset.tip = 'seg:' + s.textContent.replace(/^・/, '').replace(/:/g, '：'); }   // 沒有自己說明的段，縮掉的字放進提示框
TIPS.seg = (t) => t ? { t, what: '' } : null;
// 每一步都量寬度會逼瀏覽器重排版（一步 3 ms 上下，7L 量的）：字（數字不算）和視窗寬都沒變，就照上次縮的那幾段縮，不再量
let INFO_FIT = null;
function infoRender() {
  if (!S) return; infoTime(); infoDate();
  const segs = [...infoEl.querySelectorAll('.seg')], key = innerWidth + '|' + segs.map(s => s.className.replace(' ico', '') + s.textContent).join('|').replace(/\d/g, '0');   // 時鐘的數字每步都變，寬度差不多：不算變
  if (INFO_FIT && INFO_FIT[0] === key) { for (const i of INFO_FIT[1]) infoIco(segs[i]); return; }
  infoFit(); INFO_FIT = [key, segs.flatMap((s, i) => (s.classList.contains('ico') ? [i] : []))];
}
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
  explore: ['lens', '探查', '在野外地點花 1 小時四處翻找。'],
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

/* ---------- 左下訊息列（V2-7D）：三級、連續一樣的合併「×2」、一次進來很多行只留最要緊的三行 ----------
 * 要緊（bad、good、crime：受傷、拿到、失去、被發現）｜一般（npc、sys、沒分類的）｜背景（bg：撞到擺設的說明、腳下有什麼；泡泡已經講過了）。
 * 收著時：背景的只在它是最新一行時出現；同一批（log 同一下進來的，game.js LOG_BATCH）超過三行只留最要緊的三行，其餘按 L 看紀錄。
 * 放不下的舊行整行拿掉，不切半行。紀錄（展開）照全部，只合併連續一樣的。 */
const LOG_LV = (c) => (/^(bad|good|crime)$/.test(c) ? 2 : c === 'bg' ? 0 : 1);
const LOG_KEEP = new WeakSet();   // 不准折的行（倒下醒來的說明，fix50_new.js）
function logRows(arr) {
  const out = [];
  for (const m of arr) { const r = out[out.length - 1]; if (r && r.t === m.t && r.c === m.c) { r.n++; r.m = m; } else out.push({ t: m.t, c: m.c, n: 1, m }); }
  return out;
}
const logLine = (r) => (r.c === 'npc' ? sayPages(r.t).map(t => hl(t, r.c)).join('<br>') : hl(r.t, r.c)) + (r.n > 1 ? `<b class="x2">×${r.n}</b>` : '');   // 人說的話一句一行（act.js sayPages）
UI.log = () => {
  if (!S) return; const open = logEl.classList.contains('open');
  let rows = logRows(S.log.slice(open ? -90 : -40)), more = 0;
  const kf = open || !(S.t - LOG_KEEP.t < 10) ? -1 : rows.findIndex(r => LOG_KEEP.has(r.m)); logEl.classList.toggle('keep', kf >= 0);
  if (kf >= 0) rows = rows.slice(kf);   // 剛醒來的 10 分鐘內：那幾行全留著，框跟著長高（fix50_new.js）
  else if (!open && rows.length) {
    const b = LOG_BATCH.get(rows[rows.length - 1].m); let i = rows.length;
    while (b && i > 0 && LOG_BATCH.get(rows[i - 1].m) === b) i--;
    const bat = rows.slice(i);
    const nk = bat.filter(r => LOG_KEEP.has(r.m)).length;
    if (bat.length > Math.max(3, nk)) {
      const keep = new Set(bat.map((r, k) => [r, k]).sort((x, y) => LOG_KEEP.has(y[0].m) - LOG_KEEP.has(x[0].m) || LOG_LV(y[0].c) - LOG_LV(x[0].c) || y[1] - x[1]).slice(0, Math.max(3, nk)).map(x => x[0]));
      more = bat.length - keep.size; rows = rows.slice(0, i).concat(bat.filter(r => keep.has(r)));
    }
    rows = rows.filter((r, k) => r.c !== 'bg' || k === rows.length - 1).slice(-6);
  }
  const old = open ? 0 : rows.length - 3;
  logEl.innerHTML = rows.map((r, k) => (more && k === Math.max(0, rows.length - 3) ? `<p class="more">（這一下還有 ${more} 行，按 L 看紀錄）</p>` : '') + `<p class="${r.c}${k < old ? ' old' : ''}"${open ? ` title="${esc(r.t)}"` : ''}>${logLine(r)}</p>`).join('');
  if (open) { shPlace(); logEl.scrollTop = logEl.scrollHeight; return; }
  if (logEl.style.maxHeight) shPlace();   // 剛收起來：照原本的位置排回去
  const top = logEl.getBoundingClientRect().top + 4;   // 放不下：最舊的整行拿掉
  while (logEl.children.length > 1 && logEl.firstElementChild.getBoundingClientRect().top < top) logEl.firstElementChild.remove();
};

/* ---------- 正上方的橫幅（panel_fac.js facBanner）：同一句還掛著就不再出；進鎮的城況只留最新一條（換了圖，上一個鎮的不再掛著）（7D） ---------- */
{ const fb0 = facBanner; facBanner = function (text, kind) {
  const box = $('facban');
  if (box) {
    const same = [...box.children].find(el => el._t === text && !el.classList.contains('out')); if (same) return same;
    if (kind === 'town') for (const el of [...box.children]) if (el.classList.contains('town')) el.remove();
  }
  const el = fb0(text, kind); el._t = text; return el;
}; }

/* ---------- 右欄的委託（panel_quest.js renderQuestHUD） ---------- */
// 一列指上去（或 Tab 到）：誰給的、去哪、做什麼、給什麼（當面給的委託不上榜，只看得到這裡；7D）
const qhFoe = (id) => ((typeof FOE !== 'undefined' && FOE[id]) || SHL_DATA.ENEMIES[id] || { name: '目標' }).name;
TIPS.qh = (id) => {
  const q = S.quests.find(x => String(x.id) === id); if (!q) return null;
  const what = (q.kind === 'collect' ? '收' + (ITEMS[q.item] ? ITEMS[q.item].n : q.item) : q.kind === 'deliver' ? '送包裹' : q.kind === 'clear' ? '清掉裡頭的' + qhFoe(q.enemy) : q.enemy ? '打' + qhFoe(q.enemy) : Q_KIND[q.kind] || '委託') + ` ${questHave(q)}／${q.need}`;
  return { t: q.title, rows: [['誰給的', q.giver && DEF[q.giver] ? `${DEF[q.giver].n}（${townName(qTown(q))}）` : `${townName(qTown(q))}的委託榜`], ['去哪', questWhere(q)], ['做什麼', what],
    ['給什麼', questReward(q) + ' 兩' + (q.deposit ? `，押金 ${q.deposit} 兩一起退` : '')], ['期限', questDueText(q)]],
    fix: questReady(q) ? `可以交了：回去找${q.giver && DEF[q.giver] ? DEF[q.giver].n : '委託榜'}。` : '' };
};

/* ---------- 右下動作鈕：眼下不能用的變暗，提示框寫原因（7D）；按了照舊由各自的函式說那句話。只列查得到的 ---------- */
const BTN_WHY = {
  explore: () => (typeof jwWhy === 'function' ? jwWhy() : ''),   // jianwen.js
  rest: () => (S.over || S.arrest || !inTown(P.x, P.y) || (typeof inCell === 'function' && inCell()) ? '' : dangerNear() ? '附近有敵人，沒辦法休息。' : '')   // 鎮外是露宿選單（camp.js 自己說行不行）、牢裡照樣能睡
};
function btnState() { for (const a in BTN_WHY) { const b = document.querySelector(`#bar [data-a="${a}"]`); if (!b) continue; const w = S ? BTN_WHY[a]() : ''; b.classList.toggle('no', !!w); b.dataset.why = w; } }
{ const tb0 = TIPS.btn; TIPS.btn = (a) => { const r = tb0(a), b = document.querySelector(`#bar [data-a="${a}"]`); if (r && b && b.dataset.why) r.rows = [['不能用', b.dataset.why]]; return r; }; }
{ const rh1 = refreshHUD; refreshHUD = function () { rh1(); btnState(); }; }
