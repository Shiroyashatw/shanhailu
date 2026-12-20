'use strict';
/* 第 42 批 2B 遠行狀與各區的遠行榜（總設計 docs/specs/batch42/README.md「遠行狀」、說明 b42_2B.md）。
 * 遠行狀是委託的一種，目的地一律是地城名冊（trip.js TP_DUN）裡的一座。四種：探（走到第 N 層）、清（打倒這一輪的首領）、
 *   取（帶回只有那裡才有的東西 n 份，交狀時收走）、尋（上一隊把東西落在第 N 層的一間房裡，撿回來）。全部照 TP_DUN 的欄位生成、判完成，不改地城的檔。
 * 哪裡接：灰窯鎮、渡陰關現成的委託榜多一欄「遠行」；另外八塊遠行榜（YX_B）。每塊榜每天清晨換、最多 3 張，只發這一區與鄰區的地城，同一座同一天不重複；同時最多接 2 張。
 * 接了的狀放進 S.quests（kind 'yx'、town 'yx'：quest.js 的換日不碰它），右欄委託、追蹤、眼下、行囊單（kbDestAdd）都看得到；交狀在任何一塊有遠行的榜。
 * 存檔 S.yx = { d 牌子是哪天的, of { 榜: [當天的狀] }, took { 榜: [接過的鍵] }, seen { 榜: 看過哪天的牌 }, n 交過幾張 }；狀本身在 S.quests：
 *   { id, town 'yx', kind 'yx', yx 種類, dun 地城, N 第幾層, it 東西, need, prog, status 'active', taken, due, reward, fm, bd 哪塊榜接的, hrs 來回路程, why 由來第幾句, ok 辦成了, xa 尋的東西放在哪 { m, x, y, key } }。 */

/* ---------- 數字（第三波 2J 實走再調；怎麼定的見回報） ---------- */
const YX = {
  base: [20, 40, 80],   // 底價：穩／吃力／凶險
  perH: 1.5,            // 來回路程每小時加幾兩（走一小時的路，比在鎮上打零工少一點）
  kind: { tan: 0.8, qing: 1.5, qu: 1, xun: 1.1 },   // 種類的倍數：探最省事、清要打首領；取另加東西的價錢
  tanF: 0.1,            // 探：第 3 層起每深一層再 +0.1
  slack: 3,             // 期限＝來回路程換成天＋3
  per: 3, max: 2,       // 一塊榜最多 3 張；同時最多接 2 張
  rep: 1,               // 交狀：這塊榜所在地的人緣（或那一區勢力的聲望）+1
  quBig: 40             // 取：一份值 40 兩以上的要 1 份，便宜的要 2 份
};
const YX_KN = { tan: '探', qing: '清', qu: '取', xun: '尋' };
const YX_RC = ['#8fd07f', '#f2c14e', '#ff6a5a'];   // 險度三種顏色

/* ---------- 各塊榜：圖、格子、發哪幾座、交狀加誰的人緣／聲望 ---------- */
const YX_R = { xs: ['guyao', 'tomb', 'jiku', 'rift'], bs: ['bsxd', 'bsxz'], ds: ['dsxsd', 'dsxsf'], ns: ['nsatz', 'nsald', 'nsbwb', 'nsbcu'], kl: ['klxd', 'klxnest'], hw: ['hwxt', 'hwxw'] };
const YX_XS = [].concat(YX_R.xs, YX_R.bs, YX_R.ds, YX_R.ns, YX_R.kl);   // 西山跟北、南、東、崑崙、海內都相鄰（farprice.js FAR.ADJ；海內沒有地城）
const YX_B = {
  yx_hy: { m: 'wild', q: 'huiyao', n: '灰窯鎮衙的委託榜', duns: YX_XS, town: 'huiyao' },
  yx_dy: { m: 'guandao', q: 'duyin', n: '渡陰關的募兵榜', duns: YX_XS, town: 'duyin' },
  yx_zx: { m: 'zhenxi', x: 85, y: 37, n: '鎮西城東門裡的遠行榜', duns: YX_XS, town: 'zhenxi' },
  yx_zb: { m: 'zhenbei', x: 34, y: 32, n: '鎮北城西門裡的遠行榜', duns: YX_R.bs.concat(YX_R.xs), town: 'zhenbei' },
  yx_zd: { m: 'zhendong', x: 44, y: 38, n: '鎮東城西門裡的遠行榜', duns: YX_R.ds.concat(YX_R.xs), town: 'zhendong' },
  yx_zn: { m: 'zhennan', x: 82, y: 30, n: '鎮南城東門裡的遠行榜', duns: YX_R.ns.concat(YX_R.xs), town: 'zhennan' },
  yx_qq: { m: 'qingqiu', x: 51, y: 21, n: '青丘鎮北口的遠行榜', duns: YX_R.ns, fac: 'huli' },
  yx_kl: { m: 'kunlun', x: 76, y: 27, n: '破曉最前線的遠行榜', duns: YX_R.kl.concat(YX_R.xs), fac: 'dawn' },
  yx_hs: { m: 'heishui', x: 38, y: 35, n: '黑水渡西口的遠行榜', duns: YX_R.hw.concat(YX_R.xs), fac: 'hst' },
  yx_qg: { m: 'qigong', x: 95, y: 38, n: '奇肱碼頭的遠行榜', duns: YX_R.hw, fac: 'qianji' }
};
const YX_QB = { huiyao: 'yx_hy', duyin: 'yx_dy' };   // 現成的兩塊委託榜
// 地上的榜：蓋圖時擺上去（不改地圖檔）
for (const bid in YX_B) { const B = YX_B[bid]; if (B.x == null || !MAPS[B.m]) continue;
  const B0 = MAPS[B.m].build; MAPS[B.m].build = function () { const r = B0.apply(this, arguments); OB[K(B.x, B.y)] = O.YX_BOARD; return r; }; }
// 有進門條件的地城：條件沒到就不發（榜上沒有可發的時候說要什麼）
const YX_GATE = {
  klxd: [() => klxGateOk(), `破曉聲望 ${KLX.gateRep} 或鴉衛的腰牌`],
  bsxz: [() => !!bsxS().rift.open, '寒淵的大母點頭開封（過了冰試，或北海冰部聲望 15）'],
  hwxt: [() => !!(hwxS().key || repOf('tiangong') >= HWX_TC.enterRep), `千機閣主點頭，或天工盟聲望 ${HWX_TC.enterRep}`]
};
const yxGateOk = (id) => { const g = YX_GATE[id]; if (!g) return true; try { return !!g[0](); } catch (err) { return false; } };

/* ---------- 由來（每座兩種說法）與「尋」的東西 ---------- */
const YX_TALE = {
  guyao: { by: ['灰窯的窯工頭託的：老窯底下的東西又多起來，窯工不敢靠近取土。', '窯神廟的廟祝託的：每年祭窯以前，總要有人下去看一眼。'], it: ['tag', '窯工的記路牌', '窯工下窯取土時插的木牌，刻著哪條道走過。上一班人退出來時落下的。'] },
  tomb: { by: ['發丘門的老把頭託的：他腿腳不行了，想知道古塚裡現在是什麼樣子。', '腐骨沼的採藥人託的：瘴氣一年比一年重，想找人下去看看。'], it: ['pack', '探墓隊的行囊', '上一隊探墓的人退出來時丟下的行囊，裡頭是他們用炭筆畫的墓道圖。'] },
  jiku: { by: ['破曉的哨官託的：祭窟裡的香火沒斷過，營裡要知道底下的情形。', '沼邊的漁戶託的：夜裡聽得到窟裡在打鼓，想找人下去弄個明白。'], it: ['token', '哨官的銅哨', '上一隊哨兵退回來時落下的銅哨，哨身刻著營號。'] },
  rift: { by: ['渡陰關的守將託的：紅霧潮一次比一次近，關上要知道裂口底下怎麼了。', '南荒拾骨的老人託的：他要知道裂口底下的路還通不通。'], it: ['tag', '記霧的木牌', '上一隊一路插下的木牌，寫著哪裡霧淡、哪裡走不得。退上來時忘了拔。'] },
  bsxd: { by: ['鎮北城的鐵匠託的：凍兵道裡的舊甲片是好鐵，他想知道還剩多少。', '冰牆上的玄武哨兵託的：牆腳的裂隙夜裡往外吹冷風，要人下去看看。'], it: ['pack', '巡牆隊的行囊', '上一隊巡牆的人退出來得急，把行囊留在冰裡，裡頭有他們畫的道圖。'] },
  bsxz: { by: ['寒淵冰部的祀者託的：她不贊成人下去，可是大母要知道裂口底下的動靜。', '鎮北的糧商託的：子鼠一出來就啃糧倉，他寧可花錢請人下去。'], it: ['token', '冰部的骨鈴', '冰部人下裂口時繫在腰上的骨鈴，退回來時繩子斷了。'] },
  dsxsd: { by: ['十二祀社的老社友託的：神道裡的神像坐得穩不穩，要有人下去看。', '廢廟群的掃廟人託的：石板底下的香灰味越來越重，他想知道底下怎麼了。'], it: ['tag', '祀社的供籤', '祀社上一回下去記供品的竹籤，落在半路。'] },
  dsxsf: { by: ['無皋村的漁婦託的：水府漲水那幾天，村裡的網一張張被拖走。', '鎮東的屯田兵託的：海邊的岩縫通著屯田的水渠，水裡有東西。'], it: ['pack', '屯田兵的油布包', '上一隊屯田兵涉水進去，退出來時漂走了一個油布包。'] },
  nsatz: { by: ['青丘守石的老嫗託的：塚裡的狐火亮了好幾夜，她想知道塚主醒了沒有。', '狐市的掌櫃託的：狐塚裡的東西在市上很搶手，他想知道裡頭還剩多少。'], it: ['token', '狐市的木狐牌', '狐市的人進塚認路用的木狐牌，被幻門繞昏了頭，落在房裡。'] },
  nsald: { by: ['炎州赤銅礦場的礦工頭託的：礦道往下那段，岩漿一次漲得比一次高。', '炎州的司火託的：她要知道地火還旺不旺。'], it: ['pack', '礦工的工具袋', '上一班礦工撤出來時，來不及背的工具袋。'] },
  nsbwb: { by: ['招搖船行的何老大託的：沉船裡還有船主的東西，要人趁退潮下去。', '招搖港的漁人託的：旋龜一鬧，近海的魚都跑了。'], it: ['tag', '船行的舊船牌', '船行上一隊下去，潮水回來得急，把記艙位的船牌留在艙裡。'] },
  nsbcu: { by: ['鎮南城的市令託的：私銅一直流出城外，地道到底挖到哪裡了。', '火器監的小吏託的：地道裡的火藥桶，要有人去點個數。'], it: ['token', '巡城兵的腰牌', '巡城的上一隊摸進地道，撤出來時腰牌掉在裡頭。'] },
  klxd: { by: ['破曉最前線的軍需官託的：營裡要知道下都的紅霧推到第幾層了。', '霧客營的老霧客託的：他走不動了，想知道下都裡的清明台還在不在。'], it: ['token', '霧客的銅鈴', '上一隊霧客進下都，霧太重退了出來，掛在杖頭的銅鈴丟在裡面。'] },
  klxnest: { by: ['三危的牧羊人託的：鴟一俯衝，坡上的羊就散了。', '崑崙的翎羽商託的：鴟王的翎在海外換得到好價錢。'], it: ['pack', '牧人的皮囊', '上一回爬上去的牧人被風颳下繩梯，皮囊留在平台上。'] },
  hwxt: { by: ['千機總閣的匠人託的：塔裡的機關這一旬換過，要人上去試一試。', '奇肱的零件商託的：試過塔的人說的話，比什麼招牌都好使。'] },
  hwxw: { by: ['三身國工坊的老鍾託的：井底的動靜又大了，他想知道下面怎麼了。', '三身國的拾荒人託的：井裡的舊部件拿上來還能用。'], it: ['tag', '工坊的舊號牌', '上一隊下井撿料的工人退上來時，掛在腰上的號牌掉在井裡。'] }
};
const YX_IC = { tag: ITEMS.dogtag ? ITEMS.dogtag.ic : 'a_bone', pack: 'bag', token: 'a_bone' };
for (const id in YX_TALE) { const t = YX_TALE[id].it; if (t) ITEMS['yx_x_' + id] = { n: t[1], t: 'quest', v: 0, w: 0, ic: YX_IC[t[0]], desc: t[2] + '交到遠行榜。' }; }
// 不發「尋」：試煉塔每層是機關題，多擺一樣東西會擋住推銅塊、踩地磚的路
const yxXunOk = (id) => !!ITEMS['yx_x_' + id] && id !== 'hwxt';
// 取的候選：只有那裡才有、賣得掉的（委託用的東西、殘卷不算）
const yxQuIds = (id) => TP_DUN[id].only.filter(i => ITEMS[i] && ITEMS[i].t !== 'quest' && ITEMS[i].t !== 'scroll' && (ITEMS[i].v || 0) > 0);

/* ---------- 每天的牌子 ---------- */
const yxDay = () => (S ? Math.floor((S.t - 360) / 1440) + 1 : 0);   // 清晨 06:00 換牌（跟差事牌一樣）
function yxS() {
  const X = S.yx || (S.yx = {}); for (const k of ['of', 'took', 'seen']) if (!X[k]) X[k] = {}; if (!X.n) X.n = 0;
  if (X.d !== yxDay()) { X.d = yxDay(); X.of = {}; X.took = {}; }
  return X;
}
// 來回路程（小時）：同一張圖算 2 小時（kitbag.js KB.mapH）
function yxHours(m, id) { const D = TP_DUN[id]; if (D.map === m) return KB.mapH; const r = wmRoute(m, D.map); return r ? r.hours * 2 : null; }
const yxPay = (risk, hrs, kind, N, it, need) => Math.round((YX.base[risk] + YX.perH * hrs) * (YX.kind[kind] + (kind === 'tan' ? YX.tanF * Math.max(0, N - 2) : 0))) + (kind === 'qu' ? (ITEMS[it].v || 0) * need : 0);
// 一座地城這一天可以發哪幾種
function yxKinds(id) {
  const D = TP_DUN[id], a = [];
  if (D.bossAt >= 2) a.push('tan');
  if (!D.boss()) a.push('qing');
  if (yxQuIds(id).length) a.push('qu');
  if (yxXunOk(id)) a.push('xun');
  return a;
}
// 這塊榜今天能發的地城（進得去、有路、有種類可發）
const yxPool = (bid) => YX_B[bid].duns.filter(id => TP_DUN[id] && TP_DUN[id].at && yxGateOk(id) && yxHours(YX_B[bid].m, id) && yxKinds(id).length);
const yxNear = (m, id) => 1 / (1 + yxHours(m, id) / 12);   // 近的地城比較常上榜（來回 12 小時的是隔壁的一半）
function yxOffers(bid) {
  const X = yxS(); if (X.of[bid]) return X.of[bid];
  const B = YX_B[bid], pool = yxPool(bid), out = [];
  while (out.length < YX.per && pool.length) {
    let u = rnd() * pool.reduce((a, d) => a + yxNear(B.m, d), 0), i = 0; while (i < pool.length - 1 && (u -= yxNear(B.m, pool[i])) >= 0) i++;
    const id = pool.splice(i, 1)[0], D = TP_DUN[id], kind = pick(yxKinds(id)), hrs = yxHours(B.m, id), risk = clamp(tpRisk(id) | 0, 0, 2);
    const o = { k: bid + ':' + X.d + ':' + out.length, dun: id, kind, hrs, risk, why: Math.floor(rnd() * 2), days: Math.ceil(hrs / 24) + YX.slack, need: 1 };
    if (kind === 'tan' || kind === 'xun') o.N = kind === 'tan' ? 2 + Math.floor(rnd() * (D.bossAt - 1)) : 1 + Math.floor(rnd() * D.bossAt);
    if (kind === 'qu') { o.it = pick(yxQuIds(id)); o.need = (ITEMS[o.it].v || 0) >= YX.quBig ? 1 : 2; }
    if (kind === 'xun') o.it = 'yx_x_' + id;
    o.pay = yxPay(risk, hrs, kind, o.N, o.it, o.need);
    out.push(o);
  }
  return (X.of[bid] = out);
}
const yxOpen = (bid) => yxOffers(bid).filter(o => !(yxS().took[bid] || []).includes(o.k));
const yxAll = () => (S && S.quests ? S.quests.filter(q => q.yx && q.status === 'active') : []);
const yxNew = (bid) => yxOpen(bid).length > 0 && yxS().seen[bid] !== yxS().d;

/* ---------- 一張狀的字 ---------- */
const yxDN = (id) => TP_DUN[id].n;
const yxMapN = (id) => (MAPS[TP_DUN[id].map] ? MAPS[TP_DUN[id].map].name : '');
function yxTitle(o) {
  const n = yxDN(o.dun);
  return o.kind === 'tan' ? `探${n}第 ${o.N} 層` : o.kind === 'qing' ? `清${n}` : o.kind === 'qu' ? `取${ITEMS[o.it].n} ×${o.need}` : `尋${ITEMS[o.it].n}`;
}
const yxLord = (id) => { const l = TP_DUN[id].lords[0]; return FOE[l] ? FOE[l].name : '首領'; };
function yxGoal(o) {
  if (o.kind === 'tan') return `走到${yxDN(o.dun)}第 ${o.N} 層，到了就算數。`;
  if (o.kind === 'qing') return `這一輪的${yxLord(o.dun)}又起來了：打倒它（或讓它安靜下來），算數。`;
  if (o.kind === 'qu') return `帶回 ${o.need} 份${ITEMS[o.it].n}（只有${yxDN(o.dun)}才有）。交狀時收走。`;
  return `上一隊退回來時，把${ITEMS[o.it].n}落在第 ${o.N} 層的一間房裡。撿回來就算數。`;
}
const yxWhy = (o) => YX_TALE[o.dun].by[o.why % YX_TALE[o.dun].by.length];
const yxIcon = (o) => (o.kind === 'tan' ? itemIconURL('lantern') : o.kind === 'qing' ? icoURL('ui_quest') : itemIconURL(o.it));
const yxRisk = (id) => { const r = clamp(tpRisk(id) | 0, 0, 2); return `<b style="color:${YX_RC[r]}">${TP_RISK_N[r]}</b>`; };
const yxRepN = (bid) => { const B = YX_B[bid]; return B.town ? `${townName(B.town)}人緣` : `${fqName(B.fac)}聲望`; };
const yxBoardOf = (q) => YX_B[q.bd] || YX_B.yx_hy;
const yxO = (q) => ({ kind: q.yx, dun: q.dun, N: q.N, it: q.it, need: q.need, why: q.why, hrs: q.hrs, pay: q.reward });   // 接了的狀讀成榜上那張的樣子

/* ---------- 接、辦成、交、放棄、過期 ---------- */
function yxWhyNot(bid, o) {
  if (yxAll().length >= YX.max) return `手上已經有 ${YX.max} 張遠行狀`;
  if (o.kind === 'qing' && TP_DUN[o.dun].boss()) return '這一輪的首領已經倒了，等換輪';
  if (!boardOpen()) return `榜 ${hhmm(Q_HOURS[0])} 才開`;
  return '';
}
function yxTake(bid, k) {
  const o = yxOpen(bid).find(x => x.k === k); if (!o) return '';
  const why = yxWhyNot(bid, o); if (why) { log(why + '。', 'bad'); return why; }
  const q = { id: 'yx' + (++S.uid), town: 'yx', kind: 'yx', yx: o.kind, dun: o.dun, N: o.N, it: o.it, need: o.need, prog: 0, status: 'active', taken: day(), due: day() + o.days,
    reward: o.pay, fm: 1, bd: bid, hrs: o.hrs, why: o.why, title: yxTitle(o), where: `${yxMapN(o.dun)}・${yxDN(o.dun)}` };
  S.quests.push(q); (yxS().took[bid] = yxS().took[bid] || []).push(k);
  trkX()['q' + q.id] = 1; TRK_V++;   // 接了就勾著追蹤：指路指到洞口
  log(`接下遠行狀：${q.title}（第 ${q.due} 日前，來回約 ${o.hrs} 小時）。行囊單照這張狀算。`, 'good');
  UI.refresh(); return '';
}
function yxDone(q, line) { if (q.ok) return; q.ok = 1; q.prog = q.need; log(line || `遠行狀「${q.title}」辦成了，回任何一塊遠行榜交。`, 'good'); UI.float(P.x, P.y, '辦成了', '#8fd07f'); }
const yxReady = (q) => (q.yx === 'qu' ? countItem(q.it) >= q.need : !!q.ok);
const yxGive = (q) => { if (q.yx === 'xun' && countItem(q.it)) takeItems(q.it, countItem(q.it)); };   // 尋的東西：交了、撕了都收走
function yxClaim(q, bid) {
  if (!q || q.status !== 'active' || !yxReady(q)) return '';
  if (!boardOpen()) { log(`榜 ${hhmm(Q_HOURS[0])} 才開，等開了再交。`, 'bad'); return 'shut'; }
  if (q.yx === 'qu') takeItems(q.it, q.need);
  yxGive(q);
  q.status = 'claimed'; P.gold += q.reward; S.stats.bounties = (S.stats.bounties || 0) + 1; gainProf('yi', 4);
  S.quests.splice(S.quests.indexOf(q), 1);
  log(`交了遠行狀「${q.title}」，得銀 ${q.reward} 兩。`, 'good');
  const B = YX_B[bid] || yxBoardOf(q);
  if (B.town) favorAdd(YX.rep, '交遠行狀', B.town); else fqRepAdd(B.fac, YX.rep, '交遠行狀');
  if (!yxS().n) log('貼榜的人在你的名字旁畫了一道：「頭一趟就回得來，下回的路遠一點也敢給你。」', 'npc');   // 第一次交：多一句話，不多給錢
  yxS().n++;
  UI.refresh(); return '';
}
function yxDrop(q) {
  if (!q || q.status !== 'active') return;
  yxGive(q); S.quests.splice(S.quests.indexOf(q), 1);
  log(`你撕下了遠行狀「${q.title}」。`, 'bad'); UI.refresh();
}
// 每天：過了期限照委託的規矩撕掉（不另罰）
function yxDaily() { if (!S || !S.quests) return; yxS(); for (const q of yxAll()) if (day() > q.due) { yxGive(q); S.quests.splice(S.quests.indexOf(q), 1); log(`遠行狀「${q.title}」逾期，已被撕榜。`, 'bad'); } }
{ const D0 = dawn; dawn = function () { D0(); if (S && !S.over) yxDaily(); }; }
// 辦成了沒：全讀 TP_DUN（f()、boss()）與背包
function yxTick() {
  for (const q of yxAll()) {
    const D = TP_DUN[q.dun]; if (!D) continue;
    if (q.yx === 'qu') { q.prog = Math.min(q.need, countItem(q.it)); if (q.prog >= q.need && !q.ok) yxDone(q); else if (q.prog < q.need) q.ok = 0; continue; }
    if (q.ok) continue;
    if (q.yx === 'tan' && D.f() >= q.N) yxDone(q, `到了${D.n}第 ${D.f()} 層：遠行狀「${q.title}」辦成了，回任何一塊遠行榜交。`);
    else if (q.yx === 'qing' && D.boss()) yxDone(q);
    else if (q.yx === 'xun' && countItem(q.it) > 0) yxDone(q, `撿到了${ITEMS[q.it].n}：遠行狀「${q.title}」辦成了，帶回任何一塊遠行榜交。`);
  }
}

/* ---------- 尋：東西放在第 N 層的一間房裡（到了那一層才挑格子；地城換輪就換地方） ---------- */
const yxKey = (q) => { const D = TP_DUN[q.dun], m = D.maps[q.N - 1], M = MAPS[m]; let k = ''; try { k = M && M.key ? M.key() : ''; } catch (err) { k = ''; } return k + '|' + (D.reset ? tpCyc(D.reset) : 0); };
// 找路時能踩的格：走得通、不是陷阱機關（名字帶 TRAP、PIT、HOLE、PLATE、LAVA、SPIKE 的都繞開）、不是滑冰；塗山狐塚撞得開的真紙門可以過。
// 擺設（裂口的石拱、地上的羽毛）走得過去就算（2J：原本連擺設都繞，裂口第 4 層有時只走得到樓梯邊 25 格，東西擺不下去）
const yxPaper = (k) => O.NSA_PDOOR !== undefined && OB[k] === O.NSA_PDOOR;
let YX_HAZ = null;
const yxHaz = (o) => (YX_HAZ || (YX_HAZ = new Set(Object.keys(O).filter(n => /TRAP|PIT|HOLE|PLATE|LAVA|SPIKE/.test(n)).map(n => O[n])))).has(o);
const yxStep = (x, y) => inb(x, y) && (passable(x, y) || yxPaper(K(x, y))) && !yxHaz(OB[K(x, y)]) && !(typeof bsxSlick === 'function' && bsxSlick(K(x, y)));
// 從站的地方繞開陷阱、機關走得到、離得最遠的一格房間地板（四周八格都走得通、附近沒有滑冰）
function yxSpot() {
  const seen = new Int32Array(MW * MH).fill(-1), q = [K(P.x, P.y)]; seen[q[0]] = 0; let best = null, bestAny = null;
  const room = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!passable(x + dx, y + dy) || OB[K(x + dx, y + dy)]) return false; return true; };
  const slick = (x, y) => { if (typeof G === 'undefined' || G.BSX_SLICK === undefined) return false; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (inb(x + dx, y + dy) && GR[K(x + dx, y + dy)] === G.BSX_SLICK) return true; return false; };
  for (let h = 0; h < q.length; h++) {
    const c = q[h], x = c % MW, y = (c / MW) | 0;
    if (seen[c] >= 6 && !OB[c] && !entAt(x, y) && !slick(x, y)) { bestAny = c; if (room(x, y)) best = c; }
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (!yxStep(nx, ny)) continue; const k = K(nx, ny); if (seen[k] >= 0) continue; seen[k] = seen[c] + 1; q.push(k); }
  }
  const k = best != null ? best : bestAny; return k == null ? null : [k % MW, (k / MW) | 0];
}
function yxCaches() {
  const out = [];
  for (const q of yxAll()) {
    if (q.yx !== 'xun' || q.ok || countItem(q.it)) continue;
    const D = TP_DUN[q.dun], m = D.maps[q.N - 1]; if (m !== CUR_MAP) continue;
    const key = yxKey(q);
    if (!q.xa || q.xa.key !== key || q.xa.m !== m) { const p = yxSpot(); if (!p) continue; q.xa = { m, x: p[0], y: p[1], key }; }
    out.push([q.xa.x, q.xa.y, O.YX_CACHE, YX_CACHE_V[YX_TALE[q.dun].it[0]]]);
  }
  return out;
}
{ const fs0 = festSync; festSync = function () { fs0(); if (!S || !P || !OB) return; hwxObjs('yx', yxCaches()); }; }
const yxCacheAt = (x, y) => yxAll().find(q => q.xa && q.xa.m === CUR_MAP && q.xa.x === x && q.xa.y === y && !q.ok);
Object.assign(ODEF[O.YX_CACHE], {
  use(x, y) { const q = yxCacheAt(x, y); if (!q) return; addItem(q.it, 1); UI.refresh(); },   // 撿起來：yxTick 判辦成（下一次畫面更新，物件也跟著收掉）
  hint(k, x, y) { const q = yxCacheAt(x, y); return q ? { how: '撞上去', act: `撿${ITEMS[q.it].n}`, t: '', st: `遠行狀：${q.title}`, off: false } : null; }
});

/* ---------- 地上的榜：撞上去看；有沒看過的新狀插一面小旗 ---------- */
const yxBoardCell = (x, y) => Object.keys(YX_B).find(bid => YX_B[bid].m === CUR_MAP && YX_B[bid].x === x && YX_B[bid].y === y);
Object.assign(ODEF[O.YX_BOARD], {
  use(x, y) { const bid = yxBoardCell(x, y); if (bid) yxPanel(bid); },
  hint(k, x, y) {
    const bid = yxBoardCell(x, y); if (!bid) return null; const n = yxOpen(bid).length, r = yxAll().filter(yxReady).length;
    return { how: '撞上去', act: '看遠行狀', t: '', st: [boardOpen() ? '' : `${hhmm(Q_HOURS[0])} 開・現在只能看`, r ? `有 ${r} 張可交` : '', n ? `今天 ${n} 張可接${yxNew(bid) ? '（有新的）' : ''}` : '今天的接完了'].filter(Boolean).join('，'), off: false };
  }
});
function yxMark() { for (const bid in YX_B) { const B = YX_B[bid]; if (B.m === CUR_MAP && B.x != null && OB[K(B.x, B.y)] === O.YX_BOARD) OVAR[K(B.x, B.y)] = yxNew(bid) ? 1 : 0; } }

/* ---------- 接到現成的委託：右欄、追蹤、眼下、行囊單 ---------- */
{ const R0 = questReady; questReady = function (q) { return q && q.yx ? yxReady(q) : R0(q); }; }
{ const G0 = gdQuestGo; gdQuestGo = function (q) { return q && q.yx ? yxGo(q) : G0(q); }; }
// 指路：辦成了指這張圖上（沒有就接狀那塊）的遠行榜；還沒辦成指洞口；尋的人在那一層就指那樣東西
function yxGo(q) {
  const D = TP_DUN[q.dun];
  if (yxReady(q)) { const bid = Object.keys(YX_B).find(b => YX_B[b].m === mapId()) || q.bd, B = YX_B[bid];
    return B.q ? { b: Q_BOARD[B.q] } : { m: B.m, x: B.x, y: B.y, n: B.n }; }
  if (q.yx === 'xun' && q.xa && q.xa.m === mapId()) return { m: q.xa.m, x: q.xa.x, y: q.xa.y, n: ITEMS[q.it].n };
  return D.at ? { m: D.map, x: D.at[0], y: D.at[1], n: D.n + '的洞口' } : null;
}
// 追蹤的狀找不到時（沒勾、或勾的是別的），沒有別的追蹤委託就照手上第一張遠行狀算
kbDestAdd(() => { const L = yxAll().filter(x => !yxReady(x)), q = L.find(x => trkOn('q' + x.id)) || (!kbQuestDest() && L[0]); return q ? { id: q.dun, hours: q.hrs, n: yxDN(q.dun) } : null; });
{ const T0 = TIPS.qh; TIPS.qh = (id) => {
  const q = S.quests.find(x => String(x.id) === id); if (!q || !q.yx) return T0(id);
  return { t: q.title, rows: [['誰給的', yxBoardOf(q).n], ['去哪', q.where], ['做什麼', yxGoal(yxO(q))], ['險度', TP_RISK_N[clamp(tpRisk(q.dun) | 0, 0, 2)]], ['給什麼', `${q.reward} 兩`], ['期限', questDueText(q)]],
    fix: yxReady(q) ? '辦成了：回任何一塊遠行榜（灰窯、渡陰關的委託榜也收）交。' : '' };
}; }
{ const rh0 = refreshHUD; refreshHUD = function () { const r = rh0.apply(this, arguments); if (S && P && S.quests && !S.over) { yxTick(); yxMark(); } return r; }; }

/* ---------- 每個有榜的鎮備得了貨：照那塊榜會發的狀的行囊單，缺的讓現成的一家鋪子補賣（執行時加貨，不改地圖檔的貨表） ---------- */
// [鋪子, [[東西, 份數]…]]；價錢照別家現成的標價（沒人賣的裘衣照物品的價值）
const YX_SHOP = [
  ['hy_leather', [['qiu', 2]]], ['dy_market', [['qiu', 2]]], ['zx_market', [['qiu', 2], ['wood', 30], ['tinder', 16]]],
  ['zb_starshop', [['wood', 20], ['tinder', 8], ['antidote', 3], ['qiu', 2]]],
  ['zd_starshop', [['wood', 20], ['tinder', 8], ['qiu', 2]]], ['zd_yaoshop', [['antidote', 3]]],
  ['zn_s_star', [['wood', 30], ['tinder', 16], ['antidote', 3]]],
  ['qq2_inn', [['wood', 20], ['tinder', 8], ['pot_hp', 6], ['antidote', 3], ['wn_strip', 6]]],
  ['kl_quarter', [['wood', 20], ['tinder', 8], ['antidote', 3], ['qiu', 2]]],
  ['hs2_gear', [['wood', 20], ['tinder', 8]]],
  ['qg_parts', [['wood', 20], ['tinder', 8]]], ['qg_food', [['pot_hp', 6], ['wn_strip', 6]]]
];
const yxPrice = (id) => { for (const s in SHOPS) { const r = SHOPS[s].stock.find(x => x[0] === id); if (r) return r[2]; } return ITEMS[id] ? ITEMS[id].v || 1 : 1; };
// 已經在賣的，每天的份數不夠就補到這個數（2J：天星分號的火折子一天 4 個，過兩夜又要紮火把的狀買不齊；每層算 2 小時後，渡陰關、鎮南去裂口、崑崙墟的火把也買不齊）
for (const [sh, rows] of YX_SHOP) if (SHOPS[sh]) for (const [id, n] of rows) { if (!ITEMS[id]) continue; const r = SHOPS[sh].stock.find(x => x[0] === id); if (r) r[1] = Math.max(r[1], n); else SHOPS[sh].stock.push([id, n, yxPrice(id)]); }
// 舊存檔：今天的貨架還沒有，當場補上
let YX_SHOPPED = null;
{ const rh0 = refreshHUD; refreshHUD = function () {
  if (S && S.shops && YX_SHOPPED !== S) { YX_SHOPPED = S; for (const [sh, rows] of YX_SHOP) if (S.shops[sh]) for (const [id, n] of rows) if (!S.shops[sh].some(r => r.id === id)) S.shops[sh].push({ id, n }); }
  return rh0.apply(this, arguments);
}; }

/* ---------- 面板：一列一張、右邊細節（委託榜那一欄與遠行榜共用） ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.yxh { padding: 6px 8px 2px; font-size: 12px; color: #9fd8cf; border-top: 1px solid #2c3d45; margin-top: 4px; letter-spacing: 1px; }
.yxp .say { color: var(--paper); font: 14px var(--f-story); margin: 6px 0; }
.yxp .kbline { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.yxp .yxr { margin-right: 4px; font-weight: 700; font-size: 12px; }
.yxp .yxk { display: inline-block; min-width: 1.4em; padding: 0 4px; margin-right: 4px; background: #2f6a66; color: #f2f2f2; text-align: center; font-size: 12px; }
</style>`);
// 列：手上的（辦成了的排前面）＋這塊榜今天還沒接的
const yxRows = (bid) => yxAll().slice().sort((a, b) => yxReady(b) - yxReady(a)).map(q => ({ q })).concat(yxOpen(bid).map(o => ({ o })));
const yxRK = (x) => (x.q ? x.q.id : x.o.k);
function yxRowHTML(x, sel) {
  const c = x.q || x.o, st = x.q ? (yxReady(x.q) ? '<span class="eq">可交</span>' : '<span class="qa">已接</span>') : '';
  return `<button class="it${sel ? ' sel' : ''}" type="button" data-act="yxsel" data-arg="${yxRK(x)}"><img src="${yxIcon(x.q ? yxO(c) : c)}" alt=""><span><i class="yxk">${YX_KN[x.q ? c.yx : c.kind]}</i>${yxRisk(c.dun).replace('<b ', '<b class="yxr" ')}${esc(x.q ? c.title : yxTitle(c))}${st}</span><span class="q">${x.q ? questDueText(x.q) : `${c.days} 天內`}</span><span class="p">${x.q ? c.reward : c.pay} 兩</span></button>`;
}
// 行囊單：照這張狀的目的地，身上夠的白、不夠的紅（kitbag.js 的格子）
function yxKbHTML(id, hrs) {
  const L = kbLeft();
  return `<div class="kbline">${kbNeed({ id, hours: hrs }).filter(r => !r.off).map(r => {
    const v = r.k === 'warm' ? (r.ok ? '夠' : '不夠') : r.k === 'food' || r.k === 'light' ? kbShort(r.k, r.k === 'food' ? L.food : r.have) : `${r.have}/${r.need}`;
    return `<span class="kbc${r.ok ? '' : ' short'}" data-g="${GTIP.push([null, `<b>${KB_N[r.k]}</b>\n${r.why}\n要 ${kbUnit(r.k, r.need)}，身上 ${kbUnit(r.k, r.have)}`]) - 1}"><img src="${itemIconURL(KB_IC[r.k])}" alt="${KB_N[r.k]}"><small>${v}</small></span>`; }).join('')}</div>`;
}
function yxDetHTML(bid, key) {
  const x = yxRows(bid).find(r => String(yxRK(r)) === String(key)); if (!x) return '<p class="note">選一張狀看內容。</p>';
  const q = x.q, o = q ? yxO(q) : x.o, D = TP_DUN[o.dun], acts = [];
  if (x.o) { const why = yxWhyNot(bid, o); acts.push(optHTML({ act: 'yxtake', label: '接下', extra: why || `${o.days} 天內辦成`, dis: !!why })); }
  if (q && yxReady(q)) acts.push(optHTML({ act: 'yxclaim', label: '交狀', extra: boardOpen() ? `得銀 ${q.reward} 兩・${yxRepN(bid)} +${YX.rep}` : `榜 ${hhmm(Q_HOURS[0])} 才開`, dis: !boardOpen() }));
  if (q) acts.push(optHTML({ act: 'yxdrop', label: '放棄', extra: '撕了不罰', cls: 'danger' }));
  const st = [['去哪', `${esc(D.n)}（${esc(yxMapN(o.dun))}）`], ['做什麼', `<i class="yxk">${YX_KN[o.kind]}</i>${hl(yxGoal(o))}`], ['來回路程', `約 ${o.hrs} 小時`], ['險度', yxRisk(o.dun)],
    ['酬勞', `${o.pay} 兩・${yxRepN(bid)} +${YX.rep}`], ['期限', q ? questDueText(q) + `（第 ${q.due} 日前）` : `${o.days} 天`]];
  if (q && q.yx === 'qu') st.push(['進度', `${Math.min(q.need, countItem(q.it))}／${q.need}`]);
  const env = [D.dark ? '暗' : '', D.cold ? '冷' : '', D.poison ? '有毒' : '', D.fog ? '有霧' : ''].filter(Boolean).join('、');
  return `<div class="dt-h"><img src="${yxIcon(o)}" alt=""><b>${esc(q ? q.title : yxTitle(o))}</b><small>遠行狀・${D.floors} 層${env ? '・' + env : ''}</small></div>
<p class="say">${esc(yxWhy(o))}</p><div class="stats qst">${st.map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')}</div>
<p class="note">行囊單（照這張狀算；白的夠、紅的不夠）：</p>${yxKbHTML(o.dun, o.hrs)}
<p class="note">辦成了回任何一塊遠行榜交（灰窯、渡陰關的委託榜也收）。過期撕榜，放棄不罰。</p>${acts.length ? `<div class="acts">${acts.join('')}</div>` : ''}`;
}
// 榜上沒狀可發時說為什麼
function yxEmpty(bid) {
  if (yxOffers(bid).length) return '今天的遠行狀接完了，明早換新的。';
  const lock = YX_B[bid].duns.filter(id => YX_GATE[id] && !yxGateOk(id)).map(id => `${yxDN(id)}要${YX_GATE[id][1]}`);
  return lock.length ? `這一帶的地城你還進不去：${lock.join('；')}。` : '這一帶的地城今天都沒有要託人辦的事，明早再來看。';
}
// 面板裡的三個動作（遠行榜、委託榜那一欄共用）
function yxOn(pn, bid) {
  pn.on.yxsel = function (k) { this.yx = k; };
  pn.on.yxtake = function () { const x = yxRows(bid).find(r => r.o && r.o.k === this.yx); if (x && !yxTake(bid, x.o.k)) this.yx = null; };
  pn.on.yxclaim = function () { const x = yxRows(bid).find(r => r.q && r.q.id === this.yx); if (x && !yxClaim(x.q, bid)) this.yx = null; };
  pn.on.yxdrop = function () { const x = yxRows(bid).find(r => r.q && r.q.id === this.yx); if (x) { yxDrop(x.q); this.yx = null; } };
}
function yxPanel(bid) {
  const B = YX_B[bid]; yxS().seen[bid] = yxS().d; yxDaily(); yxMark();
  const pn = { live: 1, yx: null,
    render() {
      const L = yxRows(bid), cur = L.find(r => String(yxRK(r)) === String(this.yx)) || L[0], k = cur ? yxRK(cur) : null;
      const rows = L.map(r => yxRowHTML(r, r === cur)).join('') || emptyHTML(yxEmpty(bid));
      const shut = boardOpen() ? '' : `<p class="note warn">${hhmm(Q_HOURS[0])}–${hhmm(Q_HOURS[1])} 開榜：現在可以看，接狀、交狀要等開了。</p>`;
      return { title: `遠行榜<small>${esc(B.n)}・每天清晨換、最多 ${YX.per} 張・同時接 ${YX.max} 張</small>`, cls: 'wide yxp',
        body: `${shut}<div class="qb"><div class="list">${rows}</div><div class="detail">${k ? yxDetHTML(bid, k) : '<p class="note">榜上空著。</p>'}</div></div>` };
    },
    key(code) { const L = yxRows(bid), n = code === 'ArrowDown' || code === 'KeyS' ? 1 : code === 'ArrowUp' || code === 'KeyW' ? -1 : 0; if (!n || !L.length) return false;
      const i = Math.max(0, L.findIndex(r => String(yxRK(r)) === String(this.yx))); this.yx = yxRK(L[clamp(i + n, 0, L.length - 1)]); renderPanel(); return true; },
    on: {} };
  yxOn(pn, bid); openPanel(pn);
}
// 灰窯、渡陰關的委託榜：清單下面多一欄「遠行」，選了遠行的那一張，右邊換成遠行狀的細節
{ const BP0 = boardPanel; boardPanel = function () {
  BP0.apply(this, arguments); const bid = YX_QB[hereTown()], pn = PANEL; if (!bid || !pn || pn.yxWrap) return;
  pn.yxWrap = 1; pn.yx = null; yxS().seen[bid] = yxS().d; yxDaily(); yxMark();
  const r0 = pn.render, s0 = pn.on.sel;
  pn.render = function () {
    const o = r0.call(this), L = yxRows(bid);
    const rows = `<div class="yxh">遠行・地城的委託（同時接 ${YX.max} 張）</div>` + (L.map(r => yxRowHTML(r, String(yxRK(r)) === String(this.yx))).join('') || emptyHTML(yxEmpty(bid)));
    if (this.yx != null) o.body = o.body.replace(/class="it sel/g, 'class="it');
    o.body = o.body.replace('</div><div class="detail">', rows + '</div><div class="detail">');
    if (this.yx != null) o.body = o.body.replace(/<div class="detail">[\s\S]*<\/div><\/div>$/, `<div class="detail">${yxDetHTML(bid, this.yx)}</div></div>`);
    o.cls = (o.cls || '') + ' yxp';
    return o;
  };
  pn.on.sel = function (id) { this.yx = null; return s0.call(this, id); };
  const k0 = pn.key; pn.key = function (c) { const r = k0.call(this, c); if (r) { this.yx = null; renderPanel(); } return r; };
  yxOn(pn, bid); renderPanel();
}; }
