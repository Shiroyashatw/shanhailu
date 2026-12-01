/* 《山海錄》世界人路與攔阻線（DEV-RENLU-W；依據 docs/specs/SPEC-EVIL.md v0.2 第 3、7.3–7.5、8.2、9、10.1–10.2 節）— 常數 D.RENLU、字串 D.RENLU_STR
 * 載入時掛上去（不改別人的檔）：動作類別（D.NPC.ACT）、帳頁、牙行打手、世間誌事件（EVS 尾端）、GD-31／GD-33 別名、破曉軍令「查人路」。
 * 要排在 js/casino.js 之後、js/npc.js 之前（EVS 用索引存檔：casino.js 先 push 兩個，本檔再接在後面）。規則在 js/renlu.js。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  D.RENLU = {
    // 四頭買主（7.1、7.3、7.4、9.4）：P 契價、n 人數、every 每幾日一單（rich：條件成立時）、win 窗口日數（九尾樓 null＝不限時）、route 押送走過的點
    BUYERS: {
      bing: { name: '白虎軍', P: 30, n: [4, 6], every: 3, everyRich: 2, win: 30, at: 'dy_tower', route: ['houxiang'], gone: 'sent' },
      jipin: { name: '拜裂教', P: 44, n: [3, 5], every: 5, everyRich: 3, win: 3, at: 'jiku', route: ['houxiang', 'GD-49', 'jiku'], gone: 'noreturn', extra: ['deserter'] },
      huangu: { name: '換骨樓', P: 38, n: [3, 5], every: 4, win: 7, at: 'houxiang', route: ['houxiang'], gone: 'vanish' },
      qinglou: { name: '九尾樓', P: 40, n: [2, 4], every: 4, everyRich: 3, win: null, at: 'houxiang', route: ['houxiang'], ransom: [80, 120], ransomDay: 30 },
    },
    // 9.1 出單：每日 0.5 × 九幽殿勢頭 / 50；勢頭 ≤20 牙行閉門（10.1）
    ORDER: { p: 0.5, ref: 50, shut: 20, camp: 0.8, foes: ['yh_thug', 'yh_thug'] },
    // 7.3 難民棚最小帳：補入 +2/日、上限 120；安頓（npc.js 每日 floor(camp/20)）也扣
    CAMP: { inflow: 2, cap: 120, floor: 60 },   // floor：低於這個數才補（定案十一 17 乙，DEV-14）
    // 7.5 渡陰關動態偏移：每人 O −0.3、P −0.1（九尾樓不扣 P）
    PULSE: { O: -0.3, P: -0.1 },
    // 9.2 盯梢：0.40 + 0.02 ×（身法 − 10）+ 0.004 × 閃躲；0.15 被打手發現
    WATCH: { a: 0.4, kShen: 0.02, kShan: 0.004, lo: 0.1, hi: 0.9, h: 3, spot: 0.15 },
    ASK: { cost: 5, h: 0.5 },
    // 9.3 攔截：贖＝契價 × n × 1.2；說服只對兵源單，照 SPEC-02 的說服公式 −0.1
    CUT: { ransom: 1.2, talk: -0.1, hunt: 10, power: -3, warlordRep: -2 },
    // 9.3、9.4 救下的報酬：破曉每人 10 兩、聲望 +1（每單最多 +5）；家鄉好感 +4；親屬謝禮 5–15 兩或一件家當
    REWARD: { silver: 10, rep: 1, repMax: 5, favor: 4, kin: [5, 15], kinItem: 0.3, items: ['tea', 'salt', 'bread', 'herb_zx'] },
    WINDOW: { bingRansom: 30, huanguFoes: ['deserter', 'deserter'], cultPower: -5 },
    // 7.5 尋人帖：30 日，親屬出 15 兩＋一件家當
    POST: { reward: 15, days: 30, max: 4 },        // max：板上同時開著的尋人帖（取值：不擠掉一般委託）
    // 9.5 揭發：1 張（中善、鎮衙賞 20、勢頭 −10、渡陰好感 +3）；累計 3 張牙行閉門 10 日；累計 5 張或 30 日內 2 次＝端窩
    EXPOSE: { at: ['hy_board', 'dy_board', 'yc_nest'], silver: 20, power: -10, favor: 3, shut3: 10, raid: 5, twice: 30, delay: 3 },
    // 9.6 端窩：三波；牙行閉門 30 日、勢頭設成 10；60 兩、破曉 +5、渡陰好感 +6、黑水勢頭 −5
    RAID: { waves: [['yh_thug', 'yh_thug'], ['yh_thug', 'yh_thug'], ['deserter']], shut: 30, power: 10, silver: 60, rep: 5, favor: 6, black: -5 },
    RUMOR: 70,                 // 10.1：勢頭 ≥70 每日一則「難民棚又少了人」
    ACTS: { traffic: 'adult', renlu_warn: 'care', renlu_redeem: 'care', rescue: 'care' },
  };

  // ================= 掛上去 =================
  if (D.NPC && D.NPC.ACT) Object.assign(D.NPC.ACT, D.RENLU.ACTS);
  // 世間誌事件：只接在尾端（用索引存檔）；rescued 救回、sent 被送往鎮西、vanish 再沒有人見過、noreturn 沒有回來、renqi 被賣進九尾樓
  if (D.NPC) ['rescued', 'sent', 'vanish', 'noreturn', 'renqi'].forEach((e) => { if (!D.NPC.EVS.includes(e)) D.NPC.EVS.push(e); });
  if (D.NPC_STR) Object.assign(D.NPC_STR.ev, { rescued: '被救回來了', sent: '被送往鎮西', vanish: '再沒有人見過', noreturn: '沒有回來', renqi: '被賣進九尾樓' });
  if (D.FAVOR_STR && D.FAVOR_STR.why) Object.assign(D.FAVOR_STR.why, { renlu_rescue: '救回被帶走的人', renlu_warn: '提醒難民', renlu_expose: '揭發牙行', renlu_raid: '端了牙行' });
  D.ITEMS.ledger_page = { name: '帳頁', g: '帳', ic: 'parcel', wt: 0, stack: 9, type: 'quest', desc: '牙行帳本撕下的一頁：一排名字，一個買主，一個日子。交給鎮衙、破曉或鴉巢可以揭發。' };
  D.ENEMIES.yh_thug = Object.assign({}, D.ENEMIES.bandit, { name: '牙行打手', g: '打' });
  // GD-31 守關營房（開點前用關樓）、GD-33 關內難民棚（遺屬會掛在渡陰募兵處）
  if (D.SITE_ALIAS) Object.assign(D.SITE_ALIAS, { 'GD-31': ['duyin', 'dy_tower'], 'GD-33': ['duyin', 'dy_board'] });
  // 破曉軍令「查人路」：渡陰募兵處才有、有押送單時才出；攔下或救下一批就算做了，回營交差算當值、聲望 +2
  if (D.MIL && D.ROUTES.dawn) {
    D.MIL.OP_REP.renlu = 2;
    D.MIL_STR.op.renlu = { title: '查人路：攔下牙行的押送', note: '攔下或救下一批人' };
    D.ROUTES.dawn.jobs.push({ kind: 'mil', op: 'renlu', min: 0, w: 1.5, at: ['dy_board'], get off() { const R = window.SHL_RENLU; return !R || !R.live().length; } });
  }

  D.RENLU_STR = {
    panel: '人路', panelNote: '打聽、盯梢、攔截',
    title: '人路・{at}',
    text: '難民棚的名冊上，每天都有人的名字被劃掉。',
    none: '最近沒聽說牙行有單。',
    known: '牙行有一單在{stage}：買主像是{buyer}。',
    route: '押送在第 {day} 日夜裡，走 {route}。',
    stage: { gather: '湊人', move: '押送' },
    ask: '打聽人路', askNote: '{n} 兩・半個時辰', askGot: '酒客壓低聲音：牙行有一單在湊人，買主像是{buyer}。', askNone: '酒客搖頭：最近沒聽說。',
    watch: '盯梢', watchNote: '黑夜・3 小時・成功率 {p}%', watchDay: '天黑了才盯得住人。',
    watchOk: '你看清了湊人的牙郎：名冊上是{names}。押送在第 {day} 日夜裡，走 {route}。', watchMiss: '守了一夜，什麼也沒看清。', watchNone: '守了一夜，牙行今晚沒有動靜。',
    spotted: '牙行打手發現你了！', fight: '動手', fightNote: '牙行打手 ×2', run: '跑', runNote: '先走再說',
    warn: '提醒{name}', warnNote: '叫他去救苦棚躲幾天・輕善', warned: '{name}聽了，連夜收拾東西去了救苦棚。',
    cut: '攔下押送', cutText: '牙行的人押著一排低著頭的人走過來：{names}。',
    cFight: '打', cFightNote: '押送的人 ×{n}', cPay: '贖', cPayNote: '{n} 兩・押手收錢放人', cTalk: '說服', cTalkNote: '押手怕破曉・成功率 {p}%', cTalkFail: '押手啐了一口：「少管閒事。」',
    cFollow: '跟到底', cFollowNote: '不出手，看清交接點・帳頁 +2', followed: '你遠遠跟著，看清了交接的地方，順手撕下兩頁帳。人沒有救。',
    leave: '算了', leaveNote: '什麼也不做', let: '你沒有出手。',
    saved: '你救下了{names}。', home: '{name}回家了。',
    kinGift: '{name}的家人塞給你 {n} 兩，說什麼也要你收下。', kinItem: '{name}的家人塞給你一包{item}。',
    taken: '渡陰關又有人被帶走了：{names}。', handoff: '牙行交接了一單。',
    post: '尋人：{name}', postWhere: '下落不明・問關下的人',
    report: '回報救人', reportNote: '{n} 人・每人 {s} 兩', reported: '破曉的書記記下了救回的人：得銀 {n} 兩，破曉聲望 +{r}。',
    expose: '揭發牙行', exposeNote: '交出帳頁 ×1・中善', exposed: '帳頁遞了上去。官差翻了兩下，臉色變了：得銀 {n} 兩。',
    expose3: '牙行當家被揭發，官府貼了告示。牙行關門了。', exposeRaid: '破曉的人說：帳頁夠了，要端牙行，人手正在湊。',
    released: '破曉出面要人：{names}放回來了。',
    raid: '隨破曉端牙行', raidNote: '三波戰鬥', raidWave: '第 {n} 波：', raidWon: '牙行被端了。窗口裡的人全放了出來。得銀 {n} 兩，破曉聲望 +{r}。', raidLost: '破門沒有成功，破曉的人撤了。',
    redeem: '贖身・{name}', redeemNote: '{n} 兩', redeemed: '你付了 {n} 兩，{name}的契撕掉了。',
    bingRedeem: '贖人・{name}', bingNote: '{n} 兩給伍長', bingDone: '伍長收了錢，揮手讓{name}走了。',
    storm: '闖地下室', stormNote: '換骨樓的夥計 ×2', stormDone: '你打倒了夥計，把地下室裡的人帶了出來。',
    roster: '樓裡的人：{names}。', rosterNone: '',
    jiku: '你在祭窟最深處找到了被押來的人，把他們帶了出去。',
    rumor: '難民棚又少了人。',
    hunt: '九幽殿記下了你。',
    warlordMad: '白虎軍的伍長很不高興：那是軍裡要的人。',
    whyShut: '牙行關著門。',
  };
})();
