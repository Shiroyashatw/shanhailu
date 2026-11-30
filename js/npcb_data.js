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
    seat_hy_miner: { intro: 'yaobang' },
    seat_hy_lizheng: { inform: 'hunter', vouch: true },
    seat_hy_clerk: { vouch: true },
    seat_dy_gate: { vouch: true, lodge: 'bunk' },
    seat_dy_recruit: { inform: 'tide', vouch: true },
    seat_dy_inn: { inform: 'crew', lodge: 'bunk' },
    seat_hy_inn: { lodge: 'bunk' },
    seat_yz_tea: { inform: 'rumor', lodge: 'nap' },
    seat_hy_shrine: { lodge: 'bunk' },
    seat_hy_story: { inform: 'rumor' },
    seat_hy_beggar: { inform: 'rumor' },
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
      late: '{who}的帳過了期限沒還。他把帳勾了，臉色也變了。',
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
})();
