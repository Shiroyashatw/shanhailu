'use strict';
/* V2-AC 看得出什麼能互動：一格物件「撞上去會怎樣」（滑鼠說明、貼身描邊、腳下與面前的提示列共用），人現在在做什麼、敵人傷得多重。
 * 只讀各系統現有的函式（interactObj 的分派、gather.js、craft.js、camp.js、dun_room.js、fest.js、stall.js、quest.js），不另算規則。 */

// 一格物件的互動：{ how 怎麼用, act 做什麼, t 花多久, st 現在的狀態, off 現在沒事可做（不描邊）, need 缺什麼・去哪弄 }；沒有互動回 null
// need（V2-RD）：做不了是因為缺東西、熟練、時間、狀態、身分，寫成「缺鋤頭・天星分號有賣（10 兩）」。提示列用醒目的顏色列出；
// need 又 off（撞上去什麼都做不了）時，撞上去、按 F 不進動作，日誌與泡泡說同一句（act.js objBump）
// 寬的物件佔的其餘格（O.WIDE）找回本體那格：往左走到頭，沒碰到本體就往下（鎮西的鐘鼓樓 3×3、影壁 3×1 這種）；找不到回原格
function wideRoot(k) {
  for (let n = 0; n < 8 && OB[k] === O.WIDE; n++) {
    let c = k; while (c % MW > 0 && OB[c - 1] === O.WIDE) c--;
    if (c % MW > 0 && OB[c - 1]) return c - 1;
    if (c + MW < MW * MH && OB[c + MW]) k = c + MW; else return k;
  }
  return k;
}
// 哪裡買得到（照各店的貨表 SHOPS）：「天星分號有賣（10 兩）」，最多兩家；沒有店賣回 ''
function whereBuy(id) {
  const L = []; for (const s in SHOPS) { const r = (SHOPS[s].stock || []).find(x => x[0] === id); if (r && L.length < 2) L.push(`${SHOPS[s].n}有賣（${r[2]} 兩）`); }
  return L.join('，');
}
// 缺一樣東西：「缺鋤頭・天星分號有賣（10 兩）」；alt：店裡沒賣時說去哪弄
const needItem = (id, alt) => { const w = whereBuy(id) || alt; return `缺${ITEMS[id].n}${w ? '・' + w : ''}`; };
const NEED_FOE = '附近有敵人・撞上去打退或走遠';
// 挖礦沒帶礦鎬：照樣挖得了，只是比較累（gather.js gatherFat）；提示列標出來，礦頭上的鎬子記號是灰的（art_ore.js）
// 礦鎬店裡沒得賣，是鐵鋪鐵砧上一開始就會的圖樣（js/craft_forge.js p_pickaxe）
const needPick = () => countItem('pickaxe') ? '' : `空手也挖得動，約 ${gatherHours('ore')} 小時一塊，只是比較累；` + needItem('pickaxe', '店裡沒得買，到鐵鋪的鐵砧自己打（一開始就會）');
const needLine = (name, need) => `${name}：${need}。`;   // 撞上去、按 F 時日誌與泡泡的那一句
function objHint(k) {
  const h = objHint0(k);   // 要花時間的事（採、挖、撿柴、追蹤…）身邊有敵人都做不了
  if (h && h.how === '撞上去' && h.t && /小時|分/.test(h.t) && !h.off && !h.need && S && dangerNear()) { h.need = needFoe(); h.off = true; }
  return h;
}
function objHint0(k) {
  k = wideRoot(k);   // 寬物件的其餘格＝本體那格的物件
  const o = OB[k], x = k % MW, y = (k / MW) | 0, bump = '撞上去', H = (act, t, st, off, need) => ({ how: bump, act, t: t || '', st: st || '', off: !!off, need: need || '' });
  if (!o || nodeHidden(k)) return null;
  if (NODE_AT[k]) {   // 野外採集點（gather.js gatherAt）
    const d = GN[NODE_AT[k].o], h = gatherHours(d.kind), ts = h < 1 ? '半小時' : h + ' 小時', picked = nodePicked(k);
    return H((d.kind === 'ore' ? '挖' : d.kind === 'pick' ? '撿' : '採') + ITEMS[d.item].n, ts, picked ? '今天採過了・' + regrowWord(regrowAt(k)) : '', picked, d.kind === 'ore' && !picked ? needPick() : '');   // 還會再長（regrow.js）
  }
  if (ODEF[o] && ODEF[o].hint) return ODEF[o].hint(k, x, y);   // 物件自己帶的說明（腐骨沼的標竿、石碑、出口…）
  if (!outdoors()) {   // 地城（dun_room.js dunObj）
    if (o >= O.TRAP_ROCK && o <= O.TRAP_TRIP) return H('拆陷阱', '', `成功率 ${Math.round(trapDisP() * 100)}%，也可以繞開`);
    if (o === O.DEVENT || (o >= O.EV_BONES && o <= O.EV_PACK)) { const done = dst(curF()).ev; return H('察看', '', done ? '已經處理過了' : '', done); }
    if (o === O.HEARTH) return H('歇腳、生火、睡');
    if (o === O.VEIN_FE || o === O.BONEDUST) { const left = OVAR[k] !== 1; return H('挖' + ODEF[o].n.replace(/礦脈|堆/, ''), gatherHours('ore') + ' 小時', left ? '' : '已經挖空了', !left, left && o === O.VEIN_FE ? needPick() : ''); }
    if (o === O.DSTAIR_OUT) return { how: '走上去', act: '撤出，回到地表', t: '', st: '', off: false };
    if (o === O.DSTAIR_DN) return { how: '走上去', act: '下到' + GY.floorNames[1], t: '', st: '', off: false };
    if (o === O.DSTAIR_UP) return { how: '走上去', act: '上到' + GY.floorNames[0], t: '', st: '', off: false };
  }
  if (o === O.KMOUTH) return { how: '走上去', act: '進亂葬古窯', t: '', st: lightVal() || countItem('lantern') ? '' : '裡頭漆黑，記得帶燈', off: false };
  const sk = craftSkAt(x, y, o);   // 鐵砧、爐、藥鋪的桌子、皮架（craft.js）
  if (sk) return H({ duan: '打造', yao: '煉藥', peng: '烹食', pi: '做皮件' }[sk], '', '', false, craftStation({ sk, place: BLD[ZN[k]].id }).why);   // 缺什麼照樣打得開，看得到方子
  if (o === O.DOOR && DOORS[k] && !doorOpenFor(k)) {   // 上鎖的門：撞上去出撬鎖的小選單（game.js tryMove，不走 objBump）；不描邊（off），沒開鎖針時提示列寫缺
    const b = BLD[DOORS[k].b], shut = !DOORS[k].inner && SHOPS[b.id] && !isOpen(b.id);
    return H('撬鎖', '', (shut ? `${b.n}${closedTag(b.id)}，` : '') + `鎖 ${lockFor(k)} 級`, true, countItem('pick') ? '' : needItem('pick', '鎮上的店沒得買'));
  }
  switch (o) {
    case O.TREE: case O.PINE: case O.DEADTREE: return inTown(x, y) ? null : H('撿柴', SHL_DATA.CAMP.GATHER.h + ' 小時');
    case O.CHEST: case O.CABINET: { const c = S.cont[k]; if (!c) return null; const own = c.z >= 0 && !c.free;
      return H('打開', '', [c.lock > 0 ? `上鎖（撬鎖 ${c.lock}）` : '', own ? ownerName(c.z) + '的東西，拿了算偷' : ''].filter(Boolean).join('，'), false, c.lock > 0 && !countItem('pick') ? needItem('pick', '鎮上的店沒得買') : ''); }
    case O.BED: return k === K(innOf().bed[0], innOf().bed[1]) ? H('睡到天亮', '', '', !(P.room > S.t), P.room > S.t ? '' : `缺房錢・先找${regionInn()}「住宿」`) : null;
    case O.CAMPFIRE: { const f = fires().find(q => q.x === x && q.y === y); return f ? H('添柴、烹食、煉藥', '', `還能燒 ${fireLeftH(f)} 小時`) : null; }
    case O.BOARD: return H('看委託', '', boardOpen() ? '' : SHL_DATA.TIME_STR.closedTag.replace('{time}', hhmm(Q_HOURS[0])) + '，只能看榜');
    case O.ALTAR: return H(ZN[k] === BIDX.hy_shrine ? '祈禱、借香案畫符' : '祈禱', '', S.flags.pray === day() ? '今天祈禱過了' : '');
    case O.WELL: return H('喝水');
    case O.FOUNTAIN: case O.BLOCK: return H('許願、撈碎銀');
    case O.SIGN: return H('看路牌');
    case O.TRACK: return H('追蹤', '1 小時');
    case O.TOMB: return H('看墓碑');
    case O.BSTALL: case O.BSTALL_R: return H('找攤主買賣', '', '', !stallKeeper(), stallKeeper() ? '' : '攤主不在・晚點再來');
    case O.BERRY: return plantGone(k) ? H('採野莓', '', '採過了・' + regrowWord(S.plants[k]), true) : H('採野莓');
    case O.FTABLE: return festOf(S.t) ? H('上供') : null;
    case O.FSTALL: return festOf(S.t) ? H('買祭品') : null;
    case O.CROP: case O.HERB: case O.MUSHROOM: {   // 站上去按 F（game.js harvestAt）；野地的藥草蘑菇只是點綴
      if (plantGone(k) || (o !== O.CROP && ZN[k] < 0)) return null;
      return { how: '站上去按 F', act: '採' + ITEMS[o === O.CROP ? 'wheat' : o === O.HERB ? 'herb_zx' : 'mush_stone'].n, t: '', st: o === O.CROP && ZN[k] >= 0 ? '別人的田，拿了算偷' : '', off: false };
    }
  }
  return null;
}
const hintLine = (h) => `${h.how}：${h.act}${h.t ? `（${h.t}）` : ''}${h.st ? '，' + h.st : ''}${h.need ? '，' + h.need : ''}`;
// 貼身描邊（render.js drawObj）：四鄰、撞上去現在有事做；採集點另有兩格內的描邊，這裡不重複。
// 回描邊的不透明度（0＝不描）：樹在林子裡一次四棵，描淡一點免得糊成一團
function hintEdge(x, y, k) {
  const near = (xx) => Math.abs(xx - P.x) + Math.abs(y - P.y) === 1;
  if (!(near(x) || ((OB[k] === O.BSTALL || OB[k + 1] === O.WIDE) && near(x + 1))) || canGather(k)) return 0;   // 寬兩格的（黑攤、右邊放 O.WIDE 的），右半格沒有圖
  const h = objHint(k), o = OB[k]; return !h || h.off || h.how === '站上去按 F' ? 0 : o === O.TREE || o === O.PINE || o === O.DEADTREE ? .45 : 1;
}

/* ---------- 人 ---------- */
// 敵人的傷勢：只說大概
function hurtWord(e) { const r = e.hp / e.mhp; return r >= 1 ? '無傷' : r > .6 ? '輕傷' : r > .25 ? '重傷' : '垂死'; }
// 鎮民現在在做什麼（照 game.js npcTurn 的分支讀）
function doingOf(e) {
  if (e.down) return '倒在地上';
  if (e.st === 's') return '睡著了';
  if (e.follow) return '同伴';
  if (isHostile(e)) return '敵對 · ' + hurtWord(e);
  if (e.st === 'f') return '驚慌逃跑';
  if (e.k !== 'npc') return '';
  const d = DEF[e.def], h = folkHour(d);
  if (d.road) return d.road === 'guard' ? '護著貨車趕路' : e.dropped ? '貨被劫了' : escortOf(e) ? '帶著護衛趕路' : '一個人趕路';   // black.js
  if (d.ped) return '擺擔子 · 誰的生意都做，不報官';
  if (d.shop === 'dark_0') return '在暗處等人 · 收贓';
  if (d.sleep && inHours(h, d.sleep) && !(e.awake > S.t)) return '回家睡覺的路上';
  if (e.hurt >= day()) return '在家養傷';
  if (d.shop && !isOpen(d.shop)) return closedTag(d.shop);
  const a = anchorOf(d, h);
  return Math.abs(e.x - a[1]) + Math.abs(e.y - a[2]) > a[3] ? '在路上' : d.shop ? '顧店中' : '忙自己的事';
}

/* ---------- 技能欄上方的提示列：腳下能撿的、面前能撞的 ---------- */
// 缺什麼用 ⟦⟧ 包起來，提示列畫成醒目的顏色（hintBar）；滑鼠說明拿掉記號
const NEED_MK = (t) => `⟦${t}⟧`;
const unNeed = (t) => String(t).replace(/[⟦⟧]/g, '');
// 腳下撿得到的：地上的東西、站著的作物與藥圃（game.js pickup）
const pickHere = () => S.gitems.some(g => g.x === P.x && g.y === P.y) || (() => { const h = objHint(K(P.x, P.y)); return !!(h && h.how === '站上去按 F'); })();
function hintText() {
  const ch = S.ents.find(e => !e.dead && e.k === 'mon' && e.charged && mdist(e, P) <= 8);   // 敵人在唸咒、蓄力（combat.js、mist.js）
  const out = ch ? [ch.xnW ? xnTell(ch) : ch.xlW ? xlTell(ch) : ch.charged === 'spell' ? `${eName(ch)}${(FOE[ch.mon].verbs || {}).chant || '正在唸咒'}，打到失衡可以打斷（盾擊必斷）` : `${eName(ch)}在蓄力，下一手是重擊：防禦、走開，或打到失衡打斷`] : [], gs = S.gitems.filter(g => g.x === P.x && g.y === P.y), hk = objHint(K(P.x, P.y));
  if (!ch && typeof fightHint === 'function') { const fh = fightHint(); if (fh) out.push(fh); }   // 有敵人盯上你：牠下一手、怎麼打（combat.js）
  const front = [], f = P.face || [P.fx || 1, 0], fRest = typeof touchable === 'function' && touchable(f);   // 面前有事可做：F 做面前的，撿腳下的要按 G（act.js interactKey）
  for (const [dx, dy] of DIRS) {
    const x = P.x + dx, y = P.y + dy; if (!inb(x, y)) continue;
    const e = entAt(x, y), k = K(x, y);
    if (e) { if (!isHostile(e) && !e.follow) front.push(`${eName(e)}（${e.st === 's' ? '睡著了' : e.down ? '倒在地上' : '交談'}）`); continue; }
    const h = objHint(k); if (h && (!h.off || h.need || h.tag) && h.how !== '站上去按 F') front[OB[k] === O.FQ_MARK ? 'unshift' : 'push'](`${ODEF[OB[wideRoot(k)]].n}（${h.tag && !h.need ? h.tag : h.act + (h.need ? '：' + NEED_MK(h.need) : '')}）`);   // tag：做不了但要讓人知道的狀態（田今天澆過了）
    else if (!h && typeof fishWaterAt === 'function' && fishWaterAt(x, y) && fishSpotAt(x, y, dx, dy)) { const w = fishWhy(); front.push(`魚影（${w && w !== '-' ? NEED_MK(fishNeed()) : '釣魚'}）`); }
  }
  const pk = fRest ? 'G' : 'F';
  if (gs.length) out.push(pk + ' 撿起：' + gs.map(g => g.id === 'gold' ? `銀兩 ×${g.n}` : itemName(g) + (g.n > 1 ? ' ×' + g.n : '')).join('、'));
  else if (hk && hk.how === '站上去按 F') out.push(pk + ' ' + hk.act);
  if (front.length) out.push('F 面前：' + [...new Set(front)].join('　'));
  return out.join('　｜　');
}
let HINT_LAST = null;
function hintBar() {   // render.js draw 每格呼叫；字變了才動 DOM
  const t = PICKDIR ? 'F：按方向鍵選哪一邊，Esc 取消' : !PANEL && !HEAD && !ACT && !S.over && !S.arrest ? hintText() : '';
  if (t === HINT_LAST) return; HINT_LAST = t;
  const el = $('hintbar'); el.innerHTML = esc(t).replace(/⟦([^⟧]*)⟧/g, '<b class="need">$1</b>'); el.hidden = !t;
}
