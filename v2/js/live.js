'use strict';
/* V2-1A 世界鐘：玩家站著不動，世界每隔一小段真實時間自己走一步（docs/specs/batch41/README.md「世界鐘・規矩」）。
 * 一拍＝passTime(2, {})：跟按一次「等一下」走同一條路（tickPlayer、worldStep、換日、存檔每 20 步），但不經 waitTurn／endTurn（不算你出了一手：不吃先制、不觸發 waitTurn 上的掛鉤）。
 * 畫面那一圈（input.js frame）每格叫 lvFrame(now)；玩家自己推了時間（S.t 變了）或按了鍵、點了滑鼠，就從那一刻重新數一拍。
 * 自己停（lvWhy 回原因）：面板、對話、跑條、瞄準…（不標）；對峙、教學、歇著、暫停；快出事之前（擅闖、餓、累、凍、病、流血、紅霧、上場、比武、點卯、掉血）訊息列說一句。
 * 別項接：lvHoldAdd(fn)：fn() 回 '' 或「小標」或「小標：訊息列的一句」；lvBeatAdd(fn)：每一拍走完叫一次。設定記在 localStorage（不進存檔）。
 * 預設關（製作人 12/20：先只留畫面的動態）：玩家在說明（H）「時間」頁自己打開才走，選過的記在 localStorage。
 * 測試：自動化瀏覽器（navigator.webdriver）底下 window.LIVE_TEST = 1 才走（沒選過就當開著）；lvTick() 直接走一拍。介面寫在 docs/specs/batch41/api_1A.md。 */
const LV_KEY = 'shl-live';
const LV_IV = [2000, 1000, 500];   // 慢、中、快：一拍幾毫秒
const LV_SPN = ['慢', '中', '快'];
const LV_IDLE = 120000;            // 兩分鐘沒碰鍵盤滑鼠：歇著
const LV_QUIET = ['面板', '對話', '跑條', '瞄準', '動作', '切走', '開局'];   // 這些停的時候小標不寫字
const LV = { on: 0, sp: 1, told: 0, set: 0 };   // 預設關（製作人：先留畫面的動態）；set＝玩家自己開關過，才照存的
try { const v = JSON.parse(localStorage.getItem(LV_KEY)); if (v) { LV.set = v.set ? 1 : 0; LV.on = v.set && v.on ? 1 : 0; LV.sp = [0, 1, 2].includes(v.sp) ? v.sp : 1; LV.told = v.told ? 1 : 0; } } catch (e) { /* 私密視窗或內容壞了：照預設 */ }
const lvSave = () => { try { localStorage.setItem(LV_KEY, JSON.stringify(LV)); } catch (e) { /* 存不了就只在這次有效 */ } };
let LV_PAUSE = 0, LV_LAST = 0, LV_IN = 0, LV_T = -1, LV_WHY = '', LV_WT = -1e9, LV_SAID = '', LV_HURT = 0, LV_BADGE = '';
const LV_HOLDS = [], LV_BEATS = [], LV_MS = { n: 0, sum: 0, max: 0 };
if (!LV.set && navigator.webdriver) LV.on = 1;   // 自動化底下沒選過就當開著：測試設了 LIVE_TEST 就走，不用每支先開
const lvLive = () => !!LV.on && (!navigator.webdriver || !!window.LIVE_TEST);
const lvSlide = () => Math.min(700, LV_IV[LV.sp] * 0.5);   // 世界鐘那一拍裡人挪一格的補間（平常 120 毫秒）

function lvHoldAdd(fn) { LV_HOLDS.push(fn); }
function lvBeatAdd(fn) { LV_BEATS.push(fn); }
function lvSet(o) { if ('on' in o) { LV.on = o.on ? 1 : 0; LV.set = 1; } if ('sp' in o && [0, 1, 2].includes(+o.sp)) LV.sp = +o.sp; lvSave(); LV_WT = -1e9; lvBadge(); }
function lvPause(b) { LV_PAUSE = b === undefined ? !LV_PAUSE : !!b; LV_WT = -1e9; lvBadge(); }
function lvOn() { return lvLive() && !lvWhy(); }

/* ---------- 一拍 ---------- */
function lvTick() {
  if (!S || !P || S.over || S.arrest) return false;
  const hp0 = P.hp, t0 = performance.now();
  ACT_STEP = lvSlide();   // act.js 包的 UI.anim：從畫著的位置滑到下一格，補間拉長
  try { passTime(2, {}); } finally { ACT_STEP = 0; }
  for (const f of LV_BEATS) hookRun(f);
  const ms = performance.now() - t0; LV_MS.n++; LV_MS.sum += ms; if (ms > LV_MS.max) LV_MS.max = ms;
  if (!S.over && P.hp < hp0 - 1e-6) LV_HURT = 1;   // 站著也在掉血（上面沒列到的原因）：停下，你動一下才再走
  LV_T = S.t; return true;
}
const lvStat = () => ({ n: LV_MS.n, avg: LV_MS.n ? LV_MS.sum / LV_MS.n : 0, max: LV_MS.max });
const lvStatReset = () => { LV_MS.n = LV_MS.sum = LV_MS.max = 0; };

/* ---------- 停的原因 ---------- */
// 快出事之前：這一拍走下去會被當成擅闖（店、人家關門時你還在裡面，裡頭有人）
function lvTres() {
  const k = K(P.x, P.y), z = ZN[k]; if (z < 0 || GR[k] === G.FIELD || !outdoors()) return '';
  const s = typeof lawSt === 'function' ? lawSt() : {}; if (s.case || s.freed === z) return '';
  const t = S.t; let shut; S.t = t + 2; try { shut = bldClosed(z); } finally { S.t = t; }
  if (!shut && !bldClosed(z)) return '';
  if (!S.ents.some(e => !e.dead && e.k === 'npc' && !e.follow && !DEF[e.def].fence && ZN[K(e.x, e.y)] === z)) return '';
  return `擅闖：${BLD[z].n}要關門了，你還在裡面。先出去，世界鐘才往下走。`;
}
// 餓、累、冷（1J）：說一句、停到你按一下鍵或點一下（LV_ACK），之後照走；真的掉血時「掉血」那一條再擋。情況解了就忘掉
const LV_ACK = {}, LV_SOFT = ['餓了', '累了', '太冷', '淋雨'], lvSoft = (on, w) => { const t = lvTag(w); if (!on) { LV_ACK[t] = 0; return ''; } return LV_ACK[t] ? '' : w; };
function lvBody() {
  const cf = coldStage(P.cold || 0).fx || {}, cn = coldStage(Math.min(100, (P.cold || 0) + Math.max(0, coldRate()) * STEP_H * 2)).fx || {};
  const soft = [lvSoft(P.sat - satRate({}) * STEP_H * 1.5 <= 0, '餓了：你餓得撐不住了，再站下去要掉血。先吃點東西；按一下鍵時間照走。'),
    lvSoft(P.fat >= 99.5, '累了：你累得站不穩，再站下去要掉血。找地方睡一覺；按一下鍵時間照走。'),
    lvSoft(cf.drain || cn.drain, '太冷：凍得要掉血了。回鎮上進屋、或生火取暖；按一下鍵時間照走。'),
    lvSoft(exposure() === 'outdoor' && campCold() === null && !sheltered() && SKC.wetWx.includes(SHL_TIME.weatherHere(S.t)), '淋雨：你站在雨雪裡，淋久了會著涼。找個屋簷躲一躲；按一下鍵時間照走。')].find(Boolean);   // 掛著淋三小時會得風寒（sick.js）
  if (sickFx().drain) return '病重：病得在掉血。去看病、吃藥。';
  if (P.bleed > 0 || P.poison > 0) return P.bleed > 0 ? '流血：傷口在流血。' : '中毒：毒在發作。';
  if (typeof mistPhase === 'function' && mistPhase() === 'strike' && inMistZone()) return '紅霧：你站在紅霧裡，侵蝕會一點點上來。先離開這一帶。';
  return soft || '';   // 說一句就照走的排在非停不可的後面
}
// 自己報了名的大賽、比武、軍中點卯：輪到你時停
function lvDue() {
  if (typeof CUP_IDS !== 'undefined') for (const id of CUP_IDS) {
    const c = S.cup && S.cup.cur && S.cup.cur[id]; if (!c || !(c.sign || (c.E && c.E.includes('me')))) continue;
    if (cupTurn(CUP[id])) return `上場：${CUP[id].n}輪到你上場了（到${CUP[id].where}撞榜或撞場子）。`;
  }
  if (typeof tnFight === 'function') { const f = tnFight(); if (f && !f.on && f.kind !== 'chal') return `比武：主持在等你進白灰圈，等不到 1 小時就判你棄權。`; }
  if (typeof milIn === 'function' && milIn()) { const d = mDay(), h = hour(); if (isDuty(d) && !milS().roll[d] && h >= 6 && h < 8) return '點卯：今天當值，08:00 前要去點卯。'; }
  return '';
}
// 回現在為什麼停；'' 是在走。now 給了就順便看歇著
function lvWhy(now) {
  now = now === undefined ? performance.now() : now;
  if (!lvLive()) return '關';
  if (!S || !P) return '開局';
  if (S.over || S.arrest) return '動作';
  if (PANEL || typeof MGAME !== 'undefined' && MGAME) return '面板';
  if (ACT) return '跑條';
  if (HEAD || PICKDIR) return '對話';
  if (typeof AIM !== 'undefined' && AIM) return '瞄準';
  if (document.hidden) return '切走';
  if ((typeof tutWant === 'function' && tutWant()) || (typeof plWant === 'function' && plWant())) return '開局';
  if (S.tut) return '教學';
  if (LV_PAUSE) return '暫停';
  if (now - LV_IN > LV_IDLE) return '歇著';
  if (P._chant || dangerNear() || S.ents.some(e => !e.dead && (e._law || (e.st === 'h' && e.k === 'npc' && !e.follow)))) return '對峙';
  for (const f of [lvTres, lvDue, lvBody].concat(LV_HOLDS)) { const r = hookRun(f); if (r) return r; }
  if (LV_HURT) return '掉血：站著也在掉血，世界鐘先停下。動一下就繼續。';
  return '';
}
const lvTag = (w) => (w || '').split('：')[0];

/* ---------- 每一格（input.js frame 叫） ---------- */
function lvFrame(now) {
  if (!S || !P) return;
  if (S.t !== LV_T) { LV_T = S.t; LV_LAST = now; }   // 玩家自己推了時間（走路、做事、跑條）：從這裡重新數一拍
  if (!LV_IN) LV_IN = now;
  if (!lvLive()) { if (LV_BADGE) lvBadge(); return; }
  const due = now - LV_LAST >= LV_IV[LV.sp];
  if (due || now - LV_WT >= 250) { LV_WHY = lvWhy(now); LV_WT = now; }
  lvBadge();
  if (!due) return;
  if (LV_WHY) {   // 快出事的那幾條說一句；同一件事停著、中間開個面板再關，不再說
    const m = LV_WHY.split('：').slice(1).join('：');
    if (m && LV_WHY !== LV_SAID) { LV_SAID = LV_WHY; if (lastLog() !== m) log(m, 'bad'); }
    LV_LAST = now; return;
  }
  LV_SAID = ''; LV_LAST = now;
  if (!LV.told) { LV.told = 1; lvSave(); log('時間會自己走了：站著不動，世界照樣過日子。按 T 或點左上時刻旁的 ▶ 暫停；說明（H）的「時間」頁調快慢、關掉。', 'sys'); }
  lvTick();
}
// 任何按鍵、點擊：重新數一拍、不算歇著；滑鼠動一下也不算歇著
for (const t of ['keydown', 'pointerdown', 'wheel']) addEventListener(t, () => { const n = performance.now(); LV_IN = n; LV_LAST = n; LV_HURT = 0; if (t !== 'wheel' && LV_SOFT.includes(lvTag(LV_WHY))) LV_ACK[lvTag(LV_WHY)] = 1; }, true);
addEventListener('pointermove', () => { LV_IN = performance.now(); }, true);
// T：暫停・繼續（面板、對話、跑條時不理）
addEventListener('keydown', (ev) => {
  if (ev.code !== 'KeyT' || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || !S || PANEL || ACT || HEAD || PICKDIR) return;
  ev.preventDefault();
  if (!lvLive()) { log('世界鐘關著。說明（H）的「時間」頁可以打開。'); return; }
  lvPause(); log(LV_PAUSE ? '世界鐘暫停了。再按 T 繼續。' : '世界鐘繼續走。');
});

/* ---------- 左上時刻旁的小標：▶ 在走／⏸＋原因；點一下暫停・繼續，旁邊切慢中快 ---------- */
const lvEl = document.createElement('span');
lvEl.id = 'lvseg'; lvEl.className = 'seg lv'; lvEl.dataset.tip = 'lv';   // 開著才放進資訊列（關掉、自動化底下跟以前一模一樣）
lvEl.innerHTML = '<button type="button" class="lvp" aria-label="世界鐘：暫停或繼續"><i></i></button><button type="button" class="lvs" aria-label="世界鐘的快慢"></button><i class="lvt"></i>';
lvEl.addEventListener('click', (ev) => {
  const b = ev.target.closest('button'); if (!b || !S) return; b.blur();
  if (b.classList.contains('lvp')) lvPause(); else lvSet({ sp: (LV.sp + 1) % 3 });
});
function lvBadge() {
  const live = lvLive(), w = live ? LV_WHY : '', tag = LV_QUIET.includes(w) ? '' : lvTag(w), key = live ? (w ? '⏸' : '▶') + '|' + LV.sp + '|' + tag : '';
  if (key === LV_BADGE) return; LV_BADGE = key;
  if (!live) { lvEl.remove(); return; } if (!lvEl.isConnected) $('info').insertBefore(lvEl, $('c-date'));
  lvEl.classList.toggle('stop', !!w);
  lvEl.querySelector('.lvp').classList.toggle('ps', !!w);   // 停著畫兩條、在走畫三角（⏸ 這個字很多字型沒有）
  lvEl.querySelector('.lvs').textContent = LV_SPN[LV.sp];
  lvEl.querySelector('.lvt').textContent = tag;
}
TIPS.lv = () => {
  const w = LV_WHY, tag = lvTag(w);
  return { t: w ? `世界鐘：停著${tag && !LV_QUIET.includes(tag) ? `（${tag}）` : ''}` : `世界鐘：在走（${LV_SPN[LV.sp]}）`,
    what: `你站著不動，世界照樣走：真實 ${LV_IV[LV.sp] / 1000} 秒走 2 分鐘。人照作息走動、店開店關。`,
    now: w.includes('：') ? w.split('：').slice(1).join('：') : tag === '歇著' ? '兩分鐘沒碰鍵盤滑鼠，先歇著；動一下就繼續。' : tag === '對峙' ? '附近有敵人或差役在追你：回到你動牠才動。' : tag === '暫停' ? '你按了暫停。' : '',
    fix: '點時刻旁的鈕或按 T 暫停・繼續；點旁邊的字換慢中快。說明（H）的「時間」頁可以關掉。' };
};
document.head.insertAdjacentHTML('beforeend', `<style>
#info .seg.lv { gap: 2px; } #info .seg.lv button { font: 700 13px var(--f-ui); color: var(--accent); background: rgba(255, 255, 255, .06); border: 1px solid var(--line, #3a3a3a); padding: 0 5px; height: 22px; cursor: pointer; }
#info .seg.lv .lvp i { display: block; width: 0; height: 0; border-top: 5px solid transparent; border-bottom: 5px solid transparent; border-left: 8px solid currentColor; margin-left: 1px; }
#info .seg.lv .lvp.ps i { box-sizing: border-box; width: 9px; height: 10px; border: 0; border-left: 3px solid currentColor; border-right: 3px solid currentColor; margin: 0; }
#info .seg.lv button:hover { border-color: var(--accent); } #info .seg.lv .lvs { color: var(--paper); font-weight: 400; }
#info .seg.lv.stop .lvp { color: #f2d45c; } #info .seg.lv .lvt { font: 12px var(--f-ui); font-style: normal; color: #f2d45c; } #info .seg.lv .lvt:empty { display: none; }
.opts.lv3 { grid-template-columns: 1fr 1fr 1fr; margin-top: 5px; }
</style>`);

/* ---------- 說明面板：「時間」頁（照「聲音」頁的做法） ---------- */
function lvPage() {
  return kv([['世界鐘', `站著不動，世界照樣走：真實 1 秒走 2 分鐘（中速），站一天約真實 12 分鐘。人照作息走動、店開店關。自己走路、做事照舊`],
    ['自己停', '開著面板、跟人說話、做事時停。附近有敵人、被追捕時停（對峙）：回到你動牠才動。教學中、兩分鐘沒碰鍵盤滑鼠（歇著）也停'],
    ['快出事', '店要關門你還在裡面、餓到或冷到要掉血、輪到你上場、該點卯時，先停下、訊息列說一句'],
    ['T', '暫停・繼續；也能點左上時刻旁的 ▶']])
    + `<div class="opts">${optHTML({ act: 'lvon', label: LV.on ? '關掉世界鐘' : '打開世界鐘', extra: LV.on ? '現在開著' : '現在關著：跟以前一樣，你動世界才動' })}</div>`
    + `<div class="opts lv3">${LV_SPN.map((n, i) => optHTML({ act: 'lvsp', arg: i, label: (i === LV.sp ? '● ' : '') + n, extra: `${LV_IV[i] / 1000} 秒一拍` })).join('')}</div>`;
}
HELP_ON.lvon = () => lvSet({ on: !LV.on });
HELP_ON.lvsp = (i) => lvSet({ sp: +i });
{ const HP0 = helpPages; helpPages = function () { return HP0().concat([['時間', lvPage()]]); }; }
HELP_GROUP[0].push('時間'); HELP_LEAD['時間'] = '世界鐘：站著不動時間也會走；在這頁開關、調快慢。';
