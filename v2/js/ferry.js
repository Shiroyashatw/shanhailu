'use strict';
/* V2-RE 渡船（共用）：各地的渡口登記在 FERRY_STOPS，兩個渡口之間的船資與時辰登記在 FERRY_LEGS；加一個渡口＝登記一筆渡口、一筆航線。
 * 做法照乘黃車（map_guandao.js coachMenu／coachGo），但不跟它綁在一起：渡口有自己的船工（DEF[...].ferry＝渡口代號）、自己的船（撞上去出面板）、
 * 06–16 點開船，颶風、紅霧潮不開；黑水的船不問官司。路上照 FERRY_CFG.ev 擲一次：起霧迷航（多兩個時辰）、水裡有東西撞船（巴蛇的傳聞）。
 * 渡口欄位：map 在哪張圖、n 名字、place 面板上寫的地方、boat 船那一格、arr 下船站哪、who 船工、shut 還沒通的水路（船工只說這句）。
 * 這一批登記：瘴澤渡（zz，接手瘴澤 O.ZZ_BOAT 那條半沉的船）、黑水西渡（hw）；黑水渡另外三個碼頭（南、北、東）在 map_heishui.js 登記成還沒通。
 * 測試鉤：window.FERRY_FORCE = 'calm' | 'fog' | 'bump'。 */
const FERRY_CFG = { hours: [6, 16], ev: { fog: 0.15, bump: 0.12, fogH: 2, bumpHurt: 4 } };
const FERRY_STOPS = {
  zz: { map: 'zhangze', n: '瘴澤渡', place: '瘴澤', boat: [59, 77], arr: [61, 75], who: 'zz_ferry' }
};
const FERRY_LEGS = {};   // 'a-b': [船資, 時辰]（兩個方向一樣）
const ferryLeg = (a, b) => { const L = FERRY_LEGS[a + '-' + b] || FERRY_LEGS[b + '-' + a]; return L ? { fare: L[0], hours: L[1] } : null; };
function ferryWhy() {
  const ev = SHL_TIME.wxEventAt(S.t);
  if (ev && ev.phase === 'strike' && (ev.kind === 'typhoon' || ev.kind === 'redmist')) return ev.kind === 'typhoon' ? '颶風天，今天不開船' : '紅霧潮來了，今天不開船';
  const h = hour(); if (h < FERRY_CFG.hours[0] || h > FERRY_CFG.hours[1]) return `收船了，明早 ${String(FERRY_CFG.hours[0]).padStart(2, '0')}:00 開船`;
  return '';
}
// 這一格去不去得了：回原因或 ''
function ferryNo(from, to) {
  if (from === to) return '你在這裡';
  const T = FERRY_STOPS[to], L = ferryLeg(from, to);
  if (T.shut || FERRY_STOPS[from].shut || !MAPS[T.map]) return '水路還沒通';
  if (!L) return '這裡沒有船去，要轉船';
  return ferryWhy() || (P.gold < L.fare ? '銀兩不夠' : '');
}
const ferryNote = () => ferryWhy() || `${FERRY_CFG.hours[0]}–${FERRY_CFG.hours[1]} 點開船`;
const ferryMan = (s) => { const w = FERRY_STOPS[s].who; return S.ents.find(e => e.def === w && !e.dead && e.st !== 's' && mapId() === FERRY_STOPS[s].map) || null; };
// 選目的地：每個渡口一格（名字、船資、多久）；不能去的灰掉寫原因
function ferryMenu(from) {
  const st = FERRY_STOPS[from];
  if (st.shut) { const e = ferryMan(from); const t = `「${st.shut}」`; return e ? say(e, t) : UI.info(st.n, '船用繩子捆在樁上。\n' + t); }
  openPanel({ render() {
    const why = ferryWhy();
    const cells = Object.keys(FERRY_STOPS).map(s => {
      const c = FERRY_STOPS[s], L = ferryLeg(from, s), no = ferryNo(from, s);
      return `<button class="cg${s === from ? ' here' : ''}" type="button" data-act="go" data-arg="${s}"${no ? ' disabled' : ''}><img src="${icoURL('hs2_ic_ferry')}" alt=""><b>${c.n}</b>`
        + (L && s !== from ? `<span>${L.fare} 兩</span><span>約 ${L.hours} 小時</span>` : '<span>　</span><span>　</span>') + `<em>${no}</em></button>`;
    }).join('');
    const nm = st.who && DEF[st.who] ? DEF[st.who].n : '船工';
    return { title: '渡船・往哪裡', cls: 'coach', body: `<p class="say">${hl(why ? `${nm}：「${why}。」` : `${nm}：「上哪兒？坐穩了，船上不管飯。」`)}</p><div class="cgrid">${cells}</div>` };
  }, on: { go(s) { ferryGo(from, s); } } });
}
function ferryGo(from, to) {
  if (S.over || S.arrest) return false;
  const no = ferryNo(from, to); if (no) { log(no + '。', 'bad'); return false; }
  if (typeof mountRiding === 'function' && mountRiding()) { log('馬上不了渡船，先把馬拴好。', 'bad'); return false; }
  if (typeof hs2Riding === 'function' && hs2Riding()) { log('先把舢舨拴好再上渡船。', 'bad'); return false; }
  const L = ferryLeg(from, to), c = FERRY_STOPS[to];
  P.gold -= L.fare; headClose(); closePanel();
  const r = window.FERRY_FORCE || (rnd() < FERRY_CFG.ev.fog ? 'fog' : rnd() < FERRY_CFG.ev.bump / (1 - FERRY_CFG.ev.fog) ? 'bump' : 'calm');
  const hrs = L.hours + (r === 'fog' ? FERRY_CFG.ev.fogH : 0);
  ferryScene(r);
  P._away = 1; passTime(hrs * 60, { safe: 1, fat: 0 }); P._away = 0;   // 船上睡著過，不累、路上不跑戰鬥
  if (S.over) return false;
  if (mapId() !== c.map) gotoMap(c.map, c.arr[0], c.arr[1]); else { P.x = c.arr[0]; P.y = c.arr[1]; P._path = null; }
  unstick();
  if (r === 'fog') log(`半路起了大霧，船工把櫓停了，在霧裡漂了 2 小時才找回水道。`, 'bad');
  if (r === 'bump') { P.hp = Math.max(1, P.hp - FERRY_CFG.ev.bumpHurt); log(`夜裡船身猛地一震，像撞上了什麼又大又軟的東西。船工臉都白了：「巴蛇……別出聲。」你撞到船舷，生命 −${FERRY_CFG.ev.bumpHurt}。`, 'bad'); ferryCodex('c_hs2_ba'); }
  log(`船搖了約 ${hrs} 小時，到了${c.n}。`, 'sys'); save(); UI.refresh();
  return true;
}
function ferryCodex(id) { const C = SHL_LORE.CODEX[id], cx = S.codex || (S.codex = []); if (!C || cx.includes(id)) return; cx.push(id); log(`【見聞・${C.title}】${C.text}`, 'good'); }
SHL_LORE.CODEX.c_hs2_ba = { cat: '異獸', title: '巴蛇', text: '黑水上的船工都聽過：巴蛇食象，三歲而出其骨。夜裡撞船的那個東西沒人看清過，只看見水面下一道比船還長的黑影。' };
// 過場：畫面轉暗，櫓聲的字，再亮起來
function ferryScene(r) {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;inset:0;background:#06100e;color:#d8e0d4;display:flex;align-items:center;justify-content:center;font-size:22px;letter-spacing:.3em;z-index:9999;opacity:0;transition:opacity .4s;pointer-events:none';
  el.textContent = '欸乃……欸乃……'; document.body.appendChild(el);
  const ms = window.ACT_FAST ? 0 : 1;
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  setTimeout(() => { el.textContent = r === 'fog' ? '霧把船頭都吃掉了。' : r === 'bump' ? '水底下有東西。' : '黑水又窄又深，兩岸的蘆葦一路往後退。'; }, 600 * ms);
  setTimeout(() => { el.style.opacity = '0'; }, 1600 * ms);
  setTimeout(() => el.remove(), 2100 * ms + 50);
}
// 撞上渡口的船：船工在旁邊就出面板
function ferryUse(s) { const e = ferryMan(s); if (e && mdist(e, P) <= 8) return ferryMenu(s); UI.info(FERRY_STOPS[s].n, '船工不在，船拴在樁上。'); }
const ferryHint = (s) => { const st = FERRY_STOPS[s]; return { how: '撞上去', act: '搭渡船', t: '', st: st.shut ? '水路還沒通' : ferryWhy(), off: !!(st.shut || ferryWhy()) }; };
const ferryAt = (x, y) => Object.keys(FERRY_STOPS).find(s => { const c = FERRY_STOPS[s]; return c.map === mapId() && y === c.boat[1] && x >= c.boat[0] && x <= c.boat[0] + 2; });

/* ---------- 船工頭上的按鈕「搭渡船」 ---------- */
HB.ferry = ['hs2_ic_ferry', '渡船'];
{ const to0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = to0(e, sub, atk), d = e.k === 'npc' && DEF[e.def]; if (sub || !d || !d.ferry || e.st === 's') return o;
  const i0 = o.findIndex(x => x.act === 'gift' || x.act === 'crime'), st = FERRY_STOPS[d.ferry];
  o.splice(i0 < 0 ? o.length : i0, 0, { act: 'ferry', label: '搭渡船', extra: st.shut ? '水路還沒通' : ferryNote() });
  return o;
}; }
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line); if (!HEAD || HEAD.e !== e || !HEAD.on || !DEF[e.def] || !DEF[e.def].ferry) return;
  HEAD.on.ferry = function () { ferryMenu(DEF[e.def].ferry); };
}; }

/* ---------- 瘴澤渡：半沉的渡船修好了，老船工開船（包 map_zhangze.js 的物件、船工、路牌，不改那支檔） ---------- */
if (DEF.zz_ferry) Object.assign(DEF.zz_ferry, { ferry: 'zz', lines: ['船底補好了，對岸黑水的人來談過，渡船又開了。', '往黑水西渡，一趟八個時辰，帶夠乾糧。', '黑水的船不問你是誰，只問你給不給得起船資。', '喝碗茶吧，這口水是煮過三遍的。'] });
Object.assign(ODEF[O.ZZ_BOAT], { n: '渡船', use() { ferryUse('zz'); }, hint() { return ferryHint('zz'); } });
if (MAPS.zhangze) { const B0 = MAPS.zhangze.build; MAPS.zhangze.build = function () {
  B0(); const k = K(57, 74); if (SIGNS[k]) SIGNS[k] = '「瘴澤渡」\n渡船：往黑水西渡，約 8 小時，船資二十五兩。\n每日 06:00 至 16:00 開船。帶夠乾糧。';
}; }
