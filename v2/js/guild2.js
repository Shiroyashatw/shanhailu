'use strict';
/* V2-8Z 行會外區分會：懸壺社、山獵盟在鎮北、鎮東、鎮南各一處；窯幫補四件差事；五家都有的「掌事」。牌子畫在 art_guild2.js。
 * 分會沒有自己的階級：階級、聲望、手上的差事都是 guild.js 那一份（P.guild），只有「熟不熟」各記各的。
 * 人在哪張圖，guildOffers 就給哪裡的差事；分會的差事記 br，只在那個分會交。
 * 存檔：P.xzg = { fam: { 行會:分會: 做過幾件 }, ap: { 行會: { d 上次收東西的日子 } }, acct: { 行會: { at 哪個分會（hy＝總會）, d 這旬從哪天起, n 件數 } } }，用到才建。
 * 分會差事多三種：cure 在這個分會醫好幾個人、trap 在這張圖上夾住幾頭獸、stalk 在這張圖上追獵成功；窯幫多兩種：mg 小遊戲或檢定、send 送到別處。 */
const xzX = () => P.xzg || (P.xzg = { fam: {}, ap: {}, acct: {} });

/* ---------- 分會 ---------- */
const XZ_FAM = [0, 3, 8], XZ_FAMN = ['生面孔', '見過幾回', '熟人'], XZ_URGE_PAY = 1.5, XZ_TRAP = 12;
// race：[哪一族, 改成做兩小時的工（標題）, 做完那一句]；酬勞不變、不用東西
const XZ_BR = {
  xuanhu: [
    { id: 'bei', map: 'zhenbei', n: '鎮北分會', who: 'zb_bathlady', at: '澡堂', sign: [61, 30],
      say: ['「骨頭縫裡進了寒氣的，都往我這兒送。你是社裡的？那邊有活。」', '「又是你。牆上又下來幾個手指發白的。」', '「自己人，水給你留熱的。先看看今天缺什麼。」'],
      jobs: [
        ['supply', 'dh_lian', 2, 0, 2, { title: '凍瘡膏的料：雪蓮 ×2' }],
        ['supply', 'bsx_rong', 3, 0, 3, { title: '泡腳的料：樺樹茸 ×3', race: ['kuafu', '挑熱水灌藥池', '你一肩四桶，兩小時就把藥池灌滿了。'] }],
        ['order', 'pot_hp', 3, 0, 2, { title: '給牆頭兵的金創藥水 ×3' }],
        ['cure', null, 2, 1, 2, { title: '在澡堂看好兩個病人', pay: { g: 18, rep: 2 } }]] },
    { id: 'dong', map: 'zhendong', n: '鎮東分會', who: 'zd_doctor', at: '藥局', sh: 'zd_yaoshop', sign: [50, 46],
      say: ['「社裡的人？正好，梅雨天忙不過來。」', '「你來了。今天濕氣重，十個有四個喊骨頭痠。」', '「熟手來了，我就鬆口氣。藥櫃你自己開。」'],
      jobs: [
        ['supply', 'zd_cha', 4, 0, 3, { title: '祛濕茶的料：雲霧茶 ×4', race: ['maomin', '替藥局分藥草', '你湊近一聞，哪把受了潮、哪把還香，分得清清楚楚。'] }],
        ['supply', 'dsx_zhen', 2, 0, 2, { title: '防病魚湯：箴魚 ×2' }],
        ['order', 'pot_ft', 3, 0, 2, { title: '給屯田兵的提神湯藥 ×3' }],
        ['cure', null, 2, 1, 2, { title: '在藥局看好兩個病人', pay: { g: 18, rep: 2 } }]] },
    { id: 'nan', map: 'zhennan', n: '鎮南分會', who: 'xz_yi', at: '破曉分營', sign: [73, 36],
      say: ['「先喝碗涼茶。喝完了，社裡的活在這兒。」', '「來得好。瘴氣從柢山那頭下來，又倒了兩個。」', '「就等你。涼茶給你晾著，活也給你留著。」'],
      jobs: [
        ['supply', 'nsb_cane', 4, 0, 3, { title: '退熱的甘蔗水：甘蔗 ×4', race: ['yanhuo', '守涼茶的爐火', '你空手撥炭，火不大不小，一鍋涼茶熬得剛好。'] }],
        ['supply', 'leaf_qx', 4, 0, 2, { title: '清熱的料：清心葉 ×4' }],
        ['order', 'pill_zhang', 2, 1, 2, { title: '防瘴氣的祛瘴丸 ×2' }],
        ['cure', null, 2, 1, 2, { title: '在分營看好兩個病人', pay: { g: 18, rep: 2 } }]] }
  ],
  shanlie: [
    { id: 'bei', map: 'zhenbei', n: '鎮北分會', who: 'zb_dawnsgt', at: '破曉分營', sign: [73, 50],
      say: ['「牆外的東西越來越近！盟裡來的？先挑一件！」', '「你又來了！好！牆根那邊正缺人手！」', '「自家人不用多說！狼肉在鍋裡，活在這兒！」'],
      jobs: [
        ['kill', 'dh_wolf', 2, 0, 3, { title: '除狼：雪狼 ×2（夜裡出沒）', pay: { g: 26, rep: 2 } }],
        ['kill', 'zb_shanhui', 2, 1, 2, { title: '牆根的山揮 ×2', pay: { g: 46, rep: 3 } }],
        ['trap', null, 1, 0, 2, { title: '雪原下夾：夾住一頭獸', pay: { g: 22, rep: 2 }, race: ['baimin', '聽牲口認狼路', '馱馬的耳朵一轉，你就知道狼從哪邊來，在雪上替他們畫了一條線。'] }],
        ['supply', 'hide', 4, 0, 2, { title: '補軍衣的獸皮 ×4' }]] },
    { id: 'dong', map: 'zhendong', n: '鎮東分會', who: 'zd_innkeep', at: '鎮東客店', sign: [46, 43],   // 橋北頭。客店門前是一格寬的死巷，牌子立在那裡會把巷底的大賽榜（cup_dongshan.js）封住
      say: ['「獵戶都在我這兒歇腳，盟裡的活也就寄在我這兒。」', '「鞋先烘著。北坡那群會吠的，又下來踩茶樹了。」', '「老位子給你留著。盟裡的活，你先挑。」'],
      jobs: [
        ['kill', 'zd_you', 2, 0, 3, { title: '踩茶樹的峳峳 ×2', pay: { g: 40, rep: 2 } }],
        ['kill', 'zd_ling', 1, 1, 2, { title: '南岸的軨軨 ×1', pay: { g: 32, rep: 3 } }],
        ['supply', 'dsx_lingrou', 2, 0, 1.5, { title: '營裡要醃的軨軨肉 ×2' }],
        ['stalk', null, 1, 1, 2, { title: '追獵：摸清一窩獸的去處', pay: { g: 24, rep: 2 }, race: ['yumin', '上樹望獸路', '你輕輕一蹬上了樹梢，牠們從哪來、往哪去，看得一清二楚。'] }]] },
    { id: 'nan', map: 'zhennan', n: '鎮南分會', who: 'zn_farmer', at: '成山村', sign: [96, 32],
      say: ['「田裡的東西又來刨土。你是盟裡的？那太好了。」', '「又勞煩你跑一趟。喏，今天的在這兒。」', '「你一來，夜裡我就睡得著。甘蔗拿兩根去。」'],
      jobs: [
        ['kill', 'zn_snake', 2, 0, 3, { title: '田埂上的赤蛇 ×2', pay: { g: 30, rep: 2 } }],
        ['kill', 'zn_huahuai', 1, 1, 1.5, { title: '刨田的猾褢 ×1', pay: { g: 38, rep: 3 } }],
        ['trap', null, 1, 0, 2, { title: '梯田邊下夾：夾住一頭獸', pay: { g: 22, rep: 2 }, race: ['qigong', '修好舊夾子的彈簧', '三隻眼一湊，哪根簧鬆了半分一看就知道。五個舊夾子又咬得動了。'] }],
        ['supply', 'nsb_shed', 2, 0, 2, { title: '泡酒的赤蛇段 ×2' }]] }
  ]
};
const xzHere = (f) => (XZ_BR[f] || []).find(B => B.map === mapId());
const xzOf = (f, id) => (XZ_BR[f] || []).find(B => B.id === id);
const xzFam = (f, B) => (P.xzg && P.xzg.fam[f + ':' + B.id]) || 0;
const xzTier = (f, B) => XZ_FAM.filter(n => xzFam(f, B) >= n).length - 1;
// 登記一處分會：誰管事、門旁哪塊牌（guild3.js 的兩家也用）
function xzReg(f, B, o, v) {
  GUILD_OF[B.who] = f;
  const B0 = MAPS[B.map].build; MAPS[B.map].build = function () { const r = B0.apply(this, arguments), k = K(...B.sign); OB[k] = o; OVAR[k] = v; return r; };
}
for (const f in XZ_BR) for (const B of XZ_BR[f]) xzReg(f, B, O.XZ_SIGN, f === 'xuanhu' ? 0 : 1);
// 藥局：懸壺社在藥鋪的好處照算、替藥師留貨、熟了再便宜一點
PERK_AT.zd_yaoshop = 'hy_apoth'; HEAL.reserve.at.push('zd_yaoshop');
PRICE_MULTS.push((e) => { const B = guildRank('xuanhu') >= 0 && XZ_BR.xuanhu.find(B => B.sh && B.sh === shopOf(e)); return B ? 1 - .05 * xzTier('xuanhu', B) : 1; });

/* ---------- 鎮上出了事、對得上藥的，分會多一張急差（隔天就截止；stir3b.js 沒有疫病，挑摔傷、受寒、嗆鼻的幾件） ---------- */
const XZ_URGE = {
  xp_fish: ['bei', 'pot_hp', 2, '急：踩到凍魚摔傷的，金創藥水 ×2'], xp_pipe: ['bei', 'soup_qh', 1, '急：修水管凍僵的，驅寒湯 ×1'], xp_drift: ['bei', 'soup_qh', 1, '急：鏟雪凍僵的，驅寒湯 ×1'],
  xp_teacart: ['dong', 'pot_hp', 2, '急：茶擔撞傷的，金創藥水 ×2'], xp_pepper: ['nan', 'leaf_qx', 3, '急：嗆得直打噴嚏，清心葉 ×3']
};
function xzOffers(f, B) {
  const d = day(), up = 1 + .05 * xzTier(f, B);
  const L = guildDraw(f, B.jobs, 900 + GKEYS.indexOf(f) * 40 + XZ_BR[f].indexOf(B) * 8, 1);
  if (f === 'xuanhu') for (const id in XZ_URGE) {
    const [br, item, n, title] = XZ_URGE[id]; if (br !== B.id || !stOn(id)) continue;
    const j = { kind: 'supply', item, n, min: 0, title, urge: 1 }; j.pay = jobPay(f, j); j.pay.g = Math.round(j.pay.g * XZ_URGE_PAY); j.pay.rep++; L.unshift(j);
  }
  return L.map((j, i) => {
    if (j.race && P.race === j.race[0]) Object.assign(j, { kind: 'work', item: null, n: 2, min: 0, title: j.race[1], say: j.race[2] });
    delete j.race; j.id = `${f}:${d}:${B.id}${j.urge ? j.item : i - L.filter(x => x.urge).length}`; j.br = B.id; j.pay.g = Math.round(j.pay.g * up); return j;
  });
}
{ const F0 = guildOffers; guildOffers = function (f) { const B = xzHere(f); return B ? xzOffers(f, B) : F0.apply(this, arguments); }; }
{ const F0 = guildTake; guildTake = function (f, id) { const w = F0.apply(this, arguments), j = !w && gd(f).jobs.find(x => x.id === id); if (j && j.urge) j.due = day() + 1; return w; }; }

/* ---------- 做到了沒、交差 ---------- */
const XZ_TODO = { cure: (j) => `還差：在分會醫好 ${j.prog || 0}/${j.n} 個`, trap: () => '還沒夾住（捕獸夾下在獸跡旁）', stalk: () => '還沒追到（在獸跡選「追獵」）', mg: () => '還沒動手', send: () => `送到渡陰關貨棧，交給${DEF.xbk_cang.n}` };
{ const F0 = jobReadyWhy; jobReadyWhy = function (j) {
  const w = XZ_TODO[j.kind] ? (j.prog >= j.n ? '' : XZ_TODO[j.kind](j)) : F0.apply(this, arguments);
  if (w || !j.br) return w;
  const f = j.id.split(':')[0], B = xzOf(f, j.br); return B.map === mapId() ? '' : `要回${B.n}（${B.at}）交`;
}; }
{ const F0 = guildTurnIn; guildTurnIn = function (f, id) {
  const j = gd(f).jobs.find(x => x.id === id), w = F0.apply(this, arguments); if (w || !j) return w;
  const A = P.xzg && P.xzg.acct[f]; if (A && A.at === (j.br || 'hy')) A.n++;
  if (j.br) { const B = xzOf(f, j.br), t0 = xzTier(f, B), k = f + ':' + j.br; xzX().fam[k] = xzFam(f, B) + 1; const t = xzTier(f, B); if (t > t0) log(`${B.n}的人記住你了：${XZ_FAMN[t]}，酬銀 +${t * 5}%${B.sh ? '、買價再便宜一點' : ''}。`, 'good'); }
  return w;
}; }
function xzProg(f, kind) {
  const B = xzHere(f); if (!B || guildRank(f) < 0) return;
  for (const j of gd(f).jobs) if (j.kind === kind && j.br === B.id && j.prog < j.n && ++j.prog === j.n) log(`${GUILD[f].n}差事「${j.title}」做到了，回去交差。`, 'good');
}
{ const F0 = tally; tally = function (f, k) { F0.apply(this, arguments); if (f === 'xuanhu' && k === 'cure') xzProg(f, 'cure'); }; }
{ const F0 = trapStep; trapStep = function (e) { const w = e.trapW > 0; F0.apply(this, arguments); if (!w && e.trapW > 0) xzProg('shanlie', 'trap'); }; }
{ const F0 = huntStalk; huntStalk = function (i, go) { const t = wkX().trail, r = F0.apply(this, arguments); if (go && wkX().trail && wkX().trail !== t) xzProg('shanlie', 'stalk'); return r; }; }
// 山獵盟的分會賣捕獸夾：外區的店不賣
WK_GUILD.push((f) => (f === 'shanlie' && xzHere(f) ? [{ act: 'wk', arg: 'xz_trap', label: '買捕獸夾', extra: `${XZ_TRAP} 兩`, dis: P.gold < XZ_TRAP }] : []));
WK_GDO.xz_trap = () => { if (P.gold < XZ_TRAP) return '銀兩不夠。'; P.gold -= XZ_TRAP; addItem('trap', 1); log(`買了一個捕獸夾，${XZ_TRAP} 兩。`); return ''; };

/* ---------- 分會看診（guild_heal.js）：寒、濕、瘴各有各的病；鎮南的大夫是新來的 ---------- */
HEAL.look.dong = '手指凍得發白、碰了也沒感覺';
if (!WK_SYMG.dong) WK_SYMG.dong = [['#.#.#', '.###.', '#####', '.###.', '#.#.#'], '#3a7ab0'];
for (const sp of [
  { shop: 'xz_bei', map: 'zhenbei', n: 2, pose: 'sit', hrs: [6, 20], at: [[61, 27], [61, 26], [67, 27], [67, 26]], add: { dong: 6, zhang: 0, re: 0 }, w: { fenghan: 2 }, who: ['牆頭兵', '挑夫', '趕車的', '打柴的', '老嫗'] },
  { shop: 'zd_yaoshop', map: 'zhendong', n: 2, pose: 'sit', hrs: [6, 20], at: [[51, 49], [54, 49], [54, 50]], add: { zhang: 0 }, w: { fenghan: 3, fuji: 2 }, who: ['屯田兵', '採茶人', '船工', '漁婦', '香客'] },
  { shop: 'xz_nan', map: 'zhennan', n: 2, pose: 'lie', hrs: [6, 22], at: [[74, 40], [74, 41], [74, 42]], w: { zhang: 5, re: 5, fenghan: .5 }, who: ['擂台客', '挑夫', '小販', '銅匠', '輔兵'] }
]) { HEAL_SPOTS.push(sp); healSpotDefs(sp); }
DEF.xz_yi = { id: 'xz_yi', n: '紀涼茶', role: '懸壺社大夫', job: 'doctor', temper: 'mild', sex: 'f', lvl: 4, per: 6, lookAsIs: 1, pos: [79, 40], sched: [[0, 79, 40, 0]],
  look: { head: 'bun', hair: '#3a2a22', skin: 2, body: 'apron', cloth: '#4f9a86', hand: 'basket', fem: 1, blush: 1 },
  lines: ['這裡的人不信瘴氣，倒下了才信。', '我煮的涼茶苦，苦才壓得住火。', '借分營一角看病，趙什長嫌我藥味重。', '擂台抬下來的歸我，抬不動的歸義莊。', '熱天別灌冰水，肚子會跟你算帳。'],
  warm: ['給你那碗我偷放了甘蔗，別說出去。', '你氣色好多了，比上回像個活人。'] };
AFF_GIFT.xz_yi = GIFT_JOB.herb;
LN_NP.xz_yi = lnBook({ x: { 'wx.rain': '雨一停瘴氣就上來，今天別往柢山走。', 'wx.clear': '日頭毒，走陰的那一邊。', summer: '夏天一天要煮四鍋涼茶，手都酸了。', winter: '這裡的冬天也算冬天？我還在出汗。', night: '夜市吃壞肚子的，再過一會就來了。', noon: '正午別趕路，進來坐著喝一碗。' } }).x;
WK_SYNC.push(() => {
  if (!S || !P || P._away || mapId() !== 'zhennan' || S.ents.some(e => e.def === 'xz_yi')) return;
  const e = mkNpc(DEF.xz_yi); S.ents.push(e); placeNear(e, ...DEF.xz_yi.pos);
});

/* ---------- 牌子、面板、招呼 ---------- */
const xzSignAt = (x, y) => { for (const f in XZ_BR) for (const B of XZ_BR[f]) if (B.map === CUR_MAP && B.sign[0] === x && B.sign[1] === y) return [f, B]; return null; };
Object.assign(ODEF[O.XZ_SIGN], {
  use(x, y) { const h = xzSignAt(x, y); if (h) UI.info(GUILD[h[0]].n, `「${GUILD[h[0]].n}・${h[1].n}」\n找${DEF[h[1].who].n}（${DEF[h[1].who].role}）。${h[1].who === 'zn_farmer' ? '\n白天在村口的田邊，中午和天黑後在屋子這頭。' : ''}`); },
  hint(k, x, y) { const h = xzSignAt(x, y); return h && { how: '撞上去', act: '看牌子', t: '', st: `${GUILD[h[0]].n}分會`, off: false }; }
});
function xzSay(f) { const B = xzHere(f); return B ? B.say[xzTier(f, B)] : ''; }
// 面板裡的一段：三處分會在哪、找誰、熟不熟
function xzBranchHTML(f) {
  const L = XZ_BR[f]; if (!L) return '';
  return `<div class="sec">外區分會${qHTML('階級跟總會同一份。分會的差事在分會交，做滿 3 件酬銀 +5%、8 件 +10%。')}</div><div class="gd-r3 xz-r3">${L.map(B => { const t = xzTier(f, B), n = xzFam(f, B), nx = XZ_FAM[t + 1];
    return `<div class="gd-c${B.map === mapId() ? ' on' : ''}"><b>${B.n}</b><small>${esc(B.at)}・${esc(DEF[B.who].n)}</small><span>${XZ_FAMN[t]}・${nx ? `${n}／${nx} 件` : `做過 ${n} 件`}</span></div>`; }).join('')}</div>`;
}
document.head.insertAdjacentHTML('beforeend', '<style>.gd-r3.xz-r3 { grid-template-columns: repeat(3, 1fr); } .xz-r3 .gd-c { cursor: default; }</style>');
{ const G0 = greetLine; greetLine = function (e) {
  if (e && e.k === 'npc' && P.xzg && !P.wanted && P.karma > -30) {
    const f = GUILD_OF[e.def], B = f && guildRank(f) >= 0 && xzHere(f); if (B && B.who === e.def && xzTier(f, B)) return B.say[xzTier(f, B)];
    for (const a in P.xzg.ap) if (XZ_AP[a].who === e.def && guildRank(a) >= 3) return XZ_AP[a].hi;
  }
  return G0.apply(this, arguments);
}; }

/* ---------- 窯幫補四件：燒窯（看火候）、修窯（三錘）、驗貨（檢定）、送貨（渡陰關） ---------- */
GUILD.yaobang.jobs.push(
  ['mg', 'burn', 1, 0, 2, { title: '燒窯：看一爐火', h: 4, pay: { g: 16, rep: 1 } }],
  ['mg', 'check', 1, 0, 2, { title: '驗貨：挑出裂的罐子', h: 1, pay: { g: 10, rep: 1 } }],
  ['send', null, 1, 0, 2, { title: '送貨：一擔瓦罐到渡陰關', pay: { g: 26, rep: 2 } }],
  ['mg', 'fix', 1, 1, 2, { title: '修窯：補塌掉的窯口', h: 2, pay: { g: 18, rep: 2 } }]);
Object.assign(MGAME_KIND, { xz_burn: 'fire', xz_fix: 'hammer' });
const XZ_MG = { burn: { n: '燒窯', tip: '火太弱燒不透，太猛會裂。', r: { 好: '一爐罐子個個透亮，敲起來叮叮響。', 普: '大半燒成了，角落幾只顏色不勻。', 差: '火竄過了頭，裂了小半爐。' } },
  fix: { n: '修窯', tip: '把磚一塊一塊敲實，三下。', r: { 好: '窯口補得嚴絲合縫，一點煙也不漏。', 普: '補好了，留了一道細縫。', 差: '磚敲歪了，老礦工又替你補了兩塊。' } },
  check: { n: '驗貨', r: { 好: '裂的三只全挑出來了，一只也沒漏。', 差: '漏了一只裂的，被買主退了回來。' } } };
const XZ_RES = { 好: [1.3, 1], 普: [1, 0], 差: [.6, 0] };
const xzEye = (f) => clamp(.5 + (attrVal('ling') - 10) * .05 + profLv(GUILD[f].prof) * .006, .1, .95);
// 做完：花時間、酬勞照做得好壞改，回面板交差
function xzDone(e, id, res) {
  const f = id.split(':')[0], j = gd(f).jobs.find(x => x.id === id); if (!j || j.prog >= j.n || (j.use && lackOf(j.use))) return;
  if (!passTime(j.h * 60, { fat: gatherFat('ore') / 2 })) { if (!S.over) log('你被打斷了，這趟工沒做完。', 'bad'); return; }
  const M = XZ_MG[j.item], [m, r] = XZ_RES[res]; for (const k in j.use) takeItems(k, j.use[k]);
  j.prog = j.n; j.pay.g = Math.round(j.pay.g * m); j.pay.rep += r; gainProf(GUILD[f].prof, 4);
  log(M.r[res], res === '差' ? 'bad' : 'good'); UI.refresh();
  if (e && validEnt(e) && mdist(e, P) <= 2) { guildPanel(e); PANEL.msg = M.r[res]; renderPanel(); }
}
function xzPlay(e, j) {
  const f = j.id.split(':')[0], lv = profLv(GUILD[f].prof), M = XZ_MG[j.item], sk = 'xz_' + j.item, go = (res) => actRing(j.h * 60, M.n, () => xzDone(e, j.id, res));
  if (!M.tip) return go(roll(xzEye(f)) ? '好' : '差');
  if (window.MG_TEST) return go(window.MG_TEST);
  openPanel({ e,
    render() {
      const g = MGAME && MGAME.panel === this ? MGAME : null;
      requestAnimationFrame(() => { if (PANEL === this && !MGAME) mgameIdle0(sk, lv); });
      return { title: `${M.n}<small>${GUILD[f].n}差事</small>`, cls: 'wide', body: `<p class="note">${M.tip}</p><div class="mg" style="width:480px"><canvas class="mgc" width="${MGW}" height="${MGH}" style="width:480px;height:160px"></canvas><p class="mg-tip">${esc(g ? (g.res ? '' : MGAME_HINT[MGAME_KIND[sk]]) : '按空白鍵開始')}</p>${g && g.res ? `<b class="mg-res r${'好普差'.indexOf(g.res)}" style="left:14px;margin:0;top:66px">${MGAME_NAME[g.res]}</b>` : ''}</div><div class="acts"><button class="btn" type="button" data-act="go"${g ? ' disabled' : ''}>開始（空白鍵）</button><button class="btn ghost" type="button" data-act="back">先不做</button></div>` };
    },
    key(code) {
      if (MGAME && MGAME.panel === this) { if (code === 'Escape') { mgameStop(); renderPanel(); return true; } return mgameKey(code); }
      if (code === 'Space' || code === 'Enter') { this.on.go.call(this); renderPanel(); return true; }
      return false;
    },
    on: { go() { if (!MGAME) mgameStart(sk, lv, (res) => { if (PANEL === this) go(res); }); }, back() { mgameStop(); guildPanel(e); } } });
}
// 還沒開始：畫一張靜的（mgameIdle 只認得製作的五種）
const mgameIdle0 = (sk, lv) => { const k = MGAME_KIND[sk], g = { k, lv, idle: 1 }; MGK[k].init(g); mgameDraw(g, 0); };
{ const F0 = guildWork; guildWork = function (f, id) {
  const j = gd(f).jobs.find(x => x.id === id); if (!j || j.kind !== 'mg') return F0.apply(this, arguments);
  if (j.use && j.prog < j.n && lackOf(j.use)) return `還差：${lackOf(j.use)}`;
  if (j.prog < j.n && PANEL) xzPlay(PANEL.e, j); return '';
}; }
// 送貨：到渡陰關貨棧掌櫃頭上交，當場結
const xzSend = () => guildRank('yaobang') >= 0 && gd('yaobang').jobs.find(j => j.kind === 'send');
HB.xz_send = ['se_jar', '交瓦罐'];
WK_TALK.push((e) => { const j = e.def === 'xbk_cang' && xzSend(); return j ? [{ act: 'xz_send', label: '交瓦罐', extra: `窯幫的貨・${j.pay.g} 兩` }] : []; });
WK_ON.xz_send = function (e) { const j = xzSend(); if (!j) return; j.prog = j.n; const w = guildTurnIn('yaobang', j.id); if (w) { this.line = w; return; } UI.float(e.x, e.y, '+' + j.pay.g + ' 兩', '#ffe27a'); this.line = '「一只沒破。跟窯幫說，下回照這個數。」'; };

/* ---------- 掌事：核心之上一階，五家都有 ---------- */
const XZ_MASTER = 20, XZ_DAYS = 3, XZ_KEEP = 4, XZ_XUN = 10, XZ_CUT = { job: 10, max: 6, tier: 8, rent: 15 };
// 學徒：當地現成的年輕大人；每三天替你做一件小差事，帶回 it
const XZ_AP = {
  xuanhu: { who: 'zn_farmw', at: '成山村', it: ['herb_zx', 3], hi: '掌事來啦！止血草我都理好了，到社裡拿。' },
  yaobang: { who: 'xbk_tu', at: '窯市陶坊', it: ['ore_fe', 2], hi: '掌事！粗鐵我揀過了，擱在幫裡。' },
  honglu: { who: 'xbk_tuo', at: '渡陰關貨棧', it: ['ore_fe', 3], hi: '掌事，你要的鐵我扛回來了，在會裡。' },
  shanlie: { who: 'ks_liehu', at: '山獵盟獵棚', it: ['hide', 1], hi: '掌事，這回手沒抖。皮子放在盟裡了。' },
  pijiang: { who: 'xc_tanner', at: '鎮西西市', it: ['hide', 1], hi: '掌事。皮子在行裡，自己點。' }
};
for (const f of GKEYS) {
  const G = GUILD[f], A = XZ_AP[f]; G.ranks.push('掌事');
  G.up.push({ key: 'jobs', n: XZ_MASTER, t: `交差 ${XZ_MASTER} 件（各地分會的都算）` });
  G.perks.push([{ t: `收${DEF[A.who].n}當學徒，每 ${XZ_DAYS} 天帶回${ITEMS[A.it[0]].n} ×${A.it[1]}` }, { t: `管${XZ_BR[f] ? '一處分會' : '總會鋪面'}的小帳，每旬結一次` }]);
}
const xzApN = (f) => { const a = P.xzg && P.xzg.ap[f]; return a ? Math.min(XZ_KEEP, Math.floor((day() - a.d) / XZ_DAYS)) : 0; };
const xzPlace = (f, at) => (at === 'hy' ? { n: '總會鋪面', map: 'wild', town: 'huiyao' } : (B => ({ n: B.n, map: B.map, town: B.map }))(xzOf(f, at)));
const xzCut = (n, tier) => XZ_CUT.job * Math.min(n, XZ_CUT.max) + XZ_CUT.tier * (tier - 2) - XZ_CUT.rent;
WK_GUILD.push((f) => {
  if (guildRank(f) < 3) return [];
  const o = [], X = xzX(), A = XZ_AP[f], n = xzApN(f), T = X.acct[f], B = xzHere(f);
  if (!X.ap[f]) o.push({ act: 'wk', arg: 'xz_ap', label: `收學徒：${DEF[A.who].n}`, extra: `${A.at}・每 ${XZ_DAYS} 天做一件` });
  else o.push({ act: 'wk', arg: 'xz_ap', label: n ? `收下學徒帶回的${ITEMS[A.it[0]].n} ×${A.it[1] * n}` : `學徒${DEF[A.who].n}在外頭跑`, extra: n ? `做了 ${n} 件・聲望 +${n * .5}` : `還要 ${XZ_DAYS - (day() - X.ap[f].d)} 天`, dis: !n });
  if (T) o.push({ act: 'wk', arg: 'xz_acct', label: `交回帳本：${xzPlace(f, T.at).n}`, extra: `這旬做了 ${T.n} 件・再 ${Math.max(1, XZ_XUN - (day() - T.d))} 天結` });
  else if (B || !XZ_BR[f]) o.push({ act: 'wk', arg: 'xz_acct', label: `管${B ? B.n : '總會鋪面'}的小帳`, extra: '每旬結一次・在這裡做越多件越賺' });
  else o.push({ act: 'wk', arg: 'xz_acct', label: '管分會的小帳', extra: '到想管的那處分會接', dis: true });
  return o;
});
WK_GDO.xz_ap = (f) => {
  const X = xzX(), A = XZ_AP[f], n = xzApN(f); if (guildRank(f) < 3) return '要掌事才收學徒。';
  if (!X.ap[f]) { X.ap[f] = { d: day() }; log(`${DEF[A.who].n}成了你的學徒，往後每 ${XZ_DAYS} 天替你做一件小差事。`, 'good'); return ''; }
  if (!n) return `${DEF[A.who].n}還在外頭跑。`;
  X.ap[f].d = n >= XZ_KEEP ? day() : X.ap[f].d + n * XZ_DAYS;
  const g = gd(f); addItem(A.it[0], A.it[1] * n); tally(f, 'jobs', n); g.rep = Math.round((g.rep + n * .5) * 100) / 100;
  log(`${DEF[A.who].n}替你做了 ${n} 件差事，帶回${ITEMS[A.it[0]].n} ×${A.it[1] * n}。`, 'good'); UI.refresh(); return '';
};
WK_GDO.xz_acct = (f) => {
  const X = xzX(), B = xzHere(f); if (guildRank(f) < 3) return '要掌事才管帳。';
  if (X.acct[f]) { const T = X.acct[f]; delete X.acct[f]; log(`把${xzPlace(f, T.at).n}的帳本交回去了，這旬不結。`); return ''; }
  if (!B && XZ_BR[f]) return '到想管的那處分會接。';
  X.acct[f] = { at: B ? B.id : 'hy', d: day(), n: 0 }; log(`接下${xzPlace(f, X.acct[f].at).n}的帳本，每旬結一次。`, 'good'); return '';
};
// 每天清晨看一次：滿一旬就結；賠的時候身上有多少賠多少
{ const F0 = dawn; dawn = function () {
  F0.apply(this, arguments); if (!P.xzg) return;
  for (const f in P.xzg.acct) {
    const T = P.xzg.acct[f]; if (guildRank(f) < 3 || day() - T.d < XZ_XUN) continue;
    const L = xzPlace(f, T.at), t = xaTier(L.town), g = Math.max(-P.gold, xzCut(T.n, t)); P.gold += g;
    log(`${GUILD[f].n}${L.n}這旬的帳：你做了 ${T.n} 件，市況${XAM_LV[t]}，${g < 0 ? `賠 ${-g}` : `賺 ${g}`} 兩。`, g < 0 ? 'bad' : 'good'); T.d = day(); T.n = 0;
  }
}; }
// 退會、除名：學徒散了、帳本收回
WK_SYNC.push(() => { if (P.xzg) for (const k of ['ap', 'acct']) for (const f in P.xzg[k]) if (guildRank(f) < 3) delete P.xzg[k][f]; });

{ const HP0 = helpPages; helpPages = function () {
  const p = HP0.apply(this, arguments), a = p.find(q => q[0] === '行會與節慶');
  if (a) a[1] += kv([['外區分會', Object.keys(XZ_BR).map(f => `${GUILD[f].n}：${XZ_BR[f].map(B => `${B.n}在${B.at}找${DEF[B.who].n}`).join('、')}`).join('。') + '。門旁立著牌子。階級到哪都算，分會的差事在分會交'],
    ['掌事', `核心之上再一階：聲望 ${GD_REP[3]}、交差 ${XZ_MASTER} 件。能收一個學徒、管一處的小帳：每旬每件 ${XZ_CUT.job} 兩（最多算 ${XZ_CUT.max} 件），市況好多賺、冷清少賺，扣 ${XZ_CUT.rent} 兩開銷`]]);
  return p;
}; }
