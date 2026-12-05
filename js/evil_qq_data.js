/* 《山海錄》窮奇寨（DEV-EVIL-QQ；依據 docs/specs/SPEC-EVIL.md v0.2 第 5.1、6.4.4–6.4.5、9.7、10.1–10.2 節）— 資料
 * 載入時掛上去（要在 js/black_data.js 之後、js/sites.js 之前）：
 *   D.SITES['YJ-05'] 斷路幫窩（新點；聽說了才出現、自成一區，照暗路點的規則：SPEC-ART2 3.1）；岔口路障的「路障」一棟在 js/black_data.js
 *   D.ROUTES.qiongqi 的入口、差事、好處（框架在 js/evil.js）；D.QQ 數字、D.QQ_STR 字串；門路三條（SPEC-GUIDE 4.6）
 * 規則在 js/evil_qq.js。 */
'use strict';

(function () {
  const D = window.SHL_DATA;
  if (!D || !D.ROUTES || !D.ROUTES.qiongqi) return;

  // ================= 新地點：斷路幫窩（YJ-05，連野徑岔口 0.5 小時；不在任何管轄內＝窩裡躲的日子王法通緝照「離開管轄」淡掉） =================
  if (D.SITES) D.SITES['YJ-05'] = { id: 'duanluwo', look: 'hut', ic: 'n_site_hut', area: null, // DEV-WILD-a：不再隱藏；S.known.duanluwo＝被引薦過（入夥、差事要引薦）
    pack: 'DEV-EVIL-QQ', attach: { to: 'chakou' }, risk: '中',
    visit: '幾間木屋圍著一面獨眼旗。門口的人上下打量你，沒攔。',
    svc: [{ type: 'den', name: '幫主屋', npc: { name: '幫主', title: '斷路幫' }, hours: [0, 1440], buys: ['beast'] }] }; // DEV-WILD-a：沒引薦也能做點買賣：收獸皮獸肉（不擺貨架：存檔不多一家店，js/bp_data.js BY_ID 開「買賣」卡）

  D.QQ = {
    ENTRIES: ['duanluwo_0', 'luzhang_0'], DEN: 'duanluwo', GATE_AT: 'luzhang',
    // 5.1.2 守卡：一班 4 小時（白天或黃昏開班）、4–6 人；照章 3 兩、勒索 6 兩；定額 12（收足上評、過半中評、其餘下評）
    //   報酬：底薪 20＋收到的 50%；門功 上 3／中 2／下 1；放走窮人該班 −0.5；每班匪勢 +0.5；勒索藥農、行商灰窯好感 −1／人
    GATE: { n: [4, 6], hours: 4, fee: 3, extort: 6, quota: 12, mid: 0.5, base: 20, share: 0.5, rep: [1, 2, 3], freeRep: 0.5, power: 0.5, favor: -1,
      // 過路的人（w 權重、purse 帶的錢、armed 帶刀機率）；named＝從灰窯鎮的居民挑一位有名字的人（過 SHL_NPC.pickable('extort')）
      who: {
        herb: { w: 30, name: '藥農', purse: [4, 12], armed: 0.1, named: true, favor: true },
        merchant: { w: 25, name: '行商', purse: [10, 30], armed: 0.3, named: true, favor: true },
        salt: { w: 15, name: '私鹽販', purse: [6, 20], armed: 0.5, named: true },
        refugee: { w: 15, name: '難民', purse: [0, 4], armed: 0, named: true, poor: true },
        escort: { w: 10, name: '鏢師', purse: [15, 40], armed: 1 },
        patrol: { w: 5, name: '破曉巡邏', patrol: true },
      },
      // 看得出什麼：照口才與鑑物（同從軍查貨的寫法）。看出來的機率 a + k × (說服＋鑑物)，估錢的誤差 est
      tell: { a: 0.4, k: 0.01, hi: 0.95 }, est: { a: 0.5, k: 0.01, lo: 0.1 },
      foe: { armed: ['townsman'], escort: ['escort_guard'], patrol: ['patrol', 'patrol'] },
    },
    POWER: { rob: 1, arms: 1 },                       // 10.1：劫道差事 +1、收刀 +1（守卡 +0.5 在 GATE）
    FENCE: { n: [3, 5], keep: 0.2, goods: ['salt', 'hide_fine', 'ore_cu', 'pot_hp'] },   // 銷贓：寨裡的帶記號貨 3–5 件，賣得的錢交回、抽兩成
    SCOUT: { at: ['yizhan', 'huiyao'], hours: [8, 18] },                                  // 探巡邏：白天到驛站或灰窯看一眼
    ARMS: { n: 2, mult: 1.1 },                        // 收刀：交 2 件兵器，照行情 ×1.1
    ESCORT: { foes: ['escort_guard', 'escort_guard'], goods: [3, 4], keep: 0.6 },  // 帶隊劫鏢（兩名嘍囉擋住其餘的人，你打兩個鏢師）
    HOLD: { days: 3, fee: 5 },                        // 6.4.4 斷路幫窩關押：3 日免費，之後每日 5 兩
    RANSOM: { share: 0.5, step: 1, days: 1 },         // 6.4.5 交給寨裡（肉票）：寨裡開中間那一檔，隔日結果；你分一半
    STALL: 1.1,                                       // 嘍囉：黑攤收購 0.50 → 0.55
    FLAG: { p: 0.15 }, WHISTLE: { p: 0.30, every: 3 }, // 小頭目亮寨旗、當家喚獸哨：行商直接交錢
    DIVIDEND: 1.5, CREW_PLUS: 1,                      // 當家：每日 人手 × 1.5 兩；斷路幫人手上限 +1
    FLAG_B: 50, FLAG_FEE: 5,                          // 10.2 路障換旗：匪勢 ≥ 50 買路錢 3 → 5
    RAZE: { foes: ['bandit', 'bandit'], days: 5, favor: 2, power: -3 },          // 9.7 拆路障
    HERB: { reward: 20, every: 5, days: 6, foes: ['bandit', 'bandit'] },         // 9.7 護送藥農（灰窯委託板）
    LAST: { days: 3, cut: 20 },                       // 4.8 叛寨後替寨裡辦最後一趟劫道：追殺值 −20
  };

  // ================= 窮奇寨的入口、差事、好處（5.1.1、5.1.3） =================
  const Q = D.ROUTES.qiongqi, J = D.EVIL.JOB.rep;
  Q.entries = D.QQ.ENTRIES.slice();
  Q.jobs = [
    { kind: 'qq_rob', min: 0, w: 3, rep: J[0] },
    { kind: 'qq_fence', min: 0, w: 2, rep: J[0] },
    { kind: 'qq_scout', min: 0, w: 2, silver: 10, rep: J[0] },
    // 規格寫守卡最低正式，但升正式的功績就是「守卡拿到上評」：嘍囉也能站班，否則升不上去（回報第 3 段）
    { kind: 'qq_gate', min: 0, w: 3, at: ['luzhang_0'] },
    { kind: 'qq_arms', min: 1, w: 2, rep: J[1] },
    { kind: 'qq_escort', min: 2, w: 1, rep: J[2] },
  ];
  const note = (text) => ({ kind: 'note', text });
  Q.perks = [
    [note('岔口黑攤收贓 0.50 → 0.55'), note('過岔口路障免買路錢'), note('黑攤會先說今天哪一段路有行商要過')],
    [note('劫行商時亮著寨旗：對方直接交錢 +15%'), note('斷路幫窩可以躲（窩裡不歸王法管）；王法賄賂 ×0.8'), note('被捕時寨裡會來撈人')],
    [note('路障買路錢分成：每日 人手 × 1.5 兩'), note('喚獸哨：劫行商時對方丟下貨跑掉 +30%（每 3 日一次）'), note('斷路幫人手上限 +1')],
  ];

  D.QQ_STR = {
    kind: { qq_rob: '劫道', qq_fence: '銷贓', qq_scout: '探巡邏', qq_gate: '守卡', qq_arms: '收刀', qq_escort: '劫鏢' },
    title: { qq_rob: '劫一趟：在{at}埋伏過路的', qq_fence: '銷贓：把寨裡的 {n} 件貨賣掉、錢交回', qq_scout: '探巡邏：到{at}看巡邏幾時出發', qq_gate: '守卡：在岔口路障站一班', qq_arms: '收刀：交 {n} 件兵器給寨裡', qq_escort: '帶隊劫鏢：帶兩個嘍囉劫一輛鏢車' },
    why: { rob: '還沒在{at}得手。', fence: '貨還沒賣完。', fenceOwe: '賣得的 {n} 兩要交回，身上不夠。', scout: '還沒到{at}看過巡邏。', gate: '還沒站完這一班。', arms: '兵器 {have}/{n}。', escort: '還沒劫到鏢車。', here: '要在斷路幫窩或岔口路障交差。' },
    fenceGot: '寨裡交給你 {n} 件帶記號的貨。', fenceFull: '行囊放不下寨裡的貨。', scoutSaw: '你在{at}看清了巡邏出發的時辰。',
    gateAct: '開班', gateWhen: '守卡要在白天或黃昏開班。',
    gTitle: '守卡 {i}/{n}・{who}', gText: '{who}走到橫木前。{est}{knife}（這班收了 {got}/{quota} 兩）',
    est: '看樣子身上有 {lo}–{hi} 兩', estNo: '看不出身上帶了多少', knife: '，腰上掛著刀。', noKnife: '。',
    pass: '放行', passNote: '不收', toll: '收買路錢', tollNote: '{n} 兩・照章・勒索', ext: '加價勒索', extNote: '{n} 兩・勒索', rob: '搶', robNote: '全拿・劫道', robFight: '搶', robFightNote: '他帶著刀・打一場', free: '放走', freeNote: '窮人・不收・寨裡看輕',
    fight: '動手', fightNote: '傷官・重罪', patrolText: '{who}走到橫木前，看了你一眼。',
    rPass: '你抬起橫木，讓{who}過去了。', rToll: '{who}數了 {n} 兩給你。', rExt: '{who}咬著牙交了 {n} 兩。', rRob: '你把{who}身上的 {n} 兩全拿了。', rShort: '{who}身上沒那麼多錢。', rFree: '你揮揮手讓{who}過去。旁邊的嘍囉撇了撇嘴。', rFled: '{who}趁亂跑了。',
    settle: '守卡收班', settleText: '這班收了 {got} 兩（定額 {quota}）：{grade}。寨裡給底薪 {base} 兩，加你收到的一半。', grade: ['', '下評', '中評', '上評'],
    escortAct: '出發', escortWin: '鏢車到手了：{what}。', escortNo: '鏢車沒劫成。', chenghuang: '乘黃鏢局記下了這筆帳。',
    flag: '亮寨旗喝令', flagNote: '對方直接交錢 {p}%', whistle: '吹喚獸哨', whistleNote: '對方丟下貨跑掉 {p}%・每 3 日一次',
    flagOk: '行商看見獨眼旗，臉都白了，把貨和錢擱在路邊就走。劫得{what}，{n} 兩。', flagNo: '行商的護衛把刀拔了出來：不吃這一套。', whistleOk: '哨聲一響，草叢裡像有東西在動。行商丟下車子跑了。劫得{what}，{n} 兩。', whistleNo: '哨聲飄出去，什麼也沒來。',
    tipBtn: '問商隊', tipNote: '今天哪一段路有行商要過', tip: '攤主壓低聲音：「今天有一隊行商會經過{at}。」', tipDone: '今天已經問過了。',
    dividend: '路障的買路錢分成送到了：{n} 兩。',
    hold: '關進窩裡・{name}', holdNote: '{d} 日免費・之後每日 {fee} 兩', held: '你把{name}交給幫裡的人看著。', holdList: '窩裡關著：{name}（第 {d} 日）',
    take: '帶走・{name}', takeNote: '扛回行囊', took: '你把{name}扛了出來。', release: '放人・{name}', releaseNote: '解開讓他走', released: '你把{name}放了。',
    hand: '交給寨裡勒贖・{name}', handNote: '{payer}・寨裡開 {n} 兩・你分一半', handNone: '沒有人會付錢', handed: '你把{name}交給寨裡當肉票。口信明天就到。',
    paid: '寨裡收到了{name}的贖金，你那份 {n} 兩送到了。人放回去了。', reported: '{name}的家人報了官，寨裡沒拿到錢，只好把人放了。', fee: '窩裡關人的錢：{n} 兩。', feeNo: '你付不出窩裡關人的錢，幫裡把{name}放了。',
    leftFree: '你不是寨裡的人了，窩裡關著的人被放了出來。',
    raze: '拆路障', razeNote: '打倒守路的人・劫匪 ×2', razed: '你把橫木掀進溝裡。這幾天岔口不收買路錢了。', razeDone: '路障這幾天沒人守。',
    herbPay: '替藥農繳買路錢', herbPayNote: '{n} 兩', herbFight: '護著藥農闖過去', herbFightNote: '劫匪 ×2', herbDone: '藥農過了路障，連聲道謝。回灰窯交委託。', herbQ: '護送藥農過岔口路障', herbWhere: '岔口路障', herbPost: '灰窯委託板貼出一張：藥農要人陪著過岔口路障。',
    last: '辦最後一趟劫道', lastNote: '{d} 日內劫一趟・追殺值 −{n}', lastTook: '幫主點點頭：「辦完這一趟，寨裡少追你一點。」', lastDone: '最後一趟辦完了。窮奇寨的追殺值 −{n}。',
    flagText: '路障上換了一面獨眼旗，守路的人多了一倍。',
    rescueTip: '尋人的告示寫著：{name}被關在斷路幫窩。',
    shut: '斷路幫的人散了，窩裡空著。',
  };

  // ================= 門路（SPEC-GUIDE 4.6）：一條暗的、一條對面（編號取短：S.guide 存檔有 4,000 字元的預算，tests/e2e-devguidec.js 待驗算 7） =================
  const P = 'DEV-EVIL-QQ';
  if (D.GUIDE && D.GUIDE.WAYS) Object.assign(D.GUIDE.WAYS, {
    an_qq: {
      life: 'an', sys: 'evil_qq', pack: P, dark: true,
      text: '斷路幫在岔口一帶收人，路障那邊說了算。', go: { node: 'luzhang', bld: 'luzhang_0' },
      need: { day: 5 },
      how: { rumor: ['岔口路障那幫人缺手。繳過幾回買路錢的，守路的會多看你一眼。'], see: { fn: 'qqKnown' } },
      done: { rank: ['qiongqi', 0] },
    },
    roam_hu: {
      life: 'roam', sys: 'evil_qq', pack: P,
      text: '灰窯委託板常有藥農要人陪著過岔口路障；不想繳錢，就得打。', go: { node: 'huiyao', bld: 'hy_board' },
      need: { day: 5 },
      how: { rumor: ['藥農說岔口那道路障又多收了，一個人不敢過。'], see: { fn: 'qqHerbQ' } },
      done: { ev: 'quest.claimed', where: { kind: 'qq_herb' } },
    },
  });
})();
