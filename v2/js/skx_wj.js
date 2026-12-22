'use strict';
/* V2-WJ 行走六項的本事（SPEC-V2-SKILL 7.4、7.6）：腳力 jiao、負重 fuz、議價 yi、探聞 tan、說服 shuo、偷竊 tou。
 * 登記與效果都在這裡；效果一律包一層接在原本的函式外面（stepMins、wxPace、tickBody、passTime、actRing、buy、sell、tradePanel、talkOpts、
 *   interactPanel、meetOpts、lawChoose、rumorNew、spotted、confiscate、foeAct、attack、dodgeChance、hurtMult、combatBeat…），別的檔不動。
 * 名字一律 xz 開頭（xz＝行走；wj 這個前綴在 wildx.js 已經用掉了）。物件編號 1530–1539 這一件沒用到。
 * 存檔：P.xz = { acc 趕路省下的分鐘, gan 趕一程到幾點, ganCd, maps {圖: 進過幾次}, run 被追時走了幾步, coach 搭車趟數, job 粗活趟數,
 *   tale 聽書場數, qian 在錢四海那裡買賣的兩數, fence 銷過幾件贓, noShe {人: 1} 賒了不還、不再賒, ear { town, until } 耳目,
 *   met {人: 日} 見過的人, seas 這一季做過第一筆買賣沒, tao {店: { d, ok, id, side }} 討價, xie 背包卸了, ashT, stoneT }；讀檔補預設（xzFix 接在 skFix 後面）。
 * 測試鉤：window.XZ_ROLL（固定骰子 0–1）、window.XZ_FAKE（true／false：下一則傳聞是不是假的；ACT_FAST 下沒給就不放假的）。 */

const XZ = {
  FAKE_P: 0.08,          // 傳聞裡混進假的（餌）或過時的；只有富脈、異獸兩類，到了那一帶會說一聲（xzFakeTick）
  SHE: { n: 50, bao: 80, days: 10 },
  EAR: { fee: 20, days: 10 },
  TAO: 0.1, DA: 0.05, BAO: 0.1, KAI: 0.1,
  GAN: { mins: 30, cd: 60, fat: 8, spd: 1.3 }, JI: 1.1, JIN: 1 / 0.9,
  ZOU: 0.7, KUN: 0.2, DAN: 10, TOU_SHUN: 0.15, LIGHT: 0.7, LOCK: 0.5, SHUI: 0.3
};
const xzRoll = () => (window.XZ_ROLL !== undefined ? window.XZ_ROLL : rnd());
function xzFix() {
  const x = P.xz || (P.xz = {});
  for (const [k, v] of [['acc', 0], ['gan', 0], ['ganCd', 0], ['run', 0], ['coach', 0], ['job', 0], ['tale', 0], ['qian', 0], ['fence', 0], ['seas', ''], ['xie', 0], ['ashT', 0], ['stoneT', 0], ['ear', null]]) if (x[k] === undefined) x[k] = v;
  for (const k of ['maps', 'noShe', 'met', 'tao']) if (!x[k] || typeof x[k] !== 'object') x[k] = {};
  return x;
}
const xzS = () => (P && P.xz && P.xz.maps ? P.xz : xzFix());
{ const f0 = skFix; skFix = function () { f0(); xzFix(); }; }
// 好感（第幾顆心＝aff/20）、人在不在：別張圖上的人也找得到（ties.js tyEnt）
const xzEnt = (id) => (typeof tyEnt === 'function' ? tyEnt(id) : S.ents.find(e => e.def === id && !e.dead));
const xzAff = (id) => { const e = xzEnt(id); return e ? e.aff || 0 : 0; };
const xzHearts = (id, n) => (xzAff(id) >= n * 20 ? '' : `要好感 ${n}（現在 ${Math.floor(xzAff(id) / 20)}）`);
const xzClean = () => (P.wanted > 0 || (lawSt().case) ? '要沒有案底（現在還吃著官司）' : '');
// 你在哪個勢力聲望高（≥20）、對方是不是那邊的人：借勢 +15%
function xzFacOf(e) {
  if (!e) return null;
  if (e.k === 'npc') {
    const d = DEF[e.def] || {}, s = typeof tySeat === 'function' && tySeat(e.def), B = d.shop && SHL_DATA.BUILDINGS[d.shop];
    return (s && s.faction) || (B && B.faction) || d.faction || (d.job === 'soldier' ? 'dawn' : null);
  }
  return e.k === 'mon' && /patrol|soldier|px_/.test(e.mon) ? 'dawn' : null;
}
const xzJie = (e) => { if (!hasSk('shuo_jie')) return 0; const f = xzFacOf(e); return f && repOf(f) >= 20 ? 0.15 : 0; };
// 說服類的通用機率：說服熟練、口才、借勢
const xzTalkP = (a, e, extra) => clamp(a + profLv('shuo') * 0.006 + (attrVal('kou') - 10) * 0.04 + xzJie(e) + (extra || 0), 0.05, 0.92);

/* ======================================================================
 * 登記
 * ====================================================================== */
const XZ_LUCK = (kind, n, hint) => ({ kind, n, hint });
// ── 腳力 jiao ──
skHow('jiao', '用〈趕一程〉趕路');
skDef({ id: 'jiao_zou', prof: 'jiao', lv: 15, n: '走慣了', ic: 'sk_boot', d: '泥路、雪地、涉水、大風雨這些地方的腳程懲罰 −30%。' });
skDef({ id: 'jiao_gan', prof: 'jiao', lv: 20, kind: 'act', use: 'field', tgt: 'self', n: '趕一程', ic: 'sk_wind',
  d: '在技能列上按：半小時內腳程 +30%，時候到了疲累 +8。1 小時一次。', can: () => xzGanWhy(), run: () => xzGan() });
skDef({ id: 'jiao_jin', prof: 'jiao', lv: 35, n: '認近路', ic: 'sk_map', d: '進出過三次的圖，在野外趕路快一成（時間 ×0.9）。' });
skDef({ id: 'jiao_ji', prof: 'jiao', lv: 40, way: 'teach', n: '疾行', ic: 'sk_boot', d: '身上不沉重（負重七成半以下）時，腳程 +10%。',
  teach: [{ who: 'coach_yz', fee: 20, why: () => (xzS().coach >= 5 ? '' : `要搭過五趟乘黃車（${xzS().coach}／5）`) }] });
skDef({ id: 'jiao_tui', prof: 'jiao', lv: 50, n: '腿不軟', ic: 'sk_boot', d: '疲累到 80 以上也不掉腳程（原本 ×0.85），打鬥中的速度也一樣。' });
skDef({ id: 'jiao_shuai', prof: 'jiao', lv: 60, n: '甩得掉', ic: 'sk_track', d: '被野獸、敵人追著的時候，每走十步，追你的每一個都慢一步（行動條退 100）。' });
skDef({ id: 'jiao_h1', prof: 'jiao', lv: 60, hid: 1, way: 'luck', n: '日行百里', ic: 'sk_boot', d: '走路趕路時累積的疲累 −25%。',
  luck: XZ_LUCK('count', 5, '一天之內走過三張圖，這樣的日子要有五天') });
skDef({ id: 'jiao_h2', prof: 'jiao', lv: 45, hid: 1, way: 'luck', n: '雪線', ic: 'sk_snow', d: '雪地、積雪、暴風雪都不減腳程；暴風雪裡離了路也不會迷向。',
  luck: XZ_LUCK('event', 1, '暴風雪那天，靠兩條腿從一張圖走到另一張圖') });

// ── 負重 fuz ──
skHow('fuz', '挑鹽、搬貨、扛糧、搬煤這類粗活');
skDef({ id: 'fuz_xie', prof: 'fuz', lv: 15, kind: 'act', use: 'fight', tgt: 'self', cd: 99, fat: 0, hv: 70, n: '卸擔', ic: 'sk_pack',
  d: '打鬥中按：把背包往地上一扔（穿著的不算）。這一場閃避 +10%、疲累少累積兩成，身子也輕了；東西留在原地，打完得回頭撿。一場一次，後搖 70。',
  can: () => (xzS().xie ? '背包已經卸下了。' : xzDropList().length ? '' : '身上沒什麼好卸的。'), run: (ctx) => xzXie(ctx) });
skDef({ id: 'fuz_kun', prof: 'fuz', lv: 20, n: '捆得緊', ic: 'sk_pack', d: '柴、礦、皮毛這類粗貨重量 −20%。' });
skDef({ id: 'fuz_dan', prof: 'fuz', lv: 35, way: 'teach', n: '擔法', ic: 'sk_pack', d: '負重上限 +10 斤。',
  teach: [{ who: 'hs_old', fee: 10, why: () => (xzS().job >= 3 ? '' : `要先一起做過三趟粗活：扛包、搬貨、挑鹽（${xzS().job}／3）`) }] });
skDef({ id: 'fuz_kang', prof: 'fuz', lv: 40, n: '扛人', ic: 'sk_pack', d: '背著人（傷者、麻布袋）時腳程的懲罰減半。' });
skDef({ id: 'fuz_yao', prof: 'fuz', lv: 60, n: '腰馬', ic: 'sk_guard', d: '身上越重腳下越穩：挨重擊（蓄力後那一下）時傷害最多 −30%，負重過半就是滿的 −30%。' });
skDef({ id: 'fuz_h1', prof: 'fuz', lv: 60, hid: 1, way: 'luck', n: '千斤擔', ic: 'sk_pack', d: '超載（蹣跚）時疲累累積跟沉重一樣（×1.5，原本 ×2）；腳程照慢。',
  luck: XZ_LUCK('count', 2000, '超載著走滿兩千步') });
skDef({ id: 'fuz_h2', prof: 'fuz', lv: 40, hid: 1, way: 'luck', n: '堤上', ic: 'sk_pack', d: '扛包、搬貨、挑鹽、鏟雪、挖路這類粗活時間 −25%，而且不多耗疲累。',
  luck: XZ_LUCK('event', 1, '春汛時在堤上扛滿十個沙包') });

// ── 議價 yi ──
skHow('yi', '跟掌櫃討價還價');
skDef({ id: 'yi_hang', prof: 'yi', lv: 15, way: 'book', n: '行情', ic: 'sk_scale', d: '買賣時點一件貨，看得到別的鎮現在大概什麼價。',
  bk: { n: '商賈便覽', price: 50, at: ['tianxing'], drop: '天星分號的書架上有' } });
skDef({ id: 'yi_tao', prof: 'yi', lv: 20, kind: 'act', use: 'ctx', n: '討價', ic: 'sk_coin',
  d: '買賣時選一件貨，多一個「討價」：成了那件再讓一成（買便宜一成、賣多一成，今天有效）；不成這家今天不再讓。一家一天一次。' });
skDef({ id: 'yi_kan', prof: 'yi', lv: 30, n: '看人下菜', ic: 'sk_eye', d: '買賣時看得出這個掌櫃今天缺什麼貨、哪樣貨多、手頭緊不緊。' });
skDef({ id: 'yi_da', prof: 'yi', lv: 40, way: 'teach', n: '大宗', ic: 'sk_scale', d: '一次買賣五件以上，再讓半成（買退 5%、賣多 5%）。',
  teach: [{ who: 'np_qian', fee: 20, why: () => xzHearts('np_qian', 4) || (xzS().qian >= 500 ? '' : `要在他那裡買賣滿 500 兩（${xzS().qian}／500）`) }] });
skDef({ id: 'yi_she', prof: 'yi', lv: 40, way: 'teach', n: '賒', ic: 'sk_coin',
  d: `熟店（熟人以上的掌櫃）銀兩不夠時能賒到 ${XZ.SHE.n} 兩，${XZ.SHE.days} 天內還；到期沒還：人情、熟識掉，那個人往後不再賒給你。`,
  teach: [{ who: 'np_qian', fee: 0, why: () => xzHearts('np_qian', 3) }] });
skDef({ id: 'yi_bao', prof: 'yi', lv: 60, n: '包圓', ic: 'sk_coin', d: '把一家店的同一種貨買光，那一筆再讓一成；把他缺的貨賣給他，多賣一成。' });
skDef({ id: 'yi_h1', prof: 'yi', lv: 60, hid: 1, way: 'luck', n: '奇貨可居', ic: 'sk_scale', d: '買賣時看得出哪樣貨明天要漲、漲多少。',
  luck: XZ_LUCK('count', 300, '在囤冬、旱、疫這些漲價的日子賣貨，賺滿 300 兩') });
skDef({ id: 'yi_h2', prof: 'yi', lv: 40, hid: 1, way: 'luck', n: '開秤那天', ic: 'sk_scale', d: '每季你的第一筆買賣多讓一成；開秤前後那幾天，買賣時看得到各鎮的價。',
  luck: XZ_LUCK('event', 1, '開秤那天，做成全場第一筆買賣') });

// ── 探聞 tan ──
skHow('tan', '圍爐、洗衣埠的閒話、夜市聽書'); skHow('tan', '閒聊時多問一句（套話）');
skDef({ id: 'tan_ji', prof: 'tan', lv: 15, n: '記人', ic: 'sk_eye', d: '見過的人，滑過頭上的名牌多一行你記得的事：做什麼的、跟誰一夥、性情、收禮喜歡什麼。' });
skDef({ id: 'tan_tao', prof: 'tan', lv: 20, kind: 'act', use: 'ctx', n: '套話', ic: 'sk_ear',
  d: '閒聊時多一個「多問一句」：對方一定吐一條他知道的事。一人一天一次；交情淺（好感一顆心以下）的四成會起疑，好感 −3。' });
skDef({ id: 'tan_duo', prof: 'tan', lv: 35, way: 'teach', n: '多聽一段', ic: 'sk_ear', d: '圍爐、洗衣埠、茶攤每次多聽到一段。',
  teach: [{ who: 'se_teller', fee: 10, why: () => (xzS().tale >= 5 ? '' : `要在夜市聽滿五場書（${xzS().tale}／5）`) }] });
skDef({ id: 'tan_feng', prof: 'tan', lv: 40, n: '風聲', ic: 'sk_ear', d: '大事件（汛、旱、疫、獸王、火併、雪災、紅霧獸潮）與獸潮開始的前一天清晨，日誌先聽到一句風聲。' });
skDef({ id: 'tan_er', prof: 'tan', lv: 60, way: 'teach', n: '耳目', ic: 'sk_ear',
  d: `在一個鎮養一個耳目（客棧掌櫃那裡安排，${XZ.EAR.days} 天 ${XZ.EAR.fee} 兩）：那個鎮的大事、物價、街面、通緝，每天清晨捎話進日誌。`,
  teach: [{ who: 'yc_crow', fee: 0, why: () => xzHearts('yc_crow', 4) }, { who: 'se_teller', fee: 0, why: () => xzHearts('se_teller', 4) }] });
skDef({ id: 'tan_h1', prof: 'tan', lv: 60, hid: 1, way: 'luck', n: '順藤摸瓜', ic: 'sk_ear', d: '假消息（放出來的餌、過時的舊聞）聽到時就標出來。',
  luck: XZ_LUCK('count', 10, '靠傳聞真的找到十處地方或人') });
skDef({ id: 'tan_h2', prof: 'tan', lv: 45, hid: 1, way: 'luck', n: '最後一回', ic: 'sk_map', d: '聽來的傳聞說到哪一帶，那個地方直接標在地圖上。',
  luck: XZ_LUCK('event', 1, '把說書先生的一整套書從頭聽到尾，每一回都在場') });

// ── 說服 shuo ──
skHow('shuo', '被抓、被堵時說幾句（求情）'); skHow('shuo', '打鬥中喊話（虛張聲勢）');
skDef({ id: 'shuo_qiu', prof: 'shuo', lv: 15, kind: 'act', use: 'ctx', n: '求情', ic: 'sk_mouth',
  d: '被差役攔下要罰金、要拿人，被人堵在路上（拒馬、骰坊盯梢）時多一個「說幾句」：成了少罰或放行；不成通緝加一點，或對方翻臉。每次一回。' });
skDef({ id: 'shuo_xu', prof: 'shuo', lv: 20, kind: 'act', use: 'fight', cd: 5, fat: 3, hv: 80, n: '虛張聲勢', ic: 'sk_mouth',
  d: '打鬥中對一個人喝一聲：膽氣不夠的退一息（行動條 −1 息），三息內打你的傷害 −20%。對獸、首領無效。冷卻 5、後搖 80。',
  can: () => '', run: (ctx) => xzXu(ctx) });
skDef({ id: 'shuo_jie', prof: 'shuo', lv: 35, n: '借勢', ic: 'sk_mouth', d: '你在哪個勢力聲望 20 以上，對那邊的人說服 +15%（盤查、求情、套話、喊話都算）。' });
skDef({ id: 'shuo_li', prof: 'shuo', lv: 40, way: 'teach', n: '講理', ic: 'sk_scroll', d: '自首時案子算輕兩成（刑期跟著短）；補罰金少兩成；盤查時說服、求情多一次機會。',
  teach: [{ who: 'np_zhou', fee: 30, why: () => xzClean() }, { who: 'hy_clerk', fee: 30, why: () => xzClean() }] });
skDef({ id: 'shuo_bao', prof: 'shuo', lv: 50, way: 'teach', n: '做保', ic: 'sk_scroll', d: '替人做保的門檻降一檔：牢裡撈人（天星、祝官、黑水）的錢 −25%；賒帳少一檔交情就肯（老交情→熟人；有〈賒〉時熟人→點頭之交），能賒的上限提高。',
  teach: [{ who: 'np_zhou', fee: 0, why: () => xzClean() || xzHearts('np_zhou', 2) }] });
skDef({ id: 'shuo_he', prof: 'shuo', lv: 60, n: '勸和', ic: 'sk_mouth', d: '鬥毆、被骰坊的人盯梢堵住、拒馬前，多一個不用動手的解法「勸和」。' });
skDef({ id: 'shuo_h1', prof: 'shuo', lv: 60, hid: 1, way: 'luck', kind: 'act', use: 'fight', cd: 8, fat: 3, hv: 90, n: '喝止', ic: 'sk_stun',
  d: '打鬥中對一個人（不是獸、不是首領）大喝一聲：他停手兩息（行動條退兩息、正在蓄的力散掉）。冷卻 8、後搖 90。',
  can: () => '', run: (ctx) => xzHe(ctx), luck: XZ_LUCK('count', 10, '用嘴了結十場本來要動手的事') });
skDef({ id: 'shuo_h2', prof: 'shuo', lv: 45, hid: 1, way: 'luck', n: '坐下來談', ic: 'sk_mouth', d: '頭目、首領級的人也肯聽你一句：〈虛張聲勢〉〈喝止〉對人形的首領也有用。',
  luck: XZ_LUCK('event', 1, '火併時把兩邊說到坐下來') });

// ── 偷竊 tou ──
skHow('tou', '撬鎖、撬箱'); skHow('tou', '丟石子引開人（聲東擊西）');
skDef({ id: 'tou_shun', prof: 'tou', lv: 15, n: '順手', ic: 'sk_hand', d: '拿小東西（值 30 兩以下）時，每個看得到你的人看見的機會 −15%。' });
skDef({ id: 'tou_sheng', prof: 'tou', lv: 20, kind: 'act', use: 'field', tgt: 'self', n: '聲東擊西', ic: 'sk_hand',
  d: '在技能列上按：往你面朝的方向丟一顆石子（四格外落地）。落點五格內的人往那邊看兩息：這段時間不算看得到你，野獸也不會發覺你。十分鐘一次。',
  can: () => (xzS().stoneT > S.t ? '手上還沒摸到下一顆石子。' : ''), run: () => xzStone() });
skDef({ id: 'tou_suo', prof: 'tou', lv: 30, way: 'teach', n: '開鎖', ic: 'sk_key', d: '撬鎖快一半；失手時開鎖針不會斷。',
  teach: [{ who: 'gs_k1', fee: 25, why: () => xzHearts('gs_k1', 1) }, { who: 'yc_crow', fee: 25, why: () => xzHearts('yc_crow', 1) }] });
skDef({ id: 'tou_hui', prof: 'tou', lv: 30, kind: 'act', use: 'fight', cd: 6, fat: 2, hv: 80, n: '撒灰', ic: 'sk_mask',
  d: '打鬥中往一個敵人臉上撒一把灰：他兩息內打你的命中 −30%；這一息裡你轉身走開，他有兩成跟丟你。冷卻 6、後搖 80。',
  can: () => '', run: (ctx) => xzHui(ctx) });
skDef({ id: 'tou_qing', prof: 'tou', lv: 40, n: '輕手', ic: 'sk_hand', d: '扒竊、偷拿、撬鎖、撬箱、摸貨的條快三成（花的時間 ×0.7）。' });
skDef({ id: 'tou_mo', prof: 'tou', lv: 50, way: 'book', n: '摸底', ic: 'sk_eye', d: '扒竊前看得到對方身上最值錢的那一樣（連錢袋裡有幾兩）。',
  bk: { n: '妙手錄', price: 150, at: ['heishi', 'guishi'], drop: '只在黑市、鬼市賣' } });
skDef({ id: 'tou_xiao', prof: 'tou', lv: 60, way: 'teach', n: '銷贓', ic: 'sk_coin', d: '贓物賣給收贓的多賣一成；洗貨的錢減半。',
  teach: [{ who: 'gs_k1', fee: 0, why: () => xzHearts('gs_k1', 1) || (xzS().fence >= 5 ? '' : `要在收贓的那裡出過五件貨（${xzS().fence}／5）`) }] });
skDef({ id: 'tou_h1', prof: 'tou', lv: 60, hid: 1, way: 'luck', n: '燈下黑', ic: 'sk_hand', d: '被搜身沒收贓物時，三成藏得住一件。',
  luck: XZ_LUCK('count', 5, '在差役三格內得手五次') });
skDef({ id: 'tou_h2', prof: 'tou', lv: 45, hid: 1, way: 'luck', n: '空營', ic: 'sk_key', d: '你撬過的箱子看不出被動過：倒賣軍需不會被查帳查出來，偷過的人家也不會傳成「遭了賊」。',
  luck: XZ_LUCK('event', 1, '獸潮或換防營房空著那幾天，在軍需箱得手') });

// 戰鬥主動的後搖進 ATB 表（SPEC-ATB §9.2 第 3 條）；四條都不打傷害，效率規則自然守住
Object.assign(SHL_DATA.ATB.ACT, { fuz_xie: { w: 70 }, shuo_xu: { w: 80 }, tou_hui: { w: 80 }, shuo_h1: { w: 90 } });
Object.assign(HB, { xz_tao: ['ui_rumor', '多問一句'], xz_ear: ['ui_rumor', '耳目'], xz_plead: ['ui_talk', '說幾句'], xz_he: ['ui_talk', '勸和'] });

/* ======================================================================
 * 腳力：腳程、疲累、趕一程、認近路、甩得掉、雪線
 * ====================================================================== */
let XZ_FREE = 0, XZ_WALK = 0, XZ_K = 1, XZ_DI = 0;
function xzGanWhy() { const x = xzS(); if (x.gan > S.t) return `還在趕（到 ${fmtClock(x.gan % 1440)}）。`; if (x.ganCd > S.t) return `腿還沒歇過來（${x.ganCd - S.t} 分鐘）。`; return ''; }
function xzGan() {
  const w = xzGanWhy(); if (w) return log(w, 'bad');
  const x = xzS(); x.gan = S.t + XZ.GAN.mins; x.ganCd = S.t + XZ.GAN.cd; gainProf('jiao', 2);
  log(`你緊了緊綁腿，加快腳步。半小時內腳程 +${Math.round((XZ.GAN.spd - 1) * 100)}%，之後會累一點（疲累 +${XZ.GAN.fat}）。`, 'good'); UI.float(P.x, P.y, '趕一程', '#8fd07f'); UI.refresh();
}
// 腳程倍率（> 1 才會比平常快）：疾行、趕一程、認近路
function xzSpeed() {
  const x = xzS(); let s = 1;
  if (x.gan > S.t) s *= XZ.GAN.spd;
  if (!outdoors() || inTown(P.x, P.y)) return s;
  if (hasSk('jiao_ji') && loadTier() < 2) s *= XZ.JI;
  if (hasSk('jiao_jin') && (x.maps[mapId()] || 0) >= 3) s *= XZ.JIN;
  return s;
}
// 雪造成的那一份腳程（雪、大雪、積雪、暴風雪來襲與過後）
function xzSnowF() {
  if (!outdoors() || inTown(P.x, P.y)) return 1;
  const w = SHL_TIME.weatherHere(S.t), road = !!ROAD[K(P.x, P.y)], k = road ? 'road' : 'wild', sp = SHL_DATA.TIME.WX_SPEED[w];
  let f = (w === 'snow' || w === 'blizzard') && sp ? sp[k] : 1;
  const bz = typeof bzPh === 'function' ? bzPh() : '';
  if (bz === 'strike' || bz === 'after' || wxSnowpack()) f *= wxPaceMul(road);
  return f || 1;
}
{ const W0 = wxPace; wxPace = function () {
  let v = W0(); if (v >= 1 || !S || !P) return v;
  if (hasSk('jiao_h2')) v = Math.min(1, v / xzSnowF());
  if (v < 1 && hasSk('jiao_zou')) v = 1 - (1 - v) * XZ.ZOU;
  return v;
}; }
// 一步的分鐘：腿不軟（疲累 80 的懲罰拿掉）、扛人（背人慢的那一半先扣回去）、快過一倍的部分攢著，滿兩分鐘就有一步不花時間
{ const SM0 = stepMins; stepMins = function () {
  if (typeof sackBack === 'function' && hasSk('fuz_kang')) { const m = sackBack() ? SACK.BACK.pace : S.sack && S.sack.cart && S.sack.cart.pull ? SACK.CART.pace : 1; if (m < 1) P.pace = (P.pace || 0) - (1 / m - 1) / 2; }
  let n; if (P.fat >= 80 && hasSk('jiao_tui')) { const f = P.fat; P.fat = 79; try { n = SM0(); } finally { P.fat = f; } } else n = SM0();
  const s = xzSpeed(); if (s <= 1 || n <= 0) return n;
  const x = xzS(); x.acc = (x.acc || 0) + n * (1 - 1 / s);
  let out = n; while (x.acc >= 2 && out >= 2) { x.acc -= 2; out -= 2; }
  if (out === 0 && !(typeof mountRiding === 'function' && mountRiding())) XZ_FREE = 1;
  return out;
}; }
{ const PS0 = playerSpeed; playerSpeed = function () { if (P.fat >= 80 && hasSk('jiao_tui')) { const f = P.fat; P.fat = 79; try { return PS0(); } finally { P.fat = f; } } return PS0(); }; }
// 不花時間的那一步照騎馬的做法（mount.js mountBeat）；粗活、撬鎖這些跑條裡的 passTime 照倍率縮短
{ const PT0 = passTime; passTime = function (mins, o) {
  if (mins === 0 && XZ_FREE) { XZ_FREE = 0; return mountBeat(o || {}); }
  XZ_FREE = 0;
  if (XZ_K !== 1 && mins > 2) {
    mins = Math.max(2, Math.round(mins * XZ_K / 2) * 2);
    if (XZ_DI) o = Object.assign({}, o, { fat: Math.min(o && o.fat !== undefined ? o.fat : 2, 2) });
  }
  return PT0(mins, o);
}; }
// 疲累：日行百里（走路）、千斤擔（超載）、卸擔（這一場）
{ const TB0 = tickBody; tickBody = function (o) {
  const df = o.fat !== undefined ? o.fat : 2;
  if (!o.sleep && df > 0) {
    let k = 1;
    if (XZ_WALK && hasSk('jiao_h1')) k *= 0.75;
    if (loadTier() === 3 && hasSk('fuz_h1')) k *= 0.75;
    if (xzS().xie) k *= 0.8;
    if (k !== 1) o = Object.assign({}, o, { fat: df * k });
  }
  return TB0(o);
}; }
// 每步：趕一程到點加疲累；卸擔打完收掉
{ const TK0 = tickPlayer; tickPlayer = function (o) {
  TK0(o); const x = P.xz; if (!x) return;
  if (x.gan && S.t >= x.gan) { x.gan = 0; P.fat = clamp(P.fat + XZ.GAN.fat, 0, 100); if (!P._away) log(`趕了一程，腿有點酸（疲累 +${XZ.GAN.fat}）。`); }
  if (x.xie && !dangerNear()) { x.xie = 0; log('打完了。卸下的背包還在原地，記得回頭撿。', 'sys'); }
}; }
// 走一步：記「在走路」（日行百里）；被追時每十步追兵慢一步（甩得掉）；撒了灰轉身走開（撒灰）
{ const TM0 = tryMove; tryMove = function (dx, dy, atk) {
  const x0 = P.x, y0 = P.y; XZ_WALK = 1; let r; try { r = TM0(dx, dy, atk); } finally { XZ_WALK = 0; }
  if (!r || atk || S.over || (P.x === x0 && P.y === y0)) return r;
  const x = xzS();
  if (hasSk('jiao_shuai') && foeChasing()) {
    x.run = (x.run || 0) + 1;
    if (x.run % 10 === 0) { let n = 0; for (const e of S.ents) if (!e.dead && e.k === 'mon' && e.aw && !e.ret) { e.bar = (e.bar || 0) - ATB.FULL; n++; } if (n) UI.float(P.x, P.y, '甩開一步', '#cfd8dc'); }
  }
  if (x.ashT > S.t) for (const e of S.ents) {
    if (e.dead || e.k !== 'mon' || !e.aw || !e.xzAsh || mdist(e, P) <= mdist(e, { x: x0, y: y0 })) continue;
    if (xzRoll() < 0.2) { e.aw = 0; e.ret = 1; e._path = null; log(`${eName(e)}揉著眼睛，跟丟了你。`, 'good'); }
  }
  return r;
}; }
// 進一張圖：記次數（認近路）
{ const GM0 = gotoMap; gotoMap = function (id, x, y) { const r = GM0(id, x, y); if (P && S) { const m = xzS().maps; m[mapId()] = (m[mapId()] || 0) + 1; } return r; }; }
// 雪線：暴風雪裡不迷向
if (typeof bzLost === 'function') { const L0 = bzLost; bzLost = function () { if (hasSk('jiao_h2')) { log('風雪再大，你也認得出腳下往哪走。', 'good'); return; } return L0(); }; }
// 乘黃車的趟數（疾行的請教條件）
if (typeof coachGo === 'function') { const C0 = coachGo; coachGo = function (from, to) { const g = P.gold, r = C0(from, to); if (P.gold < g) xzS().coach++; return r; }; }

/* ---------- 眼觀六路（第一段只接了採藥驚動毒蟲、北坡劫道口）：再接岔口的假營套子、北郊路上攔路、血仇攔路 ---------- */
if (typeof dyBait === 'function') { const B0 = dyBait; dyBait = function () {
  const X = dynX(), q = X.baits.find(q => mdist(DY_SLOTS[q.slot], P) <= 4);
  if (q && hasSk('jiao_25') && xzRoll() < 0.2) { X.baits.splice(X.baits.indexOf(q), 1); log(`${DY_SLOTS[q.slot].n}的草叢裡有刀光一閃——是個套子。你沒走近，繞開了。`, 'good'); return false; }
  return B0();
}; }
if (typeof xbRoadEvent === 'function') { const R0 = xbRoadEvent; xbRoadEvent = function (kind, y) { if (kind === 'rob' && hasSk('jiao_25') && xzRoll() < 0.2) return null; return R0(kind, y); }; }
if (typeof tyRevenge === 'function') { const R0 = tyRevenge; tyRevenge = function () {
  const T = tyS(); if (T.rvDay !== day() && outdoors() && !inTown(P.x, P.y) && ['wild', 'guandao'].includes(mapId()) && hasSk('jiao_25') && xzRoll() < 0.2) { T.rvDay = day(); return; }
  return R0();
}; }

/* ======================================================================
 * 負重：上限、粗貨、粗活、卸擔、腰馬
 * ====================================================================== */
{ const CC0 = carryCap; carryCap = function () { return CC0() + (hasSk('fuz_dan') ? XZ.DAN : 0); }; }
const XZ_ROUGH = (id) => { const c = SHL_DATA.ITEM_CLASS[id]; return /^wood|^charcoal$/.test(id) || c === 'ore' || (c === 'beast' && /皮/.test((ITEMS[id] || {}).n || '')); };
{ const CN0 = carryNow; carryNow = function () {
  const w = CN0(); if (!hasSk('fuz_kun')) return w;
  let cut = 0; for (const it of P.inv) if (XZ_ROUGH(it.id)) cut += (ITEMS[it.id].w || 0) * it.n * XZ.KUN;
  return Math.max(0, Math.round((w - cut) * 10) / 10);
}; }
// 粗活：堤上（時間 −25%、不多耗疲累）、輕手（×0.7）、開鎖（×0.5）；順便數粗活的趟數（擔法的請教條件）
const XZ_HEAVY = /扛|搬|挑鹽|鏟雪|挖路|運水|砍樹/, XZ_STEAL = /扒竊|偷拿|撬|摸/;
function xzActK(label) {
  let k = 1;
  if (XZ_HEAVY.test(label) && hasSk('fuz_h2')) k *= 0.75;
  if (XZ_STEAL.test(label) && hasSk('tou_qing')) k *= XZ.LIGHT;
  if (label === '撬鎖' && hasSk('tou_suo')) k *= XZ.LOCK;
  return k;
}
{ const AR0 = actRing; actRing = function (mins, label, done, o) {
  const k = xzActK(label || ''), heavy = XZ_HEAVY.test(label || '');
  if (k === 1 && !heavy) return AR0(mins, label, done, o);
  const di = heavy && hasSk('fuz_h2');
  return AR0(k === 1 ? mins : Math.max(2, Math.round(mins * k)), label, function () {
    const k0 = XZ_K, d0 = XZ_DI; XZ_K = k; XZ_DI = di ? 1 : 0; let r;
    try { r = done.apply(this, arguments); } finally { XZ_K = k0; XZ_DI = d0; }
    if (heavy && !S.over) { xzS().job++; if (/挑鹽|搬貨|扛糧|搬煤/.test(label)) gainProf('fuz', 2); }
    return r;
  }, o);
}; }
// 卸擔：穿著的、委託的東西留身上，其餘放在腳下（撿得回來）
function xzDropList() { return P.inv.map((it, i) => [it, i]).filter(([it, i]) => ITEMS[it.id] && ITEMS[it.id].t !== 'quest' && !eqOn(i) && (ITEMS[it.id].w || 0) > 0); }
function xzXie() {
  const L = xzDropList(); let w = 0, n = 0;
  for (const [it] of L.reverse()) {
    const i = P.inv.indexOf(it); if (i < 0) continue; w += (ITEMS[it.id].w || 0) * it.n; n += it.n;
    S.gitems.push(Object.assign({ id: it.id, n: it.n, x: P.x, y: P.y, z: -1, dt: day() }, it.st && { st: it.st }, it.q && { q: it.q }, it.lk && { lk: it.lk }, ixOf(it)));
    P.inv.splice(i, 1);
  }
  fixEq(); xzS().xie = 1; gainProf('fuz', 2);
  log(`你把背包往地上一扔（${n} 件、${Math.round(w)} 斤）：身子一輕，閃避 +10%、這一場少累兩成。東西就在腳下，打完記得撿。`, 'good'); UI.float(P.x, P.y, '卸擔', '#cfd8dc');
}

/* ======================================================================
 * 戰鬥：卸擔、虛張聲勢、撒灰、喝止；腰馬
 * ====================================================================== */
let XZ_ACTOR = null, XZ_HEAVY_HIT = false;
const xzBoss = (e) => !!(e.boss || (e.k === 'mon' && FOE[e.mon] && FOE[e.mon].boss));
// 是不是「人」：鎮民、差役；野外的人形敵人（不是獸，畫成人的：劫匪、逃兵、嘍囉…；屍、俑、妖不算）
function xzHuman(e) {
  if (!e || e.dead) return false;
  if (e.k === 'npc') return true;
  if (e.k !== 'mon') return false;
  const E = FOE[e.mon]; if (!E || E.beast) return false;
  const sp = FOE_SPR[e.mon] || E.look;
  return !!(sp && typeof sp === 'object' && !sp.spr && (sp.head || sp.body)) || /bandit|deserter|thug|robber|patrol|soldier|_hu$|_sh$|dao|knife|_nu$/.test(e.mon);
}
const xzShoutOk = (e) => xzHuman(e) && (!xzBoss(e) || hasSk('shuo_h2'));
const xzBeat = (e) => (e.k === 'mon' && FOE[e.mon] ? vOf(FOE[e.mon].spd) * ATB.BEAT : ATB.FULL);
function xzXu(ctx) {
  const e = ctx.tgt; gainProf('shuo', 4, 20);
  if (!e || !xzShoutOk(e)) { log(e && xzHuman(e) ? `${eName(e)}眼皮都不抬——這種場面他見得多了。` : '你吼了一聲，對方根本不懂人話。', 'bad'); return; }
  const p = xzTalkP(0.45 - (foeLv(e) || 0) * 0.008, e);
  if (xzRoll() >= p) { log(`你喝了一聲，${eName(e)}愣了愣，沒退。`, 'bad'); UI.float(e.x, e.y, '不怕', '#cfd8dc'); return; }
  e.xzFear = 3; if (e.k === 'mon') e.bar = (e.bar || 0) - xzBeat(e); else e.xzHold = Math.max(e.xzHold || 0, 1);
  log(`你一聲斷喝，${eName(e)}腳下一頓，退了半步（三息內下手輕兩成）。`, 'good'); UI.float(e.x, e.y, '膽寒', '#f2b441');
}
function xzHui(ctx) {
  const e = ctx.tgt; if (!e) return; gainProf('tou', 3, 20);
  e.xzAsh = 2; xzS().ashT = S.t + 4;
  log(`你抓了一把土灰朝${eName(e)}臉上揚過去。他瞇著眼亂揮（兩息內命中 −30%）。`, 'good'); UI.float(e.x, e.y, '迷眼', '#cfd8dc');
}
function xzHe(ctx) {
  const e = ctx.tgt; gainProf('shuo', 5, 20);
  if (!e || !xzShoutOk(e)) { log(e && xzBoss(e) ? `${eName(e)}冷笑一聲：「憑你？」` : '對獸喝止沒有用。', 'bad'); return; }
  if (e.k === 'mon') { e.bar = Math.min(e.bar || 0, ATB.FULL - 2 * xzBeat(e)); if (e.charged) { e.charged = 0; if (typeof foeBroke === 'function') foeBroke(e, false); } }
  e.xzHold = 2;
  log(`「住手！」你這一聲震得${eName(e)}手上一停（兩息）。`, 'good'); UI.float(e.x, e.y, '停手', '#f2b441');
}
{ const FA0 = foeAct; foeAct = function (e) { const a0 = XZ_ACTOR, h0 = XZ_HEAVY_HIT; XZ_ACTOR = e; XZ_HEAVY_HIT = foeIntent(e) === 'heavy'; try { return FA0(e); } finally { XZ_ACTOR = a0; XZ_HEAVY_HIT = h0; } }; }
{ const AT0 = attack; attack = function (a, d) { if (d !== P) return AT0(a, d); const a0 = XZ_ACTOR; XZ_ACTOR = a; try { return AT0(a, d); } finally { XZ_ACTOR = a0; } }; }
{ const DC0 = dodgeChance; dodgeChance = function () { let v = DC0(); if (XZ_ACTOR && XZ_ACTOR.xzAsh > 0) v += XZ.SHUI; if (P.xz && P.xz.xie) v += 0.1; return v; }; }
{ const HM0 = hurtMult; hurtMult = function () {
  let m = HM0();
  if (XZ_ACTOR && XZ_ACTOR.xzFear > 0) m *= 0.8;
  if (XZ_HEAVY_HIT && hasSk('fuz_yao')) m *= 1 - 0.3 * Math.min(1, carryNow() / carryCap() / 0.5);
  return m;
}; }
// 每一息：迷眼、膽寒、停手、往別處看的倒數
{ const CB0 = combatBeat; combatBeat = function () {
  CB0();
  for (const e of S.ents) { if (e.xzFear > 0) e.xzFear--; if (e.xzAsh > 0) e.xzAsh--; if (e.xzHold > 0) e.xzHold--; if (e.xzLook > 0) e.xzLook--; }
}; }
{ const NT0 = npcTurn; npcTurn = function (e) { if (e.xzHold > 0 && e.st === 'h') return; return NT0(e); }; }

/* ======================================================================
 * 偷竊：順手、開鎖、摸底、聲東擊西、銷贓、燈下黑、空營
 * ====================================================================== */
let XZ_SMALL = 0;
const xzSmall = (v) => v <= 30;
{ const SP0 = spotted; spotted = function (o) {
  const r = SP0(o); if (!XZ_SMALL || !hasSk('tou_shun')) return r;
  return r.filter(() => xzRoll() >= XZ.TOU_SHUN);
}; }
const xzSmallDo = (small, f) => { const s0 = XZ_SMALL; XZ_SMALL = small ? 1 : 0; try { return f(); } finally { XZ_SMALL = s0; } };
{ const T0 = takeFrom; takeFrom = function (k, i, go) { const c = S.cont[k], it = c && c.items[i]; return xzSmallDo(go && it && xzSmall(itemValue(it) * it.n), () => T0(k, i, go)); }; }
{ const P0 = pickup; pickup = function () { const v = S.gitems.filter(g => g.x === P.x && g.y === P.y && g.z >= 0).reduce((a, g) => a + itemValue(g) * g.n, 0); return xzSmallDo(xzSmall(v), () => P0()); }; }
{ const S0 = stealAttempt; stealAttempt = function (e, idx, go) { const it = idx < 0 ? null : e.inv[idx], v = it ? ITEMS[it.id].v * it.n : e.gold || 0; return xzSmallDo(go && xzSmall(v), () => S0(e, idx, go)); }; }
// 開鎖：失手時開鎖針不斷（原本三成斷）
{ const PL0 = pickLock; pickLock = function (kind, k, go) {
  if (!go || !hasSk('tou_suo')) return PL0(kind, k, go);
  const n0 = countItem('pick'), L0 = S.log.length, r = PL0(kind, k, go);
  if (countItem('pick') < n0) {
    addItem('pick', n0 - countItem('pick'));
    // 訊息列只留 90 句：滿了以後新的一句不會排在 L0 後面，往回看 6 句
    for (let i = S.log.length - 1; i >= Math.max(0, Math.min(L0, S.log.length - 6)); i--) if (/開鎖針斷/.test(S.log[i].t)) { S.log[i].t = '鎖紋絲不動。針卡了一下，你手腕一轉收了回來，沒斷。'; S.log[i].c = ''; }
  }
  return r;
}; }
// 摸底：扒竊的小卡寫最值錢的那一樣；下手那一圈的「扒竊」小字也寫
function xzBest(e) {
  let best = null, v = 0;
  if (e.gold > 0) { best = `錢袋（${e.gold} 兩）`; v = e.gold; }
  for (const it of e.inv || []) { const w = itemValue(it) * it.n; if (w > v) { v = w; best = `${itemName(it)}${it.n > 1 ? ' ×' + it.n : ''}（約 ${w} 兩）`; } }
  return best;
}
{ const SPn0 = stealPanel; stealPanel = function (e) {
  SPn0(e); const pn = PANEL; if (!pn || pn.e !== e || !hasSk('tou_mo')) return;
  const r0 = pn.render; pn.render = function () { const r = r0.call(this), b = xzBest(e); if (b) r.body = r.body.replace('</p>', `　<b>摸底</b>：最值錢的是${esc(b)}。</p>`); return r; };
  renderPanel();
}; }
// 聲東擊西：往面朝的方向丟石子；落點五格內的人往那邊看
function xzStone() {
  const x = xzS(); if (x.stoneT > S.t) return log('手上還沒摸到下一顆石子。', 'bad');
  const f = P.face || [P.fx || 1, 0], tx = P.x + f[0] * 4, ty = P.y + f[1] * 4; let n = 0;
  for (const e of S.ents) {
    if (e.dead || e === P || e.follow || mdist(e, { x: tx, y: ty }) > 5) continue;
    if (e.k === 'mon' && e.aw) continue;   // 已經盯上你的不吃這一套
    e.xzLook = 3; e.fx = tx < e.x ? -1 : 1; n++; if (e.k === 'npc') UI.emote(e, '？');
  }
  x.stoneT = S.t + 10; gainProf('tou', 2);
  UI.float(tx, ty, '喀', '#cfd8dc');
  log(n ? `你把一顆石子丟到遠處，喀的一聲，${n} 個人轉頭往那邊看（兩息）。` : '你丟了一顆石子，喀的一聲，附近沒人理會。', n ? 'good' : '');
  endTurn();
}
{ const W0 = witnesses; witnesses = function (o) { return W0(o).filter(e => !(e.xzLook > 0)); }; }
{ const N0 = notices; notices = function (e) { if (e.xzLook > 0) return false; return N0(e); }; }
// 銷贓：贓物賣給收贓的多一成；洗貨退一半的錢
SELL_MULTS.push((e, it) => (it && it.st && SHOPS[shopOf(e)] && SHOPS[shopOf(e)].fence && hasSk('tou_xiao') ? 1.1 : 1));
if (typeof washIn === 'function') { const W0 = washIn; washIn = function (idx) {
  const g = P.gold, r = W0(idx); if (!r && P.gold < g && hasSk('tou_xiao')) { const back = Math.floor((g - P.gold) / 2); P.gold += back; S.cash.heitan_0 = Math.max(0, shopCash('heitan_0') - back); log(`攤主看你是熟手，洗費退你一半（${back} 兩）。`, 'crime'); }
  return r;
}; }
// 燈下黑：被沒收時三成藏住一件
{ const C0 = confiscate; confiscate = function () {
  if (!hasSk('tou_h1') || xzRoll() >= 0.3) return C0();
  const it = P.inv.filter(i => i.st).sort((a, b) => itemValue(b) - itemValue(a))[0]; if (!it) return C0();
  const keep = Object.assign({}, it, { n: 1 }); removeItem(P.inv.indexOf(it), 1);
  const r = C0(); P.inv.push(keep);
  log(`${itemName(keep)}塞在差役眼皮底下的地方，他們翻了兩遍沒翻到。`, 'crime'); return r;
}; }
// 空營：倒賣軍需不會被查帳查出；偷過的人家不傳「遭了賊」
if (typeof kaEmbAudit === 'function') { const A0 = kaEmbAudit; kaEmbAudit = function (lost) { if (hasSk('tou_h2')) { log('軍需官翻了半天帳，箱子封條完好，看不出哪裡少了東西。', 'sys'); return; } return A0(lost); }; }
DEED_HOOKS.push((kind, o) => { if (!S || !hasSk('tou_h2') || o.seen || !['steal', 'rob', 'holy'].includes(kind) || typeof s3S !== 'function') return; const c = s3S().cases, l = c[c.length - 1]; if (l && l.d === day() && !l.seen) c.pop(); });   // 排在 season3.js 記案子之後

/* ======================================================================
 * 議價：討價、看人下菜、行情、大宗、包圓、賒、開秤那天、奇貨可居
 * ====================================================================== */
const xzTao = (sh) => { const t = xzS().tao[sh]; return t && t.d === day() ? t : null; };
PRICE_MULTS.push((e, id) => { const sh = shopOf(e), t = sh && P.xz && xzTao(sh); return t && t.ok && t.side === 'b' && t.id === id ? 1 - XZ.TAO : 1; });
SELL_MULTS.push((e, it) => { const sh = shopOf(e), t = sh && P.xz && xzTao(sh); return t && t.ok && t.side === 's' && it && t.id === it.id ? 1 + XZ.TAO : 1; });
const xzTaoP = (e) => clamp(0.35 + profLv('yi') * 0.006 + (attrVal('kou') - 10) * 0.03 + ((e.aff || 0) >= 40 ? 0.1 : 0) + xzJie(e), 0.1, 0.9);
// 討價：side 'b' 買、's' 賣；回一句話
function xzHaggle(e, side, id) {
  const sh = shopOf(e); if (!sh || !hasSk('yi_tao')) return '';
  if (xzTao(sh)) return xzTao(sh).ok ? '今天已經讓過一次了。' : `${DEF[e.def].n}：「今天不讓了。」`;
  const ok = xzRoll() < xzTaoP(e), n = ITEMS[id].n; gainProf('yi', 2);
  xzS().tao[sh] = { d: day(), ok: ok ? 1 : 0, id, side };
  const t = ok ? `${DEF[e.def].n}嘆了口氣：「好吧，${n}${side === 'b' ? '再讓你一成' : '多算你一成'}。」（今天有效）` : `${DEF[e.def].n}把算盤一推：「這價已經是底了。」（這家今天不再讓）`;
  log(t, ok ? 'good' : 'bad'); return t;
}
// 掌櫃今天缺的、多的（看架上比平常少一半以下、比平常多一半以上）
function xzShort(sh) { const st = S.shops[sh] || []; return (SHOPS[sh].stock || []).filter(r => r[1] > 0 && (st.find(x => x.id === r[0]) || { n: 0 }).n < r[1] / 2).map(r => r[0]); }
function xzMany(sh) { const st = S.shops[sh] || []; return st.filter(x => { const r = (SHOPS[sh].stock || []).find(q => q[0] === x.id); return r ? x.n >= r[1] * 1.5 && x.n >= 3 : x.q; }).map(x => x.id); }
// 別的鎮的價（SHL_DATA.PRICES 各鎮行情 × 季節）
function xzPrices(id, here) {
  const out = [];
  for (const t in SHL_DATA.PRICES || {}) { if (t === here) continue; const v = SHL_DATA.PRICES[t][id]; if (v) out.push(`${(TW_NAME[t] || t).slice(0, 2)} ${Math.max(1, Math.round(v * seasonMult(id)))} 兩`); }
  return out.join('・');
}
const xzKaiDays = () => typeof flIs === 'function' && FLX.kaicheng && [-1440, 0, 1440].some(dt => flIs('kaicheng', S.t + dt));
// 明天要漲的（奇貨可居）
function xzRise(ids) { const out = []; for (const id of new Set(ids)) { const a = seasonMult(id), b = seasonMult(id, S.t + 1440); if (b / a >= 1.04) out.push(`${ITEMS[id].n} +${Math.round((b / a - 1) * 100)}%`); } return out.slice(0, 4); }
function xzTradeTop(e, sh) {
  const a = [];
  if (hasSk('yi_kan')) {
    const s = xzShort(sh).map(id => ITEMS[id].n).slice(0, 3), m = xzMany(sh).map(id => ITEMS[id].n).slice(0, 2), c = shopCash(sh), c0 = SHOP_CASH[sh];
    a.push(`掌櫃今天缺${s.length ? s.join('、') : '的不多'}${m.length ? `，${m.join('、')}多` : ''}${c0 ? (c < c0 * 0.4 ? '，手頭緊' : c > c0 * 1.5 ? '，手頭寬' : '') : ''}`);
  }
  if (hasSk('yi_h1')) { const r = xzRise((S.shops[sh] || []).map(x => x.id).concat(P.inv.map(x => x.id))); a.push(r.length ? `明天要漲：${r.join('、')}` : '明天沒什麼要漲'); }
  const t = xzTao(sh); if (t) a.push(t.ok ? `討了價：${ITEMS[t.id].n}${t.side === 'b' ? '−' : '+'}${XZ.TAO * 100}%` : '今天不讓了');
  if (hasSk('yi_h2') && xzS().seas !== xzSeason()) a.push('這季第一筆多讓一成');
  return a.length ? `<br><span class="xz">${esc(a.join('；'))}</span>` : '';
}
const xzSeason = () => `${SHL_TIME.yearOf(S.t)}:${SHL_TIME.seasonOf(S.t)}`;
{ const TP0 = tradePanel; tradePanel = function (e) {
  TP0(e); const pn = PANEL; if (!pn || pn.e !== e) return; const sh = shopOf(e);
  const r0 = pn.render;
  pn.render = function () {
    const r = r0.call(this), it = this.cur && this.cur();
    let top = xzTradeTop(e, sh);
    if (it && (hasSk('yi_hang') || (hasSk('yi_h2') && xzKaiDays()))) { const p = xzPrices(it.id, townHere() && townHere().id); if (p) top += `<br><span class="xz">行情・${esc(ITEMS[it.id].n)}：${esc(p)}</span>`; }
    if (top) r.body = r.body.replace('</p>', top + '</p>');
    if (it && hasSk('yi_tao') && !SHOPS[sh].dark) {
      const t = xzTao(sh), side = this.sel[0];
      const b = optHTML({ act: 'xz_tao', label: '討價', extra: t ? (t.ok ? '今天讓過了' : '今天不讓') : `成 ${Math.round(xzTaoP(e) * 100)}%・一家一天一次`, dis: !!t || (side === 's' && !sellPrice(e, it)) });
      r.body = r.body.replace('</div></div><div class="gfoot">', b + '</div></div><div class="gfoot">');
    }
    return r;
  };
  pn.on.xz_tao = function () { const it = this.cur(); if (!it) return; xzHaggle(e, this.sel[0], it.id); this.msg = ''; };
  renderPanel();
}; }
// 買：賒（熟店）、大宗、包圓、開秤那天；記在錢四海那裡的買賣額
function xzSheOk(e) {
  if (!hasSk('yi_she') && !hasSk('shuo_bao')) return 0;
  if (!e || e.k !== 'npc' || typeof tyNamed !== 'function' || !tyNamed(e) || tyC(e.def) || tyDebt(e.def) || xzS().noShe[e.def]) return 0;
  const f = tyFam(e.def), T = TY_REL.TIERS, she = hasSk('yi_she'), bao = hasSk('shuo_bao');
  const need = she ? (bao ? T.nod : T.known) : T.known;   // 做保：老交情 → 熟人；有賒：熟人 → 點頭之交
  if (f < need) return 0;
  return she ? (bao ? XZ.SHE.bao : XZ.SHE.n) : TY_REL.CREDIT.n;
}
function xzBonus(e, sh, k, sum, emptied, short) {
  const why = []; let pct = 0;
  if (k >= 5 && hasSk('yi_da')) { pct += XZ.DA; why.push('大宗'); }
  if ((emptied || short) && hasSk('yi_bao')) { pct += XZ.BAO; why.push('包圓'); }
  if (hasSk('yi_h2') && xzS().seas !== xzSeason()) { pct += XZ.KAI; why.push('這季頭一筆'); }
  xzS().seas = xzSeason();
  return { n: Math.floor(sum * pct), why };
}
{ const B0 = buy; buy = function (e, i, n) {
  const sh = shopOf(e), st = sh && S.shops[sh], row = st && st[i]; if (!row || canTrade(e)) return B0(e, i, n);
  const p = buyPrice(e, row.id, row.q), n0 = row.n, id = row.id;
  // 賒：銀兩不夠一件、熟店、差的在上限內（ties.js 自己的 10 兩老交情賒帳先讓它做）
  const cap = xzSheOk(e), short = p - P.gold;
  if (short > 0 && cap && short <= cap && !(tyCreditOk(e) && short <= TY_REL.CREDIT.n)) {
    P.gold += short; const r = B0(e, i, 1); if (r) { P.gold -= short; return r; }
    tyS().debt[e.def] = { n: short, due: day() + XZ.SHE.days, xz: 1 };
    log(`${eName(e)}在帳上記了一筆：賒你 ${short} 兩，第 ${day() + XZ.SHE.days} 日前還。`, 'good'); say(e, '「熟人，先記帳上。」');
    xzS().seas = xzSeason(); return '';
  }
  const r = B0(e, i, n); if (r) return r;
  const k = n0 - (st.includes(row) ? row.n : 0), sum = p * k; if (k <= 0) return r;
  if (e.def === 'np_qian') xzS().qian += sum;
  const b = xzBonus(e, sh, k, sum, !st.includes(row) && k >= 2, false);
  if (b.n > 0) { P.gold += b.n; S.cash[sh] = Math.max(0, shopCash(sh) - b.n); log(`${b.why.join('、')}：${DEF[e.def].n}讓你 ${b.n} 兩。`, 'good'); UI.refresh(); }
  void id; return r;
}; }
{ const S0 = sell; sell = function (e, idx, n) {
  const sh = shopOf(e), it = P.inv[idx]; if (!it || !sh || canTrade(e)) return S0(e, idx, n);
  const p = sellPrice(e, it), n0 = it.n, id = it.id, stolen = !!it.st, short = xzShort(sh).includes(id), g0 = P.gold;
  const r = S0(e, idx, n); if (r || P.gold <= g0) return r;
  const k = P.inv[idx] === it ? n0 - it.n : n0, sum = P.gold - g0; void p;
  if (stolen && SHOPS[sh].fence) xzS().fence += k;
  if (e.def === 'np_qian') xzS().qian += sum;
  const b = xzBonus(e, sh, k, sum, false, short);
  if (b.n > 0) { const pay = Math.min(b.n, shopCash(sh)); P.gold += pay; S.cash[sh] -= pay; if (pay) log(`${b.why.join('、')}：${DEF[e.def].n}多給你 ${pay} 兩。`, 'good'); UI.refresh(); }
  return r;
}; }

/* ======================================================================
 * 探聞：傳聞的真假與判斷、標地圖、多聽一段、套話、記人、風聲、耳目
 * ====================================================================== */
const XZ_JUDGE0 = Object.assign({}, RUMOR_JUDGE);
// 假的（放出來的餌：說的那一帶根本沒有）或過時的（早過了日子的舊聞）
function xzFakeRumor() {
  const f = window.XZ_FAKE; if (f !== undefined) window.XZ_FAKE = undefined;
  if (f === false || (f === undefined && (window.ACT_FAST || rnd() >= XZ.FAKE_P || !onWild()))) return null;   // 測試（ACT_FAST）預設不放：別支測試問傳聞時不被一成的餌搶走（同 feelTest）
  const N = S.npc, d = day(), old = N.heard.filter(r => (r.kind === 'vein' || r.kind === 'beast') && d - r.d > RM.days && !r.fake);
  if (old.length && rnd() < 0.4) { const o = pick(old), r = { d, kind: o.kind, text: o.text, a: o.a, fake: 'old' }; N.heard.push(r); if (N.heard.length > 30) N.heard.shift(); return r; }
  const kind = pick(['vein', 'beast']), id = pick(RM.kinds[kind].nodes.filter(areaOfId)), a = id && areaOfId(id); if (!a) return null;
  const r = { d, kind, text: RM.kinds[kind].text[0].replace('{n}', a[0]), a: a[0], fake: 'bait' }; N.heard.push(r); if (N.heard.length > 30) N.heard.shift();
  return r;
}
// 聽話聽音：判斷不一定對（熟練越高越準）；順藤摸瓜：假的一定標出來。寫進 RUMOR_JUDGE，npcs.js 印傳聞時照這一則的 kind 讀
function xzJudge(r) {
  if (!r) return;
  let t;
  if (r.fake && hasSk('tan_h1')) t = r.fake === 'old' ? '是舊聞——這事早過了日子，現在去只會撲空' : '是餌——說得太順、太巧，像是有人故意放出來的';
  else {
    const acc = clamp(0.6 + profLv('tan') * 0.005, 0.6, 0.92), right = xzRoll() < acc, real = right ? !r.fake : !!r.fake;
    t = real ? (XZ_JUDGE0[r.kind] || '聽著像真的——好幾個人都這麼說。') : '聽著懸——細處對不上，別全信';
  }
  r.judge = t; RUMOR_JUDGE[r.kind] = t;
}
// 到了假傳聞說的那一帶：說一聲是訛傳（舊聞），不讓人白找
function xzFakeTick() {
  if (!S || !P || !S.npc || !onWild()) return;
  const a = areaAt(P.x, P.y); if (!a) return;
  for (const r of S.npc.heard) {
    if (!r.fake || r.told || r.a !== a[0] || day() - r.d > RM.days * 2 || S.npc.fx.some(f => f.k === r.kind && f.a === r.a)) continue;
    r.told = 1;
    log(r.fake === 'old' ? `${a[0]}這一帶找了一圈，傳聞說的早不見了——看來是舊聞，過了日子。` : `${a[0]}這一帶找了一圈，什麼也沒有——看來是訛傳。`, 'sys');
  }
}
{ const TK0 = tickPlayer; tickPlayer = function (o) { TK0(o); if (!P._away) xzFakeTick(); }; }
let XZ_LASTR = null;
{ const R0 = rumorNew; rumorNew = function () { const r = xzFakeRumor() || R0(); if (r) { xzJudge(r); XZ_LASTR = r; } return r; }; }
// 最後一回：聽來的地方標在地圖上（富脈標到那一格，其餘標那一帶）
function xzMarkRumor(r0) {
  const r = XZ_LASTR; if (!r || r === r0 || !hasSk('tan_h2')) return;
  const f = r.kind === 'vein' && !r.fake && S.npc.fx.find(x => x.k === 'vein' && x.a === r.a);
  if (f) gdSetTgt({ m: 'wild', x: f.x, y: f.y, n: r.a + '的富脈' }); else if (r.a) gdSetTgt({ a: r.a });
}
{ const H0 = hearRumor; hearRumor = function (e) { const r0 = XZ_LASTR, v = H0(e); xzMarkRumor(r0); return v; }; }
{ const C0 = rumorChat; rumorChat = function () { const r0 = XZ_LASTR, v = C0(); if (v) xzMarkRumor(r0); return v; }; }
// 多聽一段：圍爐、洗衣埠、茶攤
const xzOneMore = () => { const r = rumorNew(); return r ? r.text : typeof s3GossipPick === 'function' ? s3GossipPick()[1] : ''; };
if (typeof seHearthTales === 'function') { const H0 = seHearthTales; seHearthTales = function () {
  const n = H0(); gainProf('tan', 3);
  if (!hasSk('tan_duo')) return n; const t = xzOneMore(); if (!t) return n;
  log(`爐邊又有人接了一段：${t}`, 'npc'); return n + 1;
}; }
if (typeof s3Hear === 'function') { const H0 = s3Hear; s3Hear = function (go) {
  const w0 = s3S().wash, r = H0(go);
  if (go && s3S().wash === gday() && w0 !== gday()) { gainProf('tan', 3); if (hasSk('tan_duo')) { const t = s3GossipPick()[1]; log(`旁邊的婆子又補了一句：「${t}」`, 'good'); } }
  return r;
}; }
if (typeof teaDrink === 'function') { const T0 = teaDrink; teaDrink = function (e) {
  const g = P.gold, r = T0(e); if (P.gold < g && hasSk('tan_duo')) { const t = xzOneMore(); if (t) log(`鄰桌的茶客壓低了聲音：${t}`, 'npc'); }
  return r;
}; }
if (typeof seTale === 'function') { const T0 = seTale; seTale = function (go) { const t0 = seS().tale, r = T0(go); if (go && seS().tale !== t0) { xzS().tale++; gainProf('tan', 3); } return r; }; }
// 套話：一定吐一條（傳聞 → 鎮上的閒話 → 他喜歡什麼）；交情淺的起疑
function xzTaoWhy(e) { return e.xzTao === day() ? '今天問過他了' : ''; }
function xzTaoTalk(e) {
  if (xzTaoWhy(e)) return `${eName(e)}：「你今天問得夠多了。」`;
  e.xzTao = day(); gainProf('tan', 3);
  const r = rumorNew(); let t;
  if (r) t = `${eName(e)}左右看了看：「${r.text}」${hasSk('tan_25') && r.judge ? `（${r.judge}）` : ''}`;
  else if (typeof s3GossipPick === 'function') t = `${eName(e)}壓低聲音：「${s3GossipPick()[1]}」`;
  else { const g = AFF_GIFT[e.def]; t = g ? `${eName(e)}說漏了嘴：他最近想要${ITEMS[g[0]].n}。` : `${eName(e)}想了半天，只說了些天氣。`; if (g) (e.know || (e.know = {}))[g[0]] = (e.know || {})[g[0]] || 6; }
  log(t, 'good');
  if ((e.aff || 0) < 20 && xzRoll() < 0.4 - xzJie(e)) { e.aff = (e.aff || 0) - 3; UI.emote(e, '……'); log(`${eName(e)}狐疑地看了你一眼：「你打聽這些做什麼？」（好感 −3）`, 'bad'); t += '\n（他起了疑心，好感 −3）'; }
  return t;
}
// 耳目：客棧掌櫃那裡安排
function xzEarSet(e) {
  const T = townHere(); if (!T || !hasSk('tan_er')) return '';
  if (P.gold < XZ.EAR.fee) return log('銀兩不夠。', 'bad'), '銀兩不夠。';
  P.gold -= XZ.EAR.fee; const x = xzS(), same = x.ear && x.ear.town === T.id && x.ear.until >= day();
  x.ear = { town: T.id, n: T.name, until: (same ? x.ear.until : day()) + XZ.EAR.days };
  const t = `${eName(e)}收了 ${XZ.EAR.fee} 兩，朝跑堂的努努嘴：「${T.name}的事，每天一早有人捎給你。」（到第 ${x.ear.until} 日）`;
  log(t, 'good'); return t;
}
function xzEarNews(town) {
  const out = [], e = evtNow();
  if (e && EVT_DEFS[e.key].towns(e).includes(town)) out.push(`${EVT_DEFS[e.key].n}到了「${evtStage(e).n}」`);
  for (const [id, n] of typeof S3_PRICE !== 'undefined' ? S3_PRICE : []) { if (!ITEMS[id]) continue; const m = seasonMult(id); if (m >= 1.1) out.push(`${n}貴了（${Math.round((m - 1) * 100)}%）`); else if (m <= 0.92) out.push(`${n}便宜`); }
  if (S.towns && typeof twOf === 'function' && twOf(town)) { const t = twOf(town), nw = t.news && t.news[0]; out.push(`市面${twPT(t.P)}、街面${twOT(t.O)}`); if (nw && day() - nw.d <= 1) out.push(nw.t); }
  out.push(P.wanted > 0 ? `衙門口還貼著你的告示（通緝 ${P.wanted}）` : '衙門口沒有你的告示');
  return out.join('；');
}
function xzEarTick() {
  const x = P && P.xz, ear = x && x.ear; if (!ear) return;
  if (day() > ear.until) { x.ear = null; log(`${ear.n || TW_NAME[ear.town]}的耳目錢到期了，沒再捎話來。`, 'sys'); return; }
  log(`耳目（${ear.n || TW_NAME[ear.town]}）捎來口信：${xzEarNews(ear.town)}。`, 'sys');
}
// 風聲：明天開始的大事件（evt.js 的擲骰是照日子算的，挪到明天先擲一次就知道）、獸潮
const XZ_FENG = {
  flood: '河邊的老人說上游的雪化得急，明天怕要漲水。', drought: '井繩一天比一天放得長，有人說明天起就要缺水了。',
  plague: '{town}那邊有人咳得止不住，聽說明天藥鋪門口要排長龍。', king: '獵戶說山裡的獸躁得反常，像是有什麼大東西明天要下山。',
  feud: '岔口斷路幫的兩個頭目昨夜喝酒摔了碗，明天怕要動刀。', snow: '雪封了山路，{town}的糧車進不來，明天怕要搶糧。',
  tide: '渡陰關外紅霧壓得低，守關的說明天怕有獸潮撲關。'
};
function xzForecast() {
  if (!S.evt) return null;
  const X = evtS(), d = day() + 1; if (X.cur || d < X.gap || evtRandOff() || (typeof tournOn === 'function' && tournOn())) return null;
  const t0 = S.t; S.t += 1440;
  try { for (const k in EVT_DEFS) { const t = EVT_DEFS[k].roll(d); if (t) return { k, t }; } } catch (x) { return null; } finally { S.t = t0; }
  return null;
}
function xzFengTick() {
  const f = xzForecast(), D = f && EVT_DEFS[f.k];
  if (D) log(`風聲：${(XZ_FENG[f.k] || `{town}那邊明天怕要出事（${D.n}）。`).replace('{town}', TW_NAME[f.t] || f.t)}`, 'sys');
  const w = S.tide; if (w && !w.end && w.next === day() + 1) log('風聲：枯骨獸徑那頭的狼嚎了一夜，明天怕有獸潮。', 'sys');
}
// 每天清晨：賒帳到期（不還的不再賒）、風聲、耳目
{ const DW0 = dawn; dawn = function () {
  if (S && S.ties && P && P.xz) for (const id in S.ties.debt) { const b = S.ties.debt[id]; if (b.xz && b.due < day()) { P.xz.noShe[id] = 1; log(`${DEF[id] ? DEF[id].n : id}的帳拖過了期限：往後他不再賒給你。`, 'bad'); } }
  DW0();
  if (!S || S.over || !P) return;
  if (hasSk('tan_feng')) xzFengTick();
  if (hasSk('tan_er')) xzEarTick();
}; }
// 記人：見過的人，名牌小卡多一行
const XZ_JOB = { hunter: '打獵的', herb: '採藥的', miner: '挖礦的', soldier: '當兵的', trader: '做買賣的', drifter: '跑江湖的', guard: '當差的', smith: '打鐵的', farmer: '種田的', kid: '孩子' };
function xzKnow(e) {
  const d = DEF[e.def] || {}, a = [];
  const job = d.shop && SHOPS[d.shop] ? SHOPS[d.shop].n + '的' : d.guard ? '鎮衙當差的' : XZ_JOB[d.job] || ''; if (job) a.push(job);
  const af = typeof affilOf === 'function' ? affilOf(e) : ''; if (af) a.push(`跟${af}一夥`);
  const tp = typeof temperOf === 'function' && temperOf(e); if (tp) a.push(`性情${SHL_DATA.FOLK.TEMPER[tp] || tp}`);
  const g = AFF_GIFT[e.def]; if (g && ITEMS[g[0]]) a.push(`回禮常送${ITEMS[g[0]].n}`);
  return a.join('・');
}
{ const TC0 = talkCardWho; talkCardWho = function (e) {
  const h = TC0(e); if (!e || e.k !== 'npc' || !hasSk('tan_ji') || !(P.xz && P.xz.met[e.def])) return h;
  const t = xzKnow(e); return t ? h.replace(/<\/div>$/, `<div class="st xzm">記得：${esc(t)}</div></div>`) : h;
}; }

/* ======================================================================
 * 對話輪盤：套話、耳目
 * ====================================================================== */
{ const TO0 = talkOpts; talkOpts = function (e, sub, atk) {
  const o = TO0(e, sub, atk); if (e.k !== 'npc' || e.st === 's' || e.down) return o;
  if (sub === 1 && hasSk('tou_mo')) { const s = o.find(x => x.act === 'steal'), b = xzBest(e); if (s && b) s.extra = (s.extra ? s.extra + '・' : '') + '最值錢：' + b; }
  if (sub) return o;
  const d = DEF[e.def] || {};
  if (hasSk('tan_tao') && !isKid(e) && !d.guard) { const w = xzTaoWhy(e); o.push({ act: 'xz_tao', label: '多問一句', extra: w || `套話${(e.aff || 0) < 20 ? '・交情淺，可能起疑' : ''}`, dis: !!w }); }
  if (hasSk('tan_er') && d.inn && townHere()) { const x = xzS(), on = x.ear && x.ear.until >= day(); o.push({ act: 'xz_ear', label: '養個耳目', extra: `${XZ.EAR.fee} 兩・${XZ.EAR.days} 天${on ? `・現在在${x.ear.n || TW_NAME[x.ear.town]}（到第 ${x.ear.until} 日）` : ''}`, dis: P.gold < XZ.EAR.fee }); }
  return o;
}; }
{ const IP0 = interactPanel; interactPanel = function (e, line) {
  IP0(e, line);
  if (e && e.k === 'npc' && P && P.xz && !e.down) { if (!P.xz.met[e.def]) P.xz.met[e.def] = day(); }
  if (!HEAD || HEAD.e !== e || !HEAD.on) return;
  HEAD.on.xz_tao = function () { this.line = xzTaoTalk(e); };
  HEAD.on.xz_ear = function () { this.line = xzEarSet(e) || lastLog(); };
}; }

/* ======================================================================
 * 說服：求情（盤查、拒馬、骰坊盯梢）、講理、借勢、做保、勸和、好說話
 * ====================================================================== */
// 講理：補罰金少兩成（fineOf 讀 LAW.GATE_FINE）
const xzLawDo = (f) => { if (!hasSk('shuo_li')) return f(); const g = LAW.GATE_FINE; LAW.GATE_FINE = g * 0.8; try { return f(); } finally { LAW.GATE_FINE = g; } };
const xzPleadP = (mode, g) => { const k = checkInfo(); let p = xzTalkP(0.3 - (mode === 'arrest' ? 0.15 : 0) - (k.felony ? 0.2 : 0), g); if (hasSk('shuo_li')) p = 1 - (1 - p) * (1 - p); return Math.min(0.92, p); };
{ const MO0 = meetOpts; meetOpts = function (mode) {
  return xzLawDo(() => {
    const o = MO0(mode), s = lawSt();
    if (hasSk('shuo_qiu') && (mode === 'fine' || mode === 'arrest') && s.xzPlead !== S.t && !o.some(x => x[0] === 'xz_plead')) {
      const g = S.ents.find(e => e.id === S.arrest);
      o.splice(1, 0, ['xz_plead', '說幾句', `求情・${pc(xzPleadP(mode, g))}・${mode === 'fine' ? '成了免罰' : '成了改補罰金'}`]);
    }
    return o;
  });
}; }
{ const MT0 = meetText; meetText = function (mode) { return xzLawDo(() => MT0(mode)); }; }
function xzPlead(g) {
  const s = lawSt(), mode = s.mode; gainProf('shuo', 6, 20);
  const ok = xzRoll() < xzPleadP(mode, g); s.xzPlead = S.t;
  if (ok) {
    if (mode === 'fine') { letGo(`你把前因後果說了一遍。${g ? eName(g) : '差役'}聽完擺擺手：「下不為例，走吧。」`, 'good'); save(); UI.refresh(); return; }
    log(`你低聲下氣地說了半天。${g ? eName(g) : '差役'}臉色緩下來：「補了罰金，這回就不拿你。」`, 'good');
    s.mode = 'fine'; S.arrest = g.id; return UI.arrest(g);
  }
  log(`${g ? eName(g) : '差役'}冷笑：「省省吧，留著到堂上說。」（妨礙公務，通緝 +）`, 'bad'); addW('obstruct');
  S.arrest = g.id; return UI.arrest(g);
}
{ const LC0 = lawChoose; lawChoose = function (act, g) {
  if (act === 'xz_plead') { S.arrest = null; return xzPlead(g); }
  if (act === 'talk' && (hasSk('shuo_li') || xzJie(g))) {
    const T = LAW.CHECK.talk, k = checkInfo(), p = talkP(k.dw, k.felony), p2 = Math.min(T.hi, (hasSk('shuo_li') ? 1 - (1 - p) * (1 - p) : p) + xzJie(g)), a = T.a;
    T.a = a + (p2 - p); try { return xzLawDo(() => LC0(act, g)); } finally { T.a = a; }
  }
  return xzLawDo(() => LC0(act, g));
}; }
// 講理：自首時案子算輕兩成（坐牢天數照這個算；撈人的錢也跟著少）
{ const LA0 = lawArrest; lawArrest = function (o) {
  if (!(o && o.surrender && hasSk('shuo_li'))) return LA0(o);
  const s = lawSt(), w = s.w; s.w = Math.round(w * 0.8 * 100) / 100; log('你把事情一五一十講清楚，書辦在案卷上改輕了兩成。', 'good');
  try { return LA0(o); } finally { if (s.w === Math.round(w * 0.8 * 100) / 100) s.w = w; }
}; }
// 做保：撈人的錢 −25%（rescueCost 是函式宣告，rescueOk、rescue 都照名字叫）
{ const RC0 = rescueCost; rescueCost = function (id, C) { const n = RC0(id, C); return hasSk('shuo_bao') && typeof n === 'number' ? Math.ceil(n * 0.75) : n; }; }

// 拒馬（窮奇寨守卡）：求情一次；勸和一次（勸和是另一種說法，不用花錢、不用動手）
if (typeof qqTollHead === 'function') { const Q0 = qqTollHead; qqTollHead = function (g) {
  Q0(g); if (!HEAD || HEAD.e !== g || qqFree()) return;
  const r0 = HEAD.rows, s = qqS();
  HEAD.rows = function () {
    const r = r0.call(this); if (qqFree()) return r;
    if (hasSk('shuo_qiu') && s.xzQiu !== day()) r[0].splice(1, 0, { act: 'xz_plead', label: '說幾句', extra: `求情・${pc(xzTalkP(0.2, g))}・成了今天免錢過・不成多收一倍` });
    if (hasSk('shuo_he') && s.xzHe !== day()) r[0].splice(1, 0, { act: 'xz_he', label: '勸和', extra: `${pc(xzTalkP(0.35, g))}・成了不用給錢也不用打・一天一次` });
    return r;
  };
  const pass = (t) => { s.paid = day(); s.lift = S.t + 30; headClose(); say(g, '「掀拒馬！」'); log(t, 'good'); qqBarSync(); UI.refresh(); };
  HEAD.on.xz_plead = function () {
    s.xzQiu = day(); gainProf('shuo', 5, 20);
    if (xzRoll() < xzTalkP(0.2, g)) return pass('你說家裡老娘病著，身上就剩這點錢。守卡的罵了句晦氣，擺手讓你過了。');
    const fee = qqToll() * 2; this.line = `「少來這套！今天收你 ${fee} 兩。」`;
    if (P.gold >= fee) { P.gold -= fee; pass(`守卡的不吃這套，你多給了一倍：${fee} 兩。`); } else { log('守卡的不吃這套。你身上的錢不夠他喊的價。', 'bad'); headRender(); }
  };
  HEAD.on.xz_he = function () {
    s.xzHe = day(); gainProf('shuo', 6, 20);
    if (xzRoll() < xzTalkP(0.35, g)) return pass('你遞了句好話，說往後常走這條路，交個朋友。守卡的打量你半天，讓人掀了拒馬。');
    this.line = '「交朋友？先交錢。」'; headRender();
  };
}; }
// 骰坊散場被盯梢的人堵住：求情（只給一成）、勸和（好聚好散）；不成他們動手
if (typeof tailMeet === 'function') { const M0 = tailMeet; tailMeet = function (e) {
  M0(e); if (!HEAD || HEAD.e !== e) return;
  const r0 = HEAD.rows, c = casX();
  HEAD.rows = function () {
    const r = r0.call(this);
    if (hasSk('shuo_qiu')) r[0].push({ act: 'xz_plead', label: '說幾句', extra: `求情・${pc(xzTalkP(0.3, e))}・成了只給一成・不成就打` });
    if (hasSk('shuo_he')) r[0].push({ act: 'xz_he', label: '勸和', extra: `${pc(xzTalkP(0.25, e))}・成了一文不給・不成就打` });
    return r;
  };
  const gone = (m, t) => { if (m) P.gold -= m; headClose(); log(t, 'good'); for (const x of tails()) { delete x.ebTail; x.casGone = 1; x.dead = 1; x.gone = 1; } S.ents = S.ents.filter(x => !(x.gone && x.dead && (x.def || '').startsWith('eb_t'))); c.tail = null; UI.refresh(); };
  const fight = (h) => { log('「給臉不要臉！」', 'bad'); h.on.eb_fight.call(h); };
  HEAD.on.xz_plead = function () { gainProf('shuo', 5, 20); if (xzRoll() < xzTalkP(0.3, e)) { const m = Math.floor(P.gold * WT.toll / 2); gone(m, `你苦著臉說手氣是借來的，賭本還要還人。他們拿了一成（${m} 兩）就走了。`); } else fight(this); };
  HEAD.on.xz_he = function () { gainProf('shuo', 6, 20); if (xzRoll() < xzTalkP(0.25, e)) gone(0, '你笑著說骰坊的老闆跟你是熟人，大家都是在關裡吃飯的。兩人互看一眼，悻悻地走了。'); else fight(this); };
}; }
// 鬥毆：勸和（坐下來喝一碗，不挨揍）
if (typeof STIR === 'object' && STIR.brawl && STIR.brawl.btn) { const BT0 = STIR.brawl.btn; STIR.brawl.btn = function (ev, e) {
  const o = BT0.call(this, ev, e); if (!o.length || !hasSk('shuo_he')) return o;
  const p = clamp(stTalk() + 0.25, 0.1, 0.95), cool = ev.d.cool > S.t;
  o.splice(1, 0, { ic: 'ui_talk', label: `勸和 ${stPc(p)}`, dis: cool, extra: cool ? '剛挨了罵，等一下再說' : '拉到桌邊各倒一碗・不成也不挨揍', fn: () => {
    gainProf('shuo', 6, 20);
    if (roll(p)) { shift('O', 0.5); S.npc.rfree = -1; stWin(e, '你把兩人拉到桌邊，各倒了一碗酒。罵了幾句，倒也坐下來喝了。', '和了'); for (const x of S.ents) if (x.sev === ev.key) x.sr = 'leave'; stirEnd(ev, 'ok'); }
    else { ev.d.cool = S.t + 30; log('兩人誰也不肯先坐下。你退開了，沒挨揍。', 'bad'); }
    endTurn();
  } });
  return o;
}; }
// 好說話（第一段只接了窮奇寨買路錢）：再接鎮西東口關的過路費
if (typeof zxTollStop === 'function') { const Z0 = zxTollStop; zxTollStop = function () {
  const r = Z0(); if (!r || !HEAD || !hasSk('shuo_25')) return r;
  const g = HEAD.e, fee = Math.ceil(ZX.toll / 2), r0 = HEAD.rows;
  HEAD.rows = function () { const rs = r0.call(this); const o = rs[0].find(x => x.act === 'zx_pay'); if (o) { o.extra = `${fee} 兩（好說話：講下來一半）・驗貨・今天進出不再收`; o.dis = P.gold < fee; } return rs; };
  HEAD.on.zx_pay = function () {
    if (P.gold < fee) { this.line = '「沒錢？那就在外頭待著。」'; return; }
    P.gold -= fee; zxS().paid = day(); zxS().warn = 1; headClose();
    say(g, '「……行吧，看你也不像帶貨的。」'); log(`你跟稅卒磨了幾句，交了 ${fee} 兩過路費（原本 ${ZX.toll} 兩）。今天進出不再收。`, 'sys'); UI.refresh();
  };
  headRender(); return r;
}; }
