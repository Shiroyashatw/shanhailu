/* 《山海錄》身分與階級（DEV-ROUTE；依據 docs/specs/SPEC-ROUTE.md v0.1、SPEC-FAC.md v0.1 第 1、2.1–2.3、3.1、3.1b 節）— 資料表
 * 常數 D.ROUTE、各身分 D.ROUTES、字串 D.ROUTE_STR。為了不和同時進行的其他工作包搶改 data.js，本檔在載入時掛到 window.SHL_DATA 上。
 * 數字全部是規格的「手算初值」，未驗算；規格沒給、必須取值的地方，該行留「取值：」註解，並列在回報。
 *
 * ── 加一個身分只要多一份 D.ROUTES[id]（必要時再登記一個專屬動作，見 js/route_kiln.js）──
 *   faction  對到 js/world.js 的勢力 id（不另建勢力資料；名字、立場從那裡讀）
 *   slot     'guild' 行會槽（可兼任）｜'main' 正式身分槽（外圍不佔，升正式那一刻佔用）
 *   ranks    [外圍, 正式, 核心] 的階名
 *   gates    [入門, 升正式, 升核心]；每關可有：
 *              trial  入門考驗（一張差事的格式：{ kind, item, n, ... }，交了就成外圍，不給銀兩聲望）
 *              rep    聲望門檻（S.rep[faction]）
 *              feat   指定功績 { id, label, give: {物品: 數量}, at: [入口], count: { key, n } }（give＝在入口交付；count＝功績計數）
 *              days   在會天數（自入會日起算）
 *              karma  允許的善惡段（js/law.js 的段名）；省略＝不看
 *   entries  入口：建築 id（hy_apoth）或街上 NPC id（np_miner）
 *   enemies  互斥的勢力 id（雙向檢查）
 *   leave    { anytime, cooldown（退後幾日內不能升別的正式身分）, rejoin: 'trial'｜'never' }
 *   expireRep 差事逾期扣的聲望（生計行會 0）
 *   perks    每階的好處（累加；同 key 的價錢好處取最高階那一條）：
 *              { kind:'sell', key, cls|items, at（建築 type 或 id）, mult }    收購價
 *              { kind:'buy', key, at, mult }                                  買價
 *              { kind:'service', svc, mult }                                  自家設施（服務名照 game.js innCost 的鍵）
 *              { kind:'skill', id }                                           專屬動作（見 ROUTE.action 登記）
 *              { kind:'point', loc, pt, add }                                 某地某採集點上限 +add
 *              { kind:'access', point: {...} }                                新採集點（門路）
 *              { kind:'gatherFat', gkind, mult }                              採集疲累倍率
 *              { kind:'rockSafe' }                                            落石不傷
 *              { kind:'recipe', ids: [] }                                     教配方（本包留空欄位）
 *              { kind:'note', text, data }                                    只放資料、本包不實作（黑市、稀有藥材留貨…）
 *   jobs     差事模板：{ kind, item, n, min（最低階，0 外圍）, w（抽中權重）, at（限哪些入口）, off（暫不開） }
 *   buyers   買主表（3.9）：{ 物品或類別: [{ who, stance:'正'|'灰'|'黑', mult, tags:[後果標籤] }] }；暗路本包不實作
 *   mark     落款欄（3.9）：{ id, name, unmarkedMult }；本包不實作
 *   rules    行規欄（3.9）：[{ id, text, punish }]；本包不實作
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  // ================= 共用數字（SPEC-FAC 第 1 節；全部是初值） =================
  const ROUTE = {
    RANKS: 3,                       // 外圍、正式、核心
    REP_GATES: [0, 12, 36],         // 初值：外圍 0（過入門考驗）、正式 12、核心 36
    CORE_DAYS: 30,                  // 初值：正式 → 核心的在會天數
    JOBS_PER_ENTRY: 2,              // 初值：每個入口每日差事張數（00:00 刷新）
    JOB_DAYS: 3,                    // 初值：差事期限（接單日 + 3 日，與委託板收集單同算法：第 d+4 日 00:00 作廢）
    JOB_CAP: 2,                     // 初值：每個勢力同時進行的差事
    MAIN_COOLDOWN: 30,              // 初值：大勢力退後 30 日內不能升別的正式身分（SPEC-ROUTE 3.6）
    // 差事報酬（SPEC-FAC 第 1 節）
    PAY: {
      supply: { mult: 1.4, add: 4, rep: 1, repRare: 2, rareDl: 15 },   // round(當地收購價 × 數量 × 1.4) + 4；稀少材料 dl ≥ 15 聲望 +2
      order: { mult: 1.5, add: 4, rep: 2, repOwn: 3 },                 // round(成品收購價 × 數量 × 1.5) + 4；用該行會解鎖的配方做的 +3
      field: { silver: 20, rep: 2 },                                    // 外勤固定 20 兩、聲望 +2
      work: { silverPerH: 2, repPerH: 0.25 },                           // 取值：營生按小時（洪爐會幫工 4 小時銀 8、聲望 +1 → 每小時 2 兩、0.25）
    },
    // 窯幫「探脈」（SPEC-FAC 3.1b；全部初值，機率是取值）
    PROBE: {
      hours: 2,                     // 花 2 小時，疲累照挖礦
      cooldown: 5,                  // 同一地點 5 日內只能探一次
      life: 10, lifeCore: 20,       // 新礦脈存在 10 日；窯頭 20 日
      pVein: { a: 0.30, k: 0.005, hi: 0.80 },   // 取值：找到新礦脈 = clamp(0.30 + 0.005 × 挖礦熟練, 0.30, 0.80)
      pScrap: 0.35,                 // 取值：其餘機率裡先擲碎礦 0.35（上限是剩下的全部），其餘落空
      scrap: ['ore_fe', 1],         // 碎礦：粗鐵 ×1
      veinMax: 2,                   // 取值：新礦脈每日可挖 2 次（同現有銅脈）
      weight: { ore_xs: 1, _: 3 },  // 取值：新礦脈種類＝該地原有礦種抽，玄石權重 1、其他 3（玄石機率最低）
      rock: true,                   // 赤石廢礦（ambush.on==='ore' 且無敵人）探脈照現有落石：同機率、同傷害、挖礦 25 減半
      sellRep: 2,                   // 窯頭可以把礦脈位置賣給窯幫換聲望 +2
      xp: 7,                        // 取值：探脈給挖礦熟練，照挖一次礦（7，難度用該地最高礦種）
      // 新礦脈在荒野圖上的位置（避開現有採集點；每地最多同時這幾處）
      slots: {
        chishi: [[470, 105, '新脈'], [700, 120, '新脈'], [230, 300, '新脈']],
        qingwu: [[560, 230, '新脈'], [400, 150, '新脈']],
        fuzhao: [[240, 140, '新脈'], [580, 110, '新脈']],
      },
    },
  };

  // ================= 身分資料（D.ROUTES） =================
  const ROUTES = {
    // ---------- 窯幫（SPEC-FAC 3.1、3.1b）----------
    yaobang: {
      faction: 'yaobang', slot: 'guild', short: '窯幫',
      ranks: ['窯工', '把頭', '窯頭'],
      gates: [
        { trial: { kind: 'supply', item: 'ore_fe', n: 6 } },
        { rep: 12, feat: { id: 'yb_xs', label: '在赤石廢礦挖到玄石 ×1 交回', give: { ore_xs: 1 }, count: { key: 'dig:chishi:ore_xs', n: 1 } } },
        { rep: 36, days: 30, feat: { id: 'yb_two', label: '帶回沼鐵 ×4 與赤銅 ×4（跑兩處礦）', give: { bog_iron: 4, ore_cu: 4 } } },
      ],
      // 窯礦坡的窯口是地圖新點，本包不開放新地點，先只有老礦工一個入口（SPEC-FAC 3.1）
      entries: ['np_miner'],
      enemies: [],
      leave: { anytime: true, rejoin: 'trial' },
      expireRep: 0,
      perks: [
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.10 }],
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.15 },
          { kind: 'skill', id: 'probe' },
          { kind: 'point', loc: 'chishi', pt: 'm1', add: 1 },                // 土法探礦：赤石廢礦鐵脈上限 +1
          { kind: 'access', point: { loc: 'chishi', id: 'yb_pit', kind: 'ore', item: 'ore_cu', max: 2, x: 250, y: 120, label: '私礦口' } }],
        [{ kind: 'sell', key: 'ore', cls: ['ore'], at: ['smith'], mult: 1.20 },
          { kind: 'gatherFat', gkind: 'ore', mult: 0.8 },
          { kind: 'rockSafe' },
          { kind: 'skill', id: 'probe_sell' },
          // 私礦的貨走窯幫賣、不經稅卡：接 SPEC-03，等黑市實作；本包只留資料
          { kind: 'note', text: '私礦的貨可以走窯幫賣，不經稅卡', data: { smuggle: true, pending: 'SPEC-03 黑市' } }],
      ],
      jobs: [
        // 取值：規格只寫「供料（粗鐵、赤銅、沼鐵、玄石）」沒給數量；照委託板收集單的量級取 4／2／2／1
        { kind: 'supply', item: 'ore_fe', n: 4, min: 0, w: 3 },
        { kind: 'supply', item: 'ore_cu', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'bog_iron', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'ore_xs', n: 1, min: 0, w: 1 },
      ],
      // 3.9 買主表、落款、行規：本包只留資料，暗路不實作
      buyers: {
        ore: [
          { who: 'honglu', stance: '正', mult: 1.0, tags: ['rep:honglu'] },
          { who: 'dy_smith', stance: '灰', mult: 1.0, tags: ['tax:warlord', 'treasury:duyin'] },
          { who: 'heishui', stance: '黑', mult: 1.3, tags: ['rep:heishui', 'evade_tax'] },
        ],
        ore_xs: [{ who: 'qianji', stance: '灰', mult: 1.2, tags: ['honglu_no_xs_jobs'] }],
      },
      mark: null,
      rules: [{ id: 'yb_tax', text: '私礦要不要報稅（第三層事件）', punish: null }],
    },

    // ---------- 懸壺社：只放第一層資料（SPEC-FAC 2.1–2.3），用來驗「只加資料就多一個行會」 ----------
    // 新藥方、行醫、暗路不做（另一位工程師正在做煉藥引擎）；教配方的好處留空欄位
    xuanhu: {
      faction: 'xuanhu', slot: 'guild', short: '懸壺社',
      ranks: ['採藥人', '社徒', '藥師'],
      gates: [
        { trial: { kind: 'supply', item: 'herb_zx', n: 6 } },
        { rep: 12, feat: { id: 'xh_brew', label: '親手煉 10 份藥交給社裡（訂製差事交的算）', count: { key: 'order:xuanhu', n: 10 } } },
        // 血苔現在只出在烈口的藏物，腐骨沼沒有血苔採集點：功績只看「交到傷兵帳」，不檢查在哪採的（見回報）
        { rep: 36, days: 30, feat: { id: 'xh_front', label: '金創藥水 ×5 送到破曉營傷兵帳，並帶回血苔 ×3', give: { pot_hp: 5, blood_moss: 3 }, at: ['px_medic'] } },
      ],
      entries: ['hy_apoth', 'dy_apoth', 'px_medic'],
      enemies: [],
      leave: { anytime: true, rejoin: 'trial' },
      expireRep: 0,
      perks: [
        [{ kind: 'sell', key: 'med', cls: ['herb'], at: ['apoth'], mult: 1.10 }],
        // 取值：「藥鋪收購 +15%」沒寫只限藥材，社徒起把成藥也算進去
        [{ kind: 'sell', key: 'med', cls: ['herb', 'potion'], at: ['apoth'], mult: 1.15 },
          { kind: 'buy', key: 'med', at: ['apoth'], mult: 0.9 },
          { kind: 'recipe', ids: [] },                                        // 止血散、祛瘴丸：等煉藥引擎定案再填
          { kind: 'note', text: '藥鋪的藥爐煉藥不耗柴', data: { svc: 'stove' } }], // 設施藥爐現況本來就不耗柴（DEV-CAMP）
        [{ kind: 'sell', key: 'med', cls: ['herb', 'potion'], at: ['apoth'], mult: 1.20 },
          { kind: 'buy', key: 'med', at: ['apoth'], mult: 0.8 },
          { kind: 'recipe', ids: [] },                                        // 回春丹、驅寒湯：等煉藥引擎定案再填
          { kind: 'service', svc: 'heal', mult: 0.5 },                         // 傷兵帳診療半價
          { kind: 'note', text: '藥鋪每日留一份稀有藥材給你買', data: { rare: 1 } }],
      ],
      jobs: [
        { kind: 'supply', item: 'herb_zx', n: 4, min: 0, w: 3 },
        { kind: 'supply', item: 'leaf_qx', n: 3, min: 0, w: 3 },
        { kind: 'supply', item: 'vine_du', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'leech_gland', n: 2, min: 0, w: 2 },
        { kind: 'supply', item: 'blood_moss', n: 2, min: 0, w: 1 },
        // 訂製差事：煉藥引擎與藥方正在改（DEV-CRAFT），成品 id 可能整個換掉，先不開（off）；開的時候拿掉 off 即可
        { kind: 'order', item: 'pot_hp', n: 3, min: 0, w: 2, off: true },
        { kind: 'order', item: 'pot_ft', n: 3, min: 0, w: 2, off: true },
        { kind: 'order', item: 'antidote', n: 2, min: 0, w: 2, off: true },
        // 外勤：把藥包送到另一個入口（三處互送）；不依賴配方，照開
        { kind: 'field', item: 'route_pack', n: 1, min: 1, w: 2 },
      ],
      buyers: {
        pot_hp: [{ who: 'px_medic', stance: '正', mult: 1.0, tags: ['garrison_heal'] }, { who: 'duanlu', stance: '黑', mult: 1.3, tags: ['karma:mid_evil', 'bandit_heal'] }],
        vine_du: [{ who: 'gumu', stance: '黑', mult: 1.5, tags: ['karma:mid_evil', 'rep:gumu'] }],
      },
      mark: { id: 'yaoyin', name: '藥印', unmarkedMult: 0.8 },
      rules: [
        { id: 'xh_poison', text: '不得製毒害人', punish: { expel: true, refuseDays: 30 } },
        { id: 'xh_fake', text: '不得賣假藥', punish: { expel: true, refuseDays: 30 } },
        { id: 'xh_evil', text: '不得供藥給邪派', punish: { expel: true, refuseDays: 30 } },
      ],
    },
  };

  // 外勤差事用的藥包（任務物品，不能賣）；物品表由別的工作包在改，這裡只追加一筆，不動既有物品
  if (!D.ITEMS.route_pack) D.ITEMS.route_pack = { name: '藥包', g: '包', ic: 'parcel', wt: 1, stack: 1, type: 'quest', desc: '社裡要送到另一處的藥包。' };

  // ================= 字串 =================
  const ROUTE_STR = {
    none: '平民',
    rankTag: ['外圍', '正式', '核心'],
    slot: { guild: '行會', main: '正式身分' },
    guildLine: '行會',
    title: '身分',
    btn: '{name}',
    btnTip: '{name}：入會、差事、升階、退會',
    sec: { rank: '階級', jobs: '今日差事', mine: '手上的差事', perks: '好處', acts: '專屬', ident: '我的身分' },
    you: '你的身分：{rank}・聲望 {rep}・在會 {days} 日',
    youNone: '你還不是{name}的人。聲望 {rep}。',
    youOuter: '外圍',
    gate0: '入門考驗',
    gateN: '升{rank}',
    cond: { rep: '聲望 {have}/{need}', feat: '功績：{label}', days: '在會 {have}/{need} 日', karma: '善惡段：{list}', trial: '交{items}' },
    featDone: '已完成',
    featGive: '交付功績',
    featGiveNote: '交{items}',
    act: { join: '入會', rank: '提升階', leave: '退會', take: '接下', turnin: '交差', confirm: '確定', cancel: '取消', work: '做工' },
    confirm: {
      join: '交出{items}，成為{name}的{rank}（外圍）。{slot}',
      joinSlot: { guild: '行會可以兼任，不佔正式身分。', main: '外圍不佔正式身分槽。' },
      rank: '升為{name}的{rank}。{slot}',
      rankSlot: { guild: '', main: '這會佔用你唯一的正式身分。' },
      leave: '退出{name}。{cost}',
      leaveCost: { guild: '聲望保留，手上的差事作廢；再入要重做入門考驗。', main: '聲望保留，階級重來；{days} 日內不能升別的正式身分。' },
    },
    why: {
      notMember: '你還不是{name}的人。',
      notHere: '要到{name}的入口辦。',
      closed: '{name}打烊了。',
      trialLack: '入門考驗還差：{lack}。',
      member: '你已經是{name}的人了。',
      top: '已經是最高階。',
      rep: '聲望不足（{have}/{need}）。',
      feat: '功績還沒做：{label}。',
      featCount: '還沒做到（{have}/{need}）。',
      days: '在會天數不足（{have}/{need} 日）。',
      karma: '善惡段不符（要{list}）。',
      slot: '你已經是{other}的人，正式身分只能有一個。',
      cooldown: '退出{other}未滿 {days} 日，不能升別的正式身分（還要 {left} 日）。',
      enemy: '{other}與{name}勢不兩立。',
      never: '{name}不收回頭的人。',
      cap: '{name}的差事同時只能接 {n} 張。',
      rankLow: '要{rank}以上才能接。',
      lack: '還差：{lack}。',
      wrongEntry: '要送到{to}。',
      taken: '這張差事已經接了。',
      leaveHere: '大勢力要回入口辦退出。',
    },
    log: {
      join: '過了{name}的入門考驗，成為{rank}（外圍）。',
      rank: '升為{name}的{rank}。',
      leave: '退出{name}。聲望保留（{rep}）。',
      take: '接下{name}差事：{title}（第 {due} 日前）。',
      done: '交了{name}差事「{title}」，得銀 {silver} 兩、聲望 +{rep}。',
      expire: '{name}差事「{title}」逾期作廢。',
      expireRep: '{name}差事「{title}」逾期作廢，聲望 −{rep}。',
      feat: '{name}記下你的功績：{label}。',
      rep: '{name}聲望 {from} → {to}。',
      dropJobs: '手上的{name}差事作廢 {n} 張。',
    },
    kind: { supply: '供料', order: '訂製', field: '外勤', work: '營生' },
    jobTitle: { supply: '供{item} ×{n}', order: '訂製{item} ×{n}', field: '送{item}到{to}', work: '在{at}做工 {h} 小時' },
    jobPay: '{silver} 兩・聲望 +{rep}',
    jobDue: '剩 {left} 天',
    jobDueToday: '今日截止',
    jobLocked: '要{rank}',
    jobNone: '今天這裡沒有差事。',
    mineNone: '手上沒有{name}的差事。',
    perkLabel: {
      sell: '{at}收購{what} {pct}',
      buy: '{at}買價{pct}',
      service: '{svc}{pct}',
      point: '{loc}{pt}上限 +{add}',
      access: '門路：{loc}{label}',
      gatherFat: '{g}疲累 {pct}',
      rockSafe: '落石不傷',
      recipe: '配方：待煉藥引擎定案',
      note: '{text}（之後開放）',
    },
    perkAt: { smith: '鐵鋪', apoth: '藥鋪', market: '商號' },
    perkWhat: { ore: '礦料', herb: '藥材', potion: '成藥' },
    perkSvc: { heal: '傷兵帳診療' },
    perkG: { ore: '挖礦', herb: '採藥' },
    skill: { probe: '探脈', probe_sell: '賣礦脈位置' },
    // 探脈
    probe: {
      btn: '探脈', note: '{h} 小時・疲 +{fat}',
      tip: '窯幫把頭的手藝：花 {h} 小時找新礦脈（同一處 {cd} 日內只能探一次）。',
      noOre: '這裡沒有礦脈可探。',
      cool: '這一帶 {left} 日內才探過，石頭還沒「醒」。',
      full: '這一帶的新礦脈已經夠多了。',
      vein: '探到一處新礦脈：{item}（{life} 日後枯竭）。',
      scrap: '只找到碎礦：{item} ×{n}。',
      miss: '敲了半天，沒有脈。',
      rock: '探脈時頂上落石，生命 −{d}。',
      rockSafe: '頂上落石，你早一步讓開了（窯頭）。',
      dry: '{loc}的{label}（{item}）枯竭了。',
      veinTag: '剩 {left} 日',
      sellBtn: '賣礦脈位置', sellNote: '聲望 +{rep}',
      sellNone: '你沒有探到、還沒枯竭的礦脈。',
      sold: '把{loc}的{item}礦脈位置報給窯幫，聲望 +{rep}。',
    },
    epitaph: { guild: '{name}{rank}', main: '{name}{rank}', origin: '平民出身' },
  };

  D.ROUTE = ROUTE;
  D.ROUTES = ROUTES;
  D.ROUTE_STR = ROUTE_STR;
})();
