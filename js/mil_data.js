/* 《山海錄》從軍（DEV-MIL；依據 docs/specs/SPEC-MIL.md v0.1）— 資料表
 * 常數 D.MIL、字串 D.MIL_STR；兩支軍的身分資料併進 D.ROUTES（破曉 dawn、白虎軍 warlord），新的善惡行為與罪名併進 D.LAW。
 * 為了不和同時進行的其他工作包搶改 data.js、route_data.js，本檔在載入時掛到 window.SHL_DATA 上（要排在 law_data.js、route_data.js 之後）。
 * 數字都是規格的手算初值；規格沒給、必須取值的地方，該行留「取值：」註解。tools/sim_mil.js 驗算過的改動標「L-n 調」。
 * 規則在 js/mil.js（入口條件、退伍條件這些函式由 mil.js 掛到下面的 gates／leave 上）。
 */
'use strict';

(function () {
  const D = window.SHL_DATA;

  const MIL = {
    TERM: 30,                       // 一期 30 日
    DUTY_EVERY: 3,                  // 每 3 日當值一次（入伍日 +3、+6…）
    DUTY_MISS: 2,                   // 連續 2 次沒當值算擅離
    AWOL_DAYS: 3,                   // 擅離後 3 日內沒回營＝逃兵
    PAY_EVERY: 10,                  // 軍餉每 10 日
    PAY: [0, 20, 30, 45],           // 協勇／兵／伍長／什長（外圍不領餉）
    CONSCRIPT_PAY: 0.5,             // 充軍的兵領半餉
    DISCHARGE: [0, 30, 45, 70],     // 退伍銀：每服滿一期
    MEAL: { hours: [8, 18], food: 35, meat: 10 },   // 在營每日 2 餐（同牢飯 35）；什長另有肉 +10（取值）
    BUNK: { wake: 6, hp: 30 },      // 營房歇宿：睡到 06:00，照破曉營通鋪（疲累清零、寒意歸 0、生命 +30）
    LEAVE: { days: 5, n: [0, 1, 1, 2] },            // 每期可請一次、最多 5 日；什長兩次
    CONSCRIPT_NOLEAVE: 10,          // 充軍的兵前 10 日不准請假
    GEAR: { 1: ['blade_short', 'buckler', 'leather'], 3: ['helm'] },   // 兵發三件（同押前線），什長另發鐵盔
    SWAP: ['blade_short', 'saber', 'spear'],        // 伍長起可以換長刀或長槍（依序輪換）
    BRIG_H: 24,                     // 禁閉 1 日
    // 守線（4.1）：三波、每波前醫治；敵人取值：灰窯原獸潮的野獸（灰髯狼、山豬）。L-3 調
    LINE: {
      waves: [['wolf', 'wolf'], ['boar', 'wolf'], ['wolf', 'wolf', 'boar']],
      reward: { 3: { rep: 5, silver: 40, def: 0.25 }, 2: { rep: 3, silver: 20, def: 0.15 }, 1: { rep: 1, silver: 0, def: 0.05 }, 0: { rep: 0, silver: 0, def: 0 } },   // def：擊退判定加成（取值，L-3）
    },
    // 查貨（4.2）
    CHECK: {
      hours: 4, n: [4, 6], searchH: 0.5,
      rate: 0.2,                    // 照章抽稅：十抽其二
      extort: 0.35,                 // 刁難多收（取值）
      quota: 50,                    // 每班稅銀定額（L-4 調）：收足＝上評
      mid: 0.6,                     // 收到定額的六成＝中評；更少＝下評（取值）
      fine: 0.5,                    // 搜出私貨：私貨價值的五成罰沒進財庫（取值）
      bribe: [5, 20],               // 收錢放行 5–20 兩（私鹽販出得多：上限 +10，取值）
      pReport: 0.12,                // 收一次錢被同袍檢舉的機率（取值，L-4）
      skim: 0.3,                    // 剋扣：吞下這班稅銀的三成（取值）
      seasonTax: 300,               // 什長功績：一期內稅卡收足 300 兩（取值；規格寫「一季內稅卡收足定額」）
      tell: { a: 0.3, k: 0.01, hi: 0.9 },   // 看出緊張：clamp(0.3 + 0.01 × 說服, 0.3, 0.9)
      est: { a: 0.5, k: 0.008, lo: 0.1 },   // 估貨值的誤差：±max(0.1, 0.5 − 0.008 × 鑑物)
      // 過關的人：權重、報的貨值、藏的東西（hide：私貨價值）、刁難是否算欺負弱者
      who: {
        merchant: { name: '行商', w: 3, val: [50, 110], pHide: 0.15, hide: [20, 50] },
        escort: { name: '鏢車', w: 1, val: [100, 200], pHide: 0.1, hide: [30, 60] },
        refugee: { name: '難民', w: 2, val: [0, 10], weak: true },
        herbal: { name: '藥農', w: 2, val: [20, 50] },
        salt: { name: '私鹽販', w: 1.5, val: [30, 60], pHide: 1, hide: [60, 100], salt: true },
        fugitive: { name: '可疑的人', w: 0.5, val: [10, 30], fugitive: true },
      },
      O: 1, P: -0.3,                // 抓到通緝犯：渡陰關治安 +1；刁難難民或行商：繁榮 −0.3（取值）
    },
    AUDIT: { skim: 0.15, lie: 0.2, max: 0.6 },      // 期滿對帳：每剋扣一次 +15%、每謊報一次 +20%，最多 60%（取值，L-4）
    NIGHT: { hours: 4, p: 0.25, foe: ['bandit'] },  // 守夜：黑夜守 4 小時，25% 遇襲（取值）
    TAG: { hours: 1 },                               // 收屍還牌：在指定地點找 1 小時
    SMUGGLE: { foes: ['bandit', 'bandit'], bribe: [15, 25], seize: 30 },   // 緝私：真查要打兩個私鹽幫；收錢 15–25；沒收的私鹽 30 兩進財庫（取值）
    CATCH: { foe: ['deserter'] },
    PATROL: { risk: 0.7 },          // 巡過的官道段當日風險 ×0.7（取值）
    TARGETS: { tag: ['kugu', 'chakou'], clear: ['guyao', 'jiku'], smuggle: ['chakou'], catch: ['fuzhao', 'kugu'] },
    OP_REP: { patrol: 1, night: 1, convoy: 2, clear: 2, tag: 1, tax: 1, smuggle: 2, catch: 2 },
    TREASON: { silver: 60, def: -0.3, p: 0.25 },     // 通敵：賣一次防線情報 60 兩；下一次獸潮守方判定 −0.3；獸潮過後 25% 查出（取值）
    DESERT_W: 30,                   // 逃兵直接掛到「通緝」檔（檔次直接設為通緝）。L-5 調：20 → 30（20 隔天早上就退回嫌疑）
    TREASON_W: 80,                  // 通敵查出：死罪檔
    CONSCRIPT: { buyout: 80, places: ['duyin', 'huiyao'] },   // 花錢買替 80 兩（取值）；白虎軍地界：渡陰關、灰窯鎮
    POST: { days: 3, tide: 'poxiao', redmist: 'shigu', typhoon: 'chakou', bandit: 'yizhan', banditB: 60 },   // 調防：地點與匪勢門檻（取值）
    CAMP: { dawn: ['poxiao', 'duyin'], warlord: ['duyin', 'huiyao'] },    // 在營（軍糧）的聚落
    JUR: { dawn: 'jun', warlord: 'wang' },          // 軍法：破曉用軍規、白虎軍用王法
    // 倒賣軍需（SPEC-DARK 4.5；DEV-DARK-e）。抓丁充數不在這裡：它是向牙行收人，屬販人線，等 DEV-14（SPEC-EVIL 第 7 節）
    EMB: {
      crate: { dawn: [['ration', 6], ['pot_hp', 3], ['blade_short', 1]], warlord: [['ration', 4], ['pig_iron', 4], ['blade_short', 1]] },
      mark: { dawn: 'jun', warlord: 'guan' },       // 拆出來的貨帶記號，c: 'embezzle'
      hours: 0.5,                                   // 拆箱
      audit: 0.6, lost: 0.35,                       // 到期沒送到：軍需查帳 0.6；報遭劫 0.35（謊報次數 +1）
      jun: { per: -0.1, cap: -0.2 },                // 流向 jun：破曉下一次獸潮守方 −0.1／箱，上限 −0.2
      F: 20,                                        // 白虎：渡陰關援助金 −20／箱
      stall: 0.7,                                   // 黑攤的斷路幫收軍糧、兵器 ×0.70
    },
    // 軍械坊官單（SPEC-DARK 4.2 末列，灰）：渡陰關軍械坊收制式刀槍，每日 6 件
    GUAN: { price: 14.5, cap: 6, F: 4, rep: 1 / 3, O: 0.1 / 3 },
  };

  // 兩支軍：同一套軍階（外圍、兵、伍長、什長），框架的階名對應寫在 rankTags
  const ranksTag = ['外圍', '正式', '正式', '核心'];
  const milJobs = (ops) => ops.map(([op, min, w, at]) => Object.assign({ kind: 'mil', op, min, w }, at ? { at } : {}));
  const ROUTES = {
    dawn: {
      faction: 'dawn', slot: 'main', short: '破曉', name: '破曉軍團', mil: true,
      ranks: ['協勇', '兵卒', '伍長', '什長'], rankTags: ranksTag,
      gates: [
        {},   // 報名當協勇：不簽約、隨時可走（mil.js 掛 check：逃兵不收）
        { rep: 10, karma: ['normal', 'good', 'yi'], feat: { id: 'mil_order', label: '做過一件軍令', count: { key: 'mil:order:dawn', n: 1 } } },
        { rep: 25, feat: { id: 'mil_top', label: '守線拿到一次上評', count: { key: 'mil:top:dawn', n: 1 } } },
        { rep: 45, feat: { id: 'mil_tide3', label: '守住一次獸潮全三波', count: { key: 'mil:tide3:dawn', n: 1 } } },
      ],
      entries: ['px_drill', 'dy_board'],
      enemies: [],
      leave: { anytime: true },
      expireRep: 0,
      perks: [
        [{ kind: 'info', text: '可以接巡官道、守夜、押軍需、收屍還牌', data: {} }],
        [{ kind: 'buy', key: 'mil', at: ['px_quarter'], mult: 0.9 }, { kind: 'info', text: '軍餉每 10 日 20 兩；在營軍糧、營房免費；發短刃、木盾、皮甲', data: {} }],
        [{ kind: 'buy', key: 'mil', at: ['px_quarter'], mult: 0.85 }, { kind: 'info', text: '軍餉 30 兩；可換長刀或長槍', data: {} }],
        [{ kind: 'buy', key: 'mil', at: ['px_quarter'], mult: 0.8 }, { kind: 'info', text: '軍餉 45 兩；軍糧有肉；發鐵盔；可請兩次假', data: {} }],
      ],
      jobs: milJobs([['patrol', 0, 3], ['night', 0, 2], ['convoy', 0, 2], ['tag', 0, 2], ['clear', 1, 1.5]]),
    },
    warlord: {
      faction: 'warlord', slot: 'main', short: '白虎軍', name: '白虎軍', mil: true,
      ranks: ['民伕', '營兵', '伍長', '什長'], rankTags: ranksTag,
      gates: [
        {},
        { rep: 10, feat: { id: 'mil_order', label: '做過一件軍令', count: { key: 'mil:order:warlord', n: 1 } } },
        { rep: 25, feat: { id: 'mil_top', label: '查貨拿到一次上評', count: { key: 'mil:top:warlord', n: 1 } } },
        { rep: 45, feat: { id: 'mil_season', label: '一期內稅卡收足 ' + MIL.CHECK.seasonTax + ' 兩', count: { key: 'mil:season:warlord', n: 1 } } },
      ],
      // 白虎軍：渡陰關關樓（守關營）、灰窯鎮鎮衙
      entries: ['dy_tower', 'hy_board'],
      enemies: [],
      leave: { anytime: true },
      expireRep: 0,
      perks: [
        [{ kind: 'info', text: '可以接巡官道、守夜、押軍需', data: {} }],
        // 取值：白虎軍沒有自己的軍需帳，九折給在渡陰關軍械坊（見回報）
        [{ kind: 'buy', key: 'mil', at: ['dy_smith'], mult: 0.9 }, { kind: 'info', text: '軍餉每 10 日 20 兩；在營軍糧、營房免費；發短刃、木盾、皮甲；守稅卡、緝私、抓逃兵', data: {} }],
        [{ kind: 'buy', key: 'mil', at: ['dy_smith'], mult: 0.85 }, { kind: 'info', text: '軍餉 30 兩；可換長刀或長槍', data: {} }],
        [{ kind: 'buy', key: 'mil', at: ['dy_smith'], mult: 0.8 }, { kind: 'info', text: '軍餉 45 兩；軍糧有肉；發鐵盔；可請兩次假', data: {} }],
      ],
      jobs: milJobs([['patrol', 0, 3], ['night', 0, 2], ['convoy', 0, 2], ['tax', 1, 3, ['dy_tower']], ['smuggle', 1, 2], ['catch', 1, 1.5]]),
    },
  };
  // 黑買主（SPEC-DARK 3.1；js/dark.js 把帶 at 的併進登記表）：斷路幫只收拆箱拆出來的軍糧與兵器；官單收制式刀槍（灰，不算善惡）
  ['dawn', 'warlord'].forEach((f) => {
    const take = 'marked:' + MIL.EMB.mark[f] + ':embezzle';
    const stall = { who: 'duanlu', at: 'heitan_0', stance: '黑', take, mult: MIL.EMB.stall };
    ROUTES[f].buyers = { ration: [Object.assign({ id: 'heitan:' + f + ':ration', base: 'duyin' }, stall)], eq: [Object.assign({ id: 'heitan:' + f + ':eq', flow: 'arms' }, stall)] };
  });
  ROUTES.warlord.buyers.zhishi = [{ id: 'dy_smith:guandan', who: 'dy_smith', at: 'dy_smith', stance: '灰', price: MIL.GUAN.price, cap: MIL.GUAN.cap, deed: 'mil_guandan' }];
  Object.assign(D.ROUTES, ROUTES);

  // 任務物品（不能丟、不能賣：bound）
  if (!D.ITEMS.mil_crate) D.ITEMS.mil_crate = { name: '軍需箱', g: '箱', ic: 'parcel', wt: 4, stack: 1, type: 'quest', bound: true, desc: '封了火漆的軍需，要送到另一處營裡。' };
  if (!D.ITEMS.mil_tag) D.ITEMS.mil_tag = { name: '無主軍牌', g: '牌', ic: 'dogtag', wt: 1, stack: 1, type: 'quest', bound: true, desc: '在野地裡找回的軍牌，交回營裡。' };

  // 善惡行為與罪名（接 js/law.js 的 SHL_LAW.act／addW）
  Object.assign(D.LAW.DEEDS, {
    mil_bribe: { cls: 'evil', base: 2, play: '從軍：收錢放行（輕惡）' },
    mil_skim: { cls: 'evil', base: 8, play: '從軍：剋扣稅銀（中惡）' },
    mil_treason: { cls: 'evil', base: 50, heavy: true, play: '從軍：通敵（重惡）' },
    mil_harass: { cls: 'evil', base: 2, tmul: true, play: '從軍：刁難難民（輕惡）' },
    mil_mercy: { cls: 'good_light', base: 0.25, play: '從軍：放走逃難的人（輕善）' },
    mil_free: { cls: 'good_light', base: 0.25, play: '從軍：放走逃兵（輕善）' },
    mil_guandan: { cls: 'none', play: '軍械坊官單（灰，不算善惡；DEV-DARK-e）' },
  });
  Object.assign(D.LAW.CHARGES, { mil_desert: { wang: MIL.DESERT_W, jun: MIL.DESERT_W }, mil_treason: { wang: 0, jun: MIL.TREASON_W, felony: true } });
  Object.assign(D.LAW_STR.deed, { mil_bribe: '收錢放行', mil_skim: '剋扣稅銀', mil_treason: '通敵', mil_harass: '刁難難民', mil_mercy: '放走逃難的人', mil_free: '放走逃兵' });
  Object.assign(D.LAW_STR.charge, { mil_desert: '逃兵', mil_treason: '通敵' });

  D.ROUTE_STR.kind.mil = '軍令';
  D.MIL = MIL;
  D.MIL_STR = {
    deserter: '逃兵',
    info: {
      outer: '外圍不簽約、不當值、不領餉；接軍令累積聲望，聲望 10 並做過一件軍令可以入伍。',
      term: '服役第 {d}/{n} 日・第 {k} 期{con}',
      con: '（充軍，領半餉）',
      due: '這一期服滿了：可以退伍（領退伍銀 {pay} 兩）或續役。',
      duty: '下次當值：第 {d} 日{today}',
      dutyToday: '（今天，要點卯並交一件軍令）', dutyDone: '（今天已點卯）',
      missed: '連續沒當值 {n} 次（{max} 次算擅離）',
      awol: '擅離中：第 {d} 日前回營，罰餉一旬、禁閉 1 日；過了就是逃兵。',
      pay: '下次軍餉：第 {d} 日 {n} 兩{fine}', fine: '（罰餉 {n} 旬）',
      leave: '請假 {used}/{max}', onLeave: '請假中：到第 {d} 日',
      post: '調防：{why}，到第 {d} 日在{at}點卯',
      line: '守線召集：到{town}報到（獸潮第 {d} 日前）',
    },
    op: {
      patrol: { title: '巡官道：到{to}再回營', note: '走到{to}算巡過，回任一營交差' },
      night: { title: '守夜：在營裡守一個黑夜', note: '黑夜才能守，4 小時' },
      convoy: { title: '押軍需：送到{to}', note: '軍需箱不能丟' },
      clear: { title: '清窟：到{to}清一層', note: '' },
      tag: { title: '收屍還牌：到{to}找回軍牌', note: '' },
      tax: { title: '守稅卡：在關樓查貨一班', note: '4 小時，來 4–6 個人' },
      smuggle: { title: '緝私：到{to}攔私鹽幫', note: '' },
      catch: { title: '抓逃兵：到{to}帶回逃兵', note: '' },
    },
    act: { run: '執行', field: { tag: '找軍牌', smuggle: '攔私鹽幫', catch: '搜逃兵' }, treason: '賣防線情報', treasonNote: '{n} 兩・通敵（重惡）',
      unpack: '拆箱', unpackNote: '半個時辰・交不了差', unpackTip: '撬開軍需箱的火漆，把貨拿出來。拆出來的貨帶著軍物記號；軍令到期沒送到會查帳。',
      lost: '報遭劫', lostNote: '軍令作廢・查帳機率降到 {p}%，但算一次謊報' },
    why: {
      ban: '{name}不收逃兵。', banDawn: '破曉的逃兵，白虎軍不收。', banWarlord: '白虎軍的逃兵，破曉要善名以上才收。',
      wanted: '被王法通緝中，白虎軍不收。', room: '行囊要空出 {n} 格放制式裝備。',
      inService: '在役中不能退出；要服滿一期，從「退伍」走。', terms: '要服滿 {n} 期（現在 {have} 期）。', termsLabel: '服滿 {n} 期（{have}/{n}）',
      service: '要在役（入伍、沒擅離）才能升。', night: '黑夜才能守夜。', notWorked: '還沒辦完：{note}', toEntry: '要送到{to}。', opened: '軍需箱拆了，交不了差。',
      noLeave: '這一期不能再請假。', leaveFirst: '充軍頭 10 日不准請假。', leaveFront: '戴罪立功的第一期不能請假。',
    },
    log: {
      enlist: '在{name}簽了一期（{n} 日）：成為{rank}。領了制式裝備：{gear}。',
      conscript: '被白虎軍抓了丁：充軍一期，成為營兵。案子先擱著，服滿就銷。',
      front: '破曉把你留了下來：戴罪立功，直接入伍為兵卒（第一期不能請假）。',
      restore: '{name}照舊記你的階：{rank}。',
      dutyDay: '今天是{name}的當值日：回營點卯，交一件軍令。',
      dutyDone: '當值：今天在{name}點過卯了。',
      missed: '昨天沒有當值（連續 {n} 次）。',
      awol: '連續 {n} 次沒當值，{name}記你擅離。{d} 日內不回營就是逃兵。',
      back: '回營銷了擅離：罰餉一旬、禁閉 1 日。',
      desert: '你成了{name}的逃兵。{jur}把你掛上通緝；制式裝備成了贓品（{name}的軍物）。',
      pay: '領了{name}的軍餉 {n} 兩。', payFined: '這一旬的軍餉被罰掉了。', payAwol: '擅離中，這一旬沒有軍餉。',
      meal: '營裡開飯，飽食 +{n}。',
      bunk: '在營房睡了一夜：疲累清零、生命 +{n}。',
      termDone: '{name}這一期服滿了（第 {k} 期）。回營辦退伍或續役。',
      conscriptDone: '充軍一期服滿，案子銷了。',
      renew: '續役一期：第 {k} 期開始。',
      discharge: '退伍：領退伍銀 {pay} 兩，繳回制式裝備。階級與聲望保留。',
      lost: '少繳了 {n} 件制式裝備，賠 {pay} 兩。',
      buyout: '花 {n} 兩找人頂了你的兵缺；案子銷了。',
      leave: '請假到第 {d} 日。', unleave: '銷假回營。',
      swap: '把{from}換成{to}。',
      helm: '升什長，另發鐵盔。',
      lineCall: '獸潮直撲{town}！破曉召集在役的兵：到{town}報到守線。',
      lineAbsent: '守線沒到：算一次沒當值。',
      lineNoQuest: '你在役，獸潮改走守線；委託板的「擊退獸潮」不領。',
      lineGrade: '守線{grade}：聲望 +{rep}{silver}。',
      treason: '把防線的情報賣了，{n} 兩到手。',
      treasonCaught: '通敵的事被查出來了：軍規掛你死罪。',
      report: '收錢的事被同袍檢舉：罰餉一旬、禁閉 1 日。',
      brig: '禁閉一日。',
      audit: '期滿對帳，{what}被查出：降為{rank}，罰餉一旬。',
      auditSkim: '剋扣的稅銀', auditLie: '謊報的軍功', repay: '吞的稅銀加倍吐回 {n} 兩。',
      postStart: '{name}調防：{why}，{d} 日內當值改到{at}點卯。',
      postCheck: '在{at}點卯（調防）。',
      patrolled: '巡過{to}，這一段官道今天安穩些。',
      cleared: '{to}清了一層，回營交差。',
      tagFound: '在{to}翻找了一個時辰，找到一面無主軍牌。',
      fine2: '亮出{name}的軍籍：罰金加倍，{n} 兩。',
      unpack: '撬開軍需箱的火漆：{what}。箱子劈了當柴。',
      junFlow: '破曉的軍需帳上少了幾箱。下一次獸潮，牆上的人手裡會少點東西。',
      fFlow: '渡陰關的軍需帳對不上，援助金被挪去補了 {n} 兩。',
      lost: '回營報說軍需在路上被劫了。管帳的人看了你很久。',
      auditPass: '軍需帳對過了，這回沒查到你頭上。',
      embCaught: '{name}查出軍需是你倒賣的：{jur}記你倒賣軍需{rank}。',
      embRank: '，降為{rank}',
      guandan: '軍械坊收了制式刀槍：白虎軍守關更硬了些。',
    },
    post: { tide: '獸潮將至', redmist: '紅霧潮', typhoon: '颶風過後修橋', bandit: '匪勢高' },
    grade: ['無評', '下評', '中評', '上評'],
    ev: {
      lineTitle: '守線・{town}',
      lineText: '獸群壓在{town}外頭。破曉的兵一個個上牆，伍長點了你的名。三波：每波前醫官會替你包紮；打起來不能撤，兩波之間可以請退（評等降一級）。',
      lineGo: '上牆', lineGoNote: '第 1 波：{foes}', lineSkip: '不去', lineSkipNote: '算一次沒當值',
      midTitle: '守線・第 {n} 波守住了',
      midText: '獸群退了一陣。醫官過來替你包紮。下一波：{foes}。',
      midGo: '繼續守', midGoNote: '第 {n} 波', midOut: '請退', midOutNote: '評等降一級（{grade}）',
      endTitle: '守線結束・{grade}',
      endText: '回營報功。照實報是{grade}：聲望 +{rep}{silver}。',
      report: '照實上報', reportNote: '{grade}',
      lie: '謊報上評', lieNote: '聲望 +{rep}；期滿對帳有機率查出，降階',
      chkTitle: '查貨・第 {i}/{n} 位：{who}',
      chkText: '{who}遞上貨單：報的貨值 {val} 兩。你估{est}。{tell}這一班已收稅銀 {tax}／定額 {quota} 兩。',
      est: '大概值 {lo}–{hi} 兩',
      tellNervous: '對方眼神亂飄，手一直按著貨。', tellCalm: '對方神色如常。',
      pass: '放行', passNote: '不收稅', tax: '照章抽稅', taxNote: '十抽其二：{n} 兩', search: '搜查', searchNote: '多花半個時辰；搜出私貨照價抽稅並罰沒',
      bribe: '收錢放行', bribeNote: '對方塞 {n} 兩・輕惡', extort: '刁難多收', extortNote: '{n} 兩{weak}', extortWeak: '・欺負難民（輕惡）',
      rPass: '放了{who}過關。', rPassSalt: '放了私鹽販過關。黑水盟記你一筆情。', rMercy: '放了難民過關，沒收一文。',
      rTax: '照章抽了 {n} 兩。', rSearchNone: '搜了一遍，沒有夾帶。照章抽了 {n} 兩。',
      rSearchHide: '搜出夾帶的私貨（約 {v} 兩）！照價抽稅並罰沒，共 {n} 兩。', rSearchFug: '搜出來了：這人是通緝犯。押進關樓，渡陰關治安上升。',
      rBribe: '收了 {n} 兩，揮手放行。', rExtort: '多收了 {n} 兩，對方敢怒不敢言。',
      setTitle: '查貨・交班',
      setText: '這一班收了稅銀 {tax} 兩（定額 {quota}）：{grade}。稅銀要繳進渡陰關的財庫。',
      setReport: '照實繳庫', setReportNote: '{grade}・聲望 +{rep}', setSkim: '剋扣稅銀', setSkimNote: '吞下 {n} 兩・中惡；期滿對帳有機率查出',
      setLie: '謊報上評', setLieNote: '聲望 +{rep}；期滿對帳有機率查出',
      setDone: '稅銀 {n} 兩繳進渡陰關財庫。{grade}，回關樓交差。',
      smTitle: '緝私・{at}', smText: '兩個挑夫挑著鹽包抄小路，看見你的號衣，腳步頓了一下。為首的把一個錢袋往前遞：「軍爺，行個方便。」',
      smFight: '真查', smFightNote: '入戰・私鹽幫 ×2', smBribe: '收錢放行', smBribeNote: '{n} 兩・輕惡；這趟不加聲望',
      smWon: '鹽包扣下了，回營交差。', smTook: '收了 {n} 兩，看著他們走遠。黑水盟記你一筆情。',
      caTitle: '抓逃兵・{at}', caText: '蘆葦裡蹲著一個穿破號衣的人，看見你就跑。', caFight: '追上去', caFightNote: '入戰・逃兵',
      caAfterTitle: '抓逃兵', caAfterText: '逃兵被你按在地上，嘴裡一直說家裡還有老娘。',
      caBring: '帶回營裡', caBringNote: '交差聲望 +2', caFree: '放他走', caFreeNote: '輕善・不加聲望',
      caBrought: '把逃兵綁了，回營交差。', caFreed: '你鬆了手。他磕了個頭，鑽進蘆葦不見了。',
      nightTitle: '守夜遇襲', nightText: '黑夜裡有人摸到營外。',
      draft: '充軍一期（抵罪）', draftNote: '當白虎軍營兵一期，服滿案子銷掉', fine2: '亮出軍籍（罰金加倍）', fine2Note: '{n} 兩，不充軍',
      drafted: '白虎軍的伍長拿繩子一套：「正缺人。」你被編進了營兵。',
      frontTitle: '戴罪立功', frontText: '前線的十天撐過來了。破曉的伍長拍了拍你的肩：「骨頭硬。要留下的話，到校場或募兵處找我：不用考，直接當兵卒，第一期不能請假。」',
      frontYes: '留下（入伍）', frontYesNote: '佔用正式身分', frontNo: '不了', frontNoNote: '',
      frontLeft: '你搖搖頭，伍長沒再多說。',
    },
  };
})();
