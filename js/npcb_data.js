/* 《山海錄》個人關係的資料（DEV-NPC-B1；依據 docs/specs/SPEC-NPC-B.md 第 3、10.1、10.2 節；Q1–Q8 取甲）
 * D.REL：常數（只放 B1 用到的；B2、B3 的 D.LEAD 不在這一包）。D.SEATS[*].relGive：3.8 表「誰能給什麼」（不改 npc_data.js 的既有欄）。
 * 須在 js/npc_data.js 之後載入。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.SEATS) return;

  D.REL = {
    CAP: 300, FAM_MAX: 50, QING: [-5, 9], CHOU_MAX: 9, TIE_AT: 3, DAY_CAP: 3,
    TIERS: { nod: 5, known: 15, old: 30 },
    CHOU_TIER: { rift: 1, feud: 3, blood: 6 },
    SRC: { meet: [1, 10], trade: [1, 25], quest: [2, 40], comrade: [1, 30], heal: 5, save: 10, master: 5 }, // [每次, 這個來源最多累到]
    QING_SRC: { quest: 1, questSeason: 2, heal: 1, healSevere: 2, save: 3 },
    BAD: { stealSeen: [2, -10], stealCaught: [3, -15], kinKill: 6, graveSeen: [3, -10], rob: [3, -10], kidnap: 6, creditLate: [2, -10] }, // [仇, 熟識]
    DECAY: { famIdle: 30, famEvery: 20, famFloorOld: 15, chouEvery: 40, chouKeep: 6 },
    PRICE: { known: 0.97, old: 0.95, rift: 1.10, feud: 1.20, blood: 1.25 }, PRICE_FLOOR: 0.90, // 下限同 SPEC-FAVOR 4.2（不含行會）
    CREDIT: { n: 10, days: 10 }, LODGE_GAP: 3, VOUCH: 0.25, VOUCH_CAP: 0.9, JAIL_CUT: 2,
    SPEND: { lodge: 1, intro: 1, teach: 2, vouch: 1 },
    VOUCH_OWE: 1,                                  // 作保之後你欠他：花掉 1 份之外再記 −1（驗收 6：熟人＋人情 1 → −1）
    INHERIT: { fam: 0.5, qing: 0.5, chou: 1 }, INHERIT_DAYS: 60,
    INFORM: { feud: 0.30, blood: 0.50 }, INFORM_GAP: 5, REVENGE: { p: 0.25, every: 30 },
    HEAL_REAL: 0.25,
    FLAG: { dirt: 1, master: 2, saved: 4, comrade: 8, taught: 16, intro: 32, wasOld: 64 }, // 64：到過老交情（熟識淡不破 15）
    LOG_MAX: 100,
    DAWN: ['seat_dy_recruit', 'seat_px_drill', 'seat_px_quarter', 'seat_px_medic', 'seat_px_runner'],
  };

  // 3.8 灰窯原第一批：intro 引薦哪個行會、teach 教哪個行會正式階的方子、inform 通風報信的內容、vouch 作保、lodge 借宿的睡法
  const GIVE = {
    seat_hy_apoth: { intro: 'xuanhu', teach: 'xuanhu' },
    seat_dy_apoth: { intro: 'xuanhu', teach: 'xuanhu' },
    seat_px_medic: { intro: 'xuanhu', teach: 'xuanhu', lodge: 'bunk' },
    seat_hy_smith: { intro: 'honglu', teach: 'honglu' },
    seat_dy_smith: { intro: 'honglu' },
    seat_hy_miner: { intro: 'yaobang', inform: 'rumor' }, // 暫掛，③ 人口系統重新分配：熟人每日多一則免費傳聞（原說書人、乞兒的 inform: 'rumor'）
    seat_hy_lizheng: { inform: 'hunter', vouch: true },
    seat_hy_clerk: { vouch: true },
    seat_dy_gate: { vouch: true, lodge: 'bunk' },
    seat_dy_recruit: { inform: 'tide', vouch: true },
    seat_dy_inn: { inform: 'crew', lodge: 'bunk' },
    seat_hy_inn: { lodge: 'bunk' },
    seat_yz_tea: { inform: 'rumor', lodge: 'nap' },
    seat_hy_shrine: { lodge: 'bunk' },
  };
  Object.keys(GIVE).forEach((id) => { if (D.SEATS[id]) D.SEATS[id].relGive = GIVE[id]; });

  D.REL_STR = {
    tab: '人情簿',
    head: '認得你的人：熟識看他跟你多熟，人情是他欠你幾份（負的是你欠他），仇是他恨你多深。只在「他本人」那裡有效。',
    tier: { none: '生人', nod: '點頭', known: '熟人', old: '老交情' },
    chou: { rift: '嫌隙', feud: '結怨', blood: '血仇' },
    mark: { known: '熟', old: '老', rift: '嫌', feud: '怨', blood: '仇' },
    k: { fam: '熟識', qing: '人情', chou: '仇' },
    why: { meet: '見面', trade: '交易', quest: '交委託', heal: '治好他的病', save: '救了他的命', comrade: '同袍點卯', master: '在他門下升階',
      steal: '偷他的店被看見', stealCaught: '偷東西被他當場抓到', kinKill: '你害了他的親人', grave: '盜他家的墳', rob: '你搶了他', kidnap: '你綁了他',
      creditLate: '賒帳沒還', decay: '久沒往來', inherit: '前人的交情', lodge: '借宿', intro: '替你引薦', teach: '教你方子', vouch: '替你作保' },
    vacant: '空缺',
    debt: '欠帳 {n} 兩（第 {due} 日前還）',
    btn: { lodge: '借宿', intro: '請他引薦', teach: '請他傳方子', repay: '還帳 {n} 兩' },
    sub: { lodge: '不收錢', lodgeSpend: '花 1 份人情', intro: '花 1 份人情・入門考驗減半', teach: '花 2 份人情' },
    log: {
      met: '{who}記得你了。',
      tier: '{who}跟你成了{tier}。',
      chou: '{who}跟你{tier}了。',
      heal: '這位病患是鎮上的{who}。他記下了這份情。',
      save: '你救下的是{who}。他說這條命欠你的。',
      credit: '{who}說：「先記帳上，十日內還。」（賒 {n} 兩，第 {due} 日前還）',
      repay: '還了{who}的帳 {n} 兩。',
      late: '欠{name}的帳沒還，交情變差', lateTier: '欠{name}的帳沒還，交情降為{tier}',   // UIC-T1：B25b／B25a（STRINGS-UI-C）
      lodge: '{who}讓你在他那裡睡了一夜，沒收錢。疲累清零、寒意退盡、生命 +30。',
      nap: '{who}讓你在長凳上歇了兩個小時，沒收錢。疲累 −20。',
      lodgeNo: '{who}看了你一眼：「今晚不方便。」',
      intro: '{who}答應替你在{guild}說句話：入門考驗減半。',
      teach: '{who}把「{name}」的方子傳給了你。',
      teachNone: '{who}會的方子，你都會了。',
      vouch: '{who}出面替你作保。這份情你欠下了。',
      jail: '{who}替你說了情，刑期少 {n} 日。這份情你欠下了。',
      inform: '（{who}悄悄跟你說）{text}',
      informOn: '{who}朝門外使了個眼色。巡邏的人進來了。',
      revenge: '路上有人攔住你。是{who}找來的人。',
      revengeSelf: '{who}親自帶著刀在路上等你。',
      dead: '{who}過世了。他還欠你一份情。',
      gone: '{who}搬走了。',
    },
    inform: {
      hunter: '最近有賞金獵人在打聽你。',
      tide: '明天山裡要出事，守線要徵人。',
      crew: '這兩天官道不太平。',
    },
    informTitle: '有人告發',
    revengeTitle: '仇家攔路',
    rumorNo: '{who}不肯跟你多說一句。',
  };

  // ================= DEV-NPC-B2：介入與換人事件（SPEC-NPC-B 第 4、5、6、10 節；B3 的玩家上位欄位不在這一包） =================
  D.LEAD = {
    TEMPERS: ['yan', 'kuan', 'tan', 'lian'],     // 嚴、寬、貪、廉
    TEMPER_TRAIT: { 冷臉: 'yan', 愛笑: 'kuan', 精於算計: 'tan', 沉默: 'lian' }, TEMPER_TRAIT_MULT: 2,
    TEMPER_DAWN: { yan: 1.5, kuan: 1, tan: 0.5, lian: 1.5 },
    FX: {
      seat_hy_lizheng: { town: 'huiyao', yan: { O: 2, P: -1 }, kuan: { P: 1, O: -1 }, tan: { O: -1, tax: 0.95 }, lian: { tax: 1.05 } },
      seat_dy_recruit: { town: 'duyin', yan: { O: 1, P: -1 }, kuan: { O: -1, P: 1 }, tan: { O: -1 }, lian: { O: 1 } },
      seat_yb_head: { ore: 'hy_smith', tan: { ore: 0.95 }, lian: { ore: 1.05 } },
    },
    VACANT: { O: -1 },
    LEADS: ['seat_hy_lizheng', 'seat_dy_recruit', 'seat_yb_head', 'seat_dy_star', 'seat_crow_head'], // 6.1 首領位
    EXAM: [
      { id: 'star', season: 0, day: 25, at: 'dy_market', seats: ['seat_hy_star', 'seat_dy_star', 'seat_yz_peddler'], gift: true },
      { id: 'dawn', season: 1, day: 27, at: 'px_board', seats: ['seat_dy_recruit', 'seat_px_drill', 'seat_px_quarter', 'seat_px_medic', 'seat_px_runner'], gift: false },
      { id: 'hyboard', season: 2, day: 25, at: 'hy_board', seats: ['seat_hy_lizheng', 'seat_hy_keeper'], odd: ['seat_crow_head'], gift: true },
      { id: 'dytower', season: 3, day: 20, at: 'dy_tower', seats: ['seat_dy_smith', 'seat_dy_inn', 'seat_dy_gate'], gift: true },
    ],
    ELECT: [{ id: 'yaobang', seat: 'seat_yb_head', season: 2, day: 25, every: 2, at: 'hy_shrine' }],
    NOTICE: 30, WINDOW: 7,
    SCORE: { holder: 50, rnd: 10, chal: { field: 44, mid: 42, head: 38 }, deputy: 2, rec: 5,
      temperElect: { kuan: 3, lian: 3, yan: -3, tan: -3 }, giftPer: 10, giftMax: 6, canvass: [2, 10], speakMax: 2, feud: -5, blood: -8 },
    UNSEATED: { leave: 0.5 },
    DAWN_GIFT_REP: -2,                           // 5.4：破曉的考績不收禮，送了聲望 −2
    // 4.2 夜裡上門：22:00–04:59；在場機率
    NIGHT: [1320, 300], PRESENT: { shut: 0.3, deputy: 0.6, allDay: 1.0 },
    OFFICIAL: ['seat_hy_lizheng', 'seat_hy_clerk', 'seat_dy_gate', 'seat_hy_keeper', 'seat_dy_recruit', 'seat_px_drill', 'seat_px_quarter', 'seat_px_medic', 'seat_px_runner'],
    // 4.3 揭發
    EXPOSE: { base: 0.5, known: 0.15, rep: [10, 0.1], ledger: 0.1, long: [240, -0.1], lo: 0.2, hi: 0.9, jail: 0.6, favor: 2, kin: 2, failFam: -5, bite: 0.3, mailDays: 10 },
    CROW: { rep: 6, cost: 5, list: 4 }, LEDGER_P: 0.2,
    // 4.4 送禮
    GIFT: { small: 5, smallFam: 2, smallGap: 10, bigGap: 10, big: { field: 20, mid: 40, head: 80 }, p: { tan: 0.95, kuan: 0.80, yan: 0.50, lian: 0.20 }, yanFam: -3, report: 0.3, seen: 0.3 },
    // 4.5 舉薦：外派位補位時被舉薦的居民 50%，每花上級 1 份人情 +15%，最多花 2 份
    REC: { p: 0.5, per: 0.15, max: 2, fam: 15, met: 3 },
  };
  // 10.2 職位加欄：lead 首領位、up 揭發與舉薦的上級（存上級所在的建築＝告發入口；'mail:star' 是寄信給總櫃）、exam 換人事件批次
  const UP = { dy_market: ['seat_hy_star', 'seat_yz_peddler', 'seat_hy_star_dep', 'seat_dy_star_dep'], 'mail:star': ['seat_dy_star'],
    px_board: ['seat_hy_lizheng', 'seat_hy_clerk', 'seat_dy_recruit', 'seat_px_drill', 'seat_px_quarter', 'seat_px_medic', 'seat_px_runner'], dy_tower: ['seat_dy_smith', 'seat_dy_inn'],
    hy_board: ['seat_hy_inn', 'seat_hy_inn_dep', 'seat_yz_tea', 'seat_hy_apoth', 'seat_hy_apoth_dep', 'seat_dy_apoth', 'seat_hy_smith', 'seat_hy_smith_dep', 'seat_hy_shrine', 'seat_hy_keeper', 'seat_hy_leather'] };
  Object.keys(UP).forEach((b) => UP[b].forEach((id) => { if (D.SEATS[id]) D.SEATS[id].up = b; }));
  D.LEAD.LEADS.forEach((id) => { if (D.SEATS[id]) D.SEATS[id].lead = true; });
  D.LEAD.EXAM.forEach((E) => E.seats.concat(E.odd || []).forEach((id) => { if (D.SEATS[id]) D.SEATS[id].exam = E.id; }));
  D.LEAD.ELECT.forEach((E) => { if (D.SEATS[E.seat]) D.SEATS[E.seat].exam = E.id; });
  // 5.5：考績、推舉照 SPEC-EVT 7.2 登錄在 D.CAL_EVENTS（揭曉 12:00）；js/npcb2.js 聽 cal.event
  if (D.CAL_EVENTS) D.LEAD.EXAM.concat(D.LEAD.ELECT).forEach((E) => D.CAL_EVENTS.push({ id: 'npcb_' + E.id, kind: 'other', season: E.season, dayOfSeason: E.day, startMin: 720, durationH: 1, name: E.seat ? '窯首推舉' : '考績', gods: null, hooks: ['evt'] }));
  // 4.3 帳冊（偷他的店時拿到；帶 steal 記號，跟贓物一樣）
  if (D.ITEMS && !D.ITEMS.ledger) D.ITEMS.ledger = { name: '帳冊', g: '帳', wt: 1, stack: 1, type: 'mat', desc: '店裡的私帳，數目對不起來。拿去告發，比空口說話有用。' };
  if (D.NPC_STR) Object.assign(D.NPC_STR.cause, { exam: '考績落選', elect: '推舉落選' });
  // 4.2「夜裡上門」的選項：資料陣列，別的檔在載入時 push 一筆就會出現在面板上（DEV-HAND 的搶櫃、迷昏帶走照這樣加）
  //   { id, act（canTarget 的動作類別，沒登記的照 normal）, label, sub, run(p 對象, B 建築, here 他在不在（世界擲骰，同一晚固定）, bid) }；run 自己 K.commit()
  D.NIGHT_OPTS = D.NIGHT_OPTS || [];
  D.NIGHT_OPTS.unshift({ id: 'kill', act: 'kill', label: '下手', sub: '殺人・一場戰鬥', run: (p, B, here, bid) => window.SHL_NPCB2.nightKill(p, B, here, bid) });
  // B2 用到的關係數字（第 3 節表裡有、B1 沒放的）
  Object.assign(D.REL.BAD, { hurt: 6, exposed: 4, exposeFail: 2, unseated: 2, giftRefused: 1 });
  Object.assign(D.REL.SRC, { gift: 2, backed: 5 }); Object.assign(D.REL.QING_SRC, { gift: 1, backed: 2 });
  Object.assign(D.REL.SPEND, { speak: 1 }); D.REL.SPEAK = 3;
  Object.assign(D.REL_STR.why, { hurt: '你上門下手，他活了下來', exposed: '你告發了他', exposeFail: '你告發他沒告成', unseated: '你讓他落選', gift: '送禮', giftRefused: '退了你的禮',
    backed: '你舉薦他當上了', dirt: '知道他的把柄', rec: '替人舉薦', speak: '替人說話' });

  D.LEAD_STR = {
    temper: { yan: '嚴', kuan: '寬', tan: '貪', lian: '廉' },
    panel: '打點', panelText: '人情往來、上門、告發、舉薦，都在這裡。',
    night: '夜裡上門', nightNo: '屋裡沒有{who}的動靜，你白跑了一趟。', nightSeen: '有人看見了！', nightUnseen: '沒有人看見。',
    nightKill: '{who}倒下了。', nightHurt: '你撤了出來。{who}還活著，他認得你。',
    gift: { small: '小禮 {n} 兩', big: '大禮 {n} 兩', smallSub: '熟識 +2・十日一次', bigSub: '人情 +1・看他的性子・十日一次',
      smallOk: '{who}收下了你的心意。', bigOk: '{who}掂了掂分量，收下了。這份情他記著。', yanNo: '{who}把禮推了回來：「這個我不能收。」',
      lianNo: '{who}沉下臉把禮退了：「拿回去。」', report: '{who}把你送禮的事報了官。', seen: '送禮的事被旁人看見了。', gap: '才送過不久，再送就難看了。' },
    expose: { btn: '告發{who}', sub: '成功率 {p}%・他一定知道是你', ok: '告發成立。{who}{to}了。', fail: '查無實據。{who}照樣在任，他記下了這筆帳。',
      bite: '{who}反咬你一口：說你誣告。', mail: '信已寄往總櫃，十日後有回音。', to: { jail: '下了獄', wanted: '被通緝' }, mailBtn: '寄信告發{who}' },
    dirt: { colleague: '{who}跟你熟了，順口說溜了嘴：{them}手腳不太乾淨。', ledger: '這本帳冊記的是{them}的私帳，數目對不起來。', crowYes: '鴉衛遞來一張紙條：{them}手腳不乾淨。', crowNo: '鴉衛遞來一張紙條：{them}手腳乾淨。', crowBtn: '打聽：{who}', crowSub: '{n} 兩・只問手腳乾不乾淨' },
    rec: { btn: '舉薦{who}', spend: '舉薦{who}・花人情 {n}', sub: '出缺時有機會由他接任', ok: '你向上頭舉薦了{who}。', win: '{who}接任了{seat}。他說這份情記下了。' },
    exam: { name: { star: '天星考績', dawn: '破曉考績', hyboard: '灰窯鎮衙考績', dytower: '渡陰關樓考績', yaobang: '窯首推舉' },
      notice: '【告示】{place}：{name}定在第 {d} 日（{at}揭曉）。', pin: '{name}・第 {d} 日揭曉', pinSub: '{at}揭曉・{n} 個位子', result: '【{name}】{seat}：{who}{how}。',
      stay: '留任', win: '接任', none: '照舊', join: '舉薦{who}參選{seat}', joined: '你舉薦了{who}參選{seat}。', speak: '請人替他說話', speakOk: '{who}答應替他說句話。',
      giftBtn: '送禮（{n} 兩）', giftOk: '禮送到了。', dawnNo: '破曉的考績不收禮。這事傳開了，對你沒好處。', canvass: '拉票', canvassOk: '跑了一圈，有人點頭了。', canvassNo: '跑了一圈，沒人搭理。',
      cand: '你舉薦的人：{who}（{seat}）・加分 {n}' },
  };

  // ================= DEV-NPC-B3：玩家當首領（SPEC-NPC-B 第 7 節、10.1；Q1 甲：百夫長、窯首） =================
  Object.assign(D.LEAD.SCORE, { player: 25, win: 50, suspect: -10, featMax: 25, relMax: 12, rel: { known: 2, old: 3 } });
  Object.assign(D.LEAD, {
    // 7.2 資格；feat 任一項達到就算（百夫長：守住獸潮全三波 2 次或剿匪 1 次）；favor：地方好感（有 FAVOR 時）
    PLAYABLE: {
      seat_dy_recruit: { f: 'dawn', rank: 3, days: 30, rep: 60, karma: ['normal', 'good', 'yi'], wanted: 0, feat: [['mil:tide3:dawn', 2], ['clear_camp', 1]], favor: ['duyin', 'known'], at: 'dy_board' },
      seat_yb_head: { f: 'yaobang', rank: 2, days: 30, rep: 60, karmaNot: ['xiong'], wantedMax: 1, feat: [['probe:vein', 3]], favor: ['huiyao', 'known'], at: 'np_miner' },
    },
    // 7.3 玩家的功績（上限 featMax）與交情（上限 relMax；這些職位的現任跟你熟人 +2、老交情 +3）
    FEAT: {
      seat_dy_recruit: { rep: [60, 2, 10], top: [2, 6], fest: { 1: 5, 2: 3, 4: 1 }, camp: [2, 4] },
      seat_yb_head: { rep: [60, 2, 10], jobs: [30, 8], vein: [3, 7] },
    },
    REL_SEATS: { seat_dy_recruit: D.REL.DAWN, seat_yb_head: ['seat_hy_miner', 'seat_hy_smith', 'seat_hy_shrine'] }, // 赤石礦戶沒有職位，第一版不算
    PAY: { seat_dy_recruit: 60 }, FUND: { seat_dy_recruit: 40, skimCatch: 0.15, skimFire: 2, fireW: 5, buy: 1.1 }, // fireW：撤職時軍規妨礙 +5（obstruct 在軍規是 0，照 7.4 直接給數）
    DUES: { low: 15, mid: 25, high: 40 }, DUES_SUP: { low: 2, mid: 0, high: -3 },
    ORE: { low: 0.95, mid: 1.0, high: 1.05 }, ORE_SUP: { low: -3, mid: 0, high: 2 },
    SUP: { start: 60, floor: 30, perVisit: -10, task: -15, skim: -20, exposeP: 0.10, away: [20, 40], holderBase: 20, holderMult: 0.6, taxSide: 5 },
    EVERY: 10, COOL: 30, EVIL_DAYS: 30,
    // 7.4 政策（百夫長：嚴守、寬待＝6.3 表的嚴、寬；練兵＝破曉差事銀兩 +10%）、派差事（權重 ×2）、用人（下屬位出缺時挑人）
    POL: { seat_dy_recruit: ['yan', 'kuan', 'drill'] }, DRILL: 1.1,
    JOB: { seat_dy_recruit: { f: 'dawn', entry: 'dy_board', key: 'op', opts: ['clear', 'convoy', 'patrol'] }, seat_yb_head: { f: 'yaobang', key: 'item', opts: ['ore_fe', 'ore_cu', 'bog_iron', 'ore_xs'] } }, JOB_W: 2,
    UNDER: { seat_dy_recruit: ['seat_px_runner', 'seat_px_recruit'], seat_yb_head: ['seat_hy_miner'] }, CANDS: 2,
    // 7.4 每季一件事務（季初抽，10 日內處理）
    TASKS: { seat_dy_recruit: ['pay', 'desert', 'line'], seat_yb_head: ['cave', 'tax', 'wage'] }, TASK_DAYS: 10,
    TASK: { pay: 30, desertH: 4, desertRep: -2, caveH: 2, cavePay: 20, caveFavor: -2, wage: 30, wageCut: 30 },
    VISIT_H: 1,
  });
  D.NPC.ACT.appoint = 'normal'; D.NPC.ACT.muster = 'normal'; // 用人、點兵：孩童不在名單上（SPEC-CHILD）
  if (!D.NPC.EVS.includes('resign')) D.NPC.EVS.push('resign'); // 世間誌「卸任」（存檔用 EVS 的序號，只加在最後）
  if (D.NPC_STR) { D.NPC_STR.ev.resign = '卸任'; Object.assign(D.NPC_STR.cause, { lead_sup: '失了人心', lead_away: '久不到任', lead_fired: '剋扣被撤職', lead_exposed: '被告發撤職', lead_law: '犯了事', lead_quit: '離開了' }); }
  Object.assign(D.LEAD_STR.exam, { me: '自己報名：{seat}', meSub: '要過半（50 分）才當得上', meOk: '你報了名，參選{seat}。', meCand: '你自己參選{seat}・加分 {n}',
    tmpNotice: '【告示】{seat}出缺，臨時{kind}定在第 {d} 日（{at}揭曉）。', tmpKind: { exam: '考績', elect: '推舉' } });
  Object.assign(D.LEAD_STR.exam.name, { tmp_dawn: '臨時考績', tmp_yaobang: '臨時推舉' });
  D.LEAD_STR.p3 = {
    title: { seat_dy_recruit: '百夫長', seat_yb_head: '窯首' },
    held: '曾任{list}', take: '你當上了{seat}。', lose: '你卸下了{seat}的位子（{why}）。三十日內不能再參選。',
    why: { lead_sup: '支持的人散了', lead_away: '太久沒到任', lead_fired: '剋扣公費被查了兩次', lead_exposed: '有人告了你', lead_law: '你犯了事', lead_quit: '你離開了', exam: '考績落選', elect: '推舉落選' },
    btn: '首領事務', btnSub: '支持度 {sup}・下次{visit} 第 {d} 日', view: '{seat}事務',
    sup: '支持度 {sup}（低於 30 就保不住）', since: '第 {d} 日上任', nextVisit: '下次{visit}：第 {d} 日前', acting: '你太久沒到任，位子由人代理中。',
    visit: { seat_dy_recruit: '點兵', seat_yb_head: '議事' }, visitBtn: '{visit}（1 小時）', visitNo: '要在{at}才能{visit}。',
    mustered: '你點了一遍兵：{list}。', musterNone: '營裡沒什麼人。', talked: '你跟老礦工把礦上的事議了一遍。',
    visitMiss: '十日沒{visit}，底下的人有怨言（支持度 −10）。',
    pol: { yan: '嚴守', kuan: '寬待', drill: '練兵' }, polHead: '政策（一季改一次）',
    ore: { low: '壓價', mid: '照常', high: '抬價' }, oreHead: '礦價（一季改一次）', dues: { low: '低', mid: '中', high: '高' }, duesHead: '規費（一季改一次）',
    jobHead: '派差事（一季改一次）', jobNone: '不指定', op: { clear: '剿匪', convoy: '護送', patrol: '巡路' },
    fund: { aid: '撥進渡陰軍費', buy: '買軍需', skim: '私吞' }, fundHead: '公費（每 10 日 40 兩）',
    once: '這一季已經改過了。', set: '{head}：{v}。',
    pay: '{seat}的俸 {n} 兩。', aid: '公費 {n} 兩撥進了渡陰的軍費。', buy: '公費買了軍需：十日內破曉差事銀兩 +10%。', skim: '你把公費 {n} 兩收進了自己口袋。',
    caught: '上頭查帳，發現公費對不上（支持度 −20）。', dues: '收了規費 {n} 兩。',
    under: '用人：{seat}出缺', pick: '用{who}', picked: '你用了{who}當{seat}。',
    task: { pay: '新兵鬧餉', desert: '逃兵抓回來了', line: '守線徵召', cave: '礦道塌方', tax: '窯稅之爭', wage: '窯工討薪' },
    taskHead: '本季事務：{name}（第 {d} 日前）', taskDone: '本季事務處理完了。', taskMiss: '「{name}」沒處理，底下的人寒了心（支持度 −15）。',
    tAct: { pay: '付 30 兩', speak: '請教頭說句話（1 份人情）', escort: '押送一趟（4 小時）', release: '放走（破曉聲望 −2）', dig: '下去挖人（2 小時）', hire: '付 20 兩請人', wagePay: '付 30 兩', cut: '規費降一檔一季' },
    lineNote: '下一次獸潮到渡陰守線出場就算數。', taxNote: '到灰窯鎮衙處理「窯稅之爭」；替窯幫瞞報算站窯幫這邊（支持度 +5）。',
    tOk: '事情擺平了。', expose: '挑戰你的人把你的事捅到了上頭。', actingLog: '你二十日沒到{town}，{seat}的事由底下的人代理（再二十日不到就丟了位子）。',
    need: { seat: '已坐著一個首領位', cool: '卸任後第 {d} 日才能再參選', rank: '要{rank}', days: '{rank}滿 {n} 日（{have}）', rep: '聲望 {have}/{n}', karma: '善惡不合',
      wanted: '通緝中', feat: { seat_dy_recruit: '守住獸潮全三波 2 次或剿匪 1 次', seat_yb_head: '探脈找到新礦脈 3 次' }, favor: '{place}地方好感要熟面' },
  };
})();
