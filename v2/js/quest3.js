'use strict';
/* V2-8Q 委託榜加深：委託人是鎮上真的人、三段式的連環委託、每塊榜的信譽（三級）、張數跟著市況走。
 * 字首 xqb（xq 有一半被 dsx_evt.js 的香期用掉了）。面板畫在 qboard.js，各區的表在 qregion.js QR。
 * 委託人：q.who（DEF 的代號）。榜上那張第一次看到時照行當挑（xqbWho），之後每次用到都再看一次人還在不在：
 *   死了、離開鎮子、職位空著就換同行的人；西山的職位換了人（npcs.js），代號不變、名字自動是新的人。交付在榜上辦，委託人不在也不會卡住。
 * 存檔（用到才建）S.xqb = { rep { 榜: 信譽分 }, ch { 榜: { i 第幾條, st 第幾段, side 選了哪邊, at 哪天起出下一段, who } }, th { 人: { n 名字, k 種類, end 連環的結尾那句, d } } }。
 * 委託多出來的欄：who 委託人、x 不算進張數（連環、高階）、hi 高階、ch 連環第幾條、st 第幾段、opt 二選一的兩邊、side 選了哪邊、rm 接下時的信譽倍率。 */
const XQB = {
  th: [5, 15], pay: [1, 1.05, 1.1],   // 信譽到幾分升第二、三級；各級的酬勞倍率
  claim: 1, last: 2, late: 3, drop: 2,   // 交一張、連環最後一段多加；逾期、放棄扣
  adj: [0, -2, 0, 1, 2],              // 市況 1–4：榜上多幾張
  hi: 1.3,                            // 高階單的酬勞倍率
  fin: { a: 1.6, b: 1.1 },            // 連環最後一段：甲邊銀兩多，乙邊好感與人緣多
  aff: 2, affEnd: 4, affB: 8, affCap: 40, favB: 2,   // 見面提起時加的好感：平常、連環甲邊、乙邊；最多加到幾；乙邊另加的人緣
  gap: 3, keep: 30                    // 一條連環走完隔幾天出下一條；幾天沒見面就不提了
};
const XQB_RN = ['新手', '可靠', '金牌'], XQB_RC = ['#b8b0a0', '#8fd07f', '#ffd84a'];
const XQB_DROP = `信譽 −${XQB.drop}。`;
const xqbS = () => S.xqb || (S.xqb = { rep: {}, ch: {}, th: {} });

/* ---------- 委託人 ---------- */
// k 獵物、h 藥材、f 吃的、m 材料、d 送貨、u 地城：由前往後挑，都不在就從這塊榜其他行當找
const XQB_WHO = {
  yx_hy: { k: ['np_pijiang', 'stall_meat'], h: ['np_baizhu', 'hy_apoth_dep'], f: ['np_liu', 'xbk_cha', 'stall_veg'], m: ['np_shigan', 'xbk_tao', 'hy_smith_dep'], d: ['np_qian', 'xbk_tao', 'hy_star_dep'], u: ['np_miner', 'np_yabo'] },
  yx_dy: { k: ['np_ding', 'dy_g1'], h: ['np_kushen'], f: ['np_ge', 'np_zhang', 'dy_v1'], m: ['np_yan', 'xbk_cang'], d: ['np_jia', 'xbk_cang', 'xbk_che'], u: ['np_han', 'np_ding'] },
  yx_zx: { k: ['xc_furk', 'zx_qm'], h: ['zx_herb', 'zx_medic'], f: ['xc_bingk', 'zx_innk', 'zx_v3'], m: ['zx_smith', 'xc_saltk'], d: ['zx_star', 'xc_saltk', 'zx_postm'], u: ['zx_clerk', 'zx_monk'] },
  yx_zb: { k: ['zb_captain', 'xc_qiuk'], h: ['zb_innkeep', 'xc_tangk'], f: ['xc_tangk', 'zb_innkeep'], m: ['zb_smith', 'xc_qiuk', 'xc_tank'], d: ['zb_star', 'xc_qiuk', 'xc_tank'], u: ['zb_dawnsgt', 'zb_captain'] },
  yx_zd: { k: ['zd_tunwei', 'zd_fisher'], h: ['zd_doctor'], f: ['zd_innkeep', 'zd_tea', 'xd_gan'], m: ['xd_zhi', 'xd_shu'], d: ['zd_star', 'xd_gan', 'xd_shu'], u: ['zd_dianji', 'zd_dawnsgt'] },
  yx_zn: { k: ['zn_farmer', 'zn_xiaowei'], h: ['xd_xiang', 'zn_farmw'], f: ['zn_innkeep', 'xd_guo', 'zn_v_tang'], m: ['xd_tong', 'zn_tong'], d: ['zn_star', 'zn_shiling', 'xd_tong'], u: ['zn_shiling', 'zn_huoqi'] },
  yx_qq: { k: ['qq2_farmer', 'qq2_fisher'], h: ['qq2_oldw', 'qq2_fwife'], f: ['qq2_inn', 'qq2_winer'], m: ['qq2_jader', 'qq2_lamp'], d: ['qq2_winer', 'qq2_pawner', 'qq2_inn'], u: ['qq2_scholar', 'qq2_oldw'] },
  yx_kl: { k: ['kl_capt', 'kl_tower'], h: ['kl_medic'], f: ['kl_cook'], m: ['kl_qm', 'kl_smith'], d: ['kl_clerk', 'kl_qm'], u: ['kl_qm', 'kl_clerk'] },
  yx_hs: { k: ['hs2_fw', 'hs2_porter'], h: ['hs2_herb'], f: ['hs2_fish', 'hs2_inn', 'hs2_wine'], m: ['hs2_gear'], d: ['hs2_star', 'hs2_inn'], u: ['hs2_inn', 'hs2_gear'] },
  yx_qg: { k: ['qg_boat', 'qg_cook'], h: ['qg_inn'], f: ['qg_cook', 'qg_inn'], m: ['qg_parts', 'qg_birdshop', 'qg_shuang'], d: ['qg_star', 'qg_parts'], u: ['qg_test', 'qg_scribe'] },
  yx_ss: { k: ['ss3_boat', 'ss3_inn'], h: ['ss3_herb'], f: ['ss3_inn'], m: ['ss3_limb', 'ss3_pawn'], d: ['ss3_acct', 'ss3_pawn'], u: ['ss3_old', 'ss3_acct'] }
};
// 這個人現在還在這塊榜的鎮上（那張圖沒去過就當他在）
function xqbHere(id, bid) {
  if (!DEF[id] || (SEAT[id] && !tyHeld(id))) return false;
  const m = QB_BOARD[bid].m, es = m === mapId() ? S.ents : ((S.maps || {})[m] || {}).ents;
  return !es || es.some(e => e.def === id && !e.dead && !e.gone && tyAdult(e));
}
function xqbWho(o, bid, cat) {
  if (o.who && xqbHere(o.who, bid)) return o.who;
  const W = XQB_WHO[bid], C = W[cat], i = strH(String(o.id || o.k)) % C.length;
  return (o.who = C.slice(i).concat(C.slice(0, i), Object.values(W).flat()).find(id => xqbHere(id, bid)) || null);
}
function xqbCat(q) {
  if (q.yx || q.dun) return 'u';
  if (q.kind === 'deliver') return 'd';
  if (q.kind !== 'collect') return 'k';
  const c = SHL_DATA.ITEM_CLASS[q.item];
  return ITEMS[q.item].t === 'food' || c === 'crop' ? 'f' : c === 'herb' ? 'h' : 'm';
}
// 哪些算榜上的委託：私人的、動態地點的、獸潮、勢力差事不算
const xqbBid = (q) => (q.giver || q.site || q.fq || q.kind === 'tide' ? null : qbBoardOfQ(q));
// o 是 quest.js 的委託、接了的地城委託，或榜上那張地城委託（還沒進 S.quests，bid 由外面給）
const xqbWhoOf = (o, bid) => { const b = o.status ? xqbBid(o) : bid; return b ? xqbWho(o, b, o.status ? xqbCat(o) : 'u') : null; };
function xqbWhoHTML(id) {
  const D = DEF[id], e = tyEnt(id);
  return `<small class="qbwho"${qbTip(esc(D.n), `${esc(D.role || '')}・這張是${esc(D.n)}託的`)}><img src="${e ? portraitURL(e) : bustURL(D.look)}" alt="">${esc(D.n)}</small>`;
}

/* ---------- 信譽 ---------- */
const xqbLv = (bid) => { const v = xqbS().rep[bid] || 0; return XQB.th.filter(t => v >= t).length; };
const xqbPayM = (bid) => XQB.pay[xqbLv(bid)];
function xqbRep(bid, n) {
  const R = xqbS().rep, a = xqbLv(bid); R[bid] = clamp((R[bid] || 0) + n, 0, 20); const b = xqbLv(bid);
  if (a !== b) log(`${QB_BOARD[bid].n}的委託榜把你記成「${XQB_RN[b]}」。`, b > a ? 'good' : 'bad');
}
function xqbLose(q, n) { const b = xqbBid(q); if (b) xqbRep(b, -n); }
function xqbRepHTML(bid) {
  const l = xqbLv(bid), v = xqbS().rep[bid] || 0, nx = XQB.th[l];
  return `<i class="qbrp" style="color:${XQB_RC[l]}"${qbTip('信譽・' + XQB_RN[l], `酬勞 ×${XQB.pay[l]}${l ? `・每天多 ${l} 張高階單` : ''}${nx ? `\n${XQB_RN[l + 1]}還差 ${nx - v} 分` : ''}\n交一張 +${XQB.claim}，逾期 −${XQB.late}，放棄 −${XQB.drop}`)}>${XQB_RN[l]}</i>`;
}
// 接下時定倍率（跟人緣的 q.fm 一樣）
{ const T0 = questTake; questTake = function (q) {
  const st = q.status, b = xqbBid(q), m = b ? xqbPayM(b) : 1, r = T0.apply(this, arguments);
  if (st === 'open' && q.status === 'active' && m > 1) q.rm = m;
  return r;
}; }
{ const R0 = questReward; questReward = function (q) {
  const b = q.status === 'open' && xqbBid(q); return Math.round(R0(q) * (b ? xqbPayM(b) : q.rm || 1));
}; }

/* ---------- 市況 ---------- */
// 沒有市集的鎮算平常（也不去問市況，免得替它建存檔欄位）
const xqbAdj = (town) => { const T = town && MAPS[xamMap(town)].town; return T && T.market ? XQB.adj[xaTier(town)] : 0; };

/* ---------- 連環委託 ---------- */
// 一步：c 收購、k 討伐 [種類, 東西或怪, 幾份, 哪張圖]；d 送貨 [種類, 哪塊榜]
// 一條：[名稱, 委託人, 第一段, 由來, 二選一的問題, 甲邊, 乙邊]；一邊：[按鈕, 第二段, 由來, 第三段, 由來, 做完見面說的那句]
const XQB_CH = {
  yx_hy: [
    ['補老窯', 'xbk_tao', ['c', 'ore_fe', 3, 'wild'], '陶坊的老窯裂了縫，先要鐵箍。', '火門要補：用好料，還是省著點？',
      ['用好料', ['c', 'bog_iron', 2, 'fuzhao'], '沼鐵耐燒，就是難挖。', ['d', 'yx_zx'], '頭一窯的大甕，鎮西訂走了。', '老窯補好了，一窯沒裂半只。鎮西又來訂了。'],
      ['省著用', ['c', 'ore_fe', 2, 'wild'], '粗鐵也行，省下的錢買米。', ['c', 'mush_stone', 3, 'wild'], '開窯那天請窯工喝菇湯。', '箍得醜，窯工倒都來喝湯了。這一窯燒得高興。']],
    ['新藥方', 'np_baizhu', ['c', 'leaf_qx', 3, 'wild'], '藥鋪試一帖退燒的新方子。', '藥引兩條路：重的，還是緩的？',
      ['下重藥', ['c', 'vine_du', 3, 'wild'], '毒藤以毒攻毒，藥性猛。', ['d', 'yx_dy'], '配好的藥，關上的兵要一批。', '關上的兵說見效快，又來要第二批。'],
      ['緩著來', ['c', 'mush_stone', 2, 'wild'], '石菇性子緩，老人受得住。', ['c', 'herb_zx', 3, 'wild'], '再配些止血草，分給窯工。', '這方子便宜，窯工家家抓得起。這才叫方子。']],
    ['做皮靴', 'np_pijiang', ['k', 'boar', 2, 'wild'], '山豬拱爛了鎮外的菜地。', '皮子有了：拿去賣，還是做給人？',
      ['拿去賣', ['c', 'hide', 2, 'wild'], '再湊兩張獸皮，成一批好賣。', ['d', 'yx_dy'], '皮靴送到關上，商隊等著。', '靴子賣了好價錢，我換了把新裁刀。'],
      ['做給人', ['c', 'ore_fe', 2, 'wild'], '打一盒鞋釘，給差役補靴子。', ['k', 'wolf', 2, 'wild'], '巡路的說狼也來了，趕一趕。', '差役都穿上新靴子，巡路也肯走遠一點了。']]],
  yx_dy: [
    ['修貨棧', 'xbk_cang', ['c', 'ore_fe', 3, 'wild'], '貨棧的門軸斷了，先要粗鐵。', '屋樑生蟲：先搶著出貨，還是熏樑？',
      ['先出貨', ['d', 'yx_zx'], '最值錢的那箱，先送走。', ['d', 'yx_hy'], '剩下的也別放，送去灰窯。', '兩箱都趕上了市，賺的錢夠換新樑。'],
      ['先熏樑', ['c', 'zhang_ai', 2, 'zhangze'], '瘴艾熏三天，蟲就不敢來。', ['c', 'herb_zx', 3, 'guandao'], '扛貨的熏紅了手，配點藥。', '樑保住了，扛貨的也都說我厚道。']],
    ['養瘦馬', 'xbk_che', ['k', 'boar', 2, 'wild'], '山豬糟蹋了草料，馬餓瘦了。', '馬沒胃口：買好料，還是採野草？',
      ['買好料', ['d', 'yx_zx'], '帶信去鎮西，訂一車好料。', ['k', 'wolf', 2, 'wild'], '料車在路上，狼要先趕走。', '馬都養出膘了，商隊肯多付兩成。'],
      ['採野草', ['c', 'mush_stone', 2, 'wild'], '石菇磨粉開胃，拌在草裡餵。', ['c', 'leaf_qx', 3, 'wild'], '再添點清心葉，慢慢養回來。', '那匹老馬肯吃了，車夫抱著牠脖子笑。']],
    ['打箭頭', 'np_yan', ['c', 'ore_fe', 3, 'wild'], '守關的箭頭不夠，先打一批。', '箭頭用哪種鐵：沼鐵，還是舊鐵？',
      ['用沼鐵', ['c', 'bog_iron', 2, 'fuzhao'], '沼鐵韌，射得穿獸皮。', ['k', 'redboar', 1, 'nanhuang'], '拿赤鬃異豬試一試新箭。', '新箭頭一箭一個洞，關上多撥了銀子。'],
      ['用舊鐵', ['c', 'ore_fe', 2, 'wild'], '摻一點粗鐵，重新回爐。', ['d', 'yx_hy'], '多打的一包，送灰窯的差役。', '灰窯的差役回了謝信，說下回換他們幫忙。']]],
  yx_zx: [
    ['新鹽路', 'xc_saltk', ['k', 'zz_toad', 2, 'xibei'], '瘴蟾佔了運鹽的水溝。', '鹽車走哪條：大路，還是澤邊？',
      ['走大路', ['d', 'yx_dy'], '大路穩，先送一包過關試試。', ['d', 'yx_hy'], '關上要了，灰窯也想要。', '兩頭都訂了長約，鹽棧一年不愁。'],
      ['走澤邊', ['k', 'zz_gu', 1, 'zhangze'], '澤邊近，蠱蟲得先清掉。', ['c', 'zhang_ai', 3, 'zhangze'], '給澤邊的人家帶點瘴艾。', '澤邊那幾戶，總算不用走半天來買鹽。']],
    ['厚大衣', 'xc_furk', ['c', 'hide', 2, 'wild'], '給守城的做大衣，先要皮子。', '裡子用哪種：厚皮，還是舊布？',
      ['用厚皮', ['k', 'redboar', 1, 'nanhuang'], '赤鬃異豬皮厚，就要這個。', ['d', 'yx_dy'], '頭一件送到關上，給人看樣。', '關上看了樣，一口氣訂了十件。'],
      ['用舊布', ['c', 'zhang_ai', 3, 'zhangze'], '舊布熏過瘴艾，就不生蟲。', ['c', 'vine_du', 2, 'zhangze'], '毒藤汁染個深色，耐髒。', '守城的人人有一件，夜裡不打哆嗦了。']],
    ['治瘴氣', 'zx_herb', ['c', 'zhang_ai', 3, 'zhangze'], '澤邊有人受了瘴，先熏屋子。', '藥引用哪樣：蟾酥，還是清心葉？',
      ['用蟾酥', ['k', 'zz_toad', 2, 'xibei'], '先打瘴蟾，蟾酥我自己取。', ['d', 'yx_hy'], '藥成了，灰窯藥鋪要一份。', '灰窯的藥鋪抄了方子，還付了謝銀。'],
      ['清心葉', ['c', 'leaf_qx', 3, 'nanhuang'], '清心葉溫和，小病也能喝。', ['c', 'herb_zx', 3, 'xibei'], '再煮一鍋，分給守城的。', '一鍋藥湯分了半條街，沒人再咳了。']]],
  yx_zb: [
    ['大湯鍋', 'xc_tangk', ['c', 'bsx_rong', 3, 'zhenbei'], '湯鋪想熬一鍋全城都有得喝。', '鍋裡下什麼：狼肉，還是山韭？',
      ['下狼肉', ['c', 'bsx_langrou', 1, 'danhu'], '狼肉一滾，整條街都香。', ['d', 'yx_zx'], '湯塊凍好了，鎮西有人要嚐。', '鎮西來信要湯塊，一次就是五十塊。'],
      ['下山韭', ['c', 'bsx_jiucai', 3, 'danhu'], '山韭便宜，誰都喝得起。', ['c', 'bsx_mei', 3, 'zhenbei'], '再煮壺寒莓水，給守夜的。', '守夜的換班都繞過來喝，鍋底天天見光。']],
    ['暖門簾', 'xc_qiuk', ['c', 'dh_pelt', 1, 'danhu'], '暖市的棉簾破了，拿皮子補。', '補好以後：縫新簾，還是縫手套？',
      ['縫新簾', ['k', 'dh_wolf', 1, 'danhu'], '還差一張，雪狼又下山了。', ['d', 'yx_dy'], '多縫的一幅，渡陰關有人買。', '渡陰關那幅賣得好，我又請了個縫工。'],
      ['縫手套', ['c', 'bsx_mei', 2, 'zhenbei'], '染成紅的，雪地裡好找。', ['k', 'zb_shanhui', 1, 'zhenbei'], '要送上牆頭，先趕走山揮。', '牆頭的兵人人紅手套，遠遠就看得見。']],
    ['冰上路', 'zb_star', ['k', 'hyn_yao', 1, 'hanyuan'], '狕守在冰上，商路斷了。', '路標用什麼：黑石，還是皮旗？',
      ['立黑石', ['c', 'hyn_stone', 1, 'hanyuan'], '黑石在雪裡最顯眼。', ['d', 'yx_zx'], '路通了，帶圖去鎮西招商。', '鎮西的商隊走了頭一趟，抽成到手了。'],
      ['掛皮旗', ['c', 'dh_pelt', 1, 'danhu'], '皮旗輕，牧戶自己就能補。', ['c', 'dh_lian', 2, 'danhu'], '牧戶有人凍傷，帶點雪蓮。', '牧戶說，旗子一飄，心裡就不慌。']]],
  yx_zd: [
    ['補經書', 'xd_shu', ['c', 'ds_bamboo', 3, 'miaoqun'], '舊經書散了頁，先做竹簽。', '封面用什麼：神木，還是桑皮紙？',
      ['用神木', ['c', 'fsg_twig', 2, 'fusang'], '神木落枝做匣，蟲不敢咬。', ['d', 'yx_hy'], '灰窯有人出高價，要這一匣。', '那匣書賣了大價錢，夠我收一屋子舊書。'],
      ['用桑紙', ['c', 'fsg_leaf', 5, 'fusang'], '拿桑葉去換桑皮紙，划算。', ['k', 'ds_cong', 2, 'miaoqun'], '書要放回廟裡，先趕走從從。', '書放回廟裡了，識字的天天有人去翻。']],
    ['辦茶會', 'zd_tea', ['c', 'zd_cha', 3, 'zhendong'], '茶棚要辦茶會，先備好茶。', '配茶的點心：肉乾，還是香蕈？',
      ['配肉乾', ['c', 'dsx_lingrou', 1, 'zhendong'], '軨軨肉切薄片，貴客愛吃。', ['d', 'yx_dy'], '剩下的茶，渡陰關有人訂。', '來的都是大客，茶錢收到手軟。'],
      ['配香蕈', ['c', 'dsx_xun', 2, 'miaoqun'], '香蕈燉軟，老人也咬得動。', ['c', 'herb_zx', 3, 'zhendong'], '有人燙了手，備點藥草。', '街坊坐了滿滿一棚，說明年還要辦。']],
    ['護稻田', 'zd_tunwei', ['k', 'zd_you', 1, 'zhendong'], '峳峳夜夜來踩稻子。', '田邊怎麼攔：竹柵，還是香草？',
      ['打竹柵', ['c', 'ds_bamboo', 4, 'miaoqun'], '箭竹打柵，一年不用換。', ['k', 'zd_ling', 1, 'zhendong'], '還剩一頭軨軨硬要闖。', '柵欄一立，收成多了兩成，營裡有賞。'],
      ['種香草', ['c', 'ds_herb', 4, 'miaoqun'], '香草味重，野獸不愛靠近。', ['c', 'zd_cha', 3, 'zhendong'], '田裡的人守夜，泡壺茶去。', '田邊一圈香草，路過的都說好聞。']]],
  yx_zn: [
    ['打銅鐘', 'xd_tong', ['c', 'yzu_ore', 3, 'yanzhou'], '夜市要一口報時的銅鐘。', '鐘面怎麼做：嵌魚石，還是素的？',
      ['嵌魚石', ['c', 'zn_fish', 3, 'zhennan'], '魚石一嵌，夜裡會發亮。', ['d', 'yx_hs'], '黑水渡的船行也想看樣。', '船行訂了三口，銅鋪忙到年底。'],
      ['做素的', ['c', 'yzu_sulfur', 2, 'yanzhou'], '用硫磺把鐘面熏黑就好。', ['k', 'zn_snake', 2, 'zhennan'], '掛鐘的竹架下有赤蛇。', '鐘一響，收攤的就知道回家吃飯。']],
    ['熬果醬', 'xd_guo', ['c', 'nsb_cane', 2, 'zhennan'], '熬果醬要糖，先來點甘蔗。', '醬裡加什麼：芭蕉，還是南薑？',
      ['加芭蕉', ['c', 'nsb_jiao', 2, 'zhaoyao'], '芭蕉香甜，擺在店裡好賣。', ['d', 'yx_qq'], '青丘的酒坊要拿來配酒。', '青丘說配桂酒剛好，一罈換一罐。'],
      ['加南薑', ['c', 'nsb_jiang', 3, 'zhaoyao'], '南薑暖胃，跑船的愛吃。', ['c', 'nsb_haicai', 2, 'zhaoyao'], '再拌點海菜，給船工下飯。', '船工出海都帶一罐，說吃了不暈。']],
    ['夜市燈', 'zn_shiling', ['k', 'zy_bees', 1, 'zhaoyao'], '做燈要蜂蠟，野蜂先趕開。', '燈罩怎麼做：要氣派，還是熱鬧？',
      ['要氣派', ['c', 'yzu_obsid', 1, 'yanzhou'], '火山玻璃磨薄，亮得貴氣。', ['d', 'yx_qq'], '青丘糊燈籠的要買一盞。', '那排燈一亮，外地客人多了一半。'],
      ['要熱鬧', ['c', 'nsa_huojiao', 2, 'yanzhou'], '火椒汁染紅紙，便宜又亮。', ['k', 'zn_snake', 2, 'zhennan'], '掛燈的小路有赤蛇。', '家家門口掛一盞，整條街都是紅的。']]],
  yx_qq: [
    ['釀新酒', 'qq2_winer', ['k', 'qq2_guan', 2, 'qingqiu'], '灌灌啄桂花，酒沒法釀。', '新酒加什麼：棪木果，還是白蒿？',
      ['加果子', ['c', 'qq2_fruit', 3, 'qingqiu'], '棪木果甜，客人最愛。', ['d', 'yx_zn'], '鎮南的客店訂了一罈。', '鎮南回信只有兩個字：再來。'],
      ['加白蒿', ['c', 'nsa_baigao', 3, 'qingqiu'], '白蒿酒祛濕，給老人家喝。', ['c', 'qq2_leaf', 3, 'qingqiu'], '拿紅葉封罈口，好看。', '守石的老人家喝了兩杯，說腿不疼了。']],
    ['做狐面', 'qq2_lamp', ['c', 'qq2_feather', 1, 'qingqiu'], '做狐面，先要灌灌羽鑲邊。', '面具給誰戴：外客，還是村裡人？',
      ['給外客', ['c', 'qq2_jade_raw', 2, 'qingqiu'], '眼角鑲水玉，外客捨得買。', ['d', 'yx_zx'], '鎮西的商號要一副當樣子。', '鎮西的商號一口氣訂了二十副。'],
      ['村裡人', ['c', 'qq2_leaf', 4, 'qingqiu'], '貼上紅葉，一人一副。', ['k', 'qq2_ape', 1, 'qingqiu'], '白猿偷了兩副，去討回來。', '月圓那晚，全村都戴著跳舞。']],
    ['顧溪口', 'qq2_fisher', ['k', 'qq2_ru', 1, 'qingqiu'], '赤鱬把溪口攪渾了。', '溪口怎麼顧：立水玉，還是種白蒿？',
      ['立水玉', ['c', 'qq2_jade_raw', 2, 'qingqiu'], '水玉一立，魚都游過來。', ['d', 'yx_zn'], '頭一批魚乾，鎮南的店要。', '網網都滿，我換了條新船。'],
      ['種白蒿', ['c', 'nsa_baigao', 3, 'qingqiu'], '白蒿固土，岸就不塌了。', ['c', 'qq2_fruit', 3, 'qingqiu'], '請幫忙的人吃果子。', '岸不塌了，洗衣的都說水清。']]],
  yx_kl: [
    ['驅霧香', 'kl_qm', ['c', 'kl_mistgem', 2, 'kunlun'], '營裡要試一種新的驅霧香。', '香要怎麼配：濃的，還是淡的？',
      ['配濃的', ['c', 'kl_jadebit', 2, 'kunlun'], '摻玉屑，一炷能燒半夜。', ['d', 'yx_dy'], '渡陰關的守軍也要一箱。', '渡陰關照價付了銀子，還想再要。'],
      ['配淡的', ['c', 'leaf_qx', 3, 'kunlun'], '摻清心葉，帳裡睡得著。', ['c', 'klx_shatang', 3, 'kunlun'], '順便給傷兵帶點沙棠果。', '昨晚整個營睡得真沉，連鼾聲都齊。']],
    ['換伙食', 'kl_cook', ['c', 'klx_shatang', 3, 'kunlun'], '天天啃乾糧，伙房想換口味。', '鍋裡下什麼：土螻肉，還是薲草？',
      ['土螻肉', ['k', 'kl_tulou', 1, 'kunlun'], '土螻肉多，一頭夠半個營。', ['d', 'yx_zx'], '剩的肉送鎮西，換幾袋鹽。', '一頭土螻吃三天，上頭還撥了賞銀。'],
      ['煮薲草', ['c', 'klx_pincao', 3, 'kunlun'], '薲草煮軟了，解乏。', ['c', 'leaf_qx', 3, 'kunlun'], '再燒一鍋清心葉茶。', '守夜的喝完茶，說像在家裡。']],
    ['通山道', 'kl_capt', ['k', 'kl_qinyuan', 1, 'kunlun'], '欽原守著山道，信使過不去。', '山道怎麼走：險坡，還是繞遠？',
      ['走險坡', ['k', 'kl_tulou', 1, 'kunlun'], '險坡近，土螻擋在中間。', ['d', 'yx_zx'], '路通了，頭一封軍書送出去。', '軍書早到了兩天，上頭記了你一筆。'],
      ['繞遠路', ['c', 'kl_mistgem', 2, 'kunlun'], '沿路埋霧晶，夜裡看得見。', ['c', 'klx_pincao', 3, 'kunlun'], '給走遠路的備點薲草。', '路是遠了，可是沒有一個信使摔著。']]],
  yx_hs: [
    ['撈沉錨', 'hs2_gear', ['k', 'hs2_leech', 1, 'heishui'], '沉錨上爬滿船蛭，撈不得。', '錨撈上來了：賣掉，還是修好？',
      ['賣掉它', ['d', 'yx_dy'], '渡陰關有人收舊鐵，先談價。', ['k', 'hs2_crab', 1, 'heishui'], '還有一只錨，被蟹群圍著。', '兩只錨賣的錢，夠我進半船貨。'],
      ['修好它', ['c', 'hs2_clam', 3, 'heishui'], '蚌殼燒成灰，拿來補縫。', ['c', 'hs2_inkfish', 1, 'heishui'], '墨汁刷一層，防鏽。', '錨掛在渡口，誰的船都能借。']],
    ['渡口粥', 'hs2_inn', ['c', 'hwx_caltrop', 3, 'heishui'], '船屋想給等船的人煮粥。', '粥裡加什麼：墨魚，還是蚌肉？',
      ['加墨魚', ['k', 'hs2_ling', 1, 'heishui'], '陵魚趕走了，墨鱗魚才來。', ['d', 'yx_zx'], '粥料包好，鎮西的客棧要。', '粥出了名，船屋天天客滿。'],
      ['加蚌肉', ['c', 'hs2_clam', 3, 'heishui'], '蚌肉鮮，又不花錢。', ['c', 'hwx_caltrop', 3, 'heishui'], '明天還煮，水菱再來一籃。', '等船的人手裡有碗熱的，也不吵了。']],
    ['魚市秤', 'hs2_fish', ['c', 'hs2_clam', 3, 'heishui'], '魚市的秤不準，拿蚌殼校。', '校好以後：做新秤，還是補舊秤？',
      ['做新秤', ['d', 'yx_zx'], '帶信去鎮西，訂一桿好秤。', ['k', 'hs2_crab', 1, 'heishui'], '秤到了，蟹群又夾斷了繩。', '新秤一掛，外地的大買家都來了。'],
      ['補舊秤', ['c', 'hs2_inkfish', 1, 'heishui'], '拿墨魚汁重新畫刻度。', ['k', 'hs2_leech', 1, 'heishui'], '秤台底下有船蛭，清一清。', '刻度清清楚楚，吵架的少了一半。']]],
  yx_qg: [
    ['機關鳥', 'qg_birdshop', ['c', 'qg_gear', 3, 'qigong'], '想做一隻飛得過海的機關鳥。', '翅膀用什麼：文玉，還是發條？',
      ['嵌文玉', ['c', 'qg_jade', 1, 'qigong'], '文玉又輕又亮，貴得有道理。', ['d', 'yx_ss'], '三身國的客人訂了這一隻。', '飛過海了！客人當場加了一倍價。'],
      ['上發條', ['c', 'qg_spring', 1, 'qigong'], '發條慢一點，可是穩。', ['k', 'qg_birds', 1, 'qigong'], '野機關鳥老追著牠啄。', '牠飛得慢，全鎮的人都看得見。']],
    ['海藻餅', 'qg_cook', ['c', 'hwx_kelp', 3, 'qigong'], '新口味的餅，先要海藻。', '餡裡包什麼：並封肉，還是鮮魚？',
      ['並封肉', ['k', 'qg_bing', 1, 'qigong'], '並封肉香，得先打倒牠。', ['d', 'yx_ss'], '三身國的客棧也想嚐。', '三身國的人說太鹹，卻訂了四十個。'],
      ['包鮮魚', ['k', 'qg_yi', 1, 'qigong'], '鮨魚趕開，淺灘才好抓魚。', ['c', 'hwx_kelp', 3, 'qigong'], '再來一籃，請拾貝人吃餅。', '拾貝的收工都來拿一個，說頂餓。']],
    ['修木人', 'qg_parts', ['k', 'qg_patrol', 1, 'qigong'], '有架巡林木人失控了。', '修好以後：巡林，還是推磨？',
      ['去巡林', ['c', 'qg_gear', 3, 'qigong'], '換一副新齒輪，走得快。', ['d', 'yx_ss'], '三身國想看看修法的圖。', '圖賣了好價錢，他們還想請我過去。'],
      ['去推磨', ['c', 'qg_spring', 1, 'qigong'], '上一根發條，慢慢轉就好。', ['c', 'hwx_kelp', 2, 'qigong'], '磨海藻粉試試，要一點料。', '它推得穩，老人家不用再推磨了。']]],
  yx_ss: [
    ['補石階', 'ss3_limb', ['c', 'ss3_stone', 3, 'sanshen'], '城門的石階磨滑了。', '石階怎麼補：全換新，還是墊平？',
      ['全換新', ['c', 'ss3_stone', 5, 'sanshen'], '整塊白石，一階一階換。', ['d', 'yx_qg'], '多的白石，奇肱的工坊要。', '奇肱說這石頭好，要長期買。'],
      ['墊一墊', ['c', 'bone_dust', 2, 'sanshen'], '骨粉和泥，填進縫裡。', ['k', 'ss3_gull', 1, 'sanshen'], '海鳥老來啄沒乾的泥。', '現在誰下階都不用扶牆了。']],
    ['熱藥浴', 'ss3_herb', ['c', 'hwx_bitter', 3, 'sanshen'], '藥局想配一帖更熱的藥浴。', '怎麼熱得久：加龜甲，還是熱石？',
      ['加龜甲', ['k', 'ss3_turtle', 1, 'sanshen'], '三足龜甲存熱，就是難打。', ['d', 'yx_qg'], '奇肱的客棧要買一批。', '奇肱的客棧包了一整個月的份。'],
      ['放熱石', ['c', 'ss3_stone', 2, 'sanshen'], '白石燒熱了，放進水裡。', ['c', 'hwx_bitter', 3, 'sanshen'], '浴場天天要，再採一籃。', '外村的老人也來泡，走時腰是直的。']],
    ['粥有味', 'ss3_inn', ['c', 'hwx_crab', 2, 'sanshen'], '客人嫌白粥沒味道。', '粥怎麼賣：賣貴的，還是照舊價？',
      ['賣貴的', ['k', 'ss3_crab', 2, 'sanshen'], '多抓些蟹，一碗放一隻。', ['d', 'yx_hs'], '黑水渡的船屋想學這碗粥。', '船屋付了錢學粥，我也多了個熟客。'],
      ['照舊價', ['c', 'hwx_crab', 1, 'sanshen'], '蟹肉少放點，味道有就好。', ['k', 'ss3_gull', 1, 'sanshen'], '海鳥老偷吃曬的蟹。', '同樣的價錢，碗底都舔乾淨了。']]]
};
function xqbStep(s, why, bid, d) {
  if (s[0] === 'd') { const r = wmRoute(QB_BOARD[bid].m, QB_BOARD[s[1]].m); return qrDlv(s[1], r.hours, why, d); }
  return (s[0] === 'c' ? qrCol : qrKill)([s[1], s[2], s[3], why], bid, d);
}
const xqbCh = (bid) => xqbS().ch[bid] || (xqbS().ch[bid] = { i: 0, st: 1, at: 0 });
// 今天榜上的那一段（還沒到日子、手上正做著就不貼）；在手上沒辦成被撕掉的，隔天同一段再貼
function xqbChain(bid, d) {
  const X = xqbCh(bid), C = XQB_CH[bid][X.i];
  if (d < X.at || S.quests.some(q => q.ch !== undefined && q.bd === bid && (q.status === 'active' || q.status === 'done'))) return [];
  const E = { a: C[5], b: C[6] }, mk = (side) => xqbStep(E[side][1], E[side][2], bid, d);
  let q;
  if (X.st === 1) q = xqbStep(C[2], C[3], bid, d);
  else if (X.st === 2) { const opt = { a: mk('a'), b: mk('b') }; q = Object.assign({}, opt.a, { opt, why: C[4] }); }
  else { q = xqbStep(E[X.side][3], E[X.side][4], bid, d); q.reward = Math.round(q.reward * XQB.fin[X.side]); q.side = X.side; }
  return [Object.assign(q, { x: 1, ch: X.i, st: X.st, who: X.who || C[1] })];
}
const xqbC = (q) => XQB_CH[q.bd][q.ch];
const xqbName = (q) => `${xqbC(q)[0]} ${q.st}／3`;
// 二選一：選了哪邊，這張就變成那邊的樣子再接
function xqbPick(q, side) {
  const o = q.opt[side], who = q.who; for (const k in q.opt.a) delete q[k];
  Object.assign(q, o, { side, who }); delete q.opt; questTake(q);
}
// 二選一那張的列：左右兩格對著比，底下兩顆按鈕對著左右
function xqbOptRow(q, bid) {
  const E = xqbC(q), side = {}, pay = {}, B = {}, open = boardOpen(), full = qbFullWhy(bid);
  for (const s of ['a', 'b']) {
    const as = (f) => Object.assign({ status: 'open', town: 'qb', bd: q.bd, fm: q.fm, prog: 0 }, f), T = E[s === 'a' ? 5 : 6];
    const o = as(q.opt[s]), n = T[0], p1 = questReward(o), p2 = Math.round(questReward(as(xqbStep(T[3], '', q.bd, 0))) * XQB.fin[s]), poor = o.deposit && P.gold < o.deposit;
    side[s] = [{ img: qIcon(o), n, t: qbQName(o), tip: o.why },
      { ic: 'pin', n: '去哪', t: o.kind === 'deliver' ? QB_BOARD[o.to].n : o.where, tip: `${o.hrs ? qbRoad(o.hrs, o.gm === QB_BOARD[bid].m, wb51Road(bid, o.hrs, o, o.gm)) + '。' : ''}${o.deposit ? `押金 ${o.deposit} 兩` : ''}` },
      { ic: 'pay', n: '酬勞', t: `共 ${p1 + p2} 兩`, rep: s === 'b' ? qbIco('heart') : '', tip: `這一段 ${p1} 兩，下一段約 ${p2} 兩。${s === 'b' ? `走到底好感多，${qbRepN(q.bd)}多 ${XQB.favB}。` : ''}` }];
    pay[s] = p1;
    B[s] = { label: n, act: s === 'a' ? 'take' : 'alt', dis: !!full || !open || !!poor, tip: full ? full + '。' : !open ? `${hhmm(Q_HOURS[0])} 開榜。` : poor ? `押金 ${o.deposit} 兩，銀兩不夠。` : `${o.why}選了就不能改。`, go: () => { xqbPick(q, s); } };
  }
  return { key: String(q.id), q, type: qbTypeOf(q), sub: '', ch: 1, who: xqbWhoOf(q, bid), ic: qIcon(q), name: xqbName(q), risk: Math.max(q.opt.a.risk | 0, q.opt.b.risk | 0), due: qbDue(questLeft(q)), pay: `${pay.a} 兩`, held: false, ready: false, why: q.why,
    cells: side.a.flatMap((c, i) => [c, side.b[i]]), kb: null, btn: B.a, btn2: B.b, drop: null };
}

/* ---------- 高階單：信譽第二級起每天多一張、第三級兩張 ---------- */
function xqbHi(bid, d) {
  const n = xqbLv(bid); if (!n) return [];
  const T = QR[bid].k.slice().sort((a, b) => qrScore(b[0]) * b[1] - qrScore(a[0]) * a[1]);
  return T.slice(0, Math.max(3, T.length >> 1)).sort(() => rnd() - .5).filter(e => qrLairs(e[2], e[0]).some(l => lairCap(l) > 0)).map(e => qrKill(e, bid, d)).filter(q => !qrBusy(bid, q)).slice(0, n)
    .map(q => Object.assign(q, { x: 1, hi: 1, reward: Math.round(q.reward * XQB.hi) }));
}
// 排在 qregion.js 前面：先貼連環與高階，平常的再避開同一種
QB_GEN.unshift((bid, d) => { const L = xqbChain(bid, d); return L.concat(xqbHi(bid, d).filter(q => !L.some(c => c.enemy && c.enemy === q.enemy))); });

/* ---------- 交了以後：信譽、市況、連環往下一段、委託人記著 ---------- */
function xqbDone(q) {
  const b = xqbBid(q); if (!b) return;
  const B = QB_BOARD[b], id = xqbWhoOf(q, b), th = { k: xqbCat(q), d: day() };
  if (q.town === 'qb' || q.town === 'yx') xamPush(B.town, XAM_QUEST);   // 灰窯、渡陰自己生成的由 market.js 推
  let n = XQB.claim;
  if (q.ch !== undefined) {
    const X = xqbCh(b);
    if (X.i === q.ch && X.st === q.st) {
      if (q.st < 3) { if (q.side) X.side = q.side; X.st++; X.at = day() + 1 + (rnd() < .5 ? 1 : 0); X.who = id; }
      else {
        n += XQB.last; th.end = xqbC(q)[q.side === 'a' ? 5 : 6][5]; th.side = q.side;
        if (q.side === 'b') { if (B.town) favorAdd(XQB.favB, '連環委託', B.town); else fqRepAdd(B.fac, XQB.favB, '連環委託'); }
        log(`「${xqbC(q)[0]}」走完了${id ? `，${DEF[id].n}有話跟你說` : ''}。`, 'good');
        xqbS().ch[b] = { i: (X.i + 1) % XQB_CH[b].length, st: 1, at: day() + XQB.gap };
      }
    }
  }
  xqbRep(b, n);
  const T = xqbS().th;
  if (id && !(T[id] && T[id].end && !th.end)) T[id] = Object.assign(th, { n: DEF[id].n });   // 連環的結尾還沒聽到，不被平常的蓋掉
}
{ const C0 = questClaim; questClaim = function (q) { const st = q.status, r = C0.apply(this, arguments); if (st !== 'claimed' && q.status === 'claimed') xqbDone(q); return r; }; }
{ const C0 = yxClaim; yxClaim = function (q) { const st = q && q.status, r = C0.apply(this, arguments); if (q && st !== 'claimed' && q.status === 'claimed') { xqbDone(q); UI.refresh(); } return r; }; }

/* ---------- 下次見面提一句，加一點好感 ---------- */
const XQB_SAY = {
  k: ['那東西沒再來了，多虧你。', '我去看過，是真的清乾淨了。', '夜裡總算睡得著了。', '你手腳真快，我還以為要等半個月。'],
  h: ['藥草我收到了，都是好的。', '你採得仔細，根都沒斷。', '這幾天來看病的，用的就是你那批。'],
  f: ['東西很新鮮，一下就用完了。', '客人都說好，是你帶回來的料好。', '下回還有缺，我再貼榜上。'],
  m: ['料子我看過了，成色不錯。', '省了我跑一趟，謝了。', '已經用上了，剛剛好。'],
  d: ['那頭回信說收到了，沒壓壞。', '包裹到了，封口都還在。', '交給你送，我放心。'],
  u: ['聽說你真的下去了？佩服。', '底下的事我聽說了，辛苦你。', '那種地方，回得來就好。']
};
// 記著的那一筆還算不算數：人換了、隔太久就不提
const xqbTh = (id) => { const t = S.xqb && S.xqb.th[id]; return t && DEF[id] && t.n === DEF[id].n && day() - t.d <= XQB.keep ? t : null; };
{ const I0 = interactPanel; interactPanel = function (e, line) {
  I0.apply(this, arguments);
  // 新手要教的那一段先講（照 deep.js）
  if (line || !HEAD || HEAD.e !== e || HEAD.kind !== 'ent' || e.k !== 'npc' || e.st === 's' || P.wanted || (typeof TEACH !== 'undefined' && Object.values(TEACH).some(T => T.say === HEAD.line))) return;
  const t = xqbTh(e.def); if (!t) return;
  delete S.xqb.th[e.def]; xqbMarks();
  const a = Math.round(e.aff || 0), n = Math.max(0, Math.min(t.end ? (t.side === 'b' ? XQB.affB : XQB.affEnd) : XQB.aff, XQB.affCap - a));
  e.aff = a + n; HEAD.line = t.end || pick(XQB_SAY[t.k]); headRender();
}; }

/* ---------- 頭上的記號：手上那張的委託人一張小榜文，有話要說的一顆黃點點 ---------- */
let XQB_MK = new Map();
function xqbMarks() {
  XQB_MK = new Map(); if (!S || !S.quests) return;
  for (const q of activeQuests()) { const w = xqbWhoOf(q); if (w) XQB_MK.set(w, 'q'); }
  if (S.xqb) for (const id in S.xqb.th) if (xqbTh(id)) XQB_MK.set(id, 't'); else delete S.xqb.th[id];
}
{ const H0 = refreshHUD; refreshHUD = function () { const r = H0.apply(this, arguments); if (S && P && !S.over) xqbMarks(); return r; }; }
const XQB_ART = {
  q: ['.oooooo.', 'opppppko', 'opaaapko', 'opppppko', 'opaappko', 'oprrppko', '.oooooo.'],
  t: ['.oooooo.', 'oyyyyyyo', 'oyoyoyyo', 'oyyyyyyo', '.ooyyoo.', '...oyo..', '....o...']
};
const XQB_PAL = { o: OUT, p: '#fdf0cc', k: '#d8b880', a: '#8a7a6a', r: '#e04444', y: '#ffe06a' }, XQB_SPR = {};
const xqbSpr = (k) => { if (!XQB_SPR[k]) { const [c, g] = mkc(8, 7); PX(g, XQB_ART[k], XQB_PAL, 0, 0); XQB_SPR[k] = c; } return XQB_SPR[k]; };
{ const A0 = actMarks; actMarks = function (e, sx, dy, now) {
  A0(e, sx, dy, now);
  const k = e.k === 'npc' && e.st !== 'h' && XQB_MK.get(e.def); if (!k) return;
  // 偏右上：正上方留給眼睛、起疑、心事那些記號
  vg.drawImage(xqbSpr(k), sx + 11, dy - 7 - (((now / 500) | 0) % 2));
}; }
// 右欄滑上去：多一行委託人
{ const T0 = TIPS.qh; TIPS.qh = (id) => { const r = T0(id), q = r && S.quests.find(x => String(x.id) === id), w = q && r.rows && xqbWhoOf(q); if (w) r.rows.push(['委託人', DEF[w].n]); return r; }; }
