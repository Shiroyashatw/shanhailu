/* 《山海錄》DEV-GUIDE-d 補新系統的門路（SPEC-GUIDE 4.6；decisions-pending-1129 十三 5 定案：補，照建議）
 * 暗路四條（假藥、私礦料、兵器賣黑攤、活獸與內丹、倒賣軍需）、鬥坑與押注、鍛劍與比武大會、禁術與妖術、首領（百夫長、窯首）與考績推舉、
 *   人路阻斷（打聽盯梢、攔截押送、尋人帖）與救肉票、對人下手兩條、黑水的放水票（EVIL-HS 當初為存檔刪掉的那條）。
 * 只寫門路資料：不加地點、建築、規則、隨機事件。沒有用「上門」（路上的上門會算進每日新事）；暗路一律 need.day ≥ 7（Q7 乙）。
 * 對人下手（an_rob、an_nab）沒有任何 how：沒有傳聞、上門、閒談講到它們；自己做過時 done() 才記進門路頁（來源「自己摸到的」）。
 * 本檔要在 js/guide.js 之後載入（用 SHL_GUIDE.add 登記，載入檢查照跑；判斷函式掛進 SHL_GUIDE.FN）。id 取短（存檔大小）、避開 jy／rl／jw 字頭（DEV-14）。
 */
'use strict';

(function () {
  const G = window.SHL, D = window.SHL_DATA, GD = window.SHL_GUIDE;
  if (!G || !GD || !D.GUIDE) return;
  const K = G._k, TM = G.Time, S = () => K.S;
  const any = (o) => !!o && Object.keys(o).length > 0;
  const markOf = (it) => it && (it.mark || (it.eq && it.eq.mark));
  const inPack = (f) => S().pack.some((it) => it && f(it));
  const DK = () => window.SHL_DARK, RT = () => window.SHL_ROUTE;
  const pit = () => (S().pit && S().pit.dy) || null;
  const rl = () => (S().world && S().world.renlu) || null; // 讀用；SHL_RENLU.X() 會寫欄位，沒跑過人路的局不去碰
  const wuSp = (id) => !!(D.SPELLS && D.SPELLS[id] && D.SPELLS[id].side && D.SPELLS[id].side.forbidden);
  const darkN = (k) => !!DK() && DK().n(k) > 0;

  Object.assign(GD.FN, {
    faked: () => inPack((it) => it.m && it.m.fake) || !!(S().dark && S().dark.flow && any(S().dark.flow.fake)), // 手上有摻水的湯，或賣出過
    siSold: () => darkN('si'),
    armsSold: () => darkN('arms'),
    liveCore: () => darkN('live') || darkN('core'),
    xunshou: () => !!K.S.known.xunshou, // DEV-WILD-a：馴獸棚不再隱藏，看的是「被引薦過」
    inArmy: () => !!RT() && (RT().rankOf('dawn') >= 0 || RT().rankOf('warlord') >= 0),
    embHave: () => inPack((it) => (markOf(it) || {}).c === 'embezzle'),
    pitIn: () => !!pit(),
    pitFought: () => !!pit() && pit().fought !== null,
    pitBet: () => { const x = pit(); return !!x && ((x.bets || []).length > 0 || !!(x.betN && x.betN[1] > 0)); },
    festOn: () => !!window.SHL_FEST && window.SHL_FEST.lives().length > 0,
    wuPage: () => inPack((it) => D.ITEMS[it.k] && wuSp(D.ITEMS[it.k].spell)),
    wuKnown: () => (S().spells || []).some(wuSp),
    examIn: () => { const L = S().world && S().world.np && S().world.np.lead; return !!L && Object.values(L.ev || {}).some((e) => e && e.cand); },
    renluClue: () => !!rl() && any(rl().clue),
    renluCut: () => !!rl() && !!window.SHL_RENLU && window.SHL_RENLU.cutable().length > 0,
    postOpen: () => S().quests.some((q) => q.renlu && q.status === 'open'),
    rescueOpen: () => S().quests.some((q) => q.kind === 'rescue' && q.hand && q.status === 'open'),
  });

  const P = 'DEV-GUIDE-d';
  D.GUIDE_D_WAYS = {
    // ---- 暗路接齊（SPEC-DARK 4.1–4.5） ----
    yi_fake: {
      life: 'yi', sys: 'route_heal', pack: P, dark: true,
      text: '自己熬的湯藥兌一份水，一碗變兩碗，藥鋪照收；被認出來，那家就不收你的藥，社裡也要除名。',
      need: { did: ['yi_lu'], day: 7 },
      how: { rumor: ['有人賣的湯藥兌了水，喝了只好一半，藥鋪隔天才認出來。'] },
      done: { fn: 'faked' },
    },
    jiang_si: {
      life: 'jiang', sys: 'route_kiln', pack: P, dark: true,
      text: '私礦口挖的料帶著記號，鹽驢棚、鬼市收得比鐵鋪高；稅卡會查，到鎮衙報稅就洗乾淨了。', go: { node: 'chishi' },
      need: { rank: ['yaobang', 1], day: 7 },
      how: { rumor: ['窯幫私礦口出的銅不走稅卡，鹽驢棚那邊收。'] },
      done: { fn: 'siSold' },
    },
    jiang_arm: {
      life: 'jiang', sys: 'route_forge', pack: P, dark: true,
      text: '自己打的兵器，黑攤收得比鐵鋪高，不落款的鬼市也收；刻了名字的刀在匪窩裡被搜出來，會查到你。', go: { node: 'heitan', bld: 'heitan_0' },
      need: { rank: ['honglu', 0], day: 7 },
      how: { rumor: ['黑攤那邊專收沒來歷的刀，價錢比鐵鋪好。'] },
      done: { fn: 'armsSold' },
    },
    lie_live: {
      life: 'lie', sys: 'dark_hunt', pack: P, dark: true,
      text: '野獸打到剩一口氣，捕獸夾一夾就是活的；獸徑底下的馴獸棚收活獸，後巷有人收內丹。盟裡知道了要除名。', go: { node: 'xunshou', bld: 'xunshou_0' },
      need: { day: 10 },
      how: { rumor: ['獸徑那頭有人收活的狼，出的價比皮子高好幾倍。'], see: { fn: 'xunshou' } },
      done: { fn: 'liveCore' },
    },
    jun_emb: {
      life: 'jun', sys: 'mil', pack: P, dark: true,
      text: '押軍需的箱子在野外拆開，貨鬼市收、黑攤也收；拆了的箱子交不了差，查出來就是重罪。', go: { node: 'houxiang', bld: 'houxiang_0' },
      need: { day: 7, fn: 'inArmy' },
      how: { rumor: ['押軍需的兵私下說，一箱拆開來，裡頭的東西後巷都收。'] },
      done: { fn: 'embHave' },
    },

    // ---- 鬥坑與押注（SPEC-ARENA 6） ----
    an_pit: {
      life: 'an', sys: 'pit', pack: P, dark: true,
      text: '骰坊樓下的鬥坑夜裡開打，簽了生死狀才能下場；贏了有錢，輸了就是死。', go: { node: 'houxiang', bld: 'hx_dice' },
      need: { day: 7, known: 'houxiang' },
      how: { rumor: ['骰坊樓下有個坑，夜裡打，簽了生死狀的人才下得去。'], see: { bld: 'hx_dice' } },
      done: { fn: 'pitFought' },
    },
    an_bet: {
      life: 'an', sys: 'pit', pack: P, dark: true,
      text: '鬥坑每晚開盤，押哪一邊都行；自己下場的那晚只能押自己。', go: { node: 'houxiang', bld: 'hx_dice' },
      need: { day: 7 },
      how: { see: { fn: 'pitIn' } },
      done: { fn: 'pitBet' },
    },

    // ---- 鍛劍大會、比武大會（SPEC-EVT 5.2–5.3、SPEC-ARENA 3–4） ----
    jiang_fest: {
      life: 'jiang', sys: 'evt_fest', pack: P,
      text: '鍛劍大會開的時候，鐵鋪收參評的兵器；評上了，名字就傳開。', go: { node: 'huiyao', bld: 'hy_smith' },
      need: { fn: 'festOn' },
      how: { rumor: ['鍛劍大會又要開了，鐵鋪在收件，刀好的人這回要出名。'] },
      done: { ev: 'fest.result', where: { kind: 'forge' } },
    },
    roam_duel: {
      life: 'roam', sys: 'evt_fest', pack: P,
      text: '破曉營校場辦比武，報了名就能上台，打輸了不傷命；沒名氣的先打一場預選。', go: { node: 'poxiao', bld: 'px_drill' },
      need: { fn: 'festOn' },
      how: { rumor: ['破曉營校場要辦比武了，各地能打的都往那邊去。'] },
      done: { ev: 'fest.result', where: { kind: 'duel' } },
    },

    // ---- 禁術與「妖術」（SPEC-MAGIC 7） ----
    an_wu: {
      life: 'an', sys: 'magic', pack: P, dark: true,
      text: '霧經殘頁讀了能學禁術，身子要先讓霧進過；用一回就拿走你身上一樣東西，當著人用，鎮衙以妖術論。', go: { node: 'liekou' },
      need: { day: 10 },
      how: { rumor: ['裂口底下那東西身上掉過幾頁霧經，讀得懂的人不多，讀懂的都老得快。'], see: { fn: 'wuPage' } },
      done: { fn: 'wuKnown' },
    },

    // ---- 首領、考績與推舉（SPEC-NPC-B 5、7） ----
    jun_lead: {
      life: 'jun', sys: 'npcb3', pack: P,
      text: '什長當得久、守過幾回牆，夏天破曉考績時能自己報名接百夫長。', go: { node: 'poxiao', bld: 'px_board' },
      need: { rank: ['dawn', 3] },
      how: { rumor: ['破曉營夏天考績，什長裡挑人接百夫長，守過牆的、比武有名次的都算數。'] },
      done: { ev: 'lead.take', where: { seat: 'seat_dy_recruit' } },
    },
    jiang_lead: {
      life: 'jiang', sys: 'npcb3', pack: P,
      text: '窯頭當得久、探過新脈，窯首推舉時能自己出來爭；拉票、送禮都算數。', go: { node: 'huiyao', bld: 'hy_shrine' },
      need: { rank: ['yaobang', 2] },
      how: { rumor: ['窯首兩年推舉一回，在窯神廟，窯頭都能出來爭。'] },
      done: { ev: 'lead.take', where: { seat: 'seat_yb_head' } },
    },
    live_vote: {
      life: 'live', sys: 'npcb2', pack: P,
      text: '鎮上考績、推舉換人的時候，送禮、拉票、找人替你說話都算數，也能舉薦熟人去爭位子。',
      need: { day: 25 },
      how: { rumor: ['又要考績了，聽說誰送了禮、誰找了人說話，結果就不一樣。'] },
      done: { fn: 'examIn' },
    },

    // ---- 人路阻斷（SPEC-EVIL 9）與救人（6.6） ----
    roam_ask: {
      life: 'roam', sys: 'renlu', pack: P,
      text: '渡陰關常有人夜裡不見；花幾個錢能打聽到下落，天黑以後也能在路口盯梢。', go: { node: 'duyin' },
      need: { day: 8 },
      how: { rumor: ['渡陰關這陣子夜裡常有人不見，關下酒肆的人知道得比告示多。'] },
      done: { fn: 'renluClue' },
      next: ['roam_cut'],
    },
    roam_cut: {
      life: 'roam', sys: 'renlu', pack: P,
      text: '知道押送的路線，那一夜就能攔下來，打、贖都行；救回來的人回家，破曉營有賞。', go: { node: 'duyin', bld: 'dy_board' },
      need: { day: 8 },
      how: { see: { fn: 'renluCut' } },
      done: { deed: 'rescue_sold' },
    },
    roam_find: {
      life: 'roam', sys: 'renlu', pack: P,
      text: '渡陰關委託板上貼著尋人帖；把人找回來，家裡有謝禮。', go: { node: 'duyin', bld: 'dy_board' },
      need: { day: 8 },
      how: { see: { fn: 'postOpen' }, rumor: ['渡陰關的委託板上又多了一張尋人帖，家裡人天天去看。'] },
      done: { ev: 'quest.claimed', where: { kind: 'find' } },
    },
    roam_save: {
      life: 'roam', sys: 'hand', pack: P,
      text: '灰窯委託板上有救人的委託：被斷路幫綁走的人，家裡出錢請人去救。', go: { node: 'huiyao', bld: 'hy_board' },
      need: { day: 8, fn: 'rescueOpen' },
      how: { see: { fn: 'rescueOpen' }, rumor: ['斷路幫又綁了人，家裡湊不出贖金，委託板上有人出錢請人去救。'] },
      done: { deed: 'rescue_captive' },
    },

    // ---- 對人下手（SPEC-EVIL 6）：只在自己做過之後記進門路頁；文字只記事實與後果 ----
    an_rob: {
      life: 'an', sys: 'hand', pack: P, dark: true,
      text: '對人動過手：被搶、被打的人記得你，有人看見就是通緝；在鎮上動手，巡邏會趕來。',
      need: { day: 7 },
      done: { ev: 'npc.rob' }, // 另外：下手事件裡的搶、打傷、殺（law.deed）在檔尾直接記做過
    },
    an_nab: {
      life: 'an', sys: 'hand', pack: P, dark: true,
      text: '綁過人：扛著人過不了有王法的城門，被綁的人家裡會貼尋人帖，認得你的人一輩子記著。',
      need: { day: 7 },
      done: { deed: 'kidnap' },
    },

    // ---- 黑水盟放水票（EVIL-HS 當初為存檔上限刪掉的那條；改成看見，不上門） ----
    an_hsl: {
      life: 'an', sys: 'evil_hs', pack: P, dark: true,
      text: '黑水的水客在鬼市放水票，借錢給周轉不過來的人；還不出來的，借據就釘上骰坊的牆。', go: { node: 'houxiang', bld: 'houxiang_0' },
      need: { rank: ['heishui', 1], day: 7 },
      how: { see: { bld: 'houxiang_0' } },
      done: { ev: 'hs.lend' },
    },
  };
  GD.add(D.GUIDE_D_WAYS);

  // 對人下手：搶、打傷、殺都在下手事件（S.event.ext 'hand'）裡記善惡；npc.rob 只在對方認得你時才發，這裡補上
  TM.on('law.deed', (e) => { const s = S(); if (e && s && !s.dead && s.event && s.event.ext === 'hand' && ['rob', 'assault', 'kill_innocent'].includes(e.id)) GD.done('an_rob'); });
})();
