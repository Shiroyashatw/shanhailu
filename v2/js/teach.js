'use strict';
/* V2-RF 機制由人教、見聞只講去處：
 *   機制（GDATA.WAYS 裡 kind 'mech' 的）不再「聽說」，由一個合理的人教：第一次撞他（互動打開、沒有指定開場白）他先開口講兩三句（要什麼、怎麼開始、按哪個鍵），
 *   交代一個馬上能做的小目標（顯示在「眼下」：誰交代、做什麼、進度）；做到了回去找他，他稱讚一句、給點小東西。一個人一次只教一樣；做過的（done()）不教。
 *   新手村教完（S.flags.tutDone）的人，基本幾樣（TEACH 的 basic）鎮上的人不再主動教；「請教」照樣問得到（只講，不給小目標）。
 *   三檔：全開、安靜照教；只留頁不主動教（請教照舊）。測試（ACT_FAST）裡除非 GUIDE_FORCE 不主動教（同上門）。
 *   互動多兩顆（guild_work.js 的 WK_TALK／WK_ON）：「請教」（教過他的事再講一次、打開說明那一頁）、「打聽」（問地方、問東西、問最近的事，答案從現有資料算，問到的地方標在地圖上）。
 * 存檔：S.guide.tch { 機制: [日, 誰教的, 給過報酬 1] }、S.guide.les { 機制: { w 誰, b 起算, p 進度, d 哪天交代, r 做到時說過了 } }、S.guide.ev.sell／gift 賣過、送過幾次、ev.coach 坐過車、ev.ar { 地點: 1 } 去過的地點。
 * 給別項：tcTeachers()（機制 → 教的人）、tcNowLines()（guide.js gdNow 叫）、TEACH 表（panel_guide.js 讀 help）。 */
const tcProf = (id) => (P.prof[id] ? P.prof[id].lv * 1e4 + P.prof[id].xp : 0);
const tcEvN = (k) => +((S.guide && S.guide.ev && S.guide.ev[k]) || 0);
// 每一樣：who 教的人（DEF 鍵）、basic 新手村教過、help 說明頁、q 請教時問的話、say 開口那段（含小目標）、goal { t, n, c() 計數 }、ok 做到時的稱讚、gift [[物品, 數]] 或 gold
const TEACH = {
  live_bed: { who: 'np_liu', basic: 1, help: '生活', q: '怎麼住店？',
    say: '頭一回來吧？天黑以前找地方睡，夜裡街上不太平。跟我點「住一晚」，八兩；上樓撞客房那張床，一覺睡到天亮。今晚就住下吧。',
    goal: { t: '在客棧睡一晚', n: 1, c: () => tcEvN('bed') }, ok: '睡得還行吧？這塊乾餅拿著，路上墊肚子。', gift: [['bread', 1]] },
  roam_rumor: { who: 'np_liu', help: '生活', q: '怎麼打聽傳聞？',
    say: '想聽新鮮事？跟我點「打聽傳聞」，請一輪酒他們就說，每天頭一則我請。哪裡冒了礦、哪裡有怪，都是這麼聽來的。聽一則試試。',
    goal: { t: '在客棧聽一則傳聞', n: 1, c: () => (S.npc.heard || []).length }, ok: '耳朵靈的人活得久。' },
  live_cook: { who: 'np_liu', basic: 1, help: '製作與術', q: '肉怎麼弄熟？',
    say: '生肉別直接啃，上回有個啃了三天沒下床。灶在後頭，撞上去就能烤；鎮外生了火，撞營火也一樣。烤一塊給我瞧瞧。',
    goal: { t: '把生肉烤熟一塊', n: 1, c: () => tcProf('peng') }, ok: '火候還行。這罐醬送你，烤肉抹一點香。', gift: [['jiang', 1]] },
  m_trade: { who: 'np_qian', basic: 1, help: '生活', q: '怎麼買賣？',
    say: '要買東西？跟我點「買賣」：左邊是你的背包，右邊是店裡的貨，點一格按買或賣，雙擊就直接一個。先賣樣東西給我試試，什麼都收。',
    goal: { t: '賣一樣東西給店家', n: 1, c: () => tcEvN('sell') }, ok: '爽快。零頭我替你抹了，這二兩拿回去。', gold: 2 },
  live_friend: { who: 'np_qian', help: '人情與位子', q: '怎麼跟人熟起來？',
    say: '鎮上的人認熟面孔。常跟人說說話，撞人點「送禮」挑樣東西；處熟了，店家自然算你便宜。挑個人送點東西試試。',
    goal: { t: '送誰一份禮', n: 1, c: () => tcEvN('gift') }, ok: '你看，人家記住你了。' },
  live_sick: { who: 'np_baizhu', help: '生活', q: '病了怎麼辦？',
    say: '臉色不對。過來點「看診」，我看了症狀再下藥，比亂吃強。',
    goal: { t: '讓白朮看一次診', n: 1, c: () => tcEvN('diag') }, ok: '藥按時吃，別再淋雨。這株止血草留著。', gift: [['herb_zx', 1]] },
  yi_cai: { who: 'np_baizhu', basic: 1, help: '野外', q: '怎麼採藥？',
    say: '藥林的止血草我收。出南門往西南走到青霧藥林，藥叢撞上去就採，半小時一株，根別拔斷。先採兩株回來看看。',
    goal: { t: '採兩株止血草', n: 2, c: () => countItem('herb_zx') }, ok: '採得乾淨。這瓶金創藥水拿著，野外用得上。', gift: [['pot_hp', 1]] },
  yi_lu: { who: 'np_baizhu', help: '製作與術', q: '怎麼煉藥？',
    say: '草帶回來了？鋪子裡的藥桌空著，開門的時候撞上去就能熬：放兩株止血草，火別太大，出來就是一瓶金創藥水。熬一瓶看看。',
    goal: { t: '在藥桌熬一瓶藥', n: 1, c: () => tcProf('yao') }, ok: '手還算穩。這兩株草拿去再練。', gift: [['herb_zx', 2]] },
  jiang_forge: { who: 'np_shigan', help: '製作與術', q: '怎麼打造？',
    say: '要打東西？鐵砧就在鋪子裡，開門的時候撞上去就能打。料自己帶，粗鐵、生鐵都行，照圖譜放進去，錘子我借你。先打一件試手。',
    goal: { t: '在鐵砧打一件東西', n: 1, c: () => tcProf('duan') }, ok: '這錘下得還行。這塊粗鐵送你，下回打把像樣的。', gift: [['ore_fe', 1]] },
  jiang_ore: { who: 'np_miner', basic: 1, help: '野外', q: '怎麼挖礦？',
    say: '想挖礦？出南門往南，赤石廢礦的礦脈撞上去就挖，兩個時辰一塊，別往塌的地方鑽。先挖一塊回來我看看。',
    goal: { t: '挖一塊礦', n: 1, c: () => tcProf('kuang') }, ok: '有那個勁。石記收粗鐵，這三兩當酒錢。', gold: 3 },
  live_camp: { who: 'stall_meat', basic: 1, help: '野外', q: '鎮外怎麼過夜？',
    say: '天黑還在鎮外，就地露宿。按 R：先撞樹撿柴，有火折子就生火，再睡到天亮；沒火半夜凍醒。去撿兩根柴回來，我教你生火。',
    goal: { t: '撿兩根柴', n: 2, c: () => countItem('wood') }, ok: '柴夠了。這個火折子給你，生火就靠它，按 R 就生得起來。', gift: [['tinder', 1]] },
  m_skin: { who: 'stall_meat', basic: 1, help: '剝皮取肉', q: '怎麼剝皮取肉？',
    say: '打死的野獸別丟著，屍體撞上去（或按 F）就剝皮取肉。帶把獵刀快一倍，趁新鮮肉才多。剝一隻回來給我看。',
    goal: { t: '剝一隻野獸', n: 1, c: () => tcProf('bo') }, ok: '皮子完整，手藝不錯。這三兩算我買你的眼力。', gold: 3 },
  lie_hunt: { who: 'stall_meat', help: '野外', q: '怎麼追獸跡？',
    say: '獸徑上地上有獸跡，撞上去追蹤，一個時辰就知道那畜生往哪去了。去枯骨獸徑追一回。',
    goal: { t: '追一次獸跡', n: 1, c: () => tcProf('zong') }, ok: '眼力不錯，是塊打獵的料。' },
  m_fish: { who: 'stall_fish', help: '釣魚', q: '怎麼釣魚？',
    say: '想釣魚？天星分號有竹釣竿，八兩。站在岸邊，對著水面一圈圈的魚影撞上去或按 F 下竿，浮子一沉就拉。釣一尾來看看。',
    goal: { t: '釣一尾魚', n: 1, c: () => tcProf('diao') }, ok: '有模有樣。這幾條蚯蚓拿去當餌。', gift: [['worm', 3]] },
  m_farm: { who: 'ks_laonong', help: '種田', q: '怎麼種田？',
    say: '想種地？跟我點「租田」，一畦一季十五兩。帶把鋤頭撞田翻土，再撞上去下種，每天澆水，熟了就收。先翻一畦試試。',
    goal: { t: '種一回田（翻土、下種都算）', n: 1, c: () => tcProf('nong') }, ok: '手腳挺勤快。這兩包止血草種子拿去種。', gift: [['seed_herb_zx', 2]] },
  m_coach: { who: 'coach_hy', basic: 1, help: '官道與乘黃車', q: '怎麼搭車、買馬？',
    say: '要出遠門？跟我點「乘車」，官道上四站互通，上車就睡，醒了就到。想自己騎，點「馬」買一匹。坐一趟試試。',
    goal: { t: '坐一趟乘黃車', n: 1, c: () => tcEvN('coach') }, ok: '路上睡得好吧？下回再來。' },
  roam_board: { who: 'np_zhou', help: '生活', q: '怎麼接委託？',
    say: '想找活？鎮衙門口的告示牌撞上去就看得到委託：採集、討伐、送貨，揭一張，做完回來交，賞銀現給。辦一張來。',
    goal: { t: '交一張委託', n: 1, c: () => S.stats.bounties || 0 }, ok: '辦得利索，鎮上記著你。這五兩是我的一點心意。', gold: 5 }
};
const tcAll = () => Object.keys(TEACH).filter(id => GW[id]);
const tcTeachers = () => { const o = {}; for (const id of tcAll()) o[id] = TEACH[id].who; return o; };
const tcName = (def) => (DEF[def] ? DEF[def].n : '有人');
const tcTut = () => !!(S.flags && S.flags.tutDone && !S.flags.tutSkip);   // 中途跳過教學的人沒學全，鎮上照樣教
const tcG = () => { const g = gX(); if (!g.tch) g.tch = {}; if (!g.les) g.les = {}; if (!g.ev.ar) g.ev.ar = {}; return g; };
const tcAuto = () => gdLive() && gdOpt() < 2 && feelTest() && !P.wanted;
// 要不要教：沒教過、沒做過、時候到了（need）、不是新手村教過的基本幾樣
const tcWant = (id) => { const T = TEACH[id], w = GW[id]; return !tcG().tch[id] && !(w.done && w.done()) && gdNeed(w) && !(T.basic && tcTut()); };
const tcLeft = (l, T) => Math.min(T.goal.n, Math.max(l.p || 0, T.goal.c() - l.b));
// 教：記下誰教的；要的話交代小目標（眼下）
function tcTeach(e, id, goal) {
  const g = tcG(), T = TEACH[id];
  if (!g.tch[id]) g.tch[id] = [day(), e.def];
  if (!g.h[id]) g.h[id] = [day(), 'teach:' + e.def];
  if (goal) g.les[id] = { w: e.def, b: T.goal.c(), p: 0, d: day() };
  log(`${eName(e)}：「${T.say}」`, 'npc');
  return T.say;
}
// 第一次撞他：做到了的先稱讚；不然教下一樣（他交代的還沒做、而且是今天交代的，就不再教新的）
function tcGreet(e) {
  if (!gdLive() || e.k !== 'npc' || e.st === 's' || e.down || isHostile(e)) return null;
  const g = tcG();
  for (const id in g.les) { const l = g.les[id], T = TEACH[id]; if (l.w === e.def && T && tcLeft(l, T) >= T.goal.n) return tcPraise(e, id); }
  if (!tcAuto() || Object.keys(g.les).some(id => g.les[id].w === e.def && g.les[id].d === day())) return null;
  const id = tcAll().find(i => TEACH[i].who === e.def && tcWant(i));
  return id ? tcTeach(e, id, true) : null;
}
function tcPraise(e, id) {
  const g = tcG(), T = TEACH[id]; delete g.les[id]; if (g.tch[id]) g.tch[id][2] = 1;
  log(`${eName(e)}：「${T.ok}」`, 'npc');
  for (const [it, n] of T.gift || []) { addItem(it, n); log(`${eName(e)}給了你 ${ITEMS[it].n} ×${n}。`, 'good'); }
  if (T.gold) { P.gold += T.gold; log(`${eName(e)}給了你 ${T.gold} 兩。`, 'good'); }
  e.aff = Math.min(100, (e.aff || 0) + 3); UI.emote(e, '♥');
  return T.ok;
}
{ const ip0 = interactPanel; interactPanel = function (e, line) {
  ip0(e, line);
  if (line || !HEAD || HEAD.e !== e || HEAD.kind !== 'ent') return;
  const t = tcGreet(e); if (t) { HEAD.line = t; headRender(); }
}; }
// 進度：每次刷新；第一次做到時說一聲（回去找他）
function tcTick() {
  if (!gdLive()) return; const g = tcG();
  const a = outdoors() && areaAt(P.x, P.y); if (a) g.ev.ar[a[0]] = 1;
  for (const id in g.les) {
    const l = g.les[id], T = TEACH[id]; if (!T) { delete g.les[id]; continue; }
    l.p = tcLeft(l, T);
    if (l.p >= T.goal.n && !l.r) { l.r = 1; feelSay(`「${T.goal.t}」做到了。回去跟${tcName(l.w)}說一聲。`, 'good'); }
  }
}
{ const rh0 = refreshHUD; refreshHUD = function () { if (S && P && !S.over) tcTick(); rh0(); }; }
// 眼下：最新交代的那一件（做到了的優先）；沒做的放了三天就不佔眼下
function tcNowLines() {
  const g = tcG(), ids = Object.keys(g.les).filter(id => TEACH[id] && (g.les[id].r || g.les[id].d >= day() - 3));
  ids.sort((a, b) => (g.les[b].r || 0) - (g.les[a].r || 0) || g.les[b].d - g.les[a].d);
  return ids.slice(0, 1).map(id => {
    const l = g.les[id], T = TEACH[id], nm = tcName(l.w);
    if (l.r) return { k: 'c' + id, text: `做到了，回去找${nm}`, by: `${nm}交代：${T.goal.t}`, tip: T.goal.t, go: DEF[l.w] ? { who: l.w } : null, ic: 'ui_talk' };   // 跟著他現在的位置（V2-YB）
    return { k: 'c' + id, text: `${T.goal.t}（${l.p}/${T.goal.n}）`, by: `${nm}交代`, tip: GW[id].text, go: GW[id].go || null, ic: GDATA.LIFE[GW[id].life][1] };
  });
}
// 計數：賣過、送過、坐過車
{ const s0 = sell; sell = function (e, i, n) { const g0 = P.gold, r = s0(e, i, n); if (gdLive() && !r && P.gold > g0) tcG().ev.sell = tcEvN('sell') + 1; return r; }; }
{ const g0 = giveGift; giveGift = function (e, i) { const n0 = P.inv[i] && P.inv[i].n, it0 = P.inv[i], r = g0(e, i); if (gdLive() && it0 && (P.inv[i] !== it0 || P.inv[i].n !== n0)) tcG().ev.gift = tcEvN('gift') + 1; return r; }; }
{ const c0 = coachGo; coachGo = function (a, b) { const g0 = P.gold, r = c0(a, b); if (gdLive() && P.gold < g0) tcG().ev.coach = 1; return r; }; }

/* ---------- 請教：教過你的（或他會教的）再講一次，打開說明那一頁 ---------- */
const tcOf = (e) => tcAll().filter(id => TEACH[id].who === e.def && !GW[id].dark);
function tcAskPanel(e) {
  openPanel({ live: 1, e, line: `「想問什麼？」`, sel: null,
    render() {
      const g = tcG(), o = tcOf(e).map(id => optHTML({ act: 'q', arg: id, label: TEACH[id].q, extra: g.tch[id] ? '聽過了' : '' })).join('');
      const h = this.sel ? optHTML({ act: 'help', arg: this.sel, label: `看說明：${TEACH[this.sel].help}`, extra: 'H' }) : '';
      return { title: '請教', cls: 'wide', body: `${whoHTML(e)}<p class="say">${hl(this.line)}</p><div class="opts">${o}${h}${optHTML({ act: 'back', label: '返回' })}</div>` };
    },
    on: {
      q(id) { const g = tcG(), first = !g.tch[id]; this.sel = id; this.line = first ? tcTeach(e, id, tcWant(id)) : TEACH[id].say; },
      help(id) { helpPanel(); gdHelpTo(TEACH[id].help); },
      back() { interactPanel(e, '……'); }
    } });
}

/* ---------- 打聽：問地方、問東西、問最近的事 ---------- */
// 他知道多少：店家知道貨、跑野外的知道地方與物產、衙門與當兵的知道事；好感高知道得多
function tcKnow(e) {
  const d = DEF[e.def], aff = e.aff || 0, more = aff >= 40 ? 2 : aff >= 20 ? 1 : 0;
  const wild = ['hunter', 'herb', 'miner', 'drifter'].includes(d.job) || !!d.coach || e.def === 'ks_laonong', shop = !!(d.shop || d.inn), law = YAMEN.includes(e.def) || d.job === 'soldier' || !!d.inn;
  return { place: (wild ? 5 : 2) + more, news: (law ? 4 : 1) + more, shop: shop || more >= 2, wild: wild || more >= 2, law };
}
function tcDir(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y, r = Math.hypot(dx, dy); if (r < 6) return '就在附近';
  const w = ['東', '東南', '南', '西南', '西', '西北', '北', '東北'][Math.round(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 / 45) % 8];
  return `往${w}${r < 30 ? '不遠' : r < 70 ? '走一段' : '走挺遠'}`;
}
// 這張圖上各採集點的東西在哪個地點（NODE_AT 現況）
function tcNodes() {
  const o = {};
  for (const k in NODE_AT) { const x = k % MW, y = (k / MW) | 0, a = areaAt(x, y), it = GN[NODE_AT[k].o] && GN[NODE_AT[k].o].item; if (a && it && ITEMS[it]) { const c = o[it] = o[it] || {}; c[a[0]] = (c[a[0]] || 0) + 1; } }
  return o;   // { 物品: { 地點: 幾處 } }
}
function tcPlaces(e) {
  if (!outdoors()) return [{ t: '「這地方我不熟，出去了再問我。」' }];
  const k = tcKnow(e), g = tcG(), nodes = tcNodes(), A = (MAPS[mapId()].areas || []).filter(a => !areaAt(P.x, P.y) || areaAt(P.x, P.y)[0] !== a[0]);
  const at = (a) => ({ x: a[1], y: a[2] }), seen = (a) => (g.ev.ar[a[0]] ? 1 : 0);
  A.sort((a, b) => seen(a) - seen(b) || mdist(P, at(a)) - mdist(P, at(b)));
  const out = A.slice(0, k.place).map(a => {
    const W = SHL_DATA.WILDS[AREA_ID[a[0]]], goods = Object.keys(nodes).filter(it => nodes[it][a[0]]).slice(0, 3).map(it => ITEMS[it].n);
    return { t: `「${a[0]}，${tcDir(P, at(a))}。${W && W.scene ? W.scene : ''}${goods.length ? `那裡有${goods.join('、')}。` : ''}」`, go: { a: a[0] } };
  });
  if (k.wild) for (const x of (MAPS[mapId()].exits || []).slice(0, 2)) out.push({ t: `「${tcDir(P, x)}出去是${MAPS[x.to].name}，大概 ${x.hours} 個時辰的路。」`, go: { m: mapId(), x: x.x, y: x.y, n: '往' + MAPS[x.to].name } });
  return out.length ? out : [{ t: '「附近就這些了，你都去過。」' }];
}
// 問得到的東西：這張圖上店家的貨（工具、藥、值錢的）、採集點的東西
const TC_ASK = ['tinder', 'worm', 'pick', 'trap'];   // 不是工具類、但常有人問的
function tcGoods() {
  const o = {};
  for (const s of S.ents) {
    const d = s.k === 'npc' && !s.dead && DEF[s.def], sh = d && d.shop; if (!sh || !S.shops[sh] || SHOPS[sh].dark || SHOPS[sh].fence) continue;
    const b = BIDX[sh] !== undefined && BLD[BIDX[sh]] && (BLD[BIDX[sh]].map || 'wild') === mapId() ? { b: sh } : { m: mapId(), x: s.x, y: s.y, n: d.n };
    for (const x of S.shops[sh]) { const I = ITEMS[x.id]; if (I && (['tool', 'potion', 'drug', 'valuable'].includes(I.t) || TC_ASK.includes(x.id)) && !o[x.id]) o[x.id] = { shop: 1, who: s, go: b, p: buyPrice(s, x.id, x.q) }; }
  }
  const nd = tcNodes(); for (const it in nd) if (!o[it]) o[it] = { node: 1, a: Object.keys(nd[it]).sort((p, q) => nd[it][q] - nd[it][p])[0] };   // 最多處的那個地點
  return o;
}
function tcItem(e, id) {
  const k = tcKnow(e), x = tcGoods()[id], n = ITEMS[id].n; if (!x) return { t: `「${n}？這附近沒見過。」` };
  if (x.shop) {
    if (!k.shop && x.who !== e) return { t: `「${n}？這我不清楚，問問開店的吧。」` };
    return { t: x.who === e ? `「${n}？我這兒就有，${x.p} 兩。」` : `「${n}？${eName(x.who)}那裡有，${x.p} 兩上下。」`, go: x.go };
  }
  if (!k.wild) return { t: `「${n}？那是野地裡的東西，問問常出鎮的人吧。」` };
  const a = MAPS[mapId()].areas.find(q => q[0] === x.a), gn = Object.values(GN).find(q => q.item === id);
  return { t: `「${n}？${x.a}有，${tcDir(P, { x: a[1], y: a[2] })}，找到了撞上去${gn && gn.kind === 'ore' ? '挖' : '採'}就是。」`, go: { a: x.a } };
}
// 更遠的地方：隔一張圖以外、還沒去過的（跑外頭的人、開店住店的人知道得遠）。問到的記進 S.heard，天下圖上會暗著出現
function tcFar(e) {
  if (typeof wmFar !== 'function' || !outdoors()) return [{ t: '「遠處的事我不清楚。」' }];
  const k = tcKnow(e), L = wmFar(k.wild || k.shop || k.law ? 3 : 2).filter(x => !wmBeen(x.id)).sort((a, b) => a.hours - b.hours).slice(0, Math.max(2, k.place - 1));
  if (!L.length) return [{ t: '「再遠的地方你都去過了，該我問你才對。」' }];
  S.heard = S.heard || {};
  return L.map(x => {
    const M = MAPS[x.id], sp = (M.spec || []).filter(id => ITEMS[id]).slice(0, 2).map(id => ITEMS[id].n), ex = (MAPS[mapId()].exits || []).find(q => q.to === x.via);
    S.heard[x.id] = 1;
    return { t: `「${M.name}？先到${MAPS[x.via].name}再往前${x.water ? '，有一段要搭船' : ''}，前後約 ${x.hours} 個時辰。${sp.length ? `聽說那邊出${sp.join('、')}，帶回來好賣。` : ''}」`, go: ex ? { m: mapId(), x: ex.x, y: ex.y, n: '往' + MAPS[x.via].name } : null };
  });
}
function tcNews(e) {
  const k = tcKnow(e), out = [], d = day();
  const ev = typeof evtNow === 'function' && evtNow(); if (ev) out.push({ t: `「大事：${evtDef(ev).tag(ev)}。」` });
  const f = typeof festOf === 'function' && festOf(S.t); if (f) out.push({ t: `「今天是${f.name}，廣場上熱鬧著呢。」` });
  else if (typeof festOf === 'function') for (let i = 1; i <= 5; i++) { const F = festOf(S.t + i * 1440); if (F) { out.push({ t: `「再過 ${i} 天就是${F.name}了。」` }); break; } }
  if (S.stir) for (const v of S.stir.ev) if (stMap(v) === mapId()) { const p = S.ents.find(x => x.sev === v && !x.dead); out.push({ t: `「鎮上${STIR[v.id].n}。${STIR[v.id].what || ''}」`, go: p ? { m: mapId(), x: p.x, y: p.y, n: STIR[v.id].n } : null }); }
  for (const x of (S.npc && S.npc.fx) || []) out.push({ t: x.k === 'vein' ? `「${x.a}冒出一處富礦，過幾天就沒了。」` : `「${x.a}有頭異獸出沒，獵戶都繞著走。」`, go: { a: x.a } });
  if (typeof tideSoon === 'function' && tideSoon()) out.push({ t: `「${tideRumor()}」` });
  if (k.law) for (const r of ((S.npc && S.npc.chron) || []).filter(r => d - r.d <= 7 && r.ev !== 'acting').slice(-2)) out.push({ t: r.ev === 'appoint' ? `「${r.n}接任了${r.seat}。」` : `「${r.seat}${r.n}${NPC_STR.ev[r.ev]}了。」` });
  return out.length ? out.slice(0, k.news) : [{ t: '「最近太平得很，沒聽說什麼。」' }];
}
function tcAboutPanel(e) {
  openPanel({ live: 1, e, line: '「想打聽什麼？」', ans: [], mode: '',
    render() {
      const top = [['place', '附近有什麼地方'], ['far', '更遠的地方'], ['item', '哪裡找得到…'], ['news', '最近有什麼事']].map(([a, l]) => optHTML({ act: a, label: l, cls: this.mode === a ? 'on' : '' })).join('');
      const items = this.mode === 'item' ? `<div class="opts">${Object.keys(tcGoods()).slice(0, 18).map(id => optHTML({ act: 'it', arg: id, label: ITEMS[id].n })).join('')}</div>` : '';
      const ans = this.ans.map((x, i) => `<div class="npc-row">${esc(x.t)}${x.go ? ` ${optHTML({ act: 'mark', arg: i, label: '標在地圖上' })}` : ''}</div>`).join('');
      return { title: '打聽', cls: 'wide tcask', body: `${whoHTML(e)}<p class="say">${hl(this.line)}</p><div class="opts">${top}${optHTML({ act: 'back', label: '返回' })}</div>${items}<div class="list">${ans}</div>` };
    },
    on: {
      place() { this.mode = 'place'; this.show(tcPlaces(e)); },
      item() { this.mode = 'item'; this.ans = []; this.line = '「你要找什麼？」'; },
      it(id) { this.show([tcItem(e, id)]); },
      far() { this.mode = 'far'; this.show(tcFar(e)); },
      news() { this.mode = 'news'; this.show(tcNews(e)); },
      mark(i) { const x = this.ans[+i]; if (x && x.go) gdSetTgt(x.go); },
      back() { interactPanel(e, '……'); }
    },
    show(L) {
      this.ans = L; this.line = L.length > 1 ? `${eName(e)}想了想，說了 ${L.length} 件。` : ''; log(`${eName(e)}：${L[0].t}`, 'npc');
      const x = L.find(q => q.go); if (x) gdSetTgt(x.go);   // 問到的地方直接標在地圖上（只標第一處，其餘點「標在地圖上」）
      if (!this.line) this.line = L[0].t;
    } });
}
document.head.insertAdjacentHTML('beforeend', '<style>.tcask .npc-row { display: flex; align-items: center; gap: 8px; justify-content: space-between; } .tcask .npc-row .opt { flex: none; padding: 2px 8px; } .tcask .opt.on { border-color: var(--accent); color: var(--accent); }</style>');
WK_TALK.push((e) => {
  if (isHostile(e) || e.follow || isKid(e) || e.down || S.tut) return [];   // 新手村裡不打聽：答案是照灰窯鎮算的
  const o = [{ act: 'tc_q', label: '打聽', extra: '地方・遠方・東西・最近的事' }];
  const ts = tcOf(e); if (ts.length) o.unshift({ act: 'tc_ask', label: '請教', extra: ts.map(id => GW[id].t).join('・') });
  return o;
});
WK_ON.tc_ask = function (e) { tcAskPanel(e); };
WK_ON.tc_q = function (e) { tcAboutPanel(e); };
Object.assign(HB, { tc_ask: ['ui_quest', '請教'], tc_q: ['ui_rumor', '打聽'] });
