/* 《山海錄》大事件的資料（DEV-EVT-a 框架；依據 docs/specs/SPEC-EVT.md 4.2–4.7）
 * 規則在 js/evt.js（階段機）；這一檔只有常數、字串與空的資料表。加一件大事件＝在 D.EVT_BIG 填一筆、在 D.EVT_ACTS 填它用到的行動；
 *   資料表達不了的部分（擴散、評分…）寫成處理器 SHL_EVT.FN.<fn>。時疫（DEV-EVT-b）、兩個大會（DEV-EVT-c）各寫一個區塊。
 *
 * D.EVT_BIG.<id> 欄位（都可以省略）：
 *   name、facet、host；
 *   when：{ kind: 'random', towns: [...], p: { base, cap }, mult: [{ if, v, days, town, ge, mul }], gap, notBefore }
 *         ｜{ kind: 'cal', season, day, town }｜{ kind: 'chain' }（只由別的事件的結局 { k: 'chain', id } 生出）
 *         mult 的 if：season（v＝[春, 夏, 秋, 冬]）、afterTyphoon（days 內 ×v）、hurtWithin（受創中或受創後 days 內 ×v）、
 *                     ruinNear（該鎮有災後廢墟 ×v）、refugeeCamp（town 的難民棚 ≥ ge ×v）、P_lt（P < v 時 ×mul）；其他交給處理器 mult()
 *   init：事件自己的數字初值（存在 S.evt.big[].d）
 *   stages：[{ k, name, days, fx: [...], acts: [行動 id] }]，依序走，每階段天數照資料
 *   ends：[{ k, name, if: { <數字欄>Le|Ge|Lt|Gt|Eq: 值 }, fx: [...], line }]，最後一個階段結束時依序判，第一個成立的算（if 空＝一定成立）
 *   rumor：{ <階段 k>: 傳聞文字 }；notice：{ board, map（地圖角標圖示 id）, chron, rumorTowns: 'all'｜'here' }；fn：處理器名
 * fx 的 k：pulse｛P,O｝、off｛P,O,days｝、tax｛v,days｝、price｛bldType|bid, item, v, days｝、queue｛kind, block｝、favor｛n｝、
 *   rep｛f,n｝、law｛id｝、silver｛n｝、set｛d｝、add｛d｝、chain｛id｝、rumor（標記本階段傳聞權重 ×3）；其他交給處理器 fx()。
 *   off、tax、price 沒寫 days 時持續到本階段結束（結局的 fx 一定要寫 days）。
 * D.EVT_ACTS.<id>：{ label, note, where: { bldType: [...] | bld: [...] }, h, daily, need: { silver, item: [k, n] }, fx: [...], done, fn: '處理器.行動' }
 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D) return;
  D.EVT = {
    REGION: 'z2a',        // 7.1：之後「每個區域同時 1 件」用；第一批都填灰窯原
    GAP_AFTER: 20,        // 4.4：隨機大事件結束後 20 日內不生下一件
    CAL_DELAY: 10,        // 4.4：曆法大事件那天同一鎮有別的大事件 → 延後 10 日
    HIST_MAX: 40,         // 4.5：S.evt.hist 最多 40 筆
    HIST_SHOW: 10,        // 4.7：「大事」頁列最近 10 筆
    RUMOR_W: 30,          // 4.7：進行中的大事件在打聽時的題材權重（既有題材合計 100）
    OMEN_MULT: 3,         // 4.7：前兆階段（fx 有 rumor）權重 ×3
    MAP_OFF: [2.2, -1.8], // 4.7：地圖角標＝鎮座標偏右上（原生單位）
  };
  D.EVT_BIG = {};   // 正式資料：時疫（DEV-EVT-b，下方區塊）；兩個大會在 DEV-EVT-c
  D.EVT_ACTS = {};
  D.EVT_STR = {
    tag: '大事',
    start: '【大事】{town}：{name}。',
    stage: '【大事】{town}的{name}進入「{stage}」。',
    end: '【大事】{line}',
    endLine: '{town}{name}落幕（{result}）。',
    rumor: '聽說{town}那邊出了{name}。',
    stageN: '第 {i}/{n} 階段・{stage}',
    left: '還剩 {n} 天',
    board: '告示',
    histHead: '大事', histNone: '近來沒有大事。', live: '進行中', done: '今天已經做過了。', ok: '好。',
    noSilver: '銀兩不足。', noItem: '東西不夠。',
  };
  // ================= 時疫（DEV-EVT-b；SPEC-EVT 5.1；規則在 js/evt_plague.js 的處理器 SHL_EVT.FN.plague） =================
  // fx 的 cases｛n｝＝本階段每日新病人（基礎）；gate＝蔓延第 1 日鎮衙決定設不設卡；ungate＝撤卡；spill｛p｝＝高峰第 1 日判波及；
  // half＝疫棚縮成一半（消退）；migrate｛v, days｝＝該鎮遷出倍率（npc.js 的 Time.mod('npc.migrateMult')）。這幾種交給處理器 fx()。
  D.EVT_BIG.plague = {
    id: 'plague', tier: 'l', name: '時疫', facet: ['醫'],
    when: { kind: 'random', towns: ['huiyao', 'duyin'], p: { base: 0.0025, cap: 0.03 },
            mult: [ { if: 'season', v: [1, 2, 1, 0.5] }, { if: 'afterTyphoon', days: 10, v: 3 }, { if: 'hurtWithin', days: 5, v: 2 },
                    { if: 'ruinNear', v: 1.5 }, { if: 'refugeeCamp', town: 'duyin', ge: 75, v: 1.5 }, { if: 'P_lt', v: 35, mul: 1.5 } ],
            gap: 60, notBefore: 20 },
    init: { sick: 0, cases: 0, dead: 0, deadAcc: 0, cured: 0, curedByYou: 0, base: 0, gate: false, well: false, urge: 0, med: 0, buried: 0, deadToday: 0,
            seatDead: 0, spill: [], sp: {}, lit: false, tendN: 0, fee: 0, peak: 0, half: false, flee: 0 },
    stages: [
      { k: 'omen', name: '先兆', days: 2, fx: [{ k: 'rumor' }], acts: ['pl_well'] },
      { k: 'onset', name: '初起', days: 3, fx: [{ k: 'cases', n: 2 }], acts: ['pl_tend', 'pl_donate', 'pl_bury', 'pl_close', 'pl_open'] },
      { k: 'spread', name: '蔓延', days: 6, fx: [{ k: 'cases', n: 4 }, { k: 'gate' }, { k: 'off', P: -2 }, { k: 'tax', v: 0.8 }], acts: ['pl_tend', 'pl_donate', 'pl_bury', 'pl_close', 'pl_open'] },
      { k: 'peak', name: '高峰', days: 4, fx: [{ k: 'cases', n: 6 }, { k: 'spill', p: 0.3 }], acts: ['pl_tend', 'pl_donate', 'pl_bury'] },
      { k: 'wane', name: '消退', days: 5, fx: [{ k: 'cases', n: 1 }, { k: 'ungate' }, { k: 'half' }], acts: ['pl_tend', 'pl_bury'] },
      { k: 'after', name: '疫後', days: 5, fx: [{ k: 'cases', n: 0 }], acts: [] },
    ],
    ends: [
      { k: 'held', name: '控住', if: { deadLe: 5 }, fx: [{ k: 'off', P: 1, days: 10 }] },
      { k: 'hard', name: '吃力', if: { deadLe: 10 }, fx: [{ k: 'off', P: -1, days: 10 }] },
      { k: 'grim', name: '慘', if: {}, fx: [{ k: 'off', P: -3, days: 15 }, { k: 'migrate', v: 1.3, days: 30 }, { k: 'queue', kind: 'ruin', why: 'plague' }] },
    ],
    line: '{town}時疫止（{result}）。死 {dead} 人，你治好 {curedByYou} 人。',
    rumor: { omen: '聽說{town}那邊的井水發臭，死了一窩老鼠。', onset: '{town}鬧時疫了，疫棚已經搭起來。', spread: '{town}的時疫傳開了，聽說鎮衙在商量要不要封路。',
             peak: '{town}的時疫正兇，一天抬出去好幾個。', wane: '{town}的時疫退了些。', after: '{town}的時疫快過去了。' },
    notice: { board: true, map: 'n_dyn_ruin', chron: true, rumorTowns: 'all' },
    fn: 'plague',
  };
  // 行動（4.2 acts）：疫棚＝灰窯窯神廟（GD-08 救苦棚的疫期別名）、渡陰藥攤；鎮衙＝灰窯鎮衙、渡陰關樓。細節都在處理器
  const PL_SHED = ['hy_shrine', 'dy_apoth'], PL_GOV = ['hy_board', 'dy_tower'];
  Object.assign(D.EVT_ACTS, {
    pl_well: { label: '查井', note: '1 小時', where: { bld: PL_GOV }, h: 1, daily: true, fn: 'plague.well' },
    pl_tend: { label: '看病', note: '0.5 小時・給一份對症的藥', where: { bld: PL_SHED }, h: 0, fn: 'plague.tend' },
    pl_donate: { label: '施藥', note: '把一份對症的藥交給疫棚', where: { bld: PL_SHED }, h: 0, fn: 'plague.donate' },
    pl_bury: { label: '收屍', note: '1 小時・當天有死者才能做', where: { bld: PL_SHED }, h: 0, fn: 'plague.bury' },
    pl_close: { label: '勸封', note: '0.5 小時・說服鎮衙設卡', where: { bld: PL_GOV }, h: 0, daily: true, fn: 'plague.urge' },
    pl_open: { label: '勸開', note: '0.5 小時・說服鎮衙別封路', where: { bld: PL_GOV }, h: 0, daily: true, fn: 'plague.urge' },
  });
  D.PLAGUE = {
    SHED: { huiyao: 'hy_shrine', duyin: 'dy_apoth' },                 // 5.1.5 疫棚
    GOV: { huiyao: 'hy_board', duyin: 'dy_tower' },                    // 5.1.7 鎮衙
    HEAL: { huiyao: 'hy_apoth', duyin: 'dy_apoth', poxiao: 'px_medic' }, // 社員的行醫入口（時疫病患加在這裡）
    ALIAS: ['GD-08', 'huiyao', 'hy_shrine'],                           // 5.1.5 灰窯救苦棚：疫期內做成別名
    NEAR: { huiyao: ['yizhan', 'duyin'], duyin: ['yizhan', 'poxiao', 'huiyao'] }, // 5.1.3 沿官道相鄰
    CARRY_TOWNS: ['huiyao', 'duyin', 'poxiao', 'yizhan'],              // 玩家帶疫進城會傳開的地方
    CARRY_P: 0.1,                                                      // Q3 甲
    MULT: { well: 0.8, gate: 0.7, buried: 0.85, floor: 0.3, buryNeed: 0.5 }, // 5.1.2 每日新病人倍率
    HEAL_P: 0.10, DIE_P: 0.025, MED_DIE: 0.5, END_DIE: 0.2,           // 5.1.3 病人每日好轉、死；疫棚藥量夠時死亡率減半；疫後剩下的 20% 死
    GATE: { a: 0.5, kG: 0.1, well: 0.2, urge: 0.3, P: -1, mult: 0.4, check: 0.5 }, // 5.1.7
    SPILL: { stages: [[2, 1], [3, 0.5]], gateMult: 0.4, fleeAdd: 0.05 }, // 5.1.3 波及版：初起 2 日每日 1 人、消退 3 日每日 0.5 人
    SEVERE: 0.2,                                                        // 5.1.5 每 5 位 1 位重症
    FEE: 4, FEE_T: 20, REP: 1, REP_SEVERE: 3,                          // 非社員鎮衙付 4 兩（T < 20 不付）；社員聲望
    PATIENTS: { per: 5, max: 4 },                                       // 社員在行醫入口每日多 min(4, ceil(sick ÷ 5)) 位時疫病患
    SEAT: { max: 1, after: 6 },                                         // 5.1.6（Q2 甲）：一次最多 1 位有職位的人、該鎮死者 ≥ 6 之後；怎麼挑在 npc_data.js PLAGUE_PICK
    INFECT: { a: 0.10, k: 0.005, cap: 0.25 },                           // 5.1.4 疫區 base
    PRICE: { items: ['pill_wen', 'pill_zhang', 'antidote', 'mint', 'leech_gland'], low: 1.5, high: 2.0, sell: 1.5, near: 1.2, black: 3, blackBuy: 2.2, blackN: 3 }, // 5.1.8
    BONUS: { cured: 10, favor: 5, rep: 4, title: '疫中郎中', days: 30 }, // 5.1.10
    BREAK: { checkMins: 30 },
    RX_PRICE: 30,
    STR: {
      shed: '【疫棚】病人約 {sick} 位・藥量 {med} 份・今天死了 {today} 人。{gate}',
      shedGate: '鎮衙設了卡，有病的不准出城。',
      apoth: '掌櫃壓低聲音：「這兩天來看熱症的人多了，不太對勁。」',
      view: '病人 {sick}・死 {dead}・你治好 {curedByYou}{gate}',
      viewGate: '・設卡中',
      noMed: '身上沒有對時疫的藥（要涼為主、帶化毒，中以上：清瘟散）。',
      noSick: '疫棚裡眼下沒有等著下藥的病人。',
      noShed: '這裡只是被波及，沒有搭疫棚，鎮衙也不管這件事。',
      cure: '你給一位{sev}病人下了{med}，他好轉了。{pay}',
      cureSev: '重症',
      lighter: '{med}對症，但那位重症病人只減輕成輕症，還要再一份。',
      weak: '{med}對症，可是藥力不夠（要{need}以上）。',
      wrong: '{med}對時疫沒有用。',
      payFee: '（診金 {n} 兩）',
      payGov: '（鎮衙付了 {n} 兩）',
      payNone: '（鎮衙沒錢了，只說謝謝。）',
      donate: '你把{med}交給疫棚，藥量 {n} 份。',
      bury: '你幫著把今天死的人抬去埋了。',
      buryNone: '今天還沒有要收的屍。',
      buryDone: '今天的都收過了。',
      well: '你在井邊轉了一個時辰：井水發臭，水邊死了一窩老鼠。你把這事報給了鎮衙。',
      wellLate: '已經不是先兆了，現在才查井沒什麼用。',
      urgeOk: '你說動了鎮衙。', urgeFail: '鎮衙不聽你的。', urgeDone: '鎮衙已經被你說動過了。',
      gateOn: '【時疫】{town}的鎮衙設了卡：出城要驗身，有病的不准出。',
      gateOff: '【時疫】{town}撤了卡。',
      blocked: '鎮衙設卡：身上有時疫的人不准出城。在鎮裡把病治好，或到鎮衙那邊想辦法偷出城。',
      checked: '出城驗身，花了半個時辰。',
      sneakBtn: '偷出城', sneakNote: '身法擲骰（{p}%）；失敗會被盤查',
      sneakOk: '你趁守卡的換班，混了出去。現在就上路吧。', sneakFail: '你被守卡的抓個正著。',
      dark: '你走後巷暗路繞過了卡子。',
      learnBtn: '學清瘟散', learnNote: '懸壺社社徒：疫期內不必升階',
      learned: '藥鋪的師傅把「清瘟散」的方子教給了你。',
      rxBtn: '買清瘟散抄本', rxNote: '{n} 兩',
      rxGot: '你買下清瘟散的抄本（{n} 兩）。',
      death: '【時疫】{town}又死了 {n} 人。',
      known: '你認得的{name}死於時疫。',
      spill: '【時疫】疫病沿著官道傳到了{town}。',
      carry: '你身上的時疫傳給了{town}的人。',
      carryHint: '・你帶著病，可能傳給鎮上的人',
      title: '你在{town}的時疫裡治好了 {n} 人，人稱「{title}」。',
      flee: { title: '逃疫的人', text: '一家子背著包袱從{town}那邊過來，臉上蒙著布，孩子在咳。',
        opts: { let: ['讓他們走', ''], back: ['勸回去', '說服'], report: ['報給卡子', ''] },
        let: '你讓開了路。他們往{to}去了。', back: '你勸他們回去疫棚看病，他們點點頭往回走。', backFail: '他們不聽，繞過你走了。', report: '你把他們指給了守卡的兵。' },
    },
  };

  // ================= 鍛劍大會與比武大會（DEV-FEST；SPEC-EVT 5.2、5.3、S10；SPEC-ARENA 第 3–5、7、9.1 節；規則在 js/evt_fest.js） =================
  // D.FEST_TIERS 照 SPEC-ARENA 9.1，另補幾個資料欄（程式要讀、規格沒寫成欄位的）：
  //   town（原會的主辦鎮）；forge.seats＝[職位, 基礎分]（出缺時跳過）、forge.base＝外地匠人的基礎分區間；
  //   duel.foes＝NPC 的強度（玩家不在場時再補一位 path[0][0]）、duel.path＝玩家每一輪那一組的種子強度（3.4 對戰表）；
  //   forge.at／duel.at 沒寫時：鍛劍＝主辦城裡洪爐會的鍛爐（沒有就任何鐵鋪），比武＝校場（drill）或白虎、破曉的營。
  // qual.forge.item：有「名次的門」的級（山會、天下會）是另外的作品條件；原會沒有名次的門，item 是「沒名聲時當場預審」的門。
  D.FEST_TIERS = {
    local: { name: '原會', scope: 'region', region: 'hy', every: 'semi', town: 'huiyao',
             forge: { days: [[1, 20], [3, 5]], at: ['hy_smith', 'dy_smith'], host: 'honglu', npc: [4, 6], seats: [['seat_hy_smith', 38], ['seat_dy_smith', 42]], base: [34, 50], grow: 1.5, growCap: 15, fee: 5, recent: 30 },
             duel:  { after: 3, at: 'px_drill', also: ['px_board'], host: 'dawn', size: 8, s: [1, 6], fee: 10, prelim: { day: -1, s: 2 }, signup: 7,
                      foes: [1, 2, 3, 4, 5, 6, [3, 6]], path: [[1, 2], [3, 4], [5, 6]] },
             prize: { forge: [60, 25, 10], duel: [80, 30, 10, 0, 0] },
             fame:  { forge: [15, 8, 4], duel: [15, 8, 4, 1, 0] },
             // 聲望與地方好感（SPEC-EVT 5.2.4、5.3.4；惡名不給破曉的聲望與好感，SPEC-ARENA 4.2）
             award: { forge: [{ rep: 6, favor: [['huiyao', 5]] }, { rep: 3, favor: [['huiyao', 2]] }, { rep: 1, favor: [['huiyao', 1]] }],
                      duel: [{ rep: 5, favor: [['poxiao', 5], ['huiyao', 2]] }, { rep: 2, favor: [['poxiao', 2]] }] },
             qual:  { duel: { fame: 20, alt: { rep: ['dawn', 10] } }, forge: { fame: 10, alt: { guild: ['honglu', 0] }, item: 'blue' } },
             ban:   { duel: { jun: 1, wang: 2 }, evilNoRep: true },
             invite: 80, notice: 10, title: { forge: { id: 'forge_champ', name: '百煉魁首', days: 30 }, duel: { id: 'duel_champ', name: '比武魁首', days: 30 }, both: { id: 'both_champ', name: '刀成人成', days: 30 } } },
    shan:  { name: '山會', scope: 'mount', mount: 'xs', every: 'year', town: 'zhenxi',
             forge: { days: [[2, 18]], at: ['zx_forge'], host: 'honglu', npc: [8, 10], seats: [['seat_zx_forge', 75]], base: [50, 70], top: 75, fee: 20, recent: 60 },
             duel:  { after: 3, len: 2, at: 'zx_camp', host: 'warlord', size: 16, s: [4, 9], fee: 30,
                      foes: [4, 4, 4, 5, 5, 5, 6, 6, 6, 7, 7, 7, 8, 8, 9], path: [[4, 5], [5, 6], [7, 7], [8, 9]] },
             prize: { forge: [200, 80, 30], duel: [300, 120, 40, 15, 0] },
             fame:  { forge: [45, 25, 12], duel: [45, 25, 12, 5, 0] },
             award: { duel: [{ rep: 5 }] },
             qual:  { duel: { fame: 80, place: ['local', 2, 240] }, forge: { fame: 80, place: ['local', 2, 240], item: 'blue' } },
             ban:   { duel: { wang: 1 } },
             invite: 120, travel: 10, notice: 20, title: { duel: { id: 'shan_champ', name: '西山魁首', days: 120 }, forge: { id: 'shan_champ', name: '西山魁首', days: 120 } } },
    world: { name: '天下會', scope: 'all', every: 4, yearMod: 2, rotate: ['zhenxi', 'zhenbei', 'zhendong', 'zhennan'], fallback: 'zhenxi',
             forge: { days: [[0, 18]], host: 'honglu', npc: [12, 16], seats: [['seat_zx_forge', 95]], base: [75, 92], top: 95, fee: 50, recent: 60 },
             duel:  { after: 3, len: 3, host: 'garrison', size: 32, s: [7, 12], fee: 80,
                      foes: [7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 8, 9, 9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 11, 11, 11, 12, 12], path: [[7, 8], [8, 9], [9, 10], [11, 11], [12, 12]] },
             prize: { forge: [800, 300, 100], duel: [1200, 450, 150, 50, 20] },
             fame:  { forge: [150, 80, 40], duel: [150, 80, 40, 20, 8], bucket: 'all' },
             qual:  { duel: { fame: 200, place: ['shan', 4, 480] }, forge: { fame: 200, place: ['shan', 4, 480], item: 'rare' } },
             ban:   { duel: { any: 1 } },
             invite: 300, travel: 30, notice: 30, title: { duel: { id: 'world_champ', name: '天下第一', until: 'next' }, forge: { id: 'world_champ', name: '天下第一', until: 'next' } } },
  };
  // 比武對手（SPEC-EVT 5.3.3、SPEC-ARENA 3.4）：[名稱, 借誰的數值與招式, 借誰的圖, lv, 生命, 傷害, 護甲, 重擊, 速]；沒有掉落、銀兩、獸皮（倒地不算擊殺）
  D.FEST_FOES = [null,
    ['乘黃鏢師', 'bandit', 'bandit', 20, 32, [5, 8], 3], ['山獵盟獵戶', 'bandit', 'bandit', 22, 30, [6, 9], 2, null, 11], ['破曉斥候', 'deserter', 'deserter', 28, 36, [6, 9], 4],
    ['白虎軍校', 'deserter', 'deserter', 34, 42, [7, 10], 5], ['無旗刀客', 'deserter', 'deserter', 40, 46, [7, 11], 4, [16, 20]], ['外地遊俠', 'soldier_dead', 'deserter', 48, 52, [8, 11], 6],
    ['外山名手', 'soldier_dead', 'deserter', 56, 61, [9, 12], 7, [18, 24]], ['一方豪俠', 'soldier_dead', 'deserter', 62, 66, [10, 13], 8, [20, 26]], ['鎮西宿將', 'soldier_dead', 'deserter', 68, 71, [10, 13], 8, [22, 28]],
    ['名震一山', 'soldier_dead', 'deserter', 74, 76, [11, 14], 9, [24, 30]], ['天下名手', 'soldier_dead', 'deserter', 80, 81, [12, 15], 10, [26, 32]], ['一代宗師', 'soldier_dead', 'deserter', 86, 86, [12, 15], 10, [26, 34]],
  ];
  D.FEST_FOES.forEach((f, s) => {
    if (!f || !D.ENEMIES[f[1]]) return;
    const E = D.ENEMIES[f[1]];
    D.ENEMIES['fest_s' + s] = Object.assign({}, E, { name: f[0], g: f[0][0], ic: f[2], lv: f[3], hp: f[4], dmg: f[5], armor: f[6], heavy: f[7] || E.heavy, spd: f[8] || E.spd, silver: undefined, drop: undefined, law: undefined, beast: undefined, fest: s });
  });
  D.FEST = {
    SELL: 1.3,                       // 5.2.4：「鍛劍魁首」的兵器賣給鐵鋪、軍械坊 ×1.3（js/route_forge.js 的 route.eqSell 讀 eq.fest）
    BUY_PRIZE: 1.5,                  // 5.2.5：洪爐會出收購價 × 1.5 買魁首之作當頭獎
    SCORE: { R: { white: 10, blue: 25, rare: 45, legend: 70 }, O: [2, 30], P: { free: -5, fan: 0, liang: 6, mi: 12, gu: 18 }, A: 4, M: 3, X: -10, J: 5, npcJ: 8 }, // 5.2.3
    NPC_RARE: [[60, 'rare'], [35, 'blue']], NPC_BASES: ['saber', 'spear', 'blade_short'],                    // 5.2.5 NPC 魁首之作
    HEAL: 0.5, REST_H: 0.5,          // 5.3.2：輪與輪之間休息 0.5 小時，郎中回復已失生命的一半
    ALIAS: ['GD-47', 'poxiao', 'px_drill'], // 5.3.1：比武期間 GD-47 射圃做成別名指到校場（SPEC-NODE 3.7 的做法，同時疫的 GD-08）
    DELAY: 10,                       // 4.4：同一鎮有別的大事件 → 延後 10 日
    MAKER_FAME: 3,                   // SPEC-ARENA 5：你的作品成了頭獎、被別人拿去奪冠 → 匠名 +3
    BLADE: { days: 30, p: 0.2, s: [5, 6] }, // 5.3.6：冠軍是無旗刀客或外地遊俠、頭獎是你打的 → 30 日內路上劫匪 20% 是他
    TOP: 4,                          // 前四名寫進存檔成為老對手（SPEC-FAME 8.1）
    WATCH_H: 0.5,                    // 第 7 節觀戰
    SPAR: { h: 2, silver: 8, fame: 0.3, days: 3, maxTier: 1 }, // 第 7 節陪練：D−3 到 D−1、武名小有名氣以下
    STALL: { h: 1, mult: 1.2, max: 5, items: ['pot_hp', 'antidote'] }, // 第 7 節擺攤：大會當天
    CHAL: { silver: 10, fame: 1, famous: 0.3, s: [1, 3] }, // S10 慕名挑戰
    STR: {
      notice: '【大會】{tier}：{town}{date}辦鍛劍大會，三日後比武。',
      invite: '洪爐會的人捎來一封帖子：{tier}請你去，報名費免了。',
      inviteTravel: '帖子裡夾著 {n} 兩路費。',
      view: { notice: '鍛劍交件 {forgeN} 件・比武報名 {duelIn}', forge: '鍛劍魁首：{fw}', wait: '鍛劍魁首：{fw}・三日後比武', duel: '比武第 {r} 輪' },
      forgeBtn: '交件：{name}', forgeNote: '{score}報名費 {fee} 兩・一人一件，交了不能換',
      forgeDone: '你把{name}交給主辦。公布前放在他們那裡。',
      forgeAlready: '你已經交過一件了。', forgeLate: '交件已經截止。',
      noWeapon: '身上沒有能交的兵器（要自己打、30 日內打的兵器）。',
      dueBlue: '預審：作品要良品以上。', dueRare: '預審：作品要稀有。',
      duelBtn: '報名比武', duelNote: '報名費 {fee} 兩', duelIn: '你報上了名，比武在 {date}。', duelAlready: '你已經報名了。', duelEarly: '比武報名從 {date} 開始。',
      needPrelim: '你沒有夠大的名聲，也沒有人作保。{date}在校場打一場預選，贏了才能入選。',
      prelimBtn: '打預選', prelimNote: '報名費 {fee} 兩・不致死・對手強度 {s}', prelimWon: '你贏了預選，入選比武。', prelimLost: '你輸了預選，這一屆不能報。', prelimBar: '你這一屆的預選輸了，下一屆再來。',
      fightBtn: '上場：第 {r} 輪 對 {name}', fightNote: '不致死：生命掉到兩成判輸；撤退＝認輸',
      won: '你贏了這一輪。郎中替你包紮，回復了一些生命。', lost: '你在第 {r} 輪輸了。',
      champ: '你奪下{tier}比武的冠軍！', gotPrize: '頭獎：{name}歸你了。',
      forgeRes: '【大會】{tier}鍛劍評選：魁首 {w}（{s} 分）。', forgeMine: '你的{name}得了 {s} 分，排第 {rank}。',
      sellBtn: '把{name}賣給洪爐會當頭獎', sellNote: '{n} 兩', sold: '洪爐會用 {n} 兩買下{name}，當比武的頭獎。',
      keepBtn: '拿回{name}', kept: '你拿回{name}。第二名的作品當頭獎。', returned: '主辦把{name}還給你。',
      renamed: '（鍛劍魁首）', unsigned: '無名匠人',
      duelRes: '【大會】{tier}比武冠軍：{w}。', holder: '頭獎{name}跟著{who}走了。',
      makerFame: '你打的{name}在比武大會上被{who}拿去奪冠。',
      watchBtn: '觀戰', watchNote: '0.5 小時', watch: '你在場邊看了第 {r} 輪：{lines}', watchLine: '{a} 勝 {b}', watchDone: '這一輪你已經看過了。',
      sparBtn: '當陪練', sparNote: '2 小時・{n} 兩', spar: '你陪{name}練了兩個時辰。他的身手大概是第 {s} 檔。', sparDone: '今天已經陪練過了。', sparFamous: '你名氣太大，沒人敢找你當陪練。',
      stallBtn: '擺攤賣藥', stallNote: '1 小時・{item} 收購價 ×1.2・今天還能賣 {n} 份', stall: '你在校場邊賣了 {n} 份{item}，得 {s} 兩。', stallNone: '身上沒有能賣給選手的藥。', stallFull: '今天賣夠了。',
      banXiong: '主辦不收兇名在外的人。', banWanted: '你身上有{jur}的通緝，主辦不收。', banJail: '你現在走不開。', banExpel: '洪爐會除名中，不收你的作品。',
      evilNoRep: '（你名聲不好，主辦只給銀兩。）',
      wuzhang: '你是比武魁首，破曉營讓你直接從伍長幹起。',
      blade: '攔路的人手裡那把刀你認得：是你打的{name}。', bladeBack: '你把{name}拿了回來。',
      line: '{town}{tierName}：鍛劍魁首 {fw}，比武冠軍 {dw}。',
      chal: { title: '慕名挑戰', text: '{who}攔在路中間：「聽說你有兩下子，比劃比劃？」', textFamous: '{who}攔在路中間：「{name}，我等你很久了。」',
        opts: { fight: ['應戰', '不致死'], decline: ['推掉', ''] }, win: '你贏了。對方服氣地掏出 {n} 兩。', lose: '你輸了，對方笑著走了。', decline: '你拱拱手推掉了。' },
    },
  };
  D.EVT_STR.festTag = '大會';
  Object.keys(D.FEST_TIERS).forEach((tid) => {
    const T = D.FEST_TIERS[tid];
    D.EVT_BIG['fest_' + tid] = {
      id: 'fest_' + tid, tier: 'l', name: T.name + '鍛劍・比武大會', facet: ['匠', '武'], host: T.forge.host,
      when: { kind: 'fest' }, // 日程由 js/evt_fest.js 自己排（三級的日期、四年一次、城不存在時不排）
      init: {},
      stages: [
        { k: 'notice', name: '報名', days: T.notice, acts: [] },
        { k: 'forge', name: '鍛劍評選', days: 1, acts: [] },
        { k: 'wait', name: '等比武', days: T.duel.after - 1, acts: [] },
        { k: 'duel', name: '比武', days: T.duel.len || 1, acts: [] },
      ],
      ends: [{ k: 'done', name: '落幕', if: {} }],
      line: D.FEST.STR.line,
      rumor: { notice: '聽說{town}要辦{name}了。', duel: '{town}那邊正在比武。' },
      notice: { board: true, map: 'n_dyn_fair', chron: true, rumorTowns: 'all' },
      fn: 'fest',
    };
  });

  // 傳聞第 5 題材 evt（同 site 的做法：nodes 空，不參加既有題材的抽點）
  if (D.RUMOR && !D.RUMOR.kinds.evt) D.RUMOR.kinds.evt = { name: '大事', nodes: [], text: ['聽說{n}那邊出了大事。'] };
})();
